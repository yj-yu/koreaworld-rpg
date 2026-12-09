"""
scripts/blender/gen_hero_seoul_mosque.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A38 Seoul Central Mosque (이태원 서울중앙성원, Yongsan-gu Hannam-dong / Itaewon ridge, 37.533522, 126.997488)
Zero-JS GLB Hero Asset (`public/models/heroes/seoul-central-mosque.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["seoul-central-mosque"]` in `public/data/landmarks-meta.json` (`far: true`) so the
soaring twin minarets and central Islamic dome crown the Itaewon skyline from afar (+0 DC).

Architecture (local Three.js frame rotated by ry = +1.9198 rad matching exact 12-vertex OSM footprint
c_3_7 #431 / way 353023147; local +Z faces ENE toward the Usadan-ro 10-gil approach courtyard; local -Z
faces WSW with the exact 4.3 m projecting Mihrab apse; clears all neighbor buildings by >= +1.72 m and
all roads by >= +1.68 m):
  - Deep -5.8 m Stepped Itaewon Hillside Stone Retaining Plinth & Ceremonial Entry Terrace (y = -5.80..+1.60 m):
      Anchors the entire mosque and approach terrace cleanly into the steep Itaewon ridge with zero floating
      edges, broad axial stone entry staircases ascending from Z = +24.2 m to the grand portico deck (y = +1.60 m),
      carved limestone balustrades, and warm stone entrance bollards.
  - Main Prayer Hall, Mihrab Apse & Monumental Triple Pointed-Arch Entrance Portico (Z = -16.0..+13.0 m):
      Sun-washed ivory-white limestone sanctuary with warm terracotta-sandstone horizontal trim bands,
      ground-floor arched cultural-center arcade (y = +1.6..+5.4 m), elevated 2F-3F prayer hall with pointed-arch
      clerestory windows & geometric stone fretwork spandrels, rear projecting Mihrab apse matching OSM #431's
      exact rear projection, crenellated roofline parapet merlons, and the signature monumental triple
      horseshoe/pointed-arch front iwan portico with stepped archivolts & blank decorative frieze (no text).
  - Central Ribbed White-and-Emerald Islamic Onion/Hemispherical Dome (peak y = +27.6 m):
      Raised 16-sided scalloped limestone drum pierced by 16 arched clerestory windows, crowned by a bold
      white ribbed hemispherical-onion dome with emerald-teal chevron band & spire cap, topped by a gleaming
      burnished golden crescent-and-orb finial (hilal).
  - Twin Slender Soaring White Minarets (미너렛, X = +-10.1 m, Z = +11.2 m, peak y = +38.8 m):
      Symmetric flanking square/octagonal stone pedestals rising into soaring faceted white shafts, each
      bearing TWO cantilevered octagonal muezzin balconies (sherefe) with emerald-trimmed parapets, topped by
      emerald-teal conical spires and burnished golden crescents crowning the Itaewon skyline.
  - Dignified Architectural Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm ivory-white architectural uplighting washing the twin soaring minarets and triple-arch iwan portico
      (`Night_Glow_Arch`), paired with warm golden sanctuary light glowing through the 16 dome drum windows,
      pointed-arch prayer hall windows, and ceremonial terrace bollards (`Night_Glow_Window`). Zero daytime leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Plinth      (roughness 0.84, metallic 0.02, non-emissive)
  2. Limestone_White   (roughness 0.70, metallic 0.03, non-emissive)
  3. Emerald_Gold_Trim (roughness 0.34, metallic 0.44, non-emissive)
  4. Night_Glow_Arch   (roughness 0.30, metallic 0.05, warm ivory minaret & portico uplighting, TOD-modulated)
  5. Night_Glow_Window (roughness 0.24, metallic 0.08, warm amber-gold dome & arch windows + bollards, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_seoul_mosque.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seoul-central-mosque.glb")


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


# Three.js local (lx, ly, lz) -> Blender (x, y, z) so export_yup=True yields exact (lx, ly, lz)
def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# ── Curated Seoul Central Mosque Palette ─────────────────────────────────────
STONE_SKIRT  = 0x76746f  # Deep -5.8 m Itaewon hillside retaining stone plinth
STONE_BASE   = 0xb8b2a6  # Cut stone terrace retaining wall & stair risers
STONE_PAVE   = 0xd0c9bc  # Ceremonial courtyard stone paving & stair treads
STONE_CAP    = 0xe2dcd0  # Balustrade capstones & plinth cornice

LIME_WHITE   = 0xf3f0e8  # Sun-washed ivory-white mosque walls & twin minarets
LIME_CREAM   = 0xe7dfc9  # Warm ivory-limestone arch pilasters & scalloped drum
TERRA_TRIM   = 0xc79060  # Warm terracotta-sandstone geometric fretwork & stringcourses
TERRA_DEEP   = 0xa46b42  # Deeper terracotta arch spandrel inlays
SHADOW_REC   = 0x4b4844  # Recessed deep portico & arch soffit backing

EMERALD_MAIN = 0x136f58  # Signature Islamic emerald-teal spires & dome crown band
EMERALD_LITE = 0x1e8e70  # Lighter emerald-teal accent chevrons & balcony trim
GOLD_CRESC   = 0xdca83c  # Burnished golden crescent-and-orb finials (hilal)
BRONZE_FRAME = 0x52483b  # Arch window mullions & bollard caps

WIN_DAY      = 0xd8c8a4  # Warm frosted amber-ivory window panes (clean daytime look)
UPLIGHT_DAY  = 0xefe9dc  # Pale ivory stone cove strips (invisible seam by day -> warm wash at night!)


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.93)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.90)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [(b01, b11, t11, t01), (b10, b00, t00, t10), (b00, b01, t01, t00), (b11, b10, t10, t11)]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        for vs in faces:
            try:
                self.bm.faces.new(vs)
            except ValueError:
                pass

    def loft_lathe(self, cx, cz, profile, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True, rot=0.0):
        """Lathe a list of (radius, y, hex_override_or_None) rings around vertical axis (cx, cz)."""
        rings = []
        for k, item in enumerate(profile):
            r, y = item[0], item[1]
            hc = item[2] if len(item) > 2 and item[2] is not None else hex_c
            t_sh = 0.94 + 0.10 * (k / max(1, len(profile) - 1))
            ring = []
            for i in range(segs):
                a = rot + (i / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                f_sh = 0.90 + 0.12 * abs(ca)
                c = hex_rgb(hc, shade * t_sh * f_sh)
                ring.append(self._v((cx + ca * r, y, cz + sa * r), (c[0], c[1], c[2], 1.0)))
            rings.append((ring, r, y, hc))
        for k in range(len(rings) - 1):
            r0, r1 = rings[k][0], rings[k + 1][0]
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    f = self.bm.faces.new((r0[j], r0[i], r1[i], r1[j]))
                    f.smooth = smooth
                except ValueError:
                    pass
        if cap_top and rings[-1][1] > 0.005:
            top_ring, _, ty, hc = rings[-1]
            c = hex_rgb(hc, shade * 1.06)
            ct = self._v((cx, ty, cz), (c[0], c[1], c[2], 1.0))
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, top_ring[j], top_ring[i]))
                except ValueError:
                    pass
        if cap_bot and rings[0][1] > 0.005:
            bot_ring, _, by, hc = rings[0]
            c = hex_rgb(hc, shade * 0.78)
            cb = self._v((cx, by, cz), (c[0], c[1], c[2], 1.0))
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, bot_ring[i], bot_ring[j]))
                except ValueError:
                    pass

    def pointed_arch_frame(self, cx, y0, z_face, w, h, depth, thickness, hex_c, shade=1.0, axis="z"):
        """Sculpted pointed Islamic ogee/horseshoe arch surround (spandrel + voussoirs)."""
        hw = w * 0.5
        spring_y = y0 + h * 0.58
        crown_y = y0 + h
        # 5-point pointed Islamic arch curve from left spring -> peak -> right spring
        pts_in = [
            (-hw, spring_y),
            (-hw * 0.82, spring_y + (crown_y - spring_y) * 0.52),
            (0.0, crown_y),
            (hw * 0.82, spring_y + (crown_y - spring_y) * 0.52),
            (hw, spring_y),
        ]
        # Outer rectangular frame bounding box around arch spandrel
        ow = hw + thickness
        oy_top = crown_y + thickness * 0.85
        pts_out = [
            (-ow, spring_y),
            (-ow, oy_top),
            (0.0, oy_top),
            (ow, oy_top),
            (ow, spring_y),
        ]

        def map_pt(u, y, d_off):
            if axis == "z":
                return (cx + u, y, z_face + d_off)
            return (z_face + d_off, y, cx + u)

        # Build front & back spandrel panels + inner arch soffit reveal
        for i in range(4):
            a0, a1 = pts_in[i], pts_in[i + 1]
            b0, b1 = pts_out[i], pts_out[i + 1]
            # Front spandrel face
            self.quad(map_pt(a0[0], a0[1], depth), map_pt(a1[0], a1[1], depth),
                      map_pt(b1[0], b1[1], depth), map_pt(b0[0], b0[1], depth), hex_c, shade * 1.02)
            # Inner arch intrados soffit
            self.quad(map_pt(a0[0], a0[1], 0.0), map_pt(a1[0], a1[1], 0.0),
                      map_pt(a1[0], a1[1], depth), map_pt(a0[0], a0[1], depth), hex_c, shade * 0.84)

    def crescent_finial(self, cx, y0, cz, scale=1.0):
        """Burnished golden spire shaft + stacked orbs + pure open Islamic crescent (hilal)."""
        # Spire rod & 2 stacked spheres terminating cleanly at the base of the crescent!
        self.loft_lathe(cx, cz, [
            (0.18 * scale, y0, GOLD_CRESC),
            (0.11 * scale, y0 + 0.45 * scale, GOLD_CRESC),
            (0.30 * scale, y0 + 0.72 * scale, GOLD_CRESC),
            (0.10 * scale, y0 + 0.98 * scale, GOLD_CRESC),
            (0.22 * scale, y0 + 1.22 * scale, GOLD_CRESC),
            (0.08 * scale, y0 + 1.44 * scale, GOLD_CRESC),
        ], 6, GOLD_CRESC, 1.10, cap_top=True, smooth=True)
        # Sculpted open golden crescent arc opening cleanly upward (pure hilal!)
        cy = y0 + 2.02 * scale
        r_out = 0.72 * scale
        r_in = 0.44 * scale
        t_z = 0.11 * scale
        n_seg = 6
        a0, a1 = -math.pi * 0.76, math.pi * 0.76
        for i in range(n_seg):
            t0 = a0 + (a1 - a0) * (i / n_seg)
            t1 = a0 + (a1 - a0) * ((i + 1) / n_seg)
            ang0, ang1 = t0 - math.pi * 0.5, t1 - math.pi * 0.5
            w0 = math.sin(math.pi * (i / n_seg))
            w1 = math.sin(math.pi * ((i + 1) / n_seg))
            ri0 = r_out - (r_out - r_in) * (0.18 + 0.82 * w0)
            ri1 = r_out - (r_out - r_in) * (0.18 + 0.82 * w1)
            po0 = (cx + math.cos(ang0) * r_out, cy + math.sin(ang0) * r_out)
            po1 = (cx + math.cos(ang1) * r_out, cy + math.sin(ang1) * r_out)
            pi0 = (cx + math.cos(ang0) * ri0,   cy + math.sin(ang0) * ri0)
            pi1 = (cx + math.cos(ang1) * ri1,   cy + math.sin(ang1) * ri1)
            self.quad((po0[0], po0[1], cz + t_z), (po1[0], po1[1], cz + t_z),
                      (pi1[0], pi1[1], cz + t_z), (pi0[0], pi0[1], cz + t_z), GOLD_CRESC, 1.14)
            self.quad((po1[0], po1[1], cz - t_z), (po0[0], po0[1], cz - t_z),
                      (pi0[0], pi0[1], cz - t_z), (pi1[0], pi1[1], cz - t_z), GOLD_CRESC, 1.06)
            self.quad((po0[0], po0[1], cz - t_z), (po1[0], po1[1], cz - t_z),
                      (po1[0], po1[1], cz + t_z), (po0[0], po0[1], cz + t_z), GOLD_CRESC, 1.10)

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


def build_hillside_plinth_and_terrace(stone, white, trim, em_win):
    """
    Deep -5.8 m stepped Itaewon hillside retaining stone plinth & ceremonial entry terrace
    matching OSM c_3_7 #431 (X[-12.1..+11.7], Z[-16.1..+13.0]) + front courtyard (Z[+13.0..+24.2]).
    """
    y_skirt = -5.80
    y_court = 0.45   # Ceremonial approach courtyard terrace (clears +0.05 m ridge cleanly)
    y_plinth = 1.65  # Main mosque podium deck

    # ── 1. MAIN MOSQUE DEEP -5.8m HILLSIDE RETAINING PLINTH (exact 2-part OSM #431 footprint!) ──
    # Front portico/hall podium: X[-12.0..+11.6], Z[-3.4..+13.0]
    stone.box(-0.2, y_skirt, 4.8, 23.6, y_plinth - 0.24 - y_skirt, 16.4, STONE_SKIRT, 0.94, cap_top=False)
    stone.box(-0.2, y_plinth - 0.24, 4.8, 23.8, 0.24, 16.6, STONE_PAVE, 1.03)
    # Rear prayer hall podium: X[-9.2..+9.6], Z[-14.4..-3.2]
    stone.box(0.2, y_skirt, -8.8, 18.8, y_plinth - 0.24 - y_skirt, 11.2, STONE_SKIRT, 0.93, cap_top=False)
    stone.box(0.2, y_plinth - 0.24, -8.8, 19.0, 0.24, 11.4, STONE_PAVE, 1.02)
    # Rear projecting Mihrab apse plinth: X[-1.6..+2.6], Z[-16.0..-14.2]
    stone.box(0.5, y_skirt, -15.1, 4.4, y_plinth - y_skirt, 1.9, STONE_BASE, 0.96)

    # ── 2. CEREMONIAL FRONT ENTRY TERRACE & WIDE STAIRCASE (Z = +13.0..+24.2 m) ──
    # Keeps R#48 (>= +1.68 m) and all adjacent buildings 100% clear!
    stone.box(0.3, y_skirt, 18.6, 21.6, y_court - 0.20 - y_skirt, 11.2, STONE_SKIRT, 0.94, cap_top=False)
    stone.box(0.3, y_court - 0.20, 18.6, 21.8, 0.20, 11.4, STONE_PAVE, 1.02)
    # Subtle geometric courtyard carpet inlay slab (terracotta & cream border)
    white.slim_box(0.0, y_court, 18.4, 12.0, 0.04, 7.6, LIME_CREAM, 1.02)
    trim.slim_box(0.0, y_court + 0.02, 18.4, 10.6, 0.04, 6.2, EMERALD_MAIN, 0.98)

    # Grand ceremonial steps ascending from courtyard (y=+0.45) to Mosque portico deck (y=+1.65)
    for s in range(5):
        sy = y_court + (s + 1) * ((y_plinth - y_court) / 5.0)
        sz = 13.0 + (4 - s) * 0.46
        stone.slim_box(0.0, y_court, sz, 13.4, sy - y_court, 0.50, STONE_CAP if s % 2 == 0 else STONE_PAVE, 1.03)
    # Approach steps at front courtyard edge (Z = +24.2..+25.4 m -> down into street grade)
    for s in range(3):
        sy = -0.35 + (s + 1) * 0.27
        sz = 24.3 + (2 - s) * 0.44
        stone.slim_box(0.0, -0.45, sz, 11.6, sy + 0.45, 0.48, STONE_PAVE, 1.00)

    # Ceremonial terrace limestone balustrades + warm architectural entrance bollards
    for sx in (-1, 1):
        bx = 0.3 + sx * 10.4
        stone.slim_box(bx, y_court, 18.6, 0.58, 0.92, 10.6, STONE_BASE, 0.99)
        stone.slim_box(bx, y_court + 0.92, 18.6, 0.72, 0.18, 10.8, STONE_CAP, 1.05)
        # Front courtyard flanking low walls leaving wide 11.6 m central entrance open
        stone.slim_box(sx * 8.2, y_court, 24.0, 4.4, 0.92, 0.58, STONE_BASE, 0.99)
        stone.slim_box(sx * 8.2, y_court + 0.92, 24.0, 4.6, 0.18, 0.72, STONE_CAP, 1.05)
        # Ceremonial stone bollards with warm night-glow lantern heads (2 pairs)
        for lx, lz in ((6.2, 23.8), (7.1, 15.2)):
            white.slim_box(sx * lx, y_court, lz, 0.64, 1.15, 0.64, LIME_CREAM, 1.02)
            em_win.slim_box(sx * lx, y_court + 1.15, lz, 0.44, 0.52, 0.44, WIN_DAY, 1.06, cap_top=False)
            trim.slim_box(sx * lx, y_court + 1.67, lz, 0.62, 0.20, 0.62, EMERALD_MAIN, 1.04)


def build_prayer_hall_and_portico(stone, white, trim, em_arch, em_win):
    """
    Seoul Central Mosque Prayer Hall (y = +1.65..+14.8 m), Rear Projecting Mihrab Apse,
    and Signature Monumental Triple Pointed-Arch Front Entrance Portico (iwan).
    """
    y0 = 1.65
    y_f1 = 5.45    # Ground floor (Islamic cultural center / offices arcade) top
    y_roof = 14.20 # Main prayer hall flat roof deck
    y_para = 15.25 # Crenellated Islamic parapet merlon top

    # ── 1. MAIN PRAYER HALL MASSING (faithful to 2-tier stepped OSM #431!) ──
    # Ground floor plinth story (slightly recessed cream/terracotta stone base)
    white.box(-0.2, y0, 3.6, 22.0, y_f1 - y0, 14.0, LIME_CREAM, 0.99, cap_top=False)
    white.box(0.2, y0, -8.4, 17.6, y_f1 - y0, 11.4, LIME_CREAM, 0.97, cap_top=False)
    # Warm terracotta horizontal stringcourse separating 1F from main prayer hall
    white.slim_box(-0.2, y_f1 - 0.25, 3.6, 22.8, 0.48, 14.8, TERRA_TRIM, 1.02)
    white.slim_box(0.2, y_f1 - 0.25, -8.4, 18.2, 0.48, 12.0, TERRA_TRIM, 1.00)

    # Upper 2F-3F Main Sanctuary Hall (ivory-white limestone)
    white.box(-0.2, y_f1 + 0.23, 3.6, 22.2, y_roof - (y_f1 + 0.23), 14.2, LIME_WHITE, 1.02)
    white.box(0.2, y_f1 + 0.23, -8.4, 17.8, y_roof - (y_f1 + 0.23), 11.6, LIME_WHITE, 1.00)

    # Projecting Rear Mihrab Apse (Qibla wall facing WSW, exact OSM #431 Z[-16.0..-14.1])
    white.box(0.5, y0, -15.0, 4.2, y_roof - y0 - 1.2, 2.0, LIME_WHITE, 1.00)
    trim.box(0.5, y_roof - 1.2, -15.0, 4.4, 0.55, 2.15, EMERALD_MAIN, 1.02)

    # Terracotta & emerald roofline cornice bands + crenellated merlons (성가퀴 장식)
    white.slim_box(-0.2, y_roof - 0.45, 3.6, 22.8, 0.45, 14.8, TERRA_TRIM, 1.04)
    trim.slim_box(-0.2, y_roof, 3.6, 22.6, 0.36, 14.6, EMERALD_MAIN, 1.02)
    white.slim_box(0.2, y_roof - 0.45, -8.4, 18.4, 0.45, 12.2, TERRA_TRIM, 1.02)
    trim.slim_box(0.2, y_roof, -8.4, 18.2, 0.36, 12.0, EMERALD_MAIN, 1.00)
    # Crenellated Islamic stepped parapet merlons along roof edges
    for mx in (-9.6, -6.4, -3.2, 0.0, 3.2, 6.4, 9.6):
        white.slim_box(mx, y_roof + 0.36, 10.65, 1.25, 0.72, 0.42, LIME_WHITE, 1.04)
    for mz in (-13.2, -9.6, -6.0, -2.4, 1.2, 4.8, 8.4):
        for sx in (-1, 1):
            wx = (-0.2 + sx * 10.95) if mz > -3.5 else (0.2 + sx * 8.75)
            white.slim_box(wx, y_roof + 0.36, mz, 0.42, 0.68, 1.20, LIME_WHITE, 1.02)

    # ── 2. MONUMENTAL TRIPLE POINTED-ARCH FRONT ENTRANCE PORTICO (IWAN, Z = +10.2..+12.8 m) ──
    # Projecting monumental front portico pishtaq framing the 3 horseshoe/pointed entrance arches!
    z_port_back = 10.4
    z_port_front = 12.75
    port_d = z_port_front - z_port_back
    # 4 monumental square-chamfered ivory-limestone piers creating 3 grand entrance bays
    # Center bay: wider & taller (X[-2.5..+2.5], W=5.0m); Side bays: X[-7.1..-3.7] & X[+3.7..+7.1] (W=3.4m)
    pier_xs = (-7.65, -3.10, 3.10, 7.65)
    for px in pier_xs:
        white.box(px, y0, (z_port_back + z_port_front) * 0.5, 1.25, y_roof - y0 + 1.35, port_d, LIME_WHITE, 1.03)
        white.slim_box(px, y0, (z_port_back + z_port_front) * 0.5, 1.48, 0.85, port_d + 0.22, STONE_BASE, 0.99)
        white.slim_box(px, y_f1, (z_port_back + z_port_front) * 0.5, 1.42, 0.34, port_d + 0.18, TERRA_TRIM, 1.03)

    # Sculpted triple pointed arches + terracotta geometric spandrels!
    # Central tall ceremonial arch (y0..13.5m)
    white.pointed_arch_frame(0.0, y0, z_port_back, 4.95, 11.4, port_d, 0.62, LIME_WHITE, 1.04, axis="z")
    white.pointed_arch_frame(0.0, y0 + 0.2, z_port_back + 0.22, 4.65, 11.0, port_d - 0.14, 0.34, TERRA_TRIM, 1.04, axis="z")
    # Flanking twin pointed arches (y0..11.2m)
    for sx in (-1, 1):
        ax = sx * 5.38
        white.pointed_arch_frame(ax, y0, z_port_back, 3.30, 9.2, port_d, 0.52, LIME_WHITE, 1.02, axis="z")
        white.pointed_arch_frame(ax, y0 + 0.2, z_port_back + 0.22, 3.05, 8.8, port_d - 0.14, 0.28, TERRA_DEEP, 1.02, axis="z")
        # Upper fretwork rectangular attic panels above side arches
        white.box(ax, 11.35, (z_port_back + z_port_front) * 0.5, 3.4, 3.85, port_d - 0.15, LIME_CREAM, 1.01)
        trim.slim_box(ax, 12.15, z_port_front - 0.04, 2.3, 2.1, 0.14, EMERALD_LITE, 1.02)

    # Raised central Pishtaq crowning entablature & blank decorative frieze (no text!)
    white.box(0.0, 13.7, (z_port_back + z_port_front) * 0.5, 16.6, 1.95, port_d + 0.12, LIME_WHITE, 1.05)
    trim.slim_box(0.0, 14.15, z_port_front + 0.04, 14.8, 0.92, 0.16, EMERALD_MAIN, 1.04)
    white.slim_box(0.0, 15.65, (z_port_back + z_port_front) * 0.5, 17.0, 0.42, port_d + 0.34, TERRA_TRIM, 1.06)
    # Crown decorative merlons along portico pishtaq
    for mx in (-7.2, -4.8, -2.4, 0.0, 2.4, 4.8, 7.2):
        white.slim_box(mx, 16.07, z_port_front - 0.2, 0.95, 0.68, 0.36, LIME_WHITE, 1.06)

    # Recessed grand emerald-teal carved mosque portal doors + glowing transoms inside portico!
    for dx, dw in ((0.0, 3.6), (-5.38, 2.3), (5.38, 2.3)):
        stone.slim_box(dx, y0, z_port_back + 0.15, dw + 0.6, 8.4, 0.24, SHADOW_REC, 0.92, cap_top=False)
        trim.slim_box(dx, y0, z_port_back + 0.28, dw, 3.6, 0.18, EMERALD_MAIN, 1.02, cap_top=False)
        # Glowing arched sanctuary upper window inside each portico bay (unobstructed!)
        em_win.slim_box(dx, y0 + 4.0, z_port_back + 0.28, dw * 0.84, 3.4, 0.16, WIN_DAY, 1.05, cap_top=False)
        # Vertical mullion bar
        trim.slim_box(dx, y0 + 4.0, z_port_back + 0.38, 0.14, 3.4, 0.10, BRONZE_FRAME, 1.00, cap_top=False)
    # Dignified warm architectural night uplighting washing portico soffit, arch capitals & pishtaq cornice
    em_arch.slim_box(0.0, 13.45, z_port_front - 0.85, 14.8, 0.24, 1.15, UPLIGHT_DAY, 1.02, cap_top=False)
    em_arch.slim_box(0.0, 15.42, z_port_front + 0.05, 15.8, 0.22, 0.14, UPLIGHT_DAY, 1.02, cap_top=False)
    for px in pier_xs:
        # Subtle warm sconce uplight bands at pier base & mid-capital instead of full-height neon stripes
        em_arch.slim_box(px, y0 + 0.88, z_port_front + 0.05, 0.86, 0.34, 0.14, UPLIGHT_DAY, 1.02)
        em_arch.slim_box(px, y_f1 + 0.34, z_port_front + 0.05, 0.86, 0.28, 0.14, UPLIGHT_DAY, 1.02)

    # ── 3. SIDE FACADE POINTED-ARCH PRAYER HALL WINDOWS (both +X and -X walls!) ──
    for sx in (-1, 1):
        # Front wide block side windows (3 arched bays)
        wx_f = -0.2 + sx * 11.16
        for wz in (0.4, 4.0, 7.6):
            em_win.slim_box(wx_f, y_f1 + 1.4, wz, 0.18, 4.6, 2.05, WIN_DAY, 1.04, cap_top=False)
            white.slim_box(wx_f + sx * 0.08, y_f1 + 1.25, wz - 1.12, 0.24, 4.9, 0.24, TERRA_TRIM, 1.02, cap_top=False)
            white.slim_box(wx_f + sx * 0.08, y_f1 + 1.25, wz + 1.12, 0.24, 4.9, 0.24, TERRA_TRIM, 1.02, cap_top=False)
            trim.slim_box(wx_f + sx * 0.08, y_f1 + 6.02, wz, 0.26, 0.36, 2.48, EMERALD_MAIN, 1.02)
            # Ground-floor recessed arched window
            em_win.slim_box(wx_f, y0 + 1.1, wz, 0.16, 1.9, 1.85, WIN_DAY, 0.98, cap_top=False)
        # Rear prayer hall side windows (2 arched bays)
        wx_r = 0.2 + sx * 8.96
        for wz in (-11.2, -6.6):
            em_win.slim_box(wx_r, y_f1 + 1.4, wz, 0.18, 4.6, 2.15, WIN_DAY, 1.03, cap_top=False)
            trim.slim_box(wx_r + sx * 0.08, y_f1 + 6.02, wz, 0.26, 0.36, 2.55, EMERALD_MAIN, 1.02)


def build_central_dome(white, trim, em_arch, em_win):
    """
    Iconic Seoul Central Mosque Scalloped Dome Drum (16 arched clerestory windows) +
    Large White-and-Emerald Islamic Hemispherical/Onion Dome + Golden Crescent Finial (peak y = +27.6 m).
    """
    dcx, dcz = 0.0, -0.8
    y_base = 14.20

    # Octagonal transitional base collar sitting atop the flat mosque roof
    white.loft_lathe(dcx, dcz, [
        (8.6, y_base, LIME_CREAM),
        (8.4, y_base + 1.05, LIME_CREAM),
        (8.1, y_base + 1.35, TERRA_TRIM),
    ], 8, LIME_CREAM, 1.02, cap_top=True, smooth=False, rot=math.pi / 8.0)

    # 16-sided scalloped limestone drum (y = 15.55..18.35 m)
    y_drum0 = y_base + 1.35
    y_drum1 = y_drum0 + 2.85
    white.loft_lathe(dcx, dcz, [
        (7.35, y_drum0, LIME_WHITE),
        (7.25, y_drum1 - 0.35, LIME_WHITE),
        (7.55, y_drum1, TERRA_TRIM),
    ], 16, LIME_WHITE, 1.03, cap_top=True, smooth=True)

    # Subtle warm architectural cove ring uplighting the dome cornice collar at night
    em_arch.loft_lathe(dcx, dcz, [
        (7.58, y_drum1 - 0.16, UPLIGHT_DAY),
        (7.58, y_drum1 + 0.04, UPLIGHT_DAY),
    ], 16, UPLIGHT_DAY, 1.00, cap_top=False, smooth=True)

    # 16 glowing arched clerestory windows encircling the dome drum (unobstructed!)
    for i in range(16):
        a = (i / 16.0) * math.tau
        wx = dcx + math.cos(a) * 7.36
        wz = dcz + math.sin(a) * 7.36
        em_win.slim_box(wx, y_drum0 + 0.45, wz, 0.92, 1.85, 0.92, WIN_DAY, 1.06, cap_top=False)
        # Decorative emerald scalloped crest fin above each window
        tx = dcx + math.cos(a) * 7.52
        tz = dcz + math.sin(a) * 7.52
        trim.slim_box(tx, y_drum1 - 0.22, tz, 0.62, 0.45, 0.62, EMERALD_MAIN, 1.04)

    # Grand White-and-Emerald Islamic Hemispherical / Gently Pointed Onion Dome (y = 18.40..25.35 m)
    # 16 segments x 8 vertical profile rings -> smooth sculpted dome silhouette!
    y_d0 = y_drum1
    dome_r = 7.15
    dome_h = 6.95
    profile = []
    # Lower emerald-teal decorative chevron band at dome springing
    profile.append((dome_r * 1.01, y_d0, EMERALD_MAIN))
    profile.append((dome_r * 1.03, y_d0 + 0.65, EMERALD_LITE))
    # Subtle onion-bulb swell -> graceful Islamic pointed dome curve
    steps = [
        (0.16, 1.025, LIME_WHITE),
        (0.32, 0.975, LIME_WHITE),
        (0.48, 0.875, LIME_WHITE),
        (0.64, 0.720, LIME_WHITE),
        (0.79, 0.505, LIME_WHITE),
        (0.91, 0.255, EMERALD_LITE),
        (0.98, 0.085, EMERALD_MAIN),
        (1.00, 0.025, EMERALD_MAIN),
    ]
    for ty, kr, hc in steps:
        profile.append((dome_r * kr, y_d0 + dome_h * ty, hc))
    white.loft_lathe(dcx, dcz, profile, 16, LIME_WHITE, 1.05, cap_top=True, smooth=True)

    # Subtle emerald-teal crown cap & gleaming burnished golden crescent finial (y = 25.35..27.7 m)
    trim.loft_lathe(dcx, dcz, [
        (1.55, y_d0 + dome_h * 0.90, EMERALD_MAIN),
        (0.65, y_d0 + dome_h * 0.98, EMERALD_MAIN),
        (0.24, y_d0 + dome_h * 1.03, GOLD_CRESC),
    ], 12, EMERALD_MAIN, 1.06, cap_top=True, smooth=True)
    trim.crescent_finial(dcx, y_d0 + dome_h * 1.01, dcz, scale=1.18)


def build_twin_minarets(stone, white, trim, em_arch, em_win):
    """
    Seoul Central Mosque's Unmistakable Twin Slender Soaring White Minarets (미너렛)
    at (X = +-10.15 m, Z = +11.25 m), rising to peak y = +38.8 m (+101 m ASL on Itaewon hill!)
    with dual octagonal balconies (sherefe), emerald-teal spires, golden crescents, and warm night uplighting.
    """
    rot8 = math.pi / 8.0
    for sx in (-1.0, 1.0):
        mx = sx * 10.15
        mz = 11.25

        # Square-to-octagonal stone & white limestone minaret base pedestal (y = 1.65..11.2 m)
        stone.box(mx, -5.80, mz, 3.6, 7.45, 3.6, STONE_SKIRT, 0.94, cap_top=False)
        white.box(mx, 1.65, mz, 3.35, 9.20, 3.35, LIME_WHITE, 1.02)
        white.slim_box(mx, 5.20, mz, 3.60, 0.42, 3.60, TERRA_TRIM, 1.03)
        white.slim_box(mx, 10.65, mz, 3.58, 0.48, 3.58, TERRA_TRIM, 1.04)

        # Octagonal transitional chamfer collar -> slender soaring white minaret shaft (y = 11.13..32.6 m)
        white.loft_lathe(mx, mz, [
            (2.15, 11.13, LIME_CREAM),
            (1.52, 12.60, LIME_WHITE),
            (1.42, 22.00, LIME_WHITE),
            (1.26, 29.20, LIME_WHITE),
            (1.12, 32.50, LIME_WHITE),
        ], 8, LIME_WHITE, 1.05, cap_top=True, smooth=False, rot=rot8)

        # Dual Cantilevered Octagonal Muezzin Balconies (Sherefe) at y = 21.4 m & y = 28.6 m!
        for by, br_corb, br_bal in ((21.4, 1.45, 2.25), (28.6, 1.28, 1.98)):
            # Stepped corbel (muqarnas-inspired) flare
            white.loft_lathe(mx, mz, [
                (br_corb, by - 0.95, LIME_CREAM),
                (br_bal * 0.88, by - 0.25, TERRA_TRIM),
                (br_bal, by + 0.05, LIME_WHITE),
                (br_bal, by + 1.05, LIME_WHITE),
            ], 8, LIME_WHITE, 1.05, cap_top=True, cap_bot=False, smooth=False, rot=rot8)
            # Emerald-teal parapet accent ring around each balcony!
            trim.loft_lathe(mx, mz, [
                (br_bal + 0.06, by + 0.22, EMERALD_MAIN),
                (br_bal + 0.06, by + 0.88, EMERALD_LITE),
            ], 8, EMERALD_MAIN, 1.04, cap_top=False, smooth=False, rot=rot8)
            # Dignified warm under-balcony & parapet rim uplight rings (iconic Ottoman/Islamic minaret night glow!)
            em_arch.loft_lathe(mx, mz, [
                (br_corb + 0.16, by - 0.62, UPLIGHT_DAY),
                (br_bal * 0.86, by - 0.20, UPLIGHT_DAY),
            ], 8, UPLIGHT_DAY, 1.02, cap_top=False, smooth=False, rot=rot8)
            em_arch.loft_lathe(mx, mz, [
                (br_bal + 0.09, by + 0.94, UPLIGHT_DAY),
                (br_bal + 0.09, by + 1.12, UPLIGHT_DAY),
            ], 8, UPLIGHT_DAY, 1.04, cap_top=False, smooth=False, rot=rot8)

        # Upper lantern gallery arched windows directly below the emerald spire (y = 30.0..32.0 m) + pedestal collar!
        for a_deg in (0, 90, 180, 270):
            a = math.radians(a_deg)
            em_win.slim_box(mx + math.cos(a) * 1.18, 30.1, mz + math.sin(a) * 1.18, 0.36, 1.65, 0.36, WIN_DAY, 1.06, cap_top=False)
            em_win.slim_box(mx + math.cos(a) * 1.44, 22.8, mz + math.sin(a) * 1.44, 0.34, 1.35, 0.34, WIN_DAY, 1.02, cap_top=False)
        em_arch.loft_lathe(mx, mz, [
            (1.90, 11.45, UPLIGHT_DAY),
            (1.66, 12.15, UPLIGHT_DAY),
        ], 8, UPLIGHT_DAY, 1.00, cap_top=False, smooth=False, rot=rot8)

        # Iconic Tall Emerald-Teal Conical Minaret Spire (y = 32.50..36.95 m) + Burnished Golden Crescent!
        trim.loft_lathe(mx, mz, [
            (1.22, 32.45, EMERALD_MAIN),
            (1.16, 33.10, EMERALD_LITE),
            (0.76, 35.10, EMERALD_MAIN),
            (0.18, 36.95, EMERALD_MAIN),
        ], 8, EMERALD_MAIN, 1.08, cap_top=True, smooth=True, rot=rot8)
        trim.crescent_finial(mx, 36.85, mz, scale=0.82)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone   = BucketBuilder("Stone_Plinth",      roughness=0.84, metallic=0.02)
    white   = BucketBuilder("Limestone_White",   roughness=0.70, metallic=0.03)
    trim    = BucketBuilder("Emerald_Gold_Trim", roughness=0.34, metallic=0.44)
    em_arch = BucketBuilder("Night_Glow_Arch",   roughness=0.30, metallic=0.05,
                            emissive_rgb=(1.00, 0.86, 0.58), emissive_strength=1.15)
    em_win  = BucketBuilder("Night_Glow_Window", roughness=0.24, metallic=0.08,
                            emissive_rgb=(1.00, 0.76, 0.38), emissive_strength=1.65)

    build_hillside_plinth_and_terrace(stone, white, trim, em_win)
    build_prayer_hall_and_portico(stone, white, trim, em_arch, em_win)
    build_central_dome(white, trim, em_arch, em_win)
    build_twin_minarets(stone, white, trim, em_arch, em_win)

    objs = [b.to_object() for b in (stone, white, trim, em_arch, em_win)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoul-central-mosque] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[seoul-central-mosque] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
