"""
scripts/blender/gen_a45_mangwoo.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A45 Jungnang-gu Jungnang Mangwoo Space & Mangwoo Historical & Cultural Park Observatory
(중랑구 중랑망우공간 & 망우역사문화공원 전망대, 37.598535, 127.114735)
Award-winning contemporary terraced concrete & cedar-louver cultural pavilion and ridge observatory
crowning Mangwoo Mountain ridge (2022 Seoul Architecture Award Citizens Choice).
Zero-JS GLB Hero Asset (`public/models/heroes/mangwoo-space.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["mangwoo-space"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = -0.76 rad matching exact ridge alignment of
c_24_-8 #0..#6; local +X follows the SE Mangwoo ridge; local +Z faces SW toward the approach plaza
and Seoul skyline; local -Z cantilevers NE over the steep Mangwoo valley; clears road #1 by >= +3.1 m):
  - Deep Downhill Retaining Skirt & Stepped Stone Memorial Terrace (y = -6.80..+3.20 m):
      Heavy basalt/granite retaining plinth skirt (-6.80 m to 0.0 m) with stepped hillside buttress
      piers seats cleanly across the steep Mangwoo ridge HDEM slope (120.90..124.86 m on site,
      113.7 m downhill) with zero floating edges and zero terrain bleed; broad stepped stone
      memorial terrace and contemplation courtyard link the NW Exhibition Hall and SE Cafe/Admin Wing.
  - Terraced Architectural Concrete Pavilion & Cantilevered Ridge Observatory (y = +1.80..+15.80 m):
      Two linked board-formed architectural concrete volumes stepped along the natural mountain ridge
      contour, crowned by a sweeping cantilevered 2F panoramic ridge observatory deck & thin crisp
      overhanging roof canopy projecting over the mountainside.
  - Warm Cedar Timber-Louver Screens & Dark-Frame Panoramic Glass Gallery:
      Dense vertical warm cedar timber louvers shielding the exhibition & café facades, sleek
      dark-bronze panoramic glass gallery mullions, slender cantilevered observatory roof columns,
      and minimalist horizontal ridge deck balustrades.
  - Warm Evening Lantern & Gallery Glow (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm amber museum gallery, cafe & upper observatory glass interiors (`Night_Glow_Gallery`),
      paired with warm linear soffit cove lights along the cedar louver eaves and architectural
      memorial bollard lanterns lining the stepped terrace & lookout deck (`Night_Glow_Lanterns`).
      Zero daytime leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Stone_Retaining_Terrace (roughness 0.88, metallic 0.02, non-emissive)
  2. Concrete_Pavilion       (roughness 0.78, metallic 0.04, non-emissive)
  3. Cedar_Louvers_Frame     (roughness 0.56, metallic 0.18, non-emissive)
  4. Night_Glow_Gallery      (roughness 0.22, metallic 0.06, warm gallery & cafe glow, TOD-modulated)
  5. Night_Glow_Lanterns     (roughness 0.24, metallic 0.04, eaves & terrace lanterns, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a45_mangwoo.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "mangwoo-space.glb")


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


# Curated Jungnang Mangwoo Space Architectural Palette
STONE_SKIRT   = 0x5c5a55  # Deep -6.8 m mountain-slope basalt retaining skirt
STONE_WALL    = 0x7e7a72  # Stepped memorial terrace retaining walls & buttress ribs
STONE_TREAD   = 0xb4afa4  # Honed granite memorial plaza paving & amphitheater steps

CONC_ARCH     = 0xcfc9be  # Board-formed warm architectural concrete slabs & shear walls
CONC_LIGHT    = 0xded9cf  # Crisp cantilevered roof fascia & parapet coping
CONC_SHADOW   = 0x9b958b  # Deep overhanging canopy soffit & recessed structural beams
ROOF_SEDUM    = 0x566b47  # Subtle ecological green-roof sedum planter strip

CEDAR_MAIN    = 0xa86b3a  # Signature warm cedar vertical timber louver fins
CEDAR_LIGHT   = 0xc2814c  # Sun-catching cedar timber soffit & observatory deck planks
BRONZE_DARK   = 0x262a30  # Crisp dark-bronze panoramic glass window frames & columns
RAIL_METAL    = 0x3b4048  # Minimalist dark-steel ridge observatory deck balustrade

GLASS_DAY     = 0x2c3844  # Calm dark panoramic gallery glass by day (glows warm at night)
EAVE_DAY      = 0xdfd7c7  # Warm architectural plaster cove strip by day (warm wash at night)
LANTERN_DAY   = 0xece3d0  # Matte ivory memorial lantern glass by day (warm gold at night)

SKIRT_Y = -6.80  # Deep downhill retaining skirt anchoring into steep Mangwoo ridge
Y_NW    = 1.60   # NW Exhibition Hall terrace elevation (+1.6 m above 122.06 m center)
Y_MID   = 2.40   # Central Memorial Courtyard elevation
Y_SE    = 3.10   # SE Uphill Management/Cafe elevation (clears +2.80 m max uphill HDEM!)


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

    def beam(self, p0, p1, radius, hex_c, shade=1.0):
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        up = (0.0, 1.0, 0.0) if abs(ty) < 0.9 else (1.0, 0.0, 0.0)
        ux = ty * up[2] - tz * up[1]
        uy = tz * up[0] - tx * up[2]
        uz = tx * up[1] - ty * up[0]
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul * radius, uy / ul * radius, uz / ul * radius
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        offs = [
            (ux, uy, uz),
            (-0.5 * ux + 0.866 * vx, -0.5 * uy + 0.866 * vy, -0.5 * uz + 0.866 * vz),
            (-0.5 * ux - 0.866 * vx, -0.5 * uy - 0.866 * vy, -0.5 * uz - 0.866 * vz),
        ]
        r0 = [self._v((p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]), rgba) for o in offs]
        r1 = [self._v((p1[0] + o[0], p1[1] + o[1], p1[2] + o[2]), rgba) for o in offs]
        for i in range(3):
            j = (i + 1) % 3
            try:
                self.bm.faces.new((r0[i], r0[j], r1[j], r1[i])).smooth = False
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


def build_retaining_terrace(stone, cedar, em_lan):
    """Deep -6.8 m Mangwoo ridge stone retaining skirt, stepped memorial terraces & lantern bollards."""
    # Three stepped plinth blocks following the natural NW -> SE uphill Mangwoo ridge slope
    # NW Exhibition Terrace (lx in [-27.6, -7.2], lz in [-8.4, +5.8], top = Y_NW)
    stone.slim_box(-17.4, SKIRT_Y, -1.3, 20.4, Y_NW - SKIRT_Y, 14.2, STONE_SKIRT, 0.96, cap_top=True)
    stone.slim_box(-17.4, Y_NW - 0.14, -1.3, 20.8, 0.16, 14.6, STONE_TREAD, 1.03, cap_top=True)

    # Central Contemplation Memorial Courtyard (lx in [-7.6, +8.4], lz in [-8.6, +5.8], top = Y_MID)
    stone.slim_box(0.4, SKIRT_Y, -1.4, 16.0, Y_MID - SKIRT_Y, 14.4, STONE_WALL, 0.98, cap_top=True)
    stone.slim_box(0.4, Y_MID - 0.14, -1.4, 16.4, 0.16, 14.8, STONE_TREAD, 1.04, cap_top=True)

    # SE Uphill Cafe & Administration Terrace (lx in [+8.0, +27.6], lz in [-8.4, +5.8], top = Y_SE)
    stone.slim_box(17.8, SKIRT_Y, -1.3, 19.6, Y_SE - SKIRT_Y, 14.2, STONE_SKIRT, 0.97, cap_top=True)
    stone.slim_box(17.8, Y_SE - 0.14, -1.3, 20.0, 0.16, 14.6, STONE_TREAD, 1.03, cap_top=True)

    # Heavy architectural retaining buttress ribs on the steep NE downhill cliff face (-Z)
    for rx in (-24.0, -16.0, -8.0, 0.0, 8.0, 16.0, 24.0):
        top_y = Y_NW if rx < -7.5 else (Y_MID if rx < 8.0 else Y_SE)
        stone.slim_box(rx, SKIRT_Y, -8.7, 1.4, top_y - SKIRT_Y + 0.1, 1.2, STONE_WALL, 0.95)

    # Stepped granite transition stairs linking NW -> Central -> SE terraces
    for i in range(3):
        stone.slim_box(-7.5 + i * 0.45, Y_NW, 2.2, 0.50, (i + 1) * 0.27, 7.6, STONE_TREAD, 1.04)
        stone.slim_box(8.1 + i * 0.45, Y_MID, 2.2, 0.50, (i + 1) * 0.24, 7.6, STONE_TREAD, 1.04)

    # Broad stepped memorial approach staircase descending SW (+Z) toward Mangwoo Park entrance road
    for i in range(6):
        sy = Y_MID - 0.46 * (i + 1)
        sz = 6.0 + i * 0.56
        stone.slim_box(0.4, SKIRT_Y, sz, 11.4 + i * 0.35, sy - SKIRT_Y, 0.62, STONE_TREAD if i % 2 == 0 else STONE_WALL, 1.01)

    # Low sculpted granite memorial plinth benches & stele wall in Central Contemplation Courtyard
    stone.slim_box(0.4, Y_MID, -6.2, 12.6, 1.25, 0.68, STONE_WALL, 1.02)
    cedar.slim_box(-3.6, Y_MID, 1.6, 3.8, 0.46, 0.72, CEDAR_LIGHT, 1.04)
    cedar.slim_box(4.4, Y_MID, 1.6, 3.8, 0.46, 0.72, CEDAR_LIGHT, 1.04)

    # Architectural memorial bollard lanterns lining the stepped terrace & approach stairs (night-only!)
    for bx, by, bz in (
        (-5.6, Y_MID, 5.4), (6.4, Y_MID, 5.4),
        (-5.8, Y_MID - 2.3, 8.6), (6.6, Y_MID - 2.3, 8.6),
        (-25.8, Y_NW, 5.2), (-12.0, Y_NW, 5.2),
        (13.0, Y_SE, 5.2), (25.8, Y_SE, 5.2),
    ):
        cedar.slim_box(bx, by, bz, 0.34, 0.78, 0.34, BRONZE_DARK, 0.96, cap_top=False)
        em_lan.slim_box(bx, by + 0.78, bz, 0.30, 0.42, 0.30, LANTERN_DAY, 1.08)
        cedar.slim_box(bx, by + 1.20, bz, 0.40, 0.10, 0.40, BRONZE_DARK, 1.02)


def build_pavilion_and_observatory(conc, cedar, em_gal, em_lan):
    """Terraced concrete & cedar-louver cultural pavilions + dramatic cantilevered 2F ridge observatory."""
    # ── 1F NW Exhibition Hall (전시동, lx in [-26.2, -8.4], lz in [-7.6, +3.6], h = 4.6 m) ──
    h1_nw = 4.60
    y_nw_top = Y_NW + h1_nw  # 6.20 m
    # Solid architectural concrete shear end-walls & rear spine
    conc.slim_box(-25.6, Y_NW, -2.0, 1.2, h1_nw, 11.2, CONC_ARCH, 1.00)
    conc.slim_box(-9.0, Y_NW, -2.0, 1.1, h1_nw, 11.2, CONC_ARCH, 1.01)
    conc.slim_box(-17.3, Y_NW, -7.2, 17.6, h1_nw, 0.9, CONC_ARCH, 0.96)
    # Recessed panoramic exhibition gallery glass (+Z & -Z panoramic cliff window!)
    em_gal.quad((-24.9, Y_NW + 0.2, 3.25), (-9.6, Y_NW + 0.2, 3.25),
                (-9.6, y_nw_top - 0.35, 3.25), (-24.9, y_nw_top - 0.35, 3.25), GLASS_DAY, 1.02)
    em_gal.quad((-11.2, Y_NW + 0.5, -7.70), (-23.4, Y_NW + 0.5, -7.70),
                (-23.4, y_nw_top - 0.45, -7.70), (-11.2, y_nw_top - 0.45, -7.70), GLASS_DAY, 0.97)
    # Crisp dark-bronze panoramic mullions & warm vertical cedar timber louvers on NW Exhibition Hall
    for mx in (-24.5, -21.5, -18.5, -15.5, -12.5, -9.8):
        cedar.slim_box(mx, Y_NW, 3.35, 0.16, h1_nw - 0.2, 0.22, BRONZE_DARK, 0.96, cap_top=False)
    for lx_i in range(13):
        lx = -24.4 + lx_i * 1.22
        cedar.slim_box(lx, Y_NW + 0.1, 3.72, 0.16, h1_nw - 0.2, 0.42, CEDAR_MAIN, 1.02, cap_top=False)
    # Overhanging concrete roof slab over NW Exhibition Hall
    conc.slim_box(-17.2, y_nw_top - 0.15, -1.6, 20.6, 0.68, 13.4, CONC_LIGHT, 1.04, cap_bot=True)
    em_lan.slim_box(-17.2, y_nw_top - 0.22, 4.75, 18.8, 0.16, 0.24, EAVE_DAY, 1.04, cap_top=False, cap_bot=True)

    # ── 1F SE Management & Cafe Pavilion (관리동, lx in [+9.4, +26.4], lz in [-7.6, +3.8], h = 4.6 m) ──
    h1_se = 4.60
    y_se_top = Y_SE + h1_se  # 7.70 m
    conc.slim_box(25.8, Y_SE, -1.9, 1.2, h1_se, 11.4, CONC_ARCH, 1.01)
    conc.slim_box(10.0, Y_SE, -1.9, 1.1, h1_se, 11.4, CONC_ARCH, 1.00)
    conc.slim_box(17.9, Y_SE, -7.2, 16.8, h1_se, 0.9, CONC_ARCH, 0.96)
    # Panoramic cafe & archive glass walls (+Z front & -Z valley view)
    em_gal.quad((10.6, Y_SE + 0.2, 3.45), (25.1, Y_SE + 0.2, 3.45),
                (25.1, y_se_top - 0.35, 3.45), (10.6, y_se_top - 0.35, 3.45), GLASS_DAY, 1.02)
    em_gal.quad((23.8, Y_SE + 0.5, -7.70), (12.0, Y_SE + 0.5, -7.70),
                (12.0, y_se_top - 0.45, -7.70), (23.8, y_se_top - 0.45, -7.70), GLASS_DAY, 0.98)
    for mx in (11.2, 14.6, 18.0, 21.4, 24.8):
        cedar.slim_box(mx, Y_SE, 3.55, 0.16, h1_se - 0.2, 0.22, BRONZE_DARK, 0.96, cap_top=False)
    for lx_i in range(12):
        lx = 11.2 + lx_i * 1.24
        cedar.slim_box(lx, Y_SE + 0.1, 3.92, 0.16, h1_se - 0.2, 0.42, CEDAR_MAIN, 1.02, cap_top=False)
    # Concrete roof slab over SE Pavilion
    conc.slim_box(18.0, y_se_top - 0.15, -1.6, 19.6, 0.68, 13.6, CONC_LIGHT, 1.04, cap_bot=True)
    em_lan.slim_box(18.0, y_se_top - 0.22, 4.85, 18.0, 0.16, 0.24, EAVE_DAY, 1.04, cap_top=False, cap_bot=True)

    # ── 2F DRAMATIC CANTILEVERED PANORAMIC RIDGE OBSERVATORY BRIDGE & PAVILION (y = 7.70..15.80 m) ──
    # Bridges across the Central Memorial Courtyard and cantilevers boldly out over the Mangwoo mountain cliff (-Z)!
    y_obs_floor = y_se_top + 0.45  # 8.15 m
    h_obs = 5.20
    y_obs_roof = y_obs_floor + h_obs  # 13.35 m

    # Heavy sculptural concrete transfer deck & twin architectural piers framing the open breezeway below
    conc.slim_box(-6.8, Y_MID, -2.0, 1.8, y_obs_floor - Y_MID, 9.6, CONC_ARCH, 1.00)
    conc.slim_box(7.8, Y_MID, -2.0, 1.8, y_obs_floor - Y_MID, 9.6, CONC_ARCH, 1.01)
    # Main cantilevered 2F observatory concrete floor slab (lx in [-22.4, +24.4], lz in [-10.8, +5.4] -- projects 3.6 m past cliff!)
    conc.slim_box(1.0, y_obs_floor - 0.65, -2.7, 46.8, 0.80, 16.2, CONC_ARCH, 1.03, cap_top=True, cap_bot=True)
    # Warm cedar timber outdoor promenade deck on the 2F observatory terrace
    cedar.slim_box(1.0, y_obs_floor + 0.14, -2.7, 45.6, 0.12, 15.2, CEDAR_LIGHT, 1.04, cap_top=True)

    # 2F Panoramic Glass Observatory Gallery Box (lx in [-13.6, +15.6], lz in [-7.8, +1.8])
    em_gal.quad((-13.4, y_obs_floor + 0.25, 1.82), (15.4, y_obs_floor + 0.25, 1.82),
                (15.4, y_obs_roof - 0.25, 1.82), (-13.4, y_obs_roof - 0.25, 1.82), GLASS_DAY, 1.03)
    em_gal.quad((15.4, y_obs_floor + 0.25, -7.82), (-13.4, y_obs_floor + 0.25, -7.82),
                (-13.4, y_obs_roof - 0.25, -7.82), (15.4, y_obs_roof - 0.25, -7.82), GLASS_DAY, 1.00)
    em_gal.quad((15.62, y_obs_floor + 0.25, 1.7), (15.62, y_obs_floor + 0.25, -7.7),
                (15.62, y_obs_roof - 0.25, -7.7), (15.62, y_obs_roof - 0.25, 1.7), GLASS_DAY, 1.02)
    em_gal.quad((-13.62, y_obs_floor + 0.25, -7.7), (-13.62, y_obs_floor + 0.25, 1.7),
                (-13.62, y_obs_roof - 0.25, 1.7), (-13.62, y_obs_roof - 0.25, -7.7), GLASS_DAY, 0.98)

    # Dark-bronze vertical mullions + outer warm cedar timber-louver sun-shading screens flanking the panoramic glass
    for mx in (-13.5, -9.0, -4.5, 0.0, 4.5, 9.0, 13.5, 15.5):
        cedar.slim_box(mx, y_obs_floor + 0.2, 1.92, 0.18, h_obs - 0.2, 0.24, BRONZE_DARK, 0.96, cap_top=False)
        cedar.slim_box(mx, y_obs_floor + 0.2, -7.92, 0.18, h_obs - 0.2, 0.24, BRONZE_DARK, 0.95, cap_top=False)
    # Warm cedar louver wings on the NW & SE ends of the 2F observatory (signature visual warmth!)
    for side_x0, side_cnt in ((-20.8, 7), (16.4, 7)):
        for i in range(side_cnt):
            lx = side_x0 + i * 1.05
            cedar.slim_box(lx, y_obs_floor + 0.2, 2.2, 0.18, h_obs - 0.2, 0.48, CEDAR_MAIN, 1.04, cap_top=False)
            cedar.slim_box(lx, y_obs_floor + 0.2, -8.2, 0.18, h_obs - 0.2, 0.48, CEDAR_MAIN, 1.00, cap_top=False)

    # Slender dark-bronze perimeter colonnade columns supporting the dramatic cantilevered roof canopy
    for cx in (-21.4, -13.6, -4.5, 4.5, 15.6, 23.4):
        cedar.slim_box(cx, y_obs_floor + 0.2, 4.6, 0.28, h_obs, 0.28, BRONZE_DARK, 0.96, cap_top=False)
        cedar.slim_box(cx, y_obs_floor + 0.2, -10.0, 0.28, h_obs, 0.28, BRONZE_DARK, 0.95, cap_top=False)

    # Sweeping Thin Cantilevered Observatory Roof Canopy with Cedar Timber Soffit & Roof-Garden Crown (y = 13.35..15.80 m)
    conc.slim_box(1.0, y_obs_roof, -2.7, 49.6, 0.85, 17.6, CONC_LIGHT, 1.05, cap_top=True, cap_bot=True)
    # Warm cedar-slat underside soffit visible from below!
    cedar.slim_box(1.0, y_obs_roof - 0.14, -2.7, 47.6, 0.16, 15.8, CEDAR_LIGHT, 1.02, cap_top=False, cap_bot=True)
    # Recessed ecological sedum roof garden & raised architectural skylight lantern crown (peaks at y = 15.80 m!)
    conc.slim_box(1.0, y_obs_roof + 0.85, -2.7, 44.0, 0.35, 13.0, ROOF_SEDUM, 1.00, cap_top=True)
    conc.slim_box(1.0, y_obs_roof + 0.85, -2.7, 26.0, 1.60, 7.6, CONC_ARCH, 1.03, cap_top=True)
    # Clerestory lantern glow strip ringing the rooftop skylight crown (night-only!)
    em_lan.slim_box(1.0, y_obs_roof + 1.15, 1.18, 24.4, 0.72, 0.22, EAVE_DAY, 1.06)
    em_lan.slim_box(1.0, y_obs_roof + 1.15, -6.58, 24.4, 0.72, 0.22, EAVE_DAY, 1.02)
    conc.slim_box(1.0, y_obs_roof + 2.20, -2.7, 27.6, 0.38, 8.8, CONC_LIGHT, 1.06, cap_top=True, cap_bot=True)

    # Continuous warm eave cove uplighting along the cantilevered observatory roof edges (night-only!)
    em_lan.slim_box(1.0, y_obs_roof - 0.18, 5.45, 47.2, 0.18, 0.26, EAVE_DAY, 1.06, cap_top=False, cap_bot=True)
    em_lan.slim_box(1.0, y_obs_roof - 0.18, -10.85, 47.2, 0.18, 0.26, EAVE_DAY, 1.03, cap_top=False, cap_bot=True)
    # Under-cantilever soffit glow band highlighting the floating mountain-ridge deck at night
    em_lan.slim_box(1.0, y_obs_floor - 0.72, -10.35, 44.0, 0.18, 0.28, EAVE_DAY, 1.04, cap_top=False, cap_bot=True)

    # Minimalist horizontal steel observatory deck balustrades along SW (+Z) & NE (-Z) panoramic decks
    def deck_rail(x0, x1, z_pos, y_base):
        cedar.beam((x0, y_base + 1.12, z_pos), (x1, y_base + 1.12, z_pos), 0.06, RAIL_METAL, 1.04)
        cedar.beam((x0, y_base + 0.62, z_pos), (x1, y_base + 0.62, z_pos), 0.04, RAIL_METAL, 1.00)
        n = max(3, int(round(abs(x1 - x0) / 4.2)))
        for i in range(n + 1):
            px = x0 + (x1 - x0) * i / n
            cedar.slim_box(px, y_base, z_pos, 0.09, 1.14, 0.09, BRONZE_DARK, 0.96, cap_top=False)

    deck_rail(-22.0, 24.0, 5.20, y_obs_floor + 0.14)
    deck_rail(-22.0, 24.0, -10.55, y_obs_floor + 0.14)
    # End balustrades on NW & SE terrace decks
    cedar.beam((-22.0, y_obs_floor + 1.26, -10.55), (-22.0, y_obs_floor + 1.26, 5.20), 0.06, RAIL_METAL, 1.02)
    cedar.beam((24.0, y_obs_floor + 1.26, -10.55), (24.0, y_obs_floor + 1.26, 5.20), 0.06, RAIL_METAL, 1.02)

    # Exterior sculptural concrete/steel staircase connecting Central Courtyard up to 2F Observatory Deck
    cedar.beam((-14.6, Y_NW, 4.4), (-14.6, y_obs_floor, -5.8), 0.18, BRONZE_DARK, 0.96)
    cedar.beam((-12.8, Y_NW, 4.4), (-12.8, y_obs_floor, -5.8), 0.18, BRONZE_DARK, 0.96)
    for si in range(10):
        t = (si + 0.5) / 10.0
        cedar.slim_box(-13.7, Y_NW + t * (y_obs_floor - Y_NW), 4.4 - t * 10.2, 1.75, 0.12, 0.72, CEDAR_LIGHT, 1.02)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone  = BucketBuilder("Stone_Retaining_Terrace", roughness=0.88, metallic=0.02)
    conc   = BucketBuilder("Concrete_Pavilion",       roughness=0.78, metallic=0.04)
    cedar  = BucketBuilder("Cedar_Louvers_Frame",     roughness=0.56, metallic=0.18)
    em_gal = BucketBuilder("Night_Glow_Gallery",      roughness=0.22, metallic=0.06,
                           emissive_rgb=(1.00, 0.78, 0.44), emissive_strength=1.70)
    em_lan = BucketBuilder("Night_Glow_Lanterns",     roughness=0.24, metallic=0.04,
                           emissive_rgb=(1.00, 0.84, 0.52), emissive_strength=1.55)

    build_retaining_terrace(stone, cedar, em_lan)
    build_pavilion_and_observatory(conc, cedar, em_gal, em_lan)

    objs = [b.to_object() for b in (stone, conc, cedar, em_gal, em_lan)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[mangwoo-space] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[mangwoo-space] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
