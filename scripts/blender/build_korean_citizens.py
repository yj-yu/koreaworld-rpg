"""
scripts/blender/build_korean_citizens.py — Blender 4.0.2 Headless Quaternius CC0 Korean 9-Archetype Citizen Pack

Directly imports and assembles verified CC0 Quaternius modular character parts from
`public/avatar-assets/parts/` (read-only), poses each archetype cleanly in a symmetric
walking-ready standing posture, re-proportions elementary children and relaxed seniors,
adds clean Korean urban accessories anchored to evaluated bone positions, bakes crisp
linear sRGB vertex colors (COLOR_0) on a single merged mesh per archetype, decimates
with material-boundary preservation to ~1,250-1,650 tris (<= 45 KB binary GLB), grounds
feet soles cleanly at Z = 0.000 m (glTF Y = 0.000 m), faces Blender -Y (= Three.js +Z),
and writes `public/models/citizens/manifest.json`.

Usage:
  /usr/bin/blender --background --factory-startup --python scripts/blender/build_korean_citizens.py
  /usr/bin/blender --background --factory-startup --python scripts/blender/build_korean_citizens.py -- --sheet /tmp/seoulworld-audit/wave4-kr-chars/00-character-pack-sheet.png
"""
import hashlib
import json
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PARTS_DIR = os.path.join(ROOT, "public", "avatar-assets", "parts")
OUT_DIR = os.path.join(ROOT, "public", "models", "citizens")
os.makedirs(OUT_DIR, exist_ok=True)


def hex_to_srgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_lin(h):
    r, g, b = hex_to_srgb(h)
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_vc_material(name="KoreanCitizenPBR", roughness=0.74, metallic=0.04):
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


def make_solid_mat(name, hex_col):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_to_lin(hex_col)
        bsdf.inputs["Roughness"].default_value = 0.74
        bsdf.inputs["Metallic"].default_value = 0.04
    return mat


def add_bm_mesh(name, bm, hex_col, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    mat = make_solid_mat(f"Acc_{name}", hex_col)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def bm_box(sx, sy, sz, pos, rot_deg=(0, 0, 0), taper_top=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        k = taper_top if v.co.z > 0 else 1.0
        v.co.x *= sx * k
        v.co.y *= sy * k
        v.co.z *= sz
    rot = Euler([math.radians(a) for a in rot_deg], 'XYZ').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)) @ rot, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def bm_cyl(r1, r2, depth, pos, segs=8, rot_deg=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    rot = Euler([math.radians(a) for a in rot_deg], 'XYZ').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)) @ rot, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def bm_sphere(rx, ry, rz, pos, segs=10, rings=7):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    for v in bm.verts:
        v.co.x *= rx
        v.co.y *= ry
        v.co.z *= rz
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def bm_cap(head_pos, rx, ry, rz, crown_hex, brim_hex, prefix):
    """Sculpted Korean baseball/outdoor cap sitting cleanly over the head crown."""
    objs = []
    # Half-dome crown
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=7, radius=1.0)
    to_del = [v for v in bm.verts if v.co.z < -0.10]
    if to_del:
        bmesh.ops.delete(bm, geom=to_del, context='VERTS')
    for v in bm.verts:
        v.co.x *= rx
        v.co.y *= ry
        v.co.z *= rz
    rot = Euler((math.radians(-6), 0, 0), 'XYZ').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(head_pos)) @ rot, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    objs.append(add_bm_mesh(f"{prefix}_CapCrown", bm, crown_hex, smooth=True))

    # Forward visor brim (-Y)
    brim_pos = (head_pos[0], head_pos[1] - ry * 0.92, head_pos[2] - rz * 0.06)
    bm2 = bm_box(rx * 1.65, ry * 0.85, 0.014, brim_pos, rot_deg=(10, 0, 0), taper_top=0.86)
    objs.append(add_bm_mesh(f"{prefix}_CapBrim", bm2, brim_hex, smooth=False))
    return objs


def bm_backpack(chest_pos, w, d, h, main_hex, accent_hex, strap_hex, prefix, safety_strip=False):
    objs = []
    bx, by, bz = chest_pos[0], chest_pos[1] + 0.145 + d * 0.42, chest_pos[2] - 0.14
    objs.append(add_bm_mesh(f"{prefix}_PackBody", bm_box(w, d, h, (bx, by, bz), taper_top=0.88), main_hex, smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_PackPocket", bm_box(w * 0.82, d * 0.34, h * 0.42, (bx, by + d * 0.54, bz - h * 0.16), taper_top=0.92), accent_hex, smooth=False))
    if safety_strip:
        objs.append(add_bm_mesh(f"{prefix}_PackReflect", bm_box(w * 0.86, 0.012, h * 0.14, (bx, by + d * 0.72, bz + h * 0.16)), "#f4f7fa", smooth=False))
    # Shoulder straps over collar
    for sx in (-w * 0.42, w * 0.42):
        objs.append(add_bm_mesh(f"{prefix}_Strap_{'L' if sx > 0 else 'R'}", bm_box(0.028, 0.17, 0.022, (bx + sx, chest_pos[1] + 0.02, chest_pos[2] + 0.075)), strap_hex, smooth=False))
    return objs


def bm_briefcase(hand_pos, main_hex, trim_hex, prefix):
    objs = []
    hx, hy, hz = hand_pos[0] - 0.045, hand_pos[1] - 0.01, hand_pos[2] - 0.17
    objs.append(add_bm_mesh(f"{prefix}_CaseBody", bm_box(0.085, 0.36, 0.25, (hx, hy, hz), taper_top=0.95), main_hex, smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_CaseHandle", bm_box(0.024, 0.11, 0.045, (hx, hy, hz + 0.145)), trim_hex, smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_CaseClasp", bm_box(0.092, 0.04, 0.028, (hx, hy, hz + 0.06)), "#c9a85c", smooth=False))
    return objs


def bm_tote(hand_pos, main_hex, strap_hex, prefix, w=0.11, d=0.29, h=0.28):
    objs = []
    hx, hy, hz = hand_pos[0] - 0.055, hand_pos[1] + 0.01, hand_pos[2] - h * 0.56
    objs.append(add_bm_mesh(f"{prefix}_ToteBody", bm_box(w, d, h, (hx, hy, hz), taper_top=1.12), main_hex, smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_ToteStrap", bm_box(0.022, 0.15, 0.11, (hx, hy, hz + h * 0.58)), strap_hex, smooth=False))
    return objs


def bm_cane(hand_pos, wood_hex, tip_hex, prefix):
    """Wooden walking cane from right hand smoothly down to exact floor z = 0.002."""
    objs = []
    gx, gy, gz = hand_pos[0] - 0.035, hand_pos[1] - 0.03, hand_pos[2] - 0.01
    shaft_h = max(0.45, gz - 0.01)
    objs.append(add_bm_mesh(f"{prefix}_CaneShaft", bm_cyl(0.013, 0.015, shaft_h, (gx, gy, shaft_h * 0.5 + 0.01), segs=8), wood_hex, smooth=True))
    # Rubber ground tip
    objs.append(add_bm_mesh(f"{prefix}_CaneTip", bm_cyl(0.016, 0.015, 0.028, (gx, gy, 0.014), segs=8), tip_hex, smooth=True))
    # Classic curved/T handle grip
    objs.append(add_bm_mesh(f"{prefix}_CaneGrip", bm_box(0.028, 0.11, 0.026, (gx, gy + 0.025, gz + 0.008)), wood_hex, smooth=True))
    return objs


def bm_pouch(hip_pos, main_hex, accent_hex, prefix):
    objs = []
    px, py, pz = hip_pos[0] - 0.175, hip_pos[1] - 0.02, hip_pos[2] + 0.02
    objs.append(add_bm_mesh(f"{prefix}_Pouch", bm_box(0.07, 0.13, 0.14, (px, py, pz)), main_hex, smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_PouchFlap", bm_box(0.075, 0.135, 0.045, (px, py, pz + 0.045)), accent_hex, smooth=False))
    return objs


def bm_senior_perm(head_pos, hair_hex, prefix):
    """Soft salt-and-pepper Korean halmoni curled-perm volume around crown & back/sides."""
    objs = []
    hx, hy, hz = head_pos
    puffs = [
        (0.0, 0.025, 0.095, 0.112, 0.118, 0.088),
        (-0.082, 0.015, 0.045, 0.068, 0.085, 0.075),
        (0.082, 0.015, 0.045, 0.068, 0.085, 0.075),
        (0.0, 0.078, 0.032, 0.095, 0.072, 0.076),
    ]
    for idx, (dx, dy, dz, rx, ry, rz) in enumerate(puffs):
        objs.append(add_bm_mesh(f"{prefix}_Perm{idx}", bm_sphere(rx, ry, rz, (hx + dx, hy + dy, hz + dz), segs=9, rings=6), hair_hex, smooth=True))
    return objs


def bm_hair_clip(head_pos, clip_hex, prefix):
    hx, hy, hz = head_pos
    return [add_bm_mesh(f"{prefix}_HairClip", bm_box(0.042, 0.024, 0.018, (hx + 0.092, hy - 0.065, hz + 0.075), rot_deg=(0, 12, -25)), clip_hex, smooth=False)]


def bm_hiking_vest_collar(chest_pos, vest_hex, pocket_hex, prefix):
    """Clean Korean senior outdoor quilted hiking vest (등산 조끼) over long-sleeve shirt."""
    cx, cy, cz = chest_pos
    objs = [
        # Torso wrap shell around chest/waist
        add_bm_mesh(f"{prefix}_VestBody", bm_box(0.32, 0.235, 0.44, (cx, cy + 0.004, cz - 0.165), taper_top=1.08), vest_hex, smooth=False),
        # Stand-up outdoor collar
        add_bm_mesh(f"{prefix}_VestCollar", bm_cyl(0.095, 0.090, 0.055, (cx, cy + 0.004, cz + 0.085), segs=10), pocket_hex, smooth=True),
        # Twin front zip pockets
        add_bm_mesh(f"{prefix}_VestPktL", bm_box(0.085, 0.022, 0.095, (cx + 0.085, cy - 0.118, cz - 0.19)), pocket_hex, smooth=False),
        add_bm_mesh(f"{prefix}_VestPktR", bm_box(0.085, 0.022, 0.095, (cx - 0.085, cy - 0.118, cz - 0.19)), pocket_hex, smooth=False),
    ]
    return objs


def set_clean_pose(arm, style="adult", arm_down_deg=73.0, elbow_fwd_deg=11.0, right_hold=False, head_scale=1.0, leg_scale_z=1.0, stoop_deg=0.0):
    """Reset all pose bones to symmetric rest, then apply clean natural standing posture."""
    arm.data.pose_position = 'POSE'
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)

    def rot(name, rx=0.0, ry=0.0, rz=0.0):
        pb = arm.pose.bones.get(name)
        if pb:
            pb.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))

    def scl(name, sx=1.0, sy=1.0, sz=1.0):
        pb = arm.pose.bones.get(name)
        if pb:
            pb.scale = (sx, sy, sz)

    # Relaxed arms comfortably down at sides (matching UpperArm local axes verified in Blender)
    rot("Shoulder.L", 0, 0, -4)
    rot("Shoulder.R", 0, 0, 4)
    rot("UpperArm.L", -arm_down_deg, 0, 4)
    rot("UpperArm.R", -(arm_down_deg - (4 if right_hold else 0)), 0, -4)
    rot("LowerArm.L", 0, 0, -elbow_fwd_deg)
    rot("LowerArm.R", 0, 0, elbow_fwd_deg + (10 if right_hold else 0))

    # Subtle natural senior stoop
    if stoop_deg > 0:
        rot("Torso", stoop_deg * 0.55, 0, 0)
        rot("Chest", stoop_deg * 0.45, 0, 0)
        rot("Neck", -stoop_deg * 0.55, 0, 0)
        rot("Head", -stoop_deg * 0.25, 0, 0)

    # Child proportions: larger head-to-body ratio (~1:5.5), slightly narrower shoulders, shorter legs
    if head_scale != 1.0:
        scl("Head", head_scale, head_scale, head_scale)
        scl("Neck", 0.94, 0.94, 0.90)
    if style == "child":
        scl("Chest", 0.92, 0.95, 0.96)
        scl("UpperArm.L", 0.92, 0.90, 0.92)
        scl("UpperArm.R", 0.92, 0.90, 0.92)
    if leg_scale_z != 1.0:
        # Shorten legs gently while pulling Body down to stay grounded
        scl("UpperLeg.L", 1.0, leg_scale_z, 1.0)
        scl("UpperLeg.R", 1.0, leg_scale_z, 1.0)

    bpy.context.view_layer.update()


def bone_world_pos(arm, bone_name):
    pb = arm.pose.bones.get(bone_name)
    if not pb:
        return Vector((0, 0, 1.0))
    return arm.matrix_world @ pb.head


# 9 Korean multi-demographic archetypes (all derived from CC0 Quaternius modular parts)
ARCHETYPES = [
    {
        "id": "kr-office-m",
        "labelKo": "직장인 (남)",
        "labelEn": "Office Worker (M)",
        "heightM": 1.75,
        "parts": ["m-suit-head.glb", "m-suit-top.glb", "m-suit-legs.glb", "m-suit-feet.glb"],
        "colors": {
            "Skin": "#e5be9e", "Hair": "#1a1718", "Eyebrows": "#1a1718", "Eye": "#161414",
            "Suit": "#232e42", "White": "#edf1f6", "Tie": "#6b2330", "Black": "#1b1a1c",
        },
        "pose": {"style": "adult", "arm_down_deg": 78, "elbow_fwd_deg": 10, "right_hold": True},
        "accessories": ["briefcase"],
        "target_tris": 1360,
    },
    {
        "id": "kr-office-f",
        "labelKo": "직장인 (여)",
        "labelEn": "Office Worker (F)",
        "heightM": 1.64,
        "parts": ["f-suit-head.glb", "f-suit-top.glb", "f-suit-legs.glb", "f-suit-feet.glb"],
        "colors": {
            "Skin": "#ebc6a8", "Hair_Brown": "#1c1718", "Hair_Blond": "#261f20", "Brown": "#161314",
            "Black": "#b8a38c", "White": "#f4efe8",
        },
        "part_overrides": {
            "f-suit-legs.glb": {"Black": "#292e3b"},
            "f-suit-feet.glb": {"Black": "#201e20"},
        },
        "pose": {"style": "adult", "arm_down_deg": 78, "elbow_fwd_deg": 12, "right_hold": True},
        "accessories": ["office_tote"],
        "target_tris": 1360,
    },
    {
        "id": "kr-youth-m",
        "labelKo": "청년·대학생 (남)",
        "labelEn": "Youth / Student (M)",
        "heightM": 1.73,
        "parts": ["m-casualhoodie-head.glb", "m-casualhoodie-top.glb", "m-casual2-legs.glb", "m-casualhoodie-feet.glb"],
        "colors": {
            "Skin": "#e6bfa0", "Hair": "#191618", "Eyebrows": "#191618", "Eye": "#151314",
            "Purple": "#4a6382", "LightBlue": "#252b36", "White": "#eff2f5",
        },
        "part_overrides": {
            "m-casualhoodie-feet.glb": {"Purple": "#dfe4ea", "White": "#f3f5f8"},
        },
        "pose": {"style": "adult", "arm_down_deg": 78, "elbow_fwd_deg": 12},
        "accessories": ["commuter_backpack"],
        "target_tris": 1360,
    },
    {
        "id": "kr-youth-f",
        "labelKo": "청년·대학생 (여)",
        "labelEn": "Youth / Student (F)",
        "heightM": 1.62,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-casual-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#edc9ac", "Hair_Brown": "#1d1718", "Hair_Blond": "#282021", "Brown": "#161314",
            "White": "#e4d9c9", "Orange": "#3b567a", "Grey": "#eef0f3",
        },
        "pose": {"style": "adult", "arm_down_deg": 78, "elbow_fwd_deg": 13, "right_hold": True},
        "accessories": ["eco_bag"],
        "target_tris": 1360,
    },
    {
        "id": "kr-worker",
        "labelKo": "현장·서비스직",
        "labelEn": "Field / Service Worker",
        "heightM": 1.72,
        "parts": ["m-suit-head.glb", "m-worker-top.glb", "m-worker-legs.glb", "m-worker-feet.glb"],
        "colors": {
            "Skin": "#dfb492", "Hair": "#1a1718", "Eyebrows": "#1a1718", "Eye": "#161414",
            "LightBrown": "#2a3e5a", "Worker_Vest": "#e06d1d", "Worker_Yellow": "#d8e63a",
            "Brown": "#2c333e", "Brown2": "#222730", "Grey": "#2c2826", "Black": "#1b1918",
        },
        "pose": {"style": "adult", "arm_down_deg": 77, "elbow_fwd_deg": 12},
        "accessories": ["worker_cap", "utility_pouch"],
        "target_tris": 1360,
    },
    {
        "id": "kr-child-boy",
        "labelKo": "어린이·초등 (남)",
        "labelEn": "Elementary Boy",
        "heightM": 1.22,
        "parts": ["m-casualhoodie-head.glb", "m-casualhoodie-top.glb", "m-casual2-legs.glb", "m-casualhoodie-feet.glb"],
        "colors": {
            "Skin": "#ecc6a8", "Hair": "#181618", "Eyebrows": "#181618", "Eye": "#151314",
            "Purple": "#2e78c8", "LightBlue": "#2c3a4f", "White": "#f2f4f7",
        },
        "part_overrides": {
            "m-casualhoodie-feet.glb": {"Purple": "#2f6fb8", "White": "#f4f6f9"},
        },
        "pose": {"style": "child", "arm_down_deg": 76, "elbow_fwd_deg": 13, "head_scale": 1.24, "leg_scale_z": 0.90},
        "accessories": ["kid_cap", "yellow_school_pack"],
        "target_tris": 1360,
    },
    {
        "id": "kr-child-girl",
        "labelKo": "어린이·초등 (여)",
        "labelEn": "Elementary Girl",
        "heightM": 1.18,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-formal-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#eec9ac", "Hair_Brown": "#1a1618", "Hair_Blond": "#231d1f", "Brown": "#151214",
            "White": "#e48996", "LimeGreen": "#2e3d59", "Grey": "#f2f4f7",
        },
        "pose": {"style": "child", "arm_down_deg": 76, "elbow_fwd_deg": 13, "head_scale": 1.24, "leg_scale_z": 0.90},
        "accessories": ["hair_clip", "girl_school_pack"],
        "target_tris": 1360,
    },
    {
        "id": "kr-senior-m",
        "labelKo": "어르신 (남)",
        "labelEn": "Senior (M)",
        "heightM": 1.64,
        "parts": ["m-suit-head.glb", "m-worker-top.glb", "m-casual2-legs.glb", "m-farmer-feet.glb"],
        "colors": {
            "Skin": "#deb493", "Hair": "#c6cbd3", "Eyebrows": "#9ca2ac", "Eye": "#1a1718",
            "LightBrown": "#e0dbd0", "Worker_Vest": "#54654c", "Worker_Yellow": "#42503b",
            "LightBlue": "#9f917b", "Brown": "#3c342c", "Brown2": "#2a241f",
        },
        "pose": {"style": "senior", "arm_down_deg": 77, "elbow_fwd_deg": 12, "right_hold": True, "stoop_deg": 6.0},
        "accessories": ["senior_cap", "cane"],
        "target_tris": 1360,
    },
    {
        "id": "kr-senior-f",
        "labelKo": "어르신 (여)",
        "labelEn": "Senior (F)",
        "heightM": 1.54,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-suit-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#e2b999", "Hair_Brown": "#bec4ce", "Hair_Blond": "#d5dae2", "Brown": "#1c181a",
            "White": "#965470", "Black": "#343740", "Grey": "#2b2829",
        },
        "pose": {"style": "senior", "arm_down_deg": 77, "elbow_fwd_deg": 13, "right_hold": True, "stoop_deg": 5.0},
        "accessories": ["senior_perm", "market_tote"],
        "target_tris": 1360,
    },
]


def clean_mesh_normals(me):
    """Strip imported Quaternius custom split normals & sharp tags so shading is 100% smooth & compact."""
    me.use_auto_smooth = False
    if hasattr(me, "free_normals_split"):
        me.free_normals_split()
    for aname in ("sharp_edge", "sharp_face", "custom_normal"):
        if aname in me.attributes:
            me.attributes.remove(me.attributes[aname])
    for p in me.polygons:
        p.use_smooth = True
    me.update()


def import_and_bake_part(part_filename, color_map, pose_cfg):
    """Import one Quaternius part GLB, pose its armature cleanly, bake & weld mesh, recolor mats."""
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PARTS_DIR, part_filename))
    new_objs = [o for o in bpy.context.scene.objects if o not in before]

    arm = next((o for o in new_objs if o.type == 'ARMATURE'), None)
    meshes = [o for o in new_objs if o.type == 'MESH' and 'Icosphere' not in o.name]
    junk = [o for o in new_objs if o.type == 'MESH' and 'Icosphere' in o.name]
    for j in junk:
        bpy.data.objects.remove(j, do_unlink=True)

    anchors = {}
    if arm:
        set_clean_pose(arm, **pose_cfg)
        for bname in ("Head", "Chest", "Hips", "Wrist.R", "Wrist.L"):
            anchors[bname] = bone_world_pos(arm, bname).copy()

    baked = []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in meshes:
        eo = o.evaluated_get(dg)
        me_eval = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=False, depsgraph=dg)
        me_eval.transform(eo.matrix_world)
        # Weld Quaternius unwelded polygon seams cleanly (preserves original outward winding!)
        bm_w = bmesh.new()
        bm_w.from_mesh(me_eval)
        bmesh.ops.remove_doubles(bm_w, verts=bm_w.verts, dist=0.002)
        bm_w.to_mesh(me_eval)
        bm_w.free()
        # Replace materials IN-PLACE so every polygon keeps its exact original material_index!
        for idx, m in enumerate(list(me_eval.materials)):
            raw_name = (m.name.split(".")[0] if m else "Default")
            hex_c = color_map.get(raw_name, "#808080")
            me_eval.materials[idx] = make_solid_mat(f"Col_{part_filename}_{idx}_{raw_name}", hex_c)
        # Drop any preexisting color attributes from Quaternius (e.g. m-casual2-legs 'Col')
        while len(me_eval.color_attributes) > 0:
            me_eval.color_attributes.remove(me_eval.color_attributes[0])
        clean_mesh_normals(me_eval)
        bo = bpy.data.objects.new(f"Baked_{o.name}", me_eval)
        bpy.context.collection.objects.link(bo)
        baked.append(bo)

    for o in new_objs:
        if o not in junk and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)

    return baked, anchors


def build_archetype(spec):
    clear_scene()
    all_objs = []
    anchors = {}

    for part_file in spec["parts"]:
        cmap = dict(spec["colors"])
        if part_file in spec.get("part_overrides", {}):
            cmap.update(spec["part_overrides"][part_file])
        baked, part_anchors = import_and_bake_part(part_file, cmap, spec["pose"])
        all_objs.extend(baked)
        anchors.update(part_anchors)

    xs, ys, zs = [], [], []
    for o in all_objs:
        for v in o.data.vertices:
            xs.append(v.co.x)
            ys.append(v.co.y)
            zs.append(v.co.z)
    raw_zmin = min(zs)
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    shift = Vector((-cx, -cy, -raw_zmin))
    for o in all_objs:
        o.data.transform(Matrix.Translation(shift))
    for k in list(anchors.keys()):
        anchors[k] = anchors[k] + shift

    aid = spec["id"]
    head_p = anchors.get("Head", Vector((0, 0, 1.62)))
    chest_p = anchors.get("Chest", Vector((0, 0, 1.38)))
    hips_p = anchors.get("Hips", Vector((0, 0, 0.90)))
    wrist_r = anchors.get("Wrist.R", Vector((-0.24, -0.05, 0.85)))

    for acc in spec.get("accessories", []):
        if acc == "briefcase":
            all_objs.extend(bm_briefcase(wrist_r, "#2a201b", "#181310", aid))
        elif acc == "office_tote":
            all_objs.extend(bm_tote(wrist_r, "#5a3c2e", "#3b261c", aid, w=0.10, d=0.28, h=0.26))
        elif acc == "commuter_backpack":
            all_objs.extend(bm_backpack(chest_p, 0.27, 0.125, 0.37, "#242830", "#383f4d", "#1c1f26", aid))
        elif acc == "eco_bag":
            all_objs.extend(bm_tote(wrist_r, "#ebe3d2", "#cfc4ae", aid, w=0.09, d=0.27, h=0.30))
        elif acc == "worker_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.160), 0.132, 0.146, 0.100, "#1f3554", "#172942", aid))
        elif acc == "utility_pouch":
            all_objs.extend(bm_pouch(hips_p, "#242830", "#d86b1e", aid))
        elif acc == "kid_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.192), 0.158, 0.172, 0.114, "#245ca8", "#f0f3f7", aid))
        elif acc == "yellow_school_pack":
            all_objs.extend(bm_backpack(chest_p, 0.29, 0.145, 0.36, "#f4c422", "#e2ad12", "#2b384c", aid, safety_strip=True))
        elif acc == "hair_clip":
            all_objs.extend(bm_hair_clip((head_p.x, head_p.y, head_p.z + 0.06), "#eb4e5b", aid))
        elif acc == "girl_school_pack":
            all_objs.extend(bm_backpack(chest_p, 0.27, 0.135, 0.34, "#f4c422", "#e67c8e", "#363e52", aid, safety_strip=True))
        elif acc == "senior_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.160), 0.130, 0.144, 0.098, "#4b5a46", "#394535", aid))
        elif acc == "hiking_vest_collar":
            all_objs.extend(bm_hiking_vest_collar(chest_p, "#5a6852", "#475340", aid))
        elif acc == "cane":
            all_objs.extend(bm_cane(wrist_r, "#593822", "#1e1c1c", aid))
        elif acc == "senior_perm":
            all_objs.extend(bm_senior_perm((head_p.x, head_p.y, head_p.z + 0.055), "#c5cbd4", aid))
        elif acc == "market_tote":
            all_objs.extend(bm_tote(wrist_r, "#6d4862", "#4c3245", aid, w=0.12, d=0.28, h=0.26))

    # Join all objects into one single mesh
    bpy.ops.object.select_all(action='DESELECT')
    for o in all_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = all_objs[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = aid
    obj.data.name = aid

    # Strip any custom split normals & sharp tags before scaling/decimation
    clean_mesh_normals(obj.data)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    try:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:
        pass
    bpy.ops.object.mode_set(mode='OBJECT')

    # Scale uniformly to exact target height and ground cleanly at z = 0.000
    me = obj.data
    zs = [v.co.z for v in me.vertices]
    zmin, zmax = min(zs), max(zs)
    cur_h = max(0.01, zmax - zmin)
    sc = spec["heightM"] / cur_h
    me.transform(Matrix.Translation((0, 0, -zmin)))
    me.transform(Matrix.Scale(sc, 4))
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    me.transform(Matrix.Translation((-(min(xs) + max(xs)) * 0.5, -(min(ys) + max(ys)) * 0.5, -min(zs))))

    # Preserve crisp material boundaries while decimating into ~1,300-1,500 tris (<= 45 KB)
    me.calc_loop_triangles()
    cur_tris = len(me.loop_triangles)
    target_tris = spec.get("target_tris", 1420)
    if cur_tris > target_tris:
        dec = obj.modifiers.new("Decimate", 'DECIMATE')
        dec.decimate_type = 'COLLAPSE'
        dec.ratio = max(0.18, min(0.95, target_tris / cur_tris))
        dec.delimit = {'MATERIAL'}
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)

    # Re-ground exact z_min = 0.000 and ensure zero split/sharp normals
    me = obj.data
    zmin_after = min(v.co.z for v in me.vertices)
    if abs(zmin_after) > 1e-6:
        me.transform(Matrix.Translation((0, 0, -zmin_after)))
    clean_mesh_normals(me)

    # Bake per-material solid linear colors into CORNER BYTE_COLOR attribute ("Color")
    mat_lin = []
    for m in me.materials:
        bsdf = m.node_tree.nodes.get("Principled BSDF") if m and m.use_nodes else None
        col = tuple(bsdf.inputs["Base Color"].default_value[:4]) if bsdf else (0.5, 0.5, 0.5, 1.0)
        mat_lin.append(col)

    col_attr = me.color_attributes.new(name="Color", type='BYTE_COLOR', domain='CORNER')
    for poly in me.polygons:
        c = mat_lin[poly.material_index] if poly.material_index < len(mat_lin) else (0.5, 0.5, 0.5, 1.0)
        for li in poly.loop_indices:
            col_attr.data[li].color = c

    # Replace multi-material list with ONE unified vertex-color PBR material (1 primitive!)
    me.materials.clear()
    unified_mat = make_vc_material("KoreanCitizenPBR", roughness=0.76, metallic=0.02)
    me.materials.append(unified_mat)
    for poly in me.polygons:
        poly.material_index = 0
        poly.use_smooth = True
    clean_mesh_normals(me)

    # Export single-primitive binary GLB (glTF Y-up, linear COLOR_0, smooth normals)
    out_path = os.path.join(OUT_DIR, f"{aid}.glb")
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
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

    me.calc_loop_triangles()
    tris = len(me.loop_triangles)
    fsize = os.path.getsize(out_path)
    with open(out_path, "rb") as fp:
        sha256 = hashlib.sha256(fp.read()).hexdigest()
    zs = [v.co.z for v in me.vertices]
    print(f"[build_korean_citizens] {aid}.glb -> {tris} tris, {fsize} B ({fsize/1024:.2f} KB), Z=[{min(zs):.3f}, {max(zs):.3f}]")
    return {
        "id": aid,
        "file": f"models/citizens/{aid}.glb",
        "labelKo": spec["labelKo"],
        "labelEn": spec["labelEn"],
        "heightM": round(max(zs), 2),
        "tris": tris,
        "bytes": fsize,
        "sha256": sha256,
        "quaterniusSourceParts": spec["parts"],
        "license": "CC0-1.0",
    }


def render_contact_sheet(manifest_items, out_png):
    """Render a crisp 3x3 studio front-3/4 + back-3/4 lineup sheet with metric height reference ruler."""
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    clear_scene()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    sc.render.resolution_x = 1500
    sc.render.resolution_y = 1125
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'

    w = bpy.data.worlds.new("StudioWorld")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.16, 0.21, 0.28, 1.0)
        bg.inputs["Strength"].default_value = 0.95

    col_x = [-2.55, 0.0, 2.55]
    row_z = [4.50, 2.25, 0.0]

    for idx, item in enumerate(manifest_items):
        r, c = divmod(idx, 3)
        px, pz = col_x[c], row_z[r]

        add_bm_mesh(f"Floor_{idx}", bm_box(2.25, 1.10, 0.04, (px, 0.0, pz - 0.02)), "#475569", smooth=False)
        add_bm_mesh(f"Back_{idx}", bm_box(2.25, 0.02, 2.00, (px, 0.48, pz + 1.00)), "#263142", smooth=False)
        for hm, hcol in [(0.5, "#475569"), (1.0, "#64748b"), (1.2, "#eab308"), (1.5, "#64748b"), (1.75, "#38bdf8")]:
            add_bm_mesh(f"Rule_{idx}_{hm}", bm_box(2.20, 0.026, 0.012, (px, 0.465, pz + hm)), hcol, smooth=False)

        glb_path = os.path.join(ROOT, "public", item["file"])
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=glb_path)
        for o in bpy.context.scene.objects:
            if o not in before and o.type == 'MESH':
                o.rotation_mode = 'XYZ'
                o.location = (px - 0.36, -0.02, pz)
                o.rotation_euler = (0.0, 0.0, math.radians(28))
                dup = o.copy()
                dup.data = o.data
                dup.rotation_mode = 'XYZ'
                dup.location = (px + 0.42, 0.06, pz)
                dup.rotation_euler = (0.0, 0.0, math.radians(-148))
                bpy.context.collection.objects.link(dup)

    def add_light(name, ltype, energy, pos, rot_deg, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, ltype)
        ld.energy = energy
        ld.color = color
        if ltype == 'AREA':
            ld.size = 7.0
        lo = bpy.data.objects.new(name, ld)
        lo.location = pos
        lo.rotation_euler = [math.radians(a) for a in rot_deg]
        bpy.context.collection.objects.link(lo)

    add_light("Key", 'AREA', 1500, (-5.0, -7.5, 8.0), (62, 0, -28), (1.0, 0.97, 0.93))
    add_light("Fill", 'AREA', 850, (5.5, -7.0, 4.5), (72, 0, 34), (0.90, 0.95, 1.0))
    add_light("Rim", 'AREA', 550, (0.0, 5.5, 6.5), (120, 0, 180), (0.95, 0.98, 1.0))

    cam_data = bpy.data.cameras.new("SheetCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 9.4
    cam = bpy.data.objects.new("SheetCam", cam_data)
    cam.location = (0.0, -9.0, 3.30)
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam

    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[build_korean_citizens] Rendered 3x3 studio contact sheet -> {out_png}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    sheet_path = None
    for i, a in enumerate(argv):
        if a == "--sheet" and i + 1 < len(argv):
            sheet_path = argv[i + 1]

    items = [build_archetype(spec) for spec in ARCHETYPES]
    manifest = {
        "schemaVersion": "seoulsim.citizens.pack.v1",
        "license": "CC0-1.0",
        "sourceAttribution": "Quaternius Ultimate Modular Characters (CC0-1.0, public/avatar-assets/parts/) assembled & adapted for SeoulSim Korean multi-demographic pedestrians",
        "generator": "scripts/blender/build_korean_citizens.py",
        "archetypes": items,
    }
    mpath = os.path.join(OUT_DIR, "manifest.json")
    with open(mpath, "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    print(f"[build_korean_citizens] Wrote {mpath} ({len(items)} archetypes)")

    if sheet_path:
        render_contact_sheet(items, sheet_path)


if __name__ == "__main__":
    main()
