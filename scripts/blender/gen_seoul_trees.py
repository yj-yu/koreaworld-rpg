"""
scripts/blender/gen_seoul_trees.py — Blender 4.0.2 Headless Seoul Street & Park Tree Generator

Generates 3 authentic, multi-layered natural Korean urban tree species as compact GLB models:
  1. public/models/tree-zelkova.glb (느티나무 — broad multi-tier vase-crowned Seoul street/park tree)
  2. public/models/tree-ginkgo.glb  (은행나무 — iconic Seoul boulevard pyramidal-tiered golden-olive tree)
  3. public/models/tree-pine.glb    (소나무 — Korean red pine with S-curved reddish trunk & layered needle pads)

Conventions (glTF / Three.js Y-up after export_yup=True):
  - Local origin (0, 0, 0) at exact ground collar (y = 0)
  - Embedded root burial skirt down to y = -0.10 (prevents floating on sloped DEM/sidewalks)
  - Normalized crown apex at y = 1.00 (runtime scales uniformly by tree height h)
  - Clean named sub-meshes: 'Trunk' (with cylindrical UVs for R01 bark PBR) and 'Canopy'
  - Puffed radial-blended botanical vertex normals + soft inner-crown AO vs sunlit outer tips
  - Deterministic RNG (reproducible output), < 950 tris and < 45 KB each

Usage:
  blender --background --python scripts/blender/gen_seoul_trees.py
"""
import math
import os
import random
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


def lerp_rgb(a, b, t):
    t = max(0.0, min(1.0, t))
    return (
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
    )


def make_pbr_material(name, base_rgba, roughness=0.88, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = base_rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.22
        vc_node = nt.nodes.new("ShaderNodeVertexColor")
        vc_node.layer_name = "Color"
        nt.links.new(vc_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_branch_tube(bm, uv_layer, points, radii, sides=7, v_start=0.0, v_scale=4.5, root_flare=False):
    """Build a tapered curved tubular branch with twist-free parallel-transport rings and cylindrical UVs."""
    rings = []
    cum_v = v_start
    prev_side_x = None

    for i, (pt, rad) in enumerate(zip(points, radii)):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == len(points) - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()

        if i > 0:
            cum_v += (p - Vector(points[i - 1])).length * v_scale

        if prev_side_x is None:
            ref = Vector((1.0, 0.0, 0.0)) if abs(tangent.x) < 0.9 else Vector((0.0, 1.0, 0.0))
            side_x = tangent.cross(ref).normalized()
        else:
            side_x = prev_side_x - tangent * prev_side_x.dot(tangent)
            if side_x.length < 1e-5:
                ref = Vector((1.0, 0.0, 0.0)) if abs(tangent.x) < 0.9 else Vector((0.0, 1.0, 0.0))
                side_x = tangent.cross(ref)
            side_x.normalize()
        side_y = tangent.cross(side_x).normalized()
        prev_side_x = side_x

        ring = []
        for s in range(sides):
            ang = 2.0 * math.pi * s / sides
            r_local = rad
            if root_flare and i <= 2:
                # 5-lobe organic root buttress flare tapering cleanly from burial skirt into collar
                flare_k = 1.0 - (i / 2.6)
                r_local *= 1.0 + 0.24 * flare_k * (0.5 + 0.5 * math.cos(5.0 * ang + 0.35))
            offset = (side_x * math.cos(ang) + side_y * math.sin(ang)) * r_local
            v = bm.verts.new(p + offset)
            ring.append((v, s / sides, cum_v, p.z))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(sides):
            sn = (s + 1) % sides
            v00, u0, vv0, _ = r0[s]
            v01, u1, _, _ = r0[sn]
            v11, _, vv1, _ = r1[sn]
            v10, _, _, _ = r1[s]
            u1_wrap = 1.0 if sn == 0 else u1
            try:
                f = bm.faces.new((v00, v01, v11, v10))
                f.smooth = True
                uvs = [(u0, vv0), (u1_wrap, vv0), (u1_wrap, vv1), (u0, vv1)]
                for loop, uv in zip(f.loops, uvs):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass

    tip_ring = rings[-1]
    if len(tip_ring) >= 3 and radii[-1] > 0.002:
        try:
            f = bm.faces.new([item[0] for item in tip_ring])
            f.smooth = True
            for loop in f.loops:
                loop[uv_layer].uv = (0.5, cum_v)
        except ValueError:
            pass


def add_foliage_lobe(
    bm, uv_layer, center, rx, ry, rz, yaw, tilt_x, tilt_y, rng,
    subdiv=2, flatten_bottom=0.55, wobble=0.22, tuft=0.10, dome_lift=0.06,
):
    """Create a sculpted organic botanical foliage cloud (multi-frequency scalloped leaf tufts)."""
    temp_bm = bmesh.new()
    bmesh.ops.create_icosphere(temp_bm, subdivisions=subdiv, radius=1.0)

    rot_m = (
        Matrix.Rotation(yaw, 3, 'Z')
        @ Matrix.Rotation(tilt_x, 3, 'X')
        @ Matrix.Rotation(tilt_y, 3, 'Y')
    )
    c_vec = Vector(center)
    phase_a = rng.uniform(0.0, 6.28)
    phase_b = rng.uniform(0.0, 6.28)
    phase_c = rng.uniform(0.0, 6.28)
    phase_d = rng.uniform(0.0, 6.28)

    vert_map = {}
    for v in temp_bm.verts:
        p = v.co.copy()
        # Macro organic asymmetry + higher-frequency scalloped leaf-cluster tufting
        n1 = math.sin(p.x * 2.9 + phase_a) * math.cos(p.y * 2.7 + phase_b)
        n2 = math.sin((p.y - p.x) * 4.4 + p.z * 3.6 + phase_c)
        n3 = math.cos((p.x * 6.2 + p.y * 5.8 - p.z * 4.7) + phase_d)
        radial_disp = 1.0 + wobble * (0.62 * n1 + 0.38 * n2) + tuft * n3
        px = p.x * rx * radial_disp
        py = p.y * ry * radial_disp
        pz = p.z * rz * (1.0 + wobble * 0.45 * n2 + tuft * 0.65 * n3)
        if pz < 0.0:
            pz *= flatten_bottom
        else:
            # Gentle crown puff on upper leaf clusters
            pz *= 1.0 + dome_lift * max(0.0, p.z)
        world_p = c_vec + (rot_m @ Vector((px, py, pz)))
        new_v = bm.verts.new(world_p)
        vert_map[v] = (new_v, p.normalized())

    for f in temp_bm.faces:
        try:
            new_f = bm.faces.new([vert_map[v][0] for v in f.verts])
            new_f.smooth = True
            for loop, orig_v in zip(new_f.loops, f.verts):
                nd = vert_map[orig_v][1]
                u = 0.5 + math.atan2(nd.y, nd.x) / (2.0 * math.pi)
                vv = 0.5 + math.asin(max(-1.0, min(1.0, nd.z))) / math.pi
                loop[uv_layer].uv = (u, vv)
        except ValueError:
            pass

    temp_bm.free()


def apply_puffed_foliage_normals(mesh, crown_center, local_weight=0.38, sky_bias=0.26, xy_stretch=1.0):
    """
    Blend per-lobe geometric normals with an outward radial crown normal + upward sky-scatter bias.
    Eliminates harsh black undersides between overlapping clusters so the canopy shades as one
    luminous, cohesive, sunlit botanical volume with subtle dappled cluster relief.
    """
    mesh.update()
    vert_normals = []
    for v in mesh.vertices:
        geo_n = v.normal.copy()
        d = v.co - crown_center
        d.x *= xy_stretch
        d.y *= xy_stretch
        d.z += 0.05
        if d.length > 1e-5:
            crown_n = d.normalized()
        else:
            crown_n = Vector((0.0, 0.0, 1.0))
        crown_n = (crown_n + Vector((0.0, 0.0, sky_bias))).normalized()
        blended = geo_n * local_weight + crown_n * (1.0 - local_weight)
        if blended.length < 1e-5:
            blended = Vector((0.0, 0.0, 1.0))
        else:
            blended.normalize()
        vert_normals.append(blended)

    if hasattr(mesh, "use_auto_smooth"):
        mesh.use_auto_smooth = True
    mesh.normals_split_custom_set_from_vertices(vert_normals)
    return vert_normals


def apply_vertex_colors(mesh_obj, color_fn, custom_normals=None):
    mesh = mesh_obj.data
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    verts = mesh.vertices
    for idx, v in enumerate(verts):
        nrm = custom_normals[idx] if custom_normals is not None else v.normal
        r, g, b = color_fn(v.co, nrm)
        col_attr.data[idx].color = (
            srgb_to_linear(max(0.0, min(1.0, r))),
            srgb_to_linear(max(0.0, min(1.0, g))),
            srgb_to_linear(max(0.0, min(1.0, b))),
            1.0,
        )


def finalize_mesh_obj(name, bm, mat, color_fn, puff_cfg=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = True
    custom_normals = None
    if puff_cfg is not None:
        custom_normals = apply_puffed_foliage_normals(
            mesh,
            puff_cfg["center"],
            local_weight=puff_cfg.get("local_weight", 0.38),
            sky_bias=puff_cfg.get("sky_bias", 0.26),
            xy_stretch=puff_cfg.get("xy_stretch", 1.0),
        )
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    apply_vertex_colors(obj, color_fn, custom_normals=custom_normals)
    return obj


def build_zelkova():
    """느티나무 (Zelkova serrata): Broad multi-tier vase-crowned Seoul street & park tree."""
    rng = random.Random(4021)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Root-flared sinuous main trunk (z = -0.10 to 0.42, 7-sided for clean silhouette under 950 tris)
    trunk_pts = [
        (0.000,  0.000, -0.10),
        (0.000,  0.000,  0.00),
        (0.003, -0.002,  0.09),
        (0.008, -0.004,  0.20),
        (0.006,  0.003,  0.31),
        (0.001,  0.004,  0.41),
    ]
    trunk_rads = [0.056, 0.047, 0.037, 0.031, 0.028, 0.023]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=7, v_start=0.0, v_scale=4.0, root_flare=True)

    # 5 iconic V-forked spreading scaffold limbs arching cleanly into the broad vase canopy
    primary_specs = [
        (0.18, 0.27, 0.64, 0.35),
        (1.46, 0.29, 0.68, 0.37),
        (2.72, 0.28, 0.63, 0.34),
        (3.98, 0.26, 0.67, 0.38),
        (5.24, 0.25, 0.62, 0.36),
    ]
    for idx, (ang, reach, top_z, start_z) in enumerate(primary_specs):
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (0.004 * ca, 0.004 * sa, start_z),
            (0.08 * ca,  0.08 * sa,  start_z + 0.10),
            (0.19 * ca,  0.19 * sa,  start_z + 0.20),
            (reach * ca, reach * sa, top_z),
        ]
        rads = [0.020, 0.015, 0.010, 0.005]
        add_branch_tube(bm_t, uv_t, pts, rads, sides=4, v_start=1.8, v_scale=4.0)

    # Broad stately multi-tier vase crown: 9 subdiv=2 sculpted leaf clouds (720 canopy tris)
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.68))

    # Tier 1: Wide billowing vase skirt (4 broad overlapping asymmetric clouds, z = 0.54..0.60)
    skirt_specs = [
        (0.25, 0.24, 0.56, 0.26, 0.23, 0.145),
        (1.82, 0.25, 0.58, 0.25, 0.24, 0.150),
        (3.38, 0.24, 0.55, 0.26, 0.22, 0.145),
        (4.95, 0.23, 0.57, 0.24, 0.23, 0.145),
    ]
    for ang, dist, cz, rx, ry, rz in skirt_specs:
        cx, cy = math.cos(ang) * dist, math.sin(ang) * dist
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=ang + rng.uniform(-0.3, 0.3), tilt_x=rng.uniform(-0.12, 0.12), tilt_y=rng.uniform(-0.12, 0.12),
            rng=rng, subdiv=2, flatten_bottom=0.60, wobble=0.13, tuft=0.075, dome_lift=0.07,
        )

    # Tier 2: Full wide mid-crown dome (3 broad overlapping clouds, z = 0.72..0.77)
    mid_specs = [
        (0.95, 0.18, 0.74, 0.27, 0.24, 0.165),
        (3.05, 0.19, 0.73, 0.26, 0.25, 0.160),
        (5.12, 0.17, 0.75, 0.25, 0.24, 0.165),
    ]
    for ang, dist, cz, rx, ry, rz in mid_specs:
        cx, cy = math.cos(ang) * dist, math.sin(ang) * dist
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=ang + rng.uniform(-0.3, 0.3), tilt_x=rng.uniform(-0.09, 0.09), tilt_y=rng.uniform(-0.09, 0.09),
            rng=rng, subdiv=2, flatten_bottom=0.66, wobble=0.12, tuft=0.07, dome_lift=0.07,
        )

    # Tier 3: Sunlit asymmetric upper crown domes reaching z = 1.00 (2 overlapping clouds)
    upper_specs = [
        (( 0.07,  0.04, 0.87), 0.23, 0.21, 0.145),
        ((-0.09, -0.05, 0.89), 0.21, 0.20, 0.135),
    ]
    for (cx, cy, cz), rx, ry, rz in upper_specs:
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=rng.uniform(0, 6.28), tilt_x=rng.uniform(-0.07, 0.07), tilt_y=rng.uniform(-0.07, 0.07),
            rng=rng, subdiv=2, flatten_bottom=0.70, wobble=0.11, tuft=0.065, dome_lift=0.06,
        )

    max_z = max(v.co.z for v in bm_c.verts)
    if max_z > 0.1:
        scale_z = 1.0 / max_z
        for v in bm_c.verts:
            v.co.z *= scale_z
        for v in bm_t.verts:
            if v.co.z > 0.0:
                v.co.z *= scale_z
        crown_center.z *= scale_z

    def trunk_col(co, nrm):
        ao = 0.62 + 0.38 * max(0.0, min(1.0, (co.z + 0.04) / 0.32))
        crotch_ao = 1.0 - 0.16 * max(0.0, min(1.0, (co.z - 0.34) / 0.26))
        s = ao * crotch_ao
        return (0.74 * s, 0.69 * s, 0.62 * s)

    def canopy_col(co, nrm):
        # Inner-crown botanical AO vs warm sunlit outer/upper leaf tips (natural desaturated green)
        d_core = (co - crown_center).length
        ao = max(0.32, min(1.0, 0.30 + d_core * 1.48))
        h_k = max(0.0, min(1.0, (co.z - 0.44) / 0.54))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 13.5 + co.y * 11.2 + co.z * 8.7)
        shade_col = (0.16, 0.27, 0.14)
        mid_col   = (0.26, 0.41, 0.20)
        sun_col   = (0.39, 0.53, 0.25)
        c = lerp_rgb(shade_col, mid_col, ao * 0.62 + top_k * 0.38)
        c = lerp_rgb(c, sun_col, (h_k * 0.65 + top_k * 0.35) * ao * 0.80 + mottle * 0.09)
        return c

    mat_t = make_pbr_material("ZelkovaBark", (1, 1, 1, 1), roughness=0.92, metallic=0.0)
    mat_c = make_pbr_material("ZelkovaCanopy", (1, 1, 1, 1), roughness=0.86, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.36, "sky_bias": 0.28, "xy_stretch": 0.90},
    )


def build_ginkgo():
    """은행나무 (Ginkgo biloba): Iconic Seoul boulevard pyramidal-tiered warm golden-olive street tree."""
    rng = random.Random(4022)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Tall, straight furrowed boulevard trunk (z = -0.10 to 0.76)
    trunk_pts = [
        (0.000,  0.000, -0.10),
        (0.000,  0.000,  0.00),
        (0.002,  0.001,  0.14),
        (0.004, -0.002,  0.30),
        (0.002, -0.003,  0.48),
        (0.000,  0.002,  0.64),
        (-0.002, 0.001,  0.76),
    ]
    trunk_rads = [0.050, 0.042, 0.032, 0.026, 0.021, 0.015, 0.009]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=7, v_start=0.0, v_scale=4.2, root_flare=True)

    # 6 ascending whorled limbs (classic 45-deg upward Ginkgo boulevard branching)
    branch_specs = [
        (0.30,  0.32, 0.17, 0.48),
        (1.88,  0.35, 0.16, 0.51),
        (3.52,  0.33, 0.17, 0.49),
        (5.08,  0.36, 0.16, 0.52),
        (1.05,  0.51, 0.14, 0.67),
        (4.22,  0.53, 0.13, 0.69),
    ]
    for ang, z0, reach, z1 in branch_specs:
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (0.0, 0.0, z0),
            (reach * 0.48 * ca, reach * 0.48 * sa, z0 + (z1 - z0) * 0.54),
            (reach * ca, reach * sa, z1),
        ]
        add_branch_tube(bm_t, uv_t, pts, [0.014, 0.009, 0.005], sides=4, v_start=1.6, v_scale=4.0)

    # Stately slender pyramidal-tiered Seoul boulevard crown: 8 subdiv=2 + 2 subdiv=1 tufts (680 canopy tris)
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.64))

    # Tier 1: Upright lower boulevard tier (3 ascending lobes, z ~ 0.44..0.50, clean pedestrian clearance)
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0) + 0.18 + rng.uniform(-0.14, 0.14)
        dist = rng.uniform(0.11, 0.15)
        add_foliage_lobe(
            bm_c, uv_c, (math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.45, 0.50)),
            rx=rng.uniform(0.165, 0.19), ry=rng.uniform(0.155, 0.18), rz=rng.uniform(0.115, 0.135),
            yaw=ang, tilt_x=rng.uniform(-0.10, 0.10), tilt_y=rng.uniform(-0.10, 0.10),
            rng=rng, subdiv=2, flatten_bottom=0.62, wobble=0.13, tuft=0.075, dome_lift=0.09,
        )

    # Tier 2: Full mid-crown tier rotated 60 deg (3 lobes, z ~ 0.61..0.66)
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0) + 1.22 + rng.uniform(-0.13, 0.13)
        dist = rng.uniform(0.09, 0.12)
        add_foliage_lobe(
            bm_c, uv_c, (math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.61, 0.66)),
            rx=rng.uniform(0.155, 0.18), ry=rng.uniform(0.145, 0.17), rz=rng.uniform(0.125, 0.145),
            yaw=ang, tilt_x=rng.uniform(-0.09, 0.09), tilt_y=rng.uniform(-0.09, 0.09),
            rng=rng, subdiv=2, flatten_bottom=0.65, wobble=0.12, tuft=0.07, dome_lift=0.10,
        )

    # Tier 3: Narrowing upper-mid pyramidal tier (2 offset lobes, z ~ 0.77..0.82)
    upper_mid = [
        (( 0.065,  0.045, 0.77), 0.145, 0.135, 0.125),
        ((-0.065, -0.050, 0.81), 0.135, 0.130, 0.120),
    ]
    for (cx, cy, cz), rx, ry, rz in upper_mid:
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=rng.uniform(0, 6.28), tilt_x=rng.uniform(-0.08, 0.08), tilt_y=rng.uniform(-0.08, 0.08),
            rng=rng, subdiv=2, flatten_bottom=0.68, wobble=0.11, tuft=0.065, dome_lift=0.10,
        )

    # Tier 4: Soft irregular pyramidal crest (2 offset subdiv=1 tufts reaching z = 1.00)
    add_foliage_lobe(
        bm_c, uv_c, (0.018, -0.018, 0.90), rx=0.105, ry=0.098, rz=0.102,
        yaw=0.45, tilt_x=0.05, tilt_y=-0.04, rng=rng, subdiv=1, flatten_bottom=0.70, wobble=0.11, tuft=0.055,
    )
    add_foliage_lobe(
        bm_c, uv_c, (-0.022, 0.022, 0.955), rx=0.075, ry=0.070, rz=0.082,
        yaw=1.80, tilt_x=-0.04, tilt_y=0.05, rng=rng, subdiv=1, flatten_bottom=0.74, wobble=0.10, tuft=0.05,
    )

    max_z = max(v.co.z for v in bm_c.verts)
    if max_z > 0.1:
        scale_z = 1.0 / max_z
        for v in bm_c.verts:
            v.co.z *= scale_z
        for v in bm_t.verts:
            if v.co.z > 0.0:
                v.co.z *= scale_z
        crown_center.z *= scale_z

    def trunk_col(co, nrm):
        ao = 0.64 + 0.36 * max(0.0, min(1.0, (co.z + 0.04) / 0.30))
        return (0.70 * ao, 0.67 * ao, 0.62 * ao)

    def canopy_col(co, nrm):
        d_core = (co - crown_center).length
        ao = max(0.35, min(1.0, 0.32 + d_core * 1.65))
        h_k = max(0.0, min(1.0, (co.z - 0.36) / 0.62))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 14.0 - co.y * 12.0 + co.z * 10.0)
        # Authentic Seoul Ginkgo warm autumn-tinted olive/golden-green (natural desaturated)
        shade_col = (0.20, 0.27, 0.12)
        mid_col   = (0.35, 0.45, 0.18)
        sun_col   = (0.53, 0.57, 0.22)
        c = lerp_rgb(shade_col, mid_col, ao * 0.60 + top_k * 0.40)
        c = lerp_rgb(c, sun_col, (h_k * 0.62 + top_k * 0.38) * ao * 0.82 + mottle * 0.10)
        return c

    mat_t = make_pbr_material("GinkgoBark", (1, 1, 1, 1), roughness=0.92, metallic=0.0)
    mat_c = make_pbr_material("GinkgoCanopy", (1, 1, 1, 1), roughness=0.84, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.36, "sky_bias": 0.26, "xy_stretch": 1.15},
    )


def build_pine():
    """소나무 (Korean Red Pine, Pinus densiflora): S-curved reddish trunk & layered umbrella needle pads."""
    rng = random.Random(4023)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Graceful sculptural S-curved Korean red pine trunk (z = -0.10 to 0.85, 8-sided for smooth close-up)
    trunk_pts = [
        ( 0.000,  0.000, -0.10),
        ( 0.000,  0.000,  0.00),
        ( 0.018,  0.008,  0.14),
        ( 0.042,  0.016,  0.30),
        ( 0.032,  0.002,  0.46),
        ( 0.002, -0.014,  0.62),
        (-0.018, -0.008,  0.76),
        (-0.010,  0.006,  0.86),
    ]
    trunk_rads = [0.054, 0.045, 0.036, 0.030, 0.025, 0.020, 0.015, 0.009]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=8, v_start=0.0, v_scale=4.2, root_flare=True)

    # 5 gracefully curving boughs that terminate cleanly INSIDE the heart of their needle pads
    limb_specs = [
        (( 0.028,  0.000, 0.50), ( 0.13,  0.06, 0.53), ( 0.22,  0.09, 0.58)),
        (( 0.004, -0.012, 0.59), (-0.10, -0.11, 0.62), (-0.20, -0.17, 0.67)),
        ((-0.012, -0.010, 0.67), ( 0.05, -0.13, 0.70), ( 0.10, -0.21, 0.75)),
        ((-0.016, -0.004, 0.74), (-0.12,  0.08, 0.77), (-0.21,  0.14, 0.82)),
        ((-0.012,  0.004, 0.81), ( 0.07,  0.10, 0.85), ( 0.15,  0.14, 0.90)),
    ]
    for p0, p1, p2 in limb_specs:
        add_branch_tube(bm_t, uv_t, [p0, p1, p2], [0.017, 0.011, 0.005], sides=4, v_start=2.0, v_scale=4.0)

    # 8 subdiv=2 lush scalloped umbrella needle-pad clouds + 2 subdiv=1 upper accent tufts (680 canopy tris)
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.77))

    pad_specs_hi = [
        # (center, rx, ry, rz) — lush rounded horizontal pine needle cushions wrapping limb tips
        (( 0.23,  0.10, 0.61), 0.21, 0.18, 0.088),
        ((-0.21, -0.18, 0.70), 0.22, 0.19, 0.090),
        (( 0.12, -0.22, 0.78), 0.20, 0.18, 0.086),
        ((-0.22,  0.15, 0.84), 0.22, 0.19, 0.090),
        (( 0.16,  0.15, 0.91), 0.20, 0.18, 0.086),
        # Central layered umbrella crown pads
        (( 0.02, -0.04, 0.75), 0.21, 0.19, 0.088),
        ((-0.06,  0.05, 0.87), 0.23, 0.21, 0.092),
        (( 0.02, -0.01, 0.96), 0.23, 0.21, 0.084),
    ]
    for (cx, cy, cz), rx, ry, rz in pad_specs_hi:
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=rng.uniform(0, 6.28), tilt_x=rng.uniform(-0.06, 0.06), tilt_y=rng.uniform(-0.06, 0.06),
            rng=rng, subdiv=2, flatten_bottom=0.58, wobble=0.12, tuft=0.075, dome_lift=0.10,
        )

    # 2 upper crown accent needle tufts for organic broken silhouette at the apex
    pad_specs_lo = [
        (( 0.07, -0.07, 0.93), 0.15, 0.14, 0.068),
        ((-0.03,  0.03, 0.99), 0.14, 0.13, 0.060),
    ]
    for (cx, cy, cz), rx, ry, rz in pad_specs_lo:
        add_foliage_lobe(
            bm_c, uv_c, (cx, cy, cz), rx=rx, ry=ry, rz=rz,
            yaw=rng.uniform(0, 6.28), tilt_x=rng.uniform(-0.05, 0.05), tilt_y=rng.uniform(-0.05, 0.05),
            rng=rng, subdiv=1, flatten_bottom=0.58, wobble=0.10, tuft=0.06, dome_lift=0.08,
        )

    max_z = max(v.co.z for v in bm_c.verts)
    if max_z > 0.1:
        scale_z = 1.0 / max_z
        for v in bm_c.verts:
            v.co.z *= scale_z
        for v in bm_t.verts:
            if v.co.z > 0.0:
                v.co.z *= scale_z
        crown_center.z *= scale_z

    def trunk_col(co, nrm):
        # Korean Red Pine: dark furrowed lower bark transitioning smoothly to warm reddish-terracotta upper bark
        ao = 0.62 + 0.38 * max(0.0, min(1.0, (co.z + 0.04) / 0.28))
        red_k = max(0.0, min(1.0, (co.z - 0.16) / 0.44))
        base = lerp_rgb((0.52, 0.44, 0.38), (0.88, 0.54, 0.35), red_k)
        return (base[0] * ao, base[1] * ao, base[2] * ao)

    def canopy_col(co, nrm):
        # Soft translucent needle-pad shading (lifted cool forest underside — NEVER crushed black slabs)
        d_core = (co - crown_center).length
        ao = max(0.38, min(1.0, 0.36 + d_core * 1.42))
        h_k = max(0.0, min(1.0, (co.z - 0.54) / 0.46))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 16.0 + co.y * 14.5 + co.z * 11.0)
        shade_col = (0.15, 0.25, 0.16)
        mid_col   = (0.21, 0.36, 0.20)
        sun_col   = (0.33, 0.48, 0.26)
        c = lerp_rgb(shade_col, mid_col, ao * 0.58 + top_k * 0.42)
        c = lerp_rgb(c, sun_col, (h_k * 0.60 + top_k * 0.40) * ao * 0.78 + mottle * 0.09)
        return c

    mat_t = make_pbr_material("PineBark", (1, 1, 1, 1), roughness=0.90, metallic=0.0)
    mat_c = make_pbr_material("PineNeedles", (1, 1, 1, 1), roughness=0.89, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.40, "sky_bias": 0.32, "xy_stretch": 0.85},
    )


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
    for fname, builder in [
        ("tree-zelkova.glb", build_zelkova),
        ("tree-ginkgo.glb", build_ginkgo),
        ("tree-pine.glb", build_pine),
    ]:
        clear_scene()
        builder()
        export_glb(fname)


if __name__ == "__main__":
    main()
