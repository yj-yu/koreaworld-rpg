"""
scripts/blender/gen_seoul_citizen.py — Blender 4.0.2 Headless Seoul Citizen Pedestrian Mesh (SeoulSim Phase 2)

Generates a stylized-realistic modern Korean pedestrian figure for Three.js InstancedMesh embodiment:
  Output: public/models/seoul-citizen.glb (< 28 KB, < 560 tris, single mesh 'Citizen')

Conventions:
  - 1:1 meters, Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)
  - Feet soles at Z = 0.00 m, total crown height = 1.72 m, recessed dark sole pad to Z = -0.08 m
  - Facing forward along Blender -Y (= Three.js +Z, matching Math.atan2(dx, dz) heading)
  - Vertex colors (linear COLOR_0) engineered for selective InstancedMesh.setColorAt() coat tinting:
      * Coat/jacket/sleeves: cool-neutral bright base (linear b >= r >= 0.60) -> cleanly tinted per citizen
      * Trousers: cool slate base (linear 0.04..0.25, b >= r, Z 0.10..0.84) -> subtle 25% attire harmony
      * Skin, Korean dark hair, ivory inner shirt, sneaker midsole, commuter backpack: strictly protected

Usage:
  /usr/bin/blender --background --python scripts/blender/gen_seoul_citizen.py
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


def make_pbr_material(name, roughness=0.72, metallic=0.04):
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


def add_part(bm, cmap, temp_bm, rgb, smooth=True):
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


def make_loft(rings_spec, segs=8, cap_bot=True, cap_top=True):
    """Build a closed smooth-lofted tubular body from [(cx, cy, z, rx, ry), ...]."""
    bm = bmesh.new()
    rings = []
    for cx, cy, z, rx, ry in rings_spec:
        ring = []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ring.append(bm.verts.new((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    if cap_bot:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_limb_seg(p0, p1, r0, r1, segs=6, cap0=True, cap1=True):
    """Tapered limb cylinder connecting p0 -> p1."""
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    length = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=False, cap_tris=False, segments=segs,
        radius1=r0, radius2=r1, depth=length,
    )
    if cap0 or cap1:
        bm.verts.ensure_lookup_table()
        bot = [v for v in bm.verts if v.co.z < 0]
        top = [v for v in bm.verts if v.co.z > 0]
        bot.sort(key=lambda v: math.atan2(v.co.y, v.co.x), reverse=True)
        top.sort(key=lambda v: math.atan2(v.co.y, v.co.x))
        if cap0 and len(bot) >= 3:
            bm.faces.new(bot)
        if cap1 and len(top) >= 3:
            bm.faces.new(top)
    xf = Matrix.Translation(mid) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_box(sx, sy, sz, pos, rot=None, taper_top=1.0, drop_bottom=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        k = taper_top if v.co.z > 0 else 1.0
        v.co.x *= sx * k
        v.co.y *= sy * k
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


def make_shoe(cx, cy, yaw_z=0.0):
    """Tapered modern sneaker/loafer pointing -Y (front) with recessed -0.08m sole pad."""
    bm_upper = bmesh.new()
    # Sculpted shoe body z=0.02..0.105 (narrower toe toward -Y, rounded heel at +Y)
    pts_bot = [
        (-0.044, -0.115, 0.020), ( 0.044, -0.115, 0.020),
        ( 0.052, -0.020, 0.020), ( 0.045,  0.090, 0.020),
        (-0.045,  0.090, 0.020), (-0.052, -0.020, 0.020),
    ]
    pts_top = [
        (-0.032, -0.105, 0.062), ( 0.032, -0.105, 0.062),
        ( 0.044, -0.015, 0.096), ( 0.040,  0.082, 0.102),
        (-0.040,  0.082, 0.102), (-0.044, -0.015, 0.096),
    ]
    vb = [bm_upper.verts.new(p) for p in pts_bot]
    vt = [bm_upper.verts.new(p) for p in pts_top]
    n = len(vb)
    for i in range(n):
        ni = (i + 1) % n
        bm_upper.faces.new((vb[i], vb[ni], vt[ni], vt[i]))
    bm_upper.faces.new(vt)
    xf = Matrix.Translation((cx, cy, 0.0)) @ Matrix.Rotation(yaw_z, 4, 'Z')
    bmesh.ops.transform(bm_upper, matrix=xf, verts=bm_upper.verts)
    bmesh.ops.recalc_face_normals(bm_upper, faces=bm_upper.faces)

    # Crisp midsole trim z=0.00..0.022 + recessed dark grounding sole pad z=-0.08..0.002
    bm_sole = make_box(0.096, 0.205, 0.022, (0.0, -0.012, 0.011), drop_bottom=True)
    bmesh.ops.transform(bm_sole, matrix=xf, verts=bm_sole.verts)

    bm_pad = make_box(0.082, 0.175, 0.082, (0.0, -0.012, -0.039), drop_bottom=True)
    bmesh.ops.transform(bm_pad, matrix=xf, verts=bm_pad.verts)
    return bm_upper, bm_sole, bm_pad


def make_head_and_hair():
    """Sculpted proportional Korean head (z=1.47..1.69) + dark layered hair cap (z=1.53..1.72)."""
    # Head loft: jaw taper -> cheeks -> temples -> crown (slight forward chin/nose cue on -Y)
    head_rings = [
        (0.0, -0.012, 1.472, 0.056, 0.062),  # chin/jaw base
        (0.0, -0.014, 1.520, 0.078, 0.088),  # lower face/jaw
        (0.0, -0.012, 1.578, 0.088, 0.098),  # cheekbones/nose line
        (0.0, -0.006, 1.635, 0.086, 0.096),  # forehead/temples
        (0.0,  0.002, 1.682, 0.062, 0.070),  # upper skull
    ]
    bm_head = make_loft(head_rings, segs=8, cap_bot=True, cap_top=False)
    # Subtle nose bridge cue on front (-Y) so face reads clearly at 1.65m eye level
    bm_nose = make_box(0.022, 0.026, 0.040, (0.0, -0.106, 1.568), taper_top=0.65, drop_bottom=True)

    # Layered dark Korean hair cap (slightly fuller crown + swept fringe + clean nape)
    hair_rings = [
        (0.0,  0.028, 1.525, 0.082, 0.078),  # nape / back hair edge
        (0.0,  0.010, 1.595, 0.096, 0.104),  # side volume
        (0.0, -0.002, 1.658, 0.095, 0.106),  # upper crown
        (0.0,  0.002, 1.706, 0.068, 0.076),  # top dome
        (0.0,  0.004, 1.720, 0.032, 0.036),  # peak at exact 1.72m
    ]
    bm_hair = make_loft(hair_rings, segs=8, cap_bot=False, cap_top=True)
    # Subtle front fringe brow accent (-Y forehead)
    bm_fringe = make_box(0.145, 0.044, 0.044, (0.0, -0.082, 1.646),
                         rot=Matrix.Rotation(math.radians(-14), 3, 'X'), taper_top=0.88)
    return bm_head, bm_nose, bm_hair, bm_fringe


def build_seoul_citizen():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    # Carefully calibrated sRGB vertex palette for selective InstancedMesh tinting:
    # Coat/sleeves satisfy linear (b >= r >= 0.60) -> tinted by instanceColor in fragment shader.
    COAT_BASE  = (0.91, 0.92, 0.95)  # Neutral bright jacket/coat body (linear ~0.81, 0.83, 0.89)
    COAT_TRIM  = (0.83, 0.85, 0.89)  # Lapels / coat hem subtle tone (linear ~0.66, 0.69, 0.77)
    PANTS_BASE = (0.29, 0.31, 0.36)  # Charcoal-slate trousers (subtle 25% harmony tint)
    SKIN_TONE  = (0.92, 0.75, 0.64)  # Natural warm Korean skin tone (protected: b < r)
    HAIR_DARK  = (0.11, 0.10, 0.11)  # Natural Korean dark espresso-black hair (protected)
    SHIRT_IVRY = (0.96, 0.94, 0.87)  # Crisp ivory inner collar/shirt (protected: b < r)
    SHOE_DARK  = (0.15, 0.16, 0.19)  # Modern dark leather/knit shoe upper
    SOLE_TRIM  = (0.86, 0.84, 0.79)  # Subtle light sneaker midsole rim (protected: b < r)
    SOLE_PAD   = (0.09, 0.09, 0.10)  # Recessed dark sole grounding pad (-0.08m)
    BAG_LEATH  = (0.25, 0.21, 0.19)  # Urban commuter backpack / dark leather-nylon (protected)
    BAG_ACCENT = (0.38, 0.32, 0.28)  # Backpack pocket/zipper flap detail

    # 1. Shoes & grounding sole pads (natural mid-stride stance: left forward -Y, right back +Y)
    for cx, cy, yaw in [(-0.095, -0.078, 0.05), (0.095, 0.072, -0.05)]:
        shoe_u, shoe_s, shoe_p = make_shoe(cx, cy, yaw)
        add_part(bm, cmap, shoe_u, SHOE_DARK, smooth=False)
        add_part(bm, cmap, shoe_s, SOLE_TRIM, smooth=False)
        add_part(bm, cmap, shoe_p, SOLE_PAD, smooth=False)

    # 2. Legs / tailored trousers (hip -> knee -> ankle, natural stride; hidden joint caps omitted)
    add_part(bm, cmap, make_limb_seg((-0.095, -0.068, 0.095), (-0.095, -0.036, 0.465), 0.052, 0.064, 6, False, False), PANTS_BASE, smooth=True)
    add_part(bm, cmap, make_limb_seg((-0.095, -0.036, 0.465), (-0.092,  0.002, 0.835), 0.066, 0.080, 6, False, False), PANTS_BASE, smooth=True)
    add_part(bm, cmap, make_limb_seg(( 0.095,  0.066, 0.095), ( 0.095,  0.028, 0.465), 0.052, 0.064, 6, False, False), PANTS_BASE, smooth=True)
    add_part(bm, cmap, make_limb_seg(( 0.095,  0.028, 0.465), ( 0.092, -0.002, 0.835), 0.066, 0.080, 6, False, False), PANTS_BASE, smooth=True)
    # Pelvis bridge
    pelvis = make_loft([
        (0.0, 0.0, 0.76, 0.168, 0.102),
        (0.0, 0.0, 0.86, 0.172, 0.106),
    ], segs=8, cap_bot=True, cap_top=False)
    add_part(bm, cmap, pelvis, PANTS_BASE, smooth=True)

    # 3. Tailored Seoul coat / jacket torso (z = 0.78 .. 1.42)
    torso_rings = [
        (0.0,  0.004, 0.775, 0.184, 0.118),  # tailored coat hem
        (0.0,  0.000, 0.990, 0.166, 0.106),  # natural waist taper
        (0.0, -0.004, 1.240, 0.194, 0.116),  # chest fullness
        (0.0,  0.000, 1.385, 0.214, 0.106),  # structured shoulders
        (0.0,  0.004, 1.420, 0.115, 0.080),  # collar line
    ]
    add_part(bm, cmap, make_loft(torso_rings, segs=8, cap_bot=True, cap_top=True), COAT_BASE, smooth=True)
    # Coat collar & lapel ridge
    collar = make_loft([
        (0.0, 0.012, 1.390, 0.092, 0.082),
        (0.0, 0.014, 1.440, 0.084, 0.076),
    ], segs=8, cap_bot=False, cap_top=True)
    add_part(bm, cmap, collar, COAT_TRIM, smooth=True)
    # Recessed ivory inner shirt V-panel at front upper chest (-Y)
    shirt_v = make_box(0.068, 0.022, 0.135, (0.0, -0.095, 1.335),
                       rot=Matrix.Rotation(math.radians(9), 3, 'X'), taper_top=1.42, drop_bottom=True)
    add_part(bm, cmap, shirt_v, SHIRT_IVRY, smooth=False)

    # 4. Arms & sleeves (tucked cleanly into shoulder volume, natural counter-stride swing)
    add_part(bm, cmap, make_limb_seg((-0.188,  0.004, 1.352), (-0.226,  0.036, 1.085), 0.056, 0.046, 5, True, False), COAT_BASE, smooth=True)
    add_part(bm, cmap, make_limb_seg((-0.226,  0.036, 1.085), (-0.216,  0.012, 0.855), 0.045, 0.036, 5, False, True), COAT_TRIM, smooth=True)
    add_part(bm, cmap, make_limb_seg((-0.216,  0.012, 0.855), (-0.210, -0.005, 0.768), 0.033, 0.026, 5, False, True), SKIN_TONE, smooth=True)
    add_part(bm, cmap, make_limb_seg(( 0.188, -0.004, 1.352), ( 0.226, -0.032, 1.085), 0.056, 0.046, 5, True, False), COAT_BASE, smooth=True)
    add_part(bm, cmap, make_limb_seg(( 0.226, -0.032, 1.085), ( 0.218, -0.084, 0.865), 0.045, 0.036, 5, False, True), COAT_TRIM, smooth=True)
    add_part(bm, cmap, make_limb_seg(( 0.218, -0.084, 0.865), ( 0.210, -0.106, 0.778), 0.033, 0.026, 5, False, True), SKIN_TONE, smooth=True)

    # 5. Neck, head & dark Korean hair
    add_part(bm, cmap, make_limb_seg((0.0, 0.002, 1.400), (0.0, -0.006, 1.495), 0.054, 0.048, 6, False, False), SKIN_TONE, smooth=True)
    bm_head, bm_nose, bm_hair, bm_fringe = make_head_and_hair()
    add_part(bm, cmap, bm_head, SKIN_TONE, smooth=True)
    add_part(bm, cmap, bm_nose, SKIN_TONE, smooth=False)
    add_part(bm, cmap, bm_hair, HAIR_DARK, smooth=True)
    add_part(bm, cmap, bm_fringe, HAIR_DARK, smooth=False)

    # 6. Sleek Seoul commuter backpack on upper back (+Y) + subtle front shoulder straps
    add_part(bm, cmap, make_box(0.255, 0.112, 0.365, (0.0, 0.158, 1.155), taper_top=0.86), BAG_LEATH, smooth=False)
    add_part(bm, cmap, make_box(0.215, 0.038, 0.165, (0.0, 0.218, 1.065), taper_top=0.92), BAG_ACCENT, smooth=False)
    for sx in (-0.125, 0.125):
        add_part(bm, cmap, make_box(0.034, 0.185, 0.024, (sx, 0.025, 1.392), drop_bottom=True), BAG_LEATH, smooth=False)

    # Finalize single mesh 'Citizen' with linear COLOR_0
    mesh = bpy.data.meshes.new("Citizen")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("CitizenPBR", roughness=0.72, metallic=0.04)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Citizen", mesh)
    bpy.context.collection.objects.link(obj)

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, "seoul-citizen.glb")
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
    zs = [v.co.z for v in mesh.vertices]
    print(f"[gen_seoul_citizen] seoul-citizen.glb -> {tris} tris, {fsize} B ({fsize / 1024:.2f} KB), Z=[{min(zs):.3f}, {max(zs):.3f}]")


if __name__ == "__main__":
    build_seoul_citizen()
