"""
scripts/blender/gen_hero_hyeonchungtap.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A36 Seoul National Cemetery Memorial Tower & Memorial Arcade (국립서울현충원 현충탑 & 충혼당,
Dongjak-gu Dongjak-dong, 37.500865, 126.972732)
Dongjak-gu's FIRST Zero-JS GLB Hero Asset (`public/models/heroes/hyeonchungtap.glb`) loaded via A25 GLTFLoader,
paired with `farShapes["hyeonchungtap"]` in `public/data/landmarks-meta.json` (`far: true`) for Han River south-bank LOD.

Architecture (local Three.js frame rotated by ry = -0.640 rad matching exact 55-vertex OSM footprint c_-1_14 #18;
local -Z faces NNE along the real ceremonial axis toward Hyeonchungmun Gate #19 & the Han River;
local +Z faces SSW rear hillside clearing road R#45 at z = +20.4 m; local +-X spans the symmetrical 54 m crescent wings):
  - Deep -5.5 m Granite Retaining Plinth Skirt & Stepped Axial Ceremonial Plaza (참배광장, y = -5.5..+2.4 m):
      Cleanly grounds the full memorial sanctuary and stepped 3-tier granite approach plaza across the
      [-1.50..+1.30] m hillside slope with zero floating edges, broad central ceremonial stairs, respectful low
      granite balustrades (난간), and flanking dark-granite & bronze memorial inscription tablet walls.
  - Iconic 43 m Sweeping White-Granite Memorial Tower (현충탑, y = +2.4..+43.0 m):
      Elevated octagonal/cruciform sanctuary drum podium (with 4-direction recessed guardian portals) crowned by
      soaring concave-curved twin white-granite wing pylons sweeping gracefully skyward to 43.0 m, perpendicular
      cruciform stabilizer fins, and a fluted central obelisk spire bearing a sculpted gilded-bronze national crest.
  - Bronze Ceremonial Incense Altar & Eternal Flame (오석 제단 · 청동 향로 · 성화대, Z = -12.6 m):
      Polished black-granite (오석) altar dais on the upper ceremonial terrace, flanked by twin bronze tripod
      incense burners and a central sculpted bronze cauldron holding a warm eternal flame.
  - Symmetric Embracing Granite Colonnade Arc & Wing Pavilions (충혼당 / 위패봉안관, Z = -16.5..+17.2 m):
      Sweeping semicircular white-granite colonnade wrapping behind the tower (matching OSM #18's exact 55-vertex
      horseshoe plan!) with 14 monumental square granite piers, cantilevered flat stone cornice overhang, dark
      recessed memorial-tablet gallery wall, and twin forward-facing granite wing pavilions at X = +-23.2 m.
  - Dignified Architectural Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm-white monumental uplighting along the soaring concave twin wing pylons, central obelisk ribs, and
      colonnade gallery soffits (`Night_Glow_Uplight`), paired with a warm amber eternal flame & low ceremonial
      plaza balustrade lanterns (`Night_Glow_Flame`). Zero daytime glow leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_White      (roughness 0.74, metallic 0.04, non-emissive)
  2. Granite_Plinth     (roughness 0.84, metallic 0.03, non-emissive)
  3. Bronze_Memorial    (roughness 0.32, metallic 0.78, non-emissive)
  4. Night_Glow_Uplight (roughness 0.30, metallic 0.06, dignified warm-white tower/colonnade uplighting, TOD-modulated)
  5. Night_Glow_Flame   (roughness 0.22, metallic 0.10, warm amber altar eternal flame & plaza lanterns, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_hyeonchungtap.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "hyeonchungtap.glb")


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


# ── Curated Seoul National Cemetery Memorial Palette ─────────────────────────
GRANITE_PURE   = 0xebe9e3  # Gleaming honed Korean white granite (43m tower wings)
GRANITE_WARM   = 0xdedad1  # Warm pale granite sanctuary drum & colonnade piers
GRANITE_CORN   = 0xf1efe9  # Crisp pale granite cornice & balustrade capstones
GRANITE_PLAZA  = 0xc7c3ba  # Ceremonial granite plaza pavers & axial staircases
GRANITE_MID    = 0xa8a59d  # Sub-terrace retaining granite walls
GRANITE_SKIRT  = 0x717274  # Deep -5.5m rusticated hillside retaining plinth skirt
OSEOK_BLACK    = 0x2b2d31  # Polished Korean black granite (오석) altar & tablet panels
SANCTUARY_DARK = 0x3b3e44  # Recessed memorial gallery shadow backing wall
GARDEN_PINE    = 0x2f5338  # Flanking evergreen ceremonial lawn/hedge border

BRONZE_PATINA  = 0x6b563c  # Dignified aged architectural bronze (incense burners, trim)
BRONZE_GOLD    = 0xb89652  # Burnished gilded bronze (national crest & flame vessel)
FLAME_DAY      = 0xc98a42  # Subtle warm bronze-amber flame core (blends cleanly at noon)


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
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.94)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.06)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def rot_box(self, cx, y0, cz, w, h, d, ang, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Box rotated around local Y by ang (rad)."""
        ca, sa = math.cos(ang), math.sin(ang)
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        corners = [(-hx, hz), (hx, hz), (hx, -hz), (-hx, -hz)]
        b_ring = [(cx + u * ca - v * sa, y0, cz + u * sa + v * ca) for u, v in corners]
        t_ring = [(cx + u * ca - v * sa, y1, cz + u * sa + v * ca) for u, v in corners]
        shades = (1.00, 0.95, 0.91, 0.93)
        for i in range(4):
            j = (i + 1) % 4
            self.quad(b_ring[i], b_ring[j], t_ring[j], t_ring[i], hex_c, shade * shades[i])
        if cap_top:
            self.quad(t_ring[0], t_ring[1], t_ring[2], t_ring[3], hex_c, shade * 1.06)
        if cap_bot:
            self.quad(b_ring[3], b_ring[2], b_ring[1], b_ring[0], hex_c, shade * 0.78)

    def loft_rings(self, rings, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        """Loft a sequence of equal-length 3D rings (CCW viewed from above)."""
        n = len(rings[0])
        for k in range(len(rings) - 1):
            r0, r1 = rings[k], rings[k + 1]
            t_sh = 0.94 + 0.12 * (k / max(1, len(rings) - 1))
            for i in range(n):
                j = (i + 1) % n
                f_sh = 0.90 + 0.12 * math.cos((i / n) * math.tau - 0.5)
                self.quad(r0[i], r0[j], r1[j], r1[i], hex_c, shade * t_sh * f_sh, smooth=smooth)
        if cap_top:
            top = rings[-1]
            cx = sum(p[0] for p in top) / n
            cy = sum(p[1] for p in top) / n
            cz = sum(p[2] for p in top) / n
            c = hex_rgb(hex_c, shade * 1.08)
            ct = self._v((cx, cy, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in top]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((ct, vs[i], vs[j]))
                except ValueError:
                    pass
        if cap_bot:
            bot = rings[0]
            cx = sum(p[0] for p in bot) / n
            cy = sum(p[1] for p in bot) / n
            cz = sum(p[2] for p in bot) / n
            c = hex_rgb(hex_c, shade * 0.78)
            ct = self._v((cx, cy, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in bot]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((ct, vs[j], vs[i]))
                except ValueError:
                    pass

    def cylinder(self, cx, cz, r0, r1, y0, y1, segs, hex_c, shade=1.0, cap_top=True, smooth=True):
        ring0, ring1 = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            ring0.append((cx + ca * r0, y0, cz + sa * r0))
            ring1.append((cx + ca * r1, y1, cz + sa * r1))
        self.loft_rings([ring0, ring1], hex_c, shade, cap_top=cap_top, smooth=smooth)

    def arc_wall(self, cx, cz, r_in, r_out, a0, a1, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Build a clean curved granite/cornice arc segment sweeping angle a0 -> a1 (rad, 0=+X, pi/2=+Z)."""
        for i in range(segs):
            t0 = a0 + (a1 - a0) * (i / segs)
            t1 = a0 + (a1 - a0) * ((i + 1) / segs)
            c0, s0 = math.cos(t0), math.sin(t0)
            c1, s1 = math.cos(t1), math.sin(t1)
            # Outer arc face
            po0 = (cx + c0 * r_out, y0, cz + s0 * r_out)
            po1 = (cx + c1 * r_out, y0, cz + s1 * r_out)
            po2 = (cx + c1 * r_out, y1, cz + s1 * r_out)
            po3 = (cx + c0 * r_out, y1, cz + s0 * r_out)
            # Inner arc face
            pi0 = (cx + c0 * r_in, y0, cz + s0 * r_in)
            pi1 = (cx + c1 * r_in, y0, cz + s1 * r_in)
            pi2 = (cx + c1 * r_in, y1, cz + s1 * r_in)
            pi3 = (cx + c0 * r_in, y1, cz + s0 * r_in)
            sh = 0.92 + 0.10 * math.sin((t0 + t1) * 0.5)
            # Note winding for outward normals when a1 > a0 (CCW in (x,z)? No: +X to +Z is CW in standard XZ,
            # wait: cross((po1-po0), (po2-po1)): (dx,0,dz) x (0,dy,0) = (-dz*dy, 0, dx*dy).
            # For t0->t1 increasing, dx=-sin, dz=+cos -> cross = (-cos, 0, -sin) which points INWARD!
            # So outward normal uses (po1, po0, po3, po2) when a1 > a0!
            self.quad(po1, po0, po3, po2, hex_c, shade * sh, smooth=True)
            self.quad(pi0, pi1, pi2, pi3, hex_c, shade * (sh * 0.92), smooth=True)
            if cap_top:
                self.quad(pi3, pi2, po2, po3, hex_c, shade * 1.06)
            if cap_bot:
                self.quad(po0, po1, pi1, pi0, hex_c, shade * 0.78)
            if i == 0:
                self.quad(po0, pi0, pi3, po3, hex_c, shade * 0.94)
            if i == segs - 1:
                self.quad(pi1, po1, po2, pi2, hex_c, shade * 0.94)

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


def build_plaza_and_plinth(white, plinth, bronze, em_flame):
    """Deep -5.5m hillside granite retaining skirt & 3-tier axial ceremonial plaza (참배광장)."""
    # ── 1. UPPER SANCTUARY SEMICIRCULAR GRANITE TERRACE & -5.5m SKIRT (matching OSM #18) ──
    # Semicircular rear terrace under tower & colonnade (radius 22.8m, centered at (0, -4.5) -> Z up to +18.3m)
    plinth.arc_wall(0.0, -4.5, 0.2, 22.8, -0.25, math.pi + 0.25, -5.50, 2.95, 16, GRANITE_SKIRT, 0.94, cap_top=False)
    plinth.arc_wall(0.0, -4.5, 0.2, 22.6, -0.25, math.pi + 0.25,  2.95, 3.25, 16, GRANITE_PLAZA, 1.03, cap_top=True)

    # Central sanctuary terrace slab & flanking forward wing plinths (X[-27.2..27.2], Z[-18.0..-2.0])
    plinth.box(0.0, -5.50, -9.5, 48.0, 8.45, 16.5, GRANITE_SKIRT, 0.93, cap_top=False)
    plinth.box(0.0,  2.95, -9.5, 47.6, 0.30, 16.2, GRANITE_PLAZA, 1.04)

    # ── 2. STEPPED AXIAL CEREMONIAL PLAZA (참배광장, Z = -17.5..-37.2 m, facing NNE Hyeonchungmun) ──
    # Raised cleanly above the [-1.50..+1.30]m NW->SE hillside grade so zero terrain ever bleeds through!
    # Tier 2 Mid-Ceremonial Terrace (Z = -17.5..-27.5m, y = -5.5..+2.35m)
    plinth.box(0.0, -5.50, -22.5, 41.0, 7.60, 10.2, GRANITE_SKIRT, 0.94, cap_top=False)
    plinth.box(0.0,  2.10, -22.5, 40.6, 0.25, 10.0, GRANITE_PLAZA, 1.02)
    # Tier 1 Lower Approach Forecourt (Z = -27.5..-37.2m, y = -5.5..+1.55m — clears +1.30m NW grade!)
    plinth.box(0.0, -5.50, -32.4, 34.0, 6.85, 9.8, GRANITE_SKIRT, 0.93, cap_top=False)
    plinth.box(0.0,  1.35, -32.4, 33.6, 0.20, 9.6, GRANITE_PLAZA, 1.01)

    # Broad axial ceremonial granite staircases connecting the 3 plaza tiers & stepping into forecourt grade
    for s in range(4):
        plinth.box(0.0, 2.35 + s * 0.225, -18.6 + s * 0.48, 16.4, 0.23, 0.54, GRANITE_CORN, 1.03)
    for s in range(4):
        plinth.box(0.0, 1.55 + s * 0.20,  -28.6 + s * 0.48, 18.0, 0.21, 0.54, GRANITE_CORN, 1.02)
    for s in range(6):
        plinth.box(0.0, -0.25 + s * 0.30, -39.6 + s * 0.46, 18.6, 0.31, 0.52, GRANITE_PLAZA, 1.00)

    # Respectful low stepped granite balustrades & bronze/amber plaza approach lanterns
    for sx in (-1.0, 1.0):
        # Upper terrace side balustrades
        white.box(sx * 19.6, 2.35, -22.5, 0.95, 1.05, 9.4, GRANITE_WARM, 1.00)
        white.box(sx * 19.6, 3.40, -22.5, 1.15, 0.22, 9.6, GRANITE_CORN, 1.06)
        # Lower forecourt side balustrades
        white.box(sx * 16.2, 1.55, -32.4, 0.90, 1.00, 9.0, GRANITE_WARM, 0.99)
        white.box(sx * 16.2, 2.55, -32.4, 1.10, 0.20, 9.2, GRANITE_CORN, 1.05)

        # Flanking ceremonial memorial inscription tablet walls (헌시비 / 추모 부조벽) at Z = -21.2m
        white.box(sx * 14.5, 2.35, -21.2, 6.2, 3.60, 1.35, GRANITE_WARM, 1.01)
        white.box(sx * 14.5, 5.95, -21.2, 6.6, 0.32, 1.60, GRANITE_CORN, 1.06)
        plinth.box(sx * 14.5, 2.95, -21.92, 5.0, 2.50, 0.14, OSEOK_BLACK, 0.96)
        bronze.box(sx * 14.5, 2.80, -21.96, 5.2, 0.18, 0.18, BRONZE_GOLD, 1.04)
        bronze.box(sx * 14.5, 5.45, -21.96, 5.2, 0.18, 0.18, BRONZE_GOLD, 1.04)

        # Low stone pedestal ceremonial bollard lanterns flanking the axial stairs (day bronze -> warm amber night)
        for lx, ly, lz in ((9.8, 3.25, -16.8), (10.6, 2.35, -26.8), (10.8, 1.55, -36.5)):
            white.box(sx * lx, ly, lz, 0.88, 1.15, 0.88, GRANITE_WARM, 1.00)
            bronze.box(sx * lx, ly + 1.15, lz, 0.72, 0.20, 0.72, BRONZE_PATINA, 0.98)
            em_flame.box(sx * lx, ly + 1.35, lz, 0.50, 0.56, 0.50, FLAME_DAY, 1.04)
            bronze.box(sx * lx, ly + 1.91, lz, 0.76, 0.22, 0.76, BRONZE_PATINA, 1.02)

        # Flanking evergreen memorial border hedges beside lower forecourt
        plinth.box(sx * 18.8, 1.35, -32.4, 3.4, 0.90, 9.2, GARDEN_PINE, 0.98)


def build_ceremonial_altar(white, plinth, bronze, em_flame):
    """Polished black-granite (오석) altar dais, twin bronze incense burners & eternal flame cauldron (Z = -12.6m)."""
    zc = -12.6
    # 2-step white-granite ceremonial altar dais
    white.box(0.0, 3.25, zc, 11.4, 0.32, 5.8, GRANITE_CORN, 1.04)
    white.box(0.0, 3.57, zc,  9.4, 0.30, 4.4, GRANITE_PURE, 1.06)
    # Polished black-granite (오석) ceremonial altar slab
    plinth.box(0.0, 3.87, zc, 5.6, 0.96, 1.9, OSEOK_BLACK, 0.98)
    bronze.box(0.0, 4.83, zc, 5.8, 0.14, 2.0, BRONZE_GOLD, 1.04)

    # Central raised bronze eternal-flame cauldron (성화대) directly behind altar slab (Z = -10.2m)
    white.cylinder(0.0, -10.2, 1.65, 1.40, 3.25, 4.10, 8, GRANITE_WARM, 1.02)
    bronze.cylinder(0.0, -10.2, 0.95, 1.35, 4.10, 5.00, 10, BRONZE_PATINA, 1.02)
    bronze.cylinder(0.0, -10.2, 1.42, 1.32, 5.00, 5.27, 10, BRONZE_GOLD, 1.08)
    # Sculpted tapering eternal flame (burnished amber-gold by day -> radiant warm flame at night)
    flame_rings = []
    for k in range(5):
        t = k / 4.0
        r = 0.76 * math.sin(math.pi * (0.18 + 0.72 * (1.0 - t))) * (1.0 - 0.85 * t) + 0.08
        y = 5.23 + t * 2.25
        ring = [(math.cos(i / 6 * math.tau) * r, y, -10.2 + math.sin(i / 6 * math.tau) * r) for i in range(6)]
        flame_rings.append(ring)
    em_flame.loft_rings(flame_rings, FLAME_DAY, 1.12, cap_top=True, smooth=True)

    # Twin flanking bronze tripod incense burners (청동 향로)
    for sx in (-3.6, 3.6):
        plinth.box(sx, 3.57, zc - 0.1, 1.25, 0.55, 1.25, OSEOK_BLACK, 0.96)
        bronze.cylinder(sx, zc - 0.1, 0.36, 0.62, 4.12, 5.00, 8, BRONZE_PATINA, 1.00)
        bronze.cylinder(sx, zc - 0.1, 0.66, 0.56, 5.00, 5.21, 8, BRONZE_GOLD, 1.06)


def build_memorial_tower(white, plinth, bronze, em_up):
    """
    Iconic 43.0 m tall sweeping white-granite Memorial Tower (현충탑, centered at X = 0, Z = 0.0 m):
      - Battered octagonal/cruciform granite sanctuary drum podium (y = 2.5..8.4 m) with 4-direction portals
      - Twin soaring concave-curved white-granite wing pylons sweeping gracefully from x = +-10.0m -> +-3.6m up to y = 43.0m
      - Perpendicular N/S cruciform stabilizer granite fins (y = 8.0..37.5 m) honoring Hyeonchungtap's 十-plan
      - Fluted central obelisk core with gilded-bronze crest medallion & dignified warm-white night uplighting
    """
    zc = 0.0

    # ── 1. SANCTUARY DRUM PODIUM & CRUCIFORM GUARDIAN PORTALS (y = 3.25..9.4 m) ──
    white.cylinder(0.0, zc, 11.4, 10.6, 3.25, 4.65, 12, GRANITE_WARM, 1.02)
    white.cylinder(0.0, zc, 10.2,  9.4, 4.65, 8.70, 12, GRANITE_PURE, 1.04)
    white.cylinder(0.0, zc,  9.8,  9.6, 8.70, 9.45, 12, GRANITE_CORN, 1.08)
    # Recessed dark sanctuary portal facing NNE (-Z toward altar) with bronze threshold frame
    plinth.box(0.0, 3.55, zc - 9.45, 5.4, 4.80, 1.2, SANCTUARY_DARK, 0.90)
    bronze.box(0.0, 3.55, zc - 9.95, 5.8, 0.35, 0.45, BRONZE_GOLD, 1.04)
    bronze.box(0.0, 8.10, zc - 9.95, 5.8, 0.45, 0.45, BRONZE_GOLD, 1.06)
    for sx in (-2.75, 2.75):
        bronze.box(sx, 3.55, zc - 9.95, 0.36, 4.80, 0.45, BRONZE_PATINA, 1.00)
    # Warm portal lintel uplight inside recessed sanctuary niche
    em_up.box(0.0, 7.70, zc - 9.75, 4.6, 0.38, 0.30, GRANITE_CORN, 1.04)

    # ── 2. TWIN SOARING CONCAVE-CURVED WHITE-GRANITE WING PYLONS (y = 8.2..43.0 m) ──
    # Smooth 11-segment concave parabolic sweep: wide grounded haunches curving gracefully skyward!
    n_seg = 11
    for side in (-1.0, 1.0):
        rings = []
        for k in range(n_seg + 1):
            t = k / n_seg
            y = 8.2 + t * (43.0 - 8.2)  # 8.2 m -> 43.0 m pinnacle!
            # Concave parabolic inward sweep: starts wide at base, sweeps sharply inward then soars vertically
            curve = (1.0 - t) ** 1.85
            x_in  = side * (2.65 + 3.20 * curve)
            x_out = side * (3.70 + 6.90 * curve)
            # Sweeping chord depth tapers cleanly from 7.6m at base -> 2.1m at pinnacle
            hz_out = 1.05 + 2.75 * ((1.0 - t) ** 1.35)
            hz_in  = 0.85 + 2.10 * ((1.0 - t) ** 1.35)
            # Subtle backward rake toward +Z for sculpted dynamism
            z_off = zc + 0.55 * (t ** 1.3)
            # 6-point beveled airfoil cross-section (CCW from above)
            xa, xb = (x_in, x_out) if side > 0 else (x_out, x_in)
            ha, hb = (hz_in, hz_out) if side > 0 else (hz_out, hz_in)
            xm = (xa + xb) * 0.5
            hm = max(ha, hb) * 1.08
            ring = [
                (xa, y, z_off + ha),
                (xm, y, z_off + hm),
                (xb, y, z_off + hb),
                (xb, y, z_off - hb),
                (xm, y, z_off - hm),
                (xa, y, z_off - ha),
            ]
            rings.append(ring)
        white.loft_rings(rings, GRANITE_PURE, 1.05, cap_top=True, smooth=True)

        # Symmetric front-facing (-Z) & inner concave warm-white architectural uplight ribbons on BOTH wings!
        # Positioned cleanly proud of the front bevel so both wings gleam symmetrically from the plaza & Han River!
        up_rings = []
        for k in range(9):
            t = 0.03 + (k / 8.0) * 0.90
            y = 8.2 + t * (43.0 - 8.2)
            curve = (1.0 - t) ** 1.85
            x_in  = side * (2.65 + 3.20 * curve)
            x_out = side * (3.70 + 6.90 * curve)
            xm = (x_in + x_out) * 0.5
            hz_in = 0.85 + 2.10 * ((1.0 - t) ** 1.35)
            hz_out = 1.05 + 2.75 * ((1.0 - t) ** 1.35)
            hm = max(hz_in, hz_out) * 1.08
            z_off = zc + 0.55 * (t ** 1.3)
            # Front-inner diagonal glowing strip flush with the front-facing NNE wing edge
            zf = z_off - hm - 0.08
            hw = 0.46 + 0.54 * ((1.0 - t) ** 1.4)
            ring = [
                (xm - hw, y, zf + 0.14),
                (xm + hw, y, zf + 0.14),
                (xm + hw, y, zf - 0.08),
                (xm - hw, y, zf - 0.08),
            ]
            up_rings.append(ring)
        em_up.loft_rings(up_rings, GRANITE_PURE, 1.02, cap_top=False, smooth=True)

    # ── 3. PERPENDICULAR N/S CRUCIFORM STABILIZER FINS (十-plan silhouette from Han River & sides!) ──
    for z_side in (-1.0, 1.0):
        rings = []
        for k in range(8):
            t = k / 7.0
            y = 8.8 + t * (36.8 - 8.8)
            curve = (1.0 - t) ** 1.75
            z_in  = zc + z_side * (1.85 + 1.40 * curve)
            z_out = zc + z_side * (2.65 + 4.40 * curve)
            hx = 0.72 + 1.35 * ((1.0 - t) ** 1.35)
            za, zb = (z_in, z_out) if z_side > 0 else (z_out, z_in)
            ring = [
                (-hx, y, zb),
                ( hx, y, zb),
                ( hx, y, za),
                (-hx, y, za),
            ]
            rings.append(ring)
        white.loft_rings(rings, GRANITE_WARM, 1.02, cap_top=True, smooth=True)

    # ── 4. CENTRAL OBELISK CORE & GILDED-BRONZE NATIONAL CREST MEDALLION (y = 8.8..39.2 m) ──
    # Fluted central shaft framed between the soaring twin wings
    ob_rings = []
    for k in range(6):
        t = k / 5.0
        y = 8.8 + t * (39.2 - 8.8)
        r = 2.60 - 1.35 * t
        ring = []
        for i in range(8):
            a = (i / 8.0) * math.tau + math.pi / 8.0
            ring.append((math.cos(a) * r, y, zc + math.sin(a) * r))
        ob_rings.append(ring)
    white.loft_rings(ob_rings, GRANITE_CORN, 1.04, cap_top=True, smooth=False)

    # Gilded-bronze horizontal collar rings tying the central obelisk & wings at 17m, 26.5m, 35.8m
    for ry, rr in ((17.0, 2.35), (26.5, 1.95), (35.8, 1.55)):
        bronze.cylinder(0.0, zc, rr, rr, ry, ry + 0.55, 8, BRONZE_GOLD, 1.06)

    # Sculpted Gilded-Bronze National Memorial Crest Medallion mounted cleanly proud on the front NNE fin (y=12.0..16.2m)!
    # At y=13.5m (t=0.17), front fin outer face is at z = -5.85m -> place crest cleanly proud at z = -6.15m!
    bronze.box(0.0, 12.2, zc - 6.12, 2.5, 3.8, 0.45, BRONZE_PATINA, 1.02)
    bronze.box(0.0, 12.8, zc - 6.38, 1.7, 2.6, 0.28, BRONZE_GOLD, 1.12)
    # Warm gentle uplight halo behind the bronze crest & crown obelisk lantern
    em_up.box(0.0, 12.0, zc - 5.95, 2.9, 4.2, 0.22, GRANITE_CORN, 1.04)
    em_up.cylinder(0.0, zc, 1.36, 0.90, 36.4, 39.4, 8, GRANITE_PURE, 1.06, cap_top=True)


def build_memorial_colonnade(white, plinth, bronze, em_up):
    """
    Symmetric Embracing Granite Colonnade Arc & Wing Pavilions (충혼당 / 위패봉안관)
    matching OSM c_-1_14 #18's exact 55-vertex horseshoe footprint (X[-27.2..27.2], Z[-17.2..+17.2])!
    """
    cz = -4.5  # Arc center matching rear semicircle (radius 21.4 m -> max Z = +16.9 m, clearing R#45 at +20.4 m!)
    r_in, r_out = 16.6, 21.4
    y_floor = 3.25
    y_eave  = 11.35
    y_roof  = 12.85

    # Curved dark-granite memorial tablet gallery backing wall (outer arc r = 20.1..21.4m)
    white.arc_wall(0.0, cz, 20.1, r_out, 0.08, math.pi - 0.08, y_floor, y_eave, 16, GRANITE_WARM, 0.99, cap_top=False)
    # Recessed dark bronze/oseok memorial tablet frieze inside the colonnade (r = 19.75..20.1m)
    plinth.arc_wall(0.0, cz, 19.75, 20.10, 0.14, math.pi - 0.14, y_floor + 1.0, y_eave - 1.2, 14, SANCTUARY_DARK, 0.92, cap_top=False)
    bronze.arc_wall(0.0, cz, 19.65, 19.78, 0.18, math.pi - 0.18, y_floor + 1.4, y_floor + 1.72, 12, BRONZE_GOLD, 1.04, cap_top=False)
    bronze.arc_wall(0.0, cz, 19.65, 19.78, 0.18, math.pi - 0.18, y_eave - 1.6, y_eave - 1.28, 12, BRONZE_GOLD, 1.04, cap_top=False)
    # Dignified warm colonnade gallery wall cove uplight frieze (pale stone by day -> soft warm wash behind piers at night!)
    em_up.arc_wall(0.0, cz, 19.62, 19.75, 0.16, math.pi - 0.16, y_eave - 1.20, y_eave - 0.45, 14, GRANITE_CORN, 1.00, cap_top=False)

    # Sweeping cantilevered white-granite colonnade entablature & flat overhanging roof cornice
    white.arc_wall(0.0, cz, r_in - 0.7, r_out + 0.6, 0.02, math.pi - 0.02, y_eave, y_roof, 16, GRANITE_CORN, 1.06, cap_top=True, cap_bot=True)
    # Subtle warm architectural soffit cove light inside colonnade ceiling
    em_up.arc_wall(0.0, cz, r_in + 0.9, r_in + 2.1, 0.12, math.pi - 0.12, y_eave - 0.18, y_eave + 0.02, 12, GRANITE_CORN, 1.00, cap_top=False, cap_bot=True)

    # 13 Monumental Square Granite Colonnade Piers along the inner semicircular arc (r = 17.2m)
    n_piers = 13
    for i in range(n_piers):
        a = 0.10 + (math.pi - 0.20) * (i / (n_piers - 1))
        px = math.cos(a) * (r_in + 0.55)
        pz = cz + math.sin(a) * (r_in + 0.55)
        white.rot_box(px, y_floor, pz, 1.25, y_eave - y_floor, 1.25, -a, GRANITE_PURE, 1.03, cap_top=False)
        white.rot_box(px, y_floor, pz, 1.55, 0.65, 1.55, -a, GRANITE_MID, 0.98)
        white.rot_box(px, y_eave - 0.55, pz, 1.55, 0.55, 1.55, -a, GRANITE_CORN, 1.06)

    # ── TWIN SYMMETRICAL FORWARD-FACING MEMORIAL WING PAVILIONS (matching OSM #18's forward arms!) ──
    # Located at X = +-22.4 m, Z = -10.6 m (total outer span X[-27.2..+27.2], Z[-16.8..-4.5])
    for sx in (-1.0, 1.0):
        px = sx * 22.4
        pz = -10.6
        # Deep granite skirt & plinth
        plinth.box(px, -5.50, pz, 9.4, 8.75, 12.6, GRANITE_SKIRT, 0.94, cap_top=False)
        # Main memorial wing pavilion walls (recessed inner bronze/oseok sanctuary facade)
        white.box(px, y_floor, pz, 8.8, y_eave - y_floor, 11.8, GRANITE_WARM, 1.01, cap_top=False)
        plinth.box(px - sx * 4.35, y_floor + 1.0, pz, 0.35, y_eave - y_floor - 2.0, 8.2, SANCTUARY_DARK, 0.92)
        bronze.box(px - sx * 4.48, y_floor + 1.4, pz, 0.16, 0.32, 7.6, BRONZE_GOLD, 1.04)
        # Front NNE (-Z) recessed entrance colonnade bay (3 piers per wing!)
        for dx in (-2.8, 0.0, 2.8):
            white.box(px + dx, y_floor, pz - 6.1, 1.15, y_eave - y_floor, 1.15, GRANITE_PURE, 1.04, cap_top=False)
        # Bold overhanging cantilevered cornice roof matching the semicircular arcade
        white.box(px, y_eave, pz - 0.3, 10.2, 1.65, 13.6, GRANITE_CORN, 1.07, cap_top=True, cap_bot=True)
        # Restrained warm night uplight frieze under wing cornice (front & inner gallery edge)
        em_up.box(px, y_eave - 0.55, pz - 5.95, 7.6, 0.42, 0.35, GRANITE_CORN, 1.02, cap_top=False, cap_bot=True)
        em_up.box(px - sx * 4.46, y_eave - 0.72, pz, 0.20, 0.48, 8.2, GRANITE_CORN, 1.00, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    white    = BucketBuilder("Granite_White",      roughness=0.74, metallic=0.04)
    plinth   = BucketBuilder("Granite_Plinth",     roughness=0.84, metallic=0.03)
    bronze   = BucketBuilder("Bronze_Memorial",    roughness=0.32, metallic=0.78)
    em_up    = BucketBuilder("Night_Glow_Uplight", roughness=0.30, metallic=0.06,
                             emissive_rgb=(1.00, 0.94, 0.80), emissive_strength=1.28)
    em_flame = BucketBuilder("Night_Glow_Flame",   roughness=0.22, metallic=0.10,
                             emissive_rgb=(1.00, 0.60, 0.20), emissive_strength=2.15)

    build_plaza_and_plinth(white, plinth, bronze, em_flame)
    build_ceremonial_altar(white, plinth, bronze, em_flame)
    build_memorial_tower(white, plinth, bronze, em_up)
    build_memorial_colonnade(white, plinth, bronze, em_up)

    objs = [b.to_object() for b in (white, plinth, bronze, em_up, em_flame)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[hyeonchungtap] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[hyeonchungtap] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
