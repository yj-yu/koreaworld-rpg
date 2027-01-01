"""Samseong Station, COEX Artium. See station_artium.md for sources and rebuild.

The existing street polygon remains the solid. Its local axes are east along
the south face and south along Yeongdong-daero. The steps share the mall terrain.
"""
import math
from math import cos, exp, pi, sin
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import FONT, Layer, SIZE, UV, frame
from station_access import Ground, SITE, rect

# c_14_12, building 46. The fixture checks this fit against the actual chunk.
# XZ origin (7347,6286), yaw .382 rad. Floor zero is the existing wall base.
OUTLINE = [
    (-32.145, .342), (-32.101, -28.738), (17.034, -28.720), (16.981, -30.466),
    (35.290, -30.438), (35.270, -29.046), (38, -29.135), (38.104, .651),
    (35.151, .758), (35.144, 18.213), (36.128, 18.178), (36.119, 24.101),
    (35.135, 24.137), (35.144, 30.284), (12.935, 30.306), (12.920, 3.251),
    (.719, 3.306), (.835, .335),
]
UP = (0, 1, 0)
metal = Layer('Artium brushed aluminium', .46, .31)
glass = Layer('Artium foyer glass', .24, .04, 1.16)
media = Layer('Artium LED wrap', .48, .025, 1.42)


def rgb(col, f=1):
    return tuple(max(0, min(255, round(k*f))) for k in col)


def mix(a, b, t):
    return tuple(round(x+(y-x)*t) for x, y in zip(a, b))


def plume(d, x, y, scale):
    """Draw a flying egret in three-quarter view, with the neck folded back."""
    def xy(p):
        return (x+p[0]*scale, y+p[1]*scale)

    def curve(coords):
        a, b, c, e = coords
        return [xy([(1-t)**3*aa+3*t*(1-t)**2*bb+3*t*t*(1-t)*cc+t**3*ee
                    for aa, bb, cc, ee in zip(a, b, c, e)]) for t in (i/24 for i in range(25))]

    def path(p, colour, w=0):
        if w:
            d.line(p, colour, max(1, round(scale*w)), joint='curve')
        else:
            d.polygon(p, colour)

    glow, porcelain, steel, shadow = '#fff9df', '#d8f3fc', '#a5d8e9', '#67a1c5'
    # Far wing and the two trailing legs.
    path(curve([(0, 1), (-25, -26), (-35, -24), (-90, -26)])+
         curve([(-90, -26), (-65, -15), (-52, 4), (-18, 5)]), steel)
    for i in range(8):
        path(curve([(-20, -6), (-51, -8), (-58, -16+i*2), (-93+i*5, -26+i*4)]), porcelain, 2)
    for shift in (0, 3):
        path([xy(p) for p in [(-24, 6), (-68, 13+shift), (-101, 14+shift)]], '#263b5b', 1.7)
    path(curve([(-62, 9), (-30, -7), (2, -15), (26, 5)])+
         curve([(26, 5), (4, 24), (-21, 6), (-62, 9)]), porcelain)
    path(curve([(-66, 7), (-36, 0), (-14, -14), (4, -6)])+
         curve([(4, -6), (-3, 8), (-41, 10), (-66, 7)]), glow)
    path(curve([(13, 8), (24, -2), (8, -17), (33, -17)]), glow, 8)
    path(curve([(14, 8), (26, 7), (22, -17), (35, -13)]), steel, 2.5)
    path([xy((36, -21)), xy((69, -18)), xy((37, -16))], '#fcb448')
    for cx, cy, r, col in [(34, -18, 5.5, glow), (36, -19, 1.4, '#16324f')]:
        d.ellipse([xy((cx-r, cy-r)), xy((cx+r, cy+r))], col)
    # Near wing folds over the body. Primary feathers fan out at the tip.
    path(curve([(6, 3), (-34, 20), (-52, 49), (-77, 87)])+
         curve([(-77, 87), (-43, 56), (-3, 68), (6, 3)]), shadow)
    for i in range(13):
        tip = (-81+i*5.4, 84-i*2.35-9*sin(.62*i))
        path(curve([(-5, 9), (-35+i, 31), (-58+i*4, 56), tip])+
             curve([tip, (-52+i*4, 54), (-20+i, 37), (5, 1)]),
             mix((247, 252, 242), (150, 210, 232), i/12))
    path(curve([(7, 0), (-11, 18), (-45, 12), (-59, 50)])+
         curve([(-59, 50), (-43, 37), (4, 54), (7, 0)]), glow)
    for i in range(5):
        path(curve([(-7, 16+i*3), (-26, 32+i), (-42, 24+i*3), (-56, 48+i)]), steel, .7)


def panorama():
    """Original digital mural. One uninterrupted image across the two streets."""
    scale, w, h = 3, 1008, 268
    rng = random.Random(1503)

    def dot(x, y, r, colour):
        d.ellipse(((x-r)*scale, (y-r)*scale, (x+r)*scale, (y+r)*scale), colour)

    def path(pts, colour, width=0):
        p = [(x*scale, y*scale) for x, y in pts]
        if width:
            d.line(p, colour, max(1, round(width*scale)))
        else:
            d.polygon(p, colour)

    small = Image.new('RGB', (w, h))
    pix = small.load()
    for j in range(h):
        # A peach halo gives way to an indigo evening along the long frontage.
        f = min(1, j/165)
        blue = mix((7, 33, 104), (69, 203, 225), f**1.4)
        orange = mix((39, 71, 149), (255, 188, 118), min(1, f*1.2))
        for i in range(w):
            k = exp(-((i-140)/178)**2)
            halo = .73*exp(-((i-145)**2+(j-119)**2)/6800)
            pix[i, j] = mix(mix(blue, orange, k), (255, 221, 161), halo)
    im = small.resize((w*scale, h*scale), Image.Resampling.BILINEAR)
    d = ImageDraw.Draw(im)
    for _ in range(174):
        x, y = rng.random()*w, rng.random()*134
        dot(x, y, rng.choice((.32, .57, 1.07)), rng.choice(('#fcd88f', '#9bd2ef', '#fdfcf4')))
    for k, col in enumerate(('#ffba68', '#ffcd80', '#fff2d1')):
        dot(144, 124, 64-k*2, col)
    # The six ink-wash mountain ridges share a narrow valley under the sun.
    for i, color in enumerate(('#99cfcc', '#67bdc6', '#47a6b9', '#287e9e', '#225a8b', '#132f6c')):
        pts = []
        for x in range(-1, w+3, 2):
            b = 94+19*i+68*exp(-((x-142)/96)**2)
            y = b+23*sin(x*.016+i*1.19)+9*cos(x*.046+i*1.7)+3*sin(x*.143+i)
            pts.append((x, min(190, y)))
        path(pts+[(w, h), (0, h)], color)
        path(pts, mix((225, 243, 219), (255, 209, 143), i/5), .62)
    for j in range(184, h):
        k = (j-184)/84
        path([(0, j), (w, j)], mix((35, 135, 178), (11, 32, 93), k**.62), 1.3)
    for _ in range(830):
        x, y = rng.uniform(-10, 1010), rng.uniform(184, 268)
        width = rng.uniform(.8, 15)
        colour = rng.choice(('#319cb9', '#74e3df', '#48708f'))
        if abs(x-144) < 55-(y-184)*.5:
            width *= 1.3
            colour = rng.choice(('#ffd8ad', '#ecaf8d', '#fff1c3'))
        path([(x-width, y), (x+width, y)], colour, rng.uniform(.3, 1.4))
    # Gold lines in the foreground run unbroken around the curved face.
    for p, side, phase in [(451, -1, .6), (435, -1, -.57), (635, 1, 1.27), (634, 1, 1.7)]:
        for i in range(15):
            pts = []
            for j in range(202):
                t = j/201
                x = p+side*t*460
                y = 274-(112-19*phase+22*sin(13*t+phase+.041*i))*t**.62+1.4*i
                pts.append((x, y))
            path(pts+[(x, 270), (p, 270)], mix((38, 125, 158), (10, 35, 76), i/14))
            path(pts, '#ffc781' if i%7 == 0 else '#54cecd', 1.13 if i%7 == 0 else .4)
    plume(d, 548*scale, 86*scale, scale*1.02)
    plume(d, 758*scale, 54*scale, scale*.48)
    plume(d, 860*scale, 35*scale, scale*.235)
    return im.resize((w, h), Image.Resampling.LANCZOS)


def rooms(night):
    """Recessed ticket windows, mezzanine, ceiling coffers, deep vestibule."""
    w, h = 312, 120
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    bronze = (245, 167, 93) if night else (165, 149, 122)
    aisle = (143, 81, 49) if night else (54, 74, 81)
    white = (255, 230, 184) if night else (206, 211, 197)
    post = (8, 11, 17) if night else (21, 32, 43)
    for y in range(h):
        illum = .4+.64*exp(-((y-76)/22)**2)+.8*exp(-((y-8)/23)**2)
        d.line((0, y, w, y), rgb(aisle, illum))
    for a in range(-233, 577, 37):
        d.line((a, 0, (a+310)/3, 45), post, 2)
    for y in (10, 21, 29, 35):
        d.line((0, y, w, y), rgb(white, .26))
        xx = 13+y
        while xx < w:
            d.line((xx, y-2, xx+17-y//3, y-2), white, 2)
            xx += 58-y
    # Upper seating and a balustrade.
    d.rectangle((0, 41, 311, 50), post)
    for a in range(3, w, 14):
        d.line((a, 31, a, 41), post, 2)
    d.line((0, 31, w, 31), post, 2)
    d.line((0, 42, w, 42), rgb(bronze, .53))
    d.line((0, 49, w, 49), white, 2)
    for x in (10, 80, 169, 237):
        d.rectangle((x, 52, x+33, 101), rgb(post, 1.45))
        d.rectangle((x+4, 55, x+29, 97), rgb(bronze, .57))
        for u in range(5, 29, 6):
            d.line((x+u, 60, x+u, 97), rgb(post, 1.3))
        d.rectangle((x+6, 57, x+28, 59), white)
    d.rectangle((31, 84, 135, 104), rgb(post, 1.25))
    d.line((31, 85, 135, 85), bronze)
    for x in (54, 85, 117):
        d.rectangle((x-6, 78, x+7, 83), post)
        d.line((x-5, 79, x+6, 79), '#467999')
    for x in (4, 112, 226, 299):
        d.rectangle((x, 0, x+9, 107), rgb(post, 1.11))
        d.line((x, 0, x, 106), rgb(white, .41))
        d.line((x+8, 0, x+8, 106), rgb(white, .19))
    for y in range(106, 120):
        d.line((0, y, w, y), rgb(aisle, .65-(y-106)*.03))
        for x in (24, 98, 183, 250):
            d.line((x+106-y, y, x+6, y), rgb(white, .39-(y-106)*.02))
    return im


def window(night):
    """Narrow service windows reflecting the neighbouring curtain walls."""
    im = Image.new('RGB', (176, 120))
    d = ImageDraw.Draw(im)
    rng = random.Random(617)
    for k in range(12):
        x = k*15
        for j in range(7):
            y = j*18
            if night:
                colour = (65, 58, 54) if rng.random() < .13 else (10, 16, 27)
            else:
                colour = mix((93, 121, 140), (29, 53, 72), min(.96, j/7+k*.022))
            d.rectangle((x, y, x+14, y+17), rgb(colour, rng.uniform(.85, 1.12)))
            d.rectangle((x, y+11, x+13, y+16), rgb(colour, .69))
            d.line((x+2, y, x+2, y+17), rgb(colour, 1.15))
    return im


def steps_atlas(tile):
    # A jointed nosing, a darker seat and a narrow band of planting.
    # Their shared reflection strip is strongest facing the retail lights.
    rng = random.Random(399)
    for kind, x, w in [('step',200,286), ('bench',496,198), ('plants',704,162), ('spill',876,136)]:
        p = Image.new('RGB', (w,32))
        for i in range(w):
            for j in range(32):
                u, v = i/w, j/32
                if kind == 'spill':
                    g = .55+.45*cos((u-.22)*pi*4)**2
                    col = rgb((66,85,117),g*(.45+.55*v))
                elif kind == 'plants':
                    col = rng.choice([(53,77,41),(42,69,36),(93,124,61),
                                      (31,52,29),(115,137,74),(71,96,48)])
                    col = rgb(col,.58+.76*sin(v*pi)+.23*cos(29*u+.88*j))
                    if rng.random() < .042:
                        col = rng.choice([(192,134,163),(174,115,57),(212,191,139)])
                elif kind == 'bench':
                    c = 47 if 8<j<23 else 78
                    if j in (8,23):
                        c = 104
                    if i%39==0 or j in (1,29):
                        c = 28
                    col = rgb((c,c+5,c+8),rng.uniform(.94,1.06))
                else:
                    c = 170+3*(i//26%3)
                    if i%26==0 or j in (4,5,8,10,29):
                        c = 114
                    if j in (0,31):
                        c = 209
                    col = rgb((c,c-1,c-5),rng.uniform(.94,1.06))
                p.putpixel((i,j),col)
        tile(kind,p,x,474)


def promenade():
    # From the sunken plaza, four shallow courses lead up to a stone
    # seat. Mirror the courses behind the planted strip to keep the
    # opposite approach open in the game's compressed forecourt.
    terrain = Ground(7347,26.76-.71072,6286,.382)
    course = SITE['stairs']
    cuts, rises = course['cuts'], course['rises']
    heights = [.043]+rises+[.043]
    rng = random.Random(422)
    for v0,v1 in course['runs']:
        for i, high in enumerate(rises):
            left, right = cuts[i:i+2]
            lo, hi = heights[i], heights[i+2]
            seat = high == max(rises)

            def uv(u,v):
                x = (u-left)/(right-left)
                return (v-v0)/(v1-v0), 1-x if i<4 else x

            key = 'bench' if seat else 'step'
            terrain.surface(glass, rect(left,right,v0,v1),high,key,uv,'spill')
            for a,b in [((left,v0),(right,v0)),((right,v1),(left,v1))]:
                terrain.edge(metal,a,b,.037,high,'lip')
            trim = 'graphite' if seat else 'tin'
            if high > lo:
                terrain.edge(metal,(left,v1),(left,v0),lo-.004,high,trim)
            if high > hi:
                terrain.edge(metal,(right,v0),(right,v1),hi-.004,high,trim)
            if not seat:
                continue

            # Alternate polished seating with two recessed beds. The
            # foliage is decorative and emerges directly from the top
            # course. No vertical billboard or transparency is needed.
            u = (left+right)/2
            for k in range(2):
                a = v0+.49+k*(v1-v0)*.5
                b = v0-.49+(k+1)*(v1-v0)*.5
                points = rect(u-.35,u+.35,a,b)
                terrain.surface(metal,points,high+.055,'plants',
                                lambda x,z: ((z-a)/(b-a),.5+(x-u)/.7))
                for n,p in enumerate(points):
                    terrain.edge(metal,points[n-1],p,high-.003,high+.055,'graphite')
                # A continuously planted strip with rounded ends. Its
                # six uneven ribs share a leaf pattern across each bend.
                prev = None
                for j in range(7):
                    v = a+.08+(b-a-.16)*j/6
                    width = rng.uniform(.29,.34) if j not in (0,6) else .24
                    h = rng.uniform(.23,.31) if j not in (0,6) else .178
                    x = u+rng.uniform(-.032,.032)
                    points = []
                    for n,(dx,dy) in enumerate([(-1,.1),(-.94,.64),(-.42,.96),
                                                (.31,1),(.88,.79),(1,.1)]):
                        z = v+rng.uniform(-.065,.065)
                        lift = high+dy*h*rng.uniform(.87,1.16)
                        points.append(terrain.point(x+dx*width,z,lift))
                    if j in (0,6):
                        # A shallow rounded end closes the two exposed tips.
                        metal.panel(points,(0,0,1 if j else -1),'plants',
                                    [(i/5,t) for i,t in enumerate((0,.53,.78,.85,.71,0))])
                    if prev:
                        for n in range(5):
                            pts = [prev[n],points[n],points[n+1],prev[n+1]]
                            shade = [(i/6,t/5) for i,t in [(j-1,n),(j,n),(j,n+1),(j-1,n+1)]]
                            metal.panel(pts,(n-2,1,0),'plants',shade)
                    prev = points


def atlas():
    """Only one 1024 x 512 source, including both UV channels."""
    sheet = Image.new('RGB', (SIZE, SIZE//2), (22, 28, 36))

    def tile(key, im, x, y):
        w, h = im.size
        # Replicate the border four pixels into the gutters.
        sheet.paste(im, (x, y))
        for a in (0, w-1):
            sheet.paste(im.crop((a, 0, a+1, h)).resize((4, h)), (x-4 if not a else x+w, y))
        for b in (0, h-1):
            strip = sheet.crop((x-4, y+b, x+w+4, y+b+1)).resize((w+8, 4))
            sheet.paste(strip, (x-4, y-4 if not b else y+h))
        UV[key] = (x+.5, (y+.5)*2, w-1, (h-1)*2)

    tile('river', panorama(), 8, 8)
    for night in (0, 1):
        tile('lobbyLit' if night else 'lobby', rooms(night), 8+320*night, 288)
        tile('blueLit' if night else 'blue', window(night), 648+184*night, 288)
    name = Image.new('RGB', (300, 48), '#0c1016')
    d = ImageDraw.Draw(name)
    # Fixed venue only. Omit the sponsor, logotypes and campaign copy.
    d.text((150, 20), 'coex  artium', font=ImageFont.truetype(FONT, 43), anchor='mm', fill='#e9e5cf')
    tile('name', name, 8, 416)
    panel = Image.new('RGB', (184, 48), '#77818a')
    d = ImageDraw.Draw(panel)
    for x in range(0, 184, 23):
        d.rectangle((x, 0, x+22, 47), rgb((145, 154, 166), 1+.05*sin(x*.4)))
        d.line((x, 0, x, 47), '#606f7c')
    for y in range(0, 48, 12):
        d.line((0, y, 183, y), '#6e7c87')
    tile('zinc', panel, 320, 416)
    for i, key in enumerate(('baffle', 'baffleLit')):
        panel = Image.new('RGB', (180, 48))
        for x in range(180):
            for y in range(48):
                k = exp(-((x-89)/40)**2-((y-24)/18)**2)
                panel.putpixel((x, y), rgb((231, 171, 113) if i else (107, 115, 117),
                                           (.07+.63*k if i else .41+.42*k)))
        d = ImageDraw.Draw(panel)
        d.rounded_rectangle((82, 22, 97, 25), 1, '#ffebbe' if i else '#bbb395')
        tile(key, panel, 512+188*i, 416)
    # A small, abstract programme panel under the south overhang.
    poster = Image.new('RGB', (372, 144), '#101629')
    d = ImageDraw.Draw(poster)
    for x in range(372):
        t = x/372
        d.line((x, 0, x, 143), rgb((156, 62, 45), (.66+.29*sin(x*.24))*abs(2*t-1)**1.28))
    for i in range(11):
        d.ellipse((88+i*4, -71+i*2, 305-i*6, 196-i*3),
                  outline=mix((162, 74, 34), (245, 205, 139), i/10), width=2)
    d.ellipse((154, 33, 216, 94), '#ffe0a3')
    d.ellipse((166, 29, 218, 81), '#353561')
    tile('poster', poster.resize((124, 48), Image.Resampling.LANCZOS), 888, 416)
    colours = {
        'black': '#0f151c', 'ink': '#19232e', 'graphite': '#26323d', 'louvre': '#33404a',
        'silver': '#83939d', 'bright': '#b6c3c9', 'lip': '#536371', 'tin': '#65747f',
        'brass': '#b39871', 'stone': '#74818b', 'lamp': '#ffc781', 'warm': '#ffddb3',
        'cool': '#b9dce5', 'off': '#090e14', 'faint': '#554638', 'bluestone': '#415760',
    }
    for i, (key, colour) in enumerate(colours.items()):
        x = 8+12*i
        sheet.paste(colour, (x, 472, x+11, 508))
        UV[key] = (x+5, 980, 0, 0)
    steps_atlas(tile)
    return sheet


def facade(index):
    """Three-compatible frame, left to right to a viewer outside the building."""
    x, z = OUTLINE[(index+1) % len(OUTLINE)]
    u, v = OUTLINE[index]
    return frame(x, z, math.atan2(z-v, u-x)), math.hypot(u-x, v-z)


def face(layer, p, left, right, y0, y1, offset, key, lit=None):
    normal = Vector(p(0, 0, 1))-Vector(p(0, 0, 0))
    layer.panel([p(left, y0, offset), p(right, y0, offset),
                 p(right, y1, offset), p(left, y1, offset)], normal, key, lit=lit)


def south_returns(left, right, normal):
    # The sealed LED box replaces the hidden centre of this wall.
    # At grazing angles that panel alone can win depth on 4x MSAA.
    base, cut, top = (Vector((0, y, 0)) for y in (10.62, 34.72, 40.92))
    lip = Vector((0, 0, .62))
    l, r = left.lerp(right, .032)+lip, right.lerp(left, .032)+lip
    metal.panel([left+base, l+base, l+cut, left+cut], normal, 'lip')
    metal.panel([r+base, right+base, right+cut, r+cut], normal, 'lip')
    # A single raked band under the silver cap, closed at both ends.
    metal.panel([left+cut, left+cut+lip, left+top], (-1, 0, 0), 'lip')
    metal.panel([right+cut, right+cut+lip, right+top], (1, 0, 0), 'lip')
    metal.panel([left+cut+lip, right+cut+lip, right+top, left+top], normal, 'graphite')
    for y in (36, 37.61, 39.88):
        band = Vector((0, y, .028+.1*(40.92-y)))
        edge = band+Vector((0, .087, -.0087))
        metal.panel([left+band, right+band, right+edge, left+edge], normal, 'ink')


def shell():
    # Mitre the small returns at the original corners. The storey behind the
    # LED must remain closed even when seen from above or right underneath.
    normals = []
    for j in range(len(OUTLINE)):
        p, _ = facade(j)
        normals.append(Vector(p(0, 0, 1))-Vector(p(0, 0, 0)))
    points = []
    for j, (x, z) in enumerate(OUTLINE):
        a, b = normals[j-1], normals[j]
        points.append(Vector((x, 0, z))+(a+b)*(.069/(1+a.dot(b))))
    for j, a in enumerate(points):
        b = points[(j+1) % len(points)]
        courses = [(-3.1, 1.12, 'graphite'), (1.12, 10.62, 'ink')]
        if j != 13:
            courses.extend([(10.62, 39.89, 'lip'), (39.89, 40.92, 'tin')])
        for h, top, key in courses:
            y0, y1 = Vector((0, h, 0)), Vector((0, top, 0))
            metal.panel([b+y0, a+y0, a+y1, b+y1], normals[j], key)
        if j == 13:
            south_returns(b, a, normals[j])
        p, length = facade(j)
        metal.box(length/2, 40.88, .0, length+.022, .12, .27, 'silver', p)
        if j in (6, 8, 10, 12):
            # Recess at the top edge, under the roof blade.
            face(metal, p, 0, length, 34.23, 40.89, .084, 'graphite')
            for y in (36, 37.61, 39.88):
                face(metal, p, 0, length, y, y+.087, .116, 'ink')
        elif j != 13 and length > 2:
            sections = max(1, round(length/13))
            for k in range(sections):
                a, b = k*length/sections, (k+1)*length/sections
                for y in (10.57, 15.5, 20.43, 25.36, 30.29, 35.22):
                    face(metal, p, a, b, y, y+4.89, .081, 'zinc')
                for y in ((12.2, 21.84) if j != 14 else (12.2, 22.37, 32.54)):
                    if length > 8:
                        face(glass, p, a+.015, b-.015, y, y+1.22, .098, 'blue', 'blueLit')
                if length > 11:
                    face(glass, p, a+.13, b-.13, 1.23, 6.88, .108, 'blue', 'blueLit')
        if j == 17:
            # West service volume above the cut into the L.
            metal.box(20, .93, .03, 10.76, 39.95, .32, 'graphite', p)
            for i in range(12):
                face(metal, p, 14.64, 25.36, 37.36+i*.17, 37.42+i*.17, .21, 'ink')


def doorway(p, centre, sill):
    # Doors are on the existing collision line. Keep projecting handles,
    # mullions and columns within the pedestrian clearance along this face.
    for side in (-1, 1):
        x = centre+side*.855
        for h in (sill+.065, sill+3.22):
            metal.box(x, h, .158, 1.71, .095, .046, 'brass', p)
        for shift in (-.831, .831):
            metal.box(x+shift, sill, .158, .064, 3.29, .057, 'silver', p)
        metal.box(centre+side*.189, sill+.72, .192, .044, .685, .064, 'bright', p)
    face(glass, p, centre-1.838, centre+1.838, sill+3.37, sill+3.458, .176, 'warm', 'lamp')


def vestibule(j, door=None):
    p, length = facade(j)
    bays = max(1, round(length/1.93))
    n = max(1, round(length/13.9))
    for i in range(n):
        start, end = i*length/n, (i+1)*length/n
        face(glass, p, start+.014, end-.014, -1.77 if j == 6 else -.26, 10.592, .12, 'lobby', 'lobbyLit')
    for i in range(1, bays):
        a = i*length/bays
        if door and abs(a-door[0]) < 1.95:
            face(metal, p, a-.048, a+.048, door[1]+3.48, 10.61, .157, 'graphite')
            continue
        wide = i % 4 == 0
        metal.box(a, -1.86, .111, .41 if wide else .082, 12.47, .159 if wide else .104, 'ink', p)
        if wide:
            face(metal, p, a-.17, a-.142, -.89, 10.55, .199, 'silver')
    for y in (4.43, 8.56, 10.42):
        metal.box(length/2, y, .105, length, .115, .186, 'ink', p)
    if door:
        doorway(p, *door)
    if j == 13:
        # Small programme case in the recessed entrance facing the station.
        metal.box(length*.5, 6.1, .18, 9.7, 3.04, .68, 'black', p)
        face(glass, p, length*.5-4.61, length*.5+4.61, 6.3, 8.96, .535, 'poster')
        # Stainless cheeks and a narrow soffit. The entry remains on the
        # existing wall. All projections beyond the jambs clear eye level.
        for side in (-1, 1):
            x = length*.5+side*3.76
            metal.box(x, -.21, .12, .68, 5.69, .164, 'graphite', p)
            face(metal, p, x-.17, x+.17, .47, 5.36, .214, 'lip')
            face(glass, p, x-.032, x+.032, .81, 5.08, .223, 'brass', 'lamp')
        metal.box(length*.5, 5.49, .648, 9.75, .3, 1.14, 'lip', p)
        for i in range(5):
            x = length*.5-4.765+i*1.906
            glass.panel([p(x, 5.471, .142), p(x+1.893, 5.471, .142),
                         p(x+1.893, 5.471, 1.191), p(x, 5.471, 1.191)],
                        (0, -1, 0), 'baffle', lit='baffleLit')
        for side in (-1, 1):
            x = length*.5+side*7.81
            face(glass, p, x-.988, x+.988, 1.16, 3.66, .198, 'blue', 'blueLit')
            for edge in (-1, 1):
                face(metal, p, x-.99, x+.99, 2.41+edge*1.21, 2.49+edge*1.21, .206, 'brass')
    if j == 8:
        # Lit lintel and the metal soffit over the east entrance.
        metal.box(length*.5, 5.58, .91, 15.81, .54, 1.94, 'graphite', p)
        face(glass, p, length*.5-7.83, length*.5+7.83, 5.65, 5.782, 1.91, 'brass', 'lamp')
        for i in range(6):
            x = length*.5-7.86+i*2.62
            glass.panel([p(x, 5.565, .14), p(x+2.62, 5.565, .14),
                         p(x+2.62, 5.565, 1.86), p(x, 5.565, 1.86)], (0, -1, 0),
                        'baffle', lit='baffleLit')


def led():
    # A single arclength parameter, with no hard seam at the tangent points.
    # Tangents face south and east. The 3.4 m radius is a visual fit.
    points = [(12.76, 31.6)]
    for i in range(25):
        a = pi*i/48
        points.append((35.48+3.4*sin(a), 28.2+3.4*cos(a)))
    points.append((38.88, -28.75))
    lengths = [math.dist(a, b) for a, b in zip(points, points[1:])]
    length, offset = sum(lengths), 0
    for (x, z), (u, v), extent in zip(points, points[1:], lengths):
        normal = (z-v, 0, u-x)
        def strip(layer, h, top, key):
            a, b = offset/length, (offset+extent)/length
            layer.panel([(x, h, z), (u, h, v), (u, top, v), (x, top, z)], normal,
                        key, [(a, 0), (b, 0), (b, 1), (a, 1)])
        strip(metal, 10.53, 10.74, 'lip')
        strip(metal, 10.74, 11.28, 'black')
        # Keep the corner triangles well conditioned for low-end 4x MSAA.
        # Subdivide without changing the s-coordinate along the arc.
        rows = 9
        for y in range(rows):
            lo, hi = y/rows, (y+1)/rows
            a, b = offset/length, (offset+extent)/length
            y0, y1 = 11.28+22.5*lo, 11.28+22.5*hi
            media.panel([(x, y0, z), (u, y0, v), (u, y1, v), (x, y1, z)], normal,
                        'river', [(a, lo), (b, lo), (b, hi), (a, hi)])
        strip(metal, 33.78, 34.21, 'black')
        strip(metal, 34.21, 34.77, 'graphite')
        strip(metal, 34.77, 34.9, 'silver')
        # Close the soffit and the top to a shared interior point in the L.
        for level, side, key in ((10.53, -1, 'ink'), (34.9, 1, 'graphite')):
            metal.panel([(x, level, z), (u, level, v), (24, level, 0)], (0, side, 0), key)
        offset += extent
    for (x, z), n in [(points[0], (-1, 0, 0)), (points[-1], (0, 0, -1))]:
        metal.panel([(x, 10.53, z), (24, 10.53, 0), (24, 34.9, 0), (x, 34.9, z)], n, 'ink')
    # Downlights in the deep underside of the display. They add no light
    # object or projected decal to the public right of way.
    for p, rows, step, depth in [(frame(13.1, 31.56), 8, 2.72, 1.27),
                                 (frame(38.84, 27.8, pi/2), 9, 3.02, 3.68),
                                 (frame(38.84, .42, pi/2), 10, 2.88, .69)]:
        for j in range(rows):
            a, b = step*j+.02, step*(j+1)-.02
            glass.panel([p(a, 10.513, 0), p(b, 10.513, 0), p(b, 10.513, -depth),
                         p(a, 10.513, -depth)], (0, -1, 0), 'baffle', lit='baffleLit')


def strut(a, b, radius):
    axis = (Vector(b)-Vector(a)).normalized()
    e = axis.cross(Vector((1, 0, 0))).normalized()
    f = e.cross(axis)
    ribs = [(e*cos(i*pi/3)+f*sin(i*pi/3))*radius for i in range(6)]
    for i, r in enumerate(ribs):
        v = ribs[i-1]
        metal.panel([Vector(a)+r, Vector(a)+v, Vector(b)+v, Vector(b)+r], r+v, 'silver')


def canopy():
    # This is the high blade on the skyline. Its feet sit on the retained
    # roof parapet. There are no new posts or gates across the footway.
    def y(x):
        return 42.22+.167*(x-26)

    left, right = 26.0, 40.24
    a, b = -27.5, -2.52
    for level, n, key in [(0, 1, 'silver'), (-.184, -1, 'lip')]:
        metal.panel([(u, y(u)+level, v) for u, v in [(left, a), (right, a), (right, b), (left, b)]],
                    (0, n, 0), key)
    for x, n in ((left, -1), (right, 1)):
        metal.panel([(x, y(x), a), (x, y(x), b), (x, y(x)-.184, b), (x, y(x)-.184, a)], (n, 0, 0), 'bright')
    for z, n in ((a, -1), (b, 1)):
        metal.panel([(left, y(left), z), (right, y(right), z), (right, y(right)-.184, z),
                     (left, y(left)-.184, z)], (0, 0, n), 'silver')
    for j in range(1, 12):
        z = a+j*(b-a)/12
        metal.panel([(x, y(x)+.021, t) for x, t in [(left, z), (left, z+.046),
                                                    (right, z+.046), (right, z)]], UP, 'tin')
    for j in range(5):
        v = a+2.53+j*4.98
        for dz in (-1.59, 1.59):
            strut((38.04, 40.89, v), (37.97, y(37.97)-.16, v+dz), .076)
    for j in range(5):
        v = a+2.53+j*4.98
        strut((38.04, y(38.04)-.2, v), (26.42, y(26.42)-.19, v), .094)
    # Vent grilles along the high edge, outside the walkable roof.
    for i in range(9):
        z = -27+i*2.91
        metal.box(38.18, 35.37, z, .08, 3.83, 2.38, 'ink')
        for k in range(12):
            metal.panel([(38.242, h, u) for h, u in [
                (35.52+k*.312, z-1.17), (35.63+k*.312, z-1.17),
                (35.63+k*.312, z+1.17), (35.52+k*.312, z+1.17)]], (1, 0, 0), 'lip')
    # Name in plain type on the roof parapet, as seen from the east.
    p = frame(38.04, -17.24, pi/2)
    metal.box(0, 40.9, .09, 14.18, 1.77, .17, 'black', p)
    face(glass, p, -6.9, 6.9, 40.98, 42.601, .207, 'name')


def screen_normals():
    # The cylindrical section rolls into the two flat surfaces tangentially.
    # Supply the analytic normal so the daylight glint travels continuously.
    m = bpy.data.objects[media.name].data
    normals = []
    for vert in m.vertices:
        x, y, _ = vert.co
        normals.append(Vector((max(0, x-35.48), -max(0, -y-28.2), 0)).normalized())
    m.shade_smooth()
    m.normals_split_custom_set_from_vertices(normals)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        tex = Path(temp)/'artium.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        shell()
        vestibule(6, (15.01, -1.1))
        vestibule(8, (8.73, .469))
        vestibule(10)
        vestibule(12)
        vestibule(13, (11.1, .675))
        led()
        canopy()
        promenade()
        for layer in (metal, glass, media):
            layer.build(image)
        # The planted treads use the foyer's light map at dusk and
        # still receive contact shadows from the upper branches by day.
        bpy.data.objects[glass.name].data.materials[0]['receiveShadow'] = True
        screen_normals()
        raw = Path(temp)/'artium.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False, export_extras=True)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', out,
                        '-ke', '-km', '-vp', '16', '-vt', '14', '-vn', '8'], check=True)


if __name__ == '__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/samseong-artium.glb')
