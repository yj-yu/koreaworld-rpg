"""Incheon Asiad Main Stadium: two sweeping roofs over an athletics bowl.

Metres, +X east, Blender +Y north. The ground line follows the map outline.
Satellite pictures give the roofs: the wide beige blade over the west stand
with stepped louvres outside, a glazed lattice strip inside that curls over
both ends of the bowl, and the narrower east ribbon with its bright inner band
and short masts. Each roof runs on as a long tail, south from the blade and
north from the ribbon. The two tails are really about 75 m longer each. All
heights, trusses, columns, facades and seat colours are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_goyang_stadium as bowl
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

FIELD, BASE = 2.0, -12
CONCRETE, PALE, STEEL = 'b4b1a8', 'cfcdc5', 'cdd2d4'
SKIN, UNDER = 'eceeec', 'a9b0b1'
# Rear edge of each roof, map x and z, with the ground there above level 0.
WEST = [(-52, -125, -6), (-65, -119, -5), (-90, -98, -1.5), (-114, -69, 4.9), (-132, -30, 3.6),
        (-136, -7, 2.2), (-136, 15, .8), (-133, 36, -.6), (-126, 58, -2), (-111, 84, -4.7),
        (-92, 106, -6.7), (-72, 133, -7.4), (-54, 157, -9.6)]
EAST = [(85, 144, -4.7), (111, 120, -3.6), (128, 88, -2.8), (136, 63, -1.5), (139, 28, 2.7), (139, -7, 6.2),
        (136, -30, 7.4), (132, -56, 6.5), (123, -82, 4.3), (105, -115, 1.8), (79, -149, -3.3)]
# Angles of the four open corners, from the gaps in the outline.
CORNER = [-61.5*pi/180, 60*pi/180, 113*pi/180, 256.5*pi/180]

# Ramps through the corners, named after the stand before each one.
WAY = {'E': [(0, FIELD), (.15, FIELD), (1.3, -2.8)], 'N': [(0, FIELD), (.15, FIELD), (1.5, -8.6)],
       'W': [(0, FIELD), (.15, FIELD), (1.5, -9.8)], 'S': [(0, FIELD), (.15, FIELD), (1.3, -4.2)]}


def path(points, n):
    """n+1 even stations along a rear edge, smoothed by a Catmull-Rom curve."""
    fine = []
    for i in range(len(points)-1):
        p = [points[max(0, min(len(points)-1, i+k))] for k in (-1, 0, 1, 2)]
        for j in range(12):
            t = j/12
            fine.append([.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(*p)])
    fine.append(list(points[-1]))
    run = [0]
    for a, b in zip(fine, fine[1:]):
        run.append(run[-1]+((a[0]-b[0])**2+(a[1]-b[1])**2)**.5)
    out, k = [], 0
    for i in range(n+1):
        want = run[-1]*i/n
        while k < len(fine)-2 and run[k+1] < want:
            k += 1
        t = (want-run[k])/(run[k+1]-run[k])
        x, z, g = [a+(b-a)*t for a, b in zip(fine[k], fine[k+1])]
        out.append((x, -z, g))
    return out


def stations():
    out = []
    ends = CORNER+[CORNER[0]+2*pi]
    for q, n in enumerate((11, 5, 13, 5)):
        a, b = ends[q]+.022, ends[q+1]-.022
        for i in range(n):
            u, v = a+(b-a)*i/n, a+(b-a)*(i+1)/n
            out += [(u, 'ENWS'[q], 1), (u+(v-u)*.92, 'ENWS'[q], 0)]
        out.append((b, 'ENWS'[q], 2))
    return out


ANGLES = stations()
N = len(ANGLES)


def at(a, f, h):
    p, q = bowl.oval(a, 56, 99, 2.7), bowl.oval(a, 108, 133, 2.1)
    return p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f, h


def crest(side, a):
    return {'W': 11+16*abs(cos(a))**1.5, 'E': 11+11*abs(cos(a))**1.5}.get(side, 14.5)


def tiers(rng):
    tones = [['5f7f9c', '557593', '6b8aa5'], ['8fa9b8', '9ab2bf', '869fae'], ['d3d6d5', 'c6cccd', 'dcdedb']]
    for i in range(N):
        a, side, kind = ANGLES[i]
        b = ANGLES[(i+1) % N][0]+(2*pi if i == N-1 else 0)
        s2 = ANGLES[(i+1) % N][1]

        def strip(mat, color, f0, h0, f1, h1):
            mat.face(color, [at(a, f0, h0), at(a, f1, h1), at(b, f1, h1), at(b, f0, h0)])
        if kind == 2:
            # Open corner: the ramped way in, between two flank walls.
            for x, y in zip(WAY[side], WAY[side][1:]):
                strip(stone, '9b9890', *x, *y)
                for t in (a, b):
                    q = [at(t, x[0], BASE), at(t, y[0], BASE), at(t, y[0], y[1]), at(t, x[0], x[1])]
                    stone.face('aeaba2', q if t == a else q[::-1])
                    if y[0] > 1:
                        beam(steel, STEEL, at(t, 1, x[1]+(y[1]-x[1])*(1-x[0])/(y[0]-x[0])+1.1), at(t, y[0], y[1]+1.1), .1, .1, ends=False)
            strip(stone, 'a8a59c', *WAY[side][-1], WAY[side][-1][0], BASE)
            continue
        ha, hb = crest(side, a), crest(side, b)
        rows = 9 if side == 'W' else 8 if side == 'E' else 6
        gap = 4 if side != 'E' else 3
        lo = FIELD+1.3
        strip(stone, PALE, 0, FIELD-.4, 0, lo)
        strip(stone, CONCRETE, 0, lo, .025, lo)
        tone = tones[(i//2+(i//10)) % 3]
        # A cross aisle, and on the west the glazed boxes, split the tiers.
        jump = 3.0 if side == 'W' else .9
        f = .02
        run = (.93-.02-.07)/rows

        def level(h, k, up):
            return lo+(h-1.2-jump-lo)*k/rows+up
        for k in range(rows):
            up = 0 if k < gap else jump
            if k == gap:
                za, zb = level(ha, k, 0), level(hb, k, 0)
                stone.face(CONCRETE, [at(a, f, za), at(a, f+.07, za), at(b, f+.07, zb), at(b, f, zb)])
                f += .07
                m = glow if side == 'W' and kind == 1 else stone
                m.face('8e8f86' if m is glow else '7d8285', [at(a, f, za), at(a, f, za+jump), at(b, f, zb+jump), at(b, f, zb)])
            q = [level(h, k+d, up) for h in (ha, hb) for d in (0, 1)]
            c = rng.choice(tone) if kind == 1 else 'a9a7a0'
            g = f+run
            stone.face(c, [at(a, f, q[0]), at(a, g-.012, q[0]+.3), at(b, g-.012, q[2]+.3), at(b, f, q[2])])
            stone.face('8d8e8b', [at(a, g-.012, q[0]+.3), at(a, g, q[1]), at(b, g, q[3]), at(b, g-.012, q[2]+.3)])
            f = g
        for f0, d0, f1, d1, c in ((f, 1.2, .985, 1.2, CONCRETE), (.985, 1.2, .985, 0, PALE), (.985, 0, 1, 0, PALE)):
            stone.face(c, [at(a, f0, ha-d0), at(a, f1, ha-d1), at(b, f1, hb-d1), at(b, f0, hb-d0)])
        if side in 'WE':
            # Rear wall of the stand, seen between the ground and the roof skin.
            for z0, z1, z2, z3, c in ((BASE, BASE, 7, 7, 'a19e96'), (7, 7, ha, hb, 'b9b8b1')):
                stone.face(c, [at(b, 1, z1), at(a, 1, z0), at(a, 1, z2), at(b, 1, z3)])
        else:
            # End stands: open steel frame with galleries below the seats.
            stone.face('8f8d86', [at(b, .8, BASE), at(a, .8, BASE), at(a, .8, hb-3.4), at(b, .8, hb-3.4)])
            strip(stone, '77787a', 1, ha, .8, hb-3.4)
            for h in (-1, 5.6):
                strip(stone, 'bdbbb3', .8, h, 1.0, h)
                strip(stone, '85847f', 1.0, h-.4, .8, h-.4)
                stone.face(PALE, [at(b, 1, h-.4), at(a, 1, h-.4), at(a, 1, h), at(b, 1, h)])
                p, q = at(a, 1, h+1.1), at(b, 1, h+1.1)
                beam(steel, STEEL, p, q, .08, .08, (0, 1, 3), False)
            if kind == 1:
                p = at(a, .99, 0)
                steel.box('aeb5b8', p[0], p[1], .5, .5, BASE, ha-.5)
                beam(steel, 'aeb5b8', at(a, .985, 5.2), at(b, .985, -.8), .22, .22, ends=False)
                p = at((a+b)/2, .805, 0)
                glow.box('c5b48c', p[0], p[1], 2.4, .5, 6.2, 8.4)
    # Flank walls close the ends of each stand at the open corners.
    for i in range(N):
        a, side, kind = ANGLES[i]
        for t, s, sign in ((a, side, 1), (ANGLES[(i+1) % N][0], ANGLES[(i+1) % N][1], -1)):
            if kind == 2:
                h = crest(s, t)
                pts = [at(t, 0, BASE), at(t, 1, BASE), at(t, 1, h), at(t, .985, h), at(t, .93, h-1.2), at(t, .02, FIELD+1.3), at(t, 0, FIELD+1.3)]
                stone.face('b0ada4', pts if sign < 0 else pts[::-1])


# Roof edges read off a satellite picture, x and z on the picture with a height.
# lean() takes out the shift that height causes in the picture.
# West: outer edge of the blade, its inner edge, inner edge of the glazed strip.
BLADE = [((-44, -118, 20), (-28, -104, 23), (-20, -92, 21.5)), ((-64, -102, 24.5), (-36, -90, 27.5), (-29, -82, 26)),
         ((-82, -82, 28), (-43, -76, 31.5), (-34, -70, 30)), ((-95, -60, 31), (-49, -58, 35), (-37, -58, 33.5)),
         ((-105, -36, 33), (-55, -35, 38), (-39, -38, 36.5)), ((-111, -12, 34), (-58, -12, 39.6), (-40, -15, 38)),
         ((-112, 12, 34), (-59, 12, 40), (-40, 9, 38.5)), ((-110, 36, 33), (-57, 35, 39.4), (-40, 32, 38)),
         ((-105, 61, 31), (-54, 58, 37.6), (-39, 55, 36.5)), ((-96, 83, 28), (-49, 82, 34.6), (-38, 77, 33.5)),
         ((-85, 105, 24.5), (-42, 102, 31), (-33, 96, 30)), ((-71, 125, 21), (-33.5, 122, 27), (-23, 117, 26)),
         ((-58, 147, 17.5), (-22, 147, 22), (-16, 140, 21.5))]
WTAIL = [((-31, 180, 13), (-4, 180, 16.5)), ((-16, 210, 10.5), (7, 210, 13)), ((-4, 240, 9.5), (17, 240, 11.5)),
         ((6, 270, 9), (22.5, 270, 10.5)), ((11, 300, 8.5), (27, 300, 9.5)), ((15.7, 323, 8), (29.8, 323, 8.6))]
# Strips of glazed lattice that curl on over the two ends of the bowl, outer and inner edge.
CURL = [[((-28, -104, 23), (-20, -92, 21.5)), ((-13, -127, 21), (-9, -106, 20)), ((11, -131, 18.5), (9, -115, 18)), ((32, -128, 17), (32, -116, 16.8))],
        [((-33.5, 122, 27), (-23, 117, 26)), ((-26, 144, 22.5), (-10, 128, 22.5)), ((-10, 149, 19.5), (10, 136, 19.5)), ((31, 150, 17.5), (31, 140, 17.5))]]
# East: outer edge, the ridge under the masts, inner edge of the white band.
RIBBON = [((95, 150, 14), (85.5, 134, 16), (79.5, 128, 15)), ((122, 117, 17.5), (98, 117, 20), (86, 117, 18.5)), ((146, 87, 21), (111, 87, 25), (98, 87, 23)),
          ((156, 58, 23), (122.5, 58, 29), (106.5, 58, 26.5)), ((161, 29, 24), (129, 29, 31), (111, 29, 28.5)), ((162, 0, 24), (131, 0, 31.5), (112.5, 0, 29)),
          ((158, -29, 23.5), (127.5, -29, 31), (110, -29, 28.5)), ((150, -58, 22.5), (120, -58, 29), (102, -58, 26.5)),
          ((133, -87, 20.5), (106.5, -87, 25.5), (89, -87, 23.5)), ((112, -117, 17.5), (82, -117, 21), (70, -117, 19.5)),
          ((84.6, -146, 14.5), (57, -146, 17), (52.5, -146, 16))]
ETAIL = [((54, -178, 9.5), (34, -178, 11), (30, -178, 10.6)), ((27, -217, 5.5), (13, -217, 6.4), (11, -217, 6.2)),
         ((15, -247, 3.5), (2, -247, 4.2), (.3, -247, 4)), ((1.4, -274, 2.8), (-11, -274, 3.3), (-12.7, -274, 3.1))]
GROUND = -11


def lean(p):
    x, z, h = p
    return x-.65*h, -z+.35*h, h


def curve(rows, m):
    """Catmull-Rom through rows of edge points, m steps between rows."""
    rows = [[lean(p) for p in r] for r in rows]
    out = []
    for i in range(len(rows)-1):
        q = [rows[max(0, min(len(rows)-1, i+k))] for k in (-1, 0, 1, 2)]
        for j in range(m):
            t = j/m
            out.append([tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(*p)) for p in zip(*q)])
    return out+[rows[-1]]


def mix(a, b, t, up=0):
    return tuple(p+(q-p)*t+(up if i == 2 else 0) for i, (p, q) in enumerate(zip(a, b)))


def up_face(mat, color, pts, up=1):
    """Quad that faces up, or down for up = -1."""
    a, b, c, d = pts
    n = (c[0]-a[0])*(d[1]-b[1])-(c[1]-a[1])*(d[0]-b[0])
    mat.face(color, pts if n*up > 0 else pts[::-1])


def side_face(mat, color, a, b, h0, h1, out):
    """Upright strip between the lines a and b, facing the direction out."""
    q = [(*a[:2], a[2]+h0), (*b[:2], b[2]+h0), (*b[:2], b[2]+h1), (*a[:2], a[2]+h1)]
    n = (b[1]-a[1])*out[0]-(b[0]-a[0])*out[1]
    mat.face(color, q if n > 0 else q[::-1])


def blade(rows, tail, west):
    """Metal deck of a roof, its underside, edges and long tail."""
    cuts = (0, .28, .55, .8, 1)
    line = [r[:2] for r in rows]+[r[:2] for r in tail]
    tone = ('c5bfb1', 'bbb5a8', 'cac5b8') if west else ('b9b9ac', 'b0b1a6', 'c0bfb3')
    high = 1.8 if west else .9
    n = len(line)
    at_ = lambda i, u, e=0: mix(*line[i], u, e+high*4*u*(1-u)*min(1, (n-1-i)/10+.3))
    for i in range(n-1):
        c = tone[(i//2) % 3]
        for u, v in zip(cuts, cuts[1:]):
            up_face(steel, c, [at_(i, u), at_(i+1, u), at_(i+1, v), at_(i, v)])
        thick = .9
        for u, v in ((0, .5), (.5, 1)):
            up_face(steel, UNDER, [at_(i, u, -thick), at_(i+1, u, -thick), at_(i+1, v, -thick), at_(i, v, -thick)], -1)
        for u in (0, 1):
            o = [p-q for p, q in zip(at_(i, u), at_(i, 1-u))]
            side_face(steel, 'dcdad1', at_(i, u), at_(i+1, u), -thick, .25, o)
        # Joint between two sheets of the deck.
        if i % 2 == 0 and i:
            for u, v in zip(cuts, cuts[1:]):
                p, q = at_(i, u, .12), at_(i, v, .12)
                beam(steel, 'a19c90', p, q, .4, .12, (0,), False)
    for i, k in ((0, 1), (n-1, n-2)):
        o = [p-q for p, q in zip(at_(i, .5), at_(k, .5))]
        for u, v in zip(cuts, cuts[1:]):
            side_face(steel, 'dcdad1', at_(i, u), at_(i, v), -.9, .1, o)
    return at_


def lattice(rows):
    """Glazed strip with white bars between two edges."""
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for c, up, e in (('9fb4ba', 1, 0), ('8ca2a9', -1, -.15)):
            up_face(steel, c, [(*p[:2], p[2]+e) for p in (a[0], b[0], b[1], a[1])], up)
        for t in (0, .5):
            p, q = [mix(m, n, t, .35) for m, n in zip(a, b)]
            beam(steel, SKIN, p, q, .55, .9, (0, 1, 3), False)
        for u in (0, .5, 1):
            beam(steel, SKIN, mix(*a, u, .45), mix(*b, u, .45), .5 if u < 1 else .9, 1.1, ends=False)
    beam(steel, SKIN, mix(*rows[-1], 0, .35), mix(*rows[-1], 1, .35), .8, 1.1)


def skirt(edge, points, bands):
    """Stepped metal louvres from the edge of the roof down to the entrance level."""
    rear = path(points, len(edge)-1)
    foot = [max(6.2, g+6) for _, _, g in rear]
    low = [(x, y, h) for (x, y, _), h in zip(rear, foot)]
    for i in range(len(edge)-1):
        q = [(edge[i], low[i]), (edge[i+1], low[i+1])]
        mx, my = [(q[0][1][k]+q[1][1][k])/2 for k in (0, 1)]
        for j, c in enumerate(bands):
            t, u = j/len(bands), (j+1)/len(bands)
            a, b = mix(*q[0], t, -.9), mix(*q[1], t, -.9)
            d, e = mix(*q[0], u, -.9*(1-u)), mix(*q[1], u, -.9*(1-u))
            # Every band stands a little in front of the one above it.
            if j:
                push = lambda p: (p[0]*1.006, p[1]*1.006, p[2]+.25)
                up_face(steel, 'dfe4e4', [a, b, push(b), push(a)])
                a, b = push(a), push(b)
            f = [d, e, b, a]
            n = (e[1]-d[1])*mx-(e[0]-d[0])*my
            steel.face(c, f if n > 0 else f[::-1])
    return rear, foot


def entrance(rear, foot, west):
    """Glazed entrance level behind the leaning columns below the skirt."""
    n = len(rear)-1
    inward = []
    for i in range(n+1):
        a, b = rear[max(0, i-1)], rear[min(n, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]
        d = hypot(dx, dy)
        s = 1 if dy*a[0]-dx*a[1] > 0 else -1
        inward.append((-dy/d*s, dx/d*s))
    for i in range(n):
        g = [(rear[j][0]+inward[j][0]*5.5, rear[j][1]+inward[j][1]*5.5) for j in (i, i+1)]
        out = (-inward[i][0], -inward[i][1])
        z0, z1 = foot[i], foot[i+1]
        a, b = (*g[0], z0), (*g[1], z1)
        shop = west and 3 < i < n-4 and i % 3 != 1
        push = lambda p, o: (p[0]+out[0]*o, p[1]+out[1]*o, p[2])
        side_face(steel, '55656d', a, b, BASE-min(z0, z1), 0, out)
        side_face(glow if shop else steel, 'a8996f' if shop else '4c5c65', push(a, .12), push(b, .12), -4.6, -1.2, out)
        side_face(steel, 'b5bfc3', push(a, .2), push(b, .2), -1.2, -.95, out)
        for k in range(5):
            t = k/5
            side_face(steel, 'b5bfc3', push(mix(a, b, t), .2), push(mix(a, b, t+.018), .2), -5.4, 0, out)
        up_face(steel, 'd4d7d5', [(*rear[i][:2], z0), (*rear[i+1][:2], z1), b, a], -1)
        p, (nx, ny) = rear[i], inward[i]
        beam(stone, PALE, (p[0]+nx*3.6, p[1]+ny*3.6, BASE), (p[0]+nx*.4, p[1]+ny*.4, foot[i]), .9, .9, ends=False)


def tail_posts(at_, first, last, step):
    for i in range(first, last+1, step):
        for u in (.2, .8):
            x, y, z = at_(i, u, -.9)
            solid(stone, 'b7b4ab', rect(x, y, 1.1, 1.1, .25), GROUND, z)


def west_roof():
    m = 2
    main, tail = curve(BLADE, m), curve([r[:2] for r in BLADE[-1:]]+WTAIL, 1)[1:]
    at_ = blade(main, tail, True)
    lattice([r[1:] for r in main[:2*(len(BLADE)-2)+1]])
    for c in CURL:
        lattice(curve(c, 2))
    rear, foot = skirt([r[0] for r in main], WEST, ('a9b8bf', '96a9b3', 'b7c3c8', '8a9ca6'))
    entrance(rear, foot, True)
    tail_posts(at_, len(main), len(main)+len(tail)-1, 1)
    # Two rows of dark panels that run down the blade into the tail.
    first, last = 2*8, len(main)+2
    for i in range(first, last):
        t = (i-first)/(last-first)
        for u, k in ((.40+.2*t, 0), (.54+.24*t, 1)):
            if k == 0 and i == last-1:
                continue
            for lo, hi in ((.06, .46), (.54, .94)):
                w = .035 if i < len(main)-1 else .055
                q = [mix(at_(i, u+d, .3), at_(i+1, u+.012+d, .3), f) for d, f in ((-w, lo), (w, lo), (w, hi), (-w, hi))]
                up_face(steel, '3c4346', q)
    # Trusses below the blade, each pair on a mega column.
    for i in range(2, len(main)-2, 2):
        pts = [at_(i, u, -.9) for u in (.1, .4, .7, 1)]
        bot = [(p[0], p[1], p[2]-d) for p, d in zip(pts, (1.2, 3.8, 2.8, .7))]
        for k in range(3):
            beam(steel, 'dde1e1', bot[k], bot[k+1], .4, .4, ends=False)
            beam(steel, 'c7cdcf', pts[k], bot[k+1], .22, .22, ends=False)
        x, y, z = bot[1]
        beam(stone, PALE, (x-(x*.02), y*.98, 6), (x, y, z), 1.3, 1.5, ends=False)
        p, q = main[i][1:]
        glow.box('f3f0e4', (p[0]+q[0])/2, (p[1]+q[1])/2, 1.8, 1.8, min(p[2], q[2])-1.6, min(p[2], q[2])-1.1)


def east_roof():
    main, tail = curve(RIBBON, 2), curve(RIBBON[-1:]+ETAIL, 1)[1:]
    at_ = blade(main, tail, False)
    # Bright band that slopes down to the pitch side.
    band = [r[1:] for r in main+tail]
    for a, b in zip(band, band[1:]):
        up_face(steel, 'f0f1ee', [a[0], b[0], b[1], a[1]])
        up_face(steel, UNDER, [(*p[:2], p[2]-.8) for p in (a[0], b[0], b[1], a[1])], -1)
        o = [p-q for p, q in zip(a[1], a[0])]
        side_face(steel, SKIN, a[1], b[1], -.8, .1, o)
    for r, o in ((band[0], (0, -1)), (band[-1], (0, 1))):
        side_face(steel, SKIN, *r, -.8, .1, o)
    rear, foot = skirt([r[0] for r in main], EAST, ('aeb8b9', 'a1adb0', 'b7c0c0'))
    entrance(rear, foot, False)
    tail_posts(at_, len(main), len(main)+len(tail)-1, 1)
    for i in range(1, len(main)+1):
        if i < len(main)-1 and i % 2 == 0:
            pts = [at_(i, .1, -.9), at_(i, .55, -.9), at_(i, 1, -.9), band[i][1]]
            bot = [(p[0], p[1], p[2]-d) for p, d in zip(pts, (1, 2.8, 2, 1.2))]
            for k in range(3):
                beam(steel, 'dde1e1', bot[k], bot[k+1], .35, .35, ends=False)
                beam(steel, 'c7cdcf', pts[k], bot[k+1], .2, .2, ends=False)
            p = pts[1]
            beam(stone, PALE, (p[0], p[1], 6), bot[1], 1.2, 1.3, ends=False)
            p = pts[3]
            glow.box('f3f0e4', p[0], p[1], 1.8, 1.8, p[2]-1, p[2]-.5)
        # Short masts on the outer band, with stays to the deck.
        a = at_(i, .42)
        head = (a[0], a[1], a[2]+4.6)
        steel.box('6f7b7e', a[0], a[1], .45, .45, a[2]-.2, head[2])
        for u, j in ((.88, i), (.12, max(0, i-1)), (.12, i+1)):
            beam(steel, '6f7b7e', head, mix(at_(i, u), at_(j, u), .45), .2, .2, (0, 1, 3), False)


def ramp():
    """Long pedestrian ramp that leaves the east side toward the north."""
    outer = [(105, 115, 10.5), (79, 149, 6.5), (69, 176, 2.6), (62, 199, -.8), (57, 224, -5.4)]
    inner = [(97, 109, 10.5), (68, 144, 6.5), (56, 170, 2.6), (45, 197, -.8), (40, 223, -5.4)]
    for i in range(4):
        a, b, c, d = outer[i], outer[i+1], inner[i+1], inner[i]
        stone.face('a9a69d', [a, b, c, d])
        under = [(p[0], p[1], p[2]-1.1) for p in (a, b, c, d)]
        stone.face('83817b', under[::-1])
        for p, q in ((a, b), (c, d)):
            stone.face(PALE, [(*p[:2], p[2]-1.1), (*q[:2], q[2]-1.1), q, p])
            beam(stone, 'dcdad2', (*p[:2], p[2]+1.05), (*q[:2], q[2]+1.05), .25, 1.05)
            beam(steel, STEEL, (*p[:2], p[2]+1.2), (*q[:2], q[2]+1.2), .1, .1, ends=False)
        if i < 3:
            m = [(b[k]+c[k])/2 for k in range(3)]
            for s in (-1, 1):
                x, y = m[0]+s*(b[0]-c[0])*.3, m[1]+s*(b[1]-c[1])*.3
                solid(stone, 'b7b4ab', rect(x, y, 1.1, 1.1, .25), BASE-4, m[2]-1.1)
        for p in (b, c):
            steel.box(STEEL, p[0], p[1], .16, .16, p[2]+1, p[2]+5)
            glow.box('f1e6c8', p[0], p[1], .7, .4, p[2]+5, p[2]+5.15)
    # Solid landing under the foot of the ramp.
    a, b, c, d = outer[3], outer[4], inner[4], inner[3]
    stone.face('b7b4ab', [(*p[:2], BASE) for p in (b, c)]+[(*c[:2], c[2]), (*b[:2], b[2])])


class Track:
    """The shared field with the pale blue track and grey surround of this stadium."""
    colors = {'b05c48': '7d9fc4', '6f9562': 'a5a79f', 'd8cfc6': 'c3d3e2'}

    def __init__(self, mat):
        self.mat = mat

    def face(self, color, pts):
        color = self.colors.get(color, color)
        if len(pts) < 9:
            return self.mat.face(color, pts)
        # The bowl outline holds equal points, so it is filled as a fan.
        if pts[0][2] == pts[1][2] == FIELD:
            for p, q in zip(pts, pts[1:]+pts[:1]):
                if hypot(p[0]-q[0], p[1]-q[1]) > .01:
                    self.mat.face(color, [(0, 0, FIELD), p, q])

    def __getattr__(self, name):
        return getattr(self.mat, name)


def field():
    # Reuse the pitch and track lines, on this stadium's own level.
    old = bowl.FIELD, bowl.at, bowl.ANGLES
    bowl.stone, bowl.steel, bowl.glow = Track(stone), steel, glow
    bowl.FIELD, bowl.at, bowl.ANGLES = FIELD, at, [(a, 0) for a, _, _ in ANGLES]
    bowl.field()
    # Grass and blue run-up lanes inside the two bends of the track.
    for s in (-1, 1):
        up_face(stone, '9fa39a', [(-30, s*55, FIELD+.02), (30, s*55, FIELD+.02), (22, s*70, FIELD+.02), (-22, s*70, FIELD+.02)])
        up_face(stone, '7d9fc4', [(-2.4, s*55.5, FIELD+.05), (2.4, s*55.5, FIELD+.05), (2.4, s*77, FIELD+.05), (-2.4, s*77, FIELD+.05)])
    bowl.FIELD, bowl.at, bowl.ANGLES = old


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('Concrete, seats and turf')
    rng = Random(2014)
    tiers(rng)
    west_roof()
    east_roof()
    ramp()
    field()
    export('incheon-asiad-stadium', mats)
