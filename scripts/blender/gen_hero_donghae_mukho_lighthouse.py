"""Mukho lighthouse, its terrace and the lower square. python3 scripts/blender/gen_hero_donghae_mukho_lighthouse.py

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


def patches():
    """Terrain round the tower in decimetres, rows of z from -45 and columns of x from -45, 7.5 m apart."""
    rows = '''31 36 38 33 23 8 -12 -35 -62 -86 -109 -129 -146/29 36 40 39 33 22 7 -14 -38 -62 -85 -107 -127
24 34 40 42 39 31 18 1 -21 -43 -65 -88 -110/17 28 37 40 39 33 23 8 -11 -30 -51 -73 -97
8 19 29 33 32 28 20 9 -6 -23 -43 -66 -90/-2 9 19 23 23 18 12 4 -8 -23 -42 -63 -88
-12 0 9 13 13 8 0 -9 -19 -32 -46 -66 -91/-22 -10 -1 3 3 -3 -13 -22 -33 -44 -55 -74 -98
-31 -20 -11 -7 -8 -14 -24 -35 -48 -58 -68 -86 -108/-37 -28 -19 -16 -16 -22 -32 -45 -60 -72 -83 -99 -120
-40 -31 -24 -22 -23 -28 -38 -53 -70 -85 -98 -114 -134/-43 -35 -30 -28 -29 -35 -45 -60 -78 -95 -111 -129 -150
-46 -40 -38 -37 -37 -44 -54 -68 -85 -104 -124 -145 -168'''
    return [[int(v) / 10 for v in row.split()] for row in rows.replace('\n', '/').split('/')]


LAND, TOP = patches(), 1.75


def land(x, z):
    a, b = (min(11.999, max(0, (v + 45) / 7.5)) for v in (x, z))
    i, j, s, t = int(a), int(b), a % 1, b % 1
    return ((LAND[j][i] * (1 - s) + LAND[j][i + 1] * s) * (1 - t) +
            (LAND[j + 1][i] * (1 - s) + LAND[j + 1][i + 1] * s) * t)


def court(x, z):
    """Level of the lower square; it follows the path to the north and drops a little to the south."""
    return max(-.9 - 1.9 * min(1, max(0, (z - 10) / 16)), land(x, z) + .12)


def ring(k, color, x, z, r0, r1, y, n=32, a=0, b=tau, **kw):
    """Flat band between two radii; angles run from +X towards +Z."""
    steps = [a + (b - a) * i / n for i in range(n + 1)]
    high = y if callable(y) else lambda *_: y
    pts = [(x + r * cos(t), high(x + r * cos(t), z + r * sin(t)), z + r * sin(t)) for t in steps for r in (r0, r1)]
    k.add(color, pts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], **kw)


def riser(k, color, x, z, r, y0, y1, n, a, b, **kw):
    pts = [(x + r * cos(a + (b - a) * i / n), y, z + r * sin(a + (b - a) * i / n)) for i in range(n + 1) for y in (y0, y1)]
    k.add(color, pts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], **kw)


def lighthouse(k):
    # Glazed foot ring with a plain sea-blue panel, then the smooth white shaft.
    k.lathe('3d5866', 0, 0, [(TOP, 4.7), (TOP + 1.75, 4.5)], 32, caps=(False, False))
    k.lathe(OFFWHITE, 0, 0, [(TOP + 1.75, 4.62), (TOP + 1.95, 4.62), (TOP + 2, 1.9)], 32, caps=(False, False), smooth=False)
    for i in range(24):
        a = tau * i / 24
        k.beam('a9b8bd', (4.72 * cos(a), TOP, 4.72 * sin(a)), (4.53 * cos(a), TOP + 1.78, 4.53 * sin(a)), .07, .07, ends=False)
    for i in range(6):
        a, b = (-.42 + .14 * (i + j) for j in (0, 1))
        k.quad(('8fc3d6', '6fb0cb')[i % 2], [(4.76 * cos(b), TOP + .25, 4.76 * sin(b)), (4.76 * cos(a), TOP + .25, 4.76 * sin(a)),
                                            (4.6 * cos(a), TOP + 1.6, 4.6 * sin(a)), (4.6 * cos(b), TOP + 1.6, 4.6 * sin(b))])
    k.lathe(WHITE, 0, 0, [(TOP + 1.9, 2.3), (TOP + 2.8, 2.05), (TOP + 4, 1.86), (TOP + 6, 1.76), (13, 1.72)], 30, caps=(False, False),
            shade=lambda x, y, z: .9 + .1 * min(1, max(0, (y - 3) / 4)) if y < 12 else .8)
    # Three round ports up the seaward side and three behind.
    for side in (0, pi):
        for y, r in ((6.1, 1.86), (8.3, 1.79), (10.5, 1.76)):
            k.push(0, y, 0, side)
            for color, d, q in (('b8bfc0', .015, .3), ('26343b', .03, .2)):
                k.add(color, [(r + d, q * sin(tau * i / 12), q * cos(tau * i / 12)) for i in range(12)], [tuple(range(12))])
            k.pop()
    # Broad saucer, the sea-green glazed room and the thick rounded parapet.
    k.lathe(WHITE, 0, 0, [(12.5, 1.72), (13.05, 2.2), (13.4, 3.5), (13.5, 3.72), (13.75, 3.72), (13.85, 3.5)], 30, caps=(False, False),
            shade=lambda x, y, z: .74 if y < 13.45 else 1)
    k.lathe('86bdb6', 0, 0, [(13.8, 3.3), (15.75, 3.42)], 30, caps=(False, False), shade=lambda x, y, z: .85 if y < 14 else 1.12)
    for i in range(18):
        a = tau * i / 18
        k.beam('cfdcda', (3.33 * cos(a), 13.8, 3.33 * sin(a)), (3.45 * cos(a), 15.75, 3.45 * sin(a)), .06, .06, ends=False)
        if i % 3 == 0:
            b = tau * (i + .5) / 18
            u, v = -sin(b) * .5, cos(b) * .5
            k.quad('ffe2b0', [(3.37 * cos(b) + s * u, y, 3.37 * sin(b) + s * v) for s, y in ((1, 15.05), (-1, 15.05), (-1, 15.4), (1, 15.4))], glow=True)
    k.lathe(WHITE, 0, 0, [(15.7, 3.4), (15.8, 3.66), (16.3, 3.76), (16.75, 3.66), (16.9, 3.4), (16.75, 3.2), (16.3, 3.1), (16.3, 1.7)], 30,
            caps=(False, False), shade=lambda x, y, z: .85 if y < 15.9 else 1)
    k.lathe(WHITE, 0, 0, [(16.3, 1.84), (19.1, 1.76), (19.2, 2.2), (19.35, 2.2), (19.35, 1.5)], 28, caps=(False, False), smooth=False)
    k.box('8c9698', 1.8, 16.3, 0, .12, 1.7, .75)
    for r, y, h, n in ((3.35, 16.75, .8, 16), (2.12, 19.35, .95, 14)):
        for q in ((1, .5) if r < 3 else (1,)):
            k.tube('59656a', [(r * cos(tau * i / 18), y + h * q, r * sin(tau * i / 18)) for i in range(19)], .025, 4)
        for i in range(n):
            a = tau * i / n
            k.box('59656a', r * cos(a), y, r * sin(a), .045, h, .045, yaw=-a)
    # Lantern with raked bars, lamp and dome.
    k.lathe(WHITE, 0, 0, [(19.35, 1.52), (19.75, 1.52), (19.75, 1.42)], 20, caps=(False, True), smooth=False)
    k.lathe('ffe7b0', 0, 0, [(19.85, .3), (20.1, .5), (20.5, .56), (20.9, .5), (21.1, .25)], 12, glow=True, caps=(False, True))
    k.lathe('4a5f69', 0, 0, [(19.75, .62), (21.3, .62)], 10, caps=(False, False), smooth=False)
    for i in range(12):
        a, b = tau * i / 12, tau * (i + 1) / 12
        k.box('6a767a', 1.42 * cos(a), 19.75, 1.42 * sin(a), .07, 1.55, .07, yaw=-a)
        for y in (20.27, 20.79):
            k.beam('6a767a', (1.42 * cos(a), y, 1.42 * sin(a)), (1.42 * cos(b), y, 1.42 * sin(b)), .045, .045, ends=False)
    k.lathe(WHITE, 0, 0, [(21.25, 1.4), (21.3, 1.68), (21.5, 1.68), (21.9, 1.42), (22.25, .95), (22.45, .42), (22.6, .2), (22.9, .26), (23.1, .08)], 18)
    k.tube(STEEL, [(0, 23, 0), (0, 24.2, 0)], .03, 5)
    k.beam(STEEL, (-.4, 23.7, 0), (.4, 23.7, 0), .04, .04)


STAIR = (.6, 3.6)  # flight through the terrace wall, z from and to
WALL = 13


def terrace(k):
    """Upper paved terrace with the clad wall towards the square."""
    for x0, x1 in zip(range(-9, 13, 2), range(-7, 15, 2)):
        for z0, z1 in ((-6.5, -3), (-3, .6), (.6, 3.6), (3.6, 6.5), (6.5, 9.3)):
            if x0 >= 9 and z0 == .6:
                continue
            c = [(x, max(TOP, land(x, z) + .06), z) for x, z in ((x0, z1), (x1, z1), (x1, z0), (x0, z0))]
            k.add('c3b096' if x0 % 4 == 1 else 'cdbda6', c, [(0, 1, 2, 3)], vary=.04)
    k.quad('cdbda6', [(9, TOP, 3.6), (10.3, TOP, 3.6), (10.3, TOP, .6), (9, TOP, .6)])
    for i in range(9):
        k.box('c5c0b4', 10.3 + .3 * (i + .5), -.6, 2.1, .3, .6 + TOP - .17 * (i + 1) + .17, 3, vary=.05)
    k.prism('b9b2a4', [(-9, 9.3), (13, 9.3), (13, 9.05), (-9, 9.05)], -4.6, TOP + .3)
    # Wall panels between a black plinth and a black coping; the pictures on it stay blank.
    for z0, z1 in ((-6.5, STAIR[0]), (STAIR[1], 25)):
        n = round((z1 - z0) / 2.4)
        for i in range(n):
            a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
            mid = (a + b) / 2
            foot = court(WALL, mid) - .5
            sea = 10 < mid < 21
            k.box('9fd0d2' if sea else 'd2cbbd', WALL, foot, mid, .4, TOP - .15 - foot, b - a - (0 if sea else .05), vary=.03)
            k.box('343a3d', WALL + .03, foot, mid, .44, .85, b - a)
            if not sea and b < 25:
                for j in (-.5, .5):
                    k.box(('5f93bd', 'e6e9e6', '86b6c9')[int(i + j + 1) % 3], WALL + .22, TOP - 1.3 + .22 * j, mid + j, .04, .5, .62)
        k.box('343a3d', WALL, TOP - .15, (z0 + z1) / 2, .52, .3, z1 - z0)
        y, z1 = TOP + .15, min(z1, 9)
        k.rail('6a4836', [(WALL - .05, y, z0), (WALL - .05, y, z1)], .95, 1.5, rows=(1, .7, .4), t=.09)
    k.prism('b9b2a4', [(13, 25), (6.4, 32.5), (6.1, 32.2), (12.7, 24.8)], -6.5, -1.2)
    for s in STAIR:
        k.box('b9b2a4', 11.7, -1.2, s + (.14 if s > 2 else -.14), 2.6, TOP + 1.2, .24)
    k.pine(10.6, TOP, -2.6, 5.2, 3, .1)
    k.lathe('8d8a80', 10.6, -2.6, [(TOP - .1, 1.3), (TOP + .35, 1.25)], 10, smooth=False)
    k.pine(8.2, TOP, -4.6, 4, 5, .1)


def flat_house(k, x0, x1, z0, z1, foot, eave, ridge):
    """Low white block under a shallow green metal roof."""
    k.prism('e6e6e0', [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], foot, eave, top=False)
    zm = (z0 + z1) / 2
    for s, e in ((-1, z0 - .4), (1, z1 + .4)):
        slab = [(x0 - .4, eave - .08, e), (x1 + .4, eave - .08, e), (x1 + .4, ridge, zm), (x0 - .4, ridge, zm)]
        k.add('4f9a63', slab + [(x, y - .14, z) for x, y, z in slab], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], convex=True)
        n = round((x1 - x0) / 2)
        for i in range(n + 1):
            x = x0 - .3 + (x1 - x0 + .6) * i / n
            k.beam('478d5a', (x, eave - .05, e), (x, ridge + .03, zm), .06, .06, ends=False)
    for x in (x0, x1):
        k.add('e6e6e0', [(x, eave, z0), (x, eave, z1), (x, ridge - .1, zm)], [(0, 1, 2) if x == x0 else (2, 1, 0)])


def houses(k):
    flat_house(k, -8.4, 6.8, -15, -7.4, .4, 5.4, 6)
    for i in range(4):
        window(k, -7.4, 6.2 - 3.7 * i if i else 5.2, 3, 1.4, 1.2, lit=i == 1)
    for z in (-13, -9.6):
        window(k, 6.8, -z, 2.9, 1.3, 1.2, lit=z < -10, normal=(1, 0))
    flat_house(k, -7, 1.6, 10.2, 19.6, -2.6, 2.6, 3.4)
    for z in (12.5, 15.2, 17.6):
        window(k, 1.6, -z, .1, 1.3, 1.2, lit=z == 15.2, normal=(1, 0))
        window(k, 7, z, .2, 1.3, 1.2, normal=(-1, 0))
    # Open lattice mast with three antenna decks behind the tower.
    k.push(6.2, 5.9, -11.2)
    w = 1.15
    for h in range(4):
        y0, y1 = 2.6 * h, 2.6 * (h + 1)
        cs = [(-w, -w), (w, -w), (w, w), (-w, w)]
        for i, (a, b) in enumerate(zip(cs, cs[1:] + cs[:1])):
            k.beam('9aa3a5', (a[0], y0, a[1]), (a[0], y1, a[1]), .1, .1, ends=False)
            k.beam('9aa3a5', (a[0], y0, a[1]), (b[0], y1, b[1]), .06, .06, ends=False)
            k.beam('9aa3a5', (a[0], y1, a[1]), (b[0], y1, b[1]), .07, .07, ends=False)
        if h:
            k.box('8a9396', 0, y1, 0, 3.6, .1, 3.6, bottom=True)
            k.rail('9aa3a5', [(-1.8, y1, -1.8), (1.8, y1, -1.8), (1.8, y1, 1.8), (-1.8, y1, 1.8), (-1.8, y1, -1.8)], .9, 3.6, rows=(1,), t=.05)
    k.beam('c8604a', (0, 10.4, 0), (0, 13.2, 0), .07, .07)
    k.pop()


EDGE = ((-33, 1.5, 12.5), (-28, 6, 14.2), (-22.5, 7.5, 14.8), (-17, 9.5, 16.5), (-12, WALL, 21), (-6.5, WALL, 26), (0, WALL, 28.2),
        (6, WALL, 27.8), (12, WALL, 24.8), (18, WALL, 22.6), (23, WALL, 22.4), (25, 12.9, 28), (29, 9.4, 27), (33, 6, 25), (39.5, 5, 20.5))


def square(k):
    """Lower square, the half round steps, the plinth ring and the path to the round lookout."""
    n = 5
    rows = [[(a + (b - a) * i / n, z) for i in range(n + 1)] for z, a, b in EDGE]
    for p, q in zip(rows, rows[1:]):
        for i in range(n):
            c = [(x, court(x, z), z) for x, z in (q[i], q[i + 1], p[i + 1], p[i])]
            k.add('c2b8a8', c, [(0, 1, 2, 3)], vary=.05)
    side = [(b, court(b, z), z) for z, _, b in EDGE]
    side += [(5, court(5, 39.5), 39.5)]
    for i, (a, b) in enumerate(zip(side, side[1:])):
        out = [(p[0] + (3.4 if j < len(side) - 1 else 0), p[2] + (3 if j > len(side) - 3 else 0)) for j, p in ((i, a), (i + 1, b))]
        low = [(x, min(p[1] - .3, land(x, z) - .5), z) for (x, z), p in zip(out, (a, b))]
        k.add('5a5f3c' if i % 3 else '625d41', [a, b, low[1], low[0]], [(3, 2, 1), (3, 1, 0)], vary=.1)
        k.beam('a8a194', (a[0], a[1] + .1, a[2]), (b[0], b[1] + .1, b[2]), .4, .3, ends=False)
    k.rail('8f999b', [(x - .15, y + .2, z) for x, y, z in side[4:]], 1.05, 2.2, rows=(1, .7, .4), t=.05)
    west = [(b, court(b, z), z) for z, b, _ in EDGE[11:]]
    for a, b in zip(west, west[1:]):
        k.add('9f988b', [a, b, (b[0], b[1] - 4.5, b[2]), (a[0], a[1] - 4.5, a[2])], [(0, 1, 2, 3)])
    # Half round steps against the wall: a dark band, a pale one, then seven risers.
    cz, foot = 2.1, -.9
    ring(k, '66635e', WALL + .2, cz, 9.6, 11.6, court(20, 0) + .02, 30, -1.42, 1.42)
    ring(k, 'd8cdb6', WALL + .2, cz, 8.4, 9.6, foot + .02, 24, -1.5, 1.5)
    for i in range(7):
        r, y = 8.4 - .55 * i, foot + .16 * i
        top = 3.2 if i < 6 else 0
        riser(k, 'aaa69b', WALL + .2, cz, r, y, y + .16, 22, -pi / 2, pi / 2)
        ring(k, 'cfcabd', WALL + .2, cz, r - .57 if i < 6 else top, r, y + .16, 22, -pi / 2, pi / 2, vary=.05)
    # Low round plinth of the southern square, left empty.
    px, pz = 15.2, 30
    y = court(px, pz)
    k.lathe('3b3f41', px, pz, [(y - .1, 4.7), (y + .38, 4.7), (y + .38, 4.1)], 30, caps=(False, False), smooth=False)
    k.lathe('b9ad9b', px, pz, [(y + .36, 4.1), (y + .37, 2.6)], 30, caps=(False, False), smooth=False)
    k.lathe('4a4e50', px, pz, [(y + .36, 2.6), (y + .5, 2.6), (y + .5, 2.2)], 30, caps=(False, False), smooth=False)
    k.lathe('b9ad9b', px, pz, [(y + .49, 2.2), (y + .5, .1)], 30, caps=(False, True), smooth=False)
    # Black steel frames along the picture wall, granite seats.
    for i in range(3):
        z = 9.2 + 2.5 * i
        y = court(15, z)
        for a in (13.9, 17.3):
            for b in (z, z + 1.7):
                k.box('23282b', a, y - .2, b, .28, 2.9, .28)
            k.box('23282b', a, y + 2.6, z + .85, .26, .26, 2)
        for b in (z, z + 1.7):
            k.box('23282b', 15.6, y + 2.62, b, 3.7, .24, .26, bottom=True)
        k.box('7fa3a0', 15.6, y + .3, z + .85, .06, 2, 1.5)
    for x, z in ((20.6, 21.5), (20.2, 24.5), (25, -3), (25.4, 6)):
        y = court(x, z)
        k.box('8b8780', x, y - .1, z, 1, .3, 2)
        k.box('b8b2a6', x, y + .2, z, 1.1, .22, 2.1)
    # Round lookout pad north of the building, laid on the slope.
    lie = lambda x, z: land(x, z) + .14
    ring(k, '6d675e', 1.2, -23.5, 5.6, 7.4, lie, 32)
    for r0, r1, color in ((3.7, 5.6, 'c4b9aa'), (1.8, 3.7, 'bdb2a2'), (.05, 1.8, 'c9bfb1')):
        ring(k, color, 1.2, -23.5, r0, r1, lie, 32)
    for x, z in ((26, -8), (25.8, 10), (22.6, 36), (13.2, -24)):
        y = court(x, z)
        k.tube('4b555a', [(x, y, z), (x, y + 4, z)], .06, 6)
        k.lathe('ffe2ae', x, z, [(y + 4, .1), (y + 4.15, .24), (y + 4.35, .24), (y + 4.5, .08)], 8, glow=True)


TURN = pi / 2  # placement yaw: the front looks east over the square; the parts are laid out in map directions


def build():
    k = Kit('donghae-mukho-lighthouse')
    k.push(yaw=-TURN)
    lighthouse(k)
    terrace(k)
    houses(k)
    square(k)
    k.pop()
    return k


if __name__ == '__main__':
    kit = build()
    print(kit.tris())
    kit.export()
