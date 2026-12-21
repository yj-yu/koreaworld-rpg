"""
scripts/blender/gen_hero_gyeonghuigung.py, Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A26 Gyeonghuigung Palace Complex (경희궁 흥화문, 숭정문, 숭정전, 자정전, 태령전, Jongno-gu Sinmunno 2-ga, 37.57128, 126.96821)
Zero-JS GLB Hero Asset (`public/models/heroes/gyeonghuigung.glb`) loaded via A25 GLTFLoader pipeline.

Architecture (local Three.js frame rotated by ry = +0.56264 rad matching OSM footprints c_-2_-2 #224 & c_-2_-1 #8):
  - Sungjeongmun Gate (숭정문, center lx=-3.3, lz=+36.1):
      Granite stylobate with -2.5m+ slope skirt (y=-3.6m), walkable 3-bay central passage (3.1m royal bay + side bays),
      6x3 red dancheong wooden columns on granite plinths, open timber transom & swung-open palace doors,
      3-tier dancheong bracket frieze, gold-framed royal ink plaque (no text), sweeping curved hip-and-gable
      paljak-jibung (팔작지붕) charcoal giwa roof with upturned corners, sukiwa ribs, exposed rafters, and
      night _emissive eaves/passage/lantern lighting.
  - Royal Courtyard (조정, 어도, 품계석, lz=-7.0..+29.5):
      HDEM-hugging stepped granite flagstones, raised central royal walkway (어도) with curbstones,
      and 5 pairs of carved granite court rank stones (품계석).
  - Sungjeongjeon Throne Hall (숭정전, center lx=-2.1, lz=-21.3):
      2-tier honed granite woldae (하월대 y=+0.85m, 상월대 y=+2.10m, skirt y=-3.2m) with carved stone
      balustrades, lotus corner posts, central royal staircase (어계) & carved phoenix ramp (답도),
      twin bronze fire-water cauldrons (드므), 5x4-bay red-column throne hall with folding wooden lattice
      doors (분합문), grand sweeping single-storey paljak-jibung (단층 팔작지붕) with dancheong bracketry,
      sukiwa ribs, lime-banded main ridge (용마루), dragon finials (취두/잡상), and warm night _emissive lighting.

4 merged PBR meshes (4 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Granite    (roughness 0.86, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.68, metallic 0.05, non-emissive)
  3. Roof_Giwa        (roughness 0.78, metallic 0.06, non-emissive)
  4. Night_Emissive   (roughness 0.35, metallic 0.05, warm golden emissive modulated by A25 TOD)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_gyeonghuigung.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "gyeonghuigung.glb")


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


# ── Curated Korean Palace Architectural Palette ───────────────────────────────
STONE_BASE   = 0xc7c0b3  # Honed granite wall ashlar
STONE_LIGHT  = 0xdcd6ca  # Cornice coping / capstone / rank stone
STONE_DARK   = 0xa49d90  # Lower weathered skirt / shadow riser
STONE_PAVE   = 0xc2bbb0  # Courtyard flagstones (박석)
STONE_PATH   = 0xd2cbc0  # Central royal walkway (어도)
STONE_RAMP   = 0xe0dad0  # Carved phoenix ramp (답도)

RED_COL      = 0x9b2d22  # Royal vermilion column (주홍)
RED_DARK     = 0x7c2219  # Shadowed red lintel / Hongsal
DAN_GREEN    = 0x2c6b57  # Dancheong celadon green (뇌록/하엽)
DAN_TEAL     = 0x22564a  # Deep turquoise bracket shadow
DAN_GOLD     = 0xc89a44  # Gold bracket accent / plaque frame
WOOD_DOOR    = 0x764c2e  # Aged pine lattice door (분합문)
WOOD_DARK    = 0x3b281c  # Exposed rafter / dark timber trim
WALL_PLASTER = 0xded6c5  # Traditional lime plaster (회벽)
WALL_HANJI   = 0xe4d9be  # Warm hanji paper window pane
PLAQUE_INK   = 0x1a1918  # Blank dark ink royal plaque field
BRONZE_DARK  = 0x3c3b34  # Ceremonial bronze cauldron (드므)

GIWA_MAIN    = 0x373c44  # Dark charcoal-slate giwa roof tile
GIWA_RIB     = 0x2b3038  # Sukiwa tile ridge rib
GIWA_SHADE   = 0x272b32  # Deep under-eave / shadow tile
GIWA_SOFFIT  = 0x30231b  # Warm shadowed eave soffit
RIDGE_MAIN   = 0x4b515c  # Main ridge (용마루) & hip ridges
RIDGE_LIME   = 0xd6d1c6  # White lime mortar band (양성바름)
GABLE_WALL   = 0x8f887d  # Triangular gable panel (합각벽)
FINIAL_DARK  = 0x525864  # Dragon finials (취두 / 잡상)

EM_WARM      = 0xffd288  # Warm golden eaves & woldae uplight
EM_LANTERN   = 0xffe0a6  # Palace stone lantern glow
EM_WINDOW    = 0xffc978  # Warm interior hanji glow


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
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        self.add_quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.add_quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.92)
        self.add_quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.88)
        self.add_quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.94)
        if cap_top:
            self.add_quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bottom:
            self.add_quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        """8-vertex shared box for small decorative posts, mullions, rafters & brackets (2.5x fewer verts)."""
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

    def cylinder(self, cx, y0, cz, r0, r1, h, segs, hex_c, shade=1.0, cap_top=False, cap_bot=False):
        y1 = y0 + h
        c = hex_rgb(hex_c, shade)
        b_ring = []
        t_ring = []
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
        """Continuous shared-vertex triangular prism ridge along polyline pts."""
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

    def beam(self, p0, p1, thick, hex_c, shade=1.0):
        self.ridge_strip([p0, p1], thick, thick * 1.15, hex_c, shade)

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


def build_paljak_roof(roof, timber, cx, y0, cz, w, d, h, *, nx=5, ny=3, ribs=True, upper_ridge=True, rafters=True):
    """Curved Korean paljak-jibung (팔작지붕) with smooth catenary sag, upturned corners, sukiwa ribs & dancheong frieze."""
    hw, hd = w * 0.5, d * 0.5
    rw = max(2.4, w * 0.48)
    rhw = rw * 0.5
    lift = min(1.45, max(0.50, h * 0.27))

    # 3-tier dancheong bracket frieze (창방 / 평방 / 다포 공포)
    timber.box(cx, y0 - 0.82, cz, w * 0.78, 0.30, d * 0.74, RED_DARK)
    timber.box(cx, y0 - 0.52, cz, w * 0.83, 0.34, d * 0.79, DAN_GREEN)
    timber.box(cx, y0 - 0.18, cz, w * 0.87, 0.18, d * 0.83, DAN_GOLD)
    n_br = max(4, int(w // 5.2))
    for i in range(n_br):
        bx = cx - w * 0.38 + (w * 0.76) * (i / (n_br - 1))
        for sz in (-1, 1):
            timber.slim_box(bx, y0 - 0.56, cz + sz * d * 0.405, 0.44, 0.44, 0.36, DAN_TEAL if i % 2 else DAN_GOLD, cap_top=False)

    def slope_pt(side_z, s, t):
        eave_x = s * hw
        ridge_x = s * rhw
        lx = cx + eave_x + (ridge_x - eave_x) * t
        eave_z = side_z * hd * (0.955 + 0.045 * s * s)
        lz = cz + eave_z * (1.0 - t)
        corner_lift = lift * (abs(s) ** 2.15) * (1.0 - t)
        sag = (t ** 1.58) * h
        return (lx, y0 + sag + corner_lift, lz)

    # Smooth shared-vertex Front (+Z) & Back (-Z) curved giwa tile slopes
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

    # Left (-X) & Right (+X) hipped side slopes
    for side_x in (-1, 1):
        for iy in range(ny):
            t0 = iy / ny
            t1 = (iy + 1) / ny
            f0 = slope_pt(1, side_x, t0)
            b0 = slope_pt(-1, side_x, t0)
            f1 = slope_pt(1, side_x, t1)
            b1 = slope_pt(-1, side_x, t1)
            sh = 0.86 + 0.12 * t1
            if side_x < 0:
                roof.add_quad(b0, f0, f1, b1, GIWA_MAIN, sh)
            else:
                roof.add_quad(f0, b0, b1, f1, GIWA_MAIN, sh)

    # Triangular gable panels (합각벽) on upper left/right ends
    if upper_ridge:
        t_gab = 0.42
        for side_x in (-1, 1):
            p_f = slope_pt(1, side_x, t_gab)
            p_b = slope_pt(-1, side_x, t_gab)
            p_top = (cx + side_x * rhw, y0 + h - 0.05, cz)
            if side_x < 0:
                roof.add_tri(p_b, p_f, p_top, GABLE_WALL, 0.92)
            else:
                roof.add_tri(p_f, p_b, p_top, GABLE_WALL, 0.95)

    # Shadowed eave soffit underside (처마 밑면, cleanly below lowest eave center y0, never clipping upturned corners)
    sw, sd = hw * 0.92, hd * 0.92
    sy = y0 - 0.06
    roof.add_quad((cx + sw, sy, cz + sd), (cx - sw, sy, cz + sd), (cx - sw, sy, cz - sd), (cx + sw, sy, cz - sd), GIWA_SOFFIT, 0.95)

    # Exposed wooden rafter tails (서까래) peeking under front/back eaves
    if rafters:
        n_raf = max(5, int(w // 5.2))
        for i in range(n_raf):
            s = -0.84 + 1.68 * (i / (n_raf - 1))
            pe = slope_pt(1, s, 0.03)
            timber.slim_box(pe[0], pe[1] - 0.14, pe[2] - 0.25, 0.18, 0.14, 0.55, WOOD_DARK, 0.95, cap_top=False)

    # Molded sukiwa (수키와) tile ribs running down front & back slopes
    if ribs:
        n_ribs = max(5, int(w // 4.2))
        for i in range(n_ribs):
            s = -0.86 + 1.72 * (i / (n_ribs - 1))
            for side_z in (1, -1):
                pts = [slope_pt(side_z, s, k / ny) for k in range(ny + 1)]
                pts = [(p[0], p[1] + 0.02, p[2]) for p in pts]
                roof.ridge_strip(pts, 0.10, 0.12, GIWA_RIB, 0.98)

    # Main ridge (용마루) + white lime mortar band (양성바름) + dragon finials (취두)
    if upper_ridge:
        roof.slim_box(cx, y0 + h - 0.14, cz, rw + 1.1, 0.58, 0.72, RIDGE_MAIN, 1.0)
        roof.slim_box(cx, y0 + h + 0.06, cz, rw + 1.14, 0.16, 0.78, RIDGE_LIME, 1.0)
        roof.slim_box(cx, y0 + h + 0.42, cz, rw + 1.0, 0.22, 0.58, GIWA_RIB, 1.0)
        for sx in (-1, 1):
            fx = cx + sx * (rhw + 0.36)
            roof.slim_box(fx, y0 + h + 0.24, cz, 0.78, 0.96, 0.72, FINIAL_DARK, 1.04)

    # 4 curved hip ridges (추녀마루 / 내림마루) + japsang figurines (잡상)
    for side_z in (-1, 1):
        for side_x in (-1, 1):
            pts = [slope_pt(side_z, side_x, k / ny) for k in range(ny + 1)]
            pts = [(p[0], p[1] + 0.04, p[2]) for p in pts]
            roof.ridge_strip(pts, 0.22, 0.28, RIDGE_MAIN, 1.02)
            pf = slope_pt(side_z, side_x, 0.12)
            roof.slim_box(pf[0], pf[1] + 0.24, pf[2], 0.26, 0.36, 0.26, FINIAL_DARK, 1.05)


def add_stone_lantern(stone, em, x, y0, z, skirt_y=None):
    """Traditional Korean granite palace lantern (석등) with warm night _emissive core."""
    if skirt_y is not None and skirt_y < y0:
        stone.slim_box(x, skirt_y, z, 0.88, y0 - skirt_y, 0.88, STONE_DARK, 0.92, cap_top=False)
    stone.slim_box(x, y0, z, 0.82, 0.24, 0.82, STONE_BASE, 0.98)
    stone.cylinder(x, y0 + 0.24, z, 0.24, 0.19, 1.05, 4, STONE_LIGHT, 1.0)
    stone.slim_box(x, y0 + 1.29, z, 0.68, 0.16, 0.68, STONE_LIGHT, 1.02)
    em.slim_box(x, y0 + 1.45, z, 0.44, 0.46, 0.44, EM_LANTERN, 1.0)
    stone.slim_box(x, y0 + 1.91, z, 0.92, 0.16, 0.92, STONE_BASE, 1.0)
    stone.cylinder(x, y0 + 2.07, z, 0.48, 0.10, 0.32, 4, STONE_LIGHT, 1.03, cap_top=True)


def add_balustrade_run(stone, x0, z0, x1, z1, y0, post_step=6.0):
    """Carved granite woldae stone balustrade (돌난간: 엄지기둥 + 동자석 + 돌란대)."""
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    if L < 0.8:
        return
    n = max(1, int(round(L / post_step)))
    cx, cz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
    if abs(dx) >= abs(dz):
        stone.slim_box(cx, y0 + 0.00, cz, L, 0.18, 0.34, STONE_BASE, 0.98)
        stone.slim_box(cx, y0 + 0.62, cz, L, 0.18, 0.26, STONE_LIGHT, 1.04)
    else:
        stone.slim_box(cx, y0 + 0.00, cz, 0.34, 0.18, L, STONE_BASE, 0.98)
        stone.slim_box(cx, y0 + 0.62, cz, 0.26, 0.18, L, STONE_LIGHT, 1.04)
    for i in range(n + 1):
        t = i / n
        px, pz = x0 + dx * t, z0 + dz * t
        is_end = (i == 0 or i == n)
        pw = 0.42 if is_end else 0.26
        ph = 1.05 if is_end else 0.78
        stone.slim_box(px, y0, pz, pw, ph, pw, STONE_LIGHT if is_end else STONE_BASE, 1.02)
        if is_end:
            stone.cylinder(px, y0 + ph, pz, 0.16, 0.06, 0.22, 4, STONE_RAMP, 1.06, cap_top=True)


def build_sungjeongmun(stone, timber, roof, em):
    """숭정문 (Sungjeongmun Front Gate) at OSM c_-2_-1 #8 (gx=-3.55, gz=+36.1, fits strictly inside -13.3..+6.2)."""
    gx, gz = -3.55, 36.1
    y_floor = -0.96
    y_skirt = -3.60

    stone.box(gx, y_skirt, gz, 10.8, y_floor - y_skirt, 11.6, STONE_PAVE, 0.96)
    stone.box(gx, y_floor, gz, 3.6, 0.05, 12.0, STONE_PATH, 1.03)
    stone.box(gx, y_skirt, gz + 6.8, 12.0, (y_floor - 0.08) - y_skirt, 2.2, STONE_PAVE, 0.94)
    stone.box(gx, y_skirt, gz - 6.8, 12.0, (y_floor - 0.05) - y_skirt, 2.2, STONE_PAVE, 0.95)

    y_wing = -0.22
    for side in (-1, 1):
        wx = gx + side * 7.2
        stone.box(wx, y_skirt, gz, 3.8, y_wing - y_skirt, 11.2, STONE_BASE, 0.96)
        stone.box(wx, y_wing - 0.16, gz, 4.0, 0.18, 11.4, STONE_LIGHT, 1.04)

    col_xs = [gx - 8.2, gx - 5.3, gx - 1.8, gx + 1.8, gx + 5.3, gx + 8.2]
    col_zs = [gz - 4.0, gz, gz + 4.0]
    y_eave = y_floor + 4.40

    for ci, cx in enumerate(col_xs):
        is_wing = (ci == 0 or ci == 5)
        cy0 = y_wing if is_wing else y_floor
        for cz in col_zs:
            stone.slim_box(cx, cy0 - 0.02, cz, 0.72, 0.24, 0.72, STONE_LIGHT, 1.02, cap_top=False)
            timber.cylinder(cx, cy0 + 0.22, cz, 0.29, 0.25, y_eave - (cy0 + 0.22), 6, RED_COL, 1.0)

    for side in (-1, 1):
        wx = gx + side * 6.75
        stone.box(wx, y_wing, gz, 2.8, 1.25, 7.8, STONE_BASE, 0.94, cap_top=False)
        timber.box(wx, y_wing + 1.25, gz, 2.6, 2.25, 7.6, WALL_PLASTER, 0.98, cap_top=False)
        timber.slim_box(wx, y_wing + 3.40, gz, 2.9, 0.30, 8.0, RED_DARK, 0.96, cap_top=False)
        px = gx + side * 4.95
        timber.slim_box(px, y_floor + 0.05, gz - 1.6, 0.18, 3.10, 2.6, RED_COL, 0.92)

    timber.slim_box(gx, y_floor + 3.22, gz, 10.8, 0.28, 0.42, RED_DARK, 0.98)
    for lx_bay in (gx - 3.55, gx, gx + 3.55):
        for k in (-1, 0, 1):
            timber.slim_box(lx_bay + k * 0.75, y_floor + 3.48, gz, 0.12, 0.62, 0.12, RED_COL, 1.02, cap_top=False)
    for cx in col_xs[1:5]:
        timber.slim_box(cx, y_floor + 3.75, gz, 0.34, 0.36, 8.2, RED_DARK, 0.95, cap_top=False)

    timber.slim_box(gx, y_eave - 0.72, gz + 4.35, 2.90, 1.16, 0.18, DAN_GOLD, 1.05)
    timber.slim_box(gx, y_eave - 0.60, gz + 4.43, 2.48, 0.86, 0.10, PLAQUE_INK, 1.0)

    build_paljak_roof(roof, timber, gx, y_eave + 0.78, gz, w=18.8, d=13.2, h=4.25, nx=5, ny=3, ribs=True, upper_ridge=True)

    # Warm golden night eaves & gatehouse uplighting (clearly visible from oblique palace approach)
    em.slim_box(gx, y_eave - 0.22, gz + 4.65, 14.8, 0.22, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_eave - 0.22, gz - 4.65, 14.8, 0.22, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_floor + 3.16, gz + 3.85, 9.8, 0.16, 0.22, EM_LANTERN, 1.0)
    em.slim_box(gx, y_floor + 3.16, gz + 0.00, 3.2, 0.16, 1.2, EM_LANTERN, 1.0)
    for side in (-1, 1):
        add_stone_lantern(stone, em, gx + side * 6.0, y_floor - 0.04, gz + 6.7, skirt_y=y_skirt)


def build_courtyard(stone):
    """Royal Courtyard Flagstones (조정 박석), Raised Royal Path (어도), and 5 Pairs of Rank Stones (품계석)."""
    stations = [
        (-7.2,  0.40, -2.15),
        (-2.0,  0.43, -2.30),
        ( 3.5,  0.14, -2.48),
        (10.0, -0.32, -2.68),
        (16.5, -0.77, -2.88),
        (23.0, -.96, -3.08),
        (29.2, -1.00, -3.28),
    ]
    cw = 22.0
    pw = 5.0

    for i in range(len(stations) - 1):
        z0, y0, x0 = stations[i]
        z1, y1, x1 = stations[i + 1]
        a0 = (x0 - cw * 0.5, y0, z0)
        a1 = (x0 + cw * 0.5, y0, z0)
        b1 = (x1 + cw * 0.5, y1, z1)
        b0 = (x1 - cw * 0.5, y1, z1)
        stone.add_quad(b0, b1, a1, a0, STONE_PAVE, 0.96 + 0.04 * (i % 2))
        stone.add_quad((a0[0], y0 - 0.9, z0), (b0[0], y1 - 0.9, z1), b0, a0, STONE_DARK, 0.88)
        stone.add_quad((b1[0], y1 - 0.9, z1), (a1[0], y0 - 0.9, z0), a1, b1, STONE_DARK, 0.90)

        ry0, ry1 = y0 + 0.07, y1 + 0.07
        r0 = (x0 - pw * 0.5, ry0, z0)
        r1 = (x0 + pw * 0.5, ry0, z0)
        q1 = (x1 + pw * 0.5, ry1, z1)
        q0 = (x1 - pw * 0.5, ry1, z1)
        stone.add_quad(q0, q1, r1, r0, STONE_PATH, 1.02)
        for s in (-1, 1):
            cx0 = x0 + s * (pw * 0.5 + 0.22)
            cx1 = x1 + s * (pw * 0.5 + 0.22)
            stone.add_quad((cx1 - 0.16, ry1 + 0.02, z1), (cx1 + 0.16, ry1 + 0.02, z1),
                           (cx0 + 0.16, ry0 + 0.02, z0), (cx0 - 0.16, ry0 + 0.02, z0), STONE_LIGHT, 1.04)

    def interp_station(z):
        for i in range(len(stations) - 1):
            z0, y0, x0 = stations[i]
            z1, y1, x1 = stations[i + 1]
            if z0 <= z <= z1:
                t = (z - z0) / (z1 - z0)
                return x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        return -2.5, 0.0

    for lz in (-3.0, 3.0, 9.0, 15.0, 21.0):
        ax, ay = interp_station(lz)
        for side in (-1, 1):
            rx = ax + side * 4.9
            stone.slim_box(rx, ay - 0.25, lz, 0.62, 0.38, 0.42, STONE_BASE, 0.96)
            stone.slim_box(rx, ay + 0.13, lz, 0.36, 0.82, 0.18, STONE_LIGHT, 1.05)


def build_sungjeongjeon(stone, timber, roof, em):
    """숭정전 (Sungjeongjeon Throne Hall) at OSM c_-2_-2 #224 (sx=-2.1, sz=-21.3, w~26.6m, d~21.2m)."""
    sx, sz = -2.1, -21.3
    y_skirt = -3.20
    y_w1    =  0.85
    y_w2    =  2.10

    w1, d1 = 26.8, 21.6
    stone.box(sx, y_skirt, sz, w1, y_w1 - y_skirt, d1, STONE_BASE, 0.97)
    stone.box(sx, y_w1 - 0.22, sz, w1 + 0.55, 0.24, d1 + 0.55, STONE_LIGHT, 1.05)
    stone.box(sx, y_skirt, sz, w1 + 0.40, 1.80, d1 + 0.40, STONE_DARK, 0.92, cap_top=False)

    w2, d2 = 22.8, 17.6
    stone.box(sx, y_w1, sz, w2, y_w2 - y_w1, d2, STONE_BASE, 0.99)
    stone.box(sx, y_w2 - 0.20, sz, w2 + 0.50, 0.22, d2 + 0.50, STONE_LIGHT, 1.06)

    hw1, hd1 = w1 * 0.5 - 0.32, d1 * 0.5 - 0.32
    add_balustrade_run(stone, sx - hw1, sz + hd1, sx - 3.6, sz + hd1, y_w1, 5.2)
    add_balustrade_run(stone, sx + 3.6, sz + hd1, sx + hw1, sz + hd1, y_w1, 5.2)
    add_balustrade_run(stone, sx - hw1, sz - hd1, sx + hw1, sz - hd1, y_w1, 9.0)
    add_balustrade_run(stone, sx - hw1, sz - hd1, sx - hw1, sz + hd1, y_w1, 7.2)
    add_balustrade_run(stone, sx + hw1, sz - hd1, sx + hw1, sz + hd1, y_w1, 7.2)

    hw2, hd2 = w2 * 0.5 - 0.30, d2 * 0.5 - 0.30
    add_balustrade_run(stone, sx - hw2, sz + hd2, sx - 3.2, sz + hd2, y_w2, 4.8)
    add_balustrade_run(stone, sx + 3.2, sz + hd2, sx + hw2, sz + hd2, y_w2, 4.8)
    add_balustrade_run(stone, sx - hw2, sz - hd2, sx + hw2, sz - hd2, y_w2, 8.0)
    add_balustrade_run(stone, sx - hw2, sz - hd2, sx - hw2, sz + hd2, y_w2, 6.4)
    add_balustrade_run(stone, sx + hw2, sz - hd2, sx + hw2, sz + hd2, y_w2, 6.4)

    def add_royal_flight(z_top, z_bot, y_top, y_bot, w_total, w_ramp, steps):
        dz = (z_bot - z_top) / steps
        dy = (y_top - y_bot) / steps
        for i in range(steps):
            sy = y_top - (i + 1) * dy
            zc = z_top + (i + 0.5) * dz
            stone.slim_box(sx, y_bot - 1.2, zc, w_total, sy - (y_bot - 1.2), dz + 0.03,
                           STONE_LIGHT if i % 2 == 0 else STONE_BASE, 1.02)
        hr = w_ramp * 0.5
        p0 = (sx - hr, y_top + 0.04, z_top)
        p1 = (sx + hr, y_top + 0.04, z_top)
        p2 = (sx + hr, y_bot + 0.08, z_bot)
        p3 = (sx - hr, y_bot + 0.08, z_bot)
        stone.add_quad(p3, p2, p1, p0, STONE_RAMP, 1.07)
        for side in (-1, 1):
            cx_w = sx + side * (w_total * 0.5 + 0.28)
            for k in range(2):
                t0, t1 = k / 2.0, (k + 1) / 2.0
                z_mid = z_top + (z_bot - z_top) * ((t0 + t1) * 0.5)
                y_ch = y_top - (y_top - y_bot) * (t0 * 0.72) + 0.42
                stone.slim_box(cx_w, y_bot - 1.2, z_mid, 0.56, y_ch - (y_bot - 1.2), (z_bot - z_top) / 2.0 + 0.04, STONE_LIGHT, 1.03)
            cx_r = sx + side * (hr + 0.14)
            stone.beam((cx_r, y_top + 0.10, z_top), (cx_r, y_bot + 0.12, z_bot), 0.14, STONE_LIGHT, 1.05)

    add_royal_flight(sz + 8.6, sz + 11.1, y_w2, y_w1, 6.0, 2.2, 4)
    add_royal_flight(sz + 10.7, sz + 14.1, y_w1, 0.05, 6.8, 2.4, 4)

    for side in (-1, 1):
        dx = sx + side * 6.8
        dz = sz + 7.6
        stone.slim_box(dx, y_w2, dz, 1.05, 0.35, 1.05, STONE_LIGHT, 1.03)
        timber.cylinder(dx, y_w2 + 0.35, dz, 0.36, 0.54, 0.58, 6, BRONZE_DARK, 1.0, cap_top=True)

    c1x = [sx - 9.4, sx - 5.9, sx - 2.2, sx + 2.2, sx + 5.9, sx + 9.4]
    c1z = [sz - 6.8, sz - 3.6, sz, sz + 3.6, sz + 6.8]
    y_eave1 = y_w2 + 4.65

    for ix, cx in enumerate(c1x):
        for iz, cz in enumerate(c1z):
            if 0 < ix < 5 and 0 < iz < 4:
                continue
            stone.slim_box(cx, y_w2 - 0.02, cz, 0.78, 0.28, 0.78, STONE_LIGHT, 1.03, cap_top=False)
            timber.cylinder(cx, y_w2 + 0.26, cz, 0.31, 0.27, y_eave1 - (y_w2 + 0.26), 6, RED_COL, 1.0)

    core_w, core_d = 17.8, 12.6
    stone.box(sx, y_w2, sz, core_w, 1.35, core_d, STONE_BASE, 0.94, cap_top=False)
    timber.box(sx, y_w2 + 1.35, sz, core_w - 0.1, 3.25, core_d - 0.1, WALL_PLASTER, 0.98, cap_top=False)

    # Front (+Z) 5 bays: timber lattice folding doors (분합문) + hanji upper transoms (교창)
    z_front = sz + core_d * 0.5 + 0.05
    for i in range(5):
        bx0, bx1 = c1x[i] + 0.32, c1x[i + 1] - 0.32
        bw = bx1 - bx0
        bm_x = (bx0 + bx1) * 0.5
        timber.slim_box(bm_x, y_w2 + 0.12, z_front, bw, 3.65, 0.18, WOOD_DOOR, 0.96, cap_top=False)
        timber.slim_box(bm_x, y_w2 + 0.18, z_front + 0.08, bw - 0.24, 1.05, 0.08, WOOD_DARK, 0.94, cap_top=False)
        timber.slim_box(bm_x, y_w2 + 1.32, z_front + 0.08, bw - 0.24, 2.25, 0.06, WALL_HANJI, 1.02, cap_top=False)
        em.slim_box(bm_x, y_w2 + 1.48, z_front + 0.10, bw - 0.44, 1.92, 0.04, EM_WINDOW, 0.92, cap_top=False)
        timber.slim_box(bm_x, y_w2 + 0.18, z_front + 0.13, 0.11, 3.45, 0.08, WOOD_DOOR, 1.0, cap_top=False)
        for my in (y_w2 + 1.30, y_w2 + 2.42):
            timber.slim_box(bm_x, my, z_front + 0.13, bw - 0.16, 0.10, 0.08, WOOD_DOOR, 1.0, cap_top=False)

    for side in (-1, 1):
        wx = sx + side * (core_w * 0.5 + 0.04)
        for j in range(1, 3):
            wz = (c1z[j] + c1z[j + 1]) * 0.5
            timber.slim_box(wx, y_w2 + 1.65, wz, 0.14, 1.85, 2.4, WOOD_DOOR, 0.96, cap_top=False)
            timber.slim_box(wx + side * 0.05, y_w2 + 1.78, wz, 0.06, 1.55, 2.1, WALL_HANJI, 1.0, cap_top=False)

    # Five by four bays, one paljak roof. AKS, E0032098.
    # Estimated joinery; the tablet projects beyond the lintel.
    for x in c1x:
        for side in (-1, 1):
            for j in range(3):
                timber.slim_box(x, y_eave1-.51+j*.23, sz+side*(6.94+.20*j),
                                .54+j*.17,.24,.68+.19*j,[DAN_TEAL,RED_COL,DAN_GREEN][j])
    for i in range(5):
        left, right = c1x[i]+.54, c1x[i+1]-.54
        for j in range(1,12):
            timber.slim_box(left+(right-left)*j/12, y_w2+1.48,z_front+.15,
                            .033,1.92,.04,WOOD_DOOR)
        for j in range(1,8):
            timber.slim_box((left+right)/2,y_w2+1.48+j*.24,z_front+.15,
                            right-left,.036,.04,WOOD_DOOR)
    timber.slim_box(sx,y_eave1-.95,sz+7.84,3.45,1.42,.20,DAN_GOLD,1.06)
    timber.slim_box(sx,y_eave1-.80,sz+7.95,2.95,1.06,.10,PLAQUE_INK)
    build_paljak_roof(roof,timber,sx,y_eave1+.78,sz,w=24.6,d=19.4,h=5.65,
                      nx=5,ny=4,ribs=True,upper_ridge=True)

    # 8) Warm Night _emissive Eaves, Woldae & Courtyard Lantern Lighting
    em.slim_box(sx, y_eave1 - 0.18, sz + 7.65, 19.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(sx, y_eave1 - 0.18, sz - 7.65, 19.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(sx, y_w1 - 0.04, sz + d1 * 0.5 + 0.30, w1 - 1.2, 0.16, 0.20, EM_WARM, 0.95)
    em.slim_box(sx, y_w2 - 0.04, sz + d2 * 0.5 + 0.28, w2 - 1.2, 0.16, 0.20, EM_WARM, 0.95)
    for side in (-1, 1):
        add_stone_lantern(stone, em, sx + side * 4.8, 0.10, sz + 14.3, skirt_y=-1.2)


def build_rear_courts(stone, timber, roof):
    """Approximate OSM footprints in c_-2_-2, relative to the hall axis.
    Heights sampled from the game DEM. Preserve the central and west passages.
    """
    # Jajeongjeon and Taeryeongjeon. Dimensions include the eaves.
    for x,z,y,w,d in [(-1,-61,-.25,19,14),(-46.75,-55.2,2.85,19,12)]:
        stone.box(x,y-4,z,w,4.48,d,STONE_BASE)
        for i in range(4):
            stone.box(x,y-2,z+d/2+.2+.39*i,4.6,2.36-i*.18,.4,STONE_LIGHT)
        timber.box(x,y+.48,z,w-4,3.65,d-4,WALL_PLASTER)
        for side in [-1,1]:
            front=z+side*(d/2-1.85)
            for i in range(4):
                u=x-7.5+5*i
                timber.cylinder(u,y+.48,front,.23,.19,3.9,8,RED_COL)
                if i==3: continue
                timber.slim_box(u+2.5,y+.54,front,4.5,3.48,.17,WOOD_DOOR)
                timber.slim_box(u+2.5,y+1.42,front+side*.10,4.24,2.26,.07,WALL_HANJI)
                for j in range(1,16):
                    timber.slim_box(u+.38+4.24*j/16,y+1.42,front+side*.15,.048,2.28,.05,WOOD_DOOR)
                for j in range(1,7):
                    timber.slim_box(u+2.5,y+1.42+2.26*j/7,front+side*.15,4.26,.045,.05,WOOD_DOOR)
        build_paljak_roof(roof,timber,x,y+4.54,z,w=w,d=d,h=3.6,nx=6,ny=4)

    # Open-front galleries, split at portals. The pitched planes and
    # column grid use the same spans as the wall collision strips.
    def gallery(x,z,end,along_z,level):
        length=end-(z if along_z else x)
        def point(u,v,h):
            return (x-v,level+h,z+u) if along_z else (x+u,level+h,z+v)
        def beam(u,v,h,w,d,dy,col):
            a,b,c=point(u,v,h)
            timber.box(a,b,c,d if along_z else w,dy,w if along_z else d,col)
        for side in [-1,1]:
            beam(length/2,side*2.45,3.25,length,.28,.38,DAN_GREEN)
            beam(length/2,side*2.45,3.59,length,.31,.09,DAN_GOLD)
            n=max(2,round(length/3.3))
            for i in range(n+1):
                a,b,c=point(length*i/n,side*2.45,-3.6)
                timber.cylinder(a,b,c,.175,.15,6.9,7,RED_COL)
            for j in range(4):
                v0,v1=side*.99*j,side*.99*(j+1)
                h0,h1=3.51+.12*(4-j)**2,3.51+.12*(3-j)**2
                q=[point(-.3,v0,h0),point(-.3,v1,h1),point(length+.3,v1,h1),point(length+.3,v0,h0)]
                if side<0:q.reverse()
                roof.add_quad(*q,0x35404b,.95+j*.035)
                roof.add_quad(*q[::-1],WOOD_DARK)
            beam(length/2,side*3.9,3.36,length+.6,.23,.19,0x28303c)
        beam(length/2,0,5.4,length+.9,.38,.24,RIDGE_MAIN)

    for x,y in [(-30.65,-.15),(29.6,-.32)]:
        gallery(x,-42,36,True,y)
    for a,b,z,y in [(-34,-12.8,36,-.9),(6,33,36,-.6),(-34,-12,-42,.1),
                    (-4,33,-42,.1),(-57,-51,-28.5,1),(-46,-40.7,-28.5,1)]:
        gallery(a,z,b,False,y)
    # Jajeongmun links the two courtyards.
    for x in (-15,-10.8,-5.2,-1):
        for z in (-45,-39):
            timber.cylinder(x,-2.8,z,.24,.21,6.6,8,RED_COL)
    build_paljak_roof(roof,timber,-8,4.1,-42,w=17.4,d=11,h=3.2,nx=5,ny=3)




def build_outer_gate(stone, timber, roof, em):
    # OSM 196071778, current relocated Heunghwamun. A shallow
    # threshold follows the local terrain at the three openings.
    gx, gz, y = 1.9, 231.1, -3.30
    stone.box(gx,-5.5,gz,17.4,2.2,10.8,STONE_BASE)
    for side in (-1,1):
        for i in range(5):
            stone.box(gx,-5.6,gz+side*(5.6+.4*i),12.,2.16-.16*i,.41,STONE_LIGHT)
    for dx in (-8.2,-5.4,-1.9,1.9,5.4,8.2):
        for dz in (-4.1,0,4.1):
            stone.box(gx+dx,y,gz+dz,.77,.30,.77,STONE_LIGHT)
            timber.cylinder(gx+dx,y+.3,gz+dz,.31,.27,4.3,10,RED_COL)
        timber.box(gx+dx,y+4.4,gz,.39,.38,9.3,DAN_GREEN)
    for side in (-1,1):
        timber.box(gx+side*6.8,y,gz,2.8,4.48,7.9,WALL_PLASTER)
    for u in (-5.17,-2.14,-1.66,1.66,2.14,5.17):
        timber.box(gx+u,y+.1,gz-1.1,.15,3.4,2.1,RED_COL)
        for h in (.6,1.8,3.1):
            timber.box(gx+u,y+h,gz-1.1,.19,.07,2.1,WOOD_DARK)
    timber.box(gx,y+3.62,gz,11.2,.55,.46,RED_DARK)
    timber.box(gx,y+3.83,gz+4.60,3.05,1.18,.20,DAN_GOLD)
    timber.box(gx,y+3.94,gz+4.71,2.72,.96,.12,PLAQUE_INK)
    build_paljak_roof(roof,timber,gx,y+5.36,gz,w=20.8,d=14.6,h=4.4,nx=6,ny=4)
    em.slim_box(gx,y+4.42,gz+5.1,15,.12,.16,EM_WARM)


def build_geumcheon(stone):
    # OSM 768444112. Today's bridge is east of the relocated gate.
    # Local offsets, fitted to the DEM. Only the central stone span
    # is detailed. The two longer abutments taper into the plaza.
    def pos(u,z,h):
        return (193.9+.862*u-.507*z,-7.42-.046*u+h,241.6+.507*u+.862*z)
    for i in range(-21,21):
        for j in range(-4,4):
            shade=.92+((j*11+i*3)%7)*.018
            stone.add_quad(pos(i,2*j,0),pos(i,2*j+2,0),pos(i+1,2*j+2,0),
                           pos(i+1,2*j,0),STONE_PAVE,shade)
        for side in (-1,1):
            z=side*8
            q=[pos(i,z,0),pos(i+1,z,0),pos(i+1,z,-1.4),pos(i,z,-1.4)]
            stone.add_quad(*(q if side<0 else q[::-1]),STONE_BASE)
    for side in (-1,1):
        z=side*7.65
        for i in range(-10,11,2):
            x,y,v=pos(i,z,0)
            stone.cylinder(x,y,v,.20,.18,.85,8,STONE_LIGHT)
            stone.cylinder(x,y+.85,v,.24,.10,.16,8,STONE_LIGHT,cap_top=True)
        for i in range(-10,10,2):
            stone.ridge_strip([pos(i,z,.57),pos(i+2,z,.57)],.1,.14,STONE_LIGHT,1.02)




def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone  = BucketBuilder("Stone_Granite",    roughness=0.86, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.68, metallic=0.05)
    roof   = BucketBuilder("Roof_Giwa",        roughness=0.78, metallic=0.06)
    em     = BucketBuilder("Night_Emissive",   roughness=0.35, metallic=0.05,
                           emissive_rgb=(1.0, 0.78, 0.44), emissive_strength=1.65)

    build_sungjeongmun(stone, timber, roof, em)
    build_outer_gate(stone,timber,roof,em)
    build_geumcheon(stone)
    build_courtyard(stone)
    build_rear_courts(stone,timber,roof)
    build_sungjeongjeon(stone, timber, roof, em)

    objs = [b.to_object() for b in (stone, timber, roof, em)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[gyeonghuigung] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[gyeonghuigung] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
