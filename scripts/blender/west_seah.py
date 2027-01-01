"""SeAH Tower, Hapjeong, Mapo-gu. Inline model on c_-12_3 building 148.

Run at repository root with Blender 4.3, Pillow and Node:
  nice -n 12 blender -b -t 1 --python-exit-code 1 -P scripts/blender/west_seah.py -- raw.glb
  cp raw.glb hapjeong-seah-tower.glb
  node scripts/compress-heroes.mjs hapjeong-seah-tower.glb
The Blender step also writes a local upper-storey coll.json beside raw.glb.

Visual references inspected December 2026. Images inform geometry and colour
only. No downloaded images, ads, company marks or cutouts in the model.
  https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575
  https://www.gsenc.com/FileUpload/Business_New/0112XI_Skd1Arr3.jpg
    GS E&C, completed June 2012. Site plan, orientation, roof garden, offsets.
    Registering the centres of 101,102,103 on the three apartment footprints
    gives 0.6271 m/pixel and a clockwise 78.05 degree plan angle. The offices
    rise from the northwest third of the existing 12 m podium.
  https://www.seah.co.kr/resources/images/about/history/history_2013_01.png
    SeAH January 2013 history entry. Street corner view, dark return, high
    projecting planes, stepped crown, deep notch and pale metallic veil.
  https://commons.wikimedia.org/wiki/File:Hapjeong,_Seoul_(2).jpg
    October 2020 station approach. Two glazed boxes, approximately eleven
    rows and twelve lights across, two exposed cylindrical supports below
    each, narrow dark slot between two concrete blades, bronze podium mesh.
  https://www.jerde.com/projects/7849/mecenatpolis
    Undated courtyard and aerial views. Mesh underside, tall grey core,
    narrow dark openings, double-height lobby, pale columns and curved glass.
  https://commons.wikimedia.org/wiki/File:Seoul_Cityscape_From_the_Sky_Park_(6907573433).jpg
    February 2012 skyline to the west. Dark and reflective vertical halves.
  https://www.openstreetmap.org/way/299640449 (OSM contributors, ODbL)
  https://skyscraperpage.com/cities/?buildingID=84423
  https://www.skyscrapercenter.com/building/seogyo-xi-west-valley-office-tower/12878
    164 m, 32 levels per OSM and SkyscraperPage. CTBUH lists 34 levels.
    The centre of the OSM building is 32 m east of the game building centroid.
    Only the height and floor count are used. The podium remains the existing
    chunk. The tower uses the measured site-plan transform within that podium.

Reconstruction assumptions include exact recess depths, hidden faces, roof
machinery, planting, entrance arrangement, ceiling heights and night lights.
Retail glass follows the street grade. The west lobby follows the pedestrian
marker in the GS plan with a 3 m northward shift to leave room for the
existing shop in bake_-6_1 slot 18. The north corner clears building 141. Its Korean lettering simply means office building.
No changes to chunk collision or street furniture. Local axes in metres.
"""
import json
from math import cos, sin, hypot, pi
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw


SIZE = 1024
WALL = 'Hapjeong_stone_and_alloy'
GLASS = 'Hapjeong_occupied_glow'
UV = {}
PODIUM = 12.
PITCH = 5.
Y_OFF = -.3151
# Centre of plan (343,251) in game metres relative to the chunk vertex mean.
CX, CZ = .13125, -7.15310
SN = .2070005
CS = (1 - SN*SN)**.5


def world(x, z):
    return CX + CS*x + SN*z, CZ - SN*x + CS*z


def footprint():
    script = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const block = decodeChunk(readFileSync('public/chunks/c_-12_3.bin'));
    const b = block.buildings[148];
    if (b.h !== 12 || b.pts.length !== 20) throw Error('SeAH podium changed');
    console.log(JSON.stringify([...b.pts]));
    """
    pts = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script]))
    cx, cz = sum(pts[::2])/10, sum(pts[1::2])/10
    assert abs(cx+5692.45) < .01 and abs(cz-1807.49) < .01
    return [(CS*x-SN*z, SN*x+CS*z)
            for x, z in ((u-cx-CX, v-cz-CZ) for u, v in zip(pts[::2], pts[1::2]))]


def atlas():
    """Two aligned, indexed images. sRGB day colour and additive night light."""
    rng = random.Random(201206)
    day, night = Image.new('RGB', (SIZE, SIZE), '#354450'), Image.new('RGB', (SIZE, SIZE))
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)

    def rgb(c):
        return '#'+c if isinstance(c, str) else c

    def r(x, y, w, h, color, lit=None):
        rect = x, y, x+w-1, y+h-1
        d.rectangle(rect, rgb(color))
        if lit is not None:
            n.rectangle(rect, rgb(lit))

    def tone(c, k):
        return tuple(min(255, max(0, a+k)) for a in c)

    # Three different sky reflections and a recessed dark return. The short
    # stepped kick panel and alternating operable hopper follow the east stack.
    for variant, base in enumerate(((155, 180, 200), (119, 153, 184),
                                    (69, 117, 146), (39, 70, 90))):
        x0 = 9+variant*256
        mullion = ['48596b', '34485a', '243e51', '152932'][variant]
        seam = ['7898af', '6686a2', '36647b', '193747'][variant]
        for row in range(6):
            y = 9+row*56
            screen = rng.randrange(12)
            lo = (row*5 + variant*3) % 12
            hi = min(14, lo + rng.randrange(3, 10))
            lamp = ('d6cab2', 'e9e1c6', 'baac92', 'b1baaf', 'c5c2aa')[row % 5]
            for bay in range(14):
                x = x0+17*bay
                sky = tone(base, 7*((bay*3+screen) % 5-2) + 5*(row-3))
                hot = lo <= bay < hi and row != 3
                light = ('534535', '624f36', '384244', '514236')[row % 4] if hot else '030708'
                r(x, y, 17, 56, mullion, '000000')
                r(x+1, y+1, 16, 53, sky, light)
                r(x+1, y+1, 16, 9, tone(sky, -14), '020507')
                r(x+2, y+3, 14, 5, tone(sky, -4), '060a0f')
                r(x, y+10, 17, 1, seam, '000000')
                r(x+1, y+11, 1, 40, tone(sky, 20), '0a0b09')
                r(x+14, y+12, 2, 36, tone(sky, -11), '101318')
                r(x+1, y+50, 16, 4, tone(sky, -14), '040808')
                if bay % 2:
                    r(x+1, y+42, 16, 1, mullion, '040607')
                    r(x+2, y+43, 14, 5, tone(sky, -20), '091019')
                    r(x+2, y+48, 14, 2, seam, '010304')
                if (bay, row) in ((3, 1), (11, 4)) and variant < 3:
                    r(x+1, y+42, 16, 7, '18212c', '000000')
                    r(x+1, y+41, 16, 2, 'c8d4d7')
                if (bay+row*5+variant) % 11 == 6:
                    for v in range(14, 32, 3):
                        r(x+2, y+v, 14, 1, tone(sky, 12), '332c25' if hot else '03060a')
                if hot:
                    # Lights above a shadowed sill and thin internal dividers.
                    for t, w in ((14, 2), (20, 1)):
                        r(x+2, y+t, 14, w, tone(sky, 14), lamp)
                    r(x+2, y+36, 14, 7, tone(sky, -5), '262622')
                    if bay % 3:
                        r(x+5, y+33, 7, 4, tone(sky, -4), '131615')
                    else:
                        r(x+12, y+18, 1, 24, seam, '090a09')
                r(x, y+54, 17, 1, seam, '000000')
                r(x, y+55, 17, 1, tone(base, 11), '020202')

    # Mechanical cladding, fluted plant screens and the two faces of the core.
    for k, (x, col) in enumerate(((8, (137, 133, 130)), (264, (154, 155, 146)))):
        r(x-1, 359, 242, 162, '514c48')
        for i in range(12):
            for j in range(8):
                a, b = x+20*i, 360+20*j
                c = tone(col, rng.choice([-5, -2, 1, 3]))
                r(a, b, 19, 19, c)
                r(a, b, 19, 1, tone(c, 12))
                r(a+1, b+1, 1, 18, tone(c, 5))
                r(a+19, b+1, 1, 18, tone(c, -17))
                r(a, b+19, 20, 1, tone(c, -13))
        UV['core'+str(k)] = (x, 360, x+240, 520)
    UV['louvre'] = (526, 360, 660, 520)
    UV['soffit'] = (681, 360, 808, 520)
    UV['paving'] = (825, 360, 1016, 520)
    for y in range(356, 524, 5):
        r(522, y, 142, 5, '24303a')
        r(522, y, 142, 2, '707b80')
        r(522, y, 142, 1, '93a0a2')
    for x in range(675, 815, 16):
        for y in range(352, 524, 16):
            r(x, y, 16, 16, '393a38')
            r(x, y, 15, 15, '6e6357')
            r(x, y, 15, 1, '8c8273')
            if (x-675) % 48 == 16 and (y-352) % 48 == 16:
                r(x+6, y+6, 4, 4, 'fff7e2', 'fff1d3')
    for x in range(820, 1024, 16):
        for y in range(356, 524, 16):
            r(x, y, 16, 16, '52575b')
            r(x, y, 15, 15, tone((128, 130, 128), rng.choice([-9, -2, 3, 5])))

    # Three storefront/back-of-glass scenes. Daytime reflection band above
    # a reception desk, vertical oak slats, ceiling slits and indoor planting.
    for k, x in enumerate((10, 348, 686)):
        UV['foyer'+str(k)] = x, 542, x+324, 750
        r(x-3, 539, 330, 214, '25323a', '443424')
        r(x, 546, 324, 56, '546370', '79634a')
        for i in range(8):
            a = x+i*41
            r(a+3, 548, 33, 2, 'c6bfa9', 'ffe8bc')
            r(a+5, 568, 27, 2, '999c94', 'ead6ae')
            r(a+8, 582, 23, 1, '77868c', 'af9775')
        r(x, 594, 324, 4, '364552', '241e1c')
        r(x, 598, 324, 102, '304657', '7e6445')
        for a in range(x+3, x+324, 9):
            r(a, 600, 2, 98, '3d515e', '9d774c')
        a = x + (189 if k == 1 else 36)
        r(a, 598, 96, 104, '705949', '987450')
        for i in range(15):
            r(a+3+6*i, 598, 2, 103, '433a36', '67472b')
            r(a+5+6*i, 598, 1, 103, '957860', 'b48e5d')
        r(x, 700, 324, 45, '65727a', '765d41')
        for j in range(6):
            r(x, 701+j*(j+2), 324, 1, '4a5762', '483722')
        for i in range(4):
            a = x+81*i
            r(a+3, 599, 3, 100, '243441', '493621')
            r(a+12, 599, 2, 33, '465260', '46331d')
            r(a+6, 630, 14, 5, 'f8deab', 'ffebbf')
        a = x+(104 if k == 0 else 52)
        r(a, 672, 142, 34, '514c4b', '35251c')
        r(a+3, 676, 136, 25, '6e6155', '684e33')
        r(a, 672, 142, 2, 'dbd3c1', 'fce7b4')
        r(a+2, 701, 138, 2, 'a79379', 'b68f56')
        for i in range(2):
            r(a+28+77*i, 662, 17, 10, '29323c', '191714')
        for a in (x+28, x+292):
            r(a-6, 677, 13, 25, '7c796c', '584537')
            r(a, 636, 2, 41, '263936', '211d13')
            for i in range(24):
                u = a+rng.randint(-16, 16)
                v = rng.randint(627, 670)
                d.ellipse((u-4, v-4, u+4, v+4), '#3b5148')
                n.ellipse((u-4, v-4, u+4, v+4), '#30301d')
        if k == 1:
            # Long, shadowed destination lobby beyond the secondary doors.
            r(x, 596, 324, 114, '394e5c', '625346')
            for j in range(6):
                a = x + 54*j
                r(a+2, 599, 49, 108, '48606f', '897359')
                r(a+4, 602, 46, 102, '374e5d', '564330')
                r(a+5, 603, 44, 3, 'bac5c3', 'e4cdaa')
                r(a+6, 608, 41, 65, '586b75', 'a38c6d')
                r(a+8, 636, 37, 37, '4d5d64', '685649')
                for t in (8, 15, 24, 37):
                    y = 648 + (t * j + 3) % 22
                    r(a+t, y, 6, 675-y, '334953', '352a25')
            r(x, 679, 324, 5, '233541', '403025')
            for t in (8, 302):
                r(x+t, 596, 11, 114, '696050', 'ce9660')
                r(x+t+1, 597, 2, 108, 'efdbb6', 'ffe8bc')
            for t in (108, 213):
                r(x+t, 565, 2, 66, '253541', '483227')
                r(x+t-13, 630, 28, 4, 'b5a390', 'efc88e')
                r(x+t-18, 634, 38, 3, 'e7ddd0', 'ffeac4')
        if k == 2:
            # Frosted band, horizontal shelf lights and different shop shutters.
            r(x, 596, 324, 124, '263946', '282729')
            for j in range(3):
                a = x+108*j+6
                r(a, 605, 95, 79, '3c515a', '484440')
                for t in range(608, 690, 14):
                    r(a+1, t, 94, 2, '758b93', '917f5e')
                    for u in range(a+5, a+86, 11):
                        h = rng.randint(3, 9)
                        r(u, t+14-h, 7, h, '2b3e4a', '29282a')
                r(a+2, 693, 90, 15, '3c515a', '524637')
            r(x, 620, 324, 21, '526877', '564e44')
            r(x, 621, 324, 2, '74818a', '837966')
            r(x+126, 631, 72, 54, '263741', '332c26')
            for i in range(7):
                r(x+130, 635+i*5, 48+(15*i % 13), 2, '7f8280', '948365')
        for i in range(6):
            a = x+54*i
            r(a, 543, 2, 199, '192633', '251f19')
            r(a+2, 543, 1, 199, '8699a2', '70644c')
            r(a+6, 602, 2, 61, '607481', '977856')
            r(a+9, 643, 35, 1, '83949b', '99785b')
        r(x, 739, 324, 6, '28323a', '181817')

    # Lightly perforated warm bronze screen on the podium. Alternate metal
    # courses, edge ribs, screw heads and an occasional backlit service slot.
    for k in range(4):
        a = 8+k*192
        UV['veil'+str(k)] = a, 765, a+180, 917
        for i in range(5):
            x = a+36*i
            for j in range(2):
                y = 765+76*j
                hue = tone((144, 130, 110), rng.randrange(-8, 10)+k*5)
                r(x, y, 36, 76, hue, '130f0c')
                r(x, y, 36, 2, tone(hue, 28), '42301d')
                r(x, y+2, 2, 73, tone(hue, 13), '1a1610')
                r(x+35, y+2, 1, 74, tone(hue, -15), '080604')
                for t in range(4, 74, 4):
                    if k == 3 and i in (1, 2) and 13 < t < 61:
                        r(x+3, y+t, 30, 2, tone(hue, -17), '513c26')
                    else:
                        r(x+3, y+t, 30, 1, tone(hue, -13), '0d0a08')
                    for u in range(5+t % 8//2, 33, 4):
                        r(x+u, y+t, 1, 1, tone(hue, -35))
    # Custom geometric Hangul, 업무동.
    UV['entry'] = 785, 769, 1017, 837
    r(781, 765, 240, 76, '2c343b', '08090a')

    def stroke(x, y, w, h):
        r(810+x, 782+y, w, h, 'f6e2ba', 'ffe8ba')
    for canvas, c in [(d, '#f6e2ba'), (n, '#ffe8ba')]:
        canvas.ellipse((811, 782, 831, 802), outline=c, width=3)
        canvas.ellipse((941, 810, 965, 826), outline=c, width=3)
    stroke(32, 0, 3, 23)
    stroke(23, 9, 9, 3)
    for u in (6, 33):
        stroke(u, 26, 3, 19)
    for v in (33, 42):
        stroke(6, v, 30, 3)
    for u in (67, 95):
        stroke(u, 1, 3, 17)
    for v in (1, 15):
        stroke(67, v, 31, 3)
    stroke(60, 24, 45, 3)
    stroke(81, 26, 3, 18)
    stroke(125, 0, 34, 3)
    stroke(125, 1, 3, 12)
    stroke(125, 12, 34, 3)
    stroke(141, 15, 3, 7)
    stroke(120, 21, 45, 3)
    UV['lawn'] = 786, 852, 1015, 917
    for x in range(781, 1022, 6):
        for y in range(849, 920, 6):
            r(x, y, 6, 6, tone((75, 96, 61), rng.choice([-9, -4, 3, 8])))

    palette = [
        ('shade', '1b2730'), ('recess', '19232b'), ('flank', '52616b'),
        ('steel', 'a9b5bd'), ('cap', 'd2d9df'), ('white', 'dadad3'),
        ('grey', '899095'), ('wall', 'a09e99'), ('rim', 'b5aca0'),
        ('bronze', '967858'), ('gold', 'c7a980'), ('frame', '354453'),
        ('rail', '567889'), ('blue', '435e74'), ('garden', '56634a'),
        ('edge', 'b0b0a8'), ('strip', 'e7ebee', 'c1cacf'),
        ('warm', 'ffefcc', 'ffe4af'), ('lantern', 'f6ead2', 'b7955f'),
        ('amber', 'c49e76', '886541'), ('vent', '29343d', '0e1b29'),
        ('light', 'ccdbde', '647d8c'), ('mirror', '6a8b9e', '15222b'),
        ('leaf', '576745'), ('gravel', '938a7e'), ('dark', '101820'),
        ('copper', '786049'), ('aluminium', '8295a4'), ('stone', 'babbb7'),
        ('frost', '789ca1', '435358'), ('juniper', '3e5341'), ('trim', '606e7d')
    ]
    for i, (name, *colors) in enumerate(palette):
        x, y = (i % 16)*64, 930+(i//16)*46
        r(x, y, 64, 46, *colors)
        UV[name] = x+28, y+20, x+36, y+26
    return day.quantize(colors=128), night.quantize(colors=64)


class Batch:
    """One texture pair per UV set, one draw per material."""
    def __init__(self, name):
        self.name = name
        self.coords, self.faces, self.uv = [], [], []

    def quad(self, points, tile, normal):
        a, b, c, _ = map(Vector, points)
        n = (b-a).cross(c-a)
        assert abs(n.dot(normal)) > 1e-6
        first = len(self.coords)
        order = list(range(first, first+4))
        self.faces.append(order if n.dot(normal) > 0 else order[::-1])
        for x, y, z in points:
            u, v = world(x, z)
            self.coords.append((u, -v, y))
        x, y, right, bottom = UV[tile] if isinstance(tile, str) else tile
        self.uv.extend(((u+.5)/SIZE, 1-(v+.5)/SIZE) for u, v in
                       ((x, bottom-1), (right-1, bottom-1), (right-1, y), (x, y)))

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
        p.inputs['Roughness'].default_value = .29 if self.name == GLASS else .58
        p.inputs['Metallic'].default_value = .21 if self.name == GLASS else .15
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
    """Axis-aligned tower construction in the rotated site-plan frame."""
    def __init__(self):
        self.wall = Batch(WALL)
        self.light = Batch(GLASS)
        self.collision = []

    def facade(self, a, b):
        return Elevation(a, b, self.wall, self.light)

    def block(self, x0, x1, z0, z1, low, high, color='shade',
              top='paving', soffit='shade', coll=False):
        assert x0 < x1 and z0 < z1 and low < high
        corners = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
        edges = [self.facade(a, b) for a, b in zip(corners, corners[1:]+corners[:1])]
        for e in edges:
            e.face(0., e.w, low, high, 0, color)
        s = edges[0]
        s.horizontal(0, s.w, high, z0-z1, 0, top)
        s.horizontal(0, s.w, low, z0-z1, 0, soffit, -1, soffit == 'soffit')
        if coll:
            # Loader applies yOff to the mesh only. coll.h includes it once.
            pts = [[round(v, 4) for v in world(*p)] for p in corners]
            self.collision.append({'pts': pts, 'h': round(high+Y_OFF, 4)})
        return edges  # south, east, north, west

    def column(self, x, z, radius, low, high, tile='white', count=12):
        p = [(x+radius*cos(2*pi*i/count), z-radius*sin(2*pi*i/count))
             for i in range(count)]
        for a, b in zip(p, p[1:]+p[:1]):
            e = self.facade(a, b)
            e.face(0., e.w, low, high, 0., tile)


def row(variant, level, bays, offset=0):
    assert 1 <= bays <= 14
    x = 9 + variant*256 + 17*(offset % (15-bays))
    y = 9 + (level % 6)*56
    return x, y, x+17*bays, y+56


def curtain(f, low, levels, variant, phase, bays=None, fins=False, bands=False):
    """Full-height pressure plates at the glass seams. Each row has a distinct
    night mask, but only two shared atlases are resident for the entire site."""
    w = f.w
    bays = bays or min(14, max(2, round(w/1.37)))
    high = low+levels*PITCH
    rng = random.Random(384+phase)
    pattern = [0, 1, 2, 3, 4, 5]
    for j in range(levels):
        y = low+j*PITCH
        if j % 6 == 0:
            rng.shuffle(pattern)
        r = pattern[j % 6]
        t = variant
        if j == 0 and levels > 8 and variant == 1:
            t += 1
        f.face(0, w, y, y+PITCH, .037, row(t, r, bays, phase+3*j), True)
        # Some floors use deep metal spandrels catching shadows in profile.
        if bands or j % 6 == 0:
            f.face(0, w, y, y+.12, .092, 'frame')
            f.horizontal(.11, w-.11, y+.036+.019*f.u.x, .032, .092, 'shade', -1)
        if j in (3, 8) and bays > 8 and variant < 2:
            a = w*((phase+7*j) % (bays-1))/bays
            b = a+w/bays
            # Pivoted vent leaves, with a shadow in the opening.
            f.face(a+.02, b-.02, y+.49, y+1.27, .059, 'dark')
            v = [(a, y+.55, .32), (b, y+.55, .32), (b, y+1.3, .069), (a, y+1.3, .069)]
            f.wall.quad([f.pt(*q) for q in v], 'flank', f.n)
            f.face(a, b, y+.49, y+.57, .324, 'frame')
    tint = 'steel' if variant == 0 else 'aluminium' if variant == 1 else 'rail'
    for i in range(bays+1):
        x = .052+(w-.104)*i/bays
        deep = fins or i in (0, bays)
        if deep:
            f.blade(x-.05, x+.05, low, high, .01, .16, tint)
        elif i % 2 == 0:
            f.face(x-.032, x+.032, low, high, .078, 'trim')
    f.face(0, w, high-.15, high, .085, tint)
    f.horizontal(.11, w-.11, high, 0., .098, tint)


def stone(f, low, high, variant=0, vents=False):
    """Tower core. Joint spacing remains close to 1 m on all four sides."""
    w = f.w
    count = max(1, round((high-low)/9.6))
    for i in range(count):
        y = low+(high-low)*i/count
        x, y0, u, v = UV['core'+str(variant)]
        f.face(0, w, y, low+(high-low)*(i+1)/count, .026,
               (x, y0, x+20*min(12, max(1, round(w/1.35))), v))
    for u in (.07, w-.07):
        f.blade(u-.065, u+.065, low, high, 0., .088, 'edge')
    if vents:
        for i in range(2):
            u = w*(.32+.35*i)
            for j in range(5, 31, 2):
                y = 2+j*PITCH
                if low < y < high-2:
                    f.face(u-.32, u+.32, y, y+1.3, .04, 'louvre')


def tower(a):
    # A deep central shadow caster behind the suspended glass. The four
    # occupied rows under the first box include the service/transfer floors.
    spine = a.block(-12.87, 9.82, -14.15, 8.74, 11.93, 156.5, coll=True)
    s, e, n, w = spine
    for i, (p, q) in enumerate([((-6.95, 8.74), (7.45, 8.74)),
                                ((9.82, 10.55), (9.82, -5.56))]):
        f = a.facade(p, q)
        for low, floors in ((12, 4), (87, 2)):
            curtain(f, low, floors, 3, 23+5*i+floors, bands=True)
            for j in range(1, floors):
                y = low+j*PITCH
                f.face(0, f.w, y-.21, y+.14, .139, 'trim')
                f.face(.44, f.w-.44, y-.11, y-.046, .146, 'light', True)
    # The southern recess has a broad dark return, the east one exposes
    # two white drums under each overhang, visible from the station.
    for level, (lo, hi) in enumerate(((32, 87), (97, 152))):
        deck = a.block(9.72, 14.98, -5.27, 10.45, lo, hi,
                       'recess', 'paving', 'soffit', coll=bool(level))
        curtain(deck[1], lo, 11, 0, 38+level, bays=12)
        for i in (0, 2):
            curtain(deck[i], lo, 11, 2, 11+3*i+level, bays=4)
        prism(deck[1], 0., deck[1].w, lo-.12, lo+.06, 0., .12,
              'frame', 'flank', 'shade', 'steel')
        for z in (-3.51, 8.41):
            base = 87 if level else 12
            a.column(13.26, z, .77, base, lo-.05, count=16)
            a.column(13.26, z, .865, lo-.28, lo, 'edge', 16)
            a.column(13.26, z, .848, base, base+.23, 'steel', 16)

        # South facing, a shallow lower box tucked behind a deeper head.
        wing = a.block(-6.86, 6.95, 8.45, 12.95 if level else 11.36,
                       lo, hi, 'recess', 'paving', 'soffit', coll=bool(level))
        curtain(wing[0], lo, 11, 0, 79-level, bays=10)
        for i in (1, 3):
            curtain(wing[i], lo, 11, 2, 84+i+level)
        if not level:
            for x in (-5.45, 5.74):
                a.column(x, 10.31, .51, 12., lo, 'edge')

    # Recessed guardrails and visible depth on the mid-level terraces.
    for p, q in [((14.62, 10.28), (14.62, -5.06)), ((-6.72, 11.18), (6.71, 11.18))]:
        f = a.facade(p, q)
        f.face(0, f.w, 87.03, 87.98, 0, 'rail')
        f.face(0, f.w, 87.88, 88., .052, 'steel')
        for i in range(11):
            x = .06+(f.w-.12)*i/10
            f.face(x-.044, x+.044, 87., 88., .074, 'cap')

    # The slim, near-black vertical corner continues above both curtain
    # walls. It is distinct from the narrower luminous south-east return.
    west = a.block(-12.0, -6.91, 7.89, 14.74, 11.94, 164., coll=True)
    for i, f in enumerate(west):
        if i != 2:
            curtain(f, 12, 30, 2, 29+i, fins=True, bands=True)
            f.face(0, f.w, 162., 163.8, .052, 'mirror', True)
            f.face(0, f.w, 163.75, 164., .085, 'steel')
    se = a.block(6.88, 11.32, 8.38, 15.9, 11.95, 147.2, coll=True)
    for i in (0, 1, 3):
        curtain(se[i], 12, 27, 1 if i == 0 else 3, 86+i, bands=True)
    for u in (-5.27, 10.45):
        f = a.facade((9.79, u), (14.95, u)) if u > 0 else a.facade((14.95, u), (9.79, u))
        f.face(0, f.w, 87, 87.2, .031, 'steel')
    # Full-height glazed west elevation, split into deep and pale halves.
    side = a.block(-15.48, -11.84, -15.8, 6.09, 11.96, 159., coll=True)
    for i in (0, 2):
        curtain(side[i], 12, 29, 2, 33+i, fins=True)
        side[i].face(0, side[i].w, 157, 159, .043, 'louvre')
    for i, (z0, z1) in enumerate(((-15.8, -4.3), (-4.3, 6.09))):
        f = a.facade((-15.48, z0), (-15.48, z1))
        curtain(f, 12., 29, 2 if i == 0 else 1, 97+i, fins=i == 1, bands=True)
        f.face(0, f.w, 157, 158.74, .042, 'louvre')
        f.face(0, f.w, 158.74, 159., .066, 'steel')
    f = a.facade((-12.87, 6.09), (-12.87, 8.74))
    curtain(f, 12., 28, 3, 101, bays=2)
    f.face(0, f.w, 152, 156.48, .057, 'louvre')
    back = a.facade((-2.86, -14.15), (-12.87, -14.15))
    curtain(back, 12., 28, 2, 113, fins=True)
    back.face(0, back.w, 152, 156.5, .05, 'louvre')


    # Two plan-offset masonry blades, narrow black mechanical slot between.
    core = a.block(-3.12, 12.64, -16.46, -4.91, 11.95, 155.93,
                   'frame', 'paving', coll=True)
    east = a.block(11.96, 14.45, -10.25, -5.43, 11.91, 154.4,
                   'flank', 'paving', coll=True)
    corner = a.block(12.03, 14.56, -16.38, -11.63, 11.96, 155.19,
                     'flank', 'paving', coll=True)
    for b in (east, corner):
        for i in (0, 1, 2):
            stone(b[i], 12., 154.4 if b is east else 155.19)
    slot = a.facade((12.64, -10.25), (12.64, -11.63))
    slot.face(0, slot.w, 12, 155.9, .035, 'louvre')
    stone(core[2], 12, 155.92, 1, vents=True)
    stone(core[3], 12, 155.92, 1)
    f = core[2]
    for t in (.141, .384, .83):
        x = f.w*t
        f.face(x-.38, x+.38, 12, 155.92, .068, 'flank')
        for j in range(28):
            y = 12+j*PITCH
            f.face(x-.36, x+.36, y+.22, y+4.91, .093, row(1, j*5, 1), True)
        f.blade(x-.53, x-.38, 12, 155.83, .01, .146, 'cap')

    # Raised head and roof plant. A step is visible both from Sky Park
    # and in the close street photographs. Ancillary equipment is inferred.
    head = a.block(-6.85, 9.2, 8.07, 12.93, 151.93, 157.9, 'frame', coll=True)
    for i in (0, 1, 3):
        f = head[i]
        curtain(f, 152, 1, 0, 77+i)
        f.face(0, f.w, 157, 157.87, .04, 'aluminium')
    roof = a.block(-10.68, .1, -8.2, 5.83, 156.46, 160.55, 'trim', coll=True)
    for f in roof:
        f.face(.24, f.w-.24, 157., 160.26, .036, 'louvre')
        f.face(0, f.w, 160.31, 160.54, .105, 'steel')
    for z in (-9., -4., 1.):
        a.block(2.8, 8.63, z, z+3.6, 156.48, 157.27, 'grey', 'louvre')
    # Thin evening reveal lights and metal caps. No corporate lettering.
    for b, y in ((west, 164.), (se, 147.2), (head, 157.9), (side, 159.)):
        for f in b:
            f.face(.11, f.w-.11, y-.24, y-.135, .18, 'light', True)
            f.horizontal(.11, f.w-.11, y, .002, .194, 'steel')


def door(f, mid, h, width=2.78, top=3.16, view=(420, 558, 539, 743)):
    """Double glazed doors, flush pull bars, header and threshold."""
    lo, hi = mid-width/2, mid+width/2
    f.face(lo, hi, h-.42, h+top, .207, view, True)
    for u in (lo, mid, hi):
        f.blade(u-.048, u+.048, h-.27, h+top+.03, .186, .28, 'steel')
    f.face(lo, hi, h-.04, h+.11, .231, 'grey')
    f.face(lo, hi, h+top-.16, h+top+.04, .286, 'flank')
    f.face(lo+.03, hi-.03, h+top-.04, h+top+.015, .298, 'cap')
    f.face(lo, hi, h+.97, h+1.033, .226, 'frost', True)
    for q in (-1, 1):
        u = mid+.196*q
        for z in (.7, 1.55):
            f.jamb(u, h+z, h+z+.034, .212, .335, q, 'edge')
        f.blade(u-.023, u+.023, h+.65, h+1.61, .306, .35, 'cap')
        f.face(u+.024, u+.038, h+.65, h+1.61, .344, 'bronze')


def portal(f, mid, h, office=False):
    """Shallow ground piers, deep canopy and a row of recessed vestibules."""
    aw = 3.53 if office else 3.03
    lo, hi = mid-aw, mid+aw
    floor = h+3.76
    for u in (lo, hi-.42):
        prism(f, u, u+.42, h-.54, floor+.12, .136, .348, 'bronze', 'rim')
        f.face(u+.075, u+.12, h+.18, floor-.06, .36, 'lantern', True)
        f.face(u+.12, u+.33, h+.18, floor-.06, .36, 'copper')
    if office:
        for k in (-1, 0, 1):
            x = 12 + (k+1)*108
            door(f, mid+1.93*k, h, 1.80, 3.25, (x, 544, x+102, 748))
        for k in (-1, 1):
            p = mid+2.97*k
            f.blade(p-.13, p+.13, h+.72, h+1.48, .177, .283, 'frame')
            f.face(p-.08, p+.08, h+1.11, h+1.41, .298, 'light', True)
    else:
        for q, u in enumerate((mid-1.22, mid+1.22)):
            x = 348 + 164*q
            door(f, u, h, 2.34, 3.04, (x, 545, x+157, 748))
    reach = 2.72 if office else 1.65
    soffit = .72 if office else .43
    prism(f, lo-.55, hi+.55, floor, floor+soffit, .132, reach,
          'frame', 'bronze', 'soffit', 'aluminium')
    f.face(lo-.55, hi+.55, floor+soffit-.065, floor+soffit+.036,
           reach+.02, 'gold')
    f.face(lo-.54, hi+.54, floor, floor+.047, reach+.024, 'lantern', True)
    if office:
        f.face(mid-1.18, mid+1.18, floor+.057, floor+soffit-.04,
               reach+.031, 'entry', True)
    for u in (lo-.25, hi+.25):
        # Triangulated tension straps join the canopy to the lintel.
        pts = [(u-.038, floor+soffit, reach-.1), (u+.038, floor+soffit, reach-.1),
               (u+.038, floor+soffit+1.47, .164), (u-.038, floor+soffit+1.47, .164)]
        for sign in (1, -1):
            f.wall.quad([f.pt(*q) for q in pts], 'steel', f.n*sign)
    for u in (lo+.12, hi-.12):
        f.face(u-.073, u+.073, floor+soffit, floor+soffit+1.57,
               .308, 'gold')


def west_ground(f, bounds, band):
    # Slot 18, seoul-convenience-front, is already placed on this facade
    # at u = 11.229. Its measured extents are 8.496..13.961, top = 3.468.
    v, b = bounds(.155)
    for lo, hi, tile in ((v, 8.39, 'foyer1'), (14.06, b, 'foyer2')):
        f.face(lo, hi, -1.22, .13, .155, 'flank')
        f.face(lo, hi, .13, 3.54, .155, tile, True)
        for k in range(1, 6):
            x = lo+(hi-lo)*k/6
            f.face(x-.034, x+.034, -.53, 3.54, .193, 'frame')
    f.face(v, b, 3.54, band, .155, row(2, 3, 14), True)
    f.face(8.39, 14.06, 3.5, 3.71, .219, 'bronze')
    for u in (8.31, 14.14):
        f.blade(u-.074, u+.074, -.48, band, .124, .34, 'aluminium')
        f.face(u-.032, u+.032, .13, 3.53, .355, 'gold')
    door(f, 18.51, -.064, 2.52)
    portal(f, 4.19, .016, True)


def zoning(a, points):
    """Street retail, bronze mesh, glass gallery and flush parapet. For each
    measured edge, return mitres follow the true turn at either end."""
    faces = [a.facade(points[(i+1) % 10], p) for i, p in enumerate(points)]
    for i, f in enumerate(faces):
        w = f.w
        prev, nxt = faces[(i+1) % 10], faces[(i-1) % 10]
        lt = prev.n.dot(f.u)/(1+prev.n.dot(f.n))
        rt = nxt.n.dot(f.u)/(1+nxt.n.dot(f.n))

        def bounds(depth):
            return lt*depth, w+rt*depth

        def belt(low, high, d0, d1, front, below='shade', above='grey', lit=False):
            v, b = bounds(d1)
            y, z = bounds(d0)
            f.face(v, b, low, high, d1, front, lit)
            for t, sign, tile in ((low, -1, below), (high, 1, above)):
                mesh = a.light if tile == 'soffit' else a.wall
                mesh.quad([f.pt(u, t, d) for u, d in
                           ((v, d1), (b, d1), (z, d0), (y, d0))],
                          tile, Vector((0, sign, 0)))

        # Grade differences sampled along the edge from repository DEM.
        # The low skirt sits inside the terrain all the way around.
        base, band = [(.21, 4.82), (.01, 4.82), (.35, 4.82), (.12, 4.82),
                      (-.03, 4.82), (0., 5.03), (.06, 5.03), (.11, 5.03),
                      (-.65, 7.91), (-.13, 7.91)][i]
        v, b = bounds(.155)
        count = max(1, round(w/6.85))
        if i == 5:
            west_ground(f, bounds, band)
            count = 0
        service = i in (4, 6, 7)
        for j in range(count):
            lo, hi = v+(b-v)*j/count, v+(b-v)*(j+1)/count
            # Building 141 comes within 12 cm at the courtyard corner.
            # Recess the two shared panes and their mullions at that end.
            thin = (i == 8 and j == 0) or (i == 9 and j == count-1)
            depth = .047 if thin else .155
            if i == 8 and thin:
                lo = bounds(depth)[0]
            if i == 9 and thin:
                hi = bounds(depth)[1]
            if service:
                f.face(lo, hi, -1.46, band, .155, 'louvre')
                for side in (lo+.09, hi-.09):
                    f.blade(side-.075, side+.075, -1., band, .125, .234, 'rim')
            else:
                # Lower reflected glass and reflected ceiling. Leave a
                # continuous dark skirting band below the local street.
                f.face(lo, hi, -1.46, base+.1, depth, 'flank')
                f.face(lo, hi, base+.1, base+3.55, depth, 'foyer'+str((i+j) % 3), True)
                f.face(lo, hi, base+3.55, band, depth,
                       row(2 if i in (5, 8, 9) else 1, i+2*j, 5, i), True)
                for k in range(1, 6):
                    x = lo+(hi-lo)*k/6
                    f.face(x-.034, x+.034, base-.57, band, depth+.033, 'frame')
                if i in (0, 2, 3) and j in (1, 3):
                    door(f, (lo+hi)*.5, base, 2.58)
            if not j:
                continue
            if i in (8, 9):
                # Courtyard columns seen from below the connecting bridges.
                x, _, z = f.pt(lo, 0, .065)
                a.column(x, z, .29, -1.45, band+.15, 'white', count=10)
            else:
                f.blade(lo-.137, lo+.137, -1.46, band, .113, .346, 'rim')
                f.face(lo-.055, lo+.055, base+.28, band-.34, .359, 'bronze')
        if i in (8, 9):
            lo, hi = (5.18, w) if i == 8 else (0., w-1.27)
            f.face(lo, hi, base+3.5, base+3.62, .212, 'frame')
            f.face(lo, hi, base+3.57, base+3.63, .234, 'lantern', True)
        else:
            belt(base+3.5, base+3.62, .122, .213, 'frame')
            if not service:
                belt(base+3.57, base+3.63, .203, .234,
                     'lantern' if i == 5 else 'bronze', lit=i == 5)

        # Folded bronze screen lifted clear of the shop windows. The 300 mm
        # return at the top masks the procedural parapet of the 12 m shell.
        belt(band-.16, band+.08, .09, .518, 'bronze', 'soffit', 'grey')
        if i == 5:
            # At the office entrance that screen parts to reveal two tiers
            # of reflective lobby glass above the suspended canopy.
            for j in range(3):
                y = band+.08 + j*2.68
                f.face(2.51, w-3.75, y, y+2.68, .192, row(1, 5-j, 12), True)
                f.face(2.51, w-3.75, y, y+.113, .234, 'flank')
            for k in range(13):
                x = 2.52 + (w-6.24)*k/12
                f.blade(x-.076, x+.076, band, 13.12, .161, .43, 'aluminium')
            for lo, hi in ((bounds(.446)[0], 2.53), (w-3.76, bounds(.446)[1])):
                f.face(lo, hi, band+.08, 13.12, .446, 'veil1', True)
            f.jamb(2.53, band, 13.12, .15, .446, 1, 'bronze')
            f.jamb(w-3.76, band, 13.12, .15, .446, -1, 'bronze')
        else:
            v, b = bounds(.446)
            sections = max(1, round(w/7.42))
            for j in range(sections):
                lo = v+(b-v)*j/sections
                hi = v+(b-v)*(j+1)/sections
                t = (i+j+int(j == sections-1)) % 4
                f.face(lo, hi, band+.08, 13.12, .446, 'veil'+str(t), True)
                if j:
                    f.blade(lo-.032, lo+.032, band+.07, 13.12, .432, .495, 'rim')
            m = (13.12+band+.08)/2
            belt(m-.056, m+.046, .431, .489, 'rim', 'copper', 'rim')
        belt(13.12, 13.31, -.212, .526, 'rim', 'bronze', 'edge')
        v, b = bounds(-.212)
        a.wall.quad([f.pt(u, y, -.212) for u, y in
                     ((v, 12), (b, 12), (b, 13.31), (v, 13.31))], 'rim', -f.n)
        # A mitred blade wraps each corner from pavement to eaves.
        d0, d1 = .36/hypot(1, lt), .36/hypot(1, rt)
        if i == 8:
            d0 = .075
        if i == 9:
            d1 = .075
        q, r = bounds(d0)[0], bounds(d1)[1]
        f.face(q, q+.174, -1.4, band, d0, 'edge')
        f.face(r-.174, r, -1.4, band, d1, 'rim')
        if i == 1:
            portal(f, .6*w, .012)
        elif i == 8:
            portal(f, .42*w, -.49)
        elif i == 9:
            portal(f, .38*w, .475)
            portal(f, .81*w, -.81)



def terrace(a):
    """The roof below the glass boxes is mostly open in the GS plan."""
    # Cover the chunk's 3 m service room on the south side. The glass
    # transfer hall links the two column bases without filling the void.
    lobby = a.block(-11.31, 7.05, 7.88, 16.11, 11.91, 15.44,
                    'frame', 'paving', coll=True)
    for i in (0, 1, 3):
        f = lobby[i]
        f.face(0, f.w, 12., 15.21, .043, row(2, 4+i, max(3, round(f.w/1.32))), True)
        f.face(0, f.w, 15.16, 15.44, .094, 'rim')
    # A low promenade of stone beds and inset grass, concentrated on the
    # station corner. Wide continuous paths remain above the roof collision.
    beds = [(-8.46, -1.43, 18., 26.), (1.73, 10.71, 18., 23.22),
            (-4.22, 2.36, 31.04, 36.89), (5.25, 10.77, 30.57, 37.94),
            (13.61, 21.4, 16., 23.37), (18., 23.48, 2.01, 13.43),
            (17.22, 20.75, -12.6, -.13), (25.85, 31.87, 10.65, 20.8),
            (4.3, 14.24, -21.22, -19.03)]
    for i, (x, xx, z, zz) in enumerate(beds):
        a.block(x, xx, z, zz, 11.98, 12.22, 'rim', 'paving')
        a.block(x+.22, xx-.22, z+.22, zz-.22, 12.19, 12.27, 'garden', 'lawn')
        side = z+.26 if i % 2 else zz-1.04
        n = round((xx-x)/1.65)
        for j in range(n):
            u = x+.25+j*(xx-x-.5)/n
            v = x+.25+(j+1)*(xx-x-.5)/n
            a.block(u+.015, v-.015, side, side+.78, 12.25,
                    12.48+.055*((i+j) % 3), 'juniper' if j % 3 else 'garden', 'leaf')
    for x, xx, z, zz in [(12., 16., -16.27, -14.4),
                          (-8.4, 16.75, 26.84, 30.28),
                          (10.84, 13.31, 16.56, 26.79),
                          (18.2, 26.85, 13.55, 15.65)]:
        f = a.facade((x, zz), (xx, zz))
        f.horizontal(0., f.w, 12.035, z-zz, 0., 'paving')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    points = footprint()
    maps = atlas()
    obj = Assembly()
    tower(obj)
    zoning(obj, points)
    terrace(obj)
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        textures = []
        for img, key in zip(maps, ('Hapjeong_bays', 'Hapjeong_lights')):
            path = Path(folder)/(key+'.png')
            img.save(path, optimize=True)
            print(key, path.stat().st_size, 'bytes')
            data = bpy.data.images.load(str(path))
            data.pack()
            textures.append(data)
        total = sum(len(b.faces)*2 for b in (obj.wall, obj.light))
        print('SeAH Tower', total, 'triangles')
        assert total <= 20000
        obj.wall.emit(textures[:1])
        obj.light.emit(textures)
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_normals=True, export_texcoords=True, export_materials='EXPORT',
                                  export_animations=False, export_cameras=False, export_lights=False)
    out.with_name('coll.json').write_text(json.dumps(obj.collision, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]).resolve())
