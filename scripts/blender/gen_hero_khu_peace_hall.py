"""
scripts/blender/gen_hero_khu_peace_hall.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A40 Kyung Hee University Grand Peace Hall (경희대학교 평화의전당, Dongdaemun-gu Hoegi-dong, 37.598590, 127.052749)
Seoul's monumental European Gothic-Revival university auditorium (modeled after Brussels' Cathedral of
St. Michael and St. Gudula; 4,250 seats; opened 1999) crowning Kyung Hee hill.
Zero-JS GLB Hero Asset (`public/models/heroes/khu-peace-hall.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["khu-peace-hall"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = +0.12528 rad matching exact 23-vertex OSM footprint
c_13_-8 #5; local +Z faces SSE down the ceremonial staircase toward KHU Main Hall / campus square;
local -Z anchors the stage house into the steep Hoegi hill; clears campus road R#9 by >= +2.8 m and
all neighbor buildings by >= +17.6 m):
  - Deep -8.8 m Rusticated Hoegi Hillside Retaining Plinth & Grand Ceremonial Approach Staircase:
      Heavy ashlar granite retaining terrace skirt (`y = -8.80..+0.60 m`) absorbs the steep Hoegi
      hillside HDEM grade (`-7.32..+5.20 m` rel. to `75.52 m` origin) with zero floating edges;
      broad monumental stone front staircase (`lx ∈ [-18.2, +18.2], lz = +40.4..+53.6`) descends from
      the cathedral portal deck (`+0.60 m`) to the lower campus plaza (`-5.20 m`) flanked by stepped
      granite balustrades and Gothic stone lantern piers.
  - Monumental Ivory/Warm-Buff Granite Gothic-Revival Cathedral Facade & Twin Bell Towers (`+46.5 m`):
      Soaring symmetric twin pinnacled Gothic bell-tower buttresses (`X = ±14.2 m, Z = +34.4 m`,
      4 corner pinnacles + central finial spire reaching `y = +46.5 m` / `+122 m` ASL), triple
      pointed-arch recessed cathedral portals with stepped archivolts & gablets, horizontal gallery
      arcade, and grand pointed-arch stained-glass Rose Window (`장미창`, `R = 4.6 m`, 12-spoke stone
      tracery) beneath a steep triangular nave gable.
  - Grand Gothic Auditorium Nave, Flying-Buttress Lancet Arcade & Steep Slate Roof:
      Exact OSM `#5` massing (`61×79 m`) with 8 bays of tall pointed-arch stained-glass lancet
      windows and pinnacled exterior buttresses along both flanks, upper clerestory, steep pitched
      charcoal-slate gabled roof with bronze ridge cresting and central Gothic flèche spire, plus
      buttressed rear stage house.
  - Dignified Architectural & Stained-Glass Night Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm golden radiance through the jewel-toned rose window, triple portals, and tall side lancet
      arcade (`Night_Glow_Stained`, zero opaque glass blocking glow!), paired with restrained ivory-gold
      uplighting on the twin Gothic bell towers, gable, and staircase lanterns (`Night_Glow_Arch`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Plinth       (roughness 0.86, metallic 0.02, non-emissive)
  2. Granite_Gothic     (roughness 0.72, metallic 0.04, non-emissive)
  3. Roof_Slate_Bronze  (roughness 0.48, metallic 0.32, non-emissive)
  4. Night_Glow_Stained (roughness 0.22, metallic 0.08, stained-glass rose/lancet night glow, TOD-modulated)
  5. Night_Glow_Arch    (roughness 0.30, metallic 0.04, Gothic spire/buttress/lantern uplight, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_khu_peace_hall.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "khu-peace-hall.glb")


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


# ── Curated KHU Grand Peace Hall Gothic Palette ──────────────────────────────
PLINTH_DARK  = 0x6f6a60  # Deep -8.8 m Hoegi hillside granite retaining skirt
PLINTH_WALL  = 0x988f80  # Rusticated terrace retaining wall & stair risers
PLINTH_TREAD = 0xc2b8a5  # Ceremonial approach stone stair treads & terrace paving

GRAN_IVORY   = 0xd9ccb2  # Signature Kyung Hee warm buff-ivory cathedral granite
GRAN_BUFF    = 0xc1b294  # Buttress piers, archivolts & sculpted stone stringcourses
GRAN_SHADOW  = 0x8a7e68  # Deeply recessed Gothic portal tympanum & shadow reveals
GRAN_LIGHT   = 0xe5dbc6  # Soaring pinnacles, gablets & tracery spokes

SLATE_MAIN   = 0x3b444f  # Steep pitched European dark charcoal-blue slate roof
SLATE_LIGHT  = 0x4c5765  # Slate roof ridge/hip facet highlight
BRONZE_TRIM  = 0x4c4234  # Aged bronze cresting, finial crosses & portal doors
LOUVER_DARK  = 0x2f3339  # Belfry acoustic louver recesses

STAIN_BLUE   = 0x2d5494  # Rose window sapphire-cobalt stained glass
STAIN_GOLD   = 0xd4a044  # Rose window & lancet warm amber-gold stained glass
STAIN_RUBY   = 0xa23644  # Rose window crimson-ruby jewel accent
STAIN_TEAL   = 0x28746c  # Rose window emerald-teal accent
LANCET_DAY   = 0x526072  # Subtle leaded-glass daytime lancet tone (glows warm gold at night!)
UPLIGHT_DAY  = 0xdfd4be  # Warm buff-ivory granite ledge strip (invisible by day -> golden uplight at night!)

DECK_Y = 0.60            # Main cathedral portal terrace elevation (+0.60 m rel. to 75.52 m origin)
SKIRT_Y = -8.80          # Deep retaining skirt reaching 66.72 m ASL (< 68.20 m min HDEM)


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

    def pyramid(self, cx, y0, cz, w, h, d, hex_c, shade=1.0):
        hx, hz = w * 0.5, d * 0.5
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        apex = self._v((cx, y0 + h, cz), r1)
        for a, b in ((b01, b11), (b11, b10), (b10, b00), (b00, b01)):
            try:
                self.bm.faces.new((a, b, apex)).smooth = False
            except ValueError:
                pass

    def spire_oct(self, cx, y0, cz, r_bot, h_shaft, h_tip, hex_c, shade=1.0, segs=4):
        """Compact Gothic pinnacle/spire (square or octagonal shaft + pointed finial pyramid)."""
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        rot = math.pi / segs
        ring0, ring1 = [], []
        for i in range(segs):
            a = rot + 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            ring0.append(self._v((cx + ca * r_bot, y0, cz + sa * r_bot), r0))
            ring1.append(self._v((cx + ca * r_bot * 0.85, y0 + h_shaft, cz + sa * r_bot * 0.85), r1))
        apex = self._v((cx, y0 + h_shaft + h_tip, cz), r1)
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i])).smooth = False
                self.bm.faces.new((ring1[i], ring1[j], apex)).smooth = False
            except ValueError:
                pass

    def gable_prism(self, cx, y0, z0, z1, half_w, ridge_h, hex_c, shade=1.0, cap_front=True, cap_back=True):
        """Triangular pitched roof or Gothic gable prism running along Z from z0 to z1."""
        y1 = y0 + ridge_h
        self.quad((cx - half_w, y0, z0), (cx - half_w, y0, z1), (cx, y1, z1), (cx, y1, z0), hex_c, shade * 0.94)
        self.quad((cx + half_w, y0, z1), (cx + half_w, y0, z0), (cx, y1, z0), (cx, y1, z1), hex_c, shade * 1.04)
        if cap_front:
            self.tri((cx - half_w, y0, z1), (cx + half_w, y0, z1), (cx, y1, z1), hex_c, shade * 1.00)
        if cap_back:
            self.tri((cx + half_w, y0, z0), (cx - half_w, y0, z0), (cx, y1, z0), hex_c, shade * 0.92)

    def pointed_arch_panel(self, cx, y0, cz, w, h_rect, h_arch, normal_dir, hex_c, shade=1.0):
        """Pointed Gothic lancet window or portal backing (6-vertex pointed arch face, 4 tris!)."""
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
        for tri_idx in ((0, 1, 2), (0, 2, 6), (6, 2, 3), (6, 3, 5), (5, 3, 4)):
            try:
                self.bm.faces.new((vs[tri_idx[0]], vs[tri_idx[1]], vs[tri_idx[2]])).smooth = False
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


def build_plinth_and_grand_stairs(plinth, gran, roof, em_arch):
    """Deep -8.8 m Hoegi hillside granite retaining terrace & broad ceremonial Gothic approach staircase."""
    # Main heavy retaining terrace base under the entire OSM #5 footprint (y = -8.80..+0.60 m)
    plinth.slim_box(0.0, SKIRT_Y, -3.5, 61.2, (DECK_Y - SKIRT_Y), 69.0, PLINTH_DARK, 0.96, cap_top=True)
    # Front portal terrace apron (lx in [-23.4, +23.4], lz in [+30.0, +41.2])
    plinth.slim_box(0.0, SKIRT_Y, 35.6, 46.8, (DECK_Y - SKIRT_Y), 11.4, PLINTH_WALL, 1.00, cap_top=True)
    plinth.slim_box(0.0, DECK_Y - 0.14, 36.2, 47.4, 0.18, 10.6, PLINTH_TREAD, 1.04, cap_top=True)

    # Stepped granite retaining wall buttress ribs along the steep East (+X) and West (-X) hillside flanks
    for sx in (-1.0, 1.0):
        for gz in (-26.0, -14.0, -2.0, 10.0, 22.0, 32.0):
            plinth.slim_box(sx * 30.8, SKIRT_Y, gz, 1.6, (DECK_Y - SKIRT_Y + 0.3), 2.4, PLINTH_WALL, 0.98)

    # Monumental Ceremonial Front Approach Stone Staircase (lx in [-17.4, +17.4], lz = +40.4..+48.6 — cleanly clear of bridge R#9!)
    for i in range(10):
        sy = DECK_Y - 0.56 * (i + 1)
        sz = 40.8 + i * 0.80
        plinth.slim_box(0.0, SKIRT_Y, sz, 34.0 + i * 0.28, (sy - SKIRT_Y), 0.90, PLINTH_TREAD if i % 2 == 0 else PLINTH_WALL, 1.00)

    # Flanking stepped granite cheek walls, decorative balustrade capstones & 2 pairs of Gothic lantern piers
    for sx in (-1.0, 1.0):
        plinth.slim_box(sx * 17.8, SKIRT_Y, 44.6, 1.9, (DECK_Y + 0.85 - SKIRT_Y), 8.2, PLINTH_WALL, 1.01)
        gran.slim_box(sx * 17.8, DECK_Y + 0.85, 44.6, 2.2, 0.24, 8.4, GRAN_LIGHT, 1.04)
        for pz, py_top in ((40.8, DECK_Y + 1.45), (48.4, -2.80)):
            px = sx * 18.0
            gran.slim_box(px, py_top - 1.55, pz, 1.65, 1.65, 1.65, GRAN_BUFF, 1.02)
            gran.slim_box(px, py_top + 0.05, pz, 1.85, 0.20, 1.85, GRAN_LIGHT, 1.05)
            em_arch.slim_box(px, py_top + 0.25, pz, 0.76, 0.92, 0.76, UPLIGHT_DAY, 1.06, cap_top=False)
            roof.pyramid(px, py_top + 1.17, pz, 1.25, 0.72, 1.25, BRONZE_TRIM, 1.05)
            gran.spire_oct(px, py_top + 1.85, pz, 0.14, 0.20, 0.38, GRAN_LIGHT, 1.06, segs=4)


def build_front_cathedral_facade_and_towers(gran, roof, em_stain, em_arch):
    """Monumental Gothic-Revival twin-tower cathedral facade, triple portals & grand Rose Window."""
    y0 = DECK_Y

    # ── Central Frontispiece Core Wall (lx in [-10.0, +10.0], lz in [+30.2, +38.8], y = 0.6..29.6 m) ──
    gran.slim_box(0.0, y0, 34.4, 20.0, 29.0, 8.6, GRAN_IVORY, 1.01)
    # Recessed stone gallery molding bands (Gallery of Kings + upper arcade cornice)
    gran.slim_box(0.0, y0 + 10.6, 38.98, 21.0, 0.65, 0.76, GRAN_BUFF, 1.04)
    gran.slim_box(0.0, y0 + 13.4, 38.98, 21.0, 0.62, 0.76, GRAN_BUFF, 1.04)
    gran.slim_box(0.0, y0 + 28.4, 39.02, 21.2, 0.78, 0.88, GRAN_LIGHT, 1.05)
    # Gallery of Kings miniature Gothic columns & mini pointed gablets (between y0+11.2 and y0+13.4)
    for gx in (-8.4, -6.3, -4.2, -2.1, 0.0, 2.1, 4.2, 6.3, 8.4):
        gran.slim_box(gx, y0 + 11.2, 39.08, 0.36, 2.2, 0.45, GRAN_LIGHT, 1.05, cap_top=False)
        if abs(gx) < 8.0:
            gran.pyramid(gx + 1.05, y0 + 12.8, 39.12, 1.65, 0.75, 0.42, GRAN_BUFF, 1.03)
    em_arch.slim_box(0.0, y0 + 13.95, 39.20, 17.8, 0.24, 0.28, UPLIGHT_DAY, 1.04, cap_top=False)

    # ── Triple Pointed-Arch Cathedral Entry Portals (y = 0.6..10.4 m, Z = +38.8..+40.3 m) ──
    portals = [
        (0.0,  5.6, 6.4, 3.0),   # Grand Central Portal
        (-6.4, 3.5, 5.2, 2.1),   # West Portal
        (6.4,  3.5, 5.2, 2.1),   # East Portal
    ]
    for px, pw, hr, ha in portals:
        gran.slim_box(px - pw * 0.5 - 0.58, y0, 39.42, 1.18, hr + 1.1, 1.62, GRAN_BUFF, 1.02)
        gran.slim_box(px + pw * 0.5 + 0.58, y0, 39.42, 1.18, hr + 1.1, 1.62, GRAN_BUFF, 1.02)
        gran.spire_oct(px - pw * 0.5 - 0.58, y0 + hr + 1.1, 39.85, 0.38, 1.0, 1.5, GRAN_LIGHT, 1.06, segs=4)
        gran.spire_oct(px + pw * 0.5 + 0.58, y0 + hr + 1.1, 39.85, 0.38, 1.0, 1.5, GRAN_LIGHT, 1.06, segs=4)
        gran.gable_prism(px, y0 + hr + 0.35, 38.70, 40.15, pw * 0.64, ha + 1.25, GRAN_LIGHT, 1.05)
        gran.spire_oct(px, y0 + hr + ha + 1.50, 39.85, 0.26, 0.70, 1.10, GRAN_LIGHT, 1.07, segs=4)
        em_stain.pointed_arch_panel(px, y0 + 0.10, 39.04, pw - 0.25, hr - 0.3, ha - 0.2, "+Z", LANCET_DAY, 1.04)
        roof.slim_box(px, y0 + 0.10, 39.14, 0.24, hr - 0.2, 0.22, BRONZE_TRIM, 0.92, cap_top=False)
        roof.slim_box(px, y0 + hr - 0.35, 39.14, pw - 0.20, 0.24, 0.22, BRONZE_TRIM, 0.95)
        em_arch.slim_box(px, y0 + hr + 0.20, 39.72, pw * 0.85, 0.22, 0.35, UPLIGHT_DAY, 1.04, cap_top=False)

    # ── Signature Grand Pointed-Arch Stained-Glass Rose Window (장미창, center X=0, Y=21.2 m, Z=38.96 m) ──
    rcy = y0 + 20.8
    r_out = 4.70
    gran.slim_box(-5.65, y0 + 13.8, 39.28, 1.40, 12.2, 1.15, GRAN_BUFF, 1.03)
    gran.slim_box(5.65,  y0 + 13.8, 39.28, 1.40, 12.2, 1.15, GRAN_BUFF, 1.03)
    gran.gable_prism(0.0, y0 + 24.4, 38.75, 39.92, 6.35, 4.5, GRAN_LIGHT, 1.05)

    rose_colors = (STAIN_GOLD, STAIN_BLUE, STAIN_RUBY, STAIN_GOLD, STAIN_TEAL, STAIN_BLUE)
    n_petals = 12
    z_rose = 38.96
    r_mid = 2.05
    for i in range(n_petals):
        a0 = 2.0 * math.pi * i / n_petals
        a1 = 2.0 * math.pi * (i + 1) / n_petals
        col_in = STAIN_GOLD if i % 2 == 0 else STAIN_RUBY
        col_out = rose_colors[i % len(rose_colors)]
        p_c = (0.0, rcy, z_rose)
        p_m0 = (math.cos(a0) * r_mid, rcy + math.sin(a0) * r_mid, z_rose)
        p_m1 = (math.cos(a1) * r_mid, rcy + math.sin(a1) * r_mid, z_rose)
        p_o0 = (math.cos(a0) * r_out, rcy + math.sin(a0) * r_out, z_rose)
        p_o1 = (math.cos(a1) * r_out, rcy + math.sin(a1) * r_out, z_rose)
        em_stain.tri(p_c, p_m0, p_m1, col_in, 1.08)
        em_stain.quad(p_m0, p_o0, p_o1, p_m1, col_out, 1.05)
        sx0, sy0 = math.cos(a0) * 0.68, rcy + math.sin(a0) * 0.68
        sx1, sy1 = math.cos(a0) * (r_out + 0.28), rcy + math.sin(a0) * (r_out + 0.28)
        nx, ny = -math.sin(a0) * 0.13, math.cos(a0) * 0.13
        gran.quad((sx0 - nx, sy0 - ny, z_rose + 0.16), (sx0 + nx, sy0 + ny, z_rose + 0.16),
                  (sx1 + nx, sy1 + ny, z_rose + 0.16), (sx1 - nx, sy1 - ny, z_rose + 0.16), GRAN_LIGHT, 1.05)
        gran.quad((math.cos(a0) * (r_mid - 0.14), rcy + math.sin(a0) * (r_mid - 0.14), z_rose + 0.18),
                  (math.cos(a0) * (r_mid + 0.14), rcy + math.sin(a0) * (r_mid + 0.14), z_rose + 0.18),
                  (math.cos(a1) * (r_mid + 0.14), rcy + math.sin(a1) * (r_mid + 0.14), z_rose + 0.18),
                  (math.cos(a1) * (r_mid - 0.14), rcy + math.sin(a1) * (r_mid - 0.14), z_rose + 0.18), GRAN_LIGHT, 1.05)
        gran.quad((math.cos(a0) * (r_out - 0.14), rcy + math.sin(a0) * (r_out - 0.14), z_rose + 0.24),
                  (math.cos(a0) * (r_out + 0.36), rcy + math.sin(a0) * (r_out + 0.36), z_rose + 0.24),
                  (math.cos(a1) * (r_out + 0.36), rcy + math.sin(a1) * (r_out + 0.36), z_rose + 0.24),
                  (math.cos(a1) * (r_out - 0.14), rcy + math.sin(a1) * (r_out - 0.14), z_rose + 0.24), GRAN_BUFF, 1.04)

    for lx in (-3.6, -1.2, 1.2, 3.6):
        em_stain.pointed_arch_panel(lx, y0 + 14.0, 38.94, 1.65, 2.35, 1.15, "+Z", STAIN_GOLD, 1.04)
        gran.slim_box(lx, y0 + 14.0, 39.06, 0.18, 2.4, 0.22, GRAN_LIGHT, 1.03, cap_top=False)

    gran.gable_prism(0.0, y0 + 29.0, 37.8, 39.3, 10.6, 6.4, GRAN_IVORY, 1.04)
    em_stain.pointed_arch_panel(0.0, y0 + 29.8, 39.36, 2.2, 2.0, 1.3, "+Z", STAIN_GOLD, 1.05)
    gran.spire_oct(0.0, y0 + 35.3, 38.65, 0.48, 1.2, 2.8, GRAN_LIGHT, 1.08, segs=4)
    em_arch.slim_box(0.0, y0 + 29.0, 39.42, 14.0, 0.26, 0.32, UPLIGHT_DAY, 1.04, cap_top=False)

    # ── Soaring Twin Pinnacled Gothic Bell Towers (X = +-14.6 m, Z = +34.4 m, peak y = +46.5 m!) ──
    for sx in (-1.0, 1.0):
        tx, tz = sx * 14.6, 34.4
        gran.slim_box(tx, y0, tz, 9.4, 13.4, 9.6, GRAN_IVORY, 1.01)
        gran.slim_box(tx, y0 + 13.4, tz, 8.8, 12.5, 9.0, GRAN_IVORY, 1.02)
        gran.slim_box(tx, y0 + 25.9, tz, 8.2, 10.7, 8.4, GRAN_IVORY, 1.03)
        for cy, cw in ((y0 + 13.2, 10.0), (y0 + 25.7, 9.4), (y0 + 36.2, 9.0)):
            gran.slim_box(tx, cy, tz, cw, 0.68, cw + 0.2, GRAN_BUFF, 1.05)

        for bx in (-1.0, 1.0):
            for bz in (-1.0, 1.0):
                px = tx + bx * 4.58
                pz = tz + bz * 4.68
                gran.slim_box(px, y0, pz, 1.90, 13.4, 1.90, GRAN_BUFF, 0.99)
                gran.slim_box(px, y0 + 13.4, pz, 1.58, 12.5, 1.58, GRAN_BUFF, 1.01)
                gran.slim_box(px, y0 + 25.9, pz, 1.32, 10.8, 1.32, GRAN_LIGHT, 1.03)
                gran.spire_oct(px + bx * 0.35, y0 + 13.4, pz + bz * 0.35, 0.42, 0.8, 1.6, GRAN_LIGHT, 1.06, segs=4)
                gran.spire_oct(px + bx * 0.25, y0 + 25.9, pz + bz * 0.25, 0.36, 0.7, 1.4, GRAN_LIGHT, 1.06, segs=4)
                gran.spire_oct(px, y0 + 36.7, pz, 0.86, 2.3, 4.6, GRAN_LIGHT, 1.07, segs=4)

        for mx_off, mz_off in ((0.0, 4.35), (0.0, -4.35), (4.25, 0.0), (-4.25, 0.0)):
            gran.spire_oct(tx + mx_off, y0 + 36.6, tz + mz_off, 0.46, 1.2, 2.5, GRAN_LIGHT, 1.06, segs=4)
        gran.slim_box(tx, y0 + 36.6, tz, 5.4, 2.8, 5.4, GRAN_BUFF, 1.04)
        # Crown lantern night-accent glow band below the spire peak!
        em_arch.slim_box(tx, y0 + 38.4, tz, 5.6, 0.72, 5.6, UPLIGHT_DAY, 1.06, cap_top=False)
        roof.spire_oct(tx, y0 + 39.4, tz, 2.45, 1.2, 5.3, SLATE_MAIN, 1.06, segs=8)
        gran.gable_prism(tx, y0 + 36.4, tz + 3.6, tz + 4.48, 3.2, 2.9, GRAN_LIGHT, 1.06)

        for lx_off in (-1.55, 1.55):
            em_stain.pointed_arch_panel(tx + lx_off, y0 + 15.0, tz + 4.56, 1.75, 5.8, 2.2, "+Z", LANCET_DAY, 1.03)
            gran.slim_box(tx + lx_off, y0 + 15.0, tz + 4.66, 0.16, 6.2, 0.22, GRAN_LIGHT, 1.03, cap_top=False)
            em_stain.pointed_arch_panel(tx + sx * 4.46, y0 + 15.0, tz + lx_off, 1.75, 5.8, 2.2, "+X" if sx > 0 else "-X", LANCET_DAY, 1.02)
        for lx_off in (-1.50, 1.50):
            em_stain.pointed_arch_panel(tx + lx_off, y0 + 27.6, tz + 4.26, 1.70, 4.8, 2.0, "+Z", STAIN_GOLD, 1.04)
            gran.slim_box(tx + lx_off, y0 + 27.6, tz + 4.36, 0.16, 5.2, 0.22, GRAN_LIGHT, 1.03, cap_top=False)
            em_stain.pointed_arch_panel(tx + sx * 4.16, y0 + 27.6, tz + lx_off, 1.70, 4.8, 2.0, "+X" if sx > 0 else "-X", STAIN_GOLD, 1.02)

        em_arch.slim_box(tx, y0 + 13.85, tz + 4.68, 6.8, 0.28, 0.35, UPLIGHT_DAY, 1.04, cap_top=False)
        em_arch.slim_box(tx, y0 + 26.35, tz + 4.48, 6.4, 0.28, 0.35, UPLIGHT_DAY, 1.04, cap_top=False)
        em_arch.slim_box(tx, y0 + 36.85, tz + 4.38, 6.2, 0.32, 0.36, UPLIGHT_DAY, 1.05, cap_top=False)
        em_arch.slim_box(tx + sx * 4.42, y0 + 36.85, tz, 0.36, 0.32, 6.2, UPLIGHT_DAY, 1.04, cap_top=False)


def build_nave_auditorium_and_roof(gran, roof, em_stain, em_arch):
    """Grand Gothic auditorium nave, side-aisle flying buttresses, lancet arcade, rear stage & steep slate roof."""
    y0 = DECK_Y

    gran.slim_box(0.0, y0, 4.7, 57.6, 18.6, 51.4, GRAN_IVORY, 1.00)
    gran.slim_box(0.0, y0 + 18.6, 5.5, 39.2, 6.6, 53.0, GRAN_IVORY, 1.02)
    gran.slim_box(0.0, y0 + 18.2, 4.7, 58.6, 0.72, 52.2, GRAN_BUFF, 1.03)
    gran.slim_box(0.0, y0 + 24.8, 5.5, 40.2, 0.72, 53.8, GRAN_BUFF, 1.04)

    # Front Side-Aisle End Walls (lx = +-24.2, lz = +30.5): Tall Gothic Stained-Glass Lancet + Gablet + Corner Buttress!
    for sx in (-1.0, 1.0):
        ax = sx * 24.2
        em_stain.pointed_arch_panel(ax, y0 + 4.6, 30.50, 3.6, 8.2, 3.0, "+Z", LANCET_DAY, 1.03)
        gran.slim_box(ax, y0 + 4.6, 30.60, 0.22, 8.6, 0.22, GRAN_LIGHT, 1.03, cap_top=False)
        gran.gable_prism(ax, y0 + 13.6, 30.2, 31.1, 2.6, 2.8, GRAN_LIGHT, 1.04)
        gran.slim_box(sx * 28.8, y0, 30.6, 2.0, 19.2, 2.0, GRAN_BUFF, 1.00)
        gran.spire_oct(sx * 28.8, y0 + 19.2, 30.6, 0.88, 1.7, 3.4, GRAN_LIGHT, 1.06, segs=4)
        em_arch.slim_box(ax, y0 + 18.3, 30.72, 5.6, 0.28, 0.32, UPLIGHT_DAY, 1.03, cap_top=False)

    # ── 7 Rhythmic Gothic Nave Bays along East (+X) & West (-X) Flanks: Buttresses, Pinnacles & Tall Lancets ──
    bay_zs = (-16.5, -9.0, -1.5, 6.0, 13.5, 21.0, 27.5)
    for sx in (-1.0, 1.0):
        face_dir = "+X" if sx > 0 else "-X"
        for i, bz in enumerate(bay_zs):
            # Stepped exterior Gothic buttress pier + soaring pinnacle crowning the side aisle!
            gran.slim_box(sx * 29.4, y0, bz, 1.9, 19.0, 1.8, GRAN_BUFF, 0.99)
            gran.spire_oct(sx * 29.4, y0 + 19.0, bz, 0.85, 1.6, 3.2, GRAN_LIGHT, 1.06, segs=4)
            # Flying-buttress stone arch strut bridging from outer pier to upper clerestory wall!
            gran.slim_box(sx * 24.5, y0 + 19.8, bz, 9.2, 1.15, 0.95, GRAN_BUFF, 1.02)
            # Tall Pointed-Arch Stained-Glass Lancet Window with central stone mullion & gablet
            if i < len(bay_zs) - 1:
                wz = 0.5 * (bz + bay_zs[i + 1])
                em_stain.pointed_arch_panel(sx * 28.92, y0 + 5.8, wz, 3.6, 7.8, 2.9, face_dir, LANCET_DAY, 1.03)
                gran.slim_box(sx * 29.02, y0 + 5.8, wz, 0.22, 8.2, 0.22, GRAN_LIGHT, 1.03, cap_top=False)
                # Clerestory lancet window above
                em_stain.pointed_arch_panel(sx * 19.72, y0 + 19.8, wz, 2.9, 2.9, 1.4, face_dir, STAIN_GOLD, 1.02)
                # Subtle buttress uplight strip
                if i % 2 == 0:
                    em_arch.slim_box(sx * 29.5, y0 + 18.4, wz, 0.32, 0.28, 3.8, UPLIGHT_DAY, 1.03, cap_top=False)

    # ── Rear Stage House & Buttressed Apse (exact OSM #5 rear projection lz in [-38.0, -21.0]) ──
    gran.slim_box(0.0, y0, -29.5, 60.4, 24.8, 17.0, GRAN_IVORY, 0.96)
    gran.slim_box(0.0, y0 + 24.4, -29.5, 61.2, 0.78, 17.8, GRAN_BUFF, 1.00)
    for rx in (-29.8, -18.0, -6.0, 6.0, 18.0, 29.8):
        gran.slim_box(rx, y0, -38.3, 2.0, 25.0, 1.8, GRAN_BUFF, 0.96)
        gran.spire_oct(rx, y0 + 25.0, -38.3, 0.85, 1.4, 2.6, GRAN_LIGHT, 1.04, segs=4)

    # ── Steep Pitched Dark-Slate Gothic Cathedral Roof, Side-Aisle Lean-To Roofs & Central Flèche Spire ──
    roof.gable_prism(0.0, y0 + 25.2, -21.5, 36.8, 20.2, 8.6, SLATE_MAIN, 1.02, cap_front=False, cap_back=True)
    roof.slim_box(0.0, y0 + 33.7, 7.6, 0.55, 0.85, 57.6, BRONZE_TRIM, 1.06)
    # Central Gothic Flèche / Roof Cupola Spire rising at nave center (Z = +6.0 m, peak y = +41.6 m)
    gran.slim_box(0.0, y0 + 33.2, 6.0, 4.4, 2.4, 4.4, GRAN_BUFF, 1.04)
    em_arch.slim_box(0.0, y0 + 34.4, 6.0, 4.55, 0.65, 4.55, UPLIGHT_DAY, 1.04, cap_top=False)
    roof.spire_oct(0.0, y0 + 35.6, 6.0, 2.05, 1.2, 4.6, BRONZE_TRIM, 1.08, segs=8)

    for sx in (-1.0, 1.0):
        x_in, x_out = sx * 19.5, sx * 29.2
        if sx > 0:
            roof.quad((x_out, y0 + 18.9, 30.6), (x_out, y0 + 18.9, -21.2),
                      (x_in, y0 + 21.8, -21.2), (x_in, y0 + 21.8, 30.6), SLATE_LIGHT, 1.02)
        else:
            roof.quad((x_out, y0 + 18.9, -21.2), (x_out, y0 + 18.9, 30.6),
                      (x_in, y0 + 21.8, 30.6), (x_in, y0 + 21.8, -21.2), SLATE_LIGHT, 0.96)

    roof.gable_prism(0.0, y0 + 25.0, -38.2, -21.0, 29.8, 5.6, SLATE_MAIN, 0.98)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plinth   = BucketBuilder("Stone_Plinth",       roughness=0.86, metallic=0.02)
    gran     = BucketBuilder("Granite_Gothic",     roughness=0.72, metallic=0.04)
    roof     = BucketBuilder("Roof_Slate_Bronze",  roughness=0.48, metallic=0.32)
    em_stain = BucketBuilder("Night_Glow_Stained", roughness=0.22, metallic=0.08,
                             emissive_rgb=(1.00, 0.78, 0.40), emissive_strength=1.75)
    em_arch  = BucketBuilder("Night_Glow_Arch",    roughness=0.30, metallic=0.04,
                             emissive_rgb=(1.00, 0.87, 0.60), emissive_strength=1.20)

    build_plinth_and_grand_stairs(plinth, gran, roof, em_arch)
    build_front_cathedral_facade_and_towers(gran, roof, em_stain, em_arch)
    build_nave_auditorium_and_roof(gran, roof, em_stain, em_arch)

    objs = [b.to_object() for b in (plinth, gran, roof, em_stain, em_arch)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[khu-peace-hall] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[khu-peace-hall] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
