"""
scripts/blender/gen_a58_sarang_church.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A58 Seocho-gu Banpo-daero 121 Sarang Church Seocho Sanctuary (서초 사랑의교회)
(37.491043, 127.007551, ry = +0.379 rad, demY = 32.37 m, h = 75.0 m)
Directly closes the SV-SEOCHO street view check where 8 pre-2013 low-rise footprints
(c_5_16 #9..#15 & #262) occupied the 2013 Sarang Church site (OSM way/614152891, 75 m / 14F).
Zero-JS GLB Hero Asset (`public/models/heroes/sarang-church.glb`, +0 B JS), paired with
`farShapes["sarang-church"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within the Banpo-daero x Seocho-daero block parcel between road #59 west,
road #62 Banpo-daero east, and road #57 Seocho-daero north; preserving all roads, subway exits,
south block #16..#22, Hyundai ESA 2nd #25, and Dongil Highvill #23 100% untouched):
  - Deep -4.00 m dark granite foundation skirt absorbing the 30.3..34.0 m site grade seamlessly.
  - Sunken civic granite atrium plaza & stepped amphitheater facing Banpo-daero (+X) with a
    monumental cantilevered silver-steel & glass entry canopy uniting both mission centers.
  - North Mission Center (48.5 m) & South Mission Center (75.0 m): signature sweeping organic
    curved twin glass & white-steel sail towers with sloping parabolic crowns, continuous curved
    horizontal white aluminum louvers, faceted blue-silver curtainwall glass, elevated central
    glass skybridge, and warm illuminated glazed atrium + radiant night sanctuary cross!

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. White_Steel_Louvers_Sail (roughness 0.42, metallic 0.25, non-emissive)
  2. Blue_Silver_Curtainwall  (roughness 0.12, metallic 0.72, non-emissive)
  3. Dark_Granite_Plaza_Skirt (roughness 0.80, metallic 0.04, non-emissive)
  4. Silver_Structural_Steel  (roughness 0.32, metallic 0.78, non-emissive)
  5. Warm_Atrium_Glow         (roughness 0.22, metallic 0.06, warm golden atrium & window night glow)
  6. Night_Cross_Crown_Glow   (roughness 0.18, metallic 0.08, radiant sanctuary cross & crown night glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a58_sarang_church.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "sarang-church.glb")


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


WHITE_SAIL      = 0xf1f3f6
WHITE_LOUVER    = 0xe4e8ee
WHITE_PARAPET   = 0xffffff

GLASS_BLUE      = 0x2e4e6e
GLASS_SILVER    = 0x45698a
GLASS_DEEP      = 0x1e354d

GRANITE_SKIRT   = 0x303338
GRANITE_STEP    = 0x52565d
GRANITE_PLAZA   = 0x8d9096

STEEL_SILVER    = 0x9aa4b2
STEEL_MID       = 0x626c7a

DAY_GLOW_GLASS  = 0x354d63
DAY_CROSS_WHITE = 0xe8edf2

SKIRT_Y = -4.00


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False, yaw=0.0):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        cs, sn = math.cos(yaw), math.sin(yaw)

        def rot(dx, dz):
            return (cx + dx * cs + dz * sn, cz - dx * sn + dz * cs)

        p00 = rot(-hx, -hz); p10 = rot(hx, -hz); p11 = rot(hx, hz); p01 = rot(-hx, hz)
        b00 = self._v((p00[0], y0, p00[1]), r0); b10 = self._v((p10[0], y0, p10[1]), r0)
        b11 = self._v((p11[0], y0, p11[1]), r0); b01 = self._v((p01[0], y0, p01[1]), r0)
        t00 = self._v((p00[0], y1, p00[1]), r1); t10 = self._v((p10[0], y1, p10[1]), r1)
        t11 = self._v((p11[0], y1, p11[1]), r1); t01 = self._v((p01[0], y1, p01[1]), r1)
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

    def loft_rings(self, rings_xyz, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        """Loft a sequence of closed rings (each ring = list of (x, y, z) of same length N).
        Automatically ensures outward-facing normals (CCW in Blender XY when viewed from +Z)."""
        if len(rings_xyz) < 2:
            return
        n = len(rings_xyz[0])
        # Check winding on first ring
        r_chk = rings_xyz[0]
        area2 = sum(r_chk[i][0] * r_chk[(i + 1) % n][2] - r_chk[(i + 1) % n][0] * r_chk[i][2] for i in range(n))
        flip = area2 > 0
        v_rings = []
        nr = len(rings_xyz)
        for ri, ring in enumerate(rings_xyz):
            t = ri / max(1, nr - 1)
            c = hex_rgb(hex_c, shade * (0.93 + 0.11 * t))
            rgba = (c[0], c[1], c[2], 1.0)
            pts = list(reversed(ring)) if flip else ring
            v_rings.append([self._v(pt, rgba) for pt in pts])
        for ri in range(nr - 1):
            a, b = v_rings[ri], v_rings[ri + 1]
            for i in range(n):
                j = (i + 1) % n
                try:
                    self.bm.faces.new((a[i], a[j], b[j], b[i])).smooth = smooth
                except ValueError:
                    pass
        if cap_top:
            try:
                self.bm.faces.new(v_rings[-1]).smooth = False
            except ValueError:
                pass
        if cap_bot:
            try:
                self.bm.faces.new(list(reversed(v_rings[0]))).smooth = False
            except ValueError:
                pass

    def poly_prism(self, pts_xz, y0, h, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        r0 = [(x, y0, z) for (x, z) in pts_xz]
        r1 = [(x, y0 + h, z) for (x, z) in pts_xz]
        self.loft_rings([r0, r1], hex_c, shade, cap_top=cap_top, cap_bot=cap_bot)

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


def organic_sail_ring(cx, cz, rx, rz, y_base, slope_x, slope_z, twist, n_seg=18, pinch=0.0):
    """Organic Sarang Church lens/teardrop curved ring in (x, y, z)."""
    ring = []
    for i in range(n_seg):
        a = 2.0 * math.pi * i / n_seg
        ca, sa = math.cos(a), math.sin(a)
        # Subtle organic almond/sail shaping (pinch widens Banpo-daero +X curve & streamlines ends)
        ex = rx * ca * (1.0 + pinch * sa)
        ez = rz * sa * (1.0 + 0.08 * ca)
        # Slight organic twist with height
        ct, st = math.cos(twist), math.sin(twist)
        lx = cx + ex * ct - ez * st
        lz = cz + ex * st + ez * ct
        ly = y_base + slope_x * ca + slope_z * sa
        ring.append((lx, ly, lz))
    return ring


def build_sail_tower(white, glass, steel, glow, cross_glow, cx, cz, rx, rz, y0, h_max, slope_x, slope_z, n_louvers, is_south=False):
    """Build one sweeping curved organic glass & white-steel Sarang Church sail tower."""
    n_seg = 14
    glass_rings = []
    n_v = 5
    for vi in range(n_v):
        t = vi / (n_v - 1)
        s = 0.96 + 0.06 * math.sin(t * math.pi) - 0.08 * (t ** 1.8)
        yb = y0 + t * h_max
        sx_t = slope_x * (t ** 1.35)
        sz_t = slope_z * (t ** 1.35)
        tw = (0.06 if is_south else -0.05) * math.sin(t * math.pi)
        glass_rings.append(organic_sail_ring(cx, cz, rx * s, rz * s, yb, sx_t, sz_t, tw, n_seg=n_seg, pinch=0.06))
    glass.loft_rings(glass_rings, GLASS_BLUE if is_south else GLASS_SILVER, 1.02, cap_top=True, cap_bot=False)

    for li in range(n_louvers):
        t = (li + 0.5) / n_louvers
        if t > 0.94:
            continue
        s = 0.96 + 0.06 * math.sin(t * math.pi) - 0.08 * (t ** 1.8)
        yb = y0 + t * h_max
        sx_t = slope_x * (t ** 1.35)
        sz_t = slope_z * (t ** 1.35)
        tw = (0.06 if is_south else -0.05) * math.sin(t * math.pi)
        r_bot = organic_sail_ring(cx, cz, rx * s + 0.65, rz * s + 0.65, yb - 0.55, sx_t, sz_t, tw, n_seg=n_seg, pinch=0.06)
        r_top = organic_sail_ring(cx, cz, rx * s + 0.72, rz * s + 0.72, yb + 0.55, sx_t, sz_t, tw, n_seg=n_seg, pinch=0.06)
        white.loft_rings([r_bot, r_top], WHITE_LOUVER if li % 2 == 0 else WHITE_SAIL, 1.02, cap_top=False, cap_bot=False)
        if li % 2 == 0 or (is_south and li in (1, 5, 9)):
            g_bot = organic_sail_ring(cx, cz, rx * s + 0.18, rz * s + 0.18, yb + 0.75, sx_t, sz_t, tw, n_seg=n_seg, pinch=0.06)
            g_top = organic_sail_ring(cx, cz, rx * s + 0.18, rz * s + 0.18, yb + 2.55, sx_t, sz_t, tw, n_seg=n_seg, pinch=0.06)
            glow.loft_rings([g_bot, g_top], DAY_GLOW_GLASS, 0.98 + 0.05 * (li % 2), cap_top=False, cap_bot=False)

    c_bot = organic_sail_ring(cx, cz, rx * 0.90 + 0.85, rz * 0.90 + 0.85, y0 + h_max - 2.6, slope_x, slope_z, 0.0, n_seg=n_seg, pinch=0.06)
    c_top = organic_sail_ring(cx, cz, rx * 0.88 + 0.95, rz * 0.88 + 0.95, y0 + h_max + 1.4, slope_x * 1.06, slope_z * 1.06, 0.0, n_seg=n_seg, pinch=0.06)
    white.loft_rings([c_bot, c_top], WHITE_PARAPET, 1.06, cap_top=True, cap_bot=False)
    cg_bot = organic_sail_ring(cx, cz, rx * 0.90 + 1.02, rz * 0.90 + 1.02, y0 + h_max - 1.2, slope_x, slope_z, 0.0, n_seg=n_seg, pinch=0.06)
    cg_top = organic_sail_ring(cx, cz, rx * 0.90 + 1.02, rz * 0.90 + 1.02, y0 + h_max - 0.35, slope_x, slope_z, 0.0, n_seg=n_seg, pinch=0.06)
    cross_glow.loft_rings([cg_bot, cg_top], DAY_CROSS_WHITE, 1.02, cap_top=False, cap_bot=False)

    for rib_i in range(0, n_seg, 3):
        pts_bot = glass_rings[0][rib_i]
        pts_top = glass_rings[-1][rib_i]
        mx = (pts_bot[0] + pts_top[0]) * 0.5
        mz = (pts_bot[2] + pts_top[2]) * 0.5
        dx, dz = mx - cx, mz - cz
        dl = math.hypot(dx, dz) or 1.0
        ox, oz = dx / dl * 0.55, dz / dl * 0.55
        steel.box(mx + ox, y0, mz + oz, 0.85, pts_top[1] - y0, 0.85, STEEL_SILVER, 1.04, cap_top=False)


def build_sarang_church(white, glass, granite, steel, glow, cross_glow):
    site_poly = [
        (-21.6, -44.5),
        (8.0, -44.5),
        (21.6, -34.0),
        (21.6, 46.0),
        (-21.6, 46.0),
    ]
    granite.poly_prism(site_poly, SKIRT_Y, 0.8 - SKIRT_Y, GRANITE_SKIRT, 0.98)

    granite.box(0.0, 0.8, 0.0, 42.4, 0.35, 24.0, GRANITE_PLAZA, 1.02, cap_top=True)
    for si in range(4):
        step_x = 12.2 + si * 2.2
        step_y = 0.85 + (3 - si) * 0.38
        granite.box(step_x, step_y, -1.5, 2.3, 0.40, 21.0 - si * 1.4, GRANITE_STEP if si % 2 == 0 else GRANITE_PLAZA, 1.02)

    glass.box(-4.0, 1.1, -1.5, 28.0, 17.5, 24.0, GLASS_DEEP, 1.04, cap_top=True)
    glow.box(-3.6, 2.0, -1.5, 28.4, 15.2, 21.6, DAY_GLOW_GLASS, 1.08, cap_top=False)
    white.box(7.0, 15.6, -1.5, 25.0, 1.35, 20.5, WHITE_PARAPET, 1.06, cap_top=True, cap_bot=True)
    steel.box(7.5, 14.8, -1.5, 24.2, 0.85, 19.6, STEEL_SILVER, 1.04, cap_top=False, cap_bot=True)
    glow.box(8.5, 14.55, -1.5, 20.5, 0.25, 16.5, DAY_CROSS_WHITE, 1.04, cap_top=False)
    for cz_col in (-9.5, -1.5, 6.5):
        steel.box(17.6, 1.1, cz_col, 1.25, 14.2, 1.25, STEEL_SILVER, 1.05, cap_top=False)

    steel.box(-5.5, 24.2, -1.5, 16.0, 0.95, 20.0, STEEL_MID, 1.04, cap_top=True, cap_bot=True)
    steel.box(-5.5, 32.6, -1.5, 16.4, 0.95, 20.4, STEEL_MID, 1.05, cap_top=True, cap_bot=True)
    glass.box(-5.5, 25.1, -1.5, 14.8, 7.5, 19.6, GLASS_SILVER, 1.08, cap_top=False)
    glow.box(-5.5, 25.8, -1.5, 15.2, 6.0, 18.8, DAY_GLOW_GLASS, 1.06, cap_top=False)
    white.box(2.0, 24.5, -1.5, 0.8, 8.8, 20.6, WHITE_LOUVER, 1.04, cap_top=False)

    build_sail_tower(
        white, glass, steel, glow, cross_glow,
        cx=-2.2, cz=-26.5, rx=17.4, rz=15.0,
        y0=1.0, h_max=44.0, slope_x=-2.4, slope_z=2.8,
        n_louvers=8, is_south=False,
    )

    build_sail_tower(
        white, glass, steel, glow, cross_glow,
        cx=-1.2, cz=26.5, rx=19.2, rz=17.6,
        y0=1.0, h_max=68.5, slope_x=3.8, slope_z=-2.2,
        n_louvers=11, is_south=True,
    )

    cross_x = 17.6
    cross_z = 26.5
    steel.box(cross_x - 0.5, 53.5, cross_z, 0.8, 21.0, 1.6, STEEL_SILVER, 1.04, cap_top=True)
    steel.box(cross_x - 0.5, 66.2, cross_z, 0.8, 1.6, 10.6, STEEL_SILVER, 1.04, cap_top=True)
    cross_glow.box(cross_x + 0.1, 54.0, cross_z, 0.65, 20.5, 1.25, DAY_CROSS_WHITE, 1.12, cap_top=True)
    cross_glow.box(cross_x + 0.1, 66.4, cross_z, 0.65, 1.25, 10.2, DAY_CROSS_WHITE, 1.12, cap_top=True)

    nc_x, nc_z = 7.5, -39.2
    steel.box(nc_x, 31.5, nc_z + 0.4, 1.2, 11.2, 0.6, STEEL_SILVER, 1.04, cap_top=True)
    cross_glow.box(nc_x, 32.0, nc_z - 0.1, 0.95, 10.6, 0.55, DAY_CROSS_WHITE, 1.10, cap_top=True)
    cross_glow.box(nc_x, 38.6, nc_z - 0.1, 5.8, 0.95, 0.55, DAY_CROSS_WHITE, 1.10, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    white      = BucketBuilder("White_Steel_Louvers_Sail", roughness=0.42, metallic=0.25)
    glass      = BucketBuilder("Blue_Silver_Curtainwall",  roughness=0.12, metallic=0.72)
    granite    = BucketBuilder("Dark_Granite_Plaza_Skirt", roughness=0.80, metallic=0.04)
    steel      = BucketBuilder("Silver_Structural_Steel",  roughness=0.32, metallic=0.78)
    glow       = BucketBuilder("Warm_Atrium_Glow",         roughness=0.22, metallic=0.06,
                               emissive_rgb=(1.00, 0.84, 0.54), emissive_strength=2.20)
    cross_glow = BucketBuilder("Night_Cross_Crown_Glow",   roughness=0.18, metallic=0.08,
                               emissive_rgb=(1.00, 0.96, 0.86), emissive_strength=3.00)

    build_sarang_church(white, glass, granite, steel, glow, cross_glow)

    objs = [b.to_object() for b in (white, glass, granite, steel, glow, cross_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[sarang-church] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[sarang-church] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
