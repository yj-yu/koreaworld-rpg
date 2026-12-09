"""
scripts/blender/gen_seoul_buildings.py — Blender 4.0.2 Headless Seoul Architectural Asset Pack (Push 9)

Generates 4 compact, authentic Seoul building-type architectural assemblies (1:1 meters,
Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/apt-gable-crown.glb       — Korean branded apartment pitched/gabled standing-seam roof crown
  2. public/models/building-glass-canopy.glb — Modern Seoul office tower cantilevered glass & steel entrance canopy
  3. public/models/commercial-awning.glb     — Seoul cafe/boutique 1F architectural ribbed awning, frame & planters
  4. public/models/hanok-gate.glb            — Traditional Bukchon/Jongno Hanok soseul-daemun gate & giwa wall

All 4 models:
  - Single merged mesh 'Asset' per GLB (< 800 tris, < 40 KB each) for 1 InstancedMesh Draw Call per type
  - Local origin (0, 0, 0) at roof slab or sidewalk ground with -0.20m..-0.45m burial skirt (zero floating)
  - Street-facing facade props project outward along Three.js local +Z (Blender -Y) from wall plane z = 0
  - Emissive vertex-color tags compatible with rooftop-props.js shader:
      * Aviation crimson beacons: sRGB (0.98, 0.10, 0.08) -> bMask
      * Warm soffit/fascia LEDs:  sRGB (1.00, 0.99, 0.78) -> wMask

Usage:
  blender --background --python scripts/blender/gen_seoul_buildings.py
  blender --background --python scripts/blender/gen_seoul_buildings.py -- --illustrative-awning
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


def make_pbr_material(name, roughness=0.52, metallic=0.30):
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


def make_box(sx, sy, sz, pos, rot=None, bevel=0.0, omit=""):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    if omit:
        bm.faces.ensure_lookup_table()
        bm.normal_update()
        rm = [f for f in bm.faces if ("b" in omit and f.normal.z < -0.9) or ("r" in omit and f.normal.y > 0.9)]
        if rm:
            bmesh.ops.delete(bm, geom=rm, context='FACES_ONLY')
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


def make_strut(p0, p1, radius, segs=4):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_cyl(radius, radius, L, segs, mid, rot=q.to_matrix())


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
    return bm


def add_beacon(bm, cmap, x, y, z_base, height=0.55):
    STEEL_DK = (0.22, 0.24, 0.28)
    BEACON_RED = (0.98, 0.10, 0.08)
    add_part(bm, cmap, make_cyl(0.06, 0.045, height, 4, (x, y, z_base + height * 0.5)), STEEL_DK)
    add_part(bm, cmap, make_cyl(0.18, 0.11, 0.28, 6, (x, y, z_base + height + 0.12)), BEACON_RED, smooth=True)


def finalize_and_export(filename, bm, cmap, roughness=0.52, metallic=0.30, extras=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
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
    if extras:
        for key, value in extras.items():
            obj[key] = value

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
        export_extras=bool(extras),
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    sz = os.path.getsize(out_path)
    print(f"[OK] {filename}: {len(mesh.vertices)} verts, {tris} tris, {sz:,} bytes ({sz/1024:.1f} KB)")


# ── Asset 1: Korean Branded Apartment Pitched/Gabled Roof Crown ───────────────
# Canonical 20m (X) x 10m (Y/Z) footprint, local origin (0,0,0) at roof slab, -0.30m skirt.
def build_apt_gable_crown():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    IVORY_CREST = (0.85, 0.83, 0.79)
    PARAPET_WARM = (0.74, 0.72, 0.68)
    ROOF_SLATE = (0.25, 0.28, 0.33)
    SEAM_DARK = (0.19, 0.22, 0.27)
    RIDGE_TERRA = (0.48, 0.30, 0.24)
    LOUVER_DARK = (0.16, 0.18, 0.22)
    ACCENT_BRONZE = (0.38, 0.33, 0.29)

    # 1) Embedded concrete parapet base skirt (-0.30m .. +0.58m) + crisp ivory cornice ledge
    add_part(bm, cmap, make_box(19.6, 9.6, 0.80, (0, 0, 0.10)), PARAPET_WARM)
    add_part(bm, cmap, make_box(19.95, 9.95, 0.24, (0, 0, 0.56)), IVORY_CREST)

    # 2) Pitched mansard-gable standing-seam main roof body (z = 0.68 .. 3.66m)
    roof_prof = [
        (-4.82, 0.68),
        (-4.32, 1.85),
        (-0.32, 3.62),
        (0.32, 3.62),
        (4.32, 1.85),
        (4.82, 0.68),
    ]
    add_part(bm, cmap, make_prism_x(-9.45, 9.45, roof_prof), ROOF_SLATE)

    # Terracotta-bronze standing ridge cap beam along top apex
    add_part(bm, cmap, make_box(19.1, 0.78, 0.28, (0, 0, 3.72)), RIDGE_TERRA)

    # Standing-seam metal roof ribs along both pitched slopes (3 key structural bays)
    slope_ang = math.atan2(3.62 - 1.85, 4.32 - 0.32)
    slope_len = math.hypot(4.32 - 0.32, 3.62 - 1.85)
    for rx in (-6.2, 0.0, 6.2):
        for side in (-1, 1):
            add_part(
                bm, cmap,
                make_box(0.16, slope_len, 0.12, (rx, side * 2.32, 2.77),
                         rot=Matrix.Rotation(-side * slope_ang, 3, 'X')),
                SEAM_DARK,
            )

    # 3) Signature Korean apartment ivory architectural crest frames at both gable ends + central portal
    gable_frame_prof = [
        (-4.85, 0.68), (-4.38, 1.98), (0.0, 3.92), (4.38, 1.98), (4.85, 0.68),
        (4.30, 0.68), (3.92, 1.72), (0.0, 3.42), (-3.92, 1.72), (-4.30, 0.68),
    ]
    for ex in (-9.52, 9.52):
        x0, x1 = (ex - 0.28, ex + 0.28)
        add_part(bm, cmap, make_prism_x(x0, x1, gable_frame_prof), IVORY_CREST)
        add_part(bm, cmap, make_box(0.30, 3.40, 1.45, (ex, 0, 2.15)), ACCENT_BRONZE)

    # Central elevated architectural crown portal ("Raemian/Xi/Hillstate" skyline crest)
    for cx_p in (-2.6, 2.6):
        add_part(bm, cmap, make_box(0.50, 8.90, 0.40, (cx_p, 0, 3.92)), IVORY_CREST)
        for sy in (-1, 1):
            add_part(bm, cmap, make_box(0.50, 0.54, 3.45, (cx_p, sy * 4.22, 2.28)), IVORY_CREST)
    add_part(bm, cmap, make_box(5.70, 0.46, 0.42, (0, -4.22, 4.02)), IVORY_CREST)
    add_part(bm, cmap, make_box(5.70, 0.46, 0.42, (0, 4.22, 4.02)), IVORY_CREST)
    add_part(bm, cmap, make_box(4.65, 4.40, 1.08, (0, 0, 3.72)), LOUVER_DARK)
    add_part(bm, cmap, make_box(4.90, 4.65, 0.22, (0, 0, 4.30)), IVORY_CREST)

    # 4) Recessed roof dormer louver vents (2 pairs flanking central crest on both long pitches)
    for dx in (-5.6, 5.6):
        for sy in (-1, 1):
            add_part(bm, cmap, make_box(2.35, 1.15, 1.08, (dx, sy * 3.10, 2.18)), IVORY_CREST)
            add_part(bm, cmap, make_box(1.92, 1.24, 0.70, (dx, sy * 3.16, 2.12)), LOUVER_DARK)
            add_part(bm, cmap, make_box(2.55, 1.36, 0.16, (dx, sy * 3.12, 2.76)), RIDGE_TERRA)

    # 5) Twin corner aviation marker tips at gable ridge ends
    add_beacon(bm, cmap, -8.85, 0.0, 3.84, height=0.58)
    add_beacon(bm, cmap, 8.85, 0.0, 3.84, height=0.58)

    finalize_and_export("apt-gable-crown.glb", bm, cmap, roughness=0.52, metallic=0.28)


# ── Asset 2: Modern Seoul Office Tower Cantilevered Glass & Steel Canopy ──────
# Local origin (0,0,0) at sidewalk ground (-0.25m skirt), width 6.4m (X), height 4.2m (Z),
# projecting outward 2.6m along Three.js +Z (Blender -Y: y = 0 .. -2.6m).
def build_building_glass_canopy():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    STEEL_BRUSH = (0.60, 0.66, 0.74)
    STEEL_DARK = (0.17, 0.20, 0.25)
    GRANITE_BASE = (0.34, 0.35, 0.37)
    GLASS_TINT = (0.11, 0.37, 0.56)
    GLASS_EDGE = (0.20, 0.50, 0.68)
    TIE_CHROME = (0.74, 0.80, 0.88)
    LED_WARM = (1.00, 0.99, 0.78)  # Triggers warm dusk/night glow (wMask)

    # 1) Rear wall-mount steel ledger & lobby entrance portal frame (embedded +0.20m into wall)
    add_part(bm, cmap, make_box(6.40, 0.34, 0.44, (0, 0.02, 3.68)), STEEL_DARK)
    # Recessed lobby entrance frame surround flush at wall plane
    for sx in (-1, 1):
        add_part(bm, cmap, make_box(0.28, 0.32, 3.85, (sx * 2.96, 0.04, 1.68)), STEEL_DARK)
    add_part(bm, cmap, make_box(6.20, 0.24, 0.24, (0, 0.02, 3.42)), STEEL_BRUSH)

    # 2) Twin sleek brushed-steel structural columns (x = +-2.72m, y = -2.18m, z = -0.25..3.52m)
    for sx in (-1, 1):
        cx = sx * 2.72
        # Embedded granite/anthracite base boot (-0.25 .. +0.40m)
        add_part(bm, cmap, make_box(0.42, 0.42, 0.65, (cx, -2.18, 0.075)), GRANITE_BASE)
        # Main slender steel column shaft
        add_part(bm, cmap, make_box(0.24, 0.26, 3.12, (cx, -2.18, 1.94)), STEEL_BRUSH)
        # Side architectural reveal rib on column
        add_part(bm, cmap, make_box(0.28, 0.12, 3.08, (cx, -2.18, 1.94)), STEEL_DARK)
        # Column capital bracket plate
        add_part(bm, cmap, make_box(0.36, 0.46, 0.18, (cx, -2.18, 3.48)), STEEL_DARK)

        # Wall-mount upper anchor clevis block (z = 4.12m, total height <= 4.20m)
        add_part(bm, cmap, make_box(0.28, 0.30, 0.24, (cx, 0.02, 4.08)), STEEL_DARK)
        # Angled stainless-steel tension tie-rod from wall clevis to outer canopy girder
        add_part(bm, cmap, make_strut((cx, -0.05, 4.08), (cx, -2.30, 3.64), 0.038, 6), TIE_CHROME, smooth=True)
        # Outer tie-rod clevis bracket
        add_part(bm, cmap, make_box(0.16, 0.20, 0.16, (cx, -2.30, 3.66)), TIE_CHROME)

    # 3) Cantilevered steel canopy perimeter frame + mullions (y = -0.06 .. -2.62m, subtle outward pitch)
    tilt = math.radians(-3.2)  # slopes gently down toward -Y (Three.js +Z)
    rot_tilt = Matrix.Rotation(tilt, 3, 'X')
    # Front fascia girder (y = -2.56m) + crisp drip-edge lip + left/right side girders
    add_part(bm, cmap, make_box(6.42, 0.18, 0.24, (0, -2.54, 3.55)), STEEL_BRUSH)
    add_part(bm, cmap, make_box(6.46, 0.08, 0.10, (0, -2.62, 3.49)), STEEL_DARK)
    for sx in (-1, 1):
        add_part(bm, cmap, make_box(0.18, 2.58, 0.22, (sx * 3.12, -1.32, 3.62), rot=rot_tilt), STEEL_BRUSH)
    # 5 transverse steel rafter ribs dividing glass bays
    for rx in (-2.72, -1.36, 0.0, 1.36, 2.72):
        add_part(bm, cmap, make_box(0.11, 2.52, 0.18, (rx, -1.32, 3.60), rot=rot_tilt), STEEL_DARK)
    # Mid purlin bar
    add_part(bm, cmap, make_box(6.24, 0.10, 0.12, (0, -1.32, 3.60)), STEEL_DARK)

    # 4) Deep blue-teal laminated architectural glass canopy slab + bright glass edge reveal
    add_part(bm, cmap, make_box(6.18, 2.44, 0.06, (0, -1.32, 3.70), rot=rot_tilt), GLASS_TINT)
    add_part(bm, cmap, make_box(6.22, 0.14, 0.07, (0, -2.47, 3.64), rot=rot_tilt), GLASS_EDGE)

    # 5) Warm recessed soffit entrance downlight strips (crisp warm glow at dusk/night)
    add_part(bm, cmap, make_box(5.36, 0.28, 0.06, (0, -1.32, 3.50)), STEEL_DARK)
    add_part(bm, cmap, make_box(5.16, 0.18, 0.06, (0, -1.32, 3.46)), LED_WARM)
    add_part(bm, cmap, make_box(4.90, 0.14, 0.06, (0, -0.34, 3.54)), LED_WARM)

    finalize_and_export("building-glass-canopy.glb", bm, cmap, roughness=0.30, metallic=0.58)


# ── Asset 3: Seoul Cafe / Boutique Architectural 1F Awning & Storefront Frame ─
# Local origin (0,0,0) at sidewalk ground (-0.20m skirt), width 5.2m (X), height 3.6m (Z),
# projecting outward 1.35m along Three.js +Z (Blender -Y: y = 0 .. -1.35m).
def add_scalloped_valance(bm, cmap, fabric, binding):
    scallops, segments_per_scallop = 5, 6
    segments = scallops * segments_per_scallop
    previous = None
    for step in range(segments + 1):
        x = -2.48 + 4.96 * step / segments
        phase = math.tau * (step % segments_per_scallop) / segments_per_scallop
        hem = 2.30 - 0.085 * (1.0 - math.cos(phase)) / 2.0
        profile = [
            (-1.35, 2.43), (-1.35, hem + 0.017), (-1.35, hem + 0.015), (-1.35, hem),
            (-1.337, hem), (-1.337, hem + 0.015), (-1.337, hem + 0.017), (-1.337, 2.43),
        ]
        section = [bm.verts.new((x, y, z)) for y, z in profile]
        # A 2 mm transition keeps the binding edge distinct in vertex colors.
        for index, vert in enumerate(section):
            cmap[vert] = binding if 2 <= index < 6 else fabric
        if previous is None:
            for row in range(3):
                bm.faces.new((section[row], section[row + 1],
                              section[6 - row], section[7 - row]))
        else:
            for index in range(len(section)):
                next_index = (index + 1) % len(section)
                bm.faces.new((previous[index], section[index],
                              section[next_index], previous[next_index]))
        previous = section
    for row in range(3):
        bm.faces.new((previous[row], previous[7 - row],
                      previous[6 - row], previous[row + 1]))


def build_commercial_awning(illustrative=False):
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    FRAME_BRONZE = (0.16, 0.15, 0.15)
    BRASS_TRIM = (0.70, 0.57, 0.35)
    AWNING_TAUPE = (0.38, 0.30, 0.24)
    AWNING_RIB = (0.14, 0.11, 0.10)
    VALANCE_CREAM = (0.87, 0.83, 0.75)
    WOOD_CEDAR = (0.55, 0.36, 0.21)
    WOOD_SLAT_DK = (0.34, 0.21, 0.12)
    SOIL_DARK = (0.16, 0.13, 0.11)
    SHRUB_DK = (0.16, 0.29, 0.14)
    SHRUB_GREEN = (0.24, 0.41, 0.20)
    SHRUB_LT = (0.34, 0.52, 0.25)
    LED_WARM = (1.00, 0.99, 0.78)  # Triggers warm cafe fascia light (wMask)

    # 1) Matte charcoal-bronze slim steel storefront frame (width 5.2m, height 3.60m, -0.20m skirt)
    for sx in (-1, 1):
        add_part(bm, cmap, make_box(0.24, 0.36, 3.80, (sx * 2.48, 0.02, 1.70)), FRAME_BRONZE)
        add_part(bm, cmap, make_box(0.12, 0.28, 3.18, (sx * 1.18, 0.02, 1.39)), FRAME_BRONZE)
    # Upper architectural signboard fascia transom (z = 2.98 .. 3.60m) + brass hairline reveal
    add_part(bm, cmap, make_box(5.20, 0.38, 0.62, (0, 0.02, 3.29)), FRAME_BRONZE)
    add_part(bm, cmap, make_box(5.24, 0.42, 0.06, (0, 0.01, 3.57)), BRASS_TRIM)
    add_part(bm, cmap, make_box(5.24, 0.42, 0.05, (0, 0.01, 2.99)), BRASS_TRIM)
    # Recessed kickplate sill at wall base
    add_part(bm, cmap, make_box(5.00, 0.30, 0.36, (0, 0.02, -0.02)), FRAME_BRONZE)

    # 2) Sloped ribbed architectural awning canopy (y = -0.14 .. -1.35m, z = 2.98 down to 2.42m)
    awn_prof = [
        (-0.14, 2.98),
        (-1.35, 2.44),
        (-1.35, 2.22),  # vertical front valance drop
        (-1.29, 2.22),
        (-1.29, 2.40),
        (-0.14, 2.90),
    ]
    if illustrative:
        # The front rail sits behind the top of the hanging fabric.
        awn_prof = [(-0.14, 2.98), (-1.34, 2.44), (-1.34, 2.39), (-0.14, 2.90)]
    add_part(bm, cmap, make_prism_x(-2.48, 2.48, awn_prof), AWNING_TAUPE)
    if illustrative:
        add_part(bm, cmap, make_box(4.96, 0.045, 0.04, (0, -1.319, 2.411)), AWNING_RIB)
        add_scalloped_valance(bm, cmap, AWNING_TAUPE, VALANCE_CREAM)
    else:
        add_part(bm, cmap, make_box(4.98, 0.06, 0.04, (0, -1.34, 2.42)), AWNING_RIB)
        add_part(bm, cmap, make_box(4.98, 0.08, 0.055, (0, -1.33, 2.23)), VALANCE_CREAM)

    # 7 crisp architectural awning rib shadow ridges along slope
    awn_ang = math.atan2(2.98 - 2.44, 1.35 - 0.14)
    awn_len = math.hypot(1.35 - 0.14, 2.98 - 2.44)
    rib_rotation = Matrix.Rotation(awn_ang if illustrative else -awn_ang, 3, 'X')
    rib_length = awn_len - 0.08 if illustrative else awn_len
    rib_height = 0.027 if illustrative else 0.055
    for rx in (-2.38, -1.59, -0.79, 0.0, 0.79, 1.59, 2.38):
        add_part(
            bm, cmap,
            make_box(0.065, rib_length, rib_height, (rx, -0.745, 2.715), rot=rib_rotation),
            AWNING_RIB,
        )

    # Enclosed triangular side cheek gussets + slim diagonal steel support arms
    cheek_prof = [(-0.14, 2.96), (-1.34, 2.43), (-1.34, 2.23), (-0.14, 2.45)]
    for sx in (-1, 1):
        x_in = sx * 2.42
        add_part(bm, cmap, make_prism_x(min(x_in, sx * 2.48), max(x_in, sx * 2.48), cheek_prof), AWNING_RIB)
        add_part(bm, cmap, make_strut((sx * 2.44, -0.12, 2.15), (sx * 2.44, -1.24, 2.40), 0.028, 4), FRAME_BRONZE)

    # 3) Warm soffit fascia light bar (tucked under awning, vivid warm cafe glow at dusk/night)
    add_part(bm, cmap, make_box(4.68, 0.16, 0.06, (0, -0.38, 2.84)), FRAME_BRONZE)
    add_part(bm, cmap, make_box(4.56, 0.11, 0.05, (0, -0.38, 2.80)), LED_WARM)

    # 4) Rich cedar wooden planter boxes with fuller 3-mound manicured evergreen shrubs flanking entry
    for sx in (-1, 1):
        px = sx * 1.98
        # Planter box (-0.20m burial skirt up to +0.58m) + horizontal cedar reveal band
        add_part(bm, cmap, make_box(0.94, 0.48, 0.78, (px, -0.39, 0.19)), WOOD_CEDAR)
        add_part(bm, cmap, make_box(0.96, 0.50, 0.06, (px, -0.39, 0.30)), WOOD_SLAT_DK)
        add_part(bm, cmap, make_box(0.98, 0.52, 0.07, (px, -0.39, 0.57)), FRAME_BRONZE)
        add_part(bm, cmap, make_box(0.86, 0.40, 0.06, (px, -0.39, 0.56)), SOIL_DARK)
        # Lush 3-cluster sculpted boxwood foliage (deep shadow base -> mid -> sunlit crown)
        for ox, oy, rad, zh, sh_col in (
            (-0.26, -0.38, 0.26, 0.40, SHRUB_DK),
            (0.01, -0.41, 0.28, 0.46, SHRUB_GREEN),
            (0.26, -0.37, 0.24, 0.38, SHRUB_LT),
        ):
            add_part(bm, cmap, make_cyl(rad * 0.90, rad * 0.72, zh, 6, (px + ox, oy, 0.56 + zh * 0.48)), sh_col, smooth=True)
            add_part(bm, cmap, make_cyl(rad * 0.72, rad * 0.20, 0.18, 6, (px + ox, oy, 0.56 + zh + 0.07)), SHRUB_LT, smooth=True)

    filename = "commercial-awning.glb"
    extras = None
    if illustrative:
        filename = "commercial-awning-illustrative-scalloped.glb"
        extras = {"provenance": "illustrative", "placement": "unplaced"}
    finalize_and_export(filename, bm, cmap, roughness=0.68, metallic=0.12, extras=extras)


def make_giwa_rib(x, pts_yz, hw=0.042, rh=0.058):
    """Lightweight arched Korean sukiwa (수키와) roof tile ridge along a YZ profile (open bottom)."""
    bm = bmesh.new()
    rings = []
    n = len(pts_yz)
    for idx, (y, z) in enumerate(pts_yz):
        if idx == 0:
            dy, dz = pts_yz[1][0] - y, pts_yz[1][1] - z
        elif idx == n - 1:
            dy, dz = y - pts_yz[idx - 1][0], z - pts_yz[idx - 1][1]
        else:
            dy, dz = pts_yz[idx + 1][0] - pts_yz[idx - 1][0], pts_yz[idx + 1][1] - pts_yz[idx - 1][1]
        L = max(1e-5, math.hypot(dy, dz))
        s = -1.0 if pts_yz[0][0] < 0 else 1.0
        ny, nz = s * abs(dz) / L, abs(dy) / L
        vL = bm.verts.new((x - hw, y, z))
        vM = bm.verts.new((x, y + ny * rh, z + nz * rh))
        vR = bm.verts.new((x + hw, y, z))
        rings.append((vL, vM, vR))
    for i in range(n - 1):
        aL, aM, aR = rings[i]
        bL, bM, bR = rings[i + 1]
        if pts_yz[0][0] < 0:
            bm.faces.new((aL, aM, bM, bL))
            bm.faces.new((aM, aR, bR, bM))
        else:
            bm.faces.new((aM, aL, bL, bM))
            bm.faces.new((aR, aM, bM, bR))
    # Front/outer eave cap triangle (수막새 tile end)
    eL, eM, eR = rings[0]
    bm.faces.new((eL, eR, eM) if pts_yz[0][0] < 0 else (eL, eM, eR))
    return bm


# ── Asset 4: Traditional Bukchon / Jongno Hanok Soseul-Daemun Courtyard Gate ──
# Local origin (0,0,0) at ground (-0.45m steep-hill granite skirt), width 5.4m (X), height 3.6m (Z),
# facing street along Three.js +Z (Blender -Y).
def build_hanok_gate():
    clear_scene()
    bm = bmesh.new()
    cmap = {}

    GRANITE_LT = (0.65, 0.64, 0.61)
    GRANITE_DK = (0.45, 0.44, 0.42)
    WALL_CLAY = (0.66, 0.58, 0.49)
    BRICK_TERRA = (0.55, 0.36, 0.29)
    TIMBER_PINE = (0.45, 0.28, 0.16)
    DOOR_FRAME = (0.18, 0.11, 0.07)
    DOOR_PANEL = (0.37, 0.24, 0.14)
    BRASS_KNOCK = (0.86, 0.70, 0.30)
    GIWA_DARK = (0.13, 0.14, 0.16)     # Deep matte charcoal-slate Korean fired clay ceramic
    GIWA_RIDGE = (0.21, 0.22, 0.24)    # Matte weathered ceramic ridge & wave-rib highlight
    LIME_WHITE = (0.84, 0.82, 0.77)
    LED_LANTERN = (1.00, 0.99, 0.78)   # Warm traditional hanji gatepost lantern (wMask)

    # 1) Continuous steep-hill Korean granite plinth foundation (-0.45m .. +0.42m) + threshold stone
    add_part(bm, cmap, make_box(5.40, 0.66, 0.87, (0, 0.04, -0.015), omit="b"), GRANITE_LT)
    add_part(bm, cmap, make_box(2.34, 0.32, 0.57, (0, -0.35, -0.165), omit="br"), GRANITE_DK)

    # 2) Flanking traditional courtyard walls (담장: left & right of central gate) + ribbed giwa coping
    w_roof = [(-0.44, 2.04), (-0.08, 2.44), (0.08, 2.44), (0.44, 2.04), (0.36, 1.98), (-0.36, 1.98)]
    for sx in (-1, 1):
        wx = sx * 1.91
        add_part(bm, cmap, make_box(1.58, 0.46, 1.62, (wx, 0.04, 1.23), omit="b"), WALL_CLAY)
        add_part(bm, cmap, make_box(1.60, 0.49, 0.26, (wx, 0.04, 1.38), omit="b"), BRICK_TERRA)
        add_part(bm, cmap, make_box(1.60, 0.49, 0.38, (wx, 0.04, 0.60), omit="b"), GRANITE_DK)
        x0, x1 = (sx * 1.10, sx * 2.72) if sx > 0 else (sx * 2.72, sx * 1.10)
        add_part(bm, cmap, make_prism_x(x0, x1, w_roof), GIWA_DARK)
        add_part(bm, cmap, make_box(1.64, 0.16, 0.11, (wx, 0.0, 2.47), omit="b"), GIWA_RIDGE)
        # Fine vertical giwa wave-ribs across each wing wall roof (5 street-facing front, 3 rear)
        for side, cnt in ((-1, 5), (1, 3)):
            for k in range(cnt):
                rx = x0 + 0.16 + k * ((x1 - x0 - 0.32) / (cnt - 1))
                add_part(bm, cmap, make_giwa_rib(rx, [(side * 0.44, 2.04), (side * 0.08, 2.44)], hw=0.042, rh=0.056), GIWA_RIDGE, smooth=True)

    # 3) Central raised Soseul-Daemun (솟을대문) timber frame & richly paneled double wood doors
    for sx in (-1, 1):
        add_part(bm, cmap, make_box(0.28, 0.62, 0.24, (sx * 1.04, 0.02, 0.46), omit="b"), GRANITE_DK)
        add_part(bm, cmap, make_box(0.22, 0.56, 2.34, (sx * 1.04, 0.02, 1.66), omit="b"), TIMBER_PINE)

    # Timber lintel crossbeam (창방) & upper roof purlin beam (도리)
    add_part(bm, cmap, make_box(2.38, 0.58, 0.22, (0, 0.02, 2.52)), TIMBER_PINE)
    add_part(bm, cmap, make_box(2.28, 0.64, 0.18, (0, 0.02, 2.74)), TIMBER_PINE)

    # Heavy framed dark-walnut double doors with warm recessed pine panels & antique brass knockers
    add_part(bm, cmap, make_box(1.86, 0.14, 2.08, (0.0, -0.06, 1.44), omit="b"), DOOR_FRAME)
    add_part(bm, cmap, make_box(0.08, 0.18, 2.04, (0.0, -0.07, 1.44), omit="br"), TIMBER_PINE)
    for sx in (-1, 1):
        dx = sx * 0.47
        add_part(bm, cmap, make_box(0.68, 0.17, 0.72, (dx, -0.07, 1.92), omit="r"), DOOR_PANEL)
        add_part(bm, cmap, make_box(0.68, 0.17, 0.76, (dx, -0.07, 0.96), omit="r"), DOOR_PANEL)
        add_part(bm, cmap, make_box(0.14, 0.08, 0.16, (sx * 0.19, -0.15, 1.40), omit="r"), BRASS_KNOCK)

    # 4) Raised curved Korean matte charcoal Giwa (기와) gable roof with concave eaves (처마)
    giwa_prof = [
        (-0.88, 2.74),  # front upturned eave tip
        (-0.52, 2.94),  # concave lower curve
        (-0.14, 3.44),  # upper steep pitch
        (0.14, 3.44),
        (0.52, 2.94),
        (0.88, 2.74),   # rear eave tip
        (0.78, 2.64),
        (0.0, 2.86),
        (-0.78, 2.64),
    ]
    add_part(bm, cmap, make_prism_x(-1.52, 1.52, giwa_prof), GIWA_DARK)

    # Raised main ridge beam (용마루) + upturned end finials (망와) + white lime gable triangles
    add_part(bm, cmap, make_box(3.16, 0.24, 0.18, (0, 0.0, 3.51), omit="b"), GIWA_RIDGE)
    gable_tri = [(-0.54, 2.76), (0.0, 3.38), (0.54, 2.76)]
    for sx in (-1, 1):
        add_part(bm, cmap, make_box(0.18, 0.26, 0.24, (sx * 1.52, 0.0, 3.56), omit="b"), GIWA_RIDGE)
        gx0, gx1 = (sx * 1.18, sx * 1.32) if sx > 0 else (sx * 1.32, sx * 1.18)
        add_part(bm, cmap, make_prism_x(gx0, gx1, gable_tri), LIME_WHITE)

    # Fine vertical curved giwa wave-rib ridges across concave pitches (9 street-facing front, 5 rear)
    for side, cnt in ((-1, 9), (1, 5)):
        pts = [(side * 0.88, 2.74), (side * 0.52, 2.94), (side * 0.14, 3.44)]
        for k in range(cnt):
            tx = -1.36 + k * (2.72 / (cnt - 1))
            add_part(bm, cmap, make_giwa_rib(tx, pts, hw=0.048, rh=0.068), GIWA_RIDGE, smooth=True)
    add_part(bm, cmap, make_box(3.06, 0.07, 0.07, (0, -0.87, 2.72), omit="r"), LIME_WHITE)
    add_part(bm, cmap, make_box(2.70, 0.16, 0.10, (0, -0.66, 2.68), omit="r"), TIMBER_PINE)

    # 5) Traditional warm hanji timber gatepost lantern on right post (clear day silhouette + night glow)
    add_part(bm, cmap, make_box(0.24, 0.24, 0.07, (1.04, -0.36, 2.34), omit="b"), GIWA_DARK)
    add_part(bm, cmap, make_box(0.18, 0.18, 0.26, (1.04, -0.36, 2.18), omit="r"), TIMBER_PINE)
    add_part(bm, cmap, make_box(0.20, 0.20, 0.20, (1.04, -0.36, 2.18), omit="r"), LED_LANTERN)

    finalize_and_export("hanok-gate.glb", bm, cmap, roughness=0.78, metallic=0.06)


if __name__ == "__main__":
    if "--" in sys.argv and sys.argv[sys.argv.index("--") + 1:] == ["--illustrative-awning"]:
        build_commercial_awning(illustrative=True)
    else:
        build_apt_gable_crown()
        build_building_glass_canopy()
        build_commercial_awning()
        build_hanok_gate()
