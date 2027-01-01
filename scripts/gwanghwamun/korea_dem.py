"""서울 밖(전국 스트리밍 구역) 거리 히어로용 DEM 표본기.

런타임 src/korea-stream.js buildTerrain과 같은 방식으로 높이를 낸다:
  - 10 m 격자 꼭짓점(월드 좌표 10의 배수)마다 Terrarium z14 타일(AWS elevation-tiles-prod, 공개 데이터)을
    sampleH16과 같이 0.1 m 단위 반올림 후 쌍선형 보간, 음수는 0.
  - 격자 안은 삼각 보간 (sample-dem.mjs와 같은 대각선).
타일은 build/terrarium/14/x/y.png 에 내려받아 두고 저장소에는 넣지 않는다.
사용: heights(points, toLL) -> [h, ...]
"""
import math, os, struct, subprocess, zlib
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, 'build', 'terrarium')
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'
Z = 14
_tiles = {}


def _png_rgb(data):
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    o, idat, w = 8, b'', 0
    while o < len(data):
        n, = struct.unpack('>I', data[o:o + 4]); t = data[o + 4:o + 8]; c = data[o + 8:o + 8 + n]; o += 12 + n
        if t == b'IHDR':
            w, h, bd, ct, _, _, il = struct.unpack('>IIBBBBB', c)
            assert bd == 8 and ct in (2, 6) and il == 0, (bd, ct, il)
            bpp = 3 if ct == 2 else 4
        elif t == b'IDAT': idat += c
    raw = zlib.decompress(idat); stride = w * bpp
    out = np.zeros((h, stride), np.int32); prev = np.zeros(stride, np.int32)
    for y in range(h):
        f = raw[y * (stride + 1)]; line = np.frombuffer(raw, np.uint8, stride, y * (stride + 1) + 1).astype(np.int32)
        if f == 0: cur = line
        elif f == 2: cur = (line + prev) & 255
        else:
            cur = np.zeros(stride, np.int32)
            for i in range(stride):
                a = cur[i - bpp] if i >= bpp else 0; b = prev[i]; c_ = prev[i - bpp] if i >= bpp else 0
                if f == 1: p = a
                elif f == 3: p = (a + b) >> 1
                else:
                    pa, pb, pc = abs(b - c_), abs(a - c_), abs(a + b - 2 * c_)
                    p = a if pa <= pb and pa <= pc else (b if pb <= pc else c_)
                cur[i] = (line[i] + p) & 255
        out[y] = cur; prev = cur
    return out.reshape(h, w, bpp)[:, :, :3]


def _tile(mx, my):
    k = (mx, my)
    if k not in _tiles:
        f = os.path.join(CACHE, str(Z), str(mx), f'{my}.png')
        if not os.path.exists(f):
            os.makedirs(os.path.dirname(f), exist_ok=True)
            subprocess.run(['curl', '-sf', '-o', f, f'{URL}{Z}/{mx}/{my}.png'], check=True)
        p = _png_rgb(open(f, 'rb').read())
        v = p[:, :, 0] * 256.0 + p[:, :, 1] + p[:, :, 2] / 256.0 - 32768
        _tiles[k] = np.clip(np.round(v * 10), -500, 32700) * 0.1
    return _tiles[k]


def _h16(la, lo):
    n = 1 << Z
    fx = (lo + 180) / 360 * n
    r = math.radians(la); fy = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n
    mx, my = int(fx), int(fy); t = _tile(mx, my)
    px = min(255, max(0, (fx - mx) * 256 - .5)); py = min(255, max(0, (fy - my) * 256 - .5))
    x0, y0 = int(px), int(py); x1, y1 = min(255, x0 + 1), min(255, y0 + 1); u, v = px - x0, py - y0
    return (t[y0, x0] * (1 - u) + t[y0, x1] * u) * (1 - v) + (t[y1, x0] * (1 - u) + t[y1, x1] * u) * v


_node = {}


def _nodeH(i, j, toLL):
    k = (i, j)
    if k not in _node:
        la, lo = toLL(i * 10.0, j * 10.0)
        _node[k] = max(0.0, _h16(la, lo))
    return _node[k]


def heights(points, toLL):
    out = []
    for x, z in points:
        fx, fz = x / 10.0, z / 10.0; i, j = math.floor(fx), math.floor(fz); u, v = fx - i, fz - j
        ha, hb, hc, hd = _nodeH(i, j, toLL), _nodeH(i + 1, j, toLL), _nodeH(i, j + 1, toLL), _nodeH(i + 1, j + 1, toLL)
        out.append(ha + (hb - ha) * u + (hc - ha) * v if u + v <= 1 else hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v))
    return out
