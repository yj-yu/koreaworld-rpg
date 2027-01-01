"""
scripts/blender/gen_seoul_trees.py, Blender Headless Seoul Street & Park Tree Generator

Generates 3 illustrative, multi-layered natural Korean urban tree species as compact GLB models:
  1. public/models/tree-zelkova.glb (느티나무, broad multi-tier vase-crowned Seoul street/park tree)
  2. public/models/tree-ginkgo.glb  (은행나무, iconic Seoul boulevard pyramidal-tiered golden-olive tree)
  3. public/models/tree-pine.glb    (소나무, Korean red pine with S-curved reddish trunk & layered needle pads)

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
    # Open flutes meet below the terrain instead of ending in a flat circle.
    # Stagger the root shoulders so a slope reveals different lengths.
    if root_flare:
        sides = 12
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
            r_local = rad * (1.0 + .048 * math.sin(3*ang + 11*p.z) + .032 * math.cos(5*ang - 7*p.z))
            if root_flare:
                ridge = ((1 + math.cos(5*ang + .41)) * .5) ** 2
                collar = max(0., 1. - max(p.z, 0.) / .117)
                r_local *= 1. + collar * collar * (.09 + .93 * ridge)
            offset = (side_x * math.cos(ang) + side_y * math.sin(ang)) * r_local
            if root_flare and i == 1:
                offset.z += .006 * math.sin(3*ang + 1.4) - .004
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


def add_foliage_card(
    bm, uv_layer, center, width, height, yaw, pitch, roll,
    dome=0.18, droop=0.10, u_flip=False, v_flip=False,
):
    """
    Create a gently domed & drooping 2x2 quad (8-tri) botanical foliage spray card
    with crisp 0..1 UVs for alpha-tested leaf/needle cluster textures.
    """
    rot_m = (
        Matrix.Rotation(yaw, 3, 'Z')
        @ Matrix.Rotation(pitch, 3, 'X')
        @ Matrix.Rotation(roll, 3, 'Y')
    )
    c_vec = Vector(center)
    grid = []
    for iv in range(3):
        sv = iv - 1.0  # -1, 0, +1
        row = []
        for iu in range(3):
            su = iu - 1.0  # -1, 0, +1
            lx = su * width * 0.5
            ly = sv * height * 0.5
            lz = dome * width * (1.0 - 0.55 * (su * su) - 0.55 * (sv * sv)) - droop * height * (0.5 * sv * sv)
            # Each half curls away from a raised midrib. The slope and
            # twist depend on the branch orientation, not the camera.
            lz += width * (.082*su*sv*math.sin(yaw*3.+roll) - .079*abs(su) + .036*sv)
            lx += width * (.04*sv*math.sin(roll + pitch) - .06*su*sv)
            wp = c_vec + (rot_m @ Vector((lx, ly, lz)))
            u = (1.0 - iu * 0.5) if u_flip else (iu * 0.5)
            v = (1.0 - iv * 0.5) if v_flip else (iv * 0.5)
            row.append((bm.verts.new(wp), u, v))
        grid.append(row)

    for iv in range(2):
        for iu in range(2):
            v00, u00, w00 = grid[iv][iu]
            v10, u10, w10 = grid[iv][iu + 1]
            v11, u11, w11 = grid[iv + 1][iu + 1]
            v01, u01, w01 = grid[iv + 1][iu]
            try:
                f = bm.faces.new((v00, v10, v11, v01))
                f.smooth = True
                for loop, uv in zip(f.loops, ((u00, w00), (u10, w10), (u11, w11), (u01, w01))):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass


def add_broadleaf_cluster(bm, uv_layer, center, crown_center, size_w, size_h, rng):
    """Place 3 intersecting curved leaf-spray cards oriented organically outward from crown center."""
    c = Vector(center)
    out = c - crown_center
    out_yaw = math.atan2(out.y, out.x) if (out.x * out.x + out.y * out.y) > 1e-5 else rng.uniform(0.0, 6.28)
    # 1) Upper/outer domed canopy umbrella spray
    add_foliage_card(
        bm, uv_layer,
        (c.x, c.y, c.z + size_h * 0.14),
        width=size_w * 1.06, height=size_h * 0.96,
        yaw=out_yaw + rng.uniform(-0.45, 0.45),
        pitch=rng.uniform(0.18, 0.44),
        roll=rng.uniform(-0.26, 0.26),
        dome=0.22, droop=0.12,
        u_flip=(rng.random() < 0.5), v_flip=False,
    )
    # 2) Diagonal crossed spray card A (fills side & underside silhouette with airy gaps)
    yaw_a = out_yaw + rng.uniform(0.55, 1.35)
    add_foliage_card(
        bm, uv_layer,
        (c.x + rng.uniform(-0.025, 0.025), c.y + rng.uniform(-0.025, 0.025), c.z - size_h * 0.03),
        width=size_w * 0.96, height=size_h * 0.90,
        yaw=yaw_a,
        pitch=rng.uniform(0.76, 1.18),
        roll=rng.uniform(-0.32, 0.32),
        dome=0.16, droop=0.08,
        u_flip=(rng.random() < 0.5), v_flip=(rng.random() < 0.3),
    )
    # 3) Counter-angled crossed spray card B (~85-115 deg from A so volume never collapses edge-on)
    add_foliage_card(
        bm, uv_layer,
        (c.x + rng.uniform(-0.025, 0.025), c.y + rng.uniform(-0.025, 0.025), c.z + size_h * 0.02),
        width=size_w * 0.92, height=size_h * 0.88,
        yaw=yaw_a + rng.uniform(1.35, 1.95),
        pitch=rng.uniform(0.68, 1.12),
        roll=rng.uniform(-0.30, 0.30),
        dome=0.16, droop=0.08,
        u_flip=(rng.random() < 0.5), v_flip=(rng.random() < 0.3),
    )


def add_pine_pad_cluster(bm, uv_layer, center, pad_w, pad_h, rng, extra_tuft=False):
    """
    Build a layered Korean Red Pine umbrella needle pad from 4-5 intersecting domed needle-tuft cards:
    broad flat-bottomed umbrella rosettes on top + pitched perimeter needle tufts for eye-level fullness.
    """
    c = Vector(center)
    base_yaw = rng.uniform(0.0, 6.28)
    # Offset two narrow sprays towards opposite sides of the pad.
    # Broad, level sheets produced a triangular roof when seen from below.
    for k in (-1, 1):
        yaw = base_yaw + (0. if k < 0 else 1.05 + rng.uniform(-.2, .2))
        offset = k * pad_w * .115
        add_foliage_card(
            bm, uv_layer,
            (c.x + offset * math.cos(base_yaw), c.y + offset * math.sin(base_yaw),
             c.z + pad_h * (.08 + k*.075)),
            width=pad_w * .87, height=pad_w * .71,
            yaw=yaw, pitch=k*rng.uniform(.31, .55), roll=rng.uniform(-.26, .26),
            dome=.082, droop=.046, u_flip=rng.random() < .5, v_flip=rng.random() < .5,
        )
    # 3 & 4) Two crossed pitched needle-tuft cards so upward eye-level views show feathery pine volume
    for k in range(2):
        ang = base_yaw + k * 1.57 + rng.uniform(-0.28, 0.28)
        add_foliage_card(
            bm, uv_layer,
            (c.x + math.cos(ang) * pad_w * 0.08, c.y + math.sin(ang) * pad_w * 0.08, c.z + pad_h * 0.04),
            width=pad_w * 1.02, height=pad_h * 1.44,
            yaw=ang,
            pitch=rng.uniform(0.62, 0.96),
            roll=rng.uniform(-0.24, 0.24),
            dome=0.15, droop=0.06,
            u_flip=(rng.random() < 0.5), v_flip=(rng.random() < 0.5),
        )
    if extra_tuft:
        ang = base_yaw + 2.35 + rng.uniform(-0.3, 0.3)
        add_foliage_card(
            bm, uv_layer,
            (c.x + math.cos(ang) * pad_w * 0.10, c.y + math.sin(ang) * pad_w * 0.10, c.z + pad_h * 0.14),
            width=pad_w * 0.82, height=pad_h * 1.25,
            yaw=ang,
            pitch=rng.uniform(0.48, 0.82),
            roll=rng.uniform(-0.22, 0.22),
            dome=0.16, droop=0.06,
            u_flip=(rng.random() < 0.5), v_flip=(rng.random() < 0.5),
        )


def apply_puffed_foliage_normals(mesh, crown_center, local_weight=0.18, sky_bias=0.32, xy_stretch=1.0):
    """
    Blend card normals strongly toward an outward radial crown normal + upward sky-scatter bias.
    Eliminates harsh dark seams across intersecting double-sided foliage cards so the canopy
    shades as one cohesive, sunlit botanical volume with natural dappled leaf relief.
    """
    mesh.update()
    vert_normals = []
    for v in mesh.vertices:
        geo_n = v.normal.copy()
        d = v.co - crown_center
        d.x *= xy_stretch
        d.y *= xy_stretch
        d.z += 0.06
        if d.length > 1e-5:
            crown_n = d.normalized()
        else:
            crown_n = Vector((0.0, 0.0, 1.0))
        crown_n = (crown_n + Vector((0.0, 0.0, sky_bias))).normalized()
        # Keep local card normal aligned with outward hemisphere so back-facing cards stay smooth
        if geo_n.dot(crown_n) < 0.0:
            geo_n = -geo_n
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
            local_weight=puff_cfg.get("local_weight", 0.18),
            sky_bias=puff_cfg.get("sky_bias", 0.32),
            xy_stretch=puff_cfg.get("xy_stretch", 1.0),
        )
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    apply_vertex_colors(obj, color_fn, custom_normals=custom_normals)
    return obj


def apply_root_collar_ao(co, base_rgb):
    """Deepen root-collar contact AO + subtle damp forest soil/moss darkening across z = 0.0..0.14."""
    t = max(0.0, min(1.0, co.z / 0.14))
    sm = t * t * (3.0 - 2.0 * t)
    collar_ao = 0.72 + 0.28 * sm
    lower_ao = 0.86 + 0.14 * max(0.0, min(1.0, (co.z - 0.10) / 0.24))
    moss_k = (1.0 - sm) * 0.19
    c = lerp_rgb(base_rgb, (0.16, 0.19, 0.12), moss_k)
    s = collar_ao * lower_ao
    return (c[0] * s, c[1] * s, c[2] * s)


def fork(bm, uv, joint, end, side, up):
    """Continue a scaffold into a lateral limb with a fine return fork."""
    a, b = Vector(joint), Vector(end)
    axis = b - a
    cross = Vector((-axis.y, axis.x, 0.)).normalized() * side
    base = a.lerp(b, .37)
    elbow = base + axis * .32 + cross * .56 + Vector((0., 0., up*.28))
    tip = elbow + axis * .14 + cross * .44 + Vector((0., 0., up*.72))
    add_branch_tube(bm, uv, [base, elbow, tip], [.0061, .0034, .0012], 3, 1.41)
    add_branch_tube(bm, uv, [elbow, elbow + axis*.38 - cross*.19], [.003, .0009], 3, 1.93)


def finish_tree(trunk, canopy, atlas_half=None):
    # Bake the previous runtime taper before calculating vertex normals.
    # All branches, including the fork joints, follow the same deformation.
    for v in trunk.verts:
        t = max(0., min(1., (v.co.z - .12) / .43))
        scale = .5 + .38 * t*t*(3. - 2.*t)
        # Break up the even spoke pattern while retaining joined rings.
        scale *= 1. + .09*math.sin(v.co.z*29 + v.co.x*12 + v.co.y*24)*t
        v.co.x *= scale
        v.co.y *= scale
    if atlas_half is not None:
        # Different UV panels, still one shared instanced broadleaf material.
        layer = canopy.loops.layers.uv.active
        for face in canopy.faces:
            for loop in face.loops:
                uv = loop[layer].uv
                uv.x = (atlas_half + .01 + .98 * uv.x) * .5


def build_zelkova():
    """느티나무 (Zelkova serrata): Broad multi-tier vase-crowned Seoul street & park tree with botanical foliage cards."""
    rng = random.Random(4021)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Root-flared sinuous main trunk (z = -0.10 to 0.42, extra collar ring at 0.055 for smooth root AO)
    trunk_pts = [
        (0.000,  0.000, -0.10),
        (0.000,  0.000,  0.00),
        (0.002, -0.001,  0.055),
        (0.005, -0.003,  0.14),
        (0.008, -0.004,  0.23),
        (0.006,  0.003,  0.32),
        (0.001,  0.004,  0.42),
    ]
    trunk_rads = [0.058, 0.048, 0.041, 0.035, 0.031, 0.028, 0.023]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=7, v_start=0.0, v_scale=4.0, root_flare=True)

    # 5 iconic V-forked spreading scaffold limbs + 5 upper sub-twigs visible through airy foliage gaps
    primary_specs = [
        (0.18, 0.28, 0.66, 0.35),
        (1.46, 0.30, 0.70, 0.37),
        (2.72, 0.29, 0.65, 0.34),
        (3.98, 0.27, 0.69, 0.38),
        (5.24, 0.26, 0.64, 0.36),
    ]
    for idx, (ang, reach, top_z, start_z) in enumerate(primary_specs):
        ca, sa = math.cos(ang), math.sin(ang)
        mid_pt = (0.16 * ca, 0.16 * sa, start_z + 0.18)
        pts = [
            (0.004 * ca, 0.004 * sa, start_z),
            (0.08 * ca,  0.08 * sa,  start_z + 0.10),
            mid_pt,
            (reach * ca, reach * sa, top_z),
        ]
        rads = [0.020, 0.015, 0.010, 0.004]
        add_branch_tube(bm_t, uv_t, pts, rads, sides=4, v_start=1.8+.31*idx, v_scale=4.0)
        fork(bm_t, uv_t, pts[1], pts[2], -.083 if idx % 2 == 0 else .096, .033 + .009*idx)
        # Follow the second tier of leaf clusters. A straight continuation
        # past that tier exposes a ring of blunt tips above the leaves.
        fang = .58 + idx * (2 * math.pi / 5)
        tip = Vector((.218 * math.cos(fang), .218 * math.sin(fang), .734 + .018 * math.sin(idx*2)))
        elbow = Vector(mid_pt).lerp(tip, .54)
        elbow += Vector((-.022 * sa, .022 * ca, -.016))
        add_branch_tube(bm_t, uv_t, [mid_pt, elbow, tip], [.009, .0049, .0012],
                        sides=4, v_start=2.8, v_scale=4.0)

    # Broad stately multi-tier vase crown: 15 botanical leaf-spray clusters (45 cards) + 3 core cards = 48 cards (384 tris)
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.68))

    # Tier 1: Wide billowing vase skirt (6 clusters around limb tips, z = 0.54..0.61)
    for k in range(6):
        ang = k * (2.0 * math.pi / 6.0) + 0.20 + rng.uniform(-0.16, 0.16)
        dist = rng.uniform(0.22, 0.29)
        cz = rng.uniform(0.54, 0.61)
        add_broadleaf_cluster(
            bm_c, uv_c,
            (math.cos(ang) * dist, math.sin(ang) * dist, cz),
            crown_center,
            size_w=rng.uniform(0.35, 0.42), size_h=rng.uniform(0.28, 0.34), rng=rng,
        )

    # Tier 2: Full wide mid-crown dome (5 clusters, z = 0.70..0.77)
    for k in range(5):
        ang = k * (2.0 * math.pi / 5.0) + 0.58 + rng.uniform(-0.16, 0.16)
        dist = rng.uniform(0.15, 0.22)
        cz = rng.uniform(0.70, 0.77)
        add_broadleaf_cluster(
            bm_c, uv_c,
            (math.cos(ang) * dist, math.sin(ang) * dist, cz),
            crown_center,
            size_w=rng.uniform(0.34, 0.41), size_h=rng.uniform(0.29, 0.35), rng=rng,
        )

    # Tier 3: Sunlit asymmetric upper crown dome (4 clusters reaching z = 1.00)
    upper_centers = [
        ( 0.10,  0.07, 0.84, 0.33, 0.28),
        (-0.11,  0.05, 0.85, 0.32, 0.27),
        ( 0.02, -0.11, 0.84, 0.32, 0.27),
        (-0.02,  0.01, 0.91, 0.30, 0.24),
    ]
    for cx, cy, cz, sw, sh in upper_centers:
        add_broadleaf_cluster(bm_c, uv_c, (cx, cy, cz), crown_center, sw, sh, rng)

    # Core interior depth cards (prevents hollow center while preserving sky peeks around outer rim)
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0) + 0.3
        add_foliage_card(
            bm_c, uv_c, (0.0, 0.0, 0.67 + k * 0.04),
            width=0.34, height=0.28, yaw=ang, pitch=0.78, roll=0.12,
            dome=0.14, droop=0.06, u_flip=(k % 2 == 1),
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

    finish_tree(bm_t, bm_c, 0)

    def trunk_col(co, nrm):
        c = apply_root_collar_ao(co, (0.74, 0.69, 0.62))
        crotch_ao = 1.0 - 0.16 * max(0.0, min(1.0, (co.z - 0.34) / 0.26))
        return (c[0] * crotch_ao, c[1] * crotch_ao, c[2] * crotch_ao)

    def canopy_col(co, nrm):
        # Inner-crown botanical AO vs warm sunlit outer/upper leaf tips (natural desaturated Korean green)
        d_core = (co - crown_center).length
        ao = max(0.36, min(1.0, 0.32 + d_core * 1.45))
        h_k = max(0.0, min(1.0, (co.z - 0.42) / 0.56))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 13.5 + co.y * 11.2 + co.z * 8.7)
        shade_col = (0.18, 0.27, 0.14)
        mid_col   = (0.29, 0.42, 0.20)
        sun_col   = (0.42, 0.53, 0.25)
        c = lerp_rgb(shade_col, mid_col, ao * 0.60 + top_k * 0.40)
        c = lerp_rgb(c, sun_col, (h_k * 0.64 + top_k * 0.36) * ao * 0.80 + mottle * 0.09)
        return c

    mat_t = make_pbr_material("ZelkovaBark", (1, 1, 1, 1), roughness=0.92, metallic=0.0)
    mat_c = make_pbr_material("ZelkovaCanopy", (1, 1, 1, 1), roughness=0.80, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.31, "sky_bias": 0.32, "xy_stretch": 0.90},
    )


def build_ginkgo():
    """은행나무 (Ginkgo biloba): Iconic Seoul boulevard pyramidal-tiered olive-gold tree with foliage cards."""
    rng = random.Random(4022)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Tall, straight furrowed boulevard trunk (z = -0.10 to 0.78, extra collar ring at 0.055)
    trunk_pts = [
        (0.000,  0.000, -0.10),
        (0.000,  0.000,  0.00),
        (0.001,  0.000,  0.055),
        (0.002,  0.001,  0.14),
        (0.004, -0.002,  0.30),
        (0.002, -0.003,  0.48),
        (0.000,  0.002,  0.64),
        (-0.002, 0.001,  0.78),
    ]
    trunk_rads = [0.052, 0.043, 0.036, 0.031, 0.026, 0.021, 0.015, 0.008]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=7, v_start=0.0, v_scale=4.2, root_flare=True)

    # 6 ascending whorled limbs (classic 45-deg upward Ginkgo boulevard branching)
    branch_specs = [
        (0.30,  0.32, 0.18, 0.49),
        (1.88,  0.35, 0.17, 0.52),
        (3.52,  0.33, 0.18, 0.50),
        (5.08,  0.36, 0.17, 0.53),
        (1.05,  0.51, 0.15, 0.68),
        (4.22,  0.53, 0.14, 0.70),
    ]
    for idx, (ang, z0, reach, z1) in enumerate(branch_specs):
        ca, sa = math.cos(ang), math.sin(ang)
        pts = [
            (0.0, 0.0, z0),
            (reach * 0.48 * ca, reach * 0.48 * sa, z0 + (z1 - z0) * 0.54),
            (reach * ca, reach * sa, z1),
        ]
        add_branch_tube(bm_t, uv_t, pts, [0.014, 0.009, 0.004], sides=4, v_start=1.6+.39*idx, v_scale=4.0)

        fork(bm_t, uv_t, pts[1], pts[2], .067 if idx % 2 else -.055, .06)

    # Stately slender pyramidal-tiered Seoul boulevard crown: 14 clusters (42 cards) + 2 core cards = 44 cards (352 tris)
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.64))

    # Tier 1: Upright lower boulevard tier (4 clusters, z ~ 0.45..0.52)
    for k in range(4):
        ang = k * (2.0 * math.pi / 4.0) + 0.25 + rng.uniform(-0.15, 0.15)
        dist = rng.uniform(0.13, 0.18)
        add_broadleaf_cluster(
            bm_c, uv_c,
            (math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.45, 0.52)),
            crown_center,
            size_w=rng.uniform(0.28, 0.33), size_h=rng.uniform(0.24, 0.29), rng=rng,
        )

    # Tier 2: Full mid-crown tier rotated 45 deg (4 clusters, z ~ 0.60..0.67)
    for k in range(4):
        ang = k * (2.0 * math.pi / 4.0) + 1.02 + rng.uniform(-0.15, 0.15)
        dist = rng.uniform(0.10, 0.15)
        add_broadleaf_cluster(
            bm_c, uv_c,
            (math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.60, 0.67)),
            crown_center,
            size_w=rng.uniform(0.26, 0.31), size_h=rng.uniform(0.23, 0.28), rng=rng,
        )

    # Tier 3: Narrowing upper-mid pyramidal tier (3 clusters, z ~ 0.74..0.81)
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0) + 0.45 + rng.uniform(-0.15, 0.15)
        dist = rng.uniform(0.06, 0.10)
        add_broadleaf_cluster(
            bm_c, uv_c,
            (math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.74, 0.81)),
            crown_center,
            size_w=rng.uniform(0.22, 0.26), size_h=rng.uniform(0.21, 0.25), rng=rng,
        )

    # Tier 4: Irregular pyramidal crest reaching z = 1.00 (3 compact clusters)
    crest_specs = [
        (( 0.03, -0.02, 0.87), 0.19, 0.19),
        ((-0.03,  0.03, 0.92), 0.16, 0.16),
        (( 0.00,  0.00, 0.96), 0.13, 0.13),
    ]
    for center, sw, sh in crest_specs:
        add_broadleaf_cluster(bm_c, uv_c, center, crown_center, sw, sh, rng)

    for k in range(2):
        add_foliage_card(
            bm_c, uv_c, (0.0, 0.0, 0.58 + k * 0.12),
            width=0.26, height=0.24, yaw=k * 1.57 + 0.4, pitch=0.82, roll=0.1,
            dome=0.14, droop=0.06, u_flip=(k == 1),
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

    finish_tree(bm_t, bm_c, 1)

    def trunk_col(co, nrm):
        return apply_root_collar_ao(co, (0.70, 0.67, 0.62))

    def canopy_col(co, nrm):
        d_core = (co - crown_center).length
        ao = max(0.38, min(1.0, 0.34 + d_core * 1.60))
        h_k = max(0.0, min(1.0, (co.z - 0.36) / 0.62))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 14.0 - co.y * 12.0 + co.z * 10.0)
        # Authentic Seoul Ginkgo warm olive/golden-green (natural desaturated)
        shade_col = (0.21, 0.28, 0.13)
        mid_col   = (0.36, 0.45, 0.19)
        sun_col   = (0.52, 0.55, 0.23)
        c = lerp_rgb(shade_col, mid_col, ao * 0.60 + top_k * 0.40)
        c = lerp_rgb(c, sun_col, (h_k * 0.60 + top_k * 0.40) * ao * 0.80 + mottle * 0.10)
        return c

    mat_t = make_pbr_material("GinkgoBark", (1, 1, 1, 1), roughness=0.92, metallic=0.0)
    mat_c = make_pbr_material("GinkgoCanopy", (1, 1, 1, 1), roughness=0.78, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.31, "sky_bias": 0.30, "xy_stretch": 1.15},
    )


def build_pine():
    """소나무 (Korean Red Pine, Pinus densiflora): S-curved reddish trunk & layered umbrella needle-tuft cards."""
    rng = random.Random(4023)
    bm_t = bmesh.new()
    uv_t = bm_t.loops.layers.uv.new("UVMap")

    # Graceful sculptural S-curved Korean red pine trunk (z = -0.10 to 0.86, extra collar ring at 0.055)
    trunk_pts = [
        ( 0.000,  0.000, -0.10),
        ( 0.000,  0.000,  0.00),
        ( 0.007,  0.003,  0.055),
        ( 0.018,  0.008,  0.14),
        ( 0.042,  0.016,  0.30),
        ( 0.032,  0.002,  0.46),
        ( 0.002, -0.014,  0.62),
        (-0.018, -0.008,  0.76),
        (-0.010,  0.006,  0.86),
    ]
    trunk_rads = [0.056, 0.046, 0.040, 0.035, 0.030, 0.025, 0.020, 0.015, 0.008]
    add_branch_tube(bm_t, uv_t, trunk_pts, trunk_rads, sides=8, v_start=0.0, v_scale=4.2, root_flare=True)

    # 5 gracefully curving boughs + 3 secondary forked shoots tucked into layered needle pads
    limb_specs = [
        (( 0.028,  0.000, 0.50), ( 0.13,  0.06, 0.53), ( 0.21,  0.09, 0.59)),
        (( 0.004, -0.012, 0.59), (-0.10, -0.11, 0.62), (-0.19, -0.16, 0.68)),
        ((-0.012, -0.010, 0.67), ( 0.05, -0.13, 0.70), ( 0.10, -0.20, 0.76)),
        ((-0.016, -0.004, 0.74), (-0.12,  0.08, 0.77), (-0.20,  0.13, 0.83)),
        ((-0.012,  0.004, 0.81), ( 0.07,  0.10, 0.85), ( 0.14,  0.13, 0.90)),
    ]
    for idx, (p0, p1, p2) in enumerate(limb_specs):
        # Raise the last shoot into the pad rather than ending in a blunt
        # right angle underneath it. Vary the elbow for the lower whorls.
        knee = Vector(p1).lerp(Vector(p2), .52)
        knee.z -= .014 + .004 * (idx % 2)
        add_branch_tube(bm_t, uv_t, [p0, p1, knee, p2], [.014, .008, .0042, .0015],
                        sides=4, v_start=2.+.23*idx, v_scale=4.)
        if idx < 4:
            fork(bm_t, uv_t, p1, p2, .078 if idx % 2 else -.064, .024)
        if idx < 3:
            # Secondary pine bough shoot nestled naturally inside lower needle clusters
            s_dir = Vector((p2[0] - p1[0], p2[1] - p1[1], 0.0))
            s_side = Vector((-s_dir.y, s_dir.x, 0.0)) * (0.68 if idx % 2 == 0 else -0.68)
            sp2 = (p1[0] + s_dir.x * 0.42 + s_side.x, p1[1] + s_dir.y * 0.42 + s_side.y, p2[2] + 0.02)
            add_branch_tube(bm_t, uv_t, [p1, sp2], [0.009, 0.004], sides=4, v_start=2.8, v_scale=4.0)

    # 10 layered umbrella pine needle-pad clusters + nestled lower bough-fork needle tufts
    bm_c = bmesh.new()
    uv_c = bm_c.loops.layers.uv.new("UVMap")
    crown_center = Vector((0.0, 0.0, 0.76))

    pad_specs = [
        # (center, pad_w, pad_h, extra_tuft), fuller lower pads wrapping bough tips & forks
        (( 0.20,  0.09, 0.59), 0.39, 0.17, True),
        ((-0.18, -0.16, 0.68), 0.40, 0.17, True),
        (( 0.10, -0.20, 0.76), 0.38, 0.16, True),
        ((-0.20,  0.14, 0.83), 0.38, 0.16, True),
        (( 0.15,  0.14, 0.90), 0.35, 0.14, False),
        # Central & upper layered umbrella crown pads
        (( 0.02, -0.04, 0.73), 0.37, 0.16, False),
        ((-0.07,  0.05, 0.86), 0.38, 0.15, True),
        (( 0.08, -0.06, 0.91), 0.30, 0.13, False),
        (( 0.01, -0.01, 0.95), 0.35, 0.14, True),
        ((-0.03,  0.03, 0.98), 0.25, 0.11, False),
    ]
    for (cx, cy, cz), pw, ph, extra in pad_specs:
        add_pine_pad_cluster(bm_c, uv_c, (cx, cy, cz), pw, ph, rng, extra_tuft=extra)

    # Lower bough-fork nestled needle tufts (2 crossed cards per primary fork so limbs emerge softly into foliage)
    for idx in range(4):
        p0, p1, p2 = limb_specs[idx]
        fx = p1[0] * 0.75 + p2[0] * 0.25
        fy = p1[1] * 0.75 + p2[1] * 0.25
        fz = p1[2] + 0.02
        byaw = math.atan2(p2[1] - p0[1], p2[0] - p0[0])
        for k in range(2):
            add_foliage_card(
                bm_c, uv_c,
                (fx + rng.uniform(-0.02, 0.02), fy + rng.uniform(-0.02, 0.02), fz + k * 0.02),
                width=0.28, height=0.22,
                yaw=byaw + (0.65 if k == 0 else -0.75),
                pitch=rng.uniform(0.38, 0.72),
                roll=rng.uniform(-0.22, 0.22),
                dome=0.16, droop=0.08,
                u_flip=(rng.random() < 0.5), v_flip=(rng.random() < 0.5),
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

    finish_tree(bm_t, bm_c, None)

    def trunk_col(co, nrm):
        # Korean Red Pine: moss-grounded root collar -> dark furrowed lower bark -> warm reddish-terracotta upper bark
        red_k = max(0.0, min(1.0, (co.z - 0.16) / 0.44))
        base = lerp_rgb((0.54, 0.48, 0.415), (0.756, 0.574, 0.455), red_k)
        return apply_root_collar_ao(co, base)

    def canopy_col(co, nrm):
        # Natural deep Korean mountain pine needle tones (lifted cool forest underside, sunlit outer tufts)
        d_core = (co - crown_center).length
        ao = max(0.38, min(1.0, 0.34 + d_core * 1.40))
        h_k = max(0.0, min(1.0, (co.z - 0.52) / 0.48))
        top_k = max(0.0, min(1.0, nrm.z * 0.5 + 0.5))
        mottle = 0.5 + 0.5 * math.sin(co.x * 16.0 + co.y * 14.5 + co.z * 11.0)
        shade_col = (0.14, 0.24, 0.15)
        mid_col   = (0.22, 0.36, 0.19)
        sun_col   = (0.34, 0.47, 0.25)
        c = lerp_rgb(shade_col, mid_col, ao * 0.58 + top_k * 0.42)
        c = lerp_rgb(c, sun_col, (h_k * 0.60 + top_k * 0.40) * ao * 0.78 + mottle * 0.09)
        return c

    mat_t = make_pbr_material("PineBark", (1, 1, 1, 1), roughness=0.90, metallic=0.0)
    mat_c = make_pbr_material("PineNeedles", (1, 1, 1, 1), roughness=0.84, metallic=0.0)
    finalize_mesh_obj("Trunk", bm_t, mat_t, trunk_col)
    finalize_mesh_obj(
        "Canopy", bm_c, mat_c, canopy_col,
        puff_cfg={"center": crown_center, "local_weight": 0.31, "sky_bias": 0.34, "xy_stretch": 0.85},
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
