"""Run the unchanged game from a local read-only archive. Python 3.9+."""
from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import re
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
DEFAULT = HERE if (HERE / "World.zip").is_file() else HERE.parent.parent.parent / "out/pc-world"
MIME = {".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary",
        ".wasm": "application/wasm", ".json": "application/json", ".css": "text/css",
        ".html": "text/html", ".bin": "application/octet-stream", ".svg": "image/svg+xml"}


def span(header, size):
    if not header:
        return 0, size
    match = re.fullmatch(r"bytes=(\d{0,18})-(\d{0,18})", header)
    if not match or not any(match.groups()):
        raise ValueError("Unsupported range")
    begin, end = match.groups()
    a = int(begin) if begin else max(0, size - int(end))
    b = min(size, int(end) + 1) if begin and end else size
    if a >= b:
        raise ValueError("Unsatisfiable range")
    return a, b


class Request(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 30

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            # Cancelling a map request or closing the game also drops idle
            # keep-alive sockets while the server waits for the next request.
            self.close_connection = True

    def log_message(self, *args):
        pass  # No player locations, search strings or URL parameters in logs.

    def do_HEAD(self):
        self.do_GET(False)

    def do_GET(self, body=True):
        if self.headers.get_all("Host") != [self.server.authority] or not self.path.startswith("/"):
            self.send_error(403)
            return
        try:
            path = unquote(self.path.partition("?")[0][1:], errors="strict") or "index.html"
            if any(p in {"", ".", ".."} for p in path.split("/")) or "\\" in path or "\0" in path:
                raise KeyError()
            # The alley planner probes all four nearby cells, including
            # outside the sparse Seoul layer. An absent cell is empty only
            # when the verified source index explicitly excludes its key.
            if path not in self.server.digests and self.server.alley_tiles is not None:
                cell = re.fullmatch(r"data/parking/p_(-?[1-9][0-9]{0,2}|0)_(-?[1-9][0-9]{0,2}|0)\.bin", path)
                if cell and "_".join(cell.groups()) not in self.server.alley_tiles:
                    self.send_response(204)
                    self.send_header("Cache-Control", "private, no-cache")
                    self.send_header("Cross-Origin-Resource-Policy", "same-origin")
                    self.end_headers()
                    return
            info = self.server.game.getinfo(path)
            digest = self.server.digests[path]
        except (KeyError, ValueError):
            self.send_error(404)
            return
        size = info.file_size
        request_range = self.headers.get("Range")
        try:
            start, end = span(request_range, size)
        except ValueError:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        # A 304 cannot remove an offline CSP cached for a document or worker.
        # Revalidate their policy on a mode switch. Reuse large art and map data.
        policy = ""
        if Path(path).suffix.lower() in {".html", ".htm", ".js", ".mjs", ".svg", ".xhtml", ".xml"}:
            policy = "-offline" if self.server.offline else "-online"
        tag = '"' + digest + policy + '"'
        unchanged = self.headers.get("If-None-Match") == tag and not request_range
        self.send_response(304 if unchanged else 206 if request_range else 200)
        self.send_header("ETag", tag)
        self.send_header("Cache-Control", "private, no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Frame-Options", "DENY")
        if self.server.offline:
            self.send_header("Content-Security-Policy", "default-src 'self' data: blob: 'unsafe-inline' 'wasm-unsafe-eval'; "
                             "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'")
        if unchanged:
            self.end_headers()
            return
        if request_range:
            self.send_header("Content-Range", f"bytes {start}-{end-1}/{size}")
        self.send_header("Accept-Ranges", "bytes")
        content_type = MIME.get(Path(path).suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream"
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(end - start))
        self.end_headers()
        if not body:
            return
        try:
            with self.server.game.open(info) as file:
                if start:
                    file.seek(start)
                while start < end:
                    block = file.read(min(end-start, 128*1024))
                    if not block:
                        self.close_connection = True
                        return
                    self.wfile.write(block)
                    start += len(block)
        except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
            self.close_connection = True


class LocalGame(ThreadingHTTPServer):
    request_queue_size = 64

    def __init__(self, folder, port=0, offline=True):
        self.offline = offline
        manifest = json.loads((folder / "Contents.json").read_bytes())
        if manifest["world"] != "seoulworld-rpg" or manifest["schema"] != 1:
            raise ValueError("Incompatible world")
        self.digests = manifest["files"]
        if not isinstance(self.digests, dict) or "index.html" not in self.digests or not all(
                isinstance(value, str) and re.fullmatch(r"[0-9a-f]{64}", value) for value in self.digests.values()):
            raise ValueError("Invalid file index")
        self.game = ZipFile(folder / "World.zip")
        try:
            names = self.game.namelist()
            if len(names) != len(self.digests) or set(names) != set(self.digests):
                raise ValueError("World.zip does not match Contents.json")
            self.alley_tiles = None
            index = "data/parked-tiles.json"
            if index in self.digests:
                raw = self.game.read(index)
                if hashlib.sha256(raw).hexdigest() != self.digests[index]:
                    raise ValueError("Damaged file " + index)
                tiles = json.loads(raw).get("parking")
                if isinstance(tiles, str) and tiles:
                    self.alley_tiles = frozenset(tiles.split(","))
            super().__init__(("127.0.0.1", port), Request)
            self.authority = f"127.0.0.1:{self.server_port}"
        except Exception:
            self.game.close()
            raise

    def server_close(self):
        super().server_close()
        self.game.close()

    def verify(self):
        for name, digest in self.digests.items():
            if hashlib.sha256(self.game.read(name)).hexdigest() != digest:
                raise ValueError("Damaged file " + name)
        print(f"Verified {len(self.digests):,} files", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=47361)
    parser.add_argument("--pack", type=Path, default=DEFAULT)
    parser.add_argument("--open", action="store_true", help="Open the local address in the default browser")
    parser.add_argument("--online", action="store_true", help="Allow the game's external services")
    parser.add_argument("--verify", action="store_true", help="Check local files and exit")
    args = parser.parse_args()
    if not (args.pack / "World.zip").is_file():
        parser.error("Extract the entire folder or run npm run pc:world first.")
    with LocalGame(args.pack, 0 if args.verify else args.port, not args.online) as server:
        if args.verify:
            server.verify()
            return
        url = f"http://{server.authority}/"
        print("KO-OP Korea", url, flush=True)
        print("종료 / Stop    Ctrl+C", flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
