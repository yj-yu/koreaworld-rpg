"""
scripts/blender/gen_seoul_r13_props.py — Blender 4.0.2 Headless Seoul Street Details Wave 2 (R13)

Generates 3 pedestrian-eye-level (1.65m), single-mesh ('Asset'), vertex-colored (COLOR_0),
outward-normal, slope-skirted Korean street-detail GLB assets (1:1 meters, Three.js Y-up
via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/seoul-vent-grate.glb — Korean Subway Sidewalk Ventilation Grate (지하철 환풍구, <24 KB, <420 tris)
  2. public/models/seoul-signal-box.glb — Korean Road Traffic Signal Control Cabinet (신호제어함, <20 KB, <320 tris)
  3. public/models/seoul-postbox.glb    — Korean Crimson Postbox (한국 빨간 우체통, <22 KB, <380 tris)

Vertex-color shader-isolation guarantees (src/props/rooftop-props.js):
  - Postbox crimson sRGB(0.74, 0.11, 0.11) -> linear(0.509, 0.012, 0.012): R - max(G,B) = 0.497 < 0.60 (0 red beacon!)
  - Safety yellow sRGB(0.88, 0.70, 0.22)   -> linear(0.753, 0.448, 0.040): b=0.040 > 0.025 (0 cM/dM/yelB!)
  - Postbox white trim sRGB(0.90, 0.91, 0.92) -> linear(0.787..0.827) < 0.85 (0 rM/hM/uL/uI!)
  - Vent-grate reflective corner strip sRGB(0.96, 0.97, 0.99) at Z=0.625..0.655 -> intentional rM night glint only!
  - Signal-box & postbox: ZERO shader emissive triggers across all vertices!

Usage:
  blender --background --python scripts/blender/gen_seoul_r13_props.py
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


def make_pbr_material(name, roughness=0.50, metallic=0.25):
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
            or ("f" in omit and f.normal.y < -0.9)
            or ("x" in omit and abs(f.normal.x) > 0.9)
        ]
        if rm:
            bmesh.ops.delete(bm, geom=rm, context="FACES_ONLY")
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
            bmesh.ops.delete(bm, geom=bot, context="FACES_ONLY")
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    if cap and cap_bot:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_quad_xy(x0, x1, y0, y1, z):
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


def make_quad_xz(x0, x1, z0, z1, y, face_s):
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


def make_vault_cap(half_x, half_y, z_base, rise, segs=6):
    """Arched horizontal barrel-vault cap along X (iconic Korean postbox rounded crown)."""
    bm = bmesh.new()
    left_ring = []
    right_ring = []
    for k in range(segs + 1):
        a = math.pi * (k / segs)  # 0 (+Y) -> pi (-Y)
        py = math.cos(a) * half_y
        pz = z_base + math.sin(a) * rise
        left_ring.append(bm.verts.new((-half_x, py, pz)))
        right_ring.append(bm.verts.new((half_x, py, pz)))
    # Top arched strips
    for k in range(segs):
        f = bm.faces.new((left_ring[k], right_ring[k], right_ring[k + 1], left_ring[k + 1]))
        f.normal_update()
    # End gable fans
    vl_mid = bm.verts.new((-half_x, 0.0, z_base))
    vr_mid = bm.verts.new((half_x, 0.0, z_base))
    for k in range(segs):
        bm.faces.new((vl_mid, left_ring[k + 1], left_ring[k]))
        bm.faces.new((vr_mid, right_ring[k], right_ring[k + 1]))
    # Bottom closing quad (under overhang)
    bm.faces.new((left_ring[0], left_ring[-1], right_ring[-1], right_ring[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def finalize_and_export(filename, bm, cmap, roughness=0.48, metallic=0.25):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=False,
        export_attributes=True,
        export_materials="EXPORT",
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    print(f"[gen_seoul_r13_props] {filename:26s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB")
    return tris, fsize


# ── 1. Korean Subway Sidewalk Ventilation Grate (지하철 환풍구) ──────────────────
# ~2.40m (X) x 1.10m (Y) x 0.85m tall (Z: -0.35 .. +0.85)
def build_seoul_vent_grate():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE_DK = (0.28, 0.29, 0.31)  # Charcoal-granite burial kick-plinth (-0.35..+0.16m)
    GRANITE_LT = (0.64, 0.64, 0.62)  # Honed pale-gray Seoul granite curb body
    GRANITE_CP = (0.72, 0.72, 0.70)  # Chamfered pale-granite top coping lip
    REVEAL_DK  = (0.36, 0.37, 0.39)  # Architectural shadow reveal groove
    SHAFT_VOID = (0.04, 0.05, 0.06)  # Deep shadowed air-shaft plenum cavity
    STEEL_FRM  = (0.20, 0.22, 0.25)  # Heavy dark-steel perimeter vent frame & mullions
    STEEL_SLAT = (0.26, 0.29, 0.33)  # Pitched dark-steel louvered grille blades (c.b>c.r -> satin steel)
    GALV_BAR   = (0.48, 0.52, 0.56)  # Galvanized longitudinal bearing tie-bars
    SAFE_YLW   = (0.88, 0.70, 0.22)  # High-vis safety amber corner collar (lin b=0.040 -> 0 cM/yelB)
    SAFE_BLK   = (0.12, 0.13, 0.14)  # Matte charcoal hazard corner stripe
    REFL_SILV  = (0.96, 0.97, 0.99)  # Reflective silver safety corner band (intentional rM at Z=0.64m)

    # 1) Buried charcoal-granite kick plinth (-0.35 .. +0.16m)
    add_part(bm, cmap, make_box(2.42, 1.12, 0.51, (0.0, 0.0, -0.095), omit="b"), GRANITE_DK)

    # 2) Precast/granite main shaft body with horizontal architectural reveal groove
    add_part(bm, cmap, make_box(2.36, 1.06, 0.26, (0.0, 0.0, 0.29), omit="bt"), GRANITE_LT)
    add_part(bm, cmap, make_box(2.32, 1.02, 0.04, (0.0, 0.0, 0.44), omit="bt"), REVEAL_DK)
    add_part(bm, cmap, make_box(2.36, 1.06, 0.28, (0.0, 0.0, 0.60), omit="bt"), GRANITE_LT)

    # 3) Chamfered granite top coping curb framing the recessed vent well (Z = 0.74 .. 0.81m)
    add_part(bm, cmap, make_box(2.42, 0.13, 0.075, (0.0, -0.495, 0.775)), GRANITE_CP)
    add_part(bm, cmap, make_box(2.42, 0.13, 0.075, (0.0,  0.495, 0.775)), GRANITE_CP)
    add_part(bm, cmap, make_box(0.13, 0.86, 0.075, (-1.145, 0.0, 0.775), omit="x"), GRANITE_CP)
    add_part(bm, cmap, make_box(0.13, 0.86, 0.075, ( 1.145, 0.0, 0.775), omit="x"), GRANITE_CP)

    # 4) Deep recessed shaft void beneath grille (Z = 0.74m)
    add_part(bm, cmap, make_quad_xy(-1.09, 1.09, -0.44, 0.44, 0.742), SHAFT_VOID)

    # 5) Dark-steel outer grille frame + central twin-hatch divider bar (Z = 0.80 .. 0.85m)
    add_part(bm, cmap, make_box(2.20, 0.045, 0.046, (0.0, -0.425, 0.825), omit="b"), STEEL_FRM)
    add_part(bm, cmap, make_box(2.20, 0.045, 0.046, (0.0,  0.425, 0.825), omit="b"), STEEL_FRM)
    add_part(bm, cmap, make_box(0.045, 0.81, 0.046, (-1.078, 0.0, 0.825), omit="b"), STEEL_FRM)
    add_part(bm, cmap, make_box(0.045, 0.81, 0.046, ( 1.078, 0.0, 0.825), omit="b"), STEEL_FRM)
    add_part(bm, cmap, make_box(0.050, 0.81, 0.048, ( 0.0,   0.0, 0.826), omit="b"), STEEL_FRM)

    # 6) 10 Pitched dark-steel louver slats (5 per hatch bay) + 2 longitudinal galvanized bearing bars
    slat_rot = Matrix.Rotation(math.radians(24), 3, "Y")
    for side in (-1.0, 1.0):
        for k in range(5):
            sx = side * (0.18 + k * 0.20)
            add_part(bm, cmap, make_box(0.062, 0.81, 0.022, (sx, 0.0, 0.826), rot=slat_rot, omit="bfr"), STEEL_SLAT)
    for by in (-0.18, 0.18):
        add_part(bm, cmap, make_box(2.14, 0.026, 0.016, (0.0, by, 0.844), omit="bx"), GALV_BAR)

    # 7) Reflective safety corner warning collars at all 4 upper corners (Z = 0.56 .. 0.70m, outward faces only)
    for cx_s in (-1.0, 1.0):
        for cy_s in (-1.0, 1.0):
            px = cx_s * 1.115
            py = cy_s * 0.465
            # Omit hidden inward faces facing into the granite shaft
            in_y = "r" if cy_s < 0 else "f"
            add_part(bm, cmap, make_box(0.155, 0.155, 0.044, (px, py, 0.680), omit="bt" + in_y), SAFE_YLW)
            add_part(bm, cmap, make_box(0.158, 0.158, 0.032, (px, py, 0.642), omit="bt" + in_y), REFL_SILV)
            add_part(bm, cmap, make_box(0.155, 0.155, 0.044, (px, py, 0.604), omit="bt" + in_y), SAFE_BLK)

    return finalize_and_export("seoul-vent-grate.glb", bm, cmap, roughness=0.52, metallic=0.28)


# ── 2. Korean Road Traffic Signal Control Cabinet (신호제어함) ────────────────────
# ~0.68m (X) x 0.48m (Y) x 1.38m tall (Z: -0.30 .. +1.38), front facing -Y (Three.js +Z)
def build_seoul_signal_box():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_PLINTH = (0.52, 0.52, 0.50)  # Precast concrete plinth & -0.30m burial skirt
    BASE_STEEL  = (0.20, 0.22, 0.25)  # Dark steel anchor flange & recessed seams
    CAB_GRAY    = (0.74, 0.76, 0.79)  # Korean utility light-gray powder-coated steel cabinet
    CAB_DOOR    = (0.79, 0.81, 0.84)  # Slightly brighter recessed front service door
    ROOF_GRAY   = (0.62, 0.65, 0.69)  # Brushed weathered steel sloped rain hood
    LOUVER_SLAT = (0.56, 0.59, 0.63)  # Stamped ventilation louver slats
    VENT_SHADOW = (0.08, 0.09, 0.11)  # Recessed dark vent slot backing
    HANDLE_MET  = (0.64, 0.68, 0.72)  # Stainless steel key-lock latch handle
    WARN_YLW    = (0.88, 0.70, 0.22)  # High-vis hazard yellow band (Z=0.28..0.38m, lin b=0.040 -> 0 triggers)
    WARN_BLK    = (0.11, 0.12, 0.13)  # High-vis hazard black band
    NAVY_BADGE  = (0.12, 0.26, 0.52)  # Korean Police / Seoul Traffic blue header plate
    PLAQUE_WH   = (0.86, 0.87, 0.89)  # Utility ID plaque (lin < 0.77 -> 0 triggers)

    # 1) Concrete plinth with -0.30m slope burial skirt (Z = -0.30 .. +0.20m) + steel anchor skirt
    add_part(bm, cmap, make_box(0.70, 0.50, 0.50, (0.0, 0.0, -0.05), omit="b"), CONC_PLINTH)
    add_part(bm, cmap, make_box(0.67, 0.47, 0.045, (0.0, 0.0, 0.222), omit="b"), BASE_STEEL)

    # 2) Main powder-coated light-gray steel cabinet body (Z = 0.245 .. 1.30m)
    add_part(bm, cmap, make_box(0.66, 0.46, 1.055, (0.0, 0.0, 0.772), omit="b"), CAB_GRAY)

    # 3) Sloped overhanging rain-shedding roof cap (Z = 1.30 .. 1.38m)
    roof_rot = Matrix.Rotation(math.radians(-4.5), 3, "X")
    add_part(bm, cmap, make_box(0.70, 0.51, 0.068, (0.0, 0.0, 1.340), rot=roof_rot), ROOF_GRAY)

    # 4) Front gasket bezel + raised service door panel (facing -Y) + 2 left hinges + right lock latch
    add_part(bm, cmap, make_box(0.58, 0.014, 0.86, (0.0, -0.233, 0.835), omit="r"), BASE_STEEL)
    add_part(bm, cmap, make_box(0.55, 0.018, 0.83, (0.0, -0.240, 0.835), omit="r"), CAB_DOOR)
    for hz in (0.56, 1.08):
        add_part(bm, cmap, make_cyl(0.013, 0.013, 0.085, 6, (-0.285, -0.242, hz)), BASE_STEEL, smooth=True)
    # Recessed lock pocket + stainless vertical T-handle
    add_part(bm, cmap, make_box(0.065, 0.014, 0.14, (0.205, -0.248, 0.79), omit="r"), BASE_STEEL)
    add_part(bm, cmap, make_box(0.022, 0.026, 0.105, (0.205, -0.258, 0.79), omit="r"), HANDLE_MET)

    # 5) Upper & lower front louvered vent banks (4 crisp angled slats each + dark backing)
    slat_rx = Matrix.Rotation(math.radians(-26), 3, "X")
    for bank_z in (0.50, 1.12):
        add_part(bm, cmap, make_quad_xz(-0.20, 0.14, bank_z - 0.055, bank_z + 0.055, -0.251, -1.0), VENT_SHADOW)
        for k in range(4):
            lz = bank_z - 0.036 + k * 0.024
            add_part(bm, cmap, make_box(0.33, 0.018, 0.012, (-0.03, -0.255, lz), rot=slat_rx, omit="rb"), LOUVER_SLAT)

    # 6) Korean Traffic/Police agency ID nameplate on upper-mid door (Z = 0.83 .. 0.96m)
    add_part(bm, cmap, make_quad_xz(-0.18, 0.10, 0.91, 0.955, -0.251, -1.0), NAVY_BADGE)
    add_part(bm, cmap, make_quad_xz(-0.18, 0.10, 0.83, 0.910, -0.251, -1.0), PLAQUE_WH)

    # 7) High-vis yellow/black warning stripe band wrapping lower cabinet (Z = 0.28 .. 0.37m)
    # Front alternating hazard blocks (6 blocks across 0.66m)
    for k in range(6):
        bx = -0.275 + k * 0.110
        col = WARN_YLW if (k & 1) == 0 else WARN_BLK
        add_part(bm, cmap, make_quad_xz(bx - 0.055, bx + 0.055, 0.28, 0.37, -0.233, -1.0), col)
    # Side & rear continuous yellow/black wrap collars
    add_part(bm, cmap, make_box(0.672, 0.464, 0.044, (0.0, 0.004, 0.348), omit="btf"), WARN_YLW)
    add_part(bm, cmap, make_box(0.672, 0.464, 0.044, (0.0, 0.004, 0.302), omit="btf"), WARN_BLK)

    return finalize_and_export("seoul-signal-box.glb", bm, cmap, roughness=0.42, metallic=0.36)


# ── 3. Korean Crimson Postbox (한국 빨간 우체통) ──────────────────────────────────
# ~0.48m (X) x 0.44m (Y) x 1.28m tall (Z: -0.30 .. +1.28), front mail slots facing -Y
def build_seoul_postbox():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_BASE  = (0.46, 0.46, 0.45)  # Buried concrete footing (-0.30..+0.02m)
    LEG_STEEL  = (0.16, 0.18, 0.20)  # Dark charcoal-steel pedestal column & flange
    CRIMSON    = (0.74, 0.11, 0.11)  # Iconic Korea Post crimson (lin R=0.509, R-max(G,B)=0.497 < 0.60 -> 0 beacon!)
    CRIMSON_DK = (0.50, 0.08, 0.09)  # Shadowed deep-crimson bevels, visor underside & base trim
    SLOT_DARK  = (0.04, 0.04, 0.05)  # Dark mail-slot interior throat
    SLOT_FLAP  = (0.64, 0.68, 0.72)  # Brushed stainless internal mail-slot flap & side lock
    TRIM_WHITE = (0.90, 0.91, 0.92)  # Korea Post crisp white trim stripe (lin 0.787..0.827 < 0.85 -> 0 triggers!)
    TRIM_NAVY  = (0.10, 0.20, 0.44)  # Korea Post deep navy-blue accent band (c.b>c.r -> glossy enamel)
    TRIM_GOLD  = (0.86, 0.66, 0.22)  # Korea Post warm gold-amber swallow stripe (lin b=0.040 -> 0 triggers!)

    # 1) Concrete anchor collar (-0.30..+0.02m) + steel flange + sturdy dark-steel pedestal leg (Z = 0.02..0.47m)
    add_part(bm, cmap, make_cyl(0.145, 0.135, 0.32, 8, (0.0, 0.0, -0.14), cap_bot=False), CONC_BASE, smooth=True)
    add_part(bm, cmap, make_cyl(0.155, 0.145, 0.042, 8, (0.0, 0.0, 0.036), cap_bot=False), LEG_STEEL, smooth=True)
    add_part(bm, cmap, make_cyl(0.072, 0.068, 0.43, 8, (0.0, 0.0, 0.26), cap=False), LEG_STEEL, smooth=True)
    add_part(bm, cmap, make_box(0.32, 0.28, 0.045, (0.0, 0.0, 0.455)), LEG_STEEL)

    # 2) Classic Korean crimson postbox main body (Z = 0.47 .. 1.15m) + lower shadow plinth rim
    add_part(bm, cmap, make_box(0.47, 0.41, 0.042, (0.0, 0.0, 0.491)), CRIMSON_DK)
    add_part(bm, cmap, make_box(0.45, 0.39, 0.64, (0.0, 0.0, 0.832), omit="bt"), CRIMSON)

    # 3) Iconic rounded-cap barrel-vault roof crown (Z = 1.14 .. 1.28m) overhanging front/back
    add_part(bm, cmap, make_box(0.48, 0.44, 0.028, (0.0, 0.0, 1.148)), CRIMSON_DK)
    add_part(bm, cmap, make_vault_cap(0.24, 0.22, 1.158, 0.122, segs=6), CRIMSON, smooth=True)

    # 4) Twin angled mail-slot hoods on upper front face (facing -Y, Z = 0.94 .. 1.07m)
    hood_rot = Matrix.Rotation(math.radians(-22), 3, "X")
    # Center vertical divider rib between twin slots (일반우편 / 빠른우편)
    add_part(bm, cmap, make_box(0.024, 0.055, 0.135, (0.0, -0.212, 1.005), omit="r"), CRIMSON_DK)
    for sx in (-0.112, 0.112):
        # Outer slot collar frame
        add_part(bm, cmap, make_box(0.185, 0.026, 0.125, (sx, -0.205, 1.000), omit="r"), CRIMSON_DK)
        # Angled rain-deflector hood lip on top
        add_part(bm, cmap, make_box(0.190, 0.068, 0.024, (sx, -0.224, 1.052), rot=hood_rot), CRIMSON)
        # Recessed dark mail-slot throat + brushed stainless letter-flap bar
        add_part(bm, cmap, make_quad_xz(sx - 0.074, sx + 0.074, 0.962, 1.018, -0.220, -1.0), SLOT_DARK)
        add_part(bm, cmap, make_box(0.142, 0.014, 0.022, (sx, -0.222, 1.004), rot=hood_rot, omit="r"), SLOT_FLAP)

    # 5) Korea Post signature white/navy/gold stripe trim wrapping front & sides (Z = 0.74 .. 0.87m)
    add_part(bm, cmap, make_box(0.458, 0.398, 0.048, (0.0, 0.0, 0.835), omit="bt"), TRIM_WHITE)
    add_part(bm, cmap, make_box(0.458, 0.398, 0.036, (0.0, 0.0, 0.793), omit="bt"), TRIM_NAVY)
    add_part(bm, cmap, make_quad_xz(-0.18, 0.18, 0.752, 0.774, -0.200, -1.0), TRIM_GOLD)

    # 6) Front collection-schedule info card (Z = 0.56 .. 0.71m) & side collection-door lock
    add_part(bm, cmap, make_box(0.24, 0.012, 0.145, (0.0, -0.199, 0.635), omit="r"), TRIM_NAVY)
    add_part(bm, cmap, make_quad_xz(-0.105, 0.105, 0.578, 0.692, -0.206, -1.0), TRIM_WHITE)
    # Right-side collection lock cylinder
    rot_y90 = Matrix.Rotation(math.radians(90), 3, "Y")
    add_part(bm, cmap, make_cyl(0.018, 0.018, 0.018, 6, (0.232, -0.08, 0.66), rot=rot_y90), SLOT_FLAP, smooth=True)

    return finalize_and_export("seoul-postbox.glb", bm, cmap, roughness=0.38, metallic=0.30)


def main():
    build_seoul_vent_grate()
    build_seoul_signal_box()
    build_seoul_postbox()


if __name__ == "__main__":
    main()
