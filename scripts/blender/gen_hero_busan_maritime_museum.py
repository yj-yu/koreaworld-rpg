"""Korea National Maritime Museum, Yeongdo. Blender 4.3, metre units.

Run node scripts/regional-landmarks/build-modern.mjs busan-maritime-museum.
Local -Y faces the inland stair (+Z in GLB), +Y looks out to the port.
The museum's published maximum height is 34.9 m. The flared shell, planted
deck, railings and interiors behind glass are visual approximations.
"""
from math import sin, cos, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

GLB = Path(__file__).resolve().parents[2] / "public/models/heroes/busan-maritime-museum.glb"
DECK = 5.6
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"


class Finish:
    """One draw per finish, with baked occlusion, panel tones and reflections."""
    def __init__(self, label, roughness, metal, glow=None):
        self.name = label
        self.v, self.f, self.c = [], [], []
        self.mat = bpy.data.materials.new(label)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        tree = self.mat.node_tree
        shader = tree.nodes.get("Principled BSDF").inputs
        colors = tree.nodes.new("ShaderNodeVertexColor")
        colors.layer_name = "Surface"
        tree.links.new(colors.outputs["Color"], shader["Base Color"])
        shader["Roughness"].default_value = roughness
        shader["Metallic"].default_value = metal
        if glow:
            shader["Emission Color"].default_value = (*glow, 1)
            shader["Emission Strength"].default_value = 1

    def panel(self, tint, points):
        self.f.append(tuple(range(len(self.v), len(self.v)+len(points))))
        self.v.extend(points)
        self.c.extend([tint]*len(points))

    def wall(self, tint, a, b, lo, hi):
        self.panel(tint, [(*a, lo), (*b, lo), (*b, hi), (*a, hi)])

    def prism(self, tint, points, lo, hi):
        for a, b in zip(points[-1:]+points[:-1], points):
            self.wall(tint, a, b, lo, hi)
        self.panel(tint, [(*p, hi) for p in points])
        self.panel(tint, [(*p, lo) for p in reversed(points)])

    def box(self, tint, x, y, w, d, lo, hi):
        a, b, c, e = x-w/2, x+w/2, y-d/2, y+d/2
        self.prism(tint, [(a,c), (b,c), (b,e), (a,e)], lo, hi)

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        assert not mesh.validate()
        mesh.materials.append(self.mat)
        colors = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="POINT")
        for vert, tint in zip(colors.data, self.c):
            vert.color_srgb = tuple((tint >> k & 255)/255 for k in (16, 8, 0)) + (1,)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), "triangles")


alloy = Finish("Satin aluminium", .44, .37)
stone = Finish("Planted terrace and paving", .78, .02)
glass = Finish("Harbour curtain wall", .245, .31, (.09, .065, .037))
lamp = Finish("Atrium glow", .28, .25, (.62, .455, .235))
IVORY, ASH, INK = 0xD7D6CF, 0x90969A, 0x384453


def strut(a, b, radius, tint=IVORY, sides=6):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [radius*(u*cos(tau*i/sides) + v*sin(tau*i/sides)) for i in range(sides)]
    for p, q in zip(ring[-1:]+ring[:-1], ring):
        alloy.panel(tint, [a+p, a+q, b+q, b+p])


# Corresponding points run anticlockwise along the lower skirt and roof lip.
# The eastern corner sweeps into the side glazing. The port side is flatter.
FOOT = [(-23,-13), (-16,-17), (-9,-20.5), (-2,-24), (5,-26.5),
        (13,-27), (22,-27), (28,-26), (32,-22), (34,-16),
        (34,-8), (34,1), (33,10), (30,17), (24,21),
        (16,22), (6,22), (-4,22), (-14,22), (-21,20),
        (-26,16), (-28,10), (-28,4), (-27,-5)]
LIP = [(-56,-21), (-44,-26), (-31,-32), (-18,-38), (-4,-43),
       (13,-44.6), (30,-45), (43,-44), (51,-40), (54,-32),
       (54,-19), (54,-5), (53,10), (51,21), (45,29),
       (31,31), (14,31), (-4,31), (-22,31), (-39,31),
       (-53,29), (-59,23), (-60,11), (-60,-9)]


def sample(outline, u):
    i, t = int(u), u % 1
    a, b, c, d = (Vector(outline[(i+k) % len(outline)]) for k in (-1, 0, 1, 2))
    return b + .5*t*(c-a + t*(2*a - 5*b + 4*c - d + t*(3*(b-c) + d-a)))


def panel_edge(a, b, normal, width, tint):
    # Offset the exposed face of a batten along its own panel normal.
    span = normal.cross(b-a).normalized()*(width/2)
    p, q = a + .055*normal, b + .055*normal
    alloy.panel(tint, [p-span, q-span, q+span, p+span])


def profile(i, j):
    t = j/14
    u = i/4
    p = sample(FOOT, u).lerp(sample(LIP, u)*.967, t)
    return Vector((*p, DECK + t*25.3))


def cut(points, distances, side):
    """Split the intersected bays along the two curved glazing reveals."""
    contour = []
    for k, b in enumerate(points):
        a = points[k-1]
        p, q = side*distances[k-1], side*distances[k]
        if p*q < 0:
            contour.append(a.lerp(b, p/(p-q)))
        if q >= 0:
            contour.append(b)
    return contour


def reveal(i, j):
    u, t = i/4, j/14
    front = min(u - 1.15 - 7.2*t*t, 11.65 - .75*t - u)
    aft = min(u - 13.1 - 1.3*t, 16.3 + 3.25*t - u)
    return min(max(front, aft), (12.83-j)*.9)


def shell():
    rng = Random(348)
    for i in range(96):
        for j in range(14):
            uv = [(i,j), (i+1,j), (i+1,j+1), (i,j+1)]
            points = [profile(*p) for p in uv]
            edges = [reveal(*p) for p in uv]
            a,b,c,d = points
            n = (b-a).cross(d-a).normalized()
            if max(edges) > 0:
                tint = [0x426274, 0x486879, 0x3D5B6C, 0x507081, 0x415F72][(i+2*(j//4)) % 5]
                lit = (j not in (4, 9) and (j < 7 or i % 5 in (1, 2)))
                (lamp if lit else glass).panel(tint if j not in (4,9) else INK, cut(points, edges, 1))
                # Horizontal, vertical and diagonal mullions terminate at the
                # cladding joint, including panels cut across the diagonal.
                for k, width, color in [(1, .11, 0xC8D5DA), (3, .09, 0x99AEB8), (2, .08, 0xD0D4D1)]:
                    p, q = edges[0], edges[k]
                    end = points[k]
                    if p <= 0 and q <= 0:
                        continue
                    start = a if p >= 0 else a.lerp(end, p/(p-q))
                    end = end if q >= 0 else a.lerp(end, p/(p-q))
                    panel_edge(start, end, n, width, color)
                if i in (11, 15, 24, 33, 39, 56, 68, 73) and min(edges) > 0:
                    panel_edge(a+.03*n, d+.03*n, n, .43, 0x82969F)
            if min(edges) < 0:
                # Folded vent panels interrupt the triangulated cladding.
                color = rng.choice([0xB7BABD, 0xBBBFC3, 0xB8BCBF, 0xBBC0C3])
                if max(edges) > 0:
                    alloy.panel(color, cut(points, edges, -1))
                elif 2 < j < 12 and rng.random() < .025:
                    alloy.panel(0x858B92, [a,b,c])
                    alloy.panel(0xD8DBDA, [a,c,d+.22*n])
                    alloy.panel(INK, [d, d+.22*n,c])
                    alloy.panel(INK, [d,a,d+.22*n])
                else:
                    alloy.panel(color, [a,b,c])
                    alloy.panel(color-0x050505, [a,c,d])
                if i % 2 == 0 and max(edges) <= 0:
                    panel_edge(a, d, n, .026, 0x88939F)
    # Rolled metal nose, flashing, white roof and open service well.
    def ledge(i):
        p = sample(LIP, i/4)
        return [(*(p*r), z) for r,z in
                [(.967,30.9), (.991,31.65), (1,32.45), (.994,33.15),
                 (.969,33.74), (.945,33.84), (.61,33.84), (.61,31.86)]]
    for i in range(96):
        l, r = ledge(i), ledge(i+1)
        for j, tone in enumerate([0x90979D, 0xBCC3C6, 0xE4E4E1, IVORY,
                                  0xB1B7BB, 0xD0D1CB, ASH]):
            alloy.panel(tone, [l[j], r[j], r[j+1], l[j+1]])
    stone.panel(0x848782, [ledge(i)[-1] for i in range(96)])


def plant():
    # Service equipment and solar collector banks in the sunken roof well.
    for x,y,w,d in [(-12,4,8,7), (1,3,13,12), (15,-13,9,6)]:
        stone.box(0xB6B9B6, x, y, w, d, 31.72, 34.66)
        alloy.box(0xD3D0C9, x, y, w+.2, d+.2, 34.66, 34.9)
        for k in range(5):
            alloy.wall(INK, (x-w*.42,y-d/2-.02), (x+w*.42,y-d/2-.02),
                       32.3+k*.36, 32.52+k*.36)
    for row in range(2):
        for col in range(4):
            x, y = 10+col*4, 3+row*5
            alloy.box(0x455766, x, y, 3.55, 3.7, 31.83, 32.62)
            for i in (-1, 1):
                a = x+i*.91
                alloy.panel(0x374C65, [(a-.85,y-1.8,32.8), (a+.85,y-1.8,32.8),
                                        (a+.85,y+1.8,33.9), (a-.85,y+1.8,33.9)])
    for x in (-24, -19):
        ring = [(x+2*cos(i*tau/12), -7+2*sin(i*tau/12)) for i in range(12)]
        alloy.prism(ASH, ring, 31.6, 34.3)
        alloy.prism(INK, ring, 34.3, 34.57)


def curtain(a, b, lo, hi, count, outward_depth=.14):
    # Endpoints follow the outside edge of the plan anticlockwise.
    a, b = Vector(a), Vector(b)
    along = (b-a).normalized()
    out = Vector((along.y, -along.x))
    glass.wall(0x223646, a, b, lo, hi)
    for i in range(count):
        p = a.lerp(b, i/count) + .04*out
        q = a.lerp(b, (i+1)/count) + .04*out
        tint = [0x5E8491, 0x70919A, 0x547885, 0x577885][i%4]
        (glass if i%5 < 3 else lamp).wall(tint, p+.08*along, q-.08*along, lo+.1, hi-.15)
        axis = (p + outward_depth*out)
        alloy.wall(0xC3CCCD, axis-.058*along, axis+.058*along, lo, hi)
    for z in (lo+.35, hi-1.1):
        alloy.wall(0xBEC6C6, a+.13*out, b+.13*out, z, z+.096)


def wing():
    # Long glazed office bridge with an oblique west end, freestanding
    # columns and an exposed white brace under the west side of the hull.
    end = [(-105,18), (-26,5), (-24,20), (-106,33)]
    stone.prism(0x78828C, end, DECK, 13.68)
    stone.prism(IVORY, end, DECK-.32, DECK+.73)
    stone.prism(IVORY, end, 12.73, 13.82)
    curtain(end[0], end[1], 6.36, 12.7, 38)
    curtain(end[2], end[3], 6.36, 12.7, 38)
    for x in (-100, -90, -80, -70):
        y = 24.6 - (x+99)*.16
        for side in (-5.4, 5.4):
            strut((x,y+side,-6.5), (x,y+side,DECK), .53, IVORY, 8)
    for y in (-3, 19):
        strut((-37,y,5.53), (-51,y,25.8), .47)
        strut((-36,y,5.53), (-33,y,20), .38)
    a, b = end[3], end[0]
    stone.wall(IVORY, a, b, DECK, 13.5)
    for i in range(5):
        alloy.wall(0x986047, (-105.64,24), (-105.28,19), 7.2+i*.26, 7.39+i*.26)
    for i in range(10):
        x, y = -106.04+i*.1, 33-i*1.5
        alloy.wall(0xACB1B3, (x, y), (x+.01,y-.03), 6.1, 13.6)
    stone.box(IVORY, -93, 23, 5.8, 3.5, 13.82, 16.7)
    for x in (-92, -94):
        stone.box(0x8B8F93, x, 23, 1.65, 1.6, 16.69, 17.22)
    for p, q in zip(end[-1:]+end[:-1], end):
        strut((*p,14.81), (*q,14.81), .075, ASH, 4)
        for i in range(9):
            v = Vector(p).lerp(Vector(q), i/9)
            strut((*v,13.82), (*v,14.81), .055, ASH, 4)


def entrance():
    # Recess the double doors between projecting angled spandrels.
    stone.box(0xB9B9B3, 12.5, -29.1, 11.5, 4, 8.82, 9.2)
    for x, sign in [(7.18, -1), (17.82, 1)]:
        stone.prism(IVORY, [(x-.43,-31), (x+.43,-31), (x+sign*.58+.39,-26.4),
                            (x+sign*.58-.39,-26.4)], DECK, 8.83)
    glass.box(INK, 12.5, -29.65, 10.2, .15, DECK, 8.82)
    for i in range(6):
        x = 8.5 + i*1.6
        lamp.wall(0x729098, (x-.75,-29.8), (x+.75,-29.8), DECK+.2, 8.22)
        alloy.box(0xD3D3C8, x-.78, -29.83, .09, .12, DECK, 8.8)
        alloy.box(ASH, x+.45, -29.9, .07, .08, 6.36, 7.35)
    lamp.box(0xE7EBDA, 12.5, -31.13, 9.8, .11, 8.87, 8.98)


def terrace():
    outline = [(-73,-26), (-51,-54), (-47,-58), (3,-58), (3,-52),
               (20,-52), (20,-58), (56,-58), (60,-50), (68,-22),
               (68,33), (59,40), (-73,39)]
    stone.prism(0xB2B4AD, outline, -6.5, DECK-.03)
    stone.prism(0x919D60, outline, DECK-.03, DECK)
    # Tiled promenade. Keep the lawn visible to either side of the land gate.
    stone.panel(0xBDB9AE, [(x,y,DECK+.016) for x,y in [
        (-49,-26), (-27,-33), (-5,-38), (2.5,-51.95), (20.5,-51.95),
        (35,-34), (41,-21), (41,23), (31,29), (-31,28), (-41,16)]])
    for i in range(11):
        y = -30 - 2*i
        stone.panel(0x969698, [(2.5,y,5.64), (20.5,y,5.64),
                               (20.5,y+.066,5.64), (2.5,y+.066,5.64)])
    # Sea-facing library and auditorium clerestories under the planted deck.
    curtain((58.8,40.06), (-72.8,39.06), -.2, 4.8, 55)
    curtain((68.04,-12), (68.04,32.9), -.2, 4.8, 20)
    stone.prism(IVORY, [(59,39.9), (59,43), (-73,42), (-73,39)], 4.65, 5.57)
    for i in range(16):
        x = -70+i*8.4
        y = 41+(x+70)/132
        strut((x,y,-6.5), (x,y,4.68), .37)
        lamp.box(0xE6D9C0, x, y-.77, .84, .62, 4.53, 4.66)
    for x in (-55, -18, 19, 54):
        stone.box(0xB8B1A8, x, 40.4, 2.2, 3.22, -6.5, 4.65)
    for i in range(4):
        y = -76+i*6
        for j in range(8):
            top = (i*8+j+1)*.175
            # Separate treads and risers keep their profiles on both sides.
            stone.box(0xBDBBB4 if j else 0xD4D1CB, 11.5, y+.55*j+.275,
                      17, .55, -1, top)
        stone.box(0xD0CBC3, 11.5, y+5.2, 17, 1.6, -1, (i+1)*1.4)
        for x in (3.22, 19.78):
            a, b = (x,y,1+i*1.4), (x,y+4.4,2.4+i*1.4)
            strut(a, b, .054, INK)
            strut(b, (x,y+6,b[2]), .054, INK)
            for j in range(3):
                p = Vector(a).lerp(Vector(b), j/2)
                strut(p, p-Vector((0,0,1.05)), .044, INK, 4)
    # Both lawns meet the grand stair at grade. The exposed diagonal ends
    # receive a kerb. The landings remain clear between the handrails.
    for i, (low, high, lip) in enumerate([(-30,3,-47), (20,39,56)]):
        bank = [(low,-76,0), (high,-76,0), (max(high,lip),-58,DECK),
                (min(low,lip),-58,DECK)]
        stone.panel(0x919D60, bank)
        for k in (0,1,2):
            a, b = bank[k-1], bank[k]
            stone.panel(0xA29C8E, [(*a[:2],-3), (*b[:2],-3), b, a])
        x = high if i == 0 else low
        strut((x,-76,0), (x,-58,DECK), .115, 0xB3B2AD, 4)
        # Fine parallel strips along the landscaped shoulders.
        for j in range(5):
            x = low + 2.4 + 3*j
            stone.panel(0x9FA969, [(x,-76,.02), (x+.77,-76,.02),
                                   (x+.77,-58,5.62), (x,-58,5.62)])
        for k in range(3):
            z = .6+1.85*k
            y = -76+z*18/DECK
            x = 1.7 if not i else 21.3
            alloy.box(INK, x, y, .23, .23, z-.38, z+.61)
            lamp.box(IVORY, x, y, .23, .23, z+.61, z+.83)
    # Slender safety rail around the sea-facing terrace.
    strut((-72.8,40,6.69), (58.5,41,6.69), .08, ASH, 4)
    for j in range(39):
        x = -72.8 + j*131.3/38
        y = 40+j/38
        strut((x,y,5.52), (x,y,6.69), .041, ASH, 4)


shell()
plant()
wing()
entrance()
terrace()
for part in (stone, glass, lamp, alloy):
    part.bake()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color="ACTIVE",
                          export_extras=True, export_animations=False)
