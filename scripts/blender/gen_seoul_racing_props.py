"""
scripts/blender/gen_seoul_racing_props.py — Blender 4.0.2 Headless Seoul Street Racing Circuit Props (Push 13)

Generates 3 sleek, motorsport-grade, single-mesh vertex-colored (COLOR_0) 3D assets
(1:1 meters, Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/race-start-arch.glb       — Seoul Street Circuit Start/Finish Timing Arch (~16.4m span x ~6.85m tall, < 720 tris, < 38 KB)
  2. public/models/race-checkpoint-pylon.glb — Seoul Street Circuit Checkpoint Gate Pylon + Apex Curb (~1.2m x ~4.3m tall, < 420 tris, < 24 KB)
  3. public/models/race-brake-board.glb      — FIA-Style Retro-Reflective Braking-Zone Distance Marker Board (~1.3m x ~2.16m tall, -0.35m skirt, < 260 tris, < 18 KB)

All models:
  - Single merged mesh 'Asset' per GLB for minimal draw calls
  - Local origin (0, 0, 0) at road surface with -0.35m..-0.40m burial skirts (zero floating on slopes)
  - Outward-facing normals verified via bmesh.ops.recalc_face_normals
  - Vertex-color emissive coding compatible with src/racing/index.js shader:
      * Electric cyan LED trim & chevrons: sRGB (0.04, 0.94, 0.99)
      * F1 red countdown light pods:       sRGB (0.98, 0.12, 0.14)
      * Amber beacon accents:              sRGB (0.99, 0.74, 0.08)

Usage:
  /usr/bin/blender --background --python scripts/blender/gen_seoul_racing_props.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def make_pbr_material(name, roughness=0.38, metallic=0.45):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_part(bm, cmap, temp_bm, rgb, smooth=False):
    vmap = {}
    for v in temp_bm.verts:
        nv = bm.verts.new(v.co)
        vmap[v] = nv
        cmap[nv] = rgb
    for f in temp_bm.faces:
        try:
            nf = bm.faces.new([vmap[v] for v in f.verts])
            nf.smooth = smooth
        except ValueError:
            pass
    temp_bm.free()


def make_box(sx, sy, sz, pos, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_cyl(r_bot, r_top, depth, segs, pos, rot=None, cap=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=r_top, depth=depth,
    )
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_strut(p0, p1, radius, segs=4):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_cyl(radius, radius, L, segs, mid, rot=q.to_matrix(), cap=False)


def make_prism_x(x0, x1, profile_yz):
    bm = bmesh.new()
    n = len(profile_yz)
    v0 = [bm.verts.new((x0, y, z)) for (y, z) in profile_yz]
    v1 = [bm.verts.new((x1, y, z)) for (y, z) in profile_yz]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((v0[i], v0[j], v1[j], v1[i]))
    bm.faces.new(list(reversed(v0)))
    bm.faces.new(v1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_prism_y(y0, y1, profile_xz):
    bm = bmesh.new()
    n = len(profile_xz)
    v0 = [bm.verts.new((x, y0, z)) for (x, z) in profile_xz]
    v1 = [bm.verts.new((x, y1, z)) for (x, z) in profile_xz]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((v0[i], v0[j], v1[j], v1[i]))
    bm.faces.new(list(reversed(v0)))
    bm.faces.new(v1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_quad_xz(x0, x1, z0, z1, y, face_s):
    """Single-sided outward quad on constant-Y plane facing +Y (face_s > 0) or -Y (face_s < 0)."""
    bm = bmesh.new()
    v0 = bm.verts.new((x0, y, z0))
    v1 = bm.verts.new((x1, y, z0))
    v2 = bm.verts.new((x1, y, z1))
    v3 = bm.verts.new((x0, y, z1))
    f = bm.faces.new((v0, v3, v2, v1) if face_s > 0 else (v0, v1, v2, v3))
    f.normal_update()
    if f.normal.y * face_s < 0:
        f.normal_flip()
    return bm


def make_quad_yz(y0, y1, z0, z1, x, face_s):
    """Single-sided outward quad on constant-X plane facing +X (face_s > 0) or -X (face_s < 0)."""
    bm = bmesh.new()
    v0 = bm.verts.new((x, y0, z0))
    v1 = bm.verts.new((x, y1, z0))
    v2 = bm.verts.new((x, y1, z1))
    v3 = bm.verts.new((x, y0, z1))
    f = bm.faces.new((v0, v1, v2, v3) if face_s > 0 else (v0, v3, v2, v1))
    f.normal_update()
    if f.normal.x * face_s < 0:
        f.normal_flip()
    return bm


def make_tri_xz(pts_xz, y, face_s):
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z)) for (x, z) in pts_xz]
    f = bm.faces.new(vs if face_s > 0 else list(reversed(vs)))
    f.normal_update()
    if f.normal.y * face_s < 0:
        f.normal_flip()
    return bm


def finalize_and_export(filename, bm, cmap, roughness=0.38, metallic=0.44):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=False,
        export_attributes=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
    )

    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    print(
        f"[gen_seoul_racing_props] {filename:26s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB | "
        f"X:[{min(xs):.2f},{max(xs):.2f}] Y(3js):[{min(zs):.2f},{max(zs):.2f}] Z(3js):[{-max(ys):.2f},{-min(ys):.2f}]"
    )
    return tris, fsize


# ── 1. Seoul Street Circuit Start/Finish Timing Arch ──────────────────────────
# ~16.4m span (twin footings at x=±8.1m outside lanes), ~6.85m tall, -0.40m burial skirt
# Front countdown face is Blender -Y (= Three.js +Z, facing approaching cars on start grid!)
def build_race_start_arch():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CARBON_DK = (0.10, 0.12, 0.15)      # Sleek matte-carbon primary chassis
    CARBON_MD = (0.17, 0.20, 0.24)      # Secondary dark graphite fascia
    STEEL     = (0.68, 0.72, 0.77)      # Brushed structural steel truss
    CONCRETE  = (0.56, 0.57, 0.55)      # Jersey-barrier footing plinth
    CURB_RED  = (0.86, 0.12, 0.15)      # Motorsport red-white curb stripe
    WHITE     = (0.93, 0.95, 0.96)      # Crisp checkered / trim white
    CHECK_BLK = (0.06, 0.07, 0.09)      # Deep checkered black
    CYAN_LED  = (0.04, 0.94, 0.99)      # Electric cyan emissive LED accent
    POD_RED   = (0.98, 0.12, 0.14)      # 5 F1 red countdown light pods

    SPAN_H = 8.10
    CLEAR_Z = 5.55
    TOP_Z = 6.82
    TRUSS_HY = 0.44

    # Twin Jersey-barrier concrete footing plinths + cantilevered steel/carbon portal towers
    for sx in (-1.0, 1.0):
        lx = sx * SPAN_H
        # Tapered Jersey-barrier concrete footing (-0.40m .. +0.92m, length 2.1m along Y)
        j_prof = [
            (-0.56, -0.40),
            (0.56, -0.40),
            (0.56, 0.18),
            (0.36, 0.44),
            (0.28, 0.92),
            (-0.28, 0.92),
            (-0.36, 0.44),
            (-0.56, 0.18),
        ]
        # Build barrier aligned along Y (extrude along Y with cross-section in X-Z)
        b_prof = [(lx + x, z) for (x, z) in j_prof]
        add_part(bm, cmap, make_prism_y(-1.02, 1.02, b_prof), CONCRETE)

        # Red-white motorsport curb stripe plates along inner road-facing side of Jersey footing (3 crisp blocks)
        inner_x = lx - sx * 0.575
        for si in range(3):
            y0 = -0.96 + si * 0.64
            y1 = y0 + 0.62
            col = CURB_RED if (si % 2 == 0) else WHITE
            add_part(bm, cmap, make_quad_yz(y0, y1, 0.02, 0.30, inner_x, -sx), col)
        # Front/rear warning stripe on Jersey plinth
        for fy in (-1.035, 1.035):
            fs = 1.0 if fy > 0 else -1.0
            add_part(bm, cmap, make_quad_xz(lx - 0.34, lx + 0.34, 0.14, 0.38, fy, fs), CURB_RED)

        # Brushed steel base flange on plinth
        add_part(bm, cmap, make_box(0.54, 1.24, 0.08, (lx, 0.0, 0.96)), STEEL)

        # Twin brushed-steel vertical portal columns (front & rear)
        col_h = TOP_Z - 1.00
        for sy in (-TRUSS_HY, TRUSS_HY):
            add_part(bm, cmap, make_box(0.22, 0.22, col_h, (lx, sy, 1.00 + col_h * 0.5)), STEEL)

        # Sleek angled matte-carbon outer aero shroud hugging outside of tower
        shroud_prof = [
            (lx + sx * 0.14, 1.00),
            (lx + sx * 0.52, 1.00),
            (lx + sx * 0.42, CLEAR_Z + 0.30),
            (lx + sx * 0.72, TOP_Z + 0.04),
            (lx + sx * 0.12, TOP_Z + 0.04),
        ]
        add_part(bm, cmap, make_prism_y(-0.56, 0.56, shroud_prof), CARBON_DK)

        # Tower diagonal steel bracing between front/rear columns (2 crisp X-bays)
        z_nodes = [1.20, 3.35, CLEAR_Z]
        for k in range(len(z_nodes) - 1):
            y0 = -TRUSS_HY if (k % 2 == 0) else TRUSS_HY
            add_part(bm, cmap, make_strut((lx, y0, z_nodes[k]), (lx, -y0, z_nodes[k + 1]), 0.048, 4), STEEL)

        # Inner tower electric-cyan vertical LED strip
        add_part(bm, cmap, make_quad_yz(-0.34, 0.34, 1.25, CLEAR_Z - 0.15, lx - sx * 0.13, -sx), CYAN_LED)
        for fy in (-0.575, 0.575):
            fs = 1.0 if fy > 0 else -1.0
            add_part(bm, cmap, make_quad_xz(lx + sx * 0.18, lx + sx * 0.30, 1.25, CLEAR_Z + 0.10, fy, fs), CYAN_LED)

        # Cantilevered knee-brace diagonal strut from tower inner column up to main overhead beam
        add_part(bm, cmap, make_strut((lx - sx * 0.08, 0.0, CLEAR_Z - 1.35), (lx - sx * 1.45, 0.0, CLEAR_Z + 0.05), 0.085, 4), STEEL)

    # Overhead cantilevered structural truss chords (full span including outer aero eaves)
    beam_span = SPAN_H * 2.0 + 1.50
    for sy in (-TRUSS_HY, TRUSS_HY):
        add_part(bm, cmap, make_box(beam_span, 0.13, 0.13, (0.0, sy, CLEAR_Z)), STEEL)
        add_part(bm, cmap, make_box(beam_span, 0.13, 0.13, (0.0, sy, TOP_Z)), STEEL)

    # Open diagonal Warren bracing at left/right outer bays (visible beside central timing fascia!)
    for sx in (-1.0, 1.0):
        x_in = sx * 5.65
        x_out = sx * SPAN_H
        x_mid = (x_in + x_out) * 0.5
        for sy in (-TRUSS_HY, TRUSS_HY):
            add_part(bm, cmap, make_strut((x_in, sy, CLEAR_Z), (x_mid, sy, TOP_Z), 0.045, 4), STEEL)
            add_part(bm, cmap, make_strut((x_mid, sy, TOP_Z), (x_out, sy, CLEAR_Z), 0.045, 4), STEEL)

    # Sleek matte-carbon central overhead timing fascia cabinet (11.8m wide x 1.24m tall)
    fas_w = 11.80
    fas_zc = (CLEAR_Z + TOP_Z) * 0.5 + 0.02
    fas_h = (TOP_Z - CLEAR_Z) + 0.08
    add_part(bm, cmap, make_box(fas_w, 1.04, fas_h, (0.0, 0.0, fas_zc)), CARBON_DK)

    # Double-sided timing fascia graphics (front = -Y facing approaching car, rear = +Y facing finish)
    for face_s in (-1.0, 1.0):
        y1 = face_s * 0.535
        y2 = face_s * 0.550
        y3 = face_s * 0.565

        # Inner dark graphite display field
        add_part(bm, cmap, make_quad_xz(-5.75, 5.75, fas_zc - 0.56, fas_zc + 0.56, y1, face_s), CARBON_MD)

        # Top & bottom electric-cyan neon graphic trim bars
        add_part(bm, cmap, make_quad_xz(-5.72, 5.72, fas_zc + 0.44, fas_zc + 0.54, y2, face_s), CYAN_LED)
        add_part(bm, cmap, make_quad_xz(-5.72, 5.72, fas_zc - 0.54, fas_zc - 0.44, y2, face_s), CYAN_LED)

        # Crisp white racing graphic center band / stylized SEOUL GP banner bars
        add_part(bm, cmap, make_quad_xz(-3.35, 3.35, fas_zc + 0.14, fas_zc + 0.30, y2, face_s), WHITE)
        add_part(bm, cmap, make_quad_xz(-2.45, 2.45, fas_zc - 0.12, fas_zc + 0.02, y2, face_s), WHITE)
        add_part(bm, cmap, make_quad_xz(-3.55, -3.42, fas_zc - 0.24, fas_zc + 0.34, y2, face_s), CURB_RED)
        add_part(bm, cmap, make_quad_xz(3.42, 3.55, fas_zc - 0.24, fas_zc + 0.34, y2, face_s), CURB_RED)

        # Checkered black/white corner wing plates (dark base + 3 white checkerboard squares per wing!)
        for sx in (-1.0, 1.0):
            wx0 = 3.90 if sx > 0 else -5.64
            cw = 0.58
            ch = 0.40
            add_part(bm, cmap, make_quad_xz(wx0, wx0 + cw * 3.0, fas_zc - 0.40, fas_zc + 0.40, y2, face_s), CHECK_BLK)
            for ci in range(3):
                for ri in range(2):
                    if (ci + ri) % 2 == 0:
                        qx0 = wx0 + ci * cw
                        qz0 = fas_zc - 0.40 + ri * ch
                        add_part(bm, cmap, make_quad_xz(qx0, qx0 + cw, qz0, qz0 + ch, y3, face_s), WHITE)

    # 5 F1 / Motorsport Red Countdown Light Pods suspended cleanly under the center beam!
    pod_z = CLEAR_Z - 0.30
    add_part(bm, cmap, make_box(5.90, 0.42, 0.14, (0.0, -0.26, CLEAR_Z - 0.06)), CARBON_DK)
    for pi in range(5):
        px = (pi - 2) * 1.18
        add_part(bm, cmap, make_box(0.70, 0.38, 0.46, (px, -0.35, pod_z)), CARBON_DK)
        add_part(bm, cmap, make_quad_xz(px - 0.27, px + 0.27, pod_z - 0.16, pod_z + 0.16, -0.545, -1.0), POD_RED)

    return finalize_and_export("race-start-arch.glb", bm, cmap, roughness=0.36, metallic=0.48)


# ── 2. Seoul Street Circuit Checkpoint Gate Pylon + Apex Curb ─────────────────
# ~1.20m wide x ~4.30m tall, -0.35m burial skirt; placed as L/R pairs straddling road!
# Front approach face is Blender -Y (= Three.js +Z, facing approaching car!)
def build_race_checkpoint_pylon():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CARBON_DK  = (0.10, 0.12, 0.16)     # Matte-carbon vertical wing totem
    TITANIUM   = (0.70, 0.74, 0.79)     # Brushed titanium spine & frame
    CURB_RED   = (0.88, 0.12, 0.15)     # Motorsport beveled red curb block
    WHITE      = (0.94, 0.95, 0.97)     # Crisp motorsport curb white
    CYAN_LED   = (0.04, 0.94, 0.99)     # High-vis electric cyan chevron strip
    AMBER_LED  = (0.99, 0.74, 0.08)     # Top motorsport amber warning collar

    # Beveled motorsport apex curb base (-0.35m .. +0.34m, width 1.16m, depth 1.32m)
    # 3 alternating red-white-red beveled curb modules along Y (road axis)
    curb_prof_xz = [
        (-0.58, -0.35),
        (0.58, -0.35),
        (0.58, 0.16),
        (0.42, 0.34),
        (-0.42, 0.34),
        (-0.58, 0.16),
    ]
    seg_ys = [(-0.66, -0.22, CURB_RED), (-0.22, 0.22, WHITE), (0.22, 0.66, CURB_RED)]
    for y0, y1, col in seg_ys:
        add_part(bm, cmap, make_prism_y(y0, y1, curb_prof_xz), col)

    # Titanium mounting pedestal collar on top of apex curb
    add_part(bm, cmap, make_box(0.68, 0.76, 0.10, (0.0, 0.0, 0.39)), TITANIUM)

    # Swept angled matte-carbon vertical wing totem (z = 0.44m .. 3.92m)
    # Tapered sleek racing pylon silhouette in X-Z (wider at base, aerodynamic taper toward top)
    wing_prof_xz = [
        (-0.32, 0.44),
        (0.32, 0.44),
        (0.24, 3.92),
        (-0.24, 3.92),
    ]
    add_part(bm, cmap, make_prism_y(-0.18, 0.18, wing_prof_xz), CARBON_DK)

    # Brushed titanium outer aero edge rails flanking the carbon wing
    for sx in (-1.0, 1.0):
        rail_prof = [
            (sx * 0.32, 0.44),
            (sx * 0.40, 0.44),
            (sx * 0.30, 3.92),
            (sx * 0.24, 3.92),
        ]
        if sx < 0:
            rail_prof = list(reversed(rail_prof))
        add_part(bm, cmap, make_prism_y(-0.14, 0.14, rail_prof), TITANIUM)

    # Glowing electric-cyan side edge LED piping (visible even obliquely from side!)
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.04, 0.08, 3.20, (sx * 0.33, 0.0, 2.18)), CYAN_LED)

    # Double-sided front (-Y) and rear (+Y) electric-cyan chevron guide strips & crisp white base accent
    for face_s in (-1.0, 1.0):
        y1 = face_s * 0.194
        y2 = face_s * 0.204
        # Crisp white racing badge bar near base
        add_part(bm, cmap, make_quad_xz(-0.22, 0.22, 0.62, 0.86, y1, face_s), WHITE)
        add_part(bm, cmap, make_quad_xz(-0.22, 0.22, 0.94, 1.06, y1, face_s), CURB_RED)

        # 4 stacked bold electric-cyan upward chevron arrows (unmistakably readable at 180 km/h!)
        for k in range(4):
            cz = 1.48 + k * 0.56
            # Left arm & right arm of upward '^' chevron using clean rotated boxes/triangles
            add_part(bm, cmap, make_tri_xz([
                (-0.20, cz - 0.16),
                (0.0, cz + 0.18),
                (-0.20, cz + 0.02),
            ], y2, face_s), CYAN_LED)
            add_part(bm, cmap, make_tri_xz([
                (0.0, cz + 0.18),
                (0.20, cz - 0.16),
                (0.20, cz + 0.02),
            ], y2, face_s), CYAN_LED)
            add_part(bm, cmap, make_tri_xz([
                (-0.20, cz - 0.16),
                (0.0, cz + 0.02),
                (0.0, cz + 0.18),
            ], y2, face_s), CYAN_LED)
            add_part(bm, cmap, make_tri_xz([
                (0.20, cz - 0.16),
                (0.0, cz + 0.18),
                (0.0, cz + 0.02),
            ], y2, face_s), CYAN_LED)

    # Top motorsport beacon cap assembly (z = 3.92m .. 4.30m)
    # Matte-carbon flared cap shroud
    add_part(bm, cmap, make_box(0.58, 0.44, 0.10, (0.0, 0.0, 3.97)), CARBON_DK)
    # Bright amber warning collar ring
    add_part(bm, cmap, make_cyl(0.18, 0.16, 0.12, 8, (0.0, 0.0, 4.08)), AMBER_LED)
    # Glowing electric-cyan omnidirectional beacon crown on top
    add_part(bm, cmap, make_cyl(0.14, 0.11, 0.15, 8, (0.0, 0.0, 4.21)), CYAN_LED)

    return finalize_and_export("race-checkpoint-pylon.glb", bm, cmap, roughness=0.35, metallic=0.45)


# ── 3. FIA-Style Retro-Reflective Braking-Zone Marker Board ──────────────────
# ~1.30m wide x ~2.16m tall, -0.35m concrete ballast skirt; outer-shoulder sharp-turn warning!
# Front striped face is Blender -Y (= Three.js +Z, facing approaching racer!)
def build_race_brake_board():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CARBON_DK = (0.09, 0.11, 0.14)      # Matte dark-steel housing & bezel
    STEEL     = (0.68, 0.72, 0.77)      # Brushed galvanized twin mounting legs
    CONCRETE  = (0.54, 0.56, 0.54)      # Buried concrete ballast footing (-0.35m skirt)
    WHITE     = (0.95, 0.96, 0.98)      # High-contrast retro-reflective white face
    STRIPE_BK = (0.05, 0.06, 0.08)      # Deep FIA distance stripe black
    AMBER_LED = (0.99, 0.74, 0.08)      # Glowing retro-reflective amber night strip
    ALERT_RED = (0.98, 0.12, 0.14)      # Crisp motorsport brake-zone crimson accent

    # Buried concrete ballast plinth (-0.35m .. +0.14m) so board never floats on Bukak/Namsan slopes
    plinth_prof = [
        (-0.62, -0.35),
        (0.62, -0.35),
        (0.62, 0.06),
        (0.54, 0.14),
        (-0.54, 0.14),
        (-0.62, 0.06),
    ]
    add_part(bm, cmap, make_prism_y(-0.18, 0.18, plinth_prof), CONCRETE)

    # Twin galvanized steel mounting legs + rear diagonal bracing struts
    for sx in (-1.0, 1.0):
        px = sx * 0.44
        add_part(bm, cmap, make_box(0.075, 0.075, 1.92, (px, 0.04, 1.08)), STEEL)
        add_part(bm, cmap, make_strut((px, 0.08, 1.56), (px, 0.34, 0.08), 0.028, 4), STEEL)
        add_part(bm, cmap, make_box(0.14, 0.16, 0.06, (px, 0.34, 0.04)), CONCRETE)

    # Main beveled board frame cabinet (1.30m wide x 1.24m tall, z = 0.76m .. 2.00m)
    add_part(bm, cmap, make_box(1.30, 0.09, 1.24, (0.0, -0.02, 1.38)), CARBON_DK)

    # Front approach face (-Y = Three.js +Z): crisp FIA white field + 3 diagonal black/amber stripes
    y1, y2, y3 = -0.072, -0.080, -0.088
    # White high-contrast reflective main plate (z = 0.96 .. 1.80)
    add_part(bm, cmap, make_quad_xz(-0.60, 0.60, 0.96, 1.80, y1, -1.0), WHITE)

    # Top glowing retro-reflective amber header strip (lights up vividly at night!)
    add_part(bm, cmap, make_quad_xz(-0.60, 0.60, 1.83, 1.96, y2, -1.0), AMBER_LED)
    # Bottom brake-alert crimson & amber hazard apron (z = 0.80 .. 0.93)
    add_part(bm, cmap, make_quad_xz(-0.60, -0.22, 0.80, 0.93, y2, -1.0), AMBER_LED)
    add_part(bm, cmap, make_quad_xz(-0.20, 0.20, 0.80, 0.93, y2, -1.0), ALERT_RED)
    add_part(bm, cmap, make_quad_xz(0.22, 0.60, 0.80, 0.93, y2, -1.0), AMBER_LED)

    # 3 bold FIA diagonal braking distance stripes (/// pattern, high contrast black + amber edge)
    for k in range(3):
        x0 = -0.46 + k * 0.33
        pts = [(x0, 1.00), (x0 + 0.16, 1.00), (x0 + 0.32, 1.76), (x0 + 0.16, 1.76)]
        # Split each parallelogram cleanly into 2 outward-facing triangles
        add_part(bm, cmap, make_tri_xz([pts[0], pts[1], pts[2]], y2, -1.0), STRIPE_BK)
        add_part(bm, cmap, make_tri_xz([pts[0], pts[2], pts[3]], y2, -1.0), STRIPE_BK)
        # Thin glowing amber reflector edge ribbon along each stripe's leading edge
        apts = [(x0 + 0.16, 1.00), (x0 + 0.21, 1.00), (x0 + 0.37, 1.76), (x0 + 0.32, 1.76)]
        add_part(bm, cmap, make_tri_xz([apts[0], apts[1], apts[2]], y3, -1.0), AMBER_LED)
        add_part(bm, cmap, make_tri_xz([apts[0], apts[2], apts[3]], y3, -1.0), AMBER_LED)

    # Rear warning face (+Y): subtle dark graphite + amber reflector bar so back looks clean
    add_part(bm, cmap, make_quad_xz(-0.56, 0.56, 1.83, 1.95, 0.032, 1.0), AMBER_LED)
    add_part(bm, cmap, make_quad_xz(-0.56, 0.56, 0.82, 0.92, 0.032, 1.0), WHITE)

    # Top twin retro-reflective amber corner marker beacons (z = 2.00 .. 2.15m)
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.18, 0.11, 0.14, (sx * 0.46, -0.02, 2.07)), AMBER_LED)

    return finalize_and_export("race-brake-board.glb", bm, cmap, roughness=0.32, metallic=0.35)


def main():
    build_race_start_arch()
    build_race_checkpoint_pylon()
    build_race_brake_board()


if __name__ == "__main__":
    main()

