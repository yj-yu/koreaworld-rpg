"""
scripts/blender/gen_seoul_signal.py — Blender 4.0.2 Headless Seoul Cantilevered Traffic Signal Gantry Generator

Generates authentic Korean urban intersection traffic signal gantry ('신호등 철주') as compact GLB:
  public/models/seoul-signal.glb

Features (1:1 real-world meters, Three.js Y-up after export_yup=True):
  - Local origin (0, 0, 0) at sidewalk surface (y = 0) with -0.50m embedded concrete footing skirt
  - Local +X = cantilevered horizontal mast arm extending out over the carriageway (5.15m)
  - Local -Z = front signal face oriented toward oncoming traffic (Blender +Y)
  - Two clean named sub-meshes (exact src/traffic/index.js + src/glb-lite.js contract):
      'Structure': Galvanized steel tapered 12-sided column, flanged baseplate + 8 hex anchor bolts,
                   maintenance hatch with bezel, top finial cap, gusseted tapered mast arm,
                   matte charcoal signal backing plate with crisp white border trim ('배면판'),
                   beveled 4-aspect Korean vehicle signal housing + 4 watertight sun-visor hoods,
                   authentic Seoul blue-and-white double-sided road-name sign blade ('도로명판':
                   #0c3b7a navy, crisp white border, directional arrow chevron, distance range
                   accent '1-120', razor-sharp vector-stroke Hangul '서울대로' + 'SEOUL-DAERO'
                   reading left-to-right on BOTH faces with zero mirroring and zero z-fighting),
                   vertical 2-aspect pedestrian signal with white safety trim + hooded visors,
                   and tactile yellow acoustic push-button unit
      'Lenses':    4 domed circular vehicle LED lenses (Red / Amber / Left-Arrow / Green) +
                   2 pedestrian signal lenses (Red / Green), explicit outward +Y (Three.js -Z)
                   winding, UV.x = slot index (0..5), UV.y = radial core falloff (1.0 -> 0.0)
                   for vivid zero-CPU GLSL phase animation in Three.js

Usage:
  blender --background --python scripts/blender/gen_seoul_signal.py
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


def make_pbr_material(name, roughness=0.40, metallic=0.42):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        vc_node = nt.nodes.new("ShaderNodeVertexColor")
        vc_node.layer_name = "Color"
        nt.links.new(vc_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_tagged_part(bm, color_map, uv_layer, temp_bm, rgb, uv_override=None, smooth=False):
    """Append temp_bm geometry into bm, tagging every newly created vertex with its sRGB color."""
    vmap = {}
    for v in temp_bm.verts:
        nv = bm.verts.new(v.co)
        vmap[v] = nv
        color_map[nv] = rgb
    for f in temp_bm.faces:
        try:
            nf = bm.faces.new([vmap[v] for v in f.verts])
            nf.smooth = smooth
            for loop in nf.loops:
                if callable(uv_override):
                    loop[uv_layer].uv = uv_override(loop.vert.co)
                elif uv_override is not None:
                    loop[uv_layer].uv = uv_override
                else:
                    co = loop.vert.co
                    loop[uv_layer].uv = (co.x * 0.5 + co.y * 0.5, co.z * 0.5)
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
    xform = Matrix.Translation(Vector(pos))
    if rot is not None:
        xform = xform @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xform, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_tapered_cylinder(r_bot, r_top, depth, segs, pos, rot=None, cap=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=r_top, depth=depth,
    )
    xform = Matrix.Translation(Vector(pos))
    if rot is not None:
        xform = xform @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xform, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_visor_hood(radius, length_top, length_bot, segs, pos):
    """Create a watertight angled cylindrical Korean traffic signal sun visor opening toward +Y (Three.js -Z)."""
    bm = bmesh.new()
    start_ang = -math.radians(25.0)
    end_ang = math.radians(205.0)
    r_out = radius + 0.017
    ring_back_in = []
    ring_back_out = []
    ring_front_in = []
    ring_front_out = []
    px, py, pz = pos

    for i in range(segs + 1):
        t = i / segs
        ang = start_ang + (end_ang - start_ang) * t
        ca, sa = math.cos(ang), math.sin(ang)
        len_k = max(0.0, sa)
        L = length_bot + (length_top - length_bot) * (len_k ** 0.72)
        ring_back_in.append(bm.verts.new((px + ca * radius, py, pz + sa * radius)))
        ring_back_out.append(bm.verts.new((px + ca * r_out, py, pz + sa * r_out)))
        ring_front_in.append(bm.verts.new((px + ca * radius, py + L, pz + sa * radius)))
        ring_front_out.append(bm.verts.new((px + ca * r_out, py + L, pz + sa * r_out)))

    for i in range(segs):
        bm.faces.new((ring_back_out[i], ring_front_out[i], ring_front_out[i + 1], ring_back_out[i + 1]))
        bm.faces.new((ring_back_in[i], ring_back_in[i + 1], ring_front_in[i + 1], ring_front_in[i]))
        bm.faces.new((ring_front_out[i], ring_front_in[i], ring_front_in[i + 1], ring_front_out[i + 1]))

    # Close both bottom cut ends so visor edges look solid from below
    bm.faces.new((ring_back_out[0], ring_back_in[0], ring_front_in[0], ring_front_out[0]))
    bm.faces.new((ring_back_in[segs], ring_back_out[segs], ring_front_out[segs], ring_front_in[segs]))

    for f in bm.faces:
        f.smooth = True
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
    """Single-sided hollow ring on constant-Y plane for circular Hangul/Latin/digit glyphs."""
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


def add_sign_glyph(bm, col_map, uv_layer, ch, u0, v0, gw, gh, px, pz, face_s, y, rgb):
    """Draw a crisp vector-stroke Hangul, Latin, or numeral glyph reading left-to-right on either face."""
    def wx(a):
        # Viewer left->right maps to -face_s * X on both +Y (front) and -Y (back) faces
        return px - face_s * (u0 + a * gw)

    def wz(c):
        return pz + v0 + c * gh

    def R(a0, a1, c0, c1, dy=0.0):
        xa, xb = wx(a0), wx(a1)
        za, zb = wz(c0), wz(c1)
        add_tagged_part(
            bm, col_map, uv_layer,
            make_quad_xz(min(xa, xb), max(xa, xb), min(za, zb), max(za, zb), y + face_s * dy, face_s),
            rgb,
        )

    def S(a0, c0, a1, c1, t=0.14, dy=0.0):
        add_tagged_part(
            bm, col_map, uv_layer,
            make_seg_xz(wx(a0), wz(c0), wx(a1), wz(c1), t * min(gw, gh), y + face_s * dy, face_s),
            rgb,
        )

    def O(cx, cy, rx, ry, t=0.105, dy=0.0, segs=8):
        ro_x, ro_z = rx * gw, ry * gh
        th = t * min(gw, gh)
        add_tagged_part(
            bm, col_map, uv_layer,
            make_ring_xz(wx(cx), wz(cy), ro_x, ro_z, max(0.004, ro_x - th), max(0.004, ro_z - th), y + face_s * dy, face_s, segs=segs),
            rgb,
        )

    # Korean Hangul glyphs for '서울대로' (clean Korean 도로명판 Highway Gothic strokes)
    if ch == '서':
        # ㅅ (left) + ㅓ (right)
        S(0.32, 0.94, 0.08, 0.12, 0.145)
        S(0.27, 0.62, 0.56, 0.15, 0.145, dy=0.0016)
        R(0.56, 0.77, 0.47, 0.60)
        R(0.76, 0.91, 0.03, 0.97)
    elif ch == '울':
        # ㅇ (top) + ㅜ (mid) + ㄹ (bottom)
        O(0.50, 0.81, 0.24, 0.16, t=0.105, segs=8)
        R(0.06, 0.94, 0.49, 0.59)
        R(0.43, 0.57, 0.40, 0.50)
        R(0.16, 0.84, 0.29, 0.37)
        R(0.71, 0.84, 0.19, 0.30)
        R(0.16, 0.84, 0.16, 0.24)
        R(0.16, 0.29, 0.07, 0.17)
        R(0.16, 0.86, 0.03, 0.11)
    elif ch == '대':
        # ㄷ (left) + ㅐ (right)
        R(0.05, 0.52, 0.75, 0.87)
        R(0.05, 0.18, 0.15, 0.87)
        R(0.05, 0.54, 0.15, 0.27)
        R(0.58, 0.70, 0.03, 0.97)
        R(0.69, 0.85, 0.45, 0.57)
        R(0.84, 0.96, 0.03, 0.97)
    elif ch == '로':
        # ㄹ (top) + ㅗ (bottom)
        R(0.16, 0.84, 0.84, 0.95)
        R(0.71, 0.84, 0.63, 0.85)
        R(0.16, 0.84, 0.61, 0.72)
        R(0.16, 0.29, 0.40, 0.62)
        R(0.16, 0.86, 0.38, 0.49)
        R(0.43, 0.57, 0.16, 0.33)
        R(0.06, 0.94, 0.04, 0.16)
    # Latin uppercase glyphs for 'SEOUL-DAERO'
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
        R(0.12, 0.88, 0.82, 0.98)
        R(0.12, 0.88, 0.02, 0.18)
        R(0.12, 0.32, 0.18, 0.82)
        R(0.68, 0.88, 0.18, 0.82)
    elif ch == 'U':
        R(0.12, 0.32, 0.18, 0.98)
        R(0.68, 0.88, 0.18, 0.98)
        R(0.12, 0.88, 0.02, 0.18)
    elif ch == 'L':
        R(0.14, 0.34, 0.18, 0.98)
        R(0.14, 0.88, 0.02, 0.18)
    elif ch == '-':
        R(0.18, 0.82, 0.42, 0.58)
    elif ch == 'D':
        R(0.10, 0.30, 0.02, 0.98)
        R(0.30, 0.72, 0.82, 0.98)
        R(0.30, 0.72, 0.02, 0.18)
        R(0.72, 0.92, 0.18, 0.82)
    elif ch == 'A':
        S(0.50, 0.96, 0.14, 0.04, 0.21)
        S(0.50, 0.96, 0.86, 0.04, 0.21, dy=0.0016)
        R(0.28, 0.72, 0.28, 0.43, dy=0.0030)
    elif ch == 'R':
        R(0.10, 0.30, 0.02, 0.98)
        R(0.30, 0.82, 0.82, 0.98)
        R(0.68, 0.88, 0.50, 0.82)
        R(0.30, 0.82, 0.44, 0.58)
        S(0.52, 0.48, 0.86, 0.05, 0.22, dy=0.0016)
    # Distance-range numerals for '1-120'
    elif ch == '1':
        R(0.42, 0.64, 0.02, 0.98)
        R(0.22, 0.42, 0.74, 0.90)
        R(0.22, 0.82, 0.02, 0.16)
    elif ch == '2':
        R(0.10, 0.90, 0.82, 0.98)
        R(0.70, 0.90, 0.50, 0.82)
        R(0.10, 0.90, 0.42, 0.58)
        R(0.10, 0.30, 0.18, 0.42)
        R(0.10, 0.90, 0.02, 0.18)
    elif ch == '0':
        R(0.14, 0.86, 0.82, 0.98)
        R(0.14, 0.86, 0.02, 0.18)
        R(0.14, 0.34, 0.18, 0.82)
        R(0.66, 0.86, 0.18, 0.82)


def add_domed_lens(bm, color_map, uv_layer, radius, bulge, segs, pos, rgb, slot_u):
    """
    Slightly domed circular LED lens with explicit +Y (Three.js -Z) outward winding.
    UV.x = (slot + 0.5) / 6.0 (slot selector), UV.y = 1.0 at center / 0.0 at rim (radial LED hot-core).
    """
    px, py, pz = pos
    center = bm.verts.new((px, py + bulge, pz))
    color_map[center] = rgb
    rim = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        rv = bm.verts.new((px + math.cos(ang) * radius, py, pz + math.sin(ang) * radius))
        color_map[rv] = rgb
        rim.append(rv)
    for i in range(segs):
        # Counter-clockwise viewed from +Y -> explicit outward +Y normal (Three.js -Z)
        v1 = rim[(i + 1) % segs]
        v2 = rim[i]
        f = bm.faces.new((center, v1, v2))
        f.smooth = True
        for loop in f.loops:
            is_center = (loop.vert == center)
            loop[uv_layer].uv = (slot_u, 1.0 if is_center else 0.0)


def finalize_mesh(name, bm, color_map, mat, recalc_normals=False):
    if recalc_normals:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')

    bm.verts.ensure_lookup_table()
    idx_colors = [color_map.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_colors):
        col_attr.data[vi].color = (
            srgb_to_linear(r),
            srgb_to_linear(g),
            srgb_to_linear(b),
            1.0,
        )

    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_seoul_signal():
    """
    Blender Z-up coordinates -> Three.js Y-up (X, Z, -Y):
      Blender +X -> Three.js +X (cantilever arm over road)
      Blender +Y -> Three.js -Z (front face toward oncoming traffic!)
      Blender +Z -> Three.js +Y (vertical height)
    """
    bm_s = bmesh.new()
    uv_s = bm_s.loops.layers.uv.new("UVMap")
    col_s = {}

    bm_l = bmesh.new()
    uv_l = bm_l.loops.layers.uv.new("UVMap")
    col_l = {}

    # Authentic Seoul galvanized steel, matte dark charcoal housing, crisp reflective white trim & #0c3b7a road-sign navy
    GALV_STEEL   = (0.60, 0.62, 0.64)
    GALV_DARK    = (0.40, 0.42, 0.45)
    CONCRETE     = (0.48, 0.48, 0.46)
    HOUSING_DARK = (0.10, 0.11, 0.12)
    BACKPLATE_DK = (0.08, 0.09, 0.10)
    TRIM_WHITE   = (0.94, 0.95, 0.96)
    VISOR_BLACK  = (0.06, 0.07, 0.08)
    SIGN_NAVY    = (0.047, 0.231, 0.478)  # Authentic Korean Seoul street-sign navy blue (#0c3b7a)
    SIGN_EDGE    = (0.035, 0.155, 0.330)
    YELLOW_BOX   = (0.86, 0.68, 0.14)
    BUTTON_METAL = (0.76, 0.78, 0.80)

    # 1) Embedded concrete foundation skirt (-0.50m to +0.06m) — never floats on sloped curbs
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.28, 0.26, 0.56, 8, (0, 0, -0.22)), CONCRETE, smooth=False)

    # 2) Octagonal flanged steel baseplate (z = 0.06..0.11) + 8 hex anchor bolts
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.25, 0.24, 0.05, 8, (0, 0, 0.085)), GALV_DARK, smooth=False)
    for k in range(8):
        ang = k * math.pi / 4.0 + math.pi / 8.0
        bx, by = math.cos(ang) * 0.20, math.sin(ang) * 0.20
        add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.018, 0.018, 0.045, 4, (bx, by, 0.125)), GALV_STEEL, smooth=False)

    # 3) Base reinforcement collar + tapered 12-sided main galvanized column (z = 0.10 to 6.18m)
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.18, 0.15, 0.48, 12, (0, 0, 0.34)), GALV_DARK, smooth=True)
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.145, 0.100, 5.74, 12, (0, 0, 3.31)), GALV_STEEL, smooth=True)
    # Maintenance inspection hatch frame + flush panel at z = 0.95m
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.075, 0.42, (-0.12, 0.0, 0.95)), GALV_DARK)
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.04, 0.055, 0.36, (-0.145, 0.0, 0.95)), GALV_STEEL)
    # Stepped column finial cap
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.114, 0.065, 0.10, 12, (0, 0, 6.23)), GALV_DARK, smooth=True)

    # 4) Cantilevered mast arm collar + tapered horizontal arm (+X, 5.15m long at z = 5.66m, 2 deg pre-camber)
    add_tagged_part(bm_s, col_s, uv_s, make_tapered_cylinder(0.128, 0.128, 0.36, 12, (0, 0, 5.66)), GALV_DARK, smooth=True)
    arm_tilt = Matrix.Rotation(-math.radians(2.0), 3, 'Y')  # slight upward pre-camber along +X
    arm_rot = arm_tilt @ Matrix.Rotation(math.pi / 2.0, 3, 'Y')
    add_tagged_part(
        bm_s, col_s, uv_s,
        make_tapered_cylinder(0.088, 0.056, 5.15, 8, (2.60, 0.0, 5.75), rot=arm_rot),
        GALV_STEEL, smooth=True,
    )
    # Diagonal gusset stiffener flange under arm root
    add_tagged_part(
        bm_s, col_s, uv_s,
        make_box(0.56, 0.04, 0.18, (0.31, 0.0, 5.52), rot=Matrix.Rotation(math.radians(-18.0), 3, 'Y')),
        GALV_DARK,
    )
    # Arm tip end cap
    add_tagged_part(
        bm_s, col_s, uv_s,
        make_tapered_cylinder(0.060, 0.048, 0.05, 8, (5.19, 0.0, 5.84), rot=arm_rot),
        GALV_DARK, smooth=True,
    )

    # 5) Horizontal 4-aspect Korean vehicle signal housing (x = 3.00..4.80, z = 5.79, facing +Y -> Three.js -Z)
    #    LED lens coordinates preserved to the millimeter for src/traffic/index.js phase shader alignment!
    hx, hy, hz = 3.92, 0.13, 5.79
    # Dual mounting clamp brackets joining housing cleanly to mast arm
    for cx in (hx - 0.58, hx + 0.58):
        add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.22, 0.15, (cx, 0.03, hz)), GALV_DARK)
    # Matte charcoal backing plate with crisp reflective white border trim ('배면판')
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.90, 0.024, 0.60, (hx, hy + 0.004, hz)), BACKPLATE_DK)
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.84, 0.038, 0.54, (hx, hy + 0.020, hz)), TRIM_WHITE)
    # Matte dark charcoal beveled 4-aspect signal housing
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.70, 0.24, 0.42, (hx, hy + 0.04, hz), bevel=0.014), HOUSING_DARK)

    # 4 vehicle signal sun-visor hoods + domed LED lenses: [Red, Amber, Left-Arrow Green, Green]
    veh_specs = [
        (0, hx - 0.59, (0.98, 0.14, 0.09)),  # Red
        (1, hx - 0.20, (0.99, 0.68, 0.07)),  # Amber
        (2, hx + 0.20, (0.09, 0.90, 0.48)),  # Left-Arrow Green
        (3, hx + 0.59, (0.10, 0.95, 0.42)),  # Green
    ]
    for slot, lx, rgb in veh_specs:
        add_tagged_part(
            bm_s, col_s, uv_s,
            make_visor_hood(0.148, 0.27, 0.075, 8, (lx, hy + 0.155, hz)),
            VISOR_BLACK, smooth=True,
        )
        add_domed_lens(
            bm_l, col_l, uv_l, 0.134, 0.024, 10, (lx, hy + 0.162, hz),
            rgb, (slot + 0.5) / 6.0,
        )

    # 6) Authentic Korean Seoul Blue-and-White Road-Name Sign Blade ('도로명판': 서울대로 / SEOUL-DAERO)
    #    Hung cleanly directly beneath the horizontal mast arm (y = 0.0) so BOTH faces are 100%
    #    unobstructed, crisp, and read left-to-right with zero mirroring and zero z-fighting!
    sx_c, sy_c, sz_c = 1.62, 0.0, 5.26
    sw, sd, sh = 1.92, 0.048, 0.54
    sign_top_z = sz_c + sh * 0.5

    # Twin galvanized clamp collars around mast arm + vertical hanger straps into sign top edge
    for cx in (sx_c - 0.56, sx_c + 0.56):
        arm_z = 5.75 + (cx - 2.60) * math.sin(math.radians(2.0))
        add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.18, 0.18, (cx, 0.0, arm_z)), GALV_DARK)
        strap_h = max(0.06, arm_z - sign_top_z + 0.02)
        add_tagged_part(bm_s, col_s, uv_s, make_box(0.055, 0.07, strap_h, (cx, 0.0, sign_top_z + strap_h * 0.5 - 0.01)), GALV_DARK)

    # Extruded navy-blue aluminum sign cabinet
    add_tagged_part(bm_s, col_s, uv_s, make_box(sw, sd, sh, (sx_c, sy_c, sz_c)), SIGN_EDGE)

    # Double-sided road-name sign graphics (front +Y / Three.js -Z, and back -Y / Three.js +Z)
    for face_s in (-1.0, 1.0):
        y_border = sy_c + face_s * (sd * 0.5 + 0.004)
        y_field  = sy_c + face_s * (sd * 0.5 + 0.008)
        y_glyph  = sy_c + face_s * (sd * 0.5 + 0.013)
        y_head   = sy_c + face_s * (sd * 0.5 + 0.015)

        def sign_rect(u0, u1, v0, v1, yy, rgb):
            xa = sx_c - face_s * u0
            xb = sx_c - face_s * u1
            add_tagged_part(
                bm_s, col_s, uv_s,
                make_quad_xz(min(xa, xb), max(xa, xb), sz_c + v0, sz_c + v1, yy, face_s),
                rgb,
            )

        # Crisp white outer border + authentic Korean Seoul street-sign navy field (#0c3b7a)
        sign_rect(-sw * 0.492, sw * 0.492, -sh * 0.472, sh * 0.472, y_border, TRIM_WHITE)
        sign_rect(-sw * 0.472, sw * 0.472, -sh * 0.412, sh * 0.412, y_field, SIGN_NAVY)

        # Viewer-left crisp white directional arrow chevron (pointing left along carriageway)
        sign_rect(-0.74, -0.56, 0.056, 0.104, y_glyph, TRIM_WHITE)
        ax_tip = sx_c - face_s * (-0.865)
        ax_base = sx_c - face_s * (-0.725)
        add_tagged_part(
            bm_s, col_s, uv_s,
            make_tri_xz([
                (ax_tip, sz_c + 0.080),
                (ax_base, sz_c + 0.168),
                (ax_base, sz_c - 0.008),
            ], y_head, face_s),
            TRIM_WHITE,
        )

        # Viewer-left crisp distance / street-number range accent ('1-120') beneath directional arrow
        for k, ch in enumerate("1-120"):
            add_sign_glyph(
                bm_s, col_s, uv_s, ch,
                -0.845 + k * 0.058, -0.178, 0.048, 0.088,
                sx_c, sz_c, face_s, y_glyph, TRIM_WHITE,
            )

        # Razor-sharp Korean Hangul road name '서울대로' (both faces read left-to-right!)
        for k, ch in enumerate("서울대로"):
            add_sign_glyph(
                bm_s, col_s, uv_s, ch,
                -0.465 + k * 0.336, -0.025, 0.286, 0.220,
                sx_c, sz_c, face_s, y_glyph, TRIM_WHITE,
            )

        # Crisp English road-name sub-line 'SEOUL-DAERO' centered cleanly beneath '서울대로'
        for k, ch in enumerate("SEOUL-DAERO"):
            add_sign_glyph(
                bm_s, col_s, uv_s, ch,
                -0.425 + k * 0.112, -0.184, 0.084, 0.094,
                sx_c, sz_c, face_s, y_glyph, TRIM_WHITE,
            )

    # 7) Vertical 2-aspect Korean Pedestrian Signal Box ('보행자 신호등') on column at z = 3.05m
    px, py, pz = 0.0, 0.26, 3.05
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.20, 0.10, (0.0, 0.12, pz)), GALV_DARK)
    # Crisp white safety trim border on pedestrian signal
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.38, 0.03, 0.74, (px, py + 0.01, pz)), TRIM_WHITE)
    # Pedestrian dark charcoal housing
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.32, 0.20, 0.66, (px, py + 0.02, pz), bevel=0.012), HOUSING_DARK)
    for slot, dz, rgb in [(4, 0.16, (0.98, 0.16, 0.10)), (5, -0.16, (0.10, 0.94, 0.48))]:
        add_tagged_part(
            bm_s, col_s, uv_s,
            make_visor_hood(0.116, 0.18, 0.055, 6, (px, py + 0.115, pz + dz)),
            VISOR_BLACK, smooth=True,
        )
        add_domed_lens(
            bm_l, col_l, uv_l, 0.104, 0.018, 8, (px, py + 0.122, pz + dz),
            rgb, (slot + 0.5) / 6.0,
        )

    # 8) Pedestrian acoustic push-button unit at z = 1.15m (signature yellow Korean tactile box + metallic button)
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.12, 0.09, 0.22, (0.0, 0.165, 1.15)), YELLOW_BOX)
    add_tagged_part(
        bm_s, col_s, uv_s,
        make_tapered_cylinder(0.024, 0.020, 0.018, 8, (0.0, 0.214, 1.13), rot=Matrix.Rotation(math.pi / 2.0, 3, 'X')),
        BUTTON_METAL, smooth=True,
    )

    mat_s = make_pbr_material("SignalStructure", roughness=0.40, metallic=0.42)
    mat_l = make_pbr_material("SignalLenses", roughness=0.16, metallic=0.05)

    # Keep explicit outward normals on all solids and single-sided sign graphics
    finalize_mesh("Structure", bm_s, col_s, mat_s, recalc_normals=False)
    finalize_mesh("Lenses", bm_l, col_l, mat_l, recalc_normals=False)


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials='EXPORT',
        export_attributes=True,
        export_cameras=False,
        export_lights=False,
    )
    total_tris = 0
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            obj.data.calc_loop_triangles()
            total_tris += len(obj.data.loop_triangles)
    size_kb = os.path.getsize(path) / 1024.0
    print(f"[EXPORT] {filename}: {size_kb:.1f} KB, {total_tris} tris, meshes={[o.name for o in bpy.data.objects if o.type == 'MESH']}")


def main():
    clear_scene()
    build_seoul_signal()
    export_glb("seoul-signal.glb")


if __name__ == "__main__":
    main()
