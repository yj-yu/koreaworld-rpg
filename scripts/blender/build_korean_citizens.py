"""
scripts/blender/build_korean_citizens.py — Blender 4.0.2 Headless Quaternius CC0 Korean 9-Archetype Citizen Pack
with Authentic Quaternius Skeletal `Walk` (16 frames) & `Idle` (4 frames) GPU Bone-Matrix Texture Bake

Directly imports and assembles verified CC0 Quaternius modular character parts from
`public/avatar-assets/parts/` (read-only) and real Quaternius skeletal motion clips from
`public/avatar-assets/anims-m.glb` and `public/avatar-assets/anims-f.glb` (read-only).

Pipeline per archetype:
  1. Preserves real Quaternius bone vertex weights mapped onto 20 canonical locomotion bones (`0..19`),
     collapsing finger bones onto `Wrist.L/R`, toe/pole bones onto `Foot.L/R`, and `Body`/`Root` onto `Hips`.
  2. Evaluates each archetype in exact Quaternius `Idle` frame 0 bind pose (with child/senior proportions),
     attaches Korean urban accessories cleanly to their real parent bone (`Chest`, `Head`, `Wrist.R`, `Hips`),
     normalizes to exact `heightM` grounded at `Z = 0.000 m` facing Blender `-Y` (= Three.js `+Z`),
     and decimates with material-boundary preservation while preserving vertex groups.
  3. Packs each surviving vertex's top-2 bone indices `(b0, b1)` and primary weight `w0` losslessly into
     glTF `TEXCOORD_0` (`u = float(b0 * 256 + b1)`, `v = w0` after Blender's glTF V-flip compensation)
     so `src/glb-lite.js` parses skinning weights with zero loader changes.
  4. Samples 16 seamless looped `Walk` frames (`0..15`) + 4 seamless looped `Idle` frames (`16..19`) = 20 frames
     per archetype from real `anims-m.glb` / `anims-f.glb`, ground-clamping every frame cleanly via foot vertices
     so soles touch `y = 0.000 m` with zero floating or sinking.
  5. Exports all 9 `public/models/citizens/kr-*.glb`, one unified Int16-quantized (`scale = 2048.0`, `<0.5 mm`)
     `public/models/citizens/walk-bones.bin` (`9 × 20 × 20 × 12 × 2 = 86,400 B`), and `manifest.json`.

Usage:
  /usr/bin/blender --background --factory-startup --python scripts/blender/build_korean_citizens.py
  /usr/bin/blender --background --factory-startup --python scripts/blender/build_korean_citizens.py -- --walk-sheet /tmp/seoulworld-audit/wave7-kr-walk/00-walk-cycle-frames.png
"""
import hashlib
import json
import math
import os
import struct
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler, Quaternion

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AVATAR_DIR = os.path.join(ROOT, "public", "avatar-assets")
PARTS_DIR = os.path.join(AVATAR_DIR, "parts")
OUT_DIR = os.path.join(ROOT, "public", "models", "citizens")
os.makedirs(OUT_DIR, exist_ok=True)

# glTF Y-up -> Blender Z-up basis change: glTF (x, y, z) -> Blender (x, -z, y)
C_GLTF_TO_BL = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
C_BL_TO_GLTF = C_GLTF_TO_BL.inverted()

# 20 canonical locomotion bones (indices 0..19)
CANON_BONES = [
    "Hips", "Abdomen", "Torso", "Chest", "Neck", "Head",
    "Shoulder.L", "UpperArm.L", "LowerArm.L", "Wrist.L",
    "Shoulder.R", "UpperArm.R", "LowerArm.R", "Wrist.R",
    "UpperLeg.L", "LowerLeg.L", "Foot.L",
    "UpperLeg.R", "LowerLeg.R", "Foot.R",
]
CANON_IDX = {name: i for i, name in enumerate(CANON_BONES)}

WALK_FRAMES = 16
IDLE_FRAMES = 4
TOTAL_FRAMES = WALK_FRAMES + IDLE_FRAMES  # 20
NUM_BONES = len(CANON_BONES)              # 20
QUANT_SCALE = 2048.0                      # Int16 range +-16.0, precision < 0.5 mm


def map_quaternius_bone(name):
    if name in CANON_IDX:
        return CANON_IDX[name]
    if name in ("Body", "Root"):
        return CANON_IDX["Hips"]
    if name.endswith(".L"):
        if name.startswith(("Index", "Middle", "Ring", "Pinky", "Thumb")):
            return CANON_IDX["Wrist.L"]
        if name == "PT.L":
            return CANON_IDX["Foot.L"]
    if name.endswith(".R"):
        if name.startswith(("Index", "Middle", "Ring", "Pinky", "Thumb")):
            return CANON_IDX["Wrist.R"]
        if name == "PT.R":
            return CANON_IDX["Foot.R"]
    raise ValueError(f"Unexpected Quaternius bone name: {name}")


# ---------------------------------------------------------------------------
# Direct glTF 2.0 Animation Parser & Forward Kinematics Evaluator
# ---------------------------------------------------------------------------
class GltfAnimRig:
    """Exact glTF 2.0 skeleton animation sampler for Quaternius anims-m.glb / anims-f.glb."""

    def __init__(self, filepath):
        self.filepath = filepath
        with open(filepath, "rb") as fp:
            magic, ver, _ = struct.unpack("<III", fp.read(12))
            assert magic == 0x46546C67 and ver == 2, f"Invalid GLB: {filepath}"
            jlen, _ = struct.unpack("<II", fp.read(8))
            self.json = json.loads(fp.read(jlen).decode("utf-8"))
            blen, _ = struct.unpack("<II", fp.read(8))
            self.bin = fp.read(blen)

        self.nodes = self.json["nodes"]
        self.name_to_idx = {n.get("name", f"n{i}"): i for i, n in enumerate(self.nodes)}
        self.parent = {}
        for i, n in enumerate(self.nodes):
            for c in n.get("children", []):
                self.parent[c] = i

        # Topological order (parents before children)
        visited = set()
        self.topo = []

        def dfs(i):
            if i in visited:
                return
            if i in self.parent:
                dfs(self.parent[i])
            visited.add(i)
            self.topo.append(i)

        for i in range(len(self.nodes)):
            dfs(i)

        # Pre-parse Walk & Idle animation channels
        self._acc_cache = {}
        self.anims = {}
        for anim in self.json.get("animations", []):
            name = anim.get("name")
            if name not in ("Walk", "Idle"):
                continue
            ch_list = []
            dur = 0.0
            for ch in anim["channels"]:
                ni = ch["target"]["node"]
                path = ch["target"]["path"]
                smp = anim["samplers"][ch["sampler"]]
                ts = self._read_acc(smp["input"])
                vs = self._read_acc(smp["output"])
                dur = max(dur, ts[-1])
                ch_list.append((ni, path, ts, vs))
            self.anims[name] = (dur, ch_list)

    def _read_acc(self, idx):
        if idx in self._acc_cache:
            return self._acc_cache[idx]
        acc = self.json["accessors"][idx]
        bv = self.json["bufferViews"][acc["bufferView"]]
        stride = bv.get("byteStride", 0)
        off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        comps = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[acc["type"]]
        fmt_ch, bsize = {5126: ("f", 4), 5123: ("H", 2), 5125: ("I", 4), 5121: ("B", 1)}[acc["componentType"]]
        step = stride if stride else comps * bsize
        fmt = "<" + str(comps) + fmt_ch
        out = []
        for i in range(acc["count"]):
            v = struct.unpack_from(fmt, self.bin, off + i * step)
            out.append(v[0] if comps == 1 else v)
        self._acc_cache[idx] = out
        return out

    def sample_local_trs(self, anim_name, u01):
        """Return (loc, rot, scl) arrays for all glTF nodes at normalized phase u01 in [0, 1]."""
        nodes = self.nodes
        loc = [Vector(n.get("translation", (0.0, 0.0, 0.0))) for n in nodes]
        rot = [
            Quaternion((n["rotation"][3], n["rotation"][0], n["rotation"][1], n["rotation"][2]))
            if "rotation" in n else Quaternion((1.0, 0.0, 0.0, 0.0))
            for n in nodes
        ]
        scl = [Vector(n.get("scale", (1.0, 1.0, 1.0))) for n in nodes]

        dur, ch_list = self.anims[anim_name]
        tq = max(0.0, min(dur, u01 * dur))
        for ni, path, ts, vs in ch_list:
            if tq <= ts[0]:
                if path == "rotation":
                    v = vs[0]
                    rot[ni] = Quaternion((v[3], v[0], v[1], v[2])).normalized()
                elif path == "translation":
                    loc[ni] = Vector(vs[0])
                elif path == "scale":
                    scl[ni] = Vector(vs[0])
            elif tq >= ts[-1]:
                if path == "rotation":
                    v = vs[-1]
                    rot[ni] = Quaternion((v[3], v[0], v[1], v[2])).normalized()
                elif path == "translation":
                    loc[ni] = Vector(vs[-1])
                elif path == "scale":
                    scl[ni] = Vector(vs[-1])
            else:
                lo = 0
                hi = len(ts) - 1
                while lo + 1 < hi:
                    mid = (lo + hi) >> 1
                    if ts[mid] <= tq:
                        lo = mid
                    else:
                        hi = mid
                al = (tq - ts[lo]) / max(1e-9, ts[lo + 1] - ts[lo])
                if path == "rotation":
                    v0, v1 = vs[lo], vs[lo + 1]
                    q0 = Quaternion((v0[3], v0[0], v0[1], v0[2]))
                    q1 = Quaternion((v1[3], v1[0], v1[1], v1[2]))
                    if q0.dot(q1) < 0.0:
                        q1 = -q1
                    rot[ni] = q0.slerp(q1, al).normalized()
                elif path == "translation":
                    v0, v1 = vs[lo], vs[lo + 1]
                    loc[ni] = Vector((v0[0] + (v1[0] - v0[0]) * al,
                                      v0[1] + (v1[1] - v0[1]) * al,
                                      v0[2] + (v1[2] - v0[2]) * al))
                elif path == "scale":
                    v0, v1 = vs[lo], vs[lo + 1]
                    scl[ni] = Vector((v0[0] + (v1[0] - v0[0]) * al,
                                      v0[1] + (v1[1] - v0[1]) * al,
                                      v0[2] + (v1[2] - v0[2]) * al))
        return loc, rot, scl

    def eval_world_bl(self, anim_name, u01, pose_cfg, idle_ref_trs=None):
        """Evaluate Blender Z-up bone world matrices for all named nodes with archetype proportions."""
        loc, rot, scl = self.sample_local_trs(anim_name, u01)

        # Optional right-arm swing damping during Walk for cane / heavy briefcase / totes
        arm_damp = pose_cfg.get("right_arm_damp", 0.0)
        if anim_name == "Walk" and arm_damp > 0.0 and idle_ref_trs is not None:
            _, idle_rot, _ = idle_ref_trs
            for bn in ("Shoulder.R", "UpperArm.R", "LowerArm.R", "Wrist.R"):
                ni = self.name_to_idx.get(bn)
                if ni is not None:
                    q_w = rot[ni]
                    q_i = idle_rot[ni]
                    if q_w.dot(q_i) < 0.0:
                        q_i = -q_i
                    rot[ni] = q_w.slerp(q_i, arm_damp).normalized()

        # Subtle natural senior stoop (positive local +X rotates +Y up toward +Z forward)
        stoop_deg = pose_cfg.get("stoop_deg", 0.0)
        if stoop_deg > 0.0:
            for bn, frac in (("Torso", 0.55), ("Chest", 0.45), ("Neck", -0.55), ("Head", -0.25)):
                ni = self.name_to_idx.get(bn)
                if ni is not None:
                    rot[ni] = (rot[ni] @ Euler((math.radians(stoop_deg * frac), 0.0, 0.0), 'XYZ').to_quaternion()).normalized()

        # Child proportions: slightly narrower chest/shoulders & larger head-to-body ratio
        if pose_cfg.get("style") == "child":
            ci = self.name_to_idx.get("Chest")
            if ci is not None:
                scl[ci] = Vector((scl[ci].x * 0.94, scl[ci].y * 0.96, scl[ci].z * 0.96))
        head_scale = pose_cfg.get("head_scale", 1.0)
        if head_scale != 1.0:
            hi = self.name_to_idx.get("Head")
            if hi is not None:
                # Compensate for child Chest scale so final head ratio matches head_scale cleanly
                comp = (1.0 / 0.95) if pose_cfg.get("style") == "child" else 1.0
                hs = head_scale * comp
                scl[hi] = Vector((scl[hi].x * hs, scl[hi].y * hs, scl[hi].z * hs))

        # Forward kinematics in glTF Y-up, then basis-map to Blender Z-up via C_GLTF_TO_BL @ W_gltf
        world_gltf = [None] * len(self.nodes)
        for i in self.topo:
            lm = Matrix.LocRotScale(loc[i], rot[i], scl[i])
            world_gltf[i] = (world_gltf[self.parent[i]] @ lm) if i in self.parent else lm

        return {self.nodes[i].get("name", f"n{i}"): (C_GLTF_TO_BL @ world_gltf[i]) for i in range(len(self.nodes))}


# ---------------------------------------------------------------------------
# Color, Material & Procedural Korean Accessory Geometry Builders
# ---------------------------------------------------------------------------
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


def make_vc_material(name="KoreanCitizenPBR", roughness=0.76, metallic=0.02):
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


def add_bm_mesh(name, bm, hex_col, bone_name=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    mat = make_solid_mat(f"Acc_{name}", hex_col)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if bone_name is not None:
        vg = obj.vertex_groups.new(name=bone_name)
        all_idx = list(range(len(mesh.vertices)))
        if all_idx:
            vg.add(all_idx, 1.0, 'REPLACE')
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
    """Sculpted Korean baseball/outdoor cap sitting cleanly over the head crown -> Head."""
    objs = []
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
    objs.append(add_bm_mesh(f"{prefix}_CapCrown", bm, crown_hex, bone_name="Head", smooth=True))

    brim_pos = (head_pos[0], head_pos[1] - ry * 0.92, head_pos[2] - rz * 0.06)
    bm2 = bm_box(rx * 1.65, ry * 0.85, 0.014, brim_pos, rot_deg=(10, 0, 0), taper_top=0.86)
    objs.append(add_bm_mesh(f"{prefix}_CapBrim", bm2, brim_hex, bone_name="Head", smooth=False))
    return objs


def bm_backpack(chest_pos, w, d, h, main_hex, accent_hex, strap_hex, prefix, safety_strip=False):
    """Korean commuter or yellow elementary school backpack -> Chest."""
    objs = []
    bx, by, bz = chest_pos[0], chest_pos[1] + 0.145 + d * 0.42, chest_pos[2] - 0.13
    objs.append(add_bm_mesh(f"{prefix}_PackBody", bm_box(w, d, h, (bx, by, bz), taper_top=0.88), main_hex, bone_name="Chest", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_PackPocket", bm_box(w * 0.82, d * 0.34, h * 0.42, (bx, by + d * 0.54, bz - h * 0.16), taper_top=0.92), accent_hex, bone_name="Chest", smooth=False))
    if safety_strip:
        objs.append(add_bm_mesh(f"{prefix}_PackReflect", bm_box(w * 0.86, 0.012, h * 0.14, (bx, by + d * 0.72, bz + h * 0.16)), "#f4f7fa", bone_name="Chest", smooth=False))
    for sx in (-w * 0.42, w * 0.42):
        objs.append(add_bm_mesh(f"{prefix}_Strap_{'L' if sx > 0 else 'R'}", bm_box(0.028, 0.17, 0.022, (bx + sx, chest_pos[1] + 0.02, chest_pos[2] + 0.075)), strap_hex, bone_name="Chest", smooth=False))
    return objs


def bm_briefcase(palm_pos, main_hex, trim_hex, prefix):
    """Leather commuter briefcase held in right hand -> Wrist.R."""
    objs = []
    hx, hy, hz = palm_pos[0] - 0.032, palm_pos[1] + 0.01, palm_pos[2] - 0.155
    objs.append(add_bm_mesh(f"{prefix}_CaseBody", bm_box(0.082, 0.35, 0.24, (hx, hy, hz), taper_top=0.95), main_hex, bone_name="Wrist.R", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_CaseHandle", bm_box(0.024, 0.11, 0.055, (hx, hy, hz + 0.145)), trim_hex, bone_name="Wrist.R", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_CaseClasp", bm_box(0.088, 0.04, 0.026, (hx, hy, hz + 0.06)), "#c9a85c", bone_name="Wrist.R", smooth=False))
    return objs


def bm_tote(palm_pos, main_hex, strap_hex, prefix, w=0.10, d=0.28, h=0.27):
    """Structured office tote / eco-bag / market tote held in right hand -> Wrist.R."""
    objs = []
    hx, hy, hz = palm_pos[0] - 0.040, palm_pos[1] + 0.015, palm_pos[2] - h * 0.56
    objs.append(add_bm_mesh(f"{prefix}_ToteBody", bm_box(w, d, h, (hx, hy, hz), taper_top=1.10), main_hex, bone_name="Wrist.R", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_ToteStrap", bm_box(0.022, 0.14, 0.12, (hx, hy, hz + h * 0.56)), strap_hex, bone_name="Wrist.R", smooth=False))
    return objs


def bm_office_tote(palm_pos, main_hex, strap_hex, prefix, w=0.082, d=0.24, h=0.23):
    """Single structured leather office tote tightly grasped in right palm -> Wrist.R (kept un-decimated)."""
    objs = []
    hx, hy, hz = palm_pos[0] - 0.008, palm_pos[1] + 0.014, palm_pos[2] - 0.138
    top_z = hz + h * 0.5
    grip_x = palm_pos[0] - 0.004
    grip_z = palm_pos[2] + 0.036
    post_h = max(0.05, grip_z - top_z + 0.016)
    post_z = top_z + post_h * 0.5 - 0.012
    # Main tapered structured tote body
    objs.append(add_bm_mesh(f"{prefix}_ToteBody", bm_box(w, d, h, (hx, hy, hz), taper_top=1.08), main_hex, bone_name="Wrist.R", smooth=False))
    # Subtle brass/gold clasp on outer face
    objs.append(add_bm_mesh(f"{prefix}_ToteClasp", bm_box(0.010, 0.042, 0.024, (hx - w * 0.52, hy, hz + h * 0.24)), "#c9a85c", bone_name="Wrist.R", smooth=False))
    # Clean U-shaped arched handle: two side posts rising from tote rim + top grip seated directly inside right palm
    for sy in (-0.052, 0.052):
        objs.append(add_bm_mesh(f"{prefix}_TotePost_{'F' if sy < 0 else 'B'}", bm_box(0.020, 0.018, post_h, (grip_x, hy + sy, post_z)), strap_hex, bone_name="Wrist.R", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_ToteGrip", bm_box(0.024, 0.124, 0.020, (grip_x, hy, grip_z)), strap_hex, bone_name="Wrist.R", smooth=False))
    return objs


def bm_cane(palm_pos, wood_hex, tip_hex, prefix):
    """Wooden walking cane from right hand cleanly to floor clearance -> Wrist.R."""
    objs = []
    gx, gy, gz = palm_pos[0] - 0.025, palm_pos[1] - 0.02, palm_pos[2] - 0.005
    # Leave ~3 cm clearance at bottom so gentle walking wrist swing never dips below floor
    bottom_z = 0.028
    shaft_h = max(0.45, gz - bottom_z)
    objs.append(add_bm_mesh(f"{prefix}_CaneShaft", bm_cyl(0.013, 0.015, shaft_h, (gx, gy, bottom_z + shaft_h * 0.5), segs=8), wood_hex, bone_name="Wrist.R", smooth=True))
    objs.append(add_bm_mesh(f"{prefix}_CaneTip", bm_cyl(0.016, 0.015, 0.028, (gx, gy, bottom_z + 0.014), segs=8), tip_hex, bone_name="Wrist.R", smooth=True))
    objs.append(add_bm_mesh(f"{prefix}_CaneGrip", bm_box(0.028, 0.11, 0.026, (gx, gy + 0.025, gz + 0.008)), wood_hex, bone_name="Wrist.R", smooth=True))
    return objs


def bm_pouch(abdomen_pos, main_hex, accent_hex, prefix):
    """Field worker utility hip pouch -> Abdomen."""
    objs = []
    px, py, pz = abdomen_pos[0] - 0.175, abdomen_pos[1] - 0.01, abdomen_pos[2] - 0.04
    objs.append(add_bm_mesh(f"{prefix}_Pouch", bm_box(0.07, 0.13, 0.14, (px, py, pz)), main_hex, bone_name="Abdomen", smooth=False))
    objs.append(add_bm_mesh(f"{prefix}_PouchFlap", bm_box(0.075, 0.135, 0.045, (px, py, pz + 0.045)), accent_hex, bone_name="Abdomen", smooth=False))
    return objs


def bm_senior_perm(head_pos, hair_hex, prefix):
    """Soft salt-and-pepper Korean halmoni curled-perm volume -> Head."""
    objs = []
    hx, hy, hz = head_pos
    puffs = [
        (0.0, 0.025, 0.095, 0.112, 0.118, 0.088),
        (-0.082, 0.015, 0.045, 0.068, 0.085, 0.075),
        (0.082, 0.015, 0.045, 0.068, 0.085, 0.075),
        (0.0, 0.078, 0.032, 0.095, 0.072, 0.076),
    ]
    for idx, (dx, dy, dz, rx, ry, rz) in enumerate(puffs):
        objs.append(add_bm_mesh(f"{prefix}_Perm{idx}", bm_sphere(rx, ry, rz, (hx + dx, hy + dy, hz + dz), segs=9, rings=6), hair_hex, bone_name="Head", smooth=True))
    return objs


def bm_hair_clip(head_pos, clip_hex, prefix):
    hx, hy, hz = head_pos
    return [add_bm_mesh(f"{prefix}_HairClip", bm_box(0.042, 0.024, 0.018, (hx + 0.092, hy - 0.065, hz + 0.075), rot_deg=(0, 12, -25)), clip_hex, bone_name="Head", smooth=False)]


# 9 Korean multi-demographic archetypes (all derived from CC0 Quaternius modular parts + anims-m/f.glb)
ARCHETYPES = [
    {
        "id": "kr-office-m",
        "labelKo": "직장인 (남)",
        "labelEn": "Office Worker (M)",
        "gender": "m",
        "heightM": 1.75,
        "parts": ["m-suit-head.glb", "m-suit-top.glb", "m-suit-legs.glb", "m-suit-feet.glb"],
        "colors": {
            "Skin": "#e5be9e", "Hair": "#1a1718", "Eyebrows": "#1a1718", "Eye": "#161414",
            "Suit": "#232e42", "White": "#edf1f6", "Tie": "#6b2330", "Black": "#1b1a1c",
        },
        "pose": {"style": "adult", "right_arm_damp": 0.30},
        "accessories": ["briefcase"],
        "target_tris": 1260,
    },
    {
        "id": "kr-office-f",
        "labelKo": "직장인 (여)",
        "labelEn": "Office Worker (F)",
        "gender": "f",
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
        "pose": {"style": "adult", "right_arm_damp": 0.25},
        "accessories": ["office_tote"],
        "norm_xy": (-0.0087412000, -0.1465971991),
        "target_tris": 1260,
    },
    {
        "id": "kr-youth-m",
        "labelKo": "청년,대학생 (남)",
        "labelEn": "Youth / Student (M)",
        "gender": "m",
        "heightM": 1.73,
        "parts": ["m-casualhoodie-head.glb", "m-casualhoodie-top.glb", "m-casual2-legs.glb", "m-casualhoodie-feet.glb"],
        "colors": {
            "Skin": "#e6bfa0", "Hair": "#191618", "Eyebrows": "#191618", "Eye": "#151314",
            "Purple": "#4a6382", "LightBlue": "#252b36", "White": "#eff2f5",
        },
        "part_overrides": {
            "m-casualhoodie-feet.glb": {"Purple": "#dfe4ea", "White": "#f3f5f8"},
        },
        "pose": {"style": "adult"},
        "accessories": ["commuter_backpack"],
        "target_tris": 1260,
    },
    {
        "id": "kr-youth-f",
        "labelKo": "청년,대학생 (여)",
        "labelEn": "Youth / Student (F)",
        "gender": "f",
        "heightM": 1.62,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-casual-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#edc9ac", "Hair_Brown": "#1d1718", "Hair_Blond": "#282021", "Brown": "#161314",
            "White": "#e4d9c9", "Orange": "#3b567a", "Grey": "#eef0f3",
        },
        "pose": {"style": "adult", "right_arm_damp": 0.20},
        "accessories": ["eco_bag"],
        "target_tris": 1260,
    },
    {
        "id": "kr-worker",
        "labelKo": "현장,서비스직",
        "labelEn": "Field / Service Worker",
        "gender": "m",
        "heightM": 1.72,
        "parts": ["m-suit-head.glb", "m-worker-top.glb", "m-worker-legs.glb", "m-worker-feet.glb"],
        "colors": {
            "Skin": "#dfb492", "Hair": "#1a1718", "Eyebrows": "#1a1718", "Eye": "#161414",
            "LightBrown": "#2a3e5a", "Worker_Vest": "#e06d1d", "Worker_Yellow": "#d8e63a",
            "Brown": "#2c333e", "Brown2": "#222730", "Grey": "#2c2826", "Black": "#1b1918",
        },
        "pose": {"style": "adult"},
        "accessories": ["worker_cap", "utility_pouch"],
        "target_tris": 1240,
    },
    {
        "id": "kr-child-boy",
        "labelKo": "어린이,초등 (남)",
        "labelEn": "Elementary Boy",
        "gender": "m",
        "heightM": 1.22,
        "parts": ["m-casualhoodie-head.glb", "m-casualhoodie-top.glb", "m-casual2-legs.glb", "m-casualhoodie-feet.glb"],
        "colors": {
            "Skin": "#ecc6a8", "Hair": "#181618", "Eyebrows": "#181618", "Eye": "#151314",
            "Purple": "#2e78c8", "LightBlue": "#2c3a4f", "White": "#f2f4f7",
        },
        "part_overrides": {
            "m-casualhoodie-feet.glb": {"Purple": "#2f6fb8", "White": "#f4f6f9"},
        },
        "pose": {"style": "child", "head_scale": 1.22},
        "accessories": ["kid_cap", "yellow_school_pack"],
        "target_tris": 1260,
    },
    {
        "id": "kr-child-girl",
        "labelKo": "어린이,초등 (여)",
        "labelEn": "Elementary Girl",
        "gender": "f",
        "heightM": 1.18,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-formal-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#eec9ac", "Hair_Brown": "#1a1618", "Hair_Blond": "#231d1f", "Brown": "#151214",
            "White": "#e48996", "LimeGreen": "#2e3d59", "Grey": "#f2f4f7",
        },
        "pose": {"style": "child", "head_scale": 1.22},
        "accessories": ["hair_clip", "girl_school_pack"],
        "target_tris": 1260,
    },
    {
        "id": "kr-senior-m",
        "labelKo": "어르신 (남)",
        "labelEn": "Senior (M)",
        "gender": "m",
        "heightM": 1.64,
        "parts": ["m-suit-head.glb", "m-worker-top.glb", "m-casual2-legs.glb", "m-farmer-feet.glb"],
        "colors": {
            "Skin": "#deb493", "Hair": "#c6cbd3", "Eyebrows": "#9ca2ac", "Eye": "#1a1718",
            "LightBrown": "#e0dbd0", "Worker_Vest": "#54654c", "Worker_Yellow": "#42503b",
            "LightBlue": "#9f917b", "Brown": "#3c342c", "Brown2": "#2a241f",
        },
        "pose": {"style": "senior", "stoop_deg": 6.0, "right_arm_damp": 0.55},
        "accessories": ["senior_cap", "cane"],
        "target_tris": 1250,
    },
    {
        "id": "kr-senior-f",
        "labelKo": "어르신 (여)",
        "labelEn": "Senior (F)",
        "gender": "f",
        "heightM": 1.54,
        "parts": ["f-casual-head.glb", "f-casual-top.glb", "f-suit-legs.glb", "f-casual-feet.glb"],
        "colors": {
            "Skin": "#e2b999", "Hair_Brown": "#bec4ce", "Hair_Blond": "#d5dae2", "Brown": "#1c181a",
            "White": "#965470", "Black": "#343740", "Grey": "#2b2829",
        },
        "pose": {"style": "senior", "stoop_deg": 5.0, "right_arm_damp": 0.25},
        "accessories": ["senior_perm", "market_tote"],
        "target_tris": 1260,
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


def import_and_skin_part_to_bind(part_filename, color_map, bind_world_bl):
    """
    Import one Quaternius part GLB, collapse its 62-bone weights onto the 20 canonical bones,
    deform its vertices cleanly from rest T-pose into `bind_world_bl` (Idle 0.0 with archetype proportions),
    weld seams while preserving canonical vertex groups, and assign solid recolored materials.
    """
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PARTS_DIR, part_filename))
    new_objs = [o for o in bpy.context.scene.objects if o not in before]

    arm = next((o for o in new_objs if o.type == 'ARMATURE'), None)
    meshes = [o for o in new_objs if o.type == 'MESH' and 'Icosphere' not in o.name]
    junk = [o for o in new_objs if o.type == 'MESH' and 'Icosphere' in o.name]
    for j in junk:
        bpy.data.objects.remove(j, do_unlink=True)

    assert arm is not None, f"Missing armature in {part_filename}"
    # Skinning matrices from Quaternius rest T-pose -> archetype Idle 0.0 bind pose (Blender Z-up)
    skin_mats = [bind_world_bl[b] @ arm.data.bones[b].matrix_local.inverted() for b in CANON_BONES]

    baked = []
    for o in meshes:
        me_src = o.data
        me = me_src.copy()
        # Extract & collapse per-vertex weights onto 20 canonical bones BEFORE modifying mesh
        vert_canon_weights = []
        vg_names = [vg.name for vg in o.vertex_groups]
        for v in me_src.vertices:
            bw = {}
            for g in v.groups:
                if g.weight > 1e-5:
                    ci = map_quaternius_bone(vg_names[g.group])
                    bw[ci] = bw.get(ci, 0.0) + g.weight
            if not bw:
                bw = {0: 1.0}
            s = sum(bw.values())
            bw = {k: w / s for k, w in bw.items()}
            vert_canon_weights.append(bw)

        # Deform rest vertices into Idle 0.0 bind pose using exact LBS
        for vi, v in enumerate(me.vertices):
            p_rest = v.co.copy()
            p_bind = Vector((0.0, 0.0, 0.0))
            for ci, w in vert_canon_weights[vi].items():
                p_bind += (skin_mats[ci] @ p_rest) * w
            v.co = p_bind

        # Drop any preexisting color/UV layers from Quaternius
        while len(me.color_attributes) > 0:
            me.color_attributes.remove(me.color_attributes[0])
        while len(me.uv_layers) > 0:
            me.uv_layers.remove(me.uv_layers[0])

        # Replace materials IN-PLACE so every polygon keeps its exact material_index
        for idx, m in enumerate(list(me.materials)):
            raw_name = (m.name.split(".")[0] if m else "Default")
            hex_c = color_map.get(raw_name, "#808080")
            me.materials[idx] = make_solid_mat(f"Col_{part_filename}_{idx}_{raw_name}", hex_c)

        bo = bpy.data.objects.new(f"Skinned_{o.name}", me)
        bpy.context.collection.objects.link(bo)
        bo.vertex_groups.clear()
        for bn in CANON_BONES:
            bo.vertex_groups.new(name=bn)
        # Atomically write ONLY the 20 canonical weights (indices 0..19), then weld seams!
        bm_w = bmesh.new()
        bm_w.from_mesh(me)
        dvert_lay = bm_w.verts.layers.deform.verify()
        bm_w.verts.ensure_lookup_table()
        for vi, v in enumerate(bm_w.verts):
            dv = v[dvert_lay]
            dv.clear()
            for ci, w in vert_canon_weights[vi].items():
                if w > 1e-4:
                    dv[ci] = w
        bmesh.ops.remove_doubles(bm_w, verts=bm_w.verts, dist=0.002)
        bm_w.to_mesh(me)
        bm_w.free()
        clean_mesh_normals(me)
        baked.append(bo)

    for o in new_objs:
        if o not in junk and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)

    return baked


def extract_top2_weights(obj):
    """Return list of (b0, b1, w0) per vertex in obj.data using its canonical vertex groups."""
    vg_to_ci = {}
    for vg in obj.vertex_groups:
        if vg.name in CANON_IDX:
            vg_to_ci[vg.index] = CANON_IDX[vg.name]
    out = []
    for v in obj.data.vertices:
        bw = {}
        for g in v.groups:
            ci = vg_to_ci.get(g.group)
            if ci is not None and g.weight > 1e-5:
                bw[ci] = bw.get(ci, 0.0) + g.weight
        if not bw:
            out.append((0, 0, 1.0))
            continue
        top2 = sorted(bw.items(), key=lambda x: -x[1])[:2]
        if len(top2) == 1:
            out.append((top2[0][0], top2[0][0], 1.0))
        else:
            s = top2[0][1] + top2[1][1]
            w0 = max(0.5, min(1.0, top2[0][1] / s))
            out.append((top2[0][0], top2[1][0], w0))
    return out


def pack_weights_to_uv(me, top2_list):
    """
    Pack (b0, b1, w0) into UVMap so glTF TEXCOORD_0 receives:
      u = float(b0 * 256 + b1)
      v = w0   (written as 1.0 - w0 in Blender UV space because glTF exporter flips V!)
    """
    while len(me.uv_layers) > 0:
        me.uv_layers.remove(me.uv_layers[0])
    uv_layer = me.uv_layers.new(name="UVMap")
    uv_data = uv_layer.data
    loops = me.loops
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = loops[li].vertex_index
            b0, b1, w0 = top2_list[vi]
            uv_data[li].uv = (float(b0 * 256 + b1), 1.0 - w0)


def verify_exported_glb_uv(glb_path):
    """Read back TEXCOORD_0 from exported GLB and assert exact lossless bone/weight packing."""
    with open(glb_path, "rb") as fp:
        magic, ver, _ = struct.unpack("<III", fp.read(12))
        assert magic == 0x46546C67 and ver == 2
        jlen, _ = struct.unpack("<II", fp.read(8))
        j = json.loads(fp.read(jlen).decode("utf-8"))
        blen, _ = struct.unpack("<II", fp.read(8))
        b = fp.read(blen)
    prim = j["meshes"][0]["primitives"][0]
    assert "TEXCOORD_0" in prim["attributes"], f"Missing TEXCOORD_0 in {glb_path}"
    acc = j["accessors"][prim["attributes"]["TEXCOORD_0"]]
    bv = j["bufferViews"][acc["bufferView"]]
    off = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride", 8)
    used_bones = set()
    for i in range(acc["count"]):
        u, v = struct.unpack_from("<ff", b, off + i * stride)
        ui = int(round(u))
        b0, b1 = ui // 256, ui % 256
        assert 0 <= b0 < NUM_BONES and 0 <= b1 < NUM_BONES, f"Invalid bone ({b0},{b1}) in {glb_path}"
        assert 0.49 <= v <= 1.001, f"Invalid w0={v} in {glb_path} (did V-flip break?)"
        used_bones.add(b0)
    assert len(used_bones) >= 14, f"Too few active bones ({len(used_bones)}) in {glb_path}"
    return len(used_bones)


def build_archetype(spec, rig):
    clear_scene()
    aid = spec["id"]
    pose_cfg = spec["pose"]

    # Reference Idle 0.0 local TRS (for arm damping) and world bind pose in Blender Z-up
    idle0_trs = rig.sample_local_trs("Idle", 0.0)
    bind_world_bl = rig.eval_world_bl("Idle", 0.0, pose_cfg, idle_ref_trs=idle0_trs)

    all_objs = []
    for part_file in spec["parts"]:
        cmap = dict(spec["colors"])
        if part_file in spec.get("part_overrides", {}):
            cmap.update(spec["part_overrides"][part_file])
        all_objs.extend(import_and_skin_part_to_bind(part_file, cmap, bind_world_bl))

    # Build Korean accessories directly in Bind Pose space (`bind_world_bl`), assigned to real parent bones
    head_p = bind_world_bl["Head"].translation.copy()
    chest_p = bind_world_bl["Chest"].translation.copy()
    abdomen_p = bind_world_bl["Abdomen"].translation.copy()
    palm_r = bind_world_bl["Middle2.R"].translation.copy()
    # Ground height of feet in bind pose before normalization (for cane sizing)
    bind_zmin = min(v.co.z for o in all_objs for v in o.data.vertices)

    post_decimate_objs = []
    for acc in spec.get("accessories", []):
        if acc == "briefcase":
            all_objs.extend(bm_briefcase(palm_r, "#2a201b", "#181310", aid))
        elif acc == "office_tote":
            post_decimate_objs.extend(bm_office_tote(palm_r, "#5a3c2e", "#3b261c", aid))
        elif acc == "commuter_backpack":
            all_objs.extend(bm_backpack(chest_p, 0.27, 0.125, 0.37, "#242830", "#383f4d", "#1c1f26", aid))
        elif acc == "eco_bag":
            all_objs.extend(bm_tote(palm_r, "#ebe3d2", "#cfc4ae", aid, w=0.088, d=0.26, h=0.29))
        elif acc == "worker_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.158), 0.132, 0.146, 0.100, "#1f3554", "#172942", aid))
        elif acc == "utility_pouch":
            all_objs.extend(bm_pouch(abdomen_p, "#242830", "#d86b1e", aid))
        elif acc == "kid_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.192), 0.156, 0.170, 0.112, "#245ca8", "#f0f3f7", aid))
        elif acc == "yellow_school_pack":
            all_objs.extend(bm_backpack(chest_p, 0.28, 0.140, 0.35, "#f4c422", "#e2ad12", "#2b384c", aid, safety_strip=True))
        elif acc == "hair_clip":
            all_objs.extend(bm_hair_clip((head_p.x, head_p.y, head_p.z + 0.06), "#eb4e5b", aid))
        elif acc == "girl_school_pack":
            all_objs.extend(bm_backpack(chest_p, 0.26, 0.130, 0.33, "#f4c422", "#e67c8e", "#363e52", aid, safety_strip=True))
        elif acc == "senior_cap":
            all_objs.extend(bm_cap((head_p.x, head_p.y + 0.002, head_p.z + 0.158), 0.130, 0.144, 0.098, "#4b5a46", "#394535", aid))
        elif acc == "cane":
            # Pass height relative to bind_zmin so cane bottom lands just above floor
            all_objs.extend(bm_cane(Vector((palm_r.x, palm_r.y, palm_r.z - bind_zmin)), "#593822", "#1e1c1c", aid))
            # Shift newly added cane objects back by +bind_zmin into bind space
            for co in all_objs[-3:]:
                co.data.transform(Matrix.Translation((0.0, 0.0, bind_zmin)))
        elif acc == "senior_perm":
            all_objs.extend(bm_senior_perm((head_p.x, head_p.y, head_p.z + 0.055), "#c5cbd4", aid))
        elif acc == "market_tote":
            all_objs.extend(bm_tote(palm_r, "#6d4862", "#4c3245", aid, w=0.115, d=0.27, h=0.25))

    # Join body objects into ONE single mesh (Blender automatically merges vertex groups by name!)
    bpy.ops.object.select_all(action='DESELECT')
    for o in all_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = all_objs[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = aid
    obj.data.name = aid

    # Strip custom split normals & sharp tags before scaling/decimation
    clean_mesh_normals(obj.data)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    try:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:
        pass
    bpy.ops.object.mode_set(mode='OBJECT')

    # Compute exact single affine normalization transform T_norm in Blender Z-up:
    # centers X/Y, scales uniformly to exact spec["heightM"], grounds z_min = 0.000
    me = obj.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    zmin, zmax = min(zs), max(zs)
    sc = spec["heightM"] / max(0.01, zmax - zmin)
    if "norm_xy" in spec:
        cx, cy = spec["norm_xy"]
    else:
        cx = (min(xs) + max(xs)) * 0.5
        cy = (min(ys) + max(ys)) * 0.5
    T_norm = Matrix.Scale(sc, 4) @ Matrix.Translation((-cx, -cy, -zmin))
    me.transform(T_norm)

    # Reserve exact triangle budget for post-decimate crisp accessories (e.g. office tote + U-handle)
    post_tris = 0
    for po in post_decimate_objs:
        po.data.transform(T_norm)
        po.data.calc_loop_triangles()
        post_tris += len(po.data.loop_triangles)

    # Decimate body with material-boundary preservation (Blender interpolates vertex_groups automatically!)
    me.calc_loop_triangles()
    cur_tris = len(me.loop_triangles)
    target_tris = max(400, spec.get("target_tris", 1260) - post_tris)
    if cur_tris > target_tris:
        dec = obj.modifiers.new("Decimate", 'DECIMATE')
        dec.decimate_type = 'COLLAPSE'
        dec.ratio = max(0.16, min(0.95, target_tris / cur_tris))
        dec.delimit = {'MATERIAL'}
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)

    # Join crisp non-decimated accessories AFTER body decimation
    if post_decimate_objs:
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        for po in post_decimate_objs:
            po.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active

    # Re-ground exact z_min = 0.000 after decimation and fold into T_norm!
    me = obj.data
    zmin_after = min(v.co.z for v in me.vertices)
    if abs(zmin_after) > 1e-6:
        dz_fix = Matrix.Translation((0.0, 0.0, -zmin_after))
        me.transform(dz_fix)
        T_norm = dz_fix @ T_norm
    T_norm_inv = T_norm.inverted()
    clean_mesh_normals(me)

    # Extract final post-decimation top-2 canonical bone weights per vertex
    top2_list = extract_top2_weights(obj)
    pack_weights_to_uv(me, top2_list)

    # Sample 16 Walk frames + 4 Idle frames and compute exact glTF Y-up 3x4 skinning matrices
    foot_bone_ids = {CANON_IDX["Foot.L"], CANON_IDX["Foot.R"], CANON_IDX["LowerLeg.L"], CANON_IDX["LowerLeg.R"]}
    foot_verts = [(v.co.copy(), top2_list[vi]) for vi, v in enumerate(me.vertices) if top2_list[vi][0] in foot_bone_ids]
    if not foot_verts:
        foot_verts = [(v.co.copy(), top2_list[vi]) for vi, v in enumerate(me.vertices)]

    bind_inv = [bind_world_bl[bn].inverted() for bn in CANON_BONES]
    frame_specs = [("Walk", f / float(WALK_FRAMES)) for f in range(WALK_FRAMES)] + \
                  [("Idle", f / float(IDLE_FRAMES)) for f in range(IDLE_FRAMES)]

    arch_bone_mats_gltf = []  # [20 frames][20 bones] -> Matrix(4x4) in glTF Y-up
    for anim_name, u01 in frame_specs:
        pose_world_bl = rig.eval_world_bl(anim_name, u01, pose_cfg, idle_ref_trs=idle0_trs)
        # Unclamped normalized Blender skinning matrices for each of the 20 canonical bones
        mats_bl = [T_norm @ pose_world_bl[bn] @ bind_inv[bi] @ T_norm_inv for bi, bn in enumerate(CANON_BONES)]

        # Ground-clamp frame using foot vertices so the stance sole touches exact Z = 0.000 m!
        min_z = 1e9
        for v_co, (b0, b1, w0) in foot_verts:
            w1 = 1.0 - w0
            p = (mats_bl[b0] @ v_co) * w0 + ((mats_bl[b1] @ v_co) * w1 if w1 > 1e-5 else Vector((0, 0, 0)))
            if p.z < min_z:
                min_z = p.z
        # Keep Idle frame 0 exact identity (min_z is already ~0.000)
        z_clamp = 0.0 if (anim_name == "Idle" and u01 == 0.0) else -min_z
        clamp_mat = Matrix.Translation((0.0, 0.0, z_clamp))

        frame_gltf = []
        for m_bl in mats_bl:
            m_clamped_bl = clamp_mat @ m_bl
            m_gltf = C_BL_TO_GLTF @ m_clamped_bl @ C_GLTF_TO_BL
            frame_gltf.append(m_gltf)
        arch_bone_mats_gltf.append(frame_gltf)

    # Verify zero torn/stretched edges (> 8 cm) across Walk keyframes (catches any weight-group leak!)
    rest_gltf = [C_BL_TO_GLTF @ v.co for v in me.vertices]
    max_stretch = 0.0
    for f_chk in (0, 4, 8, 12):
        fm = arch_bone_mats_gltf[f_chk]
        sk = []
        for vi, p in enumerate(rest_gltf):
            b0, b1, w0 = top2_list[vi]
            w1 = 1.0 - w0
            sk.append((fm[b0] @ p) * w0 + ((fm[b1] @ p) * w1 if w1 > 1e-5 else Vector((0, 0, 0))))
        for e in me.edges:
            a_v, b_v = e.vertices
            dl = (sk[a_v] - sk[b_v]).length - (rest_gltf[a_v] - rest_gltf[b_v]).length
            if dl > max_stretch:
                max_stretch = dl
    assert max_stretch < 0.08, f"{aid} has stretched edge ({max_stretch*100:.1f} cm)!"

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

    # Export single-primitive binary GLB WITH TEXCOORD_0 bone weights!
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
        export_texcoords=True,
        export_attributes=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
    )

    active_bones = verify_exported_glb_uv(out_path)
    me.calc_loop_triangles()
    tris = len(me.loop_triangles)
    fsize = os.path.getsize(out_path)
    with open(out_path, "rb") as fp:
        sha256 = hashlib.sha256(fp.read()).hexdigest()
    zs = [v.co.z for v in me.vertices]
    print(f"[build_korean_citizens] {aid}.glb -> {tris} tris, {fsize} B ({fsize/1024:.2f} KB), bones={active_bones}, Z=[{min(zs):.3f}, {max(zs):.3f}]")
    assert fsize <= 45 * 1024, f"{aid}.glb exceeds 45 KB budget ({fsize} B)"
    assert 1200 <= tris <= 3200, f"{aid}.glb tris out of range ({tris})"

    meta = {
        "id": aid,
        "file": f"models/citizens/{aid}.glb",
        "labelKo": spec["labelKo"],
        "labelEn": spec["labelEn"],
        "heightM": round(max(zs), 2),
        "tris": tris,
        "bytes": fsize,
        "sha256": sha256,
        "quaterniusSourceParts": spec["parts"],
        "quaterniusAnimSource": f"anims-{spec['gender']}.glb",
        "license": "CC0-1.0",
    }
    return meta, arch_bone_mats_gltf


def write_walk_bones_bin(all_arch_mats, out_path):
    """Pack [9 archetypes × 20 frames × 20 bones × 3×4 floats] as Int16 (scale = 2048.0)."""
    assert len(all_arch_mats) == 9
    shorts = []
    max_abs = 0.0
    for a_mats in all_arch_mats:
        assert len(a_mats) == TOTAL_FRAMES
        for f_mats in a_mats:
            assert len(f_mats) == NUM_BONES
            for m in f_mats:
                for r in range(3):
                    for c in range(4):
                        val = m[r][c]
                        max_abs = max(max_abs, abs(val))
                        q = max(-32767, min(32767, int(round(val * QUANT_SCALE))))
                        shorts.append(q)
    raw = struct.pack(f"<{len(shorts)}h", *shorts)
    with open(out_path, "wb") as fp:
        fp.write(raw)
    sha256 = hashlib.sha256(raw).hexdigest()
    print(f"[build_korean_citizens] Wrote {out_path} -> {len(raw)} B ({len(raw)/1024:.2f} KiB), max|M|={max_abs:.3f}, sha256={sha256[:16]}...")
    return len(raw), sha256


def render_walk_cycle_sheet(manifest_items, bones_bin_path, out_png):
    """
    Render a studio 4x4 walk-cycle contact sheet verifying the EXACT exported GLBs + quantized
    `walk-bones.bin` + GPU vertex-shader skinning math across 4 Walk keyframes (0%, 25%, 50%, 75%)
    for kr-office-m, kr-child-boy, kr-senior-m, and kr-youth-f!
    """
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    clear_scene()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 10
    sc.cycles.use_denoising = False
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 1120
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'

    w = bpy.data.worlds.new("WalkSheetWorld")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.16, 0.21, 0.28, 1.0)
        bg.inputs["Strength"].default_value = 0.95

    # Unpack exact quantized Int16 walk-bones.bin -> float32 [9][20][20][3][4]
    with open(bones_bin_path, "rb") as fp:
        raw = fp.read()
    vals = struct.unpack(f"<{len(raw)//2}h", raw)

    def get_bone_mat_gltf(arch_idx, frame_idx, bone_idx):
        base = (((arch_idx * TOTAL_FRAMES + frame_idx) * NUM_BONES + bone_idx) * 12)
        m = Matrix.Identity(4)
        for r in range(3):
            for c in range(4):
                m[r][c] = vals[base + r * 4 + c] / QUANT_SCALE
        return m

    showcase = ["kr-office-m", "kr-child-boy", "kr-senior-m", "kr-youth-f"]
    id_to_idx = {it["id"]: i for i, it in enumerate(manifest_items)}
    frames = [0, 4, 8, 12]  # 0%, 25%, 50%, 75% of Walk cycle
    col_x = [-2.55, -0.85, 0.85, 2.55]
    row_z = [6.30, 4.20, 2.10, 0.0]

    for r_i, aid in enumerate(showcase):
        a_idx = id_to_idx[aid]
        glb_path = os.path.join(ROOT, "public", manifest_items[a_idx]["file"])
        pz = row_z[r_i]
        # Stage backdrop + floor line
        add_bm_mesh(f"Floor_{r_i}", bm_box(7.2, 1.2, 0.04, (0.0, 0.0, pz - 0.02)), "#475569", smooth=False)
        add_bm_mesh(f"Back_{r_i}", bm_box(7.2, 0.02, 1.95, (0.0, 0.52, pz + 0.975)), "#263142", smooth=False)
        add_bm_mesh(f"GroundRule_{r_i}", bm_box(7.1, 0.03, 0.012, (0.0, 0.49, pz + 0.006)), "#38bdf8", smooth=False)
        add_bm_mesh(f"MeterRule_{r_i}", bm_box(7.1, 0.025, 0.010, (0.0, 0.49, pz + 1.0)), "#64748b", smooth=False)

        for c_i, f_idx in enumerate(frames):
            px = col_x[c_i]
            before = set(bpy.context.scene.objects)
            bpy.ops.import_scene.gltf(filepath=glb_path)
            for o in list(bpy.context.scene.objects):
                if o not in before and o.type == 'MESH':
                    me = o.data
                    # Decode exact TEXCOORD_0 from imported GLB UV layer (undoing Blender's V-flip on import)
                    uv_data = me.uv_layers[0].data
                    vert_uv = {}
                    for poly in me.polygons:
                        for li in poly.loop_indices:
                            vi = me.loops[li].vertex_index
                            if vi not in vert_uv:
                                uv = uv_data[li].uv
                                vert_uv[vi] = (uv[0], 1.0 - uv[1])
                    # Apply exact GPU vertex-shader skinning in glTF Y-up, then map back to Blender Z-up
                    b_mats = [get_bone_mat_gltf(a_idx, f_idx, bi) for bi in range(NUM_BONES)]
                    for vi, v in enumerate(me.vertices):
                        u, w0 = vert_uv[vi]
                        ui = int(round(u))
                        b0, b1 = ui // 256, ui % 256
                        w1 = 1.0 - w0
                        p_gltf = C_BL_TO_GLTF @ v.co
                        p_sk = (b_mats[b0] @ p_gltf) * w0 + (b_mats[b1] @ p_gltf) * w1
                        v.co = C_GLTF_TO_BL @ p_sk
                    me.update()
                    # Side-3/4 angle (+62 deg) so knee bend, arm swing, backpack, briefcase & cane are crystal clear
                    o.rotation_mode = 'XYZ'
                    o.location = (px, 0.0, pz)
                    o.rotation_euler = (0.0, 0.0, math.radians(62))

    def add_light(name, ltype, energy, pos, rot_deg, color=(1, 1, 1)):
        ld = bpy.data.lights.new(name, ltype)
        ld.energy = energy
        ld.color = color
        if ltype == 'AREA':
            ld.size = 8.0
        lo = bpy.data.objects.new(name, ld)
        lo.location = pos
        lo.rotation_euler = [math.radians(a) for a in rot_deg]
        bpy.context.collection.objects.link(lo)

    add_light("Key", 'AREA', 1800, (-5.5, -8.5, 9.0), (62, 0, -28), (1.0, 0.97, 0.93))
    add_light("Fill", 'AREA', 950, (6.0, -7.5, 5.0), (72, 0, 34), (0.90, 0.95, 1.0))
    add_light("Rim", 'AREA', 600, (0.0, 6.0, 7.0), (120, 0, 180), (0.95, 0.98, 1.0))

    cam_data = bpy.data.cameras.new("WalkSheetCam")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 9.4
    cam = bpy.data.objects.new("WalkSheetCam", cam_data)
    cam.location = (0.0, -10.0, 4.15)
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam

    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[build_korean_citizens] Rendered 4x4 walk-cycle GPU skinning sheet -> {out_png}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    walk_sheet_path = None
    only_id = None
    for i, a in enumerate(argv):
        if a == "--walk-sheet" and i + 1 < len(argv):
            walk_sheet_path = argv[i + 1]
        elif a == "--only" and i + 1 < len(argv):
            only_id = argv[i + 1]

    rigs = {
        "m": GltfAnimRig(os.path.join(AVATAR_DIR, "anims-m.glb")),
        "f": GltfAnimRig(os.path.join(AVATAR_DIR, "anims-f.glb")),
    }

    mpath = os.path.join(OUT_DIR, "manifest.json")
    bones_path = os.path.join(OUT_DIR, "walk-bones.bin")

    if only_id:
        idx = next((i for i, s in enumerate(ARCHETYPES) if s["id"] == only_id), None)
        assert idx is not None, f"Unknown archetype: {only_id}"
        spec = ARCHETYPES[idx]
        meta, arch_mats = build_archetype(spec, rigs[spec["gender"]])
        # Verify bone matrices match existing walk-bones.bin slice closely (no pivot drift)
        with open(bones_path, "rb") as fp:
            raw = fp.read()
        vals = struct.unpack(f"<{len(raw)//2}h", raw)
        max_lsb_diff = 0
        for fi, f_mats in enumerate(arch_mats):
            for bi, m in enumerate(f_mats):
                base = ((idx * TOTAL_FRAMES + fi) * NUM_BONES + bi) * 12
                for r in range(3):
                    for c in range(4):
                        q = max(-32767, min(32767, int(round(m[r][c] * QUANT_SCALE))))
                        max_lsb_diff = max(max_lsb_diff, abs(q - vals[base + r * 4 + c]))
        print(f"[build_korean_citizens] --only {only_id}: max walk-bones.bin Int16 diff = {max_lsb_diff} LSB ({max_lsb_diff/QUANT_SCALE*1000:.2f} mm)")
        assert max_lsb_diff <= 10, f"walk-bones.bin drift too large ({max_lsb_diff} LSB)!"
        with open(mpath, "r", encoding="utf-8") as fp:
            manifest = json.load(fp)
        manifest["archetypes"][idx] = meta
        with open(mpath, "w", encoding="utf-8") as fp:
            json.dump(manifest, fp, ensure_ascii=False, indent=2)
            fp.write("\n")
        print(f"[build_korean_citizens] Updated ONLY {only_id} in {mpath}")
        return

    items = []
    all_arch_mats = []
    for spec in ARCHETYPES:
        meta, arch_mats = build_archetype(spec, rigs[spec["gender"]])
        items.append(meta)
        all_arch_mats.append(arch_mats)

    bones_bytes, bones_sha = write_walk_bones_bin(all_arch_mats, bones_path)

    manifest = {
        "schemaVersion": "seoulsim.citizens.pack.v2",
        "license": "CC0-1.0",
        "sourceAttribution": "Quaternius Ultimate Modular Characters & Skeletal Animations (CC0-1.0, public/avatar-assets/parts/ & anims-{m,f}.glb) assembled & baked for SeoulSim Korean multi-demographic pedestrians",
        "generator": "scripts/blender/build_korean_citizens.py",
        "boneAnimation": {
            "file": "models/citizens/walk-bones.bin",
            "format": "int16-3x4-rowmajor",
            "quantScale": QUANT_SCALE,
            "archetypes": len(items),
            "framesPerArchetype": TOTAL_FRAMES,
            "walkFrames": WALK_FRAMES,
            "idleFrames": IDLE_FRAMES,
            "bones": NUM_BONES,
            "boneNames": CANON_BONES,
            "texWidth": NUM_BONES * 3,
            "texHeight": len(items) * TOTAL_FRAMES,
            "bytes": bones_bytes,
            "sha256": bones_sha,
        },
        "archetypes": items,
    }
    mpath = os.path.join(OUT_DIR, "manifest.json")
    with open(mpath, "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    print(f"[build_korean_citizens] Wrote {mpath} ({len(items)} archetypes + walk-bones.bin)")

    if walk_sheet_path:
        render_walk_cycle_sheet(items, bones_path, walk_sheet_path)


if __name__ == "__main__":
    main()
