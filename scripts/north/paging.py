"""Lossless transforms for the optional North map. Raw bake files stay unchanged."""
from __future__ import annotations

import hashlib
import os
import struct
import zlib
from pathlib import Path

import numpy as np

GRID = 32 * 32
FIRST = 4 + 4 * (GRID + 1)
VECTOR = {b'SKRB': b'KPB2', b'SKRR': b'KPR2'}
RAW = {v:k for k,v in VECTOR.items()}


def sign_fold(v):
    return ((v << 1) ^ (v >> 15)).astype('<u2')


def planes(a):
    return a.astype('u1').tobytes() + (a >> 8).astype('u1').tobytes()


def unplanes(data, pos, n):
    lo, hi = np.frombuffer(data, dtype='u1', count=n*2, offset=pos).reshape(2, n)
    return lo | (hi.astype('<u2') << 8)


def signed(a):
    return ((a >> 1) ^ (-(a & 1))).astype('<i2')


def terrain(data, decode):
    cell, res = struct.unpack_from('<HH', data, 4)
    n = (16000//cell+1)**2
    if len(data) != 8 + 2*n + (16000//res+1)**2:
        raise ValueError('Bad KP terrain samples')
    src = unplanes(data, 8, n)
    dest = signed(src) if decode else sign_fold(src.view('<i2'))
    return (b'KPT1' if decode else b'KPT2') + data[4:8] + planes(dest) + data[8 + 2*n:]


def vectors(data):
    magic = data[:4]
    buildings = magic == b'SKRB'
    width = 4 if buildings else 6
    offsets = struct.unpack_from('<1025I', data, 4)
    if offsets[0] != FIRST or offsets[-1] != len(data):
        raise ValueError('Bad KP vector bounds')
    heads = bytearray()
    counts = bytearray()
    points = bytearray()
    lengths = []
    for start, end in zip(offsets, offsets[1:]):
        if start == end:
            counts.extend(b'\0\0')
            continue
        n, = struct.unpack_from('<H', data, start)
        counts.extend(data[start:start+2])
        j = start+2
        for _ in range(n):
            count = (data[j] & 15) if buildings else struct.unpack_from('<H', data, j+4)[0]
            if count < (3 if buildings else 2):
                raise ValueError('Bad KP vertex count')
            k = j+width
            heads.extend(data[j:k])
            j = k+count*4
            points.extend(data[k:j])
            lengths.append(count)
        if j != end:
            raise ValueError('Bad KP vector offsets')

    # The first point is absolute. The next ones are signed steps. A
    # quadrilateral's last corner is predicted by its other three corners.
    v = np.frombuffer(points, dtype='<i2').reshape(-1, 2)
    sizes = np.asarray(lengths, dtype=np.int32)
    first = np.cumsum(sizes)-sizes
    delta = v.copy()
    delta[1:] -= v[:-1]
    anchor = np.zeros(len(v), dtype=bool)
    anchor[first] = True
    if buildings:
        rect = first[sizes == 4]
        delta[rect+3] += delta[rect+1]
    attributes = np.frombuffer(heads, 'u1').reshape(-1,width).T.tobytes()
    return b''.join((struct.pack('<4sII', VECTOR[magic], len(data), len(sizes)),
                     counts, attributes, planes(v[first]), planes(sign_fold(delta[~anchor]))))


def decode(data):
    """Reverse the page transform for offline readers which expect KPT1 or SKR."""
    if data[:4] == b'KPT2':
        return terrain(data, True)
    if data[:4] not in RAW:
        return data
    magic, length, records = struct.unpack_from('<4sII', data)
    buildings = magic == b'KPB2'
    width = 4 if buildings else 6
    counts = np.frombuffer(data, '<u2', GRID, 12)
    j = 12+GRID*2
    headers = np.frombuffer(data, 'u1', width*records, j).reshape(width, records).T.copy()
    j += width*records
    sizes = (headers[:,0] & 15) if buildings else headers[:,4:].copy().view('<u2').ravel()
    first = sizes.cumsum(dtype=np.int32) - sizes
    if counts.sum() != records or len(data) != j + 4*int(sizes.sum()):
        raise ValueError('Bad KP vector size')
    if np.any(sizes < (3 if buildings else 2)):
        raise ValueError('Bad KP vector size')
    points = np.zeros((int(sizes.sum()), 2), dtype='<i2')
    points[first] = unplanes(data, j, records*2).view('<i2').reshape(-1, 2)
    steps = np.ones(len(points), dtype=bool)
    steps[first] = False
    points[steps] = signed(unplanes(data, j + 4*records, 2*(len(points)-records))).reshape(-1, 2)
    if buildings:
        rect = first[sizes == 4]
        points[rect+3] -= points[rect+1]
    # Subtract the accumulated position before each path, restarting at its anchor.
    total = points.cumsum(axis=0, dtype='<i2')
    points = total - (total[first]-points[first]).repeat(sizes, axis=0)
    hs, vs = headers.tobytes(), points.tobytes()
    offsets, body = [FIRST], bytearray()
    rec = vertex = 0
    for count in counts:
        if count:
            body.extend(struct.pack('<H', count))
            for _ in range(count):
                body.extend(hs[width*rec:width*(rec+1)])
                end = vertex + int(sizes[rec])*4
                body.extend(vs[vertex:end])
                rec += 1
                vertex = end
        offsets.append(FIRST + len(body))
    if offsets[-1] != length:
        raise ValueError('Bad KP vector length')
    return struct.pack('<4s1025I', RAW[magic], *offsets) + body


def encode(kind, blob):
    if kind not in ('m', 'r', 't'):
        return blob
    raw = zlib.decompress(blob, -15)
    # Repeated city builds can reuse the expensive DEFLATE step. Validate
    # every cached result against its source before including it in a page.
    cache = os.getenv('KP_PAGE_CACHE')
    header = {'m': b'KPB2', 'r': b'KPR2', 't': b'KPT2'}[kind]
    if cache:
        path = Path(cache) / hashlib.sha256(blob).hexdigest()
        if path.is_file():
            alt = path.read_bytes()
            try:
                packed = zlib.decompress(alt, -15)
                if (packed[:4] == header and decode(packed) == raw) or alt == blob:
                    return prefer(kind, blob, alt)
            except (zlib.error, ValueError, struct.error, IndexError):
                pass

    packed = terrain(raw, False) if kind == 't' else vectors(raw)
    if packed[:4] != header or decode(packed) != raw:
        raise ValueError('KP page does not round-trip')
    alt = zlib.compress(packed, 9, wbits=-15)
    if cache:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(alt)
    return prefer(kind, blob, alt)


def prefer(kind, blob, alt):
    # Keep the simple terrain decoder for dense heights with a small gain.
    if len(alt) >= len(blob) or (kind == 't' and len(alt)*10 >= len(blob)*9):
        return blob
    return alt
