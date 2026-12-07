"""
scripts/blender/gen_seoul_signal.py — Blender 4.0.2 Headless Seoul Cantilevered Traffic Signal Gantry Generator

Generates authentic Korean urban intersection traffic signal gantry ('신호등 철주') as compact GLB:
  public/models/seoul-signal.glb

Features (1:1 real-world meters, Three.js Y-up after export_yup=True):
  - Local origin (0, 0, 0) at sidewalk surface (y = 0) with -0.50m embedded concrete skirt
  - Local +X = cantilevered horizontal mast arm extending out over the carriageway (5.2m)
  - Local -Z = front signal face oriented toward oncoming traffic
  - Two clean named sub-meshes:
      'Structure': Galvanized steel tapered 12-sided column, flanged baseplate + 8 anchor bolts,
                   maintenance hatch, top finial cap, gusseted tapered mast arm, crisp white
                   safety backplate border ('배면판'), matte charcoal beveled 4-lens Korean
                   vehicle housing + 4 angled cylindrical sun visors, unbranded navy road-sign
                   plate (flush forward of arm), vertical 2-lens pedestrian signal with white
                   safety trim + tactile yellow acoustic push-button unit
      'Lenses':    4 domed circular vehicle LED lenses (Red / Amber / Left-Arrow / Green) +
                   2 pedestrian signal lenses (Red / Green), explicit outward -Z winding,
                   UV.x = slot index (0..5), UV.y = radial core falloff (1.0 center -> 0.0 rim)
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
    return bm


def make_visor_hood(radius, length_top, length_bot, segs, pos):
    """Create an angled cylindrical Korean traffic signal sun visor opening toward +Y (Three.js -Z)."""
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
        bm.faces.new((ring_back_out[i], ring_back_out[i + 1], ring_front_out[i + 1], ring_front_out[i]))
        bm.faces.new((ring_back_in[i + 1], ring_back_in[i], ring_front_in[i], ring_front_in[i + 1]))
        bm.faces.new((ring_front_out[i], ring_front_out[i + 1], ring_front_in[i + 1], ring_front_in[i]))

    for f in bm.faces:
        f.smooth = True
    return bm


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


def finalize_mesh(name, bm, color_map, mat, recalc_normals=True):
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

    # Authentic Seoul galvanized steel, matte dark charcoal housing & crisp reflective white trim
    GALV_STEEL   = (0.60, 0.62, 0.64)
    GALV_DARK    = (0.40, 0.42, 0.45)
    CONCRETE     = (0.48, 0.48, 0.46)
    HOUSING_DARK = (0.11, 0.12, 0.13)
    TRIM_WHITE   = (0.91, 0.92, 0.93)
    VISOR_BLACK  = (0.07, 0.08, 0.09)
    NAVY_SIGN    = (0.09, 0.25, 0.42)
    YELLOW_BOX   = (0.86, 0.68, 0.14)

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
    # Maintenance inspection hatch panel at z = 0.95m
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.06, 0.40, (-0.12, 0.0, 0.95)), GALV_DARK)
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

    # 5) Horizontal 4-lens Korean vehicle signal housing (x = 3.00..4.80, z = 5.79, facing +Y -> Three.js -Z)
    hx, hy, hz = 3.92, 0.13, 5.79
    # Dual mounting clamp brackets joining housing cleanly to mast arm
    for cx in (hx - 0.58, hx + 0.58):
        add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.22, 0.15, (cx, 0.03, hz)), GALV_DARK)
    # High-visibility crisp white Korean safety backplate border ('배면판', flush behind front bezel)
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.86, 0.04, 0.56, (hx, hy + 0.02, hz), bevel=0.010), TRIM_WHITE)
    # Matte dark charcoal beveled 4-lens signal housing
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.70, 0.24, 0.42, (hx, hy + 0.04, hz), bevel=0.015), HOUSING_DARK)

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

    # 6) Unbranded Korean road-name directional plate (cleanly forward of mast arm — zero clipping!)
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.08, 0.14, 0.12, (1.55, 0.04, 5.72)), GALV_DARK)
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.16, 0.028, 0.36, (1.55, 0.10, 5.72)), TRIM_WHITE)
    add_tagged_part(bm_s, col_s, uv_s, make_box(1.10, 0.030, 0.30, (1.55, 0.118, 5.72)), NAVY_SIGN)

    # 7) Vertical 2-lens Korean Pedestrian Signal Box ('보행자 신호등') on column at z = 3.05m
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

    # 8) Pedestrian acoustic push-button unit at z = 1.15m (signature yellow Korean tactile box)
    add_tagged_part(bm_s, col_s, uv_s, make_box(0.12, 0.09, 0.22, (0.0, 0.165, 1.15)), YELLOW_BOX)

    mat_s = make_pbr_material("SignalStructure", roughness=0.40, metallic=0.42)
    mat_l = make_pbr_material("SignalLenses", roughness=0.16, metallic=0.05)

    finalize_mesh("Structure", bm_s, col_s, mat_s, recalc_normals=True)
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
