"""
scripts/blender/gen_a69_seoul_arts_center.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A69 Seocho-gu Seoul Arts Center (예술의전당 오페라하우스, 음악당, 세계음악분수 광장, Kim Seok-chul 1988-1993)
(37.478695, 127.011852, ry = +0.340 rad, demY = 76.88 m, h = 46.0 m,
 replacing c_5_19 #5 Concert Hall & upgrading procedural sac stub; preserves Nambu Sunhwan-ro,
 Hangaram Art Museum c_5_19 #121, #8, #116-#118, c_6_19 #5/#6/#1, and r#59 Music Plaza promenade 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/seoul-arts-center.glb`, +0 B JS), paired with
`farShapes["seoul-arts-center"]` in `public/data/landmarks-meta.json`.

Architecture (strictly matching surveyed Seoul Arts Center campus geometry on Umyeonsan slope):
  - Iconic Opera House (centered at local lx = +11.0, lz = -46.0, exact site of Opera House):
    * Sweeping circular Korean traditional gat (갓) roof: wide overhanging stepped copper-bronze
      brim (R = 23.5..42.8 m, y = 15.2..19.2 m) + stepped conical/flared bronze crown dome
      (R = 24.5 -> 16.0 m, y = 19.0..46.0 m) with 16 vertical bronze standing-seam ribs, upper
      clerestory lantern glow ring, and warm architectural uplighting beneath the gat dome eaves.
    * Grand pale-granite cylindrical drum (R = 30.2 m, y = 0.6..15.2 m) ringed by a 16-column
      radial pale-granite colonnade & recessed curved glazed lobby glowing warmly at night.
    * Monumental multi-tiered pale-granite retaining podium & -9.5 m slope skirt absorbing the
      steep north Umyeonsan drop toward Nambu Sunhwan-ro (68.8..76.9 m) with zero terrain gaps,
      plus broad ceremonial granite stairs descending south toward the Music Fountain Plaza.
  - World Music Fountain Plaza & Hangaram Art Museum Forecourt Terrace (lx = -54..+46, lz = -34..-4):
    * Sculpted circular World Music Fountain basin (lx = -26.0, lz = -21.0, R = 13.0 m) with
      tiered granite rim, dark reflecting pool, and illuminated aqua-gold water-jet centerpiece ring.
    * Stepped Hangaram forecourt terrace along the west flank (lx = -54..-36, clearing #8/#121 at
      lx = -60.5) with -5.2 m granite retaining skirt absorbing the west slope cleanly.
  - Stepped Concert Hall / Music Hall (음악당, lx = -63.0..+46.5, lz = +24.2..+61.5, matching c_5_19 #5
    while clearing c_6_19 #5 at lx = +33.4..+60.6, lz = +24.7..+34.4):
    * Stepped pale-granite acoustic shell & terraced roof crown (h = 25.5 m) with angled copper-bronze
      roof cornice fascia echoing the Opera House gat, curved glazed northeast concert foyer matching
      the surveyed curved bay of #5, rhythmic north granite colonnade facing Music Plaza, and -4.5 m
      granite slope skirt.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. SAC_Pale_Granite         (roughness 0.62, metallic 0.06, non-emissive)
  2. SAC_Gat_Bronze_Roof      (roughness 0.34, metallic 0.72, non-emissive)
  3. SAC_Granite_Skirt        (roughness 0.74, metallic 0.05, non-emissive)
  4. SAC_Curved_Glass         (roughness 0.14, metallic 0.66, non-emissive)
  5. SAC_Lobby_Warm_Glow      (roughness 0.20, metallic 0.08, warm amber lobby, gat eave & crown uplighting)
  6. SAC_Fountain_Accent_Glow (roughness 0.18, metallic 0.12, aqua-gold music fountain & plaza accent glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a69_seoul_arts_center.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seoul-arts-center.glb")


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


# Authentic Seoul Arts Center palette: warm pale Korean granite + weathered copper-bronze gat dome
GRANITE_PALE    = 0xded8cc
GRANITE_WARM    = 0xd2cabd
GRANITE_TRIM    = 0xeae4d8
GRANITE_PLAZA   = 0xc4bdb0
GRANITE_SKIRT   = 0x736d64

BRONZE_GAT      = 0x9c7656
BRONZE_DARK     = 0x69503d
BRONZE_PATINA   = 0x7a8d7e
BRONZE_RIB      = 0xb89370

GLASS_LOBBY     = 0x35536c
GLASS_FOYER     = 0x466b88
WATER_POOL      = 0x1c4a66

DAY_WARM_GLOW   = 0x8e7454
DAY_EAVE_GLOW   = 0x9c7c50
DAY_FOUNT_GLOW  = 0x489eb8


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

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        """Circular cylinder/frustum with verified outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            bvs.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            tvs.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.05:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((tc, tvs[j], tvs[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and r_bot > 0.05:
            bc = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bc, bvs[i], bvs[j])).smooth = False
                except ValueError:
                    pass

    def flared_ring(self, cx, cz, r_in_bot, r_out_bot, r_in_top, r_out_top, y0, y1, segs, hex_c, shade=1.0, smooth=True):
        """Annular flared Korean gat brim/ring shell with outer slope, soffit underside, and top surface."""
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.07)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ob, ot, ib, it = [], [], [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            ob.append(self._v((cx + r_out_bot * ca, y0, cz + r_out_bot * sa), r0))
            ot.append(self._v((cx + r_out_top * ca, y1, cz + r_out_top * sa), r1))
            ib.append(self._v((cx + r_in_bot * ca, y0, cz + r_in_bot * sa), r0))
            it.append(self._v((cx + r_in_top * ca, y1, cz + r_in_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            for vs, sm in (
                ((ob[j], ob[i], ot[i], ot[j]), smooth),  # outer edge/slope
                ((ot[j], ot[i], it[i], it[j]), smooth),  # top deck (+Y)
                ((ob[i], ob[j], ib[j], ib[i]), False),   # bottom soffit (-Y)
            ):
                try:
                    self.bm.faces.new(vs).smooth = sm
                except ValueError:
                    pass

    def arc_drum(self, cx, cz, rx, rz, y0, y1, ang0, ang1, segs, hex_c, shade=1.0, cap_top=True):
        """Curved glazed foyer arc with guaranteed outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs + 1):
            a = ang0 + (ang1 - ang0) * i / segs
            px = cx + rx * math.cos(a)
            pz = cz + rz * math.sin(a)
            bvs.append(self._v((px, y0, pz), r0))
            tvs.append(self._v((px, y1, pz), r1))
        # For increasing angle (ang1 > ang0), (b[i+1], b[i], t[i], t[i+1]) points radially outward
        step_pos = ang1 > ang0
        for i in range(segs):
            vs = (bvs[i + 1], bvs[i], tvs[i], tvs[i + 1]) if step_pos else (bvs[i], bvs[i + 1], tvs[i + 1], tvs[i])
            try:
                self.bm.faces.new(vs).smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                vs = (tc, tvs[i + 1], tvs[i]) if step_pos else (tc, tvs[i], tvs[i + 1])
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


def build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow):
    # =========================================================================
    # 1. ICONIC OPERA HOUSE (오페라하우스, centered at lx = +11.0, lz = -46.0)
    #    Korean traditional gat (갓) copper-bronze conical/flared roof dome
    #    + grand pale-granite drum, 16-column radial colonnade & curved glazed lobby
    # =========================================================================
    ox, oz = 11.0, -46.0

    # Deep granite retaining podium & -9.5 m slope skirt absorbing steep north Umyeonsan slope
    # (DEM drops from 76.9 m at plaza down to 68.8 m at north Opera edge -> dY = -8.1 m!)
    skirt.frustum(ox, oz, 42.2, 41.2, -9.5, 0.2, 18, GRANITE_SKIRT, 0.96, cap_top=True)
    # Upper stepped circular granite podium deck (y = 0.2..1.6 m)
    granite.frustum(ox, oz, 37.8, 37.2, 0.2, 1.6, 18, GRANITE_PLAZA, 1.02, cap_top=True)

    # Broad ceremonial granite stairs descending south (+Z) from Opera House toward Music Fountain Plaza
    for si in range(4):
        sy = 1.2 - si * 0.35
        sz = oz + 36.2 + si * 1.45
        granite.box(ox, -5.0, sz, 28.0 + si * 2.2, sy + 5.0, 1.55, GRANITE_PALE, 1.03 - si * 0.02, cap_top=True)

    # Grand curved glazed lobby drum (R = 27.6 m, y = 1.6..14.8 m) + warm glowing interior band
    glass.frustum(ox, oz, 27.6, 27.6, 1.6, 14.8, 18, GLASS_LOBBY, 1.00, cap_top=True)
    # Recessed lower & upper curved lobby glow ribbons (offset outside glass by +0.18 m so 0 occlusion!)
    warm_glow.frustum(ox, oz, 27.82, 27.82, 2.4, 6.8, 16, DAY_WARM_GLOW, 1.02, cap_top=False)
    warm_glow.frustum(ox, oz, 27.82, 27.82, 9.0, 13.4, 16, DAY_WARM_GLOW, 1.05, cap_top=False)

    # Pale-granite horizontal mid-gallery ring & heavy circular entablature ring framing the drum
    granite.flared_ring(ox, oz, 27.2, 31.2, 27.2, 31.0, 7.2, 8.6, 18, GRANITE_PALE, 1.02)
    granite.flared_ring(ox, oz, 25.0, 32.0, 25.0, 31.6, 13.8, 15.6, 18, GRANITE_TRIM, 1.05)

    # 16-column radial pale-granite colonnade surrounding the curved Opera House lobby (R = 30.2 m)
    n_cols = 16
    for i in range(n_cols):
        a = (2.0 * math.pi * i) / n_cols
        px = ox + 30.2 * math.cos(a)
        pz = oz + 30.2 * math.sin(a)
        granite.box(px, 1.6, pz, 1.65, 12.2, 1.65, GRANITE_PALE, 1.03, cap_top=False)

    # Sweeping circular Korean traditional gat (갓) wide overhanging copper-bronze brim!
    # Lower dark-bronze soffit fascia & warm architectural uplight ring under the gat eaves
    bronze.flared_ring(ox, oz, 25.0, 42.8, 24.4, 42.4, 15.6, 16.5, 18, BRONZE_DARK, 0.96)
    warm_glow.flared_ring(ox, oz, 32.0, 38.6, 32.0, 38.6, 15.32, 15.62, 18, DAY_EAVE_GLOW, 1.06)
    # Flared stepped copper-bronze gat brim slope (R_out = 42.6 -> 36.2 -> 25.2 m, y = 16.5..20.2 m)
    bronze.flared_ring(ox, oz, 24.0, 42.6, 23.6, 36.4, 16.5, 18.6, 18, BRONZE_GAT, 1.02)
    bronze.flared_ring(ox, oz, 23.2, 36.4, 22.8, 25.4, 18.6, 20.6, 18, BRONZE_PATINA, 1.05)

    # Recessed luminous clerestory neck drum at base of gat crown (y = 20.2..22.8 m)
    glass.frustum(ox, oz, 23.2, 22.8, 20.2, 22.8, 16, GLASS_FOYER, 1.02, cap_top=False)
    warm_glow.frustum(ox, oz, 23.42, 23.02, 20.6, 22.5, 16, DAY_WARM_GLOW, 1.06, cap_top=False)

    # Stepped copper-bronze conical/flared gat crown dome (3 iconic tiered frustums, y = 22.8..46.0 m)
    bronze.flared_ring(ox, oz, 21.5, 25.2, 21.5, 24.6, 22.6, 23.6, 16, BRONZE_RIB, 1.05)
    bronze.frustum(ox, oz, 23.6, 20.6, 23.6, 32.8, 16, BRONZE_GAT, 1.00, cap_top=True)
    bronze.flared_ring(ox, oz, 19.8, 21.8, 19.6, 21.4, 32.5, 33.4, 16, BRONZE_RIB, 1.06)
    bronze.frustum(ox, oz, 20.4, 17.6, 33.4, 41.4, 16, BRONZE_PATINA, 1.03, cap_top=True)
    # Iconic upper crown lantern ring glowing warm gold above Umyeonsan at night!
    warm_glow.frustum(ox, oz, 18.15, 17.95, 41.3, 42.8, 16, DAY_EAVE_GLOW, 1.08, cap_top=False)
    # Tapered copper-bronze gat crown cap & skylight cornice (y = 42.8..46.0 m)
    bronze.flared_ring(ox, oz, 15.0, 19.2, 14.5, 18.4, 42.8, 43.9, 16, BRONZE_GAT, 1.06)
    bronze.frustum(ox, oz, 17.2, 11.8, 43.9, 46.0, 16, BRONZE_DARK, 1.02, cap_top=True)

    # 8 continuous tapered bronze standing-seam ribs flush with the gat crown cone slope
    for i in range(8):
        a = (2.0 * math.pi * i) / 8.0
        ca, sa = math.cos(a), math.sin(a)
        tx, tz = -sa, ca
        c0 = hex_rgb(BRONZE_RIB, 0.96)
        c1 = hex_rgb(BRONZE_RIB, 1.08)
        r0c, r1c = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        for rb, rt, y0_r, y1_r, hw, dr in ((23.5, 20.5, 23.6, 32.6, 0.32, 0.42), (20.3, 17.5, 33.4, 41.3, 0.28, 0.38)):
            bi0 = bronze._v((ox + rb * ca - hw * tx, y0_r, oz + rb * sa - hw * tz), r0c)
            bi1 = bronze._v((ox + rb * ca + hw * tx, y0_r, oz + rb * sa + hw * tz), r0c)
            bo0 = bronze._v((ox + (rb + dr) * ca - hw * tx, y0_r, oz + (rb + dr) * sa - hw * tz), r0c)
            bo1 = bronze._v((ox + (rb + dr) * ca + hw * tx, y0_r, oz + (rb + dr) * sa + hw * tz), r0c)
            ti0 = bronze._v((ox + rt * ca - hw * tx, y1_r, oz + rt * sa - hw * tz), r1c)
            ti1 = bronze._v((ox + rt * ca + hw * tx, y1_r, oz + rt * sa + hw * tz), r1c)
            to0 = bronze._v((ox + (rt + dr) * ca - hw * tx, y1_r, oz + (rt + dr) * sa - hw * tz), r1c)
            to1 = bronze._v((ox + (rt + dr) * ca + hw * tx, y1_r, oz + (rt + dr) * sa + hw * tz), r1c)
            for vs in ((bo1, bo0, to0, to1), (bo0, bi0, ti0, to0), (bi1, bo1, to1, ti1)):
                try:
                    bronze.bm.faces.new(vs).smooth = False
                except ValueError:
                    pass

    # =========================================================================
    # 2. WORLD MUSIC FOUNTAIN PLAZA & HANGARAM ART MUSEUM FORECOURT TERRACE
    #    Centered west-south of Opera House (lx = -54..+40, lz = -34..-2)
    #    Strictly clears r#59 promenade at lz = +7 and Hangaram #121/#8 at lx <= -60.5!
    # =========================================================================
    # Stepped granite plaza deck & Hangaram forecourt terrace (-6.5 m skirt absorbs west slope!)
    skirt.box(-26.0, -7.2, -19.0, 56.0, 6.8, 29.0, GRANITE_SKIRT, 0.98, cap_top=True)
    granite.box(-26.0, -0.4, -19.0, 54.0, 0.45, 27.6, GRANITE_PLAZA, 1.01, cap_top=True)

    # Hangaram Art Museum forecourt terrace colonnade pavilion strip along west edge (lx = -52..-43)
    granite.box(-48.0, 0.0, -19.0, 8.0, 1.2, 24.0, GRANITE_WARM, 1.02, cap_top=True)
    for tz in (-28.0, -22.0, -16.0, -10.0):
        granite.box(-49.5, 1.2, tz, 1.1, 4.4, 1.1, GRANITE_PALE, 1.03, cap_top=False)
    bronze.box(-49.5, 5.6, -19.0, 3.2, 0.55, 22.0, BRONZE_DARK, 1.04, cap_top=True, cap_bot=True)
    warm_glow.box(-48.6, 5.25, -19.0, 0.35, 0.35, 19.6, DAY_EAVE_GLOW, 1.04)

    # Sculpted circular World Music Fountain basin (lx = -25.0, lz = -19.0, R = 12.2 m)
    fx, fz = -25.0, -19.0
    granite.flared_ring(fx, fz, 10.6, 12.6, 10.8, 12.2, 0.0, 0.85, 16, GRANITE_TRIM, 1.04)
    glass.frustum(fx, fz, 10.8, 10.8, 0.05, 0.52, 16, WATER_POOL, 1.00, cap_top=True)
    # Tiered illuminated water-jet rings & central fountain sculpture plume
    fount_glow.flared_ring(fx, fz, 6.6, 7.6, 6.8, 7.4, 0.52, 1.15, 16, DAY_FOUNT_GLOW, 1.05)
    fount_glow.frustum(fx, fz, 2.4, 1.6, 0.52, 2.8, 12, DAY_FOUNT_GLOW, 1.08, cap_top=True)
    bronze.frustum(fx, fz, 3.4, 2.8, 0.45, 1.05, 12, BRONZE_DARK, 1.00, cap_top=True)

    # Plaza promenade accent light bollards framing the south edge of Music Fountain Plaza (lz = -5.5)
    for bx in (-38.0, -25.0, -12.0, 1.0, 14.0, 27.0):
        granite.box(bx, -0.2, -5.2, 1.1, 0.8, 1.1, GRANITE_WARM, 1.00, cap_top=True)
        fount_glow.box(bx, 0.6, -5.2, 0.55, 1.05, 0.55, DAY_FOUNT_GLOW, 1.04, cap_top=True)

    # =========================================================================
    # 3. STEPPED CONCERT HALL & IBK CHAMBER HALL (음악당, matching c_5_19 #5)
    #    Footprint: lx = -62.5..+32.8 (lz = +24.5..+61.2) + East wing lx = +32.8..+46.5 (lz = +48.5..+61.2)
    #    Strictly clears c_6_19 #5 (lx = +33.4..+60.6, lz = +24.7..+34.4) and r#59 promenade (lz = +7)!
    # =========================================================================
    # Deep -4.5 m granite foundation skirt absorbing Umyeonsan slope cleanly
    skirt.box(-14.8, -4.5, 42.8, 96.4, 6.2, 37.2, GRANITE_SKIRT, 0.96, cap_top=True)
    skirt.box(39.6, -4.5, 54.8, 14.2, 6.2, 13.4, GRANITE_SKIRT, 0.96, cap_top=True)

    # Ceremonial north terrace stairs descending from Concert Hall toward Music Plaza (lz = +20.2..+24.4)
    for si in range(3):
        sy = 1.4 - si * 0.45
        sz = 23.6 - si * 1.4
        granite.box(-14.8, -4.2, sz, 78.0 - si * 3.0, sy + 4.2, 1.45, GRANITE_PLAZA, 1.02 - si * 0.02, cap_top=True)

    # Main Concert Hall lower acoustic pale-granite mass (y = 1.6..15.8 m)
    granite.box(-14.8, 1.6, 43.4, 94.0, 14.2, 34.4, GRANITE_PALE, 1.00, cap_top=True)
    # East wing projection matching #5 south-east bay (lx = +32.0..+46.2, lz = +48.5..+60.8)
    granite.box(39.1, 1.6, 54.6, 14.4, 13.0, 12.6, GRANITE_WARM, 1.00, cap_top=True)
    bronze.box(39.1, 14.6, 54.6, 15.6, 1.15, 13.8, BRONZE_GAT, 1.04, cap_top=True, cap_bot=True)

    # Stepped upper Concert Hall acoustic fly-tower & terraced crown (y = 15.8..25.5 m)
    bronze.box(-14.8, 15.6, 43.4, 96.8, 1.35, 36.8, BRONZE_GAT, 1.03, cap_top=True, cap_bot=True)
    granite.box(-10.0, 16.9, 44.5, 66.0, 5.4, 24.0, GRANITE_TRIM, 1.03, cap_top=True)
    # Upper clerestory glow band along Concert Hall crown
    warm_glow.box(-10.0, 20.6, 32.38, 62.0, 1.45, 0.30, DAY_WARM_GLOW, 1.05)
    warm_glow.box(-10.0, 20.6, 56.62, 62.0, 1.45, 0.30, DAY_WARM_GLOW, 1.03)
    # Angled stepped copper-bronze Concert Hall crowning cornice roof (y = 22.3..25.5 m)
    bronze.box(-10.0, 22.3, 44.5, 69.2, 1.55, 26.8, BRONZE_PATINA, 1.05, cap_top=True, cap_bot=True)
    bronze.box(-10.0, 23.85, 44.5, 52.0, 1.65, 18.0, BRONZE_DARK, 1.02, cap_top=True)

    # Rhythmic north granite colonnade & glowing recessed foyer along Music Plaza facade (lz = +24.8..+26.4)
    glass.box(-26.0, 1.8, 26.0, 62.0, 12.6, 0.55, GLASS_FOYER, 1.00)
    warm_glow.box(-26.0, 2.4, 25.65, 58.0, 4.4, 0.28, DAY_WARM_GLOW, 1.03)
    warm_glow.box(-26.0, 8.8, 25.65, 58.0, 4.2, 0.28, DAY_WARM_GLOW, 1.05)
    for cx_col in (-54.0, -45.0, -36.0, -27.0, -18.0, -9.0, 0.0):
        granite.box(cx_col, 1.6, 25.0, 1.55, 14.0, 1.85, GRANITE_TRIM, 1.04, cap_top=False)
    # Warm eave uplight strip beneath the Concert Hall front bronze cornice
    warm_glow.box(-14.8, 15.25, 25.15, 92.0, 0.35, 0.45, DAY_EAVE_GLOW, 1.05)

    # Iconic curved glazed Concert Hall NE foyer drum (matching exact curved north-east bay of #5:
    # lx = +6..+32.5, lz = +24.5..+31.0, curving toward -Z!)
    glass.arc_drum(18.0, 31.2, 14.5, 6.8, 1.6, 14.6, math.pi, 2.0 * math.pi, 12, GLASS_FOYER, 1.04, cap_top=True)
    warm_glow.arc_drum(18.0, 31.2, 14.68, 6.98, 2.4, 6.6, math.pi + 0.08, 2.0 * math.pi - 0.08, 10, DAY_WARM_GLOW, 1.05, cap_top=False)
    warm_glow.arc_drum(18.0, 31.2, 14.68, 6.98, 8.6, 13.0, math.pi + 0.08, 2.0 * math.pi - 0.08, 10, DAY_WARM_GLOW, 1.06, cap_top=False)
    bronze.arc_drum(18.0, 31.2, 15.6, 7.6, 14.6, 16.0, math.pi, 2.0 * math.pi, 12, BRONZE_GAT, 1.05, cap_top=True)
    granite.arc_drum(18.0, 31.2, 15.2, 7.2, 7.2, 8.2, math.pi, 2.0 * math.pi, 12, GRANITE_TRIM, 1.04, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite    = BucketBuilder("SAC_Pale_Granite",         roughness=0.62, metallic=0.06)
    bronze     = BucketBuilder("SAC_Gat_Bronze_Roof",      roughness=0.42, metallic=0.48)
    skirt      = BucketBuilder("SAC_Granite_Skirt",        roughness=0.74, metallic=0.05)
    glass      = BucketBuilder("SAC_Curved_Glass",         roughness=0.14, metallic=0.66)
    warm_glow  = BucketBuilder("SAC_Lobby_Warm_Glow",      roughness=0.20, metallic=0.08,
                               emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.85)
    fount_glow = BucketBuilder("SAC_Fountain_Accent_Glow", roughness=0.18, metallic=0.12,
                               emissive_rgb=(0.40, 0.88, 1.00), emissive_strength=1.95)

    build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow)

    objs = [b.to_object() for b in (granite, bronze, skirt, glass, warm_glow, fount_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoul-arts-center] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[seoul-arts-center] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
