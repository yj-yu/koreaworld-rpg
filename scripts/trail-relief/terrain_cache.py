"""Fetch only the z12 pixels needed for trail relief, caching checked tiles."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
import threading
import time

from PIL import Image
import requests

from sampling import SIZE, ZOOM


BASE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"
WORKERS = 8
MAX_BYTES = 512 * 1024
local = threading.local()


def verify(data):
    if len(data) > MAX_BYTES:
        raise ValueError("Oversized tile")
    with Image.open(BytesIO(data), formats=["PNG"]) as image:
        if image.size != (SIZE, SIZE) or image.mode not in ("RGB", "RGBA"):
            raise ValueError("Invalid Terrarium tile")
        image.verify()


def download(url):
    if not hasattr(local, "client"):
        local.client = requests.Session()
    for attempt in range(3):
        try:
            with local.client.get(url, timeout=(5, 16), stream=True) as response:
                response.raise_for_status()
                data = response.raw.read(MAX_BYTES + 1, decode_content=True)
            verify(data)
            return data
        except (OSError, ValueError, requests.RequestException):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def key(tile):
    return f"{ZOOM}/{tile[0]}/{tile[1]}.png"


def cache_tiles(tiles, directory, offline=False):
    if len(tiles) > 1800:
        raise ValueError("Unexpected coverage. Check source geometry first.")
    directory.mkdir(parents=True, exist_ok=True)
    index = directory / "sha256.json"
    previous = json.loads(index.read_text(encoding="utf8")) if index.exists() else {}

    def check(tile):
        name = key(tile)
        path = directory / name
        if path.exists():
            data = path.read_bytes()
            verify(data)
        else:
            if offline:
                raise FileNotFoundError(path)
            data = download(f"{BASE}/{name}")
        digest = sha256(data).hexdigest()
        if name in previous and digest != previous[name]:
            raise ValueError(f"Changed Terrarium tile: {name}")
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            temp = path.with_suffix(".part")
            temp.write_bytes(data)
            temp.replace(path)
        return name, digest

    result = {}
    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for name, digest in pool.map(check, sorted(tiles)):
            result[name] = digest
            if len(result) % 100 == 0:
                print("Checked", len(result), "of", len(tiles), flush=True)
    update = index.with_suffix(".part")
    update.write_text(json.dumps(previous | result, sort_keys=True, indent=2), encoding="utf8")
    update.replace(index)
    return result
