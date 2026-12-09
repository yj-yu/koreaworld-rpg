"""
scripts/blender/gen_hero_jogyesa.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A37 Jogyesa Temple Daeungjeon & Lotus Lantern Courtyard (조계사 대웅전 · 연등 마당 · 팔각십층석탑,
Jongno-gu Gyeonji-dong, 37.573885, 126.981813)
Zero-JS GLB Hero Asset (`public/models/heroes/jogyesa.glb`) loaded via A25 GLTFLoader pipeline (`+0 B JS`).

Architecture (local Three.js frame rotated by ry = +0.050 rad matching OSM footprint c_0_-2 #279;
local +Z faces SSE toward the iconic Lotus Lantern Courtyard and Jongno/Insadong, clearing footpath R#39
by >= +1.33 m on both West and South edges and keeping all neighboring buildings untouched):
  - Daeungjeon Main Buddha Hall (대웅전, center lx = +2.4, lz = -2.3, plinth 32.4 x 21.8 m, -3.5 m skirt):
      Grand 7-bay x 4-bay elevated cut-granite plinth (y = -3.50..+1.95 m) clearing the +1.09 m NE grade,
      broad central and twin flanking stepped granite staircases with scrolled cheek-walls (소맷돌),
      8x5 vivid crimson cylindrical wooden columns (주홍 기둥) on carved granite bases (주초석),
      iconic richly colored kkotsal floral lattice doors (꽃살문) across all 7 front bays with warm hanji panes,
      lime-plaster & dark-timber side/rear walls, authentic 3-tier multi-color dancheong bracketry frieze
      (창방/평방/다포 공포), exposed rafter tails (서까래), blank gold-framed ink temple plaque (현판, no text),
      and a monumental sweeping matte dark-charcoal paljak-jibung (팔작지붕) ceramic tile roof (peak y = +16.6 m)
      with upturned corner eaves, molded sukiwa ribs, decorative gable panels, white lime mortar ridge,
      sculpted dragon-head chwidu finials (취두), and hip figurines (잡상).
  - Octagonal 10-Story Stone Sarira Stupa (부처님 진신사리 팔각십층석탑, lx = +2.4, lz = +17.6, h = 10.6 m):
      Elevated octagonal two-tier granite pedestal with carved lotus balustrade railing, 10 gracefully tapering
      octagonal granite tiers with projecting upturned eaves (옥개석), crowned by a burnished gilded-bronze
      sangnyun spire finial (상륜부), flanked by twin traditional granite temple lanterns (석등).
  - Festive Overhead Lotus Lantern Canopy (연등 마당, X[-12.2..+17.0], Z[+10.4..+23.8], y = +4.5..+5.7 m):
      Walkable granite flagstone courtyard (박석, -3.5 m skirt) spanned by slender dark-bronze rigging posts
      and catenary cables carrying ~82 colorful traditional Korean lotus lanterns (연등) with wish tassels in
      coral-pink, saffron-gold, vermilion, jade-mint, lotus-magenta, tangerine, and ivory — jewel-like by day
      (0 daytime glow leak!) and softly glowing warm amber-coral at night via A25 TOD modulation.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Granite      (roughness 0.86, metallic 0.02, non-emissive)
  2. Timber_Dancheong   (roughness 0.66, metallic 0.05, non-emissive)
  3. Roof_Giwa          (roughness 0.78, metallic 0.06, non-emissive)
  4. Night_Glow_Lantern (roughness 0.40, metallic 0.02, festive warm amber-coral night lantern glow, TOD-modulated)
  5. Night_Glow_Hall    (roughness 0.32, metallic 0.04, warm hanji door / eave uplight / stone lantern glow, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_jogyesa.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "jogyesa.glb")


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


# ── Curated Korean Buddhist Temple Palette (Jogyesa Daeungjeon) ──────────────
STONE_BASE   = 0xc9c3b8  # Cut granite ashlar plinth (화강석 기단)
STONE_LIGHT  = 0xded9cf  # Coping stones, stair treads, stupa body
STONE_DARK   = 0x8e8a82  # Buried -3.5 m foundation skirt & shadow risers
STONE_PAVE   = 0xc4beb4  # Courtyard granite flagstones (박석)
STONE_PATH   = 0xd6d0c5  # Central ceremonial stone walkway
STONE_STUPA  = 0xd5d0c6  # Pale honed granite for 10-story octagonal stupa

RED_COL      = 0xa42a20  # Vivid temple vermilion column (주홍)
RED_DARK     = 0x7b1e17  # Shadowed crimson lintel & tie-beam
DAN_GREEN    = 0x266e56  # Dancheong celadon green (뇌록/하엽)
DAN_TEAL     = 0x1c574d  # Deep turquoise bracket shadow (청록)
DAN_BLUE     = 0x234f7a  # Dancheong cobalt accent (군청)
DAN_GOLD     = 0xd4a038  # Gold ochre bracket accent & plaque frame
KKOTSAL_RED  = 0xb8382c  # Floral lattice door crimson muntins (꽃살문)
KKOTSAL_JADE = 0x357c62  # Floral lattice jade petals
KKOTSAL_WOOD = 0x7a4e2d  # Aged pine door lower wainscoting
WOOD_DARK    = 0x3a261a  # Exposed rafter tails & dark timber framing
WALL_PLASTER = 0xe3dccb  # Warm traditional lime plaster wall (회벽)
PLAQUE_INK   = 0x191817  # Blank dark ink temple plaque field (no text)
BRONZE_DARK  = 0x393834  # Rigging posts & suspension cables
GOLD_FINIAL  = 0xcda042  # Gilded-bronze stupa sangnyun finial (상륜부)

GIWA_MAIN    = 0x343941  # Matte dark-charcoal ceramic giwa roof tile
GIWA_RIB     = 0x292d34  # Molded sukiwa tile rib
GIWA_SOFFIT  = 0x2e2119  # Shadowed eave soffit underside
RIDGE_MAIN   = 0x484e58  # Main ridge (용마루) & hip ridges
RIDGE_LIME   = 0xd8d3c8  # White lime mortar band (양성바름)
GABLE_WALL   = 0x9b9284  # Triangular gable panel (합각벽)
FINIAL_DARK  = 0x525864  # Dragon-head chwidu finials & japsang figurines

HANJI_DAY    = 0xeadfc6  # Warm translucent hanji paper panes (daytime neutral)
EAVE_DAY     = 0xd8c8a8  # Subtle stone/timber cove uplight trim
LANTERN_PAL  = (
    0xeb5a6e,  # Lotus coral-pink
    0xf4b938,  # Saffron-gold
    0xe2493e,  # Festival vermilion-red
    0x45ad78,  # Jade-mint
    0xd65192,  # Lotus-rose magenta
    0xf08332,  # Warm tangerine
    0xf6e6c4,  # Cream-ivory lotus
)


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
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.95)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        """8-vertex shared box for compact architectural details."""
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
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

    def cylinder(self, cx, y0, cz, r0, r1, h, segs, hex_c, shade=1.0, cap_top=False, cap_bot=False, smooth=True, rot=0.0):
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        b_ring, t_ring = [], []
        for i in range(segs):
            a = rot + (i / segs) * math.tau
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
            bc = (c[0] * 0.78, c[1] * 0.78, c[2] * 0.78, 1.0)
            cb = self._v((cx, y0, cz), bc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, b_ring[i], b_ring[j]))
                except ValueError:
                    pass

    def ridge_strip(self, pts, half_w, height, hex_c, shade=1.0):
        cL = hex_rgb(hex_c, shade * 0.94); rL = (cL[0], cL[1], cL[2], 1.0)
        cT = hex_rgb(hex_c, shade * 1.06); rT = (cT[0], cT[1], cT[2], 1.0)
        cR = hex_rgb(hex_c, shade * 0.98); rR = (cR[0], cR[1], cR[2], 1.0)
        rings = []
        n = len(pts)
        for i, p in enumerate(pts):
            p_prev = pts[max(0, i - 1)]
            p_next = pts[min(n - 1, i + 1)]
            dx, dz = p_next[0] - p_prev[0], p_next[2] - p_prev[2]
            L = math.hypot(dx, dz) or 1.0
            nx, nz = -dz / L * half_w, dx / L * half_w
            vL = self._v((p[0] + nx, p[1], p[2] + nz), rL)
            vT = self._v((p[0], p[1] + height, p[2]), rT)
            vR = self._v((p[0] - nx, p[1], p[2] - nz), rR)
            rings.append((vL, vT, vR))
        for i in range(n - 1):
            l0, t0, r0 = rings[i]
            l1, t1, r1 = rings[i + 1]
            for vs in ((l0, l1, t1, t0), (t0, t1, r1, r0)):
                try:
                    self.bm.faces.new(vs)
                except ValueError:
                    pass

    def lotus_lantern(self, cx, cy, cz, r, h, hex_c):
        """Compact 6-sided sculpted Korean lotus lantern (12 tris) + hanging wish tassel (2 tris)."""
        c_top = hex_rgb(hex_c, 1.08); rt = (c_top[0], c_top[1], c_top[2], 1.0)
        c_mid = hex_rgb(hex_c, 0.98); rm = (c_mid[0], c_mid[1], c_mid[2], 1.0)
        c_bot = hex_rgb(hex_c, 0.84); rb = (c_bot[0], c_bot[1], c_bot[2], 1.0)
        vt = self._v((cx, cy + h * 0.52, cz), rt)
        vb = self._v((cx, cy - h * 0.48, cz), rb)
        ring = []
        for i in range(5):
            a = (i / 5.0) * math.tau
            ring.append(self._v((cx + math.cos(a) * r, cy + h * 0.04, cz + math.sin(a) * r), rm))
        for i in range(5):
            j = (i + 1) % 5
            try:
                f1 = self.bm.faces.new((vt, ring[j], ring[i]))
                f2 = self.bm.faces.new((vb, ring[i], ring[j]))
                f1.smooth = f2.smooth = True
            except ValueError:
                pass
        # Tiny vertical wish-tag ribbon (축원 꼬리표) below each lantern (double-faced slim diamond = 2 tris)
        tag_y0 = cy - h * 0.48
        tag_y1 = tag_y0 - 0.34
        self.tri((cx - 0.08, tag_y0, cz), (cx + 0.08, tag_y0, cz), (cx, tag_y1, cz), hex_c, 0.92)
        self.tri((cx + 0.08, tag_y0, cz), (cx - 0.08, tag_y0, cz), (cx, tag_y1, cz), hex_c, 0.92)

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


def build_paljak_roof(roof, timber, em_hall, cx, y0, cz, w, d, h):
    """Monumental curved Korean paljak-jibung (팔작지붕) for Jogyesa Daeungjeon."""
    hw, hd = w * 0.5, d * 0.5
    rw = w * 0.50
    rhw = rw * 0.5
    lift = 1.65
    nx, ny = 6, 4

    # 3-tier vibrant multi-color dancheong bracketry frieze (창방 / 평방 / 다포 공포)
    timber.slim_box(cx, y0 - 1.15, cz, w * 0.80, 0.34, d * 0.74, RED_DARK, 0.98, cap_top=False)
    timber.slim_box(cx, y0 - 0.81, cz, w * 0.84, 0.42, d * 0.78, DAN_GREEN, 1.02, cap_top=False)
    timber.slim_box(cx, y0 - 0.39, cz, w * 0.87, 0.22, d * 0.82, DAN_GOLD, 1.04, cap_top=False)
    timber.slim_box(cx, y0 - 0.17, cz, w * 0.89, 0.16, d * 0.84, DAN_TEAL, 1.00, cap_top=False)

    # Rich multi-bracket dapo (다포) blocks across front & rear 7-bay eaves
    n_br = 11
    for i in range(n_br):
        bx = cx - w * 0.40 + (w * 0.80) * (i / (n_br - 1))
        col_b = (DAN_GOLD, DAN_TEAL, RED_COL, DAN_BLUE)[i % 4]
        for sz in (-1, 1):
            timber.slim_box(bx, y0 - 0.82, cz + sz * d * 0.405, 0.54, 0.52, 0.44, col_b, 1.02, cap_top=False)
    # Side dapo brackets
    n_sb = 5
    for i in range(n_sb):
        bz = cz - d * 0.34 + (d * 0.68) * (i / (n_sb - 1))
        col_b = (DAN_GOLD, DAN_TEAL, RED_COL)[i % 3]
        for sx in (-1, 1):
            timber.slim_box(cx + sx * w * 0.425, y0 - 0.82, bz, 0.44, 0.52, 0.52, col_b, 1.00, cap_top=False)

    # Subtle warm eave uplight coves under front & side dancheong eaves (blends cleanly by day!)
    em_hall.slim_box(cx, y0 - 0.32, cz + d * 0.42, w * 0.78, 0.24, 0.18, EAVE_DAY, 1.02, cap_top=False)
    for sx in (-1, 1):
        em_hall.slim_box(cx + sx * w * 0.43, y0 - 0.32, cz, 0.18, 0.24, d * 0.66, EAVE_DAY, 1.00, cap_top=False)

    def slope_pt(side_z, s, t):
        eave_x = s * hw
        ridge_x = s * rhw
        lx = cx + eave_x + (ridge_x - eave_x) * t
        eave_z = side_z * hd * (0.955 + 0.045 * s * s)
        lz = cz + eave_z * (1.0 - t)
        corner_lift = lift * (abs(s) ** 2.15) * (1.0 - t)
        sag = (t ** 1.56) * h
        return (lx, y0 + sag + corner_lift, lz)

    # Front (+Z) & Rear (-Z) sweeping curved ceramic giwa slopes
    for side_z in (1, -1):
        base_sh = 1.02 if side_z > 0 else 0.90
        grid = []
        for ix in range(nx + 1):
            s = -1.0 + 2.0 * ix / nx
            col = []
            for iy in range(ny + 1):
                t = iy / ny
                c = hex_rgb(GIWA_MAIN, base_sh * (0.90 + 0.13 * t))
                col.append(roof._v(slope_pt(side_z, s, t), (c[0], c[1], c[2], 1.0)))
            grid.append(col)
        for ix in range(nx):
            for iy in range(ny):
                v00, v10, v11, v01 = grid[ix][iy], grid[ix + 1][iy], grid[ix + 1][iy + 1], grid[ix][iy + 1]
                try:
                    f = roof.bm.faces.new((v00, v10, v11, v01) if side_z > 0 else (v10, v00, v01, v11))
                    f.smooth = True
                except ValueError:
                    pass

    # Left (-X) & Right (+X) hipped side slopes
    for side_x in (-1, 1):
        for iy in range(ny):
            t0, t1 = iy / ny, (iy + 1) / ny
            f0, b0 = slope_pt(1, side_x, t0), slope_pt(-1, side_x, t0)
            f1, b1 = slope_pt(1, side_x, t1), slope_pt(-1, side_x, t1)
            sh = 0.87 + 0.12 * t1
            if side_x < 0:
                roof.quad(b0, f0, f1, b1, GIWA_MAIN, sh)
            else:
                roof.quad(f0, b0, b1, f1, GIWA_MAIN, sh)

    # Triangular gable panels (합각벽)
    t_gab = 0.44
    for side_x in (-1, 1):
        p_f = slope_pt(1, side_x, t_gab)
        p_b = slope_pt(-1, side_x, t_gab)
        p_top = (cx + side_x * rhw, y0 + h - 0.08, cz)
        if side_x < 0:
            roof.tri(p_b, p_f, p_top, GABLE_WALL, 0.94)
        else:
            roof.tri(p_f, p_b, p_top, GABLE_WALL, 0.97)

    # Shadowed eave soffit underside
    sw, sd = hw * 0.93, hd * 0.93
    sy = y0 - 0.05
    roof.quad((cx + sw, sy, cz + sd), (cx - sw, sy, cz + sd),
              (cx - sw, sy, cz - sd), (cx + sw, sy, cz - sd), GIWA_SOFFIT, 0.94)

    # Exposed wooden rafter tails (서까래) along front eaves
    n_raf = 11
    for i in range(n_raf):
        s = -0.86 + 1.72 * (i / (n_raf - 1))
        pe = slope_pt(1, s, 0.03)
        timber.slim_box(pe[0], pe[1] - 0.15, pe[2] - 0.25, 0.20, 0.16, 0.55, WOOD_DARK, 0.96, cap_top=False)

    # Molded sukiwa (수키와) ceramic tile ribs
    n_ribs = 9
    for i in range(n_ribs):
        s = -0.86 + 1.72 * (i / (n_ribs - 1))
        for side_z in (1, -1):
            pts = [(p[0], p[1] + 0.03, p[2]) for p in (slope_pt(side_z, s, k / ny) for k in range(ny + 1))]
            roof.ridge_strip(pts, 0.11, 0.13, GIWA_RIB, 0.98)

    # Bold main ridge (용마루) + white lime mortar band (양성바름) + dragon-head chwidu finials (취두)
    roof.slim_box(cx, y0 + h - 0.16, cz, rw + 1.2, 0.62, 0.78, RIDGE_MAIN, 1.00)
    roof.slim_box(cx, y0 + h + 0.10, cz, rw + 1.26, 0.18, 0.84, RIDGE_LIME, 1.02)
    roof.slim_box(cx, y0 + h + 0.44, cz, rw + 1.1, 0.22, 0.62, GIWA_RIB, 1.00)
    for sx in (-1, 1):
        fx = cx + sx * (rhw + 0.42)
        roof.slim_box(fx, y0 + h + 0.22, cz, 0.86, 1.05, 0.74, FINIAL_DARK, 1.05)

    # 4 sweeping hip ridges (추녀마루) + japsang roof figurines (잡상)
    for side_z in (-1, 1):
        for side_x in (-1, 1):
            pts = [(p[0], p[1] + 0.05, p[2]) for p in (slope_pt(side_z, side_x, k / ny) for k in range(ny + 1))]
            roof.ridge_strip(pts, 0.24, 0.28, RIDGE_MAIN, 1.02)
            pf = slope_pt(side_z, side_x, 0.12)
            roof.slim_box(pf[0], pf[1] + 0.24, pf[2], 0.24, 0.34, 0.24, FINIAL_DARK, 1.05)


def build_daeungjeon(stone, timber, roof, em_hall):
    """Grand 7-bay Jogyesa Daeungjeon Main Buddha Hall (조계사 대웅전) at (cx=+2.4, cz=-2.3)."""
    cx, cz = 2.4, -2.3
    y_skirt = -3.50   # Deep -3.5 m foundation skirt -> 0 floating on any grade
    y_plinth = 1.95   # Elevated granite plinth clearing +1.09 m NE corner grade
    y_eave = 8.45     # Eave bracket base (total roof peak ~16.6 m)

    # ── 1. ELEVATED CUT-GRANITE PLINTH (화강석 기단) + -3.5m SKIRT ──
    stone.box(cx, y_skirt, cz, 32.2, y_plinth - 0.22 - y_skirt, 21.6, STONE_DARK, 0.94, cap_top=False)
    stone.box(cx, y_plinth - 1.95, cz, 32.0, 1.73, 21.4, STONE_BASE, 0.98, cap_top=False)
    stone.box(cx, y_plinth - 0.22, cz, 32.4, 0.22, 21.8, STONE_LIGHT, 1.04)

    # Broad Central Ceremonial Granite Staircase + Twin Flanking Entry Stairs (Z = +8.6..+11.5 m)
    for stair_x, stair_w, n_steps in ((cx, 7.2, 6), (cx - 10.6, 3.8, 4), (cx + 10.6, 3.8, 4)):
        step_d = 2.64 / n_steps
        for s in range(n_steps):
            ty = 0.16 + (s + 1) * ((y_plinth - 0.16) / n_steps)
            tz = cz + 10.9 + (n_steps - 1 - s) * step_d
            stone.slim_box(stair_x, 0.14, tz, stair_w, ty - 0.14, step_d + 0.04, STONE_LIGHT if s % 2 == 0 else STONE_BASE, 1.02)
        # Scrolled granite stair cheek-walls (소맷돌)
        for sx in (-1, 1):
            wx = stair_x + sx * (stair_w * 0.5 + 0.28)
            stone.slim_box(wx, 0.14, cz + 12.0, 0.54, 1.35, 2.75, STONE_BASE, 0.99)
            stone.slim_box(wx, 1.49, cz + 12.0, 0.62, 0.18, 2.85, STONE_LIGHT, 1.05)

    # ── 2. 7-BAY x 4-BAY CRIMSON WOODEN COLUMNS (주홍 원기둥) & GRANITE BASES (주초석) ──
    # 8 columns across 27.6 m (7 bays: wider central 3 bays for the Triple Buddhas!)
    col_dx = (-13.8, -10.2, -6.4, -2.2, 2.2, 6.4, 10.2, 13.8)
    col_dz = (-8.2, -2.8, 2.8, 8.2)
    col_h = (y_eave - 1.12) - (y_plinth + 0.24)
    for ci, dx in enumerate(col_dx):
        for ri, dz in enumerate(col_dz):
            is_perim = (ci == 0 or ci == 7 or ri == 0 or ri == 3)
            if not is_perim:
                continue
            px, pz = cx + dx, cz + dz
            stone.slim_box(px, y_plinth, pz, 0.86, 0.26, 0.86, STONE_LIGHT, 1.03)
            timber.cylinder(px, y_plinth + 0.24, pz, 0.34, 0.30, col_h, 6, RED_COL, 1.02)

    # ── 3. MAIN HALL CORE WALLS, ICONIC KKOTSAL FLORAL LATTICE DOORS (꽃살문) & HANJI PANES ──
    # Outer lime-plaster & timber structural core box (recessed behind outer colonnade veranda)
    core_w, core_d = 26.8, 15.6
    timber.box(cx, y_plinth, cz, core_w, y_eave - 1.10 - y_plinth, core_d, WALL_PLASTER, 0.99, cap_top=False)
    # Dark horizontal timber sill, dado rail, and upper frieze tie-beam framing the plaster bays
    for ty, th, tc in ((y_plinth + 0.02, 0.26, WOOD_DARK), (y_plinth + 1.15, 0.22, RED_DARK),
                       (y_eave - 1.65, 0.36, RED_COL), (y_eave - 1.29, 0.24, DAN_GREEN)):
        timber.slim_box(cx, ty, cz, core_w + 0.30, th, core_d + 0.30, tc, 1.00, cap_top=False)

    # Front (+Z) 7-bay Kkotsal (꽃살문) ornate floral lattice folding doors + warm hanji panes!
    z_front = cz + core_d * 0.5 + 0.08
    for bi in range(7):
        x0, x1 = cx + col_dx[bi] + 0.42, cx + col_dx[bi + 1] - 0.42
        bw = x1 - x0
        bcx = (x0 + x1) * 0.5
        # Lower aged pine wainscoting (궁판)
        timber.slim_box(bcx, y_plinth + 0.16, z_front, bw, 1.05, 0.14, KKOTSAL_WOOD, 1.00, cap_top=False)
        # Warm glowing hanji paper lattice field (unobstructed!)
        em_hall.slim_box(bcx, y_plinth + 1.24, z_front - 0.02, bw - 0.18, 2.75, 0.10, HANJI_DAY, 1.02, cap_top=False)
        # Colorful Kkotsal floral lattice mullion grid (crimson, jade, gold vertical & horizontal bars!)
        n_mull = 3 if abs(bi - 3) <= 1 else 2
        for m in range(n_mull + 1):
            mx = x0 + 0.12 + (bw - 0.24) * (m / n_mull)
            mcol = KKOTSAL_RED if m % 2 == 0 else KKOTSAL_JADE
            timber.slim_box(mx, y_plinth + 1.20, z_front + 0.06, 0.11, 2.84, 0.08, mcol, 1.04, cap_top=False)
        for ry_off, rcol in ((2.10, DAN_GOLD), (3.10, KKOTSAL_RED), (3.95, KKOTSAL_JADE)):
            timber.slim_box(bcx, y_plinth + ry_off, z_front + 0.06, bw, 0.11, 0.08, rcol, 1.04, cap_top=False)
        # Upper transom hanji window strip (교창)
        em_hall.slim_box(bcx, y_plinth + 4.18, z_front - 0.02, bw - 0.24, 0.72, 0.10, HANJI_DAY, 1.00, cap_top=False)

    # Side (+X / -X) 3-bay temple lattice windows (smaller hanji panes with crimson/jade frames)
    for sx in (-1, 1):
        wx = cx + sx * (core_w * 0.5 + 0.08)
        for bi in range(3):
            z0, z1 = cz + col_dz[bi] + 0.55, cz + col_dz[bi + 1] - 0.55
            bd = z1 - z0
            bcz = (z0 + z1) * 0.5
            em_hall.slim_box(wx - sx * 0.02, y_plinth + 1.45, bcz, 0.10, 2.25, bd - 0.22, HANJI_DAY, 0.98, cap_top=False)
            timber.slim_box(wx + sx * 0.05, y_plinth + 1.40, bcz, 0.08, 0.12, bd, RED_COL, 1.02, cap_top=False)
            timber.slim_box(wx + sx * 0.05, y_plinth + 3.66, bcz, 0.08, 0.12, bd, RED_COL, 1.02, cap_top=False)

    # Blank gold-framed black-ink temple plaque (대웅전 현판 — no text/logo) centered above main bay
    timber.slim_box(cx, y_eave - 2.05, cz + 8.55, 3.80, 1.38, 0.22, DAN_GOLD, 1.06)
    timber.slim_box(cx, y_eave - 1.91, cz + 8.64, 3.44, 1.10, 0.10, PLAQUE_INK, 0.96)

    # ── 4. GRAND SWEEPING PALJAK-JIBUNG CERAMIC GIWA ROOF ──
    build_paljak_roof(roof, timber, em_hall, cx, y_eave, cz, 36.2, 24.4, 7.65)


def build_octagonal_stupa(stone, timber, em_hall, cx, cz):
    """
    Jogyesa Octagonal 10-Story Stone Sarira Stupa (부처님 진신사리 팔각십층석탑) at (cx=+2.4, cz=+17.6):
    Two-tier octagonal granite pedestal + lotus balustrade + 10 tapering octagonal stories + gilded sangnyun spire.
    """
    y0 = 0.16
    rot = math.pi / 8.0

    # Carved octagonal granite lotus railing enclosure (r = 3.0 m, 8 corner posts + low stone rail)
    stone.cylinder(cx, y0, cz, 3.25, 3.15, 0.34, 8, STONE_LIGHT, 1.02, cap_top=True, smooth=False, rot=rot)
    for i in range(8):
        a = rot + (i / 8.0) * math.tau
        px, pz = cx + math.cos(a) * 2.95, cz + math.sin(a) * 2.95
        stone.slim_box(px, y0 + 0.34, pz, 0.28, 0.72, 0.28, STONE_STUPA, 1.02)

    # Two-tier octagonal granite pedestal (하층/상층 기단, y = 0.50..2.50 m)
    stone.cylinder(cx, y0 + 0.34, cz, 2.35, 2.15, 0.85, 8, STONE_BASE, 0.99, cap_top=True, smooth=False, rot=rot)
    stone.cylinder(cx, y0 + 1.19, cz, 2.28, 1.85, 0.26, 8, STONE_LIGHT, 1.04, cap_top=True, smooth=False, rot=rot)
    stone.cylinder(cx, y0 + 1.45, cz, 1.65, 1.55, 0.78, 8, STONE_STUPA, 1.01, cap_top=True, smooth=False, rot=rot)
    stone.cylinder(cx, y0 + 2.23, cz, 1.90, 1.72, 0.26, 8, STONE_LIGHT, 1.05, cap_top=True, smooth=False, rot=rot)

    # Subtle warm stupa base uplight ring (4 small granite uplight blocks at cardinal corners)
    for a_deg in (45, 135, 225, 315):
        a = math.radians(a_deg)
        em_hall.slim_box(cx + math.cos(a) * 2.45, y0 + 0.34, cz + math.sin(a) * 2.45, 0.30, 0.22, 0.30, EAVE_DAY, 1.02)

    # 10 gracefully tapering octagonal granite pagoda stories (옥신 + 옥개석)
    y_cur = y0 + 2.49
    for story in range(10):
        t = story / 9.0
        body_r = 1.24 - 0.68 * t
        body_h = 0.56 - 0.24 * t
        eave_r = 1.78 - 0.94 * t
        eave_h = 0.24 - 0.08 * t
        stone.cylinder(cx, y_cur, cz, body_r, body_r * 0.96, body_h, 8, STONE_STUPA, 1.00 + 0.03 * (story % 2),
                       cap_top=False, smooth=False, rot=rot)
        y_cur += body_h
        stone.cylinder(cx, y_cur, cz, eave_r, eave_r * 0.72, eave_h, 8, STONE_LIGHT, 1.05,
                       cap_top=True, cap_bot=False, smooth=False, rot=rot)
        y_cur += eave_h

    # Gilded-bronze sangnyun spire finial (상륜부: 노반 · 복발 · 보륜 · 보주)
    timber.cylinder(cx, y_cur, cz, 0.44, 0.34, 0.28, 6, GOLD_FINIAL, 1.05, cap_top=True, smooth=True)
    timber.cylinder(cx, y_cur + 0.28, cz, 0.22, 0.06, 1.15, 6, GOLD_FINIAL, 1.10, cap_top=True, smooth=True)
    timber.cylinder(cx, y_cur + 0.65, cz, 0.26, 0.26, 0.14, 6, GOLD_FINIAL, 1.08, cap_top=True, smooth=True)


def add_stone_lantern(stone, em_hall, x, z, y0=0.16):
    """Traditional octagonal Korean temple stone lantern (석등)."""
    stone.slim_box(x, y0, z, 1.02, 0.26, 1.02, STONE_BASE, 0.98)
    stone.cylinder(x, y0 + 0.26, z, 0.26, 0.22, 1.25, 6, STONE_LIGHT, 1.01, smooth=False)
    stone.cylinder(x, y0 + 1.51, z, 0.48, 0.56, 0.22, 6, STONE_LIGHT, 1.04, cap_top=True, smooth=False)
    em_hall.cylinder(x, y0 + 1.73, z, 0.32, 0.32, 0.54, 6, HANJI_DAY, 1.06, smooth=False)
    stone.cylinder(x, y0 + 2.27, z, 0.74, 0.26, 0.34, 6, STONE_BASE, 1.02, cap_top=True, cap_bot=True, smooth=False)
    stone.cylinder(x, y0 + 2.61, z, 0.18, 0.04, 0.22, 6, STONE_LIGHT, 1.05, cap_top=True, smooth=False)


def build_courtyard_and_lantern_canopy(stone, timber, em_lantern, em_hall):
    """
    Walkable Jogyesa Front Courtyard (박석 마당, X[-13.2..+18.0], Z[+8.6..+24.8])
    with Octagonal 10-Story Sarira Stupa, twin stone lanterns, and world-famous overhead
    festive Lotus Lantern Canopy (연등 마당) suspended on catenary cables above walkable height!
    """
    cx = 2.4
    y_skirt = -3.50
    y_pave = 0.16

    # ── 1. WALKABLE GRANITE FLAGSTONE COURTYARD (박석 마당) + -3.5m SKIRT ──
    stone.box(cx, y_skirt, 16.7, 31.2, y_pave - y_skirt, 16.2, STONE_DARK, 0.93, cap_top=False)
    stone.box(cx, y_pave - 0.16, 16.7, 31.2, 0.16, 16.2, STONE_PAVE, 1.00)
    # Raised subtle central ceremonial stone walkway (참배로) & low perimeter curb
    stone.slim_box(cx, y_pave, 16.7, 5.4, 0.04, 15.8, STONE_PATH, 1.04)
    for sx in (-1, 1):
        stone.slim_box(cx + sx * 15.4, y_pave, 16.7, 0.44, 0.22, 16.0, STONE_LIGHT, 1.02)
    stone.slim_box(cx, y_pave, 24.6, 31.2, 0.22, 0.44, STONE_LIGHT, 1.02)

    # ── 2. OCTAGONAL 10-STORY SARIRA STUPA & TWIN STONE LANTERNS ──
    build_octagonal_stupa(stone, timber, em_hall, cx, 17.6)
    add_stone_lantern(stone, em_hall, cx - 5.8, 13.6, y_pave)
    add_stone_lantern(stone, em_hall, cx + 5.8, 13.6, y_pave)

    # ── 3. FESTIVE OVERHEAD LOTUS LANTERN CANOPY (연등 마당) ──
    # Slender dark-bronze rigging poles along courtyard left/right/front perimeter (clear of walkways!)
    post_xs = (cx - 14.4, cx - 5.2, cx + 5.2, cx + 14.4)
    post_zs = (10.6, 17.4, 24.0)
    y_post_top = 6.15
    for px in post_xs:
        for pz in post_zs:
            # Skip interior poles right next to the stupa/central walkway!
            if abs(px - cx) < 6.0 and pz < 23.0:
                continue
            stone.slim_box(px, y_pave, pz, 0.48, 0.42, 0.48, STONE_BASE, 0.99)
            timber.cylinder(px, y_pave + 0.42, pz, 0.11, 0.08, y_post_top - (y_pave + 0.42), 5, BRONZE_DARK, 0.96, cap_top=True)

    # 7 festive overhead catenary rows of traditional Korean lotus lanterns (X[-12.0..+16.8], Z[+11.0..+23.6])
    row_zs = (11.2, 13.2, 15.2, 17.2, 19.2, 21.2, 23.2)
    n_cols = 13
    x_min, x_max = cx - 13.6, cx + 13.6
    for ri, rz in enumerate(row_zs):
        # Catenary steel rigging cable across the courtyard width
        cable_pts = []
        for k in range(7):
            u = k / 6.0
            lx = x_min + (x_max - x_min) * u
            sag = 0.72 * (1.0 - (2.0 * u - 1.0) ** 2)
            cable_pts.append((lx, y_post_top - 0.15 - sag, rz))
        timber.ridge_strip(cable_pts, 0.04, 0.05, BRONZE_DARK, 0.95)

        for ci in range(n_cols):
            u = (ci + 0.5) / n_cols
            lx = x_min + (x_max - x_min) * u
            # Keep a clean circular sky opening directly around the tall 10-story stupa (r < 3.4 m)!
            if math.hypot(lx - cx, rz - 17.6) < 3.45:
                continue
            sag = 0.72 * (1.0 - (2.0 * u - 1.0) ** 2)
            # Gentle alternating drop height creates Jogyesa's signature undulating wave canopy
            wave = 0.18 * math.sin((ci * 0.9 + ri * 1.1))
            ly = y_post_top - 0.68 - sag + wave  # y = 4.6..5.4 m (generous walkable clearance below!)
            hex_c = LANTERN_PAL[(ri * 3 + ci) % len(LANTERN_PAL)]
            em_lantern.lotus_lantern(lx, ly, rz, r=0.46, h=0.68, hex_c=hex_c)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone      = BucketBuilder("Stone_Granite",      roughness=0.86, metallic=0.02)
    timber     = BucketBuilder("Timber_Dancheong",   roughness=0.66, metallic=0.05)
    roof       = BucketBuilder("Roof_Giwa",          roughness=0.78, metallic=0.06)
    em_lantern = BucketBuilder("Night_Glow_Lantern", roughness=0.40, metallic=0.02,
                               emissive_rgb=(1.00, 0.56, 0.22), emissive_strength=1.55)
    em_hall    = BucketBuilder("Night_Glow_Hall",    roughness=0.32, metallic=0.04,
                               emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.45)

    build_daeungjeon(stone, timber, roof, em_hall)
    build_courtyard_and_lantern_canopy(stone, timber, em_lantern, em_hall)

    objs = [b.to_object() for b in (stone, timber, roof, em_lantern, em_hall)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[jogyesa] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[jogyesa] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
