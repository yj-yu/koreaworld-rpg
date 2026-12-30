"""Gwacheon National Science Museum. Run build-bespoke.mjs gwacheon-science-museum.

Metres, +X east, Blender +Y north. Plan points were read by eye from a satellite
picture and moved onto the mapped outline: two tapering wings under flat blue
grey roofs, a silver hall that flares to the plaza, a lower tier along the
north side and the round dome of the planetarium in its sunken looking court.
Heights, sections, window bays, doors and the hall front are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwacheon-science-museum.glb'
BASE = -4
DX, DY = 2, -5          # tall roofs lean in the picture
ROOF, ROOF2, SILVER, PALE, WHITE, INK = '737d8a', '6b7582', 'a3a7a9', 'c6cacc', 'eceeed', '2f3a42'

WEST_F = [(-159, -8), (-150, -16), (-120, -29), (-75, -42), (-20, -50), (12, -52.5)]
WEST_B = [(-159, -4.5), (-130, 2), (-106, 7.5), (-92, 1), (-70, -3), (-45, -5), (-20, -2), (6, 2)]
EAST_F = [(60, -37), (80, -17), (100, 3), (120, 26), (140, 52), (155, 77), (172, 102)]
EAST_B = [(31, 11), (50, 20), (62, 27), (75, 35), (90, 48), (105, 62), (111, 71), (114, 79), (131, 89), (169, 106)]
TIER_W = ([(-119, 5), (-106, 7.5), (-92, 1), (-70, -3), (-45, -5), (-20, -2), (6, 2), (17, 14)],
          [(-118, 17), (-100, 15), (-70, 12), (-42, 8.5), (-30, 7.5), (-10, 14), (0, 18), (15, 25)])
TIER_E = ([(17, 14), (31, 11), (50, 20), (62, 27), (75, 35), (90, 48), (105, 62), (114, 79), (131, 89)],
          [(15, 25), (30, 28), (45, 34), (59, 37), (70, 45), (85, 60), (100, 75), (112, 87), (123, 97)])
LOW = [([(-103, 14.4), (-42, 8.6), (-42, 16), (-101, 24)], 9.5), ([(-40, 8.5), (-30, 7.5), (-5, 16.5), (-10, 27), (-40, 15)], 8.5),
       ([(34, 29.6), (59, 37), (68, 45), (61, 52), (30, 42)], 9.5), ([(68, 45), (111, 87), (107, 94), (62, 50.5)], 7.5)]


def at(p):
    return p[0]+DX, p[1]+DY


def resample(line, n):
    """Points at equal arc length, with corners rounded a little."""
    line = [at(p) for p in line]
    run = [0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1] + hypot(b[0]-a[0], b[1]-a[1]))
    out, k = [], 0
    for i in range(n+1):
        s = run[-1]*i/n
        while k < len(line)-2 and run[k+1] < s:
            k += 1
        t = (s-run[k]) / (run[k+1]-run[k])
        out.append(tuple(a+(b-a)*t for a, b in zip(line[k], line[k+1])))
    for _ in range(2):
        out = [out[0]] + [tuple((a+2*b+c)/4 for a, b, c in zip(*out[i-1:i+2])) for i in range(1, n)] + [out[-1]]
    return out


def height(x):
    """Main roof: low at both tips, highest beside the hall."""
    t = min(1, max(0, (x+158)/150 if x < 20 else (174-x)/125))
    return 9 + 13*(1-(1-t)**1.7)


def flat(mat, color, pts, z):
    """Level or gently sloping sheet. z is a number or a function of x."""
    h = z if callable(z) else lambda _: z
    for t in tessellate_polygon([[Vector((*p, 0)) for p in pts]]):
        q = [pts[i] for i in t]
        turn = (q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])
        mat.face(color, [(*c, h(c[0])) for c in (q if turn > 0 else q[::-1])])


def kerb(pts, z, w=.35, h=.55, color='9aa2ab'):
    """Raised edge round a roof opening, following the roof."""
    for a, b in zip(pts, pts[1:]+pts[:1]):
        side = Bay(a, b)
        for d0, d1 in ((0, -w),):
            p, q, r, s = [side.at(u, 0, d)[:2] for u, d in ((0, d0), (side.width, d0), (side.width, d1), (0, d1))]
            up = lambda v: (*v, z(v[0])+h)
            skin.face(color, [up(p), up(q), up(r), up(s)])
            for e, f in ((p, q), (r, s)):
                skin.face('7f8791', [(*e, z(e[0])), (*f, z(f[0])), up(f), up(e)])


def wing(front, back, n, seed):
    """One wing: flat roof, rounded pale nose, glass wall with slim fins."""
    rng = Random(seed)
    f, b = resample(front, n), resample(back, n)
    nose = [(0, 0, 'c9cdd0'), (.9, -.35, 'e6e8e7'), (1.7, -1.5, 'eceeec'), (1.6, -2.9, 'c3c8ca'), (.3, -4, '8d9499'), (-1.2, -4.2, None)]
    for i in range(n):
        h0, h1 = height(f[i][0]), height(f[i+1][0])
        g0, g1 = height(b[i][0]), height(b[i+1][0])
        skin.face(ROOF if i % 2 else '757f8c', [(*f[i], h0), (*f[i+1], h1), (*b[i+1], g1), (*b[i], g0)])
        wall = Bay(f[i], f[i+1])
        w, k = wall.width, min(1, h0/18)
        for (d0, z0, c), (d1, z1, _) in zip(nose, nose[1:]):
            skin.face(c, [wall.at(0, h0+z1*k, d1*k), wall.at(w, h1+z1*k, d1*k), wall.at(w, h1+z0*k, d0*k), wall.at(0, h0+z0*k, d0*k)])
        top0, top1 = h0-4.2*k, h1-4.2*k
        wall.panel(skin, '8d8f90', 0, w, BASE, .5, -1.2)
        for lo, hi in ((0, .34), (.42, .7), (.7, 1)):
            for j in range(2):
                u0, u1 = w*j/2, w*(j+1)/2
                lit = rng.random() < (.4 if lo < .1 else .15)
                tint = rng.choice(['4d6675', '56707f', '47606f', '5c7785'])
                (lamp if lit else glass).face([tint, tint, '30434f', '30434f'], [
                    wall.at(u, .5+t*(a-.5), -1.2) for u, t, a in ((u0, lo, top0), (u1, lo, top1), (u1, hi, top1), (u0, hi, top0))])
        skin.face('a9afb2', [wall.at(0, .5+.34*(top0-.5), -1.1), wall.at(w, .5+.34*(top1-.5), -1.1), wall.at(w, .5+.42*(top1-.5), -1.1), wall.at(0, .5+.42*(top0-.5), -1.1)])
        for j in range(3):
            wall.ledge(skin, 'c5cacc' if j == 0 else '7d878d', w*j/3, .3 if j == 0 else .12, .5, top0+(top1-top0)*j/3, -.5 if j == 0 else -1)
        rear = Bay(b[i+1], b[i])
        skin.face(['8b9296']*2+['a0a7ab']*2, [rear.at(0, BASE), rear.at(rear.width, BASE), rear.at(rear.width, g0), rear.at(0, g1)])
        rear.panel(glass, '455b69', .3, rear.width-.6, g1-3.4, g1-1.6, .06)
        skin.face('d2d5d6', [(*b[i+1], g1), (*b[i], g0), (*b[i], g0+.7), (*b[i+1], g1+.7)])
        skin.face('b3b9bd', [(*b[i], g0), (*b[i+1], g1), (*b[i+1], g1+.7), (*b[i], g0+.7)])
    for i, s in ((0, 1), (n, -1)):                   # closing walls
        q = [(*b[i], BASE), (*f[i], BASE), (*f[i], height(f[i][0])), (*b[i], height(b[i][0]))]
        skin.face('a9afb3', q[::s])
        end = Bay(f[0], f[1]) if s > 0 else Bay(f[-2], f[-1])
        k = min(1, height(f[i][0])/18)
        skin.face('b7bcbf', [end.at(0 if s > 0 else end.width, height(f[i][0])+z*k, d*k) for d, z, _ in nose][::-s])
    return f, b


def tier(lines, n):
    """Lower roof strip along the north side."""
    a, b = resample(lines[0], n), resample(lines[1], n)
    z = lambda x: height(x)-4.6
    for i in range(n):
        q = [(*a[i], z(a[i][0])), (*a[i+1], z(a[i+1][0])), (*b[i+1], z(b[i+1][0])), (*b[i], z(b[i][0]))]
        skin.face(ROOF2, q)
        rear = Bay(b[i+1], b[i])
        h0, h1 = q[2][2], q[3][2]
        skin.face(['8b9296']*2+['a3aaae']*2, [rear.at(0, BASE), rear.at(rear.width, BASE), rear.at(rear.width, h1), rear.at(0, h0)])
        rear.panel(lamp if i % 5 == 2 else glass, '4a606d', 0, rear.width, 10.4 if min(h0, h1) > 14 else 3, 12.4 if min(h0, h1) > 14 else 5, .06)
        rear.panel(skin, '737c81', 0, .2, .2, h0, .12)
        skin.face('c3c8cb', [rear.at(0, h0-.7, .15), rear.at(rear.width, h1-.7, .15), rear.at(rear.width, h1+.3, .15), rear.at(0, h0+.3, .15)])
        skin.face('b3b9bd', [rear.at(rear.width, h1, .15), rear.at(0, h0, .15), rear.at(0, h0+.3, .15), rear.at(rear.width, h1+.3, .15)])
    skin.face('9ba2a6', [(*b[0], BASE), (*a[0], BASE), (*a[0], z(a[0][0])), (*b[0], z(b[0][0]))])
    e = Bay(a[-1], b[-1])
    skin.face('9ba2a6', [e.at(0, BASE), e.at(e.width, BASE), e.at(e.width, z(b[-1][0])), e.at(0, z(a[-1][0]))])


def openings():
    """Roof wells, plant slots, slatted tips and the white terrace."""
    on = lambda x: height(x)+.06
    for pts, c in (([(-36, -33), (-9, -35.4), (-8, -25), (-35, -22.5)], '46503f'), ([(65, -10), (85, 9), (78, 16), (58, -4)], '4b5542'),
                   ([(-17.5, -9), (8, -11), (5, .4), (-16, -3)], '55605c'), ([(35, -3.5), (56.5, 17), (53, 20.4), (31, 10)], '5a605e')):
        p = [at(q) for q in pts]
        flat(skin, c, p, on)
        kerb(p, height)
        cx, cy = [sum(q[k] for q in p)/4 for k in (0, 1)]
        ux, uy = p[1][0]-p[0][0], p[1][1]-p[0][1]
        m = hypot(ux, uy)
        for i in range(5):                           # planting or fans in the well
            t = (i-2)*m*.16
            x, y = cx+ux/m*t, cy+uy/m*t
            skin.box(['6d7f52', 'b7b9b2', '7d8a5c'][i % 3] if c[0] == '4' else 'c4c8c8', x, y, 2.2, 2.2, height(x), height(x)+.8+.3*(i % 2))
            (lamp if i == 2 else glass).box('8fa9b1', x+uy/m*2.4, y-ux/m*2.4, 1.8, 1.8, height(x), height(x)+.35)
    terrace = [at(p) for p in [(118, 80), (139, 59), (150, 70), (133, 88)]]
    flat(skin, 'd3d6d5', terrace, on)
    strip = [at(p) for p in [(127, 71), (143, 69), (143.5, 73), (127.5, 75)]]
    flat(skin, '4c5458', strip, lambda x: height(x)+.12)
    for pts, n in (([(-144.5, -5), (-125, -18.5), (-123, -1), (-143, -4)], 7), ([(137, 87), (147, 74), (160, 91), (155, 96)], 8)):
        p = [at(q) for q in pts]
        flat(skin, '4a3f3b', p, on)
        kerb(p, height, .5, .5, 'b9bec1')
        for i in range(1, n):
            t = i/n
            a, b = [tuple(u+(v-u)*t for u, v in zip(*e)) for e in ((p[0], p[1]), (p[3], p[2]))]
            d = hypot(b[0]-a[0], b[1]-a[1]) or 1
            nx, ny = -(b[1]-a[1])/d*.35, (b[0]-a[0])/d*.35
            for h in (.45,):
                skin.face('b4babd', [(a[0]+nx, a[1]+ny, height(a[0])+h), (a[0]-nx, a[1]-ny, height(a[0])+h),
                                     (b[0]-nx, b[1]-ny, height(b[0])+h), (b[0]+nx, b[1]+ny, height(b[0])+h)])
    for plan, h in LOW:
        p = [at(q) for q in plan]
        for bay in bays(p):
            bay.panel(skin, ['858c90']*2+['a3aaae']*2, 0, bay.width, BASE, h+.4)
            if bay.width > 9:
                m = round(bay.width/4)
                for j in range(m):
                    bay.panel(lamp if j % 6 == 2 else glass, '4c626f', bay.width*(j+.12)/m, bay.width*.76/m, 1.2, 4, .05)
        flat(skin, ROOF2, p, h)
        kerb(p, lambda x, h=h: h, .4, .4, 'c3c8cb')


def hall():
    """Silver shell that rises and widens from the ridge to the pointed front."""
    left = [(5.5, 2.5, 20.5), (10.5, -11, 22.4), (13, -28, 22.8), (12, -54, 23)]
    right = [(30.5, 10.5, 20.5), (35, -4, 22.4), (42, -19, 22.8), (60.5, -37.5, 23)]
    back = [(5.5, 2.5, 20.5), (11, 9.5, 22.6), (17, 14.5, 23.6), (24, 13, 22.6), (30.5, 10.5, 20.5)]
    front = [(12, -54, 23), (25, -56.2, 28.6), (39, -57.8, 33), (50.5, -48, 29), (60.5, -37.5, 23)]

    def line(pts, t):
        s = t*(len(pts)-1)
        i = min(len(pts)-2, int(s))
        a, b = pts[max(0, i-1)], pts[min(len(pts)-1, i+2)]
        p, q, u = pts[i], pts[i+1], s-i
        return [.5*(2*p[k]+(q[k]-a[k])*u+(2*a[k]-5*p[k]+4*q[k]-b[k])*u*u+(3*p[k]-a[k]-3*q[k]+b[k])*u**3) for k in range(3)]
    n, m = 12, 10
    grid = []
    for i in range(m+1):
        v = i/m
        l, r = line(left, v), line(right, v)
        row = []
        for j in range(n+1):
            u = j/n
            b0, f0 = line(back, u), line(front, u)
            c = [(1-u)*((1-v)*back[0][k]+v*front[0][k])+u*((1-v)*back[-1][k]+v*front[-1][k]) for k in range(3)]
            p = [(1-u)*l[k]+u*r[k]+(1-v)*b0[k]+v*f0[k]-c[k] for k in range(3)]
            row.append((p[0]+DX, p[1]+DY, p[2]+.4))
        grid.append(row)
    for i in range(m):
        for j in range(n):
            white = i >= m-2 and j >= n/2+(m-1-i)*1.5
            c = 'f4f5f3' if white else ['a9adae', 'a2a6a8', 'b0b3b4'][(i+j//3) % 3]
            skin.face(c, [grid[i][j], grid[i+1][j], grid[i+1][j+1], grid[i][j+1]])
    # Narrow gutters close the roof beside the shell.
    for gap in ([(4, 2.4), (12, -53), (14, -28), (11.5, -11)], [(32.5, 11.5), (33.5, -4), (40.5, -19), (62, -37)]):
        flat(skin, '565f6a', [at(p) for p in gap], lambda x: height(x)-.25)
    for j in range(0, n+1, 2):                        # seams that fan out with the shell
        for i in range(m):
            a, b = grid[i][j], grid[i+1][j]
            skin.face('8b9093', [(a[0]-.1, a[1], a[2]+.06), (b[0]-.1, b[1], b[2]+.06), (b[0]+.1, b[1], b[2]+.06), (a[0]+.1, a[1], a[2]+.06)])
    for side, order in ((0, 1), (-1, -1)):            # skirts down to the wing roofs
        for i in range(m):
            a, b = grid[i][side], grid[i+1][side]
            skin.face('8f9599', [(a[0], a[1], 9), (b[0], b[1], 9), b, a][::order])
            skin.face('8f9599', [(a[0], a[1], 9), (b[0], b[1], 9), b, a][::-order])
    for j in range(n):
        a, b = grid[0][j], grid[0][j+1]
        skin.face('90969a', [(b[0], b[1], 9), (a[0], a[1], 9), a, b])
    # Thick white rim and the glass wall that leans out below it.
    rim = grid[-1]
    inner = [(p[0]-.29*2.4, p[1]+.96*2.4, p[2]-1.7) for p in rim]
    foot = [(15+DX+42*j/n, -49.5+DY+14*j/n) for j in range(n+1)]
    rng = Random(9)
    rows = [.0, .13, .26, .4, .55, .7, .85, 1]
    pt = lambda j, t, d=0: (foot[j][0]+(inner[j][0]-foot[j][0])*t+.29*d, foot[j][1]+(inner[j][1]-foot[j][1])*t-.96*d, .4+(inner[j][2]-.4)*t)
    for j in range(n):
        a, b, c, d = rim[j], rim[j+1], inner[j+1], inner[j]
        low = lambda p: (p[0], p[1], p[2]-1.5)
        skin.face(WHITE, [low(a), low(b), b, a])
        skin.face('b9bebf', [d, c, low(b), low(a)])
        for k in range(len(rows)-1):
            lit = rng.random() < (.6 if k < 2 else .25)
            tint = rng.choice(['587586', '4c6878', '63808f', '6d8b99'])
            (lamp if lit else glass).face([tint]*2+['415967']*2, [pt(j, rows[k]), pt(j+1, rows[k]), pt(j+1, rows[k+1]), pt(j, rows[k+1])])
            if k:
                p, q = pt(j, rows[k], .15), pt(j+1, rows[k], .15)
                skin.face('aab2b5', [p, q, (*q[:2], q[2]+.16), (*p[:2], p[2]+.16)])
        for half in (0, .5):
            p = [tuple(u+(v-u)*half for u, v in zip(pt(j, t, .22), pt(j+1, t, .22))) for t in (0, 1)]
            w = .26 if half == 0 else .12
            skin.face('dadddc', [p[0], (p[0][0]+w, p[0][1]+w*.33, p[0][2]), (p[1][0]+w, p[1][1]+w*.33, p[1][2]), p[1]])
    base = Bay(foot[0], foot[-1])
    base.panel(skin, '97999a', 0, base.width, BASE, .4)
    for j, s in ((0, 1), (n, -1)):                    # side cheeks of the porch
        skin.face('a9afb2', [(*foot[j], BASE), (rim[j][0], rim[j][1]+.5, BASE), (rim[j][0], rim[j][1], rim[j][2]), inner[j]][::-s])
        skin.face('a9afb2', [(*foot[j], BASE), (rim[j][0], rim[j][1]+.5, BASE), (rim[j][0], rim[j][1], rim[j][2]), inner[j]][::s])
    # Doors below a thin canopy on slender columns.
    base.ledge(skin, 'd9dbd9', 6, 32, 4.6, 5, 7)
    base.ledge(lamp, 'efe2c4', 7, 30, 4.52, 4.6, 6.4)
    for u in (8, 17, 27, 36):
        x, y, _ = base.at(u, 0, 6.2)
        skin.box('e1e2e0', x, y, .34, .34, BASE, 4.6)
    for j in range(8):
        u = 8+j*3.6
        base.ledge(skin, INK, u, 2.9, 0, 3.4, 1.3)
        for s in (0, 1):
            x = u+.12+1.36*s
            lamp.face(['475969', '475969', '95a9b3', '95a9b3'],
                      [base.at(a, h, 1.36) for a, h in
                       ((x, .1), (x+1.28, .1), (x+1.28, 2.9), (x, 2.9))])
            base.panel(skin, 'c9ced0', u+1.26+.3*s, .06, .8, 1.9, 1.42)
    forecourt(base)


def forecourt(base):
    """Fit the last rise to height_2_14. Keep exposed treads separate
    so the hidden-face pass can see their tops from above the porch.
    Widths and finishes are estimates in the existing entrance frame.
    """
    profile = [(0, .27), (8, .06), (19, -.10), (40, -.275), (base.width, -.23)]
    def at(u, depth, h):
        return base.at(u, h, depth)

    # Cast shadow under the canopy, joints across the granite landing.
    for j, (back, front) in enumerate(((0, 2), (2, 3.8), (3.8, 5.4), (5.4, 7))):
        for i in range(22):
            left, right = base.width*i/22, base.width*(i+1)/22
            p = ['8d9091', '9da09f', 'acaba6', 'b8b6ae'][j]
            q = ['888b8c', '989c9c', 'a8a7a2', 'b3b2aa'][j]
            skin.face(p if (i+j) % 3 else q, [at(left, front, .32), at(right, front, .32),
                                             at(right, back, .32), at(left, back, .32)])
    for (a, za), (b, zb) in zip(profile, profile[1:]):
        for step in range(4):
            def tread(d, i=step):
                return [at(u, d, .32+(ground-.32)*i/4) for u, ground in ((a, za), (b, zb))]
            d = 7+.6*step
            # One shaded riser and a lighter stone leading edge. No
            # overlapping sheets at the join between stone and nosing.
            lower = tread(d, step+1) if step < 3 else [at(u, d, BASE) for u in (a, b)]
            skin.face(['61696c', '61696c', '8d908f', '8d908f'], lower+tread(d)[::-1])
            if not step:
                continue
            for x, y, colour in ((d-.6, d-.11, 'afaea9'), (d-.11, d-.055, '707878'), (d-.055, d, 'd4d1c5')):
                skin.face(colour, tread(y)+tread(x)[::-1])
    # The two exposed returns meet the foundation under the paving.
    for u, z, side in ((0, .27, 1), (base.width, -.23, -1)):
        for k in range(4):
            a, b = (0 if not k else 6.4+.6*k), 7+.6*k
            h = .32+(z-.32)*k/4
            skin.face('929492', [at(u, a, BASE), at(u, b, BASE), at(u, b, h), at(u, a, h)][::side])

    for j in range(8):
        u = 8+j*3.6
        # Brushed jambs, shallow head and kick plates on the existing doors.
        for left in (u+.035, u+1.43, u+2.79):
            base.panel(skin, '879399', left, .075, .32, 3.1, 1.398)
        base.panel(skin, 'aebabc', u+.035, 2.83, 2.92, 3.1, 1.398)
        for left in (u+.12, u+1.48):
            base.panel(skin, '8a9294', left, 1.28, .32, .51, 1.395)
            base.panel(skin, 'bcc5c2', left, 1.28, 1.48, 1.545, 1.395)
    # Recessed strips beneath the existing canopy. The lamp finish
    # reuses the hall lighting in the same material at night.
    for j in range(8):
        u = 8.4+j*3.6
        for a, b, d, f, h, mat, colour in (
                (u, u+2.1, 5.5, 5.8, 4.49, skin, '455461'),
                (u+.09, u+2.01, 5.57, 5.73, 4.47, lamp, 'f2e1bc')):
            mat.face(colour, [at(a, d, h), at(b, d, h), at(b, f, h), at(a, f, h)])


def planetarium():
    """Steel dome over the 25 m screen, standing in a ringed oval court."""
    cx, cy, n = -9.5, 94, 36
    def ring(rx, ry, x=cx, y=cy):
        return [(x+rx*cos(2*pi*i/n), y+ry*sin(2*pi*i/n)) for i in range(n)]
    def band(color, a, b, za, zb, mat=None):
        for i in range(n):
            j = (i+1) % n
            (mat or skin).face(color, [(*a[i], za), (*a[j], za), (*b[j], zb), (*b[i], zb)])
    skin.face('4b4846', [(*p, .06) for p in ring(31, 23.4)])
    o, q = ring(31.6, 24), ring(31, 23.4)
    band('d3ccbf', o, o, BASE, 1)
    band('e2dccf', o, q, 1, 1)
    band('b9b2a5', q[::-1], q[::-1], .06, 1)
    # Paved bridge from the museum side to the dome doors.
    solid(skin, 'd6cdbf', [(-1, 67), (7, 70), (2.5, 80.5), (-5, 78)], BASE, 1.05)
    radius, mid, m = 18.4, 7.6, 11
    lo = -.3
    drum = ring(16.4, 16.4)
    band('5f6d74', drum, drum, .06, 3, glass)
    for i in range(0, n, 2):
        x, y = drum[i]
        skin.box('c9cdce', x, y, .4, .4, 0, 3)
    prev = None
    rng = Random(4)
    for k in range(m+1):
        a = lo+(pi/2-lo)*k/m
        r, z = radius*cos(a), mid+radius*sin(a)
        if k == m:
            r = .4
        cur = ring(r, r)
        if prev:
            for i in range(n):
                j = (i+1) % n
                c = rng.choice(['b0b2b1', 'b9bbba', 'a6a9a9'])
                skin.face(c, [(*prev[0][i], prev[1]), (*prev[0][j], prev[1]), (*cur[j], z), (*cur[i], z)])
            seam = ring(r+.05, r+.05)
            if k < m-3:
                band('8f9393', seam, seam, z-.09, z+.09)
        prev = (cur, z)
    skin.face('b9bbba', [(*p, prev[1]) for p in prev[0]])
    low = ring(radius*cos(lo)+.15, radius*cos(lo)+.15)
    band('d9dbd9', low, low, mid+radius*sin(lo)-.5, mid+radius*sin(lo)+.1)
    band('6d7477', drum[::-1], low[::-1], 3, mid+radius*sin(lo)-.5)
    band('e0d3b4', ring(17, 17), ring(17, 17), 2.7, 2.85, lamp)
    skin.box('dddfdd', 0, 78, 7, 5, 3.6, 4.1)
    lamp.box('d9cbb0', -1.4, 79.6, 4.4, .5, 1.05, 3.5)


def build():
    global glass, skin, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Museum glazing', .25, .3)
    skin = Finish('Metal roofs and shell', .5, .22)
    lamp = Finish('Hall window glow', .33, .15, (.62, .5, .32))
    wing(WEST_F, WEST_B, 26, 38)
    wing(EAST_F, EAST_B, 24, 39)
    tier(TIER_W, 16)
    tier(TIER_E, 18)
    openings()
    hall()
    planetarium()
    for finish in (glass, skin, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
