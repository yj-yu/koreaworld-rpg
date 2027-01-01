# Usage: blender -b --factory-startup -P scripts/blender/convert_polyhaven_ac_unit.py -- <exterior_aircon_unit_1k.gltf> <out.glb> 300 <exterior_aircon_unit_01_diff_1k.jpg>
# Source: https://polyhaven.com/a/exterior_aircon_unit (CC0-1.0), 1k glTF from the public Poly Haven API. Output: public/models/wall-ac-unit-polyhaven.glb
# Poly Haven exterior_aircon_unit (CC0) -> low-poly vertex-colour GLB for the wall-unit instancer.
import bpy, bmesh, sys, mathutils, numpy as np
from mathutils.bvhtree import BVHTree
argv = sys.argv[sys.argv.index('--')+1:]
src, out, target = argv[0], argv[1], int(argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.name != 'exterior_aircon_unit': bpy.data.objects.remove(o)
o = bpy.data.objects['exterior_aircon_unit']
bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = o.data
# drop the alpha-blended wire grille (material 1), the game material has no alpha
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1], context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
# frame: x centred, body bottom (z 0.11) -> 0, wall side (y 0.216) -> just behind 0, front toward -Y (= glTF +Z)
bmesh.ops.translate(bm, verts=bm.verts, vec=(0.493, -0.21, -0.11))
bmesh.ops.triangulate(bm, faces=bm.faces)
bm.to_mesh(me); me.update()
# high-poly copy for colour lookup
img = bpy.data.images.load(argv[3]); W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, img.channels)[:, :, :3] ** 2.2  # sRGB texels -> linear vertex colours
hb = bmesh.new(); hb.from_mesh(me); hb.faces.ensure_lookup_table()
uvl = hb.loops.layers.uv.active
bvh = BVHTree.FromBMesh(hb)
def col_at(p):
    loc, nrm, fi, d = bvh.find_nearest(p)
    f = hb.faces[fi]; a, b, c = [l.vert.co for l in f.loops]
    w = mathutils.geometry.barycentric_transform(loc, a, b, c, mathutils.Vector((1,0,0)), mathutils.Vector((0,1,0)), mathutils.Vector((0,0,1)))
    uv = sum((f.loops[i][uvl].uv * w[i] for i in range(3)), mathutils.Vector((0, 0)))
    x = int((uv.x % 1) * (W - 1)); y = int((uv.y % 1) * (H - 1))
    return px[y, x]
# decimate
m = o.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'COLLAPSE'
m.ratio = target / len(me.polygons); m.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.dissolve_degenerate(threshold=0.0005); bpy.ops.object.mode_set(mode='OBJECT')
me = o.data
# flat per-face colour = mean of texture samples over the face (corners pulled 20% to centre + centre), linear
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
for p in me.polygons:
    cen = p.center; vs = [me.vertices[i].co for i in p.vertices]
    S = [col_at(cen)] + [col_at(cen.lerp(v, 0.8)) for v in vs] + [col_at(cen.lerp(v, 0.4)) for v in vs]
    c = np.minimum(np.mean(S, axis=0) * 1.8, 1.0)  # lift toward the off-white enamel of Korean outdoor units (game Lambert, no IBL)
    # casing recolour: large outer faces that sample near-black (thin shell, nearest hit is the dark inner side) -> off-white enamel
    if (p.area > 0.004 and p.normal.y > -0.5 and c.mean() < 0.15 and p.center.z > -0.02) or (p.normal.x > 0.8 and p.center.x > 0.36) or (p.normal.z > 0.8 and p.center.z > 0.46): c = np.array([0.62, 0.62, 0.57])
    for li in p.loop_indices: ca.data[li].color = (c[0], c[1], c[2], 1)
for p in me.polygons: p.use_smooth = False
me.materials.clear()
mat = bpy.data.materials.new('AssetPBR'); me.materials.append(mat)
o.name = me.name = 'Asset'
print('TRIS', len(me.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=False, export_texcoords=False, export_normals=True,
    export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_yup=True, export_apply=True)
