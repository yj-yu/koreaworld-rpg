"""Iljumun, the one-pillar gate of Jogyesa (조계사 일주문, 서울 종로구 견지동).

    python scripts/blender/gen_hero_jogyesa_gate.py [-- /tmp/raw.glb]

World axes (+X east, +Y up, -Z north), metres. The gate spans about north to south and shows its name board to
the street on the east. The roof follows the building outline used for the older collider (9.3 x 18.7 m).

Known facts: a timber iljumun built during the restoration of the temple in the 2000s, with a board that names it
the head temple of Korean Buddhism, 大韓佛敎總本山曹溪寺.
    https://encykorea.aks.ac.kr/Article/E0051570  https://mediahub.seoul.go.kr/archives/2016918
An iljumun carries its whole roof on a single row of columns: that is why the bracket sets are so deep.
Estimates (no drawing or measured source was found): four columns and three bays, bay widths, all heights, five
bracket steps, the hipped and gabled roof (kept from the older model), the text of the board set as one line from
right to left, and its lettering, which is a plain font and not the real brushwork.

Three draws: palace_atlas and palace_giwa (shared pictures in tex/) and one small painted sheet for the board.
"""
import math
import os
import sys

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_hero_jogyesa as jo  # noqa: E402
import gen_palaces as gp  # noqa: E402
from hero_output import export_hero  # noqa: E402

# u runs north, v east (towards the street)
F = gp.Frame(0., 0., math.radians(267))
US = (-5.7, -2.35, 2.35, 5.7)
FLOOR = .24
SIZE = (1024, 256)
SLOTS = {'board': (0, 0, 1024, 164), 'wall0': (0, 168, 88, 88), 'wall1': (88, 168, 88, 88), 'lotus': (176, 168, 88, 88)}


def ground():
    hu, hv = 7.6, 2.6
    for f, h in jo.ring_faces(F, hu, hv):
        f.quad(-h, h, -.76, .02, -.03, jo.STONE_D, 'ashlar', h / 2.4)
        f.box(-h, h, .02, FLOOR, -.4, 0, jo.STONE_T, 'f')
    for j in range(4):
        a, b = -hv + hv * j / 2, -hv + hv * (j + 1) / 2
        gp_uv = [gp.uvr('ashlar', u / 4.4 + .3 * j, v) for u, v in ((-hu, 0), (hu, 0), (hu, 1), (-hu, 1))]
        jo.poly([F.p(-hu, FLOOR, b), F.p(hu, FLOOR, b), F.p(hu, FLOOR, a), F.p(-hu, FLOOR, a)], jo.PAVE, (0, 1, 0), uvs=gp_uv)


def column(u, big):
    x, _, z = F.p(u, 0, 0); r = .5 if big else .46
    # tall octagonal foot stone with a rounded shoulder, iron band, thick lacquered shaft
    jo.lathe(x, z, [(r + .34, FLOOR), (r + .34, FLOOR + .22), (r + .2, FLOOR + .28), (r + .16, FLOOR + 1.0), (r + .22, FLOOR + 1.08), (r + .2, FLOOR + 1.2), (r + .04, FLOOR + 1.3)],
             8, jo.STONE, math.pi / 8, cap=False)
    jo.column(F, u, 0, FLOOR + 1.28, 5.0, r, n=18)
    jo.lathe(x, z, [(r + .02, FLOOR + 1.29), (r + .025, FLOOR + 1.45), (r - .02, FLOOR + 1.46)], 18, 0x3a3835, smooth=True, cap=False)


def frame():
    for sg in (1, -1):
        f = jo.Face(F, (0, 0), (sg, 0), (0, sg))
        for i in range(3):
            a, b = sorted((sg * US[i], sg * US[i + 1])); e = .42
            f.box(a + e, b - e, 4.4, 4.95, 0, .17, 0xf2e2c4, 'f', 'band')              # head beam
            f.box(a + e, b - e, 4.4, 4.95, 0, .17, jo.GREEN_D, 'b')
            f.box(a + e, b - e, 3.55, 3.85, 0, .13, 0xe6d8bd, 'f', 'band')             # lower tie beam
            f.box(a + e, b - e, 3.55, 3.85, 0, .13, jo.GREEN_D, 'tb')
            n = 5 if i == 1 else 3                                                    # short posts and boards between the beams
            f.quad(a + e, b - e, 3.85, 4.4, .02, 0x37594c)
            for k in range(n):
                s = a + e + (b - a - 2 * e) * (k + .5) / n
                f.quad(s - .24, s + .24, 3.89, 4.36, .03, 0xffffff, uvs=jo.slot_uv('lotus', slots=SLOTS, size=SIZE), acc=jo.P)
                if k: q = a + e + (b - a - 2 * e) * k / n; f.box(q - .06, q + .06, 3.85, 4.4, 0, .1, jo.RED, 'flr')
            for s, d in ((a + e, 1), (b - e, -1)):                                    # curved braces beside the columns
                pr = [(0, 3.55), (.78, 3.55), (.7, 3.42), (.42, 3.34), (.26, 3.12), (.2, 2.86), (0, 2.7)]
                jo.poly([f.p(s + d * p, y, .07) for p, y in pr[:3]] + [f.p(s, 3.42, .07)], jo.GREEN, f.d(0, 1))
                for (p, y), (q, w) in zip(pr[2:], pr[3:]): jo.poly([f.p(s, y, .07), f.p(s + d * p, y, .07), f.p(s + d * q, w, .07), f.p(s, w, .07)], jo.GREEN, f.d(0, 1))
                for (p, y), (q, w) in zip(pr[1:], pr[2:]):
                    jo.poly([f.p(s + d * p, y, 0), f.p(s + d * p, y, .07), f.p(s + d * q, w, .07), f.p(s + d * q, w, 0)], jo.OCHRE, np.add(f.d(d * (y - w), 0), (0, -abs(p - q), 0)))
        for u in (US[0], US[-1]):                                                     # beam ends past the outer columns
            s = sg * u; d = 1 if s > 0 else -1; a, b = sorted((s + d * .42, s + d * .95))
            f.box(a, b, 4.45, 4.9, 0, .17, jo.GREEN, 'flrbt', dark=jo.CREAM)
    hu, hv = US[-1] + .6, .52
    for f, h in jo.ring_faces(F, hu, hv):                                             # wide plate over the beams
        f.box(-h, h, 4.95, 5.22, -hv, 0, jo.GREEN, 'ft'); f.box(-h, h, 5.05, 5.12, -.01, .006, 0xa65440, 'f')
    jo.poly([F.p(-hu, 4.95, -hv), F.p(hu, 4.95, -hv), F.p(hu, 4.95, hv), F.p(-hu, 4.95, hv)], jo.RED_D, (0, -1, 0))


def crown():
    hu, hv, y0, n, step, dy = US[-1] + .1, .14, 5.22, 5, .36, .34
    top = y0 + n * dy + .02; o = n * step
    at = []
    for a, b in zip(US, US[1:]):
        m = 4 if b - a > 4 else 3
        at += [a + (b - a) * k / m for k in range(m)]
    at.append(US[-1])
    for i, (f, h) in enumerate(jo.ring_faces(F, hu, hv)):
        long = i % 2 == 0
        for j, s in enumerate(at if long else []):
            jo.bracket_set(F, f.o[0] + f.t[0] * s, f.o[1] + f.t[1] * s, f.n, y0, n, step, dy, w=.19)
            if j + 1 < len(at): f.quad(s + .1, at[j + 1] - .1, y0, y0 + 1.1, .02, 0xffffff, uvs=jo.slot_uv(f'wall{j % 2}', slots=SLOTS, size=SIZE), acc=jo.P)
        if not long: jo.bracket_set(F, f.o[0], f.o[1], f.n, y0, n, step, dy, w=.19)
        f.quad(-h, h, y0, top + .1, 0, jo.GREEN_D)
        f.box(-h - o - .1, h + o + .1, top - .12, top + .12, o - .1, o + .1, jo.GREEN, 'fkb', dark=jo.RED_D)
        jo.poly([f.p(-h, top + .1, 0), f.p(h, top + .1, 0), f.p(h + o, top + .1, o), f.p(-h - o, top + .1, o)], 0x36584c, (0, -1, 0))
        q = math.sqrt(.5)
        jo.bracket_set(F, f.o[0] + f.t[0] * h, f.o[1] + f.t[1] * h, ((f.n[0] + f.t[0]) * q, (f.n[1] + f.t[1]) * q), y0, n, step * 1.41, dy, w=.22)
    jo.paljak(F, 18.9, 9.8, 6.35, 9.75, 2.75, .95, 5., .28, (hu + o + .1, hv + o + .1, top + .13), .42, .72, .42, nd=3, nupper=4)
    # name board leaning out towards the street
    a, y, h, w, lean = 2.75, 5.5, .92, 1.75, .36
    q = [F.p(-a, y, w), F.p(a, y, w), F.p(a, y + h, w + lean), F.p(-a, y + h, w + lean)]; k = np.array(F.d(0, -.12))
    jo.P.poly(q, 0xffffff, jo.slot_uv('board', slots=SLOTS, size=SIZE), F.d(0, 1))
    for i in range(4):
        jo.poly([q[i], q[(i + 1) % 4], q[(i + 1) % 4] + k, q[i] + k], jo.RED_D, np.subtract(np.add(q[i], q[(i + 1) % 4]), np.add(q[0], q[2])))
    jo.poly([p + k for p in q], jo.WOOD, F.d(0, -1))


def sheet():
    im = Image.new('RGB', SIZE, (120, 110, 90))
    low = jo.panel_low(384, 192).crop((96, 0, 288, 192))
    for k, a in (('board', jo.plaque(2048, 328, '大韓佛敎總本山曹溪寺', 172)), ('wall0', jo.bodhi_wall(256, 256, 0)), ('wall1', jo.bodhi_wall(256, 256, 1)), ('lotus', low)):
        x, y, w, h = SLOTS[k]; im.paste(a.resize((w, h), Image.LANCZOS), (x, y))
    return im


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ground()
    for u in US: column(u, abs(u) < 3)
    frame(); crown()
    giwa = gp.material('Palace_Giwa', jo.shared('palace-giwa'), .74); giwa.use_backface_culling = False
    jo.write(path, [('palace_atlas', jo.A, gp.material('Palace_Atlas', jo.shared('palace-atlas'), .8)), ('palace_giwa', jo.G, giwa),
                    ('gate_panels', jo.P, gp.material('Gate_Panels', jo.packed('jogyesa-gate-panels', sheet()), .72))])


if __name__ == '__main__':
    export_hero(build, 'palace-jogyesa-gate')
