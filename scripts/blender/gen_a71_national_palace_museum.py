"""
scripts/blender/gen_a71_national_palace_museum.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A71 Jongno-gu National Palace Museum of Korea (국립고궁박물관, Gyeongbokgung SW Precinct, 1992 / 2005)
(37.576591, 126.974975, ry = +0.022 rad, demY = 38.00 m, h = 23.0 m,
 replacing c_-1_-3 #249; preserves Gyeongbokgung Heungnyemun/Yeongchumun/Gwanghwamun,
 Hyoja-ro r#65, Sajik-ro, Gyeongbokgung Station, and adjacent kiosks #244/#245/#246 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/national-palace-museum.glb`, +0 B JS), paired with
`farShapes["national-palace-museum"]` in `public/data/landmarks-meta.json`.

Architecture (strictly matching the exact surveyed 42-vertex footprint of c_-1_-3 #249):
  - Deep -4.6 m Korean dark-granite retaining skirt & monumental podium terrace (y = -4.6..+2.8 m)
    absorbing the exact 6.4 m west-to-east grade drop (40.5 m NW to 34.1 m East) seamlessly,
    with formal ceremonial granite front steps & stone plaza descending south toward Sajik-ro /
    Gyeongbokgung Station (+Z = +43.0..+47.6) and east toward Heungnyemun (+X = +42.4..+44.8).
  - Monumental Neo-Traditional Korean Royal Museum Facade (y = 2.8..16.8 m):
    * Main exhibition hall (lx = -46.2..+38.4, lz = -36.8..+29.4), NE curatorial wing
      (lx = +9.0..+47.2, lz = -41.8..-21.0), East ceremonial palace portico (lx = +38.4..+42.6,
      lz = -13.6..+6.8), and projecting South-East monumental main entrance hall
      (lx = -2.0..+30.8, lz = +29.4..+42.8), strictly preserving SW kiosks #244-#246.
    * Tall rhythmic pale-granite colonnade porticos along the South main entrance hall, South
      courtyard facade, and East Gyeongbokgung-facing ceremonial portico, backed by recessed
      dark-bronze museum lobby glazing and warm heritage column uplighting.
    * Articulated 2F pale-granite ashlar bays, carved horizontal stone stringcourses, dark-slate
      vertical pilasters, and upper museum gallery clerestory ribbon glazing.
  - Wide Overhanging Stepped Giwa-Inspired Cornice Roofs (y = 16.4..23.0 m):
    * Deep charcoal-slate stepped overhanging eaves (+2.8 m projection) with crisp layered
      cornice tiers, central raised exhibition hall hipped royal roof crown & glowing gallery
      clerestory lantern (y = 18.8..23.0 m), plus matching stepped hipped roof crowns over the
      projecting South-East entrance pavilion & East palace portico.
    * Warm heritage uplighting beneath the overhanging giwa eaves & museum gallery clerestory
      glow at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. NPM_Pale_Granite            (roughness 0.62, metallic 0.06, non-emissive)
  2. NPM_Giwa_Dark_Slate         (roughness 0.46, metallic 0.24, non-emissive)
  3. NPM_Granite_Skirt           (roughness 0.74, metallic 0.05, non-emissive)
  4. NPM_Bronze_Glass            (roughness 0.14, metallic 0.66, non-emissive)
  5. NPM_Heritage_Warm_Glow      (roughness 0.20, metallic 0.08, warm heritage eave, portico & lobby glow)
  6. NPM_Gallery_Clerestory_Glow (roughness 0.18, metallic 0.10, warm ivory museum gallery clerestory glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a71_national_palace_museum.py
"""
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "national-palace-museum.glb")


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


# Authentic National Palace Museum of Korea palette: pale Korean granite + dark royal giwa slate + bronze glass
GRANITE_PALE    = 0xdad5ca
GRANITE_TRIM    = 0xe7e2d7
GRANITE_WARM    = 0xc9c3b8
GRANITE_SKIRT   = 0x67635c
GRANITE_PLAZA   = 0xb8b2a6

SLATE_GIWA      = 0x333942
SLATE_DARK      = 0x262b33
SLATE_RIDGE     = 0x4b535f

GLASS_BRONZE    = 0x2a3a48
GLASS_CLERE     = 0x456075

DAY_HERIT_GLOW  = 0x876c4e
DAY_CLERE_GLOW  = 0x7a766c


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

    def hipped_roof(self, cx, cz, w_bot, d_bot, w_top, d_top, y0, y1, hex_c, shade=1.0, cap_top=True, cap_bot=True):
        """Stepped neo-traditional hipped giwa cornice frustum with guaranteed outward normals."""
        hxb, hzb = w_bot * 0.5, d_bot * 0.5
        hxt, hzt = w_top * 0.5, d_top * 0.5
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.07)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((cx - hxb, y0, cz - hzb), r0)
        b10 = self._v((cx + hxb, y0, cz - hzb), r0)
        b11 = self._v((cx + hxb, y0, cz + hzb), r0)
        b01 = self._v((cx - hxb, y0, cz + hzb), r0)
        t00 = self._v((cx - hxt, y1, cz - hzt), r1)
        t10 = self._v((cx + hxt, y1, cz - hzt), r1)
        t11 = self._v((cx + hxt, y1, cz + hzt), r1)
        t01 = self._v((cx - hxt, y1, cz + hzt), r1)
        faces = [
            (b01, b11, t11, t01),  # south (+Z)
            (b10, b00, t00, t10),  # north (-Z)
            (b00, b01, t01, t00),  # west (-X)
            (b11, b10, t10, t11),  # east (+X)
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


def build_national_palace_museum(granite, slate, skirt, glass, herit_glow, clere_glow):
    # =========================================================================
    # 1. DEEP -4.6 m GRANITE RETAINING SKIRT & CEREMONIAL PODIUM (y = -4.6..+2.8 m)
    #    Absorbs the 6.4 m west-to-east grade drop (40.5 m NW -> 34.1 m East) cleanly!
    #    Strictly preserves SW kiosks #244-#246 (lx = -40.7..-8.1, lz = +32.3..+40.5)!
    # =========================================================================
    y_deck = 2.8
    # Main exhibition block skirt (lx = -46.6..+39.0, lz = -37.2..+29.8)
    skirt.box(-3.8, -4.6, -3.7, 85.6, y_deck + 4.6, 67.0, GRANITE_SKIRT, 0.96, cap_top=True)
    # NE curatorial wing skirt (lx = +8.8..+47.4, lz = -42.2..-20.8)
    skirt.box(28.1, -4.6, -31.5, 38.6, y_deck + 4.6, 21.4, GRANITE_SKIRT, 0.96, cap_top=True)
    # East ceremonial portico terrace skirt (lx = +38.4..+43.4, lz = -14.2..+7.4)
    skirt.box(40.9, -4.6, -3.4, 5.2, y_deck + 4.6, 21.6, GRANITE_SKIRT, 0.98, cap_top=True)
    # South-East monumental main entrance hall podium skirt (lx = -2.4..+31.2, lz = +29.4..+43.2)
    skirt.box(14.4, -4.6, 36.3, 33.6, y_deck + 4.6, 13.8, GRANITE_SKIRT, 0.98, cap_top=True)

    # Formal ceremonial stone plaza & broad descending steps on SOUTH entrance (+Z = +43.2..+47.6)
    # (Sajik-ro / Gyeongbokgung Station Exit 5 approach; clears r#74 at lz = +51!)
    granite.box(14.4, -4.4, 45.4, 34.8, 4.2, 4.8, GRANITE_PLAZA, 1.00, cap_top=True)
    for si in range(6):
        sy = y_deck - (si + 1) * 0.44
        sz = 43.3 + si * 0.72
        granite.box(14.4, -4.2, sz, 26.0 + si * 0.8, sy + 4.2, 0.76, GRANITE_PALE, 1.03 - si * 0.015, cap_top=True)
    # Flanking royal granite cheek-walls / balustrades framing the ceremonial front steps
    for sx in (-1.0, 1.0):
        bx = 14.4 + sx * 14.8
        granite.box(bx, -0.4, 45.2, 1.4, 3.6, 4.4, GRANITE_TRIM, 1.04, cap_top=True)
        # Ceremonial stone lantern pedestals on the front plaza
        granite.box(bx, -0.2, 47.2, 1.5, 1.6, 1.5, GRANITE_PALE, 1.02, cap_top=True)
        herit_glow.box(bx, 1.4, 47.2, 0.78, 0.95, 0.78, DAY_HERIT_GLOW, 1.06, cap_top=True)
        slate.hipped_roof(bx, 47.2, 1.45, 1.45, 0.30, 0.30, 2.35, 2.90, SLATE_GIWA, 1.04)

    # Broad ceremonial east steps descending from East palace portico toward Heungnyemun (+X = +42.8..+44.8)
    for si in range(4):
        sy = y_deck - (si + 1) * 0.85
        sx = 43.0 + si * 0.55
        granite.box(sx, -4.4, -3.4, 0.60, sy + 4.4, 16.0, GRANITE_PALE, 1.02 - si * 0.02, cap_top=True)

    # =========================================================================
    # 2. MAIN NEO-TRADITIONAL EXHIBITION HALL (lx = -45.8..+38.2, lz = -36.6..+29.2)
    # =========================================================================
    # Carved pale-granite plinth water-table band (y = 2.8..3.8 m)
    granite.box(-3.8, y_deck, -3.7, 84.8, 1.0, 66.4, GRANITE_TRIM, 1.04, cap_top=True)
    # Main monumental pale-granite exhibition volume (y = 3.8..15.6 m)
    granite.box(-3.8, 3.8, -3.7, 83.6, 11.8, 65.2, GRANITE_PALE, 1.00, cap_top=True)

    # Horizontal carved granite stringcourse & dark-slate royal frieze band
    granite.box(-3.8, 9.2, -3.7, 84.6, 0.75, 66.2, GRANITE_TRIM, 1.05, cap_top=True)
    slate.box(-3.8, 14.8, -3.7, 84.8, 1.15, 66.4, SLATE_DARK, 0.98, cap_top=True)

    # Recessed museum gallery clerestory ribbon glazing around upper wall (y = 11.4..14.2 m)
    for sz in (-1.0, 1.0):
        fz = -3.7 + sz * 32.68
        glass.box(-3.8, 11.4, fz, 74.0, 2.8, 0.28, GLASS_CLERE, 1.00)
        clere_glow.box(-3.8, 11.65, fz + sz * 0.14, 71.0, 2.2, 0.20, DAY_CLERE_GLOW, 1.04)
    for sx in (-1.0, 1.0):
        fx = -3.8 + sx * 41.88
        glass.box(fx, 11.4, -3.7, 0.28, 2.8, 56.0, GLASS_CLERE, 1.00)
        clere_glow.box(fx + sx * 0.14, 11.65, -3.7, 0.20, 2.2, 53.0, DAY_CLERE_GLOW, 1.04)

    # Rhythmic tall pale-granite exterior pilasters & colonnade piers articulating West, North & South walls
    for px in (-41.0, -32.0, -23.0, -14.0, -5.0, 4.0, 13.0, 22.0, 31.0):
        granite.box(px, 3.8, -36.55, 1.55, 11.8, 0.85, GRANITE_TRIM, 1.03, cap_top=False)
    for px in (-41.0, -32.0, -23.0, -14.0, -5.0):
        granite.box(px, 3.8, 29.15, 1.65, 11.8, 1.15, GRANITE_TRIM, 1.04, cap_top=False)
    for pz in (-30.0, -20.0, -10.0, 0.0, 10.0, 20.0):
        granite.box(-45.85, 3.8, pz, 0.95, 11.8, 1.65, GRANITE_TRIM, 1.03, cap_top=False)

    # NE Curatorial Annex Wing (lx = +9.2..+47.0, lz = -41.8..-21.2, y = 2.8..15.2 m)
    granite.box(28.1, y_deck, -31.5, 37.8, 12.2, 20.6, GRANITE_WARM, 1.00, cap_top=True)
    slate.hipped_roof(28.1, -31.5, 42.2, 24.8, 35.4, 18.0, 15.0, 17.6, SLATE_GIWA, 1.02)

    # =========================================================================
    # 3. PROJECTING SOUTH-EAST MONUMENTAL COLONNADE PORTICO & MAIN ENTRANCE HALL
    #    (lx = -2.0..+30.8, lz = +29.2..+42.8, facing Sajik-ro & Gyeongbokgung Station)
    # =========================================================================
    # Recessed bronze-glazed grand royal museum lobby behind the tall granite colonnade
    glass.box(14.4, y_deck, 34.4, 30.2, 11.8, 10.6, GLASS_BRONZE, 1.00, cap_top=True)
    herit_glow.box(14.4, 3.4, 39.82, 26.8, 8.8, 0.28, DAY_HERIT_GLOW, 1.06)
    herit_glow.box(29.62, 3.4, 34.4, 0.28, 8.8, 8.8, DAY_HERIT_GLOW, 1.04)
    herit_glow.box(-0.82, 3.4, 34.4, 0.28, 8.8, 8.8, DAY_HERIT_GLOW, 1.04)

    # Tall rhythmic monumental granite colonnade portico (8 front piers + 3 side piers each flank!)
    for i in range(8):
        px = -0.8 + i * (30.4 / 7.0)
        granite.box(px, y_deck, 42.1, 1.45, 11.8, 1.55, GRANITE_TRIM, 1.05, cap_top=False)
        granite.box(px, y_deck, 42.1, 1.95, 0.85, 2.05, GRANITE_PALE, 1.02, cap_top=True)
    for pz in (33.5, 37.8):
        granite.box(-0.8, y_deck, pz, 1.45, 11.8, 1.45, GRANITE_TRIM, 1.04, cap_top=False)
        granite.box(29.6, y_deck, pz, 1.45, 11.8, 1.45, GRANITE_TRIM, 1.04, cap_top=False)

    # Deep overhanging stepped giwa-inspired portico roof crowning the South-East entrance hall!
    granite.box(14.4, 14.4, 36.0, 34.2, 1.15, 14.6, GRANITE_TRIM, 1.06, cap_top=True, cap_bot=True)
    herit_glow.box(14.4, 14.15, 42.95, 32.8, 0.32, 0.42, DAY_HERIT_GLOW, 1.08)
    slate.hipped_roof(14.4, 36.0, 38.6, 18.8, 32.2, 12.6, 15.5, 17.6, SLATE_GIWA, 1.03)
    slate.hipped_roof(14.4, 36.0, 31.8, 12.2, 24.4, 6.2, 17.6, 19.6, SLATE_DARK, 1.05)
    slate.box(14.4, 19.55, 36.0, 24.8, 0.55, 1.4, SLATE_RIDGE, 1.06, cap_top=True)

    # =========================================================================
    # 4. EAST GYEONGBOKGUNG-FACING CEREMONIAL PORTICO (lx = +38.2..+42.6, lz = -13.6..+6.8)
    # =========================================================================
    glass.box(38.8, y_deck, -3.4, 1.4, 11.4, 17.6, GLASS_BRONZE, 1.02, cap_top=True)
    herit_glow.box(39.62, 3.6, -3.4, 0.28, 8.2, 15.6, DAY_HERIT_GLOW, 1.06)
    for i in range(6):
        pz = -12.4 + i * (18.0 / 5.0)
        granite.box(42.0, y_deck, pz, 1.35, 11.6, 1.35, GRANITE_TRIM, 1.05, cap_top=False)
    granite.box(40.4, 14.2, -3.4, 5.4, 1.1, 21.4, GRANITE_TRIM, 1.06, cap_top=True, cap_bot=True)
    herit_glow.box(42.85, 13.95, -3.4, 0.36, 0.32, 20.2, DAY_HERIT_GLOW, 1.08)
    slate.hipped_roof(40.4, -3.4, 7.6, 24.8, 4.6, 19.2, 15.3, 17.4, SLATE_GIWA, 1.04)

    # =========================================================================
    # 5. WIDE OVERHANGING STEPPED GIWA-INSPIRED MAIN ROOF & CLERESTORY LANTERN
    #    (y = 15.9 .. 23.0 m)
    # =========================================================================
    # Warm heritage eave uplighting tucked cleanly under the wide overhanging giwa eaves
    herit_glow.box(-3.8, 15.72, 29.55, 84.0, 0.32, 0.42, DAY_HERIT_GLOW, 1.06)
    herit_glow.box(-3.8, 15.72, -36.95, 84.0, 0.32, 0.42, DAY_HERIT_GLOW, 1.04)
    herit_glow.box(-46.15, 15.72, -3.7, 0.42, 0.32, 66.0, DAY_HERIT_GLOW, 1.04)
    herit_glow.box(38.55, 15.72, -3.7, 0.42, 0.32, 66.0, DAY_HERIT_GLOW, 1.06)

    # Tier 1 wide overhanging stepped giwa cornice roof (+3.0 m eaves!)
    slate.hipped_roof(-3.8, -3.7, 90.4, 72.0, 81.0, 62.6, 15.95, 18.2, SLATE_GIWA, 1.02)
    # Stepped granite roof parapet collar
    granite.box(-3.8, 18.2, -3.7, 74.0, 0.75, 55.6, GRANITE_TRIM, 1.04, cap_top=True)

    # Raised central museum gallery clerestory lantern (y = 18.95..20.7 m) glowing warmly at night!
    glass.box(-3.8, 18.95, -3.7, 56.0, 1.75, 38.0, GLASS_CLERE, 1.04, cap_top=True)
    clere_glow.box(-3.8, 19.15, -3.7, 56.28, 1.35, 38.28, DAY_CLERE_GLOW, 1.06, cap_top=False)

    # Tier 2 upper royal hipped giwa cornice roof crowning the clerestory lantern (y = 20.6..23.0 m)
    slate.hipped_roof(-3.8, -3.7, 61.6, 43.6, 48.0, 26.0, 20.6, 22.65, SLATE_DARK, 1.05)
    # Monumental dark-slate Korean palace roof ridge spine (용마루, y = 22.65..23.1 m)
    slate.box(-3.8, 22.6, -3.7, 48.8, 0.55, 2.2, SLATE_RIDGE, 1.08, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite    = BucketBuilder("NPM_Pale_Granite",            roughness=0.62, metallic=0.06)
    slate      = BucketBuilder("NPM_Giwa_Dark_Slate",         roughness=0.46, metallic=0.24)
    skirt      = BucketBuilder("NPM_Granite_Skirt",           roughness=0.74, metallic=0.05)
    glass      = BucketBuilder("NPM_Bronze_Glass",            roughness=0.14, metallic=0.66)
    herit_glow = BucketBuilder("NPM_Heritage_Warm_Glow",      roughness=0.20, metallic=0.08,
                               emissive_rgb=(1.00, 0.78, 0.42), emissive_strength=1.78)
    clere_glow = BucketBuilder("NPM_Gallery_Clerestory_Glow", roughness=0.18, metallic=0.10,
                               emissive_rgb=(0.98, 0.94, 0.84), emissive_strength=1.65)

    build_national_palace_museum(granite, slate, skirt, glass, herit_glow, clere_glow)

    objs = [b.to_object() for b in (granite, slate, skirt, glass, herit_glow, clere_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[national-palace-museum] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[national-palace-museum] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
