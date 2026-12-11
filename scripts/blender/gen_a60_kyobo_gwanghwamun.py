"""
scripts/blender/gen_a60_kyobo_gwanghwamun.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A60 Jongno-gu Sejong-daero 1 Kyobo Building Gwanghwamun (광화문 교보빌딩, Cesar Pelli 1980)
(37.570958, 126.977859, ry = +0.030 rad, demY = 38.64 m, h = 97.2 m, replacing c_-1_-1 #62 & hlod #146)
Zero-JS GLB Hero Asset (`public/models/heroes/kyobo-gwanghwamun.glb`, +0 B JS), paired with
`farShapes["kyobo-gwanghwamun"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact 34.6 m x 91.2 m surveyed footprint of c_-1_-1 #62;
-X faces Sejong-daero West across from Sejong Center A49 & Yi Sun-sin Statue A51;
+Z faces Jongno South; preserving eastern annex c_0_-2 #382, KT, US Embassy & statues 100% untouched):
  - Deep -4.00 m dark charcoal-brown granite foundation skirt absorbing local 35.94..38.64 m grade.
  - Grand double-height perimeter granite colonnade (y = 0.0..10.4 m) with heavy polished piers,
    stepped granite plinth apron, and recessed warm-lit Kyobo Bookstore & corporate lobby vitrines.
  - Cesar Pelli's monumental warm-brown polished granite corporate monolith (y = 10.4..92.0 m):
    22 rhythmic vertical stone piers along the 90.6 m Sejong-daero/East facades and 9 piers along
    the 34.0 m Jongno/North ends, deep recessed dark-bronze horizontal ribbon windows, chamfered
    corner piers, crisp double-stepped projecting crown cornice, and recessed rooftop mechanical
    penthouse (y = 92.0..97.2 m).
  - Iconic Gwanghwamun Geulpan (광화문글판): monumental framed cream-parchment civic poetry banner
    mounted prominently above the West (-X) Sejong-daero colonnade (23.0 m x 9.2 m) with a matching
    framed banner on the South (+Z) Jongno facade (17.0 m x 8.0 m), complete with dark-bronze frame,
    seasonal botanical accent trim, crisp raised dark-ink calligraphy typography lines, and warm
    night illumination alongside alternating warm/cool office ribbon bands.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Monolith_Piers    (roughness 0.52, metallic 0.08, non-emissive)
  2. Granite_Plinth_Colonnade  (roughness 0.72, metallic 0.04, non-emissive)
  3. Bronze_Ribbon_Glass       (roughness 0.14, metallic 0.72, non-emissive)
  4. Geulpan_Banner_Glow       (roughness 0.45, metallic 0.02, warm illuminated cream parchment banner)
  5. Warm_Office_Windows_Glow  (roughness 0.18, metallic 0.10, warm amber corporate ribbon & lobby glow)
  6. Cool_Office_Accent_Glow   (roughness 0.18, metallic 0.10, crisp cool-white executive band glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a60_kyobo_gwanghwamun.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "kyobo-gwanghwamun.glb")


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


# Cesar Pelli warm polished brown-mahogany granite palette
GRANITE_MAIN    = 0x845d49
GRANITE_LIGHT   = 0x976d57
GRANITE_DARK    = 0x694838
GRANITE_CORNICE = 0x8f6651

PLINTH_SKIRT    = 0x453b36
PLINTH_STEP     = 0x6a5e56
PLINTH_COL      = 0x7d5846
ROOF_DECK       = 0x4b4744

BRONZE_FRAME    = 0x241e1b
BRONZE_GLASS    = 0x1d2229
BRONZE_LOUVER   = 0x38312d
INK_DARK        = 0x26211e

# Geulpan cream-parchment civic poetry banner colors (daytime base color + warm glow at night)
GEULPAN_CREAM   = 0xf5ecd6
GEULPAN_BORDER  = 0xe4d4b0
GEULPAN_ACCENT  = 0x9fc2a2
GEULPAN_GOLD    = 0xdfb868

# Office ribbon window daytime base colors (dark architectural bronze-glass by day)
DAY_WARM_WIN    = 0x2c2925
DAY_COOL_WIN    = 0x252d36
DAY_LOBBY_WIN   = 0x352e27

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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [
            (b01, b11, t11, t01),  # +Z
            (b10, b00, t00, t10),  # -Z
            (b00, b01, t01, t00),  # -X
            (b11, b10, t10, t11),  # +X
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

    def quad_face(self, face_dir, cx, y0, cz, span, h, hex_c, shade=1.0):
        """Outward-facing axis-aligned vertical quad: face_dir in ('-X','+X','-Z','+Z')."""
        hs = span * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.03)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        if face_dir == "-X":
            pts = ((cx, y0, cz - hs), (cx, y0, cz + hs), (cx, y1, cz + hs), (cx, y1, cz - hs))
        elif face_dir == "+X":
            pts = ((cx, y0, cz + hs), (cx, y0, cz - hs), (cx, y1, cz - hs), (cx, y1, cz + hs))
        elif face_dir == "+Z":
            pts = ((cx - hs, y0, cz), (cx + hs, y0, cz), (cx + hs, y1, cz), (cx - hs, y1, cz))
        else:  # "-Z"
            pts = ((cx + hs, y0, cz), (cx - hs, y0, cz), (cx - hs, y1, cz), (cx + hs, y1, cz))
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


def add_geulpan_banner(bronze, geulpan, face_dir, coord, center_u, y0, width, height):
    """Build framed Gwanghwamun Geulpan civic poetry banner with crisp calligraphy silhouette bars."""
    frame_t = 0.42
    frame_d = 0.48
    sign = -1.0 if face_dir in ("-X", "-Z") else 1.0
    out_panel = coord + sign * 0.24
    out_art   = coord + sign * 0.28
    out_ink   = coord + sign * 0.34

    if face_dir in ("-X", "+X"):
        fx = coord + sign * (frame_d * 0.5)
        # Outer dark-bronze architectural frame (top, bottom, left, right)
        bronze.box(fx, y0 + height - frame_t, center_u, frame_d, frame_t, width + 0.2, BRONZE_FRAME, 1.04)
        bronze.box(fx, y0, center_u, frame_d, frame_t, width + 0.2, BRONZE_FRAME, 1.00, cap_bot=True)
        bronze.box(fx, y0, center_u - width * 0.5 + frame_t * 0.5, frame_d, height, frame_t, BRONZE_FRAME, 1.02)
        bronze.box(fx, y0, center_u + width * 0.5 - frame_t * 0.5, frame_d, height, frame_t, BRONZE_FRAME, 1.02)
        # Warm parchment glowing canvas
        inner_w = width - frame_t * 2.0
        inner_h = height - frame_t * 2.0
        geulpan.quad_face(face_dir, out_panel, y0 + frame_t, center_u, inner_w, inner_h, GEULPAN_CREAM, 1.04)
        # Seasonal botanical / sky-gold margin accents on canvas
        geulpan.quad_face(face_dir, out_art, y0 + frame_t + inner_h - 0.85, center_u, inner_w - 0.5, 0.55, GEULPAN_ACCENT, 1.02)
        geulpan.quad_face(face_dir, out_art, y0 + frame_t + 0.30, center_u, inner_w - 0.5, 0.55, GEULPAN_GOLD, 1.02)
        # Stylized Korean poetic calligraphy lines (dark ink raised proud of canvas -> readable day & night!)
        poem_rows = [
            (0.68, 0.72, -0.04),
            (0.51, 0.80,  0.02),
            (0.34, 0.62, -0.06),
            (0.18, 0.28,  0.24),  # author attribution line at lower-right
        ]
        for fy, fw, fu in poem_rows:
            ry = y0 + frame_t + fy * inner_h
            rw = fw * inner_w
            ru = center_u + fu * inner_w
            line_h = 0.52 if fy > 0.25 else 0.34
            # Break each poetic line into natural Hangul phrase blocks
            n_seg = 4 if fy > 0.25 else 2
            seg_w = (rw - (n_seg - 1) * 0.55) / n_seg
            for si in range(n_seg):
                su = ru - rw * 0.5 + seg_w * 0.5 + si * (seg_w + 0.55)
                bronze.quad_face(face_dir, out_ink, ry, su, seg_w, line_h, INK_DARK, 1.00)
        # Small red-ochre seal / signature accent mark at bottom corner
        bronze.quad_face(face_dir, out_ink, y0 + frame_t + 0.16 * inner_h, center_u - inner_w * 0.36, 0.85, 0.85, GRANITE_MAIN, 1.15)
    else:
        fz = coord + sign * (frame_d * 0.5)
        bronze.box(center_u, y0 + height - frame_t, fz, width + 0.2, frame_t, frame_d, BRONZE_FRAME, 1.04)
        bronze.box(center_u, y0, fz, width + 0.2, frame_t, frame_d, BRONZE_FRAME, 1.00, cap_bot=True)
        bronze.box(center_u - width * 0.5 + frame_t * 0.5, y0, fz, frame_t, height, frame_d, BRONZE_FRAME, 1.02)
        bronze.box(center_u + width * 0.5 - frame_t * 0.5, y0, fz, frame_t, height, frame_d, BRONZE_FRAME, 1.02)
        inner_w = width - frame_t * 2.0
        inner_h = height - frame_t * 2.0
        geulpan.quad_face(face_dir, center_u, y0 + frame_t, out_panel, inner_w, inner_h, GEULPAN_CREAM, 1.04)
        geulpan.quad_face(face_dir, center_u, y0 + frame_t + inner_h - 0.78, out_art, inner_w - 0.5, 0.48, GEULPAN_ACCENT, 1.02)
        geulpan.quad_face(face_dir, center_u, y0 + frame_t + 0.26, out_art, inner_w - 0.5, 0.48, GEULPAN_GOLD, 1.02)
        poem_rows = [
            (0.68, 0.70, -0.03),
            (0.50, 0.78,  0.02),
            (0.32, 0.58, -0.05),
            (0.17, 0.26,  0.22),
        ]
        for fy, fw, fu in poem_rows:
            ry = y0 + frame_t + fy * inner_h
            rw = fw * inner_w
            ru = center_u + fu * inner_w
            line_h = 0.46 if fy > 0.25 else 0.30
            n_seg = 3 if fy > 0.25 else 2
            seg_w = (rw - (n_seg - 1) * 0.50) / n_seg
            for si in range(n_seg):
                su = ru - rw * 0.5 + seg_w * 0.5 + si * (seg_w + 0.50)
                bronze.quad_face(face_dir, su, ry, out_ink, seg_w, line_h, INK_DARK, 1.00)


def build_kyobo_gwanghwamun(granite, plinth, bronze, geulpan, warm_glow, cool_glow):
    W = 33.8   # X = -16.9..+16.9 (0.5 m clear of east annex c_0_-2 #382)
    D = 90.4   # Z = -45.2..+45.2 (strictly inside surveyed 91.2 m length)
    HX = W * 0.5
    HZ = D * 0.5

    # 1. -4.00 m Dark Granite Foundation Skirt & Stepped Plaza Apron
    plinth.box(0.0, SKIRT_Y, 0.0, W + 0.2, 0.55 - SKIRT_Y, D + 0.2, PLINTH_SKIRT, 0.98)
    plinth.box(0.0, 0.55, 0.0, W - 0.2, 0.35, D - 0.2, PLINTH_STEP, 1.04)

    # 2. Grand Double-Height Perimeter Granite Colonnade (y = 0.90..10.40 m)
    col_y0, col_h = 0.90, 9.50
    # Recessed corporate & Kyobo Bookstore glass lobby core
    bronze.box(0.0, col_y0, 0.0, W - 5.2, col_h, D - 5.2, BRONZE_GLASS, 1.00, cap_top=False)
    # Warm glowing lobby vitrines on all 4 sides
    warm_glow.box(0.0, col_y0 + 0.65, 0.0, W - 4.9, col_h - 1.5, D - 4.9, DAY_LOBBY_WIN, 1.02, cap_top=False)
    # Dark bronze lobby entrance frames & mullions along Sejong-daero (-X) and Jongno (+Z)
    for cz in (-36.0, -24.0, -12.0, 0.0, 12.0, 24.0, 36.0):
        bronze.box(-HX + 2.45, col_y0, cz, 0.35, col_h, 0.42, BRONZE_FRAME, 1.02, cap_top=False)
        bronze.box( HX - 2.45, col_y0, cz, 0.35, col_h, 0.42, BRONZE_FRAME, 1.02, cap_top=False)
    # Grand projecting bronze entrance canopies (West Sejong-daero & South Jongno)
    bronze.box(-HX + 1.1, 4.95, 0.0, 2.8, 0.48, 16.5, BRONZE_FRAME, 1.05, cap_top=True, cap_bot=True)
    warm_glow.box(-HX + 1.1, 4.78, 0.0, 2.1, 0.16, 15.2, GEULPAN_CREAM, 1.02, cap_top=False)
    bronze.box(0.0, 4.95, HZ - 1.1, 14.5, 0.48, 2.8, BRONZE_FRAME, 1.05, cap_top=True, cap_bot=True)
    warm_glow.box(0.0, 4.78, HZ - 1.1, 13.2, 0.16, 2.1, GEULPAN_CREAM, 1.02, cap_top=False)

    # Heavy perimeter colonnade piers (12 bays along West/East, 5 bays along South/North)
    n_z_col = 12
    for iz in range(n_z_col + 1):
        pz = -HZ + 1.2 + iz * ((D - 2.4) / n_z_col)
        is_end = (iz == 0 or iz == n_z_col)
        pw = 2.15 if is_end else 1.55
        pd = 2.15 if is_end else 1.55
        plinth.box(-HX + pw * 0.5, col_y0, pz, pw, col_h, pd, PLINTH_COL, 1.01, cap_top=False)
        plinth.box( HX - pw * 0.5, col_y0, pz, pw, col_h, pd, PLINTH_COL, 1.01, cap_top=False)
    n_x_col = 5
    for ix in range(1, n_x_col):
        px = -HX + 1.2 + ix * ((W - 2.4) / n_x_col)
        plinth.box(px, col_y0, -HZ + 0.85, 1.55, col_h, 1.55, PLINTH_COL, 1.01, cap_top=False)
        plinth.box(px, col_y0,  HZ - 0.85, 1.55, col_h, 1.55, PLINTH_COL, 1.01, cap_top=False)

    # Monumental horizontal granite transfer fascia above colonnade (y = 10.4..12.6 m)
    granite.box(0.0, 10.40, 0.0, W + 0.16, 2.20, D + 0.16, GRANITE_MAIN, 1.03, cap_top=True, cap_bot=True)

    # 3. Main Cesar Pelli Monolith Shaft (y = 12.6..89.2 m = 21 upper office floors)
    shaft_y0 = 12.60
    shaft_y1 = 89.20
    shaft_h  = shaft_y1 - shaft_y0

    # Recessed continuous dark-bronze curtainwall glass core
    bronze.box(0.0, shaft_y0, 0.0, W - 1.35, shaft_h, D - 1.35, BRONZE_GLASS, 1.00, cap_top=False)

    # Rhythmic vertical polished granite piers along West (-X) & East (+X) facades (23 piers = 22 bays)
    n_z_piers = 22
    for iz in range(n_z_piers + 1):
        pz = -HZ + 1.15 + iz * ((D - 2.30) / n_z_piers)
        is_corner = (iz == 0 or iz == n_z_piers)
        is_major  = (iz % 4 == 0)
        pier_d = 2.30 if is_corner else (1.42 if is_major else 0.92)
        pier_w = 1.65 if is_corner else (1.28 if is_major else 1.08)
        col_c  = GRANITE_DARK if is_corner else (GRANITE_LIGHT if is_major else GRANITE_MAIN)
        granite.box(-HX + pier_w * 0.5, shaft_y0, pz, pier_w, shaft_h, pier_d, col_c, 1.00, cap_top=False)
        granite.box( HX - pier_w * 0.5, shaft_y0, pz, pier_w, shaft_h, pier_d, col_c, 1.00, cap_top=False)

    # Rhythmic vertical granite piers along South (+Z) & North (-Z) facades (9 piers = 8 bays)
    n_x_piers = 8
    for ix in range(1, n_x_piers):
        px = -HX + 1.15 + ix * ((W - 2.30) / n_x_piers)
        is_major = (ix % 2 == 0)
        pier_w = 1.32 if is_major else 0.92
        pier_d = 1.24 if is_major else 1.06
        col_c  = GRANITE_LIGHT if is_major else GRANITE_MAIN
        granite.box(px, shaft_y0, -HZ + pier_d * 0.5, pier_w, shaft_h, pier_d, col_c, 1.00, cap_top=False)
        granite.box(px, shaft_y0,  HZ - pier_d * 0.5, pier_w, shaft_h, pier_d, col_c, 1.00, cap_top=False)

    # 21 horizontal granite spandrel courses + alternating glowing office ribbon windows
    n_floors = 21
    fl_h = shaft_h / n_floors  # ~3.65 m per floor
    for fi in range(n_floors):
        fy0 = shaft_y0 + fi * fl_h
        # Horizontal polished granite spandrel band (flush with piers for Pelli's iconic stone-grid weave)
        sp_h = 1.48 if fi in (0, 10, 20) else 1.28
        sp_c = GRANITE_LIGHT if fi in (10, 20) else GRANITE_MAIN
        granite.box(0.0, fy0, 0.0, W - 0.14, sp_h, D - 0.14, sp_c, 1.01, cap_top=False)

        # Illuminated office window ribbon strips (varied warm corporate & cool executive occupancy)
        win_y = fy0 + sp_h + 0.18
        win_h = fl_h - sp_h - 0.34
        # Deterministic realistic corporate night pattern (skip Geulpan banner height on lower 2 floors)
        if fi >= 3:
            # West & East facades: split into 3 office zones along Z for organic night life
            for zi, (zc, zspan) in enumerate(((-29.5, 25.0), (0.0, 26.0), (29.5, 25.0))):
                hval = (fi * 7 + zi * 13) % 11
                if hval in (0, 1, 3, 5, 7):
                    warm_glow.quad_face("-X", -HX + 0.56, win_y, zc, zspan, win_h, DAY_WARM_WIN, 1.00)
                    warm_glow.quad_face("+X",  HX - 0.56, win_y, zc, zspan, win_h, DAY_WARM_WIN, 1.00)
                elif hval in (2, 6, 9):
                    cool_glow.quad_face("-X", -HX + 0.56, win_y, zc, zspan, win_h, DAY_COOL_WIN, 1.00)
                    cool_glow.quad_face("+X",  HX - 0.56, win_y, zc, zspan, win_h, DAY_COOL_WIN, 1.00)
            # South & North facades
            hval_sn = (fi * 5 + 3) % 7
            if hval_sn in (0, 2, 4):
                warm_glow.quad_face("+Z", 0.0, win_y,  HZ - 0.56, W - 5.2, win_h, DAY_WARM_WIN, 1.00)
                warm_glow.quad_face("-Z", 0.0, win_y, -HZ + 0.56, W - 5.2, win_h, DAY_WARM_WIN, 1.00)
            elif hval_sn in (1, 5):
                cool_glow.quad_face("+Z", 0.0, win_y,  HZ - 0.56, W - 5.2, win_h, DAY_COOL_WIN, 1.00)
                cool_glow.quad_face("-Z", 0.0, win_y, -HZ + 0.56, W - 5.2, win_h, DAY_COOL_WIN, 1.00)

    # 4. Crisp Projecting Double-Stepped Crown Cornice (y = 89.2..92.2 m)
    granite.box(0.0, 89.20, 0.0, W + 0.50, 1.35, D + 0.50, GRANITE_CORNICE, 1.03, cap_top=True, cap_bot=True)
    granite.box(0.0, 90.55, 0.0, W + 1.05, 1.45, D + 1.05, GRANITE_LIGHT, 1.06, cap_top=True, cap_bot=True)
    # Subtle warm crown parapet architectural uplight strip on all 4 sides
    warm_glow.quad_face("-X", -HX - 0.34, 90.10, 0.0, D - 2.4, 0.38, DAY_WARM_WIN, 1.04)
    warm_glow.quad_face("+X",  HX + 0.34, 90.10, 0.0, D - 2.4, 0.38, DAY_WARM_WIN, 1.04)
    warm_glow.quad_face("+Z", 0.0, 90.10,  HZ + 0.34, W - 2.4, 0.38, DAY_WARM_WIN, 1.04)
    warm_glow.quad_face("-Z", 0.0, 90.10, -HZ - 0.34, W - 2.4, 0.38, DAY_WARM_WIN, 1.04)

    # 5. Recessed Rooftop Mechanical Penthouse & Louver Screen (y = 92.0..97.2 m)
    plinth.box(0.0, 91.90, 0.0, W - 1.6, 0.25, D - 1.6, ROOF_DECK, 0.96)
    granite.box(0.0, 92.00, 0.0, W - 9.2, 5.20, D - 22.0, GRANITE_DARK, 1.01, cap_top=True)
    bronze.box(0.0, 92.60, 0.0, W - 8.8, 3.40, D - 24.4, BRONZE_LOUVER, 1.02, cap_top=False)
    # Rooftop helipad apron markings on north roof terrace
    plinth.box(0.0, 92.12, -37.2, 11.2, 0.14, 11.2, PLINTH_STEP, 1.05)

    # 6. Iconic Gwanghwamun Geulpan (광화문글판) Civic Poetry Banners!
    # Primary monumental banner facing West (-X) onto Sejong-daero & Gwanghwamun Square
    add_geulpan_banner(bronze, geulpan, "-X", -HX - 0.05, 0.0, 11.40, 23.2, 9.20)
    # Matching framed banner facing South (+Z) onto Jongno Intersection
    add_geulpan_banner(bronze, geulpan, "+Z",  HZ + 0.05, 0.0, 11.40, 17.2, 8.00)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("Granite_Monolith_Piers",   roughness=0.52, metallic=0.08)
    plinth    = BucketBuilder("Granite_Plinth_Colonnade", roughness=0.72, metallic=0.04)
    bronze    = BucketBuilder("Bronze_Ribbon_Glass",      roughness=0.14, metallic=0.72)
    geulpan   = BucketBuilder("Geulpan_Banner_Glow",      roughness=0.45, metallic=0.02,
                              emissive_rgb=(1.00, 0.89, 0.66), emissive_strength=1.45)
    warm_glow = BucketBuilder("Warm_Office_Windows_Glow", roughness=0.18, metallic=0.10,
                              emissive_rgb=(1.00, 0.80, 0.46), emissive_strength=1.55)
    cool_glow = BucketBuilder("Cool_Office_Accent_Glow",  roughness=0.18, metallic=0.10,
                              emissive_rgb=(0.82, 0.90, 1.00), emissive_strength=1.35)

    build_kyobo_gwanghwamun(granite, plinth, bronze, geulpan, warm_glow, cool_glow)

    objs = [b.to_object() for b in (granite, plinth, bronze, geulpan, warm_glow, cool_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[kyobo-gwanghwamun] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[kyobo-gwanghwamun] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
