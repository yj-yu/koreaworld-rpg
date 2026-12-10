"""
scripts/blender/gen_a72_express_bus_terminal.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A72 Seocho-gu Express Bus Terminal & Shinsegae Department Store Gangnam
(고속터미널, 신세계백화점 강남점, 센트럴시티, JW 메리어트 서울, 1976 / 2000 / 2016)
(37.504715, 127.005029, ry = +0.3618 rad, demY = 16.80 m, h = 144.5 m,
 replacing c_4_13 #49 [Central City / Shinsegae Gangnam / JW Marriott, 144.5 m],
 c_4_13 #53 [Gyeongbu Express Bus Terminal, 50.6 m], and hlod #10647 / #10649;
 preserves Central Avenue r#93, footway r#56, kiosk #43, south annex #55, Sinbanpo-ro r#79/#80 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/express-bus-terminal.glb`, +0 B JS), paired with
`farShapes["express-bus-terminal"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within the surveyed twin block footprints of c_4_13 #49 & #53):
  - West Complex: Central City, Shinsegae Department Store Gangnam & JW Marriott Seoul
    (lx = -82.4..-23.2, lz = -98.0..+103.5, strictly clearing Central Ave r#93, kiosk #43, & south annex #55):
    * Deep -3.5 m dark-granite urban retaining skirt absorbing Banpo grade (-1.2..+3.2 m) seamlessly.
    * 11-Story Luxury French-Limestone & Dark-Bronze Curtainwall Retail Podium (y = 2.8..44.0 m):
      classical-modernist limestone pilasters, sculpted cornice friezes, recessed bronze-tinted
      luxury display bays, grand recessed East luxury entry canopy projecting toward Central Avenue
      (lx = -23.2..-20.2, lz = -16..+16) with warm champagne soffit glow, and Famille Station
      glazed domed skylight atrium crown on the south terrace (y = 44.0..52.5 m).
    * 34-Story JW Marriott Seoul Upper Setback Hotel Tower (lx = -73.0..-33.0, lz = -74.0..-12.0,
      y = 44.0..144.5 m): warm champagne-limestone corner piers, dark-bronze reflective glazing,
      rhythmic horizontal spandrels, stepped upper penthouse setbacks, and warm-gold crown halo.
  - East Complex: Gyeongbu Express Bus Terminal
    (lx = +38.8..+87.2, lz = -98.5..+80.5, strictly clearing Central Ave r#93 & east road r#91):
    * Modernist colonnade & express bus boarding concourse base (y = 2.4..14.0 m) with rhythmic
      vertical piers, projecting NW/SW transit arrival canopies, and illuminated transit fascia.
    * 10-Story Modernist Horizontal Ribbon-Window Terminal Block (y = 14.0..50.6 m): stacked
      travertine-concrete horizontal spandrel bands alternating with continuous dark-bronze ribbon
      windows, rooftop mechanical penthouse, and crisp transit sky-cyan + warm civic crown lighting.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. EBT_Warm_Limestone      (roughness 0.56, metallic 0.08, non-emissive)
  2. EBT_Dark_Bronze_Glass   (roughness 0.14, metallic 0.70, non-emissive)
  3. EBT_Granite_Skirt_Metal (roughness 0.66, metallic 0.24, non-emissive)
  4. EBT_Modernist_Concrete  (roughness 0.68, metallic 0.06, non-emissive)
  5. EBT_Luxury_Warm_Glow    (roughness 0.20, metallic 0.08, warm champagne hotel, canopy & facade uplighting)
  6. EBT_Transit_Accent_Glow (roughness 0.18, metallic 0.12, crisp express-terminal transit sky-cyan accent)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a72_express_bus_terminal.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "express-bus-terminal.glb")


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


# Authentic Central City / Shinsegae Gangnam + JW Marriott + Express Bus Terminal palette
LIME_CREAM      = 0xe3dacb
LIME_WARM       = 0xd4c8b4
LIME_CORNICE    = 0xeee6d8
LIME_TOWER      = 0xddd3c2

GLASS_BRONZE    = 0x262e38
GLASS_HOTEL     = 0x1e2c3e
GLASS_ATRIUM    = 0x3b5870

SKIRT_DARK      = 0x3a3d42
BRONZE_METAL    = 0x4b4036
CANOPY_STEEL    = 0x52575e

CONC_TERM       = 0xd5d2cb
CONC_BAND       = 0xe4e1da
CONC_PIER       = 0xc7c3ba

DAY_WARM_GLOW   = 0x344250
DAY_HOTEL_GLOW  = 0x2a394a
DAY_TRANSIT     = 0x2f6c88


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

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, smooth=True):
        c0 = hex_rgb(hex_c, shade * 0.94)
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


def build_express_bus_terminal(lime, glass, skirt, conc, warm_glow, transit_glow):
    # =========================================================================
    # PART A: CENTRAL CITY, SHINSEGAE DEPARTMENT STORE GANGNAM & JW MARRIOTT SEOUL
    # Exact surveyed footprint of c_4_13 #49: lx = -82.4..-23.2, lz = -98.0..+103.5
    # (Strictly clears Central Ave r#93, footway r#56, kiosk #43 & south annex #55!)
    # =========================================================================
    w_cx, w_cz = -52.8, 2.75
    w_w, w_d = 58.6, 200.6

    # Deep -3.5 m dark-granite urban plinth & sidewalk skirt absorbing Banpo grade (-1.2..+3.2 m)
    skirt.box(w_cx, -3.5, w_cz, w_w + 1.0, 6.5, w_d + 1.0, SKIRT_DARK, 0.98, cap_top=True)

    # 1. Luxury Limestone & Dark-Bronze Curtainwall Retail Podium (Shinsegae Gangnam 11F, y = 3.0..44.0 m)
    # Recessed dark-bronze curtain-wall backing core
    glass.box(w_cx, 3.0, w_cz, w_w - 0.8, 40.6, w_d - 0.8, GLASS_BRONZE, 1.00, cap_top=True)

    # Warm limestone horizontal cornice & spandrel friezes wrapping the 11F luxury retail block
    for py, ph, pad, col in (
        (3.0, 1.6, 0.8, LIME_WARM),
        (11.4, 2.0, 0.6, LIME_CREAM),
        (20.6, 2.2, 0.6, LIME_CREAM),
        (30.0, 2.2, 0.7, LIME_WARM),
        (39.6, 4.4, 1.1, LIME_CORNICE),
    ):
        lime.box(w_cx, py, w_cz, w_w + pad, ph, w_d + pad, col, 1.02, cap_top=True)

    # Monumental rhythmic limestone facade piers along East (Central Ave) & West facades
    for i in range(13):
        pz = -94.0 + i * (188.0 / 12.0)
        # Keep grand central entry bay on East facade open for recessed luxury storefront glazing
        if abs(pz - 2.0) > 14.0:
            lime.box(-23.4, 4.6, pz, 1.4, 35.2, 2.2, LIME_CREAM, 1.04, cap_top=False)
        lime.box(-82.2, 4.6, pz, 1.4, 35.2, 2.2, LIME_WARM, 1.00, cap_top=False)
    # North (Sinbanpo-ro) & South limestone facade piers
    for px in (-76.0, -64.0, -52.8, -41.5, -30.0):
        lime.box(px, 4.6, -97.6, 2.2, 35.2, 1.4, LIME_CREAM, 1.04, cap_top=False)
        lime.box(px, 4.6, 103.1, 2.2, 35.2, 1.4, LIME_WARM, 1.00, cap_top=False)

    # Recessed dark-bronze luxury storefront mullions & golden window glow bays on East & North facades
    warm_glow.box(-23.58, 5.2, 2.0, 0.28, 12.5, 25.0, DAY_WARM_GLOW, 1.08)   # Grand central entry atrium glow
    for gz in (-68.0, -38.0, 42.0, 74.0):
        warm_glow.box(-23.62, 5.4, gz, 0.24, 5.4, 21.0, DAY_WARM_GLOW, 1.04)  # Ground luxury boutique showcases
        warm_glow.box(-23.62, 23.2, gz, 0.24, 6.2, 21.0, DAY_HOTEL_GLOW, 1.02)  # Mid-level retail gallery glow
    # North Sinbanpo-ro flagship showcase glow & warm architectural cornice uplight strips
    warm_glow.box(w_cx, 5.4, -97.82, 46.0, 5.6, 0.26, DAY_WARM_GLOW, 1.05)
    warm_glow.box(w_cx, 23.2, -97.82, 44.0, 6.0, 0.26, DAY_HOTEL_GLOW, 1.03)
    warm_glow.box(-22.75, 39.25, w_cz, 0.36, 0.42, 194.0, DAY_WARM_GLOW, 1.07)
    warm_glow.box(-82.85, 39.25, w_cz, 0.36, 0.42, 194.0, DAY_WARM_GLOW, 1.03)
    warm_glow.box(w_cx, 39.25, -98.35, 56.0, 0.42, 0.36, DAY_WARM_GLOW, 1.07)
    warm_glow.box(w_cx, 39.25, 103.85, 56.0, 0.42, 0.36, DAY_WARM_GLOW, 1.03)

    # Signature Shinsegae Gangnam Recessed Grand Entry Canopy facing Central Avenue (+X = -23.4..-19.8)
    # Strictly clears kiosk #43 (lx = -17.6) and r#56 (lx = -18.2)!
    skirt.box(-21.5, 10.6, 2.0, 4.0, 1.15, 29.0, BRONZE_METAL, 1.06, cap_top=True, cap_bot=True)
    lime.box(-21.5, 11.75, 2.0, 4.3, 0.75, 29.6, LIME_CORNICE, 1.06, cap_top=True)
    warm_glow.box(-21.4, 10.38, 2.0, 3.2, 0.26, 27.0, DAY_WARM_GLOW, 1.10, cap_top=False, cap_bot=True)
    for cz in (-11.0, -3.6, 3.6, 11.0):
        skirt.box(-20.2, 3.0, cz, 0.65, 7.6, 0.65, BRONZE_METAL, 1.02, cap_top=False)

    # Famille Station / Shinsegae Rooftop Garden & Glazed Skylight Dome Pavilion (South terrace, lz = +58..+92)
    lime.box(w_cx, 44.0, 68.0, 44.0, 2.4, 52.0, LIME_WARM, 1.02, cap_top=True)
    glass.frustum(w_cx, 72.0, 14.5, 11.8, 46.4, 51.8, 16, GLASS_ATRIUM, 1.05, cap_top=True)
    warm_glow.frustum(w_cx, 72.0, 14.68, 12.0, 47.0, 50.8, 16, DAY_WARM_GLOW, 1.06, cap_top=False)
    skirt.frustum(w_cx, 72.0, 12.2, 8.2, 51.8, 53.0, 16, BRONZE_METAL, 1.04, cap_top=True)

    # 2. JW Marriott Seoul Upper Setback Luxury Hotel Tower (lx = -73.0..-32.6, lz = -78.0..-12.0, y = 44.0..144.5 m)
    t_cx, t_cz = -52.8, -45.0
    t_w, t_d = 40.4, 66.0

    # Lower hotel tower shaft (y = 44.0..118.0 m)
    glass.box(t_cx, 44.0, t_cz, t_w - 1.2, 74.0, t_d - 1.2, GLASS_HOTEL, 1.02, cap_top=True)
    # 4 corner chamfered champagne-limestone structural piers + center vertical mullions
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lime.box(t_cx + sx * (t_w * 0.5 - 2.6), 44.0, t_cz + sz * (t_d * 0.5 - 2.6),
                     5.4, 74.0, 5.4, LIME_TOWER, 1.04, cap_top=True)
    for pz in (-60.0, -45.0, -30.0):
        lime.box(t_cx - t_w * 0.5 + 0.4, 44.0, pz, 1.4, 74.0, 2.2, LIME_CREAM, 1.02, cap_top=False)
        lime.box(t_cx + t_w * 0.5 - 0.4, 44.0, pz, 1.4, 74.0, 2.2, LIME_CREAM, 1.04, cap_top=False)
    # Rhythmic limestone horizontal spandrel rings & warm glowing hotel suite window ribbons
    for bi in range(8):
        yb = 45.0 + bi * 9.0
        lime.box(t_cx, yb, t_cz, t_w + 0.2, 2.8, t_d + 0.2, LIME_TOWER, 1.00 + 0.02 * (bi % 2), cap_top=False)
        if bi in (0, 1, 3, 4, 6, 7):
            warm_glow.box(t_cx, yb + 3.4, t_cz, t_w - 0.72, 4.8, t_d - 0.72, DAY_HOTEL_GLOW, 1.02, cap_top=False)

    # Setback Tier 1: Executive Lounge & Penthouse Suites (y = 118.0..135.0 m)
    lime.box(t_cx, 117.4, t_cz, t_w + 1.2, 1.8, t_d + 1.2, LIME_CORNICE, 1.06, cap_top=True)
    t2_w, t2_d = 33.6, 54.0
    glass.box(t_cx, 119.2, t_cz, t2_w - 0.8, 15.8, t2_d - 0.8, GLASS_HOTEL, 1.05, cap_top=True)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lime.box(t_cx + sx * (t2_w * 0.5 - 2.0), 119.2, t_cz + sz * (t2_d * 0.5 - 2.0),
                     4.2, 15.8, 4.2, LIME_CORNICE, 1.05, cap_top=True)
    lime.box(t_cx, 126.4, t_cz, t2_w + 0.2, 2.2, t2_d + 0.2, LIME_CREAM, 1.05, cap_top=False)
    warm_glow.box(t_cx, 120.8, t_cz, t2_w - 0.42, 4.8, t2_d - 0.42, DAY_WARM_GLOW, 1.05, cap_top=False)
    warm_glow.box(t_cx, 129.4, t_cz, t2_w - 0.42, 4.8, t2_d - 0.42, DAY_WARM_GLOW, 1.07, cap_top=False)

    # Setback Tier 2: Sculpted Illuminated Hotel Crown Cornice & Penthouse Lantern (y = 135.0..144.5 m)
    lime.box(t_cx, 134.8, t_cz, t2_w + 1.8, 2.2, t2_d + 1.8, LIME_CORNICE, 1.08, cap_top=True)
    warm_glow.box(t_cx, 137.0, t_cz, 27.6, 3.2, 44.2, DAY_WARM_GLOW, 1.10, cap_top=False)
    skirt.box(t_cx, 137.0, t_cz, 27.0, 5.2, 43.6, BRONZE_METAL, 1.04, cap_top=True)
    lime.box(t_cx, 141.8, t_cz, 29.0, 2.7, 46.0, LIME_CORNICE, 1.08, cap_top=True)

    # =========================================================================
    # PART B: GYEONGBU EXPRESS BUS TERMINAL (경부선 고속터미널)
    # Exact surveyed footprint of c_4_13 #53: lx = +38.8..+87.2, lz = -98.5..+80.5
    # (Strictly clears Central Ave r#93 on West & east road r#91 on East!)
    # =========================================================================
    e_cx, e_cz = 63.0, -15.5
    e_w, e_d = 48.0, 158.0  # Main block lz = -94.5..+63.5 (+ sculpted N/S terminal bays to -98.5/+80.5)

    # Deep -3.5 m dark-granite urban plinth & skirt absorbing Banpo grade cleanly
    skirt.box(e_cx, -3.5, e_cz, e_w + 0.8, 6.0, e_d + 0.8, SKIRT_DARK, 0.98, cap_top=True)
    skirt.box(63.2, -3.5, 71.4, 18.2, 6.0, 16.4, SKIRT_DARK, 0.98, cap_top=True)
    skirt.box(63.0, -3.5, -96.0, 24.0, 6.0, 5.2, SKIRT_DARK, 0.98, cap_top=True)

    # 1. Modernist Express Bus Terminal Colonnade & Boarding Concourse Base (y = 2.5..14.2 m)
    glass.box(e_cx, 2.5, e_cz, e_w - 3.6, 11.4, e_d - 3.6, GLASS_BRONZE, 1.00, cap_top=True)
    # Warm terminal ticket-hall & bus-boarding concourse glow behind the colonnade
    warm_glow.box(40.92, 3.4, e_cz, 0.28, 7.6, 146.0, DAY_WARM_GLOW, 1.05)
    warm_glow.box(85.08, 3.4, e_cz, 0.28, 7.6, 146.0, DAY_WARM_GLOW, 1.02)
    warm_glow.box(e_cx, 3.4, -92.62, 38.0, 7.6, 0.28, DAY_WARM_GLOW, 1.05)

    # Rhythmic modernist concrete colonnade piers along West (Central Ave) & East (bus bays) elevations
    for i in range(12):
        pz = -90.0 + i * (150.0 / 11.0)
        conc.box(39.6, 2.5, pz, 1.5, 11.7, 1.8, CONC_PIER, 1.03, cap_top=False)
        conc.box(86.4, 2.5, pz, 1.5, 11.7, 1.8, CONC_PIER, 1.00, cap_top=False)
    for px in (46.0, 54.5, 63.0, 71.5, 80.0):
        conc.box(px, 2.5, -93.8, 1.8, 11.7, 1.5, CONC_PIER, 1.03, cap_top=False)
        conc.box(px, 2.5, 62.8, 1.8, 11.7, 1.5, CONC_PIER, 1.00, cap_top=False)

    # Projecting Express Bus Terminal West Main Arrival Canopy facing Central Avenue (+X = +34.6..+39.4)
    skirt.box(37.0, 9.4, -14.0, 5.0, 1.0, 42.0, CANOPY_STEEL, 1.04, cap_top=True, cap_bot=True)
    transit_glow.box(34.42, 9.65, -14.0, 0.24, 0.50, 41.2, DAY_TRANSIT, 1.08)
    warm_glow.box(37.1, 9.18, -14.0, 4.0, 0.24, 39.6, DAY_WARM_GLOW, 1.06, cap_top=False, cap_bot=True)
    for cz in (-31.0, -19.5, -8.5, 3.0):
        skirt.box(35.6, 2.5, cz, 0.55, 6.9, 0.55, CANOPY_STEEL, 1.00, cap_top=False)

    # South curved/stepped terminal arrival pavilion wing matching #53 south extension (lx = 54.6..71.8, lz = +63.5..+79.4)
    conc.box(63.2, 2.5, 71.4, 17.2, 16.5, 15.8, CONC_TERM, 1.01, cap_top=True)
    glass.box(63.2, 4.0, 71.4, 17.5, 5.2, 13.6, GLASS_BRONZE, 1.02, cap_top=False)
    conc.box(63.2, 18.6, 71.4, 18.6, 1.4, 17.2, CONC_BAND, 1.04, cap_top=True)

    # 2. Modernist Horizontal Ribbon-Window Terminal & Flower Market Tower Massing (y = 14.2..50.6 m)
    # Recessed dark-bronze glass core behind the stacked horizontal travertine spandrels
    glass.box(e_cx, 14.2, e_cz, e_w - 1.0, 32.8, e_d - 1.0, GLASS_BRONZE, 1.02, cap_top=True)

    # Iconic continuous horizontal modernist spandrel bands + alternating illuminated ribbon windows (6 tiers)
    for bi in range(6):
        yb = 14.2 + bi * 5.4
        conc.box(e_cx, yb, e_cz, e_w + 0.4, 2.35, e_d + 0.4, CONC_BAND if bi % 2 == 0 else CONC_TERM, 1.02, cap_top=False)
        if bi in (0, 2, 3, 5):
            warm_glow.box(e_cx, yb + 2.65, e_cz, e_w - 0.62, 2.45, e_d - 0.62, DAY_HOTEL_GLOW, 1.02, cap_top=False)

    # Crisp vertical end-bay & mid-bay modernist concrete shear-wall fins breaking up the 158 m elevation
    for pz in (-92.0, -52.0, -14.0, 24.0, 61.0):
        conc.box(39.1, 14.2, pz, 1.4, 33.4, 3.2, CONC_BAND, 1.04, cap_top=False)
        conc.box(86.9, 14.2, pz, 1.4, 33.4, 3.2, CONC_TERM, 1.00, cap_top=False)

    # Crown cornice fascia, transit sky-cyan beacon stripe & rooftop mechanical penthouse (y = 46.6..50.6 m)
    conc.box(e_cx, 46.4, e_cz, e_w + 1.4, 2.0, e_d + 1.4, CONC_BAND, 1.06, cap_top=True)
    transit_glow.box(e_cx, 46.95, e_cz, e_w + 1.66, 0.72, e_d + 1.66, DAY_TRANSIT, 1.08, cap_top=False)
    skirt.box(e_cx, 48.4, -46.0, 26.0, 2.2, 46.0, CANOPY_STEEL, 1.02, cap_top=True)
    skirt.box(e_cx, 48.4, 18.0, 26.0, 2.2, 42.0, CANOPY_STEEL, 1.02, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    lime         = BucketBuilder("EBT_Warm_Limestone",      roughness=0.56, metallic=0.08)
    glass        = BucketBuilder("EBT_Dark_Bronze_Glass",   roughness=0.14, metallic=0.70)
    skirt        = BucketBuilder("EBT_Granite_Skirt_Metal", roughness=0.66, metallic=0.24)
    conc         = BucketBuilder("EBT_Modernist_Concrete",  roughness=0.68, metallic=0.06)
    warm_glow    = BucketBuilder("EBT_Luxury_Warm_Glow",    roughness=0.20, metallic=0.08,
                                 emissive_rgb=(1.00, 0.82, 0.48), emissive_strength=1.85)
    transit_glow = BucketBuilder("EBT_Transit_Accent_Glow", roughness=0.18, metallic=0.12,
                                 emissive_rgb=(0.36, 0.82, 1.00), emissive_strength=1.85)

    build_express_bus_terminal(lime, glass, skirt, conc, warm_glow, transit_glow)

    objs = [b.to_object() for b in (lime, glass, skirt, conc, warm_glow, transit_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[express-bus-terminal] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[express-bus-terminal] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
