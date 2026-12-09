"""
scripts/blender/gen_hero_amorepacific.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A35 Amorepacific Headquarters (아모레퍼시픽 본사, Yongsan-gu Hangangno 2-ga, 37.528942, 126.968488)
Zero-JS GLB Hero Asset (`public/models/heroes/amorepacific-hq.glb`) loaded via A25 GLTFLoader pipeline,
paired with `farShapes["amorepacific-hq"]` in `public/data/landmarks-meta.json` (`far: true`) for Yongsan skyline LOD.

Architecture (David Chipperfield Architects, local Three.js frame rotated by ry = -0.649 rad parallel to
Hangang-daero; local -X faces WNW Hangang-daero/Yongsan Station, local +Z faces SSW Han River,
local +X faces ESE Yongridan-gil, local -Z faces NNE Namsan/Yongsan Park):
  - Granite Plinth Skirt & Ground Plaza (y = -4.2..+0.6 m, 91.2 x 91.2 m):
      Deep -4.2 m honed charcoal-granite retaining skirt clearing the [-2.60..+0.74] m Yongsan HDEM slope
      with zero floating edges, broad perimeter granite plaza terrace steps, and >= 3.86 m car-road clearance.
  - Lifted Triple-Height Public Glass Atrium & Colonnade Base (y = +0.6..+15.0 m):
      Recessed full-height cool-silver lobby glazing (77.6 x 77.6 m) framed by exposed architectural
      concrete/granite perimeter piers, grand cantilevered aluminum transfer soffit, and warm ground atrium glow.
  - Monolithic 90 x 90 x 110 m White-Anodized-Aluminum Brise-Soleil Cube (y = +15.0..+110.0 m):
      Constructed as 4 perimeter structural wings framing an actual hollowed-out 32 x 32 m central sky-lit
      courtyard (5F courtyard garden deck & shallow reflecting pool at y = 30.0 m visible from above).
  - 3 Huge Multi-Story Elevated Sky-Garden Courtyards (Carved Deeply into Upper Facades):
      * West Sky-Garden  (y = 30.0..52.0 m, facing -X Hangang-daero / Yongsan Station)
      * South Sky-Garden (y = 54.0..76.0 m, facing +Z Han River)
      * East Sky-Garden  (y = 76.0..98.0 m, facing +X Yongridan-gil)
      Each carved opening connects deeply into the central courtyard with warm granite/timber garden terraces,
      lush multi-tone planted greenery & specimen courtyard trees, glazed inner walls, and warm illuminated soffits.
  - Rhythmic Vertical White Anodized Aluminum Brise-Soleil Fins:
      Signature translucent white-porcelain ("moon jar" / 달항아리) facade rhythm wrapping all 4 faces,
      cleanly interrupted around the 3 carved sky-garden voids, with crisp floor slab spandrels and roof parapet.
  - Architectural Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm porcelain-lantern glow inside the 3 recessed sky-garden voids & open ground public atrium
      (`Night_Glow_Atrium`), paired with staggered warm-white office bands behind the fins & rooftop beacons
      (`Night_Glow_Warm`). Daytime albedo matches natural glass/stone for 0 daytime glow leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Alum_White        (roughness 0.42, metallic 0.32, non-emissive)
  2. Granite_Garden    (roughness 0.82, metallic 0.04, non-emissive)
  3. Curtain_Glass     (roughness 0.14, metallic 0.44, non-emissive)
  4. Night_Glow_Atrium (roughness 0.26, metallic 0.06, warm sky-garden & public atrium lantern glow, TOD-modulated)
  5. Night_Glow_Warm   (roughness 0.24, metallic 0.08, staggered warm-white office bands & beacons, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_amorepacific.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "amorepacific-hq.glb")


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


# ── Curated David Chipperfield Amorepacific Moon-Jar Architectural Palette ────
ALUM_WHITE     = 0xebede9  # Signature matte white-porcelain anodized aluminum fins
ALUM_BRIGHT    = 0xf3f5f1  # Crisp roof parapet & cornice soffit aluminum
ALUM_SILVER    = 0xd4d8d4  # Subtle spandrel & secondary mullion silver-white
CONCRETE_PALE  = 0xcfcfc8  # Exposed architectural pale board-formed concrete piers
ALUM_DARK      = 0x43484e  # Recessed rooftop mechanical louvers & dark roof trim

GRANITE_SKIRT  = 0x676a6e  # Deep -4.2m honed charcoal-granite retaining skirt
GRANITE_PLAZA  = 0xbebcb6  # Pale honed Korean granite ground plaza & terrace deck
TERRACE_WARM   = 0xc7bea9  # Warm stone/timber elevated sky-garden terrace paving
GARDEN_DEEP    = 0x2f5e39  # Deep Korean pine/zelkova sky-garden tree canopy
GARDEN_MID     = 0x457948  # Mid-tone sunlit courtyard garden foliage
GARDEN_BRIGHT  = 0x5c9154  # Fresh upper leaf highlight in elevated sky-gardens
ROOF_DECK      = 0x74787d  # Clean rooftop gravel/concrete ballast deck

GLASS_CURTAIN  = 0x5a7384  # Crisp cool architectural silver-blue glass behind fins
GLASS_DEEP     = 0x3e5463  # Deeper shadowed courtyard & office glass variation
GLASS_ATRIUM   = 0x6d8999  # Bright clear double-height public atrium & sky-garden glass
POOL_WATER     = 0x4a7382  # Shallow central 5F courtyard reflecting pond

EM_BEACON_RED  = 0xee4438  # Rooftop corner aviation obstruction beacon (day lens)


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

    def box_bounds(self, x0, x1, y0, y1, z0, z1, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        self.box((x0 + x1) * 0.5, y0, (z0 + z1) * 0.5, x1 - x0, y1 - y0, z1 - z0,
                 hex_c, shade=shade, cap_top=cap_top, cap_bot=cap_bot)

    def crown_tree(self, cx, y0, cz, r, h, hex_c, shade=1.0):
        """Compact sculpted architectural courtyard specimen tree (octagonal layered canopy)."""
        # Slim dark trunk
        self.box(cx, y0, cz, 0.55, h * 0.45, 0.55, GRANITE_SKIRT, 0.85, cap_top=False)
        # 2-tier faceted botanical canopy (low-poly, reads cleanly from street & sky)
        yc0 = y0 + h * 0.38
        yc1 = y0 + h * 0.78
        yc2 = y0 + h
        segs = 6
        ring0, ring1 = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ring0.append((cx + math.cos(a) * r, yc0, cz + math.sin(a) * r))
            ring1.append((cx + math.cos(a) * r * 0.76, yc1, cz + math.sin(a) * r * 0.76))
        for i in range(segs):
            j = (i + 1) % segs
            fsh = 0.88 + 0.14 * math.cos((i / segs) * math.tau - 0.6)
            self.quad(ring0[i], ring0[j], ring1[j], ring1[i], hex_c, shade * fsh)
        # Cap top pyramid
        c_top = hex_rgb(hex_c, shade * 1.12)
        vt = self._v((cx, yc2, cz), (c_top[0], c_top[1], c_top[2], 1.0))
        vs = [self._v(p, (*hex_rgb(hex_c, shade * 1.02), 1.0)) for p in ring1]
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((vt, vs[i], vs[j]))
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


def build_base_and_atrium(alum, stone, glass, em_atrium):
    """Granite plinth skirt (-4.2..+0.6m) & lifted triple-height glazed public atrium (0.6..15.0m)."""
    # Deep -4.2m granite slope skirt clearing [-2.60..+0.74]m Yongsan HDEM grade
    stone.box(0.0, -4.20, 0.0, 91.2, 4.80, 91.2, GRANITE_SKIRT, 0.94, cap_top=False)
    # Honed pale Korean granite ground plaza terrace deck
    stone.box(0.0, 0.25, 0.0, 91.0, 0.55, 91.0, GRANITE_PLAZA, 1.02)
    # Subtle stepped entrance threshold on Hangang-daero (-X) & SSW (+Z) fronts
    stone.box(-45.2, -0.35, 0.0, 1.8, 0.65, 42.0, GRANITE_PLAZA, 1.00)
    stone.box(0.0, -0.35, 45.2, 42.0, 0.65, 1.8, GRANITE_PLAZA, 1.00)

    # Recessed triple-height public glass atrium core (78.0 x 78.0 m, y = 0.8..15.0m)
    # Leaves a generous 6.0 m deep covered public colonnade walk around all 4 sides!
    glass.box(0.0, 0.80, 0.0, 77.6, 14.20, 77.6, GLASS_ATRIUM, 0.98, cap_top=False)

    # Exposed monumental architectural concrete/aluminum perimeter piers lifting the 90m cube
    # 7 bays per side along +-43.4m (4 corner mega-piers + 5 intermediate columns per face)
    pier_coords = (-43.2, -28.8, -14.4, 0.0, 14.4, 28.8, 43.2)
    for u in pier_coords:
        is_corner = abs(u) > 40.0
        pw = 2.4 if is_corner else 1.55
        # -X and +X faces
        for sx in (-43.2, 43.2):
            if is_corner and sx > 0:
                pass
            alum.box(sx, 0.80, u, pw, 14.20, pw, CONCRETE_PALE, 0.99, cap_top=False)
        # -Z and +Z faces (skip corners already placed)
        if not is_corner:
            for sz in (-43.2, 43.2):
                alum.box(u, 0.80, sz, pw, 14.20, pw, CONCRETE_PALE, 0.99, cap_top=False)

    # Crisp cantilevered soffit ceiling & transfer fascia launching the floating cube (y = 14.4..15.8m)
    alum.box(0.0, 14.60, 0.0, 90.0, 1.20, 90.0, ALUM_BRIGHT, 1.04, cap_top=True, cap_bot=True)

    # Warm public atrium glow bands (flush proud of glass at +-39.0m, clearly visible between piers!)
    # Seamless silver-blue glass by day -> radiant museum/public atrium lantern at night!
    for side in (-1.0, 1.0):
        # Hangang-daero (-X) & Yongridan-gil (+X) atrium walls
        em_atrium.box(side * 39.02, 1.6, 0.0, 0.24, 11.4, 62.0, GLASS_ATRIUM, 1.00, cap_top=False)
        # Namsan (-Z) & Han River (+Z) atrium walls
        em_atrium.box(0.0, 1.6, side * 39.02, 62.0, 11.4, 0.24, GLASS_ATRIUM, 1.00, cap_top=False)
        # Subtle warm colonnade ceiling cove downlight strips
        em_atrium.box(side * 41.2, 14.44, 0.0, 1.4, 0.16, 74.0, ALUM_WHITE, 0.98, cap_top=False, cap_bot=True)
        em_atrium.box(0.0, 14.44, side * 41.2, 74.0, 0.16, 1.4, ALUM_WHITE, 0.98, cap_top=False, cap_bot=True)


def add_sky_garden(alum, stone, glass, em_atrium, face, y0, y1):
    """
    Carve & furnish one of the 3 monumental multi-story elevated sky-garden courtyards:
      face in ('W' (-X), 'S' (+Z), 'E' (+X))
      Span along face: [-16.0 .. +16.0] (32.0 m wide), depth: 28.0 m connecting straight to central courtyard!
    """
    h = y1 - y0
    # Warm stone/timber garden terrace floor slab (with raised planter curbs) & glowing soffit ceiling
    if face == 'W':
        # X in [-44.6 .. -16.0], Z in [-16.0 .. +16.0]
        stone.box_bounds(-44.6, -15.6, y0 - 0.8, y0 + 0.5, -16.2, 16.2, TERRACE_WARM, 1.02)
        alum.box_bounds(-44.8, -15.8, y1 - 0.6, y1 + 0.6, -16.4, 16.4, ALUM_BRIGHT, 1.04, cap_bot=True)
        # Glowing soffit canopy under upper bridge slab (bright warm skylight wash at night)
        em_atrium.box_bounds(-43.6, -17.0, y1 - 0.82, y1 - 0.60, -14.6, 14.6, ALUM_WHITE, 1.00, cap_top=False, cap_bot=True)
        # Recessed glazed side walls facing into the sky-garden void (Z = +-15.8)
        glass.box_bounds(-43.4, -16.2, y0 + 0.5, y1 - 0.6, -16.1, -15.6, GLASS_ATRIUM, 0.98, cap_top=False)
        glass.box_bounds(-43.4, -16.2, y0 + 0.5, y1 - 0.6,  15.6,  16.1, GLASS_ATRIUM, 0.98, cap_top=False)
        # Warm night glow panels flush inside the sky-garden side walls (facing inward!)
        em_atrium.box_bounds(-42.0, -17.4, y0 + 1.8, y1 - 2.0, -15.55, -15.35, GLASS_ATRIUM, 0.98, cap_top=False)
        em_atrium.box_bounds(-42.0, -17.4, y0 + 1.8, y1 - 2.0,  15.35,  15.55, GLASS_ATRIUM, 0.98, cap_top=False)
        # Crisp glass safety balustrade along outer sky-garden edge
        glass.box_bounds(-44.2, -43.9, y0 + 0.5, y0 + 2.1, -15.6, 15.6, GLASS_ATRIUM, 1.04)
        # Lush planted garden beds & specimen courtyard trees
        for bz in (-9.6, 0.0, 9.6):
            stone.box(-31.0, y0 + 0.5, bz, 20.0, 0.95, 5.2, GRANITE_PLAZA, 0.98)
            stone.box(-31.0, y0 + 1.45, bz, 18.8, 0.55, 4.2, GARDEN_DEEP, 1.02)
        for tx, tz, tr, th, tc in (
            (-36.5, -9.2, 3.6, 8.8, GARDEN_MID), (-24.5, -9.8, 3.2, 7.6, GARDEN_BRIGHT),
            (-33.0,  0.4, 4.0, 9.8, GARDEN_BRIGHT), (-22.0,  0.0, 3.0, 7.4, GARDEN_MID),
            (-36.0,  9.4, 3.5, 8.6, GARDEN_DEEP), (-25.0,  9.0, 3.4, 8.2, GARDEN_MID),
        ):
            stone.crown_tree(tx, y0 + 1.8, tz, tr, th, tc, 1.02)

    elif face == 'S':
        # X in [-16.0 .. +16.0], Z in [+16.0 .. +44.6]
        stone.box_bounds(-16.2, 16.2, y0 - 0.8, y0 + 0.5, 15.6, 44.6, TERRACE_WARM, 1.02)
        alum.box_bounds(-16.4, 16.4, y1 - 0.6, y1 + 0.6, 15.8, 44.8, ALUM_BRIGHT, 1.04, cap_bot=True)
        em_atrium.box_bounds(-14.6, 14.6, y1 - 0.82, y1 - 0.60, 17.0, 43.6, ALUM_WHITE, 1.00, cap_top=False, cap_bot=True)
        glass.box_bounds(-16.1, -15.6, y0 + 0.5, y1 - 0.6, 16.2, 43.4, GLASS_ATRIUM, 0.98, cap_top=False)
        glass.box_bounds( 15.6,  16.1, y0 + 0.5, y1 - 0.6, 16.2, 43.4, GLASS_ATRIUM, 0.98, cap_top=False)
        em_atrium.box_bounds(-15.55, -15.35, y0 + 1.8, y1 - 2.0, 17.4, 42.0, GLASS_ATRIUM, 0.98, cap_top=False)
        em_atrium.box_bounds( 15.35,  15.55, y0 + 1.8, y1 - 2.0, 17.4, 42.0, GLASS_ATRIUM, 0.98, cap_top=False)
        glass.box_bounds(-15.6, 15.6, y0 + 0.5, y0 + 2.1, 43.9, 44.2, GLASS_ATRIUM, 1.04)
        for bx in (-9.6, 0.0, 9.6):
            stone.box(bx, y0 + 0.5, 31.0, 5.2, 0.95, 20.0, GRANITE_PLAZA, 0.98)
            stone.box(bx, y0 + 1.45, 31.0, 4.2, 0.55, 18.8, GARDEN_DEEP, 1.02)
        for tx, tz, tr, th, tc in (
            (-9.4, 36.2, 3.6, 8.8, GARDEN_MID), (-9.6, 24.5, 3.2, 7.6, GARDEN_BRIGHT),
            ( 0.2, 33.2, 4.0, 9.6, GARDEN_BRIGHT), ( 0.0, 22.4, 3.1, 7.4, GARDEN_MID),
            ( 9.5, 36.0, 3.5, 8.6, GARDEN_DEEP), ( 9.2, 24.8, 3.3, 8.0, GARDEN_MID),
        ):
            stone.crown_tree(tx, y0 + 1.8, tz, tr, th, tc, 1.02)

    elif face == 'E':
        # X in [+16.0 .. +44.6], Z in [-16.0 .. +16.0]
        stone.box_bounds(15.6, 44.6, y0 - 0.8, y0 + 0.5, -16.2, 16.2, TERRACE_WARM, 1.02)
        alum.box_bounds(15.8, 44.8, y1 - 0.6, y1 + 0.6, -16.4, 16.4, ALUM_BRIGHT, 1.04, cap_bot=True)
        em_atrium.box_bounds(17.0, 43.6, y1 - 0.82, y1 - 0.60, -14.6, 14.6, ALUM_WHITE, 1.00, cap_top=False, cap_bot=True)
        glass.box_bounds(16.2, 43.4, y0 + 0.5, y1 - 0.6, -16.1, -15.6, GLASS_ATRIUM, 0.98, cap_top=False)
        glass.box_bounds(16.2, 43.4, y0 + 0.5, y1 - 0.6,  15.6,  16.1, GLASS_ATRIUM, 0.98, cap_top=False)
        em_atrium.box_bounds(17.4, 42.0, y0 + 1.8, y1 - 2.0, -15.55, -15.35, GLASS_ATRIUM, 0.98, cap_top=False)
        em_atrium.box_bounds(17.4, 42.0, y0 + 1.8, y1 - 2.0,  15.35,  15.55, GLASS_ATRIUM, 0.98, cap_top=False)
        glass.box_bounds(43.9, 44.2, y0 + 0.5, y0 + 2.1, -15.6, 15.6, GLASS_ATRIUM, 1.04)
        for bz in (-9.6, 0.0, 9.6):
            stone.box(31.0, y0 + 0.5, bz, 20.0, 0.95, 5.2, GRANITE_PLAZA, 0.98)
            stone.box(31.0, y0 + 1.45, bz, 18.8, 0.55, 4.2, GARDEN_DEEP, 1.02)
        for tx, tz, tr, th, tc in (
            (36.2, -9.4, 3.6, 8.8, GARDEN_MID), (24.5, -9.6, 3.2, 7.6, GARDEN_BRIGHT),
            (33.2,  0.2, 4.0, 9.6, GARDEN_BRIGHT), (22.4,  0.0, 3.1, 7.4, GARDEN_MID),
            (36.0,  9.5, 3.5, 8.6, GARDEN_DEEP), (24.8,  9.2, 3.3, 8.0, GARDEN_MID),
        ):
            stone.crown_tree(tx, y0 + 1.8, tz, tr, th, tc, 1.02)


def build_cube_wings_and_courtyard(alum, stone, glass, em_atrium, em_warm):
    """
    Build the monolithic 90 x 90 x 110 m courtyard cube as 4 perimeter structural wings with:
      - Actual hollowed-out 32 x 32 m central courtyard (5F garden deck + reflecting pool at y = 30.0 m)
      - 3 deeply carved multi-story sky-garden voids (W: 30..52m, S: 54..76m, E: 76..98m)
      - Rhythmic vertical white anodized aluminum brise-soleil fins & horizontal spandrel bands
      - Staggered warm-white office glow bands + illuminated sky-gardens at night
    """
    # ── 1. LOWER TRANSFER & 5F CENTRAL COURTYARD PODIUM (y = 15.8..30.0 m) ──
    # Solid lower perimeter block enclosing the 3F-4F museum/auditorium & supporting the 5F courtyard deck
    glass.box_bounds(-43.6, 43.6, 15.8, 30.0, -43.6, 43.6, GLASS_CURTAIN, 0.98, cap_top=False)
    # 5F Central Courtyard Garden Deck & Shallow Reflecting Pond (y = 30.0 m, X[-16..16], Z[-16..16])
    stone.box(0.0, 29.4, 0.0, 33.2, 0.80, 33.2, TERRACE_WARM, 1.02)
    glass.box(0.0, 30.2, 0.0, 18.0, 0.16, 18.0, POOL_WATER, 1.04)  # Iconic central courtyard reflecting pond
    stone.box(-12.2, 30.2, 0.0, 4.4, 0.70, 22.0, GARDEN_DEEP, 1.00)
    stone.box( 12.2, 30.2, 0.0, 4.4, 0.70, 22.0, GARDEN_DEEP, 1.00)
    for tx, tz in ((-12.2, -7.5), (-12.2, 7.5), (12.2, -7.5), (12.2, 7.5)):
        stone.crown_tree(tx, 30.8, tz, 3.2, 7.6, GARDEN_MID, 1.02)

    # ── 2. FOUR STRUCTURAL CORNER MASSES (full height y = 30.0..108.6 m) ──
    # Corners: NW (-43.6..-16, -43.6..-16), NE (16..43.6, -43.6..-16),
    #          SW (-43.6..-16,  16..43.6), SE (16..43.6,  16..43.6)
    for x0, x1 in ((-43.6, -16.0), (16.0, 43.6)):
        for z0, z1 in ((-43.6, -16.0), (16.0, 43.6)):
            glass.box_bounds(x0, x1, 30.0, 108.6, z0, z1, GLASS_CURTAIN, 0.98, cap_top=False)
            stone.box_bounds(x0 - 0.6, x1 + 0.6, 108.4, 109.2, z0 - 0.6, z1 + 0.6, ROOF_DECK, 0.96, cap_top=True)

    # ── 3. FOUR CENTER BRIDGE BAYS (carved cleanly for the 3 sky-garden voids!) ──
    # North Center Bay (-Z, X[-16..16], Z[-43.6..-16.0]): solid full height 30.0..108.6 m
    glass.box_bounds(-16.0, 16.0, 30.0, 108.6, -43.6, -16.0, GLASS_CURTAIN, 0.96, cap_top=False)
    stone.box_bounds(-16.0, 16.0, 108.4, 109.2, -44.2, -15.4, ROOF_DECK, 0.96, cap_top=True)

    # West Center Bay (-X, X[-43.6..-16.0], Z[-16..16]): CARVED VOID y = 30.0..52.0 m -> bridge y = 52.0..108.6 m
    glass.box_bounds(-43.6, -16.0, 52.0, 108.6, -16.0, 16.0, GLASS_CURTAIN, 0.98, cap_top=False)
    stone.box_bounds(-44.2, -15.4, 108.4, 109.2, -16.0, 16.0, ROOF_DECK, 0.96, cap_top=True)

    # South Center Bay (+Z, X[-16..16], Z[16.0..43.6]): CARVED VOID y = 54.0..76.0 m -> below 30..54m, above 76..108.6m
    glass.box_bounds(-16.0, 16.0, 30.0, 54.0, 16.0, 43.6, GLASS_CURTAIN, 1.00, cap_top=False)
    glass.box_bounds(-16.0, 16.0, 76.0, 108.6, 16.0, 43.6, GLASS_CURTAIN, 1.00, cap_top=False)
    stone.box_bounds(-16.0, 16.0, 108.4, 109.2, 15.4, 44.2, ROOF_DECK, 0.96, cap_top=True)

    # East Center Bay (+X, X[16.0..43.6], Z[-16..16]): CARVED VOID y = 76.0..98.0 m -> below 30..76m, above 98..108.6m
    glass.box_bounds(16.0, 43.6, 30.0, 76.0, -16.0, 16.0, GLASS_CURTAIN, 0.97, cap_top=False)
    glass.box_bounds(16.0, 43.6, 98.0, 108.6, -16.0, 16.0, GLASS_CURTAIN, 0.97, cap_top=False)
    stone.box_bounds(15.4, 44.2, 108.4, 109.2, -16.0, 16.0, ROOF_DECK, 0.96, cap_top=True)

    # Furnish all 3 elevated sky-garden courtyards!
    add_sky_garden(alum, stone, glass, em_atrium, 'W', 30.0, 52.0)
    add_sky_garden(alum, stone, glass, em_atrium, 'S', 54.0, 76.0)
    add_sky_garden(alum, stone, glass, em_atrium, 'E', 76.0, 98.0)

    # ── 4. HORIZONTAL WHITE ALUMINUM FLOOR SPANDREL BANDS (18 bands from y=20..105m) ──
    # Split cleanly around each sky-garden void so the carved openings stay 100% hollow & unobstructed!
    spandrel_ys = [20.5 + i * 5.0 for i in range(18)]  # 20.5 .. 105.5 m
    for sy in spandrel_ys:
        sh = 0.72
        # North (-Z) face: continuous X[-45..45]
        alum.box(0.0, sy, -44.2, 89.6, sh, 1.2, ALUM_SILVER, 1.01, cap_top=False)
        # West (-X) face: split if inside West void (30..52m)
        if 29.8 < sy < 52.2:
            alum.box(-44.2, sy, -30.5, 1.2, sh, 28.6, ALUM_SILVER, 1.00, cap_top=False)
            alum.box(-44.2, sy,  30.5, 1.2, sh, 28.6, ALUM_SILVER, 1.00, cap_top=False)
        else:
            alum.box(-44.2, sy, 0.0, 1.2, sh, 89.6, ALUM_SILVER, 1.00, cap_top=False)
        # South (+Z) face: split if inside South void (54..76m)
        if 53.8 < sy < 76.2:
            alum.box(-30.5, sy, 44.2, 28.6, sh, 1.2, ALUM_SILVER, 1.02, cap_top=False)
            alum.box( 30.5, sy, 44.2, 28.6, sh, 1.2, ALUM_SILVER, 1.02, cap_top=False)
        else:
            alum.box(0.0, sy, 44.2, 89.6, sh, 1.2, ALUM_SILVER, 1.02, cap_top=False)
        # East (+X) face: split if inside East void (76..98m)
        if 75.8 < sy < 98.2:
            alum.box(44.2, sy, -30.5, 1.2, sh, 28.6, ALUM_SILVER, 0.99, cap_top=False)
            alum.box(44.2, sy,  30.5, 1.2, sh, 28.6, ALUM_SILVER, 0.99, cap_top=False)
        else:
            alum.box(44.2, sy, 0.0, 1.2, sh, 89.6, ALUM_SILVER, 0.99, cap_top=False)

    # ── 5. RHYTHMIC VERTICAL WHITE ANODIZED ALUMINUM BRISE-SOLEIL FINS ──
    # 21 fins per face (every 4.35 m across [-43.5..+43.5]), cleanly segmented around each sky-garden void!
    # Also add subtle vertical depth variation (1.0..1.45 m) matching Chipperfield's real sun-shading rhythm!
    n_fins = 21
    fin_us = [-43.5 + i * (87.0 / (n_fins - 1)) for i in range(n_fins)]

    def emit_fin_segments(face, u, idx):
        in_void = abs(u) < 15.6
        # Chipperfield varied brise-soleil blade depth for organic porcelain sheen
        depth = 1.18 + 0.24 * ((idx * 3) % 3)
        thick = 0.44
        col = ALUM_WHITE if (idx % 2 == 0) else ALUM_BRIGHT
        if face == 'N':
            segs = [(15.6, 110.0)]
        elif face == 'W':
            segs = [(15.6, 30.0), (52.0, 110.0)] if in_void else [(15.6, 110.0)]
        elif face == 'S':
            segs = [(15.6, 54.0), (76.0, 110.0)] if in_void else [(15.6, 110.0)]
        else:  # 'E'
            segs = [(15.6, 76.0), (98.0, 110.0)] if in_void else [(15.6, 110.0)]

        for ya, yb in segs:
            hh = yb - ya
            if face == 'W':
                alum.box(-44.4 - depth * 0.2, ya, u, depth, hh, thick, col, 1.02, cap_top=False)
            elif face == 'E':
                alum.box( 44.4 + depth * 0.2, ya, u, depth, hh, thick, col, 0.99, cap_top=False)
            elif face == 'S':
                alum.box(u, ya,  44.4 + depth * 0.2, thick, hh, depth, col, 1.03, cap_top=False)
            else:  # 'N'
                alum.box(u, ya, -44.4 - depth * 0.2, thick, hh, depth, col, 0.97, cap_top=False)

    for idx, u in enumerate(fin_us):
        emit_fin_segments('W', u, idx)
        emit_fin_segments('S', u, idx)
        emit_fin_segments('E', u, idx)
        emit_fin_segments('N', u, idx)

    # Crisp corner vertical aluminum box pilasters framing the 4 monolithic cube edges
    for sx in (-44.7, 44.7):
        for sz in (-44.7, 44.7):
            alum.box(sx, 15.0, sz, 1.25, 95.0, 1.25, ALUM_BRIGHT, 1.05)

    # ── 6. ROOF PARAPET, CENTRAL COURTYARD FRAME, MECHANICAL SCREENS & BEACONS ──
    # Outer 90.4 x 90.4 m crisp white parapet crown (y = 108.6..110.4 m)
    alum.box(0.0, 108.6, -44.6, 90.4, 1.80, 1.2, ALUM_BRIGHT, 1.06)
    alum.box(0.0, 108.6,  44.6, 90.4, 1.80, 1.2, ALUM_BRIGHT, 1.06)
    alum.box(-44.6, 108.6, 0.0, 1.2, 1.80, 88.0, ALUM_BRIGHT, 1.04)
    alum.box( 44.6, 108.6, 0.0, 1.2, 1.80, 88.0, ALUM_BRIGHT, 1.04)
    # Inner 32 x 32 m courtyard roof parapet framing the central void from above
    alum.box(0.0, 108.4, -15.6, 32.4, 1.40, 1.0, ALUM_WHITE, 1.04)
    alum.box(0.0, 108.4,  15.6, 32.4, 1.40, 1.0, ALUM_WHITE, 1.04)
    alum.box(-15.6, 108.4, 0.0, 1.0, 1.40, 30.4, ALUM_WHITE, 1.02)
    alum.box( 15.6, 108.4, 0.0, 1.0, 1.40, 30.4, ALUM_WHITE, 1.02)
    # Recessed low dark mechanical louver screens on NE & SW roof corners
    alum.box( 30.0, 109.2, -30.0, 18.0, 2.2, 18.0, ALUM_DARK, 0.94)
    alum.box(-30.0, 109.2,  30.0, 18.0, 2.2, 18.0, ALUM_DARK, 0.94)
    # 4 corner rooftop aviation obstruction beacons (subtle red lenses)
    for sx in (-43.2, 43.2):
        for sz in (-43.2, 43.2):
            alum.box(sx, 110.4, sz, 0.35, 1.4, 0.35, ALUM_DARK, 0.96)
            em_warm.box(sx, 111.8, sz, 0.65, 0.65, 0.65, EM_BEACON_RED, 1.12)

    # ── 7. STAGGERED WARM-WHITE ARCHITECTURAL OFFICE FLOOR BANDS (NIGHT GLOW) ──
    # Placed flush proud of the curtain-wall glass (at +-43.78m, behind the outer fins at +-44.6m!)
    # Uses daytime GLASS_CURTAIN vertex color -> 0 daytime glow leak, glowing warmly through the white fins at night!
    lit_ys = (22.0, 27.0, 32.0, 37.0, 42.0, 47.0, 56.5, 61.5, 66.5, 71.5, 78.5, 83.5, 88.5, 93.5, 101.0)
    for idx, ly in enumerate(lit_ys):
        y0, y1 = ly, ly + 2.9
        # Left bay ([-41..-18]), Center bay ([-14..+14]), Right bay ([+18..+41])
        bays = ((-29.5, 11.0), (0.0, 13.0), (29.5, 11.0))
        for b_i, (bu, hbw) in enumerate(bays):
            # Realistic 75% lit office floor rhythm
            if ((idx * 5 + b_i * 3) % 4) == 0:
                continue
            # West (-X) face (outward normal -X)
            if not (b_i == 1 and 29.5 < ly < 52.0):
                em_warm.quad((-43.78, y0, bu - hbw), (-43.78, y0, bu + hbw),
                             (-43.78, y1, bu + hbw), (-43.78, y1, bu - hbw), GLASS_CURTAIN, 0.98)
            # South (+Z) face (outward normal +Z)
            if not (b_i == 1 and 53.5 < ly < 76.0):
                em_warm.quad((bu - hbw, y0, 43.78), (bu + hbw, y0, 43.78),
                             (bu + hbw, y1, 43.78), (bu - hbw, y1, 43.78), GLASS_CURTAIN, 0.99)
            # East (+X) face (outward normal +X)
            if not (b_i == 1 and 75.5 < ly < 98.0):
                em_warm.quad((43.78, y0, bu + hbw), (43.78, y0, bu - hbw),
                             (43.78, y1, bu - hbw), (43.78, y1, bu + hbw), GLASS_CURTAIN, 0.96)
            # North (-Z) face (outward normal -Z)
            if ((idx + b_i) % 3) != 0:
                em_warm.quad((bu + hbw, y0, -43.78), (bu - hbw, y0, -43.78),
                             (bu - hbw, y1, -43.78), (bu + hbw, y1, -43.78), GLASS_CURTAIN, 0.95)

    # Central courtyard inner warm glow bands visible through the 3 carved sky-gardens!
    for cy in (35.0, 45.0, 60.0, 70.0, 82.0, 92.0):
        # Inner North wall of central courtyard (Z = -15.85, facing +Z into courtyard/South void!)
        em_atrium.box(0.0, cy, -15.85, 28.0, 3.0, 0.18, GLASS_DEEP, 0.96, cap_top=False)
        # Inner East/West walls where solid
        if cy > 53.0:
            em_atrium.box(-15.85, cy, 0.0, 0.18, 3.0, 28.0, GLASS_DEEP, 0.95, cap_top=False)
        if cy < 75.0:
            em_atrium.box( 15.85, cy, 0.0, 0.18, 3.0, 28.0, GLASS_DEEP, 0.95, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    alum      = BucketBuilder("Alum_White",        roughness=0.42, metallic=0.32)
    stone     = BucketBuilder("Granite_Garden",    roughness=0.82, metallic=0.04)
    glass     = BucketBuilder("Curtain_Glass",     roughness=0.14, metallic=0.44)
    em_atrium = BucketBuilder("Night_Glow_Atrium", roughness=0.26, metallic=0.06,
                              emissive_rgb=(1.00, 0.85, 0.56), emissive_strength=1.45)
    em_warm   = BucketBuilder("Night_Glow_Warm",   roughness=0.24, metallic=0.08,
                              emissive_rgb=(1.00, 0.91, 0.72), emissive_strength=1.12)

    build_base_and_atrium(alum, stone, glass, em_atrium)
    build_cube_wings_and_courtyard(alum, stone, glass, em_atrium, em_warm)

    objs = [b.to_object() for b in (alum, stone, glass, em_atrium, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[amorepacific-hq] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[amorepacific-hq] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
