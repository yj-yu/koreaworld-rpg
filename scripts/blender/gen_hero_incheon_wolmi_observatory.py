"""Wolmi Observatory on the summit of Wolmisan, Incheon.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-wolmi-observatory.
Metres, +X east, Blender +Y north. A glass drum that widens upward hangs on a
slim lift core, a stair winds up below it, and a white hoop spirals over the
open deck with its gap to the north-west. Shape, glass bands, hoop and stair
follow public photos. The floor circle is from the map. Levels are scaled
from the photos and the terrace is an estimate.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-wolmi-observatory.glb'
N = 36
FLOOR = 2.0                       # terrace level, the summit slopes to the south
LOW, RAIL = FLOOR+6.5, FLOOR+17.3
LIFT = FLOOR+8.0                  # lowest floor inside the drum
DECK = FLOOR+16.15
STEEL, DARK = 'e2e5e5', '6f7d84'
FACE = 3*pi/4                     # the summit path comes from the north-west


def radius(z):
    """Glass radius. It leans out fast at first and is upright at the rail."""
    t = (z-LOW)/(RAIL-LOW)
    return 5.35+1.35*(1-(1-t)**1.6)


def pt(r, a, z):
    return r*cos(a), r*sin(a), z


def arc(mat, low, high, r0, z0, r1, z1, a, b):
    """One conical facet that faces out, or down/up when the levels match."""
    mat.face([low, low, high, high], [pt(r0, a, z0), pt(r0, b, z0), pt(r1, b, z1), pt(r1, a, z1)])


def ring(mat, color, r0, r1, z0, z1, n=N):
    """Solid ring: outer face, inner face, top and underside."""
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        arc(mat, color, color, r1, z0, r1, z1, a, b)
        arc(mat, color, color, r1, z1, r0, z1, a, b)
        arc(mat, 'a9afb1', 'a9afb1', r0, z0, r1, z0, a, b)
        arc(mat, color, color, r0, z1, r0, z0, a, b)


def post(mat, color, r, a, w, d, z0, z1, lean=0):
    """Radial post without its hidden inner face."""
    t = w/2/r
    p = lambda rr, s, z: pt(rr+(lean if z == z1 else 0), a+s*t, z)
    for q in ([(r+d, -1), (r+d, 1)], [(r, -1), (r+d, -1)], [(r+d, 1), (r, 1)]):
        (r0, s0), (r1, s1) = q
        mat.face(color, [p(r0, s0, z0), p(r1, s1, z0), p(r1, s1, z1), p(r0, s0, z1)])


def terrace():
    n = 32
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        arc(steel, '8d8a83', 'a8a59c', 9.6, -6, 9.4, FLOOR-.18, a, b)
        arc(steel, 'c9c6bd', 'c9c6bd', 9.55, FLOOR-.18, 9.55, FLOOR, a, b)
        arc(steel, 'c9c6bd', 'bcb9b0', 9.55, FLOOR, 7.6, FLOOR, a, b)
        arc(steel, 'a39f95', 'a8a59c', 7.6, FLOOR, .5, FLOOR, a, b)
        mid = (a+b)/2
        # Rail along the drop. The uphill third stays open.
        if sin(mid) < .45 and cos(mid) > -.8:
            post(steel, DARK, 9.3, a, .06, .06, FLOOR, FLOOR+1.12)
            for z in (.32, .6, .88, 1.1):
                arc(steel, STEEL, STEEL, 9.36, FLOOR+z, 9.36, FLOOR+z+.05, a, b)
                arc(steel, DARK, DARK, 9.36, FLOOR+z+.05, 9.36, FLOOR+z, a, b)


def drum():
    """Glass bands: hanging skirt, stair hall, cafe with blinds, deck rail."""
    rng = Random(2005)
    clear = ['8bb0ae', '92b7b4', '80a6a6', '99bdb9']
    frost = ['bbd9d2', 'c3dfd8', 'b4d3cc']
    dark = ['4d6f77', '557981', '46666f']
    # low, high, tints, chance of a lit pane
    bands = [(6.5, 7.78, frost, 0), (7.78, 8.29, frost, 0), (8.29, 9.32, clear, .2), (9.32, 10.54, clear, .2),
             (10.54, 11.5, clear, .15), (11.5, 12.27, frost, 0), (12.27, 13.68, dark, .45), (13.68, 14.38, clear, .2),
             (14.38, 15.47, frost, 0), (15.47, 16.5, frost, 0), (16.5, 17.3, clear, 0)]
    for i in range(N):
        a, b = 2*pi*i/N, 2*pi*(i+1)/N
        for lo, hi, tints, lit in bands:
            z0, z1 = FLOOR+lo, FLOOR+hi
            c = rng.choice(tints)
            on = rng.random() < lit
            r0, r1 = radius(z0), radius(z1)
            g = .012 if lo != 7.78 else 0
            arc(glow if on else glass, c, rng.choice(tints), r0, z0, r1, z1-.03, a+g, b)
            # Slim joint and the point fixings that hold the panes.
            arc(steel, 'c7d6d3', 'c7d6d3', r1+.02, z1-.05, r1+.02, z1+.01, a, b)
            if hi in (7.78, 11.5, 14.38, 16.5):
                arc(steel, STEEL, STEEL, r1+.09, z1-.07, r1+.09, z1+.05, a, b)
                arc(steel, STEEL, STEEL, r1+.09, z1+.05, r1, z1+.05, a, b)
                arc(steel, DARK, DARK, r1, z1-.07, r1+.09, z1-.07, a, b)
                post(steel, 'aeb9ba', r1, a, .22, .2, z1-.12, z1+.1)
            if lo >= 16.5 or lo < 7:     # seen from both sides
                arc(glass, c, c, r1-.05, z1, r0-.05, z0, a+g, b)
        # Upright joints follow the lean in three steps.
        for lo, hi in ((6.5, 9.32), (9.32, 12.27), (12.27, 17.3)):
            z0, z1 = FLOOR+lo, FLOOR+hi
            post(steel, 'bccbc9', radius(z0), a, .05, .05, z0, z1, radius(z1)-radius(z0))
        # Floor edge light above the skirt and a soffit that hides the hall.
        arc(glow, 'e9dcb4', 'e9dcb4', radius(LIFT)-.32, LIFT-.3, radius(LIFT)-.32, LIFT-.18, a, b)
        arc(steel, 'aab2b1', 'd3d8d6', 1.5, LIFT-.35, radius(LIFT)-.08, LIFT-.35, a, b)
    # Raking white columns and the inner stair read through the glass.
    for k in range(8):
        a = pi/8+k*pi/4
        z0, z1 = FLOOR+8.33, FLOOR+11.44
        post(steel, 'dbe5e2', radius(z0)+.012, a, .36, .02, z0, z1, radius(z1)-radius(z0))
    run = 13
    for i in range(run):
        a, b = FACE-.7+i*2*pi/N, FACE-.7+(i+1)*2*pi/N
        z0, z1 = FLOOR+8.45+2.45*i/run, FLOOR+8.45+2.45*(i+1)/run
        for lift, h in ((0, .26), (.95, .06), (.65, .035), (.4, .035)):
            c = ['dfe9e6']*4
            pts = [(a, z0), (b, z1), (b, z1+h), (a, z0+h)]
            steel.face(c, [pt(radius(z+lift)+.03, t, z+lift) for t, z in pts])


def core():
    """Lift shaft: four pale stone piers with dark panels between them."""
    c, s = cos(FACE-pi/2), sin(FACE-pi/2)
    turn = lambda pts: [(x*c-y*s, x*s+y*c) for x, y in pts]
    block = lambda mat, col, x, y, w, d, z0, z1: solid(mat, col, turn(rect(x, y, w, d)), z0, z1, bottom=True)
    top = LIFT-.3
    block(steel, '2b3032', 0, 0, 2.9, 3.3, FLOOR, top)
    for x in (-1.45, 1.45):
        for y in (-1.6, 1.6):
            block(steel, 'c4c0b4', x, y, .62, .62, FLOOR, top)
            block(steel, 'a8a498', x, y, .7, .7, FLOOR, FLOOR+.3)
    for y in (-1, 1):
        for z in (2.5, 4.4, 6.0):
            block(steel, '4a5154', 0, 1.67*y, 2.3, .04, FLOOR+z, FLOOR+z+.05)
    # Lift lobby door on the side away from the path.
    block(glass, '7f9aa0', 0, -1.7, 1.7, .08, FLOOR+.05, FLOOR+2.25)
    for x in (-.86, 0, .86):
        block(steel, STEEL, x, -1.76, .07, .06, FLOOR+.05, FLOOR+2.25)
    block(glow, 'efe2bb', 0, -1.74, 1.7, .1, FLOOR+2.25, FLOOR+2.42)
    # Plain map board on the path side.
    block(steel, '8fa7a0', 0, 1.72, 1.9, .06, FLOOR+.35, FLOOR+2.2)


def stair():
    """Open stair once round the core, from the path side to the drum floor."""
    start, sweep, n = pi*1.12, pi*2.2, 42
    r0, r1 = 2.55, 4.0
    rise = (LIFT-FLOOR)/n
    for i in range(n):
        a, b = start+sweep*i/n, start+sweep*(i+1)/n
        z = FLOOR+rise*(i+1)
        arc(steel, 'a79e92', 'b3aa9d', r1, z, r0, z, a, b)
        steel.face('8b8379', [pt(r1, a, z-rise), pt(r0, a, z-rise), pt(r0, a, z), pt(r1, a, z)][::-1])
        lo0, lo1 = max(FLOOR, z-rise-.42), max(FLOOR, z-.42)
        # Stringers, underside and three rails on each side.
        for r, flip in ((r1, 1), (r0, -1)):
            q = [pt(r, a, lo0), pt(r, b, lo1), pt(r, b, z+.06), pt(r, a, z-rise+.06)]
            steel.face(STEEL, q[::flip])
        steel.face('9aa1a1', [pt(r0, a, lo0), pt(r0, b, lo1), pt(r1, b, lo1), pt(r1, a, lo0)])
        for r in (r0+.04, r1-.04):
            for h in (.35, .62, 1.0):
                t = .05 if h == 1.0 else .03
                q = [pt(r, a, z-rise+h), pt(r, b, z+h), pt(r, b, z+h+t), pt(r, a, z-rise+h+t)]
                steel.face('aeb8ba', q)
                steel.face('8d989b', q[::-1])
            if i % 4 == 0:
                post(steel, 'aeb8ba', r-.02, a, .05, .05, z-rise, z-rise+1.03)
                t = .025/r
                steel.face('8d989b', [pt(r-.02, a+t, z-rise), pt(r-.02, a-t, z-rise), pt(r-.02, a-t, z-rise+1), pt(r-.02, a+t, z-rise+1)])


def deck():
    n = N
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        arc(steel, 'c9beaa', 'c9beaa', 6.6, DECK, 6.15, DECK, a, b)
        arc(steel, '8a6a55' if i % 2 else '7f604c', '7d604f', 6.15, DECK+.02, 4.2, DECK+.02, a, b)
        arc(steel, '5b8d7c', '4f7f70', 4.2, DECK+.05, 2.2, DECK+.05, a, b)
        arc(steel, 'd8dcda', 'd8dcda', 4.22, DECK, 4.22, DECK+.1, a, b)
    # Broad brushed handrail inside the glass, on posts with four wires.
    ring(steel, 'd4d9da', 6.2, 6.44, DECK+1.05, DECK+1.1)
    for i in range(N):
        a, b = 2*pi*i/N, 2*pi*(i+1)/N
        for z in (.25, .5, .75):
            q = [pt(6.38, a, DECK+z), pt(6.38, b, DECK+z), pt(6.38, b, DECK+z+.03), pt(6.38, a, DECK+z+.03)]
            steel.face('9aa5a8', q[::-1])
        if i % 2 == 0:
            steel.box('8b969a', 6.36*cos(a), 6.36*sin(a), .08, .08, DECK, DECK+1.05)
    # Stair head and a shallow round roof with a white rim.
    m, eave = 24, DECK+3.5
    for i in range(m):
        a, b = 2*pi*i/m, 2*pi*(i+1)/m
        arc(glow if i % 3 == 0 else glass, '8aa7a4', '7d9c9b', 2.4, DECK+.05, 2.4, eave, a, b)
        post(steel, STEEL, 2.4, a, .08, .07, DECK+.05, eave)
        arc(steel, 'b9bfbe', 'e4e7e6', 2.2, eave+.1, 4.45, eave, a, b)
        arc(steel, 'f0f2f1', 'f0f2f1', 4.45, eave, 4.6, eave+.34, a, b)
        for (q0, h0), (q1, h1) in zip(((4.6, .34), (3.9, .82), (2.2, 1.18)), ((3.9, .82), (2.2, 1.18), (.01, 1.32))):
            arc(steel, 'a9bbb7', 'b7c6c2', q0, eave+h0, q1, eave+h1, a, b)
        if i % 3 == 0:
            for (q0, h0), (q1, h1) in zip(((4.6, .36), (3.9, .84)), ((3.9, .84), (2.2, 1.2))):
                t = .09
                steel.face('f0f2f1', [pt(q0, a-t/q0, eave+h0), pt(q0, a+t/q0, eave+h0), pt(q1, a+t/q1, eave+h1), pt(q1, a-t/q1, eave+h1)])
    ring(glow, 'f0dfb4', 3.9, 4.1, eave-.03, eave+.04, 24)
    # Coin telescopes on the seaward and harbour sides.
    for a in (pi*.9, -pi*.35, pi*.2, -pi*.75):
        x, y, _ = pt(5.6, a, 0)
        solid(steel, 'c9d0d2', rect(x, y, .12, .12), DECK, DECK+1.2)
        solid(steel, 'dfe3e3', rect(x, y, .5, .26), DECK+1.2, DECK+1.46, bottom=True)


def hoop():
    """White box ring that climbs from the west end round to the north end."""
    n = 40
    start, sweep = pi*1.02, pi*1.6
    low, climb = RAIL+1.1, 4.8
    r0, r1, tall = 5.85, 6.9, .55
    at = lambda i: (start+sweep*i/n, low+climb*(i/n)**1.15)
    for i in range(n):
        (a, z0), (b, z1) = at(i), at(i+1)
        o = [pt(r1, a, z0), pt(r1, b, z1), pt(r1, b, z1+tall), pt(r1, a, z0+tall)]
        q = [pt(r0, a, z0), pt(r0, b, z1), pt(r0, b, z1+tall), pt(r0, a, z0+tall)]
        steel.face('e9ecea', o)
        steel.face('dfe3e1', q[::-1])
        steel.face('f6f7f5', [o[3], o[2], q[2], q[3]])
        steel.face('c3c9c8', [q[0], q[1], o[1], o[0]])
        for end, flip in ((0, 1), (n-1, -1)):
            if i == end:
                c, z = (a, z0) if end == 0 else (b, z1)
                cap = [pt(r0, c, z), pt(r1, c, z), pt(r1, c, z+tall), pt(r0, c, z+tall)]
                steel.face('e9ecea', cap[::flip])
    # Slender struts from the rim of the round roof up to the hoop.
    eave = DECK+3.75
    for k in range(9):
        a, z = at(2+k*4.4)
        w = .09
        base = [(4.3*cos(a)+dx, 4.3*sin(a)+dy, eave) for dx, dy in ((-w, -w), (w, -w), (w, w), (-w, w))]
        top = [(6.2*cos(a)+dx, 6.2*sin(a)+dy, z+.1) for dx, dy in ((-w, -w), (w, -w), (w, w), (-w, w))]
        for j in range(4):
            steel.face('e4e8e6', [base[j], base[(j+1) % 4], top[(j+1) % 4], top[j]])


def build():
    global steel, glass, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    steel = Finish('White steel frame and stone', .55, .12)
    glass = Finish('Green tinted glazing', .2, .3)
    glow = Finish('Hall and cafe glow', .4, .05, (.8, .6, .35))
    terrace()
    core()
    stair()
    drum()
    deck()
    hoop()
    for finish in (steel, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
