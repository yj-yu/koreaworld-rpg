"""
scripts/blender/gen_a70_doota_mall.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A70 Jung-gu Dongdaemun Doota Mall & Doosan Tower (동대문 두타몰 & 두산타워, 1998 / 2016)
(37.568720, 127.008661, ry = +0.062 rad, demY = 28.15 m, h = 156.2 m,
 replacing c_5_-1 #125 and hlod #261; preserves Jangchungdan-ro, Cheonggyecheon, DDP across
 the road, Migliore c_5_-1 #157, Good Morning City #120, Pyounghwa Market #122, and west alley r#80 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/doota-mall.glb`, +0 B JS), paired with
`farShapes["doota-mall"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact surveyed footprint of c_5_-1 #125: lx = -13.6..+14.0, lz = -25.6..+25.6,
with east retail entrance canopy projecting cleanly toward DDP at lx = +14.0..+17.6, clearing r#83 at +32.9):
  - Deep -4.2 m dark-granite urban plinth & sidewalk skirt absorbing Dongdaemun grade seamlessly.
  - Sculptural Curved White-and-Glass Retail Podium (Doota Mall, 7F, y = 0.4..32.0 m):
    * Crisp white aluminum & dark-blue curtainwall retail base with sweeping curved white
      architectural bay facing DDP & Jangchungdan-ro (+X), sculpted overhanging glowing entrance
      canopy with slender V-struts & warm illuminated lobby vestibule, and vibrant multi-zone
      Dongdaemun night retail media-strip bands (electric cyan + vivid coral-gold ribbons).
  - 34-Story Chamfered Silver-White Granite & Dark-Blue Curtainwall Doosan Tower (y = 32.0..138.0 m):
    * Signature 45-degree chamfered octagonal tower plan with crisp vertical silver-white granite
      corner piers, recessed dark-blue reflective curtainwall core, rhythmic horizontal silver-white
      spandrel rings, recessed double-height dark louvered mechanical mid-belt (y = 82.0..88.0 m),
      and alternating warm-white office window bands across all 4 elevations.
  - Chamfered Tiered Skyscraper Crown & Spire Mast (y = 138.0..156.2 m):
    * Iconic 3-tier chamfered setback crown with glowing horizontal coral-gold & electric-cyan
      beacon rings facing DDP and Cheonggyecheon, crowned by twin sleek illuminated masts.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Doota_Silver_Granite   (roughness 0.50, metallic 0.14, non-emissive)
  2. Doota_Blue_Curtainwall (roughness 0.12, metallic 0.72, non-emissive)
  3. Doota_Dark_Skirt_Steel (roughness 0.60, metallic 0.36, non-emissive)
  4. Doota_Office_Warm_Glow (roughness 0.20, metallic 0.10, warm-white office & canopy lobby glow)
  5. Doota_Media_Cyan_Glow  (roughness 0.18, metallic 0.14, electric-cyan Dongdaemun media strips & crown)
  6. Doota_Crown_Amber_Glow (roughness 0.18, metallic 0.16, vivid coral-gold fashion retail strips & crown beacon)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a70_doota_mall.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "doota-mall.glb")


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


# Authentic Dongdaemun Doota Mall & Doosan Tower palette
GRANITE_WHITE   = 0xdce2e8
GRANITE_SILVER  = 0xc4ccd4
GRANITE_PODIUM  = 0xebeff2

GLASS_BLUE      = 0x1c3552
GLASS_CURTAIN   = 0x26486e
GLASS_RETAIL    = 0x35628a

SKIRT_DARK      = 0x323740
STEEL_LOUVER    = 0x3d4652
STEEL_MAST      = 0x8e99a6

DAY_OFFICE_GLOW = 0x5c6f82
DAY_MEDIA_CYAN  = 0x2f7e9c
DAY_CROWN_AMBER = 0xc86438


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

    def poly_prism(self, pts_in, y0, y1, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Extrude a 2D polygon in local (lx, lz) with verified outward normals."""
        n = len(pts_in)
        if n < 3:
            return
        area2 = 0.0
        for i in range(n):
            x0, z0 = pts_in[i]
            x1, z1 = pts_in[(i + 1) % n]
            area2 += x0 * z1 - x1 * z0
        pts = list(pts_in) if area2 > 0 else list(reversed(pts_in))
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs = [self._v((x, y0, z), r0) for (x, z) in pts]
        tvs = [self._v((x, y1, z), r1) for (x, z) in pts]
        for i in range(n):
            j = (i + 1) % n
            try:
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = False
            except ValueError:
                pass
        if cap_top:
            try:
                self.bm.faces.new(list(reversed(tvs))).smooth = False
            except ValueError:
                pass
        if cap_bot:
            try:
                self.bm.faces.new(bvs).smooth = False
            except ValueError:
                pass

    def curved_east_bay(self, x_base, cz, rx, rz, y0, y1, segs, hex_c, shade=1.0, cap_top=True):
        """Sculptural curved retail podium bay bulging toward +X (DDP / Jangchungdan-ro)."""
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs + 1):
            a = -0.5 * math.pi + math.pi * i / segs
            px = x_base + rx * math.cos(a)
            pz = cz + rz * math.sin(a)
            bvs.append(self._v((px, y0, pz), r0))
            tvs.append(self._v((px, y1, pz), r1))
        for i in range(segs):
            try:
                self.bm.faces.new((bvs[i + 1], bvs[i], tvs[i], tvs[i + 1])).smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = self._v((x_base, y1, cz), r1)
            for i in range(segs):
                try:
                    self.bm.faces.new((tc, tvs[i + 1], tvs[i])).smooth = False
                except ValueError:
                    pass

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True):
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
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
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = True
            except ValueError:
                pass
        if cap_top and r_top > 0.02:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((tc, tvs[j], tvs[i])).smooth = False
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


def chamfer_rect(x0, x1, z0, z1, ch):
    """8-vertex 45-degree chamfered rectangle polygon in local (lx, lz)."""
    return [
        (x0 + ch, z0),
        (x1 - ch, z0),
        (x1, z0 + ch),
        (x1, z1 - ch),
        (x1 - ch, z1),
        (x0 + ch, z1),
        (x0, z1 - ch),
        (x0, z0 + ch),
    ]


def build_doota_mall(granite, glass, skirt, office_glow, cyan_glow, amber_glow):
    # =========================================================================
    # 1. DEEP DARK-GRANITE SKIRT & URBAN ENTRANCE PLINTH (-4.2 .. +0.6 m)
    #    Strictly clears west alley r#80 (lx = -14.9) -> west edge <= -13.5!
    # =========================================================================
    pod_base = chamfer_rect(-13.5, 13.8, -25.4, 25.4, 2.6)
    skirt.poly_prism(pod_base, -4.2, 0.6, SKIRT_DARK, 0.98, cap_top=True)
    # East granite entrance forecourt terrace facing DDP (+X = +13.6..+18.2, lz = -16..+16)
    skirt.box(15.8, -4.2, 0.0, 5.2, 4.6, 32.0, SKIRT_DARK, 1.04, cap_top=True)

    # =========================================================================
    # 2. SCULPTURAL CURVED WHITE-AND-GLASS RETAIL PODIUM (DOOTA MALL, y = 0.6..32.0 m)
    # =========================================================================
    # Dark-blue glazed retail podium core
    glass.poly_prism(chamfer_rect(-13.2, 13.4, -25.0, 25.0, 2.6), 0.6, 31.8, GLASS_RETAIL, 1.00, cap_top=True)

    # Crisp sculptural white aluminum horizontal podium slabs wrapping the 7F retail volume
    for py, ph in ((0.6, 1.0), (7.6, 1.2), (14.4, 1.3), (21.6, 1.4), (29.2, 2.8)):
        granite.poly_prism(chamfer_rect(-13.55, 13.75, -25.4, 25.4, 2.6), py, py + ph, GRANITE_PODIUM, 1.04, cap_top=True)

    # Sweeping sculptural curved white-and-glass retail bay facing DDP (+X = +13.2..+16.6, lz = -19.5..+19.5)
    glass.curved_east_bay(12.8, 0.0, 3.3, 19.2, 0.6, 30.8, 12, GLASS_RETAIL, 1.05, cap_top=True)
    for py, ph in ((7.6, 1.15), (14.4, 1.25), (21.6, 1.35), (29.2, 2.6)):
        granite.curved_east_bay(12.8, 0.0, 3.85, 19.8, py, py + ph, 12, GRANITE_PODIUM, 1.06, cap_top=True)

    # Dramatic cantilevered glowing Doota entrance canopy facing DDP (+X = +13.6..+18.4, lz = -10.5..+10.5)
    granite.box(16.0, 6.2, 0.0, 5.2, 1.05, 21.0, GRANITE_PODIUM, 1.07, cap_top=True, cap_bot=True)
    office_glow.box(16.0, 5.98, 0.0, 4.4, 0.28, 19.4, DAY_OFFICE_GLOW, 1.08, cap_top=False, cap_bot=True)
    cyan_glow.box(18.68, 6.45, 0.0, 0.25, 0.52, 20.6, DAY_MEDIA_CYAN, 1.08)
    for cz in (-9.2, -3.2, 3.2, 9.2):
        skirt.box(17.6, 0.4, cz, 0.55, 5.8, 0.55, STEEL_LOUVER, 1.02, cap_top=False)

    # Vibrant multi-zone Dongdaemun night retail media-strip ribbons wrapping the curved east & N/S podium!
    # Ground-floor fashion showcase lobby glow
    office_glow.curved_east_bay(12.8, 0.0, 3.45, 17.8, 1.4, 5.6, 10, DAY_OFFICE_GLOW, 1.04, cap_top=False)
    # 2F-3F electric-cyan media-facade strip facing DDP & wrapping North/South corners
    cyan_glow.curved_east_bay(12.8, 0.0, 3.98, 19.6, 9.2, 11.4, 12, DAY_MEDIA_CYAN, 1.06, cap_top=False)
    cyan_glow.box(0.0, 9.2, -25.52, 20.0, 2.0, 0.26, DAY_MEDIA_CYAN, 1.04)
    cyan_glow.box(0.0, 9.2, 25.52, 20.0, 2.0, 0.26, DAY_MEDIA_CYAN, 1.04)
    # 4F-5F vivid coral-gold fashion display strip facing DDP & Dongdaemun plaza
    amber_glow.curved_east_bay(12.8, 0.0, 3.98, 19.6, 16.4, 19.2, 12, DAY_CROWN_AMBER, 1.08, cap_top=False)
    amber_glow.box(0.0, 16.4, -25.52, 20.0, 2.4, 0.26, DAY_CROWN_AMBER, 1.05)
    amber_glow.box(0.0, 16.4, 25.52, 20.0, 2.4, 0.26, DAY_CROWN_AMBER, 1.05)
    # 6F-7F upper electric-cyan & warm retail terrace ribbon
    cyan_glow.curved_east_bay(12.8, 0.0, 3.98, 19.6, 24.0, 26.8, 12, DAY_MEDIA_CYAN, 1.08, cap_top=False)
    office_glow.poly_prism(chamfer_rect(-13.38, 13.55, -25.18, 25.18, 2.6), 23.4, 28.4, DAY_OFFICE_GLOW, 1.00, cap_top=False)

    # =========================================================================
    # 3. 34-STORY CHAMFERED SILVER-WHITE GRANITE & DARK-BLUE CURTAINWALL DOOSAN TOWER
    #    (y = 32.0 .. 138.0 m, signature chamfered octagonal plan)
    # =========================================================================
    tw_outer  = chamfer_rect(-12.6, 12.6, -22.6, 22.6, 4.4)
    tw_glass  = chamfer_rect(-12.2, 12.2, -22.2, 22.2, 4.2)
    tw_glow   = chamfer_rect(-12.38, 12.38, -22.38, 22.38, 4.3)
    tw_louver = chamfer_rect(-11.5, 11.5, -21.5, 21.5, 4.0)

    # Recessed dark-blue reflective curtainwall shaft (lower & upper tower sections)
    glass.poly_prism(tw_glass, 32.0, 82.0, GLASS_BLUE, 1.00, cap_top=False)
    glass.poly_prism(tw_glass, 88.0, 138.0, GLASS_CURTAIN, 1.04, cap_top=True)

    # Crisp vertical silver-white granite architectural piers framing the chamfered corners & center spine
    for px, pz in (
        (-12.5, -13.0), (-12.5, 0.0), (-12.5, 13.0),
        (12.5, -13.0),  (12.5, 0.0),  (12.5, 13.0),
        (-5.2, -22.5),  (5.2, -22.5),
        (-5.2, 22.5),   (5.2, 22.5),
    ):
        granite.box(px, 32.0, pz, 1.45, 106.0, 1.45, GRANITE_WHITE, 1.03, cap_top=False)

    # Lower 16-story office shaft (y = 32.0 .. 82.0 m): 6 silver-white granite spandrel rings + office glow bands
    for bi in range(6):
        yb = 32.0 + bi * 8.3
        granite.poly_prism(tw_outer, yb, yb + 3.2, GRANITE_SILVER, 1.00 + 0.02 * (bi % 2), cap_top=False)
        if bi in (0, 2, 3, 5):
            office_glow.poly_prism(tw_glow, yb + 3.45, yb + 7.85, DAY_OFFICE_GLOW, 1.00, cap_top=False)

    # Iconic recessed double-height dark louvered mechanical mid-belt (y = 82.0 .. 88.0 m)
    skirt.poly_prism(tw_louver, 82.0, 88.0, STEEL_LOUVER, 0.96, cap_top=True)
    granite.poly_prism(tw_outer, 81.2, 82.4, GRANITE_WHITE, 1.05, cap_top=True)
    granite.poly_prism(tw_outer, 87.6, 89.0, GRANITE_WHITE, 1.05, cap_top=True)
    # Mid-tower cyan accent light stripe facing Dongdaemun skyline
    cyan_glow.poly_prism(tw_glow, 84.4, 85.6, DAY_MEDIA_CYAN, 1.06, cap_top=False)

    # Upper 16-story office shaft (y = 89.0 .. 138.0 m): 6 silver-white granite spandrel rings + office glow bands
    for bi in range(6):
        yb = 89.0 + bi * 8.15
        granite.poly_prism(tw_outer, yb, yb + 3.15, GRANITE_WHITE, 1.01 + 0.02 * (bi % 2), cap_top=False)
        if bi in (0, 1, 3, 4, 5):
            office_glow.poly_prism(tw_glow, yb + 3.40, yb + 7.75, DAY_OFFICE_GLOW, 1.04, cap_top=False)

    # =========================================================================
    # 4. CHAMFERED TIERED SKYSCRAPER CROWN & ILLUMINATED BEACON MAST (y = 138.0..156.2 m)
    # =========================================================================
    # Tier 1 crown frieze (y = 138.0 .. 143.5 m)
    granite.poly_prism(tw_outer, 138.0, 140.4, GRANITE_PODIUM, 1.06, cap_top=True)
    amber_glow.poly_prism(chamfer_rect(-12.72, 12.72, -22.72, 22.72, 4.4), 140.4, 142.4, DAY_CROWN_AMBER, 1.08, cap_top=False)
    granite.poly_prism(tw_outer, 142.4, 143.8, GRANITE_PODIUM, 1.07, cap_top=True)

    # Tier 2 stepped chamfered crown lantern (y = 143.8 .. 149.2 m)
    cr2_out = chamfer_rect(-9.6, 9.6, -17.4, 17.4, 3.6)
    cr2_gls = chamfer_rect(-9.2, 9.2, -17.0, 17.0, 3.4)
    glass.poly_prism(cr2_gls, 143.8, 148.4, GLASS_CURTAIN, 1.06, cap_top=True)
    cyan_glow.poly_prism(chamfer_rect(-9.42, 9.42, -17.22, 17.22, 3.5), 144.6, 147.6, DAY_MEDIA_CYAN, 1.08, cap_top=False)
    granite.poly_prism(cr2_out, 148.2, 149.4, GRANITE_PODIUM, 1.08, cap_top=True)

    # Tier 3 apex penthouse & twin glowing architectural spire masts (y = 149.4 .. 156.2 m)
    cr3_out = chamfer_rect(-6.4, 6.4, -11.6, 11.6, 2.4)
    skirt.poly_prism(cr3_out, 149.4, 152.2, STEEL_LOUVER, 1.02, cap_top=True)
    amber_glow.poly_prism(chamfer_rect(-6.58, 6.58, -11.78, 11.78, 2.4), 151.6, 152.6, DAY_CROWN_AMBER, 1.10, cap_top=True)
    # Twin slender architectural crown masts
    for mz in (-5.2, 5.2):
        skirt.frustum(0.0, mz, 0.55, 0.22, 152.2, 155.2, 8, STEEL_MAST, 1.05, cap_top=True)
        amber_glow.frustum(0.0, mz, 0.32, 0.14, 155.1, 156.2, 8, DAY_CROWN_AMBER, 1.10, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite     = BucketBuilder("Doota_Silver_Granite",   roughness=0.50, metallic=0.14)
    glass       = BucketBuilder("Doota_Blue_Curtainwall", roughness=0.12, metallic=0.72)
    skirt       = BucketBuilder("Doota_Dark_Skirt_Steel", roughness=0.60, metallic=0.36)
    office_glow = BucketBuilder("Doota_Office_Warm_Glow", roughness=0.20, metallic=0.10,
                                emissive_rgb=(1.00, 0.90, 0.72), emissive_strength=1.65)
    cyan_glow   = BucketBuilder("Doota_Media_Cyan_Glow",  roughness=0.18, metallic=0.14,
                                emissive_rgb=(0.24, 0.86, 1.00), emissive_strength=2.15)
    amber_glow  = BucketBuilder("Doota_Crown_Amber_Glow", roughness=0.18, metallic=0.16,
                                emissive_rgb=(1.00, 0.52, 0.22), emissive_strength=2.25)

    build_doota_mall(granite, glass, skirt, office_glow, cyan_glow, amber_glow)

    objs = [b.to_object() for b in (granite, glass, skirt, office_glow, cyan_glow, amber_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[doota-mall] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[doota-mall] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
