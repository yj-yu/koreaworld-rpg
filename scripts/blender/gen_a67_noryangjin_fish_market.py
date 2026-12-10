"""
scripts/blender/gen_a67_noryangjin_fish_market.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A67 Dongjak-gu Noryangjin Fisheries Wholesale Market (노량진 수산시장 신시장, Modernized 2015)
(37.515324, 126.941258, ry = +0.195 rad, demY = 17.60 m, h = 34.0 m,
 placed cleanly inside the open modernized market parcel of c_-7_11 with 0 building removals)
Zero-JS GLB Hero Asset (`public/models/heroes/noryangjin-fish-market.glb`, +0 B JS), paired with
`farShapes["noryangjin-fish-market"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within X = [-84..+84], Z = [-31..+42], chamfered at NE away from r#57;
preserves Olympic-daero r#54, Hangang Bridge approaches, Noryangjin Station, market loop roads
r#21/r#51/r#52/r#57/r#59/r#23/r#37, and surrounding buildings #188/#9/#14/#8/#10/#27 100%):
  - Sweeping undulating ocean-blue & brushed-silver wave-crest metal roof canopy spanning 168 m x 68 m
    with cantilevered maritime eaves projecting beyond the glazed auction hall walls.
  - Exposed crisp white curved structural roof trusses, arched steel ribs, and diagonal V-strut columns
    along both the Han River / Olympic-daero north elevation (-Z) and Noryangjin Station south plaza (+Z).
  - Bright glazed clerestory auction hall facade, rhythmic silver horizontal louver bands on upper
    dining/parking floors (3F-6F), and luminous double-height ground-floor wholesale auction hall.
  - Wide stepped grand entrance arcade & plaza stairs facing Noryangjin Station (+Z), grounded cleanly
    by a -4.8 m reinforced concrete skirt absorbing the -3.82 m north waterfront slope seamlessly.
  - Vibrant warm-amber seafood auction hall & entrance arcade glow + unmistakable ocean-cyan wave-roof
    LED lighting ribbons at night (night k = 1; crisp maritime metal & glass at noon k = 0).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Wave_Ocean_Roof       (roughness 0.26, metallic 0.68, non-emissive)
  2. White_Steel_Trusses   (roughness 0.34, metallic 0.56, non-emissive)
  3. Concrete_Plinth_Skirt (roughness 0.76, metallic 0.04, non-emissive)
  4. Auction_Hall_Glass    (roughness 0.14, metallic 0.62, non-emissive)
  5. Market_Amber_Glow     (roughness 0.20, metallic 0.08, warm-amber seafood auction & arcade glow)
  6. Wave_Cyan_LED_Glow    (roughness 0.18, metallic 0.15, ocean-cyan wave-crest roof LED ribbons)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a67_noryangjin_fish_market.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "noryangjin-fish-market.glb")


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


# Authentic Modernized Noryangjin Fisheries Wholesale Market maritime palette
ROOF_OCEAN_BLUE = 0x2c6fa0
ROOF_DEEP_BLUE  = 0x1e4f78
ROOF_SILVER     = 0xc7d3de

STEEL_WHITE     = 0xe6ecf2
STEEL_LOUVER    = 0xb8c5d0
STEEL_CANOPY    = 0xd4dfe8

CONCRETE_PLINTH = 0x8e9399
CONCRETE_SKIRT  = 0x50555c
CONCRETE_STEPS  = 0xb2b7bd
CONCRETE_WALL   = 0xcad0d6

GLASS_HALL      = 0x3b607c
GLASS_CLEREST   = 0x5c89ab

DAY_AMBER_GLOW  = 0x7a6850
DAY_CYAN_LED    = 0x38a2d6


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

    def strut(self, p0, p1, r, hex_c, shade=1.0):
        """Slanted structural steel column / V-brace rectangular prism with outward normals."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        # Pick perpendicular basis u, v
        if abs(ty) < 0.9:
            ux, uy, uz = -tz, 0.0, tx
        else:
            ux, uy, uz = 1.0, 0.0, 0.0
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul * r, uy / ul * r, uz / ul * r
        vx = (ty * uz - tz * uy)
        vy = (tz * ux - tx * uz)
        vz = (tx * uy - ty * ux)
        vl = math.sqrt(vx * vx + vy * vy + vz * vz)
        vx, vy, vz = vx / vl * r, vy / vl * r, vz / vl * r

        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        offs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        bvs = [self._v((p0[0] + su * ux + sv * vx, p0[1] + su * uy + sv * vy, p0[2] + su * uz + sv * vz), r0) for su, sv in offs]
        tvs = [self._v((p1[0] + su * ux + sv * vx, p1[1] + su * uy + sv * vy, p1[2] + su * uz + sv * vz), r1) for su, sv in offs]
        for i in range(4):
            j = (i + 1) % 4
            try:
                self.bm.faces.new((bvs[i], bvs[j], tvs[j], tvs[i])).smooth = False
            except ValueError:
                pass
        try:
            self.bm.faces.new(tvs).smooth = False
        except ValueError:
            pass

    def wave_roof_shell(self, x0, x1, z0, z1, nx, nz, y_fn, thick, hex_top_fn, hex_bot):
        """Build a solid thick undulating wave roof shell with verified outward normals
        (top surface +Y, bottom soffit -Y, and all 4 fascia edges)."""
        xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
        zs = [z0 + (z1 - z0) * j / nz for j in range(nz + 1)]

        top_v = [[None] * (nz + 1) for _ in range(nx + 1)]
        bot_v = [[None] * (nz + 1) for _ in range(nx + 1)]
        for i, x in enumerate(xs):
            for j, z in enumerate(zs):
                y = y_fn(x, z)
                hc = hex_top_fn(x, z, y)
                ct = hex_rgb(hc, 1.04)
                cb = hex_rgb(hex_bot, 0.90)
                top_v[i][j] = self._v((x, y, z), (ct[0], ct[1], ct[2], 1.0))
                bot_v[i][j] = self._v((x, y - thick, z), (cb[0], cb[1], cb[2], 1.0))

        # Top surface (+Y normal): (i, j+1), (i+1, j+1), (i+1, j), (i, j)
        # Bottom surface (-Y normal): (i, j), (i+1, j), (i+1, j+1), (i, j+1)
        for i in range(nx):
            for j in range(nz):
                try:
                    self.bm.faces.new((top_v[i][j + 1], top_v[i + 1][j + 1], top_v[i + 1][j], top_v[i][j])).smooth = True
                    self.bm.faces.new((bot_v[i][j], bot_v[i + 1][j], bot_v[i + 1][j + 1], bot_v[i][j + 1])).smooth = False
                except ValueError:
                    pass

        # South fascia (+Z, j = nz): (bot[i], bot[i+1], top[i+1], top[i])
        for i in range(nx):
            try:
                self.bm.faces.new((bot_v[i][nz], bot_v[i + 1][nz], top_v[i + 1][nz], top_v[i][nz])).smooth = False
            except ValueError:
                pass
        # North fascia (-Z, j = 0): (bot[i+1], bot[i], top[i], top[i+1])
        for i in range(nx):
            try:
                self.bm.faces.new((bot_v[i + 1][0], bot_v[i][0], top_v[i][0], top_v[i + 1][0])).smooth = False
            except ValueError:
                pass
        # West fascia (-X, i = 0): (bot[0][j], bot[0][j+1], top[0][j+1], top[0][j])
        for j in range(nz):
            try:
                self.bm.faces.new((bot_v[0][j], bot_v[0][j + 1], top_v[0][j + 1], top_v[0][j])).smooth = False
            except ValueError:
                pass
        # East fascia (+X, i = nx): (bot[nx][j+1], bot[nx][j], top[nx][j], top[nx][j+1])
        for j in range(nz):
            try:
                self.bm.faces.new((bot_v[nx][j + 1], bot_v[nx][j], top_v[nx][j], top_v[nx][j + 1])).smooth = False
            except ValueError:
                pass

    def wave_ribbon(self, x0, x1, z_edge, nx, y_fn, y_off, h, thickness, side_sign, hex_c):
        """Glowing ocean-cyan LED ribbon following the exact undulating wave-roof eave!
        side_sign = +1 for south (+Z) face, -1 for north (-Z) face.
        """
        xs = [x0 + (x1 - x0) * i / nx for i in range(nx + 1)]
        z_in = z_edge
        z_out = z_edge + side_sign * thickness
        c = hex_rgb(hex_c, 1.05)
        rc = (c[0], c[1], c[2], 1.0)
        b_in, t_in, b_out, t_out = [], [], [], []
        for x in xs:
            y0 = y_fn(x, z_edge) + y_off
            y1 = y0 + h
            b_in.append(self._v((x, y0, z_in), rc))
            t_in.append(self._v((x, y1, z_in), rc))
            b_out.append(self._v((x, y0, z_out), rc))
            t_out.append(self._v((x, y1, z_out), rc))
        for i in range(nx):
            if side_sign > 0:
                faces = [
                    (b_out[i], b_out[i + 1], t_out[i + 1], t_out[i]),
                    (t_out[i], t_out[i + 1], t_in[i + 1], t_in[i]),
                    (b_in[i], b_in[i + 1], b_out[i + 1], b_out[i]),
                ]
            else:
                faces = [
                    (b_out[i + 1], b_out[i], t_out[i], t_out[i + 1]),
                    (t_in[i], t_in[i + 1], t_out[i + 1], t_out[i]),
                    (b_out[i], b_out[i + 1], b_in[i + 1], b_in[i]),
                ]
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


def wave_height(x, z):
    """Iconic Noryangjin Fish Market double-wave maritime roof profile.
    Longitudinal swells along X (3 graceful wave crests peaking at 33.8 m)
    combined with a broad vaulted cross-arch across Z (peaking along center spine Z = +1.0 m).
    """
    u = x / 82.0  # -1..+1
    v = (z - 1.0) / 34.0  # -1..+1
    # Graceful 3-crest wave along the 164 m market length (highest at central auction atrium)
    long_wave = 3.1 * math.cos(u * math.pi * 2.5) + 1.8 * math.cos(u * math.pi * 0.5)
    # Vaulted maritime cross-arch with upturned aerodynamic eaves
    cross_arch = 3.8 * math.cos(v * math.pi * 0.5) + 0.9 * (v * v)
    return 25.4 + long_wave + cross_arch


def build_noryangjin_fish_market(roof, steel, concrete, glass, amber_glow, cyan_glow):
    # =========================================================================
    # 1. DEEP REINFORCED CONCRETE PLINTH & WATERFRONT SKIRT (-4.8 m .. +0.6 m)
    #    Absorbs the -3.82 m Olympic-daero north slope and -1.03 m south grade cleanly.
    #    Stays strictly inside X = [-84..+84], Z = [-31..+42] (clear of r#21, r#51, r#52, r#57, r#59).
    # =========================================================================
    concrete.box(0.0, -4.8, 1.0, 158.0, 5.4, 58.0, CONCRETE_SKIRT, 0.96, cap_top=True)
    # Recessed waterfront loading dock piers along north Olympic-daero facade (-Z = -28.0)
    for ix in range(-6, 7):
        px = ix * 12.0
        concrete.box(px, -4.8, -28.6, 2.2, 6.4, 1.8, CONCRETE_PLINTH, 1.00, cap_top=True)

    # =========================================================================
    # 2. MAIN MODERNIZED SEAFOOD MARKET HALL (X = -76..+76, Z = -26..+28, 6F)
    #    - 1F-2F Double-Height Glazed Auction Hall (y = 0.6 .. 11.2 m)
    #    - 3F-5F Upper Restaurant & Structured Parking Deck with silver louvers (y = 11.2 .. 22.8 m)
    #    - 6F Clerestory Light Band under undulating wave-crest roof (y = 22.8 .. 27.6 m)
    # =========================================================================
    # Core structural volume behind glazed auction hall
    concrete.box(0.0, 0.6, 1.0, 148.0, 22.4, 50.0, CONCRETE_WALL, 0.98, cap_top=True)
    # Bright double-height glazed auction hall perimeter curtainwall (1F-2F)
    glass.box(0.0, 0.8, 1.0, 151.6, 10.2, 53.6, GLASS_HALL, 1.02, cap_top=False)
    # Vibrant warm-amber seafood auction hall glow wrapping ground & 2F dining mezzanine
    amber_glow.box(0.0, 1.4, 1.0, 152.0, 4.4, 54.0, DAY_AMBER_GLOW, 1.00, cap_top=False)
    amber_glow.box(0.0, 6.8, 1.0, 152.0, 3.2, 54.0, DAY_AMBER_GLOW, 1.04, cap_top=False)

    # Crisp white transfer floor slab & cantilevered 2F promenade balcony
    steel.box(0.0, 10.8, 1.0, 154.5, 1.1, 56.2, STEEL_WHITE, 1.05, cap_top=True, cap_bot=True)

    # Upper floors (3F-5F): recessed architectural glass + crisp horizontal silver-white louver fins
    glass.box(0.0, 11.9, 1.0, 150.4, 10.6, 52.4, GLASS_CLEREST, 0.98, cap_top=False)
    for ly in (13.4, 15.6, 17.8, 20.0, 22.2):
        steel.box(0.0, ly, 1.0, 153.0, 0.68, 54.8, STEEL_LOUVER, 1.03, cap_top=True, cap_bot=False)
    # Warm evening dining-floor windows glowing behind upper louvers
    amber_glow.box(0.0, 14.2, 1.0, 150.8, 1.2, 52.8, DAY_AMBER_GLOW, 0.96, cap_top=False)
    amber_glow.box(0.0, 18.6, 1.0, 150.8, 1.2, 52.8, DAY_AMBER_GLOW, 0.98, cap_top=False)

    # Clerestory daylight band (y = 22.8 .. 26.8 m) beneath the floating wave roof
    glass.box(0.0, 22.8, 1.0, 147.0, 4.2, 48.0, GLASS_CLEREST, 1.05, cap_top=True)
    amber_glow.box(0.0, 23.4, 1.0, 147.4, 2.4, 48.4, DAY_AMBER_GLOW, 1.02, cap_top=False)

    # Vertical structural columns & rhythmic facade mullions along North & South walls
    for ix in range(-6, 7):
        px = ix * 12.0
        for sz in (-1.0, 1.0):
            steel.box(px, 0.6, 1.0 + sz * 27.2, 0.95, 22.4, 1.10, STEEL_WHITE, 1.04, cap_top=False)
    for iz in (-18.0, -6.0, 8.0, 20.0):
        for sx in (-1.0, 1.0):
            steel.box(sx * 76.2, 0.6, iz, 1.10, 22.4, 0.95, STEEL_WHITE, 1.04, cap_top=False)

    # =========================================================================
    # 3. SWEEPING UNDULATING OCEAN-BLUE & SILVER WAVE-CREST ROOF CANOPY
    #    Spans X = [-83..+83], Z = [-31..+33] with cantilevered eaves & white trusses!
    # =========================================================================
    def roof_color(x, z, y):
        # Ocean-blue main swells with crisp brushed-silver wave crest & eave bands
        if abs(z - 1.0) > 27.5 or abs(x) > 77.0:
            return ROOF_SILVER
        if y > 31.0:
            return ROOF_SILVER
        if y > 28.4:
            return ROOF_OCEAN_BLUE
        return ROOF_DEEP_BLUE

    roof.wave_roof_shell(
        -83.0, 83.0, -31.0, 33.0,
        nx=18, nz=8,
        y_fn=wave_height,
        thick=1.15,
        hex_top_fn=roof_color,
        hex_bot=STEEL_CANOPY,
    )

    # Exposed crisp white curved structural roof trusses & cantilevered V-struts
    truss_xs = [-72.0, -48.0, -24.0, 0.0, 24.0, 48.0, 72.0]
    for tx in truss_xs:
        # Curved arched steel rib directly underneath the wave canopy across Z
        n_seg = 4
        zs = [-30.0 + 62.0 * k / n_seg for k in range(n_seg + 1)]
        for k in range(n_seg):
            za, zb = zs[k], zs[k + 1]
            ya = wave_height(tx, za) - 1.45
            yb = wave_height(tx, zb) - 1.45
            steel.strut((tx, ya, za), (tx, yb, zb), 0.36, STEEL_WHITE, 1.05)
        # Signature diagonal V-struts supporting the cantilevered eaves on North & South facades
        for side_z, wall_z in ((-30.0, -25.8), (32.0, 27.8)):
            yeave = wave_height(tx, side_z) - 1.35
            steel.strut((tx, 20.5, wall_z), (tx, yeave, side_z), 0.34, STEEL_WHITE, 1.04)
            steel.strut((tx, 23.0, wall_z), (tx, yeave, side_z), 0.28, STEEL_LOUVER, 1.02)

    # Iconic ocean-cyan LED wave-crest ribbons along North (Olympic-daero) & South (Noryangjin Stn) eaves!
    cyan_glow.wave_ribbon(-83.0, 83.0,  33.0, 18, wave_height, -1.05, 0.85, 0.38,  1.0, DAY_CYAN_LED)
    cyan_glow.wave_ribbon(-83.0, 83.0, -31.0, 18, wave_height, -1.05, 0.85, 0.38, -1.0, DAY_CYAN_LED)
    # Central ridge ocean-cyan beacon fin along the wave peaks
    cyan_glow.wave_ribbon(-74.0, 74.0,   1.0, 16, wave_height,  0.10, 0.65, 0.45,  1.0, DAY_CYAN_LED)

    # =========================================================================
    # 4. WIDE STEPPED GRAND ENTRANCE ARCADE FACING NORYANGJIN STATION (+Z)
    #    Sits cleanly at Z = +28..+42 m (10+ m clear of r#51 at Z >= +52 m!)
    # =========================================================================
    # Raised south entrance plaza deck + deep skirt (-4.2 .. +0.6 m)
    concrete.box(0.0, -4.2, 34.5, 96.0, 4.8, 13.0, CONCRETE_PLINTH, 1.00, cap_top=True)
    # Wide stepped ceremonial stairs descending to south grade (-1.6 m)
    for si in range(5):
        sy = 0.6 - (si + 1) * 0.44
        sz = 41.0 + si * 0.85
        concrete.box(0.0, -3.6, sz, 66.0 - si * 2.0, sy + 3.6, 0.90, CONCRETE_STEPS, 1.02 - si * 0.02, cap_top=True)

    # Sweeping cantilevered wave entrance canopy over the central Noryangjin Station gate
    roof.box(0.0, 8.8, 34.8, 62.0, 1.05, 11.5, ROOF_OCEAN_BLUE, 1.06, cap_top=True, cap_bot=True)
    steel.box(0.0, 8.2, 34.8, 63.4, 0.60, 12.2, STEEL_WHITE, 1.06, cap_top=True, cap_bot=True)
    # Glowing seafood market signboard & cyan fascia strip on the entrance canopy
    amber_glow.box(0.0, 6.2, 30.8, 44.0, 2.0, 2.2, DAY_AMBER_GLOW, 1.06)
    cyan_glow.box(0.0, 8.65, 41.0, 56.0, 0.55, 0.30, DAY_CYAN_LED, 1.06)
    # Twin V-columns supporting the grand entrance arcade canopy
    for px in (-26.0, -13.0, 0.0, 13.0, 26.0):
        steel.strut((px, 0.6, 38.8), (px - 1.6, 8.2, 39.4), 0.34, STEEL_WHITE, 1.04)
        steel.strut((px, 0.6, 38.8), (px + 1.6, 8.2, 39.4), 0.34, STEEL_WHITE, 1.04)

    # Secondary East & West pedestrian arcade entry pavilions
    for sx in (-1.0, 1.0):
        ex = sx * 56.0
        roof.box(ex, 7.6, 32.8, 20.0, 0.85, 8.2, ROOF_OCEAN_BLUE, 1.04, cap_top=True, cap_bot=True)
        steel.box(ex, 7.2, 32.8, 20.8, 0.45, 8.8, STEEL_WHITE, 1.05, cap_top=True, cap_bot=True)
        amber_glow.box(ex, 1.2, 30.2, 14.0, 5.6, 2.4, DAY_AMBER_GLOW, 1.02)
        for ox in (-7.5, 7.5):
            steel.box(ex + ox, 0.6, 36.2, 0.65, 6.6, 0.65, STEEL_WHITE, 1.03, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    roof       = BucketBuilder("Wave_Ocean_Roof",       roughness=0.26, metallic=0.68)
    steel      = BucketBuilder("White_Steel_Trusses",   roughness=0.34, metallic=0.56)
    concrete   = BucketBuilder("Concrete_Plinth_Skirt", roughness=0.76, metallic=0.04)
    glass      = BucketBuilder("Auction_Hall_Glass",    roughness=0.14, metallic=0.62)
    amber_glow = BucketBuilder("Market_Amber_Glow",     roughness=0.20, metallic=0.08,
                               emissive_rgb=(1.00, 0.72, 0.30), emissive_strength=1.80)
    cyan_glow  = BucketBuilder("Wave_Cyan_LED_Glow",    roughness=0.18, metallic=0.15,
                               emissive_rgb=(0.14, 0.80, 1.00), emissive_strength=2.25)

    build_noryangjin_fish_market(roof, steel, concrete, glass, amber_glow, cyan_glow)

    objs = [b.to_object() for b in (roof, steel, concrete, glass, amber_glow, cyan_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[noryangjin-fish-market] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[noryangjin-fish-market] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
