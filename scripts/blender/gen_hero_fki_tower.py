"""Yeouido FKI Tower and Conference Center, folded curtain wall and barrel roof.

Blender 4.3 with Pillow, from the repository root
  blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_hero_fki_tower.py -- raw.glb
  cp raw.glb fki-tower.glb
  node scripts/compress-heroes.mjs fki-tower.glb

Photographs and project references reviewed 2026-12-16, for proportions only
  https://tower.fki.or.kr/site/about/building.do
  FKI Tower, completed 2013-09-23. 245.47 m architectural height, 50 floors.
  https://tower.fki.or.kr/site/about/gallery.do
  FKI views 1-20 including glazed garden entrance, east and west elevations,
  roof arrays and dusk. Lobby views 4, 13, 16, 17. Conference Center views
  2, 4, 6, 9, 11-16 show the Yeoui-daero end, wings, bridge and side doors.
  https://www.smithgill.com/work/fki/
  https://www.smithgill.com/media/pdfs/Fki_for_web_4.pdf
  AS+GG 2014 profile, 15 degree vision glass, 30 degree spandrel, atriums.
  https://www.skyscrapercenter.com/building/fki-tower/8829
  CTBUH profile, 2013. Facade and roof details by AS+GG, inside the atrium,
  lobby and entrance. CTBUH and AS+GG differ on the second solar elevation.
  The dark cell finish here is concentrated on SW and SE above level 14.
  https://commons.wikimedia.org/wiki/File:FKI타워(에프케이아이타워)_2025.jpg
  2025 park side view across Yeoui-daero, NW and SW atrium glazing.
  https://www.openstreetmap.org/way/681805210
  https://www.openstreetmap.org/way/681805214
  OpenStreetMap contributors, office way revised 2025, hall way 2019.

Game coordinates are metres, y up. The runtime applies +0.66435 rad yaw.
-x faces SW, +z faces SE into the garden, -z faces the park and Yeoui-daero.
The conference shell accommodates the game's existing c_-11_9 #28 and its
16 m roof. The separate library and street furniture stay in the chunk.
The street slope, canopy projection, vent and mullion pitches, garden bays,
hall curve, roof height and lighting are estimates. The sloping shell and
bridge are overhead, with no ground rungs across the pedestrian approach.
No photographs, signage, brand marks or external texture files are used.
"""
from math import sin, cos, pi, radians, tan, hypot
from pathlib import Path
import random
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageChops


WIDTH, HEIGHT = 1536, 1024
WALL = 'Yeouido_anodised_metal'
SOLAR = 'Yeouido_solar_laminate'
GLASS = 'Yeouido_windows_glow'
UV = {}
UP = Vector((0., 1., 0.))
FOOT = -2.55
TOP = 245.47
STEP = 4.77
VISION = STEP*tan(radians(30))/(tan(radians(15))+tan(radians(30)))
FOLD = VISION*tan(radians(15))
RIDGE = .53
RECESS = RIDGE - FOLD


def atlas():
    """Paired albedo and emission maps. No UV tiling or runtime shader code."""
    day = Image.new('RGB', (WIDTH, HEIGHT), '#718494')
    night = Image.new('RGB', (WIDTH, HEIGHT), (0, 0, 0))
    d, e = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(20130923)
    rnd = rng.random

    def tint(a, t):
        return tuple(max(0, min(255, round(v*t))) for v in a)

    def box(x, y, w, h, color, emission=None):
        rect = (x, y, x+w-1, y+h-1)
        assert w >= 1 and h >= 1
        d.rectangle(rect, fill=color)
        if emission is not None:
            e.rectangle(rect, fill=emission)

    def line(pts, color, emission=None, pen=1):
        d.line(pts, fill=color, width=pen)
        if emission is not None:
            e.line(pts, fill=emission, width=pen)

    def poly(pts, color, emission=None):
        d.polygon(pts, fill=color)
        if emission is not None:
            e.polygon(pts, fill=emission)

    black = (0, 0, 0)
    frame = (47, 61, 65)
    silver = (204, 210, 209)
    ice = (190, 224, 241)
    straw = (255, 237, 191)
    amber = (255, 194, 122)

    # A 3.3 m cassette, low operable light, clerestory rail and mirrored city.
    # Each course takes a phase-shifted strip. Darker garden voids interrupt it.
    office = [
        (80, 104, 111), (79, 99, 111), (87, 109, 124), (89, 111, 126),
        (104, 127, 139), (110, 133, 150), (116, 140, 157), (123, 148, 165),
        (131, 155, 174), (140, 166, 185), (149, 170, 186), (155, 175, 194),
        (80, 103, 118), (70, 90, 108), (116, 132, 145)
    ]
    for row, base in enumerate(office):
        y = 2+row*41
        light = None
        for j in range(24):
            x = j*40
            hue = tint(base, (.95+.10*rnd()) if row >= 4 else (.85+.23*rnd()))
            if row in (12, 13):
                hue = tint(base, .88+.25*rnd())
            if j == 0 or rnd() < .36:
                light = rng.choice([ice, (244, 249, 240), straw, (210, 231, 225)])
                strength = (.60+.32*rnd()) if rnd() < (.78 if row in (1, 3, 5, 7, 9) else .64) else (.055+.095*rnd())
                if row == 12:
                    strength = .11+.18*rnd()
                if row in (13, 14):
                    strength = .02+.032*rnd()
            lit = tint(light, strength*(.84+.22*rnd()))
            # The upper slab hides a recessed strip light. Blinds fall to varied heights.
            box(x, y-2, 40, 41, hue, lit)
            box(x+1, y, 38, 7, tint(hue, 1.07), tint(lit, 1.2))
            box(x+3, y+3, 19, 2, tint(hue, 1.11), tint(lit, 1.65))
            box(x+27, y+4, 7, 1, tint(hue, 1.08), tint(lit, 1.34))
            if rnd() < .32:
                depth = rng.choice([7, 12, 21, 25])
                box(x+2, y+1, 36, depth, tint(hue, 1.035), tint(lit, .68))
                for yy in range(y+2, y+depth+1, 3):
                    box(x+2, yy, 36, 1, hue, tint(lit, .72))
            if j % 3 == 2:
                box(x+32, y+2, 5, 31, tint(hue, .91), tint(lit, .53))
            # Broken reflections of neighbouring buildings occupy the low glass.
            if row < 6 or row == 12:
                dx = rng.choice([-3, 1, 4])
                roof = 8+round(8*(1+sin((j+row)*.75)))+row%3
                under = tint(hue, .81+.12*rnd())
                # A row of thin floor streaks kinks slightly at every seam.
                poly([(x+2, y+roof), (x+37, y+roof-3), (x+36, y+33),
                      (x+2, y+33)], under)
                for zz in range(roof+1, 31, 5):
                    line([(x+2, y+zz), (x+37, y+zz-2)], tint(under, 1.13))
                for u in range(4, 34, 8):
                    line([(x+u, y+roof), (x+u+dx, y+30)], tint(under, .90))
                if j%3 == 0 and row<3:
                    box(x+10, y+3, 4, 25, tint(under, 1.23), tint(lit, .62))
            if row == 12:
                for b in range(2):
                    box(x+9+b*12, y+1, 3, 34, tint(hue, 1.22), tint(lit, .45))
            if row == 14:
                for q in range(3, 35, 3):
                    box(x, y+q, 40, 1, tint(hue, .8), black)
            if rnd() < .64:
                box(x+8, y+24, 8, 4, tint(hue, .96), tint(lit, .31))
                box(x+5, y+28, 23, 2, tint(hue, .93), tint(lit, .53))
            box(x, y+29, 40, 8, tint(hue, .92), tint(lit, .55))
            box(x, y+28, 40, 1, silver, tint(lit, .13))
            box(x+20, y+29, 1, 7, silver, black)
            if row not in (12, 13, 14) and row >= 3 and rnd() < .65:
                # A partially opened sash is seen as a dark slot and silver lip.
                box(x+2, y+29, 18, 7, (48, 57, 65), tint(lit, .12))
                poly([(x+2, y+30), (x+16, y+31), (x+18, y+35), (x+2, y+35)],
                     tint(hue, 1.19), tint(lit, .79))
            box(x, y+9, 40, 1, tint(hue, .83), tint(lit, .28))
            box(x, y, 1, 37, silver, tint(lit, .18))
            box(x+39, y, 1, 37, frame, black)
            box(x, y, 40, 1, silver, black)
            box(x, y+36, 40, 1, frame, black)

    def reflected_row(x, y, w, h, slope, dark):
        # Multiple depth planes. Only the day coat reflects the garden edge.
        ref = random.Random(w*714+h)
        for i in range(7):
            xx = x+round(w*i/7)
            span = round(w/7)
            mid = y+int(h*(.39+.16*ref.random()))
            for yy in range(mid, y+h-1, max(4, int(h/14))):
                line([(xx, yy), (xx+span-2, yy+slope)], tint(dark, 1.08+i%2*.05))
            for dx in range(3, span-1, 10):
                line([(xx+dx, mid), (xx+dx, y+h-2)], tint(dark, .97+i%2*.09))
        for i in range(15):
            # Fine, distant branches and layered flecks in the lower glazing.
            u = x+round((i+.5+ref.uniform(-.33,.33))*w/15)
            H = round(h*(.11+.32*ref.random()))
            v = y+h-H
            line([(u, y+h-1), (u+1, v)], tint(dark, .67), pen=2)
            for sign in (-1, 1):
                for j in range(5):
                    end = u+round(sign*ref.random()*w/31)
                    end = min(x+w-7, max(x+6, end))
                    top = v+round(ref.random()*H*.45)
                    line([(u, v+int(H*.63)), (end, top)], tint(dark, .73))
                    for k in range(4):
                        px, py = end+ref.randint(-4, 4), top+ref.randint(-2, 3)
                        d.ellipse((px-2, py-2, px+2, py+1),
                                  tint((73, 89, 79), ref.choice([.83, .93, 1., 1.1])))

    def shade_area(bounds, fn, both=True):
        # Deliberate broad tonal ramps keep the indexed maps compact.
        x, y, u, v = bounds
        ramp = Image.new('RGB', (u-x, v-y))
        rr = ImageDraw.Draw(ramp)
        for j in range(0, v-y, 4):
            for i in range(0, u-x, 4):
                c = max(0, min(255, round(fn(i/(u-x), j/(v-y))*255)))
                rr.rectangle((i, j, i+3, j+3), fill=(c, c, c))
        for source in ([day, night] if both else [day]):
            source.paste(ImageChops.multiply(source.crop(bounds), ramp), (x, y))

    # A separate long atlas of hall glass. The dark gasket lines are backed by
    # actual projecting ribs. The silhouettes behind them imply atrium depth.
    def hall(x0, y0, w, h, face, bays):
        def xy(a, b):
            return x0+round(w*a), y0+round(h*b)

        def band(a, b, c, d0, m, l=None):
            x, y = xy(a, b)
            right, bottom = xy(c, d0)
            box(x, y, max(1, right-x), max(1, bottom-y), m, l)

        def fan(path, m, l=None):
            poly([xy(a, b) for a, b in path], m, l)

        def rail(path, m, l=None, pen=1):
            line([xy(a, b) for a, b in path], m, l, pen)

        band(0, 0, 1, 1, (85, 115, 127), (141, 96, 52))
        # Tinted panels and a double-height, warm semi-reflective inner wall.
        for i in range(bays):
            a, b = i/bays, (i+1)/bays
            v = .54+.46*sin((i+.5)/bays*pi)**.8
            m = tint((133, 164, 182) if face else (105, 131, 140), .91+.13*rnd())
            for j in range(16):
                q = j/16
                k = .72+.21*sin(q*4.2)
                band(a, q, b, q+1/16, tint(m, k), tint(amber, v*(.38+.38*sin(q*3.1))))
            if not face and (i//5)%2:
                band(a, .18, b, .97, tint(m, .82), tint(ice, .25+.2*rnd()))
        for j, (ceiling, floor) in enumerate([(.07, .29), (.32, .57), (.60, .98)]):
            d0 = .083 if j < 2 else .11
            a = .15 if face else .04
            b = 1-a
            fan([(a-.05, ceiling), (b+.05, ceiling), (b, ceiling+d0),
                 (a, ceiling+d0)], (114, 131, 135), (228, 191, 137))
            fan([(a, ceiling+d0), (b, ceiling+d0), (b, floor), (a, floor)],
                (110, 133, 146) if j<2 else (101, 105, 98),
                (205, 147, 90) if j<2 else (176, 112, 62))
            for i in range(1, 38):
                q = a+(b-a)*i/38
                rail([(q, ceiling+d0), (q, floor)], (106, 121, 130) if j<2 else
                     (96, 98, 91), (191, 132, 83) if j<2 else (154, 96, 55))
            if j<2:
                band(a, floor-.052, b, floor-.012, (96, 121, 137), (218, 177, 123))
                band(a-.03, floor-.072, b+.03, floor-.069, frame, (74, 56, 49))
                band(0, floor-.009, 1, floor+.025, (84, 94, 99), (84, 66, 55))
                band(0, floor-.011, 1, floor-.006, (143, 146, 136), (242, 196, 130))
            for col in range(16):
                u = a+(b-a)*(col+.5)/16
                band(u-.004, ceiling+.04, u+.004, ceiling+.05, (225, 210, 168), (255, 249, 209))
                if not face and col%3 == 0:
                    band(u, ceiling, u+.017, floor, (138, 141, 137), (110, 97, 84))
                    band(u, ceiling, u+.005, floor, (180, 181, 177), (232, 222, 200))
        for side in (-1, 1):
            c = .10 if side < 0 else .90
            fan([(c-.008, .025), (c+.013, .025), (c+.01-side*.02, 1),
                 (c-.016-side*.02, 1)], (119, 136, 145), (110, 94, 82))
            rail([(c+.006, .035), (c-side*.02, 1.)], (177, 178, 167), (221, 204, 165), 2)
        # The glazed gallery has a repeated secondary balustrade behind its
        # curtain. Painted soffit washes are concentrated below each landing.
        for z in [.237, .516]:
            for i in range(30):
                q = (i+.5)/30
                band(q, z, q+.002, z+.039, (80, 92, 99), (109, 102, 86))
        for j in range(5):
            u = .057+j*.221
            for q in range(4):
                band(u+q*.005, .615, u+(q+1)*.005, .978,
                     tint((116, 132, 135), .73+.10*q), tint((210, 196, 166), .53+.17*q))
            if j in (0, 4):
                rail([(u-.03, .17), (u+.04, .95)], (99, 113, 120), (103, 96, 88), 3)
        # Sky breaks across the curved glass in facets, more visible when unlit.
        for i in range(bays):
            a, b = i/bays, (i+1)/bays
            if not face and i%4 in (1, 2):
                fan([(a, .16), (b, .125), (b-.01, .57), (a, .65)],
                    tint((109, 133, 146), .94+.11*rnd()))
            if (i+2)%4:
                top = .64+.22*rnd()
                fan([(a, top+.025), (b, top), (b, .979), (a, .965)],
                    tint((85, 93, 89), .94+.12*rnd()))
                for q in range(3):
                    rail([(a, top+.03+.04*q), (b, top+.01+.04*q)], (91, 104, 98))
        reflected_row(x0+2, y0+round(h*.58), w-5, round(h*.38), -2, (81, 93, 91))
        if not face:
            # Main entry lobby between cool side galleries. Seen after dark,
            # several panes frame cream columns and a staircase under the balcony.
            for k in [0, 1]:
                a = .145+k*.557
                for j in range(9):
                    u = a+j*.015
                    z = .927-j*.016
                    band(u, z, u+.015, .967, (91, 100, 98), (181, 154, 99))
                    band(u, z, u+.015, z+.005, (106, 108, 97), (255, 225, 166))
                rail([(a, .88), (a+.13, .74)], (116, 121, 107), (110, 91, 71), 2)
        def shade(u, v):
            rim = (sin(pi*u)**.52 if face else sin(pi*u)**.28)
            val = .70+.30*rim
            val *= .73+.27*min(1., max(0., v/.22))
            val *= .88+.12*(sin(u*23+1)**2)
            if v > .6:
                val *= .80+.20*(sin(5*pi*u)**4)
            return val
        shade_area((x0, y0, x0+w, y0+h), shade)
        for i in range(1, bays):
            band(i/bays-.001, 0, i/bays+.001, 1, frame, (46, 43, 36))
        for i in range(1, 12):
            band(0, i/12-.0015, 1, i/12+.0015, frame, (40, 39, 35))
        return x0, y0, x0+w, y0+h

    UV['hall_front'] = hall(968, 4, 562, 456, True, 20)
    UV['hall_side'] = hall(4, 623, 720, 396, False, 24)

    # The lobby sees a warm, shallow stone core through the darker garden glass.
    x, y = 732, 622
    UV['lobby'] = x, y, x+524, y+176
    box(x, y, 524, 176, (84, 98, 98), (130, 97, 63))
    poly([(x, y), (x+523, y), (x+477, y+42), (x+46, y+42)],
         (119, 136, 135), (227, 203, 163))
    box(x+46, y+44, 430, 110, (123, 130, 126), (203, 168, 119))
    for i in range(17):
        q = x+46+i*25
        box(q, y+43, 1, 110, (104, 111, 109), (171, 134, 91))
        box(q+7, y+25, 7, 2, (163, 179, 174), (255, 249, 220))
    for i in range(11):
        box(x+46, y+43+i*10, 430, 1, (114, 119, 115), (190, 152, 104))
    for q in [x+107, x+237, x+367]:
        box(q, y+46, 41, 109, (52, 56, 58), (105, 69, 38))
        box(q+4, y+48, 33, 106, (111, 103, 89), (212, 166, 96))
        box(q+8, y+51, 25, 98, (92, 91, 86), (255, 212, 131))
        box(q+3, y+109, 35, 4, frame, (111, 86, 58))
        box(q+7, y+113, 26, 42, (66, 75, 79), (131, 105, 67))
        box(q+19, y+113, 2, 42, frame, (64, 54, 43))
    for i in range(11):
        q = x+i*48
        if i in [0, 2, 5, 8, 10]:
            box(q, y, 11, 164, (89, 96, 94), (98, 85, 63))
            box(q, y, 4, 164, (152, 146, 129), (213, 180, 120))
        # Partly reflected skyline and garden edge.
        if abs(i-5)>1:
            yy = y+56+rng.randint(-26, 31)
            box(q, yy, 37, y+144-yy, (75, 90, 96))
            for b in range(yy+5, y+143, 7):
                box(q, b, 37, 1, (97, 109, 110))
    reflected_row(x+2, y+66, 519, 88, -1, (87, 100, 99))
    # Interior stone behind the central doors remains visible. A suspended
    # lattice at the far end echoes the lobby's warm, sculptural focal point.
    for i in (56, 468):
        for v in range(-14, 15, 2):
            extent = round((14*14-v*v)**.5)
            for u in range(-extent, extent+1, 2):
                box(x+i+u, y+50+v, 1, 1, (76, 75, 65), (124, 82, 43))
    shade_area((x, y, x+524, y+176), lambda a, b: (.82+.16*sin(pi*a))*(.72+.27*min(b*3, 1.)))
    box(x, y+165, 524, 7, (144, 148, 133), (242, 216, 165))
    box(x, y+163, 524, 2, frame, (115, 100, 67))
    box(x, y+173, 524, 3, (59, 65, 66), (75, 68, 59))

    # Double doors with the recess, side jamb, ceiling and inlet mats as geometry.
    x, y = 1264, 621
    UV['door'] = x, y, x+124, y+177
    box(x, y, 124, 177, (85, 92, 88), (195, 150, 94))
    for q in range(8):
        box(x+3+15*q, y, 1, 177, (65, 74, 69), (172, 131, 87))
    poly([(x, y), (x+123, y), (x+98, y+22), (x+24, y+22)], (135, 139, 126), straw)
    box(x+24, y+23, 74, 130, (101, 108, 99), (191, 147, 91))
    for q in [x+26, x+83]:
        box(q, y+23, 12, 130, (63, 70, 68), (87, 78, 62))
        box(q, y+23, 3, 130, silver, straw)
    for q in [x+6, x+65]:
        box(q, y+77, 51, 6, (192, 201, 197), (76, 69, 55))
        box(q, y+84, 51, 1, (127, 150, 143), (106, 89, 70))
        box(q, y+98, 51, 1, frame, (65, 60, 52))
    poly([(x, y+176), (x+24, y+153), (x+98, y+153), (x+123, y+176)],
         (113, 123, 120), (166, 140, 112))
    box(x+6, y+166, 112, 6, frame, (47, 47, 39))
    for i in range(4):
        box(x+17+i*28, y+9, 6, 2, silver, straw)

    # A gridded translucent glass canopy lit from the lobby beneath.
    x, y = 1396, 621
    UV['canopy'] = x, y, x+132, y+174
    for i in range(4):
        for j in range(6):
            q, t = x+i*33, y+j*29
            box(q, t, 33, 29, (75, 93, 93), (59, 63, 57))
            box(q+1, t+1, 31, 27, tint((163, 183, 163), .84+.14*rnd()),
                tint((202, 216, 186), .71+.17*rnd()))
            box(q+1, t+9, 31, 1, (122, 135, 122), (114, 126, 116))
            box(q+17, t+2, 2, 25, (133, 147, 139), (136, 140, 133))

    # Each solar strip is a sequence of small cells in a grey aluminium bezel.
    for n, key in enumerate(['solar', 'infill', 'upper', 'barrel']):
        x, y = 968, 466+38*n
        UV[key] = (x, y, x+560, y+29)
        color = [(57, 75, 102), (117, 135, 147), (105, 134, 158), (173, 181, 188)][n]
        for i in range(10):
            q = x+i*56
            base = tint(color, .95+.095*rnd())
            box(q, y, 56, 29, base)
            if n in (0, 1):
                for u in range(1, 8):
                    box(q+u*7, y, 1, 29, tint(base, 1.245 if n==0 else 1.045))
                for v in range(1, 4):
                    box(q, y+7*v, 56, 1, tint(base, 1.16 if n==0 else 1.03))
            if n == 2:
                for u in range(1, 13):
                    box(q+4*u, y+2, 1, 26, (75, 94, 118), (28, 37, 49))
                    if u%3 == 0:
                        box(q+4*u, y+6, 2, 2, silver, (213, 228, 237))
                    if u%4 == 0:
                        box(q+4*u, y+18, 2, 2, silver, (181, 210, 234))
            if n == 3:
                for v in range(7, 26, 7):
                    box(q, y+v, 56, 1, tint(base, .94))
            box(q, y, 1, 29, silver, black)
            box(q+55, y, 1, 29, (90, 101, 113), black)
            box(q, y+28, 56, 1, silver, black)
            box(q, y, 56, 1, (92, 105, 112), black)

    # Curved wood soffit, acoustic baffles and a hidden reflected gradient.
    x, y = 733, 805
    UV['hall_lid'] = x, y, x+476, y+88
    for i in range(68):
        q = x+i*7
        k = .45+.49*sin(pi*(i+.5)/68)**.7
        box(q, y, 7, 88, (125, 125, 117), tint(amber, k))
        box(q, y, 1, 88, (85, 87, 85), tint(amber, .73*k))
    for j in [1, 24, 61, 86]:
        box(x, y+j, 476, 1, (87, 91, 91), (90, 63, 39))

    # Narrow window shade used in the rear cap slots.
    x, y = 1218, 807
    UV['slot'] = x, y, x+310, y+84
    box(x, y, 310, 84, (61, 79, 89), (147, 122, 81))
    for i in range(6):
        q = x+6+i*50
        box(q, y+2, 4, 78, frame, black)
        box(q+5, y+30, 37, 9, (106, 123, 128), (214, 188, 145))
    for i in range(4):
        box(x, y+i*23, 310, 2, (119, 136, 146), (72, 69, 66))

    paints = {
        'shade': ('#324047', None), 'flank': ('#737e82', None),
        'grey': ('#929b9e', None), 'steel': ('#bcc4c7', None),
        'shine': ('#e4e7e6', None), 'ink': ('#26343d', None),
        'gasket': ('#2e393d', None), 'lip': ('#9ba7af', None),
        'bronze': ('#a68863', None), 'grate': ('#657276', None),
        'frost': ('#8ca8b3', None), 'dark': ('#212c33', None),
        'concrete': ('#afa99f', None), 'paving': ('#9a9790', None),
        'glint': ('#e9e7d8', '#ffe3b0'), 'chalk': ('#dce0e1', '#b6cbd0'),
        'warm': ('#b6a993', '#d29755'), 'soffit': ('#b29d84', '#d0b081'),
        'edge': ('#b2bcbf', '#7b909d'), 'honey': ('#a79785', '#eecc96'),
        'garden': ('#385442', None), 'green': ('#647953', None),
        'cedar': ('#745b48', None), 'mat': ('#444746', None)
    }
    for i, (key, colors) in enumerate(paints.items()):
        x, y = 734+i%12*43, 902+i//12*60
        box(x, y, 42, 57, *colors)
        UV[key] = (x+16, y+18, x+26, y+38)

    # The conference foyer has a lower amber wood lining and broad patches
    # of reflected sky at the revolving doors, distinct from the tower lobby.
    x, y = 1260, 900
    UV['foyer'] = x, y, x+268, y+118
    box(x, y, 268, 118, (108, 107, 99), (186, 130, 77))
    for i in range(0, 80, 3):
        box(x, y+14+i, 268, 1, (85, 87, 83), (139, 92, 58))
    for i in range(10):
        a = x+6+26*i
        box(a, y+3, 2, 110, (65, 76, 80), (123, 100, 72))
        box(a+8, y+6, 7, 2, silver, (249, 225, 171))
    for a in [x+28, x+106, x+169, x+232]:
        box(a, y+22, 10, 89, (64, 77, 84), (86, 72, 57))
        box(a+2, y+28, 3, 72, (113, 110, 98), (162, 134, 82))
    box(x, y+94, 268, 21, (124, 118, 103), (241, 204, 145))
    box(x, y+111, 268, 5, frame, (87, 77, 54))
    shade_area(UV['foyer'], lambda u, v: .70+.23*sin(pi*u)+.07*sin(8*pi*u))
    # Keep one square mip chain per illumination state. Filter before
    # palette conversion so the narrow sunshades stay continuous.
    return tuple(p.resize((1024, 1024), Image.Resampling.BOX).quantize(
        colors=count, dither=Image.Dither.NONE) for p, count in ((day,144), (night,80)))


class Batch:
    """One texture pair per UV set, one draw per material."""
    def __init__(self, name):
        self.name = name
        self.coords, self.faces, self.uv = [], [], []

    def surface(self, points, coords, normal, split=False):
        if split:
            for tri in [(0, 1, 2), (2, 3, 0)]:
                self.surface([points[k] for k in tri], [coords[k] for k in tri], normal)
            return
        a, b, c = map(Vector, points[:3])
        dot = (b-a).cross(c-a).dot(normal)
        assert abs(dot) > 1e-7, points
        first = len(self.coords)
        order = list(range(first, first+len(points)))
        self.faces.append(order if dot > 0 else order[::-1])
        self.coords.extend((x, -z, y) for x, y, z in points)
        self.uv.extend((u/WIDTH, 1-v/HEIGHT) for u, v in coords)

    def quad(self, points, tile, normal, split=False):
        x, y, right, bottom = UV[tile] if isinstance(tile, str) else tile
        coords = [(x+.5, bottom-.5), (right-.5, bottom-.5),
                  (right-.5, y+.5), (x+.5, y+.5)]
        self.surface(points, coords, normal, split)

    def emit(self, material_maps):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.coords, [], self.faces)
        m.update()
        assert not m.validate()
        uv = m.uv_layers.new()
        for loop in m.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = mat.use_backface_culling = True
        nt = mat.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Roughness'].default_value = {GLASS: .31, WALL: .54, SOLAR: .32}[self.name]
        p.inputs['Metallic'].default_value = {GLASS: .19, WALL: .25, SOLAR: .42}[self.name]
        for key, img in zip(('Base Color', 'Emission Color'), material_maps):
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = img
            nt.links.new(tex.outputs['Color'], p.inputs[key])
        if self.name == GLASS:
            p.inputs['Emission Strength'].default_value = 1.
        m.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, m))


class Elevation:
    """u increases rightward to a viewer in the street, d is wall standoff."""
    def __init__(self, a, b, wall, light):
        self.x, self.z = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.w = hypot(dx, dz)
        self.u = Vector((dx/self.w, 0, dz/self.w))
        self.n = Vector((-dz/self.w, 0, dx/self.w))
        self.wall, self.light = wall, light

    def pt(self, u, y, d):
        return Vector((self.x, y, self.z)) + self.u*u + self.n*d

    def face(self, a, b, low, high, d, tile, glow=False):
        assert b > a and high > low
        mesh = self.light if glow else self.wall
        mesh.quad([self.pt(u, y, d) for u, y in
                   ((a, low), (b, low), (b, high), (a, high))], tile, self.n)

    def horizontal(self, a, b, y, d0, d1, tile, up=1, glow=False):
        mesh = self.light if glow else self.wall
        mesh.quad([self.pt(u, y, d) for u, d in
                   ((a, d1), (b, d1), (b, d0), (a, d0))], tile, Vector((0, up, 0)))

    def jamb(self, u, y0, y1, d0, d1, sign, tile='shade'):
        self.wall.quad([self.pt(u, y, d) for d, y in
                        ((d0, y0), (d1, y0), (d1, y1), (d0, y1))], tile, self.u*sign)

    def blade(self, a, b, y0, y1, d0, d1, tint='steel'):
        self.face(a, b, y0, y1, d1, tint)
        self.jamb(a, y0, y1, d0, d1, -1)
        self.jamb(b, y0, y1, d0, d1, 1, 'flank')


def prism(f, a, b, low, high, d0, d1, face, side='flank', bottom='shade',
          top='grey', glow=False):
    f.face(a, b, low, high, d1, face, glow)
    f.jamb(a, low, high, d0, d1, -1, side)
    f.jamb(b, low, high, d0, d1, 1, side)
    f.horizontal(a, b, high, d0, d1, top)
    f.horizontal(a, b, low, d0, d1, bottom, -1, bottom == 'soffit')


class Assembly:
    """Axis-aligned tower construction before map rotation."""
    def __init__(self):
        self.wall = Batch(WALL)
        self.light = Batch(GLASS)
        self.pv = Batch(SOLAR)

    def facade(self, a, b):
        return Elevation(a, b, self.wall, self.light)

    def block(self, x0, x1, z0, z1, low, high, color='shade',
              top='paving', soffit='shade'):
        assert x0 < x1 and z0 < z1 and low < high
        corners = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
        edges = [self.facade(a, b) for a, b in zip(corners, corners[1:]+corners[:1])]
        for e in edges:
            e.face(0., e.w, low, high, 0, color)
        s = edges[0]
        s.horizontal(0, s.w, high, z0-z1, 0, top)
        s.horizontal(0, s.w, low, z0-z1, 0, soffit, -1, soffit == 'soffit')
        return edges  # south, east, north, west



def slice_uv(tile, left, right, low=0., high=1.):
    x, y, u, v = UV[tile] if isinstance(tile, str) else tile
    return x+(u-x)*left, v-(v-y)*high, x+(u-x)*right, v-(v-y)*low


def beam(mesh, a, b, width, depth, color, side='flank', normal=UP, capped=False):
    """Extrusion along a 3D edge, including the angled portal and roof frames."""
    a, b = Vector(a), Vector(b)
    t = (b-a).normalized()
    w = t.cross(normal).normalized()*(width*.5)
    d = w.cross(t).normalized()*(depth*.5)
    assert w.length > .001
    for v, p, col in [(d, w, color), (-d, w, side), (-w, d, side), (w, d, side)]:
        mesh.quad([a+v-p, b+v-p, b+v+p, a+v+p], col, v.normalized())
    if capped:
        for end, direction in [(a, -t), (b, t)]:
            mesh.quad([end-w-d, end+w-d, end+w+d, end-w+d], color, direction)


def portal(f, mid, ground, width=2.95, depth=0., revolving=False, indoor=False):
    """Nested stainless door frame, deep returns and a pair of offset handles."""
    a, b = mid-width*.5, mid+width*.5
    y, high = ground-.18, ground+2.96
    b0, b1 = depth, depth+(.18 if indoor else .24)
    tint = 'ink' if indoor else 'lip'
    glass = slice_uv('foyer', .24, .71) if indoor else 'door'
    if revolving:
        # The revolving door is glazed on a shallow segmented arc.
        def point(t, h, d=0.):
            return f.pt(a+.14+(b-a-.28)*t, h, depth+d+.21*sin(pi*t))
        for i in range(6):
            p, q = i/6, (i+1)/6
            f.light.quad([point(p, y), point(q, y), point(q, high), point(p, high)],
                         slice_uv(glass, p, q), f.n)
            if i in (1, 3, 5):
                beam(f.wall, point(p, y, .021), point(p, high, .021), .055, .062,
                     tint, 'shade', f.n)
            f.wall.quad([point(p, high-.19, .03), point(q, high-.19, .03),
                         point(q, high, .03), point(p, high, .03)], tint, f.n)
    else:
        f.face(a+.11, b-.11, y, high, b0+.036, glass, True)
        prism(f, mid-.041, mid+.041, y, high, b0+.035, b0+.136, tint)
        for u in [mid-.184, mid+.184]:
            prism(f, u-.02, u+.02, ground+.72, ground+1.54, b0+.12, b0+.168, 'shine')
            for h in (.79, 1.47):
                prism(f, u-.019, u+.019, ground+h-.018, ground+h+.018, b0+.033,
                      b0+.121, 'steel')
    for u in [a, b-.14]:
        prism(f, u, u+.14, y, high, b0-.05, b1, tint, 'flank')
        f.face(u+.025, u+.044, y, high, b1+.012, 'grey' if indoor else 'shine')
    prism(f, a, b, high-.12, high+.08, b0-.04, b1+.015, tint, 'flank')
    f.face(a+.08, b-.08, high-.137, high-.10, b1+.026, 'edge' if indoor else 'glint', True)


def lobby(f, garden):
    """Main canopy faces the south-east garden. Opposite side is more recessed."""
    g = .183 if garden else -1.173
    width, top = 33., STEP*2
    left, right = (f.w-width)/2, (f.w+width)/2
    stand = -.145
    f.face(left, right, FOOT, g+.025, stand, 'grate')
    f.face(left, right, g+.025, top, stand, 'lobby', True)
    f.horizontal(left, right, top, RECESS-.02, stand+.02, 'shade', -1)
    for i in range(13):
        u = left+width*i/12
        f.blade(u-.034, u+.034, max(FOOT, g-.45), top-.085, stand-.03,
                stand+.094, 'ink' if i%3 else 'steel')
    for h in [g+.12, g+3.09, g+4.66, g+6.26, g+7.89, top-.11]:
        if h > top-.085:
            continue
        prism(f, left, right, h-.027, h+.027, stand, stand+.076, 'gasket')
        if garden and h < top-.21:
            for i in range(1, 12):
                u = left+width*i/12
                f.face(u-.078, u+.078, h-.058, h+.058, stand+.122, 'steel')
    for i, dx in enumerate([-9.76, -1.60, 1.60, 9.76] if garden else [-1.64, 1.64]):
        level = g + (dx*.006 if garden else dx*-.006)
        portal(f, f.w*.5+dx, level, 2.86, stand+.105, garden and i in (0, 3))
    # Sheet metal cheek returns close the aperture where it meets the pleats.
    for u, sign in [(left, 1), (right, -1)]:
        f.jamb(u+sign*.02, FOOT, top, RECESS-.12, stand, sign)
        for floor in range(2):
            y = floor*STEP
            q, t, a, b = UV['flank']
            f.wall.surface([f.pt(u, y, RECESS), f.pt(u, y+VISION, RIDGE),
                            f.pt(u, y+STEP, RECESS)], [(q, t), (a, t), (a, b)], f.u*sign)

    # At the photographed inner entrance the cantilever has tapered silver
    # cheeks and a field of greenish laminated panels with exposed cross members.
    projection = 7.10 if garden else 2.08
    above, lip = top+.026, top-.61
    a, b = (left-.22, right+.22) if garden else (left+8.4, right-8.4)
    for edge, sign in ((a, -1), (b, 1)):
        f.wall.quad([f.pt(edge, lip, stand), f.pt(edge, lip, projection),
                     f.pt(edge, above, projection), f.pt(edge, above+.58, stand)],
                    'steel', f.u*sign)
    prism(f, a, b, lip, above, projection-.24, projection, 'steel', 'flank', 'grey', 'shine')
    f.face(a, b, above-.072, above-.03, projection+.011, 'shine')
    f.face(a, b, lip+.035, lip+.076, projection+.011, 'gasket')
    for j in range(6):
        u, v = a+(b-a)*j/6, a+(b-a)*(j+1)/6
        f.wall.quad([f.pt(u, above, projection-.23), f.pt(v, above, projection-.23),
                     f.pt(v, above+.58, stand), f.pt(u, above+.58, stand)], 'canopy', UP)
        f.horizontal(u, v, lip+.075, stand, projection-.225, 'canopy', -1, True)
    for j in range(13):
        u = a+.06+(b-a-.12)*j/12
        prism(f, u-.05, u+.05, lip-.045, lip+.095, stand, projection-.22,
              'flank', 'grey', 'flank')
    if garden:
        for j in [1.35, 3.04, 4.78, 6.48]:
            prism(f, a, b, lip-.076, lip+.075, j-.052, j+.052, 'grey',
                  'shade', 'grey', 'grey')
            if j > 4:
                f.horizontal(a+.23, b-.23, lip-.084, j-.02, j+.02, 'chalk', -1, True)


# (first visible storey, last, first bay, last). Boxes seen across Yeoui-daero
# are a different type of insulated glazing, with a deeper view into atriums.
GARDENS = (
    [(7, 10, 0, 4), (20, 23, 0, 3), (30, 35, 11, 15), (41, 46, 15, 20)],
    [(16, 21, 0, 5), (29, 34, 0, 5), (41, 49, 10, 12)],
    [(20, 24, 14, 20), (29, 35, 12, 17), (41, 48, 0, 5)],
    [(19, 23, 6, 12), (30, 33, 7, 12), (41, 46, 10, 12)]
)


def office_row(level, side):
    if level in (15, 16):
        return 14
    if level in (47, 48, 49, 50):
        return 13
    if level < 4:
        return (level+side)%2
    if level < 10:
        return 1+(level+side)%2
    if level < 16:
        return 2+(level+side)%2
    if level < 23:
        return 4+(level+side)%2
    return min(11, 6+(level-23)//5+(level*7+side)%2)


def folds(f, obj, side):
    """One mitered section per storey. All four walls share the same ridge level."""
    long_side = side%2 == 0
    n = 20 if long_side else 12
    bay = f.w/n
    left, right = 5*bay, 15*bay
    f.face(RECESS*-1., f.w+RECESS, FOOT, 0., RECESS, 'grate')

    def start(i, d):
        return -d if i == 0 else f.w+d if i == n else i*bay

    def sheet(mesh, a, b, h0, h1, d0, d1, tile):
        mesh.quad([f.pt(start(a, d0), h0, d0), f.pt(start(b, d0), h0, d0),
                   f.pt(start(b, d1), h1, d1), f.pt(start(a, d1), h1, d1)],
                  tile, f.n)

    for level in range(1, 51):
        lo = (level-1)*STEP
        hi = lo+STEP
        waist = lo+VISION
        row = office_row(level, side)
        garden = next(((a, b) for first, last, a, b in GARDENS[side]
                       if first <= level <= last), None)
        portal_gap = long_side and level <= 2
        cuts = {0, n, n//2}
        if level <= 5:
            cuts.update((1, n-1))
        if garden:
            cuts.update(garden)
        if portal_gap:
            cuts.update((5, 15))
        stops = sorted(cuts)
        phase = (level*11+side*3)%(25-n)
        pv = 'solar' if level > 14 and side in (0, 3) else 'infill'
        for a, b in zip(stops, stops[1:]):
            if portal_gap and 5 <= a and b <= 15:
                continue
            r = 12 if garden and garden[0] <= a < garden[1] else row
            y = 2+r*41
            tile = ((a+phase)*40, y, (b+phase)*40, y+37)
            sheet(f.light, a, b, lo, waist-.038, RECESS, RIDGE-.011, tile)
            # Brushed silver folded nose and the recessed laminated strip above.
            sheet(f.wall, a, b, waist-.038, waist+.048, RIDGE-.011, RIDGE+.012, 'steel')
            sheet(obj.pv, a, b, waist+.048, hi, RIDGE+.012, RECESS,
                  slice_uv(pv, (a%(n//2))/10, ((a%(n//2))+(b-a))/10))
        # Close work has real projecting frames. Up high, thin members are in
        # the atlas to avoid zippering on subpixel shutter lines.
        if level <= 5:
            for i in range(1, n):
                if portal_gap and 5 < i < 15:
                    continue
                u = i*bay
                for y0, y1, d0, d1 in [(lo, waist, RECESS, RIDGE),
                                       (waist, hi, RIDGE, RECESS)]:
                    beam(f.wall, f.pt(u, y0, d0+.025), f.pt(u, y1, d1+.025),
                         .073, .09, 'steel', 'flank', f.n)
            # Flush tilt-out vents just above the sill. Clear of the doorway.
            if level <= 2:
                for j in range(n):
                    if (portal_gap and 5 <= j < 15) or (j+side)%2:
                        continue
                    a, b = j*bay+.14, (j+.45)*bay
                    h0, h1 = lo+.17, lo+.62
                    d0, d1 = RECESS+.092, RECESS+.193
                    f.wall.quad([f.pt(a, h0, d0), f.pt(b, h0, d0),
                                 f.pt(b, h1, d1), f.pt(a, h1, d1)], 'flank', f.n)
                    beam(f.wall, f.pt(a, h1, d1), f.pt(b, h1, d1), .043,
                         .065, 'steel', 'flank', f.n)
            for q in (.22, .78):
                y = lo+q*VISION
                off = RECESS+q*FOLD
                for a, b in ([(0, left), (right, f.w)] if portal_gap else [(0, f.w)]):
                    prism(f, a-off if a == 0 else a, b+off if b == f.w else b,
                          y-.028, y+.028, off, off+.062, 'lip', 'flank', 'shade', 'steel')

    # A metal screen and two thin edge rails meet the low roof array.
    cornice = 50*STEP
    for i in range(2):
        sheet(f.light, n*i//2, n*(i+1)//2, cornice, 244.78, RECESS, RECESS,
              slice_uv('upper', 0, n/20))
    for j in range(n+1):
        u = start(j, RECESS)
        f.blade(u-.064, u+.064, cornice, 244.88, RECESS, RECESS+.17, 'lip')
    for y in [cornice+.11, 241.01, 244.72]:
        prism(f, -RECESS-.07, f.w+RECESS+.07, y, y+.13, RECESS-.01, RECESS+.11, 'steel')
    if long_side:
        lobby(f, side == 0)


def penthouse(obj):
    """Low rails, north lights and a serrated photovoltaic lid above the atrium."""
    obj.block(-32.03, 32.03, -18.42, 18.42, 50*STEP-.12, 242.92, 'dark', 'frost')
    for x in [-32.48, 32.48]:
        obj.block(x-.155, x+.155, -19.04, 19.04, 242.67, 244.87, 'flank', 'steel')
    for z in [-18.90, 18.90]:
        obj.block(-32.62, 32.62, z-.15, z+.15, 242.67, 244.87, 'flank', 'steel')
    # White roof trusses and deep glass slots are exposed between PV panels.
    for i in range(9):
        x = (i-4)*7.74
        obj.block(x-.155, x+.155, -18.69, 18.69, 242.88, 244.83, 'flank', 'steel')
    for i in range(12):
        z = -18.53+i*3.08
        obj.block(-31.45, 31.45, z-.08, z+.085, 243.02, 244.85, 'shade', 'steel')
        for j in range(4):
            a, b = (j-2)*15.85, (j-1)*15.85
            width = 2.09 if j in [0, 3] else 2.82
            near = TOP-tan(radians(10))*width
            obj.pv.quad([(a, near, z+width), (b, near, z+width),
                         (b, TOP, z), (a, TOP, z)], 'solar', UP)
            obj.wall.quad([(a, near-.10, z+width), (b, near-.10, z+width),
                           (b, near, z+width), (a, near, z+width)], 'steel', Vector((0., 0., 1.)))
            obj.wall.quad([(a, 244.73, z), (b, 244.73, z), (b, TOP, z), (a, TOP, z)],
                          'frost', Vector((0., 0., -1.)))
            if j in (0, 1, 3):
                x = b if j != 0 else a
                obj.wall.quad([(x, 244.78, z), (x, 244.78, z+width),
                               (x, near, z+width), (x, TOP, z)], 'steel',
                              Vector((1. if j else -1., 0., 0.)))
        for x in [-25.8, 24.6]:
            # Low boxwood troughs sit below the roof glazing.
            obj.block(x-1.12, x+1.12, z+2.18, z+2.94, 242.95, 243.43, 'cedar', 'garden')
            obj.block(x-1., x+1., z+2.24, z+2.88, 243.42, 243.78, 'garden', 'green')


def tower(obj):
    corners = [(-33., 19.4), (33., 19.4), (33., -19.4), (-33., -19.4)]
    # A shadow casting backer behind the non-shadowing emissive windows.
    obj.block(-32.52, 32.52, -18.89, 18.89, FOOT+.07, 50*STEP, 'shade', 'ink')
    for side, (a, b) in enumerate(zip(corners, corners[1:]+corners[:1])):
        folds(obj.facade(a, b), obj, side)
    penthouse(obj)



# Local, measured coordinates of the active game footprint. The street-facing
# end is slightly skewed relative to the office. Its central face is recessed
# between two projecting wings, with a long glass bridge on the inner side.
HALL = [(85.16125, -21.94120), (43.46179, -12.80854),
        (39.16436, 56.09685), (80.07960, 58.67038)]
# Height, transverse swell, longitudinal swell at the closed end. Above 17 m
# the crown rolls back, clearing the four corners and the chunk rooftop box.
PROFILE = [
    (.35, .21, .21), (2.47, .24, .24), (4.57, .52, .61),
    (6.68, 1.10, 1.29), (8.78, 1.89, 2.07), (10.88, 2.60, 2.75),
    (12.98, 2.99, 3.13), (15.08, 3.06, 3.15), (17.18, 2.76, 2.78),
    (19.28, 2.06, 2.04), (21.38, .91, .92), (23.32, -.95, -.95),
    (24.88, -3.38, -3.28), (26.10, -6.13, -6.20),
    (27.02, -9.54, -9.80), (27.66, -13.25, -13.15),
    (28.02, -16.77, -15.43), (28.14, -20.5, -16.3)
]
CROWN = len(PROFILE)-1


def vertex(xz, y=0.):
    return Vector((xz[0], y, xz[1]))


class Barrel:
    """A ruled shell with variable cross sections along each edge."""
    def __init__(self, obj):
        self.obj = obj
        self.end = obj.facade(HALL[0], HALL[1])
        self.back = obj.facade(HALL[2], HALL[3])
        self.side = {-1: obj.facade(HALL[1], HALL[2]),
                     1: obj.facade(HALL[3], HALL[0])}

    def ring(self, s, t, i):
        h, d, end = PROFILE[i]
        a, b = (HALL[1], HALL[2]) if s < 0 else (HALL[0], HALL[3])
        v = self.side[s].n
        # Meet non-orthogonal footprint edges accurately, including the low
        # glass returns against the public passage between the two buildings.
        def meet(p, n, e):
            q = n.dot(v)
            return vertex(p, h) + (v*(d-q*e)+n*(e-q*d))/(1.-q*q)
        front = meet(a, self.end.n, .23)
        flare = max(0., d-.25)
        rear = meet(b, self.back.n, end-.07*flare)-v*(.34*flare)
        if i >= CROWN-1:
            # Use one exact ridge line so opposite sides never separate.
            c = (vertex(HALL[0], h)+vertex(HALL[1], h))*.5+self.end.n*.23
            k = (vertex(HALL[2], h)+vertex(HALL[3], h))*.5+self.back.n*end
            if i == CROWN:
                front, rear = c, k
            else:
                front = c-self.end.u*(s*3.88)
                rear = k+self.back.u*(s*3.72)
        inside = front.lerp(rear, t)
        # At the south-east end the side glass turns onto the rounded return.
        return inside+v*flare*(.36*sin(pi*t)**2+.37*sin(pi*t)**.5)

    def end_vertex(self, front, u, i):
        p = self.ring(-1, float(not front), i)
        q = self.ring(1, float(not front), i)
        a = p.lerp(q, u)
        if not front:
            a += self.back.n*(1.44*max(PROFILE[i][2]-.23, 0.)*max(0., sin(pi*u))**.57)
        return a

    def supports(self, f, mid, floor):
        # The stainless sleeves flare out towards the first glass transom.
        # End points follow the same side elevation as the paired revolving doors.
        for i in range(-2, 3):
            low = f.pt(mid+i*2.86, floor-.20, .394)
            high = f.pt(mid+i*3.10, floor+3.26, .519)
            for j in range(12):
                def radial(k):
                    t = k*pi/6
                    return f.u*cos(t)+f.n*sin(t)
                a, b = radial(j), radial(j+1)
                obj = self.obj
                obj.wall.quad([low+a*.29, low+b*.29, high+b*.31, high+a*.31],
                              'steel' if j in (2, 4) else 'grey', a+b)
        # Thin pale light under the timber lining, broken by the portal cores.
        for j in (-1, 1):
            a, b = sorted((mid+j*6.5, mid+j*12.))
            f.face(a, b, floor+.06, floor+.145, .25, 'honey', True)

    def shell(self, s):
        obj, normal = self.obj, self.side[s].n
        grid = [[self.ring(s, j/24, i) for j in range(25)]
                for i in range(CROWN+1)]
        # Side portals face the tower passage and the parallel east road.
        begin = 8 if s < 0 else 10
        for j in range(24):
            p, q = grid[0][j:j+2]
            obj.wall.quad([p-UP*(.35-FOOT), q-UP*(.35-FOOT), q, p],
                          'ink', normal)
            for i in range(CROWN):
                a, b = grid[i][j:j+2]
                p, q = grid[i+1][j:j+2]
                side = i < 12
                if side:
                    k = j if s < 0 else 23-j
                    tile = slice_uv('hall_side', k/24, (k+1)/24, i/12, (i+1)/12)
                    if s > 0:
                        tile = (tile[2], tile[1], tile[0], tile[3])
                    mesh = obj.light
                else:
                    tile = slice_uv('barrel', j%5/5, (j%5+1)/5)
                    mesh = obj.wall
                n = normal*(.97 if i < 13 else .14)+UP*(.88 if i > 9 else .02)
                mesh.quad([a, b, q, p], tile, n, True)
            if j in (1, 2, 3, 4, 19, 20, 21, 22, 23):
                # Narrow linear rooflights over the two ends of the hall.
                for i in range(13, CROWN):
                    a, b = grid[i][j:j+2]
                    p, q = grid[i+1][j:j+2]
                    dz = UP*.044
                    obj.light.quad([a.lerp(b, .40)+dz, a.lerp(b, .48)+dz,
                                    p.lerp(q, .48)+dz, p.lerp(q, .40)+dz], 'slot', UP, True)
            if j%2 == 0 or j in (begin+1, begin+3):
                for i in range(12):
                    # Projecting mullions pick up the curve and keep the
                    # tower passage legible at eye height.
                    a, b = grid[i][j], grid[i+1][j]
                    w = (grid[i][j+1]-a).normalized()
                    out = normal+UP*(.77 if i >= 10 else 0.)
                    under = .03*out
                    obj.wall.quad([a-w*.105+under, a+w*.105+under,
                                   b+w*.105+under, b-w*.105+under], 'gasket', normal, True)
                    if i < 3:
                        beam(obj.wall, a+normal*.054, b+normal*.054, .119, .14,
                             'lip', 'flank', normal)
            # Slim horizontal rails in the lower part of the curved glass.
            for i in (1, 2, 4, 7, 10, 12):
                offset = normal*.041+UP*(.06 if i > 9 else 0.)
                a, b = [v+offset for v in grid[i][j:j+2]]
                dw = UP*(.064 if i == 7 else .043)
                obj.wall.quad([a-dw, b-dw, b+dw, a+dw], 'ink', normal)
        f = self.side[s]
        mid = f.w*((begin+2)/24 if s < 0 else 1-(begin+2)/24)
        level = .514 if s < 0 else .19
        self.supports(f, mid, level)
        f.face(mid-6.12, mid+6.12, level-.3, level+3.21, .455, 'foyer', True)
        for i in range(4):
            portal(f, mid+(i-1.5)*2.86, level, 2.66, .475, i in (1, 2), True)
        prism(f, mid-6.17, mid+6.17, level+3.03, level+3.31,
              .19, .73, 'ink', 'shade', 'soffit', 'grey')
        f.face(mid-6., mid+6., level+3.036, level+3.082, .741, 'glint', True)

    def glass_end(self):
        """Large recessed north-west glass wall with point-supported joints."""
        obj, n = self.obj, self.end.n
        mid = self.end_vertex(True, .5, 0)
        a, b = self.end_vertex(True, 0, 0), self.end_vertex(True, 1, 0)
        obj.wall.quad([a-UP*(.35-FOOT), b-UP*(.35-FOOT), b, a], 'shade', n)
        def uv(p):
            ax = (p-mid).dot(self.end.u)
            return 968+281*(1.-ax/25.5), 460-456*(p.y-.35)/(28.14-.35)
        for i in range(CROWN):
            a, b = self.end_vertex(True, 0, i), self.end_vertex(True, 1, i)
            c, d = self.end_vertex(True, 1, i+1), self.end_vertex(True, 0, i+1)
            pts = [a, b, c, d] if i < CROWN-1 else [a, b, c]
            obj.light.surface(pts, [uv(p) for p in pts], n)
        # Avoid duplicating cassettes outside the arc. Each rail dies into
        # the two long bowed ribs that frame the recessed glazing.
        for j in range(1, 12):
            y = .35+j*(28.14-.35)/12
            i = next(t for t in range(CROWN) if PROFILE[t+1][0] > y)
            f = (y-PROFILE[i][0])/(PROFILE[i+1][0]-PROFILE[i][0])
            def edge(u):
                p, q = self.end_vertex(True, u, i), self.end_vertex(True, u, i+1)
                return p.lerp(q, f)+n*.026
            a, b = edge(0.), edge(1.)
            d = UP*.039
            obj.wall.quad([a-d, b-d, b+d, a+d], 'gasket', n)
            for col in range(-8, 9):
                x = col*2.55
                if abs(x) > (b-a).length*.5-.3:
                    continue
                p = mid+self.end.u*x+UP*(y-.35)+n*.076
                h, w = UP*.073, self.end.u*.073
                obj.wall.quad([p-w-h, p+w-h, p+w+h, p-w+h], 'steel', n)
        for j in range(-8, 9):
            x = j*2.55
            y = 26.9-(x/20.4)**2*4.
            p = mid+self.end.u*x+n*.055
            k = self.end.u*.029
            obj.wall.quad([p-k, p+k, p+k+UP*y, p-k+UP*y], 'gasket', n)

    def rear_end(self):
        # A wide metal ribbon rolls down the closed end of the barrel. Glass
        # wraps the outside corner, and narrow horizontal lights cut the ribbon.
        obj, n = self.obj, self.back.n
        columns = [0., .05, 1/6, 2/6, .5, 4/6, 5/6, .95, 1.]
        for j, (u, v) in enumerate(zip(columns, columns[1:])):
            a, b = self.end_vertex(False, u, 0), self.end_vertex(False, v, 0)
            obj.wall.quad([a-UP*(.35-FOOT), b-UP*(.35-FOOT), b, a], 'shade', n)
            for i in range(CROWN-1):
                a, b = self.end_vertex(False, u, i), self.end_vertex(False, v, i)
                d, c = self.end_vertex(False, u, i+1), self.end_vertex(False, v, i+1)
                norm = n if i < 11 else n+UP*2
                pts = [a, b, c, d]
                if j in (0, 1, 6, 7) and i < 12:
                    tile = slice_uv('hall_side', .23+u*.62, .23+v*.62, i/12, (i+1)/12)
                    obj.light.quad(pts, tile, norm, True)
                else:
                    obj.wall.quad(pts, slice_uv('barrel', 0., .45), norm, True)
                    if j in (3, 4) and i in (2, 5, 8, 11, 13, 15):
                        offset = norm.normalized()*.055
                        obj.light.quad([a.lerp(d, .34)+offset, b.lerp(c, .34)+offset,
                                        b.lerp(c, .51)+offset, a.lerp(d, .51)+offset],
                                       'slot', norm, True)
        cap = [self.end_vertex(False, 0., CROWN-1),
               self.end_vertex(False, 1., CROWN-1), self.end_vertex(False, 0., CROWN)]
        q, t, u, v = UV['steel']
        obj.wall.surface(cap, [(u, v), (q, v), (u, t)], UP)

    def hood(self):
        obj, n = self.obj, self.end.n

        def outer(s, i, ratio=1.):
            p = self.ring(s, 0., i)
            # Spring the canopy away from the wall above standing height.
            reach = [0., .24, .93, 2.09, 3.53, 4.8, 5.92, 6.79, 7.33, 7.67][min(9, i)]
            return p+n*reach*ratio

        def inset(s, i):
            a = max(0., (i-9)/(CROWN-9))*pi*.5
            return self.end.u*(s*.64*cos(a)) - UP*(.64*sin(a))

        for s in (-1, 1):
            for i in range(CROWN):
                a, b = outer(s, i), outer(s, i+1)
                d, c = a+inset(s, i), b+inset(s, i+1)
                obj.light.quad([a, d, c, b], 'edge', n, True)
                # Continuous arch cheek in metal below and above the glazed
                # slits. The outermost crown and inner ceiling are distinct.
                g, h = outer(s, i, 0.), outer(s, i+1, 0.)
                up = i >= 11
                normal = -self.end.u*s + UP*(2. if up else .08)
                if up:
                    obj.wall.quad([a, g, h, b], 'barrel', normal, True)
                    uv_a = .5+s*(CROWN-i)/(CROWN-11)*.5
                    uv_b = .5+s*(CROWN-i-1)/(CROWN-11)*.5
                    obj.light.quad([d, c, h+inset(s, i+1), g+inset(s, i)],
                                   slice_uv('hall_lid', uv_a, uv_b), -normal, True)
                elif i >= 1:
                    # Open ribbed bays permit true parallax looking up into the rim.
                    dir0 = outer(s, i, .88)
                    dir1 = outer(s, i+1, .88)
                    obj.wall.quad([a, dir0, dir1, b], 'lip', normal, True)
                    obj.wall.quad([d, dir0+inset(s, i), dir1+inset(s, i+1), c],
                                  'shade', -normal, True)
                    for ratio in (.21, .45, .69):
                        p, q = outer(s, i, ratio), outer(s, i+1, ratio)
                        beam(obj.wall, p, q, .26, .36, 'steel', 'flank', n)
                    beam(obj.wall, d, g, .12, .12, 'gasket', 'flank', UP)
                    if i > 2:
                        # Catch a narrow line of ambient light on the inner frame.
                        w = self.end.u*.065
                        q = outer(s, i, .45)+inset(s, i)*.4
                        p = outer(s, i+1, .45)+inset(s, i+1)*.4
                        obj.light.quad([q-w, q+w, p+w, p-w], 'edge', n, True)
                if i == 0:
                    q, t, u, v = UV['steel']
                    obj.wall.surface([a, b, h], [(q, t), (u, t), (q, v)], normal)
            # Two slim inset lines on the curved underside.
            for r in (.23, .62):
                for i in range(12, CROWN):
                    p = outer(s, i, r)+inset(s, i)-UP*.038
                    q = outer(s, i+1, r)+inset(s, i+1)-UP*.038
                    w = n*.065
                    obj.wall.quad([p-w, p+w, q+w, q-w], 'grate', -UP)

    def build(self):
        for s in (-1, 1):
            self.shell(s)
        self.glass_end()
        self.rear_end()
        self.hood()


def bridge(obj):
    """Walkway high above the open pedestrian link, with a gridded underside."""
    low, high = 10.26, 14.31
    obj.block(32.64, 42.08, -3.72, 2.97, low, high, 'shade', 'grey')
    for a, b in [((42.15, -3.78), (32.6, -3.78)), ((32.6, 3.03), (42.15, 3.03))]:
        f = obj.facade(a, b)
        f.face(0., f.w, low+.19, high-.06, 0., (40, 84, 240, 121), True)
        for i in range(1, 6):
            t = f.w*i/6
            f.blade(t-.051, t+.051, low+.08, high, -.03, .067, 'grey')
        for h in [low, low+.23, high-1.15, high-.06]:
            prism(f, 0., f.w, h, h+.115, -.072, .11, 'steel')
    f.horizontal(.04, f.w, low-.025, -6.8, .01, 'canopy', -1, True)
    for i in range(1, 6):
        u = f.w*i/6
        prism(f, u-.067, u+.067, low-.19, low-.02, -6.8, .032, 'steel', 'flank', 'grey')


def conference(obj):
    Barrel(obj).build()
    bridge(obj)

def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    maps = atlas()
    obj = Assembly()

    def count():
        return sum(len(face)-2 for mesh in (obj.wall, obj.light, obj.pv) for face in mesh.faces)

    tower(obj)
    print('Office and garden', count(), 'triangles')
    conference(obj)
    print('FKI Tower complete shell', count(), 'triangles')
    assert count() <= 34000
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        textures = []
        for img, key in zip(maps, ('Yeouido_panels', 'Yeouido_after_dark')):
            path = Path(folder)/(key+'.png')
            img.save(path, optimize=True)
            print(key, path.stat().st_size, 'bytes')
            data = bpy.data.images.load(str(path))
            data.pack()
            textures.append(data)
        obj.wall.emit(textures[:1])
        obj.pv.emit(textures[:1])
        obj.light.emit(textures)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_normals=True, export_texcoords=True, export_materials='EXPORT',
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from hero_output import export_hero
    export_hero(build, 'fki-tower')
