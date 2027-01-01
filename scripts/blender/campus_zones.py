"""Bake campus landmarks in metres, with no external images or network calls.

Blender 4.3 and Noto Sans CJK Bold (fonts-noto-cjk). Run after import-campus-zones:
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/campus_zones.py

Keep the OSM-derived plans, base heights and source revision in each zone file.
See campus_zones.md for the photo references and inferred architectural details.
"""
import json
from functools import lru_cache
from math import cos, hypot, sin
from pathlib import Path

import bpy
from mathutils import Vector, geometry

ZONES = Path(__file__).resolve().parents[2] / 'public/zones'
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
STONE, CAP, STEEL = 0xC7BEAC, 0xECE7DB, 0x526070
TRIM, SHADOW, BRASS = 0x90989C, 0x282D38, 0xD0AE6D
GLASS = [0x375168, 0x3C5466, 0x2F4559, 0x496376, 0x41596A]


@lru_cache(None)
def rgba(rgb):
    return tuple(((rgb >> shift) & 255) / 255 for shift in (16, 8, 0)) + (1,)


@lru_cache(None)
def glyphs(label):
    """Use the Blender typesetter. Only outlined geometry goes into the GLB."""
    text = bpy.data.curves.new('letters', 'FONT')
    text.font = font
    text.body, text.space_character, text.resolution_u = label, 1.13, 2
    temp = bpy.data.objects.new('letters', text)
    bpy.context.collection.objects.link(temp)
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = temp.evaluated_get(deps).to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    xmin, ymin = min(xs), min(ys)
    w, h = max(xs) - xmin, max(ys) - ymin
    polys = [[((xs[i] - xmin) / w - .5, (ys[i] - ymin) / h - .5)
              for i in f.vertices] for f in mesh.polygons]
    temp.evaluated_get(deps).to_mesh_clear()
    bpy.data.objects.remove(temp, do_unlink=True)
    bpy.data.curves.remove(text)
    return polys


class Model:
    """One object per landmark for independent height, visibility and culling."""
    def __init__(self, name, anchor):
        self.name, self.anchor = name, anchor
        self.vertices, self.faces, self.paint = {}, [], []

    def face(self, points, color, light=0):
        # Share the corners of blocks and lettering, including after export.
        self.faces.append(tuple(self.vertices.setdefault((x, -z, y), len(self.vertices))
                                for x, y, z in points))
        self.paint.append((rgba(color), light))

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.vertices), [], self.faces)
        mesh.update()
        c = mesh.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        uv = mesh.uv_layers.new(name='illumination')
        for f, (rgb, light) in zip(mesh.polygons, self.paint):
            for i in f.loop_indices:
                c.data[i].color_srgb = rgb
                # Brightness and warm/cool mask. glTF flips V.
                uv.data[i].uv = (abs(light), int(light >= 0))
        mesh.materials.append(material)
        o = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(o)
        o['at'], o['campusSite'] = self.anchor, self.name


class Wall:
    """Wall frame centred at ground level. +x right, +y up, +z toward viewer."""
    def __init__(self, model, x, z, c, s, length):
        self.model, self.x, self.z, self.c, self.s, self.length = model, x, z, c, s, length

    def point(self, x, y, z):
        return self.x + x * self.c - z * self.s, y, self.z + x * self.s + z * self.c

    def face(self, pts, color, light=0):
        self.model.face([self.point(*p) for p in pts], color, light)

    def panel(self, x, y, z, w, h, color, light=0):
        self.face([(x + i * w / 2, y + j * h / 2, z)
                   for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], color, light)

    def block(self, x, y, z, w, h, d, color, lean=0, top=None, light=0):
        pts = [(x + i * ((top if j == 1 and top else w) / 2) + j * lean / 2,
                y + j * h / 2, z + k * d / 2)
               for j in [-1, 1] for i, k in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
        for a, b, c, e in [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                           (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]:
            self.face([pts[a], pts[b], pts[c], pts[e]], color, light)

    def label(self, label, x, y, z, w, h, color, light=.35):
        for poly in glyphs(label):
            self.face([(x + u * w, y + v * h, z) for u, v in poly], color, light)


def entrance(w, span, depth, tall, color):
    """Recess, three sets of doors, steps and a shadow line under the lintel."""
    w.panel(0, tall / 2, .22, span, tall, SHADOW)
    for i in range(6):
        x = (i - 2.5) * span / 6
        w.panel(x, tall * .53, .26, span / 6 - .14, tall * .83, GLASS[i % 5], .13)
        w.panel(x, tall * .75, .29, span / 6, .09, TRIM)
        w.block(x + (1 if i % 2 == 0 else -1) * (span / 12 - .22),
                1.56, .39, .06, .68, .09, BRASS)
    for i in range(4):
        w.block(0, .435 - i * .145, .65 + i * .49, span + .6, .14, .5, color)
    w.block(0, tall, depth / 2, span + 1.6, .33, depth, color)
    w.block(0, tall - .25, depth * .82, span - .4, .05, .11, CAP, light=.68)


def window(w, x, y, width, height, seed, paired=True):
    # Avoid overlapping glass panes. Mullions and lintels have their own depth.
    lit = ((seed * 29) % 97 < 30)
    glow = ([-.28, .38, .16, .25][seed % 4] if lit else 0)
    w.panel(x, y, .085, width + .23, height + .23, SHADOW)
    w.panel(x, y, .12, width, height, GLASS[seed % 5], glow)
    w.panel(x, y + height * .2, .155, width, .075, TRIM)
    if paired:
        w.panel(x, y, .18, .09, height, TRIM)
    w.block(x, y - height * .5 - .105, .11, width + .36, .13, .3, STONE)


def envelope(b):
    points = list(zip(b['p'][::2], b['p'][1::2]))
    edges = list(zip(points, points[1:] + points[:1]))
    n, h = len(points), b['h']
    model = Model(b['n'], [sum(v) / n for v in zip(*points)])
    flip = sum(x * v - z * u for (x, z), (u, v) in edges) > 0
    walls = []
    for (x, z), (u, v) in edges:
        dx, dz = (x - u, z - v) if flip else (u - x, v - z)
        size = hypot(dx, dz)
        walls.append(Wall(model, (x + u) / 2, (z + v) / 2, dx / size, dz / size, size))
    # Blender's triangulator may reorient its input. Check each XZ triangle
    # directly, because glTF back-face culling removes any downward roof.
    for a, b_idx, c in geometry.tessellate_polygon([[Vector(p) for p in points]]):
        x, z = points[a]
        u, v = points[b_idx]
        p, q = points[c]
        if (u - x) * (q - z) > (v - z) * (p - x):
            b_idx, c = c, b_idx
        model.face([(points[i][0], h, points[i][1]) for i in (a, b_idx, c)], 0x7C8180)
    return model, walls


def seoultech(walls, dasan):
    """A low pair of pale masonry wings with distinct centre bays."""
    # Projecting central bay straddles two slightly angled survey segments.
    if dasan:
        front = walls[4:6]
        x, _, z = front[0].point(-front[0].length / 2, 0, 0)
        u, _, v = front[1].point(front[1].length / 2, 0, 0)
        span = hypot(u - x, v - z)
        w = Wall(front[0].model, (x + u) / 2, (z + v) / 2,
                 (u - x) / span, (v - z) / span, span)
        w.block(0, 8.95, .31, 13.9, 6.95, .52, 0xB0AC9E)
        for i in range(-4, 5):
            w.panel(i * 1.46, 8.95, .63, .86, 6.48, GLASS[(i + 4) % 5], .2 if i < 0 else 0)
            for j in range(6):
                w.panel(i * 1.46, 6.3 + j * 1.1, .68, .86, .095, CAP)
        entrance(w, 10.5, 3.6, 5.4, CAP)
        for x in [-5.48, -1.84, 1.84, 5.48]:
            w.block(x, 2.66, 2.92, .41, 5.24, .52, CAP)
        w.label('다산관', 8.4, 3.65, .15, 2.48, .61, SHADOW, 0)
        # Slotted tower seen from the south. Width about half the central bay.
        w.block(0, 20.78, -6, 7.5, 14.62, 6.2, STONE)
        for x in [-.42, .42]:
            w.panel(x, 20.79, -2.84, .58, 13.81, SHADOW)
            for i in range(12):
                w.panel(x, 14.3 + i * 1.13, -2.8, .58, .09, CAP)
        w.block(0, 14.44, -6, 7.7, .25, 6.3, TRIM)
        w.block(0, 28.14, -6, 7.7, .15, 6.3, CAP)
    else:
        a = walls[4]
        x, _, z = a.point(-a.length / 2, 0, 0)
        w = Wall(a.model, x, z, a.c, a.s, 18)
        w.block(0, 6, .4, 16, 12, 1.35, 0x848B94)
        w.panel(0, 5.85, 1.17, 11, 11.7, SHADOW)
        for x in [-3.6, 0, 3.6]:
            for y in [5.8, 9.56]:
                w.panel(x, y, 1.26, 2.8, 2.7, GLASS[int(x) % 5], -.2 if x == 0 else 0)
        for x in [-5.4, -1.8, 1.8, 5.4]:
            w.block(x, 7.6, 1.41, .56, 8.52, .98, CAP)
        w.block(0, 1.55, .62, 12, 3.1, 1.34, SHADOW)
        x, _, z = w.point(0, 0, 1.4)
        entrance(Wall(a.model, x, z, a.c, a.s, 18), 10.6, 2.4, 3.54, CAP)


def kyungnong(walls):
    """Historic one-storey brick arcade with a long slate roof and cross gable."""
    w = walls[0]
    span = w.length + 1.4
    for sign in [-1, 1]:
        side = -6 + sign * 6.7
        a, b = -sign * span / 2, sign * span / 2
        w.face([(a, 7.44, side), (b, 7.44, side), (b, 10.2, -6), (a, 10.2, -6)], 0x454950)
        w.block(0, 7.39, side, span, .3, .28, 0x312D2D)
        x = sign * span / 2
        w.face([(x, 7.38, -6 + sign * 6.7), (x, 7.38, -6 - sign * 6.7),
                (x, 10.2, -6)], 0x65443A)
    w.block(0, 10.18, -6, span, .31, .36, TRIM)
    w = walls[6]
    for sign in [-1, 1]:
        w.face([(sign * 6, 7.4, 1.4), (sign * 6, 7.4, -10),
                (0, 10.6, -10), (0, 10.6, 1.4)][::sign], 0x434650)
        w.block(sign * 3.1, 8.83, 1.4, .57, 3.53, .3, 0x312D2D, lean=-sign * 6.2)
        w.block(sign * 4.97, 3.5, .45, 1.12, 7.02, 1.65, 0x884437)
    w.face([(-6, 7.38, 1.04), (6, 7.38, 1.04), (0, 10.6, 1.04)], 0x754538)
    for i in range(6):
        w.panel(0, 8.01 + .2 * i, 1.19, 2.48, .13, SHADOW)
    w.block(0, 6.9, .76, 11.7, .51, 1.67, 0x673D32)
    entrance(w, 6.2, 2.46, 4.36, STONE)
    w.label('경농관', 0, 5.47, .17, 2.86, .74, CAP)


def gallery(w, bays, doors=False):
    step = w.length / bays
    for i in range(bays):
        x = (i + .5 - bays / 2) * step
        if not doors or abs(x) > 5.4:
            w.panel(x, 2.74, .14, step - .15, 4.38, GLASS[i % 5], .21 if i % 4 else -.16)
            w.panel(x, 2.74, .18, .11, 4.38, STEEL)
        w.panel(x, 6.29, .14, step - .15, 2.32, GLASS[(i + 1) % 5], .12)
        if i % 3 == 0:
            w.block(x - step / 2, 3.59, .91, .48, 8.62, .55, CAP)
    w.block(0, 7.77, .54, w.length, .27, 2.04, STEEL)


def centenary(walls):
    w = walls[5]
    w.block(0, 20.7, .45, 35.78, 21.8, .97, 0xA85338)
    w.block(0, 8.81, .43, 36.1, 2.12, 1, CAP)
    for i in range(-16, 17):
        w.panel(i, 20.7, .98, .05, 21.8, 0x733F31)
    for i in [0, 1, 2]:
        for j in range(6):
            w.panel(13.8 - i * 1.55, 12.4 + j * 3.25, 1.02, .63, 1.42, SHADOW)
    w.label('UNIVERSITY', -2.72, 20.21, 1.08, 13.82, 1.85, CAP)
    w.label('OF SEOUL', -2.72, 17.65, 1.08, 10.96, 1.85, CAP)
    gallery(w, 18, True)
    entrance(w, 10.5, 3.42, 4.1, CAP)
    # West-facing terracotta theatre and deeply framed gallery.
    w = walls[6]
    w.block(0, 20.68, .34, w.length, 21.83, .96, 0xA85338)
    gallery(w, 21)
    for i in range(10):
        w.panel(i * 2.33 - 17.2, 18.6, .94, 1.12, 15, 0x752F23)
    w.block(0, 8.8, .38, w.length, 2.13, .96, CAP)


def knsu(w):
    # The low horizontal hall faces the track, with tall service bays to the east.
    for x in [-5.35, 5.35]:
        w.block(x, 8.1, .41, .8, 15.8, 1.22, CAP)
    w.block(0, 8.1, .4, 9.94, 15.85, 1.14, STEEL)
    for i in [-1, 0, 1]:
        for j in range(1, 4):
            w.panel(i * 3.1, 2 + j * 3.8, 1.07, 2.83, 3.43, GLASS[j], .26 if i != 0 else 0)
    x, _, z = w.point(0, 0, 1.18)
    entrance(Wall(w.model, x, z, w.c, w.s, 11), 9.82, 2.96, 3.83, CAP)
    w.block(0, 16.22, -.65, 14.4, .54, 4.11, CAP)
    w.label('한국체육대학교', 0, 4.73, 1.24, 7.95, .82, CAP)
    w.block(-24, 17.2, -8.65, 14.4, 3.12, 10, STONE)
    for i in range(7):
        w.panel(-24, 16.31 + i * .26, -3.49, 12.5, .18, STEEL)


def building(b):
    model, walls = envelope(b)
    name, h, floors = b['n'], b['h'], b['fl']
    old, hall, tech = name == '경농관', name == '100주년 기념관', name in ('다산관', '창학관')
    for i, w in enumerate(walls):
        span = w.length
        w.panel(0, (h - 6) / 2, 0, span, h + 6, 0x995744 if old else STONE if tech else 0xC6C6C1)
        w.block(0, h, .05, span + .26, .42, .43, SHADOW if old or tech else CAP)
        w.panel(0, -2.63, .03, span, 6.68, 0x776E68 if old else 0x797F80)
        if (hall and i in [5, 6]) or (old and i == 6) or (name == '다산관' and i in [4, 5]):
            continue
        count = int(span / (2.65 if tech else 4.15))
        for k in range(floors):
            height = h / floors
            if not tech and k:
                w.block(0, k * height, .095, span, .29, .36, CAP)
            for j in range(count):
                x = (j + .5 - count / 2) * span / count
                if name == '창학관' and i in (4, 5) and span / 2 + (x if i == 4 else -x) < 9:
                    continue
                if name == '본관' and i == 4 and abs(x) < 7:
                    continue
                window(w, x, height * (k + .51), 1 if tech else 2.52, 3.42 if old else 2.13,
                       i * 137 + k * 31 + j * 7, not tech)
    if tech:
        seoultech(walls, name == '다산관')
    elif old:
        kyungnong(walls)
    elif hall:
        centenary(walls)
    else:
        knsu(walls[4])
    model.finish()


def uos_approach(zone):
    # The lawn inside the roundabout is open. Replace the seven inferred
    # perimeter trees with two rows outside the approach footpaths.
    island, = (a for a in zone['areas'] if a['t'] == 'grass'
               and min(a['p'][::2]) < -300 < max(a['p'][::2])
               and min(a['p'][1::2]) < 38 < max(a['p'][1::2]))
    island['autoTrees'] = False
    trees = zone.setdefault('trees', [])
    for x, z, height in [(-315, 22, 7.3), (-306, 18.5, 8.8), (-295, 17.8, 7.7), (-285, 17, 8.3),
                         (-316, 49.5, 7.6), (-308, 51, 8.6), (-305, 59, 7.9)]:
        if not any(t[:2] == [x, z] for t in trees):
            trees.append([x, z, height, 'zelk'])


def gate(zone):
    m = next(x for x in zone['monuments'] if x['kind'] == 'modern_canopy_gate')
    model = Model(m['name'], [m['x'], m['z']])
    style = zone['id']
    # Orient across SeoulTech's fork and across the track-side walk at KNSU.
    # The original axes placed a pier on each route.
    if style == 'seoultech':
        m['ry'] = -.97
    elif style == 'knsu':
        m['ry'] = -.5
    wall = Wall(model, m['x'], m['z'], cos(m['ry']), -sin(m['ry']), m['w'])
    h = m['h']
    # Collision coordinates increase leftward, opposite the facade x coordinate.
    m['solids'] = []
    if style == 'uos':
        # The open entrance has no overhead lintel. Seat the ㅅ on the island.
        uos_approach(zone)
        m['island'] = [7.4, -.7]
        x, _, z = wall.point(m['island'][0], 0, m['island'][1])
        w = Wall(model, x, z, -wall.c, -wall.s, 5)
        w.block(0, -.85, 0, 5, 3, 1.73, 0x827D77)
        w.block(0, .91, 0, 4.96, .64, 1.71, STONE)
        w.label(m['plate'], 0, .91, .885, 3.19, .37, 0x674728)
        w.block(-.76, 4.42, 0, 1.16, 6.42, .83, CAP, lean=2.2, top=.39)
        w.block(.99, 4.15, -.07, 1, 5.89, .93, 0xBABBB9, lean=-1.56, top=.39)
        w.block(.1, 7.79, 0, 1.24, .54, 1.09, STEEL)
        w.block(.1, 7.44, 0, 1.28, .14, 1.13, BRASS, light=.32)
        for x in [-1.91, 1.91]:
            w.block(x, 1.28, .68, .34, .17, .24, CAP, light=.96)
        m['solids'].append([-9.9, -1.56, -4.9, .16, 1.23])
    elif style == 'seoultech':
        # Stone piers with dressed edges, bronze-framed vertical green nameboard.
        for sign in [-1, 1]:
            x = sign * 6.59
            wall.block(x, h / 2 - 1.03, 0, 2.38, h + 2, 2.1, 0x8B8E91)
            for k in range(7):
                wall.block(x, k * 1.15 + .59, 0, 2.59, 1.123, 2.17, 0xC1BEB9)
            for side in [-.99, .99]:
                wall.block(x + side, 4.02, 0, .61, 8.1, 2.28, STONE)
            wall.block(x, .21, 0, 2.81, .42, 2.36, STEEL)
            wall.block(x, 4.09, 1.12, .99, 5.82, .14, BRASS)
            wall.panel(x, 4.09, 1.215, .9, 5.71, 0x12382D)
            for i, ch in enumerate(m['plate']):
                wall.label(ch, x, 6.51 - i * .6, 1.25, .51, .48, BRASS)
            m['solids'].append([round(x - 1.33, 2), -1.13, round(x + 1.33, 2), 1.13, h])
        wall.block(0, h, 0, m['w'], .91, 2.34, 0xB8B5AF)
        wall.block(0, h + .56, 0, m['w'] + .26, .25, 2.55, CAP)
        wall.block(0, h - .48, 0, m['w'], .12, 2.41, STEEL)
        for x in [-4, -2, 0, 2, 4]:
            wall.block(x, h - .56, .58, .69, .07, .22, CAP, light=.84)
    else:
        # Track-side entry. Keep the two directional side walls low and the road open.
        for sign in [-1, 1]:
            x = sign * 6.2
            wall.block(x, -.27, 0, 1.29, 3.6, 3.6, 0xB34133)
            wall.block(x, 1.55, 0, 1.37, .17, 3.68, CAP)
            wall.block(x, 3.44, -.12, .46, 3.98, .52, STEEL, lean=sign * .7)
            wall.block(x + sign * .25, 3.5, 1.18, 1.14, 3.86, .4, 0xB34133,
                       lean=sign * .85, top=.22)
            wall.block(x + sign * .49, 5.42, .36, .18, .27, 1.58, 0xB34133)
            wall.block(x + sign * .29, 2.9, -.49, .22, 5.82, .27, STEEL)
            m['solids'].append([round(x - .65, 2), -1.8, round(x + .65, 2), 1.8, 1.63])
        wall.block(0, 5.5, -.46, 13.96, .68, .55, 0x284572)
        wall.block(0, 5.91, -.46, 14.08, .14, .63, CAP)
        wall.label(m['plate'], 0, 5.5, -.11, 5.93, .57, CAP, .75)
        for i in range(4):
            wall.block(0, 5.07 - i * .076, -.46, 12.56, .047, .47, BRASS, light=.16)
    model.finish()
    return m['kind']


def bake(zone_id, names):
    path = ZONES / (zone_id + '.json')
    zone = json.loads(path.read_text())
    for obj in list(bpy.context.scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for name in names:
        building(next(b for b in zone['buildings'] if b['n'] == name))
    model = 'zones/' + zone_id + '-landmarks.glb'
    zone['detail'] = dict(model=model, names=names, gate=gate(zone), estimated=True)
    bpy.ops.export_scene.gltf(filepath=str(ZONES.parent / model), export_format='GLB',
                              export_animations=False, export_extras=True, export_normals=False,
                              export_vertex_color='ACTIVE', export_texcoords=True, export_yup=True)
    path.write_text(json.dumps(zone, ensure_ascii=False, separators=(',', ':')))


bpy.ops.wm.read_factory_settings(use_empty=True)
font = bpy.data.fonts.load(FONT)
material = bpy.data.materials.new('Campus')
material.use_nodes = True
material.use_backface_culling = True
shader = material.node_tree.nodes.get('Principled BSDF')
paint = material.node_tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name = 'Col'
material.node_tree.links.new(paint.outputs[0], shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value = .68
bake('uos', ['경농관', '100주년 기념관'])
bake('seoultech', ['다산관', '창학관'])
bake('knsu', ['본관'])
