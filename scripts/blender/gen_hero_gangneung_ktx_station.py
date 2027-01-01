"""Gangneung Station: round 2017 hall with a branch-pattern screen and a shallow cone roof.

python3 scripts/blender/gen_hero_gangneung_ktx_station.py
node scripts/regional-landmarks/gangwon/finish.mjs gangneung-ktx-station

Metres, +Y up, the plaza doors face +Z. The Kit class is shared by the other
Gangneung coast generators. Dimensions and the roof plant are estimates.
"""
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jeju_dream_tower import Surface  # noqa: E402

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'


def tint(color, k):
    """Scale an sRGB hex colour. k below 1 is shade, above 1 is sun."""
    return ''.join(f'{max(0, min(255, round(c * k))):02x}' for c in bytes.fromhex(color))


def mix(a, b, t):
    return ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(bytes.fromhex(a), bytes.fromhex(b)))


class Kit:
    """Two finishes (matte and glow) with y-up coordinates and a movable frame."""

    def __init__(self, name, glow=(.95, .72, .42), rough=.72, metal=.04, seed=7):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.matte = Surface(name + ' matte', rough, metal)
        self.lamp = Surface(name + ' glow', .4, 0, glow)
        self.rng = Random(seed)
        self.frame = [(0, 0, 0, 0)]

    def at(self, x, z, yaw=0, y=0):
        kit = self

        class Frame:
            def __enter__(self):
                kit.frame.append((x, y, z, yaw))

            def __exit__(self, *_):
                kit.frame.pop()
        return Frame()

    def world(self, p):
        x, y, z = p
        for ox, oy, oz, a in reversed(self.frame):
            c, s = cos(a), sin(a)
            x, y, z = ox + c * x + s * z, oy + y, oz - s * x + c * z
        return x, -z, y

    def face(self, pts, color, out=None, glow=False, vary=0):
        """Counterclockwise from outside, or give an outward hint to fix the winding."""
        colors = [color] * len(pts) if isinstance(color, str) else list(color)
        if out is not None:
            n = [0, 0, 0]
            for (ax, ay, az), (bx, by, bz) in zip(pts, pts[1:] + pts[:1]):
                n[0] += (ay - by) * (az + bz)
                n[1] += (az - bz) * (ax + bx)
                n[2] += (ax - bx) * (ay + by)
            if sum(a * b for a, b in zip(n, out)) < 0:
                pts, colors = pts[::-1], colors[::-1]
        if vary:
            k = 1 + self.rng.uniform(-vary, vary)
            colors = [tint(c, k) for c in colors]
        s = self.lamp if glow else self.matte
        n = len(s.vertices)
        s.vertices.extend(self.world(p) for p in pts)
        s.faces.append(tuple(range(n, n + len(pts))))
        s.colors.extend(bytes.fromhex(c) for c in colors)

    def box(self, x0, x1, y0, y1, z0, z1, color, skip='b', glow=False, vary=0, top=None, foot=None):
        """skip lists hidden sides: b bottom, t top, n back (-z), s front, w, e."""
        c = tint(color, 1 + self.rng.uniform(-vary, vary)) if vary else color
        lo = foot or c
        wall = [lo, lo, c, c]
        if 's' not in skip:
            self.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], wall, glow=glow)
        if 'n' not in skip:
            self.face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], wall, glow=glow)
        if 'e' not in skip:
            self.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], wall, glow=glow)
        if 'w' not in skip:
            self.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], wall, glow=glow)
        if 't' not in skip:
            self.face([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], top or c, glow=glow)
        if 'b' not in skip:
            self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], tint(lo, .62), glow=glow)

    def beam(self, a, b, w, h, color, glow=False, ends=True):
        """Rectangular bar between two points, w sideways and h upright."""
        d = [q - p for p, q in zip(a, b)]
        length = hypot(*d) or 1
        d = [v / length for v in d]
        flat = hypot(d[0], d[2])
        side = (d[2] / flat, 0, -d[0] / flat) if flat > 1e-6 else (1, 0, 0)
        up = (side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0])
        up = [-v for v in up] if up[1] < 0 else up

        def ring(p):
            return [tuple(p[i] + s * w / 2 * side[i] + t * h / 2 * up[i] for i in range(3))
                    for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        p, q = ring(a), ring(b)
        outs = ([-v for v in up], side, up, [-v for v in side])
        for i in range(4):
            j = (i + 1) % 4
            shade = tint(color, .7) if i == 0 else color
            self.face([p[i], p[j], q[j], q[i]], shade, outs[i], glow)
        if ends:
            self.face(p, color, [-v for v in d], glow)
            self.face(q, color, d, glow)

    def lathe(self, profile, color, n=16, x=0, z=0, a0=0, a1=tau, glow=False, vary=0):
        """Profile points are (radius, height[, colour]) with the outside on the left going up."""
        for i in range(n):
            a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
            k = 1 + self.rng.uniform(-vary, vary) if vary else 1
            for p, q in zip(profile, profile[1:]):
                ca, cb = (tint(v[2] if len(v) > 2 else color, k) for v in (p, q))
                pts = [(x + sin(a) * p[0], p[1], z + cos(a) * p[0]), (x + sin(b) * p[0], p[1], z + cos(b) * p[0]),
                       (x + sin(b) * q[0], q[1], z + cos(b) * q[0]), (x + sin(a) * q[0], q[1], z + cos(a) * q[0])]
                cs = [ca, ca, cb, cb]
                if p[0] < 1e-6:
                    pts, cs = pts[1:], cs[1:]
                elif q[0] < 1e-6:
                    pts, cs = pts[:3], cs[:3]
                self.face(pts, cs, glow=glow)

    def post(self, x, z, r, y0, y1, color, n=8, cap=True, glow=False, r1=None):
        r1 = r if r1 is None else r1
        self.lathe([(r, y0), (r1, y1)] + ([(0, y1)] if cap else []), color, n, x, z, glow=glow)

    def prism(self, plan, y0, y1, color, top=None, bottom=None, foot=None, glow=False):
        """Extrude an [(x, z)] outline. Winding is fixed here."""
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(plan, plan[1:] + plan[:1]))
        if area > 0:
            plan = plan[::-1]
        lo = foot or color
        for (ax, az), (bx, bz) in zip(plan, plan[1:] + plan[:1]):
            self.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], [lo, lo, color, color],
                      (az - bz, 0, bx - ax), glow)
        if top != '':
            self.face([(x, y1, z) for x, z in plan], top or color, (0, 1, 0), glow)
        if bottom:
            self.face([(x, y0, z) for x, z in plan], bottom, (0, -1, 0))

    def rail(self, path, color, h=1.1, step=1.6, bars=3, w=.05, glass=None):
        """Handrail along [(x, y, z)]: posts, a top rail and thinner bars."""
        for a, b in zip(path, path[1:]):
            length = hypot(b[0] - a[0], b[2] - a[2])
            n = max(1, round(length / step))
            for i in range(n + 1):
                t = i / n
                p = [u + (v - u) * t for u, v in zip(a, b)]
                self.box(p[0] - w / 2, p[0] + w / 2, p[1], p[1] + h, p[2] - w / 2, p[2] + w / 2, color, 'bt')
            for j in range(bars):
                y = h * (1 - .8 * j / max(1, bars))
                s = w * (1.5 if j == 0 else .7)
                self.beam((a[0], a[1] + y, a[2]), (b[0], b[1] + y, b[2]), s, s, color, ends=False)

    def steps(self, x0, x1, z0, z1, y0, y1, n, color, base=None):
        """Stairs rising from z1 (front, y0) to z0 (back, y1)."""
        for i in range(n):
            u, v = z1 + (z0 - z1) * i / n, z1 + (z0 - z1) * (i + 1) / n
            y = y0 + (y1 - y0) * (i + 1) / n
            self.box(x0, x1, y0 - .4 if base is None else base, y, min(z0, v), u, color, 'bn', vary=.05, foot=tint(color, .72))

    def pine(self, x, z, h, lean=(.6, .2), spread=1, seed=1, y=0):
        """Red pine: bent trunk, bare lower part and flat layered crowns."""
        rng = Random(seed)
        pts = [(x + lean[0] * t * t * h * .22, y + h * t * .86, z + lean[1] * t * t * h * .22 + .12 * sin(5 * t))
               for t in (0, .22, .45, .68, 1)]
        n = 7
        for i, (p, q) in enumerate(zip(pts, pts[1:])):
            r, s = (.045 * h * spread ** .5 * (1 - .19 * k) for k in (i, i + 1))
            c, d = (mix('4f4036', '9a5b3c', k / 4) for k in (i, i + 1))
            for j in range(n):
                a, b = tau * j / n, tau * (j + 1) / n
                self.face([(p[0] + r * sin(a), p[1], p[2] + r * cos(a)), (p[0] + r * sin(b), p[1], p[2] + r * cos(b)),
                           (q[0] + s * sin(b), q[1], q[2] + s * cos(b)), (q[0] + s * sin(a), q[1], q[2] + s * cos(a))],
                          [c, c, d, d], vary=.08)
        crown = [(0, 0, 1, 1)] + [(cos(a) * 1.0, sin(a) * 1.0, t, .78) for a, t in
                                  zip([rng.uniform(0, 1) + tau * i / 5 for i in range(5)], (.62, .74, .83, .68, .9))]
        for cx, cz, t, k in crown:
            r = h * .2 * k * spread
            ox, oz = x + lean[0] * t * t * h * .22 + cx * r * .95, z + lean[1] * t * t * h * .22 + cz * r * .95
            cy = y + h * (.1 + .8 * t)
            if cx or cz:
                self.beam((x + lean[0] * t * t * h * .15, cy - h * .1, z + lean[1] * t * t * h * .15),
                          (ox, cy - r * .1, oz), .05 * h * .3, .05 * h * .3, '6c4a36', ends=False)
            m = 8
            rows = []
            for dy, rr in ((-.2, .55), (-.04, 1), (.2, .74)):
                rows.append([(ox + r * rr * rng.uniform(.82, 1.12) * sin(tau * (j + .3 * dy) / m), cy + r * (dy + rng.uniform(-.05, .05)),
                              oz + r * rr * rng.uniform(.82, 1.12) * cos(tau * (j + .3 * dy) / m)) for j in range(m)])
            for j in range(m):
                q, g = (j + 1) % m, rng.choice(['47693d', '527446', '3e5e37'])
                self.face([(ox, cy - r * .12, oz), rows[0][q], rows[0][j]], '2b4129')
                for lo, hi, u, v in ((rows[0], rows[1], .62, .85), (rows[1], rows[2], .88, 1.14)):
                    self.face([lo[j], lo[q], hi[q], hi[j]], [tint(g, u)] * 2 + [tint(g, v)] * 2)
                self.face([rows[2][j], rows[2][q], (ox, cy + r * .36, oz)], [tint(g, 1.14)] * 2 + [tint(g, 1.3)])

    def save(self, ident):
        for s in (self.matte, self.lamp):
            s.build()
        out = HEROES / f'{ident}.glb'
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_animations=False,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False)
        print(ident, sum(len(o.data.loop_triangles) for o in bpy.data.objects), 'triangles')


# Hand drawn Hangul strokes in a unit cell, y up. 'O' is a ring.
JAMO = {
    'ㄱ': [[(0, 1), (1, 1), (1, 0)]], 'ㄴ': [[(0, 1), (0, 0), (1, 0)]], 'ㄷ': [[(1, 1), (0, 1), (0, 0), (1, 0)]],
    'ㄹ': [[(0, 1), (1, 1), (1, .52), (0, .52), (0, 0), (1, 0)]], 'ㅁ': [[(0, 0), (0, 1), (1, 1), (1, 0), (0, 0)]],
    'ㅂ': [[(0, 1), (0, 0), (1, 0), (1, 1)], [(0, .5), (1, .5)]], 'ㅅ': [[(.5, 1), (.5, .65), (0, 0)], [(.5, .62), (1, 0)]],
    'ㅇ': 'O', 'ㅈ': [[(0, 1), (1, 1)], [(.5, 1), (.5, .65), (0, 0)], [(.5, .62), (1, 0)]],
    'ㅊ': [[(.3, 1.12), (.7, 1.12)], [(0, .84), (1, .84)], [(.5, .84), (.5, .55), (0, 0)], [(.5, .52), (1, 0)]],
    'ㅋ': [[(0, 1), (1, 1), (1, 0)], [(0, .55), (1, .55)]], 'ㅌ': [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .5), (1, .5)]],
    'ㅍ': [[(0, 1), (1, 1)], [(.28, 1), (.28, 0)], [(.72, 1), (.72, 0)], [(0, 0), (1, 0)]],
    'ㅎ': [[(.3, 1.15), (.7, 1.15)], [(0, .86), (1, .86)], 'O'],
    'ㅏ': [[(.4, 1), (.4, 0)], [(.4, .5), (1, .5)]], 'ㅐ': [[(.2, 1), (.2, 0)], [(.2, .5), (.85, .5)], [(.85, 1), (.85, 0)]],
    'ㅓ': [[(.75, 1), (.75, 0)], [(.05, .5), (.75, .5)]], 'ㅔ': [[(.5, 1), (.5, 0)], [(0, .5), (.5, .5)], [(.95, 1), (.95, 0)]],
    'ㅕ': [[(.8, 1), (.8, 0)], [(.1, .68), (.8, .68)], [(.1, .34), (.8, .34)]], 'ㅣ': [[(.6, 1), (.6, 0)]],
    'ㅠ': [[(0, 1), (1, 1)], [(.33, 1), (.33, 0)], [(.67, 1), (.67, 0)]],
    'ㅗ': [[(0, 0), (1, 0)], [(.5, 1), (.5, 0)]], 'ㅜ': [[(0, 1), (1, 1)], [(.5, 1), (.5, 0)]], 'ㅡ': [[(0, .5), (1, .5)]],
}
LEADS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
VOWELS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
TAILS = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'


def letters(kit, text, x, y, z, size, color, glow=True, weight=.095, gap=1.12, vertical=False):
    """Raised strokes centred on x with the baseline at y, readable from +Z."""
    def stroke(a, b):
        w = weight * size
        d = hypot(b[0] - a[0], b[1] - a[1]) or 1
        ux, uy = (b[0] - a[0]) / d * w / 2, (b[1] - a[1]) / d * w / 2
        kit.face([(a[0] - ux + uy, a[1] - uy - ux, z), (b[0] + ux + uy, b[1] + uy - ux, z),
                  (b[0] + ux - uy, b[1] + uy + ux, z), (a[0] - ux - uy, a[1] - uy + ux, z)], color, (0, 0, 1), glow)

    def place(jamo, x0, y0, w, h):
        for path in JAMO[jamo]:
            if path == 'O':
                k = .8 if jamo == 'ㅎ' else 1
                pts = [(x0 + w / 2 + w * .5 * sin(tau * i / 12), y0 + h * k / 2 + h * k / 2 * cos(tau * i / 12)) for i in range(13)]
            else:
                pts = [(x0 + u * w, y0 + v * h) for u, v in path]
            for a, b in zip(pts, pts[1:]):
                stroke(a, b)

    n = len(text)
    for i, ch in enumerate(text):
        if ch == ' ':
            continue
        code = ord(ch) - 0xAC00
        lead, vowel, tail = LEADS[code // 588], VOWELS[code % 588 // 28], TAILS[code % 28].strip()
        ox = x - size / 2 if vertical else x + (i - n / 2) * size * gap + size * (gap - 1) / 2
        oy = y - i * size * gap if vertical else y
        low, top = (.4, .92) if tail else (.04, .92)
        if vowel in 'ㅗㅜㅡㅠ':
            mid = low + (top - low) * .46
            place(lead, ox + .2 * size, oy + (mid + .06) * size, .6 * size, (top - mid - .06) * size)
            place(vowel, ox + .04 * size, oy + low * size, .92 * size, (mid - low - .06) * size)
        else:
            place(lead, ox + .06 * size, oy + (low + .06) * size, .44 * size, (top - low - .1) * size)
            place(vowel, ox + .58 * size, oy + low * size, .36 * size, (top - low + .04) * size)
        if tail:
            place(tail, ox + .24 * size, oy + .02 * size, .6 * size, .27 * size)


R, STEP = 32.8, pi / 16
STEEL, PEARL, SILVER, RIB = '596878', 'dbdedd', 'a2afb7', 'f0f3ef'


def rim(i, y, r=R):
    return r * sin(i * STEP), y, r * cos(i * STEP)


def drum(k):
    for i in range(-16, 16):
        def on(u, y, off=0, i=i):
            a, b = rim(i, y, R + off), rim(i + 1, y, R + off)
            return a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u
        am = (i + .5) * STEP
        out = (sin(am), 0, cos(am))

        def band(y, h, color, off, a=0, b=1, glow=False, vary=0):
            k.face([on(a, y, off), on(b, y, off), on(b, h, off), on(a, h, off)], color, out, glow, vary)

        def rib(p, q, w=.22, off=.44):
            """Raised bar on the screen, with visible returns."""
            du, dy = (q[0] - p[0]) * 6.43, q[1] - p[1]
            n = hypot(du, dy)
            nx, ny = -dy / n * w / 2 / 6.43, du / n * w / 2
            f = [(p[0] + nx, p[1] + ny), (p[0] - nx, p[1] - ny), (q[0] - nx, q[1] - ny), (q[0] + nx, q[1] + ny)]
            k.face([on(*v, off) for v in f], RIB, out)
            for a, b, c in ((f[1], f[2], 'aab2b4'), (f[3], f[0], 'c6cccc')):
                k.face([on(*a, .3), on(*b, .3), on(*b, off), on(*a, off)], c)
                k.face([on(*a, off), on(*b, off), on(*b, .3), on(*a, .3)], c)

        # White screen: a panelled skin behind a forest of forking branches.
        for row in range(4):
            for col in range(4):
                y0, y1 = 12.3 + row * 2.4, 12.3 + (row + 1) * 2.4
                shade = tint('c6cbcb', .9 + .035 * row + .03 * ((3 * i + 5 * col + 7 * row) % 5) / 2)
                if (5 * i + 3 * col + 2 * row) % 7 == 0:
                    shade = '71889a'
                band(y0, y1, shade, .32, col / 4, (col + 1) / 4)
        band(21.8, 22, PEARL, .46)
        flip = i % 2 == 0
        for (u0, y0), (u1, y1) in (
                [((0, 12.3), (0, 22)), ((.5, 12.3), (.5, 17)), ((.5, 17), (.26, 22)), ((.5, 17), (.74, 22)),
                 ((0, 14.2), (.26, 18.2)), ((.26, 18.2), (.14, 22)), ((.26, 12.3), (.38, 14.6)), ((.38, 14.6), (.5, 15.2)),
                 ((1, 13.1), (.75, 16.2)), ((.75, 16.2), (.62, 19.5)), ((.75, 16.2), (.88, 20.2)), ((.88, 20.2), (.86, 22))]):
            if flip:
                u0, u1 = 1 - u0, 1 - u1
            rib((u0, y0), (u1, y1), .26 if y0 == 12.3 else .17)
        k.face([on(0, 12.3), on(1, 12.3), on(1, 12.3, .32), on(0, 12.3, .32)], STEEL, (0, -1, 0))

        # Two storeys of glass, floor slab, blinds and occupied rooms.
        entry = -2 <= i < 2
        base = 7.5 if entry else 0
        g0, g1 = '1a2c40', '4b6780'
        k.face([on(0, base), on(1, base), on(1, 7.6), on(0, 7.6)], [g0, g0, '2d4459', '2d4459'], out)
        k.face([on(0, 7.6), on(1, 7.6), on(1, 12.3), on(0, 12.3)], ['2d4459', '2d4459', g1, g1], out)
        for j in range(3):
            a, b = j / 3 + .025, (j + 1) / 3 - .01
            c = ['5b7990', '50708a', '64839a', '486781'][(i * 5 + j * 3) % 4]
            k.face([on(a, 9, .03), on(b, 9, .03), on(b, 12.1, .03), on(a, 12.1, .03)], [tint(c, .75)] * 2 + [c] * 2, out)
            if (i + 2 * j) % 3:
                band(9.2, 11.7, '8fa3ab', .05, a + .02, b - .02, True)
            if not entry:
                k.face([on(a, 1.95, .03), on(b, 1.95, .03), on(b, 7.4, .03), on(a, 7.4, .03)],
                       [tint(c, .55)] * 2 + [tint(c, .85)] * 2, out)
                band(.9, 1.55, '6e6a63', .06, a - .015, b, vary=.06)
                if (2 * i + j) % 4:
                    band(5.3, 7.2, '7d929c', .05, a + .02, b - .02, True)
        band(7.7, 8.9, '21323f', .06)
        band(8.18, 8.4, SILVER, .1)
        for u in (0, 1 / 3, 2 / 3):
            p, q, r, s = on(u, base, .02), on(u + .02, base, .02), on(u, base, .2), on(u + .02, base, .2)
            up = [(v[0], 12.3, v[2]) for v in (p, q, r, s)]
            k.face([r, s, up[3], up[2]], SILVER, out)
            k.face([p, r, up[2], up[0]], tint(SILVER, .7))
            k.face([s, q, up[1], up[3]], tint(SILVER, .7))
        if not entry:
            band(1.6, 1.85, STEEL, .12)
            band(4.9, 5.1, '8895a0', .12)
            band(0, .9, '77736c', .1, vary=.06)
            k.face([on(0, .9, .1), on(1, .9, .1), on(1, .9), on(0, .9)], '8b877e', (0, 1, 0))
        # Lit reveal under the screen. It reads as a ring of light at night.
        band(12.08, 12.26, 'c9d3d6', .08, glow=True)


def roof(k):
    """Shallow blue-grey metal cone with fine seams and a raised round lantern."""
    out, inner = 35.6, 12.8
    for i in range(32):
        a, b = rim(i, 22, R + .3), rim(i + 1, 22, R + .3)
        o = (a[0] + b[0], 0, a[2] + b[2])
        c, d = rim(i, 22.25, out), rim(i + 1, 22.25, out)
        k.face([a, b, d, c], 'a3abae', (0, -1, 0))
        e, f = rim(i, 22.6, out), rim(i + 1, 22.6, out)
        k.face([c, d, f, e], PEARL, o)
        shades = ['8b9aa5', '94a3ad']
        for r0, y0, r1, y1, t in ((out, 22.6, 24, 23.35, .95), (24, 23.35, inner, 24, 1)):
            lo, hi = tint(shades[i % 2], t), tint(shades[i % 2], t + .05)
            k.face([rim(i, y0, r0), rim(i + 1, y0, r0), rim(i + 1, y1, r1), rim(i, y1, r1)], [lo, lo, hi, hi], (0, 1, 0))
        for q in (i, i + .5):
            p0, p1 = rim(q - .012, 22.63, out - .1), rim(q + .012, 22.63, out - .1)
            q1, q0 = rim(q + .03, 24.03, inner), rim(q - .03, 24.03, inner)
            k.face([p0, p1, q1, q0], '7a8994', (0, 1, 0))
        # Lantern: ring of glass, thin brim and its own cone.
        g0, g1 = rim(i, 24, 12.2), rim(i + 1, 24, 12.2)
        h0, h1 = rim(i, 25.7, 12.2), rim(i + 1, 25.7, 12.2)
        k.face([g0, g1, h1, h0], ['5f7884', '5f7884', '9fb6bd', '9fb6bd'], (g0[0] + g1[0], 0, g0[2] + g1[2]), i % 3 != 1)
        k.box(g0[0] - .07, g0[0] + .07, 24, 25.7, g0[2] - .07, g0[2] + .07, PEARL, 'bt')
        k.face([rim(i, 25.7, inner), rim(i + 1, 25.7, inner), rim(i + 1, 26.05, inner), rim(i, 26.05, inner)], PEARL, (g0[0] + g1[0], 0, g0[2] + g1[2]))
        k.face([rim(i, 26.05, inner), rim(i + 1, 26.05, inner), rim(i + 1, 26.9, 2.6), rim(i, 26.9, 2.6)], ['8b9aa5', '93a2ac'][i % 2], (0, 1, 0))
        k.face([h0, h1, rim(i + 1, 25.7, inner), rim(i, 25.7, inner)], '9aa3a6', (0, -1, 0))
    k.lathe([(2.6, 26.8), (2.6, 27.5), (0, 27.8)], '9fc0dc', 16, glow=True)


def entrance(k):
    half, _, face = rim(2, 0)

    def front(a, b, y, h, z, color, glow=False):
        k.face([(a, y, z), (b, y, z), (b, h, z), (a, h, z)], color, glow=glow)

    front(-half, half, 0, 7.5, face, ['1b2d3d', '1b2d3d', '3f5a6e', '3f5a6e'])
    for i in range(-2, 2):
        a, b = rim(i, 7.5), rim(i + 1, 7.5)
        k.face([(a[0], 7.5, face - .01), (b[0], 7.5, face - .01), b, a], '8b979e', (0, -1, 0))
    k.box(-half, half, 0, .5, face, face + .06, '6d6963', 'bnt')
    # Three draught lobbies with sliding leaves, transoms and a lit header.
    for x in (-7, 0, 7):
        for d in (-3.3, -1.65, 0, 1.65, 3.3):
            k.box(x + d - .06, x + d + .06, 1.45, 5.55, face + .02, face + .2, SILVER, 'bn')
        for d in (-3.3, -1.65, 0, 1.65):
            a = x + d + .07
            front(a, a + 1.51, .5, 5, face + .1, ['39535f', '39535f', '5c7d8f', '5c7d8f'])
            front(a + .1, a + 1.41, 4, 4.8, face + .14, '8ea4ab', True)
            front(a, a + 1.51, 1.58, 1.7, face + .14, STEEL)
            front(a, a + 1.51, 2.62, 2.7, face + .14, 'c9d5d8')
        for d in (-.2, .2):
            k.box(x + d - .035, x + d + .035, 2.3, 3.1, face + .1, face + .28, PEARL, '')
        k.box(x - 3.45, x + 3.45, 5.55, 6.76, face, face + .22, '30424c', 'nb')
        front(x - 3.4, x + 3.4, 5.02, 5.45, face + .24, 'd9dcd2', True)
        front(x - 3.4, x + 3.4, 6.28, 6.42, face + .24, SILVER)
        # Tactile strip and mat, on the paved apron.
        k.box(x - 1.6, x + 1.6, 1.4, 1.53, face + .5, face + 2.4, '4d5154', 'b')
        k.box(x - .3, x + .3, 1.4, 1.54, face + 2.4, 37.6, 'b7963f', 'b')
    for x in (-10.7, 10.7):
        k.box(x - .22, x + .22, 0, 7.5, face, face + .45, STEEL, 'bn')
    # Paved apron flush with the plaza (the game sinks the model by 1.5 m).
    for ix in range(-6, 6):
        for iz in range(3):
            k.box(ix * 4 + .02, ix * 4 + 3.98, 1.1, 1.5, 32.9 + iz * 1.65, 34.51 + iz * 1.65,
                  ['a5a198', '9b978f', 'afaba2'][(ix + 2 * iz) % 3], 'bn', vary=.05)
    # Low canopies, long one on the left as seen from the plaza.
    k.box(-11.2, 11.2, 6.97, 7.3, 30, 35.7, 'b6c0c5', '', top='8d989e')
    k.box(-23, -1, 6.54, 6.84, 32.1, 36.25, PEARL, '', top='aab2b4')
    for x in (-21.5, -11.5, -1.5):
        k.box(x - .17, x + .17, 0, 6.54, 35.43, 35.77, PEARL)
        k.box(x - .21, x + .21, 6.33, 6.54, 32.28, 36.15, SILVER, '')
        k.box(x - .21, x + .21, 0, 1.8, 35.39, 35.81, STEEL)
    for j in range(17):
        x = -22 + 2 * j
        y, z = (6.52, 36.2) if x < 0 else (6.95, 35.65)
        k.box(x - .06, x + .06, y - .1, y, z - 3.7, z, 'cbd1d3', 't')
        if j % 2:
            k.box(x + .5, x + 1.5, y - .05, y, z - 1.6, z - 1.4, 'f4ecd6', 't', glow=True)
    # Platform and way out blades below the long canopy.
    for x, c in ((-16.5, '1f4f7d'), (-6.5, '1f4f7d')):
        k.box(x - 1.6, x + 1.6, 5.75, 6.3, 34.3, 34.45, c, '')
        front(x - 1.3, x + .3, 5.95, 6.1, 34.47, 'e6ebea', True)
        front(x + .7, x + 1.2, 5.88, 6.18, 34.47, 'e6ebea', True)
    letters(k, '강릉역', 0, 18.2, 33.42, 2.3, '1c4d80')


if __name__ == '__main__':
    kit = Kit('Gangneung Station', (.72, .74, .72))
    drum(kit)
    roof(kit)
    entrance(kit)
    kit.save('gangneung-ktx-station')
