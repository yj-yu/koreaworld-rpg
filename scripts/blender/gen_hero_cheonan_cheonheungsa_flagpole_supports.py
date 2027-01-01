"""Cheonan Cheonheungsa. Run Blender -b -P this_file.py [-- review]."""
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, noise

ID = "cheonan-cheonheungsa-flagpole-supports"
ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes" / (ID + ".glb")
DATUM = .33
SEAT = DATUM + .52
TOP = DATUM + 4.754


def stone(name, rings):
    n = len(rings[0])
    assert all(len(r) == n for r in rings)
    faces = [tuple(reversed(range(n)))]
    for j in range(0, n * (len(rings) - 1), n):
        for i in range(n):
            a, b = j + i, j + (i + 1) % n
            faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(len(rings)*n-n, len(rings)*n)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for ring in rings for v in ring], [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts)>4])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def pocket(obj, center, size):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    tool = bpy.context.object
    tool.dimensions = size
    bpy.context.view_layer.update()
    recess(obj, tool)


def recess(obj, tool):
    cut = obj.modifiers.new("Carving", "BOOLEAN")
    cut.operation = 'DIFFERENCE'
    cut.object = tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def support(sign):
    # A-09 and A-10. Elevation, clear half-gap, width and depth in metres.
    left = sign < 0
    stations = [(.52, .353, .632 if left else .648, .680),
                (.60, .353, .632 if left else .648, .680),
                (2.20, .355, .583 if left else .591, .644),
                (4.00, .35, .54, .60), (4.06, .35, .51, .599),
                (4.40, .349, .50, .59),
                (4.50, .3475, .466 if left else .497, .585),
                (4.62, .347, .422, .578), (4.72, .346, .36, .571),
                (4.754, .346, .31, .565)]
    rings = []
    for start, end in zip(stations, stations[1:]):
        n = max(1, round((end[0]-start[0])/.049))
        for k in range(n + int(end == stations[-1])):
            h, gap, w, depth = [a+(b-a)*k/n for a,b in zip(start, end)]
            d = depth/2
            # Crown damage is on the near inner corner of the left stone.
            flank = [(.018+i*(w-.063)/9, -d) for i in range(10)]
            back = [(w-.032, -d+.014), (w-.032, -.185),
                    (w-.022, -.156), (w-.022, -.135), (w-.032, -.12),
                    (w-.032, -.08), (w-.017, -.061), (w-.005, -.035)]
            section = flank + back + [(w, 0)] + [(x,-y) for x,y in reversed(flank+back)]
            section += [(0, (d-.022)*(1-i/6)) for i in range(13)]
            ring = []
            for u,y in section:
                p = Vector((sign*(gap+u), y, h+DATUM))
                rough = noise.noise(p*8)
                p.x += .004*rough
                p.y += .004*noise.noise(p*11)
                if left:
                    lost = max(0, min(.205, (h-4.19-.94*u)*.56))
                    p.y += lost*max(0, -y/d)*(.84+.13*rough)
                    p.z -= max(0, h-4.51)*(.44+.085*rough+.39*max(0,-y/d))
                ring.append(tuple(p))
            rings.append(ring)
    obj = stone("Left worn crown" if left else "Right crown", rings)
    pocket(obj, (sign*.416, 0, TOP-.082), (.205, .118, .386))
    return obj


def slab(name, x0, x1, y0, y1, profile):
    rings = []
    for z, inset in profile:
        l, r, b, t = x0+inset, x1-inset, y0+inset, y1-inset
        if y0 == .009:
            b = y0
        if y1 == -.009:
            t = y1
        if x1 == .86:
            r = x1
        if x0 == .882:
            l = x0
        corners = [(l+.022,b),(r-.022,b),(r,b+.022),(r,t-.022),
                   (r-.022,t),(l+.022,t),(l,t-.022),(l,b+.022)]
        ring = []
        for (x,y),(xx,yy) in zip(corners, corners[1:]+corners[:1]):
            n = round((x1-x0)/.08) if y == yy else round((y1-y0)/.08) if x == xx else 1
            for i in range(n):
                p = Vector((x+(xx-x)*i/n,y+(yy-y)*i/n,z))
                p.xy += Vector((.006,.005))*noise.noise(p*7)
                ring.append(tuple(p))
        rings.append(ring)
    return stone(name, rings)


def ansang(obj, center, side, end=False):
    # Paired curled feet and a scalloped crown, simplified from the AKS detail.
    half = [(0,.083),(.034,.085),(.065,.066),(.123,.067),(.15,.046),
            (.213,.049),(.239,.027),(.278,.022),(.301,-.008),
            (.309,-.043),(.293,-.077),(.266,-.089),(.208,-.09),
            (.222,-.061),(.208,-.036),(.179,-.032),(.163,-.055),
            (.178,-.064),(.187,-.052),(.189,-.079),(.151,-.094)]
    outline = half + [(-x,z) for x,z in reversed(half[1:])]
    def point(x,z,v):
        if end:
            return (side*(1.444+v),center+x, DATUM+.243+z)
        return (center+x*(.81 if center>1.15 else 1),side*(.89+v),DATUM+.243+z)
    recess(obj, stone("Lobed cut", [[point(x,z,v) for x,z in outline]
                                    for v in [-.032,.06]]))


def plinth():
    foot = [(0,.016),(.285,0),(DATUM,.024)]
    for y0,y1 in [(-1.405,-.65),(-.64,.64),(.65,1.405)]:
        slab("Foundation", -1.819, 1.819, y0, y1, foot)
    profile = [(DATUM+z,i) for z,i in [(0,.021),(.035,0),(.105,.005),
               (.123,.044),(.143,.07),(.34,.07),(.363,.048),(.395,.044),
               (.417,.006),(.487,0),(.52,.017)]]
    for s in [-1,1]:
        for l,r,panels in ([(-1.523,.86,[-1.06,-.35,.36]),(.882,1.523,[1.18])]
                           if s < 0 else [(-1.523,1.523,[-1.06,-.35,.36,1.07])]):
            # Leave the joint faces straight through the mouldings.
            block = slab("Carved seat",l,r,*sorted((s*.009,s*.966)),profile)
            for x in panels:
                ansang(block,x,s)
            for side in [-1,1]:
                if (side < 0 and l < 0) or (side > 0 and r > 1):
                    ansang(block,s*.472,side,True)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.221, depth=.048,
                                       location=(0,0,SEAT+.024))
    seat = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.092, depth=.13,
                                       location=(0,0,SEAT+.043))
    cutter = bpy.context.object
    recess(seat,cutter)
    for block in list(bpy.context.scene.objects):
        if block.name.startswith("Carved seat"):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.092,depth=.20,
                                               location=(0,0,SEAT-.05))
            recess(block,bpy.context.object)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    plinth()
    support(-1)
    east = support(1)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = east
    bpy.ops.object.join()
    east.name = ID
    mat = bpy.data.materials.new("Weathered stone")
    mat.use_nodes = True
    mat.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value = .94
    mesh = east.data
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=.73)
    colors = mesh.color_attributes.new(name="Stone", type='FLOAT_COLOR', domain='POINT')
    for v, col in zip(mesh.vertices, colors.data):
        p = v.co
        grain = .075*noise.noise(p*41)+.049*noise.noise(p*6)
        value = .265+grain+.156*noise.noise(p*3)-.072*max(0, 1-p.z/1.1)
        col.color = (value, value*.928, value*.799, 1)
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_animations=False)


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()

    def probe(pos, direction):
        ok, hit, *_ = scene.ray_cast(deps, pos, direction)
        assert ok, pos
        return hit

    for sign in [-1,1]:
        for h, gap, width in [(.6,.353,.632 if sign < 0 else .648),
                              (2.2,.355,.583 if sign < 0 else .591)]:
            inner = sign*probe((0,0,DATUM+h),(sign,0,0)).x
            outer = sign*probe((2*sign,0,DATUM+h),(-sign,0,0)).x
            assert abs(inner-gap)<.006 and abs(outer-inner-width)<.01
        assert abs(sign*probe((0,0,TOP-.19),(sign,0,0)).x-.5185)<.003
        assert abs(sign*probe((0,0,TOP-.32),(sign,0,0)).x-.346)<.008
        crown = probe((sign*.55,.12,6),(0,0,-1)).z
        assert abs(crown-(TOP-.105 if sign < 0 else TOP))<.05
        assert probe((sign*.89,0,6),(0,0,-1)).z < TOP-.40
    for x in [-1.06,-.35,.36,1.18]:
        assert abs(probe((x,-2,DATUM+.24),(0,1,0)).y+.858)<.003
    assert probe((.15,0,6),(0,0,-1)).z > SEAT+.04
    assert probe((.04,-.04,6),(0,0,-1)).z < SEAT-.14
    print("Shaft profiles, pin slots, four front panels and pole seat passed")
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 5
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.color = (1.35, 1.41, 1.53)
    bpy.ops.mesh.primitive_plane_add(size=300)
    scene.view_settings.exposure = .12
    bpy.ops.object.light_add(type='SUN', location=(5, -4, 5))
    sun = bpy.context.object
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 3.8
    sun.data.angle = .16
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    scene.render.resolution_x = 760
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = 'JPEG'
    for view, eye, target, scale in [('approach', (1, -12, 3.6), (0, 0, 2.53), 5.91),
                                     ('pins', (3, -5, 8), (0, 0, 4.72), 2.79),
                                     ('seat', (2.3, -6, 3.1), (0, 0, .59), 5.4)]:
        cam.location = eye
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = scale
        scene.render.filepath = str(ROOT / "audit/regional-landmarks" / f"{ID}-{view}.jpg")
        bpy.ops.render.render(write_still=True)


build()
if 'review' in sys.argv:
    review()
