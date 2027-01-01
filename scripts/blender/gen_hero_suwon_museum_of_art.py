"""Suwon Museum of Art on Haenggung plaza: low board-marked concrete, eave-like rim.

Metres, true orientation. Blender -y is the 75 m front on the plaza. The plan
follows the mapped outline. The roof follows a satellite picture: four planted
plots edged with pale copings, glazed joints between them, the smooth concrete
strip over the curved court side, the sunken stairs in the west plot and the
open slot behind the long front wall. Dark concrete cast in pine boards, a
passage between leaning walls, steps to a roof garden and an eave-like roof
edge are from published descriptions. Heights, the line of the passage,
windows and lamps are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

CX, CZ = -3, 29
BASE, SILL, DECK = -3.5, 4.6, 8.5
rng = Random(2015)
CONC = ['6f7170', '747675', '6a6c6c', '777876', '6d6f70']
EDGE, SOFFIT, FRAME, PAVE = '858784', '7d7e7b', '2f3638', 'a5a299'


def pt(x, z):
    return x-CX, CZ-z


# Map outline, metres east and south of the survey point, counterclockwise.
OUT = [pt(*p) for p in [(-38.7, 58.4), (-33.4, 58.4), (-33.4, 61.8), (26.4, 61.8), (26.4, 58.4), (34.5, 58.4),
                        (27.3, -4.1), (-1.1, .2), (-5, 4.1), (-5, 19.1), (-6.4, 23.3), (-9.7, 27), (-14.4, 29.2),
                        (-19.8, 30.2), (-19.9, 34), (-40.8, 37.1)]]
CORNERS = [pt(-39, 60), pt(34.5, 60), pt(27.3, -4.1)]
STAIR, LAND = pt(-33.4, 0)[0], pt(-14, 0)[0]
FRONT, GLASS = pt(0, 61.8)[1], pt(0, 58.4)[1]


def rim(p):
    """Roof edge height: level in the middle, lifted toward the free corners."""
    return DECK+1.05+sum(1.3*max(0, 1-hypot(p[0]-a, p[1]-b)/26)**2 for a, b in CORNERS)


def boards(bay, z0, z1, u0=0, u1=None, row=.62, depth=0):
    """Concrete cast in long boards: every lift has its own tone."""
    u1 = bay.width if u1 is None else u1
    n, m = max(1, round((z1-z0)/row)), max(1, round((u1-u0)/5.4))
    for i in range(m):
        shift = rng.randrange(5)
        for r in range(n):
            bay.panel(stone, CONC[(r*2+shift+rng.randrange(2)) % 5], u0+(u1-u0)*i/m, (u1-u0)/m,
                      z0+(z1-z0)*r/n, z0+(z1-z0)*(r+1)/n, depth)
        if i:
            bay.panel(stone, '565959', u0+(u1-u0)*i/m-.03, .06, z0, z1, depth+.012)


def glazing(bay, z0, z1, step=1.5, lit=.4, u0=0, u1=None, depth=0):
    u1 = bay.width if u1 is None else u1
    n = max(1, round((u1-u0)/step))
    w = (u1-u0)/n
    for i in range(n):
        on = rng.random() < lit
        tint = rng.choice(['3d5057', '455a61', '374a51', '4b6067'])
        bay.panel(glass, [tint]*2+['2a373c']*2, u0+w*i, w, z0, z1, depth)
        if on:
            bay.panel(glow, 'c9b78f', u0+w*i+.12, w-.24, z1-1.1, z1-.25, depth+.02)
        bay.panel(glass, FRAME, u0+w*i-.035, .07, z0, z1, depth+.06)
    for z in (z0, z1-.1):
        bay.panel(glass, FRAME, u0, u1-u0, z, z+.1, depth+.07)


def crown():
    """Upper concrete band. It leans outward and lifts at the corners."""
    n = len(OUT)
    ring = []
    for i, (a, b) in enumerate(zip(OUT, OUT[1:]+OUT[:1])):
        d = hypot(b[0]-a[0], b[1]-a[1])
        ring += [(a[0]+(b[0]-a[0])*k/m, a[1]+(b[1]-a[1])*k/m) for m in [max(1, round(d/4))] for k in range(m)]
    m = len(ring)

    def push(i, r):
        p, a, b = ring[i], ring[i-1], ring[(i+1) % m]
        if r == 0:
            return p
        nx = ny = 0
        for q, s in ((a, 1), (b, -1)):
            dx, dy = (p[0]-q[0])*s, (p[1]-q[1])*s
            l = hypot(dx, dy) or 1
            nx, ny = nx+dy/l, ny-dx/l
        l = nx*nx+ny*ny
        return p[0]+2*nx*r/l, p[1]+2*ny*r/l
    # Height share and lean of the courses.
    prof = [(0, 0), (.2, .02), (.4, .07), (.58, .17), (.74, .4), (.88, .75), (1, 1.2)]
    for i in range(m):
        j = (i+1) % m
        p, q = ring[i], ring[j]
        over_steps = p[1] < GLASS-.1 and q[1] < GLASS-.1 and max(p[0], q[0]) <= LAND+.6
        side = p[0] == q[0] and abs(p[0]-STAIR) < .1
        if over_steps or side:
            continue
        zp, zq = rim(p), rim(q)
        for (t0, r0), (t1, r1) in zip(prof, prof[1:]):
            h = lambda t, z: SILL+(z-SILL)*t
            stone.face(CONC[(i*2+int(t0*10)) % 5], [(*push(i, r0), h(t0, zp)), (*push(j, r0), h(t0, zq)),
                                                    (*push(j, r1), h(t1, zq)), (*push(i, r1), h(t1, zp))])
        a, b, c, d = push(i, 1.2), push(j, 1.2), push(j, .7), push(i, .7)
        stone.face(EDGE, [(*a, zp), (*b, zq), (*c, zq+.02), (*d, zp+.02)])
        stone.face('5f6262', [(*d, zp+.02), (*c, zq+.02), (*q, DECK), (*p, DECK)])
        stone.face('77766f', [(*p, DECK), (*q, DECK), (*push(j, -2.4), DECK+.01), (*push(i, -2.4), DECK+.01)])
    return ring


def lower():
    """Ground floor on both sides of the passage and the deep front recess."""
    w0, w1, e0, e1 = pt(1.5, 58.4), pt(-14.4, 29.2), pt(7.5, 58.4), pt(-8.4, 25.6)
    # Leaning passage walls: the head of each wall is farther out than its foot.
    for a, b, s in ((e0, e1, 1), (w1, w0, -1)):
        k = 8
        for i in range(k):
            for r in range(6):
                q = [(a[0]+(b[0]-a[0])*t+s*(1.3*h-.2), a[1]+(b[1]-a[1])*t, SILL*h)
                     for t, h in ((i/k, r/6), ((i+1)/k, r/6), ((i+1)/k, (r+1)/6), (i/k, (r+1)/6))]
                stone.face(CONC[(i+r*2+rng.randrange(2)) % 5], q[::-1])
        for i in (2, 5):
            t0, t1 = (i-.32)/k, (i+.32)/k
            q = [(a[0]+(b[0]-a[0])*t+s*(1.3*h-.2)-s*.04, a[1]+(b[1]-a[1])*t, SILL*h) for t, h in ((t0, .02), (t1, .02), (t1, .62), (t0, .62))]
            glow.face('cdbb94', q[::-1])
            for t in (t0, (t0+t1)/2, t1):
                x, y = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
                glass.box(FRAME, x+s*.2, y, .5, .1, 0, 2.9)
    stone.face(PAVE, [(*pt(.4, 62.4), .04), (*pt(8.6, 62.4), .04), (*pt(-7.8, 25.5), .04), (*pt(-15, 29), .04)])
    # Lamp strips in the passage soffit.
    for k in range(3):
        beam(glow, 'efe3c4', (*pt(2.7+2.2*k*.8, 60), SILL-.02), (*pt(-13+2.2*k*.8, 30), SILL-.02), .16, .05, (1, 2, 3))
    west = [w1, pt(-19.8, 30.2), pt(-19.9, 34), pt(-40.8, 37.1), pt(-38.7, 58.4), w0]
    for i, (a, b) in enumerate(zip(west, west[1:])):
        bay = Bay(a, b)
        boards(bay, BASE, SILL)
        if i == 2:
            glazing(bay, .3, 3.6, 1.6, .4, 3, 17, .03)
        if i == 3:
            glazing(bay, .2, 3.8, 1.6, .5, 4, 17, .03)
        if i == 4:
            glazing(bay, .1, SILL-.1, 1.55, .5, 26, bay.width-.6, .03)
    # The front ground floor in the east is all glass.
    front = Bay(e0, pt(26.4, 58.4))
    front.panel(stone, '55585a', 0, front.width, BASE, .1)
    glazing(front, .1, SILL, 1.55, .5)
    for u in (3.1, 6.2):
        front.panel(glass, 'b9a983', u-.05, .1, .1, 2.7, .09)
    front.panel(glass, FRAME, 1.55, 6.2, 2.7, 2.85, .09)
    east = [pt(26.4, 58.4), pt(34.5, 58.4), pt(27.3, -4.1), pt(-1.1, .2), pt(-5, 4.1), pt(-5, 19.1),
            pt(-6.4, 23.3), e1]
    for i, (a, b) in enumerate(zip(east, east[1:])):
        bay = Bay(a, b)
        if i in (4, 5, 6):
            bay.panel(stone, '55585a', 0, bay.width, BASE, .1)
            glazing(bay, .1, SILL, 1.5, .4)
        else:
            boards(bay, BASE, SILL)
        if i == 0:
            glazing(bay, .1, SILL-.3, 1.5, .8, .6, 7.6, .03)
        if i == 1:
            for u in range(8):
                glazing(bay, .6, 3.8, 1.3, .35, 4+7.2*u, 6.6+7.2*u, .03)
        if i == 2:
            bay.panel(glass, '4c5355', 5, 4.5, -1.6, 2.4, .04)
            for k in range(1, 7):
                bay.panel(glass, '3b4244', 5, 4.5, -1.6+.57*k, -1.54+.57*k, .06)
            glazing(bay, 0, 3, 1.5, .3, 14, 24, .03)
    # Soffit of the overhang and of the passage.
    stone.face(SOFFIT, [(*p, SILL) for p in (pt(-14, 58.4), pt(26.4, 58.4), pt(26.4, 61.8), pt(-14, 61.8))])
    stone.face(SOFFIT, [(*p, SILL-.005) for p in (pt(-15.8, 29), pt(-7, 25), pt(9, 58.4), pt(0, 58.4))])
    for i in range(10):
        x = pt(-2+2.9*i, 0)[0]
        glow.box('efe3c4', x, (FRONT+GLASS)/2, .3, .3, SILL-.05, SILL-.01)
    # Wall panels that carry the overhang, set across the front.
    for x in (-4.6, 11.4, 26.1):
        stone.box(CONC[1], pt(x, 0)[0], (FRONT+GLASS)/2+.1, .5, GLASS-FRONT-.3, BASE, SILL)
    solid(stone, PAVE, [pt(8.8, 62.6), pt(27, 62.6), pt(27, 58.4), pt(8.8, 58.4)][::1], BASE, .06)


def ascent():
    """Steps in the slot behind the long front wall, from the plaza to the roof garden."""
    n, run = 46, LAND-STAIR
    for i in range(n):
        z = DECK*(i+1)/(n+1)
        x = STAIR+run*(i+.5)/n
        stone.box('93938e' if i % 2 else '9a9a95', x, (FRONT+GLASS)/2, run/n+.01, GLASS-FRONT-.6, max(BASE, z-.6), z)
    # Outer wall, level with the roof edge all along.
    k = 12
    top = lambda t: rim((LAND, FRONT))
    for i in range(k):
        t0, t1 = i/k, (i+1)/k
        for r in range(9):
            q = [(STAIR+run*t, FRONT, BASE+(top(t)-BASE)*h) for t, h in ((t0, r/9), (t1, r/9), (t1, (r+1)/9), (t0, (r+1)/9))]
            stone.face(CONC[(i//2+2*r+rng.randrange(2)) % 5], q)
        a, b = STAIR+run*t0, STAIR+run*t1
        stone.face(EDGE, [(a, FRONT, top(t0)), (b, FRONT, top(t1)), (b, FRONT+.3, top(t1)), (a, FRONT+.3, top(t0))])
        stone.face(CONC[2], [(a, FRONT+.3, BASE), (b, FRONT+.3, BASE), (b, FRONT+.3, top(t1)), (a, FRONT+.3, top(t0))][::-1])
    stone.face(CONC[1], [(STAIR, FRONT, BASE), (STAIR, FRONT+.3, BASE), (STAIR, FRONT+.3, top(0)), (STAIR, FRONT, top(0))][::-1])
    # Lamp line and rail on the building side.
    for i in range(11):
        t = (i+.6)/11.4
        x, z = STAIR+run*t, DECK*t
        glow.box('efdcae', x, GLASS-.05, .55, .08, z+.35, z+.47)
    beam(glass, 'a9aba7', (STAIR, GLASS-.14, 1), (LAND, GLASS-.14, DECK+1), .06, .06)
    # Wall of the west block above the ground floor, seen behind the steps.
    bay = Bay((OUT[0][0], GLASS), (LAND+.2, GLASS))
    boards(bay, SILL, DECK+.1, 0, bay.width)


def windows():
    """Long upper window over the plaza, slots to the road, glass to the court."""
    south = Bay((LAND, FRONT), pt(26.4, 61.8))
    for u0, u1, lit in ((14, 25, .6), (27.2, 32.4, .4)):
        south.panel(stone, '55585a', u0-.2, u1-u0+.4, 5.05, 6.95, .06)
        glazing(south, 5.2, 6.8, 1.55, lit, u0, u1, .1)
    east = Bay(pt(34.5, 58.4), pt(27.3, -4.1))
    for u in (6, 9, 12, 30, 33, 36, 48, 51):
        glazing(east, 5, 6.7, 1.1, .4, u, u+1.1, .09)
    court = Bay(pt(-5, 4.1), pt(-5, 19.1))
    glazing(court, 5, 6.7, 1.5, .5, 1, 14, .09)


def at(x, y):
    """Point read off the picture, 10.9 pixels a metre, less the lean of the roof."""
    return (x-600)/10.9, max(GLASS+.15, (600-y)/10.9+1.6)


def inset(plan, d):
    out = []
    for a, p, b in zip(plan[-1:]+plan[:-1], plan, plan[1:]+plan[:1]):
        u, v = (p[0]-a[0], p[1]-a[1]), (b[0]-p[0], b[1]-p[1])
        l, m = hypot(*u), hypot(*v)
        n0, n1 = (-u[1]/l, u[0]/l), (-v[1]/m, v[0]/m)
        k = d/(1+n0[0]*n1[0]+n0[1]*n1[1])
        out.append((p[0]+(n0[0]+n1[0])*k, p[1]+(n0[1]+n1[1])*k))
    return out


def plot(plan, tones, patches):
    """Planted roof field inside a pale coping, with patches of gravel and low growth."""
    rim_z = DECK+.55
    inner = inset(plan, .42)
    n = len(plan)
    for i in range(n):
        a, b, c, d = plan[i], plan[(i+1) % n], inner[(i+1) % n], inner[i]
        stone.face('d8d6cd', [(*a, rim_z), (*b, rim_z), (*c, rim_z), (*d, rim_z)])
        stone.face('a9a79f', [(*a, DECK-1.4), (*b, DECK-1.4), (*b, rim_z), (*a, rim_z)])
        stone.face('8d8b84', [(*c, DECK), (*d, DECK), (*d, rim_z), (*c, rim_z)])
    stone.face(tones, [(*p, DECK+.2) for p in inner])
    for k, (x, y, rx, ry, c) in enumerate(patches):
        m, v = at(x, y)
        rx, ry = rx/10.9, ry/10.9
        w = [1, .86, 1.08, .9, 1.04, .82, 1.1, .92, .98]
        # Growth fades out toward the edge of each patch, gravel ends more sharply.
        base = '615739' if tones[0] != '6a4a3c' else '66513b'
        ring = [(m+rx*w[(i+k) % 9]*cos(2*pi*i/9), v+ry*w[(i*2+k) % 9]*sin(2*pi*i/9)) for i in range(9)]
        z, keep = DECK+.23+.006*k, .7 if c > '8' else 0
        core = [(m+(px-m)*keep, v+(py-v)*keep) for px, py in ring]
        for i in range(9):
            j = (i+1) % 9
            stone.face([base, base, c, c] if keep else [base, base, c], [(*ring[i], z), (*ring[j], z)]+([(*core[j], z), (*core[i], z)] if keep else [(m, v, z)]))
        if keep:
            stone.face(c, [(*p, z) for p in core])


def tufts(boxes, count):
    for x0, x1, y0, y1 in boxes:
        for _ in range(count):
            (px, py), r, h = at(rng.uniform(x0, x1), rng.uniform(y0, y1)), rng.uniform(.18, .4), rng.uniform(.15, .4)
            tone = rng.choice(['5d6b3c', '6d5038', '75653f', '4f5d35'])
            stone.face(tone, [(px-r, py-r*.6, DECK+.2), (px+r, py-r*.6, DECK+.2), (px, py, DECK+.2+h)])
            stone.face(tone, [(px+r, py+r*.6, DECK+.2), (px-r, py+r*.6, DECK+.2), (px, py, DECK+.2+h)])


def joint(a, b, c, d, n, lit):
    """Glazed joint between two plots, with thin bars across."""
    for i in range(n):
        t, u = i/n, (i+1)/n
        mix = lambda p, r, k: (p[0]+(r[0]-p[0])*k, p[1]+(r[1]-p[1])*k)
        f = [mix(a, b, t), mix(a, b, u), mix(d, c, u), mix(d, c, t)]
        on = rng.random() < lit
        (glow if on else glass).face('b9b195' if on else rng.choice(['4a5a5f', '3f4e54', '55666b']), [(*p, DECK-.25) for p in f])
        beam(glass, 'c9cac5', (*f[0], DECK-.1), (*f[3], DECK-.1), .12, .12, (0, 1, 3), False)


def roof(ring):
    # Clockwise in the picture is counterclockwise here once the list is turned.
    P = lambda *pts: [at(*p) for p in pts][::-1]
    red, green, olive, gravel = '6a4a3c', '5a6439', '5f5a3a', 'aea390'
    plot(P((608, 318), (922, 283), (948, 574), (608, 618)), [red, '6b5a3e', green, '665440'],
         ((775, 390, 62, 44, gravel), (690, 460, 60, 60, '6c4d3c'), (850, 470, 80, 55, '55623a'), (690, 560, 70, 22, 'a59b88'), (850, 340, 50, 24, '6f503e'), (640, 370, 26, 40, '754f3f')))
    plot(P((622, 652), (950, 608), (1004, 958), (706, 958)), [green, red, '6b5a3e', olive],
         ((720, 850, 55, 60, gravel), (940, 850, 62, 48, gravel), (840, 860, 50, 90, '633f36'), (880, 690, 70, 50, '6b4136'), (770, 740, 80, 45, '5e6038'), (670, 700, 30, 32, '6a4338')))
    plot(P((408, 692), (590, 655), (676, 950), (410, 948)), [olive, green, green, red],
         ((470, 810, 48, 40, '55663a'), (610, 780, 44, 80, '586539'), (510, 910, 95, 26, '6f4a3d'), (540, 700, 50, 24, '667043'), (450, 745, 36, 16, 'a59e90')))
    plot(P((182, 704), (390, 676), (388, 940), (198, 938)), [green, olive, '5d6a3c', red],
         ((290, 840, 46, 50, '54683a'), (235, 900, 30, 24, '70493d'), (300, 770, 72, 20, 'b2aca0')))
    # Dark floors of the gaps between the plots.
    for k, g in enumerate((((598, 664), (668, 652), (668, 606), (598, 606)), ((600, 350), (612, 350), (612, 640), (600, 640)),
                           ((400, 700), (610, 662), (610, 632), (400, 660)))):
        stone.face('5e5f5b', [(*at(*p), DECK-.62-.02*k) for p in g])
    # Low hedges and benches in the middle plot, tufts elsewhere.
    for x, y, w, d in ((446, 830, 1.1, 7.4), (468, 790, 3.6, 1), (572, 840, 1.1, 7)):
        stone.box('8d9a4c', *at(x, y), w, d, DECK+.2, DECK+.65)
    for x, y in ((470, 815), (515, 905), (553, 897), (590, 890), (255, 908), (277, 790)):
        stone.box('4c3b31', *at(x, y), 1.7, .5, DECK+.2, DECK+.62)
    tufts(((620, 900, 330, 600), (640, 980, 670, 940), (200, 380, 780, 925), (420, 640, 770, 940)), 26)
    # Smooth concrete over the curved court side.
    side = [(412, 668), (412, 640), (480, 626), (520, 602), (548, 566), (566, 520), (573, 466), (573, 362), (603, 362), (603, 640)]
    top = P(*side)
    solid(stone, 'b4b0a6', top, DECK-1.4, DECK+.35)
    strip = P((575, 366), (600, 366), (600, 462), (575, 462))
    stone.face('8f9490', [(*p, DECK+.37) for p in strip])
    for a, b in (((573, 464), (603, 464)), ((548, 566), (603, 580)), ((480, 626), (500, 652))):
        beam(stone, '8b887f', (*at(*a), DECK+.38), (*at(*b), DECK+.38), .08, .03, (0,), False)
    # Pale walls: the court wall in the northwest and the frame of the sunken stair.
    for a, b, h in (((256, 668), (408, 636), 1.1), ((232, 700), (232, 734), .9), ((232, 732), (356, 732), .9)):
        beam(stone, 'dddbd3', (*at(*a), DECK+h), (*at(*b), DECK+h), .4, h+1)
    # Sunken stair with descending treads, seen as a dark wedge from above.
    for k in range(9):
        x = 244+12*k
        solid(stone, shade_(k), [at(x, 728), at(x+12, 728), at(x+12, 702+2.2*k), at(x, 698+2.2*k)], DECK+.2, DECK+.24)
    for k in range(9):
        stone.box(('3d3f3e', '4a4c4a')[k % 2], *at(408+14*k, 747), 1.25, 1.1, DECK+.2, DECK+.24)
    beam(stone, 'dddbd3', (*at(400, 738), DECK+.8), (*at(530, 744), DECK+.8), .3, .6)
    beam(stone, 'dddbd3', (*at(400, 757), DECK+.8), (*at(530, 755), DECK+.8), .3, .6)
    # Glazed joints: east west, the slanting one above the passage, and the narrow west one.
    joint(at(622, 654), at(952, 609), at(952, 572), at(608, 620), 14, .4)
    joint(at(707, 960), at(623, 652), at(589, 655), at(677, 960), 12, .5)
    joint(at(411, 960), at(409, 688), at(389, 676), at(387, 960), 9, .3)
    stone.box('c9c6bd', *at(652, 622), 1.4, 2.6, DECK-1, DECK+.9)
    # Service corner in the northeast.
    solid(stone, 'a19e95', P((868, 292), (916, 287), (921, 344), (874, 350)), DECK, DECK+1.2)
    for x, y in ((866, 392), (900, 412), (650, 300), (930, 920)):
        glass.box('b3b7b5', *at(x, y), .9, .9, DECK, DECK+1.15)
    # Bed of dark gravel in the front slot east of the steps.
    x0, x1 = LAND+.3, pt(26.2, 0)[0]
    stone.face('575a58', [(x0, FRONT+.5, DECK-1.35), (x1, FRONT+.5, DECK-1.35), (x1, GLASS-.2, DECK-1.35), (x0, GLASS-.2, DECK-1.35)])


def shade_(k):
    return ['8f8d86', '7a7872', '65645f', '53524e', '434340', '383937', '2f302f', '292a29', '242525'][k]


def finishes():
    global stone, glass, glow
    stone = Finish('Board marked concrete', .85, 0)
    glass = Finish('Dark frame glazing', .25, .3)
    glow = Finish('Gallery glow', .5, 0, (.8, .62, .38))
    return stone, glass, glow


if __name__ == '__main__':
    start()
    mats = finishes()
    ring = crown()
    lower()
    ascent()
    windows()
    roof(ring)
    export('suwon-museum-of-art', mats)
