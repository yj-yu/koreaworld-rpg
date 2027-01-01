"""Jemulpo Club, Incheon, built in 1901 on the slope below Jayu Park.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-jemulpo-club.
Metres. Blender -Y faces the street to the south-southwest and +X points up
the street. A white rendered club floor stands on a plinth that shows most at
the west corner, where the small gabled porch is. Porch, doors, tall brown
windows, hoods and eaves follow a public photo, the green metal roof with its
front and rear gable follows satellite pictures. The other sides, storey
heights and the ground under the floor are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, pierced, rect, shade, slab, solid, start)

W, D = 19.4, 13.6
RENDER, PLINTH, SILL = 'efece5', 'dbd6c4', 'aeaba3'
TIMBER, SASH, TIN = '4b2f2c', '6a432c', '8fb5a6'
FOOT, FLOOR, EAVE, RIDGE = -5.5, -.6, 3.75, 7.15
PORCH = -6.9                     # centre of the porch along the front


def window(bay, xc, w=1.12, sill=.42, head=2.72, lit=False):
    """Tall sash with small panes, set back, with a flat white gable hood."""
    lo, hi = FLOOR+sill, FLOOR+head
    c = '9c8159' if lit else rng.choice(['5c6b6c', '52625f', '66756f'])
    bay.panel(lamps if lit else trim, [shade(c, .8)]*2+[shade(c, 1.15)]*2, xc-w/2, w, lo, hi, -.16)
    for u in (xc-w/2, xc+w/2-.1):
        bay.ledge(trim, SASH, u, .1, lo, hi, -.02)
    rail = lo+(hi-lo)*.76
    for z, t in ((lo, .1), (hi-.1, .1), (rail, .1), (lo+(rail-lo)*.5, .07)):
        bay.panel(trim, SASH, xc-w/2, w, z, z+t, -.08)
    bay.panel(trim, SASH, xc-.025, .05, lo, hi, -.1)
    for z in (lo+(rail-lo)*.25, lo+(rail-lo)*.75):
        bay.panel(trim, SASH, xc-w/2, w, z, z+.035, -.11)
    # Raised hood: two sloping bars on small brackets.
    a, z = w/2+.24, hi+.08
    for s in (-1, 1):
        q = [(xc+s*a, z), (xc, z+.42), (xc, z+.56), (xc+s*(a+.06), z+.13)]
        q = q if s < 0 else q[::-1]
        wall.face('f8f6f0', [bay.at(u, v, .07) for u, v in q])
        lower = (q[0], q[1]) if s < 0 else (q[2], q[3])
        wall.face(shade(RENDER, .7), [bay.at(*lower[0], 0), bay.at(*lower[1], 0), bay.at(*lower[1], .07), bay.at(*lower[0], .07)])
        bay.ledge(wall, 'f8f6f0', xc+s*a-.09, .18, z-.2, z+.02, .1)


def body():
    plan = rect(0, 0, W, D)
    faces = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    m = W/2
    rows = [[m-9+k*2.55+.75 for k in range(7) if abs(-9+k*2.55+.75-PORCH) > 1.9], [D/2+u for u in (-4.6, -1.6, 1.6, 4.6)],
            [m+(k-3)*2.55 for k in range(7)], [D/2+u for u in (-4.6, -1.6, 1.6, 4.6)]]
    for i, bay in enumerate(faces):
        bay.panel(wall, [shade(PLINTH, .82)]*2+[PLINTH]*2, 0, bay.width, FOOT, FLOOR-.1, .06)
        holes = [(x, 1.12, FLOOR+.42, FLOOR+2.72, 0) for x in rows[i]]
        pierced(wall, RENDER, bay, FLOOR-.1, EAVE, holes, depth=.18, n=2)
        for x in rows[i]:
            window(bay, x, lit=rng.random() < .4)
        if i == 0:                   # wall beside and above the porch, kept as its own pieces
            for u, w, z0 in ((0, m+PORCH-1.6, FLOOR-.1), (m+PORCH-1.6, 3.2, FLOOR+2.4)):
                bay.panel(wall, RENDER, u, w, z0, EAVE, .012)
        # Stone sill course runs round the house and ends at the porch.
        runs = [(0, bay.width)] if i else [(0, m+PORCH-1.75), (m+PORCH+1.75, bay.width)]
        for a, b in runs:
            bay.ledge(wall, SILL, a, b-a, FLOOR+.26, FLOOR+.42, .09)
        bay.ledge(wall, shade(PLINTH, 1.06), 0, bay.width, FLOOR-.18, FLOOR-.06, .1)
        # Corner strips and one strip between every second window.
        strips = [0, bay.width-.45]+[(p+q)/2-.2 for p, q in zip(rows[i][1::2], rows[i][2::2])]
        for u in strips:
            bay.ledge(wall, shade(RENDER, 1.02), u, .45 if u in (0, bay.width-.45) else .4, FLOOR-.06, EAVE-.42, .07)
        # Eaves: white teeth, dark frieze, stepped timber blocks.
        bay.ledge(wall, RENDER, 0, bay.width, EAVE-.42, EAVE-.3, .1)
        n = round(bay.width/.36)
        for k in range(n):
            x = bay.width*(k+.25)/n
            bay.panel(wall, 'f8f6f0', x, .17, EAVE-.56, EAVE-.42, .09)
        bay.ledge(trim, shade(TIMBER, .8), 0, bay.width, EAVE-.3, EAVE-.12, .16)
        n = round(bay.width/.52)
        for k in range(n+1):
            bay.ledge(trim, shade(TIMBER, 1.25), (bay.width-.16)*k/n, .16, EAVE-.26, EAVE-.06, .4)
    # Basement door and small openings on the street side, toward the east.
    front = faces[0]
    for x in (m-1.4, m+1.6, m+4.6, m+7.4):
        front.panel(trim, '434a49', x-.42, .84, FLOOR-.95, FLOOR-.45, .075)
        for k in range(4):
            front.panel(trim, SASH, x-.42+.84*k/3-.02, .04, FLOOR-.95, FLOOR-.45, .09)


def gable(xc, half, y0, y1, top, back):
    """Cross gable from the eave plane y0 out to y1, seen from its open end."""
    s = -1 if y1 < 0 else 1
    e = EAVE+.1
    out = y1+s*.45
    for k in (-1, 1):
        q = [(xc+k*(half+.3), out, e-.1), (xc, out, top), (xc, back, top), (xc+k*(half+.3), y0, e-.05)]
        flip = (k*s > 0)
        slab(trim, TIN, q if flip else q[::-1], .12)
        for j in range(1, 7):                    # seams down each slope
            t = j/7
            p0 = (xc+k*(half+.3)*0, out+(back-out)*t, top+.03)
            r = max(0, (abs(p0[1])-abs(back))/(abs(y0)-abs(back))) if abs(p0[1]) < abs(y0) else 1
            p1 = (xc+k*(half+.3)*r, p0[1], top+.03+(e-.1-top)*r)
            face = [(p0[0], p0[1]-.025, p0[2]), (p1[0], p1[1]-.025, p1[2]), (p1[0], p1[1]+.025, p1[2]), (p0[0], p0[1]+.025, p0[2])]
            trim.face(shade(TIN, 1.18), face if k < 0 else face[::-1])
    bay = Bay((xc-half, y1), (xc+half, y1)) if s < 0 else Bay((xc+half, y1), (xc-half, y1))
    w = 2*half
    trim.face([shade(TIMBER, 1.3)]*2+[TIMBER], [bay.at(0, e-.1), bay.at(w, e-.1), bay.at(half, top-.16)])
    for k in range(1, 12):                       # boarded gable front
        u = w*k/12
        h = e-.1+(top-.16-e+.1)*(1-abs(u-half)/half)
        bay.panel(trim, shade(TIMBER, .7), u-.015, .03, e-.1, h, .01)
    for k in (-1, 1):                            # barge boards
        a, b = (half+k*(half+.3), e-.2), (half, top-.06)
        q = [(a[0], a[1]-.22), (b[0], b[1]-.22), b, a]
        trim.face(shade(TIMBER, 1.15), [bay.at(u, z, .47) for u, z in (q if k < 0 else q[::-1])])
    bay.panel(lamps, '8f7650', half-.42, .84, e+.35, e+1.1, .03)
    for u in (half-.46, half-.03, half+.4):
        bay.panel(trim, RENDER, u, .06, e+.3, e+1.15, .05)


def roof():
    a, b, r = W/2+.6, D/2+.6, W/2-2.3
    P = [(-a, -b, EAVE), (a, -b, EAVE), (a, b, EAVE), (-a, b, EAVE)]
    L, R = (-r, 0, RIDGE), (r, 0, RIDGE)
    for q in ([P[0], P[1], R, L], [P[1], P[2], R], [P[2], P[3], L, R], [P[3], P[0], L]):
        trim.face([shade(TIN, .93)]*2+[shade(TIN, 1.05)]*(len(q)-2), q)
    trim.face(shade(TIMBER, 1.1), P[::-1])
    for i in range(4):
        bay = Bay(P[i][:2], P[(i+1) % 4][:2])
        bay.panel(trim, TIMBER, 0, bay.width, EAVE-.2, EAVE+.02, .01)
        bay.panel(trim, shade(TIN, .8), 0, bay.width, EAVE-.02, EAVE+.08, .05)

    def seam(p, q, wide):
        n = [(-wide[0], -wide[1]), (wide[0], wide[1])]
        lo = [(p[0]+u, p[1]+v, p[2]+.05) for u, v in n]
        hi = [(q[0]+u, q[1]+v, q[2]+.05) for u, v in reversed(n)]
        trim.face(shade(TIN, 1.18), lo+hi)
    for k in range(1, 36):
        x = -a+2*a*k/36
        t = min(1, (a-abs(x))/(a-r))
        for s in (-1, 1):
            seam((x, s*b, EAVE), (x, s*b*(1-t), EAVE+(RIDGE-EAVE)*t), (-.025*s, 0))
    for k in range(1, 26):
        y = -b+2*b*k/26
        t = 1-abs(y)/b
        for s in (-1, 1):
            seam((s*a, y, EAVE), (s*(a-(a-r)*t), y, EAVE+(RIDGE-EAVE)*t), (0, .025*s))
    trim.box(shade(TIN, 1.12), 0, 0, 2*r+.2, .3, RIDGE-.04, RIDGE+.1)
    for x, s in ((-r, -1), (r, 1)):              # hip caps
        for y in (-b, b):
            seam((s*a, y, EAVE+.03), (x, 0, RIDGE+.03), (0, .09*s*(1 if y > 0 else -1)*(1 if s*y > 0 else -1)))
    pitch = (RIDGE-EAVE)/b
    for xc, half, s, top in ((-2.7, 2.9, -1, RIDGE-.75), (.9, 2.1, 1, RIDGE-1.3)):
        gable(xc, half, s*(b-.05), s*(D/2+.05), top, s*(b-(top-EAVE)/pitch))


def porch():
    """White walled porch with a low timber gable, double door and steps."""
    y0, y1 = -D/2, -D/2-1.6
    half, eave, top = 1.62, FLOOR+2.5, FLOOR+3.55
    solid(wall, PLINTH, [(PORCH-half, y1), (PORCH+half, y1), (PORCH+half, y0), (PORCH-half, y0)], FOOT, FLOOR)
    for s in (-1, 1):
        x = PORCH+s*half
        side = Bay((x, y1), (x, y0)) if s > 0 else Bay((x, y0), (x, y1))
        side.panel(wall, RENDER, 0, side.width, FLOOR, eave+.1)
        # Front piers beside the recessed door wall.
        solid(wall, 'f4f2ec', rect(PORCH+s*(half-.2), y1-.22, .42, .5), FOOT, eave+.05)
    front = Bay((PORCH-half+.4, y1+.05), (PORCH+half-.4, y1+.05))
    w = front.width
    door, h = 1.86, 2.18
    a = (w-door)/2
    front.panel(wall, RENDER, 0, a, FLOOR, eave)
    front.panel(wall, RENDER, w-a, a, FLOOR, eave)
    front.panel(wall, RENDER, a, door, FLOOR+h, eave)
    for s in (0, 1):
        u, v = a+door/2*s, door/2
        front.panel(wall, '5a2c20', u, v, FLOOR, FLOOR+h, -.02)
        front.panel(trim, '7a4030', u+.04, .1, FLOOR+.04, FLOOR+h-.05, .01)
        front.panel(trim, '7a4030', u+v-.14, .1, FLOOR+.04, FLOOR+h-.05, .01)
        front.panel(trim if s else lamps, '7e918f' if s else 'b8a67e', u+.16, v-.32, FLOOR+1.0, FLOOR+h-.18, .005)
        front.panel(trim, '7a4030', u+v/2-.025, .05, FLOOR+1.0, FLOOR+h-.15, .015)
        for k in range(5):
            front.panel(trim, '7a4030', u+.14, v-.28, FLOOR+.98+k*.25, FLOOR+1.03+k*.25, .015)
        for q in (u+.18, u+v/2+.03):
            front.panel(wall, '6d3628', q, v/2-.22, FLOOR+.2, FLOOR+.86, .012)
    front.ledge(trim, '7a4030', a-.07, door+.14, FLOOR+h, FLOOR+h+.09, .05)
    front.panel(trim, 'b9b5a4', a+door/2+.05, .04, FLOOR+1.0, FLOOR+1.1, .06)
    # Boards of the gable and the carved oval above the door. No lettering.
    y = y1-.15
    face = Bay((PORCH-half, y), (PORCH+half, y))
    trim.face('5b3a2c', [face.at(0, eave), face.at(2*half, eave), face.at(half, top-.1)])
    oval = [face.at(half+.38*cos(2*pi*k/12), eave+.02+.2*sin(2*pi*k/12), .06) for k in range(12)]
    trim.face('3b3533', oval)
    out = y1-.8
    for s in (-1, 1):
        q = [(PORCH+s*(half+.55), out, eave-.24), (PORCH, out, top), (PORCH, y0, top), (PORCH+s*(half+.55), y0, eave-.24)]
        slab(trim, '5a4038', q if s < 0 else q[::-1], .1)
        # Broad barge board and purlin ends.
        end = Bay((PORCH-half-.55, out), (PORCH+half+.55, out))
        m = half+.55
        lo, hi = (m+s*m, eave-.24), (m, top)
        p = [(lo[0], lo[1]-.3), (hi[0], hi[1]-.34), (hi[0], hi[1]+.02), (lo[0], lo[1]+.02)]
        trim.face('54342f', [end.at(u, z, .05) for u, z in (p if s < 0 else p[::-1])])
        trim.face('3a2523', [end.at(u, z, -.03) for u, z in (p[::-1] if s < 0 else p)])
        for j in range(1, 6):
            yy = out+(y0-out)*j/6
            c = [(PORCH+s*(half+.55), yy-.03, eave-.2), (PORCH, yy-.03, top+.04), (PORCH, yy+.03, top+.04), (PORCH+s*(half+.55), yy+.03, eave-.2)]
            trim.face('6d5048', c if s < 0 else c[::-1])
    lamps.box('e2a34e', PORCH+1.12, y1-.0, .1, .1, FLOOR+2.1, FLOOR+2.26)
    # Upright timber name board on the right pier, left blank.
    trim.box('4a3d33', PORCH+half-.2, y1-.5, .3, .06, FLOOR+.55, FLOOR+2.1)
    # Paved landing along the street with granite steps down to the west.
    x0, x1, y2 = PORCH-2.5, PORCH+1.9, y1-1.3
    solid(wall, 'b3afa6', [(x0, y2), (x1, y2), (x1, y1+.1), (x0, y1+.1)], FOOT, FLOOR-.02)
    solid(wall, 'b3afa6', [(x0, y1), (PORCH-1.6, y1), (PORCH-1.6, y0), (x0, y0)], FOOT, FLOOR-.02)
    for k in range(10):
        solid(wall, 'a5a29a' if k % 2 else 'bcb9b1', [(x0-.31*(k+1), y2), (x0-.31*k, y2), (x0-.31*k, y0+1), (x0-.31*(k+1), y0+1)], FOOT, FLOOR-.02-.165*(k+1))
    solid(wall, 'c5c2ba', [(x0, y2-.02), (x1, y2-.02), (x1, y2+.2), (x0, y2+.2)], FLOOR-.3, FLOOR+.1)
    ends = [(x1-.1, y2+.1, FLOOR), ((x0+x1)/2, y2+.1, FLOOR), (x0+.1, y2+.1, FLOOR), (x0-2.9, y2+.1, FLOOR-1.6)]
    for q in ends:
        trim.box('b9bdbd', q[0], q[1], .06, .06, q[2]-.2, q[2]+.92)
    for a, b in zip(ends, ends[1:]):
        for z, c, t in ((.92, '6b4335', .07), (.5, 'b9bdbd', .04)):
            for sy in (-1, 1):
                v = [(a[0], a[1]+sy*.03, a[2]+z-t/2), (b[0], b[1]+sy*.03, b[2]+z-t/2), (b[0], b[1]+sy*.03, b[2]+z+t/2), (a[0], a[1]+sy*.03, a[2]+z+t/2)]
                trim.face(c, v if sy > 0 else v[::-1])
            trim.face(shade(c, 1.2), [(b[0], b[1]-.03, b[2]+z+t/2), (a[0], a[1]-.03, a[2]+z+t/2), (a[0], a[1]+.03, a[2]+z+t/2), (b[0], b[1]+.03, b[2]+z+t/2)])


def build():
    global wall, trim, lamps, rng
    start()
    wall = Finish('White render and stone', .85, 0)
    trim = Finish('Painted metal roof and timber', .55, .1)
    lamps = Finish('Club room glow', .45, .02, (.6, .4, .2))
    rng = Random(1901)
    body()
    roof()
    porch()
    for finish in (wall, trim, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-jemulpo-club.glb')
