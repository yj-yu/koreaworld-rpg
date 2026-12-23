"""Halls of four Seoul mountain temples, set out from a satellite view: Hwagyesa (화계사), Yaksasa on Gaehwasan (약사사),
Doseonsa (도선사) and Samcheonsa (삼천사).

    python scripts/blender/gen_hero_temple_halls.py -- OUT_DIR INPUT_DIR [hwagyesa yaksasa doseonsa samcheonsa]

INPUT_DIR holds temple-<id>.json from scripts/palaces/prepare_palaces.py. Every hall is drawn by gen_palaces.rich_building().
OUT_DIR gets palace-temple-<id>.glb (uncompressed) and temple-<id>.meta.json with the colliders and far shapes. Then: gltfpack,
scripts/palaces/share-textures.mjs and scripts/compress-heroes.mjs, as in build-palaces.sh.

Seen in the satellite view (Esri World Imagery, looked at only, nothing stored): number, position, length, direction and
colour of the roofs, the hexagonal roof beside the entrance yard of Hwagyesa, the striped awning over the court of Doseonsa.
Written sources:
  Hwagyesa https://encykorea.aks.ac.kr/Article/E0064547 : Daeungjeon of 1870 is 3 by 3 bays, hipped and gabled (팔작), with
    bracket sets between the columns; Daejeokgwangjeon of 1991 has 4 storeys and 7 by 4 bays; Myeongbujeon of 1878;
    the bell pavilion is hexagonal and has 2 storeys.
  Yaksasa https://www.ktriptips.com/kor/tourspot/337422 : a three storey stone pagoda in the middle of the court.
  Doseonsa https://encykorea.aks.ac.kr/Article/E0015707  Samcheonsa https://encykorea.aks.ac.kr/Article/E0026880
Estimates: all heights, all bay counts not named above, which hall is which at Hwagyesa apart from the great hall, the plan of
the halls that lie in shadow (west hall of Yaksasa), window layout of the lower storey of Daejeokgwangjeon, the parts of the
awning, and the size and court position of the pagoda. The terrain grid has a 14 m step through the court of Yaksasa that the real
court does not have: the main hall stands about 4 m east of the roof seen from above so that the step does not bury it.
"""
import json
import math
import os
import subprocess
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_palaces as gp  # noqa: E402

O = json.load(open(os.path.join(gp.ROOT, 'public/chunks/manifest.json')))['origin']


def terrain(data, pts):
    cx, cz = (data['lon'] - O['lon']) * O['kx'], (O['lat'] - data['lat']) * O['kz']
    out = subprocess.run(['node', os.path.join(gp.ROOT, 'scripts/palaces/sample-dem.mjs')], input=json.dumps([[cx + x, cz + z] for x, z in pts]), capture_output=True, text=True, check=True)
    return [v - data['demY'] for v in json.loads(out.stdout)]


def hall(data, key, x, z, w, d, a, kind='hall', name='', blue=False, f=1, g=None):
    """One hall: middle, eave to eave size, direction of the ridge (radians, x to z). The front is on the +v side for f=1."""
    c, s = math.cos(a), math.sin(a)
    h = terrain(data, [(x + u * w / 2.3 * c - v * d / 2.3 * s, z + u * w / 2.3 * s + v * d / 2.3 * c) for u in (-1, 0, 1) for v in (-1, 0, 1)])
    g0, g1 = g or (round(min(h), 2), round(max(h), 2))
    return dict(name=name, kind=kind, osm=key, plain=False, blue=blue, woldae=0, noRidge=False, ujingak=False, double=False, hex=0,
                rects=[dict(x=x, z=z, w=w, d=d, a=a, f=f)], g0=g0, g1=g1)


def lower_storey(b, r):
    """Windows and doors in the tall base under Daejeokgwangjeon, bay by bay, on the front and the two ends."""
    _, W, D, Wc, Dc, _, _ = gp.rich_dims(b, r)
    F = gp.Frame(r['x'], r['z'], r['a'] + (math.pi if r['f'] < 0 else 0))
    hu, v1, v0, yt = Wc / 2 + 2.0, Dc / 2 + 2.8, -Dc / 2 - 1.7, b['g1']
    ground = gp.RICH['ground']
    q = [(F, hu, v1, 7, False)]
    for sg in (1, -1):                                       # ends of the base, u along the face
        o = F.p(sg * hu, 0, (v0 + v1) / 2)
        q.append((gp.Frame(o[0], o[2], F_ang(F) - sg * math.pi / 2), (v1 - v0) / 2, 0, 4, True))
    for G, half, v, n, end in q:
        for i in range(n):
            u0, u1 = -half + 2 * half * i / n, -half + 2 * half * (i + 1) / n
            if not end and i == n // 2: continue              # the stairs stand here
            x, _, z = G.p((u0 + u1) / 2, 0, v + .6)
            y0, y1 = max(ground(x, z, b['g0']) + .75, b['g0'] + .5), yt - .7
            if y1 - y0 < .9: continue
            y0 = max(y0, y1 - 2.1)
            a, c = u0 + .55, u1 - .55
            gp.ATL.poly([G.p(a, y0, v + .02), G.p(c, y0, v + .02), G.p(c, y1, v + .02), G.p(a, y1, v + .02)], 0x2c3a3d, None, G.d(0, 1))
            m = [a + (c - a) * k / 3 for k in range(4)]
            for k in m: gp.box(G, k - .05, k + .05, v, v + .1, y0, y1, 0x5b4033, top=False)
            gp.box(G, a - .12, c + .12, v, v + .16, y0 - .14, y0, 0xd2cabb)
            gp.box(G, a - .12, c + .12, v, v + .16, y1, y1 + .16, 0xd2cabb)
        for i in range(n + 1):                               # piers between the bays
            u = -half + 2 * half * i / n
            gp.box(G, max(-half, u - .22), min(half, u + .22), v, v + .12, b['g0'] - .5, yt - .1, 0xd8d0c0, top=False)


def F_ang(F):
    x, _, z = F.d(1, 0)
    return math.atan2(z, x)


def pagoda(x, z, g, a):
    """Three storey granite pagoda, about 4 m high."""
    F = gp.Frame(x, z, a); S, D, T = gp.C_STONE, gp.C_STONE_D, gp.C_STONE_TOP
    gp.box(F, -1.35, 1.35, -1.35, 1.35, g - .8, g + .25, D, topcol=T)
    gp.box(F, -.72, .72, -.72, .72, g + .25, g + .95, S)
    gp.box(F, -.86, .86, -.86, .86, g + .95, g + 1.1, S, bottom=True)
    y = g + 1.1
    for w, h in ((.46, .78), (.38, .3), (.32, .27)):
        gp.box(F, -w, w, -w, w, y, y + h, S, top=False); y += h
        e = w + .3
        gp.box(F, -e, e, -e, e, y, y + .12, S, top=False, bottom=True)
        gp.taper(F, 0, 0, y + .12, y + .34, e, e, w * .8, w * .8, T); y += .34
    gp.taper(F, 0, 0, y, y + .22, .2, .2, .14, .14, S)
    gp.taper(F, 0, 0, y + .22, y + .62, .16, .16, .03, .03, S)
    gp.add_coll(F, -1.35, 1.35, -1.35, 1.35, y + .6)


def awning(data, x, z, a, L, W, y0, y1):
    """Striped cloth on steel posts over a court: L along u, W along v, height y0 at -v and y1 at +v."""
    F = gp.Frame(x, z, a); n = 11
    H = lambda v: y0 + (y1 - y0) * (v / W + .5)
    parts = [(-W / 2, -W / 6), (-W / 6, W / 6 - 1.2), (W / 6 + 1.2, W / 2)]
    for v0, v1 in parts:
        for i in range(n):
            u0, u1 = -L / 2 + L * i / n, -L / 2 + L * (i + 1) / n
            um = u0 + (u1 - u0) * .72
            for p, q, c in ((u0, um, 0xb9a68a), (um, u1, 0xe2d6c0)):
                gp.ATL.poly([F.p(p, H(v0), v0), F.p(q, H(v0), v0), F.p(q, H(v1), v1), F.p(p, H(v1), v1)], c, None, (0, 1, 0))
                gp.ATL.poly([F.p(p, H(v0) - .03, v0), F.p(q, H(v0) - .03, v0), F.p(q, H(v1) - .03, v1), F.p(p, H(v1) - .03, v1)], c, None, (0, -1, 0))
    v0, v1 = W / 6 - 1.2, W / 6 + 1.2
    for s, o in ((1, .12), (-1, .06)):
        gp.ATL.poly([F.p(-L / 2, H(v0) + o, v0), F.p(L / 2, H(v0) + o, v0), F.p(L / 2, H(v1) + o, v1), F.p(-L / 2, H(v1) + o, v1)], 0xece5d8, None, (0, s, 0))
    rows = [-W / 2 + .2, -W / 6, W / 6, W / 2 - .2]
    for v in rows: gp.box(F, -L / 2, L / 2, v - .07, v + .07, H(v) - .2, H(v) - .04, 0x8d9296, top=False, bottom=True)
    us = [-L / 2 + .2 + (L - .4) * i / 3 for i in range(4)]
    P = [(u, v) for u in us for v in rows]
    g = terrain(data, [F.p(u, 0, v)[::2] for u, v in P])
    for (u, v), y in zip(P, g):
        gp.box(F, u - .08, u + .08, v - .08, v + .08, y - .4, H(v) - .1, 0x8d9296, top=False)
        gp.add_coll(F, u - .15, u + .15, v - .15, v + .15, H(v) - .1)


def hwagyesa(d):
    big = d['buildings'][0]
    big['blue'] = True; big['rects'][0]['f'] = -1             # the front looks east, down the valley, where the stairs and dormers are
    h = lambda *a, **k: hall(d, *a, **k)
    new = [h('daeungjeon', -29.4, 9.0, 13.4, 11.6, .17, name='대웅전'),
           h('myeongbujeon', -44.4, 8.2, 12.0, 9.4, .17, name='명부전'),
           h('bohwaru', -27.6, 26.9, 20.0, 12.6, 1.77, kind='annex'),
           h('west', -49.4, 22.6, 11.0, 8.6, -1.40, kind='annex'),
           h('upper front', -41.4, -5.6, 14.6, 8.6, -.36),
           h('upper back', -42.6, -17.8, 13.0, 11.6, -.36),
           h('north', -.6, -18.0, 20.6, 15.4, -.13, kind='annex'),
           h('south west', -57.0, 41.2, 11.0, 9.6, .17, kind='annex'), h('south', -46.4, 39.6, 10.4, 7.0, 1.74, kind='annex')]
    lv = {'dd95c4a3-9cd6-412a-b42e-53234d8ec819': 2, 'daeungjeon': 2, 'myeongbujeon': 2}

    def extra():
        lower_storey(big, big['rects'][0])
        c, R = (-4.0, 1.6), 4.6
        ring = [(c[0] + R * math.cos(math.pi * i / 3), c[1] + R * math.sin(math.pi * i / 3)) for i in range(6)]
        g = terrain(d, ring)
        gp.hex_pavilion(dict(poly=ring, hex=6, g0=min(g), g1=max(g) - .3, plain=False, double=True))
    return [big] + new, lv, extra


def yaksasa(d):
    north, east = d['buildings']
    north['rects'][0].update(x=9.4, z=-38.9, f=-1)                 # moved 4 m west onto the roof in the picture
    main = hall(d, 'main', 4.2, -20.7, 25.0, 16.6, -.375, g=(-2.2, 2.0))
    west = hall(d, 'west', -20.5, 15.5, 20.0, 13.0, -.33, kind='annex', f=1)
    west['g0'], west['g1'] = 10.3, 13.4

    def extra():
        pagoda(7.4, 4.0, terrain(d, [(7.4, 4.0)])[0], -.375)
        g, gp.GLOW = gp.GLOW, gp.Acc()                       # paper behind the lattice as painted faces, not lit: the file keeps its two draws
        for f in g.f:
            P = [g.v[k] for k in f]; e, h = [[P[j][i] - P[0][i] for i in range(3)] for j in (1, 2)]
            gp.ATL.poly(P, gp.RICH_PAL['temple']['paper'], None, (e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]))
    return [main, west, north, east], {'main': 2, 'west': 2, east['osm']: 2}, extra


def doseonsa(d):
    out = []
    for b in d['buildings']:
        r = b['rects'][0]
        n = hall(d, b['osm'], round(r['x'] + 3.0, 2), round(r['z'] - 5.5, 2), r['w'], r['d'], r['a'], kind=b['kind'], f=r['f'], blue=True)
        out.append(n)
    return out, None, lambda: awning(d, -13.6, 5.4, 1.04, 26.5, 17.6, 10.6, 11.6)


def samcheonsa(d):
    return d['buildings'] + [hall(d, 'court', -56.0, -45.0, 13.0, 8.0, .0, kind='annex')], None, lambda: None


# plan, tint of the greenish roofs, detailed halls (False: the plain building() of the published Samcheonsa, 17 halls on a small budget)
SITES = {'hwagyesa': (hwagyesa, 0x86a196, True), 'yaksasa': (yaksasa, 0x86a196, True), 'doseonsa': (doseonsa, 0x7f989a, True), 'samcheonsa': (samcheonsa, 0x86a196, False)}


def build(name, out, src):
    fn, blue, rich = SITES[name]; pid = 'temple-' + name
    data = json.load(open(os.path.join(src, pid + '.json')))
    for b in data['buildings']:
        if b['osm'] in gp.SHIPPED_GROUND.get(pid, {}): b['g0'], b['g1'] = gp.SHIPPED_GROUND[pid][b['osm']]
    data['buildings'], levels, extra = fn(data)
    gp.C_GIWA_BLUE = blue

    def rich_site(_, d):
        gp.RICH.clear()
        gp.RICH.update(pid=pid, style='temple', pal=gp.RICH_PAL['temple'], ground=gp.site_ground(d), rects=[r for b in d['buildings'] for r in b['rects']])
        lev = gp.plan_levels(d, gp.RICH_SITES[pid][1]) if levels is None else {(i, 0): levels.get(b['osm'], 1) for i, b in enumerate(d['buildings'])}
        top = 0
        for i, b in enumerate(d['buildings']):
            for j, r in enumerate(b['rects']):
                n = sum(len(f) - 2 for a in (gp.ATL, gp.GIWA, gp.GLOW) for f in a.f)
                top = max(top, gp.rich_building(b, r, lev[i, j]))
                print(name, b['osm'][:12], 'level', lev[i, j], 'triangles', sum(len(f) - 2 for a in (gp.ATL, gp.GIWA, gp.GLOW) for f in a.f) - n, 'ground', b['g0'], b['g1'])
        extra()
        return top
    gp.rich_site = rich_site
    if not rich: gp.RICH_SITES.pop(pid)
    gp.BUILD = gp.OUT = out
    json.dump(data, open(os.path.join(out, pid + '.json'), 'w'))
    tex = {n: bpy.data.images.load(os.path.join(gp.ROOT, 'public/models/heroes/tex', n + '.jpg'), check_existing=True) for n in ('palace-atlas', 'palace-giwa')}
    for n, im in tex.items(): im.name = n
    gp.run(pid, tex['palace-atlas'], tex['palace-giwa'], use_auto_img=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:]
    os.makedirs(argv[0], exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in argv[2:] or SITES: build(n, os.path.abspath(argv[0]), os.path.abspath(argv[1]))
