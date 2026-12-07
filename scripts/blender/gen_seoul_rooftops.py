"""
scripts/blender/gen_seoul_rooftops.py — Blender 4.0.2 Headless Seoul High-Rise Rooftop & Crown Asset Pack

Generates 3 compact, photorealistic Korean skyscraper rooftop assemblies (1:1 meters vertically,
10m x 10m canonical horizontal footprint, Three.js Y-up via export_yup=True):
  1. public/models/roof-helipad.glb     — Elevated Korean emergency helipad deck + yellow H/circle + safety apron + 4 red beacons
  2. public/models/roof-hvac-tower.glb  — Corrugated louver mechanical penthouse + twin cylindrical cooling towers + ducts + beacons
  3. public/models/roof-crown-frame.glb — Architectural steel/aluminum crown trellis + vertical fins + twin red-tipped antenna masts

All 3 models:
  - Local origin (0, 0, 0) at roof slab surface (y = 0) with -0.35m embedded concrete/steel skirt (zero floating)
  - Central core cleanly encloses chunk-worker's 3.0m rooftop box with zero Z-fighting
  - Single merged mesh 'Rooftop' per GLB (< 700 tris, < 35 KB each) for 1 InstancedMesh Draw Call per type
  - Aviation obstruction beacon domes tagged with crimson sRGB (0.98, 0.10, 0.08) for zero-DC shader glow

Usage:
  blender --background --python scripts/blender/gen_seoul_rooftops.py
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


def make_pbr_material(name, roughness=0.58, metallic=0.22):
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


def add_part(bm, color_map, temp_bm, rgb, smooth=False):
    vmap = {}
    for v in temp_bm.verts:
        nv = bm.verts.new(v.co)
        vmap[v] = nv
        color_map[nv] = rgb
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
    return bm


def make_ring_band(r_in, r_out, z_bot, z_top, segs, cx=0.0, cy=0.0):
    """Flat annular ring (e.g., yellow helipad circle or fan shroud collar)."""
    bm = bmesh.new()
    vi_b, vo_b, vi_t, vo_t = [], [], [], []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        vi_b.append(bm.verts.new((cx + ca * r_in, cy + sa * r_in, z_bot)))
        vo_b.append(bm.verts.new((cx + ca * r_out, cy + sa * r_out, z_bot)))
        vi_t.append(bm.verts.new((cx + ca * r_in, cy + sa * r_in, z_top)))
        vo_t.append(bm.verts.new((cx + ca * r_out, cy + sa * r_out, z_top)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((vi_t[i], vo_t[i], vo_t[j], vi_t[j]))
        bm.faces.new((vo_b[i], vo_b[j], vo_t[j], vo_t[i]))
        bm.faces.new((vi_b[j], vi_b[i], vi_t[i], vi_t[j]))
    return bm


def make_strut(p0, p1, radius, segs=4):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_cyl(radius, radius, L, segs, mid, rot=q.to_matrix())


def add_beacon(bm, cmap, x, y, z_base, height=0.68):
    """Slender aviation obstruction stanchion + vivid crimson Fresnel beacon dome."""
    STEEL_DK = (0.24, 0.26, 0.29)
    BEACON_RED = (0.98, 0.10, 0.08)
    add_part(bm, cmap, make_cyl(0.065, 0.052, height, 4, (x, y, z_base + height * 0.5)), STEEL_DK, smooth=False)
    add_part(bm, cmap, make_cyl(0.20, 0.13, 0.32, 6, (x, y, z_base + height + 0.14)), BEACON_RED, smooth=True)


def finalize_and_export(filename, bm, cmap, roughness=0.58, metallic=0.24):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Rooftop")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("RooftopPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Rooftop", mesh)
    bpy.context.collection.objects.link(obj)

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_texcoords=False,
        export_normals=True,
        export_attributes=True,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    sz = os.path.getsize(out_path)
    print(f"[OK] {filename}: {len(mesh.vertices)} verts, {tris} tris, {sz:,} bytes ({sz/1024:.1f} KB)")


# ── Asset 1: Elevated Korean High-Rise Emergency Helipad Deck ─────────────────
def build_roof_helipad():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    CONC_BASE = (0.46, 0.47, 0.48)
    CONC_DARK = (0.31, 0.33, 0.36)
    PAD_SURF  = (0.27, 0.29, 0.32)
    STEEL_LT  = (0.58, 0.60, 0.63)
    STEEL_DK  = (0.22, 0.24, 0.27)
    NET_GRAY  = (0.42, 0.45, 0.48)
    YELLOW_H  = (0.96, 0.80, 0.12)
    WHITE_MK  = (0.92, 0.93, 0.94)
    PAD_GREEN = (0.14, 0.94, 0.38)

    # 1) Embedded foundation plinth & central elevator-core support podium (encloses worker 3.0m box cleanly!)
    add_part(bm, cmap, make_box(5.6, 5.6, 0.55, (0, 0, -0.08)), CONC_BASE)
    add_part(bm, cmap, make_box(5.0, 5.0, 3.20, (0, 0, 1.75)), CONC_DARK)
    # Recessed horizontal ventilation band on podium sides
    add_part(bm, cmap, make_box(5.12, 3.4, 0.72, (0, 0, 1.85)), STEEL_DK)
    add_part(bm, cmap, make_box(3.4, 5.12, 0.72, (0, 0, 1.85)), STEEL_DK)

    # 2) Diagonal steel support struts anchoring cantilevered helipad deck to roof slab
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_part(bm, cmap, make_strut((sx * 2.35, sy * 2.35, 0.25), (sx * 3.85, sy * 3.85, 3.30), 0.16, 4), STEEL_LT)

    # 3) Elevated reinforced concrete + steel-beam helipad deck (8.8m x 8.8m, top at z = 3.71m)
    add_part(bm, cmap, make_box(8.8, 8.8, 0.34, (0, 0, 3.48)), STEEL_DK)
    add_part(bm, cmap, make_box(8.4, 8.4, 0.10, (0, 0, 3.66)), PAD_SURF)

    # 4) Canted perimeter safety-net apron frames + outer white safety curb border strips
    apron_tilt = math.radians(16.0)
    for side in (-1, 1):
        add_part(bm, cmap, make_box(8.6, 0.68, 0.05, (0, side * 4.68, 3.60), rot=Matrix.Rotation(side * apron_tilt, 3, 'X')), NET_GRAY)
        add_part(bm, cmap, make_box(0.68, 8.6, 0.05, (side * 4.68, 0, 3.60), rot=Matrix.Rotation(-side * apron_tilt, 3, 'Y')), NET_GRAY)
        add_part(bm, cmap, make_box(8.1, 0.20, 0.05, (0, side * 4.02, 3.73)), WHITE_MK)
        add_part(bm, cmap, make_box(0.20, 8.1, 0.05, (side * 4.02, 0, 3.73)), WHITE_MK)
        # Green TLOF perimeter edge marker lights (subtle night glow via shader gMask)
        add_part(bm, cmap, make_box(0.42, 0.22, 0.12, (0, side * 4.18, 3.76)), PAD_GREEN)
        add_part(bm, cmap, make_box(0.22, 0.42, 0.12, (side * 4.18, 0, 3.76)), PAD_GREEN)

    # 5) Crisp 16-segment high-visibility yellow circle ring + bold yellow 'H' landing marking (z = 3.72..3.78m)
    add_part(bm, cmap, make_ring_band(2.74, 3.24, 3.715, 3.78, 16), YELLOW_H)
    add_part(bm, cmap, make_box(0.60, 3.50, 0.06, (-1.08, 0, 3.745)), YELLOW_H)
    add_part(bm, cmap, make_box(0.60, 3.50, 0.06, (1.08, 0, 3.745)), YELLOW_H)
    add_part(bm, cmap, make_box(2.16, 0.60, 0.06, (0, 0, 3.745)), YELLOW_H)

    # 6) Compact stairwell access bulkhead
    add_part(bm, cmap, make_box(2.2, 1.4, 2.2, (-2.8, -2.9, 1.15)), CONC_BASE)

    # 7) 4 corner red aviation obstruction warning beacons
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_beacon(bm, cmap, sx * 4.22, sy * 4.22, 3.66, height=0.62)

    finalize_and_export("roof-helipad.glb", bm, cmap, roughness=0.60, metallic=0.24)


# ── Asset 2: Seoul Office Mechanical HVAC Penthouse & Twin Cooling Towers ─────
def build_roof_hvac():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    CONC_PAD  = (0.48, 0.49, 0.48)
    PENT_BODY = (0.58, 0.60, 0.62)
    LOUVER_DK = (0.22, 0.25, 0.29)
    COPING    = (0.38, 0.41, 0.44)
    TOWER_GRY = (0.72, 0.74, 0.77)
    SHROUD_LT = (0.62, 0.65, 0.69)
    FAN_WELL  = (0.12, 0.13, 0.15)
    DUCT_GALV = (0.66, 0.69, 0.72)
    STEEL_DK  = (0.24, 0.26, 0.29)

    # 1) Embedded rooftop mechanical equipment slab (-0.35m..+0.25m)
    add_part(bm, cmap, make_box(9.2, 8.6, 0.60, (0, 0, -0.05)), CONC_PAD)

    # 2) Central corrugated-louver mechanical penthouse (5.4m x 5.4m x 3.65m — encloses worker 3m box!)
    add_part(bm, cmap, make_box(5.4, 5.4, 3.50, (-0.4, 0, 1.95)), PENT_BODY)
    add_part(bm, cmap, make_box(5.72, 5.72, 0.24, (-0.4, 0, 3.74)), COPING)
    # Recessed dark horizontal HVAC louver banks on all 4 facades
    for z_louv in (1.35, 2.55):
        add_part(bm, cmap, make_box(5.52, 3.8, 0.68, (-0.4, 0, z_louv)), LOUVER_DK)
        add_part(bm, cmap, make_box(3.8, 5.52, 0.68, (-0.4, 0, z_louv)), LOUVER_DK)

    # 3) Twin cylindrical rooftop cooling towers with beveled conical fan shrouds on galvanized skid (+X side)
    add_part(bm, cmap, make_box(2.8, 7.2, 0.45, (3.25, 0, 0.45)), STEEL_DK)
    for cy in (-1.95, 1.95):
        add_part(bm, cmap, make_cyl(1.24, 1.18, 2.40, 10, (3.25, cy, 1.85)), TOWER_GRY, smooth=True)
        add_part(bm, cmap, make_cyl(1.28, 1.26, 0.56, 10, (3.25, cy, 0.92)), LOUVER_DK, smooth=True)
        # Beveled/tapered conical discharge shroud + upper lip ring + recessed fan hub & cross blades
        add_part(bm, cmap, make_cyl(1.20, 0.95, 0.56, 10, (3.25, cy, 3.32)), SHROUD_LT, smooth=True)
        add_part(bm, cmap, make_ring_band(0.78, 0.96, 3.58, 3.74, 10, cx=3.25, cy=cy), TOWER_GRY)
        add_part(bm, cmap, make_cyl(0.78, 0.78, 0.14, 8, (3.25, cy, 3.54)), FAN_WELL, smooth=False)
        add_part(bm, cmap, make_box(1.42, 0.14, 0.08, (3.25, cy, 3.63)), STEEL_DK)
        add_part(bm, cmap, make_box(0.14, 1.42, 0.08, (3.25, cy, 3.63)), STEEL_DK)
        add_part(bm, cmap, make_box(1.4, 0.62, 0.58, (2.2, cy, 2.05)), DUCT_GALV)

    # 4) Secondary AHU chiller box + galvanized supply ducts on -X side
    add_part(bm, cmap, make_box(1.5, 4.4, 1.65, (-3.65, 0.2, 1.05)), DUCT_GALV)
    add_part(bm, cmap, make_box(1.56, 3.6, 0.62, (-3.65, 0.2, 1.15)), LOUVER_DK)
    add_part(bm, cmap, make_box(3.6, 0.85, 0.72, (-0.4, -0.8, 4.18)), DUCT_GALV)
    add_part(bm, cmap, make_box(0.85, 2.8, 0.66, (0.9, 0.6, 4.15)), DUCT_GALV)

    # 5) 2 corner aviation obstruction beacons on penthouse parapet
    add_beacon(bm, cmap, -3.0, -2.5, 3.86, height=0.66)
    add_beacon(bm, cmap, 2.2, 2.5, 3.86, height=0.66)

    finalize_and_export("roof-hvac-tower.glb", bm, cmap, roughness=0.50, metallic=0.36)


# ── Asset 3: Architectural Skyscraper Crown Pergola / Fin Trellis + Twin Masts ─
def build_roof_crown():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    CORE_DARK  = (0.28, 0.31, 0.35)
    LOUVER_BLK = (0.18, 0.21, 0.25)
    CROWN_ALU  = (0.72, 0.76, 0.80)
    CROWN_DK   = (0.31, 0.35, 0.41)
    MAST_SILV  = (0.78, 0.81, 0.84)
    BEACON_RED = (0.98, 0.10, 0.08)

    # 1) Embedded roof parapet collar + central architectural elevator-core housing (encloses worker 3m box!)
    add_part(bm, cmap, make_box(9.4, 9.4, 0.65, (0, 0, -0.02)), CROWN_DK)
    add_part(bm, cmap, make_box(5.2, 5.2, 3.55, (0, 0, 1.85)), CORE_DARK)
    add_part(bm, cmap, make_box(5.36, 4.0, 1.10, (0, 0, 2.10)), LOUVER_BLK)
    add_part(bm, cmap, make_box(4.0, 5.36, 1.10, (0, 0, 2.10)), LOUVER_BLK)
    add_part(bm, cmap, make_box(5.45, 5.45, 0.24, (0, 0, 3.68)), CROWN_ALU)

    # 2) 4 bold corner structural crown piers rising to z = 6.82m
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_part(bm, cmap, make_box(0.86, 0.86, 6.90, (sx * 4.25, sy * 4.25, 3.38)), CROWN_DK)

    # 3) Double-tier open architectural steel/aluminum perimeter crown beams (z = 4.45m & z = 6.50m)
    for z_beam, h_beam, col in ((4.45, 0.44, CROWN_DK), (6.50, 0.60, CROWN_ALU)):
        for side in (-1, 1):
            add_part(bm, cmap, make_box(9.4, 0.44, h_beam, (0, side * 4.25, z_beam)), col)
            add_part(bm, cmap, make_box(0.44, 9.4, h_beam, (side * 4.25, 0, z_beam)), col)

    # 4) Sleek vertical architectural brise-soleil crown fins + overhead pergola ribs (3 per side)
    for k in (-2.1, 0.0, 2.1):
        for side in (-1, 1):
            add_part(bm, cmap, make_box(0.22, 0.40, 2.25, (k, side * 4.28, 5.45)), CROWN_ALU)
            add_part(bm, cmap, make_box(0.40, 0.22, 2.25, (side * 4.28, k, 5.45)), CROWN_ALU)
        add_part(bm, cmap, make_box(8.6, 0.28, 0.30, (0, k, 6.52)), CROWN_DK)

    # 5) Twin slender tapered telecommunication / lightning masts with vivid red aircraft warning tips
    mast_specs = [
        (-1.35, -0.85, 3.75, 8.8, 0.16, 0.05),   # Main spire -> z = 12.55m
        (1.45, 0.95, 3.75, 6.6, 0.13, 0.045),    # Secondary mast -> z = 10.35m
    ]
    for mx, my, z0, mh, r0, r1 in mast_specs:
        add_part(bm, cmap, make_cyl(r0, r1, mh, 6, (mx, my, z0 + mh * 0.5)), MAST_SILV, smooth=True)
        add_part(bm, cmap, make_box(1.25, 0.10, 0.10, (mx, my, z0 + mh * 0.65)), CROWN_DK)
        add_part(bm, cmap, make_cyl(0.22, 0.12, 0.42, 6, (mx, my, z0 + mh + 0.18)), BEACON_RED, smooth=True)

    # 2 diagonal corner beacons on top crown piers
    add_beacon(bm, cmap, -4.25, 4.25, 6.82, height=0.48)
    add_beacon(bm, cmap, 4.25, -4.25, 6.82, height=0.48)

    finalize_and_export("roof-crown-frame.glb", bm, cmap, roughness=0.40, metallic=0.50)


if __name__ == "__main__":
    build_roof_helipad()
    build_roof_hvac()
    build_roof_crown()
