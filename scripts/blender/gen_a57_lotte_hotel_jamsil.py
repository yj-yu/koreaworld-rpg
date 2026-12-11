"""
scripts/blender/gen_a57_lotte_hotel_jamsil.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A57 Songpa-gu Olympic-ro 240 Lotte Department Store Jamsil & Lotte Hotel World
(잠실 롯데백화점 & 롯데호텔월드, 37.511836, 127.099660, ry = +0.312 rad, demY = 16.50 m, h = 129.0 m)
Directly closes the SV-SONGPA street view check height-attribution bug where Dept Store c_21_12 #0
was wrongly extruded to 128.7 m and Lotte Hotel World c_21_12 #2 was wrongly flattened to 34.0 m!
Zero-JS GLB Hero Asset (`public/models/heroes/lotte-hotel-jamsil.glb`, +0 B JS), paired with
`farShapes["lotte-hotel-jamsil"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact footprint of c_21_12 #0 union #2; preserving #1 Lotte World Adventure,
#3 west wing, #4 east entrance canopy, #5 south mall, A15 Lotte World Tower, A46 Magic Castle,
Olympic-ro, Songpa-daero, and Seokchon Lake 100% untouched):
  - Deep -4.00 m dark granite foundation skirt absorbing the 13.4..19.7 m site grade seamlessly.
  - Authentic 12-story (~48 m above Olympic-ro) cream-granite & bronze-glass Lotte Department Store Jamsil
    podium on the NW #0 footprint with its signature sweeping curved NE corner facing Jamsil Station,
    horizontal limestone spandrel ribs, grand double-height Olympic-ro arcade entrance, and vaulted
    rooftop skylight atrium & terrace.
  - Authentic 34 m grand ballroom podium + soaring 30-story 129 m Lotte Hotel World tower rising cleanly
    on the SE #2 footprint (matching OSM way/606461831), with stepped champagne-granite & warm-bronze
    glass bays, upper setbacks at 96 m and 112 m, sculpted crown, rooftop helipad emblem, and warm
    illuminated hotel window bands & crown uplighting at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Cream_Granite_Facade     (roughness 0.72, metallic 0.04, non-emissive)
  2. Champagne_Stone_Tower    (roughness 0.68, metallic 0.06, non-emissive)
  3. Bronze_Curtainwall_Glass (roughness 0.14, metallic 0.70, non-emissive)
  4. Dark_Granite_Plinth_Roof (roughness 0.78, metallic 0.05, non-emissive)
  5. Trim_Bronze_Metal        (roughness 0.30, metallic 0.78, non-emissive)
  6. Night_Glow_Hotel_Arcade  (roughness 0.22, metallic 0.06, warm hotel bands, arcade & crown glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a57_lotte_hotel_jamsil.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "lotte-hotel-jamsil.glb")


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


CREAM_MAIN      = 0xe5dccb
CREAM_WARM      = 0xd7cbb6
CREAM_RIB       = 0xf0e9dc

CHAMP_MAIN      = 0xdacbb4
CHAMP_DARK      = 0xbfa98e
CHAMP_CROWN     = 0xeadec8

GLASS_BRONZE    = 0x2c2926
GLASS_HOTEL     = 0x35312c
GLASS_SKY       = 0x3c5266

GRANITE_SKIRT   = 0x3a3938
GRANITE_PLINTH  = 0x575450
ROOF_DECK       = 0x6c6a66
HELIPAD_DARK    = 0x383c42

TRIM_BRONZE     = 0x6f573d
TRIM_DARK       = 0x3b332b
TRIM_GOLD       = 0xb89660

DAY_GLOW_GLASS  = 0x3a3733
DAY_GLOW_WARM   = 0xe2d4b4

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

        p00 = rot(-hx, -hz)
        p10 = rot(hx, -hz)
        p11 = rot(hx, hz)
        p01 = rot(-hx, hz)
        b00 = self._v((p00[0], y0, p00[1]), r0)
        b10 = self._v((p10[0], y0, p10[1]), r0)
        b11 = self._v((p11[0], y0, p11[1]), r0)
        b01 = self._v((p01[0], y0, p01[1]), r0)
        t00 = self._v((p00[0], y1, p00[1]), r1)
        t10 = self._v((p10[0], y1, p10[1]), r1)
        t11 = self._v((p11[0], y1, p11[1]), r1)
        t01 = self._v((p01[0], y1, p01[1]), r1)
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
        """Extrude CCW-or-CW 2D polygon [(x, z), ...] vertically from y0 to y0 + h with guaranteed outward normals."""
        # Signed area in (x, z): if area < 0, reverse so walking i -> i+1 has outward normal to the right in (x, -z)
        area2 = 0.0
        n = len(pts_xz)
        for i in range(n):
            x0, z0 = pts_xz[i]
            x1, z1 = pts_xz[(i + 1) % n]
            area2 += x0 * z1 - x1 * z0
        # In Blender coords (x, -z), signed area = -area2. We want CCW in Blender XY (+Z up), i.e., -area2 > 0 => area2 < 0.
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

    def poly_band(self, pts_xz, y0, h, outset, hex_c, shade=1.0, cap_top=False, cap_bot=False):
        """Extrude a slightly offset polygon ring (positive outset expands outward)."""
        pts_off = offset_poly(pts_xz, outset)
        self.poly_prism(pts_off, y0, h, hex_c, shade, cap_top=cap_top, cap_bot=cap_bot)

    def wall_strip(self, p0, p1, y0, h, thick, hex_c, shade=1.0, cap_top=True):
        """Oriented wall/rib segment between 2D points p0=(x0,z0) and p1=(x1,z1)."""
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        ln = math.hypot(dx, dz)
        if ln < 1e-4:
            return
        cx, cz = (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5
        yaw = math.atan2(-dz, dx)
        self.box(cx, y0, cz, ln, h, thick, hex_c, shade, cap_top=cap_top)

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
    """Simple miter offset of a 2D polygon in (x, z); delta > 0 expands outward."""
    n = len(pts_xz)
    area2 = sum(pts_xz[i][0] * pts_xz[(i + 1) % n][1] - pts_xz[(i + 1) % n][0] * pts_xz[i][1] for i in range(n))
    # Orient so area2 < 0 (CCW in Blender x,-z -> outward normal of edge (dx,dz) is (dz, -dx) normalized)
    pts = list(pts_xz) if area2 < 0 else list(reversed(pts_xz))
    out = []
    for i in range(n):
        p_prev = pts[(i - 1) % n]
        p_cur = pts[i]
        p_next = pts[(i + 1) % n]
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
            denom = max(0.55, bx * n1x + bz * n1z)
            d = delta / denom
            out.append((p_cur[0] + bx * d, p_cur[1] + bz * d))
    return out


# Exact footprint of Lotte Department Store Jamsil (#0, inset ~0.6 m on edges bordering #1 & #3)
DEPT_POLY = [
    (-58.6, -90.8),
    (-33.5, -90.8),
    (-16.0, -86.0),
    (1.0, -76.0),
    (15.5, -63.0),
    (27.0, -45.5),
    (34.2, -25.0),
    (34.2, 3.2),
    (-29.5, 3.0),
    (-58.4, -26.4),
]

# Exact footprint of Lotte Hotel World podium (#2, inset ~0.7 m from #1 on west & #4 on east)
HOTEL_PODIUM_POLY = [
    (-28.4, 3.6),
    (25.2, 3.6),
    (55.8, 36.4),
    (55.8, 91.6),
    (37.5, 110.2),
    (7.2, 79.6),
    (3.2, 88.2),
    (-7.2, 82.8),
    (-9.2, 46.0),
    (-7.6, 24.5),
]


def make_hotel_tower_poly(cx, cz, hw, hd, cham):
    return [
        (cx - hw + cham, cz - hd),
        (cx + hw - cham, cz - hd),
        (cx + hw, cz - hd + cham),
        (cx + hw, cz + hd - cham),
        (cx + hw - cham, cz + hd),
        (cx - hw + cham, cz + hd),
        (cx - hw, cz + hd - cham),
        (cx - hw, cz - hd + cham),
    ]


def build_lotte_hotel_jamsil(cream, champ, glass, granite, trim, glow):
    # =====================================================================
    # PART A: LOTTE DEPARTMENT STORE JAMSIL (NW Wing, 12 stories, ~48 m)
    # =====================================================================
    granite.poly_prism(DEPT_POLY, SKIRT_Y, 3.2 - SKIRT_Y, GRANITE_SKIRT, 0.98)

    # Grand Double-Height Olympic-ro & Curved NE Arcade Base (y = 3.2 .. 12.2 m)
    glass.poly_prism(offset_poly(DEPT_POLY, -1.1), 3.2, 9.0, GLASS_BRONZE, 1.02, cap_top=False)
    glow.poly_prism(offset_poly(DEPT_POLY, -0.85), 3.8, 7.6, DAY_GLOW_GLASS, 1.04, cap_top=False)

    # Monumental cream-granite arcade piers at key corners & NE curve
    for i, (px, pz) in enumerate(DEPT_POLY):
        cream.box(px, 3.2, pz, 2.6, 9.2, 2.6, CREAM_MAIN, 1.00, cap_top=False)
        if i in (0, 7, 8):
            p1 = DEPT_POLY[(i + 1) % len(DEPT_POLY)]
            cream.box((px + p1[0]) * 0.5, 3.2, (pz + p1[1]) * 0.5, 2.4, 9.2, 2.4, CREAM_MAIN, 1.00, cap_top=False)

    # Projecting Olympic-ro & curved NE corner cantilevered entrance marquee canopies
    for i in range(1, 7):
        p0, p1 = DEPT_POLY[i], DEPT_POLY[i + 1]
        mx, mz = (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        ln = math.hypot(dx, dz)
        nx, nz = dz / ln, -dx / ln
        if nx * (mx + 15.0) + nz * (mz + 45.0) < 0:
            nx, nz = -nx, -nz
        yaw = math.atan2(-dz, dx)
        trim.box(mx + nx * 1.6, 8.8, mz + nz * 1.6, ln + 0.8, 0.72, 3.6, TRIM_BRONZE, 1.04, cap_top=True, cap_bot=True, yaw=yaw)
        glow.box(mx + nx * 1.4, 8.58, mz + nz * 1.4, ln * 0.86, 0.22, 2.5, DAY_GLOW_WARM, 1.06, cap_top=False, yaw=yaw)

    cream.poly_band(DEPT_POLY, 12.0, 1.4, 0.35, CREAM_RIB, 1.05, cap_top=True, cap_bot=False)

    # 8 Articulated Department Store Upper Courses (y = 13.4 .. 48.6 m, 4.4 m step)
    glass.poly_prism(offset_poly(DEPT_POLY, -0.75), 13.4, 35.2, GLASS_BRONZE, 1.00, cap_top=False)
    for fi in range(8):
        fy = 13.4 + fi * 4.4
        col = CREAM_MAIN if (fi % 2 == 0) else CREAM_WARM
        cream.poly_prism(DEPT_POLY, fy, 2.15, col, 1.00, cap_top=False)
        if fi % 2 == 1:
            cream.poly_band(DEPT_POLY, fy + 1.75, 0.50, 0.30, CREAM_RIB, 1.06, cap_top=False)
        if fi in (0, 2, 4, 6):
            glow.poly_prism(offset_poly(DEPT_POLY, -0.58), fy + 2.40, 1.45, DAY_GLOW_GLASS, 0.98 + 0.04 * (fi % 2), cap_top=False)

    # Vertical stone pilaster ribs accentuating the sweeping curved NE corner
    for i in range(1, 8):
        px, pz = DEPT_POLY[i]
        cream.box(px, 13.4, pz, 2.2, 36.2, 2.2, CREAM_RIB, 1.02, cap_top=False)

    # Department Store Roof Parapet, Landscaped Terrace & Vaulted Skylight Atrium
    cream.poly_band(DEPT_POLY, 48.6, 2.2, 0.32, CREAM_RIB, 1.06, cap_top=True)
    granite.poly_prism(offset_poly(DEPT_POLY, -1.6), 49.4, 0.9, ROOF_DECK, 1.02, cap_top=True)
    trim.box(-14.0, 50.3, -44.0, 32.0, 1.2, 24.0, TRIM_DARK, 1.00)
    glass.box(-14.0, 51.5, -44.0, 29.6, 2.6, 21.6, GLASS_SKY, 1.08)
    glow.box(-14.0, 51.8, -44.0, 27.6, 2.0, 19.6, DAY_GLOW_WARM, 1.08)
    for sx in (-24.0, -14.0, -4.0):
        trim.box(sx, 51.4, -44.0, 0.60, 2.9, 22.4, TRIM_BRONZE, 1.05)
    cream.box(-42.0, 50.3, -64.0, 18.0, 4.4, 22.0, CREAM_WARM, 0.98)

    # =====================================================================
    # PART B: LOTTE HOTEL WORLD PODIUM (SE Wing, y = -4.0 .. 34.0 m)
    # =====================================================================
    granite.poly_prism(HOTEL_PODIUM_POLY, SKIRT_Y, 2.4 - SKIRT_Y, GRANITE_SKIRT, 0.97)
    glass.poly_prism(offset_poly(HOTEL_PODIUM_POLY, -0.9), 2.4, 7.6, GLASS_HOTEL, 1.02, cap_top=False)
    glow.poly_prism(offset_poly(HOTEL_PODIUM_POLY, -0.7), 3.0, 6.2, DAY_GLOW_GLASS, 1.04, cap_top=False)

    trim.box(55.4, 4.4, 62.0, 3.2, 0.75, 24.0, TRIM_BRONZE, 1.05, cap_top=True, cap_bot=True)
    glow.box(55.2, 4.18, 62.0, 2.4, 0.22, 21.0, DAY_GLOW_WARM, 1.08, cap_top=False)
    for pz in (51.5, 62.0, 72.5):
        granite.box(55.6, -2.5, pz, 1.4, 7.0, 1.4, GRANITE_PLINTH, 1.02, cap_top=False)

    champ.poly_band(HOTEL_PODIUM_POLY, 9.8, 1.4, 0.30, CHAMP_CROWN, 1.04, cap_top=True)
    glass.poly_prism(offset_poly(HOTEL_PODIUM_POLY, -0.7), 11.2, 22.8, GLASS_HOTEL, 1.00, cap_top=False)
    for pi in range(5):
        py = 11.2 + pi * 4.55
        champ.poly_prism(HOTEL_PODIUM_POLY, py, 2.15, CHAMP_MAIN if pi % 2 == 0 else CHAMP_DARK, 1.00, cap_top=False)
        if pi in (0, 2, 4):
            glow.poly_prism(offset_poly(HOTEL_PODIUM_POLY, -0.55), py + 2.40, 1.55, DAY_GLOW_GLASS, 1.00, cap_top=False)
    champ.poly_band(HOTEL_PODIUM_POLY, 33.4, 1.4, 0.30, CHAMP_CROWN, 1.06, cap_top=True)
    granite.poly_prism(offset_poly(HOTEL_PODIUM_POLY, -1.4), 34.0, 0.8, ROOF_DECK, 1.00, cap_top=True)

    # =====================================================================
    # PART C: SOARING 30-STORY 129 m LOTTE HOTEL WORLD TOWER (y = 34..129 m)
    # =====================================================================
    tx, tz = 34.5, 61.5
    t_poly_main = make_hotel_tower_poly(tx, tz, 18.8, 23.2, 4.4)
    t_poly_glass = make_hotel_tower_poly(tx, tz, 18.0, 22.4, 4.1)

    # 11 bold double-floor hotel tiers (y = 34.0 .. 98.0 m, step = 5.8 m)
    glass.poly_prism(t_poly_glass, 34.0, 64.0, GLASS_HOTEL, 1.04, cap_top=False)
    for ti in range(11):
        ty = 34.0 + ti * 5.8
        champ.poly_prism(t_poly_main, ty, 2.60, CHAMP_MAIN if ti % 2 == 0 else CHAMP_CROWN, 1.00, cap_top=False)
        if ti % 3 == 2:
            champ.poly_band(t_poly_main, ty + 2.15, 0.55, 0.36, CHAMP_CROWN, 1.06, cap_top=False)
        if ti % 2 == 0 or ti in (3, 7, 9):
            glow.poly_prism(make_hotel_tower_poly(tx, tz, 18.25, 22.65, 4.15), ty + 2.95, 2.15, DAY_GLOW_GLASS, 0.96 + 0.06 * (ti % 2), cap_top=False)

    # Vertical sculpted champagne-granite corner piers & mid-facade ribs
    for vx, vz in t_poly_main:
        champ.box(vx, 34.0, vz, 2.7, 64.8, 2.7, CHAMP_DARK, 1.02, cap_top=False)
    for sx in (-1.0, 1.0):
        champ.box(tx + sx * 18.8, 34.0, tz, 1.9, 64.5, 3.0, CHAMP_MAIN, 1.01, cap_top=False)
    for sz in (-1.0, 1.0):
        champ.box(tx, 34.0, tz + sz * 23.2, 3.0, 64.5, 1.9, CHAMP_MAIN, 1.01, cap_top=False)

    # Stepped Setback Tier 1: y = 98.0 .. 113.0 m
    t_poly_s1 = make_hotel_tower_poly(tx, tz, 16.4, 20.4, 3.8)
    champ.poly_band(t_poly_main, 97.6, 1.4, 0.30, CHAMP_CROWN, 1.06, cap_top=True)
    glass.poly_prism(make_hotel_tower_poly(tx, tz, 15.7, 19.7, 3.6), 99.0, 14.0, GLASS_SKY, 1.06, cap_top=False)
    for si in range(3):
        sy = 99.0 + si * 4.65
        champ.poly_prism(t_poly_s1, sy, 2.0, CHAMP_CROWN, 1.02, cap_top=False)
        if si in (0, 2):
            glow.poly_prism(make_hotel_tower_poly(tx, tz, 15.95, 19.95, 3.65), sy + 2.25, 1.85, DAY_GLOW_GLASS, 1.04, cap_top=False)
    for vx, vz in t_poly_s1:
        champ.box(vx, 99.0, vz, 2.2, 14.6, 2.2, CHAMP_DARK, 1.02, cap_top=False)

    # Stepped Setback Tier 2 & Sculpted Architectural Crown: y = 113.0 .. 127.0 m
    t_poly_s2 = make_hotel_tower_poly(tx, tz, 14.0, 17.6, 3.4)
    champ.poly_band(t_poly_s1, 112.6, 1.2, 0.28, CHAMP_CROWN, 1.08, cap_top=True)
    champ.poly_prism(t_poly_s2, 113.8, 12.4, CHAMP_MAIN, 1.02, cap_top=True)
    trim.poly_prism(make_hotel_tower_poly(tx, tz, 14.25, 17.85, 3.45), 116.8, 4.4, TRIM_DARK, 1.00, cap_top=False)
    glow.poly_prism(make_hotel_tower_poly(tx, tz, 14.35, 17.95, 3.45), 122.2, 1.60, DAY_GLOW_WARM, 1.12, cap_top=False)
    champ.poly_band(t_poly_s2, 124.2, 2.8, 0.35, CHAMP_CROWN, 1.08, cap_top=True)
    trim.poly_band(t_poly_s2, 123.8, 0.55, 0.48, TRIM_GOLD, 1.08, cap_top=False)
    for sx in (-1.0, 1.0):
        for off_z in (-8.0, 0.0, 8.0):
            champ.box(tx + sx * 14.2, 114.2, tz + off_z, 1.2, 12.6, 1.4, CHAMP_CROWN, 1.05, cap_top=True)
    for sz in (-1.0, 1.0):
        for off_x in (-6.5, 0.0, 6.5):
            champ.box(tx + off_x, 114.2, tz + sz * 17.8, 1.4, 12.6, 1.2, CHAMP_CROWN, 1.05, cap_top=True)

    # Rooftop Helipad Deck & Crisp Emblem (y = 127.0 .. 129.0 m)
    granite.box(tx, 126.8, tz, 20.5, 1.4, 24.5, HELIPAD_DARK, 1.00, cap_top=True)
    trim.box(tx, 128.2, tz, 16.5, 0.25, 16.5, TRIM_GOLD, 1.06, cap_top=True)
    granite.box(tx, 128.32, tz, 14.2, 0.22, 14.2, HELIPAD_DARK, 1.02, cap_top=True)
    champ.box(tx - 3.0, 128.45, tz, 1.3, 0.20, 8.6, CHAMP_CROWN, 1.10, cap_top=True)
    champ.box(tx + 3.0, 128.45, tz, 1.3, 0.20, 8.6, CHAMP_CROWN, 1.10, cap_top=True)
    champ.box(tx, 128.45, tz, 6.2, 0.20, 1.4, CHAMP_CROWN, 1.10, cap_top=True)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            glow.box(tx + sx * 10.0, 127.6, tz + sz * 12.0, 1.0, 1.4, 1.0, DAY_GLOW_WARM, 1.15, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    cream   = BucketBuilder("Cream_Granite_Facade",     roughness=0.72, metallic=0.04)
    champ   = BucketBuilder("Champagne_Stone_Tower",    roughness=0.68, metallic=0.06)
    glass   = BucketBuilder("Bronze_Curtainwall_Glass", roughness=0.14, metallic=0.70)
    granite = BucketBuilder("Dark_Granite_Plinth_Roof", roughness=0.78, metallic=0.05)
    trim    = BucketBuilder("Trim_Bronze_Metal",        roughness=0.30, metallic=0.78)
    glow    = BucketBuilder("Night_Glow_Hotel_Arcade",  roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.85, 0.56), emissive_strength=2.30)

    build_lotte_hotel_jamsil(cream, champ, glass, granite, trim, glow)

    objs = [b.to_object() for b in (cream, champ, glass, granite, trim, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[lotte-hotel-jamsil] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[lotte-hotel-jamsil] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
