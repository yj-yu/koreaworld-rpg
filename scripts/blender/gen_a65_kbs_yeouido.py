"""
scripts/blender/gen_a65_kbs_yeouido.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A65 Yeongdeungpo-gu Yeouido KBS Main Building & Public Hall (여의도 KBS 본관 & 공개홀, 1976)
(37.524631, 126.916772, ry = +0.666 rad, demY = 12.53 m, h = 55.5 m with broadcast tower,
replacing c_-11_9 #13 and hlod #9222)
Zero-JS GLB Hero Asset (`public/models/heroes/kbs-yeouido.glb`, +0 B JS), paired with
`farShapes["kbs-yeouido"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within surveyed footprint of c_-11_9 #13, localX in -59..+60, localZ in -45..+45;
+Z faces SE directly across Yeouigongwon-ro toward Yeouido Park; preserves National Assembly assembly,
Yeouido Park, Yeouigongwon-ro road #70, KBS New Wing c_-11_8 #81 & neighbors #11, #12, #14, #15 100%):
  - Deep -4.00 m dark granite foundation skirt absorbing the +0.0..+4.2 m NE plaza terrace grade.
  - Monumental crisp white-granite & reflective-blue modernist KBS Main Hall (7 stories, h = 30.5 m)
    with sculpted corner structural piers, deeply recessed horizontal white-granite sun-louvers
    (brise-soleil), deep cobalt-blue ribbon glazing, 2-story illuminated radio open-studio lobby,
    and royal-blue corporate crown fascia band.
  - Sweeping stepped KBS Broadcast Plaza facing Yeouigongwon-ro (+Z) with ceremonial granite stairs,
    cantilevered glass-and-granite entrance canopy, and curved glazed Public Hall (공개홀) drum wing
    with radiating white-granite vertical fins & warm concert-hall foyer glow.
  - Signature rooftop steel broadcast microwave lattice tower (pinnacle 55.5 m) with X-bracing,
    twin relay platforms & aviation beacon, plus twin crisp white parabolic satellite dish antennas.
  - Warm studio lobby + crisp royal-blue KBS corporate crown illumination at night (night k = 1).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. White_Granite_Louvers    (roughness 0.68, metallic 0.05, non-emissive)
  2. Reflective_Blue_Glass    (roughness 0.14, metallic 0.64, non-emissive)
  3. Dark_Granite_Plinth_Roof (roughness 0.78, metallic 0.05, non-emissive)
  4. Broadcast_Steel_Dishes   (roughness 0.34, metallic 0.72, non-emissive)
  5. Studio_Lobby_Warm_Glow   (roughness 0.22, metallic 0.08, warm studio/foyer night glow)
  6. KBS_RoyalBlue_Crown_Glow (roughness 0.18, metallic 0.12, crisp royal-blue KBS crown glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a65_kbs_yeouido.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "kbs-yeouido.glb")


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


# Authentic Yeouido KBS crisp white-granite, reflective cobalt-blue glass & broadcast steel palette
GRANITE_WHITE   = 0xe4e3de
GRANITE_LOUVER  = 0xeeede8
GRANITE_SHADOW  = 0xc9c8c2

GLASS_COBALT    = 0x264b75
GLASS_REFLECT   = 0x386694
GLASS_DRUM      = 0x2e5884

PLINTH_SKIRT    = 0x3b3e44
PLAZA_DARK      = 0x5c6068
ROOF_MEMBRANE   = 0x52565e

STEEL_TOWER     = 0xadb5be
STEEL_DARK      = 0x5e6772
DISH_WHITE      = 0xeceff2

DAY_LOBBY_WARM  = 0x4b5764
DAY_ROYAL_BLUE  = 0x1a56b0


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

    def cylinder(self, cx, y0, cz, r_bot, r_top, h, n_seg, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot, top = [], []
        for i in range(n_seg):
            a = 2.0 * math.pi * i / n_seg
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            top.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = self.bm.faces.new((bot[j], bot[i], top[i], top[j]))
                f.smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.02:
            try:
                self.bm.faces.new(list(reversed(top))).smooth = False
            except ValueError:
                pass
        if cap_bot and r_bot > 0.02:
            try:
                self.bm.faces.new(bot).smooth = False
            except ValueError:
                pass

    def strut(self, p0, p1, radius, hex_c, shade=1.0):
        """Outward-normal square-section steel truss strut connecting arbitrary 3D points p0->p1."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        # Build orthonormal frame (u, v) perpendicular to t
        ux, uy, uz = (0.0, 1.0, 0.0) if abs(ty) < 0.85 else (1.0, 0.0, 0.0)
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux
        vl = math.sqrt(vx * vx + vy * vy + vz * vz)
        vx, vy, vz = vx / vl, vy / vl, vz / vl
        ux = vy * tz - vz * ty
        uy = vz * tx - vx * tz
        uz = vx * ty - vy * tx

        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        offs = ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ring0, ring1 = [], []
        for ou, ov in offs:
            ox = (ou * ux + ov * vx) * radius
            oy = (ou * uy + ov * vy) * radius
            oz = (ou * uz + ov * vz) * radius
            ring0.append(self._v((p0[0] + ox, p0[1] + oy, p0[2] + oz), r0))
            ring1.append(self._v((p1[0] + ox, p1[1] + oy, p1[2] + oz), r1))
        for i in range(4):
            j = (i + 1) % 4
            try:
                self.bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i])).smooth = False
            except ValueError:
                pass

    def parabolic_dish(self, cx, y0, cz, radius, tilt_rad, yaw_rad, hex_c, shade=1.0):
        """Tilted twin-sided white parabolic satellite dish bowl with feed-horn tripod."""
        n_seg = 10
        prof = [(0.14, 0.0), (0.60, 0.55), (1.00, 1.48)]
        ct, st = math.cos(tilt_rad), math.sin(tilt_rad)
        cy, sy = math.cos(yaw_rad), math.sin(yaw_rad)

        def xform(lx, ly, lz):
            # Tilt around X (positive tilt points +Z upward toward +Y)
            ry = ly * ct + lz * st
            rz = -ly * st + lz * ct
            # Rotate around Y by yaw_rad
            wx = cx + lx * cy + rz * sy
            wz = cz - lx * sy + rz * cy
            return (wx, y0 + ry, wz)

        c_front = hex_rgb(hex_c, shade * 1.06)
        c_back  = hex_rgb(hex_c, shade * 0.88)
        rf = (c_front[0], c_front[1], c_front[2], 1.0)
        rb = (c_back[0], c_back[1], c_back[2], 1.0)

        front_rings, back_rings = [], []
        for rf_k, dz in prof:
            r = radius * rf_k
            fr, br = [], []
            for i in range(n_seg):
                a = 2.0 * math.pi * i / n_seg
                lx, ly = r * math.cos(a), r * math.sin(a)
                fr.append(self._v(xform(lx, ly, dz), rf))
                br.append(self._v(xform(lx, ly, dz - 0.24), rb))
            front_rings.append(fr)
            back_rings.append(br)

        for ri in range(len(prof) - 1):
            for i in range(n_seg):
                j = (i + 1) % n_seg
                try:
                    self.bm.faces.new((front_rings[ri][i], front_rings[ri][j], front_rings[ri + 1][j], front_rings[ri + 1][i])).smooth = True
                    self.bm.faces.new((back_rings[ri][j], back_rings[ri][i], back_rings[ri + 1][i], back_rings[ri + 1][j])).smooth = True
                except ValueError:
                    pass
        # Rim thickness & center caps
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                self.bm.faces.new((front_rings[-1][i], front_rings[-1][j], back_rings[-1][j], back_rings[-1][i])).smooth = False
            except ValueError:
                pass
        try:
            self.bm.faces.new(front_rings[0]).smooth = False
            self.bm.faces.new(list(reversed(back_rings[0]))).smooth = False
        except ValueError:
            pass
        # Feed horn tripod + receiver pod
        tip = xform(0.0, 0.0, radius * 0.72)
        for k in range(3):
            a = 2.0 * math.pi * k / 3.0
            base = xform(radius * 0.85 * math.cos(a), radius * 0.85 * math.sin(a), 1.15)
            self.strut(base, tip, 0.09, STEEL_DARK, 1.0)
        self.box(tip[0], tip[1] - 0.28, tip[2], 0.55, 0.55, 0.55, STEEL_DARK, 1.04)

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


def build_kbs_yeouido(granite, glass, plinth, steel, warm_glow, blue_glow):
    # =========================================================================
    # 1. DEEP -4.0 m GRANITE SKIRT & SWEEPING STEPPED KBS BROADCAST PLAZA
    #    Strictly inside X = -58..+60, Z = -44..+45 (zero touch on #11, #12, #15)
    # =========================================================================
    # Main Hall foundation plinth & deep skirt (covers 0..+4.2 m NE embankment seamlessly)
    plinth.box(1.5, -4.2, -14.0, 117.0, 8.7, 60.0, PLINTH_SKIRT, 0.96, cap_top=True)
    # Front KBS Broadcast Plaza deck (Z = +16..+44.5, raised to y=+2.15 m cleanly above +1.76 m local DEM rise!)
    plinth.box(1.5, -4.2, 30.0, 114.0, 6.25, 29.0, PLINTH_SKIRT, 0.98, cap_top=True)
    granite.box(1.5, 2.05, 29.5, 112.0, 0.35, 27.5, GRANITE_SHADOW, 1.02, cap_top=True)
    # Decorative dark-granite plaza paving stripes radiating toward Yeouido Park (+Z)
    for px in (-40.0, -20.0, 0.0, 20.0, 40.0):
        plinth.box(px, 2.38, 30.0, 1.4, 0.08, 25.5, PLAZA_DARK, 1.00, cap_top=True)
    # Sweeping ceremonial granite steps descending cleanly across front of Broadcast Plaza (+Z = +41..+45.5)
    for st in range(5):
        granite.box(
            12.0, 2.15 - st * 0.42, 41.2 + st * 0.85,
            82.0 + st * 1.4, 0.46, 1.05, GRANITE_WHITE, 1.04 - st * 0.02
        )
    # Upper terrace promenade right in front of Main Hall lobby (Z = +14..+22)
    granite.box(15.0, 2.40, 18.2, 76.0, 1.15, 8.2, GRANITE_WHITE, 1.03, cap_top=True)
    for st in range(3):
        granite.box(15.0, 3.25 - st * 0.35, 22.4 + st * 0.80, 52.0, 0.38, 0.95, GRANITE_LOUVER, 1.04)

    # =========================================================================
    # 2. MONUMENTAL WHITE-GRANITE & REFLECTIVE-BLUE MODERNIST MAIN HALL (KBS 본관)
    #    X = -54..+57 (111 m wide), Z = -41..+15 (56 m deep), h = 30.5 m
    # =========================================================================
    mh_cx, mh_cz = 1.5, -13.0
    mh_w, mh_d = 110.0, 54.0
    mh_y0 = 3.55
    # 2-story monumental recessed glazed studio lobby & colonnade base (y = 3.55..11.05)
    glass.box(mh_cx, mh_y0, mh_cz, mh_w - 5.0, 7.5, mh_d - 5.0, GLASS_COBALT, 0.98, cap_top=False)
    warm_glow.box(mh_cx + 8.0, mh_y0 + 0.5, mh_cz + 16.5, 58.0, 6.2, 18.0, DAY_LOBBY_WARM, 1.04, cap_top=False)
    # Crisp white-granite colonnade columns around ground floor
    for px in range(-50, 56, 10):
        granite.box(px, mh_y0, mh_cz + mh_d * 0.5 - 1.0, 1.55, 7.6, 1.55, GRANITE_WHITE, 1.04, cap_top=False)
        granite.box(px, mh_y0, mh_cz - mh_d * 0.5 + 1.0, 1.55, 7.6, 1.55, GRANITE_WHITE, 1.02, cap_top=False)

    # Cantilevered Main Broadcast Entrance Canopy facing Yeouido Park (+Z)
    granite.box(16.0, mh_y0 + 6.9, 18.8, 34.0, 1.35, 9.6, GRANITE_LOUVER, 1.06, cap_top=True, cap_bot=True)
    blue_glow.box(16.0, mh_y0 + 7.2, 23.65, 32.6, 0.55, 0.35, DAY_ROYAL_BLUE, 1.08)
    for cx_p in (2.0, 30.0):
        steel.box(cx_p, mh_y0, 22.0, 0.85, 6.9, 0.85, STEEL_DARK, 1.02, cap_top=False)

    # Upper 5 monumental broadcast stories (y = 11.05..30.05) with deeply recessed horizontal sun-louvers
    up_y0 = mh_y0 + 7.5
    up_h = 19.0
    glass.box(mh_cx, up_y0, mh_cz, mh_w - 1.8, up_h, mh_d - 1.8, GLASS_REFLECT, 1.02, cap_top=True)
    n_floors = 5
    fl_h = up_h / n_floors
    for fi in range(n_floors + 1):
        fy = up_y0 + fi * fl_h
        granite.box(mh_cx, fy - 0.55, mh_cz, mh_w + 1.6, 1.15, mh_d + 1.6, GRANITE_LOUVER, 1.05, cap_top=True, cap_bot=True)
        if fi < n_floors:
            granite.box(mh_cx, fy + fl_h * 0.56, mh_cz, mh_w + 0.65, 0.34, mh_d + 0.65, GRANITE_WHITE, 1.03, cap_top=True, cap_bot=True)
            if fi in (0, 2, 3):
                warm_glow.box(mh_cx, fy + 0.85, mh_cz, mh_w - 1.4, 1.15, mh_d - 1.4, DAY_LOBBY_WARM, 0.98, cap_top=False)

    # Monumental white-granite corner buttress towers & rhythmic vertical structural piers
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            granite.box(
                mh_cx + sx * (mh_w * 0.5 - 3.0), mh_y0, mh_cz + sz * (mh_d * 0.5 - 2.6),
                7.6, up_h + 9.2, 6.8, GRANITE_WHITE, 1.04, cap_top=True
            )
    for px in (-34.0, -16.0, 2.0, 20.0, 38.0):
        granite.box(px, up_y0, mh_cz + mh_d * 0.5 + 0.35, 2.25, up_h + 1.6, 1.35, GRANITE_WHITE, 1.05, cap_top=True)
        granite.box(px, up_y0, mh_cz - mh_d * 0.5 - 0.35, 2.25, up_h + 1.6, 1.35, GRANITE_WHITE, 1.03, cap_top=True)

    # Crown parapet & crisp Royal-Blue KBS Corporate Crown Illumination Band
    crown_y = up_y0 + up_h
    granite.box(mh_cx, crown_y, mh_cz, mh_w + 2.0, 2.35, mh_d + 2.0, GRANITE_LOUVER, 1.06, cap_top=True)
    plinth.box(mh_cx, crown_y + 2.15, mh_cz, mh_w - 2.0, 0.35, mh_d - 2.0, ROOF_MEMBRANE, 0.98, cap_top=True)
    blue_glow.box(mh_cx, crown_y + 0.65, mh_cz + mh_d * 0.5 + 1.08, mh_w + 1.4, 0.92, 0.24, DAY_ROYAL_BLUE, 1.08)
    blue_glow.box(mh_cx, crown_y + 0.65, mh_cz - mh_d * 0.5 - 1.08, mh_w + 1.4, 0.92, 0.24, DAY_ROYAL_BLUE, 1.08)
    blue_glow.box(mh_cx + mh_w * 0.5 + 1.08, crown_y + 0.65, mh_cz, 0.24, 0.92, mh_d + 1.4, DAY_ROYAL_BLUE, 1.06)
    blue_glow.box(mh_cx - mh_w * 0.5 - 1.08, crown_y + 0.65, mh_cz, 0.24, 0.92, mh_d + 1.4, DAY_ROYAL_BLUE, 1.06)
    for ez in (mh_cz + mh_d * 0.5 + 1.15, mh_cz - mh_d * 0.5 - 1.15):
        granite.box(16.0, crown_y + 2.35, ez, 18.5, 3.6, 1.25, GRANITE_WHITE, 1.06)
        blue_glow.box(16.0, crown_y + 2.85, ez + (0.68 if ez > 0 else -0.68), 15.8, 2.45, 0.24, DAY_ROYAL_BLUE, 1.10)

    # =========================================================================
    # 3. CURVED GLAZED PUBLIC HALL (공개홀) DRUM WING
    # =========================================================================
    dh_cx, dh_cz, dh_r = -31.5, 20.0, 19.5
    plinth.cylinder(dh_cx, -4.2, dh_cz, dh_r + 0.9, dh_r + 0.9, 6.60, 16, PLINTH_SKIRT, 0.96, cap_top=True)
    granite.cylinder(dh_cx, 2.40, dh_cz, dh_r + 0.7, dh_r + 0.4, 1.35, 16, GRANITE_WHITE, 1.04, cap_top=True)
    glass.cylinder(dh_cx, 3.75, dh_cz, dh_r - 0.5, dh_r - 0.5, 16.5, 16, GLASS_DRUM, 1.03, cap_top=False)
    warm_glow.cylinder(dh_cx, 4.25, dh_cz, dh_r - 0.28, dh_r - 0.28, 5.2, 16, DAY_LOBBY_WARM, 1.04, cap_top=False)
    for ry in (9.5, 14.5, 19.9):
        granite.cylinder(dh_cx, ry, dh_cz, dh_r + 0.75, dh_r + 0.75, 0.95, 16, GRANITE_LOUVER, 1.06, cap_top=True, cap_bot=False)
    for k in range(12):
        a = 2.0 * math.pi * k / 12.0
        fx = dh_cx + math.cos(a) * (dh_r + 0.10)
        fz = dh_cz + math.sin(a) * (dh_r + 0.10)
        granite.box(fx, 3.75, fz, 1.05, 16.9, 1.05, GRANITE_WHITE, 1.04, cap_top=True)
    plinth.cylinder(dh_cx, 20.85, dh_cz, dh_r - 0.8, dh_r - 1.2, 0.65, 16, ROOF_MEMBRANE, 0.98, cap_top=True)
    granite.cylinder(dh_cx, 21.50, dh_cz, 10.5, 9.6, 2.40, 12, GRANITE_WHITE, 1.05, cap_top=True)
    blue_glow.cylinder(dh_cx, 20.15, dh_cz, dh_r + 0.85, dh_r + 0.85, 0.52, 16, DAY_ROYAL_BLUE, 1.08, cap_top=False)
    granite.cylinder(dh_cx, 9.15, dh_cz + 5.5, 16.8, 16.8, 0.72, 14, GRANITE_LOUVER, 1.05, cap_top=True, cap_bot=True)

    # =========================================================================
    # 4. SIGNATURE ROOFTOP STEEL BROADCAST MICROWAVE LATTICE TOWER & TWIN SATELLITE DISHES
    #    Roof deck y = 32.4 m; tower rises to y = 56.0 m; twin dishes clearly visible!
    # =========================================================================
    roof_y = crown_y + 2.35
    granite.box(-14.0, roof_y, -14.0, 38.0, 3.6, 26.0, GRANITE_SHADOW, 1.02, cap_top=True)
    plinth.box(26.0, roof_y, -10.0, 30.0, 3.8, 22.0, PLAZA_DARK, 1.00, cap_top=True)

    tw_x, tw_z = -14.0, -14.0
    tw_y0 = roof_y + 3.55
    tiers = [
        (tw_y0,        4.2),
        (tw_y0 + 6.2,  2.9),
        (tw_y0 + 12.2, 1.8),
        (tw_y0 + 17.8, 0.95),
    ]
    for ti in range(len(tiers) - 1):
        y_a, r_a = tiers[ti]
        y_b, r_b = tiers[ti + 1]
        c_a = [(tw_x + sx * r_a, y_a, tw_z + sz * r_a) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        c_b = [(tw_x + sx * r_b, y_b, tw_z + sz * r_b) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            j = (i + 1) % 4
            steel.strut(c_a[i], c_b[i], 0.24, STEEL_TOWER, 1.04)
            steel.strut(c_b[i], c_b[j], 0.16, STEEL_TOWER, 1.02)
            steel.strut(c_a[i], c_b[j], 0.13, STEEL_DARK, 1.00)
            steel.strut(c_a[j], c_b[i], 0.13, STEEL_DARK, 1.00)

    for py, pr in ((tw_y0 + 9.6, 3.9), (tw_y0 + 14.2, 2.9)):
        steel.cylinder(tw_x, py - 0.25, tw_z, pr, pr, 0.42, 12, STEEL_TOWER, 1.05, cap_top=True, cap_bot=True, smooth=False)
        steel.cylinder(tw_x, py + 0.17, tw_z, pr - 0.15, pr - 0.15, 0.95, 12, STEEL_DARK, 1.00, cap_top=False, smooth=False)
        for k in range(4):
            a = k * math.pi * 0.5 + 0.35
            steel.cylinder(tw_x + math.cos(a) * (pr - 0.4), py + 0.35, tw_z + math.sin(a) * (pr - 0.4), 0.72, 0.52, 1.15, 8, DISH_WHITE, 1.04, cap_top=True, smooth=False)

    mast_y0 = tw_y0 + 17.8
    steel.cylinder(tw_x, mast_y0, tw_z, 0.46, 0.22, 6.2, 8, DISH_WHITE, 1.06, cap_top=True, smooth=False)
    blue_glow.cylinder(tw_x, mast_y0 + 5.6, tw_z, 0.48, 0.48, 1.10, 8, DAY_ROYAL_BLUE, 1.12, cap_top=True, smooth=False)

    # Twin crisp white parabolic satellite dish antennas prominently elevated on east rooftop platform
    for dx, dz, drad, dyaw in (
        (24.0, -8.5, 4.4, 0.38),
        (36.0, -7.5, 3.6, -0.28),
    ):
        ped_y = roof_y + 3.75
        steel.cylinder(dx, ped_y, dz, 0.95, 0.62, 4.8, 8, STEEL_DARK, 1.00, cap_top=True, smooth=False)
        steel.parabolic_dish(dx, ped_y + 5.2, dz, drad, tilt_rad=0.58, yaw_rad=dyaw, hex_c=DISH_WHITE, shade=1.06)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("White_Granite_Louvers",    roughness=0.68, metallic=0.05)
    glass     = BucketBuilder("Reflective_Blue_Glass",    roughness=0.14, metallic=0.64)
    plinth    = BucketBuilder("Dark_Granite_Plinth_Roof", roughness=0.78, metallic=0.05)
    steel     = BucketBuilder("Broadcast_Steel_Dishes",   roughness=0.34, metallic=0.72)
    warm_glow = BucketBuilder("Studio_Lobby_Warm_Glow",   roughness=0.22, metallic=0.08,
                              emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.70)
    blue_glow = BucketBuilder("KBS_RoyalBlue_Crown_Glow", roughness=0.18, metallic=0.12,
                              emissive_rgb=(0.18, 0.56, 1.00), emissive_strength=2.20)

    build_kbs_yeouido(granite, glass, plinth, steel, warm_glow, blue_glow)

    objs = [b.to_object() for b in (granite, glass, plinth, steel, warm_glow, blue_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[kbs-yeouido] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[kbs-yeouido] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
