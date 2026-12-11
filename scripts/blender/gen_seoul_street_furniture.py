"""
scripts/blender/gen_seoul_street_furniture.py, Blender 4.0.2 Headless Seoul Street Furniture & Ddareungi Pack (Push 11: R04 + R06)

Generates 4 crisp, pedestrian-eye-level (1.65m) Seoul street-furniture & public-bike GLB assets
(1:1 meters, Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/seoul-bollard-fence.glb, 3m Seoul Design pedestrian safety railing + twin granite/elastic bollards (< 25 KB, < 450 tris)
  2. public/models/seoul-hydrant.glb, Korean crimson curbside pillar fire hydrant with brass/silver nozzles (< 22 KB, < 450 tris)
  3. public/models/seoul-tree-grate.glb, 1.44m cast-iron & granite Seoul street-tree protective grate (< 18 KB, < 260 tris)
  4. public/models/ddareungi-station.glb, 5.2m Seoul Ddareungi bike rental station + kiosk + 3 docked green/white bikes (< 38 KB, < 750 tris)

Conventions:
  - Single merged mesh 'Asset' per GLB (1 InstancedMesh Draw Call per type)
  - Local Z=0 = sidewalk top surface; burial skirts extend to Z=-0.20m..-0.30m (zero floating on slopes)
  - Length along Blender X (parallel to road); front (road-facing) is Blender -Y (= Three.js +Z)
  - Vertex colors (linear COLOR_0) calibrated for rooftop-props.js shader:
      * Hydrant crimson linear (c.r - max(c.g,c.b) < 0.56 < 0.60): ZERO accidental red beacon glow
      * Ddareungi emerald linear (c.g - max(c.r,c.b) < 0.36 < 0.50): ZERO accidental green beacon glow
      * Reflective silver-white bands (sRGB 0.96, 0.97, 0.99 -> lin > 0.89 at Z=0.45..0.95): night glint rM
      * Ddareungi kiosk LCD screen (sRGB 0.62, 0.95, 0.86 at Z=1.05..1.74): soft emerald-cyan night glow kM

Usage:
  /usr/bin/blender --background --python scripts/blender/gen_seoul_street_furniture.py
  Append `-- --illustrative-gray-fence-collars` to export only the unplaced fence variant.
  Append `-- --illustrative-fence-base-fasteners` to export the unplaced bolted-base variant.
  Append `-- --illustrative-fence-chamfered-plates` to export the unplaced base-plate study.
  Append `-- --illustrative-fence-eased-upper-rail` to export the unplaced upper-rail study.
  Append `-- --illustrative-fence-powder-coat` to export the unplaced coated-frame study.
  Append `-- --illustrative-fence-satin-handrail` to export the coated frame with separate stainless trim.
  Append `-- --illustrative-fence-low-profile-trim` to export the inset stainless trim study.
  Append `-- --illustrative-fence-rounded-bollard-caps` to export the unplaced rounded-cap variant.
  Append `-- --illustrative-fence-rounded-base-collars` to export the unplaced base-collar variant.
  Append `-- --illustrative-fence-flush-bands` to export the unplaced fitted-band variant.
  Append `-- --illustrative-fence-twin-bands` to export the unplaced contrast study.
  Append `-- --illustrative-fence-satin-strip` to export the unplaced satin strip variant.
  Append `-- --illustrative-hydrant-cap-tethers` to export the unplaced tethered-cap variant.
  Append `-- --illustrative-hydrant-satin-enamel` to export the unplaced painted-shell finish study.
  Append `-- --illustrative-hydrant-varied-enamel` to export the unplaced roughness-map study.
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix
from mathutils.noise import noise_vector, seed_set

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


def make_box(sx, sy, sz, pos, rot=None, drop_bottom=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if drop_bottom:
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bot = [f for f in bm.faces if f.normal.z < -0.9]
        if bot:
            bmesh.ops.delete(bm, geom=bot, context='FACES_ONLY')
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_cyl(r_bot, r_top, depth, segs, pos, rot=None, cap=True, cap_bot=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=r_top, depth=depth,
    )
    if cap and not cap_bot:
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bot = [f for f in bm.faces if f.normal.z < -0.9]
        if bot:
            bmesh.ops.delete(bm, geom=bot, context='FACES_ONLY')
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_strut(p0, p1, radius, segs=4, cap=False):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_cyl(radius, radius, L, segs, mid, rot=q.to_matrix(), cap=cap)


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


def make_quad_xy(x0, x1, y0, y1, z):
    """Single-sided upward quad on constant-Z plane facing +Z."""
    bm = bmesh.new()
    v0 = bm.verts.new((x0, y0, z))
    v1 = bm.verts.new((x1, y0, z))
    v2 = bm.verts.new((x1, y1, z))
    v3 = bm.verts.new((x0, y1, z))
    f = bm.faces.new((v0, v1, v2, v3))
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
    return bm


def make_open_ring_x(profile, segs, pos, rbm, phase=0.0):
    """Closed-loop strip along a circular wheel in the local Y-Z plane (axle along X).
    profile = list of (x_off, radius) pairs defining consecutive open strips (p[k] -> p[k+1]).
    """
    bm = bmesh.new()
    rings = []
    for px_off, rad in profile:
        ring = []
        for i in range(segs):
            a = phase + (2.0 * math.pi * i) / segs
            v = Vector((px_off, math.cos(a) * rad, math.sin(a) * rad))
            ring.append(bm.verts.new(v))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    xf = Matrix.Translation(Vector(pos)) @ rbm.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bm.normal_update()
    return bm


def make_spoke_blade_x(radius, half_w, angle, tilt, pos, rbm):
    """Two-sided tilted thin metallic diameter spoke spanning -radius..+radius in Y-Z plane (4 tris)."""
    bm = bmesh.new()
    ca, sa = math.cos(angle), math.sin(angle)
    ct, st = math.cos(tilt), math.sin(tilt)
    # Direction along spoke in Y-Z: (0, ca, sa); perpendicular in Y-Z: (0, -sa, ca)
    dy, dz = ca * radius, sa * radius
    ox = st * half_w
    oy = -sa * ct * half_w
    oz = ca * ct * half_w
    # Front and back faces slightly separated by 0.001m along normal for clean double-sided lighting
    nx, ny, nz = ct * 0.0008, sa * st * 0.0008, -ca * st * 0.0008
    for sgn in (1.0, -1.0):
        v0 = bm.verts.new((sgn * nx - ox, -dy + sgn * ny - oy, -dz + sgn * nz - oz))
        v1 = bm.verts.new((sgn * nx + ox, -dy + sgn * ny + oy, -dz + sgn * nz + oz))
        v2 = bm.verts.new((sgn * nx + ox,  dy + sgn * ny + oy,  dz + sgn * nz + oz))
        v3 = bm.verts.new((sgn * nx - ox,  dy + sgn * ny - oy,  dz + sgn * nz - oz))
        f = bm.faces.new((v0, v1, v2, v3) if sgn > 0 else (v0, v3, v2, v1))
        f.normal_update()
    xf = Matrix.Translation(Vector(pos)) @ rbm.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bm.normal_update()
    return bm


def make_hub_x(radius, half_x, pos, rbm):
    """Compact 6-tri triangular-bipyramid central wheel hub along X."""
    bm = bmesh.new()
    vL = bm.verts.new((-half_x, 0.0, 0.0))
    vR = bm.verts.new(( half_x, 0.0, 0.0))
    ring = [bm.verts.new((0.0, math.cos(2.0 * math.pi * i / 3.0) * radius, math.sin(2.0 * math.pi * i / 3.0) * radius)) for i in range(3)]
    for i in range(3):
        ni = (i + 1) % 3
        bm.faces.new((vR, ring[i], ring[ni]))
        bm.faces.new((vL, ring[ni], ring[i]))
    xf = Matrix.Translation(Vector(pos)) @ rbm.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_chamfer_curb_frame(outer_half, inner_half, z_bot, z_chamfer, z_top, bevel):
    """Continuous square granite curb frame with -z_bot skirt and chamfered top lip (no bottom face)."""
    bm = bmesh.new()
    loops_spec = [
        (outer_half, z_bot),
        (outer_half, z_chamfer),
        (outer_half - bevel, z_top),
        (inner_half + bevel, z_top),
        (inner_half, z_chamfer),
        (inner_half, z_bot + 0.22),  # inner skirt drops cleanly below soil bed
    ]
    rings = []
    for h, z in loops_spec:
        rings.append([
            bm.verts.new((-h, -h, z)),
            bm.verts.new(( h, -h, z)),
            bm.verts.new(( h,  h, z)),
            bm.verts.new((-h,  h, z)),
        ])
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(4):
            ni = (i + 1) % 4
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bm.normal_update()
    return bm


def make_saddle(pos, rbm):
    """Sleek tapered bicycle saddle wedge (6 tris, open bottom)."""
    bm = bmesh.new()
    # Narrow nose at +Y (toward handlebars), wider padded tail at -Y
    v_nt = bm.verts.new((0.0,  0.125,  0.028))
    v_nb = bm.verts.new((0.0,  0.115, -0.022))
    v_tl = bm.verts.new((-0.072, -0.115,  0.032))
    v_tr = bm.verts.new(( 0.072, -0.115,  0.032))
    v_bl = bm.verts.new((-0.064, -0.110, -0.026))
    v_br = bm.verts.new(( 0.064, -0.110, -0.026))
    bm.faces.new((v_nt, v_tl, v_tr))            # top (1 tri)
    bm.faces.new((v_nt, v_nb, v_bl, v_tl))      # left side (2 tris)
    bm.faces.new((v_nt, v_tr, v_br, v_nb))      # right side (2 tris)
    bm.faces.new((v_tl, v_bl, v_br, v_tr))      # rear tail (2 tris -> total 7 tris)
    xf = Matrix.Translation(Vector(pos)) @ rbm.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def finalize_and_export(filename, bm, cmap, roughness=0.45, metallic=0.35, *,
                        illustrative=False, surface_finishes=(), face_colors=None,
                        varied_enamel=False):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    if face_colors is not None:
        # A painted edge can share mesh vertices while carrying distinct corner colors.
        mesh.color_attributes.remove(col_attr)
        col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
        for face in mesh.polygons:
            tint = face_colors(face)
            for loop_index in face.loop_indices:
                vertex_index = mesh.loops[loop_index].vertex_index
                r, g, b = idx_cols[vertex_index] if tint is None else tint
                col_attr.data[loop_index].color = (
                    srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0,
                )

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    if surface_finishes:
        slots_by_color = {}
        for name, values, colors in surface_finishes:
            slot = len(mesh.materials)
            mesh.materials.append(make_pbr_material(name, **values))
            slots_by_color.update(dict.fromkeys(colors, slot))
        # Each stock component has one vertex tint across all of its faces.
        for face in mesh.polygons:
            face.material_index = slots_by_color.get(idx_cols[face.vertices[0]], 0)
    if varied_enamel:
        add_enamel_roughness(mesh)
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)
    if illustrative:
        obj["illustrative"] = True
        obj["placement"] = "unplaced"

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
        export_texcoords=varied_enamel,
        export_attributes=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
        export_extras=illustrative,
    )

    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    print(f"[gen_seoul_street_furniture] {filename:26s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB")
    return tris, fsize


# ── 1. Seoul Pedestrian Safety Fence + Twin Bollards (보행자 안전펜스 + 화강석/탄성 볼라드) ──
def make_mid_rail_weld(post_x, rail_direction, face_direction):
    weld = bmesh.new()
    # Sink the roots into both tubes and taper the bead at each end.
    corner_x = post_x + rail_direction * 0.034
    corner_y = face_direction * 0.023
    rows = []
    for z, leg in ((0.540, 0.001), (0.545, 0.004), (0.575, 0.004), (0.580, 0.001)):
        rows.append([
            weld.verts.new((corner_x + rail_direction * x, corner_y + face_direction * y, z))
            for x, y in ((-0.001, -0.001), (leg, -0.001), (-0.001, leg))
        ])
    weld.faces.new(rows[0])
    weld.faces.new(rows[-1])
    for lower, upper in zip(rows, rows[1:]):
        for index in range(3):
            next_index = (index + 1) % 3
            weld.faces.new((lower[index], lower[next_index], upper[next_index], upper[index]))
    bmesh.ops.recalc_face_normals(weld, faces=list(weld.faces))
    return weld


def build_seoul_bollard_fence(*, differentiated_finishes=False, eased_top_strip=False,
                             gray_fence_collars=False, fence_base_fasteners=False,
                             rounded_bollard_caps=False, flush_bands=False,
                             satin_top_strip=False, chamfered_plates=False,
                             eased_upper_rail=False, powder_coat=False, satin_handrail=False,
                             twin_bands=False, mid_rail_welds=False, rounded_base_collars=False,
                             low_profile_trim=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}
    satin_handrail = satin_handrail or mid_rail_welds or low_profile_trim
    powder_coat = powder_coat or satin_handrail
    eased_upper_rail = eased_upper_rail or powder_coat
    chamfered_plates = chamfered_plates or eased_upper_rail
    twin_bands = twin_bands or rounded_base_collars
    flush_bands = flush_bands or twin_bands
    rounded_bollard_caps = rounded_bollard_caps or flush_bands
    fence_base_fasteners = fence_base_fasteners or rounded_bollard_caps or chamfered_plates
    gray_fence_collars = gray_fence_collars or fence_base_fasteners
    eased_top_strip = eased_top_strip or gray_fence_collars or satin_top_strip

    ANTHRACITE = (0.18, 0.20, 0.22)  # Seoul Design dark charcoal-gray steel
    STEEL_MID  = (0.34, 0.37, 0.40)  # Flanges & lower rail accent
    STEEL_TOP  = (0.58, 0.61, 0.64)  # Brushed top rail cap
    GRANITE    = (0.64, 0.65, 0.63)  # Korean granite bollard body
    RUBBER_CAP = (0.15, 0.16, 0.18)  # Shock-absorbing polyurethane cap & base collar
    SAFETY_YLW = (0.90, 0.70, 0.12)  # Subtle yellow visibility accent ring
    REFL_SILV  = (0.96, 0.97, 0.99)  # High-vis reflective silver band (night glint rM)

    # Center 2.0m Seoul Design Pedestrian Safety Railing (x = -0.96 .. +0.96)
    # Reserve the silver visibility band for the bollards in the gray-collar variant.
    collar_color = STEEL_MID if gray_fence_collars else REFL_SILV
    # 3 vertical steel posts with -0.30m burial skirt, flange, and collar
    for px in (-0.96, 0.0, 0.96):
        add_part(bm, cmap, make_box(0.068, 0.068, 1.22, (px, 0.0, 0.31), drop_bottom=True), ANTHRACITE)
        plate = make_box(0.135, 0.135, 0.042, (px, 0.0, 0.021), drop_bottom=True)
        if chamfered_plates:
            # Break the exposed top edge while retaining the flat bolt seats.
            top = next(face for face in plate.faces if face.normal.z > 0.99)
            bmesh.ops.bevel(plate, geom=list(top.edges), offset=0.004,
                           segments=1, affect='EDGES')
        add_part(bm, cmap, plate, STEEL_MID)
        if fence_base_fasteners:
            # Only the exposed heads are modeled. Their bottoms seat into the plate by 1 mm.
            for dx in (-0.050, 0.050):
                for dy in (-0.050, 0.050):
                    head = make_cyl(0.009, 0.008, 0.009, 6, (px + dx, dy, 0.0455), cap_bot=False)
                    add_part(bm, cmap, head, STEEL_TOP)
        add_part(bm, cmap, make_box(0.075, 0.075, 0.072, (px, 0.0, 0.72), drop_bottom=True), collar_color)

    # Upper double-profile handrail (z = 0.89m) + brushed steel top strip + mid rail + lower kick rail
    upper_rail = make_box(2.04, 0.074, 0.052, (0.0, 0.0, 0.89))
    if eased_upper_rail:
        # A narrow highlight along the coated tube keeps the cap joint legible.
        bmesh.ops.bevel(upper_rail, geom=list(upper_rail.edges), offset=0.0025,
                       segments=1, affect='EDGES')
    add_part(bm, cmap, upper_rail, ANTHRACITE)
    if low_profile_trim:
        # Pull the cap inside the tube outline and keep its underside seated.
        top_strip = make_box(2.02, 0.038, 0.010, (0.0, 0.0, 0.919))
    else:
        top_strip = make_box(2.06, 0.056, 0.016, (0.0, 0.0, 0.922), drop_bottom=not eased_top_strip)
    if eased_top_strip:
        bmesh.ops.bevel(
            top_strip, geom=list(top_strip.edges), offset=0.003,
            segments=2, profile=0.5, affect='EDGES',
        )
        top_strip.normal_update()
    # Use a slightly lighter neutral tint to distinguish the stainless trim from the fasteners.
    trim_color = (0.66, 0.67, 0.68) if satin_handrail else STEEL_TOP
    add_part(bm, cmap, top_strip, trim_color)
    add_part(bm, cmap, make_box(1.94, 0.046, 0.042, (0.0, 0.0, 0.56)), ANTHRACITE)
    if mid_rail_welds:
        for post_x, rail_direction in ((-0.96, 1), (0.0, -1), (0.0, 1), (0.96, -1)):
            for face_direction in (-1, 1):
                weld = make_mid_rail_weld(post_x, rail_direction, face_direction)
                add_part(bm, cmap, weld, ANTHRACITE)
    add_part(bm, cmap, make_box(1.94, 0.042, 0.036, (0.0, 0.0, 0.24)), STEEL_MID)

    # 2 center-bay vertical accent mullions (sleek Seoul Design rhythm)
    for bx in (-0.48, 0.48):
        add_part(bm, cmap, make_box(0.030, 0.030, 0.64, (bx, 0.0, 0.56), drop_bottom=True), ANTHRACITE)

    # 2 Flanking Korean Cylindrical Granite/Elastic Bollards (x = ±1.42m, standard 0.85m H, 0.15m D)
    for bx in (-1.42, 1.42):
        # Buried stem (-0.30..+0.02) + cast-iron base collar
        add_part(bm, cmap, make_cyl(0.072, 0.072, 0.32, 6, (bx, 0.0, -0.14), cap=False), RUBBER_CAP, smooth=True)
        collar = make_cyl(0.095, 0.088, 0.048, 16 if rounded_base_collars else 8,
                          (bx, 0.0, 0.024))
        if rounded_base_collars:
            # Round the molded shoulder while keeping the pavement contact ring flat.
            top = next(face for face in collar.faces if face.normal.z > 0.99)
            bmesh.ops.bevel(collar, geom=list(top.edges), offset=0.005,
                           segments=2, affect='EDGES')
        add_part(bm, cmap, collar, RUBBER_CAP, smooth=True)
        if flush_bands:
            # Split the original taper at the sheeting edges. Adjacent spans
            # meet on the same ring, with no concealed shaft or raised rim.
            spans = (
                (0.5825, GRANITE), (0.6375, REFL_SILV),
                (0.6410, GRANITE), (0.6790, SAFETY_YLW),
                (0.6825, GRANITE), (0.7375, REFL_SILV), (0.7500, GRANITE),
            )
            if twin_bands:
                # One matte separator replaces the stripe and two narrow stone gaps.
                spans = (*spans[:2], (0.6825, RUBBER_CAP), *spans[5:])
            bottom, bottom_radius = 0.04, 0.075
            for top, color in spans:
                top_radius = 0.075 - 0.002 * (top - 0.04) / 0.71
                span = make_cyl(bottom_radius, top_radius, top - bottom, 8,
                                (bx, 0.0, (bottom + top) / 2), cap=False)
                add_part(bm, cmap, span, color, smooth=True)
                bottom, bottom_radius = top, top_radius
        else:
            # Main granite column and three visibility rings.
            add_part(bm, cmap, make_cyl(0.075, 0.073, 0.71, 8, (bx, 0.0, 0.395), cap=False), GRANITE, smooth=True)
            add_part(bm, cmap, make_cyl(0.078, 0.078, 0.055, 8, (bx, 0.0, 0.61), cap=False), REFL_SILV, smooth=True)
            add_part(bm, cmap, make_cyl(0.077, 0.077, 0.038, 8, (bx, 0.0, 0.66), cap=False), SAFETY_YLW, smooth=True)
            add_part(bm, cmap, make_cyl(0.078, 0.078, 0.055, 8, (bx, 0.0, 0.71), cap=False), REFL_SILV, smooth=True)
        # Rounded shock-absorbing polyurethane dome cap (z = 0.75 .. 0.85m)
        cap = make_cyl(0.076, 0.042, 0.10, 8, (bx, 0.0, 0.80))
        if rounded_bollard_caps:
            # Ease only the upper rim so the cap still seats at the original band.
            rim = next(face for face in cap.faces if face.normal.z > 0.99)
            bmesh.ops.bevel(cap, geom=list(rim.edges), offset=0.012,
                           segments=3, profile=0.5, affect='EDGES')
        add_part(bm, cmap, cap, RUBBER_CAP, smooth=True)

    if differentiated_finishes or eased_top_strip:
        if rounded_base_collars:
            filename = "seoul-bollard-fence-illustrative-rounded-base-collars.glb"
        elif mid_rail_welds:
            filename = "seoul-bollard-fence-illustrative-mid-rail-welds.glb"
        elif low_profile_trim:
            filename = "seoul-bollard-fence-illustrative-low-profile-trim.glb"
        elif satin_handrail:
            filename = "seoul-bollard-fence-illustrative-satin-handrail.glb"
        elif powder_coat:
            filename = "seoul-bollard-fence-illustrative-powder-coat.glb"
        elif eased_upper_rail:
            filename = "seoul-bollard-fence-illustrative-eased-upper-rail.glb"
        elif chamfered_plates:
            filename = "seoul-bollard-fence-illustrative-chamfered-plates.glb"
        elif satin_top_strip:
            filename = "seoul-bollard-fence-illustrative-satin-strip.glb"
        elif twin_bands:
            filename = "seoul-bollard-fence-illustrative-twin-bands.glb"
        elif flush_bands:
            filename = "seoul-bollard-fence-illustrative-flush-bands.glb"
        elif rounded_bollard_caps:
            filename = "seoul-bollard-fence-illustrative-rounded-bollard-caps.glb"
        elif fence_base_fasteners:
            filename = "seoul-bollard-fence-illustrative-base-fasteners.glb"
        elif gray_fence_collars:
            filename = "seoul-bollard-fence-illustrative-gray-collars.glb"
        elif eased_top_strip:
            filename = "seoul-bollard-fence-illustrative-eased-top-strip.glb"
        else:
            filename = "seoul-bollard-fence-illustrative-material-finishes.glb"
        surface_finishes = (
            ("Matte stone and elastomer", {"roughness": 0.83, "metallic": 0.0},
             (GRANITE, RUBBER_CAP)),
            ("Satin visibility sheeting", {"roughness": 0.34, "metallic": 0.0},
             (REFL_SILV, SAFETY_YLW)),
        )
        if powder_coat:
            surface_finishes += (
                ("Matte charcoal powder coat", {"roughness": 0.72, "metallic": 0.0},
                 (ANTHRACITE,)),
            )
        if satin_top_strip:
            surface_finishes += (
                ("Satin stainless top strip", {"roughness": 0.30, "metallic": 1.0},
                 (STEEL_TOP,)),
            )
        if satin_handrail:
            surface_finishes += (
                ("Satin stainless handrail trim", {"roughness": 0.36, "metallic": 1.0},
                 (trim_color,)),
            )
        return finalize_and_export(
            filename, bm, cmap,
            roughness=0.49, metallic=0.38, illustrative=True,
            surface_finishes=surface_finishes,
        )
    return finalize_and_export("seoul-bollard-fence.glb", bm, cmap, roughness=0.46, metallic=0.38)


# ── 2. Korean Curbside Fire Hydrant (한국형 지상식 소화전) ──────────────────────
def make_curved_bonnet():
    # Estimated casting profile in meters. Keep the shoulder and nut interfaces.
    profile = ((0.116, 0.720), (0.111, 0.743), (0.093, 0.775),
               (0.064, 0.811), (0.038, 0.832))
    segments = 8
    bonnet = bmesh.new()
    rings = [
        [bonnet.verts.new((radius * math.cos(angle), radius * math.sin(angle), height))
         for angle in (math.tau * i / segments for i in range(segments))]
        for radius, height in profile
    ]
    for lower, upper in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            bonnet.faces.new((lower[i], lower[j], upper[j], upper[i]))
    bonnet.faces.new(rings[-1])
    return bonnet


def make_hydrant_cap_tether(side):
    """Low-poly retaining wire with both ends embedded in the barrel and cap."""
    bm = bmesh.new()
    sections = 8
    sides = 6
    radius = 0.004
    span = 0.096
    sag = 0.056
    rise = 0.004
    rings = []
    for step in range(sections + 1):
        t = step / sections
        center = Vector((side * (0.094 + span * t), -0.023,
                         0.496 + rise * t - 4 * sag * t * (1 - t)))
        # Radial directions perpendicular to the local tangent of the sagging wire.
        slope = rise - 4 * sag * (1 - 2 * t)
        across = Vector((-slope, 0, side * span)).normalized() * radius
        depth = Vector((0, radius, 0))
        ring = []
        for corner in range(sides):
            angle = math.tau * corner / sides
            ring.append(bm.verts.new(center + across * math.cos(angle) + depth * math.sin(angle)))
        rings.append(ring)

    for start, end in zip(rings, rings[1:]):
        for corner in range(sides):
            next_corner = (corner + 1) % sides
            bm.faces.new((start[corner], start[next_corner], end[next_corner], end[corner]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def add_enamel_roughness(mesh):
    material = mesh.materials["Satin red enamel"]
    uv = mesh.uv_layers.new(name="Enamel projection")
    for face in mesh.polygons:
        if mesh.materials[face.material_index] != material:
            continue
        points = [mesh.vertices[index].co for index in face.vertices]
        if abs(face.normal.z) > 0.95:
            # Horizontal caps need area in both UV axes.
            coords = [(0.5 + point.x / 0.70, 0.5 + point.y / 0.85) for point in points]
        else:
            angles = [math.atan2(point.y, point.x) / math.tau + 0.5 for point in points]
            if max(angles) - min(angles) > 0.5:
                angles = [angle + 1 if angle < 0.5 else angle for angle in angles]
            coords = [(angle, point.z / 0.85) for point, angle in zip(points, angles)]
        for index, coordinate in zip(face.loop_indices, coords):
            uv.uv[index].vector = coordinate

    # Evaluate noise on a cylinder so the wrap has no texture discontinuity.
    seed_set(41043)
    size = 128
    image = bpy.data.images.new("Enamel roughness", size, size, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    pixels = []
    for row in range(size):
        z = (row + 0.5) / size
        for column in range(size):
            angle = math.tau * (column + 0.5) / size
            point = Vector((0.13 * math.cos(angle), 0.13 * math.sin(angle), z))
            broad = noise_vector(point * 24)[0]
            fine = noise_vector(point * 83)[0]
            value = 0.62 + 0.19 * broad + 0.065 * fine
            pixels.extend((value, value, value, 1))
    image.pixels.foreach_set(pixels)
    image.pack()
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    channels = nodes.new("ShaderNodeSeparateColor")
    links.new(texture.outputs["Color"], channels.inputs["Color"])
    links.new(channels.outputs["Green"], nodes["Principled BSDF"].inputs["Roughness"])


def build_seoul_hydrant(*, curved_bonnet=False, cap_tethers=False, satin_enamel=False,
                        varied_enamel=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}

    # Deep industrial Korean crimson: linear(0.68) - linear(0.10) = 0.41 < 0.60 (ZERO beacon glow!)
    CRIMSON    = (0.68, 0.10, 0.10)  # Deep industrial fire-hydrant crimson enamel
    CRIMSON_DK = (0.48, 0.07, 0.08)  # Cast-iron shadowed pedestal, ribs & shoulder collar
    IRON_BASE  = (0.20, 0.21, 0.23)  # Weathered dark cast-iron base flange & bolts
    IRON_BOLT  = (0.31, 0.33, 0.35)  # Subtle weathered metallic hex bolt lugs
    AGED_BRASS = (0.58, 0.49, 0.30)  # Satin aged-brass side nozzle caps & pentagonal top nut
    STEEL_CAP  = (0.68, 0.71, 0.74)  # Satin brushed aluminum/steel front 100mm steamer cap
    CONCRETE   = (0.50, 0.50, 0.49)  # Buried concrete plinth skirt
    REFL_SILV  = (0.96, 0.97, 0.99)  # High-vis reflective neck band (night glint rM)

    # Buried concrete plinth (-0.25 .. +0.02m) + weathered dark cast-iron base flange
    add_part(bm, cmap, make_cyl(0.165, 0.155, 0.27, 6, (0.0, 0.0, -0.115), cap=False), CONCRETE, smooth=True)
    add_part(bm, cmap, make_cyl(0.184, 0.174, 0.056, 8, (0.0, 0.0, 0.028), cap_bot=False), IRON_BASE, smooth=True)

    # Flanged dark-crimson lower base ring + flared pedestal
    add_part(bm, cmap, make_cyl(0.152, 0.146, 0.044, 8, (0.0, 0.0, 0.078), cap_bot=False), CRIMSON_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.132, 0.110, 0.14, 8, (0.0, 0.0, 0.170), cap=False), CRIMSON_DK, smooth=True)

    # Main deep-crimson barrel (z = 0.24 .. 0.68m) + 4 vertical cast-iron reinforcing ribs
    add_part(bm, cmap, make_cyl(0.110, 0.106, 0.44, 8, (0.0, 0.0, 0.46), cap=False), CRIMSON, smooth=True)
    for k in range(4):
        ang = math.radians(45 + k * 90)
        rx, ry = math.cos(ang) * 0.106, math.sin(ang) * 0.106
        add_part(bm, cmap, make_box(0.020, 0.020, 0.36, (rx, ry, 0.42), rot=Matrix.Rotation(ang, 3, 'Z'), drop_bottom=True), CRIMSON_DK)

    # Reflective silver collar band around upper neck (z = 0.63m)
    add_part(bm, cmap, make_cyl(0.112, 0.112, 0.042, 8, (0.0, 0.0, 0.63), cap=False), REFL_SILV, smooth=True)

    # Upper bolted shoulder flange (z = 0.67 .. 0.72m) + 6 cast-iron collar bolts & 6 base flange bolts
    add_part(bm, cmap, make_cyl(0.136, 0.132, 0.052, 8, (0.0, 0.0, 0.695), cap_bot=False), CRIMSON_DK, smooth=True)
    for k in range(6):
        ang = math.radians(k * 60 + 30)
        ca, sa = math.cos(ang), math.sin(ang)
        add_part(bm, cmap, make_cyl(0.015, 0.012, 0.022, 3, (ca * 0.160, sa * 0.160, 0.064), cap_bot=False), IRON_BOLT)
        add_part(bm, cmap, make_cyl(0.013, 0.010, 0.020, 3, (ca * 0.122, sa * 0.122, 0.728), cap_bot=False), IRON_BOLT)

    # Twin 65mm side discharge nozzles (±X at z = 0.54m) with satin aged-brass caps
    rot_x = Matrix.Rotation(math.radians(90), 3, 'Y')
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_cyl(0.049, 0.047, 0.11, 6, (sx * 0.124, 0.0, 0.54), rot=rot_x, cap=False), CRIMSON, smooth=True)
        add_part(bm, cmap, make_cyl(0.055, 0.053, 0.040, 6, (sx * 0.184, 0.0, 0.54), rot=rot_x), AGED_BRASS, smooth=True)
        add_part(bm, cmap, make_box(0.022, 0.026, 0.026, (sx * 0.210, 0.0, 0.54)), IRON_BASE)
        if cap_tethers:
            add_part(bm, cmap, make_hydrant_cap_tether(sx), IRON_BOLT, smooth=True)

    # Front 100mm main steamer discharge nozzle (facing -Y = road side, z = 0.50m) with satin steel cap + aged-brass nut
    rot_y = Matrix.Rotation(math.radians(90), 3, 'X')
    add_part(bm, cmap, make_cyl(0.063, 0.061, 0.11, 6, (0.0, -0.124, 0.50), rot=rot_y, cap=False), CRIMSON, smooth=True)
    add_part(bm, cmap, make_cyl(0.069, 0.067, 0.042, 6, (0.0, -0.184, 0.50), rot=rot_y), STEEL_CAP, smooth=True)
    add_part(bm, cmap, make_box(0.032, 0.024, 0.032, (0.0, -0.212, 0.50)), AGED_BRASS)

    # Domed bonnet cap (2-tier) + authentic satin aged-brass pentagonal operating nut (z = 0.72 .. 0.89m)
    if curved_bonnet or satin_enamel or varied_enamel:
        add_part(bm, cmap, make_curved_bonnet(), CRIMSON, smooth=True)
    else:
        add_part(bm, cmap, make_cyl(0.116, 0.076, 0.068, 8, (0.0, 0.0, 0.754), cap_bot=False), CRIMSON, smooth=True)
        add_part(bm, cmap, make_cyl(0.076, 0.038, 0.044, 8, (0.0, 0.0, 0.810), cap_bot=False), CRIMSON_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.033, 0.029, 0.054, 5, (0.0, 0.0, 0.858), cap_bot=False), AGED_BRASS, smooth=False)

    if satin_enamel or varied_enamel:
        # Paint is dielectric even over a metal casting. Match by component tint
        # so the neck band, concrete and exposed hardware retain their finish.
        finish = "varied" if varied_enamel else "satin"
        return finalize_and_export(
            f"seoul-hydrant-illustrative-{finish}-enamel.glb", bm, cmap,
            roughness=0.40, metallic=0.38, illustrative=True,
            varied_enamel=varied_enamel,
            surface_finishes=(
                ("Satin red enamel", {"roughness": 0.62, "metallic": 0.0},
                 (CRIMSON, CRIMSON_DK)),
            ),
        )

    filename = "seoul-hydrant.glb"
    if cap_tethers:
        filename = "seoul-hydrant-illustrative-cap-tethers.glb"
    elif curved_bonnet:
        filename = "seoul-hydrant-illustrative-curved-bonnet.glb"
    return finalize_and_export(filename, bm, cmap, roughness=0.40, metallic=0.38,
                               illustrative=curved_bonnet or cap_tethers)


# ── 3. Seoul Cast-Iron & Granite Street-Tree Grate (가로수 보호판) ──────────────
def build_seoul_tree_grate():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE   = (0.66, 0.67, 0.65)  # Seoul pale-gray chamfered granite curb frame
    CAST_IRON = (0.19, 0.21, 0.23)  # Crisp weathered dark cast-iron grate bars
    IRON_EDGE = (0.28, 0.30, 0.33)  # Raised inner trunk collar & radial accent ribs
    SOIL_BED  = (0.20, 0.16, 0.12)  # Dark recessed soil/mulch bed under grate

    # Outer 1.44m x 1.44m chamfered granite curb frame (top z = +0.042m, outer skirt to -0.22m)
    add_part(bm, cmap, make_chamfer_curb_frame(0.72, 0.61, -0.22, 0.030, 0.042, 0.016), GRANITE)

    # Dark recessed soil/mulch inner bed at z = +0.022m (zero z-fighting with sidewalk!)
    add_part(bm, cmap, make_quad_xy(-0.62, 0.62, -0.62, 0.62, 0.022), SOIL_BED)

    # Outer dark cast-iron grate frame (1.20m x 1.20m, top at z = +0.034m, base embedded at +0.020m)
    add_part(bm, cmap, make_box(1.20, 0.056, 0.014, (0.0,  0.572, 0.027), drop_bottom=True), CAST_IRON)
    add_part(bm, cmap, make_box(1.20, 0.056, 0.014, (0.0, -0.572, 0.027), drop_bottom=True), CAST_IRON)
    add_part(bm, cmap, make_box(0.056, 1.09, 0.014, ( 0.572, 0.0, 0.027), drop_bottom=True), CAST_IRON)
    add_part(bm, cmap, make_box(0.056, 1.09, 0.014, (-0.572, 0.0, 0.027), drop_bottom=True), CAST_IRON)

    # Concentric inner trunk cutout collar (0.52m x 0.52m opening, top at z = +0.036m)
    add_part(bm, cmap, make_box(0.58, 0.052, 0.016, (0.0,  0.264, 0.028), drop_bottom=True), IRON_EDGE)
    add_part(bm, cmap, make_box(0.58, 0.052, 0.016, (0.0, -0.264, 0.028), drop_bottom=True), IRON_EDGE)
    add_part(bm, cmap, make_box(0.052, 0.48, 0.016, ( 0.264, 0.0, 0.028), drop_bottom=True), IRON_EDGE)
    add_part(bm, cmap, make_box(0.052, 0.48, 0.016, (-0.264, 0.0, 0.028), drop_bottom=True), IRON_EDGE)

    # Slotted cast-iron concentric & radial grating ribs (top at z = +0.034m)
    for s in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.88, 0.044, 0.014, (0.0, s * 0.425, 0.027), drop_bottom=True), CAST_IRON)
        add_part(bm, cmap, make_box(0.044, 0.80, 0.014, (s * 0.425, 0.0, 0.027), drop_bottom=True), CAST_IRON)
        add_part(bm, cmap, make_box(0.048, 0.28, 0.014, (0.0, s * 0.42, 0.027), drop_bottom=True), IRON_EDGE)
        add_part(bm, cmap, make_box(0.28, 0.048, 0.014, (s * 0.42, 0.0, 0.027), drop_bottom=True), IRON_EDGE)

    return finalize_and_export("seoul-tree-grate.glb", bm, cmap, roughness=0.66, metallic=0.24)


# ── 4. Seoul Ddareungi Public Bike Rental Station (서울 따릉이 대여소 + 자전거 3대) ──
def build_ddareungi_station():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    # Authentic Seoul Bike (따릉이) palette, emerald linear diff < 0.36 < 0.50 (no accidental green beacon!)
    EMERALD    = (0.06, 0.66, 0.39)  # Iconic Seoul Ddareungi green (#0fa863); backlit at z=1.64..2.02 (hM)
    EMERALD_LT = (0.14, 0.74, 0.47)  # Lighter mint-green front basket
    PEARL_WHT  = (0.86, 0.88, 0.87)  # Kiosk pylon & step-through bike frame (lin < 0.75, no rM/hM glow!)
    HDR_WHT    = (0.94, 0.97, 0.96)  # Backlit white Seoul Bike logo bar inside emerald header (hM)
    STEEL_LT   = (0.68, 0.71, 0.74)  # Light-gray metallic tubular bike rack frame
    STEEL_DK   = (0.32, 0.35, 0.38)  # Foundation skirt, wheel hubs, dark basket interior
    TIRE_BLK   = (0.12, 0.13, 0.14)  # Open hollow rubber tires, black handlebars/grips, saddle, bezel
    RIM_SILV   = (0.76, 0.79, 0.82)  # Crisp inner aluminum wheel rims & slim crossing spoke struts
    LCD_CYAN   = (0.62, 0.95, 0.86)  # Kiosk LCD touchscreen & light bar (triggers soft night glow kM!)
    LED_CYAN   = (0.42, 0.96, 0.82)  # Tiny glowing emerald-cyan LED dock status pips on lock heads (kM!)
    REFL_SILV  = (0.96, 0.97, 0.99)  # Kiosk reflective safety trim strip (z=0.69..0.75, triggers rM)

    # 1) Unified continuous base rail + -0.30m ground-penetration skirt (zero floating on slopes)
    base_skirt = make_box(5.06, 0.24, 0.355, (0.02, 0.49, -0.1225), drop_bottom=True)
    base_skirt.faces.ensure_lookup_table()
    b_top = [f for f in base_skirt.faces if f.normal.z > 0.9]
    if b_top:
        bmesh.ops.delete(base_skirt, geom=b_top, context='FACES_ONLY')
    add_part(bm, cmap, base_skirt, STEEL_DK)
    add_part(bm, cmap, make_quad_xy(-2.51, 2.55, 0.37, 0.61, 0.055), STEEL_LT)
    # Rear stainless horizontal tubular guard rail connecting all 5 docking stands
    add_part(bm, cmap, make_strut((-1.65, 0.62, 0.62), (2.45, 0.62, 0.62), 0.024, segs=3, cap=False), STEEL_LT, smooth=True)

    # 2) Iconic Seoul Ddareungi Pylon Kiosk (left end, x = -2.25, y = 0.36, facing -Y = road/pedestrian side)
    kx, ky = -2.25, 0.36
    # White pylon body (extends to -0.30m ground skirt, open top/bottom)
    pylon = make_box(0.42, 0.24, 1.96, (kx, ky, 0.68), drop_bottom=True)
    pylon.faces.ensure_lookup_table()
    top_f = [f for f in pylon.faces if f.normal.z > 0.9]
    if top_f:
        bmesh.ops.delete(pylon, geom=top_f, context='FACES_ONLY')
    add_part(bm, cmap, pylon, PEARL_WHT)
    # Signature backlit emerald-green top header crown (z = 1.66 .. 1.96m) + reflective safety band
    add_part(bm, cmap, make_box(0.44, 0.26, 0.30, (kx, ky, 1.81), drop_bottom=True), EMERALD)
    add_part(bm, cmap, make_quad_xz(kx - 0.22, kx + 0.22, 0.69, 0.75, ky - 0.125, -1.0), REFL_SILV)
    # Soft backlit white Seoul Bike badge on front & back of emerald header
    for face_s in (-1.0, 1.0):
        add_part(bm, cmap, make_quad_xz(kx - 0.15, kx + 0.15, 1.75, 1.87, ky + face_s * 0.135, face_s), HDR_WHT)
    # Dark touchscreen bezel + glowing cyan-mint LCD screen face (z = 1.13 .. 1.53m, facing -Y front!)
    add_part(bm, cmap, make_quad_xz(kx - 0.17, kx + 0.17, 1.09, 1.57, ky - 0.124, -1.0), TIRE_BLK)
    add_part(bm, cmap, make_quad_xz(kx - 0.14, kx + 0.14, 1.13, 1.53, ky - 0.130, -1.0), LCD_CYAN)
    # Subtle illuminated light bar right under header + emerald NFC tap reader pad
    add_part(bm, cmap, make_quad_xz(kx - 0.18, kx + 0.18, 1.67, 1.71, ky - 0.135, -1.0), LCD_CYAN)
    add_part(bm, cmap, make_quad_xz(kx - 0.12, kx + 0.12, 0.88, 1.02, ky - 0.126, -1.0), EMERALD)

    # 3) 5 Metallic Docking Stands (x = -1.35, -0.45, +0.45, +1.35, +2.25~0.90m spacing) + LED dock-status pips!
    slot_xs = (-1.35, -0.45, 0.45, 1.35, 2.25)
    for sx in slot_xs:
        add_part(bm, cmap, make_cyl(0.042, 0.040, 0.74, 3, (sx, 0.52, 0.40), cap=False), STEEL_LT, smooth=True)
        add_part(bm, cmap, make_box(0.145, 0.165, 0.13, (sx, 0.49, 0.80), drop_bottom=True), EMERALD)
        # Tiny glowing emerald-cyan LED dock-status pip on front (-Y) face of each lock head (z = 0.782..0.822m -> kM!)
        add_part(bm, cmap, make_quad_xz(sx - 0.042, sx + 0.042, 0.782, 0.822, 0.404, -1.0), LED_CYAN)

    # 4) 3 Detailed Seoul Ddareungi Green/White Step-Through Bicycles docked in slots 0, 1, and 3 (slots 2 & 4 open!)
    docked = [(slot_xs[0], 0.03), (slot_xs[1], -0.025), (slot_xs[3], 0.02)]
    wheel_segs = 10
    wheel_phase = math.pi / wheel_segs  # bottom segment rests flat on sidewalk (z = 0)
    wheel_z = 0.295 * math.cos(wheel_phase)  # = 0.2806m
    # Sharp-split open hollow wheel profiles: outer black rubber tire + thin inner aluminum rim ring
    tire_profile = [(-0.022, 0.252), (0.0, 0.295), (0.022, 0.252)]
    rim_profile  = [(0.021, 0.252), (0.0, 0.222), (-0.021, 0.252)]

    for bx, yaw_off in docked:
        rbm = Matrix.Rotation(yaw_off, 3, 'Z')

        def bpos(lx, ly, lz):
            v = rbm @ Vector((lx, ly, lz))
            return (bx + v.x, v.y, v.z)

        # Front & Rear Open Hollow 10-Sided Wheels (tire + inner aluminum rim + 3 slim crossing spokes + hub)
        for wy in (0.26, -0.68):
            wc = bpos(0.0, wy, wheel_z)
            add_part(bm, cmap, make_open_ring_x(tire_profile, wheel_segs, wc, rbm, wheel_phase), TIRE_BLK, smooth=True)
            add_part(bm, cmap, make_open_ring_x(rim_profile,  wheel_segs, wc, rbm, wheel_phase), RIM_SILV, smooth=True)
            for k in range(3):
                ang = k * (math.pi / 3.0) + 0.22
                add_part(bm, cmap, make_spoke_blade_x(0.226, 0.0065, ang, 0.42, wc, rbm), RIM_SILV)
            add_part(bm, cmap, make_hub_x(0.036, 0.028, wc, rbm), STEEL_DK)

        # Step-through white Ddareungi frame (smooth 3-seg tubes)
        p_head_bot = bpos(0.0,  0.20, 0.58)
        p_bb       = bpos(0.0, -0.22, 0.27)
        p_seat_top = bpos(0.0, -0.34, 0.84)
        p_rear_hub = bpos(0.0, -0.68, wheel_z)
        p_front_hb = bpos(0.0,  0.26, wheel_z)
        p_bar_mid  = bpos(0.0,  0.13, 0.96)

        add_part(bm, cmap, make_strut(p_head_bot, p_bb, 0.025, 3), PEARL_WHT, smooth=True)
        add_part(bm, cmap, make_strut(p_bb, p_seat_top, 0.023, 3), PEARL_WHT, smooth=True)
        add_part(bm, cmap, make_strut(p_bb, p_rear_hub, 0.017, 3), PEARL_WHT, smooth=True)
        add_part(bm, cmap, make_strut(bpos(0.0, -0.31, 0.68), p_rear_hub, 0.016, 3), PEARL_WHT, smooth=True)

        # Signature emerald-green continuous fork + head tube + steerer stem
        add_part(bm, cmap, make_strut(p_front_hb, p_bar_mid, 0.022, 3), EMERALD, smooth=True)

        # Curved emerald rear mudguard over rear wheel (sleek 2-quad arched fender, upward +Z normals)
        mg = bmesh.new()
        mg_pts = [(-0.46, 0.575), (-0.68, 0.605), (-0.91, 0.545)]
        mg_rows = [[mg.verts.new((-0.036, y, z)), mg.verts.new((0.036, y, z))] for y, z in mg_pts]
        for k in range(2):
            f = mg.faces.new((mg_rows[k][0], mg_rows[k + 1][0], mg_rows[k + 1][1], mg_rows[k][1]))
            f.normal_update()
            if f.normal.z < 0:
                f.normal_flip()
        bmesh.ops.transform(mg, matrix=Matrix.Translation(Vector((bx, 0.0, 0.0))) @ rbm.to_4x4(), verts=mg.verts)
        mg.normal_update()
        add_part(bm, cmap, mg, EMERALD)

        # Iconic Seoul Ddareungi Emerald-Green Front Basket (open top walls + dark recessed interior quad)
        bsk = make_box(0.32, 0.24, 0.21, bpos(0.0, 0.34, 0.80), rot=rbm, drop_bottom=True)
        bsk.faces.ensure_lookup_table()
        btop = [f for f in bsk.faces if f.normal.z > 0.9]
        if btop:
            bmesh.ops.delete(bsk, geom=btop, context='FACES_ONLY')
        add_part(bm, cmap, bsk, EMERALD_LT)
        qb = make_quad_xy(-0.155, 0.155, -0.115, 0.115, 0.0)
        bmesh.ops.transform(qb, matrix=Matrix.Translation(Vector(bpos(0.0, 0.34, 0.892))) @ rbm.to_4x4(), verts=qb.verts)
        add_part(bm, cmap, qb, STEEL_DK)

        # Black handlebars/grips + sleek tapered black saddle
        add_part(bm, cmap, make_strut(bpos(-0.27, 0.13, 0.96), bpos(0.27, 0.13, 0.96), 0.020, 3, cap=False), TIRE_BLK, smooth=True)
        add_part(bm, cmap, make_saddle(bpos(0.0, -0.35, 0.875), rbm), TIRE_BLK)

    return finalize_and_export("ddareungi-station.glb", bm, cmap, roughness=0.40, metallic=0.35)


def main():
    if "--illustrative-fence-low-profile-trim" in sys.argv:
        build_seoul_bollard_fence(low_profile_trim=True)
        return
    if "--illustrative-fence-rounded-base-collars" in sys.argv:
        build_seoul_bollard_fence(rounded_base_collars=True)
        return
    if "--illustrative-fence-mid-rail-welds" in sys.argv:
        build_seoul_bollard_fence(mid_rail_welds=True)
        return
    if "--illustrative-fence-twin-bands" in sys.argv:
        build_seoul_bollard_fence(twin_bands=True)
        return
    if "--illustrative-fence-satin-handrail" in sys.argv:
        build_seoul_bollard_fence(satin_handrail=True)
        return
    if "--illustrative-fence-powder-coat" in sys.argv:
        build_seoul_bollard_fence(powder_coat=True)
        return
    if "--illustrative-fence-eased-upper-rail" in sys.argv:
        build_seoul_bollard_fence(eased_upper_rail=True)
        return
    if "--illustrative-fence-chamfered-plates" in sys.argv:
        build_seoul_bollard_fence(chamfered_plates=True)
        return
    if "--illustrative-fence-satin-strip" in sys.argv:
        build_seoul_bollard_fence(satin_top_strip=True)
        return
    if "--illustrative-fence-flush-bands" in sys.argv:
        build_seoul_bollard_fence(flush_bands=True)
        return
    if "--illustrative-fence-rounded-bollard-caps" in sys.argv:
        build_seoul_bollard_fence(rounded_bollard_caps=True)
        return
    if "--illustrative-fence-base-fasteners" in sys.argv:
        build_seoul_bollard_fence(fence_base_fasteners=True)
        return
    if "--illustrative-gray-fence-collars" in sys.argv:
        build_seoul_bollard_fence(gray_fence_collars=True)
        return
    if "--illustrative-eased-top-strip" in sys.argv:
        build_seoul_bollard_fence(eased_top_strip=True)
        return
    if "--illustrative-material-finishes" in sys.argv:
        build_seoul_bollard_fence(differentiated_finishes=True)
        return
    if "--illustrative-curved-bonnet" in sys.argv:
        build_seoul_hydrant(curved_bonnet=True)
        return
    if "--illustrative-hydrant-cap-tethers" in sys.argv:
        build_seoul_hydrant(curved_bonnet=True, cap_tethers=True)
        return
    if "--illustrative-hydrant-satin-enamel" in sys.argv:
        build_seoul_hydrant(satin_enamel=True)
        return
    if "--illustrative-hydrant-varied-enamel" in sys.argv:
        build_seoul_hydrant(varied_enamel=True)
        return
    build_seoul_bollard_fence()
    build_seoul_hydrant()
    build_seoul_tree_grate()
    build_ddareungi_station()


if __name__ == "__main__":
    main()
