"""Daejeon Expo Tower, seen from Gapcheon (+Z in game).

blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_hero_daejeon_expo_tower.py

OpenStreetMap way 923326998 (contributors, ODbL), approximate site and axis.
https://www.hanmiglobal.com/en/project/view.asp?pageGubun=&seq=121
193 m, 43 above-ground floors. The mall is a separate existing building.
https://www.haeahn.com/en/project/detail.do?prjctSeq=2753
https://www.marriott.com/en-us/hotels/cjjak-hotel-onoma-daejeon-autograph-collection/photos/
Visual references only. Estimated plan, setbacks, bays, bands, canopy,
rooftop equipment, colour and lights. Original geometry, no image textures.
"""
from math import cos, sin, pi, hypot
from pathlib import Path
from random import Random

import bpy


ASSET = "daejeon-expo-tower"
GLB = Path(__file__).resolve().parents[2] / "public/models/heroes" / (ASSET + ".glb")
LOBBY = 7.2
CROWN = 188.6

# Counterclockwise as seen from above in Blender (Z up). Two shifted halves
# with large-radius southwest and northeast corners and a recessed centre joint.
HALF = [(-22, -14), (-21.46, -16), (-20, -17.46), (-18, -18),
        (0, -18), (0, -16), (21, -16), (22, -15), (22, 14)]
RING = HALF[:-1] + [(-x, -y) for x, y in HALF]
BAYS = (1, 1, 1, 4, 1, 5, 1, 7)


class Finish:
    """One flat-shaded draw per finish. Preserve colour variation per pane."""

    def __init__(self, name, roughness, metal, light=None):
        self.name, self.roughness, self.metal, self.light = name, roughness, metal, light
        self.points, self.faces, self.colours = [], [], []

    def face(self, points, tint):
        i = len(self.points)
        self.faces.append(tuple(range(i, i + len(points))))
        self.points.extend(points)
        self.colours.extend([(*tint, 1)] * len(points))

    def strip(self, a, b, z0, z1, tint):
        self.face([(*a, z0), (*b, z0), (*b, z1), (*a, z1)], tint)

    def slab(self, centre, w, d, z0, z1, tint):
        x, y = centre
        corners = [(x + i*w/2, y + j*d/2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.face([(*p, z0) for p in reversed(corners)], tint)
        self.face([(*p, z1) for p in corners], tint)
        for a, b in zip(corners, corners[1:] + corners[:1]):
            self.strip(a, b, z0, z1, tint)

    def bake(self):
        geo = bpy.data.meshes.new(self.name)
        geo.from_pydata(self.points, [], self.faces)
        geo.update()
        colours = geo.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        for vert, colour in zip(colours.data, self.colours):
            vert.color = colour
        obj = bpy.data.objects.new(self.name, geo)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (1, 1, 1, 1)
        shader.inputs["Roughness"].default_value = self.roughness
        shader.inputs["Metallic"].default_value = self.metal
        if self.light:
            shader.inputs["Emission Color"].default_value = (*self.light, 1)
            shader.inputs["Emission Strength"].default_value = 1
        geo.materials.append(mat)


def mix(a, b, t):
    return tuple(v + (w-v)*t for v, w in zip(a, b))


def offset(p, dx, dy):
    return p[0] + dx, p[1] + dy


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    glass = Finish("Low iron blue", .29, .27)
    metal = Finish("Brushed aluminium", .49, .37)
    rooms = Finish("Guest rooms glow", .31, .21, (.33, .224, .139))
    edge = Finish("Rim glow", .37, .27, (.34, .46, .60))
    alu, dark, shadow = (.59, .64, .67), (.078, .108, .138), (.026, .043, .061)
    window = (.066, .139, .195)
    panes = [tuple(v * k for v in window) for k in (.83, .95, 1.04, 1.18)]
    seed = Random(193)
    pitch = (CROWN - LOBBY) / 42

    def inset(p):
        x, y = p
        # The central return must have thickness even on the zero x axis.
        return (x*.98 if x else (.36 if y > 0 else -.36)), y*.98

    metal.face([(*inset(p), 189) for p in RING[:-1]], (.22, .24, .25))
    for side, (a, b) in enumerate(zip(RING, RING[1:])):
        s = side % 8
        length = hypot(b[0]-a[0], b[1]-a[1])
        tx, ty = (b[0]-a[0])/length, (b[1]-a[1])/length

        def at(t, depth=0):
            return offset(mix(a, b, t), ty*depth, -tx*depth)

        # Louvred crown, folded return, cap and lip. The centre reveal stays dark.
        metal.strip(a, b, CROWN, 193, dark)
        if s != 4:
            for z in (189.1, 190.0, 190.9, 191.8):
                metal.strip(at(0, .07), at(1, .07), z, z+.21, (.30, .38, .43))
            edge.strip(at(0, .09), at(1, .09), 192.52, 193, alu)
        metal.strip(inset(b), inset(a), 189, 193, shadow)
        metal.face([(*a, 193), (*b, 193), (*inset(b), 193), (*inset(a), 193)], alu)
        # Plinth extends below the local datum to cover the southern DEM slope.
        glass.strip(a, b, .48, LOBBY, (.046, .098, .126))
        metal.strip(a, b, -2, .48, dark)
        if s == 4:
            metal.strip(a, b, LOBBY, CROWN, shadow)
            for z in (LOBBY + (f-2)*pitch for f in (2, 8, 16, 25, 37, 40, 43)):
                for p in (a, b):
                    lip = (p[0], p[1]*1.009)
                    u, v = (lip, p) if p == a else (p, lip)
                    metal.strip(u, v, z, z+.81, dark)
            continue

        # Two full-height rows of thin mullions per bay, stronger at joints.
        count = BAYS[s]
        for n in range(count * 2 if count > 1 else 1):
            t = n/(2*count)
            width = .30 if not n else .105
            metal.strip(at(t, .10), at(t+width/length, .10), 0, CROWN,
                        dark if n else (.25, .33, .39))
        if count > 1:
            for h in (3.28, 4.57, 6.88):
                metal.strip(at(0, .11), at(1, .11), h, h+.105, dark)

        # Vary the fins in groups down the south and north elevations. Deep
        # sill returns cast a real shadow at the sky lobby and service levels.
        for floor in range(2, 44):
            z = LOBBY + (floor-2)*pitch
            deep = floor in (2, 8, 16, 25, 37, 40, 43)
            ribbon = s == 5 and (5 <= floor <= 14 or 22 <= floor <= 30)
            thick = .81 if deep or ribbon else .38
            fin = edge if deep or ribbon else metal
            if deep:
                # Scale about the tower to keep the mitres joined at the corners.
                l, r = [(x*1.009, y*1.009) for x, y in (a, b)]
                metal.face([(*a, z), (*b, z), (*r, z), (*l, z)], shadow)
                metal.face([(*l, z+thick), (*r, z+thick), (*b, z+thick), (*a, z+thick)], alu)
                edge.strip(l, r, z, z+thick, alu)
            else:
                fin.strip(a, b, z, z+thick, alu if ribbon else (.36, .44, .48))
            for n in range(count):
                # Lighting uses the game's night factor. Dark rooms and
                # continuous bands remain separate even under the same sky.
                lit = count > 1 and seed.random() < (.29 if 26 <= floor <= 37 else .13)
                finish = rooms if lit else glass
                tint = seed.choice(panes)
                if floor in (8, 25, 40) or (s == 5 and n == 0):
                    finish, tint = glass, shadow
                finish.strip(at(n/count), at((n+1)/count), z+thick, z+pitch, tint)

    # Service penthouses sit below the perimeter screen. Fans are modelled for
    # elevated views without cutting texture holes through the roof.
    for x in (-10, 10):
        metal.slab((x, 2), 15, 21, 189, 191.3, (.33, .35, .36))
        for y in (-4, 2, 8):
            ring = [(x + 2.44*cos(i*pi/8), y + 2.44*sin(i*pi/8)) for i in range(16)]
            for a, b in zip(ring, ring[1:] + ring[:1]):
                metal.strip(a, b, 191.3, 191.78, alu)
            metal.face([(*p, 191.78) for p in ring], shadow)
            for j in range(-2, 3):
                v = y+j*.68
                metal.face([(x-1.97, v, 191.83), (x+1.97, v, 191.83),
                            (x+1.97, v+.14, 191.83), (x-1.97, v+.14, 191.83)], alu)

    # Street entrance. Suspended canopy, lit soffit, brushed-metal portal,
    # flanking doors and a curved revolving-door enclosure facing the river.
    metal.slab((10, -19.1), 18.8, 6.6, 4.55, 4.98, alu)
    metal.slab((10, -19.1), 18.2, 6.4, 4.46, 4.56, dark)
    metal.strip((.6, -22.41), (19.4, -22.41), 4.62, 4.7, dark)
    for i in range(15):
        x = 1.25 + i*1.25
        metal.slab((x, -19.2), .065, 6.25, 4.41, 4.47, (.27, .29, .30))
    for y in (-17.5, -19.5, -21.5):
        edge.slab((10, y), 16.6, .102, 4.4, 4.48, alu)
    for x in (4.1, 7.8, 12.2, 15.9):
        metal.slab((x, -16.28), .42, .56, 0, 4.46, (.41, .36, .29))
    for x in (6, 14):
        glass.slab((x, -16.17), 3.28, .05, .20, 3.3, (.079, .103, .105))
        for d in (-1.61, 0, 1.61):
            metal.slab((x+d, -16.25), .096, .14, .2, 3.3, alu)
        for d in (-.21, .21):
            metal.slab((x+d, -16.39), .046, .08, 1.04, 2.12, alu)
        metal.slab((x, -16.28), 3.35, .26, 3.3, 3.54, alu)
        rooms.strip((x-1.66, -16.19), (x+1.66, -16.19), 3.55, 4.43, window)
    arc = [(10-1.82*cos(i*pi/14), -16.14-1.82*sin(i*pi/14)) for i in range(15)]
    for n, (a, b) in enumerate(zip(arc, arc[1:])):
        glass.strip(a, b, .29, 3.3, shadow if n in (6, 7) else window)
        metal.strip(a, b, 3.3, 3.66, alu)
        metal.strip(a, b, 0, .29, dark)
        if n % 2 == 0:
            metal.slab(a, .085, .085, .29, 3.3, alu)
    metal.face([(*p, 3.66) for p in arc], dark)
    for part in (glass, metal, rooms, edge):
        part.bake()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color="ACTIVE",
                              export_texcoords=False, export_animations=False)


if __name__ == "__main__":
    build()
