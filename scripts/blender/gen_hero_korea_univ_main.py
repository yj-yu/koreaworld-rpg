"""
scripts/blender/gen_hero_korea_univ_main.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A41 Korea University Main Hall & Central Plaza Steps (고려대학교 본관, Seongbuk-gu Anam-dong, 37.589446, 127.032335)
Historic Site No. 285 (1934, Park Dong-jin): Seoul's iconic Collegiate Gothic granite landmark overlooking Central Plaza.
Zero-JS GLB Hero Asset (`public/models/heroes/korea-univ-main.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["korea-univ-main"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = +0.83752 rad matching exact 12-vertex OSM H-plan footprint
c_9_-6 #18; local +X spans 71.0 m NE-SW along the symmetrical wings; local +Z faces SE directly onto
Central Plaza; clears campus loop road R#106 at lz = +14.2 m and rear annexes #7/#10 at lz < -15.4 m):
  - Rusticated Granite Plinth, -3.8 m Anam Hillside Skirt & Grand Terraced Front Stone Steps:
      Solid -3.80 m granite foundation skirt absorbs the Anam slope (-1.25..+0.59 m rel. to 43.86 m HDEM)
      with zero floating edges; broad ceremonial stone steps descend from the portico terrace (+0.75 m)
      toward Central Plaza (lz = +8.4..+12.8 m) flanked by carved granite cheek walls, planters, and stone lanterns.
  - Symmetrical 3-Story Collegiate Gothic Granite Wings & Projecting End Pavilions (71.0 m wide):
      Exact H-plan massing (central 47.2x12.2 m hall + twin projecting 12.0x21.0 m end pavilions),
      Seoul granite ashlar walls, horizontal stone string courses, stepped corner buttresses, crenellated
      parapet battlements, steep charcoal-slate roofs behind parapets, Gothic gable dormers, and recessed
      3-story lancet/mullioned windows on front, rear, and wing flanks.
  - Stone 3-Bay Pointed-Arch Entrance Arcade / Portico (lz = +5.3..+8.4 m):
      Monumental Collegiate Gothic triple-arch granite entrance arcade with crenellated balcony parapet,
      central grand pointed portal, and warm glowing recessed lobby doors.
  - Central 5-Story Castellated Granite Clock Tower (~33.2 m peak):
      Stepped square granite shaft with corner buttresses, pointed-arch Gothic belfry windows on all 4 faces,
      bronze/gold circular clock faces with dark hands, corbelled machicolation cornice, sharp crenellated
      parapet battlements, 4 corner turret pinnacles, and central bronze finial.
  - Night-Only Collegiate Illumination (A25 TOD: 0 at noon, 0.55x sunset, 1.0x night; ZERO daytime leak):
      Warm amber collegiate window panes (`Night_Glow_Windows`, zero opaque glass in front!) paired with
      dignified clock-face glow, tower cornice uplighting, portico soffit & stair lanterns (`Night_Glow_Tower`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plinth     (roughness 0.86, metallic 0.02, non-emissive)
  2. Granite_Gothic     (roughness 0.74, metallic 0.04, non-emissive)
  3. Roof_Slate_Bronze  (roughness 0.46, metallic 0.34, non-emissive)
  4. Night_Glow_Windows (roughness 0.22, metallic 0.08, warm amber collegiate windows, TOD-modulated)
  5. Night_Glow_Tower   (roughness 0.28, metallic 0.06, clock face & tower/lantern uplight, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_korea_univ_main.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "korea-univ-main.glb")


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


# Curated 1934 Korea University Seoul Granite Collegiate Gothic Palette
PLINTH_SKIRT = 0x6c6962  # Deep -3.8 m rusticated granite foundation skirt
PLINTH_BASE  = 0x8e8a81  # Rusticated lower ashlar base course & cheek walls
PLINTH_STEP  = 0xbdb9af  # Dressed granite stair treads & forecourt terrace paving
PLANTER_SOIL = 0x4b5c3e  # Terraced forecourt evergreen hedge / lawn bed

GRAN_MAIN    = 0xbeb9ae  # Iconic Seoul warm-gray granite ashlar walls
GRAN_TRIM    = 0xd2cdc2  # Carved limestone-bright granite string courses, mullions & merlons
GRAN_BUTT    = 0xa49f94  # Stepped buttresses, piers & rusticated quoins
GRAN_DEEP    = 0x7b776e  # Deeply recessed Gothic arch shadow reveals

SLATE_ROOF   = 0x383f48  # Steep dark charcoal-slate Collegiate Gothic roof
SLATE_LIGHT  = 0x4a525d  # Roof hip/ridge facet highlight
BRONZE_DARK  = 0x3f3528  # Aged bronze doors, clock hands & cresting
BRONZE_GOLD  = 0xb89242  # Gilded bronze clock bezel & tower spire accent

WIN_DAY      = 0x3b4856  # Cool slate leaded-glass daytime window (glows warm amber at night!)
BELFRY_DAY   = 0x454d58  # Belfry lancet daytime tone
CLOCK_DAY    = 0xece4d0  # Cream-ivory clock dial face (glows warm gold at night!)
UPLIGHT_DAY  = 0xd6d1c6  # Warm granite cornice strip (matches stone by day -> uplight at night!)

DECK_Y  = 0.75           # Main portico terrace deck (+0.75 m rel. to 43.86 m HDEM origin)
SKIRT_Y = -3.80          # Deep foundation skirt covering -1.25..+0.59 m Anam terrain slope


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

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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
        faces = [(b01, b11, t11, t01), (b10, b00, t00, t10), (b00, b01, t01, t00), (b11, b10, t10, t11)]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def hip_roof(self, cx, y0, cz, w, d, h, ridge_inset_x, ridge_inset_z, hex_c, shade=1.0):
        hx, hz = w * 0.5, d * 0.5
        rx = max(0.05, hx - ridge_inset_x)
        rz = max(0.05, hz - ridge_inset_z)
        y1 = y0 + h
        p00 = (cx - hx, y0, cz - hz); p10 = (cx + hx, y0, cz - hz)
        p11 = (cx + hx, y0, cz + hz); p01 = (cx - hx, y0, cz + hz)
        q00 = (cx - rx, y1, cz - rz); q10 = (cx + rx, y1, cz - rz)
        q11 = (cx + rx, y1, cz + rz); q01 = (cx - rx, y1, cz + rz)
        self.quad(p01, p11, q11, q01, hex_c, shade * 1.04)
        self.quad(p10, p00, q00, q10, hex_c, shade * 0.92)
        self.quad(p00, p01, q01, q00, hex_c, shade * 0.96)
        self.quad(p11, p10, q10, q11, hex_c, shade * 1.00)
        self.quad(q01, q11, q10, q00, hex_c, shade * 1.06)

    def gable_prism_z(self, cx, y0, z0, z1, half_w, ridge_h, hex_c, shade=1.0, cap_front=True, cap_back=True):
        y1 = y0 + ridge_h
        self.quad((cx - half_w, y0, z0), (cx - half_w, y0, z1), (cx, y1, z1), (cx, y1, z0), hex_c, shade * 0.94)
        self.quad((cx + half_w, y0, z1), (cx + half_w, y0, z0), (cx, y1, z0), (cx, y1, z1), hex_c, shade * 1.04)
        if cap_front:
            self.tri((cx - half_w, y0, z1), (cx + half_w, y0, z1), (cx, y1, z1), hex_c, shade * 1.00)
        if cap_back:
            self.tri((cx + half_w, y0, z0), (cx - half_w, y0, z0), (cx, y1, z0), hex_c, shade * 0.92)

    def pointed_arch_panel(self, cx, y0, cz, w, h_rect, h_arch, normal_dir, hex_c, shade=1.0):
        hw = w * 0.5
        y_spr = y0 + h_rect
        y_mid = y_spr + h_arch * 0.56
        y_top = y_spr + h_arch
        if normal_dir == "+Z":
            pts = [(cx - hw, y0, cz), (cx + hw, y0, cz), (cx + hw, y_spr, cz),
                   (cx + hw * 0.62, y_mid, cz), (cx, y_top, cz),
                   (cx - hw * 0.62, y_mid, cz), (cx - hw, y_spr, cz)]
        elif normal_dir == "-Z":
            pts = [(cx + hw, y0, cz), (cx - hw, y0, cz), (cx - hw, y_spr, cz),
                   (cx - hw * 0.62, y_mid, cz), (cx, y_top, cz),
                   (cx + hw * 0.62, y_mid, cz), (cx + hw, y_spr, cz)]
        elif normal_dir == "+X":
            pts = [(cx, y0, cz + hw), (cx, y0, cz - hw), (cx, y_spr, cz - hw),
                   (cx, y_mid, cz - hw * 0.62), (cx, y_top, cz),
                   (cx, y_mid, cz + hw * 0.62), (cx, y_spr, cz + hw)]
        else:  # "-X"
            pts = [(cx, y0, cz - hw), (cx, y0, cz + hw), (cx, y_spr, cz + hw),
                   (cx, y_mid, cz + hw * 0.62), (cx, y_top, cz),
                   (cx, y_mid, cz - hw * 0.62), (cx, y_spr, cz - hw)]
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in pts]
        for a, b, d in ((0, 1, 2), (0, 2, 6), (6, 2, 3), (6, 3, 5), (5, 3, 4)):
            try:
                self.bm.faces.new((vs[a], vs[b], vs[d])).smooth = False
            except ValueError:
                pass

    def rect_panel(self, cx, y0, cz, w, h, normal_dir, hex_c, shade=1.0):
        hw = w * 0.5
        y1 = y0 + h
        if normal_dir == "+Z":
            self.quad((cx - hw, y0, cz), (cx + hw, y0, cz), (cx + hw, y1, cz), (cx - hw, y1, cz), hex_c, shade)
        elif normal_dir == "-Z":
            self.quad((cx + hw, y0, cz), (cx - hw, y0, cz), (cx - hw, y1, cz), (cx + hw, y1, cz), hex_c, shade)
        elif normal_dir == "+X":
            self.quad((cx, y0, cz + hw), (cx, y0, cz - hw), (cx, y1, cz - hw), (cx, y1, cz + hw), hex_c, shade)
        else:
            self.quad((cx, y0, cz - hw), (cx, y0, cz + hw), (cx, y1, cz + hw), (cx, y1, cz - hw), hex_c, shade)

    def disc_face(self, cx, cy, cz, r, segs, normal_dir, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vc = self._v((cx, cy, cz), rgba)
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            ca, sa = math.cos(a) * r, math.sin(a) * r
            if normal_dir == "+Z":
                pt = (cx + ca, cy + sa, cz)
            elif normal_dir == "-Z":
                pt = (cx - ca, cy + sa, cz)
            elif normal_dir == "+X":
                pt = (cx, cy + sa, cz - ca)
            else:
                pt = (cx, cy + sa, cz + ca)
            ring.append(self._v(pt, rgba))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((vc, ring[i], ring[j])).smooth = False
            except ValueError:
                pass

    def ring_bezel(self, cx, cy, cz, r_in, r_out, segs, normal_dir, hex_c, shade=1.0):
        for i in range(segs):
            a0 = 2.0 * math.pi * i / segs
            a1 = 2.0 * math.pi * (i + 1) / segs
            c0, s0 = math.cos(a0), math.sin(a0)
            c1, s1 = math.cos(a1), math.sin(a1)
            if normal_dir == "+Z":
                p0 = (cx + c0 * r_in, cy + s0 * r_in, cz)
                p1 = (cx + c0 * r_out, cy + s0 * r_out, cz)
                p2 = (cx + c1 * r_out, cy + s1 * r_out, cz)
                p3 = (cx + c1 * r_in, cy + s1 * r_in, cz)
            else:  # "-Z"
                p0 = (cx - c0 * r_in, cy + s0 * r_in, cz)
                p1 = (cx - c0 * r_out, cy + s0 * r_out, cz)
                p2 = (cx - c1 * r_out, cy + s1 * r_out, cz)
                p3 = (cx - c1 * r_in, cy + s1 * r_in, cz)
            self.quad(p0, p1, p2, p3, hex_c, shade)

    def spire_oct(self, cx, y0, cz, r_bot, h_shaft, h_tip, hex_c, shade=1.0, segs=4):
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        rot = math.pi / segs
        ring0, ring1 = [], []
        for i in range(segs):
            a = rot + 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            ring0.append(self._v((cx + ca * r_bot, y0, cz + sa * r_bot), r0))
            ring1.append(self._v((cx + ca * r_bot * 0.84, y0 + h_shaft, cz + sa * r_bot * 0.84), r1))
        apex = self._v((cx, y0 + h_shaft + h_tip, cz), r1)
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i])).smooth = False
                self.bm.faces.new((ring1[i], ring1[j], apex)).smooth = False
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


def build_plinth_and_front_steps(plinth, gran, roof, em_tower):
    """Deep -3.8 m Anam hillside granite skirt, terraced forecourt & ceremonial front stone steps."""
    # Main H-plan foundation skirt & rusticated granite base (y = -3.80..+0.75 m)
    plinth.slim_box(0.0, SKIRT_Y, -0.8, 47.6, (DECK_Y - SKIRT_Y), 12.6, PLINTH_SKIRT, 0.96)
    for sx in (-1.0, 1.0):
        plinth.slim_box(sx * 29.5, SKIRT_Y, 0.0, 12.4, (DECK_Y - SKIRT_Y), 21.4, PLINTH_SKIRT, 0.98)

    # Raised forecourt terrace apron between projecting wings (lx in [-23.4, +23.4], lz in [+5.2, +9.4])
    plinth.slim_box(0.0, SKIRT_Y, 7.3, 46.8, (DECK_Y - SKIRT_Y), 4.2, PLINTH_BASE, 1.00)
    plinth.slim_box(0.0, DECK_Y - 0.14, 7.3, 47.2, 0.18, 4.4, PLINTH_STEP, 1.04)

    # Grand Terraced Front Stone Steps descending toward Central Plaza (lx in [-11.8, +11.8], lz = +9.4..+12.8)
    for i in range(6):
        sy = DECK_Y - 0.21 * (i + 1)
        sz = 9.65 + i * 0.56
        plinth.slim_box(0.0, SKIRT_Y, sz, 23.2 + i * 0.35, (sy - SKIRT_Y), 0.62,
                        PLINTH_STEP if i % 2 == 0 else PLINTH_BASE, 1.02)

    # Flanking carved granite cheek walls, stair lantern piers & terraced stone planters
    for sx in (-1.0, 1.0):
        # Cheek walls framing the grand staircase
        plinth.slim_box(sx * 12.6, SKIRT_Y, 11.1, 1.25, (DECK_Y + 0.55 - SKIRT_Y), 3.6, PLINTH_BASE, 1.02)
        gran.slim_box(sx * 12.6, DECK_Y + 0.55, 11.1, 1.45, 0.18, 3.8, GRAN_TRIM, 1.05)
        # Classical Collegiate Gothic stone lantern piers at top & bottom of steps
        for pz, py_base in ((9.45, DECK_Y + 0.60), (12.75, DECK_Y - 0.55)):
            px = sx * 12.6
            gran.slim_box(px, py_base, pz, 1.10, 1.15, 1.10, GRAN_BUTT, 1.02)
            gran.slim_box(px, py_base + 1.15, pz, 1.28, 0.16, 1.28, GRAN_TRIM, 1.05)
            em_tower.slim_box(px, py_base + 1.31, pz, 0.56, 0.68, 0.56, CLOCK_DAY, 1.06, cap_top=False)
            roof.slim_box(px, py_base + 1.99, pz, 0.86, 0.22, 0.86, BRONZE_DARK, 1.04)

        # Terraced granite planter beds flanking the staircase (lx in [13.6..22.8], lz in [9.4..12.2])
        plinth.slim_box(sx * 18.2, SKIRT_Y, 10.8, 9.2, (DECK_Y - 0.15 - SKIRT_Y), 2.8, PLINTH_BASE, 1.00)
        plinth.slim_box(sx * 18.2, DECK_Y - 0.15, 10.8, 8.6, 0.30, 2.2, PLANTER_SOIL, 1.02)
        gran.slim_box(sx * 18.2, DECK_Y - 0.25, 12.2, 9.4, 0.22, 0.36, GRAN_TRIM, 1.04)


def add_battlement_run_x(gran, x0, x1, y_base, cz, depth, step=2.1, merlon_w=1.15, merlon_h=0.92):
    """Add crisp Collegiate Gothic crenellated parapet battlements along X."""
    n = max(2, int(round((x1 - x0) / step)))
    dx = (x1 - x0) / n
    for i in range(n + 1):
        mx = x0 + i * dx
        gran.slim_box(mx, y_base, cz, min(merlon_w, dx * 0.58), merlon_h, depth, GRAN_TRIM, 1.04)


def add_battlement_run_z(gran, cx, z0, z1, y_base, width, step=2.1, merlon_d=1.15, merlon_h=0.92):
    """Add crisp Collegiate Gothic crenellated parapet battlements along Z."""
    n = max(2, int(round((z1 - z0) / step)))
    dz = (z1 - z0) / n
    for i in range(n + 1):
        mz = z0 + i * dz
        gran.slim_box(cx, y_base, mz, width, merlon_h, min(merlon_d, dz * 0.58), GRAN_TRIM, 1.03)


def build_wings_and_portico(plinth, gran, roof, em_win, em_tower):
    """Symmetrical 3-story Collegiate Gothic granite wings, projecting end pavilions & stone portico."""
    y0 = DECK_Y
    wing_h = 14.4    # 3 tall collegiate stories up to cornice
    pav_h  = 15.2    # Projecting end pavilions step slightly higher

    # ── Central Main Hall Bar (lx in [-23.6, +23.6], lz in [-6.9, +5.3]) ──
    # Rusticated 1F granite base course
    plinth.slim_box(0.0, y0, -0.8, 47.4, 1.65, 12.4, PLINTH_BASE, 0.99)
    # Main 3-story ashlar granite core
    gran.slim_box(0.0, y0 + 1.65, -0.8, 47.0, wing_h - 1.65, 12.0, GRAN_MAIN, 1.00)
    # Horizontal carved granite string courses (1F sill, 2F belt, 3F belt, parapet cornice)
    for cy, ch, pad in ((y0 + 1.65, 0.32, 0.45), (y0 + 5.65, 0.36, 0.52),
                        (y0 + 9.95, 0.36, 0.52), (y0 + wing_h - 0.15, 0.58, 0.72)):
        gran.slim_box(0.0, cy, -0.8, 47.0 + pad, ch, 12.0 + pad, GRAN_TRIM, 1.04)

    # Crenellated roof parapet battlements along front (+Z) and rear (-Z) of main bar
    for sx in (-1.0, 1.0):
        x_a, x_b = (6.2, 22.8) if sx > 0 else (-22.8, -6.2)
        add_battlement_run_x(gran, x_a, x_b, y0 + wing_h + 0.35, 5.25, 0.62, step=2.1)
        add_battlement_run_x(gran, x_a, x_b, y0 + wing_h + 0.35, -6.85, 0.62, step=2.1)

    # Steep dark charcoal-slate main wing roof behind parapet
    roof.hip_roof(0.0, y0 + wing_h + 0.15, -0.8, 46.2, 11.2, 4.3, 2.0, 5.2, SLATE_ROOF, 1.02)
    roof.slim_box(0.0, y0 + wing_h + 4.45, -0.8, 42.4, 0.34, 0.42, BRONZE_DARK, 1.06)

    # Front (+Z) & Rear (-Z) recessed 3-story Gothic mullioned windows & stepped pilasters on main bar
    bay_xs = (-20.4, -16.8, -13.2, -9.6, 9.6, 13.2, 16.8, 20.4)
    pil_xs = (-22.2, -18.6, -15.0, -11.4, -7.8, 7.8, 11.4, 15.0, 18.6, 22.2)
    for px in pil_xs:
        gran.slim_box(px, y0 + 0.1, 5.32, 0.72, wing_h + 0.35, 0.56, GRAN_BUTT, 1.01)
        gran.slim_box(px, y0 + 0.1, -6.92, 0.72, wing_h + 0.35, 0.56, GRAN_BUTT, 0.96)

    for bx in bay_xs:
        for z_face, ndir, m_off in ((5.30, "+Z", 0.08), (-6.90, "-Z", -0.08)):
            # 1F tall mullioned rectangular Gothic window
            em_win.rect_panel(bx, y0 + 2.05, z_face, 2.05, 3.15, ndir, WIN_DAY, 1.02)
            gran.slim_box(bx, y0 + 2.05, z_face + m_off, 0.18, 3.15, 0.18, GRAN_TRIM, 1.03, cap_top=False)
            # 2F tall mullioned window
            em_win.rect_panel(bx, y0 + 6.15, z_face, 2.05, 3.30, ndir, WIN_DAY, 1.04)
            gran.slim_box(bx, y0 + 6.15, z_face + m_off, 0.18, 3.30, 0.18, GRAN_TRIM, 1.03, cap_top=False)
            # 3F pointed-arch Collegiate Gothic lancet window
            em_win.pointed_arch_panel(bx, y0 + 10.45, z_face, 2.05, 2.35, 1.15, ndir, WIN_DAY, 1.06)
            gran.slim_box(bx, y0 + 10.45, z_face + m_off, 0.18, 2.70, 0.18, GRAN_TRIM, 1.04, cap_top=False)

        # Sculpted Gothic roof dormer gables above alternating wing bays (front +Z)
        if abs(bx) in (16.8, 9.6):
            gran.gable_prism_z(bx, y0 + wing_h + 0.4, 3.4, 5.45, 1.55, 2.35, GRAN_TRIM, 1.05)
            em_win.pointed_arch_panel(bx, y0 + wing_h + 0.55, 5.49, 1.15, 0.95, 0.65, "+Z", WIN_DAY, 1.05)

    # ── Symmetrical Projecting East (+X) & West (-X) End Pavilions (lx in [+-23.5..+-35.5], lz in [-10.5..+10.4]) ──
    for sx in (-1.0, 1.0):
        px_c = sx * 29.5
        plinth.slim_box(px_c, y0, -0.05, 12.2, 1.65, 21.2, PLINTH_BASE, 0.99)
        gran.slim_box(px_c, y0 + 1.65, -0.05, 12.0, pav_h - 1.65, 20.9, GRAN_MAIN, 1.01)
        # String courses & crowning parapet cornice
        for cy, ch, pad in ((y0 + 1.65, 0.34, 0.46), (y0 + 5.65, 0.38, 0.54),
                            (y0 + 9.95, 0.38, 0.54), (y0 + pav_h - 0.15, 0.62, 0.78)):
            gran.slim_box(px_c, cy, -0.05, 12.0 + pad, ch, 20.9 + pad, GRAN_TRIM, 1.05)

        # 4 stepped corner buttresses with Gothic gablet caps on each end pavilion
        for bx_s in (-1.0, 1.0):
            for bz_s in (-1.0, 1.0):
                cbx = px_c + bx_s * 6.05
                cbz = -0.05 + bz_s * 10.50
                gran.slim_box(cbx, y0, cbz, 1.45, 7.6, 1.45, GRAN_BUTT, 0.98)
                gran.slim_box(cbx, y0 + 7.6, cbz, 1.18, pav_h - 7.1, 1.18, GRAN_BUTT, 1.01)
                gran.spire_oct(cbx, y0 + pav_h + 0.5, cbz, 0.58, 0.95, 1.55, GRAN_TRIM, 1.06, segs=4)

        # Crenellated parapet battlements wrapping front, rear & outer flank of end pavilions
        add_battlement_run_x(gran, px_c - 4.8, px_c + 4.8, y0 + pav_h + 0.35, 10.35, 0.62, step=2.1)
        add_battlement_run_x(gran, px_c - 4.8, px_c + 4.8, y0 + pav_h + 0.35, -10.45, 0.62, step=2.1)
        add_battlement_run_z(gran, px_c + sx * 5.95, -9.2, 9.2, y0 + pav_h + 0.35, 0.62, step=2.2)

        # Steep charcoal-slate pavilion roof + central stone gable fronting Central Plaza
        roof.hip_roof(px_c, y0 + pav_h + 0.15, -0.05, 11.4, 20.2, 4.9, 5.2, 2.2, SLATE_ROOF, 1.02)
        gran.gable_prism_z(px_c, y0 + pav_h + 0.35, 8.2, 10.55, 4.4, 3.6, GRAN_MAIN, 1.03)
        gran.spire_oct(px_c, y0 + pav_h + 3.9, 10.35, 0.34, 0.65, 1.20, GRAN_TRIM, 1.07, segs=4)

        # Front (+Z) & Rear (-Z) grand triple-bay Collegiate Gothic windows on end pavilions
        for z_f, ndir, m_off in ((10.48, "+Z", 0.08), (-10.58, "-Z", -0.08)):
            for ox in (-3.0, 0.0, 3.0):
                em_win.rect_panel(px_c + ox, y0 + 2.05, z_f, 1.85, 3.15, ndir, WIN_DAY, 1.03)
                em_win.rect_panel(px_c + ox, y0 + 6.15, z_f, 1.85, 3.30, ndir, WIN_DAY, 1.04)
                em_win.pointed_arch_panel(px_c + ox, y0 + 10.45, z_f, 1.85, 2.55, 1.25, ndir, WIN_DAY, 1.06)
                gran.slim_box(px_c + ox, y0 + 2.05, z_f + m_off, 0.16, 11.4, 0.16, GRAN_TRIM, 1.03, cap_top=False)
        # Subtle gable lancet window on front pavilion gable
        em_win.pointed_arch_panel(px_c, y0 + pav_h + 0.85, 10.60, 1.35, 1.15, 0.75, "+Z", WIN_DAY, 1.06)

        # Outer flank (+X on East wing, -X on West wing) 5 bays of 3-story Gothic windows
        fx = px_c + sx * 6.08
        fdir = "+X" if sx > 0 else "-X"
        for fz in (-7.2, -3.6, 0.0, 3.6, 7.2):
            em_win.rect_panel(fx, y0 + 2.05, fz, 1.95, 3.15, fdir, WIN_DAY, 1.01)
            em_win.rect_panel(fx, y0 + 6.15, fz, 1.95, 3.30, fdir, WIN_DAY, 1.03)
            em_win.pointed_arch_panel(fx, y0 + 10.45, fz, 1.95, 2.45, 1.20, fdir, WIN_DAY, 1.05)

    # ── Monumental Stone 3-Bay Pointed-Arch Entrance Arcade / Portico (lx in [-7.6, +7.6], lz = +5.3..+8.6) ──
    port_h = 6.2
    # Solid lower stone arcade piers (4 heavy piers defining 3 pointed entrance bays!)
    for px in (-6.6, -2.6, 2.6, 6.6):
        gran.slim_box(px, y0, 8.2, 1.45, port_h, 1.55, GRAN_BUTT, 1.02)
        gran.slim_box(px, y0, 6.8, 1.10, port_h, 2.8, GRAN_MAIN, 0.98)
    # Upper spandrel entablature, cornice & crenellated portico balcony parapet
    gran.slim_box(0.0, y0 + 4.95, 7.05, 15.2, 1.45, 3.65, GRAN_MAIN, 1.03)
    gran.slim_box(0.0, y0 + port_h + 0.20, 7.10, 15.8, 0.45, 4.05, GRAN_TRIM, 1.05)
    add_battlement_run_x(gran, -7.1, 7.1, y0 + port_h + 0.62, 8.92, 0.56, step=1.75, merlon_w=0.95, merlon_h=0.82)
    # Central decorative Gothic gablet crowning the main entrance bay
    gran.gable_prism_z(0.0, y0 + port_h + 0.50, 8.15, 9.20, 3.25, 2.45, GRAN_TRIM, 1.06)
    gran.spire_oct(0.0, y0 + port_h + 2.90, 8.95, 0.28, 0.55, 1.05, GRAN_TRIM, 1.07, segs=4)

    # Recessed glowing Gothic lobby portals & warm arcade soffit uplighting
    em_win.pointed_arch_panel(0.0, y0 + 0.15, 5.42, 3.85, 3.35, 1.45, "+Z", WIN_DAY, 1.08)
    roof.slim_box(0.0, y0 + 0.15, 5.52, 0.24, 3.45, 0.22, BRONZE_DARK, 0.96, cap_top=False)
    for ox in (-4.6, 4.6):
        em_win.pointed_arch_panel(ox, y0 + 0.15, 5.42, 2.55, 3.10, 1.15, "+Z", WIN_DAY, 1.05)
    # Warm portico soffit & balcony cornice architectural uplight strip
    em_tower.slim_box(0.0, y0 + 4.78, 8.10, 12.6, 0.24, 0.55, UPLIGHT_DAY, 1.04, cap_top=False)


def build_central_clock_tower(gran, roof, em_win, em_tower):
    """Iconic 5-story castellated granite clock tower (~33.2 m peak) with belfry lancets & bronze/gold clocks."""
    y0 = DECK_Y

    # ── Lower Tower Core (y = y0 .. y0 + 16.4 m, rising cleanly out of main hall) ──
    gran.slim_box(0.0, y0, -0.3, 11.0, 16.4, 11.4, GRAN_MAIN, 1.02)
    # 2F & 3F grand central Gothic triple-lancet tower windows facing Central Plaza (+Z) & rear (-Z)
    for z_f, ndir, m_off in ((5.48, "+Z", 0.08), (-6.08, "-Z", -0.08)):
        em_win.pointed_arch_panel(0.0, y0 + 7.2, z_f, 4.4, 4.8, 2.2, ndir, WIN_DAY, 1.08)
        for mx in (-1.15, 1.15):
            gran.slim_box(mx, y0 + 7.2, z_f + m_off, 0.22, 5.8, 0.24, GRAN_TRIM, 1.04, cap_top=False)

    # ── 4th Story Clock Stage (y = y0 + 16.4 .. y0 + 23.4 m) ──
    gran.slim_box(0.0, y0 + 16.1, -0.3, 11.6, 0.56, 12.0, GRAN_TRIM, 1.05)
    gran.slim_box(0.0, y0 + 16.4, -0.3, 10.2, 7.0, 10.4, GRAN_MAIN, 1.03)

    # ── 5th Story Belfry Stage (y = y0 + 23.4 .. y0 + 30.2 m) ──
    gran.slim_box(0.0, y0 + 23.1, -0.3, 10.8, 0.54, 11.0, GRAN_TRIM, 1.05)
    gran.slim_box(0.0, y0 + 23.4, -0.3, 9.4, 6.8, 9.6, GRAN_MAIN, 1.04)

    # Corbelled Machicolation Cornice & Crenellated Battlement Crown (y = y0 + 29.8 .. y0 + 31.8 m)
    gran.slim_box(0.0, y0 + 29.7, -0.3, 10.1, 0.55, 10.3, GRAN_BUTT, 1.03)
    gran.slim_box(0.0, y0 + 30.2, -0.3, 10.6, 0.62, 10.8, GRAN_TRIM, 1.06)
    # Recessed tower roof deck inside battlements
    roof.slim_box(0.0, y0 + 30.1, -0.3, 9.0, 0.45, 9.2, SLATE_ROOF, 0.96)
    # Crisp crenellated parapet battlements around all 4 edges of the clock tower crown!
    add_battlement_run_x(gran, -3.9, 3.9, y0 + 30.80, 4.78, 0.64, step=1.55, merlon_w=0.88, merlon_h=1.08)
    add_battlement_run_x(gran, -3.9, 3.9, y0 + 30.80, -5.38, 0.64, step=1.55, merlon_w=0.88, merlon_h=1.08)
    add_battlement_run_z(gran, 4.98, -4.1, 3.5, y0 + 30.80, 0.64, step=1.55, merlon_d=0.88, merlon_h=1.08)
    add_battlement_run_z(gran, -4.98, -4.1, 3.5, y0 + 30.80, 0.64, step=1.55, merlon_d=0.88, merlon_h=1.08)

    # ── 4 Stepped Corner Buttresses Rising into Castellated Corner Turret Pinnacles (~33.4 m!) ──
    for bx in (-1.0, 1.0):
        for bz in (-1.0, 1.0):
            # Lower buttress tier
            gran.slim_box(bx * 5.45, y0, -0.3 + bz * 5.65, 1.75, 16.4, 1.75, GRAN_BUTT, 1.00)
            # Mid buttress tier
            gran.slim_box(bx * 5.05, y0 + 16.4, -0.3 + bz * 5.15, 1.55, 7.0, 1.55, GRAN_BUTT, 1.02)
            # Upper corner turret shaft rising proudly above main battlements
            tx = bx * 4.72
            tz = -0.3 + bz * 4.82
            gran.slim_box(tx, y0 + 23.4, tz, 1.48, 8.6, 1.48, GRAN_TRIM, 1.04)
            gran.slim_box(tx, y0 + 31.8, tz, 1.72, 0.36, 1.72, GRAN_TRIM, 1.06)
            gran.spire_oct(tx, y0 + 32.16, tz, 0.68, 0.55, 1.25, GRAN_TRIM, 1.08, segs=4)

    # Central bronze finial / flagpole spire crowning the tower
    roof.spire_oct(0.0, y0 + 30.5, -0.3, 0.28, 2.2, 2.0, BRONZE_GOLD, 1.08, segs=6)

    # ── Iconic Circular Bronze/Gold Clock Faces on Front (+Z) & Rear (-Z) at y0 + 19.8 m ──
    cy_clk = y0 + 19.85
    for z_clk, ndir, sgn in ((4.98, "+Z", 1.0), (-5.58, "-Z", -1.0)):
        # Sculpted granite surround frame
        gran.slim_box(0.0, cy_clk - 2.15, z_clk - sgn * 0.14, 4.3, 4.3, 0.36, GRAN_TRIM, 1.05)
        # Warm glowing ivory-gold clock dial (12-sided disc, night-modulated)
        em_tower.disc_face(0.0, cy_clk, z_clk + sgn * 0.06, 1.62, 12, ndir, CLOCK_DAY, 1.06)
        # Gilded bronze circular bezel ring
        roof.ring_bezel(0.0, cy_clk, z_clk + sgn * 0.11, 1.55, 1.88, 12, ndir, BRONZE_GOLD, 1.08)
        # Crisp dark bronze clock hands (10:10 iconic pose!)
        roof.slim_box(0.0, cy_clk - 0.14, z_clk + sgn * 0.15, 0.24, 0.28, 0.12, BRONZE_DARK, 1.00)
        roof.quad((-0.09, cy_clk - 0.05, z_clk + sgn * 0.16), (0.09, cy_clk - 0.05, z_clk + sgn * 0.16),
                  (0.82 * sgn, cy_clk + 1.08, z_clk + sgn * 0.16), (0.66 * sgn, cy_clk + 1.18, z_clk + sgn * 0.16),
                  BRONZE_DARK, 1.00)
        roof.quad((-0.09, cy_clk - 0.05, z_clk + sgn * 0.16), (0.09, cy_clk - 0.05, z_clk + sgn * 0.16),
                  (-0.62 * sgn, cy_clk + 0.72, z_clk + sgn * 0.16), (-0.76 * sgn, cy_clk + 0.60, z_clk + sgn * 0.16),
                  BRONZE_DARK, 1.00)

    # Side 4th-story pointed Gothic lancets on East (+X) and West (-X) faces
    for sx in (-1.0, 1.0):
        fdir = "+X" if sx > 0 else "-X"
        em_win.pointed_arch_panel(sx * 5.16, y0 + 17.5, -0.3, 2.15, 3.1, 1.35, fdir, WIN_DAY, 1.05)

    # ── Twin Pointed-Arch Gothic Belfry Windows on All 4 Sides of 5th Story (y0 + 24.2..+29.2 m) ──
    for off in (-1.55, 1.55):
        # Front (+Z) & Rear (-Z)
        em_win.pointed_arch_panel(off, y0 + 24.3, 4.56, 1.95, 3.35, 1.35, "+Z", BELFRY_DAY, 1.06)
        gran.slim_box(off, y0 + 24.3, 4.66, 0.18, 3.65, 0.20, GRAN_TRIM, 1.04, cap_top=False)
        em_win.pointed_arch_panel(off, y0 + 24.3, -5.16, 1.95, 3.35, 1.35, "-Z", BELFRY_DAY, 1.02)
        gran.slim_box(off, y0 + 24.3, -5.26, 0.18, 3.65, 0.20, GRAN_TRIM, 1.02, cap_top=False)
        # East (+X) & West (-X)
        em_win.pointed_arch_panel(4.76, y0 + 24.3, -0.3 + off, 1.95, 3.35, 1.35, "+X", BELFRY_DAY, 1.04)
        em_win.pointed_arch_panel(-4.76, y0 + 24.3, -0.3 + off, 1.95, 3.35, 1.35, "-X", BELFRY_DAY, 1.02)

    # ── Subtle Tower Architectural Uplighting Strips (zero daytime leak -> dignified warm glow at night) ──
    em_tower.slim_box(0.0, y0 + 16.58, 5.45, 7.6, 0.26, 0.34, UPLIGHT_DAY, 1.04, cap_top=False)
    em_tower.slim_box(0.0, y0 + 23.58, 4.98, 7.2, 0.26, 0.34, UPLIGHT_DAY, 1.04, cap_top=False)
    em_tower.slim_box(0.0, y0 + 30.72, 5.02, 7.4, 0.28, 0.36, UPLIGHT_DAY, 1.06, cap_top=False)
    em_tower.slim_box(0.0, y0 + 30.72, -5.62, 7.4, 0.28, 0.36, UPLIGHT_DAY, 1.04, cap_top=False)
    for sx in (-1.0, 1.0):
        em_tower.slim_box(sx * 5.20, y0 + 30.72, -0.3, 0.36, 0.28, 7.2, UPLIGHT_DAY, 1.04, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plinth   = BucketBuilder("Granite_Plinth",     roughness=0.86, metallic=0.02)
    gran     = BucketBuilder("Granite_Gothic",     roughness=0.74, metallic=0.04)
    roof     = BucketBuilder("Roof_Slate_Bronze",  roughness=0.46, metallic=0.34)
    em_win   = BucketBuilder("Night_Glow_Windows", roughness=0.22, metallic=0.08,
                             emissive_rgb=(1.00, 0.78, 0.42), emissive_strength=1.65)
    em_tower = BucketBuilder("Night_Glow_Tower",   roughness=0.28, metallic=0.06,
                             emissive_rgb=(1.00, 0.86, 0.58), emissive_strength=1.25)

    build_plinth_and_front_steps(plinth, gran, roof, em_tower)
    build_wings_and_portico(plinth, gran, roof, em_win, em_tower)
    build_central_clock_tower(gran, roof, em_win, em_tower)

    objs = [b.to_object() for b in (plinth, gran, roof, em_win, em_tower)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[korea-univ-main] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[korea-univ-main] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
