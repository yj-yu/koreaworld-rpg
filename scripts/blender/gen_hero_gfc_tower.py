"""
scripts/blender/gen_hero_gfc_tower.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A31-a Gangnam Finance Center GFC (강남파이낸스센터, Gangnam-gu Yeoksam-dong, 37.499986, 127.036525)
Zero-JS GLB Hero Asset (`public/models/heroes/gfc-tower.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["gfc-tower"]` in `public/data/landmarks-meta.json` (`far: true`) for Teheran-ro skyline LOD.

Architecture (local Three.js frame rotated by ry = +0.34425 rad, matching OSM footprint c_10_14 #257 83.5x70.3m,
local +X along Teheran-ro ENE toward Nonhyeon-ro, local -Z facing NNW Teheran-ro main plaza):
  - Sunken Granite Plaza & Stepped Base Plinth (y = -3.5..+8.2m, 83.2x56.6m + south annex):
      Deep -3.5m slope skirt + stepped warm-granite retaining plinth clearing the -1.6..+7.1m Yeoksam HDEM hill,
      grand Teheran-ro sunken plaza entrance steps, landscaped granite planter curbs, and south-central atrium terrace.
  - Grand Arched Teheran-ro Entrance Colonnade (y = +7.8..+24.5m):
      Monumental warm beige-rose granite piers & sculpted classical archway portals facing Teheran-ro (-Z)
      and Nonhyeon-ro (+X), framing recessed bronze-blue double-height lobby glazing & architectural entrance canopies.
  - 45-Story KPF Rose-Granite & Bronze-Blue Curtain-Wall Tower (y = +24.5..+184.0m):
      Signature 4 chamfered octagonal corner bays matching OSM #257, warm champagne-rose Korean granite corner
      piers & horizontal stone spandrel bands framing deeply recessed reflective bronze-blue glass curtain walls,
      vertical aluminum mullions, and twin refuge-floor louver bands (y = 74m, y = 134m).
  - Stepped Chamfered Crown, Illuminated Steel Trellis Arch & Helipad (y = +184.0..+206.0m):
      Three sculpted setbacks culminating in GFC's unmistakable open steel trellis / arched rooftop crown frame
      spanning the high crown, circular rooftop helipad deck with H-pad trim, and twin corner aviation beacons.
  - Architectural Night Lighting (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Natural staggered warm office floor bands + golden arched Teheran-ro entrance colonnade glow (`Night_Glow_Warm`)
      and iconic illuminated rooftop crown arch trellis & chamfered corner uplights (`Night_Glow_Crown`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Rose     (roughness 0.78, metallic 0.05, non-emissive)
  2. Curtain_Glass    (roughness 0.14, metallic 0.44, non-emissive)
  3. Crown_Metal      (roughness 0.28, metallic 0.68, non-emissive)
  4. Night_Glow_Warm  (roughness 0.26, metallic 0.08, warm office/colonnade glow + beacons, TOD-modulated)
  5. Night_Glow_Crown (roughness 0.24, metallic 0.12, champagne-white rooftop arch trellis & corner glow, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_gfc_tower.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "gfc-tower.glb")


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


# ── Curated GFC Teheran-ro Architectural Palette ─────────────────────────────
GRANITE_ROSE   = 0xc7aa98  # Signature KPF warm beige-rose Korean granite
GRANITE_WARM   = 0xd6bfb0  # Lighter honed rose-champagne granite cornice & piers
GRANITE_DEEP   = 0xa48878  # Deeper shadow-side rose-brown granite accent
GRANITE_SKIRT  = 0x6e635d  # Rusticated charcoal-brown granite retaining skirt
PLAZA_STONE    = 0xb7aca3  # Sunken Teheran-ro plaza paving stone
GARDEN_GREEN   = 0x3b6a44  # Landscaped granite planter greenery

GLASS_BRONZE   = 0x4b6475  # Reflective bronze-blue Teheran-ro curtain-wall glass
GLASS_DEEP     = 0x364d5e  # Deeper bronze-sapphire glass variation
GLASS_LOBBY    = 0x5c7686  # Double-height arched entrance lobby glass

METAL_BRONZE   = 0x9b8b7c  # Champagne-bronze mullions & spandrel trim
METAL_SILVER   = 0xc9cdd2  # Brushed steel crown trellis & arch frame
METAL_DARK     = 0x3b4047  # Refuge-floor louver grilles & dark structural steel
ROOF_DECK      = 0x64686f  # Mechanical penthouse & helipad deck surface
HELIPAD_MARK   = 0xd8dce0  # Crisp helipad ring & H marking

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
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.94)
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
        face_shades = [1.02, 0.98, 0.95, 0.91, 0.90, 0.87, 0.92, 0.97]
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

    def arch_beam(self, cx, cz, span_x, y_spring, rise, thick_y, depth_z, segs, hex_c, shade=1.0, along_x=True):
        """Build a graceful segmented classical/steel arch rib."""
        pts_bot = []
        pts_top = []
        for i in range(segs + 1):
            t = i / segs
            ang = math.pi * (1.0 - t)
            u = math.cos(ang) * (span_x * 0.5)
            v = y_spring + math.sin(ang) * rise
            pts_bot.append((u, v))
            pts_top.append((u, v + thick_y))
        hd = depth_z * 0.5
        for i in range(segs):
            u0, y0 = pts_bot[i]
            u1, y1 = pts_bot[i + 1]
            _, t0 = pts_top[i]
            _, t1 = pts_top[i + 1]
            if along_x:
                x0, x1 = cx + u0, cx + u1
                z0, z1 = cz - hd, cz + hd
                self.quad((x0, y0, z1), (x1, y1, z1), (x1, t1, z1), (x0, t0, z1), hex_c, shade * 1.00)
                self.quad((x1, y1, z0), (x0, y0, z0), (x0, t0, z0), (x1, t1, z0), hex_c, shade * 0.92)
                self.quad((x0, t0, z1), (x1, t1, z1), (x1, t1, z0), (x0, t0, z0), hex_c, shade * 1.06)
                self.quad((x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1), hex_c, shade * 0.80)
            else:
                z0, z1 = cz + u0, cz + u1
                x0, x1 = cx - hd, cx + hd
                self.quad((x1, y0, z0), (x1, y1, z1), (x1, t1, z1), (x1, t0, z0), hex_c, shade * 0.98)
                self.quad((x0, y1, z1), (x0, y0, z0), (x0, t0, z0), (x0, t1, z1), hex_c, shade * 0.88)
                self.quad((x0, t0, z0), (x1, t0, z0), (x1, t1, z1), (x0, t1, z1), hex_c, shade * 1.06)
                self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z1), (x1, y1, z1), hex_c, shade * 0.80)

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


def build_plaza_and_colonnade(granite, glass, metal, em_warm):
    """Stepped granite plaza (-3.5..+8.2m skirt clearing Yeoksam hill) & arched Teheran-ro colonnade."""
    # Deep rusticated retaining skirt (-3.5m..+7.6m) matching OSM #257 main block (77.5x50m centered at z=-7)
    granite.box(0.0, -3.50, -7.0, 77.2, 11.10, 50.0, GRANITE_SKIRT, 0.92)
    # Four corner octagonal plinth foundations matching OSM #257's 4 iconic corner bays
    for sx in (-35.2, 35.2):
        for sz in (-28.4, 14.4):
            granite.oct_prism(sx, sz, 6.4, 6.4, 2.8, -3.50, 8.20, GRANITE_SKIRT, 0.95)
    # Main podium terrace deck (+7.6m..+8.4m) — cleanly clears +7.1m east Nonhyeon-ro grade!
    granite.box(0.0, 7.60, -7.0, 78.0, 0.80, 51.0, PLAZA_STONE, 1.02)

    # South stepped atrium/entrance projection matching OSM #257's southern bay (z=+18..+35)
    granite.box(0.0, -3.50, 21.6, 31.6, 11.90, 7.6, GRANITE_SKIRT, 0.92)
    granite.box(0.0, -3.50, 29.8, 11.4, 11.30, 10.4, GRANITE_SKIRT, 0.90)
    granite.box(0.0, 8.40, 21.4, 28.0, 13.80, 7.2, GRANITE_ROSE, 0.98)
    glass.box(0.0, 9.60, 25.1, 20.0, 10.60, 0.4, GLASS_LOBBY, 0.98)
    granite.box(0.0, 7.80, 29.6, 10.6, 8.60, 9.8, GRANITE_WARM, 0.96)

    # Sunken Teheran-ro front granite stairs & plaza terrace (lz = -32..-36.8, stepping smoothly to road grade)
    for s in range(5):
        granite.box(0.0, 3.2 + s * 1.05, -35.8 + s * 0.72, 34.0 - s * 1.2, 1.05, 1.20, PLAZA_STONE, 0.98 + s * 0.015)
    # Flanking granite planter beds along Teheran-ro plaza
    for sx in (-23.5, 23.5):
        granite.box(sx, 7.60, -33.6, 11.0, 1.25, 3.2, GRANITE_WARM, 0.98)
        granite.box(sx, 8.85, -33.6, 10.0, 0.55, 2.4, GARDEN_GREEN, 1.04)

    # ── Monumental 4-Story Podium & Grand Arched Teheran-ro Entrance Colonnade (y = 8.4..26.5m) ──
    # Recessed bronze-blue lobby curtain wall core
    glass.box(0.0, 8.40, -7.0, 69.6, 18.20, 44.6, GLASS_LOBBY, 0.98)
    # Solid rose-granite podium flank walls
    for sx in (-34.8, 34.8):
        for sz in (-28.4, 14.4):
            granite.oct_prism(sx, sz, 6.2, 6.2, 2.7, 8.20, 26.50, GRANITE_ROSE, 1.00)
    # Bold podium granite cornice ledge at y = 25.4..27.0m
    granite.box(0.0, 25.40, -7.0, 77.6, 1.60, 50.6, GRANITE_WARM, 1.04)
    metal.box(0.0, 27.00, -7.0, 78.0, 0.45, 51.0, METAL_BRONZE, 1.02)

    # Iconic Teheran-ro (-Z) Grand Arched Entrance Colonnade (6 monumental piers + 3 graceful stone arches!)
    pier_xs = (-24.0, -14.4, -4.8, 4.8, 14.4, 24.0)
    for px in pier_xs:
        granite.box(px, 8.40, -31.8, 2.6, 17.20, 3.6, GRANITE_WARM, 1.02)
        granite.box(px, 8.40, -31.8, 3.1, 1.40, 4.1, GRANITE_DEEP, 0.96)  # Plinth base
        granite.box(px, 24.60, -31.8, 3.1, 1.00, 4.1, GRANITE_WARM, 1.06)  # Capital
    # Three grand semicircular granite arches bridging the Teheran-ro colonnade
    for ax, sp in ((-19.2, 7.6), (0.0, 8.2), (19.2, 7.6)):
        granite.arch_beam(ax, -31.8, sp, 19.6, 3.8, 1.6, 3.2, 8, GRANITE_WARM, 1.02, along_x=True)
    # Horizontal stone entablature above arches
    granite.box(0.0, 23.40, -31.8, 52.0, 2.20, 3.6, GRANITE_ROSE, 1.02)
    # Sculpted steel-and-glass entry canopy projecting toward Teheran-ro
    metal.box(0.0, 13.80, -34.2, 24.0, 0.48, 4.6, METAL_SILVER, 1.05, cap_bot=True)
    glass.box(0.0, 14.28, -34.2, 22.6, 0.14, 3.8, GLASS_BRONZE, 1.06)

    # Matching East (+X Nonhyeon-ro) & West (-X) grand arched side colonnades
    for sx in (-38.2, 38.2):
        for pz in (-18.0, -7.0, 4.0):
            granite.box(sx, 8.40, pz, 3.2, 17.20, 2.6, GRANITE_WARM, 0.98)
        granite.arch_beam(sx, -12.5, 8.4, 19.6, 3.6, 1.6, 3.0, 6, GRANITE_WARM, 0.98, along_x=False)
        granite.arch_beam(sx, -1.5, 8.4, 19.6, 3.6, 1.6, 3.0, 6, GRANITE_WARM, 0.98, along_x=False)

    # Night glow behind arched Teheran-ro & Nonhyeon-ro colonnades (seamless lobby glass by day!)
    for ax in (-19.2, 0.0, 19.2):
        em_warm.box(ax, 10.0, -29.4, 6.8, 11.8, 0.22, GLASS_LOBBY, 0.98)
    em_warm.box(0.0, 13.66, -34.2, 21.0, 0.14, 0.28, METAL_SILVER, 0.98)
    for sx in (-35.0, 35.0):
        em_warm.box(sx, 10.0, -7.0, 0.22, 11.6, 22.0, GLASS_LOBBY, 0.95)


def build_tower_shaft(granite, glass, metal, em_warm, em_crown):
    """45-story GFC rose-granite & bronze-blue glass tower with 4 chamfered corner shafts & stepped upper setbacks."""
    # Main tower center cz = -7.0 (matching OSM #257 main shaft)
    cz = -7.0

    # Tier 1: Lower-Mid Shaft (y = 27.0..158.0m) — broad rectangular core + 4 iconic chamfered corner piers
    # Recessed bronze-blue glass curtain wall shaft
    glass.oct_prism(0.0, cz, 32.8, 20.6, 2.4, 27.0, 158.0, GLASS_BRONZE, 1.00, cap_top=True)

    # Four sculpted KPF chamfered octagonal corner rose-granite tower piers (y = 26.5..160.0m)
    for sx in (-32.4, 32.4):
        for sz in (-25.8, 11.8):
            granite.oct_prism(sx, sz, 5.4, 5.4, 2.3, 26.5, 160.0, GRANITE_ROSE, 1.00)
            # Corner glass vertical window slit recessed into outer corner face
            glass.box(sx * 1.02, 30.0, sz + (-3.8 if sz < 0 else 3.8), 3.4, 126.0, 3.4, GLASS_DEEP, 0.98)

    # Vertical rose-granite structural facade piers rhythmically dividing NNW (-Z) and SSE (+Z) curtain walls
    for px in (-21.0, -10.5, 0.0, 10.5, 21.0):
        for side in (-1.0, 1.0):
            granite.box(px, 27.0, cz + side * 20.9, 2.3, 131.0, 1.4, GRANITE_ROSE, 1.00)
    # East & West facade rose-granite piers
    for pz in (-14.0, 0.0):
        for side in (-1.0, 1.0):
            granite.box(side * 33.1, 27.0, cz + pz, 1.4, 131.0, 2.3, GRANITE_ROSE, 0.96)

    # Horizontal granite & champagne-bronze spandrel ledges + refuge floor louvers every ~12m
    refuge_ys = {75.0, 135.0}
    for k in range(11):
        sy = 39.0 + k * 12.0
        if sy in refuge_ys:
            metal.oct_prism(0.0, cz, 33.4, 21.2, 2.4, sy - 1.6, sy + 2.0, METAL_DARK, 0.95, cap_top=False)
            granite.oct_prism(0.0, cz, 33.8, 21.6, 2.4, sy + 2.0, sy + 3.0, GRANITE_WARM, 1.04, cap_top=True)
        else:
            granite.oct_prism(0.0, cz, 33.3, 21.1, 2.4, sy, sy + 1.05, GRANITE_WARM, 1.02, cap_top=False)

    # Staggered warm architectural office floor bands (bronze-blue glass by day -> warm golden office lights at night!)
    lit_floors = (33, 45, 51, 63, 81, 87, 99, 105, 117, 123, 141, 147, 153)
    for idx, ly in enumerate(lit_floors):
        seg_off = ((idx * 5) % 5 - 2) * 3.8
        seg_w = 15.0 + ((idx * 7) % 4) * 4.0
        for side in (-1.0, 1.0):
            em_warm.box(seg_off * side, ly, cz + side * 20.78, seg_w, 3.0, 0.14, GLASS_BRONZE, 0.98)
        if idx % 2 == 0:
            sw_d = 12.0 + ((idx * 3) % 3) * 3.5
            for side in (-1.0, 1.0):
                em_warm.box(side * 32.98, ly, cz + seg_off * 0.3 * side, 0.14, 3.0, sw_d, GLASS_DEEP, 0.96)

    # Tier 2: Upper Chamfered Setback (y = 158.0..183.0m)
    granite.oct_prism(0.0, cz, 34.4, 22.2, 3.4, 158.0, 160.2, GRANITE_WARM, 1.05)  # Setback cornice terrace
    glass.oct_prism(0.0, cz, 26.8, 17.6, 3.6, 160.2, 183.0, GLASS_BRONZE, 1.02, cap_top=True)
    # Granite corner shoulders & upper mullions on Tier 2
    for sx in (-25.0, 25.0):
        for sz in (cz - 16.0, cz + 16.0):
            granite.oct_prism(sx, sz, 3.4, 3.4, 1.5, 160.2, 184.5, GRANITE_ROSE, 1.02)
    for px in (-12.0, 0.0, 12.0):
        for side in (-1.0, 1.0):
            granite.box(px, 160.2, cz + side * 17.85, 1.8, 22.8, 1.1, GRANITE_WARM, 1.02)
    # Upper executive office glow bands
    for ly in (165.0, 173.0, 179.0):
        for side in (-1.0, 1.0):
            em_warm.box(0.0, ly, cz + side * 17.75, 28.0, 2.8, 0.14, GLASS_BRONZE, 0.98)
        for side in (-1.0, 1.0):
            em_warm.box(side * 26.95, ly, cz, 0.14, 2.8, 18.0, GLASS_DEEP, 0.96)

    # Vertical subtle champagne uplight lines along the 4 chamfered upper corners (metallic by day -> glowing at night!)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            em_crown.box(sx * 35.6, 32.0, cz + sz * 21.8, 0.42, 127.0, 0.42, METAL_SILVER, 1.00)


def build_crown_trellis_and_helipad(granite, glass, metal, em_warm, em_crown):
    """Stepped chamfered crown (y=183..206m), iconic illuminated rooftop steel arch/trellis frame, helipad & beacons."""
    cz = -7.0

    # Tier 3: Mechanical Crown Attic (y = 183.0..194.5m)
    granite.oct_prism(0.0, cz, 27.6, 18.4, 3.8, 183.0, 185.0, GRANITE_WARM, 1.06)
    granite.oct_prism(0.0, cz, 21.6, 14.8, 3.4, 185.0, 194.5, GRANITE_ROSE, 1.02, cap_top=True)
    # Dark crown louver bands & glowing crown frieze
    metal.oct_prism(0.0, cz, 21.9, 15.1, 3.4, 187.0, 191.5, METAL_DARK, 0.96, cap_top=False)
    granite.oct_prism(0.0, cz, 22.4, 15.6, 3.4, 193.5, 195.2, GRANITE_WARM, 1.08, cap_top=True)

    # Recessed rooftop deck & circular Helipad with crisp H marking (y = 195.2m)
    metal.box(0.0, 195.20, cz, 38.0, 0.40, 26.0, ROOF_DECK, 0.94)
    # Octagonal helipad pad + H bars
    metal.oct_prism(0.0, cz, 8.4, 8.4, 2.6, 195.60, 195.95, METAL_DARK, 0.98, cap_top=True)
    metal.oct_prism(0.0, cz, 7.2, 7.2, 2.2, 195.95, 196.12, HELIPAD_MARK, 1.08, cap_top=True)
    metal.oct_prism(0.0, cz, 6.2, 6.2, 1.9, 196.12, 196.22, ROOF_DECK, 0.94, cap_top=True)
    # Crisp 'H' helipad lettering bars
    metal.box(-2.0, 196.22, cz, 0.95, 0.14, 6.4, HELIPAD_MARK, 1.08)
    metal.box( 2.0, 196.22, cz, 0.95, 0.14, 6.4, HELIPAD_MARK, 1.08)
    metal.box( 0.0, 196.22, cz, 4.0,  0.14, 0.95, HELIPAD_MARK, 1.08)

    # ── Iconic GFC Illuminated Rooftop Steel Trellis / Arched Crown Frame (y = 195.0..206.0m) ──
    # Twin sweeping steel crown arches on NNW (-Z) and SSE (+Z) crest faces
    for side in (-1.0, 1.0):
        az = cz + side * 14.6
        metal.arch_beam(0.0, az, 38.0, 195.2, 9.8, 1.25, 1.35, 10, METAL_SILVER, 1.06, along_x=True)
        # Illuminated underside/front LED arch rib (brushed silver by day -> luminous champagne arch at night!)
        em_crown.arch_beam(0.0, az + side * 0.72, 37.6, 195.4, 9.6, 0.65, 0.35, 10, METAL_SILVER, 1.04, along_x=True)
        # Vertical steel trellis mullions connecting rooftop parapet up to the sweeping arch curve
        for tx in (-14.0, -9.0, -4.5, 0.0, 4.5, 9.0, 14.0):
            u = tx / 19.0
            arch_h = 195.2 + math.sqrt(max(0.0, 1.0 - u * u)) * 9.8
            metal.box(tx, 195.0, az, 0.65, arch_h - 195.0, 0.85, METAL_SILVER, 1.02)

    # Transverse rooftop steel trellis cross-beams linking the NNW & SSE arches at the summit
    for tx in (-10.0, -5.0, 0.0, 5.0, 10.0):
        u = tx / 19.0
        arch_h = 195.2 + math.sqrt(max(0.0, 1.0 - u * u)) * 9.8
        metal.box(tx, arch_h + 0.35, cz, 0.72, 0.75, 29.8, METAL_SILVER, 1.05)

    # Illuminated crown frieze perimeter ring (champagne aluminum by day -> glowing crown band at night!)
    em_crown.oct_prism(0.0, cz, 22.55, 15.75, 3.4, 193.7, 194.8, METAL_SILVER, 1.02, cap_top=False)
    em_crown.oct_prism(0.0, cz, 27.75, 18.55, 3.8, 183.4, 184.4, METAL_SILVER, 1.00, cap_top=False)

    # Twin corner rooftop aviation obstruction beacons on the high crown flanks (y = 205.5m)
    for sx in (-18.6, 18.6):
        metal.box(sx, 195.0, cz, 0.55, 3.4, 0.55, METAL_SILVER, 1.00)
        em_warm.box(sx, 198.4, cz, 0.78, 0.78, 0.78, EM_BEACON_RED, 1.10)
    # Summit twin beacons atop arch crest
    for side in (-1.0, 1.0):
        metal.box(0.0, 206.0, cz + side * 14.6, 0.45, 1.4, 0.45, METAL_SILVER, 1.00)
        em_warm.box(0.0, 207.4, cz + side * 14.6, 0.75, 0.75, 0.75, EM_BEACON_RED, 1.10)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite  = BucketBuilder("Granite_Rose",     roughness=0.78, metallic=0.05)
    glass    = BucketBuilder("Curtain_Glass",    roughness=0.14, metallic=0.44)
    metal    = BucketBuilder("Crown_Metal",      roughness=0.28, metallic=0.68)
    em_warm  = BucketBuilder("Night_Glow_Warm",  roughness=0.26, metallic=0.08,
                             emissive_rgb=(1.00, 0.84, 0.58), emissive_strength=1.55)
    em_crown = BucketBuilder("Night_Glow_Crown", roughness=0.24, metallic=0.12,
                             emissive_rgb=(0.98, 0.90, 0.74), emissive_strength=1.85)

    build_plaza_and_colonnade(granite, glass, metal, em_warm)
    build_tower_shaft(granite, glass, metal, em_warm, em_crown)
    build_crown_trellis_and_helipad(granite, glass, metal, em_warm, em_crown)

    objs = [b.to_object() for b in (granite, glass, metal, em_warm, em_crown)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gfc-tower] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[gfc-tower] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
