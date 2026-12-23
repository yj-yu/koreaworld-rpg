"""King Sejong's tomb, Yeoju: shrine, mound in its walled court, side houses,
long stone path and red gate.

Metres, +X east, Blender -Y south. The mound with its many sided wall and rows
of stones, both side houses, the stele house, the slanting broad path and the
paved square at its lower end follow satellite pictures. The T plan follows the
map outline. Heights, bays, path levels, the gate itself and the small ground
lights are estimates.
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import rect, solid
from gen_hero_tomb_namyangju_hongyureung import finish, start
from gen_hero_tomb_yeoju_nyeongneung import RING, back_wall
from joseon_tomb_kit import COLL, PLAT, Court, Ground, at, keepers_house, solid_at, stele_house, walk

RED, GREEN, TILE, STONE = '8f3a2c', '3f6f5a', '4a5054', 'b3aa9a'
DECK, EAVE, HX, HY, HC, PX, PY = 1.0, 4.75, 6.6, 4.7, 1.4, 3.85, -9.0
rng = Random(1469)


def shade(color, amount=.07):
    t = 1+rng.uniform(-amount, amount)
    return bytes(max(0, min(255, round(c*t))) for c in bytes.fromhex(color)).hex()


def post(mat, color, x, y, r0, r1, lo, hi, n=6):
    a, b = [[(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n)) for i in range(n)] for r in (r0, r1)]
    for i in range(n):
        mat.face(color, [(*a[i-1], lo), (*a[i], lo), (*b[i], hi), (*b[i-1], hi)])
    mat.face(color, [(*p, hi) for p in b])


def hall_z(x, y):
    return EAVE+3.35*(1-abs(y-HC)/HY)**1.38+.3*(abs(x)/HX)**4


def porch_z(x, y):
    return EAVE-.12+2.75*(1-abs(x)/PX)**1.38+.24*(max(0, HC-y)/10.4)**5


def slope(point, along, down, z, width, thick=.16):
    """One roof slope. Round tile rows run down it on a dark pan surface."""
    a0, a1 = along
    rows = round(abs(a1-a0)/.45)
    steps = 4

    def p(a, t, lift=0):
        x, y = point(a, t)
        return (x, y, z(x, y)+lift)
    for i in range(6):
        u, v = [a0+(a1-a0)*k/6 for k in (i, i+1)]
        for j in range(steps):
            s, t = [down(u, k/steps) for k in (j, j+1)]
            s1, t1 = [down(v, k/steps) for k in (j, j+1)]
            timber.face('3c4144', [p(u, s), p(u, t), p(v, t1), p(v, s1)])
            timber.face('7a4636', [p(v, s1, -thick), p(v, t1, -thick), p(u, t, -thick), p(u, s, -thick)])
        timber.face('565b5e', [p(u, 1, -thick), p(v, 1, -thick), p(v, 1), p(u, 1)])
    side = 1 if a1 > a0 else -1
    for i in range(rows):
        a = a0+(a1-a0)*(i+.5)/rows
        c = shade(TILE, .1)
        if down(a, 1)-down(a, 0) < .03:
            continue
        cut = [(a-side*.1, 0), (a, .11), (a+side*.1, 0)]
        for j in range(3):
            s, t = [down(a, k/3) for k in (j, j+1)]
            for (u, h), (v, k), c in zip(cut, cut[1:], (c, '474d50')):
                timber.face(c, [p(u, s, h), p(u, t, h), p(v, t, k), p(v, s, k)])
        timber.face('8b8f90', [p(u, 1, h) for u, h in cut])


def ridge(path, w, h):
    """Stacked tile ridge with a pale mortar course and a round cap."""
    for (x0, y0, z0), (x1, y1, z1) in zip(path, path[1:]):
        length = ((x1-x0)**2+(y1-y0)**2)**.5
        nx, ny = (y1-y0)/length*w/2, -(x1-x0)/length*w/2
        for lo, hi, k, c in [(-.12, h*.35, 1, '565b5e'), (h*.35, h*.55, .8, 'b9b6ac'), (h*.55, h, 1, '50565a')]:
            for s in (1, -1):
                q = [(x0+s*k*nx, y0+s*k*ny, z0+lo), (x1+s*k*nx, y1+s*k*ny, z1+lo),
                     (x1+s*k*nx, y1+s*k*ny, z1+hi), (x0+s*k*nx, y0+s*k*ny, z0+hi)]
                timber.face(c, q if s > 0 else q[::-1])
        timber.face('4a4f52', [(x0+nx, y0+ny, z0+h), (x1+nx, y1+ny, z1+h), (x1-nx, y1-ny, z1+h), (x0-nx, y0-ny, z0+h)])
    for (x, y, z), (a, b, _) in ((path[0], path[1]), (path[-1], path[-2])):
        d = ((x-a)**2+(y-b)**2)**.5
        ux, uy = (x-a)/d*.02, (y-b)/d*.02
        timber.box('6b7072', x+ux, y+uy, w*1.25, w*1.25, z-.15, z+h+.06)


def gable(point, half, z, low, out):
    """Red weather boards under the verge, with battens."""
    n = 10
    for i in range(n):
        a, b = -half+2*half*i/n, -half+2*half*(i+1)/n
        c = shade(RED, .09)
        pa, pb = point(a), point(b)
        if abs(a) >= half*.97 or abs(b) >= half*.97:
            continue
        front = [(*pa, low(a)), (*pb, low(b)), (*pb, z(*pb)-.1), (*pa, z(*pa)-.1)]
        flip = (pb[0]-pa[0])*out[1]-(pb[1]-pa[1])*out[0] > 0
        timber.face(c, front[::-1] if flip else front)
        back = [(x-out[0]*.05, y-out[1]*.05, h) for x, y, h in front]
        timber.face('5e3a30', back if flip else back[::-1])
        q = point((a+b)/2+half/n)
        timber.box('7a3226', q[0]+out[0]*.03, q[1]+out[1]*.03, .07, .07, low(b), z(*q)-.14)


def roofs():
    for s in (1, -1):
        # The south slope of the hall is cut where the porch roof enters it.
        slope(lambda a, t, s=s: (a, HC+s*HY*t), (HX, -HX) if s > 0 else (-HX, HX), lambda a, t: t, hall_z, HX)

        def meet(a, t, s=s):
            return t
        # Porch rows start on the hall roof and end at the side eaves.
        slope(lambda a, t, s=s: (s*PX*t, a), (PY, HC-.6) if s > 0 else (HC-.6, PY), meet, porch_z, PX)
    xs = [HX*i/5 for i in range(-5, 6)]
    ridge([(x, HC, hall_z(x, HC)) for x in xs], .34, .5)
    ys = [PY+i*(HC-.4-PY)/6 for i in range(7)]
    ridge([(0, y, porch_z(0, y)) for y in ys], .32, .42)
    for s in (1, -1):
        for e in (1, -1):
            pts = [(s*(HX-.17), HC+e*HY*t, hall_z(HX, HC+e*HY*t)) for t in [i/4 for i in range(5)]]
            ridge(pts if s*e < 0 else pts[::-1], .26, .24)
            # A row of small guardian figures, kept as plain clay cones.
            for k in range(3):
                y = HC+e*HY*(.93-.075*k)
                z = hall_z(HX, y)+.22
                post(timber, '6d6a63', s*(HX-.17), y, .1, .035, z, z+.3, 6)
        pts = [(s*PX*t, PY+.17, porch_z(PX*t, PY)) for t in [i/4 for i in range(5)]]
        ridge(pts, .26, .24)
        gable(lambda a, s=s: (s*(HX-.42), HC+a), HY, hall_z, lambda a: 4.05+.034*a*a, (s, 0))
        timber.box('5b6063', s*(HX-.12), HC, .34, .5, hall_z(HX, HC)+.4, hall_z(HX, HC)+.95)
    gable(lambda a: (a, PY+.42), PX, porch_z, lambda a: 4.0+.05*a*a, (0, -1))
    timber.box('5b6063', 0, PY+.12, .46, .34, porch_z(0, PY)+.34, porch_z(0, PY)+.8)
    # Rafters below the four eaves, dark red with green ends.
    for s in (1, -1):
        for i in range(12):
            x = -HX+.5+i*(2*HX-1)/11
            if s < 0 and abs(x) < PX-.3:
                continue
            beam((x, HC+s*3.1), (x, HC+s*(HY-.12)), hall_z)
        for i in range(8):
            y = PY+.6+i*.8
            beam((s*2.6, y), (s*(PX-.12), y), porch_z)


def beam(a, b, z):
    dx, dy = b[0]-a[0], b[1]-a[1]
    d = (dx*dx+dy*dy)**.5
    nx, ny = dy/d*.055, -dx/d*.055
    (za, zb) = z(*a)-.17, z(*b)-.17
    for c, s, t in (('7e4636', 0, .84), (GREEN, .84, 1)):
        p, q = [(a[0]+dx*k, a[1]+dy*k, za+(zb-za)*k) for k in (s, t)]
        P = [[(e[0]+u*nx, e[1]+u*ny, e[2]-v) for u, v in ((1, 0), (1, .11), (-1, .11), (-1, 0))] for e in (p, q)]
        for i in range(3):
            timber.face(c, [P[0][i], P[0][i+1], P[1][i+1], P[1][i]])
        if t == 1:
            timber.face('d8d2bd', [P[1][3], P[1][2], P[1][1], P[1][0]][::-1])


def column(x, y, r=.2):
    stone.box('a59d8e', x, y, .62, .62, DECK-.02, DECK+.12)
    post(timber, 'd9d4c6', x, y, r, r, DECK+.12, DECK+.62)
    post(timber, RED, x, y, r, r*.9, DECK+.62, 4.35)
    # Simple winged brackets.
    timber.box('4f7f69', x, y, .95, .2, 4.38, 4.52)
    timber.box('4f7f69', x, y, .2, .95, 4.38, 4.52)


def doors(x0, x1, y, s):
    """Four lattice leaves over solid green lower boards."""
    def plate(c, x, w, lo, hi, out):
        f = y+s*(.045+out)
        q = [(x-w/2, f, lo), (x+w/2, f, lo), (x+w/2, f, hi), (x-w/2, f, hi)]
        timber.face(c, q if s < 0 else q[::-1])
    w = (x1-x0)/4
    for i in range(4):
        x = x0+w*(i+.5)
        timber.box(shade('37604f'), x, y, w-.03, .09, DECK+.24, 4.02)
        plate('4b7a66', x, w-.16, DECK+.36, DECK+.95, .012)
        plate('c9bfa4', x, w-.16, DECK+1.1, 3.9, .012)
        for k in range(6):
            plate(GREEN, x-w/2+.1+k*(w-.2)/5, .04, DECK+1.1, 3.9, .028)
        for h in (1.35, 1.95, 2.55):
            plate(GREEN, x, w-.16, DECK+h, DECK+h+.04, .034)


def frame():
    xs = (-5.4, -1.85, 1.85, 5.4)
    y0, y1 = -1.2, 4.3
    for x in xs:
        column(x, y0)
        column(x, y1)
    for s in (1, -1):
        column(s*5.4, 1.55)
        # Side walls in lime plaster above a dado of grey brick.
        for a, b in ((y0, 1.55), (1.55, y1)):
            m, d = (a+b)/2, b-a-.36
            stone.box('8f8a80', s*5.4, m, .3, d, DECK, DECK+1.25)
            for k in range(6):
                stone.box('b9b2a4', s*5.4, m, .315, d, DECK+.17+.2*k, DECK+.19+.2*k)
            timber.box('ddd5c1', s*5.4, m, .2, d, DECK+1.25, 4.0)
            timber.box(RED, s*5.4, m, .26, d, 2.95, 3.12)
            timber.box(RED, s*5.4, m, .26, .16, DECK+1.25, 4.0)
        for y in (PY+.95, -4.7):
            column(s*2.75, y)
        timber.box(RED, s*2.75, -4.7, .2, 6.6, 3.95, 4.2)
        timber.box(GREEN, s*2.75, -4.7, .26, 6.9, 4.38, 4.62)
        timber.box(GREEN, s*5.4, HC, .26, 6.6, 4.38, 4.62)
    for y, s in ((y0, -1), (y1, 1)):
        timber.box(RED, 0, y, 10.8, .2, 4.02, 4.22)
        timber.box(GREEN, 0, y, 11.6, .26, 4.38, 4.62)
        for i in range(12):
            timber.box('b0693f', -5.1+i*.93, y+s*.14, .3, .04, 4.42, 4.58)
        doors(xs[0]+.2, xs[1]-.2, y, s)
        doors(xs[2]+.2, xs[3]-.2, y, s)
        if s < 0:
            doors(xs[1]+.2, xs[1]+1.05, y, s)
            doors(xs[2]-1.05, xs[2]-.2, y, s)
        else:
            timber.box('ddd5c1', 0, y, 3.4, .12, DECK+.2, 4.02)
            doors(-.95, .95, y, s)
    timber.box(RED, 0, PY+.95, 5.6, .2, 3.95, 4.2)
    timber.box(GREEN, 0, PY+.95, 6.1, .26, 4.38, 4.62)
    # Dark raised floor and offering table seen through the open middle bay.
    timber.box('6a3a2c', 0, 1.55, 10.6, 5.3, DECK, DECK+.2)
    timber.box('5a2a20', 0, 2.8, 2.2, .9, DECK+.2, DECK+1.1)


def masonry(x0, x1, y0, y1, lo, hi):
    """Granite retaining wall in two bonded courses, paved on top."""
    w, d = x1-x0, y1-y0
    solid(stone, '7f7a70', rect((x0+x1)/2, (y0+y1)/2, w-.06, d-.06), -1.6, hi-.02)
    for row in range(2):
        z0, z1 = lo+(hi-.16-lo)*row/2, lo+(hi-.16-lo)*(row+1)/2-.015
        for a, b, horizontal, at in ((x0, x1, 1, y0), (x0, x1, 1, y1), (y0, y1, 0, x0), (y0, y1, 0, x1)):
            n = max(2, round((b-a)/2.2))
            for k in range(n):
                m, l = a+(b-a)*(k+.5)/n, (b-a)/n-.015
                stone.box(shade(STONE), *((m, at, l, .1) if horizontal else (at, m, .1, l)), z0, z1)
    stone.box('bdb5a6', (x0+x1)/2, (y0+y1)/2, w+.16, d+.16, hi-.16, hi)
    nx, ny = round(w/1.5), round(d/1.5)
    for i in range(nx):
        for j in range(ny):
            a, b = x0+w*i/nx, y0+d*j/ny
            u, v = a+w/nx-.03, b+d/ny-.03
            stone.face(shade('9b978d', .1), [(a, b, hi+.008), (u, b, hi+.008), (u, v, hi+.008), (a, v, hi+.008)])


def stairs():
    # Spirit stair with scroll rails and the king's plain stair, both east.
    for s, y, w, rail in ((1, -3.2, 1.7, 1), (1, -5.6, 1.2, 0), (-1, -4.6, 1.2, 0)):
        for k in range(4):
            x = 3.35+.33*(4-k)
            stone.box(shade('b9b1a2'), s*(x-.17), y, .35, w, -1.2 if k == 0 else 0, DECK*(k+1)/5)
        if rail:
            for e in (1, -1):
                t = y+e*(w/2+.13)
                for k in range(5):
                    stone.box('c4bcad', 3.35+.13+.29*k, t, .3, .24, -.9, DECK*(1-k*.17)+.2)
                n = 10
                ring = [(4.88+.27*cos(2*pi*i/n), .36+.27*sin(2*pi*i/n)) for i in range(n)]
                for i in range(n):
                    a, b = ring[i-1], ring[i]
                    stone.face('c4bcad', [(a[0], t+.15, a[1]), (b[0], t+.15, b[1]), (b[0], t-.15, b[1]), (a[0], t-.15, a[1])])
                stone.face('b0a797', [(x, t-.15, z) for x, z in ring])
                stone.face('b0a797', [(x, t+.15, z) for x, z in reversed(ring)])


GROUND = Ground(-40, -140, [
    [8.7, 7.1, 5.1, 2.6, 0.8, -0.6, -2, -2.7, -3.2, -3.4, -3.9, -4.4, -4.5], [8.2, 6.8, 5.1, 3, 1.1, -0.6, -1.9, -2.5, -2.8, -3.1, -3.5, -3.9, -4.1],
    [7.6, 6.3, 4.8, 3.1, 1.2, -0.6, -1.9, -2.2, -2.4, -2.9, -3.2, -3.5, -3.9], [6.8, 5.5, 4.2, 2.8, 1, -0.7, -1.9, -2.2, -2.3, -2.5, -2.9, -3.3, -3.5],
    [6, 4.8, 3.5, 2.2, 0.7, -0.8, -1.9, -2.2, -2.1, -2, -2.4, -2.9, -3.1], [4.8, 3.7, 2.6, 1.5, 0.4, -0.8, -1.7, -2, -1.8, -1.4, -1.8, -2.4, -2.8],
    [3.6, 2.4, 1.5, 0.8, 0.1, -0.6, -1.2, -1.4, -1.2, -0.8, -1.2, -1.7, -1.9], [2.8, 1.6, 0.7, 0.1, -0.5, -0.9, -1, -0.9, -0.5, -0.1, -0.6, -0.9, -0.9],
    [2.1, 1.1, 0.3, -0.4, -1, -1.1, -0.9, -0.3, 0.2, 0.5, 0, -0.3, -0.3], [1.5, 0.9, 0.2, -0.5, -1, -0.8, -0.3, 0.3, 0.6, 0.7, 0.5, 0.2, -0.1],
    [0.9, 0.3, -0.3, -0.8, -1, -0.7, 0, 0.6, 0.8, 0.8, 0.8, 0.4, 0], [0.2, -0.4, -0.7, -0.9, -0.9, -0.5, 0, 0.6, 0.8, 0.8, 0.8, 0.7, 0.5],
    [-0.5, -0.8, -0.6, -0.4, -0.4, -0.3, 0.1, 0.7, 0.8, 0.8, 0.8, 0.8, 0.5], [-1, -1, -0.5, -0.2, -0.2, -0.2, 0, 0.4, 0.6, 0.8, 0.8, 0.6, 0.3],
    [-1.3, -0.9, -0.4, -0.1, 0, 0, 0, 0, 0.4, 0.7, 0.6, 0.3, 0], [-1.1, -0.4, -0.2, 0.2, 0.6, 0.6, 0.3, 0, 0, 0.1, 0.1, 0, -0.2],
    [-0.2, 0.3, 0.4, 0.7, 1.2, 1.3, 0.8, 0.2, -0.1, -0.2, -0.2, -0.2, -0.2], [0.9, 1.3, 1.3, 1.6, 1.9, 2.1, 1.6, 0.9, 0.2, -0.1, -0.1, -0.2, -0.2],
    [2.2, 2.6, 2.6, 2.6, 2.8, 3.2, 2.8, 1.9, 0.8, 0.5, 0.3, 0, -0.2], [3.4, 3.9, 3.9, 4.1, 4.3, 4.5, 4.1, 3.1, 1.8, 1.2, 0.8, 0.2, -0.1],
    [4.3, 5.2, 5.5, 6, 6.2, 6.1, 5.5, 4.5, 3.1, 2.2, 1.5, 0.8, 0.2], [5.1, 6.3, 7.2, 7.9, 8.2, 8, 7.3, 6.2, 4.8, 3.6, 2.3, 1.1, 0.5],
    [5.8, 7.3, 8.7, 9.5, 9.7, 9.5, 9.1, 8.1, 6.4, 4.9, 3.1, 1.5, 1], [6.6, 8.1, 9.7, 10.7, 11.1, 11, 10.7, 9.5, 7.5, 5.6, 3.6, 2, 1.6],
    [7.5, 8.7, 10.2, 11.7, 12.6, 12.7, 11.8, 10.2, 8.2, 6.2, 4.4, 2.9, 2.4], [8.7, 9.9, 11.1, 12.4, 13.3, 13.4, 12.5, 10.8, 8.7, 6.7, 5.1, 4, 3.3]])
TOP, GATE = (13.7, -17.2), (51.2, -120.9)
LONG = ((TOP[0]-GATE[0])**2+(TOP[1]-GATE[1])**2)**.5
TURN = atan2(GATE[0]-TOP[0], TOP[1]-GATE[1])


def along(x, d):
    """Plan point x right of the path line and d metres up from its lower end."""
    c, q = cos(TURN), sin(TURN)
    return GATE[0]+x*c-d*q, GATE[1]+x*q+d*c


def path():
    """Broad slanting way: raised spirit lane on the west, king's lane east of it."""
    lanes = ((-1.35, 3.2, .3, 2), (1.55, 2.4, .16, 2))
    d = 7.6
    while d < LONG-.3:
        e = min(LONG, d+rng.uniform(3.2, 4.2))
        for cx, w, up, n in lanes:
            x0, x1 = cx-w/2, cx+w/2
            z = lambda x, t, k=0: (*along(x, t), GROUND(*along(x, t))+up-k)
            stone.face('a39b8b', [z(x0, e, .9), z(x0, d, .9), z(x0, d), z(x0, e)])
            stone.face('a39b8b', [z(x1, d, .9), z(x1, e, .9), z(x1, e), z(x1, d)])
            m = x0+w*rng.uniform(.36, .64)
            for a, b in ((x0, m-.02), (m+.02, x1)):
                stone.face(shade('b5b0a4', .08), [z(a, d+.03), z(b, d+.03), z(b, e), z(a, e)])
        d = e
    for a, b in ((7.6, LONG/3), (LONG/3, LONG*2/3), (LONG*2/3, LONG)):
        pts = [along(-2.95, a), along(2.75, a), along(2.75, b), along(-2.95, b)]
        PLAT.append(([(x, -y) for x, y in pts], None, 0, 0, 0, 0))
    # Paving round the shrine.
    for x0, x1, y0, y1 in ((-9.4, 16.4, -17.4, -9.6), (-9.4, -7.4, -9.6, 1), (7.3, 9.2, -9.6, 1)):
        nx, ny = max(1, round((x1-x0)/2.5)), max(1, round((y1-y0)/2.2))
        for i in range(nx):
            for j in range(ny):
                a, b = x0+(x1-x0)*i/nx, y0+(y1-y0)*j/ny
                u, v = x0+(x1-x0)*(i+1)/nx-.03, y0+(y1-y0)*(j+1)/ny-.03
                stone.face(shade('b0ab9f', .08), [(px, py, GROUND(px, py)+.1) for px, py in ((a, b), (u, b), (u, v), (a, v))])
    # Paved square at the lower end, five and a half by eight metres.
    for i in range(3):
        for j in range(4):
            x, d = -1.87+1.87*i, 1+2*j
            px, py = along(x, d)
            at(px, py, GROUND(px, py), TURN)
            stone.box(shade('bdb8ac', .06), 0, 0, 1.84, 1.97, -.7, .2)
    at()


def gate():
    """Two red posts, twin rails, a row of pointed bars and the taegeuk disc."""
    x, y = along(.2, -.6)
    at(x, y, GROUND(x, y), TURN)
    y, g, span, top = 0, 0, 2.75, 7.6
    for s in (1, -1):
        stone.box('b9b1a2', s*span-.2, y, .95, .95, g-1.4, g+.3)
        post(timber, RED, s*span-.2, y, .21, .17, g+.3, g+top, 8)
        post(timber, '6f2c22', s*span-.2, y, .19, .03, g+top, g+top+.22, 8)
        for e in (1, -1):
            stone.box('b0a797', s*span-.2, y+e*.42, .34, .24, g+.3, g+1.35)
    for z in (5.75, 6.65):
        timber.box(RED, -.2, y, 2*span+1.0, .16, g+z, g+z+.17)
    for i in range(13):
        x = -.2+(i-6)*.41
        up = 7.75+(.35 if i == 6 else 0)
        timber.box(RED, x, y-.1, .06, .06, g+5.45, g+up)
        post(timber, '9c4535', x, y-.1, .055, .004, g+up, g+up+.32, 4)
    for s in (1, -1):
        for e in (-.24, .24):
            timber.box(RED, -.2+e, y-.1, .05, .05, g+7.6, g+8.15)
    n = 16
    for s in (1, -1):
        for i in range(n):
            a, b = [(-.2+.27*cos(s*2*pi*k/n), g+7.12+.27*sin(s*2*pi*k/n)) for k in (i, i+1)]
            c = 'a83c32' if min(a[1], b[1]) >= g+7.11 else '35527d'
            timber.face(c, [(-.2, y-.1-s*.05, g+7.12), (a[0], y-.1-s*.05, a[1]), (b[0], y-.1-s*.05, b[1])])


def lights():
    spots = [(-7.6, -3.6), (-6.9, 6), (6.9, 6)]
    spots += [along(side, 20+40*k) for k in range(3) for side in (-3.5, 3.3)]
    for x, y in spots:
        z = GROUND(x, y)
        timber.box('3c4144', x, y, .2, .2, z-.6, z+.5)
        glow.box('e8d2a4', x, y, .16, .16, z+.5, z+.62)


def burial():
    """One wide mound for king and queen behind two offering tables."""
    court = Court(GROUND, 4.3, 75.5, 5.6, back=15, edges=(11.4,), front=20.4, half=13.6)
    court.build(stone)
    court.mound(stone, 3.6, 15)
    court.railing(stone, 6.4)
    for x in (-2.7, .5):
        court.table(stone, x, -10.7, 2.7, 1.5)
    court.lantern(stone, -1.1, -12.9, 1.0)
    for x in (-7.6, 6.6):
        court.pillar(stone, x, -9, 2.6)
    court.ring_beasts(stone, [b for b in RING if b[1] < 200 or b[1] > 330], 9.3, .8)
    court.guards(stone, -14, 7.6, 2.3, y_armed=-20.6, k=.9)
    back_wall(court, stone, timber, [(-12.9, -12), (-11.6, 5.3), (-3.2, 13.3), (4, 12.6), (10.8, 3.5), (10.6, -12.6)])


def footprint():
    """Solid and walkable parts of the shrine and the gate."""
    for x0, x1, y0, y1, h, low in ((-5.55, -1.05, -1.3, 4.4, 7.9, None), (1.05, 5.55, -1.3, 4.4, 7.9, None), (-1.05, 1.05, 1.3, 4.4, 7.9, None),
                                   (-3.85, 3.85, -9, -2.4, 7.4, 3.9)):
        solid_at(x0, x1, y0, y1, h, low)
    for x in (-2.75, 2.75):
        for y in (PY+.95, -4.7):
            solid_at(x-.3, x+.3, y-.3, y+.3, 4.5)
    walk(rect(0, 1.5, 12.3, 7.8), DECK)
    walk(rect(0, -5.52, 6.7, 6.3), DECK)
    for s, y, w in ((1, -3.2, 1.7), (1, -5.6, 1.2), (-1, -4.6, 1.2)):
        walk([(s*3.35, y-w/2), (s*4.85, y-w/2), (s*4.85, y+w/2), (s*3.35, y+w/2)], DECK, 0, 0, -s*.62, s*3.35)
    for x in (-2.75, 2.35):
        px, py = along(.2+x, -.6)
        solid_at(px-.6, px+.6, py-.6, py+.6, GROUND(px, py)+7.6)


def main():
    global timber, stone, glow
    COLL.clear()
    PLAT.clear()
    timber, stone, glow = start((.8, .58, .32))
    stone.box = lambda c, x, y, w, d, lo, hi: solid(stone, c, rect(x, y, w, d), lo, hi, bottom=False)
    masonry(-6.15, 6.15, -2.4, 5.4, 0, DECK)
    masonry(-3.35, 3.35, -8.65, -2.4, 0, DECK)
    stairs()
    frame()
    roofs()
    footprint()
    path()
    gate()
    at()
    lights()
    burial()
    keepers_house(timber, stone, glow, GROUND, -17, -3.7, 10.6, 3, pi/2)
    keepers_house(timber, stone, glow, GROUND, 11.7, -.6, 11, 2.8, -pi/2)
    stele_house(timber, stone, GROUND, 33.4, 16.6, 3.6, 3.6, rise=1.5)
    finish('yeoju-yeongneung-jeongjagak', timber, stone, glow)


if __name__ == '__main__':
    main()
