"""Former Incheon Post Office of 1923, Hang-dong. Run build-bespoke.mjs civic-incheon-central-post.

Metres. The rounded corner with the stone portal looks to -X -Y, onto the
crossing. The 28 m front (-Y) follows Jemullyang-ro and the 40 m side (-X)
follows Sinpo-ro. Brick walls under stone-like render, two granite courses,
square pilasters, narrow windows, a long cornice, five round columns over the
portal and two square roof blocks beside it are documented. Sizes of all
these parts, the bay count, colours and the rear are estimates.
"""
from math import cos, pi, sin

from civic_block_kit import Bay, Block, bays, rect, shade, solid

BASE, PLINTH, FLOOR2, EAVE, TOP = -4.5, 1.2, 5.9, 10.5, 12.1
RENDER, PALE, GRANITE, DARK = 'cbc3b2', 'd8d1c2', 'a7a39a', '4a4f4e'
CX, CY, R = -8, -14, 6
k = Block('Post office', 1923, (.62, .5, .32), .85)

DECK = '5a9a5e'


def arc(r, n=12, a0=pi, a1=1.5*pi):
    return [(CX+r*cos(a0+(a1-a0)*i/n), CY+r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]


# The satellite roof is about 24.5 m wide and 38 m long.
EAST, NORTH = 10.5, 18
PLAN = arc(R)+[(EAST, -20), (EAST, NORTH), (-14, NORTH)]


def drum(mat, color, x, y, r, lo, hi, n=12, taper=1.0):
    a = [(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n)) for i in range(n)]
    b = [(x+r*taper*cos(2*pi*i/n), y+r*taper*sin(2*pi*i/n)) for i in range(n)]
    for i in range(n):
        tone = shade(color, .9+.12*sin(2*pi*i/n+2.4))
        mat.face(tone, [(*a[i-1], lo), (*a[i], lo), (*b[i], hi), (*b[i-1], hi)])
    mat.face(color, [(*p, hi) for p in b])


def windows(bay, lo, h, sill, head, module, open, street):
    k.punched(bay, lo, 1, h, sill, head, module, open, RENDER, .42, .32, cross='e2ddd0')
    n = max(1, round(bay.width/module))
    m = bay.width/n
    for i in range(n):
        x = i*m+(m-open)/2
        # Transom, sill stone and a flat lintel.
        bay.panel(k.skin, 'e2ddd0', x, open, lo+head-.95, lo+head-.86, -.26)
        if street:
            bay.ledge(k.skin, GRANITE, x-.12, open+.24, lo+sill-.18, lo+sill, .16)
            bay.panel(k.skin, PALE, x-.12, open+.24, lo+head, lo+head+.3, .05)


def facade(bay, module, street):
    windows(bay, PLINTH, FLOOR2-PLINTH, .75, 3.7, module, 1.35, street)
    windows(bay, FLOOR2, EAVE-FLOOR2, .8, 3.6, module, 1.35, street)
    n = max(1, round(bay.width/module))
    m = bay.width/n
    if not street:
        bay.panel(k.skin, PALE, 0, bay.width, FLOOR2-.15, FLOOR2+.2, .06)
        return
    for i in range(n+1):
        # Giant square pilaster with base and cap.
        x = min(max(0, i*m-.36), bay.width-.72)
        bay.ledge(k.skin, PALE, x, .72, PLINTH, EAVE-.35, .38)
        bay.ledge(k.skin, PALE, x-.06, .84, EAVE-.75, EAVE-.35, .5)
        bay.ledge(k.skin, GRANITE, x-.06, .84, PLINTH, PLINTH+.4, .48)
        if i < n:
            # Sunk panel between the storeys.
            bay.panel(k.skin, shade(RENDER, .88), i*m+.75, m-1.5, FLOOR2-.55, FLOOR2+.35, .02)
    for i in range(int(bay.width/.8)):
        bay.ledge(k.skin, PALE, .2+.8*i, .36, EAVE+.02, EAVE+.3, .52)


def band(points, lo, hi, d, color):
    """Cornice around the street sides, mitred at the bends."""
    e = [Bay(a, b) for a, b in zip(points, points[1:])]
    out, loop = [], points[0] == points[-1]
    for i, p in enumerate(points):
        a, b = e[i-1 if i or loop else 0].out, e[i if i < len(e) else 0 if loop else -1].out
        q = d/(1+a.dot(b))
        out.append((p[0]+(a.x+b.x)*q, p[1]+(a.y+b.y)*q))
    for i in range(len(e)):
        k.skin.wall(out[i], out[i+1], lo, hi, color, color)
        k.skin.face(shade(color, 1.05), [(*out[i], hi), (*out[i+1], hi), (*points[i+1], hi), (*points[i], hi)])
        k.skin.face(shade(color, .6), [(*points[i], lo), (*points[i+1], lo), (*out[i+1], lo), (*out[i], lo)])


def body():
    ring = bays(PLAN)
    side = Bay((-14, NORTH), (-14, -9.4))
    front = Bay((-3.4, -20), (EAST, -20))
    facade(front, 2.9, True)
    facade(side, 2.94, True)
    facade(ring[13], 4, False)
    facade(ring[14], 4, False)
    street = [(EAST, NORTH), (-14, NORTH)]+arc(R)+[(EAST, -20), (EAST, NORTH)]
    band(street, BASE, .55, .34, GRANITE)
    band(street, .55, PLINTH, .24, shade(GRANITE, 1.07))
    band(street, EAVE-.35, EAVE, .2, PALE)
    for bay in ring:
        bay.panel(k.skin, RENDER, 0, bay.width, EAVE, TOP-.4)
    band(street, EAVE+.3, EAVE+.62, .85, PALE)
    band(street, EAVE+.62, EAVE+.78, 1, PALE)
    k.crown(PLAN, TOP-.4, .4, PALE, DECK, t=.45)
    # Light hipped roof over the former yard, against the east wall.
    x0, x1, y0, y1, e = -4.6, EAST-.1, -7.5, 15.4, TOP+.75
    solid(k.skin, 'c9c6bc', rect((x0+x1)/2, (y0+y1)/2, x1-x0-.7, y1-y0-.7), TOP-.4, e)
    xm, ya, yb, h = (x0+x1)/2-.3, y0+6.2, y1-8.2, TOP+3.5
    c = [(x0, y0, e), (x1, y0, e), (x1, y1, e), (x0, y1, e)]
    r0, r1 = (xm, ya, h), (xm, yb, h)
    n = 1
    mix = lambda p, q, t: tuple(p[i]+(q[i]-p[i])*t for i in range(3))
    for (a, b, q, p), tone in (((c[0], c[1], r0, r0), 'b4b1a8'), ((c[1], c[2], r1, r0), 'b9b6ad'),
                               ((c[2], c[3], r1, r1), 'c9c6bc'), ((c[3], c[0], r0, r1), 'd9d6cc')):
        for i in range(n):
            t, u = i/n, (i+1)/n
            pts = [mix(a, b, t), mix(a, b, u), mix(p, q, u), mix(p, q, t)]
            k.skin.face(shade(tone, 1-.04*(i % 2)), pts if p != q else pts[:3])
        k.skin.wall(b[:2], a[:2], e-.18, e, 'a09d94', 'a09d94')
        k.skin.wall(a[:2], b[:2], e-.18, e, 'e2dfd6', 'e2dfd6')
    # Pale caps on ridge and hips.
    for a, b in ((r0, r1), (c[0], r0), (c[1], r0), (c[2], r1), (c[3], r1)):
        dx, dy = a[1]-b[1], b[0]-a[0]
        m = .16/(dx*dx+dy*dy)**.5
        o = (dx*m, dy*m)
        k.skin.face('e8e5db', [(a[0]-o[0], a[1]-o[1], a[2]+.06), (a[0]+o[0], a[1]+o[1], a[2]+.06),
                               (b[0]+o[0], b[1]+o[1], b[2]+.06), (b[0]-o[0], b[1]-o[1], b[2]+.06)])
    # Green stair hatch with a pale lid, a tank and pipes on the deck.
    solid(k.skin, '6f9a72', rect(8.2, -14.4, 3, 3), TOP-.4, TOP+1.3)
    k.skin.box(PALE, 8.2, -14.4, 3.4, 3.4, TOP+1.3, TOP+1.5)
    k.skin.box('9fb0a4', 7.6, 16.6, 1.8, 1.2, TOP-.3, TOP+1)
    k.skin.box('7f8a80', 4.4, 16.8, .5, .5, TOP-.3, TOP+1.9)


def corner():
    # Upper hall: glass behind five free-standing round columns.
    outer, inner = arc(R), arc(R-1.15)
    for i in range(12):
        a, b = inner[i], inner[i+1]
        w = Bay(a, b)
        k.skin.wall(outer[i], outer[i+1], PLINTH, FLOOR2+.3, RENDER, RENDER)
        k.skin.face(PALE, [(*outer[i], FLOOR2+.3), (*outer[i+1], FLOOR2+.3), (*b, FLOOR2+.3), (*a, FLOOR2+.3)])
        k.pane(w, .08, w.width-.16, FLOOR2+.9, EAVE-.5, 0, .75, 0)
        w.panel(k.skin, RENDER, 0, w.width, FLOOR2+.3, FLOOR2+.9)
        w.panel(k.skin, 'e2ddd0', 0, .09, FLOOR2+.9, EAVE-.5, .02)
        w.panel(k.skin, 'e2ddd0', 0, w.width, FLOOR2+3, FLOOR2+3.09, .02)
        k.skin.face('8d877a', [(*a, EAVE-.35), (*b, EAVE-.35), (*outer[i+1], EAVE-.35), (*outer[i], EAVE-.35)])
        k.skin.wall(a, b, EAVE-.5, EAVE-.35, RENDER, RENDER)
    for i in range(5):
        t = pi*(1+(.09+.205*i)/2)
        x, y = CX+(R-.45)*cos(t), CY+(R-.45)*sin(t)
        k.skin.box(GRANITE, x, y, .86, .86, FLOOR2+.3, FLOOR2+.6)
        drum(k.skin, PALE, x, y, .34, FLOOR2+.6, EAVE-.62, 14, .88)
        k.skin.box(PALE, x, y, .84, .84, EAVE-.62, EAVE-.35)
    # Raised attic over the curve.
    top = arc(R-.15)+[(-8, -14)]
    solid(k.skin, RENDER, top, TOP, TOP+1.2)
    band(arc(R-.15), TOP+1, TOP+1.3, .3, PALE)
    k.skin.face(PALE, [(*p, TOP+1.31) for p in top])
    # Square blocks with low four-sided roofs left and right of the entrance.
    for x, y in ((-5.7, -18.1), (-12.1, -11.7)):
        plan = rect(x, y, 4.6, 4.6)
        solid(k.skin, RENDER, plan, PLINTH, 14)
        k.skin.box(GRANITE, x, y, 4.96, 4.96, BASE, PLINTH+.1)
        for bay in bays(plan):
            for z0, z1 in ((PLINTH+.75, PLINTH+3.7), (FLOOR2+.8, FLOOR2+3.6)):
                k.pane(bay, 1.55, 1.5, z0, z1, .02, .6, 0)
                bay.panel(k.skin, 'e2ddd0', 2.26, .09, z0, z1, .05)
                bay.panel(k.skin, 'e2ddd0', 1.55, 1.5, z1-.95, z1-.86, .05)
                bay.ledge(k.skin, GRANITE, 1.4, 1.8, z0-.18, z0, .18)
                bay.ledge(k.skin, PALE, 1.4, 1.8, z1, z1+.28, .14)
            for u in (0, 3.9):
                bay.ledge(k.skin, PALE, u, .7, PLINTH+.1, EAVE-.35, .2)
            bay.panel(k.skin, shade(RENDER, .86), 1.2, 2.2, 12.3, 13.3, .02)
            for u in (1.45, 2.15, 2.85):
                bay.panel(k.glass, DARK, u, .3, 12.4, 13.2, .04)
        k.skin.box(PALE, x, y, 5.9, 5.9, EAVE+.28, EAVE+.82)
        k.skin.box(PALE, x, y, 5.4, 5.4, 13.7, 14.05)
        e = rect(x, y, 5.4, 5.4)
        t = rect(x, y, 1.1, 1.1)
        for i in range(4):
            k.skin.face(['6b706c', '6b706c', '7f847e', '7f847e'],
                        [(*e[i], 14.05), (*e[(i+1) % 4], 14.05), (*t[(i+1) % 4], 15.7), (*t[i], 15.7)])
        k.skin.box(PALE, x, y, 1.3, 1.3, 15.7, 15.95)


def portal():
    s = 2**-.5
    out, u = (-s, -s), (s, -s)

    def at(a, d):
        return CX+out[0]*(R+d)+u[0]*a, CY+out[1]*(R+d)+u[1]*a

    def block(mat, color, a, w, d0, d1, lo, hi):
        plan = [at(a-w/2, d1), at(a+w/2, d1), at(a+w/2, d0), at(a-w/2, d0)]
        solid(mat, color, plan, lo, hi, bottom=True)
    # Stone jambs, deep lintel with level relief bands, then the slab on top.
    for a in (-2.2, 2.2):
        block(k.skin, GRANITE, a, 1.2, -1.2, 1.3, BASE, 4.6)
        x, y = at(a*.98, 1.85)
        k.skin.box(GRANITE, x, y, .9, .9, BASE, .95)
        drum(k.skin, 'b8b3a8', x, y, .36, .95, 4.3, 16, .9)
        k.skin.box('b8b3a8', x, y, .92, .92, 4.3, 4.6)
    block(k.skin, GRANITE, 0, 5.9, -1.2, 2.4, 4.6, 5.9)
    for z in (4.85, 5.15, 5.45):
        block(k.skin, 'bcb7ac', 0, 5.4, 2.3, 2.47, z, z+.14)
    block(k.skin, 'bcb7ac', 0, 6.3, -1.2, 2.7, 5.9, 6.12)
    door = Bay(at(-1.6, .2), at(1.6, .2))
    k.doors(door, .15, 2.9, 2.9, .5, .02, '3d3a34')
    door.panel(k.lamp, 'd8c79c', .1, 3, 3.75, 4.55, .02)
    for i in range(5):
        door.panel(k.skin, '3d3a34', .1+.72*i, .07, 3.75, 4.55, .05)
    block(k.lamp, 'efdcb0', 0, .5, .9, 1.4, 4.45, 4.59)
    for i in range(4):
        block(k.skin, shade('b3aea4', 1-.05*(i % 2)), 0, 6+.5*i, -1, 2.5+.38*i, BASE, .48-.16*i)
    # Lamps on the jambs and a plain red letter box on the pavement.
    for a in (-2.2, 2.2):
        block(k.skin, DARK, a, .16, 1.3, 1.5, 3.2, 3.3)
        block(k.lamp, 'f0e2bd', a, .3, 1.32, 1.6, 2.7, 3.2)
    x, y = at(5.4, 1.4)
    k.skin.box('9d3a30', x, y, .5, .45, .25, 1.35)
    k.skin.box('6f6c66', x, y, .3, .3, BASE, .25)
    k.skin.box('2f2f2e', x, y, .34, .47, 1.05, 1.12)


body()
corner()
portal()
back = bays(PLAN)[14]
k.doors(back, 12.6, 2.8, 2.5, .1, .2)
back.ledge(k.skin, 'b3aea4', 12, 4, BASE, .1, 1.6)
k.save('civic-incheon-central-post')
