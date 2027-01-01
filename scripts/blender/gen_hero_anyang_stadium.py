"""Anyang Sports Complex: the 1986 stadium, the oval gymnasium and the ice rink.

Metres, Blender +y north, origin between the buildings. Plans follow the map
outlines. The satellite picture gives one cream roof over the east stand, seat
colours by block, dark temporary stands on three sides of the pitch, the ridged
silver oval of the gymnasium inside a ring of white pipes, and the ice rink
under a sand field with a leaf shaped entrance house to the east. Heights,
structure and facades are estimates. The field sits above level 0 because the
surveyed ground inside the bowl is up to 17 m higher than the street.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_goyang_stadium as bowl
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import Finish, rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import edges, export, offset, ring, start

CX, CZ = 46, 8                       # map position of the origin
FIELD, BASE, RIM = 17.6, -3, 27
CONCRETE, PALE, STEEL, DARK, WHITE = 'b9b2a6', 'd3cdc2', 'c6cbcd', '3b444b', 'e9eae8'
CLAY = ['bd8570', 'c48c77', 'b57d69']
RED, TEAL, GREEN = ['9a5547', 'a35d4d'], ['58777b', '4d6a70', '64838a'], ['5c8a75', '4f7d69', '6c9684']
TINTS = ['54707c', '4a636f', '5f7d89', '688591']
SECTORS = 29
N = 2*SECTORS
ANGLES = [((i//2)+(.86 if i % 2 else 0))*2*pi/SECTORS for i in range(N)]


class Placed(Finish):
    """Finish that turns and moves everything drawn on it."""
    def __init__(self, mat, turn, x, y):
        self.mat, self.c, self.s, self.x, self.y = mat, cos(turn), sin(turn), x, y

    def face(self, color, points):
        self.mat.face(color, [(self.x+p[0]*self.c-p[1]*self.s, self.y+p[0]*self.s+p[1]*self.c, p[2]) for p in points])


def at(a, f, h):
    """f 0 is the front row, 1 the outer wall of the stands."""
    p, q = bowl.oval(a, 69, 96.5, 2.1), bowl.oval(a, 96, 110, 2.1)
    return p[0]+(q[0]-p[0])*f, p[1]+4.5+(q[1]-p[1]-4.5)*f, h


def front(a):
    """Height of the wall below the first row. It is high in front of the south mound."""
    d = abs((a-(-pi/2+.38)+pi) % (2*pi)-pi)
    return FIELD+2.4+5*max(0, cos(min(d, .75)/.75*pi/2))


def crest(a):
    return RIM+1.6*cos(a)**2


def pair(i):
    return ANGLES[i], ANGLES[(i+1) % N]+(2*pi if i == N-1 else 0)


def strip(mat, color, i, f0, h0, f1, h1):
    a, b = pair(i)
    k = lambda h, t: h(t) if callable(h) else h
    mat.face(color, [at(a, f0, k(h0, a)), at(a, f1, k(h1, a)), at(b, f1, k(h1, b)), at(b, f0, k(h0, b))])


def stands(rng):
    rows = 5
    for i in range(N):
        a = pair(i)[0]
        # Seat colours change by block around the bowl. d is degrees from east.
        d = (a*180/pi+4) % 360
        block = (RED if d < 28 or d > 318 else TEAL if 62 < d < 76 or 98 < d < 113 or 236 < d < 262 or 278 < d < 300 else
                 GREEN if 155 < d < 208 else RED if d > 262 else CLAY)
        west = 150 < d < 212
        strip(stone, PALE, i, 0, FIELD-.5, 0, front)
        for r in range(rows):
            f, g = .02+.8*r/rows, .02+.8*(r+1)/rows
            lo = lambda t, r=r: front(t)+(crest(t)-front(t))*r/rows
            hi = lambda t, r=r: front(t)+(crest(t)-front(t))*(r+1)/rows
            seat = (rng.choice(block) if i % 2 == 0 else 'aaa69d') if not west or r > 1 else 'c9c3b8'
            strip(stone, seat, i, f, lo, g-.012, lambda t: lo(t)+.3)
            strip(stone, '8b8982', i, g-.012, lambda t: lo(t)+.3, g, hi)
        if i % 6 == 0:                      # stair mouths with white walls
            m = (a+pair(i)[1])/2
            x, y, _ = at(m, .42, 0)
            h = front(m)+(crest(m)-front(m))*.45
            stone.box('e2ded5', x, y, 3.4, 3.4, h-2, h+1.2)
            stone.box('34383a', x, y, 2.4, 2.4, h+1.2, h+1.24)
        strip(stone, CONCRETE, i, .82, crest, .985, crest)
        strip(stone, PALE, i, .985, crest, .985, lambda t: crest(t)+1.1)
        strip(stone, PALE, i, .985, lambda t: crest(t)+1.1, 1, lambda t: crest(t)+1.1)


def facade(rng):
    """Concrete frame: closed base, two glazed storeys and an open concourse."""
    for i in range(N):
        a, b = pair(i)
        out = lambda mat, c, f0, h0, f1, h1: strip(mat, c, i, f1, h1, f0, h0)
        wide = i % 2 == 0
        out(stone, '9a958b', 1, BASE, 1, 5.4)
        for lo in (5.4, 11.2):
            out(stone, PALE, 1.012, lo, 1.012, lo+.8)
            strip(stone, PALE, i, .97, lo+.8, 1.012, lo+.8)
            strip(stone, '7a766e', i, 1.012, lo, .97, lo)
            lit = wide and rng.random() < .25
            out(glow if lit else steel if wide else stone, '9a8f72' if lit else rng.choice(TINTS[:2]) if wide else CONCRETE,
                .97, lo+.8, .97, lo+5.8)
        out(stone, PALE, 1.012, 17, 1.012, 18.9)
        strip(stone, PALE, i, .87, 18.9, 1.012, 18.9)
        strip(stone, '7a766e', i, 1.012, 17, .97, 17)
        out(stone, '6e6b65', .87, 18.9, .87, 23)
        strip(stone, '8d8981', i, 1.0, 23, .87, 23)
        out(stone, PALE, 1.0, 23, 1.0, lambda t: crest(t)+1.1)
        if not wide:
            continue
        for k in (1, 2):
            u = a+(b-a)*k/3
            p, q = at(u-.0016, .974, 0), at(u+.0016, .974, 0)
            steel.face('aab2b5', [(*p[:2], 6.2), (*q[:2], 6.2), (*q[:2], 17), (*p[:2], 17)])
        # Full height concrete fin on every aisle.
        t = a-.016
        c, s = -sin(t)*.42, cos(t)*.42
        prof = [at(t, .96, BASE), at(t, 1.05, BASE), at(t, 1.035, 18.9), at(t, 1.02, crest(t)+1.4), at(t, .96, crest(t)+1.4)]
        for d in (-1, 1):
            side = [(p[0]+d*c, p[1]+d*s, p[2]) for p in prof]
            stone.face('c6c0b4', side if d > 0 else side[::-1])
        for p, q in zip(prof[1:4], prof[2:5]):
            stone.face(PALE, [(p[0]-c, p[1]-s, p[2]), (p[0]+c, p[1]+s, p[2]), (q[0]+c, q[1]+s, q[2]), (q[0]-c, q[1]-s, q[2])])


def roofs():
    """One cream cantilever roof over the east stand, in nine sheets."""
    bays, reach, mid = 9, 38, -6
    CREAM = 'efe6d1'

    def spot(k, f, up=0):
        y = mid-reach+2*reach*k/bays
        back = 99*(1-(abs(y)/114)**2.1)**(1/2.1)+4
        x = back-20.5*f
        return x, y, RIM+5.8+1.1*(1-((y-mid)/reach)**2)+2.6*f+up
    for k in range(bays):
        for j in range(4):
            u, v = j/4, (j+1)/4
            steel.face(CREAM if (j+k) % 2 else 'ebe1cb', [spot(k, u), spot(k+1, u), spot(k+1, v), spot(k, v)])
        steel.face('bdb8aa', [spot(k, 1, -.5), spot(k+1, 1, -.5), spot(k+1, 0, -.5), spot(k, 0, -.5)])
        for f in (0, 1):
            p, q = spot(k, f), spot(k+1, f)
            e = [(*p[:2], p[2]-1.1), (*q[:2], q[2]-1.1), q, p]
            steel.face('dcd4c1', e if f == 0 else e[::-1])
        m = [(p+q)/2 for p, q in zip(spot(k, .9, -1), spot(k+1, .9, -1))]
        glow.box('f2eedd', m[0], m[1], .5, 3.2, m[2]-.35, m[2]-.05)
    for k in range(bays+1):
        # Raking column at the rim, tapered truss below the sheet.
        y = spot(k, 0)[1]
        foot, root = (spot(k, 0)[0]-6, y, RIM+1), spot(k, .06, -.4)
        knee, tip = spot(k, .45, -2.6), spot(k, .97, -.6)
        beam(steel, STEEL, foot, root, .6, .6, (1, 2, 3), False)
        beam(steel, STEEL, foot, knee, .5, .5, (1, 2, 3), False)
        beam(steel, STEEL, knee, tip, .4, .45, (1, 2, 3), False)
        beam(steel, 'b4babd', knee, spot(k, .7, -.5), .2, .2, (1, 3), False)
        beam(steel, 'cfc7b3', spot(k, 0, .14), spot(k, 1, .14), .3, .16, (0, 1, 3), False)


def pitchside():
    """Temporary stands on three sides and the score board."""
    def bank(x0, x1, y0, y1, face):
        for k in range(6):
            lo, hi = k/6, (k+1)/6
            if face == 'x':
                u, v = sorted((x0+(x1-x0)*lo, x0+(x1-x0)*hi))
                box = (u+v)/2, (y0+y1)/2, v-u, y1-y0
            else:
                u, v = sorted((y0+(y1-y0)*lo, y0+(y1-y0)*hi))
                box = (x0+x1)/2, (u+v)/2, x1-x0, v-u
            steel.box(['3f4a5c', '59616e'][k % 2], *box, FIELD, FIELD+1+.5*k)
    for s in (-1, 1):
        for j in range(5):
            bank(s*48.5, s*57.5, -52+21*j, -31.8+21*j, 'x')
    for j in range(3):
        bank(-28+19.2*j, -10.4+19.2*j, -58, -69, 'y')


def board():
    # The score board stands on the raised wall at the south end.
    a = -pi/2+.02
    x, y, _ = at(a, .74, 0)
    steel.box(DARK, x, y, 23, 1.5, RIM+2.2, RIM+10)
    glow.box('5b6b72', x, y+.8, 21.6, .12, RIM+3, RIM+9.3)
    for d in (-8, 8):
        steel.box(STEEL, x+d, y-.4, .8, .8, RIM-2, RIM+2.3)


def gates():
    """Entrance blocks with canopies on the west and east sides."""
    for s, z in ((-1, 0), (1, 3)):
        x = s*97
        stone.box('b3ada1', x+s*4, 0, 11, 30, BASE, z+.3)
        solid(steel, 'dcdfde', rect(x+s*4.5, 0, 12.5, 33), z+5, z+5.7, bottom=True)
        for k in range(5):
            stone.box(PALE, x+s*9, (k-2)*7, .8, .8, z+.3, z+5)
        glow.box('b3a684', x+s*1.4, 0, .4, 25, z+.4, z+3.6)
        for k in range(13):
            steel.box(DARK, x+s*1.65, (k-6)*2.08, .14, .13, z+.4, z+4.9)
        for k in range(3):
            glow.box('f1e3c2', x+s*6, (k-1)*10, .4, 6, z+4.94, z+5)


def gymnasium(rng):
    """Oval hall: glass wall, leaning pipe trusses and three stacked roof shells."""
    n, g = 36, 2.4
    turn = radians(-3)

    def oval(k, rx, ry, h):
        a = 2*pi*k/n
        x, y = rx*cos(a), ry*sin(a)
        return x*cos(turn)-y*sin(turn), x*sin(turn)+y*cos(turn), h

    def band(mat, color, r0, r1):
        for k in range(n):
            c = color[k % len(color)] if isinstance(color, list) else color
            mat.face(c, [oval(k, *r0), oval(k+1, *r0), oval(k+1, *r1), oval(k, *r1)])
    band(stone, 'a7a298', (45.5, 34, -4), (45.5, 34, g+.6))
    for lo, hi in ((g+.6, g+4.4), (g+4.7, g+8.4), (g+8.7, g+12.2)):
        for k in range(n):
            mat = glow if rng.random() < .16 else steel
            mat.face(['a89c7c' if mat is glow else rng.choice(TINTS)]*2+['40535d']*2,
                     [oval(k, 44, 32.5, lo), oval(k+1, 44, 32.5, lo), oval(k+1, 44.6, 33.1, hi), oval(k, 44.6, 33.1, hi)])
        band(steel, 'aeb6b9', (44.9, 33.4, hi), (44.9, 33.4, hi+.3))
    for k in range(n):
        p, q = oval(k, 44.75, 33.25, g+.6), oval(k, 45, 33.5, g+12.2)
        beam(steel, 'c3c9cb', p, q, .16, .16, (0, 1, 3), False)
    # One oval roof with a long ridge. Creases run from its ends to the edge.
    rim, crown, half, m = g+12.3, g+20.5, 33, 7
    def shell(k, t):
        a = 2*pi*k/n
        x, y = 47*cos(a), 36*sin(a)
        rx = max(-half, min(half, 47*cos(a)*half/38.5))
        u = sin(t*pi/2)
        c, s = cos(radians(5)), sin(radians(5))
        px, py = rx*c, rx*s
        x, y = px+(x-px)*(1-t), py+(y-py)*(1-t)
        return x*cos(turn)-y*sin(turn), x*sin(turn)+y*cos(turn), rim+.7+(crown-rim-.7)*u
    band(steel, 'aeb3b4', (43, 32, rim+.5), (47, 36, rim))
    band(steel, 'e4e6e4', (47, 36, rim), (47, 36, rim+.7))
    for k in range(n):
        end = min(k+.5, abs(k+.5-n/2), n-k-.5) < n*.098
        for j in range(m):
            q = [shell(k, j/m), shell(k+1, j/m), shell(k+1, (j+1)/m), shell(k, (j+1)/m)]
            if j == m-1 and shell(k, 1) == shell(k+1, 1):
                q = q[:3]
            steel.face('cdd0ce' if end else 'bfc5c5', q)
    for k in (n*.1, n*.4, n*.6, n*.9):
        k = round(k)
        for j in range(m):
            p, q = shell(k, j/m), shell(k, (j+1)/m)
            beam(steel, 'eceeec', (*p[:2], p[2]+.1), (*q[:2], q[2]+.1), .4, .2, (0, 1, 3), False)
    beam(steel, 'eceeec', (*shell(n/2, 1)[:2], crown+.12), (*shell(0, 1)[:2], crown+.12), .5, .25, (0, 1, 3), False)
    # White pipe ring outside the roof edge, braced in triangles.
    for k in range(n):
        p, q = oval(k, 50.2, 39.2, g+10.6), oval(k+1, 50.2, 39.2, g+10.6)
        e = oval(k+.5, 47.2, 36.2, rim+.2)
        beam(steel, 'eef0ee', p, q, .34, .34, (0, 1, 3), False)
        beam(steel, 'e2e5e4', p, e, .2, .2, (0, 1, 3), False)
        beam(steel, 'e2e5e4', q, e, .2, .2, (0, 1, 3), False)
    for k in range(0, n, 2):
        # Pipe truss: outer strut, inner strut and two ties.
        foot, head = oval(k, 51, 39.6, -3), oval(k, 50.2, 39.2, g+10.6)
        back, seat = oval(k, 46, 34.4, g+.6), oval(k, 48.8, 36.9, g+3)
        beam(steel, 'dfe2e2', foot, head, .5, .5, (0, 1, 3), False)
        beam(steel, 'dfe2e2', back, head, .3, .3, (1, 3), False)
        beam(steel, 'cfd4d5', back, seat, .22, .22, (1, 3), False)
        beam(steel, 'cfd4d5', oval(k, 47.3, 35.5, g+6.3), oval(k, 49.9, 37.8, g+4), .22, .22, (1, 3), False)
    # Entrance hall toward the stadium.
    solid(stone, 'b3ada1', rect(-49, 0, 9, 20), -4, g+.3)
    solid(steel, WHITE, rect(-50, 0, 11, 22), g+4.4, g+5, bottom=True)
    glow.box('c2b48f', -46.2, 0, .5, 16, g+.35, g+3.6)
    for k in range(9):
        steel.box(DARK, -46.5, 2*(k-4), .14, .13, g+.3, g+4.4)
    for y in (-9.6, 9.6):
        steel.box(STEEL, -54.4, y, .5, .5, g+.3, g+4.4)


def rink(rng):
    """Ice rink under a sand field: only its walls on the low sides show."""
    top = 3.6
    world = lambda pts: [(x, -z) for x, z in pts]        # from the pivot
    ccw = lambda pts: kit.ccw([(x, -y) for x, y in pts])
    plan = ccw(world([(63.1, 65.2), (150.4, 56.4), (156, 112.5), (49.6, 123.2), (47.4, 101.4), (51.9, 100.9), (49.3, 74.9), (63.9, 73.4)]))
    sand = ccw(world([(65, 67), (149, 58.5), (154.3, 111), (64.5, 120)]))
    solid(stone, 'a49c8d', plan, -6, top)
    stone.face('c0a980', [(*p, top+.05) for p in sand])
    # Faint wear marks on the sand.
    for t in (.12, .3, .5, .7, .88):
        a, b = [tuple(p[k]+(q[k]-p[k])*t for k in (0, 1)) for p, q in ((sand[0], sand[1]), (sand[3], sand[2]))]
        d = .8
        stone.face('b59d74', [(a[0], a[1]-d, top+.06), (a[0]+d, a[1]-d, top+.06), (b[0]+d, b[1]+d, top+.06), (b[0], b[1]+d, top+.06)][:4])
    ring(stone, PALE, offset(plan, .25), offset(plan, -.35), top-.5, top+.75)
    for bay in edges(plan):
        if bay.width < 8:
            continue
        # Net fence on posts, then openings in the wall below.
        n = max(2, round(bay.width/6))
        for k in range(n+1):
            x, y, _ = bay.at(min(bay.width-.1, bay.width*k/n), 0, -.05)
            steel.box('7f8b86', x, y, .14, .14, top, top+4)
        for h in (top+2.3, top+3.9):
            bay.ledge(steel, '7f8b86', 0, bay.width, h, h+.08, .06)
        if bay.out.y > .5:
            continue
        m = max(1, round(bay.width/5.4))
        w = bay.width/m
        for k in range(m):
            mat = glow if rng.random() < .2 else steel
            bay.panel(mat, ['a89c7c' if mat is glow else rng.choice(TINTS)]*2+['3d4f59']*2, k*w+.6, w-1.2, -.6, 2.5, .04)
            bay.panel(steel, 'aab2b5', k*w+w/2-.05, .1, -.6, 2.5, .09)
            bay.ledge(stone, PALE, k*w-.25, .5, -6, top-.5, .35)
    # Leaf shaped entrance house: sloped glass in the north, white nose in the south.
    glassy = world([(161.7, 57.1), (154, 69.5), (154.2, 80), (174.3, 80), (173.7, 69.7)])
    hs = [1.2, 5.2, 8, 8, 5.2]
    pts = [(*p, h) for p, h in zip(glassy, hs)]
    for a, b in zip(pts, pts[1:]+pts[:1]):
        steel.face(['4c636d']*2+['64808b']*2, [(*a[:2], -5), (*b[:2], -5), b, a])
    ridge = (*world([(163.9, 69.6)])[0], 6.6), (*world([(164.2, 80)])[0], 9.4)
    for q in ((pts[0], pts[1], ridge[0]), (pts[1], pts[2], ridge[1], ridge[0]), (pts[3], pts[4], ridge[0], ridge[1]), (pts[4], pts[0], ridge[0])):
        steel.face(rng.choice(['6f8c97', '7b97a1', '65828e']), list(q))
    for a, b in ((pts[0], ridge[0]), (ridge[0], ridge[1]), (pts[1], ridge[0]), (pts[4], ridge[0]), (pts[2], ridge[1]), (pts[3], ridge[1])):
        beam(steel, 'e6e9e8', (*a[:2], a[2]+.08), (*b[:2], b[2]+.08), .28, .2, (0, 1, 3), False)
    steel.face('4c636d', [pts[2], pts[3], ridge[1]])
    nose = world([(174.4, 82), (154.2, 82), (155.6, 89), (158.7, 96.3), (163.5, 100), (169.2, 100.8), (173, 97), (174.9, 93.5)])
    nose = ccw(nose)
    solid(stone, 'dddcd6', nose, -5, 7.4)
    ring(stone, WHITE, offset(nose, .2), offset(nose, -.5), 7, 8.2)
    solid(stone, '9fa6a4', world([(154.2, 82), (174.4, 82), (174.3, 80), (154.2, 80)]), -5, 4.6)
    for bay in edges(nose):
        if bay.width > 4 and bay.out.y < .5:
            bay.panel(glow if rng.random() < .4 else steel, 'a89c7c', .6, bay.width-1.2, -1, 2.2, .05)


if __name__ == '__main__':
    start()
    mats = kit.finishes('Concrete, seats and turf')
    rng = Random(1986)
    place = lambda turn, x, z: [Placed(m, radians(turn), x-CX, CZ-z) for m in mats]
    stone, steel, glow = place(7.6, -15.5, -2)
    stands(rng)
    facade(rng)
    roofs()
    # The pitch and running track of the Goyang model fit here at the same size.
    board()
    gates()
    # They lie 7 m north of the middle of the outer wall.
    stone, steel, glow = place(7.6, -16.4, -8.9)
    bowl.stone, bowl.steel, bowl.FIELD = stone, steel, FIELD
    bowl.at = lambda a, f, h: (at(a, f, h)[0], at(a, f, h)[1]-7, h)
    bowl.ANGLES = [(a, 1) for a in ANGLES]
    bowl.field()
    ground = [bowl.at(a, 0, FIELD+.012) for a in ANGLES]
    for p, q in zip(ground, ground[1:]+ground[:1]):
        stone.face('74896b', [(0, 0, FIELD+.012), p, q])
    pitchside()
    stone, steel, glow = place(0, 159.2, 33.4)
    gymnasium(rng)
    stone, steel, glow = mats
    rink(rng)
    export('anyang-stadium', mats)
