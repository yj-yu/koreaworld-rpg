"""Check and render the exported Tongyeong hall with Blender."""
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[2]
ASSET = "tongyeong-sebyeonggwan"
XS = (-16.8, -13.25, -9.45, -5.65, -1.95, 1.95, 5.65, 9.45, 13.25, 16.8)


def check_columns(tree):
    # Slice above the dais and below the crossbeams, with passages between posts.
    def has_post(x, y):
        return tree.ray_cast(Vector((x - 0.45, y, 3.2)), Vector((1, 0, 0)), 0.9)[0] is not None

    expected = (
        (9.001, XS),
        (5.98, XS[1:-1]),
        (2.04, XS[2:8]),
        (-6.1, XS[1:-1]),
        (-9.001, XS),
    )
    for y, axes in expected:
        for x in XS[1:-1]:
            assert has_post(x, y) == (x in axes), (x, y)
        if abs(y) > 9:
            assert all(has_post(x, y) for x in (XS[0], XS[-1]))
        assert all(not has_post((a+b)/2, y) for a, b in zip(axes, axes[1:]))
    assert all(has_post(x, y) for x in (XS[0], XS[-1])
               for y in (-6.15, -2.9, 2.9, 6.15))
    assert all(not has_post(x, -2.9) for x in XS[1:-1])


def check_silhouette(tree):
    def roof_height(x, y):
        point = tree.ray_cast(Vector((x, y, 16)), Vector((0, 0, -1)), 11)[0]
        assert point is not None, (x, y)
        return point.z

    assert 12.8 < roof_height(0, 0) < 13.5
    assert 13.3 < roof_height(11.9, 0) < 13.71
    for side in (-1, 1):
        eave = roof_height(0, side*11.8)
        assert 6.0 < eave < 6.6
        assert roof_height(19.1, side*11.8) > eave + 0.45
        assert 8.0 < roof_height(side*10, 5.2) < 9.2


def render(view, location, aim, lens):
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=location)
    camera = bpy.context.object
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens
    scene.camera = camera
    scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-revision-{view}.jpg")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(camera, do_unlink=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/models/heroes" / f"{ASSET}.glb"))
    obj, = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    depsgraph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(depsgraph)
    tree = BVHTree.FromPolygons([evaluated.matrix_world @ v.co for v in evaluated.data.vertices],
                               [tuple(p.vertices) for p in evaluated.data.polygons])
    check_columns(tree)
    check_silhouette(tree)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.66, 0.75, 0.87, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.70
    bpy.ops.object.light_add(type="SUN", rotation=(0.45, -0.6, -0.4))
    bpy.context.object.data.energy = 1.4
    scene.render.resolution_x, scene.render.resolution_y = 900, 575
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    render("courtyard", (28, -47, 13.6), (0, 0, 6.0), 37)
    scene.view_settings.exposure = 1.15
    render("rear-interior", (10.6, 7.25, 3.0), (-6, 3.55, 3.2), 25)


if __name__ == "__main__":
    main()
