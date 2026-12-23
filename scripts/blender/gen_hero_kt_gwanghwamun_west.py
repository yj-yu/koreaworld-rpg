"""KT Gwanghwamun Building West, the renewed facade facing the square.

The ten wall runs, origin, 69.3 m roof and 1.35 m coping follow c_-1_-2.bin,
building 93, and its existing colour override. No footprint, roof or entrance
is replaced. Two square-facing media panels and the south return, pale fins,
golden lobby, deep upper glazing and open parapet follow these visual refs:
https://www.ktestate.com/business/office.asp (KT Gwanghwamun WEST)
https://www.ktestate.com/resources/img/main/renewal/hero_img05_1920.jpg

The west view suggests 14 major bays, with the screens occupying about
5 bays either side of 4 glazed bays. Dimensions within that grid, the
other elevations, material colours and office lights are estimates. Both
scenes on the screens are original, procedural landscapes. No imported
imagery, signs, logos or extra collision.

Aerial imagery (Esri World Imagery, looked at only, nothing copied) shows
the east side as closely spaced pale blades with one dark recess in each of
14 bays, running up to a zone of unbroken blades below the roof, and the
south end as plain dark green glass. The raised eaves over the two screens
are described by Segye Ilbo (2026-11-24) and Asia Business Daily
(2025-09-09). Blade spacing and depth, floor heights, the curve of the eaves
(kept within 0.6 m of the wall) and the whole north end are estimates.
Pass -- <path.glb> to export elsewhere. Run from the repository root:

blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/gen_hero_kt_gwanghwamun_west.py
node scripts/compress-heroes.mjs public/models/heroes/kt-gwanghwamun-west.glb
node scripts/watermark-assets.mjs --file public/models/heroes/kt-gwanghwamun-west.glb
"""
from math import hypot
from pathlib import Path
from random import Random
import sys

import bpy
import numpy as np
from mathutils import Vector


# Follow the occupied walls clockwise as seen from inside. Local +Y is up.
CENTRE = (-11.55, -628.27)
OUTLINE = [(-31.5, -669.5), (-30.3, -586.6), (-26.3, -582.7), (-8.8, -582.9),
           (3.2, -583.2), (7., -586.9), (5.7, -670.2), (1.9, -673.7),
           (-8.8, -673.6), (-27.6, -673.4)]
BAYS = [14, 1, 3, 2, 1, 14, 1, 2, 3, 1]
WIDTH, HEIGHT = 256, 128
PLAIN = (252 / WIDTH, .5)
SILL, STEP = 10.8, 4.08
ATTIC = SILL + 14 * STEP
ROOF = 70.65
GLASS = .13      # face of the panes, behind every band and blade
SLOTS = 11        # floors with a dark recess in each bay on the east side


def art_grid():
    # Six samples in each direction keep the artwork smooth on a small atlas.
    y, x = np.mgrid[:42*6, :62*6]
    return (x+.5)/(62*6), (y+.5)/(42*6)


def blue_hour():
    """Cobalt water, gilt ribbons and a glint of late light on the Han."""
    x, y = art_grid()
    wave = np.sin
    rgb = np.zeros((*y.shape, 3))
    rgb[:] = np.stack([11+14*y, 34+43*y, 79+32*y], axis=-1)
    for i, col in enumerate([[30, 119, 146], [53, 178, 183], [146, 222, 185],
                             [42, 113, 155], [17, 62, 110], [13, 33, 74]]):
        crest = .79 - .12*i + .16*wave(4.2*x+.83*i-.5) - .12*x
        crest += .033*wave(11*x+1.15*i)
        edge = crest-y
        b = edge >= 0
        rgb[b] = col
        rgb[b] *= .72 + .46*np.exp(-12*edge[b, None])
        if i in (1, 4):
            rgb[(edge > .026) & (edge < .043)] = [249, 197, 117]
    # Two folds of gold leaf, brighter where the ribbon turns in the light.
    for i, offset in enumerate((.04, -.08)):
        u = x-.24*i
        line = .72 - .25 * np.cos(4.7*u+.1) + offset + .04*wave(11*u)
        t = .5 + .5*wave(5.6*u+.2)
        width = .007 + (.028-.008*i)*(1-t)
        metal = np.stack([221 + 32*t, 129+90*t, 58+62*t], axis=-1)
        mask = abs(y-line) < width
        rgb[mask] = metal[mask]
        rgb[abs(y-line-width) < .006] = [255, 238, 171]
    return rgb


def sunset():
    """An apricot sun behind ridges receding into haze."""
    u, y = art_grid()
    sin = np.sin
    sky, horizon = [73, 48, 112], [255, 126, 58]
    bands = [[226, 81, 71], [148, 55, 97], [55, 53, 100], [24, 34, 67]]
    sun = [255, 234, 169]
    a = np.clip(1.8 * (y - .4), 0, 1)[..., None]
    rgb = a * sky + (1 - a) * horizon
    d = np.hypot((u - .55) * 1.5, y - .58)
    rgb += np.exp(-9 * np.maximum(0, d - .18))[..., None] * [50, 23, 5]
    rgb[d < .185] = sun
    for k, col in enumerate(bands):
        v = u if k % 2 == 0 else 1 - u
        ridge = (.67 - .123 * k - .33 * v + .065 * sin(9 * v + 2.1*k)
                 + .025 * sin(36 * u + 3*k) + .015 * sin(60 * u - k))
        mask = y < ridge
        rgb[mask] = col
        rgb[mask] += np.exp(-19 * (ridge - y)[mask, None]) * [44, 36, 31]
    # Ripples and thin light breaking through the distant ridge.
    water = y < .16
    rgb[water] = np.array(bands[1]) * (.52 + 2.6 * y[water, None])
    rgb[water & (abs(u - .55 - .018*sin(74*y)) < .024 + .045*sin(y*94)**2)] = sun
    return rgb


def office(day, glow):
    """The main curtain wall. Long suites, short ceiling lights and drawn blinds."""
    rng = np.random.default_rng(93)
    # A manager's room, open workspace, meeting room and empty desks.
    # Adjacent lights in a suite share a colour temperature.
    suites = [range(7, 9), range(2, 9), (), range(7, 12),
              range(4), (), range(7, 10), range(1, 7)]
    for r, active in enumerate(suites):
        for col in range(12):
            x, y = col * 10, r * 16
            p, e = day[y:y+16, x:x+10], glow[y:y+16, x:x+10]
            p[:] = [61, 86, 100]
            p[11] = [35, 49, 63]
            p[12:16] = [200, 212, 218]
            p[15] = [142, 158, 169]
            p[:, 0] = [54, 66, 76]
            # Different heights of cool interior blinds behind dark window heads.
            glass = p[1:11, 1:]
            shade = [2, 7, 11, 11, 8, 11, 3, 11, 11, 9, 5, 8, 2][(r*5 + col//3) % 13]
            glass[:] = [82, 112, 128]
            if shade < 11:
                p[shade:11, 1:] = [121, 147, 151]
                p[shade, 1:] = [92, 118, 128]
            glass *= np.linspace(1.06, .81, 10)[:, None, None]
            glass *= rng.choice([.87, .96, 1., 1.09])
            if (col + r) % 7 == 1:
                p[2:5, 3:8] *= .7
            if shade > 8:
                p[8:9, 3:8] = [112, 134, 145]

            # Broken lines of sight to the ceiling, a soft reflection of
            # neighbouring glass and occasional silhouettes below the lights.
            e[1:11, 1:] = [8, 17, 27]
            e[shade:11, 1:] = [12, 25, 35]
            if col in active:
                tint = np.array([219, 179, 120] if r in (0, 3, 4) else [174, 191, 199])
                e[1:11, 1:] = np.linspace(.37, .7, 10)[:, None, None] * tint
                e[1:3, 1:] *= .58
                e[4:6, 2:5] *= .45
                if shade > 8:
                    e[8:10, 2:8] = 1.09 * tint
                elif shade < 6:
                    e[shade:11, 1:] *= .7
                else:
                    e[7, 1:] = .92 * tint
            if (r + col) % 5 == 1:
                e[1:7, 1:] *= .63


def arcade(day, glow):
    """Lobby and upper gallery behind glass, in the 128 px beside the offices."""
    p = day[:42, 120:248]
    e = glow[:42, 120:248]
    y, x = np.mgrid[:42, :128]
    u = x % 64
    back = np.where(x < 64, 1., .68)
    # A shallow vanishing point, brass slats, grazing light and a pair
    # of wide openings. The transparent effect is baked in opaque glass.
    rise = np.clip(1. - (abs(u-32)-14) / 13, 0., 1.)
    floor = 5 + 6*rise
    head = 41 - 6*rise
    edge = np.minimum(abs(u-17), abs(u-47))
    slats = .81 + .22*np.cos(2.1*x)
    spots = np.exp(-.025*edge**2)
    light = np.exp(.046*(y-head)) * (.79+.84*spots) * slats * back
    p[:] = [65, 42, 22] + light[:, :, None] * [151, 103, 63]
    e[:] = [37, 17, 9] + light[:, :, None] * [215, 150, 83]
    recess = (u > 20) & (u < 44)
    p[recess] = [40, 48, 55]
    e[recess] = [36, 33, 30]
    inner = recess & (abs(u-32) < 9) & (y < 32)
    p[inner] = [108, 95, 79]
    e[inner] = [126, 112, 90]
    jamb = recess & (u % 7 == 4)
    p[jamb], e[jamb] = [33, 40, 42], [16, 17, 20]
    p[y >= head] = [95, 81, 57]
    e[y >= head] = [106, 80, 48]
    e[y+1 >= head] += [73, 55, 35]
    lamps = (y == head-2) & recess | ((abs(y-head-1) < 1) & (u % 14 < 4))
    p[lamps] = e[lamps] = [255, 238, 196]

    # Amber light reflected on polished stone. A desk on one side only.
    k = (.81+.46*spots[y < floor, None])*back[y < floor, None]
    p[y < floor], e[y < floor] = k*[112, 97, 79], k*[114, 83, 53]
    desk = (x > 34) & (x < 61) & (y > 5) & (y < 19)
    p[desk], e[desk] = [155, 138, 111], [120, 91, 61]
    p[desk & (y == 18)] = e[desk & (y == 18)] = [238, 204, 153]
    e[desk & (y == 6)] = [241, 183, 101]

    # Look across the lobby between the doors. Low furniture and the
    # return wall are visible through longer banks of blue-tinted glass.
    side = x >= 64
    p[side] = [35, 51, 64] + .66 * light[side, None] * [140, 101, 73]
    e[side] = [8, 15, 23] + light[side, None] * [112, 77, 44]
    bay = side & (u < 43) & (y > 6) & (y <= 31)
    glow_level = np.clip(1. - np.abs(28 - y) / 26, 0., 1.)
    p[bay] = [52, 59, 61] + glow_level[bay, None] * [74, 42, 25]
    e[bay] = [13, 21, 30] + glow_level[bay, None] * [117, 75, 38]
    rails = bay & ((y == 21) | (u % 13 == 5))
    p[rails], e[rails] = [32, 33, 35], [6, 11, 13]
    lamps = side & (y == 31) & (u < 42) & (u % 14 < 9)
    p[lamps] = e[lamps] = [253, 219, 146]
    e[side & (y == 35)] = [165, 123, 75]
    bench = side & (u < 29) & (y < 15) & (y > 5)
    p[bench], e[bench] = [37, 43, 51], [7, 14, 20]
    p[bench & (y == 14)] = e[bench & (y == 14)] = [140, 108, 75]

    # Leaf silhouettes against the lit panelling. Keep the middle clear.
    rng = np.random.default_rng(514)
    for i in (11, 117):
        planter = (abs(x-i) < 3.8) & (y > 4) & (y <= 13)
        p[planter], e[planter] = [32, 36, 34], [9, 8, 8]
        for angle in rng.uniform(-1, 1, 14):
            a = (x-i) * np.cos(angle) + (y-14) * np.sin(angle)
            b = (y-14) * np.cos(angle) - (x-i) * np.sin(angle)
            leaf = a*a / 1.6 + (b-6)**2 / rng.uniform(16, 66) < 1
            p[leaf] = np.array([26, 50, 46]) * rng.uniform(.68, 1.17)
            e[leaf] = [6, 14, 9]
    p[:] += np.linspace(.65, 1.32, 42)[:, None, None] * [16, 29, 39]
    p[:, ::13] *= .53
    e[:, ::13] *= .29

    # The narrow office spandrels and attic grilles share a baked
    # section, saving more than a thousand thin, high-contrast triangles.
    p = day[42:52, 120:248]
    u = np.arange(64)
    rib = ((u+1)*5/64) % 1
    p[:, :64] = [71, 87, 101]
    p[:, np.where(rib < .19)[0]] = [173, 184, 189]
    p[:, np.where((rib >= .19) & (rib < .28))[0]] = [42, 54, 61]
    brushed = .97 - .15*rib
    brushed[rib > .925] = .59
    p[:, 64:] = brushed[:, None] * [177, 189, 193]

    # Upper ribbon. Softer, wider suites than the desks on the higher floors.
    p, e = day[96:, 120:248], glow[96:, 120:248]
    p[:] = np.linspace([87., 107., 118.], [35., 44., 52.], 32)[:, None]
    e[:] = [7, 14, 20]
    for k, (a, b) in enumerate(((2, 38), (56, 71), (86, 126))):
        tint = np.array([156, 175, 185] if k == 1 else [193, 153, 99])
        p[4:23, a:b] += .25 * tint
        e[4:23, a:b] = np.linspace(.29, .86, 19)[:, None, None]*tint
        e[19:21, a+3:b-3] = 1.21 * tint
        p[19:21, a+3:b-3] += .46 * tint
        for j in range(a, b-9, 12):
            p[4:10, j+1:j+6] *= .29
            e[4:10, j+1:j+6] *= .24
    p[:, ::13] = [150, 164, 168]
    e[:, ::13] = [8, 11, 14]


def image(name, rgb):
    h, w, _ = rgb.shape
    im = bpy.data.images.new(name, w, h, alpha=False)
    pixels = np.ones((h, w, 4), np.float32)
    pixels[:, :, :3] = np.clip(np.round(rgb/3) * 3, 0, 255) / 255
    im.pixels.foreach_set(pixels.ravel())
    im.pack()
    return im


def atlas():
    day = np.zeros((HEIGHT, WIDTH, 3))
    glow = np.zeros_like(day)
    office(day, glow)
    arcade(day, glow)
    for i in range(2):
        a = 120 + i * 64
        scene = (sunset() if i else blue_hour()).reshape(42, 6, 62, 6, 3).mean(axis=(1, 3))
        art = np.pad(scene, ((1, 1), (1, 1), (0, 0)), mode='edge')
        day[52:96, a:a+64] = 1.13 * art
        glow[52:96, a:a+64] = .93 * art
    # Four narrow gradients on the otherwise white trim swatch. All
    # share the room texture. Leave its neutral sample at y=64 unlit.
    day[:, 248:] = 255
    for y, a, b in [(0, [41, 31, 18], [162, 120, 73]),
                    (24, [87, 71, 51], [213, 181, 124]),
                    (80, [12, 20, 30], [45, 93, 115]),
                    (104, [25, 17, 29], [124, 66, 62])]:
        glow[y:y+16, 248:] = np.linspace(a, b, 16)[:, None]
    return image('Curtain_glass', day), image('After_dark', glow)


def uv(x0, y0, x1, y1):
    return [(x / WIDTH, y / HEIGHT) for x, y in
            [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]]


def spill(start, end):
    return uv(252, start+.5, 252, end+.5)


def linear(hex_rgb):
    rgb = ((hex_rgb >> n & 255) / 255 for n in (16, 8, 0))
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb]


class Facade:
    """One primitive, one UV set and a single lit material for all elevations."""
    def __init__(self):
        self.points, self.faces, self.colors, self.uv = [], [], [], []

    def panel(self, points, normal, colour, coords=None, fade=1.):
        a, b, c, _ = map(Vector, points)
        n = (b-a).cross(c-a)
        assert abs(n.dot(Vector(normal))) > 1.e-8
        order = tuple(range(len(self.points), len(self.points) + 4))
        self.faces.append(order if n.dot(Vector(normal)) > 0 else order[::-1])
        self.uv.extend(coords or [PLAIN] * 4)
        colour = linear(colour)
        for j, (x, y, z) in enumerate(points):
            self.points.append((x - CENTRE[0], CENTRE[1] - z, y))
            k = fade[j] if isinstance(fade, tuple) else fade
            self.colors.append([min(1., c*k) for c in colour] + [1.])

    def export(self):
        mesh = bpy.data.meshes.new('Gwanghwamun_West')
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        assert not mesh.validate()
        ids = np.empty(len(mesh.loops), np.int32)
        mesh.loops.foreach_get('vertex_index', ids)
        vc = mesh.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        vc.data.foreach_set('color', np.asarray(self.colors, np.float32)[ids].ravel())
        mesh.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(self.uv, np.float32)[ids].ravel())

        mat = bpy.data.materials.new('Anodised_fins_and_glass')
        mat.use_nodes = True
        mat.use_backface_culling = True
        nt = mat.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Metallic'].default_value = .08
        p.inputs['Roughness'].default_value = .58
        mul = nt.nodes.new('ShaderNodeMix')
        mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1.
        tint = nt.nodes.new('ShaderNodeVertexColor')
        tint.layer_name = 'Col'
        base, lit = atlas()
        for im, dest in [(base, mul.inputs[6]), (lit, p.inputs['Emission Color'])]:
            tx = nt.nodes.new('ShaderNodeTexImage')
            tx.image = im
            nt.links.new(tx.outputs['Color'], dest)
        nt.links.new(tint.outputs['Color'], mul.inputs[7])
        nt.links.new(mul.outputs[2], p.inputs['Base Color'])
        p.inputs['Emission Strength'].default_value = 1.
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))


def unit(a, b):
    x, z = b[0] - a[0], b[1] - a[1]
    return Vector((x, z)).normalized()


def outside(a, b):
    dx, dz = unit(a, b)
    return Vector((-dz, dx))


def joint(a, b):
    # Mitres stop the cover opening at a chamfer when the camera passes it.
    return (a + b) / (1 + a.dot(b))


class Run:
    def __init__(self, model, index):
        self.model = model
        self.id = index
        self.bays = BAYS[index]
        a, b, c, d = [OUTLINE[i % len(OUTLINE)] for i in range(index-1, index+3)]
        self.start = Vector(b)
        self.t = unit(b, c)
        self.n = outside(b, c)
        self.m0 = joint(outside(a, b), self.n)
        self.m1 = joint(self.n, outside(c, d))
        self.width = hypot(c[0] - b[0], c[1] - b[1])

    def xyz(self, u, y, depth):
        x, z = self.start + self.t * u + self.m0.lerp(self.m1, u/self.width) * depth
        return x, y, z

    def pane(self, a, b, y, h, depth, colour, coords=None, fade=1.):
        pts = [self.xyz(u, v, depth) for u, v in [(a, y), (b, y), (b, h), (a, h)]]
        self.model.panel(pts, (self.n.x, 0, self.n.y), colour, coords, fade)

    def lip(self, a, b, y, d, end, colour, up=True, coords=None):
        pts = [self.xyz(u, y, v) for u, v in [(a, d), (b, d), (b, end), (a, end)]]
        self.model.panel(pts, (0, 1 if up else -1, 0), colour, coords)

    def side(self, u, y, h, d, end, colour, right=True):
        pts = [self.xyz(u, v, dep) for dep, v in [(d, y), (end, y), (end, h), (d, h)]]
        dx, dz = self.t if right else -self.t
        self.model.panel(pts, (dx, 0, dz), colour)

    def post(self, u, thick, y, h, d, end, colour, coords=None):
        a, b = u - thick/2, u + thick/2
        self.pane(a, b, y, h, end, colour, coords, (.78, .94, 1., .96))
        self.side(a, y, h, d, end, 0x566268, False)
        self.side(b, y, h, d, end, 0x87929a)

    def band(self, a, b, y, h, d, end, colour, under=0x39444a, ends=False):
        self.pane(a, b, y, h, end, colour, fade=(.86, .86, 1., 1.))
        self.lip(a, b, y, d, end, under, False)
        self.lip(a, b, h, d, end, colour)
        if ends:
            self.side(a, y, h, d, end, colour, False)
            self.side(b, y, h, d, end, colour)

    def street(self):
        # Worker #93 has two shop runs at each end, but only bare wall
        # under the existing sign letters on the plaza side. Leave those
        # shop runs completely open. The west fascia sits behind the letters.
        # The walking capsule is 35 cm. Keep the street glass, pulls and
        # mullions under 7 cm deep to preserve 28 cm for a passer-by.
        w = self.width
        if self.id == 0:
            for i in range(self.bays):
                a, b = i*w/self.bays, (i+1)*w/self.bays
                entry = i in (3, 7, 10)
                if i in (0, 1, 6, 12, 13):
                    # Continue the cooler glass ribbon towards the side walls.
                    x = 121 + ((i*3) % 6)*12.8
                    coords = uv(x, 97, x+61, 127)
                else:
                    x = 121 if entry else 185
                    coords = uv(x, 1, x+61, 40.6)
                    if i in (3, 5, 8, 10):
                        coords = uv(x+61, 1, x, 40.6)
                self.pane(a, b, .32, 4.05, .031, 0xfffdf5, coords, (.76, .76, 1., 1.))
                # The strongest light falls on the posts by the main lobby.
                centre = 4 <= i < 10
                self.post(a+.172, .322, .32, 4.05, .031, .057, 0xdfd8c8,
                          spill(1, 14 if centre else 7))
                for k in (1, 2, 3, 4):
                    u = a+(b-a)*k/5
                    self.pane(u-.045, u+.045, .32, 4.05, .045, 0x755332, spill(1, 5))
                if entry:
                    x = a + .5*(b-a)
                    self.pane(x-1.21, x+1.21, 3.43, 3.54, .052, 0xbca58a, spill(39, 27))
                    self.pane(x-.038, x+.038, .32, 3.44, .055, 0xbda88e, spill(0, 11))
                    for offset in (-.135, .135):
                        self.post(x+offset, .043, 1.47, 2.58, .031, .063, 0xd0baa0, spill(27, 26))
                if centre:
                    self.pane(a+.39, b-.13, 3.86, 3.97, .044, 0xe4d4bc, spill(39, 32))
            for y in (1.0, 3.74):
                self.pane(0, w, y, y+.06, .049, 0x806349)
            self.pane(0, w, 4.05, 4.97, .039, 0x544941, spill(9, 0))
            self.lip(0, w, 4.05, .031, .057, 0xaf9273, False)
            self.lip(0, w, 4.97, .039, .18, 0x2a292a, False)
        else:
            self.lip(0, w, 4.97, 0, .18, 0x292e32, False)

        for i in range(self.bays):
            a, b = i*w/self.bays, (i+1)*w/self.bays
            x = 121 + ((i*7 + self.id) % 6)*12.8
            v = uv(x, 97, x+61, 127) if i % 3 else uv(x+61, 97, x, 127)
            if i in (2, 5, 6, 11):
                self.pane(a, b, 6.71, 9.34, .113, 0x4c5960, fade=(.63, .75, .38, .37))
                for j in (1, 2, 3, 4):
                    u = a+j*(b-a)/5
                    self.pane(u-.032, u+.032, 6.71, 9.34, .158, 0x818782)
            else:
                self.pane(a, b, 6.71, 9.34, .113, 0xffffff, v)
            self.post(a+.11, .2, 6.71, 9.34, .113, .17, 0xa9a9a1)
            for y, h in ((4.97, 6.71), (9.34, SILL)):
                self.pane(a, b, y, h, .18, 0xffffff, uv(184.5, 43.5, 247.5, 50.5),
                          (.87, .87, .72, .72))
        self.pane(0, w, 4.97, 5.075, .202, 0xb9a98c)
        if self.id == 0:
            # A shallow metal canopy over the lobby and its three entrances,
            # washed by the lights below, and piers which carry the main grid.
            a, b = 3*w/14, 11*w/14
            self.lip(a, b, 5.12, .18, .52, 0xa08a6c, False, spill(39, 27))
            self.pane(a, b, 5.12, 5.36, .52, 0xd9d6cd)
            self.lip(a, b, 5.36, .18, .52, 0xa9aeb0)
            self.side(a, 5.12, 5.36, .18, .52, 0xb5b5b0, False)
            self.side(b, 5.12, 5.36, .18, .52, 0xb5b5b0)
            for i in range(14):
                self.post((i+.5)*w/14 - w/28 + .145, .3, 5.36, SILL, .113, .34, 0xc9cccb)
        self.pane(0, w, 9.26, 9.34, .189, 0x7b8185)
        self.lip(0, w, 6.71, .113, .18, 0x878e92)
        self.lip(0, w, 9.34, .113, .18, 0x333d42, False)
        self.lip(0, w, SILL, .18, .205, 0x313940, False)

    def spandrel(self, f):
        """Bottom and top of the opaque band which closes floor f."""
        h = SILL + STEP*f
        return h + STEP*.7, h + STEP*.985

    def glazing(self):
        w = self.width
        square, east = self.id == 0, self.id == 5
        rng = Random(487+self.id)
        pitch = w/self.bays
        for i in range(self.bays):
            a, b = i*pitch, (i+1)*pitch
            # A darker bend towards the service lane and broad sky reflections.
            sheen = (.97, .91, .82, .8, .92, 1., .94, .96, 1., .94, .91, .83, .93, .96)
            shade = sheen[i] if square else .84 if east else .62
            for f in range(0, 14, 2):
                if (square and not 5 <= i < 9 or self.id == 1) and f in (2, 4):
                    continue  # Opaque screens fully cover these floors.
                # The offices are arranged in clusters. Sample a different
                # five-pane strip behind each pair of floors.
                if square and 5 <= i < 9 and f < 6:
                    # Give the four centre bays a continuous office floor.
                    x = [(7, 7, 3, 2), (1, 2, 4, 5), (1, 6, 7, 3)][f//2][i-5] * 10
                    y = (3, 1, 5)[f//2] * 16
                else:
                    x = rng.randrange(8) * 10
                    y = rng.randrange(7) * 16
                first, last = sorted((x+.32, x+49.68), reverse=rng.randrange(2))
                coords = uv(first, y+.28, last, y+31.72)
                k = shade * (.86 + .032*f)
                h = SILL + STEP*f
                self.pane(a, b, h, h+STEP*2, GLASS, 0xfcffff if square or east else 0xb9e0d2,
                          coords, (k, k, k+.074, k+.074))
            if square:
                self.front_bay(i, a, b)
            elif east:
                self.lane_bay(i, a, b, rng)
            else:
                self.end_bay(a, b)
            self.pane(a, b, ATTIC, ROOF-.24, GLASS+.02, 0xffffff, uv(120.5, 43.5, 183.5, 50.5),
                      (.65, .65, 1., 1.))

        # Floor bands continue past the bays wherever nothing interrupts them.
        for f in range(14):
            y, h = self.spandrel(f)
            if square:
                if 1 <= f < 6:
                    self.band(w*5/14, w*9/14, y, h, GLASS, .29, 0xc3cccf)
                else:
                    self.band(0, w, y, h, GLASS, .29, 0xc3cccf)
            elif east:
                if f >= SLOTS:
                    self.band(0, w, y, h, GLASS, .3, 0xd3d5d0)
            elif self.id != 1 or not 1 <= f < 6:
                self.band(0, w, y+.35, h, GLASS, .19, 0x54706b, 0x1f2b2b)
        self.lip(0, w, SILL, GLASS, .205, 0x8d979b)
        self.band(0, w, ATTIC-.06, ATTIC+.3, GLASS, .36, 0xd2d7d7)
        # The rim caps the existing worker crown, 1.35 m above the slab.
        self.pane(0, w, ROOF-.34, ROOF, .48, 0xdde0de)
        self.lip(0, w, ROOF-.34, .15, .48, 0x59646a, False)
        self.lip(0, w, ROOF, 0, .48, 0xc6cccb)

    def front_bay(self, i, a, b):
        """Bright main blades on the grid, slim caps on the panes between."""
        centre = 5 <= i < 9
        start = SILL if centre else SILL+6*STEP
        self.post(a+.145, .24, SILL if 5 < i < 9 else start, ROOF-.34, GLASS, .5, 0xf0f1ef)
        for k in (1, 2, 3, 4):
            self.post(a+(b-a)*k/5, .055, start, ATTIC, GLASS, .335, 0x8c999f)
        if not centre:
            # The office floor under the screens keeps the same grid.
            for k in (0, 1, 2, 3, 4):
                self.post(a+(b-a)*k/5+(.145 if not k else 0), .055 if k else .2,
                          SILL, SILL+STEP-.38, GLASS, .335, 0x8c999f if k else 0xe6e8e6)

    def lane_bay(self, i, a, b, rng):
        """Four pale blades to a bay. One is left out beside the recess."""
        step = (b-a)/4
        top = SILL + STEP*SLOTS
        s0, s1 = a+1.5*step+.16, a+3.5*step-.16
        for k in range(4):
            self.post(a+(k+.5)*step, .32, top if k == 2 else SILL, ROOF-.34, GLASS, .5, 0xe9e7e0)
        # Recess: untouched dark glass between two deep blades.
        for f in range(0, SLOTS, 2):
            n = min(2, SLOTS-f)
            x, y = rng.randrange(9)*10, rng.randrange(7)*16
            self.pane(s0, s1, SILL+STEP*f, SILL+STEP*(f+n), GLASS+.02, 0x55626a,
                      uv(x+.32, y+.28, x+29.68, y+16*n-.28))
        for f in range(SLOTS):
            y, h = self.spandrel(f)
            self.band(s1, b+1.5*step+.16 if i < 13 else b, y, h, GLASS, .3, 0xd3d5d0)
            if not i:
                self.band(0, s0, y, h, GLASS, .3, 0xd3d5d0)

    def end_bay(self, a, b):
        """Flat green glass with narrow vertical joints."""
        n = max(3, round((b-a)/1.45))
        lower = SILL+6*STEP if self.id == 1 else SILL
        for k in range(n):
            u = a+(k+.5)*(b-a)/n
            self.post(u, .06, lower, ATTIC, GLASS, .25, 0x7d938d)

    def media(self):
        # Frame, recess, display and upper service slot. The right-hand
        # display turns the corner onto the existing oblique wall.
        if self.id not in (0, 1):
            return
        w = self.width
        y, h = SILL+STEP-.38, SILL+6*STEP
        for i in ((0, 1) if self.id == 0 else (2,)):
            a, b = [(0, w*5/14), (w*9/14, w), (0, w)][i]
            left, right = i != 2, i != 1
            u0, u1 = a + .155*left, b - .155*right
            x0, x1 = [(121.5, 182.5), (185.5, 237.), (237., 246.5)][i]
            self.pane(u0, u1, y+.21, h-1.29, .514, 0xffffff, uv(x0, 53.5, x1, 94.5))
            # Spill from each display washes the reveal and fades across
            # the gap above it. The two artworks never need actual lights.
            stop = 104 if i else 80
            self.pane(a, b, y, y+.21, .514, 0x202732, spill(stop+7, stop+15))
            self.pane(a, b, h-1.29, h, .514, 0x27323b, spill(stop+12, stop))
            self.lip(a, b, y, GLASS, .514, 0x151e26, False)
            self.lip(a, b, h, GLASS, .514, 0x7f919e)
            if left:
                self.pane(a, u0, y+.21, h-1.29, .514, 0x171d24)
                self.side(a, y, h, GLASS, .514, 0x46545c, False)
            if right:
                self.pane(u1, b, y+.21, h-1.29, .514, 0x182029)
                self.side(b, y, h, GLASS, .514, 0x586775)
            self.eaves(a, b, h, i)
            for j in range(3 if i == 2 else 14):
                self.pane(a+.17+j*(b-a)/(3 if i == 2 else 14),
                          a+.24+j*(b-a)/(3 if i == 2 else 14),
                          h-1.15, h-.25, .538, 0x69777e)

    def eaves(self, a, b, h, i):
        """A thin raised roof over each screen, lifting towards the corners."""
        n = 1 if i == 2 else 8
        out = .59
        def lift(k):
            t = k/n if i == 1 else 1-k/n
            # The southern roof goes on level around the oblique wall.
            return .12 + (1.05 if i == 2 else 1.05*abs(t)**2.2)
        for k in range(n):
            u, v = a+(b-a)*k/n, a+(b-a)*(k+1)/n
            y0, y1 = h+lift(k), h+lift(k+1)
            for d0, e0, d1, e1, n0, colour in (
                    (out, 0, out, .34, None, 0xe4e2da),
                    (GLASS, -.1, out, 0, -1, 0x8d7a62),
                    (GLASS, .62, out, .34, 1, 0xaeb4b3)):
                pts = [self.xyz(u, y0+e0, d0), self.xyz(v, y1+e0, d0),
                       self.xyz(v, y1+e1, d1), self.xyz(u, y0+e1, d1)]
                self.model.panel(pts, (self.n.x, 0, self.n.y) if n0 is None else (0, n0, 0), colour)
        for u, k, right in ((a, 0, False), (b, n, True)):
            if i == 1 and right or i == 2 and not right:
                continue  # the two runs meet at this corner
            y = h+lift(k)
            pts = [self.xyz(u, y-.1, GLASS), self.xyz(u, y, out),
                   self.xyz(u, y+.34, out), self.xyz(u, y+.62, GLASS)]
            t = self.t if right else -self.t
            self.model.panel(pts, (t.x, 0, t.y), 0xc9c8c1)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model = Facade()
    for i in range(len(OUTLINE)):
        wall = Run(model, i)
        wall.street()
        wall.glazing()
        wall.media()
    model.export()
    print(len(model.faces)*2, 'triangles')
    bpy.ops.export_scene.gltf(
        filepath=str(out), export_format='GLB', export_yup=True,
        export_apply=True, export_texcoords=True, export_normals=True,
        export_tangents=False, export_materials='EXPORT',
        export_vertex_color='ACTIVE', export_all_vertex_colors=False,
        export_cameras=False, export_lights=False, export_animations=False)
    print(out.name, out.stat().st_size, 'bytes')


if __name__ == '__main__':
    at = sys.argv.index('--') + 1 if '--' in sys.argv else 0
    build(Path(sys.argv[at] if at else 'public/models/heroes/kt-gwanghwamun-west.glb').resolve())
