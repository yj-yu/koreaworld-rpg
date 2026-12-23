"""Seoul Square. Run node scripts/gen-seoul-station-plaza.mjs --square-only.
Blender 4.3 or newer, Pillow, DejaVu Sans Bold and gltfpack. The stock walls, walk
surface, shops, entrance behaviour and roof collision remain in the chunk.

Station photographs, specifications and plan in docs/seoul-square.md.
Only the west elevation receives the original light work. The LED pitch,
tile colours, office occupancy and lobby details are visual estimates.

Roof and rear from Esri World Imagery (north up, z19), looked at only: pale
membrane, a long open plant enclosure in the same tile with two rows of small
openings, chillers at its north end, a green floor, a dark panel field in the
southwest corner, close vertical ribs with a tiled panel at every storey.
Sizes and heights up there are estimates. The game extrudes the low rear annex
to the full 81.9 m, so its walls get the same ribs instead of a blank block.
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
BAYS, SIDES = 50, 12
W, H = (BAYS + SIDES) * 16, 480
TOP, BELT, FOOT = 77.5, 10.35, 4.66
ROOF, COPING = 81.6, 83.25
FLOOR = (TOP-BELT)/20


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
            # Roller blinds, a bronze transom and the dark inner frame.
            d.rectangle((x, y, x+15, y+13), '#492e24')
            d.rectangle((x+3, y, x+12, y+13), '#202329')
            glass = ['#606862', '#575f5d', '#49585c', '#3c494d'][j//5]
            d.rectangle((x+5, y+1, x+10, y+8), glass)
            # Tiled panel under each window, drawn on a real projecting strip.
            d.rectangle((x, y+9, x+15, y+13), '#87553d')
            d.line((x, y+9, x+15, y+9), '#b98d6f')
            d.line((x, y+13, x+15, y+13), '#543426')
            d.line((x, y+11, x+15, y+11), '#744732')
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
        d.rectangle((x, 282, x+31, 347), '#a56f54')
        for y in range(283, 348, 6):
            d.line((x, y, x+31, y), '#8a5a44')
        d.line((x, 282, x, 347), '#8b5b45')
        d.rectangle((x+10, 295, x+20, 334), '#5e4032')
        d.rectangle((x+11, 296, x+19, 334), '#1c2024')
        d.rectangle((x+13, 298, x+18, 332), '#465356' if i % 3 else '#7a807a')
        d.line((x+13, 298, x+13, 332), '#737676')
        d.line((x+11, 308, x+19, 308), '#242b2d', 2)
        d.line((x+10, 335, x+20, 335), '#da8956')
        if i in (3, 6):
            n.rectangle((x+13, 310, x+18, 332), '#b19d7c' if i == 3 else '#709695')

    # Roof plant. Two fans, louvred case, chiller tube bank, dark panels.
    d.rectangle((328, 282, 423, 479), '#8b908d')
    for y in (284, 332):
        d.rectangle((330, y, 375, y+45), '#a4a8a4')
        d.ellipse((333, y+3, 372, y+42), '#54595a')
        d.ellipse((336, y+6, 369, y+39), '#1d2021')
        for i in range(6):
            t = i*math.pi/3
            d.line((352, y+22, 352+16*math.cos(t), y+22+16*math.sin(t)), '#7f8583', 3)
    for y in range(286, 330, 4):
        d.rectangle((382, y, 420, y+1), '#565b5a')
    d.rectangle((330, 384, 420, 430), '#23303c')
    for x in range(330, 421, 15):
        d.line((x, 384, x, 430), '#75808a')
    for y in range(384, 431, 23):
        d.line((330, y, 420, y), '#75808a')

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


def atlases(folder):
    day = Image.new('RGB', (W, H), '#884f32')
    night = Image.new('RGB', (W, H))
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    office(d, n)
    clay(d, n)
    lobby(d, n)
    d.rectangle((438, 284, 690, 325), '#a9765a')
    font = ImageFont.truetype('DejaVuSans-Bold.ttf', 24)
    for brush, color in [(d, '#fff3da'), (n, '#fff2d8')]:
        brush.text((562, 305), 'SEOUL SQUARE', fill=color, font=font, anchor='mm')
    d.rectangle((536, 335, 559, 364), '#cfa37a')
    n.rectangle((536, 335, 559, 364), '#ffd59a')
    d.rectangle((440, 370, 580, 466), '#94674f')
    for x in range(442, 581, 4):
        d.line((x, 370, x, 466), '#5c3e30', 2)
    for im, name in [(day, 'panes'), (night, 'crossing')]:
        im.convert('P', palette=Image.Palette.ADAPTIVE, colors=128).save(folder/(name+'.png'), optimize=True)


LAMP = (542, 341, 553, 359)
FAN, CASE, PANELS = (331, 285, 375, 329), (381, 285, 421, 329), (330, 384, 420, 430)


def linear(h):
    return tuple(((c/255+.055)/1.055)**2.4 if c > 10 else c/3295 for c in bytes.fromhex(h))


# Tile, shade, sill, bronze, flashing, fascia, cut stone, ribs, roof finishes.
TINTS = [linear(h) for h in ['a8694a', '66473a', 'cfb39a', '352e27', 'c4a88f', 'b07a5c', 'c4bba7',
                             'ba8162', 'b07656', 'd2d1cb', '94928b', '57796a', '79503d']]


def swatch(i):
    return TINTS[i]


def ceramic():
    """A repeat of 2.4 m, tiles of 0.3 by 0.6 m in running courses."""
    im = Image.new('L', (128, 128), 232)
    d = ImageDraw.Draw(im)
    for j in range(8):
        for i in range(4):
            x, y = i*32, j*16
            d.rectangle((x, y, x+31, y+15), 228+(i*5+j*3+i*j) % 5*5)
            d.line((x, y+15, x+31, y+15), 158)
            d.line((x, y, x+31, y), 254)
            d.line((x, y, x, y+15), 178)
    return im.convert('P')


class Batch:
    def __init__(self):
        self.xyz, self.uv, self.tint, self.faces = [], [], [], []

    def tile(self, pts, tint):
        # Courses stay level and continuous from one wall piece to the next.
        a, b, c = pts[:3]
        u, v = [b[i]-a[i] for i in range(3)], [c[i]-a[i] for i in range(3)]
        n = u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]
        size = math.hypot(n[0], n[1])
        if size < abs(n[2]):
            uv = [(x/2.4, y/2.4) for x, y, z in pts]
        else:
            uv = [((y*n[0]-x*n[1])/size/2.4, z/2.4) for x, y, z in pts]
        k = math.floor(min(q[0] for q in uv)), math.floor(min(q[1] for q in uv))
        self.uv += [(a-k[0], b-k[1]) for a, b in uv]
        self.faces.append(tuple(range(len(self.xyz), len(self.xyz)+len(pts))))
        self.xyz += pts
        self.tint += [(*tint, 1)]*len(pts)

    def quad(self, pts, rect):
        if len(rect) == 3:
            return self.tile(pts, rect)
        l, top, r, bottom = rect
        self.faces.append(tuple(range(len(self.xyz), len(self.xyz)+4)))
        self.xyz.extend(pts)
        self.uv.extend((x/W, 1-y/H) for x, y in [(l,bottom), (r,bottom), (r,top), (l,top)])

    def create(self, name, folder, lit):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz, [], self.faces)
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
        for tex, socket in ([('panes', 'Base Color'), ('crossing', 'Emission Color')] if lit
                            else [('ceramic', 'Base Color')]):
            n = nodes.new('ShaderNodeTexImage')
            n.image = bpy.data.images.load(str(folder/(tex+'.png')), check_existing=True)
            out = n.outputs['Color']
            if not lit:
                mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data.foreach_set(
                    'color', [q for c in self.tint for q in c])
                mix, vc = nodes.new('ShaderNodeMix'), nodes.new('ShaderNodeVertexColor')
                mix.data_type, mix.blend_type, vc.layer_name = 'RGBA', 'MULTIPLY', 'Color'
                mix.inputs['Factor'].default_value = 1
                mat.node_tree.links.new(out, mix.inputs[6])
                mat.node_tree.links.new(vc.outputs['Color'], mix.inputs[7])
                out = mix.outputs[2]
            mat.node_tree.links.new(out, p.inputs[socket])
        if lit:
            mat['receiveShadow'] = True
            p.inputs['Emission Strength'].default_value = 1
            p.inputs['Metallic'].default_value = .22
        p.inputs['Roughness'].default_value = .29 if lit else .78


def elevation(a, b, bays, glass, stone, grade=None):
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    w = math.hypot(dx, dz)
    dx, dz = dx/w, dz/w
    edge = .84 if w > 5 else .1
    step = (w-2*edge)/bays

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

    # Deep ceramic returns. Bands round the whole outline close both ends.
    for i in range(bays+1):
        u = edge+i*step
        l = u-.25*step if i else -.35 if w > 5 else -.08
        r = u+.25*step if i < bays else w+.35 if w > 5 else w+.08
        q, p = panel(l, r, BELT, TOP, .38), panel(l, r, BELT, TOP, .125)
        stone.quad(q, swatch(7+i % 2))
        for j, k in [(1, 2), (3, 0)]:
            stone.quad([p[j], p[k], q[k], q[j]], swatch(12))
    size = BAYS if grade else SIDES
    for start in range(0, bays, size):
        n = min(bays-start, size)
        u = 0 if grade else 16*BAYS
        l = edge+start*step
        r = l+n*step
        glass.quad(panel(l, r, BELT, TOP, .132), (u, .1, u+16*n, 279.8))
        if w < 5:
            continue
        # The panels carry their own row of the picture, so the light runs on.
        for j in range(20):
            y, h = TOP-FLOOR*(j+1), TOP-FLOOR*(j+9/14)
            q, p = panel(l, r, y, h, .185), panel(l, r, y, h, .132)
            glass.quad(q, (u, j*14+9.05, u+16*n, j*14+13.95))
            glass.quad([q[3], q[2], p[2], p[3]], (u, j*14+9.05, u+16*n, j*14+9.45))
            glass.quad([p[0], p[1], q[1], q[0]], (u, j*14+13.5, u+16*n, j*14+13.95))
    low = max(1, round(w/2)) if not grade else bays
    for start in range(0, low, 8):
        size = min(8, low-start)
        l, r = w*start/low, w*(start+size)/low
        left, right = l if start else -.1, r if start+size < low else w+.1
        glass.quad(panel(left, right, FOOT, 9.53, .144), (0, 282, 32*size, 348))
        if grade:
            glass.quad(panel(l, r, -.16, FOOT, .083), (0, 282, 32*size, 348))
    if not grade:
        return

    # Central crown louvres and the two word labels on the west face.
    for i in range(2):
        u = w/2+(i-1)*34
        glass.quad(panel(u, u+34, 78.7, 81.1, .42), (441, 375, 577, 463))
    for l, r, y, h, depth in [(w-17.5, w-1.5, 78.95, 80.9, .44), (w/2-3.5, w/2+3.5, 9.45, 10.31, .47)]:
        glass.quad(panel(l, r, y, h, depth), (451, 291, 673, 318))

    # Front-only arcade. A narrow clear strip behind all original sign
    # boxes and rails. Projecting blades start at d=.12 and clear the glass.
    stone.quad(panel(0, w, -4.39, -3.46, .015), swatch(3))
    for y, back, front in [(-4.39, .055, .015), (-3.46, .015, .055), (-.16, .055, .083)]:
        stone.quad([point(0, y, back), point(w, y, back), point(w, y, front), point(0, y, front)], swatch(3))
    def edge(j, t, depth):
        dist = w*(j+t)/50
        low = grade[j]*(1-t)+grade[j+1]*t+.03
        return point(dist, low, depth), point(dist, -4.39, depth)

    for i in range(25):
        door = i in (12, 13)
        u = (3 if door else (0, 1, 1, 2, 2, 0, 1, 0)[i % 8])*72
        left, right = w*i/25, w*(i+1)/25
        glass.quad(panel(left, right, -3.46, -.16, .055), (u, 350, u+72, 405))
        for j in range(i*2, i*2+2):
            # The curved glass drums stay inside the player's collision radius.
            profile = [.055, .14, .17] if door else [.055, .055]
            if j % 2:
                profile.reverse()
            n, v = len(profile)-1, u+36*(j % 2)
            for k, (d0, d1) in enumerate(zip(profile, profile[1:])):
                a0, a1 = edge(j, k/n, d0)
                b0, b1 = edge(j, (k+1)/n, d1)
                glass.quad([a0, b0, b1, a1], (v+k*36/n, 414, v+(k+1)*36/n, 479))

    # Light stone surrounds the two revolving doors. Break at the live signs.
    for i in [12, 13, 14]:
        u = w*i/25
        box(u, u+.25, -3.46, -.42, .092, 6, .052, (1, 3))
        box(u, u+.25, grade[2*i]+.04, -4.39, .092, 6, .052, (1, 3))

    # Folded soffit with a slim line of light on the bronze fascia.
    l, r = w*11.5/25, w*14.5/25
    box(l, r, -.41, -.16, 1.35, 1, .04, (0, 1, 2, 3))
    glass.quad(panel(l+.12, r-.12, -.34, -.28, 1.362), LAMP)
    for i in range(3):
        a, b = l+(r-l)*i/3, l+(r-l)*(i+1)/3
        glass.quad([point(a, -.42, .09), point(b, -.42, .09), point(b, -.42, 1.31),
                    point(a, -.42, 1.31)], (7, 355, 68, 377))


def band(pts, y, h, d, back, color, under=True, top=True, inner=None):
    """Mitred course round the outline. inner closes the back of the parapet."""
    n = len(pts)

    def corner(i, d):
        (a, b), (x, z), (c, e) = pts[i-1], pts[i % n], pts[(i+1) % n]
        lu, lv = math.hypot(x-a, z-b), math.hypot(c-x, e-z)
        u, v = ((z-b)/lu, (a-x)/lu), ((e-z)/lv, (x-c)/lv)
        k = max(.35, 1+u[0]*v[0]+u[1]*v[1])
        return x+(u[0]+v[0])/k*d, z+(u[1]+v[1])/k*d

    def at(q, y):
        return q[0], -q[1], y

    for i in range(n):
        a, b, p, q = corner(i+1, d), corner(i, d), corner(i+1, back), corner(i, back)
        stone.quad([at(a, y), at(b, y), at(b, h), at(a, h)], swatch(color))
        if top:
            stone.quad([at(a, h), at(b, h), at(q, h), at(p, h)], swatch(2))
        if under:
            stone.quad([at(p, y), at(q, y), at(b, y), at(a, y)], swatch(1))
        if inner:
            stone.quad([at(q, inner), at(p, inner), at(p, h), at(q, h)], swatch(9))


def case(x0, x1, z0, z1, y, h, side, top):
    c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]
    for (a, b), (d, e) in zip(c, c[1:]+c[:1]):
        q = [(a, -b, y), (d, -e, y), (d, -e, h), (a, -b, h)]
        (glass if len(side) == 4 else stone).quad(q, side)
    (glass if len(top) == 4 else stone).quad([(x, -z, h) for x, z in c], top)


def roof(pts):
    deck = [(pts[i][0], -pts[i][1], ROOF+.08) for i in (0, 36, 2, 1)]
    stone.quad(deck, swatch(9))
    rear = [(x, -z, ROOF+.08) for x, z in pts[2:36]]
    stone.tile(rear[::-1], swatch(10))
    # The slab keeps its own rear parapet where the lower annex begins.
    case(-24.4, -23.9, -54.6, 43.7, ROOF, ROOF+1.1, swatch(5), swatch(2))

    # Open plant enclosure. Outside tiled, two rows of small openings.
    x0, x1, z0, z1, top, floor, t = -50, -35.5, -45.5, 33, ROOF+8.6, ROOF+6.6, .5
    c, k = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], [(x0+t, z1-t), (x1-t, z1-t), (x1-t, z0+t), (x0+t, z0+t)]
    for i in range(4):
        (a, b), (d, e), (f, g), (l, m) = c[i], c[(i+1) % 4], k[i], k[(i+1) % 4]
        parts = 4 if i % 2 else 1
        for j in range(parts):
            p = [a+(d-a)*j/parts, b+(e-b)*j/parts]
            q = [a+(d-a)*(j+1)/parts, b+(e-b)*(j+1)/parts]
            for y in (ROOF, ROOF+4.3):
                glass.quad([(p[0], -p[1], y), (q[0], -q[1], y), (q[0], -q[1], y+4.3), (p[0], -p[1], y+4.3)],
                           (0, 282, 256 if parts > 1 else 192, 348))
        stone.quad([(a, -b, top), (d, -e, top), (l, -m, top), (f, -g, top)], swatch(2))
        stone.quad([(l, -m, floor), (f, -g, floor), (f, -g, top), (l, -m, top)], swatch(5))
    stone.quad([(x, -z, floor) for x, z in k], swatch(11))
    # Chillers fill the north end. Pipes and small condensers follow the west wall.
    for i in range(4):
        z = -42.5+i*6
        case(-48.2, -37.4, z-2.5, z+2.5, floor, floor+2.5, CASE, swatch(10))
        for x in (-45.4, -40.2):
            case(x-2.2, x+2.2, z-2.2, z+2.2, floor+2.5, floor+3, swatch(10), FAN)
    for i in range(9):
        z = -17+i*2.9
        case(-49.1, -46.9, z, z+1.7, floor, floor+1.5, CASE, FAN)
    case(-43.5, -39, -2.5, 2, floor, floor+2.2, CASE, swatch(9))
    # Dark panels tilt to the south in the open corner behind the west parapet.
    for i in range(3):
        z = 34.6+i*3.1
        glass.quad([(-60, -z-2.5, ROOF+.35), (-45.5, -z-2.5, ROOF+.35), (-45.5, -z, ROOF+1.2), (-60, -z, ROOF+1.2)], PANELS)
        stone.quad([(-45.5, -z, ROOF), (-60, -z, ROOF), (-60, -z, ROOF+1.2), (-45.5, -z, ROOF+1.2)], swatch(3))
    case(-32, -28.4, -52.5, -48, ROOF, ROOF+2.8, swatch(5), swatch(4))


def build():
    global glass, stone
    pts, grade = map(json.loads, sys.argv[sys.argv.index('--')+1:])
    assert len(pts) == 37 and pts[0][1] - pts[1][1] > 100
    assert len(grade) == 51 and -10 < min(grade) <= max(grade) < -5
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass, stone = Batch(), Batch()
    for i in range(len(pts)):
        a, b = pts[(i+1) % len(pts)], pts[i]
        bays = BAYS if i == 0 else 19 if i in (1, 36) else max(1, round((math.dist(a, b)-1.68)/2))
        elevation(a, b, bays, glass, stone, None if i else grade)
    band(pts, FOOT, FOOT+.14, .23, .07, 2)
    band(pts, 9.53, BELT, .44, .1, 5)
    band(pts, TOP, 82.95, .4, .1, 5, top=False)
    band(pts, 82.95, COPING, .5, -.6, 4, inner=ROOF)
    roof(pts)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        atlases(folder)
        ceramic().save(folder/'ceramic.png', optimize=True)
        glass.create('Seoul Square | glass', folder, True)
        stone.create('Seoul Square | clay', folder, False)
        raw = folder/'square.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_extras=True, export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', OUT, '-cc', '-vp', '15', '-vt', '14', '-ke'], check=True)
        print('Seoul Square', OUT.stat().st_size, 'bytes,', (len(stone.xyz)+len(glass.xyz))//2, 'triangles')


build()
