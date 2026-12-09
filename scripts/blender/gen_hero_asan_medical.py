"""
scripts/blender/gen_hero_asan_medical.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A33 Asan Medical Center East/West/New Wing Complex (서울아산병원 동,서관,신관 복합타워,
Songpa-gu Pungnap-dong, 37.526881, 127.108343)
Zero-JS GLB Hero Asset (`public/models/heroes/asan-medical.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["asan-medical"]` in `public/data/landmarks-meta.json` (`far: true`) for Han River skyline LOD.

Architecture (local Three.js frame rotated by ry = +0.8935 rad matching OSM c_22_8 #2, c_23_8 #31, c_23_8 #15;
local +X along SW->NE Han River axis, local -Z facing NW Han River / Olympic-daero, local +Z facing SE main plaza):
  - Continuous -4.8m Rusticated Korean Granite Plinth Skirt (y = -4.8..+2.0m):
      Cleanly grounds the full 329m 3-wing medical campus across the -3.82..+1.52m HDEM slope with zero floating,
      with honed granite plaza steps & landscaped campus planters along the SE drop-off forecourt.
  - East Wing (동관, SW block, cx=-113.4, h=80.2m / 18F, matching OSM c_22_8 #2):
      Monumental H-plan curved-corner twin-slab medical tower with crisp pale-granite & white precast ribbon
      spandrels alternating with emerald-teal medical glass bands, chamfered glass atrium bays, upper mechanical
      crown, and rooftop octagonal H-marked yellow/white medical helipad (y=80.2..82.0m) with emerald corner
      approach lights & rooftop aviation beacons.
  - West Wing (서관, Center block, cx=0.0, h=57.4m / 15-16F, matching OSM c_23_8 #31):
      Iconic bowed central glazed outpatient atrium facing SE drop-off plaza, grand cantilevered glass-and-steel
      entrance canopy (y=6.2..7.8m clearing drop-off roadway R#48 at z=+56.6m), twin courtyard-framed ward slabs,
      and white precast ribbon facades.
  - New Wing (신관, NE block, cx=+114.2, h=72.1m / 15-16F, matching OSM c_23_8 #15):
      Stepped curved-wing modern medical tower honoring OSM #15's stepped NE river corner, broad emerald-teal
      curtain-wall bands, white horizontal sunshade fins, and rooftop penthouse with aviation beacons.
  - Glazed Multi-Level Skybridges & Secondary Drop-Off Canopies:
      Double-deck white-steel & emerald-glass skybridges linking East<->West and West<->New wings across the
      12m campus corridors, plus flanking SE cantilevered drop-off canopies.
  - 24-Hour Hospital Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm 24h ward window bands + glowing central curved atrium + illuminated skybridge corridors + canopy soffit
      (`Night_Glow_Warm`), paired with emerald-teal medical atrium crown accents & helipad corner approach lights
      (`Night_Glow_Signal`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Precast   (roughness 0.80, metallic 0.04, non-emissive)
  2. Medical_Glass     (roughness 0.14, metallic 0.42, non-emissive)
  3. Hospital_Trim     (roughness 0.28, metallic 0.68, non-emissive)
  4. Night_Glow_Warm   (roughness 0.26, metallic 0.06, warm 24h wards/atrium/skybridges/canopy, TOD-modulated)
  5. Night_Glow_Signal (roughness 0.22, metallic 0.12, emerald medical accents & helipad TLOF lights, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_asan_medical.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "asan-medical.glb")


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


# ── Curated Asan Medical Center Palette ──────────────────────────────────────
GRANITE_SKIRT  = 0x73777d  # Deep Korean granite retaining plinth skirt (-4.8m)
GRANITE_PALE   = 0xc9c6be  # Warm pale Korean granite podium & base piers
PRECAST_WHITE  = 0xe4e6e8  # Crisp architectural white precast ribbon facade
PRECAST_CREAM  = 0xd7d8d6  # Subtle warm-ivory spandrel variation
ROOF_DECK      = 0x6f767d  # Clean hospital rooftop mechanical deck
HELIPAD_SLAB   = 0x525a62  # Dark asphalt-concrete helipad pad surface
HELIPAD_YELLOW = 0xe8b824  # Bold safety-yellow helipad ring
HELIPAD_WHITE  = 0xf2f4f6  # Crisp white medical H marking
GARDEN_GREEN   = 0x3b6f4a  # Campus plaza greenery planters

GLASS_TEAL     = 0x3f7b82  # Signature emerald-teal medical curtain wall
GLASS_DEEP     = 0x2d5e66  # Deeper blue-teal reflection band
GLASS_ATRIUM   = 0x589aa0  # Bright crystal-teal curved lobby & skybridge glass
GLASS_CANOPY   = 0x68adb2  # Laminated emerald-tinted entrance canopy glass

METAL_WHITE    = 0xdbe1e6  # Painted white-steel skybridge & canopy trusses
METAL_ALUM     = 0xa4b0ba  # Brushed aluminum window mullions & louvers
METAL_DARK     = 0x3d4852  # Dark rooftop mechanical louver screens

EM_HELIPAD_GRN = 0x36e6a2  # Helipad corner emerald TLOF approach light (day lens)
EM_BEACON_RED  = 0xe84236  # Rooftop aviation beacon housing (day lens)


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
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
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

    def loft_rings(self, r0, r1, hex_c, shade=1.0, cap_top=False, smooth=False):
        n = len(r0)
        for i in range(n):
            j = (i + 1) % n
            ang = (i / n) * math.tau
            fshade = 0.90 + 0.12 * math.cos(ang - 0.5)
            self.quad(r0[i], r0[j], r1[j], r1[i], hex_c, shade * fshade, smooth=smooth)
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

    def cylinder(self, cx, cz, r0, r1, y0, y1, segs, hex_c, shade=1.0, cap_top=True, smooth=True):
        ring0, ring1 = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            ring0.append((cx + ca * r0, y0, cz + sa * r0))
            ring1.append((cx + ca * r1, y1, cz + sa * r1))
        self.loft_rings(ring0, ring1, hex_c, shade, cap_top=cap_top, smooth=smooth)

    def curved_bow(self, cx, cz, rx, rz, y0, y1, segs, hex_c, shade=1.0, cap_top=True):
        """Half-elliptical bowed facade projecting toward +Z."""
        ring0, ring1 = [], []
        for i in range(segs + 1):
            a = math.pi * (i / segs)  # 0 (+X) -> pi/2 (+Z) -> pi (-X)
            px = cx + math.cos(a) * rx
            pz = cz + math.sin(a) * rz
            ring0.append((px, y0, pz))
            ring1.append((px, y1, pz))
        for i in range(segs):
            fshade = 0.92 + 0.10 * math.sin(math.pi * (i + 0.5) / segs)
            self.quad(ring0[i + 1], ring0[i], ring1[i], ring1[i + 1], hex_c, shade * fshade, smooth=True)
        if cap_top:
            c = hex_rgb(hex_c, shade * 1.05)
            ct = self._v((cx, y1, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in ring1]
            for i in range(segs):
                try:
                    self.bm.faces.new((ct, vs[i + 1], vs[i]))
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


def add_ward_slab(stone, glass, trim, em_warm, cx, cz, w, d, y0, y1, n_bands, seed=0):
    """Hospital ward slab with chamfered corners, white precast horizontal ribbons, emerald glass & 24h ward glow."""
    hx, hz = w * 0.5, d * 0.5
    ch = min(4.2, w * 0.08, d * 0.16)
    # Recessed emerald-teal glass core
    glass.oct_prism(cx, cz, hx - 0.5, hz - 0.5, max(1.0, ch - 0.3), y0, y1, GLASS_TEAL, 0.98, cap_top=False)
    # Top roof deck slab
    stone.oct_prism(cx, cz, hx, hz, ch, y1 - 1.1, y1, PRECAST_WHITE, 1.04, cap_top=True)
    stone.oct_prism(cx, cz, hx - 1.6, hz - 1.6, max(1.0, ch - 1.0), y1, y1 + 0.45, ROOF_DECK, 0.95, cap_top=True)

    # Crisp horizontal white precast ribbon spandrels alternating with emerald-teal glass bands
    step = (y1 - 1.4 - y0) / n_bands
    for i in range(n_bands):
        fy = y0 + i * step
        sp_h = step * 0.44
        col = PRECAST_WHITE if (i % 2 == 0) else PRECAST_CREAM
        stone.oct_prism(cx, cz, hx + 0.15, hz + 0.15, ch, fy, fy + sp_h, col, 1.02, cap_top=(i == n_bands - 1))

        # Staggered 24h hospital ward illumination quads (natural daytime glass color, warm glow at night)
        wy0 = fy + sp_h + 0.14
        wy1 = wy0 + step * 0.40
        for side in (-1.0, 1.0):
            fz = cz + side * (hz - 0.34)
            for seg in range(3):
                if ((i * 7 + seg * 3 + seed + (1 if side > 0 else 0)) % 5) == 0:
                    continue  # realistic 80% lit 24h hospital ward rhythm
                sx = cx + (seg - 1) * (w * 0.28)
                shw = w * 0.11
                if side > 0:
                    em_warm.quad((sx - shw, wy0, fz), (sx + shw, wy0, fz),
                                 (sx + shw, wy1, fz), (sx - shw, wy1, fz), GLASS_TEAL, 0.98)
                else:
                    em_warm.quad((sx + shw, wy0, fz), (sx - shw, wy0, fz),
                                 (sx - shw, wy1, fz), (sx + shw, wy1, fz), GLASS_TEAL, 0.94)

    # Architectural vertical precast/aluminum corner & center piers
    pier_xs = [cx - hx + ch + 1.0, cx, cx + hx - ch - 1.0]
    for px in pier_xs:
        for side in (-1.0, 1.0):
            trim.box(px, y0, cz + side * (hz + 0.05), 1.45, y1 - y0, 0.85, METAL_WHITE, 1.02, cap_top=False)


def add_helipad(stone, trim, em_warm, em_sig, cx, cz, y_base):
    """Rooftop octagonal yellow/white H-marked medical helipad with corner emerald TLOF lights & beacons."""
    r_pad = 12.2
    # Raised structural steel support frame
    trim.cylinder(cx, cz, r_pad * 0.86, r_pad * 0.92, y_base, y_base + 1.15, 8, METAL_DARK, 0.92, cap_top=False, smooth=False)
    # Dark asphalt-concrete helipad landing deck
    stone.cylinder(cx, cz, r_pad, r_pad, y_base + 1.15, y_base + 1.65, 12, HELIPAD_SLAB, 0.96, cap_top=True, smooth=False)
    # Safety-yellow perimeter ring (8 segments around r=9.4..10.6m)
    y_mk = y_base + 1.68
    segs = 12
    for i in range(segs):
        a0 = (i / segs) * math.tau
        a1 = ((i + 1) / segs) * math.tau
        r_in, r_out = 8.4, 9.5
        p0 = (cx + math.cos(a0) * r_in,  y_mk, cz + math.sin(a0) * r_in)
        p1 = (cx + math.cos(a1) * r_in,  y_mk, cz + math.sin(a1) * r_in)
        p2 = (cx + math.cos(a1) * r_out, y_mk, cz + math.sin(a1) * r_out)
        p3 = (cx + math.cos(a0) * r_out, y_mk, cz + math.sin(a0) * r_out)
        stone.quad(p0, p1, p2, p3, HELIPAD_YELLOW, 1.06)
    # Bold white/yellow H marking in center
    stone.box(cx - 2.6, y_base + 1.65, cz, 1.35, 0.12, 8.6, HELIPAD_WHITE, 1.08)
    stone.box(cx + 2.6, y_base + 1.65, cz, 1.35, 0.12, 8.6, HELIPAD_WHITE, 1.08)
    stone.box(cx,       y_base + 1.65, cz, 5.4,  0.12, 1.4, HELIPAD_WHITE, 1.08)

    # Canted perimeter safety-net apron bars + 8 emerald TLOF corner approach lights
    for i in range(8):
        a = (i / 8.0) * math.tau + math.pi / 8.0
        lx = cx + math.cos(a) * (r_pad - 0.5)
        lz = cz + math.sin(a) * (r_pad - 0.5)
        trim.box(lx, y_base + 1.65, lz, 0.55, 0.45, 0.55, METAL_ALUM, 1.00)
        em_sig.box(lx, y_base + 2.10, lz, 0.65, 0.42, 0.65, EM_HELIPAD_GRN, 1.12)

    # Twin crimson rooftop aviation obstruction beacons flanking helipad
    for sx in (-16.0, 16.0):
        trim.box(cx + sx, y_base, cz, 0.45, 2.8, 0.45, METAL_ALUM, 1.00)
        em_warm.box(cx + sx, y_base + 2.8, cz, 0.85, 0.85, 0.85, EM_BEACON_RED, 1.10)


def add_dropoff_canopy(stone, glass, trim, em_warm, em_sig, cx, z_wall, z_out, w, y_deck=6.4, is_main=False):
    """Grand cantilevered glass & white-steel hospital drop-off canopy clearing the driveway beneath."""
    d = z_out - z_wall
    cz = (z_wall + z_out) * 0.5
    # Slim white-steel fascia beam & laminated emerald-glass roof slab
    trim.box(cx, y_deck, cz, w, 0.72, d, METAL_WHITE, 1.06, cap_top=True, cap_bot=True)
    glass.box(cx, y_deck + 0.72, cz, w - 1.2, 0.28, d - 1.0, GLASS_CANOPY, 1.04)
    # Warm soffit downlight strip under canopy
    em_warm.box(cx, y_deck - 0.18, cz, w - 3.0, 0.18, d * 0.48, PRECAST_WHITE, 1.02, cap_top=False, cap_bot=True)
    # Signature emerald medical fascia LED line on front edge (+Z)
    if is_main:
        em_sig.box(cx, y_deck + 0.15, z_out + 0.08, w - 0.8, 0.36, 0.18, GLASS_ATRIUM, 1.06)
    # Support columns strictly at outer island z_out - 0.7m (keeps driveway z_wall+1..z_out-1.5 open!)
    n_cols = 4 if is_main else 2
    for i in range(n_cols):
        t = (i / (n_cols - 1)) - 0.5 if n_cols > 1 else 0.0
        px = cx + t * (w - 4.0)
        stone.box(px, -4.8, z_out - 0.65, 1.05, 6.4, 1.05, GRANITE_PALE, 0.98)
        trim.box(px, 1.6, z_out - 0.65, 0.72, y_deck - 1.6, 0.72, METAL_WHITE, 1.04)


def add_skybridge(glass, trim, em_warm, x0, x1, cz, y0, h, d):
    """Glazed multi-story medical skybridge linking hospital wings."""
    cx = (x0 + x1) * 0.5
    w = x1 - x0 + 1.6  # embed slightly into both wings
    # Structural white-steel bottom deck & top roof beams
    trim.box(cx, y0, cz, w, 0.85, d + 0.6, METAL_WHITE, 1.02, cap_top=True, cap_bot=True)
    trim.box(cx, y0 + h - 0.75, cz, w, 0.85, d + 0.6, METAL_WHITE, 1.06, cap_top=True)
    # Panoramic emerald-teal skybridge glazing
    glass.box(cx, y0 + 0.85, cz, w - 0.4, h - 1.60, d, GLASS_ATRIUM, 1.02, cap_top=False)
    # Luminous warm interior ceiling band visible at night
    em_warm.box(cx, y0 + h - 1.85, cz, w - 1.2, 0.95, d + 0.12, GLASS_ATRIUM, 1.00, cap_top=False)
    # Vertical white-steel truss mullions along bridge span
    for m in (-0.30, 0.0, 0.30):
        trim.box(cx + m * (x1 - x0), y0 + 0.85, cz, 0.48, h - 1.60, d + 0.32, METAL_WHITE, 1.04)


def build_campus(stone, glass, trim, em_warm, em_sig):
    """Build all 3 linked Asan Medical Center wings, plinth skirts, skybridges, canopies & helipad."""
    # ── 1. CONTINUOUS -4.8m GRANITE PLINTH SKIRT & CAMPUS PODIUMS (y = -4.8..+18.0m) ──
    # East Wing (동관, SW block: localX = -164.0..-62.8, localZ = -50.2..+51.6)
    stone.box(-113.4, -4.8,  0.7, 101.2, 6.8, 101.8, GRANITE_SKIRT, 0.94)
    stone.box(-113.4,  2.0,  0.7, 100.6, 1.0, 101.0, GRANITE_PALE,  1.04)
    # West Wing (서관, Center block: localX = -51.0..+51.0, localZ = -50.5..+52.4)
    stone.box(   0.0, -4.8,  0.9, 102.0, 6.8, 102.9, GRANITE_SKIRT, 0.95)
    stone.box(   0.0,  2.0,  0.9, 101.2, 1.0, 102.0, GRANITE_PALE,  1.05)
    # New Wing (신관, NE block: localX = +64.0..+164.5, stepped NE river corner matching OSM #15)
    stone.box( 114.2, -4.8, 15.0, 100.5, 6.8,  77.6, GRANITE_SKIRT, 0.94)
    stone.box(  98.2, -4.8, -33.5, 68.5, 6.8,  22.5, GRANITE_SKIRT, 0.93)
    stone.box( 114.2,  2.0, 15.0,  99.6, 1.0,  76.8, GRANITE_PALE,  1.04)
    stone.box(  98.2,  2.0, -33.5, 67.6, 1.0,  22.0, GRANITE_PALE,  1.03)

    # Low campus granite connectors linking bases beneath skybridges (clears driveway)
    stone.box(-56.9, -4.8, -34.0, 13.0, 6.8, 28.0, GRANITE_SKIRT, 0.92)
    stone.box(-56.9, -4.8,  22.0, 13.0, 6.8, 36.0, GRANITE_SKIRT, 0.92)
    stone.box( 57.5, -4.8, -16.0, 14.0, 6.8, 24.0, GRANITE_SKIRT, 0.92)
    stone.box( 57.5, -4.8,  24.0, 14.0, 6.8, 28.0, GRANITE_SKIRT, 0.92)

    # Landscaped hospital forecourt planters along SE facade
    for px in (-145.0, -82.0, -34.0, 34.0, 82.0, 142.0):
        stone.box(px, 2.0, 51.6, 18.0, 1.1, 3.2, GRANITE_PALE, 1.00)
        stone.box(px, 3.1, 51.6, 16.6, 0.55, 2.2, GARDEN_GREEN, 1.04)

    # ── 2. 4-STORY OUTPATIENT PODIUMS (y = 3.0..18.0m) ──
    for cx, cz, w, d in ((-113.4, 0.7, 99.0, 99.6), (0.0, 0.9, 100.0, 100.4), (114.2, 15.0, 98.0, 75.4)):
        glass.oct_prism(cx, cz, w * 0.5 - 0.5, d * 0.5 - 0.5, 4.0, 3.0, 18.0, GLASS_ATRIUM, 0.98, cap_top=False)
        for fy in (3.0, 7.6, 12.6, 16.8):
            stone.oct_prism(cx, cz, w * 0.5, d * 0.5, 4.2, fy, fy + (1.3 if fy > 15 else 1.1),
                            GRANITE_PALE if fy < 6 else PRECAST_WHITE, 1.03, cap_top=(fy > 15))
        # Warm glowing 1-2F hospital outpatient lobbies along SE (+Z) & NW (-Z)
        em_warm.box(cx, 4.4, cz + d * 0.5 - 0.32, w * 0.72, 2.8, 0.28, GLASS_ATRIUM, 0.98, cap_top=False)
        em_warm.box(cx, 9.0, cz + d * 0.5 - 0.32, w * 0.64, 2.6, 0.28, GLASS_ATRIUM, 0.96, cap_top=False)
        em_warm.box(cx, 4.4, cz - d * 0.5 + 0.32, w * 0.66, 2.6, 0.28, GLASS_ATRIUM, 0.94, cap_top=False)

    # New Wing NW podium extension (y = 3.0..18.0m)
    glass.box(98.2, 3.0, -33.5, 66.0, 15.0, 21.0, GLASS_ATRIUM, 0.96, cap_top=False)
    for fy in (3.0, 7.6, 12.6, 16.8):
        stone.box(98.2, fy, -33.5, 67.2, 1.25, 22.0, PRECAST_WHITE, 1.02, cap_top=(fy > 15))

    # ── 3. EAST WING (동관, SW block, 18F / 80.2m — Tallest Flagship Medical Tower) ──
    # North (Han River-facing) & South (Plaza-facing) curved-corner ward slabs
    add_ward_slab(stone, glass, trim, em_warm, -113.4, -25.0, 94.0, 32.0, 18.0, 76.0, n_bands=9, seed=1)
    add_ward_slab(stone, glass, trim, em_warm, -113.4,  26.0, 94.0, 32.0, 18.0, 72.0, n_bands=8, seed=2)
    # Central glazed elevator & atrium core linking north/south ward slabs (creates natural lightwells!)
    glass.box(-113.4, 18.0, 0.5, 44.0, 56.0, 22.0, GLASS_DEEP, 0.98, cap_top=False)
    for fy in (28.0, 42.0, 56.0, 70.0):
        trim.box(-113.4, fy, 0.5, 45.2, 1.1, 23.0, METAL_WHITE, 1.04)
    stone.box(-113.4, 74.0, 0.5, 44.8, 3.8, 22.6, PRECAST_WHITE, 1.04)
    # Upper mechanical crown parapet & louver screen on North slab (y=76..80.2m)
    stone.oct_prism(-113.4, -25.0, 44.5, 14.5, 3.5, 76.0, 79.4, PRECAST_WHITE, 1.04, cap_top=True)
    trim.box(-113.4, 76.4, -25.0, 62.0, 2.8, 29.4, METAL_DARK, 0.90, cap_top=False)
    stone.box(-113.4, 72.0, 26.0, 46.0, 4.2, 18.0, PRECAST_CREAM, 1.02)
    # Signature emerald medical crown accent stripe on East Wing Han River facade
    em_sig.box(-113.4, 78.6, -40.8, 72.0, 0.65, 0.35, GLASS_ATRIUM, 1.05)
    em_sig.box(-113.4, 71.2,  42.2, 72.0, 0.65, 0.35, GLASS_ATRIUM, 1.05)
    # Iconic Rooftop Medical Helipad (y=80.2m crown)
    add_helipad(stone, trim, em_warm, em_sig, -113.4, -25.0, 79.4)

    # ── 4. WEST WING (서관, Center block, 15-16F / 57.4m + Bowed Central Atrium) ──
    add_ward_slab(stone, glass, trim, em_warm, 0.0, -25.0, 94.0, 31.0, 18.0, 54.5, n_bands=6, seed=3)
    add_ward_slab(stone, glass, trim, em_warm, 0.0,  26.0, 94.0, 31.0, 18.0, 54.5, n_bands=6, seed=4)
    # Central glazed atrium spine & skylight roof
    glass.box(0.0, 18.0, 0.5, 50.0, 34.0, 23.0, GLASS_ATRIUM, 1.02, cap_top=True)
    trim.box(0.0, 52.0, 0.5, 51.0, 1.0, 24.0, METAL_WHITE, 1.06)
    # Rooftop mechanical penthouses (reaching 57.4m)
    stone.box(0.0, 54.5, -25.0, 48.0, 2.9, 16.0, PRECAST_WHITE, 1.03)
    stone.box(0.0, 54.5,  26.0, 48.0, 2.9, 16.0, PRECAST_WHITE, 1.03)
    em_sig.box(0.0, 53.8, -40.6, 68.0, 0.58, 0.35, GLASS_ATRIUM, 1.04)

    # Iconic Bowed Central Entrance Atrium Pavilion on SE Plaza (+Z, matching OSM #31 curve!)
    glass.curved_bow(0.0, 48.5, 16.0, 6.2, 3.0, 24.0, segs=8, hex_c=GLASS_ATRIUM, shade=1.04, cap_top=True)
    # Flush proud glazed atrium light bands between horizontal steel trim rings (seamless teal by day, warm glow at night!)
    for y0_a, y1_a in ((4.0, 8.4), (10.2, 14.4), (16.2, 20.4)):
        em_warm.curved_bow(0.0, 48.5, 16.08, 6.28, y0_a, y1_a, segs=8, hex_c=GLASS_ATRIUM, shade=1.02, cap_top=False)
    for fy in (9.0, 15.0, 21.0, 23.8):
        trim.curved_bow(0.0, 48.5, 16.4, 6.5, fy, fy + 0.65, segs=8, hex_c=METAL_WHITE, shade=1.06, cap_top=(fy > 22))
    em_sig.curved_bow(0.0, 48.5, 16.5, 6.6, 23.2, 23.8, segs=8, hex_c=GLASS_ATRIUM, shade=1.08, cap_top=False)

    # ── 5. NEW WING (신관, NE block, 15-16F / 72.1m — Stepped Curved-Wing Modern Tower) ──
    add_ward_slab(stone, glass, trim, em_warm, 114.2,  31.0, 92.0, 32.0, 18.0, 68.5, n_bands=8, seed=5)
    add_ward_slab(stone, glass, trim, em_warm,  98.5, -18.5, 64.0, 34.0, 18.0, 68.5, n_bands=8, seed=6)
    # Stepped NE panoramic curved glass wing connecting north & south New Wing blocks
    glass.box(118.0, 18.0, 6.0, 68.0, 47.0, 24.0, GLASS_TEAL, 1.00, cap_top=True)
    for fy in (26.0, 36.0, 46.0, 56.0, 64.8):
        stone.box(118.0, fy, 6.0, 69.2, 1.15, 25.0, PRECAST_WHITE, 1.03, cap_top=(fy > 62))
    # Rooftop mechanical crown & twin aviation beacons (72.1m)
    stone.box(114.2, 68.5, 31.0, 52.0, 3.6, 18.0, PRECAST_WHITE, 1.04)
    stone.box( 98.5, 68.5, -18.5, 38.0, 3.6, 18.0, PRECAST_WHITE, 1.03)
    em_sig.box(114.2, 67.8, 47.2, 66.0, 0.62, 0.35, GLASS_ATRIUM, 1.05)
    for bx, bz in ((90.0, -32.0), (138.0, 42.0)):
        trim.box(bx, 72.1, bz, 0.42, 2.4, 0.42, METAL_ALUM, 1.00)
        em_warm.box(bx, 74.5, bz, 0.80, 0.80, 0.80, EM_BEACON_RED, 1.10)

    # ── 6. GLAZED MULTI-LEVEL SKYBRIDGES LINKING ALL THREE WINGS ──
    # East <-> West (x = -63.0..-50.8)
    for cz in (-20.0, 22.0):
        add_skybridge(glass, trim, em_warm, -63.0, -50.8, cz, 8.8,  6.2, 9.2)
        add_skybridge(glass, trim, em_warm, -63.0, -50.8, cz, 26.5, 5.8, 8.4)
    # West <-> New Wing (x = +50.8..+64.2)
    for cz in (-18.0, 24.0):
        add_skybridge(glass, trim, em_warm,  50.8,  64.2, cz, 8.8,  6.2, 9.2)
        add_skybridge(glass, trim, em_warm,  50.8,  64.2, cz, 26.5, 5.8, 8.4)

    # ── 7. GRAND SE DROP-OFF ENTRANCE CANOPIES (clear above driveway z=+56.6m!) ──
    add_dropoff_canopy(stone, glass, trim, em_warm, em_sig,    0.0, 52.2, 61.0, 42.0, y_deck=6.5, is_main=True)
    add_dropoff_canopy(stone, glass, trim, em_warm, em_sig, -114.0, 51.0, 60.6, 36.0, y_deck=6.3, is_main=False)
    add_dropoff_canopy(stone, glass, trim, em_warm, em_sig,  106.0, 52.4, 61.0, 38.0, y_deck=6.3, is_main=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone   = BucketBuilder("Granite_Precast",   roughness=0.80, metallic=0.04)
    glass   = BucketBuilder("Medical_Glass",     roughness=0.14, metallic=0.42)
    trim    = BucketBuilder("Hospital_Trim",     roughness=0.28, metallic=0.68)
    em_warm = BucketBuilder("Night_Glow_Warm",   roughness=0.26, metallic=0.06,
                            emissive_rgb=(1.00, 0.84, 0.58), emissive_strength=1.18)
    em_sig  = BucketBuilder("Night_Glow_Signal", roughness=0.22, metallic=0.12,
                            emissive_rgb=(0.24, 0.94, 0.76), emissive_strength=1.75)

    build_campus(stone, glass, trim, em_warm, em_sig)

    objs = [b.to_object() for b in (stone, glass, trim, em_warm, em_sig)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[asan-medical] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[asan-medical] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
