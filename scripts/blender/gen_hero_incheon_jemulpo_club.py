"""Jemulpo Club, Incheon, built in 1901 on the slope below Jayu Park.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-jemulpo-club.
Metres. Blender -Y faces the lower street to the south-southwest. The hill
rises along +X, so the lower storey is open to the front and the club floor
is entered through the low wing at the high east end. Storey heights, windows, porch, roof form
and finishes are estimates.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, outline, pane, pierced, rect,
                                                shade, slab, solid, start, surround)

W, D = 20.2, 13.9
RENDER, TRIM, RUBBLE = 'd8ceb6', 'ece7d9', '8f887c'
TIN, TIMBER, DARK = '75504a', '5c4334', '262b2e'
FOOT, LOWER, CLUB, EAVE, RIDGE = -5.5, -2.4, 1.6, 6.1, 9.6


def sash(bay, xc, w, sill, spring, rise, lit, bars=4):
    """White lattice window set well back in the wall."""
    path = outline(xc, w, sill, spring, rise, 6)
    warm = rng.choice(['9c8159', 'a78b62', '8c6f54'])
    c = warm if lit else rng.choice(['52676d', '485b63', '5d7074'])
    pane(lamps if lit else trim, [shade(c, 1.05)]*2+[shade(c, .7)]*(len(path)-2), bay, path, -.24)
    for u in (xc-w/2, xc-.04, xc+w/2-.08):
        bay.panel(trim, TRIM, u, .08, sill, spring, -.18)
    for k in (-1, 1):
        bay.panel(trim, TRIM, xc+k*w/4-.015, .03, sill, spring, -.2)
    for k in range(bars+1):
        z = sill+(spring-sill-.06)*k/bars
        bay.panel(trim, TRIM, xc-w/2, w, z, z+(.07 if k in (0, bars, bars-1) else .03), -.19)
    if rise:
        bay.panel(trim, TRIM, xc-.025, .05, spring, spring+w/2*rise, -.19)


def rubble(bay, lo, hi, gaps):
    """Large faced stones in slightly different tones."""
    z, k = lo, 0
    while z < hi-.1:
        h, u = min(.42, hi-z), -.3*(k % 2)
        while u < bay.width-.1:
            w = .75+.5*rng.random()
            a, b = max(u, 0)+.02, min(u+w, bay.width)-.02
            if b-a > .1 and not any(a < q[1] and b > q[0] and z+h > q[2] and z < q[3] for q in gaps):
                bay.panel(wall, shade(RUBBLE, .88+.24*rng.random()), a, b-a, z+.02, z+h-.02, .025)
            u += w
        z, k = z+h, k+1


def body():
    plan = rect(0, 0, W, D)
    faces = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    m = W/2
    step = 2.55
    up = [(m+(k-3)*step, 1.15, CLUB+.75, CLUB+2.9, .5) for k in range(7)]
    side = [(D/2+u, 1.15, CLUB+.75, CLUB+2.9, .5) for u in (-4.4, -1.5, 1.5, 4.4)]
    low = [(m+(k-3)*step, 1.15, LOWER+1.0, LOWER+2.75, .35) for k in range(7) if k != 1]
    for i, bay in enumerate(faces):
        lower = low if i == 0 else [(D/2+u, 1.1, LOWER+1.0, LOWER+2.75, .35) for u in (-3.6, 0, 3.6)] if i == 3 else []
        door = [(m-2*step, 1.5, LOWER, LOWER+2.45, .35)] if i == 0 else []
        bay.panel(wall, shade(RUBBLE, .7), 0, bay.width, FOOT, LOWER, 0)
        pierced(wall, shade(RUBBLE, .78), bay, LOWER, CLUB-.25, lower+door, depth=.3, n=6, inner=RENDER)
        rubble(bay, FOOT+2.2, CLUB-.25, [(h[0]-h[1]/2-.2, h[0]+h[1]/2+.2, h[2]-.2, h[3]+.45) for h in lower+door])
        for h in lower:
            sash(bay, *h, rng.random() < .35, 3)
            surround(wall, TRIM, bay, *h, .17, .06, 6)
        for h in door:
            entry(bay, h, -.24)
            surround(wall, TRIM, bay, *h, .22, .08, 6, False)
        holes = [h for h in (up if i in (0, 2) else side)]
        if i == 1:
            holes = [(1.35, 1.0, CLUB+.75, CLUB+2.9, .5)]
        pierced(wall, RENDER, bay, CLUB-.25, EAVE, holes, depth=.3, n=6)
        for h in holes:
            sash(bay, *h, rng.random() < .5)
            surround(wall, TRIM, bay, *h, .18, .07, 6)
            bay.ledge(wall, TRIM, h[0]-.12, .24, h[3]+h[1]*.25+.02, h[3]+h[1]*.25+.34, .13)
        for u in range(1, 24):
            x = bay.width*u/24
            bay.ledge(trim, TRIM, x-.09, .18, EAVE-.28, EAVE-.02, .38)
    solid(wall, TRIM, rect(0, 0, W+.24, D+.24), CLUB-.25, CLUB+.02, True)
    solid(wall, TRIM, rect(0, 0, W+.16, D+.16), EAVE-.5, EAVE-.3, True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for k in range(9):
                q = .74 if k % 2 else .56
                wall.box(TRIM, sx*(W/2+.07-q/2), sy*(D/2+.07-q/2), q, q, CLUB+.05+.44*k, CLUB+.43+.44*k)
    # Broad terrace band on the street front of the club floor.
    front = faces[0]
    x0, w = m-step*1.5, step*3
    front.ledge(wall, TRIM, x0, w, CLUB-.18, CLUB, 1.25)
    for k in range(4):
        front.ledge(wall, TRIM, x0+.1+k*(w-.4)/3, .2, CLUB-.75, CLUB-.18, .85)
    rail(front, x0, w, CLUB, 1.2)


def rail(bay, x0, w, z, d):
    """Iron balcony railing on three sides."""
    def post(u, e):
        x, y, _ = bay.at(u, z, e)
        return x, y
    a, b, c, e = post(x0, 0), post(x0, d), post(x0+w, d), post(x0+w, 0)
    for p, q in ((a, b), (b, c), (c, e)):
        for face in (Bay(p, q), Bay(q, p)):
            for h in (.1, .55, .95):
                face.panel(trim, DARK, 0, face.width, z+h, z+h+.05, .015)
            n = max(2, round(face.width/.16))
            for k in range(n+1):
                face.panel(trim, DARK, face.width*k/n-.012, .024, z, z+.95, .012)


def entry(bay, h, depth):
    xc, w, lo, spring, rise = h
    path = outline(xc, w, lo, spring, rise, 6)
    pane(wall, shade(TIMBER, .7), bay, path, depth)
    for s in (0, 1):
        u = xc-w/2+.06+s*w/2
        bay.panel(wall, TIMBER, u, w/2-.1, lo+.05, spring-.45, depth+.03)
        bay.panel(lamps, 'a98d62', u+.13, w/2-.36, lo+1.05, spring-.6, depth+.05)
        bay.panel(wall, shade(TIMBER, .8), u+.13, w/2-.36, lo+.2, lo+.85, depth+.05)
    bay.panel(lamps, 'c3a370', xc-w/2+.08, w-.16, spring-.36, spring-.04, depth+.04)
    for k in range(1, 4):
        bay.panel(trim, TRIM, xc-w/2+w*k/4-.02, .04, spring-.38, spring, depth+.05)


def annex():
    """Low entrance wing on the uphill end, on its own mapped outline."""
    x0, x1, y0, y1, top = W/2-.05, 16.9, -4.1, 5.4, CLUB+3.3
    plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(3):
        bay = Bay(plan[i], plan[i+1])
        m = bay.width/2
        door = [(m, 1.7, CLUB, CLUB+2.35, .4)] if i == 0 else []
        holes = [] if i == 0 else [(m+u, 1.05, CLUB+.8, CLUB+2.5, .4) for u in ((-3, 0, 3) if i == 1 else (-1.6, 1.6))]
        bay.panel(wall, shade(RUBBLE, .78), 0, bay.width, FOOT, CLUB-.25)
        rubble(bay, LOWER, CLUB-.25, [])
        pierced(wall, RENDER, bay, CLUB-.25, top, holes+door, depth=.28, n=6)
        bay.ledge(wall, TRIM, 0, bay.width, CLUB-.25, CLUB, .1)
        bay.ledge(wall, TRIM, 0, bay.width, top-.32, top-.12, .1)
        for h in holes:
            sash(bay, *h, rng.random() < .5)
        for h in door:
            entry(bay, h, -.22)
        for h in holes+door:
            surround(wall, TRIM, bay, *h, .16, .07, 6, h in holes)
    for y, flip in ((y0, False), (y1, True)):
        q = [(x0, y, top), (x1, y, top), (x0, y, top+.8)]
        wall.face(RENDER, q[::-1] if flip else q)
    q = [(x0, y0-.4, top+.85), (x1+.45, y0-.4, top-.02), (x1+.45, y1+.4, top-.02), (x0, y1+.4, top+.85)]
    slab(trim, TIN, q, .12)
    for k in range(1, 16):
        y = y0-.4+(y1-y0+.8)*k/16
        trim.face(shade(TIN, 1.22), [(x0, y-.025, top+.9), (x1+.45, y-.025, top+.03), (x1+.45, y+.025, top+.03), (x0, y+.025, top+.9)])


def porch():
    """Gabled timber porch, built along +X and then turned to the street."""
    marks = [len(m.vertices) for m in (wall, trim, lamps)]
    x0, x1, h = W/2, W/2+2.5, CLUB+3.05
    solid(wall, shade(RUBBLE, 1.05), [(x0, -2), (x1+.3, -2), (x1+.3, 2), (x0, 2)], FOOT, CLUB-.02)
    for k in range(3):
        wall.box(shade(RUBBLE, 1.12-.05*k), x1+.4+.3*k, 0, .7, 3.4+.12*k, FOOT+2, CLUB-.18-.16*k)
    for y in (-1.6, 1.6):
        for x in (x0+.15, x1):
            wall.box(TRIM, x, y, .2, .2, CLUB, h)
            wall.box(TRIM, x, y, .32, .32, CLUB, CLUB+.22)
            wall.box(TRIM, x, y, .32, .32, h-.16, h)
    for y in (-1.6, 1.6):
        wall.box(TRIM, (x0+x1)/2, y, x1-x0+.2, .18, h, h+.24)
        for k in range(8):
            wall.box(TRIM, x0+.35+k*.28, y, .05, .05, CLUB+.1, CLUB+.85)
        wall.box(TRIM, (x0+x1)/2, y, x1-x0, .1, CLUB+.85, CLUB+.93)
    wall.box(TRIM, x1, 0, .18, 3.4, h, h+.24)
    end = Bay((x1+.05, -1.75), (x1+.05, 1.75))
    wall.face(RENDER, [end.at(0, h+.24), end.at(3.5, h+.24), end.at(1.75, h+1.3)])
    top = h+1.36
    slab(trim, TIN, [(x0, -2.1, h+.12), (x1+.4, -2.1, h+.12), (x1+.4, 0, top), (x0, 0, top)], .1)
    slab(trim, TIN, [(x1+.4, 2.1, h+.12), (x0, 2.1, h+.12), (x0, 0, top), (x1+.4, 0, top)], .1)
    lamps.box('e2c790', x0+1.2, 0, .3, .3, h-.3, h+.02)
    for mat, first in zip((wall, trim, lamps), marks):
        mat.vertices[first:] = [(13.4+y, -4.1-(x-W/2), z) for x, y, z in mat.vertices[first:]]


def roof():
    """Painted tin hipped roof with standing seams, front gable and stacks."""
    a, b, r = W/2+.55, D/2+.55, W/2-6.2
    P = [(-a, -b, EAVE), (a, -b, EAVE), (a, b, EAVE), (-a, b, EAVE)]
    L, R = (-r, 0, RIDGE), (r, 0, RIDGE)
    for q in ([P[0], P[1], R, L], [P[1], P[2], R], [P[2], P[3], L, R], [P[3], P[0], L]):
        trim.face([shade(TIN, .9)]*2+[shade(TIN, 1.05)]*(len(q)-2), q)
    trim.face(shade(TRIM, .6), P[::-1])
    edge = [Bay(P[i][:2], P[(i+1) % 4][:2]) for i in range(4)]
    for bay in edge:
        bay.panel(trim, TRIM, 0, bay.width, EAVE-.22, EAVE+.02, .01)
        bay.panel(trim, TRIM, 0, bay.width, EAVE-.22, EAVE+.02, .01)
    # Raised seams follow each slope up to the hip or the ridge.
    def seam(p, q, wide):
        n = [(-wide[0], -wide[1]), (wide[0], wide[1])]
        lo = [(p[0]+u, p[1]+v, p[2]+.05) for u, v in n]
        hi = [(q[0]+u, q[1]+v, q[2]+.05) for u, v in reversed(n)]
        trim.face(shade(TIN, 1.22), lo+hi)
    for k in range(1, 38):
        x = -a+2*a*k/38
        t = min(1, (a-abs(x))/(a-r))
        for s in (-1, 1):
            seam((x, s*b, EAVE), (x, s*b*(1-t), EAVE+(RIDGE-EAVE)*t), (-.025*s, 0))
    for k in range(1, 26):
        y = -b+2*b*k/26
        t = 1-abs(y)/b
        for s in (-1, 1):
            seam((s*a, y, EAVE), (s*(a-(a-r)*t), y, EAVE+(RIDGE-EAVE)*t), (0, .025*s))
    trim.box(shade(TIN, 1.2), 0, 0, 2*r+.2, .26, RIDGE-.04, RIDGE+.1)
    # Central gable over the balcony.
    y, h = -D/2-.02, RIDGE-.65
    front = Bay((-2.6, y), (2.6, y))
    wall.face(RENDER, [front.at(0, EAVE-.05), front.at(5.2, EAVE-.05), front.at(2.6, h-.12)])
    back = b*(1-(h-EAVE)/(RIDGE-EAVE))
    slab(trim, TIN, [(-3.05, y-.5, EAVE-.05), (0, y-.5, h), (0, -back, h), (-3.05, -b+.1, EAVE)], .1)
    slab(trim, TIN, [(0, y-.5, h), (3.05, y-.5, EAVE-.05), (3.05, -b+.1, EAVE), (0, -back, h)], .1)
    hole = (2.6, .9, EAVE+.55, EAVE+1.35, 1)
    pane(lamps, 'a08259', front, outline(*hole, 8), .02)
    surround(wall, TRIM, front, *hole, .14, .08)
    front.panel(trim, TRIM, 2.575, .05, EAVE+.55, EAVE+1.8, .04)
    front.panel(trim, TRIM, 2.15, .9, EAVE+1.3, EAVE+1.35, .04)
    for x, y in ((-5.2, 2.6), (5.2, 2.6)):
        wall.box('8c5445', x, y, .95, .7, EAVE+1, RIDGE+.6)
        wall.box(TRIM, x, y, 1.12, .86, RIDGE+.6, RIDGE+.75)
        for u in (-.22, .22):
            wall.box('6f4438', x+u, y, .24, .24, RIDGE+.75, RIDGE+1.1)
    for s in (-1, 1):
        for y in (-D/2-.1, D/2+.1):
            trim.box(shade(TRIM, .85), s*(W/2-.4), y, .11, .11, FOOT+2.5, EAVE-.1)


def build():
    global wall, trim, lamps, rng
    start()
    wall = Finish('Render, stone and timber', .85, 0)
    trim = Finish('Painted tin, sash and iron', .52, .12)
    lamps = Finish('Club room glow', .45, .02, (.6, .4, .2))
    rng = Random(1901)
    body()
    annex()
    porch()
    roof()
    for finish in (wall, trim, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-jemulpo-club.glb')
