"""청계천 수로 머리(청계광장 폭포) 서쪽 물 덮개 지우기 (멱등, 런타임 JS 0 B).

청계천 석축 수로(public/data/cheonggyecheon.json)가 머리 점 서쪽을 띠로 보지 않게 되면서(src/cheonggyecheon.js locate),
옛 지면 높이 하천의 물 덮개(cover 3) 꼭짓점이 광장 위에 수면을 다시 그렸다. 머리 x보다 서쪽, 수로 폭 + 4 m 안 cover 3을 0(포장)으로 바꾼다.
사용: python3 scripts/gwanghwamun/trim_cheonggye_head_cover.py [--check]
"""
import glob, json, os, struct, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CG = json.load(open(os.path.join(ROOT, 'public/data/cheonggyecheon.json')))
hx, hz, l, r = CG['s'][0][:4]
z0, z1, x0 = hz - r - 4, hz + l + 4, hx - 30
n_ch = 0
for f in sorted(glob.glob(os.path.join(ROOT, 'public/chunks/height_*.bin'))):
    b = bytearray(open(f, 'rb').read())
    tx, tz, cell, n, halo = struct.unpack_from('<hhHHH', b, 6)
    bx, bz = tx * 1000 - halo * cell, tz * 1000 - halo * cell
    if bx > hx or bx + (n - 1) * cell < x0 or bz > z1 or bz + (n - 1) * cell < z0: continue
    co, dirty = 16 + n * n * 2, False
    for j in range(n):
        z = bz + j * cell
        if not (z0 <= z <= z1): continue
        for i in range(n):
            x = bx + i * cell
            if x0 <= x < hx and b[co + j * n + i] == 3:
                b[co + j * n + i] = 0; dirty = True; n_ch += 1
    if dirty and '--check' not in sys.argv: open(f, 'wb').write(b)
print(f'[trim-cheonggye-head-cover] {n_ch} vertices')
if '--check' in sys.argv and n_ch: sys.exit(1)
