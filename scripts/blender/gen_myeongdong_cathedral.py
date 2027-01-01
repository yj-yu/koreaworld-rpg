"""Myeongdong Cathedral, Seoul. Build from the repository root with Blender 4.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_myeongdong_cathedral.py
node scripts/compress-heroes.mjs public/models/heroes/myeongdong-cathedral.glb

Optional arguments after -- are an output directory and the word preview.
+Z faces the entrance, in metres. The existing MYEONGDONG_SPEC defines the
four collision volumes and map rotation. OSM way 210335697 (OpenStreetMap
contributors, ODbL) confirms the building and 23 m nave. The satellite picture
shows verdigris roofs all over and a choir that ends in half a decagon, with a
low ambulatory round the high apse.

Facade proportions, glazing colours and night exposure are estimates.
Visual references (Wikimedia Commons, no borrowed textures or geometry):
  File:Myeongdong Cathedral facade 2024-03-18.jpg
  File:Entrance to Myeongdong Cathedral.jpg
  File:External Detail on the Myeongdong Cathedral.jpg
  File:명동성당 측면1.jpg, File:명동성당 측면2.jpg, File:명동성당 야경.jpg
"""
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT/'public/data/landmarks-meta.json').read_text())['specs']['MYEONGDONG_SPEC']
TAU = math.tau
CHOIR = SPEC['choir'][1]                                         # half width, and radius of the apse
APSE = SPEC['choir'][2]+CHOIR*math.cos(math.radians(18))        # z of its centre
RED, UMBER, RUBBLE = 0xA66A56, 0x86523F, 0x72625C
GREY, PALE, CHARCOAL = 0x827E76, 0xA29A8B, 0x544C49
STONE, GRANITE, ROOF = 0xBBAD99, 0x9D9586, 0x87A192
COPPER, BRONZE, OAK = 0x789581, 0x584537, 0x562F27


def rgb(color):
    return tuple(((color >> shift & 255)/255)**2.2 for shift in (16, 8, 0))


def bake(label, n, pixel):
    image = bpy.data.images.new(label, width=n, height=n, alpha=False)
    if callable(pixel):
        pixel = np.array([[pixel(i, j) for i in range(n)] for j in range(n)])
    values = np.concatenate([pixel, np.ones((n, n, 1))], -1).astype(np.float32).ravel()
    image.pixels.foreach_set(values)
    image.update()
    image.pack()
    return image


def tiles():
    # A seamless stretcher bond, 3.84 m to a side: 16 bricks by 48 courses.
    # The game shares this tile across all wall colours and samples mip levels
    # at distance, instead of drawing bricks. Weathering is invented.
    rng = np.random.default_rng(1898)
    n = 1024
    y, x = (np.mgrid[0:n, 0:n]+.5)/n
    row = np.floor(y*48).astype(int)
    u = (x*16+.5*(row % 2)) % 16
    col = u.astype(int)
    fu, fv = u-col, y*48-row
    # Distances from the joint in millimetres, ragged by a few.
    wobble = rng.normal(0, 1.1, (n, n))
    side, bed = np.minimum(fu, 1-fu)*240+wobble, np.minimum(fv, 1-fv)*80+wobble
    joint = np.minimum(side, bed)

    def cloud(k):
        p = np.pad(rng.normal(0, 1, (k, k)), ((0, 1), (0, 1)), mode='wrap')
        i, j = np.floor(x*k).astype(int), np.floor(y*k).astype(int)
        s, t = x*k-i, y*k-j
        s, t = s*s*(3-2*s), t*t*(3-2*t)
        return (p[j,i]*(1-s)+p[j,i+1]*s)*(1-t) + (p[j+1,i]*(1-s)+p[j+1,i+1]*s)*t

    tone = rng.normal(.80, .055, (48, 16)) - .17*(rng.random((48, 16)) < .09)
    warm = rng.normal(0, .022, (48, 16))
    v = tone[row, col]*(1+.035*rng.normal(0, 1, (n, n))+.05*cloud(5)+.03*cloud(60))
    v *= np.where((fv < .17) & (joint > 5), .86, 1)     # shaded lower arris
    v *= np.where((fv > .85) & (joint > 5), 1.06, 1)
    w = warm[row, col]
    fired = np.stack([v*(1+w), v, v*(1-w)], -1)
    mortar = .70*(1+.05*cloud(5)+.05*rng.normal(0, 1, (n, n)))
    fired = np.where((joint < 5)[..., None], mortar[..., None]*np.array([.92, 1.12, 1.16]), fired)
    fired = np.clip(fired, 0, 1)

    def pool(i, j):
        # Projected wash on selected masonry. The footprint broadens as
        # intensity falls off. This is only sampled by the night material.
        h = (j+.5)/64
        d = ((i+.5)/64-.5)/(.155+.51*h)
        f = .47*math.exp(-1.14*d*d-1.8*h)+.14
        return (f, .77*f, .50*f)

    def glass(i, j):
        # Grisaille, small ruby/amber/blue insets and diamond-shaped leads.
        a, b = abs(i-47.5), abs(j-47.5)
        r = math.hypot(a, b)
        if abs(a+b-48) < 1.35 or abs(r-28) < 1.35 or abs(r-10) < 1.25 or a > 46 or b > 46:
            return (.11, .10, .093)
        if r < 10:
            return (.88, .63, .35)
        if a+b > 60:
            return (.53, .27, .20)
        if r < 28:
            return (.41, .53, .61) if a > b else (.51, .65, .63)
        return (.57, .64, .70)

    return (bake('Handmade_Bond', n, fired), bake('Soffit_Wash', 64, pool),
            bake('Lead_and_Grisaille', 96, glass))


class Batch:
    def __init__(self, name, rough, metallic=0., texture=None, emission=None):
        self.name, self.rough, self.metallic = name, rough, metallic
        self.texture, self.emission = texture, emission
        self.points, self.faces, self.colors = [], [], []
        self.uv, self.wash = [], []

    def add(self, pts, color, uv=None):
        n = len(self.points)
        self.points.extend((x, -z, y) for x, y, z in pts)
        self.faces.append(tuple(range(n, len(self.points))))
        self.colors.extend([(*rgb(color), 1.)]*len(pts))
        if self.texture is None:
            return
        a, b, c = [Vector(p) for p in pts[:3]]
        normal = (b-a).cross(c-a)
        i, j = [(2, 1), (0, 2), (0, 1)][max(range(3), key=lambda k: abs(normal[k]))]
        size = 1.92 if 'Grisaille' in self.name else 3.84
        self.uv.extend(uv or [(p[i]/size, p[j]/size) for p in pts])
        if self.emission and self.emission[0] and self.emission[0] != self.texture:
            # Planar projection per facet on UV1, independent of the mortar.
            lo, hi = min(p[i] for p in pts), max(p[i] for p in pts)
            base, top = min(p[j] for p in pts), max(p[j] for p in pts)
            self.wash.extend([(.015+.97*(p[i]-lo)/max(.001, hi-lo),
                               .015+.97*(p[j]-base)/max(.001, top-base)) for p in pts])

    def emit(self):
        geo = bpy.data.meshes.new(self.name)
        geo.from_pydata(self.points, [], self.faces)
        geo.update()
        attr = geo.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for i, rgba in enumerate(self.colors):
            attr.data[i].color = rgba
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        net = mat.node_tree
        shader = net.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metallic
        vc = net.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'

        def sample(tex, values, layer):
            uv = geo.uv_layers.new(name=layer)
            for loop in geo.loops:
                uv.data[loop.index].uv = values[loop.vertex_index]
            node = net.nodes.new('ShaderNodeTexImage')
            node.image = tex
            coord = net.nodes.new('ShaderNodeUVMap')
            coord.uv_map = layer
            net.links.new(coord.outputs['UV'], node.inputs['Vector'])
            return node.outputs['Color']

        shade = vc.outputs['Color']
        if self.texture:
            paint = sample(self.texture, self.uv, 'Surface')
            mix = net.nodes.new('ShaderNodeMixRGB')
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Fac'].default_value = 1.
            net.links.new(shade, mix.inputs[1])
            net.links.new(paint, mix.inputs[2])
            shade = mix.outputs['Color']
        net.links.new(shade, shader.inputs['Base Color'])
        if self.emission:
            light, intensity = self.emission
            out = shader.inputs['Emission Color']
            if light:
                net.links.new(sample(light, self.wash, 'Wash') if self.wash else paint, out)
            else:
                out.default_value = (.49, .80, .79, 1.) if 'Verdigris' in self.name else (1., .78, .44, 1.)
            shader.inputs['Emission Strength'].default_value = intensity
        geo.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, geo))


class Front:
    """Local wall coordinates (horizontal, elevation, offset towards viewer)."""
    def __init__(self, x=0, z=0, nx=0, nz=1):
        self.x, self.z, self.nx, self.nz = x, z, nx, nz

    def point(self, u, y, d):
        return self.x+u*self.nz+d*self.nx, y, self.z-u*self.nx+d*self.nz

    def face(self, batch, points, color, uv=None):
        batch.add([self.point(*p) for p in points], color, uv)

    def box(self, b, x, y, d, w, h, depth, color):
        a, t = x-w/2, x+w/2
        self.slab(b, [(a, y), (t, y), (t, y+h), (a, y+h)], d-depth/2, d+depth/2, color)

    def slab(self, b, outline, near, far, color):
        front = [(x, y, far) for x, y in outline]
        back = [(x, y, near) for x, y in outline]
        self.face(b, front, color)
        self.face(b, back[::-1], color)
        for i in range(len(front)):
            self.face(b, [front[i-1], back[i-1], back[i], front[i]], color)

    def panel(self, b, x, y, d, width, height, color, uv=None):
        l, r, t = x-width/2, x+width/2, y+height
        self.face(b, [(l, y, d), (r, y, d), (r, t, d), (l, t, d)], color, uv)

    def circle(self, batch, x, y, z, radius, color, n=24, inner=0):
        def p(i, rad):
            a = TAU*i/n
            return x+rad*math.cos(a), y+rad*math.sin(a), z
        for i in range(n):
            vs = [p(i, radius), p(i+1, radius), p(i+1, inner)]
            if inner:
                vs.append(p(i, inner))
            self.face(batch, vs, color)


def frustum(b, x, z, y, rb, rt, h, sides, color, angle=0):
    pts = [(math.sin(TAU*i/sides+angle), math.cos(TAU*i/sides+angle)) for i in range(sides)]
    bottom = [(x+rb*u, y, z+rb*v) for u, v in pts]
    top = [(x+rt*u, y+h, z+rt*v) for u, v in pts]
    for i in range(sides):
        b.add([bottom[i-1], bottom[i], top[i], top[i-1]], color)
    b.add(top, color)


def arch(f, b, x, y, z, width, h, rise, color, rim=0., steps=10):
    # Two segments meet at a cusp. Reuse the same section for the leaded
    # lights and the concentric orders of the Gothic portal.
    spring = y+h-rise
    def p(i, r):
        t = 2*i/steps-1
        return (x+t*(width/2+r), spring+(rise+r)*math.sqrt(max(0, (1-abs(t))*(1+.43*abs(t)))), z)
    if rim:
        for side in (-1, 1):
            f.panel(b, x+side*(width+rim)/2, y, z, rim, spring-y, color)
        for i in range(steps):
            f.face(b, [p(i, 0), p(i+1, 0), p(i+1, rim), p(i, rim)], color)
    else:
        f.panel(b, x, y, z, width, spring-y, color)
        for i in range(steps):
            f.face(b, [(x, spring, z), p(i+1, 0), p(i, 0)], color)


def window(f, x, y, width, h, tall=False):
    r = width/2
    rise = min(width*.66, h*.47)
    arch(f, stone, x, y, .04, width, h, rise, CHARCOAL, rim=.22)
    arch(f, lit, x, y, .08, width+.06, h+.03, rise+.03, GREY, rim=.12)
    arch(f, stone, x, y, .065, width-.04, h-.02, rise, UMBER)
    pane_w = r-.155
    peak = h-width*.53
    for side in (-1, 1):
        u = x+side*r*.48
        arch(f, glass, u, y+.04, .12, pane_w, peak, pane_w*.63, 0x5E686C, steps=6)
        arch(f, trim, u, y+.04, .148, pane_w, peak, pane_w*.63, 0x615552, rim=.062, steps=6)
        count = 7 if tall else 4
        for i in range(1, count):
            f.panel(trim, u, y+peak*i/count, .158, pane_w, .046, 0x423C39)
    f.box(stone, x, y-.14, .04, width+.6, .16, .32, GREY)
    rad = width*.211
    mid = y+h-rad*1.35
    f.circle(trim, x, mid, .16, rad+.073, CHARCOAL, n=16)
    f.circle(glass, x, mid, .193, rad, 0x6A7274, n=16)
    for side in (-1, 1):
        k = rad*.69
        f.face(trim, [(x-k, mid-k*side-.02, .21), (x+k, mid+k*side-.02, .21),
                      (x+k, mid+k*side+.02, .21), (x-k, mid-k*side+.02, .21)], GREY)


def rose(f, x, y, r):
    for batch, d, size, color in [(stone, .05, 1.07, CHARCOAL), (lit, .085, .99, GREY),
                                   (trim, .10, .86, CHARCOAL), (stone, .116, .82, PALE)]:
        f.circle(batch, x, y, d, r*size, color)
    for i in range(8):
        a = TAU*i/8
        u, v = x+math.cos(a)*r*.55, y+math.sin(a)*r*.55
        f.circle(trim, u, v, .151, r*.22, 0x29242B, n=10)
        f.circle(glass, u, v, .179, r*.166, 0x48545A, n=10)
    f.circle(glass, x, y, .152, r*.193, 0x6A6246, n=12)


def pier(f, x, width, top):
    # Stepped grey-brick buttress with a limestone weathering.
    f.box(trim, x, -.09, .14, width+.16, .87, .62, GRANITE)
    f.box(lit, x, .78, .11, width, top*.58, .58, GREY)
    f.box(trim, x, top*.58+.77, .13, width+.1, .14, .62, RUBBLE)
    f.box(stone, x, top*.58+.91, .10, width-.084, top*.42-.91, .37, GREY)
    f.box(trim, x, top-.07, .11, width+.07, .16, .47, CHARCOAL)


def door(f, x, width, main=False):
    y, h = .60, 5.38 if main else 4.15
    arch(f, trim, x, y, .11, width, h, width*.65, 0x271F20)
    for side in (-1, 1):
        dx = x+side*width*.241
        f.panel(trim, dx, y+.02, .132, width*.46, h*.56, OAK)
        for k in range(2):
            f.panel(trim, dx, y+.20+k*h*.22, .148, width*.35, h*.19, 0x3F2724)
        f.box(trim, x+side*.105, 1.56, .17, .037, .39, .061, 0xC6A366)
    for k in range(4 if main else 2):
        off = .195*k
        arch(f, lit if k%2 == 0 else stone, x, y, .18+off*.50, width+2*off, h+off,
             width*.65+off, GREY if k%2 == 0 else RUBBLE, rim=.183, steps=16)
    arch(f, glass, x, y+h*.59, .14, width*.70, h*.34, h*.28, 0x6B6050, steps=8)
    for k in range(-2, 3):
        f.panel(trim, x+k*width*.118, y+h*.592, .16, .046, h*(.33-.071*abs(k)), CHARCOAL)
    if main:
        for side in (-1, 1):
            for i in range(4):
                u = side*(width/2+.105+i*.197)
                f.box(lit, u, y, .35+i*.051, .15, 3.6, .15, GREY if i%2 == 0 else PALE)
                f.box(trim, u, y, .36+i*.051, .195, .58, .22, GRANITE)
            f.face(stone, [(0, 8.72, .47), (side*2.78, 5.56, .47),
                           (side*2.78, 5.94, .47), (0, 9.10, .47)][::side], PALE)
            for k in range(4):
                f.box(lit, side*(1.69+.32*k), 7.11, .31, .155, .47, .286, GREY)
        f.face(stone, [(-2.73, 5.59, .19), (2.73, 5.59, .19), (0, 8.79, .19)], GREY)
        for u, v in [(0, 7.84), (-.49, 7.34), (.49, 7.34)]:
            f.circle(trim, u, v, .22, .19, CHARCOAL, 10)
        f.box(trim, 0, 8.93, .40, .108, .72, .108, STONE)
        f.box(trim, 0, 9.37, .40, .47, .085, .113, STONE)


def shell(rect, height, color=RED):
    x0, x1, z0, z1 = rect
    world.box(stone, (x0+x1)/2, .60, (z0+z1)/2, x1-x0, height-.60, z1-z0, color)


def apse(radius):
    # Half a decagon behind the choir, turning the way frustum() winds.
    return [(radius*math.sin(t), APSE-radius*math.cos(t))
            for t in (math.radians(90-36*i) for i in range(6))]


def ring(b, low, high, color):
    # Walls or roof slopes between two rims of (x, z) points and a height each.
    (p, y), (q, h) = low, high
    for i in range(1, len(p)):
        a, c, d, e = p[i-1], p[i], q[i], q[i-1]
        pts = [(a[0], y, a[1]), (c[0], y, c[1]), (d[0], h, d[1]), (e[0], h, e[1])]
        b.add(pts if math.dist(d, e) > .01 else pts[:3], color)


def choir_end():
    outer, inner = apse(CHOIR), apse(5.6)
    wide = apse(CHOIR+.5)
    ring(trim, (wide, -1.5), (wide, .60), GRANITE)
    ring(trim, (wide, .60), (outer, .60), GRANITE)
    ring(stone, (outer, .60), (outer, 10.5), RED)
    ring(stone, (inner, 13.0), (inner, 17.55), RED)
    ring(trim, (apse(CHOIR+.16), 10.24), (apse(CHOIR+.16), 10.49), CHARCOAL)
    ring(trim, (apse(5.82), 17.24), (apse(5.82), 17.49), CHARCOAL)
    ring(trim, (apse(CHOIR+.2), 10.48), (apse(5.58), 13.04), ROOF)
    ring(trim, (apse(5.97), 17.51), ([(0, APSE)]*6, 23.04), ROOF)
    for i in range(5):
        t = math.radians(72-36*i)
        nx, nz = math.sin(t), -math.cos(t)
        for radius, y, width, h in [(CHOIR, 2.6, 2.7, 6.9), (5.6, 13.45, 1.66, 3.5)]:
            d = radius*math.cos(math.radians(18))
            window(Front(d*nx, APSE+d*nz, nx, nz), 0, y, width, h)
    for i in range(6):
        t = math.radians(90-36*i)
        f = Front(CHOIR*math.sin(t), APSE-CHOIR*math.cos(t), math.sin(t), -math.cos(t))
        pier(f, 0, .72, 10.9)
        frustum(trim, f.x+.1*f.nx, f.z+.1*f.nz, 10.9, .44, .05, 1.3, 4, COPPER)
        Front(5.6*math.sin(t), APSE-5.6*math.cos(t), math.sin(t), -math.cos(t)).box(
            stone, 0, 12.9, .05, .44, 4.4, .24, GREY)
    frustum(trim, 0, APSE, 22.9, .30, .04, 1.5, 6, COPPER)


def church_body():
    for rect in ('nave', 'tran', 'choir', 'tower'):
        x0, x1, z0, z1 = SPEC[rect]
        if rect == 'choir':
            z0 = APSE+.5
        world.box(trim, (x0+x1)/2, -1.5, (z0+z1)/2, x1-x0+1., 2.10, z1-z0+1., GRANITE)
    nx0, nx1, nz0, nz1 = SPEC['nave']
    tx0, tx1, tz0, tz1 = SPEC['tran']
    az1 = SPEC['choir'][3]
    span = nz1-nz0
    mid = (tz0+tz1)/2
    shell(SPEC['nave'], 10.5)
    shell(SPEC['tran'], 17.55)
    shell([-CHOIR, CHOIR, APSE, az1], 10.5)
    choir_end()
    # Continuous high nave, pitched transept and rear chancel.
    shell([-5.6, 5.6, APSE, nz1], 17.55)
    world.slab(stone, [(-5.6, 17.55), (5.6, 17.55), (0, 23)], APSE, nz1, RED)
    across = Front(0, mid, 1, 0)
    half = (tz1-tz0)/2
    across.slab(stone, [(-half, 17.55), (half, 17.55), (0, 23)], tx0, tx1, RED)
    for side in (-1, 1):
        def slope(f, start, end, ridge, a, b, height):
            f.slab(trim, [(a*side, height-.17), (b*side, ridge-.17),
                          (b*side, ridge), (a*side, height)][::-side], start, end, ROOF)
        slope(world, APSE, nz1+.14, 23.04, 5.97, 0, 17.51)
        slope(across, tx0-.20, tx1+.20, 23.06, half+.22, 0, 17.51)
        slope(world, nz0, nz1+.18, 13.07, 11.34, 5.58, 10.48)
        slope(world, APSE, az1, 13.04, CHOIR+.2, 5.58, 10.48)
        # Close the triangular space between each lean-to and its side wall.
        for outer, start, end in [(11., nz0, nz1), (CHOIR, APSE, az1)]:
            world.slab(stone, [(side*5.6, 10.3), (side*outer, 10.3),
                               (side*5.6, 12.80)][::side], start, end, RED)
        # Stone verge, coping, occasional narrow dormers on the aisle slope.
        for x, y, z, d, width in [(11, 10.37, (nz0+nz1)/2, span, .43),
                                  (5.60, 17.30, (nz0+nz1)/2, span, .34),
                                  (CHOIR, 10.40, (APSE+az1)/2, az1-APSE, .31)]:
            world.box(trim, x*side, y, z, width, .25, d, CHARCOAL)
        # Front wings and staircase turrets flanking the west tower.
        face = Front(0, nz1)
        door(face, side*7.81, 1.75)
        for i in range(3):
            face.box(trim, side*7.81, -.22, .69+i*.38, 3.39+i*.25, .73-i*.178, .38, STONE)
        pier(face, side*10.65, .66, 11.41)
        frustum(trim, side*10.65, nz1, 11.36, .47, .093, 1.48, 4, COPPER)
        u, z = side*4.86, nz1+.095
        frustum(trim, u, z, -.33, 1.41, 1.41, .97, 8, GRANITE, TAU/16)
        for bottom, radius, h, batch in [(.50, 1.31, 6.20, stone), (6.70, 1.23, 8.3, lit),
                                         (15., 1.20, 5.30, stone)]:
            frustum(batch, u, z, bottom, radius, radius, h, 8, GREY, TAU/16)
            frustum(trim, u, z, bottom+h-.20, radius+.09, radius+.08, .22, 8, CHARCOAL, TAU/16)
        for i in (-1, 0, 1):
            edge = Front(u, z, math.sin(i*TAU/8), math.cos(i*TAU/8))
            for bottom in (4., 11., 18.32):
                edge.panel(trim, 0, bottom, 1.226 if bottom < 6 else 1.167, .162, 1.19, 0x332B26)
        frustum(trim, u, z, 20.27, 1.36, .075, 2.44, 8, COPPER, TAU/16)
        # Aisle windows rhythmically paired with clerestory lights.
        lower, upper = Front(side*11, 0, side, 0), Front(side*5.6, 0, side, 0)
        stride = span/6
        for i in range(6):
            axis = -side*(nz0+stride*(i+.5))
            window(lower, axis, 2.73, 2.37, 6.94)
            window(upper, axis, 13.28, 2.13, 3.71)
            if i in (1, 4):
                crest = [(axis-.90, 10.54), (axis+.90, 10.54), (axis, 11.61)]
                lower.slab(trim, crest, -2.45, -.305, CHARCOAL)
                for k in range(5):
                    lower.panel(trim, axis, 10.67+k*.135, -.286, 1.12-.18*k, .069, UMBER)
            if i > 0:
                a = -side*(nz0+stride*i)
                pier(lower, a, .57, 10.38)
                upper.box(stone, a, 13.07, .071, .44, 4.23, .22, GREY)
        lower.box(trim, -side*(nz0+nz1)/2, 2.53, .061, span, .11, .19, GREY)
        # Transept end. A tall pair of lancets below a stone rose.
        tran = Front(side*15.50, mid, side, 0)
        window(tran, 0, 4.78, 5.12, 11.33, True)
        rose(tran, 0, 14.38, 1.04)
        for off in (-1, 1):
            pier(tran, off*(half-.46), .70, 17.78)
            frustum(trim, side*15.50, mid+off*(half-.46), 17.78, .47, .04, 1.85, 4, COPPER)
        # Side door with oculus next to the transept.
        flank = Front(side*CHOIR, 0, side, 0)
        door(flank, side*13.20, 1.83)
        rose(flank, side*13.20, 7.67, 1.12)
        window(flank, side*18.45, 2.87, 2.25, 6.28)
        pier(flank, side*15.75, .62, 10.46)
        for i in range(3):
            flank.box(trim, side*13.2, -.38, .62+i*.36, 3.35+i*.47, .90-i*.17, .36, STONE)
    world.box(trim, 0, 22.91, (APSE+nz1)/2, .25, .17, nz1-APSE, BRONZE)


def clock(f):
    y = 24.15
    for b, z, r, color in [(stone, .055, 1.65, CHARCOAL), (lit, .086, 1.51, GREY),
                            (trim, .111, 1.32, BRONZE), (lamps, .135, 1.155, 0xE3DEC8)]:
        f.circle(b, 0, y, z, r, color, n=36)
    for i in range(12):
        a = TAU*i/12
        co, si = math.cos(a), math.sin(a)
        f.face(trim, [(d*co-t*si, y+d*si+t*co, .156)
                      for d, t in [(.88, -.036), (1.06, -.036), (1.06, .036), (.88, .036)]], CHARCOAL)
    for a, length in [(.58, .923), (2.49, .665)]:
        co, si = math.cos(a), math.sin(a)
        f.face(trim, [(d*co-t*si, y+d*si+t*co, .184)
                      for d, t in [(-.09, -.05), (length, -.05), (length, .05), (-.09, .05)]], 0x26262A)
    f.circle(trim, 0, y, .205, .122, 0x38363C, n=12)


def tower():
    x0, x1, z0, z1 = SPEC['tower']
    x, z = (x0+x1)*.5, (z0+z1)*.5
    width = x1-x0
    shell(SPEC['tower'], 33.54)
    for y, h, extend, color in [(7.11, .22, .30, GREY), (21.63, .26, .28, CHARCOAL),
                                 (26.45, .26, .17, CHARCOAL), (32.89, .22, .24, GREY),
                                 (33.11, .26, .47, PALE), (33.37, .20, .73, CHARCOAL)]:
        world.box(trim, x, y, z, width+extend, h, width+extend, color)
    for side in (-1, 1):
        for direction in (-1, 1):
            u, v = x+side*3.29, z+direction*3.27
            for start, edge, end in [(.55, 1.33, 12.82), (12.82, 1.15, 26.57), (26.57, .95, 33.19)]:
                world.box(lit, u, start, v, edge, end-start, edge, GREY)
                world.box(trim, u, end-.15, v, edge+.13, .19, edge+.13, CHARCOAL)
    front = Front(x, z1)
    door(front, 0, 2.96, True)
    window(front, 0, 9.50, 3.63, 10.87, True)
    for i in range(4):
        front.box(trim, 0, -.39, .71+i*.38, 5.53+.29*i, .934-i*.158, .40, STONE)
    for nx, nz in ((0, 1), (1, 0), (-1, 0), (0, -1)):
        f = Front(x+nx*width/2, z+nz*width/2, nx, nz)
        if nz != -1:
            clock(f)
        if nx:
            arch(f, lit, 0, .60, .07, 3.02, 5.63, 1.63, GREY, rim=.44)
            arch(f, trim, 0, .60, .121, 3.02, 5.63, 1.63, 0x2A211D)
            arch(f, stone, 0, .60, .179, 2.42, 5.26, 1.54, CHARCOAL, rim=.23)
            # Deep recess only. The existing solid tower collision remains.
            for y in (10.3, 16.3):
                f.panel(trim, 0, y, .06, .315, 1.72, 0x41332E)
        for dx in (-1.04, 1.04):
            arch(f, lit, dx, 27.21, .09, 1.74, 5.10, 1.31, GREY, rim=.195)
            arch(f, trim, dx, 27.21, .144, 1.74, 5.10, 1.31, 0x231F1D)
            for slat in range(8):
                f.box(trim, dx, 27.55+.51*slat, .18, 1.69 if slat < 7 else 1.27, .156, .132, 0x736152)
        # Three small arches beneath peaked gables and verdigris pinnacles.
        for k in range(-1, 2):
            u = k*2.12
            h = 2.86 if k == 0 else 2.32
            f.box(lit, u, 33.54, -.665, 1.78, h, 1.15, GREY)
            arch(f, trim, u, 33.67, -.06, 1.13, h-.36, .64, 0x463A2C)
            arch(f, lit, u, 33.71, -.016, 1.21, h-.35, .63, PALE, rim=.09, steps=6)
            f.slab(copper, [(u-1.1, 33.44+h), (u+1.1, 33.44+h), (u, 34.99+h)], -1.35, .095, COPPER)
            f.box(lamps, u, 33.84, .061, .72, .11, .165, 0xD5C7AE)
            f.box(trim, u, 34.95+h, -.16, .12, .39, .18, BRONZE)
    # Copper spire. Slender raised seams maintain their silhouette obliquely.
    frustum(copper, x, z, 33.53, 3.83, 3.67, 1.43, 8, COPPER, TAU/16)
    frustum(copper, x, z, 34.95, 3.69, .162, 9.95, 8, COPPER, TAU/16)
    for i in range(8):
        a = TAU*i/8 + TAU/16
        f = Front(x, z, math.sin(a), math.cos(a))
        for side in (-1, 1):
            f.face(trim, [(-.065, 34.95, 3.76), (.065, 34.95, 3.76),
                          (.039, 44.91, .208), (-.039, 44.91, .208)][::side], 0x455B54)
    for h, w in [(44.79, .285), (45.02, .18), (45.20, .12)]:
        frustum(trim, x, z, h, w, w*.86, .25, 8, BRONZE)
    world.box(trim, x, 45.30, z, .13, 1.70, .13, BRONZE)
    world.box(trim, x, 46.31, z, 1.16, .13, .14, BRONZE)
    for dx in (-.57, .57):
        world.box(trim, x+dx, 46.21, z, .083, .33, .126, BRONZE)


def build(out):
    global world, stone, trim, lit, glass, lamps, copper
    bpy.ops.wm.read_factory_settings(use_empty=True)
    brick, wash, panes = tiles()
    world = Front()
    stone = Batch('Brickwork', .89, texture=brick)
    trim = Batch('Stone_Lead_and_Joinery', .61, .10)
    lit = Batch('Night_Glow_Brick_Wash', .84, texture=brick, emission=(wash, 1.5))
    glass = Batch('Night_Glow_Grisaille', .18, .22, panes, (panes, .41))
    lamps = Batch('Night_Glow_Dials', .46, emission=(None, .94))
    copper = Batch('Night_Glow_Verdigris', .39, .47, emission=(None, .093))
    church_body()
    tower()
    for batch in (stone, trim, lit, glass, lamps, copper):
        batch.emit()
    bpy.ops.export_scene.gltf(filepath=str(out/'myeongdong-cathedral.glb'), export_format='GLB',
        export_yup=True, export_apply=True, export_normals=True, export_attributes=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_materials='EXPORT', export_texcoords=True, export_lights=False, export_cameras=False,
        export_animations=False, export_image_format='JPEG', export_image_quality=84)


def preview(out):
    scene = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=310, location=(0, 0, -.05))
    ground = bpy.data.materials.new('Paving')
    ground.diffuse_color = (.26, .25, .25, 1)
    bpy.context.active_object.data.materials.append(ground)
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.active_object
    camera.data.lens = 43
    camera.location = (36, -100, 4)
    camera.rotation_euler = (Vector((0, -14, 21))-camera.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.light_add(type='SUN')
    sun = bpy.context.active_object
    sun.rotation_euler = Vector((-.72, .52, -.80)).to_track_quat('-Z', 'Y').to_euler()
    sun.data.angle = .08
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.use_nodes = True
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 10
    scene.cycles.max_bounces = 1
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 600
    scene.render.resolution_y = 690
    scene.render.resolution_percentage = 100
    # Render night first, then disable emission just like syncGlb() at noon.
    for night in (True, False):
        scene.world.node_tree.nodes['Background'].inputs[0].default_value = (
            (.035, .048, .10, 1) if night else (.58, .75, .99, 1))
        sun.data.energy = .18 if night else 3.35
        if not night:
            for obj in scene.objects:
                if obj.type == 'MESH' and obj.name.startswith('Night_Glow'):
                    obj.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        scene.render.filepath = str(out/('cathedral-night.png' if night else 'cathedral-day.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    target = Path(args[0]).resolve() if args else ROOT/'public/models/heroes'
    target.mkdir(exist_ok=True, parents=True)
    build(target)
    if args[1:] == ['preview']:
        preview(target)
