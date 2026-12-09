"""
scripts/blender/gen_a43_gvalley.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A43 Geumcheon-gu Gasan Digital Complex G-Valley Tower & Mario Outlet
(금천구 가산디지털단지 G밸리 타워 & 마리오아울렛, 37.478470, 126.885043)
Zero-JS GLB Hero Asset (`public/models/heroes/gvalley-gasan.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["gvalley-gasan"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = +0.34646 rad matching exact OSM footprint
c_-17_19 #17 Mario Outlet 3 / G-Valley core block; clears all roads by >= +3.36 m and all
neighbor buildings by >= +12.69 m):
  - Sloped Granite Plinth & Bold Crimson/Terracotta Cantilevered Retail Podium (y = -2.8..+17.2 m):
      Deep -2.8 m dark basalt foundation skirt seats flush across the 13.14..15.87 m HDEM grade
      with broad entrance steps on +Z and +X approaches; bold crimson-terracotta 4-story retail
      podium with cantilevered shopping canopy overhang, vertical terracotta architectural fins,
      and a dramatic recessed double-height glazed entrance atrium.
  - Stepped Dark-Curtainwall & Silver Aluminum-Fin Twin Tech Towers (y = +17.2..+64.5 m):
      Asymmetric stepped twin towers (West Tower 62.0 m + crown 64.5 m, East Tower 55.5 m)
      bridged by a 2-story elevated glazed skybridge (y = 26..33 m) over the central plaza court,
      clad in deep slate-blue reflective curtainwall with dense vertical anodized silver-aluminum
      fins, horizontal spandrel shadow lines, and crisp corner setbacks.
  - Rooftop Mechanical Crown & Helipad Deck (y = +60.0..+64.5 m):
      Louvered silver aluminum mechanical crown screening rooftop HVAC/cooling decks, raised
      octagonal rooftop helipad pad with H marking and perimeter safety rail, plus twin telecom masts.
  - Night-Only Architectural & G-Valley LED Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm amber retail atrium, storefront displays, skybridge & tower office bands (`Night_Glow_Warm`)
      paired with crisp cyber-cyan G-Valley LED facade accent bands along the cantilevered podium edge,
      tower corners, crown setbacks, and helipad beacon ring (`Night_Glow_LED`). Zero daytime leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Plinth_Retail_Podium (roughness 0.72, metallic 0.08, non-emissive)
  2. Curtainwall_Dark     (roughness 0.24, metallic 0.62, non-emissive)
  3. Silver_Fins_Crown    (roughness 0.34, metallic 0.72, non-emissive)
  4. Night_Glow_Warm      (roughness 0.24, metallic 0.06, warm retail & office glow, TOD-modulated)
  5. Night_Glow_LED       (roughness 0.20, metallic 0.12, G-Valley cyan LED accent bands, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a43_gvalley.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "gvalley-gasan.glb")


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


# Curated G-Valley & Mario Outlet Architectural Palette
SKIRT_BASALT  = 0x4b4f56  # Deep -2.8 m dark basalt foundation skirt
PLAZA_GRANITE = 0xa9adb3  # Stepped entrance plaza paving
PLAZA_STEP    = 0x8a8f97  # Entrance steps & curb banding

PODIUM_CRIMSON = 0xb4342d  # Signature Mario Outlet bold crimson-terracotta cladding
PODIUM_TERRA   = 0xc94f3c  # Warm terracotta upper podium fascia & cantilevered overhang
PODIUM_DEEP    = 0x7e2420  # Recessed crimson portal soffit & shadow reveal
PODIUM_ROOF    = 0x5d6269  # Podium roof deck paving

GLASS_DARK    = 0x1d2b3b  # Sleek dark blue-charcoal tech tower curtainwall
GLASS_MID     = 0x283c52  # Sun-catching glass spandrel variation
GLASS_SPANDREL= 0x151f2b  # Floor-slab spandrel shadow band

ALUM_SILVER   = 0xcfd7e0  # Brushed silver anodized aluminum vertical fins
ALUM_BRIGHT   = 0xe8eef5  # Crisp crown cornice, skybridge fascia & helipad H
ALUM_DARK     = 0x39424d  # Dark charcoal mullions, portal columns & helipad pad
HELIPAD_DECK  = 0x454d57  # Rooftop helipad asphalt-steel deck

DAY_WINDOW    = 0x2c3b4c  # Calm cool-slate glazed window bay by day (glows warm amber at night)
DAY_ATRIUM    = 0x3b4858  # Double-height atrium glass by day (glows warm gold at night)
DAY_LED_STRIP = 0xdbe3ec  # Subtle silver-white trim by day (glows cyber-cyan LED at night)

SKIRT_Y = -2.80
DECK_Y  = 2.80   # Clears max HDEM (+2.60 m rel. to 13.27 m origin) with zero terrain bleed
POD_TOP = 17.20  # 4-story retail podium roof (14.4 m podium height)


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
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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
        faces = [(b01, b11, t11, t01), (b10, b00, t00, t10), (b00, b01, t01, t00), (b11, b10, t10, t11)]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def cyl_oct(self, cx, y0, cz, r, h, hex_c, shade=1.0, segs=8, cap_top=True):
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot, top = [], []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            ca, sa = math.cos(a) * r, math.sin(a) * r
            bot.append(self._v((cx + ca, y0, cz + sa), r0))
            top.append(self._v((cx + ca, y0 + h, cz + sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bot[i], bot[j], top[j], top[i])).smooth = False
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y0 + h, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((top[i], top[j], tc)).smooth = False
                except ValueError:
                    pass

    def rib_fin(self, xc, y0, y1, zc, half_w, depth, face, hex_c, shade=1.0):
        cf = hex_rgb(hex_c, shade * 1.05)
        cs = hex_rgb(hex_c, shade * 0.86)
        rf = (cf[0], cf[1], cf[2], 1.0)
        rs = (cs[0], cs[1], cs[2], 1.0)
        if face == "N":
            x0, x1, zi, zo = xc - half_w, xc + half_w, zc, zc - depth
            v00 = self._v((x0, y0, zo), rf); v10 = self._v((x1, y0, zo), rf)
            v11 = self._v((x1, y1, zo), rf); v01 = self._v((x0, y1, zo), rf)
            i00 = self._v((x0, y0, zi), rs); i10 = self._v((x1, y0, zi), rs)
            i11 = self._v((x1, y1, zi), rs); i01 = self._v((x0, y1, zi), rs)
            for vs in ((v10, v00, v01, v11), (v00, i00, i01, v01), (i10, v10, v11, i11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "S":
            x0, x1, zi, zo = xc - half_w, xc + half_w, zc, zc + depth
            v00 = self._v((x0, y0, zo), rf); v10 = self._v((x1, y0, zo), rf)
            v11 = self._v((x1, y1, zo), rf); v01 = self._v((x0, y1, zo), rf)
            i00 = self._v((x0, y0, zi), rs); i10 = self._v((x1, y0, zi), rs)
            i11 = self._v((x1, y1, zi), rs); i01 = self._v((x0, y1, zi), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "W":
            z0, z1, xi, xo = zc - half_w, zc + half_w, xc, xc - depth
            v00 = self._v((xo, y0, z0), rf); v10 = self._v((xo, y0, z1), rf)
            v11 = self._v((xo, y1, z1), rf); v01 = self._v((xo, y1, z0), rf)
            i00 = self._v((xi, y0, z0), rs); i10 = self._v((xi, y0, z1), rs)
            i11 = self._v((xi, y1, z1), rs); i01 = self._v((xi, y1, z0), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "E":
            z0, z1, xi, xo = zc - half_w, zc + half_w, xc, xc + depth
            v00 = self._v((xo, y0, z1), rf); v10 = self._v((xo, y0, z0), rf)
            v11 = self._v((xo, y1, z0), rf); v01 = self._v((xo, y1, z1), rf)
            i00 = self._v((xi, y0, z1), rs); i10 = self._v((xi, y0, z0), rs)
            i11 = self._v((xi, y1, z0), rs); i01 = self._v((xi, y1, z1), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass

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


def build_plinth_and_retail_podium(podium, glass, silver, em_warm, em_led):
    """Deep -2.8 m foundation skirt, stepped granite plaza, recessed double-height atrium & cantilevered crimson retail podium."""
    # Deep foundation skirt covering entire 70x50 m site down to -2.80 m
    podium.slim_box(0.0, SKIRT_Y, 0.0, 70.0, DECK_Y - SKIRT_Y, 50.0, SKIRT_BASALT, 0.96, cap_top=True)
    # Walkable granite plaza top apron
    podium.slim_box(0.0, DECK_Y - 0.16, 0.0, 70.6, 0.18, 50.6, PLAZA_GRANITE, 1.02, cap_top=True)

    # Broad stepped entrance stairs on +Z (front avenue) and +X (east promenade)
    for i in range(4):
        sy = DECK_Y - 0.65 * (i + 1)
        podium.slim_box(0.0, SKIRT_Y, 25.0 + 0.65 * (i + 1), 24.0 + i * 1.4, sy - SKIRT_Y, 0.72, PLAZA_STEP if i % 2 else PLAZA_GRANITE, 1.00)
        podium.slim_box(35.0 + 0.65 * (i + 1), SKIRT_Y, 0.0, 0.72, sy - SKIRT_Y, 18.0 + i * 1.2, PLAZA_STEP if i % 2 else PLAZA_GRANITE, 0.98)

    # 1F-2F Retail Base Mass (recessed inward along +Z front to create double-height entrance atrium!)
    podium.slim_box(0.0, DECK_Y, -3.5, 66.0, 7.8, 39.0, PODIUM_CRIMSON, 0.98, cap_top=False)
    podium.slim_box(-22.5, DECK_Y, 19.2, 21.0, 7.8, 7.2, PODIUM_CRIMSON, 1.00, cap_top=False)
    podium.slim_box(22.5, DECK_Y, 19.2, 21.0, 7.8, 7.2, PODIUM_CRIMSON, 1.00, cap_top=False)

    # Recessed Double-Height Entrance Atrium Glazing (+Z center)
    em_warm.quad((-11.6, DECK_Y + 0.1, 16.2), (11.6, DECK_Y + 0.1, 16.2),
                 (11.6, DECK_Y + 7.5, 16.2), (-11.6, DECK_Y + 7.5, 16.2), DAY_ATRIUM, 1.02)
    for ax in (-10.8, -5.4, 0.0, 5.4, 10.8):
        silver.rib_fin(ax, DECK_Y, DECK_Y + 7.6, 16.22, 0.14, 0.28, "S", ALUM_DARK, 0.96)
    silver.slim_box(0.0, DECK_Y + 3.8, 16.35, 23.4, 0.32, 0.36, ALUM_DARK, 0.96, cap_top=False)
    # 4 tall portico columns supporting the bold cantilever at z = +22.4
    for cx in (-9.6, -3.6, 3.6, 9.6):
        silver.slim_box(cx, DECK_Y, 22.4, 0.95, 7.8, 0.95, ALUM_DARK, 0.98, cap_top=False)

    # Recessed 1F-2F Shopfront Display Windows along all 4 sides of podium
    for sx in (-22.5, 22.5):
        em_warm.quad((sx - 8.6, DECK_Y + 0.4, 22.92), (sx + 8.6, DECK_Y + 0.4, 22.92),
                     (sx + 8.6, DECK_Y + 6.6, 22.92), (sx - 8.6, DECK_Y + 6.6, 22.92), DAY_WINDOW, 1.00)
        for mx in (-4.4, 4.4):
            silver.rib_fin(sx + mx, DECK_Y + 0.3, DECK_Y + 6.7, 22.94, 0.12, 0.18, "S", ALUM_DARK, 0.94)
    for side in (-1.0, 1.0):
        fx = side * 33.12
        for zc in (-13.0, -1.0, 11.0):
            if side > 0:
                em_warm.quad((fx, DECK_Y + 0.5, zc + 4.4), (fx, DECK_Y + 0.5, zc - 4.4),
                             (fx, DECK_Y + 6.4, zc - 4.4), (fx, DECK_Y + 6.4, zc + 4.4), DAY_WINDOW, 1.00)
            else:
                em_warm.quad((fx, DECK_Y + 0.5, zc - 4.4), (fx, DECK_Y + 0.5, zc + 4.4),
                             (fx, DECK_Y + 6.4, zc + 4.4), (fx, DECK_Y + 6.4, zc - 4.4), DAY_WINDOW, 0.96)
    for xc in (-18.0, 0.0, 18.0):
        em_warm.quad((xc + 7.2, DECK_Y + 0.5, -23.12), (xc - 7.2, DECK_Y + 0.5, -23.12),
                     (xc - 7.2, DECK_Y + 6.4, -23.12), (xc + 7.2, DECK_Y + 6.4, -23.12), DAY_WINDOW, 0.96)

    # Bold Cantilevered 3F-4F Crimson/Terracotta Retail Podium Volume
    y_c = DECK_Y + 7.8
    h_c = POD_TOP - y_c
    podium.slim_box(0.0, y_c, 0.5, 68.8, h_c, 48.2, PODIUM_TERRA, 1.02, cap_top=True, cap_bot=True)
    podium.slim_box(0.0, y_c - 0.18, 19.6, 26.0, 0.22, 9.6, PODIUM_DEEP, 0.94, cap_top=False, cap_bot=True)
    podium.slim_box(0.0, POD_TOP - 0.12, 0.5, 67.2, 0.24, 46.6, PODIUM_ROOF, 0.96, cap_top=True)
    silver.slim_box(0.0, POD_TOP + 0.12, 24.5, 69.2, 0.85, 0.55, ALUM_SILVER, 1.04)
    silver.slim_box(0.0, POD_TOP + 0.12, -23.5, 69.2, 0.85, 0.55, ALUM_SILVER, 1.00)
    silver.slim_box(-34.3, POD_TOP + 0.12, 0.5, 0.55, 0.85, 48.4, ALUM_SILVER, 1.00)
    silver.slim_box(34.3, POD_TOP + 0.12, 0.5, 0.55, 0.85, 48.4, ALUM_SILVER, 1.04)

    # Ribbon showcase windows across cantilevered 3F-4F facade
    for wy in (y_c + 1.1, y_c + 4.1):
        em_warm.quad((-31.0, wy, 24.72), (31.0, wy, 24.72), (31.0, wy + 1.85, 24.72), (-31.0, wy + 1.85, 24.72), DAY_WINDOW, 1.02)
        em_warm.quad((31.0, wy, -23.72), (-31.0, wy, -23.72), (-31.0, wy + 1.85, -23.72), (31.0, wy + 1.85, -23.72), DAY_WINDOW, 0.96)
        em_warm.quad((34.52, wy, 21.0), (34.52, wy, -20.0), (34.52, wy + 1.85, -20.0), (34.52, wy + 1.85, 21.0), DAY_WINDOW, 1.01)
        em_warm.quad((-34.52, wy, -20.0), (-34.52, wy, 21.0), (-34.52, wy + 1.85, 21.0), (-34.52, wy + 1.85, -20.0), DAY_WINDOW, 0.97)

    # Vertical terracotta fins on cantilevered retail podium (compact 3-face ribs!)
    for fx in range(-32, 33, 8):
        podium.rib_fin(float(fx), y_c - 0.1, POD_TOP + 0.2, 24.62, 0.28, 0.52, "S", PODIUM_CRIMSON, 1.06)
        podium.rib_fin(float(fx), y_c - 0.1, POD_TOP + 0.2, -23.62, 0.28, 0.52, "N", PODIUM_CRIMSON, 0.98)

    # G-Valley Signature Night LED Band tracing the cantilevered podium overhang perimeter & atrium arch (outward quads!)
    em_led.quad((-34.6, y_c + 0.05, 24.90), (34.6, y_c + 0.05, 24.90), (34.6, y_c + 0.40, 24.90), (-34.6, y_c + 0.40, 24.90), DAY_LED_STRIP, 1.04)
    em_led.quad((-34.6, POD_TOP - 0.25, 24.90), (34.6, POD_TOP - 0.25, 24.90), (34.6, POD_TOP + 0.08, 24.90), (-34.6, POD_TOP + 0.08, 24.90), DAY_LED_STRIP, 1.04)
    em_led.quad((34.68, y_c + 0.05, 24.7), (34.68, y_c + 0.05, -23.7), (34.68, y_c + 0.40, -23.7), (34.68, y_c + 0.40, 24.7), DAY_LED_STRIP, 1.04)
    em_led.quad((-34.68, y_c + 0.05, -23.7), (-34.68, y_c + 0.05, 24.7), (-34.68, y_c + 0.40, 24.7), (-34.68, y_c + 0.40, -23.7), DAY_LED_STRIP, 1.00)
    em_led.quad((-11.8, y_c - 0.24, 23.8), (11.8, y_c - 0.24, 23.8), (11.8, y_c - 0.24, 23.4), (-11.8, y_c - 0.24, 23.4), DAY_LED_STRIP, 1.04)


def build_tech_tower(cx, cz, tiers, glass, silver, em_warm, em_led, add_helipad=False):
    """Build one stepped dark-curtainwall & silver aluminum-fin tech tower with horizontal spandrels & night glow."""
    y_cur = POD_TOP
    for ti, (tw, td, th) in enumerate(tiers):
        y_top = y_cur + th
        glass.slim_box(cx, y_cur, cz, tw, th, td, GLASS_DARK if ti % 2 == 0 else GLASS_MID, 1.00, cap_top=True)

        # Horizontal silver-aluminum spandrel & office night-glow ribbon bands every 4.2 m
        n_floors = max(2, int(round(th / 4.2)))
        fh = th / n_floors
        for fi in range(n_floors):
            fy = y_cur + fi * fh
            if fi % 2 == 0:
                silver.slim_box(cx, fy, cz, tw + 0.34, 0.42, td + 0.34, ALUM_SILVER, 1.02, cap_top=False)
            if (fi + ti) % 3 != 1:
                wy0 = fy + 0.85
                wy1 = fy + fh - 0.75
                hw, hd = tw * 0.5 + 0.08, td * 0.5 + 0.08
                ins = 1.6
                em_warm.quad((cx - hw + ins, wy0, cz + hd), (cx + hw - ins, wy0, cz + hd),
                             (cx + hw - ins, wy1, cz + hd), (cx - hw + ins, wy1, cz + hd), DAY_WINDOW, 1.02)
                em_warm.quad((cx + hw - ins, wy0, cz - hd), (cx - hw + ins, wy0, cz - hd),
                             (cx - hw + ins, wy1, cz - hd), (cx + hw - ins, wy1, cz - hd), DAY_WINDOW, 0.96)
                em_warm.quad((cx + hw, wy0, cz + hd - ins), (cx + hw, wy0, cz - hd + ins),
                             (cx + hw, wy1, cz - hd + ins), (cx + hw, wy1, cz + hd - ins), DAY_WINDOW, 1.00)
                em_warm.quad((cx - hw, wy0, cz - hd + ins), (cx - hw, wy0, cz + hd - ins),
                             (cx - hw, wy1, cz + hd - ins), (cx - hw, wy1, cz - hd + ins), DAY_WINDOW, 0.96)

        # Vertical anodized silver aluminum facade fins (3-face outward ribs -> ultra compact!)
        nx = max(4, int(round(tw / 4.8)))
        for i in range(nx + 1):
            fx = cx - tw * 0.5 + (tw * i / nx)
            fin_d = 0.56 if i in (0, nx) else 0.38
            fin_hw = 0.22 if i in (0, nx) else 0.14
            col = ALUM_BRIGHT if i in (0, nx) else ALUM_SILVER
            silver.rib_fin(fx, y_cur, y_top + 0.2, cz + td * 0.5, fin_hw, fin_d, "S", col, 1.04)
            silver.rib_fin(fx, y_cur, y_top + 0.2, cz - td * 0.5, fin_hw, fin_d, "N", col, 0.98)
        nz = max(4, int(round(td / 5.2)))
        for j in range(1, nz):
            fz = cz - td * 0.5 + (td * j / nz)
            silver.rib_fin(cx + tw * 0.5, y_cur, y_top + 0.2, fz, 0.14, 0.38, "E", ALUM_SILVER, 1.03)
            silver.rib_fin(cx - tw * 0.5, y_cur, y_top + 0.2, fz, 0.14, 0.38, "W", ALUM_SILVER, 0.97)

        # Crisp setback terrace parapet & night-only cyan LED cornice accent band (compact quads!)
        silver.slim_box(cx, y_top - 0.20, cz, tw + 0.72, 0.95, td + 0.72, ALUM_BRIGHT, 1.05)
        hw_l, hd_l = tw * 0.5 + 0.42, td * 0.5 + 0.42
        em_led.quad((cx - hw_l, y_top + 0.20, cz + hd_l), (cx + hw_l, y_top + 0.20, cz + hd_l), (cx + hw_l, y_top + 0.56, cz + hd_l), (cx - hw_l, y_top + 0.56, cz + hd_l), DAY_LED_STRIP, 1.05)
        em_led.quad((cx + hw_l, y_top + 0.20, cz - hd_l), (cx - hw_l, y_top + 0.20, cz - hd_l), (cx - hw_l, y_top + 0.56, cz - hd_l), (cx + hw_l, y_top + 0.56, cz - hd_l), DAY_LED_STRIP, 1.00)
        em_led.quad((cx + hw_l, y_top + 0.20, cz + hd_l), (cx + hw_l, y_top + 0.20, cz - hd_l), (cx + hw_l, y_top + 0.56, cz - hd_l), (cx + hw_l, y_top + 0.56, cz + hd_l), DAY_LED_STRIP, 1.03)
        em_led.quad((cx - hw_l, y_top + 0.20, cz - hd_l), (cx - hw_l, y_top + 0.20, cz + hd_l), (cx - hw_l, y_top + 0.56, cz + hd_l), (cx - hw_l, y_top + 0.56, cz - hd_l), DAY_LED_STRIP, 0.99)

        # Vertical corner LED accent strips on primary +Z corners
        if ti <= 1:
            for sx in (-1.0, 1.0):
                em_led.slim_box(cx + sx * (tw * 0.5 + 0.26), y_cur + 0.6, cz + td * 0.5 + 0.26, 0.24, th - 1.2, 0.24, DAY_LED_STRIP, 1.04, cap_top=False)

        y_cur = y_top

    # Rooftop Mechanical Crown Screen & Helipad / Antenna
    tw_top, td_top = tiers[-1][0], tiers[-1][1]
    crown_h = 3.6 if add_helipad else 2.8
    silver.slim_box(cx, y_cur, cz + td_top * 0.42, tw_top * 0.88, crown_h, 0.55, ALUM_BRIGHT, 1.05)
    silver.slim_box(cx, y_cur, cz - td_top * 0.42, tw_top * 0.88, crown_h, 0.55, ALUM_SILVER, 1.00)
    silver.slim_box(cx + tw_top * 0.42, y_cur, cz, 0.55, crown_h, td_top * 0.86, ALUM_SILVER, 1.03)
    silver.slim_box(cx - tw_top * 0.42, y_cur, cz, 0.55, crown_h, td_top * 0.86, ALUM_SILVER, 0.98)
    glass.slim_box(cx, y_cur, cz, tw_top * 0.72, crown_h - 0.5, td_top * 0.72, GLASS_SPANDREL, 0.95)
    em_led.quad((cx - tw_top * 0.43, y_cur + crown_h - 0.34, cz + td_top * 0.42 + 0.34), (cx + tw_top * 0.43, y_cur + crown_h - 0.34, cz + td_top * 0.42 + 0.34),
                (cx + tw_top * 0.43, y_cur + crown_h, cz + td_top * 0.42 + 0.34), (cx - tw_top * 0.43, y_cur + crown_h, cz + td_top * 0.42 + 0.34), DAY_LED_STRIP, 1.06)
    em_led.quad((cx + tw_top * 0.43, y_cur + crown_h - 0.34, cz - td_top * 0.42 - 0.34), (cx - tw_top * 0.43, y_cur + crown_h - 0.34, cz - td_top * 0.42 - 0.34),
                (cx - tw_top * 0.43, y_cur + crown_h, cz - td_top * 0.42 - 0.34), (cx + tw_top * 0.43, y_cur + crown_h, cz - td_top * 0.42 - 0.34), DAY_LED_STRIP, 1.02)

    if add_helipad:
        hy = y_cur + crown_h
        silver.cyl_oct(cx, hy - 0.2, cz, 6.2, 0.65, HELIPAD_DECK, 1.00, segs=8, cap_top=True)
        silver.slim_box(cx - 1.55, hy + 0.46, cz, 0.62, 0.08, 4.4, ALUM_BRIGHT, 1.08)
        silver.slim_box(cx + 1.55, hy + 0.46, cz, 0.62, 0.08, 4.4, ALUM_BRIGHT, 1.08)
        silver.slim_box(cx, hy + 0.46, cz, 3.2, 0.08, 0.62, ALUM_BRIGHT, 1.08)
        for bx, bz in ((6.2, 0.0), (-6.2, 0.0), (0.0, 6.2), (0.0, -6.2)):
            em_led.slim_box(cx + bx, hy + 0.35, cz + bz, 0.45, 0.32, 0.45, DAY_LED_STRIP, 1.08)
        for sx in (-1.0, 1.0):
            silver.slim_box(cx + sx * (tw_top * 0.34), y_cur + crown_h - 0.2, cz - td_top * 0.34, 0.26, 4.8, 0.26, ALUM_BRIGHT, 1.06)


def build_skybridge(glass, silver, em_warm, em_led):
    """Elevated 2-story glazed skybridge linking West and East G-Valley tech towers at y = 26.5..33.5 m."""
    by0, bh = 26.8, 6.4
    # Bridge spans x in [-6.5, +7.5] (14 m clear span), z in [-4.8, +4.8]
    glass.slim_box(0.5, by0, 0.0, 15.0, bh, 9.6, GLASS_MID, 1.02, cap_top=True, cap_bot=True)
    # Crisp silver top/bottom structural box trusses
    silver.slim_box(0.5, by0 - 0.35, 0.0, 15.4, 0.72, 10.2, ALUM_BRIGHT, 1.04, cap_bot=True)
    silver.slim_box(0.5, by0 + bh - 0.20, 0.0, 15.4, 0.72, 10.2, ALUM_BRIGHT, 1.06)
    # Recessed luminous glass panels on +Z and -Z faces of skybridge
    em_warm.quad((-5.8, by0 + 0.65, 4.90), (6.8, by0 + 0.65, 4.90),
                 (6.8, by0 + bh - 0.45, 4.90), (-5.8, by0 + bh - 0.45, 4.90), DAY_ATRIUM, 1.04)
    em_warm.quad((6.8, by0 + 0.65, -4.90), (-5.8, by0 + 0.65, -4.90),
                 (-5.8, by0 + bh - 0.45, -4.90), (6.8, by0 + bh - 0.45, -4.90), DAY_ATRIUM, 0.98)
    # Structural vertical mullions along skybridge glazing
    for mx in (-3.2, 0.5, 4.2):
        silver.slim_box(mx, by0 + 0.3, 4.98, 0.32, bh - 0.5, 0.32, ALUM_DARK, 0.96, cap_top=False)
        silver.slim_box(mx, by0 + 0.3, -4.98, 0.32, bh - 0.5, 0.32, ALUM_DARK, 0.94, cap_top=False)
    # Night LED accent strip under skybridge belly
    em_led.slim_box(0.5, by0 - 0.42, 5.15, 14.6, 0.26, 0.22, DAY_LED_STRIP, 1.05)
    em_led.slim_box(0.5, by0 - 0.42, -5.15, 14.6, 0.26, 0.22, DAY_LED_STRIP, 1.01)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    podium  = BucketBuilder("Plinth_Retail_Podium", roughness=0.72, metallic=0.08)
    glass   = BucketBuilder("Curtainwall_Dark",     roughness=0.24, metallic=0.62)
    silver  = BucketBuilder("Silver_Fins_Crown",    roughness=0.34, metallic=0.72)
    em_warm = BucketBuilder("Night_Glow_Warm",      roughness=0.24, metallic=0.06,
                            emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.75)
    em_led  = BucketBuilder("Night_Glow_LED",       roughness=0.20, metallic=0.12,
                            emissive_rgb=(0.35, 0.78, 1.00), emissive_strength=1.95)

    build_plinth_and_retail_podium(podium, glass, silver, em_warm, em_led)

    # West Primary Tech Tower (lx = -17.5, lz = -1.5, reaches y = 60.4 m + 3.6 m crown + helipad = 64.5 m)
    build_tech_tower(
        cx=-17.5, cz=-1.5,
        tiers=[
            (24.0, 29.0, 21.6),  # y = 17.2 .. 38.8
            (20.6, 24.4, 12.6),  # y = 38.8 .. 51.4
            (17.2, 19.6, 9.0),   # y = 51.4 .. 60.4
        ],
        glass=glass, silver=silver, em_warm=em_warm, em_led=em_led, add_helipad=True,
    )

    # East Secondary Tech Tower (lx = +18.2, lz = +1.0, reaches y = 52.8 m + 2.8 m crown = 55.6 m)
    build_tech_tower(
        cx=18.2, cz=1.0,
        tiers=[
            (22.4, 27.6, 17.4),  # y = 17.2 .. 34.6
            (18.8, 23.0, 10.8),  # y = 34.6 .. 45.4
            (15.4, 18.2, 7.4),   # y = 45.4 .. 52.8
        ],
        glass=glass, silver=silver, em_warm=em_warm, em_led=em_led, add_helipad=False,
    )

    build_skybridge(glass, silver, em_warm, em_led)

    objs = [b.to_object() for b in (podium, glass, silver, em_warm, em_led)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gvalley-gasan] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[gvalley-gasan] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
