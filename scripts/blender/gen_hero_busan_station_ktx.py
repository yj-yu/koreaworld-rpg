"""Busan Station KTX. Run node scripts/gen-regional-ktx-stations.mjs.

The rail frame comes from the in-game footprint of OSM way 165346389.
West references, for visual comparison only:
https://en.wikipedia.org/wiki/File:Busan_Station.jpg (plaza, 2023-08-08)
https://commons.wikimedia.org/wiki/File:Korea-Busan_Station,_exterior_to_north-07.jpg
(north along the glazing, 2007-11-22). Neither image is included.

The A frames, folded cornice, black canopy and terraced planting are visible
from the square. Curvatures, spacing, steps, colour and lighting are estimates.
The port and roof details are illustrative, retaining the existing spans.
The upper door bays follow the playable landings, not a measured door plan.
The live ticket-hall entrance is built separately at plaza level by
public/metro/rail-building.js. Its five doorways must remain clear.
No text is baked. The two station names and window grid belong to
busanConcourse in src/surface-highlights.js. Dimensions in metres.
"""
import json
from pathlib import Path
import sys

import bpy


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'


class Skin:
    """One double-sided mesh per draw. Author in rail x, height, longitudinal z."""
    def __init__(self, name, emission=None):
        self.name = 'BusanStationKtx_' + name
        self.emission = emission
        self.xyz, self.colours, self.faces = [], [], []
        self.points = {}

    def face(self, paint, *corners):
        # Keep hard edges but share common points on contiguous strips.
        colours = paint if isinstance(paint, tuple) else (paint,) * len(corners)
        face = []
        for (x, h, z), colour in zip(corners, colours, strict=True):
            vertex = (x, -z, h)  # local west is -X, north along the track is +Y
            key = (vertex, colour)
            if key not in self.points:
                self.points[key] = len(self.xyz)
                self.xyz.append(vertex)
                self.colours.append(colour)
            face.append(self.points[key])
        self.faces.append(face)

    def wall(self, paint, p, q, low, high):
        x, z = p
        u, w = q
        self.face(paint, (x, low, z), (x, high, z), (u, high, w), (u, low, w))

    def lid(self, paint, x, u, h, z, w):
        self.face(paint, (x, h, z), (x, h, w), (u, h, w), (u, h, z))

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.xyz, [], self.faces)
        if mesh.validate():
            raise ValueError('Invalid surface ' + self.name)
        # Share shading along the faceted bow and curved eave, but retain
        # the break in the folded roof, the reveals and every stair nosing.
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=.14)
        colours = mesh.color_attributes.new('Finish', 'BYTE_COLOR', 'POINT')
        for v, rgb in zip(colours.data, self.colours):
            v.color_srgb = tuple(((rgb >> s) & 255) / 255 for s in (16, 8, 0)) + (1,)
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        tree = mat.node_tree
        shader = tree.nodes['Principled BSDF'].inputs
        paint = tree.nodes.new('ShaderNodeVertexColor')
        paint.layer_name = 'Finish'
        tree.links.new(paint.outputs['Color'], shader['Base Color'])
        shader['Metallic'].default_value = .08 if self.emission else .21
        shader['Roughness'].default_value = .34 if self.emission else .32
        if self.emission:
            shader['Emission Color'].default_value = (*self.emission, 1)
            shader['Emission Strength'].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), 'triangles')


panel = Skin('panel')
glow = Skin('glow', (.69, .56, .39))
INK, STEEL, ALLOY = 0x222C36, 0x566472, 0xBCC7CF
TILE, STONE, NAVY = 0xC7C3BA, 0x8A8A85, 0x173E68
LOW, SKY, GLASS = 0x1D384B, 0x406D8A, 0x355D70
LIGHT = 0xFFE6BC
file, data = sys.argv[sys.argv.index('--')+1:]
layout = json.loads(data)
DECK = layout["deck"]


def grad(a, b):
    return a, b, b, a


def bow(z):
    # The game places the two station signs within 8 cm of this curve.
    return -79 + .002 * (z - 18)**2


def crown(z):
    # Preserve the quantization box used by the existing rail-frame shader.
    return 28.07008 - .00062 * (z - 28)**2


def west_hall():
    # An 8 m chord misses the bowed curtain wall by at most 32 mm.
    for a in range(-44, 116, 8):
        b = a + 8
        x, u, h, k = bow(a), bow(b), crown(a), crown(b)

        def band(paint, p, q, skin=panel):
            # Sweep a folded roof section between two successive truss lines.
            def point(v, y, z, profile):
                dx, dy = profile
                return (v + dx if dx is not None else -21, y + dy, z)
            skin.face(paint, point(x, h, a, p), point(x, h, a, q),
                      point(u, k, b, q), point(u, k, b, p))

        band(grad(0xADB6BD, 0xCED0D1), (None, -.26), (-3.85, 0))
        band(grad(0xE3E4DE, 0x85919A), (-3.85, 0), (-4.2, -.46))
        band(0x36424C, (-4.2, -.46), (.72, -.91))
        band(grad(LOW, GLASS), (.72, -.91), (.72, -4.07))
        band(STEEL, (.72, -4.07), (-1.57, -4.14))
        band(NAVY, (-1.57, -4.14), (-1.57, -4.7))
        band(INK, (-1.57, -4.7), (0, -4.88))
        panel.face(grad(LOW, SKY), (x, DECK, a), (x, h-4.88, a),
                   (u, k-4.88, b), (u, DECK, b))

        # Keep steel returns clear of the two station names.
        if a > -44 and min(abs(a+5), abs(a-59)) > 10:
            panel.wall(ALLOY, (x-.13, a-.07), (x-.13, a+.07), DECK, h-4.76)
            panel.wall(STEEL, (x-.13, a+.07), (x+.1, a+.07), DECK, h-4.76)
        # Standing seams run down the slope, with an exposed shadow edge.
        panel.face(STEEL, (x-3.72, h, a), (x-3.72, h, a+.15),
                   (-21, h-.215, a+.15), (-21, h-.215, a))

        # Slightly projecting transoms leave the lettering area unobstructed.
        for y in (12.40, 17.81):
            if min(abs(a+1), abs(a-55)) > 13:
                panel.wall(0x778C99, (x-.10, a), (u-.10, b), y-.067, y+.067)
        band(LIGHT, (-4.19, -.48), (-4.03, -.50), glow)
        panel.face(grad(LOW, SKY), (-21, DECK, a), (-21, h-.26, a),
                   (-21, k-.26, b), (-21, DECK, b))
        if a in (-44, 108):
            panel.wall(STONE, (x, a), (u, b), -4, DECK)

    panel.wall(STEEL, (-21, -44), (-21, 116), -4, DECK)
    panel.wall(ALLOY, (-20.89, -44), (-20.89, 116), DECK-.28, DECK+.26)
    panel.wall(NAVY, (-20.89, -44), (-20.89, 116), 18.4, 19.2)
    glow.wall(LIGHT, (-20.9, 43), (-20.9, 115), 10.73, 10.9)

    def ring(pos, off, dy):
        r, y = bow(pos)+off, crown(pos)+dy
        return [(r+.14, y, pos-.19), (r-.17, y, pos), (r+.14, y, pos+.19)]

    for z in range(-42, 116, 6):
        # A folded V section keeps the bright and dark sides of each
        # brace at oblique angles without a third face behind the fold.
        for s in (-1, 1):
            t = z+s*.85
            foot, head = ring(t, -.92, -4.18), ring(z+s*.12, -2.3, -.50)
            for i, paint in enumerate((0xBAC6C9, 0xD9DCDC)):
                panel.face(paint, foot[i], foot[i+1], head[i+1], head[i])

    # Set the wall back to each landing. A continuous facade would slice
    # through the upper steps and trap the railings behind the parapet.
    stations = (-36, -28.85, -11.15, -4, 4, 12, 20, 28, 36, 39.15, 56.85,
                60, 68, 76, 84, 92, 100, 108)
    for a, b in zip(stations, stations[1:]):
        x, u = bow(a), bow(b)
        step = {-28.85: -80.35, 39.15: -81.1}.get(a)
        left, right = (step, step) if step else (x-6.1, u-6.1)
        panel.wall(grad(STONE, TILE), (left, a), (right, b), -4, DECK)
        panel.face(TILE, (x, DECK, a), (u, DECK, b), (right, DECK, b), (left, DECK, a))
        if step:
            for z in (a, b):
                panel.wall(STONE, (bow(z)-6.1, z), (step, z), -4, DECK)
        else:
            p, q = (left-.07, a), (right-.07, b)
            panel.wall(INK, p, q, 6.77, DECK)
            panel.wall(grad(0x384D59, 0x74898B), p, q, DECK, 8.1)
            panel.wall(INK, p, q, 8.1, 8.22)
            panel.wall(INK, (left-.1, a), (left-.1, a+.12), DECK, 8.15)
    for z in (-36, 108):
        x = bow(z)
        panel.wall(STONE, (x-6.1, z), (x, z), -4, DECK)
    for z in (-44, 116):
        x, h = bow(z), crown(z)
        panel.wall(STONE, (x, z), (-21, z), -4, DECK)
        panel.face(grad(LOW, SKY), (x, DECK, z), (x, h-4.88, z),
                   (-21, h-4.88, z), (-21, DECK, z))
        panel.wall(NAVY, (x, z), (-21, z), h-4.88, h-4.12)
        panel.face(STEEL, (x, h-4.12, z), (x+.72, h-.91, z),
                   (-21, h-.26, z), (-21, h-4.12, z))
        panel.face(ALLOY, (x-3.85, h, z), (x-4.2, h-.46, z),
                   (x+.72, h-.91, z), (-21, h-.26, z))
        # Two shallow ventilation cowls on each of the terminal roof bays.
        edge, inner = (z+1, z+8) if z < 0 else (z-1, z-8)
        for p in (-44, -34):
            top = max(h, crown(inner))+.51
            for v in (p, p+7):
                panel.wall(STEEL, (v, edge), (v, inner), h-.3, top)
            for t in (edge, inner):
                panel.wall(INK, (p, t), (p+7, t), h-.3, top)
            panel.lid(0x8798A0, p, p+7, top, edge, inner)
            for v in (p+2, p+4):
                panel.lid(STEEL, v, v+1, top+.04, edge, inner)
        for i in range(1, 7):
            p = x + (-21-x)*i/7
            side = z + (.04 if z > 0 else -.04)
            panel.wall(ALLOY, (p-.08, side), (p+.08, side), DECK, h-4.88)


def arrival_hall():
    # The underside and every eastward projection clear the track bed by 11 m.
    for x, u, a, b, h in [(-21, 61, -40, 42, 20.55), (61, 87, 10, 19, 17)]:
        # Shallow soffit ribs and light runs over the tracks. Preserve
        # 11 m clearance, including below the port-side link.
        panel.lid(0x64717B, x, u, 11.27, a, b)
        for z in range(a+4, b, 10):
            panel.wall(INK, (x, z), (u, z), 11, 11.27)
            panel.lid(ALLOY, x, u, 11, z, z+.75)
            glow.lid(LIGHT, x+2, u-2, 11.18, z+.92, z+1.14)
        panel.lid(ALLOY, x, u, h, a, b)
        for p, q in [((x, a), (u, a)), ((u, a), (u, b)), ((u, b), (x, b))]:
            panel.wall(INK, p, q, 11, 11.94)
            panel.wall(grad(LOW, SKY), p, q, 11.94, h-.72)
            panel.wall(ALLOY, p, q, h-.72, h)
        for z in (a, b):
            side = z+(.09 if z == b else -.09)
            for p in range(x+6, u, 6):
                panel.wall(STEEL, (p-.16, side), (p+.16, side), 11.94, h-.72)
            glow.wall(LIGHT, (x+.55, side), (u-.55, side), 11.73, 11.87)
    for a in (-37, -17, 3, 23):
        # Raised trapezoidal rooflights over the bridge span.
        section = [(a, 20.55), (a+.58, 21.28), (a+4.47, 21.28), (a+5.05, 20.55)]
        for (z, h), (w, k), col in zip(section, section[1:], [STEEL, GLASS, STEEL]):
            panel.face(col, (-21, h, z), (-21, k, w), (60, k, w), (60, h, z))
        panel.face(STEEL, *((60, h, z) for z, h in section))
        for p in range(-18, 60, 8):
            panel.lid(ALLOY, p-.16, p+.16, 21.32, a+.58, a+4.47)
        glow.wall(LIGHT, (61.07, a), (61.07, a+6), 12.1, 12.32)
    for z in range(-36, 41, 6):
        panel.wall(STEEL, (61.09, z-.16), (61.09, z+.16), 12, 19.83)


def landing_gate(z, door, p, q):
    # A shallow aluminium surround wraps back to the bowed glass at
    # each side. Keep the centre seam behind the player's stopping point.
    x, h = door-.035, DECK+2.68
    for side, edge in ((-1, p), (1, q)):
        t = z+side*3
        panel.wall(STEEL, (x, t), (edge-2.2, t), DECK, 10.53)
        panel.wall(INK, (x, t), (x, t-side*.21), DECK, 10.53)
        panel.wall(ALLOY, (x-.07, t-side*.18), (x-.07, t-side*.23), DECK, h)
        panel.wall(grad(0x223747, 0x6A8B95), (x, t-side*.21), (x, z+side*1.48), DECK, h)
        post = z+side*1.48
        # Narrow lit edges keep the opening clear against the shaded
        # canopy at night. Use the existing lamp batch, no point lights.
        glow.wall(0xCBD1CE, (x-.06, post-.024), (x-.06, post+.024), DECK+.16, h-.09)
        panel.wall(STEEL, (x, post), (x+.18, post), DECK, h)
    panel.wall(grad(0x305065, 0x90B6B7), (x+.18, z-1.48), (x+.18, z+1.48), DECK, h)
    panel.wall(INK, (x+.13, z-.048), (x+.13, z+.048), DECK, h)
    panel.wall(0xBCCDD0, (x+.08, z-1.46), (x+.08, z+1.46), DECK+1.08, DECK+1.21)
    panel.wall(ALLOY, (x-.04, z-2.79), (x-.04, z+2.79), DECK, DECK+.15)
    panel.wall(INK, (x-.05, z-3), (x-.05, z+3), h, 10.55)
    panel.lid(STEEL, x-.28, x+.19, h, z-3, z+3)
    glow.wall(LIGHT, (x-.11, z-2.77), (x-.11, z+2.77), h+.09, h+.27)
    glow.lid(LIGHT, x-1.23, x-.73, 10.39, z-2.42, z+2.42)


def vestibule(z, gate, door):
    # A dark cantilever, tapered spandrel and the inner bank of sliding doors.
    # The fold follows the bow to avoid the outer end disappearing into glass.
    bays = [-23, -17, -11, -5, 1, 7, 13] if z < 0 else [41, 45, 51, 57, 63, 69, 77]
    for a, b in zip(bays, bays[1:]):
        p, q = bow(a), bow(b)
        panel.face(STEEL, (p-7, 11.04, a), (p+.2, 11.04, a),
                   (q+.2, 11.04, b), (q-7, 11.04, b))
        panel.face(INK, (p-7, 10.78, a), (p+.2, 10.44, a),
                   (q+.2, 10.44, b), (q-7, 10.78, b))
        panel.wall(INK, (p-7, a), (q-7, b), 10.78, 11.04)
        glow.wall(LIGHT, (p-7.04, a+.12), (q-7.04, b-.12), 10.83, 10.94)
        if a == gate-3:
            landing_gate(gate, door, p, q)
        else:
            panel.wall(grad(LOW, 0x4D7485), (p-2.2, a), (q-2.2, b), DECK, 10.58)
            glow.wall(LIGHT, (p-2.27, a+.2), (q-2.27, b-.2), 9.95, 10.14)
            for t in range(a, b, 2):
                v = bow(t)-2.27
                panel.wall(0x99A6A8, (v, t-.07), (v, t+.07), DECK, 10.55)
        panel.face(INK, (p-6.92, 10.82, a), (p, 10.55, a),
                   (p, 9.92, a), (p-6.92, 10.69, a))
    for t in (z-18, z+18):
        v = bow(t)
        panel.wall(GLASS, (v-2.2, t), (v, t), DECK, 10.58)
        panel.face(INK, (v-7, 10.78, t), (v-7, 11.04, t),
                   (v+.2, 11.04, t), (v+.2, 10.44, t))


def plaza():
    # Keep the glazing behind the rail vestibule. Its nearest point
    # stays more than 3 m behind the interactive threshold.
    for z in (-4, 17, 71):
        a, b = z-5, z+5
        p, q = bow(a)-6.48, bow(b)-6.48
        panel.wall(grad(0x557481, LOW), (p, a), (q, b), -3, 5.05)
        panel.wall(INK, (p-.06, a), (q-.06, b), 3.45, 3.61)
        panel.wall(ALLOY, (p-.05, a), (q-.05, b), 1.12, 1.2)
        panel.wall(INK, (p-.06, a), (q-.06, b), 4.63, 5.05)
        for j in range(6):
            t, v = a+2*j, p+(q-p)*j/5-.08
            panel.wall(INK, (v, t-.09), (v, t+.09), -3, 4.79)
        for t, v in ((a, p), (b, q)):
            panel.wall(INK, (v, t), (v+1, t), -3, 5.05)
        glow.wall(LIGHT, (p-.1, a), (q-.1, b), 4.66, 4.79)
        panel.face(STEEL, (p-.47, 5.05, a), (p+1, 5.05, a),
                   (q+1, 5.05, b), (q-.47, 5.05, b))
    # Dark fascia over the central rear pane and two pale reveals.
    # Keep the moving glass, ticket signs and the low street canopy clear.
    panel.wall(grad(INK, STEEL), (-85.72, 10), (-85.72, 24), 5.03, 6.32)
    panel.wall(INK, (-85.74, 10), (-85.74, 24), 5.03, 5.19)
    panel.lid(STEEL, -85.72, -84.72, 6.32, 10, 24)
    for t in (10, 24):
        panel.wall(INK, (-85.72, t), (-84.72, t), 5.03, 6.32)
    # Dark upright housing between landing and glass. No fabricated lettering.
    panel.wall(0x252D37, (-85.5, 27), (-85.5, 32), -4, 22.25)
    for a in (27, 32):
        panel.wall(INK, (-85.5, a), (-79, a), -4, 22.25)
        side = a + (.05 if a > 30 else -.05)
        panel.wall(GLASS, (-85.24, side), (-84.06, side), .4, 21.9)
    panel.lid(STEEL, -85.5, -79, 22.25, 27, 32)
    panel.wall(grad(0x1F2731, 0x323C46), (-85.54, 27.15), (-85.54, 31.85), 3.18, 22)
    panel.wall(STEEL, (-85.56, 27.12), (-85.56, 31.88), 21.86, 22.06)
    for t in (27.04, 31.88):
        panel.wall(STEEL, (-85.58, t), (-85.58, t+.08), 3.18, 21.86)
    panel.wall(0x111923, (-85.59, 28.64), (-85.59, 30.36), -.4, 2.8)
    panel.wall(STEEL, (-85.62, 29.46), (-85.62, 29.54), -.4, 2.8)


def stair(z, heel, top):
    # Both stair footprints stay inside the existing plaza collision rectangles.
    # The lower riser meets the paving. A darker foot to each riser keeps
    # the steps distinct when the treads disappear above the eye line.
    rise = DECK/32
    run = (top-heel-.45)/32
    a, b = z-4.88, z+4.88
    for i in range(32):
        x = heel+run*i+(.45 if i > 15 else 0)
        y = x+run+(.45 if i == 15 else 0)
        panel.wall(grad(0x53585C, 0xB9B8B1), (x, a), (x, b), rise*i if i else -3, rise*(i+1))
        panel.lid(TILE, x, y, rise*(i+1), a, b)
        if i == 15 or i == 31:
            panel.lid(0xCCAF74, x+.04, x+.18, rise*(i+1)+.023, a+.26, b-.26)
        if i == 31:
            # A recessed light at the landing edge remains visible from
            # below, where the threshold itself is hidden by the steps.
            glow.wall(0xDFD8C8, (x-.03, z-1.07), (x-.03, z+1.07), DECK-.096, DECK-.044)
    for s in (-1, 1):
        # Keep handrail posts inset from the planter cheeks.
        t = z+s*4.64
        for j in range(7):
            x, h = heel+(top-heel)*j/6, DECK*j/6
            panel.wall(INK, (x, t), (x+.09, t), h-.3, h+1.13)
            panel.wall(STEEL, (x, t), (x, t+s*.105), h-.3, h+1.13)
        panel.face(INK, (heel, 1.06, t), (heel, 1.17, t),
                   (top, DECK+1.17, t), (top, DECK+1.06, t))
        panel.face(ALLOY, (heel, 1.17, t), (heel, 1.17, t+s*.105),
                   (top, DECK+1.17, t+s*.105), (top, DECK+1.17, t))
        panel.face(STEEL, (heel, .58, t), (heel, .64, t),
                   (top, DECK+.64, t), (top, DECK+.58, t))
        t = z+s*4.88
        outer = z+s*8.85
        for j in range(5):
            x, y = heel+(top-heel)*j/5, heel+(top-heel)*(j+1)/5
            h = DECK*(j+1)/5
            panel.wall(grad(0x8C8981, TILE), (x, t), (x, outer), h-DECK/5 if j else -3, h-.36)
            if j:
                glow.wall(LIGHT, (x-.036, t+s*.14), (x-.036, t+s*.88),
                          h-.68, h-.55)
            panel.wall(STONE, (x, outer), (y, outer), -3, h+.13)
            panel.wall(STONE, (x, t), (y, t), -3, h+.13)
            panel.lid(TILE, x, y, h-.36, t, outer)
            panel.wall(grad(0x203720, 0x677947), (x+.2, t), (x+.2, outer), h-.36, h+.13)
            panel.lid(0x788D48, x+.2, y, h+.13, t, outer)


west_hall()
arrival_hall()
for centre, (gate, _, _, door) in zip((-5, 59), layout["stairs"], strict=True):
    vestibule(centre, gate, door)
plaza()
for z, heel, top, _door in layout["stairs"]:
    stair(z, heel, top)
panel.finish()
glow.finish()

file = Path(file).resolve()
bpy.ops.export_scene.gltf(filepath=str(file), export_yup=True, export_vertex_color='ACTIVE',
                          export_animations=False, export_texcoords=False)
