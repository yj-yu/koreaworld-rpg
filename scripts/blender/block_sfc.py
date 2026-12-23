"""Seoul Finance Center, 136 Sejong-daero. Inline skin for the mapped building.

From the repository root (Blender 4.3 or newer, Pillow, fonts-liberation, gltfpack):
blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_sfc.py -- output.glb

OSM / V-World plan, public/chunks/c_0_-1.bin. See tests/jonggak-gwanghwamun.mjs.
Looked at, never copied:
https://commons.wikimedia.org/wiki/File:Seoul_centre_006.JPG  (west podium, 2013)
https://www.sfckorea.co.kr/about.do#gallery  (northwest by day and night)
Esri World Imagery, north up, z19  (roof, east face and part of the south face)

Read from those: the west podium has bays of 2, 2, 4, 4, 2 and 2 panes, four
ribbon storeys over the lobby and a storey of single windows in sunk panels
with a block above each. The east end has two columns of wide windows on both
sides of a dark glass strip, a blank belt over the podium and dark strips again
below it. The south face runs dark strips, a window grid, four dark strips and
a plain end. The roof has a pale helipad on a frame with chillers on both sides.

Estimates: storey heights, pier and spandrel sizes, depths, number of columns in
the grid, the whole north face, size and height of the roof plant, colours.
The game supplies the 124.4 m extruded block and shops up to 4.5 m. The real west
wing stops at the podium. The block cannot, so a deep cornice marks that height.
No photographs, corporate marks or private interiors are included.
"""
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

W, H = 512, 1024
FLOORS = 15                      # storeys in one glass slice of the atlas
UV = {}
ring = [(79.5,-197), (13,-198.5), (13,-199.8), (-1.6,-200),
        (-1.8,-198.8), (-7.3,-198.9), (-10.9,-199), (-27,-199.4),
        (-26,-236.9), (-8.8,-236.5), (-7.3,-234.7), (-1.4,-227.3), (80.1,-225.5)]
cx, cz = (sum(col)/len(col) for col in zip(*ring))
ring = [(x-cx, z-cz) for x, z in ring]
BASE, PODIUM, BELT, CROWN, ROOF, TOP = 4.86, 29.7, 38.2, 114.2, 124.22, 125.5

GRANITE, PALE, SHADE = (.70,.585,.51), (.80,.69,.61), (.52,.43,.375)
BRASS = (.36,.24,.11)
UMBER = (.30,.215,.18)
BRONZE, STEEL, DARK, DECK = (.075,.058,.05), (.36,.34,.32), (.03,.032,.036), (.17,.175,.17)


def slab():
    """A repeat of 3.2 by 2.56 m, polished granite in 0.8 by 0.64 m pieces."""
    im = Image.new('L', (128, 128), 236)
    d = ImageDraw.Draw(im)
    for r in range(4):
        for c in range(4):
            x, y = c*32, r*32
            d.rectangle((x, y, x+31, y+31), fill=234+((c*7+r*11+c*r*3) % 5)*2)
    for i in range(700):
        x, y = (i*73+i*i*7) % 128, (i*41+i*i*3) % 128
        im.putpixel((x, y), im.getpixel((x, y))-7+(i % 3)*5)
    for i in range(0, 128, 32):
        d.line((i, 0, i, 127), fill=150)
        d.line((0, i, 127, i), fill=140)
        d.line((0, i+1, 127, i+1), fill=250)
    return im.convert('P')


def atlas():
    im = Image.new('RGB', (W, H), '#0b0e12')
    d = ImageDraw.Draw(im)

    def tile(key, x, y, w, h):
        UV[key] = (x+.5)/W, (y+.5)/H, (w-1)/W, (h-1)/H

    def fill(x, y, w, h, c):
        if w > 0 and h > 0:
            d.rectangle((x, y, x+w-1, y+h-1), fill='#'+c)

    # Fifteen storeys per slice. The stone grid in front is real, so a slice
    # holds only frames, panes, blinds and, on the strips, the metal spandrel.
    suites = ['001101011000110', '100101100101100', '010100011010001', '101101100110111',
              '001000110001010', '011110011011001', '110100011010100', '110011010010101']
    glass = [('5d6d78','42505b'), ('6f7f88','4d5c66'), ('48565f','323e48'), ('7e8c92','58666e')]
    for j, pattern in enumerate(suites):
        strip = j in (3, 4, 5)
        for lit in (0, 1):
            x = j*32+256*lit
            tile(('lit' if lit else 'pane')+str(j), x+1, 4, 30, 600)
            fill(x, 0, 32, 612, '0a0b0d' if lit else '2b2523')
            for row, on in enumerate(pattern):
                y = 4+row*40
                h = 27
                for half in (0, 1):
                    a = x+2+half*15
                    k = (row*7+j*5+half*3+row*j) % 11
                    if lit:
                        if on == '0':
                            fill(a, y+1, 13, h-1, '0a1017')
                            continue
                        warm = (row+3*j) % 4 != 0
                        fill(a, y+1, 13, h-1, 'a98555' if warm else '86969b')
                        fill(a, y+2, 13, 3, 'f0d9a6' if warm else 'd2dfdf')
                        fill(a, y+18, 13, 9, '5d4334' if warm else '4b525c')
                        if k < 4:
                            fill(a, y+1, 13, 8+k*3, 'c9ac7a' if warm else 'a9b6b8')
                        elif k < 7:
                            fill(a+3+k % 4, y+12, 4, 12, '33302f')
                    else:
                        hi, lo = glass[(row*3+j*2+(row*j) % 5) % 4]
                        fill(a, y+1, 13, h-1, lo)
                        for step in range(6):   # sky fading down the pane
                            mix = [round(int(hi[q:q+2],16)*(1-step/6)+int(lo[q:q+2],16)*step/6) for q in (0,2,4)]
                            fill(a, y+1+step*3, 13, 3, '%02x%02x%02x' % tuple(mix))
                        if k < 4:
                            fill(a, y+1, 13, 6+k*4, ('8f918b','9b9789','85888a','a19c90')[k])
                            fill(a, y+6+k*4, 13, 1, '5f5f5b')
                        fill(a, y+1, 13, 1, '1d2329')
                if strip:
                    # Tinted glass, slim transom and a dark insulated panel.
                    fill(x, y+h, 32, 13, '0b0c0f' if lit else '25282c')
                    if not lit:
                        fill(x, y+h, 32, 1, '605a55')
                        fill(x, y+39, 32, 1, '605a55')
                        fill(x+2, y+h+3, 28, 7, '2e3339')
                elif not lit:
                    fill(x, y+h, 32, 1, '6a625b')

    # Podium ribbons of two and four panes, the sunk single window and the lobby.
    def ribbon(key, x, y, n, w, h):
        for lit in (0, 1):
            a = x+lit*(w+4)
            tile(('night' if lit else 'day')+key, a, y, w, h)
            fill(a-1, y-1, w+2, h+2, '0b0b0c' if lit else 'b3a290')
            for i in range(n):
                l, r = a+1+i*(w-1)//n, a+(i+1)*(w-1)//n-1
                top, low = [('8c989c','6d7a80'), ('77858b','56646c'), ('9aa3a4','758185'),
                            ('6b7981','46535c')][(i+n) % 4]
                if lit:
                    fill(l, y+1, r-l, h-2, 'a88453' if i % 3 else '6d675c')
                    fill(l, y+2, r-l, 3, 'f4dca9')
                    fill(l, y+h*2//3, r-l, h//3-1, '4d3a30')
                else:
                    fill(l, y+1, r-l, h-2, low)
                    fill(l, y+1, r-l, h//2, top)
                    fill(l, y+1, r-l, 2, '2c3136')
                    fill(l, y+h-3, r-l, 2, '39434b')

    ribbon('2', 4, 620, 2, 44, 34)
    ribbon('4', 104, 620, 4, 88, 34)
    ribbon('1', 290, 620, 1, 22, 34)
    for lit in (0, 1):
        x = 4+lit*68
        tile('nightlobby' if lit else 'daylobby', x, 662, 64, 88)
        fill(x-1, 661, 66, 90, '141210' if lit else '5a4d3f')
        for c in range(4):
            for r, (y, h) in enumerate([(662, 20), (684, 20), (706, 20), (728, 21)]):
                if lit:
                    fill(x+1+c*16, y, 14, h, ('d9b577','b58c55','8f6d48','5b4635')[r])
                    if r == 0:
                        fill(x+4+c*16, y+3, 8, 3, 'fff0cd')
                else:
                    fill(x+1+c*16, y, 14, h, ('56646d','46535c','62717a','4c5962')[(r+c) % 4])
                    fill(x+1+c*16, y, 14, 3, '7d8a90')
                if r == 2:
                    fill(x+1+c*16, y+h-3, 14, 2, '8a7a60' if not lit else '6b5438')

    # Double leaves in pairs with full height pulls, a transom and a threshold.
    for lit in (0, 1):
        x = 350+lit*78
        tile('nightdoor' if lit else 'daydoor', x, 760, 72, 60)
        fill(x-1, 759, 74, 62, '2a1d10' if lit else '7d5f36')
        for i in range(4):
            a = x+2+i*18
            fill(a, 762, 15, 9, 'e8c98e' if lit else '55646b')
            fill(a, 773, 15, 38, 'b98f58' if lit else '3a464d')
            fill(a, 773, 15, 14, 'd8b67d' if lit else '5f6e75')
            fill(a+(12 if i % 2 == 0 else 1), 784, 2, 14, 'f1d9a2' if lit else 'c9b083')
            fill(a+4, 795, 5, 12, '6b4b31' if lit else '2b3339')
        fill(x-1, 813, 74, 8, '1b1612' if lit else '6d655c')

    # Canopy soffit with round downlights.
    for lit in (0, 1):
        x = 150+lit*100
        tile('spots' if lit else 'eave', x, 662, 96, 64)
        fill(x-1, 661, 98, 66, '0a0908' if lit else '3a3230')
        for i in range(4):
            fill(x+i*24, 661, 1, 66, '0a0908' if lit else '241f1e')
            for j in range(2):
                a, b = x+12+i*24, 678+j*32
                for n, c in [(5, '231f1e'), (4, 'c8a874' if lit else '8d8478'), (2, 'fff0ce')]:
                    d.ellipse((a-n, b-n, a+n, b+n), fill='#'+c)

    tile('vent', 356, 662, 60, 64)
    fill(354, 660, 64, 68, '3a3632')
    for y in range(661, 727, 4):
        fill(354, y, 64, 2, '17181a')
    tile('case', 4, 960, 60, 40)
    fill(2, 958, 64, 44, 'a3a8a6')
    for y in range(964, 998, 4):
        fill(8, y, 24, 2, '5e6463')
        fill(38, y, 24, 2, '5e6463')
    tile('fan', 424, 662, 64, 64)
    fill(422, 660, 68, 68, '8d918f')
    for r, c in [(29, '55595a'), (26, '1b1e20'), (8, '6d7272')]:
        d.ellipse((456-r, 694-r, 456+r, 694+r), fill='#'+c)
    for i in range(6):
        t = i*math.pi/3
        d.line((456, 694, 456+25*math.cos(t), 694+25*math.sin(t)), fill='#7c8181', width=3)
    # Pale deck with a painted ring and the letter that marks a landing area.
    tile('pad', 4, 760, 128, 72)
    fill(2, 758, 132, 76, 'b3ab9c')
    for i in range(0, 132, 22):
        fill(2+i, 758, 1, 76, '9a9284')
    d.rectangle((7, 763, 128, 828), outline='#d8d4c6', width=2)
    d.ellipse((41, 769, 95, 823), outline='#e9e6da', width=4)
    for x in (57, 74):
        fill(x, 781, 6, 30, 'e9e6da')
    fill(57, 793, 23, 6, 'e9e6da')

    # Upright capitals and small capitals, white with a dark return.
    big = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', 40)
    small = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', 31)
    d.fontmode = 'L'
    for lit in (0, 1):
        y = 850+lit*46
        fill(0, y-4, 512, 46, '060505' if lit else 'e2cdbf')
        for off, c in [(2, None if lit else '#6a5a50'), (0, '#ffe9c4' if lit else '#f7f5ef')]:
            if not c:
                continue
            x = 8+off
            for word in ('SEOUL', 'FINANCE', 'CENTER'):
                for k, letter in enumerate(word):
                    f = small if k else big
                    d.text((x, y+34+off), letter, font=f, fill=c, anchor='ls')
                    x += d.textlength(letter, font=f)+1
                x += 10
        tile('nightname' if lit else 'dayname', 2, y-2, round(x)-6, 42)
    tile('off', 500, 1010, 6, 6)
    fill(496, 1006, 14, 14, '000000')
    return im.convert('P', palette=Image.Palette.ADAPTIVE, colors=128, dither=Image.Dither.NONE)


class Layer:
    """One draw. Points are east, up, south metres."""
    def __init__(self, name):
        self.name, self.xyz, self.faces, self.uv, self.night, self.tint = name, [], [], [], [], []

    def face(self, pts, uv, night=None, tint=(1, 1, 1)):
        i = len(self.xyz)
        self.faces.append(tuple(range(i, i+len(pts))))
        self.xyz += [(x, -z, y) for x, y, z in pts]
        self.uv += uv
        self.night += night or uv
        self.tint += [tint]*len(pts)


stone, glass = Layer('SFC_panel'), Layer('SFC_glow')


def cross(p):
    a, b, c = p[0], p[1], p[2]
    u, v = [b[i]-a[i] for i in range(3)], [c[i]-a[i] for i in range(3)]
    return u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]


def rock(pts, tint=GRANITE, uv=None):
    """Counterclockwise from outside. Joints follow the wall and storey."""
    n = cross(pts)
    if uv is None:
        if abs(n[1]) > max(abs(n[0]), abs(n[2])):
            uv = [(x/3.2, z/2.56) for x, y, z in pts]
        else:
            l = math.hypot(n[0], n[2])
            uv = [((x*n[2]-z*n[0])/l/3.2, y/2.56) for x, y, z in pts]
    k = math.floor(min(q[0] for q in uv)), math.floor(min(q[1] for q in uv))
    stone.face(pts, [(a-k[0], b-k[1]) for a, b in uv], tint=tint)


def pane(pts, day, night='off', v=(0, 1), v2=None, u=(0, 1)):
    def put(key, v):
        x, y, w, h = UV[key]
        return [(x+a*w, 1-(y+(1-b)*h)) for a, b in [(u[0],v[0]), (u[1],v[0]), (u[1],v[1]), (u[0],v[1])]]
    glass.face(pts, put(day, v), put(night, v2 or v))


def wall(i, j):
    """Frame along ring[j] to ring[i], left to right for someone outside."""
    (x, z), (b, c) = ring[j], ring[i]
    w = math.hypot(b-x, c-z)
    ux, uz = (b-x)/w, (c-z)/w
    return (lambda u, y, d: (x+ux*u-uz*d, y, z+uz*u+ux*d)), w


def flat(p, a, b, y, h, d):
    return [p(a, y, d), p(b, y, d), p(b, h, d), p(a, h, d)]


def rib(p, a, b, y, h, d, back=.12, tint=GRANITE, top=False, bottom=False):
    rock(flat(p, a, b, y, h, d), tint)
    rock([p(a, y, back), p(a, y, d), p(a, h, d), p(a, h, back)], tint)
    rock([p(b, y, d), p(b, y, back), p(b, h, back), p(b, h, d)], tint)
    if top:
        rock([p(a, h, d), p(b, h, d), p(b, h, back), p(a, h, back)], tint)
    if bottom:
        rock([p(a, y, back), p(b, y, back), p(b, y, d), p(a, y, d)], tint)


def course(p, a, b, y, h, d, back=.12, tint=GRANITE, sill=True):
    """Spandrel or cornice: face, underside and weathered top."""
    rock(flat(p, a, b, y, h, d), tint)
    rock([p(a, y, back), p(b, y, back), p(b, y, d), p(a, y, d)], SHADE if tint == GRANITE else tint)
    if sill:
        rock([p(a, h, d), p(b, h, d), p(b, h, back), p(a, h, back)], PALE if tint == GRANITE else tint)


def slices(p, a, b, y, h, floors, group, seed, d=.13):
    """A column of windows, at most fifteen storeys to a quad."""
    at = 0
    while at < floors:
        n = min(floors-at, 8 if floors > FLOORS else FLOORS)
        j = group+(seed*7+at*3+seed*seed//3) % (2 if group == 6 else 3)
        s = (seed*5+at) % (FLOORS+1-n)
        fh = (h-y)/floors
        pane(flat(p, a, b, y+at*fh, y+(at+n)*fh, d), 'pane%d' % j, 'lit%d' % j, (s/FLOORS, (s+n)/FLOORS))
        at += n


count = 0


def zone(p, kind, a, b, n, y, h, floors, ends=(True, True)):
    """G: granite grid. S: dark strips between slim ribs."""
    global count
    step, fh = (b-a)/n, (h-y)/floors
    solid = {'G': .40, 'E': .36}.get(kind, 0)
    for i in range(n):
        l, r = a+i*step, a+(i+1)*step
        count += 1
        if kind == 'S':
            slices(p, l, r, y, h, floors, 3, count, .15)
            for x in ([l] if i else []):
                rib(p, x-.09, x+.09, y, h, .36, .15, STEEL if n < 4 else GRANITE)
        else:
            g = step*solid/2
            slices(p, l+g, r-g, y, h, floors, 6 if kind == 'E' else 0, count)
            if i:
                rib(p, l-g, l+g, y, h, .42)
    if kind != 'S':
        g = step*solid/2
        rib(p, a, a+g, y, h, .42)
        rib(p, b-g, b, y, h, .42)
        # The bottom third of each storey is stone, set 60 mm behind the piers.
        for f in range(floors):
            course(p, a+g, b-g, y+f*fh, y+(f+13/40)*fh, .36, sill=b-a > 9)


def layout(p, w, zones, y, h, floors):
    total = sum(z[1] for z in zones)
    x = 0
    for i, (kind, size, n) in enumerate(zones):
        a, x = x, x+size*w/total
        zone(p, kind, a, x, n, y, h, floors)
        if i:
            rib(p, a-.32, a+.32, y, h, .62)


def ledge(y, h, d, back, tint=PALE, only=None, under=True, inner=None):
    """Mitred band round the mapped outline. inner closes the back of a parapet."""
    n = len(ring)

    def off(i, d):
        (ax, az), (bx, bz), (x1, z1) = ring[i-1], ring[i], ring[(i+1) % n]
        u, v = (bx-ax, bz-az), (x1-bx, z1-bz)
        lu, lv = math.hypot(*u), math.hypot(*v)
        nu, nv = (u[1]/-lu, u[0]/lu), (v[1]/-lv, v[0]/lv)
        # The outline runs clockwise from above. Outward is left of travel.
        nu, nv = (-nu[0], -nu[1]), (-nv[0], -nv[1])
        k = 1+nu[0]*nv[0]+nu[1]*nv[1]
        return bx+(nu[0]+nv[0])/k*d*SIDE, bz+(nu[1]+nv[1])/k*d*SIDE

    for i in range(n):
        if only is not None and i not in only:
            continue
        j = (i+1) % n
        (a, b), (c, e) = off(j, d), off(i, d)
        (f, g), (k, l) = off(j, back), off(i, back)
        rock([(a, y, b), (c, y, e), (c, h, e), (a, h, b)], tint)
        rock([(a, h, b), (c, h, e), (k, h, l), (f, h, g)], tint)
        if under:
            rock([(f, y, g), (k, y, l), (c, y, e), (a, y, b)], SHADE)
        if inner is not None:
            rock([(k, inner, l), (f, inner, g), (f, h, g), (k, h, l)], SHADE)


SIDE = -1 if sum(ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1] for i in range(len(ring))) > 0 else 1
SIDE = -SIDE


def podium(p, w, bays, base=BASE):
    """Lobby, four ribbon storeys and a storey of windows in sunk panels."""
    total = sum(bays)
    x, pier = 0, .62
    fh = (24.5-11)/4
    edges = [0]
    for size in bays:
        edges.append(edges[-1]+size*w/total)
    for size, a, b in zip(bays, edges, edges[1:]):
        l, r = a+pier, b-pier
        wide = size == 4
        pane(flat(p, l, r, base, 10.6, .13), 'daylobby', 'nightlobby', u=(0, 1 if wide else .5))
        for f in range(4):
            y = 11+f*fh
            pane(flat(p, l+.12, r-.12, y+.95, y+fh-.02, .2), 'day%d' % size, 'night%d' % size)
        for f in range(5):
            y = 11+f*fh
            course(p, l, r, y-(.4 if f == 0 else 0), y+.95 if f < 4 else 24.85, .42)
        # The sunk panel, its windows and the granite blocks over them.
        rock(flat(p, l, r, 24.85, 28.75, .24), SHADE)
        for i in range(3 if wide else 1):
            m = l+(r-l)*(i+.5)/(3 if wide else 1)
            pane(flat(p, m-.68, m+.68, 25.15, 27.35, .27), 'day1', 'night1')
            rib(p, m-.62, m+.62, 27.72, 28.32, .62, .24, UMBER, False, True)
        course(p, l, r, 28.75, PODIUM, .52, .2, sill=False)
        rib(p, a if a else -.66, l, base, PODIUM, .74)
        rib(p, r, b if b < w-.01 else w+.66, base, PODIUM, .74)


def entrance(p, w):
    # Raised letters lean over the cornice on the west front.
    a, b = w*.2, w*.8
    pane(flat(p, a, b, 29.06, 30.62, 1.0), 'dayname', 'nightname')
    rock([p(b, 29.06, 1.0), p(b, 29.06, .7), p(b, 30.62, .7), p(b, 30.62, 1.0)], SHADE)
    rock([p(a, 29.06, .7), p(a, 29.06, 1.0), p(a, 30.62, 1.0), p(a, 30.62, .7)], SHADE)
    rock([p(a, 30.62, 1.0), p(b, 30.62, 1.0), p(b, 30.62, .7), p(a, 30.62, .7)], PALE)
    # Two bronze canopies on ties. The front edge is cut back underneath.
    for l, r in [(w*.455, w*.735), (w*.752, w*1.0)]:
        f, m = 5.7, 4.5
        rock(flat(p, l, r, 8.3, 8.62, f), BRONZE)
        rock([p(l, 7.95, m), p(r, 7.95, m), p(r, 8.3, f), p(l, 8.3, f)], BRONZE)
        rock([p(l, 8.62, f), p(r, 8.62, f), p(r, 8.76, .75), p(l, 8.76, .75)], BRONZE)
        pane([p(l, 7.95, .16), p(r, 7.95, .16), p(r, 7.95, m), p(l, 7.95, m)], 'eave', 'spots')
        for x, s in ((l, -1), (r, 1)):
            q = [p(x, 7.95, .16), p(x, 7.95, m), p(x, 8.3, f), p(x, 8.62, f), p(x, 8.76, .75)]
            rock(q if s < 0 else q[::-1], BRONZE)
        rock(flat(p, l+.1, r-.1, 8.42, 8.5, f+.02), STEEL)
        for x in (l+.9, (l+r)/2, r-.9):
            for s in (-1, 1):
                q = [p(x+s*.06, 8.6, 4.9), p(x+s*.06, 8.72, 4.9), p(x+s*.06, 11.75, .5), p(x+s*.06, 11.6, .4)]
                rock(q[::-1] if s < 0 else q, STEEL)
            rock([p(x-.06, 8.72, 4.9), p(x+.06, 8.72, 4.9), p(x+.06, 11.75, .5), p(x-.06, 11.75, .5)], STEEL)


    # Bronze door lobbies, each on the pavement measured in front of it.
    for m, y in ((w*.61, .48), (w*.813, -.3), (w*.935, -.4)):
        l, r, d = m-(1.35 if m > w*.7 else 2.35), m+(1.35 if m > w*.7 else 2.35), .5
        pane(flat(p, l, r, y-.35, y+3.05, d), 'daydoor', 'nightdoor', u=(0, .5 if m > w*.7 else 1))
        rib(p, l-.14, l, y-.35, y+3.3, d+.06, .12, BRASS)
        rib(p, r, r+.14, y-.35, y+3.3, d+.06, .12, BRASS)
        course(p, l, r, y+3.05, y+3.3, d+.06, .12, BRASS)


def block(x0, x1, z0, z1, y, h, tint, top=None, side=None, lid=True):
    c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    for (a, b), (d, e) in zip(c, c[1:]+c[:1]):
        q = [(a, y, b), (d, y, e), (d, h, e), (a, h, b)]
        pane(q, side) if side else rock(q, tint)
    q = [(x0, h, z1), (x1, h, z1), (x1, h, z0), (x0, h, z0)]
    if lid:
        pane(q, top) if top else rock(q, tint)


def roof():
    ledge(TOP-.42, TOP, .62, -.45, PALE, inner=ROOF)
    deck = [(x, ROOF+.04, z) for x, z in ring]
    rock(deck if cross([deck[0], deck[1], deck[7]])[1] > 0 else deck[::-1], DECK)
    # The stock plant room at the middle of the outline becomes a chiller house.
    block(-5, 5, -5, 5, ROOF, 127.7, STEEL, None, 'case')
    for x in (-2.5, 2.5):
        for z in (-2.5, 2.5):
            block(x-2, x+2, z-2, z+2, 127.7, 128.3, STEEL, 'fan')
    # Helipad on a frame half way along the tower.
    x0, x1, z0, z1 = 20.2, 37.8, -5, 4.6
    pane([(x0, 128.1, z1), (x1, 128.1, z1), (x1, 128.1, z0), (x0, 128.1, z0)], 'pad')
    c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    for (a, b), (d, e) in zip(c, c[1:]+c[:1]):
        rock([(a, 127.6, b), (d, 127.6, e), (d, 128.1, e), (a, 128.1, b)], PALE)
    rock([(x, 127.6, z) for x, z in c[::-1]], DARK)
    for x in (21, 29, 37):
        for z in (-4.3, 3.9):
            block(x-.2, x+.2, z-.2, z+.2, ROOF, 127.6, STEEL, None, None, False)
    block(27, 31, -4, 3.4, ROOF, 127.6, SHADE)
    # Cooling towers and air handlers beside the pad, light metal cases.
    for x, z, w, d, h, n in [(13, -3.4, 7.6, 3.6, 2.6, 2), (13, 4, 7.6, 3, 1.9, 0), (45.5, -4.2, 9.6, 4.6, 3, 2),
                             (44.5, 3.8, 7.2, 3, 1.9, 0), (58, 1, 5.2, 7.5, 2.4, 0), (-15, 1, 7, 9, 2.7, 0),
                             (66, -5, 4, 5, 3, 1)]:
        block(x-w/2, x+w/2, z-d/2, z+d/2, ROOF, ROOF+h, (.55, .56, .55), None, 'case')
        for i in range(n):
            m, r = x-w/2+w*(i+.5)/n, min(d, w/n)/2-.25
            block(m-r, m+r, z-r, z+r, ROOF+h, ROOF+h+.45, STEEL, 'fan')
    # Low walls of the sunken plant deck, as seen inside the parapet.
    for z0, z1 in ((-9.6, -9.2), (8.6, 9)):
        block(-4, 68, z0, z1, ROOF, ROOF+1.5, SHADE)


def crown(p, w):
    rock(flat(p, -.3, w+.3, CROWN, TOP-.3, .3))
    if w > 14:
        n = max(3, round(w/7))
        for i in range(n):
            a, b = w*(i+.12)/n, w*(i+.88)/n
            pane(flat(p, a, b, CROWN+3.6, CROWN+6.1, .37), 'vent')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    picture = atlas()
    floors = 19
    faces = [   # ring indices, podium bays or lower zones, zones above
        (7, 8, [2, 2, 4, 4, 2, 2], [('E', 12.6, 2), ('S', 12.2, 4), ('E', 12.6, 2)]),
        (8, 9, [2, 4, 2, 2], [('G', 1, 5)]), (9, 11, [2, 2], [('G', 1, 3)]),
        (4, 7, [2, 2, 4, 2, 2], [('G', 1, 7)]), (2, 3, [2, 4, 2], [('G', 1, 4)]),
        (0, 1, None, [('S', 8, 2), ('G', 36.6, 11), ('S', 13, 4), ('E', 9, 2)]),
        (11, 12, None, [('E', 9, 2), ('S', 13, 4), ('G', 36.6, 11), ('S', 8, 2), ('G', 14.8, 4)]),
        (12, 0, None, [('E', 10.3, 2), ('S', 8, 3), ('E', 10.3, 2)])]
    for i, j, bays, zones in faces:
        p, w = wall(i, j)
        if bays:
            podium(p, w, bays, -.7 if j == 8 else BASE)
            layout(p, w, zones, PODIUM+.45, CROWN, floors+2)
        else:
            layout(p, w, zones, 9.9, PODIUM, 5)
            pane(flat(p, 0, w*.5, BASE, 9.5, .13), 'daylobby', 'nightlobby')
            pane(flat(p, w*.5, w, BASE, 9.5, .13), 'daylobby', 'nightlobby')
            n = round(w/6.6)
            for k in range(n+1):
                x = w*k/n
                rib(p, max(0, x-.55), min(w, x+.55), BASE, 9.5, .62)
            course(p, 0, w, 9.5, 9.9, .6)
            # The blank service belt over the podium has a line of louvres.
            rock(flat(p, -.4, w+.4, PODIUM, BELT, .4))
            for k in range(n):
                pane(flat(p, w*(k+.14)/n, w*(k+.86)/n, 32.6, 35.4, .43), 'vent')
            layout(p, w, zones, BELT, CROWN, floors)
        # Both walls run past the corner, so no notch shows the stock block.
        rib(p, -.36, .02, PODIUM if bays else BASE, CROWN, .4)
        rib(p, w-.02, w+.36, PODIUM if bays else BASE, CROWN, .4)
        crown(p, w)
    for i, j in [(1, 2), (3, 4)]:
        p, w = wall(i, j)
        rock(flat(p, 0, w, BASE, TOP-.3, .3))
    entrance(*wall(7, 8))
    ledge(BASE, BASE+.3, .8, .1, only=[i for i in range(13) if i != 7])
    ledge(PODIUM, PODIUM+.45, .92, .1)
    ledge(BELT-.3, BELT, .66, .1, only=(0, 1, 10, 11, 12))
    ledge(CROWN-.1, CROWN+.55, .86, .1)
    roof()

    with tempfile.TemporaryDirectory() as temp:
        for layer, im, rough, metal in [(stone, slab(), .62, .04), (glass, picture, .24, .32)]:
            path = Path(temp)/(layer.name+'.png')
            im.save(path, optimize=True)
            mesh = bpy.data.meshes.new(layer.name)
            mesh.from_pydata(layer.xyz, [], layer.faces)
            mesh.uv_layers.new(name='UVMap').data.foreach_set('uv', [q for uv in layer.uv for q in uv])
            mat = bpy.data.materials.new(layer.name)
            mat.use_nodes = mat.use_backface_culling = True
            nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
            shade = nodes['Principled BSDF']
            shade.inputs['Roughness'].default_value = rough
            shade.inputs['Metallic'].default_value = metal
            tex = nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(str(path))
            tex.image.pack()
            if layer is glass:
                link(tex.outputs['Color'], shade.inputs['Base Color'])
                mesh.uv_layers.new(name='Night').data.foreach_set('uv', [q for uv in layer.night for q in uv])
                lamp, coord = nodes.new('ShaderNodeTexImage'), nodes.new('ShaderNodeUVMap')
                lamp.image, coord.uv_map = tex.image, 'Night'
                link(coord.outputs['UV'], lamp.inputs['Vector'])
                link(lamp.outputs['Color'], shade.inputs['Emission Color'])
                shade.inputs['Emission Strength'].default_value = 1
            else:
                tint = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
                tint.data.foreach_set('color', [q for c in layer.tint for q in (*c, 1)])
                mix, vc = nodes.new('ShaderNodeMix'), nodes.new('ShaderNodeVertexColor')
                mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
                mix.inputs['Factor'].default_value = 1
                vc.layer_name = 'Color'
                link(tex.outputs['Color'], mix.inputs[6])
                link(vc.outputs['Color'], mix.inputs[7])
                link(mix.outputs[2], shade.inputs['Base Color'])
            mesh.materials.append(mat)
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(layer.name, mesh))
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    path = Path(sys.argv[sys.argv.index('--')+1])
    with tempfile.TemporaryDirectory() as temp:
        raw = Path(temp)/'SFC.glb'
        build(raw)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', path,
                        '-cc', '-km', '-vpi', '-vp', '15', '-vt', '14', '-vn', '8'], check=True)
