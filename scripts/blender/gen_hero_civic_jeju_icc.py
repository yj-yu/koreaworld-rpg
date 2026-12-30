"""ICC Jeju, the original main hall before the second convention centre.
Regenerate the complete model with node scripts/gen-civic-jeju-icc.mjs.
The JS builder provides the roof, annex, dome and connecting gallery.

Visual references only. No imagery, signs, type or logos are embedded.
https://www.iccjeju.co.kr/iccjeju/01.php (building and aerial)
https://en.wikipedia.org/wiki/File:International_Convention_Center_Jeju,_front,_November_2015.jpg
https://en.wikipedia.org/wiki/File:International_Convention_Center_Jeju,_side_view,_November_2015.jpg
The overhang, upper clerestory, sea-facing recess, square punched windows,
paired ribbon windows, side stair and terrace canopy follow those views.
Pane counts describe curtain wall modules, independent of floor count.
Dimensions in metres, retaining the game footprint and height. Setbacks,
glazing, colours, structure, porch ramp and evening lighting are estimates.
"""
from math import cos, hypot, sin, tau
from pathlib import Path
import json
import sys

import bpy


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'


class Skin:
    """One double-sided mesh per draw. Author in local x, height, local z."""
    def __init__(self, name, emission=None):
        self.name = 'civic-jeju-icc_' + name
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
        print(self.name, len(mesh.loop_triangles), 'triangles')


panel = Skin('panel')
glow = Skin('glow', (.6, .55, .43))

WHITE, LIP, FRAME, STEEL = 0xE4E4DC, 0xC2C8CA, 0xACBABA, 0x6B797F
BASALT, INK, GLOW = 0x535252, 0x233035, 0xFFEAC9
STONE, SILL, SAND = 0xA98D74, 0xD1C1A9, 0xBEA489
PT = 9.6
N = 160


def swatch(rgb, gain):
    return sum(max(0, min(255, round(((rgb >> k) & 255)*gain))) << k
               for k in (0, 8, 16))


def fade(a, b):
    return a, a, b, b


def ell(i, h, r=0):
    a = tau*i/N
    return (75 + r)*cos(a), h, (46 + r)*sin(a)


def band(paint, i, low, high, r0, r1, dest=panel):
    # Wound outward from small to large angles. Increasing the radius at
    # constant height forms a soffit, decreasing it makes a ledge.
    dest.face(paint, ell(i+1, low, r0), ell(i, low, r0),
              ell(i, high, r1), ell(i+1, high, r1))


def curtain():
    lo, hi, rows = 3.65, 27.35, 9

    def drift(h):
        return -1.25 * (hi-h) / (hi-lo)

    for i in range(N):
        # The curved soffit projects beyond a recessed band of upper glazing.
        band(fade(0x9FA8AB, 0xE0E2DB), i, 30.67, 31.11, -5.45, 3.98)
        band(WHITE, i, 31.11, 32.0, 3.98, 4)
        band(0xECECE7, i, 32.0, 32.02, 4, 3.2)
        if i % 2 == 0:
            panel.face(0x9FA5A4, ell(i, 30.60, -5.42), ell(i, 31.04, 3.8),
                       ell(i+.037, 31.04, 3.8), ell(i+.037, 30.60, -5.42))
        # Turn the soffit light around the lip. Seen from the approach,
        # the old inset ran entirely behind the white edge of the roof.
        band(0xD9D8CA, i, 31.11, 31.30, 4.006, 4.012, glow)
        # The sea side opens into a straight, shaded service court.
        if 30 <= i < 52:
            panel.face(0x686966, ell(i, 30.67, -5.45), ell(i+1, 30.67, -5.45),
                       (0, 30.67, 0))
            continue
        band(fade(0x4D4E4B, 0x676A68), i, 0, lo, -1.23, -1.23)
        band(0xAEAFAB, i, lo-.22, lo, -.94, -.94)
        band(0xD3CEC3, i, lo, lo, -.94, drift(lo))
        # The highlights move across the curve as long reflections. Keep the
        # illuminated areas grouped into rooms instead of random lit panes.
        for row in range(rows):
            a = lo + (hi-lo)*row/rows
            b = lo + (hi-lo)*(row+1)/rows
            sheen = .97 + .17*sin(i*.30 + row*.37) + .11*cos(i*.13 - row*.29)
            sheen += .035*sin(i*9.1 + row*1.9)
            tone = (0x315660, 0x385860, 0x29474F, 0x2A484E, 0x2C494D,
                    0x2A494E, 0x315760, 0x3D666B, 0x528087)[row]
            # The lobby glows in long runs. Upstairs, recessed fittings sit
            # behind the tops of the panes. A dark lower rail, blind and
            # occasional narrow bay separate the lit rooms after sunset.
            lobby = row in (0, 1) and (i+3) % 27 in range(3, 17)
            upper = ((row == 4 and i % 31 in range(4, 12)) or
                     (row == 7 and (i+6) % 34 in range(1, 9)))
            paint = fade(swatch(tone, sheen*.9), swatch(tone, sheen*1.1))
            # Keep the glass continuous when the thin fittings drop out.
            band(paint, i, a, b, drift(a), drift(b))
            if lobby or upper:
                sill = a + (.94 if row == 0 else .32 if row == 1 else 1.56)
                beam = b - (.30 if i % 5 else .67)
                band(fade(0x435D62, 0x779DA1), i, sill, beam, drift(sill)+.034, drift(beam)+.034, glow)
                if i % 3 != 1:
                    j = i + (.32 if i % 3 else .64)
                    panel.face(FRAME, ell(j-.023, sill, drift(sill)+.077),
                               ell(j-.023, beam, drift(beam)+.077), ell(j+.023, beam, drift(beam)+.077),
                               ell(j+.023, sill, drift(sill)+.077))
            if row:
                band(WHITE, i, a-.068, a+.068, drift(a)+.062, drift(a)+.069)
        panel.face(0xDCE3E0, ell(i-.022, lo, drift(lo)+.116),
                   ell(i-.022, hi, .116), ell(i+.022, hi, .116),
                   ell(i+.022, lo, drift(lo)+.116))
        band(LIP, i, hi, hi+.53, .28, .28)
        band(WHITE, i, hi-.11, hi+.07, .31, .31)
        band(0xB5BDBD, i, hi+.53, hi+.53, .28, -5.45)
        band(0x666E70, i, hi, hi, 0, .28)
        band(fade(0x547C7E, 0x293E44), i, hi+.53, 30.67, -5.45, -5.45)
        band(FRAME, i, 29.9, 29.97, -5.40, -5.40)
        panel.face(FRAME, ell(i-.018, hi+.53, -5.37), ell(i-.018, 30.67, -5.37),
                   ell(i+.018, 30.67, -5.37), ell(i+.018, hi+.53, -5.37))
        if i % 2 == 0:
            j, k = (i, i+1) if i % 4 else (i+1, i)
            panel.face(0x667F81, ell(j+.04, 24.75, -.068), ell(k+.04, 27.23, .04),
                       ell(k-.04, 27.23, .04), ell(j-.04, 24.75, -.068))


def axes(x, z, dx, dz):
    length = hypot(dx, dz)
    tx, tz = dx/length, dz/length

    def at(u, h, d):
        return x + tx*u - tz*d, h, z + tz*u + tx*d

    return at


def facade(f, paint, a, b, lo, hi, depth, dest=panel):
    dest.face(paint, f(a, lo, depth), f(b, lo, depth),
              f(b, hi, depth), f(a, hi, depth))


def slab(f, paint, a, b, h, back, front, dest=panel):
    dest.face(paint, f(a, h, back), f(a, h, front),
              f(b, h, front), f(b, h, back))


def jamb(f, paint, u, lo, hi, back, front):
    panel.face(paint, f(u, lo, back), f(u, lo, front),
               f(u, hi, front), f(u, hi, back))


def pier(f, paint, a, b, lo, hi, back, front, top=None):
    facade(f, paint, a, b, lo, hi, front)
    jamb(f, paint, a, lo, hi, back, front)
    jamb(f, paint, b, lo, hi, front, back)
    if top is not None:
        slab(f, top, a, b, hi, back, front)


# Tangent to Q1 -> Q0 of the existing terrace footprint.
sea = axes(-83.25089853, 39.29691964, 107.01293251, 31.62850416)


def sea_court():
    # Return the glazed arc to a recessed wall, retaining the ellipse above it.
    left = ell(52, 0)
    right = ell(30, 0)
    f = axes(left[0], left[2], right[0]-left[0], right[2]-left[2])
    width = hypot(right[0]-left[0], right[2]-left[2])
    facade(f, fade(0x594B3F, 0x322C29), 0, width, 0, 30.67, -6)
    for i, u in ((52, 0), (30, width)):
        panel.face(SAND, ell(i, 0, -1.25), ell(i, 27.35),
                   f(u, 27.35, -6), f(u, 0, -6))
        panel.face(0x837162, ell(i, 27.35), ell(i, 27.88, .28),
                   f(u, 27.88, -6), f(u, 27.35, -6))
        panel.face(0x434241, ell(i, 27.88, -5.45), ell(i, 30.67, -5.45),
                   f(u, 30.67, -6), f(u, 27.88, -6))
        pier(f, STEEL, u-.5, u+.5, PT, 29.7, -5.6, -.55, FRAME)
    pier(f, 0xA98D75, .2, width-.2, PT, 23.6, -6, -.98, 0x806E5E)
    for j in range(6):
        a = 3.2 + j * 9.9
        facade(f, INK, a, a+7.2, 17.1, 20.35, -.90)
        for k in range(3):
            s = a + k*2.35 + .17
            facade(f, fade(0x304146, 0x496362), s, s+2.16,
                   17.26, 20.16, -.84, glow if j == 3 else panel)
        slab(f, SILL, a-.13, a+7.33, 17.1, -.95, -.54)
    for u in (9.3, 28.2, 47.1):
        pier(f, 0x756A5C, u-.4, u+.4, 23.6, 30.67, -5, -1.6)
    for u in (2.7, 14, 19.2, 35.5, 40.7, 52.8):
        facade(f, 0x364543, u, u+4.6, 24.2, 26, -5.78)
        facade(f, SILL, u, u+4.6, 24.11, 24.22, -5.71)
        facade(f, 0x828989, u+2.22, u+2.36, 24.23, 26, -5.69)
    # Slim metal-clad lift towers and recessed vents above the open colonnade.
    for u in (9.3, 28.2):
        pier(f, 0x9DA5A5, u-1.39, u+1.39, PT, 25.6, -2, 1.39, LIP)
        for j in range(3):
            h = 17.6 + j*2.6
            facade(f, 0x37454A, u-.85, u+.85, h, h+1.45, 1.44)
            slab(f, FRAME, u-.9, u+.9, h, 1.4, 1.66)
        for a in (u-1.25, u+1.08):
            facade(f, WHITE, a, a+.17, 11, 25.5, 1.49)


def podium():
    # Two floors of small punched openings to the left, an open stair well
    # and a taller stone portal in front of the terrace. Negative d is inland.
    f = sea
    end = 111.58911237
    facade(f, BASALT, 0, end, 0, 2.08, .24)
    for a, b in ((0, 3.2), (10.35, 29.5), (106.9, end)):
        pier(f, STONE, a, b, 2.08, 11.74, -.32, .68, SILL)
        for j in range(1, 9):
            h = 2.12 + j*1.06
            facade(f, 0x987F69, a, b, h, h+.033, .727)
        for j in range(round((b-a)/4)):
            u = a + (j+.5)*(b-a)/round((b-a)/4)
            for level, h in enumerate((3.1, 7.8)):
                facade(f, INK, u-1.08, u+1.08, h, h+2.49, .79)
                for k in (-1, 1):
                    facade(f, fade(0x294048, 0x536265), u+.52*k-.45,
                           u+.52*k+.45, h+.13, h+2.39, .84,
                           glow if (j+level*3) % 5 == 1 else panel)
                slab(f, SILL, u-1.17, u+1.17, h, .72, .97)
    facade(f, 0x252624, 3.2, 10.35, 1.86, 11.74, .17)
    pier(f, STONE, 3.2, 10.35, 10.64, 11.74, .12, .68, SILL)
    for k in range(4):
        a, b = (4.5, 9.05) if k % 2 else (9.05, 4.5)
        h = 1.75 + k*2.02
        panel.face(0x918E83, f(a, h-.18, .64), f(b, h+1.84, .64),
                   f(b, h+2.02, .64), f(a, h, .64))
        panel.face(FRAME, f(a, h+.7, .66), f(b, h+2.72, .66),
                   f(b, h+2.8, .66), f(a, h+.78, .66))
        u = b if b > 5 else 3.2
        slab(f, SILL, u, u+1.31, h+2.02, .24, .65)
        facade(f, SILL, u, u+1.31, h+1.85, h+2.02, .65)
    pier(f, 0xADA28E, 29.5, 38.1, 0, 16.98, -7.4, .83, SILL)
    facade(f, 0x564E45, 29.82, 37.78, 13.5, 16.6, .92)
    facade(f, 0x9E9281, 38.1, 29.5, PT, 16.98, -7.4)
    for i in (29.6, 33.6, 37.54):
        pier(f, SILL, i, i+.46, 1.9, 16.85, .84, 1.08)
    slab(f, LIP, 29.15, 38.45, 17.06, -7.8, 1.27)
    facade(f, WHITE, 29.15, 38.45, 16.85, 17.06, 1.27)

    # Thin dark ribbons stay intact at distance. Inset paired glazing,
    # stepped stone surrounds and the shadows under the lintels read close up.
    a, b, count = 38.1, 106.9, 17
    pitch = (b-a)/count
    facade(f, 0x263137, a, b, 1.78, 11.36, .19)
    for h in (2.27, 6.71):
        facade(f, fade(0x1E282B, 0x4B5454), a, b, h-1.64, h, .27)
        facade(f, SILL, a, b, h-.14, h, .91)
        slab(f, SILL, a, b, h, .18, .91)
        facade(f, 0xBFB7A4, a, b, h+2.61, h+2.79, .91)
        slab(f, STEEL, a, b, h+2.61, .91, .18)
        for j in range(count):
            x = a + j*pitch
            pier(f, SILL, x, x+.83, h, h+2.61, .18, .87)
            for k in range(2):
                u = x + .9 + (pitch-.86)*k/2
                on = (h < 6 and j in (4, 5, 6, 11, 12)) or (h > 6 and j in (1, 2, 9))
                facade(f, fade(0x244040, 0x547473), u, u+(pitch-.99)/2,
                       h+.06, h+2.5, .39, glow if on else panel)
            facade(f, 0x99A39C, x+.83, x+pitch, h+1.7, h+1.79, .48)
    for i in range(count*5):
        x = a + i*pitch/5
        for h in (2.23, 6.64, 11.27):
            facade(f, STEEL, x, x+.067, h-1.55, h, .38)
    pier(f, STONE, a, b, 11.22, 11.82, -.4, .75, SILL)
    facade(f, 0x8D8475, b, a, PT, 11.82, -.4)
    # Glazed return and pale sloping parapet at the eastern end of the podium.
    pier(f, 0xB1A796, end-3, end, PT, 15.24, -5, .77, SILL)
    facade(f, 0x928777, end, end-3, PT, 15.24, -5)
    for i in range(4):
        h = 1.84 + i*3.35
        facade(f, fade(0x2F585E, 0x5D8C87), end-2.94, end, h, h+3.27, .97)
        facade(f, WHITE, end-2.99, end, h+3.27, h+3.35, 1.02)
    for u in (end-3.04, end-1.48, end-.07):
        facade(f, WHITE, u, u+.08, 1.7, 15.3, 1.07)
    panel.face(0xB1A796, f(end-7, 11.65, .76), f(end, 11.65, .76),
               f(end, 15.3, .76), f(end-3, 15.3, .76))


def colonnade():
    f = sea
    lo, hi, count = 50, 109, 14
    pitch = (hi-lo)/count
    # Folded canopy with light and dark facets carried by forked posts.
    for i in range(count):
        a, b = lo+i*pitch, lo+(i+1)*pitch
        m = (a+b)*.5
        for u, v, h, k, paint in ((a, m, 13.7, 14.34, 0x677F82),
                                  (m, b, 14.34, 13.7, 0x96ABAB)):
            panel.face(paint, f(u, h, -5.47), f(u, h, .53),
                       f(v, k, .53), f(v, k, -5.47))
            panel.face(LIP, f(u, h-.12, .55), f(v, k-.12, .55),
                       f(v, k, .55), f(u, h, .55))
        pier(f, FRAME, m-.09, m+.09, PT, 13.68, -.89, -.59)
        facade(f, STEEL, m+.09, m-.09, PT, 13.68, -.89)
        for s in (-1, 1):
            panel.face(LIP, f(m-.12, 12.4, -.55), f(m-.12+s*1.86, 13.73, -.55),
                       f(m+.12+s*1.86, 13.73, -.55), f(m+.12, 12.4, -.55))
        slab(f, GLOW, m-.69, m+.69, 13.5, -.73, -1.04, glow)
        facade(f, GLOW, m-.69, m+.69, 13.49, 13.61, -.49, glow)
        slab(f, STEEL, m-1.04, m+1.04, 13.59, -1.24, -.46)
    facade(f, LIP, lo, hi, 13.57, 13.73, .53)
    facade(f, LIP, hi, lo, 13.57, 13.73, -5.47)


def arrival(spec):
    # Origin convention in the existing generator. u runs north and d east
    # from W(14,-43), keeping the entrance within the old stone landing.
    f = axes(65.71514976, 21.90363195, sin(1.01), -cos(1.01))
    entry = spec['landing'] + 1.5
    pier(f, BASALT, 0, 7, 0, entry, -5.55, 8.45, 0xADAA9D)
    pier(f, 0x3D4749, -.05, 7.05, entry, 9.7, -5.55, 1.22)
    for i in range(6):
        u = .26 + i*1.1
        facade(f, fade(0x2D5057, 0x659398), u, u+1.01,
               entry+.17, 8.29, 1.33, glow if 1 <= i < 5 else panel)
        facade(f, 0x6E8A8D, u, u+1.01, 8.4, 9.36, 1.33)
        facade(f, 0xD7E4DF, u, u+1.01, 6.51, 6.66, 1.38)
        facade(f, LIP, u-.06, u, entry, 9.4, 1.40)
        if i in (2, 3):
            p = 3.27 if i == 2 else 3.63
            pier(f, WHITE, p, p+.068, 6.15, 6.95, 1.36, 1.57, WHITE)
    facade(f, WHITE, .14, 6.89, 8.31, 8.41, 1.48)
    for d in (2.2, 6.1, 10.25, 14.55, 18.35):
        slab(f, GLOW, 1.45, 5.55, 9.48, d+.28, d, glow)
        slab(f, FRAME, .36, 6.64, 9.53, d+.36, d-.08)
    for sign, u in ((-1, .12), (1, 6.88)):
        outer = u + sign*.155
        # Landing rails, granite courses and the narrow side lights of the lobby.
        for j in range(5):
            d = 1.36 + j*1.42
            pier(f, FRAME, u-.055, u+.055, entry, entry+1.18, d-.062, d+.062)
            jamb(f, 0x888780, outer, entry-.38, entry, d, d+1.39)
        for h in (.49, .76, 1.23):
            slab(f, WHITE, u-.09, u+.09, entry+h, 1.22, 8.45)
            jamb(f, FRAME, outer, entry+h-.088, entry+h, 1.22, 8.45)
        for d in (-1.27, -.05):
            jamb(f, 0x608285, u+sign*.225, 5.46, 8.97, d, d+1.11)
    # The original porch has a single white slab. Recess the lights at the
    # arrival end and give its leading edge a contrasting metal reveal.
    slab(f, STEEL, .61, 6.9, 9.51, 20.13, 19.8)
    facade(f, STEEL, .61, 6.9, 9.51, 9.67, 20.13)
    facade(f, GLOW, 1.04, 6.42, 9.53, 9.61, 20.18, glow)
    # The forecourt rises eastward and northward. Intersect a gentle planar
    # approach with its contour instead of cutting a stair into the hillside.
    start = spec['start'] - 53.5
    edge = [(-44-z, x-53.5) for x, z in reversed(spec['edge'])]

    def h(d):
        return entry - spec['grade']*max(0, d-start)

    def at(u, d, lift=0):
        return f(u, h(d)+lift, d)

    def strip(a, b, p, q, shade, lift, target=panel):
        target.face(shade, at(a, p, lift), at(a, q, lift),
                    at(b, q, lift), at(b, p, lift))

    for (a, p), (b, q) in zip(edge[:-1], edge[1:]):
        panel.face(0xB2ADA0, at(a, start), at(a, p), at(b, q), at(b, start))
        panel.face(BASALT, f(a, 0, p), f(b, 0, q), at(b, q), at(a, p))
        # Drainage grate follows the chamfered approach.
        for inset, width, lift, paint in ((.34, .207, .015, STEEL), (.30, .043, .027, FRAME),
                                           (.219, .043, .027, FRAME)):
            panel.face(paint, at(a, p-inset, lift), at(a, p-inset+width, lift),
                       at(b, q-inset+width, lift), at(b, q-inset, lift))
        count = max(1, round(hypot(b-a,q-p)/.25))
        for i in range(count):
            u = a + (b-a)*(i+.5)/count
            d = p + (q-p)*(i+.5)/count
            strip(u-.018, u+.018, d-.34, d-.133, FRAME, .038)
    # The long paving joints and the guide strip stop before the drain.
    for j in range(1, 7):
        a = j*1.0
        for (x, p), (y, q) in zip(edge[:-1], edge[1:]):
            if x <= a < y:
                end = p + (q-p)*(a-x)/(y-x)
                strip(a-.015, a+.015, 1.38, start, 0x89877F, .014)
                strip(a-.015, a+.015, start, end-.39, 0x89877F, .014)
    for j in range(1, 12):
        d = 1.25 + j*1.22
        if d < edge[-1][1]-.38:
            strip(.22, 6.78, d-.014, d+.014, 0x89877F, .017)
    for a, b in ((2.05, start), (start, 14.12)):
        strip(3.28, 3.72, a, b, 0xC29544, .024)
        for x in (3.36, 3.49, 3.62):
            strip(x, x+.035, a, b, 0xE8BC68, .036)
    strip(1.52, 5.48, 1.63, 2.05, 0xD3A44D, .026)
    strip(2.77, 4.23, 13.69, 14.09, 0xCCA564, .043)

    for u, last in ((.12, edge[0][1]), (6.88, edge[-1][1])):
        t = 0 if u < 1 else 7
        panel.face(BASALT, f(t, 0, start), f(t, 0, last), at(t, last), at(t, start))
        end = last-.48
        for x in (u-.12, u+.12):
            panel.face(BASALT, at(x, start), at(x, end), at(x, end, .18), at(x, start, .18))
            for y in (.49, .76, 1.23):
                panel.face(FRAME, at(x, start, y-.075), at(x, end, y-.075),
                           at(x, end, y), at(x, start, y))
        for y in (.18, .49, .76, 1.23):
            strip(u-.12, u+.12, start, end, WHITE if y > .2 else SILL, y)
        count = max(1, round((end-start)/1.45))
        for i in range(count+1):
            d = start+(end-start)*i/count
            pier(f, STEEL, u-.052, u+.052, h(d)+.17, h(d)+1.21, d-.051, d+.051)
            facade(f, GLOW, u-.066, u+.066, h(d)+.81, h(d)+1.04, d+.063, glow)
        facade(f, BASALT, u-.12, u+.12, h(end), h(end)+.18, end)


curtain()
sea_court()
podium()
colonnade()
arrival(json.loads(sys.argv[sys.argv.index('--')+2]))
panel.finish()
glow.finish()

file = Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.export_scene.gltf(filepath=str(file), export_yup=True, export_vertex_color='ACTIVE',
                          export_animations=False, export_texcoords=False)
