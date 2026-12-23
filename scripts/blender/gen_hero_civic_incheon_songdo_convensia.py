"""Songdo Convensia. Run node scripts/regional-landmarks/build-bespoke.mjs civic-incheon-songdo-convensia.

Metres, +X east, Blender +Y north. Upturned hulls 45 m apart span the hall
from street to yard. Each comes down to a point at the street, and the folds
between them rise into glazed gables. Plan, bay rhythm and the west wing
follow the mapped outline. The section, heights, panels and doors are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-incheon-songdo-convensia.glb'
FOOT, TOP, GABLE, LOW = -1.5, 20, 16.2, .9
PITCH, FIRST, LENGTH, DEPTH = 45, 11.5, 254, 157
NORTH = Vector((2.6, 154.2))
U, V = Vector((.809, -.588)), Vector((-.588, -.809))
SKIN = ['b9bfc1', 'c3c8c9', 'afb6b9', 'bcc3c6', 'c8cccc']
WING = [(-125.2, -29.6), (-201.6, -109.9), (-133.8, -150.4), (-63.1, -65.8)]
LINK = [(-125.2, -29.6), (-63.1, -65.8), (-87.1, -45), (-65.3, -17.4), (-55.1, -25.5),
        (-45.7, -5.7), (-57.6, 3.2), (-78.9, 19.1), (-108, -16)]
YARD = [(-65.3, -17.4), (-83.9, -41.1), (-17.2, -94.1), (.9, -68.9)]


def at(u, v, z):
    return (*(NORTH + U*u + V*v), z)


def fold(u):
    """0 on the keel of a hull, 1 in the middle of the gap between two."""
    s = ((u-FIRST)/PITCH) % 1
    return 1-abs(1-2*s)


def edges(u):
    f = fold(u)
    return -12.5*(1-f), DEPTH-6*f


def height(u, v):
    f = fold(u)
    a, b = edges(u)
    t = 1-abs(2*(v-a)/(b-a)-1)
    keel = LOW+(TOP-LOW)*(1-(1-t)**2.1)
    gap = GABLE-2.4*(1-(1-t)**2)
    return keel+(gap-keel)*f


def stations():
    cuts = {0, LENGTH}
    k = FIRST-PITCH
    while k < LENGTH:
        for i in range(10):
            if 0 < k+i*PITCH/10 < LENGTH:
                cuts.add(round(k+i*PITCH/10, 3))
        k += PITCH
    return sorted(cuts)


def roof():
    rng = Random(2008)
    cols, rows = stations(), 26
    grid = lambda u, k: (u, edges(u)[0]+(edges(u)[1]-edges(u)[0])*(k/rows))
    for i, (p, q) in enumerate(zip(cols, cols[1:])):
        for k in range(rows):
            c = rng.choice(SKIN)
            (u0, a), (u1, b) = grid(p, k), grid(q, k)
            (_, c0), (_, d0) = grid(p, k+1), grid(q, k+1)
            quad = [at(p, a, height(p, a)), at(p, c0, height(p, c0)), at(q, d0, height(q, d0)), at(q, b, height(q, b))]
            skin.face(c, quad[:3])
            skin.face(c, [quad[0], quad[2], quad[3]])
            if k in (0, 1, rows-2, rows-1):       # soffits over the street and the yard
                skin.face('8d9496', [(x, y, z-.7) for x, y, z in reversed(quad[:3])])
                skin.face('8d9496', [(x, y, z-.7) for x, y, z in (quad[3], quad[2], quad[0])])
        for k, flip in ((0, False), (rows, True)):
            (_, a), (_, b) = grid(p, k), grid(q, k)
            x, y = at(p, a, height(p, a)), at(q, b, height(q, b))
            face = [(x[0], x[1], x[2]-.7), x, y, (y[0], y[1], y[2]-.7)]
            skin.face('d4d7d6', face[::-1] if flip else face)
    # Bright caps along the keels and dark gutters along the valleys.
    k = FIRST
    while k < LENGTH:
        for u, half, c, dz in ((k, .3, 'dfe2e1', .16), (k+PITCH/2, .45, '6d777c', .1)):
            if u > LENGTH:
                continue
            a, b = edges(u)
            for j in range(rows):
                v0, v1 = a+(b-a)*j/rows, a+(b-a)*(j+1)/rows
                skin.face(c, [at(u-half, v0, height(u, v0)+dz), at(u-half, v1, height(u, v1)+dz),
                              at(u+half, v1, height(u, v1)+dz), at(u+half, v0, height(u, v0)+dz)])
        k += PITCH


def gable(v, street):
    """Glass wall under the folded edge, with frames, doors and a lit band."""
    cols = stations()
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
                pane(glow if rng.random() < .4 else glass, 'a8a592', a, b, 3.9, 6.6)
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


def ground():
    box(skin, '8d8c87', 0, LENGTH, 7.2, DEPTH-10, FOOT, .1)
    k = FIRST
    while k < LENGTH:
        # Concrete landing of each hull at both ends.
        a, b = edges(k)
        for v0, v1 in ((a-.3, a+3), (b-3, b+.3)):
            box(skin, 'a5a49e', k-2.2, k+2.2, v0, v1, FOOT, .55)
        box(glow, 'ded3b4', k-1.7, k+1.7, a+3.2, a+3.45, .1, .3)
        u = k+PITCH/2
        if u < LENGTH-8:
            # Doors sit in the middle of every gable, below a thin canopy.
            box(skin, 'd5d9d8', u-9, u+9, -.5, 7, 4.1, 4.45)
            box(glow, 'd8cfb4', u-8.5, u+8.5, .2, 6.4, 4.03, 4.09)
            for x in (u-8, u+8):
                box(skin, '9aa3a6', x-.15, x+.15, .1, .4, .02, 4.1)
            box(skin, '9b9a94', u-9.5, u+9.5, 1, 7.2, FOOT, .08)
            for j in range(6):
                x = u-7.5+j*2.5
                box(skin, '4d585d', x+.05, x+2.4, 6.7, 7, .1, 3)
                for d in (.16, 1.28):
                    q = [at(x+d+w, 6.66, z) for w, z in ((0, .14), (1.02, .14), (1.02, 2.85), (0, 2.85))]
                    glass.face('8da5ab', q[::-1])
            # Raking struts carry the peak of the gable.
            for side in (-1, 1):
                foot, head = (u+side*12, 5.2), (u+side*3.2, 1.6)
                z = height(head[0], head[1])-.7
                pts = [(-.2, -.2), (-.2, .2), (.2, .2), (.2, -.2)]
                for i in range(4):
                    (a0, b0), (a1, b1) = pts[i-1], pts[i]
                    skin.face('cfd4d4', [at(foot[0]+a0, foot[1]+b0, 0), at(foot[0]+a1, foot[1]+b1, 0),
                                         at(head[0]+a1, head[1]+b1, z), at(head[0]+a0, head[1]+b0, z)])
        # Loading doors on the yard side.
        for j in range(3):
            x = k+13+j*7
            if x+5 < LENGTH:
                box(skin, 'b4b9b8', x, x+5, DEPTH-10, DEPTH-9.8, .1, 4.8)
        k += PITCH


def ends():
    for u, flip in ((.6, False), (LENGTH-.6, True)):
        a, b = 7, DEPTH-10
        n = 24
        for i in range(n):
            v0, v1 = a+(b-a)*i/n, a+(b-a)*(i+1)/n
            q = lambda lo, hi: [at(u, v0, lo), at(u, v1, lo), at(u, v1, hi or height(u, v1)-.02), at(u, v0, hi or height(u, v0)-.02)]
            for mat, c, lo, hi in ((skin, '858e91', .1, 3.4), (glow if i % 4 == 1 else glass, '8d958f' if i % 4 == 1 else '5f7883', 3.4, 5.2),
                                   (skin, SKIN[i % 5], 5.2, None)):
                face = q(lo, hi)
                mat.face(c, face[::-1] if flip else face)


def wing():
    solid(skin, '98a0a2', LINK, FOOT, 9)
    solid(skin, '9ca3a4', YARD, FOOT, 7)
    a, b, c, d = (Vector(p) for p in WING)
    base = Bay(a, b), Bay(b, c), Bay(c, d), Bay(d, a)
    for plan in base:
        plan.panel(skin, '8d9598', 0, plan.width, FOOT, 9.4)
    # Four shallow folds repeat the big roof at a smaller size.
    for i in range(8):
        p0, p1, q0, q1 = a+(b-a)*i/8, a+(b-a)*(i+1)/8, d+(c-d)*i/8, d+(c-d)*(i+1)/8
        z0, z1 = (9.4, 13.4) if i % 2 == 0 else (13.4, 9.4)
        for j in range(5):
            m = lambda p, q, k: p+(q-p)*k/5
            skin.face(SKIN[(i*2+j*3) % 5], [(*m(p0, q0, j), z0), (*m(p1, q1, j), z1), (*m(p1, q1, j+1), z1), (*m(p0, q0, j+1), z0)])
        hi, lo = (p1, p0) if i % 2 == 0 else (p0, p1)
        glass.face('6d8791', [(*p0, 9.4), (*p1, 9.4), (*hi, 13.4)])
        hi = q1 if i % 2 == 0 else q0
        glass.face('6d8791', [(*q1, 9.4), (*q0, 9.4), (*hi, 13.4)])
    for plan, h in [(p, 9.4) for p in base[:3]] + [(p, 9) for p in bays(LINK)[1:]] + [(p, 7) for p in bays(YARD)]:
        if plan.width < 8:
            continue
        n = round(plan.width/6)
        w = plan.width/n
        for k in range(n):
            lit = (k*7+n) % 5 == 0
            plan.panel(glow if lit else glass, 'a19c88' if lit else '5d7681', k*w+.25, w-.5, h-3.3, h-1.4, .06)
            plan.panel(skin, 'b4bbbc', k*w-.08, .16, .1, h-.6, .1)
            if k % 3 == 1:
                plan.panel(glass, '536b76', k*w+.8, w-1.6, .1, 2.9, .06)
        plan.panel(skin, 'c9cdcc', 0, plan.width, h-.6, h, .12)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
skin = Finish('Blasted stainless steel', .42, .45)
glass = Finish('Convensia glazing', .16, .25)
glow = Finish('Lobby glow', .35, .1, (.72, .6, .4))
roof()
gable(7, True)
gable(DEPTH-10, False)
ends()
ground()
wing()
for finish in (skin, glass, glow):
    finish.build()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                          export_vertex_color='ACTIVE', export_texcoords=False,
                          export_extras=True, export_animations=False)
