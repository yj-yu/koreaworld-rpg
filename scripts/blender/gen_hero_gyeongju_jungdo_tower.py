"""The modern Jungdo Tower at Bomun, Gyeongju. Blender 4.3, metres.

Run node scripts/regional-landmarks/build-modern.mjs gyeongju-jungdo-tower.
The measured map footprint and published height constrain a photo study.
Section heights, joinery, stonework and finishes are visual estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy


OUT = Path(__file__).resolve().parents[2] / 'public/models/heroes/gyeongju-jungdo-tower.glb'
BASE = -4
DECK = 1.90
EAVES = [7.65 + 5.35*k for k in range(9)]
CORE = [10.9 - .585*k for k in range(9)]
EDGE = [16.05 - .69*k for k in range(9)]
TIMBER = '854829'
SHADOW = '42271f'
BRASS = 'cb9348'
LIGHT = 'e2b46d'
STONE = 'bebcb6'
rng = Random(2016)


class Finish:
    def __init__(self, name, rough, metal, glow=None):
        self.name = name
        self.verts, self.faces, self.rgb = [], [], []
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        tree = self.mat.node_tree
        slot = tree.nodes['Principled BSDF'].inputs
        slot['Roughness'].default_value = rough
        slot['Metallic'].default_value = metal
        paint = tree.nodes.new('ShaderNodeVertexColor')
        paint.layer_name = 'Finish'
        tree.links.new(paint.outputs['Color'], slot['Base Color'])
        if glow:
            slot['Emission Color'].default_value = (*glow, 1)
            slot['Emission Strength'].default_value = 1

    def add(self, color, points):
        n = len(self.verts)
        self.verts.extend(points)
        self.faces.append(tuple(range(n, n+len(points))))
        if isinstance(color, str):
            color = [color]*len(points)
        self.rgb.extend(bytes.fromhex(s) for s in color)

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        layer = mesh.color_attributes.new(name='Finish', type='BYTE_COLOR', domain='POINT')
        for v, rgb in zip(layer.data, self.rgb):
            v.color_srgb = (*[x/255 for x in rgb], 1)
        mesh.materials.append(self.mat)
        mesh.update()
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), 'triangles')


class Side:
    """Local right, distance from centre, height. Front faces Blender -Y."""
    def __init__(self, n):
        self.index = n
        self.c, self.s = ((1, 0), (0, 1), (-1, 0), (0, -1))[n]

    def pos(self, x, d, h):
        return (self.c*x + self.s*d, self.s*x - self.c*d, h)

    def face(self, mat, color, a, b, lo, hi, d):
        mat.add(color, [self.pos(x, d, y) for x, y in
                        [(a, lo), (b, lo), (b, hi), (a, hi)]])

    def box(self, mat, color, a, b, back, front, lo, hi, closed=True):
        rect = [(a, lo), (b, lo), (b, hi), (a, hi)]
        self.face(mat, color, a, b, lo, hi, front)
        if closed:
            self.face(mat, color, b, a, lo, hi, back)
        for (x, y), (u, v) in zip(rect, rect[1:] + rect[:1]):
            mat.add(color, [self.pos(x, back, y), self.pos(u, back, v),
                            self.pos(u, front, v), self.pos(x, front, y)])

    def slope(self, mat, color, x1, x2, d, y, d2, y2):
        mat.add(color, [self.pos(x1, d, y), self.pos(x2, d, y),
                        self.pos(x2, d2, y2), self.pos(x1, d2, y2)])


def plinth(f):
    f.face(wood, ('6e7271', '6e7271', 'acaea8', 'acaea8'), -13, 13, BASE, DECK, 13)
    f.face(wood, STONE, -13.15, 13.15, DECK-.21, DECK, 13.15)
    f.slope(wood, '87877e', -13.15, 13.15, 13, DECK-.21, 13.15, DECK-.21)
    wood.add(('b5b4ad', 'b5b4ad', '8c8981', '8c8981'),
             [f.pos(s*r, r, DECK) for s, r in
              [(-1, 13.15), (1, 13.15), (1, 10.8), (-1, 10.8)]])
    for s in (-1, 1):
        a, b = sorted((s*2.05, s*12.83))
        f.box(wood, STONE, a, b, 12.56, 12.91, DECK, DECK+.18)
        f.box(wood, 'd2d0c5', a, b, 12.64, 12.87, DECK+.78, DECK+.96)
        for i in range(6):
            x = a+(b-a)*i/5
            f.box(wood, 'cbc9c0', x-.16, x+.16, 12.59, 12.91, DECK, DECK+1.19)
            if i < 5:
                f.face(wood, '848988', x+.08, x+2.08, DECK-1.06, DECK-.31, 13.015)
                f.face(wood, 'a4a69e', x+.14, x+2.02, DECK-.96, DECK-.35, 13.041)


def stairs(f, n, rise):
    for i in range(n):
        d = 13.15 + .32*(n-i)
        h = DECK - rise*(n-i)
        f.face(wood, 'a09e95', -1.8, 1.8, BASE if i == 0 else h-rise, h, d)
        f.slope(wood, STONE, -1.8, 1.8, d, h, d-.32, h)
    for sign in (-1, 1):
        a, b = sorted((1.8*sign, 2.1*sign))
        near, far = 13.15, 13.15+.32*n
        high, low = DECK+.22, DECK-n*rise+.23
        for h, k in ((0, 0), (.79, .15)):
            f.slope(wood, 'd3d2c8', a, b, far, low+h, near, high+h)
            for x, reverse in ((a, True), (b, False)):
                edge = [f.pos(x, far, low+h-k if h else BASE),
                        f.pos(x, near, high+h-k if h else BASE),
                        f.pos(x, near, high+h), f.pos(x, far, low+h)]
                wood.add(STONE, edge[::-1] if reverse else edge)
        for d, y in [(near, high), (far, low)]:
            f.box(wood, 'd2d0c7', a-.025, b+.025, d-.13, d+.13, BASE, y+1.03)


def glazing(f, k, floor, top):
    r = CORE[k]
    post = .20 if k == 0 else .155
    width = r*2/7
    lower = floor+.09
    header = top-(2.18 if k == 0 else 1.37)
    # Broad shadow gradient under the deep eaves. The seven equal bays
    # continue through the top storey even as the frame steps inward.
    f.face(wood, ('915531', '915531', '39231e', '39231e'), -r, r, floor, top+.61, r)
    f.face(brass, 'c28945', -r, r, lower, header, r+.022)
    f.face(wood, '693b28', -r, r, header, header+.31, r+.065)
    f.face(wood, ('79412a', '79412a', '382018', '382018'),
           -r-.25, r+.25, top-.71, top-.34, r+.36)
    for j in range(7):
        x, m = j*width-r, (j+.5)*width-r
        a, b = x+post+.1, x+width-post-.1
        frame = lit if (k == 0 and j == 3) or rng.random() < .23 else slate
        pane = rng.choice(['587481', '60808f', '516979', '6b8792'])
        colors = ('283a3d', '283a3d', pane, pane)
        count = 3 if k == 0 else 2
        for l in range(count):
            u, w = a+l*(b-a)/count, (b-a)/count
            f.face(frame, colors, u+.035, u+w-.035, lower+.07, header-.11, r+.051)
        f.face(slate, '384547', a, b, header+.31, top-.71, r+.027)
        if k == 0:
            for y in (lower+.4, lower+1.15, lower+1.86, header-.61):
                f.face(brass, LIGHT, a, b, y, y+.064, r+.082)
            for l in range(3):
                c = a+(l+.5)*(b-a)/3
                for y in (lower+1.55, header-.36):
                    brass.add('e0a95b', [f.pos(c+dx, r+.097, y+dh)
                                        for dx, dh in ((0, -.18),(.14, 0),(0,.18),(-.14,0))])
            if j == 3:
                for sign in (-1, 1):
                    c = m+sign*.53
                    f.box(brass, LIGHT, c-.045, c+.045, r+.061, r+.23, floor+.85, floor+1.65)
        if k < 4:
            # Angled struts across the narrow glazed transom.
            for sign in (-1, 1):
                wood.add('8b5031', [f.pos(m+d, r+.083, y)
                                    for d, y in ((sign*.46-.08, header+.31),
                                                 (sign*.46+.08, header+.31),
                                                 (.08, top-.71), (-.08, top-.71))])
    for j in range(8):
        x = j*width-r
        if not k:
            f.box(wood, TIMBER, x-post, x+post, r-.21, r+.27, floor, top-.49)
            f.box(wood, STONE, x-.25, x+.25, r-.22, r+.32, floor, floor+.28)
        else:
            f.face(wood, ('925432','925432','4e2b1e','4e2b1e'), x-post, x+post,
                   floor, top-.63, r+.19)
        # The projecting bracket and its lighter end grain.
        f.slope(wood, ('59311e','59311e','8e512e','8e512e'),
                x-.18, x+.18, r+.2, header+.12, r+1.21, top-.7)
        f.face(wood, '935536', x-.24, x+.24, top-.77, top-.48, r+1.21)
        if k == 0:
            f.box(wood, '76432a', x-.37, x+.37, r+.19, r+1.02, top-.97, top-.7)


def balustrade(f, r, floor):
    # Gold fascia with openwork stepped rails, held clear of the dark glass.
    d = r+1.18
    f.face(brass, 'bc8343', -d, d, floor-.17, floor+.23, d)
    f.face(lit, LIGHT, -d, d, floor+.87, floor+1.01, d)
    f.face(brass, BRASS, -d, d, floor+.65, floor+.74, d)
    count = 14 if r > 9 else 7
    w = 2*d/count
    for j in range(count):
        x = j*w-d
        f.face(brass, LIGHT, x, x+.09, floor+.23, floor+.87, d)
        f.face(brass, BRASS, x+.09, x+.71*w, floor+.41, floor+.50, d)
        f.face(brass, LIGHT, x+.71*w, x+.71*w+.09, floor+.23, floor+.50, d)
    f.slope(wood, '693a28', -d, d, d, floor, r, floor)
    f.slope(brass, 'f4c876', -d, d, d, floor+1.01, d-.09, floor+1.01)


def roof(f, k):
    # Radial section through a swept hipped roof. The drip line turns up
    # rapidly near each corner while the inner edge stays level.
    radius = EDGE[k]
    top = EAVES[k]
    last = k == 8
    foot = CORE[k]
    inner = CORE[k+1]+1.18 if not last else 1.18
    h = 1.54 if not last else 2.4
    sections = [
        (foot-.05, -.14, .04),
        (radius-.12, -.43, .79),
        (radius-.01, -.22, .84),
        (radius, .02, .85),
        ((inner+radius)*.5, .32*h, .38),
        (inner, h, 0),
    ]

    def pt(u, section, lift=0):
        d, y, bow = sections[section]
        return f.pos(u*d, d, top+y+lift+bow*abs(u)**3.6)

    colors = [
        (wood, ('36211b', '36211b', '985932', '985932')),
        (brass, '774028'), (slate, '343542'),
        (slate, ('606574', '606574', '464955', '464955')),
        (slate, ('464955', '464955', '30323b', '30323b')),
    ]
    segments = 8
    for i, (material, tint) in enumerate(colors):
        for j in range(segments):
            a, b = 2*j/segments-1, 2*(j+1)/segments-1
            material.add(tint, [pt(a, i), pt(b, i), pt(b, i+1), pt(a, i+1)])
    # Cap the hip joint and return the ridge beyond the lowest drip tile.
    for i in (3, 4):
        slate.add('757680', [pt(.98, i, .036), pt(1, i, .19),
                            pt(1, i+1, .19), pt(.98, i+1, .036)])
        slate.add('555b63', [pt(-1, i, .19), pt(-.98, i, .036),
                            pt(-.98, i+1, .036), pt(-1, i+1, .19)])
    # Fan rafters and tile ribs are grouped to remain distinct at distance.
    count = 30 if k == 0 else 20 if k < 3 else 16
    for j in range(count):
        a = (j+.5)*2/count-1
        # Follow the facets of the curved eave, including its raised corners.
        def on_arc(t, ring, offset):
            n = int((t+1)*segments/2)
            u = n*2/segments-1
            v = u+2/segments
            factor = (t-u)*segments/2
            return tuple(x*(1-factor)+y*factor for x, y in
                         zip(pt(u, ring, offset), pt(v, ring, offset)))

        def stripe(material, shade, start, end, dy, width):
            material.add(shade, [on_arc(a-width, start, dy), on_arc(a+width, start, dy),
                                 on_arc(a+width, end, dy), on_arc(a-width, end, dy)])
        stripe(slate, '343642', 3, 4, .035, .007)
        if k < 3 or last:
            stripe(slate, '32343c', 4, 5, .035, .007)
        if k < 3 or j%2 == 0:
            stripe(wood, 'aa693b', 0, 1, -.042, .009)


def spire():
    # Nine diminishing gilded discs and the bud above the square roof cap.
    for d, lo, hi, c in ((1.26, 52.79, 53.84, '553326'), (1.34, 53.81, 54.1, '393b42'),
                         (1.16, 54.08, 54.28, BRASS)):
        sides[0].box(brass if c == BRASS else wood, c, -d, d, -d, d, lo, hi)
    profile = [(54.25, .92), (54.51, .64), (54.91, .89), (55.45, .86), (55.9, .61)]
    for i in range(9):
        h = 56.0+i*.62
        r = 1.03-i*.031
        profile.extend([(h, r), (h+.16, r), (h+.37, r*.62)])
    profile.extend([(61.63, .52), (62.23, .62), (62.96, .5),
                    (63.57, .24), (63.96, .24), (64.18, .13),
                    (64.75, .26), (65.08, .07), (68, .024)])
    n = 10
    for (y, r), (h, R) in zip(profile, profile[1:]):
        tint = 'ad712c' if R > r else 'ebbc56'
        finish = lit if R == r and 56 <= y < 61 else brass
        for j in range(n):
            finish.add(tint, [(d*cos(2*pi*k/n), d*sin(2*pi*k/n), z)
                              for k, d, z in ((j, r, y), (j+1, r, y), (j+1, R, h), (j, R, h))])


def build():
    for f in sides:
        plinth(f)
        n, base = [(17, -1.46), (2, 1.5), (8, .38), (18, -1.68)][f.index]
        stairs(f, n, (DECK-base)/(n+1))
        for k, h in enumerate(EAVES):
            floor = EAVES[k-1]+1.54 if k else DECK
            glazing(f, k, floor, h)
            if k:
                balustrade(f, CORE[k], floor)
            roof(f, k)
    spire()


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    sides = [Side(i) for i in range(4)]
    wood = Finish('Pine frame and granite', .72, .01)
    # Subtle spill on the metalwork and curved fascia below each drip line.
    # Keep these much dimmer than the occupied rooms and retain day shadows.
    brass = Finish('Gilt rail and fascia', .42, .57, (.095, .043, .014))
    brass.mat['receiveShadow'] = True
    slate = Finish('Slate and smoked glass', .36, .16)
    lit = Finish('Amber window glow', .35, .17, (.55, .32, .13))
    build()
    for part in (wood, brass, slate, lit):
        part.bake()
    bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB', export_yup=True,
                              export_animations=False, export_vertex_color='ACTIVE')
