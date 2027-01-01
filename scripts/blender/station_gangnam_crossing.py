"""Gangnam Station, fitted to the existing footprints. See station_facades.md.

The street frame points along Seocho-daero and Gangnam-daero. All elevations
are relative to the intersection, including the uphill corner to the east.
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_storeys import fit_rooms, room_front
from station_roofs import fan_tile, plant_room
from station_facades import Building, Layer, UP, beam, direction, frame, gradient, mix, panel, region, scale


# Tint, horizon, storeys above the entrance, glazing divisions, sash width.
# The photographic sources are references only. The reflected street and
# occupancy on the second UV set are drawn procedurally and are estimates.
GLASS = {
    27: ((82, 119, 146), (151, 176, 191), 18, 13, 1),
    28: ((37, 104, 104), (112, 186, 175), 6, 10, 1),
    29: ((96, 137, 156), (169, 187, 195), 16, 16, 1),
    30: ((78, 114, 131), (161, 187, 189), 19, 8, 1),
    101: ((65, 122, 137), (148, 182, 184), 21, 15, 1),
    109: ((52, 96, 139), (124, 151, 185), 17, 21, 1),
    26: ((39, 54, 67), (88, 114, 135), 14, 14, 2),
}


def windows(sheet, k, lot):
    rng = Random(10712 + lot)
    top, sky, rows, bays, sash = GLASS[lot]
    width, height = 140, 440
    tile = Image.new('RGB', (width, height))
    night = Image.new('RGB', (width, height), (5, 10, 15))
    day, lit = ImageDraw.Draw(tile), ImageDraw.Draw(night)
    gradient(day, (0, 0, width-1, height-1), top, sky)
    # Each continuous blue reflection has a different skyline and receding
    # side. Offset alternate pieces of glass slightly at the silicone seams.
    for i in range(2):
        x = rng.randrange(-31, 2)
        while x < width:
            w = rng.randint(22, 68)
            y = round(height*rng.uniform(.38+i*.21, .88+i*.03))
            step = rng.randrange(6, 14)
            wall = scale(mix(top, sky, .32), rng.uniform(.57, .89))
            face = rng.uniform(.53, .86)
            fall = rng.uniform(-.5, .5)
            for u in range(x, x+w):
                bright = u-x < w*face
                color = scale(wall, 1 if bright else .65)
                y0 = round(y+(u-x)*fall+(.7 if u%7 == 0 else 0))
                day.line((u, y0, u, height), color)
                if (u-x)%6:
                    for v in range(y0, height, step):
                        day.line((u, v, u, v+2), scale(color, 1.17))
            x += w+rng.randint(-1, 11)

    border = mix(top, (21, 33, 41), .61)
    orig = tile.filter(ImageFilter.GaussianBlur(.65))
    for j in range(rows):
        y, end = round(j*height/rows), round((j+1)*height/rows)-1
        normal = rng.uniform(.91, 1.03)
        lights = rng.choice([.08, .13, .32, .56, .07, .18, .11])
        ceiling = rng.choice([(185, 201, 202), (247, 211, 151), (168, 177, 189), (202, 193, 170)])
        active = False
        for i in range(bays):
            x, r = round(i*width/bays), round((i+1)*width/bays)-1
            if i == 0 or rng.random() < .45:
                active = rng.random() < lights
            tinted = orig.crop((x, y, r+1, end+1))
            a = normal*rng.uniform(.92, 1.06)
            tile.paste(tinted.point(lambda v: int(v*a)), (x, y))
            if rng.random() < .16:
                low = y+rng.randint(2, max(3, end-y-3))
                col = mix(tile.getpixel((x,y)), (195, 195, 179), rng.uniform(.14, .33))
                day.rectangle((x+1, y+1, r, low), col)
                day.line((x+1, low, r, low), scale(col, .78))
            if active:
                color = scale(ceiling, rng.uniform(.56, .89))
                y0 = y+round((end-y)*.16)
                gradient(lit, (x+1, y0, r, end-2), color, scale(color, .37))
                # Some wider elevations fit 32 panes across a 140 px strip.
                inset = min(2,(r-x)//2)
                lit.line((x+inset, y0+2, r-1, y0+2), scale(ceiling, 1.12), 2)
                if rng.random() < .48:
                    lit.rectangle((x+inset, end-6, r-inset, end-3), scale(color, .19))
            day.line((x, y, x, end), border, sash)
        if lot in (29, 28, 101):
            day.line((0, end-4, width, end-4), border)
        day.line((0, y, width, y), scale(border, .8), 2)
        day.line((0, end-1, width, end-1), mix(border, sky, .3), 2)
    x = 144*k
    sheet.paste(tile, (x+2, 2))
    sheet.paste(night.resize((140, 184), Image.Resampling.BOX), (x+2, 448))
    region(lot, x+2, 2, 140, 440, .5)
    region(-lot, x+2, 448, 140, 184, .5)


def details(sheet):
    d = ImageDraw.Draw(sheet)
    # Stone joints and a fine-grain mineral finish. Seeded once per tile.
    rng = Random(385)
    for x, key, rgb in [(880, 'cream', (224, 213, 196)), (952, 'pewter', (140, 143, 147))]:
        for y in range(640, 768):
            for u in range(72):
                d.point((x+u, y), scale(rgb, rng.choice((.969, .991, 1., 1.023))))
        for u in range(0, 72, 9):
            d.line((x+u, 640, x+u, 767), scale(rgb, .74))
        for y in range(640, 768, 32):
            d.line((x, y, x+71, y), scale(rgb, .65))
            d.line((x, y+1, x+71, y+1), scale(rgb, 1.06))
        region(key, x, 640, 72, 128, .5)
    for u in range(739,766):
        for y in range(930,1022):
            d.point((u,y),scale((196,169,156),rng.uniform(.88,1.078)))
    for y in range(931,1022,6):
        d.line((739,y,765,y),(137,117,109))
    region('rose',739,930,27,92,1)
    # The river and bridges on the wide displays are original illustrations.
    for j in range(2):
        canvas = Image.new('RGB', (512, 252))
        draw = ImageDraw.Draw(canvas)
        colors = [((36, 68, 149), (255, 176, 130)), ((10, 38, 58), (38, 160, 183))]
        gradient(draw, (0, 0, 511, 251), *colors[j])
        sun_x = 323
        for r, rgb in [(51, (248, 185, 137)), (46, (248, 212, 158)), (43, (255, 238, 189))]:
            draw.ellipse((sun_x-r, 109-r, sun_x+r, 109+r), rgb)
        for k in range(3):
            y = 142 + k*23
            ridge = [(u, y+16*sin(u*.02+k)+12*cos(u*.045-j)) for u in range(0, 514, 3)]
            draw.polygon(ridge+[(512, 208), (0, 208)], mix((103, 128, 186), (16, 41, 85), k*.45))
        for i in range(10):
            x, y = 19+46*i, rng.randrange(162, 186)
            draw.rectangle((x, y, x+16, 206), (26, 45, 81))
        for x in (80, 270, 457):
            draw.rectangle((x, 150, x+6, 209), (253, 195, 137))
            for k in range(-4, 5):
                draw.line((x+2, 154, x+2+k*17, 191), (239, 207, 169), 2)
        draw.line((0, 191, 511, 191), (255, 229, 177), 3)
        gradient(draw, (0, 205, 511, 251), (59, 121, 153), (33, 72, 112))
        for k in range(18):
            x, y = rng.randrange(20, 460), rng.randrange(210, 250)
            draw.line((x, y, x+35, y), (106, 172, 196), 2)
        sheet.paste(canvas.resize((256, 126), Image.Resampling.LANCZOS), (256*j, 640))
        region('river'+str(j), 256*j, 640, 256, 126, 2)


NAMES = {26:'통영빌딩', 27:'343', 28:'몬테소리빌딩', 29:'대각빌딩',
         30:'385', 101:'미진프라자', 109:'강남센터빌딩', 21:'아라타워', 97:'이즈타워',
         96:'시계탑빌딩', 98:'인춘재단빌딩', 32:'두산베어스텔', 99:'강남A타워', 100:'메디타워'}


def lettering(sheet, labels=NAMES):
    font_file = os.getenv('STATION_FONT', 'NotoSansKR-VF.ttf')
    face = ImageFont.truetype(font_file, 19)
    if hasattr(face, 'get_variation_axes'):
        try:
            face.set_variation_by_axes([660])
        except OSError:  # Static cut of the same family.
            pass
    d = ImageDraw.Draw(sheet)
    # Seven pairs of 22 px plates fit without entering the clock bezel.
    assert len(labels)<=14
    for j, (lot, label) in enumerate(labels.items()):
        y, x = 768+22*(j//2), 576+128*(j%2)
        gradient(d, (x-64, y, x+63, y+21), (49,58,66), (17,26,34))
        w = min(126, round(d.textlength(label, font=face))+12)
        # Longer street names are fitted to the available lettering area.
        measured = int(d.textlength(label, font=face))+4
        mask = Image.new('L',(measured,26))
        ImageDraw.Draw(mask).text((measured/2,12),label,font=face,anchor='mm',fill=255)
        sheet.paste((226,221,210),(x-(w-6)//2,y,x-(w-6)//2+w-6,y+22),
                    mask.resize((w-6,22),Image.Resampling.LANCZOS))
        region('title'+str(lot), x-w/2, y, w, 22, 1)
    # Restrict the painted dial to its own rectangle. The game's hands
    # use this centre (688,976) in the final, transformed atlas UVs.
    d.rectangle((640,928,735,1023), fill=(210,206,195))
    d.ellipse((642,930,733,1021), (220,214,199), (84,75,62), 3)
    for i in range(60):
        a = i*pi/30
        r = 31 if i%5==0 else 38
        d.line((687.5+sin(a)*r,975.5-cos(a)*r,
                687.5+sin(a)*40,975.5-cos(a)*40), (45,39,30), 4 if i%5==0 else 1)
    region('dial',640,928,96,96,0)
    for x,name,col in [(512,'terracotta',(182,103,74)),(576,'red',(151,31,33))]:
        d.rectangle((x,928,x+63,1023),col)
        region(name,x,928,64,96,12)


def title(b, p, lot, y, height, v, x=0, labels=NAMES):
    width = height*(.84*len(labels[lot])+.65)
    b.trim.box(x, y-.055, v-.11, width+.13, height+.11, .23, 'nickel', p, wall=True)
    panel(b.lamp, p, x-width/2, x+width/2, y, y+height, v+.021, 'title'+str(lot))


def posters(sheet):
    # Folded paper on polished copper and jade. Draw these vertically,
    # so the curved landscape is never stretched across a portrait board.
    for i, (base, shine, shadow) in enumerate([
        ((240, 108, 36), (255, 239, 174), (99, 33, 45)),
        ((37, 153, 167), (205, 255, 227), (30, 28, 98)),
    ]):
        canvas = Image.new('RGB', (256, 512))
        d = ImageDraw.Draw(canvas)
        gradient(d, (0, 0, 255, 511), base, shadow)
        for j in range(350):
            t = j/349
            angle = (t*5.2+i)*pi
            width = 87*cos(angle*.6)
            x, y = 128+76*sin(angle), 61+399*t
            dx, dy = width*cos(angle), 87*sin(angle*.78)
            rgb = mix(base, shine, .5+.5*cos(angle))
            d.line((x-dx, y-dy, x+dx, y+dy), rgb, 3)
            d.line((x+dx, y+dy, x+dx*.91, y+dy*.91), shadow, 4)
            d.line((x-dx, y-dy, x-dx*.95, y-dy*.95), shine, 5)
        sheet.paste(canvas.resize((128, 256), Image.Resampling.LANCZOS), (128+128*i, 768))
        region('fold'+str(i), 128+128*i, 768, 128, 256, 2)


    # Additional pocket for the cinema lightbox, the rounded corner
    # tower and the wide Mijin board. No photographic assets.
    for x, key, width, rgb, ink in [
            (512, 'ink0', 80, (254, 212, 160), (34, 58, 85)),
            (592, 'jade0', 72, (108, 238, 242), (32, 39, 92)),
            (664, 'jade1', 72, (250, 130, 113), (115, 42, 110)),
            (736, 'wave0', 136, (102, 206, 211), (38, 64, 143))]:
        canvas = Image.new('RGB', (width*3, 384))
        d = ImageDraw.Draw(canvas)
        gradient(d, (0,0,width*3-1,383), rgb, mix(rgb, ink, .71))
        if key == 'ink0':
            d.ellipse((51, 84, 181, 214), (250, 245, 199))
            for j in range(6):
                edge = [(i, 218+30*j+34*sin(i*.019+j*1.5)+16*cos(i*.037-j*.54))
                        for i in range(-2, width*3+4, 2)]
                d.polygon(edge+[(width*3, 384), (0,384)], mix(rgb,ink,.48+.1*j))
            for i in range(7):
                x1, y = 58+17*i, 49+round(12*sin(i))
                d.line((x1-5,y-3,x1,y,x1+5,y-4), ink, 2)
        else:
            for j in range(12):
                u = width*1.5+56*cos(j*.28)
                v = 151+82*sin(j*.24)
                radius = 24+12*j
                d.ellipse((u-radius,v-radius,u+radius,v+radius),
                          outline=mix(ink, (255,251,227), j/12), width=8-j//3)
            for i in range(10):
                x1, y = 21+19*i, 316
                d.rectangle((x1,y,x1+9,y+3), (222,248,252))
        sheet.paste(canvas.resize((width, 128), Image.Resampling.LANCZOS), (x,640))
        region(key, x, 640, width, 128, 2)


def walls(data):
    """Mitered wall coordinates. Interpolate each top and bottom return so
    neighbouring panels share endpoints even on the 18-segment convex arc."""
    q = data['ring']
    n = len(q)
    def normal(i):
        a, b = q[i%n], q[(i+1)%n]
        x, z = b[0]-a[0], b[1]-a[1]
        size = hypot(x,z)
        return z/size, -x/size
    for i in range(n):
        a, b = q[i], q[(i+1)%n]
        nx, nz = normal(i)
        length = hypot(a[0]-b[0], a[1]-b[1])
        p = frame((a[0]+b[0])*.5, (a[1]+b[1])*.5, atan2(nx, nz))
        def end(i):
            x, z = normal(i)
            return (nz*x - nx*z)/max(.15, 1+nx*x+nz*z)
        yield i, Wall(p, length, end(i+1), end(i-1), data['street'][i])


class Wall:
    def __init__(self, p, length, left, right, ground):
        self.p, self.w, self.l, self.r, self.ground = p, length, left, right, ground

    def limits(self, d):
        return -self.w*.5+d*self.l, self.w*.5+d*self.r

    def face(self, layer, key, lo, hi, d, lit=None, start=0, stop=1, a=0, b=1):
        left, right = self.limits(d)
        uv = [(a, start), (b, start), (b, stop), (a, stop)]
        panel(layer, self.p, left, right, lo, hi, d, key, lit, uv)

    def shelf(self, layer, key, y, h, d, back=-.012):
        a, b = self.limits(back)
        c, e = self.limits(d)
        p = self.p
        self.face(layer, key, y, y+h, d)
        for v, sign in ((y, -1), (y+h, 1)):
            layer.panel([p(a,v,back), p(b,v,back), p(e,v,d), p(c,v,d)], (0,sign,0), key)

    def fins(self, layer, key, lo, hi, bays, width, depth, edges=False):
        # The back of every extruded mullion is embedded in the glazing.
        for j in range(0 if edges else 1, bays+1 if edges else bays):
            layer.box(self.w*(j/bays-.5), lo, .185+depth*.5, width, hi-lo, depth,
                      key, self.p, wall=True, ends=False)


def awning(b, wall, width, projection, metal='aluminium'):
    """Mount above the original shop signage and leave the doors accessible."""
    p, y = wall.p, wall.ground+4.32
    b.trim.box(0, y, projection/2, width, .15, projection, metal, p, wall=True)
    b.trim.box(0, y-.12, projection, width+.06, .22, .16, 'steel', p)
    for sign in (-1, 1):
        x = sign*(width/2-.36)
        b.trim.box(x, y-.12, projection/2, .115, .2, projection, 'steel', p)
        beam(b.trim, lambda u,h,v: p(x+v,h,u), .1, y+1.72, projection-.26, y+.15, 0,
             .052, .052, metal)
    for j in range(round(width/1.5)):
        x = width*((j+.5)/round(width/1.5)-.5)
        b.lamp.panel([p(x+u, y-.018, projection*.74+v)
                      for u,v in [(-.22,-.07),(.22,-.07),(.22,.07),(-.22,.07)]], (0,-1,0), 'lamp')


def glass(b, wall, lot, lo, hi, a=0, z=1, band='steel', thick=.085, extent=.29):
    wall.face(b.glass, lot, lo, hi, .196, -lot, a=a, b=z)
    rows = GLASS[lot][2]
    for row in range(1, rows):
        y = lo+(hi-lo)*row/rows
        wall.shelf(b.trim, band, y-thick*.45, thick, extent, .184)


def screen(b, p, width, bottom, height, bow=0, artwork='river'):
    """Solid side cladding, deep shadow gap, continuous curved display."""
    count = 14 if bow else 1
    front = artwork+'0'
    other = artwork+'1' if artwork in ('river', 'jade', 'fold') else front
    def point(t, h, v=0):
        return p(width*(t-.5), bottom+h, .69+bow*(1-(2*t-1)**2)+v)
    for j in range(count):
        left, right = j/count, (j+1)/count
        def quad(layer, key, a, z, v, uv=None, lit=None):
            layer.panel([point(left,a,v), point(right,a,v), point(right,z,v), point(left,z,v)],
                        (p(0,0,1)[0]-p(0,0)[0], 0, p(0,0,1)[2]-p(0,0)[2]), key, uv, lit)
        quad(b.trim, 'dark', -.145, height+.145, -.045)
        u, v = left, right
        uv = [(u,0), (v,0), (v,1), (u,1)]
        quad(b.extra[0], front, 0, height, 0, uv, other)
        for h, sign in ((-.145,-1), (height+.145,1)):
            b.trim.panel([point(left,h,-.045), point(right,h,-.045), point(right,h,-.72),
                          point(left,h,-.72)], (0,sign,0), 'steel')
        if bow:
            b.trim.panel([point(left,h,-.72) for h in (-.145, height+.145)] +
                         [point(right,h,-.72) for h in (height+.145, -.145)],
                         (p(0,0)[0]-p(0,0,1)[0], 0, p(0,0)[2]-p(0,0,1)[2]), 'grille')
    for i in (0, 1):
        b.trim.box((i-.5)*width, bottom-.15, .327, .13, height+.3, .73, 'coal', p)


def ara(b, site):
    # The existing inline asset remains behind the station-side cladding.
    # Most of the cinema facade is opaque. The office strip is at the top.
    w = dict(walls(site))[0]
    p, top, base = w.p, site['top'], site['top']-site['h']
    low = w.ground+4.31
    left, right = -w.w/2, w.w/2+2.09
    b.stone.box((left+right)/2, low, .32, right-left, top-low, .48, 'cream', p, wall=True)
    b.stone.box(right-.79, low, -.31, 1.58, top-low, 1.58, 'cream', p, wall=True)
    for j in range(14):
        y = low+(top-low)*j/14
        b.trim.box((left+right)/2, y, .572, right-left, .051, .039, 'ash', p, wall=True)
    for x in (left+.23, left+1.23, right-1.21, right-.23):
        b.trim.box(x, low, .618, .28, top-low, .26, 'soffit', p, wall=True)
    for lo, hi in [(low, base+17.8), (top-17.1, top-3.46)]:
        x1, x2 = left+.65, right-6.8
        panel(b.glass, p, x1, x2, lo, hi, .676, 28, -28,
              [(0,.15),(1,.15),(1,.65),(0,.65)])
        for j in range(11):
            b.trim.box(x1+(x2-x1)*j/10, lo, .73, .101, hi-lo, .21, 'nickel', p, wall=True)
        for j in range(4):
            b.trim.box((x1+x2)/2, lo+j*(hi-lo)/3-.12, .74, x2-x1, .32, .24, 'coal', p, wall=True)
    title(b, p, 21, top-2.96, 1.98, .87, -4.3)
    x = left+7.45
    b.trim.box(x, base+23.36, .74, 11.65, 20.65, .43, 'coal', p, wall=True)
    screen(b, lambda u,y,v=0: p(u+x,y,v+.38), 11.15, base+23.61, 20.15, artwork='ink')
    awning(b, w, 10.66, 2.53, 'steel')
    # Each facet of the chamfer needs its own return. Join the front
    # stone and the dark glazing along the same slant as the actual wall.
    for i, facet in walls(site):
        if i in (4,5,6):
            y = min(low,facet.ground+4.25)
            facet.face(b.stone,'cream',y,top,.606)
            facet.shelf(b.trim,'zinc',top-.42,.56,.68)
            if i == 4:
                panel(b.glass,facet.p,-1.69,1.66,y,top-3.02,.674,26,-26,
                      [(.1,0),(.24,0),(.24,1),(.1,1)])
                for j in range(1,14):
                    b.trim.box(0,y+(top-3.02-y)*j/14,.707,3.42,.16,.13,'zinc',facet.p,wall=True)
                for x in (-1.71,0,1.71):
                    b.trim.box(x,y,.69,.141,top-3.02-y,.18,'nickel',facet.p,wall=True)
    # Tall narrow stone fins beside the long flank, with recessed windows.
    for i, w in walls(site):
        if i not in (1,3):
            continue
        low = w.ground+4.33
        # Retain the existing sides above the cornice and at both corners.
        # The original straight runs are inset behind the new window reveals.
        panel(b.glass, w.p, -w.w/2+.61, w.w/2-.61, low, top-2.95, .371, 26, -26)
        for j in range(1, 14):
            y = low+(top-2.95-low)*j/14
            b.trim.box(0, y-.12, .414, w.w-1.05, .21, .14, 'zinc', w.p, wall=True)
        for j in range(8):
            x = (j/7-.5)*(w.w-1.22)
            b.stone.box(x, low, .398, .63, top-low, .58, 'pewter', w.p, wall=True)
        w.shelf(b.trim, 'zinc', top-.42, .56, .596)


def ez(b, site):
    top, base = site['top'], site['top']-site['h']
    for i, w in walls(site):
        low, p = w.ground+4.37, w.p
        if i in (0, 18, 19, 20, 1):
            w.face(b.stone, 'aluminium', low, top, .41)
            for row in range(1,16):
                y = low+(top-low)*row/16
                w.face(b.trim, 'nickel', y, y+.04, .427)
            w.shelf(b.trim, 'nickel', top-.21, .28, .47)
        if 2 <= i <= 10:
            # Slab noses and a standing seam follow each facet of the return.
            l, r = w.limits(.355)
            b.trim.box(l,low,.397,.086,top-low,.122,'nickel',p,wall=True,ends=False)
            for j in range(14):
                y, h = low+(top-low)*j/14, (top-low)/14
                u, v = 1-(i-1)/9, (j%6+.026)/6
                panel(b.glass,p,l,r,y,y+h,.355,28,-28,
                      [(u,v),(u+1/9,v),(u+1/9,v+.156),(u,v+.156)])
                w.shelf(b.trim,'aluminium',y,.19,.53,.335)
                w.face(b.trim,'coal',y+.22,y+.36,.37)
            w.shelf(b.trim,'aluminium',top-.23,.28,.53)
        if i != 1:
            continue
        title(b, p, 97, top-3.46, 1.58, .65)
        for j in range(14):
            y, h = low+(top-low)*j/14,(top-low)/14
            v = (j%6+.026)/6
            panel(b.glass,p,-6.57,-1.9,y,y+h,.49,28,-28,
                  [(.14,v),(.49,v),(.49,v+.156),(.14,v+.156)])
            b.trim.box(-4.21,y,.534,4.64,.124,.15,'steel',p,wall=True)
        for x in (-6.55,-4.24,-1.91):
            b.trim.box(x,low,.518,.095,top-low,.157,'nickel',p,wall=True)
        # The shallow, glass-fronted directory sits below the bow screen.
        # Four storeys of spandrels, steel uprights, translucent fins.
        # The current tenant names come from the street sign batch.
        end = base+20.76
        b.trim.box(1.51, low, .467, 5.48, end-low, .12, 'coal', p, wall=True)
        for j in range(4):
            y, h = low+j*(end-low)/4, (end-low)/4
            uv = [(.2, j/6), (.57, j/6), (.57, (j+1)/6), (.2, (j+1)/6)]
            panel(b.glass, p, -1.09, 4.12, y+.21, y+h-.32, .54, 28, -28, uv)
            b.trim.box(1.51, y+h-.32, .54, 5.46, .44, .15, 'steel', p, wall=True)
            b.trim.box(1.51, y+.06, .55, 5.46, .16, .21, 'aluminium', p, wall=True)
            for dy in (.32,.52,.72):
                b.trim.box(1.51, y+dy, .581, 5.24, .076, .084, 'nickel', p, wall=True)
        for x in (-1.15,.19,1.51,2.83,4.17):
            b.trim.box(x, low, .552, .115, end-low, .238, 'steel', p, wall=True)
        for j in range(12):
            x = 4.32+j*.192
            b.trim.box(x, low, .53, .092, top-low, .34, 'nickel', p, wall=True)
        screen(b, lambda u,y,v=0: p(u+1.05,y,v+.26), 10.8, base+20.78, 18.7, .838, 'jade')
        awning(b, w, 7.64, 1.96, 'aluminium')


def montessori(b, site):
    # Low pale stone surround, deep green inset and a concave joint at
    # each side. Steel posts and cross braces carry the convex roof sign.
    top, base = site['top'], site['top']-site['h']
    for i, w in walls(site):
        p = w.p
        low = w.ground+4.26
        w.face(b.stone, 'cream', low, top, .132)
        w.shelf(b.trim, 'ash', low-.08, .25, .36)
        w.shelf(b.stone, 'limestone', top-.55, .72, .34)
        main = i == 4
        span = w.w*.69 if main else w.w*.51
        if i in (0, 3):
            for j in range(6):
                y = base+6.7+3.72*j
                panel(b.glass, p, -1.6, .4, y, y+1.78, .19, 28, -28)
            continue
        panel(b.glass, p, -span/2, span/2, low, top-3.1, .244, 28, -28)
        for j in range(9):
            b.trim.box(span*(j/8-.5), low, .343, .095, top-3.1-low, .22,
                       'aluminium' if main else 'zinc', p, wall=True, ends=False)
        for j in range(7):
            y = low+(top-3.1-low)*j/6
            b.stone.box(0, y, .36, span+.11, .18, .54, 'limestone', p, wall=True)
            for side in (-1, 1):
                x = side*(span/2+.7)
                if main:
                    b.stone.box(x, y-.11, .41, 1.53, .25, .86, 'limestone', p, wall=True)
        if main:
            title(b, p, 28, top-2.63, 1.65, .52)
            awning(b, w, 8.3, 2.4)
            for side in (-1, 1):
                b.stone.box(side*(span/2+1.93), low, .36, 1.33, top-low-1, .62, 'cream', p, wall=True)
            for j in range(6):
                y = low+(top-3.1-low)*j/6+.31
                for side in (-1, 1):
                    a = side*(span/2+1.46)
                    beam(b.stone, p, a, y, a-side*.87, y+2.49, .64, .42, .29, 'limestone')
            for j in (-6, -3, 0, 3, 6):
                b.trim.box(j, top, -1.18, .19, 8.73, .19, 'zinc', p)
                beam(b.trim, lambda u,h,v: p(j+v,h,u), -3.65, top+.05, -.65, top+7.53,
                     0, .12, .13, 'zinc')
            for h in (.42, 4.7, 8.65):
                b.trim.box(0, top+h, -.49, 16.7, .21, 1.84, 'steel', p)
            screen(b, p, 17, top+.2, 9.6, 1.41)


def daegak(b, site):
    # The bank is a double-height stone base. Five individually recessed
    # upper openings on the long, diagonal frontage. The core faces south.
    top, sill = site['top'], site['top']-site['h']+10.88
    for i, w in walls(site):
        p = w.p
        low = w.ground+4.24
        w.face(b.stone, 'cream', low, sill, .19)
        w.shelf(b.stone, 'limestone', low, .22, .34)
        w.shelf(b.stone, 'soffit', sill-.17, .23, .37)
        if i == 0:
            w.face(b.stone, 'cream', sill, top, .196)
            for x in (-7.48, -4.08, 7.48):
                panel(b.glass, p, x-1.1, x+1.1, sill, top, .25, 29, -29,
                      [(.18,0),(.31,0),(.31,1),(.18,1)])
        else:
            # Open corners reflect a strip of the skyline instead of a
            # featureless dark return. Narrow black gasket below every sill.
            glass(b, w, 29, sill, top, band='aluminium', thick=.22)
            for j in range(16):
                y = sill+(top-sill)*j/16+.41
                w.face(b.trim, 'coal', y, y+.078, .208)
            w.fins(b.trim, 'steel', sill, top, max(3,round(w.w/1.64)), .048, .065)
            if i == 4:
                title(b, p, 29, sill-1.72, 1.22, .495)
                awning(b, w, 7, 1.59, 'soffit')
        n = max(2,round(w.w/5.1))
        for j in range(n):
            x = w.w*((j+.5)/n-.5)
            a = w.w/n*(.417 if j==n//2 else .32)
            y = sill-4.2
            panel(b.glass, p, x-a, x+a, y, y+2.05, .23, 'shop0', 'inside0')
            for side in (-1, 1):
                b.stone.box(x+side*a, y, .305, .18, 2.28, .31, 'soffit', p, wall=True)
            b.stone.box(x, y+2.05, .3, a*2+.18, .21, .35, 'limestone', p, wall=True)
            b.trim.box(x, y, .284, .093, 2.07, .12, 'steel', p, wall=True)
        w.shelf(b.trim, 'nickel', top-.25, .32, .29)


def west(b, site, lot):
    top = site['top']
    base = top-site['h']
    for i, w in walls(site):
        p = w.p
        low = w.ground+4.23
        w.shelf(b.trim, 'coal', low, .27, .3)
        w.shelf(b.trim, 'nickel', top-.36, .49, .32)
        if lot == 26:
            # Tongyeong. Deep charcoal ribs on the avenue, a solid return
            # alongside the neighbouring high-rise and a service stair.
            glass(b, w, lot, low+.27, top-.36, band='zinc', thick=.117)
            w.fins(b.trim, 'coal', low, top, 15, .59, .38, edges=True)
            if i == 3:
                title(b, p, 26, top-3.5, 2.05, .84)
                awning(b, w, 7.55, 2.25, 'steel')
            else:
                b.stone.box(0, low, .38, .26*w.w, top-low, .62, 'pewter', p, wall=True)
        elif lot == 27:
            # 343 Gangnam. Silver lattice and an offset podium. The coarser
            # lower module steps out just above the tall glazed retail base.
            glass(b, w, lot, low+.27, top-.36, band='aluminium', thick=.26, extent=.33)
            if i in (0, 3):
                podium = low+(top-low)*3/18
                w.fins(b.trim, 'aluminium', podium, top-.36, round(w.w/1.47), .174, .23, True)
                w.fins(b.trim, 'steel', low, podium, round(w.w/2.1), .094, .17, True)
                for j in (3, 8, 17):
                    y = low+(top-low)*j/18
                    w.shelf(b.trim, 'aluminium', y-.15, .42, .53, .25)
                if i == 3:
                    # Frame the recessed section along the left third.
                    x = -w.w*.194
                    b.trim.box(x, low+.2, .39, .29, base+46-low, .43, 'nickel', p)
                    b.trim.box(-w.w*.336, base+41.2, .42, w.w*.263, 5.02, .31, 'grille', p)
                    title(b, p, 27, top-4.25, 2.72, .69)
                    awning(b, w, 8.36, 2.03)
                else:
                    screen(b, lambda u,h,v=0: p(w.w/2-4.31+u,h,v),
                           8.45, base+22.2, 17.8, artwork='fold')
            else:
                w.fins(b.trim, 'nickel', low, top, round(w.w/2.21), .228, .16)
                x = -w.w*.23
                b.stone.box(x, low, .31, .36*w.w, top-low, .47, 'pewter', p, wall=True)
                for j in range(18):
                    b.trim.box(x, base+6+5.07*j, .562, 1.66, 2.34, .06, 'grille', p, wall=True)
        elif lot == 30:
            # Tall narrow dark window grid, paired projecting fins. The
            # south side follows the step in the existing ground footprint.
            if i in (1,2,3,4):
                w.face(b.trim, 'grille', low, top, .205)
            else:
                glass(b, w, lot, low+.27, top-.36, band='coal', thick=.124)
                w.fins(b.trim, 'coal', low, top, round(w.w/1.63), .112, .246)
                if i in (0, 8):
                    w.fins(b.trim, 'nickel', base+12.1, top, max(1,round(w.w/3.5)), .163, .42)
                    w.shelf(b.trim, 'steel', base+12, .36, .53, .194)
                    if i == 0:
                        title(b, p, 30, base+10.18, 1.52, .67)
                        awning(b, w, 5.6, 1.31, 'steel')
                elif i in (5, 7):
                    b.stone.box(-w.w*.13, low, .34, w.w*.57, top-low, .64, 'pewter', p, wall=True)
                    for x in (-.27, -.05, .082):
                        b.trim.box(x*w.w, low, .682, .28, top-low, .079, 'coal', p, wall=True)


def east(b, site, lot):
    top, base = site['top'], site['top']-site['h']
    parts = list(walls(site))
    # The two facades have different radii. Keep a single reflected skyline
    # as the glass turns each corner, without squeezing an office into a seam.
    span = range(1, 19) if lot == 109 else range(2, 6)
    length = sum(parts[i][1].w for i in span)
    distance = 0
    for i, w in parts:
        p = w.p
        low = w.ground+4.28
        arc = i in span
        if arc:
            a, z = 1-(distance+w.w)/length, 1-distance/length
            distance += w.w
        else:
            a, z = 0, min(1, w.w/19)
        w.shelf(b.trim, 'steel', low, .21, .31)
        w.shelf(b.trim, 'nickel', top-.27, .32, .29)
        if lot == 109:
            sill = base+7.25
            # Blue glass drum cantilevered over a row of concrete supports.
            if arc:
                key = str(int(i%3!=0))
                w.face(b.glass,'shop'+key,low+.2,sill,.14,'inside'+key,
                       a=(i%2)*.5,b=(i%2+1)*.5)
                w.shelf(b.trim, 'coal', sill-.39, .43, .445)
                if i == 10:
                    title(b, p, 109, sill+.68, .57, .44)
                if i in (2, 6, 9, 11, 13, 15, 17):
                    b.stone.box(0, low-.3, .27, .69, sill-low+.31, .61, 'ash', p)
                glass(b, w, lot, sill, top-.27, a, z, 'steel', .056, .242)
                b.trim.box(-w.w/2, sill, .211, .041, top-sill, .088, 'coal', p,
                           wall=True, ends=False)
            else:
                w.face(b.stone, 'pewter', low+.21, top-.27, .144)
                if w.w > 5:
                    span_w = w.w*.62
                    panel(b.glass, p, -span_w/2, span_w/2, sill, top-1.7, .211, 109, -109,
                          [(0,0), (z,0), (z,1), (0,1)])
                    for j in range(17):
                        y = sill+j*(top-sill-1.7)/17
                        b.trim.box(0, y, .221, span_w, .49, .13, 'ash', p, wall=True)
                    for j in range(1, 9):
                        b.trim.box(span_w*(j/9-.5), sill, .226, .1, top-sill-1.7, .19,
                                   'nickel', p, wall=True, ends=False)
        else:
            # Mijin Plaza. Thin polished bands follow the angled frontage.
            # A narrow opaque service core turns the corner on the east.
            if i in (4, 8):
                w.face(b.stone, 'pewter', low+.21, top-.27, .195)
                continue
            glass(b, w, lot, low+.21, top-.27, a, z, 'aluminium', .246, .291)
            w.fins(b.trim, 'steel', low, top, max(1, round(w.w/1.88)), .051, .089)
            if i in (2, 5):
                w.shelf(b.trim, 'aluminium', base+9.1, .35, .38, .19)
            if i == 2:
                title(b, p, 101, low+.43, 1.16, .46)
                awning(b, w, 8.1, 2.07)
            if i == 3:
                screen(b, lambda u,h,v=0: p(u+3.64,h,v), 17.6, base+39.2, 8.64, artwork='wave')
            if i == 7:
                b.stone.box(0, low, .36, .42*w.w, top-low, .49, 'pewter', p, wall=True)
                b.trim.box(0, low, .59, .071*w.w, top-low, .14, 'grille', p, wall=True)


def lobby_doors(b, w, count, step=0, offset=0):
    """Detail the lower opening. Keep the sign band and address clear."""
    y, p = w.ground+step, w.p
    width = min(2.43,(w.w-.58)/count)
    for i in range(count):
        u = offset+(i-(count-1)*.5)*width
        a, e = u-width/2, u+width/2
        # All the sliding doors share one lobby and a single vanishing point.
        left,right = i/count,(i+1)/count
        uv = [(left,0),(right,0),(right,1),(left,1)]
        panel(b.glass,p,a,e,y+.021,y+2.43,.104,'shop0','inside0',uv)
        b.trim.box((a+e)*.5,y+2.31,.152,width,.077,.12,'aluminium',p,wall=True)

        for x,key in [(a,'nickel'), (u,'steel')]:
            b.trim.box(x,y,.135,.084,2.47,.172,key,p,wall=True,ends=False)
        for side in (-1,1):
            b.trim.box(u+side*.146,y+.61,.252,.036,1.21,.042,'aluminium',p)
        b.trim.box(u,y+1.17,.154,width,.039,.054,'soffit',p,wall=True)
    b.trim.box(offset+count*width/2,y,.135,.084,2.47,.172,'nickel',p,wall=True)
    for dy,h in ((0,.062),(2.41,.12)):
        b.trim.box(offset,y+dy,.145,width*count+.122,h,.308,'steel',p,wall=True)


def office_grid(b,w,x0,x1,low,high,cols,rows,key,ratio,stone='limestone'):
    # A single interior spans the windows, behind real deep stone reveals.
    p = w.p
    # Match every window to a single office floor even when the
    # tower and the source sheet have different storey counts.
    repeat = GLASS[key][2]
    bays = GLASS[key][3]
    u = min(1,2*cols/bays)
    for j in range(rows):
        v = (j%repeat+.07)/repeat
        uv = [(0,v),(u,v),(u,v+.88/repeat),(0,v+.88/repeat)]
        panel(b.glass,p,x0,x1,low+(high-low)*j/rows,low+(high-low)*(j+1)/rows,.21,key,-key,uv)
    dx,dy = (x1-x0)/cols,(high-low)/rows
    for j in range(rows+1):
        b.stone.box((x0+x1)/2,low+dy*(j-ratio*.5),.283,
                    x1-x0+.18,dy*ratio,.279,stone,p,wall=True)
        if j<rows:
            b.trim.box((x0+x1)/2,low+dy*(j+.5*ratio),.37,x1-x0,.048,.117,'zinc',p,wall=True)
    for i in range(cols+1):
        b.stone.box(x0+dx*i,low,.275,dx*.256,high-low,.24,stone,p,wall=True,ends=False)


def clock_tower(b, site):
    top, grade = site['top'], site['top']-site['h']
    for i,w in walls(site):
        low, p = w.ground+4.24, w.p
        w.face(b.stone,'cream',low,top,.157)
        w.shelf(b.trim,'nickel',top-.16,.208,.345)
        if i == 12:
            # Five square lights per storey under the gable. The first
            # shop remains in the ground floor of the base map.
            floor = grade+5.88
            office_grid(b,w,-4.93,4.93,floor,top-1.09,5,9,26,.45,'cream')
            for side in (-1,1):
                b.stone.box(side*6.03,low,.261,2.26,top-low,.207,'cream',p,wall=True)
                b.trim.box(side*4.24,low-.2,.332,.34,1.33,.32,'red',p)
            b.trim.box(0,low+.25,.32,8.73,.92,.32,'red',p,wall=True)
            # Coped gable, with matching sloped eaves and a metal dial rim.
            b.stone.box(0,top-.17,-.57,8.67,.52,1.92,'limestone',p)
            for z,side in ((.397,1),(-1.53,-1)):
                b.stone.panel([p(-4.35,top+.34,z),p(4.35,top+.34,z),p(0,top+3.65,z)],
                              tuple(side*r for r in direction(p)),'limestone')
            for side in (-1,1):
                beam(b.trim,p,side*4.46,top+.32,0,top+3.76,-.57,.21,2.13,'zinc')
            face = Layer('Station dial',.51,.09,.86)
            b.extra.append(face)
            # Keep the area outside the bezel stone even when backlit.
            def radial(a):
                return .5+1.53/3.3*cos(a), .5+1.53/3.3*sin(a)
            for j in range(36):
                a,e = j*pi/18,(j+1)*pi/18
                uv = [(.5,.5), radial(a), radial(e)]
                face.panel([p((u-.5)*3.3,top+.99+(v-.5)*3.3,.515) for u,v in uv],
                           direction(p),'dial',uv)
                beam(b.trim,p,1.53*cos(a),top+.99+1.53*sin(a),
                     1.53*cos(e),top+.99+1.53*sin(e),.532,.088,.172,'steel')
            # A shallow flat advertising board on a recessed metal truss.
            back = lambda u,y,z=0: p(u,y,z-4.44)
            for x in (-7,-3.5,0,3.5,7):
                b.trim.box(x,top-.02,-4.76,.176,6.48,.21,'steel',p)
                beam(b.trim,lambda u,y,z: p(x+z,y,u),-6.12,top,-4.76,top+5.54,0,.111,.125,'steel')
            b.trim.box(0,top+.78,-4.21,16.52,5.86,.71,'grille',p)
            screen(b,back,16.32,top+.94,5.54,artwork='wave')
        elif 13 <= i <= 23 or 4 <= i < 12:
            # The returns of the stepped plan form vertical fins.
            if i%2 == 0 or i == 23:
                w.face(b.glass,26,grade+6.78,top-1.05,.218,-26,a=.31,b=.391)
                w.fins(b.trim,'nickel',grade+6.78,top,1,.151,.224,True)
            if i == 23:
                title(b,p,96,grade+4.33,.86,.61)
                awning(b,w,5.42,1.71)
                lobby_doors(b,w,2)
        elif w.w>7:
            office_grid(b,w,-w.w*.38,w.w*.38,grade+6.77,top-.92,9,9,26,.54)


def inchun(b, site):
    # Terracotta-coloured service pier beside the thin horizontal sunshades.
    top, base = site['top'], site['top']-site['h']
    for i,w in walls(site):
        p, low = w.p, w.ground+4.23
        w.shelf(b.trim,'aluminium',top-.25,.34,.335)
        w.shelf(b.trim,'steel',low,.22,.29)
        if i in (5,7,4,0):
            w.face(b.glass,101,low+.22,top-.25,.19,-101)
            if i == 5:
                w.fins(b.trim,'zinc',low,top,7,.111,.208)
                for j in range(1,81):
                    y = low+(top-low)*j/81
                    w.shelf(b.trim,'aluminium',y,.055,.51,.17)
                b.stone.box(w.w/2-1.41,low,.422,2.93,top-low+.86,.753,'terracotta',p)
                b.stone.box(-w.w/2+.197,low,.401,.552,top-low+.87,.711,'terracotta',p)
                title(b,p,98,base+4.55,.79,.68,-1.11)
                awning(b,w,7.86,1.8)
                lobby_doors(b,w,2)
            else:
                w.fins(b.trim,'zinc',low,top,max(1,round(w.w/1.41)),.072,.112)
                for j in range(1,14):
                    w.shelf(b.trim,'steel',low+(top-low)*j/14,.183,.366,.18)
        else:
            w.face(b.stone,'terracotta' if i==6 else 'pewter',low+.22,top-.25,.209)


def bears(b,site):
    top, base = site['top'],site['top']-site['h']
    for i,w in walls(site):
        low, sill = w.ground+4.24,base+14.09
        p = w.p
        w.face(b.stone,'cream',low,top,.157)
        w.shelf(b.trim,'limestone',top-.32,.47,.43)
        w.shelf(b.trim,'zinc',sill-.32,.52,.743)
        if i in (1,3):
            office_grid(b,w,-w.w*.46,w.w*.321,sill+.88,top-3.16,6,18,101,.47)
            office_grid(b,w,-w.w*.46,w.w*.44,low+1.43,sill-1.42,7,2,101,.36)
            b.stone.box(w.w*.412,low,.232,w.w*.16,top-low,.475,'cream',p,wall=True)
            for j in range(6):
                b.trim.box(w.w*(-.46+.781*(j+.5)/6),sill+.56,.248,.053,
                           top-3.25-sill,.07,'nickel',p,wall=True,ends=False)
            if i == 3:
                title(b,p,32,top-2.26,1.61,.665)
                awning(b,w,8.74,2.06,'soffit')
                lobby_doors(b,w,3)
        else:
            office_grid(b,w,-w.w*.43,w.w*.43,sill+.88,top-3.16,6,18,101,.48)
            w.face(b.trim,'grille',base+7.2,base+11.3,.19)


def teheran(b,site,lot):
    """Two southern elevations and their returns up the slope of Teheran-ro."""
    a_tower = lot==99
    top = site['top']
    cap = top-(1.59 if a_tower else 2.89)
    glass_key = 101 if a_tower else 109
    for i,w in walls(site):
        p, y = w.p,w.ground+4.27
        street = i==(3 if a_tower else 0)
        veined = 'nickel' if a_tower else 'rose'
        w.face(b.stone,veined,y,top,.114)
        w.shelf(b.trim,'steel',y-.07,.208,.42)
        w.shelf(b.trim,'aluminium',top-.197,.247,.368)
        if w.w < 3.25:
            continue
        if a_tower and i in (5,7):
            w.face(b.trim,'grille',cap-4,cap,.216)
            b.trim.box(0,y,.198,.231,cap-y,.21,'nickel',p,wall=True)
            continue
        # High ribbon glass on A Tower wraps around the corner. The mirror
        # between the two stone pilasters on Medi Tower is set much deeper.
        width = w.w*(.968 if a_tower else .669 if street else .565)
        edge = (w.w-width)*.5
        cols = max(3,round(width/1.41))
        rows = 14
        pitch = (cap-y)/rows
        l,r = -width*.5,width*.5
        for j in range(rows):
            v = (j+1)/GLASS[glass_key][2]
            u = min(1,cols/GLASS[glass_key][3])
            y0 = y+pitch*j
            panel(b.glass,p,l,r,y0,y0+pitch,.208,glass_key,-glass_key,
                  [(0,v),(u,v),(u,v+1/GLASS[glass_key][2]),(0,v+1/GLASS[glass_key][2])])
            b.trim.box(0,y0,.277,width,.153 if a_tower else .087,.193,
                       'steel' if a_tower else 'nickel',p,wall=True)
            if street or a_tower:
                b.trim.box(0,y0+.57,.229,width,.05,.074,'steel',p,wall=True)
        for j in range(cols+1):
            b.trim.box(l+width*j/cols,y,.224,.076,cap-y,.135,'steel',p,wall=True,ends=False)
        for side in (-1,1):
            u = (width+edge)*.5*side
            b.stone.box(u,y,.247,edge+.092,top-.13-y,.295,veined,p,wall=True)
            if a_tower:
                b.trim.box(u,y,.407,.193,top-y,.162,'aluminium',p,wall=True)
            elif street:
                for n in range(1,4):
                    b.trim.box(u+edge*(n/4-.5),y,.402,.038,cap-y,.038,'soffit',p,wall=True)
                b.trim.box(u,cap-3.83,.461,edge-.51,3.54,.198,'grille',p,wall=True)
                for j in range(8):
                    b.trim.box(u,cap-3.68+j*.426,.554,edge-.373,.129,.136,'aluminium',p,wall=True)
        w.shelf(b.trim,'nickel',cap-.11,.194,.447)
        if street:
            if not a_tower:
                w.shelf(b.stone,'rose',cap+.06,top-.256-cap,.433)
                for j in range(1,4):
                    w.face(b.trim,'ash',cap+j*.68,cap+j*.68+.032,.457)
            for u in (-.435,.435):
                b.trim.box(u*width,y,.416,.45,pitch*2,.416,'aluminium',p,wall=True)
            # Continue the two piers to the pavement, keeping the real
            # sign strip clear from the transom to the canopy.
            for side in (-1,1):
                left,right = sorted((side*(3 if a_tower else 4.12),side*(w.w*.5-.43)))
                room_front(b,p,left,right,w.ground+.19,w.ground+2.48,.073,1,side<0)
                for u in (left,right,(left+right)/2):
                    b.trim.box(u,w.ground+.094,.114,.102,2.461,.155,'nickel',p,wall=True)
                b.trim.box((left+right)/2,w.ground,.119,right-left,.213,.24,'zinc',p,wall=True)
                b.stone.box(side*(w.w/2-.211),w.ground,.161,.42,2.562,.35,veined,p,wall=True)
            b.trim.box(0,w.ground+2.485,.131,w.w,.16,.317,'steel',p,wall=True)
            awning(b,w,8.13 if a_tower else 10.8,2.55)
            lobby_doors(b,w,2 if a_tower else 3)
            title(b,p,lot,cap+(.134 if a_tower else .518),1.06 if a_tower else 1.42,.597)


if __name__ == '__main__':
    lots = json.loads(subprocess.check_output(['node', 'scripts/fit-gangnam-crossing.mjs', '--plan']))
    station = Building('gangnam-crossing', light=1.08)
    fan_tile(station.tex)
    station.extra.append(Layer('Station screens', .51, .04, 1.31))
    for k, lot in enumerate(GLASS):
        windows(station.tex, k, lot)
    details(station.tex)
    posters(station.tex)
    lettering(station.tex)
    fit_rooms(station.tex)
    for lot in (26, 27, 30):
        west(station, lots[str(lot)], lot)
    ara(station, lots['21'])
    ez(station, lots['97'])
    montessori(station, lots['28'])
    daegak(station, lots['29'])
    for lot in (101, 109):
        east(station, lots[str(lot)], lot)
    clock_tower(station, lots['96'])
    inchun(station, lots['98'])
    bears(station, lots['32'])
    for lot in (21,26,27,28,29,30,97,101):
        front, count = {21:(0,3),26:(3,2),27:(3,3),28:(4,2),29:(4,2),30:(0,2),97:(1,2),101:(2,3)}[lot]
        lobby_doors(station,dict(walls(lots[str(lot)]))[front],count)
    for lot in (99,100):
        teheran(station,lots[str(lot)],lot)
    for index in NAMES:
        info = lots[str(index)]
        plant_room(station,info,index)
        station.hosts.append((NAMES[index], info['ring'], min(info['street'])-1.2, info['top']))
    station.export()
