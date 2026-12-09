"""
scripts/blender/gen_hero_jongmyo.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A28 Jongmyo Shrine Jeongjeon (종묘 정전, UNESCO World Heritage · National Treasure No. 227,
Jongno-gu Hunjeong-dong, 37.574938, 126.993979)
Zero-JS GLB Hero Asset (`public/models/heroes/jongmyo.glb`) loaded via A25 GLTFLoader pipeline.

Architecture (local Three.js frame rotated by ry = -0.39230 rad, local +X along the 101m ESE shrine axis,
local +Z facing SSW across the vast granite woldae; matches OSM footprints c_2_-2 #361 Main Hall, #354 West Wing,
#349 East Wing, #353 West Pavilion 서월랑, #351 East Pavilion 동월랑):
  - Vast 2-Tier Honed Granite Woldae (상월대 106x30.5m y=+1.40m + 하월대 109x22.5m y=-0.55m, skirt y=-9.50m):
      Monumental granite flagstone (박석) ceremonial courtyard terrace clearing the sloping NW->SE HDEM terrain
      (+1.0m to -8.0m relative to origin) with deep ashlar retaining walls, subtle flagstone bay bands, raised
      central Spirit Path (신로), and three pairs of ceremonial stone staircases (신계 center, 동계 east, 서계 west).
  - 101m Horizontal Linear Timber Main Shrine (종묘 정전 19칸, body 94.8x15.6m, roof span 101.4m):
      Granite plinth (y=+1.95m), 20 rhythmic front vermilion circular columns (원기둥) forming 19 ceremonial spirit
      chambers (19실) behind an open sheltered front colonnade (퇴칸), dark shuttered timber doors (판문), subtle
      warm upper lattice transoms (교창), brick-and-granite fire-barrier end walls (화방벽), restrained solemn
      moro-dancheong (모로단청) timber frieze & brackets, and the iconic unbroken 101m single horizontal sweeping
      charcoal giwa gable roof (맞배지붕) with bargeboards (풍판), white-lime main ridge (용마루) & sukiwa ribs.
  - Flanking East & West Courtyard Pavilions (동월랑 · 서월랑, lz=+3.0..+19.2):
      Lower-eave colonnaded ceremonial wings framing the upper woldae at both ends of the main shrine.
  - Restrained Golden Night Lighting (Night_Emissive):
      Soft warm linear uplighting under the 98m main eaves, flanking pavilion eaves, woldae retaining ledges,
      subtle shrine chamber transom glow, and ceremonial stone courtyard braziers/lanterns (정료대).

4 merged PBR meshes (4 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Granite    (roughness 0.88, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.70, metallic 0.04, non-emissive)
  3. Roof_Giwa        (roughness 0.80, metallic 0.05, non-emissive)
  4. Night_Emissive   (roughness 0.35, metallic 0.05, restrained warm golden emissive modulated by A25 TOD)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_jongmyo.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "jongmyo.glb")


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


# ── Restrained UNESCO Jongmyo Royal Shrine Palette ───────────────────────────
STONE_BASE   = 0xc3bcb0  # Weathered granite woldae ashlar
STONE_LIGHT  = 0xd8d2c6  # Coping stones / stairs / spirit path
STONE_DARK   = 0x9c968a  # Deep retaining skirt / shadow joints
STONE_PAVE_A = 0xbeb7aa  # Coarse woldae granite flagstones (박석) tone A
STONE_PAVE_B = 0xc8c1b5  # Coarse woldae granite flagstones (박석) tone B
STONE_PATH   = 0xd4cec2  # Raised central Spirit Path (신로)

RED_COL      = 0x8f291f  # Solemn deep vermilion shrine column (주홍)
RED_DARK     = 0x6f1e17  # Deep timber lintel / frieze base
DAN_GREEN    = 0x2a5f4e  # Restrained moro-dancheong celadon green
DAN_OCHRE    = 0xb88b42  # Muted ochre-gold bracket highlight
WOOD_DOOR    = 0x613e25  # Dark aged pine spirit-chamber shutter (판문)
WOOD_DARK    = 0x342318  # Exposed rafters / bargeboards (풍판) / brazier bowl
WALL_BRICK   = 0x8d7f74  # Traditional Jongmyo brick-stone fire-barrier wall (화방벽)
WALL_PLASTER = 0xd8d0c0  # Traditional lime plaster upper band (회벽)
WALL_HANJI   = 0xdfd3b6  # Subtle hanji transom lattice

GIWA_MAIN    = 0x333840  # Deep solemn charcoal-slate giwa roof tile
GIWA_RIB     = 0x282d35  # Sukiwa tile ridge rib
GIWA_SOFFIT  = 0x2b2019  # Warm deep eave soffit
RIDGE_MAIN   = 0x464c56  # Unbroken 101m main ridge (용마루)
RIDGE_LIME   = 0xd4cfc4  # White lime mortar band (양성바름)
GABLE_WALL   = 0x7b7268  # Crisp gable wall triangle (박공벽)

EM_WARM      = 0xffce82  # Restrained warm golden eaves & woldae uplight
EM_LANTERN   = 0xffdda0  # Ceremonial courtyard brazier/lantern glow (정료대)
EM_CHAMBER   = 0xffc46e  # Soft amber spirit-chamber transom glow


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

    def add_quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def add_tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_bottom=False, cap_top=True):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.94)
        if cap_top:
            self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.04)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.03)
        r0 = (c0[0], c0[1], c0[2], 1.0)
        r1 = (c1[0], c1[1], c1[2], 1.0)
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

    def cylinder(self, cx, y0, cz, r0, r1, h, segs, hex_c, shade=1.0, cap_top=False):
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        b_ring, t_ring = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            s = 0.90 + 0.12 * abs(ca)
            rc = (min(1.0, c[0] * s), min(1.0, c[1] * s), min(1.0, c[2] * s), 1.0)
            b_ring.append(self._v((cx + ca * r0, y0, cz + sa * r0), rc))
            t_ring.append(self._v((cx + ca * r1, y1, cz + sa * r1), rc))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                f = self.bm.faces.new((b_ring[j], b_ring[i], t_ring[i], t_ring[j]))
                f.smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = (min(1.0, c[0] * 1.04), min(1.0, c[1] * 1.04), min(1.0, c[2] * 1.04), 1.0)
            ct = self._v((cx, y1, cz), tc)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, t_ring[j], t_ring[i]))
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


def add_jeongnyodae(stone, timber, em, x, y0, z):
    """Ceremonial Jongmyo stone courtyard brazier / lantern (정료대) with restrained warm night glow."""
    stone.slim_box(x, y0, z, 0.92, 0.28, 0.92, STONE_BASE, 0.98)
    stone.cylinder(x, y0 + 0.28, z, 0.25, 0.20, 1.25, 4, STONE_LIGHT, 1.0)
    stone.slim_box(x, y0 + 1.53, z, 0.72, 0.16, 0.72, STONE_LIGHT, 1.02)
    timber.cylinder(x, y0 + 1.69, z, 0.34, 0.44, 0.38, 6, WOOD_DARK, 0.95)
    em.slim_box(x, y0 + 1.78, z, 0.46, 0.42, 0.46, EM_LANTERN, 1.0)


def add_stair_flight(stone, cx, z_top, z_bot, y_top, y_bot, width, steps):
    """Granite ceremonial staircase (어계/신계) with stepped risers and carved cheek walls (소맷돌)."""
    dz = (z_bot - z_top) / steps
    dy = (y_top - y_bot) / steps
    skirt = min(y_bot - 2.2, -9.5)
    for i in range(steps):
        sy = y_top - (i + 1) * dy
        zc = z_top + (i + 0.5) * dz
        stone.slim_box(cx, skirt, zc, width, sy - skirt, dz + 0.03,
                       STONE_LIGHT if i % 2 == 0 else STONE_BASE, 1.01)
    # Stepped granite cheek walls (소맷돌)
    for side in (-1, 1):
        wx = cx + side * (width * 0.5 + 0.28)
        for k in range(2):
            t0, t1 = k * 0.5, (k + 1) * 0.5
            zm = z_top + (z_bot - z_top) * ((t0 + t1) * 0.5)
            yc = y_top - (y_top - y_bot) * (t0 * 0.68) + 0.36
            stone.slim_box(wx, skirt, zm, 0.56, yc - skirt, (z_bot - z_top) * 0.5 + 0.04, STONE_LIGHT, 1.03)


def build_woldae_terrace(stone, timber, em):
    """Vast 2-Tier Monumental Granite Woldae (상월대 106x30.5m + 하월대 109x22.5m, skirt y=-9.50m)."""
    y_up    =  1.40   # Upper Woldae clears highest NW hillside (+1.0m) everywhere
    y_low   = -0.55   # Lower Woldae clears real HDEM (-0.9m..-8.0m) across all 109m x 22.5m
    y_skirt = -9.50   # Deep retaining wall skirt anchored below -8.0m SE courtyard terrain

    # Upper Woldae (상월대): lx=[-53..+53], lz=[-10.5..+20.0]
    w_up, d_up, z_up = 106.0, 30.5, 4.75
    stone.box(0.0, y_skirt, z_up, w_up, y_up - y_skirt, d_up, STONE_BASE, 0.97)
    stone.slim_box(0.0, y_up - 0.22, z_up, w_up + 0.60, 0.24, d_up + 0.60, STONE_LIGHT, 1.05)

    # Subtle granite flagstone (박석) longitudinal tonal bands across Upper Woldae forecourt (lz=+9..+19.8)
    for bi in range(11):
        bx = -45.0 + bi * 9.0
        tone = STONE_PAVE_A if bi % 2 == 0 else STONE_PAVE_B
        stone.add_quad((bx - 4.45, y_up + 0.07, 19.8), (bx + 4.45, y_up + 0.07, 19.8),
                       (bx + 4.45, y_up + 0.07,  9.2), (bx - 4.45, y_up + 0.07,  9.2), tone, 1.0)

    # Lower Woldae (하월대): lx=[-54.5..+54.5], lz=[+20.0..+42.5]
    w_low, d_low, z_low = 109.0, 22.5, 31.25
    stone.box(0.0, y_skirt, z_low, w_low, y_low - y_skirt, d_low, STONE_BASE, 0.96)
    stone.slim_box(0.0, y_low - 0.24, z_low, w_low + 0.65, 0.26, d_low + 0.65, STONE_LIGHT, 1.04)
    # Dark weathered granite base course along tall southern retaining wall
    stone.box(0.0, y_skirt, z_low, w_low + 0.45, 4.5, d_low + 0.45, STONE_DARK, 0.92, cap_top=False)

    # Subtle flagstone bay paving bands across Lower Woldae (박석)
    for bi in range(11):
        bx = -45.0 + bi * 9.0
        tone = STONE_PAVE_B if bi % 2 == 0 else STONE_PAVE_A
        stone.add_quad((bx - 4.45, y_low + 0.07, 42.3), (bx + 4.45, y_low + 0.07, 42.3),
                       (bx + 4.45, y_low + 0.07, 20.2), (bx - 4.45, y_low + 0.07, 20.2), tone, 1.0)

    # Raised central Spirit Path (신로) crossing Upper & Lower Woldae
    stone.slim_box(0.0, y_up, 14.5, 5.2, 0.14, 10.6, STONE_PATH, 1.04)
    stone.slim_box(0.0, y_low, 33.2, 5.6, 0.14, 18.6, STONE_PATH, 1.04)
    for sx in (-2.95, 2.95):
        stone.slim_box(sx, y_low, 33.2, 0.26, 0.16, 18.6, STONE_LIGHT, 1.06)

    # Three ceremonial staircases: Upper (상월대 -> 하월대) & Lower (하월대 -> real HDEM courtyard)
    # Center Spirit Stairs (신계), West Stairs (서계 lx=-34), East Stairs (동계 lx=+34)
    add_stair_flight(stone,   0.0, 19.9, 24.1, y_up, y_low, 7.2, 5)
    add_stair_flight(stone, -34.0, 19.9, 23.8, y_up, y_low, 4.8, 5)
    add_stair_flight(stone,  34.0, 19.9, 23.8, y_up, y_low, 4.8, 5)

    # Lower flights descending from Lower Woldae (lz=42.5) down to real HDEM courtyard ground
    add_stair_flight(stone,   0.0, 42.4, 51.0, y_low, -6.2, 7.6, 7)
    add_stair_flight(stone, -34.0, 42.4, 48.2, y_low, -3.5, 5.0, 5)
    add_stair_flight(stone,  34.0, 42.4, 51.2, y_low, -7.2, 5.0, 7)

    # Restrained warm golden woldae edge uplights & ceremonial courtyard braziers (정료대)
    em.slim_box(0.0, y_up - 0.05, 20.32, 94.0, 0.14, 0.18, EM_WARM, 0.90)
    em.slim_box(0.0, y_low - 0.05, 42.84, 98.0, 0.16, 0.20, EM_WARM, 0.88)
    for sx in (-12.5, 12.5):
        add_jeongnyodae(stone, timber, em, sx, y_low, 37.5)
    for sx in (-39.0, 39.0):
        add_jeongnyodae(stone, timber, em, sx, y_low, 37.5)
    for sx in (-6.5, 6.5):
        add_jeongnyodae(stone, timber, em, sx, y_up, 17.8)


def build_linear_matbae_roof(roof, timber, cx, y0, cz, w, d, h, *, nx=12, ny=3, n_ribs=26, bargeboards=True):
    """Iconic 101m Jongmyo horizontal sweeping gable roof (맞배지붕) with gentle eave curve, bargeboards & sukiwa ribs."""
    hw, hd = w * 0.5, d * 0.5
    lift = 0.42  # Subtle serene Jongmyo horizontal eave sweep

    def slope_pt(side_z, s, t):
        lx = cx + s * hw
        lz = cz + side_z * hd * (1.0 - t)
        # Subtle upward flare near the very ends of the 101m eave
        end_lift = lift * (abs(s) ** 3.2) * (1.0 - t)
        sag = (t ** 1.48) * h
        return (lx, y0 + sag + end_lift, lz)

    # Front (+Z) & Back (-Z) sweeping giwa slopes
    for side_z in (1, -1):
        base_sh = 1.02 if side_z > 0 else 0.90
        grid = []
        for ix in range(nx + 1):
            s = -1.0 + 2.0 * ix / nx
            col = []
            for iy in range(ny + 1):
                t = iy / ny
                c = hex_rgb(GIWA_MAIN, base_sh * (0.91 + 0.12 * t))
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

    # Crisp gable end walls (박공벽) + dark timber bargeboards (풍판) at East/West ends
    for side_x in (-1, 1):
        gx = cx + side_x * (hw - 0.55)
        p_f = (gx, y0 + lift * 0.85, cz + hd * 0.96)
        p_b = (gx, y0 + lift * 0.85, cz - hd * 0.96)
        p_t = (gx, y0 + h - 0.04, cz)
        if side_x < 0:
            roof.add_tri(p_b, p_f, p_t, GABLE_WALL, 0.90)
        else:
            roof.add_tri(p_f, p_b, p_t, GABLE_WALL, 0.94)
        if bargeboards:
            # Sweeping dark wooden bargeboard strips (박공널 / 풍판) along both roof rakes
            for side_z in (-1, 1):
                pts = [(p[0] + side_x * 0.06, p[1] + 0.04, p[2]) for p in (slope_pt(side_z, side_x, k / ny) for k in range(ny + 1))]
                timber.ridge_strip(pts, 0.24, 0.34, WOOD_DARK, 0.96)
                roof.ridge_strip([(p[0], p[1] + 0.16, p[2]) for p in pts], 0.26, 0.30, RIDGE_MAIN, 1.02)

    # Warm shadowed eave soffit underside (처마 밑면)
    sw, sd = hw * 0.985, hd * 0.94
    sy = y0 - 0.05
    roof.add_quad((cx + sw, sy, cz + sd), (cx - sw, sy, cz + sd),
                  (cx - sw, sy, cz - sd), (cx + sw, sy, cz - sd), GIWA_SOFFIT, 0.95)

    # Rhythmic sukiwa (수키와) tile ribs spanning the entire 101m roof
    for i in range(n_ribs):
        s = -0.96 + 1.92 * (i / (n_ribs - 1))
        for side_z in (1, -1):
            pts = [(p[0], p[1] + 0.02, p[2]) for p in (slope_pt(side_z, s, k / ny) for k in range(ny + 1))]
            roof.ridge_strip(pts, 0.10, 0.12, GIWA_RIB, 0.98)

    # Unbroken 101m horizontal main ridge (용마루) + white lime mortar band (양성바름)
    roof.slim_box(cx, y0 + h - 0.14, cz, w + 0.5, 0.62, 0.78, RIDGE_MAIN, 1.0)
    roof.slim_box(cx, y0 + h + 0.08, cz, w + 0.56, 0.18, 0.84, RIDGE_LIME, 1.0)
    roof.slim_box(cx, y0 + h + 0.46, cz, w + 0.3, 0.22, 0.62, GIWA_RIB, 1.0)


def build_main_shrine(stone, timber, roof, em):
    """종묘 정전 본전 (101m Horizontal 19-Chamber Royal Shrine, OSM #361 + #354 + #349)."""
    y_up = 1.40
    y_plinth = y_up + 0.60   # Raised granite shrine plinth (y=+2.00m)
    y_eave = y_plinth + 4.75 # Solemn horizontal colonnade eave (y=+6.75m)

    # Granite shrine plinth (기단): w=95.6m (lx=-47.8..+47.8), d=16.8m (lz=-8.6..+8.2)
    stone.box(0.0, y_up - 0.05, -0.2, 95.6, y_plinth - (y_up - 0.05), 16.8, STONE_BASE, 0.98)
    stone.slim_box(0.0, y_plinth - 0.18, -0.2, 96.1, 0.20, 17.3, STONE_LIGHT, 1.05)

    # 20 rhythmic front vermilion columns (19 ceremonial spirit chambers across 93.1m!)
    n_chambers = 19
    x_span = 93.1
    bay_w = x_span / n_chambers  # 4.90m per spirit chamber
    col_xs = [-x_span * 0.5 + i * bay_w for i in range(n_chambers + 1)]
    z_front_col = 7.45  # Open sheltered front gallery colonnade (퇴칸)

    for cx in col_xs:
        stone.slim_box(cx, y_plinth - 0.02, z_front_col, 0.78, 0.26, 0.78, STONE_LIGHT, 1.03, cap_top=False)
        timber.cylinder(cx, y_plinth + 0.24, z_front_col, 0.31, 0.27, y_eave - (y_plinth + 0.24), 6, RED_COL, 1.0)

    # Rear & end masonry walls: Jongmyo's signature brick-and-granite fire-barrier walls (화방벽) + lime upper wall
    core_w, core_d, core_z = 94.8, 12.6, -1.9
    stone.box(0.0, y_plinth, core_z, core_w, 1.15, core_d, STONE_BASE, 0.95, cap_top=False)
    timber.box(0.0, y_plinth + 1.15, core_z, core_w - 0.08, 2.55, core_d - 0.08, WALL_BRICK, 0.96, cap_top=False)
    timber.box(0.0, y_plinth + 3.70, core_z, core_w - 0.12, 1.05, core_d - 0.12, WALL_PLASTER, 0.98, cap_top=False)

    # Brick-masonry gable buttress end walls enclosing the front gallery at lx = +-47.35 (authentic Jongmyo detail!)
    for side in (-1, 1):
        ex = side * 47.25
        stone.slim_box(ex, y_plinth, 5.8, 0.70, 1.15, 3.6, STONE_BASE, 0.95, cap_top=False)
        timber.slim_box(ex, y_plinth + 1.15, 5.8, 0.65, 3.55, 3.5, WALL_BRICK, 0.96, cap_top=False)

    # 19 Spirit Chambers along the recessed gallery front wall (lz=+4.45):
    # dark shuttered timber doors (판문) + restrained warm hanji transoms (교창)
    z_chamber = 4.45
    for i in range(n_chambers):
        bx = (col_xs[i] + col_xs[i + 1]) * 0.5
        # Recessed dark pine door surround & panels
        timber.slim_box(bx, y_plinth + 0.10, z_chamber, bay_w - 1.10, 3.45, 0.18, WOOD_DOOR, 0.95, cap_top=False)
        timber.slim_box(bx, y_plinth + 0.16, z_chamber + 0.08, bay_w - 1.45, 2.25, 0.08, WOOD_DARK, 0.94, cap_top=False)
        # Subtle upper lattice transom window (교창) with soft golden interior glow at night
        timber.slim_box(bx, y_plinth + 2.55, z_chamber + 0.08, bay_w - 1.45, 0.85, 0.06, WALL_HANJI, 1.0, cap_top=False)
        em.slim_box(bx, y_plinth + 2.66, z_chamber + 0.11, bay_w - 1.75, 0.62, 0.04, EM_CHAMBER, 0.85, cap_top=False)

    # Restrained moro-dancheong (모로단청) continuous horizontal lintel & bracket frieze (94.8m!)
    timber.slim_box(0.0, y_eave - 0.72, -0.2, 94.8, 0.32, 15.6, RED_DARK, 0.96, cap_top=False)
    timber.slim_box(0.0, y_eave - 0.40, -0.2, 95.4, 0.30, 16.0, DAN_GREEN, 0.98, cap_top=False)
    timber.slim_box(0.0, y_eave - 0.10, -0.2, 96.0, 0.18, 16.4, DAN_OCHRE, 1.0, cap_top=False)
    for cx in col_xs:
        timber.slim_box(cx, y_eave - 0.48, z_front_col + 0.36, 0.48, 0.44, 0.42, DAN_OCHRE, 1.0, cap_top=False)

    # Iconic 101.4m unbroken horizontal sweeping giwa gable roof (맞배지붕)
    build_linear_matbae_roof(roof, timber, 0.0, y_eave + 0.10, -0.2, w=101.4, d=19.8, h=4.85,
                             nx=14, ny=3, n_ribs=26, bargeboards=True)

    # Restrained warm golden eaves uplighting along front (+Z) & rear (-Z) of the 101m shrine
    em.slim_box(0.0, y_eave - 0.14, z_front_col + 0.95, 93.0, 0.18, 0.20, EM_WARM, 0.95)
    em.slim_box(0.0, y_eave - 0.14, -8.85, 93.0, 0.18, 0.20, EM_WARM, 0.85)


def build_flanking_pavilions(stone, timber, roof, em):
    """동월랑 · 서월랑 (East & West Flanking Courtyard Wings, OSM #351 & #353, lz=+3.2..+19.2)."""
    y_up = 1.40
    y_plinth = y_up + 0.40
    y_eave = y_plinth + 3.45

    for side in (-1, 1):
        # West wing centered at lx=-48.6 (#353), East wing centered at lx=+48.5 (#351)
        wx = side * 48.55
        wz = 11.4
        pw, pd = 8.0, 15.8

        stone.slim_box(wx, y_up - 0.04, wz, pw + 0.4, y_plinth - (y_up - 0.04), pd + 0.4, STONE_BASE, 0.97)
        # Outer wall + inner colonnade facing the Upper Woldae courtyard
        outer_x = wx + side * 1.1
        inner_x = wx - side * 3.45
        stone.slim_box(outer_x, y_plinth, wz, pw - 2.4, 0.95, pd - 0.8, STONE_BASE, 0.94, cap_top=False)
        timber.slim_box(outer_x, y_plinth + 0.95, wz, pw - 2.5, 2.40, pd - 0.9, WALL_BRICK, 0.96, cap_top=False)
        for cz in (4.4, 8.8, 13.6, 18.2):
            stone.slim_box(inner_x, y_plinth - 0.02, cz, 0.62, 0.20, 0.62, STONE_LIGHT, 1.02, cap_top=False)
            timber.cylinder(inner_x, y_plinth + 0.18, cz, 0.23, 0.20, y_eave - (y_plinth + 0.18), 6, RED_COL, 1.0)
        # Dancheong lintel
        timber.slim_box(wx, y_eave - 0.42, wz, pw - 0.2, 0.36, pd - 0.2, DAN_GREEN, 0.96, cap_top=False)

        # Gable roof running N-S (along Z) for each flanking pavilion
        hw_r, hd_r, rh = 4.9, 8.6, 2.45
        y_r0 = y_eave - 0.04
        # West & East roof slopes
        for sx in (-1, 1):
            sh = 1.01 if sx == -side else 0.91
            p00 = (wx + sx * hw_r, y_r0, wz - hd_r)
            p10 = (wx + sx * hw_r, y_r0, wz + hd_r)
            p11 = (wx, y_r0 + rh, wz + hd_r)
            p01 = (wx, y_r0 + rh, wz - hd_r)
            if sx > 0:
                roof.add_quad(p10, p00, p01, p11, GIWA_MAIN, sh)
            else:
                roof.add_quad(p00, p10, p11, p01, GIWA_MAIN, sh)
        # South (+Z) gable triangle & main ridge running N-S
        roof.add_tri((wx - hw_r + 0.2, y_r0, wz + hd_r - 0.2),
                     (wx + hw_r - 0.2, y_r0, wz + hd_r - 0.2),
                     (wx, y_r0 + rh - 0.04, wz + hd_r - 0.2), GABLE_WALL, 0.95)
        roof.slim_box(wx, y_r0 + rh - 0.10, wz, 0.56, 0.46, hd_r * 2.0 + 0.3, RIDGE_MAIN, 1.0)
        roof.slim_box(wx, y_r0 + rh + 0.08, wz, 0.62, 0.14, hd_r * 2.0 + 0.36, RIDGE_LIME, 1.0)
        # Subtle warm night inner eave uplight
        em.slim_box(inner_x - side * 0.35, y_eave - 0.12, wz, 0.18, 0.16, 13.6, EM_WARM, 0.88)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone  = BucketBuilder("Stone_Granite",    roughness=0.88, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.70, metallic=0.04)
    roof   = BucketBuilder("Roof_Giwa",        roughness=0.80, metallic=0.05)
    em     = BucketBuilder("Night_Emissive",   roughness=0.35, metallic=0.05,
                           emissive_rgb=(1.0, 0.77, 0.42), emissive_strength=1.55)

    build_woldae_terrace(stone, timber, em)
    build_main_shrine(stone, timber, roof, em)
    build_flanking_pavilions(stone, timber, roof, em)

    objs = [b.to_object() for b in (stone, timber, roof, em)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[jongmyo] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[jongmyo] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
