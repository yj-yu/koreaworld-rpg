"""Jeongdong First Methodist Church, Bethel Chapel, Seoul. Blender 4.3, MIT.

From the project root, choose an empty output directory:
  blender -b -t 1 --python-exit-code 1 -P scripts/blender/walk_jeongdong.py -- build/jeongdong
  cp build/jeongdong/raw.glb build/jeongdong/church-jeongdong.glb
  node scripts/compress-heroes.mjs build/jeongdong/church-jeongdong.glb

Site: data/palaces/overture-churches.json (Overture Maps 2026-11-18.0,
OpenStreetMap contributors, ODbL), public/data/landmarks-meta.json. The model
uses the existing two collision rectangles, rotation and DEM-relative origin.
Local +u faces NE along the nave, +v faces the SE entry court. The tower sits
in both rectangles. The old 25 m estimate includes an unsupported tall spire.
The existing 19.71 m tower collider sets the height of the corner finials.

Visual references only. No image data, lettering, logos or scanned geometry.
* Korea Heritage Service, Seoul Jeongdong Church, photos dated 2015-09-25.
  https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1331102560000
  https://www.heritage.go.kr/unisearch/images/history_site/2021042116542900.JPG
  SE court, tower, side gable, central door. The same series also shows:
  2021042116542700.JPG NW return, 2021042116542702.JPG and ...2703.JPG SW
  junction, ...2802.JPG gate, ...2901.JPG jambs, ...3000.JPG and ...3001.JPG
  raised entry and sashes, ...3004.JPG court elevation.
* https://commons.wikimedia.org/wiki/File:Jeongdong_First_Church.JPG
  2010-08-08, SE belfry and two rows of louvres.
  https://commons.wikimedia.org/wiki/File:정동교회_정문방향_사진.jpg
  2017-02-12, SE approach and NE oculus over the central lancet.
* https://tong.visitkorea.or.kr/cms/resource/56/1569256_image2_1.jpg
  Korea Tourism Organization, 2010-07-24, two entrances below the tower.
  https://tong.visitkorea.or.kr/cms/resource/40/2460340_image2_1.jpg
  2016-12-07, gate approach, relationship of the roofs.
* https://english.visitseoul.net/attractions/Chungdong-First-Methodist-Church/ENP002132
  Elevated court view, photo date unknown. Low hipped tower cap, cross roofs.

Dimensions, materials, night lighting and treads are estimates (approxDims).
The NW and SW walls are partly hidden, so the returns and service openings
there are approximate. Exterior only. The adjacent modern church, detached
cross tower, car park and stairs to the upper level belong to other footprints.
"""
import math
from pathlib import Path
import random
import struct
import sys
from tempfile import TemporaryDirectory
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_palaces as gp  # noqa: E402

# Local plan, metres. Project the existing collision rectangles into this frame.
# Export the site transform on each node, keeping the shared edge coordinates
# axis-aligned during mesh quantization.
SITE_X, SITE_Z, BEARING = .38, -.14, .65850
TOWER_U, TOWER_V, HALF = 10.99, 9.10, 2.57
FRONT, BACK = 12.85, -12.85
WEST, EAST = -12.25, -2.85
AXIS = (WEST + EAST) / 2
COURT, WING = 10.93, 11.22
# sample-dem.mjs, height_-1_0: live centre 39.21 m, +.5 m at the SE doors,
# about -.1 m at the NW door. The runtime replaces the stored 39.77 m datum.
SKIRT, BASE, FLOOR = -1.5, 1.47, 1.69
EAVE, KNEE, RIDGE = 6.59, 7.48, 12.98
KINK, GABLE = 7.02, 10.64
WHITE, PAINT, REVEAL, FRAME = 0xffffff, 0xf4f1e8, 0xb0aca2, 0xe1dfd6
ZINC, IRON, LEAD, SHADE = 0x44464b, 0x38373a, 0x65666a, 0x231e21
GRANITE, GREY, CAP = 0xe0d8c9, 0xc5bdae, 0xf3eadd
BRASS, DUSKY = 0xb58a4c, 0xdccabc
AW, AT = 512, 1024
COURSE = .072
TILE_H = 90 * COURSE
ACC, LIT = gp.Acc(), gp.Acc()


def fanlight():
    """Pierced spandrels. Normalised coordinates preserve the white trefoils."""
    y, x = np.mgrid[0:190, 0:256]
    x = abs((x - 127.5) / 128)
    y = (y + .5) / 190

    def ellipse(a, b, rx, ry):
        return ((x - a) / rx)**2 + ((y - b) / ry)**2 < 1

    def lancet(a, bottom, top, w):
        u = abs(x - a)
        return ((u < w) & (bottom < y) & (y < top - w * .69)
                | ellipse(a, top - .52 * w, w * .48, .64 * w)
                | ellipse(a - w * .55, top - .78 * w, .45 * w, .52 * w)
                | ellipse(a + w * .55, top - .78 * w, .45 * w, .52 * w))

    dark = lancet(.163, .017, .541, .131) | lancet(.163, .581, .96, .131)
    for a in (.47, .793):
        dark |= ((abs(x - a) < .078) & (y < .145) & (y > .018))
        dark |= ellipse(a, .135, .078, .087) | ellipse(a, .228, .036, .063)
    dark |= ellipse(.616, .437, .073, .105) | ellipse(.616, .351, .041, .059)
    dark |= (y > .436) & (y < .61) & (abs(x - .616) < .07 * (1 - (y - .436) / .174))
    dark |= (abs(x - .386 - .059 * np.sin(y * 22)) < .03) & (y > .508) & (y < .87)
    img = np.empty((*x.shape, 3), np.uint8)
    img[:] = (231, 227, 215)
    img[~dark & np.roll(dark, 2, axis=0)] = (162, 157, 147)
    img[dark] = (38, 38, 46)
    img[dark & np.roll(~dark, 2, axis=0)] = (72, 71, 78)
    return img


def glazing(height=256):
    """One sash, with a separate warm map that only reaches the lit panes."""
    y, x = np.mgrid[0:height, 0:64]
    h, u = y / height, abs((x - 31.5) / 31.5)
    dark = ((h < .857)
            | (u**2 + ((h - .855) * 20)**2 < 1)
            | ((u - .45)**2 + ((h - .886) * 23)**2 < .215)
            | (u**2 + ((h - .927) * 16)**2 < .21))
    dark &= (u < .97) & (h > .012)
    img, lamp = np.zeros((height, 64, 3), np.uint8), np.zeros((height, 64, 3), np.uint8)
    img[:] = (234, 231, 222)
    cast = h + .095 * np.cos(x / 30)
    img[dark] = (33, 33, 42)
    img[dark & (cast > .34)] = (42, 45, 53)
    img[dark & (cast > .52)] = (48, 54, 64)
    img[dark & (cast > .75)] = (61, 68, 79)
    img[dark & (u > .85)] = (29, 28, 33)
    intensity = np.round((.88 - .24 * u**2 - .32 * (h - .75)**2) * 16) / 16
    lamp[dark] = (intensity[dark, None] * np.array([252, 190, 119])).astype(np.uint8)
    return img, lamp


def masonry():
    """A hand-authored sRGB atlas. All horizontal strips repeat at their ends."""
    rng = random.Random(1926)
    tex = np.full((AT, AW, 3), 255, np.uint8)
    # Alternating stretcher and header courses, soft lime joints and dark
    # overfired bricks. Wrapped end courses also give safe mipmap margins.
    clay = [(160, 73, 53), (170, 82, 61), (162, 78, 56), (153, 69, 54),
            (178, 86, 62), (147, 67, 53), (149, 74, 62), (142, 69, 54),
            (159, 81, 66), (170, 84, 61), (152, 71, 54), (179, 93, 72)]
    for row in range(90):
        y0 = 12 + row * 6
        bw = 16 if row % 2 else 8
        tex[y0:y0 + 6] = (187, 159, 142)
        for i in range(AW // bw):
            x = bw * i
            p = rng.random()
            shade = (100, 74, 67) if p < .048 else (184, 128, 105) if p < .086 else rng.choice(clay)
            tex[y0 + 1:y0 + 6, x + 1:x + bw] = shade
            tex[y0 + 5, x + 1:x + bw] = np.array(shade) * .85
            if rng.random() < .25:
                tex[y0 + 1, x + 1:x + bw] = np.minimum(np.array(shade) + 14, 255)
            if p < .16:
                a = x + rng.randrange(1, bw - 2)
                tex[y0 + 3, a:a + 2] = np.array(shade) * .88
        tex[y0:y0 + 6] = np.roll(tex[y0:y0 + 6], 4 if bw == 8 else row % 4 * 4, axis=1)
    # Chalk bloom and dark receding patches occur in groups on the side
    # gables. Change individual fired faces while keeping the lime joints.
    for _ in range(12):
        row, cx = rng.randrange(6, 84), rng.randrange(32, AW - 32)
        wash = rng.choice(((201, 176, 152), (192, 160, 145), (105, 57, 47)))
        for j in range(row - 3, row + 4):
            y = 12 + j * 6
            for i in range(cx - 27, cx + 28, 8):
                if rng.random() < .52:
                    patch = tex[y + 1:y + 6, i:i + 8]
                    patch[:] = .66 * patch + .34 * np.array(wash)
    tex[0:12] = tex[540:552]
    tex[552:564] = tex[12:24]
    # Broad roof sheets with folded seams and narrow rounded corrugations.
    for i in range(AW):
        grey = (72, 86, 95, 90, 84, 76, 68, 63)[i % 8] + (i // 128 * 3 % 9)
        if i % 128 < 2:
            grey -= 13
        tex[564:674, i] = (grey, grey + 1, grey + 6)
    for j in range(574, 667, 16):
        tex[j] = tex[j] * .70
        tex[j + 1] = tex[j + 1] * 1.11
        tex[j + 2, 11::32] = (141, 142, 142)
    # Granite plinth in courses. Use the same stone at individual thresholds.
    for row in range(3):
        y = 674 + row * 28
        tex[y:y + 28] = (81, 75, 71)
        for x in range(0, AW, 64):
            v = rng.randrange(140, 181)
            tex[y + 1:y + 28, x + 1:x + 64] = (v + 5, v + 1, v - 6)
            tex[y + 1, x + 1:x + 64] = (v + 18, v + 13, v + 5)
            for _ in range(18):
                a, b = x + rng.randrange(1, 63), y + rng.randrange(2, 26)
                tex[b, a:a + 2] = tex[b, a:a + 2] * rng.choice((.77, 1.21))
        tex[y:y + 28] = np.roll(tex[y:y + 28], row * 32, axis=1)
    # Radial brick arch, with narrow outer mouldings.
    tex[758:816] = (180, 151, 128)
    for i in range(0, AW, 8):
        brick = np.array(rng.choice(clay))
        tex[758:816, i + 1:i + 8] = brick
        tex[773:775, i + 1:i + 8] = brick * .59
        tex[800:803, i + 1:i + 8] = brick * .58
    tex[824:1014, 8:264] = fanlight()
    tex[832:1008, 282:346] = glazing(176)[0]
    # Charcoal base of the SE angle buttresses, in the same bond.
    grey = tex[12:180, :, 0] * .22 + tex[12:180, :, 1] * .68
    tex[836:1004, 384:] = np.stack((grey, grey, grey + 3), axis=2)[:, 384:]
    return tex


def png_image(path, pixels):
    """Pack exact sRGB bytes so pale tracery does not bleed into dark glass."""
    def block(kind, data):
        return (struct.pack('>I', len(data)) + kind + data
                + struct.pack('>I', zlib.crc32(kind + data)))

    h, w, _ = pixels.shape
    scanlines = b''.join(b'\x00' + row.tobytes() for row in pixels[::-1])
    path.write_bytes(b'\x89PNG\r\n\x1a\n'
                     + block(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                     + block(b'IDAT', zlib.compress(scanlines, 9)) + block(b'IEND', b''))
    image = bpy.data.images.load(str(path))
    image.name = path.stem
    image.pack()
    return image


def plane_uv(u, v):
    return (u / AW, v / AT)


def clip_level(points, level, sign, dim=1):
    result = []
    for a, b in zip(points[-1:] + points[:-1], points):
        da, db = sign * (a[dim] - level), sign * (b[dim] - level)
        if da * db < -1e-10:
            t = da / (da - db)
            result.append(tuple(r + t * (s - r) for r, s in zip(a, b)))
        if db >= -1e-9:
            result.append(b)
    return result


class Wall:
    """Coordinates are rightward, upward and outward as seen from this wall."""
    def __init__(self, u, v, du=1, dv=0):
        self.u, self.v = u, v
        self.du, self.dv = du, dv

    def xyz(self, x, y, d):
        return (self.u + x * self.du - d * self.dv, y, self.v + x * self.dv + d * self.du)

    def face(self, points, color, tex=None, normal=(0, 0, 1), mesh=ACC):
        nx, ny, nd = normal
        hint = (nx * self.du - nd * self.dv, ny, nx * self.dv + nd * self.du)
        if tex == 'brick':
            # Project masonry continuously across the edges of wall openings.
            low, high = min(p[1] for p in points), max(p[1] for p in points)
            tile = BASE + math.floor((low - BASE + .00001) / TILE_H) * TILE_H
            if high > tile + TILE_H + .00001:
                for side in (-1, 1):
                    piece = clip_level(points, tile + TILE_H, side)
                    if len(piece) > 2:
                        self.face(piece, color, tex, normal)
                return
            uv = [(x / 7.04 if abs(nd) > abs(nx) else d / 7.04,
                   (12 + (y - tile) * 6 / COURSE) / AT) for x, y, d in points]
        elif tex == 'stone':
            uv = [((x if abs(nd) > abs(nx) else d) / 6.8,
                   max(681, 747 + 51 * (y - BASE)) / AT) for x, y, d in points]
        elif tex == 'coal':
            uv = [plane_uv(449 + 74 * ((x - points[0][0]) if abs(nd) > abs(nx) else (d - points[0][2])),
                           838 + 160 * (y - BASE) / 4.35) for x, y, d in points]
        elif tex == 'slab':
            uv = [plane_uv(306 + x * 59, 711 + (y - points[0][1]) * 12) for x, y, d in points]
        elif not tex:
            uv = [plane_uv(361, 906)] * len(points)
        else:
            uv = tex
        # Split only the polygons crossing a wrap. Bounded UVs allow
        # compress-heroes to quantize this attribute to 16 bits.
        if all(0 <= u <= 1 for u, v in uv):
            mesh.poly([self.xyz(*p) for p in points], color, uv, hint)
            return
        lo, hi = min(u for u, v in uv), max(u for u, v in uv)
        first = math.floor(lo + 1e-9)
        combined = [(*p, *t) for p, t in zip(points, uv)]
        for k in range(first, max(first + 1, math.ceil(hi - 1e-9))):
            piece = clip_level(clip_level(combined, k, 1, 3), k + 1, -1, 3)
            if len(piece) >= 3:
                mesh.poly([self.xyz(*p[:3]) for p in piece], color,
                          [(min(1, max(0, p[3] - k)), p[4]) for p in piece], hint)

    def panel(self, left, right, y0, y1, d=0, color=WHITE, tex='brick', mesh=ACC):
        if right - left > .0001 and y1 - y0 > .0001:
            self.face([(left, y0, d), (right, y0, d), (right, y1, d), (left, y1, d)],
                      color, tex, mesh=mesh)

    def box(self, a, b, low, high, y0, y1, color, tex=None, omit='b'):
        for label, x, n in [('l', a, -1), ('r', b, 1)]:
            if label not in omit:
                self.face([(x, y0, low), (x, y0, high), (x, y1, high), (x, y1, low)],
                          color, tex, (n, 0, 0))
        for label, d, n in [('b', low, -1), ('f', high, 1)]:
            if label not in omit:
                self.face([(a, y0, d), (b, y0, d), (b, y1, d), (a, y1, d)],
                          color, tex, (0, 0, n))
        for label, y, n in [('d', y0, -1), ('t', y1, 1)]:
            if label not in omit:
                top = color
                if tex == 'brick':
                    top = 0x94503e
                if tex in ('coal', 'slab', 'stone'):
                    top = 0x94887b
                self.face([(a, y, low), (a, y, high), (b, y, high), (b, y, low)],
                          top, None, (0, n, 0))

    def beam(self, a, b, width, d0, d1, color, ends=False):
        """An inclined rectangular strip following the edge of a gable or mullion."""
        x, y = a
        xx, yy = b
        length = math.hypot(xx - x, yy - y)
        nx, ny = (y - yy) / length, (xx - x) / length
        dx, dy = nx * width / 2, ny * width / 2
        c = [(x - dx, y - dy), (xx - dx, yy - dy), (xx + dx, yy + dy), (x + dx, y + dy)]
        self.face([(*p, d1) for p in c], color)
        for i in (range(4) if ends else [0, 2]):
            p, q = c[i], c[(i + 1) % 4]
            self.face([(*p, d0), (*q, d0), (*q, d1), (*p, d1)],
                      color, None, (q[1] - p[1], p[0] - q[0], 0))

    def plinth(self, left, right):
        self.panel(left, right, SKIRT, BASE - .14, .015, GREY, 'stone')
        self.box(left, right, -.01, .115, BASE - .17, BASE, CAP, 'slab', 'b')

    def pipe(self, path, radius, color, sides=6):
        """Round elbows on the downpipes and handrail, swept in a vertical plane."""
        points = [Vector(p) for p in path]
        along = (points[-1] - points[0]).normalized()
        n = Vector((1, 0, 0)) if abs(along.x) < .01 else Vector((0, 0, 1))
        circles = []
        for i, point in enumerate(points):
            axis = (points[min(i + 1, len(path) - 1)] - points[max(i - 1, 0)]).normalized()
            r = n.cross(axis).normalized()
            rim = [point + radius * (math.cos(t) * n + math.sin(t) * r)
                   for t in (math.tau * k / sides for k in range(sides))]
            circles.append(rim)
        for i, (a, b) in enumerate(zip(circles, circles[1:])):
            for j in range(sides):
                self.face([a[j - 1], a[j], b[j], b[j - 1]], color, None,
                          tuple(a[j - 1] + a[j] - 2 * points[i]))


COURT_WALL = Wall(0, COURT)
NW_WALL = Wall(0, -COURT, -1)
PLAN = Wall(0, 0)


def arch(cx, y, r, k, extra=0, n=5):
    """Two tangent-to-jamb circular segments. k is rise / half span."""
    offset = r * (k * k - 1) / 2
    radius = r + offset + extra
    angle = math.acos(offset / radius)
    points = []
    for i in range(-n, n + 1):
        a = angle * (1 - abs(i) / n)
        x = radius * math.cos(a) - offset
        points.append((cx + (-x if i < 0 else x), y + radius * math.sin(a)))
    return points


def arc_strip(wall, inner, outer, d0, d1, color, tex=False):
    """Sweep a profile between concentric arch curves, including the reveal."""
    n = len(inner) - 1
    length = sum(math.dist(a, b) for a, b in zip(inner, inner[1:]))
    joints = max(n, round(length / .071))
    for j in range(n):
        a, b, c, d = inner[j], inner[j + 1], outer[j + 1], outer[j]
        uv = None
        if tex:
            u0, u1 = [t * joints * 8 / n for t in (j, j + 1)]
            uv = [plane_uv(u0, 766), plane_uv(u1, 766), plane_uv(u1, 810), plane_uv(u0, 810)]
        wall.face([(*a, d0), (*b, d0), (*c, d1), (*d, d1)], color, uv,
                  ((d1 - d0) * (b[1] - a[1]), (d1 - d0) * (a[0] - b[0]), math.dist(a, d)))


def fill_head(wall, path, cx, y, r, d):
    # A shallow wooden panel behind the three-dimensional arch mouldings.
    rise = path[len(path) // 2][1] - y
    uv = [plane_uv(136 + (x - cx) * 127 / r, 825 + 187 * (z - y) / rise) for x, z in path]
    wall.face([(*p, d) for p in path], WHITE, uv)
    # Central rails stand proud of the carved insert.
    wall.box(cx - .022, cx + .022, d, d + .036, y, y + rise * .958, PAINT, omit='btd')
    wall.box(cx - r * .296, cx + r * .296, d, d + .049, y + rise * .547,
             y + rise * .582, FRAME, omit='blr')


def over_arch(wall, curve, top, d=0):
    for a, b in zip(curve, curve[1:]):
        wall.face([(*a, d), (*b, d), (b[0], top, d), (a[0], top, d)], WHITE, 'brick')


def entry(w, x, r, y, double):
    """Folded jamb, recessed panels in the white door, latch and bronze handle."""
    a, b = x - r, x + r
    w.panel(a, b, FLOOR, y, -.204, PAINT, None)
    for edge in (a, b):
        w.box(edge - .037, edge + .037, -.21, -.11, FLOOR, y, FRAME, omit='btd')
    cols = 4 if double else 3
    if double:
        w.panel(x - .011, x + .011, FLOOR, y, -.199, REVEAL, None)
    dx = 2 * r / cols
    for i in range(cols):
        left, right = a + dx * i + .058, a + dx * (i + 1) - .058
        for start, end in ((.078, .275), (.356, .73), (.786, .932)):
            low, high = FLOOR + (y - FLOOR) * start, FLOOR + (y - FLOOR) * end
            rim = [(left, low), (right, low), (right, high), (left, high)]
            core = [(left + .022, low + .024), (right - .022, low + .024),
                    (right - .022, high - .024), (left + .022, high - .024)]
            for j in range(4):
                w.face([(*rim[j - 1], -.157), (*rim[j], -.157), (*core[j], -.197),
                        (*core[j - 1], -.197)], (0xd4cfbf, PAINT, 0xd9d5ca, 0x9c988d)[j])
            w.panel(left + .022, right - .022, low + .024, high - .024, -.196, FRAME, None)
    cx = x - .062 if double else (b - .12 if w.du > 0 else a + .12)
    h = FLOOR + 1.05
    w.box(cx - .032, cx + .032, -.204, -.18, h - .074, h + .069, 0x725333)
    # Round knob in front of its brass backplate.
    w.box(cx - .024, cx + .024, -.183, -.118, h - .024, h + .024, BRASS)
    edge = [(cx + math.cos(j * math.tau / 8) * .045, h + math.sin(j * math.tau / 8) * .045)
            for j in range(8)]
    for j, p in enumerate(edge):
        q = edge[j - 1]
        w.face([(*p, -.141), (*q, -.141), (cx, h, -.081)], BRASS)
    if not double:
        w.box(cx - .062, cx + .083, -.116, -.079, h, h + .022, BRASS, omit='')
    w.box(a - .12, b + .12, -.236, .085, FLOOR - .08, FLOOR, GRANITE, 'slab')


def windows(w, x, r, bottom, spring, lights):
    """Separate the two casements and set the panes behind the projecting sash."""
    a, b = x - r, x + r
    mid = (bottom + spring) * .5
    spacing = 2 * r / 3
    for i in range(3):
        x0, x1 = a + i * spacing, a + (i + 1) * spacing
        for row, (y0, y1) in enumerate(((bottom, mid), (mid, spring))):
            lit = lights & (1 << row)
            uv = ([(0, 0), (1, 0), (1, 1), (0, 1)] if lit else
                  [plane_uv(282, 832), plane_uv(346, 832), plane_uv(346, 1008), plane_uv(282, 1008)])
            w.panel(x0, x1, y0, y1, -.202, WHITE, uv, LIT if lit else ACC)
    for i in range(4):
        xx = a + i * spacing
        size = .04 if i in (0, 3) else .024
        w.box(xx - size, xx + size, -.207, -.143, bottom, spring, PAINT, omit='btd')
    for yy in (bottom, mid):
        w.box(a - .042, b + .042, -.203, -.11, yy - .035, yy + .042, PAINT, omit='blr')
    w.box(a - .159, b + .159, -.03, .126, bottom - .159, bottom + .002, CAP, 'slab')
    w.box(a - .116, b + .116, -.216, .063, bottom - .004, bottom + .042, PAINT)


def opening(w, x, r, bottom, spring, top, kind='glass', lights=0):
    """Cut the wall, expose the soffit, then add the radial header and woodwork."""
    door = kind in ('door', 'double')
    k = 1.51 if kind == 'double' else 1.63 if door else 1.38
    a, b = x - r, x + r
    w.panel(a, b, BASE, bottom)
    for side in (-1, 1):
        xx = x + side * r
        w.face([(xx, bottom, 0), (xx, bottom, -.214), (xx, spring, -.214),
                (xx, spring, 0)], FRAME, None, (-side, 0, 0))
        w.panel(xx - .027, xx + .027, bottom, spring, .008, PAINT, None)
        jamb = xx - .113 * side
        w.panel(min(jamb, xx), max(jamb, xx), bottom, spring, -.163, FRAME, None)
    curve = arch(x, spring, r, k)
    over_arch(w, curve, top)
    size = .22 if door else .178
    outside = arch(x, spring, r, k, size)
    arc_strip(w, curve, outside, .076, .076, 0xf0e3d6, True)
    arc_strip(w, outside, outside, .076, -.003, 0x693329)
    arc_strip(w, curve, curve, .003, .076, 0x8a4836)
    lip = arch(x, spring, r, k, -.052)
    arc_strip(w, lip, curve, .012, .012, PAINT)
    arc_strip(w, lip, lip, -.116, .012, FRAME)
    glazing_line = arch(x, spring, r, k, -.112)
    arc_strip(w, glazing_line, lip, -.159, -.116, PAINT)
    fill_head(w, glazing_line, x, spring, r - .112, -.159)
    w.box(a - .015, b + .015, -.21, -.045, spring - .043, spring + .034, PAINT)
    if door:
        entry(w, x, r - .074, spring, kind == 'double')
        wall_lantern(w, x, outside[len(outside) // 2][1] + .14)
    else:
        windows(w, x, r - .077, bottom, spring, lights)


def facade(w, start, end, top, holes):
    w.plinth(start, end)
    edge = start
    for x, r, y0, y1, kind, light in sorted(holes):
        assert edge <= x - r and x + r <= end
        w.panel(edge, x - r, BASE, top)
        opening(w, x, r, y0, y1, top, kind, light)
        edge = x + r
    w.panel(edge, end, BASE, top)


def wall_lantern(w, x, y):
    w.box(x - .045, x + .045, -.01, .085, y - .066, y + .066, IRON)
    w.box(x - .07, x + .07, .066, .19, y - .095, y + .072, 0xae967a, omit='')
    w.panel(x - .06, x + .06, y - .086, y + .061, .192, WHITE, [(.51, .48)] * 4, LIT)
    for xx in (x - .074, x + .061):
        w.panel(xx, xx + .013, y - .1, y + .08, .194, IRON, None)
    for yy in (y - .105, y + .073):
        w.box(x - .093, x + .093, .04, .21, yy, yy + .03, IRON, omit='')


def oculus(w, low, high, cy, half, r, spokes=True):
    """Opening at the middle of a wall. The tower has a hexagonal centre light."""
    count = 24

    def ring(radius):
        return [(radius * math.sin(i * math.tau / count),
                 cy + radius * math.cos(i * math.tau / count)) for i in range(count + 1)]

    outer = ring(r)
    frame = []
    for x, y in outer:
        scale = r / max(abs(x), abs(y - cy))
        frame.append((x * scale, cy + (y - cy) * scale))
    for i in range(count):
        w.face([(*frame[i], 0), (*frame[i + 1], 0), (*outer[i + 1], 0),
                (*outer[i], 0)], WHITE, 'brick')
    for x, xx in ((-half, -r), (r, half)):
        w.panel(x, xx, low, high)
    w.panel(-r, r, low, cy - r)
    w.panel(-r, r, cy + r, high)
    profile = [(r, -.003), (r, .106), (r - .091, .112),
               (r - .115, .047), (r - .202, .035), (r - .23, -.143)]
    for i, col in enumerate((0x6d3b31, WHITE, 0xb8ab9b, PAINT, FRAME)):
        (v, d), (z, dd) = profile[i:i + 2]
        arc_strip(w, ring(z), ring(v), dd, d, col, i == 1)
    glass = ring(r - .23)
    w.face([(*pt, -.143) for pt in glass[:-1]], 0x323540)
    if spokes:
        centre = ring((r - .23) * .49)[::4]
        for i in range(6):
            w.beam(centre[i], centre[i + 1], .042, -.151, -.078, PAINT)
            w.beam(centre[i], glass[i * 4], .04, -.154, -.087, PAINT)


def louvres(w, centre):
    """Four paired vents per side, with individual inclined metal blades."""
    radius = .265
    a, b = centre - radius, centre + radius
    spring, top, bottom = 18.06, 18.87, 14.67
    curve = arch(centre, spring, radius, 1.25, n=3)
    over_arch(w, curve, top)
    w.panel(a, b, bottom, spring, -.188, SHADE, None)
    w.face([(*p, -.188) for p in curve], SHADE)
    for xx, side in ((a, 1), (b, -1)):
        w.face([(xx, bottom, 0), (xx, bottom, -.19), (xx, spring, -.19),
                (xx, spring, 0)], 0x8c796b, None, (side, 0, 0))
        w.panel(xx - .016, xx + .016, bottom, spring, .009, 0xa19a8a, None)
    outer = arch(centre, spring, radius, 1.25, .125, n=3)
    arc_strip(w, curve, outer, .012, .012, WHITE, True)
    arc_strip(w, curve, curve, -.19, .012, 0xaa9b8d)
    for i in range(32):
        y = bottom + .016 + i * .115
        trim = 0
        if y > spring:
            trim = radius - math.sqrt(max(0., .34**2 - (y - spring)**2)) + .075
        w.face([(a + trim, y, -.012), (b - trim, y, -.012),
                (b - trim, y + .07, -.058), (a + trim, y + .07, -.058)], 0xe5dfcd)


def belfry(w):
    w.panel(-HALF, HALF, 12.61, 14.67)
    w.panel(-HALF, HALF, 18.87, 19.02)
    edge = -HALF
    for centre in (-1.49, -.497, .497, 1.49):
        w.panel(edge, centre - .265, 14.67, 18.87)
        louvres(w, centre)
        edge = centre + .265
    w.panel(edge, HALF, 14.67, 18.87)
    # Projecting chevron course and the small dark vent under its apex.
    for side in (-1, 1):
        w.box(min(side * HALF, side * .71), max(side * HALF, side * .71),
              0, .112, 12.89, 13.065, 0xcab2a2, 'brick', 'blr')
        w.beam((side * .768, 12.96), (0, 13.71), .157, .008, .126, 0x814734)
        w.beam((side * .757, 12.922), (0, 13.663), .028, .125, .141, 0x553632)
    w.face([(-.145, 13.15, .016), (.145, 13.15, .016),
            (.116, 13.27, .016), (0, 13.39, .016), (-.116, 13.27, .016)], SHADE)
    for y, width, d, h, color in [(13.75, 2.065, .06, .094, 0x805144),
                                    (14.55, 1.91, .098, .125, 0x7a5643),
                                    (16.835, 1.94, .182, .147, 0x534740),
                                    (18.92, HALF, .08, .11, 0x59423b)]:
        w.box(-width, width, -.015, d, y, y + h, color)
    # Tiny corbels cast a broken line of shade beneath the coping.
    for j in range(13):
        x = j * .293 - 1.758
        w.box(x - .059, x + .059, -.01, .056, 18.814, 18.934, 0x8a4636, omit='bt')


def finial(u, v):
    """Four modest corner pinnacles, each on a brick saddle."""
    for x0, x1, y0, y1, col in ((.31, .185, 18.98, 19.21, 0x8e5240),
                               (.162, .102, 19.21, 19.307, 0xd2c9b9),
                               (.101, .161, 19.307, 19.366, PAINT),
                               (.161, .097, 19.366, 19.435, 0xe6e2d9),
                               (.104, .165, 19.435, 19.49, PAINT),
                               (.165, .012, 19.49, 19.71, PAINT)):
        for i, j in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            w = Wall(u, v, i, j)
            w.face([(-x0, y0, x0), (x0, y0, x0), (x1, y1, x1), (-x1, y1, x1)], col)


def tower():
    for i, j in ((1, 0), (0, -1), (-1, 0), (0, 1)):
        wall = Wall(TOWER_U - HALF * j, TOWER_V + HALF * i, i, j)
        if i > 0 or j < 0:
            facade(wall, -HALF, HALF, 7.7, [(0, 1.02, FLOOR, 4.83, 'double', 0)])
            oculus(wall, 7.7, 12.61, 10.69, HALF, 1.015)
            for x in (-2.315, 2.315):
                buttress(wall, x, 5.44)
            stairs(wall, 0, 2.03, 7, .46 if i else .54, rail=i > 0)
            if j:
                wall.box(1.17, 1.835, -.002, .039, 3.46, 3.98, GREY, 'slab')
        else:
            wall.plinth(-HALF, HALF)
            wall.panel(-HALF, HALF, BASE, 12.61)
        belfry(wall)
        wall.face([(-HALF - .07, 19.02, .07), (HALF + .07, 19.02, .07),
                   (0, 19.48, -HALF)], ZINC, None, (0, 1, 0))
    PLAN.box(TOWER_U - HALF, TOWER_U + HALF, TOWER_V - HALF, TOWER_V + HALF,
             18.965, 18.994, ZINC, omit='bflrd')
    for a in (-1, 1):
        for b in (-1, 1):
            u, v = TOWER_U + a * (HALF - .228), TOWER_V + b * (HALF - .228)
            PLAN.box(u - .306, u + .306, v - .306, v + .306, 13.02, 19.0,
                     0xf2ebdf, 'brick', 't')
            PLAN.box(u - .33, u + .33, v - .33, v + .33, 16.836, 16.917,
                     0xdcc1ad, 'brick', '')
            finial(u, v)


def buttress(w, cx, top):
    w.box(cx - .261, cx + .261, 0, .412, SKIRT, BASE, GREY, 'stone', 'bd')
    w.box(cx - .281, cx + .281, 0, .445, BASE - .168, BASE, CAP, 'slab')
    w.box(cx - .222, cx + .222, -.006, .386, BASE, top, WHITE, 'coal', 'btd')
    for i in range(2):
        y, d = top + i * .269, .423 - .18 * i
        w.face([(cx - .25, y, d), (cx + .25, y, d),
                (cx + .25, y + .266, d - .18), (cx - .25, y + .266, d - .18)], 0xb6a58b)
        w.panel(cx - .25, cx + .25, y - .052, y, d, 0x796858, None)
        for s in (-1, 1):
            x = cx + .25 * s
            w.face([(x, y - .052, 0), (x, y - .052, d),
                    (x, y + .266, d - .18), (x, y + .266, 0)], 0x9d8a74, None, (s, 0, 0))
    w.box(cx - .25, cx + .25, 0, .065, top + .51, top + .54, 0xa79781)


def stairs(w, x, width, n, ground, rail=False):
    # The treads are visual only. The lower tread ends in the church court,
    # clear of the mapped public footway.
    run = .277 if n >= 6 else .29
    rise = (FLOOR - ground) / n
    a, b = x - width / 2, x + width / 2
    for i in range(n):
        d, y = .15 + run * (i + 1), FLOOR - rise * i
        w.box(a, b, d - run, d, ground - .29, y, GRANITE if i % 3 else GREY, 'slab', 'bd')
        w.box(a - .012, b + .012, d - run, d + .019, y - .046, y,
              0xb5a995, omit='bt')
    if width > 1.7 and w is not NW_WALL:
        for s in (-1, 1):
            xx = x + (width + .162) * s / 2
            d = n * run + .059
            w.face([(xx - .09, FLOOR + .14, .09), (xx + .09, FLOOR + .14, .09),
                    (xx + .09, ground + .18, d), (xx - .09, ground + .18, d)],
                   0xaea08f, None, (0, 1, 0))
            for side in (-1, 1):
                cx = xx + .09 * side
                w.face([(cx, ground - .25, .09), (cx, FLOOR + .14, .09),
                        (cx, ground + .18, d), (cx, ground - .25, d)], 0x998b7b,
                       None, (side, 0, 0))
            w.panel(xx - .09, xx + .09, ground - .25, ground + .18, d, 0x918777, None)
    if w is NW_WALL:
        for x in (a + .057, b - .057):
            w.pipe([(x, FLOOR + .893, .18), (x, FLOOR + .893, .45),
                    (x, ground + 1.025, n * run + .012),
                    (x, ground + .911, n * run + .081),
                    (x, ground, n * run + .081)], .043, IRON)
            for k in (0, 2, 4, 6):
                d = .296 + k * run
                low = FLOOR - k * rise
                w.box(x - .026, x + .026, d - .026, d + .026, low, low + .928, IRON, omit='td')
    elif rail:
        x = a - .084
        w.pipe([(x, FLOOR, .145), (x, FLOOR + .77, .145), (x, FLOOR + .799, .195),
                (x, ground + 1.0, n * run - .14), (x, ground + .91, n * run - .1),
                (x, ground, n * run - .1)], .031, BRASS)


def drain(w, x):
    w.pipe([(x, EAVE - .03, .36), (x, EAVE - .273, .36),
            (x, EAVE - .42, .103), (x, BASE + .09, .103),
            (x, BASE - .078, .226), (x, .751, .226)], .063, 0x373637)
    w.box(x - .111, x + .111, .246, .467, EAVE - .209, EAVE + .068, IRON, omit='')
    for y in (1.91, 3.65, 5.33):
        w.box(x - .081, x + .081, .034, .182, y, y + .044, ZINC)


def window(x, light=0, centre=False):
    if centre:
        return (x, .84, 2.436, 5.376, 'glass', light)
    return (x, .654, 2.53, 4.977, 'glass', light)


def side_elevations():
    # Asymmetric bays. The square entry tower replaces the easternmost bay
    # on the court. The NW elevation has a fourth bay and another door.
    facade(COURT_WALL, EAST, TOWER_U - HALF, EAVE,
           [(-.825, .618, FLOOR, 4.11, 'door', 0), window(2.78, 3), window(6.28)])
    stairs(COURT_WALL, -.825, 1.328, 7, .415)
    # Small cellar doors under the sill course, left of the single entrance.
    COURT_WALL.panel(-2.363, -1.567, .557, 1.295, .023, SHADE, None)
    for x in (-2.154, -1.776):
        COURT_WALL.box(x - .185, x + .185, .029, .052, .578, 1.263, FRAME)
        COURT_WALL.box(x - .036, x + .036, .049, .084, .996, 1.035, IRON)
    for x in (-10.13, -2.753, .997):
        NW_WALL.box(x - .501, x + .501, .015, .032, .594, .732, 0x302c2a)
        NW_WALL.box(x - .496, x + .496, .031, .058, .652, .677, 0x655c55)
    facade(NW_WALL, -FRONT, -EAST, EAVE,
           [window(-10.13), (-6.51, .628, FLOOR, 4.11, 'door', 0),
            window(-2.753, 1), window(.997, 3)])
    stairs(NW_WALL, -6.51, 2.42, 8, -.019, rail=True)
    for w, xx in ((COURT_WALL, (-2.545, 1.675, 8.067)), (NW_WALL, (-12.354, -3.744, 2.64))):
        for x in xx:
            drain(w, x)
    for side in (-1, 1):
        w = Wall(AXIS, side * WING, side)
        span = (EAST - WEST) / 2
        facade(w, -span, span, EAVE,
               [window(-2.548, 0), window(0, 3, True), window(2.548, 2)])
        w.face([(-span, EAVE, 0), (span, EAVE, 0), (0, GABLE, 0)], WHITE, 'brick')
        for sign in (-1, 1):
            buttress(w, sign * (span - .23), 5.291)
        w.box(-3.058, 3.058, -.02, .092, 7.986, 8.103, 0xb79079, 'brick')
        w.box(-3.076, 3.076, -.024, .125, 8.079, 8.153, 0x955641)
        for x in (-span, span):
            w.face([(x, SKIRT, 0), (x, SKIRT, -.34), (x, EAVE, -.34),
                    (x, EAVE, 0)], 0xe2d1bd, 'brick', (x, 0, 0))
        # Close the short offset from the transept return to the rear wall.
        wb = Wall(0, side * COURT, side)
        a, b = sorted((side * BACK, side * WEST))
        wb.plinth(a, b)
        wb.panel(a, b, BASE, EAVE)


def end_walls():
    ne = Wall(FRONT, 0, 0, -1)
    sw = Wall(BACK, 0, 0, 1)
    facade(ne, HALF - TOWER_V, COURT, EAVE,
           [window(-4.958), window(-2.477, 1), window(0, 2, True),
            window(2.477), window(4.958, 3), window(8.521)])
    # The SW gable is mostly closed. The small side entrance shows beyond
    # the wing in KHS view 2. A central low service return is an estimate.
    facade(sw, -COURT, COURT, EAVE, [(8.614, .621, FLOOR, 4.13, 'door', 0)])
    stairs(sw, 8.614, 1.41, 5, .85)
    for w in (ne, sw):
        h, col = 9.25, 0xf4e8e1
        half = (RIDGE - h) * KINK / (RIDGE - KNEE)
        if w is ne:
            oculus(w, EAVE, h, 7.986, half, 1.009, False)
        else:
            w.panel(-half, half, EAVE, h, 0, col)
        for s in (-1, 1):
            w.face([(s * half, EAVE, 0), (s * COURT, EAVE, 0),
                    (s * KINK, KNEE, 0), (s * half, h, 0)], col, 'brick')
        w.face([(-half, h, 0), (half, h, 0), (0, RIDGE, 0)], col, 'brick')
        w.box(-half, half, -.01, .11, h, h + .109, 0xb79380, 'brick')
        w.box(-half, half, -.016, .074, h + .108, h + .175, 0x9a5842)
    buttress(ne, 10.674, 5.367)
    for x in (-10.672, 10.672):
        buttress(sw, x, 5.28)


def zinc(points, across, color=WHITE):
    """Roof texture is aligned to runoff on each pitch, including both valleys."""
    uv = [plane_uv((u if across else v) * 98.0,
                   576 + (y - 6.45) * 12.47) for u, y, v in points]
    PLAN.face(points, color, uv, (0, 1, 0))


def chimney(u, v, y, height, du):
    """Square brick stack, projecting courses and an open barrel hood."""
    w = Wall(u, v, du, du - 1)
    top = y + height
    w.box(-.275, .275, -.275, .275, y - .35, top, WHITE, 'brick', 'dt')
    for i, (h, r) in enumerate(((0, .327), (.113, .31), (.244, .352), (.366, .341))):
        w.box(-r, r, -r, r, top + h, top + h + .132, DUSKY if i % 2 else WHITE, 'brick', '')
    cy = top + .49
    inner = arch(0, cy, .192, 1, n=4)
    outer = arch(0, cy, .297, 1, n=4)
    for sign in (-1, 1):
        for i in range(len(inner) - 1):
            p, q = inner[i], inner[i + 1]
            a, b = outer[i], outer[i + 1]
            w.face([(*p, sign * .283), (*q, sign * .283), (*b, sign * .283),
                    (*a, sign * .283)], 0x9d583e, None, (0, 0, sign))
            if sign > 0:
                w.face([(*a, -.283), (*b, -.283), (*b, .283), (*a, .283)],
                       0xb36549, None, (a[0], a[1] - cy, 0))
                w.face([(*p, -.283), (*q, -.283), (*q, .283), (*p, .283)],
                       0x643729, None, (-p[0], cy - p[1], 0))


def roof():
    # Intersect the two gable pitches analytically. The slope changes near
    # the eaves, flattening over the side aisles on the enlarged building.
    span = (EAST - WEST) / 2
    core = (RIDGE - KNEE) / KINK
    wing = (GABLE - EAVE) / span
    meet = (GABLE - KNEE) / wing
    centre = (RIDGE - GABLE) / core
    lip = COURT + .456
    low = EAVE - .109
    for side in (-1, 1):
        end = TOWER_U - HALF if side > 0 else FRONT + .17
        for direction in (-1, 1):
            # Each half of the side cross gable has a kinked valley.
            a = AXIS + direction * meet
            b = AXIS + direction * span
            zinc([(AXIS, GABLE, side * centre), (a, KNEE, side * KINK),
                  (b, EAVE, side * COURT), (b, EAVE, side * lip),
                  (AXIS, GABLE, side * lip)], False, 0xeeeef0)
            zinc([(AXIS, RIDGE, 0), (a, RIDGE, 0), (a, KNEE, side * KINK),
                  (AXIS, GABLE, side * centre)], True)
            # Flash both valley segments. Adjacent pitches do not share
            # UV splits and can quantize to slightly different boundaries.
            for start, finish in (((AXIS, GABLE, centre), (a, KNEE, KINK)),
                                  ((a, KNEE, KINK), (b, EAVE, COURT))):
                x0, y0, v0 = start
                x1, y1, v1 = finish
                PLAN.face([(x0 - .056, y0 + .058, side * v0), (x0 + .056, y0 + .058, side * v0),
                           (x1 + .056, y1 + .058, side * v1), (x1 - .056, y1 + .058, side * v1)],
                          LEAD, None, (0, 1, 0))
            bound = BACK - .17 if direction < 0 else FRONT + .17
            zinc([(a, RIDGE, 0), (bound, RIDGE, 0), (bound, KNEE, side * KINK),
                  (a, KNEE, side * KINK)], True)
            bound = BACK - .17 if direction < 0 else end
            zinc([(a, KNEE, side * KINK), (bound, KNEE, side * KINK),
                  (bound, EAVE, side * COURT), (b, EAVE, side * COURT)], True, 0xe8e7e5)
            zinc([(b, EAVE, side * COURT), (bound, EAVE, side * COURT),
                  (bound, low, side * lip), (b, low, side * lip)], True, 0xe8e7e5)
            left, right = sorted((b, bound))
            w = Wall(0, side * lip, side)
            x0, x1 = sorted((left * side, right * side))
            w.box(x0, x1, -.506, .008, low - .158, low, 0x887968, omit='bt')
            w.box(x0 - .024, x1 + .024, -.14, .076, low - .126, low + .112, IRON, omit='')
            gable = Wall(AXIS, side * lip, side)
            gable.beam((0, GABLE), (direction * span, EAVE), .174, -.182, .059, ZINC, True)
            gable.beam((0, GABLE + .07), (direction * span, EAVE + .07),
                       .062, -.21, .089, LEAD)
        PLAN.box(AXIS - .078, AXIS + .078, min(side * centre, side * lip),
                 max(side * centre, side * lip), GABLE - .023, GABLE + .084, ZINC, omit='d')
    for w in (Wall(FRONT, 0, 0, -1), Wall(BACK, 0, 0, 1)):
        for side in (-1, 1):
            w.beam((0, RIDGE), (side * KINK, KNEE), .292, -.156, .197, ZINC, True)
            w.beam((0, RIDGE + .139), (side * KINK, KNEE + .139),
                   .088, -.182, .224, LEAD)
            if w.u < 0 or side > 0:
                w.beam((side * KINK, KNEE), (side * lip, low), .198, -.158, .182, ZINC, True)
    PLAN.box(BACK - .199, FRONT + .199, -.09, .09, RIDGE - .023, RIDGE + .084,
             LEAD, omit='d')
    for side in (-1, 1):
        chimney(AXIS + 1.41, side * 10.1, GABLE - 1.41 * wing, 1.848, 1)
    chimney(FRONT - .269, 0, RIDGE - .52, .303, 0)


def contact_shade(mesh):
    """Short, cosine-weighted visibility rays. Keep sun and cast shadows dynamic."""
    points = [Vector(p) for p in mesh.v]
    tree = BVHTree.FromPolygons(points, mesh.f)
    lookup = {}
    rays = []
    for j in range(16):
        t, r = j * 2.399963, math.sqrt((j + .5) / 16)
        rays.append(Vector((r * math.cos(t), r * math.sin(t), math.sqrt(1 - r * r))))
    for face in mesh.f:
        first = points[face[0]]
        n = (points[face[1]] - first).cross(points[face[2]] - first).normalized()
        centre = sum((points[i] for i in face), Vector()) / len(face)
        rot = Vector((0, 0, 1)).rotation_difference(n)
        directions = [rot @ v for v in rays]
        for i in face:
            p = points[i]
            key = tuple(round(t, 3) for t in (*p, *n))
            if key not in lookup:
                start = p.lerp(centre, .007) + n * .012
                ambient = 0
                for direction in directions:
                    dist = tree.ray_cast(start, direction, .95)[3]
                    if dist is not None:
                        ambient += 1 / (1 + 3 * dist)
                lookup[key] = max(.5, round(12 - ambient * .56) / 12)
            mesh.c[i] = tuple(c * lookup[key] for c in mesh.c[i][:3]) + (1.,)


def build(out):
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for part in (side_elevations, end_walls, tower, roof):
        part()
        print(part.__name__, sum(len(f) - 2 for f in ACC.f + LIT.f), 'triangles so far')
    contact_shade(ACC)
    with TemporaryDirectory(dir=out) as folder:
        directory = Path(folder)
        atlas = png_image(directory / 'Jeongdong-court.png', masonry())
        pane, lamp = glazing()
        glass = png_image(directory / 'Jeongdong-glass.png', pane)
        light = png_image(directory / 'Jeongdong-interior.png', lamp)
        brick = gp.material('Bethel_Brick_Zinc', atlas, .82, repeat=True)
        # Keep only the lit panes in this draw. The GLB loader disables shadow
        # casting on an entire mesh when any of its materials is emissive.
        lit = gp.material('Bethel_Lit_Glass', glass, .42, repeat=False)
        graph = lit.node_tree
        image = graph.nodes.new('ShaderNodeTexImage')
        image.image = light
        image.extension = 'EXTEND'
        shader = graph.nodes['Principled BSDF']
        graph.links.new(image.outputs['Color'], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = 1.
        chapel = gp.make_obj('Jeongdong_Bethel', ACC, brick)
        windows_lit = gp.make_obj('Jeongdong_Glazing', LIT, lit)
        for obj in (chapel, windows_lit):
            obj.rotation_euler.z = BEARING
            obj.location = (SITE_X, -SITE_Z, 0)
            obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(out / 'raw.glb'), export_format='GLB',
                                  use_selection=True, export_yup=True, export_apply=True,
                                  export_normals=True, export_texcoords=True,
                                  export_materials='EXPORT', export_image_format='AUTO',
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    build(Path(args[0] if args else 'build/jeongdong').resolve())
