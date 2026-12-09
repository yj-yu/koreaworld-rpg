"""
scripts/blender/gen_mountain_deck.py — Blender 4.0.2 Headless Seoul 5 Mountains Timber Viewing Deck & Signpost (R21)

Generates a single-mesh, vertex-colored (COLOR_0), outward-normal, steep-slope-ready GLB asset
(1:1 meters, Three.js Y-up via export_yup=True; Blender (x, y, z) -> Three.js (x, z, -y)):
  - public/models/seoul-mountain-deck.glb (<= 500 tris, <= 40 KiB after `gltfpack -kn -km -ke`)

Features:
  - Korean National Park / Seoul Dulle-gil timber observation deck (5.6m x 3.6m, Z=0 walking top)
  - 8 weathered cedar plank strips with shadow gaps + timber fascia + uphill trail entry apron (+Y -> Three.js -Z)
  - Dark galvanized steel H-beam cantilevered substructure, knee braces & 4 stilts extending to Z=-4.5m
    (zero floating on steep mountain slopes up to ~35 deg)
  - Timber posts, top cedar handrail & twin stainless steel safety cables around panorama edges
    (open 2.6m rear uphill entry)
  - Wooden trailhead signpost (이정표) with pitched cap & 2 pointed directional blades + front scenic plaque
  - 6 warm-amber solar step LED strips (encoded in high-chroma linear gold COLOR_0 for uNight-only emission)

License: ISC (original procedural geometry, zero external textures/assets)

Usage:
  blender --background --python-exit-code 1 --python scripts/blender/gen_mountain_deck.py
  npx gltfpack -i public/models/seoul-mountain-deck.raw.glb -o public/models/seoul-mountain-deck.glb -kn -km -ke
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)

# Material sRGB palette (kept muted/natural so ONLY solar LEDs trigger uNight emissive mask)
CEDAR_PLANKS = (
    (0.55, 0.42, 0.30),
    (0.50, 0.38, 0.27),
    (0.58, 0.45, 0.33),
    (0.47, 0.36, 0.26),
    (0.53, 0.40, 0.29),
)
CEDAR_DARK = (0.37, 0.27, 0.19)
CEDAR_RAIL = (0.46, 0.34, 0.24)
STEEL_DARK = (0.21, 0.23, 0.26)
STEEL_CABLE = (0.64, 0.67, 0.70)
SIGN_POST = (0.34, 0.25, 0.18)
SIGN_CAP = (0.24, 0.24, 0.25)
SIGN_BLADE = (0.23, 0.32, 0.22)     # National park dark olive-green arrow blade
SIGN_PLAQUE = (0.62, 0.59, 0.52)    # Matte warm-stone panoramic map plate
# Signature high-chroma warm amber for solar step LEDs (linear R~1.0, G~0.57, B~0.047)
SOLAR_LED = (1.00, 0.78, 0.24)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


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
            or ("l" in omit and f.normal.x < -0.9)
            or ("r" in omit and f.normal.x > 0.9)
            or ("n" in omit and f.normal.y < -0.9)
            or ("p" in omit and f.normal.y > 0.9)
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


def make_strut(p0, p1, w, h):
    """Rectangular steel brace connecting p0 to p1, open at end caps."""
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_box(w, h, L, mid, rot=q.to_matrix(), omit="tb")


def make_arrow_blade(length, height, thick, direction, pos):
    """Pointed wooden trail signpost arrow blade pointing along +X or -X."""
    bm = bmesh.new()
    s = 1.0 if direction >= 0 else -1.0
    tip_len = 0.16
    body_len = length - tip_len
    hh = height * 0.5
    ht = thick * 0.5
    # 5-vertex arrow profile in XZ plane
    prof = [
        (0.0, -hh),
        (s * body_len, -hh),
        (s * length, 0.0),
        (s * body_len, hh),
        (0.0, hh),
    ]
    front = [bm.verts.new((px, -ht, pz)) for px, pz in prof]
    back = [bm.verts.new((px, ht, pz)) for px, pz in prof]
    if s > 0:
        bm.faces.new(front)
        bm.faces.new(list(reversed(back)))
    else:
        bm.faces.new(list(reversed(front)))
        bm.faces.new(back)
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        if s > 0:
            bm.faces.new((front[i], back[i], back[j], front[j]))
        else:
            bm.faces.new((front[j], back[j], back[i], front[i]))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(pos)), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def build_mountain_deck():
    bm, cmap = bmesh.new(), {}

    # 1) Weathered cedar deck planks (6 broad strips spanning X=-2.80..+2.80, Y=-1.80..+1.80, top Z=0.0)
    n_planks = 6
    pitch = 3.60 / n_planks  # 0.60 m
    plank_w = pitch - 0.036  # 36 mm crisp shadow gap
    for i in range(n_planks):
        cy = -1.80 + pitch * (i + 0.5)
        col = CEDAR_PLANKS[(i * 3 + 1) % len(CEDAR_PLANKS)]
        add_part(bm, cmap, make_box(5.60, plank_w, 0.06, (0.0, cy, -0.03), omit="b"), col)

    # 2) Perimeter timber fascia skirt (wraps underside of deck Z=-0.24..-0.01)
    add_part(bm, cmap, make_box(5.64, 0.08, 0.23, (0.0, -1.78, -0.125), omit="tb"), CEDAR_DARK)
    add_part(bm, cmap, make_box(5.64, 0.08, 0.23, (0.0, 1.78, -0.125), omit="tb"), CEDAR_DARK)
    add_part(bm, cmap, make_box(0.08, 3.52, 0.23, (-2.78, 0.0, -0.125), omit="tb"), CEDAR_DARK)
    add_part(bm, cmap, make_box(0.08, 3.52, 0.23, (2.78, 0.0, -0.125), omit="tb"), CEDAR_DARK)

    # Uphill trail entry apron step (+Y = uphill -> Three.js -Z)
    add_part(bm, cmap, make_box(2.50, 0.55, 0.16, (0.0, 2.06, -0.12),
             rot=Matrix.Rotation(math.radians(-10.0), 3, "X"), omit="b"), CEDAR_PLANKS[2])

    # 3) Dark galvanized steel H-beam cantilevered substructure & -4.5m cliff stilts
    for sx in (-1.85, 1.85):
        add_part(bm, cmap, make_box(0.18, 3.35, 0.24, (sx, -0.05, -0.34), omit="t"), STEEL_DARK)
    for sy in (-1.52, 1.18):
        add_part(bm, cmap, make_box(4.85, 0.16, 0.22, (0.0, sy, -0.35), omit="t"), STEEL_DARK)

    # 4 heavy steel H-beam stilts extending down to Z=-4.50m (zero floating on steep slopes!)
    stilt_top = -0.22
    stilt_bot = -4.50
    stilt_h = stilt_top - stilt_bot
    stilt_mid = (stilt_top + stilt_bot) * 0.5
    for sx in (-1.85, 1.85):
        for sy in (-1.52, 1.18):
            add_part(bm, cmap, make_box(0.22, 0.22, stilt_h, (sx, sy, stilt_mid), omit="tb"), STEEL_DARK)

    # Cantilever diagonal knee braces on downhill cliff side + cross-tie beam
    for sx in (-1.85, 1.85):
        add_part(bm, cmap, make_strut((sx, -1.52, -1.75), (sx, -0.42, -0.36), 0.12, 0.12), STEEL_DARK)
    add_part(bm, cmap, make_box(3.52, 0.14, 0.14, (0.0, -1.52, -1.55), omit="lr"), STEEL_DARK)

    # 4) Timber-and-cable safety railing (Z=0.0..1.08m, open 2.6m uphill entry at +Y)
    posts = [
        # Front panoramic edge (Y=-1.72 -> Three.js +Z downhill)
        (-2.72, -1.72), (-0.92, -1.72), (0.92, -1.72), (2.72, -1.72),
        # Rear corners + rear entry gate posts
        (-2.72, 1.72), (-1.30, 1.72), (1.30, 1.72), (2.72, 1.72),
    ]
    for px, py in posts:
        add_part(bm, cmap, make_box(0.11, 0.11, 1.06, (px, py, 0.53), omit="tb"), CEDAR_DARK)

    # Top cedar leaning handrail (front, left, right, 2 rear wings)
    add_part(bm, cmap, make_box(5.60, 0.14, 0.06, (0.0, -1.72, 1.07), omit="b"), CEDAR_RAIL)
    add_part(bm, cmap, make_box(0.14, 3.58, 0.06, (-2.72, 0.0, 1.07), omit="b"), CEDAR_RAIL)
    add_part(bm, cmap, make_box(0.14, 3.58, 0.06, (2.72, 0.0, 1.07), omit="b"), CEDAR_RAIL)
    add_part(bm, cmap, make_box(1.52, 0.14, 0.06, (-2.01, 1.72, 1.07), omit="b"), CEDAR_RAIL)
    add_part(bm, cmap, make_box(1.52, 0.14, 0.06, (2.01, 1.72, 1.07), omit="b"), CEDAR_RAIL)

    # Twin horizontal tensioned stainless-steel safety cables (Z=0.40m & 0.74m)
    for cz in (0.40, 0.74):
        add_part(bm, cmap, make_box(5.40, 0.028, 0.028, (0.0, -1.72, cz), omit="lr"), STEEL_CABLE)
        add_part(bm, cmap, make_box(0.028, 3.40, 0.028, (-2.72, 0.0, cz), omit="np"), STEEL_CABLE)
        add_part(bm, cmap, make_box(0.028, 3.40, 0.028, (2.72, 0.0, cz), omit="np"), STEEL_CABLE)

    # 5) Slanted panoramic information plaque mounted on front center handrail
    add_part(bm, cmap, make_box(0.96, 0.44, 0.04, (0.0, -1.62, 1.15),
             rot=Matrix.Rotation(math.radians(32.0), 3, "X"), omit="b"), STEEL_DARK)
    add_part(bm, cmap, make_box(0.88, 0.36, 0.015, (0.0, -1.605, 1.168),
             rot=Matrix.Rotation(math.radians(32.0), 3, "X"), omit="b"), SIGN_PLAQUE)

    # 6) Korean National Park wooden trailhead signpost (이정표) at rear-right entry
    sx, sy = 2.08, 1.42
    add_part(bm, cmap, make_box(0.14, 0.14, 2.38, (sx, sy, 1.19), omit="tb"), SIGN_POST)
    add_part(bm, cmap, make_box(0.20, 0.20, 0.07, (sx, sy, 2.415), omit="b"), SIGN_CAP)
    add_part(bm, cmap, make_arrow_blade(0.68, 0.17, 0.036, -1, (sx - 0.05, sy, 2.12)), SIGN_BLADE)
    add_part(bm, cmap, make_arrow_blade(0.62, 0.17, 0.036, 1, (sx + 0.05, sy, 1.84)), SIGN_BLADE)

    # 7) Warm low-glare solar step LED accents (4 slim deck-edge & entry step strips, uNight-only glow)
    led_specs = [
        # 2 front panoramic deck-edge strips (under handrail toe-kick)
        (0.85, 0.06, 0.035, (-1.75, -1.64, 0.018)),
        (0.85, 0.06, 0.035, (1.75, -1.64, 0.018)),
        # 2 entry threshold markers flanking uphill opening
        (0.28, 0.06, 0.04, (-1.12, 1.72, 0.02)),
        (0.28, 0.06, 0.04, (1.12, 1.72, 0.02)),
    ]
    for lx, ly, lz, pos in led_specs:
        add_part(bm, cmap, make_box(lx, ly, lz, pos, omit="b"), SOLAR_LED)

    return bm, cmap


def main():
    clear_scene()
    bm, cmap = build_mountain_deck()
    bmesh.ops.triangulate(bm, faces=bm.faces)
    tri_count = len(bm.faces)

    bm.verts.ensure_lookup_table()
    cols = []
    for v in bm.verts:
        r, g, b = cmap[v]
        cols.append((srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0))

    mesh_data = bpy.data.meshes.new("SeoulMountainDeck")
    bm.to_mesh(mesh_data)
    bm.free()
    mesh_data.update()

    col_attr = mesh_data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for vi, rgba in enumerate(cols):
        col_attr.data[vi].color = rgba
    mesh_data.color_attributes.active_color = col_attr

    mat = bpy.data.materials.new(name="MountainDeckMat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.82
        bsdf.inputs["Metallic"].default_value = 0.12
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    mesh_data.materials.append(mat)

    obj = bpy.data.objects.new("SeoulMountainDeck", mesh_data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    raw_path = os.path.join(OUT_DIR, "seoul-mountain-deck.raw.glb")
    bpy.ops.export_scene.gltf(
        filepath=raw_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_texcoords=False,
        export_materials="EXPORT",
        use_selection=True,
    )
    sz = os.path.getsize(raw_path)
    xs = [v.co.x for v in mesh_data.vertices]
    ys = [v.co.y for v in mesh_data.vertices]
    zs = [v.co.z for v in mesh_data.vertices]
    print(f"[R21] Exported {raw_path}: {tri_count} tris, {sz} bytes")
    print(f"      Blender bounds: X[{min(xs):.2f}..{max(xs):.2f}] Y[{min(ys):.2f}..{max(ys):.2f}] Z[{min(zs):.2f}..{max(zs):.2f}]")
    print(f"      Three.js Y-up:  X[{min(xs):.2f}..{max(xs):.2f}] Y[{min(zs):.2f}..{max(zs):.2f}] Z[{-max(ys):.2f}..{-min(ys):.2f}]")


if __name__ == "__main__":
    main()
