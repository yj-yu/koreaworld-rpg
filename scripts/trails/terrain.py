from pathlib import Path
import math, urllib.request, io
from functools import lru_cache
from PIL import Image

ZOOM = 12

def pixel(lat, lon):
    scale = 256 << ZOOM
    return (lon / 360 + .5)*scale - .5, (.5 - math.asinh(math.tan(math.radians(lat))) / math.tau)*scale - .5

def cache_tile(cache, x, y):
    dest = cache / f'{ZOOM}-{x}-{y}.png'
    if not dest.exists():
        url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png'
        data = urllib.request.urlopen(url, timeout=25).read()
        with Image.open(io.BytesIO(data)) as image:
            image.verify()
        dest.write_bytes(data)
    return dest

@lru_cache(maxsize=8)
def tile(cache, x, y):
    return Image.open(cache_tile(cache, x, y)).convert('RGB')

def elevation(cache, point):
    x, y = pixel(*point)
    col, row = int(x), int(y)
    def sample(i, j):
        r, g, b = tile(cache, i//256, j//256).getpixel((i%256, j%256))
        return r*256 + g + b/256 - 32768
    a, b = x-col, y-row
    lo = (1-a)*sample(col,row) + a*sample(col+1,row)
    hi = (1-a)*sample(col,row+1) + a*sample(col+1,row+1)
    return round(max(0, lo*(1-b) + hi*b))

def prefetch(cache, points):
    from concurrent.futures import ThreadPoolExecutor
    required = set()
    for p in points:
        x, y = pixel(*p)
        for i in (int(x), int(x)+1):
            for j in (int(y), int(y)+1):
                required.add((i//256,j//256))
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(lambda pair: cache_tile(cache, *pair), sorted(required)))
