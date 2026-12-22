"""One compact file for several arrays: a JSON header, then every array split into byte planes and deflated.

Layout: 'KPL1', header length (u32), header, payload. The header lists name, type, shape and, for quantised
arrays, the step size and offset. public/people/pack.js reads it.
"""
import json
import struct
import zlib
import numpy as np

TYPES = {'i1': 'i1', 'u1': 'u1', 'i2': '<i2', 'u2': '<u2', 'u4': '<u4', 'f4': '<f4'}


def pack(path, head, arrays):
    """arrays: {name: array} or {name: (array, type, step)} for quantised values."""
    items, raw = [], bytearray()
    for name, a in arrays.items():
        item = {'name': name}
        if isinstance(a, tuple):
            a, kind, step = a
            q = np.round(np.asarray(a, float) / step); lim = np.iinfo(kind); off = 0
            if q.size and (q.min() < lim.min or q.max() > lim.max): raise ValueError(f'{name}: {a.min()} to {a.max()} does not fit {kind} at {step}')
            a = q.astype(TYPES[kind]); item['step'] = step
        a = np.ascontiguousarray(a); kind = a.dtype.str[-2:]
        item |= {'type': kind, 'shape': list(a.shape)}
        flat = a.reshape(len(a), -1) if a.ndim else a.reshape(1, 1)
        if kind in ('i2', 'u2', 'u4'):                         # neighbours are alike: differences pack better
            flat = np.diff(flat.astype('i8'), axis=0, prepend=0); w = int(kind[1]) * 8
            flat = (flat % (1 << w)).astype('<u%d' % (w // 8)); item['delta'] = 1
        b = np.frombuffer(flat.T.tobytes(), 'u1').reshape(-1, a.dtype.itemsize).T.tobytes()
        items.append(item); raw += b
    h = json.dumps({**head, 'arrays': items}, separators=(',', ':'), ensure_ascii=False).encode()
    c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(bytes(raw)) + c.flush()
    with open(path, 'wb') as f: f.write(b'KPL1' + struct.pack('<I', len(h)) + h + z)
    return 8 + len(h) + len(z)
