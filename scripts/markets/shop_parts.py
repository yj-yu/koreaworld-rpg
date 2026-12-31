# Things of a market shop seen from the front, modelled and rendered: crates, cartons, foam boxes, sacks, net bags, shutters, slats, a scale.
# Grey ones take their colour from the vertices. Writes NAME.png with clear parts left clear.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); A = sys.argv; out, names = A[1], A[2:]; sys.argv = ['goods.py', out, 'list']
from raw_goods import *; out, names = A[1], A[2:]
def front(w, h):
    s = reset(); s.render.film_transparent = True; c = s.camera; c.data.ortho_scale = max(w, h * 4 / 3); s.render.resolution_x, s.render.resolution_y = 512, 384; s.render.pixel_aspect_x = 1
    # the picture is squeezed to 4 : 3 when the thing is not
    k = (w / h) / (4 / 3); s.render.resolution_x = round(512 * max(1, k)); s.render.resolution_y = round(384 * max(1, 1 / k)); c.data.ortho_scale = max(w, h)
    c.location = (0, -3, h / 2); c.rotation_euler = (math.pi / 2, 0, 0); l = [o for o in s.objects if o.type == 'LIGHT'][0]; l.location = (-.8 * max(1, w), -1.6, h + 1.2); l.data.size = 1.6; l.data.energy = 22 * max(1, w * w / 2); l.rotation_euler = (Vector((0, 0, h / 2)) - l.location).to_track_quat('-Z', 'Y').to_euler(); return s
def cube(x, y, z, sx, sy, sz, m, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(scale=True, location=False); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    return o
def add(me, x=0, y=0, z=0, rot=(0, 0, 0)): o = bpy.data.objects.new('o', me); o.location = (x, y, z); o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def text(t, x, y, z, size, m, font): 
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.font = bpy.data.fonts.load(font); c.extrude = .0004; c.materials.append(m); o = bpy.data.objects.new('t', c); o.location = (x, y, z); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.scene.collection.objects.link(o); return o
grey = lambda: mat('g', G(.62, .62, .62), G(.74, .74, .74), 30, .45, spots=((.35, .33, .3), 40, .10), bump=.2)
def crate():
    s = front(.52, .3); m = grey()
    for z in (.012, .288): cube(0, 0, z, .52, .03, .024, m, .004)
    for i in range(6): cube(0, .006, .05 + i * .036, .5, .012, .016, m, .003)
    for x in (-.25, -.125, 0, .125, .25): cube(x, 0, .15, .02, .024, .28, m, .004)
    cube(0, 0, .262, .14, .028, .03, m, .004); cube(0, .2, .15, .5, .01, .29, mat('d', G(.05, .05, .05), G(.09, .09, .09)))
def carton():
    s = front(.45, .3); m = mat('c', G(.46, .29, .15), G(.54, .36, .20), 60, .85, stretch=(1, 1, 14), spots=((.30, .18, .09), 14, .12), bump=.1); cube(0, .1, .15, .45, .2, .3, m, .004); t = mat('t', G(.62, .50, .32), G(.68, .56, .38), 5, .25, coat=.6); cube(0, -.002, .273, .06, .004, .055, t)
    k = mat('k', G(.12, .22, .10), G(.14, .25, .12), 40, .8); cube(0, -.0015, .115, .30, .002, .006, k); cube(0, -.0015, .185, .30, .002, .006, k)
    for i in range(7): cube(-.12 + i * .04, -.0015, .15, .022, .002, .034 - .012 * (i % 3), k)
    cube(.0, -.003, .3, .44, .004, .004, mat('d', G(.1, .06, .03), G(.1, .06, .03)))
def foam():
    s = front(.56, .26); m = mat('f', G(.80, .82, .83), G(.88, .89, .90), 220, .7, bump=.5); cube(0, .1, .1, .54, .2, .2, m, .012); cube(0, .1, .228, .56, .22, .055, m, .010); cube(.12, -.002, .1, .16, .004, .08, mat('l', G(.75, .74, .68), G(.8, .8, .74), 50, .6)); k = mat('k', G(.03, .05, .2), G(.03, .05, .2))
    for i in range(4): cube(.12, -.005, .075 + i * .017, .12 - .03 * (i % 2), .002, .005, k)
def cloth(name, w, h, d, m, seed, neck=.35, puff=.10):
    pr = [(0, .4), (.02, .86), (.08, 1), (.3, 1.04), (.55, 1), (.75, .93), (.86, .72), (.92, neck), (.95, neck * .9), (1, neck * 1.7)]; V, F, R = [], [], []; S = 72; n = 60
    for i in range(n + 1):
        t = i / n; j = max(k for k in range(len(pr)) if pr[k][0] <= t); a = pr[j]; b = pr[min(j + 1, len(pr) - 1)]; q = 0 if b[0] == a[0] else (t - a[0]) / (b[0] - a[0]); r = a[1] + (b[1] - a[1]) * (q * q * (3 - 2 * q))
        for e in range(S): u = e / S * 2 * math.pi; p = Vector((math.cos(u) * 2, math.sin(u) * 2, t * 5 + seed)); f = 1 + puff * noise.noise(p * 1.1) + .05 * noise.noise(p * 3.3) + (.12 * math.sin(u * 11 + seed) * max(0, t - .7) * 2.5); V.append((math.cos(u) * w / 2 * r * f, math.sin(u) * d / 2 * r * f, t * h)); R.append(t)
    for i in range(n):
        for e in range(S): F.append((i * S + e, i * S + (e + 1) % S, (i + 1) * S + (e + 1) % S, (i + 1) * S + e))
    F.append(tuple(n * S + e for e in range(S))); return mesh(name, V, F, R, m)
def sack():
    s = front(.5, .78); m = mat('s', G(.70, .69, .64), G(.80, .79, .74), 40, .6, stretch=(3, 3, .4), bump=.3); add(cloth('s', .47, .76, .3, m, 3)); k = mat('k', G(.02, .12, .30), G(.03, .14, .34)); 
def netbag(kind='onion'):
    s = front(.42, .62); rnd = random.Random(4); pcs, *_ = kinds()[kind](); w = lambda t: .19 * (1 if t < .75 else 1 - (t - .75) * 2.6)
    for i in range(420):
        t = rnd.random() ** .9 * .84; a = rnd.random() * 2 * math.pi; r = w(t) * rnd.uniform(.78, .94); add(pcs[i % len(pcs)], r * math.cos(a), r * .7 * math.sin(a), .03 + t * .58, [rnd.random() * 6 for _ in range(3)])
    m = mat('n', G(.60, .05, .02), G(.70, .08, .03), 30, .4)
    for sg in (1, -1):
        for q in range(26):
            c = bpy.data.curves.new('n', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0011; sp = c.splines.new('POLY'); sp.points.add(40)
            for i in range(41): t = i / 40; a = q / 26 * 2 * math.pi + sg * t * 2.6; r = w(min(t, .97)) * 1.10 if t < .9 else .035; sp.points[i].co = (r * math.cos(a), r * .72 * math.sin(a), .005 + t * .6, 1)
            c.materials.append(m); add(c)
def shutter():
    s = front(3, 2.4); m = mat('s', G(.56, .57, .56), G(.66, .67, .66), 3, .35, stretch=(1, 1, 3), spots=((.30, .22, .15), 2.2, .10), bump=.05)
    for i in range(32): add(lathe('l', [(-1.5, .036), (1.5, .036)], m, 16, .004, seed=i), 0, 0, i * .076 + .02)
    cube(0, -.02, .04, 3, .05, .08, mat('b', G(.3, .3, .3), G(.4, .4, .4), 8, .4), .01); cube(0, -.05, .30, .16, .02, .05, mat('h', G(.1, .1, .1), G(.12, .12, .12)), .006)
def louvre():
    s = front(1.6, 1.2); m = mat('s', G(.66, .66, .66), G(.76, .76, .76), 4, .4, spots=((.45, .42, .38), 6, .12), bump=.05)
    for i in range(13): o = cube(0, 0, .05 + i * .095, 1.6, .016, .11, m); o.rotation_euler[0] = -.6
    for x in (-.78, .78): cube(x, -.05, .6, .05, .06, 1.2, m, .006)
    cube(0, .2, .6, 1.7, .01, 1.3, mat('d', G(.03, .03, .03), G(.05, .05, .05)))
def slats():
    s = front(1.6, 1.2); rnd = random.Random(3)
    for i in range(10): v = rnd.uniform(.8, 1.2); m = mat('w%d' % i, G(.085 * v, .034 * v, .018 * v), G(.15 * v, .066 * v, .034 * v), 26, .55, stretch=(.25, 1, 9), bump=.4); cube(0, 0, .06 + i * .12, 1.62, .03, .112, m, .006)
    cube(0, .03, .6, 1.7, .01, 1.3, mat('d', G(.01, .01, .01), G(.015, .012, .01)))
def awning():
    s = front(1.6, 1.2)
    for i in range(8): m = mat('a%d' % i, *((G(.05, .13, .36), G(.07, .17, .44)) if i % 2 else (G(.70, .69, .64), G(.80, .79, .74))), 7, .7, spots=((.4, .37, .3), 3, .08), bump=.2); cube(-.7 + i * .2, 0, .6, .2, .01, 1.2, m)
def tarp():
    s = front(1.6, 1.2); m = mat('t', G(.012, .05, .20), G(.02, .09, .32), 60, .3, coat=.3, bump=.3); V, F, R = [], [], []
    for i in range(81):
        for j in range(61): x, z = i / 50 - .8, j / 50; V.append((x, .04 * noise.noise(Vector((x * 3 + z * 1.4, z * 1.2, 2))) + .02 * noise.noise(Vector((x * 9 - z * 3, z * 4, 5))), z)); R.append(0)
    for i in range(80):
        for j in range(60): a = i * 61 + j; F.append((a, a + 61, a + 62, a + 1))
    add(mesh('t', V, F, R, m))
def bags():
    s = front(.4, .5); rnd = random.Random(2)
    for q in range(9): m = mat('b%d' % q, *[(G(.01, .01, .012), G(.03, .03, .035)), (G(.7, .7, .7), G(.8, .8, .8)), (G(.03, .10, .35), G(.05, .15, .45))][q % 3], 6, .2, coat=.6, bump=.4); add(cloth('b', .13, .44, .05, m, q * 3.7, .5, .4), -.13 + q * .032, .02 * (q % 3), .49, (math.pi, 0, rnd.uniform(-.3, .3)))
def scale():
    s = front(.36, .42); m = mat('m', G(.10, .30, .20), G(.13, .36, .24), 9, .35, coat=.3); st = mat('st', G(.55, .56, .56), G(.65, .66, .66), 20, .2); wh = mat('w', G(.85, .85, .8), G(.88, .88, .84)); k = mat('k', G(.02, .02, .02), G(.03, .03, .03))
    cube(0, 0, .14, .22, .16, .26, m, .03); cube(0, 0, .015, .27, .18, .03, m, .01); cube(0, 0, .30, .03, .03, .06, st); add(lathe('p', [(-.012, .15), (0, .165), (.012, .17)], st, 40, 0), 0, 0, .335, (0, -math.pi / 2, 0)); add(lathe('d', [(0, .092), (.012, .092)], wh, 48, 0), 0, -.082, .15, (0, 0, -math.pi / 2)); add(lathe('d', [(0, .098), (.008, .098)], st, 48, 0), 0, -.079, .15, (0, 0, -math.pi / 2))
    for i in range(40): a = i / 40 * 2 * math.pi; o = cube(math.sin(a) * .078, -.0965, .15 + math.cos(a) * .078, .0025, .002, .014 if i % 5 == 0 else .007, k); o.rotation_euler[1] = a
    o = cube(.02, -.098, .18, .004, .002, .08, mat('r', G(.6, .02, .02), G(.6, .02, .02))); o.rotation_euler[1] = .6
def cardn(t, sub, paper, ink):
    s = front(.26, .19); m = mat('p', *paper, 70, .85, stretch=(1, 1, 8), bump=.05); o = cube(0, 0, .09, .25, .003, .172, m); font = '/tmp/bl/pen.ttf'; k = mat('k', ink, ink, bump=0); text(sub, 0, -.004, .135, .058, k, font); a = text(t, 0, -.004, .062, .092, k, font); a.rotation_euler[1] = -.04
BR, WH, YE = (G(.50, .33, .18), G(.58, .40, .23)), (G(.80, .79, .74), G(.86, .85, .80)), (G(.80, .58, .05), G(.84, .64, .08)); BK, RD = G(.015, .015, .02), G(.50, .012, .012)
def card1(): cardn('3,000', '한 바구니', BR, BK)
def card2(): cardn('5,000', '국산', WH, RD)
def card3(): cardn('2,000', '한 봉지', YE, BK)
def card4(): cardn('10,000', '싱싱해요', BR, RD)
def plank(): # six dark boards with gaps, as the fascia of Gyeongdong's lane: grain, knots, screw heads
    s = front(1.6, 1.2); rnd = random.Random(8); k = mat('k', G(.05, .045, .04), G(.09, .08, .07), 9, .4)
    for i in range(6):
        v = rnd.uniform(.82, 1.2); m = mat('w%d' % i, G(.050 * v, .021 * v, .013 * v), G(.150 * v, .068 * v, .042 * v), 17, .6, stretch=(.16, 1, 7), spots=((.02, .009, .006), 5, .10), bump=.7); cube(0, 0, .1 + i * .2, 1.62, .04, .186, m, .007)
        for x in (-.72, -.12, .5): o = lathe('n', [(-.002, .006), (.002, .006)], k, 10, 0); add(o, x + .02 * i, -.021, .1 + i * .2 + .05, (0, 0, math.pi / 2)); add(o, x + .02 * i, -.021, .1 + i * .2 - .05, (0, 0, math.pi / 2))
    cube(0, .04, .6, 1.7, .01, 1.3, mat('d', G(.004, .003, .002), G(.006, .004, .003)))
def jalousie(): # broad glass louvres in aluminium, a post at the left
    s = front(1.1, 1.2); al = mat('a', G(.58, .59, .59), G(.70, .71, .71), 14, .35, spots=((.40, .38, .35), 9, .10), bump=.06); gl = mat('g', G(.24, .27, .30), G(.36, .39, .42), 2.4, .22, stretch=(1, 1, 3), coat=.4, bump=.04)
    for i in range(8): o = cube(.02, .03, .02 + i * .168, 1.1, .012, .19, gl); o.rotation_euler[0] = -.42; o = cube(.02, -.012, -.055 + i * .168, 1.1, .016, .014, al, .003)
    cube(-.52, -.04, .6, .06, .06, 1.25, al, .006); cube(.0, .16, .6, 1.3, .01, 1.4, mat('d', G(.10, .11, .12), G(.16, .17, .18)))
def door2(): door(1)
def door(other=0): # two sliding leaves of glass in aluminium with the shop dimly behind them
    s = front(2, 2.2); rnd = random.Random(12); al = mat('a', G(.50, .50, .49), G(.62, .62, .61), 9, .32, spots=((.34, .31, .28), 14, .12), bump=.05); l = bpy.data.lights.new('in', 'AREA'); l.energy = 26; l.size = 1.4; o = bpy.data.objects.new('in', l); o.location = (0, .55, 2.15); s.collection.objects.link(o)
    cube(0, 1.0, 1.1, 2.2, .02, 2.4, mat('w', G(.36, .37, .36), G(.52, .53, .51), 4, .8))
    sh = mat('s', G(.30, .31, .31), G(.38, .39, .39), 9, .4); C = [mat('c%d' % i, *c, 40, .8, stretch=(1, 1, 9)) for i, c in enumerate([(G(.42, .27, .14), G(.52, .35, .2)), (G(.62, .62, .58), G(.72, .72, .68)), (G(.44, .29, .15), G(.5, .33, .18)), (G(.10, .22, .12), G(.14, .30, .16)), (G(.55, .40, .10), G(.62, .47, .14))])]
    if other: # green crates and white sacks behind one leaf, a cold store and work clothes behind the other
        gr = mat('gr', G(.04, .26, .12), G(.06, .33, .16), 12, .4); wt = mat('wt', G(.70, .71, .70), G(.80, .81, .80), 5, .3)
        for i in range(3):
            for k in range(5 - i): z = .16 + k * .27; cube(-.78 + i * .3, .5 + .1 * i, z, .28, .4, .25, gr if (i + k) % 3 else C[0], .01); cube(-.78 + i * .3, .295 + .1 * i, z + .03, .2, .01, .05, mat('h%d%d' % (i, k), G(.02, .05, .03), G(.03, .07, .04)))
        for i in range(2): add(cloth('s%d' % i, .42, .6, .3, mat('s%d' % i, G(.66, .65, .60), G(.78, .77, .72), 40, .6, stretch=(3, 3, .4), bump=.3), 5 + i), -.72 + i * .44, .24, .02)
        cube(-.45, .9, 1.78, .5, .02, .34, mat('cal', G(.76, .76, .72), G(.82, .82, .78))); cube(-.45, .88, 1.9, .5, .01, .08, mat('cr', G(.05, .15, .4), G(.06, .18, .45)))
        cube(.62, .75, .95, .62, .5, 1.85, wt, .02); cube(.62, .49, 1.0, .012, .01, 1.7, mat('gap', G(.1, .1, .1), G(.12, .12, .12))); cube(.55, .47, 1.15, .02, .03, .34, al); cube(.62, .49, 1.72, .3, .01, .08, mat('bl', G(.05, .16, .4), G(.06, .2, .46)))
        for i, c in enumerate([(G(.42, .03, .05), G(.5, .05, .07)), (G(.10, .13, .2), G(.14, .17, .25))]): add(cloth('w%d' % i, .26, .85, .09, mat('w%d' % i, *c, 9, .7, bump=.5), i * 5 + 2, .6, .25), .16 + i * .2, .4, 1.98, (math.pi, 0, .2))
    else:
        for z in (.62, 1.12, 1.6):
            cube(-.35, .8, z, 1.25, .34, .03, sh); x = -.92
            while x < .2: w = rnd.uniform(.16, .34); h = rnd.uniform(.16, .38); cube(x + w / 2, .72, z + .015 + h / 2, w * .94, .26, h, rnd.choice(C), .008); x += w
        x = -.95
        while x < .95: w = rnd.uniform(.3, .46); cube(x + w / 2, .5, .18 + .16 * (rnd.random() < .5), w * .95, .34, .34, rnd.choice(C[:3]), .008); x += w
        for i, c in enumerate([(G(.02, .10, .38), G(.03, .14, .46)), (G(.03, .28, .10), G(.05, .36, .14)), (G(.03, .03, .035), G(.05, .05, .055))]): add(cloth('b', .2, .62, .1, mat('b%d' % i, *c, 6, .25, coat=.6, bump=.4), i * 3 + 1, .5, .4), .45 + i * .17, .45, 1.95, (math.pi, 0, .3))
    m = bpy.data.materials.new('glass'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); mx = n.nodes.new('ShaderNodeMixShader'); t = n.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.74, .80, .80, 1); d = n.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.62, .68, .70, 1)
    q = n.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 1.6; r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .42; r.color_ramp.elements[0].color = (.04, .04, .04, 1); r.color_ramp.elements[1].position = .72; r.color_ramp.elements[1].color = (.34, .34, .34, 1); n.links.new(q.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], mx.inputs[0]); n.links.new(t.outputs[0], mx.inputs[1]); n.links.new(d.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], o.inputs[0])
    cube(0, .02, 1.1, 2, .004, 2.2, m)
    for x, y in ((-.97, 0), (-.03, 0), (.03, -.04), (.97, -.04)): cube(x, y, 1.1, .055, .04, 2.2, al, .005)
    for z in (.05, .78, 2.16): cube(-.5, .003, z, .93, .04, .06 if z > .1 else .1, al, .005); cube(.5, -.037, z, .93, .04, .06 if z > .1 else .1, al, .005)
    cube(.09, -.07, 1.02, .02, .03, .2, al, .006); cube(-.62, -.004, 1.35, .22, .003, .3, mat('p', G(.80, .79, .74), G(.86, .85, .8), 20)); cube(-.62, -.007, 1.44, .16, .002, .05, mat('q', G(.55, .03, .05), G(.6, .04, .06)))
if __name__ == '__main__':
    for n in names:
        globals()[n](); s = bpy.context.scene; s.render.filepath = os.path.join(out, n + '.png'); s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True); print('done', n)
