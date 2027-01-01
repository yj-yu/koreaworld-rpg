"""Build the Pungnammun gate complex in meters. Pass -- --review for GLB checks and renders."""
import math
import random
import sys
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
NAME = "jeonju-pungnammun"
GLB = ROOT / "public/models/heroes" / f"{NAME}.glb"

STONE = (.39, .365, .328)
JOINT = (.26, .247, .223)
CAP = (.52, .486, .421)
BRICK = (.26, .239, .208)
RED = (.29, .065, .035)
PANEL = (.195, .041, .023)
GREEN = (.039, .13, .102)
TEAL = (.068, .223, .174)
OCHRE = (.41, .206, .067)
TILE = (.036, .043, .055)
RIDGE = (.50, .465, .407)
INK = (.014, .009, .009)
PAINT = (.74, .50, .219)
CINNABAR = (.55, .112, .041)
POST_X = (-6.5, -2.8, 2.8, 6.5)
INNER_Y = (-2.2, 2.2)
OUTER_Y = (-3.75, 3.75)
DECK = 6.15
PLATFORM_WIDTH = 17.8


class GateMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []
        self.rng = random.Random(308)

    def piece(self, vertices, faces, color, variation=.08):
        offset = len(self.vertices)
        tint = self.rng.uniform(1 - variation, 1 + variation)
        self.vertices.extend(vertices)
        for face in faces:
            self.faces.append(tuple(offset + i for i in face))
            self.colors.append((*[c * tint for c in color], 1))

    def prism(self, polygon, bottom, top, color, variation=.08, caps=True):
        count = len(polygon)
        self.piece(
            [(x, y, height) for height in (bottom, top) for x, y in polygon],
            ([tuple(reversed(range(count))), tuple(range(count, 2 * count))] if caps else [])
            + [(i, (i + 1) % count, (i + 1) % count + count, i + count)
               for i in range(count)],
            color, variation,
        )

    def box(self, x, y, z, w, d, h, color, variation=.08, caps=True):
        self.prism([(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)],
                   z, z+h, color, variation, caps)

    def tube(self, points, radius, color, sides=6, end_radius=None, caps=True):
        axis = (Vector(points[-1]) - Vector(points[0])).normalized()
        u = axis.cross(Vector((1, 0, 0)))
        if u.length < .01:
            u = axis.cross(Vector((0, 1, 0)))
        u.normalize()
        v = axis.cross(u)
        vertices = []
        for i, point in enumerate(points):
            mix = i / (len(points) - 1)
            r = radius if end_radius is None else radius * (1-mix) + end_radius * mix
            for j in range(sides):
                a = math.tau * j / sides
                vertices.append(Vector(point) + (u * math.cos(a) + v * math.sin(a)) * r)
        end = (len(points)-1) * sides
        faces = [tuple(reversed(range(sides))), tuple(range(end, end+sides))] if caps else []
        for start in range(0, end, sides):
            for j in range(sides):
                k = (j + 1) % sides
                faces.append((start+j, start+k, start+sides+k, start+sides+j))
        self.piece(vertices, faces, color)

    def wall(self, a, b, width, height, courses, block=.98, miters=None):
        start, end = Vector(a), Vector(b)
        delta = end - start
        normal = Vector((-delta.y, delta.x)).normalized()
        start_miter, end_miter = miters or (normal, normal)

        def block_run(lo, hi, thickness, bottom, top, color, variation, faces_only=False):
            low, high = start + lo * delta, start + hi * delta
            low_edge = start_miter.lerp(end_miter,lo) * thickness / 2
            high_edge = start_miter.lerp(end_miter,hi) * thickness / 2
            outline = [low-low_edge, high-high_edge, high+high_edge, low+low_edge]
            if faces_only:
                self.piece([(x,y,z) for z in (bottom,top) for x,y in outline],
                           [(0,1,5,4),(2,3,7,6)], color, variation)
            else:
                self.prism(outline, bottom, top, color, variation)

        block_run(0, 1, width-.035, 0, height, JOINT, .1)
        count = max(1, round(delta.length / block))
        for course in range(courses):
            z = height * course / courses
            breaks = [0, *((i + .5 * (course % 2)) / count
                            for i in range(1 - course % 2, count)), 1]
            for lo, hi in zip(breaks, breaks[1:]):
                gap = .007 / delta.length
                block_run(lo+gap, hi-gap, width, z+.008, z+height/courses-.007, STONE, .24, faces_only=True)

    def paint(self, y, outline, color):
        # South and north faces have opposite winding. No reverse side or texture.
        points = [(x, y, z) for x, z in outline]
        face = tuple(range(len(points)))
        self.piece(points, [face if y < 0 else face[::-1]], color, .03)

    def band(self, y, x, z, w, h, color):
        self.paint(y, [(x-w/2,z), (x+w/2,z), (x+w/2,z+h), (x-w/2,z+h)], color)

    def finish(self):
        mesh = bpy.data.meshes.new("Gate geometry")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        finish = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
        for polygon, shade in zip(mesh.polygons, self.colors):
            for index in polygon.loop_indices:
                finish.data[index].color = shade
        material = bpy.data.materials.new("Paint tile and masonry")
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .89
        attr = material.node_tree.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = finish.name
        material.node_tree.links.new(attr.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new("Pungnammun gate", mesh))


def arch_platform(g):
    half_span, half_depth = PLATFORM_WIDTH / 2, 5.3
    radius, spring = 2.45, 2.05
    segments = 16

    def slab(x0, x1, z0, z1, color):
        for y, angle in ((-half_depth, 1), (half_depth, -1)):
            y -= .025*angle
            g.piece([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],
                    [(0,1,2,3) if angle > 0 else (3,2,1,0)], color, .13)

    for side in (-1, 1):
        g.box(side * (half_span + radius)/2, 0, 0,
              half_span-radius, 2*half_depth-.12, 5.92, JOINT)
    g.box(0, 0, spring+radius+.52, 2*radius+.02, 2*half_depth-.1, .90, JOINT)
    # Barrel vault and its separate stone voussoirs on both faces.
    outer = radius + .46
    for i in range(segments):
        a, b = math.pi*i/segments, math.pi*(i+1)/segments
        for depth, length, color in ((0, 2*half_depth-.16, JOINT),
                                     (-half_depth+.09, .28, CAP), (half_depth-.09, .28, CAP)):
            start, end = (a+.004, b-.004) if color == CAP else (a, b)
            section = [(r*math.cos(t), spring+r*math.sin(t))
                       for r, t in ((radius, start), (outer, start), (outer, end), (radius, end))]
            vertices = [(x, depth+y, z) for y in (-length/2, length/2) for x, z in section]
            # In the barrel only the intrados faces open air.
            faces = [(3,7,4,0)] if color == JOINT else [
                (0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
            g.piece(vertices, faces, color, .17)
    # Fill the wedge above the curved arch without blocking the passage.
    for i in range(segments):
        angles = [math.pi*(i+1)/segments, math.pi*i/segments]
        section = [(outer*math.cos(a), spring+outer*math.sin(a)) for a in angles]
        (x0, z0), (x1, z1) = section
        # Wedge ends are bounded by the coping, the arch and solid masonry.
        for y in (-5.31, 5.31):
            g.paint(y, [(x0,z0),(x1,z1),(x1,5.92),(x0,5.92)], STONE)
    # Boarded twin leaves sit behind the stone arch faces.
    for i in range(18):
        left = -2.44 + i * 4.88 / 18
        right = left + 4.88 / 18
        gap = .018 if i in (8,9) else -.002
        x0, x1 = left+gap, right-gap
        h0, h1 = (spring + math.sqrt(radius**2-x*x) - .023 for x in (x0,x1))
        verts = [(x,y,z) for y in (-.32,-.19)
                 for x,z in ((x0,.06),(x1,.06),(x1,h1),(x0,h0))]
        g.piece(verts, [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),
                        (2,6,7,3),(3,7,4,0)], RED, .17)
    for row in range(11):
        z = row * .536
        for side in (-1, 1):
            edge = (radius if z < spring else outer) * side
            lo, hi = sorted((edge, half_span*side))
            breaks = [lo, *(lo + (i+.5*(row%2))*1.10 for i in range(1, 10)
                            if lo + (i+.5*(row%2))*1.10 < hi-.22), hi]
            for x0, x1 in zip(breaks, breaks[1:]):
                slab(x0+.009, x1-.009, z+.011, z+.526, STONE)
    g.box(0, 0, 5.91, PLATFORM_WIDTH, 10.6, .24, CAP)
    for y in (-5.2, 5.2):
        g.box(0, y, DECK, PLATFORM_WIDTH-.15, .27, .70, BRICK)
        for i in range(5):
            g.box(0, y, DECK+i*.145, PLATFORM_WIDTH-.15, .285, .023, CAP)
        g.box(0, y, DECK+.70, PLATFORM_WIDTH-.05, .34, .10, CAP)


def roof(g, cx, hw, hd, eave, rise, shoulder_x, shoulder_y, lower=False):
    """Four curved tiled slopes. Upper slopes transition to gables and a long ridge."""
    levels = (0, .40, .72, 1)
    for side in (-1, 1):
        for front in (True, False):
            half = hw if front else hd
            target = shoulder_x if front else shoulder_y
            depth = hd if front else hw
            inset = shoulder_y if front else shoulder_x
            ribs = max(8, round(2*half/.39))

            def point(u, t, dz=0):
                local = u * (half + (target-half)*t)
                run = side * (depth + (inset-depth)*t)
                h = (eave + rise*(.48*t+.52*t*t)
                     + (.78 if hw > 7 else .48)*abs(u)**5*(1-t)
                     + dz)
                return (cx+local, run, h) if front else (cx+run, local, h)

            for i in range(ribs):
                u0, u1 = 2*i/ribs-1, 2*(i+1)/ribs-1
                middle = (u0+u1)/2
                verts = [point(u,t,h) for t in levels
                         for u,h in ((u0,0),(middle,.095),(u1,0))]
                faces = [(j+i,j+i+1,j+i+4,j+i+3)
                         for j in range(0,3*(len(levels)-1),3) for i in (0,1)]
                if front == (side > 0):
                    faces = [face[::-1] for face in faces]
                g.piece(verts, faces, TILE, .14)
                lip = [verts[0],verts[1],verts[2],point(u1,0,-.20),point(u0,0,-.20)]
                g.piece(lip, [(0,1,2,3,4) if front != (side > 0) else (4,3,2,1,0)], TILE)
                if i % 3 == 0:
                    g.tube([point(middle,0,-.15), point(middle,.28,-.12)], .08, TEAL, 3)
            g.tube([point(i/8,0,-.15) for i in range(-8,9)], .105, GREEN, 4)
            if front:
                # Painted rafter ends following the raised corner of each eave.
                # Small hexagonal heads read as silhouettes even at street level.
                for i in range(ribs):
                    x, y, z = point((2*i+1)/ribs-1,0,-.215)
                    g.paint(y+side*.12, [(x+.09*math.cos(j*math.pi/3),
                                         z+.09*math.sin(j*math.pi/3)) for j in range(6)], PAINT)
                    g.paint(y+side*.126, [(x-.061,z),(x,z-.061),(x+.061,z),(x,z+.061)], CINNABAR)

            if front:
                g.tube([point(1,t,.13) for t in levels], .17, RIDGE)
                g.tube([point(-1,t,.13) for t in levels], .17, RIDGE)
    if lower:
        return
    shoulder_height = eave+rise
    top = 17 if hw > 7 else shoulder_height+rise*.59
    for side in (-1, 1):
        g.piece([(cx+side*shoulder_x, -shoulder_y, shoulder_height),
                 (cx+side*shoulder_x, shoulder_y, shoulder_height),
                 (cx+side*shoulder_x, 0, top)],
                [(0,1,2) if side>0 else (0,2,1)], PANEL)
        g.tube([(cx+side*shoulder_x, -shoulder_y, shoulder_height+.08),
                (cx+side*shoulder_x, 0, top+.04),
                (cx+side*shoulder_x, shoulder_y, shoulder_height+.08)], .15, RIDGE)

        def upper(u, t, offset=0):
            return (cx+u*shoulder_x, side*shoulder_y*(1-t),
                    shoulder_height+(top-shoulder_height)*t-.24*(1-u*u)*t + offset)

        g.box(cx,side*shoulder_y,shoulder_height-.08,
              2*shoulder_x,.11,.14,TILE)
        ribs = round(2*shoulder_x/.39)
        for i in range(ribs):
            u0, u1 = 2*i/ribs-1, 2*(i+1)/ribs-1
            verts = [upper(u,t,h) for t in (0,1)
                     for u,h in ((u0,0),((u0+u1)/2,.095),(u1,0))]
            faces = [(0,1,4,3),(1,2,5,4)]
            if side > 0:
                faces = [face[::-1] for face in faces]
            g.piece(verts, faces, TILE)
    g.tube([(cx+u*shoulder_x, 0, top-.24*(1-u*u)+.04) for u in
            (-1,-.75,-.5,-.25,0,.25,.5,.75,1)], .16, RIDGE)


def bracket_row(g, xs, ys, bottom, height, span, thickness):
    for y in ys:
        center = (min(xs)+max(xs))/2
        g.box(center, y, bottom+.76*height, span, thickness, .28*height, GREEN)
        for x in xs:
            for row in range(3):
                z = bottom + row*height*.24
                g.box(x, y, z, thickness*(1.6+row*.85), thickness*(1.5+row*.6),
                      height*.26, (OCHRE, GREEN, TEAL)[row])
                if row == 2:
                    # Flat painted accents on the two outer wings of the bracket.
                    front = y + math.copysign(thickness*1.35+.008, y)
                    for sign in (-1, 1):
                        dx = x+sign*thickness*1.2
                        g.band(front,dx,z+.014*height,.34,.23*height,CINNABAR)
                        g.paint(front+math.copysign(.009,y), [(dx-.11,z+.13*height),(dx,z+.016*height),
                                        (dx+.11,z+.13*height),(dx,z+.244*height)],PAINT)



def south_plaque(g):
    """Original simplified strokes, read right to left. No borrowed glyph texture.
    South elevation reference: Wikimedia Commons, 20240727_Pungnammun_02.jpg.
    Pigment, aperture sizes, rafter spacing and characters are visual estimates.
    """
    # Tapered, angled strokes in a ten-unit square. The small offset between
    # the plaque and paint keeps the two surfaces distinct in the depth buffer.
    for glyph, strokes in enumerate((
        # 門
        [(1,9,1,0),(1,9,4.2,9),(4.2,9,4.2,5),(1,7,4,7),(1,5,4,5),
         (6,9,6,5),(6,9,9.3,9),(6,7,9,7),(6,5,9,5),(9.3,9,9,.1),(9,.1,7.4,1.2)],
        # 南
        [(.6,8.5,9.4,8.8),(5.3,10,4.8,6.6),(1.3,6.6,1,.2),(1.3,6.6,9,6.8),
         (9,6.8,9,.2),(9,.2,7.6,1),(3.6,6.1,4.4,4.6),(6.8,6.2,5.6,4.6),
         (2.6,4.5,7.5,4.7),(2.4,2.6,7.7,2.8),(5,4.6,4.9,0)],
        # 豐
        [(.9,9.5,.8,6.3),(3,10,3,6.4),(5,10,5,6.4),(7,10,7,6.4),(9,9.7,9,6.4),
         (1.8,9,4.2,9.2),(1.8,7.7,4.2,7.9),(5.8,9,8.3,9.2),(5.8,7.7,8.3,7.9),
         (.7,6.3,9.2,6.5),(0,5,10,5.3),(2,3.9,2.1,2.3),(2,3.9,8,4.1),
         (8,4,7.8,2.5),(2,2.3,8,2.5),(3,2,4,.5),(7.4,2.2,6,.4),(.5,.2,9.5,.4)],
    )):
        for x0,z0,x1,z1 in strokes:
            dx, dz = x1-x0, z1-z0
            scale = (.51 if glyph != 2 else .41) / math.hypot(dx, dz)
            u, v = -dz*scale, dx*scale
            outline = [(x0-u,z0-v),(x1-u*.72,z1-v*.72),
                       (x1+u*.72,z1+v*.72),(x0+u,z0+v)]
            g.paint(-2.616, [((glyph-1)*1.12+.098*(x-5+.1*(z-5)),12.69+.088*z)
                             for x,z in outline], PAINT)


def timber(g):
    for y in (*OUTER_Y, *INNER_Y):
        for x in POST_X:
            top = 13.65 if y in INNER_Y else 8.65
            g.box(x, y, DECK, .64, .64, .19, CAP)
            g.tube([(x,y,DECK+.14),(x,y,top)], .25, RED, 12, .207, caps=False)
    for y in INNER_Y:
        for x in (-4.9, 4.9):
            g.tube([(x,y,DECK+.10),(x,y,9.18)], .23, RED, 10, caps=False)
    for x in (POST_X[0], POST_X[-1]):
        g.box(x, 0, 8.33, .43, 7.92, .34, GREEN)
        g.box(x, 0, 13.05, .43, 4.86, .36, GREEN)
    bracket_row(g, POST_X, OUTER_Y, 8.22, 1.09, 14.4, .43)
    bracket_row(g, POST_X, INNER_Y, 12.92, 1.07, 14.05, .43)
    bracket_row(g, (-4.65,0,4.65), OUTER_Y, 8.63, .61, 14.4, .26)
    g.box(0, 0, 10.64, 13.26, 4.8, .18, PANEL)
    for y in INNER_Y:
        for i in range(23):
            x = (i-11)*.552
            # Continuous backing with recessed keyhole-shaped firing apertures
            # suggested by dark paint, as the upper interior is not modeled.
            front = y+math.copysign(.101,y)
            g.band(front, x,11.10,.518,1.79,RED)
            if abs(abs(x)-2.8)>.25:
                g.paint(front+math.copysign(.007,y), [(x+u,12.06+v) for u,v in (
                    (-.084,-.19),(.084,-.19),(.084,-.04),(.136,.045),(.09,.16),
                    (-.09,.16),(-.136,.045),(-.084,-.04))], INK)
        g.box(0, y, 11.10, 13.26, .18, 1.79, PANEL)
        g.box(0, y, 12.44, 13.3, .27, .21, GREEN)
        g.band(y+math.copysign(.15,y),0,12.495,13.28,.09,OCHRE)
        g.box(0, y+math.copysign(.2175,y), 12.53, 3.71, .335, 1.19, GREEN)
        g.band(y+math.copysign(.397,y),0,12.57,3.60,1.11,INK)
        # Alternating painted chevrons along the lintel.
        for x in (-5.92,-3.39,3.39,5.92):
            for j, color in enumerate((CINNABAR, PAINT, TEAL)):
                dx=x+(.106*j-.1)
                g.paint(y+math.copysign(.166,y),[(dx,12.44),(dx+.082,12.44),
                       (dx+.168,12.545),(dx+.082,12.65),(dx,12.65),(dx+.086,12.545)],color)
    south_plaque(g)
    for x in (-6.48, 6.48):
        g.box(x, 0, 11.10, .18, 4.36, 1.79, PANEL)
    roof(g, 0, 9.68, 5.68, 9.05, 2.25, 6.48, 2.12, lower=True)
    roof(g, 0, 8.07, 4.38, 13.67, 1.91, 5.36, 2.32)


def side_structures(g):
    for side in (-1, 1):
        center = -16.25 if side < 0 else 15.9
        outer = -24.3 if side < 0 else 23.75
        inner = side*8.88
        g.wall((inner,.55), (outer,.55), 9.45, 4.73, 9)
        g.box((inner+outer)/2,.55,4.73,abs(outer-inner),9.45,.18,CAP)
        stair_profile = [(15.23,0)]
        for i in range(19):
            x = 15.23-i*.34
            h = (i+1)*DECK/19
            stair_profile.extend(((x,h),(x-.34,h)))
        stair_profile.append((stair_profile[-1][0],0))

        def stair_prism(profile, near, far, color):
            if side < 0:
                profile = profile[::-1]
            count = len(profile)
            verts = [(side*x,y,z) for y in (near,far) for x,z in profile]
            ends = [tuple(range(count)), tuple(reversed(range(count,2*count)))]
            faces = [(i,i+count,(i+1)%count+count,(i+1)%count) for i in range(count)]
            g.piece(verts, ends+faces, color)

        stair_prism(stair_profile,4.98,7.12,STONE)
        cheek = [(15.24,0),(15.24,.32),(stair_profile[-1][0],DECK+.35),
                 (stair_profile[-1][0],0)]
        stair_prism(cheek,6.97,7.15,CAP)
        stair_prism(cheek,4.95,5.13,CAP)
        for y in (-2.25, 2.25):
            xs = (center-3.70, center-1.23, center+1.23, center+3.70)
            for x in xs:
                g.tube([(x,y,4.91),(x,y,7.48)], .204, RED, 10, .17, caps=False)
            bracket_row(g, xs, (y,), 7.13, .77, 8.12, .33)
            if side == -1:
                g.box(center, y, 5.13, 7.6, .16, .45, PANEL)
                for i in range(25):
                    g.box(center+(i-12)*.295, y, 5.58, .074, .13, 1.12, RED, caps=False)
                g.box(center, y, 6.70, 7.61, .16, .14, RED)
        roof(g, center, 5.65, 3.83, 7.84, 1.30, 2.86, 1.48)


def barbican(g):
    # Two curtain runs frame the west entry. The long front joins two rounded returns.
    runs = [
        [(-8.37,-10.38),(-8.37,-5.87),(-4.70,-5.87),(-4.70,-5.34)],
        [(-8.37,-14.83),(-8.36,-16.15),(-7.89,-17.77),(-6.64,-18.83),
         (-5.73,-19.26),(6.86,-19.26),(7.80,-18.86),(8.45,-18.15),
         (8.70,-17.11),(8.11,-5.27)],
    ]
    for run in runs:
        edges = [Vector(b)-Vector(a) for a,b in zip(run, run[1:])]
        normals = [Vector((-edge.y,edge.x)).normalized() for edge in edges]
        miters = [normals[0]]
        for previous, following in zip(normals,normals[1:]):
            miters.append((previous+following)/(1+previous.dot(following)))
        miters.append(normals[-1])
        for i, (a, b) in enumerate(zip(run, run[1:])):
            g.wall(a,b,1.48,4.57,8,block=1.16,miters=miters[i:i+2])
            delta = Vector(b)-Vector(a)
            count = max(1, round(delta.length/2.5))
            for i in range(count):
                t = (i+.5)/count
                x, y = Vector(a)+delta*t
                yaw = math.atan2(delta.y,delta.x)
                length = delta.length/count
                forward = Vector((math.cos(yaw),math.sin(yaw)))
                across = Vector((-forward.y,forward.x))
                origin = Vector((x,y))

                def coping(offset, width, depth, z, h, color):
                    pos = origin+forward*offset
                    u, v = forward*width/2, across*depth/2
                    g.prism([pos-u-v,pos+u-v,pos+u+v,pos-u+v],z,z+h,color)

                coping(0,length+.015,1.66,4.57,.16,CAP)
                coping(0,length*.86,1.19,4.73,.32,STONE)
                for offset in (-.35,0,.35):
                    coping(offset*length,length*.12,1.12,5.05,.27,STONE)
                coping(0,length*.86,1.28,5.32,.14,CAP)


def build():
    g = GateMesh()
    arch_platform(g)
    timber(g)
    side_structures(g)
    barbican(g)
    g.finish()


def review():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    obj, = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    bounds = [(min(v[i] for v in points), max(v[i] for v in points)) for i in range(3)]
    assert abs(bounds[2][0]) < .001 and abs(bounds[2][1]-17.2) < .01, bounds
    assert abs(bounds[0][0]+24.3) < .01 and abs(bounds[0][1]-23.75) < .01, bounds
    assert abs(bounds[1][0]+20.07) < .02 and abs(bounds[1][1]-7.15) < .01, bounds
    graph = bpy.context.evaluated_depsgraph_get()

    def ray(start, direction, distance=100):
        hit, point, *_ = scene.ray_cast(graph, start, direction, distance=distance)
        return point if hit else None

    for y in INNER_Y:
        for x in POST_X:
            # Probe round post cross-sections from within the pavilion at two levels.
            inner_side = -math.copysign(1, y)
            for height in (7.12, 12.02):
                point = ray((x,y+.46*inner_side,height),(0,-inner_side,0),.40)
                assert point is not None and .14 < abs(point.y-y) < .29, (x,y,height,point)
    for y in (-5.25, 5.25):
        point = ray((0,y,25),(0,0,-1))
        assert point is not None and 9.06 < point.z < 9.8, point
    assert ray((0,0,25),(0,0,-1)).z > 16.8
    for side in (-1,1):
        assert ray((.8,side*7,1), (0,-side,0), 5) is None
        leaf = ray((.8,side*7,1), (0,-side,0), 8)
        assert leaf is not None and -.34 < leaf.y < -.17, leaf
    for y in (-8.1,-16.1):
        assert ray((-11,y,2),(1,0,0),4) is not None
    assert ray((-11,-12.5,2),(1,0,0),4) is None
    crown = ray((0,1.0,1.0),(0,0,1))
    assert crown is not None and abs(crown.z-4.5) < .01, crown
    for x in (-4.416, 4.416):
        accent = ray((x,-4,12.06),(0,1,0),2)
        assert accent and abs(accent.y+2.308)<.003, (x,accent)
    print(f"Verified eight aligned inner posts on both stories, layered roofs, recessed arch leaves and the clear west entrance. Bounds {bounds}")

    scene.world = bpy.data.worlds.new("Review sky")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (.74,.85,1,1)
    background.inputs[1].default_value = .51
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0,0,-.015))
    ground = bpy.data.materials.new("Review ground")
    ground.diffuse_color = (.19,.205,.15,1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.light_add(type="SUN", rotation=(.48,-.52,-.37))
    bpy.context.object.data.energy = 2.45
    bpy.context.object.data.angle = .13
    bpy.ops.object.camera_add()
    scene.camera = camera = bpy.context.object
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 91
    for label, eye, target, lens in (
        ("south-detail", (-9,-25,7.2), (0,-1,11.35), 49),
        ("south-oblique", (-39,-59,23), (0,-5,6.3), 37),
        ("north-approach", (2,52,2.25), (0,0,7.8), 31),
        ("eave-detail", (13,17,7.1), (1,.2,11.2), 54),
    ):
        camera.location = eye
        camera.rotation_euler = (Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = str(ROOT/"audit/regional-landmarks"/f"{NAME}-{label}.jpg")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    build()
    with TemporaryDirectory() as directory:
        raw = Path(directory) / GLB.name
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", export_yup=True,
                                  export_animations=False)
        run([str(ROOT / "node_modules/.bin/gltfpack"), "-i", str(raw), "-o", str(GLB),
             "-vpf", "-kn", "-km"], check=True)
    if "--review" in sys.argv:
        review()
