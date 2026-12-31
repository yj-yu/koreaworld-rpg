# Which shop bays of the houses along the lanes of Jungbu market and Bangsan market get a front of the market.
# Reads what the game has loaded there: { b: [{ h, p }] footprints, f: [[x, z, way out x, z, width, height, stairs]] shop bays (shopFronts() of props-ext/shop-frames.js),
# d: [[x, z, half width]] main entrances and shops with a modelled front }. Footprints: OpenStreetMap contributors via Overture, ODbL. Main entrances stay as they are, staircases too out in Bangsan's street.
#   python3 -I jungbu-bays.py map.json OUT.js
import json, math, sys
D = json.load(open(sys.argv[1])); EDGES = []
for b in D['b']:
    p = [(b['p'][i], b['p'][i + 1]) for i in range(0, len(b['p']), 2)]; EDGES += [(p[i], p[(i + 1) % len(p)], b['h']) for i in range(len(p))]
LANE = { # name: line, nearest and furthest wall from its middle
    'main': ([[1965.7, -15.9], [1968.6, 35], [1972.6, 100], [1976.7, 170], [1979, 214]], 3.5, 8.5, 1), 'side': ([[1912, 174.3], [1976.5, 168.5], [2037, 163.7]], 2.6, 6.5, 1),
    'curve': ([[1947.4, -14.2], [1939.8, 27.3], [1938.2, 35.8], [1937.1, 38.6], [1932.2, 58.6], [1928.5, 73.1]], 2.4, 7.5, 1),
    'b35': ([[1984, -46], [1993, -71], [2006, -103], [2017, -126], [2032, -146], [2052, -171], [2060, -184], [2073, -206]], 2.5, 9, 0), 'b33': ([[1974, -46], [1973.4, -60], [1978, -64], [1985.5, -80], [1989, -99], [1988, -104], [1975, -115], [1966, -124], [1960.5, -137], [1960, -150], [1968, -199]], 1.9, 7, 0)}
def cut(a, b, c, d):
    """share of a-b at which c-d is crossed"""
    r = (b[0] - a[0], b[1] - a[1]); s = (d[0] - c[0], d[1] - c[1]); k = r[0] * s[1] - r[1] * s[0]
    if abs(k) < 1e-9: return None
    t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k; u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k; return t if 1e-3 < t < .985 and 0 <= u <= 1 else None
def height(x, z):
    """of the house whose wall is nearest"""
    def far(e):
        (ax, az), (bx, bz), _ = e; dx, dz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-9))); return math.hypot(ax + dx * t - x, az + dz * t - z)
    e = min(EDGES, key=far); return e[2] if far(e) < 1.2 else 4
out = {}; used = set()
for name, (line, lo, hi, roof) in LANE.items():
    rows, base, SHOP = [], 0, []
    for i in range(1, len(line)):
        (ax, az), (bx, bz) = line[i - 1], line[i]; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
        for q, (X, Z, nx, nz, W, H, stairs, _) in enumerate(D['f']):
            if stairs and not roof or q in used or H < 3.6 or W < 2.5: continue
            t = (X - ax) * ux + (Z - az) * uz; o = (X - ax) * -uz + (Z - az) * ux
            if not 0 <= t < L or not lo <= abs(o) <= hi or abs(nx * uz - nz * ux) < math.cos(math.radians(26)): continue
            m = (ax + ux * t, az + uz * t)
            if (m[0] - X) * nx + (m[1] - Z) * nz < 0 or any(cut(m, (X + nx * .35, Z + nz * .35), c, d) is not None for c, d, _ in EDGES) or any(math.hypot(x - X, z - Z) < r + W / 2 for x, z, r in D['d']): continue
            used.add(q); n = max(1, round(W / 3.9)); w = W / n; h = height(X, Z)
            for k in range(n): e = (k + .5 - n / 2) * w; x, z = X + nz * e, Z - nx * e; rows.append((base + (x - ax) * ux + (z - az) * uz, x, z, nx, nz, w, h, 1 if o > 0 else -1, abs(o)))
            if roof: SHOP.append((X, Z, W / 2))
        if roof: # walls without a shop: a booth stands against them, a hand's breadth off for pipes and window sills
            for e, (p, q, h) in enumerate(EDGES):
                l = math.hypot(q[0] - p[0], q[1] - p[1])
                if l < 3: continue
                dx, dz = (q[0] - p[0]) / l, (q[1] - p[1]) / l; n = max(1, round(l / 3.9)); w = l / n
                if abs(dx * ux + dz * uz) < math.cos(math.radians(24)): continue
                for k in range(n):
                    x, z = p[0] + dx * w * (k + .5), p[1] + dz * w * (k + .5); t = (x - ax) * ux + (z - az) * uz; o = (x - ax) * -uz + (z - az) * ux
                    if not 0 <= t < L or not lo + .8 <= abs(o) <= hi: continue
                    sd = 1 if o > 0 else -1; nx, nz = dz, -dx
                    if (ax + ux * t - x) * nx + (az + uz * t - z) * nz < 0: nx, nz = -nx, -nz
                    m = (ax + ux * t, az + uz * t)
                    if any(cut(m, (x + nx * .1, z + nz * .1), c, d) is not None for c, d, _ in EDGES) or any(math.hypot(a - x, b - z) < r + w * .42 for a, b, r in SHOP + D['d']): continue
                    SHOP.append((x, z, w / 2)); rows.append((base + t, x + nx * .45, z + nz * .45, nx, nz, w, h, sd, abs(o) - .45, 1))
        base += L
    rows.sort(); out[name] = rows; print(name, len(rows), 'bays, metres', round(sum(r[5] for r in rows)), 'booths', sum(len(r) > 9 for r in rows))
r1 = lambda v: round(v, 2)
open(sys.argv[2], 'w').write('// Written by scripts/markets/jungbu-bays.py from the footprints of the map (OpenStreetMap contributors via Overture, ODbL).\n// One shop front each: [metres along the lane, x, z of the wall, way out x, z, width, height of the house, side, metres to the middle of the lane, 1: a booth].\nexport const BAYS = {\n' + ''.join(f"  {k}: {json.dumps([[r1(v) for v in r] for r in v], separators=(',', ':'))},\n" for k, v in out.items()) + '};\n')
