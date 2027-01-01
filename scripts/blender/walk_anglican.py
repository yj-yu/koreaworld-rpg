"""대한성공회 서울주교좌성당, church-anglican, Blender 4.3.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/walk_anglican.py -- build/anglican
cp build/anglican/raw.glb build/anglican/church-anglican.glb
node scripts/compress-heroes.mjs build/anglican/church-anglican.glb

Plan and grade: Overture Maps (ODbL) data/palaces/overture-churches.json,
landmarks-meta.json coll, public/chunks/height_-1_-1.bin via sample-dem.mjs.
The five rectangles already have the 0.40 rad rotation. Coordinates below
follow the nave towards the east end. y = 0 is the terrain at the pivot.

Visual references only, no photo pixels or graphic marks used.
2011-05-28, north court, paired windows, two narthexes and clay roofs
https://commons.wikimedia.org/wiki/File:Seoul_Cathedral_Anglican_Church-8.jpg
https://commons.wikimedia.org/wiki/File:Seoul_Cathedral_Anglican_Church-4.jpg
2015-08-26, crossing lantern, interlocking roofs and clerestory rhythm
https://commons.wikimedia.org/wiki/File:성공회_서울성당.jpg
2026-06-03, east polygonal apse, north chapel, south and west elevations
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(1).jpg
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(2).jpg
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(3).jpg
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(6).jpg
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(8).jpg
https://commons.wikimedia.org/wiki/File:Seoul_Anglican_Cathedral_in_2026_(9).jpg

Estimated (approxDims): heights, hidden returns, transverse end openings,
night lights, colour, stained glass and roof pitches. Curved ends and side
chapels are shortened inside the original straight collision boundaries.
The north-west corner is chamfered below the first floor to clear the
2.6 m lane in c_-1_-1. The matching local bevel runs from (-20.75, -22.47) to (-24.70, -19.94).
Doors model the exterior only. Temporary displays, signs, figures, outdoor
furnishings and basement access outside the footprint are omitted.
"""
import math
import struct
import zlib
import sys
from math import cos, sin, pi, hypot
from pathlib import Path

from mathutils import Vector
from mathutils.bvhtree import BVHTree

import bpy
import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import gen_palaces as gp  # noqa: E402

WHITE = 0xffffff
STONE = 0xfffcfa
TRIM = 0xd4caba
LIGHT = 0xe1d6c6
SHADOW = 0x77675e
GRAY = 0x625956
LEAD = 0x463f3e
IRON = 0x302a2c
WOOD = 0x45271d
BRONZE = 0xc29760
TILE = 0xcb6243
RIDGE = 0xa7482d
SLATE = 0x575861
FLOOR = -3.01
WORLD = gp.Frame(.11*sin(.4), -.11*cos(.4), .4)
body = gp.Acc()
lit = gp.Acc()
ATLAS = (512, 1024)


def glazing(w, h):
    """Leaded glass and four transoms. Shared luminance for the night panes."""
    y, x = np.mgrid[:h, :w]
    u, v = (x+.5)/w, (y+.5)/h
    grain = np.random.default_rng(56).normal(0, 4, (h, w))
    luma = 133 + 30*v + 16*np.sin(23*u+8*v) + 9*np.sin(14*u-35*v) + grain
    luma += np.where(np.mod(u*9, 1) < .12, -41, 0)
    luma += np.where(np.mod(v*23, 1) < .11, -31, 0)
    luma[np.mod(v*5, 1) < .085] = 25
    luma[(u < .075) | (u > .925) | (v < .046) | (v > .965)] = 13
    return np.repeat((luma[:, :, None]//12)*12, 3, axis=2)


def make_atlas():
    """Continuous strips, vertical scale independent of the length of a bay."""
    w, h = ATLAS
    img = np.full((h, w, 3), 255., np.float32)
    rng = np.random.default_rng(1926)

    def masonry(lo, hi, course, width, base, joint, amount):
        y, x = np.mgrid[:hi-lo, :w]
        block_x = x + ((y//course) % 2)*(width//2)
        index = ((y//course) % 8, (block_x//width) % (w//width))
        shape = ((hi-lo)//course+1, w//width)
        tone = rng.choice([.94, .985, 1., 1.023, 1.047], shape)[index]
        hue = rng.integers(-1, 2, size=shape+(3,))[index]*amount
        field = np.array(base)*tone[:, :, None] + hue
        field += rng.uniform(-3.4, 3.4, (course, 8))[y % course, x % 8, None]
        seam = (y % course == 0) | (block_x % width == 0)
        field[seam] = field[seam]*.2 + np.array(joint)*.8
        img[lo:hi] = field

    masonry(0, 384, 6, 32, (188, 184, 177), (149, 140, 134), 2)
    masonry(384, 720, 4, 16, (147, 74, 59), (182, 157, 142), 8)
    y, x = np.mgrid[:160, :w]
    roll = (x % 16+.5)/16
    lap = np.mod(y+.9*np.cos(2*pi*roll), 10)
    value = 210+35*np.cos(2*pi*(roll-.32))-65*np.exp(-((roll-.83)/.12)**2)
    value *= (.61+.39*np.clip(lap/2, 0, 1))*rng.choice([.955, .98, 1., 1.02], (4, 32))[(y//10) % 4, x//16]
    img[720:880] = value[:, :, None]
    img[888:1016, 8:72] = glazing(64, 128)
    for y in range(888, 1016):
        img[y, 80:144] = (32, 38, 43, 63, 49, 31)[y % 6]
    y, x = np.mgrid[:128, :128]
    theta, radius = np.arctan2(y-64, x-64), np.hypot(y-64, x-64)
    glass = np.array([(56, 74, 86), (90, 74, 62), (58, 75, 97), (71, 51, 61)])
    rose = glass[np.floor(radius/12+np.sin(theta*12)).astype(int) % 4]
    rose[(np.abs(np.sin(theta*8)*radius) < 5) | (radius % 13 < 1.8) | (y % 22 < 3)] = 22
    rose[radius > 59] = 17
    img[888:1016, 152:280] = rose
    y, x = np.mgrid[:128, :128]
    dx, dy = abs(x % 32 - 16), abs(y % 32 - 16)
    panels = (dx < 12) & (dy < 12)
    pine = 1 + .07*np.cos(x*1.4) + .035*np.sin(y*.16+x*1.9)
    pine[panels] *= .8
    pine[(dx == 12) | (dy == 12)] *= 1.35
    pine[(x % 64 < 2) | (y < 4) | (y > 123)] *= .36
    img[888:1016, 288:416] = pine[:, :, None]*np.array([91, 49, 33])
    # A curved fan of alternating wedge stones along a Romanesque arch.
    for i in range(13):
        u = 424+5*i
        img[888:1016, u:u+5] = np.array((201, 192, 181))*rng.uniform(.92, 1.035)
        img[888:1016, u:u+1] = (121, 112, 99)
    img[888:892, 424:489] *= .75
    # Independent horizontal repeat strips keep fine stone joints and brick courses.
    return img


def save_image(name, rgb):
    """Indexed PNG, no Pillow dependency. Keep mortar at full resolution."""
    def chunk(tag, value):
        return struct.pack('>I', len(value))+tag+value+struct.pack('>I', zlib.crc32(tag+value))

    h, w = rgb.shape[:2]
    colors = np.zeros((h, w, 4), np.uint8)
    colors[:, :, :3] = np.clip(np.rint(rgb[::-1]/8)*8, 0, 255)
    palette, pixels = np.unique(colors.view(np.uint32), return_inverse=True)
    assert len(palette) <= 256
    table = palette.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    rows = np.zeros((h, w+1), np.uint8)
    rows[:, 1:] = pixels.reshape(h, w)
    path = Path(gp.BUILD)/(name+'.png')
    header = struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR', header)+chunk(b'PLTE', table)
                     + chunk(b'IDAT', zlib.compress(rows.tobytes(), 9))+chunk(b'IEND', b''))
    return bpy.data.images.load(str(path))


# Native screen-space UV cutouts in the last strip.
PATCH = {'glass': (8, 72), 'louvre': (80, 144), 'rose': (152, 280),
         'door': (288, 416), 'arch': (424, 489)}


def patch(name, x, y):
    if name == 'night':
        return .015+.97*x, .01+.98*y
    a, b = PATCH[name]
    return ((a+1+(b-a-2)*x)/512, (889+126*y)/1024)


def uv(name, x, h):
    if name == 'stone':
        return (x/11.2, (5+min(375, (h+3.1)*14.98))/1024)
    if name == 'brick':
        return (x/8.4, (390+max(0, min(324, h*35)))/1024)
    if name == 'tile':
        return (x/6.72, (725+150*h)/1024)
    return (.981, .934)


def emit(points, color, uvs=None, hint=None, glow=False, smooth=False):
    (lit if glow else body).poly(points, color, uvs or [uv(None, 0, 0)]*len(points), hint, smooth)


class Face:
    """A rightward vector seen from outside, height and outward offset."""
    def __init__(self, x, z, dx=1., dz=0.):
        self.x, self.z = x, z
        self.dx, self.dz = dx, dz

    def __call__(self, a, h, d=0):
        return WORLD.p(self.x+a*self.dx-d*self.dz, h, self.z+a*self.dz+d*self.dx)

    def offset(self, a=0, d=0):
        return Face(self.x+a*self.dx-d*self.dz, self.z+a*self.dz+d*self.dx, self.dx, self.dz)

    def panel(self, a, b, lo, hi, d=0, tex='stone', color=WHITE, origin=0):
        if b-a > .002 and hi-lo > .002:
            self.poly([(a, lo), (b, lo), (b, hi), (a, hi)], d, tex, color, origin)

    def poly(self, profile, d=0, tex='stone', color=WHITE, origin=0):
        # Continue the courses round each wall. Offset infill by whole bricks.
        start = self.x*self.dx+self.z*self.dz
        if tex == 'brick':
            start = round(start/.2625)*.2625
        coords = [uv(tex, a+start, y-origin) for a, y in profile]
        emit([self(a, y, d) for a, y in profile], color, coords)

    def box(self, a, b, lo, hi, back, front, color, ends=True, bottom=True):
        self.panel(a, b, lo, hi, front, None, color)
        faces = [((a, hi), (b, hi))]
        if ends:
            faces += [((a, lo), (a, hi)), ((b, hi), (b, lo))]
        if bottom:
            faces.append(((b, lo), (a, lo)))
        for p, q in faces:
            emit([self(*p, front), self(*q, front), self(*q, back), self(*p, back)], color)

    def corbels(self, a, b, y, pitch, size=.15, reach=.23):
        n = max(1, round((b-a)/pitch))
        for i in range(n):
            c = a+(b-a)*(i+.5)/n
            x, z = c-size/2, c+size/2
            points = [(0, y-size*1.57), (reach, y)]
            for (d, h), (e, k) in zip(points, points[1:]):
                emit([self(x, h, d), self(z, h, d), self(z, k, e), self(x, k, e)], TRIM)
            for j, side in ((x, -1), (z, 1)):
                emit([self(j, y)] + [self(j, h, d) for d, h in points], TRIM,
                     hint=WORLD.d(side*self.dx, side*self.dz))


def outline(r, spring, n, cx=0, rise=None):
    rise = r if rise is None else rise
    return [(cx-r*cos(i*pi/n), spring+rise*sin(i*pi/n)) for i in range(n+1)]


def ribbon(f, outer, inner, d, e, color, key=None):
    """Follow a clockwise opening from its left jamb to the right jamb."""
    n = len(outer)-1
    for i in range(n):
        a, b = outer[i:i+2]
        c, g = inner[i:i+2]
        t = [patch(key, k/n, h) for k, h in ((i, 0), (i+1, 0), (i+1, 1), (i, 1))] if key else None
        emit([f(*a, d), f(*c, e), f(*g, e), f(*b, d)], color, t, smooth=key is None)


def backing(f, path, d, material, origin=0, color=WHITE):
    if material is None:
        return
    if material in ('stone', 'brick'):
        f.poly(path[::-1], d, material, color, origin)
        return
    lo, hi = min(y for x, y in path), max(y for x, y in path)
    a, b = min(x for x, y in path), max(x for x, y in path)
    coords = [patch(material, (x-a)/(b-a), (h-lo)/(hi-lo)) for x, h in path]
    if material in ('glass', 'night'):
        color = 0x3e6aa8 if material == 'night' else 0x526478
    emit([f(x, h, d) for x, h in reversed(path)], color, coords[::-1], glow=material == 'night')


def opening(f, w, low, top, r, sill, spring, infill='glass', tex='stone',
            depth=.19, n=8, trim=0, shade=WHITE, rise=None, open_back=False):
    """Cut one masonry bay, optionally leaving a real through opening."""
    arc = outline(r, spring, n, rise=rise)
    h = w/2
    base = low if tex == 'brick' else 0
    f.panel(-h, h, low, sill, 0, tex, shade, base)
    for a, b in ((-h, -r), (r, h)):
        f.panel(a, b, sill, top, 0, tex, shade, base)
    left, right = (-r, top), (r, top)
    for i in range(n):
        f.poly([arc[i], arc[i+1], left if i < n//2 else right], 0, tex, shade, base)
    f.poly([arc[n//2], right, left], 0, tex, shade, base)
    path = [(-r, sill)] + arc + [(r, sill)]
    if trim:
        curve = outline(r+trim, spring, n, rise=(rise or r)+trim)
        ribbon(f, curve, arc, .021, .021, WHITE, 'arch')
    ribbon(f, path, path, 0, -depth, 0x938474)
    emit([f(-r, sill, 0), f(r, sill, 0), f(r, sill, -depth), f(-r, sill, -depth)], TRIM)
    if open_back:
        # A darker inner arch is visible through the opposite side.
        inside = Face(f.x, f.z, -f.dx, -f.dz).offset(d=depth)
        inside.panel(-h, -r, sill, top, color=SHADOW)
        inside.panel(r, h, sill, top, color=SHADOW)
        inside.poly(arc + [right, left], color=SHADOW)
    backing(f, path, -depth, infill, sill, shade)
    return arc


def pair(f, width, low, top, radius, base, spring, sill, shoulder,
         win=.32, depth=.18, bright=False, glazed=True, through=False):
    """Brick infill with two real arched holes inside a larger reveal."""
    outer = opening(f, width, low, top, radius, base, spring, None,
                    depth=depth, n=12, trim=min(.20, width/2-radius-.01))
    inner = f.offset(d=-depth)
    inner.panel(-radius, radius, base, sill, 0, 'brick', WHITE, base)
    finish = ('night' if bright else 'glass') if glazed else None
    for side in (-1, 1):
        # Join the nested half-arches with a narrow brick fan.
        a, b = (-radius, 0) if side < 0 else (0, radius)
        c = side*(win+.064)
        arc = outline(win, shoulder, 6, c)
        edge = outer[:7] if side < 0 else outer[6:]
        for i in range(6):
            inner.poly([arc[i], arc[i+1], edge[i+1], edge[i]], 0, 'brick', WHITE, base)
        path = [(c-win, sill)]+arc+[(c+win, sill)]
        inner.poly([(a, sill), path[0], arc[0], edge[0]], 0, 'brick', WHITE, base)
        inner.poly([path[-1], (b, sill), edge[-1], arc[-1]], 0, 'brick', WHITE, base)
        reveal = .24 if through else .135
        ribbon(inner, path, path, 0, -reveal, 0x6f4940)
        backing(inner, path, -reveal, finish)
        if through:
            # Only the intrados is sunlit, with an unobstructed view through the tower.
            for i in range(6):
                inner.poly([edge[i], edge[i+1], arc[i+1], arc[i]], -reveal, None, SHADOW)
    p = 2*win+.14
    inner.box(-p, p, sill-.11, sill+.014, -.24 if through else -.15, .095, TRIM)
    column(inner, 0, sill, shoulder, .084 if through else .074, .015)
    inner.box(-.104, .104, shoulder-.13, shoulder-.04, -.074, .112, LIGHT)


def column(f, x, low, top, radius, d, n=6):
    for i in range(n):
        a, b = pi*2*i/n, pi*2*(i+1)/n
        p, q = x+radius*sin(a), x+radius*sin(b)
        t, u = d+radius*cos(a), d+radius*cos(b)
        emit([f(p, low, t), f(q, low, u), f(q, top, u), f(p, top, t)], TRIM, smooth=True)


def oculus(f, w, bottom, top, middle, radius):
    """Circular opening, with real soffit and a patterned leaded pane."""
    ring = [(radius*cos(i*pi/12), middle+radius*sin(i*pi/12)) for i in range(24)]
    corners = [(w/2, top), (-w/2, top), (-w/2, bottom), (w/2, bottom)]
    for i, p in enumerate(ring):
        q, c = ring[(i+1) % 24], corners[i//6]
        f.poly([p, c, q])
        if i % 6 == 0:
            f.poly([p, corners[i//6-1], c])
    loop = list(reversed(ring+[ring[0]]))
    trim = [(x*1.17, middle+(h-middle)*1.17) for x, h in loop]
    ribbon(f, trim, loop, .018, .018, WHITE, 'arch')
    ribbon(f, loop, loop, 0, -.30, SHADOW)
    backing(f, ring[::-1], -.30, 'rose')


def cross(f, y, h, w, bar, color):
    """Plain Latin cross. The wood cross has a separate little roof."""
    for side in (1, -1):
        face = f if side > 0 else Face(f.x, f.z, -f.dx, -f.dz)
        face.box(-bar/2, bar/2, y, y+h, 0, bar*.5, color)
        face.box(-w/2, w/2, y+h*.74-bar/2, y+h*.74+bar/2, 0, bar*.63, color)


def pitch(f, a, b, run, y, rise, shade=TILE, hip=0, thick=.155):
    """Tiled roof plane, with a shaded fascia and soffit."""
    points = [(a, y, 0), (b, y, 0), (b-hip, y+rise, -run)]
    if b-a > 2*hip+.001:
        points += [(a+hip, y+rise, -run)]
    def pt(p, h=0):
        return f(p[0], p[1]+h, p[2])
    coords = [uv('tile', p[0], 1 if p[2] < 0 else 0) for p in points]
    emit([pt(p) for p in points], shade, coords)
    emit([pt(p, -thick) for p in points[::-1]], LEAD)
    for i, p in enumerate(points):
        q = points[(i+1) % len(points)]
        if i == 0 or (not hip and p[2] != q[2]):
            emit([pt(p, -thick), pt(q, -thick), pt(q), pt(p)],
                 RIDGE if i == 0 and shade == TILE else LEAD)


def sloping(f, a, b, y0, y1, thickness, d, reach, color):
    """Small pitched coping on the rake of a gable."""
    p = [(a, y0), (b, y1), (b, y1+thickness), (a, y0+thickness)]
    f.poly(p, d, None, color)
    for i in (0, 2):
        u, v = p[i:i+2]
        emit([f(*u, d), f(*v, d), f(*v, d-reach), f(*u, d-reach)], color)


def gable(f, w, eave, height, coping=LIGHT):
    f.poly([(-w/2, eave), (w/2, eave), (0, height)])
    for a, b, y, t in ((-w/2-.055, 0, eave, height), (0, w/2+.055, height, eave)):
        sloping(f, a, b, y, t, .165, .10, .29, coping)


def four_sides(x, z, hx, hz):
    yield Face(x, z+hz), hx
    yield Face(x+hx, z, 0, -1), hz
    yield Face(x, z-hz, -1, 0), hx
    yield Face(x-hx, z, 0, 1), hz


def pyramid(x, z, span, y, lift, shade=SLATE):
    for f, h in four_sides(x, z, span, span):
        pitch(f, -h, h, h, y, lift, shade, h)
        for i in (-1, 1):
            a = f(i*h, y, 0)
            b = f(0, y+lift, -h)
            emit([a, b, f(i*h*.9, y+.015, 0)], shade, hint=(0, 1, 0))


def pipe(f, a, lo, hi):
    f.box(a-.052, a+.052, lo, hi, 0, .122, LEAD)
    for h in (lo+.44, hi-.26):
        f.box(a-.072, a+.072, h, h+.065, .008, .14, GRAY)


def cornice(f, a, b, h, pitch=.77, size=.16):
    f.box(a, b, h-.21, h-.09, 0, .21, SHADOW, ends=False)
    f.box(a, b, h-.09, h, .01, .31, LEAD, ends=False)
    f.corbels(a, b, h-.2, pitch, size)


# Metres in the local frame, with the long centreline at v = -0.11.
AISLE = 8.58
HALF_NAVE = 4.26
LOW_EAVE = 7.08
HIGH_EAVE = 12.38
CROWN = 14.81
CENTRE = 6.415
CROSS_HALF = 4.48
WEST = -30.49
PORCH = -23.79
RETURN = -1.20


def entrance(f, width, floor, eave, ridge, west, north=False):
    """The porticoes face the two courts. Doors are set into the footprint."""
    radius = 1.11 if west else .97
    y = floor + 2.52
    upper = 6.18 if west else 4.84
    facade, full = f, width
    if north:
        # At the foot of the wall the mapped lane cuts across this corner.
        # Place the entrance just east of the bevel. Keep the gable above.
        f = facade.offset(-.64)
        width = 2.72
        facade.panel(-full/2, -2, FLOOR, 3.10)
        facade.panel(-full/2, full/2, 3.10, upper)
        facade.box(-full/2, -2, y-.095, y+.04, 0, .11, TRIM)
        facade.box(-full/2, -2, floor+.46, floor+.61, 0, .055, TRIM)
    opening(f, width, FLOOR, 3.10 if north else upper, radius, floor, y, 'door',
            depth=.74, n=12, trim=.24)
    arc = outline(radius, y, 12)
    inset = outline(radius-.115, y, 12)
    ribbon(f, arc, inset, -.125, -.19, TRIM)
    ribbon(f, inset, inset, -.19, -.65, SHADOW)
    for side in (-1, 1):
        a = side*(radius-.053)
        f.box(a-.055, a+.055, floor, y, -.71, -.157, TRIM)
        handle = side*.099
        f.box(handle-.022, handle+.022, floor+.82, floor+1.53, -.75, -.65, BRONZE)
        x, z = sorted([side*radius, side*width/2])
        f.box(x, z, y-.095, y+.04, 0, .11, TRIM)
        f.box(x, z, floor+.46, floor+.61, 0, .055, TRIM)
    f.box(-radius, radius, floor-.51, floor+.035, -.75, .10, TRIM)
    f, width = facade, full
    count = 3 if west else 2
    pitch_size = .84
    span = count*pitch_size
    for i in range(count):
        p = f.offset((i-(count-1)/2)*pitch_size)
        opening(p, pitch_size, upper, eave, .336, upper+.29, eave-.99, 'glass',
                depth=.17, n=8, trim=.063)
        if i:
            column(p, -pitch_size/2, upper+.29, eave-1.04, .083, .015)
    for a, b in ((-width/2, -span/2), (span/2, width/2)):
        f.panel(a, b, upper, eave)
    f.box(-span*.55, span*.55, upper+.185, upper+.285, 0, .144, TRIM)
    gable(f, width, eave, ridge)
    if west:
        f.box(-.09, .09, 3.45, 5.49, .0, .165, WOOD)
        f.box(-.79, .79, 4.91, 5.07, 0, .19, WOOD)
        for a, b, h, k in ((-1.19, 0, 5.43, 6.02), (0, 1.19, 6.02, 5.43)):
            sloping(f, a, b, h, k, .115, .75, .75, WOOD)
            sloping(f, a, b, h+.11, k+.11, .065, .79, .79, LEAD)


def west_portal(side):
    extent = 13.31 if side > 0 else 12.43
    floor = -1.72 if side > 0 else -.49
    width = PORCH-WEST
    cx = .5*(WEST+PORCH)
    low, high = 9.62, 11.67
    front = Face(cx, side*extent, side, 0)
    entrance(front, width, floor, low, high, True, north=side < 0)
    # One solitary light and one bifora face the rounded western end.
    f = Face(WEST, 0, 0, 1)
    rear = 6.34
    mid = rear+3.0
    sill = 3.10 if side < 0 else FLOOR
    pair(f.offset(side*(rear+mid)/2), mid-rear, sill, low, 1.26, max(sill, floor+1.34),
         6.31, 4.16, 5.86, .351)
    opening(f.offset(side*(mid+extent)/2), extent-mid, sill, low, .345, 4.16, 5.86)
    f.box(side*(mid+extent)/2-.49, side*(mid+extent)/2+.49, 4.04, 4.16, 0, .12, TRIM)
    if side < 0:
        f.panel(-AISLE, -rear, FLOOR, sill)
        a = (cx-.72, -extent)
        b = (WEST, -AISLE)
        face, w = facet(Face(0, 0), a, b)
        face.panel(-w/2, w/2, FLOOR, sill)
        face.box(-w/2, w/2, 2.98, 3.11, 0, .067, TRIM)
        emit([front(.72, sill), front(width/2, sill), f(-AISLE, sill)], SHADOW,
             hint=(0, -1, 0))
    back = Face(PORCH, side*.5*(AISLE+extent), 0, -1)
    back.panel(-(extent-AISLE)/2, (extent-AISLE)/2, FLOOR, low)
    gable(Face(cx, side*4.1, -side), width, low, high)
    for x, norm in ((WEST, -1), (PORCH, 1)):
        edge = Face(x, side*(extent+4.13)/2, 0, -norm)
        d = (extent-4.13)/2
        pitch(edge.offset(d=.16), -d-.105, d+.105, width/2+.16, low+.105, high-low+.055)
        edge.box(-d, d, low-.13, low, 0, .17, LEAD)
    pipe(Face(WEST, 0, 0, 1), side*6.47, floor+.05, low)


def aisle_bays(f, width, count, levels):
    """Paired sash lights, round heads and intermediate rainwater pipes."""
    bay = width/count
    for j in range(count):
        p = f.offset(-width/2+(j+.5)*bay)
        base = levels[j]+.65
        pair(p, bay, FLOOR, LOW_EAVE, bay*.368, base, 4.34, 3.11, 4.59,
             bright=j % 3 != 1)
        p.box(-bay*.374, bay*.374, base-.13, base, 0, .068, TRIM)
        for side in (-1, 1):
            a, b = sorted([side*bay*.37, side*bay*.5])
            p.box(a, b, 4.273, 4.37, .0, .082, TRIM, ends=False)
        if j and j % 2 == 0:
            pipe(p, -bay/2, levels[j]+.07, LOW_EAVE-.012)
    cornice(f, -width/2, width/2, LOW_EAVE, .82, .175)


def nave(side):
    width = RETURN-PORCH
    f = Face((RETURN+PORCH)/2, side*AISLE, side)
    # Origin-relative terrain along each aisle, rounded down to the nearest course.
    levels = [-1.57, -1.5, -1.34, -1.08, -.51, .15] if side > 0 else [-.28]*6
    aisle_bays(f, width, 6, levels)
    start, end = -28.635, CENTRE-CROSS_HALF
    length = end-start
    upper = Face((start+end)/2, side*HALF_NAVE, side)
    n = 28
    bay = length/n
    for j in range(n):
        p = upper.offset((j-(n-1)/2)*bay)
        glass = ('night' if j % 12 else 'glass') if j % 4 == 0 else 'brick'
        opening(p, bay, 9.26, HIGH_EAVE, bay*.418, 9.83, 11.35, glass,
                depth=.19 if glass != 'brick' else .115, n=6)
        if glass != 'brick':
            p.box(-bay*.46, bay*.46, 9.73, 9.83, -.03, .082, TRIM)
    cornice(upper, -length/2, length/2, HIGH_EAVE, .88)
    upper.box(-length/2, length/2, 9.46, 9.65, .0, .145, GRAY)
    pitch(upper.offset(d=.27), -length/2-.105, length/2+.025, HALF_NAVE+.27,
          HIGH_EAVE+.045, CROWN-HIGH_EAVE)
    # Diagonal valley where the lower nave roof meets the transept.
    right = CENTRE-CROSS_HALF
    start = PORCH-.03
    pts = [(start, AISLE+.34, LOW_EAVE+.04), (RETURN, AISLE+.34, LOW_EAVE+.04),
           (right, HALF_NAVE, 9.50), (start, HALF_NAVE, 9.50)]
    roof_skin(pts, side, 0)


def roof_skin(points, side, along):
    def xyz(p, delta=0):
        return WORLD.p(p[0], p[2]+delta, p[1]*side)
    low, high = min(p[2] for p in points), max(p[2] for p in points)
    emit([xyz(p) for p in points], TILE,
         [uv('tile', p[along], (p[2]-low)/(high-low)) for p in points], (0, 1, 0))
    emit([xyz(p, -.14) for p in points], LEAD, hint=(0, -1, 0))
    a, b = points[:2]
    normal = (0, side) if along == 0 else (-1, 0)
    emit([xyz(a, -.14), xyz(b, -.14), xyz(b), xyz(a)], RIDGE, hint=WORLD.d(*normal))


def turret(x, z, half, cap, closed=False, ground=FLOOR):
    spring = cap-.98
    sill = cap-2.68
    for f, w in four_sides(x, z, half, half):
        f.panel(-w, w, ground, sill, color=STONE)
        if not closed:
            for x0 in (-w*.26, w*.26):
                f.panel(x0-.046, x0+.046, sill-.81, sill-.09, .022, None, GRAY)
        opening(f, w*2, sill, cap, .42*w, sill, spring, 'louvre' if closed else None,
                depth=.23 if closed else .41, open_back=not closed, n=6)
        f.box(-w-.05, w+.05, sill-.125, sill+.013, 0, .075, TRIM, ends=False)
        for a, b in ((-w, -.42*w), (.42*w, w)):
            f.box(a, b, spring-.092, spring+.006, 0, .066, LIGHT, ends=False)
        if ground < 1:
            f.box(-w-.05, w+.05, 2.13, 2.31, 0, .091, TRIM, ends=False)
    pyramid(x, z, half+.19, cap+.10, .65)


def bay_line(f, a, b, n, low, high, sill, spring, material, fraction=.404,
             depth=.165, shaft=True):
    w = (b-a)/n
    for i in range(n):
        p = f.offset(a+(i+.5)*w)
        opening(p, w, low, high, w*fraction, sill, spring, material, depth=depth, n=6)
        if shaft and i:
            column(p, -w/2, sill-.05, spring, min(.087, w*.091), .008)
    f.box(a, b, sill-.13, sill, 0, .102, TRIM)


def facet(f, a, b):
    """Return a façade along one chord of an apse."""
    x, d = a
    du, dv = b[0]-x, b[1]-d
    w = hypot(du, dv)
    centre = f.offset(x+du/2, d+dv/2)
    return Face(centre.x, centre.z, (du*f.dx-dv*f.dz)/w, (du*f.dz+dv*f.dx)/w), w


def apse(f, points, cap, east=False, chapel=False):
    """Round-ended western recess, polygonal eastern projection and two chapels."""
    spring, base, rise = cap-1.80, cap-4.46, 1.43
    if chapel:
        spring, base, rise = cap-1.48, cap-3.85, 1.13
    apex = f(0, cap+rise)
    for i, (a, b) in enumerate(zip(points, points[1:])):
        p, w = facet(f, a, b)
        panel = p.offset(-w/2)
        if east:
            p.panel(-w/2, w/2, FLOOR, base)
            p.box(-w/2, w/2, .91, 1.10, 0, .09, TRIM)
        elif chapel:
            if i == 1:
                opening(p, w, FLOOR, base, .51, base-2.39, base-1.46, 'glass')
                p.box(-.63, .63, base-2.53, base-2.39, 0, .09, TRIM)
            else:
                p.panel(-w/2, w/2, FLOOR, base)
        else:
            opening(p, w, FLOOR, base, w*.44, 1.05, base-1.89, 'stone', depth=.086)
            p.box(-w/2, w/2, .93, 1.11, 0, .113, TRIM)
        bay_line(p, -w/2, w/2, 3 if not chapel else 2, base, cap, base, spring,
                 'brick', depth=.49 if east else .14)
        if east:
            p.panel(-w/2, w/2, base, spring+.53, -.46, 'brick', 0x684636, base)
        if i:
            column(panel, 0, -.84, cap, .113, 0)
        cornice(p, -w/2, w/2, cap, .56, .20)
        # Dark tile sector and raised hip with its own radial direction.
        outer = [f(x*1.055, cap+.035, d*1.08+.08) for x, d in (a, b)]
        emit(outer+[apex], SLATE, [uv('tile', x, h) for x, h in ((0, 0), (w, 0), (w/2, 1))])
        edge = [f(x*1.055, cap-.135, d*1.08+.08) for x, d in (a, b)]
        emit([edge[0], edge[1], outer[1], outer[0]], LEAD)
        emit([edge[1], edge[0], apex], LEAD)
        ridge = f(0, cap+rise+.115)
        for j in range(0, 8):
            x, d = (a[0]+(b[0]-a[0])*j/8)*1.055, (a[1]+(b[1]-a[1])*j/8)*1.08+.08
            p0, p1 = f(x-.047, cap+.034, d+.044), f(x+.047, cap+.034, d-.044)
            tip = f(x, cap+(.153 if j == 0 else .106), d)
            emit([p0, tip, ridge], GRAY, hint=(0, 1, 0))
            emit([tip, p1, ridge], LEAD, hint=(0, 1, 0))


def rounded(width, projection, n=3):
    angle = 2*math.atan(projection/width)
    r = width/sin(angle)
    return [(r*sin(angle*(i*2/n-1)), r*(cos(angle*(i*2/n-1))-cos(angle)))
            for i in range(n+1)]


def west_end():
    f = Face(-28.78, 0, 0, 1)
    w = 8.08
    apse(f, rounded(4.04, 1.704), 7.78)
    f.panel(-w/2, w/2, 7.55, 9.45)
    for i in (-1, 0, 1):
        pair(f.offset(i*w/3), w/3, 9.45, 11.73, .94, 9.66, 10.61, 9.66,
             10.41, .36, bright=i == 0)
    oculus(f, w, 11.73, 13.88, 12.91, .884)
    gable(f, w, 13.88, CROWN+.34)
    for s in (-1, 1):
        turret(-29.34, s*5.19, 1.15, 14.96, True)
        # The two front turrets hide the outer corners of the gable.
        ret = Face(-28.54, s*4.04, s)
        ret.panel(-.48, .48, HIGH_EAVE, 13.90)


def east_end():
    end = 26.09
    f = Face(end, 0, 0, -1)
    apse(f, [(-4.04, 0), (-1.57, 2.38), (1.57, 2.38), (4.04, 0)], 11.61, True)
    f.panel(-4.04, 4.04, 11.45, 13.18)
    gable(f, 8.08, 13.18, CROWN+.08, GRAY)
    cross(f.offset(d=.016), CROWN+.19, .74, .52, .119, TRIM)
    for s in (-1, 1):
        turret(26.32, s*5.18, 1.14, 14.76)
        ret = Face(26.90, s*7.45, 0, -1)
        ret.panel(-1.13, 1.13, FLOOR, 7.28)
        ret.poly([(-1.13, 7.28), (1.13, 7.28), (s*1.13, 8.22)])
        ret.box(-1.13, 1.13, 2.17, 2.30, 0, .103, TRIM)
        # An ashlar buttress returns from the arcade to the chapel.
        corner = Face(12.47, s*AISLE, s)
        corner.panel(-1.47, 1.47, FLOOR, 7.02)
        corner.box(-1.47, 1.47, 2.17, 2.30, 0, .106, TRIM)
        corner.corbels(-1.47, 1.47, 6.82, .72)
        pitch(corner.offset(d=.29), -1.47, 1.47, 2.69, 7.05, 1.22)
        Face(13.985, s*7.42, 0, 1).panel(-1.16, 1.16, FLOOR, 7.0)
        upper = Face(12.47, s*6.26, s)
        upper.panel(-1.47, 1.47, 8.09, HIGH_EAVE)
        cornice(upper, -1.47, 1.47, HIGH_EAVE)
        # Close the short seam behind the two roof planes.
        Face(12.55, s*7.42, 0, -1).panel(-1.17, 1.17, 7.00, HIGH_EAVE)

        side = Face((26.90+13.94)/2, s*AISLE, s)
        width = 26.90-13.94
        bay_line(side, -width/2, width/2, 10, FLOOR, 7.02, 2.30, 5.71, 'brick')
        cornice(side, -width/2, width/2, 7.02, .68)
        pitch(side.offset(d=.29), -width/2, width/2, 2.69, 7.05, 1.22)
        rear = Face((25.18+13.94)/2, s*6.26, s)
        span = 25.18-13.94
        for i in (-1, 0, 1):
            pair(rear.offset(i*span/3), span/3, 7.93, HIGH_EAVE, 1.29,
                 8.42, 10.47, 9.05, 10.40, .34, bright=i == 0)
        cornice(rear, -span/2, span/2, HIGH_EAVE)
        x0 = CENTRE+CROSS_HALF
        roof = Face((x0+end)/2, s*6.52, s)
        pitch(roof, -(end-x0)/2-.14, (end-x0)/2+.14, 6.52, HIGH_EAVE+.12, 2.36)



def transept(side):
    end = 21.27
    doorway = 17.14
    width = end-doorway
    front = Face(RETURN, side*(end+doorway)/2, 0, 1)
    floor = -.88 if side > 0 else -.51
    entrance(front, width, floor, 7.21, 9.37, False)
    # The small return entrance projects from the west wall of the transept.
    mid = (RETURN+1.69)/2
    run = (1.69-RETURN)/2
    for v, d in ((doorway, -side), (end, side)):
        wall = Face(mid, side*v, d)
        if v == end:
            opening(wall.offset(-d*(run-.77)), 1.54, FLOOR, 7.21, .255, 3.27, 4.92)
        else:
            wall.panel(-run, run, LOW_EAVE, 7.21)
        pitch(wall.offset(d=.17), -run-.053, run+.053, width/2+.17, 7.28, 2.16)

    lower = Face(RETURN, side*(AISLE+doorway)/2, 0, 1)
    aisle_bays(lower, doorway-AISLE, 2, [.15, -.52] if side > 0 else [-.58, -.42])
    top = CENTRE-CROSS_HALF
    roof_skin([(RETURN-.34, AISLE+.34, LOW_EAVE+.04),
               (RETURN-.34, doorway+.11, LOW_EAVE+.04),
               (top, doorway+1.35, 9.50), (top, HALF_NAVE, 9.50)], side, 1)
    # Transverse clerestory. Small punched openings run across red brick.
    length = end-2.23-CROSS_HALF
    f = Face(top, side*(end-2.23+CROSS_HALF)/2, 0, 1)
    n = 13
    for i in range(n):
        bay = length/n
        p = f.offset((i-(n-1)/2)*bay)
        opening(p, bay, 9.30, HIGH_EAVE, .282, 9.94, 10.70,
                'night' if i % 3 == 1 else 'glass', 'brick', depth=.156, n=6)
    f.box(-length/2, length/2, 9.59, 9.76, 0, .11, GRAY)
    cornice(f, -length/2, length/2, HIGH_EAVE, .81, .143)
    length = end-CROSS_HALF
    upper = Face(top, side*(end+CROSS_HALF)/2, 0, 1)
    pitch(upper.offset(d=.22), -length/2+.096, length/2-.096, CROSS_HALF+.22,
          HIGH_EAVE+.085, CROWN-HIGH_EAVE-.045)
    east = Face(CENTRE+CROSS_HALF, side*(end+CROSS_HALF)/2, 0, -1)
    pitch(east.offset(d=.22), -length/2+.088, length/2-.088, CROSS_HALF+.22,
          HIGH_EAVE+.085, CROWN-HIGH_EAVE-.045)
    east.offset(side*1.12).panel(-length/2+1.12, length/2-1.12, 10.31, HIGH_EAVE)
    Face(CENTRE, side*CROSS_HALF, side).panel(-4.53, 4.53, 9.10, HIGH_EAVE)
    # Two narrow belfries flank the gabled end, overlooking the courts.
    outside = Face(CENTRE, side*(end-.11), side)
    # Tie both little turrets into the full-height wall.
    Face(1.18, side*(end-1.92), -side).panel(-1.08, 1.08, 7.02, 12.1)
    wing = Face(CENTRE+6.205, side*(end-1.34), 0, -1)
    wing.panel(-1.10, 1.10, FLOOR, 12.30)
    for s in (-1, 1):
        turret(CENTRE+s*5.17, side*(end-1.19), 1.08, 14.39)
        shoulder = outside.offset(s*2.89)
        opening(shoulder, 2.40, FLOOR, 10.55, .325, 4.03, 5.80)
    pair(outside, 3.38, FLOOR, 10.55, 1.39, .47, 7.69, 5.91, 7.58, .415, bright=True)
    oculus(outside, 8.18, 10.55, 13.44, 11.87, .827)
    gable(outside, 8.18, 13.44, CROWN+.08, GRAY)
    # East chapel. Keep the southern end clear of the adjacent chunk building.
    back = Face(12.55, side*14.81, 0, -1)
    apse(back, rounded(2.12, 1.42), 8.96, chapel=True)
    for sign in (-1, 1):
        p = back.offset(sign*4.19)
        opening(p, 4.14, FLOOR, 10.54, 1.43, -.48, 7.43, 'brick', depth=.107, trim=.17)
    back.panel(-2.12, 2.12, 8.68, 10.54)
    cornice(back, -6.26, 6.26, 10.54, .75)
    pitch(back.offset(d=.33), -6.28, 6.28, 2.51, 10.63, 1.51)
    Face(11.69, side*8.56, -side).panel(-.86, .86, FLOOR, 10.54)
    Face(11.69, side*19.24, side).panel(-.86, .86, 8.61, 10.54)


def small_lantern():
    """Smaller hip roof seen beyond the transept, position estimated."""
    x, z, r = 13.52, 4.53, 2.24
    for p, w in four_sides(x, z, r, r):
        p.panel(-w, w, 9.4, 13.50)
        bay_line(p, -w, w, 3, 13.50, 15.82, 13.56, 14.87, 'louvre', .33,
                 depth=.255, shaft=False)
        cornice(p, -w, w, 15.82, .59, .173)
    pyramid(x, z, r+.29, 15.90, 1.31, TILE)


def crossing():
    """Open belfry. Daylight passes between the two columns on every face."""
    cap = 19.62
    for f, w in four_sides(CENTRE, 0, CROSS_HALF, CROSS_HALF):
        for s in (-1, 1):
            p = f.offset(s*w/2)
            opening(p, w, 10.68, 15.64, 1.61, 11.09, 13.34, 'stone',
                    depth=.17, n=8, trim=.228)
            q = p.offset(d=-.141)
            # A dark louvred return inside the shallow blind arch.
            arc = outline(.43, 13.66, 6)
            backing(q, [(-.43, 12.49)]+arc+[(.43, 12.49)], 0, 'louvre')
            q.box(-.56, .56, 12.37, 12.49, 0, .19, TRIM)
        f.box(-w-.05, w+.05, 15.49, 15.69, 0, .124, TRIM, ends=False)
        # Three blind arches and two paired openings in each face.
        middle = 1.50
        bay = w-middle*1.5
        for j in (-1, 0, 1):
            opening(f.offset(j*(middle+bay)), middle, 15.64, cap, .50,
                    15.68, 18.05, 'stone', depth=.152, n=6)
        for j in (-1, 1):
            pair(f.offset(j*(middle+bay)/2), bay, 15.64, cap, .97, 15.69, 17.89,
                 15.69, 17.86, .381, depth=.15, glazed=False, through=True)
        cornice(f, -w, w, cap, .615, .228)
        # The inner lining is darker. Its two pairs of through arches mirror
        # the outer masonry, so the far windows stay visible at an angle.
        reverse = Face(f.x, f.z, -f.dx, -f.dz).offset(d=.404)
        reverse.panel(-w, w, 14.84, 15.67, 0, None, SHADOW)
        reverse.panel(-w, w, 18.38, cap, 0, None, SHADOW)
        for sign in (-1, 1):
            centre = sign*(middle+bay)/2
            a, b = sorted((sign*w, centre+sign*.825))
            reverse.panel(a, b, 15.65, 18.39, 0, None, SHADOW)
        reverse.panel(-(middle+bay)/2+.825, (middle+bay)/2-.825,
                      15.65, 18.39, 0, None, SHADOW)
    emit([WORLD.p(a, 15.59, b) for a, b in [(CENTRE-CROSS_HALF, -CROSS_HALF),
          (CENTRE-CROSS_HALF, CROSS_HALF), (CENTRE+CROSS_HALF, CROSS_HALF),
          (CENTRE+CROSS_HALF, -CROSS_HALF)]], LEAD)
    pyramid(CENTRE, 0, CROSS_HALF+.36, cap+.06, 1.82, TILE)
    cross(Face(CENTRE, 0, 0, -1), cap+1.82, 1.46, .772, .057, IRON)


def soften_recesses(obj):
    """Bake only short-range sky occlusion into the stone vertex colours."""
    mesh = obj.data
    bvh = BVHTree.FromPolygons([v.co for v in mesh.vertices],
                                [p.vertices for p in mesh.polygons])
    weights = {}
    colors = mesh.color_attributes['Col'].data
    uvs = mesh.uv_layers.active.data
    for face in mesh.polygons:
        if uvs[face.loop_start].uv.y >= .707:
            continue
        normal = face.normal.copy()
        along = normal.orthogonal().normalized()
        across = normal.cross(along)
        rays = [(normal*.58+along*cos(i*pi/4)+across*sin(i*pi/4)).normalized()
                for i in range(8)]
        for k in face.loop_indices:
            vid = mesh.loops[k].vertex_index
            key = (vid, *[round(n, 2) for n in normal])
            if key not in weights:
                centre = mesh.vertices[vid].co+normal*.014
                count = sum(bvh.ray_cast(centre, direction, .64)[0] is not None
                            for direction in rays)
                weights[key] = (1, .70, .48)[count//3]
            factor = weights[key]
            if factor < 1:
                r, g, b, alpha = colors[k].color
                colors[k].color = (r*factor, g*factor, b*factor, alpha)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    out.mkdir(parents=True, exist_ok=True)
    gp.BUILD = str(out)
    west_end()
    east_end()
    for side in (-1, 1):
        west_portal(side)
        nave(side)
        transept(side)
    crossing()
    small_lantern()

    for name, acc in (('Granite', body), ('Lights', lit)):
        print(name, sum(len(p)-2 for p in acc.f), 'triangles')
    # Store normalized UVs for 16-bit meshopt encoding and restore the
    # repeating U coordinate with the standard glTF texture transform.
    body.uv = [((u+4)/8, v) for u, v in body.uv]
    assert all(0 <= u <= 1 and 0 <= v <= 1 for u, v in body.uv)
    exterior = gp.material('Anglican Masonry', save_image('granite', make_atlas()), .83)
    tree = exterior.node_tree
    tex = next(node for node in tree.nodes if node.type == 'TEX_IMAGE')
    mapper = tree.nodes.new('ShaderNodeMapping')
    coords = tree.nodes.new('ShaderNodeTexCoord')
    mapper.inputs['Scale'].default_value[0] = 8.
    mapper.inputs['Location'].default_value[0] = -4.
    tree.links.new(coords.outputs['UV'], mapper.inputs['Vector'])
    tree.links.new(mapper.outputs['Vector'], tex.inputs['Vector'])
    soften_recesses(gp.make_obj('Church', body, exterior))
    # loadNear disables shadows on emissive meshes. Limit that to glass.
    panes = save_image('panes', glazing(64, 128)*np.array([1.33, .955, .69]))
    lamp = gp.material('Anglican Glass', panes, .38)
    tree = lamp.node_tree
    tex = next(node for node in tree.nodes if node.type == 'TEX_IMAGE')
    shader = tree.nodes['Principled BSDF']
    tree.links.new(tex.outputs['Color'], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1.
    gp.make_obj('Clerestory', lit, lamp)
    bpy.ops.export_scene.gltf(filepath=str(out/'raw.glb'), export_format='GLB',
                              export_yup=True, export_apply=True, export_animations=False,
                              export_image_format='AUTO', export_vertex_color='ACTIVE')


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    build(Path(argv[0] if argv else 'build/anglican').resolve())
