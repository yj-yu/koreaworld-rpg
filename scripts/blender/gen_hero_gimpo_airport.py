"""
scripts/blender/gen_hero_gimpo_airport.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A34 Gimpo International Airport Terminal Concourse & ATC Control Tower
(김포국제공항 국내선·국제선 청사 & 관제탑, Gangseo-gu Banghwa-dong, 37.559050, 126.803600)
Zero-JS GLB Hero Asset (`public/models/heroes/gimpo-airport.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["gimpo-airport"]` in `public/data/landmarks-meta.json` (`far: true`) for West Seoul skyline LOD.

Architecture (local Three.js frame rotated by ry = -0.7854 rad matching OSM c_-31_1 #4 & Runway 14/32 axis;
local +X SE along terminal concourse, local -Z NE landside departure roadway, local +Z SW airside apron & runways):
  - Continuous -3.5m Apron & Granite Plinth Skirt (y = -3.5..+2.4m):
      Cleanly grounds the 198m terminal complex across the -1.88..+2.27m HDEM grade with zero floating and
      zero buried doors, including landside departure curb islands and airside concrete apron strips.
  - Sweeping Long-Span White-Steel & Curved-Truss Terminal Concourse (localX = -98..+54, localZ = -44..-10, h = 26.5m):
      Iconic curved white-steel wing roof with 11 exposed arched structural steel truss ribs, panoramic clerestory
      skylight spine, outward-angled curtain-wall departure facade facing NE roadway, flanking departure entrance
      pavilions matching OSM c_-31_1 #4 projections, and cantilevered roadway drop-off canopy with warm soffit lighting.
  - 7 Glazed Jetbridge Boarding Piers (탑승교, airside +Z apron):
      6 main-concourse boarding gates (lx = -82, -57, -32, -7, +18, +42) plus 7th SE boarding pier (lx = +62),
      each with anchored rotunda pier, elevated glazed accordion boarding bridge tunnel, wheeled apron support
      bogie leg, rubber aircraft dock bumper, and warm interior passenger guide glow.
  - Iconic 58.8m Tapered ATC Control Tower (관제탑, lx = +76, lz = -18):
      Linked via a 2-story technical operations base wing (lx = +54..+96), rising as a sculpted tapered-waist
      octagonal concrete shaft with vertical ribs & stair glazing (y = 11.5..41.5m), steel equipment gallery &
      catwalk deck (y = 41.5..45.0m), flared 360-degree outward-canted green-tinted panoramic ATC glass cab
      (y = 45.0..50.6m) with warm glowing controller console interior, cantilevered cab roof, white geodesic
      radar dome (radome), twin communications antenna masts (to 58.8m), and bright red/green aviation beacons.
  - Aviation Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm illuminated departure concourse, drop-off canopy soffit, glazed jetbridge tunnels & ATC cab console
      (`Night_Glow_Warm`) paired with unmistakable red/green aviation beacon lights atop the 58.8m ATC tower,
      radome crown, and terminal wingtips (`Night_Glow_Beacon`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Terminal_Concrete (roughness 0.82, metallic 0.04, non-emissive)
  2. Aviation_Glass    (roughness 0.12, metallic 0.46, non-emissive)
  3. Airport_Steel     (roughness 0.25, metallic 0.72, non-emissive)
  4. Night_Glow_Warm   (roughness 0.25, metallic 0.06, warm concourse/canopy/jetbridges/ATC cab, TOD-modulated)
  5. Night_Glow_Beacon (roughness 0.20, metallic 0.12, crimson/green aviation beacons & roof markers, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_gimpo_airport.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "gimpo-airport.glb")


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


# ── Curated Gimpo International Airport Aviation Palette ─────────────────────
APRON_CONCRETE = 0x7a7f86  # Airside apron & -3.5m concrete plinth skirt
CONCRETE_LIGHT = 0xd2d6db  # Architectural precast concrete & ATC tower shaft
CONCRETE_WHITE = 0xe8ecef  # Crisp white precast panels & geodesic ASR radome
CURB_GRANITE   = 0xa8aeb5  # Landside departure curb & entrance steps
RUBBER_DARK    = 0x2c3238  # Jetbridge aircraft dock hood & bogie tires

GLASS_DEPART   = 0x5c89a6  # Angled sapphire-blue departure curtain wall
GLASS_SKYLIGHT = 0x7cb0cc  # Sweeping roof clerestory & skylight glazing
GLASS_BRIDGE   = 0x6798b4  # Glazed jetbridge passenger boarding tunnel
GLASS_ATC_GRN  = 0x2e6f62  # Signature 360-degree anti-glare green-tinted ATC cab glass

STEEL_WHITE    = 0xe4e8ed  # Long-span curved white-steel roof trusses & canopy
STEEL_ALUM     = 0xb4bec8  # Standing-seam aluminum concourse roof & bridge ribs
STEEL_DARK     = 0x3b444e  # ATC cab mullions, equipment louver & catwalk steel

EM_BEACON_RED  = 0xff3b2f  # Aviation obstruction beacon lens (day color)
EM_BEACON_GRN  = 0x2be67a  # ICAO airport rotating green beacon lens (day color)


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

    def sloped_wall_x(self, x0, x1, z_bot, y_bot, z_top, y_top, hex_c, shade=1.0, flip=False):
        p0 = (x0, y_bot, z_bot)
        p1 = (x1, y_bot, z_bot)
        p2 = (x1, y_top, z_top)
        p3 = (x0, y_top, z_top)
        if flip:
            self.quad(p1, p0, p3, p2, hex_c, shade)
        else:
            self.quad(p0, p1, p2, p3, hex_c, shade)

    def loft_rings(self, r0, r1, hex_c, shade=1.0, cap_top=False, cap_bot=False, smooth=False):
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

    def frustum(self, cx, cz, r0, r1, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        ring0, ring1 = [], []
        for i in range(segs):
            a = (i / segs) * math.tau + math.pi / segs
            ca, sa = math.cos(a), math.sin(a)
            ring0.append((cx + ca * r0, y0, cz + sa * r0))
            ring1.append((cx + ca * r1, y1, cz + sa * r1))
        self.loft_rings(ring0, ring1, hex_c, shade, cap_top=cap_top, cap_bot=cap_bot, smooth=smooth)

    def dome(self, cx, cz, y0, rx, ry_h, segs, rings, hex_c, shade=1.0):
        prev = None
        for r_i in range(rings + 1):
            phi = (r_i / rings) * (math.pi * 0.5)
            rad = math.cos(phi) * rx
            y = y0 + math.sin(phi) * ry_h
            ring = []
            for s in range(segs):
                a = (s / segs) * math.tau
                ring.append((cx + math.cos(a) * rad, y, cz + math.sin(a) * rad))
            if prev is not None:
                self.loft_rings(prev, ring, hex_c, shade * (0.94 + 0.10 * (r_i / rings)), cap_top=False, smooth=True)
            prev = ring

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


def roof_arch_y(z):
    """Smooth aerodynamic wing-arch profile across z = -54 (landside canopy tip) .. -10 (airside eave)."""
    # Peak at z = -30 (y = 26.2m), sweeping down to 17.6m at airside (z=-10) and 15.8m at canopy lip (z=-54)
    t = (z + 30.0) / 24.0  # -1 at z=-54, 0 at z=-30, +0.833 at z=-10
    return 26.2 - 10.4 * (t * t)


def build_terminal_concourse(conc, glass, steel, em_warm, em_bcn):
    """Sweeping long-span curved-truss Gimpo Terminal Concourse + angled departure facade + drop-off canopy."""
    # ── 1. CONTINUOUS -3.5m APRON & GRANITE PLINTH SKIRT (y = -3.5..+2.4m) ──
    # Main concourse plinth (lx = -99..+53, lz = -43..-10)
    conc.box(-23.0, -3.5, -26.5, 152.0, 5.9, 33.0, APRON_CONCRETE, 0.94)
    conc.box(-23.0,  2.4, -26.5, 151.0, 0.6, 32.2, CURB_GRANITE,   1.04)
    # Landside departure pavilion plinths matching OSM #4 NE bays (lx=-36..-16 & lx=+13..+45)
    conc.box(-26.0, -3.5, -50.0,  20.0, 5.9, 15.0, APRON_CONCRETE, 0.95)
    conc.box( 29.0, -3.5, -53.5,  32.0, 5.9, 22.0, APRON_CONCRETE, 0.95)
    # Continuous departure curb & sidewalk apron (lx = -96..+52, lz = -62..-42)
    conc.box(-22.0, -3.5, -52.0, 148.0, 5.5, 20.0, APRON_CONCRETE, 0.96)
    conc.box(-22.0,  2.0, -52.0, 147.0, 0.4, 19.2, CURB_GRANITE,   1.02)

    # ── 2. MAIN CONCOURSE HALL & ANGLED CURTAIN-WALL DEPARTURE FACADE (y = 3.0..18.2m) ──
    x0, x1 = -97.0, 51.0
    # Solid lower arrival/baggage base wall (y = 3.0..7.2m)
    conc.box(-23.0, 3.0, -26.0, 148.0, 4.2, 31.6, CONCRETE_LIGHT, 0.98, cap_top=False)
    # Upper double-height departure concourse core (y = 7.2..18.0m)
    glass.box(-23.0, 7.2, -26.0, 147.0, 10.8, 30.8, GLASS_DEPART, 0.98, cap_top=False)
    # Dramatic outward-angled curtain-wall departure facade facing NE landside (-Z)
    glass.sloped_wall_x(x0, x1, -41.5, 3.0, -45.2, 18.2, GLASS_DEPART, 1.04, flip=True)
    # Warm glowing interior departure concourse bays behind angled facade & airside gate lounge
    em_warm.sloped_wall_x(x0 + 2.0, x1 - 2.0, -41.68, 4.2, -45.35, 16.2, GLASS_DEPART, 1.00, flip=True)
    # Segmented airside gate lounge glowing glass bays (10 crisp architectural bays separated by aluminum mullions!)
    for k in range(10):
        bx0 = x0 + 3.0 + k * ((x1 - x0 - 6.0) / 10.0)
        bw = (x1 - x0 - 6.0) / 10.0 - 1.6
        bcx = bx0 + bw * 0.5
        em_warm.box(bcx,  8.1, -10.50, bw, 3.8, 0.25, GLASS_DEPART, 0.98, cap_top=False)
        em_warm.box(bcx, 13.3, -10.50, bw, 3.8, 0.25, GLASS_DEPART, 0.96, cap_top=False)
        steel.box(bx0 - 0.8, 7.2, -10.25, 0.65, 10.8, 0.72, STEEL_WHITE, 1.04)
    # Horizontal brushed-steel curtain-wall transoms & vertical departure mullions along facades
    for fy, z_off in ((7.2, -42.5), (12.4, -43.8), (17.8, -45.1)):
        steel.box(-23.0, fy, z_off, 148.6, 0.65, 0.75, STEEL_WHITE, 1.05)
    for k in range(11):
        mx = x0 + 2.0 + k * ((x1 - x0 - 4.0) / 10.0)
        steel.sloped_wall_x(mx - 0.28, mx + 0.28, -41.72, 3.0, -45.42, 18.2, STEEL_WHITE, 1.04, flip=True)
    for fy in (7.4, 12.6, 17.6):
        steel.box(-23.0, fy, -10.22, 148.6, 0.62, 0.68, STEEL_ALUM, 1.02)

    # End gable glass walls (NW x=-97 & SE x=+51)
    for ex, sgn in ((x0, -1.0), (x1, 1.0)):
        conc.box(ex, 3.0, -26.0, 1.8, 15.0, 32.0, CONCRETE_WHITE, 1.00)
        glass.box(ex + sgn * 0.4, 18.0, -28.0, 1.0, 6.2, 26.0, GLASS_SKYLIGHT, 1.00)

    # ── 3. SWEEPING LONG-SPAN WHITE-STEEL & CURVED-TRUSS ROOF SHELL (z = -54..-10) ──
    z_samples = [-54.0, -47.0, -39.0, -30.0, -21.0, -15.0, -10.0]
    # Continuous curved standing-seam aluminum roof deck + underside white-steel soffit
    for i in range(len(z_samples) - 1):
        za, zb = z_samples[i], z_samples[i + 1]
        ya, yb = roof_arch_y(za), roof_arch_y(zb)
        # Central skylight spine between z = -39..-21 (glows subtly warm at night!)
        is_sky = (i in (2, 3))
        if is_sky:
            glass.quad((x0 - 1.5, ya + 0.9, za), (x1 + 1.5, ya + 0.9, za),
                       (x1 + 1.5, yb + 0.9, zb), (x0 - 1.5, yb + 0.9, zb), GLASS_SKYLIGHT, 1.06, smooth=True)
            em_warm.quad((x0 + 2.5, ya + 0.98, za + 0.5), (x1 - 2.5, ya + 0.98, za + 0.5),
                         (x1 - 2.5, yb + 0.98, zb - 0.5), (x0 + 2.5, yb + 0.98, zb - 0.5), GLASS_SKYLIGHT, 0.92, smooth=True)
        else:
            steel.quad((x0 - 1.5, ya + 0.9, za), (x1 + 1.5, ya + 0.9, za),
                       (x1 + 1.5, yb + 0.9, zb), (x0 - 1.5, yb + 0.9, zb), STEEL_ALUM, 1.04, smooth=True)
        # Underside white-steel ceiling soffit
        steel.quad((x1 + 1.5, ya - 0.4, za), (x0 - 1.5, ya - 0.4, za),
                   (x0 - 1.5, yb - 0.4, zb), (x1 + 1.5, yb - 0.4, zb), STEEL_WHITE, 0.92, smooth=True)

    # Longitudinal white-steel purlin spine beams along the sweeping wing arch
    for pz in (-47.0, -39.0, -30.0, -21.0, -15.0):
        steel.box(-23.0, roof_arch_y(pz) + 0.95, pz, 151.0, 0.55, 0.65, STEEL_WHITE, 1.07)

    # Leading & trailing sleek white-steel aerodynamic roof fascia edges
    steel.box(-23.0, roof_arch_y(-54.0) - 0.5, -54.0, 151.4, 1.45, 1.1, STEEL_WHITE, 1.08)
    steel.box(-23.0, roof_arch_y(-10.0) - 0.5, -10.0, 151.4, 1.45, 1.1, STEEL_WHITE, 1.06)
    # Warm glowing skylight ribbon along landside eave downlight strip
    em_warm.box(-23.0, roof_arch_y(-52.5) - 0.55, -52.5, 144.0, 0.30, 1.6, STEEL_WHITE, 1.04, cap_top=False, cap_bot=True)

    # 11 Exposed Sculptural Curved White-Steel Arch Truss Ribs spanning the concourse
    for k in range(11):
        rx = x0 + 2.0 + k * ((x1 - x0 - 4.0) / 10.0)
        for i in range(len(z_samples) - 1):
            za, zb = z_samples[i], z_samples[i + 1]
            ya, yb = roof_arch_y(za), roof_arch_y(zb)
            # Top & bottom arched steel rib profiles
            for dx_s in (-0.55, 0.55):
                steel.quad((rx + dx_s, ya - 0.6, za), (rx + dx_s, ya + 1.35, za),
                           (rx + dx_s, yb + 1.35, zb), (rx + dx_s, yb - 0.6, zb), STEEL_WHITE, 1.04)
            steel.quad((rx - 0.55, ya + 1.35, za), (rx + 0.55, ya + 1.35, za),
                       (rx + 0.55, yb + 1.35, zb), (rx - 0.55, yb + 1.35, zb), STEEL_WHITE, 1.08)
        # Tapered V-shaped steel support columns under landside cantilever (z = -51.5)
        steel.box(rx, 2.0, -51.5, 0.95, roof_arch_y(-51.5) - 2.3, 0.95, STEEL_WHITE, 1.02)

    # ── 4. LANDSIDE DEPARTURE PAVILIONS & CANTILEVERED ROADWAY DROP-OFF CANOPY ──
    # Two projecting NE departure entrance halls matching OSM #4 footprint bays
    for px, pz, pw, pd in ((-26.0, -50.0, 19.0, 14.0), (29.0, -53.5, 31.0, 20.5)):
        glass.box(px, 3.0, pz, pw - 0.8, 10.5, pd - 0.8, GLASS_DEPART, 1.00, cap_top=False)
        em_warm.box(px, 4.2, pz - pd * 0.5 + 0.32, pw - 3.2, 6.4, 0.30, GLASS_DEPART, 0.98, cap_top=False)
        steel.box(px, 13.5, pz, pw + 0.6, 1.2, pd + 0.6, STEEL_WHITE, 1.06)

    # Lower cantilevered roadway drop-off glass canopy spanning landside curb (z = -62..-52, y = 7.4..8.4m)
    steel.box(-23.0, 7.6, -57.2, 136.0, 0.68, 9.6, STEEL_WHITE, 1.07, cap_top=True, cap_bot=True)
    glass.box(-23.0, 8.28, -57.2, 134.0, 0.24, 8.6, GLASS_SKYLIGHT, 1.04)
    em_warm.box(-23.0, 7.42, -57.2, 130.0, 0.18, 4.2, STEEL_WHITE, 1.04, cap_top=False, cap_bot=True)
    # Slim outer drop-off columns along curb island (z = -61.0)
    for k in range(7):
        cx_c = -84.0 + k * 20.5
        conc.box(cx_c, -3.5, -61.0, 1.0, 5.5, 1.0, CURB_GRANITE, 0.98)
        steel.box(cx_c, 2.0, -61.0, 0.68, 5.6, 0.68, STEEL_WHITE, 1.04)

    # Wingtip crimson roof obstruction markers on NW & SE corners of main concourse
    for bx in (x0 - 0.5, x1 + 0.5):
        steel.box(bx, roof_arch_y(-30.0) + 0.9, -30.0, 0.35, 2.2, 0.35, STEEL_ALUM, 1.00)
        em_bcn.box(bx, roof_arch_y(-30.0) + 3.1, -30.0, 0.72, 0.72, 0.72, EM_BEACON_RED, 1.12)


def add_jetbridge(conc, glass, steel, em_warm, gx, z_wall, length=23.5, angle_x=2.4):
    """Glazed airport jetbridge boarding pier (탑승교) extending onto the SW airside apron (+Z)."""
    # Anchored cylindrical gate rotunda pier at terminal wall
    conc.frustum(gx, z_wall + 1.8, 3.1, 3.1, -3.5, 9.2, 8, CONCRETE_LIGHT, 0.98, cap_top=True)
    glass.frustum(gx, z_wall + 1.8, 3.2, 3.2, 5.2, 8.4, 8, GLASS_BRIDGE, 1.02, cap_top=False)
    steel.frustum(gx, z_wall + 1.8, 3.35, 3.35, 8.4, 9.3, 8, STEEL_WHITE, 1.06, cap_top=True)

    # Elevated glazed passenger boarding tunnel (2 telescoping sections sloping gently toward aircraft door)
    z1 = z_wall + 3.5
    z2 = z_wall + 3.5 + length
    x1 = gx
    x2 = gx + angle_x

    # Tunnel body using 2 sleek stepped telescoping segments (proper outward winding on BOTH -X and +X sides!)
    for sa, sb, w_seg, h_seg, y_seg in [
        (0.0, 0.52, 3.4, 3.2, 5.4),
        (0.50, 1.0, 3.1, 3.0, 5.1),
    ]:
        xa = x1 + (x2 - x1) * sa
        xb = x1 + (x2 - x1) * sb
        za = z1 + (z2 - z1) * sa
        zb = z1 + (z2 - z1) * sb
        hw = w_seg * 0.5
        # Roof & floor steel shell
        steel.quad((xa - hw, y_seg + h_seg, za), (xa + hw, y_seg + h_seg, za),
                   (xb + hw, y_seg + h_seg, zb), (xb - hw, y_seg + h_seg, zb), STEEL_WHITE, 1.05)
        steel.quad((xa + hw, y_seg, za), (xa - hw, y_seg, za),
                   (xb - hw, y_seg, zb), (xb + hw, y_seg, zb), STEEL_ALUM, 0.85)
        # Side panoramic glass + lower steel skirt + outward glowing interior strip on BOTH sides
        for sgn in (-1.0, 1.0):
            # sgn < 0 (-X face) needs (za -> zb) for outward -X normal; sgn > 0 (+X face) needs (zb -> za)
            p_xa, p_za = (xa + sgn * hw, za) if sgn < 0 else (xb + sgn * hw, zb)
            p_xb, p_zb = (xb + sgn * hw, zb) if sgn < 0 else (xa + sgn * hw, za)
            glass.quad((p_xa, y_seg + 0.8, p_za), (p_xb, y_seg + 0.8, p_zb),
                       (p_xb, y_seg + h_seg - 0.3, p_zb), (p_xa, y_seg + h_seg - 0.3, p_za),
                       GLASS_BRIDGE, 1.02)
            steel.quad((p_xa, y_seg, p_za), (p_xb, y_seg, p_zb),
                       (p_xb, y_seg + 0.8, p_zb), (p_xa, y_seg + 0.8, p_za),
                       STEEL_ALUM, 0.96)
            ex_a = (xa + sgn * (hw + 0.05)) if sgn < 0 else (xb + sgn * (hw + 0.05))
            ex_b = (xb + sgn * (hw + 0.05)) if sgn < 0 else (xa + sgn * (hw + 0.05))
            em_warm.quad((ex_a, y_seg + 1.30, p_za), (ex_b, y_seg + 1.30, p_zb),
                         (ex_b, y_seg + 2.30, p_zb), (ex_a, y_seg + 2.30, p_za),
                         GLASS_BRIDGE, 1.00)

    # Articulated steel drive-column & wheeled bogie truck resting cleanly on apron (grounded to -3.5m)
    bx = x1 + (x2 - x1) * 0.80
    bz = z1 + (z2 - z1) * 0.80
    steel.box(bx, -3.5, bz, 0.72, 8.8, 0.72, STEEL_ALUM, 0.96)
    conc.box(bx, -3.5, bz, 3.8, 4.9, 1.3, RUBBER_DARK, 0.90)  # bogie axle & dual tires anchored through apron
    # Aircraft cab & dark rubber accordion docking bumper at tip
    steel.box(x2, 4.9, z2 + 0.8, 3.5, 3.2, 2.2, STEEL_WHITE, 1.04)
    conc.box(x2, 5.0, z2 + 2.1, 3.2, 2.9, 0.9, RUBBER_DARK, 0.88)


def build_atc_control_tower(conc, glass, steel, em_warm, em_bcn):
    """Gimpo's iconic 58.8m Tapered ATC Control Tower (관제탑) + SE Operations Base Wing."""
    # ── 1. SE OPERATIONS BASE BUILDING LINKING CONCOURSE TO ATC TOWER (lx=+51..+96, lz=-40..-6) ──
    conc.box(74.0, -3.5, -23.0, 45.0,  5.9, 34.0, APRON_CONCRETE, 0.94)
    conc.box(74.0,  2.4, -23.0, 44.0,  9.2, 32.0, CONCRETE_LIGHT, 1.00)
    glass.box(74.0, 5.2, -39.1, 38.0,  4.4,  0.4, GLASS_DEPART,   1.02)
    glass.box(74.0, 5.2,  -6.9, 38.0,  4.4,  0.4, GLASS_DEPART,   1.00)
    em_warm.box(74.0, 6.0, -6.75, 32.0, 2.8, 0.25, GLASS_DEPART,  0.98, cap_top=False)
    steel.box(74.0, 11.6, -23.0, 44.8, 0.9, 32.8, STEEL_WHITE,    1.05)

    # ── 2. TALL SCULPTED TAPERED OCTAGONAL ATC TOWER SHAFT (cx=+76, cz=-18, y=11.5..41.5m) ──
    tx, tz = 76.0, -18.0
    # Lower tapering concrete base frustum (y = 11.5..31.5m: r = 6.6m -> 4.5m)
    conc.frustum(tx, tz, 6.6, 4.5, 11.5, 31.5, 8, CONCRETE_LIGHT, 1.00, cap_top=False)
    # Upper flaring concrete neck supporting cab (y = 31.5..41.5m: r = 4.5m -> 6.6m)
    conc.frustum(tx, tz, 4.5, 6.6, 31.5, 41.5, 8, CONCRETE_WHITE, 1.04, cap_top=True)

    # 4 vertical architectural fluted concrete/steel ribs & sleek vertical stairwell glazing on shaft
    for i in range(4):
        a = (i / 4.0) * math.tau + math.pi / 4.0
        rx = tx + math.cos(a) * 5.15
        rz = tz + math.sin(a) * 5.15
        steel.box(rx, 12.0, rz, 0.85, 29.0, 0.85, STEEL_WHITE, 1.04)
    # Vertical dark-glazed elevator/stair window slit facing airside (+Z)
    glass.box(tx, 14.0, tz + 4.95, 1.9, 25.5, 0.65, GLASS_DEPART, 0.96, cap_top=False)
    em_warm.box(tx, 15.5, tz + 5.20, 1.2, 22.5, 0.28, GLASS_DEPART, 0.95, cap_top=False)

    # ── 3. SUB-CAB RADAR EQUIPMENT LEVEL & PERIMETER CATWALK DECK (y = 41.5..45.2m) ──
    steel.frustum(tx, tz, 6.3, 6.4, 41.5, 44.6, 12, STEEL_DARK, 0.92, cap_top=True)
    # Overhanging steel observation catwalk ring & perimeter handrail (r = 7.9m)
    steel.frustum(tx, tz, 6.6, 8.0, 44.2, 44.9, 12, STEEL_WHITE, 1.05, cap_top=True, cap_bot=True)
    steel.frustum(tx, tz, 8.0, 8.0, 44.9, 45.8, 12, STEEL_ALUM,  1.00, cap_top=False)

    # ── 4. FLARED 360-DEGREE PANORAMIC GREEN-TINTED GLASS ATC CAB (y = 45.0..50.6m) ──
    # Iconic outward-canted anti-glare green-tinted panoramic glass cab (r = 6.4m -> 8.5m)
    glass.frustum(tx, tz, 6.4, 8.5, 45.0, 50.6, 12, GLASS_ATC_GRN, 1.04, cap_top=False)
    # Flush proud illuminated ATC panoramic glass band (green-tinted by day, luminous golden cab interior at night!)
    em_warm.frustum(tx, tz, 6.72, 8.38, 45.8, 49.9, 12, GLASS_ATC_GRN, 1.02, cap_top=False)
    # Dark structural steel corner window mullions proud of glass around the flared 12-sided cab
    for i in range(12):
        a = (i / 12.0) * math.tau + math.pi / 12.0
        mx = tx + math.cos(a) * 7.62
        mz = tz + math.sin(a) * 7.62
        steel.box(mx, 45.1, mz, 0.38, 5.5, 0.38, STEEL_DARK, 0.92)

    # ── 5. CANTILEVERED CAB ROOF, GEODESIC RADAR DOME, ANTENNA MASTS & AVIATION BEACONS (y = 50.6..58.8m) ──
    # Overhanging sculpted cab roof & fascia (y = 50.6..52.3m)
    steel.frustum(tx, tz, 8.6, 9.2, 50.6, 51.6, 12, STEEL_WHITE, 1.08, cap_top=True, cap_bot=True)
    conc.frustum(tx, tz, 8.9, 8.2, 51.6, 52.4, 12, CONCRETE_WHITE, 1.05, cap_top=True)
    # White geodesic ASR airport surveillance radar dome (radome) on cab roof center
    conc.frustum(tx, tz, 2.2, 2.5, 52.4, 53.5, 10, CONCRETE_LIGHT, 1.00, cap_top=False)
    conc.dome(tx, tz, 53.4, 2.65, 2.85, segs=10, rings=4, hex_c=CONCRETE_WHITE, shade=1.08)

    # Twin tall tapered aviation VHF/radar antenna masts rising to 58.8m
    for mx, mz, mh in ((tx - 4.4, tz - 1.5, 6.4), (tx + 4.4, tz + 1.5, 5.4)):
        steel.frustum(mx, mz, 0.32, 0.12, 52.3, 52.3 + mh, 6, STEEL_ALUM, 1.04, cap_top=True)
        # Bright crimson aviation obstruction beacons at mast tips
        em_bcn.box(mx, 52.3 + mh, mz, 0.78, 0.78, 0.78, EM_BEACON_RED, 1.14)

    # Iconic bright aviation rotating beacon crown atop the white geodesic radome (y = 56.3..57.4m)
    steel.frustum(tx, tz, 0.42, 0.32, 56.1, 56.8, 6, STEEL_DARK, 0.95, cap_top=True)
    em_bcn.frustum(tx, tz, 0.75, 0.75, 56.8, 57.7, 8, EM_BEACON_GRN, 1.15, cap_top=True)
    # 4 perimeter cab-roof crimson aviation warning lights
    for i in range(4):
        a = (i / 4.0) * math.tau + math.pi / 4.0
        em_bcn.box(tx + math.cos(a) * 8.4, 52.4, tz + math.sin(a) * 8.4, 0.62, 0.62, 0.62, EM_BEACON_RED, 1.12)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    conc    = BucketBuilder("Terminal_Concrete", roughness=0.82, metallic=0.04)
    glass   = BucketBuilder("Aviation_Glass",    roughness=0.12, metallic=0.46)
    steel   = BucketBuilder("Airport_Steel",     roughness=0.25, metallic=0.72)
    em_warm = BucketBuilder("Night_Glow_Warm",   roughness=0.25, metallic=0.06,
                            emissive_rgb=(1.00, 0.84, 0.56), emissive_strength=1.22)
    em_bcn  = BucketBuilder("Night_Glow_Beacon", roughness=0.20, metallic=0.12,
                            emissive_rgb=(1.00, 0.28, 0.18), emissive_strength=2.35)

    build_terminal_concourse(conc, glass, steel, em_warm, em_bcn)

    # 6 Main Concourse Glazed Jetbridge Boarding Piers (SW airside apron +Z) + 1 SE Wing Gate = 7 Gates!
    for idx, gx in enumerate((-82.0, -57.0, -32.0, -7.0, 18.0, 42.0)):
        ang = 2.6 if (idx % 2 == 0) else -2.2
        add_jetbridge(conc, glass, steel, em_warm, gx, z_wall=-10.2, length=23.5, angle_x=ang)
    add_jetbridge(conc, glass, steel, em_warm, 60.0, z_wall=-7.0, length=21.0, angle_x=-2.0)

    build_atc_control_tower(conc, glass, steel, em_warm, em_bcn)

    objs = [b.to_object() for b in (conc, glass, steel, em_warm, em_bcn)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gimpo-airport] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[gimpo-airport] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
