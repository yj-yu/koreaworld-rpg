"""
scripts/blender/gen_seoul_parks_and_entries.py, Blender 4.0.2 Headless Seoul Parks (R05) & Building Typology Pack (Push 12)

Generates 4 pedestrian-eye-level (1.65m) photorealistic, single-mesh, vertex-colored (COLOR_0),
outward-normal, slope-skirted GLB assets (1:1 meters, Three.js Y-up via export_yup=True;
Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/park-pavilion.glb, Traditional Korean hexagonal timber park pavilion (육각정/정자, <46 KB, <950 tris)
  2. public/models/park-bench-lamp.glb, Cedar-slat park bench + bronze lantern + park trail signboard (<28 KB, <520 tris)
  3. public/models/apt-gate.glb, Korean brand apartment complex main entrance portal (문주, <38 KB, <700 tris)
  4. public/models/villa-stair-entry.glb, Korean multi-family villa / Seongsu brick-loft entry & stair core (<32 KB, <580 tris)

Usage:
  /usr/bin/blender --background --python scripts/blender/gen_seoul_parks_and_entries.py
  blender --background --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-rafters
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-chamfered-rafters
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-tile-ends
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-matte-giwa
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-beveled-coping
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-eave-brackets
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-swept-pitch
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-villa-canopy
  blender --background --python-exit-code 1 --python scripts/blender/gen_seoul_parks_and_entries.py -- --illustrative-lantern-rim
"""
import math
import os
import sys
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


def make_pbr_material(name, roughness=0.55, metallic=0.20):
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


def make_box(sx, sy, sz, pos, rot=None, omit=""):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if omit:
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        rm = [
            f for f in bm.faces
            if ("b" in omit and f.normal.z < -0.9)
            or ("t" in omit and f.normal.z > 0.9)
            or ("r" in omit and f.normal.y > 0.9)
            or ("x" in omit and abs(f.normal.x) > 0.9)
        ]
        if rm:
            bmesh.ops.delete(bm, geom=rm, context='FACES_ONLY')
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    if not omit:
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
    if cap and cap_bot:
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
    """Outward quad on constant-Y plane facing +Y (face_s > 0) or -Y (face_s < 0)."""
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
    """Upward quad on constant-Z plane facing +Z."""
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


def make_hex_ring(r_bot, r_top, z_bot, z_top, cap_top=True, cap_bot=False, hollow_inner=0.0):
    """6-sided prism/frustum with vertices at k*60 deg (flat entry edge at -Y).
    If hollow_inner > 0, builds a mitered hexagonal beam frame (outer + inner + bottom soffit).
    """
    bm = bmesh.new()
    b_out, t_out = [], []
    for k in range(6):
        ang = math.radians(k * 60.0)
        ca, sa = math.cos(ang), math.sin(ang)
        b_out.append(bm.verts.new((ca * r_bot, sa * r_bot, z_bot)))
        t_out.append(bm.verts.new((ca * r_top, sa * r_top, z_top)))
    for k in range(6):
        nk = (k + 1) % 6
        f = bm.faces.new((b_out[k], b_out[nk], t_out[nk], t_out[k]))
        f.normal_update()
        mx = (b_out[k].co.x + b_out[nk].co.x) * 0.5
        my = (b_out[k].co.y + b_out[nk].co.y) * 0.5
        if f.normal.x * mx + f.normal.y * my < 0:
            f.normal_flip()
    if hollow_inner > 0.0:
        b_in, t_in = [], []
        for k in range(6):
            ang = math.radians(k * 60.0)
            ca, sa = math.cos(ang), math.sin(ang)
            b_in.append(bm.verts.new((ca * hollow_inner, sa * hollow_inner, z_bot)))
            t_in.append(bm.verts.new((ca * hollow_inner, sa * hollow_inner, z_top)))
        for k in range(6):
            nk = (k + 1) % 6
            # Inner vertical wall facing inward
            fi = bm.faces.new((b_in[nk], b_in[k], t_in[k], t_in[nk]))
            fi.normal_update()
            mx = (b_in[k].co.x + b_in[nk].co.x) * 0.5
            my = (b_in[k].co.y + b_in[nk].co.y) * 0.5
            if fi.normal.x * mx + fi.normal.y * my > 0:
                fi.normal_flip()
            if cap_bot:
                fb = bm.faces.new((b_out[nk], b_out[k], b_in[k], b_in[nk]))
                fb.normal_update()
                if fb.normal.z > 0:
                    fb.normal_flip()
    else:
        if cap_top:
            ft = bm.faces.new(t_out)
            ft.normal_update()
            if ft.normal.z < 0:
                ft.normal_flip()
        if cap_bot:
            fb = bm.faces.new(list(reversed(b_out)))
            fb.normal_update()
            if fb.normal.z > 0:
                fb.normal_flip()
    return bm


def make_beam_between(p0, p1, width, height, omit="x"):
    """Horizontal rectangular beam spanning p0 -> p1 in XY at average Z."""
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = math.hypot(dv.x, dv.y)
    mid = (v0 + v1) * 0.5
    ang = math.atan2(dv.y, dv.x)
    return make_box(L, width, height, mid, rot=Matrix.Rotation(ang, 3, 'Z'), omit=omit)


def make_roof_ridge_rib(pts, hw=0.055, rh=0.075):
    """Lightweight open-bottom arched ridge beam along 3D polyline pts (from eave to apex)."""
    bm = bmesh.new()
    rings = []
    n = len(pts)
    for i, p in enumerate(pts):
        v = Vector(p)
        rad_xy = Vector((v.x, v.y, 0.0))
        if rad_xy.length < 1e-4:
            rad_xy = Vector((1.0, 0.0, 0.0))
        rad_xy.normalize()
        side = Vector((-rad_xy.y, rad_xy.x, 0.0))
        vL = bm.verts.new(v - side * hw)
        vM = bm.verts.new(v + Vector((0.0, 0.0, rh)))
        vR = bm.verts.new(v + side * hw)
        rings.append((vL, vM, vR))
    for i in range(n - 1):
        aL, aM, aR = rings[i]
        bL, bM, bR = rings[i + 1]
        for tri_q in ((aL, aM, bM, bL), (aM, aR, bR, bM)):
            f = bm.faces.new(tri_q)
            f.normal_update()
            if f.normal.z < 0:
                f.normal_flip()
    # Eave front end cap (막새)
    eL, eM, eR = rings[0]
    fe = bm.faces.new((eL, eR, eM))
    fe.normal_update()
    if fe.normal.x * pts[0][0] + fe.normal.y * pts[0][1] < 0:
        fe.normal_flip()
    return bm


def finalize_and_export(filename, bm, cmap, roughness=0.55, metallic=0.20,
                        illustrative=False, giwa_colors=(), finishes=(), side_normals=None):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    if side_normals:
        normals_by_index = {vertex.index: normal for vertex, normal in side_normals.items()}
        mesh.normals_split_custom_set([
            normals_by_index.get(mesh.loops[i].vertex_index, (0, 0, 0))
            if polygon.use_smooth else (0, 0, 0)
            for polygon in mesh.polygons for i in polygon.loop_indices
        ])
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    if giwa_colors:
        finishes = (("UnglazedGiwa", giwa_colors, 0.92, 0.0), *finishes)
    for name, palette, finish_roughness, finish_metallic in finishes:
        material_index = len(mesh.materials)
        mesh.materials.append(make_pbr_material(name, finish_roughness, finish_metallic))
        for polygon in mesh.polygons:
            if all(idx_cols[index] in palette for index in polygon.vertices):
                polygon.material_index = material_index
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)
    if illustrative:
        obj["provenance"] = "illustrative"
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
        export_texcoords=False,
        export_attributes=True,
        export_extras=illustrative,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    print(f"[gen_seoul_parks_and_entries] {filename:24s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB")
    return tris, fsize


# ── 1. Traditional Korean Hexagonal Timber Park Pavilion (육각정 / 정자) ─────────
# ~5.4m diameter x ~4.45m tall, open front entry bay at -Y (Three.js +Z), -0.45m skirt.
def sample_pavilion_pitch(profile):
    """Sample a quadratic height through the three existing radius/height knots."""
    outer, middle, inner = profile
    outer_slope = (middle[1] - outer[1]) / (middle[0] - outer[0])
    inner_slope = (inner[1] - middle[1]) / (inner[0] - middle[0])
    curvature = (inner_slope - outer_slope) / (inner[0] - outer[0])
    samples = []
    for start, end in zip(profile, profile[1:]):
        samples.append(start)
        for fraction in (1 / 3, 2 / 3):
            radius, height, lift = (a + (b - a) * fraction for a, b in zip(start, end))
            height += curvature * (radius - start[0]) * (radius - end[0])
            samples.append((radius, height, lift))
    return [*samples, inner]


def build_park_pavilion(exposed_rafters=False, tile_ends=False, matte_giwa=False,
                        chamfered_rafters=False, slim_fascia=False, beveled_coping=False,
                        eave_brackets=False, swept_pitch=False, jointed_plinth=False):
    beveled_coping = beveled_coping or jointed_plinth
    exposed_rafters = exposed_rafters or chamfered_rafters or slim_fascia or beveled_coping
    exposed_rafters = exposed_rafters or matte_giwa or eave_brackets or swept_pitch
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE_LT  = (0.66, 0.65, 0.62)  # Carved Korean granite plinth & steps
    GRANITE_DK  = (0.48, 0.47, 0.45)  # Shadowed stone pedestal & column bases (주춧돌)
    WOOD_DECK   = (0.56, 0.39, 0.23)  # Warm seasoned pine wooden deck & benches (마루)
    TIMBER_COL  = (0.48, 0.19, 0.14)  # Traditional crimson-brown stained timber columns (기둥)
    TIMBER_DK   = (0.30, 0.14, 0.10)  # Deep walnut structural rails & bench legs
    DANCH_GRN   = (0.20, 0.44, 0.32)  # Subtle celadon-green dancheong eaves frieze (단청 녹청)
    DANCH_OCH   = (0.72, 0.56, 0.28)  # Subtle warm-ochre dancheong accent trim
    DANCH_RED   = (0.58, 0.20, 0.16)  # Subtle crimson eaves ring beam (창방, lin diff < 0.29)
    RAFTER_PINE = (0.62, 0.43, 0.25)  # Warm seasoned-pine underside eave rafters (서까래)
    GIWA_DARK   = (0.145, 0.145, 0.150)  # Matte charcoal ceramic roof tiles (roughness ~0.79)
    GIWA_RIDGE  = (0.23, 0.23, 0.235)  # Matte weathered ceramic hip ridges & wave ribs
    LIME_TRIM   = (0.74, 0.72, 0.68)  # Subtle weathered warm-stone lime eave fascia collar
    FINIAL_STN  = (0.34, 0.35, 0.36)  # Carved stone/ceramic rooftop lotus finial (절병통)

    # 1) Raised carved granite hexagonal plinth (-0.45m .. +0.44m) + coping cap + pine deck
    if jointed_plinth:
        # Preserve the tapered wall envelope. Ease both stone arrises into a
        # shallow recessed bed joint above the nominal grade (Z=0).
        profile = (
            (-0.45, 0.0), (0.109, 0.0), (0.121, 0.030),
            (0.139, 0.030), (0.151, 0.0), (0.40, 0.0),
        )
        rings = [(z, 2.44 - 0.06 * (z + 0.45) / 0.85 - inset)
                 for z, inset in profile]
        for index, ((z_bot, r_bot), (z_top, r_top)) in enumerate(zip(rings, rings[1:])):
            color = (0.39, 0.38, 0.36) if index == 2 else GRANITE_DK
            add_part(bm, cmap, make_hex_ring(r_bot, r_top, z_bot, z_top, cap_top=False), color)
    else:
        add_part(bm, cmap, make_hex_ring(2.44, 2.38, -0.45, 0.40, cap_top=False), GRANITE_DK)
    if beveled_coping:
        # Ease the exposed upper arris while retaining the lower overhang and deck seat.
        add_part(bm, cmap, make_hex_ring(2.50, 2.485, 0.40, 0.46, cap_top=False), GRANITE_LT)
        add_part(bm, cmap, make_hex_ring(2.485, 2.462, 0.46, 0.48), GRANITE_LT)
    else:
        add_part(bm, cmap, make_hex_ring(2.50, 2.48, 0.40, 0.48), GRANITE_LT)
    add_part(bm, cmap, make_hex_ring(2.24, 2.22, 0.48, 0.54, cap_top=True), WOOD_DECK)

    # Front carved granite entry steps at -Y (2 tiers + flanking stone cheeks, -0.45m skirt)
    add_part(bm, cmap, make_box(1.42, 0.36, 0.74, (0.0, -2.26, -0.08), omit="br"), GRANITE_LT)
    add_part(bm, cmap, make_box(1.42, 0.36, 0.56, (0.0, -2.58, -0.17), omit="br"), GRANITE_LT)
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.16, 0.78, 0.90, (sx * 0.78, -2.40, 0.00), omit="b"), GRANITE_DK)

    # 2) 6 Crimson-brown stained timber columns (기둥) + granite bases (주춧돌) + capitals (주두)
    R_COL = 2.02
    # Give the illustrative preview rounder, red-ochre shafts and pale stone seats.
    column_color = (0.64, 0.25, 0.17) if exposed_rafters else TIMBER_COL
    column_base_color = (0.65, 0.63, 0.58) if exposed_rafters else GRANITE_DK
    column_segments = 10 if exposed_rafters else 6
    corners = [(math.cos(math.radians(k * 60.0)) * R_COL, math.sin(math.radians(k * 60.0)) * R_COL) for k in range(6)]
    for cx, cy in corners:
        add_part(bm, cmap, make_cyl(0.21, 0.16, 0.18, 6, (cx, cy, 0.57), cap_bot=False), column_base_color, smooth=True)
        add_part(bm, cmap, make_cyl(0.125, 0.115, 1.88, column_segments, (cx, cy, 1.60), cap=False),
                 column_color, smooth=True)
        add_part(bm, cmap, make_cyl(0.16, 0.21, 0.13, 6, (cx, cy, 2.54), cap=False), DANCH_GRN, smooth=True)

    # 3) Mitered Hexagonal Dancheong Eaves Beam Rings (창방 crimson + 평방 celadon + ochre trim)
    add_part(bm, cmap, make_hex_ring(2.12, 2.12, 2.34, 2.50, cap_top=False, cap_bot=True, hollow_inner=1.92), DANCH_RED)
    add_part(bm, cmap, make_hex_ring(2.18, 2.18, 2.50, 2.63, cap_top=False, cap_bot=False), DANCH_GRN)
    add_part(bm, cmap, make_hex_ring(2.24, 2.24, 2.63, 2.70, cap_top=False, cap_bot=False), DANCH_OCH)

    # 4) Perimeter wooden bench + slotted rail balustrade (평난간) on 5 bays (skip front bay 4!)
    for k in range(6):
        if k == 4:
            continue  # Front entry bay (-Y, 240 deg -> 300 deg) stays wide open!
        nk = (k + 1) % 6
        x0, y0 = corners[k]
        x1, y1 = corners[nk]
        mx, my = (x0 + x1) * 0.5, (y0 + y1) * 0.5
        mL = math.hypot(mx, my) or 1.0
        inx, iny = -mx / mL, -my / mL
        bx0, by0 = x0 * 0.90 + inx * 0.16, y0 * 0.90 + iny * 0.16
        bx1, by1 = x1 * 0.90 + inx * 0.16, y1 * 0.90 + iny * 0.16
        add_part(bm, cmap, make_beam_between((bx0, by0, 0.88), (bx1, by1, 0.88), 0.38, 0.06, omit="bx"), WOOD_DECK)
        add_part(bm, cmap, make_box(0.09, 0.32, 0.34, (mx + inx * 0.21, my + iny * 0.21, 0.69),
                                    rot=Matrix.Rotation(math.atan2(y1 - y0, x1 - x0), 3, 'Z'), omit="bt"), TIMBER_DK)
        # Top handrail + lower rail + 2 slender slotted balusters per bay
        add_part(bm, cmap, make_beam_between((x0, y0, 1.24), (x1, y1, 1.24), 0.095, 0.06, omit="bx"), TIMBER_COL)
        add_part(bm, cmap, make_beam_between((x0, y0, 0.94), (x1, y1, 0.94), 0.070, 0.05, omit="btx"), TIMBER_DK)
        for t in (0.34, 0.66):
            px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            add_part(bm, cmap, make_cyl(0.032, 0.032, 0.28, 4, (px, py, 1.09), cap=False), WOOD_DECK, smooth=True)

    # 5) Sweeping Matte Charcoal-Gray Upturned Korean Ceramic-Tile Hexagonal Hip Roof (기와 지붕)
    roof_tiers = [
        (2.88, 2.66, 0.18),   # Upturned outer eave tips (처마 반전!)
        (1.86, 3.16, 0.06),   # Concave sweeping mid-pitch
        (0.24, 4.02, 0.00),   # Crown collar under finial
    ]

    def build_hex_roof_shell(tiers, flip_down=False):
        rbm = bmesh.new()
        rings = []
        for rad, z_mid, lift in tiers:
            ring = []
            for k in range(6):
                a0 = math.radians(k * 60.0)
                a1 = math.radians(((k + 1) % 6) * 60.0)
                c0x, c0y = math.cos(a0) * rad, math.sin(a0) * rad
                c1x, c1y = math.cos(a1) * rad, math.sin(a1) * rad
                ring.append(rbm.verts.new((c0x, c0y, z_mid + lift)))
                ring.append(rbm.verts.new(((c0x + c1x) * 0.5, (c0y + c1y) * 0.5, z_mid)))
            rings.append(ring)
        for ti in range(len(rings) - 1):
            r0, r1 = rings[ti], rings[ti + 1]
            for i in range(12):
                ni = (i + 1) % 12
                f = rbm.faces.new((r0[i], r1[i], r1[ni], r0[ni]) if flip_down else (r0[i], r0[ni], r1[ni], r1[i]))
                f.normal_update()
                if (not flip_down and f.normal.z < 0) or (flip_down and f.normal.z > 0):
                    f.normal_flip()
        return rbm

    roof_profile = sample_pavilion_pitch(roof_tiers) if swept_pitch else roof_tiers
    add_part(bm, cmap, build_hex_roof_shell(roof_profile), GIWA_DARK, smooth=False)
    eave_radius, eave_height, eave_lift = roof_tiers[0]
    fascia_inset = 0.985
    fascia_depth = 0.040 if slim_fascia else 0.065
    soffit = [(eave_radius * fascia_inset, eave_height - fascia_depth, eave_lift),
              (2.04, 2.70, 0.02)]
    add_part(bm, cmap, build_hex_roof_shell(soffit, flip_down=True), RAFTER_PINE)
    if exposed_rafters:
        add_pavilion_rafter_tails(bm, cmap, soffit, chamfered_rafters)
    if eave_brackets:
        for cx, cy in corners:
            arm = make_pavilion_eave_bracket(math.atan2(cy, cx))
            add_part(bm, cmap, arm, DANCH_RED)

    # The preview rounds the lower edge into the soffit while keeping both
    # boundary rings aligned with the existing roof and soffit shells.
    fascia_bm = bmesh.new()
    profile = [(1.0, 0.0), (fascia_inset, fascia_depth)]
    if exposed_rafters:
        eased_edge = [(1.0, 0.040), (0.997, 0.053), (0.992, 0.061)]
        profile[1:1] = [(inset, drop * (fascia_depth / 0.065)) for inset, drop in eased_edge]
    rings = [[] for _ in profile]
    for k in range(6):
        a0 = math.radians(k * 60.0)
        a1 = math.radians(((k + 1) % 6) * 60.0)
        c0x, c0y = math.cos(a0) * eave_radius, math.sin(a0) * eave_radius
        c1x, c1y = math.cos(a1) * eave_radius, math.sin(a1) * eave_radius
        for px, py, pz in ((c0x, c0y, eave_height + eave_lift),
                          ((c0x + c1x) * 0.5, (c0y + c1y) * 0.5, eave_height)):
            for ring, (inset, drop) in zip(rings, profile):
                ring.append(fascia_bm.verts.new((px * inset, py * inset, pz - drop)))
    for upper, lower in zip(rings, rings[1:]):
        for i in range(12):
            ni = (i + 1) % 12
            f = fascia_bm.faces.new((lower[i], lower[ni], upper[ni], upper[i]))
            f.normal_update()
            midpoint = (upper[i].co + upper[ni].co) * 0.5
            if f.normal.xy.dot(midpoint.xy) < 0:
                f.normal_flip()
    add_part(bm, cmap, fascia_bm, LIME_TRIM)

    # 6 Prominent Curved Corner Hip Ridge Beams (추녀마루) + 2 symmetrical sukiwa tile ribs per slope (smooth-shared verts!)
    for k in range(6):
        a0 = math.radians(k * 60.0)
        a1 = math.radians(((k + 1) % 6) * 60.0)
        c0x, c0y = math.cos(a0), math.sin(a0)
        c1x, c1y = math.cos(a1), math.sin(a1)
        hip_profile = [(2.93, 2.85, 0.0), (1.88, 3.22, 0.0), (0.24, 4.02, 0.0)]
        if swept_pitch:
            hip_profile = sample_pavilion_pitch(hip_profile)
        hip_pts = [(c0x * radius, c0y * radius, height) for radius, height, _ in hip_profile]
        add_part(bm, cmap, make_roof_ridge_rib(hip_pts, hw=0.068, rh=0.095), GIWA_RIDGE, smooth=True)
        for u in (1.0 / 3.0, 2.0 / 3.0):
            rx = c0x * (1.0 - u) + c1x * u
            ry = c0y * (1.0 - u) + c1y * u
            # Exact flush height on the 2-panel upturned hex face at u=1/3 or 2/3 -> z_mid + lift/3
            rib_pts = [(rx * radius, ry * radius, height + lift / 3.0)
                       for radius, height, lift in roof_profile]
            add_part(bm, cmap, make_roof_ridge_rib(rib_pts, hw=0.044, rh=0.056), GIWA_RIDGE, smooth=True)
        if tile_ends:
            add_pavilion_tile_ends(bm, cmap, a0, a1, roof_tiers[0])

    # 6) Carved Rooftop Lotus Finial (절병통, z = 4.00 .. 4.46m)
    add_part(bm, cmap, make_cyl(0.30, 0.24, 0.10, 6, (0, 0, 4.04), cap_bot=False), GIWA_RIDGE)
    add_part(bm, cmap, make_cyl(0.14, 0.19, 0.16, 6, (0, 0, 4.16), cap_bot=False), FINIAL_STN, smooth=True)
    add_part(bm, cmap, make_cyl(0.19, 0.05, 0.20, 6, (0, 0, 4.34), cap_bot=False), FINIAL_STN, smooth=True)

    filename = "park-pavilion-illustrative-rafters.glb" if exposed_rafters else "park-pavilion.glb"
    if chamfered_rafters:
        filename = "park-pavilion-illustrative-chamfered-rafters.glb"
    if tile_ends:
        filename = "park-pavilion-illustrative-tile-ends.glb"
    if matte_giwa:
        filename = "park-pavilion-illustrative-matte-giwa.glb"
    if slim_fascia:
        filename = "park-pavilion-illustrative-slim-fascia.glb"
    if beveled_coping:
        filename = "park-pavilion-illustrative-beveled-coping.glb"
    if eave_brackets:
        filename = "park-pavilion-illustrative-eave-brackets.glb"
    if swept_pitch:
        filename = "park-pavilion-illustrative-swept-pitch.glb"
    if jointed_plinth:
        filename = "park-pavilion-illustrative-jointed-plinth.glb"
    return finalize_and_export(filename, bm, cmap, roughness=0.79, metallic=0.06,
                               illustrative=exposed_rafters or tile_ends,
                               giwa_colors=(GIWA_DARK, GIWA_RIDGE) if matte_giwa else ())


def make_pavilion_eave_bracket(angle):
    # The heel seats inside the column capital. The rising top enters the soffit.
    # The lower profile leaves a visible rounded shoulder beneath each roof hip.
    profile = [
        (1.98, 2.48), (2.14, 2.48), (2.27, 2.51), (2.38, 2.57),
        (2.46, 2.65), (2.49, 2.72), (2.46, 2.78), (1.98, 2.73),
    ]
    bracket = bmesh.new()
    rotation = Matrix.Rotation(angle, 3, 'Z')
    left, right = [
        [bracket.verts.new(rotation @ Vector((radius, offset, height)))
         for radius, height in profile]
        for offset in (-0.075, 0.075)
    ]
    bracket.faces.new(left)
    bracket.faces.new(right[::-1])
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        bracket.faces.new((left[i], right[i], right[j], left[j]))
    bmesh.ops.recalc_face_normals(bracket, faces=bracket.faces)
    return bracket


def add_pavilion_tile_ends(bm, cmap, a0, a1, eave):
    radius, height, lift = eave
    start = Vector((math.cos(a0), math.sin(a0), 0)) * radius
    end = Vector((math.cos(a1), math.sin(a1), 0)) * radius
    outward = (start + end).normalized()
    rotation = outward.to_track_quat("Z", "Y").to_matrix()
    # The backs seat into the roof and fascia. Tile centers follow the
    # upturned eave and line up with both existing ribs at thirds of each bay.
    for index in range(1, 9):
        fraction = index / 9
        center = start.lerp(end, fraction) - outward * 0.026
        center.z = height + lift * abs(2 * fraction - 1) + 0.014
        clay = (0.25, 0.245, 0.238) if index in (3, 6) else (0.22, 0.218, 0.214)
        add_part(bm, cmap, make_cyl(0.070, 0.058, 0.104, 8, center, rot=rotation,
                                   cap_bot=False), clay)


def add_pavilion_rafter_tails(bm, cmap, soffit, chamfered=False):
    # Fan across each hip face. Keep the ends behind the fascia and bury
    # the top of each timber in the soffit to avoid flush, overlapping faces.
    tail_color = (0.72, 0.51, 0.30)
    for side in range(6):
        start = side * math.tau / 6
        end = (side + 1) * math.tau / 6
        corner_a = Vector((math.cos(start), math.sin(start)))
        corner_b = Vector((math.cos(end), math.sin(end)))
        for fraction in (0.12, 0.31, 0.50, 0.69, 0.88):
            direction = corner_a.lerp(corner_b, fraction)
            corner_lift = abs(2 * fraction - 1)
            points = []
            for inset in (0.06, 0.80):
                radius, height, lift = (
                    outer + inset * (inner - outer)
                    for outer, inner in zip(*soffit)
                )
                xy = direction * radius
                points.append(Vector((xy.x, xy.y, height + lift * corner_lift - 0.028)))
            span = points[1] - points[0]
            center = (points[0] + points[1]) * 0.5
            rotation = span.to_track_quat("X", "Z").to_matrix()
            if chamfered:
                tail = make_box(span.length, 0.085, 0.11, (0, 0, 0))
                # Local -X points toward the eave. Ease the exposed end only.
                rim = [edge for edge in tail.edges if all(v.co.x < 0 for v in edge.verts)]
                bmesh.ops.bevel(tail, geom=rim, offset=0.010, segments=1, affect='EDGES')
                bmesh.ops.transform(tail, matrix=Matrix.Translation(center) @ rotation.to_4x4(),
                                    verts=tail.verts)
            else:
                tail = make_box(span.length, 0.085, 0.11, center, rot=rotation)
            add_part(bm, cmap, tail, tail_color)


# ── 2. Seoul Park Bench + Bronze Lantern + Park Trail Signboard (벤치+공원등+안내판) ──
# ~2.9m total span along X, front facing -Y (Three.js +Z), -0.25m burial skirts.
def make_lantern_hood(px, py):
    hood = bmesh.new()
    # Fold the underside into a short fascia before the sloped upper shell.
    # Keep the original maximum radius and the bearing plane on the glazing.
    profile = ((0.202, 2.56), (0.210, 2.566), (0.210, 2.579), (0.065, 2.70))
    # Match the hexagonal cone used for the baseline hood and glazing.
    angles = [(i + 0.5) * math.tau / 6 for i in range(6)]
    corners = [(math.cos(angle), math.sin(angle)) for angle in angles]
    rings = [
        [hood.verts.new((px + radius * x, py + radius * y, z)) for x, y in corners]
        for radius, z in profile
    ]
    hood.faces.new(list(reversed(rings[0])))
    for lower, upper in zip(rings, rings[1:]):
        for i in range(6):
            j = (i + 1) % 6
            hood.faces.new((lower[i], lower[j], upper[j], upper[i]))
    hood.faces.new(rings[-1])
    return hood


def build_park_bench_lamp(*, formed_rim=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CEDAR_LT   = (0.64, 0.42, 0.23)  # Warm oiled cedar/teak wooden bench slats
    CEDAR_DK   = (0.46, 0.29, 0.15)  # Deeper cedar slat variation & signboard frame
    BRONZE_DK  = (0.16, 0.15, 0.14)  # Classic Seoul dark-bronze cast-iron lamp & bench legs
    BRONZE_MID = (0.28, 0.25, 0.22)  # Decorative lamp collar rings & armrests
    LANTERN_GL = (0.99, 0.89, 0.62)  # Frosted warm-amber lantern glass (triggers wG at night ONLY!)
    MAP_BG     = (0.85, 0.84, 0.79)  # Crisp cream park map panel (lin < 0.70, safe!)
    MAP_HDR    = (0.16, 0.40, 0.25)  # Seoul Park forest-green signboard header
    MAP_PATH   = (0.56, 0.68, 0.46)  # Stylized park lawn accent on trail map

    # 1) Warm Cedar-Slatted Park Bench (centered at x = -0.28m, width 1.80m, front facing -Y)
    bx_c = -0.28
    for lx in (bx_c - 0.78, bx_c, bx_c + 0.78):
        add_part(bm, cmap, make_box(0.054, 0.054, 0.68, (lx, -0.22, 0.09), omit="bt"), BRONZE_DK)
        add_part(bm, cmap, make_box(0.054, 0.054, 0.68, (lx,  0.22, 0.09), omit="bt"), BRONZE_DK)
        add_part(bm, cmap, make_box(0.050, 0.50, 0.048, (lx,  0.00, 0.41), omit="b"), BRONZE_DK)
        add_part(bm, cmap, make_strut((lx, 0.22, 0.41), (lx, 0.34, 0.86), 0.025, 3, cap=False), BRONZE_DK)
        if abs(lx - bx_c) > 0.1:
            add_part(bm, cmap, make_box(0.048, 0.42, 0.040, (lx, -0.01, 0.62), omit="b"), BRONZE_MID)
            add_part(bm, cmap, make_strut((lx, -0.20, 0.41), (lx, -0.20, 0.62), 0.020, 3, cap=False), BRONZE_DK)

    # 4 Warm cedar seat slats + 3 angled backrest slats (omit underside faces for crisp silhouette)
    for k, (sy, sz) in enumerate(((-0.20, 0.455), (-0.07, 0.448), (0.06, 0.441), (0.19, 0.434))):
        add_part(bm, cmap, make_box(1.80, 0.096, 0.036, (bx_c, sy, sz), omit="b"), CEDAR_LT if (k & 1) == 0 else CEDAR_DK)

    back_rot = Matrix.Rotation(math.radians(-14.0), 3, 'X')
    for k, (sy, sz) in enumerate(((0.25, 0.57), (0.285, 0.70), (0.32, 0.83))):
        add_part(bm, cmap, make_box(1.80, 0.034, 0.096, (bx_c, sy, sz), rot=back_rot), CEDAR_LT if k != 1 else CEDAR_DK)

    # 2) Classic Dark-Bronze Seoul Park Pedestrian Lantern (공원등, at x = +1.06m, y = +0.10m, H = 2.79m)
    px, py = 1.06, 0.10
    add_part(bm, cmap, make_cyl(0.145, 0.140, 0.28, 6, (px, py, -0.11), cap=False), BRONZE_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.155, 0.112, 0.44, 6, (px, py, 0.24), cap_bot=False), BRONZE_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.124, 0.072, 0.12, 6, (px, py, 0.52), cap_bot=False), BRONZE_MID, smooth=True)
    add_part(bm, cmap, make_cyl(0.056, 0.042, 1.53, 6, (px, py, 1.345), cap=False), BRONZE_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.068, 0.068, 0.055, 6, (px, py, 1.32), cap_bot=False), BRONZE_MID, smooth=True)
    add_part(bm, cmap, make_cyl(0.058, 0.138, 0.12, 6, (px, py, 2.16)), BRONZE_MID)

    # Hexagonal Frosted-Glass Lantern Head (z = 2.22 .. 2.56m -> cleanly above 2.20m wG threshold, golden-amber at night!)
    add_part(bm, cmap, make_cyl(0.118, 0.152, 0.34, 6, (px, py, 2.39), cap=False), LANTERN_GL)
    for k in range(6):
        a = math.radians(k * 60.0)
        ca, sa = math.cos(a), math.sin(a)
        add_part(bm, cmap, make_strut((px + ca * 0.124, py + sa * 0.124, 2.21),
                                      (px + ca * 0.158, py + sa * 0.158, 2.57), 0.012, 3, cap=False), BRONZE_DK)
    hood = (make_lantern_hood(px, py) if formed_rim
            else make_cyl(0.21, 0.065, 0.14, 6, (px, py, 2.63), cap_bot=True))
    add_part(bm, cmap, hood, BRONZE_DK)
    add_part(bm, cmap, make_cyl(0.040, 0.012, 0.10, 5, (px, py, 2.74), cap_bot=False), BRONZE_MID, smooth=True)

    # 3) Compact Wood & Bronze Park Trail Signboard Post (안내판, at x = -1.46m, y = +0.12m, H = 1.48m)
    sx, sy = -1.46, 0.12
    for dx in (-0.28, 0.28):
        add_part(bm, cmap, make_box(0.052, 0.052, 1.72, (sx + dx, sy, 0.61), omit="bt"), BRONZE_DK)
    add_part(bm, cmap, make_box(0.62, 0.064, 0.56, (sx, sy, 1.15), omit="t"), CEDAR_DK)
    add_part(bm, cmap, make_box(0.68, 0.108, 0.044, (sx, sy, 1.45), omit="b"), BRONZE_DK)
    for f_s in (-1.0, 1.0):
        fy = sy + f_s * 0.036
        add_part(bm, cmap, make_quad_xz(sx - 0.25, sx + 0.25, 0.92, 1.38, fy, f_s), MAP_BG)
        add_part(bm, cmap, make_quad_xz(sx - 0.25, sx + 0.25, 1.28, 1.38, fy + f_s * 0.004, f_s), MAP_HDR)
        add_part(bm, cmap, make_quad_xz(sx - 0.18, sx + 0.16, 0.98, 1.22, fy + f_s * 0.004, f_s), MAP_PATH)

    filename = ("park-bench-lamp-illustrative-formed-rim.glb" if formed_rim
                else "park-bench-lamp.glb")
    return finalize_and_export(filename, bm, cmap, roughness=0.58, metallic=0.22,
                               illustrative=formed_rim)


# ── 3. Korean Brand Apartment Complex Entrance Portal (한국 아파트 정문 문주) ──────
# ~7.6m span x ~4.4m tall x ~1.8m frontage depth, front facing -Y (Three.js +Z), -0.55m skirt.
def build_apt_gate():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    LIMESTONE  = (0.81, 0.77, 0.70)  # Warm champagne-limestone architectural cladding
    LIME_SHAD  = (0.71, 0.67, 0.61)  # Recessed limestone coping step tone
    GRANITE_DK = (0.20, 0.21, 0.23)  # Honed charcoal-granite plinth & planter walls
    TITANIUM   = (0.56, 0.54, 0.50)  # Brushed warm-titanium chamfer trims & plaque frame
    GOLD_ACC   = (0.74, 0.64, 0.44)  # Champagne-gold architectural brand accent line
    SOFFIT_DK  = (0.14, 0.15, 0.17)  # Dark recessed aluminum soffit deck
    LED_COVE   = (0.95, 0.90, 0.70)  # Warm-white architectural linear LED cove (wG -> uN night/dusk ONLY, 0 daylight glow!)
    SOIL_DK    = (0.17, 0.14, 0.11)  # Planter mulch bed
    SHRUB_DK   = (0.14, 0.28, 0.13)  # Shaded lower boxwood hedge foliage (회양목 생울타리)
    SHRUB_MID  = (0.20, 0.37, 0.17)  # Mid lush sheared boxwood cushion
    SHRUB_LT   = (0.27, 0.46, 0.21)  # Sunlit manicured flat boxwood crown

    # 1) Twin Sculpted Champagne-Limestone & Charcoal-Granite Pylons (x = ±2.44m, portal span 3.80m!)
    for sx in (-1.0, 1.0):
        px = sx * 2.44
        add_part(bm, cmap, make_box(1.18, 1.18, 1.19, (px, 0.0, 0.045), omit="b"), GRANITE_DK)
        add_part(bm, cmap, make_box(1.04, 1.02, 2.92, (px, 0.0, 2.10), omit="bt"), LIMESTONE)
        add_part(bm, cmap, make_box(0.14, 0.86, 2.92, (px - sx * 0.50, 0.0, 2.10), omit="bt"), GRANITE_DK)
        add_part(bm, cmap, make_box(0.06, 1.08, 2.92, (px - sx * 0.42, 0.0, 2.10), omit="bt"), TITANIUM)
        # Flush vertical dark architectural reveal flute + gold hairline on front & rear faces
        for sy in (-1.0, 1.0):
            add_part(bm, cmap, make_quad_xz(px + sx * 0.04, px + sx * 0.20, 0.68, 3.52, sy * 0.515, sy), GRANITE_DK)
            add_part(bm, cmap, make_quad_xz(px + sx * 0.20, px + sx * 0.25, 0.68, 3.52, sy * 0.518, sy), GOLD_ACC)

        # Visible charcoal-granite planter wing boxes on outer sides (x = ±3.42m, z = -0.55 .. +0.60m)
        wx = sx * 3.42
        add_part(bm, cmap, make_box(0.96, 1.08, 1.07, (wx, 0.0, -0.015), omit="bt"), GRANITE_DK)
        add_part(bm, cmap, make_box(1.02, 1.14, 0.08, (wx, 0.0, 0.56), omit="b"), LIME_SHAD)
        add_part(bm, cmap, make_quad_xy(wx - 0.43, wx + 0.43, -0.48, 0.48, 0.605), SOIL_DK)
        # Authentic flat-topped manicured rectangular/cushion Korean boxwood hedges (회양목 생울타리)
        add_part(bm, cmap, make_box(0.80, 0.92, 0.22, (wx, 0.0, 0.71), omit="bt"), SHRUB_DK)
        add_part(bm, cmap, make_box(0.84, 0.96, 0.21, (wx, 0.0, 0.915), omit="b"), SHRUB_MID)
        add_part(bm, cmap, make_box(0.76, 0.88, 0.08, (wx, 0.0, 1.05), omit="b"), SHRUB_LT)
        for oy in (-0.21, 0.21):
            add_part(bm, cmap, make_box(0.68, 0.38, 0.045, (wx, oy, 1.105), omit="b"), SHRUB_LT if oy < 0 else SHRUB_MID)

    # 2) Cantilevered Horizontal Architectural Fascia Canopy (7.60m x 1.76m depth, z = 3.48 .. 4.40m)
    add_part(bm, cmap, make_box(7.36, 1.62, 0.18, (0.0, 0.0, 3.57), omit="t"), SOFFIT_DK)
    for lx in (-1.45, -0.48, 0.48, 1.45):
        add_part(bm, cmap, make_box(0.09, 1.48, 0.055, (lx, 0.0, 3.465), omit="t"), TITANIUM)

    # Crisp Warm-White Architectural Linear LED Accent Cove Strips underneath canopy (front + rear soffit)
    for sy in (-1.0, 1.0):
        add_part(bm, cmap, make_box(6.90, 0.10, 0.048, (0.0, sy * 0.70, 3.465), omit="t"), LED_COVE)

    # Main cantilevered champagne-limestone upper fascia monolith + stepped titanium cap
    add_part(bm, cmap, make_box(7.56, 1.74, 0.66, (0.0, 0.0, 3.99), omit="t"), LIMESTONE)
    add_part(bm, cmap, make_box(7.68, 1.82, 0.08, (0.0, 0.0, 4.36)), TITANIUM)
    add_part(bm, cmap, make_box(7.60, 1.78, 0.05, (0.0, 0.0, 3.68), omit="t"), GRANITE_DK)

    # Signature Centered Metallic Brand Plaque Strip (front -Y & rear +Y faces of canopy)
    for sy in (-1.0, 1.0):
        fy = sy * 0.876
        add_part(bm, cmap, make_quad_xz(-1.68, 1.68, 3.83, 4.17, fy, sy), GRANITE_DK)
        add_part(bm, cmap, make_quad_xz(-1.70, 1.70, 4.15, 4.185, fy + sy * 0.005, sy), GOLD_ACC)
        add_part(bm, cmap, make_quad_xz(-1.70, 1.70, 3.815, 3.85, fy + sy * 0.005, sy), GOLD_ACC)
        for bx in (-1.05, -0.52, 0.0, 0.52, 1.05):
            add_part(bm, cmap, make_quad_xz(bx - 0.16, bx + 0.16, 3.94, 4.06, fy + sy * 0.006, sy), LIMESTONE)

    return finalize_and_export("apt-gate.glb", bm, cmap, roughness=0.48, metallic=0.28)


# ── 4. Korean Villa / Seongsu Brick-Loft Street Entry & Glass Stair-Core Portal ──
# ~3.4m wide x ~5.6m tall x ~1.3m deep (wall plane y=0, projecting to -Y = Three.js +Z, -0.40m skirt).
def make_folded_villa_canopy():
    # Side section in (depth, height). The nose drops below the level soffit
    # and folds back up before the horizontal run to the wall.
    profile = (
        (-0.27, 2.545), (-1.29, 2.485), (-1.29, 2.370),
        (-1.25, 2.370), (-1.25, 2.400), (-0.27, 2.400),
    )
    mesh = bmesh.new()
    left, right = [
        [mesh.verts.new((x, y, z)) for y, z in profile]
        for x in (-1.42, 1.42)
    ]
    mesh.faces.new(left)
    mesh.faces.new(right[::-1])
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        mesh.faces.new((left[i], right[i], right[j], left[j]))
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    return mesh


def build_villa_stair_entry(folded_canopy=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}

    BRICK_RED  = (0.64, 0.30, 0.21)  # Rich warm Korean clay red-brick pilasters (readable in north shadow!)
    BRICK_DK   = (0.48, 0.22, 0.16)  # Deeper shadowed brick reveal bands
    BASALT_DK  = (0.19, 0.20, 0.22)  # Charcoal-basalt stone plinth, belt courses & window casing
    CONCRETE   = (0.62, 0.61, 0.59)  # Brushed concrete entrance step & landing pad
    ALUM_BRUSH = (0.74, 0.77, 0.80)  # Crisp brushed-aluminum security door trim & mailbox bank
    STEEL_DK   = (0.15, 0.17, 0.20)  # Sleek dark-steel rain canopy & door frame
    DOOR_GLASS = (0.18, 0.34, 0.48)  # Tinted security glass (c.b > c.r -> crisp subtle specular!)
    ADDR_NAVY  = (0.10, 0.26, 0.52)  # Authentic Korean navy-blue road-name address plaque (도로명주소)
    STAIR_GL   = (0.96, 0.88, 0.68)  # 2F Frosted stair-core glass (triggers warm night glow wG ONLY!)
    LED_DOWN   = (0.95, 0.89, 0.70)  # Rain canopy warm recessed downlight strip (wG -> uN dusk/night ONLY!)

    # 1) Foundation Plinth + Concrete Entrance Step (-0.40m skirt, flush into wall at y = +0.18m)
    add_part(bm, cmap, make_box(3.44, 0.72, 0.56, (0.0, -0.18, -0.12), omit="br"), BASALT_DK)
    add_part(bm, cmap, make_box(2.56, 0.56, 0.52, (0.0, -0.78, -0.14), omit="br"), CONCRETE)

    # 2) Warm Red-Brick Architectural Pilaster Frame (x = ±1.42m, z = 0.16 .. 5.44m) + backing wall
    add_part(bm, cmap, make_box(2.40, 0.26, 5.28, (0.0, 0.05, 2.80), omit="br"), BASALT_DK)
    for sx in (-1.0, 1.0):
        px = sx * 1.42
        add_part(bm, cmap, make_box(0.58, 0.62, 5.28, (px, -0.13, 2.80), omit="br"), BRICK_RED)
        for rz in (1.35, 3.95):
            add_part(bm, cmap, make_box(0.60, 0.64, 0.08, (px, -0.13, rz), omit="r"), BRICK_DK)

    # Horizontal charcoal-basalt lintel / belt course & roof cornice coping cap
    add_part(bm, cmap, make_box(3.48, 0.68, 0.22, (0.0, -0.15, 2.56), omit="r"), BASALT_DK)
    add_part(bm, cmap, make_box(3.54, 0.74, 0.20, (0.0, -0.17, 5.50), omit="r"), BASALT_DK)
    # Korean navy-blue road-name address plaque on left brick pilaster (도로명주소 명판)
    add_part(bm, cmap, make_quad_xz(-1.56, -1.28, 1.72, 1.92, -0.445, -1.0), ADDR_NAVY)

    # 3) Ground-Floor Brushed-Aluminum & Glass 공동현관 Security Door (x = -1.04 .. +0.42m, z = 0.16 .. 2.38m)
    add_part(bm, cmap, make_box(1.52, 0.16, 2.26, (-0.31, -0.16, 1.29), omit="br"), STEEL_DK)
    add_part(bm, cmap, make_quad_xz(-0.96, -0.02, 0.38, 2.24, -0.245, -1.0), DOOR_GLASS)
    add_part(bm, cmap, make_quad_xz( 0.06,  0.36, 0.38, 2.24, -0.245, -1.0), DOOR_GLASS)
    add_part(bm, cmap, make_box(1.42, 0.04, 0.20, (-0.31, -0.25, 0.28), omit="r"), ALUM_BRUSH)
    add_part(bm, cmap, make_box(0.06, 0.05, 2.16, ( 0.02, -0.25, 1.29), omit="r"), ALUM_BRUSH)
    add_part(bm, cmap, make_box(0.045, 0.08, 0.78, (-0.12, -0.29, 1.20), omit="r"), ALUM_BRUSH)

    # Right Vestibule Wall: Digital Keypad / Intercom (로비폰) + Recessed Stainless Mailbox Bank (우편함)
    add_part(bm, cmap, make_box(0.64, 0.18, 2.24, (0.80, -0.15, 1.28), omit="br"), BRICK_DK)
    add_part(bm, cmap, make_box(0.24, 0.06, 0.32, (0.68, -0.26, 1.42), omit="r"), STEEL_DK)
    add_part(bm, cmap, make_quad_xz(0.60, 0.76, 1.32, 1.52, -0.295, -1.0), ALUM_BRUSH)
    add_part(bm, cmap, make_box(0.54, 0.07, 0.58, (0.80, -0.26, 0.85), omit="r"), ALUM_BRUSH)
    for row_z in (0.68, 0.85, 1.02):
        add_part(bm, cmap, make_quad_xz(0.57, 1.03, row_z - 0.022, row_z + 0.022, -0.300, -1.0), STEEL_DK)
    add_part(bm, cmap, make_quad_xz(0.79, 0.81, 0.58, 1.12, -0.302, -1.0), STEEL_DK)

    # 4) Projecting Sleek Dark-Steel Entrance Rain Canopy (캐노피, y = -0.35 .. -1.28m, z = 2.40 .. 2.52m)
    canopy = (make_folded_villa_canopy() if folded_canopy
              else make_box(2.84, 1.02, 0.12, (0.0, -0.78, 2.46)))
    add_part(bm, cmap, canopy, STEEL_DK)
    add_part(bm, cmap, make_box(2.20, 0.14, 0.04, (0.0, -0.72, 2.39), omit="t"), LED_DOWN)
    rod_end_z = 2.48 if folded_canopy else 2.50
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_strut((sx * 1.28, -0.44, 3.06),
                                     (sx * 1.28, -1.16, rod_end_z), 0.024, 4, cap=False),
                 ALUM_BRUSH)

    # 5) Second-Story Vertical Glass-Block / Mullioned Stair-Core Window (계단실 유리창, z = 2.74 .. 5.26m)
    add_part(bm, cmap, make_box(2.26, 0.24, 2.54, (0.0, -0.20, 4.00), omit="r"), STEEL_DK)
    add_part(bm, cmap, make_quad_xz(-1.05, 1.05, 2.80, 5.20, -0.325, -1.0), STAIR_GL)
    for mx in (-0.35, 0.35):
        add_part(bm, cmap, make_box(0.065, 0.08, 2.44, (mx, -0.34, 4.00), omit="r"), STEEL_DK)
    for mz in (3.40, 4.00, 4.60):
        add_part(bm, cmap, make_box(2.16, 0.08, 0.065, (0.0, -0.34, mz), omit="r"), STEEL_DK)

    filename = ("villa-stair-entry-illustrative-folded-canopy.glb" if folded_canopy
                else "villa-stair-entry.glb")
    return finalize_and_export(filename, bm, cmap, roughness=0.62, metallic=0.22,
                               illustrative=folded_canopy)


def main():
    build_park_pavilion()
    build_park_bench_lamp()
    build_apt_gate()
    build_villa_stair_entry()


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args == ["--illustrative-rafters"]:
        build_park_pavilion(exposed_rafters=True)
    elif args == ["--illustrative-chamfered-rafters"]:
        build_park_pavilion(chamfered_rafters=True)
    elif args == ["--illustrative-tile-ends"]:
        build_park_pavilion(exposed_rafters=True, tile_ends=True)
    elif args == ["--illustrative-matte-giwa"]:
        build_park_pavilion(matte_giwa=True)
    elif args == ["--illustrative-slim-fascia"]:
        build_park_pavilion(slim_fascia=True)
    elif args == ["--illustrative-beveled-coping"]:
        build_park_pavilion(beveled_coping=True)
    elif args == ["--illustrative-eave-brackets"]:
        build_park_pavilion(eave_brackets=True)
    elif args == ["--illustrative-swept-pitch"]:
        build_park_pavilion(swept_pitch=True)
    elif args == ["--illustrative-jointed-plinth"]:
        build_park_pavilion(jointed_plinth=True)
    elif args == ["--illustrative-villa-canopy"]:
        build_villa_stair_entry(folded_canopy=True)
    elif args == ["--illustrative-lantern-rim"]:
        build_park_bench_lamp(formed_rim=True)
    elif not args:
        main()
    else:
        raise SystemExit("Expected --illustrative-rafters, --illustrative-chamfered-rafters, --illustrative-tile-ends, "
                         "--illustrative-matte-giwa, --illustrative-slim-fascia, "
                         "--illustrative-beveled-coping, --illustrative-eave-brackets, "
                         "--illustrative-swept-pitch, --illustrative-jointed-plinth, "
                         "--illustrative-villa-canopy, --illustrative-lantern-rim or no arguments")
