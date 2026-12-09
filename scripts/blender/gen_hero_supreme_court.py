"""
scripts/blender/gen_hero_supreme_court.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A32 Supreme Court of Korea Main Building (서초 대법원 본관, Seocho-gu Seocho-dong, 37.492355, 127.005296)
Zero-JS GLB Hero Asset (`public/models/heroes/supreme-court.glb`) loaded via A25 GLTFLoader pipeline (`far: false`).

Architecture (local Three.js frame rotated by ry = +0.36749 rad, matching OSM footprint c_4_16 #34 135.4x133.4m,
local +X along Seocho-daero ENE, local +Z facing SSE toward Seocho-daero ceremonial forecourt):
  - Stepped Ceremonial Granite Front Plaza & Rusticated Retaining Skirt (y = -7.5..+1.5m):
      Deep -7.5m dark-granite foundation skirt cleanly anchoring the entire 135x133m complex across the
      0.0..-6.7m W->SE HDEM slope with zero floating! Broad stepped pale-granite ceremonial front plaza
      (lx = -42..+42, lz = +18..+60) with grand axial entrance stairs, flanking stone balustrades, and subtle
      symmetrical landscaped lawn/boxwood parterres.
  - Symmetrical 6-Story Pale-Granite East & West Courtyard Wings (y = +1.0..+27.5m):
      Exact match to OSM #34's symmetrical U-courtyard flanking wings (lx = -67..-42.5 & +42.5..+67,
      lz = -52..+66.5) with signature 45-degree chamfered corner tips, rhythmic vertical pale-granite pilasters
      framing recessed bronze-tinted tall vertical windows, and crisp overhanging flat classical granite cornice.
  - Iconic 6-Story Recessed Grand Central Portico & Monumental Square Granite Colonnade (y = +1.4..+27.5m):
      Deeply recessed central ceremonial entrance hall (lx = -42.5..+42.5, lz = -4.4..+18.5) fronted by 8 giant
      square classical pale-granite columns with moulded plinth bases & capitals, deeply shadowed bronze-tinted
      vertical lobby curtain-wall glazing behind the colonnade, and dignified bronze entrance portal canopy.
  - Monumental 16-Story Central Civic Granite Tower & Rooftop Pavilion (y = +27.5..+74.0m):
      Symmetrical pale-granite upper tower rising above the central hall with strong classical vertical stone
      fins, recessed bronze-tinted tall windows, bold flat overhanging Korean civic granite cornice (y = 65..67.5m),
      and stepped central rooftop civic pavilion (y = 67.5..74.0m) echoing traditional Korean judicial dignity.
  - North Rear Grand Courtroom Wing & Bowed Apse (y = +1.0..+27.5m, lz = -66..-4.4):
      Exact match to OSM #34's rear courtroom annex with curved/faceted northern bay facing north.
  - Restrained Dignified Architectural Night Lighting (A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Zero daylight glow leak! Seamless pale-granite & bronze-glass daytime albedo transitions at night to
      restrained warm architectural uplighting inside the monumental 6-story central colonnade, recessed lobby
      glazing, and subtle dignified wash beneath the overhanging grand cornices & rooftop pavilion.

4 merged PBR meshes (4 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Civic       (roughness 0.84, metallic 0.03, non-emissive)
  2. Bronze_Glass        (roughness 0.16, metallic 0.40, non-emissive)
  3. Bronze_Trim         (roughness 0.34, metallic 0.62, non-emissive)
  4. Night_Glow_Colonnade(roughness 0.30, metallic 0.06, restrained warm colonnade & cornice glow, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_supreme_court.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "supreme-court.glb")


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


# ── Curated Korean Classical Civic Granite Palette ───────────────────────────
GRANITE_PALE   = 0xd6d2c9  # Signature Pocheon pale warm-ivory Korean civic granite
GRANITE_LIGHT  = 0xe5e1d8  # Sun-catching cornice, capitals & ceremonial stair treads
GRANITE_MID    = 0xbeb9af  # Recessed wall panels, pilasters & courtyard paving
GRANITE_SKIRT  = 0x7b7872  # Rusticated charcoal-stone retaining plinth (-7.5m skirt)
ROOF_STONE     = 0x8e8b85  # Flat gravel/concrete civic roof deck
LAWN_GREEN     = 0x456b46  # Formal manicured courtyard boxwood & lawn parterres

GLASS_BRONZE   = 0x463d35  # Recessed deep bronze-tinted architectural windows
GLASS_LOBBY    = 0x574c42  # Recessed 6-story portico bronze-tinted curtain wall

BRONZE_DARK    = 0x52453a  # Architectural anodized dark-bronze mullions & canopy
BRONZE_GOLD    = 0x8e795e  # Subtle satin-bronze trim & ceremonial flagpole masts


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
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def poly_prism(self, pts2d, y0, y1, hex_c, shade=1.0, cap_top=True):
        """Extrude a CCW 2D polygon [(x, z), ...] from y0 to y1."""
        n = len(pts2d)
        r0 = [(x, y0, z) for x, z in pts2d]
        r1 = [(x, y1, z) for x, z in pts2d]
        for i in range(n):
            j = (i + 1) % n
            dx = pts2d[j][0] - pts2d[i][0]
            dz = pts2d[j][1] - pts2d[i][1]
            # Subtle directional lighting based on outward normal
            L = math.hypot(dx, dz) or 1.0
            nx, nz = dz / L, -dx / L
            sh = shade * (0.94 + 0.08 * nz + 0.04 * nx)
            self.quad(r0[i], r0[j], r1[j], r1[i], hex_c, sh)
        if cap_top:
            cx = sum(p[0] for p in pts2d) / n
            cz = sum(p[1] for p in pts2d) / n
            c = hex_rgb(hex_c, shade * 1.05)
            ct = self._v((cx, y1, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in r1]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((ct, vs[i], vs[j]))
                except ValueError:
                    pass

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


def wing_poly(sign):
    """Exact chamfered OSM #34 East (+1) / West (-1) flanking wing polygon (CCW in (x, z) where +Z is front SSE)."""
    # Local wing spans x = sign*[42.5..67.4], z = [-52.0..+66.2] with iconic 45-deg chamfered front/rear inner tips
    pts = [
        (42.5,  51.4),
        (52.4,  54.4),
        (64.6,  66.2),
        (67.4,  63.4),
        (67.4, -49.4),
        (64.6, -52.2),
        (52.4, -40.2),
        (42.5, -36.8),
    ]
    if sign > 0:
        return pts
    return [(-x, z) for x, z in reversed(pts)]


def build_ceremonial_plaza_and_skirt(granite, bronze):
    """Rusticated -7.5m granite retaining skirt + stepped ceremonial front plaza & grand axial stairs."""
    # Deep foundation skirts under all main masses down to y = -7.5m (clears -6.7m SE HDEM drop with zero floating!)
    granite.box(0.0, -7.50, 7.0, 86.0, 8.60, 24.0, GRANITE_SKIRT, 0.92)       # Central block skirt
    granite.poly_prism(wing_poly(-1), -7.50, 1.10, GRANITE_SKIRT, 0.92)       # West wing skirt
    granite.poly_prism(wing_poly(+1), -7.50, 1.10, GRANITE_SKIRT, 0.92)       # East wing skirt
    granite.box(0.0, -7.50, -30.5, 47.0, 8.60, 52.0, GRANITE_SKIRT, 0.92)     # North courtroom skirt

    # Stepped Ceremonial Front Forecourt Plaza (lx = -42.5..+42.5, lz = +18.5..+56.0)
    # Lower forecourt retaining terrace (y = -7.5..+0.55m, cleanly clearing the central driveway grade!)
    granite.box(0.0, -7.50, 38.0, 86.0, 7.50, 38.0, GRANITE_SKIRT, 0.90)
    granite.box(0.0, 0.00, 38.0, 85.4, 0.55, 37.4, GRANITE_MID, 1.00)
    # Raised portico podium landing (lz = +18.5..+31.0, y = 0.55..+1.65m)
    granite.box(0.0, 0.55, 24.8, 84.8, 1.10, 12.6, GRANITE_PALE, 1.02)

    # Monumental Broad Ceremonial Granite Stairs descending from the grand portico to the forecourt (5 wide tiers)
    for s in range(5):
        granite.box(0.0, 0.55 + s * 0.22, 34.4 - s * 0.85, 50.0 - s * 0.8, 0.22, 1.05, GRANITE_LIGHT, 1.00 + s * 0.012)
    # Flanking granite cheek walls / ceremonial balustrades framing the grand stairs
    for sx in (-25.8, 25.8):
        granite.box(sx, 0.55, 32.8, 1.8, 1.65, 5.4, GRANITE_PALE, 1.02)
        granite.box(sx, 2.20, 32.8, 2.1, 0.28, 5.7, GRANITE_LIGHT, 1.06)

    # Secondary southern terrace stairs leading down toward the circular ceremonial driveway / Seocho-daero
    for s in range(5):
        granite.box(0.0, -2.2 + s * 0.55, 59.2 - s * 0.72, 38.0, 0.55, 1.0, GRANITE_LIGHT, 0.98 + s * 0.015)

    # Formal manicured courtyard lawn parterres flanking the ceremonial forecourt
    for sx in (-33.5, 33.5):
        granite.box(sx, 0.55, 44.5, 14.0, 0.45, 16.0, GRANITE_PALE, 0.98)
        granite.box(sx, 1.00, 44.5, 12.6, 0.35, 14.6, LAWN_GREEN, 1.02)

    # Three ceremonial Korean judicial flagpoles centered on the forecourt axis
    for fx in (-3.2, 0.0, 3.2):
        granite.box(fx, 0.55, 46.5, 1.1, 0.75, 1.1, GRANITE_LIGHT, 1.02)
        bronze.box(fx, 1.30, 46.5, 0.18, 13.5, 0.18, BRONZE_GOLD, 1.06)


def build_symmetrical_wings_and_courtroom(granite, glass, bronze):
    """Symmetrical 6-story East & West granite wings + North Grand Courtroom pavilion matching OSM #34."""
    y0, y_eave = 1.10, 26.80

    # 1) East & West 6-Story Pale-Granite Wings (matching exact chamfered OSM #34 plan!)
    for sign in (-1, 1):
        poly = wing_poly(sign)
        granite.poly_prism(poly, y0, y_eave, GRANITE_PALE, 1.00, cap_top=True)
        # Rusticated lower 1F granite base band
        granite.poly_prism(poly, y0, y0 + 3.8, GRANITE_MID, 0.96, cap_top=False)
        # Classical flat overhanging granite cornice (y = 26.2..28.2m)
        cx_wing = sign * 55.0
        granite.box(cx_wing, 26.20, 6.5, 26.4, 1.50, 102.0, GRANITE_LIGHT, 1.06)
        granite.box(cx_wing, 27.70, 6.5, 25.0, 0.75, 98.0, ROOF_STONE, 0.94)

        # Recessed bronze-tinted tall vertical window bays + pale-granite pilasters along inner & outer faces!
        inner_x = sign * 42.38
        outer_x = sign * 67.52
        # Inner courtyard-facing windows (facing the central ceremonial plaza, lz = +20..+50 & rear -35..-6)
        for wz in (24.0, 31.0, 38.0, 45.0, -11.0, -19.0, -27.0):
            glass.box(inner_x, 5.4, wz, 0.28, 18.8, 4.2, GLASS_BRONZE, 0.98)
            bronze.box(inner_x, 5.4, wz, 0.36, 18.8, 0.24, BRONZE_DARK, 0.96)
        for ty in (10.0, 14.6, 19.2):
            bronze.box(inner_x, ty, 34.5, 0.36, 0.34, 26.0, BRONZE_DARK, 0.96)
            bronze.box(inner_x, ty, -19.0, 0.36, 0.34, 21.0, BRONZE_DARK, 0.96)
        # Outer East & West facade rhythmic vertical window bays
        for wz in (-42.0, -32.0, -22.0, -12.0, -2.0, 8.0, 18.0, 28.0, 38.0, 48.0, 56.0):
            glass.box(outer_x, 5.4, wz, 0.28, 18.8, 4.6, GLASS_BRONZE, 0.96)
            granite.box(outer_x + sign * 0.35, 4.8, wz + 5.0, 0.85, 21.4, 1.5, GRANITE_LIGHT, 1.02)
        for ty in (10.0, 14.6, 19.2):
            bronze.box(outer_x, ty, 7.0, 0.36, 0.34, 102.0, BRONZE_DARK, 0.96)
        # Southern chamfered end-wing tall bronze window trio
        glass.box(sign * 58.6, 5.4, 60.4, 0.28, 18.8, 4.8, GLASS_BRONZE, 1.00)

    # 2) North Rear Grand Courtroom Pavilion & Bowed Apse (lx = -23..+23, lz = -66..-4.4)
    granite.box(0.0, y0, -30.4, 46.2, 25.7, 52.0, GRANITE_PALE, 0.98)
    granite.box(0.0, 26.2, -30.4, 47.6, 1.5, 53.4, GRANITE_LIGHT, 1.05)
    granite.box(0.0, 27.7, -30.4, 44.0, 0.7, 49.0, ROOF_STONE, 0.94)
    # Bowed semicircular/faceted northern courtroom bay matching OSM #34 (lz = -54..-66.4)
    apse_pts = [
        (-12.2, -54.5), (-12.2, -62.5), (-8.5, -65.4), (-3.0, -66.4),
        (3.0, -66.4), (8.5, -65.4), (12.2, -62.5), (12.2, -54.5),
    ]
    granite.poly_prism(apse_pts, -7.50, 26.80, GRANITE_PALE, 0.97, cap_top=True)
    granite.poly_prism(apse_pts, 26.20, 27.70, GRANITE_LIGHT, 1.04, cap_top=True)
    # Tall courtroom clerestory bronze windows along East & West sides of the North Wing
    for side in (-1.0, 1.0):
        for wz in (-16.0, -26.0, -36.0, -46.0):
            glass.box(side * 23.22, 6.2, wz, 0.28, 17.5, 5.2, GLASS_BRONZE, 0.96)


def build_central_portico_and_tower(granite, glass, bronze, em_col):
    """Iconic 6-story recessed grand central portico with square granite colonnade + 16-story civic tower & rooftop pavilion."""
    # ── 1) Central Hall Base & Deeply Recessed 6-Story Grand Portico (y = 1.5..28.0m) ──
    # Recessed inner lobby block (set back 6.8m behind the monumental colonnade line at lz = +18.5!)
    granite.box(0.0, 1.50, 3.6, 85.0, 26.5, 16.0, GRANITE_PALE, 1.00)
    # Deeply recessed bronze-tinted grand portico curtain-wall glazing (lx = -31..+31, lz = +11.8)
    glass.box(0.0, 1.80, 11.85, 62.0, 23.2, 0.45, GLASS_LOBBY, 0.96)
    # Bronze vertical mullions & horizontal transoms across recessed lobby wall
    for mx in (-24.0, -16.0, -8.0, 0.0, 8.0, 16.0, 24.0):
        bronze.box(mx, 1.80, 12.15, 0.42, 23.2, 0.48, BRONZE_DARK, 0.98)
    for my in (6.5, 11.5, 16.5, 21.5):
        bronze.box(0.0, my, 12.15, 62.0, 0.36, 0.48, BRONZE_DARK, 0.98)
    # Dignified dark-bronze ceremonial entrance portal canopy at ground level
    bronze.box(0.0, 6.20, 14.5, 18.0, 0.52, 5.4, BRONZE_DARK, 1.02, cap_bot=True)
    bronze.box(0.0, 6.72, 14.5, 16.8, 0.16, 4.4, BRONZE_GOLD, 1.05)

    # Solid flanking granite end-piers framing the recessed 6-story portico (lx = ±34..±42.5)
    for sx in (-38.2, 38.2):
        granite.box(sx, 1.50, 14.8, 8.6, 26.5, 7.6, GRANITE_PALE, 1.02)
        glass.box(sx, 5.6, 18.72, 3.4, 18.0, 0.25, GLASS_BRONZE, 0.96)

    # ICONIC 6-STORY MONUMENTAL SQUARE GRANITE COLONNADE (8 giant square piers at lz = +17.8!)
    col_xs = (-28.0, -20.0, -12.0, -4.0, 4.0, 12.0, 20.0, 28.0)
    for cx in col_xs:
        # Moulded square granite plinth base
        granite.box(cx, 1.50, 17.8, 2.75, 1.40, 2.75, GRANITE_MID, 0.98)
        # Towering 6-story square pale-granite shaft
        granite.box(cx, 2.90, 17.8, 2.15, 21.40, 2.15, GRANITE_LIGHT, 1.03)
        # Classical stepped square granite capital
        granite.box(cx, 24.30, 17.8, 2.65, 0.95, 2.65, GRANITE_LIGHT, 1.06)

    # Monumental Deep Portico Entablature & Overhanging Granite Cornice spanning over the colonnade (y = 25.2..28.6m)
    granite.box(0.0, 25.25, 15.2, 85.4, 2.35, 8.0, GRANITE_PALE, 1.02, cap_bot=True)
    granite.box(0.0, 27.60, 15.4, 86.8, 1.10, 9.0, GRANITE_LIGHT, 1.07, cap_bot=True)

    # ── 2) Monumental 16-Story Symmetrical Central Granite Tower (y = 28.6..67.5m) ──
    # Main tower granite core (lx = -35..+35, lz = -4.2..+17.2)
    granite.box(0.0, 28.60, 6.5, 70.0, 36.8, 21.4, GRANITE_PALE, 1.00)
    # Recessed bronze-tinted tall vertical window bays across the front (+Z) & rear (-Z) tower faces!
    for side in (-1.0, 1.0):
        fz = 6.5 + side * 10.82
        # Continuous recessed vertical bronze window columns separated by monumental granite fins
        for wx in (-27.0, -21.0, -15.0, -9.0, -3.0, 3.0, 9.0, 15.0, 21.0, 27.0):
            glass.box(wx, 31.4, fz, 3.3, 31.2, 0.28, GLASS_BRONZE, 0.98)
        # Continuous horizontal bronze floor spandrels tucked behind the projecting granite pilasters
        for ty in (36.6, 41.8, 47.0, 52.2, 57.4):
            bronze.box(0.0, ty, fz + side * 0.08, 57.6, 0.52, 0.24, BRONZE_DARK, 0.98)
        # Bold projecting pale-granite vertical pilasters between window bays
        for px in (-30.0, -24.0, -18.0, -12.0, -6.0, 0.0, 6.0, 12.0, 18.0, 24.0, 30.0):
            granite.box(px, 28.6, fz + side * 0.45, 1.45, 36.8, 1.05, GRANITE_LIGHT, 1.03)
    # Side (+X/-X) tower vertical window slots & corner piers
    for side in (-1.0, 1.0):
        fx = side * 35.12
        for wz in (1.5, 6.5, 11.5):
            glass.box(fx, 31.4, wz, 0.28, 31.2, 3.2, GLASS_BRONZE, 0.95)
        for pz in (-2.5, 4.0, 9.0, 15.5):
            granite.box(fx + side * 0.35, 28.6, pz, 0.95, 36.8, 1.6, GRANITE_LIGHT, 1.00)

    # ── 3) Iconic Flat Overhanging Korean Civic Granite Cornice & Central Rooftop Pavilion (y = 65.4..74.5m) ──
    # Heavy 2-tier classical flat overhanging granite cornice crowning the 16-story tower
    granite.box(0.0, 65.40, 6.5, 72.8, 1.50, 23.6, GRANITE_PALE, 1.03, cap_bot=True)
    granite.box(0.0, 66.90, 6.5, 75.4, 1.35, 25.4, GRANITE_LIGHT, 1.08, cap_bot=True)
    granite.box(0.0, 68.25, 6.5, 71.0, 0.55, 21.8, ROOF_STONE, 0.94)

    # Stepped Central Rooftop Civic Pavilion (traditional Korean judicial crown silhouette!)
    granite.box(0.0, 68.80, 6.5, 38.0, 4.40, 14.8, GRANITE_PALE, 1.02)
    # Recessed bronze rooftop pavilion louver colonnade
    for side in (-1.0, 1.0):
        bronze.box(0.0, 69.60, 6.5 + side * 7.52, 32.0, 2.80, 0.25, BRONZE_DARK, 0.98)
        for px in (-14.0, -7.0, 0.0, 7.0, 14.0):
            granite.box(px, 68.80, 6.5 + side * 7.65, 1.35, 4.40, 0.65, GRANITE_LIGHT, 1.04)
    # Flat overhanging rooftop pavilion cap cornice (reaches y = 74.4m!)
    granite.box(0.0, 73.20, 6.5, 41.6, 1.20, 17.6, GRANITE_LIGHT, 1.08, cap_bot=True)

    # ── 4) Restrained Dignified Warm Night Colonnade Uplighting (ZERO daylight glow leak!) ──
    # All albedo colors match pale granite or bronze lobby glass by day (emissive=0 at noon),
    # illuminating with restrained warm architectural uplighting at night!
    # a) Recessed 6-story portico lobby warm glow strips behind the square granite colonnade
    for lx in (-24.0, -16.0, -8.0, 0.0, 8.0, 16.0, 24.0):
        em_col.box(lx, 3.2, 12.18, 5.2, 19.6, 0.14, GLASS_LOBBY, 0.96)
    # b) Subtle warm uplight wash on the inner back faces of the 8 monumental square colonnade piers
    for cx in col_xs:
        em_col.box(cx, 3.2, 16.65, 1.65, 20.6, 0.12, GRANITE_LIGHT, 1.00)
    # c) Restrained warm soffit wash tucked underneath the grand portico cornice & high tower cornice
    em_col.box(0.0, 25.10, 15.2, 62.0, 0.16, 1.2, GRANITE_PALE, 1.00, cap_top=False, cap_bot=True)
    em_col.box(0.0, 66.75, 18.6, 68.0, 0.35, 0.22, GRANITE_LIGHT, 1.02)
    em_col.box(0.0, 66.75, -5.6, 68.0, 0.35, 0.22, GRANITE_LIGHT, 1.00)
    # d) Subtle warm glow behind the rooftop civic pavilion colonnade
    for side in (-1.0, 1.0):
        em_col.box(0.0, 70.0, 6.5 + side * 7.58, 28.0, 1.9, 0.12, BRONZE_DARK, 0.98)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("Granite_Civic",        roughness=0.84, metallic=0.03)
    glass   = BucketBuilder("Bronze_Glass",         roughness=0.16, metallic=0.40)
    bronze  = BucketBuilder("Bronze_Trim",          roughness=0.34, metallic=0.62)
    em_col  = BucketBuilder("Night_Glow_Colonnade", roughness=0.30, metallic=0.06,
                            emissive_rgb=(1.00, 0.84, 0.56), emissive_strength=1.25)

    build_ceremonial_plaza_and_skirt(granite, bronze)
    build_symmetrical_wings_and_courtroom(granite, glass, bronze)
    build_central_portico_and_tower(granite, glass, bronze, em_col)

    objs = [b.to_object() for b in (granite, glass, bronze, em_col)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[supreme-court] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[supreme-court] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
