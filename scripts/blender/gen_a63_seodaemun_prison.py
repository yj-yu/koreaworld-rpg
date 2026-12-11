"""
scripts/blender/gen_a63_seodaemun_prison.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A63 Seodaemun-gu Seodaemun Prison History Hall (서대문형무소역사관, Historic Site No. 324, 1908)
(37.574540, 126.955991, ry = +0.677 rad, demY = 60.54 m, h = 16.5 m, replacing c_-4_-2 #254, #255, #257, #260)
Zero-JS GLB Hero Asset (`public/models/heroes/seodaemun-prison.glb`, +0 B JS), paired with
`farShapes["seodaemun-prison"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within surveyed footprints of c_-4_-2 #260, #255, #254, #257; +X faces NE
toward the main visitor park walkway r#70 and Independence Gate dokripmun; preserves Independence Gate,
Dongnimmun Station roads, r#70/r#77 park paths, #253, #261, #308, #259 100% untouched):
  - Deep -4.00 m dark stone/brick foundation skirts terraced cleanly to exact surveyed Ansan DEM slopes
    (Security Hall +0.4 m, Central Watch Hall +0.5 m, Wing 10 +0.2 m, Wing 11 terraced +1.4..+6.6 m,
    Wing 12 terraced +1.8..+3.9 m, Workhouse #257 +2.8 m).
  - Iconic 1908 red-brick heritage complex:
    1. Central 2-story red-brick Security Hall (보안과 청사) with classical white-granite corner quoins,
       horizontal granite stringcourses, rhythmic arched brick windows with granite keystones, hipped
       charcoal-slate roof with dormers & brick chimneys, and projecting central gable portico facing +X.
    2. Central Watch Hall (중앙사) & radiating red-brick panopticon Prison Cellblock Wings (제10, 11, 12옥사)
       plus parallel Workhouse (제9옥사/공작사), with brick buttress pilasters, barred cell windows,
       pitched charcoal-slate roofs, and continuous ventilated clerestory monitor ridges.
    3. Signature red-brick perimeter wall with granite coping, brick piers, monumental arched main gate
       aligned with r#70, and octagonal red-brick corner watchtower (망루) with cantilevered granite
       gallery, glazed observation cupola & peaked octagonal slate spire roof.
  - Warm solemn memorial floodlighting, glowing arched museum windows & watchtower lantern at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Red_Brick_Heritage          (roughness 0.80, metallic 0.03, non-emissive)
  2. White_Granite_Quoins_Plinth (roughness 0.74, metallic 0.04, non-emissive)
  3. Charcoal_Slate_Roofs        (roughness 0.62, metallic 0.14, non-emissive)
  4. Dark_Iron_Frames_Bars       (roughness 0.34, metallic 0.68, non-emissive)
  5. Dark_Stone_Brick_Skirt      (roughness 0.86, metallic 0.03, non-emissive)
  6. Memorial_Floodlight_Glow    (roughness 0.24, metallic 0.06, warm memorial amber night glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a63_seodaemun_prison.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seodaemun-prison.glb")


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


# Authentic 1908 Seodaemun Prison red-brick, Korean white granite & charcoal-slate palette
BRICK_MAIN    = 0x9b4335
BRICK_WARM    = 0xad4e3e
BRICK_DARK    = 0x7d3428
BRICK_WALL    = 0x8e3e32

GRANITE_WHITE = 0xded9cf
GRANITE_LIGHT = 0xeae5dc
GRANITE_BASE  = 0xb4afa5

SLATE_DARK    = 0x2e343c
SLATE_MID     = 0x3e4650
SLATE_RIDGE   = 0x525a64

IRON_DARK     = 0x22252a
GLASS_DARK    = 0x1d252e

SKIRT_STONE   = 0x4b4844
SKIRT_BRICK   = 0x58332b

DAY_WIN_GLOW  = 0x2c343e
DAY_LAMP_GLOW = 0xd6cdb8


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

    def _xf(self, lx, ly, lz, cx, cz, cos_a, sin_a):
        return (cx + lx * cos_a - lz * sin_a, ly, cz + lx * sin_a + lz * cos_a)

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False, yaw=0.0):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ca, sa = math.cos(yaw), math.sin(yaw)

        def pt(x, y, z):
            return self._xf(x, y, z, cx, cz, ca, sa) if yaw != 0.0 else (cx + x, y, cz + z)

        b00 = self._v(pt(-hx, y0, -hz), r0); b10 = self._v(pt(hx, y0, -hz), r0)
        b11 = self._v(pt(hx, y0, hz), r0);   b01 = self._v(pt(-hx, y0, hz), r0)
        t00 = self._v(pt(-hx, y1, -hz), r1); t10 = self._v(pt(hx, y1, -hz), r1)
        t11 = self._v(pt(hx, y1, hz), r1);   t01 = self._v(pt(-hx, y1, hz), r1)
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

    def hip_roof(self, cx, y0, cz, w, d, ridge_w, ridge_d, h, hex_c, shade=1.0, yaw=0.0):
        """Outward-normal hipped or gabled slate roof prism."""
        hx0, hz0 = w * 0.5, d * 0.5
        hx1, hz1 = max(0.05, ridge_w * 0.5), max(0.05, ridge_d * 0.5)
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.90)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ca, sa = math.cos(yaw), math.sin(yaw)

        def pt(x, y, z):
            return self._xf(x, y, z, cx, cz, ca, sa) if yaw != 0.0 else (cx + x, y, cz + z)

        b00 = self._v(pt(-hx0, y0, -hz0), r0); b10 = self._v(pt(hx0, y0, -hz0), r0)
        b11 = self._v(pt(hx0, y0, hz0), r0);   b01 = self._v(pt(-hx0, y0, hz0), r0)
        t00 = self._v(pt(-hx1, y1, -hz1), r1); t10 = self._v(pt(hx1, y1, -hz1), r1)
        t11 = self._v(pt(hx1, y1, hz1), r1);   t01 = self._v(pt(-hx1, y1, hz1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
            (t01, t11, t10, t00),
            (b00, b10, b11, b01),
        ]
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def gable_x(self, x0, x1, y0, cz, width_z, peak_h, hex_c, shade=1.0):
        """Classical triangular gable extruded along X (+X front face)."""
        hw = width_z * 0.5
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        fl = self._v((x1, y0, cz + hw), r0)
        fr = self._v((x1, y0, cz - hw), r0)
        fp = self._v((x1, y0 + peak_h, cz), r1)
        bl = self._v((x0, y0, cz + hw), r0)
        br = self._v((x0, y0, cz - hw), r0)
        bp = self._v((x0, y0 + peak_h, cz), r1)
        faces = [
            (fl, fr, fp),
            (br, bl, bp),
            (bl, fl, fp, bp),
            (fr, br, bp, fp),
            (bl, br, fr, fl),
        ]
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def cylinder(self, cx, y0, cz, r_bot, r_top, h, n_seg, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot, top = [], []
        for i in range(n_seg):
            a = 2.0 * math.pi * i / n_seg + (math.pi / n_seg)
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            top.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = self.bm.faces.new((bot[j], bot[i], top[i], top[j]))
                f.smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.02:
            try:
                self.bm.faces.new(list(reversed(top))).smooth = False
            except ValueError:
                pass
        if cap_bot and r_bot > 0.02:
            try:
                self.bm.faces.new(bot).smooth = False
            except ValueError:
                pass

    def quad_rot(self, cx, y0, cz, w, h, side, hex_c, shade=1.0, yaw=0.0):
        """Single outward-facing vertical quad (2 tris instead of 10) for recessed window panes & bars."""
        hw = w * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ca, sa = math.cos(yaw), math.sin(yaw)

        def pt(lx, ly, lz):
            return self._xf(lx, ly, lz, cx, cz, ca, sa) if yaw != 0.0 else (cx + lx, ly, cz + lz)

        if side > 0:
            pts = (pt(-hw, y0, 0.0), pt(hw, y0, 0.0), pt(hw, y1, 0.0), pt(-hw, y1, 0.0))
        else:
            pts = (pt(hw, y0, 0.0), pt(-hw, y0, 0.0), pt(-hw, y1, 0.0), pt(hw, y1, 0.0))
        v0 = self._v(pts[0], r0); v1 = self._v(pts[1], r0)
        v2 = self._v(pts[2], r1); v3 = self._v(pts[3], r1)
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


def add_security_hall_window(granite, iron, glow, face_x, y0, cz, w=1.45, h=2.55, lit=True, with_header=True):
    """Arched 1908 red-brick window with white-granite keystone lintel, iron mullions & warm glow."""
    sign = 1.0 if face_x > 21.0 else -1.0
    if with_header:
        granite.box(face_x + sign * 0.14, y0 + h - 0.02, cz, 0.28, 0.28, w + 0.24, GRANITE_WHITE, 1.04, cap_top=False)
    target = glow if lit else iron
    col = DAY_WIN_GLOW if lit else GLASS_DARK
    target.quad_rot(face_x + sign * 0.10, y0 + 0.02, cz, w - 0.10, h - 0.06, -sign, col, 1.00, yaw=math.pi * 0.5)
    iron.quad_rot(face_x + sign * 0.14, y0 + h * 0.48, cz, w - 0.08, 0.12, -sign, IRON_DARK, 1.00, yaw=math.pi * 0.5)


def build_cellblock_wing(brick, granite, slate, iron, skirt, glow, cx, cz, length, width, y_base, yaw, n_bays, skirt_depth=4.6, with_clerestory=True):
    """Build a red-brick 1908 prison cellblock wing with brick buttresses, barred cell windows & pitched slate roof."""
    wall_h = 7.40
    # Deep foundation skirt & granite plinth water-table
    skirt.box(cx, y_base - skirt_depth, cz, length + 0.4, skirt_depth + 0.35, width + 0.4, SKIRT_STONE, 0.96, cap_top=False, yaw=yaw)
    granite.box(cx, y_base + 0.25, cz, length + 0.35, 0.65, width + 0.35, GRANITE_BASE, 1.00, cap_top=False, yaw=yaw)
    # Red-brick main cellblock volume + continuous granite sill & eave cornice bands
    brick.box(cx, y_base + 0.90, cz, length, wall_h, width, BRICK_MAIN, 1.00, cap_top=False, yaw=yaw)
    granite.box(cx, y_base + 5.02, cz, length + 0.18, 0.18, width + 0.22, GRANITE_WHITE, 1.01, cap_top=False, yaw=yaw)
    granite.box(cx, y_base + 0.90 + wall_h - 0.36, cz, length + 0.30, 0.36, width + 0.30, GRANITE_WHITE, 1.02, cap_top=False, yaw=yaw)
    # Pitched charcoal-slate roof
    roof_y = y_base + 0.90 + wall_h
    slate.hip_roof(cx, roof_y, cz, length + 1.1, width + 1.2, length - 2.2, 0.32, 3.05, SLATE_DARK, 1.00, yaw=yaw)
    # Continuous raised clerestory monitor ridge (iconic Seodaemun cellblock skyline)
    if with_clerestory:
        brick.box(cx, roof_y + 2.35, cz, length - 4.8, 1.05, 2.30, BRICK_DARK, 0.98, cap_top=False, yaw=yaw)
        glow.box(cx, roof_y + 2.58, cz, length - 5.4, 0.56, 2.42, DAY_WIN_GLOW, 0.98, cap_top=False, yaw=yaw)
        slate.hip_roof(cx, roof_y + 3.40, cz, length - 4.0, 2.95, length - 5.4, 0.18, 0.92, SLATE_MID, 1.04, yaw=yaw)

    # Rhythmic brick pilasters & double-tier barred cell windows (ultra-lean outward quads!)
    ca, sa = math.cos(yaw), math.sin(yaw)
    bay_span = (length - 2.4) / max(1, n_bays)
    for i in range(n_bays + 1):
        lx = -length * 0.5 + 1.2 + i * bay_span
        if i == 0 or i == n_bays or (i % 3 == 0):
            for side in (-1.0, 1.0):
                lz = side * (width * 0.5 + 0.12)
                wx = cx + lx * ca - lz * sa
                wz = cz + lx * sa + lz * ca
                brick.box(wx, y_base + 0.90, wz, 0.54, wall_h - 0.30, 0.32, BRICK_DARK, 0.95, cap_top=False, yaw=yaw)
        if i < n_bays:
            mx = lx + bay_span * 0.5
            for side in (-1.0, 1.0):
                lz = side * (width * 0.5 + 0.08)
                wx = cx + mx * ca - lz * sa
                wz = cz + mx * sa + lz * ca
                lit_lo = ((i + (0 if side > 0 else 1)) % 3) != 0
                lit_hi = ((i + (1 if side > 0 else 0)) % 2) == 0
                for wy, lit in ((y_base + 2.30, lit_lo), (y_base + 5.20, lit_hi)):
                    (glow if lit else iron).quad_rot(wx, wy, wz, 1.55, 1.55, side, DAY_WIN_GLOW if lit else GLASS_DARK, 1.00, yaw=yaw)


def build_seodaemun_prison(brick, granite, slate, iron, skirt, glow):
    # =========================================================================
    # 1. SECURITY HALL (보안과 청사, #260 + #255 portico): X = 12.2..30.2, Z = 8.0..38.0
    # =========================================================================
    sh_cx, sh_cz = 21.2, 23.0
    sh_w, sh_d = 18.0, 30.0
    sh_y = 0.40
    # Deep foundation skirt (-4.0m below min grade -0.64 m -> -4.64 m)
    skirt.box(sh_cx, -4.65, sh_cz, sh_w + 0.5, 5.05, sh_d + 0.5, SKIRT_STONE, 0.96, cap_top=False)
    # Rusticated granite water-table plinth
    granite.box(sh_cx, sh_y, sh_cz, sh_w + 0.40, 1.15, sh_d + 0.40, GRANITE_BASE, 1.02, cap_top=False)
    # 2-story historic red-brick masonry body (y = 1.55..10.15)
    brick.box(sh_cx, sh_y + 1.15, sh_cz, sh_w, 8.60, sh_d, BRICK_WARM, 1.02, cap_top=False)
    # White granite sill bands, mid-floor stringcourse & top bracketed cornice
    granite.box(sh_cx, sh_y + 1.78, sh_cz, sh_w + 0.24, 0.18, sh_d + 0.24, GRANITE_LIGHT, 1.02, cap_top=False)
    granite.box(sh_cx, sh_y + 5.25, sh_cz, sh_w + 0.36, 0.34, sh_d + 0.36, GRANITE_WHITE, 1.03, cap_top=False)
    granite.box(sh_cx, sh_y + 5.88, sh_cz, sh_w + 0.24, 0.18, sh_d + 0.24, GRANITE_LIGHT, 1.02, cap_top=False)
    granite.box(sh_cx, sh_y + 9.45, sh_cz, sh_w + 0.56, 0.44, sh_d + 0.56, GRANITE_LIGHT, 1.05)

    # Signature classical white-granite corner quoins on all 4 corners of Security Hall
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            qx = sh_cx + sx * (sh_w * 0.5 - 0.35)
            qz = sh_cz + sz * (sh_d * 0.5 - 0.35)
            for qi in range(4):
                qy = sh_y + 1.55 + qi * 2.02
                q_long = 1.40 if (qi % 2 == 0) else 0.92
                q_short = 0.92 if (qi % 2 == 0) else 1.40
                granite.box(qx + sx * 0.16, qy, qz + sz * 0.16, q_long, 0.95, q_short, GRANITE_LIGHT, 1.04, cap_top=False)

    # Steep hipped charcoal-slate roof + roof dormers + twin red-brick chimneys
    sh_roof_y = sh_y + 9.88
    slate.hip_roof(sh_cx, sh_roof_y, sh_cz, sh_w + 1.4, sh_d + 1.4, 0.8, sh_d - 10.5, 4.35, SLATE_DARK, 1.00)
    granite.box(sh_cx, sh_roof_y + 4.30, sh_cz, 0.55, 0.32, sh_d - 10.0, SLATE_RIDGE, 1.05)
    for dz in (-7.5, 7.5):
        # Historic roof dormers facing +X main plaza
        brick.box(sh_cx + 6.4, sh_roof_y + 0.55, sh_cz + dz, 2.2, 2.15, 2.5, BRICK_MAIN, 1.00)
        granite.box(sh_cx + 7.55, sh_roof_y + 0.55, sh_cz + dz, 0.18, 2.15, 2.65, GRANITE_LIGHT, 1.04)
        glow.quad_rot(sh_cx + 7.70, sh_roof_y + 0.85, sh_cz + dz, 1.35, 1.45, -1.0, DAY_WIN_GLOW, 1.00, yaw=math.pi * 0.5)
        slate.gable_x(sh_cx + 5.2, sh_cx + 7.85, sh_roof_y + 2.65, sh_cz + dz, 2.95, 1.10, SLATE_MID, 1.02)
        # Tall red-brick heritage chimneys
        brick.box(sh_cx - 3.6, sh_roof_y + 1.2, sh_cz + dz * 1.15, 1.45, 4.6, 1.45, BRICK_DARK, 0.96)
        granite.box(sh_cx - 3.6, sh_roof_y + 5.7, sh_cz + dz * 1.15, 1.75, 0.36, 1.75, GRANITE_WHITE, 1.04)

    # Projecting Central Classical Gable Portico facing +X (visitor entrance toward r#70 & dokripmun)
    port_x = sh_cx + sh_w * 0.5
    skirt.box(port_x + 1.6, -4.65, sh_cz, 4.4, 5.05, 9.4, SKIRT_STONE, 0.96, cap_top=False)
    granite.box(port_x + 1.6, sh_y, sh_cz, 4.3, 1.15, 9.2, GRANITE_BASE, 1.03)
    for st in range(3):
        granite.box(port_x + 3.6 + st * 0.55, sh_y + 0.85 - st * 0.35, sh_cz, 0.70, 0.38, 6.4 + st * 0.6, GRANITE_LIGHT, 1.04)
    brick.box(port_x + 1.2, sh_y + 1.15, sh_cz, 3.0, 8.65, 8.6, BRICK_WARM, 1.04, cap_top=False)
    for pz in (-3.95, -2.15, 2.15, 3.95):
        granite.box(port_x + 2.75, sh_y + 1.15, sh_cz + pz, 0.56, 8.55, 0.68, GRANITE_LIGHT, 1.05, cap_top=False)
    granite.box(port_x + 2.78, sh_y + 1.15, sh_cz, 0.52, 4.15, 3.40, GRANITE_WHITE, 1.04)
    glow.quad_rot(port_x + 3.08, sh_y + 1.25, sh_cz, 2.55, 3.45, -1.0, DAY_WIN_GLOW, 1.04, yaw=math.pi * 0.5)
    iron.quad_rot(port_x + 3.12, sh_y + 1.25, sh_cz, 0.14, 3.45, -1.0, IRON_DARK, 1.00, yaw=math.pi * 0.5)
    add_security_hall_window(granite, iron, glow, port_x + 2.70, sh_y + 6.05, sh_cz, w=2.25, h=2.65, lit=True)
    granite.box(port_x + 1.4, sh_roof_y - 0.40, sh_cz, 3.6, 0.52, 9.3, GRANITE_LIGHT, 1.06)
    brick.gable_x(port_x - 1.5, port_x + 2.85, sh_roof_y + 0.10, sh_cz, 8.7, 3.35, BRICK_WARM, 1.04)
    slate.gable_x(port_x - 3.8, port_x + 3.25, sh_roof_y + 0.28, sh_cz, 9.5, 3.65, SLATE_MID, 1.02)
    granite.box(port_x + 2.92, sh_roof_y + 1.10, sh_cz, 0.24, 1.25, 2.40, GRANITE_LIGHT, 1.06)
    glow.box(port_x + 2.92, sh_y + 5.18, sh_cz, 0.20, 0.24, 7.6, DAY_LAMP_GLOW, 1.04)

    # Rhythmic arched windows on Security Hall +X (front) and -X (courtyard) facades
    for wz in (-11.6, -7.8, 7.8, 11.6):
        add_security_hall_window(granite, iron, glow, port_x, sh_y + 1.95, sh_cz + wz, w=1.55, h=2.65, lit=True)
        add_security_hall_window(granite, iron, glow, port_x, sh_y + 6.05, sh_cz + wz, w=1.55, h=2.65, lit=True)
    for wz in (-10.5, -3.5, 3.5, 10.5):
        add_security_hall_window(granite, iron, glow, sh_cx - sh_w * 0.5, sh_y + 1.95, sh_cz + wz, w=1.55, h=2.55, lit=(abs(wz) < 8), with_header=False)
        add_security_hall_window(granite, iron, glow, sh_cx - sh_w * 0.5, sh_y + 6.05, sh_cz + wz, w=1.55, h=2.55, lit=True, with_header=False)
    for wz in (-9.6, 9.6):
        glow.box(port_x + 0.32, sh_y + 0.96, sh_cz + wz, 0.22, 0.24, 5.2, DAY_LAMP_GLOW, 1.00)

    # Historic connecting red-brick link corridor between Security Hall & Central Watch Hall
    skirt.box(8.0, -4.4, 8.5, 9.2, 4.9, 5.2, SKIRT_STONE, 0.96, cap_top=False)
    brick.box(8.0, 0.5, 8.5, 9.0, 5.8, 4.8, BRICK_MAIN, 0.98, cap_top=False)
    slate.hip_roof(8.0, 6.3, 8.5, 9.6, 5.5, 8.2, 0.25, 1.85, SLATE_DARK, 1.00)

    # =========================================================================
    # 2. CENTRAL WATCH HALL (중앙사, hub of #254): X = -11.0..+4.2, Z = -15.2..+11.0
    # =========================================================================
    cw_cx, cw_cz, cw_y = -3.4, -2.1, 0.55
    skirt.box(cw_cx, -4.5, cw_cz, 15.6, 5.1, 26.2, SKIRT_STONE, 0.96, cap_top=False)
    granite.box(cw_cx, cw_y, cw_cz, 15.5, 0.85, 26.0, GRANITE_BASE, 1.00, cap_top=False)
    brick.box(cw_cx, cw_y + 0.85, cw_cz, 15.0, 8.40, 25.4, BRICK_MAIN, 1.00, cap_top=False)
    granite.box(cw_cx, cw_y + 4.90, cw_cz, 15.35, 0.30, 25.75, GRANITE_WHITE, 1.02, cap_top=False)
    granite.box(cw_cx, cw_y + 8.95, cw_cz, 15.55, 0.38, 25.95, GRANITE_LIGHT, 1.04)
    slate.hip_roof(cw_cx, cw_y + 9.32, cw_cz, 16.4, 26.8, 1.0, 14.5, 3.85, SLATE_DARK, 1.00)
    brick.box(cw_cx, cw_y + 12.2, cw_cz - 4.0, 5.8, 1.85, 5.8, BRICK_DARK, 0.98, cap_top=False)
    glow.box(cw_cx, cw_y + 12.55, cw_cz - 4.0, 5.95, 1.05, 5.95, DAY_WIN_GLOW, 1.02, cap_top=False)
    slate.hip_roof(cw_cx, cw_y + 14.05, cw_cz - 4.0, 6.8, 6.8, 0.3, 0.3, 1.95, SLATE_MID, 1.04)
    for wz in (-8.5, -2.8, 2.8, 8.5):
        glow.quad_rot(cw_cx + 7.58, cw_y + 5.75, cw_cz + wz, 1.55, 2.25, -1.0, DAY_WIN_GLOW, 1.00, yaw=math.pi * 0.5)

    # =========================================================================
    # 3. RADIATING PRISON CELLBLOCK WINGS (제10, 11, 12옥사) + WORKHOUSE (제9옥사/공작사)
    # =========================================================================
    build_cellblock_wing(
        brick, granite, slate, iron, skirt, glow,
        cx=-3.9, cz=-40.5, length=50.0, width=10.8, y_base=0.25, yaw=math.pi * 0.5,
        n_bays=7, skirt_depth=4.7, with_clerestory=True
    )

    w11_yaw = math.atan2(38.0, 38.0)
    for scx, scz, slen, sy in (
        (-20.2, -26.5, 19.5, 1.45),
        (-33.5, -39.5, 19.5, 3.85),
        (-46.8, -52.5, 19.5, 6.35),
    ):
        build_cellblock_wing(
            brick, granite, slate, iron, skirt, glow,
            cx=scx, cz=scz, length=slen, width=10.6, y_base=sy, yaw=w11_yaw,
            n_bays=3, skirt_depth=5.2, with_clerestory=True
        )

    build_cellblock_wing(
        brick, granite, slate, iron, skirt, glow,
        cx=-27.2, cz=-7.6, length=19.2, width=9.8, y_base=1.80, yaw=0.0,
        n_bays=3, skirt_depth=4.8, with_clerestory=True
    )
    build_cellblock_wing(
        brick, granite, slate, iron, skirt, glow,
        cx=-45.6, cz=-7.6, length=19.2, width=9.8, y_base=3.75, yaw=0.0,
        n_bays=3, skirt_depth=5.0, with_clerestory=True
    )

    build_cellblock_wing(
        brick, granite, slate, iron, skirt, glow,
        cx=-37.4, cz=26.4, length=38.8, width=9.5, y_base=2.85, yaw=0.0,
        n_bays=6, skirt_depth=5.2, with_clerestory=True
    )

    # =========================================================================
    # 4. RED-BRICK PERIMETER WALL, MAIN GATE & OCTAGONAL WATCHTOWER (망루)
    # =========================================================================
    wall_h = 4.20
    for z0, z1 in ((-7.5, 18.8), (27.2, 40.5)):
        wlen = z1 - z0
        wcz = 0.5 * (z0 + z1)
        skirt.box(34.6, -4.5, wcz, 1.05, 4.9, wlen + 0.2, SKIRT_BRICK, 0.94, cap_top=False)
        granite.box(34.6, 0.20, wcz, 0.96, 0.65, wlen + 0.1, GRANITE_BASE, 0.98, cap_top=False)
        brick.box(34.6, 0.85, wcz, 0.72, wall_h, wlen, BRICK_WALL, 0.98, cap_top=False)
        granite.box(34.6, 0.85 + wall_h, wcz, 0.96, 0.28, wlen + 0.15, GRANITE_WHITE, 1.04)
        n_p = max(2, int(wlen / 7.5))
        for pi in range(1, n_p):
            pz = z0 + pi * (wlen / n_p)
            brick.box(34.6, 0.85, pz, 1.12, wall_h + 0.18, 0.75, BRICK_DARK, 0.95)

    for gz in (18.8, 27.2):
        brick.box(34.6, 0.60, gz, 1.85, 5.40, 1.85, BRICK_WARM, 1.02)
        granite.box(34.6, 0.40, gz, 2.05, 0.75, 2.05, GRANITE_BASE, 1.02)
        granite.box(34.6, 5.85, gz, 2.15, 0.48, 2.15, GRANITE_LIGHT, 1.06)
        glow.box(34.6, 6.33, gz, 0.72, 0.82, 0.72, DAY_LAMP_GLOW, 1.05)
        iron.box(34.6, 7.15, gz, 0.92, 0.18, 0.92, IRON_DARK, 1.00)
    for gz in (19.9, 26.1):
        iron.box(34.2, 0.75, gz, 0.14, 3.30, 1.45, IRON_DARK, 1.00)

    s_len = 49.5
    s_cx = 9.6
    skirt.box(s_cx, -4.2, 40.5, s_len, 4.9, 1.05, SKIRT_BRICK, 0.94, cap_top=False)
    granite.box(s_cx, 0.45, 40.5, s_len, 0.75, 0.96, GRANITE_BASE, 0.98, cap_top=False)
    brick.box(s_cx, 1.20, 40.5, s_len, wall_h, 0.72, BRICK_WALL, 0.98, cap_top=False)
    granite.box(s_cx, 1.20 + wall_h, 40.5, s_len, 0.28, 0.96, GRANITE_WHITE, 1.04)
    for pi in range(6):
        px = -12.0 + pi * 8.2
        brick.box(px, 1.20, 40.5, 0.75, wall_h + 0.18, 1.12, BRICK_DARK, 0.95)

    # Signature Octagonal Red-Brick Corner Watchtower (망루) at front-south corner (34.6, 40.5)
    wt_x, wt_z, wt_y = 34.6, 40.5, 0.35
    skirt.cylinder(wt_x, -4.6, wt_z, 3.05, 2.85, 5.0, 8, SKIRT_STONE, 0.95, cap_top=False)
    granite.cylinder(wt_x, wt_y, wt_z, 2.85, 2.68, 1.20, 8, GRANITE_BASE, 1.02, cap_top=False)
    brick.cylinder(wt_x, wt_y + 1.20, wt_z, 2.62, 2.22, 6.45, 8, BRICK_WARM, 1.02, cap_top=False)
    granite.cylinder(wt_x, wt_y + 7.65, wt_z, 2.38, 2.72, 0.58, 8, GRANITE_LIGHT, 1.05, cap_top=True)
    brick.cylinder(wt_x, wt_y + 8.22, wt_z, 2.48, 2.48, 0.88, 8, BRICK_DARK, 0.98, cap_top=False)
    glow.cylinder(wt_x, wt_y + 9.10, wt_z, 2.34, 2.34, 1.65, 8, DAY_WIN_GLOW, 1.05, cap_top=False)
    for k in range(8):
        a = 2.0 * math.pi * k / 8.0 + math.pi / 8.0
        iron.box(wt_x + math.cos(a) * 2.38, wt_y + 9.08, wt_z + math.sin(a) * 2.38, 0.20, 1.72, 0.20, IRON_DARK, 1.00)
    granite.cylinder(wt_x, wt_y + 10.75, wt_z, 2.66, 2.72, 0.34, 8, GRANITE_WHITE, 1.05, cap_top=True)
    slate.cylinder(wt_x, wt_y + 11.08, wt_z, 2.95, 0.16, 3.15, 8, SLATE_DARK, 1.02, cap_top=True, cap_bot=True)
    iron.cylinder(wt_x, wt_y + 14.15, wt_z, 0.12, 0.04, 1.35, 6, IRON_DARK, 1.05, cap_top=True)

    # Compact matching NE corner guard turret at (34.6, -7.5)
    nt_x, nt_z = 34.6, -7.5
    skirt.cylinder(nt_x, -4.6, nt_z, 2.15, 2.05, 4.9, 8, SKIRT_STONE, 0.95, cap_top=False)
    brick.cylinder(nt_x, 0.30, nt_z, 2.00, 1.78, 5.20, 8, BRICK_MAIN, 1.00, cap_top=False)
    granite.cylinder(nt_x, 5.50, nt_z, 1.96, 2.12, 0.42, 8, GRANITE_LIGHT, 1.04, cap_top=True)
    glow.cylinder(nt_x, 5.92, nt_z, 1.82, 1.82, 1.25, 8, DAY_WIN_GLOW, 1.04, cap_top=False)
    slate.cylinder(nt_x, 7.17, nt_z, 2.28, 0.14, 2.35, 8, SLATE_DARK, 1.02, cap_top=True, cap_bot=True)

    # Front courtyard heritage brick paving apron between Security Hall & Main Gate
    skirt.box(32.5, -4.4, 23.0, 4.6, 4.78, 30.0, SKIRT_STONE, 0.96, cap_top=True)
    granite.box(32.5, 0.38, 23.0, 4.2, 0.10, 11.0, GRANITE_BASE, 1.02, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    brick   = BucketBuilder("Red_Brick_Heritage",          roughness=0.80, metallic=0.03)
    granite = BucketBuilder("White_Granite_Quoins_Plinth", roughness=0.74, metallic=0.04)
    slate   = BucketBuilder("Charcoal_Slate_Roofs",        roughness=0.62, metallic=0.14)
    iron    = BucketBuilder("Dark_Iron_Frames_Bars",       roughness=0.34, metallic=0.68)
    skirt   = BucketBuilder("Dark_Stone_Brick_Skirt",      roughness=0.86, metallic=0.03)
    glow    = BucketBuilder("Memorial_Floodlight_Glow",    roughness=0.24, metallic=0.06,
                            emissive_rgb=(1.00, 0.72, 0.34), emissive_strength=1.75)

    build_seodaemun_prison(brick, granite, slate, iron, skirt, glow)

    objs = [b.to_object() for b in (brick, granite, slate, iron, skirt, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seodaemun-prison] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[seodaemun-prison] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
