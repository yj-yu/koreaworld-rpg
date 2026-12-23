"""Hwaseong City Hall: long office bar with a rotunda, oval hall and council.

Metres, plan points are (x, z), x east and z south. The office bar runs from
northwest to southeast, so its own frame is (u, v) with v toward the forecourt.
The plans, the oblique ends of the bar, the round penthouse with its oculus,
the curved lobby, the open canopy, the oval drum of the hall and the round one
of the council follow aerial views and public map outlines. Heights, storeys,
window rhythm, colours and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WHITE, SHADE, JOINT, ROOF, GREY, DARK, STONE = 'e8e7e1', 'd3d3cd', 'aeb0ad', 'c9c9c3', '9fa5a5', '3f4a50', 'b6b2a8'
GLASS = ['456069', '4e6a73', '3f5861', '57737b', '4a656f']
LIT = ['8d9287', '9a9b8b', '84908b']
BASE = -9
C, D = .759, .651
RISE = 4.2


def uv(*pts):
    """Office bar frame to plan coordinates."""
    return [(u*C-v*D, u*D+v*C) for u, v in pts]


def rect(u0, u1, v0, v1):
    return uv((u0, v0), (u1, v0), (u1, v1), (u0, v1))


def oval(x, z, a, b, n, turn=0):
    return [(x+a*cos(2*pi*i/n)*cos(turn)-b*sin(2*pi*i/n)*sin(turn), z+a*cos(2*pi*i/n)*sin(turn)+b*sin(2*pi*i/n)*cos(turn)) for i in range(n)]


def wall(k, pts, lo, hi, color=WHITE, top=ROOF, cap=.35):
    """Mass with a pale coping and a roof tone inside it."""
    faces = k.mass(k.s, color, pts, lo, hi)
    if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(pts, pts[1:]+pts[:1])) > 0:
        ring = [(x, -z, hi+.03) for x, z in reversed(pts)]
    else:
        ring = [(x, -z, hi+.03) for x, z in pts]
    k.s.face(top, ring)
    for b in faces:
        b.ledge(k.s, WHITE, 0, b.width, hi-.35, hi+.75, cap)
        inner = [b.at(b.width, hi+.75), b.at(0, hi+.75), b.at(0, hi), b.at(b.width, hi)]
        k.s.face(SHADE, inner)
    return faces


def pane(k, bay, u, w, lo, hi, depth, lit=.25):
    on = k.rng.random() < lit
    bay.panel(k.l if on else k.g, k.rng.choice(LIT if on else GLASS), u, w, lo, hi, depth)


def ribbon(k, bay, u0, u1, floors, first=0, mod=3.6, rise=RISE, lit=.25, piers=3):
    """Strip windows between projecting pale spandrels, with slim posts."""
    n = max(1, round((u1-u0)/mod))
    du = (u1-u0)/n
    for f in range(floors):
        lo = first+f*rise
        for i in range(n):
            pane(k, bay, u0+i*du, du, lo+1.05, lo+3.15, .03, lit)
        for i in range(n+1):
            bay.panel(k.s, 'c6cac8', min(max(u0+i*du-.05, u0), u1-.1), .1, lo+1.05, lo+3.15, .07)
        bay.ledge(k.s, SHADE, u0, u1-u0, lo+.9, lo+1.05, .34)
        bay.ledge(k.s, WHITE, u0, u1-u0, lo+3.15, lo+3.3, .34)
    if piers:
        for i in range(0, n+1, piers):
            bay.ledge(k.s, WHITE, min(max(u0+i*du-.35, u0), u1-.7), .7, first, first+floors*rise, .36)


def punched(k, bay, spots, w=1.1, h=1.5):
    for u, lo in spots:
        pane(k, bay, u, w, lo, lo+h, .03, .2)
        bay.ledge(k.s, SHADE, u-.12, w+.24, lo-.16, lo, .16)
        for a in (u-.12, u+w):
            bay.ledge(k.s, WHITE, a, .12, lo, lo+h, .1)


def joints(k, bay, lo, hi, step=1.5):
    for i in range(1, int((hi-lo)/step)):
        bay.panel(k.s, 'cccdc8', 0, bay.width, lo+i*step, lo+i*step+.05, .015)


def drum(k, pts, lo, hi, window=True, slot=1.5):
    faces = k.mass(k.s, WHITE, pts, lo, hi)
    for i, b in enumerate(faces):
        if window:
            pane(k, b, .12, b.width-.24, hi-1-slot, hi-1, .03, .35)
        b.panel(k.s, JOINT, 0, b.width, lo+(hi-lo)*.35, lo+(hi-lo)*.35+.06, .02)
        b.ledge(k.s, WHITE, 0, b.width, hi-.7, hi+.25, .45)
    return faces


def offices(k):
    top = 26.4
    bar = [(-53.7, -11), (84.9, -11), (64.5, 9.4), (-33.4, 9.4), (-43, 1)]
    slab = [(-25.6, 9.3), (57, 9.3), (57, 16.6), (-25.6, 16.6)]
    for pts, hi in ((bar, top), (slab, top-.9)):
        for b in wall(k, uv(*pts), BASE, hi):
            joints(k, b, 0, hi)
            if b.width > 60 and hi == top and b.out.y > 0:
                ribbon(k, b, 3, b.width-3, 6)
            elif b.width > 60 and hi != top:
                ribbon(k, b, 1.2, b.width-1.2, 5, RISE, 2.72, piers=2, lit=.3)
                # Row of small square lights below the cornice.
                for i in range(30):
                    b.panel(k.g, DARK, 2.4+i*2.65, .55, 25.05-.45, 25.05, .03)
            elif 20 < b.width < 40:
                punched(k, b, [(u, f*RISE+1.3) for u in (8, 10.6, 17.5) for f in range(1, 6)], 1.3, 1.7)
            elif 6 < b.width < 20:
                punched(k, b, [(b.width/2-.6, f*RISE+1.3) for f in range(6)], 1.4, 1.9)
    # Roof wells with glass between the bar and the front slab.
    for u in (-26, -14.6, 43, 53.5):
        k.mass(k.s, WHITE, rect(u-4.8, u+4.8, -.4, 5.4), top, top+.9)
        k.mass(k.g, '2f5f62', rect(u-4.2, u+4.2, .2, 4.8), top+.9, top+1.1)
        for i in range(1, 5):
            k.mass(k.s, 'b9c4c1', rect(u-4.2+i*1.68, u-4.1+i*1.68, .2, 4.8), top+1.1, top+1.16)
    for u, v, w, d, h in ((-41, -8, 7, 6, 2.6), (-31, -8.5, 9, 4.5, 1.7), (-13, -9, 6, 4, 2.4), (24, -9.5, 9, 6, 2.8), (39, -9, 5, 4, 1.8), (50, -8.5, 6, 4, 2.2), (64, -8.5, 9, 6, 2.6)):
        k.mass(k.s, 'dcdcd6', rect(u, u+w, v, v+d), top, top+h)
        k.mass(k.s, GREY, rect(u+.4, u+w-.4, v+.4, v+d-.4), top+h, top+h+.05)
    for i in range(6):
        k.mass(k.s, 'c4c8c6', rect(-5+i*1.6, -4+i*1.6, -9.6, -8.2), top, top+1.3)
    # Rotunda with an oculus.
    x, z = uv((12, 1.8))[0]
    k.mass(k.s, SHADE, rect(1, 23, -9.5, 11), top, top+1.8)
    drum(k, oval(x, z, 9.3, 9.3, 32), top+1.8, 33)
    k.mass(k.s, 'f0efea', oval(x, z, 8.9, 8.9, 32), 33.2, 33.45)
    eye = oval(x, z, 2.5, 2.5, 16)
    k.mass(k.s, SHADE, eye, 33.45, 33.8)
    k.mass(k.g, '2b3a3e', oval(x, z, 2.1, 2.1, 16), 33.8, 33.86)


def lobby(k):
    """Curved glass lobby in front of the slab and the open entrance canopy."""
    arc = [(-8.6, 18.5), (-1.5, 21.9), (6.6, 24.2), (14.8, 25), (23, 24.4), (31, 22.6), (39.8, 18.7)]
    pts = uv(*([(-8.6, 16.6)]+[p for p in arc]+[(39.8, 16.6)]))
    for b in k.mass(k.s, WHITE, pts, BASE, 10.6):
        if b.width < 4:
            continue
        k.glazing(b, .1, b.width-.1, .2, 9.2, 4, 4, .5, 'd7dbd9', .06)
        b.ledge(k.s, WHITE, 0, b.width, 9.2, 10.9, .8)
        b.ledge(k.s, WHITE, 0, .35, 0, 9.2, .5)
        b.ledge(k.s, STONE, 0, b.width, BASE, .15, .5)
    k.s.face(ROOF, [(x, -z, 10.62) for x, z in reversed(pts)])
    # Canopy: a pale ring on four round columns, open to the sky.
    u0, u1, v0, v1 = 9.6, 22.2, 25.2, 42
    lo, hi = 5.6, 6.9
    for a, b, c, d in ((u0, u1, v0, v0+3.6), (u0, u1, v1-3.6, v1), (u0, u0+3.4, v0+3.6, v1-3.6), (u1-3.4, u1, v0+3.6, v1-3.6)):
        k.mass(k.s, WHITE, rect(a, b, c, d), lo, hi)
        k.mass(k.l, 'f1e6cc', rect((a+b)/2-.35, (a+b)/2+.35, (c+d)/2-.35, (c+d)/2+.35), lo-.05, lo+.02)
    k.mass(k.g, '567077', rect(u0+3.4, u1-3.4, v0+3.6, v1-3.6), hi-.5, hi-.42)
    for i in range(1, 5):
        k.mass(k.s, 'd5d9d7', rect(u0+3.4, u1-3.4, v0+3.55+i*1.93, v0+3.7+i*1.93), hi-.42, hi-.2)
    for u in (u0+1.7, u1-1.7):
        for v in (v0+7, v1-1.8):
            x, z = uv((u, v))[0]
            k.mass(k.s, WHITE, oval(x, z, .5, .5, 12), BASE, lo)
            k.mass(k.s, STONE, oval(x, z, .72, .72, 12), BASE, .5)
    k.mass(k.s, STONE, rect(u0-1, u1+1, 24, 31.5), BASE, .12)
    for i in range(2):
        o, d = .4*i, .4*(i+1)
        for a, b, c, e in ((u0-1-d, u1+1+d, 31.5+o, 31.5+d), (u0-1-d, u0-1-o, 24, 31.5+o), (u1+1+o, u1+1+d, 24, 31.5+o)):
            k.mass(k.s, 'c5c1b7', rect(a, b, c, e), BASE, -.12*i)
    door = k.edge(*uv((10.8, 25.6), (21, 25.6)))
    k.mass(k.g, '37474e', rect(10.8, 21, 24, 25.55), BASE+8, 3.6)
    for i in range(5):
        door.panel(k.l, 'a9a28c', i*2.04+.08, 1.88, .12, 2.6, .03)
        for a in (i*2.04, i*2.04+.99):
            door.ledge(k.s, 'd5d9d7', a, .09, .1, 3.6, .1)
    door.ledge(k.s, 'd5d9d7', 0, door.width, 2.6, 2.75, .12)


def hall(k):
    """Auditorium west of the bar with its oval drum."""
    north = [(-80, -41), (-43.5, -43.7), (-40.5, -12), (-80, -12)]
    south = [(-93, -11), (-80, -12), (-40.5, -14), (-39.6, -1.4), (-88, 2.2), (-92, -3)]
    for b in wall(k, north, BASE, 17.4):
        joints(k, b, 0, 17)
    for b in wall(k, south, BASE, 14.6):
        joints(k, b, 0, 14)
        if b.width > 30 and b.out.y < 0:
            punched(k, b, [(u, h) for h in (6.4, 10.2) for u in (3, 4.7, 6.4, 10, 11.7, 13.4, 15.1, 16.8)], .95, 1.3)
            # Raked glass strips on the east half.
            for lo in (5.4, 8.8):
                for i in range(9):
                    a = 27+i*2.2
                    k.g.face(k.rng.choice(['2f6664', '376f6c', '2a5c5c']), [b.at(a, lo, 1.3), b.at(a+2.1, lo, 1.3), b.at(a+2.1, lo+2.7, .1), b.at(a, lo+2.7, .1)])
                    k.s.face('d5d9d7', [b.at(a+2.1, lo, 1.34), b.at(a+2.2, lo, 1.34), b.at(a+2.2, lo+2.7, .14), b.at(a+2.1, lo+2.7, .14)])
                b.ledge(k.s, WHITE, 26.8, 20.2, lo-.4, lo, 1.4)
            k.glazing(b, 27, 46.8, .3, 4.6, 9, 2, .5, depth=.1)
    k.mass(k.s, WHITE, [(-89.5, -20), (-80, -20.6), (-80, -13), (-89.5, -12.4)], BASE, 18.6)
    k.mass(k.g, '3c5a5c', [(-87.6, -18), (-83.6, -18.2), (-83.6, -14.6), (-87.6, -14.4)], 18.6, 18.8)
    k.mass(k.s, 'f0efea', [(-58, -43.9), (-43, -44.8), (-42.5, -38.6), (-57.6, -37.8)], BASE, 20.2)
    drum(k, oval(-60, -20, 16.6, 11.6, 40, -.06), 14.6, 22, slot=1.2)
    k.mass(k.s, 'f0efea', oval(-60, -20, 15.2, 10.4, 40, -.06), 22.2, 22.9)
    # Entrance pavilion.
    k.mass(k.s, SHADE, [(-81, 1.4), (-69, .6), (-68.6, 7), (-80.6, 7.8)], BASE, .12)
    k.mass(k.s, WHITE, [(-81.4, 1.4), (-68.6, .5), (-68, 8), (-80.8, 8.9)], 4.4, 5.4)
    k.mass(k.l, 'f1e6cc', [(-79, 3), (-71, 2.4), (-70.8, 5.8), (-78.8, 6.4)], 4.33, 4.41)
    for x, z in ((-79.9, 7.8), (-69.2, 7)):
        k.mass(k.s, WHITE, oval(x, z, .38, .38, 10), BASE, 4.4)
    b = k.edge((-80, 2.6), (-70, 1.9))
    k.mass(k.g, '37474e', [(-80, 1), (-70, .3), (-70, 1.85), (-80, 2.55)], BASE+8, 4.4)
    for i in range(5):
        b.panel(k.l, 'a9a28c', i*2+.1, 1.8, .15, 2.7, .05)
        b.ledge(k.s, 'd5d9d7', i*2, .1, .12, 4.4, .12)


def council(k):
    """Council building with a round chamber roof and the arched south front."""
    block = [(30.7, 60.5), (44, 59.6), (54, 67.6), (66, 57.5), (73.5, 57.2), (75.3, 61.6), (36, 101.4), (14.6, 81.6)]
    for b in wall(k, block, BASE, 15.6):
        joints(k, b, -4, 15)
        if b.width > 40:
            b.panel(k.s, WHITE, 0, b.width, 12, 15, .04)
            for i in range(13):
                a = 5+i*2.1 if i < 10 else 33+i*1.8
                pane(k, b, a if a+1 < b.width else 0, .95, 12.6, 14.1, .06, .3)
        elif b.width > 20:
            ribbon(k, b, 2, b.width-2, 3, .4, 3.4)
    square = [(30.7, 62), (49.6, 79.2), (35, 95.6), (15.6, 80.4)]
    for b in k.mass(k.s, 'eeede8', square, 15.6, 17.4):
        b.ledge(k.s, WHITE, 0, b.width, 17, 17.6, .2)
    drum(k, oval(32, 78.8, 8.8, 8.8, 32), 17.4, 19.2, window=False)
    k.mass(k.s, 'f0efea', oval(32, 78.8, 8.3, 8.3, 32), 19.3, 19.6)
    # Lens shaped wing: two bands of windows along the arc.
    arc = [(37, 101.6), (45.5, 100.8), (54, 97), (61.8, 91), (68.4, 83.2), (73.4, 73.6), (75.9, 62.4)]
    for b in wall(k, arc, BASE, 9.6, cap=.6):
        if b.width > 20:
            continue
        for lo in (-3, .6, 4.8):
            for i in range(4):
                pane(k, b, .4+i*(b.width-.8)/4, (b.width-.8)/4-.06, lo, lo+2.4, .03, .3)
            b.ledge(k.s, WHITE, 0, b.width, lo-.5, lo-.1, .9)
            b.ledge(k.s, WHITE, 0, b.width, lo+2.4, lo+2.7, .9)
        for a in (0, b.width-.4):
            b.ledge(k.s, WHITE, a, .4, BASE, 9.2, .95)
    k.mass(k.g, '35494f', [(55.5, 85.6), (60.6, 80), (65.6, 84.4), (60.6, 90)], 9.6, 9.8)
    for x, z, w, d in ((49, 64.5, 3.4, 3), (45, 69.4, 4.6, 3.4), (57, 69, 4, 3)):
        k.box(k.s, 'd8d8d2', x, x+w, z, z+d, 15.6, 17.4)
        k.box(k.g, '35494f', x+.4, x+w-.4, z+.4, z+d-.4, 17.4, 17.46)
    # Raised link from the office bar.
    a, b = (45.8, 45.4), (62.5, 61.4)
    w = 1.7
    link = [(a[0]+w, a[1]-w), (b[0]+w, b[1]-w), (b[0]-w, b[1]+w), (a[0]-w, a[1]+w)]
    for f in k.mass(k.s, WHITE, link, 9, 13):
        if f.width > 10:
            k.glazing(f, .4, f.width-.4, 10, 12.3, 9, 1, .3, depth=.04)


def terrace(k):
    """Plinths where the ground falls to the council."""
    k.mass(k.s, STONE, uv((-30, 16), (58, 16), (58, 17.4), (-30, 17.4)), BASE, .1)


if __name__ == '__main__':
    k = Kit('City hall', 2000, (.76, .6, .38))
    offices(k)
    lobby(k)
    hall(k)
    council(k)
    terrace(k)
    k.save('hwaseong-city-hall')
