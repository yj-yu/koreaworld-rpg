"""Sokcho Eye Ferris wheel, and the small mesh kit shared by the other Sokcho and Goseong sites.

python3 scripts/blender/gen_hero_sokcho_eye_wheel.py
Metres, +Y up, +Z front. Evidence and estimates: contributions/assets/sokcho-eye-wheel.json
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

sys.dont_write_bytecode = True
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]


def linear(color):
    if not isinstance(color, str):
        return tuple(color)
    channels = [int(color[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in channels)


# Strokes in a unit cell, y down. Enough letters for plain place names.
JAMO = {
    'ㄱ': ['0010', '1011'], 'ㄴ': ['0001', '0111'], 'ㄷ': ['1000', '0001', '0111'],
    'ㄹ': ['0010', '1015', '1505', '0501', '0111'], 'ㅁ': ['0010', '1011', '1101', '0100'],
    'ㅂ': ['0001', '1011', '0111', '0515'], 'ㅅ': ['5001', '5011'],
    'ㅇ': ['2080', '8012', '1218', '1881', '8121', '2108', '0802', '0220'],
    'ㅈ': ['0010', '5001', '5011'], 'ㅊ': ['3070', '0212', '5201', '5211'],
    'ㅌ': ['1000', '0001', '0111', '0515'], 'ㅍ': ['0010', '0111', '3031', '7071'],
    'ㅎ': ['3070', '0212', '2484', '8418', '1881', '8121', '2108', '0824'],
}
LEADS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
TAILS = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'
# Vowel strokes in syllable space, with the box left for the lead consonant.
TALL, FLAT = (.05, .05, .55, .92), (.12, .05, .88, .50)
VOWELS = {
    0: (TALL, [(.75, 0, .75, 1), (.75, .45, 1, .45)]),
    1: (TALL, [(.70, 0, .70, 1), (.95, 0, .95, 1), (.70, .45, .95, .45)]),
    4: (TALL, [(.80, 0, .80, 1), (.60, .45, .80, .45)]),
    5: (TALL, [(.74, 0, .74, 1), (.96, 0, .96, 1), (.58, .45, .74, .45)]),
    6: (TALL, [(.80, 0, .80, 1), (.60, .3, .80, .3), (.60, .6, .80, .6)]),
    8: (FLAT, [(0, .9, 1, .9), (.5, .62, .5, .9)]),
    12: (FLAT, [(0, .9, 1, .9), (.33, .62, .33, .9), (.67, .62, .67, .9)]),
    13: (FLAT, [(0, .66, 1, .66), (.5, .66, .5, 1)]),
    18: (FLAT, [(0, .85, 1, .85)]),
    20: (TALL, [(.80, 0, .80, 1)]),
}


def strokes(text):
    """Yield (x0, y0, x1, y1) with y up, one unit of advance per syllable."""
    def unit(c):
        return 1. if c == '1' else int(c)/10
    for n, char in enumerate(text):
        code = ord(char)-0xAC00
        if code < 0:
            continue
        lead, vowel, tail = code//588, code//28 % 21, code % 28
        body = .60 if tail else 1
        (x0, y0, x1, y1), lines = VOWELS[vowel]
        out = [(a, b*body, c, d*body) for a, b, c, d in lines]

        def place(jamo, bx):
            for s in JAMO[jamo]:
                a, b, c, d = map(unit, s)
                out.append((bx[0]+a*(bx[2]-bx[0]), bx[1]+b*(bx[3]-bx[1]),
                            bx[0]+c*(bx[2]-bx[0]), bx[1]+d*(bx[3]-bx[1])))
        place(LEADS[lead], (x0, y0*body, x1, y1*body))
        if tail:
            place(TAILS[tail], (.15, .68, .88, 1))
        for a, b, c, d in out:
            yield n+a*.84, 1-b, n+c*.84, 1-d


class Kit:
    def __init__(self, seed=1):
        self.parts = {'matte': ([], [], [], []), 'glow': ([], [], [], [])}
        self.rng = Random(seed)
        self.frame = None  # (x, y, z, yaw) placement of the next pieces

    def at(self, x=0, y=0, z=0, yaw=0):
        self.frame = (x, y, z, yaw)
        return self

    def world(self, p):
        if not self.frame:
            return tuple(p)
        x, y, z, a = self.frame
        return (x+p[0]*cos(a)+p[2]*sin(a), y+p[1], z-p[0]*sin(a)+p[2]*cos(a))

    def mesh(self, color, points, faces, vary=0, smooth=False, mat='matte', shade=None):
        """shade: one multiplier per point, baked into the vertex colour."""
        verts, polys, rgb, soft = self.parts[mat]
        n, m = len(verts), 1+self.rng.uniform(-vary, vary)
        base = linear(color)
        verts.extend(self.world(p) for p in points)
        polys.extend(tuple(n+i for i in f) for f in faces)
        soft.extend([smooth]*len(faces))
        for i in range(len(points)):
            s = m*(shade[i] if shade else 1)
            rgb.append(tuple(min(1, c*s) for c in base))

    def quad(self, color, *points, **kw):
        self.mesh(color, points, [tuple(range(len(points)))], **kw)

    def box(self, color, x, y, z, w, h, d, yaw=0, skip='', **kw):
        """Centre x, z and base y. skip omits hidden faces by letter: b t f k l r."""
        c, s = cos(yaw), sin(yaw)
        pts = [(x+u*c+v*s, y+q, z-u*s+v*c) for q in (0, h) for u, v in
               ((-w/2, d/2), (w/2, d/2), (w/2, -d/2), (-w/2, -d/2))]
        faces = dict(b=(3, 2, 1, 0), t=(4, 5, 6, 7), f=(0, 1, 5, 4), r=(1, 2, 6, 5),
                     k=(2, 3, 7, 6), l=(3, 0, 4, 7))
        self.mesh(color, pts, [f for k, f in faces.items() if k not in skip], **kw)

    def beam(self, color, p, q, w, h=None, caps=False, up=(0, 1, 0), **kw):
        """Rectangular bar from p to q."""
        h = h or w
        p, q = Vector(p), Vector(q)
        axis = (q-p).normalized()
        up = Vector(up)
        if abs(axis.dot(up)) > .98:
            up = Vector((0, 0, 1)) if abs(axis.z) < .9 else Vector((1, 0, 0))
        side = axis.cross(up).normalized()
        top = side.cross(axis)
        pts = [e+side*a*w/2+top*b*h/2 for e in (p, q) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if caps:
            faces += [(3, 2, 1, 0), (4, 5, 6, 7)]
        self.mesh(color, pts, faces, **kw)

    def tube(self, color, path, r, n=6, caps=False, smooth=True, **kw):
        path = [Vector(p) for p in path]
        pts = []
        for i, p in enumerate(path):
            axis = (path[min(i+1, len(path)-1)]-path[max(i-1, 0)]).normalized()
            ref = Vector((0, 1, 0)) if abs(axis.y) < .95 else Vector((0, 0, 1))
            side = axis.cross(ref).normalized()
            top = side.cross(axis)
            rad = r[i] if isinstance(r, (list, tuple)) else r
            pts += [p+rad*(side*cos(tau*j/n)+top*sin(tau*j/n)) for j in range(n)]
        faces = [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j)
                 for k in range(len(path)-1) for j in range(n)]
        if caps:
            faces += [tuple(reversed(range(n))), tuple(range((len(path)-1)*n, len(path)*n))]
        self.mesh(color, pts, faces, smooth=smooth, **kw)

    def lathe(self, color, x, z, profile, n=10, phase=0, smooth=True, arc=tau, top=True, **kw):
        """profile is (radius, height) from the bottom up."""
        full = arc >= tau-1e-6
        m = n if full else n+1
        pts = [(x+r*sin(phase+arc*j/n), y, z+r*cos(phase+arc*j/n)) for r, y in profile for j in range(m)]
        faces = [(k*m+j, k*m+(j+1) % m, (k+1)*m+(j+1) % m, (k+1)*m+j)
                 for k in range(len(profile)-1) for j in range(n)]
        self.mesh(color, pts, faces, smooth=smooth, **kw)
        if top and full and profile[-1][0] > .001:
            kw.pop('shade', None)
            self.mesh(color, pts[-m:], [tuple(range(m))], **kw)

    def prism(self, color, plan, y0, y1, top=True, bottom=False, side=None, **kw):
        """plan is [(x, z)] in either order; the walls always face out."""
        area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(plan, plan[1:]+plan[:1]))
        if area > 0:
            plan = plan[::-1]
        n = len(plan)
        pts = [(x, y, z) for y in (y0, y1) for x, z in plan]
        self.mesh(side or color, pts, [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], **kw)
        if top:
            self.mesh(color, pts[n:], [tuple(range(n))], **kw)
        if bottom:
            self.mesh(color, pts[:n], [tuple(reversed(range(n)))], **kw)

    def text(self, color, text, x, y, z, size, mat='matte', weight=.11, gap=1.12, yaw=0):
        """Block strokes centred on x, facing +Z before yaw."""
        c, s = cos(yaw), sin(yaw)
        start = -(len(text)*gap-(gap-.84))/2
        for i, (a, b, u, v) in enumerate(strokes(text)):
            n = int(min(a, u)+.0001)
            a, u = [(start+n*gap+(t-n))*size for t in (a, u)]
            b, v = b*size, v*size
            d = hypot(u-a, v-b) or 1
            e = weight*size/2
            dx, dy = (u-a)/d*e, (v-b)/d*e
            lift = (i % 6)*.0015
            pts = [(a-dx+dy, b-dy-dx), (u+dx+dy, v+dy-dx), (u+dx-dy, v+dy+dx), (a-dx-dy, b-dy+dx)]
            self.quad(color, *[(x+p*c+lift*s, y+q, z-p*s+lift*c) for p, q in pts], mat=mat)

    def window(self, x, y, z, w, h, yaw=0, frame='e8eaea', glass='34505f', lit=None, bars=(1, 0), depth=.06):
        """Recessed pane in a raised frame. yaw turns +Z to the wall normal."""
        c, s = cos(yaw), sin(yaw)

        def at(u, q, d):
            return (x+u*c+d*s, y+q, z-u*s+d*c)
        face = [at(-w/2, 0, .015), at(w/2, 0, .015), at(w/2, h, .015), at(-w/2, h, .015)]
        if lit:
            self.quad(lit, *face, mat='glow')
        else:
            self.mesh(glass, face, [(0, 1, 2, 3)], vary=.15, shade=[.75, .75, 1.35, 1.35])
        t = .07
        for u, q, ww, hh in ((-w/2, 0, t, h), (w/2, 0, t, h), (0, -t/2, w+t, t), (0, h-t/2, w+t, t)):
            self.box(frame, *at(u, q, 0), ww, hh, 2*depth, yaw, skip='k')
        for i in range(bars[0]):
            self.box(frame, *at(-w/2+w*(i+1)/(bars[0]+1), 0, 0), .05, h, 1.5*depth, yaw, skip='kbt')
        for i in range(bars[1]):
            self.box(frame, *at(0, h*(i+1)/(bars[1]+1), 0), w, .05, 1.5*depth, yaw, skip='klr')

    def rail(self, color, path, h=1.05, post=1.6, r=.028, bars=2, infill=None):
        """Handrail along a polyline of (x, y, z) floor points."""
        for p, q in zip(path, path[1:]):
            a, b = Vector(p), Vector(q)
            n = max(1, round((b-a).length/post))
            for j in range(bars+1):
                up = Vector((0, h*(1-j/(bars+1)), 0))
                self.beam(color, a+up, b+up, r*(2.4 if j == 0 else 1.2))
            for i in range(n+1):
                e = a.lerp(b, i/n)
                self.beam(color, e, e+Vector((0, h, 0)), r*2)
            if infill:
                m = n*infill
                for i in range(m):
                    if i % infill:
                        e = a.lerp(b, i/m)
                        self.beam(color, e+Vector((0, .1, 0)), e+Vector((0, h, 0)), r*.8)

    def absorb(self, group):
        """Take pieces made by the shared pavilion helpers (Blender axes)."""
        points, faces, colors, soft = group
        for face, color, smooth in zip(faces, colors, soft):
            self.parts['matte'][0].extend(self.world((points[i][0], points[i][2], -points[i][1])) for i in face)
            n = len(self.parts['matte'][0])-len(face)
            self.parts['matte'][1].append(tuple(range(n, n+len(face))))
            self.parts['matte'][2].extend([tuple(min(1, max(0, c)) for c in color[:3])]*len(face))
            self.parts['matte'][3].append(smooth)

    def darken(self, test):
        """Bake shade. test(x, y, z) returns a multiplier."""
        verts, _, rgb, _ = self.parts['matte']
        for i, p in enumerate(verts):
            m = test(*p)
            if m != 1:
                rgb[i] = tuple(c*m for c in rgb[i])

    def export(self, asset, rough=.82, metal=0, emission=(1, 1, 1)):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        data = bpy.data.meshes.new(asset)
        verts, polys, rgb, soft, slots = [], [], [], [], []
        for slot, name in enumerate(('matte', 'glow')):
            v, f, c, s = self.parts[name]
            if not f:
                continue
            n = len(verts)
            verts += [(p[0], -p[2], p[1]) for p in v]
            polys += [tuple(n+i for i in face) for face in f]
            rgb += c
            soft += s
            slots += [slot]*len(f)
        data.from_pydata(verts, [], polys)
        for name in ('matte', 'glow'):
            mat = bpy.data.materials.new(f'{asset}-{name}')
            mat.use_nodes = True
            mat.use_backface_culling = False
            shader = mat.node_tree.nodes['Principled BSDF']
            node = mat.node_tree.nodes.new('ShaderNodeVertexColor')
            node.layer_name = 'Color'
            mat.node_tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])
            shader.inputs['Roughness'].default_value = rough if name == 'matte' else .4
            shader.inputs['Metallic'].default_value = metal if name == 'matte' else 0
            if name == 'glow':
                shader.inputs['Emission Color'].default_value = (*emission, 1)
                shader.inputs['Emission Strength'].default_value = 1
            data.materials.append(mat)
        layer = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for value, c in zip(layer.data, rgb):
            value.color = (*c, 1)
        for poly, smooth, slot in zip(data.polygons, soft, slots):
            poly.use_smooth = smooth
            poly.material_index = slot
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(asset, data))
        out = ROOT / 'public/models/heroes' / f'{asset}.glb'
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_vertex_color='ACTIVE')
        data.calc_loop_triangles()
        print(asset, len(data.loop_triangles), 'triangles')


WHITE, GREY, STEEL, DARK = 'eef1f2', 'b9c2c7', '8c979d', '39444b'
HUB, RIM, HALF = 36.2, 27.8, 1.55


def ring(k, color, r, z, radius, n=72, sides=4):
    pts, faces = [], []
    for i in range(n):
        a = tau*i/n
        for j in range(sides):
            b = tau*(j+.5)/sides
            q = r+radius*cos(b)
            pts.append((q*sin(a), HUB+q*cos(a), z+radius*sin(b)))
    for i in range(n):
        for j in range(sides):
            a, b = i*sides+j, i*sides+(j+1) % sides
            c, d = ((i+1) % n)*sides+(j+1) % sides, ((i+1) % n)*sides+j
            faces.append((a, b, c, d))
    k.mesh(color, pts, faces, smooth=True)


def polar(r, a, z):
    return (r*sin(a), HUB+r*cos(a), z)


def wheel(k):
    # Two chord rings on each face, tied into a box truss.
    for z in (-HALF, HALF):
        ring(k, WHITE, RIM, z, .17)
        ring(k, WHITE, RIM-1.75, z*.86, .12, sides=3)
    for i in range(72):
        a, b = tau*i/72, tau*(i+1)/72
        for s in (-1, 1):
            p, q = (RIM, RIM-1.75) if i % 2 else (RIM-1.75, RIM)
            k.beam(GREY, polar(p, a, s*HALF*(1 if p == RIM else .86)),
                   polar(q, b, s*HALF*(1 if q == RIM else .86)), .10)
        if i % 2 == 0:
            k.beam(WHITE, polar(RIM, a, -HALF), polar(RIM, a, HALF), .14)
            k.beam(GREY, polar(RIM-1.75, a, -HALF*.86), polar(RIM-1.75, a, HALF*.86), .09)
            k.beam(GREY, polar(RIM, a, -HALF), polar(RIM, a+tau/36, HALF), .07)
    # Tension spokes: crossed pairs from both hub flanges to the inner ring.
    for i in range(36):
        a = tau*i/36
        for s in (-1, 1):
            lean = .10*(1 if (i+s) % 2 else -1)
            k.tube(STEEL, [polar(1.45, a+lean*4, s*2.05), polar(RIM-1.8, a, s*HALF*.86)], .035, 3)
    # Light strips on every third spoke and round both rims.
    for i in range(0, 36, 3):
        a = tau*i/36
        for s in (-1, 1):
            for t, color in ((4, '8fd8ff'), (12, 'bfe9ff'), (20, 'f7fbff')):
                k.quad(color, *[polar(r, a+e/r, s*(2.12-r*.022)) for r, e in
                                ((t, -.06), (t+5.6, -.06), (t+5.6, .06), (t, .06))], mat='glow')
    for i in range(72):
        a, b = tau*(i+.12)/72, tau*(i+.88)/72
        for s in (-1, 1):
            z = s*(HALF+.19)
            k.quad(('9adfff', 'd8f3ff', 'ffffff')[i % 3], polar(RIM-.11, a, z), polar(RIM-.11, b, z),
                   polar(RIM+.11, b, z), polar(RIM+.11, a, z), mat='glow')
    # Hub drum, flanges and bearing housings.
    for z0, z1, r, color in ((-2.5, 2.5, .95, GREY), (-2.2, -1.95, 1.7, WHITE), (1.95, 2.2, 1.7, WHITE),
                             (-4.4, -3.1, 1.15, STEEL), (3.1, 4.4, 1.15, STEEL), (-4.6, 4.6, .55, DARK)):
        k.tube(color, [(0, HUB, z0), (0, HUB, z1)], r, 18, caps=True, smooth=False)


def gondola(k, i):
    a = tau*(i+.5)/36
    x, y, _ = polar(RIM+.95, a, 0)
    k.at(x, y-1.75, 0)
    # The axle stays through the rim while the cabin hangs level beneath it.
    k.beam(STEEL, (0, 1.75, -HALF-.1), (0, 1.75, HALF+.1), .16)
    for s in (-1, 1):
        k.beam(STEEL, (0, 1.75, s*1.05), (-x+RIM*sin(a), HUB+RIM*cos(a)-(y-1.75), s*HALF), .12)
        k.beam(WHITE, (0, 1.75, s*.92), (0, .95, s*.92), .10)
    w, d = .80, .88
    # Rounded cabin: solid tub, tinted band, white lid. Corners are cut.
    def loop(q, h):
        c = .28*q
        return [(-w*q+c, h, d*q), (w*q-c, h, d*q), (w*q, h, d*q-c), (w*q, h, -d*q+c),
                (w*q-c, h, -d*q), (-w*q+c, h, -d*q), (-w*q, h, -d*q+c), (-w*q, h, d*q-c)]
    tub = ('2b78b8', 'f2f4f4', 'e3ebef')[i % 3]
    levels = [(.70, -1.08, tub, .7), (.98, -.82, tub, .9), (1.0, -.25, tub, 1),
              (1.0, .62, '2d4654', 1.3), (.96, .80, WHITE, 1), (.66, 1.0, WHITE, 1.05)]
    for (q, h, _, m), (r, g, color, t) in zip(levels, levels[1:]):
        pts = loop(q, h)+loop(r, g)
        glass = color == '2d4654'
        k.mesh(color, pts, [(j, (j+1) % 8, 8+(j+1) % 8, 8+j) for j in range(8)],
               shade=[.65 if glass else m]*8+[1.5 if glass else t]*8)
    k.mesh(WHITE, loop(.66, 1.0), [tuple(range(8))])
    k.mesh(DARK, loop(.70, -1.08), [tuple(reversed(range(8)))])
    for p, q in zip(loop(1.012, -.27), loop(1.012, .64)):  # Slim corner posts
        out = Vector((p[0], 0, p[2])).normalized()
        side = Vector((out.z, 0, -out.x))*.045
        k.quad(WHITE, Vector(p)-side+out*.01, Vector(p)+side+out*.01, Vector(q)+side+out*.01, Vector(q)-side+out*.01)
    for s in (-1, 1):  # Door split and grab bar
        k.box(WHITE, 0, -.8, s*d*1.005, .05, 1.42, .03, skip='btlr'+('k' if s > 0 else 'f'))
        k.box(STEEL, 0, -.2, s*d*1.03, 1.0, .05, .05, skip='blr'+('k' if s > 0 else 'f'))
    for s in (-1, 1):  # Cabin light seen through the upper glass
        k.quad('fff0c8', (-.55, .42, s*(d+.012)), (.55, .42, s*(d+.012)), (.55, .56, s*(d+.012)),
               (-.55, .56, s*(d+.012)), mat='glow')
    k.at()


def legs(k):
    # Each side: a splayed A frame of tapered tubes with a rear raking strut.
    for s in (-1, 1):
        head = (0, HUB, s*3.8)
        feet = [(-12.6, 5.3, s*8.2), (12.6, 5.3, s*8.2)]
        for f in feet:
            sx = 1 if f[0] > 0 else -1
            mid = tuple((a+b)/2 for a, b in zip(head, f))
            k.tube(WHITE, [f, mid, (sx*.5, HUB, s*3.8)], [.62, .60, .46], 12)
            k.tube(GREY, [(f[0], 4.4, f[2]), (f[0], 5.55, f[2])], .95, 12, caps=True)
            # Inner companion tube with ladder ties, seen clearly in side views.
            g = (f[0]*.62, 5.3, s*6.1)
            k.tube(WHITE, [g, (sx*.35, HUB-2.2, s*3.4)], .30, 8)
            for t in (.12, .30, .48, .66, .82):
                p = [a+(b-a)*t for a, b in zip(f, head)]
                q = [a+(b-a)*t for a, b in zip(g, (sx*.35, HUB-2.2, s*3.4))]
                k.tube(GREY, [p, q], .13, 5)
        for t in (.34, .62):
            p = [a+(b-a)*t for a, b in zip(feet[0], head)]
            k.tube(WHITE, [p, (-p[0], p[1], p[2])], .26, 8)
        # Maintenance ladder and cage up the east leg.
        for off in (-.24, .24):
            k.beam(STEEL, (12.5+off, 5.6, s*8.9), (.9+off, HUB-.4, s*4.6), .05)
        for i in range(36):
            t = (i+.5)/36
            x, y, z = 12.5-11.6*t, 5.6+(HUB-6)*t, s*(8.9-4.3*t)
            k.beam(STEEL, (x-.24, y, z), (x+.24, y, z), .035)
        k.box(GREY, 0, HUB-1.45, s*5.0, 3.0, .12, 1.3)
        k.rail(WHITE, [(-1.5, HUB-1.33, s*4.5), (-1.5, HUB-1.33, s*5.6), (1.5, HUB-1.33, s*5.6),
                       (1.5, HUB-1.33, s*4.5)], post=1.1)
        k.box('9adfff', 0, HUB-.8, s*4.68, .9, 1.6, .06, mat='glow')


def station(k):
    # Two-storey boarding hall. The wheel turns through the slot in its deck.
    k.box('8d8f8c', 0, -4, 0, 35, 4.35, 21, vary=.04)
    k.box('c3c3bc', 0, .35, 0, 34.2, .10, 20.2)
    for x in range(-16, 17, 2):  # paving joints
        k.box('a3a49e', x, .45, 9.2, .05, .006, 1.7, skip='b')
    hall = 3.45
    k.box('e6e9e9', 0, .45, 0, 29, hall, 15.4)
    k.box('f4f6f6', 0, .45+hall, 0, 31.4, .55, 18.2)
    k.box('39444b', 0, .30+hall, 0, 30.6, .16, 17.4)
    deck = 4.45
    k.box('9a8f80', 0, deck, 0, 30.8, .06, 17.6)
    # Timber boards on both sides of the wheel pit.
    for i in range(18):
        for s in (-1, 1):
            k.box('8f7f6b', 0, deck+.06, s*(3.0+i*.32), 27.5, .035, .30, skip='bklr', vary=.14)
    k.box('2a3034', 0, deck+.065, 0, 26, .02, 4.6)
    for s in (-1, 1):
        k.rail(WHITE, [(-13, deck+.08, s*2.55), (-4.2, deck+.08, s*2.55)], infill=2)
        k.rail(WHITE, [(4.2, deck+.08, s*2.55), (13, deck+.08, s*2.55)], infill=2)
        # Boarding canopy over the loading platform.
        k.box('f7f8f8', 0, deck+3.05, s*4.5, 9.6, .22, 3.4)
        k.box('2b78b8', 0, deck+3.0, s*6.22, 9.7, .34, .08)
        for x in (-4.4, 4.4):
            k.box(WHITE, x, deck, s*5.8, .18, 3.05, .18)
            k.box(WHITE, x, deck, s*3.2, .18, 3.05, .18)
        k.box('ffe9b8', 0, deck+3.0, s*4.5, 8.2, .04, .25, mat='glow')
        for x in (-2.6, -1.3, 1.3, 2.6):  # queue barriers
            k.rail(STEEL, [(x, deck+.08, s*3.6), (x, deck+.08, s*5.6)], h=1, post=1, bars=1)
    edge = [(-15.2, 8.6), (15.2, 8.6), (15.2, -8.6), (-15.2, -8.6), (-15.2, 8.6)]
    k.rail(WHITE, [(-15.2, deck+.05, 8.6), (9.3, deck+.05, 8.6)], infill=2)
    k.rail(WHITE, [(13.2, deck+.05, 8.6), (15.2, deck+.05, 8.6)], infill=3)
    for p, q in zip(edge[1:], edge[2:]):
        k.rail(WHITE, [(p[0], deck+.05, p[1]), (q[0], deck+.05, q[1])], infill=2)
    # Ticket hall front: glazed bays, doors, counter windows and a plain name sign.
    for s, yaw in ((1, 0), (-1, pi)):
        for i in range(9):
            x = (-12.6+i*3.15)
            door = s == 1 and i in (3, 5)
            ticket = s == 1 and i in (0, 1)
            if ticket:
                k.box('2b78b8', x, .45, s*7.72, 2.8, 1.0, .10)
                k.window(x, 1.5, s*7.72, 2.5, 1.35, yaw, lit='ffdca0', bars=(1, 0))
                k.box('d9dcdc', x, 1.42, s*7.98, 2.6, .07, .50)
            else:
                k.window(x, .55 if door else .9, s*7.72, 2.7, 2.65 if door else 2.3, yaw,
                         lit='ffdca0' if i % 2 else None, bars=(1 if door else 2, 1))
            if door:
                for u in (-.14, .14):
                    k.box(STEEL, x+u, 1.2, s*7.90, .04, 1.0, .06)
        for i in range(10):
            k.box('ccd3d6', -14.17+i*3.15, .45, s*7.80, .34, hall, .22, skip='kbt')
    for s in (-1, 1):
        for i in range(4):
            k.window(s*14.51, .9, -5.4+i*3.6, 2.8, 2.3, s*pi/2, lit='ffdca0' if i == 1 else None, bars=(2, 1))
    k.box('1e5f96', -1.5, 3.97, 9.12, 9.6, .46, .06)
    k.text('ffffff', '속초아이', -4.0, 4.02, 9.16, .36, mat='glow')
    k.text('ffffff', '매표소', 1.6, 4.02, 9.16, .36, mat='glow')
    # Open stair from the promenade up to the deck, on the front right.
    n = 24
    for i in range(n):
        h = .45+(i+1)*(deck-.45)/n
        k.box('b7b9b4', 11.25, h-.17, 8.75+(n-1-i)*.29, 3.6, .17, .31, skip='k', vary=.05)
    top, bottom = (deck+.05, 8.6), (.45, 8.75+n*.29)
    for x in (9.4, 13.1):
        k.beam(WHITE, (x, top[0]-.35, top[1]), (x, bottom[0]-.2, bottom[1]), .14, .45)
        k.rail(WHITE, [(x, top[0], top[1]), (x, bottom[0], bottom[1])], post=1.5, bars=2)
    # Landing slab under the stair foot joins the plaza.
    k.box('8d8f8c', 11.25, -4, 13.5, 5.2, 4.40, 6.4, skip='b')
    # Seaside fittings: benches, bollard lights and planters by the entrance.
    for x in (-15.6, -10.2, -5.0, 0.4, 5.6):
        k.box('9b6f45', x, .85, 9.75, 1.7, .07, .45, vary=.1)
        for u in (-.65, .65):
            k.box(DARK, x+u, .45, 9.75, .08, .40, .4)
        k.box(DARK, x+1.7, .45, 9.9, .14, .75, .14)
        k.box('fff0c8', x+1.7, 1.2, 9.9, .15, .14, .15, mat='glow')


if __name__ == '__main__':
    k = Kit(65)
    wheel(k)
    for i in range(36):
        gondola(k, i)
    legs(k)
    station(k)
    # Shade below the deck canopy and at the foot of the walls.
    k.darken(lambda x, y, z: .62 if 3.4 < y < 3.92 and abs(z) < 9 else .8 if y < .5 else 1)
    k.export('sokcho-eye-wheel', rough=.5)
