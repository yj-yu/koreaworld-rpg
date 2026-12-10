"""
scripts/blender/gen_a51_gwanghwamun_statues.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A51 Jongno-gu Sejong-daero Gwanghwamun Square Twin Monuments:
  1. Seated Bronze King Sejong the Great Statue (37.57295, 126.97687, local lz = -107.6 m)
  2. Standing Bronze Admiral Yi Sun-sin Statue  (37.57102, 126.97695, local lz = +106.6 m)
Anchored at midpoint (37.57198, 126.97691), rotated by ry = +0.029 rad along Sejong-daero.
Zero-JS GLB Hero Asset (`public/models/heroes/gwanghwamun-statues.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["gwanghwamun-statues"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Elevation & Grounding:
  - Midpoint anchor DEM = 37.74 m.
  - King Sejong site DEM = 37.79 m (range 37.70..37.99 m) -> local plaza deck at y = +0.18 m with -2.50 m granite skirt.
  - Admiral Yi site DEM  = 38.10 m (range 38.02..38.41 m) -> local plaza deck at y = +0.46 m with -2.50 m granite skirt.
  - Both monuments face South (+Z) down Sejong-daero and stay strictly clear of the east carriageway and west Sejong Center.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Pedestal_Pool      (roughness 0.78, metallic 0.04, non-emissive)
  2. Bronze_Statues_Sculptures  (roughness 0.36, metallic 0.76, non-emissive)
  3. Gold_Gilt_Relief           (roughness 0.28, metallic 0.86, non-emissive)
  4. Fountain_Water_Pool        (roughness 0.12, metallic 0.56, non-emissive)
  5. Night_Glow_Warm_Uplights   (roughness 0.22, metallic 0.06, warm amber monument uplights)
  6. Night_Glow_Fountain_Cyan   (roughness 0.18, metallic 0.08, aqua fountain basin night glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a51_gwanghwamun_statues.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "gwanghwamun-statues.glb")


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


# Curated Gwanghwamun Granite, Royal Bronze, Gilt & Fountain Palette
SKIRT_GRANITE   = 0x6c6962  # Deep foundation retaining skirt
GRANITE_MAIN    = 0xd8d3c8  # Pale Korean granite pedestals & fluted column
GRANITE_LIGHT   = 0xe6e1d6  # Sunlit granite cornices, steps & sculpted rims
GRANITE_MID     = 0xbfb9ad  # Shadowed stone risers, reliefs & fountain basin walls
GRANITE_DARK    = 0x8f8a80  # Recessed fluting grooves & curb reveals

BRONZE_MAIN     = 0x5c4732  # Royal patinated bronze statue body
BRONZE_LIGHT    = 0x7d6242  # Sun-catching bronze shoulders, robe folds & sword
BRONZE_DARK     = 0x3b2f23  # Deeply recessed armor/robe creases & throne shadow
BRONZE_PATINA   = 0x485146  # Subtle historic verdigris bronze undertone on Turtle Ship & drums

GOLD_MAIN       = 0xc99c3c  # Gilt dragon throne crest, crown & ceremonial plaques
GOLD_BRIGHT     = 0xe4ba55  # Burnished gold highlights on instruments & emblems

WATER_DEEP      = 0x1d475e  # Reflecting fountain pool surface
WATER_JET       = 0x7ac3dc  # Stylized sunlit fountain water arcs

DAY_WARM_LED    = 0xe4d5b2  # Warm monument uplight strips by day
DAY_CYAN_LED    = 0x5c94ad  # Subtle fountain basin LED bars by day

SKIRT_Y = -2.50
SEJONG_Z = -107.60
SEJONG_Y = 0.18
YI_Z = 106.60
YI_Y = 0.46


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

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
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

    def frustum_box(self, cx, y0, cz, w0, d0, w1, d1, h, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        y1 = y0 + h
        hx0, hz0 = w0 * 0.5, d0 * 0.5
        hx1, hz1 = w1 * 0.5, d1 * 0.5
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((cx - hx0, y0, cz - hz0), r0)
        b10 = self._v((cx + hx0, y0, cz - hz0), r0)
        b11 = self._v((cx + hx0, y0, cz + hz0), r0)
        b01 = self._v((cx - hx0, y0, cz + hz0), r0)
        t00 = self._v((cx - hx1, y1, cz - hz1), r1)
        t10 = self._v((cx + hx1, y1, cz - hz1), r1)
        t11 = self._v((cx + hx1, y1, cz + hz1), r1)
        t01 = self._v((cx - hx1, y1, cz + hz1), r1)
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

    def cyl(self, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True, rot=0.0):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb, vt = [], []
        for i in range(segs):
            a = rot + (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            vb.append(self._v((cx + ca * rx0, y0, cz + sa * rz0), r0))
            vt.append(self._v((cx + ca * rx1, y1, cz + sa * rz1), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((vb[j], vb[i], vt[i], vt[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and rx1 > 1e-4:
            ct = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, vt[j], vt[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and rx0 > 1e-4:
            cb = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, vb[i], vb[j])).smooth = False
                except ValueError:
                    pass

    def ellipsoid(self, cx, cy, cz, rx, ry, rz, segs, rings, hex_c, shade=1.0, smooth=True):
        c_bot = hex_rgb(hex_c, shade * 0.86)
        c_top = hex_rgb(hex_c, shade * 1.08)
        v_bot = self._v((cx, cy - ry, cz), (*c_bot, 1.0))
        v_top = self._v((cx, cy + ry, cz), (*c_top, 1.0))
        grid = []
        for r in range(1, rings):
            phi = -math.pi * 0.5 + (r / rings) * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            sh = shade * (0.86 + 0.22 * (sp * 0.5 + 0.5))
            c = hex_rgb(hex_c, sh)
            rgba = (c[0], c[1], c[2], 1.0)
            row = []
            for s in range(segs):
                th = (s / segs) * math.tau
                row.append(self._v((cx + rx * cp * math.cos(th), cy + ry * sp, cz + rz * cp * math.sin(th)), rgba))
            grid.append(row)
        for s in range(segs):
            sn = (s + 1) % segs
            try:
                self.bm.faces.new((v_bot, grid[0][s], grid[0][sn])).smooth = smooth
                self.bm.faces.new((v_top, grid[-1][sn], grid[-1][s])).smooth = smooth
            except ValueError:
                pass
        for r in range(len(grid) - 1):
            for s in range(segs):
                sn = (s + 1) % segs
                try:
                    self.bm.faces.new((grid[r][sn], grid[r][s], grid[r + 1][s], grid[r + 1][sn])).smooth = smooth
                except ValueError:
                    pass

    def tube_path(self, pts, rad, segs, hex_c, shade=1.0, smooth=True, closed=False):
        """Swept circular/elliptical tube along a 3D polyline pts = [(x,y,z), ...]."""
        n = len(pts)
        if n < 2:
            return
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        rings_v = []
        for i in range(n):
            p = pts[i]
            if closed:
                p_prev = pts[(i - 1) % n]
                p_next = pts[(i + 1) % n]
                tx, ty, tz = p_next[0] - p_prev[0], p_next[1] - p_prev[1], p_next[2] - p_prev[2]
            else:
                if i == 0:
                    tx, ty, tz = pts[1][0] - p[0], pts[1][1] - p[1], pts[1][2] - p[2]
                elif i == n - 1:
                    tx, ty, tz = p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]
                else:
                    tx, ty, tz = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1], pts[i + 1][2] - pts[i - 1][2]
            tl = math.hypot(tx, ty, tz) or 1.0
            tx, ty, tz = tx / tl, ty / tl, tz / tl
            # Pick stable up reference
            ux, uy, uz = (0.0, 1.0, 0.0) if abs(ty) < 0.92 else (1.0, 0.0, 0.0)
            # side = normalize(t x u)
            sx = ty * uz - tz * uy
            sy = tz * ux - tx * uz
            sz = tx * uy - ty * ux
            sl = math.hypot(sx, sy, sz) or 1.0
            sx, sy, sz = sx / sl, sy / sl, sz / sl
            # binorm = side x t
            bx = sy * tz - sz * ty
            by = sz * tx - sx * tz
            bz = sx * ty - sy * tx
            r_here = rad[i] if isinstance(rad, (list, tuple)) else rad
            ring = []
            for k in range(segs):
                a = (k / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                px = p[0] + (sx * ca + bx * sa) * r_here
                py = p[1] + (sy * ca + by * sa) * r_here
                pz = p[2] + (sz * ca + bz * sa) * r_here
                ring.append(self._v((px, py, pz), rgba))
            rings_v.append(ring)
        seg_count = n if closed else n - 1
        for i in range(seg_count):
            j = (i + 1) % n
            for k in range(segs):
                kn = (k + 1) % segs
                try:
                    self.bm.faces.new((rings_v[i][k], rings_v[i][kn], rings_v[j][kn], rings_v[j][k])).smooth = smooth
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


def build_king_sejong(granite, bronze, gold, em_warm):
    """
    Seated Bronze King Sejong the Great Monument at (0, SEJONG_Y, SEJONG_Z), facing South (+Z).
    Total height above plaza = 10.4 m (4.2 m tiered Korean granite pedestal + 6.2 m seated bronze statue).
    Includes front Joseon scientific instruments terrace: Honcheoneui, Cheugugi, Angbuilgu.
    """
    zc = SEJONG_Z
    yb = SEJONG_Y

    # 1. Deep -2.50 m granite skirt & broad 3-tier ceremonial stepped plaza pad (13.6 m x 17.6 m)
    granite.box(0.0, SKIRT_Y, zc + 1.8, 13.6, yb - SKIRT_Y + 0.16, 17.6, SKIRT_GRANITE, 0.94, cap_top=True)
    granite.box(0.0, yb + 0.16, zc + 1.4, 12.6, 0.24, 16.0, GRANITE_MAIN, 1.00, cap_top=True)
    granite.box(0.0, yb + 0.40, zc - 0.3, 10.4, 0.28, 11.4, GRANITE_LIGHT, 1.03, cap_top=True)

    # Low sculpted flanking granite wing walls framing King Sejong's pedestal
    for sx in (-1.0, 1.0):
        granite.box(sx * 4.4, yb + 0.68, zc - 0.8, 1.4, 1.05, 6.2, GRANITE_MID, 0.98, cap_top=True)
        granite.box(sx * 4.4, yb + 1.73, zc - 0.8, 1.56, 0.14, 6.4, GRANITE_LIGHT, 1.06, cap_top=True)

    # 2. Iconic White Korean Granite Tiered Pedestal (yb+0.68 .. yb+4.20 m)
    # Lower stepped molding plinth
    granite.box(0.0, yb + 0.68, zc - 0.8, 6.6, 0.55, 6.2, GRANITE_MID, 0.98, cap_top=True)
    granite.frustum_box(0.0, yb + 1.23, zc - 0.8, 6.2, 5.8, 5.6, 5.2, 0.38, GRANITE_LIGHT, 1.04, cap_top=True)
    # Main tapered white granite pedestal core
    granite.frustum_box(0.0, yb + 1.61, zc - 0.8, 5.4, 5.0, 4.9, 4.5, 2.05, GRANITE_MAIN, 1.02, cap_top=True)
    # Upper overhanging granite cornice & throne seat slab (top = yb + 4.20 m)
    granite.frustum_box(0.0, yb + 3.66, zc - 0.8, 5.0, 4.6, 5.7, 5.3, 0.26, GRANITE_LIGHT, 1.06, cap_top=True)
    granite.box(0.0, yb + 3.92, zc - 0.8, 5.8, 0.28, 5.4, GRANITE_LIGHT, 1.08, cap_top=True)

    # Front golden dragon-crest relief & calligraphy tablet on pedestal (+Z face)
    gold.box(0.0, yb + 1.95, zc + 1.62, 2.8, 1.25, 0.16, GOLD_MAIN, 1.00, cap_top=True)
    gold.box(0.0, yb + 2.15, zc + 1.72, 2.3, 0.85, 0.10, GOLD_BRIGHT, 1.06, cap_top=True)
    # Flanking relief trim bands on East/West pedestal faces
    for sx in (-1.0, 1.0):
        gold.box(sx * 2.58, yb + 2.35, zc - 0.8, 0.12, 0.65, 2.8, GOLD_MAIN, 0.98, cap_top=True)

    # Warm night uplight strips washing pedestal rim & steps
    em_warm.box(0.0, yb + 0.69, zc + 2.48, 5.8, 0.08, 0.16, DAY_WARM_LED, 1.04, cap_top=True)
    em_warm.box(0.0, yb + 3.88, zc + 1.94, 5.2, 0.08, 0.14, DAY_WARM_LED, 1.04, cap_top=True)
    for sx in (-1.0, 1.0):
        em_warm.box(sx * 3.45, yb + 0.69, zc - 0.8, 0.16, 0.08, 5.4, DAY_WARM_LED, 1.00, cap_top=True)

    # 3. Ornate Joseon Dragon Throne (Eoja) & Seated Bronze King Sejong (y = yb+4.20 .. yb+10.40 m)
    yt = yb + 4.20
    zt = zc - 0.85

    # Bronze throne base dais
    bronze.box(0.0, yt, zt, 4.1, 0.55, 3.8, BRONZE_DARK, 0.96, cap_top=True)
    bronze.box(0.0, yt + 0.55, zt, 3.7, 0.35, 3.4, BRONZE_MAIN, 1.00, cap_top=True)
    # High curved royal backrest behind King Sejong
    bronze.box(0.0, yt + 0.90, zt - 1.25, 3.4, 3.95, 0.52, BRONZE_DARK, 0.98, cap_top=True)
    bronze.frustum_box(0.0, yt + 4.85, zt - 1.25, 3.6, 0.58, 2.6, 0.42, 0.65, BRONZE_MAIN, 1.05, cap_top=True)
    # Gilded dragon aura arch on throne crest
    gold.box(0.0, yt + 4.70, zt - 0.94, 2.5, 0.48, 0.16, GOLD_MAIN, 1.06, cap_top=True)
    # Twin sculpted dragon armrests
    for sx in (-1.0, 1.0):
        bronze.box(sx * 1.62, yt + 0.90, zt - 0.15, 0.48, 1.75, 2.35, BRONZE_MAIN, 0.98, cap_top=True)
        gold.box(sx * 1.62, yt + 2.65, zt + 0.78, 0.52, 0.34, 0.58, GOLD_MAIN, 1.04, cap_top=True)

    # Seated King Sejong figure (sculpted royal Gollyongpo robes, wide knees, torso, arms, Hunminjeongeum, Ikseongwan crown)
    # Lower seated robe skirt & draped knees facing +Z
    bronze.frustum_box(0.0, yt + 0.62, zt + 0.48, 3.0, 2.5, 2.5, 2.1, 1.55, BRONZE_MAIN, 1.00, cap_top=True)
    # Draped central robe apron cascading down front of knees
    bronze.frustum_box(0.0, yt + 0.50, zt + 1.25, 1.35, 0.75, 1.15, 0.55, 1.60, BRONZE_LIGHT, 1.06, cap_top=True)
    # Left & right knees / thighs
    for sx in (-1.0, 1.0):
        bronze.ellipsoid(sx * 0.88, yt + 1.75, zt + 0.92, 0.62, 0.58, 0.85, 8, 4, BRONZE_MAIN, 1.04)
        # Royal boots peeking under robe hem
        bronze.ellipsoid(sx * 0.76, yt + 0.68, zt + 1.58, 0.32, 0.24, 0.48, 6, 3, BRONZE_DARK, 0.96)
    # Broad regal torso & dragon-embroidered chest (Gollyongpo)
    bronze.cyl(0.0, yt + 2.00, zt - 0.05, 1.18, 0.88, 1.28, 0.92, 2.15, 10, BRONZE_MAIN, 1.02)
    # Golden royal chest badge (Hyungbae) & waist belt (Gakdae)
    gold.ellipsoid(0.0, yt + 3.45, zt + 0.78, 0.46, 0.42, 0.16, 8, 4, GOLD_MAIN, 1.06)
    gold.cyl(0.0, yt + 2.48, zt + 0.02, 1.24, 0.94, 1.24, 0.94, 0.24, 10, GOLD_MAIN, 1.02, cap_top=False)
    # Wide draped royal sleeves & shoulders
    for sx in (-1.0, 1.0):
        bronze.ellipsoid(sx * 1.18, yt + 3.88, zt - 0.02, 0.58, 0.46, 0.55, 8, 4, BRONZE_LIGHT, 1.05)
    # Right arm (viewer's left, lx < 0) raised forward in iconic open welcoming blessing gesture!
    bronze.tube_path([(-1.22, yt + 3.80, zt + 0.05), (-1.45, yt + 3.15, zt + 0.68), (-1.22, yt + 3.48, zt + 1.48)],
                     [0.44, 0.40, 0.24], 6, BRONZE_LIGHT, 1.06)
    bronze.ellipsoid(-1.18, yt + 3.55, zt + 1.64, 0.22, 0.28, 0.18, 6, 3, BRONZE_LIGHT, 1.10)
    # Left arm (viewer's right, lx > 0) resting down holding open Hunminjeongeum book on knee!
    bronze.tube_path([(1.22, yt + 3.80, zt + 0.05), (1.35, yt + 2.95, zt + 0.65), (0.85, yt + 2.42, zt + 1.25)],
                     [0.44, 0.40, 0.26], 6, BRONZE_MAIN, 1.02)
    # Open Hunminjeongeum book held on left knee
    gold.box(0.68, yt + 2.28, zt + 1.38, 0.88, 0.16, 0.66, GOLD_BRIGHT, 1.08, cap_top=True)
    # Neck, serene bearded head & iconic winged Joseon royal crown (Ikseongwan) -> peak = yt + 6.20 = yb + 10.40 m!
    bronze.cyl(0.0, yt + 4.10, zt + 0.04, 0.38, 0.38, 0.36, 0.36, 0.36, 8, BRONZE_MAIN, 1.00)
    bronze.ellipsoid(0.0, yt + 4.86, zt + 0.14, 0.52, 0.64, 0.58, 10, 6, BRONZE_LIGHT, 1.08)
    # Sculpted beard
    bronze.ellipsoid(0.0, yt + 4.30, zt + 0.46, 0.28, 0.36, 0.24, 6, 4, BRONZE_DARK, 0.96)
    # Ikseongwan royal crown (tiered rounded cap + twin upturned rear wings!)
    bronze.cyl(0.0, yt + 5.26, zt + 0.06, 0.52, 0.56, 0.46, 0.48, 0.58, 10, BRONZE_DARK, 1.00)
    bronze.ellipsoid(0.0, yt + 5.84, zt + 0.04, 0.44, 0.34, 0.46, 8, 4, BRONZE_DARK, 1.02)
    for sx in (-1.0, 1.0):
        bronze.box(sx * 0.48, yt + 5.45, zt - 0.38, 0.12, 0.62, 0.34, BRONZE_DARK, 1.04, cap_top=True)
        gold.box(sx * 0.48, yt + 5.45, zt - 0.22, 0.14, 0.42, 0.08, GOLD_MAIN, 1.05, cap_top=True)

    # 4. Front Joseon Scientific Instruments Terrace (lz = zc + 7.2 m)
    zi = zc + 7.20
    # 4a. West (lx = -3.7): Honcheoneui (Celestial Armillary Sphere)
    granite.box(-3.7, yb + 0.40, zi, 1.85, 0.95, 1.85, GRANITE_MAIN, 1.02, cap_top=True)
    em_warm.box(-3.7, yb + 1.35, zi, 1.60, 0.06, 1.60, DAY_WARM_LED, 1.02, cap_top=True)
    bronze.cyl(-3.7, yb + 1.41, zi, 0.42, 0.42, 0.28, 0.28, 0.55, 8, BRONZE_DARK, 0.98)
    # Three intersecting celestial armillary rings (10-segment tubes)
    rc = yb + 2.75
    rad_a = 0.78
    ring_h = [(-3.7 + rad_a * math.cos(k * math.tau / 10), rc, zi + rad_a * math.sin(k * math.tau / 10)) for k in range(10)]
    ring_v1 = [(-3.7 + rad_a * math.cos(k * math.tau / 10), rc + rad_a * math.sin(k * math.tau / 10), zi) for k in range(10)]
    ring_v2 = [(-3.7, rc + rad_a * math.sin(k * math.tau / 10), zi + rad_a * math.cos(k * math.tau / 10)) for k in range(10)]
    gold.tube_path(ring_h, 0.065, 5, GOLD_MAIN, 1.06, closed=True)
    bronze.tube_path(ring_v1, 0.065, 5, BRONZE_LIGHT, 1.04, closed=True)
    bronze.tube_path(ring_v2, 0.060, 5, BRONZE_MAIN, 1.00, closed=True)
    gold.ellipsoid(-3.7, rc, zi, 0.16, 0.16, 0.16, 6, 3, GOLD_BRIGHT, 1.10)

    # 4b. Center (lx = 0.0): Cheugugi (Joseon Rain Gauge)
    granite.box(0.0, yb + 0.40, zi + 0.4, 1.50, 0.95, 1.50, GRANITE_MAIN, 1.02, cap_top=True)
    granite.box(0.0, yb + 1.35, zi + 0.4, 0.85, 0.85, 0.85, GRANITE_LIGHT, 1.05, cap_top=True)
    bronze.cyl(0.0, yb + 2.20, zi + 0.4, 0.28, 0.28, 0.29, 0.29, 0.82, 8, BRONZE_LIGHT, 1.05)
    gold.cyl(0.0, yb + 2.94, zi + 0.4, 0.31, 0.31, 0.31, 0.31, 0.09, 8, GOLD_MAIN, 1.06)

    # 4c. East (lx = +3.7): Angbuilgu (Hemispherical Sundial)
    granite.box(3.7, yb + 0.40, zi, 1.85, 0.95, 1.85, GRANITE_MAIN, 1.02, cap_top=True)
    em_warm.box(3.7, yb + 1.35, zi, 1.60, 0.06, 1.60, DAY_WARM_LED, 1.02, cap_top=True)
    granite.cyl(3.7, yb + 1.41, zi, 0.65, 0.65, 0.58, 0.58, 0.62, 8, GRANITE_LIGHT, 1.04)
    bronze.cyl(3.7, yb + 2.03, zi, 0.42, 0.42, 0.78, 0.78, 0.58, 10, BRONZE_MAIN, 1.04)
    gold.cyl(3.7, yb + 2.55, zi, 0.80, 0.80, 0.80, 0.80, 0.09, 10, GOLD_MAIN, 1.06)
    # Gnomon needle pointing toward polar axis
    gold.tube_path([(3.7, yb + 2.15, zi + 0.25), (3.7, yb + 2.75, zi - 0.18)], 0.045, 5, GOLD_BRIGHT, 1.08)


def build_admiral_yi(granite, bronze, gold, water, em_warm, em_cyan):
    """
    Standing Bronze Admiral Yi Sun-sin Monument at (0, YI_Y, YI_Z), facing South (+Z).
    Total height above plaza = 17.0 m (10.5 m fluted Korean granite column & tiered base + 6.5 m bronze Admiral).
    Includes Turtle Ship (Geobukseon), twin Joseon war drums, and 12.24 Reflecting Fountain Pool!
    """
    zc = YI_Z
    yb = YI_Y

    # 1. Deep -2.50 m granite retaining skirt & broad stepped fountain plaza (16.4 m x 22.0 m)
    granite.box(0.0, SKIRT_Y, zc + 1.8, 16.4, yb - SKIRT_Y + 0.14, 22.0, SKIRT_GRANITE, 0.94, cap_top=True)
    granite.box(0.0, yb + 0.14, zc + 1.6, 15.6, 0.22, 20.8, GRANITE_MAIN, 1.00, cap_top=True)

    # Reflecting Fountain Pool Coping & Mirror Water Basin wrapping the South/East/West apron
    granite.box(0.0, yb + 0.36, zc + 10.7, 14.8, 0.42, 0.95, GRANITE_LIGHT, 1.04, cap_top=True)
    for sx in (-1.0, 1.0):
        granite.box(sx * 7.05, yb + 0.36, zc + 2.4, 0.90, 0.42, 17.4, GRANITE_LIGHT, 1.03, cap_top=True)
    granite.box(0.0, yb + 0.36, zc - 6.0, 14.8, 0.42, 0.95, GRANITE_LIGHT, 1.03, cap_top=True)
    # Recessed calm reflecting water surface
    water.box(0.0, yb + 0.36, zc + 2.4, 13.2, 0.28, 15.8, WATER_DEEP, 1.00, cap_top=True)

    # Sculpted stylized arcing fountain water jets (the iconic 12.24 Gwanghwamun fountain!)
    for sx in (-1.0, 1.0):
        for kz in (-1.8, 1.6, 5.0, 8.2):
            arc = []
            for s in range(6):
                t = s / 5.0
                px = sx * (5.9 - 1.9 * t)
                py = yb + 0.62 + 2.35 * math.sin(t * math.pi)
                pz = zc + kz
                arc.append((px, py, pz))
            water.tube_path(arc, [0.06, 0.09, 0.11, 0.11, 0.08, 0.05], 4, WATER_JET, 1.06)
        em_cyan.box(sx * 5.85, yb + 0.65, zc + 3.2, 0.22, 0.06, 12.6, DAY_CYAN_LED, 1.04, cap_top=True)
    em_cyan.box(0.0, yb + 0.65, zc + 9.45, 11.4, 0.06, 0.22, DAY_CYAN_LED, 1.04, cap_top=True)

    # 2. Central Island Pedestal & Towering 10.5 m Fluted Granite Column (yb+0.64 .. yb+10.50 m)
    granite.box(0.0, yb + 0.36, zc + 1.0, 8.6, 0.68, 12.4, GRANITE_MAIN, 1.01, cap_top=True)
    granite.box(0.0, yb + 1.04, zc + 0.3, 6.8, 0.62, 7.6, GRANITE_LIGHT, 1.04, cap_top=True)
    granite.frustum_box(0.0, yb + 1.66, zc, 5.4, 5.4, 4.6, 4.6, 1.45, GRANITE_MAIN, 1.02, cap_top=True)
    gold.box(0.0, yb + 1.95, zc + 2.52, 2.5, 0.95, 0.14, GOLD_MAIN, 1.02, cap_top=True)
    em_warm.box(0.0, yb + 1.67, zc + 2.86, 4.8, 0.08, 0.18, DAY_WARM_LED, 1.04, cap_top=True)
    em_warm.box(0.0, yb + 1.67, zc - 2.86, 4.8, 0.08, 0.18, DAY_WARM_LED, 1.02, cap_top=True)
    for sx in (-1.0, 1.0):
        em_warm.box(sx * 2.86, yb + 1.67, zc, 0.18, 0.08, 4.8, DAY_WARM_LED, 1.02, cap_top=True)

    # Tall tapered fluted granite column shaft (yb+3.11 .. yb+9.80 m)
    granite.cyl(0.0, yb + 3.11, zc, 2.05, 2.05, 1.72, 1.72, 6.69, 12, GRANITE_MAIN, 1.02, smooth=False)
    for k in range(12):
        a = (k / 12.0) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        granite.cyl(ca * 1.90, yb + 3.25, zc + sa * 1.90, 0.18, 0.18, 0.15, 0.15, 6.40, 5, GRANITE_LIGHT, 1.06, smooth=False)
    bronze.cyl(0.0, yb + 4.35, zc, 2.04, 2.04, 2.02, 2.02, 0.32, 12, BRONZE_DARK, 0.98)
    bronze.cyl(0.0, yb + 8.95, zc, 1.84, 1.84, 1.88, 1.88, 0.34, 12, BRONZE_DARK, 1.00)
    granite.cyl(0.0, yb + 9.80, zc, 1.85, 1.85, 2.35, 2.35, 0.42, 12, GRANITE_LIGHT, 1.06)
    granite.cyl(0.0, yb + 10.22, zc, 2.40, 2.40, 2.25, 2.25, 0.28, 12, GRANITE_LIGHT, 1.08)
    em_warm.cyl(0.0, yb + 10.14, zc, 2.42, 2.42, 2.42, 2.42, 0.10, 12, DAY_WARM_LED, 1.06, cap_top=False)

    # 3. Standing Bronze Admiral Yi Sun-sin Statue (y = yb+10.50 .. yb+17.00 m, 6.5 m tall!)
    ys = yb + 10.50
    bronze.cyl(0.0, ys, zc, 1.55, 1.55, 1.42, 1.42, 0.35, 10, BRONZE_DARK, 0.96)
    for sx in (-1.0, 1.0):
        bronze.cyl(sx * 0.48, ys + 0.35, zc + 0.12, 0.34, 0.44, 0.30, 0.34, 1.20, 6, BRONZE_DARK, 0.98)
    bronze.cyl(0.0, ys + 1.25, zc, 1.15, 0.96, 0.86, 0.72, 1.85, 10, BRONZE_MAIN, 1.02)
    bronze.frustum_box(0.0, ys + 0.75, zc - 0.62, 1.95, 0.48, 1.45, 0.34, 3.85, BRONZE_DARK, 0.96, cap_top=True)
    bronze.cyl(0.0, ys + 3.05, zc + 0.02, 0.88, 0.70, 1.06, 0.76, 1.75, 10, BRONZE_MAIN, 1.04)
    gold.cyl(0.0, ys + 3.02, zc + 0.04, 0.92, 0.74, 0.92, 0.74, 0.22, 10, GOLD_MAIN, 1.06, cap_top=False)
    for sx in (-1.0, 1.0):
        bronze.ellipsoid(sx * 1.02, ys + 4.55, zc + 0.02, 0.46, 0.38, 0.46, 8, 4, BRONZE_LIGHT, 1.08)
    bronze.tube_path([(-1.05, ys + 4.45, zc + 0.06), (-1.22, ys + 3.65, zc + 0.32), (-0.98, ys + 3.08, zc + 0.56)],
                     [0.32, 0.28, 0.22], 6, BRONZE_LIGHT, 1.06)
    bronze.cyl(-0.96, ys + 0.35, zc + 0.58, 0.09, 0.09, 0.07, 0.07, 2.75, 6, BRONZE_LIGHT, 1.10)
    gold.cyl(-0.96, ys + 2.86, zc + 0.58, 0.22, 0.14, 0.22, 0.14, 0.12, 6, GOLD_BRIGHT, 1.10)
    gold.cyl(-0.96, ys + 3.12, zc + 0.58, 0.11, 0.11, 0.11, 0.11, 0.36, 6, GOLD_MAIN, 1.06)
    bronze.tube_path([(1.05, ys + 4.45, zc + 0.06), (1.36, ys + 3.72, zc + 0.18), (0.94, ys + 3.18, zc + 0.36)],
                     [0.32, 0.28, 0.22], 6, BRONZE_MAIN, 1.02)
    bronze.cyl(0.0, ys + 4.78, zc + 0.06, 0.32, 0.32, 0.30, 0.30, 0.28, 8, BRONZE_MAIN, 1.00)
    bronze.ellipsoid(0.0, ys + 5.38, zc + 0.10, 0.42, 0.48, 0.46, 8, 5, BRONZE_LIGHT, 1.08)
    bronze.cyl(0.0, ys + 5.62, zc + 0.04, 0.54, 0.58, 0.46, 0.48, 0.28, 10, BRONZE_DARK, 1.02)
    bronze.ellipsoid(0.0, ys + 5.88, zc + 0.04, 0.44, 0.36, 0.46, 8, 4, BRONZE_LIGHT, 1.08)
    gold.cyl(0.0, ys + 6.14, zc + 0.04, 0.10, 0.10, 0.03, 0.03, 0.36, 6, GOLD_BRIGHT, 1.12)

    # 4. Base Sculptures: Bronze Turtle Ship (Geobukseon) + Twin Joseon War Drums (Jeongo)
    zt_ship = zc + 5.45
    granite.box(0.0, yb + 1.04, zt_ship, 2.35, 0.58, 4.15, GRANITE_LIGHT, 1.04, cap_top=True)
    bronze.frustum_box(0.0, yb + 1.62, zt_ship, 1.55, 3.20, 1.88, 3.60, 0.62, BRONZE_PATINA, 1.02, cap_top=True)
    bronze.ellipsoid(0.0, yb + 2.26, zt_ship, 0.96, 0.58, 1.75, 10, 4, BRONZE_PATINA, 1.06)
    bronze.tube_path([(0.0, yb + 2.10, zt_ship + 1.60), (0.0, yb + 2.55, zt_ship + 2.05), (0.0, yb + 2.48, zt_ship + 2.32)],
                     [0.24, 0.22, 0.16], 6, BRONZE_LIGHT, 1.08)
    gold.ellipsoid(0.0, yb + 2.52, zt_ship + 2.32, 0.18, 0.16, 0.22, 6, 3, GOLD_MAIN, 1.08)
    for sx in (-1.0, 1.0):
        for oz in (-0.9, -0.3, 0.3, 0.9):
            bronze.box(sx * 1.12, yb + 1.80, zt_ship + oz, 0.55, 0.07, 0.09, BRONZE_DARK, 0.98, cap_top=True)

    for sx in (-1.0, 1.0):
        dx = sx * 3.35
        dz = zc + 2.65
        granite.box(dx, yb + 1.04, dz, 1.35, 0.35, 1.35, GRANITE_MAIN, 1.02, cap_top=True)
        bronze.box(dx, yb + 1.39, dz, 0.28, 0.85, 0.82, BRONZE_DARK, 0.96, cap_top=True)
        drum_pts = [(dx - 0.45, yb + 2.35, dz), (dx, yb + 2.35, dz), (dx + 0.45, yb + 2.35, dz)]
        bronze.tube_path(drum_pts, [0.46, 0.56, 0.46], 8, BRONZE_PATINA, 1.05)
        gold.ellipsoid(dx, yb + 2.35, dz, 0.48, 0.44, 0.44, 6, 3, GOLD_MAIN, 1.04)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("Granite_Pedestal_Pool",     roughness=0.78, metallic=0.04)
    bronze  = BucketBuilder("Bronze_Statues_Sculptures", roughness=0.36, metallic=0.72,
                            emissive_rgb=(0.62, 0.46, 0.24), emissive_strength=0.48)
    gold    = BucketBuilder("Gold_Gilt_Relief",          roughness=0.28, metallic=0.84,
                            emissive_rgb=(0.90, 0.72, 0.32), emissive_strength=0.40)
    water   = BucketBuilder("Fountain_Water_Pool",       roughness=0.12, metallic=0.56)
    em_warm = BucketBuilder("Night_Glow_Warm_Uplights",  roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=2.15)
    em_cyan = BucketBuilder("Night_Glow_Fountain_Cyan",  roughness=0.18, metallic=0.08,
                            emissive_rgb=(0.32, 0.80, 1.00), emissive_strength=1.80)

    build_king_sejong(granite, bronze, gold, em_warm)
    build_admiral_yi(granite, bronze, gold, water, em_warm, em_cyan)

    objs = [b.to_object() for b in (granite, bronze, gold, water, em_warm, em_cyan)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gwanghwamun-statues] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[gwanghwamun-statues] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
