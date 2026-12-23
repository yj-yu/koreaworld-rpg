"""Songdo Convensia. Run node scripts/regional-landmarks/build-bespoke.mjs civic-incheon-songdo-convensia.

Metres, +X east, Blender +Y north. Five tall folds, 45 m apart, run from the
street to the yard. Between them lie leaf shaped shells: two folded ones in
the west half, two broad smooth ones in the east half. A flat hall closes the
west end and the meeting wing follows the bent road edge. Ridge, valley, leaf
and wing lines follow a satellite view and the mapped outline. Heights, wall
glazing, doors and struts are estimates.
"""
from bisect import bisect_right
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-incheon-songdo-convensia.glb'
FOOT, ROWS, LENGTH = -1.5, 26, 249
NORTH = Vector((2.6, 154.2))
U, V = Vector((.809, -.588)), Vector((-.588, -.809))
STEEL = ['a3b1b8', 'a6b3ba', 'a1afb6', 'a5b2b8']
PALE = ['bac3c6', 'bdc5c8', 'b8c1c4', 'bfc7c9']
HALL = ['a9aca2', 'acafa5', 'a7aaa0']


def at(u, v, z):
    return (*(NORTH + U*u + V*v), z)


def line(*pts):
    """Smooth curve through (v, u, z) points, met at any v."""
    vs = [p[0] for p in pts]

    def value(v):
        v = min(max(v, vs[0]), vs[-1])
        i = min(max(bisect_right(vs, v)-1, 0), len(vs)-2)
        t = (v-vs[i])/(vs[i+1]-vs[i])
        out = []
        for k in (1, 2):
            slope = lambda j: ((pts[min(j+1, len(pts)-1)][k]-pts[max(j-1, 0)][k]) /
                               (vs[min(j+1, len(pts)-1)]-vs[max(j-1, 0)]))
            h, a, b = vs[i+1]-vs[i], pts[i][k], pts[i+1][k]
            m, n = slope(i)*h, slope(i+1)*h
            out.append(a+t*m+t*t*(3*b-3*a-2*m-n)+t**3*(2*a-2*b+m+n))
        return out
    value.ends = vs[0], vs[-1]
    return value


def curves():
    """Folds from west to east. Each entry: line, colours of the shell on its east side."""
    out = [(line((-1, 8, 12.4), (160, 18, 12.4)), HALL),
           (line((-6, 43, 13), (80, 58, 13), (160, 60.5, 13)), STEEL)]
    for k, u in enumerate((61, 106, 151, 196, 243)):
        early = k in (0, 1)
        dip = [(158, u-9, 9.5)] if k < 2 else [(158, u-(6 if k == 2 else 20), 10)]
        out.append((line((-13, u, 20), (40, u-(0 if k != 4 else 2), 18.6), (100, u-(4 if k < 3 else 11), 14.8), *dip), PALE))
        w = 7 if k < 4 else 5
        out.append((line((5, u+w+.5, 7), (75, u+w-2.5, 10.5), (154, u+(8 if early else 5.5 if k == 2 else 6 if k == 3 else -1), 3.2)), STEEL if early else PALE))
        if early:
            out.append((line((8, u+13, 7.2), (40, u+22, 13), (75, u+26, 14.6), (115, u+20, 11.5), (154, u+8.4, 3.3)), PALE))
            out.append((line((8, u+13.4, 7), (40, u+30, 9.4), (75, u+35, 10.2), (115, u+27, 8.2), (154, u+8.8, 3.2)), STEEL))
        elif k < 4:
            # One smooth shell: crown at a third, then down to the curved gutter.
            out.append((line((7, u+17, 13.4), (75, u+18, 15.6), (149, u+14, 11)), PALE))
            out.append((line((7, u+27, 9), (40, u+33, 9.6), (75, u+35, 9.8), (115, u+28, 8.6), (149, u+19.5, 6.5)), STEEL))
    return out


FOLDS = curves()


def section(v):
    return [c(v) for c, _ in FOLDS]


def height(u, v):
    row = section(v)
    for (a, y), (b, z) in zip(row, row[1:]):
        if a <= u <= b and b > a:
            return y+(z-y)*(u-a)/(b-a)
    return row[0][1] if u < row[0][0] else row[-1][1]


def roof():
    rng = Random(2008)
    for k, ((c0, tone), (c1, _)) in enumerate(zip(FOLDS, FOLDS[1:])):
        parts = 3 if k == 0 else 2
        span = lambda c, r: c.ends[0]+(c.ends[1]-c.ends[0])*r/ROWS
        for r in range(ROWS):
            ring = []
            for q in (r, r+1):
                a, b = (*c0(span(c0, q)), span(c0, q)), (*c1(span(c1, q)), span(c1, q))
                ring.append([at(a[0]+(b[0]-a[0])*i/parts, a[2]+(b[2]-a[2])*i/parts, a[1]+(b[1]-a[1])*i/parts) for i in range(parts+1)])
            for i in range(parts):
                p, q, n, m = ring[0][i], ring[1][i], ring[1][i+1], ring[0][i+1]
                c = tone[(r+k) % len(tone)]
                skin.face(c, [p, q, n])
                skin.face(c, [p, n, m])
                if r in (0, 1, 2, ROWS-1):    # soffit of the overhang
                    skin.face('858e92', [(x, y, z-.7) for x, y, z in (n, q, p)])
                    skin.face('858e92', [(x, y, z-.7) for x, y, z in (m, n, p)])
        for r, flip in ((0, False), (ROWS, True)):
            for i in range(parts):
                e = []
                for t in (i/parts, (i+1)/parts):
                    a, b = c0(span(c0, r)), c1(span(c1, r))
                    e.append(at(a[0]+(b[0]-a[0])*t, span(c0, r)+(span(c1, r)-span(c0, r))*t, a[1]+(b[1]-a[1])*t))
                x, y = e
                face = [(*x[:2], x[2]-.8), x, y, (*y[:2], y[2]-.8)]
                skin.face('d8dcdb', face[::-1] if flip else face)
    # Bright caps on the high folds, dark gutters along the low ones.
    for k, (c, _) in enumerate(FOLDS[2:]):
        top = c(c.ends[0])[1] > 19
        w, tone, dz = (.32, 'e4e7e6', .16) if top else (.3, '5b666b', .09)
        for r in range(ROWS):
            v0, v1 = (c.ends[0]+(c.ends[1]-c.ends[0])*(r+i)/ROWS for i in (0, 1))
            (a, y), (b, z) = c(v0), c(v1)
            skin.face(tone, [at(a-w, v0, y+dz), at(b-w, v1, z+dz), at(b+w, v1, z+dz), at(a+w, v0, y+dz)])
    # Smoke vents and seams of the flat hall.
    for u, v in ((55, 20), (100, 24), (145, 25), (97, 128), (142, 130), (192, 24), (236, 22)):
        q = [at(u+a, v+b, height(u+a, v+b)+.12) for a, b in ((-1.8, -2.4), (-1.8, 2.4), (1.8, 2.4), (1.8, -2.4))]
        skin.face('66737a', q)
    for v in (4, 21, 38, 55, 82, 110, 137):
        a, b = FOLDS[0][0](v)[0], FOLDS[1][0](v)[0]
        skin.face('80847c', [at(a, v, 12.45), at(a, v+.5, 12.45), at(b, v+.5, 13.05), at(b, v, 13.05)])


def stations(v):
    cuts = sorted({round(u, 2) for u, _ in section(v)})
    out = []
    for a, b in zip(cuts, cuts[1:]):
        n = max(1, round((b-a)/4.4))
        out += [a+(b-a)*i/n for i in range(n)]
    return out+[cuts[-1]]


def gable(v, street):
    """Glass wall under the folded edge, with frames, doors and a lit band."""
    cols = [u for u in stations(v)]
    out = -1 if street else 1

    def pane(mat, c, u0, u1, z0, z1, d=0):
        tops = [height(u, v)-.75 for u in (u0, u1)]
        hi = [min(z1, t) if z1 else t for t in tops]
        if min(hi) <= z0 + .05:
            return
        q = [at(u0, v+out*d, z0), at(u1, v+out*d, z0), at(u1, v+out*d, hi[1]), at(u0, v+out*d, hi[0])]
        # Seen from the street, u runs to the left.
        mat.face(c, q[::-1] if street else q)

    rng = Random(7 if street else 8)
    for u0, u1 in zip(cols, cols[1:]):
        n = 2 if u1-u0 > 3 else 1
        for i in range(n):
            a, b = u0+(u1-u0)*i/n, u0+(u1-u0)*(i+1)/n
            if street:
                c = rng.choice(['607a85', '6c858f', '56707b', '748c95'])
                pane(glass, c, a, b, .1, 3.9)
                lit = rng.random() < .3
                pane(glow if lit else glass, 'a8a592' if lit else c, a, b, 3.9, 6.6)
                pane(glass, rng.choice(['7f97a0', '748c96', '879ea6']), a, b, 6.6, None)
            else:
                pane(skin, rng.choice(['848d90', '8b9497', '7e878b']), a, b, .1, 7)
                pane(glass, '667f89', a, b, 7, 8.6)
                pane(skin, '9aa2a4', a, b, 8.6, None)
            pane(skin, 'd0d5d5', a-.09, a+.09, .1, None, .14)
        for z in ((3.8, 6.5, 9.2, 11.9) if street else (6.9, 8.6)):
            pane(skin, 'c5cbcc', u0, u1, z, z+.16, .1)


def box(mat, c, u0, u1, v0, v1, z0, z1):
    solid(mat, c, [at(u0, v1, 0)[:2], at(u1, v1, 0)[:2], at(u1, v0, 0)[:2], at(u0, v0, 0)[:2]], z0, z1, bottom=True)


def box(mat, c, u0, u1, v0, v1, z0, z1):
    solid(mat, c, [at(u0, v1, 0)[:2], at(u1, v1, 0)[:2], at(u1, v0, 0)[:2], at(u0, v0, 0)[:2]], z0, z1, bottom=True)


def ground():
    box(skin, '8d8c87', 9, LENGTH-2, 7.2, 146, FOOT, .1)
    for k, u in enumerate((61, 106, 151, 196, 243)):
        # Concrete landing where the low fold meets the yard and the street.
        for c, v in ((u+7.5, 6.2), (u+(8 if k < 2 else 5), 151)):
            if c < LENGTH and (k < 4 or v < 99):
                box(skin, 'a5a49e', c-1.6, c+1.6, v-1.4, v+1.4, FOOT, 3.4 if v > 99 else 6.4)
                box(glow, 'ded3b4', c-1.3, c+1.3, v-1.62, v-1.45, .1, .3)
        # Doors sit under every peak, below a thin canopy.
        m = u-13
        box(skin, 'd5d9d8', m-9, m+9, -.5, 7, 4.1, 4.45)
        box(glow, 'd8cfb4', m-8.5, m+8.5, .2, 6.4, 4.03, 4.09)
        for x in (m-8, m+8):
            box(skin, '9aa3a6', x-.15, x+.15, .1, .4, .02, 4.1)
        box(skin, '9b9a94', m-9.5, m+9.5, 1, 7.2, FOOT, .08)
        for j in range(6):
            x = m-7.5+j*2.5
            box(skin, '4d585d', x+.05, x+2.4, 6.7, 7, .1, 3)
            for d in (.16, 1.28):
                q = [at(x+d+w, 6.66, z) for w, z in ((0, .14), (1.02, .14), (1.02, 2.85), (0, 2.85))]
                glass.face('8da5ab', q[::-1])
        # Raking struts carry the overhanging peak.
        for foot in (u-7, u+4):
            head, v = (u-1 if foot < u else u+.6), -5
            z = height(head, v)-.9
            pts = [(-.25, -.25), (-.25, .25), (.25, .25), (.25, -.25)]
            for i in range(4):
                (a0, b0), (a1, b1) = pts[i-1], pts[i]
                skin.face('cfd4d4', [at(foot+a0, 5.6+b0, 0), at(foot+a1, 5.6+b1, 0), at(head+a1, v+b1, z), at(head+a0, v+b0, z)])
        for j in range(3):      # loading doors on the yard side
            x = u-34+j*7
            if x > 62:
                box(skin, 'b4b9b8', x, x+5, 146, 146.25, .1, 4.8)


def ends():
    """Long west wall of the flat hall and the narrow east wall."""
    for c, off, flip in ((FOLDS[0][0], .8, False), (FOLDS[-1][0], -1, True)):
        n = 26
        for i in range(n):
            v0, v1 = 7+139*i/n, 7+139*(i+1)/n
            (a, y), (b, z) = c(v0), c(v1)
            q = lambda lo, hi: [at(a+off, v0, lo), at(b+off, v1, lo), at(b+off, v1, hi or z-.1), at(a+off, v0, hi or y-.1)]
            lit = i % 4 == 1
            for mat, tone, lo, hi in ((skin, '858e91', .1, 3.4), (glow if lit else glass, '8d958f' if lit else '5f7883', 3.4, 5.2),
                                      (skin, PALE[i % 4], 5.2, None)):
                skin_face = q(lo, hi)
                mat.face(tone, skin_face[::-1] if flip else skin_face)


def wall(plan, h, module=6, low=True):
    """Ribbon windows, frames and a roof edge along one side."""
    n = max(1, round(plan.width/module))
    w = plan.width/n
    for k in range(n):
        lit = (k*7+n) % 5 == 0
        plan.panel(glow if lit else glass, 'a19c88' if lit else '5d7681', k*w+.25, w-.5, h-3.3, h-1.4, .06)
        plan.panel(skin, 'b4bbbc', k*w-.08, .16, .1, h-.6, .1)
        if low and k % 3 == 1:
            plan.panel(glass, '536b76', k*w+.8, w-1.6, .1, 2.9, .06)
    plan.panel(skin, 'c9cdcc', 0, plan.width, h-.6, h, .12)


def block(plan, h, tone, edge=None):
    """Plan in hall units, listed counterclockwise from above."""
    p = [at(u, v, 0)[:2] for u, v in plan]
    solid(skin, '98a0a2', p, FOOT, h)
    skin.face(tone, [(*q, h+.03) for q in p])
    for i, b in enumerate(bays(p)):
        if b.width > 8 and i in (edge or range(9)):
            wall(b, h)


def wing():
    # Lower lobby roof along the bent road edge.
    west = [(18, 158), (18.5, 214), (13, 240), (6, 290), (-4, 330)]
    block(west+[(71, 324), (71, 303), (55, 303), (55, 158)], 9, 'aeb9bf', (0, 1, 2, 3, 4, 5))
    a, b, c, d = 42, 52, 167, 183
    for u0, u1, v0, v1 in ((a, b, c, c+.8), (a, b, d-.8, d), (a, a+.8, c, d), (b-.8, b, c, d), (a, b, 174.6, 175.4)):
        box(skin, 'd3d8d8', u0, u1, v0, v1, 9, 10)
    glass.face('6f8c97', [at(u, v, 9.3) for u, v in ((a, c), (a, d), (b, d), (b, c))])
    # Sloped sheet leaning on the three meeting halls.
    sheet = [(33, 219, 15), (21, 296, 9.1), (29, 303, 15)]
    skin.face('8ea1ac', [at(*p) for p in sheet])
    skin.face('7e909a', [at(33, 219, 9), at(21, 296, 9), at(33, 219, 15)])
    skin.face('8ea1ac', [at(33, 219, 15), at(29, 303, 15), at(33, 303, 15)])
    for v0, v1 in ((219, 246.5), (248, 275), (276.5, 303)):
        u0, u1, top = 33, 81, 16.4
        ring = [(u0, v0), (u0, v1), (u1, v1), (u1, v0)]
        p = [at(u, v, 0)[:2] for u, v in ring]
        for i, b in enumerate(bays(p)):
            b.panel(skin, 'bfc4c2', 0, b.width, 9 if i == 0 else FOOT, top)
            if i == 2:
                # Garden front: tall lobby glass between broad piers.
                n = 7
                w = (b.width-3)/n
                for k in range(n):
                    b.panel(glow if k % 3 == 1 else glass, 'a19c88' if k % 3 == 1 else '5d7681', 1.5+k*w, w-.3, .3, 7.4, .05)
                    b.panel(glass, '6b8590', 1.5+k*w, w-.3, 8.2, 13.6, .05)
                b.panel(skin, 'd3d7d5', .8, b.width-1.6, 7.4, 8.2, .3)
                b.panel(skin, 'd3d7d5', 0, b.width, 13.8, top, .3)
        # Sloping rim around a sunken roof field.
        inner = [(u0+7.5, v0+3.6), (u0+7.5, v1-3.6), (u1-2.5, v1-3.6), (u1-2.5, v0+3.6)]
        for i in range(4):
            (a, b), (c, d) = ring[i-1], ring[i]
            (e, f), (g, h) = inner[i-1], inner[i]
            skin.face(('cfd3cd', 'aab2b0', 'cdd1cb', 'dfe1da')[i], [at(a, b, top), at(c, d, top), at(g, h, top+1.6), at(e, f, top+1.6)])
            skin.face('8c948f', [at(g, h, top+.6), at(e, f, top+.6), at(e, f, top+1.6), at(g, h, top+1.6)])
        skin.face('c3c7bd', [at(u, v, top+.6) for u, v in inner])
        for k in range(3):
            for j in range(3):
                u, v = u0+8.4+k*12, v0+6.2+j*6+(2 if k == 1 else 0)
                if not (v0 == 248 and k == 1):
                    box(skin, '59635f', u, u+11, v, v+1.1, top+.6, top+1)
    # Service building with a low pitched roof and its plant yard.
    u0, u1, v0, v1 = 57, 116, 178, 208
    block([(u0, v0), (u0, v1), (u1, v1), (u1, v0)], 7, 'cfc8b9')
    m = (v0+v1)/2
    skin.face('cbc4b4', [at(u0, v0, 7), at(u0, m, 8.6), at(u1, m, 8.6), at(u1, v0, 7)])
    skin.face('d9d2c3', [at(u0, m, 8.6), at(u0, v1, 7), at(u1, v1, 7), at(u1, m, 8.6)])
    skin.face('c4beb0', [at(u0, v0, 7), at(u0, v1, 7), at(u0, m, 8.6)])
    skin.face('c4beb0', [at(u1, v1, 7), at(u1, v0, 7), at(u1, m, 8.6)])
    box(skin, '9ba19c', 117, 137, 181, 205, FOOT, 1.2)
    for u, v in ((121, 186), (121, 192), (121, 198), (130, 186), (130, 195)):
        box(skin, 'a7adaa', u, u+4.5, v, v+4.2, 1.2, 4)
        box(skin, '4e575a', u+.7, u+3.8, v+.6, v+3.6, 4, 4.15)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
skin = Finish('Folded metal roof and walls', .45, .3)
glass = Finish('Convensia glazing', .16, .25)
glow = Finish('Lobby glow', .35, .1, (.72, .6, .4))
roof()
gable(7.5, True)
gable(146, False)
ends()
ground()
wing()
for finish in (skin, glass, glow):
    finish.build()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_texcoords=False,
                          export_extras=True, export_animations=False)
