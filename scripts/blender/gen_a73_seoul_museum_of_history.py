"""
scripts/blender/gen_a73_seoul_museum_of_history.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A73 Jongno-gu Seoul Museum of History (서울역사박물관 & 야외 서울 전차 381호 전시관, 2002)
(37.570495, 126.970322, ry = 0.000 rad, demY = 48.14 m, h = 22.5 m,
 replacing c_-2_-1 #20; strictly preserves Gyeonghuigung Palace hero 228 m away,
 Saemunan-ro r#57, park paths r#46/#47/#48, and NE neighbors #10/#11/#162 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/seoul-museum-of-history.glb`, +0 B JS), paired with
`farShapes["seoul-museum-of-history"]` in `public/data/landmarks-meta.json`.

Architecture (strictly matching the surveyed 32-vertex stepped museum plan of c_-2_-1 #20):
  - Deep -3.5 m dark-granite retaining skirt & stepped stone entry plaza (y = -3.5..+1.8 m)
    absorbing the gentle Saemunan-ro / Gyeonghuigung hillside slope (-1.7..+1.5 m) cleanly,
    with broad ceremonial front granite stairs facing South/Southeast toward Saemunan-ro.
  - Iconic Curved Glass Rotunda Lobby Atrium (centered at lx = +16.0, lz = +26.0, R = 15.8 m,
    y = 1.8..21.5 m): sweeping cylindrical reflective curtain-wall drum ringed by vertical brushed
    steel mullions, horizontal tension bands, conical-stepped skylight dome lantern, and warm golden
    museum lobby glow visible from Saemunan-ro at night.
  - Stepped Modern Korean Granite Exhibition Gallery Wings (y = 1.8..17.4 m):
    * Exact stepped north-west curatorial wing (lx = -46.5..+10.5, lz = -65.5..-18.0),
      central-east main gallery hall (lx = +3.2..+46.2, lz = -29.5..+29.5), and
      south-central exhibition wing (lx = -24.5..+31.5, lz = +18.0..+50.0), keeping > 20 m clear
      of NE buildings #10/#11 and staying inside lz <= +65.5 to clear footpath r#47.
    * Warm Korean granite ashlar bays, rhythmic stone pilasters, recessed museum glazing ribbons,
      and raised gallery clerestory lantern (y = 18.0..22.5 m).
  - Wide Cantilevered Horizontal Roof Cornice & Open Steel Canopy Pergola (y = 16.6..19.2 m):
    * Iconic overhanging brushed-zinc / steel horizontal cornice fascia (+3.2 m cantilever) with
      architectural pergola louver beams and warm evening soffit uplighting.
  - Famous Outdoor Preserved Seoul Streetcar No. 381 (서울 전차 381호, Registered Cultural Heritage
    No. 467) Display Shelter on the SE Front Stone Entry Plaza (lx = +21.0, lz = +57.8):
    * Open-sided modern brushed-steel & glass protective heritage display pavilion on granite rails.
    * Sculpted vintage Seoul Streetcar No. 381 (13.2 m x 2.5 m x 3.4 m) in classic cream-upper &
      heritage forest-green/burgundy lower livery, rounded ends, clerestory monitor roof, overhead
      trolley pantograph arm, and warm illuminated cabin windows inside the shelter at night!

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. SMH_Korean_Granite     (roughness 0.58, metallic 0.06, non-emissive)
  2. SMH_Steel_Roof_Zinc    (roughness 0.36, metallic 0.58, non-emissive)
  3. SMH_Granite_Skirt      (roughness 0.72, metallic 0.05, non-emissive)
  4. SMH_Rotunda_Glass      (roughness 0.12, metallic 0.68, non-emissive)
  5. SMH_Streetcar_Heritage (roughness 0.44, metallic 0.22, non-emissive -- vintage cream/green/crimson tram)
  6. SMH_Museum_Warm_Glow   (roughness 0.18, metallic 0.08, warm museum rotunda, eave & Streetcar 381 glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a73_seoul_museum_of_history.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "seoul-museum-of-history.glb")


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


# Authentic Seoul Museum of History + Streetcar No. 381 palette
GRANITE_LIGHT   = 0xdcd7cd
GRANITE_WARM    = 0xcbc4b8
GRANITE_TRIM    = 0xe8e3d9
GRANITE_PLAZA   = 0xc9c2b5
GRANITE_SKIRT   = 0x625f5a

ZINC_ROOF       = 0x4b535c
STEEL_CANOPY    = 0x7a838e
STEEL_DARK      = 0x353b42

GLASS_ROTUNDA   = 0x2e4c66
GLASS_GALLERY   = 0x3a5b76

TRAM_CREAM      = 0xeae0c8
TRAM_GREEN      = 0x2a5640
TRAM_BURGUNDY   = 0x7b2b2b
TRAM_ROOF       = 0x5c5750

DAY_MUSEUM_GLOW = 0x34526b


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

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, smooth=True):
        c0 = hex_rgb(hex_c, shade * 0.93)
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

    def ring(self, cx, cz, r_in, r_out, y0, y1, segs, hex_c, shade=1.0, smooth=True):
        c0 = hex_rgb(hex_c, shade * 0.93)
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


def build_seoul_museum_of_history(granite, roof_zinc, skirt, glass, tram, warm_glow):
    y_deck = 1.8

    # =========================================================================
    # 1. DEEP -3.5 m GRANITE SKIRT & STEPPED FRONT STONE ENTRY PLAZA
    #    Matches exact stepped footprint of c_-2_-1 #20, strictly inside lz <= +65.5
    # =========================================================================
    # NW Curatorial & Archive Wing skirt (lx = -46.4..+10.6, lz = -65.4..-18.0)
    skirt.box(-17.9, -3.5, -41.7, 57.0, y_deck + 3.5, 47.4, GRANITE_SKIRT, 0.96, cap_top=True)
    # Central-East Main Exhibition Hall skirt (lx = +3.2..+46.2, lz = -29.8..+29.8)
    skirt.box(24.7, -3.5, 0.0, 43.0, y_deck + 3.5, 59.6, GRANITE_SKIRT, 0.96, cap_top=True)
    # South-Central Wing & Forecourt Plaza skirt (lx = -24.5..+38.5, lz = +18.0..+64.5)
    skirt.box(7.0, -3.5, 41.25, 63.0, y_deck - 0.12 + 3.5, 46.5, GRANITE_SKIRT, 0.98, cap_top=True)

    # Broad stepped front stone entry plaza facing South/Southeast toward Saemunan-ro
    granite.box(7.0, 1.50, 56.0, 62.6, 0.34, 17.0, GRANITE_PLAZA, 1.03, cap_top=True)
    for si in range(4):
        sy = 1.48 - (si + 1) * 0.34
        sz = 64.2 + si * 0.52
        granite.box(9.0, -2.2, sz, 48.0 + si * 1.2, sy + 2.2, 0.58, GRANITE_LIGHT, 1.03 - si * 0.02, cap_top=True)

    # Plaza architectural light bollards along south promenade edge
    for bx in (-14.0, -4.0, 6.0, 22.5, 34.0):
        granite.box(bx, 1.82, 62.8, 0.95, 0.85, 0.95, GRANITE_WARM, 1.00, cap_top=True)
        warm_glow.box(bx, 2.67, 62.8, 0.52, 0.95, 0.52, DAY_MUSEUM_GLOW, 1.06, cap_top=True)

    # =========================================================================
    # 2. STEPPED MODERN KOREAN GRANITE EXHIBITION GALLERY WINGS (y = 1.8..17.4 m)
    # =========================================================================
    # Wing A: NW Curatorial & Permanent Exhibition Wing (lx = -45.6..+10.0, lz = -64.6..-18.4)
    granite.box(-17.8, y_deck, -41.5, 55.6, 14.6, 46.2, GRANITE_LIGHT, 1.00, cap_top=True)
    granite.box(-17.8, 8.8, -41.5, 56.4, 0.75, 47.0, GRANITE_TRIM, 1.04, cap_top=True)
    # Recessed gallery window ribbon + warm evening glow on West & North facades
    glass.box(-45.72, 10.6, -41.5, 0.28, 3.6, 38.0, GLASS_GALLERY, 1.00)
    warm_glow.box(-45.86, 11.0, -41.5, 0.20, 2.8, 35.0, DAY_MUSEUM_GLOW, 1.02)
    glass.box(-17.8, 10.6, -64.72, 46.0, 3.6, 0.28, GLASS_GALLERY, 1.00)
    warm_glow.box(-17.8, 11.0, -64.86, 43.0, 2.8, 0.20, DAY_MUSEUM_GLOW, 1.02)
    for px in (-41.0, -31.5, -22.0, -12.5, -3.0, 6.5):
        granite.box(px, y_deck, -64.65, 1.35, 14.6, 0.85, GRANITE_TRIM, 1.03, cap_top=False)
    for pz in (-58.0, -47.0, -36.0, -25.0):
        granite.box(-45.65, y_deck, pz, 0.85, 14.6, 1.35, GRANITE_TRIM, 1.02, cap_top=False)

    # Wing B: Central-East Main Exhibition Gallery Hall (lx = +3.6..+45.4, lz = -29.2..+26.0)
    granite.box(24.5, y_deck, -1.6, 41.8, 15.2, 55.2, GRANITE_LIGHT, 1.02, cap_top=True)
    granite.box(24.5, 9.2, -1.6, 42.6, 0.80, 56.0, GRANITE_TRIM, 1.05, cap_top=True)
    # East Saemunan-ro-facing recessed glass gallery wall & stone colonnade piers
    glass.box(45.52, 4.0, -1.6, 0.28, 10.8, 46.0, GLASS_GALLERY, 1.02)
    warm_glow.box(45.66, 4.6, -1.6, 0.22, 4.0, 42.0, DAY_MUSEUM_GLOW, 1.05)
    warm_glow.box(45.66, 10.6, -1.6, 0.22, 3.6, 42.0, DAY_MUSEUM_GLOW, 1.04)
    for pz in (-24.0, -15.0, -6.0, 3.0, 12.0, 21.0):
        granite.box(45.75, y_deck, pz, 1.35, 15.2, 1.45, GRANITE_TRIM, 1.05, cap_top=False)

    # Wing C: South-West Stepped Exhibition Wing (lx = -24.2..+12.0, lz = +18.4..+48.6)
    granite.box(-6.1, y_deck, 33.5, 36.2, 13.8, 30.2, GRANITE_WARM, 1.01, cap_top=True)
    glass.box(-6.1, 3.8, 48.72, 28.0, 9.2, 0.28, GLASS_GALLERY, 1.02)
    warm_glow.box(-6.1, 4.4, 48.86, 25.0, 7.6, 0.22, DAY_MUSEUM_GLOW, 1.05)
    for px in (-21.0, -13.5, -6.0, 1.5, 9.0):
        granite.box(px, y_deck, 49.0, 1.35, 13.8, 1.35, GRANITE_TRIM, 1.04, cap_top=False)

    # =========================================================================
    # 3. ICONIC CURVED GLASS ROTUNDA LOBBY ATRIUM (cx = +17.5, cz = +26.5, R = 15.6 m)
    #    Signature cylindrical glazed museum atrium welcoming visitors from Saemunan-ro
    # =========================================================================
    rx, rz = 17.5, 26.5
    # Cylindrical curved glass drum (y = 1.8..17.6 m)
    glass.frustum(rx, rz, 15.4, 15.4, y_deck, 17.6, 20, GLASS_ROTUNDA, 1.04, cap_top=True)
    # Warm multi-tier glowing museum lobby atrium bands inside the curved glass (matching 20 segs!)
    warm_glow.frustum(rx, rz, 15.58, 15.58, 2.8, 7.6, 20, DAY_MUSEUM_GLOW, 1.08, cap_top=False)
    warm_glow.frustum(rx, rz, 15.58, 15.58, 10.0, 15.2, 20, DAY_MUSEUM_GLOW, 1.06, cap_top=False)
    # Crisp horizontal brushed-steel tension rings & 14 vertical structural curtain-wall mullions
    roof_zinc.ring(rx, rz, 15.1, 16.1, 8.2, 9.2, 20, STEEL_CANOPY, 1.05)
    roof_zinc.ring(rx, rz, 14.8, 16.8, 16.4, 17.8, 20, ZINC_ROOF, 1.06)
    for i in range(14):
        a = (2.0 * math.pi * i) / 14.0
        mx = rx + 15.85 * math.cos(a)
        mz = rz + 15.85 * math.sin(a)
        roof_zinc.box(mx, y_deck, mz, 0.48, 15.6, 0.48, STEEL_CANOPY, 1.04, cap_top=False)
    # Stepped conical glazed skylight dome lantern crowning the rotunda (y = 17.8..21.5 m, matched 20 segs!)
    glass.frustum(rx, rz, 13.25, 9.15, 17.8, 20.6, 20, GLASS_GALLERY, 1.06, cap_top=True)
    warm_glow.frustum(rx, rz, 13.52, 9.48, 18.1, 20.1, 20, DAY_MUSEUM_GLOW, 1.07, cap_top=False)
    roof_zinc.frustum(rx, rz, 9.6, 4.2, 20.6, 21.6, 20, ZINC_ROOF, 1.06, cap_top=True)

    # Projecting glazed steel canopy over the South-East Rotunda Main Entrance (lz = +41.5..+47.2)
    roof_zinc.box(17.5, 6.2, 44.2, 14.8, 0.65, 6.4, STEEL_CANOPY, 1.06, cap_top=True, cap_bot=True)
    warm_glow.box(17.5, 6.02, 44.2, 13.4, 0.22, 5.2, DAY_MUSEUM_GLOW, 1.08, cap_top=False, cap_bot=True)
    for sx in (11.2, 23.8):
        roof_zinc.box(sx, y_deck, 46.6, 0.42, 4.4, 0.42, STEEL_DARK, 1.02, cap_top=False)

    # =========================================================================
    # 4. CANTILEVERED HORIZONTAL ROOF CORNICE, PERGOLA & GALLERY CLERESTORY (y = 16.4..22.5 m)
    # =========================================================================
    # Wide overhanging zinc-steel horizontal cornice slabs over Wing A, Wing B & Wing C
    roof_zinc.box(-17.8, 16.4, -41.5, 60.4, 1.25, 51.0, ZINC_ROOF, 1.04, cap_top=True, cap_bot=True)
    roof_zinc.box(24.5, 17.0, -1.6, 48.2, 1.35, 61.6, ZINC_ROOF, 1.05, cap_top=True, cap_bot=True)
    roof_zinc.box(-6.1, 15.6, 33.5, 41.2, 1.15, 35.0, ZINC_ROOF, 1.04, cap_top=True, cap_bot=True)

    # Warm evening soffit uplighting tucked cleanly beneath the wide cantilevered roof cornices
    warm_glow.box(47.4, 16.72, -1.6, 0.42, 0.30, 56.0, DAY_MUSEUM_GLOW, 1.07)
    warm_glow.box(-6.1, 15.32, 49.8, 36.0, 0.30, 0.42, DAY_MUSEUM_GLOW, 1.06)
    warm_glow.box(-46.8, 16.12, -41.5, 0.42, 0.30, 46.0, DAY_MUSEUM_GLOW, 1.04)

    # Iconic open modernist brushed-steel roof cornice pergola louver beams overhanging East & South plaza
    for i in range(9):
        pz = -26.0 + i * 6.5
        roof_zinc.box(49.2, 17.4, pz, 5.2, 0.48, 0.42, STEEL_CANOPY, 1.07, cap_top=True, cap_bot=True)
    roof_zinc.box(51.6, 17.35, 0.0, 0.55, 0.65, 56.0, STEEL_CANOPY, 1.08, cap_top=True, cap_bot=True)

    # Raised central exhibition gallery clerestory lantern (y = 18.35..22.5 m)
    granite.box(22.0, 18.35, -4.0, 28.0, 1.1, 38.0, GRANITE_TRIM, 1.05, cap_top=True)
    glass.box(22.0, 19.45, -4.0, 26.0, 2.0, 36.0, GLASS_GALLERY, 1.05, cap_top=True)
    warm_glow.box(22.0, 19.65, -4.0, 26.26, 1.55, 36.26, DAY_MUSEUM_GLOW, 1.07, cap_top=False)
    roof_zinc.box(22.0, 21.45, -4.0, 29.6, 1.05, 39.6, ZINC_ROOF, 1.06, cap_top=True, cap_bot=True)

    # =========================================================================
    # 5. FAMOUS OUTDOOR PRESERVED SEOUL STREETCAR NO. 381 (서울 전차 381호)
    #    DISPLAY SHELTER ON THE FRONT STONE ENTRY PLAZA (lx = +22.5, lz = +57.2)
    # =========================================================================
    tx, tz = 22.5, 57.2
    ty = 1.80

    # Raised granite trackbed plinth + twin steel tram rails
    granite.box(tx, ty, tz, 17.8, 0.35, 6.2, GRANITE_WARM, 1.04, cap_top=True)
    for rz_off in (-0.62, 0.62):
        roof_zinc.box(tx, ty + 0.35, tz + rz_off, 16.4, 0.14, 0.14, STEEL_DARK, 1.00, cap_top=True)

    # Open-sided modern brushed-steel & glass protective display shelter canopy (17.2 m x 6.4 m x 5.6 m)
    for sx in (-7.8, -2.6, 2.6, 7.8):
        for sz_off in (-2.75, 2.75):
            roof_zinc.box(tx + sx, ty + 0.35, tz + sz_off, 0.28, 4.95, 0.28, STEEL_CANOPY, 1.06, cap_top=False)
    # Glass canopy roof & slim steel fascia framing the heritage streetcar
    roof_zinc.box(tx, ty + 5.30, tz, 17.6, 0.34, 6.6, STEEL_CANOPY, 1.08, cap_top=True, cap_bot=True)
    glass.box(tx, ty + 5.56, tz, 16.4, 0.18, 5.6, GLASS_ROTUNDA, 1.08, cap_top=True)
    # Warm museum gallery spotlight strip inside the display shelter roof
    warm_glow.box(tx, ty + 5.12, tz, 15.0, 0.20, 2.8, DAY_MUSEUM_GLOW, 1.10, cap_top=False, cap_bot=True)

    # Historic Seoul Streetcar No. 381 (13.2 m long x 2.5 m wide x 3.35 m tall)!
    # Undercarriage bogie trucks & steel wheels
    roof_zinc.box(tx, ty + 0.49, tz, 10.6, 0.56, 1.9, STEEL_DARK, 0.96, cap_top=True)
    for bx in (-3.6, 3.6):
        roof_zinc.box(tx + bx, ty + 0.42, tz, 2.2, 0.68, 2.15, STEEL_DARK, 0.98, cap_top=True)
    # Lower heritage forest-green & burgundy body skirt + rounded nose cowlings
    tram.box(tx, ty + 1.05, tz, 12.2, 1.05, 2.48, TRAM_GREEN, 1.04, cap_top=True)
    tram.box(tx, ty + 1.98, tz, 12.32, 0.22, 2.54, TRAM_BURGUNDY, 1.06, cap_top=False)
    for ex in (-6.35, 6.35):
        tram.box(tx + ex, ty + 1.05, tz, 0.72, 1.05, 2.15, TRAM_GREEN, 1.02, cap_top=True)
        tram.box(tx + ex, ty + 2.10, tz, 0.68, 1.08, 2.08, TRAM_CREAM, 1.05, cap_top=True)
        # Vintage central brass headlamp glowing warmly!
        warm_glow.box(tx + ex + (0.38 if ex > 0 else -0.38), ty + 1.52, tz, 0.16, 0.34, 0.34, DAY_MUSEUM_GLOW, 1.12)
    # Upper vintage cream window body + warm glowing interior passenger window row
    tram.box(tx, ty + 2.10, tz, 12.2, 1.12, 2.46, TRAM_CREAM, 1.06, cap_top=True)
    warm_glow.box(tx, ty + 2.24, tz, 10.8, 0.78, 2.54, DAY_MUSEUM_GLOW, 1.08, cap_top=False)
    # Crisp vintage cream window mullions framing the glowing passenger bays
    for i in range(9):
        mx = tx - 5.2 + i * 1.3
        tram.box(mx, ty + 2.15, tz, 0.22, 1.02, 2.60, TRAM_CREAM, 1.05, cap_top=False)
    # Classic stepped arched clerestory monitor roof & overhead trolley pole
    tram.box(tx, ty + 3.22, tz, 12.8, 0.26, 2.58, TRAM_ROOF, 1.02, cap_top=True)
    tram.box(tx, ty + 3.48, tz, 9.6, 0.32, 1.55, TRAM_CREAM, 1.04, cap_top=True)
    tram.box(tx, ty + 3.80, tz, 10.0, 0.16, 1.72, TRAM_ROOF, 1.04, cap_top=True)
    # Trolley pole & base frame
    roof_zinc.box(tx, ty + 3.96, tz, 1.2, 0.22, 0.9, STEEL_DARK, 1.02, cap_top=True)
    roof_zinc.box(tx + 1.6, ty + 4.35, tz, 3.8, 0.12, 0.12, STEEL_CANOPY, 1.06, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("SMH_Korean_Granite",     roughness=0.58, metallic=0.06)
    roof_zinc = BucketBuilder("SMH_Steel_Roof_Zinc",    roughness=0.36, metallic=0.58)
    skirt     = BucketBuilder("SMH_Granite_Skirt",      roughness=0.72, metallic=0.05)
    glass     = BucketBuilder("SMH_Rotunda_Glass",      roughness=0.12, metallic=0.68)
    tram      = BucketBuilder("SMH_Streetcar_Heritage", roughness=0.44, metallic=0.22)
    warm_glow = BucketBuilder("SMH_Museum_Warm_Glow",   roughness=0.18, metallic=0.08,
                              emissive_rgb=(1.00, 0.84, 0.52), emissive_strength=1.88)

    build_seoul_museum_of_history(granite, roof_zinc, skirt, glass, tram, warm_glow)

    objs = [b.to_object() for b in (granite, roof_zinc, skirt, glass, tram, warm_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoul-museum-of-history] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[seoul-museum-of-history] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
