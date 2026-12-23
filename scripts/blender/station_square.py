"""Seoul Square. Run node scripts/gen-seoul-station-plaza.mjs --square-only.
Blender 4.3, Pillow, DejaVu Sans Bold and gltfpack. The stock walls, walk
surface, shops, entrance behaviour and roof collision remain in the chunk.

Station photographs, specifications and plan in docs/seoul-square.md.
Only the west elevation receives the original light work. The LED pitch,
tile colours, office occupancy and lobby details are visual estimates.
"""
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

OUT = Path("public/models/heroes/seoul-square.glb")
BAYS, SIDES = 50, 6
W, H = (BAYS + SIDES) * 16, 480
TILE_SIZE = 192, 156
TOP, BELT, FOOT = 77.5, 10.35, 4.66


def lights():
    """Evening crossing, an original paper bird and its wake on the Han."""
    picture = Image.new('RGB', (3 * BAYS, 280))
    brush = ImageDraw.Draw(picture)

    def shape(color, *points):
        brush.polygon([(x, round(y*2.8)) for x, y in points], fill='#'+color)

    def stroke(x, y, w, color, height=1):
        y = round(y*2.8)
        brush.rectangle((x, y, x+w-1, y+height-1), '#'+color)

    # A disc shaded to coral, behind two folded lapis and ivory wings.
    for y in range(28, 149):
        w = int(math.sqrt(max(0, 22**2 - ((y-88)/2.8)**2)))
        if w:
            stroke(95-w, y/2.8, w*2, ['ffbd70','ff894a','e3534c','ad354e'][(y-28)//31])
    shape('316bd2', (49, 11), (91, 47), (85, 58), (68, 55))
    shape('7cdfea', (49, 11), (76, 43), (86, 58), (70, 55))
    shape('64b4ee', (15, 64), (63, 43), (80, 55))
    shape('e6fffb', (15, 64), (67, 53), (83, 59))
    shape('fff3c7', (14, 25), (74, 42), (88, 58), (59, 53))
    shape('bfdbe9', (14, 25), (74, 42), (86, 54))
    shape('66b6e4', (14, 25), (59, 53), (78, 61))
    shape('2570c8', (48, 58), (73, 48), (92, 51), (78, 62))
    shape('70d4ec', (68, 51), (80, 62), (95, 53))
    shape('fff8da', (79, 62), (111, 28), (116, 30), (95, 58))
    shape('e6d4c9', (95, 58), (116, 30), (101, 55))
    shape('fff8db', (111, 28), (133, 36), (115, 34))
    shape('e7835f', (115, 34), (133, 36), (116, 37))
    for x, y in [(34, 15), (80, 9), (24, 46), (123, 21), (129, 56), (110, 61)]:
        stroke(x-1, y, 3, 'fcc97d', 2)
        stroke(x, y-1, 1, 'ffedbd', 8)
    for i, (x, y, w) in enumerate([(7,70,86), (98,69,42), (31,73,57), (106,73,21),
                                   (46,78,23), (20,84,31), (112,81,24), (55,88,19),
                                   (78,83,12), (36,92,14), (103,90,8)]):
        stroke(x, y, w, '2a83bb' if i % 2 else '56d6dd', 3)
    for i, w in enumerate([32, 26, 19, 11, 18, 10, 5]):
        stroke(95-w//2+(i % 3-1)*3, 71+i*3.6, w, 'ffb558' if i % 2 else 'e15c44', 4)
    return picture


def office(d, n):
    art = lights()
    for i in range(BAYS + SIDES):
        x = i * 16
        for j in range(20):
            y = j * 14
            k = (i*13 + j*17 + (i*j % 29)) % 47
            # Roller blinds, the shadowed ceramic spandrel and the inner frame.
            d.rectangle((x, y, x+15, y+13), '#492e24')
            d.rectangle((x+3, y, x+12, y+13), '#202329')
            glass = ['#606862', '#575f5d', '#49585c', '#3c494d'][j//5]
            d.rectangle((x+5, y+1, x+10, y+8), glass)
            d.rectangle((x+4, y+9, x+11, y+13), '#6b4838')
            d.line((x+4, y+9, x+11, y+9), '#a87a5c')
            d.line((x+4, y+11, x+11, y+11), '#583b32')
            d.line((x+4, y+13, x+11, y+13), '#3e312c')
            d.line((x+10, y+1, x+10, y+8), '#77736a')
            if k < 9:
                d.rectangle((x+5, y+1, x+9, y+1+k//2), '#9d9887')
            if k < (12 if i >= BAYS else 2):
                n.rectangle((x+5, y+1, x+10, y+8), '#ce995d' if k % 3 else '#95b6c0')
                n.line((x+5, y+2, x+10, y+2), '#eee1b1')
        if i < BAYS:
            # Three diode tracks per opening, independent of the office lamps.
            for j in range(280):
                for k, shift in enumerate([4, 7, 10]):
                    c = art.getpixel((i*3+k, j))
                    if any(c):
                        n.line((x+shift, j, x+shift+1, j), c)


def clay(d, n):
    for i in range(8):
        x = i*32
        d.rectangle((x, 282, x+31, 347), '#a85939')
        for y in range(283, 348, 6):
            d.line((x, y, x+31, y), '#8d4b32')
        d.line((x, 282, x, 347), '#8e4c34')
        d.rectangle((x+10, 295, x+20, 334), '#6d351f')
        d.rectangle((x+11, 296, x+19, 334), '#1c2024')
        d.rectangle((x+13, 298, x+18, 332), '#465356' if i % 3 else '#7a807a')
        d.line((x+13, 298, x+13, 332), '#737676')
        d.line((x+11, 308, x+19, 308), '#242b2d', 2)
        d.line((x+10, 335, x+20, 335), '#da8956')
        if i in (3, 6):
            n.rectangle((x+13, 310, x+18, 332), '#b19d7c' if i == 3 else '#709695')


def lobby(d, n):
    # Each bay has a cut-stone pier, faceted light ceiling, sky reflection,
    # horizontal rails and streetside shadows. No painted tenant names.
    for i in range(4):
        x = i*72

        def rect(l, y, r, b, day, lamp=None):
            box = x+l, 350+y, x+r, 350+b
            d.rectangle(box, '#'+day)
            if lamp:
                n.rectangle(box, '#'+lamp)

        rect(0, 0, 71, 129, '1b2225')
        rect(6, 3, 69, 120, ['40505a','33454c','525c60','40505a'][i], '221f20')
        for u in range(7, 69, 10):
            for j in range(3):
                y = 6 + j*7
                warm = (u//10+j+i) % 3
                rect(u, y, u+8, y+5, '7b7768', ['966337','af8957','5a422d'][warm])
                tri = [(x+u, 350+y), (x+u+8, 350+y), (x+u+4, 355+y)]
                d.polygon(tri, '#cbc2aa')
                n.polygon(tri, ['#706051', '#cfb988', '#8c8272', '#ffe0a6'][i] if warm else '#8b6653')
        rect(6, 27, 69, 30, '253439', '141519')
        rect(6, 39, 69, 52, '4e5d5e', '574638')
        for u in (13, 33, 49):
            rect(u, 31, u+3, 52, '8e8776', ['514634', 'd9a564', '778084', 'ddb77a'][i])
            rect(u+4, 31, u+7, 52, '576061', '916649' if i % 2 else '483f35')
        if i == 3:
            # Reflective revolving leaves with curved brushed-steel shoes.
            rect(7, 64, 68, 118, '45545a', '5f4a37')
            rect(11, 68, 62, 115, '536268', '967355')
            for u in (14, 53):
                rect(u, 66, u+2, 117, '1c292c', '25201d')
                rect(u+3, 66, u+3, 117, 'b1b09f', 'b9946b')
            for y in (63, 111):
                d.arc((x+10, 350+y, x+61, 360+y), 0, 180, '#d6d4b8', 2)
                n.arc((x+10, 350+y, x+61, 360+y), 0, 180, '#ddb074', 2)
            for u in [20, 48]:
                rect(u, 70, u+2, 113, '819393', 'dcab70')
                rect(u+3, 70, u+8, 114, '485557', '76573b')
            rect(36, 68, 38, 117, '1a2328', '211f1f')
            rect(9, 90, 66, 91, 'ced1c3', 'c3ab87')
        else:
            rect(6, 65, 69, 118, '485557', ['352e26', '695035', '4a4842'][i])
            rect(7, 77, 69, 89, '657275', '856641' if i == 1 else '453328')
            if i == 1:
                for u in (11, 29, 49):
                    rect(u, 69, u+7, 91, '8b938d', 'bf8758')
                    rect(u+3, 65, u+4, 75, '37434a', '413328')
                    rect(u+1, 75, u+6, 78, 'c7baa0', 'f4d68e')
                    rect(u, 92, u+12, 97, '263337', '292120')
                    rect(u+4, 98, u+5, 109, '252f32', '221d1f')
            elif i == 2:
                for u in (12, 34, 49):
                    rect(u, 67, u+10, 108, '818c89', '989278')
                    rect(u, 70, u+2, 108, '5b686c', '6f695b')
                for y in [73, 86, 99]:
                    rect(7, y, 65, y+1, '242c33', '241f20')
                    rect(7, y+2, 65, y+2, '9da399', 'c8c1a8')
            else:
                for u in (15, 38):
                    rect(u, 66, u+6, 109, '364754', '26222a')
                    rect(u+7, 66, u+8, 109, '848c83', '655a4c')
                rect(7, 93, 67, 104, '253137', '141419')
            rect(7, 113, 68, 118, '58605f', '49362b')
        for u in (6, 66) if i == 3 else (6, 25, 46, 66):
            rect(u, 3, u+1, 120, '1c2528', '0d0d10')
            rect(u+2, 3, u+2, 120, '7d7d74', '504335')
        rect(5, 53, 70, 64, '293338', '121314')
        rect(0, 0, 4, 125, 'c1bba7', '574336')
        rect(4, 0, 5, 125, '6b675d', '392d25')
        rect(0, 125, 71, 129, '544f48', '130f0e')


def tiles():
    # Sixteen courses in an approximately 4.8 m repeat. The long coordinate runs up
    # the pier. Two subtle clay tones keep the slots distinct from a block
    # of dark windows. Joint width and ceramic pitch are visual estimates.
    w, h = TILE_SIZE
    image = Image.new('RGB', TILE_SIZE)
    d = ImageDraw.Draw(image)
    for y, tone in [(0, '#bc7e59'), (40, '#b67954')]:
        d.rectangle((0, y, w-1, y+39), tone)
        for x in range(0, w, 12):
            d.line((x, y, x, y+39), '#8a543d')
            d.line((x+1, y, x+1, y+39), '#d2976c')
        d.line((0, y+19, w-1, y+19), '#915a40')
        d.line((0, y+20, w-1, y+20), '#cb8e65')

    trim = ['#ad6541', '#59372d', '#e0b088', '#352e27', '#cfa37a', '#b77951', '#c4bba7', '#754532']
    for i, color in enumerate(trim):
        d.rectangle((24*i, 80, 24*i+23, 99), color)
    d.rectangle((0, 100, w-1, 119), '#573625')
    for x in range(0, w, 8):
        d.line((x, 100, x, 119), '#ce8b60', 4)

    # Six courses of coping wrap the slab above the last office floor.
    d.rectangle((0, 120, w-1, h-1), '#b97c57')
    for y in range(120, h, 6):
        d.line((0, y, w-1, y), '#925e43')
        d.line((0, y+1, w-1, y+1), '#cf956c')
    for x in range(0, w, 8):
        d.line((x, 120, x, h-1), '#925e43')
    return image


def atlases(folder):
    day = Image.new('RGB', (W, H), '#884f32')
    night = Image.new('RGB', (W, H))
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    office(d, n)
    clay(d, n)
    lobby(d, n)
    d.rectangle((438, 284, 690, 325), '#90573e')
    font = ImageFont.truetype('DejaVuSans-Bold.ttf', 24)
    for brush, color in [(d, '#fff3da'), (n, '#fff2d8')]:
        brush.text((562, 305), 'SEOUL SQUARE', fill=color, font=font, anchor='mm')
    d.rectangle((536, 335, 559, 364), '#cfa37a')
    n.rectangle((536, 335, 559, 364), '#ffd59a')
    tiles().save(folder/'ceramic.png', optimize=True)
    for im, name in [(day, 'panes'), (night, 'crossing')]:
        im.convert('P', palette=Image.Palette.ADAPTIVE, colors=48).save(folder/(name+'.png'), optimize=True)


def swatch(i):
    x = 12+24*i
    return x, 90, x, 90


class Batch:
    def __init__(self, w=W, h=H):
        self.w, self.h = w, h
        self.xyz, self.uv = [], []

    def quad(self, pts, rect):
        l, top, r, bottom = rect
        self.xyz.extend(pts)
        self.uv.extend((x/self.w, 1-y/self.h) for x, y in [(l,bottom), (r,bottom), (r,top), (l,top)])

    def create(self, name, folder, lit):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz, [], [(i, i+1, i+2, i+3) for i in range(0, len(self.xyz), 4)])
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        nodes = mat.node_tree.nodes
        p = nodes['Principled BSDF']
        layer = mesh.uv_layers.new()
        for uv, item in zip(self.uv, layer.data):
            item.uv = uv
        for tex, socket in [('panes' if lit else 'ceramic', 'Base Color'), ('crossing', 'Emission Color')]:
            if not lit and tex == 'crossing':
                continue
            n = nodes.new('ShaderNodeTexImage')
            n.image = bpy.data.images.load(str(folder/(tex+'.png')), check_existing=True)
            mat.node_tree.links.new(n.outputs['Color'], p.inputs[socket])
        if lit:
            mat['receiveShadow'] = True
            p.inputs['Emission Strength'].default_value = 1
            p.inputs['Metallic'].default_value = .22
        p.inputs['Roughness'].default_value = .29 if lit else .78


def joint(a, b, c):
    # Distance to the shared mitre per unit of relief.
    u, v = b[0]-a[0], b[1]-a[1]
    x, z = c[0]-b[0], c[1]-b[1]
    return (v*x-u*z)/(math.hypot(u, v)*math.hypot(x, z)+u*x+v*z)


def elevation(a, b, bays, glass, stone, grade, start, end, side=None):
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    w = math.hypot(dx, dz)
    dx, dz = dx/w, dz/w
    step = (w-1.68)/bays

    def point(u, y, relief):
        return x+dx*u-dz*relief, -z-dz*u-dx*relief, y

    def panel(l, r, y, h, d):
        return [point(l, y, d), point(r, y, d), point(r, h, d), point(l, h, d)]

    def box(l, r, y, h, d, color, base=.07, edges=(0,)):
        q, p = panel(l, r, y, h, d), panel(l, r, y, h, base)
        stone.quad(q, swatch(color))
        for j in edges:
            k = (j+1) % 4
            stone.quad([p[j], p[k], q[k], q[j]], swatch(2 if j == 2 else 1))

    def belt(y, h, d, color, base=.07, cap=None):
        # Both elevations use the same bisector at every depth. A square
        # return at both ends leaves two faces on top of each other.
        def line(v, r):
            return [point(-start*r, v, r), point(w+end*r, v, r)]

        low, high = line(y, d), line(h, d)
        stone.quad(low+high[::-1], (0, 121, 16*w, 155) if y == TOP else swatch(color))
        stone.quad(line(y, base)+low[::-1], swatch(1))
        if cap is not None:
            stone.quad(line(h, cap)[::-1]+high, swatch(2))

    # Deep ceramic returns, with continuous sill and head flashing closing
    # all three elevations. The crown remains below the physical roof.
    reveals = [[], []]
    for i in range(bays+1):
        u = .84+i*step
        l = u-.25*step if i else -.35*start
        r = u+.25*step if i < bays else w+.35*end
        q, p = panel(l, r, BELT, TOP, .35), panel(l, r, BELT, TOP, .125)
        row = 40*(i % 2)
        stone.quad(q[1:]+q[:1], (0, row+1, 14*TILE_SIZE[0], row+39))
        for j, k in [(1, 2), (3, 0)]:
            if (j == 3 and i == 0 and start) or (j == 1 and i == bays and end):
                continue
            reveals[j//2].append([p[j], p[k], q[k], q[j]])
    # Pack adjacent returns of the same orientation together.
    for run in reveals:
        for reveal in run:
            stone.quad(reveal, swatch(7))
    if grade:
        # Fold the west media surface at each floor. Each band owns its
        # image rows, with no second pane behind the recessed spandrel.
        l, r = .84, w-.84
        pitch = (TOP-BELT)/20
        span = 16*BAYS
        shelves = []
        for j in range(20):
            y, sill = TOP-(j+1)*pitch, TOP-(j+9/14)*pitch
            q = panel(l, r, y, sill, .16)
            p = panel(l, r, y, sill, .132)
            shelves.append((q, p, 14*j))
            glass.quad(q, (0, 14*j+9.1, span, 14*j+13.9))
        for j in range(20):
            window = panel(l, r, TOP-(j+9/14)*pitch, TOP-j*pitch, .132)
            glass.quad(window, (0, 14*j+.1, span, 14*j+9.1))
        for q, p, t in shelves:
            glass.quad([q[3], q[2], p[2], p[3]], (0, t+9.1, span, t+9.5))
        # The last underside is already closed by the continuous belt.
        for q, p, t in shelves[:-1]:
            glass.quad([p[0], p[1], q[1], q[0]], (0, t+13.5, span, t+13.9))
    else:
        for first in range(0, bays, SIDES):
            size = min(bays-first, SIDES)
            l = .84+first*step
            glass.quad(panel(l, l+size*step, BELT, TOP, .132), (16*BAYS, .1, 16*(BAYS+size), 279.8))
    belt(TOP, 79.42, .36, 5)
    belt(79.42, 79.73, .46, 2, .36, -.008)
    belt(9.53, 10.17, .39, 0)
    belt(10.17, BELT, .45, 2, .39, .125)
    belt(FOOT, FOOT+.12, .23, 2, -.008, .125)
    for first in range(0, bays, 8):
        size = min(8, bays-first)
        l, r = w*first/bays, w*(first+size)/bays
        left = l if first else -.144*start
        right = r if first+size < bays else w+.144*end
        glass.quad(panel(left, right, FOOT, 9.53, .144), (0, 282, 32*size, 348))
        if grade:
            glass.quad(panel(l, r, -.16, FOOT, .083), (0, 282, 32*size, 348))
    if side:
        # The second band turns onto the northern street. Leave a clear gap
        # before the first of the two existing tenant signs at the far end.
        limit = w*8/bays
        for j in range(8, bays):
            l, r = w*j/bays, w*(j+1)/bays
            c = 36*(j%2)
            glass.quad([point(l, side[j]+.045, .055), point(r, side[j+1]+.045, .055),
                        point(r, -.16, .055), point(l, -.16, .055)], (c, 414, c+36, 479))
        for first in (8, 16):
            stop = min(first+8, bays)
            glass.quad(panel(w*first/bays, w*stop/bays, -.16, FOOT, .083),
                       (0, 282, 32*(stop-first), 348))
        stone.quad([point(t, -.16, d) for t, d in [(limit,.055),(w,.055),(w,.083),(limit,.083)]], swatch(3))
        box(limit, limit+.22, side[8]+.04, FOOT, .092, 6, .012, (1, 3))
        box(w-.22, w+.092*end, side[-1]+.04, FOOT, .092, 6, .012, (3,))
    if not grade:
        return
    box(-.092*start, .22, grade[0]+.04, FOOT, .092, 6, .012, (1,))

    # Central crown louvres and the two word labels on the west face.
    for i in range(2):
        u = w/2+(i-1)*34
        stone.quad(panel(u, u+34, 77.93, 79.26, .395), (1, 102, 137, 117))
    for l, r, y, h, depth in [(w-12, w-1, 77.91, 79.40, .42), (w/2-3.5, w/2+3.5, 9.45, 10.31, .46)]:
        glass.quad(panel(l, r, y, h, depth), (451, 291, 673, 318))

    # The live sign strip stops at the three stone door piers. Keep the
    # unlettered opening glazed from the head of each drum to the canopy.
    for l, r in [(0, w*12/25), (w*14/25, w)]:
        stone.quad(panel(l, r, -4.39, -3.46, .015), swatch(3))
        for y, back, front in [(-4.39, .055, .015), (-3.46, .015, .055)]:
            stone.quad([point(l, y, back), point(r, y, back), point(r, y, front), point(l, y, front)], swatch(3))
    stone.quad([point(t, -.16, d) for t, d in [(0,.055),(w,.055),(w,.083),(0,.083)]], swatch(3))

    def edge(j, t, depth, door):
        dist = w*(j+t)/50
        low = grade[j]*(1-t)+grade[j+1]*t+.03
        if door:
            # Wrap the steel head over the revolving glass. Its return
            # meets the recessed sign belt without covering any lettering.
            return (point(dist, low, depth), point(dist, -4.57, depth),
                    point(dist, -4.39, depth+.012), point(dist, -4.39, .055))
        return point(dist, low, depth), point(dist, -4.39, depth)

    for i in range(25):
        door = i in (12, 13)
        u = (3 if door else (0, 1, 1, 2, 2, 0, 1, 0)[i % 8])*72
        left, right = w*i/25, w*(i+1)/25
        glass.quad(panel(left, right, -4.39 if door else -3.46, -.16, .055), (u, 350, u+72, 405))
        for j in range(i*2, i*2+2):
            # The curved glass drums stay inside the player's collision radius.
            profile = [.055, .14, .17] if door else [.055, .055]
            if j % 2:
                profile.reverse()
            n, v = len(profile)-1, u+36*(j % 2)
            for k, (d0, d1) in enumerate(zip(profile, profile[1:])):
                a0, a1, *left = edge(j, k/n, d0, door)
                b0, b1, *right = edge(j, (k+1)/n, d1, door)
                glass.quad([a0, b0, b1, a1], (v+k*36/n, 418 if door else 414, v+(k+1)*36/n, 479))
                if door:
                    # The brushed metal handrail supplies the head's finish at night.
                    glass.quad([a1, b1, right[0], left[0]], (242, 441, 242, 441))
                    stone.quad([left[0], right[0], right[1], left[1]], swatch(1))

    # These three exposed piers stand between the existing sign groups.
    for i in [12, 13, 14]:
        u = w*i/25
        box(u, u+.25, grade[2*i]+.04, -.42, .092, 6, .014, (1, 3))

    # Folded soffit with a slim line of light on the bronze fascia.
    l, r = w*11.5/25, w*14.5/25
    box(l, r, -.41, -.16, 1.35, 1, .04, (0, 1, 2, 3))
    glass.quad(panel(l+.12, r-.12, -.34, -.28, 1.362), (548, 350, 548, 350))
    for i in range(3):
        a, b = l+(r-l)*i/3, l+(r-l)*(i+1)/3
        glass.quad([point(a, -.42, .09), point(b, -.42, .09), point(b, -.42, 1.31),
                    point(a, -.42, 1.31)], (7, 355, 68, 377))


def build():
    pts, (grade, side) = map(json.loads, sys.argv[sys.argv.index('--')+1:])
    assert len(pts) == 37 and pts[0][1] - pts[1][1] > 100
    assert len(grade) == 51 and -10 < min(grade) <= max(grade) < -5
    assert len(side) == 20 and -7 < min(side) <= max(side[8:]) < -2
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass, stone = Batch(), Batch(*TILE_SIZE)
    north, south = joint(pts[2], pts[1], pts[0]), joint(pts[1], pts[0], pts[-1])
    elevation(pts[1], pts[0], BAYS, glass, stone, grade, north, south)
    elevation(pts[2], pts[1], 19, glass, stone, None, 0, north, side)
    elevation(pts[0], pts[-1], 19, glass, stone, None, south, 0)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        atlases(folder)
        glass.create('Seoul Square | glass', folder, True)
        stone.create('Seoul Square | clay', folder, False)
        raw = folder/'square.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_extras=True, export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', OUT, '-cc', '-vp', '15', '-vt', '11', '-ke'], check=True)
        print('Seoul Square', OUT.stat().st_size, 'bytes,', (len(stone.xyz)+len(glass.xyz))//2, 'triangles')


build()
