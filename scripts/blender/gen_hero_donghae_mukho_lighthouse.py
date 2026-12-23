"""Mukho lighthouse, its plaza and three stair-lane houses. python3 scripts/blender/gen_hero_donghae_mukho_lighthouse.py

Also the small Y-up modelling kit shared by the other Donghae and Samcheok coast generators.
Metres, +Y up, +Z front, sRGB hex colours. Evidence and estimates: contributions/assets/<id>.json.
"""
from math import atan2, ceil, cos, floor, hypot, pi, sin, tau
from pathlib import Path
from random import Random
from subprocess import run

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]


def linear(color):
    if not isinstance(color, str):
        return color
    return tuple(((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 3295
                 for c in bytes.fromhex(color))


def noise(x, y=0, z=0):
    """Smooth value noise in -1..1, repeatable between runs."""
    def corner(i, j, k):
        n = (i * 374761393 + j * 668265263 + k * 2147483647 // 7) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    i, j, k = floor(x), floor(y), floor(z)
    u, v, w = (t * t * (3 - 2 * t) for t in (x - i, y - j, z - k))
    total = 0
    for a, p in ((0, 1 - u), (1, u)):
        for b, q in ((0, 1 - v), (1, v)):
            for c, r in ((0, 1 - w), (1, w)):
                total += corner(i + a, j + b, k + c) * p * q * r
    return total


class Kit:
    def __init__(self, asset, seed=7):
        self.id, self.rng = asset, Random(seed)
        self.layers = {False: ([], [], [], []), True: ([], [], [], [])}
        self.frames = [(0, 0, 0, 0)]

    # Local frames: x, y, z offset and a turn about +Y.
    def push(self, x=0, y=0, z=0, yaw=0):
        self.frames.append((x, y, z, yaw))

    def pop(self):
        self.frames.pop()

    def world(self, p):
        x, y, z = p
        for dx, dy, dz, a in reversed(self.frames):
            c, s = cos(a), sin(a)
            x, y, z = x * c + z * s + dx, y + dy, -x * s + z * c + dz
        return x, y, z

    def add(self, color, pts, faces, *, convex=False, vary=.05, smooth=False, glow=False, shade=None):
        """shade(x, y, z) in local coordinates multiplies the colour of a corner."""
        verts, polys, colors, soft = self.layers[glow]
        base, rgb = len(verts), linear(color)
        tone = 1 + self.rng.uniform(-vary, vary)
        if convex:
            mid = sum(map(Vector, pts), Vector()) / len(pts)
        for f in faces:
            p = [Vector(pts[i]) for i in f]
            n = Vector()
            for a, b in zip(p, p[1:] + p[:1]):
                n += a.cross(b)
            if n.length < 1e-9:
                continue
            n.normalize()
            if convex and n.dot(sum(p, Vector()) / len(p) - mid) < 0:
                f, n = tuple(reversed(f)), -n
            k = tone * (.62 if n.y < -.5 else 1.0 if n.y > .5 else .93)
            polys.append(tuple(i + base for i in f))
            soft.append(smooth)
            colors.append([tuple(min(1, c * k * (shade(*pts[i]) if shade else 1)) for c in rgb) for i in f])
        verts.extend(self.world(p) for p in pts)

    def box(self, color, x, y, z, w, h, d, *, yaw=0, top=1, bottom=False, **kw):
        """Centre x, z and base y. top scales the upper face."""
        c, s, pts = cos(yaw), sin(yaw), []
        for yy, k in ((y, 1), (y + h, top)):
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                a, b = u * w / 2 * k, v * d / 2 * k
                pts.append((x + a * c + b * s, yy, z - a * s + b * c))
        faces = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        self.add(color, pts, faces + ([(0, 1, 2, 3)] if bottom else []), convex=True, **kw)

    def beam(self, color, a, b, w, h, *, ends=True, **kw):
        """Rectangular bar from a to b, w across and h deep."""
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        side = axis.cross(Vector((0, 1, 0)))
        side = Vector((1, 0, 0)) if side.length < 1e-3 else side.normalized()
        up = side.cross(axis)
        pts = [tuple(p + side * u * w / 2 + up * v * h / 2) for p in (a, b)
               for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (0, 1, 2, 3), (4, 5, 6, 7)]
        self.add(color, pts, faces if ends else faces[:4], convex=True, **kw)

    def lathe(self, color, x, z, profile, n=16, *, caps=(False, True), start=0, smooth=True, sx=1, sz=1, **kw):
        """profile: (y, radius) from the bottom up."""
        pts = [(x + r * sx * cos(tau * i / n + start), y, z + r * sz * sin(tau * i / n + start))
               for y, r in profile for i in range(n)]
        side = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n)
                for k in range(len(profile) - 1) for i in range(n)]
        self.add(color, pts, side, smooth=smooth, **kw)
        for k, use, turn in ((0, caps[0], 1), (len(profile) - 1, caps[1], -1)):
            if use:
                ring = tuple(range(n))[::turn]
                self.add(color, pts[k * n:(k + 1) * n], [ring], **kw)

    def tube(self, color, path, r, n=6, **kw):
        path = [Vector(p) for p in path]
        pts, up = [], None
        for i, p in enumerate(path):
            axis = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
            if up is None:
                up = Vector((0, 1, 0)) if abs(axis.y) < .9 else Vector((1, 0, 0))
            u = axis.cross(up).normalized()
            v = u.cross(axis)
            up = v
            pts += [tuple(p + r * (u * cos(tau * j / n) + v * sin(tau * j / n))) for j in range(n)]
        side = [(k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j)
                for k in range(len(path) - 1) for j in range(n)]
        self.add(color, pts, [f[::-1] for f in side], smooth=n > 4, **kw)
        for k in (0, len(path) - 1):
            ring = tuple(range(k * n, (k + 1) * n))
            self.add(color, pts, [ring if k else ring[::-1]], **kw)

    def prism(self, color, plan, y0, y1, *, bottom=False, top=True, **kw):
        """Vertical walls and lids over a simple plan [(x, z), ...]. y1 may be a function of x, z."""
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1]))
        plan = plan if area > 0 else plan[::-1]
        n = len(plan)
        lid = [(x, y1(x, z) if callable(y1) else y1, z) for x, z in plan]
        foot = [(x, y0(x, z) if callable(y0) else y0, z) for x, z in plan]
        faces = [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
        if top:
            faces.append(tuple(range(2 * n - 1, n - 1, -1)))
        if bottom:
            faces.append(tuple(range(n)))
        self.add(color, foot + lid, faces, **kw)

    def quad(self, color, pts, *, glow=False, **kw):
        self.add(color, pts, [tuple(range(len(pts)))], glow=glow, **kw)

    def rail(self, color, path, h=1.1, gap=1.5, rows=(1, .55), t=.05, infill=0, post=None):
        for a, b in zip(path, path[1:]):
            length = hypot(b[0] - a[0], b[2] - a[2])
            if length < .1:
                continue
            for r in rows:
                self.beam(color, (a[0], a[1] + h * r, a[2]), (b[0], b[1] + h * r, b[2]), t, t)
            n = max(1, round(length / gap))
            for i in range(n + 1):
                k = i / n
                p = [u + (v - u) * k for u, v in zip(a, b)]
                self.box(post or color, *p, t * 1.3, h, t * 1.3, yaw=-atan2(b[2] - a[2], b[0] - a[0]))
            if infill:
                m = int(length / infill)
                for i in range(m):
                    k = (i + .5) / m
                    p = [u + (v - u) * k for u, v in zip(a, b)]
                    self.box(color, p[0], p[1] + .08, p[2], .02, h * rows[0] - .1, .02)

    def steps(self, color, a, b, w, n, skirt=.5):
        """A flight from the foot a up to the head b."""
        yaw = -atan2(b[2] - a[2], b[0] - a[0])
        run_ = hypot(b[0] - a[0], b[2] - a[2]) / n
        for i in range(n):
            k = (i + .5) / n
            y = a[1] + (b[1] - a[1]) * (i + 1) / n
            low = a[1] + (b[1] - a[1]) * i / n - skirt
            self.box(color, a[0] + (b[0] - a[0]) * k, low, a[2] + (b[2] - a[2]) * k, run_ + .03, y - low, w, yaw=yaw, vary=.07)

    def rock(self, color, x, z, rings, n=11, *, rough=.22, seed=0, sx=1, sz=1, yaw=0, dark=.55, lean=(0, 0)):
        """Jointed crag: rings of (y, radius), with ledges, cracks and a paler weathered top."""
        pts, y0, y1 = [], rings[0][0], rings[-1][0]
        c, s = cos(yaw), sin(yaw)
        for k, (y, r) in enumerate(rings):
            for i in range(n):
                t = tau * i / n
                f = 1 + rough * (noise(i * 1.7 + seed * 5.3, y * .23 + seed, k * .31) +
                                 .5 * noise(i * 3.1, y * .9, seed * 2.7))
                a, b = r * f * sx * cos(t), r * f * sz * sin(t)
                q = (y - y0) / max(.01, y1 - y0)
                pts.append((x + a * c + b * s + lean[0] * q, y + (rough * r * .35 * noise(i * 2.3, k, seed) if 0 < k else 0),
                            z - a * s + b * c + lean[1] * q))
        faces = []
        for k in range(len(rings) - 1):
            for i in range(n):
                j = (i + 1) % n
                p, q, u, v = k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i
                faces += [(p, v, q), (q, v, u)] if (i + k) % 2 else [(p, v, u), (p, u, q)]
        top = (len(rings) - 1) * n
        mid = [sum(p[a] for p in pts[top:]) / n for a in range(3)]
        pts.append((mid[0], mid[1] + rings[-1][1] * .25, mid[2]))
        faces += [(top + i, len(pts) - 1, top + (i + 1) % n) for i in range(n)]

        def shade(px, py, pz):
            q = (py - y0) / max(.01, y1 - y0)
            return (dark + (1.08 - dark) * min(1, q * 1.5)) * (1 + .16 * noise(px * .8, py * 1.9, pz * .8))
        for f in faces:
            self.add(color, [pts[i] for i in f], [(0, 1, 2)], vary=.09, shade=shade)

    def pine(self, x, y, z, h=6, seed=0, lean=.12):
        a = seed * 2.4
        tip = (x + h * lean * cos(a), y + h * .72, z + h * lean * sin(a))
        self.tube('5b4433', [(x, y - .6, z), (x + h * lean * .3 * cos(a), y + h * .4, z), tip], h * .022, 5)
        for i in range(4):
            t = a + i * 2.1
            r = h * (.27 - .04 * i)
            cx, cy, cz = tip[0] + cos(t) * r * .55 * (i < 3), y + h * (.6 + .1 * i), tip[2] + sin(t) * r * .55 * (i < 3)
            self.lathe('3f5a36', cx, cz, [(cy - r * .22, r * .35), (cy, r), (cy + r * .3, r * .72), (cy + r * .52, r * .2)],
                       7, caps=(True, True), start=t, smooth=False, vary=.14)

    def tris(self):
        return sum(len(f) - 2 for layer in self.layers.values() for f in layer[1])

    def export(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for glow, (verts, polys, colors, soft) in self.layers.items():
            if not polys:
                continue
            name = 'glow' if glow else 'matte'
            data = bpy.data.meshes.new(name)
            data.from_pydata([(x, -z, y) for x, y, z in verts], [], polys)
            mat = bpy.data.materials.new(name)
            mat.use_nodes = True
            mat.use_backface_culling = False
            nodes, links = mat.node_tree.nodes, mat.node_tree.links
            shader, vc = nodes.get('Principled BSDF'), nodes.new('ShaderNodeVertexColor')
            vc.layer_name = 'Color'
            shader.inputs['Roughness'].default_value = .5 if glow else .86
            links.new(vc.outputs['Color'], shader.inputs['Base Color'])
            if glow:
                shader.inputs['Emission Color'].default_value = (1, .77, .45, 1)
                shader.inputs['Emission Strength'].default_value = 1
            data.materials.append(mat)
            layer = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
            for polygon, rgb, smooth in zip(data.polygons, colors, soft):
                polygon.use_smooth = smooth
                for index, value in zip(polygon.loop_indices, rgb):
                    layer.data[index].color = (*value, 1)
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, data))
        out = ROOT / 'public/models/heroes' / f'{self.id}.glb'
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_animations=False)
        run(['node', str(ROOT / 'scripts/regional-landmarks/gangwon/finish.mjs'), self.id], check=True, cwd=ROOT)


WHITE, OFFWHITE, STEEL, GLASS, PAVE = 'eef0ee', 'dcdfdd', 'b9c0c4', '2c4656', 'a9a69d'


def window(k, wall, x, y, w, h, lit=False, frame='cfd4d4', normal=(0, 1)):
    """Framed pane on a wall at local (x, wall) looking along normal (x, z)."""
    nx, nz = normal
    ux, uz = nz, -nx

    def at(u, v, d):
        return (nx * (wall + d) + ux * u, v, nz * (wall + d) + uz * u)
    k.quad('ffdca0' if lit else GLASS, [at(x - w / 2, y, .02), at(x + w / 2, y, .02), at(x + w / 2, y + h, .02), at(x - w / 2, y + h, .02)],
           glow=lit)
    for a, b in (((x - w / 2, y), (x + w / 2, y)), ((x - w / 2, y + h), (x + w / 2, y + h)),
                 ((x - w / 2, y), (x - w / 2, y + h)), ((x + w / 2, y), (x + w / 2, y + h)), ((x, y), (x, y + h))):
        k.beam(frame, at(*a, .04), at(*b, .04), .07, .07)


def lighthouse(k):
    # Round reinforced concrete shaft with raised ribs and stair windows.
    k.lathe(WHITE, 0, 0, [(-5, 3.5), (.5, 3.5), (.5, 3.15), (4, 2.55), (10, 2.25), (15.2, 2.12)], 32,
            caps=(False, False), shade=lambda x, y, z: .82 + .18 * min(1, max(0, y) / 5) if y < 13 else .86)
    for i in range(8):
        a = tau * (i + .5) / 8
        k.tube(OFFWHITE, [(cos(a) * r, y, sin(a) * r) for y, r in ((.5, 3.17), (4, 2.6), (10, 2.3), (14.9, 2.16))], .13, 4)
    for level, a in ((5.1, .25), (7.4, .5), (9.7, .75), (12, 1), (5.1, 1.25), (9.7, 1.75)):
        r = 2.55 - (level - 4) * .05
        k.push(yaw=a * pi)
        window(k, r + .03, 0, level, .62, 1.25, lit=a in (.5, 1))
        k.box(OFFWHITE, 0, level + 1.33, r, .95, .1, .5, bottom=True)
        k.pop()
    for y, r in ((3.9, 2.72), (9.05, 2.42)):
        k.lathe('c9d0d2', 0, 0, [(y, r - .2), (y, r), (y + .28, r), (y + .28, r - .2)], 32, caps=(False, False), smooth=False)
    # Flared observation gallery: corbelled underside, glazed drum and overhanging rim.
    k.lathe(OFFWHITE, 0, 0, [(14.4, 2.12), (15.4, 2.6), (16.1, 3.7), (16.4, 3.95), (16.75, 3.95), (16.75, 0.2)], 32,
            caps=(False, False), smooth=False, shade=lambda x, y, z: .68 if y < 16 else 1)
    for i in range(16):
        a = tau * i / 16
        k.beam(WHITE, (2.1 * cos(a), 14.7, 2.1 * sin(a)), (3.45 * cos(a), 15.95, 3.45 * sin(a)), .16, .34)
        k.box(STEEL, 3.8 * cos(a), 16.75, 3.8 * sin(a), .07, 1.12, .07, yaw=-a)
    for y in (17.05, 17.35, 17.62, 17.87):
        k.tube(STEEL, [(3.8 * cos(tau * i / 24), y, 3.8 * sin(tau * i / 24)) for i in range(25)], .03, 4)
    k.lathe(GLASS, 0, 0, [(16.75, 2.32), (19.3, 2.32)], 16, caps=(False, False), smooth=False)
    for i in range(16):
        a = tau * i / 16
        k.box(WHITE, 2.36 * cos(a), 16.75, 2.36 * sin(a), .12, 2.55, .12, yaw=-a)
        if i % 2:
            b = tau * (i + .5) / 16
            u, v = -sin(b) * .36, cos(b) * .36
            k.quad('ffdca0', [(2.33 * cos(b) + s * u, y, 2.33 * sin(b) + s * v) for s, y in ((1, 17), (-1, 17), (-1, 19), (1, 19))], glow=True)
    k.lathe(WHITE, 0, 0, [(19.2, 2.3), (19.3, 2.95), (19.55, 2.95), (19.7, 2.2), (19.75, 1.5)], 32, smooth=False, caps=(False, True))
    k.tube(STEEL, [(2.65 * cos(tau * i / 20), 20.35, 2.65 * sin(tau * i / 20)) for i in range(21)], .03, 4)
    for i in range(20):
        a = tau * i / 20
        k.box(STEEL, 2.65 * cos(a), 19.55, 2.65 * sin(a), .04, .82, .04, yaw=-a)
    # Lantern room, lens and dome.
    k.lathe(WHITE, 0, 0, [(19.7, 1.35), (20.3, 1.35), (20.3, 1.28)], 20, caps=(False, True))
    k.lathe('ffe7b0', 0, 0, [(20.35, .32), (20.6, .55), (21.0, .62), (21.45, .55), (21.7, .3)], 12, glow=True, caps=(False, True))
    for i in range(10):
        a = tau * i / 10
        b = tau * (i + 1) / 10
        k.box(WHITE, 1.24 * cos(a), 20.3, 1.24 * sin(a), .09, 1.65, .09, yaw=-a)
        k.beam(WHITE, (1.24 * cos(a), 21.1, 1.24 * sin(a)), (1.24 * cos(b), 21.1, 1.24 * sin(b)), .05, .05)
    k.lathe(OFFWHITE, 0, 0, [(21.9, 1.2), (21.95, 1.62), (22.12, 1.62), (22.5, 1.35), (22.95, .8), (23.2, .3), (23.55, .16), (23.75, .24), (23.95, .05)], 20)
    k.tube(STEEL, [(0, 23.9, 0), (0, 25.4, 0)], .035, 5)


def annex(k):
    """Two low white wings hugging the shaft, with the door below the viewing terrace."""
    plan = [(-7.2, -4.6), (7.4, -4.6), (7.4, 1.0)] + [(5.6 * cos(t * pi / 10) + 1.0, 1.0 + 3.3 * sin(t * pi / 10)) for t in range(1, 10)] + [(-7.2, 1.0)]
    k.prism(WHITE, plan, -5, 3.5, shade=lambda x, y, z: .8 if y < 0 else 1)
    k.prism('b7b9b4', [(x * .97, z * .96 - .1) for x, z in plan], 3.5, 3.53)
    rim = [(x, 3.5, z) for x, z in plan]
    k.rail(STEEL, rim + rim[:1], 1.1, 1.6, rows=(1, .7, .4))
    for a, b in zip(plan, plan[1:] + plan[:1]):
        k.beam('7fb1c4', (a[0], 3.2, a[1]), (b[0], 3.2, b[1]), .16, .22)
    for x in (-5.9, -4.1):
        window(k, 1.0, x, 1.1, 1.2, 1.3, lit=x < -5)
    for t in (2, 3.4, 6.6, 8):
        a = t * pi / 10
        x, z = 5.6 * cos(a) + 1.0, 1.0 + 3.3 * sin(a)
        n = atan2(cos(a) / 5.6, sin(a) / 3.3)
        k.push(x, 0, z, n)
        window(k, -.02, 0, .9, 1.1, 1.6, lit=t in (3.4, 8))
        k.pop()
    k.box('38474f', 1, .05, 4.25, 1.9, 2.35, .16)
    for s in (-.45, .45):
        k.box('ffdca0', 1 + s, .25, 4.34, .74, 1.9, .03, glow=True)
    k.box(WHITE, 1, 2.5, 4.9, 3, .18, 1.6, bottom=True)
    for s in (-1.3, 1.3):
        k.tube(STEEL, [(1 + s, 0, 5.5), (1 + s, 2.5, 5.5)], .06, 6)
    for i in range(5):
        window(k, 4.6, -5.6 + i * 2.7, 1.1, 1.2, 1.3, lit=i == 3, normal=(0, -1))
    k.steps('bdbab0', (-9.9, 0, .2), (-7.3, 3.5, .2), 1.5, 14)
    k.rail(STEEL, [(-9.9, 0, 1), (-7.3, 3.5, 1)], 1, 1)


def plaza(k):
    outline = [(-12, -8), (11.5, -8), (13, -3), (13, 7), (9, 11), (-5, 12), (-12, 8)]
    k.prism('8f8a7e', outline, -9, -.02, shade=lambda x, y, z: .62 if y < -2 else .9)
    k.prism(PAVE, [(x * .985, z * .985) for x, z in outline], -.1, .04)
    # Radiating paving bands and a circular centre in front of the door.
    for r in (2.3, 3.6):
        pts = [(1 + r * cos(tau * i / 24), .05, 8.1 + r * sin(tau * i / 24) * .72) for i in range(24)]
        inner = [(1 + (r - .32) * cos(tau * i / 24), .05, 8.1 + (r - .32) * sin(tau * i / 24) * .72) for i in range(24)]
        k.add('7f8c90', pts + inner, [(i, 24 + i, 24 + (i + 1) % 24, (i + 1) % 24) for i in range(24)])
    for x in range(-11, 13, 2):
        k.box('97938a', x, .04, 6.1, .06, .012, 1.4)
    edge = [(13, 0.04, -3), (13, .04, 7), (9, .04, 11), (-5, .04, 12), (-12, .04, 8)]
    edge = [(x * .97, y, z * .97) for x, y, z in edge]
    k.rail(WHITE, edge, 1.15, 1.8, rows=(1, .72, .44, .18), post='dfe4e4')
    # Coping stones over the retaining wall facing the sea.
    for a, b in zip(edge, edge[1:]):
        n = ceil(hypot(b[0] - a[0], b[2] - a[2]) / 1.4)
        for i in range(n):
            t = (i + .5) / n
            k.box('c4c0b4', a[0] + (b[0] - a[0]) * t * 1, -.12, a[2] + (b[2] - a[2]) * t, 1.36, .28, .5,
                  yaw=-atan2(b[2] - a[2], b[0] - a[0]), vary=.09)
    # Benches, coin telescope, lamp posts and a plain stone plinth.
    for x, z, a in ((-7, 9.3, .28), (6.2, 10.2, -.5), (11, 2.2, pi / 2)):
        k.push(x, .04, z, a)
        for s in (-.7, .7):
            k.box('8a8e8e', s, 0, 0, .12, .42, .42)
        for d in (-.15, 0, .15):
            k.box('9a6a42', 0, .42, d, 1.8, .06, .12)
        k.pop()
    k.tube('3b4a50', [(8.7, 0, 9.3), (8.7, 1.25, 9.3)], .07, 6)
    k.tube('4c6470', [(8.5, 1.3, 9.0), (8.95, 1.42, 9.75)], .13, 8)
    k.box('8c8980', -9.2, .04, 4.6, 1.8, .4, 1)
    k.box('6e6d68', -9.2, .44, 4.6, 1.4, 1.35, .35, top=.92)
    for x, z in ((-11, 7.6), (11.9, 6.3), (11, -6.8)):
        k.tube('4b555a', [(x, 0, z), (x, 3.7, z)], .05, 6)
        k.lathe('ffe2ae', x, z, [(3.7, .1), (3.85, .22), (4.05, .22), (4.2, .08)], 8, glow=True)
    for i in range(9):
        k.lathe('4d6b3b', -11.2 + i * .1, -6.8 + i * 1.2, [(-.1, .5), (.35, .72), (.75, .5), (.95, .15)], 7, smooth=False, vary=.15)


def lane_house(k, x, y, z, yaw, wall, roof, band, w=7.2, d=5):
    """Low slate or painted steel roofed house. The wave and gull bands are original motifs."""
    k.push(x, y, z, yaw)
    k.box('8b867b', 0, -5, 0, w + .3, 5.25, d + .3)
    k.box(wall, 0, .25, 0, w, 2.55, d, shade=lambda a, b, c: .84 if b < .5 else 1)
    k.box(band, 0, .25, 0, w + .04, .75, d + .04)
    pts = []
    for i in range(13):
        a = -w / 2 + w * i / 12
        pts += [(a, 1.0, d / 2 + .025), (a, 1.22 + .13 * sin(i * 1.4), d / 2 + .025)]
    k.add('f3f3ec', pts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(12)])
    for a, b in ((-2.6, 2.1), (2.95, 2.3)):
        for s in (-1, 1):
            k.quad('37535f', [(a, b, d / 2 + .03), (a + s * .32, b + .16, d / 2 + .03), (a + s * .3, b + .07, d / 2 + .03)][::s])
    window(k, d / 2, -1.5, 1.35, 1.2, .95, lit=True)
    window(k, w / 2, .3, 1.3, 1.1, .95, normal=(1, 0))
    window(k, w / 2, -.4, 1.3, 1.1, .95, normal=(-1, 0))
    k.box('506d78', 1.4, .25, d / 2 + .03, .95, 1.95, .08)
    k.box('d9d6cc', 1.4, .1, d / 2 + .5, 1.3, .16, .9)
    # Gabled roof with standing ribs, fascia and a ridge cap.
    e, r = 2.72, 4.05
    for s in (-1, 1):
        z0, z1 = s * (d / 2 + .45), 0
        slab = [(-w / 2 - .35, e, z0), (w / 2 + .35, e, z0), (w / 2 + .35, r, z1), (-w / 2 - .35, r, z1)]
        k.add(roof, slab + [(a, b - .14, c) for a, b, c in slab],
              [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], convex=True)
        for i in range(17):
            a = -w / 2 - .3 + (w + .6) * i / 16
            k.beam(roof, (a, e + .03, z0), (a, r + .03, z1), .07, .06, vary=.1)
    for s in (-1, 1):
        k.add(wall, [(s * w / 2, 2.8, -d / 2), (s * w / 2, 2.8, d / 2), (s * w / 2, r - .1, 0)],
              [(0, 1, 2) if s < 0 else (2, 1, 0)])
    k.beam(roof, (-w / 2 - .4, r + .05, 0), (w / 2 + .4, r + .05, 0), .3, .12)
    k.lathe('3f7fb3', w / 2 - 1.2, -.9, [(3.4, .5), (4.4, .55), (4.5, .3)], 10)
    k.pop()


TURN = .6  # placement yaw; the lane below follows the slope in map directions


def stair_lane(k):
    k.push(yaw=-TURN)
    lane = [(3, -.05, 12), (6, -4.1, 20), (10, -5.6, 27.5), (18, -8.3, 36)]
    for a, b in zip(lane, lane[1:]):
        k.steps('b3aea2', b, a, 1.9, round((a[1] - b[1]) / .17), skirt=2.5)
        off = 1.0
        ux, uz = b[0] - a[0], b[2] - a[2]
        n = hypot(ux, uz)
        ox, oz = -uz / n * off, ux / n * off
        k.rail('dfe4e4', [(a[0] + ox, a[1], a[2] + oz), (b[0] + ox, b[1], b[2] + oz)], 1, 2.2)
    lane_house(k, -2.2, -2.6, 24.5, 1.25, 'e9e4d4', '3f6f9a', '6fa7bd')
    lane_house(k, 15.2, -5.3, 22.4, -.35, 'efe9da', 'a5503c', 'e3b45c')
    lane_house(k, 7.4, -5.6, 36.4, .5, 'dfe7e2', '4f7d6a', 'cf8a78', w=6.6, d=4.6)
    k.pop()


def build():
    k = Kit('donghae-mukho-lighthouse')
    plaza(k)
    lighthouse(k)
    annex(k)
    stair_lane(k)
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
