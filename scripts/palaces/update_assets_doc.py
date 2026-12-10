"""docs/ASSETS.md의 궁궐, 한양도성 GLB 표(크기, SHA-256, 삼각형 수)를 현재 파일로 갱신.
사용: python3 scripts/palaces/update_assets_doc.py
"""
import hashlib, json, os, re, struct

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DOC = os.path.join(ROOT, 'docs/ASSETS.md')


def glb_tris(b):
    jl = struct.unpack('<I', b[12:16])[0]
    g = json.loads(b[20:20 + jl])
    return sum(g['accessors'][p['indices']]['count'] // 3 for me in g['meshes'] for p in me['primitives'])


def main():
    s = open(DOC).read()

    def palace_row(m):
        f = m.group(1)
        b = open(os.path.join(ROOT, f), 'rb').read()
        row = re.sub(r'\| [\d,]+ \| [\d,]+ B \([\d.]+ KiB\) \| `[0-9a-f]{64}`', f'| {glb_tris(b):,} | {len(b):,} B ({len(b) / 1024:.1f} KiB) | `{hashlib.sha256(b).hexdigest()}`', m.group(0))
        return row
    s = re.sub(r'^\| `(public/models/heroes/palace-[a-z]+\.glb)`.*$', palace_row, s, flags=re.M)
    rows, tot = [], 0
    for i in range(1, 200):
        f = f'public/models/heroes/hanyang-wall-{i}.glb'
        if not os.path.exists(os.path.join(ROOT, f)): continue
        b = open(os.path.join(ROOT, f), 'rb').read()
        d = json.load(open(os.path.join(ROOT, f'build/citywall/hanyang-wall-{i}.json')))
        tot += len(b)
        rows.append(f"| `{f}` | {d['len']:,} m | `{d['lat']}, {d['lon']}` | {len(b):,} B | `{hashlib.sha256(b).hexdigest()}` |")
    a = s.index('## Hanyang City Wall Segments')
    e = s.index('\n## ', a + 5) + 1
    sec = s[a:e]
    head = sec[:sec.index('| Local File | Length')]
    head = re.sub(r'^\d+ segments, [\d.]+ MiB in total', f'{len(rows)} segments, {tot / 1048576:.1f} MiB in total', head, flags=re.M)
    sec = head + '| Local File | Length | Center | Size | SHA-256 |\n|---|---:|---|---:|---|\n' + '\n'.join(rows) + '\n\n'
    s = s[:a] + sec + s[e:]
    open(DOC, 'w').write(s)
    print('assets doc: palaces + wall', len(rows))


if __name__ == '__main__':
    main()
