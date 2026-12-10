"""
scripts/blender/gen_a62_jongno_tower.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A62 Jongno-gu Jong-ro 51 Jongno Tower (종로타워, Rafael Vinoly 1999)
(37.570759, 126.983619, ry = -0.785 rad, demY = 40.69 m, h = 133.5 m, replacing c_0_-1 #104 & hlod #155)
Zero-JS GLB Hero Asset (`public/models/heroes/jongno-tower.glb`, +0 B JS), paired with
`farShapes["jongno-tower"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact surveyed 2,074 m2 curved-lens footprint of c_0_-1 #104;
+Z faces SW directly onto Jonggak Station Intersection & Bosingak A33; -Z is NE apex with surveyed
circular shaft bulge; preserves Bosingak A33, Gran Seoul, SC Bank & Jongno/Ujeongguk-ro roads 100%):
  - Deep -4.00 m dark charcoal-granite foundation skirt absorbing 39.45..41.22 m local grade.
  - Stepped curved-lens glazed retail podium (y = 0.0..15.5 m) with sweeping SW Jonggak atrium arc,
    terrace setbacks, and dramatic cantilevered steel-and-glass entry canopy facing Jonggak.
  - Curved blue-silver curtainwall mid-tower shaft (y = 15.5..93.5 m, 24F) with crisp horizontal
    silver-steel spandrel bands, vertical curtainwall fins, and rooftop terrace deck at y = 93.5 m.
  - Three monumental vertical structural piers rising full height (y = 0.0..131.5 m) around the
    iconic 23 m tall COMPLETELY OPEN-AIR UPPER SKY VOID (y = 93.5..116.5 m):
      1. NW steel-and-glass structural pier (Ujeongguk-ro flank)
      2. SE steel-and-glass structural pier (Jongno flank)
      3. NE cylindrical glazed elevator core shaft rising from the surveyed rear bulge (0, -14.5)
  - Signature hovering cantilevered curved-oval Top Cloud glass ring / sky-deck (y = 116.5..133.5 m)
    spanning across all 3 piers on exposed structural steel transfer trusses, glowing radiantly
    at night alongside the sky-void soffit halo, elevator core light streak, and warm office bands!

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Silver_Steel_Piers_Truss     (roughness 0.30, metallic 0.78, non-emissive)
  2. Dark_Granite_Podium_Base     (roughness 0.76, metallic 0.06, non-emissive)
  3. Blue_Silver_Curtainwall_Glass(roughness 0.12, metallic 0.72, non-emissive)
  4. Dark_Structural_Steel        (roughness 0.36, metallic 0.80, non-emissive)
  5. Warm_Office_Bands_Glow       (roughness 0.16, metallic 0.10, warm amber corporate bands & lobby)
  6. TopCloud_Crown_Ring_Glow     (roughness 0.14, metallic 0.12, luminous Top Cloud & sky-void halo)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a62_jongno_tower.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "jongno-tower.glb")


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


# Rafael Vinoly sleek titanium-silver steel, blue-silver curtainwall & dark granite palette
SILVER_MAIN     = 0xc4ccd4
SILVER_LIGHT    = 0xdce3ea
SILVER_MID      = 0x9aa4b0

GRANITE_SKIRT   = 0x2c3036
GRANITE_PODIUM  = 0x454a52
ROOF_DARK       = 0x363b42

GLASS_CURTAIN   = 0x3b5c78
GLASS_DEEP      = 0x284056
GLASS_TOPCLOUD  = 0x4b7496

STEEL_DARK      = 0x242a32
STEEL_TRUSS     = 0x353e48

DAY_OFFICE_WARM = 0x314558
DAY_TOPCLOUD    = 0x466884
DAY_HALO_SOFFIT = 0xd2dce6

SKIRT_Y = -4.00


def lens_polygon(rx, z_front, z_back, n_arc=10):
    """Build smooth symmetric curved-lens polygon in (x, z) matching Jongno Tower's iconic oval-wing plan."""
    pts = []
    # Front (+Z) convex arc from -rx to +rx
    for i in range(n_arc + 1):
        u = -1.0 + 2.0 * (i / n_arc)  # -1..+1
        x = u * rx
        # Smooth arch curve peaking at z_front when u=0, meeting tip at z_tip
        z_tip = (z_front + z_back) * 0.25
        z = z_tip + (z_front - z_tip) * math.sqrt(max(0.0, 1.0 - u * u))
        pts.append((x, z))
    # Back (-Z) arc from +rx back to -rx
    for i in range(1, n_arc):
        u = 1.0 - 2.0 * (i / n_arc)
        x = u * rx
        z_tip = (z_front + z_back) * 0.25
        z = z_tip - (z_tip - z_back) * math.sqrt(max(0.0, 1.0 - u * u))
        pts.append((x, z))
    return pts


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

    def poly_prism(self, pts_xz, y0, h, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        """Verified outward-normal prism for arbitrary 2D polygon in (x, z)."""
        n = len(pts_xz)
        area2 = sum(pts_xz[i][0] * pts_xz[(i + 1) % n][1] - pts_xz[(i + 1) % n][0] * pts_xz[i][1] for i in range(n))
        # area2 < 0 in (x, z) => CCW in Blender (x, -z) => (bot[i], bot[j], top[j], top[i]) faces outward!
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
                self.bm.faces.new((bot[i], bot[j], top[j], top[i])).smooth = smooth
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

    def cylinder(self, cx, y0, cz, r_bot, r_top, h, n_seg, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        """Verified outward-normal cylinder."""
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot, top = [], []
        for i in range(n_seg):
            a = 2.0 * math.pi * i / n_seg
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            top.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                self.bm.faces.new((bot[j], bot[i], top[i], top[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.01:
            try:
                self.bm.faces.new(list(reversed(top))).smooth = False
            except ValueError:
                pass
        if cap_bot and r_bot > 0.01:
            try:
                self.bm.faces.new(bot).smooth = False
            except ValueError:
                pass

    def beam(self, p0, p1, thick, hex_c, shade=1.0):
        """Outward-normal structural steel truss strut from p0 to p1."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        if ln < 1e-4:
            return
        tx, ty, tz = dx / ln, dy / ln, dz / ln
        ux, uy, uz = (0.0, 1.0, 0.0) if abs(ty) < 0.9 else (1.0, 0.0, 0.0)
        sx = ty * uz - tz * uy
        sy = tz * ux - tx * uz
        sz = tx * uy - ty * ux
        sl = math.sqrt(sx * sx + sy * sy + sz * sz) or 1.0
        sx, sy, sz = sx / sl * thick, sy / sl * thick, sz / sl * thick
        bx = sy * tz - sz * ty
        by = sz * tx - sx * tz
        bz = sx * ty - sy * tx
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        offs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        v0 = [self._v((p0[0] + o[0] * sx + o[1] * bx, p0[1] + o[0] * sy + o[1] * by, p0[2] + o[0] * sz + o[1] * bz), rgba) for o in offs]
        v1 = [self._v((p1[0] + o[0] * sx + o[1] * bx, p1[1] + o[0] * sy + o[1] * by, p1[2] + o[0] * sz + o[1] * bz), rgba) for o in offs]
        for i in range(4):
            j = (i + 1) % 4
            try:
                self.bm.faces.new((v0[i], v0[j], v1[j], v1[i])).smooth = False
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


def build_jongno_tower(silver, granite, glass, dark_steel, warm_glow, crown_glow):
    # 1. Deep -4.00 m Dark Granite Skirt & Stepped Curved-Lens Podium (y = -4.0..16.2 m)
    podium_outer = lens_polygon(rx=35.4, z_front=18.2, z_back=-20.4, n_arc=8)
    podium_tier1 = lens_polygon(rx=34.2, z_front=17.4, z_back=-19.4, n_arc=8)
    podium_tier2 = lens_polygon(rx=31.0, z_front=15.0, z_back=-17.6, n_arc=8)

    granite.poly_prism(podium_outer, SKIRT_Y, 0.55 - SKIRT_Y, GRANITE_SKIRT, 0.98)
    granite.poly_prism(podium_tier1, 0.55, 0.45, GRANITE_PODIUM, 1.04)

    glass.poly_prism(podium_tier1, 1.00, 9.40, GLASS_DEEP, 1.02, cap_top=False, smooth=True)
    warm_glow.poly_prism(lens_polygon(34.35, 17.52, -19.50, 8), 1.80, 7.60, DAY_OFFICE_WARM, 1.02, cap_top=False, smooth=True)
    # Vertical dark-steel lobby curtainwall mullions across SW podium curve (breaks night glow into crisp bays)
    for i in range(1, 10):
        u = -1.0 + 2.0 * (i / 10.0)
        mx = u * 34.45
        mz = -0.5 + 18.1 * math.sqrt(max(0.0, 1.0 - u * u))
        dark_steel.box(mx, 1.00, mz, 0.55, 9.40, 0.55, STEEL_DARK, 1.02, cap_top=False)
    silver.poly_prism(lens_polygon(34.7, 17.8, -19.8, 8), 5.60, 0.55, SILVER_MAIN, 1.04, cap_top=False, cap_bot=False)
    silver.poly_prism(lens_polygon(34.8, 17.9, -19.9, 8), 10.30, 0.75, SILVER_LIGHT, 1.06, cap_top=True, cap_bot=False)
    granite.poly_prism(podium_tier1, 10.95, 0.25, ROOF_DARK, 0.96)

    glass.poly_prism(podium_tier2, 11.10, 4.90, GLASS_CURTAIN, 1.02, cap_top=False, smooth=True)
    silver.poly_prism(lens_polygon(31.5, 15.4, -18.0, 8), 15.85, 0.65, SILVER_LIGHT, 1.06, cap_top=True, cap_bot=False)
    granite.poly_prism(podium_tier2, 16.40, 0.25, ROOF_DARK, 0.96)

    # Grand cantilevered steel-and-glass entrance canopy facing SW Jonggak Intersection (+Z)
    dark_steel.box(0.0, 5.20, 18.8, 16.5, 0.45, 4.8, STEEL_DARK, 1.04, cap_top=True, cap_bot=True)
    silver.box(0.0, 5.55, 18.8, 17.0, 0.24, 5.1, SILVER_LIGHT, 1.06, cap_top=True)
    warm_glow.box(0.0, 5.02, 18.8, 14.5, 0.16, 3.6, DAY_HALO_SOFFIT, 1.04, cap_top=False)

    # 2. Main Curved Mid-Tower Body (5F..24F, y = 16.5..93.5 m -- STOPS at 93.5 m to open the Sky Void!)
    mid_body = lens_polygon(rx=24.8, z_front=11.6, z_back=-11.8, n_arc=8)
    mid_spandrel = lens_polygon(rx=25.2, z_front=12.0, z_back=-12.2, n_arc=8)
    mid_glow_poly = lens_polygon(rx=24.98, z_front=11.78, z_back=-11.98, n_arc=8)

    glass.poly_prism(mid_body, 16.50, 77.00, GLASS_CURTAIN, 1.02, cap_top=False, smooth=True)
    # 12 bold architectural horizontal silver-steel spandrel bands + rhythmic glowing office ribbons
    n_mid_fl = 12
    mid_fl_h = 77.00 / n_mid_fl
    for fi in range(n_mid_fl):
        fy0 = 16.50 + fi * mid_fl_h
        sp_h = 1.25 if fi in (0, 6, 11) else 0.92
        sp_c = SILVER_LIGHT if fi in (6, 11) else SILVER_MAIN
        silver.poly_prism(mid_spandrel, fy0, sp_h, sp_c, 1.03, cap_top=False, smooth=True)
        if (fi * 5 + 1) % 7 in (0, 2, 3, 5):
            warm_glow.poly_prism(mid_glow_poly, fy0 + sp_h + 0.35, mid_fl_h - sp_h - 0.85,
                                 DAY_OFFICE_WARM, 1.02, cap_top=False, smooth=True)

    # Sky-void floor terrace parapet at y = 93.5 m
    silver.poly_prism(lens_polygon(25.6, 12.4, -12.4, 8), 93.10, 1.15, SILVER_LIGHT, 1.06, cap_top=True, cap_bot=False)
    granite.poly_prism(mid_body, 94.15, 0.25, ROOF_DARK, 0.96)
    for i in range(1, 8):
        u = -1.0 + 2.0 * (i / 8.0)
        mx = u * 25.0
        mz = 11.8 * math.sqrt(max(0.0, 1.0 - u * u))
        dark_steel.box(mx, 16.50, mz, 0.38, 77.00, 0.38, STEEL_DARK, 1.00, cap_top=False)

    # 3. THREE MONUMENTAL VERTICAL STRUCTURAL PIERS (y = 0.0..131.5 m, framing the 94.2..115.2 m Open Sky Void!)
    for side in (-1.0, 1.0):
        px = side * 22.2
        pz = 1.6
        pyaw = -side * 0.26
        glass.box(px, 0.50, pz, 8.6, 130.5, 11.8, GLASS_DEEP, 1.02, cap_top=True, yaw=pyaw)
        cs, sn = math.cos(pyaw), math.sin(pyaw)
        for dx in (-4.25, 4.25):
            for dz in (-5.85, 5.85):
                bx = px + dx * cs + dz * sn
                bz = pz - dx * sn + dz * cs
                silver.box(bx, 0.50, bz, 1.25, 131.0, 1.25, SILVER_LIGHT, 1.06, cap_top=True, yaw=pyaw)
        for by in (24, 48, 72, 93, 101, 109, 117, 126):
            is_void = (92 <= by <= 118)
            silver.box(px, float(by), pz, 9.1, 1.05 if is_void else 0.80, 12.3,
                       SILVER_LIGHT if is_void else SILVER_MID, 1.05, cap_top=False, cap_bot=False, yaw=pyaw)
        inner_dx = -side * 4.45
        ix = px + inner_dx * cs
        iz = pz - inner_dx * sn
        crown_glow.box(ix, 94.2, iz, 0.32, 22.0, 1.40, DAY_HALO_SOFFIT, 1.05, cap_top=False, yaw=pyaw)

    # 3c. Third Pier: NE Rear Cylindrical Glazed Elevator Core Shaft (center = (0.0, -14.6), radius = 7.2 m)
    cy_x, cy_z = 0.0, -14.6
    granite.cylinder(cy_x, SKIRT_Y, cy_z, 7.50, 7.50, 0.80 - SKIRT_Y, 12, GRANITE_SKIRT, 0.98, cap_top=False)
    glass.cylinder(cy_x, 0.80, cy_z, 7.15, 7.15, 131.5, 12, GLASS_CURTAIN, 1.03, cap_top=True)
    for ry in (24.0, 48.0, 72.0, 93.8, 102.0, 110.0, 117.0, 131.8):
        silver.cylinder(cy_x, ry, cy_z, 7.55, 7.55, 0.90, 12, SILVER_LIGHT, 1.06, cap_top=False, cap_bot=False)
    for k in range(4):
        a = k * (math.pi * 0.5) + math.pi * 0.25
        silver.box(cy_x + math.cos(a) * 7.25, 0.80, cy_z + math.sin(a) * 7.25, 0.90, 131.5, 0.90, SILVER_MAIN, 1.04, cap_top=True)
    crown_glow.box(0.0, 18.0, cy_z + 7.22, 2.40, 112.0, 0.36, DAY_TOPCLOUD, 1.06, cap_top=False)

    # 4. SIGNATURE HOVERING CANTILEVERED CURVED-GLASS TOP CLOUD OVAL RING / SKY-DECK (y = 115.2..133.5 m)
    truss_y0 = 115.20
    truss_y1 = 117.60
    dark_steel.box(0.0, truss_y0, 1.8, 56.0, 0.85, 1.40, STEEL_TRUSS, 1.04, cap_top=True, cap_bot=True)
    dark_steel.box(0.0, truss_y1 - 0.85, 1.8, 58.0, 0.85, 1.40, STEEL_TRUSS, 1.04, cap_top=True, cap_bot=True)
    dark_steel.box(0.0, truss_y0, -4.2, 50.0, 0.85, 1.40, STEEL_TRUSS, 1.02, cap_top=True, cap_bot=True)
    truss_xs = (-21.0, -14.0, -7.0, 0.0, 7.0, 14.0, 21.0)
    for i in range(len(truss_xs) - 1):
        xa, xb = truss_xs[i], truss_xs[i + 1]
        y_a = truss_y0 + 0.4 if (i % 2 == 0) else truss_y1 - 0.4
        y_b = truss_y1 - 0.4 if (i % 2 == 0) else truss_y0 + 0.4
        dark_steel.beam((xa, y_a, 1.8), (xb, y_b, 1.8), 0.38, STEEL_DARK, 1.04)
        dark_steel.beam((xa, y_b, -4.2), (xb, y_a, -4.2), 0.36, STEEL_DARK, 1.02)
    dark_steel.beam((0.0, truss_y0 + 0.4, -12.5), (-18.0, truss_y1 - 0.4, 0.5), 0.55, STEEL_TRUSS, 1.04)
    dark_steel.beam((0.0, truss_y0 + 0.4, -12.5), ( 18.0, truss_y1 - 0.4, 0.5), 0.55, STEEL_TRUSS, 1.04)

    tc_soffit = lens_polygon(rx=31.8, z_front=11.6, z_back=-13.8, n_arc=10)
    tc_glass  = lens_polygon(rx=31.0, z_front=11.0, z_back=-13.2, n_arc=10)
    tc_glow   = lens_polygon(rx=31.22, z_front=11.20, z_back=-13.38, n_arc=10)
    tc_crown  = lens_polygon(rx=32.8, z_front=12.4, z_back=-14.6, n_arc=10)

    silver.poly_prism(tc_soffit, 117.20, 1.25, SILVER_LIGHT, 1.06, cap_top=True, cap_bot=True, smooth=True)
    crown_glow.poly_prism(lens_polygon(29.8, 10.2, -12.4, 10), 116.88, 0.36, DAY_HALO_SOFFIT, 1.06, cap_top=False, cap_bot=True, smooth=True)

    glass.poly_prism(tc_glass, 118.45, 12.35, GLASS_TOPCLOUD, 1.06, cap_top=False, smooth=True)
    crown_glow.poly_prism(tc_glow, 119.10, 3.10, DAY_TOPCLOUD, 1.06, cap_top=False, smooth=True)
    crown_glow.poly_prism(tc_glow, 123.10, 3.20, DAY_TOPCLOUD, 1.08, cap_top=False, smooth=True)
    crown_glow.poly_prism(tc_glow, 127.20, 2.90, DAY_TOPCLOUD, 1.06, cap_top=False, smooth=True)

    silver.poly_prism(lens_polygon(31.6, 11.5, -13.6, 10), 122.40, 0.52, SILVER_LIGHT, 1.05, cap_top=False, smooth=True)
    silver.poly_prism(lens_polygon(31.6, 11.5, -13.6, 10), 126.50, 0.52, SILVER_LIGHT, 1.05, cap_top=False, smooth=True)
    for pt in tc_soffit[::2]:
        silver.box(pt[0], 118.40, pt[1], 0.42, 12.50, 0.42, SILVER_MAIN, 1.04, cap_top=False)

    silver.poly_prism(tc_crown, 130.80, 1.55, SILVER_LIGHT, 1.08, cap_top=True, cap_bot=True, smooth=True)
    granite.poly_prism(tc_glass, 132.30, 0.28, ROOF_DARK, 0.98, cap_top=True)
    silver.poly_prism(lens_polygon(22.0, 6.2, -9.2, 8), 132.40, 1.10, SILVER_MID, 1.02, cap_top=True)
    crown_glow.poly_prism(lens_polygon(32.95, 12.55, -14.75, 10), 131.35, 0.45, DAY_HALO_SOFFIT, 1.08, cap_top=False, smooth=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    silver     = BucketBuilder("Silver_Steel_Piers_Truss",      roughness=0.30, metallic=0.78)
    granite    = BucketBuilder("Dark_Granite_Podium_Base",      roughness=0.76, metallic=0.06)
    glass      = BucketBuilder("Blue_Silver_Curtainwall_Glass", roughness=0.12, metallic=0.72)
    dark_steel = BucketBuilder("Dark_Structural_Steel",         roughness=0.36, metallic=0.80)
    warm_glow  = BucketBuilder("Warm_Office_Bands_Glow",        roughness=0.16, metallic=0.10,
                               emissive_rgb=(1.00, 0.82, 0.50), emissive_strength=1.60)
    crown_glow = BucketBuilder("TopCloud_Crown_Ring_Glow",      roughness=0.14, metallic=0.12,
                               emissive_rgb=(0.86, 0.94, 1.00), emissive_strength=2.10)

    build_jongno_tower(silver, granite, glass, dark_steel, warm_glow, crown_glow)

    objs = [b.to_object() for b in (silver, granite, glass, dark_steel, warm_glow, crown_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[jongno-tower] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[jongno-tower] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
