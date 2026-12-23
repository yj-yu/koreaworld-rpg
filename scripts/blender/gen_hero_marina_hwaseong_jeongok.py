"""Clubhouse of the Jeongok harbour marina, Hwaseong.

Metres, true orientation, level 0 is the paving in front. Two bronze coloured
metal tubes push out towards the berths from a white panelled building, with a
glazed link between them, a sail shaped roof light behind and a long wing that
slopes to the ground in the north east. The plan follows the map outline and
the satellite picture, the seaward front follows two tourism photos. The land
side, the interior lights and the storey heights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import Bay, rect, solid
from gen_hero_peace_paju_odusan import circle, edges, export, offset, railing, ring, start
from site_frame_kit import Frame, beam

WHITE, PALE, SEAM, DARK = 'dedcd5', 'e9e7e1', 'a5a49e', '2b343a'
BRONZE, RIB, ROOF, INNER, STEEL = 'a39280', '80705f', 'bcb5a8', '6d5d50', 'c3c7c7'
GLASS = ['58737b', '617e86', '4f6a73', '6b8890']
TEAL = ['5c9a96', '4f8c89', '6aa7a2']
# Frames start at the middle of the open end. s runs inland, t to the right.
EAST = Frame((-3.65, 18.95), (7.2, 3.4))
SOUTH = Frame((-22.7, 2.85), (-6.6, -9.35))
FIRST, SECOND, TOP, WALL, ARC = 2.45, 5.7, 10.5, 7.4, 12.6


def panels(bay, lo, hi, rows=1.2, cols=2.1):
    z = lo+rows
    while z < hi-.2:
        bay.panel(stone, SEAM, 0, bay.width, z, z+.04, .015)
        z += rows
    n = max(1, round(bay.width/cols))
    for k in range(1, n):
        bay.panel(stone, SEAM, bay.width*k/n, .04, lo, hi, .015)


def glazing(bay, x0, x1, lo, hi, pitch, rows, rng, lit=.2, d=.05, frame='dadcd9'):
    n = max(1, round((x1-x0)/pitch))
    bay.panel(trim, DARK, x0, x1-x0, lo, hi, d-.03)
    for k in range(n):
        a, w = x0+(x1-x0)*k/n, (x1-x0)/n
        for z0, z1 in zip(rows, rows[1:]):
            on = rng.random() < lit
            c = 'd0b98c' if on else rng.choice(GLASS)
            bay.panel(glow if on else trim, [c]*2+['a89a7c' if on else '86a0a6']*2, a+.035, w-.07, lo+(hi-lo)*z0+.03, lo+(hi-lo)*z1-.03, d)
        bay.panel(trim, frame, a-.03, .06, lo, hi, d+.03)


def tube(f, length, top, bottom, back, rng):
    """Metal tube of four walls. top and bottom give the left and right edge in t."""
    c, n = 1.0, 4
    (l1, r1), (l0, r0) = top, bottom
    def section(k, z0=FIRST, z1=TOP):
        """Outline from the lower left clockwise seen from the sea, k insets it."""
        slope_l, slope_r = (l1-l0)/(z1-z0), (r1-r0)/(z1-z0)
        p = [(l0+k, z0+k)]
        p += [(l1+k+c-(c)*cos(pi/2*i/n), z1-k-c+c*sin(pi/2*i/n)) for i in range(n+1)]
        p += [(r1-k-c+c*sin(pi/2*i/n), z1-k-c+c*cos(pi/2*i/n)) for i in range(n+1)]
        return p+[(r0-k, z0+k)]
    outer, inner = section(0), section(.42)
    m = len(outer)
    rear = length
    for i in range(m):
        j = (i+1) % m
        a, b = outer[i], outer[j]
        roof = abs(a[1]-b[1]) < .3 and a[1] > 8
        color = ROOF if roof else BRONZE
        sa, sb = (rear if p[1] > 5 else back for p in (a, b))
        f.quad(stone, color, [(0, *a), (0, *b), (sb, *b), (sa, *a)])
        f.quad(stone, 'a08d79', [(0, *a), (0, *b), (0, *inner[j]), (0, *inner[i])][::-1])
        f.quad(stone, INNER, [(0, *inner[i]), (0, *inner[j]), (2.6, *inner[j]), (2.6, *inner[i])][::-1])
    # Standing seams along the side walls.
    for a, b, side in ((outer[0], outer[1], -1), (outer[-2], outer[-1], 1)):
        lo, hi = (a, b) if a[1] < b[1] else (b, a)
        count = int(rear/.62)
        for k in range(1, count):
            s = rear*k/count
            z = lo[1] if s < back else lo[1]+(s-back)/(rear-back)*(5.0-lo[1])
            t = lo[0]+(hi[0]-lo[0])*(z-lo[1])/(hi[1]-lo[1])
            q = [(s, t+.03*side, z), (s+.07, t+.03*side, z), (s+.07, hi[0]+.03*side, hi[1]), (s, hi[0]+.03*side, hi[1])]
            f.quad(stone, RIB, q if side > 0 else q[::-1])
    return outer, inner


def side_t(top, bottom, z):
    k = (z-FIRST)/(TOP-FIRST)
    return bottom+(top-bottom)*k


def deck_front(f, l, r, z0, z1, rail):
    f.block(stone, PALE, .25, .5, l, r, z0, z1)
    f.block(stone, 'a7a39b', .5, 2.7, l, r, z1-.25, z1-.1)
    n = max(2, round((r-l)/1.5))
    for k in range(n):
        a, b = l+(r-l)*k/n, l+(r-l)*(k+1)/n
        f.block(trim, STEEL, .32, .38, a, a+.05, z1, z1+.75)
        if rail:
            f.block(trim, '3a7a6e' if k % 2 else '4a8c7e', .33, .37, a+.1, b-.05, z1+.08, z1+.6)
    f.block(trim, STEEL, .3, .4, l, r, z1+.72, z1+.79)


def column(f, s, t, t1, lo=0, r=.3):
    """Round white column that may lean sideways."""
    n = 10
    p = [(r*cos(2*pi*k/n), r*sin(2*pi*k/n)) for k in range(n)]
    for (a, b), (c, d) in zip(p, p[1:]+p[:1]):
        q = [(s+a, t+b, lo), (s+c, t+d, lo), (s+c, t1+d, FIRST), (s+a, t1+b, FIRST)]
        f.quad(stone, PALE, q[::-1])


def east_tube(rng):
    """The tube that leans to the north east, with two balconies."""
    top, bottom = (-5.6, 4.35), (-3.95, 5.95)
    tube(EAST, 19, top, bottom, 12.6, rng)
    f = EAST
    for z0, z1, lo, hi in ((FIRST+.05, FIRST+.95, FIRST+.7, 5.3), (5.35, 6.4, 6.15, 9.9)):
        l, r = side_t(top[0], bottom[0], z0)+.45, side_t(top[1], bottom[1], z0)-.45
        deck_front(f, l, r, z0, z1, True)
        wall = f.bay((2.6, l+.1), (2.6, r-.1))
        wall.panel(stone, INNER, -.6, wall.width+1.1, lo-.6, hi+.3)
        glazing(wall, wall.width*.3, wall.width-.4, lo, hi-.3, .8, (0, .35, 1), rng, .3)
    # Small windows and a service grille in the right side wall.
    for s, z0, z1, n, w in ((7.6, 6.3, 8, 4, .7), (15.6, 7.4, 8.1, 3, .7)):
        for k in range(n):
            q = [(s+k*w*1.35, side_t(top[1], bottom[1], z)+.05, z) for z in (z0, z1)]
            a, b = q
            on = k == 1 and n == 4
            f.quad(glow if on else trim, 'd0b98c' if on else GLASS[k % 4], [a, (a[0]+w, a[1], a[2]), (b[0]+w, b[1], b[2]), b])
    for t in (-3.1, 4.7):
        column(f, .95, t-.05, t-.75)
        column(f, .95, t+.2, t+.9)
    for t in (-3, 5):
        column(f, 9, t, t)
    # Glazed room set back under the tube.
    room = [f.xy(*p) for p in ((6, 5.4), (17, 5.4), (17, -3.6), (6, -3.6))]
    solid(stone, WHITE, room, -2, FIRST)
    for k, bay in enumerate(edges(room)):
        if k in (0, 3):
            glazing(bay, .2, bay.width-.2, .1, FIRST-.05, 1.2, (0, .8, 1), rng, .55)
    f.block(trim, 'c7843a', 3.4, 4.6, -.6, .6, .7, .76)
    f.block(trim, 'c7843a', 3.4, 4.6, 2, 3.2, .7, .76)


def south_tube(rng):
    """The wider tube with one tall window and solar panels on its roof."""
    top, bottom = (-6.55, 6.55), (-6.0, 6.0)
    tube(SOUTH, 20, top, bottom, 20, rng)
    f = SOUTH
    deck_front(f, -5.75, 5.75, FIRST+.05, FIRST+1.1, False)
    wall = f.bay((2.6, -6), (2.6, 6))
    wall.panel(stone, INNER, 0, wall.width, FIRST+.4, TOP-.5)
    glazing(wall, .7, wall.width-.7, FIRST+.8, 8.6, .97, (0, .27, .45, .63, .81, 1), rng, .12)
    for t in (-5.2, 4.7):
        f.block(trim, '4a3630', .7, 1.3, t, t+.75, FIRST+1.5, FIRST+2.2)
    for k in range(6):
        f.block(glow, 'f0dfb6', 1.4, 1.65, -4.6+1.8*k, -4.35+1.8*k, 10.0, 10.07)
    for t in (-5.35, 5.35):
        column(f, .9, t, t, r=.42)
    room = [f.xy(*p) for p in ((2.6, 5.4), (18, 5.4), (18, -5.4), (2.6, -5.4))]
    solid(stone, WHITE, room, -2, FIRST)
    for k, bay in enumerate(edges(room)):
        if k == 3:
            glazing(bay, .6, bay.width-.6, .45, FIRST-.08, .9, (0, .7, 1), rng, .25)
        if k in (0, 2):
            glazing(bay, 1, 7, .3, FIRST-.08, 1.2, (0, .7, 1), rng, .3)
    # Solar panels in a tilted grid.
    for i in range(7):
        for j in range(6):
            s, t = 3.8+i*2.15, -5.15+j*1.75
            q = [(s, t, TOP+.12), (s+2, t, TOP+.42), (s+2, t+1.6, TOP+.42), (s, t+1.6, TOP+.12)]
            f.quad(trim, ['24303d', '2b3947'][(i+j) % 2], q[::-1])
    for t in (-5.25, 5.4):
        f.bar(trim, 'aeb2b2', (3.7, t, TOP+.3), (18.9, t, TOP+.3), .1, .25)


def link(rng):
    """White middle part with the glazed entrance between the tubes."""
    body = [(-1.9, 7.7), (-10.5, 1.6), (-8, -10), (-1.8, -12.7), (-.6, -13.6), (2.7, -7.1), (9, 0)]
    solid(stone, WHITE, body, -2, WALL-.5)
    ring(stone, PALE, offset(body, .05), offset(body, -.35), WALL-.6, WALL)
    front = Bay((-1.9, 7.7), (-10.5, 1.6))
    glazing(front, 1.6, front.width, 2.75, 5.1, .72, (0, .28, .42, 1), rng, .15, .1)
    glazing(front, .4, front.width-.2, .1, 2.4, 1.15, (0, .82, 1), rng, .45, .1)
    front.ledge(stone, PALE, 0, front.width, 2.4, 2.75, .7)
    front.ledge(stone, PALE, 1.4, front.width-1.4, 5.1, WALL, .35)
    for x in (2.4, 6.2):
        solid(stone, PALE, circle(front.at(x, 0, 1)[:2], .3, 12), 0, 2.4)
    # Land side entrance under a white canopy.
    for a, b in (((-.6, -13.6), (2.7, -7.1)),):
        bay = Bay(a, b)
        panels(bay, 0, WALL)
        glazing(bay, 1, bay.width-.6, .1, 5.4, 1.2, (0, .42, .5, 1), rng, .35)
        bay.ledge(stone, PALE, .4, bay.width-.8, 2.75, 3.1, 2.4)
        for x in (.8, bay.width-.8):
            solid(stone, PALE, circle(bay.at(x, 0, 2.1)[:2], .14, 8), -.5, 2.75)


def sail(rng):
    """Curved roof light with a tall white blade on its south west edge."""
    f, s0, s1 = SOUTH, 19.6, 22.6
    t0, t1, z0, z1 = -6.2, 1.2, 6.8, 18
    n = 9
    curve = []
    for k in range(n+1):
        a = pi/2*k/n
        curve.append((t1-(t1-t0)*cos(a)*1.0, ARC+(z1-ARC)*sin(a)))
    for k in range(n):
        (a, za), (b, zb) = curve[k], curve[k+1]
        # Seaward and landward glass in horizontal rows.
        for s, turn in ((s0, 1), (s1, -1)):
            z = z0
            while z < za-.05:
                h = min(z+1.6, za)
                on = rng.random() < .12
                q = [(s, a, z), (s, b, z), (s, b, h), (s, a, h)]
                f.quad(glow if on else trim, 'a9b89c' if on else rng.choice(TEAL), q[::-turn])
                z += 1.6
            f.quad(trim, TEAL[k % 3], [(s, a, za), (s, b, za), (s, b, zb)][::-turn])
            f.quad(trim, PALE, [(s-.03*turn, b-.05, z0), (s-.03*turn, b+.05, z0), (s-.03*turn, b+.05, zb), (s-.03*turn, b-.05, zb)][::-turn])
        q = [(s0, a, za), (s0, b, zb), (s1, b, zb), (s1, a, za)]
        f.quad(trim, TEAL[(k+1) % 3], q)
        for s in (s0, s1):
            beam(stone, PALE, f.at(s, a, za+.2), f.at(s, b, zb+.2), .34, .4, ends=False)
    q = [(s0, t0, z0), (s1, t0, z0), (s1, t0, ARC), (s0, t0, ARC)]
    f.quad(trim, TEAL[0], q)
    f.quad(trim, TEAL[0], q[::-1])
    for z in range(1, 7):
        zz = z0+1.6*z
        f.block(stone, PALE, s0-.05, s0, max(t0, t1-(t1-t0)*(1-((zz-ARC)/(z1-ARC))**2)**.5 if zz > ARC else t0), t1, zz-.05, zz+.05)
    f.block(stone, WHITE, s0-.5, s1+.5, t1, t1+1.6, -1, z1+.3)
    for z in range(8, 18, 2):
        f.block(stone, SEAM, s0-.515, s1+.515, t1-.005, t1+1.615, z, z+.045)
    trim.box('b4b9ba', *f.xy(s0, t1+.8), .07, .07, z1+.3, z1+1.5)


def garden_wing(rng):
    """Two storeys with window bands, and a garden behind its parapet."""
    plan = [(-21.7, -6.1), (-32.9, -14), (-13.9, -28.6), (-1.8, -12.7), (-8, -8)]
    solid(stone, WHITE, plan, -2, WALL-.2)
    crown = plan[:4]
    for a, b, za, zb in ((plan[0], plan[1], 7.6, 8.5), (plan[1], plan[2], 8.5, 8.1), (plan[2], plan[3], 8.1, 7.6)):
        beam(stone, PALE, (*a, za), (*b, zb), .4, za-WALL+1)
        panels(Bay(a, b), 0, WALL)
    stone.face('7f8455', [(*p, WALL-.15) for p in offset(plan, -.4)])
    c = (-14.6, -15.2)
    for r, h, color in ((4.4, .25, 'a59a7c'), (3.4, .27, '7b8650'), (2.6, .45, 'cfc9ba'), (1.8, .5, '7f8a56')):
        solid(stone, color, circle(c, r, 20), WALL-.2, WALL-.15+h)
    front = Bay(plan[0], plan[1])
    w = front.width
    glazing(front, .3, w*.26, 3.5, 5.9, .75, (0, .3, 1), rng, .35)
    glazing(front, w*.26, w*.78, 4.3, 5.9, .75, (0, .25, 1), rng, .12)
    q = [front.at(w*.26, 3.5, .05), front.at(w*.4, 4.3, .05), front.at(w*.26, 4.3, .05)]
    trim.face(GLASS[1], q)
    glazing(front, w*.16, w*.75, .6, 2.7, .85, (0, .3, 1), rng, .15)
    glazing(front, .25, 1.35, .05, 2.4, 1.1, (0, .85, 1), rng, 1)
    side = Bay(plan[1], plan[2])
    for x, z0, z1, ww in ((3, .9, 2.6, 5), (3, 4.3, 5.9, 5), (11.5, 4.3, 5.9, 8), (12, .9, 2.6, 6)):
        glazing(side, x, x+ww, z0, z1, 1, (0, .3, 1), rng, .2)
    back = Bay(plan[2], plan[3])
    glazing(back, 3, 16, 4.2, 5.9, 1.05, (0, .3, 1), rng, .2)
    glazing(back, 5, 13, .8, 2.7, 1.05, (0, .3, 1), rng, .2)


def ramp_wing(rng):
    """Long wing between two white walls that slope down to the ground."""
    nw, se = Bay((28.3, 28.5), (4.6, 12)), Bay((2.2, -6.6), (32.6, 22.2))
    end = Bay((32.6, 22.2), (28.3, 28.5))
    hi, lo = 8.1, .7
    n = 8
    for bay, rise in ((nw, True), (se, False)):
        def h(x):
            k = x/bay.width
            return lo+(hi-lo)*(k if rise else 1-k)
        q = [bay.at(0, -2), bay.at(bay.width, -2), bay.at(bay.width, h(bay.width)), bay.at(0, h(0))]
        stone.face(WHITE, q)
        q = [bay.at(0, -2, -.5), bay.at(bay.width, -2, -.5), bay.at(bay.width, h(bay.width), -.5), bay.at(0, h(0), -.5)]
        stone.face(WHITE, q[::-1])
        beam(stone, PALE, bay.at(0, h(0)+.12, -.25), bay.at(bay.width, h(bay.width)+.12, -.25), .62, .3)
        z = 1.2
        while z < hi-.6:
            x = bay.width*(z-lo)/(hi-lo)
            a, b = (x, bay.width) if rise else (0, bay.width-x)
            bay.panel(stone, SEAM, a, b-a, z, z+.04, .015)
            z += 1.2
        for k in range(9):
            x = bay.width*(k+.8)/10
            head = min(h(x)-1, h(x)*rng.uniform(.5, .85), 5.6)
            if head > 1.4:
                ww = rng.choice([.45, .75, 1])
                on = rng.random() < .25
                bay.panel(glow if on else trim, 'a9c0a4' if on else rng.choice(TEAL), x, ww, .5, head, .03)
    end.panel(stone, WHITE, 0, end.width, -2, lo)
    # Sloping roof between the walls: louvres over planting.
    a, b = nw.at(nw.width, 0, -.5)[:2], nw.at(0, 0, -.5)[:2]
    c, d = se.at(0, 0, -.5)[:2], se.at(se.width, 0, -.5)[:2]
    m = 26
    mix = lambda p, q, k: (p[0]+(q[0]-p[0])*k, p[1]+(q[1]-p[1])*k)
    for k in range(m):
        k0, k1 = k/m, (k+1)/m
        z0, z1 = hi-.6-(hi-lo)*k0, hi-.6-(hi-lo)*k1
        p, q, r, s = mix(a, b, k0), mix(a, b, k1), mix(c, d, k1), mix(c, d, k0)
        color = '9aa28e' if k < 3 or k % 6 == 0 else ['4d5f5a', '7b8a80'][k % 2]
        stone.face(color, [(*p, z0), (*s, z0), (*r, z1), (*q, z1)])


def site():
    """Raised paving in front, a ramp rail and seats."""
    front = [(-20.6, 9.3), (-10.8, 1.6), (-2.2, 7.7), (-7.6, 16.4), (-12.6, 18.4)]
    solid(stone, 'a59f95', front, -1, .06)
    for k in range(5):
        x, y = SOUTH.xy(-2.2, -7.5+2.2*k)
        stone.box('b39f86', x, y, .9, .5, -.5, .42)
    for k in range(2):
        f = Frame((-26.2-3.2*k, -7.6-2.3*k), (-27.8-3.2*k, -8.75-2.3*k))
        f.block(trim, '5b5048', 0, 1.9, .5, 1.3, .68, .76)
        f.block(trim, '5b5048', 0, 1.9, -.1, .25, .4, .46)
        f.block(trim, '5b5048', 0, 1.9, 1.55, 1.9, .4, .46)
        f.block(trim, '474340', .8, 1.1, 0, 1.8, -.5, .68)
    court = [(-.2, -14.6), (4.6, -17), (9.4, -8.6), (3.4, -6.2)]
    solid(stone, 'b3aca0', court, -1, .08)


if __name__ == '__main__':
    start()
    mats = stone, trim, glow = kit.finishes('Panels and metal')
    rng = Random(113)
    east_tube(rng)
    south_tube(rng)
    link(rng)
    sail(rng)
    garden_wing(rng)
    ramp_wing(rng)
    site()
    export('marina-hwaseong-jeongok', mats)
