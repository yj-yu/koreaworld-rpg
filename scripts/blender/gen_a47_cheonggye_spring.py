"""
scripts/blender/gen_a47_cheonggye_spring.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A47 Jongno-gu Seorin-dong Cheonggye Plaza 'Spring' Conch-Shell Spire & Pal-seok-dam Waterfall Plaza
(종로구 서린동 청계광장 스프링 소라탑 & 팔석담 폭포 광장, 37.568904, 126.977602)
Zero-JS GLB Hero Asset (`public/models/heroes/cheonggye-spring.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["cheonggye-spring"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame ry = 0.0, centered cleanly inside the open Cheonggye Plaza clearing
between Sejong-daero [-28.2 m W], Cheonggyecheon-ro [-16.3 m N], and Mugyo-ro [+21.0 m E]; zero road
overlap and zero OSM building removal):
  - Tiered Korean Granite Plaza Plinth & Approach Steps (y = -1.80..+1.05 m):
      Deep dark-basalt foundation skirt (-1.80 m) seats flush across the 39.63..40.65 m HDEM grade,
      rising to a crisp 3-tier granite plaza terrace (26.4 x 16.0 m) with wide granite steps on W/N/S
      approaches and circular granite reflection ring around the Spring pedestal.
  - Claes Oldenburg & Coosje van Bruggen's 'Spring' Sculpture (y = +1.05..+21.4 m):
      Unmistakable 20 m tall twisting, organically curving vertical conch-shell spiral rising from
      the west plaza focal ring (lx = -6.4 m), sculpted with bold crimson-red fluted exterior steel
      ribs intertwining continuously with the vivid cobalt-blue interior counter-spiral ribbon.
  - Pal-seok-dam (8-Province Stone) 2-Tier Waterfall Cascade & Candlelight Fountain (lx = +0.8..+12.2 m):
      East-facing stepped granite cascade amphitheater framed by carved 8-province granite wall piers,
      upper & lower cascading waterfall weirs, turquoise-cerulean receiving pool, and vertical
      Candlelight Fountain light columns.
  - Night-Only Architectural Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm golden uplight rings, helical spiral edge illumination & Candlelight Fountain columns
      (`Night_Glow_Warm`) paired with Cheonggyecheon's signature cyan-blue illuminated waterfall
      sheets (`Night_Glow_Waterfall`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plaza_Plinth (roughness 0.78, metallic 0.05, non-emissive)
  2. Spring_Red_Steel     (roughness 0.30, metallic 0.34, non-emissive)
  3. Spring_Blue_Water    (roughness 0.22, metallic 0.30, non-emissive)
  4. Night_Glow_Warm      (roughness 0.22, metallic 0.10, warm Spring uplights & fountain columns)
  5. Night_Glow_Waterfall (roughness 0.18, metallic 0.12, cyan-blue Pal-seok-dam waterfall glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a47_cheonggye_spring.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "cheonggye-spring.glb")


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


# Cheonggye Plaza & Oldenburg 'Spring' Palette
SKIRT_BASALT   = 0x4b4f56  # Deep foundation skirt
GRANITE_LIGHT  = 0xc7c4bc  # Korean Pocheon light granite plaza paving
GRANITE_MID    = 0xa4a19a  # Granite step risers & coping
GRANITE_DARK   = 0x6c6e73  # Dark charcoal granite fountain rim & accent bands
PROVINCE_STONE = 0x8b867d  # Pal-seok-dam 8-province carved granite wall piers

SPRING_RED     = 0xd62828  # Signature Oldenburg vivid crimson-red painted steel
SPRING_RED_HI  = 0xe84038  # Sunlit outer flute crest crimson
SPRING_RED_SH  = 0xa31c1f  # Fluted trough deep crimson shadow

SPRING_BLUE    = 0x1b52b0  # Signature Oldenburg vivid cobalt-blue inner spiral steel
SPRING_BLUE_HI = 0x2c6cd6  # Cobalt flange highlight
SPRING_BLUE_SH = 0x11367a  # Deep cobalt interior shadow

WATER_BASIN    = 0x2a88a8  # Cheonggyecheon reflection & waterfall pool turquoise
WATER_FALL     = 0x62b8d4  # Cascading waterfall curtain sheet
WATER_FOAM     = 0xdbf0f7  # White waterfall splash crest

DAY_WARM_TRIM  = 0xd8d3c8  # Subtle stainless/ivory lamp trim by day (warm gold at night)
DAY_WATER_LED  = 0x7bcbe6  # Translucent aqua cascade lip by day (cyan-blue glow at night)

SKIRT_Y = -1.80
DECK_Y  = 1.05
SPRING_X = -6.20
SPRING_Z = 0.00
# SPRING_ONLY=1: 조형물만 내보낸다 (2026-12-10). 기단, 팔석담, 폭포는 청계광장 히어로(scripts/gwanghwamun/gen_city_plazas.py)가
# OSM 위치에 그리므로, 여기서는 스프링을 원점에 두고 광장 원형 기단 윗면(지형 +0.41 m)에 맞춰 내린다.
SPRING_ONLY = os.environ.get("SPRING_ONLY") == "1"
if SPRING_ONLY:
    DECK_Y = 0.41 - 0.74
    SPRING_X = 0.0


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

    def frustum(self, cx, y0, cz, r0, r1, h, hex_bot, hex_top=None, segs=16,
                shade_bot=0.92, shade_top=1.06, cap_top=True, cap_bot=False, smooth=True):
        if hex_top is None:
            hex_top = hex_bot
        cb = hex_rgb(hex_bot, shade_bot)
        ct = hex_rgb(hex_top, shade_top)
        rb = (cb[0], cb[1], cb[2], 1.0)
        rt = (ct[0], ct[1], ct[2], 1.0)
        y1 = y0 + h
        bot, top = [], []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + ca * r0, y0, cz + sa * r0), rb))
            top.append(self._v((cx + ca * r1, y1, cz + sa * r1), rt))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bot[j], bot[i], top[i], top[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y1, cz), rt)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((top[j], top[i], tc)).smooth = False
                except ValueError:
                    pass
        if cap_bot:
            bc = self._v((cx, y0, cz), rb)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bot[i], bot[j], bc)).smooth = False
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


def build_plaza_and_waterfall(stone, blue_water, em_warm, em_water):
    """Tiered Korean granite Cheonggye Plaza plinth, Spring reflection ring & Pal-seok-dam waterfall cascade."""
    # Deep foundation skirt covering 26.4 x 16.0 m plaza footprint down to SKIRT_Y = -1.80 m
    stone.box(0.0, SKIRT_Y, 0.0, 26.4, DECK_Y - SKIRT_Y, 16.0, SKIRT_BASALT, 0.94, cap_top=True)
    # Main Korean light-granite plaza slab (y = DECK_Y - 0.18 .. DECK_Y)
    stone.box(0.0, DECK_Y - 0.18, 0.0, 26.8, 0.20, 16.4, GRANITE_LIGHT, 1.03, cap_top=True)

    # Broad granite approach steps descending on West (-X facing Sejong-daero), North (-Z) & South (+Z)
    for i in range(3):
        sy = DECK_Y - 0.36 * (i + 1)
        stone.box(-13.4 - 0.45 * (i + 1), SKIRT_Y, 0.0, 0.50, sy - SKIRT_Y, 13.0 + i * 0.8,
                  GRANITE_MID if i % 2 else GRANITE_LIGHT, 1.00)
        for sz in (-1.0, 1.0):
            stone.box(-3.0, SKIRT_Y, sz * (8.2 + 0.42 * (i + 1)), 15.0 + i * 0.8, sy - SKIRT_Y, 0.46,
                      GRANITE_MID if i % 2 else GRANITE_LIGHT, 0.99)

    # Circular dark-granite reflection rim & stepped pedestal under 'Spring' (lx = -6.2, lz = 0.0)
    stone.frustum(SPRING_X, DECK_Y, SPRING_Z, 4.75, 4.65, 0.34, GRANITE_DARK, GRANITE_MID, segs=18)
    blue_water.frustum(SPRING_X, DECK_Y + 0.32, SPRING_Z, 4.20, 4.20, 0.06, WATER_BASIN, WATER_BASIN, segs=18)
    stone.frustum(SPRING_X, DECK_Y + 0.34, SPRING_Z, 3.25, 3.05, 0.42, GRANITE_MID, GRANITE_LIGHT, segs=16)
    # Warm circular uplight collar illuminating Spring from below at night
    em_warm.frustum(SPRING_X, DECK_Y + 0.72, SPRING_Z, 3.12, 3.15, 0.14, DAY_WARM_TRIM, DAY_WARM_TRIM, segs=16, cap_top=False)

    # 4 low architectural granite seating benches flanking Spring plaza
    for bx, bz in ((-11.2, -5.2), (-11.2, 5.2), (-1.4, -5.8), (-1.4, 5.8)):
        stone.box(bx, DECK_Y, bz, 2.8, 0.52, 0.82, GRANITE_DARK, 0.98)
        stone.box(bx, DECK_Y + 0.52, bz, 2.95, 0.12, 0.92, GRANITE_LIGHT, 1.05)

    # PAL-SEOK-DAM (팔석담) 2-TIER WATERFALL CASCADE & CANDLELIGHT FOUNTAIN (lx = +1.0..+12.8 m)
    # Upper terrace weir headwall (lx = +1.0..+4.2, y = DECK_Y .. DECK_Y + 1.10)
    stone.box(2.6, DECK_Y, 0.0, 3.2, 1.05, 10.8, GRANITE_MID, 1.00, cap_top=True)
    # Upper Candlelight Fountain shallow water basin (lx = +1.3..+4.0, y = DECK_Y + 1.06)
    blue_water.box(2.7, DECK_Y + 1.05, 0.0, 2.7, 0.08, 8.8, WATER_BASIN, 1.04)

    # 3 Vertical Candlelight Fountain (촛불분수) Illuminated Water Columns
    for fz in (-2.6, 0.0, 2.6):
        stone.frustum(2.5, DECK_Y + 1.05, fz, 0.36, 0.32, 0.28, GRANITE_DARK, GRANITE_DARK, segs=8)
        em_warm.frustum(2.5, DECK_Y + 1.32, fz, 0.20, 0.08, 2.35 if fz == 0 else 1.85,
                        DAY_WARM_TRIM, DAY_WARM_TRIM, segs=8, cap_top=True)

    # Flanking 8-Province Carved Granite Wall Piers (4 on North side, 4 on South side = Pal-seok-dam!)
    for side in (-1.0, 1.0):
        z_wall = side * 5.85
        # Continuous stepped dark-granite cascade retaining balustrade
        stone.box(7.0, DECK_Y, z_wall, 11.4, 0.95, 1.15, GRANITE_DARK, 0.96, cap_top=True)
        for i in range(4):
            px = 2.6 + i * 2.8
            ph = 1.45 - i * 0.14
            stone.box(px, DECK_Y + 0.95, z_wall, 1.65, ph, 0.72, PROVINCE_STONE, 1.02)
            stone.box(px, DECK_Y + 0.95 + ph, z_wall, 1.80, 0.14, 0.86, GRANITE_LIGHT, 1.06)

    # Mid waterfall cascade ledge (lx = +4.2..+7.0, y = DECK_Y + 0.45)
    stone.box(5.6, DECK_Y, 0.0, 2.8, 0.48, 10.6, GRANITE_DARK, 0.96, cap_top=True)
    blue_water.box(5.6, DECK_Y + 0.48, 0.0, 2.7, 0.07, 9.2, WATER_BASIN, 1.06)

    # Lower receiving cascade pool (lx = +7.0..+12.4, y = DECK_Y + 0.04)
    stone.box(12.6, DECK_Y, 0.0, 0.75, 0.38, 11.6, GRANITE_MID, 1.02)
    blue_water.box(9.6, DECK_Y + 0.02, 0.0, 5.4, 0.14, 9.8, WATER_BASIN, 1.02)

    # Cascading Waterfall Curtain Sheets (Upper weir at x=+4.22 & Lower weir at x=+7.02!)
    # Upper waterfall curtain (y = DECK_Y + 0.50 .. DECK_Y + 1.12)
    blue_water.quad((4.22, DECK_Y + 1.12, -4.4), (4.22, DECK_Y + 1.12, 4.4),
                    (4.48, DECK_Y + 0.52, 4.4), (4.48, DECK_Y + 0.52, -4.4), WATER_FALL, 1.06)
    blue_water.box(4.42, DECK_Y + 0.52, 0.0, 0.36, 0.08, 8.8, WATER_FOAM, 1.08)
    # Lower waterfall curtain (y = DECK_Y + 0.14 .. DECK_Y + 0.54)
    blue_water.quad((7.02, DECK_Y + 0.54, -4.6), (7.02, DECK_Y + 0.54, 4.6),
                    (7.28, DECK_Y + 0.14, 4.6), (7.28, DECK_Y + 0.14, -4.6), WATER_FALL, 1.06)
    blue_water.box(7.24, DECK_Y + 0.14, 0.0, 0.40, 0.08, 9.2, WATER_FOAM, 1.08)

    # Signature Cheonggyecheon Night Cyan-Blue Backlit Waterfall Strips
    em_water.quad((4.26, DECK_Y + 1.08, -4.3), (4.26, DECK_Y + 1.08, 4.3),
                  (4.52, DECK_Y + 0.54, 4.3), (4.52, DECK_Y + 0.54, -4.3), DAY_WATER_LED, 1.05)
    em_water.quad((7.06, DECK_Y + 0.52, -4.5), (7.06, DECK_Y + 0.52, 4.5),
                  (7.32, DECK_Y + 0.16, 4.5), (7.32, DECK_Y + 0.16, -4.5), DAY_WATER_LED, 1.05)
    # Pool edge subtle cyan reflection strips along north/south basin ledges
    for sz in (-4.82, 4.82):
        em_water.box(9.6, DECK_Y + 0.14, sz, 5.2, 0.10, 0.16, DAY_WATER_LED, 1.02)


def build_spring_sculpture(red_steel, blue_water, em_warm):
    """
    Claes Oldenburg & Coosje van Bruggen's iconic 20 m 'Spring' (스프링 / 소라탑):
    Volumetric twisting ribbed crimson-red & cobalt-blue double-helix conch-shell spire.
    """
    y0 = DECK_Y + 0.74
    total_h = 20.00  # Reaches y = 21.79 m (~20 m tall sculpture above pedestal!)
    n_u = 32         # Vertical helical steps (smooth twisting silhouette)
    n_a = 8          # Cross-section arc segments per ribbon (outer red + inner blue)
    turns = 3.15     # 3+ bold helical conch turns from base to soaring tip

    def spine(u):
        # Playful organic S-sway leaning subtly toward Cheonggyecheon (+X) at tip
        sx = SPRING_X + 0.52 * math.sin(u * math.pi * 1.45) + 0.92 * (u ** 2.7)
        sz = SPRING_Z + 0.36 * math.sin(u * math.pi * 2.15) - 0.28 * (u ** 2.2)
        sy = y0 + total_h * u
        return sx, sy, sz

    def env_r(u):
        # Tapered conch shell radius: broad 2.95 m base tapering gracefully to 0.16 m tip
        return 2.90 * ((1.0 - u) ** 0.72) + 0.16

    def build_helical_ribbon(bucket, a_start, a_span, r_outer_k, r_inner_k, rib_amp,
                             hex_hi, hex_mid, hex_sh, include_night_bead=False):
        """Sweeps a volumetric thick fluted helical shell band from u=0..1."""
        rings_out = []
        rings_in = []
        bead_pts = []
        for iu in range(n_u + 1):
            u = iu / n_u
            cx, cy, cz = spine(u)
            R = env_r(u)
            twist = 2.0 * math.pi * turns * u
            # Vertical spiral rib wave for sculptural conch-shell fluting
            row_o, row_i = [], []
            for ia in range(n_a + 1):
                f = ia / n_a
                ang = twist + a_start + a_span * f
                # Raised sculptural ribs along the conch shell
                flute = 1.0 + rib_amp * math.sin(f * math.pi * 4.0) * (1.0 - 0.35 * u)
                # Edge taper so ribbon edges are crisp beveled flanges
                edge_k = 1.0 - 0.10 * ((2.0 * f - 1.0) ** 4)
                ro = R * r_outer_k * flute * edge_k
                ri = max(0.06, R * r_inner_k * edge_k)
                ca, sa = math.cos(ang), math.sin(ang)
                # Vertical pitch offset along cross-section to emphasize diagonal spiral wrap
                dy = (f - 0.5) * 0.55 * (1.0 - 0.65 * u)
                c_hex = hex_hi if (ia % 2 == 1) else hex_mid
                shade_o = 0.96 + 0.12 * math.sin(f * math.pi)
                co = hex_rgb(c_hex, shade_o)
                ci = hex_rgb(hex_sh, 0.88)
                vo = bucket._v((cx + ca * ro, cy + dy, cz + sa * ro), (co[0], co[1], co[2], 1.0))
                vi = bucket._v((cx + ca * ri, cy + dy, cz + sa * ri), (ci[0], ci[1], ci[2], 1.0))
                row_o.append(vo)
                row_i.append(vi)
                if include_night_bead and ia == n_a // 2:
                    bead_pts.append((cx + ca * (ro + 0.08), cy + dy, cz + sa * (ro + 0.08), ca, sa, R))
            rings_out.append(row_o)
            rings_in.append(row_i)

        # Stitch outer surface, inner surface, and thick leading/trailing spiral flange edges!
        for iu in range(n_u):
            ro0, ro1 = rings_out[iu], rings_out[iu + 1]
            ri0, ri1 = rings_in[iu], rings_in[iu + 1]
            for ia in range(n_a):
                try:
                    bucket.bm.faces.new((ro0[ia + 1], ro0[ia], ro1[ia], ro1[ia + 1])).smooth = True
                except ValueError:
                    pass
                try:
                    bucket.bm.faces.new((ri0[ia], ri0[ia + 1], ri1[ia + 1], ri1[ia])).smooth = True
                except ValueError:
                    pass
            # Leading flange wall (ia = 0) & trailing flange wall (ia = n_a)
            try:
                bucket.bm.faces.new((ro0[0], ri0[0], ri1[0], ro1[0])).smooth = False
            except ValueError:
                pass
            try:
                bucket.bm.faces.new((ri0[n_a], ro0[n_a], ro1[n_a], ri1[n_a])).smooth = False
            except ValueError:
                pass

        # Cap base (iu = 0) and soaring curled tip (iu = n_u)
        for ia in range(n_a):
            try:
                bucket.bm.faces.new((rings_out[0][ia], rings_out[0][ia + 1],
                                     rings_in[0][ia + 1], rings_in[0][ia])).smooth = False
            except ValueError:
                pass
            try:
                bucket.bm.faces.new((rings_out[n_u][ia + 1], rings_out[n_u][ia],
                                     rings_in[n_u][ia], rings_in[n_u][ia + 1])).smooth = False
            except ValueError:
                pass

        # Continuous luminous helical contour accent strip along the outer spiral spine
        if include_night_bead and len(bead_pts) > 1:
            for iu in range(len(bead_pts) - 1):
                x0, y_a, z0, ca0, sa0, R0 = bead_pts[iu]
                x1, y_b, z1, ca1, sa1, R1 = bead_pts[iu + 1]
                w0 = 0.08 + 0.08 * (1.0 - iu / n_u)
                w1 = 0.08 + 0.08 * (1.0 - (iu + 1) / n_u)
                em_warm.quad(
                    (x0, y_a - w0, z0), (x1, y_b - w1, z1),
                    (x1, y_b + w1, z1), (x0, y_a + w0, z0),
                    DAY_WARM_TRIM, 1.06, smooth=True,
                )

    # 1. PRIMARY CRIMSON-RED FLUTED CONCH SHELL (wraps ~205 deg around helix)
    build_helical_ribbon(
        red_steel, a_start=0.0, a_span=math.radians(208.0),
        r_outer_k=1.04, r_inner_k=0.72, rib_amp=0.13,
        hex_hi=SPRING_RED_HI, hex_mid=SPRING_RED, hex_sh=SPRING_RED_SH,
        include_night_bead=True,
    )

    # 2. INTERTWINING COBALT-BLUE COUNTER-SPIRAL RIBBON (wraps ~148 deg opposite + peeking inside!)
    build_helical_ribbon(
        blue_water, a_start=math.radians(212.0), a_span=math.radians(142.0),
        r_outer_k=0.92, r_inner_k=0.56, rib_amp=0.09,
        hex_hi=SPRING_BLUE_HI, hex_mid=SPRING_BLUE, hex_sh=SPRING_BLUE_SH,
        include_night_bead=False,
    )

    # 3. Sculpted curled finial tip cap uniting red & blue spirals at the apex (y = 21.4 m)
    tx, ty, tz = spine(1.0)
    red_steel.frustum(tx, ty - 0.15, tz, 0.24, 0.04, 0.85, SPRING_RED, SPRING_RED_HI, segs=8)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone      = BucketBuilder("Granite_Plaza_Plinth", roughness=0.78, metallic=0.05)
    red_steel  = BucketBuilder("Spring_Red_Steel",     roughness=0.30, metallic=0.34)
    blue_water = BucketBuilder("Spring_Blue_Water",    roughness=0.22, metallic=0.30)
    em_warm    = BucketBuilder("Night_Glow_Warm",      roughness=0.22, metallic=0.10,
                               emissive_rgb=(1.00, 0.84, 0.52), emissive_strength=1.95)
    em_water   = BucketBuilder("Night_Glow_Waterfall", roughness=0.18, metallic=0.12,
                               emissive_rgb=(0.28, 0.78, 1.00), emissive_strength=2.05)

    if not SPRING_ONLY:
        build_plaza_and_waterfall(stone, blue_water, em_warm, em_water)
    build_spring_sculpture(red_steel, blue_water, em_warm)

    objs = [b.to_object() for b in ((red_steel, blue_water, em_warm) if SPRING_ONLY else (stone, red_steel, blue_water, em_warm, em_water))]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[cheonggye-spring] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[cheonggye-spring] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
    os._exit(0)  # bpy 4.2 pip 모듈 종료 정리 segfault 회피
