"""Build four entrances in metres, +Z facing the street in the exported GLBs.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/campus_historic.py
node scripts/compress-heroes.mjs public/models/heroes/uni-{yonsei,korea,khu,ewha}-gate.glb

Optional Blender arguments after -- are an output path for placement JSON
and a directory for uncompressed GLBs. Requires fonts-noto-cjk.

Map references are OpenStreetMap contributors, ODbL. See SITES for anchors.
Height, architectural details and lighting are estimates. Photo references
on Wikimedia Commons (viewed for proportions, no images used as textures):
  File:Yonsei University, Seoul, Korea.jpg
  File:경희대 설캠 정문.jpg
  File:이화여자대학교 정문.jpg
"""
import json
import math
from pathlib import Path
import random
import sys

import bpy

# Each collision rectangle is in the unrotated mesh frame. Keep openings
# empty, even when there is a lintel or an arch overhead.
SITES = {
    "yonsei": dict(
        name="연세대학교 정문", en="Yonsei University Main Gate", gu="서대문구",
        lat=37.5604517, lon=126.9368064, demY=31.85, ry=-0.232, r=22,
        source="OSM node 5799952872, ways 1356777129, 1356900702, 1356900703, monument node 12558747826",
        coll=[[-6.84, -5.56, -3.1, 4.10, 2.152], [5.1, 6.38, -3.1, 4.10, 2.152],
              [-15.88, -9.94, 11.52, 13.33, 1.45]]),
    "korea": dict(
        name="고려대학교 정문", en="Korea University Main Gate", gu="성북구",
        lat=37.58823745, lon=127.03416045, demY=23.82, ry=0.830, r=10,
        source="OSM way 944932586, centre and alignment of the entrance footprint",
        coll=[[-9.32, -7.62, -1.13, 1.13, 5.36], [-5.18, -3.04, -1.2, 1.2, 7.8],
              [3.04, 5.18, -1.2, 1.2, 7.8], [7.62, 9.32, -1.13, 1.13, 5.36]]),
    "khu": dict(
        name="경희대학교 정문 등용문", en="Kyung Hee University Main Gate", gu="동대문구",
        lat=37.5938803, lon=127.052673, demY=37.40, ry=0.013, r=15,
        source="OSM node 436776275, Deungyongmun",
        coll=[[-7.46, -4.10, -1.42, 1.42, 11.505], [4.10, 7.46, -1.42, 1.42, 11.505],
              [12.28, 14.06, -1.1, 1.1, 7.494]]),
    "ewha": dict(
        name="이화여자대학교 정문", en="Ewha Womans University Main Gate", gu="서대문구",
        lat=37.560078, lon=126.945604, demY=44.45, ry=0.095, r=13,
        source="Estimated along OSM way 540933654 north of roundabout 621484294",
        approxPosition=True,
        coll=[[-10.64, -3.54, -0.9, 0.04, 4.42], [-4.51, -3.54, -9.16, -0.86, 4.42],
              [4.13, 7.71, -5.28, -1.46, 3.72]]),
}


def tint(hex_color, factor):
    return tuple(min(1, factor * ((hex_color >> s & 255) / 255) ** 2.2)
                 for s in (16, 8, 0)) + (1,)


class Batch:
    """One opaque vertex-coloured mesh per material, no live scene helpers."""
    def __init__(self, label, roughness, metal=0, glow=None):
        self.label, self.roughness, self.metal, self.glow = label, roughness, metal, glow
        self.vertices, self.faces, self.colors = [], [], []

    def face(self, pts, color, gain=1):
        start = len(self.vertices)
        self.vertices.extend((x, -z, y) for x, y, z in pts)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.extend([tint(color, gain)] * len(pts))

    def prism(self, ring, z0, z1, color):
        # Counterclockwise section viewed from the street.
        front = [(x, y, z1) for x, y in ring]
        back = [(x, y, z0) for x, y in ring]
        self.face(front, color)
        self.face(back[::-1], color)
        for j in range(len(ring)):
            self.face([front[j-1], back[j-1], back[j], front[j]], color,
                      .70 if ring[j][0] > ring[j-1][0] else .95)

    def box(self, x, bottom, z, w, h, depth, color):
        l, r = x - w / 2, x + w / 2
        self.prism([(l, bottom), (r, bottom), (r, bottom+h), (l, bottom+h)],
                   z-depth/2, z+depth/2, color)

    def panel(self, x, y, z, w, h, color, side=1):
        dx = w * side / 2
        self.face([(x-dx, y, z), (x+dx, y, z), (x+dx, y+h, z), (x-dx, y+h, z)], color)

    def letters(self, text, x, y, z, width, color, serif=False):
        # Triangulate only the front face of the lettering. No texture atlas,
        # browser font dependency, dynamic canvas or per-letter draw calls.
        curve = bpy.data.curves.new("Sign", "FONT")
        face = "Serif" if serif else "Sans"
        font = f"/usr/share/fonts/opentype/noto/Noto{face}CJK-Bold.ttc"
        curve.font = bpy.data.fonts.load(font, check_existing=True)
        curve.body = text
        curve.resolution_u = 3
        curve.space_character = 1.12
        curve.fill_mode = "FRONT"
        obj = bpy.data.objects.new("Sign", curve)
        bpy.context.collection.objects.link(obj)
        temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = temp.to_mesh()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        size = width / (max(xs)-min(xs))
        points = [(x+(u-cx)*size, y+(v-cy)*size, z) for u, v in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            self.face([points[j] for j in tri.vertices], color)
        temp.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)

    def emit(self):
        mesh = bpy.data.meshes.new(self.label)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for i, color in enumerate(self.colors):
            colors.data[i].color = color
        mat = bpy.data.materials.new(self.label)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        surface = tree.nodes.get("Principled BSDF")
        vc = tree.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        tree.links.new(vc.outputs["Color"], surface.inputs["Base Color"])
        surface.inputs["Roughness"].default_value = self.roughness
        surface.inputs["Metallic"].default_value = self.metal
        if self.glow:
            surface.inputs["Emission Color"].default_value = (*self.glow, 1)
            surface.inputs["Emission Strength"].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.label, mesh))


class Gate:
    def __init__(self):
        self.stone = Batch("Dressed_stone", .84)
        self.metal = Batch("Architectural_metal", .41, .43)
        self.lamps = Batch("Night_Glow_Lanterns", .34, 0, (.99, .72, .39))
        self.lettering = Batch("Night_Glow_Plaque", .55, .16, (.43, .31, .145))
        self.random = random.Random(1971)

    def stones(self, x, y, z, w, h, d, rows, palette):
        # Recessed joints over a solid core. Stagger both ends of each course.
        self.stone.box(x, y, z, w-.046, h, d-.046, 0x726B63)
        for row in range(rows):
            count = max(2, round(w/(h/rows * 1.85))) + row % 2
            for side in (-1, 1):
                for n in range(count):
                    px = x-w/2 + (n+.5)*w/count
                    self.stone.panel(px, y+row*h/rows+.009, z+side*d/2,
                                     w/count-.017, h/rows-.018, self.random.choice(palette), side)
            for side in (-1, 1):
                px = x + side*w/2
                lo, hi = y+row*h/rows+.008, y+(row+1)*h/rows-.008
                a, b = z-side*d/2, z+side*d/2
                self.stone.face([(px, lo, b), (px, lo, a), (px, hi, a), (px, hi, b)],
                                self.random.choice(palette))

    def lantern(self, x, y, z):
        m = self.metal
        m.box(x, y-.11, z-.14, .21, .86, .19, 0x383635)
        m.box(x, y-.04, z, .35, .10, .32, 0x3D3C39)
        self.lamps.box(x, y+.06, z, .25, .53, .22, 0xF6E3B6)
        for s in (-1, 1):
            m.box(x+.115*s, y+.04, z+.107, .025, .57, .032, 0x564535)
        m.box(x, y+.59, z, .38, .09, .35, 0x514637)
        m.prism([(x-.2, y+.68), (x+.2, y+.68), (x, y+.83)], z-.15, z+.15, 0x49423C)

    def export(self, target):
        for b in [self.stone, self.metal, self.lamps, self.lettering]:
            b.emit()
        bpy.ops.export_scene.gltf(
            filepath=str(target), export_format="GLB", export_yup=True, export_apply=True,
            export_normals=True, export_attributes=True, export_texcoords=False,
            export_lights=False, export_cameras=False, export_animations=False)
        return max(y for obj in bpy.context.scene.objects for _, _, y in obj.bound_box)


GRANITE = [0x989895, 0xAAA8A1, 0x9D9C96, 0xB0B0A8, 0xA7A6A3]
LIMESTONE = [0xB8AB97, 0xCCBFAD, 0xBCAE9A, 0xC8BDAE, 0xD1C6B4]


def yonsei(g):
    # Baegyang-ro runs between two short parallel walls. The separate name
    # tablet is downhill on the west side, with the footpath to its right.
    m, s = g.metal, g.stone
    for x in (-6.20, 5.74):
        s.box(x, -.82, .5, 1.12, 1.42, 7.08, 0x666867)
        s.box(x, .38, .5, 1.18, .14, 7.14, 0xA5A49C)
        for i in range(6):
            s.box(x, .52, -2.33+1.13*i, .92, .77, 1.118, GRANITE[(i+1) % 5])
        s.box(x, 1.29, .5, 1.06, .11, 6.98, 0xBBB9B1)
        for z in (-2.52, 3.52):
            g.stones(x, .30, z, 1.19, 1.58, 1.04, 5, GRANITE)
            s.box(x, 1.87, z, 1.26, .15, 1.14, 0xC1C0BB)
            m.box(x, 2.02, z, 1.08, .04, .93, 0x3E4040)
            g.lamps.box(x, 2.06, z, 1.04, .043, .90, 0xF5E8C5)
            m.box(x, 2.10, z, 1.12, .052, .95, 0x505458)
        for j in range(9):
            m.box(x, 1.4, -1.82+.565*j, .094, .33, .066, 0x4A555D)
        m.box(x, 1.71, .5, .12, .059, 4.98, 0x374550)
        # Central gate opens along the walls. A folded lattice leaves the
        # entire carriageway and both pedestrian paths clear.
        inner = x - math.copysign(.64, x)
        for j in range(14):
            m.box(inner, .36, -1.69+.156*j, .063, 1.21, .058, 0x5A6468)
        for y in (.49, 1.46):
            m.box(inner, y, -.66, .085, .06, 2.28, 0x303C43)
    x, z = -12.9, 12.43
    for step in range(4):
        s.box(x, -1.59+step*.19, z, 5.94-step*.28, .18, 1.82-step*.19, 0x585B58)
    s.box(x, -.84, z, 4.75, .23, .93, 0x8D8C87)
    s.prism([(x-2.32, -.62), (x+2.32, -.62), (x+2.17, 1.34),
             (x+1.85, 1.43), (x-2.20, 1.38)], z-.33, z+.33, 0xC9C8C0)
    m.letters("연세대학교", x+.51, .52, z+.35, 2.65, 0x926A2B, True)
    g.lettering.letters("연세대학교", x+.5, .542, z+.362, 2.65, 0xC39947, True)
    # A round bronze inlay and two book leaves, no logo texture.
    for r, color in [(.55, 0x957339), (.50, 0xC8A861), (.43, 0xAE8640), (.38, 0xE0CF9B)]:
        ring = [(x-1.45+r*math.cos(i*math.pi/16), .405+r*math.sin(i*math.pi/16)) for i in range(32)]
        face = z+.38-.07*r
        m.prism(ring, face-.012, face, color)
    for side in (-1, 1):
        m.box(x-1.45+.123*side, .25, z+.37, .212, .28, .026, 0x8E6A33)
        for i in range(3):
            m.box(x-1.45+.123*side, .31+i*.071, z+.39, .15, .017, .015, 0xFFF0C7)
    for u in (-1.65, 0, 1.65):
        g.lamps.box(x+u, -.635, z+.44, .45, .045, .07, 0xF6E6CB)


def arch(g, x1, x2, spring, rise, cap, depth, bands):
    """Segmental arch with radial joints, reveal and stepped archivolts."""
    s = g.stone
    span = x2-x1
    count = 17 if span > 6 else 11
    # Circular segment radius from sagitta and chord.
    r = span**2 / (8*rise) + rise/2
    half_angle = math.asin(span/(2*r))

    def pt(i, extra=0):
        a = (2*i/count - 1)*half_angle
        return (x1 + span/2 + (r+extra)*math.sin(a),
                spring+rise-r + (r+extra)*math.cos(a))

    for i in range(count):
        l, b = pt(i)
        u, h = pt(i+1)
        s.prism([(l, b), (u, h), (u, cap), (l, cap)], -depth, depth, 0xAAA08F)
        for side in (-1, 1):
            for j, (inside, outside, step) in enumerate(bands):
                outer = outside+.18 if i == count//2 and j == 1 else outside
                ring = [pt(i+.014, inside), pt(i+.986, inside),
                        pt(i+.986, outer), pt(i+.014, outer)]
                z = side*(depth + step)
                col = LIMESTONE[(i+j) % len(LIMESTONE)] if j == 1 else 0xDBCDB7
                s.prism(ring, z-.036, z+.036, col)
        if i in (2, count-3):
            g.lamps.box((l+u)*.5, (b+h)*.5-.05, 0, .28, .059, .64, 0xF8ECCF)
    g.stones((x1+x2)/2, cap, 0, span, .80, depth*2+.03, 2, LIMESTONE)
    for dy, height, extension, color in [
            (.8, .12, .16, 0xD9CFBC), (.92, .14, .05, 0x857B6E),
            (1.06, .19, .17, 0xDED0BC)]:
        s.box((x1+x2)/2, cap+dy, 0, span, height, (depth+extension)*2, color)


def khu(g):
    # Two different openings share a tower. The small opening lines up
    # with the pedestrian route on the east side of the vehicle entrance.
    s = g.stone
    arch(g, -4.1, 4.1, 4.25, 1.78, 7.28, 1.03,
         [(0, .11, .116), (.11, .64, .040), (.64, .72, .088)])
    arch(g, 7.46, 12.28, 3.00, 1.02, 4.86, .84,
         [(0, .09, .107), (.09, .44, .040), (.44, .51, .082)])
    for x in [-5.78, 5.78, 13.17]:
        tall = x < 10
        width, depth, crown = (3.36, 2.84, 10.40) if tall else (1.78, 2.20, 6.55)
        s.box(x, -.72, 0, width, 1.04, depth, 0x857F75)
        g.stones(x, .32, 0, width, crown-.32, depth, 24 if tall else 15, LIMESTONE)
        for y, h, over, color in [
                (.32, .17, .16, 0xC1B7A5), (.49, .09, .08, 0xDBD1BF),
                (crown-.51, .10, .09, 0xD8CCB6), (crown-.19, .19, .20, 0xDFD1BE)]:
            s.box(x, y, 0, width+over, h, depth+over, color)
        n, merlon = (3, .72) if tall else (2, .60)
        for j in range(n):
            offset = (width-merlon)*(j/(n-1)-.5)
            s.box(x+offset, crown, 0, merlon, merlon*1.34, depth, 0xB8AE9C)
            s.box(x+offset, crown+merlon*1.34, 0, merlon+.082, .14, depth+.07, 0xE2D5BF)
        for side in (-1, 1):
            if tall:
                for dx in (-1, 1):
                    s.box(x+dx*1.40, .58, side*1.435, .42, 9.30, .12, 0xC2B6A4)
            g.lantern(x, 5.16 if tall else 3.98, side*(depth/2+.23))
    # Small inset above the clear span. Relief and cut stone remain visible
    # in daylight with just the letter faces lit at night.
    s.box(0, 6.87, 1.103, 4.48, 1.02, .17, 0xCDC2B0)
    g.metal.box(0, 6.925, 1.198, 4.32, .90, .064, 0x403A30)
    g.lettering.letters("경희대학교", 0, 7.376, 1.25, 3.49, 0xE6D4AC, True)


def korea(g):
    # The long axis follows the mapped rectangle across the approach to
    # the central square. Pier profiles and beam heights are approximate.
    s, m = g.stone, g.metal
    for side in (-1, 1):
        for dist, w, depth, top in [(4.11, 2.14, 2.40, 7.80), (8.47, 1.70, 2.26, 5.36)]:
            x = side * dist
            s.box(x, -1.01, 0, w, 1.72, depth, 0x747470)
            s.box(x, .71, 0, w-.025, .12, depth-.025, 0xABA9A3)
            g.stones(x, .83, 0, w-.20, top-1.25, depth-.22, 12 if dist < 6 else 8, GRANITE)
            for y, step, extent, color in [
                    (top-.42, .10, -.16, 0x55504C), (top-.32, .15, -.05, 0xB3B3AF),
                    (top-.17, .17, .04, 0x989990)]:
                s.box(x, y, 0, w+extent, step, depth+extent, color)
            for face in (-1, 1):
                z = face*(depth/2-.094)
                for edge in (-1, 1):
                    s.box(x+(w/2-.22)*edge, .83, z, .18, top-1.25, .085, 0xAEACA4)
            # Dark bronze gate leaves parked against the sides.
            inward = -side if dist > 6 else side
            for i in range(10):
                m.box(x+inward*(w*.5-.05), .39, -.88+.19*i, .052, 2.63, .038, 0x474541)
            for y in (.74, 2.68, 2.86):
                m.box(x+inward*(w*.5-.05), y, 0, .073, .071, 1.93, 0x3B3734)
            g.lantern(x, 2.60 if dist < 6 else 2.27, depth/2+.10)
        bx = 6.40*side
        s.box(bx, 3.71, 0, 2.72, .20, 1.68, 0x73716C)
        s.box(bx, 3.91, 0, 2.72, .83, 1.81, 0xB7B6B1)
        s.box(bx, 4.74, 0, 2.72, .14, 1.99, 0x8A8982)
        g.lamps.box(bx, 3.67, 0, 1.07, .05, .29, 0xF9EABD)
    for y, h, depth, color in [(5.14, .23, 1.99, 0x757470), (5.37, .16, 2.18, 0xA7A39C),
                                (5.53, 1.28, 2.10, 0xC1BFB6), (6.81, .15, 2.21, 0x898682),
                                (6.96, .19, 2.28, 0xB2B2AC)]:
        s.box(0, y, 0, 6.4, h, depth, color)
    for x in (-2.15, 0, 2.15):
        g.lamps.box(x, 5.105, 0, .45, .05, .58, 0xF6EAD3)
    m.box(0, 5.604, 1.067, 5.54, 1.118, .058, 0x3C3836)
    m.box(0, 5.647, 1.102, 5.45, 1.031, .029, 0x612F34)
    g.lettering.letters("고려대학교", 0, 6.18, 1.151, 4.12, 0xEBD9B8, True)


def pear_blossom(s, x, y, radius, color):
    # Five faceted raised petals. The irregular spacing across the stone
    # is built once in Blender rather than procedurally in the browser.
    for i in range(5):
        a = 2*math.pi*i/5
        ring = []
        for u, v in [(.14, 0), (.61, -.37), (.94, -.24), (.99, .15), (.61, .36)]:
            ring.append((x+radius*(u*math.cos(a)-v*math.sin(a)),
                         y+radius*(v*math.cos(a)+u*math.sin(a))))
        s.prism(ring, .059, .103, color)


def ewha(g):
    s, m = g.stone, g.metal
    s.box(-7.09, -.60, -.43, 7.10, 5.02, .94, 0xACAFA9)
    s.box(-4.025, -.76, -5.03, .97, 5.18, 8.26, 0xA7AAA5)
    # A recessed shadow line below a white, pearl-grey granite frame.
    s.box(-7.09, .13, .04, 7.08, .19, .08, 0x878C88)
    s.box(-7.09, .51, .047, 6.80, 2.51, .035, 0xCBCBC5)
    for i in range(6):
        s.box(-9.99+1.16*i, 3.14, .046, 1.15, 1.20, .067, 0xD1D2CB)
    for i in range(8):
        z = -1.403-1.029*i
        s.box(-3.527, .27, z, .083, 3.41, 1.016, 0xC3C4BF if i % 3 else 0xBFC0BC)
        s.box(-3.523, 3.72, z, .085, .65, 1.016, 0xCDCEC8)
    for i in range(11):
        for j in range(4):
            x, y = -10.05+i*.579+g.random.uniform(-.054, .054), .84+j*.595+g.random.uniform(-.074, .074)
            pear_blossom(s, x, y, g.random.uniform(.176, .248), g.random.choice([0xDBDCD5, 0xE9E8DF, 0xC1C1BC]))
    s.box(-7.09, 3.22, .11, 5.44, .96, .087, 0x32524C)
    g.lettering.letters("이화여자대학교", -7.09, 3.70, .183, 4.28, 0xF3F0D7)
    # Guard pavilion and the cantilevered fan of thin metal roof fins.
    x, z = 5.92, -3.37
    s.box(x, -.58, z, 3.58, 1.58, 3.82, 0x929895)
    m.box(x, .92, z, 3.49, 1.72, 3.71, 0x344D55)
    for side in (-1, 1):
        for i in range(4):
            m.box(x-1.70+i*1.133, .93, z+1.88*side, .067, 1.85, .067, 0xBCC1C0)
            m.box(x+1.742*side, .93, z-1.83+i*1.22, .067, 1.85, .067, 0xBBC1C3)
        for y in (1.03, 2.19, 2.60):
            m.box(x, y, z+side*1.873, 3.57, .056, .084, 0xCCD1CD)
            m.box(x+side*1.761, y, z, .084, .056, 3.81, 0xCCD1CD)
        g.lamps.box(x, 2.46, z+side*1.865, 3.34, .072, .035, 0xEDE0BF)
    m.box(x, 2.61, z, 3.81, .30, 4.05, 0xB0B6B5)
    for i in range(19):
        back = z-3.15+i*.361
        m.prism([(1.38, 3.53), (7.55, 2.79), (8.62, 2.82),
                 (8.62, 2.99), (7.55, 2.94), (1.38, 3.72)], back, back+.257, 0xBEC2C3)
    for i in range(5):
        u = 1.5+1.47*i
        m.box(u, 3.53-.117*(u-1.38), z+.22, .15, .13, 6.92, 0xA2A7A4)
    for i in range(8):
        g.lamps.box(2.96, 3.301, z-2.65+i*.76, .183, .054, .31, 0xE9E0BF)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    out = Path(args[1]) if len(args) > 1 else Path(__file__).resolve().parents[2]/"public/models/heroes"
    out.mkdir(parents=True, exist_ok=True)
    metadata = []
    for key, build in [("yonsei", yonsei), ("korea", korea), ("khu", khu), ("ewha", ewha)]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        gate = Gate()
        build(gate)
        slug = f"uni-{key}-gate"
        h = gate.export(out/f"{slug}.glb")
        metadata.append(dict(id=slug, **SITES[key], h=round(h, 3),
                             glb=f"models/heroes/{slug}.glb", approxDims=True, approxFacade=True))
    if args:
        Path(args[0]).write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
