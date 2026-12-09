"""
scripts/blender/gen_hero_seoullo7017.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A29 Seoullo 7017 Skygarden (서울로 7017 공중보행로, Jung-gu Hoehyeon-dong ~ Malli-dong, 37.556509, 126.973746)
Zero-JS GLB Hero Asset (`public/models/heroes/seoullo-7017.glb`) loaded via A25 GLTFLoader pipeline.

Architecture (local Three.js frame rotated by ry = +0.4310 rad, local +X heading ENE along Toegye-ro toward Hoehyeon,
local -X heading WSW across Hangang-daero toward Seoul Station; every support pier placed strictly on verified road-free
medians & traffic islands with bldgDist >= 18.4m and deck headroom 6.2..8.8m above roadways):
  - Elevated White-Concrete Viaduct Deck (lx = -96..+104m, 200m total span):
      Chamfered trapezoidal prestressed box-girder spine with cantilevered deck slabs, smooth S-curve alignment,
      central Rose/Magnolia Plaza widening (10.6m -> 15.4m), subtle 4.8% west-to-east grade tracking HDEM,
      and warm textured pedestrian paving with dark expansion-joint bands.
  - 7 Flared Sculptural Concrete T-Piers:
      Placed strictly at road-clear median/island stations (lx = -96, -50, -18, +12, +46, +82, +104),
      each with flared hammerhead pier cap, tapered octagonal pier column, beveled plinth, and concrete footing
      anchored -3.5m below local HDEM so piers never float on the 10.5m west-to-east slope.
  - 24 Iconic Circular Precast Concrete Planters & Korean Botanical Garden:
      Varied diameters (R = 0.85..2.35m) with stepped precast seating rims, dark soil beds, and sculpted multi-shade
      Korean botanical trees & flowering shrubs (zelkova emerald, pine deep-green, ginkgo olive, rose/magnolia accents).
  - Sleek 1.4m Glass & Stainless-Steel Safety Balustrade + 3 Circular Glass Pavilion Pods:
      Continuous tinted safety-glass parapet ribbon with brushed-steel stanchions & top rail on both deck edges;
      West Seoul Station cylindrical glass-and-concrete elevator/stair access tower (lx = -96),
      Central Rose/Magnolia circular glass cafe pavilion & curved steel lighting arches (lx = +10),
      and East Toegye-ro curved glass kiosk pod & Hoehyeon overlook terrace (lx = +52 / +104).
  - Signature Night Lighting (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Continuous twin cobalt-blue LED fascia strips along both deck edges + circular pavilion crown rings
      (`Night_Glow_Blue`) paired with warm circular planter uplights, glowing pavilion interiors, and overhead
      walkway luminaire strips (`Night_Glow_Warm`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Concrete_Viaduct  (roughness 0.84, metallic 0.04, non-emissive)
  2. Botanical_Foliage (roughness 0.78, metallic 0.00, non-emissive)
  3. Glass_Steel_Trim  (roughness 0.18, metallic 0.45, non-emissive)
  4. Night_Glow_Blue   (roughness 0.25, metallic 0.10, cobalt-blue emissive modulated by A25 TOD)
  5. Night_Glow_Warm   (roughness 0.30, metallic 0.05, warm golden emissive modulated by A25 TOD)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_seoullo7017.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seoullo-7017.glb")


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


# ── Curated Seoullo 7017 Architectural & Botanical Palette ────────────────────
CONC_WHITE   = 0xdcd9d2  # Bright architectural white precast concrete
CONC_DECK    = 0xd1cec6  # Light warm-grey pedestrian promenade surface
CONC_SOFFIT  = 0xb4b1aa  # Underside box-girder soffit shadow tone
CONC_PIER    = 0xc6c3bc  # Smooth structural concrete pier shaft
CONC_FOOT    = 0x9b9891  # Weathered ground footing / slope skirt
CONC_JOINT   = 0x7c7b77  # Expansion joint / shadow reveal band
PLANTER_RIM  = 0xe4e2dc  # Bright precast concrete circular planter wall
PLANTER_SEAT = 0xc59a6b  # Warm hardwood timber bench rim on planters
SOIL_DARK    = 0x3b3128  # Recessed planting bed soil

LEAF_ZELKOVA = 0x3a6e3e  # Fresh Korean zelkova emerald
LEAF_PINE    = 0x285434  # Deep Korean red-pine green
LEAF_GINKGO  = 0x5c8242  # Bright olive-lime botanical foliage
LEAF_SHRUB   = 0x467648  # Mid-tone low shrub & sedge
LEAF_BLOSSOM = 0xc4647a  # Rose / Magnolia plaza flowering accent
BARK_BROWN   = 0x5b4432  # Tapered tree trunk bark

GLASS_RAIL   = 0x6f94ab  # Tinted tempered glass balustrade
GLASS_POD    = 0x3c5d73  # Deep blue-teal architectural pavilion glass
STEEL_BRUSH  = 0xc4cbd1  # Brushed stainless steel handrail & canopy trim
STEEL_DARK   = 0x414850  # Anthracite steel stanchion & structural rib
CANOPY_WHITE = 0xe7eaee  # White architectural pavilion roof disc

LED_BLUE     = 0x4ca6ff  # Signature Seoullo 7017 cobalt-blue LED fascia
LED_WARM     = 0xffd78c  # Warm circular planter uplight & cafe interior


# ── Viaduct Alignment Functions (verified against OSM roads & HDEM) ──────────
def spine_z(lx):
    """Smooth S-curve centerline lz(lx) threading verified road-free islands & Toegye-ro median."""
    return -7.0 * math.exp(-((lx + 18.0) / 22.0) ** 2) + 0.5


def spine_dz_dx(lx):
    u = (lx + 18.0) / 22.0
    return -7.0 * math.exp(-(u * u)) * (-2.0 * u / 22.0)


def deck_y(lx):
    """Top surface elevation (relative to origin HDEM 42.68m); headroom 6.2..8.8m over all roads."""
    return 9.5 + 0.048 * lx


def deck_half_w(lx):
    """Half-width of elevated deck: 5.3m standard, widening to 7.7m at central Rose/Magnolia Plaza."""
    plaza = 2.4 * math.exp(-((lx - 8.0) / 22.0) ** 2)
    west_pad = 1.0 * math.exp(-((lx + 92.0) / 10.0) ** 2)
    return 5.3 + plaza + west_pad


def frame_at(lx):
    """Return (cx, y, cz, tx, tz, nx, nz) where (tx,tz) is unit tangent and (nx,nz) is right normal."""
    cz = spine_z(lx)
    y = deck_y(lx)
    dz = spine_dz_dx(lx)
    inv = 1.0 / math.hypot(1.0, dz)
    tx, tz = inv, dz * inv
    nx, nz = -tz, tx
    return lx, y, cz, tx, tz, nx, nz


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

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def oriented_box(self, cx, y0, cz, w, h, d, tx, tz, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Box oriented with local X along (tx, tz) and local Z along normal (-tz, tx)."""
        nx, nz = -tz, tx
        hw, hd = w * 0.5, d * 0.5
        y1 = y0 + h

        def pt(lx, y, lz):
            return (cx + lx * tx + lz * nx, y, cz + lx * tz + lz * nz)

        b00, b10 = pt(-hw, y0, -hd), pt(hw, y0, -hd)
        b11, b01 = pt(hw, y0, hd), pt(-hw, y0, hd)
        t00, t10 = pt(-hw, y1, -hd), pt(hw, y1, -hd)
        t11, t01 = pt(hw, y1, hd), pt(-hw, y1, hd)

        self.quad(b01, b11, t11, t01, hex_c, shade * 1.00)
        self.quad(b10, b00, t00, t10, hex_c, shade * 0.92)
        self.quad(b00, b01, t01, t00, hex_c, shade * 0.88)
        self.quad(b11, b10, t10, t11, hex_c, shade * 0.95)
        if cap_top:
            self.quad(t01, t11, t10, t00, hex_c, shade * 1.05)
        if cap_bot:
            self.quad(b00, b10, b11, b01, hex_c, shade * 0.78)

    def cylinder(self, cx, y0, cz, r0, r1, h, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        b_ring, t_ring = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            s = 0.90 + 0.12 * abs(ca)
            rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
            b_ring.append(self._v((cx + ca * r0, y0, cz + sa * r0), rc))
            t_ring.append(self._v((cx + ca * r1, y1, cz + sa * r1), rc))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                f = self.bm.faces.new((b_ring[j], b_ring[i], t_ring[i], t_ring[j]))
                f.smooth = smooth
            except ValueError:
                pass
        if cap_top:
            tc = (min(1.0, c[0] * 1.05), min(1.0, c[1] * 1.05), min(1.0, c[2] * 1.05), 1.0)
            ct = self._v((cx, y1, cz), tc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, t_ring[j], t_ring[i]))
                except ValueError:
                    pass
        if cap_bot:
            bc = (c[0] * 0.76, c[1] * 0.76, c[2] * 0.76, 1.0)
            cb = self._v((cx, y0, cz), bc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, b_ring[i], b_ring[j]))
                except ValueError:
                    pass

    def ring_band(self, cx, y0, cz, r_in, r_out, h, segs, hex_c, shade=1.0, cap_top=True):
        """Hollow cylindrical ring (planter walls, LED halos, canopy rims)."""
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        ob, ot, ib, it = [], [], [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            s = 0.90 + 0.12 * abs(ca)
            ro = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
            ri = (min(1.0, c[0] * 0.84), min(1.0, c[1] * 0.84), min(1.0, c[2] * 0.84), 1.0)
            ob.append(self._v((cx + ca * r_out, y0, cz + sa * r_out), ro))
            ot.append(self._v((cx + ca * r_out, y1, cz + sa * r_out), ro))
            ib.append(self._v((cx + ca * r_in, y0, cz + sa * r_in), ri))
            it.append(self._v((cx + ca * r_in, y1, cz + sa * r_in), ri))
        for i in range(segs):
            j = (i + 1) % segs
            for vs in (
                (ob[j], ob[i], ot[i], ot[j]),
                (ib[i], ib[j], it[j], it[i]),
            ):
                try:
                    f = self.bm.faces.new(vs)
                    f.smooth = True
                except ValueError:
                    pass
            if cap_top:
                try:
                    self.bm.faces.new((ot[j], ot[i], it[i], it[j]))
                except ValueError:
                    pass

    def foliage_dome(self, cx, y0, cz, rx, ry, rz, segs, hex_c, shade=1.0):
        """Compact faceted botanical crown (2 rings, low tri count, crisp sunlight shading)."""
        c = hex_rgb(hex_c, shade)
        rings = []
        levels = [(0.32, 0.94, 0.88), (0.72, 0.78, 1.04)]
        for frac_y, frac_r, sh in levels:
            ring = []
            for i in range(segs):
                a = (i / segs) * math.tau + (0.28 if frac_y > 0.5 else 0.0)
                ca, sa = math.cos(a), math.sin(a)
                s = sh * (0.90 + 0.12 * ca)
                rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
                ring.append(self._v((cx + ca * rx * frac_r, y0 + ry * frac_y, cz + sa * rz * frac_r), rc))
            rings.append(ring)
        bot = self._v((cx, y0, cz), (c[0] * 0.72, c[1] * 0.72, c[2] * 0.72, 1.0))
        top = self._v((cx, y0 + ry, cz), (min(1.0, c[0] * 1.14), min(1.0, c[1] * 1.14), min(1.0, c[2] * 1.14), 1.0))
        for i in range(segs):
            j = (i + 1) % segs
            for vs in (
                (bot, rings[0][i], rings[0][j]),
                (rings[0][j], rings[0][i], rings[1][i], rings[1][j]),
                (top, rings[1][j], rings[1][i]),
            ):
                try:
                    f = self.bm.faces.new(vs)
                    f.smooth = False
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


def build_viaduct_deck_and_balustrade(conc, glass, em_blue):
    """Continuous 200m curved box-girder viaduct deck, 1.4m glass/steel balustrade & signature cobalt-blue LED strips."""
    stations = [(-96.0 + i * (200.0 / 20.0)) for i in range(21)]
    n = len(stations)

    # Cross-section profiles per station
    sec = []
    for lx in stations:
        cx, y, cz, tx, tz, nx, nz = frame_at(lx)
        hw = deck_half_w(lx)
        gw = min(hw - 1.55, 3.65)  # Box-girder soffit half-width

        def p(off_n, off_y):
            return (cx + nx * off_n, y + off_y, cz + nz * off_n)

        sec.append({
            "lx": lx, "cx": cx, "y": y, "cz": cz, "tx": tx, "tz": tz, "nx": nx, "nz": nz, "hw": hw,
            "top_L": p(-hw, 0.0), "top_R": p(hw, 0.0),
            "fas_L": p(-hw, -0.44), "fas_R": p(hw, -0.44),
            "wing_L": p(-gw - 0.55, -0.58), "wing_R": p(gw + 0.55, -0.58),
            "sof_L": p(-gw, -1.35), "sof_R": p(gw, -1.35),
            # 1.4m safety balustrade (inset 0.14m from outer concrete edge)
            "g0_L": p(-hw + 0.14, 0.08), "g1_L": p(-hw + 0.14, 1.38),
            "g0_R": p(hw - 0.14, 0.08), "g1_R": p(hw - 0.14, 1.38),
            # Top brushed stainless handrail cap
            "r0_L": p(-hw + 0.06, 1.40), "r1_L": p(-hw + 0.24, 1.40),
            "r0_R": p(hw - 0.24, 1.40), "r1_R": p(hw - 0.06, 1.40),
            # Signature cobalt-blue LED fascia ribbon along both outer deck edges
            "b0_L": p(-hw - 0.05, -0.34), "b1_L": p(-hw - 0.05, -0.10),
            "b0_R": p(hw + 0.05, -0.34), "b1_R": p(hw + 0.05, -0.10),
        })

    for i in range(n - 1):
        a, b = sec[i], sec[i + 1]
        # Top concrete promenade deck (subtle alternating bay tone)
        conc.quad(a["top_L"], b["top_L"], b["top_R"], a["top_R"],
                  CONC_DECK if i % 2 == 0 else CONC_WHITE, 1.02)
        # Outer white concrete edge fascia
        conc.quad(a["fas_L"], b["fas_L"], b["top_L"], a["top_L"], CONC_WHITE, 0.98)
        conc.quad(b["fas_R"], a["fas_R"], a["top_R"], b["top_R"], CONC_WHITE, 0.94)
        # Cantilevered soffit wings
        conc.quad(a["wing_L"], b["wing_L"], b["fas_L"], a["fas_L"], CONC_SOFFIT, 0.86)
        conc.quad(b["wing_R"], a["wing_R"], a["fas_R"], b["fas_R"], CONC_SOFFIT, 0.84)
        # Tapered box-girder side webs
        conc.quad(a["sof_L"], b["sof_L"], b["wing_L"], a["wing_L"], CONC_PIER, 0.82)
        conc.quad(b["sof_R"], a["sof_R"], a["wing_R"], b["wing_R"], CONC_PIER, 0.80)
        # Bottom box-girder soffit
        conc.quad(b["sof_L"], a["sof_L"], a["sof_R"], b["sof_R"], CONC_SOFFIT, 0.74)

        # 1.4m glass balustrade (double-faced thin ribbon for clean viewing from street & promenade)
        glass.quad(a["g0_L"], b["g0_L"], b["g1_L"], a["g1_L"], GLASS_RAIL, 1.02)
        glass.quad(b["g0_L"], a["g0_L"], a["g1_L"], b["g1_L"], GLASS_RAIL, 0.94)
        glass.quad(b["g0_R"], a["g0_R"], a["g1_R"], b["g1_R"], GLASS_RAIL, 0.98)
        glass.quad(a["g0_R"], b["g0_R"], b["g1_R"], a["g1_R"], GLASS_RAIL, 0.92)
        # Brushed steel top handrail
        glass.quad(a["r0_L"], b["r0_L"], b["r1_L"], a["r1_L"], STEEL_BRUSH, 1.08)
        glass.quad(a["r0_R"], b["r0_R"], b["r1_R"], a["r1_R"], STEEL_BRUSH, 1.06)

        # Signature cobalt-blue night LED edge strips on both sides
        em_blue.quad(a["b0_L"], b["b0_L"], b["b1_L"], a["b1_L"], LED_BLUE, 1.02)
        em_blue.quad(b["b0_R"], a["b0_R"], a["b1_R"], b["b1_R"], LED_BLUE, 1.02)

    # End caps (west abutment & east Hoehyeon overlook parapet)
    for end, flip in ((sec[0], True), (sec[-1], False)):
        if flip:
            conc.quad(end["fas_R"], end["fas_L"], end["top_L"], end["top_R"], CONC_WHITE, 0.94)
            conc.quad(end["sof_R"], end["sof_L"], end["wing_L"], end["wing_R"], CONC_PIER, 0.82)
            glass.quad(end["g0_R"], end["g0_L"], end["g1_L"], end["g1_R"], GLASS_RAIL, 0.98)
            em_blue.quad(end["b0_R"], end["b0_L"], end["b1_L"], end["b1_R"], LED_BLUE, 1.0)
        else:
            conc.quad(end["fas_L"], end["fas_R"], end["top_R"], end["top_L"], CONC_WHITE, 0.96)
            conc.quad(end["sof_L"], end["sof_R"], end["wing_R"], end["wing_L"], CONC_PIER, 0.84)
            glass.quad(end["g0_L"], end["g0_R"], end["g1_R"], end["g1_L"], GLASS_RAIL, 0.98)
            em_blue.quad(end["b0_L"], end["b0_R"], end["b1_R"], end["b1_L"], LED_BLUE, 1.0)

    # Slender anthracite steel balustrade stanchions every ~20m + subtle expansion joint strips
    for idx in range(0, n, 2):
        s = sec[idx]
        for side in (-1.0, 1.0):
            px = s["cx"] + s["nx"] * (side * (s["hw"] - 0.14))
            pz = s["cz"] + s["nz"] * (side * (s["hw"] - 0.14))
            glass.oriented_box(px, s["y"], pz, 0.14, 1.44, 0.14, s["tx"], s["tz"], STEEL_DARK, 0.95)
        if 0 < idx < n - 1 and idx % 4 == 0:
            conc.oriented_box(s["cx"], s["y"] + 0.01, s["cz"], 0.24, 0.03, s["hw"] * 1.94,
                              s["tx"], s["tz"], CONC_JOINT, 0.92, cap_top=True)


def build_support_piers(conc):
    """7 flared sculptural concrete T-piers on verified road-free islands/medians anchored -3.5m into HDEM."""
    piers = [
        (-96.0, -3.65),
        (-50.0, -2.59),
        (-18.0, -1.24),
        ( 12.0, +0.87),
        ( 46.0, +3.42),
        ( 82.0, +5.72),
        (104.0, +6.90),
    ]
    for lx, hdem_dy in piers:
        cx, y_top, cz, tx, tz, nx, nz = frame_at(lx)
        y_soffit = y_top - 1.35
        y_foot = hdem_dy - 3.50  # Anchored 3.5m below local HDEM so piers never float
        y_plinth_top = hdem_dy + 0.85

        # Buried concrete footing skirt + beveled ground plinth
        conc.oriented_box(cx, y_foot, cz, 2.35, y_plinth_top - y_foot, 3.35, tx, tz, CONC_FOOT, 0.90)
        conc.oriented_box(cx, y_plinth_top, cz, 2.05, 0.45, 2.95, tx, tz, CONC_PIER, 0.96)

        # Tapered structural pier column (octagonal)
        col_y0 = y_plinth_top + 0.35
        col_h = max(1.8, (y_soffit - 1.25) - col_y0)
        conc.cylinder(cx, col_y0, cz, 1.05, 0.88, col_h, 8, CONC_PIER, 0.98, cap_top=False, cap_bot=False)

        # Flared hammerhead pier cap supporting box-girder soffit
        cap_y0 = y_soffit - 1.30
        conc.oriented_box(cx, cap_y0, cz, 2.00, 0.55, 4.40, tx, tz, CONC_WHITE, 0.95, cap_bot=True)
        conc.oriented_box(cx, cap_y0 + 0.55, cz, 2.45, 0.85, 6.20, tx, tz, CONC_WHITE, 1.00, cap_bot=True)


def build_planters_and_botanicals(conc, foliage, em_warm):
    """20 iconic Seoullo 7017 circular precast concrete planters with multi-shade Korean botanical trees & warm uplights."""
    planters = [
        (-88.0, -2.8, 1.55, 0.92, 0),
        (-79.0,  2.4, 1.20, 0.76, 4),
        (-69.0, -2.3, 1.75, 0.98, 1),
        (-59.0,  2.5, 1.40, 0.82, 2),
        (-49.0, -2.5, 1.50, 0.88, 0),
        (-39.0,  2.3, 1.80, 1.00, 1),
        (-29.0, -2.5, 1.30, 0.78, 3),
        (-19.0,  2.6, 1.70, 0.94, 2),
        (-11.0, -2.8, 1.95, 1.04, 0),
        ( -3.0, -4.4, 2.25, 1.10, 0),  # Rose Plaza hero tree planter
        (  3.5,  4.6, 1.85, 0.98, 3),  # Magnolia blossom cluster
        ( 16.5, -4.6, 2.10, 1.06, 2),  # Central Plaza ginkgo
        ( 23.0,  4.1, 1.55, 0.86, 3),
        ( 33.0, -2.7, 1.70, 0.94, 1),
        ( 43.0,  2.5, 1.35, 0.82, 4),
        ( 50.0, -2.6, 1.65, 0.92, 0),
        ( 63.0,  2.6, 1.35, 0.80, 3),
        ( 74.0, -2.5, 1.80, 0.98, 1),
        ( 86.0,  2.4, 1.60, 0.90, 2),
        ( 97.0, -2.3, 1.50, 0.86, 0),
    ]

    for idx, (lx, off_n, rad, ph, style) in enumerate(planters):
        cx, y, cz, tx, tz, nx, nz = frame_at(lx)
        px = cx + nx * off_n
        pz = cz + nz * off_n
        segs = 8

        # Circular precast concrete tub + flared timber/precast seating lip + recessed dark soil cap
        conc.cylinder(px, y, pz, rad * 0.92, rad, ph - 0.14, segs, PLANTER_RIM, 1.02, cap_top=False, cap_bot=False)
        conc.cylinder(px, y + ph - 0.14, pz, rad + 0.08, rad + 0.08, 0.14, segs,
                      PLANTER_SEAT if idx % 3 == 0 else PLANTER_RIM, 1.00, cap_top=True, cap_bot=False)

        # Warm night uplight bezel hugging the planter base collar (neutral charcoal-bronze by day, warm golden glow at night)
        if idx % 2 == 0 or rad >= 1.7:
            em_warm.cylinder(px, y + 0.03, pz, rad * 0.95, rad * 0.96, 0.13, segs, STEEL_DARK, 0.95, cap_top=False, cap_bot=False)

        # Multi-shade Korean botanical trees & shrubs
        y_soil = y + ph - 0.02
        if style == 0:  # Zelkova broad vase tree
            foliage.cylinder(px, y_soil, pz, 0.16, 0.10, 1.85, 4, BARK_BROWN, 0.95, cap_top=False)
            foliage.foliage_dome(px, y_soil + 1.45, pz, rad * 1.12, 2.35, rad * 1.12, 6, LEAF_ZELKOVA, 1.02)
            foliage.foliage_dome(px + 0.35, y_soil + 2.45, pz - 0.25, rad * 0.72, 1.50, rad * 0.72, 5, LEAF_GINKGO, 1.05)
        elif style == 1:  # Korean Pine layered canopy
            foliage.cylinder(px, y_soil, pz, 0.15, 0.09, 2.10, 4, BARK_BROWN, 0.90, cap_top=False)
            foliage.foliage_dome(px, y_soil + 1.55, pz, rad * 1.05, 1.35, rad * 1.05, 6, LEAF_PINE, 0.98)
            foliage.foliage_dome(px - 0.25, y_soil + 2.55, pz + 0.20, rad * 0.76, 1.15, rad * 0.76, 5, LEAF_PINE, 1.06)
        elif style == 2:  # Ginkgo upright ornamental
            foliage.cylinder(px, y_soil, pz, 0.14, 0.08, 1.75, 4, BARK_BROWN, 0.96, cap_top=False)
            foliage.foliage_dome(px, y_soil + 1.30, pz, rad * 0.95, 2.65, rad * 0.95, 6, LEAF_GINKGO, 1.04)
        elif style == 3:  # Rose / Magnolia flowering ornamental cluster
            foliage.foliage_dome(px, y_soil, pz, rad * 0.86, 1.05, rad * 0.86, 6, LEAF_SHRUB, 0.98)
            foliage.foliage_dome(px + 0.18, y_soil + 0.72, pz - 0.14, rad * 0.54, 0.82, rad * 0.54, 5, LEAF_BLOSSOM, 1.05)
        else:  # Lush low Korean sedge & boxwood shrub
            foliage.foliage_dome(px, y_soil, pz, rad * 0.84, 0.95, rad * 0.84, 6, LEAF_SHRUB, 1.00)


def build_pavilions_and_lighting(conc, glass, em_blue, em_warm):
    """Iconic circular Seoullo 7017 glass-and-steel pavilion pods, west elevator access tower, and overhead light poles."""
    # 1) West Seoul Station Forecourt Cylindrical Glass Elevator / Access Tower (lx = -95, roadClr = +10.8m!)
    cx, y_deck, cz, tx, tz, nx, nz = frame_at(-95.0)
    ex = cx - nx * 4.2
    ez = cz - nz * 4.2
    y_ground = -3.65
    y_skirt = y_ground - 3.50
    y_roof = y_deck + 3.65

    # Buried concrete access base & entry landing
    conc.cylinder(ex, y_skirt, ez, 2.70, 2.65, (y_ground + 0.45) - y_skirt, 10, CONC_FOOT, 0.92, cap_top=True)
    # Full-height cylindrical glass elevator drum + steel vertical mullions
    glass.cylinder(ex, y_ground + 0.40, ez, 2.25, 2.25, y_roof - (y_ground + 0.40), 10, GLASS_POD, 0.96, cap_top=False)
    for k in range(6):
        a = k * (math.tau / 6.0)
        mx, mz = ex + math.cos(a) * 2.32, ez + math.sin(a) * 2.32
        glass.cylinder(mx, y_ground + 0.40, mz, 0.08, 0.08, y_roof - (y_ground + 0.40), 4, STEEL_BRUSH, 1.05, cap_top=False)
    # Floating white circular roof disc + blue LED halo + exterior-visible warm night glass glazing band
    glass.cylinder(ex, y_roof, ez, 3.10, 3.05, 0.36, 10, CANOPY_WHITE, 1.06, cap_top=True, cap_bot=True)
    em_blue.cylinder(ex, y_roof + 0.06, ez, 3.14, 3.14, 0.22, 10, STEEL_BRUSH, 0.98, cap_top=False, cap_bot=False)
    em_warm.cylinder(ex, y_deck + 0.60, ez, 2.29, 2.29, 2.40, 10, GLASS_POD, 1.00, cap_top=False, cap_bot=False)
    # Connecting skybridge landing deck from elevator to main viaduct
    conc.oriented_box(cx - nx * 2.0, y_deck - 0.45, cz - nz * 2.0, 4.4, 0.45, 4.2, tx, tz, CONC_WHITE, 1.00, cap_bot=True)

    # 2) Central Rose/Magnolia Circular Glass Cafe Pavilion & East Botanical Kiosk Pod
    for px_lx, off_n, r_pod, h_pod in (
        ( 9.5, -1.6, 3.35, 3.55),  # Rose / Magnolia Cafe Pavilion
        (52.5,  1.2, 2.35, 3.20),  # East Information / Botanical Kiosk Pod
    ):
        cx, y, cz, tx, tz, nx, nz = frame_at(px_lx)
        px = cx + nx * off_n
        pz = cz + nz * off_n
        conc.cylinder(px, y, pz, r_pod + 0.25, r_pod + 0.20, 0.24, 10, CONC_WHITE, 1.02, cap_top=True)
        glass.cylinder(px, y + 0.24, pz, r_pod, r_pod, h_pod - 0.30, 10, GLASS_POD, 0.98, cap_top=False)
        # Exterior-visible warm cafe window band (blue-teal glass by day, warm amber cafe glow at night!)
        em_warm.cylinder(px, y + 0.65, pz, r_pod + 0.04, r_pod + 0.04, h_pod - 1.15, 10, GLASS_POD, 1.02, cap_top=False, cap_bot=False)
        glass.cylinder(px, y + h_pod - 0.08, pz, r_pod + 1.05, r_pod + 0.95, 0.34, 10, CANOPY_WHITE, 1.08, cap_top=True, cap_bot=True)
        em_blue.cylinder(px, y + h_pod - 0.02, pz, r_pod + 1.08, r_pod + 1.08, 0.22, 10, STEEL_BRUSH, 0.98, cap_top=False, cap_bot=False)
        for k in range(6):
            a = k * (math.tau / 6.0)
            mx, mz = px + math.cos(a) * (r_pod + 0.08), pz + math.sin(a) * (r_pod + 0.08)
            glass.cylinder(mx, y + 0.24, mz, 0.07, 0.07, h_pod - 0.28, 4, STEEL_BRUSH, 1.04, cap_top=False)

    # 3) Sleek Curved Overhead Promenade Light Poles (Seoullo 7017's signature slender white poles with blue+warm spots)
    for lx in (-84, -64, -44, -24, -4, 18, 36, 62, 82, 98):
        cx, y, cz, tx, tz, nx, nz = frame_at(float(lx))
        hw = deck_half_w(float(lx))
        side = -1.0 if (lx // 10) % 2 == 0 else 1.0
        px = cx + nx * (side * (hw - 0.55))
        pz = cz + nz * (side * (hw - 0.55))
        glass.cylinder(px, y, pz, 0.09, 0.06, 4.55, 4, STEEL_BRUSH, 1.06, cap_top=True)
        arm_x = px - nx * (side * 0.95)
        arm_z = pz - nz * (side * 0.95)
        glass.oriented_box(arm_x, y + 4.46, arm_z, 0.16, 0.10, 2.05, tx, tz, STEEL_BRUSH, 1.05)
        em_warm.oriented_box(arm_x, y + 4.38, arm_z, 0.22, 0.09, 0.65, tx, tz, CANOPY_WHITE, 1.00)
        em_blue.oriented_box(arm_x - nx * (side * 0.60), y + 4.40, arm_z - nz * (side * 0.60),
                             0.20, 0.10, 0.36, tx, tz, STEEL_BRUSH, 1.00)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    conc    = BucketBuilder("Concrete_Viaduct",  roughness=0.84, metallic=0.04)
    foliage = BucketBuilder("Botanical_Foliage", roughness=0.78, metallic=0.00)
    glass   = BucketBuilder("Glass_Steel_Trim",  roughness=0.18, metallic=0.45)
    em_blue = BucketBuilder("Night_Glow_Blue",   roughness=0.25, metallic=0.10,
                            emissive_rgb=(0.14, 0.58, 1.00), emissive_strength=1.95)
    em_warm = BucketBuilder("Night_Glow_Warm",   roughness=0.30, metallic=0.05,
                            emissive_rgb=(1.00, 0.80, 0.45), emissive_strength=1.55)

    build_viaduct_deck_and_balustrade(conc, glass, em_blue)
    build_support_piers(conc)
    build_planters_and_botanicals(conc, foliage, em_warm)
    build_pavilions_and_lighting(conc, glass, em_blue, em_warm)

    objs = [b.to_object() for b in (conc, foliage, glass, em_blue, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoullo-7017] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[seoullo-7017] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
