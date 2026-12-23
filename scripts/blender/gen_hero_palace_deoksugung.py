"""Deoksugung Palace halls (public/models/heroes/palace-deoksugung.glb), corrected against a satellite view.

/tmp/bv/bin/python scripts/blender/gen_hero_palace_deoksugung.py [out.glb] [--meta out.json]   (Blender as a module, shapely)

Uses the halls of gen_palaces.py and the outlines and ground heights of scripts/palaces/prepare_palaces.py
(OpenStreetMap through Overture, ODbL). Changes only this palace:
- Jeonggwanheon was drawn as a 17 m tall two tier hall with ten corridor fragments on top. It is now the open
  pavilion of 1900: hipped and gabled centre with a lean-to around it, 7 by 5 outer bays, slim painted timber
  posts, metal railing on three sides, stone inner columns, brick rooms at the back, steps all round.
- The west end of the south corridor of Hamnyeongjeon was six little pavilions. It is one straight range.
- Deokhongjeon faced west. Its ridge runs east to west and it faces south.
- Gwangmyeongmun and Junghwamun have hipped and gabled roofs.
- Bay counts of the named halls, the link between Junmyeongdang and Jeukjodang, and the
  patterned brick wall with its arched gate Yuhyeonmun west of Deokhongjeon.
Sources: Encyclopedia of Korean Culture (E0015365) and the Academy of Korean Studies wiki for Jeonggwanheon,
the roof plan from a satellite view. Seokjojeon and Daehanmun are separate models.
Estimates: every height, member size and colour, the metres of Jeonggwanheon inside its mapped outline,
the place of the gate along the brick wall and the wall's pattern. Bay counts are from memory of the heritage texts.
"""
import json
import math
import os
import shutil
import struct
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'palaces')]
import prepare_palaces as prep  # noqa: E402
import gen_palaces as G  # noqa: E402
import bpy  # noqa: E402

PID = 'deoksugung'
BAYS = {'석어당': (8, 3), '즉조당': (7, 4), '준명당': (6, 4), '함녕전': (9, 4), '덕홍전': (3, 4)}
WHITE_RIDGES = {'중화전', '중화문', '함녕전', '덕홍전', '광명문'}
RANGE = ('ef0233bc', '55afbd3b', '6be74681', 'b251a77d', 'efe98253')       # pieces of the west range
PAVILION = ('5fc62f36', '3a6e32c2', 'e4844149', '3408c7f5', 'f7e7ac45', '5879637d', 'e4f4b8c6', '492245d8', '348fe396')

STONE, STONE_D, TOP = 0xcfc8bb, 0xb3ab9d, 0xb9a48c
POST, CAP, GREEN, BLUE = 0xd3d2bd, 0xc79f4e, 0x55836d, 0x3f6a86
BRICK, GREYBRICK, DARK, LEAD = 0x9c6350, 0x8d8b86, 0x2c2723, 0x62785f


def quad(q, col, reg=None, ku=1, hint=(0, 1, 0), v=(0, 1)):
    uv = [G.uvr(reg, 0, v[0]), G.uvr(reg, ku, v[0]), G.uvr(reg, ku, v[1]), G.uvr(reg, 0, v[1])] if reg else None
    G.ATL.poly(q, col, uv, hint)


def both(q, col, n):
    G.ATL.poly(q, col, None, n)
    G.ATL.poly(q, col, None, tuple(-x for x in n))


def arch_opening(F, u, v, w, y0, y1, side, col=DARK, frame=0xc9bda8):
    """Dark arched door or window on a wall face, with a stone surround standing 6 cm proud."""
    n = F.d(0, side)
    pts = lambda r, d: [(u-r, y0), (u+r, y0)]+[(u+r*math.cos(math.pi*k/6), y1-w/2+r*math.sin(math.pi*k/6)) for k in range(7)]
    G.ATL.poly([F.p(a, y, v+side*.03) for a, y in pts(w/2, 0)], col, None, n)
    a, b = pts(w/2, 0)[1:]+[pts(w/2, 0)[0]], pts(w/2+.18, 0)[1:]+[pts(w/2+.18, 0)[0]]
    for k in range(len(a)-1):
        G.ATL.poly([F.p(b[k][0], b[k][1], v+side*.06), F.p(b[k+1][0], b[k+1][1], v+side*.06),
                    F.p(a[k+1][0], a[k+1][1], v+side*.06), F.p(a[k][0], a[k][1], v+side*.06)], frame, None, n)
    G.box(F, u-.03, u+.03, v+(.03 if side > 0 else -.08), v+(.08 if side > 0 else -.03), y0, y1-.05, 0x8a7a66, top=False,
          sides=(side > 0, side < 0, 1, 1))


def jeonggwanheon(b):
    r = b['rects'][0]
    F = G.Frame(r['x'], r['z'], r['a'])
    g0, T = b['g0'], b['g1']+.75
    # Three stone steps on every side, then the tiled floor.
    for k, (hu, hv) in enumerate(((12.3, 9.7), (11.85, 9.25), (11.4, 8.8))):
        y = T-.25*(2-k)
        G.box(F, -hu, hu, -hv, hv, g0-.6 if k == 0 else y-.25, y, G.C_STONE, 'ashlar', tile=4., topcol=G.C_STONE_TOP if k < 2 else TOP)
    U, V = 9.8, 7.2                       # outer line of posts, 7 by 5 bays
    us, vs = [-U+2*U*i/7 for i in range(8)], [-V+2*V*j/5 for j in range(6)]
    beam = T+3.35
    ring = [(u, V) for u in us]+[(s*U, v) for s in (-1, 1) for v in vs[1:-1]]
    for u, v in ring:
        G.box(F, u-.2, u+.2, v-.2, v+.2, T, T+.95, STONE, top=True)
        G.column(F, u, v, T+.95, T+2.45, .095, POST, 6)
        G.taper(F, u, v, T+2.45, T+2.72, .1, .1, .19, .19, CAP, top=False)
        G.box(F, u-.13, u+.13, v-.13, v+.13, T+2.72, beam, GREEN, top=False)
        n = (0, 1) if v == V else (math.copysign(1, u), 0)     # vase of flowers on the outer face
        q = [(-.07, 2.8), (.07, 2.8), (.1, 2.98), (0, 3.2), (-.1, 2.98)]
        G.ATL.poly([F.p(u+(a if n[1] else n[0]*.14), T+y, v+(n[1]*.14 if n[1] else a)) for a, y in q], 0xe2c77a, None, F.d(*n))
    # Front and side bays: pierced boards under the beam, a metal railing, open at the middle for the steps.
    bays = [((a, V), (c, V), (0, 1), i == 3) for i, (a, c) in enumerate(zip(us, us[1:]))]
    for s in (-1, 1):
        bays += [((s*U, a), (s*U, c), (s, 0), j == 2) for j, (a, c) in enumerate(zip(vs, vs[1:]))]
    for p, q, n, door in bays:
        L = math.dist(p, q)
        at = lambda t, y, p=p, q=q: F.p(p[0]+(q[0]-p[0])*t, y, p[1]+(q[1]-p[1])*t)
        nn = F.d(*n)
        both([at(0, beam-.28), at(1, beam-.28), at(1, beam), at(0, beam)], BLUE, nn)
        for s in (0, 1):
            m = lambda t, s=s: 1-t if s else t
            both([at(m(.05), beam-.28), at(m(.05), beam-.92), at(m(.14), beam-.6), at(m(.3), beam-.42), at(m(.46), beam-.28)], GREEN, nn)
        if door:
            continue
        for y, h in ((T+.12, .06), (T+.86, .07)):
            half = .035
            G.box(F, min(p[0], q[0])-(half if n[0] else -.2), max(p[0], q[0])+(half if n[0] else -.2),
                  min(p[1], q[1])-(half if n[1] else -.2), max(p[1], q[1])+(half if n[1] else -.2), y, y+h, 0x4c554d)
        k = 6
        for i in range(k):                # pierced panels: pine, deer and bat motifs reduced to ovals and uprights
            t = .1+.8*(i+.5)/k
            w = .8/k*.36
            both([at(t-w, T+.5), at(t, T+.2), at(t+w, T+.5), at(t, T+.82)], 0x9c8c55 if i in (2, 3) else 0x5a605a, nn)
            both([at(t-.4/k-.008, T+.18), at(t-.4/k+.008, T+.18), at(t-.4/k+.008, T+.86), at(t-.4/k-.008, T+.86)], 0x4c554d, nn)
    # Hall: free stone columns with block capitals, brick rooms behind.
    cu, cv = 7., 4.4
    inner = [(-cu+2*cu*i/5, cv) for i in range(6)]+[(s*cu, v) for s in (-1, 1) for v in (1.5, -1.4)]
    for u, v in inner:
        G.box(F, u-.36, u+.36, v-.36, v+.36, T, T+.3, STONE_D)
        G.column(F, u, v, T+.3, T+3.1, .24, 0xc4bbab, 8)
        G.taper(F, u, v, T+3.1, T+3.5, .24, .24, .4, .4, STONE, top=False)
        G.box(F, u-.42, u+.42, v-.42, v+.42, T+3.5, T+3.66, STONE, top=False)
    ceil = T+4.05
    G.box(F, -cu-.25, cu+.25, -cv-.25, cv+.25, T+3.66, ceil+.75, 0xd6c9a8, 'plainband', tile=5., top=False)
    back = -2.3
    for u0, u1, v0, v1, top in ((-U, U, -V, -4.6, beam), (-cu, cu, -4.6, back, T+3.66)):
        G.box(F, u0, u1, v0, v1, T-.3, top, BRICK, 'ashlar', tile=2.6, top=False)
        for y in (T+.75, T+2.75):
            G.box(F, u0-.03, u1+.03, v0-.03, v1+.03, y, y+.2, GREYBRICK)
    for u in (-4.6, 0, 4.6):
        arch_opening(F, u, back, 1.5, T, T+2.7, 1, 0x4a3a2c)
    for u in (-7.6, -4.6, 4.6, 7.6):
        arch_opening(F, u, -V, 1.1, T+1., T+2.7, -1)
    arch_opening(F, 0, -V, 1.5, T, T+2.7, -1, 0x4a3a2c)
    side = lambda s: G.Frame(*[F.p(s*U, 0, -5.9)[i] for i in (0, 2)], r['a']-s*math.pi/2)
    for s in (-1, 1):
        arch_opening(side(s), 0, 0, 1., T+1., T+2.7, 1)
    # Metal roofs: lean-to all round, then the gabled roof of the hall. Standing seams.
    eu, ev, iu, iv, y0, y1 = U+.95, V+.95, cu+.3, cv+.3, beam-.02, ceil+.35
    P = lambda s, d, t: ((s*(eu+(iu-eu)*t), d*(ev+(iv-ev)*t)), y0+(y1-y0)*t)
    pt = lambda s, d, t, lift=0.: F.p(P(s, d, t)[0][0], P(s, d, t)[1]+lift, P(s, d, t)[0][1])
    lead, seam = G.lin(LEAD), G.lin(0x47593f)
    for (a, c), n in ((((-1, 1), (1, 1)), (0, 1)), (((1, -1), (-1, -1)), (0, -1)), (((1, 1), (1, -1)), (1, 0)), (((-1, -1), (-1, 1)), (-1, 0))):
        out = F.d(*n)
        up = (out[0]*.3, 1, out[2]*.3)
        G.ATL.poly([pt(*a, 0), pt(*c, 0), pt(*c, 1), pt(*a, 1)], lead, None, up)
        low = [(x, y-.16, z) for x, y, z in (pt(*a, 0), pt(*c, 0))]
        G.ATL.poly([pt(*a, 0), pt(*c, 0), low[1], low[0]], 0xd8d2be, None, out)
        G.ATL.poly([low[0], low[1], F.p(*[(q*iu/1. if k == 0 else q) for k, q in enumerate((c[0], ceil-.05, c[1]*iv))]),
                    F.p(a[0]*iu, ceil-.05, a[1]*iv)], 0xc9bf9f, None, (0, -1, 0))
        k = 16 if n[1] else 12
        for i in range(1, k):
            t = i/k
            mid = lambda tt, w, t=t: tuple(pt(*a, tt, .035)[j]+(pt(*c, tt, .035)[j]-pt(*a, tt, .035)[j])*(t+w) for j in range(3))
            G.ATL.poly([mid(0, -.0022), mid(0, .0022), mid(1, .003), mid(1, -.003)], seam, None, up)
    G.ATL.poly([F.p(-iu, ceil-.02, back), F.p(iu, ceil-.02, back), F.p(iu, ceil-.02, iv), F.p(-iu, ceil-.02, iv)], 0xd9cfae, None, (0, -1, 0))
    W, D, e0 = iu+.55, iv+.55, ceil+.62
    xg, zg, yk, yr = W-2.1, D*.5, e0+1.15, e0+3.2
    for s in (-1, 1):
        up, sd = F.d(0, s), F.d(s, 0)
        G.ATL.poly([F.p(-W, e0, s*D), F.p(W, e0, s*D), F.p(xg, yk, s*zg), F.p(-xg, yk, s*zg)], lead, None, (up[0]*.3, 1, up[2]*.3))
        G.ATL.poly([F.p(-xg, yk, s*zg), F.p(xg, yk, s*zg), F.p(xg, yr, 0), F.p(-xg, yr, 0)], lead, None, (up[0]*.3, 1, up[2]*.3))
        G.ATL.poly([F.p(s*W, e0, D), F.p(s*W, e0, -D), F.p(s*xg, yk, -zg), F.p(s*xg, yk, zg)], lead, None, (sd[0]*.3, 1, sd[2]*.3))
        G.ATL.poly([F.p(s*(xg-.3), yk-.05, -zg), F.p(s*(xg-.3), yk-.05, zg), F.p(s*(xg-.3), yr-.05, 0)], 0x9b8a62, None, sd)
        for z in (-1, 1):                 # barge boards
            q = [F.p(s*(xg+.02), yk+.06, z*zg), F.p(s*(xg+.02), yr+.06, 0), F.p(s*(xg+.02), yr-.24, 0), F.p(s*(xg+.02), yk-.22, z*zg)]
            both(q, 0xd8d2be, sd)
        G.box(F, -W, W, *sorted((s*D, s*(D-.06))), e0-.16, e0, 0xd8d2be, top=False)
        G.box(F, *sorted((s*W, s*(W-.06))), -D, D, e0-.16, e0, 0xd8d2be, top=False)
        G.ATL.poly([F.p(-W, e0-.14, s*D), F.p(W, e0-.14, s*D), F.p(W, e0-.14, 0), F.p(-W, e0-.14, 0)], 0xb9ae8c, None, (0, -1, 0))
        for i in range(1, 13):
            u = -W+2*W*i/13
            uk = max(-xg, min(xg, u))
            t = 1. if uk == u else (W-abs(u))/(W-xg)
            G.ATL.poly([F.p(u-.03, e0+.035, s*D), F.p(u+.03, e0+.035, s*D),
                        F.p(u+.03, e0+(yk-e0)*t+.035, s*(D+(zg-D)*t)), F.p(u-.03, e0+(yk-e0)*t+.035, s*(D+(zg-D)*t))], seam, None, (0, 1, 0))
            if uk == u:
                G.ATL.poly([F.p(u-.03, yk+.035, s*zg), F.p(u+.03, yk+.035, s*zg), F.p(u+.03, yr+.03, 0), F.p(u-.03, yr+.03, 0)], seam, None, (up[0]*.3, 1, up[2]*.3))
        for z in (-1, 1):
            G.ridge_strip(F, [(s*W, e0, z*D), (s*xg, yk, z*zg)], .1, .14)
            G.ridge_strip(F, [(s*eu, y0, z*ev), (s*iu, y1, z*iv)], .1, .14)
    G.box(F, -xg-.1, xg+.1, -.14, .14, yr-.08, yr+.16, 0x47593f)
    # Hanging lamps of the hall, lit at night.
    for u in (-4.2, 0, 4.2):
        G.box(F, u-.02, u+.02, 2.18, 2.22, T+3.05, ceil, 0x4a4033, top=False)
        f = G.ATL
        G.ATL = G.GLOW
        G.box(F, u-.17, u+.17, 2.03, 2.37, T+2.7, T+3.05, G.C_GLOW, bottom=True)
        G.ATL = f
    G.add_coll(F, -11.4, 11.4, -8.8, 8.8, yr)
    G.FAR.append(('b', r['x'], g0, r['z'], 2*U, beam-g0, 2*V, -r['a']))
    G.FAR.append(('f', r['x'], y0, r['z'], eu*1.4142, ev*1.4142, xg*1.4142+.3, .6, yr-y0, -r['a']))
    return yr


def flower_wall():
    """Brick patterned wall from the hill path down to the south court, with the arched gate Yuhyeonmun."""
    (xa, za), (xb, zb), g = (15., -43.), (6.6, -21.2), .1
    L = math.dist((xa, za), (xb, zb))
    a = math.atan2(zb-za, xb-xa)
    c = .42                               # gate along the wall
    H, T = 2.35, .5
    F = G.Frame(xa+(xb-xa)*c, za+(zb-za)*c, a)
    ends = ((-L*c, -1.75), (1.75, L*(1-c)))
    for u0, u1 in ends:
        G.box(F, u0, u1, -T/2-.08, T/2+.08, g-.6, g+.42, G.C_STONE, 'ashlar', tile=3.)
        G.box(F, u0, u1, -T/2, T/2, g+.42, H, 0x8b6552, 'ashlar', tile=2.4, top=False)
        n = max(1, round((u1-u0)/2.6))
        for i in range(n):                # framed panels with a chain of diamonds
            p, q = u0+(u1-u0)*(i+.06)/n, u0+(u1-u0)*(i+.94)/n
            for s in (-1, 1):
                v = s*(T/2+.03)
                nn = F.d(0, s)
                G.ATL.poly([F.p(p, g+.72, v), F.p(q, g+.72, v), F.p(q, H-.38, v), F.p(p, H-.38, v)], 0xc9b69c, None, nn)
                for k in range(4):
                    m, w = p+(q-p)*(k+.5)/4, (q-p)/8.4
                    y, h = (g+.72+H-.38)/2, .46
                    G.ATL.poly([F.p(m-w, y, v+s*.02), F.p(m, y-h, v+s*.02), F.p(m+w, y, v+s*.02), F.p(m, y+h, v+s*.02)], 0x87503f, None, nn)
                    G.ATL.poly([F.p(m-w*.5, y, v+s*.035), F.p(m, y-h*.5, v+s*.035), F.p(m+w*.5, y, v+s*.035), F.p(m, y+h*.5, v+s*.035)], 0xd4c3a8, None, nn)
        coping(F, u0-.1, u1+.1, H, .62, .42)
        G.add_coll(F, u0, u1, -.33, .33, H+.4)
    # Gate: grey brick block with a round arch right through it, a relief band and a tiled roof.
    hw, dv, r, spring, top = 1.75, .62, .85, g+1.45, g+3.1
    G.box(F, -hw, -r, -dv, dv, g-.6, top, 0x9a8f86, 'ashlar', tile=2., sides=(0, 0, 0, 1), top=False)
    G.box(F, r, hw, -dv, dv, g-.6, top, 0x9a8f86, 'ashlar', tile=2., sides=(0, 0, 1, 0), top=False)
    arc = [(r*math.cos(math.pi*k/8), spring+r*math.sin(math.pi*k/8)) for k in range(9)]
    for s in (-1, 1):
        n, v = F.d(0, s), s*dv
        for sg in (-1, 1):
            quad([F.p(sg*r, g-.6, v), F.p(sg*hw, g-.6, v), F.p(sg*hw, spring, v), F.p(sg*r, spring, v)], 0x9a8f86, 'ashlar', .5, n)
        for (p, y), (q, z) in zip(arc, arc[1:]):
            G.ATL.poly([F.p(p, y, v), F.p(q, z, v), F.p(q, top, v), F.p(p, top, v)], 0x8f857d, None, n)
            k = 1.24                      # brick ring round the arch
            G.ATL.poly([F.p(p, y, v+s*.04), F.p(q, z, v+s*.04), F.p(q*k, spring+(z-spring)*k, v+s*.04), F.p(p*k, spring+(y-spring)*k, v+s*.04)], 0x7d4a3b, None, n)
        for sg in (-1, 1):
            quad([F.p(sg*r, spring, v), F.p(sg*hw, spring, v), F.p(sg*hw, top, v), F.p(sg*r, top, v)], 0x8f857d, 'ashlar', .5, n)
        G.box(F, -hw-.04, hw+.04, *sorted((v, v+s*.06)), top-.42, top-.3, 0x7d4a3b)
        G.box(F, -.42, .42, *sorted((v, v+s*.08)), top-.98+.02, top-.5, 0xd9d2c4)   # name stone, left blank
    for (p, y), (q, z) in zip([(r, g-.05)]+arc, arc+[(-r, g-.05)]):
        G.ATL.poly([F.p(p, y, -dv), F.p(q, z, -dv), F.p(q, z, dv), F.p(p, y, dv)], 0x7c736c, None,
                   tuple(-x for x in F.d((p+q)/2, 0))[:1]+(-(max(y, z)-spring),)+tuple(-x for x in F.d((p+q)/2, 0))[2:])
    G.box(F, -r-.1, r+.1, -dv-.3, dv+.3, g-.6, g+.06, G.C_STONE_D, 'ashlar', tile=3., topcol=G.C_STONE_TOP)
    coping(F, -hw-.35, hw+.35, top, 1.15, .75)
    for s in (-1, 1):
        G.add_coll(F, *sorted((s*r, s*hw)), -dv, dv, top)


def coping(F, u0, u1, y, hv, h):
    """Small tiled ridge roof over a wall."""
    for s in (-1, 1):
        n = F.d(0, s)
        k = (u1-u0)/1.3
        G.GIWA.poly([F.p(u0, y-.02, s*hv), F.p(u1, y-.02, s*hv), F.p(u1, y+h, 0), F.p(u0, y+h, 0)], G.lin(G.C_GIWA),
                    [(0, 0), (k, 0), (k, .8), (0, .8)], (n[0]*.4, 1, n[2]*.4))
        t = (u1-u0)/4
        quad([F.p(u0, y-.2, s*hv), F.p(u1, y-.2, s*hv), F.p(u1, y-.02, s*hv), F.p(u0, y-.02, s*hv)], 0xffffff, 'tileend', t, n)
        G.ATL.poly([F.p(u0, y-.2, s*hv), F.p(u1, y-.2, s*hv), F.p(u1, y-.1, 0), F.p(u0, y-.1, 0)], 0x5a5e62, None, (0, -1, 0))
        e = u1 if s > 0 else u0
        G.ATL.poly([F.p(e, y-.2, -hv), F.p(e, y-.2, hv), F.p(e, y+h, 0)], 0x8f857d, None, F.d(s, 0))
    G.box(F, u0-.05, u1+.05, -.12, .12, y+h-.06, y+h+.16, 0x4a4f54)


def corrected(data):
    out = []
    for b in data['buildings']:
        code = b['osm'][:8]
        if code in RANGE or code in PAVILION:
            continue
        if b['name'] == '덕홍전':
            r = b['rects'][0]
            r.update(a=round(r['a']+math.pi/2, 5), w=r['d'], d=r['w'], f=1)
        if b['name'] in ('중화문', '광명문'):
            b['ujingak'] = False
        if code == '6e555df5':            # the terrain model has a bump under one corner only
            b['g1'] = 1.1
        out.append(b)
    blank = dict(next(b for b in out if b['osm'].startswith('6e555df5')), rects=[])
    out.append(dict(blank, osm='range', g0=0., g1=.1, rects=[dict(x=22.4, z=-.1, w=30.2, d=5.0, a=.2214, f=1)]))
    out.append(dict(blank, osm='link', g0=1.1, g1=1.6, rects=[dict(x=-33.75, z=-61.3, w=3.4, d=3.0, a=.205, f=1)]))
    out.append(dict(blank, name='정관헌', kind='jeonggwanheon', osm='pavilion', g0=.28, g1=.8, rects=[dict(x=36.5, z=-76.5, w=24.6, d=19.4, a=.0797, f=1)]))
    return dict(data, buildings=out)


def shared_pictures(path):
    """Point the two pictures at public/models/heroes/tex instead of carrying copies."""
    raw = open(path, 'rb').read()
    n = struct.unpack_from('<I', raw, 12)[0]
    doc, rest = json.loads(raw[20:20+n]), raw[20+n:]
    for im in doc['images']:
        assert im['name'] in ('palace-atlas', 'palace-giwa'), im
        im.pop('bufferView')
        im['uri'] = 'tex/'+im['name']+'.jpg'
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' '*(-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sIIII', b'glTF', 2, 20+len(js)+len(rest), len(js), 0x4E4F534A)+js+rest)


def main():
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    meta_out = args[args.index('--meta')+1] if '--meta' in args else None
    out = next((a for a in args if a.endswith('.glb')), os.path.join(G.ROOT, 'public/models/heroes/palace-deoksugung.glb'))
    with tempfile.TemporaryDirectory() as tmp:
        prep.OUT_DIR = tmp
        heroes = [(i, p) for i, p in prep.hero_exclusions() if not i.startswith('palace-')]
        data = corrected(prep.build(PID, heroes, {}))
        json.dump(data, open(os.path.join(tmp, PID+'.json'), 'w'), ensure_ascii=False)
        G.BUILD = G.OUT = tmp
        plain_hall, plain_grid, plain_walls, white = G.building, G.grid_columns, G.walls, G.C_RIDGE_W
        queue = []

        def grid(W, D, bay_u, bay_v):
            if queue:
                n, m = queue.pop(0)
                bay_u, bay_v = W/n, D/m
            return plain_grid(W, D, bay_u, bay_v)

        def hall(b, r, *a, **k):
            queue[:] = []
            if b['name'] in BAYS and r is b['rects'][0]:
                n, m = BAYS[b['name']]
                queue[:] = [(n, m), (n-2, m-2)]
            # Seen from above only these roofs have white plastered ridges.
            G.C_RIDGE_W = white if b['name'] in WHITE_RIDGES else 0x74797e
            top = plain_hall(b, r, *a, **k)
            G.C_RIDGE_W = white
            queue[:] = []
            return top

        def walls(data, **k):
            flower_wall()
            plain_walls(data, **k)
        G.building, G.grid_columns, G.walls = hall, grid, walls
        G.SPECIAL_BUILDERS['jeonggwanheon'] = jeonggwanheon
        bpy.ops.wm.read_factory_settings(use_empty=True)
        atlas, auto = G.load_canonical_tex('palace-atlas', G.make_atlas)
        giwa, auto2 = G.load_canonical_tex('palace-giwa', G.make_giwa)
        G.run(PID, atlas, giwa, use_auto_img=auto and auto2)
        made = os.path.join(tmp, 'palace-'+PID+'.glb')
        shutil.copy(made, out)
        if meta_out:
            shutil.copy(os.path.join(tmp, PID+'.meta.json'), meta_out)
    shared_pictures(out)
    # 14 bits, as in the file before. The frame of the name board of Junghwajeon in
    # src/surface-highlights.js depends on it and on the outer walls, which must keep their extent.
    subprocess.run(['npx', 'gltfpack', '-i', out, '-o', out+'.tmp.glb', '-kn', '-km', '-tr', '-c', '-vp', '14', '-vt', '12', '-vn', '8'], cwd=G.ROOT, check=True)
    os.replace(out+'.tmp.glb', out)


if __name__ == '__main__':
    main()
