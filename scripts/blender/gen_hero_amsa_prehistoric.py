"""
scripts/blender/gen_hero_amsa_prehistoric.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A42 Seoul Amsa-dong Prehistoric Site Pit-House Village & Exhibition Hall
(암사동 선사유적지 움집마을 & 선사박물관, Gangdong-gu Amsa-dong, 37.560300, 127.130400)
Historic Site No. 267 (6,000-year-old Neolithic village along the Han River).
Zero-JS GLB Hero Asset (`public/models/heroes/amsa-prehistoric.glb`) loaded via A25 GLTFLoader (`+0 B JS`).

Architecture (world-aligned frame ry = 0.0 centered at 37.560300, 127.130400, HDEM = 19.25 m;
respects real OSM park footpath R#23 running NNE-SSW through (0, 0) between the village & museum,
and footpath R#24 looping east at x = +31..+37 m; 0 overlapping OSM buildings within 62 m):
  - Reconstructed Neolithic Pit-House Village (West/Central meadow, x in [-30, -3], z in [-21, +26]):
      * 8 sculpted conical thatched pit-houses (`움집`) of varied scales (R = 3.1..5.0 m, H = 3.9..6.2 m),
        each seated at its exact measured HDEM grade (-0.92..0.0 m rel. to 19.25 m) with a deep -2.6 m
        compacted-earth rim mound & foundation skirt so ZERO edges float on the Han River bank slope.
      * Multi-tiered sculpted straw-thatch conical roofs (3 stepped reed/straw bands + radial ridge ribs +
        woven crown cap), exposed crossed timber ridge poles (`교차 용마루목`) jutting above each apex,
        recessed earthen/timber trapezoidal entryways facing the village clearing, and warm recessed evening
        hearth fire glow inside each portal (`Night_Glow_Hearth`, zero daytime leak!).
      * Central village communal fire pit with stone hearth ring & crossed timber logs, rustic split-timber
        post-and-rail trail fence curving along footpath R#23, carved granite site markers, and a signature
        giant Neolithic Comb-Pattern Pottery (`빗살무늬토기`) stone/terracotta plinth monument at the entrance!
  - Curved Modern Amsa Prehistoric Exhibition Hall (East terrace pocket, x in [+9, +30], z in [-20, +6]):
      * Sweeping semi-circular arc stone/concrete exhibition pavilion opening toward the Neolithic village
        across trail R#23, seated on a deep -2.6 m architectural concrete retaining plinth & arrival steps.
      * Sculpted sweeping arc roof rising from the eastern berm toward a dramatic cantilevered gallery
        canopy, crowned with a raised central glazed oculus skylight dome (`천창 오큘러스`) with dark steel
        radial mullions, and panoramic curved gallery glazing (`Night_Glow_Museum`, zero daytime leak!).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Earth_Stone_Plinth (roughness 0.88, metallic 0.02, non-emissive)
  2. Thatch_Straw       (roughness 0.92, metallic 0.00, non-emissive)
  3. Timber_DarkMetal   (roughness 0.76, metallic 0.14, non-emissive)
  4. Night_Glow_Hearth  (roughness 0.34, metallic 0.02, warm Neolithic hearth fire glow, TOD-modulated)
  5. Night_Glow_Museum  (roughness 0.22, metallic 0.08, exhibition gallery & oculus glow, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_amsa_prehistoric.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "amsa-prehistoric.glb")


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


# Curated Amsa-dong Neolithic Village & Modern Exhibition Hall Palette
EARTH_MOUND  = 0x76644d  # Compacted Neolithic earthen rim mound & buried skirt
EARTH_DARK   = 0x574837  # Deep recessed pit-house earthen jambs & hearth soil
STONE_MARKER = 0x9c9890  # Carved granite prehistoric heritage markers & hearth boulders
POTTERY_CLAY = 0xa86442  # Iconic comb-pattern terracotta pottery monument (`빗살무늬토기`)
POTTERY_BAND = 0x7d452b  # Incised comb-pattern pottery horizontal bands

CONC_PLINTH  = 0x7d7a73  # Museum architectural concrete foundation skirt (-2.6 m)
CONC_WALL    = 0xc4beb2  # Warm bush-hammered sandstone/concrete curved gallery drum
CONC_ROOF    = 0x9e988c  # Sculpted sweeping museum arc roof shell & parapet coping
CONC_STEP    = 0xd2ccc0  # Museum curved arrival terrace paving & steps

THATCH_BASE  = 0x9b8053  # Weathered lower conical reed/straw thatch tier
THATCH_MID   = 0xb49661  # Sun-dried golden-tan middle thatch band
THATCH_TOP   = 0xc7aa72  # Sunlit upper straw thatch & woven crown cap
THATCH_RIB   = 0x7e663f  # Shadowed thatch seam / vertical straw ridge ribs

TIMBER_POLE  = 0x5a402a  # Crossed exposed apex ridge poles & portal lintels
TIMBER_FENCE = 0x73553a  # Split-timber post-and-rail park trail fence
STEEL_DARK   = 0x313840  # Museum dark anodized steel oculus ribs, curtain mullions & canopy fascia

HEARTH_DAY   = 0x3b2a1e  # Dark earthen soot interior by day (glows warm amber fire at night!)
EMBER_DAY    = 0x5c3720  # Charred hearth logs by day (glows warm fire pit at night!)
GLASS_DAY    = 0x3c5163  # Cool architectural gallery glass by day (glows warm museum gold at night!)
OCULUS_DAY   = 0x7a96ab  # Skylight glazed oculus by day (glows warm lantern dome at night!)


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

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False, yaw=0.0):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        ca, sa = math.cos(yaw), math.sin(yaw)

        def rot(lx, ly, lz):
            return (cx + ca * lx + sa * lz, ly, cz - sa * lx + ca * lz)

        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v(rot(-hx, y0, -hz), r0); b10 = self._v(rot(hx, y0, -hz), r0)
        b11 = self._v(rot(hx, y0, hz), r0);  b01 = self._v(rot(-hx, y0, hz), r0)
        t00 = self._v(rot(-hx, y1, -hz), r1); t10 = self._v(rot(hx, y1, -hz), r1)
        t11 = self._v(rot(hx, y1, hz), r1);  t01 = self._v(rot(-hx, y1, hz), r1)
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

    def frustum(self, cx, y0, cz, r_bot, r_top, h, segs, hex_c, shade=1.0, cap_top=True, smooth=False, phase=0.0):
        c0 = hex_rgb(hex_c, shade * 0.90)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ring0, ring1 = [], []
        for i in range(segs):
            a = phase + 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            ring0.append(self._v((cx + ca * r_bot, y0, cz + sa * r_bot), r0))
            if r_top > 0.01:
                ring1.append(self._v((cx + ca * r_top, y0 + h, cz + sa * r_top), r1))
        if r_top <= 0.01:
            apex = self._v((cx, y0 + h, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ring0[i], ring0[j], apex)).smooth = smooth
                except ValueError:
                    pass
        else:
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i])).smooth = smooth
                except ValueError:
                    pass
            if cap_top:
                vc = self._v((cx, y0 + h, cz), r1)
                for i in range(segs):
                    j = (i + 1) % segs
                    try:
                        self.bm.faces.new((vc, ring1[i], ring1[j])).smooth = False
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
        vx = (ty * uz - tz * uy)
        vy = (tz * ux - tx * uz)
        vz = (tx * uy - ty * ux)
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

    def arc_extrude(self, cx, cz, r_in, r_out, a0, a1, segs, y_bot, y_top_in, y_top_out, hex_c, shade=1.0, cap_top=True):
        """Extruded curved architectural arc wedge (clean outward normals, compact tris!)."""
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bi, bo, ti, to = [], [], [], []
        for i in range(segs + 1):
            a = a0 + (a1 - a0) * i / segs
            ca, sa = math.cos(a), math.sin(a)
            bi.append(self._v((cx + ca * r_in,  y_bot,     cz + sa * r_in),  r0))
            bo.append(self._v((cx + ca * r_out, y_bot,     cz + sa * r_out), r0))
            ti.append(self._v((cx + ca * r_in,  y_top_in,  cz + sa * r_in),  r1))
            to.append(self._v((cx + ca * r_out, y_top_out, cz + sa * r_out), r1))
        for i in range(segs):
            # Outer face, inner face, top face
            for vs in (
                (bo[i], bo[i + 1], to[i + 1], to[i]),
                (bi[i + 1], bi[i], ti[i], ti[i + 1]),
            ):
                try:
                    self.bm.faces.new(vs).smooth = False
                except ValueError:
                    pass
            if cap_top:
                try:
                    self.bm.faces.new((ti[i], to[i], to[i + 1], ti[i + 1])).smooth = False
                except ValueError:
                    pass
        # End caps at a0 and a1
        for vs in (
            (bi[0], bo[0], to[0], ti[0]),
            (bo[segs], bi[segs], ti[segs], to[segs]),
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


def build_pit_house(earth, thatch, timber, em_hearth, cx, y_ground, cz, radius, height, door_angle, shade_var=1.0):
    """Build one sculpted Neolithic conical thatched pit-house (움집) grounded flush to exact HDEM."""
    segs = 10
    skirt_y = y_ground - 2.60
    rim_y = y_ground + 0.36

    # 1. Compacted earthen pit-house rim mound & deep -2.6 m buried foundation skirt (zero floating!)
    earth.frustum(cx, skirt_y, cz, radius * 1.12, radius * 1.06, (y_ground - skirt_y + 0.15), segs, EARTH_MOUND, 0.94 * shade_var, cap_top=False)
    earth.frustum(cx, y_ground + 0.10, cz, radius * 1.06, radius * 0.94, 0.34, segs, EARTH_MOUND, 1.02 * shade_var, cap_top=True)

    # 2. Multi-tiered sculpted straw-thatch conical roof (3 stepped layered reed bands + crown cap!)
    # Tier 1: Lower overhanging thatch skirt (broad eaves gripping earthen rim)
    h1 = height * 0.36
    thatch.frustum(cx, rim_y - 0.12, cz, radius * 1.04, radius * 0.72, h1, segs, THATCH_BASE, 0.98 * shade_var, cap_top=False)
    # Tier 2: Middle stepped reed-thatch layer (subtle eaves overhang step creates authentic layered silhouette!)
    h2 = height * 0.34
    y2 = rim_y - 0.12 + h1 * 0.92
    thatch.frustum(cx, y2, cz, radius * 0.78, radius * 0.42, h2, segs, THATCH_MID, 1.02 * shade_var, cap_top=False, phase=math.pi / segs)
    # Tier 3: Upper conical thatch peak & woven reed crown cap
    h3 = height * 0.34
    y3 = y2 + h2 * 0.92
    thatch.frustum(cx, y3, cz, radius * 0.48, 0.18, h3, segs, THATCH_TOP, 1.05 * shade_var, cap_top=True)
    # Tight woven reed crown collar just below the crossed apex poles
    thatch.frustum(cx, y3 + h3 * 0.72, cz, 0.44, 0.24, height * 0.14, 8, THATCH_RIB, 0.96 * shade_var, cap_top=True)

    # Radial thatch seam ribs running down the cone (5 sculpted ribs per hut for rich sunlit texture!)
    y_apex = y3 + h3
    for i in range(5):
        a = door_angle + 0.62 + 2.0 * math.pi * i / 5.0
        ca, sa = math.cos(a), math.sin(a)
        p_top = (cx + ca * 0.22, y_apex - 0.15, cz + sa * 0.22)
        p_bot = (cx + ca * (radius * 1.03), rim_y, cz + sa * (radius * 1.03))
        thatch.beam(p_top, p_bot, 0.10, THATCH_RIB, 0.94 * shade_var)

    # 3. Exposed Crossed Timber Ridge Poles (`교차 용마루목`) jutting proudly from the conical apex!
    for sgn in (-1.0, 1.0):
        pa = door_angle + sgn * 0.55
        dx, dz = math.cos(pa), math.sin(pa)
        p_in  = (cx - dx * 0.42, y_apex - 0.85, cz - dz * 0.42)
        p_out = (cx + dx * 0.58, y_apex + 0.88, cz + dz * 0.58)
        timber.beam(p_in, p_out, 0.085, TIMBER_POLE, 1.02)

    # 4. Recessed Trapezoidal Earthen & Timber Entryway (`출입구`) + Warm Evening Hearth Glow!
    dc, ds = math.cos(door_angle), math.sin(door_angle)
    # Right vector perpendicular to door direction
    rc, rs = -ds, dc
    e_dist = radius * 0.90
    ex, ez = cx + dc * e_dist, cz + ds * e_dist
    ew = min(1.55, radius * 0.36)
    eh = min(2.15, height * 0.42)

    # Projecting thatched entrance hood canopy over the recessed portal
    hood_len = 1.35
    hx0, hz0 = cx + dc * (radius * 0.66), cz + ds * (radius * 0.66)
    hx1, hz1 = cx + dc * (radius * 0.98 + hood_len * 0.55), cz + ds * (radius * 0.98 + hood_len * 0.55)
    for side in (-1.0, 1.0):
        p_e0 = (hx0 + rc * side * (ew * 0.82), rim_y + eh * 0.36, hz0 + rs * side * (ew * 0.82))
        p_e1 = (hx1 + rc * side * (ew * 0.72), rim_y + eh * 0.32, hz1 + rs * side * (ew * 0.72))
        p_r0 = (hx0, rim_y + eh + 0.72, hz0)
        p_r1 = (hx1, rim_y + eh + 0.28, hz1)
        if side > 0:
            thatch.quad(p_e0, p_e1, p_r1, p_r0, THATCH_MID, 1.04 * shade_var)
        else:
            thatch.quad(p_e1, p_e0, p_r0, p_r1, THATCH_BASE, 0.94 * shade_var)
        # Flanking earthen/timber entry cheek post & angled side brace
        px = hx1 + rc * side * (ew * 0.58)
        pz = hz1 + rs * side * (ew * 0.58)
        timber.beam((px, skirt_y + 1.8, pz), (px, rim_y + eh * 0.45, pz), 0.11, TIMBER_POLE, 1.00)
        earth.slim_box(hx0 + dc * 0.45 + rc * side * (ew * 0.68), skirt_y, hz0 + ds * 0.45 + rs * side * (ew * 0.68),
                       0.42, (rim_y + eh * 0.38 - skirt_y), 1.15, EARTH_DARK, 0.96, yaw=-door_angle + math.pi * 0.5)

    # Timber portal lintel beam & crossed gable sticks
    timber.beam(
        (hx1 - rc * ew * 0.65, rim_y + eh * 0.40, hz1 - rs * ew * 0.65),
        (hx1 + rc * ew * 0.65, rim_y + eh * 0.40, hz1 + rs * ew * 0.65),
        0.09, TIMBER_POLE, 1.05,
    )
    # Recessed evening hearth fire glow panel set cleanly inside the portal opening (ZERO opaque glass in front!)
    gx = hx0 + dc * 0.62
    gz = hz0 + ds * 0.62
    hw_g = ew * 0.56
    p0 = (gx - rc * hw_g, y_ground + 0.06, gz - rs * hw_g)
    p1 = (gx + rc * hw_g, y_ground + 0.06, gz + rs * hw_g)
    p2 = (gx + rc * hw_g * 0.74, rim_y + eh * 0.90, gz + rs * hw_g * 0.74)
    p3 = (gx - rc * hw_g * 0.74, rim_y + eh * 0.90, gz - rs * hw_g * 0.74)
    em_hearth.quad(p0, p1, p2, p3, HEARTH_DAY, 1.08)


def build_neolithic_village_and_trails(earth, thatch, timber, em_hearth, em_mus):
    """Build 8 Neolithic pit-houses, communal fire pit, wooden trail fence, stone markers & pottery monument."""
    # Exact 8 pit-houses with measured HDEM ground elevations (rel. to 19.25 m) and varied authentic scales!
    # All positioned cleanly WEST of footpath R#23 so zero walking trails are obstructed,
    # with doorways oriented naturally around the central hearth clearing & park trail.
    huts = [
        # (cx, y_ground, cz, radius, height, door_angle_rad, shade_var)
        (-14.5, -0.51,  -2.5, 5.0, 6.2,  1.25, 1.03),  # Hut 0: Grand Chief Pit-House facing central fire pit & plaza
        (-22.0, -0.80, -13.5, 4.1, 5.1,  1.05, 0.97),  # Hut 1: NW family pit-house facing clearing
        ( -9.5, -0.26, -15.5, 3.6, 4.5,  1.45, 1.02),  # Hut 2: North pit-house facing village & trail
        (-26.5, -0.92,  -2.0, 3.8, 4.7,  0.85, 0.95),  # Hut 3: West Han-river-side pit-house facing fire pit
        (-24.5, -0.82,  11.5, 4.2, 5.2,  0.35, 1.00),  # Hut 4: SW large pit-house facing east toward clearing
        (-14.0, -0.38,  14.5, 3.5, 4.4,  1.20, 1.04),  # Hut 5: South-central pit-house facing trail approach
        ( -5.5, -0.01,  17.5, 3.2, 4.0,  1.55, 0.98),  # Hut 6: SE trail-side demonstration pit-house facing visitors
        (-18.5, -0.56,  22.5, 3.7, 4.6,  0.85, 0.96),  # Hut 7: Southern outer meadow pit-house facing SE trail
    ]
    for cx, yg, cz, rad, h, ang, sh in huts:
        build_pit_house(earth, thatch, timber, em_hearth, cx, yg, cz, rad, h, ang, sh)

    # ── Central Village Communal Hearth / Fire Pit at (-15.0, -0.47, +5.5) ──
    fx, fy, fz = -15.0, -0.47, 5.5
    earth.frustum(fx, fy - 1.2, fz, 2.35, 2.15, 1.38, 10, EARTH_DARK, 0.96, cap_top=True)
    for i in range(8):
        a = 2.0 * math.pi * i / 8.0
        earth.slim_box(fx + math.cos(a) * 1.45, fy + 0.05, fz + math.sin(a) * 1.45,
                       0.58, 0.42, 0.48, STONE_MARKER, 0.95 + 0.08 * (i % 2), yaw=a)
    # Crossed campfire logs & glowing evening fire ember cone inside stone ring
    for a in (0.3, 1.35, 2.4):
        ca, sa = math.cos(a), math.sin(a)
        timber.beam((fx - ca * 0.95, fy + 0.16, fz - sa * 0.95), (fx + ca * 0.85, fy + 0.62, fz + sa * 0.85), 0.10, TIMBER_POLE, 0.95)
    em_hearth.frustum(fx, fy + 0.15, fz, 0.92, 0.05, 1.15, 6, EMBER_DAY, 1.10, cap_top=False)

    # ── Iconic Neolithic Comb-Pattern Pottery Monument (`빗살무늬토기 조형물`) at (-5.2, -0.05, +5.2) ──
    px, py, pz = -5.2, -0.05, 5.2
    # Stepped granite circular pedestal with buried skirt
    earth.frustum(px, py - 1.8, pz, 2.45, 2.30, 2.10, 10, STONE_MARKER, 0.98, cap_top=True)
    earth.frustum(px, py + 0.30, pz, 1.65, 1.50, 0.42, 10, STONE_MARKER, 1.04, cap_top=True)
    # Sculpted pointed-base V-profile Comb-Pattern Pottery vessel (`빗살무늬토기`) rising +3.2 m!
    earth.frustum(px, py + 0.68, pz, 0.24, 0.82, 1.05, 10, POTTERY_CLAY, 0.98, cap_top=False)
    earth.frustum(px, py + 1.73, pz, 0.82, 1.18, 0.85, 10, POTTERY_BAND, 1.02, cap_top=False)
    earth.frustum(px, py + 2.58, pz, 1.18, 1.24, 0.72, 10, POTTERY_CLAY, 1.06, cap_top=True)
    # Subtle warm trail bollard lamps flanking the pottery plaza & heritage stele
    for bx, bz in ((px + 2.2, pz + 1.6), (px - 2.6, pz + 2.8)):
        earth.slim_box(bx, py - 0.8, bz, 0.36, 1.45, 0.36, STONE_MARKER, 1.02)
        em_mus.slim_box(bx, py + 0.65, bz, 0.28, 0.34, 0.28, OCULUS_DAY, 1.04)

    # ── Rustic Split-Timber Post-and-Rail Trail Fence & Granite Heritage Markers along Footpath R#23 ──
    # Two clean low post-and-rail fence runs framing the village meadow edge along R#23 (open entrance between!)
    fence_runs = [
        [(-5.4, -13.0, -0.18), (-4.6, -7.2, -0.14), (-3.8, -1.8, -0.10)],
        [(-1.8,   7.8, -0.02), ( 1.8, 11.4,  0.04), ( 5.8, 15.0,  0.06)],
    ]
    for run in fence_runs:
        for i, (fx_p, fz_p, fy_p) in enumerate(run):
            timber.slim_box(fx_p, fy_p - 0.85, fz_p, 0.22, 1.65, 0.22, TIMBER_FENCE, 1.00)
            if i < len(run) - 1:
                nx_p, nz_p, ny_p = run[i + 1]
                timber.beam((fx_p, fy_p + 0.68, fz_p), (nx_p, ny_p + 0.68, nz_p), 0.065, TIMBER_FENCE, 1.04)
                timber.beam((fx_p, fy_p + 0.36, fz_p), (nx_p, ny_p + 0.36, nz_p), 0.055, TIMBER_FENCE, 0.96)

    # Carved granite Historic Site No. 267 entrance monolith positioned cleanly beside the plaza entrance
    mx, my, mz = -6.2, -0.10, -0.8
    earth.slim_box(mx, my - 1.2, mz, 1.45, 2.95, 0.58, STONE_MARKER, 1.03, yaw=0.28)
    earth.slim_box(mx, my + 1.75, mz, 1.60, 0.22, 0.70, STONE_MARKER, 1.06, yaw=0.28)
    em_mus.slim_box(mx + 1.05, my + 0.15, mz + 0.45, 0.30, 0.40, 0.30, OCULUS_DAY, 1.05)


def build_curved_exhibition_hall(earth, timber, em_mus):
    """Signature curved modern Amsa Prehistoric Exhibition Hall with sweeping arc roof & central glazed oculus."""
    # Placed in the flat grassy pocket (x in [+9, +30], z in [-20, +6], HDEM ~ +0.13 m rel. to 19.25 m)
    # cleanly EAST of footpath R#23 and WEST of footpath R#24!
    cx, cz = 19.2, -7.2
    deck_y  = 0.55
    skirt_y = -2.60

    # Arc sweeps 205 deg on the east/north/south wrap, opening West-Southwest toward the Neolithic village!
    # Note in our XZ plane: angle 0 is +X (East), +pi/2 is +Z (South), pi is -X (West), -pi/2 is -Z (North).
    # Sweeping from -1.85 rad (-106 deg, NNW) clockwise around East (0) to +1.75 rad (+100 deg, SSW)
    a0 = -1.85
    a1 = 1.75
    segs = 12

    # 1. Deep -2.6 m circular/crescent concrete retaining plinth & broad curved arrival terrace steps
    earth.frustum(cx, skirt_y, cz, 12.2, 11.9, (deck_y - skirt_y), 14, CONC_PLINTH, 0.96, cap_top=True)
    earth.frustum(cx, deck_y - 0.12, cz, 12.3, 12.2, 0.16, 14, CONC_STEP, 1.04, cap_top=True)
    # Curved western entry steps descending toward trail R#23 (opening faces -X / village)
    for i in range(4):
        sy = deck_y - 0.18 * (i + 1)
        earth.arc_extrude(cx, cz, 11.5 + i * 0.55, 12.1 + i * 0.55, 2.35, 3.85, 6,
                          skirt_y, sy, sy, CONC_STEP if i % 2 == 0 else CONC_PLINTH, 1.02)

    # 2. Main Curved Sandstone/Concrete Exhibition Gallery Arc Drum (outer R = 11.4 m, inner courtyard R = 4.6 m)
    wall_top_in  = deck_y + 5.65
    wall_top_out = deck_y + 4.85
    earth.arc_extrude(cx, cz, 5.2, 11.3, a0, a1, segs, deck_y, wall_top_in, wall_top_out, CONC_WALL, 1.01)

    # Sculpted vertical stone architectural fins radiating along the outer curved drum
    for i in range(0, segs + 1, 2):
        a = a0 + (a1 - a0) * i / segs
        fx = cx + math.cos(a) * 11.45
        fz = cz + math.sin(a) * 11.45
        earth.slim_box(fx, deck_y, fz, 0.55, 4.95, 0.95, CONC_ROOF, 0.98, yaw=-a + math.pi * 0.5)

    # 3. Sweeping Curved Cantilevered Architectural Roof Shell (sloping up toward the central gallery & oculus!)
    earth.arc_extrude(cx, cz, 4.2, 12.3, a0 - 0.08, a1 + 0.08, segs,
                      deck_y + 4.65, deck_y + 6.65, deck_y + 5.35, CONC_ROOF, 1.04)
    # Dark anodized steel roof fascia trim along the cantilevered sweeping arc overhang
    timber.arc_extrude(cx, cz, 12.15, 12.45, a0 - 0.08, a1 + 0.08, segs,
                       deck_y + 4.95, deck_y + 5.45, deck_y + 5.45, STEEL_DARK, 1.02)

    # 4. Central Circular Atrium Core & Signature Raised Glazed Oculus Skylight (`천창 오큘러스`)!
    # Connects the crescent wings into a grand circular museum rotunda with panoramic village-facing glazing
    earth.frustum(cx, deck_y, cz, 5.6, 5.6, 1.15, 12, CONC_WALL, 1.02, cap_top=False)
    # Panoramic recessed curved gallery glazing facing the village & interior courtyard (NO opaque glass over glow!)
    em_mus.frustum(cx, deck_y + 1.05, cz, 5.35, 5.35, 4.75, 12, GLASS_DAY, 1.04, cap_top=False)
    # Dark architectural steel vertical curtain-wall mullions around the curved atrium
    for i in range(12):
        a = 2.0 * math.pi * i / 12.0
        mx = cx + math.cos(a) * 5.48
        mz = cz + math.sin(a) * 5.48
        timber.slim_box(mx, deck_y + 0.95, mz, 0.22, 5.15, 0.24, STEEL_DARK, 1.00, yaw=-a)

    # Sculpted circular roof collar ring & raised Central Glazed Oculus Skylight Dome (peak y = +9.15 m!)
    earth.frustum(cx, deck_y + 5.85, cz, 5.95, 4.45, 0.92, 12, CONC_ROOF, 1.05, cap_top=True)
    # Glowing oculus clerestory drum & faceted skylight lantern dome
    em_mus.frustum(cx, deck_y + 6.72, cz, 3.65, 3.45, 1.05, 12, OCULUS_DAY, 1.08, cap_top=False)
    em_mus.frustum(cx, deck_y + 7.77, cz, 3.45, 0.25, 1.15, 12, OCULUS_DAY, 1.10, cap_top=True)
    # Crisp dark-steel radial skylight oculus ribs & apex compression ring
    timber.frustum(cx, deck_y + 8.85, cz, 0.55, 0.45, 0.28, 8, STEEL_DARK, 1.04, cap_top=True)
    for i in range(6):
        a = 2.0 * math.pi * i / 6.0
        ca, sa = math.cos(a), math.sin(a)
        timber.beam((cx + ca * 3.62, deck_y + 6.72, cz + sa * 3.62),
                    (cx + ca * 3.50, deck_y + 7.77, cz + sa * 3.50), 0.08, STEEL_DARK, 1.02)
        timber.beam((cx + ca * 3.50, deck_y + 7.77, cz + sa * 3.50),
                    (cx + ca * 0.40, deck_y + 8.95, cz + sa * 0.40), 0.075, STEEL_DARK, 1.04)

    # Entrance Canopy & Glowing Curved Foyer Portal facing West toward the Neolithic Pit-House Village!
    timber.slim_box(cx - 7.8, deck_y + 3.65, cz, 5.2, 0.36, 7.6, STEEL_DARK, 1.04)
    for pz in (-3.2, 3.2):
        timber.slim_box(cx - 10.0, deck_y, cz + pz, 0.34, 3.70, 0.34, STEEL_DARK, 1.02)
    # Subtle warm gallery soffit glow under entrance canopy
    em_mus.slim_box(cx - 8.2, deck_y + 3.52, cz, 3.8, 0.14, 5.8, OCULUS_DAY, 1.04, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    earth     = BucketBuilder("Earth_Stone_Plinth", roughness=0.88, metallic=0.02)
    thatch    = BucketBuilder("Thatch_Straw",       roughness=0.92, metallic=0.00)
    timber    = BucketBuilder("Timber_DarkMetal",   roughness=0.76, metallic=0.14)
    em_hearth = BucketBuilder("Night_Glow_Hearth",  roughness=0.34, metallic=0.02,
                              emissive_rgb=(1.00, 0.56, 0.18), emissive_strength=1.95)
    em_mus    = BucketBuilder("Night_Glow_Museum",  roughness=0.22, metallic=0.08,
                              emissive_rgb=(1.00, 0.84, 0.54), emissive_strength=1.55)

    build_neolithic_village_and_trails(earth, thatch, timber, em_hearth, em_mus)
    build_curved_exhibition_hall(earth, timber, em_mus)

    objs = [b.to_object() for b in (earth, thatch, timber, em_hearth, em_mus)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[amsa-prehistoric] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[amsa-prehistoric] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
