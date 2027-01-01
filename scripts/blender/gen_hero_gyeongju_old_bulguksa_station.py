"""Build the former Bulguksa station house in meters. Use --verify for rays, --review for views."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ASSET = "gyeongju-old-bulguksa-station"
GLB = ROOT / "public/models/heroes" / f"{ASSET}.glb"
AUDIT = ROOT / "audit/regional-landmarks"

# Local -Y faces the forecourt in Blender, becoming +Z on export.
# Exterior component sizes are visual estimates tied to the OSM envelope.
HALF_LENGTH = 12.7
HALF_DEPTH = 6.55
HALF_RIDGE = 5.0
EAVE = 4.12
RIDGE = 6.12

COLORS = {
    "tiles": (.080, .078, .073),
    "mortar": (.38, .37, .33),
    "siding": (.55, .52, .44),
    "timber": (.24, .21, .17),
    "rafter_ends": (.71, .67, .57),
    "joinery": (.34, .20, .084),
    "glazing": (.045, .071, .073),
    "transom": (.104, .154, .165),
    "reveal": (.072, .054, .041),
    "closure": (.25, .27, .27),
}


# Bake the full palette into one opaque draw. A slight darkening beneath
# the eaves retains the recesses at ground level with shadows disabled.
VERTICES, FACES, SHADES = [], [], []


def mesh(name, vertices, faces, material):
    base = len(VERTICES)
    VERTICES.extend(vertices)
    FACES.extend(tuple(base + i for i in f) for f in faces)
    for x, y, z in vertices:
        shade = 1
        if material in ("siding", "timber", "joinery", "mortar") and z < EAVE:
            shade -= .36 * max(0, min(1, (z-2.9)/.95))
            shade -= .20 * max(0, min(1, (.55-z)/.6))
        if name == "roof soffit":
            shade *= .46
        SHADES.append(tuple(shade*c for c in COLORS[material]) + (1,))


def export():
    data = bpy.data.meshes.new(ASSET)
    data.from_pydata(VERTICES, [], FACES)
    data.update()
    assert not data.validate()
    obj = bpy.data.objects.new(ASSET, data)
    bpy.context.collection.objects.link(obj)
    layer = data.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="POINT")
    for point, rgba in zip(layer.data, SHADES, strict=True):
        point.color = rgba
    material = bpy.data.materials.new("Station surfaces")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .88
    node = material.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = layer.name
    material.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    data.materials.append(material)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", export_yup=True)


def box(name, center, size, material):
    x, y, z = center
    a, b, c = (value / 2 for value in size)
    vertices = [(x + i*a, y + j*b, z + k*c)
                for k in (-1, 1) for i, j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    faces = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return mesh(name, vertices, faces, material)


def tube(name, start, end, radius, end_radius, material, sides=12, end_grain=False):
    start, end = Vector(start), Vector(end)
    axis = (end - start).normalized()
    u = axis.cross(Vector((1, 0, 0))) if abs(axis.x) < .9 else axis.cross(Vector((0, 1, 0)))
    u.normalize()
    v = axis.cross(u)
    vertices = [
        center + r * (math.cos(i * math.tau / sides) * u + math.sin(i * math.tau / sides) * v)
        for center, r in ((start, radius), (end, end_radius)) for i in range(sides)
    ]
    # The wall hides the inboard ends. A single painted disk caps the
    # exposed end instead of two intersecting closed cylinders per rafter.
    if end_grain:
        mesh("rafter disk", vertices[sides:], [tuple(range(sides))], "rafter_ends")
        faces = []
    else:
        faces = [tuple(reversed(range(sides))), tuple(range(sides, 2*sides))]
    faces.extend((i, (i+1)%sides, (i+1)%sides+sides, i+sides) for i in range(sides))
    return mesh(name, vertices, faces, material)


def roof_surface(name, eave_start, eave_end, ridge_start, ridge_end, z_low, z_high, channels):
    """Loft a concave tile slope with repeated raised rolls from its eave to its ridge."""
    vertices = []
    rows = 4 if channels else 1
    steps = max(1, channels * 2)
    for row in range(rows + 1):
        t = row / rows
        slope = .36*t + .64*t*t
        for col in range(steps + 1):
            s = col / steps
            eave = Vector(eave_start).lerp(Vector(eave_end), s)
            ridge = Vector(ridge_start).lerp(Vector(ridge_end), s)
            point = eave.lerp(ridge, t)
            roll = .044 * (1 - math.cos(math.tau * channels * s)) * min(1, 4*(1-t))
            corner = .16 * (abs(2*s-1)**6) * (1-t)**2 if name.startswith("main") else 0
            vertices.append((point.x, point.y, z_low + (z_high-z_low)*slope + roll + corner))
    width = steps + 1
    faces = [(i, i+1, i+width+1, i+width)
             for row in range(rows) for i in range(row*width, row*width + steps)]
    a, b, c = (Vector(vertices[i]) for i in faces[0][:3])
    # Return the exposed tile noses down into the soffit.
    edge = len(vertices)
    vertices.extend((x, y, z-.085) for x, y, z in vertices[:width])
    faces.extend((i, edge+i, edge+i+1, i+1) for i in range(steps))
    if (b-a).cross(c-a).z < 0:
        faces = [tuple(reversed(face)) for face in faces]
    mesh(name, vertices, faces, "tiles")


def main_roof():
    a, b, r = HALF_LENGTH, HALF_DEPTH, HALF_RIDGE
    for side in (-1, 1):
        roof_surface("main long slope", (-side*a, side*b), (side*a, side*b),
                     (-side*r, 0), (side*r, 0), EAVE, RIDGE, 76)
        roof_surface("main end slope", (side*a, side*b), (side*a, -side*b),
                     (side*r, .06), (side*r, -.06), EAVE, RIDGE, 38)
        for i in range(-35, 36):
            x = i * .345
            z = EAVE - .15 + .16 * (abs(x)/a)**6
            tube("long eave rafter", (x*.95, side*4.7, z+.10),
                 (x, side*(b-.077), z), .072, .072, "timber", 6, end_grain=True)
        for i in range(-18, 19):
            y = i*.34
            z = EAVE - .15 + .16*(abs(y)/b)**6
            tube("end eave rafter", (side*10.7, y*.94, z+.1), (side*(a-.069), y, z),
                 .072, .072, "timber", 6, end_grain=True)
        for depth_side in (-1, 1):
            for i in range(8):
                def hip_point(t):
                    return (side*(a-(a-r)*t), depth_side*b*(1-t),
                            EAVE+.38+.36*(RIDGE-EAVE)*t+.64*(RIDGE-EAVE)*t*t)
                p, q = hip_point(i/8), hip_point((i+1)/8)
                # Fill the whole joint below the cap so the raised hip is seated.
                joint = Vector((q[0]-p[0],q[1]-p[1],0)).normalized()
                side_offset = Vector((-joint.y,joint.x,0))*.078
                ends = (Vector(p), Vector(q))
                vertices = [end + sign*side_offset - Vector((0,0,drop))
                            for drop in (0,.39) for end in ends for sign in (-1,1)]
                mesh("hip mortar bed", vertices,
                     [(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),
                      (0,1,5,4),(2,6,7,3)], "mortar")
                tube("hip capping tiles", (p[0],p[1],p[2]+.085), (q[0],q[1],q[2]+.085),
                     .081, .081, "tiles", 8)
        tube("upturned ridge end", (side*(r-.35),0,RIDGE+.42),
             (side*(r+.02),0,RIDGE+.69), .13, .16, "tiles")
    box("pale ridge bed", (0,0,RIDGE+.20), (2*r,.28,.40), "mortar")
    tube("ridge cap", (-r,0,RIDGE+.43), (r,0,RIDGE+.43), .10, .10, "tiles")


def glazed_opening(x, y, z, width, height, side, rails=1, closed=False, on_end=False):
    def panel(label, along, outward, level, span, thickness, rise, material):
        center = (along, y + side*outward, level)
        size = (span, thickness, rise)
        if on_end:
            center = (center[1], center[0], center[2])
            size = (size[1], size[0], size[2])
        box(label, center, size, material)

    panel("shadow reveal", x, .045, z, width+.19, .082, height+.20, "reveal")
    if not closed:
        panel("recessed opening", x, .068, z, width, .11, height, "glazing")
        if rails:
            pane = height/(rails+1)
            panel("upper reflection", x, .125, z+(height-pane)/2, width-.08,
                  .014, pane-.06, "transom")
        panel("sill drip", x, .185, z-height/2-.064, width+.22, .23, .064, "timber")
    for edge in (-1, 1):
        panel("jamb", x + edge*width/2, .13, z, .10, .16, height+.10, "joinery")
        panel("head or sill", x, .13, z + edge*height/2, width, .16, .10, "joinery")
    if closed:
        # The former station is closed. Keep its boarded entrance behind
        # the frame and below a narrow transom, clear of the shelter posts.
        top = z + height/2
        panel("closed entrance infill", x, .125, z-.17, width-.09, .06, height-.37, "closure")
        panel("entry transom", x, .096, top-.18, width-.08, .065, .32, "transom")
        panel("entry rail", x, .15, top-.34, width, .15, .084, "joinery")
        panel("entry meeting stile", x, .164, z, .065, .075, height, "timber")
        for side_sign in (-1, 1):
            panel("transom division", x+side_sign*width*.25, .155, top-.18,
                  .043, .066, .31, "joinery")
    else:
        for i in range(1, rails+1):
            panel("sash rail", x, .15, z-height/2 + height*i/(rails+1), width, .12, .068, "joinery")
        if width > 1.15:
            panel("sash mullion", x, .145, z, .073, .09, height, "joinery")


def canopy(side, center, width, wall, edge, z_low, posts, tiled):
    left, right = center-width/2, center+width/2
    roof_surface("forecourt apron" if tiled else "platform canopy",
                 (left,side*edge),(right,side*edge),(left,side*wall),(right,side*wall),
                 z_low, z_low+.47, round(width/.35) if tiled else 0)
    box("outer canopy beam", (center,side*(edge-.20),z_low-.16), (width,.26,.27), "timber")
    for i in range(round(width/.42)):
        x = left+.19+i*.42
        tube("canopy rafter", (x,side*wall,z_low+.40),
             (x,side*(edge+.015),z_low-.13), .073,.073,"timber",8,end_grain=True)
    for x in posts:
        y = side*(edge-.42)
        # The forecourt rises about 0.55 m above the DEM sample at center.
        # Carry the foundation into the grade, keeping both canopies level.
        foot = .72 if side < 0 else -.065
        tube("round stone post foot", (x,y,-.68), (x,y,foot-.04), .27,.25,"mortar")
        tube("stone cap", (x,y,foot-.04), (x,y,foot), .25,.218,"mortar")
        tube("tapered wood post", (x,y,foot),(x,y,z_low-.21), .191,.153,"timber",16)
        box("post saddle", (x,y,z_low-.38), (.34,.34,.09), "joinery")
        box("post head block", (x,y,z_low-.24), (.43,.40,.22), "timber")
        box("canopy return beam", (x,(y+side*wall)/2,z_low-.21),
            (.20,abs(y-side*wall),.19), "timber")


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    VERTICES.clear()
    FACES.clear()
    SHADES.clear()
    box("station plinth", (0,0,-.06), (21.8,9.85,1.24), "mortar")
    box("station shell", (0,0,2.24), (21.65,9.72,3.41), "siding")
    box("eaves wall plate", (0,0,3.96), (21.95,10.0,.22), "timber")
    box("roof soffit", (0,0,4.00), (25.15,12.95,.12), "timber")
    for side in (-1,1):
        for i in range(16):
            z = .63+i*.204
            box("horizontal front siding lap", (0,side*4.879,z), (21.65,.055,.035), "mortar")
            box("horizontal end siding lap", (side*10.84,0,z), (.055,9.72,.035), "mortar")
        for corner in (-1,1):
            box("corner pilaster", (side*10.79,corner*4.82,2.22), (.20,.21,3.33), "timber")

    for x,z,width,height,rails in (
            (-8.2,2.10,1.47,2.08,1), (-5.35,2.3,.98,.85,0),
            (-2.7,2.1,.77,2.08,2), (0,2.10,1.72,2.08,1), (9.15,2.13,.86,2.12,2)):
        glazed_opening(x, -4.90, z, width, height, -1, rails)
    glazed_opening(5.45,-4.90,1.46,1.69,2.69,-1,1,closed=True)
    box("entry threshold",(5.45,-5.05,-.075),(1.91,.43,1.21),"mortar")
    for x, width in ((-8.8,.90),(-5.0,1.75),(-1.5,1.34),(2.4,1.65),(5.2,1.64),(8.5,1.27)):
        glazed_opening(x,4.90,2.05,width,2.20,1)
    glazed_opening(-3.0,4.91,1.42,1.52,2.61,1,closed=True)
    for side in (-1,1):
        for y in (-2.45,2.36):
            glazed_opening(y,side*10.84,2.14,1.72,1.91,side,on_end=True)

    main_roof()
    canopy(-1,5.75,8.15,4.80,7.04,3.79,(3.36,7.92),True)
    canopy(1,-2.65,15.7,4.86,7.04,3.47,(-9.6,-2.9,4.58),False)
    # The gridded platform-side grade drops 0.23 to 0.38 m. A shallow
    # landing keeps pedestrians on the slab instead of knee-deep in it.
    box("platform landing", (-2.65,5.95,-.45), (15.7,2.18,.46), "mortar")
    box("platform threshold", (-3.0,5.05,-.052), (1.78,.42,.34), "mortar")
    box("platform step", (-3.0,5.36,-.144), (1.88,.30,.15), "mortar")
    export()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    vertices = [obj.matrix_world @ v.co for obj in scene.objects for v in obj.data.vertices]
    low = [min(v[i] for v in vertices) for i in range(3)]
    high = [max(v[i] for v in vertices) for i in range(3)]
    assert abs(low[2]+.68) < .001 and 6.9 < high[2] < 7.1, (low, high)
    assert abs(low[0]+high[0]) < .001 and abs(low[1]+high[1]) < .08, (low, high)
    assert 25.4 < high[0]-low[0] < 25.7 and 14.0 < high[1]-low[1] < 14.3, (low, high)
    print("Reimported bounds in Blender X/Y/Z", low, high)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    for x in (3.36, 7.92):
        for z, expected_radius in ((.80,.19),(3.35,.16)):
            hit, point, *_ = scene.ray_cast(depsgraph, (x,-8,z), (0,1,0), distance=2)
            assert hit and abs(point.y + 6.62 + expected_radius) < .017, (x,z,point)
    hit, *_ = scene.ray_cast(depsgraph, (5.45,-8,1.60), (0,1,0), distance=1.6)
    assert not hit, "Forecourt post bay must stay clear"

    if "--review" not in sys.argv:
        return
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.view_settings.exposure = .55
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Neutral sky")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.28,.36,.48,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .65
    bpy.ops.object.light_add(type="SUN")
    bpy.context.object.rotation_euler = (.46,-.53,-.32)
    bpy.context.object.data.energy = 2.2
    bpy.context.object.data.angle = .22
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 680
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90

    for label, eye, target, scale in (
            ("forecourt", (3,-32,7), (0,0,3.15), 29),
            ("entrance-detail", (12,-20,5.7), (5.5,-5.4,2.46), 11.5),
            ("platform", (-18,30,8), (0,0,3.0), 29)):
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(AUDIT / f"{ASSET}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
    if "--review" in sys.argv or "--verify" in sys.argv:
        review()
