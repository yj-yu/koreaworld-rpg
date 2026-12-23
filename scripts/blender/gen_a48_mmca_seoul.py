"""
scripts/blender/gen_a48_mmca_seoul.py -- Headless Hero Landmark Generator (MIT License)

A48 National Museum of Modern and Contemporary Art, Seoul (MMCA Seoul), Sogyeok-dong
(종로구 소격동 국립현대미술관 서울, 37.579021, 126.980689)
Writes public/models/heroes/mmca-seoul.glb. Local frame rotated by ry = -0.171 rad in the game:
-X faces Samcheong-ro and Gyeongbokgung, the notch x > 24, z -30..44 stays open around Jongchinbu.

What is documented
  - Brick building: outpatient clinic of the Keijo Medical College hospital, later the Defense
    Security Command, registered heritage no. 375. North half finished May 1932, south half
    December 1933. Three storeys, brick walls with reinforced concrete slabs, parapet with an
    inner rain channel. Large, densely set windows on a flat wall; a semicircular stair hall
    stands out of the front of the north half and another out of the back of the south half; the
    west side is wider at the north end; the south half has a porch and a front that steps forward
    with curved joints. (National Archives of Korea, theme.archives.go.kr, medical.do?flag=20)
  - New blocks (MPART, 2013): at most three storeys, curved terracotta tile in four pale brown
    shades that turn from cream to pale gold, some pale grey granite, glass, black steel; plain
    tiled masses over ground floor glazing with thin frames; six grass and pale paving courts.
    (Korea JoongAng Daily 10409673, divisare 304141, koreascience JAKO201711656578612)

  - Jongchinbu (Gyeonggeundang, Okcheopdang), back on its own ground in 2013: 7 by 5 and 5 by 3 bays,
    hip-and-gable roofs, double eaves, dressed granite base. (encykorea.aks.ac.kr E0053022)
  - Height limit of the site 12 m; six courts; no single main front. (design.co.kr 32960)

Plan, from the Esri World Imagery satellite picture, looked at only. Roads in it lie on the map roads to
about 2 m. It was taken from the east: a roof stands 0.7 m further west for each metre of height (the north-east corner
of the brick bar shows both its foot and its top), so every footprint is the roof outline moved back by
that lean. Heights come from the same lean and from the length of the shadows. Expect 1 to 2 m of error.
  brick bar  x -52..-35, z -3..83, 3 storeys, a round ended stair tower at its north end
  court hall x -35..8, z 15..32;  lawn block x 8..38, z 7..39;  ribbed metal roof x 3..30, z 44..87
  rear block round a small court x -35..2, z 37..83;  north-west, north and north-east blocks
  open ground: lawn and sand court z -24..0, sunk court x -16..7, z -60..-36

Estimates: every dimension, the number and size of windows, sash pattern, cement bands, place of the porch,
positions of punched openings, bay widths and heights of the two old halls, terrace levels.

5 meshes, 5 draws. Three small procedural pictures (brick and tile 256 px, granite 128 px), no photographs.
  Granite_Plinth_Madang, Heritage_Red_Brick, Modern_Basalt_Terracotta,
  Gallery_Curtainwall_Steel, Night_Glow_Gallery (panes that light after sunset)

Usage:
  python scripts/blender/gen_a48_mmca_seoul.py [-- raw.glb]
  MMCA_DAY=1 with -- raw.glb leaves the lamps off, to inspect the daytime look.
"""
import math
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero

SKIRT_Y, DECK = -4.20, 1.15
UPPER, OLD = 2.15, 1.75        # terrace under the north-east arm, terrace of the old halls

SKIRT = 0x86847e
PAVING = 0xbdbab2
CURB = 0xa9a69e
CEMENT = 0xc9c3b6
GIWA = 0x5b5f63
TIMBER = 0x7d4a3a
GREEN = 0x5f7f70
PLASTER = 0xcfc8b8
LAWN = 0x66694a
SAND = 0xa58f76
DECKING = 0x765a48
ZINC = 0x565e60
WHITE = 0xd3d2cc
BRICK = 0xa36b58
TERRA = 0xd8cab2
SOFFIT = 0xb9b4a9
GRAVEL = 0x9b9890
COPING = 0x8f8b83
STEEL = 0x24272b
FRAME = 0xd3cec2
LIT = 0x4b5a64
DARK = 0x3f4e58
LED = 0xdad5ca


def lin(h, shade=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        c = c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
        out.append(min(1.0, c * shade))
    return (*out, 1.0)


def pick(*key):
    """Repeatable 0..1 number for a place."""
    n = math.sin(sum((k + 1.7) * w for k, w in zip(key, (12.9898, 78.233, 37.719, 9.131)))) * 43758.5453
    return n - math.floor(n)


# ---------------------------------------------------------------- pictures
def picture(kind):
    rng = np.random.default_rng({'brick': 3, 'tile': 5, 'granite': 7}[kind])
    im = np.ones((256, 256, 3), np.float32)
    if kind == 'brick':          # 1.76 x 2.24 m: 8 bricks by 32 courses, stretcher bond
        for r in range(32):
            for b in range(8):
                x = b * 32 + (16 if r % 2 else 0)
                tone = rng.uniform(.80, 1.0) * np.array([1, rng.uniform(.94, 1), rng.uniform(.92, 1)])
                for i in range(1, 32):
                    im[r*8+1:r*8+8, (x + i) % 256] = tone
                im[r*8+1:r*8+8, x % 256] = (.86, 1.0, 1.0)
            im[r*8] = (.86, 1.0, 1.0)
    elif kind == 'tile':         # 4.8 x 4.8 m: 4 long tiles by 16 courses, curved face, four shades
        shades = np.array([[1, 1, 1], [.97, .96, .94], [.985, .97, .94], [.94, .93, .91]], np.float32)
        curve = np.array([.70, .90, .94, .97, .99, 1, 1, 1, 1, .99, .98, .96, .94, .92, .89, .82])
        for r in range(16):
            for b in range(4):
                x = b * 64 + (r % 2) * 32
                cell = shades[rng.integers(4)] * curve[:, None]
                for i in range(64):
                    im[r*16:r*16+16, (x + i) % 256] = cell * (.82 if i == 0 else 1)
    else:                        # 3.6 x 3.6 m: 3 by 6 slabs
        for r in range(6):
            y0, y1 = round(r * 256 / 6), round((r + 1) * 256 / 6)
            for b in range(3):
                x0, x1 = round(b * 256 / 3), round((b + 1) * 256 / 3)
                im[y0:y1, x0:x1] = rng.uniform(.90, 1.0)
            for b in range(3):
                im[y0:y1, (round(b * 256 / 3) + (43 if r % 2 else 0)) % 256] = .70
            im[y0] = .70
    im *= rng.normal(1, .012, (256, 256, 1))
    if kind == 'brick':          # one plain spot for untextured faces
        im[0:4, 0:4] = 1.0
    else:
        im[126:130, 126:130] = 1.0
    if kind == 'granite':        # flat slabs need no more than 128 px
        im = (im[::2, ::2] + im[1::2, ::2] + im[::2, 1::2] + im[1::2, 1::2]) / 4
    return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)


SCALE = {'brick': (1.76, 2.24), 'tile': (4.8, 4.8), 'granite': (3.6, 3.6)}
PLAIN = {'brick': (2/256, 1-2/256), 'tile': (.5, .5), 'granite': (.5, .5)}


class Bucket:
    def __init__(self, name, rough, metal, tex=None, glow=0.0):
        self.name, self.rough, self.metal, self.tex, self.glow = name, rough, metal, tex, glow
        self.p, self.f, self.c, self.uv = [], [], [], []

    def face(self, pts, out, color, shade=1.0, tex=False, uv=None):
        """Flat polygon turned towards out. shade is one number or one per corner."""
        p = [np.array(q, float) for q in pts]
        n = np.cross(p[1] - p[0], p[2] - p[0])
        if np.linalg.norm(n) < 1e-9:
            n = np.cross(p[2] - p[0], p[-1] - p[0])
        sh = [shade] * len(p) if np.isscalar(shade) else list(shade)
        if np.dot(n, out) < 0:
            p, sh, n = p[::-1], sh[::-1], -n
        n = n / np.linalg.norm(n)
        i = len(self.p)
        self.p += [(q[0], -q[2], q[1]) for q in p]
        self.f.append(tuple(range(i, i + len(p))))
        self.c += [lin(color, s) for s in sh]
        if self.tex:
            if uv:
                self.uv += [uv(q) for q in p]
            elif tex:
                su, sv = SCALE[self.tex]
                if abs(n[1]) > .7:
                    self.uv += [(q[0] / su, q[2] / sv) for q in p]
                else:
                    h = math.hypot(n[0], n[2])
                    self.uv += [((q[0] * n[2] - q[2] * n[0]) / h / su, q[1] / sv) for q in p]
            else:
                self.uv += [PLAIN[self.tex]] * len(p)

    def box(self, x0, x1, y0, y1, z0, z1, color, shade=1.0, sides='nesw', top=True, bot=False, tex=False):
        for s in sides:
            x, z, o = {'n': ((x0, x1), (z0, z0), (0, 0, -1)), 's': ((x0, x1), (z1, z1), (0, 0, 1)),
                       'w': ((x0, x0), (z0, z1), (-1, 0, 0)), 'e': ((x1, x1), (z0, z1), (1, 0, 0))}[s]
            self.face([(x[0], y0, z[0]), (x[1], y0, z[1]), (x[1], y1, z[1]), (x[0], y1, z[0])], o, color, shade, tex)
        ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        if top:
            self.face([(x, y1, z) for x, z in ring], (0, 1, 0), color, shade * 1.03, tex)
        if bot:
            self.face([(x, y0, z) for x, z in ring], (0, -1, 0), color, shade * .8, tex)

    def finish(self, folder):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.p, [], self.f)
        col = me.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        idx = np.empty(len(me.loops), int)
        me.loops.foreach_get('vertex_index', idx)
        col.data.foreach_set('color', np.array(self.c, np.float32)[idx].ravel())
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = self.rough
        bsdf.inputs['Metallic'].default_value = self.metal
        if self.glow:
            bsdf.inputs['Emission Color'].default_value = (1.0, .82, .48, 1)
            bsdf.inputs['Emission Strength'].default_value = self.glow
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        src = vc.outputs['Color']
        if self.tex:
            uv = me.uv_layers.new(name='UVMap')
            uv.data.foreach_set('uv', np.array(self.uv, np.float32)[idx].ravel())
            path = str(Path(folder) / f'mmca-{self.tex}.png')
            Image.fromarray(picture(self.tex)).save(path, optimize=True)
            im = nt.nodes.new('ShaderNodeTexImage')
            im.image = bpy.data.images.load(path)
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
            mix.inputs[0].default_value = 1
            nt.links.new(im.outputs['Color'], mix.inputs[6])
            nt.links.new(src, mix.inputs[7])
            src = mix.outputs[2]
        nt.links.new(src, bsdf.inputs['Base Color'])
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(ob)
        me.calc_loop_triangles()
        print(f'  {self.name}: {len(me.loop_triangles)} tris, {len(self.p)} verts')
        return len(me.loop_triangles)


G = B = M = S = E = None       # granite, brick, modern, steel and glass, glow


# ---------------------------------------------------------------- walls
class Side:
    """An upright plane. a runs along it, out points away from the building."""

    def __init__(self, way, c):
        self.way, self.c = way, c
        self.n = {'w': (-1, 0, 0), 'e': (1, 0, 0), 'n': (0, 0, -1), 's': (0, 0, 1)}[way]

    def at(self, a, y, o=0.0):
        k = self.c + o * (self.n[0] + self.n[2])
        return (k, y, a) if self.way in 'we' else (a, y, k)

    def quad(self, m, a0, a1, y0, y1, o, color, shade=1.0, tex=False):
        m.face([self.at(a0, y0, o), self.at(a1, y0, o), self.at(a1, y1, o), self.at(a0, y1, o)], self.n, color, shade, tex)

    def along(self, s):
        return (0, 0, s) if self.way in 'we' else (s, 0, 0)

    def bar(self, m, a0, a1, y0, y1, o0, o1, color, shade=1.0, ends='lrtb', tex=False):
        """A bar on the wall from depth o0 to o1, without its back."""
        self.quad(m, a0, a1, y0, y1, o1, color, shade, tex)
        for k, a, s in (('l', a0, -1), ('r', a1, 1)):
            if k in ends:
                m.face([self.at(a, y0, o0), self.at(a, y0, o1), self.at(a, y1, o1), self.at(a, y1, o0)], self.along(s), color, shade * .95)
        for k, y, s in (('b', y0, -1), ('t', y1, 1)):
            if k in ends:
                m.face([self.at(a0, y, o0), self.at(a1, y, o0), self.at(a1, y, o1), self.at(a0, y, o1)], (0, s, 0), color, shade * (1.04 if s > 0 else .75))


def wall(side, m, a0, a1, y0, y1, holes, color, depth, reveal):
    """Textured wall with real openings and their cheeks. The bands give the sill and the head."""
    ys = sorted({y0, y1, *(h[2] for h in holes), *(h[3] for h in holes)})
    ys = [y for y in ys if y0 <= y <= y1]
    rows = []
    for lo, hi in zip(ys, ys[1:]):
        spans, a = [], a0
        for h in sorted(h for h in holes if h[2] < hi - 1e-6 and h[3] > lo + 1e-6):
            if h[0] > a + 1e-6:
                spans.append((a, h[0]))
            a = max(a, h[1])
        if a < a1 - 1e-6:
            spans.append((a, a1))
        rows.append((lo, hi, spans))
    tone = lambda y: .88 + .14 * min(1, max(0, (y - DECK) / 6))
    for lo, hi, spans in rows:
        for p, q in spans:
            t0, t1 = tone(lo), tone(hi)
            side.quad(m, p, q, lo, hi, 0, color, [t0, t0, t1, t1], True)
    for p, q, lo, hi in holes:
        for a, s in ((p, 1), (q, -1)):
            m.face([side.at(a, lo), side.at(a, hi), side.at(a, hi, -depth), side.at(a, lo, -depth)], side.along(s), reveal, .80)


def sash(side, a0, a1, y0, y1, o, lit):
    """Painted steel sash: frame behind, two casements under one top light."""
    side.quad(S, a0, a1, y0, y1, o, FRAME, .92)
    f, mid, tr = .07, (a0 + a1) / 2, y0 + (y1 - y0) * .68
    for i, (p, q, lo, hi) in enumerate(((a0 + f, mid - f / 2, y0 + f, tr - f / 2), (mid + f / 2, a1 - f, y0 + f, tr - f / 2), (a0 + f, a1 - f, tr + f / 2, y1 - f))):
        k = .85 + .3 * pick(p, lo, i)
        side.quad(E if lit else S, p, q, lo, hi, o + .03, LIT if lit else DARK, [k * .8, k * .8, k * 1.15, k * 1.15])


def curtain(side, a0, a1, y0, y1, o, step, lit=.6, rail=None, ends=False, flat=False):
    """Glazing with thin black frames. Each pane is lit or dark after sunset."""
    n = max(1, round((a1 - a0) / step))
    w = (a1 - a0) / n
    cuts = [y0, *([rail] if rail else []), y1]
    for r, (lo, hi) in enumerate(zip(cuts, cuts[1:])):
        for i in range(n):
            on = pick(a0 + side.c, i, r, y0) < lit
            side.quad(E if on else S, a0 + i * w, a0 + (i + 1) * w, lo, hi, o, LIT if on else DARK,
                      np.array([.7, .7, 1.2, 1.2]) * (.85 + .3 * pick(i, r, a0)))
    for i in range(0 if ends else 1, n + (1 if ends else 0)):
        a = a0 + i * w
        side.bar(S, a - .035, a + .035, y0, y1, o, o + .12, STEEL, ends='' if flat else 'lr')
    if rail:
        side.bar(S, a0, a1, rail - .04, rail + .04, o, o + .09, STEEL, ends='' if flat else 'tb')
    side.bar(S, a0, a1, y0, y0 + .12, o, o + .10, STEEL, ends='t')


# ---------------------------------------------------------------- ground
def terrace(x0, x1, z0, z1, y, sides):
    G.box(x0, x1, SKIRT_Y, y - .4, z0, z1, SKIRT, sides=sides, top=False, tex=True)
    a, b, c, d = (x0 - .1 * ('w' in sides), x1 + .1 * ('e' in sides), z0 - .1 * ('n' in sides), z1 + .1 * ('s' in sides))
    G.box(a, b, y - .4, y + .02, c, d, CURB, sides=sides, top=False)
    G.face([(a, y + .02, c), (b, y + .02, c), (b, y + .02, d), (a, y + .02, d)], (0, 1, 0), PAVING, tex=True)


def ground():
    """Terraces on a deep skirt that hides the sloping ground."""
    for part in ((-55.5, 31.0, 41.0, 87.8, DECK, 'esw'), (-55.5, 39.0, 7.0, 41.0, DECK, 'esnw'), (-55.5, 36.0, -30.0, 7.0, DECK, 'ew'),
                 (-55.5, 38.0, -62.5, -30.0, DECK, 'esnw'), (-55.5, 29.0, -85.0, -62.5, DECK, 'new'),
                 (38.0, 67.0, -61.5, -49.0, UPPER, 'nesw'), (57.5, 67.0, -85.5, -61.5, UPPER, 'new')):
        terrace(*part)
    # Steps down to Samcheong-ro, in front of the museum court and of the brick porch.
    for z0, z1 in ((-29.0, -6.0), (35.0, 53.0)):
        for i in range(6):
            y = DECK - .36 * (i + 1)
            G.box(-56.1 - .42 * i, -55.3 - .42 * i, SKIRT_Y if i == 5 else y - .4, y, z0, z1, CURB if i % 2 else PAVING, sides='nsw')
        for z in (z0 - .4, z1):
            G.box(-58.30, -55.4, SKIRT_Y, DECK - .55, z, z + .4, PAVING, .95, sides='nsw')
    # Lawn and sand court in front of the museum, sunk exhibition court, court of the rear block, green by the street.
    for x0, x1, z0, z1, tone in ((-34.0, -6.0, -23.5, 6.0, LAWN), (0.2, 30.5, -23.5, 1.5, SAND), (-23.5, -10.5, 40.0, 57.0, LAWN),
                                 (-54.5, -44.5, -56.0, -34.0, SAND), (-14.5, 5.0, -58.5, -39.0, LAWN)):
        k = .3
        G.box(x0, x1, DECK, DECK + .16, z0, z1, CEMENT, .92, top=False)
        for a, b, c, d in ((x0, x1, z0, z0 + k), (x0, x1, z1 - k, z1), (x0, x0 + k, z0 + k, z1 - k), (x1 - k, x1, z0 + k, z1 - k)):
            G.face([(a, DECK + .16, c), (b, DECK + .16, c), (b, DECK + .16, d), (a, DECK + .16, d)], (0, 1, 0), CEMENT)
        # strips of slightly different green, as mown
        n = max(1, round((x1 - x0) / 4.5))
        w = (x1 - x0 - 2 * k) / n
        for i in range(n):
            a = x0 + k + i * w
            G.face([(a, DECK + .13, z0 + k), (a + w, DECK + .13, z0 + k), (a + w, DECK + .13, z1 - k), (a, DECK + .13, z1 - k)],
                   (0, 1, 0), tone, .93 + .12 * pick(i, x0))
    # Low granite wall between the lawn and the walk north of it, with benches.
    G.box(-46.0, -2.0, DECK, DECK + 1.0, -25.6, -25.1, PAVING, 1.02, tex=False)
    for x, z, w, d in ((-30, 9.0, 8, .55), (-14, 9.0, 8, .55), (-3, -12, .55, 8), (-43, -16, .55, 7)):
        G.box(x - w/2, x + w/2, DECK, DECK + .45, z - d/2, z + d/2, CEMENT)


# ---------------------------------------------------------------- brick building
FLOOR0 = DECK + .45
STOREY = 3.9
TOP = 14.1
SILLS = [FLOOR0 + STOREY * i + .95 for i in range(3)]
WIN_H = 2.15


def shelf(s, a0, a1, y, o, up):
    """Top of a sill or underside of a lintel, running back to the sashes."""
    G.face([s.at(a0, y, o), s.at(a1, y, o), s.at(a1, y, -.21), s.at(a0, y, -.21)], (0, up, 0), CEMENT, 1.04 if up > 0 else .7)


def brick_side(way, c, a0, a1, bays, ww, skip=(), door=None, ends='', hidden=(), rows=(0, 1, 2)):
    """One plane of the brick building: cement base, window rows between thin cement bands, parapet."""
    s = Side(way, c)
    pitch = (a1 - a0) / bays
    holes = []
    for r, y in enumerate(SILLS):
        for i in range(bays):
            mid = a0 + (i + .5) * pitch
            if r not in rows or any(p < mid < q for p, q in skip) or (r < 2 and any(p < mid < q for p, q in hidden)) or (door and r == 0 and door[0] < mid < door[1]):
                continue
            holes.append((mid - ww / 2, mid + ww / 2, y, y + WIN_H))
    glass = list(holes)
    if door:
        holes.append((door[0], door[1], FLOOR0, SILLS[0] + WIN_H))
    wall(s, B, a0, a1, FLOOR0, TOP, holes, BRICK, .22, CEMENT)
    for p, q, lo, hi in glass:
        sash(s, p, q, lo, hi, -.20, pick(p, lo, c) < .62)
    runs, a = [], a0
    for p, q in sorted(skip):
        runs.append((a, p))
        a = q
    runs.append((a, a1))
    for p, q in runs:
        s.bar(G, p, q, DECK, FLOOR0, 0, .10, CEMENT, .92, 't' + ends)
        for r, y in enumerate(SILLS):
            cut = [(p, q)] if not (door and r == 0) else [(p, door[0]), (door[1], q)]
            for u, v in cut:
                s.bar(G, u, v, y - .16, y, 0, .09, CEMENT, 1.0, 'b' + ends)
                shelf(s, u, v, y, .09, 1)
            s.bar(G, p, q, y + WIN_H, y + WIN_H + .20, 0, .07, CEMENT, .97, 't' + ends)
            shelf(s, p, q, y + WIN_H, .07, -1)
        s.bar(G, p, q, TOP - .02, TOP + .22, 0, .14, CEMENT, 1.02, 'b' + ends)
    return s


def drum(cx, cz, r, facing, a0=-90, a1=90, n=10, glazed=True):
    """Round stair hall (or a rounded corner) on the brick front: tall lights between slim posts."""
    base = {'w': 180, 'e': 0}[facing]
    ang = [math.radians(base + a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    at = lambda t, y, o=0.0: (cx + (r + o) * math.cos(t), y, cz + (r + o) * math.sin(t))

    def strip(m, y0, y1, o, color, shade=1.0, tex=False, lids=''):
        for p, q in zip(ang, ang[1:]):
            t = (p + q) / 2
            m.face([at(p, y0, o), at(q, y0, o), at(q, y1, o), at(p, y1, o)], (math.cos(t), 0, math.sin(t)), color, shade, tex)
            for k, y, u in (('t', y1, 1), ('b', y0, -1)):
                if k in lids:
                    m.face([at(p, y, 0), at(q, y, 0), at(q, y, o), at(p, y, o)], (0, u, 0), color, shade * (1.04 if u > 0 else .75))
    strip(G, DECK, FLOOR0, .10, CEMENT, .92, lids='t')
    if glazed:
        lo = FLOOR0
        for i, y in enumerate((SILLS[0], SILLS[1] - .6, SILLS[2] - .6)):
            hi = (SILLS[1] - 1.35, SILLS[2] - 1.35, SILLS[2] + WIN_H)[i]
            strip(B, lo, y, 0, BRICK, .97, True)
            strip(G, y - .14, y, .08, CEMENT, lids='tb')
            for j, (p, q) in enumerate(zip(ang, ang[1:])):
                t = (p + q) / 2
                on = pick(j, i, cz) < .8
                o = (math.cos(t), 0, math.sin(t))
                (E if on else S).face([at(p, y, -.12), at(q, y, -.12), at(q, hi, -.12), at(p, hi, -.12)], o, LIT if on else DARK, .85 + .3 * pick(j, i))
                m = y + (hi - y) * .62
                S.face([at(p, m - .035, -.08), at(q, m - .035, -.08), at(q, m + .035, -.08), at(p, m + .035, -.08)], o, FRAME)
            for t in ang:
                d, o = .055 / r, (math.cos(t), 0, math.sin(t))
                S.face([at(t - d, y, -.03), at(t + d, y, -.03), at(t + d, hi, -.03), at(t - d, hi, -.03)], o, FRAME)
            strip(G, hi, hi + .2, .07, CEMENT, .97, lids='tb')
            lo = hi
        strip(B, lo, TOP, 0, BRICK, 1.0, True)
    else:
        strip(B, FLOOR0, TOP, 0, BRICK, .98, True)
        for y in SILLS:
            strip(G, y - .16, y, .09, CEMENT, lids='tb')
            strip(G, y + WIN_H, y + WIN_H + .2, .07, CEMENT, .97, lids='tb')
    strip(G, TOP - .02, TOP + .22, .14, CEMENT, 1.02, lids='b')
    G.face([(cx, TOP + .22, cz)] + [at(t, TOP + .22, .14) for t in ang], (0, 1, 0), CEMENT)


def heritage():
    x0, x1, xp, xq = -50.5, -35.5, -51.5, -52.2
    # Front: flat wall north of the middle, then two planes that step forward with curved joints.
    brick_side('w', x0, 0.5, 30.0, 11, 1.95)
    front = brick_side('w', xp, 31.0, 57.0, 10, 1.95, door=(41.5, 46.7))
    brick_side('w', xq, 57.7, 83.5, 10, 1.95)
    drum(x0, 31.0, 1.0, 'w', a0=0, a1=90, n=3, glazed=False)
    drum(xp, 57.7, .7, 'w', a0=0, a1=90, n=3, glazed=False)
    # Round ended stair tower at the north end.
    drum(-52.5, -1.5, 2.0, 'w')
    s = Side('s', .5)
    bands = [(DECK, .45, .10), (TOP - .02, .24, .14)] + [q for y in SILLS for q in ((y - .16, .16, .09), (y + WIN_H, .2, .07))]
    wall(s, B, -52.5, x0, DECK, TOP, [], BRICK, .2, CEMENT)
    for y, h, o in bands:
        s.bar(G, -52.5, x0, y, y + h, 0, o, CEMENT, 1.02, 'tb')
    # Back. The new blocks lean on it, so only what shows above or between them has windows.
    brick_side('e', x1, -3.5, 37.0, 16, 2.0, hidden=((15.0, 32.5),))
    brick_side('e', x1, 37.0, 83.5, 12, 2.0, rows=(2,))
    brick_side('n', -3.5, -52.5, x1, 6, 1.95)
    brick_side('s', 83.5, xq, x1, 6, 1.95)
    # Roof slab behind a parapet with its rain channel.
    r, y, k = TOP - .75, TOP + .22, .5
    steps = ((x0, -3.5, 30.0), (xp, 30.0, 57.0), (xq, 57.0, 83.5))
    for a, z0, z1 in steps:
        c, d = z0 + (k if a == x0 else 0), z1 - (k if a == xq else 0)
        G.box(a + k, x1 - k, r, r, c, d, GRAVEL, .9, sides='', tex=True)
        B.face([(a + k, r, c), (a + k, r, d), (a + k, y, d), (a + k, y, c)], (1, 0, 0), BRICK, .75, True)
        G.face([(a - .14, y, z0), (a + k, y, z0), (a + k, y, z1), (a - .14, y, z1)], (0, 1, 0), CEMENT)
    for z in (30.0, 57.0):
        B.face([(xq + k, r, z), (x0 + k, r, z), (x0 + k, y, z), (xq + k, y, z)], (0, 0, 1), BRICK, .75, True)
    B.face([(x1 - k, r, -3.0), (x1 - k, r, 83.0), (x1 - k, y, 83.0), (x1 - k, y, -3.0)], (-1, 0, 0), BRICK, .75, True)
    for a, z, n in ((x0, -3.0, 1), (xq, 83.0, -1)):
        B.face([(a + k, r, z), (x1 - k, r, z), (x1 - k, y, z), (a + k, y, z)], (0, 0, n), BRICK, .75, True)
    for a, b, c, d in ((x0 + k, x1 + .14, -3.64, -3.0), (x0 + k, x1 + .14, 83.0, 83.64), (x1 - k, x1 + .14, -3.0, 83.0), (xq - .14, x0 + k, 83.0, 83.64), (-52.5, x0, -3.64, .64)):
        G.face([(a, y, c), (b, y, c), (b, y, d), (a, y, d)], (0, 1, 0), CEMENT)
    # Stair heads and vents, slab joints.
    for a, b, c, d, h in ((-43.0, -36.2, 50.5, 56.5, 4.0), (-49.5, -43.0, .5, 5.0, 1.6)):
        G.box(a, b, r, r + h, c, d, WHITE, .93, top=False)
        G.box(a - .2, b + .2, r + h, r + h + .2, c - .2, d + .2, CEMENT, bot=True)
        for i in range(2):
            Side('s', d).quad(S, a + 1 + 2.6 * i, a + 2.8 + 2.6 * i, r + .5, r + min(h - .3, 2.4), .03, DARK)
    for z in (40.0,):
        G.box(-46.0, -44.6, r, r + .8, z - .5, z + .5, COPING)
        G.face([(x0 + k, r + .02, z + 3), (x1 - k, r + .02, z + 3), (x1 - k, r + .02, z + 3.12), (x0 + k, r + .02, z + 3.12)], (0, 1, 0), COPING, .75)
    # Porch: thin slab with rounded corners on four round columns, wide glazed doors.
    curtain(front, 41.5, 46.7, FLOOR0, SILLS[0] + WIN_H, -.2, 1.13, lit=1.0, rail=FLOOR0 + 2.25)
    zc = 44.1
    z0, z1, px, rr = zc - 4.6, zc + 4.6, xp - 3.0, 1.5
    ring = [(xp, z0)] + [(px + rr - rr * math.sin(t), z0 + rr - rr * math.cos(t)) for t in np.linspace(0, math.pi/2, 6)]
    ring += [(px + rr - rr * math.cos(t), z1 - rr + rr * math.sin(t)) for t in np.linspace(0, math.pi/2, 6)] + [(xp, z1)]
    lo, hi = SILLS[0] + WIN_H + .24, SILLS[0] + WIN_H + .72
    G.face([(x, hi, z) for x, z in ring], (0, 1, 0), CEMENT)
    G.face([(x, lo, z) for x, z in ring], (0, -1, 0), CEMENT, .85)
    for (a, c), (b, d) in zip(ring, ring[1:]):
        m = ((a + b) / 2 - xp + 1.0, 0, (c + d) / 2 - zc)
        G.face([(a, lo, c), (b, lo, d), (b, hi, d), (a, hi, c)], m, CEMENT, .98)
    for z in (zc - 3.4, zc - 1.1, zc + 1.1, zc + 3.4):
        p = [(xp - 2.2 + .24 * math.cos(q * math.pi / 4), z + .24 * math.sin(q * math.pi / 4)) for q in range(9)]
        for (a, c), (b, d) in zip(p, p[1:]):
            G.face([(a, DECK + .15, c), (b, DECK + .15, d), (b, lo, d), (a, lo, c)], ((a + b) / 2 - xp + 2.2, 0, (c + d) / 2 - z), CEMENT, .97)
    E.box(xp - 1.6, xp - 1.4, lo - .05, lo, zc - 3, zc + 3, LED, bot=True, top=False)
    for i in range(3):
        G.box(xp - 2.9 - .3 * (2 - i), xp + .05, DECK, DECK + .15 * (i + 1), zc - 4.8 - .3 * (2 - i), zc + 4.8 + .3 * (2 - i), PAVING, 1 - .04 * (i % 2), sides='nsw')
    # Rain pipes.
    for way, c, a in (('w', x0, 13.4), ('w', x0, 24.3), ('w', xq, 70.6), ('e', x1, 6.4)):
        Side(way, c).bar(S, a - .06, a + .06, DECK + .1, TOP - .05, .10, .22, 0x5b4a42, ends='lr')


# ---------------------------------------------------------------- new blocks
def lower(side, a0, a1, y1, back, step, lit=.65):
    """Ground floor glass standing back under the tiled mass."""
    curtain(side, a0, a1, DECK + .06, y1, -back, step, lit, rail=DECK + 2.7, flat=True)
    M.face([side.at(a0, y1, 0), side.at(a1, y1, 0), side.at(a1, y1, -back), side.at(a0, y1, -back)], (0, -1, 0), SOFFIT, .8)
    for a, s in ((a0, 1), (a1, -1)):
        M.face([side.at(a, DECK, 0), side.at(a, DECK, -back), side.at(a, y1, -back), side.at(a, y1, 0)], side.along(s), TERRA, .85, True)


def block(x0, x1, z0, z1, top, faces, plant, h0=4.35, sides='nesw', zinc=False, deck=DECKING):
    """A plain tiled mass. faces: side letter -> (glazed runs at the ground, upper windows)."""
    for way in sides:
        c = {'n': z0, 's': z1, 'w': x0, 'e': x1}[way]
        a0, a1 = (z0, z1) if way in 'we' else (x0, x1)
        s = Side(way, c)
        ground_runs, wins = faces.get(way, ((), ()))
        holes = [(p, q, y, z) for p, q, y, z, *_ in wins]
        # openings of the ground floor are cut to the paving; their own soffit and cheeks follow
        cut = [(p, q, DECK, DECK + h0) for p, q in ground_runs]
        ys = sorted({DECK, top, *(v for h in holes + cut for v in h[2:4])})
        for lo, hi in zip(ys, ys[1:]):
            a, spans = a0, []
            for h in sorted(h for h in holes + cut if h[2] < hi - 1e-6 and h[3] > lo + 1e-6):
                if h[0] > a + 1e-6:
                    spans.append((a, h[0]))
                a = max(a, h[1])
            if a < a1 - 1e-6:
                spans.append((a, a1))
            t = [.90 + .12 * min(1, (y - DECK) / 5) for y in (lo, lo, hi, hi)]
            for p, q in spans:
                s.quad(M, p, q, lo, hi, 0, TERRA, t, True)
        for p, q in ground_runs:
            lower(s, p, q, DECK + h0, 1.3, 2.9)
        # granite foot between the glazed runs
        a = a0
        for p, q in [*sorted(ground_runs), (a1, a1)]:
            if p > a:
                s.bar(G, a, p, DECK, DECK + .6, 0, .06, PAVING, .95, 'tlr')
            a = q
        for p, q, lo, hi, step, *fins in wins:
            d = .55
            for a, k in ((p, 1), (q, -1)):
                s_ = [s.at(a, lo), s.at(a, hi), s.at(a, hi, -d), s.at(a, lo, -d)]
                S.face(s_, s.along(k), STEEL, 1.5)
            S.face([s.at(p, hi), s.at(q, hi), s.at(q, hi, -d), s.at(p, hi, -d)], (0, -1, 0), STEEL)
            S.face([s.at(p, lo), s.at(q, lo), s.at(q, lo, -d), s.at(p, lo, -d)], (0, 1, 0), STEEL, 1.8)
            curtain(s, p, q, lo, hi, -d, step, .55)
            if fins:                # upright metal blades in front of the glass
                n = round((q - p) / fins[0])
                for i in range(1, n):
                    a = p + (q - p) * i / n
                    s.bar(M, a - .04, a + .04, lo, hi, -.36, 0, COPING, .85, 'lr')
        s.bar(M, a0, a1, top, top + .28, -.02, .05, COPING, .9, 'b')
    # parapet, grey edge and rust brown decks, or a dark ribbed metal roof
    r, y, k = top - .5, top + .28, .45
    M.box(x0 + k, x1 - k, r, r, z0 + k, z1 - k, GRAVEL, sides='')
    for a, b, c, d, n in ((x0 + k, x1 - k, z0 + k, z0 + k, (0, 0, 1)), (x0 + k, x1 - k, z1 - k, z1 - k, (0, 0, -1)),
                          (x0 + k, x0 + k, z0 + k, z1 - k, (1, 0, 0)), (x1 - k, x1 - k, z0 + k, z1 - k, (-1, 0, 0))):
        M.face([(a, r, c), (b, r, d), (b, y, d), (a, y, c)], n, TERRA, .75)
    e = .05
    for a, b, c, d in ((x0 - e, x1 + e, z0 - e, z0 + k), (x0 - e, x1 + e, z1 - k, z1 + e), (x0 - e, x0 + k, z0 + k, z1 - k), (x1 - k, x1 + e, z0 + k, z1 - k)):
        M.face([(a, y, c), (b, y, c), (b, y, d), (a, y, d)], (0, 1, 0), COPING)
    if zinc:
        zm, u, v = (z0 + z1) / 2, x0 + 1.0, x1 - 1.0
        for za, zb in ((z0 + 1.0, zm), (z1 - 1.0, zm)):
            M.face([(u, r + .12, za), (v, r + .12, za), (v, r + .5, zb), (u, r + .5, zb)], (0, 1, 0), ZINC)
            n = round((v - u) / 1.2)
            for i in range(1, n):
                a = u + (v - u) * i / n
                M.face([(a - .06, r + .17, za), (a + .06, r + .17, za), (a + .06, r + .55, zb), (a - .06, r + .55, zb)], (0, 1, 0), ZINC, .72)
        S.box(u, v, r + .5, r + .6, zm - .12, zm + .12, STEEL, 1.4)
    else:
        e = 1.5
        n, m = max(1, round((x1 - x0) / 9)), max(1, round((z1 - z0) / 9))
        w, d = (x1 - x0 - 2 * e) / n, (z1 - z0 - 2 * e) / m
        for i in range(n):
            for j in range(m):
                a, c = x0 + e + i * w, z0 + e + j * d
                M.face([(a + .12, r + .08, c + .12), (a + w - .12, r + .08, c + .12), (a + w - .12, r + .08, c + d - .12), (a + .12, r + .08, c + d - .12)],
                       (0, 1, 0), deck, .88 + .2 * pick(i, j, x0))
    for kind, cx, cz, w, d, h in plant:
        a, b, c, f = cx - w/2, cx + w/2, cz - d/2, cz + d/2
        if kind == 'light':         # low glazed roof light
            M.box(a, b, r, r + h, c, f, COPING, .9, top=False)
            S.face([(a, r + h, c), (b, r + h, c), (b, r + h, f), (a, r + h, f)], (0, 1, 0), DARK, 1.3)
            for i in range(round(w / 1.5) + 1):
                xx = a + w * i / round(w / 1.5)
                S.face([(xx - .05, r + h + .03, c), (xx + .05, r + h + .03, c), (xx + .05, r + h + .03, f), (xx - .05, r + h + .03, f)], (0, 1, 0), STEEL)
            continue
        tone = WHITE if kind == 'white' else COPING
        M.box(a, b, r, r + h, c, f, tone, .85)
        for i in range(1, 3):       # louvres
            yy = r + h * i / 3
            for way, cc, p, q in (('w', a, c, f), ('e', b, c, f), ('n', c, a, b), ('s', f, a, b))[:4 if h > 1.5 else 0]:
                Side(way, cc).quad(S, p + .15, q - .15, yy - .06, yy + .06, .02, STEEL, 1.6)


def canopy(x0, x1, z0, z1, y, posts=()):
    M.box(x0, x1, y, y + .34, z0, z1, STEEL, 1.2, bot=True)
    for x, z in posts:
        S.box(x - .08, x + .08, DECK, y, z - .08, z + .08, STEEL, 1.2, top=False)


def new_blocks():
    global DECK
    D = DECK
    # Hall between the court and the rear block: tall glass towards the lawn, lit galleries over it.
    block(-35.5, 8.0, 15.0, 32.0, 12.0, {
        'n': (((-32.0, 5.0),), ((-20.0, -4.0, D + 7.2, D + 9.8, 2.3),)),
        's': (((-26.0, 2.0),), ((-30.0, -14.0, D + 6.0, D + 9.0, 2.7),)),
    }, [('white', -27.5, 26.5, 3.4, 3.4, 1.9), ('light', -18, 22.5, 3.2, 5.4, .45)], h0=5.4, sides='nes')
    # Block east of the lawn, glass towards the old halls.
    block(8.0, 38.0, 7.5, 39.5, 9.6, {
        'n': (((12.0, 34.0),), ((25.0, 34.0, D + 5.4, D + 7.6, 2.25),)),
        'e': (((10.0, 37.0),), ((12.0, 28.0, D + 5.4, D + 7.6, 2.3, 1.15),)),
        's': (((22.0, 36.0),), ()),
    }, [('light', 11, 36.2, 5.4, 5, .5), ('white', 26.5, 28.5, 3, 2.4, 1.4)], h0=4.1, sides='nes')
    # South-east block under a dark ribbed metal roof.
    block(3.0, 30.0, 44.5, 87.0, 9.6, {
        'n': (((8.0, 27.0),), ()),
        'e': (((48.0, 60.0),), ((50.0, 58.0, D + 5.2, D + 7.4, 2.0), (66.0, 78.0, D + 5.2, D + 7.4, 2.4))),
        's': ((), ((8.0, 24.0, D + 4.6, D + 7.4, 2.7),)),
    }, [], h0=4.0, zinc=True)
    # Rear block round a small court, with white plant rooms on the wing behind the brick bar.
    block(-35.5, -27.0, 37.0, 60.0, 9.4, {'e': (((42.0, 56.0),), ((42.0, 56.0, D + 5.0, D + 7.2, 2.8),))},
          [('white', -31.3, 42.6, 6.2, 9.4, 2.2), ('white', -31.3, 53.5, 6.2, 5.6, 1.7)], h0=4.0, sides='ne')
    block(-7.0, 2.0, 37.0, 60.0, 9.4, {'w': (((40.0, 58.0),), ((42.0, 56.0, D + 5.0, D + 7.2, 2.8),)), 'n': (((-5.0, 0.0),), ())},
          [('light', -3.8, 47.5, 1.5, 15, .5), ('light', -1.2, 47.5, 1.5, 15, .5)], h0=4.0, sides='new')
    block(-35.5, 2.0, 60.0, 83.5, 9.4, {'n': (((-25.0, -9.0),), ((-24.0, -10.0, D + 5.0, D + 7.2, 2.8),)),
          's': (((-30.0, -4.0),), ((-28.0, -8.0, D + 5.0, D + 7.2, 2.5, 1.25),))},
          [('light', -12, 66, 21, 3, .5), ('plant', -28, 74, 6, 4, 1.3)], h0=4.0, sides='nes')
    # North-west galleries, with an open framed porch court to the south and a thin arm to the street.
    block(-42.5, -16.5, -61.0, -33.0, 8.9, {
        'w': (((-55.0, -37.0),), ((-53.0, -42.0, D + 4.9, D + 6.9, 2.2),)),
        's': (((-40.0, -23.5),), ()),
        'e': (((-57.0, -38.0),), ((-58.0, -46.0, D + 4.9, D + 6.9, 2.4),)),
    }, [('plant', -27, -51.5, 5.5, 4, 1.6), ('light', -25.5, -38, 8.5, 2.8, .45)], h0=3.9)
    block(-22.0, -16.5, -33.0, -25.8, 8.9, {'s': (((-21.0, -17.5),), ()), 'e': (((-32.0, -27.0),), ())}, [], h0=3.9, sides='esw')
    M.box(-42.5, -41.7, DECK, 8.9, -33.0, -25.8, TERRA, sides='esw', tex=True)
    M.box(-41.7, -22.0, D + 5.2, 8.9, -26.6, -25.8, TERRA, sides='ns', bot=True, tex=True)
    M.box(-54.5, -42.5, D + 3.6, 6.4, -61.0, -57.0, TERRA, sides='nsw', bot=True, tex=True)
    M.box(-54.5, -53.9, DECK, D + 3.6, -61.0, -57.0, TERRA, top=False, tex=True)
    # North blocks.
    block(-25.5, 14.5, -77.5, -63.5, 8.9, {
        's': (((-14.0, 10.0),), ((-12.0, 6.0, D + 4.9, D + 6.9, 2.6, 1.3),)),
        'n': ((), ((-20.0, -10.0, D + 4.4, D + 6.6, 2.5), (0.0, 10.0, D + 4.4, D + 6.6, 2.5))),
    }, [('plant', -5, -71.5, 9, 4.5, 1.8), ('white', -18, -70.5, 5, 6, 1.1)], h0=3.9, sides='nsw')
    block(14.5, 27.5, -84.0, -63.5, 8.9, {
        'e': (((-80.0, -66.0),), ((-79.0, -70.0, D + 4.9, D + 6.9, 2.25),)), 'n': ((), ((17.0, 25.0, D + 4.4, D + 6.6, 2.7),)),
        's': (((16.0, 26.0),), ())}, [], h0=3.9)
    block(-52.0, -30.0, -82.5, -74.0, 7.0, {'w': ((), ((-80.5, -76.0, D + 1.2, D + 4.2, 2.25),)), 'n': ((), ((-48.0, -34.0, D + 1.4, D + 4.0, 2.8),)),
          'e': ((), ((-80.5, -76.0, D + 1.2, D + 4.2, 2.25),))}, [], sides='nesw', deck=GRAVEL)
    block(-52.0, -36.0, -74.0, -67.0, 7.0, {'s': (((-50.0, -38.0),), ()), 'e': ((), ((-73.0, -68.5, D + 1.2, D + 4.2, 2.25),))}, [], h0=3.6, sides='esw', deck=GRAVEL)
    # North-east block over the sunk court, its long arm and the low wing behind the yard.
    block(7.0, 37.0, -60.0, -35.5, 9.6, {
        'w': (((-57.0, -39.0),), ((-56.0, -46.0, D + 5.2, D + 7.4, 2.5),)),
        's': (((10.0, 34.0),), ((12.0, 21.0, D + 5.2, D + 7.4, 2.25),)),
        'e': (((-48.0, -37.0),), ((-47.0, -39.0, D + 5.2, D + 7.4, 2.0, 1.0),)),
        'n': ((), ((12.0, 24.0, D + 4.6, D + 7.0, 2.4),)),
    }, [('plant', 19, -56.5, 8, 3, 1.7), ('white', 23, -49, 3.4, 3.4, 1.2), ('light', 25, -41, 5, 6.5, .45), ('plant', 15.5, -51.5, 5.5, 2, 1.0)], h0=4.1)
    canopy(-14.0, 6.6, -36.5, -33.0, D + 3.4, ((-13.6, -33.4), (-3.7, -33.4), (6.2, -33.4)))
    DECK = UPPER
    block(37.0, 65.5, -60.0, -50.5, 9.6, {'s': (((42.0, 62.0),), ((44.0, 60.0, 7.2, 8.9, 2.7),)), 'n': (((40.0, 56.0),), ()), 'e': ((), ((-58.0, -53.0, 3.4, 6.4, 2.5),))},
          [], h0=3.6, sides='nes')
    block(58.5, 65.5, -84.0, -60.0, 5.6, {'w': (((-82.0, -63.0),), ())}, [], h0=2.6, sides='nwe', deck=GRAVEL)
    DECK = D


# ---------------------------------------------------------------- Jongchinbu
def hall(cx, cz, w, d, nz, nx, floor, post, rise, over):
    """Old hall with its ridge north to south and its front to the west: hip-and-gable tiled roof."""
    a, b, ye = d / 2 + over, w / 2 + over, floor + post + .55
    tg = .46
    yy = lambda t: ye + rise * (.70 * t + .30 * t * t)
    reach = lambda t: b - a * min(t, tg)
    lift = lambda f, t: .55 * abs(f) ** 3 * (1 - t) ** 2
    rows, ns = (0, .22, tg, .72, 1), 8
    rolls = lambda along: (lambda q: (q[along] / 1.2, q[2 - along] / 4.8 + .02))

    def pt(s, t, f, dy=0.0):          # long slope: side s, height t, place f along it
        return (cx + s * a * (1 - t), yy(t) + lift(f, t) + dy, cz + f * reach(t))

    def end(s, t, f, dy=0.0):         # short slope at the ends
        return (cx + f * a * (1 - t), yy(t) + lift(f, t) + dy, cz + s * reach(t))
    grid = [-1 + 2 * i / ns for i in range(ns + 1)]
    for s in (-1, 1):
        for t0, t1 in zip(rows, rows[1:]):
            for f0, f1 in zip(grid, grid[1:]):
                q = [pt(s, t0, f0), pt(s, t0, f1), pt(s, t1, f1), pt(s, t1, f0)]
                for tri in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                    M.face(tri, (s, 2, 0), GIWA, 1, uv=lambda p: (p[0] / 4.8, p[2] / 4.8))
        for t0, t1 in zip(rows[:2], rows[1:3]):
            for f0, f1 in zip(grid[::2], grid[2::2]):
                q = [end(s, t0, f0), end(s, t0, f1), end(s, t1, f1), end(s, t1, f0)]
                for tri in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                    M.face(tri, (0, 2, s), GIWA, 1, uv=lambda p: (p[2] / 4.8, p[0] / 4.8))
        # gable wall a little behind the edge of the tiles
        zg, h0 = cz + s * (reach(1) - .45), yy(tg)
        M.face([(cx - a * (1 - tg), h0 - .1, zg), (cx + a * (1 - tg), h0 - .1, zg), (cx, yy(1) - .1, zg)], (0, 0, s), 0x8d6a56)
        M.face([(cx - a * .30, h0 + .1, zg + s * .04), (cx + a * .30, h0 + .1, zg + s * .04), (cx, yy(1) - rise * .20, zg + s * .04)], (0, 0, s), BRICK, .95)
        for k in (-1, 1):             # wind boards
            e = lambda t, dy: (cx + k * a * (1 - t), yy(t) + dy, cz + s * reach(1))
            M.face([e(tg, -.42), e(1, -.42), e(1, 0), e(tg, 0)], (0, 0, s), TIMBER, .8)
    # eave edge, soffit and rafter ends
    wall_ = lambda s, f, y: (cx + s * d / 2, y, cz + f * w / 2)
    side_ = lambda s, f, y: (cx + f * d / 2, y, cz + s * w / 2)
    ys = floor + post + .75
    for s in (-1, 1):
        for fn, inner, out, g, ln in ((pt, wall_, (s, 0, 0), grid, 2 * b), (end, side_, (0, 0, s), grid[::2], 2 * a)):
            for f0, f1 in zip(g, g[1:]):
                M.face([fn(s, 0, f0, -.16), fn(s, 0, f1, -.16), fn(s, 0, f1), fn(s, 0, f0)], out, GIWA, .8)
                M.face([fn(s, 0, f0, -.34), fn(s, 0, f1, -.34), fn(s, 0, f1, -.16), fn(s, 0, f0, -.16)], out, TIMBER, .8)
                M.face([fn(s, 0, f0, -.34), fn(s, 0, f1, -.34), inner(s, f1, ys), inner(s, f0, ys)], (0, -1, 0), TIMBER, [.75, .75, .5, .5])
            n = round(ln / .75) if out[0] < 1 else 0          # not over the back wall
            for i in range(n):
                f = -1 + (2 * i + 1) / n
                e = .16 / ln
                if abs(f) > .9:
                    continue
                p = [fn(s, 0, f - e, -.46), fn(s, 0, f + e, -.46), inner(s, f + e, ys - .26), inner(s, f - e, ys - .26)]
                M.face(p, (0, -1, 0), GREEN, [1.15, 1.15, .7, .7])
    # ridges with lime sides

    def ridge(path, hw, h):
        for p, q in zip(path, path[1:]):
            v = np.array(q, float) - np.array(p, float)
            n = np.array([v[2], 0, -v[0]]) / math.hypot(v[0], v[2]) * hw
            for g in (1, -1):
                o = n * g
                M.face([p + o - (0, .15, 0), q + o - (0, .15, 0), q + o + (0, h, 0), p + o + (0, h, 0)], o, 0xa9a69c, .9)
            M.face([p + n + (0, h, 0), q + n + (0, h, 0), q - n + (0, h, 0), p - n + (0, h, 0)], (0, 1, 0), GIWA, .8)
        for p, q in ((path[0], path[1]), (path[-1], path[-2])):
            v = np.array(p, float) - np.array(q, float)
            n = np.array([v[2], 0, -v[0]]) / math.hypot(v[0], v[2]) * hw
            M.face([p + n - (0, .15, 0), p - n - (0, .15, 0), p - n + (0, h, 0), p + n + (0, h, 0)], v, GIWA, .7)
    A = lambda *p: np.array(p, float)
    r1 = reach(1)
    ridge([A(cx, yy(1) + .30 * abs(f) ** 3, cz + f * r1) for f in (-1, -.66, -.3, .3, .66, 1)], .17, .55)
    for s in (-1, 1):
        for k in (-1, 1):
            ridge([A(cx + k * a * (1 - t), yy(t), cz + s * (r1 - .22)) for t in (.97, .72, tg)], .13, .30)
            ridge([A(cx + k * a * (1 - t), yy(t) + lift(1, t), cz + s * reach(t)) for t in (tg, .22, .03)], .13, .30)
    # granite base in two courses, posts, walls, doors
    e = 1.15
    G.box(cx - d/2 - e, cx + d/2 + e, OLD, floor, cz - w/2 - e, cz + w/2 + e, PAVING, .95, tex=True)
    top = floor + post
    for way, c, m0, m1, n in (('w', cx - d/2, cz - w/2, cz + w/2, nz), ('e', cx + d/2, cz - w/2, cz + w/2, nz),
                              ('n', cz - w/2, cx - d/2, cx + d/2, nx), ('s', cz + w/2, cx - d/2, cx + d/2, nx)):
        sd, step = Side(way, c), (m1 - m0) / n
        for i in range(n):
            p, q = m0 + i * step + .15, m0 + (i + 1) * step - .15
            if way == 'w' or (way == 'e' and i % 2):     # lattice doors on a low sill, paper behind
                sd.quad(M, p, q, floor, floor + .35, -.10, TIMBER, .8)
                sd.quad(M, p, q, floor + .35, top - .5, -.14, 0xb9ae96, .82)
                leaf = (q - p) / 4 if way == 'w' else (q - p) / 2
                for j in range(4 if way == 'w' else 2):
                    u = p + j * leaf
                    sd.quad(M, u, u + leaf, floor + .35, floor + .95, -.10, GREEN, .85)
                    for x_, w_ in ((max(p, u - .09), .18), (u + leaf / 2 - .03, .06)):
                        sd.quad(M, x_, x_ + w_, floor + .95, top - .5, -.10, GREEN, .8)
                for y_ in (.45, .72):
                    sd.quad(M, p, q, floor + post * y_, floor + post * y_ + .07, -.09, GREEN, .75)
                sd.quad(M, p, q, top - .5, top, -.08, PLASTER, .8)
            else:                                        # plaster over a brick dado, one small window
                sd.quad(M, p, q, floor, floor + 1.0, -.06, 0xa79b8c, .9)
                sd.quad(M, p, q, floor + 1.0, top, -.08, PLASTER, .92)
                sd.quad(M, p, q, floor + 1.0, floor + 1.14, -.04, TIMBER, .9)
                if i % 2 == 0:
                    sd.quad(M, (p + q) / 2 - .6, (p + q) / 2 + .6, floor + 1.35, top - .7, -.05, GREEN, .8)
                    sd.quad(M, (p + q) / 2 - .5, (p + q) / 2 + .5, floor + 1.45, top - .8, -.03, 0xb9ae96, .8)
        sd.bar(M, m0 - .15, m1 + .15, top - .02, top + .32, -.1, .14, GREEN, .9, 'lrb')
        sd.bar(M, m0 - .15, m1 + .15, top + .32, top + .80, -.1, .05, TIMBER, .8, '')
        for i in range(n + 1):                           # wing shaped brackets at the posts
            u = m0 + i * step
            sd.bar(M, u - .09, u + .09, top - .3, top + .45, .14, .72, GREEN, 1.05, 'lrb')
    for i in range(nz + 1):
        for j in ([*range(nx + 1)] if i in (0, nz) else (0, nx)):
            x, z = cx - d/2 + j * d / nx, cz - w/2 + i * w / nz
            M.box(x - .17, x + .17, floor, top, z - .17, z + .17, TIMBER, .95, top=False)
            if j == 0:
                G.box(x - .28, x + .28, floor, floor + .12, z - .28, z + .28, CEMENT)


def jongchinbu():
    y = OLD + .02
    ring = [(39.6, -27.0), (74.3, -27.0), (74.3, 26.0), (51.0, 26.0), (39.6, 7.0)]
    G.face([(x, y, z) for x, z in ring], (0, 1, 0), SAND, 1.12, tex=True)
    for (a, c), (b, d) in zip(ring, ring[1:] + ring[:1]):
        o = (d - c, 0, a - b)
        G.face([(a, SKIRT_Y, c), (b, SKIRT_Y, d), (b, y - .35, d), (a, y - .35, c)], o, SKIRT, tex=True)
        G.face([(a, y - .35, c), (b, y - .35, d), (b, y, d), (a, y, c)], o, CURB)
    # stone stage before the main hall, with two flights of steps
    G.box(45.4, 52.4, OLD, OLD + .75, -20.0, -7.0, PAVING, 1.0, sides='nsw', tex=True)
    for z in (-17.0, -13.5, -10.0):
        for i in range(3):
            G.box(45.4 - .32 * (3 - i), 45.4, OLD, OLD + .19 * (i + 1), z - .9, z + .9, CURB if i % 2 else PAVING, sides='nsw')
    hall(60.0, -13.5, 20.3, 13.4, 7, 5, OLD + 1.0, 3.3, 3.9, 2.2)
    hall(67.0, 13.5, 14.6, 8.4, 5, 3, OLD + .7, 2.8, 2.8, 1.9)
    for z in (10.6, 16.4):
        for i in range(3):
            G.box(61.65 - .32 * (3 - i), 61.65, OLD, OLD + .175 * (i + 1), z - .9, z + .9, CURB if i % 2 else PAVING, sides='nsw')


def sign():
    """The museum's name on a low granite wall by the steps. The wall and its place are estimates."""
    x, z = -54.6, 55.4
    G.box(x, x + .5, DECK, DECK + 1.25, z - 2.6, z + 2.6, PAVING, 1.04)
    cu = bpy.data.curves.new('name', 'FONT')
    cu.body, cu.size, cu.resolution_u, cu.align_x = '국립현대미술관', .62, 1, 'CENTER'
    ob = bpy.data.objects.new('name', cu)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    print('  sign', len(me.loop_triangles), 'tris')
    for t in me.loop_triangles:
        S.face([(x - .015, DECK + .45 + me.vertices[i].co.y, z + me.vertices[i].co.x) for i in t.vertices], (-1, 0, 0), STEEL)
    ob.to_mesh_clear()
    bpy.data.objects.remove(ob)


def build(path):
    global G, B, M, S, E
    bpy.ops.wm.read_factory_settings(use_empty=True)
    G = Bucket('Granite_Plinth_Madang', .84, 0, 'granite')
    B = Bucket('Heritage_Red_Brick', .86, 0, 'brick')
    M = Bucket('Modern_Basalt_Terracotta', .66, 0, 'tile')
    S = Bucket('Gallery_Curtainwall_Steel', .24, .35)
    E = Bucket('Night_Glow_Gallery', .24, .35, glow=0 if os.environ.get('MMCA_DAY') else 1.5)
    ground()
    heritage()
    new_blocks()
    jongchinbu()
    sign()
    with TemporaryDirectory() as tmp:
        total = sum(b.finish(tmp) for b in (G, B, M, S, E))
        print('[mmca-seoul]', total, 'tris')
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True, export_normals=True,
                                  export_materials='EXPORT', export_image_format='AUTO', export_animations=False)


if __name__ == '__main__':
    export_hero(build, 'mmca-seoul')
