"""Icheon National Cemetery: memorial court, memorial gate and memorial tower.

Metres, true orientation. The axis runs from the round plaza in the west to
the tower on the slope in the east. Level 0 is the memorial court. The gate
outline, the paths and the axis follow map data. The tower body is 26 m high,
with a sphere between two upright hands, drawn here as two plain curved
shafts. Terrace levels, bays, roof and planting are estimates. The soldier
statues beside the tower are left out, only their plinths are shown.
"""
from math import acos, cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ganghwa_jeondeungsa_daeungbojeon import Vector
from gen_hero_tomb_namyangju_hongyureung import (
    GRANITE, GRANITE_DARK, GREEN, OCHRE, RED, at, bar, blob, finish, post, roof, shade,
    start, steps, terrace, tube)

BASE, GATE, UPPER, TOP = -7, .5, 1.2, 4.4
WHITE, GREY, BRONZE = 'dedbd2', 'b9b6ad', 'a58a5c'
TX, CX, RIM, BRICK = 42, 26.4, 23.6, 'a4604a'


def segment(r, n=20, x0=31.6):
    """Plan of the round terrace, counterclockwise from the south end."""
    half = acos((x0-CX)/r)
    return [(CX+r*cos(-half+2*half*i/n), r*sin(-half+2*half*i/n)) for i in range(n+1)]


def court(stone, glow):
    """Brick square from the round plaza to the gate."""
    terrace(stone, -16, 0, 44, 21, BASE, 0, 2.2, 'aca698')
    at(-38, 0, 0, -pi/2)
    steps(stone, 0, 0, 12.6, 0, -1.7, .34)
    at()
    stone.box(BRICK, -13.6, 0, 38.4, 20, .004, .02)
    # Pale joints along the axis and a middle strip of dark slabs.
    for y in (-9.7, -6.4, -3.2, 3.2, 6.4, 9.7):
        stone.box('b98a72', -13.6, y, 38.4, .22, .02, .03)
    for i in range(10):
        stone.box('b98a72', -32.4+4*i, 0, .16, 19.4, .02, .03)
    for i in range(15):
        stone.box(shade('5c4a42', .06), -31.6+2.5*i, 0, 1.3, 2.1, .02, .035)
    for y in (-1, 1):
        stone.box(GRANITE, -16, 10.35*y, 43.4, .3, 0, .42)
        for i in range(5):
            # Stone lamps along the edge.
            x = -32.3+8*i
            stone.box(GRANITE, x, 9*y, .5, .5, 0, .2)
            stone.box(GREY, x, 9*y, .26, .26, .2, 1)
            glow.box('f2dfb6', x, 9*y, .34, .34, 1, 1.4)
            stone.box(GRANITE_DARK, x, 9*y, .56, .56, 1.4, 1.56)


def bracket(wood, x, y, ox, oy, z):
    """Stacked arms that step out under the eave."""
    side = Vector((-oy, ox))
    wood.box(OCHRE, x, y, .34, .34, z, z+.18)
    for k, (reach, tone) in enumerate(((.45, '4d7264'), (.85, '6c8a5e'), (1.2, '8c4a36'))):
        h = z+.18+.27*k
        bar(wood, tone, [(x-ox*.2, y-oy*.2, h), (x+ox*reach, y+oy*reach, h)], .14, .2)
        c = Vector((x+ox*(reach-.1), y+oy*(reach-.1)))
        w = .5-.06*k
        bar(wood, GREEN, [(*(c-side*w), h+.18), (*(c+side*w), h+.18)], .12, .12)


def gate(wood, stone, glow):
    """Three bays wide and two deep, open through the middle."""
    x0 = 12
    terrace(stone, x0, 0, 11, 17.6, BASE, GATE, 1.6)
    at(6.5, 0, 0, -pi/2)
    steps(stone, 0, 0, 12, GATE, 0, .3)
    at()
    ys, xs, head = (-6.4, -2.4, 2.4, 6.4), (x0-3, x0, x0+3), GATE+4.9
    for y in ys:
        for x in xs:
            post(wood, stone, x, y, GATE, head, .27, sides=9)
    for color, d, lo, hi in ((GREEN, .3, -.5, 0), (RED, .2, -.95, -.72), (OCHRE, .42, 0, .16)):
        for x in xs:
            wood.box(color, x, 0, d, 13.3, head+lo, head+hi)
        for y in ys:
            wood.box(color, x0, y, 6.5, d, head+lo, head+hi)
    # Bracket sets on and between the columns.
    for i in range(14):
        y = -6.4+12.8*i/13
        for s in (-1, 1):
            bracket(wood, x0+3*s, y, s, 0, head+.16)
    for i in range(1, 6):
        for s in (-1, 1):
            bracket(wood, x0-3+i, 6.4*s, 0, s, head+.16)
    for s in (-1, 1):
        wood.box('c9b58c', x0+2.92*s, 0, .06, 12.8, head+.16, head+1.2)
        wood.box('c9b58c', x0, 6.32*s, 5.8, .06, head+.16, head+1.2)
    wood.box('56705f', x0, 0, 5.8, 12.6, head-.02, head+.02)
    # Door leaves folded open on the middle columns, plain board over the bay.
    for y in (-2.1, 2.1):
        for k in range(2):
            wood.box('7c3529', x0+.75+1.35*k, y, 1.25, .1, GATE+.1, head-1)
            for h in (.7, 2.1, 3.4):
                wood.box('3b3f3e', x0+.75+1.35*k, y, 1.27, .14, GATE+h, GATE+h+.1)
    for s in (-1, 1):
        wood.box('8a4a35', x0, 4.4*s, .1, 3.5, GATE+.1, head-.95)
        for k in range(8):
            wood.box(GREEN, x0, 4.4*s-1.5+.43*k, .16, .06, GATE+1.2, head-1)
    wood.box('2f3a3a', x0-3.5, 0, .14, 3, head-.75, head+.35)
    wood.box(OCHRE, x0-3.44, 0, .14, 3.3, head-.87, head+.47)
    for y in (-4.4, 0, 4.4):
        glow.box('f3dfb2', x0-1.5, y, .5, .5, head-1.35, head-.75)
    at(x0, 0, 0, pi/2)
    top = roof(wood, 17.3, 10.3, head+1.15, 2.9, 2.1, .6, .7, .5, soffit=GREEN)
    at()
    return top


def upper(stone, glow):
    terrace(stone, 21.2, 0, 7.4, 22, BASE, UPPER, 2)
    at(17.5, 0, 0, -pi/2)
    steps(stone, 0, 0, 12, UPPER, GATE, .3)
    at(31.6, 0, 0, -pi/2)
    steps(stone, 0, 0, 13, TOP, UPPER, .335)
    at()
    for s in (-1, 1):
        # Solid slopes beside the great stair.
        stone.face('6c7a52', [(24.9, 6.9*s, UPPER), (31.6, 6.9*s, TOP), (31.6, 11*s, TOP), (24.9, 11*s, UPPER)][::s])
        stone.face(GRANITE_DARK, [(24.9, 11*s, BASE), (31.6, 11*s, BASE), (31.6, 11*s, TOP), (24.9, 11*s, UPPER)][::-s])
    # Half round terrace on a stone wall.
    plan = segment(RIM)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        stone.face(shade('a09a8e', .04), [(*a, BASE), (*b, BASE), (*b, TOP), (*a, TOP)])
    stone.face('b0aa9d', [(*p, TOP) for p in plan])
    for r in (12, 17, 20.5):
        ring = segment(r)
        for a, b in zip(ring[:-1], ring[1:]):
            k = (r+.18)/r
            c, d = [(CX+(p[0]-CX)*k, p[1]*k) for p in (b, a)]
            stone.face('8f897d', [(*a, TOP+.01), (*d, TOP+.01), (*c, TOP+.01), (*b, TOP+.01)])


def shaft(stone, s):
    """One upright hand: slim, hollowed towards the sphere, spread at the top."""
    rows = [(0, 1.1, 2.5, 2.1), (5, .85, 2.0, 1.85), (11, .7, 1.6, 1.6), (16, .85, 1.25, 1.5), (19, 1.5, 1.05, 1.6),
            (21, 2.1, .85, 1.7), (23, 2.3, .65, 1.55), (24.8, 2.1, .45, 1.15), (26, 1.75, .25, .7)]
    z0, rings = TOP+1.2, []
    for h, inner, w, d in rows:
        a, b = s*inner, s*(inner+w)
        # The outer face is broken into three planes.
        plan = [(TX-d, a), (TX+d, a), (TX+d*.92, a+(b-a)*.6), (TX+d*.45, b), (TX-d*.45, b), (TX-d*.92, a+(b-a)*.6)]
        rings.append([(*p, z0+h) for p in plan])
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(6):
            q = [r0[i-1], r0[i], r1[i], r1[i-1]]
            stone.face(WHITE if i in (0, 4) else 'cfccc3' if i in (1, 2) else 'e6e3da', q[::s])
    stone.face(WHITE, rings[-1][::s])
    # Courses of the cladding.
    for h0, h1 in ((2.4, .05), (4.9, .05), (7.6, .05), (10.3, .05), (13, .05), (15.6, .05)):
        for (ha, ia, wa, da), (hb, ib, wb, db) in zip(rows, rows[1:]):
            if ha <= h0 < hb:
                t = (h0-ha)/(hb-ha)
                inner, w, d = ia+(ib-ia)*t, wa+(wb-wa)*t, da+(db-da)*t
                b = s*(inner+w+.012)
                for f in (-1, 1):
                    q = [(TX+f*d*.93, s*(inner+w*.6), z0+h0), (TX+f*d*.46, b, z0+h0), (TX+f*d*.46, b, z0+h0+h1), (TX+f*d*.93, s*(inner+w*.6), z0+h0+h1)]
                    q = [(x+f*.012, y, z) for x, y, z in q]
                    stone.face('8f8c84', q[::f*s])


def tower(stone, glow):
    for r, lo, hi, c in ((6.4, TOP, TOP+.35, GRANITE), (5.8, TOP+.35, TOP+.7, GREY), (5.2, TOP+.7, TOP+1.2, GRANITE)):
        ring = [(TX+r*cos(2*pi*(i+.5)/16), r*sin(2*pi*(i+.5)/16)) for i in range(16)]
        for a, b in zip(ring, ring[1:]+ring[:1]):
            stone.face(shade(c, .04), [(*a, lo), (*b, lo), (*b, hi), (*a, hi)])
        stone.face(c, [(*p, hi) for p in ring])
    for s in (-1, 1):
        shaft(stone, s)
    blob(stone, BRONZE, TX, 0, TOP+1.2+21.6, 2.05, 2.05, 2.05, 16, 10)
    # Slim stem that carries the sphere, and flood lights on the plinth.
    tube(stone, GREY, [(TX, 0, TOP+1.2), (TX, 0, TOP+21)], [(.55, .55), (.3, .3)], 8, False)
    for i in range(8):
        a = 2*pi*(i+.5)/8
        glow.box('f6e8c6', TX+5.5*cos(a), 5.5*sin(a), .4, .4, TOP+.7, TOP+.95)
    # Altar with an incense stand in front.
    stone.box(GREY, 34.2, 0, 1, 3.6, TOP, TOP+1)
    stone.box(GRANITE, 34.2, 0, 1.3, 4, TOP+1, TOP+1.18)
    stone.box(GRANITE_DARK, 33, 0, .7, .7, TOP, TOP+.75)
    tube(stone, '6d5c3f', [(33, 0, TOP+.75), (33, 0, TOP+1), (33, 0, TOP+1.2)], [(.2, .2), (.33, .33), (.3, .3)], 10)
    # Plinths of the two statue groups, with a plain upright block.
    for s in (-1, 1):
        stone.box(GRANITE, 37.6, 9.4*s, 4.4, 3, TOP, TOP+.4)
        stone.box(GREY, 37.6, 9.4*s, 3.6, 2.2, TOP+.4, TOP+1.7)
        stone.box('8d887c', 37.6, 9.4*s, 2.2, 1.2, TOP+1.7, TOP+3.9)
    # Curved wall on the rim with blank stone panels, open towards the gate.
    n, high = 24, TOP+2.6
    edge = 1.27
    pts = [[(CX+r*cos(a), r*sin(a)) for r in (RIM-.75, RIM)] for a in [-edge+2*edge*i/n for i in range(n+1)]]
    for i in range(n):
        (a, b), (c, d) = pts[i], pts[i+1]
        stone.face(shade('c4c0b5', .05), [(*c, TOP), (*a, TOP), (*a, high), (*c, high)])
        stone.face(GREY, [(*b, TOP), (*d, TOP), (*d, high), (*b, high)])
        stone.face('d6d3c9', [(*a, high), (*b, high), (*d, high), (*c, high)])
        t = -edge+2*edge*(i+.5)/n
        q = [((p[0]*(1-k)+q[0]*k)-.03*cos(t), (p[1]*(1-k)+q[1]*k)-.03*sin(t)) for p, q, k in ((c, a, .08), (c, a, .92))]
        stone.face('8b877d', [(*q[0], TOP+.5), (*q[1], TOP+.5), (*q[1], TOP+2.2), (*q[0], TOP+2.2)])
    for (a, b), f in ((pts[0], 1), (pts[-1], -1)):
        stone.face(GREY, [(*a, TOP), (*b, TOP), (*b, high), (*a, high)][::f])
    # Rails on the straight front beside the stair.
    for s in (-1, 1):
        for k in range(7):
            stone.box(GREY, 31.9, (7.4+2.3*k)*s, .25, .25, TOP, TOP+1.05)
        stone.box(GREY, 31.9, 14.4*s, .18, 14, TOP+.9, TOP+1.1)
        stone.box(GREY, 31.9, 14.4*s, .1, 14, TOP+.4, TOP+.55)


if __name__ == '__main__':
    wood, stone, glow = start((.8, .6, .35))
    court(stone, glow)
    gate(wood, stone, glow)
    upper(stone, glow)
    tower(stone, glow)
    finish('memorial-icheon-hogukwon', wood, stone, glow)
