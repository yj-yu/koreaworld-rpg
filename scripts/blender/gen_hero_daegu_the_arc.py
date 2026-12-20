"""The ARC, Daegu. Run blender -b -P scripts/blender/gen_hero_daegu_the_arc.py.

Blender X east and Y north. The recessed portal faces north. Export in metres.
"""
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/heroes/daegu-the-arc.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"


class Part:
    """A single PBR material with baked colour differences between panels."""

    def __init__(self, name, roughness, metal, emission=None):
        self.name = name
        self.verts, self.faces, self.paint, self.smooth = [], [], [], []
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        nodes = self.mat.node_tree.nodes
        paint = nodes.new("ShaderNodeVertexColor")
        paint.layer_name = "Finish"
        bsdf = nodes.get("Principled BSDF").inputs
        self.mat.node_tree.links.new(paint.outputs["Color"], bsdf["Base Color"])
        bsdf["Metallic"].default_value = metal
        bsdf["Roughness"].default_value = roughness
        if emission:
            bsdf["Emission Color"].default_value = (*emission, 1)
            bsdf["Emission Strength"].default_value = 1
            self.mat["receiveShadow"] = True

    def point(self, p, rgb):
        self.verts.append(p)
        self.paint.append(tuple((rgb >> k & 255) / 255 for k in (16, 8, 0)) + (1,))
        return len(self.verts) - 1

    def loop(self, points, rgb):
        return [self.point(p, rgb) for p in points]

    def face(self, ids, smooth=False):
        self.faces.append(ids)
        self.smooth.append(smooth)

    def join(self, a, b, smooth=False):
        for i in range(len(a)):
            self.face((a[i-1], a[i], b[i], b[i-1]), smooth)

    def box(self, x, y, z, w, d, h, rgb):
        ends = [self.loop([(x + i*w/2, y + j*d/2, z + dz)
                           for i, j in [(-1,-1), (1,-1), (1,1), (-1,1)]], rgb)
                for dz in (-h/2, h/2)]
        self.join(*ends)
        self.face(ends[0][::-1])
        self.face(ends[1])

    def bake(self):
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.verts, [], self.faces)
        assert not data.validate()
        data.materials.append(self.mat)
        data.polygons.foreach_set("use_smooth", self.smooth)
        colors = data.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="POINT")
        for v, color in zip(colors.data, self.paint):
            v.color_srgb = color
        obj = bpy.data.objects.new(self.name, data)
        bpy.context.collection.objects.link(obj)


solid = Part("Granite, aluminium and deck", .57, .12)
glass = Part("Pool and glazing", .19, .29)
film = Part("Silver ETFE cushions", .38, .34, (.012, .106, .44))
strip = Part("Rim strips and entry downlights", .42, .12, (.52, .68, .83))

# The plan tapers into an offset southern tip. The rise is steeper towards
# the elevated northern bow, and the soffit rolls out under the overhang.
cols = 48
profile = [
    (.43, .32, 3.5, 0), (.54, .42, 3.69, .16), (.64, .52, 4.06, .42),
    (.728, .615, 4.61, .76), (.798, .70, 5.28, 1.06), (.856, .773, 6.04, 1.38),
    (.902, .836, 6.91, 1.69), (.938, .885, 7.86, 1.98), (.965, .924, 8.88, 2.22),
    (.983, .955, 9.94, 2.43), (.995, .977, 11, 2.59), (1, .992, 12, 2.72),
    (.998, .999, 12.98, 2.83), (.992, 1, 13.87, 2.92), (.983, .996, 14.7, 3),
]


def shell(i, level):
    u = tau * (i % cols) / cols
    a, b, z, rake = profile[level]
    s = sin(u)
    return Vector(((16*cos(u) - 5*s*s + 2*s) * a, 35*s*b, z + s*rake))


def cushion(corners, shade):
    """Seal the shared cell edges with metal. Inflate each inner face separately."""
    n = len(corners)
    center = sum(corners, Vector()) / n
    normal = (corners[1] - corners[0]).cross(corners[-1] - corners[0]).normalized()
    depth = .14 if n == 4 else .065
    lip = [p.lerp(center, .038) + normal * .012 for p in corners]
    solid.join(solid.loop(corners, 0x404954), solid.loop(lip, 0x7C8790), True)
    inner = film.loop([p.lerp(center, .41) + normal * (depth * .77) for p in corners], shade)
    film.join(film.loop(lip, 0x919CA6), inner, True)
    peak = film.point(center + normal * depth, 0xCCD5DB)
    for j in range(n):
        film.face((inner[j-1], inner[j], peak), True)


def envelope():
    # Every second rung is offset by half a bay. The first and last
    # chevrons terminate in half cushions against the aluminium flashings.
    top = len(profile) - 1
    for level in range(top + 1):
        for i in range(1 - level % 2, cols, 2):
            points = []
            if level:
                points.append(shell(i, level - 1))
            points.append(shell(i + 1, level))
            if level < top:
                points.append(shell(i, level + 1))
            points.append(shell(i - 1, level))
            shade = (0xBBC7D0, 0xB5C0CA, 0xBFCBD1, 0xAFBCC6)[(i*3 + level*2) % 4]
            cushion(points, shade)

    def rim(scale, rise, height=None):
        return [(x*scale, y*scale, height if height else z+rise)
                for x, y, z in [shell(i, top) for i in range(0, cols, 2)]]

    for part, tint, a, b in [
        (solid, 0x47505C, (1, 0), (1, .17)),
        (strip, 0xC4D8E5, (1, .17), (1, .28)),
        (solid, 0xC1C8CA, (1, .28), (.988, 1.54)),
        (solid, 0xA9B4BC, (.988, 1.54), (.968, 1.98)),
        (solid, 0xC8D2D9, (.968, 1.98), (.94, 2.1)),
        (solid, 0xAAB5BC, (.94, 2.1), (.79, 0, 13.18)),
    ]:
        part.join(part.loop(rim(*a), tint), part.loop(rim(*b), tint), True)
    solid.face(solid.loop(rim(.79, 0, 13.18), 0xA89780))


def basin(x, y, z, w, d, n):
    def edge(scale, dz):
        return [(x + w*scale*cos(tau*i/n), y + d*scale*sin(tau*i/n), z + dz)
                for i in range(n)]

    solid.join(solid.loop(edge(1, 0), 0x46545F), solid.loop(edge(1, .12), 0x95A1A9), True)
    solid.join(solid.loop(edge(1, .12), 0xBDC4C4), solid.loop(edge(.96, .095), 0x9FABAF))
    glass.face(glass.loop(edge(.96, .095), 0x467C8C))


def roof():
    basin(-.45, 8.7, 13.18, 7.6, 11.15, 36)
    # Cylindrical glazed roof lounge with a narrow eave and recessed mullions.
    def edge(scale, height):
        return [(-2 + 6.3*scale*cos(tau*i/32), -8.75 + 5.2*scale*sin(tau*i/32), height)
                for i in range(32)]

    glass.join(glass.loop(edge(1, 13.18), 0x1D3541), glass.loop(edge(1, 16.25), 0x395F73))
    for x, y, _ in edge(1.003, 13.18):
        solid.box(x, y, 14.72, .10, .10, 3.08, 0x778793)
    cap = solid.loop(edge(1.09, 16.47), 0xCED1CE)
    solid.join(solid.loop(edge(1.09, 16.22), 0xA1ABAF), cap)
    solid.face(cap)
    solid.face(solid.loop(edge(1.09, 16.22), 0x7D878C)[::-1])


def plinth():
    # CCW, including the recessed north entry. Use the same profile for collision.
    plan = [(-10,19), (-13,12), (-13,-10), (-9,-18), (-3,-20), (7,-16), (13,-7),
            (13,12), (10,19), (4,19), (4,13), (-4,13), (-4,19)]
    # The lower skirt hides the change of grade without raising the doors.
    base = solid.loop([(x, y, -.7) for x, y in plan], 0x41494B)
    top = solid.loop([(x, y, 3.57) for x, y in plan], 0x737F85)
    solid.join(base, top)
    solid.face(base[::-1])
    solid.face(top)
    # Shallow granite reveals on the side returns. The sloping grounds and
    # basement outside the mapped footprint are omitted from this asset.
    for a, b in zip(plan[:8], plan[1:9]):
        p = Vector((*a, 0))
        span = Vector((*b, 0)) - p
        normal = Vector((span.y, -span.x, 0)).normalized()
        count = round(span.length / 1.65)
        for i in range(count):
            for j in range(4):
                rgb = (0x858D90, 0x8F9594, 0x7C868A, 0x84898C, 0x8A9194)[(i*3+j) % 5]
                at = p + span * (i/count) + Vector((0, 0, -.2 + j*.92))
                delta = span/count
                start = at + delta*.008 + normal*.052
                end = at + delta*.992 + normal*.052
                up = Vector((0, 0, .892))
                solid.face(solid.loop([start, end, end+up, start+up], rgb))
    for k in (-1, 1):
        # Recessed portal with alternating stone courses, door returns and reveals.
        for r in range(6):
            for i in range(4):
                tint = (0x878D92, 0x787F81, 0x92999B, 0x878C8D)[(i+3*r) % 4]
                solid.box(k*(4.75 + 1.5*i), 19.05, .30 + r*.588, 1.475, .14, .567, tint)
        solid.box(4*k, 16, 1.74, .14, 6.1, 3.48, 0x606971)
        solid.box(k*1.55, 13.25, 1.44, .052, .16, 2.88, 0xC3CACC)
        solid.box(k*.17, 13.38, 1.2, .05, .08, .84, 0xE2E2D3)
        for z in (.84, 1.56):
            solid.box(k*.17, 13.26, z, .04, .19, .044, 0xA2B1BB)
    glass.box(0, 13.12, 1.65, 7.9, .12, 3.3, 0x284553)
    solid.box(0, 13.25, 1.45, .052, .16, 2.9, 0xCAD1D6)
    for x in (-2.8, 2.8):
        solid.box(x, 13.25, 1.45, .074, .14, 2.9, 0x95A6A7)
        strip.box(x, 13.21, 3.09, 1.9, .04, .073, 0xCDDADD)
    for z in (.44, 2.9):
        solid.box(0, 13.22, z, 7.95, .10, .09, 0xB1C5C7)
    solid.box(0, 16.1, 3.46, 8.15, 6.44, .32, 0x69717A)
    for y in (14.1, 16.5, 18.8):
        strip.box(0, y, 3.265, 7.7, .10, .055, 0xCBD7DC)
    # The low reflecting pools flank the centre of the shell. Smaller flush
    # discs by the north cantilever represent the gallery's circular rooflights.
    for k in (-1, 1):
        basin(k*9.32, 0, 3.57, 3.12, 9.58, 24)
        for x, y, radius in ((7.4, 14.7, 1.38), (9.8, 11.78, .75), (5.7, 17.4, .72)):
            basin(k*x, y, 3.57, radius, radius, 16)


envelope()
roof()
plinth()
for part in (solid, film, strip, glass):
    part.bake()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color="ACTIVE",
                          export_extras=True, export_animations=False, export_cameras=False,
                          export_lights=False)
