"""Namyangju City Hall, first office in Geumgok-dong.

Metres, X east, Y north, origin in the front of the main building. Long office
slab with a round bay behind, a shorter slab in front, round stair towers,
curved porch screen with a drum, council building with a turned square, and
the turned hall in the west. Plans, roofs and the covered bridge follow a
satellite view and public map outlines. Storeys, wall colours, windows and
lighting are estimates, heights are judged from shadows.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_anyang_city_hall import pane
from gen_hero_hanam_city_hall import parapet, stair, windows
from gen_hero_hanam_union_tower import bars, hoop, loop, ring
from gen_hero_suwon_station import Kit

BODY, BODY2, TRIM, JOINT, GREY, DARK = 'cbb89f', 'c1ad93', 'e4e0d6', 'a08f7a', 'a7abaa', '333d42'
TEAL, TAN, RED, WHITE = '6fa794', 'b3a993', 'b06a5c', 'eceae3'
BASE, FL, Y0, TOP = -9.5, 4, .7, 20.7


def q(px, py):
    """Main building, from a view of 10 px a metre."""
    return ((px-600)/10-.8, (py-600)/10-3)


def w(px, py):
    """Western hall, lower and so less displaced."""
    return ((px-600)/10-.8, (py-600)/10-2)


def e(px, py):
    """Council building, from its own view."""
    return ((px-600)/13.33+73.2, (py-600)/13.33+11.8)


def pts(f, *p):
    return [f(*a) for a in p]


REAR = pts(q, (1085, 440), (1122, 262), (1000, 292), (800, 348), (728, 368), (690, 362), (640, 366), (590, 385), (552, 418), (480, 438), (275, 494), (150, 530), (222, 582), (300, 655))
FRONT = pts(q, (300, 655), (440, 690), (540, 664), (890, 576), (950, 560), (1000, 470))
PODIUM = pts(e, (135, 275), (505, 160), (530, 240), (578, 230), (612, 362), (510, 390), (300, 440), (262, 335), (150, 365))
WING = pts(e, (510, 408), (640, 372), (690, 460), (760, 712), (608, 768), (545, 700), (400, 560), (300, 445))
SQUARE = pts(e, (362, 445), (610, 585), (468, 830), (222, 688))
ROOF = pts(e, (302, 550), (438, 517), (555, 590), (520, 733), (360, 770))
HALL = pts(w, (262, 765), (500, 880), (360, 1130), (135, 995))
HEX = pts(w, (172, 975), (235, 862), (302, 840), (392, 888), (415, 985), (366, 1055), (290, 1066), (180, 1008))


def plinth(k, bays, y, west=None):
    """Stone foot down to the sloping ground, with a basement row on tall parts."""
    for b in bays:
        b.ledge(k.s, 'a59b8c', 0, b.width, BASE, y+.42, .15)
        x = (b.start.x+b.start.x+b.u.x*b.width)/2
        if west is not None and x < west and b.width > 6:
            n = round(b.width/3.8)
            du = b.width/n
            for i in range(n):
                pane(k, b, i*du+.7, du-1.4, y-2.9, y-1, .18, .3)
                b.panel(k.s, TRIM, i*du+.55, du-1.1, y-3.05, y-2.9, .2)


def main(k):
    bays = k.mass(k.s, BODY, REAR, BASE, TOP)
    k.mass(k.s, TEAL, REAR, TOP-.2, TOP+.04)
    f = k.mass(k.s, BODY, FRONT, BASE, TOP)
    k.mass(k.s, '7db09d', FRONT, TOP-.2, TOP+.05)
    seam = lambda b: abs(b.width-hypot(70, 18.5)) < 1.5
    rear = [b for b in bays if b.width < 75]
    front = [b for b in f if b.width < 65]
    plinth(k, rear+front, Y0, -12)
    for b in rear+front:
        if b.width > 2.5:
            windows(k, b, Y0, 5, FL, 4 if b in front else 5.2, .9, .2, b in front, BODY)
    parapet(k, rear+front, TOP, .9)
    # Raised roof blocks and the wells between them.
    for p, c, h in ((((280, 510), (480, 455), (512, 560), (300, 620)), TAN, 3.2), (((800, 368), (1000, 312), (1030, 425), (822, 480)), TAN, 3.2),
                    (((735, 380), (798, 364), (820, 474), (755, 495)), RED, 1.2)):
        b = k.mass(k.s, BODY2, pts(q, *p), TOP, TOP+h)
        k.mass(k.s, c, pts(q, *p), TOP+h-.2, TOP+h+.04)
        for s in b:
            s.ledge(k.s, TRIM, 0, s.width, TOP+h-.3, TOP+h+.25, .12)
            if h > 2 and s.width > 15:
                n = round(s.width/3.6)
                for i in range(n):
                    pane(k, s, i*s.width/n+.6, s.width/n-1.2, TOP+1, TOP+2.4, .04)
    k.mass(k.g, '3f6660', pts(q, (488, 445), (540, 430), (556, 535), (512, 545)), TOP, TOP+.1)
    for px, py, a, d, h in ((690, 400, 1.8, 3, 1.3), (605, 515, 1.2, 2, 1), (1040, 310, 3, 1.6, 1.4), (505, 630, 6, 1.6, 1.2), (540, 505, 1.6, 2, 1.5), (640, 385, 1.4, 1, .8)):
        x, z = q(px, py)
        k.box(k.s, GREY, x, x+a, z, z+d, TOP, TOP+h)
    # Free standing slanted wall at the east end.
    a, b, c, d = pts(q, (1140, 225), (1132, 258), (1096, 356), (1086, 350))
    k.mass(k.s, WHITE, [a, b, c, d], BASE, TOP+2.6)
    for px, py, r in ((265, 640, 3.3), (435, 660, 2.9), (950, 520, 2.9), (1075, 420, 3.2)):
        stair(k, *q(px, py), r, TOP+1.9, (BODY, BODY2), BASE)


def arc(p0, p1, sag, n):
    """Points of a shallow arc bulging to the south."""
    (ax, az), (bx, bz) = p0, p1
    d = hypot(bx-ax, bz-az)
    nx, nz = -(bz-az)/d, (bx-ax)/d
    return [(ax+(bx-ax)*i/n+nx*sag*sin(pi*i/n), az+(bz-az)*i/n+nz*sag*sin(pi*i/n)) for i in range(n+1)]


def porch(k):
    """Curved screen in front of the main doors, glass roof and drum."""
    p0, p1 = q(535, 672), q(892, 578)
    n = 14
    out = arc(p0, p1, 6.4, n)
    inn = arc(p0, p1, 5.6, n)
    for i in range(n):
        lo = 6.2 if 2 <= i <= n-3 else BASE
        k.mass(k.s, WHITE, [out[i], out[i+1], inn[i+1], inn[i]], lo, 9.4)
        b = k.edge(out[i], out[i+1])
        b.panel(k.s, JOINT, 0, .04, lo, 9.4, .02)
        if 2 <= i <= n-3:
            b.panel(k.l, 'd9c9a4', .2, b.width-.4, 6.3, 6.45, .03)
    for i in range(2, n-1, 2):
        x, z = [(a+b)/2 for a, b in zip(out[i], inn[i])]
        c = loop(x, -z, lambda t: .38, 10)
        ring(k.s, TRIM, c, c, BASE, 6.2)
        k.box(k.s, 'a59b8c', x-.55, x+.55, z-.55, z+.55, BASE, .7)
    m = [a for a in inn]
    k.mass(k.s, WHITE, m, 7, 7.4)
    for i in range(1, n-1):
        a, b = m[i], m[i+1]
        base = lambda t: (p0[0]+(p1[0]-p0[0])*t, p0[1]+(p1[1]-p0[1])*t)
        c, d = base((i+1)/n), base(i/n)
        g = [(d[0], -d[1], 7.46), (a[0]*.93+d[0]*.07, -(a[1]*.93+d[1]*.07), 7.46), (b[0]*.93+c[0]*.07, -(b[1]*.93+c[1]*.07), 7.46), (c[0], -c[1], 7.46)]
        k.g.face(k.rng.choice(('4d6670', '587480', '466069')), g)
        bar = [g[0], g[1], tuple(u+(v-u)*.08 for u, v in zip(g[1], g[2])), tuple(u+(v-u)*.08 for u, v in zip(g[0], g[3]))]
        k.s.face(TRIM, [(x, y, h+.05) for x, y, h in bar])
    # Steps and paving, then the glazed doors in the drum.
    for i, d in enumerate((1.4, 1, .6)):
        p = arc(p0, p1, 6.4+d, n)
        k.mass(k.s, ('b3ab9d', 'bdb5a7', 'c6beb0')[i], p, BASE, Y0-.45+.15*i)
    x, z = q(705, 615)
    drum = loop(x, -z, lambda t: 5.6, 24)
    ring(k.s, BODY, drum, drum, TOP-1, TOP+3)
    hoop(k, TRIM, drum, TOP+2.7, TOP+3.1, .3)
    k.s.face('cdbfa6', [(*p, TOP+3) for p in drum])
    south = [i for i in range(24) if 12 <= i < 24]
    for lo, hi in ((Y0, 3.4), (3.7, 6.8), (8, 11.6), (12, 15.6), (16, 19.4)):
        for i in south:
            m = k.l if lo < 7 or i % 5 == 0 else k.g
            m.face('a59c84' if m is k.l else ('4d6269', '586d73')[i % 2], [(*drum[i], lo), (*drum[(i+1) % 24], lo), (*drum[(i+1) % 24], hi), (*drum[i], hi)])
        g = loop(x, -z, lambda t: 5.66, 24)
        for i in south:
            k.s.face(TRIM, [(*g[i], hi), (*g[(i+1) % 24], hi), (*g[(i+1) % 24], hi+.6), (*g[i], hi+.6)])
    bars(k, TRIM, drum, drum, Y0, TOP, .16, .1, 1, lambda i: i in south)
    k.mass(k.s, BODY, [(a, -b) for a, b in drum], BASE, Y0)


def council(k):
    y = -1.5
    b = k.mass(k.s, BODY, PODIUM, BASE, 11)
    k.mass(k.s, GREY, PODIUM, 10.8, 11.04)
    plinth(k, b, y)
    for s in b:
        if s.width > 6:
            windows(k, s, y, 3, FL, 4.8, .9, .2, False, BODY)
    parapet(k, b, 11, .8)
    # Solar field in two parts with rows turned along the wing.
    for x0, y0, x1, y1, dx, dy, cols, rows in ((145, 290, 495, 185, 10, 48, 13, 3), (305, 385, 580, 292, 12, 66, 10, 4)):
        for r in range(rows):
            for c in range(cols):
                a = [x0+(x1-x0)*c/cols+dx*r/rows, y0+(y1-y0)*c/cols+dy*r/rows]
                s = [(x1-x0)/cols*.93, (y1-y0)/cols*.93]
                d = [dx/rows*.85, dy/rows*.85]
                p = [e(a[0]+d[0], a[1]+d[1]), e(a[0]+d[0]+s[0], a[1]+d[1]+s[1]), e(a[0]+s[0], a[1]+s[1]), e(*a)]
                k.g.face(k.rng.choice(('26313d', '2b3745', '222c37')), [(u, -v, h) for (u, v), h in zip(p, (11.5, 11.5, 11.95, 11.95))])
    b = k.mass(k.s, BODY, WING, BASE, 11)
    k.mass(k.s, TEAL, WING, 10.8, 11.05)
    plinth(k, b, y)
    for s in b[1:5]:
        if s.width > 6:
            windows(k, s, y, 3, FL, 4.8, .9, .2, False, BODY)
    parapet(k, b, 11, .8)
    for p in (((655, 380), (680, 372), (692, 440), (672, 450)), ((720, 635), (742, 628), (765, 705), (742, 715)), ((600, 640), (650, 620), (675, 700), (620, 715))):
        k.mass(k.s, BODY2, pts(e, *p), 11 if p[0][0] < 640 else BASE, 12.4 if p[0][0] < 640 else 8.6)
    turned(k, SQUARE, ROOF, y, 12.6, 16, True)
    k.mass(k.s, BODY2, pts(e, (158, 375), (205, 352), (222, 485), (190, 502)), BASE, 7)
    stair(k, *e(232, 530), 2.7, 13.5, (BODY, BODY2), BASE)
    stair(k, *e(308, 818), 2.8, 13.5, (BODY, BODY2), BASE)


def turned(k, square, roof, y, low, high, slope):
    """Turned square with a many sided roof storey standing on it."""
    b = k.mass(k.s, BODY, square, BASE, low)
    k.mass(k.s, TEAL, square, low-.2, low+.03)
    plinth(k, b, y)
    for s in b:
        windows(k, s, y, 3, (low-y-.6)/3, 4.6, .9, .25, False, BODY)
    parapet(k, b, low, .5)
    r = k.mass(k.s, BODY2, roof, low, high)
    k.mass(k.s, TEAL, roof, high-.2, high+.04)
    parapet(k, r, high, .5, .25)
    for s in r:
        n = max(1, round(s.width/2.2))
        for i in range(n):
            pane(k, s, i*s.width/n+.2, s.width/n-.4, low+.9, high-.9, .04, .3)
    if slope:
        # Dark glazed slopes fill the corners between the square and the roof.
        for s in b:
            m = s.at(s.width/2, low+.5, -.2)
            near = sorted(roof, key=lambda p: hypot(p[0]-m[0], -p[1]-m[1]))[:2]
            near = [(x, -z) for x, z in near]
            if (near[1][0]-near[0][0])*s.u.x+(near[1][1]-near[0][1])*s.u.y < 0:
                near.reverse()
            p = [s.at(.3, low+.5, -.25), s.at(s.width-.3, low+.5, -.25), (*near[1], high-.6), (*near[0], high-.6)]
            k.g.face('4b5f55', p)
            for t in range(1, 8):
                u = [a+(c-a)*t/8 for a, c in zip(p[0], p[1])]
                v = [a+(c-a)*t/8 for a, c in zip(p[3], p[2])]
                k.s.face('c9cfca', [(u[0], u[1], u[2]+.05), (u[0]+s.u.x*.12, u[1]+s.u.y*.12, u[2]+.05), (v[0]+s.u.x*.12, v[1]+s.u.y*.12, v[2]+.05), (v[0], v[1], v[2]+.05)])


def hall(k):
    y = -4.5
    turned(k, HALL, HEX, y, 7.5, 10.8, False)
    for p in (((358, 868), (395, 838), (408, 880), (372, 895)), ((205, 1050), (275, 1085), (270, 1110), (212, 1085))):
        k.mass(k.s, BODY2, pts(w, *p), BASE, 8.6 if p[0][0] > 300 else -1.5)
    stair(k, *w(405, 815), 3, 9.4, (BODY, BODY2), BASE)
    stair(k, *w(465, 1025), 2.7, 9.4, (BODY, BODY2), BASE)
    # Foyer doors to the plaza in the east.
    s = k.edge(HALL[2], HALL[1])
    for i in range(5):
        s.panel(k.l, 'a59c84', 10+i*1.7, 1.6, y+.1, y+2.7, .34)
    s.ledge(k.s, WHITE, 9.2, 10.2, y+3, y+3.4, 2.6)


def bridge(k):
    """Covered walk from the western annex."""
    a, b, c = w(28, 805), w(338, 712), w(335, 655)
    lo, hi = -.6, 2.4
    for p, r in ((a, b), (b, c)):
        d = hypot(r[0]-p[0], r[1]-p[1])
        ux, uz = (r[0]-p[0])/d, (r[1]-p[1])/d
        s = lambda v, u0=0, u1=d: [(p[0]+ux*u0-uz*v, p[1]+uz*u0+ux*v), (p[0]+ux*u1-uz*v, p[1]+uz*u1+ux*v)]
        f = lambda v0, v1: s(v0)+s(v1)[::-1]
        k.mass(k.s, TRIM, f(-1.5, 1.5), lo-.5, lo)
        k.mass(k.s, 'dfe3e1', f(-1.8, 1.8), hi+.4, hi+.65)
        for v in (-1.4, 1.4):
            x = s(v)
            for t in ([x[::-1]] if v < 0 else [x]):
                g = k.edge(*t)
                n = round(d/2.4)
                g.panel(k.g, '6b828a', 0, d, lo, hi+.4)
                for i in range(n+1):
                    g.panel(k.s, TRIM, min(i*d/n, d-.12), .12, lo, hi+.4, .03)
                g.panel(k.s, TRIM, 0, d, lo+1, lo+1.1, .03)
        for u in range(5, int(d), 9):
            m = s(0, u, u+.5)
            k.box(k.s, BODY2, m[0][0]-.3, m[0][0]+.3, m[0][1]-.3, m[0][1]+.3, BASE, lo-.5)


if __name__ == '__main__':
    k = Kit('City hall', 1995, (.76, .6, .38))
    main(k)
    porch(k)
    council(k)
    hall(k)
    bridge(k)
    k.save('namyangju-city-hall')
