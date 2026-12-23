"""Shared parts for the Joseon royal tombs of Gyeonggi: hall, stele house, gate,
walled burial court on its grass bank, mound, railing, screen wall and stones.

Metres. Blender -Y looks down the approach, +Y toward the mound, +X is the right
hand of a visitor facing the mound. Heights are relative to the ground at the
hall centre. Every tomb passes its own ground table, plan and set of stones.
COLL and PLAT collect footprints and walkable planes for the placement file.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, rect, solid
from gen_hero_tomb_namyangju_hongyureung import (
    GRANITE, GRANITE_DARK, GREEN, OCHRE, PAVING, PLASTER, RED, TILE, TILE_LIT, Kit, at, bar,
    blob, door, finish, post, red_gate, roof, shade, start, terrace, tube)

GRASS, TURF, BRICK, STONE = '66753f', '6f7f47', '8d7a69', 'b9b3a6'
BANK = 1.7          # run of the grass bank for one metre of fall
COLL, PLAT = [], []


def rail(mat, color, p, q, z0, z1, w):
    """Beam between posts, open at both ends."""
    d = hypot(q[0]-p[0], q[1]-p[1])
    nx, ny = -(q[1]-p[1])/d*w/2, (q[0]-p[0])/d*w/2
    a, b, c, e = [(r[0]+k*nx, r[1]+k*ny) for r, k in ((p, -1), (q, -1), (q, 1), (p, 1))]
    mat.face(color, [(*r, z1) for r in (a, b, c, e)])
    mat.face(color, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)])
    mat.face(color, [(*c, z0), (*e, z0), (*e, z1), (*c, z1)])


def solid_at(x0, x1, y0, y1, h, low=None):
    COLL.append(([[x0, -y1], [x1, -y1], [x1, -y0], [x0, -y0]], h, low))


def walk(pts, z, dy=0, y0=0, dx=0, x0=0):
    """Plane z + dy*(y-y0) + dx*(x-x0) over a polygon in plan."""
    PLAT.append(([(x, -y) for x, y in pts], z, dy, y0, dx, x0))


class Ground:
    """Terrain heights on a 10 m grid: rows run along Y, columns along X."""
    def __init__(self, x0, y0, rows):
        self.x0, self.y0, self.rows = x0, y0, rows

    def __call__(self, x, y):
        r = self.rows
        u = min(max((x-self.x0)/10, 0), len(r[0])-1.001)
        v = min(max((y-self.y0)/10, 0), len(r)-1.001)
        i, j, u, v = int(u), int(v), u % 1, v % 1
        return ((r[j][i]*(1-u)+r[j][i+1]*u)*(1-v) + (r[j+1][i]*(1-u)+r[j+1][i+1]*u)*v)


def beams(wood, top, x0, y0, x1, y1):
    cx, cy = (x0+x1)/2, (y0+y1)/2
    along = abs(x1-x0) > abs(y1-y0)
    for color, d, lo, hi in ((RED, .22, -.68, -.4), (GREEN, .28, -.36, 0), (OCHRE, .36, 0, .16)):
        w, k = (abs(x1-x0)+.4, d) if along else (d, abs(y1-y0)+.4)
        wood.box(color, cx, cy, w, k, top+lo, top+hi)


def fire_wall(wood, stone, p, q, z, top, plaster, courses=4):
    """Stone courses below, plaster in a timber frame above."""
    bay = Bay(p, q)
    n = max(2, round(bay.width/1.05))
    for r in range(courses):
        for c in range(n):
            bay.panel(stone, shade('a08c78', .1), bay.width*c/n, bay.width/n-.015,
                      z+.34*r, z+.34*(r+1)-.015, .08)
    h = z+.34*courses
    bay.panel(stone, '77695b', 0, bay.width, z, h, .06)
    bay.panel(stone, plaster, 0, bay.width, h, top-.68, .02)
    bay.panel(wood, RED, 0, bay.width, h, h+.13, .09)
    bay.panel(wood, RED, bay.width/2-.07, .14, h+.13, top-.68, .07)


def stair(stone, ground, x, y, turn, w, deck):
    """Flight away from a deck edge at x, y; turn 0 descends to -Y."""
    dx, dy = sin(turn), -cos(turn)
    low = deck
    for _ in range(4):
        run = 2*(deck-low)
        low = ground(x+dx*run, y+dy*run)
    low = min(low, deck-.35)
    n = max(2, round((deck-low)/.18))
    run, fall = .34*n, deck-low
    at(x, y, 0, turn)
    for i in range(n):
        a, z = -run*i/n, deck-fall*(i+1)/(n+1)
        lo = z-fall/(n+1)
        c = shade(GRANITE)
        stone.face(c, [(-w/2, a-.34, z), (w/2, a-.34, z), (w/2, a, z), (-w/2, a, z)])
        stone.face(shade(GRANITE_DARK), [(-w/2, a-.34, lo-.02), (w/2, a-.34, lo-.02), (w/2, a-.34, z), (-w/2, a-.34, z)])
    for s in (-1, 1):
        # Solid cheek with a sloping top.
        u, v = s*(w/2+.26), s*w/2
        side = [(-run-.1, low-1), (0, low-1), (0, deck+.06), (-run-.1, low+.16)]
        for k, f in ((u, s), (v, -s)):
            q = [(k, b, z) for b, z in side]
            stone.face(GRANITE_DARK, q if f > 0 else q[::-1])
        a, b = min(u, v), max(u, v)
        stone.face(GRANITE, [(a, -run-.1, low+.16), (b, -run-.1, low+.16), (b, 0, deck+.06), (a, 0, deck+.06)])
        stone.face(GRANITE_DARK, [(a, -run-.1, low-1), (b, -run-.1, low-1), (b, -run-.1, low+.16), (a, -run-.1, low+.16)])
    at()
    ax, ay = cos(turn)*w/2, sin(turn)*w/2
    walk([(x-ax, y-ay), (x+ax, y+ay), (x+ax+dx*run, y+ay+dy*run), (x-ax+dx*run, y-ay+dy*run)],
         deck, -fall/run*dy, y, -fall/run*dx, x)


def hall(wood, stone, paper, ground, bays, depth, porch, porch_bays, deck=1.3, wall_h=3.1,
         rise=2.6, plaster='c9b79b', east=(.3, .8), west=(.55,), leaves=4, lift=.35, front=False, rib=.62,
         porch_gable=0, porch_posts=(), eaves=(2.5, 3.2)):
    """T-shaped ritual hall. bays are the three front bay widths, depth two equal
    bays, porch the width and depth of the open front wing. porch_gable gives that
    wing a hip and gable end, porch_posts are extra front posts across it."""
    W = sum(bays)
    xs = [-W/2, -W/2+bays[0], W/2-bays[2], W/2]
    ys = [-depth/2, 0, depth/2]
    pw, pd = porch
    top, y1 = deck+wall_h, -depth/2-pd
    base = min(ground(x, y) for x in (-W/2-1.5, W/2+1.5) for y in (y1-1.5, depth/2+1.5))-.9
    tw, td, qw = W+2.2, depth+2.2, pw+2.1
    terrace(stone, 0, 0, tw, td, base, deck, 1.9)
    qy0, qy1 = y1-.95, -td/2
    terrace(stone, 0, (qy0+qy1)/2, qw, qy1-qy0, base, deck, 1.9)
    walk(rect(0, 0, tw, td), deck)
    walk(rect(0, (qy0+qy1)/2, qw, qy1-qy0+.1), deck)
    for side, spots in ((1, east), (-1, west)):
        for i, t in enumerate(spots):
            stair(stone, ground, side*qw/2, qy0+(qy1-qy0)*t, side*pi/2, 1.35-.15*i, deck)
    if front:
        stair(stone, ground, 0, qy0, 0, 1.6, deck)
    for x in xs:
        for y in ys:
            if abs(x) > W/2-.1 or y:
                post(wood, stone, x, y, deck, top, .19, sides=6)
    py = [y1+pd*i/porch_bays for i in range(porch_bays)]
    for x in (-pw/2, pw/2):
        for y in py:
            post(wood, stone, x, y, deck, top, .19, sides=8)
            solid_at(x-.25, x+.25, y-.25, y+.25, top)
            wood.box(OCHRE, x, y, .9, .28, top, top+.15)
            wood.box(OCHRE, x, y, .28, .9, top, top+.15)
        beams(wood, top, x, y1, x, ys[0])
    beams(wood, top, -pw/2, y1, pw/2, y1)
    for x in porch_posts:
        post(wood, stone, x, y1, deck, top, .19, sides=8)
        solid_at(x-.25, x+.25, y1-.25, y1+.25, top)
    for y in (ys[0], ys[-1]):
        beams(wood, top, xs[0], y, xs[-1], y)
    for x in (xs[0], xs[-1]):
        beams(wood, top, x, ys[0], x, ys[-1])
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        door(wood, paper, (a+.2, ys[0]), (b-.2, ys[0]), deck+.12, top-.68, leaves if i == 1 else max(2, leaves-1))
    sides = [((xs[-1], a), (xs[-1], b)) for a, b in zip(ys, ys[1:])]
    sides += [((b, ys[-1]), (a, ys[-1])) for a, b in zip(xs, xs[1:])]
    sides += [((xs[0], b), (xs[0], a)) for a, b in zip(ys, ys[1:])]
    for p, q in sides:
        fire_wall(wood, stone, p, q, deck, top, plaster)
    solid_at(-W/2-.1, W/2+.1, -depth/2-.1, depth/2+.1, top+1.5)
    wood.box('5d4a38', 0, (y1+ys[0])/2-.2, pw-.1, pd+.4, top+.1, top+.16)
    n = round(pd/1.1)
    for i in range(n):
        wood.box(GREEN, 0, y1+pd*(i+.5)/n, pw-.1, .14, top-.02, top+.1)
    wood.box('5d4a38', 0, 0, W-.2, depth-.2, top+.1, top+.16)
    peak = roof(wood, W+eaves[0], depth+eaves[1], top+.16, rise, 0, lift, rib, .3, rows=3, split=3)
    # The porch ridge dies into the front slope of the hall roof.
    # A hipped end runs on under the hall roof, so that only the front hip shows.
    a, b = y1-1.15, -depth*.03+(porch_gable and porch_gable-.6)
    at(0, (a+b)/2, 0, pi/2)
    roof(wood, b-a, pw+2.7, top+.1, rise*.8, porch_gable, lift*.85, rib, .22, rows=3)
    at()
    # Tiled gutters where the two roofs meet.
    def climb(s):
        return .72*s+.28*s*s*(1.6-.6*s)
    half, side, line = (depth+eaves[1])/2, pw/2+1.35, []
    for i in range(6):
        s = .02+.15*i
        z = top+.16+rise*climb(s)
        u = next((k/200 for k in range(201) if top+.1+rise*.8*climb(k/200) >= z), 1)
        line.append((side*(1-u), half*(s-1), z+.07))
        if u == 1:
            break
    for f in (-1, 1):
        for (x, y, z), (x1, y1, z1) in zip(line, line[1:]):
            for dx, dy in ((.3, 0), (0, -.3)):
                q = [(f*x, y, z), (f*(x+dx), y+dy, z), (f*(x1+dx), y1+dy, z1), (f*x1, y1, z1)]
                wood.face(TILE, q if (f > 0) == (dx > 0) else q[::-1])
    return peak


def stele_house(wood, stone, ground, x, y, w=3.0, d=3.0, turn=0, steles=1, plaster='c4b194', deck=.45,
                rise=1.35, hip=0):
    """Small gabled house, slatted in front, over one or two inscribed slabs left plain.
    With hip the ridge runs front to back and both ends are hip and gable."""
    z = max(ground(x+a, y+b) for a in (-w/2, 0, w/2) for b in (-d/2, 0, d/2))
    low = min(ground(x+a, y+b) for a in (-w, w) for b in (-d, d))
    at(x, y, z, turn)
    terrace(stone, 0, 0, w+1.2, d+1.2, low-z-.8, deck, course=1.1)
    top = deck+2.5
    for a in (-1, 1):
        for b in (-1, 1):
            post(wood, stone, a*w/2, b*d/2, deck, top, .15, sides=6)
    for p, q in (((w/2, -d/2), (w/2, d/2)), ((w/2, d/2), (-w/2, d/2)), ((-w/2, d/2), (-w/2, -d/2))):
        fire_wall(wood, stone, p, q, deck, top+.25, plaster, 3)
    wood.box(RED, 0, -d/2, w, .16, deck+.05, deck+.6)
    n = round(w/.2)
    for i in range(1, n):
        wood.box(RED, -w/2+w*i/n, -d/2, .06, .08, deck+.6, top-.35)
    for i in range(1, steles):
        post(wood, stone, -w/2+w*i/steles, -d/2, deck, top, .14, sides=6)
    beams(wood, top, -w/2, -d/2, w/2, -d/2)
    beams(wood, top, -w/2, d/2, w/2, d/2)
    for i in range(steles):
        sx = -w/2+w*(i+.5)/steles
        stone.box(GRANITE, sx, .1, 1.3, .8, deck, deck+.4)
        stone.box('5f5d59', sx, .1, .75, .3, deck+.4, deck+1.85)
        stone.box(GRANITE, sx, .1, 1.05, .6, deck+1.85, deck+2.1)
    if hip:
        at(x, y, z, turn+pi/2)
        roof(wood, d+2.6, w+2.6, top+.12, rise, hip, .4, .52, .2, rows=3, rafters=False)
    else:
        roof(wood, w+1.5, d+1.8, top+.12, rise, 0, .22, .52, .2, rows=2, rafters=False)
    at()
    c, s = abs(cos(turn)), abs(sin(turn))
    hw, hd = (w*c+d*s)/2+.1, (w*s+d*c)/2+.1
    solid_at(x-hw, x+hw, y-hd, y+hd, z+top+.8)
    walk([(x+a*c-b*s, y+a*s+b*c) for a, b in rect(0, 0, w+1.2, d+1.2)], z+deck)


def keepers_house(wood, stone, paper, ground, x, y, w=7.2, d=2.9, turn=0):
    """Subokbang, the guard's room of three bays."""
    z = max(ground(x, y), ground(x, y-w/2), ground(x, y+w/2))
    at(x, y, z, turn)
    terrace(stone, 0, 0, w+1, d+1, -1.8, .4, course=1.3)
    top = 2.75
    xs = [-w/2, -w/6, w/6, w/2]
    for a in xs:
        for b in (-d/2, d/2):
            post(wood, stone, a, b, .4, top, .13, sides=6)
    for i, (a, b) in enumerate(zip(xs, xs[1:])):
        if i == 1:
            door(wood, paper, (a+.15, -d/2), (b-.15, -d/2), .5, top-.25, 2, RED, 3)
        else:
            Bay((a, -d/2), (b, -d/2)).panel(stone, PLASTER, 0, w/3, .4, top)
            Bay((a, -d/2), (b, -d/2)).panel(wood, '6b4a35', .5, w/3-1, 1.2, 1.9, .06)
        fire_wall(wood, stone, (b, d/2), (a, d/2), .4, top+.5, PLASTER, 2)
    fire_wall(wood, stone, (w/2, -d/2), (w/2, d/2), .4, top+.5, PLASTER, 2)
    fire_wall(wood, stone, (-w/2, d/2), (-w/2, -d/2), .4, top+.5, PLASTER, 2)
    for b in (-d/2, d/2):
        wood.box('6b4a35', 0, b, w+.3, .2, top-.05, top+.15)
    roof(wood, w+1.4, d+1.8, top+.15, 1.2, 0, .2, .56, .18, rows=2, rafters=False)
    at()
    hw, hd = (d/2, w/2) if abs(sin(turn)) > .7 else (w/2, d/2)
    solid_at(x-hw-.1, x+hw+.1, y-hd-.1, y+hd+.1, z+4)


def approach(wood, stone, ground, gate, front, east_x, gate_h=7.2, bridge=None, span=3.8, gate_x=0):
    """Red gate at y = gate, raised spirit lane and lower royal lane up to y = front,
    then a branch to the stair on the right side of the porch."""
    lanes = ((-.75, 1.9, .24, PAVING), (.95, 1.3, .12, GRANITE_DARK))
    y, fresh = gate+1.2, True
    while y < front-.2:
        end = min(front, y+3.6)
        if bridge and y < bridge-2.65:
            end = min(end, bridge-2.6)
        elif bridge and y < bridge+2.6:
            y, fresh = bridge+2.62, True
            continue
        if end > y+.05:
            for x, w, up, c in lanes:
                a, b = x-w/2, x+w/2
                top = [(a, y, ground(a, y)+up), (b, y, ground(b, y)+up),
                       (b, end-.03, ground(b, end)+up), (a, end-.03, ground(a, end)+up)]
                stone.face(shade(c, .09), top)
                for i, j in ((0, 3), (2, 1), (1, 0))[:3 if fresh else 2]:
                    p, q = top[j], top[i]
                    stone.face(GRANITE_DARK, [(*p[:2], p[2]-.6), (*q[:2], q[2]-.6), q, p])
            fresh = False
        y = end
    walk([(-1.7, gate+1.2), (1.6, gate+1.2), (1.6, front), (-1.7, front)], None)
    # Branch: along the porch to the first stair.
    if east_x:
        ex, ey = east_x
        for (x0, y0, x1, y1) in ((1.6, front-1.5, ex+.9, front), (ex-.9, front, ex+.9, ey)):
            top = [(px, py, ground(px, py)+.12) for px, py in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
            stone.face(shade(PAVING, .05), top)
            for p, q in zip(top, top[1:]+top[:1]):
                stone.face(GRANITE_DARK, [(*p[:2], p[2]-.6), (*q[:2], q[2]-.6), q, p])
    # The square where the king bowed, right of the gate.
    x, y = span/2+2.6, gate+2.4
    stone.box(GRANITE, x, y, 1.9, 1.9, ground(x, y)-.8, ground(x, y)+.28)
    if bridge:
        z = max(ground(0, bridge-2), ground(0, bridge+2))
        for i in range(8):
            a, b = -2.6+.65*i, -1.95+.65*i
            h = [z+.2+.3*(1-(t/2.6)**2) for t in (a, b)]
            stone.face(shade(PAVING, .08), [(-2, bridge+a, h[0]), (2, bridge+a, h[0]),
                                            (2, bridge+b-.03, h[1]), (-2, bridge+b-.03, h[1])])
            for s in (-1, 1):
                q = [(s*2, bridge+a, z-1.6), (s*2, bridge+b, z-1.6), (s*2, bridge+b, h[1]), (s*2, bridge+a, h[0])]
                stone.face(shade(GRANITE_DARK), q if s > 0 else q[::-1])
        for s in (-1, 1):
            stone.box(GRANITE, s*2.1, bridge, .3, 5.2, z-.6, z+.62)
        for e in (-2.6, 2.6):
            stone.box(GRANITE, 0, bridge+e, 4.4, .4, z-1.6, z+.2)
        walk([(-2, bridge-2.6), (2, bridge-2.6), (2, bridge+2.6), (-2, bridge+2.6)], z+.4)
    at(gate_x, gate, ground(gate_x, gate))
    red_gate(wood, stone, span, gate_h)
    at()
    for s in (-1, 1):
        solid_at(gate_x+s*span/2-.42, gate_x+s*span/2+.42, gate-.42, gate+.42, ground(0, gate)+gate_h-.6)


class Court:
    """Walled burial court: a grassed platform in one to three levels whose surface
    follows y, cut off by an even grass bank at the front and the sides."""
    def __init__(self, ground, x, y, r, back=None, edges=(), front=12.0, half=None, slope=.07, step=.42,
                 clear=.12, fit=None):
        self.g, self.x, self.y, self.r = ground, x, y, r
        self.half, self.back = half or r+4.9, back or r+4.4
        self.front, self.edges, self.slope, self.step = -(r+front), [-(r+e) for e in edges], slope, step
        self.z = 0
        spots = [(a, b) for a in (-1, -.5, 0, .5, 1) for b in range(int(self.front), int(self.back)+1)]
        need = [ground(x+a*self.half, y+b)+clear-self.surf(b) for a, b in spots]
        self.z = max(need) if fit is None else fit
        print('court level', round(self.z, 2), 'front edge above ground',
              round(self.surf(self.front)-ground(x, y+self.front), 2))

    def surf(self, b):
        """Level at b metres behind the mound centre."""
        return self.z+self.slope*min(b, 0)-self.step*sum(b < e for e in self.edges)

    def build(self, stone, bank=True):
        x, y, H = self.x, self.y, self.half
        cuts = [self.front, *sorted(self.edges), 0, self.back]
        f, levels = self.front, [(c+e, self.surf(c+e)) for c in cuts for e in (-1e-4, 1e-4)]
        # One height of bank all round keeps neighbouring parts joined.
        self.drop = self.fall([(x+s*H, y+c, z, s, 0) for s in (-1, 1) for c, z in levels] +
                              [(x+t*H, y+f, self.surf(f), 0, -1) for t in (-1, -.5, 0, .5, 1)])
        for a, b in zip(cuts, cuts[1:]):
            za, zb = self.surf(a+1e-4), self.surf(b-1e-4)
            rows, cols = max(1, round((b-a)/7)), 3
            for i in range(rows):
                for j in range(cols):
                    p = [(x-H+2*H*(j+u)/cols, y+a+(b-a)*(i+v)/rows, za+(zb-za)*(i+v)/rows)
                         for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))]
                    stone.face(shade(TURF, .02), p)
            walk([(x-H, y+a), (x+H, y+a), (x+H, y+b), (x-H, y+b)], za, (zb-za)/(b-a), y+a)
            if b in self.edges:
                n = round(2*H/1.9)
                for i in range(n):
                    stone.box(shade(GRANITE, .08), x-H+2*H*(i+.5)/n, y+b+.16, 2*H/n-.02, .34,
                              zb-.3, self.surf(b+1e-4)+.03)
            if bank:
                self.sides(stone, a, b, za, zb)
        # Skirt behind the wall and the front bank.
        zb = self.z
        stone.face(GRASS, [(x+H, y+self.back, zb-4), (x-H, y+self.back, zb-4), (x-H, y+self.back, zb), (x+H, y+self.back, zb)])
        if bank:
            z, drop = self.surf(f), self.drop
            run = drop*BANK
            for i in range(4):
                for j in range(6):
                    p = []
                    for u, v in ((0, 1), (1, 1), (1, 0), (0, 0)):
                        t = (i+v)/4
                        p.append((x+(H+run*t)*(2*(j+u)/6-1), y+f-run*t, z-drop*t))
                    stone.face(shade(GRASS, .02), p)
            walk([(x-H-run, y+f-run), (x+H+run, y+f-run), (x+H, y+f), (x-H, y+f)], z, 1/BANK, y+f)

    def fall(self, edge):
        """Height of bank needed until it runs into the terrain everywhere along an edge."""
        drop = 1.2
        while drop < 15 and any(z-drop > self.g(x+u*drop*BANK, y+v*drop*BANK)-.4 for x, y, z, u, v in edge):
            drop += .4
        return drop

    def sides(self, stone, a, b, za, zb):
        x, y, H = self.x, self.y, self.half
        for s in (-1, 1):
            drop = self.drop
            run = drop*BANK
            extra = run if a == self.front else 0   # mitre with the front bank
            for i in range(3):
                t0, t1 = i/3, (i+1)/3
                p = [(x+s*(H+run*t0), y+a-extra*t0, za-drop*t0), (x+s*(H+run*t1), y+a-extra*t1, za-drop*t1),
                     (x+s*(H+run*t1), y+b, zb-drop*t1), (x+s*(H+run*t0), y+b, zb-drop*t0)]
                stone.face(shade(GRASS, .02), p if s > 0 else p[::-1])
            if b in self.edges:
                # Riser where the next level starts higher.
                up = self.surf(b+1e-4)-zb
                p = [(x+s*H, y+b, zb), (x+s*(H+run), y+b, zb-drop), (x+s*(H+run), y+b, zb-drop+up), (x+s*H, y+b, zb+up)]
                stone.face(GRASS, p if s > 0 else p[::-1])
            walk([(x+s*H, y+a), (x+s*(H+run), y+a-extra), (x+s*(H+run), y+b), (x+s*H, y+b)],
                 za, (zb-za)/(b-a), y+a, -s/BANK, x+s*H)

    def put(self, a, b, turn=0):
        at(self.x+a, self.y+b, self.surf(b), turn)

    def block(self, a, b, w, d, h):
        solid_at(self.x+a-w/2, self.x+a+w/2, self.y+b-d/2, self.y+b+d/2, self.surf(b)+h)

    def wall(self, stone, wood, gap=3.7, reach=None, h=1.75):
        """Gokjang, the tile capped wall on three sides."""
        r = self.r+gap
        end = -(reach if reach is not None else self.r*.75)
        self.put(0, 0)
        for (ax, ay), (bx, by) in (((-r, end), (-r, r)), ((-r, r), (r, r)), ((r, r), (r, end))):
            L = hypot(bx-ax, by-ay)
            ux, uy, k = (bx-ax)/L, (by-ay)/L, .27
            n = max(3, round(L/2.2))
            for f in (-1, 1):
                ox, oy = -uy*k*f, ux*k*f
                for i in range(n):
                    p = [(ax+ux*L*t/n+ox, ay+uy*L*t/n+oy) for t in (i, i+1)]
                    if f > 0:
                        p.reverse()
                    for lo, hi, c in ((-.6, .55, 'a19a8d'), (.55, 1.05, BRICK), (1.05, h, '9b8a78')):
                        stone.face(shade(c, .07), [(*p[0], lo), (*p[1], lo), (*p[1], hi), (*p[0], hi)])
                e = [(ax-ux*.3-uy*.62*f, ay-uy*.3+ux*.62*f), (bx+ux*.3-uy*.62*f, by+uy*.3+ux*.62*f)]
                m = [(ax-ux*.3, ay-uy*.3), (bx+ux*.3, by+uy*.3)]
                q = [(*e[0], h-.04), (*e[1], h-.04), (*m[1], h+.36), (*m[0], h+.36)]
                wood.face(TILE, q if f < 0 else q[::-1])
                under = [(*e[0], h-.05), (*e[1], h-.05), (*m[1], h), (*m[0], h)]
                stone.face('80715f', under[::-1] if f < 0 else under)
            bar(wood, TILE_LIT, [(ax-ux*.3, ay-uy*.3, h+.3), (bx+ux*.3, by+uy*.3, h+.3)], .24, .16)
            for (px, py), s in (((ax, ay), -1), ((bx, by), 1)):
                q = [(px+s*ux*.02+uy*k, py+s*uy*.02-ux*k), (px+s*ux*.02-uy*k, py+s*uy*.02+ux*k)]
                if s < 0:
                    q.reverse()
                stone.face(BRICK, [(*q[0], -.6), (*q[1], -.6), (*q[1], h), (*q[0], h)])
                mid = ((q[0][0]+q[1][0])/2, (q[0][1]+q[1][1])/2)
                stone.face('9b8a78', [(*q[0], h), (*q[1], h), (*mid, h+.32)])
            self.block((ax+bx)/2, (ay+by)/2, abs(bx-ax)+.54, abs(by-ay)+.54, h+.3)
        at()

    def mound(self, stone, h, sides=20, base=0, r=None):
        """Turf dome, steep at the foot and flat on top."""
        self.put(0, 0)
        r = r or self.r
        rings = [(1, -.4), (1, 0), (.985, .16), (.93, .4), (.8, .66), (.58, .86), (.3, .97), (0, 1)]
        for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
            for i in range(sides):
                a, b = 2*pi*i/sides, 2*pi*(i+1)/sides
                pts = [(r*r0*cos(a), r*r0*sin(a), base+z0*h), (r*r0*cos(b), r*r0*sin(b), base+z0*h),
                       (r*r1*cos(b), r*r1*sin(b), base+z1*h), (r*r1*cos(a), r*r1*sin(a), base+z1*h)]
                stone.face(shade(TURF, .025), pts if r1 else pts[:3])
        at()
        k = self.r*.92
        COLL.append(([[self.x+k*cos(pi*i/4+pi/8), -(self.y+k*sin(pi*i/4+pi/8))] for i in range(8)],
                     self.surf(0)+base+h*.9, None))

    def screen(self, stone, r, h=1.45):
        """Byeongpungseok: twelve framed slabs under a sloping cornice, corner beams
        and a plain round boss where the originals carry carved flowers."""
        self.put(0, 0)
        ring = lambda k: [(k*cos(pi*(2*i+1)/12+pi/2), k*sin(pi*(2*i+1)/12+pi/2)) for i in range(12)]
        for i in range(12):
            j = (i+1) % 12
            for r0, r1, lo, hi, c in ((r+.35, r+.3, -.5, .22, GRANITE), (r, r-.03, .22, h, STONE),
                                      (r+.2, r-.12, h, h+.34, GRANITE)):
                a, b = ring(r0), ring(r1)
                stone.face(shade(c, .06), [(*a[i], lo), (*a[j], lo), (*b[j], hi), (*b[i], hi)])
            a, b = ring(r+.3), ring(r-.05)
            stone.face(GRANITE, [(*a[i], .22), (*a[j], .22), (*b[j], .22), (*b[i], .22)])
            a, b = ring(r+.2), ring(r-.04)
            stone.face(GRANITE_DARK, [(*b[i], h), (*b[j], h), (*a[j], h), (*a[i], h)])
            a = ring(r)
            bay = Bay(a[i], a[j])
            bay.panel(stone, GRANITE_DARK, .42, bay.width-.84, .42, h-.16, .03)
            bay.panel(stone, STONE, .5, bay.width-1.0, .5, h-.24, .05)
            m = bay.width/2
            bay.panel(stone, GRANITE, m-.24, .48, .6, h-.34, .1)
            for t in (0, bay.width-.2):
                bay.panel(stone, GRANITE, t, .2, .22, h, .08)
        for i in range(12):
            t = pi*(2*i+1)/12+pi/2
            self.put(0, 0)
            f = Kit.frame
            Kit.frame = (f[0]+cos(t)*(r+.1), f[1]+sin(t)*(r+.1), f[2], cos(t), sin(t))
            stone.box(GRANITE, .1, 0, 1.0, .34, h+.12, h+.44)
        at()

    def railing(self, stone, r, posts=12, h=1.45):
        """Nanganseok: octagonal posts with buds, a round rail and low supports."""
        self.put(0, 0)
        p = [(r*cos(2*pi*(i+.5)/posts+pi/2), r*sin(2*pi*(i+.5)/posts+pi/2)) for i in range(posts)]
        for i, (x, y) in enumerate(p):
            tube(stone, shade(STONE, .05), [(x, y, -.3), (x, y, h-.28), (x, y, h-.1), (x, y, h+.12)],
                 [(.15, .15), (.15, .15), (.19, .19), (.02, .02)], 5, False)
            u, v = p[(i+1) % posts]
            rail(stone, shade(STONE, .05), (x, y), (u, v), .74, .9, .16)
            mx, my = (x+u)/2, (y+v)/2
            stone.box(GRANITE, mx, my, .24, .24, -.3, .75)
            rail(stone, GRANITE_DARK, (x, y), (u, v), -.05, .12, .4)
        at()

    def table(self, stone, a, b, w=2.6, d=1.6):
        """Honyuseok, a polished slab on four drum stones."""
        self.put(a, b)
        stone.box(GRANITE, 0, 0, w+.35, d+.3, -.5, .1)
        for s in (-1, 1):
            for t in (-1, 1):
                blob(stone, STONE, s*w*.34, t*d*.27, .3, .24, .24, .24, 6, 3)
        stone.box('a7a297', 0, 0, w, d, .5, .86)
        at()
        self.block(a, b, w, d, .86)

    def lantern(self, stone, a, b, k=1.0, square=False):
        self.put(a, b)
        n, c = 4 if square else 8, shade(STONE, .04)
        ring = [(.62, 0), (.62, .3), (.42, .42), (.34, 1.0), (.6, 1.2), (.6, 1.4)]
        tube(stone, c, [(0, 0, z*k-.02) for _, z in ring], [(r*k, r*k) for r, _ in ring], n)
        for s in (-1, 1):
            for t in (-1, 1):
                stone.box(c, s*.27*k, t*.27*k, .16*k, .16*k, 1.4*k, 1.86*k)
        stone.box('4c4a45', 0, 0, .42*k, .42*k, 1.4*k, 1.86*k)
        ring = [(.5, 1.84), (.8, 1.9), (.72, 2.02), (.2, 2.38), (.15, 2.46), (.2, 2.6), (.02, 2.86)]
        stone.face(GRANITE_DARK, [(.5*k*cos(-2*pi*i/n), .5*k*sin(-2*pi*i/n), 1.86*k) for i in range(n)])
        tube(stone, c, [(0, 0, z*k) for _, z in ring], [(r*k, r*k) for r, _ in ring], n, False)
        at()
        self.block(a, b, 1.2*k, 1.2*k, 2.7*k)

    def pillar(self, stone, a, b, h=2.7):
        self.put(a, b)
        tube(stone, shade(STONE, .04), [(0, 0, z) for z in (-.3, .35, .4, .62, h*.72, h*.76, h*.82, h*.93, h)],
             [(r, r) for r in (.5, .5, .34, .26, .22, .3, .19, .25, .03)], 8, False)
        at()
        self.block(a, b, .6, .6, h)

    def beast(self, stone, kind, a, b, turn, k=1.0):
        """Plain stone sheep, tiger or horse looking along +Y of its own frame."""
        self.put(a, b, turn)
        c, dark = shade(STONE, .06), 'a29c8f'
        stone.box(GRANITE, 0, 0, .85*k, 1.75*k, -.4, .16)
        z = .16
        if kind == 'tiger':
            tube(stone, c, [(0, -.3*k, z), (0, -.28*k, z+.5*k), (0, .1*k, z+.95*k)],
                 [(.38*k, .5*k), (.36*k, .46*k), (.22*k, .24*k)], 7)
            stone.box(c, 0, .28*k, .4*k, .2*k, z, z+.8*k)
            blob(stone, c, 0, .3*k, z+1.1*k, .25*k, .32*k, .24*k, 7, 3)
        else:
            horse = kind == 'horse'
            h = (.86 if horse else .62)*k
            blob(stone, c, 0, -.05*k, z+h+.05*k, .29*k, .74*k, .34*k, 8, 4)
            stone.box(dark, 0, -.05*k, .16*k, .8*k, z, z+h)
            for s in (-1, 1):
                for t in (-.47, .36):
                    stone.box(c, s*.15*k, t*k, .12*k, .15*k, z, z+h)
            if horse:
                tube(stone, c, [(0, .5*k, z+h), (0, .72*k, z+h+.42*k), (0, .78*k, z+h+.6*k)],
                     [(.19*k, .26*k), (.13*k, .19*k), (.09*k, .13*k)], 6)
                blob(stone, c, 0, .95*k, z+h+.5*k, .12*k, .3*k, .15*k, 6, 3)
            else:
                blob(stone, c, 0, .72*k, z+h+.26*k, .17*k, .27*k, .2*k, 6, 3)
                for s in (-1, 1):
                    blob(stone, dark, s*.18*k, .62*k, z+h+.3*k, .07*k, .14*k, .15*k, 5, 3)
        at()
        self.block(a, b, 1.3*k, 1.3*k, 1.4*k)

    def figure(self, stone, a, b, turn, h=2.2, armed=False):
        """Standing guard reduced to a robed mass with a cap or helmet, no face."""
        self.put(a, b, turn)
        c, k = shade('bdb7aa', .05), h/2.3
        stone.box(GRANITE_DARK, 0, 0, .95*k, .85*k, -.4, .12)
        tube(stone, c, [(0, 0, z*k) for z in (.1, .9, 1.55, 1.78)],
             [(.4*k, .33*k), (.36*k, .3*k), (.41*k, .3*k), (.16*k, .15*k)], 8)
        blob(stone, c, 0, .03*k, 1.93*k, .18*k, .19*k, .22*k, 7, 3)
        if armed:
            tube(stone, c, [(0, 0, 1.98*k), (0, 0, 2.12*k), (0, 0, 2.4*k)], [(.25*k,)*2, (.18*k,)*2, (.02,)*2], 7, False)
            stone.box(GRANITE_DARK, 0, .35*k, .09*k, .09*k, .12, 1.45*k)
        else:
            stone.box(c, 0, -.02*k, .34*k, .32*k, 2.02*k, 2.3*k)
            stone.box(c, 0, .32*k, .1*k, .1*k, 1.1*k, 1.72*k)
        for s in (-1, 1):
            stone.box(c, s*.3*k, .2*k, .2*k, .3*k, .75*k, 1.35*k)
        at()
        self.block(a, b, 1.0*k, 1.0*k, h)

    def guards(self, stone, y_civil, x=4.2, h=2.2, y_armed=None, horses=True, k=1.0):
        """Mirrored rows facing each other across the axis."""
        for s in (-1, 1):
            t = pi/2 if s > 0 else -pi/2
            self.figure(stone, s*x, y_civil, t, h)
            if horses:
                self.beast(stone, 'horse', s*(x+1.6), y_civil-.9, t, k)
            if y_armed is not None:
                self.figure(stone, s*x, y_armed, t, h*1.05, True)
                if horses:
                    self.beast(stone, 'horse', s*(x+1.6), y_armed-.9, t, k)

    def ring_beasts(self, stone, spots, dist, k=1.0):
        """spots are kind and compass angle; every beast looks away from the mound."""
        for kind, deg in spots:
            t = deg*pi/180
            self.beast(stone, kind, dist*cos(t), dist*sin(t), t-pi/2, k)


def small_stones(stone, ground, x=4.4, y=7.0):
    """Mountain spirit table on the right behind the hall, prayer burning pit on the left."""
    z = ground(x, y)
    stone.box(GRANITE, x, y, 1.1, .75, z-.6, z+.32)
    x, z = -x, ground(-x, y)
    for a, b, w, d in ((0, -.4, 1.1, .18), (0, .4, 1.1, .18), (-.46, 0, .18, .64), (.46, 0, .18, .64)):
        stone.box(GRANITE, x+a, y+b, w, d, z-.6, z+.25)
    stone.box('4f4a42', x, y, .75, .64, z-.6, z+.05)


def make(name, build):
    COLL.clear()
    PLAT.clear()
    wood, stone, paper = start()
    # Stones stand in the turf, so their undersides are left out.
    stone.box = lambda c, x, y, w, d, lo, hi: solid(stone, c, rect(x, y, w, d), lo, hi, bottom=False)
    build(wood, stone, paper)
    at()
    finish(name, wood, stone, paper)
