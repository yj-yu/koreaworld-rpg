"""
scripts/blender/gen_seoul_road_racing.py, Blender 4.0.2 Headless Seoul Road-Racing Infrastructure Pack (Push 10)

Generates 3 compact, authentic Korean highway & street-racing 3D assets (1:1 meters,
Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/highway-gantry.glb, Seoul expressway overhead green direction portal gantry (21m span, 6.25m clearance)
  2. public/models/curve-chevron.glb, Korean amber-yellow & matte-black curve-warning chevron sign (갈매기 표지판)
  3. public/models/road-delineator.glb, 6m modular galvanized W-beam guardrail + Korean orange reflector delineators (가드레일 & 시선유도봉)

All 3 models:
  - Single merged mesh 'Asset' per GLB (< 750 tris, < 40 KB each) for 1 InstancedMesh Draw Call per type
  - Local origin (0, 0, 0) at ground/road level with -0.30m..-0.50m burial skirts (zero floating on slopes)
  - Emissive vertex-color tags compatible with rooftop-props.js shader:
      * Warm floodlights / retro-reflective strips: sRGB (0.99, 0.98, 0.72) -> wMask (night glow)

Usage:
  blender --background --python scripts/blender/gen_seoul_road_racing.py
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


def make_pbr_material(name, roughness=0.45, metallic=0.35):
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


def make_box(sx, sy, sz, pos, rot=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if bevel > 0.0:
        bmesh.ops.bevel(
            bm, geom=list(bm.edges), offset=bevel, segments=1,
            affect='EDGES', clamp_overlap=True,
        )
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
    """Extrude a closed 2D (y, z) cross-section along X from x0 to x1."""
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


def make_tri_xz(pts_xz, y, face_s):
    """Single-sided outward triangle on constant-Y plane."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z)) for (x, z) in pts_xz]
    f = bm.faces.new(vs if face_s > 0 else list(reversed(vs)))
    f.normal_update()
    if f.normal.y * face_s < 0:
        f.normal_flip()
    return bm


def make_seg_xz(x0, z0, x1, z1, thick, y, face_s):
    """Single-sided outward quad stroke from (x0,z0) to (x1,z1) on constant-Y plane."""
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    if L < 1e-6:
        return bmesh.new()
    nx, nz = (-dz / L) * (thick * 0.5), (dx / L) * (thick * 0.5)
    bm = bmesh.new()
    v0 = bm.verts.new((x0 + nx, y, z0 + nz))
    v1 = bm.verts.new((x1 + nx, y, z1 + nz))
    v2 = bm.verts.new((x1 - nx, y, z1 - nz))
    v3 = bm.verts.new((x0 - nx, y, z0 - nz))
    f = bm.faces.new((v0, v1, v2, v3))
    f.normal_update()
    if f.normal.y * face_s < 0:
        f.normal_flip()
    return bm


def make_ring_xz(cx, cz, rx_out, rz_out, rx_in, rz_in, y, face_s, segs=8):
    """Single-sided hollow 8-gon ring on constant-Y plane for circular Hangul/Latin glyphs."""
    bm = bmesh.new()
    vo, vi = [], []
    for k in range(segs):
        ang = (k + 0.5) * (2.0 * math.pi / segs)
        ca, sa = math.cos(ang), math.sin(ang)
        vo.append(bm.verts.new((cx + rx_out * ca, y, cz + rz_out * sa)))
        vi.append(bm.verts.new((cx + rx_in * ca, y, cz + rz_in * sa)))
    for k in range(segs):
        kn = (k + 1) % segs
        f = bm.faces.new((vo[k], vo[kn], vi[kn], vi[k]))
        f.normal_update()
        if f.normal.y * face_s < 0:
            f.normal_flip()
    return bm


def add_panel_glyph(bm, cmap, ch, u0, v0, gw, gh, px, panel_zc, face_s, y, col):
    """Draw a crisp vector-stroke Korean Hangul, digit, or Latin glyph in viewer-left-to-right (u, v)."""
    def wx(a):
        return px - face_s * (u0 + a * gw)

    def wz(c):
        return panel_zc + v0 + c * gh

    def R(a0, a1, c0, c1, dy=0.0):
        xa, xb = wx(a0), wx(a1)
        za, zb = wz(c0), wz(c1)
        add_part(bm, cmap, make_quad_xz(min(xa, xb), max(xa, xb), min(za, zb), max(za, zb), y + face_s * dy, face_s), col)

    def S(a0, c0, a1, c1, t=0.13, dy=0.0):
        add_part(bm, cmap, make_seg_xz(wx(a0), wz(c0), wx(a1), wz(c1), t * min(gw, gh), y + face_s * dy, face_s), col)

    def O(cx, cy, rx, ry, t=0.105, dy=0.0, segs=8):
        ro_x, ro_z = rx * gw, ry * gh
        th = t * min(gw, gh)
        add_part(bm, cmap, make_ring_xz(wx(cx), wz(cy), ro_x, ro_z, max(0.01, ro_x - th), max(0.01, ro_z - th), y + face_s * dy, face_s, segs=segs), col)

    # Korean Hangul destination glyphs (clean Highway Gothic strokes)
    if ch == '시':
        S(0.35, 0.93, 0.08, 0.14, 0.145)
        S(0.28, 0.62, 0.60, 0.16, 0.145, dy=0.002)
        R(0.76, 0.90, 0.02, 0.98)
    elif ch == '청':
        R(0.22, 0.43, 0.88, 0.98)
        R(0.04, 0.59, 0.72, 0.82)
        S(0.31, 0.76, 0.08, 0.45, 0.125)
        S(0.31, 0.76, 0.56, 0.45, 0.125, dy=0.002)
        R(0.60, 0.78, 0.64, 0.75)
        R(0.78, 0.92, 0.43, 0.98)
        O(0.52, 0.19, 0.27, 0.18, t=0.11)
    elif ch == '광':
        R(0.06, 0.57, 0.85, 0.96)
        R(0.44, 0.57, 0.60, 0.85)
        R(0.26, 0.39, 0.55, 0.71)
        R(0.02, 0.64, 0.44, 0.55)
        R(0.72, 0.85, 0.42, 0.98)
        R(0.85, 0.99, 0.65, 0.76)
        O(0.52, 0.19, 0.27, 0.18, t=0.11)
    elif ch == '화':
        R(0.23, 0.43, 0.89, 0.99)
        R(0.04, 0.62, 0.75, 0.84)
        O(0.33, 0.56, 0.21, 0.15, t=0.095)
        R(0.27, 0.39, 0.26, 0.39)
        R(0.02, 0.64, 0.15, 0.26)
        R(0.72, 0.85, 0.02, 0.98)
        R(0.85, 0.99, 0.48, 0.60)
    elif ch == '문':
        R(0.18, 0.82, 0.87, 0.97)
        R(0.18, 0.82, 0.61, 0.71)
        R(0.18, 0.31, 0.71, 0.87)
        R(0.69, 0.82, 0.71, 0.87)
        R(0.04, 0.96, 0.43, 0.54)
        R(0.44, 0.56, 0.30, 0.43)
        R(0.18, 0.31, 0.13, 0.28)
        R(0.18, 0.84, 0.02, 0.13)
    elif ch == '강':
        R(0.05, 0.59, 0.85, 0.97)
        R(0.46, 0.59, 0.48, 0.85)
        R(0.70, 0.83, 0.43, 0.98)
        R(0.83, 0.98, 0.65, 0.77)
        O(0.52, 0.19, 0.27, 0.18, t=0.11)
    elif ch == '남':
        R(0.07, 0.20, 0.60, 0.96)
        R(0.07, 0.60, 0.48, 0.60)
        R(0.70, 0.83, 0.43, 0.98)
        R(0.83, 0.98, 0.65, 0.77)
        R(0.18, 0.84, 0.27, 0.37)
        R(0.18, 0.84, 0.02, 0.12)
        R(0.18, 0.31, 0.12, 0.27)
        R(0.71, 0.84, 0.12, 0.27)
    elif ch == '잠':
        R(0.05, 0.60, 0.85, 0.96)
        S(0.32, 0.87, 0.07, 0.46, 0.13)
        S(0.32, 0.87, 0.57, 0.46, 0.13, dy=0.002)
        R(0.70, 0.83, 0.43, 0.98)
        R(0.83, 0.98, 0.65, 0.77)
        R(0.18, 0.84, 0.27, 0.37)
        R(0.18, 0.84, 0.02, 0.12)
        R(0.18, 0.31, 0.12, 0.27)
        R(0.71, 0.84, 0.12, 0.27)
    elif ch == '실':
        S(0.35, 0.95, 0.07, 0.48, 0.135)
        S(0.30, 0.74, 0.59, 0.48, 0.135, dy=0.002)
        R(0.76, 0.89, 0.44, 0.98)
        R(0.16, 0.86, 0.31, 0.39)
        R(0.73, 0.86, 0.23, 0.31)
        R(0.16, 0.86, 0.16, 0.23)
        R(0.16, 0.29, 0.09, 0.16)
        R(0.16, 0.86, 0.02, 0.09)
    # Route shield numerals
    elif ch == '4':
        R(0.62, 0.82, 0.02, 0.98)
        R(0.06, 0.94, 0.28, 0.45, dy=0.002)
        S(0.68, 0.92, 0.13, 0.37, 0.20, dy=0.004)
    elif ch == '6':
        R(0.14, 0.86, 0.83, 0.98)
        R(0.14, 0.34, 0.16, 0.83)
        R(0.14, 0.86, 0.02, 0.16)
        R(0.34, 0.86, 0.45, 0.59)
        R(0.66, 0.86, 0.16, 0.45)
    # English sub-line uppercase letters
    elif ch == 'S':
        R(0.10, 0.90, 0.82, 0.98)
        R(0.10, 0.30, 0.50, 0.82)
        R(0.10, 0.90, 0.42, 0.58)
        R(0.70, 0.90, 0.18, 0.42)
        R(0.10, 0.90, 0.02, 0.18)
    elif ch == 'E':
        R(0.12, 0.32, 0.02, 0.98)
        R(0.32, 0.90, 0.82, 0.98)
        R(0.32, 0.80, 0.43, 0.57)
        R(0.32, 0.90, 0.02, 0.18)
    elif ch == 'O':
        O(0.50, 0.50, 0.44, 0.48, t=0.20)
    elif ch == 'U':
        R(0.12, 0.32, 0.18, 0.98)
        R(0.68, 0.88, 0.18, 0.98)
        R(0.12, 0.88, 0.02, 0.18)
    elif ch == 'L':
        R(0.14, 0.34, 0.18, 0.98)
        R(0.14, 0.88, 0.02, 0.18)
    elif ch == 'G':
        R(0.10, 0.90, 0.82, 0.98)
        R(0.10, 0.30, 0.18, 0.82)
        R(0.10, 0.90, 0.02, 0.18)
        R(0.70, 0.90, 0.18, 0.54)
        R(0.48, 0.70, 0.40, 0.54)
    elif ch == 'A':
        S(0.50, 0.96, 0.14, 0.04, 0.21)
        S(0.50, 0.96, 0.86, 0.04, 0.21, dy=0.002)
        R(0.28, 0.72, 0.28, 0.43, dy=0.004)
    elif ch == 'N':
        R(0.10, 0.28, 0.02, 0.98)
        R(0.72, 0.90, 0.02, 0.98)
        S(0.22, 0.92, 0.78, 0.08, 0.19, dy=0.002)
    elif ch == 'M':
        R(0.06, 0.24, 0.02, 0.98)
        R(0.76, 0.94, 0.02, 0.98)
        S(0.20, 0.92, 0.50, 0.34, 0.18, dy=0.002)
        S(0.80, 0.92, 0.50, 0.34, 0.18, dy=0.004)


def finalize_and_export(filename, bm, cmap, roughness=0.46, metallic=0.36):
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
    print(f"[gen_seoul_road_racing] {filename:24s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB")
    return tris, fsize


# ── 1. Seoul Expressway Overhead Direction Gantry (고속화도로 녹색 문형 표지판) ──
BAKE_LEGEND = False


def build_highway_gantry():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GALV_STEEL = (0.64, 0.67, 0.71)
    GALV_DARK  = (0.42, 0.45, 0.49)
    CONCRETE   = (0.58, 0.57, 0.54)
    SIGN_GREEN = (0.048, 0.43, 0.275)    # Iconic Korean emerald highway green (#0c6e46)
    SIGN_BACK  = (0.28, 0.30, 0.33)
    WHITE      = (0.92, 0.93, 0.92)
    BADGE_BLUE = (0.11, 0.36, 0.72)      # Seoul urban expressway route shield blue
    BADGE_AMB  = (0.86, 0.52, 0.08)      # Express IC / arterial amber shield
    LAMP_HOUS  = (0.20, 0.22, 0.25)
    GLOW_WARM  = (0.99, 0.98, 0.73)      # Triggers rooftop-props wMask at dusk/night!

    SPAN_HALF = 10.5
    CLEAR_Z = 6.28
    TOP_Z = 7.62
    TRUSS_HY = 0.32

    # Twin portal support legs at x = +/-10.5m (buried -0.50m into shoulder/sidewalk)
    for sx in (-1.0, 1.0):
        lx = sx * SPAN_HALF
        # Concrete footing plinth (-0.50m .. +0.62m) + steel base flange
        add_part(bm, cmap, make_box(0.82, 1.24, 1.12, (lx, 0.0, 0.06)), CONCRETE)
        add_part(bm, cmap, make_box(0.62, 1.04, 0.08, (lx, 0.0, 0.66)), GALV_DARK)
        # Twin galvanized tubular leg columns (front & back along Y)
        for sy in (-TRUSS_HY, TRUSS_HY):
            add_part(bm, cmap, make_box(0.24, 0.24, TOP_Z - 0.62, (lx, sy, 0.62 + (TOP_Z - 0.62) * 0.5)), GALV_STEEL)
        # Leg lattice rungs & diagonal bracing (TOP_Z already bridged by overhead chords)
        z_rungs = [2.4, 4.5, CLEAR_Z]
        for k, zr in enumerate(z_rungs):
            add_part(bm, cmap, make_box(0.11, TRUSS_HY * 2.0, 0.10, (lx, 0.0, zr)), GALV_DARK)
            if k + 1 < len(z_rungs):
                y0 = -TRUSS_HY if (k % 2 == 0) else TRUSS_HY
                add_part(bm, cmap, make_strut((lx, y0, zr), (lx, -y0, z_rungs[k + 1]), 0.05, 4), GALV_DARK)

    # Overhead 4-chord galvanized steel space-frame truss (clear height 6.28m)
    for sy in (-TRUSS_HY, TRUSS_HY):
        for sz in (CLEAR_Z, TOP_Z):
            add_part(bm, cmap, make_box(SPAN_HALF * 2.0 + 0.30, 0.14, 0.14, (0.0, sy, sz)), GALV_STEEL)

    # 6-bay Warren diagonal truss web (crisp open-truss highway silhouette)
    n_bays = 6
    xs = [-SPAN_HALF + (2.0 * SPAN_HALF * i / n_bays) for i in range(n_bays + 1)]
    for i in range(n_bays):
        x0, x1 = xs[i], xs[i + 1]
        for sy in (-TRUSS_HY, TRUSS_HY):
            z_a = CLEAR_Z if (i % 2 == 0) else TOP_Z
            z_b = TOP_Z if (i % 2 == 0) else CLEAR_Z
            add_part(bm, cmap, make_strut((x0, sy, z_a), (x1, sy, z_b), 0.05, 4), GALV_DARK)

    # Two iconic Korean Emerald-Green Highway Direction Sign Panels (double-sided for 2-way arterials!)
    panel_w = 7.4
    panel_h = 2.42
    panel_zc = CLEAR_Z + 1.24  # Bottom at 6.31m, top at 8.73m
    panel_xs = (-4.25, 4.25)

    for pi, px in enumerate(panel_xs):
        # Aluminum sign cabinet mounted cleanly onto truss
        add_part(bm, cmap, make_box(panel_w, 0.88, panel_h, (px, 0.0, panel_zc)), SIGN_BACK)
        # Double-sided Korean highway sign graphics (panel-local u: viewer left->right via x = px - face_s * u)
        for face_s in (-1.0, 1.0):
            y1 = face_s * 0.455
            y2 = face_s * 0.470
            y3 = face_s * 0.488
            y4 = face_s * 0.502
            y5 = face_s * 0.516

            def panel_rect(u0, u1, v0, v1, yy, col):
                xa, xb = px - face_s * u0, px - face_s * u1
                add_part(bm, cmap, make_quad_xz(min(xa, xb), max(xa, xb), panel_zc + v0, panel_zc + v1, yy, face_s), col)

            # Outer white border + inner Korean emerald-green sign field
            panel_rect(-panel_w * 0.495, panel_w * 0.495, -panel_h * 0.49, panel_h * 0.49, y1, WHITE)
            panel_rect(-panel_w * 0.465, panel_w * 0.465, -panel_h * 0.44, panel_h * 0.44, y2, SIGN_GREEN)

            # Fixed legend (route shield + place names) is off: real destinations are drawn at runtime by
            # src/props/guide-signs.js from the sign's real position and heading (shared glyph atlas).
            if BAKE_LEGEND:
                # Seoul Route Shield Badge on viewer-left (blue '46' on panel 0, amber '6' on panel 1)
                badge_col = BADGE_BLUE if pi == 0 else BADGE_AMB
                panel_rect(-3.22, -2.02, 0.22, 0.90, y3, WHITE)
                panel_rect(-3.14, -2.10, 0.28, 0.84, y4, badge_col)
                if pi == 0:
                    add_panel_glyph(bm, cmap, '4', -3.00, 0.36, 0.38, 0.40, px, panel_zc, face_s, y5, WHITE)
                    add_panel_glyph(bm, cmap, '6', -2.56, 0.36, 0.38, 0.40, px, panel_zc, face_s, y5, WHITE)
                else:
                    add_panel_glyph(bm, cmap, '6', -2.82, 0.36, 0.40, 0.40, px, panel_zc, face_s, y5, WHITE)

                # Crisp Korean Hangul destination names + English sub-line (both faces read left-to-right)
                if pi == 0:
                    # Panel 0: 시청 (City Hall) / 광화문 (Gwanghwamun) + SEOUL
                    for ch, u_pos in (('시', -1.52), ('청', -0.64), ('광', 0.50), ('화', 1.38), ('문', 2.26)):
                        add_panel_glyph(bm, cmap, ch, u_pos, 0.31, 0.74, 0.62, px, panel_zc, face_s, y3, WHITE)
                    # Geometric dot separator between 시청 and 광화문
                    panel_rect(0.24, 0.36, 0.56, 0.68, y3, WHITE)
                    for k, ch in enumerate("SEOUL"):
                        add_panel_glyph(bm, cmap, ch, 0.08 + k * 0.26, 0.05, 0.21, 0.18, px, panel_zc, face_s, y3, WHITE)
                else:
                    # Panel 1: 강남 (Gangnam) / 잠실 (Jamsil) + GANGNAM
                    for ch, u_pos in (('강', -1.22), ('남', -0.24), ('잠', 1.04), ('실', 2.02)):
                        add_panel_glyph(bm, cmap, ch, u_pos, 0.31, 0.80, 0.62, px, panel_zc, face_s, y3, WHITE)
                    # Geometric dot separator between 강남 and 잠실
                    panel_rect(0.74, 0.86, 0.56, 0.68, y3, WHITE)
                    for k, ch in enumerate("GANGNAM"):
                        add_panel_glyph(bm, cmap, ch, -0.18 + k * 0.27, 0.05, 0.22, 0.18, px, panel_zc, face_s, y3, WHITE)

            # Crisp horizontal divider rule separating destination legend from lane arrows
            panel_rect(-3.16, 3.16, -0.07, -0.01, y3, WHITE)

            # Two crisp white downward lane-guidance arrows (guaranteed outward normals on both faces)
            for au in (-1.65, 1.65):
                ax = px - face_s * au
                az_top = panel_zc - 0.18
                az_tip = panel_zc - 1.00
                add_part(bm, cmap, make_quad_xz(ax - 0.13, ax + 0.13, az_top - 0.44, az_top, y3, face_s), WHITE)
                add_part(bm, cmap, make_tri_xz([
                    (ax - 0.42, az_top - 0.38),
                    (ax + 0.42, az_top - 0.38),
                    (ax, az_tip),
                ], y4, face_s), WHITE)

            # Overhead continuous LED sign floodlight hood & warm glowing diffuser (wMask at dusk/night!)
            lz = panel_zc + panel_h * 0.5 + 0.08
            add_part(bm, cmap, make_box(4.8, 0.50, 0.11, (px, face_s * 0.72, lz)), LAMP_HOUS)
            add_part(bm, cmap, make_quad_xz(px - 2.30, px + 2.30, lz - 0.09, lz + 0.01, face_s * 0.98, face_s), GLOW_WARM)
            bm_lamp = bmesh.new()
            v0 = bm_lamp.verts.new((px - 2.30, face_s * 0.56, lz - 0.06))
            v1 = bm_lamp.verts.new((px + 2.30, face_s * 0.56, lz - 0.06))
            v2 = bm_lamp.verts.new((px + 2.30, face_s * 0.96, lz - 0.06))
            v3 = bm_lamp.verts.new((px - 2.30, face_s * 0.96, lz - 0.06))
            fl = bm_lamp.faces.new((v0, v1, v2, v3))
            fl.normal_update()
            if fl.normal.z > 0:
                fl.normal_flip()
            add_part(bm, cmap, bm_lamp, GLOW_WARM)

    return finalize_and_export("highway-gantry.glb", bm, cmap, roughness=0.42, metallic=0.38)


# ── 2. Korean Curve-Warning Chevron Sign (갈매기 표지판) ──────────────────────
def build_curve_chevron():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GALV_POST   = (0.64, 0.67, 0.71)
    STEEL_DK    = (0.30, 0.32, 0.35)
    CONCRETE    = (0.56, 0.55, 0.52)
    CHEV_YELLOW = (0.94, 0.74, 0.07)     # Vivid Korean traffic amber-yellow (non-blooming in linear!)
    CHEV_BLACK  = (0.09, 0.10, 0.11)     # Crisp matte black directional chevron
    GLOW_WARM   = (0.99, 0.98, 0.72)     # Retro-reflective night glint + solar LED beacon (wMask)

    # Buried concrete collar (-0.40m .. +0.14m)
    add_part(bm, cmap, make_cyl(0.14, 0.12, 0.54, 6, (0.0, 0.0, -0.13)), CONCRETE)
    # Galvanized steel tubular post (-0.36m .. 1.96m)
    add_part(bm, cmap, make_cyl(0.055, 0.052, 2.32, 8, (0.0, 0.0, 0.80)), GALV_POST)
    # Twin mounting brackets behind board
    for bz in (1.32, 1.84):
        add_part(bm, cmap, make_box(0.28, 0.10, 0.06, (0.0, 0.06, bz)), STEEL_DK)

    # Sign board centered at z = 1.60m, height 0.94m, width 0.78m, facing Blender +Y (= Three.js -Z!)
    zc = 1.60
    # Dark steel backing plate
    add_part(bm, cmap, make_box(0.80, 0.04, 0.96, (0.0, 0.10, zc), bevel=0.012), STEEL_DK)
    # Vivid amber-yellow reflective front plate
    add_part(bm, cmap, make_box(0.74, 0.024, 0.90, (0.0, 0.128, zc)), CHEV_YELLOW)

    # Bold matte-black directional chevron pointing toward +X (screen-left '<' when approached from Three.js -Z)
    ang = math.radians(38.0)
    arm_len = 0.50
    arm_w = 0.17
    rot_up = Matrix.Rotation(ang, 3, 'Y')
    rot_dn = Matrix.Rotation(-ang, 3, 'Y')
    add_part(bm, cmap, make_box(arm_len, 0.022, arm_w, (0.01, 0.145, zc + 0.16), rot=rot_up), CHEV_BLACK)
    add_part(bm, cmap, make_box(arm_len, 0.022, arm_w, (0.01, 0.145, zc - 0.16), rot=rot_dn), CHEV_BLACK)
    # Clean apex cap diamond offset +3mm proud to prevent coplanar z-fighting with arms
    add_part(bm, cmap, make_box(0.14, 0.024, 0.14, (0.16, 0.148, zc), rot=Matrix.Rotation(math.radians(45), 3, 'Y')), CHEV_BLACK)

    # Subtle retro-reflective top/bottom amber-white strips + top solar LED curve flasher (glows at night!)
    add_part(bm, cmap, make_box(0.70, 0.018, 0.036, (0.0, 0.144, zc + 0.42)), GLOW_WARM)
    add_part(bm, cmap, make_box(0.70, 0.018, 0.036, (0.0, 0.144, zc - 0.42)), GLOW_WARM)
    # Solar panel cap + glowing amber flasher puck on top of post
    add_part(bm, cmap, make_box(0.24, 0.18, 0.04, (0.0, 0.06, 2.12), rot=Matrix.Rotation(math.radians(15), 3, 'X')), STEEL_DK)
    add_part(bm, cmap, make_cyl(0.055, 0.055, 0.08, 8, (0.0, 0.11, 2.13), rot=Matrix.Rotation(math.radians(90), 3, 'X')), GLOW_WARM)

    return finalize_and_export("curve-chevron.glb", bm, cmap, roughness=0.40, metallic=0.28)


# ── 3. Korean Highway W-Beam Steel Guardrail + Orange Delineators (가드레일 & 시선유도봉) ──
def build_road_delineator():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GALV_RAIL  = (0.72, 0.75, 0.79)      # Bright galvanized corrugated W-beam
    GALV_POST  = (0.50, 0.53, 0.57)      # Steel I-posts & blockouts
    DEL_ORANGE = (0.94, 0.35, 0.05)      # Korean highway orange flexible delineator (시선유도봉)
    RUBBER_DK  = (0.16, 0.17, 0.19)
    GLOW_WARM  = (0.99, 0.98, 0.74)      # Twin reflective delineator bands & guardrail cat's-eye (wMask)

    # 6.0m corrugated W-beam extruded along X = -3.0 .. +3.0m
    # Authentic W-beam cross-section in (y, z): road-facing is -Y (Three.js +Z)
    w_prof = [
        (-0.08, 0.44),
        (-0.15, 0.49),
        (-0.15, 0.56),
        (-0.07, 0.61),
        (-0.15, 0.66),
        (-0.15, 0.73),
        (-0.08, 0.78),
        (-0.03, 0.75),
        (-0.03, 0.47),
    ]
    add_part(bm, cmap, make_prism_x(-3.0, 3.0, w_prof), GALV_RAIL)

    # 3 Steel posts with -0.30m burial skirt + blockout spacers at x = -2.0, 0.0, +2.0m
    for px in (-2.0, 0.0, 2.0):
        # Vertical steel post (-0.30m .. +0.80m)
        add_part(bm, cmap, make_box(0.11, 0.11, 1.10, (px, 0.11, 0.25)), GALV_POST)
        # Offset steel blockout connecting post to W-beam
        add_part(bm, cmap, make_box(0.12, 0.12, 0.34, (px, 0.01, 0.61)), GALV_POST)

    # Guardrail recessed amber/white reflector tab at center splice (x = 0, road-facing)
    add_part(bm, cmap, make_box(0.16, 0.04, 0.10, (0.0, -0.10, 0.61)), RUBBER_DK)
    add_part(bm, cmap, make_box(0.12, 0.02, 0.06, (0.0, -0.125, 0.61)), GLOW_WARM)

    # 2 Iconic Korean Orange Flexible Delineator Bollards (시선유도봉) mounted at x = ±2.0m
    for px in (-2.0, 2.0):
        # Black rubber mounting base collar on top of post
        add_part(bm, cmap, make_cyl(0.085, 0.065, 0.07, 8, (px, 0.11, 0.835)), RUBBER_DK)
        # Flexible bright-orange tubular shaft (z = 0.87 .. 1.43m)
        add_part(bm, cmap, make_cyl(0.044, 0.040, 0.56, 8, (px, 0.11, 1.15)), DEL_ORANGE)
        # Twin retro-reflective bands (glow at night via wMask!)
        for bz in (1.12, 1.30):
            add_part(bm, cmap, make_cyl(0.047, 0.046, 0.075, 8, (px, 0.11, bz)), GLOW_WARM)

    return finalize_and_export("road-delineator.glb", bm, cmap, roughness=0.40, metallic=0.45)


def main():
    build_highway_gantry()
    build_curve_chevron()
    build_road_delineator()


if __name__ == "__main__":
    main()
