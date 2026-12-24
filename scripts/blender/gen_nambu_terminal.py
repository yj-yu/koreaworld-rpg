"""Seoul Nambu Bus Terminal, Hyoryeong-ro, Seocho-gu.

python scripts/blender/gen_nambu_terminal.py   (bpy as a module)
blender -b --python-exit-code 1 -P scripts/blender/gen_nambu_terminal.py

Plan: chunk 6_18 buildings 9 and 10, a 113 m hall with a rounded street corner
and an arm of gates at the east end. A single-storey temporary building in use
since 1990. It stands above the pavement, with several flights and ramps at the
doors: Encyclopedia of Korean Culture, https://encykorea.aks.ac.kr/Article/E0081069
(text only). 26 gates: https://ko.wikipedia.org/wiki/서울남부버스터미널.
World Imagery (viewed at 0.47 m per pixel, not stored) shows one low-pitched
roof of light blue metal that bends at the crossing, a lower strip of gates on
the yard side with a white wall above it, and coaches standing right up to the
gates. The map's 8.1 m is the eave. Ridge and strip heights, panel modules,
wall colours, signs and canopy depth are estimates.
No shop or operator names.

+Z faces Hyoryeong-ro, +X is west, -Z is the bus yard. The yard and the hall
floor are 1 m above the origin, the pavement falls from -0.9 to -3 m.
"""
import math
from pathlib import Path
import random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bus_terminal_kit import Part, Wall, write

random.seed(1446)
bpy.ops.wm.read_factory_settings(use_empty=True)
shell = Part('Terminal_Panels', .74, .04)
glass = Part('Terminal_Glazing', .2, .35)
warm = Part('Terminal_Warm_Glow', .5, 0, (1, .86, .62), 1.3)
blue = Part('Terminal_Name_Glow', .45, 0, (.16, .42, 1), 1.9)

PANEL, TRIM, STONE, SEAM = 0xe5e6e2, 0xbfc3c2, 0x99968e, 0x8f9493
FRAME, STEEL, DARK = 0x59656b, 0x8b979c, 0x3a4145
NAVY, SKY, WHITE, ROOF = 0x24569a, 0x5f9ccb, 0xf2f3ee, 0x8e9697
PANES = (0x3a4d57, 0x425862, 0x33454f, 0x4a5f67)
FLOOR, TOP = 1., 8.6
STRIP, RIDGE = 6.4, 10.9       # gate strip parapet, hall ridge
LOW = -4.2


def panels(w, u0, u1, y0, y1, n, color=PANEL):
    step = (u1-u0)/n
    for i in range(n):
        s = random.uniform(.95, 1.02)
        a = u0+i*step+(.025 if i else 0)
        w.rect(shell, a, u0+(i+1)*step-(.025 if i < n-1 else 0), y0, y1, 0, color,
               (s*random.uniform(.83, .91),)*2+(s, s))
        if i:
            w.rect(shell, a-.05, a, y0, y1, 0, SEAM)


def window(w, u0, u1, y0, y1, n, lit=.5, bar=True, depth=.22):
    w.reveal(shell, u0, u1, y0, y1, depth, TRIM)
    step = (u1-u0)/n
    for i in range(n):
        w.rect(warm if random.random() < lit else glass, u0+i*step, u0+(i+1)*step, y0, y1, -depth,
               random.choice(PANES), (1.3, 1.3, .85, .85))
        if i:
            w.bar(shell, u0+i*step-.04, u0+i*step+.04, y0, y1, -depth, -depth+.1, FRAME, 'lr')
    if bar:
        w.bar(shell, u0-.05, u1+.05, y0-.1, y0, 0, .09, TRIM, 'tb')


def fascia(w, u0, u1, low=False):
    """White eave with the blue band that runs round the whole building."""
    y = (4.75, 5.05, 6.1, STRIP) if low else (6.95, 7.35, 8.3, TOP)
    w.rect(shell, u0, u1, y[0], y[1], 0, SKY)
    w.rect(shell, u0, u1, y[1], y[2], 0, NAVY)
    w.bar(shell, u0, u1, y[2], y[3], 0, .14, WHITE, 'tb')


def doors(w, u, n, height=2.4, d=-.3):
    lo = u-n*.5
    w.reveal(shell, lo, lo+n, FLOOR, FLOOR+height+.8, -d, FRAME)
    w.rect(glass, lo, lo+n, FLOOR, FLOOR+height, d, 0x55707a, (1.35, 1.35, .9, .9))
    w.rect(warm, lo, lo+n, FLOOR+height+.08, FLOOR+height+.8, d, 0xa9b8b5)
    w.bar(shell, lo, lo+n, FLOOR+height, FLOOR+height+.08, d, d+.1, STEEL, 'b')
    for i in range(1, n):
        w.bar(shell, lo+i-.045, lo+i+.045, FLOOR, FLOOR+height, d, d+.09, STEEL, 'lr')
    for i in range(n):
        s = .84 if i % 2 == 0 else .11
        w.bar(shell, lo+i+s, lo+i+s+.05, FLOOR+.85, FLOOR+1.45, d+.02, d+.09, WHITE, 'lr')


def bay(w, a, b, kind, lit=.6, low=False):
    """Pier, shopfront or doors, a wide spandrel and the clerestory above."""
    p, q = a+.3, b-.3
    c = (a+b)/2
    w.rect(shell, a, b, LOW, FLOOR, 0, STONE, (.62, .62, .95, .95))
    high = 4.75 if low else 6.95
    w.rect(shell, a, p, FLOOR, high, 0, PANEL, (.82, .82, 1, 1))
    w.rect(shell, q, b, FLOOR, high, 0, PANEL, (.82, .82, 1, 1))
    if kind == 'door':
        w.rect(shell, p, c-2, FLOOR, 4.2, 0, PANEL, (.8, .8, 1, 1))
        w.rect(shell, c+2, q, FLOOR, 4.2, 0, PANEL, (.8, .8, 1, 1))
        doors(w, c, 4)
    elif kind == 'shop':
        w.rect(shell, p, q, FLOOR, 1.55, 0, STONE)
        window(w, p, q, 1.55, 4.2, 4, lit)
    else:
        panels(w, p, q, FLOOR, 2.1, 2)
        window(w, p, q, 2.1, 4.2, 4, lit)
    if low:
        panels(w, p, q, 4.2, 4.75, 2)
    else:
        panels(w, p, q, 4.2, 5.35, 2)
        window(w, p, q, 5.35, 6.95, 4, .4, False)
    fascia(w, a, b, low)


def canopy(w, u0, u1, y, deep, thick=.5, lamps=2):
    w.bar(shell, u0, u1, y, y+thick, 0, deep, WHITE, 'lrt')
    w.rect(shell, u0+.08, u1-.08, y+.1, y+thick-.1, deep+.012, NAVY)
    shell.face([w(u0,y,0), w(u1,y,0), w(u1,y,deep), w(u0,y,deep)], TRIM, .75)
    step = (u1-u0)/lamps
    for i in range(lamps):
        c = u0+(i+.5)*step
        warm.face([w(c-.6,y-.015,deep*.4), w(c+.6,y-.015,deep*.4), w(c+.6,y-.015,deep*.4+.25),
                   w(c-.6,y-.015,deep*.4+.25)], 0xe9e9df)


def rail(points, posts=True):
    """Two-bar steel rail along (x, floor, z) points."""
    for (x0, y0, z0), (x1, y1, z1) in zip(points, points[1:]):
        w = Wall((x0, z0), (x1, z1))
        for h in (.5, .95):
            for s in (1, -1):
                q = [w(0, y0+h-.03, s*.025), w(w.w, y1+h-.03, s*.025), w(w.w, y1+h+.03, s*.025), w(0, y0+h+.03, s*.025)]
                shell.face(q if s > 0 else q[::-1], STEEL)
        n = max(1, round(w.w/2))
        for i in range(n+1):
            t = i/n
            x, _, z = w(w.w*t, 0)
            y = y0+(y1-y0)*t
            shell.box(x-.03, x+.03, y, y+.96, z-.03, z+.03, STEEL, 'tb')


# ---- street front ----
E0, W0, ZF, ZS = -45., 52.7, 13.18, -12.37
front = Wall((E0, ZF), (W0, ZF))
N = 18
size = front.w/N
CENTRE = (9, 10)
for i in range(N):
    kind = 'door' if i in (1, *CENTRE) else 'shop' if i in (2, 3, 4, 7, 8, 11, 12) else 'plain'
    bay(front, i*size, (i+1)*size, kind)
hall0, hall1 = CENTRE[0]*size, (CENTRE[1]+1)*size
canopy(front, hall0-.6, hall1+.6, 4.35, 3.2, lamps=4)
canopy(front, size-.3, 2*size+.3, 4.35, 2.2)


def flight(x0, x1, z0, ground, landing=1.6, tread=.3, rails=True):
    """Granite steps from the hall floor down below the pavement."""
    n = math.ceil((FLOOR-ground)/.165)+1
    rise = .165
    shell.face([(x0, FLOOR, z0+landing), (x1, FLOOR, z0+landing), (x1, FLOOR, z0), (x0, FLOOR, z0)], STONE, 1.1)
    z = z0+landing
    for k in range(n):
        y = FLOOR-k*rise
        shell.face([(x0, y-rise, z), (x1, y-rise, z), (x1, y, z), (x0, y, z)], STONE, .72)
        shell.face([(x0, y-rise, z+tread), (x1, y-rise, z+tread), (x1, y-rise, z), (x0, y-rise, z)], STONE, 1.12)
        z += tread
    end = FLOOR-n*rise
    for x, s in ((x0, -1), (x1, 1)):
        a, b = x+(s < 0)*-.28, x+(s > 0)*.28
        # Solid cheek wall following the flight.
        top = [(z0, FLOOR+.12), (z0+landing, FLOOR+.12), (z, end+.12)]
        for face_x, out in ((a, -1), (b, 1)):
            for (za, ya), (zb, yb) in zip(top, top[1:]):
                q = [(face_x, LOW, za), (face_x, LOW, zb), (face_x, yb, zb), (face_x, ya, za)]
                shell.face(q if out < 0 else q[::-1], STONE, .85)
        for (za, ya), (zb, yb) in zip(top, top[1:]):
            shell.face([(a, ya, za), (a, yb, zb), (b, yb, zb), (b, ya, za)], STONE, 1.15)
        shell.face([(a, LOW, z), (b, LOW, z), (b, end+.12, z), (a, end+.12, z)], STONE, .8)
        if rails:
            m = (a+b)/2
            rail([(m, FLOOR+.12, z0+.2), (m, FLOOR+.12, z0+landing), (m, end+.12, z-.1)])
    return z


flight(E0+hall0+.3, E0+hall1-.3, ZF, -2.35)
flight(E0+size+.3, E0+2*size-.3, ZF, -1.5)

# Barrier-free ramp along the wall, west of the main flight.
RX0, RX1, RZ = E0+hall1+.02, E0+hall1+26.5, ZF+1.75
RY = -2.72
shell.face([(RX0, FLOOR, RZ), (RX1, RY, RZ), (RX1, RY, ZF), (RX0, FLOOR, ZF)], 0xa9a69c, 1.05)
shell.face([(RX0, LOW, RZ+.2), (RX1, LOW, RZ+.2), (RX1, RY+.15, RZ+.2), (RX0, FLOOR+.15, RZ+.2)], STONE, (.62, .62, .95, .95))
shell.face([(RX0, FLOOR+.15, RZ+.2), (RX1, RY+.15, RZ+.2), (RX1, RY+.15, RZ), (RX0, FLOOR+.15, RZ)], STONE, 1.15)
rail([(RX0+.3, FLOOR+.13, RZ+.1), (RX1-.2, RY+.17, RZ+.1)])

# ---- other elevations, continuing anticlockwise ----
west = Wall((W0, ZF), (W0, -4.5))
for i in range(3):
    bay(west, i*west.w/3, (i+1)*west.w/3, 'plain', .3)
for a, b, n in (((W0, -4.5), (68, -4.5), 3), ((68, -4.5), (68, ZS), 2)):
    w = Wall(a, b)
    for i in range(n):
        bay(w, i*w.w/n, (i+1)*w.w/n, 'plain', .2, True)

yard = Wall((68, ZS), (-44, ZS))
GATES, PITCH = 19, 4.1
start = yard.w-GATES*PITCH          # the yard drops away west of here
for i in range(6):
    s = start/6
    bay(yard, i*s, (i+1)*s, 'plain', .2, True)
for i in range(GATES):
    a = start+i*PITCH
    b = a+PITCH
    yard.rect(shell, a, b, LOW, FLOOR, 0, STONE, .8)
    yard.rect(shell, a, a+.28, FLOOR, 4.75, 0, PANEL, (.8, .8, 1, 1))
    yard.rect(shell, b-.28, b, FLOOR, 4.75, 0, PANEL, (.8, .8, 1, 1))
    yard.reveal(shell, a+.28, b-.28, FLOOR, 4, .2, FRAME)
    yard.rect(warm if i % 3 else glass, a+.28, b-.28, FLOOR, 4, -.2, 0x5d747c, (1.3, 1.3, .85, .85))
    c = (a+b)/2
    for u in (c-.9, c, c+.9):
        yard.bar(shell, u-.04, u+.04, FLOOR, 3.35, -.2, -.1, STEEL, 'lr')
    yard.bar(shell, a+.28, b-.28, 3.35, 3.47, -.2, -.08, STEEL, 'b')
    yard.rect(shell, a+.28, b-.28, 4, 4.75, 0, PANEL, .95)
    fascia(yard, a, b, True)

# Round corner facing the crossing: tall glazing over concentric steps.
corner = [(-44, ZS), (-48.65, -12.84), (-50.39, -20.56), (-66.97, -16.63), (-64.19, -3.83), (-59.98, -.35),
          (-60.09, .96), (-58.9, 4.54), (-56.89, 7.29), (-53.2, 9.3), (-49, 10.25), (E0, ZF)]
for a, b in zip(corner, corner[1:]):
    w = Wall(a, b)
    if a == corner[0]:
        bay(w, 0, w.w, 'plain', .2, True)
    elif w.w < 1.4:
        w.rect(shell, 0, w.w, LOW, FLOOR, 0, STONE, (.62, .62, .95, .95))
        w.rect(shell, 0, w.w, FLOOR, 6.95, 0, PANEL)
        fascia(w, 0, w.w)
    elif a in corner[6:10]:
        w.rect(shell, 0, w.w, LOW, FLOOR, 0, STONE, .8)
        w.rect(shell, 0, .2, FLOOR, 6.95, 0, STEEL)
        w.rect(shell, w.w-.2, w.w, FLOOR, 6.95, 0, STEEL)
        if a in (corner[7], corner[8]):
            w.rect(shell, .2, w.w/2-1.5, FLOOR, 4.2, 0, STEEL)
            w.rect(shell, w.w/2+1.5, w.w-.2, FLOOR, 4.2, 0, STEEL)
            doors(w, w.w/2, 3)
        else:
            window(w, .2, w.w-.2, FLOOR, 4.2, 3, .7, False)
        w.rect(shell, .2, w.w-.2, 4.2, 4.6, 0, STEEL)
        window(w, .2, w.w-.2, 4.6, 6.95, 3, .7, False)
        fascia(w, 0, w.w)
    else:
        n = max(1, round(w.w/5.6))
        for i in range(n):
            bay(w, i*w.w/n, (i+1)*w.w/n, 'shop' if n > 1 else 'plain', .5)

ARC = [(-60.09, .96), (-58.9, 4.54), (-56.89, 7.29), (-53.2, 9.3), (-49, 10.25)]
HUB = (-50.6, .6)


def ring(r):
    out = []
    for x, z in ARC:
        d = math.dist((x, z), HUB)
        out.append((HUB[0]+(x-HUB[0])*(d+r)/d, HUB[1]+(z-HUB[1])*(d+r)/d))
    return out


steps, r, y = 13, 1.5, FLOOR
for p, q, s, t in zip(ring(0), ring(0)[1:], ring(r), ring(r)[1:]):
    shell.face([(p[0], y, p[1]), (s[0], y, s[1]), (t[0], y, t[1]), (q[0], y, q[1])], STONE, 1.1)
for k in range(steps):
    A, B = ring(r), ring(r+.3)
    for a, b, c, d in zip(A, A[1:], B, B[1:]):
        Wall(a, b).rect(shell, 0, math.dist(a, b), y-.165, y, 0, STONE, .72)
        shell.face([(a[0], y-.165, a[1]), (c[0], y-.165, c[1]), (d[0], y-.165, d[1]), (b[0], y-.165, b[1])], STONE, 1.12)
    r, y = r+.3, y-.165
for index in (0, -1):
    m, n = ring(0)[index], ring(r)[index]
    shut = [(m, FLOOR+.12), (ring(1.5)[index], FLOOR+.12), (n, y+.12)]
    for (p, yp), (q, yq) in zip(shut, shut[1:]):
        f = [(p[0], LOW, p[1]), (q[0], LOW, q[1]), (q[0], yq, q[1]), (p[0], yp, p[1])]
        shell.face(f, STONE, .85)
        shell.face(f[::-1], STONE, .85)
    rail([(p[0], y0, p[1]) for p, y0 in shut])
for a, b, c, d in zip(ring(0), ring(0)[1:], ring(2.6), ring(2.6)[1:]):
    w = Wall(c, d)
    w.rect(shell, 0, w.w, 4.35, 4.8, 0, NAVY)
    shell.face([(a[0], 4.8, a[1]), (c[0], 4.8, c[1]), (d[0], 4.8, d[1]), (b[0], 4.8, b[1])], WHITE)
    shell.face([(b[0], 4.35, b[1]), (d[0], 4.35, d[1]), (c[0], 4.35, c[1]), (a[0], 4.35, a[1])], TRIM, .75)
for index, turn in ((0, 1), (-1, 0)):
    a, c = ring(0)[index], ring(2.6)[index]
    q = [(a[0], 4.35, a[1]), (c[0], 4.35, c[1]), (c[0], 4.8, c[1]), (a[0], 4.8, a[1])]
    shell.face(q if turn else q[::-1], WHITE, .9)

# ---- gates: canopy along the hall and the arm beside the east boundary ----
CY = 5.1


def boards(w, u, number, deep, y=CY):
    w.bar(shell, u-.7, u+.7, y-.98, y-.04, deep-.5, deep-.34, NAVY, 'lrb')
    p, q = w(u+.7, 0, deep-.5), w(u-.7, 0, deep-.5)
    inner = Wall((p[0], p[2]), (q[0], q[2]))
    inner.rect(shell, 0, 1.4, y-.98, y-.04, 0, NAVY)
    w.number(warm, number, u, y-.5, .62, deep-.32, 0xf6f5ee)
    warm.face([w(u-.12,y-.02,2), w(u+.12,y-.02,2), w(u+.12,y-.02,4.6), w(u-.12,y-.02,4.6)], 0xe9e9df)


def post(x, z, low=-1.5):
    shell.box(x-.14, x+.14, low, CY, z-.14, z+.14, 0xb5bdbf, 'tb')
    shell.box(x-.2, x+.2, low, 2.2, z-.2, z+.2, 0xd3b23a, 'b')


# A shallow hood over the gate doors. Coaches stand right up to the wall.
CD, YC = 1.9, 4.45
yard.bar(shell, start-.3, yard.w, YC, YC+.34, 0, CD, 0xd5dadb, 'lrt')
shell.face([yard(start-.3,YC,0), yard(yard.w,YC,0), yard(yard.w,YC,CD), yard(start-.3,YC,CD)], TRIM, .72)
yard.rect(shell, start-.2, yard.w-.1, YC+.06, YC+.28, CD+.012, SKY)
for i in range(GATES):
    c = start+(i+.5)*PITCH
    # One column of the arm's boards, close to the wall.
    yard.bar(shell, c-.7, c+.7, YC-.92, YC, CD-.3, CD-.14, NAVY, 'lrb')
    yard.number(warm, 26-i, c, YC-.46, .62, CD-.12, 0xf6f5ee)
    warm.face([yard(c-1,YC-.015,.7), yard(c+1,YC-.015,.7), yard(c+1,YC-.015,.95), yard(c-1,YC-.015,.95)], 0xe9e9df)
for i in range(GATES+1):
    u = min(start+i*PITCH, yard.w-.1)
    yard.bar(shell, u-.05, u+.05, YC+.34, YC+.44, 0, CD-.1, STEEL, 'lrt')
for u in (start+14, start+56):
    yard.bar(shell, u-3, u+3, 5.02, 6.32, .15, .37, NAVY, 'lrtb')
    yard.text(warm, '타는 곳', u, 5.67, .9, .38, .01, 0xf6f5ee, 1.15)

arm = [(-50.39, -20.62), (-66.97, -16.69), (-68.23, -16.52), (-76.01, -52.13), (-70.05, -53.38), (-63.65, -25.3),
       (-59.58, -23.39), (-46.89, -26.1), (-44.74, -19.6), (-48.9, -13.6)]
shell.lid(arm, CY+.55, 0xc9cfd0)
shell.lid(arm, CY, TRIM, .72, True)
for i in range(len(arm)):
    a, b = arm[i], arm[(i+1) % len(arm)]
    w = Wall(b, a)
    w.rect(shell, 0, w.w, CY, CY+.55, 0, NAVY if w.w > 4 else WHITE)
side = Wall((-63.65, -25.3), (-70.05, -53.38))
for i in range(7):
    boards(side, (i+.5)*side.w/7, 7-i, 0)
for i in range(1, 8, 2):
    for d in (-.8, -5.2):
        x, _, z = side(i*side.w/7-.1, 0, d)
        post(x, z)
post(-47.6, -24.9)
post(-58.5, -22.6)

# ---- roofs ----
METAL, METAL_DARK = 0xa3bccb, 0x86a2b3
ZW = -4.5                              # wall between the hall and the gate strip
R0, R1, R2, R3 = (W0+.35, 3.), (-38.4, 3.6), (-53.1, -4.), (-58.7, -18.6)


def slope(points, color=METAL, shade=1.):
    """Roof facet through (x, y, z) points, always facing up."""
    (ax, _, az), (bx, _, bz), (cx, _, cz) = points[:3]
    up = (bz-az)*(cx-ax)-(bx-ax)*(cz-az) > 0
    shell.face(points if up else points[::-1], color, shade)


def sheets(e0, e1, r0, r1, n):
    """Metal sheets from eave to ridge, with a raised seam at every joint."""
    at = lambda a, b, t, y: (a[0]+(b[0]-a[0])*t, y, a[1]+(b[1]-a[1])*t)
    for i in range(n):
        t, u = i/n, (i+1)/n
        slope([at(e0, e1, t, TOP), at(e0, e1, u, TOP), at(r0, r1, u, RIDGE), at(r0, r1, t, RIDGE)],
              METAL, random.uniform(.93, 1.04))
        if i:
            g = .035/math.dist(e0, e1)
            slope([at(e0, e1, t-g, TOP+.07), at(e0, e1, t+g, TOP+.07), at(r0, r1, t+g, RIDGE+.07),
                   at(r0, r1, t-g, RIDGE+.07)], METAL_DARK)


west_eave = W0+.35
sheets((west_eave, ZF+.35), (E0, ZF+.35), R0, R1, 40)
sheets((west_eave, ZW-.35), (-44, ZW-.35), R0, R1, 40)
fan = [(E0, ZF+.35), (-49, 10.4), (-53.3, 9.45), (-57., 7.4), (-59.05, 4.6), (-60.25, .96), (-60.1, -.3), (-64.35, -3.8)]
for i, (a, b) in enumerate(zip(fan, fan[1:])):
    hub = R1 if i < 3 else R2
    slope([(a[0], TOP, a[1]), (b[0], TOP, b[1]), (hub[0], RIDGE, hub[1])], METAL, .96+.02*(i % 3))
    if i == 3:
        slope([(a[0], TOP, a[1]), (R1[0], RIDGE, R1[1]), (R2[0], RIDGE, R2[1])], METAL, .98)
sheets((-64.35, -3.8), (-67.2, -16.7), R2, R3, 6)
sheets((-48.4, -12.8), (-50.2, -20.7), R2, R3, 4)
slope([(-44, TOP, ZW-.35), (-48.4, TOP, -12.8), (R2[0], RIDGE, R2[1])], METAL, 1.02)
slope([(-44, TOP, ZW-.35), (R1[0], RIDGE, R1[1]), (R2[0], RIDGE, R2[1])], METAL, 1.02)
# Ridge cap and the two gable ends.
for a, b in ((R0, R1), (R1, R2), (R2, R3)):
    n = math.dist(a, b)
    nx, nz = -(b[1]-a[1])/n*.22, (b[0]-a[0])/n*.22
    slope([(a[0]+nx, RIDGE+.1, a[1]+nz), (b[0]+nx, RIDGE+.1, b[1]+nz), (b[0]-nx, RIDGE+.1, b[1]-nz),
           (a[0]-nx, RIDGE+.1, a[1]-nz)], WHITE)
shell.face([(W0, TOP-.1, ZF), (W0, TOP-.1, ZW), (W0, RIDGE, R0[1])], PANEL)
shell.face([(-66.97, TOP-.1, -16.63), (-50.39, TOP-.1, -20.56), (R3[0], RIDGE, R3[1])][::-1], PANEL)
# White wall standing above the gate strip, with a shallow row of windows.
upper = Wall((W0, ZW), (-44, ZW))
n = 16
for i in range(n):
    a, b = i*upper.w/n, (i+1)*upper.w/n
    upper.rect(shell, a, b, 6., 7.05, 0, WHITE)
    upper.rect(shell, a, a+1.2, 7.05, 7.95, 0, WHITE)
    upper.rect(shell, b-1.2, b, 7.05, 7.95, 0, WHITE)
    window(upper, a+1.2, b-1.2, 7.05, 7.95, 3, .3, False, .12)
upper.bar(shell, 0, upper.w, 7.95, TOP, 0, .3, WHITE, 'b')
link = Wall((-44, ZW), (-48.65, -12.84))
link.rect(shell, 0, link.w, 6., TOP, 0, WHITE)
# Strip roof, falling to the yard behind its parapet.
slope([(68, 5.85, ZS), (68, 6.5, ZW), (-44, 6.5, ZW), (-44, 5.85, ZS)], METAL, .95)
slope([(-44, 5.85, ZS), (-44, 6.5, ZW), (-48.65, 5.85, -12.84)], METAL, .95)
for a, b in (((68, ZS), (68, ZW)), ((-44, ZS), (68, ZS)), ((-48.65, -12.84), (-44, ZS)), ((68, ZW), (W0, ZW))):
    w = Wall(a, b)
    w.rect(shell, 0, w.w, 5.8, STRIP, .02, TRIM, .85)
# Small roof ventilators.
for x, z in ((36, 6.5), (12, 6), (-12, 6), (-24, 7), (-50, 3)):
    shell.drum(x, z, .42, 9.7, 11.1, 0xd6dcdd, 8)
    shell.drum(x, z, .62, 11.1, 11.35, 0xbfc8ca, 8)

# Name board over the main doors, and the corner sign towards the station.
sign = Wall((-19, ZF-1), (25, ZF-1))
mid = E0+(hall0+hall1)/2+19
sign.bar(shell, mid-12.2, mid+12.2, 8.9, 12.3, -.25, 0, WHITE, 'lrtb')
sign.bar(shell, mid-12.2, mid+12.2, 8.9, 9.12, 0, .06, NAVY, 't')
sign.text(blue, '서울남부터미널', mid, 10.75, 2.5, .01, .22, 0x1d55a5, 1.27, 0x173f7c)
back = Wall((-19+mid+12.2, ZF-1.25), (-19+mid-12.2, ZF-1.25))
back.rect(shell, 0, 24.4, 8.9, 12.3, 0, TRIM, .8)
for i in range(6):
    x, _, z = back(1.2+i*4.4, 0)
    for s in (0, 1):
        q = [(x-.07, 11.8, z), (x+.07, 11.8, z), (x+.07, 8.05, z-2.4), (x-.07, 8.05, z-2.4)]
        shell.face(q if s else q[::-1], STEEL, .9)
    shell.box(x-.08, x+.08, 8.05, 8.9, z, z+.2, STEEL, 'tb')
front.text(warm, '서울남부터미널', 3.5*size, 7.83, .74, .012, .05, 0xf6f5ee, 1.25)
yard.text(warm, '서울남부터미널', start+35, 5.57, .74, .012, .05, 0xf6f5ee, 1.25)
w = Wall(corner[8], corner[9])
w.text(warm, '매표소', w.w/2, 7.83, .74, .012, .05, 0xf6f5ee, 1.25)

write('nambu-terminal', (shell, glass, warm, blue))
