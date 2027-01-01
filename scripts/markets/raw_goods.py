# Trays of raw food for the markets, seen from straight above: every piece is a model, thrown into a tray of 50 x 37.5 cm by the physics of
# Blender, lit by an even sky. Writes NAME.png (colour with the shade between the pieces) and NAME.json (heights on a grid of 13 x 10).
import bpy, sys, math, random, json, os, mathutils
from mathutils import Vector, noise
W, D = .5, .375
out, names = sys.argv[1], sys.argv[2:]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; s.cycles.max_bounces = 3
    s.render.resolution_x, s.render.resolution_y = 512, 384; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .62
    l = bpy.data.lights.new('l', 'AREA'); l.energy = 6; l.size = .8; o = bpy.data.objects.new('l', l); o.location = (-.45, .5, 1.1); o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = W; o = bpy.data.objects.new('c', c); o.location = (0, 0, 2); s.collection.objects.link(o); s.camera = o
    return s
def mat(name, a, b, scale=8, rough=.5, grad=None, spots=None, stretch=(1, 1, 1), coat=0, bump=.15):
    # a, b: linear colours mixed by noise; grad: [(place along the piece 0..1, colour)]; spots: (colour, scale, size)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; p = N['Principled BSDF']; p.inputs['Roughness'].default_value = rough
    if coat: p.inputs['Coat Weight'].default_value = coat
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(tc.outputs['Object'], mp.inputs[0])
    info = N.new('ShaderNodeObjectInfo'); add = N.new('ShaderNodeVectorMath'); L.new(mp.outputs[0], add.inputs[0]); L.new(info.outputs['Location'], add.inputs[1])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; L.new(add.outputs[0], n.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1); L.new(n.outputs[0], r.inputs[0]); col = r.outputs[0]
    if grad:
        at = N.new('ShaderNodeAttribute'); at.attribute_name = 'run'; g = N.new('ShaderNodeValToRGB'); e = g.color_ramp.elements
        while len(e) < len(grad): e.new(.5)
        for i, (q, c) in enumerate(grad): e[i].position = q; e[i].color = (*c[:3], c[3] if len(c) > 3 else 1)
        L.new(at.outputs['Fac'], g.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(g.outputs[1], mx.inputs[0]); L.new(col, mx.inputs[6]); L.new(g.outputs[0], mx.inputs[7]); col = mx.outputs[2]
    if spots:
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = spots[1]; L.new(add.outputs[0], v.inputs['Vector']); q = N.new('ShaderNodeMath'); q.operation = 'LESS_THAN'; q.inputs[1].default_value = spots[2]; L.new(v.outputs[0], q.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(q.outputs[0], mx.inputs[0]); L.new(col, mx.inputs[6]); mx.inputs[7].default_value = (*spots[0], 1); col = mx.outputs[2]
    # every piece a little lighter or darker
    h = N.new('ShaderNodeHueSaturation'); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .78; mr.inputs[4].default_value = 1.18; L.new(info.outputs['Random'], mr.inputs[0]); L.new(mr.outputs[0], h.inputs['Value']); L.new(col, h.inputs['Color']); L.new(h.outputs[0], p.inputs['Base Color'])
    if bump: b_ = N.new('ShaderNodeBump'); b_.inputs[0].default_value = bump; b_.inputs[1].default_value = .004; L.new(n.outputs[0], b_.inputs['Height']); L.new(b_.outputs[0], p.inputs['Normal'])
    return m
def mesh(name, V, F, run, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); a = me.attributes.new('run', 'FLOAT', 'POINT'); a.data.foreach_set('value', run); me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return me
def lathe(name, prof, m, seg=20, wob=.04, bend=0, flat=1, ribs=0, rib=0, seed=0):
    # prof: [(along x, radius)]; bend: metres the middle is lifted sideways; flat: squeeze in z; ribs: folds round it
    V, F, R = [], [], []; x0, x1 = prof[0][0], prof[-1][0]
    for x, r in prof:
        t = (x - x0) / (x1 - x0)
        for j in range(seg):
            a = j / seg * 2 * math.pi; k = 1 + rib * math.cos(ribs * a); p = Vector((x, r * k * math.cos(a), r * k * math.sin(a) * flat)); q = 1 + wob * 2 * noise.noise(p * 22 + Vector((seed * 9.1, 0, 0)))
            V.append((p.x, p.y * q + bend * 4 * t * (1 - t), p.z * q)); R.append(t)
    n = len(prof)
    for i in range(n - 1):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    F.append(tuple(reversed(range(seg)))); F.append(tuple((n - 1) * seg + j for j in range(seg)))
    return mesh(name, V, F, R, m)
def ball(name, r, m, squash=1, dent=.0, seed=0, wob=.03, n=12):
    pr = []
    for i in range(n + 1):
        a = math.pi * i / n; x = -math.cos(a) * r * squash; q = math.sin(a) * r
        if dent: x -= -dent * r * math.exp(-(q / r / .22) ** 2) if x < 0 else dent * r * math.exp(-(q / r / .22) ** 2)
        pr.append((x, max(q, .0006)))
    return lathe(name, pr, m, 22, wob, seed=seed)
def leaf(name, l, w, m, seed=0, curl=.35, wave=.02, stem=.25, n=14):
    V, F, R = [], [], []; rnd = random.Random(seed); ph = rnd.random() * 9
    for i in range(n + 1):
        t = i / n; ww = w * (.12 if t < stem else (.12 + .88 * math.sin(min(1, (t - stem) / (1 - stem) * 1.02) * math.pi * .93 + .1) ** .7)) if t < 1 else w * .05
        for j in range(7):
            s = j / 6 * 2 - 1; V.append((t * l - l / 2, s * ww / 2, curl * l * (t - .5) ** 2 + abs(s) * ww * .22 + wave * math.sin(t * 21 + s * 4 + ph) * abs(s))); R.append(t)
    for i in range(n):
        for j in range(6): F.append((i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j))
    me = mesh(name, V, F, R, m); return me
def curve(f, n): return [f(i / n) for i in range(n + 1)]
G = lambda *c: c
def kinds():
    K = {}
    def k(f): K[f.__name__] = f; return f
    # each returns: pieces (meshes), how many, height of the mound in the middle (m), colour under them, how they lie: 0 any way, 1 along x, 2 in rows across
    @k
    def apple():
        m = mat('m', G(.36, .012, .012), G(.50, .05, .02), 5, .28, grad=[(0, (.10, .07, .02, 1)), (.006, (.40, .27, .06, .7)), (.05, (.45, .10, .03, .3)), (.2, (.4, .02, .01, 0)), (.96, (.42, .05, .02, .1)), (1, (.40, .26, .06, .7))], spots=((.6, .42, .2), 260, .13), stretch=(.5, 3, 3), coat=.3); s = mat('s', G(.07, .035, .015), G(.1, .05, .02))
        return [ball('a%d' % i, .041 + i * .0015, m, .93, .26, i, n=20) for i in range(3)], 52, .05, (.1, .02, .015), 0
    @k
    def tangerine(): return [ball('t%d' % i, .031 + i * .001, mat('m', G(.78, .22, .004), G(.86, .32, .008), 6, .38, grad=[(0, (.15, .2, .03, 1)), (.008, (.4, .4, .04, .8)), (.022, (.8, .27, .01, 0)), (1, (.7, .2, .01, .4))], bump=.35), .82, .12, i) for i in range(3)], 100, .05, (.22, .06, .005), 0
    @k
    def pear(): return [ball('p%d' % i, .052 + i * .002, mat('m', G(.55, .34, .10), G(.66, .45, .17), 9, .5, grad=[(0, (.28, .16, .06, .9)), (.14, (.5, .3, .1, 0)), (1, (.3, .18, .08, .7))], spots=((.38, .2, .07), 320, .2)), .92, .14, i) for i in range(3)], 32, .04, (.2, .12, .05), 0
    @k
    def persimmon(): return [ball('p%d' % i, .038, mat('m', G(.80, .17, .008), G(.86, .25, .014), 4, .25, grad=[(0, (.10, .10, .03, 1)), (.03, (.22, .16, .05, .9)), (.06, (.8, .2, .01, 0)), (1, (.6, .12, .01, .5))], coat=.3), .7, .12, i) for i in range(2)], 64, .05, (.2, .05, .01), 0
    @k
    def onion(): return [ball('o%d' % i, .038 + i * .003, mat('m', G(.52, .23, .055), G(.70, .40, .14), 16, .33, grad=[(0, (.32, .2, .1, 1)), (.12, (.6, .34, .1, .2)), (.9, (.5, .22, .06, .1)), (1, (.2, .12, .06, 1))], stretch=(.15, 4, 4), coat=.2), 1.02, -.18, i) for i in range(3)], 62, .05, (.16, .08, .03), 0
    @k
    def potato():
        m = mat('m', G(.42, .27, .11), G(.56, .39, .19), 14, .75, spots=((.16, .1, .05), 60, .1), bump=.5); return [lathe('p%d' % i, curve(lambda t: (-.05 + .1 * t, max(.001, .031 * math.sin(math.pi * t) ** .6)), 12), m, 18, .12, .006, seed=i + 3) for i in range(4)], 74, .05, (.12, .08, .04), 0
    @k
    def sweetpotato():
        m = mat('m', G(.27, .045, .055), G(.40, .10, .09), 14, .7, spots=((.12, .05, .04), 50, .12), bump=.5, stretch=(.6, 2, 2)); return [lathe('p%d' % i, curve(lambda t: (-.085 + .17 * t, max(.002, .027 * math.sin(math.pi * t) ** .8)), 14), m, 16, .14, .012, seed=i + 7) for i in range(4)], 44, .04, (.09, .03, .03), 3
    @k
    def garlic(): return [ball('g%d' % i, .026 + i * .002, mat('m', G(.68, .60, .50), G(.80, .74, .66), 12, .55, grad=[(0, (.5, .4, .28, 1)), (.1, (.7, .6, .5, .3)), (.6, (.55, .3, .36, .25)), (1, (.4, .32, .2, 1))], stretch=(.2, 4, 4)), .92, -.5, i, wob=.09) for i in range(3)], 130, .05, (.25, .2, .15), 0
    @k
    def carrot():
        m = mat('m', G(.74, .19, .012), G(.84, .29, .03), 20, .5, grad=[(0, (.17, .14, .04, 1)), (.012, (.45, .2, .03, .5)), (.05, (.8, .25, .02, 0)), (1, (.6, .2, .04, .4))], stretch=(3, .4, .4), bump=.4)
        return [lathe('c%d' % i, curve(lambda t: (-.085 + .175 * t, .001 if t > .999 else .022 * (1 - t) ** .42 * (1 if t > .02 else .7)), 14), m, 16, .06, .005, seed=i) for i in range(3)], 48, .035, (.2, .06, .01), 2
    @k
    def radish():
        m = mat('m', G(.80, .80, .73), G(.88, .88, .82), 9, .4, grad=[(0, (.22, .38, .08, 1)), (.12, (.34, .5, .16, .85)), (.38, (.7, .76, .5, .25)), (.5, (.8, .8, .7, 0)), (1, (.6, .52, .4, .4))])
        g = mat('l', G(.05, .17, .025), G(.12, .3, .05), 9, .5); return [lathe('r%d' % i, curve(lambda t: (-.14 + .28 * t, max(.002, .046 * min(1, (t * 9 + .4)) * (1 - max(0, t - .72) / .28 * .75) if t < .995 else .004)), 16), m, 20, .04, .006, seed=i) for i in range(2)], 12, .02, (.2, .22, .15), 2
    @k
    def cucumber():
        m = mat('m', G(.02, .085, .012), G(.055, .17, .025), 30, .42, grad=[(0, (.25, .33, .08, .7)), (.15, (.05, .14, .02, 0)), (1, (.3, .36, .1, .6))], stretch=(.25, 3, 3), spots=((.1, .2, .05), 200, .16), bump=.5)
        return [lathe('c%d' % i, curve(lambda t: (-.11 + .22 * t, max(.003, .0165 * math.sin(math.pi * min(.97, max(.03, t))) ** .28)), 14), m, 14, .05, .012, seed=i) for i in range(3)], 42, .03, (.02, .05, .01), 2
    @k
    def greenchilli():
        m = mat('m', G(.03, .15, .012), G(.07, .26, .025), 10, .2, grad=[(0, (.12, .26, .05, 1)), (.14, (.06, .2, .02, 0)), (1, (.05, .18, .02, 0))], coat=.4)
        return [lathe('c%d' % i, curve(lambda t: (-.055 + .11 * t, .0012 if t < .13 else max(.0008, .0078 * (1 - ((t - .13) / .87) ** 2.6))), 14), m, 10, .05, .012 + .006 * i, seed=i) for i in range(3)], 300, .045, (.02, .06, .01), 3
    @k
    def redchilli():
        m = mat('m', G(.28, .008, .008), G(.46, .022, .014), 12, .22, grad=[(0, (.3, .24, .08, 1)), (.13, (.3, .03, .01, 0)), (1, (.25, .01, .01, 0))], coat=.45)
        return [lathe('c%d' % i, curve(lambda t: (-.05 + .1 * t, .0012 if t < .13 else max(.0008, .0085 * (1 - ((t - .13) / .87) ** 2.6))), 14), m, 9, .28, .014 + .006 * i, .7, seed=i) for i in range(4)], 320, .05, (.1, .01, .008), 0
    @k
    def cabbage():
        m = mat('m', G(.36, .47, .12), G(.52, .62, .24), 10, .42, grad=[(0, (.86, .87, .76, 1)), (.38, (.80, .83, .62, .8)), (.62, (.36, .50, .14, .2)), (.86, (.16, .33, .05, .7)), (1, (.07, .22, .03, .9))], stretch=(.5, 2, 2), bump=.9)
        def head(seed):
            rnd = random.Random(seed); V, F, R = [], [], []
            for q in range(17): # leaves from the inside out
                a0 = q * 2.4 + rnd.random() * .4; k = .55 + .45 * q / 16; L = .29 * (.86 + .14 * k) * rnd.uniform(.94, 1.04); n = 18; c = 12; o = len(V); ph = rnd.random() * 9; half = .95 + .25 * rnd.random()
                for i in range(n + 1):
                    t = i / n; r = .068 * k * (math.sin(math.pi * (.10 + (.88 if q < 9 else .80) * t)) ** .6) * (1 + (.22 if q > 11 else .06) * max(0, t - .8) * 5)
                    for j in range(c + 1):
                        u = j / c * 2 - 1; a = a0 + u * half * (.55 + .5 * t); fr = max(0, abs(u) - .45) + max(0, t - .7) * 1.4
                        w = r * (1 + .10 * abs(u) + fr * .13 * math.sin(t * 34 + u * 11 + ph) + (.06 * math.exp(-(u / .16) ** 2) * (1 - t)))
                        V.append((t * L - .145, w * math.cos(a), w * math.sin(a) * .9)); R.append(min(1, t + .28 * abs(u) ** 2 * t + (0 if abs(u) > .14 else -.22 * (1 - t))))
                for i in range(n):
                    for j in range(c): F.append((o + i * (c + 1) + j, o + i * (c + 1) + j + 1, o + (i + 1) * (c + 1) + j + 1, o + (i + 1) * (c + 1) + j))
            return mesh('n', V, F, [max(0, x) for x in R], m)
        return [head(i) for i in range(3)], 6, .01, (.16, .22, .07), 2
    @k
    def scallion():
        m = mat('m', G(.035, .16, .035), G(.08, .27, .06), 10, .4, grad=[(0, (.55, .45, .3, 1)), (.02, (.85, .86, .78, 1)), (.27, (.80, .85, .68, 1)), (.42, (.3, .5, .16, .6)), (.6, (.06, .2, .04, 0)), (1, (.1, .24, .04, .2))])
        return [lathe('s%d' % i, curve(lambda t: (-.25 + .5 * t, .0085 * (1.1 if t < .05 else .85) * (1 - .35 * t)), 18), m, 8, .12, .01 * (i - 1), .7, seed=i) for i in range(4)], 95, .015, (.08, .14, .04), 1
    @k
    def spinach():
        m = mat('m', G(.018, .085, .010), G(.05, .19, .025), 16, .38, grad=[(0, (.36, .12, .12, 1)), (.06, (.3, .42, .12, .9)), (.35, (.1, .26, .05, .4)), (.5, (.04, .14, .02, 0)), (1, (.03, .12, .015, 0))], bump=.7)
        return [leaf('l%d' % i, .13 + .015 * i, .052 + .006 * i, m, i, .3 + .15 * i, .006) for i in range(5)], 260, .05, (.012, .045, .008), 0
    @k
    def lettuce():
        m = mat('m', G(.12, .32, .035), G(.26, .5, .08), 14, .4, grad=[(0, (.7, .75, .5, 1)), (.3, (.45, .6, .22, .6)), (.65, (.2, .4, .06, 0)), (.84, (.2, .13, .06, .5)), (1, (.2, .03, .04, .95))], bump=.8)
        return [leaf('l%d' % i, .15, .11 + .01 * i, m, i, .25 + .12 * i, .012, .12) for i in range(5)], 120, .05, (.06, .12, .02), 0
    @k
    def strawberry(): return [lathe('s%d' % i, curve(lambda t: (-.018 + .038 * t, max(.0008, .0165 * math.sin(math.pi * (.16 + .84 * t)) ** .7)), 12), mat('m', G(.50, .008, .010), G(.64, .03, .018), 6, .22, grad=[(0, (.06, .2, .03, 1)), (.13, (.1, .25, .04, 1)), (.2, (.6, .1, .05, .3)), (.4, (.5, .01, .01, 0)), (1, (.4, .01, .01, 0))], spots=((.75, .5, .15), 330, .2), coat=.5, bump=.3), 14, .05, seed=i) for i in range(3)], 190, .04, (.15, .01, .01), 0
    @k
    def mushroom():
        m = mat('m', G(.24, .13, .06), G(.38, .23, .12), 12, .7, grad=[(0, (.7, .6, .46, 1)), (.45, (.75, .66, .52, 1)), (.5, (.3, .17, .08, 0)), (1, (.17, .09, .04, .6))], bump=.6)
        return [lathe('m%d' % i, [(-.03, .007), (-.01, .008), (0, .009), (.001, .031), (.006, .034), (.013, .030), (.019, .018), (.022, .003)], m, 20, .08, seed=i) for i in range(3)], 105, .045, (.12, .08, .04), 0
    def fish(l, hgt, thick, a, b, belly, spots=None, n=22):
        m = mat('m', a, b, 22, .22, coat=.7, stretch=(.5, 5, 5), spots=spots, bump=.1); t_ = m.node_tree; V, F, R = [], [], []; S = 16
        for i in range(n + 1):
            t = i / n; body = math.sin(math.pi * min(1, .06 + t * .98)) ** .75 if t < .84 else 0; hh = hgt / 2 * max(body, .13 if t < .9 else .13 + (t - .9) * 7.5); th = thick / 2 * max(body, .10 if t < .86 else .05)
            for j in range(S): q = j / S * 2 * math.pi; V.append((t * l - l / 2, hh * math.cos(q), th * math.sin(q))); R.append(.5 - .5 * math.cos(q))
        for i in range(n):
            for j in range(S): F.append((i * S + j, i * S + (j + 1) % S, (i + 1) * S + (j + 1) % S, (i + 1) * S + j))
        F.append(tuple(reversed(range(S)))); F.append(tuple(n * S + j for j in range(S))); me = mesh('f', V, F, R, m)
        N, L = t_.nodes, t_.links; p = N['Principled BSDF']; src = p.inputs['Base Color'].links[0].from_socket; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'run'; g = N.new('ShaderNodeValToRGB'); g.color_ramp.elements[0].position = .42; g.color_ramp.elements[0].color = (1, 1, 1, 1); g.color_ramp.elements[1].position = .62; g.color_ramp.elements[1].color = (0, 0, 0, 1); L.new(at.outputs['Fac'], g.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(g.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[7]); mx.inputs[6].default_value = (*belly, 1); L.new(mx.outputs[2], p.inputs['Base Color'])
        # eye and gill as small balls set in the head
        return me
    @k
    def mackerel(): return [fish(.30, .068, .042, G(.015, .05, .075), G(.10, .22, .26), (.62, .66, .66), ((.008, .02, .03), 55, .22))], 13, .0, 'ice', 2
    @k
    def croaker(): return [fish(.20, .056, .034, G(.30, .27, .20), G(.52, .46, .32), (.72, .56, .22))], 24, .0, 'ice', 2
    @k
    def hairtail():
        m = mat('m', G(.56, .60, .64), G(.80, .83, .86), 18, .14, coat=.9, stretch=(.3, 4, 1), bump=.05); return [lathe('h', curve(lambda t: (-.235 + .47 * t, .031 * (1 - .15 * t)), 12), m, 16, .03, .012, .28)], 11, .0, 'ice', 1
    @k
    def squid():
        m = mat('m', G(.42, .17, .13), G(.66, .42, .34), 60, .25, coat=.8, spots=((.25, .05, .05), 300, .28), bump=.1)
        return [lathe('q', [(-.10, .001), (-.095, .012), (-.075, .034), (-.05, .030), (0, .029), (.045, .026), (.05, .013), (.062, .016), (.07, .012), (.12, .007), (.15, .001)], m, 18, .07, .008, .5, seed=2)], 20, .0, 'ice', 2
    @k
    def clam(): return [ball('c%d' % i, .021 + .002 * i, mat('m', G(.20, .16, .11), G(.56, .48, .36), 45, .4, stretch=(4, .5, .5), coat=.3, bump=.6), .55, 0, i) for i in range(3)], 230, .035, (.06, .05, .04), 0
    @k
    def shrimp():
        m = mat('m', G(.60, .33, .22), G(.76, .52, .38), 30, .3, stretch=(7, 1, 1), coat=.6); return [lathe('s%d' % i, curve(lambda t: (-.045 + .09 * t, .0098 * (1 - t) ** .35 + .0012), 12), m, 10, .05, .028, .8, seed=i) for i in range(2)], 170, .03, 'ice', 0
    @k
    def anchovy():
        m = mat('m', G(.42, .33, .20), G(.68, .60, .45), 40, .35, coat=.4, stretch=(1, 8, 8)); return [lathe('s%d' % i, curve(lambda t: (-.026 + .052 * t, .0042 * math.sin(math.pi * (.1 + .82 * t)) ** .6), 7), m, 6, .2, .006 * (i - 1), .5, seed=i) for i in range(4)], 900, .06, (.24, .18, .1), 0
    @k
    def pollack(): return [fish(.40, .062, .034, G(.50, .37, .19), G(.68, .55, .33), (.72, .60, .38))], 13, .01, (.2, .14, .07), 1
    @k
    def laver():
        m = mat('m', G(.008, .016, .012), G(.022, .04, .026), 40, .25, coat=.5, bump=.9); V, F, R = [], [], []
        for i in range(12):
            for j in range(12): V.append((i / 11 * .2 - .1, j / 11 * .2 - .1, .002 * noise.noise(Vector((i, j, 3)) * .6))); R.append(0)
        for i in range(11):
            for j in range(11): F.append((i * 12 + j, (i + 1) * 12 + j, (i + 1) * 12 + j + 1, i * 12 + j + 1))
        return [mesh('l', V, F, R, m)], 0, 0, (.01, .02, .012), 9
    @k
    def bean():
        return [ball('b%d' % i, .0078, mat('m%d' % i, *c, 8, .4), 1.25, 0, i, n=6) for i, c in enumerate([(G(.60, .44, .20), G(.72, .56, .30))] * 3)], 800, .05, (.5, .36, .17), 0
    @k
    def redbean(): return [ball('b%d' % i, .0078, mat('m%d' % i, G(.20, .02, .022), G(.30, .045, .035), 8, .35), 1.3, 0, i, n=6) for i in range(2)], 800, .05, (.1, .015, .015), 0
    @k
    def walnut(): return [ball('w%d' % i, .0185, mat('m', G(.36, .22, .11), G(.54, .37, .20), 38, .7, bump=1), 1.06, 0, i, .16, 14) for i in range(3)], 240, .05, (.2, .12, .06), 0
    @k
    def drychilli():
        m = mat('m', G(.17, .008, .006), G(.32, .018, .010), 26, .2, grad=[(0, (.34, .26, .12, 1)), (.13, (.2, .02, .01, 0)), (1, (.2, .01, .01, 0))], coat=.6, bump=.9)
        return [lathe('c%d' % i, curve(lambda t: (-.05 + .1 * t, .0012 if t < .13 else max(.0008, .0095 * (1 - ((t - .13) / .87) ** 2.2))), 16), m, 9, .5, .012 + .009 * i, .45, seed=i) for i in range(4)], 330, .055, (.1, .01, .008), 0
    @k
    def seaweed():
        m = mat('m', G(.006, .014, .008), G(.025, .045, .02), 30, .3, coat=.4, bump=1); return [leaf('l%d' % i, .20, .03, m, i, .5 + .3 * i, .016, .02) for i in range(5)], 330, .05, (.004, .01, .006), 0
    @k
    def sprout():
        m = mat('m', G(.74, .70, .52), G(.86, .84, .72), 20, .35, grad=[(0, (.70, .50, .08, 1)), (.10, (.74, .58, .12, 1)), (.16, (.85, .82, .66, 0)), (1, (.6, .5, .3, .5))], coat=.3)
        return [lathe('c%d' % i, curve(lambda t: (-.045 + .09 * t, .0052 * math.sin(math.pi * (t / .13)) ** .5 + .0005 if t < .125 else .0018), 24), m, 7, .1, .016 * (i - 1.2), seed=i) for i in range(4)], 700, .05, (.3, .28, .14), 0
    @k
    def jujube(): return [lathe('j%d' % i, curve(lambda t: (-.014 + .028 * t, max(.0006, .0098 * math.sin(math.pi * t) ** .55)), 8), mat('m', G(.14, .014, .010), G(.27, .04, .02), 12, .25, coat=.4, bump=.8), 10, .28, seed=i) for i in range(3)], 520, .05, (.06, .01, .01), 0
    @k
    def pork():
        m = mat('m', G(.58, .12, .11), G(.72, .26, .22), 14, .3, coat=.7, stretch=(1, 1, 1), bump=.1); N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; src = p.inputs['Base Color'].links[0].from_socket
        tc = N.new('ShaderNodeTexCoord'); wv = N.new('ShaderNodeTexWave'); wv.bands_direction = 'Y'; wv.inputs['Scale'].default_value = 9; wv.inputs['Distortion'].default_value = 2.2; wv.inputs['Detail Scale'].default_value = 3; L.new(tc.outputs['Object'], wv.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .52; r.color_ramp.elements[1].position = .62; L.new(wv.outputs[0], r.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(r.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[6]); mx.inputs[7].default_value = (.84, .70, .62, 1); L.new(mx.outputs[2], p.inputs['Base Color'])
        return [lathe('s%d' % i, [(-.09, .02), (-.088, .03), (-.03, .032), (.05, .031), (.09, .028), (.092, .015)], m, 24, .08, .004, .42, seed=i) for i in range(3)], 30, .0, (.6, .6, .58), 2
    @k
    def beef():
        m = mat('m', G(.34, .018, .018), G(.46, .045, .035), 9, .28, coat=.7, bump=.1); N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; src = p.inputs['Base Color'].links[0].from_socket
        tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 28; n1.inputs['Detail'].default_value = 3; n1.inputs['Distortion'].default_value = 1.4; L.new(tc.outputs['Object'], n1.inputs['Vector']); s = N.new('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = .5; L.new(n1.outputs[0], s.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; L.new(s.outputs[0], a.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .010; r.color_ramp.elements[1].position = .03; r.color_ramp.elements[0].color = (1, 1, 1, 1); r.color_ramp.elements[1].color = (0, 0, 0, 1); L.new(a.outputs[0], r.inputs[0])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(r.outputs[0], mx.inputs[0]); L.new(src, mx.inputs[6]); mx.inputs[7].default_value = (.80, .62, .52, 1); L.new(mx.outputs[2], p.inputs['Base Color'])
        return [lathe('s%d' % i, [(-.075, .02), (-.07, .042), (0, .05), (.06, .046), (.078, .02)], m, 24, .16, .01, .3, seed=i + 4) for i in range(3)], 20, .0, (.6, .6, .58), 2
    return K
def passive(o, shape='MESH'):
    bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(type='PASSIVE'); o.rigid_body.collision_shape = shape; o.rigid_body.friction = .8; o.rigid_body.collision_margin = .0005; o.rigid_body.use_margin = True
def make(name):
    s = reset(); rnd = random.Random(name); pieces, count, mound, under, lie = kinds()[name](); link = s.collection.objects.link
    bpy.ops.rigidbody.world_add(); s.rigidbody_world.substeps_per_frame = 8; s.rigidbody_world.solver_iterations = 12; s.rigidbody_world.point_cache.frame_end = 200
    # the floor of the tray with a mound in the middle, and walls nobody sees
    V, F, R = [], [], []; nx, ny = 40, 30
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = (i / nx - .5) * (W + .02), (j / ny - .5) * (D + .02); V.append((x, y, mound * max(0, 1 - (2 * x / W) ** 2) * max(0, 1 - (2 * y / D) ** 2) + (.004 * noise.noise(Vector((x, y, 0)) * 60) if under == 'ice' else 0))); R.append(0)
    for i in range(nx):
        for j in range(ny): a = i * (ny + 1) + j; F.append((a, a + ny + 1, a + ny + 2, a + 1))
    um = mat('u', *((G(.55, .62, .68), G(.86, .90, .93)) if under == 'ice' else (under, tuple(v * 1.4 for v in under))), 90 if under == 'ice' else 30, .3, bump=1 if under == 'ice' else .2); fl = bpy.data.objects.new('floor', mesh('floor', V, F, R, um)); link(fl); passive(fl)
    for x, y, sx, sy in [(W / 2 + .02, 0, .04, D + .1), (-W / 2 - .02, 0, .04, D + .1), (0, D / 2 + .02, W + .1, .04), (0, -D / 2 - .02, W + .1, .04)]:
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, .6)); o = bpy.context.object; o.scale = (sx, sy, 1.6); bpy.ops.object.transform_apply(scale=True, location=False); passive(o, 'BOX'); o.hide_render = True
    if under == 'ice': # crushed ice between the fish
        ice = mat('i', G(.72, .80, .86), G(.92, .95, .97), 20, .15, coat=.5); im = [ball('i%d' % i, .008 + .003 * i, ice, .8, 0, i, .5, 5) for i in range(3)]
        for i in range(240): o = bpy.data.objects.new('ice', rnd.choice(im)); o.location = (rnd.uniform(-.5, .5) * W, rnd.uniform(-.5, .5) * D, rnd.uniform(.001, .008)); o.rotation_euler = [rnd.random() * 6 for _ in range(3)]; link(o)
    if lie == 9: # bundles of dried laver: stacks in two rows
        z = 0
        for i in range(26):
            for cx in (-.125, .125):
                o = bpy.data.objects.new('l', pieces[0]); o.location = (cx + rnd.uniform(-.006, .006), rnd.uniform(-.02, .02), .004 + i * .0016); o.rotation_euler = (0, 0, rnd.uniform(-.05, .05)); o.scale = (1.15, 1.62, 1); link(o)
        band = mat('b', G(.7, .62, .5), G(.8, .72, .6))
        for cx in (-.125, .125): bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, 0, .024)); o = bpy.context.object; o.scale = (.245, .028, .05); o.data.materials.append(band)
    size = max(max(v.co.length for v in p.vertices) for p in pieces); objs = []; layer = max(1, int(W * D / max(.0006, (size * 1.5) ** 2 * (.5 if lie else 1))))
    for i in range(count):
        o = bpy.data.objects.new('p', pieces[i % len(pieces)]); z = mound + .03 + (i // layer) * (size * (.5 if lie else 1.1)) + rnd.random() * .01
        half = (max(0, W / 2 - size), max(0, D / 2 - size)); o.location = (rnd.uniform(-1, 1) * (half[0] if lie != 2 else W / 2 - .04), rnd.uniform(-1, 1) * (half[1] if lie not in (1,) else D / 2 - .03), z)
        o.rotation_euler = {0: (rnd.random() * 6.3, rnd.random() * 6.3, rnd.random() * 6.3), 1: (rnd.uniform(-.2, .2), rnd.uniform(-.05, .05), rnd.uniform(-.05, .05) + (math.pi if rnd.random() < .0 else 0)), 2: (rnd.uniform(-.2, .2), 0, math.pi / 2 + rnd.uniform(-.12, .12)), 3: (rnd.random(), rnd.uniform(-.1, .1), rnd.uniform(-.8, .8))}[lie]
        if lie == 2 and count < 60: o.location.x = ((i * .618) % 1 - .5) * (W - .09); o.location.y = rnd.uniform(-1, 1) * max(0, D / 2 - size)
        link(o); objs.append(o)
    if objs:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]; bpy.ops.rigidbody.objects_add(type='ACTIVE')
        for o in objs: r = o.rigid_body; r.collision_shape = 'CONVEX_HULL'; r.mass = .1; r.friction = .75; r.restitution = 0; r.linear_damping = .2; r.angular_damping = .6; r.use_margin = True; r.collision_margin = .0003
        for f in range(1, 111 if count < 400 else 81): s.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); H = []
    for j in range(13):
        row = []
        for i in range(17):
            zs = []
            for a in (-.012, 0, .012):
                for b in (-.012, 0, .012):
                    x = max(-.248, min(.248, (i / 16 - .5) * W + a)); y = max(-.186, min(.186, (.5 - j / 12) * D + b)); hit = s.ray_cast(dg, Vector((x, y, 1.5)), Vector((0, 0, -1))); zs.append(hit[1].z if hit[0] and not hit[4].hide_render else 0)
            row.append(round(sum(zs) / 9, 4))
        H.append(row)
    s.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True); json.dump(H, open(os.path.join(out, name + '.json'), 'w'))
    print('done', name, len(objs), max(map(max, H)))
if names == ['list']: reset(); print(' '.join(kinds()))
for n in names if names != ['list'] else []: make(n)
