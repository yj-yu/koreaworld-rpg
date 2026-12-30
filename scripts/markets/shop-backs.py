#!/usr/bin/env python3
"""What stands behind the counters of a market shop, and the food photographs on the counter fronts: modelled from code and rendered in Blender (Cycles), seen from
the front. Backs: 3.2 x 1.6 m, from the counter top (0.9 m) to under the sign (2.5 m), 512 x 256 dots. Photographs: 256 x 192 dots.
  python3 scripts/markets/shop-backs.py render OUT [name ...]     then scripts/markets/cooked-food.py pack OUT
Nothing is copied from a photograph; labels are plain colour fields without words. Shapes and sizes are estimates."""
import importlib.util, math, os, sys
spec = importlib.util.spec_from_file_location('cooked', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cooked-food.py')); C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
import bpy
from mathutils import Vector
u, mat, put, rbox, tube, coin, lump, R = C.u, C.mat, C.put, C.rbox, C.tube, C.coin, C.lump, C.R
BACKS, PHOTOS, BW, BH = {}, {}, 3.2, 1.6
def back(n):
    def keep(f): BACKS[n] = f; return f
    return keep
def flat(key, h, **o): return mat(key, [(.3, h), (.7, h)], 6, **{'rough': .5, 'bump': .03, **o})
STEEL = lambda: mat('steel', [(.3, 0x9a9ea0), (.7, 0xc4c7c8)], 5, rough=.32, metal=.85, bump=.03)
def box(m, x, y, z, w, d, h, r=.006, rot=(0, 0, 0)): return put(rbox(w, d, h, min(r, w / 2.2, d / 2.2, h / 2.2)), m, (x, y, z + h / 2), rot)   # x right, y away from the eye, z up; stands on z
def cyl(m, x, y, z, r, h, top=None, seg=24): return put(tube([(0, 0, 0), (0, 0, h)], lambda t: r + ((top or r) - r) * t, seg), m, (x, y, z))
def wall(m): box(m, 0, .62, -.5, 4, .04, 3, .001)
def tiles(key, h, s=.15):
    m = mat(key, [(.3, h), (.7, h)], 4, rough=.18, coat=.5, bump=0); g = flat('grout', 0x8d8a82, rough=.9); wall(g)
    for i in range(int(3.4 / s)):
        for j in range(int(2 / s)): box(m, -1.7 + (i + .5) * s, .594, -.1 + j * s, s - .006, .012, s - .006, .002)
def lamp(x, z, e=16, w=.9):
    box(flat('tubecase', 0xe8e8e4), x, .0, z, w, .1, .05); m = flat('tube', 0xffffff); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6; m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .96, .88, 1); box(m, x, 0, z - .02, w - .06, .035, .02, .008)
    l = bpy.data.lights.new('t', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = .15; l.energy = e * .5; l.color = (1, .95, .86); o = bpy.data.objects.new('t', l); o.location = (x, .0, z - .04); bpy.context.scene.collection.objects.link(o)
def fridge(x, w=.75, body=0xdfe2e2, tall=1.5, fill=None):
    b = flat('fr%x' % body, body, rough=.3, coat=.3); box(b, x, .42, -.4, w, .36, tall + .4 + .12, .01); dark = flat('frin', 0xb9c4c8, rough=.6); box(dark, x, .235, -.35, w - .09, .02, tall + .28, .002)
    for k in range(5):
        z = -.02 + k * .29; box(flat('frsh', 0xd8dadb), x, .16, z - .012, w - .1, .16, .01, .002)
        q = x - w / 2 + .08
        while q < x + w / 2 - .09:
            r = u(.026, .036); m = flat('bot' + str(R.randrange(9)), R.choice((0x2d7a3a, 0xc92a20, 0xe8a41c, 0x20519c, 0xf1f1ec, 0x6a3a1c, 0xd8d8d2, 0x8f1c28, 0x3fa08a)), rough=.2, coat=.6); h = u(.15, .22); cyl(m, q + r, .13, z, r, h * .72); cyl(m, q + r, .13, z + h * .72, r * .9, h * .2, r * .4); cyl(flat('cap', 0xf4f4f0), q + r, .13, z + h * .92, r * .42, .016); q += 2 * r + .006
    for e in (-1, 1): box(b, x + e * (w / 2 - .03), .05, -.4, .045, .03, tall + .5, .004)
def pots(x, z, r=.13, m=None): m = m or STEEL(); cyl(m, x, .3, z, r, r * 1.25, r * 1.01); cyl(m, x, .3, z + r * 1.25, r * 1.04, .012); cyl(m, x, .3, z + r * 1.29, r * 1.0, .02, r * .3); cyl(flat('knob', 0x161616), x, .3, z + r * 1.42, .015, .02)
def shelf(z, w=3.2, x=0, d=.34, m=None): box(m or STEEL(), x, .42, z - .02, w, d, .02, .003)
def carton(x, z, w, h, c, y=.4, d=.3):
    m = mat('ct%x' % c, [(.3, c), (.7, c)], 8, rough=.8, bump=.1); box(m, x, y, z, w, d, h, .004); box(flat('tape', 0xcbb489, rough=.4), x, y - d / 2 - .001, z, .05, .002, h, .0005); k = R.choice((0xc63324, 0x2d7a3a, 0xe7a11d, 0x2a4f8f)); box(flat('lb%x' % k, k), x + u(-.2, .2) * w, y - d / 2 - .002, z + h * u(.25, .4), w * u(.35, .6), .002, h * .4, .0005)
def paper(x, z, w, h, c=0xf6f3e8, y=.575): box(flat('pp%x' % c, c, rough=.8), x, y, z, w, .003, h, .0005, (0, u(-.03, .03), 0))
def tools(z, x0, x1):
    box(STEEL(), (x0 + x1) / 2, .57, z, x1 - x0, .02, .02, .004); x = x0 + .06
    while x < x1:
        h = u(.2, .34); put(tube([(0, 0, 0), (0, 0, -h)], .007, 8), STEEL(), (x, .55, z)); put(lump(u(.035, .055), .02, 1, (1, .25, 1), 3), STEEL(), (x, .55, z - h - .03)); x += u(.1, .16)

@back('kitchen')
def _():
    tiles('tile', 0xe9e7df); box(STEEL(), -.45, .3, 1.08, 1.9, .55, .34, .02); box(flat('hoodin', 0x3a3a3a), -.45, .01, 1.09, 1.8, .02, .04)
    for x in (-1.05, .1): cyl(STEEL(), x, .34, 1.42, .13, .4)
    box(STEEL(), 0, .34, -.3, 3.4, .5, .34, .01); 
    for x, r in ((-1.15, .17), (-.7, .2), (-.18, .15)): pots(x, .05, r)
    cyl(flat('wok', 0x1e1c1a, rough=.4, metal=.6), .25, .3, .04, .1, .1, .22); fridge(1.15, .7); tools(.82, -1.5, .45); paper(.62, .55, .2, .28); paper(.62, .9, .16, .12, 0xf3cf3a); lamp(.0, 1.5); lamp(1.1, 1.5, 9)
@back('kitchen-warm')
def _():
    w = mat('wood', [(.3, 0x8a5a2c), (.7, 0xb98247)], 5, rough=.55, bump=.2, bscale=60); wall(flat('under', 0x4a2f18))
    for i in range(22): box(w, -1.65 + i * .155, .59, -.4, .148, .03, 2.6, .004)
    shelf(.82, 2, -.6, .28, w); shelf(1.18, 2, -.6, .28, w)
    for z in (.82, 1.18):
        x = -1.5
        while x < .3: r = u(.05, .075); n = R.randrange(3, 7); m = flat('bw' + str(R.randrange(4)), R.choice((0xf2efe6, 0xcfd8d2, 0x31465e, 0xe6d6b4)), rough=.25, coat=.5); [cyl(m, x + r, .42, z + k * .022, r * .55, .05, r) for k in range(n)]; x += 2 * r + .03
    box(STEEL(), 0, .34, -.3, 3.4, .5, .34, .01); pots(-1.2, .04, .18); pots(-.75, .04, .14); box(flat('oven', 0x24262a, rough=.25, coat=.6), -.15, .3, .04, .62, .4, .38, .01); box(flat('ovgl', 0x54381e, rough=.1, coat=1), -.21, .095, .09, .42, .01, .26, .01); fridge(1.12, .74, 0x2e3236); box(flat('board', 0x1f2422, rough=.9), .55, .56, .55, .4, .02, .62); lamp(-.6, 1.5, 11); lamp(.9, 1.5, 9)
    for k in range(6): box(flat('chalk', 0xe6e2d2), .55 + u(-.03, .03), .548, .62 + k * .085, u(.18, .3), .002, .012, .0004)
@back('butcher')
def _():
    tiles('tile', 0xf0eeea, .2); box(STEEL(), 0, .5, 1.28, 3, .04, .04); r1 = mat('beef', [(.3, 0x7e1a18), (.52, 0xa8302a), (.66, 0xe0b8a8), (.8, 0xf0dcd0)], 11, rough=.35, coat=.4, bump=.2)
    for i in range(7): x = -1.4 + i * .27; put(tube([(0, 0, .0), (0, 0, .07)], .006, 8), STEEL(), (x, .47, 1.22)); put(lump(.11, .18, 1.4, (.85, .5, 2.1), 5, .02), r1, (x, .42, .99 + u(-.04, .02)), (0, 0, u(0, 3)))
    fridge(1.1, .8, 0xe6e8e8); box(STEEL(), -.5, .3, -.3, 2.2, .5, .33, .01); box(flat('slicer', 0xdadcdc, rough=.25, coat=.5), -.9, .28, .03, .42, .3, .2, .04); put(coin(.15, .012, 0, 40), STEEL(), (-.78, .16, .2), (math.pi / 2, 0, 0)); box(flat('scale', 0xe9e9e4), -.2, .25, .03, .32, .28, .1, .02); box(STEEL(), -.2, .25, .13, .34, .3, .012); paper(.45, .5, .26, .36, 0xc9242a); paper(.45, .2, .22, .22); l = lamp(-.6, 1.5, 11); lamp(.9, 1.5, 9)
@back('produce')
def _():
    wall(mat('paperw', [(.3, 0xcfdcd2), (.7, 0xe4ebe0)], 14, rough=.9)); 
    for z in (.0, .52, 1.02): shelf(z, 3.4, 0, .36, flat('ang', 0x6d7f78, rough=.5, metal=.4)) 
    for z, hh in ((-.4, .38), (0, .46), (.52, .44), (1.02, .4)):
        x = -1.65
        while x < 1.55:
            w = u(.3, .44); c = R.choice((0xc49a62, 0xb98c54, 0xe6e2d6, 0xd9b27a, 0xf1ede2, 0xe9d15a, 0xd65a3a)); n = 1 if R.random() < .3 else 2
            for k in range(n): carton(x + w / 2, z + k * hh * .46, w - .015, hh * .44, c)
            x += w
    lamp(-.7, 1.5, 12); lamp(.8, 1.5, 12)
@back('goods')
def _():
    wall(flat('wallw', 0xe6e1d4)); w = flat('wsh', 0xf0eee8)
    for z in (-.05, .3, .64, .98, 1.3):
        shelf(z, 3.4, 0, .3, w); x = -1.62
        while x < 1.55:
            k = R.random(); c = R.choice((0xc92a20, 0x20519c, 0xe8a41c, 0xf2efe6, 0x2d7a3a, 0xe58fa4, 0x7a4a9a, 0x3fa08a, 0xd9d5c8, 0x8c5a30)); m = flat('g%x' % c, c, rough=.3, coat=.4)
            if k < .35: r = u(.07, .1); [cyl(m, x + r, .4, z + j * .025, r * .6, .06, r) for j in range(R.randrange(3, 7))]; x += 2 * r + .02
            elif k < .6: r = u(.05, .08); pots(x + r, z, r, R.choice((m, STEEL()))); x += 2 * r + .03
            else: w2 = u(.12, .26); box(m, x + w2 / 2, .38, z, w2, .2, u(.14, .26)); x += w2 + .012
    lamp(-.7, 1.5, 12); lamp(.8, 1.5, 12)
@back('bedding')
def _():
    wall(flat('wallb', 0xe9e4da)); w = flat('wsh', 0xd9c7a4)
    for x in (-1.6, -.55, .5, 1.6): box(w, x, .42, -.4, .03, .36, 2.1)
    P = (0xe58fa4, 0xf3e3e6, 0x9cb7d6, 0xf4f1e8, 0xc9a7c8, 0xb8d0b0, 0xd9b88a, 0x8c3b4a, 0x4b5f8a, 0xe9d08a)
    for a, b in ((-1.6, -.55), (-.55, .5), (.5, 1.6)):
        for z in (-.35, .3, .92):
            shelf(z, b - a, (a + b) / 2, .36, w); y = z
            for k in range(5): h = u(.075, .12); c = R.choice(P); box(mat('q%x' % c, [(.35, c), (.6, c), (.7, 0xf7f3ea)], R.choice((18, 40)), rough=.95, bump=.5, bscale=50), (a + b) / 2 + u(-.02, .02), .36, y, b - a - .1, .3, h, h * .45); y += h * .97
    lamp(-.7, 1.5, 12); lamp(.8, 1.5, 12)
@back('fish')
def _():
    tiles('tileb', 0xbcd4de, .2); g = mat('glass', [(.3, 0x5fa7b8), (.7, 0x9fd4dc)], 3, rough=.05, coat=1, bump=.05); 
    for x in (-1.1, 0.02): box(flat('tank', 0x1f4f8f, rough=.3), x, .4, -.3, 1.06, .4, .28); box(g, x, .4, -.02, 1.02, .38, .5, .004); box(STEEL(), x, .4, .48, 1.06, .4, .03); [put(lump(.05, .05, 1, (2.4, .4, .9), 4), mat('fishb', [(.3, 0x38454a), (.7, 0x9aa6a6)], 9, rough=.25, coat=.6), (x + u(-.38, .38), .2, u(.04, .4)), (0, u(-.2, .2), 0)) for _ in range(6)]
    fridge(1.15, .72, 0xd6e2ea); shelf(.9, 2.1, -.55)
    for i in range(7): c = R.choice((0xf4f4f0, 0xe8e8e2, 0x3f7fc0)); m = flat('st%x' % c, c, rough=.8); box(m, -1.4 + i * .3, .4, .9, .28, .3, .17); box(m, -1.4 + i * .3, .4, 1.075, .28, .3, .17) if i % 3 else None
    lamp(-.6, 1.5, 12); lamp(.9, 1.5, 10)
@back('noodle-room')
def _():
    wall(flat('wn', 0xe8dcc0)); w = mat('wood2', [(.3, 0x9a6a38), (.7, 0xc4935a)], 5, rough=.5, bump=.15); box(w, 0, .59, -.4, 3.4, .03, .75, .003)
    for x in (-1.1, -.1, .9): box(w, x, .25, -.1, .72, .5, .035); box(flat('stool', 0x23304a), x - .2, .1, -.38, .26, .26, .05, .02); box(flat('stool', 0x23304a), x + .22, .1, -.38, .26, .26, .05, .02); cyl(flat('chop', 0xb42a20), x - .12, .35, -.065, .035, .1); cyl(STEEL(), x + .05, .36, -.065, .04, .09); cyl(flat('sauce', 0x3a1a10, coat=1), x + .18, .36, -.065, .028, .11)
    box(flat('mb', 0xfffdf2, rough=.7), -.5, .57, .55, 1.6, .02, .62)
    for i in range(6): box(flat('mk', 0x26221e), -1.1 + (i % 3) * .5 + .1, .556, .98 - (i // 3) * .26, .3, .002, .05, .0005); box(flat('mr', 0xc22418), -1.1 + (i % 3) * .5 + .1, .556, .89 - (i // 3) * .26, .17, .002, .04, .0005)
    box(flat('ac', 0xf1f1ee, rough=.35), 1.05, .45, 1.05, .8, .22, .27, .04); cyl(flat('clock', 0xf6f6f0), .6, .57, .95, .001, .001); put(coin(.12, .03, 0, 40), flat('clockf', 0xf8f6ee), (.62, .58, .85), (math.pi / 2, 0, 0)); lamp(-.7, 1.5, 9); lamp(.8, 1.5, 9)

def folds(m, f, w, h, nx=220, ny=60, thick=0):
    import bmesh
    bm = bmesh.new(); V = [[bm.verts.new(f(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx): bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); put(C.smooth(me), m, (0, 0, 0))
CLOTHS = {}
def cloth(n):
    def keep(f): CLOTHS[n] = f; return f
    return keep
@cloth('curtain')
def _():   # 0.42 x 2.1 m in truth, drawn seven times as wide so that it fills its cell; tied together a third above the foot
    def f(u, v):
        tie = math.exp(-((v - .42) / .11) ** 2); w = 1.28 * (1 - .52 * tie) * (.92 + .08 * math.sin(v * 5)); x = (2 * u - 1) * w - .35 * tie
        return (x, .22 * math.sin(u * 31 + 1.4 * math.sin(v * 3)) + .1 * math.sin(u * 73 + v * 4) + .25 * tie, .02 + 2.06 * v)
    folds(mat('tarpg', [(.3, 0x14482c), (.7, 0x1f6640)], 3, rough=.42, coat=.25, bump=.15, bscale=30), f, 0, 0); box(flat('tie', 0xe8e4d8), -.35, -.02, .87, 1.24, .5, .035)
@cloth('cover')
def _():   # a closed shop: tarpaulin from the canopy to the floor, tied with a cord
    def f(u, v): pull = math.exp(-((v - .36) / .05) ** 2); return ((2 * u - 1) * 1.5, (.05 + .05 * (1 - v)) * math.sin(u * 40 + 2.2 * math.sin(v * 2.4 + u * 6)) + .03 * math.sin(u * 97 + v * 5) + .07 * pull, 2.25 * v - .02)
    folds(mat('tarpd', [(.3, 0x2c2c22), (.7, 0x47463a)], 2.5, rough=.5, coat=.15, bump=.2, bscale=30), f, 0, 0); put(tube([(-1.6, -.05, .8), (-.5, -.08, .76), (.6, -.07, .79), (1.6, -.05, .82)], .011, 8), flat('cord', 0xc9c4b2), (0, 0, 0))

@cloth('quilts')
def _():   # folded quilts and blankets on top of each other, .8 x .6 m, drawn 3.5 times as large; every one is a cloth folded in three with a soft round fold to the front
    z = 0; K = [(0xe7a3b4, 0xf4dfe3), (0xf1ece0, 0xcbb38a), (0x7f9cc4, 0xdfe7f1), (0x8c3547, 0xd9a24a), (0xb7c9a6, 0xf3f0e2), (0xc3a2cc, 0xefe2f1), (0xdcc09a, 0xffffff)]
    for i, (a, b) in enumerate(K):
        m = mat('q%d' % i, [(.3, a), (.62, a), (.72, b)] if i % 2 else [(.2, a), (.8, a)], 9 if i % 2 else 4, rough=.85, bump=.5, bscale=14); w = 2.56 + u(-.12, .06); x0 = u(-.04, .04); h = u(.082, .1)
        for k in range(3):
            y = u(-.03, .03); wob = [u(0, 6) for _ in range(3)]
            def f(q, v, z=z, y=y, h=h, w=w, wob=wob, k=k):
                an = (v - .5) * math.pi; e = min(1, (1 - abs(2 * q - 1)) * 14) ** .5; x = (2 * q - 1) * w / 2; zz = h / 2 + h / 2 * math.sin(an) * (.35 + .65 * e) + .012 * math.sin(q * 9 + wob[0]) + .006 * math.sin(q * 26 + wob[1]); puff = .012 * abs(math.sin(q * 17 + wob[2])) if i % 2 == 0 else 0
                return (x0 + x, y - .12 * math.cos(an) * (.4 + .6 * e) - puff, z + zz)
            folds(m, f, 0, 0, 160, 20); z += h * .93
        if i in (0, 2, 5): box(mat('rib%d' % i, [(.3, 0xf6f0e4), (.7, 0xffffff)], 6, rough=.3, coat=.4), x0 + .5, -.09, z - 3 * h * .93 + .02, .05, .12, 3 * h * .9, .02)
@cloth('wares')
def _():   # kitchen ware on a stall board: basins, steel bowls, baskets, a kettle, boards. .8 x .6 m, drawn 3.5 times as large
    red, blue, pink, green = [mat('pl%d' % i, [(.3, c), (.7, c)], 4, rough=.3, coat=.5, bump=.02) for i, c in enumerate((0xb3261c, 0x2c62a8, 0xe08aa0, 0x3f9a6a))]; brass = mat('yangeun', [(.3, 0xb98a26), (.7, 0xe0b84a)], 5, rough=.25, metal=.8, bump=.03)
    def bowls(x, y, z, r0, n, m, h, step):
        for k in range(n): cyl(m, x, y, z + k * step, r0 * .62, h, r0); cyl(m, x, y, z + k * step + h - .012, r0 * 1.03, .02)
    bowls(-1.02, 0, 0, .33, 7, red, .3, .075); bowls(-.36, .05, 0, .27, 9, STEEL(), .2, .055); bowls(.98, .05, 0, .36, 5, blue, .34, .09); bowls(.32, .15, 0, .26, 6, brass, .24, .1)
    box(mat('board', [(.3, 0xb98650), (.7, 0xd9b078)], 7, rough=.6), -.66, .42, 0, .6, .05, 1.5, .02); box(green, .02, .45, 0, .5, .05, 1.35, .03); box(pink, .66, .45, 0, .5, .05, 1.55, .03)
    for x, m in ((-1.0, pink), (-.38, green), (.98, red)): z = {-1.0: .755, -.38: .645, .98: .705}[x]; cyl(m, x, .05, z, .2, .26, .26); cyl(flat('dark', 0x26221e), x, .05, z + .262, .22, .002); [cyl(flat('hdl' + str(k % 3), (0xf0efe8, 0x222222, 0xa86a34)[k % 3]), x - .13 + k * .065, .05, z + .2, .018, u(.4, .62)) for k in range(5)]
    pots(.32, .745, .2, STEEL())

def photo(n, food, colour, plate=0xf4f1ea, side=None):
    PHOTOS[n] = (food, colour, plate, side)
photo('photo-chicken', 'chicken-red', 0xf2c21c); photo('photo-croquette', 'croquette', 0xf6efe0); photo('photo-pancake', 'smalljeon', 0xfaf7ee, 0x2b2b2b); photo('photo-tteok', 'tteokbokki', 0x2a1d18, 0x1c1c1c)

def setup(light=.45):
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for x in list(c): c.remove(x)
    C.MATS.clear(); s = bpy.context.scene; w = s.world or bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, .97, .93, 1); b.inputs[1].default_value = light
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.threads_mode = 'FIXED'; s.render.threads = 1; return s
def eye(s, at, to, ortho=None, lens=50):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    else: c.lens = lens
if __name__ == '__main__':
    out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[3:] or [*BACKS, *CLOTHS, *PHOTOS]:
        R.seed(n); s = setup(.85 if n in BACKS else .7); s.render.filepath = os.path.abspath(f'{out}/{n}.png')
        if n in BACKS: BACKS[n](); eye(s, (0, -5.5, BH / 2 + .05), (0, .3, BH / 2 - .0), None, 62); s.render.resolution_x, s.render.resolution_y = 1024, 512
        elif n in CLOTHS:
            CLOTHS[n](); s.render.film_transparent = True; eye(s, (0, -8, 1.05), (0, 0, 1.05), 2.8)
            for at, e in (((-2.5, -3, 3.4), 160), ((2.8, -2.5, 1.5), 35)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = 1; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector((0, 0, 1)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
            s.render.resolution_x, s.render.resolution_y = 768, 576
        else:
            f, colour, plate, side = PHOTOS[n]; F = C.FOODS[f]; bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.data.materials.append(flat('cloth', colour, rough=.8)); p = flat('plate', side or plate, rough=.2, coat=.6); G = dict(F, round=True); F['make'](G)
            bpy.context.view_layer.update()
            for o in list(bpy.context.scene.collection.objects):
                if o.type == 'MESH' and o.name.startswith('p') and math.hypot(o.location.x / .19, o.location.y / .135) > 1: bpy.data.objects.remove(o)
                elif o.type == 'MESH' and o.name.startswith('p'): o.location.z += .02
            d = coin(.26, .016, 0, 60, 0, .2); put(d, p, (0, 0, .001), (0, 0, 0), (1, .75, 1))
            for at, e, z in (((-.7, .6, 1), 14, .5), ((.8, .2, .9), 5, .7)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e * .5; l.size = z; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
            eye(s, (.1, -.5, .46), (.0, -.005, .03), None, 50); s.render.resolution_x, s.render.resolution_y = 1024, 768
        bpy.ops.render.render(write_still=True); print(n, 'done', flush=True)
