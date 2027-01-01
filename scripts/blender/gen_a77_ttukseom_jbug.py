"""
scripts/blender/gen_a77_ttukseom_jbug.py -- Blender headless hero generator (MIT License)

Ttukseom J-Bug (뚝섬 자벌레, Seoul Saenggak Maru, 2009), Gwangjin-gu, 37.530331, 127.065396, ry = 0.
A white caterpillar shaped tube of about 240 m: a narrow footbridge from the station that swells
into the hook shaped pavilion by the river.

Sources: footprint c_15_8 #38 of the city data (plan and place); Esri satellite pictures (view only):
white panelled shell, plan widths, two large oval windows on the river side, the small oval near the
ridge, the long recess by the head, the slanted glazed head, the curved stair in the court. Tall
things lean about 12 m to the west in that picture, so the footprint keeps its place.
Estimates: every height, cross section, panel grid, side windows of the footbridge, legs,
glazed ground floor and stair details.

Six vertex coloured primitives, no textures.
Usage: python scripts/blender/gen_a77_ttukseom_jbug.py -- /tmp/out/ttukseom-jbug.glb
Without a path it writes and compresses public/models/heroes/ttukseom-jbug.glb.
"""
import math
import os
import sys
import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, srgb_to_linear(r) * shade),
        min(1.0, srgb_to_linear(g) * shade),
        min(1.0, srgb_to_linear(b) * shade),
    )


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# Colours
SKIN_WHITE = 0xdedcd3
JOINT = 0x8f9190
WINDOW = 0x33474f
CONC_FOOT = 0x8a8882
DECK_GRANITE = 0xb5b0a5
DECK_STEP = 0xcac6bc
DAY_CYAN_LED = 0x7f979f


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def tube_loft(self, rings, hex_c, shade=1.0, cap_start=True, cap_end=True, smooth=True):
        """
        Loft a closed tubular mesh through a list of cross-section rings.
        Each ring is a list of 3D points [(x, y, z), ...] ordered CCW around the forward tangent
        so outward normals point strictly away from the tube centerline!
        """
        n_rings = len(rings)
        segs = len(rings[0])
        c_bot = hex_rgb(hex_c, shade * 0.90)
        c_top = hex_rgb(hex_c, shade * 1.08)
        r_bot = (c_bot[0], c_bot[1], c_bot[2], 1.0)
        r_top = (c_top[0], c_top[1], c_top[2], 1.0)

        v_rings = []
        for ring in rings:
            ym = sum(p[1] for p in ring) / segs
            vr = [self._v(p, r_top if p[1] >= ym else r_bot) for p in ring]
            v_rings.append(vr)

        for ri in range(n_rings - 1):
            r0 = v_rings[ri]
            r1 = v_rings[ri + 1]
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((r0[j], r1[j], r1[jn], r0[jn])).smooth = smooth
                except ValueError:
                    pass

        if cap_start:
            p_avg = tuple(sum(p[k] for p in rings[0]) / segs for k in range(3))
            vc = self._v(p_avg, r_top)
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((vc, v_rings[0][jn], v_rings[0][j])).smooth = False
                except ValueError:
                    pass
        if cap_end:
            p_avg = tuple(sum(p[k] for p in rings[-1]) / segs for k in range(3))
            vc = self._v(p_avg, r_top)
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((vc, v_rings[-1][j], v_rings[-1][jn])).smooth = False
                except ValueError:
                    pass

    def angled_strut(self, p0, p1, radius, hex_c, shade=1.0, segs=6, caps=True):
        """Cylindrical angled structural pier / V-strut connecting 3D points p0 -> p1."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        # Build orthonormal frame (u, v) perpendicular to tangent t
        up = (1.0, 0.0, 0.0) if abs(ty) > 0.9 else (0.0, 1.0, 0.0)
        ux = up[1] * tz - up[2] * ty
        uy = up[2] * tx - up[0] * tz
        uz = up[0] * ty - up[1] * tx
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul, uy / ul, uz / ul
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux

        ring0, ring1 = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a) * radius, math.sin(a) * radius
            ox = ux * ca + vx * sa
            oy = uy * ca + vy * sa
            oz = uz * ca + vz * sa
            ring0.append((p0[0] + ox, p0[1] + oy, p0[2] + oz))
            ring1.append((p1[0] + ox, p1[1] + oy, p1[2] + oz))
        self.tube_loft([ring0, ring1], hex_c, shade, cap_start=caps, cap_end=caps, smooth=True)

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        color_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        vert_cols = [None] * len(self.bm.verts)
        self.bm.verts.ensure_lookup_table()
        for idx, v in enumerate(self.bm.verts):
            vert_cols[idx] = self.vcols.get(v, (1.0, 1.0, 1.0, 1.0))
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                color_attr.data[li].color = vert_cols[vi]
        self.bm.free()

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb is not None and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (
                self.emissive_rgb[0], self.emissive_rgb[1], self.emissive_rgb[2], 1.0
            )
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# Plan of the body: x, z, half width. Middle line of the surveyed footprint c_15_8 #38;
# widths checked against the satellite picture.
PLAN = [(70.5, -105, 4.5), (56.6, -66, 4.5), (42.7, -27, 4.6), (33.2, 0, 4.8), (28.6, 13, 5.2), (24.6, 24, 6.0),
        (18.4, 33.6, 7.2), (9.6, 40.6, 8.4), (-1.5, 43.9, 9.1), (-13.6, 42.4, 9.4), (-24.4, 35.6, 9.4), (-31.8, 25, 9.2),
        (-34.6, 12, 8.4), (-33.8, 1, 7.2), (-31.6, -8.2, 6.0)]
SEGS = 14


def body_at(u):
    """Catmull-Rom sample of PLAN, u in 0..len-1."""
    i = min(int(u), len(PLAN) - 2)
    t = u - i
    p = [PLAN[max(0, min(len(PLAN) - 1, i + k))] for k in (-1, 0, 1, 2)]

    def cr(k, d=False):
        a, b, c, e = (q[k] for q in p)
        if d:
            return .5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - e) * t + 3 * (3 * b - a - 3 * c + e) * t * t)
        return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)
    x, z, rx = cr(0), cr(1), cr(2)
    tx, tz = cr(0, True), cr(1, True)
    n = math.hypot(tx, tz)
    fat = max(0., min(1., (rx - 4.6) / 4.6))
    ry = 3.5 + 2.5 * fat
    # the underside comes down from the station level to the pavilion and lifts again at the head
    low = 5.0 - 2.4 * min(1., fat * 1.4) + 1.3 * max(0., (u - 12) / 2) ** 2
    return {"x": x, "z": z, "tx": tx / n, "tz": tz / n, "rx": rx, "ry": ry, "yc": low + ry}


def skin(p, phi, off=0.):
    """Point on the body. phi 0 = outer side of the curve, 90 degrees = ridge. Slightly squared oval."""
    c, s = math.cos(phi), math.sin(phi)
    e = .86
    lx = math.copysign(abs(c) ** e, c) * (p["rx"] + off)
    ly = math.copysign(abs(s) ** e, s) * (p["ry"] + off)
    if s < 0:
        ly *= .9
    nx, nz = p["tz"], -p["tx"]
    return (p["x"] + nx * lx, p["yc"] + ly, p["z"] + nz * lx)


def strip(b, a, c, hex_c, shade=1.):
    """Quads between two point rows; the winding gives the outward side."""
    col = (*hex_rgb(hex_c, shade), 1.)
    va, vc = [b._v(p, col) for p in a], [b._v(p, col) for p in c]
    for i in range(len(a) - 1):
        b.bm.faces.new((va[i], va[i + 1], vc[i + 1], vc[i])).smooth = True


def oval_window(silver, warm, u, phi, length, high, n=14):
    """Oval window following the skin: proud white rim, dark glass that lights up after sunset."""
    p0 = body_at(u)
    q = body_at(min(u + .05, len(PLAN) - 1.001))
    per = math.hypot(q["x"] - p0["x"], q["z"] - p0["z"]) / (min(u + .05, len(PLAN) - 1.001) - u)
    # stretch along the line for the outer and inner side of the bend
    a, b = skin(p0, phi), skin(q, phi)
    per = max(per * .4, math.dist(a, b) / .05)
    r = (p0["rx"] + p0["ry"]) / 2

    def ring(k, off):
        out = []
        for i in range(n):
            t = -i * math.tau / n
            out.append(skin(body_at(min(len(PLAN) - 1.001, u + math.cos(t) * length / 2 * k / per)), phi + math.sin(t) * high / 2 * k / r, off))
        return out
    o0, o1, o2, g = ring(1.0, -.02), ring(.98, .22), ring(.86, .22), ring(.86, .07)
    for k, (r0, r1, sh) in enumerate(((o0, o1, .86), (o1, o2, 1.05), (o2, g, .6))):
        if k == 2 and high < 2.4:
            continue
        strip(silver, r0 + r0[:1], r1 + r1[:1], SKIN_WHITE, sh)
    if high < 2.4:
        g = ring(.88, .1)
    rows = [g, ring(.45, .09)] if high >= 2.4 else [g]
    dark = (*hex_rgb(WINDOW, .85), 1.)
    lite = (*hex_rgb(WINDOW, 1.3), 1.)
    if len(rows) == 2:
        strip(warm, rows[0] + rows[0][:1], rows[1] + rows[1][:1], WINDOW, 1.)
    vs = [warm._v(p, lite if p[1] > p0["yc"] else dark) for p in rows[-1]]
    vc = warm._v(skin(p0, phi, .1), lite)
    for i in range(n):
        warm.bm.faces.new((vs[i], vs[(i + 1) % n], vc)).smooth = True


def build_ttukseom_jbug(silver, glass, conc, deck, cyan_glow, warm_glow):
    last = len(PLAN) - 1.001
    # 1. Shell: white metal panels, one smooth tube
    us = [0, .42, .84, 1.26, 1.68, 2.1, 2.6, 3.1, 3.55] + [4 + i / 3 for i in range(30)] + [last]
    body = [body_at(u) for u in us]
    phis = [math.tau * k / SEGS + math.pi / SEGS for k in range(SEGS)]
    tone = [1.0 + .1 * math.sin(f) if math.sin(f) > 0 else 1.0 + .3 * math.sin(f) for f in phis]
    rows = []
    for i, p in enumerate(body):
        lean = 0. if i < len(body) - 1 else 1.
        ring = []
        for f, sh in zip(phis, tone):
            x, y, z = skin(p, f)
            k = lean * 2.6 * math.sin(f)  # the head is cut at a slant, the brow reaches out over the glass
            ring.append(silver._v((x + p["tx"] * k, y, z + p["tz"] * k), (*hex_rgb(SKIN_WHITE, sh), 1.)))
        rows.append(ring)
    for a, b in zip(rows, rows[1:]):
        for k in range(SEGS):
            j = (k + 1) % SEGS
            silver.bm.faces.new((a[k], a[j], b[j], b[k])).smooth = True

    # 2. Panel joints around the body, two long joints beside the ridge
    #    They follow the facets of the shell exactly, so that no part sinks into it.
    def facet(i, k, along=0., across=0.):
        a, b = body[i], body[min(i + 1, len(body) - 1)]
        q = [[skin(p, phis[m % SEGS], .03) for m in (k, k + 1)] for p in (a, b)]
        lo = [q[0][0][c] + (q[1][0][c] - q[0][0][c]) * along for c in range(3)]
        hi = [q[0][1][c] + (q[1][1][c] - q[0][1][c]) * along for c in range(3)]
        return tuple(lo[c] + (hi[c] - lo[c]) * across for c in range(3))

    def span(i):
        return math.dist(skin(body[i], phis[3]), skin(body[min(i + 1, len(body) - 1)], phis[3]))
    for i in range(1, len(body) - 2):
        ks = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8]
        strip(silver, [facet(i, k) for k in ks], [facet(i, k, .13 / span(i)) for k in ks], JOINT, .9)
    for k in (0, 2, 4, 6):
        a = [facet(i, k) for i in range(len(body) - 1)]
        b = [facet(i, k, 0, .035) for i in range(len(body) - 1)]
        strip(silver, b, a, JOINT, .9)

    # 3. Head: slanted glazed end with a white rim and mullions
    p = body[-1]
    cut = lambda f, k, back: tuple(c + t * (2.6 * k * math.sin(f) - back) for c, t in zip(
        (p["x"] + (skin(p, f)[0] - p["x"]) * k, p["yc"] + (skin(p, f)[1] - p["yc"]) * k, p["z"] + (skin(p, f)[2] - p["z"]) * k), (p["tx"], 0, p["tz"])))
    outer, lip, inn = [cut(f, 1, 0) for f in phis], [cut(f, .92, 0) for f in phis], [cut(f, .92, .8) for f in phis]
    strip(silver, outer + outer[:1], lip + lip[:1], SKIN_WHITE, 1.05)
    strip(silver, lip + lip[:1], inn + inn[:1], SKIN_WHITE, .7)
    v = [glass._v(q, (*hex_rgb(WINDOW, .9 if q[1] < p["yc"] else 1.5), 1.)) for q in inn]
    glass.bm.faces.new(v)
    for i, j in ((2, 11), (4, 9)):  # uprights and one transom
        silver.angled_strut(inn[i], inn[j], .11, SKIN_WHITE, .9, segs=4)
    silver.angled_strut(inn[0], inn[6], .11, SKIN_WHITE, .9, segs=4)

    # 4. Windows: the two large ovals on the river side and the smaller ones, from the satellite picture;
    #    the even row along the footbridge is an estimate
    side = math.radians(38)
    oval_window(silver, warm_glow, 8.15, side, 12.5, 5.2, 18)
    oval_window(silver, warm_glow, 10.35, math.radians(30), 13, 4.6, 18)
    oval_window(silver, warm_glow, 6.5, math.radians(68), 3.4, 2.2, 10)
    oval_window(silver, warm_glow, 11.7, math.radians(80), 7.5, 3, 12)
    oval_window(silver, warm_glow, 12.9, math.radians(16), 5.5, 2.8, 12)
    oval_window(silver, warm_glow, 6.3, math.radians(12), 7, 2.9, 12)
    for u in (6.2, 8.2, 12.2):
        oval_window(silver, warm_glow, u, math.radians(170), 5, 2.6, 12)
    for u in (.2, .57, .93, 1.3, 1.67, 2.05, 2.57, 3.15, 4.2):
        for f in (12, 168):
            oval_window(silver, warm_glow, u, math.radians(f), 7.6, 1.9, 10)

    # 5. Station end collar
    t0 = body[0]
    a = [skin(t0, f, .35) for f in phis]
    r0 = [(x - t0["tx"] * 1.4, y, z - t0["tz"] * 1.4) for x, y, z in a]
    r1 = [(x + t0["tx"] * .6, y, z + t0["tz"] * .6) for x, y, z in a]
    strip(silver, r0 + r0[:1], r1 + r1[:1], JOINT, .8)
    in0 = [tuple(c + (m - c) * .12 for c, m in zip(q, (t0["x"] - t0["tx"] * 1.4, t0["yc"], t0["z"] - t0["tz"] * 1.4))) for q in r0]
    strip(silver, in0 + in0[:1], r0 + r0[:1], SKIN_WHITE, .9)
    glass.bm.faces.new([glass._v(q, (*hex_rgb(WINDOW, .8), 1.)) for q in in0][::-1])

    # 6. Legs: pairs of splayed round legs on concrete feet, like the caterpillar's
    legs = [.06, .385, .75, 1.115, 1.485, 1.86, 2.3, 2.85, 3.6, 4.9, 6.2, 7.5, 8.8, 10.1, 11.4, 12.7]
    for u in legs:
        p = body_at(u)
        nx, nz = -p["tz"], p["tx"]
        bot = p["yc"] - p["ry"] * .72
        fat = p["rx"] > 6.4
        rad = .62 if fat else .5
        for s in (-1, 1):
            foot, top = p["rx"] * (.78 if fat else .5), p["rx"] * (.52 if fat else .62)
            silver.angled_strut((p["x"] + nx * s * foot, -.1, p["z"] + nz * s * foot),
                                (p["x"] + nx * s * top, bot, p["z"] + nz * s * top), rad, SKIN_WHITE, .84, segs=7, caps=False)
            conc.box(p["x"] + nx * s * foot, -3.0, p["z"] + nz * s * foot, 2.0, 3.25, 2.0, CONC_FOOT, 1.05)

    # 7. Glazed ground floor set back under the pavilion, low kerb around it, stair on the court side
    cu = [6.4 + i * .5 for i in range(12)]
    ps = [body_at(u) for u in cu]
    for sg in (-1, 1):
        w = 4.6 if sg > 0 else 4.2
        row = [(p["x"] - p["tz"] * sg * -w, p["z"] + p["tx"] * sg * -w) for p in ps]
        lo, hi = [(x, .15, z) for x, z in row], [(x, 4.1, z) for x, z in row]
        strip(glass, lo, hi, WINDOW, 1.1) if sg < 0 else strip(glass, hi, lo, WINDOW, 1.1)
        for x, z in row:
            silver.box(x, .15, z, .22, 3.95, .22, SKIN_WHITE, .9, cap_top=False)
        out = [(p["x"] + p["tz"] * sg * (w + .1), p["z"] - p["tx"] * sg * (w + .1)) for p in ps]
        a, b = [(x, 2.75, z) for x, z in out], [(x, 3.0, z) for x, z in out]
        strip(silver, a, b, SKIN_WHITE, .95) if sg < 0 else strip(silver, b, a, SKIN_WHITE, .95)
    for p, sg in ((ps[0], -1), (ps[-1], 1)):
        q = [(p["x"] + p["tz"] * s, y, p["z"] - p["tx"] * s) for s, y in ((-4.2, .15), (4.6, .15), (4.6, 4.1), (-4.2, 4.1))]
        glass.bm.faces.new([glass._v(c, (*hex_rgb(WINDOW, .9), 1.)) for c in (q if sg > 0 else q[::-1])])
        for s in (-2, 0, 2):
            silver.box(p["x"] + p["tz"] * s + p["tx"] * sg * .1, .15, p["z"] - p["tx"] * s + p["tz"] * sg * .1, .14, 2.8, .14, SKIN_WHITE, .9, cap_top=False)
    pave = []
    for p in ps:
        n0, n1 = 5.8, 5.4
        pave.append([(p["x"] - p["tz"] * n1, -3, p["z"] + p["tx"] * n1), (p["x"] + p["tz"] * n0, -3, p["z"] - p["tx"] * n0),
                     (p["x"] + p["tz"] * n0, .16, p["z"] - p["tx"] * n0), (p["x"] - p["tz"] * n1, .16, p["z"] + p["tx"] * n1)][::-1])
    deck.tube_loft(pave, DECK_GRANITE, 1, smooth=False)

    # curved white stair from the court to the second floor (seen from above, its steps are estimates)
    n = 14
    cx, cz = -12.2, 22.5
    top = []
    for i in range(n + 1):
        t = math.radians(95 + i * 170 / n)
        y = 5.6 * (1 - i / n) + .1
        top.append((t, y))
    for (t0_, y0), (t1, _) in zip(top, top[1:]):
        q = [(cx + r * math.cos(t), cz + r * math.sin(t)) for r, t in ((2.4, t0_), (5.2, t0_), (5.2, t1), (2.4, t1))]
        for y, up in ((y0, 1), (y0 - .5, -1)):
            c = [deck._v((x, y, z), (*hex_rgb(DECK_STEP, 1 if up > 0 else .7), 1.)) for x, z in q]
            deck.bm.faces.new(c[::-1] if up > 0 else c)
        c = [deck._v((x, y, z), (*hex_rgb(DECK_STEP, .85), 1.)) for (x, z), y in ((q[2], y0), (q[3], y0), (q[3], y0 - .5), (q[2], y0 - .5))]
        deck.bm.faces.new(c)
    for r, s in ((2.4, -1), (5.2, 1)):
        lo = [(cx + r * math.cos(t), y - .6, cz + r * math.sin(t)) for t, y in top]
        hi = [(x, y + 1.6, z) for x, y, z in lo]
        strip(silver, lo, hi, SKIN_WHITE, 1)
        strip(silver, hi, lo, SKIN_WHITE, .92)
    t, y = top[0]
    silver.box(cx + 3.8 * math.cos(t), 5.0, cz + 3.8 * math.sin(t) + 2.6, 3.6, .5, 6.0, SKIN_WHITE, .95, cap_bot=True)

    # 8. Blue light lines under both flanks, night only
    for k in (-2, 7):
        a = [facet(i, k, 0, .5) for i in range(len(body) - 1)]
        b = [facet(i, k, 0, .58) for i in range(len(body) - 1)]
        strip(cyan_glow, b, a, DAY_CYAN_LED, 1)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)

    silver    = BucketBuilder("JBUG_Silver_Exoskeleton", roughness=0.46, metallic=0.25)
    glass     = BucketBuilder("JBUG_Cyan_Glass_Skin",    roughness=0.08, metallic=0.72)
    conc      = BucketBuilder("JBUG_Concrete_Piers",     roughness=0.72, metallic=0.06)
    deck      = BucketBuilder("JBUG_Park_Deck_Stone",    roughness=0.64, metallic=0.05)
    cyan_glow = BucketBuilder("JBUG_Cyan_Rib_Glow",      roughness=0.16, metallic=0.12,
                              emissive_rgb=(0.24, 0.78, 1.00), emissive_strength=1.92)
    warm_glow = BucketBuilder("JBUG_Warm_Interior_Glow", roughness=0.18, metallic=0.08,
                              emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.78)

    build_ttukseom_jbug(silver, glass, conc, deck, cyan_glow, warm_glow)

    objs = [b.to_object() for b in (silver, glass, conc, deck, cyan_glow, warm_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[ttukseom-jbug] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )


if __name__ == "__main__":
    export_hero(build, "ttukseom-jbug")
