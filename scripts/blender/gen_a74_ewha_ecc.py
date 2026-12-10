"""
scripts/blender/gen_a74_ewha_ecc.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A74 Seodaemun-gu Ewha Womans University ECC (이화여자대학교 ECC, Dominique Perrault 2008)
(37.561121, 126.946441, ry = -0.6214 rad, demY = 60.00 m, h = 19.0 m,
 aligned precisely along the real surveyed canyon promenade spine r#48 and replacing the single
 rooftop pavilion footprint c_-6_1 #78; preserves campus perimeter road r#50, west halls #62/#63,
 east Posco/Student Union #64, and campus buildings 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/ewha-ecc.glb`, +0 B JS), paired with
`farShapes["ewha-ecc"]` in `public/data/landmarks-meta.json`.

Architecture (Dominique Perrault's iconic sunken canyon valley sliced cleanly through the hillside):
  - Terrain-matched 212 m Sunken Canyon Promenade (lz = +104 at SW Main Gate entrance -> lz = -108 at NE crest):
    * Open 21 m-wide sky-lit pedestrian canyon floor hugging cleanly above the real 16.5 m uphill
      hillside DEM slope (y = -12.6 m at SW portal rising smoothly to +2.8 m at mid-north valley)
      in warm pale travertine stone with linear architectural floor accent lights.
    * Monumental Ascending Outdoor Grand Staircase (lz = -22..-96, width 20.6 m): 24 crisp wide
      granite stair flights & intermediate landings climbing dramatically from the canyon floor
      (y = +2.8 m) up to the NE Campus Overlook Plaza (y = +14.4 m), with warm glowing riser strips,
      and a gracefully terraced north-east stone descent connecting to the upper Ewha campus hill.
  - Twin Tapering Reflective Glass & Vertical Stainless-Steel Louver Valley Walls (lx = -10.5 & +10.5):
    * Iconic sheer silver-blue reflective glass curtain walls rising 8.5..12.2 m above the canyon
      floor on both flanks along the entire 212 m cut, articulated with dense rhythmic vertical
      brushed stainless-steel louver fins, horizontal floor spandrel bands, recessed campus gallery
      portals, and warm glowing interior classroom/atrium glass ribbons illuminating the canyon at night!
  - Sculpted Landscaped Green-Roof Park Terraces on Both Flanks:
    * West wing (lx = -28.6..-10.5 at SW clearing #62 at -31.7, flaring cleanly to -33.5..-10.5
      north of #62) and East wing (lx = +10.5..+33.8 clearing #64 at +41.7 and road r#50 at +43.9..+48.2).
    * Sweeping multi-tone terraced green-roof campus park hills, pale-stone rooftop pedestrian paths,
      brushed-steel canyon parapet guardrails, sunken glazed skylight light-wells, and the sleek
      northeast rooftop glass pavilion (replacing #78) glowing softly at night!
    * Deep architectural concrete retaining skirts plunging cleanly below the hillside DEM (-17.5 m
      at SW, -5.0 m at NE) for zero floating edges from every viewing angle.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. ECC_Stainless_Steel  (roughness 0.28, metallic 0.78, non-emissive)
  2. ECC_Canyon_Glass     (roughness 0.10, metallic 0.72, non-emissive)
  3. ECC_Green_Roof_Park  (roughness 0.84, metallic 0.02, non-emissive)
  4. ECC_Travertine_Plaza (roughness 0.62, metallic 0.06, non-emissive)
  5. ECC_Concrete_Skirt   (roughness 0.74, metallic 0.06, non-emissive)
  6. ECC_Valley_Warm_Glow (roughness 0.18, metallic 0.08, warm architectural canyon walls, stairs & skylights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a74_ewha_ecc.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "ewha-ecc.glb")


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


# Authentic Dominique Perrault Ewha ECC palette
STEEL_BRIGHT    = 0xcad2da
STEEL_LOUVER    = 0xb4bec8
STEEL_FRAME     = 0x626c76

GLASS_VALLEY    = 0x2b4a66
GLASS_SKYLIGHT  = 0x3b6282

LAWN_RICH       = 0x5c8549
LAWN_MEADOW     = 0x6c9456
LAWN_SLOPE      = 0x4f743f

STONE_TRAV      = 0xddd6c8
STONE_STAIR     = 0xe6e0d4
STONE_PATH      = 0xcfc7b8

CONC_WALL       = 0x8f8c86
CONC_SKIRT      = 0x686560

DAY_VALLEY_GLOW = 0x365672
DAY_STAIR_GLOW  = 0x9c8660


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.94)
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

    def loft_prism(self, z0, z1, prof0, prof1, hex_c, shade=1.0, cap_z0=True, cap_z1=True):
        """
        Loft a 4-corner cross-section from z0 to z1 with guaranteed outward normals.
        Each profile is [(x_in, y_bot), (x_out, y_bot), (x_out, y_top_out), (x_in, y_top_in)]
        ordered CCW when viewed looking toward -Z (i.e. from +Z side, x_out > x_in for East wing).
        Automatically handles both West (x_out < x_in) and East (x_out > x_in) wings!
        """
        # Determine signed 2D area in (x, y) to ensure outward normals
        area2 = 0.0
        for i in range(4):
            xA, yA = prof0[i]
            xB, yB = prof0[(i + 1) % 4]
            area2 += xA * yB - xB * yA
        p0 = list(prof0) if area2 > 0 else list(reversed(prof0))
        p1 = list(prof1) if area2 > 0 else list(reversed(prof1))

        c_bot = hex_rgb(hex_c, shade * 0.93)
        c_top = hex_rgb(hex_c, shade * 1.06)
        r_bot = (c_bot[0], c_bot[1], c_bot[2], 1.0)
        r_top = (c_top[0], c_top[1], c_top[2], 1.0)
        y_mid = 0.5 * (min(p[1] for p in p0) + max(p[1] for p in p0))

        v0 = [self._v((x, y, z0), r_top if y >= y_mid else r_bot) for (x, y) in p0]
        v1 = [self._v((x, y, z1), r_top if y >= y_mid else r_bot) for (x, y) in p1]

        # Note: z1 > z0 means moving toward +Z; in right-handed (X, Y, Z),
        # CCW in (X, Y) has +Z normal. So for side face from z0 -> z1:
        # (v0[i], v0[j], v1[j], v1[i]) points outward!
        for i in range(4):
            j = (i + 1) % 4
            try:
                self.bm.faces.new((v0[i], v0[j], v1[j], v1[i])).smooth = False
            except ValueError:
                pass
        if cap_z1:  # +Z cap (outward normal +Z -> CCW in X-Y = v1[0..3])
            try:
                self.bm.faces.new(v1).smooth = False
            except ValueError:
                pass
        if cap_z0:  # -Z cap (outward normal -Z -> CW in X-Y = reversed(v0))
            try:
                self.bm.faces.new(list(reversed(v0))).smooth = False
            except ValueError:
                pass

    def quad_3d(self, p0, p1, p2, p3, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        rc = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rc) for p in (p0, p1, p2, p3)]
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

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb is not None and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (
                self.emissive_rgb[0], self.emissive_rgb[1], self.emissive_rgb[2], 1.0
            )
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def dem_west_max_rel(z):
    """Upper envelope of surveyed Ewha DEM across canyon width lx=[-11..+11] (relative to demY=60.0 m)."""
    # Surveyed west-edge DEM knots: z=+104:-9.2, +70:-5.5, +40:-1.4, +10:+0.8, -20:+2.2, -108:+2.4
    knots = [(-112.0, 2.4), (-20.0, 2.2), (10.0, 0.8), (40.0, -1.4), (70.0, -5.5), (108.0, -9.8)]
    if z <= knots[0][0]:
        return knots[0][1]
    for i in range(len(knots) - 1):
        za, ya = knots[i]
        zb, yb = knots[i + 1]
        if za <= z <= zb:
            t = (z - za) / (zb - za)
            return ya + (yb - ya) * t
    return knots[-1][1]


def canyon_floor_y(z):
    """Open canyon floor stays cleanly +1.0 m above the highest west-edge DEM across the full 21.2 m canyon!"""
    return dem_west_max_rel(z) + 1.05


def roof_crest_y(z):
    """
    Dominique Perrault's iconic sweeping wedge-arch roofline along the canyon edge (|lx| = 10.6 m):
      - Low & crisp at SW Main Gate portal (z = +104: y = +0.6 m, wall height = 8.9 m above floor)
      - Sweeps gracefully upward to crest (z = -20..-90: y = +16.6..+17.2 m, wall height = 13.4 m)
      - Gently tapers at NE campus overlook (z = -106: y = +15.8 m)
    """
    knots = [
        (-106.0, 15.8),
        (-86.0,  16.8),
        (-40.0,  17.2),
        (-15.0,  16.2),
        (20.0,   12.6),
        (55.0,    7.8),
        (85.0,    3.6),
        (104.0,   0.6),
    ]
    if z <= knots[0][0]:
        return knots[0][1]
    for i in range(len(knots) - 1):
        za, ya = knots[i]
        zb, yb = knots[i + 1]
        if za <= z <= zb:
            t = (z - za) / (zb - za)
            return ya + (yb - ya) * t
    return knots[-1][1]


def wing_outer_x(side, z):
    """
    Outer flank edge of West (side=-1) and East (side=+1) ECC green-roof terraces:
      - West wing strictly clears B#62 (lx = -31.7, lz = +30..+65) -> stays within -28.4!
      - East wing strictly clears B#64 (lx = +41.7) & road r#50 (lx = +43.9..+48.2) -> tapers cleanly!
    """
    if side < 0:
        if z > 20.0:
            return -28.4 + max(0.0, (z - 70.0) / 34.0) * 5.2
        return -33.2
    else:
        if z > 55.0:
            return 33.4 - ((z - 55.0) / 49.0) * 8.2
        return 33.4


def build_ewha_ecc(steel, glass, lawn, stone, conc, glow):
    canyon_hw = 10.6  # Central canyon half-width (21.2 m open valley!)

    # =========================================================================
    # 1. SUNKEN CANYON FLOOR PROMENADE (lz = +104 -> -22, open width 21.2 m)
    #    Hugs cleanly above the real uphill DEM slope so ZERO terrain pokes through!
    # =========================================================================
    z_floor_segs = [104.0, 86.0, 68.0, 50.0, 32.0, 14.0, -4.0, -22.0]
    for i in range(len(z_floor_segs) - 1):
        z1 = z_floor_segs[i]      # larger z (more SW)
        z0 = z_floor_segs[i + 1]  # smaller z (more NE)
        y1 = canyon_floor_y(z1)
        y0 = canyon_floor_y(z0)
        # Solid travertine canyon floor deck slab with deep -7.5 m concrete under-skirt
        p0 = [(-canyon_hw - 0.6, y0 - 7.5), (canyon_hw + 0.6, y0 - 7.5), (canyon_hw + 0.6, y0), (-canyon_hw - 0.6, y0)]
        p1 = [(-canyon_hw - 0.6, y1 - 7.5), (canyon_hw + 0.6, y1 - 7.5), (canyon_hw + 0.6, y1), (-canyon_hw - 0.6, y1)]
        stone.loft_prism(z0, z1, p0, p1, STONE_TRAV if i % 2 == 0 else STONE_PATH, 1.02, cap_z0=(i == len(z_floor_segs) - 2), cap_z1=(i == 0))

        # Twin glowing recessed architectural linear plaza edge strips along both canyon wall bases
        for side in (-1.0, 1.0):
            gx = side * (canyon_hw - 0.95)
            glow.quad_3d(
                (gx - 0.28, y0 + 0.06, z0),
                (gx + 0.28, y0 + 0.06, z0),
                (gx + 0.28, y1 + 0.06, z1),
                (gx - 0.28, y1 + 0.06, z1),
                DAY_STAIR_GLOW, 1.05,
            )

    # Welcoming SW Main-Gate stone entry steps descending smoothly from canyon portal (+104) to grade (+112)
    y_sw_top = canyon_floor_y(104.0)
    for si in range(6):
        sy_top = y_sw_top - (si + 1) * 0.95
        sz_pos = 104.7 + si * 1.25
        stone.box(0.0, -16.5, sz_pos, canyon_hw * 2.0 + 1.0 + si * 0.8, sy_top + 16.5, 1.32,
                  STONE_STAIR if si % 2 == 0 else STONE_TRAV, 1.03 - si * 0.015, cap_top=True)

    # =========================================================================
    # 2. MONUMENTAL ASCENDING OUTDOOR GRAND STAIRCASE (lz = -22 -> -96, width 21.2 m)
    #    Dominique Perrault's signature monumental staircase rising from canyon floor
    #    (+3.25 m) up to the NE Campus Overlook Plaza (+16.2 m) + NE descent terrace!
    # =========================================================================
    n_steps = 18
    z_st_start, z_st_end = -22.0, -96.0
    y_st_start, y_st_end = canyon_floor_y(-22.0), 16.2
    step_dz = (z_st_start - z_st_end) / n_steps
    step_dy = (y_st_end - y_st_start) / n_steps

    # Deep concrete support wedge beneath the grand staircase
    conc.loft_prism(
        z_st_end, z_st_start,
        [(-canyon_hw - 0.4, -3.5), (canyon_hw + 0.4, -3.5), (canyon_hw + 0.4, y_st_end - 0.4), (-canyon_hw - 0.4, y_st_end - 0.4)],
        [(-canyon_hw - 0.4, -3.5), (canyon_hw + 0.4, -3.5), (canyon_hw + 0.4, y_st_start - 0.4), (-canyon_hw - 0.4, y_st_start - 0.4)],
        CONC_SKIRT, 0.96, cap_z0=True, cap_z1=False,
    )

    for si in range(n_steps):
        zs = z_st_start - (si + 0.5) * step_dz
        ys = y_st_start + si * step_dy
        is_landing = (si % 6 == 5)
        stone.box(0.0, ys - 0.35, zs, canyon_hw * 2.0 + 0.2, step_dy + 0.35, step_dz + 0.14,
                  STONE_STAIR if not is_landing else STONE_TRAV, 1.04 - 0.01 * (si % 2), cap_top=True)
        # Warm glowing architectural LED step-riser strip on every 3rd step & major landing
        if si % 3 == 2:
            glow.box(0.0, ys + step_dy * 0.52, zs + step_dz * 0.52, canyon_hw * 1.88, 0.18, 0.18, DAY_STAIR_GLOW, 1.08)

    # Upper NE Overlook Plaza deck (lz = -96..-106, y = 16.2 m) + terraced NE campus descent stairs (lz = -106..-114)
    stone.box(0.0, -3.5, -101.0, canyon_hw * 2.0 + 0.6, 19.7, 10.2, STONE_TRAV, 1.04, cap_top=True)
    for di in range(6):
        dy_top = 15.2 - di * 2.1
        dz_pos = -106.6 - di * 1.35
        stone.box(0.0, -3.5, dz_pos, canyon_hw * 1.8 - di * 0.8, dy_top + 3.5, 1.45, STONE_PATH, 1.02 - di * 0.02, cap_top=True)

    # =========================================================================
    # 3. TWIN TAPERING REFLECTIVE GLASS & VERTICAL STAINLESS-STEEL LOUVER CANYON WALLS
    #    + LANDSCAPED GREEN-ROOF PARK TERRACES ON BOTH WEST & EAST FLANKS
    # =========================================================================
    z_knots = [104.0, 74.0, 44.0, 14.0, -22.0, -56.0, -86.0, -106.0]

    for side in (-1.0, 1.0):
        x_in = side * canyon_hw
        x_in_glass = side * (canyon_hw + 0.12)
        x_in_glow  = side * (canyon_hw - 0.06)
        x_in_fin   = side * (canyon_hw - 0.24)

        for i in range(len(z_knots) - 1):
            z1 = z_knots[i]      # SW end of segment (larger z)
            z0 = z_knots[i + 1]  # NE end of segment (smaller z)
            y_r0 = roof_crest_y(z0)
            y_r1 = roof_crest_y(z1)
            y_b0 = dem_west_max_rel(z0) - 8.5
            y_b1 = dem_west_max_rel(z1) - 8.5

            x_out0 = wing_outer_x(side, z0)
            x_out1 = wing_outer_x(side, z1)
            # Gentle landscaped outward slope on the green roof (drops 4.2..4.8 m from canyon crest to outer lawn edge)
            y_ro0 = max(dem_west_max_rel(z0) + 1.2, y_r0 - 4.6)
            y_ro1 = max(dem_west_max_rel(z1) + 1.2, y_r1 - 4.6)

            # A. Structural architectural concrete wing volume & deep hillside retaining skirt
            x_core_in = side * (canyon_hw + 0.55)
            conc.loft_prism(
                z0, z1,
                [(x_core_in, y_b0), (x_out0, y_b0), (x_out0, y_ro0 - 0.45), (x_core_in, y_r0 - 0.45)],
                [(x_core_in, y_b1), (x_out1, y_b1), (x_out1, y_ro1 - 0.45), (x_core_in, y_r1 - 0.45)],
                CONC_WALL if i == 0 else CONC_SKIRT, 1.04 if i == 0 else 0.98,
                cap_z0=(i == len(z_knots) - 2), cap_z1=(i == 0),
            )

            # B. Sculpted Landscaped Green-Roof Park Terrace Slab (0.55 m rich green turf layer on top!)
            x_mid0 = x_in + (x_out0 - x_in) * 0.46
            x_mid1 = x_in + (x_out1 - x_in) * 0.46
            y_rm0 = y_r0 - 1.5
            y_rm1 = y_r1 - 1.5
            # Inner upper green-roof terrace band
            lawn.loft_prism(
                z0, z1,
                [(x_in, y_r0 - 0.55), (x_mid0, y_rm0 - 0.55), (x_mid0, y_rm0), (x_in, y_r0)],
                [(x_in, y_r1 - 0.55), (x_mid1, y_rm1 - 0.55), (x_mid1, y_rm1), (x_in, y_r1)],
                LAWN_RICH if i % 2 == 0 else LAWN_MEADOW, 1.03,
                cap_z0=(i == len(z_knots) - 2), cap_z1=(i == 0),
            )
            # Outer lower green-roof slope terrace band
            lawn.loft_prism(
                z0, z1,
                [(x_mid0, y_rm0 - 0.55), (x_out0, y_ro0 - 0.55), (x_out0, y_ro0), (x_mid0, y_rm0)],
                [(x_mid1, y_rm1 - 0.55), (x_out1, y_ro1 - 0.55), (x_out1, y_ro1), (x_mid1, y_rm1)],
                LAWN_SLOPE if i % 2 == 0 else LAWN_RICH, 1.00,
                cap_z0=(i == len(z_knots) - 2), cap_z1=(i == 0),
            )

            # Pale travertine rooftop park walkway ribbon winding along the mid-terrace green roof
            pw = 1.6
            stone.quad_3d(
                (x_mid0 - pw, y_rm0 + 0.08, z0),
                (x_mid0 + pw, y_rm0 + 0.08, z0),
                (x_mid1 + pw, y_rm1 + 0.08, z1),
                (x_mid1 - pw, y_rm1 + 0.08, z1),
                STONE_PATH, 1.03,
            )

            # C. Crisp Brushed Stainless-Steel Canyon Roof Coping & Glass-Rail Parapet along crest
            steel.loft_prism(
                z0, z1,
                [(x_in - side * 0.25, y_r0 - 0.65), (x_in + side * 0.65, y_r0 - 0.65), (x_in + side * 0.65, y_r0 + 0.85), (x_in - side * 0.25, y_r0 + 0.85)],
                [(x_in - side * 0.25, y_r1 - 0.65), (x_in + side * 0.65, y_r1 - 0.65), (x_in + side * 0.65, y_r1 + 0.85), (x_in - side * 0.25, y_r1 + 0.85)],
                STEEL_BRIGHT, 1.06,
                cap_z0=(i == len(z_knots) - 2), cap_z1=(i == 0),
            )

            # D. Sheer Reflective Silver-Blue Curtain-Wall Canyon Facade facing the central valley!
            # Compute floor/stair height along this segment so wall spans cleanly down into floor
            yf0 = canyon_floor_y(z0) - 0.6 if z0 >= -22.0 else (y_st_start + ((z_st_start - max(z0, z_st_end)) / (z_st_start - z_st_end)) * (y_st_end - y_st_start) - 1.2)
            yf1 = canyon_floor_y(z1) - 0.6 if z1 >= -22.0 else (y_st_start + ((z_st_start - max(z1, z_st_end)) / (z_st_start - z_st_end)) * (y_st_end - y_st_start) - 1.2)
            if y_r0 - yf0 > 1.2 or y_r1 - yf1 > 1.2:
                # Outward normal faces INTO the canyon (-side in X!)
                if side > 0:
                    # East wall normal = -X
                    glass.quad_3d((x_in_glass, yf0, z0), (x_in_glass, yf1, z1), (x_in_glass, y_r1 - 0.5, z1), (x_in_glass, y_r0 - 0.5, z0), GLASS_VALLEY, 1.04)
                else:
                    # West wall normal = +X
                    glass.quad_3d((x_in_glass, yf1, z1), (x_in_glass, yf0, z0), (x_in_glass, y_r0 - 0.5, z0), (x_in_glass, y_r1 - 0.5, z1), GLASS_VALLEY, 1.04)

                # Twin warm glowing interior glass gallery & classroom bands along the canyon wall!
                for frac0, frac1 in ((0.18, 0.44), (0.56, 0.84)):
                    gy0a = yf0 + (y_r0 - 0.5 - yf0) * frac0
                    gy0b = yf0 + (y_r0 - 0.5 - yf0) * frac1
                    gy1a = yf1 + (y_r1 - 0.5 - yf1) * frac0
                    gy1b = yf1 + (y_r1 - 0.5 - yf1) * frac1
                    if (gy0b - gy0a) > 0.6 or (gy1b - gy1a) > 0.6:
                        if side > 0:
                            glow.quad_3d((x_in_glow, gy0a, z0), (x_in_glow, gy1a, z1), (x_in_glow, gy1b, z1), (x_in_glow, gy0b, z0), DAY_VALLEY_GLOW, 1.05)
                        else:
                            glow.quad_3d((x_in_glow, gy1a, z1), (x_in_glow, gy0a, z0), (x_in_glow, gy0b, z0), (x_in_glow, gy1b, z1), DAY_VALLEY_GLOW, 1.05)

                # Horizontal brushed-steel floor spandrel mullion bar dividing lower & upper glass levels
                ym0 = yf0 + (y_r0 - 0.5 - yf0) * 0.50
                ym1 = yf1 + (y_r1 - 0.5 - yf1) * 0.50
                steel.loft_prism(
                    z0, z1,
                    [(x_in - side * 0.28, ym0 - 0.24), (x_in + side * 0.30, ym0 - 0.24), (x_in + side * 0.30, ym0 + 0.24), (x_in - side * 0.28, ym0 + 0.24)],
                    [(x_in - side * 0.28, ym1 - 0.24), (x_in + side * 0.30, ym1 - 0.24), (x_in + side * 0.30, ym1 + 0.24), (x_in - side * 0.28, ym1 + 0.24)],
                    STEEL_FRAME, 1.04, cap_z0=False, cap_z1=False,
                )

        # E. Iconic Dense Vertical Stainless-Steel Louver Fins lining BOTH 212 m Canyon Walls!
        for k in range(25):
            fz = 100.0 - k * 8.4
            if fz < -102.0:
                break
            yr = roof_crest_y(fz) - 0.35
            yf = canyon_floor_y(fz) if fz >= -22.0 else (y_st_start + ((z_st_start - max(fz, z_st_end)) / (z_st_start - z_st_end)) * (y_st_end - y_st_start) - 0.4)
            fh = yr - yf
            if fh > 1.5:
                steel.box(x_in_fin, yf, fz, 0.56, fh, 0.28, STEEL_LOUVER, 1.04 + 0.03 * (k % 2), cap_top=False)

    # =========================================================================
    # 4. ROOFTOP GLASS SKYLIGHT LIGHT-WELLS & NE GLASS PAVILION (replacing #78)
    # =========================================================================
    # Sunken rectangular glazed skylight light-wells punching through the green-roof terraces
    for sx, sz, sw, sd in (
        (-21.0,  22.0, 5.4, 14.0),
        (-21.5, -34.0, 5.8, 16.0),
        (-21.5, -76.0, 5.4, 12.0),
        ( 21.5,  24.0, 5.4, 14.0),
        ( 22.0, -32.0, 5.8, 16.0),
    ):
        yr = roof_crest_y(sz) - 1.4
        steel.box(sx, yr - 0.4, sz, sw + 0.7, 1.35, sd + 0.7, STEEL_FRAME, 1.05, cap_top=True)
        glass.box(sx, yr + 0.45, sz, sw, 0.75, sd, GLASS_SKYLIGHT, 1.06, cap_top=True)
        glow.box(sx, yr + 0.88, sz, sw - 0.45, 0.38, sd - 0.45, DAY_VALLEY_GLOW, 1.08, cap_top=True)

    # Iconic NE Rooftop Glass Access Pavilion (exact site of removed c_-6_1 #78: lx=+22.5, lz=-95.0)
    px, pz = 22.5, -94.8
    py = roof_crest_y(pz) - 1.4
    stone.box(px, py - 1.2, pz, 9.6, 1.4, 10.6, STONE_TRAV, 1.03, cap_top=True)
    glass.box(px, py + 0.2, pz, 7.6, 4.2, 8.6, GLASS_VALLEY, 1.05, cap_top=True)
    glow.box(px, py + 0.6, pz, 7.78, 3.2, 8.78, DAY_VALLEY_GLOW, 1.07, cap_top=False)
    steel.box(px, py + 4.35, pz, 8.8, 0.55, 9.8, STEEL_BRIGHT, 1.08, cap_top=True, cap_bot=True)
    for ox in (-3.8, 3.8):
        for oz in (-4.3, 4.3):
            steel.box(px + ox, py + 0.2, pz + oz, 0.32, 4.2, 0.32, STEEL_FRAME, 1.04, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    steel = BucketBuilder("ECC_Stainless_Steel",  roughness=0.28, metallic=0.78)
    glass = BucketBuilder("ECC_Canyon_Glass",     roughness=0.10, metallic=0.72)
    lawn  = BucketBuilder("ECC_Green_Roof_Park",  roughness=0.84, metallic=0.02)
    stone = BucketBuilder("ECC_Travertine_Plaza", roughness=0.62, metallic=0.06)
    conc  = BucketBuilder("ECC_Concrete_Skirt",   roughness=0.74, metallic=0.06)
    glow  = BucketBuilder("ECC_Valley_Warm_Glow", roughness=0.18, metallic=0.08,
                          emissive_rgb=(1.00, 0.86, 0.56), emissive_strength=1.88)

    build_ewha_ecc(steel, glass, lawn, stone, conc, glow)

    objs = [b.to_object() for b in (steel, glass, lawn, stone, conc, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[ewha-ecc] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[ewha-ecc] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
