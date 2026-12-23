"""Forest lodge (guest room block) of Yumyeongsan National Recreation Forest.

Metres, front toward -Y, which faces the park road to the west in the world.
The block of 23.5 by 15.6 m comes from the map. A satellite picture shows a
plain olive brown gable roof with its ridge along the block and one pale flat
roofed part breaking the west eave. Two storeys, log siding over a stone base,
balconies and the entrance are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_forest_kit import (bar, block, courses, fence, finish, finishes, flight, gable,
                                 gable_end, planks, rng, sides, tint, window)

BASE, FLOOR, UPPER, EAVE, RISE = -2.6, .55, 3.45, 6.3, 3.4
MID = 1.7  # The entrance bay sits a little south of the middle.
LOG, BEAM, STONE, ROOF, TRIM = '9b6d42', '5e432e', '8f897e', '58503f', 'd2c5aa'
X, Y = 11.75, 7.0
wall, glass, glow = finishes((.8, .56, .3), 'Log siding and shingles')


def logs(bay, x0, x1, lo, hi, row=.29):
    """Rounded log courses: lit upper half and shaded lower half."""
    n = round((hi-lo)/row)
    for i in range(n):
        a, h = lo+(hi-lo)*i/n, (hi-lo)/n
        c = tint(LOG, .07)
        k = bytes(int(v*.72) for v in bytes.fromhex(c)).hex()
        wall.face([k, k, c, c], [bay.at(x0, a, .02), bay.at(x1, a, .02), bay.at(x1, a+h*.45, .09), bay.at(x0, a+h*.45, .09)])
        wall.face(c, [bay.at(x0, a+h*.45, .09), bay.at(x1, a+h*.45, .09), bay.at(x1, a+h, .02), bay.at(x0, a+h, .02)])


def pane(bay, x, w, lo, hi, lit=.35, parts=2):
    window(wall, glow if rng.random() < lit else glass, bay, x, w, lo, hi, rng.choice(['55666b', '4a5a60', '62747a']),
           TRIM, parts, out=.16, sill=TRIM)


def body():
    block(wall, LOG, -X, X, -Y, Y, BASE, EAVE)
    front, right, back, left = faces = sides(-X, X, -Y, Y)
    for k, bay in enumerate(faces):
        courses(wall, STONE, bay, 0, bay.width, BASE+1, FLOOR+1.05, .3, .62, .1, .16)
        bay.ledge(wall, 'b0a99b', 0, bay.width, FLOOR+1.05, FLOOR+1.15, .17)
        logs(bay, 0, bay.width, FLOOR+1.15, UPPER-.18)
        logs(bay, 0, bay.width, UPPER+.12, EAVE)
        bay.ledge(wall, BEAM, -.12, bay.width+.24, UPPER-.18, UPPER+.12, .2)
    for x in (-X+.08, X-.08):
        for y in (-Y+.08, Y-.08):
            wall.box(BEAM, x, y, .5, .5, BASE+1, EAVE)
    for bay in (right, left):
        gable_end(wall, LOG, bay, EAVE, RISE)
        rows = 12
        for i in range(rows):
            a, b = RISE*i/rows, RISE*(i+1)/rows
            u, v = Y*a/RISE, Y*b/RISE
            c = tint(LOG, .07)
            k = bytes(int(q*.72) for q in bytes.fromhex(c)).hex()
            wall.face([k, k, c, c], [bay.at(u, EAVE+a, .03), bay.at(2*Y-u, EAVE+a, .03),
                                     bay.at(2*Y-v, EAVE+b, .09), bay.at(v, EAVE+b, .09)][:4 if i < rows-1 else 4])
        pane(bay, 5.9, 2.2, EAVE+.75, EAVE+2.1, 1)
        bay.panel(wall, BEAM, 6.6, .8, EAVE+2.75, EAVE+3.15, .12)
        for u in (2, 10.2):
            pane(bay, u, 1.7, FLOOR+1.35, FLOOR+2.45)
            pane(bay, u, 1.7, UPPER+.9, UPPER+2.2)
        bay.panel(wall, '55432f', 6.35, 1.2, UPPER+.1, UPPER+2.15, .13)
    gable(wall, ROOF, -X, X, -Y, Y, EAVE, RISE, .9, .85, seam=99, soffit='8b6a47', fascia=BEAM, rib=False)
    # Shingle courses, each a little proud of the one below.
    n = 13
    for s in (-1, 1):
        for i in range(n):
            a, b = i/n, (i+1)/n
            e, t = Y+.9, RISE+RISE*.9/Y
            m = 10
            for j in range(m):
                u, v = -X-.85+(2*X+1.7)*j/m, -X-.85+(2*X+1.7)*(j+1)/m
                q = [(u, s*e*(1-a), EAVE+RISE-t*(1-a)+.075), (v, s*e*(1-a), EAVE+RISE-t*(1-a)+.075),
                     (v, s*e*(1-b), EAVE+RISE-t*(1-b)+.03), (u, s*e*(1-b), EAVE+RISE-t*(1-b)+.03)]
                wall.face(tint(ROOF, .09), q if s < 0 else q[::-1])
    # Rear stair hall and small windows.
    for u in (1.4, 5.2, 9, 13.2, 17, 20.6):
        for z in (FLOOR+.35, UPPER):
            pane(back, u, 1.2, z+1, z+2.05, .2)


def rooms():
    """Two rooms on each side of the entrance bay, with a balcony each."""
    front = sides(-X, X, -Y, Y)[0]
    for x in (-9.35, -5.2, 6.2, 9.9):
        for z in (FLOOR, UPPER):
            u = x+X-1.25
            lit = rng.random() < .5
            window(wall, glow if lit else glass, front, u, 2.5, z+.12, z+2.2, '5b6d72', TRIM, 3, out=.17)
            front.panel(wall, tint('cfc4ab'), u+.05, .7, z+.15, z+2.17, .11)
        for z in (FLOOR, UPPER):
            planks(wall, '96734d', x-1.85, x+1.85, -Y-1.6, -Y, z, .27, .16)
            fence(wall, [(x-1.8, -Y-.05, z), (x-1.8, -Y-1.55, z), (x+1.8, -Y-1.55, z), (x+1.8, -Y-.05, z)], 1.08, .45,
                  '8a6340', BEAM, (.12,), .06)
        for s in (-1, 1):
            wall.box(BEAM, x+s*1.8, -Y-1.55, .2, .2, BASE, UPPER+1.05)
        # Lamp under each upper balcony.
        glow.box('f0d6a0', x, -Y-.2, .22, .16, UPPER-.5, UPPER-.24)
    for z in (FLOOR, UPPER):
        pane(front, X-2.6, 1.3, z+.95, z+2.1)


def entry():
    """Projecting stair bay with a pale flat roof, glazed over both floors."""
    y0, w, top = -Y-1.9, 2.4, EAVE+.75
    l, r = MID-w, MID+w
    block(wall, LOG, l, r, y0, -Y+2.6, BASE, top)
    front, right, _, left = sides(l, r, y0, -Y+2.6)
    for bay in (front, right, left):
        courses(wall, STONE, bay, 0, bay.width, BASE+1, FLOOR+1.05, .3, .62, .1, .16)
        logs(bay, 0, bay.width, FLOOR+1.15, top)
    for x in (l+.08, r-.08):
        wall.box(BEAM, x, y0+.08, .5, .5, BASE+1, top)
    front.panel(wall, BEAM, .95, 3.2, top-.02, top+.12, .14)
    window(wall, glow, front, 1.1, 2.9, UPPER+.35, top-.3, 'b89a68', TRIM, 3, UPPER+1.9, out=.17)
    # Pale flat roof with a low metal edge.
    block(wall, 'c9c6b8', l-.35, r+.35, y0-.35, -Y+2.9, top, top+.28, True)
    wall.face('d8d5c8', [(l-.15, y0-.15, top+.29), (r+.15, y0-.15, top+.29), (r+.15, -Y+2.7, top+.29), (l-.15, -Y+2.7, top+.29)])
    # Doors, canopy on log posts, stone steps.
    front.panel(wall, BEAM, 1.2, 2.7, FLOOR, FLOOR+2.4, .15)
    for i in range(2):
        front.panel(glow, 'b9965f', 1.35+1.25*i, 1.15, FLOOR+.1, FLOOR+2.25, .17)
        front.panel(wall, 'c9b48a', 2.36+.3*i, .06, FLOOR+.8, FLOOR+1.5, .2)
    d = y0-2.3
    block(wall, 'a39b8d', l-.1, r+.1, d-.1, y0, BASE, FLOOR)
    flight(wall, 'aaa294', MID, d-.1, 3.6, FLOOR, -.1, .36, BASE)
    for x in (l+.15, r-.15):
        wall.box(BEAM, x, d+.15, .26, .26, FLOOR, FLOOR+2.55)
        bar(wall, BEAM, [(x, d+.2, FLOOR+1.9), (x, d+1, FLOOR+2.5)], .14, .14)
    bar(wall, BEAM, [(l-.2, d+.15, FLOOR+2.5), (r+.2, d+.15, FLOOR+2.5)], .24, .22)
    for s in (-1, 1):
        q = [(MID+s*(w+.3), d-.3, FLOOR+2.72), (MID+s*(w+.3), y0, FLOOR+2.72), (MID, y0, FLOOR+3.25), (MID, d-.3, FLOOR+3.25)]
        wall.face(tint(ROOF), q if s > 0 else q[::-1])
        wall.face('8b6a47', [(x, y, z-.1) for x, y, z in (q[::-1] if s > 0 else q)])
    wall.face(LOG, [(l-.3, d-.28, FLOOR+2.64), (r+.3, d-.28, FLOOR+2.64), (MID, d-.28, FLOOR+3.22)])
    glow.box('f3dcab', MID, d+1.2, .4, .4, FLOOR+2.45, FLOOR+2.62)


def yard():
    # Outdoor table deck at the south end and gas cage.
    planks(wall, '8c6c49', X+.1, X+4.2, -4.5, 3, .32, .3, .5, 'y')
    fence(wall, [(X+4.1, -4.4, .32), (X+4.1, 2.9, .32), (X+.3, 2.9, .32)], 1.05, 1.5, '86613e', BEAM)
    for y in (-2.6, .9):
        wall.box(tint(LOG), X+2.1, y, 1.8, .8, 1.02, 1.1)
        for s in (-1, 1):
            wall.box(tint(LOG), X+2.1, y+s*.75, 1.8, .3, .74, .8)
            wall.box(BEAM, X+2.1+s*.65, y, .12, 1.7, .32, .74)
            wall.box(BEAM, X+2.1+s*.65, y, .12, .5, .74, 1.02)
    for i in range(3):
        wall.box('c9ccca', 6.5+1.3*i, Y+.5, 1, .45, FLOOR, FLOOR+.8)


body()
rooms()
entry()
yard()
finish('forest-gapyeong-yumyeongsan', wall, glass, glow)
