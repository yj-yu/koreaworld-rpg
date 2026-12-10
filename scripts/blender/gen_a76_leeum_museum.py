"""
scripts/blender/gen_a76_leeum_museum.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A76 Yongsan-gu Leeum Museum of Art (리움미술관, Mario Botta + Jean Nouvel + Rem Koolhaas, 2004)
(37.538480, 126.999080, ry = -0.3600 rad, demY = 62.95 m, h = 24.5 m,
 replacing c_3_6 #218 [Museum 1 & Museum 2] and c_3_6 #321 [Samsung Child Education & Culture Center];
 strictly preserves Itaewon-ro 55-gil r#53 on South, r#57 on North, and neighbors #219/#339/#334 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/leeum-museum.glb`, +0 B JS), paired with
`farShapes["leeum-museum"]` in `public/data/landmarks-meta.json`.

Architecture (world-famous architectural triad terraced into the steep Namsan southern slope):
  - Multi-Level Granite Courtyard Retaining Terraces & Grand Sunken Entry Steps:
    * Seamlessly absorbs the 18 m NW-to-SE Hannam-dong hillside drop (DEM +11.5 m at NW -> -7.2 m at SE)
      with stepped pale-granite sculpture terraces, deep dark-basalt retaining skirts, and warm
      architectural step-wall uplighting, staying strictly at lz <= +14.5 to clear r#53 (+17.5).
  - Building 1: Mario Botta's Museum 1 (lx = -1..+19, lz = -24..+10, y = +3.0..+20.5 m):
    * Distinctive warm terracotta-brick inverted truncated cone (flaring outward from R=6.0 m at
      base to R=8.8 m at crown) with horizontal stepped brick ribs, recessed glowing vertical
      skylight cleft, and glazed circular rotunda oculus lantern.
    * Grounded on a stepped fortress-like terracotta-brick rectangular gallery plinth with crisp
      stone coping and recessed entrance portal opening onto the central sculpture deck.
  - Building 2: Jean Nouvel's Museum 2 (lx = +20..+38, lz = -20..+12, y = -2.2..+15.6 m):
    * Iconic cantilevered dark rusted stainless-steel & patinated bronze contemporary gallery boxes
      suspended asymmetrically over a sunken stone sculpture garden & recessed pale-glass curtain wall.
    * Sharp horizontal & vertical recessed gallery glazing slits emitting soft warm museum light.
  - Building 3: Rem Koolhaas's Samsung Child Education & Culture Center (lx = -47..-8, lz = -14..+13):
    * Dramatic monolithic floating black-concrete "Black Box" (y = +14.5..+24.2 m) cantilevered boldly
      over a luminous recessed glass lobby atrium & faceted architectural glass-cone stairwell,
      anchored on upper Hannam-dong stone terraces (+8.5 m West / +4.2 m East).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. LEEUM_Botta_Terracotta    (roughness 0.72, metallic 0.04, non-emissive)
  2. LEEUM_Nouvel_Rusted_Steel (roughness 0.42, metallic 0.62, non-emissive)
  3. LEEUM_Koolhaas_Black_Conc (roughness 0.78, metallic 0.08, non-emissive)
  4. LEEUM_Stone_Terrace       (roughness 0.66, metallic 0.05, non-emissive)
  5. LEEUM_Museum_Glass        (roughness 0.10, metallic 0.72, non-emissive)
  6. LEEUM_Gallery_Glow        (roughness 0.18, metallic 0.08, warm museum rotunda, slits & lobby glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a76_leeum_museum.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "leeum-museum.glb")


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


# Authentic Leeum Museum of Art architectural triad palette
BOTTA_TERRA     = 0xb45c3c
BOTTA_BRICK_DK  = 0x984a2f
BOTTA_BAND      = 0xc66d4a

NOUVEL_RUST     = 0x624739
NOUVEL_PATINA   = 0x765544
NOUVEL_DARK     = 0x45352d

KOOLHAAS_BLACK  = 0x24262a
KOOLHAAS_CHAR   = 0x32353a
KOOLHAAS_STEEL  = 0x5c626a

STONE_LIGHT     = 0xd6d0c4
STONE_PLAZA     = 0xc4bdb0
STONE_SKIRT     = 0x5b5854

GLASS_MUSEUM    = 0x34526a
GLASS_LOBBY     = 0x436884

DAY_GALLERY_GLW = 0x425e74
DAY_PLAZA_GLW   = 0x9a8564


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
        c0 = hex_rgb(hex_c, shade * 0.93)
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

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            bvs.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            tvs.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.05:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((tc, tvs[j], tvs[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and r_bot > 0.05:
            bc = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bc, bvs[i], bvs[j])).smooth = False
                except ValueError:
                    pass

    def ring(self, cx, cz, r_in, r_out, y0, y1, segs, hex_c, shade=1.0, smooth=True):
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ob, ot, ib, it = [], [], [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            ob.append(self._v((cx + r_out * ca, y0, cz + r_out * sa), r0))
            ot.append(self._v((cx + r_out * ca, y1, cz + r_out * sa), r1))
            ib.append(self._v((cx + r_in * ca, y0, cz + r_in * sa), r0))
            it.append(self._v((cx + r_in * ca, y1, cz + r_in * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            for vs, sm in (
                ((ob[j], ob[i], ot[i], ot[j]), smooth),
                ((ot[j], ot[i], it[i], it[j]), smooth),
                ((ob[i], ob[j], ib[j], ib[i]), False),
                ((ib[i], ib[j], it[j], it[i]), smooth),
            ):
                try:
                    self.bm.faces.new(vs).smooth = sm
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


def build_leeum_museum(botta, nouvel, koolhaas, stone, glass, glow):
    # =========================================================================
    # 1. MULTI-LEVEL STONE COURTYARD TERRACES & RETAINING WALLS (Namsan Slope)
    #    Strictly inside lz <= +14.5 to preserve Itaewon-ro 55-gil r#53 (+17.5)!
    # =========================================================================
    # West Upper Terrace supporting Rem Koolhaas center (DEM +4.1..+11.5 m -> deck +8.5 m / +4.2 m)
    stone.box(-37.0, 0.5, -1.0, 21.0, 8.2, 26.5, STONE_SKIRT, 0.96, cap_top=True)
    stone.box(-37.0, 8.4, -1.0, 21.4, 0.45, 26.9, STONE_PLAZA, 1.02, cap_top=True)
    stone.box(-17.5, -3.5, 0.5, 19.0, 8.2, 26.0, STONE_SKIRT, 0.97, cap_top=True)
    stone.box(-17.5, 4.4, 0.5, 19.4, 0.45, 26.4, STONE_LIGHT, 1.03, cap_top=True)

    # Central Botta Museum 1 Terrace & Sculpture Forecourt (DEM -3.7..+2.3 m -> deck +3.0 m, skirt -7.5 m)
    stone.box(9.0, -7.5, -6.0, 23.0, 10.5, 39.0, STONE_SKIRT, 0.96, cap_top=True)
    stone.box(9.0, 2.7, -6.0, 23.4, 0.45, 39.4, STONE_LIGHT, 1.04, cap_top=True)

    # East Lower Sculpture Garden Deck for Jean Nouvel Museum 2 (DEM -7.2..-2.3 m -> deck -2.2 m, skirt -10.0 m)
    stone.box(29.0, -10.0, -4.0, 19.0, 7.8, 34.0, STONE_SKIRT, 0.95, cap_top=True)
    stone.box(29.0, -2.4, -4.0, 19.4, 0.42, 34.4, STONE_PLAZA, 1.01, cap_top=True)

    # Welcoming South Stepped Granite Entry Stairs & Sculpture Court connecting Itaewon-ro 55-gil
    for si in range(6):
        sy_top = 3.0 - (si + 1) * 0.72
        sz_pos = 10.6 + si * 0.65
        stone.box(0.5, -7.5, sz_pos, 18.0, sy_top + 7.5, 0.70, STONE_LIGHT, 1.03 - si * 0.015, cap_top=True)
    # Warm courtyard wall accent light strip welcoming visitors from the south street
    glow.box(0.5, 1.2, 14.35, 16.5, 0.28, 0.22, DAY_PLAZA_GLW, 1.08)
    glow.box(-17.5, 4.15, 13.75, 16.0, 0.28, 0.22, DAY_PLAZA_GLW, 1.06)

    # =========================================================================
    # 2. BUILDING 1: MARIO BOTTA'S MUSEUM 1 (lx = +0..+19, lz = -24..+10)
    #    Iconic Terracotta-Brick Inverted Truncated Cone + Fortress Rotunda Podium
    # =========================================================================
    # Fortress-like terracotta-brick rectangular gallery plinth (y = 3.0..10.2 m)
    botta.box(9.2, 3.0, -5.0, 18.2, 7.2, 26.0, BOTTA_TERRA, 1.00, cap_top=True)
    # Crisp horizontal stepped brick belt courses wrapping the fortress podium
    for yb in (4.8, 7.4, 9.8):
        botta.box(9.2, yb, -5.0, 18.7, 0.55, 26.5, BOTTA_BAND, 1.04, cap_top=True)
    stone.box(9.2, 10.2, -5.0, 18.9, 0.45, 26.7, STONE_LIGHT, 1.04, cap_top=True)

    # Recessed monumental glass entrance gallery & warm evening lobby glow facing South courtyard
    glass.box(9.2, 3.4, 8.15, 10.4, 5.2, 0.35, GLASS_LOBBY, 1.04)
    glow.box(9.2, 3.8, 8.32, 9.4, 4.4, 0.22, DAY_GALLERY_GLW, 1.08)
    # Iconic deep vertical glazed stairwell cleft sliced down the south terracotta facade
    glass.box(9.2, 10.2, 7.8, 2.2, 8.8, 1.4, GLASS_MUSEUM, 1.05, cap_top=True)
    glow.box(9.2, 10.6, 8.45, 1.8, 8.0, 0.22, DAY_GALLERY_GLW, 1.09)

    # WORLD-FAMOUS MARIO BOTTA INVERTED TRUNCATED TERRACOTTA CONE (cx = +9.6, cz = -13.5, y = 6.5..20.5 m)
    # Flaring outward dramatically from R = 6.2 m at base to R = 9.0 m at crown!
    bx, bz = 9.6, -13.5
    botta.frustum(bx, bz, 6.2, 9.0, 6.5, 19.6, 22, BOTTA_TERRA, 1.03, cap_top=True, cap_bot=True)
    # Stepped horizontal terracotta brick relief bands tracing the flared conical profile!
    for ti in range(5):
        frac = (ti + 0.5) / 5.0
        yt = 7.4 + ti * 2.5
        rt = 6.2 + (9.0 - 6.2) * frac
        botta.ring(bx, bz, rt - 0.15, rt + 0.28, yt, yt + 0.42, 22, BOTTA_BAND if ti % 2 == 0 else BOTTA_BRICK_DK, 1.05)
    # Crown stone parapet ring + recessed glowing circular museum skylight oculus drum (y = 19.6..21.2 m)
    stone.ring(bx, bz, 7.6, 9.15, 19.6, 20.4, 22, STONE_LIGHT, 1.06)
    glass.frustum(bx, bz, 7.2, 6.4, 19.8, 21.0, 20, GLASS_MUSEUM, 1.06, cap_top=True)
    glow.frustum(bx, bz, 7.36, 6.56, 20.0, 20.85, 20, DAY_GALLERY_GLW, 1.09, cap_top=False)

    # Secondary Botta stepped terracotta cylindrical rotunda drum on the south-west corner (cx = +2.6, cz = +3.5)
    botta.frustum(2.6, 3.5, 5.2, 5.2, 3.0, 14.4, 18, BOTTA_BRICK_DK, 1.02, cap_top=True)
    botta.ring(2.6, 3.5, 5.1, 5.55, 8.8, 9.4, 18, BOTTA_BAND, 1.05)
    stone.ring(2.6, 3.5, 4.6, 5.45, 14.4, 15.0, 18, STONE_LIGHT, 1.05)
    glow.frustum(2.6, 3.5, 4.85, 4.45, 14.9, 15.8, 18, DAY_GALLERY_GLW, 1.07, cap_top=True)

    # =========================================================================
    # 3. BUILDING 2: JEAN NOUVEL'S MUSEUM 2 (lx = +20..+38, lz = -20..+12)
    #    Dark Rusted Stainless-Steel Cantilevered Contemporary Gallery Boxes
    # =========================================================================
    # Recessed luminous glass exhibition base opening onto the sunken sculpture court (y = -2.0..+4.8 m)
    glass.box(29.0, -2.0, -3.5, 15.2, 6.8, 26.5, GLASS_LOBBY, 1.03, cap_top=True)
    glow.box(29.0, -1.2, 9.85, 13.6, 5.2, 0.24, DAY_GALLERY_GLW, 1.08)
    glow.box(36.70, -1.2, -3.5, 0.24, 5.2, 23.0, DAY_GALLERY_GLW, 1.06)
    # Slim dark-steel structural columns framing the recessed glass sculpture court
    for nz in (-14.5, -5.5, 3.5, 9.4):
        nouvel.box(36.8, -2.0, nz, 0.52, 6.8, 0.52, NOUVEL_DARK, 1.04, cap_top=False)

    # Stacked & asymmetrically cantilevered dark rusted stainless-steel gallery boxes (y = 4.6..15.6 m)
    # Lower main rusted-steel gallery volume (cantilevering South & East over the sunken court!)
    nouvel.box(29.2, 4.6, -2.0, 17.6, 5.4, 29.5, NOUVEL_RUST, 1.02, cap_top=True, cap_bot=True)
    # Upper offset cantilevered contemporary art box (projecting boldly South-East!)
    nouvel.box(30.4, 9.8, 2.2, 16.4, 5.6, 20.5, NOUVEL_PATINA, 1.04, cap_top=True, cap_bot=True)
    # North stepped gallery box linking subtly toward Botta's Museum 1
    nouvel.box(27.5, 9.8, -13.0, 15.2, 4.4, 12.6, NOUVEL_DARK, 1.01, cap_top=True, cap_bot=True)

    # Signature Jean Nouvel razor-sharp recessed glowing gallery window slits slicing the dark steel boxes!
    for sy, sh, sz_c, sd in (
        (6.4, 1.55, -2.0, 24.0),
        (11.6, 1.75, 2.2, 16.5),
    ):
        glow.box(38.08, sy, sz_c, 0.22, sh, sd, DAY_GALLERY_GLW, 1.07)
    glow.box(30.4, 11.4, 12.55, 13.4, 1.85, 0.22, DAY_GALLERY_GLW, 1.09)
    glow.box(29.2, 6.2, 12.85, 14.0, 1.55, 0.22, DAY_GALLERY_GLW, 1.08)
    # Crisp vertical patinated-steel panel seam ribs on Museum 2 East facade
    for mz in (-14.0, -7.0, 0.0, 7.0, 11.5):
        nouvel.box(38.12, 4.6, mz, 0.28, 10.8, 0.34, NOUVEL_DARK, 1.05, cap_top=False)

    # =========================================================================
    # 4. BUILDING 3: REM KOOLHAAS'S SAMSUNG CHILD EDUCATION & CULTURE CENTER
    #    (lx = -47..-8, lz = -14..+13) -- Floating Black-Concrete Box over Glass Atrium!
    # =========================================================================
    # Luminous double-height recessed glazed lobby & gallery hall under the floating Black Box (y = 8.4..14.6 m)
    glass.box(-26.5, 8.4, -0.5, 31.0, 6.2, 18.5, GLASS_LOBBY, 1.04, cap_top=True)
    glow.box(-26.5, 9.0, 8.88, 28.5, 4.8, 0.24, DAY_GALLERY_GLW, 1.09)
    glow.box(-10.88, 9.0, -0.5, 0.24, 4.8, 16.0, DAY_GALLERY_GLW, 1.07)
    # Dramatic diagonal concrete & glass bridge/ramp descending from the upper Koolhaas lobby to Central Courtyard
    koolhaas.box(-11.2, 4.6, 6.2, 9.6, 4.2, 8.2, KOOLHAAS_CHAR, 1.02, cap_top=True)
    glass.box(-11.2, 8.8, 6.2, 8.8, 4.6, 7.4, GLASS_MUSEUM, 1.05, cap_top=True)
    glow.box(-11.2, 9.3, 10.0, 7.6, 3.6, 0.22, DAY_GALLERY_GLW, 1.08)

    # Iconic Rem Koolhaas Sculpted Concrete Pier Columns supporting the cantilevered Black Box
    for px in (-41.5, -28.0, -14.5):
        koolhaas.box(px, 8.4, 9.4, 1.65, 6.2, 1.65, KOOLHAAS_CHAR, 1.02, cap_top=False)
        koolhaas.box(px, 8.4, -10.0, 1.65, 6.2, 1.65, KOOLHAAS_CHAR, 1.00, cap_top=False)

    # MONOLITHIC FLOATING BLACK-CONCRETE "BLACK BOX" (lx = -46.5..-10.5, lz = -12.0..+10.5, y = 14.5..24.2 m)
    koolhaas.box(-28.5, 14.5, -0.75, 36.0, 9.7, 22.5, KOOLHAAS_BLACK, 1.02, cap_top=True, cap_bot=True)
    # Subtle architectural black-concrete shadow reveal & top steel coping frame
    koolhaas.box(-28.5, 23.8, -0.75, 36.5, 0.55, 23.0, KOOLHAAS_STEEL, 1.06, cap_top=True)
    # Warm soffit wash lighting underneath the cantilevered Black Box belly!
    glow.box(-28.5, 14.32, 9.6, 33.0, 0.24, 1.8, DAY_PLAZA_GLW, 1.09, cap_top=False, cap_bot=True)
    # Sleek recessed horizontal clerestory window slit on the South-East Black Box corner
    glass.box(-20.0, 18.2, 10.56, 16.0, 2.4, 0.24, GLASS_MUSEUM, 1.04)
    glow.box(-20.0, 18.5, 10.72, 14.8, 1.8, 0.18, DAY_GALLERY_GLW, 1.08)

    # Signature Koolhaas sculptural faceted glass-and-steel skylight cone crowning the Black Box
    glass.frustum(-34.0, -1.5, 5.6, 3.8, 24.2, 26.8, 12, GLASS_LOBBY, 1.06, cap_top=True)
    glow.frustum(-34.0, -1.5, 5.76, 3.96, 24.5, 26.4, 12, DAY_GALLERY_GLW, 1.07, cap_top=False)
    koolhaas.ring(-34.0, -1.5, 3.5, 4.1, 26.7, 27.1, 12, KOOLHAAS_STEEL, 1.06)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    botta    = BucketBuilder("LEEUM_Botta_Terracotta",    roughness=0.72, metallic=0.04)
    nouvel   = BucketBuilder("LEEUM_Nouvel_Rusted_Steel", roughness=0.42, metallic=0.62)
    koolhaas = BucketBuilder("LEEUM_Koolhaas_Black_Conc", roughness=0.78, metallic=0.08)
    stone    = BucketBuilder("LEEUM_Stone_Terrace",       roughness=0.66, metallic=0.05)
    glass    = BucketBuilder("LEEUM_Museum_Glass",        roughness=0.10, metallic=0.72)
    glow     = BucketBuilder("LEEUM_Gallery_Glow",        roughness=0.18, metallic=0.08,
                             emissive_rgb=(1.00, 0.85, 0.56), emissive_strength=1.88)

    build_leeum_museum(botta, nouvel, koolhaas, stone, glass, glow)

    objs = [b.to_object() for b in (botta, nouvel, koolhaas, stone, glass, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[leeum-museum] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[leeum-museum] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
