"""Sokcho Eye Ferris wheel with its finned terminal and the beach stage roof, and the small mesh kit shared by the other Sokcho and Goseong sites.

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
HUB, RIM, HALF = 36.0, 26.6, 1.25
TURN = .588  # the wheel plane runs ENE, read from the satellite picture


def polar(r, a, z):
    return (r*sin(a), HUB+r*cos(a), z)


def ring(k, color, r, z, radius, n=48, sides=3):
    pts = [polar(r+radius*cos(tau*(j+.5)/sides), tau*i/n, z+radius*sin(tau*(j+.5)/sides))
           for i in range(n) for j in range(sides)]
    faces = [(i*sides+j, i*sides+(j+1) % sides, ((i+1) % n)*sides+(j+1) % sides, ((i+1) % n)*sides+j)
             for i in range(n) for j in range(sides)]
    k.mesh(color, pts, faces, smooth=True)


def bar(k, color, p, q, w):
    """Three sided bar for the many thin members."""
    k.tube(color, [p, q], w*.62, 3, smooth=False)


def wheel(k):
    # Two outer chords and one inner chord, laced into a triangular open truss.
    for z in (-HALF, HALF):
        ring(k, WHITE, RIM, z, .20)
    ring(k, WHITE, RIM-2.2, 0, .20)
    for i in range(48):
        a, b = tau*i/48, tau*(i+1)/48
        for s in (-1, 1):
            p, q = (RIM, RIM-2.2) if i % 2 else (RIM-2.2, RIM)
            bar(k, WHITE, polar(p, a, s*HALF*(p == RIM)), polar(q, b, s*HALF*(q == RIM)), .13)
        if i % 2:
            bar(k, WHITE, polar(RIM, a, -HALF), polar(RIM, a, HALF), .14)
    # Tension spokes from both hub flanges to the inner chord.
    for i in range(32):
        a = tau*i/32
        s = 1 if i % 2 else -1
        for lean in (-.05, .05):
            bar(k, 'c9d0d3', polar(1.3, a+lean*4, s*1.9), polar(RIM-2.3, a+lean*.6, 0), .07)
    for i in range(16):  # light strips on the spokes and round the rim
        a = tau*i/16
        for s in (-1, 1):
            k.quad(('8fd8ff', 'ffffff')[i % 2], *[polar(r, a+e/r, s*(1.7-r*.05)) for r, e in
                   ((6, -.07), (23, -.07), (23, .07), (6, .07))], mat='glow')
    for i in range(48):
        a, b = tau*(i+.12)/48, tau*(i+.88)/48
        for s in (-1, 1):
            z = s*(HALF+.24)
            k.quad(('9adfff', 'd8f3ff', 'ffffff')[i % 3], polar(RIM-.12, a, z), polar(RIM-.12, b, z),
                   polar(RIM+.12, b, z), polar(RIM+.12, a, z), mat='glow')
    for z0, z1, r, color in ((-2.2, 2.2, .9, WHITE), (-2.05, -1.8, 1.6, WHITE), (1.8, 2.05, 1.6, WHITE),
                             (-4.1, -2.9, 1.1, GREY), (2.9, 4.1, 1.1, GREY)):
        k.tube(color, [(0, HUB, z0), (0, HUB, z1)], r, 12, caps=True, smooth=False)


def gondola(k, i):
    """Round cabin hung outside the rim: coloured shell, dark glass all round."""
    a = tau*(i+.5)/36
    x, y, _ = polar(RIM+1.75, a, 0)
    k.at(x, y, 0)
    shell = 'b5273a' if i % 2 else '1d3f86'
    bar(k, GREY, (0, 0, -1.15), (polar(RIM, a, 0)[0]-x, polar(RIM, a, 0)[1]-y, -HALF), .2)
    bar(k, GREY, (0, 0, 1.15), (polar(RIM, a, 0)[0]-x, polar(RIM, a, 0)[1]-y, HALF), .2)
    levels = [(.42, -1.12, shell, .7), (.98, -.62, shell, 1), (1.12, -.12, '1e2a33', .8), (.98, .55, '1e2a33', 1.9),
              (.45, 1.05, shell, 1.15)]
    n = 8
    for (r, h, c, m), (g, t, _, _) in zip(levels, levels[1:]):
        pts = [(q*sin(tau*(j+.5)/n), v, q*cos(tau*(j+.5)/n)) for q, v in ((r, h), (g, t)) for j in range(n)]
        k.mesh(c, pts, [(j, (j+1) % n, n+(j+1) % n, n+j) for j in range(n)], smooth=True,
               shade=[m]*n+[m*1.25]*n)
    k.mesh(shell, [(.45*sin(tau*(j+.5)/n), 1.05, .45*cos(tau*(j+.5)/n)) for j in range(n)], [tuple(range(n))])
    if i % 2:
        k.quad('bfe6ff', *[(u, v, 1.13-abs(v)*.12) for u, v in ((-.3, .05), (.3, .05), (.3, .2), (-.3, .2))], mat='glow')
    k.at()


def legs(k):
    """Two laced trestles, each of two raking tubes that meet at the axle."""
    for s in (-1, 1):
        head = Vector((0, HUB-.6, s*3.5))
        for sx in (-1, 1):
            outer, inner = Vector((sx*10.5, .3, s*8.6)), Vector((sx*5.0, .3, s*6.4))
            k.tube(WHITE, [outer, outer.lerp(head, .5), head], [.55, .5, .42], 8)
            k.tube(WHITE, [inner, head], .34, 6)
            for i in range(7):
                t, u = .06+i*.125, .06+(i+1)*.125
                bar(k, WHITE, outer.lerp(head, t), inner.lerp(head, u), .2)
                bar(k, WHITE, inner.lerp(head, t), outer.lerp(head, t), .2)
            k.lathe('a9aeb0', outer.x, outer.z, [(1.1, -1), (1.1, .55), (.8, .55), (.8, .8)], 8, smooth=False)
        for t in (.22, .48):
            p = Vector((5.0, .3, s*6.4)).lerp(head, t)
            bar(k, WHITE, p, (-p.x, p.y, p.z), .3)
        k.box(GREY, 0, HUB-1.7, s*4.6, 2.6, .12, 1.2)
        k.rail(WHITE, [(-1.3, HUB-1.58, s*5.15), (1.3, HUB-1.58, s*5.15)], post=1.3, bars=1)


def boarding(k):
    """Raised loading deck under the lowest cabins, with its shelter and queue rails."""
    k.box('b9b7ae', 0, -4, 0, 25, 4.35, 19, skip='b')
    k.box('8d8577', 0, .35, 0, 11, 1.3, 7.4, skip='b')
    for i in range(9):
        k.quad('9c9180', *[(x, 1.67, -3.6+i*.8+z) for x, z in ((-5.4, 0), (-5.4, .72), (5.4, .72), (5.4, 0))], vary=.12)
    for s in (-1, 1):
        k.rail(WHITE, [(-5.4, 1.66, s*3.6), (5.4, 1.66, s*3.6)], post=1.8)
    for i in range(6):
        k.box('c9c8c0', 5.65+i*.32, .3, 0, .33, 1.2-i*.2, 3.4, skip='bl')
    for x in (-4.2, 4.2):
        k.box(WHITE, x, 1.65, -3.1, .16, 2.9, .16)
    k.box('f4f6f6', 0, 4.5, -3.0, 9.6, .18, 1.6)


def solid_turn(k, first, turn):
    """Turn everything made since the marks in first."""
    c, s = cos(turn), sin(turn)
    for mat, n in first.items():
        v = k.parts[mat][0]
        for i in range(n, len(v)):
            x, y, z = v[i]
            v[i] = (x*c+z*s, y, -x*s+z*c)


# Terminal roof corners relative to the wheel foot, moved from the roof to the ground.
NW, SW, SE, NE = (-47.9, 20.), (-47.3, 38.5), (5.6, 30.9), (2.8, 13.4)
TOP = 13.6


def terminal(k):
    """Glass hall wrapped in white upright fins that fold over a creased roof."""
    k.prism('b5b2a8', [(-50, 18), (-50, 42), (8, 34), (6, 11)], -4, .3)
    def at(u, v):  # u west to east, v north to south, both 0..1
        a = [NW[i]+(NE[i]-NW[i])*u for i in (0, 1)]
        b = [SW[i]+(SE[i]-SW[i])*u for i in (0, 1)]
        return a[0]+(b[0]-a[0])*v, a[1]+(b[1]-a[1])*v

    def crest(u):  # the ridge wanders from the south edge to the north edge
        return .78-.50*u

    def eave(u, side):  # zigzag upper line of the long fronts
        return TOP-1.6+1.2*sin(u*7+side*1.7)
    n = 22
    inset = .035
    for side, v in ((0, inset), (1, 1-inset)):
        for i in range(n):
            p, q = at(i/n, v), at((i+1)/n, v)
            y0, y1 = eave(i/n, side), eave((i+1)/n, side)
            # Dark glass front with floor lines; the west part of the plaza front is a wall screen.
            for j, (f0, f1) in enumerate(((.3, 4.0), (4.3, 7.4), (7.7, None))):
                screen = side == 1 and 1 <= i < 8 and j
                tint = ('2f8ac4', 'e9b63c', 'd6486c', '46a86b', '6a59b8', 'e8772f', '37b3bd')[(i+3*j) % 7]
                t0, t1 = f1 or y0, f1 or y1
                lit = not screen and (i*5+j*3+side) % 6 == 0
                k.mesh(tint if screen else 'ffe2ae' if lit else '3a4a54',
                       [(p[0], f0, p[1]), (q[0], f0, q[1]), (q[0], t1, q[1]), (p[0], t0, p[1])], [(0, 1, 2, 3)],
                       mat='glow' if screen or lit else 'matte', vary=.1, shade=[.75, .75, 1.2, 1.2])
            for f in (4.0, 7.4):
                k.quad('cfd4d4', (p[0], f, p[1]), (q[0], f, q[1]), (q[0], f+.3, q[1]), (p[0], f+.3, p[1]))
    for v0, v1, u in ((0, 1, 0), (0, 1, 1)):
        for i in range(6):
            a, b = at(u, inset+(1-2*inset)*i/6), at(u, inset+(1-2*inset)*(i+1)/6)
            ha, hb = (eave(u, 0)+(eave(u, 1)-eave(u, 0))*t/6 for t in (i, i+1))
            k.mesh('52646e' if u else 'c4c5c0', [(a[0], .3, a[1]), (b[0], .3, b[1]), (b[0], hb, b[1]), (a[0], ha, a[1])],
                   [(0, 1, 2, 3)], vary=.08, shade=[.75, .75, 1.15, 1.15])
            bar(k, WHITE, (a[0], .3, a[1]), (a[0], ha, a[1]), .2)
        for f in (4.1, 7.6, 10.6):
            a, b = at(u, inset), at(u, 1-inset)
            k.beam(WHITE, (a[0], f, a[1]), (b[0], f, b[1]), .18, .3)
    # Creased roof in two planes, then one frame per bay: post, rafter, rafter, post.
    for i in range(n):
        u, w = i/n, (i+1)/n
        a, b, c, d, e, f = at(u, inset), at(w, inset), at(u, crest(u)), at(w, crest(w)), at(u, 1-inset), at(w, 1-inset)
        lift = lambda p, y: (p[0], y, p[1])
        k.quad('b9c0c2', lift(a, eave(u, 0)), lift(c, TOP+.9), lift(d, TOP+.9), lift(b, eave(w, 0)), vary=.05)
        k.quad('8f999d', lift(c, TOP+.9), lift(e, eave(u, 1)), lift(f, eave(w, 1)), lift(d, TOP+.9), vary=.05)
    for i in range(n+1):
        u = i/n
        a, c, e = at(u, 0), at(u, crest(u)), at(u, 1)
        y0, y1 = eave(u, 0)+.25, eave(u, 1)+.25
        path = [(a[0], .3, a[1]), (a[0], y0, a[1]), (c[0], TOP+1.2, c[1]), (e[0], y1, e[1]), (e[0], .3, e[1])]
        for p, q in zip(path, path[1:]):
            k.beam(WHITE, p, q, .28, .55, up=(0, 1, 0) if abs(p[1]-q[1]) < 5 else (0, 0, 1))
    # Entrance shelter on the plaza side and the plain name over it.
    x, z = at(.62, 1)
    k.at(x, 0, z, .14)
    k.box('f4f6f6', 0, 3.7, 1.3, 9, .3, 2.8)
    for u in (-4.2, 4.2):
        k.box(WHITE, u, .2, 2.5, .2, 3.5, .2)
    k.box('1e5f96', 0, 4.0, 2.62, 6.4, .95, .12)
    k.text('ffffff', '속초아이', 0, 4.12, 2.70, .7, mat='glow')
    k.at()


def stage(k):
    """White tension roof of the beach stage just north of the wheel."""
    k.at(14.5, -.6, -34, .5)
    k.lathe('4a4e50', 0, 0, [(7.8, -2.5), (7.8, .9)], 14, smooth=False)
    n, rings = 16, [(11.4, 0), (8.2, .33), (4.6, .66), (1.1, 1)]
    pts = []
    for r, t in rings:
        for j in range(n):
            a = tau*j/n
            edge = 3.6+1.7*abs(sin(a*2))**2 if t == 0 else 0
            y = edge if t == 0 else 4.9+4.0*t*t
            q = r*(1+.12*cos(4*a)*(1-t))
            pts.append((q*sin(a), y, q*cos(a)))
    k.mesh('f5f6f4', pts, [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(3) for j in range(n)],
           smooth=True, shade=[(.82, .95, 1, 1)[i//n] for i in range(len(pts))])
    k.mesh('f5f6f4', pts[-n:], [tuple(range(n))])
    for j in range(8):
        a = tau*j/8
        q = 11.4*(1+.12*cos(4*a))
        bar(k, GREY, (q*sin(a), -2, q*cos(a)), (q*sin(a), 3.6+1.7*abs(sin(a*2))**2, q*cos(a)), .3)
    k.at()


if __name__ == '__main__':
    k = Kit(65)
    marks = {m: len(k.parts[m][0]) for m in k.parts}
    wheel(k)
    for i in range(36):
        gondola(k, i)
    legs(k)
    boarding(k)
    solid_turn(k, marks, TURN)
    terminal(k)
    stage(k)
    k.darken(lambda x, y, z: .85 if y < .6 else 1)
    k.export('sokcho-eye-wheel', rough=.5)
