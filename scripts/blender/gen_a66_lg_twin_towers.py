"""
scripts/blender/gen_a66_lg_twin_towers.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A66 Yeongdeungpo-gu Yeouido LG Twin Towers (여의도 LG트윈타워, SOM 1987)
(37.527980, 126.929240, ry = +0.662 rad, demY = 16.18 m, h = 144.0 m,
 replacing c_-9_8 #4 West Tower, #6 Central Podium Atrium, #7 East Tower and hlod #9202)
Zero-JS GLB Hero Asset (`public/models/heroes/lg-twin-towers.glb`, +0 B JS), paired with
`farShapes["lg-twin-towers"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact surveyed footprints of c_-9_8 #4, #6, #7; preserves
Mapo Bridge, Yeouido Park, Yeoui-daero, Yeouidong-ro, Parc1/IFC, and neighboring #5, #9, #8, #15):
  - Twin 34-story 144 m symmetrical echelon towers (West Tower #4 & East Tower #7) featuring
    SOM's unmistakable 5-step 45-degree sawtooth diagonal corner notches facing the Han River.
  - Silver-gray Korean granite cladding with crisp horizontal dark-reflective ribbon window bands
    wrapping cleanly around every stepped 45-degree corner notch, deep recessed double-height
    mechanical mid-belt (17F-18F) with dark louvered steel vents, and double-height granite
    colonnade plinth & lobby (-4.2 m skirt absorbing the SW grade slope seamlessly).
  - Linking central glass atrium podium (#6) with exact stepped 45-degree chevron north facade,
    pyramidal skylight glass roof & exposed steel ribs, and wide covered south entrance canopy.
  - Iconic twin glowing warm-white office bands + unmistakable LG crimson-accented crown rings
    overlooking the Han River at night (night k = 1; crisp architectural granite/glass at noon k = 0).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Korean_Silver_Granite (roughness 0.56, metallic 0.10, non-emissive)
  2. Dark_Ribbon_Glass     (roughness 0.14, metallic 0.66, non-emissive)
  3. Dark_Granite_Skirt    (roughness 0.72, metallic 0.06, non-emissive)
  4. Mechanical_Dark_Steel (roughness 0.34, metallic 0.74, non-emissive)
  5. Office_Window_Glow    (roughness 0.20, metallic 0.10, warm-white office & atrium lobby glow)
  6. Crown_Crimson_Glow    (roughness 0.18, metallic 0.15, LG heritage crimson-red twin crown rings)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a66_lg_twin_towers.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "lg-twin-towers.glb")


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


# Authentic SOM Yeouido LG Twin Towers palette (Korean silver-gray granite, dark ribbon glass, crimson crown accent)
GRANITE_SILVER  = 0xb8bec6
GRANITE_LIGHT   = 0xcad0d7
GRANITE_BAND    = 0x9ea5ae

GLASS_RIBBON    = 0x223242
GLASS_ATRIUM    = 0x3f617c
GLASS_SKYLIGHT  = 0x5c809c

GRANITE_DARK    = 0x3b4047
GRANITE_SKIRT   = 0x2d3138
GRANITE_PLAZA   = 0x62676f

STEEL_DARK      = 0x333a44
STEEL_LOUVER    = 0x454e5a
STEEL_FRAME     = 0x7c8692

DAY_OFFICE_GLOW = 0x5b6a7a
DAY_LOBBY_GLOW  = 0x7c7468
DAY_CROWN_RED   = 0xa82238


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

    def poly_prism(self, pts_ccw, y0, y1, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Extrude a 2D polygon in local (lx, lz) with guaranteed outward normals.
        Note: in Three.js XZ plane (X right, Z south/toward viewer), a CW polygon in (X, Z)
        has outward edge normal to the right of (p[i]->p[i+1]) when Y is up.
        We compute signed area in (x, z) and orient so every side quad faces outward!
        """
        n = len(pts_ccw)
        if n < 3:
            return
        # Signed area: sum (x_i * z_{i+1} - x_{i+1} * z_i)
        # For a standard rectangle (-1,-1)->(1,-1)->(1,1)->(-1,1):
        # (-1)(-1)-(1)(-1)=2, (1)(1)-(1)(-1)=2, (1)(1)-(-1)(1)=2, (-1)(-1)-(-1)(1)=2 => +8
        # Edge (-1,-1)->(1,-1) has dx=+2, dz=0; outward normal is (0, -1) = (dz, -dx).
        # Cross product (p1-p0) x (t0-p0) in Three.js Y-up:
        # (dx, 0, dz) x (0, h, 0) = (-dz*h, 0, dx*h). So to get outward (+dz, 0, -dx),
        # we want quad (b_{i+1}, b_i, t_i, t_{i+1}) when signed area > 0!
        area2 = 0.0
        for i in range(n):
            x0, z0 = pts_ccw[i]
            x1, z1 = pts_ccw[(i + 1) % n]
            area2 += x0 * z1 - x1 * z0
        pts = list(pts_ccw) if area2 > 0 else list(reversed(pts_ccw))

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
                # Top face outward normal +Y: in (x,z) with area2>0, reversed(tvs) is CCW from +Y!
                self.bm.faces.new(list(reversed(tvs))).smooth = False
            except ValueError:
                pass
        if cap_bot:
            try:
                self.bm.faces.new(bvs).smooth = False
            except ValueError:
                pass

    def skylight_pyramid(self, x0, x1, z0, z1, y_eave, y_peak, hex_c, shade=1.0):
        """4-sided hipped/pyramidal glass atrium roof with verified outward normals."""
        cx, cz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        p00 = self._v((x0, y_eave, z0), r0)
        p10 = self._v((x1, y_eave, z0), r0)
        p11 = self._v((x1, y_eave, z1), r0)
        p01 = self._v((x0, y_eave, z1), r0)
        pk  = self._v((cx, y_peak, cz), r1)
        for vs in (
            (p01, p11, pk),
            (p11, p10, pk),
            (p10, p00, pk),
            (p00, p01, pk),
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


def make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner="nw", n_steps=5, notch_size=14.5, inset=0.0):
    """Build SOM LG Twin Towers exact plan polygon with 5-step 45-deg sawtooth diagonal corner.
    notch_corner: 'nw' (West Tower, cuts x0/z0 corner) or 'ne' (East Tower, cuts x1/z0 corner).
    """
    xa, xb = x0 + inset, x1 - inset
    za, zb = z0 + inset, z1 - inset
    ns = max(4.0, notch_size - inset * 0.6)
    step = ns / n_steps
    pts = []
    if notch_corner == "nw":
        # Start at SW (xa, zb), go to SE (xb, zb), NE (xb, za), north edge to (xa+ns, za), then sawtooth to (xa, za+ns)
        pts.append((xa, zb))
        pts.append((xb, zb))
        pts.append((xb, za))
        pts.append((xa + ns, za))
        for i in range(n_steps):
            cx = xa + ns - i * step
            cz = za + (i + 1) * step
            pts.append((cx, cz))
            if i < n_steps - 1:
                pts.append((cx - step, cz))
            else:
                pts.append((xa, za + ns))
    else:
        # 'ne': cut (xb, za) corner
        # Start at SW (xa, zb), SE (xb, zb), east edge up to (xb, za+ns), then sawtooth up to (xb-ns, za), NW (xa, za)
        pts.append((xa, zb))
        pts.append((xb, zb))
        pts.append((xb, za + ns))
        for i in range(n_steps):
            cx = xb - (i + 1) * step
            cz = za + ns - i * step
            pts.append((cx, cz))
            if i < n_steps - 1:
                pts.append((cx, cz - step))
            else:
                pts.append((xb - ns, za))
        pts.append((xa, za))
    return pts


def make_podium_chevron_poly(x0, x1, z_north_tip, z_south, notch_depth=16.5, n_steps=4, inset=0.0):
    """Build Central Podium Atrium exact polygon matching c_-9_8 #6:
    Symmetric 45-degree stepped diamond-chevron north facade facing the Han River.
    """
    xa, xb = x0 + inset, x1 - inset
    zt = z_north_tip + inset
    zs = z_south - inset
    xm = (xa + xb) * 0.5
    tip_hw = 7.5 - inset * 0.3
    step_z = (notch_depth - inset * 0.4) / n_steps
    step_x = ( (xb - xa) * 0.5 - tip_hw - 7.0 ) / n_steps

    pts = [(xa, zs), (xb, zs), (xb, zt + notch_depth)]
    # Step up from east toward north tip
    for i in range(n_steps):
        px = xm + tip_hw + (n_steps - 1 - i) * step_x
        pz = zt + (n_steps - i) * step_z
        pts.append((px + step_x, pz))
        pts.append((px, pz))
    # North flat tip
    pts.append((xm + tip_hw, zt))
    pts.append((xm - tip_hw, zt))
    # Step down from north tip toward west
    for i in range(n_steps):
        px = xm - tip_hw - i * step_x
        pz = zt + (i + 1) * step_z
        pts.append((px, pz))
        pts.append((px - step_x, pz))
    pts.append((xa, zt + notch_depth))
    return pts


def build_som_tower(
    granite, glass, skirt, steel, office_glow, crown_glow,
    x0, x1, z0, z1, notch_corner, total_h=144.0, seed=0
):
    """Build one 34-story 144 m SOM LG Twin Tower with 5-step sawtooth 45-deg corner."""
    cx = (x0 + x1) * 0.5
    cz = (z0 + z1) * 0.5
    w = x1 - x0
    d = z1 - z0

    outer_poly = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=0.0)
    skirt_poly = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=-0.45)
    glass_poly = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=0.35)
    glow_poly  = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=0.18)
    louver_poly = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=0.95)
    crown_poly  = make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=2.2)

    # 1. Deep dark granite skirt (-4.2 m .. +4.6 m) absorbing Yeouido SW embankment (+3.96 m) cleanly
    skirt.poly_prism(skirt_poly, -4.2, 4.6, GRANITE_SKIRT, 0.96, cap_top=True)
    # Recessed double-height granite lobby colonnade (y = 4.6 .. 13.5 m)
    glass.poly_prism(louver_poly, 4.6, 13.5, GLASS_RIBBON, 0.96, cap_top=False)
    office_glow.poly_prism(
        make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=0.72),
        5.2, 12.6, DAY_LOBBY_GLOW, 1.00, cap_top=False
    )
    # Granite perimeter piers along lobby colonnade
    for sx in (-1.0, 1.0):
        for i in range(4):
            pz = z0 + 3.2 + i * ((d - 6.4) / 3.0)
            px = (x0 + 0.8) if sx < 0 else (x1 - 0.8)
            # Skip piers inside the diagonal notch cut
            if notch_corner == "nw" and px < x0 + 15.0 and pz < z0 + 15.0:
                continue
            if notch_corner == "ne" and px > x1 - 15.0 and pz < z0 + 15.0:
                continue
            skirt.box(px, 4.6, pz, 1.5, 8.9, 1.5, GRANITE_DARK, 1.02, cap_top=False)
    for sz in (-1.0, 1.0):
        for i in range(5):
            px = x0 + 3.5 + i * ((w - 7.0) / 4.0)
            pz = (z0 + 0.8) if sz < 0 else (z1 - 0.8)
            if notch_corner == "nw" and px < x0 + 15.0 and pz < z0 + 15.0:
                continue
            if notch_corner == "ne" and px > x1 - 15.0 and pz < z0 + 15.0:
                continue
            skirt.box(px, 4.6, pz, 1.5, 8.9, 1.5, GRANITE_DARK, 1.02, cap_top=False)

    # Transfer fascia band at podium roof level
    granite.poly_prism(outer_poly, 13.5, 16.0, GRANITE_LIGHT, 1.04, cap_top=True)

    # 2. Lower 16-story shaft (y = 16.0 .. 70.0 m) & Upper 16-story shaft (y = 76.8 .. 134.8 m)
    # Recessed dark ribbon glass core behind crisp silver-gray Korean granite spandrel rings
    glass.poly_prism(glass_poly, 16.0, 70.0, GLASS_RIBBON, 1.00, cap_top=False)
    glass.poly_prism(glass_poly, 76.8, 134.8, GLASS_RIBBON, 1.03, cap_top=True)

    # Crisp horizontal silver-gray Korean granite spandrel bands + alternating night office ribbons
    # Lower zone: 6 macro-bands (step 9.0 m) for crisp facade rhythm & <180 KB budget
    for bi in range(6):
        y0_b = 16.0 + bi * 9.0
        granite.poly_prism(outer_poly, y0_b, y0_b + 4.10, GRANITE_SILVER, 0.99 + 0.02 * (bi % 2), cap_top=False)
        if (bi + seed) % 3 != 1:
            office_glow.poly_prism(glow_poly, y0_b + 4.35, y0_b + 8.65, DAY_OFFICE_GLOW, 0.98, cap_top=False)

    # 3. Iconic recessed double-height dark mechanical mid-belt (y = 70.0 .. 76.8 m)
    steel.poly_prism(louver_poly, 70.0, 76.8, STEEL_LOUVER, 0.96, cap_top=True)
    # Mid-belt horizontal brushed steel divider fin
    steel.poly_prism(glass_poly, 73.1, 73.8, STEEL_FRAME, 1.04, cap_top=False)
    # Crisp granite sill & lintel framing the mechanical mid-belt
    granite.poly_prism(outer_poly, 69.2, 70.4, GRANITE_LIGHT, 1.05, cap_top=True)
    granite.poly_prism(outer_poly, 76.4, 77.8, GRANITE_LIGHT, 1.05, cap_top=True)

    # Upper zone: 6 macro-bands (y = 77.8 .. 134.8 m, step 9.5 m)
    for bi in range(6):
        y0_b = 77.8 + bi * 9.5
        granite.poly_prism(outer_poly, y0_b, y0_b + 4.25, GRANITE_SILVER, 1.01 + 0.02 * (bi % 2), cap_top=False)
        if (bi + seed + 1) % 3 != 0:
            office_glow.poly_prism(glow_poly, y0_b + 4.50, y0_b + 9.10, DAY_OFFICE_GLOW, 1.02, cap_top=False)

    # 4. Signature Top Crown (y = 134.8 .. 144.0 m)
    # Heavy silver-gray granite cornice frieze + recessed upper observatory/executive glass band
    granite.poly_prism(outer_poly, 134.8, 138.0, GRANITE_LIGHT, 1.06, cap_top=True)
    # Twin glowing warm-white executive crown band
    office_glow.poly_prism(glow_poly, 138.0, 140.2, DAY_OFFICE_GLOW, 1.05, cap_top=False)
    # Upper granite parapet cap
    granite.poly_prism(outer_poly, 140.2, 142.8, GRANITE_LIGHT, 1.08, cap_top=True)
    # Unmistakable LG Twin Towers crimson-red crown ring beacon overlooking the Han River!
    crown_glow.poly_prism(
        make_sawtooth_tower_poly(x0, x1, z0, z1, notch_corner, n_steps=4, notch_size=14.6, inset=-0.12),
        142.2, 143.5, DAY_CROWN_RED, 1.04, cap_top=True
    )
    # Recessed rooftop mechanical penthouse & twin helipad deck
    steel.poly_prism(crown_poly, 142.8, total_h, STEEL_DARK, 0.98, cap_top=True)
    granite.box(cx, total_h, cz, 14.0, 0.45, 14.0, GRANITE_BAND, 1.02, cap_top=True)


def build_lg_twin_towers(granite, glass, skirt, steel, office_glow, crown_glow):
    # =========================================================================
    # 1. WEST TOWER (c_-9_8 #4, 34F, 144.0 m)
    #    Footprint: X = -89.0..-35.6, Z = -22.2..+13.2, NW 4-step sawtooth corner
    # =========================================================================
    build_som_tower(
        granite, glass, skirt, steel, office_glow, crown_glow,
        x0=-89.0, x1=-35.6, z0=-22.2, z1=13.2,
        notch_corner="nw", total_h=144.0, seed=0
    )

    # =========================================================================
    # 2. EAST TOWER (c_-9_8 #7, 34F, 144.0 m)
    #    Footprint: X = +30.4..+82.4, Z = -1.5..+34.0, NE 4-step sawtooth corner
    # =========================================================================
    build_som_tower(
        granite, glass, skirt, steel, office_glow, crown_glow,
        x0=30.4, x1=82.4, z0=-1.5, z1=34.0,
        notch_corner="ne", total_h=144.0, seed=2
    )

    # =========================================================================
    # 3. CENTRAL PODIUM ATRIUM (c_-9_8 #6, 4F, 18.5 m + 23.0 m skylight crown)
    #    Footprint: X = -35.6..+30.4, Z = -17.0..+11.0, stepped chevron north facade
    # =========================================================================
    pod_skirt = make_podium_chevron_poly(-35.6, 30.4, -17.0, 11.0, notch_depth=16.5, n_steps=3, inset=-0.4)
    pod_outer = make_podium_chevron_poly(-35.6, 30.4, -17.0, 11.0, notch_depth=16.5, n_steps=3, inset=0.0)
    pod_glass = make_podium_chevron_poly(-35.6, 30.4, -17.0, 11.0, notch_depth=16.5, n_steps=3, inset=0.45)
    pod_glow  = make_podium_chevron_poly(-35.6, 30.4, -17.0, 11.0, notch_depth=16.5, n_steps=3, inset=0.25)

    # Dark granite plinth & skirt (-4.2 .. +2.2 m)
    skirt.poly_prism(pod_skirt, -4.2, 2.2, GRANITE_SKIRT, 0.98, cap_top=True)
    # Atrium glass walls (y = 2.2 .. 15.8 m) + warm glowing lobby atrium core
    glass.poly_prism(pod_glass, 2.2, 15.8, GLASS_ATRIUM, 1.02, cap_top=True)
    office_glow.poly_prism(pod_glow, 3.0, 14.5, DAY_LOBBY_GLOW, 1.02, cap_top=False)
    # Crisp horizontal granite cornice & mid-level transfer spandrel
    granite.poly_prism(pod_outer, 8.2, 9.6, GRANITE_SILVER, 1.02, cap_top=False)
    granite.poly_prism(pod_outer, 15.6, 17.8, GRANITE_LIGHT, 1.05, cap_top=True)

    # Stepped pyramidal glass skylight roof over the central atrium (y = 17.8 .. 23.2 m)
    glass.skylight_pyramid(-21.0, 16.0, -5.5, 9.2, 17.8, 23.2, GLASS_SKYLIGHT, 1.06)
    # Exposed steel atrium ridge & hip ribs
    steel.box(-2.5, 17.8, 1.85, 37.5, 0.55, 0.65, STEEL_FRAME, 1.04)
    for rx in (-15.0, -2.5, 10.0):
        steel.box(rx, 17.8, 1.85, 0.55, 0.55, 15.0, STEEL_FRAME, 1.04)

    # Grand covered south entrance canopy facing Yeouido Park (+Z = +11.0..+18.5 m)
    skirt.box(-2.5, -4.2, 15.0, 34.0, 4.7, 9.0, GRANITE_PLAZA, 1.00, cap_top=True)
    granite.box(-2.5, 7.6, 14.8, 28.0, 1.15, 7.6, GRANITE_LIGHT, 1.05, cap_top=True, cap_bot=True)
    crown_glow.box(-2.5, 8.2, 18.65, 16.0, 0.55, 0.30, DAY_CROWN_RED, 1.05)
    for px in (-14.5, -6.5, 1.5, 9.5):
        steel.box(px, 0.5, 17.8, 0.72, 7.1, 0.72, STEEL_DARK, 1.02, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite     = BucketBuilder("Korean_Silver_Granite", roughness=0.56, metallic=0.10)
    glass       = BucketBuilder("Dark_Ribbon_Glass",     roughness=0.14, metallic=0.66)
    skirt       = BucketBuilder("Dark_Granite_Skirt",    roughness=0.72, metallic=0.06)
    steel       = BucketBuilder("Mechanical_Dark_Steel", roughness=0.34, metallic=0.74)
    office_glow = BucketBuilder("Office_Window_Glow",    roughness=0.20, metallic=0.10,
                                emissive_rgb=(1.00, 0.90, 0.72), emissive_strength=1.55)
    crown_glow  = BucketBuilder("Crown_Crimson_Glow",    roughness=0.18, metallic=0.15,
                                emissive_rgb=(0.98, 0.16, 0.28), emissive_strength=2.30)

    build_lg_twin_towers(granite, glass, skirt, steel, office_glow, crown_glow)

    objs = [b.to_object() for b in (granite, glass, skirt, steel, office_glow, crown_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[lg-twin-towers] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[lg-twin-towers] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
