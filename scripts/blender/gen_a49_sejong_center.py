"""
scripts/blender/gen_a49_sejong_center.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A49 Jongno-gu Sejong-daero Sejong Center for the Performing Arts - Grand Theater
(종로구 세종대로 세종문화회관 대극장, 37.572615, 126.975650)
Zero-JS GLB Hero Asset (`public/models/heroes/sejong-center.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["sejong-center"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = +0.019 rad matching exact OSM footprint
c_-1_-2 #109 along the west flank of Gwanghwamun Plaza & Sejong-daero; +X faces Gwanghwamun Plaza
directly east, south-west wing stays strictly clear of Sejong Arts Building c_-1_-2 #108 at lz >= +35.8):
  - Deep Perimeter Foundation Skirt & Ceremonial Granite Staircase (y = -3.80..+3.20 m):
      Continuous -3.80 m granite retaining skirt absorbing the 38.81..42.21 m DEM gradient across
      the 122 m x 80 m footprint, rising to a monumental ceremonial grand staircase (11 wide granite
      risers spanning 58 m along +X) flanked by stepped stone cheek walls and north/south plaza decks.
  - 1978 Iconic Monumental Fluted Stone Colonnade & Bicheon Relief Flanking Pylons (y = +3.20..+22.2 m):
      10 towering double-height vertical fluted travertine rectangular pillars (lx = +49.5 m) framed
      by the landmark solid travertine flanking walls bearing sculpted layered horizontal/vertical
      stone relief motifs inspired by the famous Bicheon (celestial maiden) facade reliefs.
  - Overhanging Cantilevered Korean Eave-Inspired Curved Roof Slab (Cheoma, y = +22.2..+26.6 m):
      Dramatic 6 m cantilevered roof slab projecting to lx = +55.8 m with an upturned concave curved
      eave cornice profile, dark bronze-charcoal fascia, rhythmic dentil ribs, and a recessed
      coffered bronze soffit ceiling with linear architectural downlights.
  - Recessed Grand Lobby Curtainwall, Main Auditorium & Rear Flytower Stagehouse:
      Deeply recessed warm-lit double-height glass lobby facade behind the colonnade with bronze
      mullions and mezzanine balcony band, stepped travertine main auditorium drum (h = 28.8 m)
      with rhythmic side pilasters, commanding rear stagehouse flytower (h = 44.2 m matching OSM
      45.0 m) with dark rooftop mechanical louvre crown, and stepped SW backstage wing (h = 16.5 m).
  - Night-Only Architectural Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm golden-amber grand lobby curtainwall glazing, colonnade soffit uplight bands washing
      the 10 fluted pillars, stair landing accents, and subtle upper auditorium clerestory glow.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plinth_Stairs       (roughness 0.80, metallic 0.04, non-emissive)
  2. Travertine_Colonnade        (roughness 0.72, metallic 0.05, non-emissive)
  3. Bronze_Eave_Fascia          (roughness 0.44, metallic 0.44, non-emissive)
  4. Lobby_Curtainwall_Glass     (roughness 0.16, metallic 0.64, non-emissive)
  5. Night_Glow_Lobby_Colonnade  (roughness 0.22, metallic 0.06, warm lobby & colonnade uplights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a49_sejong_center.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "sejong-center.glb")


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


# Sejong Center Curated 1978 Korean Modernist Stone & Bronze Palette
SKIRT_GRANITE   = 0x62605b  # Deep foundation retaining skirt
PODIUM_GRANITE  = 0xbdb9b0  # Pale Korean granite plaza terrace & stair landings
STEP_TREAD      = 0xc9c4ba  # Ceremonial front granite stair treads
STEP_RISER      = 0x9b968c  # Shadowed stair risers & curb edges

TRAV_MAIN       = 0xded7c8  # Warm Korean granite/travertine primary walls & fluted columns
TRAV_LIGHT      = 0xe8e2d5  # Sun-catching fluted ridges, relief crests & cornice tops
TRAV_SHADOW     = 0xc5bdb0  # Recessed pillar flutes, horizontal reveals & side wall recesses
TRAV_RELIEF     = 0xd4cab8  # Sculpted Bicheon relief panels on monumental north/south pylons
ROOF_GRAVEL     = 0x706e69  # Upper auditorium & stagehouse stone-gravel roof deck

BRONZE_FASCIA   = 0x35322e  # Signature dark bronze-charcoal cantilevered Cheoma fascia
BRONZE_SOFFIT   = 0x453e36  # Warm dark-bronze coffered colonnade underside soffit
BRONZE_TRIM     = 0x2a2724  # Deep bronze mullions, portal frames & mechanical louvres
BRONZE_ACCENT   = 0x5d5244  # Recessed eave dentil ribs & bronze transom rails

GLASS_LOBBY     = 0x1e2c39  # Deep reflective daytime grand lobby curtainwall
GLASS_SPANDREL  = 0x26313b  # Mezzanine slab & clerestory glass spandrel

DAY_LOBBY_GL    = 0x364452  # Calm blue-gray lobby glass by day (glows warm golden-amber at night)
DAY_SOFFIT_LED  = 0xe2d8c5  # Recessed colonnade ceiling light strips by day
DAY_UPLIGHT_CAP = 0xd6cab4  # Column base uplight wash strips by day

SKIRT_Y = -3.80
DECK_Y  = 3.20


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
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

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


def build_plinth_and_stairs(plinth, bronze, em_warm):
    """
    Continuous -3.80 m foundation skirt + monumental granite podium + iconic wide front
    ceremonial staircase facing directly onto Gwanghwamun Plaza & Sejong-daero (+X).
    Respects exact south-west notch for Sejong Arts Building c_-1_-2 #108 (lz >= +35.8 for lx <= +33).
    """
    # 1. East Ceremonial Portico Podium (lx = +34..+53.5, lz = -38.2..+39.6)
    plinth.box(43.75, SKIRT_Y, 0.7, 19.5, DECK_Y - SKIRT_Y, 77.8, SKIRT_GRANITE, 0.94, cap_top=True)
    plinth.box(43.75, DECK_Y - 0.16, 0.7, 19.8, 0.18, 78.2, PODIUM_GRANITE, 1.04, cap_top=True)

    # 2. Main Auditorium Base Plinth (lx = -22..+34, lz = -37.2..+34.4 -> strictly clear of #108!)
    plinth.box(6.0, SKIRT_Y, -1.4, 56.0, DECK_Y - SKIRT_Y, 71.6, SKIRT_GRANITE, 0.93, cap_top=True)
    plinth.box(6.0, DECK_Y - 0.16, -1.4, 56.4, 0.18, 72.0, PODIUM_GRANITE, 1.02, cap_top=True)

    # 3. Rear Flytower Base Plinth (lx = -59.5..-22, lz = -37.0..+12.5)
    plinth.box(-40.75, SKIRT_Y, -12.25, 37.5, DECK_Y - SKIRT_Y, 49.5, SKIRT_GRANITE, 0.92, cap_top=True)
    plinth.box(-40.75, DECK_Y - 0.16, -12.25, 37.8, 0.18, 49.8, PODIUM_GRANITE, 1.01, cap_top=True)

    # 4. SW Backstage Annex Plinth (lx = -51.5..-22, lz = +12.5..+26.0)
    plinth.box(-36.75, SKIRT_Y, 19.25, 29.5, DECK_Y - SKIRT_Y, 13.5, SKIRT_GRANITE, 0.92, cap_top=True)
    plinth.box(-36.75, DECK_Y - 0.16, 19.25, 29.8, 0.18, 13.8, PODIUM_GRANITE, 1.01, cap_top=True)

    # 5. Monumental Wide Front Ceremonial Staircase (+X facing Sejong-daero & Gwanghwamun Plaza!)
    # 8 broad granite risers descending from DECK_Y (+3.20 m) down to -1.20 m across lz = -27.5..+28.9 (56.4 m wide!)
    n_steps = 8
    stair_z_center = 0.7
    stair_width_z = 56.4
    x_top = 53.5
    step_run = 0.92
    y_bot = -1.20
    step_rise = (DECK_Y - y_bot) / n_steps
    for i in range(n_steps):
        y_top_i = DECK_Y - (i + 1) * step_rise
        x_front = x_top + (i + 1) * step_run
        w_x = x_front - 52.8
        plinth.box(52.8 + w_x * 0.5, SKIRT_Y, stair_z_center, w_x, y_top_i - SKIRT_Y,
                   stair_width_z, STEP_TREAD if i % 2 == 0 else STEP_RISER, 1.02, cap_top=True)

    # Subtle warm linear architectural step lights at top & mid landing
    for y_l, x_l in ((DECK_Y - 0.16, 53.56), (DECK_Y - 4 * step_rise - 0.14, 53.5 + 4 * step_run + 0.05)):
        em_warm.box(x_l, y_l, stair_z_center, 0.10, 0.12, stair_width_z - 2.0, DAY_SOFFIT_LED, 1.04, cap_top=False)

    # Monumental Flanking Granite Cheek Walls & Plaza Balustrades (North & South of Grand Staircase)
    for z_cheek, z_span in ((-33.0, 10.6), (34.4, 10.6)):
        plinth.box(57.2, SKIRT_Y, z_cheek, 7.6, (DECK_Y + 0.85) - SKIRT_Y, z_span, PODIUM_GRANITE, 0.98, cap_top=True)
        plinth.box(57.2, DECK_Y + 0.80, z_cheek, 7.9, 0.22, z_span + 0.2, STEP_TREAD, 1.06, cap_top=True)

    # Center ceremonial bronze handrail dividers on the wide staircase (3 rhythmic runs)
    for rz in (-14.0, 0.7, 15.4):
        bronze.box(57.1, 1.65, rz, 7.2, 0.14, 0.16, BRONZE_TRIM, 0.96, cap_top=True)


def build_colonnade_and_cheoma_roof(trav, bronze, glass, em_warm):
    """
    Sejong Center's unmistakable 1978 East Front:
      - 10 towering double-height vertical fluted travertine pillars (y = +3.2..+22.2 m)
      - Solid travertine N/S flanking pylons with sculpted layered Bicheon relief bands
      - Deeply recessed warm-lit grand lobby glass curtainwall behind the colonnade
      - Iconic overhanging cantilevered Korean Cheoma (curved eave) roof slab projecting to lx = +55.8 m
    """
    col_y0 = DECK_Y
    col_y1 = 22.20
    col_h = col_y1 - col_y0

    # 1. 10 Monumental Double-Height Fluted Travertine Pillars (lx = +49.6 m, lz = -24.5..+25.9 m)
    pillar_zs = [-24.5 + i * 5.6 for i in range(10)]
    for pz in pillar_zs:
        # Stepped granite plinth pedestal at base
        trav.box(49.6, col_y0, pz, 2.55, 0.72, 2.95, TRAV_SHADOW, 0.96, cap_top=True)
        # Main rectangular fluted pillar shaft (2.15 m x 2.45 m)
        trav.box(49.6, col_y0 + 0.72, pz, 2.15, col_h - 1.48, 2.45, TRAV_MAIN, 1.02, cap_top=False)
        # Bold vertical sculpted stone fluting ribs on East (+X) face (2 crisp flanking ribs framing a deep center flute!)
        for fz in (-0.72, 0.72):
            trav.box(50.78, col_y0 + 0.85, pz + fz, 0.30, col_h - 1.75, 0.54, TRAV_LIGHT, 1.07, cap_top=False)
        # Stepped sculptural modern-Korean capital bracket (Gongpo-inspired modernist block)
        trav.box(49.6, col_y1 - 0.76, pz, 2.85, 0.76, 3.15, TRAV_LIGHT, 1.04, cap_top=True, cap_bot=True)
        # Night architectural uplight bar washing the east fluted face of every pillar!
        em_warm.box(50.94, col_y0 + 0.76, pz, 0.16, 0.45, 1.95, DAY_UPLIGHT_CAP, 1.04, cap_top=True)

    # 2. Monumental Solid Travertine Flanking Pylons (N & S corners of East Facade with Bicheon Reliefs!)
    for z_pylon, z_span in ((-33.2, 9.6), (34.6, 9.6)):
        trav.box(46.65, col_y0, z_pylon, 10.3, col_h, z_span, TRAV_MAIN, 1.00, cap_top=True)
        # Recessed sculptural Bicheon relief frame on East (+X) face
        trav.box(51.92, col_y0 + 2.2, z_pylon, 0.32, 14.8, z_span - 1.8, TRAV_SHADOW, 0.94, cap_top=True)
        # Layered sculptural relief bands (4 bold flowing horizontal tiers + 2 carved vertical framing ribs)
        for ry in (6.2, 9.6, 13.0, 16.4):
            trav.box(52.14, ry, z_pylon, 0.28, 1.10, z_span - 2.6, TRAV_RELIEF, 1.07, cap_top=True)
        for rz_off in (-2.0, 2.0):
            trav.box(52.10, col_y0 + 3.2, z_pylon + rz_off, 0.22, 12.8, 0.78, TRAV_LIGHT, 1.05, cap_top=True)
        # Warm architectural wall-washer glow bar at base of each Bicheon relief panel
        em_warm.box(52.18, col_y0 + 2.05, z_pylon, 0.18, 0.34, z_span - 2.4, DAY_UPLIGHT_CAP, 1.06, cap_top=True)
        # Side architectural vertical stone ribs facing north / south
        out_z = z_pylon - z_span * 0.5 - 0.18 if z_pylon < 0 else z_pylon + z_span * 0.5 + 0.18
        for rx in (44.0, 48.2):
            trav.box(rx, col_y0 + 0.4, out_z, 0.85, col_h - 0.8, 0.36, TRAV_LIGHT, 1.04, cap_top=False)

    # 3. Recessed Double-Height Grand Lobby Glass Curtainwall (lx = +42.4, lz = -28.4..+29.8)
    lobby_w_z = 58.2
    lobby_cz = 0.7
    glass.box(41.8, col_y0, lobby_cz, 1.6, col_h - 0.2, lobby_w_z, GLASS_LOBBY, 1.00, cap_top=False)
    # Warm night-glowing grand lobby interior glass pane (calm blue-gray by day, rich golden-amber at night!)
    em_warm.quad(
        (42.68, col_y0 + 0.4, lobby_cz + lobby_w_z * 0.48),
        (42.68, col_y0 + 0.4, lobby_cz - lobby_w_z * 0.48),
        (42.68, col_y1 - 0.8, lobby_cz - lobby_w_z * 0.48),
        (42.68, col_y1 - 0.8, lobby_cz + lobby_w_z * 0.48),
        DAY_LOBBY_GL, 1.04,
    )
    # Crisp dark bronze vertical mullions & mezzanine horizontal floor slab bands
    for mz in (-22.0, -14.0, -6.0, 2.0, 10.0, 18.0, 26.0):
        bronze.box(42.82, col_y0, float(mz), 0.36, col_h - 0.2, 0.26, BRONZE_TRIM, 0.96, cap_top=False)
    for my, mh in ((col_y0 + 4.4, 0.45), (col_y0 + 9.4, 0.90), (col_y0 + 14.5, 0.48)):
        bronze.box(42.86, my, lobby_cz, 0.44, mh, lobby_w_z, BRONZE_FASCIA, 0.98, cap_top=True, cap_bot=True)
    # Grand Central Entrance Bronze Portal Canopies (3 grand bay doorways)
    for ez in (-11.2, 0.7, 12.6):
        bronze.box(43.6, col_y0 + 4.1, ez, 2.2, 0.45, 7.4, BRONZE_FASCIA, 1.00, cap_top=True, cap_bot=True)
        em_warm.box(43.8, col_y0 + 4.02, ez, 1.4, 0.10, 6.2, DAY_SOFFIT_LED, 1.06, cap_bot=True)

    # 4. Iconic Overhanging Cantilevered Korean Eave-Inspired Curved Roof Slab (Cheoma Profile!)
    roof_cz = 0.7
    roof_len_z = 80.2
    bronze.box(46.2, col_y1 - 0.05, roof_cz, 18.0, 0.55, roof_len_z - 1.2, BRONZE_SOFFIT, 0.96, cap_top=True, cap_bot=True)
    # Rhythmic recessed coffer ribs across the overhanging colonnade soffit
    for cz_rib in (-30.0, -18.0, -6.0, 6.0, 18.0, 30.0):
        bronze.box(48.8, col_y1 - 0.26, float(cz_rib), 12.6, 0.24, 0.54, BRONZE_ACCENT, 1.00, cap_bot=True)
    # Continuous warm architectural colonnade soffit cove light lines
    em_warm.box(46.6, col_y1 - 0.14, lobby_cz, 0.55, 0.12, lobby_w_z, DAY_SOFFIT_LED, 1.05, cap_bot=True)
    em_warm.box(52.8, col_y1 - 0.14, lobby_cz, 0.45, 0.12, lobby_w_z + 10.0, DAY_SOFFIT_LED, 1.05, cap_bot=True)

    # Stepped cantilevered dark-bronze & travertine curved Cheoma eave profile (4 sweeping upward-flaring tiers!)
    eave_tiers = [
        (22.45, 0.70, 37.0, 53.7, 0.0, bronze, BRONZE_FASCIA, 0.96),
        (23.15, 0.80, 37.0, 54.6, 0.6, trav,   TRAV_MAIN,     1.02),
        (23.95, 0.82, 37.0, 55.4, 1.2, bronze, BRONZE_FASCIA, 0.98),
        (24.77, 0.95, 37.0, 56.1, 1.8, trav,   TRAV_LIGHT,    1.07),
    ]
    for y0, h, xb, xf, zpad, bkt, col, sh in eave_tiers:
        cx_t = (xb + xf) * 0.5
        wx_t = xf - xb
        bkt.box(cx_t, y0, roof_cz, wx_t, h, roof_len_z + zpad * 2.0, col, sh, cap_top=True, cap_bot=True)

    # Signature upturned Korean Cheoma curved eave crest along the front +X roof edge (8 smooth segments!)
    n_seg = 8
    z_min_c, z_max_c = -41.6, 43.0
    for i in range(n_seg):
        t0 = i / n_seg
        t1 = (i + 1) / n_seg
        za = z_min_c + (z_max_c - z_min_c) * t0
        zb = z_min_c + (z_max_c - z_min_c) * t1
        u0 = 2.0 * t0 - 1.0
        u1 = 2.0 * t1 - 1.0
        lift0 = 1.15 * (u0 ** 4)
        lift1 = 1.15 * (u1 ** 4)
        ya0, yb0 = 25.68 + lift0, 25.68 + lift1
        ya1, yb1 = ya0 + 0.56, yb0 + 0.56
        # Front bronze-capped upturned Cheoma fascia (+X outward face: z from zb to za!)
        bronze.quad((56.25, yb0, zb), (56.25, ya0, za), (56.25, ya1, za), (56.25, yb1, zb), BRONZE_FASCIA, 1.02)
        # Top pitched roof slope sweeping back to lx = +37.5 (+Y upward face)
        trav.quad((37.5, 25.85, zb), (56.25, yb1, zb), (56.25, ya1, za), (37.5, 25.85, za), TRAV_LIGHT, 1.05)


def build_auditorium_and_flytower(trav, bronze, glass, em_warm):
    """
    Main Auditorium Hall (lx = -22..+41.5, lz = -36.6..+34.0 -> strictly clear of #108!)
    + Rear Stagehouse Flytower (lx = -59.0..-20.0, lz = -36.2..+11.8, h = 44.2 m matching OSM 45 m!)
    + SW Backstage Wing (lx = -51.0..-20.0, lz = +11.8..+25.4, h = 16.5 m matching OSM notch!).
    """
    aud_cx, aud_cz = 9.8, -1.3
    aud_w, aud_d = 63.6, 70.6
    trav.box(aud_cx, DECK_Y, aud_cz, aud_w, 25.4, aud_d, TRAV_MAIN, 0.98, cap_top=True)
    bronze.box(aud_cx, 12.2, aud_cz, aud_w + 0.3, 0.65, aud_d + 0.3, BRONZE_FASCIA, 0.96, cap_top=True, cap_bot=True)
    bronze.box(aud_cx, 23.4, aud_cz, aud_w + 0.4, 2.20, aud_d + 0.4, BRONZE_TRIM, 0.94, cap_top=True, cap_bot=True)
    trav.box(aud_cx, 25.6, aud_cz, aud_w + 1.8, 3.20, aud_d + 1.8, TRAV_LIGHT, 1.04, cap_top=True, cap_bot=True)
    trav.box(aud_cx, 28.8, aud_cz, aud_w - 2.0, 0.35, aud_d - 2.0, ROOF_GRAVEL, 0.92, cap_top=True)

    # Rhythmic vertical travertine side pilasters along North (-Z) & South (+Z) auditorium flanks
    for px in (-16.0, -6.0, 4.0, 14.0, 24.0, 34.0):
        trav.box(px, DECK_Y, -36.9, 1.55, 22.4, 0.75, TRAV_LIGHT, 1.04, cap_top=False)
        trav.box(px, DECK_Y, 34.3, 1.55, 22.4, 0.75, TRAV_LIGHT, 1.04, cap_top=False)

    # Subtle warm night clerestory glow along North & South upper auditorium band (y = 23.8..25.1)
    em_warm.quad((-18.0, 23.85, -36.85), (36.0, 23.85, -36.85),
                 (36.0, 25.05, -36.85), (-18.0, 25.05, -36.85), DAY_LOBBY_GL, 1.02)
    em_warm.quad((36.0, 23.85, 34.25), (-18.0, 23.85, 34.25),
                 (-18.0, 25.05, 34.25), (36.0, 25.05, 34.25), DAY_LOBBY_GL, 1.02)

    # 2. Commanding Rear Flytower Stagehouse (lx = -59.0..-20.0, lz = -36.0..+11.8, top = 44.2 m!)
    fly_cx, fly_cz = -39.5, -12.1
    fly_w, fly_d = 39.0, 47.8
    trav.box(fly_cx, DECK_Y, fly_cz, fly_w, 25.8, fly_d, TRAV_MAIN, 0.96, cap_top=True)
    trav.box(fly_cx + 1.5, 29.0, fly_cz, fly_w - 5.0, 12.2, fly_d - 6.0, TRAV_MAIN, 1.00, cap_top=True)
    for fz in (-26.0, -14.0, -2.0):
        trav.box(-56.7, 29.2, fz, 0.70, 11.8, 1.45, TRAV_LIGHT, 1.04, cap_top=False)
        trav.box(-20.3, 29.2, fz, 0.70, 11.8, 1.45, TRAV_LIGHT, 1.05, cap_top=False)
    for fx in (-48.0, -34.0):
        trav.box(fx, 29.2, -33.2, 1.45, 11.8, 0.70, TRAV_LIGHT, 1.04, cap_top=False)
        trav.box(fx, 29.2, 9.0, 1.45, 11.8, 0.70, TRAV_LIGHT, 1.04, cap_top=False)
    bronze.box(fly_cx + 1.5, 41.2, fly_cz, fly_w - 4.4, 2.2, fly_d - 5.4, BRONZE_TRIM, 0.96, cap_top=True)
    trav.box(fly_cx + 1.5, 43.4, fly_cz, fly_w - 3.6, 0.85, fly_d - 4.6, TRAV_LIGHT, 1.05, cap_top=True, cap_bot=True)
    trav.box(fly_cx + 1.5, 44.25, fly_cz, fly_w - 6.0, 0.25, fly_d - 7.0, ROOF_GRAVEL, 0.90, cap_top=True)

    # 3. SW Backstage / Rehearsal Wing (lx = -51.0..-20.0, lz = +11.8..+25.4, h = 16.5 m)
    sw_cx, sw_cz = -35.5, 18.6
    trav.box(sw_cx, DECK_Y, sw_cz, 31.0, 13.3, 13.6, TRAV_SHADOW, 0.98, cap_top=True)
    bronze.box(sw_cx, 15.6, sw_cz, 31.4, 0.95, 14.0, BRONZE_FASCIA, 0.96, cap_top=True, cap_bot=True)
    glass.box(sw_cx, 7.6, 25.45, 24.0, 3.2, 0.22, GLASS_SPANDREL, 1.00, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plinth  = BucketBuilder("Granite_Plinth_Stairs",      roughness=0.80, metallic=0.04)
    trav    = BucketBuilder("Travertine_Colonnade",       roughness=0.72, metallic=0.05)
    bronze  = BucketBuilder("Bronze_Eave_Fascia",         roughness=0.44, metallic=0.44)
    glass   = BucketBuilder("Lobby_Curtainwall_Glass",    roughness=0.16, metallic=0.64)
    em_warm = BucketBuilder("Night_Glow_Lobby_Colonnade", roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.95)

    build_plinth_and_stairs(plinth, bronze, em_warm)
    build_colonnade_and_cheoma_roof(trav, bronze, glass, em_warm)
    build_auditorium_and_flytower(trav, bronze, glass, em_warm)

    objs = [b.to_object() for b in (plinth, trav, bronze, glass, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[sejong-center] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[sejong-center] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
