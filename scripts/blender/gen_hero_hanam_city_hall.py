"""Hanam City Hall: spindle shaped main building with a curved front.

Metres, X east, Y north, origin in the middle of the main building. Plan,
white lens shaped roof over the front, round stair towers at both tips, glass
domes, green terraces, stepped rear wing and the round council hall follow a
satellite view and public map outlines. The storey pattern, the materials of
the walls, doors and lighting are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_anyang_city_hall import pane
from gen_hero_hanam_union_tower import bars, grow, hoop, loop, ring
from gen_hero_suwon_station import Kit

BODY, BODY2, TRIM, JOINT, GREY, DARK = 'd8d3c7', 'cfcabd', 'e6e4dc', 'aeaaa0', 'a7abaa', '333d42'
WHITE, TAN, GREEN, SOIL, PAVE = 'eceeea', 'cdbfa6', '6f9a6c', '9a7a5e', 'b9b3a7'
BASE, FL, DECK, HIGH = -5, 3.9, 15.6, 19.4
SHIFT = 1.3


def q(px, py):
    return ((px-600)/14.29, (py-600)/14.29-SHIFT)


def line(*pts):
    return [q(*p) for p in pts]


REAR = line((230, 195), (375, 288), (470, 372), (560, 456), (660, 550), (760, 650), (860, 765), (950, 890), (1035, 1020))
FRONT = line((155, 480), (178, 548), (215, 625), (270, 700), (335, 775), (410, 850), (500, 925), (590, 990), (670, 1045), (745, 1090))
CHORD = line((155, 480), (212, 535), (285, 600), (355, 665), (430, 735), (505, 810), (575, 880), (635, 948), (690, 1015), (745, 1090))
CORE = line((310, 460), (432, 350), (560, 472), (660, 566), (760, 666), (884, 832), (780, 945), (690, 855), (592, 760), (580, 735), (535, 705), (490, 700), (430, 590))
PODIUM = line((178, 548), (128, 665), (150, 690), (20, 828), (32, 842), (110, 800), (200, 790), (205, 830), (235, 840), (290, 785), (300, 800),
              (285, 850), (305, 900), (345, 930), (420, 915), (430, 935), (405, 980), (405, 1060), (362, 1165), (372, 1178), (515, 1065), (530, 1085),
              (600, 1000), (500, 925), (410, 850), (335, 775), (270, 700), (215, 625))
COUNCIL = line((700, 312), (745, 265), (800, 217), (870, 200), (935, 210), (985, 243), (1018, 290), (1030, 345), (1025, 400), (1000, 445), (880, 550), (790, 462), (717, 362))


def windows(k, b, base, floors, fl=FL, bay=3.3, pier=.7, lit=.22, fins=True, wall=BODY):
    """Rows of windows between slim piers, with a projecting sill on every floor."""
    n = max(1, round(b.width/bay))
    du = b.width/n
    for f in range(floors):
        lo = base+f*fl
        for i in range(n):
            pane(k, b, i*du+pier/2, du-pier, lo+1, lo+2.95, .03, lit)
            if fins or wall == BODY:
                b.panel(k.s, 'c3c8c8', i*du+du/2-.04, .08, lo+1, lo+2.95, .06)
            b.panel(k.s, wall, i*du, du, lo+2.95, lo+fl+(.84 if f < floors-1 else 0), .012)
            for a in (i*du, (i+1)*du-pier/2):
                b.panel(k.s, wall, a, pier/2, lo+1, lo+2.95, .012)
            if f == 0:
                b.panel(k.s, wall, i*du, du, lo+.4, lo+.84, .012)
        b.ledge(k.s, TRIM, 0, b.width, lo+.82, lo+1, .16)
        b.panel(k.s, JOINT, 0, b.width, lo+3.3, lo+3.36, .02)
    if fins:
        for i in range(n+1):
            b.ledge(k.s, TRIM, min(max(i*du-.2, 0), b.width-.4), .4, base+.5, base+floors*fl-.35, .28)


def parapet(k, bays, h, top=.9, out=.15):
    for b in bays:
        b.ledge(k.s, TRIM, 0, b.width, h-.35, h+top, out)
        k.s.face(JOINT, [b.at(b.width, h+top), b.at(0, h+top), b.at(0, h), b.at(b.width, h)])


def dome(k, x, z, r, h, rise=.55, n=16):
    """Glazed dome with white ribs on a low kerb."""
    base = loop(x, -z, lambda a: r, n)
    ring(k.s, WHITE, grow(base, .25), grow(base, .25), h, h+.5)
    ring(k.s, WHITE, grow(base, .25), base, h+.5, h+.5)
    last, lh = base, h+.5
    for j in range(1, 4):
        a = j*pi/6
        nxt, nh = loop(x, -z, lambda t: max(r*cos(a), .02), n), h+.5+r*rise*sin(a)
        ring(k.g, lambda i: k.rng.choice(('8fa9ae', '9cb4b7', '84a0a6')), last, nxt, lh, nh)
        bars(k, WHITE, last, nxt, lh, nh, .09, .04)
        if j < 3:
            hoop(k, WHITE, nxt, nh-.05, nh+.04, .06)
        last, lh = nxt, nh


def stair(k, x, z, r, h, tone=(BODY, BODY2), base=BASE):
    """Round stair tower with a window slit and an open cap."""
    p = loop(x, -z, lambda a: r, 20)
    ring(k.s, lambda i: tone[i % 2], p, p, base, h)
    for a in range(2, min(6, int(h/FL)+1), 2):
        g = grow(p, .02)
        ring(k.s, JOINT, g, g, a*FL-.6, a*FL-.54)
    for i in (1, 6, 11, 16):
        for f in range(min(5, int(h/FL))):
            g = grow(p, .04)
            m = k.l if (i+f) % 5 == 0 else k.g
            m.face('6f7c7d' if m is k.l else '43565e', [(*g[i], f*FL+1), (*g[i+1], f*FL+1), (*g[i+1], f*FL+3), (*g[i], f*FL+3)])
    hoop(k, TRIM, p, h-.5, h, .3)
    rim = grow(p, -.5)
    ring(k.s, TRIM, p, rim, h, h)
    ring(k.s, JOINT, rim[::-1], rim[::-1], h-.9, h)
    k.s.face(GREY, [(*a, h-.9) for a in rim])
    cap = loop(x, -z, lambda a: r*.38, 12)
    ring(k.s, WHITE, cap, cap, h-.9, h+.5)
    k.s.face(WHITE, [(*a, h+.5) for a in cap])


def main(k):
    ends = line((950, 1110), (895, 1062)), line((205, 335), (165, 262))
    plan = REAR+ends[0]+FRONT[::-1]+ends[1]
    k.mass(k.s, BODY, plan, BASE, DECK)
    k.mass(k.s, GREEN, plan, DECK-.2, DECK+.04)
    rear = [k.edge(b, a) for a, b in zip(REAR, REAR[1:])]
    for b in rear:
        windows(k, b, 0, 4)
        b.ledge(k.s, JOINT, 0, b.width, BASE, .5, .2)
    east = k.edge(ends[0][0], REAR[-1])
    west = k.edge(REAR[0], ends[1][1])
    for b in (east, west):
        windows(k, b, 0, 4, bay=3.6)
    parapet(k, rear+[east, west], DECK)
    # Curved front: ribbons of glass between pale belts.
    for a, b in zip(FRONT, FRONT[1:]):
        e = k.edge(a, b)
        n = max(2, round(e.width/2))
        du = e.width/n
        for f in range(4):
            lo = f*FL+(.35 if f == 0 else 1)
            for i in range(n):
                pane(k, e, i*du, du, lo, f*FL+3.1, .04, .3)
            e.ledge(k.s, TRIM, 0, e.width, f*FL+3.1, f*FL+3.35, .3)
            e.panel(k.s, WHITE, 0, e.width, f*FL+3.35, f*FL+4.92, .05)
            e.panel(k.s, 'b9c0c0', 0, e.width, lo+.85, lo+.92, .07)
        for i in range(n):
            e.panel(k.s, 'c9cecd', i*du, .1, .35, 15, .1)
    # Rear block one storey higher, around the bay with the dome.
    bays = k.mass(k.s, BODY, CORE, DECK, HIGH)
    k.mass(k.s, TAN, CORE, HIGH-.2, HIGH+.04)
    for b in bays:
        if b.width > 5:
            windows(k, b, DECK, 1, 3.7, 3.4, fins=False)
    parapet(k, bays, HIGH, .7)
    dome(k, *q(535, 712), 3.3, DECK)
    for px, py, w, d, h in ((470, 470, 5, 3, 1.8), (690, 800, 4, 2, 1.5), (720, 760, 5.5, 1.6, 1.2), (745, 712, 1.6, 1.6, 1), (610, 590, 1.6, 1.4, .9),
                            (560, 640, 1.2, 1.8, .8), (700, 695, 1, 2, 1.1)):
        x, z = q(px, py)
        k.box(k.s, GREY, x, x+w, z, z+d, HIGH, HIGH+h)
    # Roof yards: glazed well, plant, planted beds and brown decks.
    k.mass(k.s, DARK, line((345, 460), (432, 385), (475, 425), (390, 510)), HIGH, HIGH+.06)
    k.mass(k.g, '5f7f7c', line((735, 850), (825, 775), (875, 825), (775, 930)), HIGH, HIGH+.08)
    k.mass(k.s, SOIL, line((235, 215), (370, 300), (330, 345), (290, 420), (240, 330), (185, 262)), DECK, DECK+.1)
    k.mass(k.s, SOIL, line((850, 915), (905, 870), (1015, 1015), (950, 1085)), DECK, DECK+.1)
    k.mass(k.s, SOIL, line((330, 585), (450, 675), (500, 760), (570, 800), (635, 900), (600, 920), (500, 830), (400, 730), (300, 610)), DECK, DECK+.45)
    for px in (862, 880, 898):
        a, b = q(px, 885), q(px+50, 960)
        k.mass(k.s, GREY, [(a[0], a[1]), (a[0]+.35, a[1]-.2), (b[0]+.35, b[1]-.2), (b[0], b[1])], DECK+.5, DECK+.85)
    for px, py in ((285, 580), (655, 965)):
        x, z = q(px, py)
        k.mass(k.s, WHITE, [(x-2.6, z), (x, z-2.6), (x+2.6, z), (x, z+2.6)], DECK, 17.9)


def lens(k):
    """White vaulted roof between the straight chord and the curved front."""
    n = len(FRONT)
    out = [(x, -z) for x, z in FRONT]
    inn = [(x, -z) for x, z in CHORD]
    rim = []
    for i, (x, y) in enumerate(out):
        a, b = out[max(i-1, 0)], out[min(i+1, n-1)]
        s = hypot(b[0]-a[0], b[1]-a[1])
        d = .5+.7*sin(pi*i/(n-1))
        rim.append((x+(b[1]-a[1])/s*d, y-(b[0]-a[0])/s*d))
    rise = lambda i, t: 17+1.9*sin(pi*(.12+.8*t))*sin(pi*(.06+.88*i/(n-1)))**.6
    cut = [0, .2, .4, .6, .8, 1]
    at = lambda i, t: (rim[i][0]+(inn[i][0]-rim[i][0])*t, rim[i][1]+(inn[i][1]-rim[i][1])*t, rise(i, t))
    for i in range(n-1):
        for a, b in zip(cut, cut[1:]):
            k.s.face(('f2f3ef', 'eceeea')[i % 2], [at(i, a), at(i+1, a), at(i+1, b), at(i, b)])
        # Rolled front edge with a dark gutter line, lit soffit over the glass.
        p, r = at(i, 0), at(i+1, 0)
        k.s.face(WHITE, [(*p[:2], 16.1), (*r[:2], 16.1), r, p])
        k.s.face(DARK, [(p[0], p[1], p[2]+.03), (r[0], r[1], r[2]+.03), tuple(a+(b-a)*.06+.03*(j == 2) for j, (a, b) in enumerate(zip(r, at(i+1, 1)))),
                        tuple(a+(b-a)*.06+.03*(j == 2) for j, (a, b) in enumerate(zip(p, at(i, 1))))])
        k.s.face(TRIM, [(*out[i], 16.1), (*out[i+1], 16.1), (*r[:2], 16.1), (*p[:2], 16.1)])
        k.s.face(WHITE, [(*out[i], DECK-.1), (*out[i+1], DECK-.1), (*out[i+1], 16.1), (*out[i], 16.1)])
        u, v = at(i, 1), at(i+1, 1)
        k.s.face(BODY, [(*v[:2], DECK), (*u[:2], DECK), u, v])


def podium(k):
    h = 5
    bays = k.mass(k.s, BODY2, PODIUM, BASE, h)
    k.mass(k.s, '64915f', PODIUM, h-.2, h+.03)
    parapet(k, bays[:-5], h, .9, .12)
    for b in bays[:-5]:
        b.ledge(k.s, JOINT, 0, b.width, BASE, .45, .1)
        m = max(1, round(b.width/1.3))
        for i in range(m):
            b.panel(k.s, BODY2, i*b.width/m, b.width/m, .4, h-.3, .012)
        if b.width > 5.5:
            n = round((b.width-1)/2.7)
            du = (b.width-1)/n
            for i in range(n):
                pane(k, b, .5+i*du+.25, du-.5, 1, 3.4, .04, .4)
                b.ledge(k.s, TRIM, .5+i*du+.1, du-.2, .82, 1, .14)
    dome(k, *q(355, 862), 3.2, h)
    # Two square roof lights with white frames.
    for px, py in ((235, 705), (505, 985)):
        x, z = q(px, py)
        p = [(x-2.1, z), (x, z-2.1), (x+2.1, z), (x, z+2.1)]
        k.mass(k.s, WHITE, p, h, h+.7)
        c = [(a, -b, h+.7) for a, b in p][::-1]
        for a, b in zip(c, c[1:]+c[:1]):
            k.g.face(k.rng.choice(('8fa9ae', '9cb4b7')), [a, b, (x, -z, h+1.9)])
    # Main doors in the round bay below the dome.
    cx, cz = q(352, 925)

    def turned(mat, color, u0, u1, v0, v1, lo, hi):
        """Box in a frame turned to the plaza, u to the southeast."""
        c = .7071
        return k.mass(mat, color, [(cx+(u-v)*c, cz+(u+v)*c) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], lo, hi)

    turned(k.s, PAVE, -5.2, 5.2, 0, 7.4, BASE, .12)
    turned(k.s, WHITE, -4.8, 4.8, 0, 6.6, 3.5, 3.95)
    for u in (-4.2, 3.8):
        turned(k.s, TRIM, u, u+.4, 5.7, 6.1, BASE, 3.5)
    face = max(turned(k.s, GREY, -4, 4, -4, 2.6, BASE, 3.5), key=lambda b: b.out.y*-1-b.out.x)
    n = 5
    du = face.width/n
    for i in range(n):
        face.panel(k.l, 'a59c84', i*du+.06, du-.12, .2, 2.6, .04)
        face.panel(k.g, '566d77', i*du+.06, du-.12, 2.7, 3.4, .04)
    face.ledge(k.s, 'bfc5c6', 0, face.width, 2.58, 2.72, .12)
    # Slatted canopies over the steps at both ends of the front.
    for a, step, m in (((80, 612), (22, -11), 5), ((560, 1090), (13, -14), 5)):
        for i in range(m):
            x, z = q(a[0]+i*step[0], a[1]+i*step[1])
            k.mass(k.s, WHITE, [(x, z), (x+.5, z-.25), (x+2.6, z+3.2), (x+2.1, z+3.45)], 4.4, 4.75)
        for i in (0, m-1):
            x, z = q(a[0]+i*step[0], a[1]+i*step[1])
            for u, v in ((.1, .1), (2.1, 3)):
                k.box(k.s, TRIM, x+u, x+u+.25, z+v, z+v+.25, BASE, 4.4)


def council(k):
    """Round ended hall behind the main building and the low link to it."""
    link = line((585, 440), (650, 372), (720, 362), (880, 552), (860, 585), (785, 660))
    b0 = k.mass(k.s, BODY, link, BASE, 7.6)
    k.mass(k.s, GREY, link, 7.4, 7.64)
    parapet(k, b0, 7.6, .6)
    for b in b0:
        if b.width < 9:
            windows(k, b, 0, 2, 3.7, fins=False)
    h = 12
    bays = k.mass(k.s, BODY, COUNCIL, BASE, h)
    k.mass(k.s, 'eef0ea', COUNCIL, h-.2, h+.04)
    parapet(k, bays, h, .8, .3)
    for i, b in enumerate(bays):
        b.ledge(k.s, JOINT, 0, b.width, BASE, .5, .15)
        straight = b.width > 6
        windows(k, b, 0, 3 if straight else 1, FL, 2.8 if straight else 2.4, .8, .25, straight)
        if not straight:
            # Tall narrow glass between the ribs of the hall.
            n = 2
            for j in range(n):
                pane(k, b, b.width*(j+.5)/n-.4, .8, 5, 10.4, .04, .3)
            b.ledge(k.s, TRIM, 0, .5, .5, h-.4, .4)
    # Outer gallery along the southeast side.
    side = line((880, 602), (1045, 462), (1000, 440), (878, 552))
    g = k.mass(k.s, BODY2, side, BASE, 4.6)
    k.mass(k.s, 'a89f8c', side, 4.4, 4.64)
    parapet(k, g, 4.6, .7)
    windows(k, max(g, key=lambda b: b.width), 0, 1, bay=2.6, fins=False)
    for px, py in ((820, 300), (930, 420)):
        x, z = q(px, py)
        k.box(k.s, GREY, x, x+1.8, z, z+1.2, h, h+1)


if __name__ == '__main__':
    k = Kit('City hall', 1989, (.76, .6, .38))
    main(k)
    lens(k)
    stair(k, *q(143, 405), 3.2, 18.6)
    stair(k, *q(828, 1113), 3.1, 18.6)
    podium(k)
    council(k)
    k.save('hanam-city-hall')
