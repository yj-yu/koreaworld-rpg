"""docs/ASSETS.md의 궁궐, 근대 성당, 한양도성 GLB 표(크기, SHA-256, 삼각형 수)를 현재 파일로 갱신.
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
    s = re.sub(r'^\| `(public/models/heroes/(?:palace|church)-[a-z-]+\.glb)`.*$', palace_row, s, flags=re.M)
    # 표에 없는 궁역 GLB는 마지막 궁역 행 뒤에 추가 (이름은 world-static 히어로 이름)
    ws = json.load(open(os.path.join(ROOT, 'public/data/world-static.json')))
    names = {h['id']: h['name'] for h in ws['heroLandmarks']}
    for f in sorted(os.listdir(os.path.join(ROOT, 'public/models/heroes'))):
        if not (f.startswith('palace-') and f.endswith('.glb')) or f'`public/models/heroes/{f}`' in s: continue
        hid, pid = f[:-4], f[7:-4]
        b = open(os.path.join(ROOT, 'public/models/heroes', f), 'rb').read()
        d = json.load(open(os.path.join(ROOT, f'build/palaces/{pid}.json')))
        row = (f"| `public/models/heroes/{f}` | **{names.get(hid, pid)}** (`{hid}`, `{d['lat']}, {d['lon']}`, 전각 {len(d['buildings'])}동, 담장 {len(d['walls'])}구간; 3 meshes / 3 DC: 단청 아틀라스, 기와, 야간 조명) "
               f"| {glb_tris(b):,} | {len(b):,} B ({len(b) / 1024:.1f} KiB) | `{hashlib.sha256(b).hexdigest()}` | `scripts/blender/gen_palaces.py` (bpy 4.2.0 + `gltfpack -kn -km -vp 14 -vt 12 -vn 8`), MIT |")
        last = [l for l in s.split('\n') if l.startswith('| `public/models/heroes/palace-')][-1]
        s = s.replace(last, last + '\n' + row, 1)
    # 근대 성당 (scripts/blender/gen_churches.py)
    for f in sorted(os.listdir(os.path.join(ROOT, 'public/models/heroes'))):
        if not (f.startswith('church-') and f.endswith('.glb')) or f'`public/models/heroes/{f}`' in s: continue
        hid = f[:-4]
        b = open(os.path.join(ROOT, 'public/models/heroes', f), 'rb').read()
        d = json.load(open(os.path.join(ROOT, f'build/churches/{hid}.json')))
        row = (f"| `public/models/heroes/{f}` | **{d['name']}** (`{hid}`, `{d['lat']}, {d['lon']}`, Overture 외곽선 {len(d['rects'])}개 사각형, 처마, 탑, 첨탑 높이 추정; 벽돌, 석재, 슬레이트, 기와 아틀라스) "
               f"| {glb_tris(b):,} | {len(b):,} B ({len(b) / 1024:.1f} KiB) | `{hashlib.sha256(b).hexdigest()}` | `scripts/blender/gen_churches.py` (bpy 4.2.0 + `gltfpack -kn -km -vp 14 -vt 12 -vn 8`), MIT |")
        last = [l for l in s.split('\n') if l.startswith('| `public/models/heroes/palace-') or l.startswith('| `public/models/heroes/church-')][-1]
        s = s.replace(last, last + '\n' + row, 1)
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
    # 수원 화성 성곽 (WALL=hwaseong, kr-hwaseong-wall-N): 한양도성 절 뒤에 같은 표
    hr, ht = [], 0
    for i in range(1, 200):
        f = f'public/models/heroes/kr-hwaseong-wall-{i}.glb'
        if not os.path.exists(os.path.join(ROOT, f)): continue
        b = open(os.path.join(ROOT, f), 'rb').read()
        d = json.load(open(os.path.join(ROOT, f'build/citywall-hwaseong/kr-hwaseong-wall-{i}.json')))
        ht += len(b)
        hr.append(f"| `{f}` | {d['len']:,} m | `{d['lat']}, {d['lon']}` | {len(b):,} B | `{hashlib.sha256(b).hexdigest()}` |")
    if hr:
        sec = ('## Suwon Hwaseong Wall Segments\n\n'
               f'{len(hr)} segments, {ht / 1048576:.1f} MiB in total. Overture city_wall 선 (OpenStreetMap contributors, ODbL), 높이 5 m, 폭 2.4 m는 추정. '
               '`WALL=hwaseong` 으로 `scripts/palaces/prepare_citywall.py`, `scripts/blender/gen_citywall.py`, `scripts/palaces/apply_citywall_meta.py` 실행, MIT.\n\n'
               '| Local File | Length | Center | Size | SHA-256 |\n|---|---:|---|---:|---|\n' + '\n'.join(hr) + '\n\n')
        if '## Suwon Hwaseong Wall Segments' in s:
            a = s.index('## Suwon Hwaseong Wall Segments'); e = s.find('\n## ', a + 5) + 1 or len(s)
            s = s[:a] + sec + s[e:]
        else:
            a = s.index('## Hanyang City Wall Segments'); e = s.index('\n## ', a + 5) + 1
            s = s[:e] + sec + s[e:]
    open(DOC, 'w').write(s)
    print('assets doc: palaces + wall', len(rows), '+ hwaseong', len(hr))


if __name__ == '__main__':
    main()
