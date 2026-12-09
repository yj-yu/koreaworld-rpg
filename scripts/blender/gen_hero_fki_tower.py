"""
scripts/blender/gen_hero_fki_tower.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A30 Yeouido FKI Tower (전경련회관, Yeongdeungpo-gu Yeouido-dong, 37.522320, 126.919928)
Zero-JS GLB Hero Asset (`public/models/heroes/fki-tower.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["fki-tower"]` in `public/data/landmarks-meta.json` (`far: true`) for Han River skyline LOD.

Architecture (local Three.js frame rotated by ry = +0.66435 rad, matching OSM footprint c_-11_9 #28 66.2x39.0m,
local +X along Yeoui-daero NE-SW long axis, local -Z facing NW Yeoui-daero main plaza; 599.4m from ifc-parc1):
  - Sunken Granite Plaza & Podium Base (y = -3.5..+1.2m, 66.0x38.8m):
      Honed Korean granite plinth with -3.5m slope skirt covering the 2.08m NW->SE HDEM grade,
      wide entrance stairs on the NW Yeoui-daero plaza front, and landscaped granite planter curbs.
  - Sculpted 4-Story Glass-Atrium Podium & Conference Annex (y = +1.2..+19.5m, 63.6x36.4m):
      Reflective double-height glass atrium with architectural diagonal steel V-struts, brushed aluminum
      spandrel rings, cantilevered NW entrance canopy over the main lobby, and stepped conference terrace roof
      with sky-lit roof lanterns & botanical terrace planters.
  - Iconic 50-Story Folded Sawtooth Solar-Panel Curtain Wall (y = +19.5..+212.0m, 51.6x31.6m -> 47.4x29.0m):
      Adrian Smith + Gordon Gill's signature pleated BIPV accordion facade: 24 stacked double-floor sawtooth bands
      with chamfered octagonal corners, upward-tilted (+30 deg) deep-indigo photovoltaic solar spandrel slopes,
      crisp brushed-aluminum horizontal ridge noses, downward-tilted (-15 deg) reflective silver-blue vision glass,
      and full-height vertical aluminum mullion fins.
  - Tapered Diagonal Chamfered Crown & Sky-Garden Greenhouse (y = +212.0..+245.5m):
      Signature diagonal sloped roof silhouette rising from 231m (SW) to 245.5m (NE), enclosing a glazed
      multi-story rooftop Sky-Garden Greenhouse with emerald botanical canopy, topped by sculptural diagonal
      rooftop solar louver fins & twin corner aviation beacons.
  - Refined Architectural Night Lighting (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Natural staggered warm-white office floor bands, glowing 4-story atrium lobby & sky-garden greenhouse
      (`Night_Glow_Warm`) paired with cool ice-blue diagonal crown uplighting & corner accent lines
      (`Night_Glow_Crown`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Podium   (roughness 0.84, metallic 0.04, non-emissive)
  2. Curtain_Glass    (roughness 0.14, metallic 0.42, non-emissive)
  3. Solar_Metal      (roughness 0.28, metallic 0.62, non-emissive)
  4. Night_Glow_Warm  (roughness 0.28, metallic 0.08, warm architectural office/atrium glow modulated by A25 TOD)
  5. Night_Glow_Crown (roughness 0.24, metallic 0.10, cool ice-blue crown edge & vertical accent glow by A25 TOD)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_fki_tower.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "fki-tower.glb")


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


# ── Curated Yeouido FKI Tower Architectural Palette ───────────────────────────
GRANITE_BASE   = 0x9b9ca0  # Honed cool-grey Korean granite plaza
GRANITE_LIGHT  = 0xc4c6ca  # Stepped entrance stair treads & coping
GRANITE_SKIRT  = 0x6f7278  # Deep charcoal slope skirt base
GARDEN_GREEN   = 0x3b6f47  # Rooftop sky-garden & plaza terrace greenery
GARDEN_LUSH    = 0x4f8752  # Upper sunlit sky-garden foliage

GLASS_VISION   = 0x7aa3be  # Reflective silver-blue downward-tilted vision glass
GLASS_DEEP     = 0x4b7491  # Deeper sky-reflection glass tone
GLASS_PODIUM   = 0x5c85a2  # Sculpted lobby atrium glass curtain wall
GLASS_CROWN    = 0x8bb6cf  # High-clarity sky-garden greenhouse glass

SOLAR_PV       = 0x26354d  # Upward-tilted dark-indigo BIPV photovoltaic spandrel
SOLAR_PV_HI    = 0x334766  # Sun-catching solar panel sheen variation
ALU_BRIGHT     = 0xd0d7df  # Crisp brushed aluminum sawtooth ridge nose
ALU_MULLION    = 0x9aa6b4  # Vertical structural curtain-wall mullion fin
STEEL_DARK     = 0x38414c  # Structural atrium V-strut & dark mechanical louver
ROOF_MEMBRANE  = 0x666d76  # Mechanical penthouse & recessed roof deck

EM_OFFICE_WARM = 0xffe2ad  # Warm-white architectural office floor glow
EM_LOBBY_GOLD  = 0xffd282  # Warm golden 4-story glass atrium lobby glow
EM_BEACON_RED  = 0xff4538  # Rooftop aviation beacon dome tint
EM_CROWN_COOL  = 0x9cd6ff  # Cool ice-blue diagonal crown & corner accent LED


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
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.95)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.06)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def chamfer_ring(self, hx, hz, ch, y_fn):
        """Return 8 CCW points (viewed from +Y, i.e., +Z is front) around a chamfered rectangle."""
        pts2d = [
            (-hx + ch,  hz), ( hx - ch,  hz),
            ( hx,       hz - ch), ( hx,      -hz + ch),
            ( hx - ch, -hz), (-hx + ch, -hz),
            (-hx,      -hz + ch), (-hx,       hz - ch),
        ]
        return [(x, y_fn(x, z), z) for x, z in pts2d]

    def loft_rings(self, r0, r1, hex_c, shade=1.0, cap_top=False, cap_bot=False):
        """Connect two matching closed rings r0 (bottom) and r1 (top) with clean outward-facing quads."""
        n = len(r0)
        # Distinct subtle directional shading per face for architectural sun crispness
        face_shades = [1.02, 0.98, 0.95, 0.91, 0.88, 0.86, 0.90, 0.96]
        for i in range(n):
            j = (i + 1) % n
            sh = shade * face_shades[i % len(face_shades)]
            self.quad(r0[i], r0[j], r1[j], r1[i], hex_c, sh)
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
        if cap_bot:
            cx = sum(p[0] for p in r0) / n
            cy = sum(p[1] for p in r0) / n
            cz = sum(p[2] for p in r0) / n
            c = hex_rgb(hex_c, shade * 0.78)
            cb = self._v((cx, cy, cz), (c[0], c[1], c[2], 1.0))
            vs = [self._v(p, (c[0], c[1], c[2], 1.0)) for p in r0]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((cb, vs[j], vs[i]))
                except ValueError:
                    pass

    def strut(self, p0, p1, half_w, hex_c, shade=1.0):
        """Slender tilted rectangular structural strut from p0 to p1."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        # Horizontal perp vector
        hl = math.hypot(dx, dz)
        if hl > 1e-4:
            px, pz = -dz / hl * half_w, dx / hl * half_w
        else:
            px, pz = half_w, 0.0
        qx, qz = -pz, px
        a0 = (p0[0] - px - qx, p0[1], p0[2] - pz - qz)
        a1 = (p0[0] + px - qx, p0[1], p0[2] + pz - qz)
        a2 = (p0[0] + px + qx, p0[1], p0[2] + pz + qz)
        a3 = (p0[0] - px + qx, p0[1], p0[2] - pz + qz)
        b0 = (p1[0] - px - qx, p1[1], p1[2] - pz - qz)
        b1 = (p1[0] + px - qx, p1[1], p1[2] + pz - qz)
        b2 = (p1[0] + px + qx, p1[1], p1[2] + pz + qz)
        b3 = (p1[0] - px + qx, p1[1], p1[2] - pz + qz)
        self.loft_rings([a0, a1, a2, a3], [b0, b1, b2, b3], hex_c, shade)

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


def build_podium_and_plaza(granite, glass, metal, em_warm, em_crown):
    """Sunken granite plaza (-3.5m slope skirt), 4-story sculpted glass-atrium podium & Yeoui-daero canopy."""
    # Deep granite base skirt (-3.5m .. +0.35m) matching OSM #28 66.0x38.8m footprint
    granite.box(0.0, -3.50, 0.0, 66.0, 3.85, 38.8, GRANITE_SKIRT, 0.92)
    # Honed light-granite raised podium terrace (+0.35m .. +1.25m)
    granite.box(0.0, 0.35, 0.0, 64.8, 0.90, 37.6, GRANITE_BASE, 1.00)
    granite.box(0.0, 1.15, 0.0, 65.2, 0.16, 38.0, GRANITE_LIGHT, 1.04)

    # Stepped granite entrance stairs on NW Yeoui-daero front (lz = -19.2) & SE garden side (lz = +19.2)
    for side in (-1.0, 1.0):
        for s in range(3):
            granite.box(0.0, -0.35 + s * 0.50, side * (19.6 - s * 0.45),
                        24.0 - s * 1.2, 0.50, 0.95, GRANITE_LIGHT, 0.98 + s * 0.02)

    # Landscaped granite terrace planter beds flanking the plaza corners
    for sx in (-25.5, 25.5):
        for sz in (-15.0, 15.0):
            granite.box(sx, 1.25, sz, 9.5, 0.65, 4.2, GRANITE_BASE, 0.96)
            granite.box(sx, 1.90, sz, 8.7, 0.45, 3.4, GARDEN_GREEN, 1.02)

    # Sculpted 4-story glass-atrium podium (y = 1.25 .. 19.5m, chamfered 62.0 x 34.4m)
    r_bot = glass.chamfer_ring(30.8, 17.0, 2.2, lambda x, z: 1.25)
    r_top = glass.chamfer_ring(29.8, 16.4, 2.2, lambda x, z: 19.20)
    glass.loft_rings(r_bot, r_top, GLASS_PODIUM, 0.98, cap_top=False)

    # Podium aluminum floor spandrel bands (y = 6.2, 11.2, 16.0, 19.2m) & rooftop coping
    for py, ph, pad in ((6.2, 0.55, 0.35), (11.2, 0.55, 0.25), (16.0, 0.55, 0.15), (19.0, 0.85, 0.45)):
        t = (py - 1.25) / (19.20 - 1.25)
        hx = 30.8 - 1.0 * t + pad
        hz = 17.0 - 0.6 * t + pad
        metal.loft_rings(
            metal.chamfer_ring(hx, hz, 2.2, lambda x, z, y=py: y),
            metal.chamfer_ring(hx, hz, 2.2, lambda x, z, y=py + ph: y),
            ALU_BRIGHT if py >= 18.0 else ALU_MULLION, 1.00, cap_top=(py >= 18.0)
        )

    # Podium roof conference garden decks (flanking SW & NE shoulders around tower shaft)
    for sx in (-26.8, 26.8):
        granite.box(sx, 19.85, 0.0, 4.6, 0.45, 24.0, GARDEN_GREEN, 1.00)
        metal.box(sx, 19.85, 0.0, 5.2, 0.28, 24.6, ALU_MULLION, 0.96)

    # Architectural diagonal steel V-struts framing the 4-story atrium on NW & SE faces
    for side in (-1.0, 1.0):
        z0 = side * 17.15
        z1 = side * 16.55
        for bx in (-24.0, -14.0, -4.0, 6.0, 16.0, 24.0):
            metal.strut((bx, 1.25, z0), (bx - 2.6, 19.0, z1), 0.24, STEEL_DARK, 0.98)
            metal.strut((bx, 1.25, z0), (bx + 2.6, 19.0, z1), 0.24, STEEL_DARK, 0.98)

    # Cantilevered architectural steel-and-glass main entrance canopy on NW Yeoui-daero plaza (lz = -17..-22.5)
    metal.box(0.0, 6.10, -19.6, 22.0, 0.48, 5.8, ALU_BRIGHT, 1.04, cap_bot=True)
    glass.box(0.0, 6.58, -19.6, 20.6, 0.14, 4.8, GLASS_VISION, 1.06)
    for sx in (-8.5, 8.5):
        metal.strut((sx, 1.25, -20.8), (sx, 6.10, -20.8), 0.26, STEEL_DARK, 1.00)
    # Warm glowing lobby atrium glass strips (blue-teal glass albedo by day -> warm golden atrium glow at night!)
    for side in (-1.0, 1.0):
        for ly in (2.4, 7.2, 12.2):
            em_warm.box(0.0, ly, side * 16.95, 26.0, 3.1, 0.16, GLASS_PODIUM, 0.98)
    em_warm.box(0.0, 5.96, -19.6, 19.5, 0.14, 0.28, ALU_BRIGHT, 0.96)  # Entrance canopy soffit light
    # Subtle cool crown accent line along podium cornice (brushed aluminum by day -> cool glow at night)
    em_crown.box(0.0, 19.42, -16.88, 56.0, 0.22, 0.16, ALU_BRIGHT, 0.98)
    em_crown.box(0.0, 19.42,  16.88, 56.0, 0.22, 0.16, ALU_BRIGHT, 0.98)


def build_sawtooth_tower_shaft(glass, metal, em_warm, em_crown):
    """50-story (y=19.5..211.5m) iconic Adrian Smith + Gordon Gill folded BIPV sawtooth curtain-wall shaft."""
    y_start = 19.5
    n_bands = 24
    band_h = 8.0  # 24 double-floor pleated accordion bands = 192.0m (reaches y = 211.5m)
    ch = 2.2      # Chamfered octagonal corners

    # Deterministic architectural office night-lit floor bands (realistic Korean headquarters pattern)
    lit_bands = {1, 2, 4, 5, 7, 9, 10, 12, 14, 15, 17, 19, 20, 22, 23}

    for i in range(n_bands):
        y0 = y_start + i * band_h
        y_mid = y0 + 2.45   # Peak of upward-tilted solar spandrel (sawtooth outer ridge nose!)
        y_nose = y_mid + 0.45  # Brushed aluminum ridge nose trim
        y1 = y0 + band_h    # Top of downward-tilted vision glass bay

        # Subtle sleek upward taper (51.6x31.6m at podium -> 47.2x28.8m at y=211.5m)
        t0 = i / n_bands
        t1 = (i + 1) / n_bands
        hx_in0 = 25.8 - 2.2 * t0
        hz_in0 = 15.8 - 1.4 * t0
        hx_in1 = 25.8 - 2.2 * t1
        hz_in1 = 15.8 - 1.4 * t1
        pleat = 0.95  # Crisp 0.95m outward sawtooth accordion pleat projection!

        r_in0   = metal.chamfer_ring(hx_in0,         hz_in0,         ch, lambda x, z, y=y0: y)
        r_out0  = metal.chamfer_ring(hx_in0 + pleat, hz_in0 + pleat, ch, lambda x, z, y=y_mid: y)
        r_out1  = metal.chamfer_ring(hx_in0 + pleat, hz_in0 + pleat, ch, lambda x, z, y=y_nose: y)
        r_in1   = glass.chamfer_ring(hx_in1,         hz_in1,         ch, lambda x, z, y=y1: y)

        # 1) Upward-tilted (+30 deg) BIPV dark-indigo photovoltaic solar spandrel slope
        metal.loft_rings(r_in0, r_out0, SOLAR_PV if i % 2 == 0 else SOLAR_PV_HI, 1.00)
        # 2) Crisp brushed-aluminum horizontal sawtooth nose catching sunlight
        metal.loft_rings(r_out0, r_out1, ALU_BRIGHT, 1.08)
        # 3) Downward-tilted (-15 deg) reflective silver-blue vision glass curtain wall
        glass.loft_rings(r_out1, r_in1, GLASS_VISION if i % 3 else GLASS_DEEP, 1.02)

        # 4) Staggered office night glow ribbons: seamless reflective blue-glass albedo by day, warm gold at night!
        if i in lit_bands:
            yl0 = y_nose + 0.55
            yl1 = y1 - 0.85
            frac = ((yl0 + yl1) * 0.5 - y_nose) / (y1 - y_nose)
            hx_l = (hx_in0 + pleat) * (1.0 - frac) + hx_in1 * frac + 0.08
            hz_l = (hz_in0 + pleat) * (1.0 - frac) + hz_in1 * frac + 0.08
            seg_off = ((i * 7) % 5 - 2) * 3.4
            seg_w = 18.0 + ((i * 11) % 4) * 4.5
            for side in (-1.0, 1.0):
                em_warm.box(seg_off * side, yl0, side * hz_l, seg_w, yl1 - yl0, 0.14, GLASS_VISION, 0.96)
            if i % 2 == 1:
                sw_d = 12.0 + ((i * 5) % 3) * 3.5
                for side in (-1.0, 1.0):
                    em_warm.box(side * hx_l, yl0, seg_off * 0.4 * side, 0.14, yl1 - yl0, sw_d, GLASS_DEEP, 0.94)

    # Full-height vertical brushed-aluminum mullion fins accenting curtain-wall rhythm & corner chamfers
    y_bot, y_top = y_start, y_start + n_bands * band_h
    for mx in (-18.0, -9.0, 0.0, 9.0, 18.0):
        for side in (-1.0, 1.0):
            metal.strut((mx, y_bot, side * 16.75), (mx * 0.92, y_top, side * 15.35), 0.18, ALU_MULLION, 1.02)
    for mz in (-7.5, 0.0, 7.5):
        for side in (-1.0, 1.0):
            metal.strut((side * 26.75, y_bot, mz), (side * 24.55, y_top, mz * 0.92), 0.18, ALU_MULLION, 1.00)

    # Subtle vertical ice-blue architectural accent lines along the 4 chamfered skyscraper corners (alu by day, cyan at night)
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            em_crown.strut(
                (sx * (25.8 - 1.1 + 0.88), y_bot + 12.0, sz * (15.8 - 1.1 + 0.88)),
                (sx * (23.6 - 1.1 + 0.88), y_top + 12.0, sz * (14.4 - 1.1 + 0.88)),
                0.20, ALU_BRIGHT, 0.98
            )


def build_diagonal_crown_and_skygarden(granite, glass, metal, em_warm, em_crown):
    """Tapered diagonal chamfered crown (y=211.5..245.5m) with glazed rooftop Sky-Garden Greenhouse & solar louvers."""
    y_base = 211.5
    hx0, hz0, ch = 23.6, 14.4, 2.2
    hx1, hz1 = 21.8, 13.3

    # Diagonal sloped crown roofline: rises smoothly from 231.0m on SW (-X) to 245.5m on NE (+X)!
    def crown_y(x, z):
        u = (x + hx1) / (2.0 * hx1)
        u = max(0.0, min(1.0, u))
        return 231.0 + 14.5 * u

    # 1) Recessed Sky-Garden floor slab & lush emerald rooftop botanical garden
    granite.box(0.0, y_base, 0.0, hx0 * 1.94, 1.4, hz0 * 1.94, ROOF_MEMBRANE, 0.92)
    for gx, gz, gw, gh, gd in (
        (-11.0, -4.5, 11.0, 4.2, 8.0),
        ( -1.0,  3.5, 12.0, 5.2, 8.5),
        (  9.5, -3.5, 11.5, 6.0, 8.5),
        ( 14.0,  4.0,  7.5, 5.4, 7.0),
    ):
        granite.box(gx, y_base + 1.4, gz, gw, gh, gd, GARDEN_GREEN if gx < 4 else GARDEN_LUSH, 1.04)

    # 2) Tall tapered Sky-Garden Greenhouse curtain-wall enclosure with diagonal sloped roof
    r_c0 = glass.chamfer_ring(hx0, hz0, ch, lambda x, z: y_base)
    r_c1 = glass.chamfer_ring(hx1, hz1, ch, crown_y)
    glass.loft_rings(r_c0, r_c1, GLASS_CROWN, 1.02, cap_top=False)

    # Exterior-visible Sky-Garden greenhouse glazing bays flush (+0.08m proud) along tapered crown slope
    for bx in (-12.0, 0.0, 12.0):
        x0, x1 = bx - 3.1, bx + 3.1
        y0 = y_base + 2.4
        y1_0 = crown_y(x0, 0.0) - 4.4
        y1_1 = crown_y(x1, 0.0) - 4.4
        f0 = (y0 - y_base) / max(1.0, crown_y(bx, 0.0) - y_base)
        f1 = ((y1_0 + y1_1) * 0.5 - y_base) / max(1.0, crown_y(bx, 0.0) - y_base)
        z_bot = hz0 * (1.0 - f0) + hz1 * f0 + 0.08
        z_top = hz0 * (1.0 - f1) + hz1 * f1 + 0.08
        em_warm.quad((x0, y0,  z_bot), (x1, y0,  z_bot), (x1, y1_1,  z_top), (x0, y1_0,  z_top), GLASS_CROWN, 1.00)
        em_warm.quad((x1, y0, -z_bot), (x0, y0, -z_bot), (x0, y1_0, -z_top), (x1, y1_1, -z_top), GLASS_CROWN, 0.96)

    # 3) Heavy brushed-aluminum sloped crown fascia ring & recessed roof deck
    r_f0 = metal.chamfer_ring(hx1 + 0.45, hz1 + 0.45, ch, lambda x, z: crown_y(x, z) - 2.2)
    r_f1 = metal.chamfer_ring(hx1 + 0.35, hz1 + 0.35, ch, lambda x, z: crown_y(x, z) + 0.4)
    metal.loft_rings(r_f0, r_f1, ALU_BRIGHT, 1.08, cap_top=False)

    # Recessed sloped mechanical penthouse roof cap
    r_roof0 = metal.chamfer_ring(hx1 - 0.5, hz1 - 0.5, ch, lambda x, z: crown_y(x, z) - 2.4)
    r_roof1 = metal.chamfer_ring(hx1 - 0.5, hz1 - 0.5, ch, lambda x, z: crown_y(x, z) - 1.9)
    metal.loft_rings(r_roof0, r_roof1, ROOF_MEMBRANE, 0.90, cap_top=True)

    # 4) Sculptural diagonal rooftop solar louver fins spanning across the sloped crown crest!
    for k in range(9):
        fx = -18.0 + k * 4.5
        fy = crown_y(fx, 0.0) - 0.6
        metal.box(fx, fy - 0.8, 0.0, 1.15, 1.65, hz1 * 1.96, SOLAR_PV, 1.00)
        metal.box(fx, fy + 0.85, 0.0, 0.55, 0.35, hz1 * 2.02, ALU_BRIGHT, 1.08)

    # Tall exterior steel crown mullion ribs framing the greenhouse glass
    for mx in (-16.0, -8.0, 0.0, 8.0, 16.0):
        for side in (-1.0, 1.0):
            metal.strut((mx, y_base, side * (hz0 + 0.25)),
                        (mx * 0.92, crown_y(mx * 0.92, side * hz1), side * (hz1 + 0.25)),
                        0.26, ALU_BRIGHT, 1.04)

    # 5) Signature Cool Ice-Blue Diagonal Crown Edge Uplighting Band (brushed aluminum by day, ice-blue glow at night)
    r_em0 = em_crown.chamfer_ring(hx1 + 0.56, hz1 + 0.56, ch, lambda x, z: crown_y(x, z) - 1.25)
    r_em1 = em_crown.chamfer_ring(hx1 + 0.56, hz1 + 0.56, ch, lambda x, z: crown_y(x, z) - 0.15)
    em_crown.loft_rings(r_em0, r_em1, ALU_BRIGHT, 1.02, cap_top=False)

    # 6) Twin Rooftop Aviation Obstruction Beacons on the NE high crown corners (y = 245.5m)
    for sz in (-hz1 + 2.5, hz1 - 2.5):
        by = crown_y(hx1 - 2.0, sz) + 0.4
        metal.box(hx1 - 2.0, by, sz, 0.55, 2.2, 0.55, ALU_MULLION, 1.00)
        em_warm.box(hx1 - 2.0, by + 2.2, sz, 0.72, 0.72, 0.72, EM_BEACON_RED, 1.10)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite  = BucketBuilder("Granite_Podium",   roughness=0.84, metallic=0.04)
    glass    = BucketBuilder("Curtain_Glass",    roughness=0.14, metallic=0.42)
    metal    = BucketBuilder("Solar_Metal",      roughness=0.28, metallic=0.62)
    em_warm  = BucketBuilder("Night_Glow_Warm",  roughness=0.28, metallic=0.08,
                             emissive_rgb=(1.00, 0.85, 0.60), emissive_strength=1.55)
    em_crown = BucketBuilder("Night_Glow_Crown", roughness=0.24, metallic=0.10,
                             emissive_rgb=(0.52, 0.82, 1.00), emissive_strength=1.85)

    build_podium_and_plaza(granite, glass, metal, em_warm, em_crown)
    build_sawtooth_tower_shaft(glass, metal, em_warm, em_crown)
    build_diagonal_crown_and_skygarden(granite, glass, metal, em_warm, em_crown)

    objs = [b.to_object() for b in (granite, glass, metal, em_warm, em_crown)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[fki-tower] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[fki-tower] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
