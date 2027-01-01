"""Yeongdo tower, 2004 structure. Run Blender with -- --review to render the export."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_uljin_jukbyeon_lighthouse import bar, material, profile

ROOT = Path(__file__).resolve().parents[2]
ASSET = "busan-yeongdo-lighthouse"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
WINDOWS = (5.1, 8.9, 12.7, 16.5)


def build():
    white = material("White concrete", (.82, .84, .83), .72)
    steel = material("Pale framing", (.54, .63, .64), .38)
    red = material("Vermilion cap", (.72, .012, .024), .33)
    glass = material("Sea blue glazing", (.047, .158, .208), .22)
    dark = material("Deep window", (.014, .036, .045), .32)
    shaft = profile("Shaft", [(0, 2.5), (21.3, 2.5)], white, 96)
    for face in shaft.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    for z in WINDOWS:
        def disk(radius, depth, distance):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=depth,
                location=(0, -distance, z), rotation=(pi/2, 0, 0))
            return bpy.context.object

        tool = disk(.345, .7, 2.47)
        bpy.context.view_layer.objects.active = shaft
        cut = shaft.modifiers.new("Window reveal", "BOOLEAN")
        cut.operation = "DIFFERENCE"
        cut.object = tool
        bpy.ops.object.modifier_apply(modifier=cut.name)
        bpy.data.objects.remove(tool, do_unlink=True)
        disk(.345, .08, 2.23).data.materials.append(steel)
        disk(.302, .05, 2.27).data.materials.append(dark)

    profile("Flared soffit", [(21.29, 2.5), (21.63, 2.55), (21.91, 2.68),
            (22.12, 2.94), (22.28, 3.4), (22.62, 4.94), (22.7, 5.03),
            (23, 5.03), (23.07, 4.85)], white, 96)

    def framed_band(name, low, high, r0, r1, count, width):
        profile(name, [(low, r0), (high, r1)], glass, count)
        for i in range(count):
            a = (2*i+1)*pi/count

            def corner(r, z):
                radius = r/cos(pi/count)
                return (radius*cos(a), radius*sin(a), z)
            bar(name + " mullion", corner(r0, low), corner(r1, high), width, width, steel)

    framed_band("Lookout", 23.03, 26.02, 4.69, 4.97, 24, .085)
    profile("Roof apron", [(25.99, 5.24), (26.09, 5.37), (26.33, 5.37),
            (26.44, 5.02), (26.72, 3.94), (27.05, 3.66)], white, 96)
    profile("Lantern drum", [(27, 2.32), (27.93, 2.32), (28.04, 2.18)], white, 64)
    for i in range(24):
        a = i*pi/12
        x, y = 3.55*cos(a), 3.55*sin(a)
        bar("Stanchion", (x, y, 27), (x, y, 28.04), .047, .047, steel)
    for z in (27.39, 27.7, 28.02):
        profile("Rail", [(z, 3.52), (z, 3.58), (z+.043, 3.58), (z+.043, 3.52)],
                steel, 72, loop=True)
    framed_band("Lantern", 28, 29.78, 1.96, 1.96, 12, .095)
    for z in (29.18, 29.68):
        profile("Transom", [(z, 1.988), (z+.073, 1.988)], steel, 12)
    dome = profile("Red dome", [(29.74, 2.06), (29.91, 2.06)] +
                   [(29.91+1.99*sin(i*pi/24), 2.02*cos(i*pi/24)) for i in range(1, 12)]
                   + [(31.94, .23), (32.08, .23), (32.12, .33), (32.38, .33),
                      (32.51, .17)], red, 64)
    for face in dome.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    profile("Rod", [(32.49, .036), (35, .021)], steel, 12)
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = shaft
    bpy.ops.object.join()
    shaft.name = "Yeongdo lighthouse"

    # Keep two roughness groups and bake the five finishes into corner colors.
    mesh = shaft.data
    tint = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
    groups = []
    for face in mesh.polygons:
        finish = mesh.materials[face.material_index]
        groups.append(int(finish in (glass, dark, red)))
        for loop in face.loop_indices:
            tint.data[loop].color = finish.diffuse_color
    mesh.materials.clear()
    for name, roughness in (("Paint and trim", .65), ("Glazing and enamel", .26)):
        mat = material(name, (1, 1, 1), roughness)
        nodes = mat.node_tree.nodes
        color = nodes.new("ShaderNodeVertexColor")
        color.layer_name = "Finish"
        mat.node_tree.links.new(color.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
        mesh.materials.append(mat)
    for face, group in zip(mesh.polygons, groups):
        face.material_index = group


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    points = [obj.matrix_world @ v.co for obj in scene.objects if obj.type == "MESH"
              for v in obj.data.vertices]
    for axis, low, high in ((0, -5.37, 5.37), (1, -5.37, 5.37), (2, 0, 35)):
        assert abs(min(p[axis] for p in points)-low) < .001
        assert abs(max(p[axis] for p in points)-high) < .001
    graph = bpy.context.evaluated_depsgraph_get()

    def reach(z, angle=0, offset=0):
        normal = Vector((sin(angle), -cos(angle), 0))
        origin = 7*normal + Vector((offset, 0, z))
        hit, point, *_ = scene.ray_cast(graph, origin, -normal)
        assert hit
        return point.dot(normal)

    for i in range(8):
        for z, r in ((19, 2.5), (22.9, 5.03), (23.2, 4.706), (25.9, 4.959),
                     (26.2, 5.37), (28.6, 1.96), (29.8, 2.06)):
            if z == 28.6 and i % 2:  # Twelve panes, alternate rays would hit a post.
                continue
            assert abs(reach(z, i*pi/4)-r) < .003, (z, i, reach(z, i*pi/4))
    for z in WINDOWS:
        assert abs(reach(z)-2.295) < .001
        for sign in (-1, 1):
            assert abs(reach(z, offset=sign*.32)-2.27) < .001
            assert reach(z, offset=sign*.38) > 2.46
    print("Verified extents, 52 silhouette samples and four recessed windows with surrounds.")

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 780
    scene.render.image_settings.file_format = "JPEG"
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (
        0.46, 0.56, 0.68, 1)
    bpy.ops.object.light_add(type="SUN", location=(-10, -8, 24))
    light = bpy.context.object
    light.data.energy = 2.0
    light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(
        material("Review ground", (0.25, 0.28, 0.27), 0.95))
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    scene.camera = camera
    for label, location, target, scale in (
        ("approach", (7, -65, 24), (0, 0, 17.5), 38),
        ("lookout", (-22, -38, 12), (0, 0, 26.5), 17),
    ):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    if "--review-only" in sys.argv:
        review()
        return
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB",
                              export_yup=True, export_animations=False)
    if "--review" in sys.argv:
        review()


if __name__ == "__main__":
    main()
