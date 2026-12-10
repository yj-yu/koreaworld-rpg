"""
scripts/blender/gen_a78_yonsei_underwood.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A78 (#100 CENTENNIAL SEOUL HERO MILESTONE!!) Seodaemun-gu Yonsei University Underwood Hall
(연세대학교 언더우드관, National Historic Site No. 276, Henry Murphy & Dana, 1924)
(37.566426, 126.938780, ry = -0.2524 rad, demY = 48.62 m, h = 28.5 m,
 replacing c_-7_0 #99 [52.1 m x 14.6 m] and its 1 arch-inst record archId=27;
 strictly preserves Appenzeller Hall #101, campus paths r#6/#118/#123, and Ewha ECC A74 900 m away!)
Zero-JS GLB Hero Asset (`public/models/heroes/yonsei-underwood.glb`, +0 B JS), paired with
`farShapes["yonsei-underwood"]` in `public/data/landmarks-meta.json`.

Architecture (National Historic Site No. 276 Collegiate Gothic stone masterpiece):
  - Rusticated Collegiate Gothic Granite Terrace Plinth & Ceremonial Courtyard Steps:
    * Main terrace floor cleanly at y_base = +3.4 m (clearing the +3.1 m East hillside slope!)
      with deep dark-granite foundation skirt plunging to -3.5 m on the West/North drop.
    * Broad symmetrical front granite entry stairs descending from the gothic portico (+3.4 m)
      down to the historic Underwood Courtyard (+0.2 m, lz = +15.8), flanked by stone cheek
      balustrades and warm heritage brass campus lantern posts.
  - Textured Grey Granite Ashlar Main Wing (lx = -26.5..+24.7, lz = -3.3..+10.3, 51.2 m x 13.6 m):
    * 3-story symmetrical Collegiate Gothic masonry wings with projecting West & East end-gable
      pavilions (lz = +11.1), stepped vertical stone buttresses, pale limestone horizontal
      stringcourses, Gothic crenellated parapet accents, and stone chimney stacks.
    * Steeply pitched dark-slate gabled roof (y = 14.4..20.4 m) pierced by 6 sculpted stone gabled
      dormer windows on both South (courtyard) and North roof slopes.
  - Iconic Central Square Crenellated Gothic Clock/Bell Tower (lx = -5.6..+3.8, lz = -1.6..+9.6):
    * Rises heroically to y = 28.5 m with 4 corner stepped stone buttress turrets, tall recessed
      pointed-arch Gothic lancet windows with limestone tracery mullions, illuminated circular
      campus clock dial facing South down Baekyang-ro, and authentic crenellated stone battlements!
  - Projecting Stone Gothic Entry Portico (lx = -5.2..+3.4, lz = +9.6..+13.4):
    * Pointed-arch Collegiate Gothic granite portal, carved limestone architrave, crenellated
      portico parapet, and warm glowing Gothic transom window & flanking brass lanterns.
  - Signature Climbing Yonsei Ivy Accents:
    * Rich deep-green ivy foliage clusters climbing organically along the lower granite ashlar
      walls and flanking stone buttresses!

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. YONSEI_Grey_Granite     (roughness 0.72, metallic 0.04, non-emissive)
  2. YONSEI_Limestone_Trim   (roughness 0.58, metallic 0.06, non-emissive)
  3. YONSEI_Dark_Slate_Roof  (roughness 0.52, metallic 0.16, non-emissive)
  4. YONSEI_Ivy_Foliage      (roughness 0.86, metallic 0.02, non-emissive)
  5. YONSEI_Gothic_Glass     (roughness 0.12, metallic 0.66, non-emissive)
  6. YONSEI_Warm_Campus_Glow (roughness 0.20, metallic 0.08, warm gothic lancets, clock & campus lanterns)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a78_yonsei_underwood.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "yonsei-underwood.glb")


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


# Authentic Yonsei University Underwood Hall Collegiate Gothic palette
GRANITE_MAIN   = 0x8e8d88
GRANITE_ASHLAR = 0x7d7c77
GRANITE_BASE   = 0x62615d
GRANITE_BUTT   = 0x989690

LIME_TRIM      = 0xd6cfc0
LIME_TRACERY   = 0xe2dcd0
LIME_STEP      = 0xcbc5b8

SLATE_DARK     = 0x2f363e
SLATE_RIDGE    = 0x3f4750

IVY_DEEP       = 0x2d5128
IVY_RICH       = 0x3b6733
IVY_LIGHT      = 0x4b7a3f

GLASS_GOTHIC   = 0x233344
GLASS_TOWER    = 0x1e2c3c

DAY_LANTERN    = 0x3e5266
DAY_CLOCK      = 0xd8d0be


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

    def gable_prism_x(self, cx, cz, y0, ridge_h, length_x, width_z, hex_c, shade=1.0):
        """Pitched gabled roof prism with ridge running along X (length_x) and eaves span width_z."""
        hx, hz = length_x * 0.5, width_z * 0.5
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        yr = y0 + ridge_h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        w_n = self._v((x0, y0, z0), r0); w_s = self._v((x0, y0, z1), r0); w_t = self._v((x0, yr, cz), r1)
        e_n = self._v((x1, y0, z0), r0); e_s = self._v((x1, y0, z1), r0); e_t = self._v((x1, yr, cz), r1)
        for vs in (
            (w_s, e_s, e_t, w_t),  # South roof slope (+Z)
            (e_n, w_n, w_t, e_t),  # North roof slope (-Z)
            (w_n, w_s, w_t),       # West gable triangle (-X)
            (e_s, e_n, e_t),       # East gable triangle (+X)
            (w_n, e_n, e_s, w_s),  # Underside soffit
        ):
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def gable_prism_z(self, cx, cz, y0, ridge_h, width_x, length_z, hex_c, shade=1.0):
        """Cross-gabled roof prism with ridge running along Z (ideal for end pavilions & dormers)."""
        hx, hz = width_x * 0.5, length_z * 0.5
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        yr = y0 + ridge_h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        n_w = self._v((x0, y0, z0), r0); n_e = self._v((x1, y0, z0), r0); n_t = self._v((cx, yr, z0), r1)
        s_w = self._v((x0, y0, z1), r0); s_e = self._v((x1, y0, z1), r0); s_t = self._v((cx, yr, z1), r1)
        for vs in (
            (n_w, s_w, s_t, n_t),  # West roof slope (-X)
            (s_e, n_e, n_t, s_t),  # East roof slope (+X)
            (s_w, s_e, s_t),       # South gable triangle (+Z)
            (n_e, n_w, n_t),       # North gable triangle (-Z)
            (n_w, n_e, s_e, s_w),  # Underside
        ):
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def disc_z(self, cx, cy, z_face, radius, segs, hex_c, shade=1.0, facing_pos_z=True):
        """Circular gothic clock dial or rose medallion on a Z-normal facade."""
        c = hex_rgb(hex_c, shade)
        rc = (c[0], c[1], c[2], 1.0)
        vc = self._v((cx, cy, z_face), rc)
        ring = []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ring.append(self._v((cx + radius * math.cos(a), cy + radius * math.sin(a), z_face), rc))
        for i in range(segs):
            j = (i + 1) % segs
            vs = (vc, ring[i], ring[j]) if facing_pos_z else (vc, ring[j], ring[i])
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def quad_z(self, cx, y0, z_face, w, h, hex_c, shade=1.0, facing_pos_z=True):
        """Outward-facing flush architectural panel on a Z-normal wall (2 tris, 4 verts)."""
        hx = w * 0.5
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b0 = self._v((cx - hx, y0, z_face), r0)
        b1 = self._v((cx + hx, y0, z_face), r0)
        t1 = self._v((cx + hx, y0 + h, z_face), r1)
        t0 = self._v((cx - hx, y0 + h, z_face), r1)
        vs = (b0, b1, t1, t0) if facing_pos_z else (b1, b0, t0, t1)
        try:
            self.bm.faces.new(vs).smooth = False
        except ValueError:
            pass

    def quad_x(self, x_face, y0, cz, d, h, hex_c, shade=1.0, facing_pos_x=True):
        """Outward-facing flush architectural panel on an X-normal wall (2 tris, 4 verts)."""
        hz = d * 0.5
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b0 = self._v((x_face, y0, cz - hz), r0)
        b1 = self._v((x_face, y0, cz + hz), r0)
        t1 = self._v((x_face, y0 + h, cz + hz), r1)
        t0 = self._v((x_face, y0 + h, cz - hz), r1)
        vs = (b1, b0, t0, t1) if facing_pos_x else (b0, b1, t1, t0)
        try:
            self.bm.faces.new(vs).smooth = False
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


def build_yonsei_underwood(granite, lime, slate, ivy, glass, glow):
    # Exact surveyed footprint of c_-7_0 #99: lx = -27.0..+25.1 (center -0.95), lz = -3.8..+10.8 (center +3.5)
    cx = -0.95
    cz = 3.50
    y_base = 3.4   # Cleanly clears the +3.1 m East hillside slope!
    y_eave = 14.6  # 3-story Collegiate Gothic eaves (11.2 m wall height)

    # =========================================================================
    # 1. RUSTICATED COLLEGIATE GOTHIC GRANITE TERRACE PLINTH & COURTYARD STEPS
    # =========================================================================
    # Deep rusticated granite foundation plinth absorbing -1.7..+3.1 m campus hill seamlessly
    granite.box(cx, -3.5, cz, 52.8, y_base + 3.5, 15.6, GRANITE_BASE, 0.96, cap_top=True)
    lime.box(cx, y_base - 0.35, cz, 53.3, 0.42, 16.1, LIME_TRIM, 1.03, cap_top=True)

    # Broad Ceremonial Stone Entry Steps descending South toward historic Underwood Courtyard (lz=+11.3..+16.5)
    for si in range(7):
        sy_top = y_base - (si + 1) * 0.46
        sz_pos = 12.6 + si * 0.56
        lime.box(cx, -3.0, sz_pos, 11.4 + si * 0.45, sy_top + 3.0, 0.60, LIME_STEP, 1.03 - si * 0.015, cap_top=True)
    # Flanking stone stair cheek walls & heritage campus brass entry lanterns
    for side in (-1.0, 1.0):
        lx_ch = cx + side * 6.5
        granite.box(lx_ch, -3.0, 14.3, 1.15, 6.8, 4.4, GRANITE_ASHLAR, 1.00, cap_top=True)
        lime.box(lx_ch, 3.8, 14.3, 1.32, 0.32, 4.6, LIME_TRIM, 1.05, cap_top=True)
        # Campus heritage lamp post glowing warmly at the courtyard entrance
        slate.box(lx_ch, 4.12, 16.0, 0.36, 1.45, 0.36, SLATE_DARK, 1.04, cap_top=True)
        glow.box(lx_ch, 5.57, 16.0, 0.46, 0.72, 0.46, DAY_LANTERN, 1.12, cap_top=True)
        slate.box(lx_ch, 6.29, 16.0, 0.56, 0.20, 0.56, SLATE_DARK, 1.04, cap_top=True)

    # =========================================================================
    # 2. TEXTURED GREY GRANITE ASHLAR MAIN WING & END-GABLE PAVILIONS (y = 3.4..14.6 m)
    # =========================================================================
    # Main horizontal granite ashlar body (50.8 m x 13.4 m)
    granite.box(cx, y_base, cz, 50.8, y_eave - y_base, 13.4, GRANITE_MAIN, 1.00, cap_top=True)

    # Projecting West & East Collegiate Gothic End-Gable Pavilions (8.8 m wide, stepping forward +0.9 m)
    for side in (-1.0, 1.0):
        px = cx + side * 21.6
        granite.box(px, y_base, cz + 0.15, 8.8, y_eave - y_base + 0.5, 14.6, GRANITE_ASHLAR, 1.02, cap_top=True)
        # Triangular stone end-gable walls rising cleanly into the cross-gable roofs!
        granite.gable_prism_z(px, cz + 0.15, y_eave + 0.4, 5.8, 8.6, 14.4, GRANITE_MAIN, 1.03)
        # Steeply pitched dark-slate cross-gable roof overhanging the end pavilion
        slate.gable_prism_z(px, cz + 0.15, y_eave + 0.25, 6.3, 9.6, 15.6, SLATE_DARK, 1.02)
        # Limestone gable coping & Gothic finial spire at each end pavilion peak
        lime.box(px, y_eave + 6.45, cz + 7.65, 0.78, 1.25, 0.78, LIME_TRIM, 1.06, cap_top=True)
        lime.box(px, y_eave + 6.45, cz - 7.35, 0.78, 1.25, 0.78, LIME_TRIM, 1.04, cap_top=True)
        # Corner stepped Collegiate Gothic buttresses flanking each end pavilion
        for bx_off in (-4.4, 4.4):
            for bz_off in (-7.2, 7.5):
                granite.box(px + bx_off, y_base, cz + bz_off, 1.15, 11.4, 1.15, GRANITE_BUTT, 1.02, cap_top=True)
                lime.box(px + bx_off, y_eave + 0.4, cz + bz_off, 1.04, 0.72, 1.04, LIME_TRIM, 1.06, cap_top=True)

    # Crisp pale limestone horizontal stringcourses dividing the 3 Collegiate Gothic stories
    for ys in (7.1, 10.9, 14.35):
        lime.box(cx, ys, cz, 51.6, 0.34, 14.0, LIME_TRIM, 1.04, cap_top=True)

    # Rhythmic vertical granite buttresses along the main South & North facades
    for wx in (-15.8, -10.8, 8.9, 13.9):
        for sz_b in (cz - 6.85, cz + 6.85):
            granite.box(wx, y_base, sz_b, 0.92, 11.0, 0.92, GRANITE_BUTT, 1.02, cap_top=True)

    # =========================================================================
    # 3. STEEPLY PITCHED DARK-SLATE GABLED ROOF, 6 GOTHIC DORMERS & CHIMNEYS
    # =========================================================================
    # Main steeply pitched dark-slate gabled roof (y = 14.4..20.5 m)
    slate.gable_prism_x(cx, cz, y_eave - 0.15, 6.2, 51.8, 14.6, SLATE_DARK, 1.01)
    slate.box(cx, y_eave + 5.95, cz, 51.6, 0.38, 0.48, SLATE_RIDGE, 1.06, cap_top=True)

    # 6 Sculpted Collegiate Gothic Stone Gabled Dormer Windows on South & 4 on North slope
    for side, d_xs in ((1.0, (-16.2, -11.4, -7.2, 5.4, 9.6, 14.4)), (-1.0, (-15.0, -9.0, 7.2, 13.2))):
        for dx in d_xs:
            dz = cz + side * 4.55
            granite.box(dx, y_eave + 0.1, dz, 2.15, 2.35, 2.6, GRANITE_MAIN, 1.03, cap_top=False)
            slate.gable_prism_z(dx, dz, y_eave + 2.40, 1.45, 2.55, 3.1, SLATE_DARK, 1.04)
            glow.quad_z(dx, y_eave + 0.50, dz + side * 1.35, 1.08, 1.58, DAY_LANTERN, 1.06, facing_pos_z=(side > 0))

    # Twin Collegiate Gothic stone chimney stacks rising proudly through the slate roof
    for chx in (-18.4, 16.5):
        granite.box(chx, y_eave + 3.2, cz - 2.6, 1.85, 5.2, 1.65, GRANITE_ASHLAR, 1.02, cap_top=True)
        lime.box(chx, y_eave + 8.35, cz - 2.6, 2.15, 0.38, 1.95, LIME_TRIM, 1.06, cap_top=True)

    # =========================================================================
    # 4. COLLEGIATE GOTHIC MULLIONED WINDOWS ACROSS ALL 3 STORIES (SOUTH, NORTH, ENDS)
    # =========================================================================
    def add_gothic_window(wx, y0, wz, w, h, on_z=True, sign=1.0, lit=True, detailed=False):
        if on_z:
            pos = sign > 0
            lime.quad_z(wx, y0 - 0.16, wz + sign * 0.10, w + 0.42, h + 0.34, LIME_TRACERY, 1.04, facing_pos_z=pos)
            (glow if lit else glass).quad_z(wx, y0, wz + sign * 0.17, w, h, DAY_LANTERN if lit else GLASS_GOTHIC, 1.05, facing_pos_z=pos)
            if detailed:
                lime.quad_z(wx, y0, wz + sign * 0.23, 0.18, h, LIME_TRACERY, 1.06, facing_pos_z=pos)
                lime.quad_z(wx, y0 + h * 0.62, wz + sign * 0.23, w, 0.16, LIME_TRACERY, 1.06, facing_pos_z=pos)
        else:
            pos = sign > 0
            lime.quad_x(wx + sign * 0.10, y0 - 0.16, wz, w + 0.42, h + 0.34, LIME_TRACERY, 1.04, facing_pos_x=pos)
            (glow if lit else glass).quad_x(wx + sign * 0.17, y0, wz, w, h, DAY_LANTERN if lit else GLASS_GOTHIC, 1.05, facing_pos_x=pos)
            if detailed:
                lime.quad_x(wx + sign * 0.23, y0, wz, 0.18, h, LIME_TRACERY, 1.06, facing_pos_x=pos)

    # Front South & Rear North main wing windows (3 stories!)
    win_xs = (-22.6, -13.4, -8.4, 6.5, 11.5, 20.6)
    for fi, wy in enumerate((4.3, 8.0, 11.7)):
        for wi, wx in enumerate(win_xs):
            is_end = abs(wx - cx) > 17.0
            wz_s = cz + (7.45 if is_end else 6.72)
            wz_n = cz - (7.15 if is_end else 6.72)
            ww = 3.2 if is_end else 2.4
            wh = 2.45 if fi < 2 else 2.15
            add_gothic_window(wx, wy, wz_s, ww, wh, on_z=True, sign=1.0, lit=(fi != 2 or wi % 2 == 0), detailed=(fi < 2))
            add_gothic_window(wx, wy, wz_n, ww, wh, on_z=True, sign=-1.0, lit=(fi == 1 or wi % 2 == 1), detailed=False)

    # Gable attic lancet windows & East/West outer end-wall gothic windows
    for side in (-1.0, 1.0):
        px = cx + side * 21.6
        add_gothic_window(px, y_eave + 1.4, cz + 7.35, 1.8, 2.6, on_z=True, sign=1.0, lit=True, detailed=True)
        add_gothic_window(px, y_eave + 1.4, cz - 7.05, 1.8, 2.6, on_z=True, sign=-1.0, lit=False)
        ex = cx + side * 26.0
        for wy in (4.4, 8.1, 11.8):
            add_gothic_window(ex, wy, cz - 2.6, 2.2, 2.3, on_z=False, sign=side, lit=True)
            add_gothic_window(ex, wy, cz + 2.8, 2.2, 2.3, on_z=False, sign=side, lit=(wy < 11.0))

    # =========================================================================
    # 5. ICONIC CENTRAL SQUARE CRENELLATED GOTHIC CLOCK/BELL TOWER (y = 3.4..28.5 m!)
    #    The unmistakable centerpiece silhouette of Yonsei University!
    # =========================================================================
    tw_w, tw_d = 9.4, 11.0
    tw_z = cz + 0.65
    y_tw_top = 26.8

    # Towering square grey-granite central tower shaft rising cleanly above the slate roof
    granite.box(cx, y_base, tw_z, tw_w, y_tw_top - y_base, tw_d, GRANITE_MAIN, 1.03, cap_top=True)

    # 4 Monumental Corner Stepped Gothic Buttress Turrets rising to 28.6 m!
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            bx = cx + sx * (tw_w * 0.5 - 0.15)
            bz = tw_z + sz * (tw_d * 0.5 - 0.15)
            granite.box(bx, y_base, bz, 1.75, 14.5, 1.75, GRANITE_BUTT, 1.02, cap_top=True)
            granite.box(bx, y_base + 14.5, bz, 1.42, 10.6, 1.42, GRANITE_BUTT, 1.04, cap_top=True)
            lime.box(bx, y_tw_top + 1.45, bz, 1.56, 0.34, 1.56, LIME_TRACERY, 1.08, cap_top=True)

    # Limestone horizontal belt stringcourses wrapping the Gothic clock tower
    for yt in (15.2, 20.6, 26.3):
        lime.box(cx, yt, tw_z, tw_w + 0.7, 0.42, tw_d + 0.7, LIME_TRIM, 1.05, cap_top=True)

    # Authentic Collegiate Gothic Crenellated Battlements (Merlons & Embrasures) crowning all 4 tower sides!
    for side in (-1.0, 1.0):
        for mi in range(4):
            mx = cx - 2.7 + mi * 1.8
            granite.box(mx, y_tw_top, tw_z + side * (tw_d * 0.5 - 0.35), 1.00, 1.25, 0.75, GRANITE_MAIN, 1.04, cap_top=True)
        for mi in range(4):
            mz = tw_z - 3.0 + mi * 2.0
            granite.box(cx + side * (tw_w * 0.5 - 0.35), y_tw_top, mz, 0.75, 1.25, 1.05, GRANITE_MAIN, 1.04, cap_top=True)

    # Tall Recessed Pointed-Arch Gothic Belfry Lancet Windows on all 4 upper tower faces (y = 21.3..25.4 m)
    for side in (-1.0, 1.0):
        for lx_off in (-1.65, 1.65):
            add_gothic_window(cx + lx_off, 21.3, tw_z + side * (tw_d * 0.5), 1.60, 4.1, on_z=True, sign=side, lit=True, detailed=True)
        for lz_off in (-1.85, 1.85):
            add_gothic_window(cx + side * (tw_w * 0.5), 21.3, tw_z + lz_off, 1.65, 4.1, on_z=False, sign=side, lit=True)

    # Mid-Tower Tall Gothic Hall Window (y = 12.1..15.0 m, clearly above portico!) & Iconic Clock Dial (y = 17.9 m)!
    add_gothic_window(cx, 12.1, tw_z + tw_d * 0.5, 3.4, 2.8, on_z=True, sign=1.0, lit=True, detailed=True)
    # Circular Limestone Clock Frame + Warm Glowing Clock Dial facing South down Baekyang-ro!
    z_clk = tw_z + tw_d * 0.5
    lime.disc_z(cx, 17.9, z_clk + 0.18, 1.78, 14, LIME_TRACERY, 1.06, facing_pos_z=True)
    glow.disc_z(cx, 17.9, z_clk + 0.28, 1.46, 14, DAY_CLOCK, 1.08, facing_pos_z=True)
    # Crisp vertical minute hand (12 o'clock) + horizontal hour hand (3 o'clock)!
    slate.quad_z(cx, 17.86, z_clk + 0.35, 0.15, 1.12, SLATE_DARK, 1.00, facing_pos_z=True)
    slate.quad_z(cx + 0.44, 17.82, z_clk + 0.35, 0.88, 0.16, SLATE_DARK, 1.00, facing_pos_z=True)
    lime.disc_z(cx, 17.9, tw_z - tw_d * 0.5 - 0.18, 1.65, 12, LIME_TRACERY, 1.04, facing_pos_z=False)
    glow.disc_z(cx, 17.9, tw_z - tw_d * 0.5 - 0.28, 1.35, 12, DAY_CLOCK, 1.06, facing_pos_z=False)

    # =========================================================================
    # 6. PROJECTING COLLEGIATE GOTHIC STONE ENTRY PORTICO (lz = +9.6..+12.8)
    # =========================================================================
    pz_port = tw_z + tw_d * 0.5 + 1.45
    granite.box(cx - 3.3, y_base, pz_port, 2.3, 6.4, 3.0, GRANITE_ASHLAR, 1.03, cap_top=True)
    granite.box(cx + 3.3, y_base, pz_port, 2.3, 6.4, 3.0, GRANITE_ASHLAR, 1.03, cap_top=True)
    granite.box(cx, y_base + 4.4, pz_port, 8.9, 2.2, 3.0, GRANITE_MAIN, 1.04, cap_top=True)
    lime.box(cx, y_base + 6.55, pz_port, 9.3, 0.42, 3.35, LIME_TRIM, 1.06, cap_top=True)
    lime.box(cx, y_base + 4.05, pz_port + 1.48, 4.6, 0.55, 0.36, LIME_TRACERY, 1.07, cap_top=True)
    lime.box(cx, y_base + 4.55, pz_port + 1.48, 2.8, 0.48, 0.36, LIME_TRACERY, 1.07, cap_top=True)
    glass.box(cx, y_base + 0.1, pz_port + 0.65, 4.3, 4.1, 0.32, GLASS_TOWER, 1.02)
    glow.box(cx, y_base + 0.35, pz_port + 0.82, 3.8, 3.6, 0.22, DAY_LANTERN, 1.10)
    for mi in range(4):
        mx = cx - 3.0 + mi * 2.0
        granite.box(mx, y_base + 6.97, pz_port + 1.25, 0.96, 0.78, 0.55, GRANITE_MAIN, 1.05, cap_top=True)

    # =========================================================================
    # 7. SCULPTED ORGANIC CLIMBING YONSEI IVY ACCENTS (STRICTLY BETWEEN WINDOWS!)
    # =========================================================================
    # Low ground-hugging ivy base ribbons + stepped organic vine tendrils climbing stone buttresses
    ivy_clusters = [
        # Outer pavilion corners (strictly clear of windows at -22.6 and +20.6!)
        (-25.8, y_base, cz + 7.55, 1.6, 2.6, 0.44, IVY_DEEP),
        (-25.4, y_base + 2.6, cz + 7.55, 1.1, 2.2, 0.38, IVY_RICH),
        (-19.2, y_base, cz + 7.55, 1.7, 3.2, 0.44, IVY_RICH),
        (-19.0, y_base + 3.2, cz + 7.55, 1.1, 2.8, 0.38, IVY_LIGHT),
        # Main South stone buttresses at -15.8, -10.8, +8.9, +13.9 (zero window overlap!)
        (-15.8, y_base, cz + 7.18, 1.45, 3.6, 0.46, IVY_DEEP),
        (-15.8, y_base + 3.6, cz + 7.18, 1.00, 3.0, 0.40, IVY_RICH),
        (-10.8, y_base, cz + 7.18, 1.40, 2.4, 0.46, IVY_RICH),
        (-10.8, y_base + 2.4, cz + 7.18, 0.92, 2.1, 0.40, IVY_LIGHT),
        (  8.9, y_base, cz + 7.18, 1.45, 3.4, 0.46, IVY_DEEP),
        (  8.9, y_base + 3.4, cz + 7.18, 0.95, 2.6, 0.40, IVY_RICH),
        ( 13.9, y_base, cz + 7.18, 1.45, 4.0, 0.46, IVY_RICH),
        ( 13.9, y_base + 4.0, cz + 7.18, 0.95, 2.8, 0.40, IVY_LIGHT),
        ( 17.5, y_base, cz + 7.55, 1.6, 2.8, 0.44, IVY_DEEP),
        ( 24.0, y_base, cz + 7.55, 1.6, 2.4, 0.44, IVY_RICH),
        # Portico flanking stone piers
        (cx - 4.3, y_base, pz_port + 1.42, 1.35, 3.0, 0.42, IVY_RICH),
        (cx + 4.3, y_base, pz_port + 1.42, 1.35, 2.8, 0.42, IVY_DEEP),
        # North & side ivy base accents
        (-26.8, y_base, cz + 0.5, 0.44, 3.4, 4.2, IVY_DEEP),
        ( 25.0, y_base, cz - 0.5, 0.44, 3.2, 4.0, IVY_RICH),
    ]
    for ix, iy, iz, iw, ih, id_, col in ivy_clusters:
        ivy.box(ix, iy, iz, iw, ih, id_, col, 1.02, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("YONSEI_Grey_Granite",     roughness=0.72, metallic=0.04)
    lime    = BucketBuilder("YONSEI_Limestone_Trim",   roughness=0.58, metallic=0.06)
    slate   = BucketBuilder("YONSEI_Dark_Slate_Roof",  roughness=0.52, metallic=0.16)
    ivy     = BucketBuilder("YONSEI_Ivy_Foliage",      roughness=0.86, metallic=0.02)
    glass   = BucketBuilder("YONSEI_Gothic_Glass",     roughness=0.12, metallic=0.66)
    glow    = BucketBuilder("YONSEI_Warm_Campus_Glow", roughness=0.20, metallic=0.08,
                            emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.90)

    build_yonsei_underwood(granite, lime, slate, ivy, glass, glow)

    objs = [b.to_object() for b in (granite, lime, slate, ivy, glass, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[yonsei-underwood] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[yonsei-underwood] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
