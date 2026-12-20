"""Blender offline example. Uses the same housing and pivot as prop slot 80."""
from pathlib import Path
import math
import sys

import bmesh
import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from gen_illustrative_stream_path_light import add_housing, LENS, GASKET, FASTENER
from gen_seoul_parks_and_entries import clear_scene, make_box, make_cyl

clear_scene()
out = ROOT / 'out/pc/detail/models'
out.mkdir(parents=True, exist_ok=True)
mesh = bpy.data.meshes.new("StreamLight")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
obj["illustrative"] = True
obj["assetId"] = "models/seoul-stream-path-light-illustrative-aperture-hood"
obj["attribution"] = "KO-OP (yj-yu/koreaworld-rpg), CC-BY-SA-4.0"


def material(name, rgb, roughness, metal=0, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes.get("Principled BSDF").inputs
    p["Base Color"].default_value = (*rgb, 1)
    p["Metallic"].default_value = metal
    p["Roughness"].default_value = roughness
    if glow:
        p["Emission Color"].default_value = (*rgb, 1)
        p["Emission Strength"].default_value = glow
    mesh.materials.append(mat)
    return len(mesh.materials)-1


paint = material('Powder coat', (.045, .069, .066), .4, .38)
seal = material('Seal', (.008, .012, .011), .84)
glass = material('Warm diffuser', (1, .61, .24), .26, glow=2)
steel = material('Brushed steel', (.45, .48, .49), .29, .86)
stone = material('Footing', (.19, .18, .16), .93)
brass = material('Anodized trim', (.49, .25, .085), .34, .79)
bm, colors = bmesh.new(), {}
add_housing(bm, colors, chamfer=.005, lens_gasket=True, aperture_hood=True, sloped_crown=True)
for face in bm.faces:
    rgb = colors[face.verts[0]]
    face.material_index = {GASKET: seal, FASTENER: steel}.get(rgb, paint)
    if all(colors[v] == LENS for v in face.verts):
        face.material_index = glass
bm.to_mesh(mesh)
bm.free()


def part(piece, slot, radius):
    bmesh.ops.bevel(piece, geom=list(piece.edges), offset=radius,
                    segments=3, affect="EDGES", clamp_overlap=True)
    for face in piece.faces:
        face.material_index = slot
    piece.from_mesh(mesh)
    piece.to_mesh(mesh)
    piece.free()


part(make_box(.20, .22, .08, (0, 0, -.03)), stone, .005)
part(make_box(.19, .205, .008, (0, 0, .014)), paint, .002)
part(make_box(.145, .155, .016, (0, -.005, .025)), seal, .002)
for x in (-.082, .082):
    for y in (-.09, .09):
        part(make_cyl(.009, .009, .002, 24, (x, y, .019)), steel, .0004)
        part(make_cyl(.006, .006, .006, 6, (x, y, .023)), steel, .0006)

# Down-facing optical flutes and recessed glare shield.
tilt = Matrix.Rotation(math.atan2(.0292, .054), 3, 'X')
for i in range(-7, 8):
    part(make_cyl(.00175, .00175, .057, 12, (i*.0043, .0207, .7568), tilt), glass, .00025)
for z in (.647, .654):
    part(make_box(.122, .003, .0025, (0, -.0805, z)), brass, .00065)
for sign in (-1, 1):
    for i in range(5):
        part(make_box(.003, .083, .004, (sign*.0705, -.005, .72+i*.012)), paint, .001)
mesh.update()
bpy.ops.export_scene.gltf(filepath=str(out / (Path(obj["assetId"]).name + ".glb")), export_format="GLB",
                          export_extras=True, export_animations=False, export_cameras=False,
                          export_copyright=obj["attribution"])
