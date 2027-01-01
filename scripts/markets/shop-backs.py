#!/usr/bin/env python3
"""What stands behind the counters of a market shop, and the food photographs on the counter fronts: modelled from code and rendered in Blender (Cycles), seen from
the front. Backs: 3.2 x 1.6 m, from the counter top (0.9 m) to under the sign (2.5 m), 512 x 256 dots. Photographs: 256 x 192 dots.
  python3 scripts/markets/shop-backs.py render OUT [name ...]     then scripts/markets/cooked-food.py pack OUT
Nothing is copied from a photograph; labels are plain colour fields without words. Shapes and sizes are estimates."""
import importlib.util, math, os, sys
spec = importlib.util.spec_from_file_location('cooked', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cooked-food.py')); C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
import bmesh, bpy
from mathutils import Vector, Euler, noise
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

# ---- a wall for each trade (sheet backs2)
def rack(zs, m, d=.3, x=0, w=3.4): [shelf(z, w, x, d, m) for z in zs]
def loft(rows, n=20, p=2.6):
    """a body along y: (y, half width, bottom, top) for each section, rounded above and flat below"""
    bm = bmesh.new(); R2 = []
    for y, w, lo, hi in rows: R2.append([bm.verts.new((math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)) * w, y, (lo + hi) / 2 + math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)) * (hi - lo) / 2)) for t in [k * 2 * math.pi / n for k in range(n)]])
    for A, B in zip(R2, R2[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(R2[0][::-1]); bm.faces.new(R2[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('lo'); bm.to_mesh(me); bm.free(); return C.smooth(me)
def shoe(x, y, z, c, side=False, high=0, lace=False):
    """one shoe, its toe to the eye and tipped down a little, or lying along the shelf"""
    m = mat('shoe%x' % c, [(.3, c), (.7, c)], 9, rough=.42, coat=.25, bump=.12, bscale=120); sole = flat('sole%d' % (c % 3), (0xe9e6de, 0x1c1b1a, 0xb98a56)[c % 3]); O = Vector((x, y, z)); E = Euler((0, 0, math.pi / 2)) if side else Euler((.3, 0, 0)); up = 0 if side else .035
    def on(me, m, at=(0, 0, 0), rot=(0, 0, 0)): q = Vector(at); q.rotate(E); r = Euler(rot).to_matrix(); return put(me, m, O + q + Vector((0, 0, up)), (E.to_matrix() @ r).to_euler())
    prof = [(.132, .02, .058), (.125, .031, .082), (.09, .036, .088), (.04, .034, .082), (0, .036, .073), (-.04, .042, .06), (-.08, .044, .05), (-.11, .037, .044), (-.13, .023, .037), (-.138, .008, .026)]
    on(loft([(a, w, .012, h) for a, w, h in prof]), m); on(loft([(a, w + .004, 0, .02) for a, w, h in prof], p=5), sole)
    if high: on(loft([(a, w, .05, .05 + .2) for a, w in ((.128, .02), (.12, .031), (.09, .037), (.05, .034), (.03, .02))]), m); on(loft([(a, w, .247, .252) for a, w in ((.12, .018), (.09, .031), (.05, .028), (.036, .014))]), flat('inside', 0x2a2320))
    else: on(loft([(a, w, .066, h) for a, w, h in ((.118, .017, .087), (.09, .028, .0915), (.05, .027, .0875), (.02, .02, .08), (.01, .008, .078))]), flat('inside', 0x2a2320))
    if lace and not high: [on(rbox(.036, .006, .005, .002), flat('lace', 0xf6f4ee), (0, -.008 - k * .014, .077 - k * .0045), (.3, 0, 0)) for k in range(4)]
@back('shoes')
def _():
    wall(mat('panel', [(.3, 0xcfc3ae), (.7, 0xe0d6c4)], 6, rough=.7)); w = mat('wsho', [(.3, 0xa87c4c), (.7, 0xc89b66)], 6, rough=.5, bump=.1); P = (0x1b1a1a, 0x5a3420, 0xf0eee8, 0x23355e, 0xb8475e, 0x8a8c90, 0xc8a878, 0x7a1f28, 0x3a3d42, 0xe8a7b4)
    for x in (-1.62, -.54, .54, 1.62): box(w, x, .43, -.4, .03, .34, 2.1)
    for j, z in enumerate((-.12, .19, .5, .81, 1.12)):
        shelf(z, 3.3, 0, .3, w)
        for q in (-1.08, 0, 1.08):
            side = (j + int(q * 2)) % 3 == 0; n = 3 if side else 5
            for i in range(n):
                c = R.choice(P); x = q - .5 + (i + .5) * 1.0 / n; hi = 1.1 if R.random() < .2 else 0
                if side: shoe(x, .33, z, c, True, hi, True); shoe(x + .015, .44, z, c, True, hi, True)
                else: lc = R.random() < .5; shoe(x - .049, .38, z, c, False, hi, lc); shoe(x + .049, .38, z, c, False, hi, lc)
    for i in range(8): c = R.choice((0xe9e4d8, 0xc98f4e, 0x2f4a74, 0xb5382e)); box(flat('sbox%x' % c, c, rough=.8), -1.42 + i * .4, .42, 1.4, .33, .22, .12); box(flat('slab', 0xf6f3ea), -1.42 + i * .4, .308, 1.43, .1, .002, .05, .0005)
    lamp(-.7, 1.53, 13); lamp(.8, 1.53, 13)
def crate(x, z, w, h, m, fruit, r, n=60, d=.36, y=.34):
    """an open crate tilted to the eye with a heap in it"""
    for k in range(3): box(m, x, y - d / 2, z + k * h / 3, w, .014, h / 3 - .012, .002)
    for e in (-1, 1): box(m, x + e * w / 2, y, z, .014, d, h, .002)
    box(m, x, y, z, w, d, .012, .002); mesh = [lump(r, .035, 1, (1, 1, .92), 3) for _ in range(3)]
    for i in range(n): a, b = u(-.5, .5), u(-.5, .5); put(R.choice(mesh), fruit, (x + a * (w - 2 * r), y + b * (d - 2 * r), z + h * .75 + (b + .5) * .11 + u(0, r * .5)), (u(0, 6), u(0, 6), 0))
WOODC = lambda: mat('crw', [(.3, 0xb88950), (.7, 0xd9b27c)], 6, rough=.75, bump=.2, bscale=50)
@back('fruit')
def _():
    wall(flat('wfr', 0xd9e2cf)); st = flat('ang2', 0x5d6b64, rough=.5, metal=.4); F = [mat('fr%d' % i, c, 7, rough=.32, coat=.35, bump=.05) for i, c in enumerate(([(.35, 0xa81c1a), (.6, 0xc4362a), (.8, 0xe0a04a)], [(.3, 0xe07a14), (.7, 0xf09a2a)], [(.3, 0xc9a65a), (.7, 0xdcbf7c)], [(.3, 0xd9601a), (.7, 0xe8832c)], [(.3, 0x6f9a34), (.7, 0x9abf52)], [(.3, 0xd8c02a), (.7, 0xefdc5a)]))]
    rack((-.06, .47, 1.0), st, .4)
    for j, z in enumerate((-.06, .47, 1.0)):
        for i in range(6): k = (i // 2 + j * 2) % 6; crate(-1.38 + i * .555, z, .52, .17, WOODC() if (i + j) % 3 else flat('crg', 0x2f7a4a, rough=.45), F[k], (.043, .034, .05, .04, .045, .05)[k], (42, 64, 32, 46, 40, 32)[k])
    for i in range(5): x = -1.3 + i * .66; box(flat('tagw', 0xfbf6e0), x, .15, .47 + .02 - .53 * (i % 2), .14, .003, .09, .001); box(flat('tagr', 0xc4261c), x, .147, .47 + .05 - .53 * (i % 2), .09, .003, .02, .0005)
    lamp(-.7, 1.53, 15); lamp(.8, 1.53, 15)
def leaf(x, z, w, h, c, y=.3):
    """a bundle of leaves standing in the cold case, tied"""
    m = mat('lf%x' % c, [(.3, c), (.6, c), (.8, 0xb8cf74)], 9, rough=.5, coat=.2, bump=.5, bscale=40)
    for i in range(9): a = (i / 8 - .5); put(lump(.05, .28, 2.2, (.55 * w / .16, .3, h / .1), 4), m, (x + a * w, y + u(-.03, .03), z + h * u(.48, .6)), (0, a * .5, u(0, 3)))
    box(flat('band%d' % R.randrange(3), R.choice((0xc4261c, 0x2a5aa8, 0xf0efe8))), x, y - .05, z + h * .3, w * .8, .06, .018, .004)
def tray(x, z, w, c, r, n, y=.3):
    box(flat('foamt', 0xf4f4f0), x, y, z, w, .22, .03, .006); m = mat('tr%x' % c, [(.3, c), (.7, c)], 9, rough=.35, coat=.7, bump=.08); mesh = [lump(r, .12, 1.2, (1, 1, .9), 3) for _ in range(3)]
    for i in range(n): put(R.choice(mesh), m, (x + u(-.42, .42) * w, y + u(-.08, .08), z + .035 + u(0, r)), (u(0, 6), u(0, 6), 0))
def coldcase(x, w, decks):
    """an open cold case with lit shelves"""
    b = flat('ccb', 0xe6eaea, rough=.3, coat=.4); i = flat('cci', 0xcfdadd, rough=.5); box(i, x, .56, -.4, w, .03, 1.95, .002); [box(b, x + e * w / 2, .34, -.4, .05, .5, 1.98, .012) for e in (-1, 1)]; box(b, x, .3, 1.42, w + .05, .56, .16, .02); box(flat('ccs', 0x2a7a4c), x, .015, 1.45, w * .98, .004, .09, .001)
    for z in decks: box(flat('ccsh', 0xf1f3f3), x, .34, z - .018, w - .05, .4, .018, .003); box(flat('rail', 0xf5e9a8), x, .135, z - .04, w - .05, .006, .042, .001)
    l = flat('cct', 0xffffff); l.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 5; l.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (.95, 1, 1, 1); box(l, x, .08, 1.395, w - .1, .03, .018, .006)
    q = bpy.data.lights.new('t', 'AREA'); q.shape = 'RECTANGLE'; q.size = w; q.size_y = .1; q.energy = 9 * w; o = bpy.data.objects.new('t', q); o.location = (x, -.02, 1.36); o.rotation_euler = (.5, 0, 0); bpy.context.scene.collection.objects.link(o)
@back('greens')
def _():
    wall(flat('wgr', 0xd6ddd2)); decks = (-.02, .44, .92); coldcase(-.55, 2.05, decks); G = (0x2f6a24, 0x4b8a2e, 0x1f5220, 0x6d9c3a, 0x86ad4e)
    for z in decks[1:]:
        x = -1.44
        while x < .3: w = u(.17, .24); leaf(x + w / 2, z, w, u(.24, .33), R.choice(G)); x += w + .015
    for i, (c, r, n) in enumerate(((0xe9e0cc, .022, 34), (0xc4261c, .028, 18), (0xd97a1c, .03, 16), (0xe9e0cc, .02, 40), (0x2f6a24, .024, 26), (0xf0efe6, .034, 12))): tray(-1.36 + i * .325, -.02, .29, c, r, n); tray(-1.36 + i * .325, .15, .29, c, r, n)
    for i, c in enumerate((0x2f7a4a, 0x2f5fa0, 0x2f7a4a, 0xb5382e, 0x2f7a4a)):
        z = -.35 + i * .3; m = flat('pcr%x' % c, c, rough=.45); box(m, 1.12, .34, z, .82, .4, .285, .01); dk = flat('hole', 0x16241c)
        for a in range(8):
            for b in range(3): box(dk, .79 + a * .094, .138, z + .035 + b * .078, .062, .004, .05, .004)
    [put(lump(.045, .04, 1, (1, 1, .92), 3), mat('onion', [(.3, 0xb06a2a), (.7, 0xd9a05a)], 7, rough=.35, coat=.3), (.8 + (i % 8) * .09, .24 + (i // 8) * .1, 1.17 + u(0, .02))) for i in range(24)]
    lamp(1.1, 1.53, 9, .8); lamp(-.6, 1.6, 6)
def sack(w, d, h):
    """a filled packet: square, soft, a little uneven"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True); off = Vector((u(-99, 99), u(-99, 99), 0))
    for v in bm.verts:
        q = v.co * 2; t = (1 - abs(q.z) ** 3) ** .5; e = 1 + .07 * noise.fractal(q * 1.6 + off, 1., 2., 3); v.co = Vector((q.x * w / 2 * (.9 + .1 * t) * (1 - .06 * q.y * q.y), q.y * d / 2 * (.18 + .82 * t) * (1 - .3 * q.x * q.x) * e, q.z * h / 2))
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return C.smooth(me)
@back('dried')
def _():
    wall(mat('wdr', [(.3, 0xc9b48c), (.7, 0xdac9a4)], 5, rough=.7)); w = mat('wdw', [(.3, 0x7a5028), (.7, 0x9c6c3c)], 6, rough=.55, bump=.15); rack((-.1, .3, .68), w, .32); clear = [mat('bag%d' % i, c, 34, rough=.3, coat=.8, bump=.6, bscale=70) for i, c in enumerate(([(.35, 0x8a7a5c), (.5, 0xc4b48e), (.7, 0xe0d8c0)], [(.35, 0x5a3a20), (.6, 0x8c5e34)], [(.35, 0x7a1812), (.6, 0xa82a1c)], [(.35, 0xc9a25a), (.6, 0xe4cb92)], [(.35, 0xb8b0a0), (.6, 0xe6e0d2)]))]
    laver = mat('laver', [(.3, 0x0d1710), (.7, 0x1d2e1e)], 14, rough=.35, coat=.4, bump=.3)
    for j, z in enumerate((-.1, .3, .68)):
        x = -1.62
        while x < 1.5:
            if (j + int((x + 2) * 1.3)) % 3 == 0: # laver in packs of a hundred sheets, a paper band round each
                for k in range(3): box(laver, x + .14, .36, z + k * .085, .26, .2, .078, .004); box(flat('lband', R.choice((0xf2efe2, 0xd9b23a, 0xb5382e))), x + .14, .36, z + k * .085, .07, .204, .08, .002)
                x += .3
            else:
                c = R.choice(clear); ww = u(.2, .26); hh = u(.22, .29); put(sack(ww, .15, hh), c, (x + ww / 2, .36, z + hh / 2)); box(flat('blab%d' % R.randrange(4), R.choice((0xf6f0dc, 0xc4261c, 0x2a7a4c, 0xe8b32a))), x + ww / 2, .345, z + hh * .93, ww * .96, .05, hh * .2, .003); x += ww + .02
    put(tube([(-1.7, 0, 0), (1.7, 0, 0)], .012, 8), STEEL(), (0, .3, 1.46)); fish = mat('hwangtae', [(.3, 0xa97a36), (.6, 0xd0a45a), (.8, 0xe6cb90)], 12, rough=.55, bump=.6, bscale=60)
    for i in range(21): x = -1.52 + i * .152; put(tube([(0, 0, 0), (0, 0, -.1), (.004, 0, -.24), (0, 0, -.36), (0, 0, -.43)], lambda t: .012 + .05 * math.sin(min(1, t * 1.25) * math.pi) ** .8 if t < .8 else .02 + .03 * (t - .8) * 5, 12, flat=.5), fish, (x, .3 + u(-.02, .02), 1.44), (0, u(-.05, .05), u(-.7, .7)))
    lamp(-.7, 1.55, 15); lamp(.8, 1.55, 15)
@back('banchan')
def _():
    tiles('tilec', 0xe6ebe4, .16); decks = (.0, .34, .68, 1.02); coldcase(-.5, 2.15, decks); K = (0xb5301c, 0x3c6a24, 0x8a5a2c, 0xd9a24a, 0xe9dcb4, 0x1c1512, 0xc4501c, 0xa8bf5a)
    for z in decks:
        x = -1.5
        while x < .4:
            c = R.choice(K); m = mat('bc%x' % c, [(.3, c), (.6, c), (.8, 0xe8c890)], 30, rough=.3, coat=.8, bump=.5, bscale=60)
            for k in range(R.choice((2, 2, 3))): box(m, x + .085, .3, z + k * .072, .155, .2, .058, .012); box(flat('lid', 0xf2f5f5, rough=.15, coat=1), x + .085, .3, z + k * .072 + .056, .163, .21, .013, .004)
            x += .18
    for i, c in enumerate((0xa82a1c, 0x2f5fa0, 0xa82a1c)): cyl(flat('tub%x' % c, c, rough=.35, coat=.3), .95 + (i % 2) * .42, .34, -.3 + (i // 2) * .52, .19, .46, .21); cyl(flat('tubl', 0xf0efe8), .95 + (i % 2) * .42, .34, .16 + (i // 2) * .52, .215, .035)
    paper(1.28, .95, .34, .42, 0xf4d63a); [box(flat('mk2', 0x9c2018), 1.28, .57, 1.03 + k * .08, .22, .003, .025, .0005) for k in range(4)]; lamp(1.1, 1.55, 11, .8)
def garment(w, h):
    """a piece of clothing on a hanger seen from its side: a narrow shoulder, folds that open to the hem"""
    bm = bmesh.new(); f = [u(0, 6.3) for _ in range(3)]; n = 36; rows = []
    for j in range(14):
        t = j / 13; k = min(1, .35 + t * 3) * (.7 + .5 * t); rows.append([bm.verts.new((math.cos(a) * w * .5 * k * (1 + .28 * t * math.sin(6 * a + f[0]) + .16 * math.sin(3 * a + f[1] + t * 2)) + .008 * math.sin(t * 5 + f[2]), math.sin(a) * .2 * min(1, .5 + t * 4), -h * t - .012 * math.sin(4 * a + f[2]) * t)) for a in [q * 2 * math.pi / n for q in range(n)]])
    for A, B in zip(rows, rows[1:]):
        for q in range(n): bm.faces.new((A[q], A[(q + 1) % n], B[(q + 1) % n], B[q]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); return C.smooth(me)
@back('clothes')
def _():
    wall(flat('wcl', 0xe9e4dc)); w = flat('wsh2', 0xf4f1ea); P = (0x23355e, 0xb8475e, 0xf0eee8, 0x3a3d42, 0xc8a878, 0x6d8a5a, 0x7a1f28, 0x8fa9c8, 0xe3b9c0, 0x1c1b1c, 0xd9c08a)
    put(tube([(-1.6, 0, 0), (.45, 0, 0)], .014, 10), STEEL(), (0, .34, 1.36)); x = -1.54
    while x < .4: # clothes on hangers, seen from the side of the rail
        c = R.choice(P); h = u(.62, .9); m = mat('cl%x' % c, [(.3, c), (.7, c)], 5, rough=.9, bump=.5, bscale=16); put(garment(u(.05, .075), h), m, (x, .36, 1.31), (0, 0, u(-.25, .25))); put(tube([(0, 0, 0), (0, 0, .06)], .004, 6), STEEL(), (x, .34, 1.3)); x += u(.055, .085)
    for z in (-.1, .22, .54, .86, 1.18):
        shelf(z, 1.1, 1.08, .34, w)
        for q in (.75, 1.08, 1.41):
            y = z
            for k in range(R.randrange(3, 5)): c = R.choice(P); h = u(.04, .055); box(mat('cf%x' % c, [(.3, c), (.7, c)], 6, rough=.95, bump=.4, bscale=40), q + u(-.01, .01), .36, y, .29, .26, h, h * .42); y += h
    box(w, .52, .4, -.4, .03, .36, 2.1); shelf(.0, 2.1, -.56, .34, w); [box(flat('bx%x' % c, c, rough=.8), -1.4 + i * .36, .38, .0, .3, .26, .15) for i, c in enumerate((0xf0eee8, 0x8fa9c8, 0xf0eee8, 0xe3b9c0, 0xd9c08a, 0xf0eee8))]; lamp(-.7, 1.53, 13); lamp(1.0, 1.53, 11)
@back('office')
def _():
    wall(mat('wof', [(.3, 0xdedcd4), (.7, 0xece9e2)], 4, rough=.85)); g = flat('cab', 0x9aa3a8, rough=.4, metal=.3); box(g, -1.1, .4, -.4, .85, .36, 1.35, .01); [box(flat('gap', 0x3a4044), -1.1 + e * .2, .216, .1, .02, .01, .16, .003) for e in (-.3, .3)]; box(flat('gap', 0x3a4044), -1.1, .218, -.4, .008, .004, 1.33, .001)
    [box(flat('fold%x' % c, c, rough=.6), -1.44 + i * .075, .4, .95, .066, .26, .3) for i, c in enumerate((0x2a4f8f, 0x2a4f8f, 0xb5382e, 0x2f7a4a, 0x2a4f8f, 0xd9b23a, 0xf0eee8, 0x2f7a4a, 0x3a3d42, 0x2a4f8f))]
    [box(flat('po%x' % c, c, rough=.35, coat=.4), x, .575, z, w, .008, h, .001) or box(flat('po2%x' % d, d, rough=.4), x, .568, z + h * .12, w * .8, .004, h * .4, .001) for x, z, w, h, c, d in ((-.25, .5, .42, .6, 0xf3efe4, 0xc98a5a), (.28, .62, .42, .6, 0x24507e, 0xe9e4d4), (.78, .5, .36, .52, 0xf0c63a, 0x7a2a22))]
    box(flat('ac2', 0xf3f3f0, rough=.3), 1.15, .44, 1.14, .78, .24, .27, .04); box(flat('acs', 0x8a9094), 1.15, .315, 1.16, .66, .006, .035, .002); box(mat('desk', [(.3, 0xa87c4c), (.7, 0xc89b66)], 5, rough=.45), .55, .3, .05, 2.0, .5, .04); box(flat('scr', 0x17191c, rough=.2, coat=1), .35, .3, .16, .5, .03, .3, .006); cyl(flat('scrs', 0x2a2c30), .35, .32, .09, .02, .08); box(flat('prn', 0xe4e4de, rough=.4), 1.1, .32, .09, .46, .36, .24, .02); box(flat('prs', 0x34383c), 1.1, .135, .2, .36, .006, .05, .002)
    lamp(-.7, 1.53, 12); lamp(.8, 1.53, 12)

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

# ---- what lies on a stall, seen from above as the buyer sees it: .8 x .6 m, a picture without an edge
TOPS = {}
def top(n):
    def keep(f): TOPS[n] = f; return f
    return keep
def rows_of_shoes(P, boots, lace):
    box(mat('clo', [(.3, 0xd9d4c6), (.7, 0xeae6da)], 4, rough=.9, bump=.3, bscale=90), 0, 0, -.03, 1.4, 1.4, .03)
    for y in (.17, -.17):
        for i in range(4):
            c = R.choice(P); x = -.3 + i * .2; hi = 1 if y > 0 and R.random() < boots else 0; q = R.random() < lace
            for e in (-1, 1): shoe(x + e * .046, y + u(-.006, .006), 0, c, False, hi, q)
@top('shoes-a')
def _(): rows_of_shoes((0x1b1a1a, 0x5a3420, 0xc8a878, 0x7a1f28, 0xb8475e, 0xe8a7b4, 0xf0eee8), .15, .1)
@top('shoes-b')
def _(): R.seed(8); rows_of_shoes((0xf0eee8, 0x23355e, 0x8a8c90, 0x3a3d42, 0xc8a878, 0x7a1f28, 0x6d8a5a, 0x1b1a1a), 0, 1)
@top('folded')
def _():
    box(flat('clo2', 0xe3dccb), 0, 0, -.2, 1.4, 1.4, .03); P = [0x23355e, 0xb8475e, 0xe9e6de, 0x3a3d42, 0xc8a878, 0x6d8a5a, 0x7a1f28, 0x8fa9c8, 0xe3b9c0]; R.shuffle(P)
    for i in range(6):
        x, y = -.267 + (i % 3) * .267, .175 - (i // 3) * .35; z = -.17
        for k in range(4):
            c = P[i] if k == 3 else R.choice(P); m = mat('tee%x' % c, [(.3, c), (.7, c)], 5, rough=.95, bump=.6, bscale=22); f = [u(0, 6.3) for _ in range(3)]; w, d, h = .245, .32, .045
            def g(q, v, z=z, f=f, x=x, y=y): X, Y = 2 * q - 1, 2 * v - 1; e = max(0, (1 - abs(X) ** 7) * (1 - abs(Y) ** 9)) ** .5; return (x + X * w / 2 + .003 * math.sin(Y * 5 + f[0]), y + Y * d / 2 + .003 * math.sin(X * 6 + f[1]), z + h * e + .0035 * e * math.sin(X * 5 + Y * 7 + f[2]) + .002 * e * math.sin(Y * 23 + X * 4 + f[0]))
            folds(m, g, 0, 0, 60, 70); z += h * .93
        n = flat('neck', 0x2b2725, rough=.9); dk = mat('rib%x' % P[i], [(.3, C_dark(P[i])), (.7, C_dark(P[i]))], 9, rough=.95)
        put(coin(.043, .004, 0, 40, 0, .3), n, (x, y + .118, z + .004), (0, 0, 0), (1, .62, 1)); put(tube([(x + math.cos(a) * .046, y + .118 + math.sin(a) * .03, z + .006) for a in [k * 2 * math.pi / 30 for k in range(31)]], .0065, 8), dk, (0, 0, 0)); box(flat('lbl', 0xf4f2ec), x, y + .128, z + .007, .024, .012, .002, .0005)
@cloth('stacks')
def _():   # folded shirts and trousers in two piles seen from the front, .8 x .6 m, drawn 3.5 times as large
    P = [0x23355e, 0xb8475e, 0xe9e6de, 0x3a3d42, 0xc8a878, 0x6d8a5a, 0x7a1f28, 0x8fa9c8, 0xe3b9c0, 0x55606c]
    for sx, n in ((-.69, 11), (.69, 10)):
        z = 0
        for i in range(n):
            c = R.choice(P); m = mat('st%x' % c, [(.3, c), (.7, c)], 6, rough=.95, bump=.5, bscale=16); w = 1.26 + u(-.07, .05); x0 = sx + u(-.03, .03); h = u(.07, .085)
            for k in range(2):
                y = u(-.03, .03); wob = [u(0, 6) for _ in range(3)]
                def f(q, v, z=z, y=y, h=h, w=w, wob=wob, x0=x0): an = (v - .5) * math.pi; e = min(1, (1 - abs(2 * q - 1)) * 12) ** .5; return (x0 + (2 * q - 1) * w / 2, y - .1 * math.cos(an) * (.4 + .6 * e), z + h / 2 + h / 2 * math.sin(an) * (.35 + .65 * e) + .01 * math.sin(q * 7 + wob[0]) + .004 * math.sin(q * 22 + wob[1]))
                folds(m, f, 0, 0, 120, 16); z += h * .94
def C_dark(c): return int((c >> 16) * .72) << 16 | int((c >> 8 & 255) * .72) << 8 | int((c & 255) * .72)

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
    for n in sys.argv[3:] or [*BACKS, *CLOTHS, *TOPS, *PHOTOS]:
        R.seed(n); s = setup(.85 if n in BACKS else .7); s.render.filepath = os.path.abspath(f'{out}/{n}.png')
        if n in BACKS: BACKS[n](); eye(s, (0, -5.5, BH / 2 + .05), (0, .3, BH / 2 - .0), None, 62); s.render.resolution_x, s.render.resolution_y = 1024, 512
        elif n in TOPS:
            TOPS[n](); eye(s, (0, -.94, 1.77), (0, 0, .02), .8); s.render.resolution_x, s.render.resolution_y = 768, 576
            for at, e, z in (((-.8, .5, 1.6), 22, .6), ((.9, -.7, 1.5), 12, .8)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = z; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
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
