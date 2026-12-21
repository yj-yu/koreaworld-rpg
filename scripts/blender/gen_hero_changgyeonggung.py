"""
scripts/blender/gen_hero_changgyeonggung.py, Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A27 Changgyeonggung Palace Complex (창경궁 홍화문, 명정문, 명정전, Jongno-gu Waryong-dong, 37.578813, 126.995621)
Zero-JS GLB Hero Asset (`public/models/heroes/changgyeonggung.glb`) loaded via A25 GLTFLoader pipeline.

Architecture (local Three.js frame rotated by ry = +1.63880 rad, local +Z facing East along royal axis;
matches OSM footprints c_2_-3 #2 Myeongjeongjeon, c_3_-3 #5 Myeongjeongmun, c_3_-3 #0 Honghwamun):
  - Honghwamun Main Gate (홍화문, Treasure No. 384, center lx=+0.45, lz=+65.3, HDEM dy=-4.60m):
      Iconic 2-story east-facing wooden palace gate, granite stylobate with -2.8m slope skirt (y=-7.40m),
      walkable 3-bay central passage, 4x3 lower red dancheong columns on granite plinths, swung-open palace doors,
      lower sweeping eave roof, recessed upper 3x2 pavilion with wooden balustrades (계자난간) & gold-framed royal
      ink plaque (no text), upper sweeping paljak-jibung (팔작지붕) giwa roof with dragon finials & night uplighting.
  - Okcheongyo Stone Bridge & Processional Path (옥천교, 어도, lz=+18..+58):
      HDEM-hugging granite processional walkway descending from Myeongjeongmun to Honghwamun, featuring the twin-arch
      granite Okcheongyo royal bridge (National Treasure No. 386) with carved balustrades & lotus posts.
  - Myeongjeongmun Inner Gate (명정문, Treasure No. 385, center lx=-0.9, lz=+9.4, HDEM dy=-0.82m):
      Granite plinth with slope skirt, walkable 3-bay central passage, red columns, swung-open doors,
      dancheong bracketry, blank gold-framed ink plaque, sweeping paljak-jibung roof & warm night eaves lighting.
  - Myeongjeongjeon Royal Courtyard (조정, 어도, 품계석, lz=-53..+2, HDEM dy=+0.24..+0.40m):
      HDEM-hugging granite flagstones (박석), raised central royal walkway (어도) with curbstones,
      and 6 pairs of carved granite court rank stones (품계석).
  - Myeongjeongjeon Throne Hall (명정전, National Treasure No. 226, center lx=-0.4, lz=-65.3, HDEM dy=+0.88m):
      Korea's oldest surviving Joseon throne hall: 2-tier honed granite woldae (하월대 y=+1.75m, 상월대 y=+2.85m,
      skirt y=-1.80m), central royal staircase (어계) with carved phoenix ramp (답도), twin bronze cauldrons (드므),
      single-story 5x3-bay red-column hall with lattice folding doors (분합문), warm hanji transoms, blank gold-framed
      ink plaque, grand sweeping paljak-jibung giwa roof with sukiwa ribs & finials, and warm night uplighting.

4 merged PBR meshes (4 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Granite    (roughness 0.86, metallic 0.02, non-emissive)
  2. Timber_Dancheong (roughness 0.68, metallic 0.05, non-emissive)
  3. Roof_Giwa        (roughness 0.78, metallic 0.06, non-emissive)
  4. Night_Emissive   (roughness 0.35, metallic 0.05, warm golden emissive modulated by A25 TOD)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_changgyeonggung.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "changgyeonggung.glb")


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
STREAM_BED   = 0x6f7572  # Shadowed stone channel under Okcheongyo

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
        """8-vertex shared box for compact decorative posts, mullions, rafters & brackets."""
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


def build_paljak_roof(roof, timber, cx, y0, cz, w, d, h, *, nx=4, ny=3, ribs=True, upper_ridge=True, rafters=True):
    """Curved Korean paljak-jibung (팔작지붕) with smooth catenary sag, upturned corners, sukiwa ribs & dancheong frieze."""
    hw, hd = w * 0.5, d * 0.5
    rw = max(2.4, w * 0.48)
    rhw = rw * 0.5
    lift = min(1.45, max(0.45, h * 0.27))

    # 3-tier dancheong bracket frieze (창방 / 평방 / 다포 공포)
    timber.slim_box(cx, y0 - 0.80, cz, w * 0.78, 0.28, d * 0.74, RED_DARK, cap_top=False)
    timber.slim_box(cx, y0 - 0.52, cz, w * 0.83, 0.34, d * 0.79, DAN_GREEN, cap_top=False)
    timber.slim_box(cx, y0 - 0.18, cz, w * 0.87, 0.18, d * 0.83, DAN_GOLD, cap_top=False)
    n_br = max(3, int(w // 6.8))
    for i in range(n_br):
        bx = cx - w * 0.38 + (w * 0.76) * (i / (n_br - 1))
        for sz in (-1, 1):
            timber.slim_box(bx, y0 - 0.54, cz + sz * d * 0.405, 0.44, 0.42, 0.34,
                            DAN_TEAL if i % 2 else DAN_GOLD, cap_top=False)

    def slope_pt(side_z, s, t):
        eave_x = s * hw
        ridge_x = s * rhw
        lx = cx + eave_x + (ridge_x - eave_x) * t
        eave_z = side_z * hd * (0.955 + 0.045 * s * s)
        lz = cz + eave_z * (1.0 - t)
        corner_lift = lift * (abs(s) ** 2.15) * (1.0 - t)
        sag = (t ** 1.58) * h
        return (lx, y0 + sag + corner_lift, lz)

    # Front (+Z) & Back (-Z) curved giwa tile slopes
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
            t0, t1 = iy / ny, (iy + 1) / ny
            f0, b0 = slope_pt(1, side_x, t0), slope_pt(-1, side_x, t0)
            f1, b1 = slope_pt(1, side_x, t1), slope_pt(-1, side_x, t1)
            sh = 0.86 + 0.12 * t1
            if side_x < 0:
                roof.add_quad(b0, f0, f1, b1, GIWA_MAIN, sh)
            else:
                roof.add_quad(f0, b0, b1, f1, GIWA_MAIN, sh)

    # Triangular gable panels (합각벽)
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

    # Shadowed eave soffit underside
    sw, sd = hw * 0.92, hd * 0.92
    sy = y0 - 0.06
    roof.add_quad((cx + sw, sy, cz + sd), (cx - sw, sy, cz + sd),
                  (cx - sw, sy, cz - sd), (cx + sw, sy, cz - sd), GIWA_SOFFIT, 0.95)

    # Exposed wooden rafter tails (서까래)
    if rafters:
        n_raf = max(4, int(w // 7.5))
        for i in range(n_raf):
            s = -0.82 + 1.64 * (i / (n_raf - 1))
            pe = slope_pt(1, s, 0.03)
            timber.slim_box(pe[0], pe[1] - 0.14, pe[2] - 0.24, 0.18, 0.14, 0.52, WOOD_DARK, 0.95, cap_top=False)

    # Molded sukiwa (수키와) tile ribs
    if ribs:
        n_ribs = max(4, int(w // 6.2))
        for i in range(n_ribs):
            s = -0.84 + 1.68 * (i / (n_ribs - 1))
            for side_z in (1, -1):
                pts = [(p[0], p[1] + 0.02, p[2]) for p in (slope_pt(side_z, s, k / ny) for k in range(ny + 1))]
                roof.ridge_strip(pts, 0.10, 0.12, GIWA_RIB, 0.98)

    # Main ridge (용마루) + white lime mortar band (양성바름) + dragon finials (취두)
    if upper_ridge:
        roof.slim_box(cx, y0 + h - 0.14, cz, rw + 1.1, 0.56, 0.70, RIDGE_MAIN, 1.0)
        roof.slim_box(cx, y0 + h + 0.06, cz, rw + 1.14, 0.16, 0.76, RIDGE_LIME, 1.0)
        roof.slim_box(cx, y0 + h + 0.40, cz, rw + 1.0, 0.20, 0.56, GIWA_RIB, 1.0)
        for sx in (-1, 1):
            fx = cx + sx * (rhw + 0.36)
            roof.slim_box(fx, y0 + h + 0.22, cz, 0.76, 0.92, 0.70, FINIAL_DARK, 1.04)

    # 4 curved hip ridges (추녀마루) + japsang figurines (잡상)
    for side_z in (-1, 1):
        for side_x in (-1, 1):
            pts = [(p[0], p[1] + 0.04, p[2]) for p in (slope_pt(side_z, side_x, k / ny) for k in range(ny + 1))]
            roof.ridge_strip(pts, 0.22, 0.26, RIDGE_MAIN, 1.02)
            pf = slope_pt(side_z, side_x, 0.12)
            roof.slim_box(pf[0], pf[1] + 0.22, pf[2], 0.24, 0.34, 0.24, FINIAL_DARK, 1.05)


def add_stone_lantern(stone, em, x, y0, z, skirt_y=None):
    if skirt_y is not None and skirt_y < y0:
        stone.slim_box(x, skirt_y, z, 0.84, y0 - skirt_y, 0.84, STONE_DARK, 0.92, cap_top=False)
    stone.slim_box(x, y0, z, 0.80, 0.22, 0.80, STONE_BASE, 0.98)
    stone.slim_box(x, y0 + 0.22, z, 0.36, 1.02, 0.36, STONE_LIGHT, 1.0, cap_top=False)
    stone.slim_box(x, y0 + 1.24, z, 0.66, 0.16, 0.66, STONE_LIGHT, 1.02)
    em.slim_box(x, y0 + 1.40, z, 0.44, 0.46, 0.44, EM_LANTERN, 1.0, cap_top=False)
    stone.slim_box(x, y0 + 1.86, z, 0.90, 0.20, 0.90, STONE_BASE, 1.0)
    stone.slim_box(x, y0 + 2.06, z, 0.46, 0.22, 0.46, STONE_LIGHT, 1.03)


def add_balustrade_run(stone, x0, z0, x1, z1, y0, post_step=5.5):
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    if L < 0.8:
        return
    n = max(1, int(round(L / post_step)))
    cx, cz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
    if abs(dx) >= abs(dz):
        stone.slim_box(cx, y0, cz, L, 0.18, 0.32, STONE_BASE, 0.98)
        stone.slim_box(cx, y0 + 0.60, cz, L, 0.18, 0.26, STONE_LIGHT, 1.04)
    else:
        stone.slim_box(cx, y0, cz, 0.32, 0.18, L, STONE_BASE, 0.98)
        stone.slim_box(cx, y0 + 0.60, cz, 0.26, 0.18, L, STONE_LIGHT, 1.04)
    for i in range(n + 1):
        t = i / n
        px, pz = x0 + dx * t, z0 + dz * t
        is_end = (i == 0 or i == n)
        pw = 0.40 if is_end else 0.25
        ph = 1.02 if is_end else 0.76
        stone.slim_box(px, y0, pz, pw, ph, pw, STONE_LIGHT if is_end else STONE_BASE, 1.02)
        if is_end:
            stone.cylinder(px, y0 + ph, pz, 0.15, 0.05, 0.20, 4, STONE_RAMP, 1.06, cap_top=True)


def build_honghwamun(stone, timber, roof, em):
    """홍화문 (Honghwamun 2-Story Main East Gate, Treasure No. 384) at OSM c_3_-3 #0 (gx=+0.45, gz=+65.3)."""
    gx, gz = 0.45, 65.3
    y_floor = -4.45   # Matches HDEM -4.54m (east) / -4.60m (center)
    y_skirt = -7.40   # Deep -2.8m slope skirt for zero floating on Changgyeonggung-ro edge
    y_wing  = -3.72

    # Central walkable 3-bay stone stylobate floor + raised royal middle path (어도) + east/west aprons
    stone.slim_box(gx, y_skirt, gz, 11.4, y_floor - y_skirt, 12.6, STONE_PAVE, 0.96)
    stone.slim_box(gx, y_floor, gz, 3.8, 0.06, 13.0, STONE_PATH, 1.03)
    stone.slim_box(gx, y_skirt, gz + 7.2, 12.8, (y_floor - 0.10) - y_skirt, 2.2, STONE_PAVE, 0.94)
    stone.slim_box(gx, y_skirt, gz - 7.0, 12.8, (y_floor + 0.25) - y_skirt, 2.2, STONE_PAVE, 0.95)

    # Flanking granite side-wing stylobates (left/south & right/north of central 3-bay passage)
    for side in (-1, 1):
        wx = gx + side * 7.55
        stone.slim_box(wx, y_skirt, gz, 3.9, y_wing - y_skirt, 12.2, STONE_BASE, 0.96)
        stone.slim_box(wx, y_wing - 0.16, gz, 4.1, 0.18, 12.4, STONE_LIGHT, 1.04)

    # Lower story columns: 6 x 3 (outer wings + 3 open central bays: center royal bay 4.2m + two side bays 3.6m)
    col_xs = [gx - 8.6, gx - 5.7, gx - 2.1, gx + 2.1, gx + 5.7, gx + 8.6]
    col_zs = [gz - 4.0, gz, gz + 4.0]
    y_eave1 = y_floor + 4.55

    for ci, cx in enumerate(col_xs):
        is_wing = (ci == 0 or ci == 5)
        cy0 = y_wing if is_wing else y_floor
        for cz in ((gz - 4.0, gz + 4.0) if is_wing else col_zs):
            stone.slim_box(cx, cy0 - 0.02, cz, 0.72, 0.24, 0.72, STONE_LIGHT, 1.02, cap_top=False)
            timber.cylinder(cx, cy0 + 0.22, cz, 0.29, 0.25, y_eave1 - (cy0 + 0.22), 5, RED_COL, 1.0)

    # Flanking side-wing walls + swung-open red palace doors (판문) tucked against passage jambs
    for side in (-1, 1):
        wx = gx + side * 7.15
        stone.slim_box(wx, y_wing, gz, 2.8, 1.25, 7.8, STONE_BASE, 0.94, cap_top=False)
        timber.slim_box(wx, y_wing + 1.25, gz, 2.6, 2.35, 7.6, WALL_PLASTER, 0.98, cap_top=False)
        timber.slim_box(wx, y_wing + 3.50, gz, 2.9, 0.30, 8.0, RED_DARK, 0.96, cap_top=False)
        # Swung-open palace doors inside passage
        px = gx + side * 5.25
        timber.slim_box(px, y_floor + 0.05, gz - 1.5, 0.18, 3.15, 2.6, RED_COL, 0.92)
        px2 = gx + side * 1.75
        timber.slim_box(px2, y_floor + 0.05, gz - 1.6, 0.16, 3.15, 2.2, RED_COL, 0.92)

    # Central passage lintel + Hongsal transom bars + overhead crossbeams
    timber.slim_box(gx, y_floor + 3.30, gz, 11.4, 0.28, 0.44, RED_DARK, 0.98)
    for lx_bay in (gx - 3.9, gx, gx + 3.9):
        for k in (-1, 1):
            timber.slim_box(lx_bay + k * 0.72, y_floor + 3.56, gz, 0.12, 0.62, 0.12, RED_COL, 1.02, cap_top=False)
    for cx in col_xs[1:5]:
        timber.slim_box(cx, y_floor + 3.85, gz, 0.34, 0.36, 8.2, RED_DARK, 0.95, cap_top=False)

    # Lower sweeping eave roof (하층 처마 지붕)
    build_paljak_roof(roof, timber, gx, y_eave1 + 0.76, gz, w=19.4, d=13.6, h=2.45,
                      nx=4, ny=2, ribs=True, upper_ridge=False, rafters=True)

    # Upper story 2nd-floor pavilion (상층 문루, iconic 2-story silhouette of Honghwamun!)
    y_u0 = y_eave1 + 2.40
    y_eave2 = y_u0 + 2.85
    c2x = [gx - 6.8, gx - 4.1, gx - 1.4, gx + 1.4, gx + 4.1, gx + 6.8]
    c2z = [gz - 3.1, gz + 3.1]
    # Recessed wooden floor deck & core wall
    timber.slim_box(gx, y_u0 - 0.18, gz, 14.2, 0.24, 6.8, WOOD_DARK, 0.96)
    timber.slim_box(gx, y_u0 + 0.06, gz, 12.8, 2.65, 5.4, WALL_PLASTER, 0.96, cap_top=False)
    # Upper wooden veranda balustrades (계자난간) on east (+Z) & west (-Z) faces
    for sz in (-1, 1):
        timber.slim_box(gx, y_u0 + 0.06, gz + sz * 3.35, 13.8, 0.72, 0.16, RED_DARK, 0.96)
        timber.slim_box(gx, y_u0 + 0.76, gz + sz * 3.38, 14.0, 0.14, 0.22, DAN_GREEN, 1.0)
    # Upper lattice windows with warm hanji glow on front (+Z) & back (-Z)
    for sz in (-1, 1):
        wz = gz + sz * 2.75
        timber.slim_box(gx, y_u0 + 0.72, wz, 12.2, 1.55, 0.14, WOOD_DOOR, 0.96, cap_top=False)
        for i in range(5):
            bx = (c2x[i] + c2x[i + 1]) * 0.5
            bw = (c2x[i + 1] - c2x[i]) - 0.62
            timber.slim_box(bx, y_u0 + 0.86, wz + sz * 0.05, bw, 1.25, 0.06, WALL_HANJI, 1.0, cap_top=False)
            em.slim_box(bx, y_u0 + 0.94, wz + sz * 0.08, bw - 0.18, 1.08, 0.04, EM_WINDOW, 0.92, cap_top=False)
    for cx in c2x:
        for cz in c2z:
            timber.cylinder(cx, y_u0, cz, 0.24, 0.21, y_eave2 - y_u0, 5, RED_COL, 1.0)

    # Gold-framed dark-ink royal plaque (홍화문 현판, blank dark ink panel, no text) facing East (+Z)
    timber.slim_box(gx, y_eave2 - 0.92, gz + 3.65, 3.00, 1.22, 0.18, DAN_GOLD, 1.06)
    timber.slim_box(gx, y_eave2 - 0.80, gz + 3.73, 2.56, 0.90, 0.10, PLAQUE_INK, 1.0)

    # Upper grand sweeping paljak-jibung roof (상층 팔작지붕)
    build_paljak_roof(roof, timber, gx, y_eave2 + 0.76, gz, w=16.8, d=10.8, h=4.15,
                      nx=4, ny=3, ribs=True, upper_ridge=True, rafters=True)

    # Night emissive: lower & upper eaves, passage ceiling glow, and twin east forecourt stone lanterns
    em.slim_box(gx, y_eave1 - 0.20, gz + 4.75, 15.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_eave1 - 0.20, gz - 4.75, 15.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_eave2 - 0.18, gz + 3.95, 13.4, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_eave2 - 0.18, gz - 3.95, 13.4, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(gx, y_floor + 3.22, gz + 3.90, 10.2, 0.16, 0.22, EM_LANTERN, 1.0)
    em.slim_box(gx, y_floor + 3.22, gz, 3.6, 0.16, 1.4, EM_LANTERN, 1.0)
    for side in (-1, 1):
        add_stone_lantern(stone, em, gx + side * 6.3, y_floor - 0.08, gz + 7.2, skirt_y=y_skirt)


def build_okcheongyo_and_approach(stone, em):
    """옥천교 (Okcheongyo Royal Stone Bridge, National Treasure No. 386) & HDEM-hugging stone path (lz=+17..+58)."""
    stations = [
        (17.0, -0.45, -0.6),
        (24.0, -0.25, -0.4),
        (32.0, -0.45, -0.2),
        (39.0, -0.88,  0.0),  # Okcheongyo crown cleanly above HDEM (-1.42m)
        (46.0, -2.35,  0.15),
        (52.0, -3.15,  0.30),
        (58.0, -3.95,  0.42),
    ]
    pw = 6.2
    for i in range(len(stations) - 1):
        z0, y0, x0 = stations[i]
        z1, y1, x1 = stations[i + 1]
        r0 = (x0 - pw * 0.5, y0, z0); r1 = (x0 + pw * 0.5, y0, z0)
        q1 = (x1 + pw * 0.5, y1, z1); q0 = (x1 - pw * 0.5, y1, z1)
        stone.add_quad(q0, q1, r1, r0, STONE_PATH, 1.01 + 0.02 * (i % 2))
        stone.add_quad((r0[0], y0 - 1.5, z0), (q0[0], y1 - 1.5, z1), q0, r0, STONE_DARK, 0.90)
        stone.add_quad((q1[0], y1 - 1.5, z1), (r1[0], y0 - 1.5, z0), r1, q1, STONE_DARK, 0.92)

    # Okcheongyo stone bridge deck & twin carved stone balustrades (lz=+33..+45)
    bz0, bz1 = 33.0, 45.0
    by_top = -0.82
    stone.slim_box(0.0, by_top - 2.8, 39.0, 9.4, 2.8, 12.2, STONE_BASE, 0.97)
    stone.slim_box(0.0, by_top - 0.16, 39.0, 9.8, 0.22, 12.6, STONE_LIGHT, 1.05)
    stone.slim_box(0.0, by_top - 2.45, 39.0, 22.0, 0.20, 6.2, STREAM_BED, 0.92)
    for sx in (-4.45, 4.45):
        add_balustrade_run(stone, sx, bz0, sx, bz1, by_top + 0.06, 6.0)


def build_myeongjeongmun(stone, timber, roof, em):
    """명정문 (Myeongjeongmun Inner Gate, Treasure No. 385) at OSM c_3_-3 #5 (mx=-0.9, mz=+9.4)."""
    mx, mz = -0.9, 9.4
    y_floor = -0.45   # Bridges HDEM +0.24m (west courtyard) to -1.13m (east side)
    y_skirt = -3.40
    y_wing  =  0.22

    stone.slim_box(mx, y_skirt, mz, 10.6, y_floor - y_skirt, 11.4, STONE_PAVE, 0.96)
    stone.slim_box(mx, y_floor, mz, 3.6, 0.06, 11.8, STONE_PATH, 1.03)
    stone.slim_box(mx, y_skirt, mz - 6.6, 11.4, (y_floor + 0.42) - y_skirt, 2.0, STONE_PAVE, 0.96)
    stone.slim_box(mx, y_skirt, mz + 6.6, 11.4, (y_floor - 0.25) - y_skirt, 2.0, STONE_PAVE, 0.94)

    for side in (-1, 1):
        wx = mx + side * 7.0
        stone.slim_box(wx, y_skirt, mz, 3.6, y_wing - y_skirt, 11.0, STONE_BASE, 0.96)
        stone.slim_box(wx, y_wing - 0.16, mz, 3.8, 0.18, 11.2, STONE_LIGHT, 1.04)

    col_xs = [mx - 8.0, mx - 5.1, mx - 1.8, mx + 1.8, mx + 5.1, mx + 8.0]
    col_zs = [mz - 3.8, mz + 3.8]
    y_eave = y_floor + 4.35

    for ci, cx in enumerate(col_xs):
        is_wing = (ci == 0 or ci == 5)
        cy0 = y_wing if is_wing else y_floor
        for cz in col_zs:
            stone.slim_box(cx, cy0 - 0.02, cz, 0.68, 0.22, 0.68, STONE_LIGHT, 1.02, cap_top=False)
            timber.cylinder(cx, cy0 + 0.20, cz, 0.28, 0.24, y_eave - (cy0 + 0.20), 5, RED_COL, 1.0)

    for side in (-1, 1):
        wx = mx + side * 6.55
        stone.slim_box(wx, y_wing, mz, 2.6, 1.20, 7.4, STONE_BASE, 0.94, cap_top=False)
        timber.slim_box(wx, y_wing + 1.20, mz, 2.4, 2.20, 7.2, WALL_PLASTER, 0.98, cap_top=False)
        px = mx + side * 4.75
        timber.slim_box(px, y_floor + 0.05, mz - 1.4, 0.16, 3.05, 2.4, RED_COL, 0.92)

    timber.slim_box(mx, y_floor + 3.20, mz, 10.4, 0.26, 0.40, RED_DARK, 0.98)

    # Blank gold-framed royal ink plaque (명정문 현판) facing East (+Z)
    timber.slim_box(mx, y_eave - 0.72, mz + 4.18, 2.75, 1.10, 0.16, DAN_GOLD, 1.05)
    timber.slim_box(mx, y_eave - 0.60, mz + 4.26, 2.34, 0.80, 0.09, PLAQUE_INK, 1.0)

    build_paljak_roof(roof, timber, mx, y_eave + 0.76, mz, w=18.4, d=12.6, h=4.05,
                      nx=4, ny=2, ribs=False, upper_ridge=True, rafters=False)

    em.slim_box(mx, y_eave - 0.20, mz + 4.45, 14.4, 0.18, 0.20, EM_WARM, 1.0)
    em.slim_box(mx, y_eave - 0.20, mz - 4.45, 14.4, 0.18, 0.20, EM_WARM, 1.0)
    em.slim_box(mx, y_floor + 3.14, mz, 3.2, 0.15, 1.2, EM_LANTERN, 1.0)


def build_royal_courtyard(stone):
    """명정전 조정 (Myeongjeongjeon Royal Courtyard Flagstones 박석, 어도, and 5 Pairs of Rank Stones 품계석)."""
    stations = [
        (-53.5, 0.68, -0.45),
        (-44.0, 0.42, -0.52),
        (-32.0, 0.40, -0.60),
        (-20.0, 0.44, -0.70),
        ( -8.0, 0.36, -0.80),
        (  2.5, 0.18, -0.88),
    ]
    cw, pw = 23.0, 5.2

    for i in range(len(stations) - 1):
        z0, y0, x0 = stations[i]
        z1, y1, x1 = stations[i + 1]
        a0 = (x0 - cw * 0.5, y0, z0); a1 = (x0 + cw * 0.5, y0, z0)
        b1 = (x1 + cw * 0.5, y1, z1); b0 = (x1 - cw * 0.5, y1, z1)
        stone.add_quad(b0, b1, a1, a0, STONE_PAVE, 0.96 + 0.03 * (i % 2))
        stone.add_quad((a0[0], y0 - 0.9, z0), (b0[0], y1 - 0.9, z1), b0, a0, STONE_DARK, 0.88)
        stone.add_quad((b1[0], y1 - 0.9, z1), (a1[0], y0 - 0.9, z0), a1, b1, STONE_DARK, 0.90)

        ry0, ry1 = y0 + 0.07, y1 + 0.07
        r0 = (x0 - pw * 0.5, ry0, z0); r1 = (x0 + pw * 0.5, ry0, z0)
        q1 = (x1 + pw * 0.5, ry1, z1); q0 = (x1 - pw * 0.5, ry1, z1)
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
        return -0.65, 0.40

    # 5 pairs of carved granite rank stones (품계석)
    for lz in (-44.0, -35.0, -26.0, -17.0, -8.0):
        ax, ay = interp_station(lz)
        for side in (-1, 1):
            rx = ax + side * 5.0
            stone.slim_box(rx, ay - 0.22, lz, 0.62, 0.36, 0.42, STONE_BASE, 0.96)
            stone.slim_box(rx, ay + 0.14, lz, 0.36, 0.84, 0.18, STONE_LIGHT, 1.05)


def build_myeongjeongjeon(stone, timber, roof, em):
    """명정전 (Myeongjeongjeon Throne Hall, National Treasure No. 226) at OSM c_2_-3 #2 (sx=-0.4, sz=-65.3)."""
    sx, sz = -0.4, -65.3
    y_skirt = -1.80   # Deep skirt well below lowest N-edge terrain (-0.11m)
    y_w1    =  1.75   # Lower Woldae clears highest W-edge terrain (+1.41m)
    y_w2    =  2.85   # Upper Woldae

    # 2-tier honed granite woldae (2단 월대)
    w1, d1 = 25.8, 17.8
    stone.slim_box(sx, y_skirt, sz, w1, y_w1 - y_skirt, d1, STONE_BASE, 0.97)
    stone.slim_box(sx, y_w1 - 0.22, sz, w1 + 0.55, 0.24, d1 + 0.55, STONE_LIGHT, 1.05)

    w2, d2 = 22.4, 14.6
    stone.slim_box(sx, y_w1, sz, w2, y_w2 - y_w1, d2, STONE_BASE, 0.99)
    stone.slim_box(sx, y_w2 - 0.20, sz, w2 + 0.50, 0.22, d2 + 0.50, STONE_LIGHT, 1.06)

    # Granite balustrades along front (+Z) and side edges of Lower Woldae
    hw1, hd1 = w1 * 0.5 - 0.30, d1 * 0.5 - 0.30
    add_balustrade_run(stone, sx - hw1, sz + hd1, sx - 3.6, sz + hd1, y_w1, 6.5)
    add_balustrade_run(stone, sx + 3.6, sz + hd1, sx + hw1, sz + hd1, y_w1, 6.5)
    add_balustrade_run(stone, sx - hw1, sz - hd1, sx - hw1, sz + hd1, y_w1, 8.5)
    add_balustrade_run(stone, sx + hw1, sz - hd1, sx + hw1, sz + hd1, y_w1, 8.5)

    # Central East-facing royal staircase (어계) + carved phoenix ramp (답도)
    def add_royal_flight(z_top, z_bot, y_top, y_bot, w_total, w_ramp, steps):
        dz = (z_bot - z_top) / steps
        dy = (y_top - y_bot) / steps
        for i in range(steps):
            sy = y_top - (i + 1) * dy
            zc = z_top + (i + 0.5) * dz
            stone.slim_box(sx, y_bot - 1.0, zc, w_total, sy - (y_bot - 1.0), dz + 0.03,
                           STONE_LIGHT if i % 2 == 0 else STONE_BASE, 1.02)
        hr = w_ramp * 0.5
        stone.add_quad((sx - hr, y_bot + 0.08, z_bot), (sx + hr, y_bot + 0.08, z_bot),
                       (sx + hr, y_top + 0.04, z_top), (sx - hr, y_top + 0.04, z_top), STONE_RAMP, 1.07)
        for side in (-1, 1):
            cx_w = sx + side * (w_total * 0.5 + 0.26)
            stone.slim_box(cx_w, y_bot - 1.0, (z_top + z_bot) * 0.5, 0.52,
                           (y_top + 0.32) - (y_bot - 1.0), (z_bot - z_top) + 0.06, STONE_LIGHT, 1.03)
            cx_r = sx + side * (hr + 0.14)
            stone.beam((cx_r, y_top + 0.10, z_top), (cx_r, y_bot + 0.12, z_bot), 0.13, STONE_LIGHT, 1.05)

    add_royal_flight(sz + 7.2, sz + 9.4, y_w2, y_w1, 5.8, 2.2, 3)
    add_royal_flight(sz + 8.8, sz + 11.8, y_w1, 0.62, 6.6, 2.4, 3)

    # Twin bronze fire-water cauldrons (드므) on upper woldae front corners
    for side in (-1, 1):
        dx, dz = sx + side * 6.8, sz + 6.4
        stone.slim_box(dx, y_w2, dz, 1.02, 0.34, 1.02, STONE_LIGHT, 1.03)
        timber.cylinder(dx, y_w2 + 0.34, dz, 0.35, 0.52, 0.56, 6, BRONZE_DARK, 1.0, cap_top=True)

    # Single-story 5 x 3-bay Throne Hall (authentically 단층 팔작지붕, Korea's oldest royal throne hall!)
    c1x = [sx - 9.2, sx - 5.7, sx - 2.1, sx + 2.1, sx + 5.7, sx + 9.2]
    c1z = [sz - 5.4, sz - 1.8, sz + 1.8, sz + 5.4]
    y_eave = y_w2 + 5.15

    for ix, cx in enumerate(c1x):
        for iz, cz in enumerate(c1z):
            if 0 < ix < 5 and 0 < iz < 3:
                continue
            stone.slim_box(cx, y_w2 - 0.02, cz, 0.78, 0.28, 0.78, STONE_LIGHT, 1.03, cap_top=False)
            timber.cylinder(cx, y_w2 + 0.26, cz, 0.32, 0.28, y_eave - (y_w2 + 0.26), 5, RED_COL, 1.0)

    core_w, core_d = 17.6, 10.0
    stone.slim_box(sx, y_w2, sz, core_w, 1.35, core_d, STONE_BASE, 0.94, cap_top=False)
    timber.slim_box(sx, y_w2 + 1.35, sz, core_w - 0.1, 3.70, core_d - 0.1, WALL_PLASTER, 0.98, cap_top=False)

    # Front (+Z, East) 5 bays: folding timber lattice doors (분합문) + warm hanji upper transoms (교창)
    z_front = sz + core_d * 0.5 + 0.05
    timber.slim_box(sx, y_w2 + 0.12, z_front, 17.6, 4.05, 0.16, WOOD_DOOR, 0.96, cap_top=False)
    timber.slim_box(sx, y_w2 + 0.18, z_front + 0.08, 17.2, 1.15, 0.08, WOOD_DARK, 0.94, cap_top=False)
    for i in range(5):
        bx0, bx1 = c1x[i] + 0.36, c1x[i + 1] - 0.36
        bw = bx1 - bx0
        bm_x = (bx0 + bx1) * 0.5
        timber.slim_box(bm_x, y_w2 + 1.42, z_front + 0.08, bw, 2.55, 0.06, WALL_HANJI, 1.02, cap_top=False)
        em.slim_box(bm_x, y_w2 + 1.58, z_front + 0.10, bw - 0.22, 2.20, 0.04, EM_WINDOW, 0.92, cap_top=False)
        # Fine lattice in front of the hanji and emissive sheet.
        for j in range(1,14):
            timber.slim_box(bm_x+(j/14-.5)*(bw-.22), y_w2+1.58, z_front+.148,
                            .038,2.20,.05,WOOD_DOOR,cap_top=False)
        for j in range(1,9):
            timber.slim_box(bm_x,y_w2+1.58+j*2.2/9,z_front+.148,
                            bw-.22,.037,.05,WOOD_DOOR,cap_top=False)
        timber.slim_box(bm_x, y_w2 + 0.18, z_front + 0.13, 0.11, 3.85, 0.08, WOOD_DOOR, 1.0, cap_top=False)
    timber.slim_box(sx, y_w2 + 2.68, z_front + 0.13, 17.2, 0.10, 0.08, WOOD_DOOR, 1.0, cap_top=False)

    # Side lattice windows
    for side in (-1, 1):
        wx = sx + side * (core_w * 0.5 + 0.04)
        for wz in (sz - 1.8, sz + 1.8):
            timber.slim_box(wx, y_w2 + 1.70, wz, 0.14, 2.05, 2.6, WOOD_DOOR, 0.96, cap_top=False)
            timber.slim_box(wx + side * 0.05, y_w2 + 1.84, wz, 0.06, 1.75, 2.2, WALL_HANJI, 1.0, cap_top=False)

    # Gold-framed dark-ink royal plaque (명정전 현판, blank ink, no text)
    timber.slim_box(sx, y_eave - 0.92, sz + 5.75, 3.45, 1.40, 0.20, DAN_GOLD, 1.06)
    timber.slim_box(sx, y_eave - 0.78, sz + 5.84, 2.96, 1.04, 0.10, PLAQUE_INK, 1.0)

    # Grand sweeping single-tier paljak-jibung roof (웅장한 단층 팔작지붕)
    build_paljak_roof(roof, timber, sx, y_eave + 0.80, sz, w=25.2, d=18.2, h=5.80,
                      nx=5, ny=3, ribs=True, upper_ridge=True, rafters=True)

    # Warm night emissive: eaves, woldae edge uplights & courtyard stone lanterns
    em.slim_box(sx, y_eave - 0.18, sz + 6.40, 19.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(sx, y_eave - 0.18, sz - 6.40, 19.6, 0.20, 0.22, EM_WARM, 1.0)
    em.slim_box(sx, y_w1 - 0.04, sz + d1 * 0.5 + 0.30, w1 - 1.2, 0.16, 0.20, EM_WARM, 0.95)
    em.slim_box(sx, y_w2 - 0.04, sz + d2 * 0.5 + 0.28, w2 - 1.2, 0.16, 0.20, EM_WARM, 0.95)
    for side in (-1, 1):
        add_stone_lantern(stone, em, sx + side * 5.0, 0.65, sz + 12.1, skirt_y=-0.8)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone  = BucketBuilder("Stone_Granite",    roughness=0.86, metallic=0.02)
    timber = BucketBuilder("Timber_Dancheong", roughness=0.68, metallic=0.05)
    roof   = BucketBuilder("Roof_Giwa",        roughness=0.78, metallic=0.06)
    em     = BucketBuilder("Night_Emissive",   roughness=0.35, metallic=0.05,
                           emissive_rgb=(1.0, 0.78, 0.44), emissive_strength=1.65)

    build_honghwamun(stone, timber, roof, em)
    build_okcheongyo_and_approach(stone, em)
    build_myeongjeongmun(stone, timber, roof, em)
    build_royal_courtyard(stone)
    build_myeongjeongjeon(stone, timber, roof, em)

    objs = [b.to_object() for b in (stone, timber, roof, em)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[changgyeonggung] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[changgyeonggung] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
