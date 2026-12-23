"""Memorial Tower of the Seoul National Cemetery (국립서울현충원 현충탑), Dongjak-gu, 37.500865, 126.972732.

Run: python scripts/blender/gen_hero_hyeonchungtap.py -- /tmp/out/hyeonchungtap.glb   (without -- : compress and replace)

What is known, and from where
  - Height 31 m, completed 30 September 1967; in front of it an altar of polished black stone (오석) slabs with
    an incense burner (향로) and an incense-box stand (향합대):  Seoul National Cemetery, mpva.go.kr/snmb (key=2169).
  - It guards the dead "in the four directions, east, west, south and north" (mediahub.seoul.go.kr/archives/2011373),
    the reason given for its cross-shaped (十) plan.
  - Patriots' statue (애국투사상) on the left and heroes' statue (호국영웅상) on the right; a hall of tablets
    inside the tower:  Encyclopedia of Korean Culture, E0006262.
  - Three-line dedication 여기는 민족의 얼이 서린 곳 ...: general knowledge, also repeated on the Seongnam
    memorial tower (ktriptips.com/kor/tourspot/3032801). That it sits on the front of the altar is an estimate.
  - Horseshoe plan of the walls: OpenStreetMap footprint, as in the first version of this model.
ESTIMATES (no drawing or free photograph was available): curve and thickness of the four fins, all wall heights and
  panel divisions, five figures to a group and their poses, position of the bronze door, steps, lanterns, planting.
The former 43 m height, central obelisk, eternal flame, crest and roofed colonnade had no source and are gone.

Frame: local -Z is the ceremonial front (landmarks-meta ry = -0.64), terrace y = 3.25, skirt to y = -5.5.
Five meshes, one 512 px granite picture painted below; colours are vertex colours.
"""
import math
import os
import sys
import tempfile

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

FONT = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
Y0 = 3.25                       # memorial terrace
TOP = Y0 + 31.0
PURE, WARM, CORN = 0xe9e7e0, 0xdedad2, 0xe8e5de
PAVE, STEP, MID, SKIRT = 0xb9b5ac, 0xc9c5bc, 0xa39f96, 0x85837e
BLACK, HEDGE, SOIL = 0x24262a, 0x3d5636, 0x5c5243
BRONZE, BRONZE_D, INLAY = 0x7d765b, 0x5f5a46, 0xc9bd9c
LAMP = 0xd9c7a0
TU, TV = 4.8, 2.4               # metres covered by the granite picture
PLAIN = (.125, .125)            # middle of a block


def lin(h, k=1.0):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(min(1., k * (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)) for v in c) + (1.,)


def granite():
    """512 x 512: four courses of eight-block ashlar, thin joints, faint speckle. Light, so vertex colours rule."""
    rng = np.random.default_rng(1967)
    S = 512
    a = np.zeros((S, S)) + .93
    for r in range(4):
        y0, y1 = r * 128, (r + 1) * 128
        off = 64 * (r % 2)
        for b in range(4):
            xs = (np.arange(128) + b * 128 + off) % S
            a[y0:y1, xs] *= 1 + rng.uniform(-.03, .03)
        a[y0:y0 + 3] *= .72; a[y0 + 3:y0 + 5] *= 1.03
        for b in range(4):
            x = b * 128 + off
            a[y0:y1, x % S] *= .74
    n = rng.normal(0, 1, (S, S)); n = (n + np.roll(n, 1, 0) + np.roll(n, 1, 1)) / 3
    a *= 1 + .022 * n
    big = rng.normal(0, 1, (8, 8)); big = np.kron(big, np.ones((64, 64)))
    for _ in range(3):
        for ax in (0, 1): big = sum(np.roll(big, k, ax) for k in range(-24, 25, 4)) / 13
    a *= 1 + .022 * big
    px = np.ones((S, S, 4), np.float32)
    for k, t in enumerate((1., .995, .98)): px[..., k] = np.clip(a * t, 0, 1)
    im = bpy.data.images.new('memorial-granite', S, S, alpha=False)
    im.pixels.foreach_set(px.ravel())
    im.scale(360, 360)   # shipped smaller: with Sayuksinmyo next door the pair stays under 2 MB of video memory
    im.filepath_raw = os.path.join(tempfile.mkdtemp(), 'memorial-granite.png'); im.file_format = 'PNG'; im.save()
    return im


class Part:
    def __init__(self, name, rough, metal, tex=False, glow=None, power=0.):
        self.name, self.rough, self.metal, self.tex, self.glow, self.power = name, rough, metal, tex, glow, power
        self.v, self.f, self.c, self.uv, self.sm = [], [], [], [], []

    def poly(self, pts, col, hint, uv=None, k=1.0, smooth=False):
        pts = [tuple(map(float, p)) for p in pts]
        n = np.zeros(3)
        for i in range(1, len(pts) - 1):
            n += np.cross(np.subtract(pts[i], pts[0]), np.subtract(pts[i + 1], pts[0]))
        if np.linalg.norm(n) < 1e-9: return
        if np.dot(n, hint) < 0:
            pts = pts[::-1]; n = -n
            if isinstance(uv, list): uv = uv[::-1]
        if uv is None:                                        # world-scale masonry, by dominant direction
            if abs(n[1]) > .75 * np.linalg.norm(n): uv = [(p[0] / TU, p[2] / TV) for p in pts]
            else:
                h = math.hypot(n[0], n[2]); t = (n[2] / h, -n[0] / h)
                uv = [((p[0] * t[0] + p[2] * t[1]) / TU, (p[1] - Y0) / TV) for p in pts]
        elif uv == 'plain': uv = [PLAIN] * len(pts)
        b = len(self.v)
        self.v += pts; self.f.append(tuple(range(b, b + len(pts)))); self.sm.append(smooth)
        self.c += [lin(col, k)] * len(pts); self.uv += uv

    def box(self, x0, x1, y0, y1, z0, z1, col, uv=None, top=True, bot=False, skip='', topcol=None):
        P = lambda x, y, z: (x, y, z)
        for key, q, h in (('s', [(x0, z1), (x1, z1)], (0, 0, 1)), ('n', [(x0, z0), (x1, z0)], (0, 0, -1)),
                          ('e', [(x1, z0), (x1, z1)], (1, 0, 0)), ('w', [(x0, z0), (x0, z1)], (-1, 0, 0))):
            if key in skip: continue
            (a, b), (c, d) = q
            self.poly([P(a, y0, b), P(c, y0, d), P(c, y1, d), P(a, y1, b)], col, h, uv)
        if top: self.poly([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], topcol or col, (0, 1, 0), uv)
        if bot: self.poly([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], col, (0, -1, 0), uv, .8)

    def ring(self, cx, cz, prof, n, col, a0=0., a1=math.tau, uv=None, cap=True, smooth=False, inward=False):
        """Turned wall from (radius, y) pairs over an angle range."""
        s = -1 if inward else 1
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            for i in range(n):
                p, q = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
                m = (p + q) / 2
                pt = lambda r, y, a: (cx + r * math.cos(a), y, cz + r * math.sin(a))
                w = uv
                if uv is None and abs(y1 - y0) > .01:
                    R = max(r0, r1); w = [(p * R / TU, (y0 - Y0) / TV), (q * R / TU, (y0 - Y0) / TV), (q * R / TU, (y1 - Y0) / TV), (p * R / TU, (y1 - Y0) / TV)]
                flat = r1 - r0
                hint = (s * math.cos(m) * abs(y1 - y0), -flat * (1 if y1 >= y0 else -1) * s, s * math.sin(m) * abs(y1 - y0))
                if abs(y1 - y0) < 1e-6: hint = (0, 1 if (flat < 0) != inward else -1, 0)
                self.poly([pt(r0, y0, p), pt(r0, y0, q), pt(r1, y1, q), pt(r1, y1, p)], col, hint, w, smooth=smooth)
        if cap:
            r, y = prof[-1]
            self.poly([(cx + r * math.cos(a0 + (a1 - a0) * i / n), y, cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + (a1 - a0 < 6.28))],
                      col, (0, 1, 0), uv)

    def tube(self, path, radii, col, n=6, caps=True, flat=1.0):
        """Swept limb. radii: per point; flat squeezes the section front to back."""
        P = [np.array(p, float) for p in path]; rings = []
        for i, p in enumerate(P):
            d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9
            if i == 0: a = np.cross((0, 0, 1.) if abs(d[2]) < .9 else (0, 1., 0), d)
            else: a = a - d * np.dot(a, d)                    # carry the frame along, so the limb never twists
            a = a / np.linalg.norm(a); b = np.cross(d, a)
            rings.append([p + radii[i] * (math.cos(math.tau * k / n) * a + flat * math.sin(math.tau * k / n) * b) for k in range(n)])
        for i in range(len(P) - 1):
            mid = (P[i] + P[i + 1]) / 2
            for k in range(n):
                q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]]
                self.poly(q, col, sum(q) / 4 - mid, 'plain', smooth=True)
        if caps:
            self.poly(rings[0], col, P[0] - P[1], 'plain'); self.poly(rings[-1], col, P[-1] - P[-2], 'plain')

    def emit(self, img):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([(x, -z, y) for x, y, z in self.v], [], self.f); me.update()
        li = np.zeros(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
        me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER').data.foreach_set('color', np.array(self.c, np.float32)[li].ravel())
        if self.tex: me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(self.uv, np.float32)[li].ravel())
        me.polygons.foreach_set('use_smooth', self.sm)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0015)
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        m = bpy.data.materials.new(self.name); m.use_nodes = True; m.use_backface_culling = True
        nt = m.node_tree; b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = self.rough; b.inputs['Metallic'].default_value = self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
        if self.tex:
            tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.
            nt.links.new(tx.outputs['Color'], mx.inputs[6]); nt.links.new(vc.outputs['Color'], mx.inputs[7])
            nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        else: nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
        if self.glow:
            b.inputs['Emission Color'].default_value = (*self.glow, 1.); b.inputs['Emission Strength'].default_value = self.power
        me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(ob)
        print(f'  {self.name}: {len(me.polygons)} tris')
        return len(me.polygons)


def lettering(part, lines, cx, y_top, z, size, lead, col):
    """Flat inlaid letters on a face that looks to -Z."""
    for i, t in enumerate(lines):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.size = size; cu.align_x = 'CENTER'; cu.resolution_u = 1
        cu.font = bpy.data.fonts.load(FONT, check_existing=True)
        ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        for f in me.polygons:
            part.poly([(cx - me.vertices[k].co.x, y_top - lead * i + me.vertices[k].co.y, z) for k in f.vertices], col, (0, 0, -1), 'plain')
        bpy.data.objects.remove(ob)


# ── terraces ────────────────────────────────────────────────────────────────
def balustrade(st, x, z0, z1, y):
    n = round((z1 - z0) / 2.3)
    st.box(x - .3, x + .3, y, y + .22, z0, z1, MID)
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        st.box(x - .27, x + .27, y + .22, y + 1.12, z - .27, z + .27, WARM, 'plain', top=False)
        st.box(x - .33, x + .33, y + 1.12, y + 1.26, z - .33, z + .33, CORN, 'plain', bot=True)
        if i < n:
            a, b = z + .27, z + (z1 - z0) / n - .27
            st.box(x - .1, x + .1, y + .22, y + .72, a, b, WARM, 'plain', skip='ns')
            st.box(x - .2, x + .2, y + .82, y + 1.02, a, b, CORN, 'plain', skip='ns', bot=True)
            m = (a + b) / 2
            st.box(x - .12, x + .12, y + .72, y + .82, m - .16, m + .16, WARM, 'plain', top=False)


def lantern(st, br, fl, x, y, z):
    st.box(x - .5, x + .5, y, y + .18, z - .5, z + .5, MID, 'plain')
    st.box(x - .3, x + .3, y + .18, y + 1.2, z - .3, z + .3, WARM, 'plain', top=False)
    st.box(x - .42, x + .42, y + 1.2, y + 1.36, z - .42, z + .42, CORN, 'plain', bot=True)
    fl.box(x - .24, x + .24, y + 1.36, y + 1.9, z - .24, z + .24, LAMP, 'plain', top=False)
    for a in (-1, 1):
        for b in (-1, 1): br.box(x + a * .28 - .04, x + a * .28 + .04, y + 1.36, y + 1.9, z + b * .28 - .04, z + b * .28 + .04, BRONZE_D, top=False)
    st.box(x - .46, x + .46, y + 1.9, y + 2.0, z - .46, z + .46, CORN, 'plain', top=False, bot=True)
    h = [(-.46, -.46), (.46, -.46), (.46, .46), (-.46, .46)]
    for i in range(4):
        a, b = h[i], h[(i + 1) % 4]
        st.poly([(x + a[0], y + 2., z + a[1]), (x + b[0], y + 2., z + b[1]), (x, y + 2.3, z)], CORN, (a[0] + b[0], .8, a[1] + b[1]), 'plain')


def flight(pl, st, w, z_front, z_back, y0, y1, n, foot):
    """Steps climbing toward +Z between solid cheek walls."""
    t, r = (z_back - z_front) / n, (y1 - y0) / n
    for i in range(n):
        z = z_front + i * t; y = y0 + (i + 1) * r
        pl.poly([(-w, y - r, z), (w, y - r, z), (w, y, z), (-w, y, z)], STEP, (0, 0, -1), 'plain', .82)
        pl.poly([(-w, y, z), (w, y, z), (w, y, z + t), (-w, y, z + t)], STEP, (0, 1, 0), [(-w / 2.4, .02), (w / 2.4, .02), (w / 2.4, .235), (-w / 2.4, .235)])
    for s in (-1, 1):
        a, b = sorted((s * w, s * (w + .7)))
        side = [(z_front - .25, foot), (z_back + .3, foot), (z_back + .3, y1 + .28), (z_front + .5, y0 + .5), (z_front - .25, y0 + .5)]
        for x, h in ((a, -1), (b, 1)): st.poly([(x, y, z) for z, y in side], WARM, (h, 0, 0), k=.95)
        for (z, y), (Z, Y), h in ((side[2], side[3], (0, 1, -.3)), (side[3], side[4], (0, 1, 0)), (side[4], side[0], (0, 0, -1)), (side[1], side[2], (0, 0, 1))):
            st.poly([(a, y, z), (b, y, z), (b, Y, Z), (a, Y, Z)], CORN, h, 'plain')


def terraces(st, pl, br, fl):
    # memorial terrace: rear half round, middle, two wings; then the two front courts
    c = -4.5
    pl.ring(0, c, [(22.8, -5.5), (22.8, 2.95)], 40, SKIRT, -.25, math.pi + .25, cap=False)
    pl.ring(0, c, [(22.95, 2.95), (22.95, Y0)], 40, STEP, -.25, math.pi + .25, 'plain', cap=False)
    pl.ring(0, c, [(22.8, 2.95), (22.95, 2.95)], 40, STEP, -.25, math.pi + .25, 'plain', cap=False)
    n = 40; arc = [(22.95 * math.cos(math.pi * i / n), Y0, c + 22.95 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pl.poly(arc, PAVE, (0, 1, 0))
    pl.box(-24, 24, -5.5, 2.95, -17.6, c, SKIRT, top=False, skip='s')
    pl.box(-24.1, 24.1, 2.95, Y0, -17.75, c, STEP, 'plain', top=False, skip='s', bot=True)
    pl.poly([(-24.1, Y0, -17.75), (24.1, Y0, -17.75), (24.1, Y0, c), (-24.1, Y0, c)], PAVE, (0, 1, 0))
    for s in (-1, 1):
        a, b = sorted((s * 17.55, s * 27.3))
        pl.box(a, b, -5.5, 3.0, -17.35, 2.15, SKIRT, top=False)
        pl.box(a, b, 3.0, Y0 + .16, -17.35, 2.15, STEP, 'plain')
    for w, y, z0, z1 in ((20.4, 2.35, -27.5, -17.6), (16.9, 1.55, -37.2, -27.5)):
        pl.box(-w, w, -5.5, y - .22, z0 + .1, z1, SKIRT, top=False, skip='s')
        pl.box(-w - .1, w + .1, y - .22, y, z0, z1, STEP, 'plain', top=False, skip='s', bot=True)
        pl.poly([(-w - .1, y, z0), (w + .1, y, z0), (w + .1, y, z1), (-w - .1, y, z1)], PAVE, (0, 1, 0))
        # darker granite bands frame the ceremonial axis
        for x in (-7.2, 7.2): pl.box(x - .3, x + .3, y, y + .012, z0 + .05, z1 - .1, MID, 'plain', skip='nsew')
    flight(pl, st, 8.2, -19.2, -17.75, 2.35, Y0, 5, 2.2)
    flight(pl, st, 9.0, -28.95, -27.5, 1.55, 2.35, 5, 1.3)
    flight(pl, st, 9.3, -39.6, -37.2, -.25, 1.55, 10, -2.)
    for s in (-1, 1):
        balustrade(st, s * 19.9, -27.1, -18.0, 2.35)
        balustrade(st, s * 16.4, -36.8, -27.9, 1.55)
        for x, y, z in ((10.6, 2.35, -20.4), (11.4, 1.55, -30.2), (11.4, 1.55, -36.2)): lantern(st, br, fl, s * x, y, z)
        # clipped yew behind the lower balustrade, in a stone kerb
        a, b = sorted((s * 13.4, s * 15.9))
        pl.box(a, b, 1.55, 1.8, -36.4, -28.6, MID, 'plain', topcol=SOIL)
        hedge(pl, a + .2, b - .2, 1.8, 2.45, -36.2, -28.8)


def hedge(pl, x0, x1, y0, y1, z0, z1):
    n = max(1, round(max(z1 - z0, x1 - x0) / 1.3)); rng = np.random.default_rng(int(abs(x0 * 10)))
    along_z = z1 - z0 >= x1 - x0; b = .14
    for i in range(n):
        k = rng.uniform(.82, 1.12); t0, t1 = i / n, (i + 1) / n; h = y1 + rng.uniform(-.03, .03)
        if along_z: X0, X1, Z0, Z1 = x0, x1, z0 + (z1 - z0) * t0, z0 + (z1 - z0) * t1
        else: X0, X1, Z0, Z1 = x0 + (x1 - x0) * t0, x0 + (x1 - x0) * t1, z0, z1
        lo = [(X0, Z0), (X1, Z0), (X1, Z1), (X0, Z1)]; hi = [(X0 + b, Z0 + b), (X1 - b, Z0 + b), (X1 - b, Z1 - b), (X0 + b, Z1 - b)]
        cx, cz = (X0 + X1) / 2, (Z0 + Z1) / 2
        for j in range(4):
            p, q, P, Q = lo[j], lo[(j + 1) % 4], hi[j], hi[(j + 1) % 4]
            o = ((p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz)
            pl.poly([(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], h - .15, q[1]), (p[0], h - .15, p[1])], HEDGE, o, 'plain', k)
            pl.poly([(p[0], h - .15, p[1]), (q[0], h - .15, q[1]), (Q[0], h, Q[1]), (P[0], h, P[1])], HEDGE, (o[0], .6, o[2]), 'plain', k * 1.15)
        pl.poly([(p[0], h, p[1]) for p in hi], HEDGE, (0, 1, 0), 'plain', k * 1.3)


# ── tower ───────────────────────────────────────────────────────────────────
def tower(st, pl, br, up):
    # two shallow steps carry the cross; they fill the collider of the landmark
    pl.box(-11.2, 11.2, Y0, Y0 + .16, -10.4, 11.2, STEP)
    pl.box(-10.85, 10.85, Y0 + .16, Y0 + .32, -10.15, 10.85, STEP)
    y0 = Y0 + .32
    # tablet hall between the fins
    a8 = [math.radians(22.5 + 45 * i) for i in range(8)]
    st.ring(0, .2, [(7.3, y0), (7.3, y0 + .7), (7.1, y0 + .8), (6.95, 6.5)], 32, WARM, cap=False)
    st.ring(0, .2, [(6.95, 6.5), (7.15, 6.5), (7.15, 6.9), (6.8, 7.02), (2.6, 7.3)], 32, CORN, uv='plain', cap=False)
    # four fins: hollow-curved outer edges, each split by a deep groove
    ts = [0, .025, .05, .08, .115, .155, .2, .26, .33, .42, .52, .64, .78, .9, 1.]
    H = TOP - y0
    for q in range(4):
        d = (math.cos(q * math.pi / 2), math.sin(q * math.pi / 2)); e = (-d[1], d[0])
        d, e = tuple(map(round, d)), tuple(map(round, e))
        wide, c = ((7.3, 3.3) if q % 2 == 0 else (6.7, 3.1))
        zoff = .3 if q == 1 else 0

        def sec(t):
            R = c + (wide + zoff) * (1 - t) ** 2.7; h = 1.3 + 1.05 * (1 - t) ** 1.8; g = .3 + .2 * (1 - t); dp = .5 + .25 * (1 - t)
            return [(1.3 + 1.05 * (1 - t) ** 1.8, h), (R, h), (R, g), (R - dp, g), (R - dp, -g), (R, -g), (R, -h), (h, -h)]
        P = lambda r, s, y: (d[0] * r + e[0] * s, y, d[1] * r + e[1] * s)
        run = 0.
        for t0, t1 in zip(ts, ts[1:]):
            A, B = sec(t0), sec(t1); ya, yb = y0 + H * t0, y0 + H * t1
            step = math.hypot(yb - ya, A[1][0] - B[1][0])
            for i, h in enumerate(((0, 1), (1, 0), (0, -1), (1, 0), (0, 1), (1, 0), (0, -1))):
                (r0, s0), (r1, s1), (R1, S1), (R0, S0) = A[i], A[i + 1], B[i + 1], B[i]
                hint = (d[0] * h[0] + e[0] * h[1], .02, d[1] * h[0] + e[1] * h[1])
                if h[0]:
                    uv = [(s0 / TU, run / TV), (s1 / TU, run / TV), (S1 / TU, (run + step) / TV), (S0 / TU, (run + step) / TV)]
                    col, part = PURE, st
                    if i == 3: col = CORN; uv = 'plain'; part = up if t0 >= .025 else st
                else:
                    uv = [(r0 / TU, (ya - Y0) / TV), (r1 / TU, (ya - Y0) / TV), (R1 / TU, (yb - Y0) / TV), (R0 / TU, (yb - Y0) / TV)]
                    col, part = PURE, st
                    if i in (2, 4): col = MID; uv = 'plain'
                part.poly([P(r0, s0, ya), P(r1, s1, ya), P(R1, S1, yb), P(R0, S0, yb)], col, hint, uv)
            run += step
        T = sec(1)
        st.poly([P(r, s, TOP) for r, s in (T[0], T[1], T[2], T[3], T[4], T[5], T[6], T[7])], CORN, (0, 1, 0), 'plain')
        # socle of the fin
        for a, b in ((2.6, 10.45 + (0 if q % 2 == 0 else -.35 + zoff)),):
            x0, z0 = min(P(a, -2.6, 0)[0], P(b, 2.6, 0)[0]), min(P(a, -2.6, 0)[2], P(b, 2.6, 0)[2])
            x1, z1 = max(P(a, -2.6, 0)[0], P(b, 2.6, 0)[0]), max(P(a, -2.6, 0)[2], P(b, 2.6, 0)[2])
            foot = sec(.025)[1][0]
            # low blocks either side of the groove stop short of the curve, so nothing pokes through it
            st.box(x0, x1, y0, y0 + .28, z0, z1, MID, 'plain')
    st.poly([(-1.3, TOP, -1.3), (1.3, TOP, -1.3), (1.3, TOP, 1.3), (-1.3, TOP, 1.3)], CORN, (0, 1, 0), 'plain')
    # planting in the four corners
    for q in range(4):
        a0 = q * math.pi / 2 + .36; a1 = a0 + math.pi / 2 - .72
        pl.ring(0, .2, [(10.35, y0), (10.35, y0 + .3), (10.1, y0 + .3), (10.1, y0 + .2)], 8, MID, a0, a1, 'plain', cap=False)
        pl.ring(0, .2, [(10.05, y0 + .1), (10.05, y0 + .8), (9.9, y0 + .95), (7.15, y0 + 1.0)], 8, HEDGE, a0, a1, 'plain', cap=False)
        for a in (a0, a1):
            u = (math.cos(a), math.sin(a)); s = 1 if a == a1 else -1
            pl.poly([(u[0] * r, y, .2 + u[1] * r) for r, y in ((7.15, y0), (10.05, y0), (10.05, y0 + .8), (9.9, y0 + .95), (7.15, y0 + 1.0))], HEDGE, (-u[1] * s, 0, u[0] * s), 'plain')
    # door to the tablet hall, on the rear fin
    zf = 10.9
    for a, b in ((-2.35, -1.35), (1.35, 2.35)): st.box(a, b, y0, y0 + 3.3, 6.5, zf, WARM, top=False)
    st.box(-1.35, 1.35, y0 + 2.75, y0 + 3.3, 6.5, zf, WARM, top=False, skip='ew', bot=True)
    st.box(-2.55, 2.55, y0 + 3.3, y0 + 3.62, 6.3, zf + .2, CORN, 'plain', bot=True)
    zd = zf - .55
    br.poly([(-1.35, y0, zd), (1.35, y0, zd), (1.35, y0 + 2.75, zd), (-1.35, y0 + 2.75, zd)], BRONZE_D, (0, 0, 1))
    for s in (-1, 1):
        x0, x1 = sorted((s * .03, s * 1.31))
        for a, b in ((.12, .95), (1.07, 1.75), (1.87, 2.6)):
            br.box(x0 + .12, x1 - .1, y0 + a, y0 + b, zd, zd + .06, BRONZE, skip='n')
        br.tube([(s * .1, y0 + 1.0, zd + .14), (s * .1, y0 + 1.6, zd + .14)], [.03, .03], INLAY)
    up.box(-1.2, 1.2, y0 + 2.66, y0 + 2.75, zd + .05, zd + .3, CORN, 'plain', top=False, bot=True)


# ── altar ───────────────────────────────────────────────────────────────────
def altar(st, pl, br, fl):
    for w, z0, z1, y in ((5.9, -16.3, -10.4, .15), (5.4, -15.9, -10.4, .30)):
        pl.box(-w, w, Y0 + y - .15, Y0 + y, z0, z1, STEP, skip='s')
    y = Y0 + .3; z0, z1 = -13.5, -11.7
    pl.box(-3.1, 3.1, y, y + .18, z0 - .12, z1 + .12, MID, 'plain')
    st_ = pl
    st_.box(-2.85, 2.85, y + .18, y + 1.12, z0, z1, BLACK, 'plain', top=False)
    st_.box(-3.05, 3.05, y + 1.12, y + 1.3, z0 - .16, z1 + .16, BLACK, 'plain', bot=True)
    lettering(st, ['여기는 민족의 얼이 서린 곳', '조국과 함께 영원히 가는 이들', '해와 달이 이 언덕을 보호하리라'], 0, y + .87, z0 - .008, .245, .285, INLAY)
    # incense burner on its stand, box stand beside it
    zc = -14.75
    pl.box(-.5, .5, y, y + .5, zc - .42, zc + .42, BLACK, 'plain')
    b = y + .5
    for i in range(3):
        a = math.tau * i / 3 - math.pi / 2
        br.tube([(.2 * math.cos(a), b + .26, zc + .2 * math.sin(a)), (.3 * math.cos(a), b + .14, zc + .3 * math.sin(a)), (.26 * math.cos(a), b, zc + .26 * math.sin(a))], [.07, .055, .05], BRONZE)
    prof = [(.12, b + .18), (.3, b + .25), (.38, b + .4), (.33, b + .54), (.38, b + .6), (.33, b + .6)]
    br.ring(0, zc, prof, 14, BRONZE, cap=False, smooth=True)
    pl.ring(0, zc, [(.33, b + .56)], 14, 0x8f8a80, uv='plain')
    fl.ring(0, zc, [(.08, b + .562), (.05, b + .59)], 6, 0x9a7a5a, uv='plain')
    for s in (-1, 1):
        br.tube([(s * .36, b + .5, zc), (s * .5, b + .6, zc), (s * .46, b + .78, zc)], [.035, .035, .03], BRONZE, 5)
    pl.box(.95, 1.6, y, y + .72, zc - .3, zc + .3, BLACK, 'plain')
    br.box(1.12, 1.43, y + .72, y + .86, zc - .13, zc + .13, BRONZE)


# ── walls ───────────────────────────────────────────────────────────────────
def panel_run(st, a, b, y0, y1, out, bays, recess=.12):
    """Ashlar wall face from a to b (x, z) with sunk panels between piers."""
    L = math.dist(a, b); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (out[0], out[1])
    P = lambda s, y, k=0.: (a[0] + d[0] * s - n[0] * k, y, a[1] + d[1] * s - n[1] * k)
    o = (n[0], 0, n[1]); w = L / bays; p = min(.34, w * .13); ya, yb = y0 + .75, y1 - .55
    st.poly([P(0, y0), P(L, y0), P(L, ya), P(0, ya)], WARM, o, k=.93)
    st.poly([P(0, yb), P(L, yb), P(L, y1), P(0, y1)], PURE, o)
    for i in range(bays):
        s0, s1 = i * w + p, (i + 1) * w - p
        for u, v in ((i * w, s0), (s1, (i + 1) * w)): st.poly([P(u, ya), P(v, ya), P(v, yb), P(u, yb)], PURE, o)
        st.poly([P(s0, ya, recess), P(s1, ya, recess), P(s1, yb, recess), P(s0, yb, recess)], WARM, o, k=.9)
        for s, h in ((s0, 1), (s1, -1)):
            st.poly([P(s, ya), P(s, ya, recess), P(s, yb, recess), P(s, yb)], MID, (d[0] * h, 0, d[1] * h), 'plain')
        st.poly([P(s0, ya), P(s1, ya), P(s1, ya, recess), P(s0, ya, recess)], CORN, (0, 1, 0), 'plain')
        st.poly([P(s0, yb), P(s1, yb), P(s1, yb, recess), P(s0, yb, recess)], MID, (0, -1, 0), 'plain')


def walls(st, pl, br, up):
    y0, y1 = Y0 + .16, 8.8
    for s in (-1, 1):
        xi, xo, zf, zb = s * 18.0, s * 26.8, -13.4, 1.7
        panel_run(st, (xi, zf), (xo, zf), y0, y1, (0, -1), 3)
        panel_run(st, (xi, zb), (xo, zb), y0, y1, (0, 1), 3)
        panel_run(st, (xi, zf), (xi, zb), y0, y1, (-s, 0), 5)
        panel_run(st, (xo, zf), (xo, zb), y0, y1, (s, 0), 5)
        a, b = sorted((xi, xo))
        st.box(a - .32, b + .32, y1, y1 + .38, zf - .32, zb + .32, CORN, 'plain', bot=True)
        st.box(a + .1, b - .1, y1 + .38, y1 + .62, zf + .1, zb - .1, WARM, 'plain')
        # base for the bronze group, black stone band, lamp strip behind the figures
        pl.box(a, b, y0, y0 + .3, -17.1, zf, MID, 'plain')
        pl.box(a + .3, b - .3, y0 + .3, y0 + 1.25, -16.8, zf, BLACK, 'plain', top=False)
        pl.box(a + .2, b - .2, y0 + 1.25, y0 + 1.45, -16.9, zf, STEP, 'plain', bot=True)
        up.box(a + .9, b - .9, y0 + 1.45, y0 + 1.55, zf - .32, zf - .14, CORN, 'plain')
    # curved rear wall in flat bays, hedge in front of it
    c, n = -4.5, 20; g0 = math.asin((1.7 - c) / 20.6); g1 = math.pi - g0; yt = 8.3
    pt = lambda r, i: (r * math.cos(g0 + (g1 - g0) * i / n), c + r * math.sin(g0 + (g1 - g0) * i / n))
    for i in range(n):
        m = g0 + (g1 - g0) * (i + .5) / n; o = (math.cos(m), math.sin(m))
        panel_run(st, pt(21.4, i), pt(21.4, i + 1), Y0, yt, o, 1)
        panel_run(st, pt(19.6, i), pt(19.6, i + 1), Y0, yt, (-o[0], -o[1]), 1)
        q = [pt(19.3, i), pt(19.3, i + 1), pt(21.7, i + 1), pt(21.7, i)]
        st.poly([(x, yt + .34, z) for x, z in q], CORN, (0, 1, 0), 'plain')
        st.poly([(x, yt, z) for x, z in q], CORN, (0, -1, 0), 'plain', .8)
        for (p0, p1, k) in ((q[0], q[1], -1), (q[2], q[3], 1)):
            st.poly([(p0[0], yt, p0[1]), (p1[0], yt, p1[1]), (p1[0], yt + .34, p1[1]), (p0[0], yt + .34, p0[1])], CORN, (k * o[0], 0, k * o[1]), 'plain')
        # lamp line tucked under the coping
        u, v, U, V = pt(19.42, i), pt(19.42, i + 1), pt(19.55, i), pt(19.55, i + 1)
        up.poly([(u[0], yt - .13, u[1]), (v[0], yt - .13, v[1]), (V[0], yt - .13, V[1]), (U[0], yt - .13, U[1])], CORN, (0, -1, 0), 'plain')
        up.poly([(u[0], yt - .13, u[1]), (v[0], yt - .13, v[1]), (v[0], yt, v[1]), (u[0], yt, u[1])], CORN, (-o[0], 0, -o[1]), 'plain')
    h0, h1 = .42, math.pi - .42
    pl.ring(0, c, [(16.7, Y0 + .3), (16.7, Y0)], 24, MID, h0, h1, 'plain', cap=False, inward=True)
    pl.ring(0, c, [(17.0, Y0 + .3), (16.7, Y0 + .3)], 24, MID, h0, h1, 'plain', cap=False)
    pl.ring(0, c, [(17.0, Y0 + 1.0), (17.0, Y0 + .3)], 24, HEDGE, h0, h1, 'plain', cap=False, inward=True)
    pl.ring(0, c, [(18.9, Y0 + 1.2), (17.2, Y0 + 1.17), (17.0, Y0 + 1.0)], 24, HEDGE, h0, h1, 'plain', cap=False)
    pl.ring(0, c, [(18.9, Y0), (18.9, Y0 + 1.2)], 24, HEDGE, h0, h1, 'plain', cap=False)
    for a, s in ((h0, 1), (h1, -1)):
        u = (math.cos(a), math.sin(a))
        pl.poly([(u[0] * r, y, c + u[1] * r) for r, y in ((16.7, Y0), (18.9, Y0), (18.9, Y0 + 1.2), (17.2, Y0 + 1.17), (16.7, Y0 + .3))], HEDGE, (u[1] * s, 0, -u[0] * s), 'plain')


# ── bronze groups ───────────────────────────────────────────────────────────
def figure(br, x, y, z, k, kind, turn=0., lean=0., stride=.18, arms=((.3, -.1, .05), (.3, -.1, .05)), prop=None):
    """Standing figure 1.75 m x k, facing -Z. arms: hand position (out, up from the shoulder, forward)."""
    c, s = math.cos(turn), math.sin(turn)

    def W(p):
        a, h, f = p; f += lean * max(0, h - .9)
        a, f = a * c - f * s, a * s + f * c
        return (x + a * k, y + h * k, z - f * k)
    T = lambda pts, rad, col=BRONZE, n=6, flat=1.0: br.tube([W(p) for p in pts], [r * k for r in rad], col, n, flat=flat)
    coat = kind in ('coat', 'woman')
    for q, f in ((-1, stride), (1, -stride)):
        T([(q * .1, .92, 0), (q * .115, .5, f * .55 + .03), (q * .12, .09, f)], [.105, .08, .055 if coat else .066])
        T([(q * .12, .05, f - .09), (q * .125, .05, f + .18)], [.055, .04], BRONZE, 6)
    if coat:
        r = .33 if kind == 'woman' else .27
        T([(0, .28 if kind == 'coat' else .1, 0), (0, .62, .0), (0, .98, 0), (0, 1.12, 0)], [r, r * .88, .19, .175], n=9, flat=.8)
        T([(0, 1.08, 0), (0, 1.22, .02), (0, 1.34, .015), (0, 1.42, 0), (0, 1.49, 0)], [.175, .2, .205, .165, .07], n=11, flat=.78)
        for q in (-1, 1): T([(q * .06, 1.2, .14), (q * .16, .82, .2)], [.022, .03], BRONZE_D, 4)
    else:
        T([(0, .7, 0), (0, .86, 0), (0, 1.0, 0), (0, 1.2, .02), (0, 1.33, .015), (0, 1.42, 0), (0, 1.49, 0)], [.24, .205, .172, .2, .205, .165, .07], n=11, flat=.78)
        T([(0, .97, 0), (0, 1.03, 0)], [.186, .186], BRONZE_D, 11, .82)
        T([(0, 1.05, -.13), (0, 1.38, -.15)], [.13, .14], BRONZE_D, 6, .7)       # pack
    T([(0, 1.44, .01), (0, 1.55, .02)], [.055, .052])
    T([(0, 1.5, .03), (0, 1.555, .035), (0, 1.63, .03), (0, 1.7, .02), (0, 1.745, .01)], [.045, .078, .094, .083, .03], n=8, flat=1.1)
    T([(0, 1.62, .12), (0, 1.59, .145)], [.012, .02], n=4)
    if kind == 'soldier': T([(0, 1.655, .02), (0, 1.68, .02), (0, 1.76, .015), (0, 1.81, .01)], [.15, .122, .1, .03], BRONZE_D, 9, 1.12)
    elif kind == 'woman': T([(0, 1.6, -.09), (0, 1.55, -.13)], [.05, .035], BRONZE_D, 5)
    else: T([(0, 1.66, -.005), (0, 1.76, -.005)], [.102, .05], BRONZE_D, 8, 1.1)
    hands = []
    for q, (o, u, f) in zip((-1, 1), arms):
        sh = np.array((q * .215, 1.385, 0.)); hd = np.array((q * o, 1.385 + u, f))
        d = hd - sh; L = np.linalg.norm(d); reach = .56
        if L > reach: hd = sh + d * reach / L; L = reach
        bend = math.sqrt(max(0, (reach / 2) ** 2 - (L / 2) ** 2))
        el = (sh + hd) / 2 + bend * np.array((q * .55, -.6, -.5)) / 1.0
        r = (.08, .088, .07, .058, .046) if coat else (.075, .082, .062, .05, .043)
        T([(q * .1, 1.365, 0), (q * .19, 1.375, 0), tuple((sh + el) / 2), tuple(el), tuple(hd)], r)
        T([tuple(hd), tuple(hd + (hd - el) * .28)], [.045, .025], n=5)
        hands.append(hd)
    if prop == 'rifle':
        a, b = hands[0], hands[1]; d = (b - a) / (np.linalg.norm(b - a) + 1e-9)
        T([tuple(a - d * .42), tuple(a - d * .12)], [.05, .035], BRONZE_D, 4, .5); T([tuple(a - d * .12), tuple(b + d * .5)], [.028, .016], BRONZE_D, 5)
    if prop == 'flag':
        h = hands[1]; p0, p1 = h + np.array((0, -.75, .02)), h + np.array((.05, 1.0, -.1))
        T([tuple(p0), tuple(p1)], [.022, .018], BRONZE_D, 5)
        n = 6; top = p1 - np.array((0, .03, 0)); W2 = lambda i, v: W(tuple(top + np.array((1.0 * i / n, -.68 * v - .1 * (i / n) ** 1.5, .07 * math.sin(i * 1.5)))))
        for i in range(n):
            q = [W2(i, 0), W2(i + 1, 0), W2(i + 1, 1), W2(i, 1)]
            for h_ in ((0, 0, 1), (0, 0, -1)):
                br.poly([(a, b, c_ + h_[2] * .015) for a, b, c_ in q], BRONZE, h_, smooth=True)
    if prop == 'book': T([tuple(hands[0] + np.array((.02, -.02, .03))), tuple(hands[0] + np.array((.02, .2, .06)))], [.1, .1], BRONZE_D, 4, .35)


def groups(br):
    y = Y0 + .16 + 1.45
    for s in (-1, 1):
        cx = s * 22.4
        br.box(cx - 3.7, cx + 3.7, y, y + .16, -16.65, -14.2, BRONZE_D)
    y += .16
    # left as one faces the tower (+X): patriots
    X = 22.4
    figure(br, X, y, -15.7, 1.85, 'coat', 0, .08, .22, ((.3, .0, .4), (.3, .5, .1)), 'flag')
    figure(br, X + 1.35, y, -15.3, 1.72, 'woman', -.2, .03, .1, ((.25, .45, .2), (.3, -.35, .2)))
    figure(br, X - 1.4, y, -15.3, 1.76, 'coat', .25, .04, .16, ((.2, -.15, .4), (.3, -.45, .1)), 'book')
    figure(br, X + 2.6, y, -14.95, 1.74, 'coat', -.35, .02, .14, ((.35, -.5, .05), (.12, -.1, .35)))
    figure(br, X - 2.65, y, -14.95, 1.72, 'coat', .4, .05, .18, ((.35, .4, .15), (.3, -.45, .1)))
    # right: soldiers
    X = -22.4
    figure(br, X, y, -15.75, 1.85, 'soldier', .1, .12, .3, ((.32, .5, .15), (.34, -.45, .2)))
    figure(br, X + 1.4, y, -15.3, 1.74, 'soldier', -.25, .1, .24, ((.02, -.4, .3), (.12, -.1, .42)), 'rifle')
    figure(br, X - 1.4, y, -15.3, 1.76, 'soldier', .25, .1, .24, ((.05, -.42, .28), (.14, -.12, .42)), 'rifle')
    figure(br, X + 2.7, y, -14.95, 1.72, 'soldier', -.4, .04, .16, ((.1, -.38, .3), (.02, -.02, .36)), 'rifle')
    figure(br, X - 2.7, y, -14.95, 1.72, 'soldier', .4, .04, .16, ((.33, -.45, .1), (.3, -.2, .35)))


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    img = granite()
    st = Part('Granite_White', .78, 0., True)
    pl = Part('Granite_Plinth', .84, 0., True)
    br = Part('Bronze_Memorial', .55, .45)
    up = Part('Night_Glow_Uplight', .6, 0., glow=(1., .94, .8), power=1.1)
    fl = Part('Night_Glow_Flame', .4, 0., glow=(1., .6, .2), power=2.15)
    terraces(st, pl, br, fl); tower(st, pl, br, up); altar(st, pl, br, fl); walls(st, pl, br, up); groups(br)
    print('[hyeonchungtap]', sum(p.emit(img) for p in (st, pl, br, up, fl)), 'triangles')
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_normals=True,
                              export_materials='EXPORT', export_texcoords=True, export_image_format='JPEG', export_jpeg_quality=85,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)


if __name__ == '__main__':
    export_hero(build, 'hyeonchungtap')
