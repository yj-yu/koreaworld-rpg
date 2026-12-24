"""Dong Seoul Bus Terminal, Gangbyeonyeok-ro, Gwangjin-gu.

python scripts/blender/gen_dong_seoul_terminal.py   (bpy as a module)
blender -b --python-exit-code 1 -P scripts/blender/gen_dong_seoul_terminal.py

Plan: chunk 20_7 building 7, 119 m by 41 m with a stair core on each end.
Seven storeys above ground, finished in 1990, 36 intercity bays: Encyclopedia
of Korean Culture, https://encykorea.aks.ac.kr/Article/E0068000 (text only).
The 31.9 m height is the map's. World Imagery (viewed at 0.47 m per pixel, not
stored) shows a green waterproofed roof with a white parapet, unbroken white
bands and dark ribbon windows that wrap round both ends, blank white cores on
the yard side, and the place of the roof plant. Sign size and place, canopy
depth, mullion and bay spacing are estimates. No shop or operator names.

+Z faces the street and Gangbyeon Station, +X is north, -Z is the bus yard.
The street climbs about 5 m from the north end to the south end, so the shop
canopy steps up by one storey at the hall and every opening clears the paving.
"""
import math
from pathlib import Path
import random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bus_terminal_kit import Part, Wall, write

random.seed(1990)
bpy.ops.wm.read_factory_settings(use_empty=True)
shell = Part('Terminal_Panels', .82, .02)
glass = Part('Terminal_Glazing', .2, .35)
warm = Part('Terminal_Warm_Glow', .5, 0, (1, .83, .56), 1.3)
blue = Part('Terminal_Name_Glow', .45, 0, (.16, .42, 1), 1.9)

TILE, TRIM, STONE = 0xf0f0ec, 0xd4d5d0, 0x9a968e
SEAM, FRAME, STEEL = 0x8c877b, 0x5b6469, 0x8b969b
NAVY, WHITE, ROOF, DARK = 0x23508f, 0xf2f1ea, 0x579a78, 0x3b4043
PANES = (0x31424d, 0x374a55, 0x2b3a45, 0x3f545e, 0x2f4048)
FLOORS = (10, 14.1, 18.2, 22.3, 26.4)
TOP, PARAPET = 30.5, 31.9
X, ZF, ZB = 50.7, 21.2, -20.05


def pane(w, u0, u1, y0, y1, d, lit=.3):
    """Glass with a faint sky gradient. Blinds hang at a few heights."""
    part = warm if random.random() < lit else glass
    color = random.choice(PANES)
    blind = random.random()
    if blind < .14:
        cut = y1-(y1-y0)*random.choice((.22, .4, .62))
        w.rect(shell, u0, u1, cut, y1, d, 0xa7a79b, (.8, .8, .62, .62))
        w.rect(part, u0, u1, y0, cut, d, color, (1.2, 1.2, .9, .9))
    else:
        w.rect(part, u0, u1, y0, y1, d, color, (1.25, 1.25, .8, .8))


def ribbon(w, u0, u1, y0, y1, n, lit=.3, depth=.34):
    w.reveal(shell, u0, u1, y0, y1, depth, TRIM)
    step = (u1-u0)/n
    for i in range(n):
        pane(w, u0+i*step, u0+(i+1)*step, y0, y1, -depth, lit)
        if i:
            w.bar(shell, u0+i*step-.045, u0+i*step+.045, y0, y1, -depth, -depth+.13, FRAME,
                  'lr' if y0 < 14 else '')
    w.bar(shell, u0-.06, u1+.06, y0-.12, y0, 0, .1, TRIM, 'b')


def tiles(w, u0, u1, y0, y1, n, base=TILE):
    """Tile panels between real sealant joints, streaked under the sills."""
    step = (u1-u0)/n
    for i in range(n):
        s = random.uniform(.95, 1.03)
        a = u0+i*step+(.03 if i else 0)
        w.rect(shell, a, u0+(i+1)*step-(.03 if i < n-1 else 0), y0, y1, 0, base,
               (s*random.uniform(.82, .9), s*random.uniform(.82, .9), s, s))
        if i:
            w.rect(shell, a-.06, a, y0, y1, 0, SEAM)


def slab(w, bays, u0, u1, floors=FLOORS, bottom=8.95, n=6, lit=.16):
    """Unbroken bands: a white spandrel and a dark ribbon window per storey."""
    y = bottom
    for f in floors:
        tiles(w, u0, u1, y, f+1.05, bays)
        ribbon(w, u0, u1, f+1.05, f+3.1, bays*n, lit)
        y = f+3.1
    tiles(w, u0, u1, y, PARAPET-.1, bays)
    w.bar(shell, u0, u1, PARAPET-.1, PARAPET+.1, 0, .12, WHITE, 'tb')


def doors(w, u, floor, n=4, height=2.5):
    """Framed glass doors with pull bars and a lit transom."""
    lo = u-n*.55
    w.rect(glass, lo, lo+n*1.1, floor, floor+height, -.42, 0x4a626b, (1.4, 1.4, .9, .9))
    w.rect(warm, lo, lo+n*1.1, floor+height+.1, floor+height+.75, -.42, 0x9fb0ad)
    w.bar(shell, lo, lo+n*1.1, floor+height, floor+height+.1, -.42, -.3, STEEL, 'b')
    for i in range(n+1):
        w.bar(shell, lo+i*1.1-.05, lo+i*1.1+.05, floor, floor+height, -.42, -.32, STEEL, 'lr')
    for i in range(n):
        s = .93 if i % 2 == 0 else .13
        w.bar(shell, lo+i*1.1+s, lo+i*1.1+s+.05, floor+.85, floor+1.5, -.4, -.33, WHITE, 'lr')


def shop(w, u0, u1, ground, top, sign):
    """Recessed shopfront over a stone sill. The fascia stays blank."""
    fascia = top-.85
    w.rect(shell, u0, u0+.4, -3, top, 0, STONE, (.75, .75, 1, 1))
    w.rect(shell, u1-.4, u1, -3, top, 0, STONE, (.75, .75, 1, 1))
    a, b = u0+.4, u1-.4
    sill = ground+.35
    w.rect(shell, a, b, -3, sill, 0, STONE, .8)
    w.reveal(shell, a, b, sill, fascia, .42, DARK)
    step = (b-a)/3
    for i in range(3):
        w.rect(warm if (i+int(u0)) % 3 else glass, a+i*step, a+(i+1)*step, sill, fascia, -.42,
               random.choice((0x55676b, 0x4c6066, 0x64706d)), (1.3, 1.3, .8, .8))
        if i:
            w.bar(shell, a+i*step-.05, a+i*step+.05, sill, fascia, -.42, -.3, STEEL, 'lr')
    w.bar(shell, a, b, fascia-.75, fascia-.67, -.42, -.32, STEEL, 'b')
    w.rect(shell, a, b, fascia, top, 0, TRIM)
    w.bar(shell, a+.15, b-.15, fascia+.08, top-.1, 0, .14, sign, 'lrtb')


# ---- street front ----
front = Wall((-X, ZF), (X, ZF))
mid = X
HALL = 9.2
south, north = (1.6, mid-HALL), (mid+HALL, 2*X-1.6)
for a, b in ((0, 1.6), (2*X-1.6, 2*X)):
    front.rect(shell, a, b, -3, 8.95, 0, STONE, (.7, .7, 1, 1))
slab(front, 12, 0, 2*X)

SIGNS = (0x6d7f8d, 0x8a5a4b, 0x57705d, 0xb7ab8a, 0x4d607c)
# South: the paving reaches 2 to 3.5 m at the wall and 6.6 m at the kerb.
for i in range(6):
    size = (south[1]-south[0])/6
    shop(front, south[0]+i*size, south[0]+(i+1)*size, 3.9, 8.95, SIGNS[i % 5])
for i in range(6):
    size = (north[1]-north[0])/6
    a, b = north[0]+i*size, north[0]+(i+1)*size
    if i in (1, 4):
        c = (a+b)/2
        front.rect(shell, a, c-2.2, -3, 5.1, 0, STONE, (.75, .75, 1, 1))
        front.rect(shell, c+2.2, b, -3, 5.1, 0, STONE, (.75, .75, 1, 1))
        front.rect(shell, c-2.2, c+2.2, -3, 1.05, -.42, STONE, .7)
        front.rect(shell, c-2.2, c+2.2, 4.4, 5.1, 0, TRIM)
        front.reveal(shell, c-2.2, c+2.2, 1.05, 4.4, .42, DARK)
        doors(front, c, 1.05)
    else:
        shop(front, a, b, 1.5, 5.1, SIGNS[(i+2) % 5])
    front.rect(shell, a, b, 5.1, 6.15, 0, TILE, .9)
    front.rect(shell, a, a+.45, 6.15, 8.2, 0, TILE)
    front.rect(shell, b-.45, b, 6.15, 8.2, 0, TILE)
    ribbon(front, a+.45, b-.45, 6.15, 8.2, 4, .5)
    front.rect(shell, a, b, 8.2, 8.95, 0, TILE, .95)


def canopy(w, u0, u1, y, deep, lamps):
    """Cantilevered metal canopy. Its rods are fixed two metres above."""
    w.bar(shell, u0, u1, y, y+.55, 0, deep, 0xc9ced0, 'lrt')
    w.rect(shell, u0+.1, u1-.1, y+.12, y+.42, deep+.012, NAVY)
    p = w
    shell.face([p(u0,y,0), p(u1,y,0), p(u1,y,deep), p(u0,y,deep)], 0xb8bcbb, .75)
    step = (u1-u0)/lamps
    for i in range(lamps):
        c = u0+(i+.5)*step
        warm.face([p(c-.9,y-.015,deep*.45), p(c+.9,y-.015,deep*.45), p(c+.9,y-.015,deep*.45+.3),
                   p(c-.9,y-.015,deep*.45+.3)], 0xe9e5d6)
        for s in (-.05, .05):
            shell.face([p(c+s,y+.55,deep-.4), p(c-s,y+.55,deep-.4), p(c-s,y+2.6,.01), p(c+s,y+2.6,.01)], STEEL)


canopy(front, south[0], south[1], 9.15, 3.4, 9)
canopy(front, north[0], north[1], 5.2, 3.4, 9)

# Central ticket hall: a two-storey block in front of the bands.
HTOP = 11
hall = Wall((-HALL, ZF+1.6), (HALL, ZF+1.6))
W = hall.w
for a, b in ((-HALL, -HALL), (HALL, HALL)):
    s = Wall((a, ZF), (a, ZF+1.6)) if a < 0 else Wall((a, ZF+1.6), (a, ZF))
    s.rect(shell, 0, 1.6, -3, HTOP, 0, TILE, (.7, .7, .92, .92))
for a, b in ((0, 1.5), (W-1.5, W)):
    hall.rect(shell, a, b, -3, HTOP, 0, TILE, (.78, .78, 1.05, 1.05))
hall.rect(shell, 1.5, W-1.5, -3, 2.05, -.42, STONE, .7)
hall.reveal(shell, 1.5, W-1.5, 2.05, 8.7, .42, DARK)
for u in (4.3, W/2, W-4.3):
    doors(hall, u, 2.05, 4, 2.6)
edges = [1.5, 2.1, 6.5, W/2-2.2, W/2+2.2, W-6.5, W-2.1, W-1.5]
for a, b in zip(edges[::2], edges[1::2]):
    hall.rect(shell, a, b, 2.05, 5.4, -.4, STONE)
hall.rect(shell, 1.5, W-1.5, 5.4, 5.8, -.36, STEEL)
for i in range(10):
    a = 1.5+i*(W-3)/10
    hall.rect(warm, a, a+(W-3)/10, 5.8, 8.7, -.42, 0x5a7078, (1.3, 1.3, .8, .8))
    if i:
        hall.bar(shell, a-.05, a+.05, 5.8, 8.7, -.42, -.28, STEEL, 'lr')
hall.rect(shell, 1.5, W-1.5, 8.7, 10.6, 0, WHITE, .95)
hall.text(blue, '동서울종합터미널', W/2, 9.65, 1.25, .01, .1, 0x1d55a5, 1.2)
hall.rect(shell, 1.5, W-1.5, 10.6, HTOP, 0, TRIM)
shell.box(-HALL, HALL, HTOP-.02, HTOP, ZF, ZF+1.6, TRIM, 'bf')
# Large letters on the blank band under the parapet, facing the station.
front.text(blue, '동서울종합터미널', X, 30.62, 1.75, .02, .2, 0x1d55a5, 1.5, 0x173f7c)
entry = Wall((-HALL, ZF+1.6), (HALL, ZF+1.6))
canopy(entry, .2, W-.2, 7.9, 3.6, 5)

# ---- bus yard side ----
yard = Wall((X, ZB), (-X, ZB))
for a, b in ((0, .7), (2*X-.7, 2*X)):
    yard.rect(shell, a, b, -3, 8.95, 0, TILE, (.7, .7, 1, 1))
slab(yard, 12, 0, 2*X, n=4)
BAYS = 24
size = (2*X-1.4)/BAYS
yard.rect(shell, .7, 2*X-.7, -3, .7, 0, STONE, .7)
yard.rect(shell, .7, 2*X-.7, 4.3, 6.15, 0, TILE, .85)
for i in range(BAYS):
    a = .7+i*size
    b = a+size
    # Gate doors behind each bay, waiting room windows between them.
    yard.rect(shell, a, a+.3, .7, 4.3, 0, TRIM, (.75, .75, .95, .95))
    yard.rect(shell, b-.3, b, .7, 4.3, 0, TRIM, (.75, .75, .95, .95))
    ground = {4: 1.2, 5: 1.2}.get(i//3, .75)
    if 16 <= i <= 20:
        ground = 2.1 if i in (18, 19) else 1.75
    if i % 2 == 0:
        yard.rect(glass, a+.3, b-.3, .7, 4.3, -.2, 0x4d646c, (1.3, 1.3, .8, .8))
    else:
        yard.rect(warm, a+.3, b-.3, .7, 4.3, -.2, 0x5b6f74, (1.3, 1.3, .8, .8))
    yard.reveal(shell, a+.3, b-.3, .7, 4.3, .2, DARK)
    c = (a+b)/2
    for u in (c-.95, c, c+.95):
        yard.bar(shell, u-.04, u+.04, .7, 3.3, -.2, -.1, STEEL, 'lr' if u == c else '')
    yard.bar(shell, a+.3, b-.3, 3.3, 3.42, -.2, -.08, STEEL, 'b')
for i in range(12):
    s = (2*X-1.4)/12
    a, b = .7+i*s, .7+(i+1)*s
    yard.rect(shell, a, a+.3, 6.15, 8.2, 0, TILE)
    yard.rect(shell, b-.3, b, 6.15, 8.2, 0, TILE)
    ribbon(yard, a+.3, b-.3, 6.15, 8.2, 3, .45)
yard.rect(shell, .7, 2*X-.7, 8.2, 8.95, 0, TILE, .95)

# Long platform roof. Steel columns stand between alternate bays.
CY, CD = 5.15, 10.5
yard.bar(shell, .2, 2*X-.2, CY, CY+.7, 0, CD, 0xc4cacb, 'lrt')
shell.face([yard(.2,CY,0), yard(2*X-.2,CY,0), yard(2*X-.2,CY,CD), yard(.2,CY,CD)], 0xaab0ae, .72)
yard.rect(shell, .3, 2*X-.3, CY+.14, CY+.56, CD+.012, NAVY)
for i in range(0, BAYS+1, 2):
    u = min(max(.7+i*size, .9), 2*X-.9)
    x, _, z = yard(u, 0, CD-1.3)
    shell.box(x-.17, x+.17, -2, CY, z-.17, z+.17, 0xaeb6b8, 'tb')
    shell.box(x-.24, x+.24, -2, 2.6, z-.24, z+.24, 0xd3b23a, 'b')
    yard.bar(shell, u-.12, u+.12, CY-.34, CY, .02, CD-.3, STEEL, 'lrb')
for i in range(BAYS):
    u = .7+(i+.5)*size
    yard.bar(shell, u-.75, u+.75, CY-1.02, CY-.04, CD-.5, CD-.32, NAVY, 'lrb')
    back = Wall(*[(yard(v,0,CD-.5)[0], yard(v,0,CD-.5)[2]) for v in (u+.75, u-.75)])
    back.rect(shell, 0, 1.5, CY-1.02, CY-.04, 0, NAVY)
    yard.number(warm, i+1, u, CY-.52, .66, CD-.3, 0xf6f5ee)
    warm.face([yard(u-.12,CY-.02,3), yard(u+.12,CY-.02,3), yard(u+.12,CY-.02,6.5), yard(u-.12,CY-.02,6.5)], 0xe9e9df)
for u in (17, 51, 85):
    yard.bar(shell, u-3.4, u+3.4, 6.05, 7.55, CD-.5, CD-.25, NAVY, 'lrtb')
    yard.text(warm, '타는 곳', u, 6.8, 1, CD-.245, .01, 0xf6f5ee, 1.15)

# ---- end walls and stair cores ----
def storeys(w, u0, u1, y0, y1, low=.86):
    """Blank tile with a joint at every floor and rain streaks below it."""
    cuts = [y0, *[f for f in (10, 14.1, 18.2, 22.3, 26.4, 30.5) if y0+.5 < f < y1-.5], y1]
    for a, b in zip(cuts, cuts[1:]):
        s = random.uniform(.96, 1.02)
        w.rect(shell, u0, u1, a+(.07 if a > y0 else 0), b, 0, TILE, (low*s, low*s, s, s))
        if a > y0:
            w.rect(shell, u0, u1, a, a+.07, 0, SEAM)


def wing(points, sign):
    """Closed outline from the street corner round the core to the yard."""
    for i, (a, b) in enumerate(zip(points, points[1:])):
        w = Wall(a, b)
        stair = w.w > 8 and abs(w.o[0]) > .9 and abs(a[0]) > 56
        for y0, y1 in ((-3, 1.7), (1.76, 3.4), (3.46, 5.1)):
            w.rect(shell, 0, w.w, y0, y1, 0, STONE, (.8, .8, .97, .97))
            if y0 > 0:
                w.rect(shell, 0, w.w, y0-.06, y0, 0, DARK)
        if w.w > 8 and (stair or sign > 0 or a[1] > 0):
            # The bands run round the corner and over the street half of the core.
            n = 2
            y = 5.1
            for f in (6.15, *[v+1.05 for v in FLOORS]):
                tiles(w, 0, w.w, y, f, n)
                ribbon(w, 0, w.w, f, f+2.05, 6, .2)
                y = f+2.05
            tiles(w, 0, w.w, y, PARAPET+.1, n)
        else:
            storeys(w, 0, w.w, 5.1, PARAPET+.1)


wing([(X, ZF), (X, 10.8), (56.6, 10.8), (57.6, 9.6), (57.6, .7), (59.4, -.4), (59.4, -7.9), (58, -9.1),
      (X, -9.1), (X, ZB)], 1)
wing([(-X, ZB), (-X, -9.2), (-57.3, -9.2), (-58.6, -8), (-58.6, -.4), (-57.4, .7), (-56.3, 9.8), (-55.2, 10.8),
      (-X, 10.8), (-X, ZF)], -1)

# ---- roof ----
shell.lid([(-X, ZF), (X, ZF), (X, ZB), (-X, ZB)], TOP, ROOF, .9)
for a, b in (((X-.35, ZF-.35), (-X+.35, ZF-.35)), ((-X+.35, ZF-.35), (-X+.35, ZB+.35)),
             ((-X+.35, ZB+.35), (X-.35, ZB+.35)), ((X-.35, ZB+.35), (X-.35, ZF-.35))):
    Wall(a, b).rect(shell, 0, Wall(a, b).w, TOP, PARAPET+.1, 0, TRIM, .8)
for box in ((-X, X, ZF-.35, ZF), (-X, X, ZB, ZB+.35), (-X, -X+.35, ZB+.35, ZF-.35), (X-.35, X, ZB+.35, ZF-.35)):
    x0, x1, z0, z1 = box
    shell.face([(x0, PARAPET+.1, z1), (x1, PARAPET+.1, z1), (x1, PARAPET+.1, z0), (x0, PARAPET+.1, z0)], TRIM, 1.05)
for s, outline in ((1, [(X, 10.8), (56.6, 10.8), (57.6, 9.6), (57.6, .7), (59.4, -.4), (59.4, -7.9), (58, -9.1), (X, -9.1)]),
                   (-1, [(-X, -9.2), (-57.3, -9.2), (-58.6, -8), (-58.6, -.4), (-57.4, .7), (-56.3, 9.8), (-55.2, 10.8), (-X, 10.8)])):
    shell.lid(outline, TOP, ROOF, .95)
    for a, b in zip(outline, outline[1:]):
        w = Wall(b, a)
        w.rect(shell, 0, w.w, TOP, PARAPET+.1, .02, TRIM, .85)

# Roof plant where the satellite shows it: two lift houses, a screened cooling
# tower at the south end, a row of ducts at the north end, a low upstand.
def house(x0, x1, z0, z1, h, color=0xd9dad5):
    shell.box(x0, x1, TOP, TOP+h, z0, z1, color, 'b')
    shell.box(x0-.25, x1+.25, TOP+h, TOP+h+.2, z0-.25, z1+.25, WHITE, '')
    for a, b in (((x0, z1), (x1, z1)), ((x0, z0), (x0, z1))):
        w = Wall(a, b)
        for j in range(4):
            w.bar(shell, 1, w.w-1, TOP+h-2.1+j*.42, TOP+h-1.86+j*.42, 0, .1, DARK, 'tb')


house(-31.5, -22.5, -11, -3, 3.8)
house(33.5, 42.5, -11, -2, 4)
shell.drum(-27, -7, 1.6, TOP+4, TOP+6.2, 0x9fb3bb, 14)
for x0, x1, z0, z1 in ((-49.5, -37.5, 1, 1.25), (-49.5, -37.5, -13.25, -13), (-49.5, -49.25, -13, 1), (-37.75, -37.5, -13, 1)):
    shell.box(x0, x1, TOP, TOP+2.6, z0, z1, 0x9db0a4, 'b')
for z in (-10, -6, -2):
    shell.box(-46.5, -40.5, TOP+.3, TOP+2.3, z-1.5, z+1.5, 0xb9c0bf, 'b')
    for x in (-45, -42):
        shell.drum(x, z, 1.15, TOP+2.3, TOP+2.8, 0x6b7478, 12)
for x in (21.5, 24, 26.5, 29):
    shell.box(x-.7, x+.7, TOP+.4, TOP+1.7, -14, -1, 0xe3e4e0, 'lr')
for x in (46, 48.6):
    for z in (-16.5, -13.5, -10.5):
        shell.box(x-.9, x+.9, TOP+.2, TOP+1.7, z-1, z+1, 0xc3c7c5, 'b')
shell.box(-35, 33, TOP, TOP+.45, -8.7, -8.45, WHITE, 'b')
for x in (-35, -8, 18):
    shell.box(x-.12, x+.12, TOP, TOP+.45, ZB+.35, -8.7, WHITE, 'b')

write('dong-seoul-terminal', (shell, glass, warm, blue))
