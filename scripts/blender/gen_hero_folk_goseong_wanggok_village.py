"""Wanggok village: northern double-row houses with a kitchen stable wing.

python3 scripts/blender/gen_hero_folk_goseong_wanggok_village.py
Six houses stand on footprints of the regional building map; x east, z south.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit

# x, z, terrain above the origin, yaw of the front, tiled roof, mirrored wing
HOUSES = ((-9, -35, -.25, .80, False, False), (-20, 28, 3.75, .78, True, True), (42, 43, -3.0, -.45, True, False),
          (-67, -48, 3.25, .72, False, False), (-80, -7.5, 7.5, .10, True, True), (-3, 2.5, .1, .45, False, False))
CLAY, WOOD, STONE = 'c9ab7c', '5d4330', '8d877a'


def gable_roof(k, tiled, x0, x1, half, eave, ridge, axis='x', at=(0, 0), hips=(True, True)):
    """Hip-and-gable roof over a rectangle. axis z swaps the plan."""
    ax, az = at

    def world(x, y, z):
        return (ax+x, y, az+z) if axis == 'x' else (ax+z, y, az+x)
    flip = axis != 'x'
    over = .95 if tiled else .80
    X0, X1, H = x0-(.75 if hips[0] else 0), x1+(.75 if hips[1] else 0), half+over
    rows = 2
    inset = 1.25

    def slope(u, t, s):
        # u along the ridge 0..1, t from eave to ridge.
        a = X0+(inset*min(1, t*2) if hips[0] else 0)
        b = X1-(inset*min(1, t*2) if hips[1] else 0)
        x = a+(b-a)*u
        lift = (.26 if tiled else .05)*(abs(2*u-1)**4 if hips[0] and hips[1] else (u if hips[1] else 1-u)**6)*(1-t*.6)
        if tiled:
            y = eave+(ridge-eave)*(.80*t+.20*t*t)+lift
        else:
            y = eave+(ridge-eave)*(1.18*t-.18*t*t)+lift
        return world(x, y, s*H*(1-t))

    def end(v, t, s):
        # Lower hip below the small gable.
        z = (2*v-1)*H*(1-t*.5)
        base = slope(1 if s > 0 else 0, t*.5, 1)
        x = (X1-inset*t) if s > 0 else (X0+inset*t)
        return world(x, base[1], z)

    def surface(fn, n, reverse, top=1):
        for i in range(n):
            pts = []
            for r in range(rows+1):
                t = top*r/rows
                for f in ((0, .5, 1) if tiled else (0, 1)):
                    p = fn((i+f)/n, t)
                    pts.append((p[0], p[1]+(.085*(1-.5*t) if f == .5 else 0), p[2]))
            m = 3 if tiled else 2
            faces = [(m*r+f, m*r+f+1, m*r+m+f+1, m*r+m+f) for r in range(rows) for f in range(m-1)]
            color = '444a50' if tiled else k.rng.choice(('a98d55', 'b69a60', '9f8450'))
            k.mesh(color, pts, [f[::-1] for f in faces] if reverse else faces, vary=.16, smooth=tiled,
                   shade=None if tiled else [q for r in range(rows+1) for q in [.82+.07*r]*m])
            # Thick eave: tile ends or a cut straw edge.
            a, b = fn(i/n, 0), fn((i+1)/n, 0)
            d = .13 if tiled else .34
            k.quad('5a6066' if tiled else '8a713f', (a[0], a[1]-d, a[2]), (b[0], b[1]-d, b[2]), b, a, vary=.10)
    length = X1-X0
    n = max(5, round(length/(1.15 if tiled else 1.5)))
    for s in (-1, 1):
        surface(lambda u, t: slope(u, t, s), n, (s < 0) != flip)
        for i in range(0, n*2, 4):  # Rafter ends under the eave
            p, q = slope((i+.5)/(2*n), 0, s), slope((i+.5)/(2*n), .32, s)
            d = .22 if tiled else .42
            k.beam('6e4f36', (p[0]*.998+q[0]*.002, p[1]-d, p[2]), (q[0], q[1]-d, q[2]), .10, caps=False)
        dy = .15 if tiled else .35
        for t in (0, .17, .34):  # Boarded underside follows the sag
            k.quad('6b5138' if tiled else '7d6538', *[(p[0], p[1]-dy, p[2]) for p in (
                slope(.03, t, s), slope(.5, t, s), slope(.5, t+.17, s), slope(.03, t+.17, s))])
            k.quad('6b5138' if tiled else '7d6538', *[(p[0], p[1]-dy, p[2]) for p in (
                slope(.5, t, s), slope(.97, t, s), slope(.97, t+.17, s), slope(.5, t+.17, s))])
    m = max(4, round(2*H/(1.15 if tiled else 1.5)))
    for j, s in enumerate((-1, 1)):
        if not hips[j]:
            continue
        surface(lambda v, t: end(v, t, s), m, (s > 0) == flip)
        a, b = end(0, 1, s), end(1, 1, s)
        apex = slope(1 if s > 0 else 0, 1, 1)
        k.mesh('b79c6f' if tiled else '9f8450', [a, b, apex], [(0, 1, 2)])
        if tiled:
            for z in (-1, 1):  # Descending and corner ridges
                u = 1 if s > 0 else 0
                k.tube('6d7376', [tuple(p+(.08 if i == 1 else 0) for i, p in enumerate(slope(u, t, z))) for t in (0, .25, .5, .75, 1)], .11, 5)
    top = [slope(u, 1, 1) for u in (0, .25, .5, .75, 1)]
    if tiled:
        k.tube('6d7376', [(p[0], p[1]+.10, p[2]) for p in top], .17, 6, caps=True)
        for i in (0, -1):
            p = top[i]
            k.box('6d7376', p[0], p[1]+.1, p[2], .30, .34, .30)
    else:
        # Plaited straw ridge and weighted ropes over the thatch.
        k.tube('8f7743', [(p[0], p[1]+.03, p[2]) for p in top], .24, 6, caps=True)
        for i in range(1, 9):
            for s in (-1, 1):
                k.tube('6e5a33', [(p[0], p[1]+.035, p[2]) for p in (slope(i/9, t, s) for t in (0, .5, 1))], .022, 3)
        for t in (.12, .42, .72):
            for s in (-1, 1):
                k.tube('6e5a33', [(p[0], p[1]+.04, p[2]) for p in (slope(u, t, s) for u in (0, .33, .66, 1))], .022, 3)


def lattice(k, x, y, z, w, h, lit=False, leaves=2):
    """Paper doors in timber frames on the front wall."""
    k.box('4c3626', x, y-.06, z, w+.16, h+.14, .10, skip='kb')
    for i in range(leaves):
        cx = x-w/2+w*(i+.5)/leaves
        lw = w/leaves-.05
        pts = [(cx-lw/2, y, z+.056), (cx+lw/2, y, z+.056), (cx+lw/2, y+h, z+.056), (cx-lw/2, y+h, z+.056)]
        k.quad('ffdca4' if lit else 'e4dac2', *pts, mat='glow' if lit else 'matte')
        for j in range(1, 4):
            u = cx-lw/2+lw*j/4
            k.quad('6b4c34', (u-.012, y, z+.068), (u+.012, y, z+.068), (u+.012, y+h, z+.068), (u-.012, y+h, z+.068))
        for j in range(1, 6):
            q = y+h*j/6
            k.quad('6b4c34', (cx-lw/2, q-.012, z+.071), (cx+lw/2, q-.012, z+.071), (cx+lw/2, q+.012, z+.071), (cx-lw/2, q+.012, z+.071))
        k.box('6b4c34', cx, y, z+.067, lw, h*.22, .02, skip='kb')


def chimney(k, x, z, high=1.75):
    """Stacked clay and tile flue capped by an upturned jar."""
    for i in range(4):
        y = high*i/4
        r = .42-.028*i
        k.lathe('b08d5c', x, z, [(r, y-(.6 if i == 0 else 0)), (r-.02, y+high/4-.05)], 7, top=False, vary=.08)
        k.lathe('4d5255', x, z, [(r+.05, y+high/4-.06), (r+.05, y+high/4)], 7, vary=.1)
    k.lathe('5a3522', x, z, [(.19, high), (.31, high+.10), (.36, high+.30), (.30, high+.50), (.20, high+.60)], 9,
            shade=[.7]*9+[1]*9+[1.25]*9+[1.1]*9+[.9]*9)


def house(k, x, z, y, yaw, tiled, mirror):
    k.at(x, y, z, yaw)
    m = -1 if mirror else 1
    W, D, B = 10.4, 6.0, .85  # Four bays by two rooms, on a tall stone base for snow
    k.box(STONE, 0, -2.6, .15, W+1.3, B+2.6, D+1.5, vary=.03, skip='b', shade=[.7]*4+[1]*4)
    # Field stones on the visible base faces.
    for s, n in ((1, 11), (-1, 9)):
        for row in range(2):
            for i in range(n):
                w = (W+1.2)/n
                cx = -W/2-.6+(i+.5)*w
                h, q = .40, k.rng.uniform(.02, .06)
                zz = .15+s*((D+1.5)/2+.012)
                k.quad('a09887', (cx-w/2+q, .03+row*h, zz), (cx+w/2-q*.6, .02+row*h+q*.5, zz),
                       (cx+w/2-q, (row+1)*h-.02, zz), (cx-w/2+q*.7, (row+1)*h-.05, zz), vary=.22)
    H = 2.35
    k.box(CLAY, 0, B, 0, W, H, D, skip='bt', vary=.03, shade=[.92]*4+[.66]*4)
    front = D/2
    for i in range(5):  # Posts, sills and tie beams
        px = -W/2+W*i/4
        for s in (-1, 1):
            k.box(WOOD, px, B, s*front, .19, H, .16, skip='bt', vary=.12)
    for s in (-1, 1):
        for h, t in ((.0, .16), (1.95, .15), (H-.12, .16)):
            k.box(WOOD, 0, B+h, s*front, W, t, .13, skip='lr')
        for h in (0, 1.1, H-.12):
            k.box(WOOD, s*W/2, B+h, 0, .13, .14, D, skip='fk')
        k.box(WOOD, s*W/2, B, 0, .13, H, .17, skip='bt')
    # Kitchen bay beside the wing, maru bay, then two heated rooms.
    bay = W/4
    order = [(-1.5+i)*bay*m for i in range(4)]
    k.box('2c221b', order[0], B+.1, front+.03, 1.5, 1.85, .05, skip='kb')
    for s in (-1, 1):  # Plank kitchen doors stand open
        k.box('6a4d35', order[0]+s*1.02, B+.1, front+.12, .62, 1.80, .05, vary=.1)
    lattice(k, order[1], B+.18, front+.03, 1.9, 1.62, lit=True)
    lattice(k, order[2], B+.32, front+.03, 1.5, 1.48, lit=not tiled)
    lattice(k, order[3], B+.32, front+.03, 1.5, 1.48, lit=tiled)
    k.box('7d5b3c', (order[1]+order[3])/2, B+.12, front+.52, bay*2.9, .08, .80, vary=.08)
    for i in range(4):
        k.box(WOOD, order[1]*1.0+(order[3]-order[1])*i/3, B-.02, front+.82, .11, .14, .11, skip='bt')
    for i in range(3):  # Entry stones
        k.box('9b9484', order[1], -.1, front+1.10+i*.34, 1.7-.1*i, .62-.20*i, .36, vary=.1, skip='b')
    # Rear: high small windows and a back door to the women's yard.
    for i, u in enumerate(order):
        w, h = (.7, .5) if i % 2 else (.8, 1.55)
        k.box('4c3626', u, B+(1.2 if i % 2 else .3), -front-.03, w+.14, h+.12, .07, skip='f')
        k.box('d9cdb2' if i % 2 else '6a4d35', u, B+(1.26 if i % 2 else .36), -front-.06, w, h, .05, skip='f')
    # Stable wing in front of the kitchen makes the plan an L.
    wx, wd, ww = m*(-W/2+1.35), 3.1, 2.7
    wz = front+wd/2
    k.box(STONE, wx, -2.6, wz+.1, ww+.5, 2.6+.42, wd+.3, vary=.04, skip='b')
    k.box(CLAY, wx, .42, wz, ww, 2.05, wd, skip='bt', vary=.05, shade=[.85]*4+[.64]*4)
    side = wx+m*ww/2  # Opening faces the yard
    for u in (-wd/2+.08, 0, wd/2-.08):
        k.box(WOOD, side, .42, wz+u, .16, 2.05, .16, skip='bt')
    k.box('241c17', side+m*.02, .75, wz+.72, .04, 1.25, 1.3)
    for h in (.95, 1.35):
        k.box('7d5b3c', side+m*.08, h, wz+.72, .07, .11, 1.5)
    k.box('6a4d35', side+m*.13, .62, wz+.72, .36, .30, 1.2, vary=.1)  # Manger
    for u in (-.8, 0, .8):  # Loose plank gable below the thatch
        k.box('6e5138', wx+u, .5, wz+wd/2+.03, .70, 1.7, .05, vary=.15, skip='kb')
    gable_roof(k, tiled, -W/2, W/2, D/2, B+H+.02, B+H+2.05)
    # The wing roof tucks under the main eave.
    if tiled:
        gable_roof(k, tiled, front-.2, front+wd, ww/2-.25, 2.40, 3.42, axis='z', at=(wx, 0), hips=(False, True))
    else:
        gable_roof(k, tiled, front-.2, front+wd, ww/2-.15, 2.48, 3.40, axis='z', at=(wx, 0), hips=(False, True))
    chimney(k, m*(W/2+1.45), -1.0)
    # Side jars, firewood under the eave and an A-frame carrier by the wing.
    for i in range(4):
        a, b = m*(W/2+1.3)+(i % 3)*.62*m, 1.9+(i//3)*.66
        r = .20+.05*(i % 3)
        k.lathe(('5a3522', '4a2c1e', '65402a')[i % 3], a, b, [(r*.65, -.5), (r, .32), (r*.95, .55), (r*.62, .68), (r*.75, .72), (0, .82)],
                6, top=False, vary=.1)
    for row in range(5):
        u = m*(-W/2-.35)
        k.tube('8c6b48', [(u, .98+row*.17, -2.3+(row % 2)*.1), (u, .98+row*.17, -.6-(row % 2)*.1)], .085, 5, caps=True)
    k.box('8c6b48', m*(-W/2-.35), B, -1.45, .34, .09, 1.9, vary=.1)
    k.at()


def rear_wall(k, x, z, y, yaw, mirror):
    """High wall round the back yard only; the front has no wall or gate."""
    k.at(x, y, z, yaw)
    path = [(-7.8, 1.0), (-7.8, -6.2), (7.8, -6.2), (7.8, -3.4)]
    if mirror:
        path = [(-p, q) for p, q in path][::-1]
    for (a, b), (c, d) in zip(path, path[1:]):
        L = ((c-a)**2+(d-b)**2)**.5
        n = max(1, round(L/2.4))
        for i in range(n):
            t = (i+.5)/n
            px, pz = a+(c-a)*t, b+(d-b)*t
            w, e = (L/n+.02, .42) if d == b else (.42, L/n+.02)
            k.box('a58a63', px, -2.4, pz, w, 3.6, e, vary=.09, skip='b', shade=[.7]*4+[1]*4)
            k.box('8d877a', px, .05, pz, w+.03, .42, e+.03, vary=.2, skip='bt')
            k.box('4b5155', px, 1.2, pz, w+(0 if d == b else .22), .10, e+(.22 if d == b else 0), vary=.12)
            k.box('5b6165', px, 1.3, pz, w if d == b else .16, .12, .16 if d == b else e, vary=.12, skip='b')
    k.at()


if __name__ == '__main__':
    k = Kit(1988)
    for i, h in enumerate(HOUSES):
        house(k, h[0], h[1], h[2], h[3], h[4], h[5])
        if i in (0, 5):
            rear_wall(k, h[0], h[1], h[2], h[3], h[5])
    k.export('folk-goseong-wanggok-village', rough=.93, emission=(1, .72, .38))
