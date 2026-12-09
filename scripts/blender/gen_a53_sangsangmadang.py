"""
scripts/blender/gen_a53_sangsangmadang.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A53 Mapo-gu Hongdae KT&G Sangsangmadang (마포구 어울마당로 65, 홍대 KT&G 상상마당)
(37.550967, 126.921063, ry = -0.041 rad, demY = 24.89 m, h = 28.1 m matching exact OSM c_-11_3 #31)
Zero-JS GLB Hero Asset (`public/models/heroes/sangsangmadang.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["sangsangmadang"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (strictly within exact 19.2 m x 19.4 m footprint of c_-11_3 #31; +X faces Eoulmadang-ro
Hongdae Festival Street, +Z faces side street, SE (+X, +Z) is the iconic curved corner prow):
  - Deep -3.50 m dark basalt foundation skirt absorbing local terrain grade (24.45..24.90 m).
  - Double-height 1F-2F warm Design Square & Gallery glass vitrines wrapping the curved SE corner prow,
    topped by a bold cantilevered dark-steel entrance canopy along Eoulmadang-ro (+X) & SE corner.
  - Sleek curved dark-charcoal/anthracite zinc rainscreen cladding (3F-7F) with smooth rounded SE corner
    prow (r = 4.2 m), crisp horizontal panel grooves, vertical standing-seam fins, and continuous curved
    horizontal ribbon strip windows with gunmetal mullions wrapping seamlessly around the corner.
  - Sculpted 6F-7F gallery cafe setback & rooftop open-air cinema terrace with warm timber deck, glass
    parapet balustrade, dark steel pergola beams, cinema screen wall, and signature Hongdae neon/LED
    cultural-center accent glow at night (A25 TOD: 0 noon, 0.55x sunset, 1.0x night).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Dark_Zinc_Curved_Cladding  (roughness 0.42, metallic 0.58, non-emissive)
  2. Brushed_Steel_Canopy_Trim  (roughness 0.34, metallic 0.72, non-emissive)
  3. Gallery_Curtainwall_Glass  (roughness 0.14, metallic 0.66, non-emissive)
  4. Concrete_Wood_Terrace      (roughness 0.78, metallic 0.04, non-emissive)
  5. Night_Glow_Gallery_Warm    (roughness 0.22, metallic 0.06, warm vitrine, ribbon & cafe glow)
  6. Night_Glow_Hongdae_Neon    (roughness 0.20, metallic 0.08, coral-magenta cultural marquee LED)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a53_sangsangmadang.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "sangsangmadang.glb")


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


# Curated Hongdae KT&G Sangsangmadang Dark Zinc, Steel, Glass & Warm Interior Palette
SKIRT_BASALT    = 0x26282c  # Deep -3.50 m foundation retaining skirt
ZINC_DARK       = 0x2e3238  # Signature anthracite-charcoal curved zinc cladding
ZINC_MID        = 0x3b4048  # Alternating zinc rainscreen cladding course
ZINC_LIGHT      = 0x4c525c  # Sun-catching curved prow zinc highlights & parapet coping

STEEL_DARK      = 0x24272c  # Cantilevered canopy fascia, window mullions & pergola beams
STEEL_BRUSHED   = 0x7e8792  # Brushed satin steel canopy soffit trim & balcony rails
STEEL_SILVER    = 0x9ea7b2  # Architectural signage frame & louver highlights

GLASS_GALLERY   = 0x1d2b38  # Deep daytime glass vitrine & ribbon windows
GLASS_CAFE      = 0x2b4052  # Upper 6F-7F terrace glazing & glass balustrade

CONCRETE_PAVE   = 0xb2ada4  # Ground entrance concrete apron & rear service wall
WOOD_TERRACE    = 0x9c7248  # Warm oak decking & cinema benches on rooftop terrace

DAY_WARM_GLOW   = 0x2a3b4c  # Sleek dark blue-charcoal architectural glass by day, warm amber gallery glow at night
DAY_NEON_ACCENT = 0x7a344c  # Deep architectural burgundy-magenta marquee bar by day, vibrant Hongdae neon at night

SKIRT_Y = -3.50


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

    def extrude_poly(self, pts_2d, y0, y1, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth_sides=False):
        """Extrude a CW-from-above 2D polygon [(x, z), ...] vertically with crisp separated cap edges."""
        n = len(pts_2d)
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb = [self._v((x, y0, z), r0) for x, z in pts_2d]
        vt = [self._v((x, y1, z), r1) for x, z in pts_2d]
        for i in range(n):
            j = (i + 1) % n
            try:
                self.bm.faces.new((vb[j], vb[i], vt[i], vt[j])).smooth = smooth_sides
            except ValueError:
                pass
        if cap_top:
            cx = sum(x for x, _ in pts_2d) / n
            cz = sum(z for _, z in pts_2d) / n
            ct = self._v((cx, y1, cz), r1)
            vtc = [self._v((x, y1, z), r1) for x, z in pts_2d]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((ct, vtc[j], vtc[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot:
            cx = sum(x for x, _ in pts_2d) / n
            cz = sum(z for _, z in pts_2d) / n
            cb = self._v((cx, y0, cz), r0)
            vbc = [self._v((x, y0, z), r0) for x, z in pts_2d]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((cb, vbc[i], vbc[j])).smooth = False
                except ValueError:
                    pass

    def ribbon_strip(self, pts_2d, y0, y1, hex_c, shade=1.0, smooth=True):
        """Open curved vertical ribbon strip along CW-from-above polyline [(x, z), ...]."""
        n = len(pts_2d)
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb = [self._v((x, y0, z), r0) for x, z in pts_2d]
        vt = [self._v((x, y1, z), r1) for x, z in pts_2d]
        for i in range(n - 1):
            try:
                self.bm.faces.new((vb[i + 1], vb[i], vt[i], vt[i + 1])).smooth = smooth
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


def rounded_prow_poly(x0, x1, z0, z1, r_se=4.2, r_ne=1.4, r_sw=1.4, n_se=10, n_minor=4):
    """
    Build CW-from-above (increasing angle +X -> +Z -> -X -> -Z) 2D contour for KT&G Sangsangmadang
    with its signature sleek rounded Southeast (+X, +Z) corner prow facing Eoulmadang-ro!
    """
    pts = []
    # 1. NE corner (+X, -Z): angle -pi/2 -> 0
    cx_ne, cz_ne = x1 - r_ne, z0 + r_ne
    for i in range(n_minor + 1):
        a = -math.pi * 0.5 + (i / n_minor) * (math.pi * 0.5)
        pts.append((cx_ne + r_ne * math.cos(a), cz_ne + r_ne * math.sin(a)))
    # 2. SE iconic rounded prow (+X, +Z): angle 0 -> +pi/2
    cx_se, cz_se = x1 - r_se, z1 - r_se
    for i in range(n_se + 1):
        a = (i / n_se) * (math.pi * 0.5)
        pts.append((cx_se + r_se * math.cos(a), cz_se + r_se * math.sin(a)))
    # 3. SW corner (-X, +Z): angle +pi/2 -> pi
    cx_sw, cz_sw = x0 + r_sw, z1 - r_sw
    for i in range(n_minor + 1):
        a = math.pi * 0.5 + (i / n_minor) * (math.pi * 0.5)
        pts.append((cx_sw + r_sw * math.cos(a), cz_sw + r_sw * math.sin(a)))
    # 4. NW crisp back corner (-X, -Z)
    pts.append((x0, z0))
    return pts


def prow_arc_ribbon(x0, x1, z0, z1, r_se=4.2, inset=0.0, n_se=10):
    """Open polyline wrapping East (+X) facade -> rounded SE prow -> South (+Z) facade."""
    r = max(0.5, r_se - inset)
    ex = x1 - inset
    sz = z1 - inset
    cx_se, cz_se = ex - r, sz - r
    pts = [(ex, z0 + 1.8)]
    for i in range(n_se + 1):
        a = (i / n_se) * (math.pi * 0.5)
        pts.append((cx_se + r * math.cos(a), cz_se + r * math.sin(a)))
    pts.append((x0 + 2.0, sz))
    return pts


def build_sangsangmadang(zinc, steel, glass, cw, em_warm, em_neon):
    """
    Build the 7-story (h = 28.1 m) curved dark-zinc KT&G Sangsangmadang cultural landmark in Hongdae.
    """
    x0, x1 = -9.4, 9.4
    z0, z1 = -9.5, 9.5

    # 1. Deep -3.50 m Foundation Skirt & Street-Level Concrete Entrance Apron
    base_poly = rounded_prow_poly(x0, x1, z0, z1, r_se=4.2, r_ne=1.4, r_sw=1.4)
    zinc.extrude_poly(base_poly, SKIRT_Y, 0.25, SKIRT_BASALT, 0.94, cap_top=True)
    # Recessed concrete plaza floor slab around 1F vitrine
    cw.extrude_poly(base_poly, 0.25, 0.42, CONCRETE_PAVE, 1.00, cap_top=True)

    # 2. Ground & 2F Transparent Design Square / Gallery Vitrines (y = 0.42 .. 7.80 m)
    # Slightly inset dark architectural core behind glowing street vitrines
    core_12 = rounded_prow_poly(x0 + 0.35, x1 - 0.55, z0 + 0.35, z1 - 0.55, r_se=3.9, r_ne=1.2, r_sw=1.2)
    glass.extrude_poly(core_12, 0.42, 7.60, GLASS_GALLERY, 1.02, cap_top=True, smooth_sides=True)
    # Solid rear/west concrete & dark zinc service core (-X / -Z back walls)
    cw.box(-7.6, 0.42, -6.2, 3.8, 7.20, 6.6, CONCRETE_PAVE, 0.92, cap_top=True)
    zinc.box(-9.25, 0.42, -0.8, 0.55, 7.38, 16.0, ZINC_DARK, 0.95, cap_top=True)
    zinc.box(-1.2, 0.42, -9.35, 16.0, 7.38, 0.55, ZINC_DARK, 0.95, cap_top=True)

    # Glowing 1F & 2F Gallery Display Vitrines wrapping East (+X) -> SE prow -> South (+Z)!
    vitrine_arc = prow_arc_ribbon(x0, x1, z0, z1, r_se=4.2, inset=0.52, n_se=10)
    em_warm.ribbon_strip(vitrine_arc, 0.72, 3.85, DAY_WARM_GLOW, 1.05, smooth=True)
    em_warm.ribbon_strip(vitrine_arc, 4.75, 7.30, DAY_WARM_GLOW, 1.02, smooth=True)

    # Vertical brushed-steel vitrine mullions along Eoulmadang-ro & SE prow
    for px, pz in vitrine_arc[::2]:
        steel.box(px, 0.42, pz, 0.20, 7.20, 0.20, STEEL_DARK, 1.00, cap_top=True)
    # Intermediate 2F spandrel band
    spandrel_poly = rounded_prow_poly(x0 + 0.15, x1 - 0.20, z0 + 0.15, z1 - 0.20, r_se=4.05, r_ne=1.3, r_sw=1.3)
    steel.extrude_poly(spandrel_poly, 3.92, 4.65, STEEL_DARK, 1.00, cap_top=True, cap_bot=True, smooth_sides=True)

    # 3. Bold Cantilevered Dark-Steel Entrance Canopy projecting over SE prow & Eoulmadang-ro (y = 4.10..4.68 m)
    canopy_poly = rounded_prow_poly(x0 + 2.5, x1 + 1.35, z0 + 2.5, z1 + 1.35, r_se=5.2, r_ne=1.2, r_sw=1.2)
    steel.extrude_poly(canopy_poly, 4.22, 4.68, STEEL_DARK, 1.02, cap_top=True, cap_bot=True, smooth_sides=True)
    steel.extrude_poly(rounded_prow_poly(x0 + 2.6, x1 + 1.42, z0 + 2.6, z1 + 1.42, r_se=5.25, r_ne=1.2, r_sw=1.2),
                       4.58, 4.72, STEEL_BRUSHED, 1.06, cap_top=True, cap_bot=False, smooth_sides=True)
    # Warm recessed downlight strip under cantilevered canopy soffit
    canopy_led = prow_arc_ribbon(x0 + 2.5, x1 + 1.15, z0 + 2.5, z1 + 1.15, r_se=5.0, inset=0.12, n_se=10)
    em_warm.ribbon_strip(canopy_led, 4.16, 4.24, DAY_WARM_GLOW, 1.06, smooth=True)

    # 4. Main Curved Anthracite-Zinc Cladding Body (3F-6F: y = 7.60 .. 22.80 m)
    # Alternating solid dark-zinc spandrel bands & deeply recessed continuous curved ribbon strip windows!
    outer_poly = rounded_prow_poly(x0, x1, z0, z1, r_se=4.2, r_ne=1.4, r_sw=1.4)
    glass_poly = rounded_prow_poly(x0 + 0.32, x1 - 0.32, z0 + 0.32, z1 - 0.32, r_se=3.92, r_ne=1.2, r_sw=1.2)
    ribbon_arc = prow_arc_ribbon(x0, x1, z0, z1, r_se=4.2, inset=0.28, n_se=10)

    # Floor slab levels: 3F (7.6..11.4), 4F (11.4..15.2), 5F (15.2..19.0), 6F (19.0..22.8)
    for fi, y_fl in enumerate((7.60, 11.40, 15.20, 19.00)):
        col_z = ZINC_DARK if fi % 2 == 0 else ZINC_MID
        # Lower solid zinc rainscreen band (height 1.85 m)
        zinc.extrude_poly(outer_poly, y_fl, y_fl + 1.85, col_z, 1.00, cap_top=True, cap_bot=True, smooth_sides=True)
        # Crisp thin horizontal shadow reveal & brushed steel sill trim
        steel.extrude_poly(outer_poly, y_fl + 1.85, y_fl + 1.98, STEEL_BRUSHED, 1.04, cap_top=True, cap_bot=False, smooth_sides=True)
        # Recessed horizontal ribbon strip window (height 1.48 m) wrapping all around the curved prow!
        glass.extrude_poly(glass_poly, y_fl + 1.98, y_fl + 3.46, GLASS_GALLERY, 1.04, cap_top=False, smooth_sides=True)
        # Warm interior gallery/studio ribbon glow at night
        em_warm.ribbon_strip(ribbon_arc, y_fl + 2.06, y_fl + 3.38, DAY_WARM_GLOW, 0.96 + 0.04 * (fi % 2), smooth=True)
        # Dark steel vertical ribbon window mullions
        for px, pz in ribbon_arc[::2]:
            steel.box(px, y_fl + 1.98, pz, 0.14, 1.48, 0.14, STEEL_DARK, 0.98, cap_top=False)
        # Upper zinc lintel cap (height 0.34 m)
        zinc.extrude_poly(outer_poly, y_fl + 3.46, y_fl + 3.80, ZINC_LIGHT if fi == 3 else col_z, 1.02, cap_top=True, cap_bot=True, smooth_sides=True)

    # Architectural vertical standing-seam zinc accent ribs along the curved SE prow & East facade
    for idx_r, (px, pz) in enumerate(prow_arc_ribbon(x0, x1, z0, z1, r_se=4.2, inset=-0.06, n_se=10)):
        if idx_r % 2 == 0:
            zinc.box(px, 7.60, pz, 0.14, 15.20, 0.14, ZINC_LIGHT, 1.05, cap_top=True)

    # Signature vertical Hongdae cultural-center neon/LED signage spine on SE prow!
    # Positioned neatly along the East-facing side of the prow (lx = +9.45, lz = +2.8, y = 8.4..21.8 m)
    steel.box(9.46, 8.20, 2.8, 0.24, 13.80, 1.35, STEEL_DARK, 1.00, cap_top=True)
    em_neon.box(9.58, 8.55, 2.8, 0.10, 13.10, 0.92, DAY_NEON_ACCENT, 1.06, cap_top=True)

    # 5. Setback 7F Gallery Lounge & Rooftop Open-Air Cinema Terrace (y = 22.80 .. 28.10 m)
    # Warm timber rooftop terrace floor spanning the curved SE prow deck
    cw.extrude_poly(rounded_prow_poly(x0 + 0.25, x1 - 0.25, z0 + 0.25, z1 - 0.25, r_se=4.0, r_ne=1.3, r_sw=1.3),
                    22.80, 23.02, WOOD_TERRACE, 1.04, cap_top=True)
    # Protective curved rooftop glass balustrade & brushed-steel handrail along E/SE/S perimeter
    bal_arc = prow_arc_ribbon(x0, x1, z0, z1, r_se=4.2, inset=0.18, n_se=10)
    glass.ribbon_strip(bal_arc, 23.02, 24.18, GLASS_CAFE, 1.06, smooth=True)
    steel.ribbon_strip(bal_arc, 24.16, 24.28, STEEL_SILVER, 1.08, smooth=True)

    # Setback 7F rooftop cafe / screening pavilion occupying NW half (lx = -9.1..+3.8, lz = -9.2..+2.8, h = 4.2 m)
    pav_poly = rounded_prow_poly(-9.1, 3.8, -9.2, 2.8, r_se=2.0, r_ne=0.8, r_sw=0.8, n_se=6, n_minor=3)
    glass.extrude_poly(pav_poly, 23.02, 26.65, GLASS_CAFE, 1.04, cap_top=True, smooth_sides=True)
    # Warm glowing rooftop cafe glazing facing the open-air terrace
    pav_glow_arc = prow_arc_ribbon(-9.1, 3.8, -9.2, 2.8, r_se=2.0, inset=-0.04, n_se=6)
    em_warm.ribbon_strip(pav_glow_arc, 23.25, 26.35, DAY_WARM_GLOW, 1.04, smooth=True)
    # Crisp dark-zinc cantilevered rooftop pavilion roof & mechanical crown (top = 28.10 m!)
    zinc.extrude_poly(rounded_prow_poly(-9.3, 4.6, -9.4, 3.6, r_se=2.4, r_ne=1.0, r_sw=1.0, n_se=6, n_minor=3),
                      26.65, 27.35, ZINC_DARK, 1.02, cap_top=True, cap_bot=True, smooth_sides=True)
    steel.box(-4.2, 27.35, -4.5, 6.8, 0.75, 5.4, STEEL_DARK, 0.98, cap_top=True)

    # Open-Air Rooftop Cinema Steel Pergola Frame & Glowing Marquee Edge Strip spanning over SE terrace!
    # Two vertical steel corner posts + horizontal overhead cinema pergola beams (y = 26.85 m)
    steel.box(7.8, 23.02, 4.2, 0.28, 3.95, 0.28, STEEL_DARK, 1.00, cap_top=True)
    steel.box(4.2, 23.02, 7.8, 0.28, 3.95, 0.28, STEEL_DARK, 1.00, cap_top=True)
    steel.box(6.0, 26.75, 6.0, 5.2, 0.30, 5.2, STEEL_DARK, 1.02, cap_top=True, cap_bot=True)
    for k in (-1.8, -0.6, 0.6, 1.8):
        steel.box(6.0, 26.85, 6.0 + k, 4.8, 0.16, 0.18, STEEL_BRUSHED, 1.04, cap_top=True)
    # Stepped wooden rooftop cinema seating benches facing the pavilion screening wall
    for s_i, dist in enumerate((5.4, 6.4, 7.4)):
        cw.box(dist * 0.78, 23.02 + s_i * 0.22, dist * 0.78, 2.8, 0.36, 0.72, WOOD_TERRACE, 1.04, cap_top=True)
    # Signature rooftop coral-magenta neon cinema marquee accent ribbon wrapping the pavilion roof rim!
    marquee_arc = prow_arc_ribbon(-9.3, 4.6, -9.4, 3.6, r_se=2.4, inset=-0.06, n_se=6)
    em_neon.ribbon_strip(marquee_arc, 27.08, 27.28, DAY_NEON_ACCENT, 1.08, smooth=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    zinc    = BucketBuilder("Dark_Zinc_Curved_Cladding", roughness=0.42, metallic=0.58)
    steel   = BucketBuilder("Brushed_Steel_Canopy_Trim", roughness=0.34, metallic=0.72)
    glass   = BucketBuilder("Gallery_Curtainwall_Glass", roughness=0.14, metallic=0.66)
    cw      = BucketBuilder("Concrete_Wood_Terrace",     roughness=0.78, metallic=0.04)
    em_warm = BucketBuilder("Night_Glow_Gallery_Warm",   roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.84, 0.54), emissive_strength=2.00)
    em_neon = BucketBuilder("Night_Glow_Hongdae_Neon",   roughness=0.20, metallic=0.08,
                            emissive_rgb=(1.00, 0.34, 0.58), emissive_strength=2.25)

    build_sangsangmadang(zinc, steel, glass, cw, em_warm, em_neon)

    objs = [b.to_object() for b in (zinc, steel, glass, cw, em_warm, em_neon)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[sangsangmadang] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[sangsangmadang] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
