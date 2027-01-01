"""Fetch single clips of FSD50K (Zenodo record 4060432) without downloading the 24 GB archive.

The archive is a split zip. The central directory in the last part says where each clip starts, so
one ranged request per clip is enough. usage: fsd50k_fetch.py OUT_DIR dev:145577 eval:364694 ...
"""
import os, struct, subprocess, sys, zlib

BASE = 'https://zenodo.org/api/records/4060432/files/FSD50K.%s_audio.%s/content'
LAST = {'dev': 2306663327, 'eval': 3037675767}  # size of the final .zip part
PART = 3221225472                               # size of every .z01, .z02 ... part
_dirs = {}


def ranged(url, first, last):
    out = subprocess.run(['curl', '-sSfL', '--retry', '4', '-r', f'{first}-{last}', url], capture_output=True, check=True).stdout
    if len(out) != last - first + 1:
        raise OSError(f'short read {len(out)} from {url}')
    return out


def directory(split):
    if split in _dirs:
        return _dirs[split]
    url, size = BASE % (split, 'zip'), LAST[split]
    tail = ranged(url, size - 200000, size - 1)
    i = tail.rfind(b'PK\6\6')
    if i >= 0:
        disk, _, _, _, length, offset = struct.unpack('<IIQQQQ', tail[i + 16:i + 56])
    else:
        i = tail.rfind(b'PK\5\6')
        disk, _, _, _, length, offset = struct.unpack('<HHHHII', tail[i + 4:i + 20])
    raw, found, p = ranged(url, offset, offset + length - 1), {}, 0
    while raw[p:p + 4] == b'PK\1\2':
        h = struct.unpack('<4s6H3I5H2I', raw[p:p + 46])
        method, packed, plain, nl, el, cl, part, at = h[4], h[8], h[9], h[10], h[11], h[12], h[13], h[16]
        name, extra, k = raw[p + 46:p + 46 + nl].decode(), raw[p + 46 + nl:p + 46 + nl + el], 0
        while k + 4 <= len(extra):
            tag, n = struct.unpack('<HH', extra[k:k + 4])
            if tag == 1:  # zip64 sizes, only for the fields that overflowed
                v, j = extra[k + 4:k + 4 + n], 0
                if plain == 0xffffffff: plain, j = struct.unpack('<Q', v[j:j + 8])[0], j + 8
                if packed == 0xffffffff: packed, j = struct.unpack('<Q', v[j:j + 8])[0], j + 8
                if at == 0xffffffff: at, j = struct.unpack('<Q', v[j:j + 8])[0], j + 8
            k += 4 + n
        found[os.path.basename(name)] = (method, packed, plain, part, at, disk)
        p += 46 + nl + el + cl
    _dirs[split] = found
    return found


def fetch(split, clip, out):
    path = os.path.join(out, f'{clip}.wav')
    if os.path.exists(path):
        return path
    method, packed, plain, part, at, last = directory(split)[f'{clip}.wav']
    need, buf = packed + 400, b''
    while len(buf) < need and part <= last:
        size = LAST[split] if part == last else PART
        buf += ranged(BASE % (split, 'zip' if part == last else 'z%02d' % (part + 1)), at, min(size, at + need - len(buf)) - 1)
        part, at = part + 1, 0
    nl, el = struct.unpack('<HH', buf[26:30])
    data = buf[30 + nl + el:30 + nl + el + packed]
    if method == 8:
        data = zlib.decompress(data, -15)
    if buf[:4] != b'PK\3\4' or len(data) != plain:
        raise OSError(f'broken entry {clip}')
    with open(path, 'wb') as f:
        f.write(data)
    return path


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for a in sys.argv[2:]:
        print(fetch(*a.split(':'), sys.argv[1]))
