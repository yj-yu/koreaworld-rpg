"""Freiburg observatory in Gwanggyo Lake Park. Metres, ry 0, +Y north.

A timber clad tower 33 m high: a round lookout under a wide metal roof on
eight square columns, a boarded stair that winds round the lift core, and a
faceted two storey base with a boarded ramp round it. Outline, levels and
finishes are scaled from a public photo taken from the north-west and from
satellite pictures. The far side, the ramp's end and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/lake-gwanggyo-suwon.glb'
BASE, FLOOR2, ROOF2, DECK, EAVE, TOP = -4.5, 5.6, 12.4, 25.7, 30.0, 33.0
WOOD = ['a06a49', '955f40', 'a87352', '8d5a3d', '9b6647']
DARK, METAL = '4d3628', '5f676b'
SIDES = 12                       # the base and the lookout are twelve sided


def shade(c, k):
    return ''.join(f'{min(255, round(int(c[i:i+2], 16)*k)):02x}' for i in (0, 2, 4))


def ring(r, n=SIDES, turn=.5):
    return [(r*cos(2*pi*(k+turn)/n), r*sin(2*pi*(k+turn)/n)) for k in range(n)]


def beam(mat, color, a, b, w, d=None):
    """Square timber between two points."""
    a, b, d = Vector(a), Vector(b), d or w
    t = (b-a).normalized()
    s = t.cross(Vector((0, 0, 1)))
    s = s.normalized() if s.length > .01 else Vector((1, 0, 0))
    o = s.cross(t)
    c = [s*(w/2)*i+o*(d/2)*j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for k in range(4):
        mat.face(color, [a+c[k-1], a+c[k], b+c[k], b+c[k-1]][::-1])


def band(mat, color, lo, hi, z0, z1, flip=False, tone=.92):
    """Join two rings of equal count. Points of lo and hi run counterclockwise."""
    n = len(lo)
    for k in range(n):
        j = (k+1) % n
        q = [(*lo[k], z0), (*lo[j], z0), (*hi[j], z1), (*hi[k], z1)]
        mat.face(shade(color, 1 if k % 2 else tone), q[::-1] if flip else q)


def slats(bay, z0, z1, gap=.27, depth=.09, u0=0, u1=None):
    """Upright larch boards with dark gaps. z0 and z1 may differ along the bay."""
    u1 = u1 or bay.width
    n = max(1, round((u1-u0)/gap))
    for i in range(n):
        u = u0+(u1-u0)*i/n
        bay.ledge(wood, rng.choice(WOOD), u+.02, (u1-u0)/n*.62, z0, z1, depth)


def base():
    core, plan = ring(5.9), ring(7.35)
    solid(stone, '9b9a94', ring(9.5, 24), BASE, .04)
    # Recessed ground floor of glass and render, open below the boarded ramp.
    for k in range(SIDES):
        wall = Bay(core[k], core[(k+1) % SIDES])
        c = rng.choice(['3d4a4c', '46555a', '39464a'])
        if k in (4, 5, 1):
            wall.panel(glow if k == 4 else stone, '6e6a55' if k == 4 else c, .1, wall.width-.2, .1, 2.7)
            for u in (.1, wall.width/2, wall.width-.15):
                wall.ledge(stone, '2e3335', u-.03, .06, .1, 2.7, .06)
        else:
            wall.panel(stone, 'a59d90', 0, wall.width, .04, 2.9)
        wall.panel(stone, '837b6f', 0, wall.width, 2.7, FLOOR2)
        wood.box(DARK, *[v*1.2 for v in core[k]], .3, .3, 0, FLOOR2-.3)
    wood.face('5b4232', [(*p, FLOOR2-.35) for p in reversed(plan)])
    # Closed upper storey: smooth boards at the foot, slats, then a smooth crown.
    drop = lambda p: ROOF2-1.5*max(0, -p[0]*.55-p[1]*.4)/7      # crown falls to the south-west
    for k in range(SIDES):
        a, b = plan[k], plan[(k+1) % SIDES]
        wall = Bay(a, b)
        ta, tb = drop(a), drop(b)
        crown = min(ta, tb)-1.5
        wall.panel(wood, DARK, 0, wall.width, FLOOR2-.35, crown)
        slats(wall, FLOOR2, crown)
        q = [wall.at(0, crown, .1), wall.at(wall.width, crown, .1), wall.at(wall.width, tb, .1), wall.at(0, ta, .1)]
        wood.face([shade(WOOD[k % 5], .9)]*2+[WOOD[k % 5]]*2, q)
        for v in (.33, .66):
            p = [wall.at(0, crown+(ta-crown)*v, .115), wall.at(wall.width, crown+(tb-crown)*v, .115)]
            wood.face(DARK, [p[0], p[1], (*p[1][:2], p[1][2]+.03), (*p[0][:2], p[0][2]+.03)])
        # Timber coping and the inside of the parapet.
        i0, i1 = wall.at(0, ta, -.2), wall.at(wall.width, tb, -.2)
        wood.face('a8795a', [q[3], q[2], i1, i0])
        wood.face('7a5038', [i0, i1, (*i1[:2], ROOF2-1.9), (*i0[:2], ROOF2-1.9)][::-1])
        # One small window with a pale frame on most sides.
        if k % 4 != 2:
            u = wall.width*(.5 if k % 2 else .38)
            z = 8.1
            wall.ledge(stone, 'c9ccc8', u-.36, .72, z-.06, z+1.5, .15)
            wall.panel(glow if k % 3 == 0 else stone, '75868c', u-.28, .56, z+.02, z+1.42, .16)
    wood.face('7d5a44', [(*p, ROOF2-1.9) for p in plan])
    # Boards across the terrace.
    for k in range(-6, 7):
        half = (6.9**2-k**2)**.5
        wood.face('634535', [(-half, k-.02, ROOF2-1.885), (half, k-.02, ROOF2-1.885), (half, k+.02, ROOF2-1.885), (-half, k+.02, ROOF2-1.885)])


def ramp():
    """Boarded way round the base. High on the north side, down past west and south to the east."""
    n = 28
    start, sweep = pi*.36, pi*1.6
    z = lambda k: 4.3 if k <= 4 else 4.3-3.2*(k-4)/(n-4)
    r0, r1 = 7.35, 9.2
    for k in range(n):
        a, b = start+sweep*k/n, start+sweep*(k+1)/n
        za, zb = z(k), z(k+1)
        P = lambda r, t, h: (r*cos(t), r*sin(t), h)
        c = WOOD[k % 5]
        lo_a, lo_b = max(-1, za-1.75), max(-1, zb-1.75)
        hi_a, hi_b = za+1.35, zb+1.35
        wood.face([shade(c, .85)]*2+[c]*2, [P(r1, a, lo_a), P(r1, b, lo_b), P(r1, b, hi_b), P(r1, a, hi_a)])
        for v in (.25, .5, .75):         # board joints
            m0, m1 = lo_a+(hi_a-lo_a)*v, lo_b+(hi_b-lo_b)*v
            wood.face(DARK, [P(r1+.012, a, m0), P(r1+.012, b, m1), P(r1+.012, b, m1+.03), P(r1+.012, a, m0+.03)])
        wood.face('a8795a', [P(r1, a, hi_a), P(r1, b, hi_b), P(r1-.18, b, hi_b), P(r1-.18, a, hi_a)])
        wood.face('7a5038', [P(r1-.18, b, zb), P(r1-.18, a, za), P(r1-.18, a, hi_a), P(r1-.18, b, hi_b)])
        wood.face('84604a' if k % 2 else '7b5843', [P(r0-.3, a, za), P(r1-.1, a, za), P(r1-.1, b, zb), P(r0-.3, b, zb)])
        wood.face('5b4232', [P(r0-.5, b, lo_b), P(r1, b, lo_b), P(r1, a, lo_a), P(r0-.5, a, lo_a)])
        # Pale handrail inside the parapet.
        beam(wood, 'c08a4e', P(r1-.3, a, za+.95), P(r1-.3, b, zb+.95), .07)
        if k % 3 == 0 and lo_a > .5:
            solid(wood, DARK, [(x+8.7*cos(a), y+8.7*sin(a)) for x, y in ((-.15, -.15), (.15, -.15), (.15, .15), (-.15, .15))], BASE, lo_a+.05)
    for t, h, turn in ((start, z(0), 1), (start+sweep, z(n), 0)):
        q = [(r0*cos(t), r0*sin(t), max(-1, h-1.75)), (r1*cos(t), r1*sin(t), max(-1, h-1.75)), (r1*cos(t), r1*sin(t), h+(1.35 if turn else 0)), (r0*cos(t), r0*sin(t), h+(1.35 if turn else 0))]
        wood.face(WOOD[1], q if turn else q[::-1])


def shaft():
    """Lift core behind slats, eight columns and the boarded winding stair."""
    lo, hi = ROOF2-1.9, DECK-3.2
    core = ring(1.95, 16)
    for k in range(16):
        wall = Bay(core[k], core[(k+1) % 16])
        lift = k in (5, 6)
        wall.panel(stone, 'a39a8c', 0, wall.width, lo, DECK)
        if not lift:
            wall.ledge(wood, WOOD[k % 5], .08, .2, lo+.2, DECK, .12)
            wall.ledge(wood, WOOD[(k+2) % 5], .46, .2, lo+.2, DECK, .12)
        for z in (lo, lo+5.2, lo+10.4):
            if lift:
                wall.panel(stone, 'bfc6c7', .04, wall.width-.08, z+.05, z+2.3, .03)
                wall.panel(glow, 'e8d3a4', .04, wall.width-.08, z+2.4, z+2.55, .05)
    for k, p in enumerate(ring(3.45, 8)):
        a = 2*pi*(k+.5)/8
        c, s = cos(a), sin(a)
        solid(wood, WOOD[k % 5], [(p[0]+x*c-y*s, p[1]+x*s+y*c) for x, y in ((-.27, -.27), (.27, -.27), (.27, .27), (-.27, .27))], lo, DECK-1.2)
    n, turns = 60, 2.45
    r0, r1 = 1.95, 3.12
    start = pi*.75
    for k in range(n):
        a, b = (start+2*pi*turns*q/n for q in (k, k+1))
        za, zb = (lo+(DECK+.2-lo)*q/n for q in (k, k+1))
        P = lambda r, t, h: (r*cos(t), r*sin(t), h)
        wood.face(shade('9a6e52', .92+.08*(k % 2)), [P(r0, a, zb), P(r1, a, zb), P(r1, b, zb), P(r0, b, zb)])
        wood.face('6b4a38', [P(r0, b, zb), P(r1, b, zb), P(r1, b, zb+.2), P(r0, b, zb+.2)])
        wood.face('6e4b37', [P(r1, a, za-.3), P(r0, a, za-.3), P(r0, b, zb-.3), P(r1, b, zb-.3)])
        c = WOOD[k % 5]
        wood.face([shade(c, .88)]*2+[c]*2, [P(r1, a, za-.35), P(r1, b, zb-.35), P(r1, b, zb+1.2), P(r1, a, za+1.2)])
        wood.face('7a5038', [P(r1-.08, b, zb), P(r1-.08, a, za), P(r1-.08, a, za+1.2), P(r1-.08, b, zb+1.2)])
        wood.face('a8795a', [P(r1, a, za+1.2), P(r1, b, zb+1.2), P(r1-.08, b, zb+1.2), P(r1-.08, a, za+1.2)])
        wood.face('c08a4e', [P(r1-.14, b, zb+.9), P(r1-.14, a, za+.9), P(r1-.14, a, za+1), P(r1-.14, b, zb+1)])


def lookout():
    # Raking soffit from the columns out to the faceted boarded skirt.
    inner, foot, rim = ring(3.3), ring(5.75), ring(6.1)
    band(wood, '7b4f39', inner, foot, DECK-2.6, DECK-1.15, tone=.9)
    band(wood, '8e5d41', foot, rim, DECK-1.15, DECK+1.25)
    for k in range(SIDES):
        a, b = foot[k], rim[k]
        beam(wood, '633f2d', (*inner[k], DECK-2.75), (*a, DECK-1.3), .16, .26)
        beam(wood, '6f4934', (*a, DECK-1.15), (*b, DECK+1.25), .1)
        wall = Bay(rim[k], rim[(k+1) % SIDES])
        low = Bay(foot[k], foot[(k+1) % SIDES])
        for v in (.25, .5, .75):         # board joints on the skirt
            z = DECK-1.15+2.4*v
            wood.face(DARK, [(*(Vector(low.at(u*low.width, 0)[:2]).lerp(Vector(wall.at(u*wall.width, 0)[:2]), v)*1.004), z+h) for u, h in ((0, 0), (1, 0), (1, .035), (0, .035))])
        # Glass band above the boarded parapet, seen from both sides.
        wall.panel(stone, ['a8bcc4']*2+['c6d5da']*2, .04, wall.width-.08, DECK+1.25, DECK+2.35, -.05)
        Bay(rim[(k+1) % SIDES], rim[k]).panel(stone, 'bccdd2', .04, wall.width-.08, DECK+1.25, DECK+2.35, .06)
        for u in (0, wall.width/2):
            wall.ledge(stone, '3c4448', u-.03, .06, DECK+1.25, DECK+2.4, .03)
        wall.ledge(stone, '3c4448', 0, wall.width, DECK+2.35, DECK+2.42, .05)
        wall.ledge(wood, 'a8795a', 0, wall.width, DECK+1.17, DECK+1.27, .06)
    band(wood, '7a5038', ring(5.95), ring(5.95), DECK+.1, DECK+1.2, True)
    wood.face('9a6e52', [(*p, DECK+.1) for p in ring(6.0)])
    # Posts and lift head carry the roof. Its underside rises out to the rim.
    for k, p in enumerate(ring(4.9, 8)):
        wood.box(WOOD[k % 5], *p, .22, .22, DECK+.1, EAVE)
    solid(stone, 'a39a8c', ring(1.95, 16), DECK, EAVE-.4)
    n = 24
    band(wood, '9a6748', ring(3.2, n), ring(6.35, n), EAVE-.95, EAVE-.1, tone=.93)
    band(wood, '8a5a40', ring(1.9, n), ring(3.2, n), EAVE-.95, EAVE-.95, tone=.95)
    for k, p in enumerate(ring(1, 8)):
        glow.box('f0deb4', p[0]*3.9, p[1]*3.9, .3, .3, EAVE-.86, EAVE-.78)
    # Thick round metal edge and the pale seamed cone.
    n = 36
    band(stone, '4f575b', ring(6.35, n), ring(6.8, n), EAVE-.1, EAVE+.1, tone=.95)
    band(stone, METAL, ring(6.8, n), ring(6.75, n), EAVE+.1, EAVE+1.15, tone=.95)
    band(stone, '8f979b', ring(6.75, n), ring(6.35, n), EAVE+1.15, EAVE+1.3, tone=.96)
    band(stone, 'b4babd', ring(6.35, n), ring(.4, n), EAVE+1.3, TOP-.2, tone=.95)
    for k in range(n):
        a, b = ring(6.35, n)[k], ring(.4, n)[k]
        stone.face('d0d4d5', [(a[0]*1.0-a[1]*.005, a[1]+a[0]*.005, EAVE+1.32), (*b, TOP-.18), (a[0]+a[1]*.005, a[1]-a[0]*.005, EAVE+1.32)][::-1])
    solid(stone, '7b8387', ring(.42, 12), TOP-.4, TOP)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rng = Random(33)
    wood = Finish('Stained larch boards', .78, .0)
    stone = Finish('Metal, glass and render', .45, .2)
    glow = Finish('Lamp and room glow', .35, .1, (.6, .46, .28))
    base()
    ramp()
    shaft()
    lookout()
    for finish in (wood, stone, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
