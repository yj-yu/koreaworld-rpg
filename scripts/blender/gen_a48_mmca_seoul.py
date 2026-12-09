"""
scripts/blender/gen_a48_mmca_seoul.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A48 Jongno-gu Sogyeok-dong National Museum of Modern and Contemporary Art, Seoul (MMCA Seoul)
(종로구 소격동 국립현대미술관 서울, 37.579021, 126.980689)
Zero-JS GLB Hero Asset (`public/models/heroes/mmca-seoul.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["mmca-seoul"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = -0.171 rad matching exact OSM footprint
c_0_-3 #87 along Samcheong-ro directly east across from Gyeongbokgung; -X faces Samcheong-ro &
Gyeongbokgung, +X notch around lx=[+24..+62], lz=[-32..+44] stays completely open around the
preserved historic Jongchinbu buildings c_0_-3 #220 & #221):
  - Deep Basalt Retaining Plinth & Museum Madang Terrace (y = -4.20..+2.15 m):
      Extends down to y = -4.20 m to seat cleanly across the 42.85..48.36 m HDEM slope, rising to
      a unified Korean granite Museum Madang courtyard terrace at +2.15 m with monumental west entry
      steps descending toward Samcheong-ro and open central sunken Exhibition Madang.
  - Historic 1928 Red-Brick Defense Security Command Facade (SW Wing, lx = -54..-20, lz = +22..+78):
      Symmetrical 2-story neoclassical red-brick heritage landmark facing Gyeongbokgung with a
      projecting pedimented white-granite portico, rusticated stone base, horizontal stone string
      courses, corner quoins, rhythmic tall heritage windows, and dark-slate hipped roof.
  - Minsuk Cho / Min Hyun-jun Contemporary Monolithic Gallery Boxes & Sunken Madang Courtyard:
      Tall dark-terracotta/basalt Seoul Box pavilion (h = 19.2 m), north/northeast staggered
      charcoal-basalt gallery boxes with vertical terracotta fins and rooftop skylight clerestories,
      double-height transparent glass-walled sunken Madang gallery links, and dramatic cantilevered
      black-steel entrance canopies.
  - Night-Only Evening Museum Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm amber museum gallery glazing across the sunken Madang walls, Seoul Box atrium,
      historic 1928 red-brick windows, and cantilevered canopy recessed soffit lights.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plinth_Madang     (roughness 0.80, metallic 0.05, non-emissive)
  2. Heritage_Red_Brick        (roughness 0.82, metallic 0.04, non-emissive)
  3. Modern_Basalt_Terracotta  (roughness 0.68, metallic 0.14, non-emissive)
  4. Gallery_Curtainwall_Steel (roughness 0.22, metallic 0.62, non-emissive)
  5. Night_Glow_Gallery        (roughness 0.22, metallic 0.06, warm museum glazing & canopy lights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a48_mmca_seoul.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "mmca-seoul.glb")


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


# MMCA Seoul Curated Architectural Palette
SKIRT_BASALT    = 0x474a50  # Deep foundation retaining wall skirt
GRANITE_MADANG  = 0xc4c1b9  # Pale Korean granite Museum Madang courtyard paving
GRANITE_STEP    = 0xa8a59e  # Broad entrance steps & curb edges
GRANITE_TRIM    = 0xe4dfd5  # 1928 historic facade white granite string courses, quoins & pediment
LAWN_COURTYARD  = 0x5d7a52  # Sunken Madang lawn court & sculptural garden patch

BRICK_HERITAGE  = 0x9c4534  # Iconic 1928 weathered red brick (Old Defense Security Command)
BRICK_DEEP      = 0x7e3426  # Recessed brick piers & shadow brick bands
BRICK_WARM      = 0xb2533e  # Sun-catching red-brick facade upper courses
TERRA_FIN       = 0x6e4338  # Deep muted terracotta-brown contemporary architectural fins

BASALT_DARK     = 0x353940  # Signature sleek dark charcoal-basalt monolithic gallery boxes
BASALT_TERRA    = 0x4b423f  # Warm dark terracotta-basalt contemporary cladding (MMCA signature!)
BASALT_ROOF     = 0x555960  # Gravel/stone contemporary gallery roof decks
CANOPY_STEEL    = 0x22262c  # Crisp cantilevered black-steel canopy & portal framing

GLASS_DARK      = 0x1d2b3a  # Contemporary gallery curtainwall glazing
SLATE_ROOF      = 0x2c343e  # 1928 historic dark-slate hipped roof
STEEL_MULLION   = 0x272c33  # Anodized dark steel mullions & skylight frames

DAY_GALLERY_GL  = 0x344454  # Calm gallery glass by day (glows warm museum amber at night)
DAY_HERITAGE_W  = 0x2a3542  # Historic window glass by day (glows warm ivory-amber at night)
DAY_SOFFIT_LED  = 0xdad5ca  # Recessed canopy linear soffit light strip by day

SKIRT_Y = -4.20
DECK_Y  = 2.15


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
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def tri(self, p0, p1, p2, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            self.bm.faces.new(vs).smooth = False
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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

    def hip_roof(self, cx, y0, cz, w, d, h, inset_x, inset_z, hex_eave, hex_ridge):
        hx, hz = w * 0.5, d * 0.5
        rx, rz = max(0.2, hx - inset_x), max(0.2, hz - inset_z)
        y1 = y0 + h
        ce = hex_rgb(hex_eave, 0.90)
        cr = hex_rgb(hex_ridge, 1.08)
        re, rr = (ce[0], ce[1], ce[2], 1.0), (cr[0], cr[1], cr[2], 1.0)
        b00 = self._v((cx - hx, y0, cz - hz), re); b10 = self._v((cx + hx, y0, cz - hz), re)
        b11 = self._v((cx + hx, y0, cz + hz), re); b01 = self._v((cx - hx, y0, cz + hz), re)
        t00 = self._v((cx - rx, y1, cz - rz), rr); t10 = self._v((cx + rx, y1, cz - rz), rr)
        t11 = self._v((cx + rx, y1, cz + rz), rr); t01 = self._v((cx - rx, y1, cz + rz), rr)
        for vs in (
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
            (t01, t11, t10, t00),
        ):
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


def build_madang_plinth(plinth, basalt, glass, em_warm):
    """
    Continuous stepped Museum Madang granite terrace matching exact b#87 footprint while
    leaving the eastern Jongchinbu notch (lx=[+24..+62], lz=[-32..+44]) 100% open!
    """
    # 1. South & West Museum Madang Plinth (covers 1928 brick wing + west forecourt + central Madang)
    plinth.box(-17.0, SKIRT_Y, 47.0, 74.0, DECK_Y - SKIRT_Y, 70.0, SKIRT_BASALT, 0.94, cap_top=True)
    plinth.box(-17.0, DECK_Y - 0.16, 47.0, 74.4, 0.18, 70.4, GRANITE_MADANG, 1.03, cap_top=True)

    # 2. Central-West Seoul Box & Sunken Courtyard Plinth (stays strictly lx <= +22 so Jongchinbu stays clear!)
    plinth.box(-18.0, SKIRT_Y, -8.0, 72.0, DECK_Y - SKIRT_Y, 44.0, SKIRT_BASALT, 0.94, cap_top=True)
    plinth.box(-18.0, DECK_Y - 0.16, -8.0, 72.4, 0.18, 44.4, GRANITE_MADANG, 1.02, cap_top=True)

    # 3. North & Northeast Contemporary Gallery Plinth (lx = -54..+56, lz = -82..-32)
    plinth.box(1.0, SKIRT_Y, -56.0, 110.0, DECK_Y - SKIRT_Y, 52.0, SKIRT_BASALT, 0.94, cap_top=True)
    plinth.box(1.0, DECK_Y - 0.16, -56.0, 110.4, 0.18, 52.4, GRANITE_MADANG, 1.02, cap_top=True)

    # Broad monumental granite entry steps along Samcheong-ro West front (-X at lx = -54.2..-57.2)
    for i in range(4):
        sy = DECK_Y - 0.36 * (i + 1)
        plinth.box(-54.4 - 0.68 * i, SKIRT_Y, 16.0, 0.74, sy - SKIRT_Y, 54.0,
                   GRANITE_STEP if i % 2 else GRANITE_MADANG, 1.01)

    # Sunken Exhibition Madang Courtyard framed by low granite bench walls & sculptural lawn strip
    # Located right between the 1928 red-brick wing and the contemporary gallery boxes!
    plinth.box(-4.0, DECK_Y + 0.02, -4.0, 26.0, 0.10, 22.0, LAWN_COURTYARD, 0.98)
    # Recessed sunken lightwell glass-walled court frame (Exhibition Madang)
    plinth.box(-4.0, DECK_Y + 0.02, 11.5, 22.0, 0.55, 0.65, GRANITE_TRIM, 1.04)
    plinth.box(-4.0, DECK_Y + 0.02, -19.5, 22.0, 0.55, 0.65, GRANITE_TRIM, 1.04)
    # Minimalist sculptural stainless/steel contemporary art frame in the Museum Madang
    basalt.box(-49.0, DECK_Y, 6.0, 0.45, 5.2, 0.45, CANOPY_STEEL, 0.98)
    basalt.box(-49.0, DECK_Y, 12.0, 0.45, 5.2, 0.45, CANOPY_STEEL, 0.98)
    basalt.box(-49.0, DECK_Y + 5.0, 9.0, 0.50, 0.50, 6.5, CANOPY_STEEL, 1.02)
    em_warm.box(-49.0, DECK_Y + 4.88, 9.0, 0.24, 0.12, 5.6, DAY_SOFFIT_LED, 1.04)


def build_historic_1928_red_brick(plinth, brick, glass, em_warm):
    """
    Historic 1928 Red-Brick Main Building (구 기무사령부 본관 / Old Defense Security Command):
    Symmetrical 2-story neoclassical red-brick landmark along the SW Samcheong-ro frontage
    (lx = -48..-22, lz = +22..+78, h = 15.6 m above origin).
    """
    cx, cz = -35.0, 50.0
    w, d = 22.0, 54.0
    h_base = 2.0
    h_body = 9.2
    y_eave = DECK_Y + h_base + h_body  # 13.35 m

    # Rusticated pale-granite ground base plinth
    plinth.box(cx, DECK_Y, cz, w + 0.7, h_base, d + 0.7, GRANITE_TRIM, 1.00, cap_top=True)
    # Main 2-story red-brick neoclassical masonry mass
    brick.box(cx, DECK_Y + h_base, cz, w, h_body, d, BRICK_HERITAGE, 1.00, cap_top=True)
    # White granite mid-floor string course & classical entablature cornice
    plinth.box(cx, DECK_Y + h_base + 4.4, cz, w + 0.45, 0.36, d + 0.45, GRANITE_TRIM, 1.04)
    plinth.box(cx, y_eave - 0.35, cz, w + 0.95, 0.55, d + 0.95, GRANITE_TRIM, 1.06, cap_top=True)

    # Rear east-extending heritage brick return wings forming the classic U-court!
    for rz in (29.0, 71.0):
        plinth.box(-14.5, DECK_Y, rz, 20.0, h_base, 13.5, GRANITE_TRIM, 0.99)
        brick.box(-14.5, DECK_Y + h_base, rz, 19.6, h_body, 13.0, BRICK_DEEP, 1.00, cap_top=True)
        plinth.box(-14.5, y_eave - 0.35, rz, 20.2, 0.50, 13.6, GRANITE_TRIM, 1.05, cap_top=True)
        glass.hip_roof(-14.5, y_eave + 0.15, rz, 20.4, 13.8, 2.5, 4.2, 3.8, SLATE_ROOF, SLATE_ROOF)

    # Iconic Projecting Central Classical Portico & Triangular Pediment facing West (-X toward Gyeongbokgung!)
    px = cx - w * 0.5 - 1.6  # lx = -47.6
    plinth.box(px, DECK_Y, cz, 3.8, h_base, 14.6, GRANITE_TRIM, 1.02)
    brick.box(px, DECK_Y + h_base, cz, 3.4, h_body + 0.8, 14.2, BRICK_WARM, 1.03, cap_top=True)
    # 4 classical granite pilasters framing the west main entrance portico
    for pz in (44.4, 48.0, 52.0, 55.6):
        plinth.box(px - 1.72, DECK_Y + h_base, pz, 0.65, h_body + 0.6, 0.72, GRANITE_TRIM, 1.05)
    # Classical stone architrave & bold triangular pediment on -X face
    plinth.box(px - 0.2, y_eave + 0.4, cz, 4.2, 0.65, 15.2, GRANITE_TRIM, 1.06, cap_top=True)
    # Pediment gable triangle on -X & +X
    x_ped = px - 2.05
    plinth.tri((x_ped, y_eave + 1.05, cz - 7.4), (x_ped, y_eave + 1.05, cz + 7.4),
               (x_ped, y_eave + 3.65, cz), GRANITE_TRIM, 1.08)
    brick.tri((x_ped - 0.04, y_eave + 1.35, cz - 5.6), (x_ped - 0.04, y_eave + 1.35, cz + 5.6),
              (x_ped - 0.04, y_eave + 3.15, cz), BRICK_DEEP, 1.00)
    # Heritage arched main entrance portal glow + stepped approach
    em_warm.quad((px - 1.76, DECK_Y + 0.3, cz - 2.2), (px - 1.76, DECK_Y + 0.3, cz + 2.2),
                 (px - 1.76, DECK_Y + 4.8, cz + 2.2), (px - 1.76, DECK_Y + 4.8, cz - 2.2), DAY_HERITAGE_W, 1.04)
    for i in range(3):
        plinth.box(px - 2.2 - i * 0.55, DECK_Y, cz, 0.62, 0.65 - i * 0.18, 9.6 + i * 0.8, GRANITE_STEP, 1.02)

    # Dark-slate hipped heritage roof over main 1928 brick wing
    glass.hip_roof(cx, y_eave + 0.15, cz, w + 1.2, d + 1.2, 2.95, 5.8, 7.5, SLATE_ROOF, SLATE_ROOF)

    # Corner granite quoins (white stone corner blocks contrasting against red brick!)
    for qx in (cx - w * 0.5, cx + w * 0.5):
        for qz in (cz - d * 0.5, cz + d * 0.5):
            plinth.box(qx, DECK_Y + h_base, qz, 0.85, h_body, 0.85, GRANITE_TRIM, 1.03)

    # Rhythmic 1928 Neoclassical Tall Windows along West (-X Samcheong-ro) & East (+X courtyard) & South (+Z)
    west_z = [26.5, 31.5, 36.5, 41.2, 58.8, 63.5, 68.5, 73.5]
    for wz in west_z:
        for fy in (DECK_Y + h_base + 0.85, DECK_Y + h_base + 5.45):
            # West front window
            wx = cx - w * 0.5 - 0.08
            em_warm.quad((wx, fy, wz - 0.85), (wx, fy, wz + 0.85),
                         (wx, fy + 2.75, wz + 0.85), (wx, fy + 2.75, wz - 0.85), DAY_HERITAGE_W, 1.00)
            plinth.box(wx - 0.08, fy - 0.16, wz, 0.24, 0.18, 2.05, GRANITE_TRIM, 1.04)
            plinth.box(wx - 0.08, fy + 2.76, wz, 0.24, 0.22, 2.05, GRANITE_TRIM, 1.06)
            # East courtyard window
            ex = cx + w * 0.5 + 0.08
            em_warm.quad((ex, fy, wz + 0.85), (ex, fy, wz - 0.85),
                         (ex, fy + 2.75, wz - 0.85), (ex, fy + 2.75, wz + 0.85), DAY_HERITAGE_W, 0.98)
    for sx in (-41.0, -35.0, -29.0):
        for fy in (DECK_Y + h_base + 0.85, DECK_Y + h_base + 5.45):
            sz = cz + d * 0.5 + 0.08
            em_warm.quad((sx - 0.85, fy, sz), (sx + 0.85, fy, sz),
                         (sx + 0.85, fy + 2.75, sz), (sx - 0.85, fy + 2.75, sz), DAY_HERITAGE_W, 1.02)
            plinth.box(sx, fy - 0.16, sz + 0.08, 2.05, 0.18, 0.24, GRANITE_TRIM, 1.04)


def add_gallery_box(basalt, brick, glass, em_warm, cx, cz, w, h, d, clad_hex,
                    fin_face=None, glass_face=None, canopy_face=None, skylight=True):
    """Minsuk Cho / Min Hyun-jun sleek monolithic dark-terracotta/basalt MMCA gallery pavilion."""
    y0 = DECK_Y
    # Monolithic museum box volume
    basalt.box(cx, y0, cz, w, h, d, clad_hex, 1.00, cap_top=True)
    # Recessed dark-steel roofline parapet & gravel roof deck
    basalt.box(cx, y0 + h, cz, w + 0.45, 0.42, d + 0.45, CANOPY_STEEL, 0.96, cap_top=True)
    basalt.box(cx, y0 + h + 0.40, cz, w - 1.6, 0.12, d - 1.6, BASALT_ROOF, 1.02, cap_top=True)

    # Rooftop clerestory gallery skylight sawtooth monitor
    if skylight:
        sw, sd = w * 0.46, d * 0.42
        basalt.box(cx, y0 + h + 0.42, cz, sw, 1.65, sd, BASALT_DARK, 1.00, cap_top=True)
        em_warm.quad((cx - sw * 0.45, y0 + h + 0.60, cz + sd * 0.5 + 0.06),
                     (cx + sw * 0.45, y0 + h + 0.60, cz + sd * 0.5 + 0.06),
                     (cx + sw * 0.45, y0 + h + 1.80, cz + sd * 0.5 + 0.06),
                     (cx - sw * 0.45, y0 + h + 1.80, cz + sd * 0.5 + 0.06), DAY_GALLERY_GL, 1.04)

    # Vertical architectural terracotta-steel facade louver fins
    if fin_face == "W":
        fx = cx - w * 0.5 - 0.28
        n_fins = max(4, int(d / 3.4))
        for i in range(n_fins):
            fz = (cz - d * 0.44) + (d * 0.88) * i / max(1, n_fins - 1)
            brick.box(fx, y0 + 4.4, fz, 0.52, h - 4.8, 0.26, TERRA_FIN, 1.02, cap_top=False)
    elif fin_face == "S":
        fz = cz + d * 0.5 + 0.28
        n_fins = max(4, int(w / 3.4))
        for i in range(n_fins):
            fx = (cx - w * 0.44) + (w * 0.88) * i / max(1, n_fins - 1)
            brick.box(fx, y0 + 4.4, fz, 0.26, h - 4.8, 0.52, TERRA_FIN, 1.02, cap_top=False)
    elif fin_face == "E":
        fx = cx + w * 0.5 + 0.28
        n_fins = max(4, int(d / 3.4))
        for i in range(n_fins):
            fz = (cz - d * 0.44) + (d * 0.88) * i / max(1, n_fins - 1)
            brick.box(fx, y0 + 4.4, fz, 0.52, h - 4.8, 0.26, TERRA_FIN, 1.00, cap_top=False)

    # Double-height transparent gallery curtainwall overlooking Madang courtyard
    gh = min(7.2, h - 2.6)
    if glass_face == "E":
        gx = cx + w * 0.5 + 0.08
        em_warm.quad((gx, y0 + 0.3, cz + d * 0.42), (gx, y0 + 0.3, cz - d * 0.42),
                     (gx, y0 + gh, cz - d * 0.42), (gx, y0 + gh, cz + d * 0.42), DAY_GALLERY_GL, 1.02)
        for mi in range(5):
            mz = (cz - d * 0.40) + (d * 0.80) * mi / 4
            glass.box(gx + 0.06, y0 + 0.2, mz, 0.16, gh - 0.1, 0.18, STEEL_MULLION, 0.96, cap_top=False)
    elif glass_face == "S":
        gz = cz + d * 0.5 + 0.08
        em_warm.quad((cx - w * 0.42, y0 + 0.3, gz), (cx + w * 0.42, y0 + 0.3, gz),
                     (cx + w * 0.42, y0 + gh, gz), (cx - w * 0.42, y0 + gh, gz), DAY_GALLERY_GL, 1.04)
        for mi in range(5):
            mx = (cx - w * 0.40) + (w * 0.80) * mi / 4
            glass.box(mx, y0 + 0.2, gz + 0.06, 0.18, gh - 0.1, 0.16, STEEL_MULLION, 0.96, cap_top=False)
    elif glass_face == "W":
        gx = cx - w * 0.5 - 0.08
        em_warm.quad((gx, y0 + 0.3, cz - d * 0.42), (gx, y0 + 0.3, cz + d * 0.42),
                     (gx, y0 + gh, cz + d * 0.42), (gx, y0 + gh, cz - d * 0.42), DAY_GALLERY_GL, 1.02)
        for mi in range(5):
            mz = (cz - d * 0.40) + (d * 0.80) * mi / 4
            glass.box(gx - 0.06, y0 + 0.2, mz, 0.16, gh - 0.1, 0.18, STEEL_MULLION, 0.96, cap_top=False)

    # Signature MMCA Bold Cantilevered Black-Steel Entrance Canopy + Night Soffit Light Strip!
    if canopy_face == "W":
        basalt.box(cx - w * 0.5 - 3.6, y0 + 4.8, cz, 7.6, 0.58, d * 0.72, CANOPY_STEEL, 1.00, cap_top=True, cap_bot=True)
        em_warm.box(cx - w * 0.5 - 3.5, y0 + 4.72, cz, 0.32, 0.10, d * 0.64, DAY_SOFFIT_LED, 1.06, cap_bot=True)
    elif canopy_face == "S":
        basalt.box(cx, y0 + 4.8, cz + d * 0.5 + 3.4, w * 0.76, 0.58, 7.2, CANOPY_STEEL, 1.00, cap_top=True, cap_bot=True)
        em_warm.box(cx, y0 + 4.72, cz + d * 0.5 + 3.3, w * 0.66, 0.10, 0.32, DAY_SOFFIT_LED, 1.06, cap_bot=True)


def build_contemporary_wings(plinth, brick, basalt, glass, em_warm):
    """
    Minsuk Cho / Min Hyun-jun contemporary MMCA Seoul monolithic gallery boxes arranged
    around the central Exhibition Madang & northern Sculpture Madang courtyards.
    """
    # 1. SEOUL BOX (서울박스) — Iconic tall central monolithic dark-terracotta/basalt pavilion (h = 19.2 m!)
    add_gallery_box(
        basalt, brick, glass, em_warm,
        cx=-34.0, cz=-4.0, w=24.0, h=15.4, d=34.0,
        clad_hex=BASALT_TERRA, fin_face="W", glass_face="S", canopy_face="W", skylight=True,
    )
    # Recessed double-height west museum main lobby glass beneath Seoul Box canopy + upper ribbon band
    em_warm.quad((-46.08, DECK_Y + 0.3, -15.5), (-46.08, DECK_Y + 0.3, 7.5),
                 (-46.08, DECK_Y + 4.6, 7.5), (-46.08, DECK_Y + 4.6, -15.5), DAY_GALLERY_GL, 1.05)
    em_warm.quad((-46.08, DECK_Y + 8.6, -14.5), (-46.08, DECK_Y + 8.6, 6.5),
                 (-46.08, DECK_Y + 11.4, 6.5), (-46.08, DECK_Y + 11.4, -14.5), DAY_GALLERY_GL, 1.02)
    for lz in (-12.0, -6.0, 0.0, 6.0):
        glass.box(-46.16, DECK_Y + 0.2, lz, 0.18, 4.5, 0.18, STEEL_MULLION, 0.96, cap_top=False)

    # 2. GLASS-WALLED SUNKEN MADANG GALLERY LINK (uniting 1928 brick wing to east pavilion!)
    # Sits strictly in lx=[-22..+18], lz=[+14..+26] — 100% clear of Jongchinbu (lx>=+26)!
    basalt.box(-2.0, DECK_Y + 6.6, 20.0, 42.0, 0.72, 12.6, CANOPY_STEEL, 1.00, cap_top=True, cap_bot=True)
    glass.box(-2.0, DECK_Y, 20.0, 39.0, 6.6, 10.6, GLASS_DARK, 1.02, cap_top=False)
    # Luminous double-height glass-walled courtyard facade facing north (-Z into Exhibition Madang!)
    em_warm.quad((16.5, DECK_Y + 0.3, 14.62), (-20.5, DECK_Y + 0.3, 14.62),
                 (-20.5, DECK_Y + 6.2, 14.62), (16.5, DECK_Y + 6.2, 14.62), DAY_GALLERY_GL, 1.05)
    for mx in (-16.0, -8.0, 0.0, 8.0, 14.0):
        glass.box(mx, DECK_Y + 0.2, 14.52, 0.22, 6.2, 0.22, STEEL_MULLION, 0.95, cap_top=False)
    # Cantilevered soffit linear light strip overlooking Exhibition Madang
    em_warm.box(-2.0, DECK_Y + 6.52, 13.9, 36.0, 0.12, 0.30, DAY_SOFFIT_LED, 1.05, cap_bot=True)

    # 3. NORTH-WEST CONTEMPORARY GALLERY BOX (Gallery 1-4, facing Samcheong-ro & Sculpture Madang)
    add_gallery_box(
        basalt, brick, glass, em_warm,
        cx=-35.0, cz=-54.0, w=30.0, h=13.2, d=42.0,
        clad_hex=BASALT_DARK, fin_face="W", glass_face="S", canopy_face="S", skylight=True,
    )
    # Ground-floor museum cafe/bookshop panoramic glazing facing Samcheong-ro (-X)
    em_warm.quad((-50.08, DECK_Y + 0.3, -72.0), (-50.08, DECK_Y + 0.3, -36.0),
                 (-50.08, DECK_Y + 4.3, -36.0), (-50.08, DECK_Y + 4.3, -72.0), DAY_GALLERY_GL, 1.04)

    # 4. NORTH-CENTRAL GALLERY BRIDGE & ART ARCHIVE WING (lx = -18..+18, lz = -74..-52)
    add_gallery_box(
        basalt, brick, glass, em_warm,
        cx=0.0, cz=-64.0, w=34.0, h=11.4, d=22.0,
        clad_hex=BASALT_TERRA, fin_face="S", glass_face="S", canopy_face=None, skylight=False,
    )

    # 5. NORTH-EAST GALLERY BOX (Multi-Project Hall & Cafe Terrace, lx = +18..+54, lz = -72..-42)
    add_gallery_box(
        basalt, brick, glass, em_warm,
        cx=36.0, cz=-56.0, w=34.0, h=12.4, d=28.0,
        clad_hex=BASALT_DARK, fin_face="E", glass_face="S", canopy_face="S", skylight=True,
    )

    # 6. SOUTH-EAST GALLERY BOX (Education & Film Theater Wing, lx = -8..+18, lz = +42..+74)
    add_gallery_box(
        basalt, brick, glass, em_warm,
        cx=6.0, cz=56.0, w=24.0, h=10.8, d=34.0,
        clad_hex=BASALT_TERRA, fin_face="E", glass_face="S", canopy_face=None, skylight=True,
    )


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plinth  = BucketBuilder("Granite_Plinth_Madang",     roughness=0.80, metallic=0.05)
    brick   = BucketBuilder("Heritage_Red_Brick",        roughness=0.82, metallic=0.04)
    basalt  = BucketBuilder("Modern_Basalt_Terracotta",  roughness=0.68, metallic=0.14)
    glass   = BucketBuilder("Gallery_Curtainwall_Steel", roughness=0.22, metallic=0.62)
    em_warm = BucketBuilder("Night_Glow_Gallery",        roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.82, 0.48), emissive_strength=1.80)

    build_madang_plinth(plinth, basalt, glass, em_warm)
    build_historic_1928_red_brick(plinth, brick, glass, em_warm)
    build_contemporary_wings(plinth, brick, basalt, glass, em_warm)

    objs = [b.to_object() for b in (plinth, brick, basalt, glass, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[mmca-seoul] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[mmca-seoul] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
