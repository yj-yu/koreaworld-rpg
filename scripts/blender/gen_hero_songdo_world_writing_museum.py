"""National Museum of World Writing Systems, Songdo: white walls that curl like pages.

Metres, +X east, Blender +Y north. Every outer wall, both big curls and the
wedge that points south follow the mapped outline. The lawn that runs on from
the park over the roof, the white ribbons that loop across it round gravel
courts, the glazed oval in the east and the small ovals at the foot follow a
satellite picture. The street door on the northeast side, a glass recess in a
dark slatted wall between two smooth white curves, follows a tourism photo. Wall heights,
glazing, garden paths and lighting are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

BASE, THICK = -2.5, .7
WHITE, WHITE2, SHADE, JOINT = 'eeeeea', 'e6e6e1', 'cfd0cc', 'bdbfbb'
STEEL, ROOF = '4b565d', 'c4c3bb'
# Pages as map points: x, z, height of the top edge, clear height below it.
SOUTH = [(2, 17, 7.9, 0), (-2, 17.6, 8.1, 0), (-6, 15.6, 8, 0), (-10, 14.6, 9, 0), (-14.5, 17.4, 9.8, 0), (-16.8, 22, 10.2, 0),
         (-18.6, 29, 10.2, 0), (-20.6, 36, 9.6, 0), (-22.6, 37.4, 9.3, 0), (-23.2, 40, 9, 0), (-22, 43.4, 8.7, 0),
         (-19, 45.8, 8.4, 0), (-15.1, 48.7, 8, 3.1), (-5, 57.2, 7, 3), (8, 68.1, 5.5, 2.6),
         (18, 76.5, 3.7, 0), (25, 82.4, 2.7, 0), (32, 88, 1.7, 0), (38, 92.6, .8, 0), (41.5, 95.4, .4, 0), (44.3, 95.6, .35, 0)]
EAST = [(44.3, 95.6, .35, 0), (46, 84, 2, 0), (49, 65, 4.7, 0), (52, 45, 6.6, 0), (55, 26, 8, 0), (57.6, 9, 9, 0),
        (59, .6, 9.8, 0), (59.5, -3.7, 10.2, 0), (59, -9.8, 10.3, 0), (57.2, -11.5, 10, 0), (54.4, -11.7, 9.6, 0)]
CURL = [(54.4, -11.7, 9.6, 0), (57.4, -15.2, 10.4, 0), (60.6, -19.8, 11.2, 0), (62.3, -24.5, 11.8, 0), (62.1, -28.8, 12, 0), (60, -32.5, 12, 0),
        (57, -35.2, 11.7, 0), (53.2, -36.7, 11.2, 0), (49.4, -36.3, 10.4, 0), (45.8, -33.4, 9.6, 0), (44, -29.4, 9, 0), (44.1, -25.3, 8.4, 0)]
NORTH = [(32.8, -26.4, 8, 0), (36.3, -28.8, 8.4, 0), (39, -31.6, 9.2, 0), (40.8, -36.2, 9.8, 0), (42.3, -42.6, 9.8, 0), (44.7, -47.4, 9.4, 0),
         (39, -52.2, 9, 3.4), (31, -59, 8.6, 3.6), (24, -65, 8.3, 3.4), (19.7, -68.8, 8.2, 0), (15.8, -67.8, 8.5, 0), (12, -64.8, 8.7, 0),
         (9.6, -59.6, 8.4, 0), (7.4, -54, 8.2, 0), (4.8, -50.2, 8.1, 0)]
BACK = [(.4, -54.3, 7.9, 0), (3.3, -59, 8.3, 0), (-10, -70.6, 8.6, 0), (-24.1, -82.9, 8.3, 0), (-34.7, -70.5, 7.7, 0), (-48, -54.6, 7.1, 0), (-62, -37.6, 6.9, 0),
        (-50, -27.8, 7.1, 0), (-39.3, -18.8, 7.3, 0), (-34.4, -24.2, 7.3, 0), (-29.5, -20, 7.3, 0), (-34, -14.3, 7.5, 0),
        (-22, -4, 7.8, 0), (-10, 6.5, 8.1, 0), (2, 17, 7.9, 0)]
DECK = 6.5
# White ribbons on the roof: x, z and height above the lawn at each point.
RIBBONS = [
    [(-51.5, -40, .6), (-50, -43.5, 1.6), (-46, -45.5, 2.6), (-42, -44, 3), (-38, -40, 2.8), (-35, -37.4, 2.6), (-31.5, -36.2, 2.6),
     (-28.4, -37.4, 2.6)],
    [(-30, -36.4, 2.6), (-33.4, -37.8, 2.8), (-34.4, -41, 3), (-32, -44.2, 3.2), (-28.2, -45, 3.4), (-24.6, -42.6, 3.6), (-19.4, -40, 3.8),
     (-16, -36.4, 3.8), (-15.4, -33, 3.5), (-18, -30.6, 3), (-22, -30, 2.8), (-25.6, -32.4, 2.6), (-27, -36.4, 2.6), (-25.4, -41, 3)],
    [(-28.4, -60.4, 1), (-27.6, -54, 2.4), (-26.4, -48, 3.4), (-23.4, -43.4, 3.9), (-18.6, -40.8, 4), (-12, -41, 4), (-7, -43.8, 4), (0, -45, 3.8),
     (5, -42.4, 3.6), (7.4, -37.6, 3.4), (5.6, -32.8, 3.2), (0, -31, 3), (-5, -32.4, 3), (-7.6, -36.6, 3), (-6.6, -41.6, 3.2)],
    [(-25.6, -53.4, 1.4), (-21.4, -56.2, 2.4), (-17, -57, 3), (-12, -55.4, 3), (-9, -52, 2.8), (-8, -48.6, 2.2), (-9.8, -46.2, 1.4), (-13, -45.4, .7)],
    [(-10.4, -53.8, 2.8), (-6, -52.8, 2.8), (-2, -53, 2.6), (2, -55, 2.4)],
    [(-9, -31.4, 3), (-12.4, -29.2, 3.2), (-13.6, -25, 3.4), (-11.4, -21.4, 3.6), (-6, -19.8, 3.8), (-1, -21, 4), (4, -21.4, 4), (9, -19.6, 4.1),
     (14, -15, 4.2), (17.8, -9, 4.2), (18.8, -3.6, 4.1), (16.6, -.8, 4), (11, -1.2, 3.8), (4, -6.6, 3.6), (-3, -13, 3.6), (-5.6, -17.4, 3.7)],
    [(7.6, -34, 3.2), (5.4, -29, 3.2), (5.6, -24.4, 3.4), (8.6, -20.6, 3.8)],
    [(11, -21.4, 1.2), (10, -26.4, 2.2), (12.8, -30.4, 3), (17, -30.8, 3.4), (22, -27.2, 3.6), (26, -22.4, 3.6), (27.4, -18.4, 3.4), (24, -15.8, 3.2),
     (19.6, -13.4, 3), (18.4, -10.4, 3), (20.6, -8.4, 3.2), (24, -10, 3.4), (27, -15, 3.6), (32, -17.4, 3.8), (37, -14.6, 3.8), (39.4, -9, 3.6),
     (38, -4, 3.3), (34, -1.6, 3), (30, -2.8, 3), (26.6, -4.4, 3), (22.6, -4.2, 3), (20, -1, 3), (20.6, 4, 2.8), (24.4, 7.4, 2.6),
     (28.8, 6.2, 2.5), (30.4, 2, 2.6), (28.6, -3, 2.8)],
    [(16.6, -.8, 4), (16.2, 4, 3.6), (17, 10, 3), (20, 15.4, 2.4), (24, 20.4, 1.8), (27.8, 26, 1.8), (29, 29.4, 1.4)],
    [(-41, -38.4, .5), (-37.4, -34, 1.2), (-34, -29, 1.8), (-30, -26, 2.2), (-25, -24.6, 2.4), (-21, -23, 2.2), (-18.2, -20.2, 1.7), (-19, -17, 1), (-23, -14.6, .5)],
]
# Courts inside the loops: ellipse centre, half axes, turn in degrees, colour.
COURTS = [(0, -38, 6.6, 5.9, 0, 'a7a38f'), (-5, -26, 8, 5, 8, 'b9ae95'), (6.6, -10.6, 12.4, 6.6, 42, 'a39f8c'), (-20.6, -35, 4, 3.6, 40, '8d8a72'),
          (33, -9.6, 5.2, 4.8, 0, 'c0a986'), (25.2, 1.4, 4.4, 4.6, 0, 'b59f7c'), (-19, -52.4, 6, 3.6, 0, 'bda684'), (18, -24, 6, 4.4, 50, 'b9a483'),
          (-12, -6.6, 6.4, 5.2, 40, 'c9bb9b'), (17.6, 22.4, 5.4, 4, 0, 'c9bb9b')]
OVAL = [(54.4, -11.7, 9.6, 0), (58, -11.2, 9.4, 0), (60, -7, 9, 0), (59.8, -1, 8.6, 0), (57, 4.6, 8.4, 0), (53, 6.6, 8.4, 0), (49.6, 4, 8.6, 0), (49.2, -1, 9, 0),
        (51.4, -6, 9.4, 0), (54.6, -11.4, 9.7, 0)]
SHARP = {(-24.1, -82.9), (-62, -37.6), (-39.3, -18.8), (-34.4, -24.2), (-29.5, -20), (-34, -14.3), (3.3, -59), (44.7, -47.4), (19.7, -68.8), (44.3, 95.6)}


def smooth(points):
    """Catmull-Rom through bends, straight through marked corners."""
    out = []
    for i in range(len(points)-1):
        b, c = points[i], points[i+1]
        a = points[i-1] if i and b[:2] not in SHARP else [2*p-q for p, q in zip(b, c)]
        d = points[i+2] if i < len(points)-2 and c[:2] not in SHARP else [2*q-p for p, q in zip(b, c)]
        size = ((b[0]-c[0])**2+(b[1]-c[1])**2)**.5
        n = max(1, round(size/2.3)) if size < 13 else round(size/6)
        for j in range(n):
            t = j/n
            v = [.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t**3) for p, q, r, s in zip(a, b, c, d)]
            v[3] = b[3]+(c[3]-b[3])*t if b[3] and c[3] else 0 if t == 0 and not b[3] else max(0, b[3]+(c[3]-b[3])*t)
            out.append((v[0], -v[1], v[2], v[3]))
    p = points[-1]
    return out+[(p[0], -p[1], p[2], p[3])]


def page(points, side, light=True, foot=BASE, thick=THICK):
    """Thick white wall. side is +1 when the outer face is left of the path."""
    path = smooth(points)
    n = len(path)
    normal = []
    for i in range(n):
        a, b = path[max(0, i-1)], path[min(n-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]
        d = (dx*dx+dy*dy)**.5
        normal.append((-dy/d*side, dx/d*side))
    inside = [(p[0]-thick*m[0], p[1]-thick*m[1]) for p, m in zip(path, normal)]
    low = [p[3] if p[3] > 1 else foot for p in path]
    for i in range(n-1):
        p, q = path[i], path[i+1]
        w = [(*p[:2], low[i]), (*q[:2], low[i+1]), (*q[:2], q[2]), (*p[:2], p[2])]
        v = [(*inside[i], low[i]), (*inside[i+1], low[i+1]), (*inside[i+1], q[2]), (*inside[i], p[2])]
        shade = [SHADE, SHADE, WHITE, WHITE] if low[i] <= foot else [WHITE2, WHITE2, WHITE, WHITE]
        stone.face(shade, w[::-1] if side > 0 else w)
        stone.face(WHITE2, v if side > 0 else v[::-1])
        top = [w[3], w[2], v[2], v[3]]
        stone.face('f4f4f1', top[::-1] if side < 0 else top)
        if low[i] > foot or low[i+1] > foot:
            stone.face(SHADE, [w[0], w[1], v[1], v[0]])
            opening(p, q, normal[i], normal[i+1], low[i], low[i+1])
        elif light:
            # Warm line of light along the foot of the wall.
            o = .06
            g = [(p[0]+o*normal[i][0], p[1]+o*normal[i][1], .08), (q[0]+o*normal[i+1][0], q[1]+o*normal[i+1][1], .08)]
            g += [(*g[1][:2], .3), (*g[0][:2], .3)]
            glow.face('d9d4c4', g[::-1] if side > 0 else g)
    for i in (0, n-1):
        p, v = path[i], inside[i]
        stone.face(WHITE2, [(*p[:2], low[i]), (*v, low[i]), (*v, p[2]), (*p[:2], p[2])])
    return path, inside


def opening(p, q, m, n, lo, hi):
    """Glass wall set back under a page that lifts off the ground."""
    set_ = 2.4
    a = (p[0]-set_*m[0], p[1]-set_*m[1])
    b = (q[0]-set_*n[0], q[1]-set_*n[1])
    lo, hi = max(lo, 2.6), max(hi, 2.6)
    curtain(a, b, lo, hi, m, 2)
    sill = [(*p[:2], .12), (*q[:2], .12), (*b, .12), (*a, .12)]
    stone.face('b9b7af', sill)
    stone.face('a5a39b', [(*p[:2], BASE), (*q[:2], BASE), (*q[:2], .12), (*p[:2], .12)])
    stone.face('dcdcd7', [(*p[:2], lo), (*q[:2], hi), (*b, hi), (*a, lo)])


def curtain(a, b, za, zb, m, panes, lit=True, foot=.1):
    """Tall panes with slim posts. m points outward."""
    for k in range(panes):
        s, t = k/panes, (k+1)/panes
        c = [(a[0]+(b[0]-a[0])*r, a[1]+(b[1]-a[1])*r, h) for r, h in ((s, foot), (t, foot), (t, zb), (s, za))]
        warm = lit and rng.random() < .45
        (glow if warm else steel).face('7d7f74' if warm else rng.choice(['5a7480', '4f6975', '66808b']), c)
        x, y = c[0][0]+m[0]*.08, c[0][1]+m[1]*.08
        steel.box(STEEL, x, y, .1, .1, foot, za)
    u = [(p[0]+m[0]*.1, p[1]+m[1]*.1, foot+2.25) for p in (a, b)]
    beam(steel, STEEL, *u, .08, .1, (0, 1, 3), False)


def lawn(points):
    stone.face(rng.choice(GRASS), points)


GRASS = ['73834f', '7a8a55', '81905b', '788853']


def wedge():
    """Rows across the lawn that climbs from the southern tip to the lobby."""
    west = [p for p in smooth(SOUTH) if p[1] < -17.2 and p[0] < -14 or p[1] < -40]
    east = smooth(EAST)[:-4][::-1]

    def along(path, y):
        for a, b in zip(path, path[1:]):
            if a[1] >= y >= b[1]:
                t = (a[1]-y)/((a[1]-b[1]) or 1)
                return [p+(q-p)*t for p, q in zip(a, b)]
        return path[0] if y > path[0][1] else path[-1]
    rows, n = [], 18
    for i in range(n+1):
        y = -17.3-(95.4-17.3)*i/n
        a, b = along(west, y), along(east, y)
        h = min(a[2], b[2], DECK+1.1) if i else DECK+1.1
        rows.append((a[:2], b[:2], h-min(1.1, .05+h*.2)))
    return rows


def garden(poly, z, step, tones):
    """Lawn inside any outline, triangulated so that the green can vary."""
    pts = [Vector(p) for p in poly]
    grid = []
    y = min(p.y for p in pts)+step/2
    while y < max(p.y for p in pts):
        x = min(p.x for p in pts)+step/2
        while x < max(p.x for p in pts):
            hits = sum((a.y > y) != (b.y > y) and x < a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y) for a, b in zip(pts, pts[1:]+pts[:1]))
            if hits % 2 and min((Vector((x, y))-p).length for p in pts) > step*.4:
                grid.append(Vector((x+rng.uniform(-.2, .2)*step, y+rng.uniform(-.2, .2)*step)))
            x += step
        y += step
    verts, _, faces, *_ = delaunay_2d_cdt(pts+grid, [], [list(range(len(pts)))], 1, 1e-4)
    tone = [rng.choice(tones) for _ in verts]
    for f in faces:
        q = [Vector(verts[i]) for i in f]
        f = f if (q[1]-q[0]).cross(q[2]-q[0]) > 0 else f[::-1]
        stone.face([tone[i] for i in f], [(*verts[i], z) for i in f])


def ellipse(x, z, a, b, turn, k=1., n=20):
    c, s = cos(radians(-turn)), sin(radians(-turn))
    return [(x+k*(a*cos(t)*c-b*sin(t)*s), -z+k*(a*cos(t)*s+b*sin(t)*c)) for t in (2*pi*i/n for i in range(n))]


def ribbons():
    """White walls that wander over the lawn and close round the courts."""
    for x, z, a, b, turn, color in COURTS:
        h = DECK-.05 if z < 15 else 6.1
        stone.face('8f8b7a', [(*p, h+.1) for p in ellipse(x, z, a, b, turn)])
        stone.face(color, [(*p, h+.13) for p in ellipse(x, z, a, b, turn, .94)])
    for r in RIBBONS:
        page([(x, z, DECK+h, 0) for x, z, h in r], 1, False, DECK-1.4, 1.1)
    # Glass drum of the upper hall inside the largest loop, a planted light court in the next.
    ring = ellipse(6.6, -10.6, 9.6, 4.6, 42, 1, 24)
    for a, b in zip(ring, ring[1:]+ring[:1]):
        d = Vector((b[1]-a[1], a[0]-b[0])).normalized()
        curtain(a, b, DECK+2.6, DECK+2.6, d, 1, foot=DECK)
        solid(stone, WHITE2, [a, b, (b[0]-d.x*.4, b[1]-d.y*.4), (a[0]-d.x*.4, a[1]-d.y*.4)], DECK+2.55, DECK+3)
    stone.face('c9c6ba', [(*p, DECK+2.9) for p in ring])
    for x, z in ((-6, -26), (-3, -27)):
        stone.box('a08d6c', x, -z, 1.8, .5, DECK, DECK+.55)
    # Glazed oval in the east and the two small ovals on the park path.
    page(OVAL, -1, False)
    steel.face('7f989d', [(x, -z, DECK+1.2) for x, z, *_ in OVAL[:-1]][::-1])
    for x, z, a, b, turn, h, color in ((-12.4, 40.6, 5, 5.8, 10, 1.2, None), (-21, 42, 2.6, 4.4, 12, 1.4, 'd3d8d4')):
        lo = 5.6 if x > -20 else 8
        o = ellipse(x, z, a, b, turn, 1, 18)
        page([(p[0], -p[1], lo+h, 0) for p in o+o[:1]], -1, False, BASE if color else lo-1.4, .6)
        if color:
            stone.face(color, [(*p, lo+.8) for p in ellipse(x, z, a, b, turn, .9, 18)])


def roofs():
    # Lawn over the whole building north of the climbing wedge.
    path = lambda p: [(x, y) for x, y, *_ in smooth(p)]
    west = [p for p in path(SOUTH)[1:] if p[1] > -17.3 or p[0] > -14]
    west = west[:next((i for i, p in enumerate(west) if p[1] < -17.3 and p[0] < -10), len(west))]
    east = [p for p in path(EAST) if p[1] > -17.3]
    a, b, _ = wedge()[0]
    ground = path(BACK)+west+[a, b]+east+path(CURL)[1:]+path(NORTH)[:-1]
    clean = [p for i, p in enumerate(ground) if (Vector(p)-Vector(ground[i-1])).length > .15]
    garden(clean, DECK, 7, GRASS)
    # Hedges like broken lines of text near the back wall.
    ux, uy, vx, vy = .76, -.65, .65, .76

    def strip(cx, cy, w, d, color, h, top):
        solid(stone, color, [(cx+u*ux+v*vx, cy+u*uy+v*vy) for u, v in rect(0, 0, w, d)], h, top)
    for k in range(4):
        for x, y, w in ((-27, 72, 13), (24, 50, 12)):
            strip(x+vx*(k*2.1-5), y+vy*(k*2.1-5), w-(k*5 % 4), .55, rng.choice(['56683f', '5f7147', '4f6139']), DECK, DECK+.6)
    rows = wedge()
    a, b, h = rows[0]
    for i, ((a, b, h), (c, d, k)) in enumerate(zip(rows, rows[1:])):
        def cut(p, q, t, z):
            return p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t, z
        # The path sways a little and widens before the door.
        m0, m1 = [.6+.22*(j/18)**2-.1*sin(j/18*2*pi) for j in (i, i+1)]
        w0, w1 = [min(.2, 1.6/max(4, ((p[0]-q[0])**2+(p[1]-q[1])**2)**.5)) for p, q in ((a, b), (c, d))]
        for s0, s1, t0, t1, path_ in ((0, m0-w0, 0, m1-w1, 0), (m0-w0, m0+w0, m1-w1, m1+w1, 1), (m0+w0, 1, m1+w1, 1, 0)):
            q = [cut(a, b, s0, h), cut(c, d, t0, k), cut(c, d, t1, k), cut(a, b, s1, h)]
            stone.face('cbc7ba' if path_ else [rng.choice(GRASS) for _ in q], q)


def court():
    """Entrance between the two curling pages."""
    a, b = (33.4, 25.2), (43.6, 24.4)
    m = (.08, 1)
    # Dark slatted wall with a recessed glass door, as in a tourism photo.
    dx, dy = (b[0]-a[0])/10.23, (b[1]-a[1])/10.23

    def on(u, h, k=0.):
        return a[0]+dx*u+m[0]*k, a[1]+dy*u+m[1]*k, h
    for u0, u1, lo in ((-.4, 2.6, .1), (7.4, 11.4, .1), (2.6, 7.4, 3)):
        for k in range(round((5.3-lo)/.2)):
            h = lo+.2*k
            steel.face(rng.choice(['4a4b49', '515250', '454644']), [on(u1, h), on(u0, h), on(u0, h+.17), on(u1, h+.17)])
            steel.face('2c2d2c', [on(u1, h+.17), on(u0, h+.17), on(u0, h+.2), on(u1, h+.2)])
    curtain(on(7.4, 0, -.9)[:2], on(2.6, 0, -.9)[:2], 3, 3, m, 4)
    for u in (2.6, 7.4):
        q = [on(u, .1), on(u, .1, -.9), on(u, 3, -.9), on(u, 3)]
        steel.face('3a3b39', q[::-1] if u > 5 else q)
    stone.face('b7b5ad', [(33, 25.5, .1), (44, 24.6, .1), (44.4, 31.5, .1), (39, 31.8, .1), (35.8, 28.6, .1)])
    solid(stone, WHITE, [(32.6, 23), (44.4, 22.4), (44.2, 28.6), (36.2, 28.9), (33.6, 26.6)], 5.25, DECK+.9, bottom=True)
    for x in (37, 40, 43):
        glow.box('e9e2cc', x-.8, 26.8, .5, .5, 5.18, 5.26)
    # Railing along the lawn above the door.
    for i in range(9):
        steel.box('6d7272', 33.4+1.3*i, 28.2-.04*i, .05, .05, DECK, DECK+1.9)
    for h in (1.2, 1.55, 1.86):
        beam(steel, '6d7272', (33.4, 28.2, DECK+h), (43.8, 27.9, DECK+h), .05, .05, (0, 1, 2, 3), False)
    # Slot of glass where the north page ends beside the back rooms.
    curtain((4.6, 50.6), (.9, 53.8), DECK, DECK, (.66, .75), 2, False)


def details():
    # Service door in the notch of the west side.
    a, b = (-37.4, 21.4), (-31.4, 17.0)
    for (x, y), (u, v) in (((-38.6, 18.9), (-34.9, 23.1)), ((-29.9, 19.4), (-33.4, 15.2))):
        d = ((u-x)**2+(v-y)**2)**.5
        m = ((v-y)/d, -(u-x)/d)
        if x < -35:
            m = (-m[0]*-1, -m[1]*-1)
        f = [(x+m[0]*.1, y+m[1]*.1, .1), (u+m[0]*.1, v+m[1]*.1, .1), (u+m[0]*.1, v+m[1]*.1, 2.7), (x+m[0]*.1, y+m[1]*.1, 2.7)]
        steel.face('56676f', f)
    # Plant screen on the back lawn.
    plan = [(-51+u*.76+v*.65, 37-u*.65+v*.76) for u, v in rect(0, 0, 6, 9)]
    solid(steel, '9aa3a5', plan, DECK, DECK+1.6)


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('White cast concrete and roof')
    rng = Random(1443)
    page(SOUTH, -1)
    page(EAST, -1)
    page(CURL, -1)
    page(NORTH, -1)
    page(BACK, -1)
    roofs()
    ribbons()
    court()
    details()
    export('songdo-world-writing-museum', mats)
