"""
scripts/blender/gen_a59_shinsegae_main.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A59 Jung-gu Sogong-ro 63 Shinsegae Department Store Main Store Heritage Hall (명동 신세계백화점 본점 본관)
(37.560957, 126.981156, ry = -0.066 rad, demY = 47.13 m, h = 30.2 m, replacing c_0_1 #363)
Zero-JS GLB Hero Asset (`public/models/heroes/shinsegae-main.glb`, +0 B JS), paired with
`farShapes["shinsegae-main"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact 2,334 m2 trapezoidal & curved-NE-corner footprint of c_0_1 #363;
preserving Sogong-ro road #56, Toegye-ro roads #51-#53, SC First Bank #366, Bank of Korea #277,
and Shinsegae New Wing #367 100% untouched):
  - Deep -4.00 m warm granite foundation skirt absorbing the 44.2..47.5 m local terrain slope seamlessly.
  - 1930 Renaissance Revival limestone heritage masonry: rusticated arched ground-floor luxury boutique
    arcade, classical corner portico & pediment, rhythmically spaced fluted pilasters with capitals,
    deeply carved multi-stepped entablature & bracketed dentil cornice, pierced rooftop stone balustrade,
    and classical setback mansard pavilion.
  - Signature wrapping curved-corner Shinsegae Square LED Media Facade (spanning North Sogong-ro,
    sweeping curved NE corner, and diagonal East Toegye-ro wing): sleek dark bronze-glass architectural
    frame by day (noon k=0), bursting into vivid warm-gold, festive crimson & emerald illuminated
    digital ribbon media display at night (night k=1)!

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Limestone_Heritage_Facade (roughness 0.76, metallic 0.04, non-emissive)
  2. Granite_Plinth_Arcade     (roughness 0.80, metallic 0.04, non-emissive)
  3. Dark_Bronze_Frame_Glass   (roughness 0.20, metallic 0.68, non-emissive)
  4. Media_LED_Gold_Glow       (roughness 0.18, metallic 0.12, warm-gold LED ribbon + heritage window glow)
  5. Media_LED_Crimson_Glow    (roughness 0.18, metallic 0.12, festive crimson LED ribbon media glow)
  6. Media_LED_Emerald_Glow    (roughness 0.18, metallic 0.12, festive emerald LED ribbon media glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a59_shinsegae_main.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "shinsegae-main.glb")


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


LIME_MAIN       = 0xdfd3be
LIME_WARM       = 0xd2c3aa
LIME_CORNICE    = 0xeee4d2

GRANITE_SKIRT   = 0x43403c
GRANITE_RUSTIC  = 0x8e867a
GRANITE_DARK    = 0x625d56

BRONZE_FRAME    = 0x26211d
BRONZE_GLASS    = 0x1c252e
SLATE_ROOF      = 0x32373e

# Sleek dark bronze-glass base colors by day (k=0 at noon -> dark architectural media screen!)
DAY_LED_GOLD    = 0x26221c
DAY_LED_CRIMSON = 0x241d1e
DAY_LED_EMERALD = 0x1b2421
DAY_WIN_GLOW    = 0x2c3642

SKIRT_Y = -4.00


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False, yaw=0.0):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        cs, sn = math.cos(yaw), math.sin(yaw)

        def rot(dx, dz):
            return (cx + dx * cs + dz * sn, cz - dx * sn + dz * cs)

        p00 = rot(-hx, -hz); p10 = rot(hx, -hz); p11 = rot(hx, hz); p01 = rot(-hx, hz)
        b00 = self._v((p00[0], y0, p00[1]), r0); b10 = self._v((p10[0], y0, p10[1]), r0)
        b11 = self._v((p11[0], y0, p11[1]), r0); b01 = self._v((p01[0], y0, p01[1]), r0)
        t00 = self._v((p00[0], y1, p00[1]), r1); t10 = self._v((p10[0], y1, p10[1]), r1)
        t11 = self._v((p11[0], y1, p11[1]), r1); t01 = self._v((p01[0], y1, p01[1]), r1)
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

    def poly_prism(self, pts_xz, y0, h, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        n = len(pts_xz)
        area2 = sum(pts_xz[i][0] * pts_xz[(i + 1) % n][1] - pts_xz[(i + 1) % n][0] * pts_xz[i][1] for i in range(n))
        pts = list(pts_xz) if area2 < 0 else list(reversed(pts_xz))
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot = [self._v((x, y0, z), r0) for (x, z) in pts]
        top = [self._v((x, y1, z), r1) for (x, z) in pts]
        for i in range(n):
            j = (i + 1) % n
            try:
                self.bm.faces.new((bot[i], bot[j], top[j], top[i])).smooth = False
            except ValueError:
                pass
        if cap_top:
            try:
                self.bm.faces.new(top).smooth = False
            except ValueError:
                pass
        if cap_bot:
            try:
                self.bm.faces.new(list(reversed(bot))).smooth = False
            except ValueError:
                pass

    def poly_band(self, pts_xz, y0, h, outset, hex_c, shade=1.0, cap_top=True, cap_bot=True):
        self.poly_prism(offset_poly(pts_xz, outset), y0, h, hex_c, shade, cap_top=cap_top, cap_bot=cap_bot)

    def quad_wall(self, p0, p1, y0, y1, hex_c, shade=1.0, outward_ref=(0.0, 2.0)):
        """Single crisp outward-facing vertical quad panel from p0=(x0,z0) to p1=(x1,z1), y0..y1."""
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        mx, mz = (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5
        # Face (v0,v1,v2,v3) normal in Blender (x,-z,y) is (-dz,-dx,0), which is (-dz,+dx) in (x,z)
        nx, nz = -dz, dx
        if nx * (mx - outward_ref[0]) + nz * (mz - outward_ref[1]) < 0:
            p0, p1 = p1, p0
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        v0 = self._v((p0[0], y0, p0[1]), r0)
        v1 = self._v((p1[0], y0, p1[1]), r0)
        v2 = self._v((p1[0], y1, p1[1]), r1)
        v3 = self._v((p0[0], y1, p0[1]), r1)
        try:
            self.bm.faces.new((v0, v1, v2, v3)).smooth = False
        except ValueError:
            pass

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

        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def offset_poly(pts_xz, delta):
    n = len(pts_xz)
    area2 = sum(pts_xz[i][0] * pts_xz[(i + 1) % n][1] - pts_xz[(i + 1) % n][0] * pts_xz[i][1] for i in range(n))
    pts = list(pts_xz) if area2 < 0 else list(reversed(pts_xz))
    out = []
    for i in range(n):
        p_prev, p_cur, p_next = pts[(i - 1) % n], pts[i], pts[(i + 1) % n]
        e1x, e1z = p_cur[0] - p_prev[0], p_cur[1] - p_prev[1]
        e2x, e2z = p_next[0] - p_cur[0], p_next[1] - p_cur[1]
        l1 = math.hypot(e1x, e1z) or 1.0
        l2 = math.hypot(e2x, e2z) or 1.0
        # Outward normals for area2 < 0 (CCW in Blender x,-z): (-dz, +dx) in (x, z)
        n1x, n1z = -e1z / l1, e1x / l1
        n2x, n2z = -e2z / l2, e2x / l2
        bx, bz = n1x + n2x, n1z + n2z
        bl = math.hypot(bx, bz)
        if bl < 1e-4:
            out.append((p_cur[0] + n1x * delta, p_cur[1] + n1z * delta))
        else:
            bx, bz = bx / bl, bz / bl
            d = delta / max(0.55, bx * n1x + bz * n1z)
            out.append((p_cur[0] + bx * d, p_cur[1] + bz * d))
    return out


# Exact footprint of Shinsegae Main Store Heritage Hall (c_0_1 #363, ry = -0.066)
# Includes the iconic curved NE corner facing Bank of Korea / Sogong-ro x Toegye-ro
MAIN_POLY = [
    (-26.5, -21.0),
    (6.4, -21.2),
    (8.5, -20.8),
    (10.2, -19.9),
    (11.6, -18.6),
    (12.9, -16.8),
    (32.0, 13.6),
    (32.1, 23.4),
    (-23.6, 23.4),
    (-26.5, 20.0),
]


def sample_polyline(pts, n_samples):
    """Uniformly sample polyline into n_samples+1 points with outward normals."""
    segs = []
    total = 0.0
    for i in range(len(pts) - 1):
        l = math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
        segs.append((pts[i], pts[i + 1], l, total))
        total += l
    out = []
    for k in range(n_samples + 1):
        s = total * (k / n_samples)
        for p0, p1, l, acc in segs:
            if s <= acc + l + 1e-6 or p1 is segs[-1][1]:
                t = max(0.0, min(1.0, (s - acc) / (l or 1.0)))
                x = p0[0] + (p1[0] - p0[0]) * t
                z = p0[1] + (p1[1] - p0[1]) * t
                dx, dz = (p1[0] - p0[0]) / (l or 1.0), (p1[1] - p0[1]) / (l or 1.0)
                # Outward normal away from interior (0, 2)
                nx, nz = dz, -dx
                if nx * (x - 0.0) + nz * (z - 2.0) < 0:
                    nx, nz = -nx, -nz
                out.append((x, z, nx, nz))
                break
    return out


def build_shinsegae_main(lime, granite, bronze, gold_led, crimson_led, emerald_led):
    # 1. Deep -4.00 m Warm Granite Foundation Skirt (y = -4.00 .. +0.60 m)
    granite.poly_prism(MAIN_POLY, SKIRT_Y, 0.60 - SKIRT_Y, GRANITE_SKIRT, 0.98)

    # 2. Rusticated Arched Ground-Floor Luxury Arcade (y = 0.60 .. 7.40 m)
    bronze.poly_prism(offset_poly(MAIN_POLY, -0.75), 0.60, 6.80, BRONZE_GLASS, 1.02, cap_top=False)
    gold_led.poly_prism(offset_poly(MAIN_POLY, -0.58), 1.25, 5.25, DAY_WIN_GLOW, 1.04, cap_top=False)
    # Rusticated granite base & spandrel arches
    granite.poly_band(MAIN_POLY, 0.60, 1.15, 0.22, GRANITE_RUSTIC, 1.00, cap_top=True, cap_bot=False)
    granite.poly_band(MAIN_POLY, 6.20, 1.25, 0.28, GRANITE_RUSTIC, 1.04, cap_top=True, cap_bot=True)

    # Rhythmic rusticated arcade piers + keystone arches around perimeter
    n_p = len(MAIN_POLY)
    for i in range(n_p):
        p0, p1 = MAIN_POLY[i], MAIN_POLY[(i + 1) % n_p]
        seg_l = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n_bays = max(1, int(round(seg_l / 8.5)))
        dx, dz = (p1[0] - p0[0]) / (seg_l or 1.0), (p1[1] - p0[1]) / (seg_l or 1.0)
        yaw = math.atan2(-dz, dx)
        for bi in range(n_bays):
            t0 = bi / n_bays
            t1 = (bi + 1) / n_bays
            px = p0[0] + (p1[0] - p0[0]) * t0
            pz = p0[1] + (p1[1] - p0[1]) * t0
            granite.box(px, 0.60, pz, 1.50, 6.80, 1.50, GRANITE_RUSTIC, 1.01, cap_top=False, yaw=yaw)
            if seg_l > 6.5:
                mx = p0[0] + (p1[0] - p0[0]) * (t0 + t1) * 0.5
                mz = p0[1] + (p1[1] - p0[1]) * (t0 + t1) * 0.5
                bay_w = seg_l / n_bays
                granite.box(mx, 5.45, mz, bay_w * 0.72, 0.90, 0.95, GRANITE_DARK, 1.02, cap_top=False, yaw=yaw)

    # Grand Classical Entrance Portico on North Sogong-ro & Curved NE Corner
    lime.box(-17.0, 0.60, -21.5, 11.5, 1.1, 1.6, LIME_CORNICE, 1.04)
    for col_x in (-21.5, -18.5, -15.5, -12.5):
        lime.box(col_x, 1.70, -21.65, 0.95, 6.2, 0.95, LIME_MAIN, 1.04, cap_top=False)
    lime.box(-17.0, 7.60, -21.65, 12.2, 1.25, 1.9, LIME_CORNICE, 1.08, cap_top=True, cap_bot=True)
    bronze.box(9.6, 5.65, -20.2, 11.0, 0.55, 2.8, BRONZE_FRAME, 1.04, cap_top=True, cap_bot=True, yaw=-0.52)

    # 3. Monumental Warm-Limestone Renaissance Revival Upper Facade (y = 7.40 .. 23.40 m)
    lime.poly_band(MAIN_POLY, 7.40, 0.95, 0.42, LIME_CORNICE, 1.06, cap_top=True, cap_bot=False)
    bronze.poly_prism(offset_poly(MAIN_POLY, -0.62), 8.35, 14.8, BRONZE_GLASS, 1.00, cap_top=False)
    for sy in (8.35, 13.20, 18.05):
        lime.poly_prism(MAIN_POLY, sy, 1.65, LIME_MAIN, 1.01, cap_top=False)
        lime.poly_band(MAIN_POLY, sy + 1.35, 0.35, 0.24, LIME_CORNICE, 1.06, cap_top=False, cap_bot=False)
        gold_led.poly_prism(offset_poly(MAIN_POLY, -0.45), sy + 1.95, 2.45, DAY_WIN_GLOW, 0.98, cap_top=False)

    # Fluted Classical Pilasters with Carved Capitals (y = 8.35 .. 23.2 m)
    for i in range(n_p):
        p0, p1 = MAIN_POLY[i], MAIN_POLY[(i + 1) % n_p]
        seg_l = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        n_pil = max(1, int(round(seg_l / 8.0)))
        dx, dz = (p1[0] - p0[0]) / (seg_l or 1.0), (p1[1] - p0[1]) / (seg_l or 1.0)
        yaw = math.atan2(-dz, dx)
        for pi in range(n_pil):
            t = pi / n_pil
            px = p0[0] + (p1[0] - p0[0]) * t
            pz = p0[1] + (p1[1] - p0[1]) * t
            lime.box(px, 8.35, pz, 1.30, 14.6, 1.30, LIME_WARM, 1.02, cap_top=False, yaw=yaw)
            lime.box(px, 21.80, pz, 1.70, 1.15, 1.70, LIME_CORNICE, 1.08, cap_top=True, yaw=yaw)

    # 4. Deeply Carved Entablature, Bracketed Cornice & Rooftop Balustrade (y = 23.0 .. 30.2 m)
    lime.poly_band(MAIN_POLY, 22.95, 1.15, 0.30, LIME_MAIN, 1.04, cap_top=False, cap_bot=True)
    lime.poly_band(MAIN_POLY, 24.10, 0.90, 0.62, LIME_CORNICE, 1.08, cap_top=True, cap_bot=True)
    granite.poly_prism(offset_poly(MAIN_POLY, -0.5), 24.75, 0.55, SLATE_ROOF, 0.98, cap_top=True)
    lime.poly_band(MAIN_POLY, 25.00, 1.50, 0.12, LIME_MAIN, 1.05, cap_top=True, cap_bot=False)
    lime.poly_band(MAIN_POLY, 26.35, 0.36, 0.26, LIME_CORNICE, 1.08, cap_top=True, cap_bot=False)
    for px, pz in (MAIN_POLY[0], MAIN_POLY[1], MAIN_POLY[5], MAIN_POLY[6], MAIN_POLY[7], MAIN_POLY[8]):
        lime.box(px, 25.00, pz, 1.55, 2.15, 1.55, LIME_CORNICE, 1.07, cap_top=True)

    # Setback Classical Rooftop Heritage Pavilion & Mansard Roof (y = 25.3 .. 30.2 m)
    pav_poly = offset_poly(MAIN_POLY, -6.8)
    lime.poly_prism(pav_poly, 25.3, 2.8, LIME_WARM, 1.02, cap_top=True)
    bronze.poly_prism(offset_poly(pav_poly, -0.5), 28.1, 2.1, SLATE_ROOF, 1.04, cap_top=True)
    gold_led.poly_prism(offset_poly(pav_poly, 0.12), 25.9, 1.5, DAY_WIN_GLOW, 1.04, cap_top=False)

    # =====================================================================
    # 5. SIGNATURE WRAPPING CURVED-CORNER SHINSEGAE SQUARE LED MEDIA FACADE
    # =====================================================================
    media_spine = [
        (-10.5, -21.2),
        (6.4, -21.2),
        (8.5, -20.8),
        (10.2, -19.9),
        (11.6, -18.6),
        (12.9, -16.8),
        (25.2, 2.8),
    ]
    n_cols = 14
    samples = sample_polyline(media_spine, n_cols)

    y_bot, y_top = 8.40, 22.60
    bezel_pts_outer = [(x + nx * 0.92, z + nz * 0.92) for (x, z, nx, nz) in samples]
    bezel_pts_screen = [(x + nx * 1.12, z + nz * 1.12) for (x, z, nx, nz) in samples]
    bezel_pts_art = [(x + nx * 1.24, z + nz * 1.24) for (x, z, nx, nz) in samples]

    for i in range(n_cols):
        p0, p1 = bezel_pts_outer[i], bezel_pts_outer[i + 1]
        s0, s1 = bezel_pts_screen[i], bezel_pts_screen[i + 1]
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        ln = math.hypot(dx, dz) + 0.14
        mx, mz = (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5
        yaw = math.atan2(-dz, dx)
        bronze.box(mx, y_bot - 0.55, mz, ln, 0.72, 1.05, BRONZE_FRAME, 1.04, cap_top=True, cap_bot=False, yaw=yaw)
        bronze.box(mx, y_top - 0.10, mz, ln, 0.72, 1.05, BRONZE_FRAME, 1.04, cap_top=True, cap_bot=False, yaw=yaw)
        bronze.quad_wall(s0, s1, y_bot, y_top, BRONZE_FRAME, 1.00)

    for end_idx in (0, n_cols):
        ex, ez = bezel_pts_outer[end_idx]
        bronze.box(ex, y_bot - 0.55, ez, 0.95, (y_top - y_bot) + 1.25, 0.95, BRONZE_FRAME, 1.05, cap_top=True)

    # Vivid Multi-Color Illuminated Digital Media Ribbon Art (5 horizontal rows x 14 curved columns)
    n_rows = 5
    row_h = (y_top - y_bot - 0.70) / n_rows
    for ci in range(n_cols):
        a0, a1 = bezel_pts_art[ci], bezel_pts_art[ci + 1]
        t_u = ci / n_cols
        wave = math.sin(t_u * math.pi * 3.0)
        for ri in range(n_rows):
            ry0 = y_bot + 0.35 + ri * row_h + 0.12
            ry1 = y_bot + 0.35 + (ri + 1) * row_h - 0.12
            if ri == 0 or ri == n_rows - 1:
                if (ci + ri) % 3 == 0:
                    crimson_led.quad_wall(a0, a1, ry0, ry1, DAY_LED_CRIMSON, 1.04)
                else:
                    gold_led.quad_wall(a0, a1, ry0, ry1, DAY_LED_GOLD, 1.06)
            else:
                phase = (ri - 1) + wave * 1.45 + (ci * 0.42)
                band = int(math.floor(phase)) % 3
                if band == 0:
                    gold_led.quad_wall(a0, a1, ry0, ry1, DAY_LED_GOLD, 1.08)
                elif band == 1:
                    crimson_led.quad_wall(a0, a1, ry0, ry1, DAY_LED_CRIMSON, 1.06)
                else:
                    emerald_led.quad_wall(a0, a1, ry0, ry1, DAY_LED_EMERALD, 1.05)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    lime        = BucketBuilder("Limestone_Heritage_Facade", roughness=0.76, metallic=0.04)
    granite     = BucketBuilder("Granite_Plinth_Arcade",     roughness=0.80, metallic=0.04)
    bronze      = BucketBuilder("Dark_Bronze_Frame_Glass",   roughness=0.20, metallic=0.68)
    gold_led    = BucketBuilder("Media_LED_Gold_Glow",       roughness=0.18, metallic=0.12,
                                emissive_rgb=(1.00, 0.68, 0.10), emissive_strength=1.95)
    crimson_led = BucketBuilder("Media_LED_Crimson_Glow",    roughness=0.18, metallic=0.12,
                                emissive_rgb=(1.00, 0.04, 0.08), emissive_strength=2.05)
    emerald_led = BucketBuilder("Media_LED_Emerald_Glow",    roughness=0.18, metallic=0.12,
                                emissive_rgb=(0.03, 0.76, 0.24), emissive_strength=1.80)

    build_shinsegae_main(lime, granite, bronze, gold_led, crimson_led, emerald_led)

    objs = [b.to_object() for b in (lime, granite, bronze, gold_led, crimson_led, emerald_led)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[shinsegae-main] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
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
    size = os.path.getsize(OUT_GLB)
    print(f"[shinsegae-main] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
