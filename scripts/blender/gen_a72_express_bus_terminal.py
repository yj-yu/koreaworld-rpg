"""
scripts/blender/gen_a72_express_bus_terminal.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A72 Seocho-gu Express Bus Terminal & Shinsegae Department Store Gangnam
(고속터미널, 신세계백화점 강남점, 센트럴시티, JW 메리어트 서울, 1976 / 2000 / 2016)
(37.504715, 127.005029, ry = +0.3618 rad, demY = 16.80 m, h = 144.5 m,
 replacing c_4_13 #49 [Central City / Shinsegae Gangnam / JW Marriott, 144.5 m],
 c_4_13 #53 [Gyeongbu Express Bus Terminal, 50.6 m], and hlod #10647 / #10649;
 preserves Central Avenue r#93, footway r#56, kiosk #43, south annex #55, Sinbanpo-ro r#79/#80 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/express-bus-terminal.glb`, +0 B JS), paired with
`farShapes["express-bus-terminal"]` in `public/data/landmarks-meta.json`.

The long terminal elevation faces the boarding area (+X). Its stepped slab
edges, slanted ribs, roof boards and the triangular north (-Z) sign tower
follow the references in terminal_letters.py. Heights, bays, lighting,
roof equipment and unobserved elevations are approximations. Both blocks
share six vertex-coloured materials. No additional runtime code.

Usage from the repository root:
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_a72_express_bus_terminal.py
"""
import math
import os
import sys
import tempfile
import subprocess
import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import terminal_letters
import terminal_street
import terminal_west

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

    # Warm architectural cornice uplight strips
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

    # Famille Station / Shinsegae Rooftop Garden & Glazed Skylight Dome Pavilion (North terrace)
    lime.box(w_cx, 44.0, -49.0, 44.0, 2.4, 52.0, LIME_WARM, 1.02, cap_top=True)
    glass.frustum(w_cx, -45.0, 14.5, 11.8, 46.4, 51.8, 16, GLASS_ATRIUM, 1.05, cap_top=True)
    warm_glow.frustum(w_cx, -45.0, 14.68, 12.0, 47.0, 50.8, 16, DAY_WARM_GLOW, 1.06, cap_top=False)
    skirt.frustum(w_cx, -45.0, 12.2, 8.2, 51.8, 53.0, 16, BRONZE_METAL, 1.04, cap_top=True)

    # 2. JW Marriott Seoul Upper Setback Luxury Hotel Tower (lx = -73.0..-32.6, lz = +32.0..+98.0, y = 44.0..144.5 m)
    t_cx, t_cz = -52.8, 65.0
    t_w, t_d = 40.4, 66.0

    # Lower hotel tower shaft (y = 44.0..118.0 m)
    glass.box(t_cx, 44.0, t_cz, t_w - 1.2, 74.0, t_d - 1.2, GLASS_HOTEL, 1.02, cap_top=True)
    # 4 corner chamfered champagne-limestone structural piers + center vertical mullions
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            lime.box(t_cx + sx * (t_w * 0.5 - 2.6), 44.0, t_cz + sz * (t_d * 0.5 - 2.6),
                     5.4, 74.0, 5.4, LIME_TOWER, 1.04, cap_top=True)
    for pz in (50.0, 65.0, 80.0):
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
    skirt.box(e_cx, -3.5, e_cz, 43.8, 6.0, e_d + 0.8, SKIRT_DARK, 0.98, cap_top=True)
    skirt.box(63.2, -3.5, 71.4, 18.2, 6.0, 16.4, SKIRT_DARK, 0.98, cap_top=True)
    skirt.box(63.0, -3.5, -96.0, 24.0, 6.0, 5.2, SKIRT_DARK, 0.98, cap_top=True)

    # 1. Modernist Express Bus Terminal Colonnade & Boarding Concourse Base (y = 2.5..14.2 m)
    glass.box(e_cx, 2.5, e_cz, e_w - 3.6, 11.4, e_d - 3.6, GLASS_BRONZE, 1.00, cap_top=True)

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

    terminal_hall(lime, glass, skirt, conc, warm_glow, transit_glow)
    terminal_west.detail(lime, glass, skirt, conc, warm_glow, transit_glow)
    terminal_letters.detail(lime, glass, skirt, conc, warm_glow, transit_glow)
    terminal_street.honam_concourse(lime, glass, skirt, warm_glow, transit_glow, terminal_letters)
    terminal_street.curtain_walls(lime, glass, skirt, warm_glow)
    terminal_street.terminal_ends(lime, glass, skirt, conc, warm_glow, transit_glow)
    terminal_street.roofs(lime, glass, skirt, conc, warm_glow)
    terminal_street.cull((lime, glass, skirt, conc, warm_glow, transit_glow))


def terminal_hall(lime, glass, metal, stone, warm, blue):
    chalk, ivory, seam = 0xece9dd, 0xd2ccba, 0x626975
    red, russet, dark = 0xaa7061, 0x845249, 0x383d47
    cx, cz = 63, -15.5

    def raked(bucket, x, y, z, width, height, depth, color, dx=0, dz=0, taper=0):
        # Shift top vertices in Blender's XY plane, leaving the foot fixed.
        start = len(bucket.bm.verts)
        bucket.box(x, y, z, width, height, depth, color, cap_bot=True)
        bucket.bm.verts.ensure_lookup_table()
        for i in range(start + 4, start + 8):
            v = bucket.bm.verts[i]
            v.co.x += dx + (x - v.co.x) * taper
            v.co.y -= dz

    # Concourse. Provide a continuous ceiling and full-height glass behind
    # the columns, including the low side of the sloping arrival street.
    metal.box(cx, 13.78, cz, 47.8, .52, 158, dark, cap_bot=True)
    for sign in (-1, 1):
        def side(mat, offset, y, z, w, h, d, color, **kw):
            mat.box(cx + sign * offset, y, z, w, h, d, color, **kw)

        side(glass, 22.32, -3.5, cz, .24, 16.58, 152, 0x385468)
        for y in (.42, 4.05, 7.56, 11.85):
            side(metal, 22.54, y, cz, .24, .19, 151.5, seam)
        for i in range(11):
            z = -90 + (i+.5)*150/11
            for j in range(-2, 3):
                side(metal, 22.51, -.8, z + j*2.65, .21, 14.62, .13, 0x9ba0a2)
                side(glass, 22.47, 4.32, z + j*2.65, .09, 3.1, 2.49,
                     (0x456375, 0x375162, 0x293e51)[(i+j)%3])
            # Double sliding leaves, push rails and the lintel light box.
            side(glass, 22.67, -.7, z, .16, 4.71, 4.76, 0x203a47)
            for dz in (-2.32, 0, 2.32):
                side(metal, 22.78, -.68, z+dz, .11, 4.72, .12, 0xbec5c4)
            for y in (1.25, 1.49):
                side(metal, 22.81, y, z, .1, .082, 4.65, chalk)
            side(metal, 22.82, 4.02, z, .35, 1.1, 5.26, 0x15516b, cap_bot=True)
            side(warm, 22.86, 3.92, z, .29, .11, 4.8, 0xffe1be, cap_bot=True)
            # Seven-segment gate numbers. The module order is a game convention.
            for k, c in enumerate(str(i+1).zfill(2)):
                for n in ('abcdef','bc','abdeg','abcdg','bcfg','acdfg',
                          'acdefg','abc','abcdefg','abcdfg')[int(c)]:
                    u,v = dict(a=(0,1), b=(1,.5), c=(1,-.5), d=(0,-1),
                               e=(-1,-.5), f=(-1,.5), g=(0,0))[n]
                    side(blue, 23.025, 4.57+v*.34-(.04 if not u else .165), z-sign*((k-.5)*.66+u*.22),
                         .06, .08 if not u else .33, .46 if not u else .08, 0xd3f2ff)
        for i in range(12):
            z = -90 + i*150/11
            side(stone, 23.4, -1.45, z, 1.54, 4.08, 1.86, ivory)
            side(metal, 23.4, -3.5, z, 1.62, 4.56, 1.91, seam)
            side(metal, 24.18, 2.6, z, .13, 8.8, .66, 0x746f69)
            side(warm, 24.28, 3.25, z, .09, 2.72, .15, 0xffedc4)
        # Terraced flower market gallery. Narrower floor plates on top.
        for level, (y, width) in enumerate(((14.2,48.65),(21.6,48.1),(29.0,47.1),(35.5,44.8))):
            if sign == 1:
                stone.box(cx, y, cz, width, 1.22, 158-level*3, ivory, cap_bot=True)
                stone.box(cx, y+.78, cz, width+.33, .58, 158.6-level*3, chalk, cap_bot=True)
                metal.box(cx, y-.19, cz, width-.52, .22, 157.8-level*3, seam, cap_bot=True)
            if level == 3:
                continue
            edge = width/2
            side(glass, edge-3.04, y+1.23, cz, .28, 6.18, 150-level*3, 0x344456)
            side(stone, edge-2.8, y+1.28, cz, .28, 1.27, 150-level*3, ivory)
            for j in range(21):
                z = cz+(j-10)*(7.34-.15*level)
                raked(stone, cx+sign*(edge-.63), y+1.32, z, .82, 6.12, .79,
                      chalk, dx=-sign*1.51)
                side(metal, edge-2.78, y+1.6, z+1.6, .11, 5.6, .17, seam)
                if level == 1 and j < 20:
                    side(glass, edge-.27, y+1.33, z+3.56, .09, 1.12, 6.25, 0x638283)
            for rail in (1.52,2.58):
                side(metal, edge-.26, y+rail, cz, .13, .12, 147-level*3, seam)
        # Continuous boarding deck directions.
        side(stone, 23.18, 30.4, cz, .64, 3.2, 145.4, chalk, cap_bot=True)
        for j in range(23):
            side(metal, 23.515, 30.45, cz+(j-11)*6.26, .04, 3.1, .04, 0xaba69b)
        for j in range(19):
            z = cz+(j-9)*7.41
            side(metal, 21.55, 36.75, z, 1.44, .83, 7.38, russet)
            for k in range(4):
                t = j*4+k
                stone.frustum(cx+sign*21.42, z+k*1.72-2.52, .89, .52,
                              37.55, 38.44+(t*13%7)*.2, 6,
                              (0x425a46,0x657553,0x536634,0x43623d)[t%4])

    # Backing for the upper hall and narrow high-level clerestories.
    glass.box(cx, 14.18, cz, 38, 22.1, 143, 0x243849)
    for z in (-84, 53):
        for x in (46, 80):
            metal.box(x, 36.7, z, 1.14, 9.91, 3.33, russet)
    # The two upper sign boards are intentionally blank of advertisements.
    stone.box(cx, 36.73, cz, 38, 10.02, 135, chalk)
    for z in (-72, 41):
        for x in (44,82):
            for j in range(4):
                glass.box(x, 41.6, z+(j-1.5)*3.6, .18, 1.55, 1.28, dark)
        metal.box(cx, 46.75, z, 36, 3.85, 11, seam)
        for x in (45,81):
            metal.box(x, 46.77, z, .32, 3.72, 17, dark, cap_bot=True)
            glass.box(x + (.19 if x>63 else -.19), 47.08, z, .13, 3.04, 16.4, 0x304863)
    for z in range(-52,25,14):
        metal.box(cx, 46.75, z, 16, 1.78, 10, seam)
        for k in range(6):
            metal.box(cx, 48.53, z-4+k*1.6, 14, .2, .94, 0x969b9a)

    # Glazed windbreaks at the two ends of the arrival canopy.
    for z in (-32.4, 4.41):
        for j in range(3):
            glass.box(36.8+1.36*j, -.58, z, 1.29, 3.9, .12, 0x507381)
            metal.box(36.11+1.36*j, -.68, z, .12, 4.1, .18, seam)
        for y in (1.14, 1.34, 3.29):
            metal.box(38.15, y, z, 4.19, .076, .16, ivory)
    # The north triangular tower overlaps the main block. Keep the wide
    # slope inside its surveyed footprint, narrowing to the sign at the nose.
    stone.box(cx, -.85, -96, 23.94, 11, 4.98, russet)
    raked(stone, cx, 7.4, -93, 42.6, 36.3, 4.46, red, taper=.69)
    raked(stone, cx, 7.4, -95.6, 23.88, 37.8, 4.5, 0xa46d60, taper=.53)
    for j in range(18):
        y = 8+j*2
        metal.box(cx, y, -97.865, 23.55-.67*j, .045, .06, russet)
        metal.box(cx, y, -95.26, 42-1.62*j, .045, .12, russet)
    stone.box(cx, 7.9, -98, 7, 32.45, 1.1, chalk, cap_bot=True)
    for y in range(9,41):
        stone.box(cx, y, -98.56, 6.98, .034, .035, 0xaaa79f)
    # Black stairwell glazing with a semicircular fanlight on the skyline.
    glass.box(67.71, 8.1, -98, 2.3, 33.55, .92, 0x2c3034)
    for j in range(22):
        metal.box(67.71, 8.5+j*1.52, -98.48, 2.34, .087, .12, 0x96938d)
    for j in range(23):
        angle = j*math.pi/22
        glass.box(66.56+2.3*math.cos(angle), 40.31, -98, .36,
                  1.09+2.3*math.sin(angle), .92, 0x303c47)
        if j%4==1:
            raked(metal, 66.56, 40.37, -98.53, .089, 1.08+2.3*math.sin(angle),
                  .11, ivory, dx=2.3*math.cos(angle))
    stone.box(63, 42.9, -94, 10.6, 2.6, 3.47, russet)
    metal.box(63, 45.5, -94, 13, 4.68, 1.14, seam)
    stone.box(63, 45.73, -94.62, 12.62, 4.18, .15, ivory)
    for x in (56, 70):
        glass.box(x, -.7, -98.49, 7.84, 7.31, .12, 0x305468)
        for j in range(6):
            metal.box(x+j*1.48-3.7, -.65, -98.61, .109, 7.25, .12, seam)
    metal.box(cx, 6.58, -97.1, 23.9, 1.4, 3.33, dark, cap_bot=True)
    warm.box(cx, 6.54, -98.55, 23.7, .15, .4, 0xffdeb4, cap_bot=True)
    # Recessed strips under the projecting market decks.
    for i in range(3):
        for j in range(5):
            warm.box(48+j*7.5, 14.01+i*7.4, -94.39+i*1.5, 6.86, .14, .41,
                     0xd3c5ab, cap_bot=True)
    # Rain hoods on the boarding side. All posts are behind the curb.
    for j in range(11):
        z = -90+(j+.5)*150/11
        metal.box(86.21, 5.86, z, 2.84, .27, 12.91, 0x71878a, cap_bot=True)
        metal.box(87.55, 5.63, z, .20, .51, 12.97, ivory, cap_bot=True)
        for end in (-1, 1):
            raked(metal, 87.21, 5.93, z+end*4.79, .11, 1.88, .12, seam, dx=-1.92)
        warm.box(86.64, 5.76, z, .24, .13, 8.38, 0xffecd0, cap_bot=True)
    # Deeper ceiling beams and drainage ribs on the arrival canopy.
    for j in range(17):
        metal.box(37.49, 9.02, -34+j*2.5, 6.33, .4, .14, seam, cap_bot=True)
    for j in range(4):
        metal.box(35.6, -.88, (-31,-19.5,-8.5,3)[j], .61, 3.42, .61, seam)
    for z in (-34.6,6.6):
        metal.box(37.5, 9.25, z, 6.3, .65, .18, seam, cap_bot=True)
    # Enclose short elevations behind the terraced slabs.
    for k in range(3):
        for sign in (-1,1):
            z = cz+sign*(76-k*1.5)
            glass.box(cx, 15.49+k*7.4, z, 42-k, 6.13, .69, 0x374655)
            for j in range(-9,10):
                metal.box(cx+j*2.1, 15.57+k*7.4, z+sign*.4, .15, 6, .18, seam)
    for j in range(11):
        glass.box(cx+(j-5)*1.46, 2.14, 79.36, 1.31, 6.26, .18, 0x375660)
        metal.box(cx+(j-5)*1.46, 10.4, 79.36, 1.29, 5.39, .16, 0x6a7479)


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

    with tempfile.TemporaryDirectory() as temp:
        export(os.path.join(temp, "terminal.glb"))


def export(raw):
    bpy.ops.export_scene.gltf(
        filepath=raw,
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
    root = os.path.abspath(os.path.join(OUT_DIR, "../../.."))
    subprocess.run([os.path.join(root, "node_modules/.bin/gltfpack"), "-i", raw,
                    "-o", OUT_GLB, "-vp", "16", "-kn", "-km"], check=True)
    subprocess.run(["node", "scripts/watermark-assets.mjs", "--file", OUT_GLB], cwd=root, check=True)
    size = os.path.getsize(OUT_GLB)
    print(f"[express-bus-terminal] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
