"""Department store in Gwanggyo by OMA. Metres, +X east, Blender -Y south, ry 0.

One triangulated skin covers the whole block. Cells inside a rising band turn
into faceted glass that swells out of the stone and winds round the walls
from the street to the roof garden. The roof park, plant yards, folded glass
hall and sunken east court follow a satellite picture. Band heights, swell and colours are estimates.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwanggyo-department-store.glb'
PLAN = [(-58.9, -10.6), (-14.7, -52.6), (8.7, -51.9), (59.5, -.5), (0, 51.8)]
WALLS = [Bay(a, b) for a, b in zip(PLAN, PLAN[1:]+PLAN[:1])]
START = [sum(w.width for w in WALLS[:i]) for i in range(len(WALLS)+1)]
LOOP = START[-1]
BASE, ROOF, ROWS = -9.0, 73.5, 28
STEP = (ROOF-BASE)/ROWS
STONE = ['d3cabb', 'c0b39d', 'a99a83', 'dcd6ca', '91806a', 'b5a994', '7c6d5b']
# Perimeter position, centre height and half width of the public loop.
PATH = [(-.10, 6, 0), (.02, 9, 5), (.12, 13, 5), (.28, 17, 6), (.42, 26, 9), (.55, 31, 6),
        (.72, 33, 5), (.90, 37, 6), (1.05, 42, 7), (1.20, 49, 8), (1.33, 57, 12),
        (1.46, 61, 11), (1.60, 62, 6), (1.75, 64, 6), (1.92, 67, 7), (2.02, 70, 6), (2.08, 72, 0)]
# Lit shopfront and door openings: wall, first metre, width.
DOORS = [(4, 47, 25), (3, 5, 28), (1, 3, 17)]


def band(s, h):
    """Greater than zero inside the glass loop, one on its centre line."""
    best = -1
    for turn in (0, 1, 2):
        t = s/LOOP+turn
        for (a, ha, wa), (b, hb, wb) in zip(PATH, PATH[1:]):
            if a <= t < b:
                k = (t-a)/(b-a)
                w = wa+(wb-wa)*k
                if w > .5:
                    best = max(best, 1-abs(h-ha-(hb-ha)*k)/w)
    return best


def noise(s, h):
    a = 2*pi*s/LOOP
    return (sin(h*.13+2.2*sin(3*a)+1)+sin(h*.31+5*a)*.6+sin(9*a-h*.09)*.7)/2.3


def out(i, end):
    """Mitred outward direction at a wall end, so both walls share the point."""
    a, b = WALLS[i].out, WALLS[(i+1 if end else i-1) % len(WALLS)].out
    d = a+b
    return d/(1+a.dot(b))


def vertex(i, u, j):
    wall, h = WALLS[i], BASE+j*STEP
    s = START[i]+u*wall.width
    d = 0
    if 1 < j < ROWS:
        k = band(s % LOOP, h)
        r = Random(f'{round(s % LOOP, 1)}/{j}').random()
        d = (1.2+4.4*r)*min(1, k*1.7) if k > .12 and h > 5 else 0
    n = out(i, u > .5) if u in (0, 1) else wall.out
    p = wall.start+wall.u*(u*wall.width)+n*d
    return (p.x, p.y, h, s, k if d else 0)


def strut(a, b, n, w=.17):
    """Flat steel profile on one glass edge, lifted off the panes."""
    dx, dy, dz = [q-p for p, q in zip(a, b)]
    m = hypot(dx, dy, dz)
    t = (n[1]*dz-n[2]*dy, n[2]*dx-n[0]*dz, n[0]*dy-n[1]*dx)
    m = hypot(*t) or 1
    lift = [.05*q for q in n]
    e = [q/m*w/2 for q in t]
    steel.face('dfe3e2', [tuple(p+l+k*q for p, l, q in zip(c, lift, e))
                          for c, k in ((a, 1), (a, -1), (b, -1), (b, 1))])


def open_wall(i, u, h):
    x = u*WALLS[i].width
    return 0 < h < 6 and any(i == w and a < x < a+n for w, a, n in DOORS)


def skin():
    rng, seen = Random(41), set()
    for i, wall in enumerate(WALLS):
        n = round(wall.width/3.3)
        full = [k/n for k in range(n+1)]
        half = [0]+[(k+.5)/n for k in range(n)]+[1]
        for j in range(ROWS):
            low, high = (full, half) if j % 2 == 0 else (half, full)
            low, high = [[vertex(i, u, j+q) for u in us] for q, us in ((0, low), (1, high))]
            tris, a, b = [], 0, 0
            while a < len(low)-1 or b < len(high)-1:
                if b == len(high)-1 or a < len(low)-1 and low[a+1][3] <= high[b+1][3]+1e-6:
                    tris.append((low[a], low[a+1], high[b]))
                    a += 1
                else:
                    tris.append((low[a], high[b+1], high[b]))
                    b += 1
            for tri in tris:
                pts = [p[:3] for p in tri]
                s, h = (sum(p[q] for p in tri)/3 for q in (3, 2))
                if j == 0 or not open_wall(i, (s-START[i])/wall.width, h):
                    pane = max(p[4] for p in tri) > .15
                    if not pane:
                        v = noise(s, h)+rng.uniform(-.55, .55)
                        stone.face(STONE[min(6, max(0, int((v+1.1)*3.2)))], pts)
                        continue
                    r = rng.random()
                    if r < .3:
                        glow.face(rng.choice(['a9b3ac', 'b7b39f', '9fb0b3']), pts)
                    else:
                        steel.face(rng.choice(['6f97a4', '86abb4', '5a8191', '9fc0c5', '4c7080']), pts)
                    p, q, r = pts
                    e, f = [y-x for x, y in zip(p, q)], [y-x for x, y in zip(p, r)]
                    c = (e[1]*f[2]-e[2]*f[1], e[2]*f[0]-e[0]*f[2], e[0]*f[1]-e[1]*f[0])
                    m = hypot(*c)
                    for x, y in ((p, q), (q, r), (r, p)):
                        key = tuple(sorted((tuple(round(t, 2) for t in x), tuple(round(t, 2) for t in y))))
                        if key not in seen:
                            seen.add(key)
                            strut(x, y, [t/m for t in c])


def shopfronts():
    """Recessed glazed fronts seen through the ragged edge of the stone."""
    for i, start, width in DOORS:
        wall = WALLS[i]
        z1 = BASE+5*STEP
        z0, a, w, d = -.16, start-2.5, width+5, -2.4
        wall.panel(steel, '39464d', a, w, z0, z1, d)
        n = round(width/2.8)
        for k in range(n):
            x, step = start+k*width/n, width/n
            wall.panel(glow, 'c2ab86' if k % 3 else 'a99c88', x+.1, step-.2, .15, 3.1, d+.1)
            wall.panel(steel, '6d8c97', x+.1, step-.2, 3.4, 5.6, d+.1)
            wall.ledge(steel, 'c9cccb', x-.08, .16, 0, z1, d+.35)
            if k % 3 == 1:
                for g in (.42, .58):
                    wall.ledge(steel, 'd9d4c6', x+step*g, .05, .9, 1.7, d+.2)
        lo = [wall.at(x, 0, 0)[:2] for x in (a, a+w)]
        back = [wall.at(x, 0, d)[:2] for x in (a+w, a)]
        stone.face('8f8879', [(*p, .02) for p in lo+back])
        steel.face('cfc7b6', [(*p, z1) for p in reversed(lo+back)])
        for k in range(n):
            x, y, _ = wall.at(start+(k+.5)*width/n, 0, d/2)
            glow.box('f2e2bd', x, y, .5, .5, z1-.12, z1-.02)
        # Thin glass and steel hood over the pavement.
        c0, c1 = start+width*.25, start+width*.75
        hood = [wall.at(x, 0, y)[:2] for x, y in ((c0-1, 3.8), (c1+2, 3), (c1, 0), (c0, 0))]
        solid(steel, 'd4d8d6', hood, 4.55, 4.75, bottom=True)
        glow.face('e8d5ae', [(*p, 4.52) for p in reversed([wall.at(x, 0, y)[:2] for x, y in
                                                         ((c0, 3.2), (c1, 2.7), (c1, 2.4), (c0, 2.9))])])


DECK = ROOF-1.6
DX, DY = 13.6, 15.6     # tall roofs lean in the picture that the plan was read from
AXIS = 46.9             # degrees, direction of the northwest wall


def at(x, y):
    return x+DX, y+DY


def pieces(pts, size):
    """Triangles of a flat outline, halved until no edge is longer than size.
    Small pieces stay when most of a large sheet is covered by other parts."""
    todo = [[pts[i] for i in t] for t in tessellate_polygon([[Vector((*p, 0)) for p in pts]])]
    out = []
    while todo:
        t = todo.pop()
        k = max(range(3), key=lambda i: hypot(t[i][0]-t[i-1][0], t[i][1]-t[i-1][1]))
        a, b, c = t[k-1], t[k], t[k-2]
        if hypot(a[0]-b[0], a[1]-b[1]) <= size:
            turn = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            out.append([a, b, c] if turn > 0 else [a, c, b])
            continue
        m = ((a[0]+b[0])/2, (a[1]+b[1])/2)
        todo += [[a, m, c], [m, b, c]]
    return out


def flat(color, pts, z, mat=None):
    """Level sheet, any winding. Concave outlines are cut into triangles."""
    pts = [at(*p) for p in pts]
    tris = tessellate_polygon([[Vector((*p, 0)) for p in pts]])
    for t in tris:
        q = [pts[i] for i in t]
        turn = (q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])
        (mat or stone).face(color, [(*c, z) for c in (q if turn > 0 else q[::-1])])


def smooth(pts, n=3):
    """Closed curve through hand read points."""
    r = []
    for i in range(len(pts)):
        a, b, c, d = [pts[(i+k-1) % len(pts)] for k in range(4)]
        for j in range(n):
            t = j/n
            r.append(tuple(.5*(2*q+(e-o)*t+(2*o-5*q+4*e-f)*t*t+(3*q-o-3*e+f)*t**3) for o, q, e, f in zip(a, b, c, d)))
    return r


def disc(x, y, r, n=14):
    return [(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n)) for i in range(n)]


def tilted(x, y, w, d, turn=AXIS):
    c, s = cos(turn*pi/180), sin(turn*pi/180)
    return [(x+u*c-v*s, y+u*s+v*c) for u, v in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2))]


def block(mat, color, x, y, w, d, lo, hi, turn=AXIS):
    solid(mat, color, [at(*p) for p in tilted(x, y, w, d, turn)], lo, hi)


def tree(x, y, h, rng):
    """Small clipped conifer."""
    x, y = at(x, y)
    r, t = h*.32, rng.choice(['47593a', '51653f', '3f5135'])
    for k in range(4):
        p, q = [(x+r*cos(i*pi/2), y+r*sin(i*pi/2), DECK+.5) for i in (k, k+1)]
        stone.face(t, [p, q, (x, y, DECK+.4+h)])


def fans(x, y, turn=AXIS):
    """Four cooling towers in a square, with round fan cowls."""
    block(stone, '9da09c', x, y, 11.5, 11.5, DECK, DECK+3.2, turn)
    c, s = cos(turn*pi/180), sin(turn*pi/180)
    for u in (-2.8, 2.8):
        for v in (-2.8, 2.8):
            ring = [at(*p) for p in disc(x+u*c-v*s, y+u*s+v*c, 1.75, 8)]
            solid(stone, 'dcdcd6', ring, DECK+3.2, DECK+4.3)
            stone.face('4a4f50', [(*p, DECK+4.32) for p in [((q[0]-ring[0][0]-(ring[4][0]-ring[0][0])/2)*.78+(ring[0][0]+ring[4][0])/2,
                                                            (q[1]-ring[0][1]-(ring[4][1]-ring[0][1])/2)*.78+(ring[0][1]+ring[4][1])/2) for q in ring]])


def louvres(x, y, w, d, z, n, turn=AXIS):
    """Open steel grille over a plant trench."""
    block(steel, '43494a', x, y, w, d, DECK, z-.5, turn)
    c, s = cos(turn*pi/180), sin(turn*pi/180)
    for i in range(n):
        u = -w/2+w*(i+.5)/n
        block(stone, 'c9cac4', x+u*c, y+u*s, .35, d, z-.5, z, turn)
    for v in (-d/2, d/2):
        block(stone, 'd8d8d2', x-v*s, y+v*c, w, .3, DECK, z+.1, turn)


def roof():
    """Park on the roof: lawns, winding path, plant yards and a folded glass hall."""
    inner = [(x*.972, y*.972) for x, y in PLAN]
    # The deck leaves out the sunken glass court at the east corner.
    well = [(47, -17), (20.3, 6.4), (18, -12.4), (28.6, -27.6)]
    core = [p for i, p in enumerate(inner) if i != 3]
    a, b, c, d = inner[3], *[at(*p) for p in well[1:]]
    deck = [core[0], core[1], core[2], a, d, c, b, core[3]]
    for t in pieces(deck, 15):
        stone.face('bfb39c', [(*p, DECK) for p in t])
    for i in range(5):
        p, q, r, t = PLAN[i], PLAN[(i+1) % 5], inner[(i+1) % 5], inner[i]
        stone.face('e4e0d6', [(*p, ROOF), (*q, ROOF), (*r, ROOF), (*t, ROOF)])
        stone.face('b5ab98', [(*t, ROOF), (*r, ROOF), (*r, ROOF-1.6), (*t, ROOF-1.6)])
    pit = DECK-7.5
    flat('4c5254', [(x-DX, y-DY) for x, y in (a, b, c, d)], pit, steel)
    ring = [a, b, c, d]
    for p, q in zip(ring, ring[1:]+ring[:1]):
        w = Bay(q, p)
        for f in range(2):
            lo = pit+f*4.5
            n = max(2, round(w.width/3))
            for i in range(n):
                w.panel(glow if (i+f) % 3 == 0 else steel, ['4c6c79', '5f828d', 'a99c80'][0 if (i+f) % 3 else 2], i*w.width/n, w.width/n, lo, lo+4.1)
            w.panel(stone, 'd9d5ca', 0, w.width, lo+4.1, lo+4.6, .05)
    for p, q in ((b, c), (c, d), (d, a), (a, b)):
        w = Bay(p, q)
        w.ledge(stone, 'e4e0d6', 0, w.width, DECK, ROOF, .3)
    rng = Random(8)
    lawn = [(-29, -2), (-24, 6), (-16, 10), (-7, 7), (4, -3), (10, -12), (17, -16), (20.5, -25), (17, -36), (9, -40.5),
            (2, -37), (-5, -31.5), (-13, -32.5), (-20, -35), (-26, -28), (-25.5, -20), (-24, -14), (-29.5, -8)]
    flat('d6cbb2', smooth([(x*1.1+.6, y*1.09+1) for x, y in lawn], 2), DECK+.03)
    flat('8c9a5c', smooth(lawn), DECK+.12)
    flat('97a566', smooth([(x*.55-3, y*.6-7) for x, y in lawn], 2), DECK+.14)
    flat('86965a', disc(-29, -18, 4.1), DECK+.1)
    flat('86965a', smooth([(-49.5, -36), (-42, -27.5), (-33, -30), (-34, -37), (-42, -44)]), DECK+.1)
    flat('8c9a5c', disc(8.5, -9.5, 5.6), DECK+.16)
    flat('9c9484', disc(-38, -27, 5.4, 18), DECK+.11)
    flat('e7e3d8', disc(-38, -27, 3.7, 18), DECK+.13)
    flat('a58a70', [(-13.5, -34), (-5, -31.5), (2, -37.5), (9.5, -41.5), (7, -50), (-6, -51), (-16, -41)], DECK+.15)
    # Raised beds of low planting in three round lobes.
    for x, y, r in ((-11, 16.5, 5.6), (-9.5, 7, 6.6), (0, 3.5, 7.8)):
        solid(stone, '5f7444', [at(*p) for p in disc(x, y, r, 18)], DECK, DECK+.9+.02*r)
        for _ in range(6):
            a, q = rng.uniform(0, 2*pi), r*rng.uniform(.15, .8)
            u, v = at(x+q*cos(a), y+q*sin(a))
            solid(stone, rng.choice(['566c3e', '697e4b', '4d6238']), [(u+t[0], v+t[1]) for t in disc(0, 0, rng.uniform(.8, 1.4), 6)], DECK+.9, DECK+1.5+rng.random()*.4)
    # Shrub borders and conifers inside the parapet.
    border = [((-28, 21), (-15, 32.5), 3), ((-13, 32), (8, 13), 3.6), ((14, -7), (28, -29), 4), ((26, -31), (13, -43), 3), ((-57, -37), (-46, -47), 3.4)]
    for (x0, y0), (x1, y1), w in border:
        m = hypot(x1-x0, y1-y0)
        nx, ny = -(y1-y0)/m, (x1-x0)/m
        s = -1 if (x0+x1)/2*nx+(y0+y1+20)/2*ny > 0 else 1
        flat('66774a', [(x0, y0), (x1, y1), (x1+s*w*nx, y1+s*w*ny), (x0+s*w*nx, y0+s*w*ny)], DECK+.2)
        for i in range(round(m/2.4)):
            t = (i+.5)*2.4/m
            k = rng.uniform(.4, w)
            tree(x0+(x1-x0)*t+s*k*nx, y0+(y1-y0)*t+s*k*ny, rng.uniform(1.8, 3.6), rng)
    for x, y in ((-26, 14), (-24, 11), (-41, 3), (-38, 1), (-36, -3), (-43, -42), (-46, -39), (-33, -33), (-36, -34), (-25, -35), (-21, -38), (15, -34), (17, -40)):
        tree(x, y, rng.uniform(2, 4), rng)
    # West plant yard with cooling towers behind a screen wall.
    solid(steel, '4e5354', [at(*p) for p in [(-71, -26), (-59, -36.5), (-36, -8), (-48, -2.5)]], DECK, DECK+.6)
    fans(-61.5, -24)
    fans(-54.5, -15.5)
    for x0, y0, x1, y1 in ((-59, -36.5, -53, -29.5), (-54.5, -28.5, -35.5, -7.5), (-35.5, -7.5, -41, -3.5), (-41, -3.5, -48, -2)):
        m = hypot(x1-x0, y1-y0)
        block(stone, 'ddd9ce', (x0+x1)/2, (y0+y1)/2, m, .6, DECK, DECK+3.4, atan2(y1-y0, x1-x0)*180/pi)
    louvres(-60.2, -11.6, 31, 2.6, DECK+2.6, 12)
    louvres(-38.5, 10.8, 29, 4, DECK+2.2, 10)
    # South plant yard.
    fans(-27.5, -43.5)
    fans(-20.5, -54)
    louvres(-37, -52, 9, 13, DECK+3, 8)
    block(stone, 'b9beba', -49.5, -45.5, 6, 9, DECK, DECK+2.8)
    louvres(-17, -64.3, 21, 3.2, DECK+3, 9, 0)
    block(stone, 'd8d5ca', -31, -61.5, 9, 1, DECK, DECK+3.4, -36)
    # Small shelters by the path.
    for x, y, w, d in ((-33, 5, 6, 5.5), (17, 2, 7, 8)):
        block(steel, '5b7680', x, y, w-1, d-1, DECK, DECK+2.6)
        top = [at(*p) for p in tilted(x, y, w, d)]
        mid = (*at(x, y), DECK+4)
        for p, q in zip(top, top[1:]+top[:1]):
            steel.face('aab4b6', [(*p, DECK+2.6), (*q, DECK+2.6), mid])
    # Folded roof of the glass hall where the public passage arrives.
    peak = (*at(-8, -60), DECK+4.6)
    rim = [(-20.5, -45.5), (-15.2, -36), (-9.5, -41.5), (-4, -47), (0, -43.5), (4.5, -47.5), (10.8, -40), (14, -44.5), (3, -55.5), (-3.5, -61.5), (-8.5, -62), (-14.5, -53)]
    lift = [4.4, 6.6, 5.2, 4.2, 6.2, 4.2, 6.4, 4.8, 4.2, 4.2, 4.2, 4.2]
    pts = [(*at(*p), DECK+h) for p, h in zip(rim, lift)]
    for i, (p, q) in enumerate(zip(pts, pts[1:]+pts[:1])):
        steel.face(['93a4ab', 'b4c0c4', 'a3b2b7'][i % 3], [q, p, peak])
        steel.face('5d7f8b' if i % 2 else '6d8e98', [q[:2]+(DECK,), p[:2]+(DECK,), p, q])
        w = Bay(q[:2], p[:2])
        if w.width > 2 and i < 7:
            w.panel(glow, 'cbbd98', .3, w.width-.6, DECK+.2, DECK+2.9, .06)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = Finish('Mosaic granite', .8, .02)
    steel = Finish('Faceted glass and steel', .22, .35)
    glow = Finish('Passage glow', .3, .12, (.5, .41, .28))
    skin()
    shopfronts()
    roof()
    for finish in (stone, steel, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
