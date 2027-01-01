"""Myeongdong Theater. Recessed lobby, curved corner and terracotta relief.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/myeongdong_theater.py
Uses the station exporter, Pillow, Noto Sans CJK Bold and gltfpack. See
myeongdong_theater.md for the public views, known site and inferred details.
"""
import json
from math import cos, exp, floor, pi, sin
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import FONT, Layer, UV, UP, direction, frame


class Envelope(Layer):
    def panel(self, points, normal, key, uv=None, lit='off', uv2=None):
        if key != 'tile':
            return super().panel(points, normal, key, uv, lit, uv2)
        # Repeat short brick courses at roughly 6 cm intervals. Preserve the
        # full height night wash so that it does not repeat with the joints.
        a, b, _, top = points
        repeat = max(1, round((top[1]-a[1])/(2.52 if lit!='off' else 5)))
        left, right = (uv[0][0], uv[1][0]) if uv else (0, 1)
        for row in range(repeat):
            t0, t1 = row/repeat, (row+1)/repeat
            lo = a[1]+t0*(top[1]-a[1])
            hi = a[1]+t1*(top[1]-a[1])
            quad = [(pt[0], y, pt[2]) for pt, y in ((a, lo), (b, lo), (b, hi), (a, hi))]
            wash = [(left, t0), (right, t0), (right, t1), (left, t1)]
            super().panel(quad, normal, key, uv, lit, wash)


skin = Envelope('Myeongdong Theater', .53, .055, 1)
rng = random.Random(1936)
DOWN = (0, -1, 0)
WEST, EAST, BACK, FRONT = -11.60, 13.25, -25.68, 17.48
R = 6.38
U, V = EAST-R, FRONT-R
N = 24


def tile(key, x, y, w, h, margin=3):
    # 1024 x 512. The shared exporter uses 1024 for both axes.
    UV[key] = (x+margin, 2*(y+margin), w-2*margin, 2*(h-2*margin))


def tint(rgb, gain):
    return tuple(round(min(255, max(0, gain*v))) for v in rgb)


def plate(d, key, rect, top, base):
    x, y, w, h = rect
    tile(key, *rect)
    for j in range(h):
        d.line((x, y+j, x+w-1, y+j), fill=tuple(round(a+(b-a)*j/(h-1)) for a, b in zip(top, base)))


def designation(d):
    # Names on the curved apron, photographed at the main entrance. Strokes
    # stay paired with the same night UVs through the full 90-degree turn.
    hangul = ImageFont.truetype(FONT, 32, index=1)
    roman = ImageFont.truetype(FONT, 25)
    for night, name in enumerate(('title', 'title-lamp')):
        x = night*512
        brass = ((39, 16, 6), (52, 27, 11)) if night else ((146, 124, 110), (179, 158, 139))
        plate(d, name, (x, 32, 512, 55), *brass)
        for word, u, font in [('명동예술극장', 11, hangul), ('MYEONGDONG THEATER', 202, roman)]:
            d.text((x+u+1, 73), word, font=font, anchor='ls', fill='#331c12')
            d.text((x+u, 71), word, font=font, anchor='ls', fill='#ffcf5e' if night else '#7f3018')


def lining(d):
    # Pale brick, fine joints and a cone of grazing amber light between bays.
    tile('tile', 0, 88, 140, 168)
    for j in range(42):
        y = 88+j*4
        for i in range(-1, 15):
            x = 10*i+(j%2)*5
            g = rng.uniform(.95, 1.04)
            d.rectangle((x, y, x+9, y+3), fill=tint((158, 146, 133), g))
            d.rectangle((x, y, x+8, y+2), fill=tint((201, 189, 170), g))
            d.line((x, y, x+8, y), fill=tint((226, 216, 199), g))
    tile('wash', 140, 88, 140, 168)
    for y in range(168):
        h = y/167
        for x in range(140):
            beam = exp(-((x/139-.5)/(.57-.40*h))**2)
            gain = .14+.18*h+.47*h**2*beam+.28*(1-h)**12
            if y%2 == 1:
                gain *= .94
            d.point((140+x, 88+y), fill=tint((252, 141, 64), gain))
    # Borders of the vertical relief. Directional night washes are baked
    # separately from the terracotta medallions themselves.
    for night, key in enumerate(('keystone', 'jade')):
        x = 280+84*night
        tile(key, x, 88, 84, 84)
        shades = ('#796042', '#af8d5f', '#d9b785', '#f2dbad') if not night else (
            '#061e1c', '#0b4b3b', '#177354', '#4e9671')
        d.rectangle((x, 88, x+83, 171), fill=shades[1])
        for i in range(4):
            r = 31-3*i
            d.ellipse((x+42-r, 130-r, x+42+r, 130+r), fill=shades[[0, 3, 0, 2][i]])
        for i in range(18):
            a = i*pi/9
            for r, c in [(35, 3), (19, 1)]:
                u, v = x+42+cos(a)*r, 130+sin(a)*r
                d.ellipse((u-1, v-1, u+1, v+1), fill=shades[c])
        for i in (5, 8, 76, 79):
            d.line((x+i, 88, x+i, 171), fill=shades[i%4])
    # Carved quatrefoils on the lower parapet, rosettes between windows.
    for slot, key in enumerate(('rose', 'rose-gold')):
        x = 280+slot*84
        tile(key, x, 172, 84, 84)
        shades = ('#846042', '#9b795a', '#c6aa87', '#eed1a2') if not slot else (
            '#221009', '#46220c', '#633c15', '#8b561d')
        for i in range(4):
            g = 3*i
            d.rectangle((x+g, 172+g, x+83-g, 255-g), fill=shades[[2, 0, 3, 1][i]])
        for i in range(8):
            a = i*pi/4
            u, v = x+42+17*cos(a), 214+17*sin(a)
            d.ellipse((u-10, v-10, u+10, v+10), fill=shades[0])
            d.ellipse((u-9, v-9, u+8, v+6), fill=shades[2])
        d.ellipse((x+32, 204, x+52, 224), fill=shades[3], outline=shades[0])
        d.ellipse((x+36, 208, x+48, 220), fill=shades[1])


def glass(d):
    # Upper storey curtain wall. Reflect a neighbouring slab and the sky.
    plate(d, 'office', (448, 88, 128, 168), (139, 194, 218), (57, 84, 104))
    plate(d, 'shut', (576, 88, 128, 168), (5, 14, 24), (12, 20, 27))
    for j in range(6):
        u, h = 448+21*j, 54+(j%3)*8
        d.rectangle((u, 256-h, u+20, 255), fill='#334c65')
        d.line((u+1, 89, u+1, 255), fill='#b0cbdc')
        d.line((u+2, 89, u+2, 255), fill='#23374d', width=2)
        for v in range(267-h, 255, 12):
            d.line((u+5, v, u+17, v), fill='#647d94', width=2)
        if j in (1, 4, 5):
            d.rectangle((u+132, 108, u+145, 203), fill='#5d4b32')
            d.rectangle((u+132, 108, u+145, 111), fill='#b09a6c')
    for j in (145, 213):
        d.line((448, j, 575, j), fill='#253e52', width=3)
        d.line((448, j+2, 575, j+2), fill='#88a2b2', width=2)
    # The official foyer has warm stone, a timber ceiling and round pillars.
    # Frame a glimpse of that depth behind the double front doors.
    for i, name in enumerate(('foyer', 'inside')):
        x = 704+160*i
        plate(d, name, (x, 88, 160, 168), (178, 123, 66) if i else (70, 82, 91),
              (45, 21, 9) if i else (27, 44, 62))
        metal = '#201c1a' if i else '#423128'
        gold = '#ffe4a1' if i else '#e5c386'
        for u in range(0, 160, 9):
            d.line((x+u, 90, x+50+u*.35, 145), fill=metal, width=1)
        for u in (18, 68, 110):
            d.line((x+u, 94, x+45+.42*u, 131), fill=gold, width=3)
        d.rectangle((x+6, 145, x+154, 213), fill='#795b3c' if i else '#615348')
        for u in range(16, 140, 28):
            d.rectangle((x+u, 154, x+u+21, 200), fill='#ffc564' if i else '#ad804d')
            d.rectangle((x+u, 157, x+u+21, 160), fill=gold)
            d.polygon([(x+u, 214), (x+u+19, 214), (x+1.08*u, 246)], fill='#624126')
        for u in (32, 125):
            d.rectangle((x+u, 130, x+u+18, 222), fill='#a27846' if i else '#8e795e')
            d.line((x+u, 130, x+u, 222), fill='#413027', width=3)
            d.line((x+u+14, 130, x+u+14, 222), fill=gold, width=4)
        for u in (6, 79, 153):
            d.line((x+u, 89, x+u, 255), fill=metal, width=4)
            d.line((x+u+2, 91, x+u+2, 253), fill='#896f49' if i else '#dbbc86')
        for y in (97, 128, 243):
            d.line((x+2, y, x+157, y), fill=metal, width=5)
            d.line((x+4, y+2, x+155, y+2), fill=gold, width=1)
        for u in (71, 87):
            d.rounded_rectangle((x+u-2, 173, x+u+2, 201), radius=1, fill=gold, outline=metal)


def windows(d):
    # Each arch shares the same radial tracery. The casing, sill and
    # surrounding voussoirs are geometry, the metal muntins are painted.
    for index, key in enumerate(('arch', 'arch-lit', 'point', 'point-lit')):
        x, y, h = index*98, 256, 256 if index<2 else 134
        night = index % 2
        plate(d, key, (x, y, 98, h), (83, 61, 36) if night else (41, 63, 78),
              (44, 24, 7) if night else (58, 99, 129))
        edge = '#100f10' if night else '#1a2632'
        bright = '#ffd280' if night else '#698599'
        d.rectangle((x+7, y+8, x+90, y+h-7), fill=edge)
        d.ellipse((x+8, y+2, x+89, y+91), fill=bright, outline=edge, width=3)
        for j in range(7):
            a = pi*j/6
            d.line((x+49, y+47, x+49+39*cos(a), y+47-44*sin(a)), fill=edge, width=3)
        for col in range(3):
            u = x+11+26*col
            for row in range(2 if index<2 else 1):
                lo = y+53+101*row
                hi = y+h-12 if index>=2 or row else y+142
                d.rectangle((u, lo, u+23, hi), fill='#805330' if night else '#567ca2')
                d.rectangle((u, lo, u+22, lo+18), fill=bright if night else '#283e59')
                d.line((u, lo, u, hi), fill='#473c2c' if night else '#abc5d0')
                if row:
                    d.rectangle((u, hi-13, u+23, hi), fill='#211910' if night else '#2a4455')
        for u in (8, 90):
            d.line((x+u, y+46, x+u, y+h-6), fill=edge, width=4)
    for i in range(2):
        x = 196+i*98
        tile(('roundel', 'mirror')[i], x, 390, 98, 122)
        pal = ('#c4a579', '#896543', '#7d5d3d', '#3e6887') if not i else (
            '#205335', '#11331d', '#163819', '#846644')
        d.rectangle((x, 390, x+97, 511), fill=pal[0])
        for j, color in enumerate(pal):
            a = j*3
            d.ellipse((x+8+a, 393+a, x+89-a, 490-a), fill=color)
        d.arc((x+8, 394, x+89, 490), 15, 145, fill='#dfc493' if not i else '#42734a', width=2)
        for j in range(11):
            u = x+13+7*j
            d.polygon([(u, 497), (u+3, 492), (u+6, 497), (u+3, 502)], fill=pal[1])
        # Arc of oculi and square lantern windows with a dark transom.
        x = 392+112*i
        plate(d, ('blue', 'gold')[i], (x, 256, 112, 128),
              (255, 188, 70) if i else (41, 70, 99), (219, 115, 29) if i else (60, 117, 152))
        d.rectangle((x+5, 261, x+106, 378), outline='#211e1d', width=6)
        d.line((x+6, 342, x+105, 342), fill='#212123', width=5)
        d.line((x+11, 269, x+100, 269), fill='#ffdc83' if i else '#52677d', width=4)
        if not i:
            d.polygon([(x+11, 279), (x+74, 273), (x+11, 312)], fill='#356482')
    # Shadowed glass canopies and the hot centre of a downlight.
    plate(d, 'ice', (392, 384, 112, 128), (144, 176, 189), (91, 126, 147))
    plate(d, 'ice-lit', (504, 384, 112, 128), (210, 240, 255), (108, 193, 225))
    for i in (0, 1):
        x = 392+112*i
        d.rectangle((x+3, 386, x+109, 509), outline='#345160' if i else '#334356', width=7)
        d.line((x+12, 396, x+96, 396), fill='#cfebfc' if i else '#a0bbc9', width=3)
    tile('downlight', 616, 256, 96, 96)
    for r in range(47, 0, -1):
        glow = exp(-r**2/285)
        d.ellipse((664-r, 304-r, 664+r, 304+r),
                  fill=tuple(round(v*(.11+.89*glow)) for v in (231, 251, 255)))


def atlas():
    im = Image.new('RGB', (1024, 512), (2, 4, 6))
    d = ImageDraw.Draw(im)
    palette = dict(off='#010305', sand='#d8c6aa', light='#e8dbc5', brass='#955731',
                   deep='#5c4c42', bronze='#b89971', charcoal='#172027', shadow='#65605b',
                   sill='#a79d88', trim='#414d59', frame='#a7b9ba', step='#867c71',
                   zinc='#718490', plaster='#b59f8e', cloud='#c0d1d7', sill_lit='#56371d',
                   reveal='#38261a', amber='#f6b750', cove='#d59b54', aqua='#79c5df',
                   bloom='#c3e9ff', jade_lit='#2d8668', indigo='#142334', slate='#506d88')
    for i, (key, value) in enumerate(palette.items()):
        x = i*32
        tile(key, x, 0, 32, 32, 9)
        d.rectangle((x, 0, x+31, 31), fill=value)
    # The recessed top storey reads through the curtain wall as a cooler
    # band behind the warmly lit stone architrave. Keep these cues distinct.
    plate(d, 'gallery', (792, 0, 124, 32), (21, 48, 64), (98, 162, 165))
    for i in range(6):
        x = 793+20*i
        d.line((x, 3, x, 29), fill='#142c38', width=3)
        d.line((x+3, 21, x+18, 21), fill='#162a33', width=2)
        d.line((x+4, 12, x+15, 12), fill='#bddcec' if i%3 else '#63808a', width=2)
    tile('rim', 917, 0, 107, 32)
    for j in range(107):
        val = abs((j-53)/53)
        d.line((917+j, 0, 917+j, 31), fill=tint((242, 61+80*val, 30), .98-.3*val))
    designation(d)
    lining(d)
    glass(d)
    windows(d)
    # Angular masks on the metal overhang. A narrow edge can borrow a
    # little light without turning the whole coping into a lamp.
    for i, key in enumerate(('stone', 'spot')):
        x, y = 716+i*154, 256
        plate(d, key, (x, y, 154, 256), (200, 193, 177) if not i else (21, 34, 48),
              (149, 146, 135) if not i else (10, 21, 32))
        for j in range(248):
            glow = exp(-j/96)
            if i:
                for u in range(147):
                    val = exp(-((u-73)/(.28*j+34))**2)
                    d.point((x+u+3, y+j+4), fill=tint((163, 215, 247), .24+.71*glow*(.56+.44*val)))
            elif j%42 == 0:
                d.line((x, y+j, x+153, y+j), fill='#847968')
    # Felt roofing, folded flashing and a faint contact shadow by the
    # plant enclosure. Keep the roof subdued at night.
    tile('terrace', 616, 354, 96, 158)
    d.rectangle((616, 354, 711, 511), fill='#70838d')
    for j in range(13):
        for i in range(5):
            x, y = 616+i*19, 354+j*12
            tone = .95+.065*rng.random()
            d.rectangle((x+1, y, x+19, y+10), fill=tint((128, 144, 154), tone))
            d.line((x+1, y, x+1, y+10), fill='#98a7ad')
    for i in range(10):
        d.rectangle((619+i, 356+i, 709-i, 510-i), outline=tint((128, 144, 154), .71+.028*i))
    return im


def face(p, left, right, lo, hi, depth, key, lit='off', uv=None):
    skin.panel([p(left, lo, depth), p(right, lo, depth), p(right, hi, depth), p(left, hi, depth)],
               direction(p), key, uv, lit)


def ledge(p, left, right, lo, hi, reach, key, lit='off', start=0):
    face(p, left, right, lo, hi, reach, key, lit)
    for y, n in [(hi, UP), (lo, DOWN)]:
        skin.panel([p(left, y, start), p(right, y, start), p(right, y, reach), p(left, y, reach)],
                   n, key if n==UP else 'shadow', lit='off' if n==UP else lit)


def polar(i, y, r=R):
    a = pi*i/(2*N)
    return U+r*sin(a), y, V+r*cos(a)


def arc(first, end, lo, hi, r, key, lit='off', wrap=False):
    for i in range(first, end):
        uv = None
        if wrap:
            a, b = (i-first)/(end-first), (i+1-first)/(end-first)
            uv = [(a, 0), (b, 0), (b, 1), (a, 1)]
        out = direction(frame(0, 0, pi*(i+.5)/(2*N)))
        skin.panel([polar(i, lo, r), polar(i+1, lo, r), polar(i+1, hi, r), polar(i, hi, r)],
                   out, key, uv, lit)


def apron(first, end, y, inner, outer, n, key, lit='off'):
    for i in range(first, end):
        skin.panel([polar(i, y, inner), polar(i+1, y, inner),
                    polar(i+1, y, outer), polar(i, y, outer)], n, key, lit=lit)


def sample_ground():
    # Sample the graded game tile at build time so all plinths meet the
    # walking surface, while keeping the lintels level across sloping bays.
    query = """
    import {heightAt} from './scripts/bake-props.mjs';
    const x=548.199, z=276.425, a=Math.atan2(12.9,80.2), c=Math.cos(a), s=Math.sin(a);
    const rows=[];
    for(let v=-28;v<=20;v++){
      const row=[];
      for(let u=-28;u<=17;u++) row.push(heightAt(x+c*u+s*v,z+c*v-s*u)-heightAt(x,z));
      rows.push(row);
    }
    console.log(JSON.stringify(rows));
    """
    heights = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', query]))

    def foot(x, y, z):
        i, j = floor(x), floor(z)
        return sum(heights[j+28+b][i+28+a]*(1-abs(i+a-x))*(1-abs(j+b-z))
                   for a in (0, 1) for b in (0, 1))
    return foot


def market_side(p, width, repeats, foot, east):
    # A long display wall between paired stone piers. Real posters turn
    # over often, so leave the recessed, warmly lit display bays unlettered.
    spacing = width/repeats
    for i in range(repeats):
        a, b = spacing*i, spacing*(i+1)
        start = min(foot(*p(a, 0)), foot(*p(b, 0)))-.48
        sill = max(foot(*p(a, 0)), foot(*p(b, 0)))+.26
        face(p, a, b, start, sill, 0, 'step')
        face(p, a, b, sill, 3.78, 0, 'stone', 'spot')
        if i>0:
            left, right = a+.31, b-.31
            base = sill+.22
            top = min(3.15, base+2.58)
            if i%3:
                # Closed display cases behind glass. Alternate muted street
                # reflections, as the panes on the real wall do between shows.
                middle = .5*(left+right)
                face(p, left, right, base, top, .046, 'charcoal')
                for x in (left, middle):
                    face(p, x+.045, x+(right-left)*.5-.045, base+.046, top-.046,
                         .062, 'blue', 'shut')
                face(p, middle-.039, middle+.039, base, top, .11, 'trim')
                ledge(p, left+.01, right-.01, top-.015, top+.056, .115, 'frame', 'cove')
            else:
                face(p, left, right, base, top, .052, 'foyer', 'inside')
            ledge(p, left-.06, right+.06, base-.14, base, .15, 'trim')
            for x in (left, right):
                face(p, x-.046, x+.046, base, top+.08, .096, 'trim')
            face(p, left, right, top, top+.1, .086, 'trim')
            if east:
                face(p, left, right, top+.13, top+.23, .06, 'sill', 'aqua')
        if a < 24:
            end = min(b, 24)
            reach = .91 if east else 1.12
            ledge(p, a, end, 3.71, 3.98, reach, 'ice', 'ice-lit')
            face(p, a, end, 3.67, 3.73, reach+.05, 'trim')
            face(p, a, end, 3.95, 4.07, reach+.05, 'trim')
            # Vertical fittings rest on the metal apron, independent of
            # the ground slope and outside the pedestrian eye line.
            for x in (a+.05, (a+end)/2):
                skin.box(x, 3.63, reach*.5, .092, .09, reach+.16, 'zinc', p)


def arrival(foot):
    # Tangent to the two street walls at the ends, inset at the doors.
    r = R-.32
    edges = (0, 2, 4, 6, 9, 10, 13, 14, 17, 18, 20, 22, N)
    # Common transom across the three leaves, with at least 2 m clear
    # above the highest threshold at the rounded corner.
    height = max(foot(*polar(i, 0, r)) for i in (7.5, 11.5, 15.5)) + 2.15
    assert height + .53 < 3.13
    for i, end in zip(edges, edges[1:]):
        centre = (i+end)*.5
        floor_y = foot(*polar(centre, 0, r))
        threshold = floor_y+.065
        foyer = 6 <= i <= 17
        entry = i in (6, 10, 14)
        arc(i, end, floor_y-.61, threshold, r, 'step')
        arc(i, end, threshold, 3.72, r, 'stone', 'spot', True)
        if entry:
            # Solid brass grab rails and a transom in front of the foyer.
            arc(i, end, threshold, height, r+.032, 'foyer', 'inside', True)
            arc(i, end, height+.08, height+.46, r+.032, 'blue', 'gold', True)
            arc(i, end, height+.46, height+.53, r+.088, 'trim')
            arc(i, end, threshold-.035, threshold+.032, r+.058, 'brass')
            arc(i, end, height, height+.096, r+.076, 'brass')
            for a in (centre-.243, centre+.243):
                u, _, v = polar(a, 0, r+.10)
                skin.box(0, threshold+.86, 0, .037, .59, .046, 'brass', frame(u, v, a*pi/(2*N)))
        elif foyer:
            arc(i, end, threshold+.2, 3.09, r+.016, 'stone', 'spot', True)
        elif i in (2, 20):
            # Small arched wickets flank the entrance. Follow the shallow
            # cornice above the counter instead of another full-height door.
            u, _, v = polar(centre, 0, r+.016)
            ticket = frame(u, v, centre*pi/(2*N))
            arch(ticket, 0, .306, threshold+.92, threshold+2.18, True)
            ledge(ticket, -.45, .45, threshold+.82, threshold+.93, .20, 'sand', 'sill_lit')
            face(ticket, -.206, .206, threshold+2.31, threshold+2.69, .12, 'rose', 'rose-gold')
            for side in (-1, 1):
                skin.box(.402*side, threshold+.76, .079, .084, 1.19, .122, 'sill', ticket)
                for j in range(3):
                    y = threshold+1.90+.137*j
                    x = (.374-.052*j)*side
                    face(ticket, x-.083, x+.083, y, y+.154, .12, 'rose', 'rose-gold')
        if foyer:
            a = i*pi/(2*N)
            px, _, pz = polar(i, 0, r+.056)
            skin.box(0, threshold-.12, 0, .12, 3.59-threshold, .14, 'frame', frame(px, pz, a))
    for i, n in [(0, (1, 0, 0)), (N, (0, 0, 1))]:
        skin.panel([polar(i, -2, r), polar(i, -2, R), polar(i, 3.8, R), polar(i, 3.8, r)],
                   n, 'stone', lit='spot')
    # Radial steel ribs divide blue-white glazing. Set the downlights into
    # the soffit and continue the luminous fascia along both returns.
    arc(0, N, 3.68, 4.19, R, 'trim')
    arc(1, N-1, 3.25, 3.43, R+.36, 'frame', 'spot')
    apron(1, N-1, 3.23, r-.01, R+.36, DOWN, 'frame', 'spot')
    apron(1, N-1, 3.20, r+.03, R+.31, DOWN, 'light', 'downlight')
    arc(1, N-1, 3.42, 3.49, R+.38, 'frame', 'bloom')
    arc(1, N-1, 3.13, 3.23, R+.36, 'frame', 'reveal')
    arc(0, N, 3.28, 3.72, r+.008, 'sand', 'spot')
    apron(0, N, 3.64, r-.01, R+.42, DOWN, 'trim')
    apron(0, N, 3.612, R+.19, R+.71, DOWN, 'trim', 'downlight')
    apron(0, N, 3.71, R+.4, R+1.57, DOWN, 'ice', 'ice-lit')
    apron(0, N, 3.99, R-.06, R+1.57, UP, 'ice')
    arc(0, N, 3.62, 3.86, R+.41, 'zinc')
    for lo, hi, rad, key, lamp in [
        (3.69, 3.77, 1.6, 'trim', 'off'), (3.77, 3.97, 1.56, 'ice', 'aqua'),
        (3.97, 4.04, 1.6, 'frame', 'off'), (3.52, 3.64, .32, 'trim', 'off')]:
        arc(0, N, lo, hi, R+rad, key, lamp)
    for i in range(0, N+1, 2):
        skin.box(0, 3.58, R+.95, .12, .18, 1.34, 'trim', frame(U, V, i*pi/(2*N)))


def arch(p, x, half, lo, hi, short):
    # The outer arch rises to a shallow point. Separate return faces
    # cast a readable sliver of shadow even at an oblique angle to the wall.
    key = 'point' if short else 'arch'
    w = half
    rise = half*1.22
    steps = 8
    end = hi-rise
    ratio = .65 if short else .823
    face(p, x-w, x+w, lo, end, .045, key, key+'-lit',
         [(0, 0), (1, 0), (1, ratio), (0, ratio)])
    lateral = direction(lambda u, y, v: p(v, y, -u))
    for side in (-1, 1):
        a = x+side*w
        skin.panel([p(a, lo, .042), p(a, end, .042), p(a, end, .145), p(a, lo, .145)],
                   -side*lateral, 'deep', lit='reveal')
        face(p, a-.044, a+.044, lo, end, .15, 'bronze', 'sill_lit')
    for j in range(steps):
        a, b = pi*j/steps, pi*(j+1)/steps

        def edge(angle, d, pad=0):
            scale = 1-.34*abs(cos(angle))
            return p(x+(w+pad)*cos(angle), end+(rise+pad)*scale*sin(angle), d)

        def uv(angle):
            return .5+.5*cos(angle), ratio+(1-ratio)*sin(angle)

        skin.panel([p(x, end, .045), edge(a, .045), edge(b, .045)], direction(p), key,
                   [(.5, ratio), uv(a), uv(b)], key+'-lit')
        skin.panel([edge(a, .15), edge(b, .15), edge(b, .15, .09), edge(a, .15, .09)],
                   direction(p), 'bronze' if j not in (3, 4) else 'sand', lit='sill_lit')
        skin.panel([edge(a, .045), edge(a, .15), edge(b, .15), edge(b, .045)],
                   (0, -1, 0), 'deep', lit='reveal')
    ledge(p, x-half-.14, x+half+.14, lo-.13, lo+.025, .204, 'sand', 'sill_lit')
    if not short:
        face(p, x-w, x+w, lo+2.53, lo+3.52, .118, 'tile', 'sill_lit')
        face(p, x-.25, x+.25, lo+2.75, lo+3.25, .143, 'rose', 'rose-gold')


def street(p, width, count, foot, east=False):
    market_side(p, width, count, foot, east)
    w = width/count
    for i in range(count):
        a, b, x = i*w, (i+1)*w, (i+.5)*w
        face(p, a, b, 3.73, 13.45, 0, 'tile', 'wash')
        face(p, a, b, 13.45, 17.45, 0, 'tile', 'sill_lit')
        # A plain strip of brick next to the rounded tower gives the
        # spotlight room to fall off, as on the original lower facade.
        outer = not (i==0 if east else i==count-1)
        if outer and (not east or i<=8):
            arch(p, x, .632, 5.04, 12.35, False)
        if not east or i<=9:
            arch(p, x, .549, 13.75, 16.30, True)
            skin.box(a+.149, 13.46, .09, .274, 3.56, .19, 'sand', p, wall=True, ends=False)
            ledge(p, a-.048, a+.346, 16.84, 17.01, .245, 'sand', 'cove')
            face(p, a+.029, a+.269, 16.58, 16.82, .205, 'rose', 'rose-gold')
        for j in range(3):
            l = a+w*j/3
            face(p, l+.03, l+w/3-.03, 17.10, 17.48, .124, 'rose', 'rose-gold')
    for lo, hi, reach, key, lit in [
        (4.04, 4.27, .21, 'sand', 'sill_lit'), (4.27, 4.37, .13, 'light', 'aqua'),
        (13.09, 13.38, .142, 'sand', 'sill_lit'), (13.38, 13.49, .208, 'light', 'cove'),
        (16.95, 17.1, .23, 'shadow', 'reveal'), (17.48, 17.69, .23, 'sand', 'sill_lit'),
        (17.69, 17.82, .34, 'light', 'cove')]:
        ledge(p, 0, width, lo, hi, reach, key, lit)


def corner():
    for j in range(0, N, 6):
        arc(j, j+6, 4.15, 13.42, R, 'tile', 'wash', True)
        arc(j, j+6, 13.42, 17.76, R, 'tile', 'sill_lit', True)
    for i in range(N):
        arc(i, i+1, 17.13, 17.50, R+.061, 'rose', 'rose-gold')
    for lo, hi, dr, key, lit in [
        (4.06, 4.18, .27, 'sand', 'sill_lit'), (4.18, 4.26, .23, 'bronze', 'sill_lit'),
        (4.26, 4.91, .19, 'rose', 'rose-gold'), (4.91, 5.01, .22, 'sand', 'cove'),
        (13.30, 13.46, .08, 'sand', 'aqua'), (17.02, 17.13, .16, 'bronze', 'sill_lit'),
        (17.5, 17.72, .22, 'sand', 'sill_lit'), (17.72, 17.88, .35, 'light', 'cove')]:
        if hi == 17.88:
            arc(0, N, lo, hi, R+dr, key, 'rim', True)
        else:
            arc(0, N, lo, hi, R+dr, key, lit)
    apron(0, N, 4.06, R-.13, R+.27, DOWN, 'shadow', 'spot')
    apron(0, N, 17.87, R-.15, R+.35, UP, 'light')
    # Tiled zinc-coloured pilasters around the three stacked banks of
    # windows. The light on the relief is green in the NTCK night view.
    for start in (5, 10, 15):
        end = start+4
        arc(start, end, 5, 17.08, R+.08, 'bronze', 'jade')
        for y in (5.32, 8.5, 11.68):
            arc(start, end, y, y+2.08, R+.135, 'blue', 'gold', True)
            arc(start, end, y+2.08, y+3.17, R+.138, 'sand', 'jade_lit')
            arc(start+1, end-1, y+2.30, y+2.99, R+.158, 'rose', 'rose-gold', True)
            arc(start, end, y-.03, y+.09, R+.17, 'brass', 'sill_lit')
        arc(start, end, 14.86, 16.99, R+.14, 'roundel', 'mirror', True)
    for i in (4, 9, 14, 19):
        for j in range(21):
            y = 5.07+j*.566
            arc(i, i+1, y, y+.566, R+.281, 'keystone', 'jade')
        for n, sign in ((i, -1), (i+1, 1)):
            a = n*pi/(2*N)
            skin.panel([polar(n, 5.05, R), polar(n, 5.05, R+.282),
                        polar(n, 16.96, R+.282), polar(n, 16.96, R)],
                       (sign*cos(a), 0, -sign*sin(a)), 'bronze', lit='reveal')
    # Continue the real name across the corner. A single continuous
    # texture interval avoids reversed letters on the east return.
    arc(1, N-1, 5.032, 5.88, R+.347, 'title', 'title-lamp', True)
    for i in (1, N-1):
        a = i*pi/(2*N)
        sign = -1 if i==1 else 1
        skin.panel([polar(i, 5.03, R), polar(i, 5.88, R), polar(i, 5.88, R+.35), polar(i, 5.03, R+.35)],
                   (sign*cos(a), 0, -sign*sin(a)), 'bronze', lit='reveal')
    apron(1, N-1, 5.88, R-.015, R+.35, UP, 'sand')
    apron(1, N-1, 5.03, R+.12, R+.35, DOWN, 'bronze')


def deck(left, right, back, front, y, key):
    skin.panel([(left, y, back), (right, y, back), (right, y, front), (left, y, front)], UP, key)


def cap(y, inset, key):
    r = R-inset
    deck(WEST+inset, EAST-inset, BACK+inset, V, y, key)
    deck(WEST+inset, U, V, FRONT-inset, y, key)
    for i in range(N):
        skin.panel([(U, y, V), polar(i, y, r), polar(i+1, y, r)], UP, key)


def stage():
    # The taller staff floor is set back from the cornice. Its bowed glazed
    # end is visible over the old facade from across the intersection.
    cap(17.80, 0, 'zinc')
    inset = 1.86
    a, b = WEST+inset, EAST-inset
    lo, hi = BACK+inset, FRONT-inset
    for p, width in [(frame(a, hi), U-a), (frame(b, V, pi/2), V-lo),
                     (frame(b, lo, pi), b-a), (frame(a, lo, -pi/2), hi-lo)]:
        count = max(1, round(width/5.4))
        w = width/count
        for i in range(count):
            face(p, i*w, (i+1)*w, 17.79, 21.93, 0, 'office', 'shut')
            skin.box(i*w+.055, 17.79, .05, .11, 4.16, .12, 'frame', p, wall=True, ends=False)
        ledge(p, 0, width, 21.92, 22.22, .13, 'frame', 'reveal')
        face(p, 0, width, 21.82, 21.92, .04, 'trim')
    for i in range(0, N, 6):
        arc(i, i+6, 17.78, 21.93, R-inset, 'office', 'gallery', True)
    arc(0, N, 21.92, 22.22, R-inset+.13, 'frame', 'reveal')
    apron(0, N, 21.92, R-inset-.02, R-inset+.13, DOWN, 'trim')
    cap(22.22, inset, 'terrace')
    for p, width in [(frame(a, hi), U-a), (frame(b, V, pi/2), V-lo),
                     (frame(b, lo, pi), b-a), (frame(a, lo, -pi/2), hi-lo)]:
        skin.box(width/2, 22.22, 0, width, .19, .20, 'frame', p)
    arc(0, N, 22.21, 22.41, R-inset+.10, 'frame')
    apron(0, N, 22.41, R-inset-.10, R-inset+.10, UP, 'light')
    # A modest service enclosure and flashing, with no rooftop display.
    skin.box(0, 22.2, -10.8, 12, 1.65, 18, 'plaster')
    skin.box(0, 23.8, -10.8, 12.14, .18, 18.14, 'frame')
    for side in (-1, 1):
        p = frame(6*side, -10.8, side*pi/2)
        for x in (-6, -2, 2, 6):
            face(p, x-1.23, x+1.23, 22.39, 23.3, .03, 'shut')
            for i in range(4):
                face(p, x-1.25, x+1.25, 22.4+i*.22, 22.52+i*.22, .06, 'zinc')


def returns():
    # Leave the shop beside the building and the narrow western alley
    # intact. The shorter return ends before the cul-de-sac.
    for p, width, top in [
        (frame(EAST, BACK, pi), EAST-WEST, 17.80),
        (frame(WEST, BACK, -pi/2), FRONT-BACK, 17.80),
        (frame(-24.8, 2.82), WEST+24.8, 14.32),
        (frame(WEST, -6.61, pi), WEST+24.8, 14.32),
        (frame(-24.8, -6.61, -pi/2), 9.43, 14.32)]:
        count = max(1, round(width/3.5))
        w = width/count
        for j in range(count):
            x = (j+.5)*w
            face(p, j*w, (j+1)*w, -3.82, top, 0, 'tile')
            if j%4:
                for level in (5.2, 9.2):
                    face(p, x-.92, x+.92, level, level+2.2, .062, 'blue', 'shut')
        ledge(p, 0, width, top-.19, top, .14, 'sand')
    deck(-24.8, WEST, -6.61, 2.82, 14.32, 'terrace')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp)/'tiles.png'
        atlas().save(png)
        foot = sample_ground()
        arrival(foot)
        street(frame(WEST, FRONT), U-WEST, 7, foot)
        street(frame(EAST, V, pi/2), V-BACK, 13, foot, True)
        corner()
        returns()
        stage()
        skin.build(bpy.data.images.load(str(png)))
        mesh = bpy.data.objects[skin.name].data
        mesh.materials[0]['receiveShadow'] = True
        ao = mesh.color_attributes.new(name='Ambient occlusion', type='BYTE_COLOR', domain='POINT')
        for i, pt in enumerate(mesh.vertices):
            x, z, y = pt.co
            gain = .74+.26*min(1, max(0, (y+1.2)/4))
            if y<3.66:
                gain *= 1-.4*exp(-abs(y-3.68))
            gain *= 1-.36*exp(-abs(y-17.58)/.36)
            ao.data[i].color = (gain, gain, gain, 1)
        raw = Path(tmp)/'raw.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_extras=True, export_animations=False,
                                  export_cameras=False, export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', out, '-cc', '-ke', '-km',
                        '-vp', '16', '-vt', '14', '-vn', '8'], check=True)


if __name__ == '__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/myeongdong-theater.glb')
