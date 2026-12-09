"""
scripts/blender/gen_hero_posco_center.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A31-b POSCO Center (포스코센터, Gangnam-gu Daechi-dong, 37.505817, 127.056139)
Zero-JS GLB Hero Asset (`public/models/heroes/posco-center.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["posco-center"]` in `public/data/landmarks-meta.json` (`far: true`) for Teheran-ro skyline LOD.

Architecture (local Three.js frame rotated by ry = +0.34235 rad, matching OSM footprint c_13_13 #144 114.5x101.7m,
local +X along Teheran-ro ENE toward Samseong-ro/COEX, local -Z facing NNW Teheran-ro):
  - Sunken Granite Plaza & Retaining Podium Skirt (y = -5.5..+3.6m, 110x98m respecting NE corner plaza cut):
      Deep -5.5m slope skirt cleanly grounding the -3.8..+3.1m Teheran-ro N->S HDEM grade with zero floating,
      honed Korean granite plaza deck (+3.6m), wide Teheran-ro entrance stairs descending to street grade,
      and sculpted NE POSCO Intersection sunken art plaza & landscaped planters.
  - Iconic 5-Story Glass-and-Steel Diagonal-Braced Atrium Podium (y = +3.6..+30.0m):
      Soaring central crystal glass Atrium hall bridging the East and West towers with exposed brushed-steel
      diagonal cross-bracing trusses (diagrid X-frames) on the monumental Teheran-ro (-Z) & south (+Z) walls
      plus pitched glazed steel-truss skylight roof, cantilevered stainless-steel entrance canopy, and 5-story
      silver-blue glass podium wings with brushed stainless-steel horizontal ribbon spandrels.
  - Twin Steel-Banded Curtain-Wall Towers:
      * East Tower (30F, y = +30.0..+151.0m, +X Samseong-ro side): crisp brushed stainless-steel horizontal
        banding & vertical steel corner fins wrapping reflective silver-blue curtain-wall glass, crowned by
        POSCO's signature sculptural diagonal steel-truss roof crown frame & twin red aviation beacons.
      * West Tower (20F, y = +30.0..+96.0m, -X Seolleung side): matching stainless-steel banded curtain-wall
        architecture with twin diagonal steel roof crown frame & crisp vertical skyline harmony.
  - Crisp Architectural Night Lighting (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Glowing crystal 5-story Atrium interior + staggered corporate office floor bands + aviation beacons
      (`Night_Glow_Warm`) paired with cool silver-cyan diagonal crown frames & Atrium skylight ridge uplighting
      (`Night_Glow_Steel`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plaza    (roughness 0.84, metallic 0.04, non-emissive)
  2. Curtain_Glass    (roughness 0.13, metallic 0.45, non-emissive)
  3. POSCO_Steel      (roughness 0.25, metallic 0.72, non-emissive)
  4. Night_Glow_Warm  (roughness 0.26, metallic 0.08, warm atrium + office bands + beacons, TOD-modulated)
  5. Night_Glow_Steel (roughness 0.22, metallic 0.14, cool silver-cyan crown & atrium ridge glow, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_posco_center.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "posco-center.glb")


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


# ── Curated POSCO Center Steel & Glass Palette ───────────────────────────────
GRANITE_SKIRT  = 0x62676f  # Deep charcoal-grey granite retaining wall skirt
GRANITE_PLAZA  = 0xa4a9b0  # Honed cool Korean granite terrace
GRANITE_LIGHT  = 0xc7cbd1  # Bright plaza steps & sculpture plinths
GARDEN_GREEN   = 0x3b6d48  # Sunken plaza greenery planters

GLASS_SILVER   = 0x6d93ad  # Reflective silver-blue twin-tower curtain wall
GLASS_DEEP     = 0x476b85  # Deeper sapphire-steel reflection tone
GLASS_ATRIUM   = 0x82abc4  # Crystal-clear soaring 5-story atrium glazing

STEEL_BRUSHED  = 0xd4dbe2  # Signature POSCO brushed stainless-steel spandrel & truss
STEEL_MEDIUM   = 0xa5b1bd  # Structural steel vertical columns & mullions
STEEL_DARK     = 0x38434f  # Mechanical louver bands & dark steel reveals
ROOF_MEMBRANE  = 0x5c646e  # Tower roof deck & penthouse

EM_BEACON_RED  = 0xff4538  # Rooftop aviation obstruction beacon tint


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.93)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.06)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def chamfer_ring(self, cx, cz, hx, hz, ch, y):
        pts2d = [
            (cx - hx + ch, cz + hz), (cx + hx - ch, cz + hz),
            (cx + hx,      cz + hz - ch), (cx + hx,      cz - hz + ch),
            (cx + hx - ch, cz - hz), (cx - hx + ch, cz - hz),
            (cx - hx,      cz - hz + ch), (cx - hx,      cz + hz - ch),
        ]
        return [(x, y, z) for x, z in pts2d]

    def loft_rings(self, r0, r1, hex_c, shade=1.0, cap_top=False):
        n = len(r0)
        face_shades = [1.02, 0.98, 0.95, 0.91, 0.89, 0.87, 0.92, 0.97]
        for i in range(n):
            j = (i + 1) % n
            self.quad(r0[i], r0[j], r1[j], r1[i], hex_c, shade * face_shades[i % len(face_shades)])
        if cap_top:
            cx = sum(p[0] for p in r1) / n
            cy = sum(p[1] for p in r1) / n
            cz = sum(p[2] for p in r1) / n
            c = hex_rgb(hex_c, shade * 1.05)
            ct = self._v((cx, cy, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in r1]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((ct, vs[i], vs[j]))
                except ValueError:
                    pass

    def oct_prism(self, cx, cz, hx, hz, ch, y0, y1, hex_c, shade=1.0, cap_top=True):
        r0 = self.chamfer_ring(cx, cz, hx, hz, ch, y0)
        r1 = self.chamfer_ring(cx, cz, hx, hz, ch, y1)
        self.loft_rings(r0, r1, hex_c, shade, cap_top=cap_top)

    def strut(self, p0, p1, half_w, hex_c, shade=1.0):
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        hl = math.hypot(dx, dz)
        if hl > 1e-4:
            px, pz = -dz / hl * half_w, dx / hl * half_w
        else:
            px, pz = half_w, 0.0
        qx, qz = -pz, px
        a = [
            (p0[0] - px - qx, p0[1], p0[2] - pz - qz),
            (p0[0] + px - qx, p0[1], p0[2] + pz - qz),
            (p0[0] + px + qx, p0[1], p0[2] + pz + qz),
            (p0[0] - px + qx, p0[1], p0[2] - pz + qz),
        ]
        b = [
            (p1[0] - px - qx, p1[1], p1[2] - pz - qz),
            (p1[0] + px - qx, p1[1], p1[2] + pz - qz),
            (p1[0] + px + qx, p1[1], p1[2] + pz + qz),
            (p1[0] - px + qx, p1[1], p1[2] - pz + qz),
        ]
        self.loft_rings(a, b, hex_c, shade, cap_top=True)

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def build_plaza_and_atrium_podium(granite, glass, steel, em_warm, em_steel):
    """Granite plaza (-5.5m slope skirt) + iconic 5-story glass-and-steel diagonal-braced Atrium Podium."""
    # Deep charcoal granite retaining skirt (-5.5..+3.2m) matching OSM #144 (respecting NE plaza cut!)
    # Main southern+west block covering lx=-54..+48, lz=-26..+48
    granite.box(-3.0, -5.50, 11.0, 102.0, 8.70, 74.0, GRANITE_SKIRT, 0.92)
    # North Teheran-ro wing covering lx=-48..+35, lz=-49..-26 (leaves NE corner plaza terraced!)
    granite.box(-6.5, -5.50, -37.5, 83.0, 8.70, 23.0, GRANITE_SKIRT, 0.94)
    # NE corner terraced sculpture plaza base (lx=+35..+54, lz=-46..-26)
    granite.box(44.5, -5.50, -36.0, 19.0, 7.60, 20.0, GRANITE_SKIRT, 0.96)
    granite.box(44.5, 2.10, -36.0, 18.0, 0.65, 19.0, GRANITE_LIGHT, 1.04)
    # Abstract brushed-steel sculpture landmark on NE POSCO plaza
    steel.strut((43.0, 2.75, -36.0), (45.5, 11.2, -34.5), 0.55, STEEL_BRUSHED, 1.08)
    steel.strut((47.0, 2.75, -37.5), (44.0, 10.6, -35.0), 0.45, STEEL_MEDIUM, 1.02)

    # Honed Korean granite podium terrace deck (+3.2..+3.8m)
    granite.box(-3.0, 3.20, 11.0, 101.0, 0.65, 73.0, GRANITE_PLAZA, 1.02)
    granite.box(-6.5, 3.20, -37.5, 82.0, 0.65, 22.5, GRANITE_PLAZA, 1.04)

    # Wide Teheran-ro (-Z) ceremonial granite entrance stairs descending smoothly toward -3.8m road grade
    for s in range(6):
        granite.box(-2.0, -2.5 + s * 1.05, -50.6 + s * 0.78, 34.0 - s * 1.0, 1.05, 1.25, GRANITE_LIGHT, 0.98 + s * 0.015)

    # Landscaped plaza planter curbs
    for sx in (-34.0, 26.0):
        granite.box(sx, 3.85, -45.2, 16.0, 0.85, 3.6, GRANITE_PLAZA, 0.98)
        granite.box(sx, 4.70, -45.2, 14.8, 0.55, 2.6, GARDEN_GREEN, 1.04)

    # ── 5-Story Podium Wings Flanking the Central Atrium (y = 3.8..27.5m) ──
    # West Podium Wing (under West Tower) & East Podium Wing (under East Tower)
    for cx, cz, w, d in ((-31.0, 1.0, 34.0, 80.0), (29.0, 8.0, 34.0, 68.0)):
        glass.box(cx, 3.80, cz, w, 23.70, d, GLASS_SILVER, 0.98)
        # Signature brushed stainless-steel horizontal podium spandrel bands (5 floors)
        for fy in (8.6, 13.4, 18.2, 23.0, 27.2):
            steel.box(cx, fy, cz, w + 0.9, 0.85 if fy < 27.0 else 1.25, d + 0.9, STEEL_BRUSHED, 1.05, cap_top=(fy >= 27.0))

    # ── ICONIC SOARING 5-STORY GLASS-AND-STEEL DIAGONAL-BRACED ATRIUM PODIUM (lx = -14..+12, lz = -43..+42) ──
    at_cx, at_w, at_d = -1.0, 26.4, 82.0
    # Soaring glazed Atrium enclosure (y = 3.8..29.0m)
    glass.box(at_cx, 3.80, -0.5, at_w, 25.20, at_d, GLASS_ATRIUM, 1.02)
    # Pitched crystal skylight glass roof & stainless steel ridge spine (y = 29.0..33.8m)
    z0, z1 = -41.5, 40.5
    xL, xR, xM = at_cx - at_w * 0.5, at_cx + at_w * 0.5, at_cx
    yE, yR = 29.0, 33.8
    glass.quad((xL, yE, z1), (xM, yR, z1), (xM, yR, z0), (xL, yE, z0), GLASS_ATRIUM, 1.06)
    glass.quad((xM, yR, z1), (xR, yE, z1), (xR, yE, z0), (xM, yR, z0), GLASS_ATRIUM, 1.02)
    # Gable glass end triangles (as degenerate quads)
    glass.quad((xL, yE, z0), (xR, yE, z0), (xM, yR, z0), (xM, yR, z0), GLASS_ATRIUM, 0.98)
    glass.quad((xR, yE, z1), (xL, yE, z1), (xM, yR, z1), (xM, yR, z1), GLASS_ATRIUM, 1.02)

    # Iconic POSCO Diagonal-Braced Steel Diagrid Trusses across Teheran-ro (-Z) & South (+Z) Atrium Facades!
    for fz in (-41.75, 40.75):
        # Outer frame columns & horizontal beams
        for bx in (xL, xL + 8.8, xR - 8.8, xR):
            steel.box(bx, 3.80, fz, 0.72, 25.4, 0.72, STEEL_BRUSHED, 1.06)
        for by in (12.2, 20.6, 29.0):
            steel.box(at_cx, by, fz, at_w + 0.8, 0.65, 0.72, STEEL_BRUSHED, 1.08)
        # 3 bays x 3 vertical tiers of crisp diagonal X-bracing steel struts!
        bay_xs = [xL, xL + 8.8, xR - 8.8, xR]
        tier_ys = [3.8, 12.2, 20.6, 29.0]
        for bi in range(3):
            for ti in range(3):
                xa, xb = bay_xs[bi], bay_xs[bi + 1]
                ya, yb = tier_ys[ti], tier_ys[ti + 1]
                steel.strut((xa, ya, fz), (xb, yb, fz), 0.22, STEEL_BRUSHED, 1.04)
                steel.strut((xb, ya, fz), (xa, yb, fz), 0.22, STEEL_BRUSHED, 1.00)

    # Exposed steel skylight roof trusses spanning across the soaring Atrium every 13.5m
    steel.box(xM, yR - 0.15, -0.5, 0.85, 0.85, at_d + 1.0, STEEL_BRUSHED, 1.08)
    for tz in (-40.5, -27.0, -13.5, 0.0, 13.5, 27.0, 40.5):
        steel.strut((xL, yE, tz), (xM, yR, tz), 0.28, STEEL_BRUSHED, 1.06)
        steel.strut((xR, yE, tz), (xM, yR, tz), 0.28, STEEL_BRUSHED, 1.04)
        steel.box(at_cx, yE - 0.35, tz, at_w, 0.45, 0.45, STEEL_MEDIUM, 0.98)

    # Cantilevered brushed-steel Teheran-ro main entrance canopy (lz = -41.5..-47.2)
    steel.box(at_cx, 10.60, -44.6, 22.0, 0.55, 6.0, STEEL_BRUSHED, 1.08, cap_bot=True)
    glass.box(at_cx, 11.15, -44.6, 20.4, 0.16, 4.8, GLASS_ATRIUM, 1.08)
    for sx in (at_cx - 9.2, at_cx + 9.2):
        steel.strut((sx, 3.80, -46.2), (sx, 10.60, -46.2), 0.28, STEEL_MEDIUM, 1.02)

    # ── Glowing Crystal Atrium Night Panels (seamless atrium glass by day -> radiant golden crystal hall at night!) ──
    # Placed 0.10m proud of Curtain_Glass (-41.50/+40.50) and cleanly behind POSCO's steel diagrid (-41.75/+40.75)!
    for fz in (-41.60, 40.60):
        for ly in (5.0, 13.4, 21.8):
            em_warm.box(at_cx, ly, fz, 24.4, 6.8, 0.12, GLASS_ATRIUM, 1.00)
    # Also illuminate upper gable triangle & side atrium clerestory glow
    em_warm.quad((xL + 2.2, yE + 0.85, z1 - 2.0), (xM - 0.6, yR - 0.25, z1 - 2.0),
                 (xM - 0.6, yR - 0.25, z0 + 2.0), (xL + 2.2, yE + 0.85, z0 + 2.0), GLASS_ATRIUM, 1.02)
    em_warm.quad((xM + 0.6, yR - 0.25, z1 - 2.0), (xR - 2.2, yE + 0.85, z1 - 2.0),
                 (xR - 2.2, yE + 0.85, z0 + 2.0), (xM + 0.6, yR - 0.25, z0 + 2.0), GLASS_ATRIUM, 0.98)
    em_warm.box(at_cx, 10.45, -44.6, 19.6, 0.14, 0.30, STEEL_BRUSHED, 1.00)
    # Cool steel-cyan Atrium ridge & cornice accent lines (brushed steel by day -> crisp silver-cyan at night!)
    em_steel.box(xM, yR + 0.58, -0.5, 0.45, 0.35, at_d + 0.8, STEEL_BRUSHED, 1.04)
    for fz in (-41.95, 40.95):
        em_steel.box(at_cx, 29.25, fz, at_w + 0.6, 0.35, 0.22, STEEL_BRUSHED, 1.04)


def build_posco_tower(glass, steel, em_warm, em_steel, cx, cz, hx, hz, y_bot, y_top, n_bands, seed, has_beacons):
    """Build one POSCO steel-banded tower (East 151m / 30F or West 96m / 20F) with diagonal steel roof crown frame."""
    ch = 2.0
    # 1) Sleek silver-blue curtain-wall glass core
    glass.oct_prism(cx, cz, hx, hz, ch, y_bot, y_top - 11.0, GLASS_SILVER, 1.00, cap_top=True)

    # 2) Signature POSCO brushed stainless-steel horizontal ribbon banding every 2 floors
    shaft_h = (y_top - 11.0) - y_bot
    band_h = shaft_h / n_bands
    for i in range(n_bands):
        sy = y_bot + i * band_h
        is_mech = (i == n_bands // 2)
        if is_mech:
            steel.oct_prism(cx, cz, hx + 0.35, hz + 0.35, ch, sy, sy + band_h * 0.72, STEEL_DARK, 0.94, cap_top=False)
            steel.oct_prism(cx, cz, hx + 0.62, hz + 0.62, ch, sy + band_h * 0.72, sy + band_h * 0.90, STEEL_BRUSHED, 1.08, cap_top=False)
        else:
            steel.oct_prism(cx, cz, hx + 0.48, hz + 0.48, ch, sy, sy + 1.15, STEEL_BRUSHED, 1.06, cap_top=False)

        # Deterministic staggered corporate office night glow bands (seamless silver-blue glass by day!)
        if not is_mech and ((i * 5 + seed * 3) % 7 in (0, 1, 3, 5)):
            ly0 = sy + 1.55
            lyh = max(2.0, band_h - 2.3)
            seg_off = (((i * 7 + seed) % 5) - 2) * 2.2
            seg_w = hx * 1.15 + ((i * 3 + seed) % 3) * 2.4
            seg_w = min(seg_w, hx * 1.72)
            for side in (-1.0, 1.0):
                em_warm.box(cx + seg_off * 0.6 * side, ly0, cz + side * (hz + 0.10), seg_w, lyh, 0.14, GLASS_SILVER, 0.98)
            if (i + seed) % 2 == 0:
                sw_d = min(hz * 1.65, hz * 1.05 + ((i * 5) % 3) * 2.6)
                for side in (-1.0, 1.0):
                    em_warm.box(cx + side * (hx + 0.10), ly0, cz + seg_off * 0.5 * side, 0.14, lyh, sw_d, GLASS_DEEP, 0.96)

    # 3) Vertical structural brushed-steel corner columns & mid-face fins
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            steel.box(cx + sx * (hx - 0.6), y_bot, cz + sz * (hz - 0.6), 1.35, shaft_h + 1.0, 1.35, STEEL_BRUSHED, 1.04)
    for mx in (-hx * 0.45, hx * 0.45):
        for side in (-1.0, 1.0):
            steel.box(cx + mx, y_bot, cz + side * (hz + 0.25), 0.72, shaft_h, 0.72, STEEL_MEDIUM, 1.00)
    for mz in (-hz * 0.42, 0.0, hz * 0.42):
        for side in (-1.0, 1.0):
            steel.box(cx + side * (hx + 0.25), y_bot, cz + mz, 0.72, shaft_h, 0.72, STEEL_MEDIUM, 0.98)

    # 4) Sculptural Diagonal Steel-Truss Roof Crown Frame (y = y_top-11..y_top)
    yc0 = y_top - 11.0
    yc1 = y_top
    # Heavy stainless-steel crown cornice collar
    steel.oct_prism(cx, cz, hx + 0.80, hz + 0.80, ch, yc0 - 1.2, yc0 + 0.8, STEEL_BRUSHED, 1.08, cap_top=True)
    # Recessed dark mechanical penthouse core inside open crown frame
    steel.oct_prism(cx, cz, hx - 3.6, hz - 4.2, 1.6, yc0 + 0.8, yc1 - 2.6, STEEL_DARK, 0.94, cap_top=True)
    steel.oct_prism(cx, cz, hx - 3.4, hz - 4.0, 1.6, yc1 - 2.6, yc1 - 2.0, ROOF_MEMBRANE, 0.92, cap_top=True)

    # Open structural steel perimeter crown frame with bold diagonal bracing trusses on all 4 faces!
    c_hx, c_hz = hx + 0.35, hz + 0.35
    # Top steel perimeter ring beam at y = yc1
    steel.box(cx, yc1 - 1.0, cz - c_hz, c_hx * 2.0 + 0.8, 1.15, 0.95, STEEL_BRUSHED, 1.08)
    steel.box(cx, yc1 - 1.0, cz + c_hz, c_hx * 2.0 + 0.8, 1.15, 0.95, STEEL_BRUSHED, 1.08)
    steel.box(cx - c_hx, yc1 - 1.0, cz, 0.95, 1.15, c_hz * 2.0 + 0.8, STEEL_BRUSHED, 1.04)
    steel.box(cx + c_hx, yc1 - 1.0, cz, 0.95, 1.15, c_hz * 2.0 + 0.8, STEEL_BRUSHED, 1.06)
    # Corner vertical steel crown piers
    for sx in (-c_hx, c_hx):
        for sz in (-c_hz, c_hz):
            steel.box(cx + sx, yc0, cz + sz, 1.15, 11.0, 1.15, STEEL_BRUSHED, 1.06)
    # Diagonal V-truss steel braces along NNW (-Z) & SSE (+Z) crown faces
    for side in (-1.0, 1.0):
        fz = cz + side * c_hz
        steel.strut((cx - c_hx, yc0 + 0.4, fz), (cx, yc1 - 0.5, fz), 0.34, STEEL_BRUSHED, 1.06)
        steel.strut((cx + c_hx, yc0 + 0.4, fz), (cx, yc1 - 0.5, fz), 0.34, STEEL_BRUSHED, 1.06)
        # Glowing silver-cyan crown upper fascia & diagonal accent line (brushed steel by day!)
        em_steel.box(cx, yc1 - 0.55, fz + side * 0.52, c_hx * 2.0, 0.55, 0.22, STEEL_BRUSHED, 1.04)
        em_steel.box(cx, yc0 + 0.15, fz + side * 0.52, c_hx * 2.0, 0.42, 0.22, STEEL_BRUSHED, 1.02)
    # Diagonal V-truss steel braces along East (+X) & West (-X) crown faces
    for side in (-1.0, 1.0):
        fx = cx + side * c_hx
        steel.strut((fx, yc0 + 0.4, cz - c_hz), (fx, yc1 - 0.5, cz), 0.34, STEEL_BRUSHED, 1.04)
        steel.strut((fx, yc0 + 0.4, cz + c_hz), (fx, yc1 - 0.5, cz), 0.34, STEEL_BRUSHED, 1.04)
        em_steel.box(fx + side * 0.52, yc1 - 0.55, cz, 0.22, 0.55, c_hz * 2.0, STEEL_BRUSHED, 1.04)
        em_steel.box(fx + side * 0.52, yc0 + 0.15, cz, 0.22, 0.42, c_hz * 2.0, STEEL_BRUSHED, 1.02)

    # Diagonal skylight roof truss cross-members linking crown corners
    steel.strut((cx - c_hx, yc1 - 0.6, cz - c_hz), (cx + c_hx, yc1 - 0.6, cz + c_hz), 0.30, STEEL_MEDIUM, 1.04)
    steel.strut((cx - c_hx, yc1 - 0.6, cz + c_hz), (cx + c_hx, yc1 - 0.6, cz - c_hz), 0.30, STEEL_MEDIUM, 1.04)

    # Rooftop aviation obstruction beacons on tall East Tower (151m)
    if has_beacons:
        for sx in (-c_hx + 0.6, c_hx - 0.6):
            for sz in (-c_hz + 0.6, c_hz - 0.6):
                steel.box(cx + sx, yc1, cz + sz, 0.42, 2.2, 0.42, STEEL_MEDIUM, 1.00)
                em_warm.box(cx + sx, yc1 + 2.2, cz + sz, 0.72, 0.72, 0.72, EM_BEACON_RED, 1.10)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite  = BucketBuilder("Granite_Plaza",    roughness=0.84, metallic=0.04)
    glass    = BucketBuilder("Curtain_Glass",    roughness=0.13, metallic=0.45)
    steel    = BucketBuilder("POSCO_Steel",      roughness=0.25, metallic=0.72)
    em_warm  = BucketBuilder("Night_Glow_Warm",  roughness=0.26, metallic=0.08,
                             emissive_rgb=(1.00, 0.85, 0.62), emissive_strength=1.60)
    em_steel = BucketBuilder("Night_Glow_Steel", roughness=0.22, metallic=0.14,
                             emissive_rgb=(0.58, 0.86, 1.00), emissive_strength=1.75)

    build_plaza_and_atrium_podium(granite, glass, steel, em_warm, em_steel)
    # East Tower: 30F / 151m on +X (Samseong-ro/COEX side)
    build_posco_tower(glass, steel, em_warm, em_steel,
                      cx=29.0, cz=6.0, hx=15.4, hz=23.6, y_bot=27.5, y_top=151.0,
                      n_bands=15, seed=1, has_beacons=True)
    # West Tower: 20F / 96m on -X (Seolleung side)
    build_posco_tower(glass, steel, em_warm, em_steel,
                      cx=-31.0, cz=2.0, hx=15.4, hz=23.6, y_bot=27.5, y_top=96.0,
                      n_bands=9, seed=2, has_beacons=False)

    objs = [b.to_object() for b in (granite, glass, steel, em_warm, em_steel)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[posco-center] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[posco-center] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
