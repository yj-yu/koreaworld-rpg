"""Changwon Bus Terminal. Run node scripts/gen-changwon-details.mjs terminal-changwon.

Reference for the avenue side, viewed only: 2015-04-09
https://commons.wikimedia.org/wiki/File:Changwon_Bus_Terminal.JPG
The sloping end panels, round glass towers and translucent lanterns, blue
screen crossed by louvres, silver name band and open roof truss follow that
view. The Node generator keeps the mapped flared outline, 34 degree axis,
name lettering, platform positions, island spacing, benches and columns.
Dimensions, glazing divisions, steps, framing and lights are estimates.
All measurements below are in metres. No images, fonts or logos are loaded.
"""
from math import cos, sin, tau
import json
from pathlib import Path
import sys

import bpy


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'


class Skin:
    """A material and distance group in the local terminal frame."""
    def __init__(self, name, emission=None):
        self.name = 'terminal-changwon_' + name
        self.emission = emission
        self.xyz, self.colours, self.faces = [], [], []
        self.points = {}

    def face(self, paint, *corners):
        # Keep hard edges but share common points on contiguous strips.
        colours = paint if isinstance(paint, tuple) else (paint,) * len(corners)
        face = []
        for (x, h, z), colour in zip(corners, colours, strict=True):
            vertex = (x, -z, h)
            key = (vertex, colour)
            if key not in self.points:
                self.points[key] = len(self.xyz)
                self.xyz.append(vertex)
                self.colours.append(colour)
            face.append(self.points[key])
        self.faces.append(face)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.xyz, [], self.faces)
        if mesh.validate():
            raise ValueError('Invalid surface ' + self.name)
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

        # Share the same exporter as the other Changwon assets. Send only
        # split triangle corners with linear paint, in the game's Y-up frame.
        mesh.calc_loop_triangles()
        pos, norm, rgb, index = [], [], [], []
        points = {}
        for tri in mesh.loop_triangles:
            nx, ny, nz = tri.normal
            for v in tri.vertices:
                key = (v, nx, ny, nz)
                if key not in points:
                    points[key] = len(pos)//3
                    x, y, z = mesh.vertices[v].co
                    pos.extend((x, z, -y))
                    norm.extend((nx, nz, -ny))
                    rgb.extend(colours.data[v].color[:3])
                index.append(points[key])
        print(self.name, len(index)//3, 'triangles')
        return pos, norm, rgb, index


wall = Skin('wall')
trim = Skin('trim')
light = Skin('light', (1, .95, .84))
pin = Skin('pin', (1, .95, .84))
STONE, PEARL, ALLOY, RIM = 0xB6B8B7, 0xD6D9D5, 0xA1A9A9, 0x737F83
BLACK, STEEL, NAVY, TEAL = 0x1A272D, 0x444F55, 0x11344A, 0x285475
MILK, GOLD = 0xD6D6C1, 0xC9A04B
F, DECK = 7.4, .35


def fade(a, b):
    return a, a, b, b


def tone(rgb, k):
    return sum(max(0, min(255, round(((rgb >> shift) & 255)*k))) << shift
               for shift in (0, 8, 16))


def pane(mat, color, a, b, y, h, z):
    mat.face(color, (a, y, z), (b, y, z), (b, h, z), (a, h, z))


def top(mat, color, a, b, h, z, w):
    mat.face(color, (a, h, z), (a, h, w), (b, h, w), (b, h, z))


def side(mat, color, x, y, h, z, w):
    mat.face(color, (x, y, z), (x, y, w), (x, h, w), (x, h, z))


def ledge(mat, color, a, b, y, h, z, w, bottom=True):
    pane(mat, color, a, b, y, h, w)
    side(mat, color, a, y, h, z, w)
    side(mat, color, b, y, h, w, z)
    top(mat, color, a, b, h, z, w)
    if bottom:
        top(mat, color, a, b, y, w, z)


def frame():
    # Columns below the skin retain all nine existing collision centres.
    # A deep arcade screens the two pairs of sliding doors.
    pane(wall, RIM, -27, 31, -7, DECK, F)
    pane(wall, fade(0x3D4C50, 0x192227), -27, 31, DECK, 3.14, F)
    for j in range(9):
        x = -18 + 5*j
        for k in range(10):
            a, b = k*tau/10, (k+1)*tau/10
            p = (x+.3*cos(a), 8.9+.3*sin(a))
            q = (x+.3*cos(b), 8.9+.3*sin(b))
            wall.face(fade(0xACA99E, ALLOY), (p[0], DECK, p[1]), (p[0], 3.12, p[1]),
                      (q[0], 3.12, q[1]), (q[0], DECK, q[1]))
    for j in range(12):
        x = -25.5 + 5*j
        if j in (5, 6):
            continue
        for k in range(3):
            a = x - 2.39 + k*1.63
            pane(wall, fade(0x233C43, 0x45616A), a, a+1.52, .61, 2.64, F+.08)
            pane(trim, RIM, a, a+1.52, 1.4, 1.47, F+.15)
        pane(light if j % 3 == 0 else wall, 0x989A88, x-2.36, x+2.36,
             2.72, 2.98, F+.08)
    for x in (-.5, 4.5):
        pane(wall, BLACK, x-2.32, x+2.32, DECK, 3.1, F+.1)
        for k in range(4):
            a = x-2.19+k*1.105
            pane(light if k in (1, 2) else wall, fade(0x334F57, 0x6F8589),
                 a, a+1.03, DECK+.09, 2.69, F+.15)
            pane(trim, ALLOY, a-.055, a, DECK, 2.71, F+.245)
            pane(trim, 0xCECDBB, a, a+1.03, 1.44, 1.57, F+.255)
        for u in (x-.14, x+.14):
            ledge(trim, PEARL, u-.025, u+.025, 1.18, 1.92, F+.15, F+.31)
        ledge(wall, STEEL, x-2.31, x+2.31, 2.7, 2.96, F+.14, F+.43)
        pane(pin, MILK, x-.49, x+.49, 2.76, 2.83, F+.46)
    # White cantilever with a thin metallic return and a recessed, lit soffit.
    ledge(wall, PEARL, -5.1, 9.1, 3.5, 3.92, 9.26, 12.99)
    pane(trim, RIM, -5.1, 9.1, 3.46, 3.52, 13.02)
    for k in range(1, 13):
        x = -5.1 + k*14.2/13
        pane(trim, RIM, x-.012, x+.012, 3.53, 3.91, 13.025)
    for x in (-4.6, 8.6):
        ledge(wall, ALLOY, x-.17, x+.17, DECK, 3.5, 12.12, 12.47)
        pane(wall, RIM, x+.17, x-.17, DECK, 3.5, 12.12)
    for x in (-3.2, -.6, 2, 4.6, 7.2):
        top(light, MILK, x-.76, x+.76, 3.445, 12.21, 11.94)
        top(light, MILK, x-.68, x+.68, 3.028, 8.51, 8.3)


def glass():
    # The silver band with the public name, a deep reveal, and blue glazing.
    ledge(wall, STONE, -19.75, 23.75, 3.1, 12.42, F, 9.62)
    pane(wall, 0xBCC4C5, -19.75, 23.75, 10.34, 12.42, 9.665)
    for j in range(1, 15):
        x = -19.75 + j*43.5/15
        pane(trim, 0x969D9E, x-.014, x+.014, 3.11, 12.41, 9.692)
    for y in (3.57, 10.68, 11.68):
        pane(trim, 0x92989A, -19.73, 23.73, y, y+.031, 9.71)
    left, right = -17.8, 21.8
    pane(wall, BLACK, left-.1, right+.1, 4.0, 10.29, 9.76)
    ledge(wall, ALLOY, left-.19, right+.19, 3.9, 4.09, 9.64, 10.08)
    ledge(wall, PEARL, left-.17, right+.17, 10.23, 10.44, 9.64, 10.05)
    # Near-vertical reflections with a dark lower band. The outer horizontal
    # shades taper back from the centre, leaving the blue panes readable.
    count, dy = 26, .51
    for j in range(count):
        a, b = left + (right-left)*j/count, left + (right-left)*(j+1)/count
        for k in range(6):
            h = 4.09+2*k*dy
            color = (0x0D2F47, 0x124968, 0x135477, 0x155D83, 0x195E83, 0x226286)[k]
            angle = 1 + .085*sin(1.17*j+.43*k) + .07*cos(j*.69-k*.09)
            if j in (0, 1, 8, 17, 23) and k < 3:
                angle *= .74
            pane(wall, fade(tone(color, angle*.87), tone(color, angle*1.11)),
                 a, b, h, h+2*dy, 9.825)
            pane(trim, BLACK, a, b, h+dy-.016, h+dy+.016, 9.893)
            pane(trim, BLACK, a, b, h+2*dy-.016, h+2*dy+.016, 9.893)
        pane(trim, BLACK, a-.021, a+.021, 4.08, 10.25, 9.896)
        if j in (1, 5, 8, 11, 13, 14, 19, 21):
            y = 8.23
            pane(wall, BLACK, a+.04, b-.04, y, y+.32, 9.91)
            trim.face(0x385A6B, (a+.056, y+.03, 10.08), (b-.056, y+.03, 10.08),
                      (b-.056, y+.3, 9.93), (a+.056, y+.3, 9.93))
            pane(pin if j % 2 else trim, ALLOY, a+.1, b-.1, y, y+.047, 10.1)
    # Indirect sill light below the aluminium blades. Interrupted where
    # the entrance canopy meets the facade.
    for a, b in ((-17.8, -5.12), (9.12, 21.8)):
        pane(pin, 0xA1B1B5, a, b, 3.913, 3.986, 10.119)
    for i in range(13):
        h = 4.12 + dy*i
        n = 10.25 + (12-i)*.33
        spans = ((left, right),) if i in (0, 10, 11, 12) else (
            (left, left+n), (right-n, right))
        for a, b in spans:
            mat = wall if i in (0, 3, 6, 9, 10, 12) else trim
            pane(mat, ALLOY, a, b, h-.033, h+.033, 10.16)
            top(trim, 0x879399, a, b, h+.033, 9.84, 10.16)


def lantern(x):
    # Glazed round ends, silver collar and a narrower glass-block lantern.
    n = 20

    def p(i, r, h):
        return x+r*cos(i*tau/n), h, 7.94+r*sin(i*tau/n)

    def strip(mat, color, i, h, k, r, s):
        mat.face(color, p(i+1, r, h), p(i, r, h), p(i, s, k), p(i+1, s, k))

    for i in range(n):
        if i < n//2:
            # Front half only where the tower adjoins the end wall.
            strip(wall, 0x777E80, i, 3.12, 3.26, 1.98, 2.47)
            strip(wall, RIM, i, 3.26, 3.53, 2.47, 2.47)
            c = tone(0x14486B, .87+.38*sin(i*1.10))
            strip(wall, fade(tone(c, .54), tone(c, 1.22)), i, 3.53, 10.31, 2.41, 2.41)
            for h in (4.76, 6.02, 7.28, 8.54, 9.8):
                strip(trim, ALLOY, i, h, h+.058, 2.46, 2.46)
            trim.face(BLACK, p(i, 2.44, 3.53), p(i, 2.44, 10.31),
                      p(i+.045, 2.44, 10.31), p(i+.045, 2.44, 3.53))
            strip(wall, RIM, i, 10.31, 10.42, 2.41, 2.54)
            strip(wall, fade(0x999FA0, STONE), i, 10.42, 11.51, 2.54, 2.54)
            strip(wall, PEARL, i, 11.51, 11.72, 2.54, 1.57)
        strip(wall, fade(0x819597, 0x546A72), i, 11.6, 13.14, 1.57, 1.57)
        strip(wall, STEEL, i, 13.14, 13.36, 1.7, 1.7)
        strip(light, 0xA9B7AE, i, 13.07, 13.14, 1.58, 1.7)
        wall.face(RIM, p(i+1, 1.7, 13.36), p(i, 1.7, 13.36), p(i, 0, 13.36))
        trim.face(ALLOY, p(i, 1.595, 11.6), p(i, 1.595, 13.14),
                  p(i+.08, 1.595, 13.14), p(i+.08, 1.595, 11.6))
        for h in (11.94, 12.24, 12.54, 12.84):
            strip(trim, ALLOY, i, h, h+.03, 1.59, 1.59)
    if x < 0:
        # A slender aerial is the high point seen in the reference.
        pane(wall, STEEL, x-.048, x+.048, 13.34, 18.135, 7.94)
        side(wall, RIM, x, 13.34, 18.135, 7.89, 7.99)


def end_wings():
    for sign in (-1, 1):
        x = 2 + sign*29
        lip = x+sign*1.25
        mid = 2 + sign*21.67
        wall.face(STONE, (mid, 3.12, 8.1), (x, 3.12, 8.1),
                  (lip, 11.71, 8.1), (mid, 11.71, 8.1))
        wall.face(ALLOY, (x, 3.12, 8.1), (x, 3.12, 2.3),
                  (lip, 11.71, 2.3), (lip, 11.71, 8.1))
        wall.face(RIM, (x, 3.12, 2.3), (lip, 11.71, 2.3), (x, 11.71, 2.3))
        top(wall, PEARL, mid, lip, 11.71, 2.3, 8.1)
        top(wall, RIM, mid, x, 3.12, 8.1, F)
        for k in range(1, 6):
            h = 3.12 + k*1.405
            pane(trim, 0x949FA3, mid, x+sign*.195*k, h, h+.03, 8.16)
        for dx in (25, 27.7):
            u = 2+sign*dx
            pane(trim, 0x959E9E, u-.018, u+.018, 3.12, 11.6, 8.18)
        u = x + sign*.06
        pane(wall, STEEL, u-.56, u+.56, 9.36, 10.8, 8.22)
        pane(trim, 0x6E777A, u-.48, u+.48, 9.44, 10.71, 8.255)
        ledge(trim, PEARL, u-.61, u+.61, 9.27, 9.36, 8.1, 8.42)
        lantern(2+sign*23.75)


def truss():
    # A dark slot under a projected metal blade is crossed by eight spans.
    pane(wall, 0x253137, -19.75, 23.75, 11.6, 13.88, 7.06)
    for i in range(8):
        x = -19.6 + i*5.4
        for a, b in ((x, x+2.7), (x+5.4, x+2.7)):
            for z in (9.91, 10.09):
                wall.face(0x79888A, (a-.142, 12.36, z), (a+.142, 12.36, z),
                          (b+.142, 13.96, z), (b-.142, 13.96, z))
            for k in (-.142, .142):
                trim.face(STEEL, (a+k, 12.36, 9.91), (a+k, 12.36, 10.09),
                          (b+k, 13.96, 10.09), (b+k, 13.96, 9.91))
        ledge(wall, RIM, x-.09, x+.09, 12.3, 13.86, 8.42, 10.01)
        ledge(trim, STEEL, x+2.34, x+3.06, 12.55, 13.86, 7.05, 8.95)
        pane(pin, MILK, x+2.38, x+3.02, 13.32, 13.42, 9.04)
    ledge(wall, RIM, -19.75, 23.75, 12.31, 12.47, 9.48, 10.2)
    pane(trim, ALLOY, -19.8, 23.8, 13.82, 13.91, 11.23)
    # Three unbranded floodlights aimed at the public name.
    for x in (-7.12, 2, 11.12):
        ledge(trim, STEEL, x-.26, x+.26, 12.49, 12.73, 9.57, 9.95)
        pane(pin, MILK, x-.19, x+.19, 12.53, 12.65, 9.99)


def plaza():
    # The game places this GLB .67 m above the terrain. The terrace at .35 m
    # therefore needs six .17 m rises to meet nominal ground, not two.
    for i in range(6):
        z = 12.4+i*.36
        h = DECK-.17*i
        if i:
            pane(wall, 0x918E85, -20, 24, h-.17, h, z)
        top(wall, 0xC3C0B6, -20, 24, h-.17, z, z+.36)
        side(wall, RIM, -20, -2, h-.17, z, z+.36)
        side(wall, RIM, 24, -2, h-.17, z+.36, z)
        top(trim, 0x999488, -20, 24, h-.15, z+.29, z+.35)
        for x in (-17.5, -9.7, 13.7, 21.5):
            pane(pin, MILK, x-.42, x+.42, h-.12, h-.05, z+.04)
    pane(wall, RIM, -20, 24, -2, -.67, 14.56)
    for x in (-.5, 4.5):
        top(trim, GOLD, x-1.65, x+1.65, .391, 11.93, 12.27)
        top(trim, GOLD, x-.15, x+.15, .391, 7.81, 11.93)
        for j in range(6):
            top(trim, 0xA58244, x-.035, x+.035, .402, 7.87+j*.67, 8.45+j*.67)


def boarding(bays):
    # Preserve space between boarding islands, benches and the back doors.
    # Paired doors, overhead stringers and a ribbed soffit stay within the
    # original platform. A sloped end to each island meets the bus apron.
    # Adjust the four nearest islands so the nine retained roof columns
    # sit outside their clear path. The sign support sits on the left edge.
    for x in bays:
        for k in (-.80, .80):
            wall.face(0x8C887F, (x+k, -2, -25), (x+k, -.48, -25),
                      (x+k, .3, -17.4), (x+k, -2, -17.4))
        wall.face(0xB9B5AA, (x-.8, -.48, -25), (x-.8, .3, -17.4),
                  (x+.8, .3, -17.4), (x+.8, -.48, -25))
        pane(wall, RIM, x+.8, x-.8, -2, -.48, -25)
        for k in (-.76, .67):
            trim.face(GOLD, (x+k, -.46, -25), (x+k, .32, -17.4),
                      (x+k+.09, .32, -17.4), (x+k+.09, -.46, -25))
        # A blue frame with a light strip, no speculative route numbers.
        ledge(wall, ALLOY, x-.8, x-.69, .20, 3.93, -17.47, -17.28)
        pane(wall, RIM, x-.69, x-.8, .2, 3.93, -17.47)
        ledge(wall, TEAL, x-.78, x+.57, 3.08, 3.94, -17.45, -17.22)
        pane(wall, TEAL, x+.57, x-.78, 3.08, 3.94, -17.45)
        for a, b, z in ((x-.59, x+.36, -17.17), (x+.36, x-.59, -17.5)):
            pane(trim, 0x90AAAC, a, b, 3.22, 3.74, z)
        pane(trim, STEEL, x+.53, x-.53, 3.88, 3.97, -17.5)
        pane(pin, MILK, x+.35, x-.35, 3.81, 3.88, -17.51)
        # Drain joint and safety stripe at the low end of each slope.
        for d in (.22, .35, .48):
            y = -.45 + d*.78/7.6
            trim.face(RIM, (x-.64, y, d-25), (x-.64, y+.006, d-24.944),
                      (x+.64, y+.006, d-24.944), (x+.64, y, d-25))
    for a, b in zip(bays[:-1], bays[1:]):
        u, v = a+1.05, b-1.05
        for x in (u, v):
            ledge(trim, STEEL, x-.038, x+.038, DECK, 1.38, -17.32, -17.22)
        for h, color in ((.74, RIM), (1.30, GOLD)):
            pane(trim, color, v, u, h, h+.072, -17.34)
            top(trim, color, u, v, h+.072, -17.34, -17.21)
        m = (a+b)/2
        # The benches face the buses. The walking strip stays open behind
        # the warning band, between the benches and the gate rails.
        pane(trim, TEAL, m+1.12, m-1.12, .9, 1.3, -12.35)
        top(trim, ALLOY, m-1.12, m+1.12, 1.32, -12.44, -12.31)
        for x in (m-.94, m+.94):
            side(trim, STEEL, x, .72, 1.28, -12.46, -12.33)
        top(pin, MILK, m-1.07, m+1.07, 10.24, -15.11, -15.42)
        ledge(trim, STEEL, m-1.16, m+1.16, 10.29, 10.40, -15.47, -15.04)
    for i in range(9):
        x = -34+9.4*i
        # Long ceiling ribs run across the existing trident supports.
        for k in (-.135, .135):
            trim.face(RIM, (x+k, 9.67, -21.58), (x+k, 9.85, -21.58),
                      (x+k, 10.93, -11), (x+k, 10.75, -11))
        trim.face(ALLOY, (x-.135, 9.67, -21.58), (x+.135, 9.67, -21.58),
                  (x+.135, 10.75, -11), (x-.135, 10.75, -11))
        for y in (.64, .98, 1.32):
            pane(trim, GOLD, x+.32, x-.32, y, y+.14, -18.235)
    pane(wall, ALLOY, 41.4, -34.3, 9.64, 10.02, -18.26)
    for x in bays[2:11:2]:
        pane(wall, BLACK, x+1.83, x-1.83, DECK, 3.38, -11.29)
        for k in (-1, 1):
            u = x+k*.85
            pane(light if x in (-9.1, 15.3) else wall, fade(0x315362, 0x608187),
                 u+.79, u-.79, .44, 3.14, -11.35)
            pane(trim, PEARL, u+.79, u-.79, 1.38, 1.49, -11.384)
            pane(trim, ALLOY, x+.12*k+.04, x+.12*k-.04, 1.2, 1.86, -11.411)
        pane(wall, ALLOY, x+1.83, x-1.83, 3.2, 3.39, -11.45)
        top(light, MILK, x-1.31, x+1.31, 3.17, -11.35, -11.62)
        top(trim, GOLD, x-.18, x+.18, .395, -16.52, -11.46)
        top(trim, GOLD, x-1.47, x+1.47, .397, -12.05, -11.68)
    # Two visible courses give the retaining wall a continuous edge.
    pane(trim, RIM, 43, -36, -.37, -.30, -17.44)
    pane(trim, ALLOY, 43, -36, .152, .226, -17.44)


frame()
glass()
end_wings()
truss()
plaza()
dest, centres = sys.argv[sys.argv.index('--')+1:]
boarding(json.loads(centres))
dest = Path(dest)
with dest.open('w', encoding='utf8') as out:
    json.dump([mat.finish() for mat in (wall, trim, light, pin)], out,
              separators=(',', ':'), allow_nan=False)
