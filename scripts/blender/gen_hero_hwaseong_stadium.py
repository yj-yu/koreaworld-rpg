"""Main stadium of the Hwaseong sports complex and the arena under one skin.

Metres, plan points (x, z) with x east and z south. One free form metal roof
runs from the arena in the northwest round the stadium and ends in two tips
beside the open south stand. Its plan, the seam lines, the court between the
two halls, the pale inner strip, the track and the seats follow the satellite
picture. All heights, the wall below the roof and the lighting are estimates.
"""
from math import cos, hypot, pi, sin, sqrt
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_national_maritime_museum import Site, inset, lerp, spline
from gen_hero_incheon_port_intl_terminal import even

P = 5.1                      # Pitch above the ground at the pivot.
SILVER, PALE, CONC, SAND = 'c6cbce', 'dfe2e2', 'b5b3ab', 'c0b49e'


def west(pts):
    return [((x-500)/5-97.6, (y-500)/5-55.5) for x, y in pts]


def south(pts):
    return [((x-1500)/4.1667+44.4, (y-500)/4.1667+99.9) for x, y in pts]


def mid(pts):
    return [((x-600)/4, (y-600)/4) for x, y in pts]


# Edge of the shell from the west tip over the arena and the north to the east tip.
EDGE = (south([(1285, 690), (1205, 640), (1150, 580), (1110, 510), (1085, 430), (1063, 330), (1055, 250)])
        + west([(668, 890), (655, 830), (630, 770), (590, 715), (530, 670), (460, 638), (380, 625), (290, 612),
                (215, 585), (165, 545), (115, 490), (85, 420), (74, 340), (80, 260), (105, 200), (150, 150),
                (210, 112), (290, 92), (380, 84), (470, 88), (560, 110), (640, 145), (720, 180), (800, 210), (880, 232)])
        + [(0, -105), (25, -103.5), (50, -103.5), (75, -102), (95, -97.5), (115, -87), (132, -72.5), (150, -53),
           (164, -26), (171, 6), (171.5, 41), (165.5, 71), (151, 102.8), (136, 126), (114.7, 145)])
METAL = (south([(1305, 575), (1270, 530), (1225, 450), (1195, 370), (1175, 280), (1172, 200), (1180, 120)])
         + mid([(480, 610), (490, 570), (520, 500), (560, 430), (610, 375), (670, 325), (750, 292), (830, 283), (900, 292),
                (960, 315), (1010, 350), (1060, 400), (1100, 460), (1125, 540), (1133, 640)])
         + south([(1870, 200), (1868, 300), (1850, 390), (1820, 460), (1790, 520), (1772, 555)]))
INNER = (south([(1300, 545), (1255, 440), (1232, 330), (1228, 250), (1228, 150)])
         + mid([(525, 620), (540, 540), (570, 470), (610, 405), (650, 365), (700, 335), (760, 315), (830, 308), (900, 318),
                (950, 335), (1000, 375), (1040, 430), (1065, 500), (1080, 580), (1085, 680)])
         + south([(1822, 200), (1822, 300), (1815, 400), (1795, 470), (1774, 540)]))
HOLE = west([(740, 266), (790, 285), (850, 315), (873, 350), (865, 410), (830, 470), (780, 560), (735, 650), (700, 690),
             (655, 697), (615, 672), (600, 635), (605, 580), (625, 490), (645, 390), (662, 320), (695, 283)])
SEAMS = [west([(772, 248), (700, 215), (620, 180), (540, 152), (470, 138), (400, 133), (330, 138), (260, 155), (200, 185),
               (150, 235), (118, 300), (106, 370), (108, 430), (135, 480), (180, 530), (240, 565), (300, 583), (380, 600),
               (460, 622), (530, 655), (590, 695), (635, 745), (660, 800), (675, 875)]),
         mid([(430, 178), (540, 205), (640, 222), (710, 222)]),
         south([(1283, 680), (1250, 655), (1200, 610), (1150, 530), (1110, 450), (1080, 370), (1062, 280)])
         + west([(682, 880), (695, 790), (725, 690), (770, 600), (830, 520), (900, 450)])
         + mid([(600, 290), (650, 262), (720, 232), (820, 220), (920, 228), (1000, 250), (1080, 300), (1140, 360)])
         + [(149, -40), (159, -12), (163, 10), (163, 35), (160, 62), (151, 86), (140, 107), (126, 129), (115, 140)]]
FRONT = [(1, -30), (3, -45), (12, -56), (30, -66), (57, -71), (80, -70), (97, -61), (110, -43), (116, -20), (118, 10),
         (118, 40), (117, 65), (114, 85), (109, 98), (92.4, 110.7), (68, 119), (54, 120), (35, 117), (18, 107), (7, 97.5),
         (2.4, 85), (1.5, 60), (1, 30), (0, 0)]
BACK_S = [(114.7, 145), (98, 151), (82.8, 154.6), (68, 156.8), (54, 157.5), (37, 156), (20.4, 153), (6, 149.5), (-7.2, 145.5)]
CREST = [(-46, 30, 36), (-32, 90, 31), (-8, 128, 23), (150, 20, 36), (138, 90, 31), (114, 128, 23), (55, -92, 28),
         (115, -65, 31), (0, -72, 29), (-62, -10, 26), (-35, -98, 26), (-26, -60, 28), (-66, -60, 27.5), (-120, -72, 30.5),
         (-170, -76, 27), (-110, -122, 27), (-120, -44, 26.5), (-20, 30, 34.5), (122, 30, 34.5), (57, -76, 27.5)]
# Ground relative to the pivot, from the terrain grid of the game.
GX, GZ = [-180, -120, -60, 0, 60, 120, 180], [-140, -80, -20, 40, 100, 160]
GROUND = [[5, 6, 8, 6, 6, 5, 8], [5, 4, 5, 4, 4, 5, 6], [3, -1, -1, 2, 3, 3, 3], [3, -2, 0, -3, -2, 0, 0],
          [-2, -3, -5, -7, -5, -4, -4], [-5, -7, -7, -7, -5, -5, -6]]
SOUTH_GATE, NORTH_GATE = ((-82, -26), (-60, 2)), ((-52, -118), (-4, -98))
PITCH_GATE = ((74, -112), (94, -92))


def ground(x, z):
    i = min(5, max(0, int((x+180)//60)))
    j = min(4, max(0, int((z+140)//60)))
    u, v = min(1, max(0, (x-GX[i])/60)), min(1, max(0, (z-GZ[j])/60))
    a, b = GROUND[j][i:i+2], GROUND[j+1][i:i+2]
    return (a[0]*(1-u)+a[1]*u)*(1-v)+(b[0]*(1-u)+b[1]*u)*v


def kernel(r2):
    return r2*np.log(r2+1e-9)


def fit():
    """Thin plate through the crest heights."""
    p = np.array(CREST, float)
    x = p[:, :2]/100
    n = len(p)
    d = ((x[:, None]-x[None])**2).sum(-1)
    q = np.hstack([np.ones((n, 1)), x])
    a = np.block([[kernel(d)+np.eye(n)*.004, q], [q.T, np.zeros((3, 3))]])
    return x, np.linalg.solve(a, np.concatenate([p[:, 2], np.zeros(3)]))


CX, CW = fit()


def crest(x, z):
    p = np.array([x, z])/100
    return float(kernel(((CX-p)**2).sum(-1)) @ CW[:-3] + CW[-3]+CW[-2]*p[0]+CW[-1]*p[1])


def away(x, z, line):
    best = 1e9
    for a, b in zip(line, line[1:]):
        dx, dz = b[0]-a[0], b[1]-a[1]
        t = max(0, min(1, ((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
        best = min(best, hypot(x-a[0]-dx*t, z-a[1]-dz*t))
    return best


def shoulder(x, z):
    """Width of the rounded edge, broad in the north and slim in the south."""
    return 7+4*max(0, min(1, (-75-z)/30))


def roof_h(x, z, edge):
    w = shoulder(x, z)
    t = max(0, 1-away(x, z, edge)/w)
    return crest(x, z)-.62*w*(1-sqrt(max(0, 1-t*t)))


def inside(x, z, poly):
    hit = False
    for (a, b), (p, q) in zip(poly, poly[1:]+poly[:1]):
        if (b > z) != (q > z) and x < (p-a)*(z-b)/(q-b)+a:
            hit = not hit
    return hit


def within(p, box):
    return box[0][0] < p[0] < box[1][0] and box[0][1] < p[1] < box[1][1]


def smooth(k, name, verts, faces, colors):
    """Curved sheet metal: shared corners, so that light runs over it."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ca = me.color_attributes.new(name='Finish', type='BYTE_COLOR', domain='POINT')
    for d, c in zip(ca.data, colors):
        d.color_srgb = (*[v/255 for v in bytes.fromhex(c)], 1)
    me.materials.append(k.s.mat)
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    bpy.context.collection.objects.link(bpy.data.objects.new(name, me))


def shell(k, edge):
    """Smooth roof skin. The mesh follows the edge, the court and the inner strip."""
    metal, inner, hole = even(spline(METAL, 2), 44), even(spline(INNER, 2), 44), spline(HOLE+HOLE[:1], 1)[:-1]
    region = edge+inner[::-1]
    pts = edge+inner+hole+metal
    n0, n1, n2 = len(edge), len(edge)+len(inner), len(edge)+len(inner)+len(hole)
    cons = [(i, i+1) for i in range(n1-1) if i != n0-1]+[(i, i+1) for i in range(n1, n2-1)]+[(n2-1, n1)]
    cons += [(i, i+1) for i in range(n2, len(pts)-1)]
    for f in (.12, .4, .95):
        ring = [(x, z) for (x, z), (u, v) in zip(inset(edge, 1), edge)]
        for (x, z), (u, v) in zip(ring[1:-1], edge[1:-1]):
            w = shoulder(u, v)*f
            s = 1 if inside(x, z, region) else -1
            q = (u+(x-u)*w*s, v+(z-v)*w*s)
            if away(*q, edge) > w*.8:
                pts.append(q)
    step = 16
    for i in range(-14, 15):
        for j in range(-11, 14):
            q = (i*step+(j % 2)*step/2, j*step*.9)
            if away(*q, edge) > shoulder(*q)+3 and away(*q, inner) > 4 and away(*q, metal) > 4 and away(*q, hole+hole[:1]) > 4:
                if inside(*q, region) and not inside(*q, hole):
                    pts.append(q)
    out = delaunay_2d_cdt([Vector(p) for p in pts], cons, [], 0, .01)
    v2, tris = out[0], out[2]
    strip = metal+inner[::-1]
    heights = [roof_h(p[0], p[1], edge) for p in v2]
    top, pale = [], []
    for t in tris:
        x, z = (sum(v2[i][c] for i in t)/len(t) for c in (0, 1))
        if inside(x, z, region) and not inside(x, z, hole):
            (pale if inside(x, z, strip) else top).append(list(t))
    for name, faces, color in (('Roof', top, SILVER), ('Strip', pale, SAND)):
        used = sorted({i for t in faces for i in t})
        at = {v: i for i, v in enumerate(used)}
        verts = [(v2[i][0], -v2[i][1], heights[i]) for i in used]
        quads = []
        for t in faces:
            a, b, c = (verts[at[i]] for i in t)
            up = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) > 0
            quads.append([at[i] for i in (t if up else t[::-1])])
        smooth(k, name, verts, quads, [color]*len(verts))
        for q in quads:      # ceiling seen from the seats and the court
            k.s.face('878d8f' if name == 'Roof' else 'a89e8b', [(verts[i][0], verts[i][1], verts[i][2]-1.1) for i in q[::-1]])

    def rim(line, color, up=.12, down=1.1, flip=False):
        l = line[::-1] if flip else line
        hs = [roof_h(*p, edge) for p in l]
        k.strip(k.s, color, color, l, [h-down for h in hs], l, [h+up for h in hs])
    rim(inner, 'd8d5cc', flip=True)
    rim(hole+hole[:1], PALE)
    for a, b in ((edge[0], metal[0]), (metal[0], inner[0]), (inner[-1], metal[-1]), (metal[-1], edge[-1])):
        rim(even([a, b], 4), PALE, flip=False)
    # Gutters: dark lines of half a metre.
    for s in SEAMS:
        l = spline(s, 1)
        a, b = inset(l, .28), inset(l, -.28)
        k.strip(k.s, '565d61', '565d61', b, [roof_h(*p, edge)+.42 for p in b], a, [roof_h(*p, edge)+.42 for p in a])
    for t in (.33, .66):
        l = [min(metal, key=lambda m: hypot(m[0]-p[0], m[1]-p[1])) for p in inner]
        l = [lerp(p, q, t) for p, q in zip(inner, l)]
        a, b = inset(l, .2), inset(l, -.2)
        k.strip(k.s, '98907e', '98907e', b, [roof_h(*p, edge)+.14 for p in b], a, [roof_h(*p, edge)+.14 for p in a])
    # Floodlights below the inner strip.
    for i in range(3, len(inner)-3, 2):
        x, z = inner[i]
        h = roof_h(x, z, edge)-1.15
        k.box(k.l, 'f2f1e6', x-.8, x+.8, z-.8, z+.8, h-.4, h)


def skirt(k, edge):
    """Metal wall that swells, turns in and hangs over a glazed ground floor."""
    n = len(edge)
    side = inset(edge, 1)
    s = 1 if inside(*side[n//2], edge+INNER[::-1]) else -1
    ring = lambda d: [(p[0]+(q[0]-p[0])*s*d, p[1]+(q[1]-p[1])*s*d) for p, q in zip(edge, side)]
    top = [roof_h(*p, edge) for p in edge]
    gate = [within(p, SOUTH_GATE) or within(p, NORTH_GATE) for p in edge]
    lip = []
    for i, p in enumerate(edge):
        near = min((abs(i-j) for j in range(n) if gate[j]), default=9)
        lip.append(ground(*p)+5+4.5*max(0, 1-near/5))
    rows = [(0, 0), (-.55, .22), (-.5, .5), (.5, .8), (2.4, 1)]
    skin = [(ring(d), [t+(l-t)*f for t, l in zip(top, lip)]) for d, f in rows]
    flip = s < 0
    rev = lambda c: c[::-1] if flip else c

    def strip(mat, c0, c1, a, ha, b, hb, **o):
        k.strip(mat, c0, c1, rev(a), rev(ha), rev(b), rev(hb), **o)
    tones = [SILVER, 'c5cacd', 'c0c5c8', 'b9bec1', 'a4aaad']
    verts = [(p[0], -p[1], h) for r, hs in skin for p, h in zip(r, hs)]
    faces = [(j*n+i, j*n+i+1, j*n+n+i+1, j*n+n+i) for j in range(4) for i in range(n-1)]
    smooth(k, 'Wall', verts, faces if flip else [f[::-1] for f in faces], [c for c in tones for _ in range(n)])
    a, ha = skin[-1]
    back = ring(5)
    strip(k.s, '8b9092', PALE, back, ha, a, ha)
    # Small openings cut through the metal, denser toward the gates.
    for i in range(2, n-3):
        for row in range(3):
            f = .3+.2*row
            m = k.rng.random()
            if m > .5:
                continue
            j = i+1
            q0, q1 = lerp(edge[i], edge[j], .15), lerp(edge[i], edge[j], .15+.3+.5*m)
            h = top[i]+(lip[i]-top[i])*f
            d = .62 if f < .55 else .42
            e = k.edge(*((q1, q0) if flip else (q0, q1)))
            hh = .5+.5*(row == 1)
            mat = k.l if k.rng.random() < .35 else k.g
            e.panel(mat, '3f4a50', 0, e.width, h-hh, h, d+.12)
    # Ground floor glass with posts, open at both gates.
    for i in range(n-1):
        if gate[i] or gate[i+1] or within(lerp(edge[i], edge[i+1], .5), PITCH_GATE):
            continue
        a, b = back[i], back[i+1]
        e = k.edge(*((b, a) if flip else (a, b)))
        g = min(ground(*a), ground(*b))-3
        hi = max(ha[i], ha[i+1])
        mid_ = max(ground(*a), ground(*b))+.5
        e.panel(k.s, '8d8d87', 0, e.width, g, mid_)
        lit = i % 3 == 0
        e.panel(k.l if lit else k.g, '8f9386' if lit else k.rng.choice(['4d6068', '586b72', '455860']), 0, e.width, mid_, hi)
        e.ledge(k.s, PALE, 0, .35, g, hi, .3)
    return back, gate, flip


def court(k, edge, back, gate, flip):
    """Glass fronts of both halls toward the covered court."""
    hall = [i for i in range(len(edge)) if gate[i]]
    split = next(i for i, j in zip(hall, hall[1:]) if j > i+1)
    s0, s1, n0, n1 = hall[0]-1, split+1, next(j for j in hall if j > split)-1, hall[-1]+1
    arena = [back[s1], (-80, -32), (-76, -60), (-69, -92), back[n0]]
    bowl = [back[n1], (-14, -80), (-27, -58), (-42, -30), (-53, -8), back[s0]]
    for line in (arena, bowl):
        for a, b in zip(line, line[1:]):
            e = k.edge(a, b)
            hi = min(roof_h(*a, edge), roof_h(*b, edge))-.9
            lo = min(ground(*a), ground(*b))+.6
            e.panel(k.s, '8d8d87', 0, e.width, lo-5, lo)
            k.glazing(e, 0, e.width, lo, hi-3, max(2, round(e.width/3.4)), 4, .4, w=.18)
            k.s.face('a9aeb1', [e.at(0, hi-3, .1), e.at(e.width, hi-3, .1), e.at(e.width, roof_h(*b, edge)-.5, .1), e.at(0, roof_h(*a, edge)-.5, .1)])


def bowl(k, edge):
    """Two tiers of seats, low behind the north goal, open to the south."""
    c = (58, 26)
    n = 60
    rim = edge+BACK_S[1:-1]

    def hit(poly, t, cut=0):
        best = None
        dx, dz = cos(t), sin(t)
        for a, b in zip(poly, poly[1:]+poly[:1]):
            ex, ez = b[0]-a[0], b[1]-a[1]
            det = ex*dz-ez*dx
            if abs(det) < 1e-9:
                continue
            u = ((a[0]-c[0])*ez-(a[1]-c[1])*ex)/-det
            v = (dx*(a[1]-c[1])-dz*(a[0]-c[0]))/det
            if u > 0 and -1e-6 <= v <= 1+1e-6 and (best is None or u < best):
                best = u
        return best
    front = spline(FRONT+FRONT[:1], 2)[:-1]
    # Toward the arena the back of the stand follows the court, not the shell.
    west_ring = [(-14, -80), (-27, -58), (-42, -30), (-53, -8)]
    ts, f, b, hi, col = [], [], [], [], []
    ring_poly = [p for p in rim if not (p[0] < -4 and p[1] < 0) and not (p[0] < 0 and p[1] < -90)]
    i0 = next(i for i, p in enumerate(ring_poly) if p[1] < -90)
    ring_poly = ring_poly[:i0]+west_ring[::-1]+ring_poly[i0:]
    for i in range(n):
        t = 2*pi*i/n
        a, d = hit(front, t), hit(ring_poly, t)
        side, sy = abs(cos(t)), sin(t)
        open_ = 1.1 if sy > .85 else 6
        ts.append(t)
        f.append((c[0]+a*cos(t), c[1]+a*sin(t)))
        e = d-open_
        b.append((c[0]+e*cos(t), c[1]+e*sin(t)))
        hi.append(P+(8+13*min(1, side*1.25)**1.5 if sy < 0 else 13+8*min(1, side*1.2)**1.5))
    gate = 47
    rows = 5

    def tier(i, s0, s1, h0, h1, color):
        j = (i+1) % n
        at = lambda q, s: lerp(f[q], b[q], s)
        for r in range(rows):
            u, v = s0+(s1-s0)*r/rows, s0+(s1-s0)*(r+1)/rows
            w = u+(v-u)*.5
            z0, z1 = [[h0(q)+(h1(q)-h0(q))*(r+m)/rows for q in (i, j)] for m in (0, 1)]
            loop = lambda s, hh, d=0: [(*[at(q, s)[0], -at(q, s)[1]], y+d) for q, y in zip((i, j), hh)]
            for mat, cc, lo, up in ((k.s, color, loop(u, z0), loop(u, z0, .5)), (k.s, color, loop(u, z0, .5), loop(w, z0, .5)),
                                    (k.s, '9b9c97', loop(w, z0, .5), loop(v, z1))):
                q4 = [lo[0], up[0], up[1], lo[1]]
                mat.face(cc, q4)
    walk = lambda q: P+1.3+(hi[q]-P)*.3
    for i in range(n):
        j = (i+1) % n
        if i == gate:
            continue
        sy, sx = sin(ts[i]), cos(ts[i])
        lower = '5f6f74' if sy > .72 else 'a9aba4'
        upper = '5f6f74' if sy > .72 else 'c8bc9a'
        if i % 6 == 3:
            lower = upper = 'b9b9b3'
        F, W0, W1 = f, [lerp(f[q], b[q], .4) for q in range(n)], [lerp(f[q], b[q], .47) for q in range(n)]
        k.s.face(CONC, [(F[j][0], -F[j][1], P-.3), (F[i][0], -F[i][1], P-.3), (F[i][0], -F[i][1], P+1.3), (F[j][0], -F[j][1], P+1.3)][::-1])
        tier(i, 0, .4, lambda q: P+1.3, lambda q: walk(q), lower)
        k.s.face('b7b6af', [(W0[i][0], -W0[i][1], walk(i)), (W1[i][0], -W1[i][1], walk(i)), (W1[j][0], -W1[j][1], walk(j)), (W0[j][0], -W0[j][1], walk(j))])
        up = lambda q: walk(q)+1.6
        k.s.face('d9d9d3', [(W1[i][0], -W1[i][1], walk(i)), (W1[i][0], -W1[i][1], up(i)), (W1[j][0], -W1[j][1], up(j)), (W1[j][0], -W1[j][1], walk(j))])
        tier(i, .47, 1, up, lambda q: hi[q], upper)
        # Back wall inside the hall, and the street side of the open south stand.
        lo, tp = [ground(*b[q])-3 for q in (i, j)], [hi[q]+1.1 for q in (i, j)]
        k.s.face(PALE, [(b[i][0], -b[i][1], hi[i]), (b[i][0], -b[i][1], tp[0]), (b[j][0], -b[j][1], tp[1]), (b[j][0], -b[j][1], hi[j])])
        e = k.edge(b[j], b[i])
        if sy > .8:
            e.panel(k.s, CONC, 0, e.width, min(lo), min(tp))
            e.ledge(k.s, 'c9c8c1', 0, .9, min(lo), min(tp)-.6, 1)
            e.ledge(k.s, 'c9c8c1', 0, e.width, P-1, P-.2, .7)
            for y0, y1 in ((-3.6, 3.6), (P+.6, P+4.4), (P+5.8, P+9.6)):
                on = k.rng.random() < .4
                e.panel(k.l if on else k.g, '9a937c' if on else '424f56', 1.5, e.width-2.2, y0, y1, .04)
                e.panel(k.s, '9aa1a3', e.width/2+.3, .16, y0, y1, .09)
        else:
            e.panel(k.s, 'a3a6a5', 0, e.width, P, min(tp))
    # Way in from the north at ground level.
    j = gate+1
    for q, o in ((gate, 1), (j, -1)):
        a, d = f[q], b[q]
        w = k.edge(*((d, a) if o < 0 else (a, d)))
        w.panel(k.s, CONC, 0, w.width, P-3, P+8)
    k.s.face('a7a69e', [(f[gate][0], -f[gate][1], P-.05), (b[gate][0], -b[gate][1], P-.05), (b[j][0], -b[j][1], P-.05), (f[j][0], -f[j][1], P-.05)])
    return front, f, b, hi, gate


def field(k, front):
    k.flat(k.s, '7fa594', front, P-.12)
    cx, cz = 62, 24.3

    def oval(r, y0=42.2):
        return [(cx+r*cos(a), cz-s*y0-r*sin(a)) for s, a0 in ((1, 0), (-1, pi)) for a in [a0+pi*i/14 for i in range(15)]]
    k.flat(k.s, 'b0604f', oval(46.3), P-.08)
    k.box(k.s, 'b0604f', cx-46.3, cx-37, cz-62, cz+64, P-1, P-.075)
    for r in (45.1, 38.9):
        a, b = oval(r), oval(r-.1)
        for i in range(len(a)):
            j = (i+1) % len(a)
            k.s.face('d9c9c2', [(a[i][0], -a[i][1], P-.04), (a[j][0], -a[j][1], P-.04), (b[j][0], -b[j][1], P-.04), (b[i][0], -b[i][1], P-.04)])
    for i in range(12):
        z = cz-55+110*i/12
        k.flat(k.s, '4f7a42' if i % 2 else '57854a', [(cx-37, z), (cx+37, z), (cx+37, z+110/12), (cx-37, z+110/12)], P-.02)
    line = lambda x0, x1, z0, z1: k.flat(k.s, 'e4e7e0', [(cx+x0, cz+z0), (cx+x1, cz+z0), (cx+x1, cz+z1), (cx+x0, cz+z1)], P+.02)
    for s in (1, -1):
        line(s*34-.07, s*34+.07, -52.5, 52.5)
        line(-34, 34, s*52.5-.07, s*52.5+.07)
        for w, d in ((20.15, 16.5), (9.15, 5.5)):
            line(-w, w, s*(52.5-d)-.07, s*(52.5-d)+.07)
            for e in (1, -1):
                line(e*w-.07, e*w+.07, min(s*52.5, s*(52.5-d)), max(s*52.5, s*(52.5-d)))
        for e in (1, -1):
            k.box(k.s, 'eceeec', cx+e*3.72-.07, cx+e*3.72+.07, cz+s*52.6-.07, cz+s*52.6+.07, P, P+2.44)
        k.box(k.s, 'eceeec', cx-3.8, cx+3.8, cz+s*52.6-.07, cz+s*52.6+.07, P+2.44, P+2.56)
    line(-34, 34, -.07, .07)
    for i in range(20):
        a, b = 2*pi*i/20, 2*pi*(i+1)/20
        k.s.face('e4e7e0', [(cx+r*cos(t), -cz+r*sin(t), P+.02) for r, t in ((9.05, a), (9.22, a), (9.22, b), (9.05, b))])


def screen(k):
    """Rounded screen on the rim of the south stand. Its shadow lies on the seats."""
    x0, z, w, lo, hi = 54.5, 159.5, 13.6, P+13, P+30
    prof = []
    for i in range(28):
        t = 2*pi*i/28
        c, s = cos(t), sin(t)
        prof.append((x0+w*(1 if c >= 0 else -1)*abs(c)**.6, (lo+hi)/2+(hi-lo)/2*(1 if s >= 0 else -1)*abs(s)**.6))
    bend = lambda x: ((x-x0)/w)**2*2.2
    rings = []
    for d, f in ((-1.1, .9), (-.8, 1), (1, 1), (2.2, .8)):
        rings.append([(x0+(x-x0)*f, -(z+d-bend(x)), (lo+hi)/2+(h-(lo+hi)/2)*f) for x, h in prof])
    for a, b in zip(rings, rings[1:]):
        for i in range(28):
            j = (i+1) % 28
            k.s.face(PALE, [a[i], b[i], b[j], a[j]][::-1])
    k.s.face('e4e6e6', rings[-1])
    k.s.face('30383c', rings[0][::-1])
    q = [(x0-10.6, lo+3.4), (x0+10.6, lo+3.4), (x0+10.6, hi-3.4), (x0-10.6, hi-3.4)]
    k.l.face('6f8f9d', [(x, -(z-1.1-bend(x)-.25), h) for x, h in q][::-1])
    for x in (-7, 7):
        k.box(k.s, 'a7adaf', x0+x-.7, x0+x+.7, z-1.4, z+.6, -9, lo+2)


if __name__ == '__main__':
    k = Site('Stadium', 2011, (.82, .74, .58))
    line = spline(EDGE, 3)
    edge = even(line, 102)
    shell(k, edge)
    back, gate, flip = skirt(k, edge)
    court(k, edge, back, gate, flip)
    field(k, bowl(k, edge)[0])
    screen(k)
    k.save('hwaseong-stadium')
