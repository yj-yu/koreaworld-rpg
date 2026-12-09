"""
scripts/blender/gen_seoul_school_yard.py — [BLDG-B86] Low-poly Korean school sports-yard plate (Blender 4.x headless)

Generates public/models/school-yard.glb: one vertex-coloured (COLOR_0) mesh, 1:1 metres, Y-up
(Blender (x, y, z) -> Three.js (x, z, -y)). Target: under 400 tris and 10–16 KB.

Reference size REF_X × REF_Y = 84 × 48 m, the median plate in the B85 data: 2(L + 3) × 2(|g| + 3).
Long axis = local +X, matching the playground row axis t. At runtime the plate is scaled to each row:
  sx = 2(L + 3)/84, sz = 2(|g| + 3)/48, sy = 1 (scaling is relative, so lines stay within about ±40 % of their reference width).
Contents (gpu-a school1 findings, estimated / procedural, not surveyed):
  - Masato dirt top (light sand) at y = +0.06 m above origin, so the plate covers the terrain cover-4 blotch slightly above it.
  - 0.6 m skirt down to −0.6 m, so terrain dips under the plate edge don't show a gap.
  - Low concrete curb ring around the edge: 0.3 m wide, +0.15 m.
  - White lines, 0.2 m wide (thicker than real 5 cm lines, for legibility at distance), 5 mm above the dirt (flat quads, top faces only): a two-line athletics track
    (straights + semicircles, inset 1.6 m and 4.2 m), a centre line across the inner field, and a centre circle r 6 m.
Run (GPU guard, lead rule):
  /home/snupi/Work/ai-seoul/tools/gpu-run.sh blender --background --python scripts/blender/gen_seoul_school_yard.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)

REF_X, REF_Y = 84.0, 48.0
TOP, SKIRT = 0.06, -0.6
LINE_W, LINE_Z = 0.2, TOP + 0.005
CURB_W, CURB_H = 0.3, 0.15
DIRT = (0.74, 0.62, 0.46)
LINE = (0.96, 0.96, 0.93)
CURB = (0.63, 0.63, 0.61)
SKIRT_C = (0.55, 0.47, 0.36)


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


bpy.ops.wm.read_factory_settings(use_empty=True)
bm = bmesh.new()
cmap = {}


def quad(a, b, c, d, rgb):
    vs = [bm.verts.new(p) for p in (a, b, c, d)]
    for v in vs:
        cmap[v] = rgb
    f = bm.faces.new(vs)
    f.normal_update()
    return f


def box(x0, y0, z0, x1, y1, z1, rgb, top_rgb=None, no_bottom=True):
    """Axis-aligned box with outward faces (bottom omitted)."""
    t = top_rgb or rgb
    quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), t)  # top (+z)
    quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), rgb)  # −y
    quad((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), rgb)  # +y
    quad((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), rgb)  # −x
    quad((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), rgb)  # +x
    if not no_bottom:
        quad((x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0), rgb)


hx, hy = REF_X / 2, REF_Y / 2
# dirt plate with skirt (sides in darker sand)
box(-hx + CURB_W, -hy + CURB_W, SKIRT, hx - CURB_W, hy - CURB_W, TOP, SKIRT_C, DIRT)
# curb ring: 4 boxes (long sides full length, short sides between them)
box(-hx, -hy, SKIRT, hx, -hy + CURB_W, TOP + CURB_H, CURB)
box(-hx, hy - CURB_W, SKIRT, hx, hy, TOP + CURB_H, CURB)
box(-hx, -hy + CURB_W, SKIRT, -hx + CURB_W, hy - CURB_W, TOP + CURB_H, CURB)
box(hx - CURB_W, -hy + CURB_W, SKIRT, hx, hy - CURB_W, TOP + CURB_H, CURB)


def strip(pts, closed=False):
    """Flat line ribbon of width LINE_W along the polyline pts (x, y) at LINE_Z; joints share mitred vertices (fewer vertices)."""
    n = len(pts)
    L, R = [], []
    for i in range(n):
        px, py = pts[i]
        a = pts[i - 1] if (closed or i > 0) else None
        b = pts[(i + 1) % n] if (closed or i < n - 1) else None
        ds = []
        for (ax, ay), (bx, by) in ((a, pts[i]), (pts[i], b)) if a and b else (((a, pts[i]),) if a else ((pts[i], b),)):
            d = math.hypot(bx - ax, by - ay)
            ds.append(((bx - ax) / d, (by - ay) / d))
        tx, ty = sum(d[0] for d in ds), sum(d[1] for d in ds)
        tl = math.hypot(tx, ty)
        tx, ty = tx / tl, ty / tl
        nx, ny = -ty, tx
        m = LINE_W / 2 / max(0.5, abs(nx * -ds[0][1] + ny * ds[0][0]))
        for lst, sg in ((L, -1), (R, 1)):
            v = bm.verts.new((px + sg * nx * m, py + sg * ny * m, LINE_Z))
            cmap[v] = LINE
            lst.append(v)
    for i in range(n if closed else n - 1):
        k = (i + 1) % n
        f = bm.faces.new((L[i], L[k], R[k], R[i]))
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()


def stadium(inset, seg=14):
    """Track line: two straights + two semicircles inside the plate, inset from the edge."""
    r = hy - inset
    cx = hx - inset - r
    pts = []
    for i in range(seg + 1):
        a = -math.pi / 2 + math.pi * i / seg
        pts.append((cx + r * math.cos(a), r * math.sin(a)))
    for i in range(seg + 1):
        a = math.pi / 2 + math.pi * i / seg
        pts.append((-cx + r * math.cos(a), r * math.sin(a)))
    return pts


strip(stadium(1.6), closed=True)
strip(stadium(4.2), closed=True)
inner = hy - 4.2
strip([(0.0, -inner), (0.0, inner)])
strip([(6.0 * math.cos(2 * math.pi * i / 20), 6.0 * math.sin(2 * math.pi * i / 20)) for i in range(20)], closed=True)

for f in bm.faces:
    f.normal_update()

mesh = bpy.data.meshes.new("school-yard")
bm.verts.ensure_lookup_table()
cols = [cmap.get(v, DIRT) for v in bm.verts]
bm.to_mesh(mesh)
bm.free()
ca = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
for i, (r, g, b) in enumerate(cols):
    ca.data[i].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)
mat = bpy.data.materials.new("SchoolYard")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Roughness"].default_value = 0.95
vc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
vc.layer_name = "Color"
mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
mesh.materials.append(mat)
obj = bpy.data.objects.new("school-yard", mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
out = os.path.join(OUT_DIR, "school-yard.glb")
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_normals=True, export_texcoords=False, export_attributes=True, export_materials='EXPORT',
                          export_lights=False, export_cameras=False, export_animations=False)
tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
print(f"[gen_seoul_school_yard] school-yard.glb -> {tris} tris, {os.path.getsize(out) / 1024:.1f} KB")
