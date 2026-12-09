"""
scripts/blender/gen_seoul_apt_playground.py — [BLDG-B97] Low-poly Korean apartment-complex playground (Blender 4.x headless)

Generates public/models/apt-playground.glb: one vertex-coloured (COLOR_0) mesh, 1:1 metres, Y-up
(Blender (x, y, z) -> Three.js (x, z, -y)). Target: under 700 tris and about 30 KB.

Reference pad REF_X × REF_Y = 12 × 9 m, long axis = local +X. Rows scale it to the OSM leisure=playground rectangle
within about 0.8–1.3× (scripts/bake-apt-yards.mjs), so the equipment stays near its real size.
Position = OSM (real, ODbL). Contents = typical Korean apartment playground, estimated / procedural, not surveyed:
  - Rubber (urethane) safety mat top at y = +0.05 m on a terrace: concrete retaining-wall skirt down to −1.05 m (rows sit at the highest
    ground under the pad and allow up to 1.0 m range — sloped complexes terrace their playgrounds).
  - Low concrete curb ring, 0.2 m wide, +0.12 m.
  - Combination play tower (−X half): 1.6 m square deck at 1.2 m on four yellow posts, red pyramid roof to 2.9 m,
    blue slide down to the mat towards +Y, short climbing ramp towards −Y.
  - Swing frame (+X half): two A-frame legs, top bar at 2.3 m, two seats on thin hangers.
  - Two spring riders and one bench along the +Y edge.
Run (GPU guard, lead rule):
  /home/snupi/Work/ai-seoul/tools/gpu-run.sh blender --background --python scripts/blender/gen_seoul_apt_playground.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)

REF_X, REF_Y = 12.0, 9.0
TOP, SKIRT = 0.05, -1.05
CURB_W, CURB_H = 0.2, 0.12
MAT = (0.42, 0.60, 0.40)
MAT_SIDE = (0.62, 0.61, 0.58)
CURB = (0.66, 0.66, 0.63)
YEL = (0.95, 0.76, 0.18)
RED = (0.84, 0.24, 0.20)
BLUE = (0.22, 0.48, 0.82)
ORANGE = (0.93, 0.47, 0.17)
STEEL = (0.55, 0.57, 0.60)
WOOD = (0.62, 0.43, 0.26)
SEAT = (0.15, 0.15, 0.16)


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


bpy.ops.wm.read_factory_settings(use_empty=True)
bm = bmesh.new()
cmap = {}


def poly(pts, rgb):
    vs = [bm.verts.new(p) for p in pts]
    for v in vs:
        cmap[v] = rgb
    f = bm.faces.new(vs)
    f.normal_update()
    return f


def box(x0, y0, z0, x1, y1, z1, rgb, top_rgb=None, bottom=False):
    """Axis-aligned box with outward faces (bottom omitted unless asked)."""
    t = top_rgb or rgb
    poly(((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), t)
    poly(((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)), rgb)
    poly(((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)), rgb)
    poly(((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)), rgb)
    poly(((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)), rgb)
    if bottom:
        poly(((x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)), rgb)


def post(x, y, z0, z1, r, rgb):
    box(x - r, y - r, z0, x + r, y + r, z1, rgb)


def slab(p0, p1, w, t, rgb):
    """Sloped plank from p0 to p1 (x, y, z centres of the top surface), width w along the perpendicular in XY, thickness t (all faces)."""
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    a = [(p0[0] + nx, p0[1] + ny, p0[2]), (p1[0] + nx, p1[1] + ny, p1[2]), (p1[0] - nx, p1[1] - ny, p1[2]), (p0[0] - nx, p0[1] - ny, p0[2])]
    b = [(x, y, z - t) for x, y, z in a]
    poly((a[3], a[2], a[1], a[0]), rgb)
    poly((b[0], b[1], b[2], b[3]), rgb)
    for i in range(4):
        j = (i + 1) % 4
        poly((a[i], a[j], b[j], b[i]), rgb)


hx, hy = REF_X / 2, REF_Y / 2
# mat with skirt, curb ring
box(-hx + CURB_W, -hy + CURB_W, SKIRT, hx - CURB_W, hy - CURB_W, TOP, MAT_SIDE, MAT)
box(-hx, -hy, SKIRT, hx, -hy + CURB_W, TOP + CURB_H, CURB)
box(-hx, hy - CURB_W, SKIRT, hx, hy, TOP + CURB_H, CURB)
box(-hx, -hy + CURB_W, SKIRT, -hx + CURB_W, hy - CURB_W, TOP + CURB_H, CURB)
box(hx - CURB_W, -hy + CURB_W, SKIRT, hx, hy - CURB_W, TOP + CURB_H, CURB)

# play tower centred at (tx, ty)
tx, ty, d, deck = -2.8, -0.6, 0.8, 1.2
for sx in (-1, 1):
    for sy in (-1, 1):
        post(tx + sx * d, ty + sy * d, TOP, 2.45, 0.06, YEL)
box(tx - d, ty - d, deck - 0.08, tx + d, ty + d, deck, WOOD)
# rails on −X and +X sides
for sx in (-1, 1):
    box(tx + sx * d - 0.03, ty - d, deck + 0.55, tx + sx * d + 0.03, ty + d, deck + 0.62, YEL)
# pyramid roof
r0, rz0, rz1 = d + 0.15, 2.45, 2.95
c = [(tx - r0, ty - r0, rz0), (tx + r0, ty - r0, rz0), (tx + r0, ty + r0, rz0), (tx - r0, ty + r0, rz0)]
apex = (tx, ty, rz1)
for i in range(4):
    poly((c[i], c[(i + 1) % 4], apex), RED)
poly((c[3], c[2], c[1], c[0]), RED)
# slide towards +Y, with side rails
s0, s1 = (tx, ty + d, deck), (tx, ty + d + 2.4, TOP + 0.3)
slab(s0, s1, 0.55, 0.05, BLUE)
for o in (-0.3, 0.3):
    slab((s0[0] + o, s0[1], s0[2] + 0.15), (s1[0] + o, s1[1], s1[2] + 0.15), 0.05, 0.15, BLUE)
# climbing ramp towards −Y
slab((tx, ty - d, deck), (tx, ty - d - 1.8, TOP + 0.05), 0.7, 0.06, ORANGE)

# swing frame along X at sy0
sx0, sx1, sy0, top = 0.9, 4.6, -0.8, 2.3
for x in (sx0, sx1):
    for o in (-0.6, 0.6):
        slab((x, sy0 + o, TOP), (x, sy0, top), 0.08, 0.08, ORANGE)
box(sx0, sy0 - 0.05, top - 0.05, sx1, sy0 + 0.05, top + 0.05, STEEL)
for x in (sx0 + 1.0, sx1 - 1.0):
    for o in (-0.22, 0.22):
        box(x + o - 0.015, sy0 - 0.015, 0.5, x + o + 0.015, sy0 + 0.015, top - 0.05, STEEL)
    box(x - 0.25, sy0 - 0.12, 0.45, x + 0.25, sy0 + 0.12, 0.5, SEAT, bottom=True)

# spring riders and bench near +Y edge
for x, rgb in ((1.6, YEL), (3.4, RED)):
    post(x, 2.6, TOP, 0.4, 0.04, STEEL)
    box(x - 0.35, 2.6 - 0.14, 0.4, x + 0.35, 2.6 + 0.14, 0.7, rgb, bottom=True)
box(-1.0, hy - 0.75, 0.40, 1.0, hy - 0.35, 0.46, WOOD)
for x in (-0.85, 0.85):
    box(x - 0.05, hy - 0.7, TOP, x + 0.05, hy - 0.4, 0.40, STEEL)

for f in bm.faces:
    f.normal_update()

mesh = bpy.data.meshes.new("apt-playground")
bm.verts.ensure_lookup_table()
cols = [cmap.get(v, MAT) for v in bm.verts]
bm.to_mesh(mesh)
bm.free()
ca = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
for i, (r, g, b) in enumerate(cols):
    ca.data[i].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)
mat = bpy.data.materials.new("AptPlayground")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Roughness"].default_value = 0.85
vc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
vc.layer_name = "Color"
mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
mesh.materials.append(mat)
obj = bpy.data.objects.new("apt-playground", mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
out = os.path.join(OUT_DIR, "apt-playground.glb")
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_normals=True, export_texcoords=False, export_attributes=True, export_materials='EXPORT',
                          export_lights=False, export_cameras=False, export_animations=False)
tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
print(f"[gen_seoul_apt_playground] apt-playground.glb -> {tris} tris, {os.path.getsize(out) / 1024:.1f} KB")
