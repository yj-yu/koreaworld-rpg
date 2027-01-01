"""Suksusa Temple Site, Yeongju. Run in Blender with -- --review for GLB checks."""
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, noise

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_goryeong_jisanri_flagpole_supports import solid, subtract

ROOT = Path(__file__).resolve().parents[2]
ASSET = "yeongju-suksusa-flagpole-supports"
OUTPUT = ROOT / "public/models/heroes" / f"{ASSET}.glb"
HEIGHT = 3.65
LOW, HIGH = HEIGHT - 2.34, HEIGHT - 1.17


def section(side, z, width, depth, relief, recess=0):
    # Narrow faces have a framed field split by a ridge. The broad outer
    # face has just one rib, interrupted by the recessed middle panel.
    inner = .295 + .015 * z / HEIGHT
    outer = inner + width - recess
    mid = inner + width / 2
    half = depth / 2
    rim = min(.07, width * .19)
    cut = .015 * relief
    front = [(inner, -half + .012), (inner + .012, -half),
             (inner + rim, -half), (inner + rim + .009, -half + cut),
             (mid - min(.029, width * .1), -half + cut), (mid, -half),
             (mid + min(.029, width * .1), -half + cut), (outer + recess - rim - .009, -half + cut),
             (outer + recess - rim, -half), (outer - .012, -half),
             (outer, -half + .012)]
    rib = .016 * relief if not recess else 0
    outline = front + [(outer, -.035), (outer + rib, 0), (outer, .035)]
    outline += [(x, -y) for x, y in reversed(front)]
    return [(side * x, y, z) for x, y in outline]


def pillar(side):
    rings = []
    for z in (0, .12, .28, .40, .45, .47, .49, .8, LOW-.012, LOW, 1.7,
              2.1, HIGH, HIGH+.012, 2.85, 3.28, 3.39, 3.42, 3.435):
        foot = max(0, 1 - z/.49)
        taper = max(0, (z-.49)/3.16)
        detail = min(1, max(0, (z-.45)/.04), max(0, (3.435-z)/.045))
        ring = section(side, z, .36 + .067*foot - .037*taper,
                       .53 + .083*foot - .043*taper, detail,
                       .024 if LOW <= z <= HIGH else 0)
        rings.append(ring)
    for z, width, depth in ((3.49,.312,.48), (3.55,.281,.474), (3.60,.224,.465),
                            (3.635,.143,.454), (HEIGHT,.081,.43)):
        rings.append(section(side, z, width, depth, 0))
    stone = solid("Granite upright", rings)
    # The overhead survey view shows a lip on only one of the two mortises.
    x0, x1 = (.255, .435) if side < 0 else (.341, .445)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(side*(x0+x1)/2, 0, 3.615))
    tool = bpy.context.object
    tool.dimensions = (x1-x0, .112, .31)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    subtract(stone, tool)
    return stone


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    pair = [pillar(side) for side in (-1, 1)]
    for obj in pair:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = pair[0]
    bpy.ops.object.join()
    mesh = pair[0].data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=2, use_grid_fill=True)
    bm.normal_update()
    for v in bm.verts:
        p = v.co.copy()
        # The rough foot transitions to dressed stone above the soil line.
        amp = .011 * max(0, 1-p.z/.5) + .0015
        v.co += v.normal * amp * noise.noise(p*14)
        v.co.z = p.z
    bm.normal_update()
    for face in bm.faces:
        face.smooth = True
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(3.14) < .48
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    colors = mesh.color_attributes.new(name="Granite", type="BYTE_COLOR", domain="POINT")
    mesh.color_attributes.active_color = colors
    for vertex, color in zip(mesh.vertices, colors.data):
        p = vertex.co
        t = .32 + .11*noise.fractal(p*7, 1, 2, 3) + .045*noise.noise(p*43)
        damp = max(0, 1-p.z/.55)
        color.color = (t*(1.03-.32*damp), t*(1-.21*damp), t*(.92-.35*damp), 1)
    mat = bpy.data.materials.new("Weathered granite")
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .94
    tint = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    tint.layer_name = colors.name
    mat.node_tree.links.new(tint.outputs["Color"], shader.inputs["Base Color"])
    mesh.materials.append(mat)
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT), export_format="GLB",
                              export_yup=True, export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    mesh, = [obj.data for obj in scene.objects if obj.type == "MESH"]
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-6)
    assert all(edge.is_manifold for edge in bm.edges)
    assert all(face.calc_area() > 1e-10 for face in bm.faces)
    bm.free()

    def ray(origin, direction):
        hit, point, *_ = scene.ray_cast(graph, Vector(origin), Vector(direction))
        assert hit, origin
        return point

    for side in (-1, 1):
        def outside(z, y=.1):
            return side * ray((side, y, z), (-side, 0, 0)).x

        def down(x, y):
            return ray((side*x, y, 4), (0, 0, -1)).z

        for z, gap in ((.5,.594), (3.36,.618)):
            assert abs(side * ray((0, 0, z), (side, 0, 0)).x - gap/2) < .003
        assert abs(down(.35, .14) - HEIGHT) < .001
        assert down(.59, .14) < 3.56
        assert abs(down(.39, 0) - 3.46) < .002
        assert (down(.324, 0) < 3.48) == (side < 0)
        assert abs(ray((side*.48, 0, -1), (0, 0, 1)).z) < .001
        for edge, sign in ((LOW,-1), (HIGH,1)):
            assert .020 < outside(edge+.03*sign) - outside(edge-.03*sign) < .028
            assert outside(edge+.03*sign, 0) - outside(edge+.03*sign) > .012
        for face in (-1, 1):
            def depth(x):
                return face * ray((side*x, face, .6), (0, -face, 0)).y
            assert depth(.478) - depth(.41) > .010
            assert depth(.35) - depth(.41) > .010
    print("Passed footing, gap, crowns, sockets, outer panels, ribs and face borders.")
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Daylight")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.52, .58, .67, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(.85, .42, .12))
    bpy.context.object.data.energy = 2.3
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.resolution_x, scene.render.resolution_y = 720, 800
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    for label, eye, target, lens in (
        ("approach", (-1.9, -7.3, 1.58), (0, 0, 1.82), 63),
        ("outer-face", (6.7, -3.2, 1.85), (0, 0, 1.82), 62),
        ("sockets", (0, -1.25, 5.65), (0, 0, 3.52), 50),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv:
        review()
