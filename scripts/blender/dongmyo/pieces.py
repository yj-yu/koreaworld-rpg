# The second-hand goods, antiques and stall furniture, modelled one by one. Metres, z up, the front looks to -y, every piece stands on z = 0.
import math, os, bpy, bmesh, numpy as np
from mathutils import Matrix, Vector, Euler
import pictures as pic
KIT = os.environ.get('KIT', '/tmp/kit'); R = np.random.default_rng(5); MATS = {}
# colour, roughness, metal, how much it is stained
LOOKS = dict(brass=('#b98a3c', .3, 1, .5), nickel=('#d8b04a', .28, 1, .35), copper=('#a8623e', .35, 1, .5), steel=('#b9bcc0', .28, 1, .25), iron=('#3a3836', .55, .7, .5), rust=('#6e4028', .9, .2, .7), black=('#16171a', .35, 0, .15), blackm=('#202124', .75, 0, .2), grey=('#7b7f84', .5, 0, .2), pale=('#d9d6cc', .45, 0, .25),
    white=('#ecebe6', .3, 0, .12), celadon=('#8fa88f', .12, 0, .22), moon=('#e9e6dc', .15, 0, .14), onggi=('#4a2a1a', .2, 0, .35), glaze=('#22324c', .15, 0, .25), wood=('#7a4a26', .45, 0, .45), dark=('#43261a', .35, 0, .4), lightwood=('#b98d58', .55, 0, .35), leather=('#5b3420', .5, 0, .5), red=('#a32522', .4, 0, .2), green=('#2f6b48', .4, 0, .25), blue=('#2c5a94', .4, 0, .2), sky=('#7fb0c9', .4, 0, .2), cream=('#d9c9a0', .4, 0, .3), yellow=('#d8a92e', .4, 0, .25), orange=('#c96a26', .4, 0, .2),
    glass=('#1d2a2c', .05, 0, .05), clear=('#bfd4d6', .06, 0, .05), stone=('#8b877e', .95, 0, .5), gold=('#c99a34', .22, 1, .3), jade=('#5f8f74', .15, 0, .3), olive=('#50533a', .8, 0, .4), paper=('#d9cfb4', .9, 0, .3), card=('#b08a5c', .95, 0, .35), felt=('#23304f', .95, 0, .15), felt2=('#6b1f28', .95, 0, .15), pink=('#d58a94', .45, 0, .2), plastic=('#c7382f', .35, 0, .15), tarp=('#2f5f9e', .6, 0, .3), rubber=('#1b1b1c', .9, 0, .2), rope=('#b9a274', .95, 0, .3))
def mat(k):
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    if k in LOOKS:
        c, rough, metal, stain = LOOKS[k]; c = pic.hexc(c) ** 2.2; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 14; n.inputs['Detail'].default_value = 6; q = t.nodes.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position = .32; q.color_ramp.elements[1].position = .62; q.color_ramp.elements[0].color = (*(c * (1 - stain)), 1); q.color_ramp.elements[1].color = (*c, 1)
        g = t.nodes.new('ShaderNodeTexCoord'); t.links.new(g.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs['Fac'], q.inputs['Fac']); t.links.new(q.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal * .85
        if k in ('wood', 'dark', 'lightwood'): z = t.nodes.new('ShaderNodeMapping'); z.inputs['Scale'].default_value = (1.2, 7, 7); t.links.new(g.outputs['Object'], z.inputs['Vector']); t.links.new(z.outputs['Vector'], n.inputs['Vector'])
    else: raise KeyError(k)
    MATS[k] = m; return m
def picture(name, make, rough=.6):
    """a drawn picture as a material; make() gives a PIL image or an array"""
    k = 'pic-' + name
    if k in MATS: return MATS[k]
    f = f'{KIT}/{k}.png'; a = make(); a.save(f) if hasattr(a, 'save') else pic.save(a, f); m = bpy.data.materials.new(k); m.use_nodes = True; t = m.node_tree; i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f); b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; t.links.new(i.outputs['Color'], b.inputs['Base Color']); MATS[k] = m; return m

class Piece:
    def __init__(P): P.bm = bmesh.new(); P.uv = P.bm.loops.layers.uv.new('pic'); P.mats = []; P.M = Matrix()
    def slot(P, m):
        m = mat(m) if isinstance(m, str) else m
        if m not in P.mats: P.mats.append(m)
        return P.mats.index(m)
    def at(P, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1): P.M = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4() @ Matrix.Scale(s, 4); return P
    def face(P, pts, m, uv=None, smooth=False):
        f = P.bm.faces.new([P.bm.verts.new(P.M @ Vector(p)) for p in pts]); f.material_index = P.slot(m); f.smooth = smooth
        if uv:
            for l, q in zip(f.loops, uv): l[P.uv].uv = q
        return f
    def grid(P, rows, m, close=True, smooth=True):
        """a skin over rows of points"""
        k = P.slot(m); V = [[P.bm.verts.new(P.M @ Vector(p)) for p in r] for r in rows]; n = len(V[0])
        for a, b in zip(V, V[1:]):
            for i in range(n if close else n - 1):
                j = (i + 1) % n; q = [a[i], a[j], b[j], b[i]]
                f = P.bm.faces.new(q); f.material_index = k; f.smooth = smooth
        return V
    def lathe(P, prof, m, seg=14, x=0, y=0, z=0, sx=1, sy=1, smooth=True):
        P.grid([[(x + max(r, .0004) * sx * math.cos(-t * math.tau / seg), y + max(r, .0004) * sy * math.sin(-t * math.tau / seg), z + h) for t in range(seg)] for r, h in prof[::-1]], m, smooth=smooth); return P
    def box(P, w, d, h, m, x=0, y=0, z=0, top=None, front=None, taper=1):
        a, b = w / 2, d / 2; c, e = a * taper, b * taper; U = [(0, 0), (1, 0), (1, 1), (0, 1)]
        V = [(x - a, y - b, z), (x + a, y - b, z), (x + a, y + b, z), (x - a, y + b, z), (x - c, y - e, z + h), (x + c, y - e, z + h), (x + c, y + e, z + h), (x - c, y + e, z + h)]
        for q, k in (((0, 1, 5, 4), front or m), ((1, 2, 6, 5), m), ((2, 3, 7, 6), m), ((3, 0, 4, 7), m), ((4, 5, 6, 7), top or m), ((3, 2, 1, 0), m)): P.face([V[i] for i in q], k, U)
        return P
    def tube(P, pts, r, m, seg=6, closed=False):
        pts = [Vector(p) for p in pts]; rows = []
        for i, p in enumerate(pts):
            a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]; t = (b - a).normalized(); u = t.cross(Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))).normalized(); v = t.cross(u); rr = r[i] if isinstance(r, (list, tuple)) else r; rows.append([p + (u * math.cos(k * math.tau / seg) + v * math.sin(k * math.tau / seg)) * rr for k in range(seg)])
        P.grid(rows, m); return P
    def ball(P, rx, ry, rz, m, x=0, y=0, z=0, seg=10, n=6): return P.lathe([(math.sin(i * math.pi / n), -math.cos(i * math.pi / n) * rz) for i in range(n + 1)], m, seg, x, y, z, rx, ry)
    def disc(P, r, m, x=0, y=0, z=0, front=True, seg=20, rim=None, d=.02):
        """a round face looking to -y with its thickness"""
        c = [(x + r * math.sin(t * math.tau / seg), z + r * math.cos(t * math.tau / seg)) for t in range(seg)]; P.face([(a, y, b) for a, b in c], m, [(.5 + (a - x) / r / 2, .5 + (b - z) / r / 2) for a, b in c][:]); P.grid([[(a, y, b) for a, b in c], [(a, y + d, b) for a, b in c]], rim or m); return P
    def made(P, name):
        [P.bm.faces.remove(f) for f in list(P.bm.faces) if all(v.co.z < .0015 for v in f.verts)]; P.bm.normal_update(); me = bpy.data.meshes.new(name); P.bm.to_mesh(me); P.bm.free(); [me.materials.append(m) for m in P.mats]; o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

MAKE = {}
def piece(size):
    def w(f): MAKE[f.__name__] = (f, size); return f
    return w
arc = lambda r, a, b, n, cx=0, cy=0: [(cx + r * math.cos(a + (b - a) * i / n), cy + r * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]
def dial(face='#efe8d2', roman=False, hand=(10, 9)):
    from PIL import Image, ImageDraw
    n = 256; im = Image.new('RGB', (n, n), face); d = ImageDraw.Draw(im); d.ellipse([6, 6, n - 6, n - 6], outline='#2a1d12', width=4)
    for h in range(12):
        a = (h + 1) * math.tau / 12; x, y = n / 2 + math.sin(a) * 96, n / 2 - math.cos(a) * 96; t = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][h] if roman else str(h + 1); pic.fit(im, (x - 17, y - 15, x + 17, y + 15), t, 'song', '#1b1512')
    for v, l, w in ((hand[0] / 12 + hand[1] / 720, 54, 9), (hand[1] / 60, 84, 6)): a = v * math.tau; d.line([(n / 2, n / 2), (n / 2 + math.sin(a) * l, n / 2 - math.cos(a) * l)], '#17120f', w)
    d.ellipse([n / 2 - 8, n / 2 - 8, n / 2 + 8, n / 2 + 8], '#7a5a24'); return im

# ---- brass, pottery, wood
@piece(.5)
def bell(P): P.lathe([(.075, 0), (.072, .012), (.055, .04), (.045, .09), (.034, .115), (.012, .125), (.0, .127)], 'brass'); P.tube([(-.02, 0, .12), (-.018, 0, .15), (.018, 0, .15), (.02, 0, .12)], .006, 'brass')
@piece(.8)
def kettle(P):
    P.lathe([(.085, 0), (.115, .02), (.122, .06), (.105, .115), (.06, .14), (.06, .146), (.03, .16), (.012, .163), (.016, .18), (0, .185)], 'nickel', 16); P.tube([(.1, 0, .06), (.15, 0, .09), (.17, 0, .15), (.195, 0, .165)], [.024, .018, .012, .012], 'nickel'); P.tube([(-.09, 0, .12), (-.1, 0, .2), (-.05, 0, .245), (.05, 0, .245), (.09, 0, .2), (.085, 0, .12)], .006, 'nickel', 5)
@piece(.6)
def bowls(P):
    for i in range(5): P.lathe([(.04, 0), (.07, .02), (.088, .05), (.092, .056), (.084, .052), (.03, .012)], 'brass', 16, R.normal(0, .004), R.normal(0, .004), i * .021)
@piece(.6)
def candle(P): P.lathe([(.055, 0), (.055, .01), (.02, .03), (.012, .06), (.02, .09), (.011, .13), (.018, .2), (.035, .215), (.035, .22), (.012, .222), (.012, .24)], 'brass', 12)
@piece(1)
def celadon(P): P.lathe([(.055, 0), (.06, .02), (.075, .1), (.115, .2), (.12, .255), (.09, .305), (.04, .325), (.035, .345), (.048, .355), (.03, .35)], 'celadon', 18)
@piece(1)
def moonjar(P): P.lathe([(.075, 0), (.1, .02), (.17, .11), (.185, .18), (.165, .26), (.1, .325), (.085, .33), (.09, .355), (.07, .35)], 'moon', 18)
@piece(1)
def bluevase(P):
    P.lathe([(.05, 0), (.075, .03), (.085, .1), (.06, .18), (.028, .23), (.026, .3), (.04, .325), (.02, .32)], 'white', 16)
    for a in range(5): t = a * 1.257; P.at(math.cos(t) * .078, math.sin(t) * .078, .1, rz=t + 1.57); P.lathe([(.022, 0), (0, .001)], 'glaze', 5, sy=.3)
    P.at()
@piece(1.1)
def onggi(P): P.lathe([(.12, 0), (.15, .05), (.2, .2), (.195, .33), (.15, .43), (.16, .455), (.165, .46), (.15, .49), (.06, .52), (.02, .525), (.03, .55), (0, .555)], 'onggi', 18)
@piece(1.6)
def chest(P):
    P.box(.82, .4, .04, 'dark', z=0).box(.78, .38, .5, 'wood', z=.04).box(.86, .43, .025, 'dark', z=.54); y = -.192
    for x in (-.3, 0, .3): P.box(.07, .006, .46, 'brass', x, y, .06)
    for x in (-.15, .15): P.box(.16, .006, .1, 'brass', x, y, .32); P.at(x, y - .008, .28); P.tube([(-.04, 0, .03), (-.03, -.006, -.01), (.03, -.006, -.01), (.04, 0, .03)], .005, 'brass', 5); P.at()
    P.box(.12, .008, .12, 'brass', 0, y - .002, .4)
@piece(1.2)
def smallchest(P):
    P.box(.36, .22, .34, 'dark')
    for k in range(3): P.box(.32, .008, .085, 'wood', 0, -.112, .025 + k * .105); [P.box(.03, .008, .03, 'brass', x, -.118, .05 + k * .105) for x in (-.08, .08)]
@piece(1)
def tray(P): P.lathe([(.12, 0), (.14, .12), (.16, .13), (.225, .135), (.23, .155), (.215, .15), (0, .145)], 'dark', 12)
@piece(1)
def millstone(P): P.lathe([(.2, 0), (.205, .07), (.19, .085), (.19, .09), (.2, .1), (.195, .17), (.05, .165), (.03, .13)], 'stone', 16); P.box(.03, .03, .1, 'wood', .17, 0, .16)
@piece(.7)
def mask(P):
    P.at(0, 0, .13, rx=-.25); P.grid([[(math.sin(t) * .095 * (1 - .28 * (v < 0) * v * v) * math.cos(v * 1.45), -.07 * math.cos(t) * math.cos(v * 1.45), .125 * math.sin(v * 1.45)) for t in np.linspace(-1.5, 1.5, 11)] for v in np.linspace(1, -1, 10)][::1], 'lightwood', False); P.lathe([(0, -.03), (.016, -.02), (.012, .03), (0, .04)], 'lightwood', 6, 0, -.075, 0, 1, 1.2)
    for s in (-1, 1): P.box(.045, .012, .007, 'black', s * .037, -.062, .03); P.box(.05, .012, .009, 'blackm', s * .037, -.06, .056)
    P.box(.06, .012, .02, 'felt2', 0, -.062, -.06); P.at()
@piece(.8)
def ox(P):
    P.ball(.075, .125, .07, 'gold', 0, .02, .115); P.ball(.045, .06, .045, 'gold', 0, -.12, .15); P.ball(.03, .03, .025, 'gold', 0, -.175, .135); P.ball(.05, .05, .055, 'gold', 0, -.06, .15)
    for x in (-.045, .045):
        for y in (-.06, .1): P.lathe([(.022, 0), (.018, .05), (.026, .1)], 'gold', 7, x, y)
    for s in (-1, 1): P.tube([(s * .025, -.12, .185), (s * .06, -.12, .2), (s * .065, -.13, .235)], [.012, .009, .003], 'gold')
    P.box(.17, .3, .018, 'dark')
@piece(.9)
def lantern(P):
    P.lathe([(.07, 0), (.075, .01), (.075, .045), (.03, .06)], 'red', 12); P.lathe([(.035, .06), (.055, .1), (.05, .16), (.03, .19)], 'clear', 12); P.lathe([(.04, .19), (.042, .21), (.02, .235), (.022, .25), (0, .255)], 'red', 10); [P.tube([(s * .065, 0, .03), (s * .072, 0, .12), (s * .03, 0, .215)], .006, 'red', 5) for s in (-1, 1)]; P.tube([(-.07, 0, .14), (-.05, 0, .29), (.05, 0, .29), (.07, 0, .14)], .003, 'steel', 4)
# ---- clocks, phones, radios
@piece(1)
def wallclock(P): P.at(0, 0, .16); P.disc(.155, 'dark', d=.05); P.disc(.135, 'brass', y=-.012, d=.012); P.disc(.122, picture('dial1', lambda: dial(roman=True), .3), y=-.016, d=.004); P.at()
@piece(1.2)
def pendulum(P): P.box(.24, .11, .4, 'dark').box(.28, .14, .03, 'dark', z=.4).box(.2, .1, .04, 'wood', z=.43, taper=.5); P.at(0, -.06, .29); P.disc(.088, picture('dial2', lambda: dial('#f2efe4', True, (3, 40)), .3), d=.006, rim='brass'); P.at(); P.box(.13, .004, .14, 'glass', 0, -.057, .04); P.disc(.03, 'brass', 0, -.066, .1, d=.006); P.box(.006, .004, .08, 'brass', 0, -.062, .1)
@piece(.5)
def alarm(P):
    P.at(0, -.03, .07); P.disc(.052, picture('dial3', lambda: dial('#f7f5ec', False, (7, 5)), .3), d=.05, rim='red'); P.at()
    for s in (-1, 1): P.at(s * .03, 0, .118, ry=s * .5); P.lathe([(.024, 0), (.02, .014), (0, .02)], 'steel', 9); P.at(); P.box(.01, .02, .03, 'steel', s * .035, 0, 0)
@piece(.8)
def dialphone(P):
    P.grid([[(x * w, y * d + o, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, d, o, z in ((.05, .035, .03, .115), (.075, .06, .015, .1), (.105, .105, 0, .03), (.108, .108, 0, 0))], 'black', smooth=False); P.box(.1, .07, .002, 'black', 0, .03, .114)
    P.at(0, -.083, .068, rx=-.7); P.disc(.046, 'steel', d=.02); P.disc(.018, 'white', y=-.004, d=.004); [P.disc(.0065, 'blackm', math.cos(t) * .033, -.003, math.sin(t) * .033, d=.002, seg=7) for t in np.linspace(.2, 5.4, 10)]; P.at()
    P.tube([(-.1, .03, .135), (-.06, .03, .155), (.06, .03, .155), (.1, .03, .135)], [.016, .013, .013, .016], 'black', 7); [P.lathe([(.027, 0), (.027, .02), (.012, .035)], 'black', 9, s * .1, .03, .112) for s in (-1, 1)]
def grille(bg, line, knob, n=256):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (n * 2, n), bg); d = ImageDraw.Draw(im); [d.line([(20, y), (n * 1.15, y)], line, 3) for y in range(24, n - 20, 9)]; d.rectangle([n * 1.25, 30, n * 1.92, 100], '#e8d9a6'); [d.line([(n * 1.3 + i * 14, 60), (n * 1.3 + i * 14, 60 + (22 if i % 2 else 12))], '#33261a', 2) for i in range(11)]; d.line([(n * 1.55, 36), (n * 1.55, 94)], '#c22', 4)
    for x in (1.4, 1.74): d.ellipse([n * x - 34, 140, n * x + 34, 208], knob, '#1a1410', 4); d.line([(n * x, 146), (n * x, 170)], '#eee', 5)
    return im
@piece(1)
def radio(P): P.box(.38, .16, .22, 'wood', front=picture('radio', lambda: grille('#b99a63', '#5c4322', '#3a2616'))).box(.4, .18, .012, 'dark', z=.22)
@piece(.9)
def boombox(P):
    def im():
        from PIL import Image, ImageDraw
        i = Image.new('RGB', (640, 256), '#aab0b5'); d = ImageDraw.Draw(i)
        for x in (110, 530): [d.ellipse([x - r, 140 - r, x + r, 140 + r], c) for r, c in ((92, '#d5d9dc'), (84, '#17181a'), (52, '#2b2d30'), (22, '#8b8f94'))]
        d.rectangle([225, 110, 415, 225], '#23262a'); d.rectangle([245, 130, 395, 195], '#5b6166'); [d.ellipse([x - 14, 148, x + 14, 176], '#e8e8e8') for x in (285, 355)]; d.rectangle([225, 40, 415, 86], '#e8e3c8'); d.line([(300, 42), (300, 84)], '#c22', 4); [d.rectangle([230 + k * 31, 96, 254 + k * 31, 106], '#33363a') for k in range(6)]; return i
    P.box(.44, .11, .2, 'grey', front=picture('boom', im, .4)); P.tube([(-.2, 0, .19), (-.2, 0, .25), (.2, 0, .25), (.2, 0, .19)], .009, 'blackm', 5); P.tube([(.17, .03, .2), (.05, .03, .42)], .0025, 'steel', 4)
@piece(1)
def turntable(P): P.box(.42, .34, .09, 'wood').box(.4, .32, .006, 'blackm', z=.09); P.lathe([(.15, 0), (.15, .012), (.148, .014), (.05, .0145), (.049, .015), (0, .0152)], 'black', 24, -.04, 0, .097); P.lathe([(.048, 0), (0, .001)], 'red', 14, -.04, 0, .113); P.tube([(.16, .12, .12), (.165, -.04, .125), (.1, -.09, .118)], .005, 'steel', 5); P.lathe([(.024, 0), (.022, .03), (0, .032)], 'steel', 9, .16, .12, .097)
@piece(1.1)
def records(P):
    """a crate of record sleeves seen from the front and above"""
    P.box(.36, .4, .015, 'lightwood'); [P.box(.36, .012, .2, 'lightwood', 0, y, 0) for y in (-.2, .2)]; [P.box(.012, .4, .2, 'lightwood', x, 0, 0) for x in (-.18, .18)]; c = picture('covers', lambda: pic.covers(np.random.default_rng(8)))
    for k in range(15):
        i, j = k % 4, k // 4; P.at(R.normal(0, .004), -.17 + k * .0245, .015, rx=-.16 + R.normal(0, .05), rz=R.normal(0, .02)); w, h, u, v = .157, .312 + R.normal(0, .004), i / 4, j / 4; P.face([(-w, 0, 0), (w, 0, 0), (w, 0, h), (-w, 0, h)], c, [(u, v), (u + .25, v), (u + .25, v + .25), (u, v + .25)]); P.face([(w, .006, 0), (-w, .006, 0), (-w, .006, h), (w, .006, h)], 'paper'); P.face([(-w, 0, h), (w, 0, h), (w, .006, h), (-w, .006, h)], 'paper')
    P.at()
@piece(.6)
def camera(P): P.box(.14, .045, .07, 'leather').box(.142, .047, .02, 'steel', z=.068).box(.05, .04, .024, 'steel', z=.086, taper=.7); P.at(0, -.022, .036); P.disc(.032, 'black', y=-.035, d=.036, rim='steel'); P.disc(.02, 'glass', y=-.037, d=.002); P.at(); [P.lathe([(.011, 0), (.011, .012), (0, .013)], 'steel', 8, x, 0, .088) for x in (-.05, .05)]
@piece(1.3)
def gramophone(P):
    P.box(.34, .34, .16, 'wood').box(.37, .37, .02, 'dark', z=.16); P.lathe([(.13, 0), (.13, .012), (0, .014)], 'black', 18, 0, 0, .18); P.tube([(0, .15, .18), (0, .17, .32), (0, .1, .4), (0, .02, .42)], [.014, .016, .024, .034], 'brass', 8); P.at(0, .02, .42, rx=1.15); P.lathe([(.034, 0), (.05, .1), (.09, .2), (.17, .28), (.245, .31), (.17, .27), (.08, .18), (.03, .05)], 'brass', 16); P.at()
@piece(1)
def typewriter(P):
    P.grid([[(x * .15, y, z) for x in (-1, 1)] for y, z in ((.15, 0), (.15, .13), (.02, .13), (-.02, .075), (-.15, .03), (-.15, 0))][::-1], 'green', False, False); [P.face([(s * .15, y, z) for y, z in ((.15, 0), (.15, .13), (.02, .13), (-.02, .075), (-.15, .03), (-.15, 0))][::s], 'green') for s in (1, -1)]
    P.tube([(-.2, .1, .155), (.2, .1, .155)], .021, 'blackm', 9); P.box(.21, .002, .12, 'paper', 0, .105, .16)
    for r in range(4): [P.lathe([(.0085, 0), (.0085, .008), (0, .009)], 'cream', 6, -.115 + k * .0235 + r * .006, -.125 + r * .03, .04 + r * .011) for k in range(10)]
@piece(1.3)
def tv(P):
    P.box(.46, .3, .36, 'dark', z=.03).box(.42, .012, .32, 'blackm', 0, -.15, .05); P.at(-.05, -.158, .21); P.grid([[(x * .145, -.018 * (1 - x * x) * (1 - z * z), z * .125) for x in np.linspace(-1, 1, 7)] for z in np.linspace(1, -1, 6)], 'glass', False); P.at(); [P.disc(.024, 'steel', .16, -.166, z, d=.014, seg=12) for z in (.29, .21)]; [P.box(.05, .006, .005, 'grey', .16, -.158, .08 + k * .013) for k in range(6)]; [P.lathe([(.012, 0), (.016, .03)], 'blackm', 7, x, y) for x in (-.18, .18) for y in (-.1, .1)]; [P.tube([(0, .05, .39), (s * .16, .05, .68)], .003, 'steel', 4) for s in (-1, 1)]
@piece(1.1)
def fan(P):
    P.lathe([(.11, 0), (.11, .02), (.03, .04), (.018, .06), (.018, .2)], 'sky', 14); P.at(0, 0, .3); P.disc(.05, 'sky', y=.02, d=.09, seg=12); P.disc(.026, 'steel', y=-.05, d=.02, seg=12)
    for r in (.09, .165): P.tube([(r * math.cos(t), -.045, r * math.sin(t)) for t in np.linspace(0, math.tau, 15)], .0022, 'steel', 3)
    for k in range(12): t = k * math.tau / 12; P.tube([(.02 * math.cos(t), -.05, .02 * math.sin(t)), (.165 * math.cos(t), -.045, .165 * math.sin(t)), (.165 * math.cos(t), .02, .165 * math.sin(t))], .0018, 'steel', 3)
    for k in range(3):
        t = k * 2.094; P.face([(.03 * math.cos(t - .4), 0, .03 * math.sin(t - .4)), (.14 * math.cos(t - .5), -.015, .14 * math.sin(t - .5)), (.15 * math.cos(t + .1), .01, .15 * math.sin(t + .1)), (.1 * math.cos(t + .5), .015, .1 * math.sin(t + .5)), (.03 * math.cos(t + .4), 0, .03 * math.sin(t + .4))], 'blue')
    P.at()
@piece(1)
def sewing(P): P.box(.4, .18, .04, 'wood').box(.36, .13, .025, 'black', z=.04); P.box(.06, .09, .2, 'black', .13, 0, .065).box(.3, .06, .065, 'black', -.02, 0, .2).box(.05, .06, .11, 'black', -.15, 0, .13); P.tube([(-.15, 0, .13), (-.15, 0, .07)], .005, 'steel', 5); P.at(.19, 0, .2, rz=1.57); P.disc(.06, 'steel', d=.02, seg=16); P.at(); P.box(.1, .062, .02, 'brass', 0, 0, .222)
@piece(1)
def suitcase(P): P.box(.56, .17, .38, 'leather'); [P.box(.035, .176, .384, 'dark', x, 0, 0) for x in (-.17, .17)]; [P.box(.05, .012, .04, 'brass', x, -.088, .25) for x in (-.17, .17)]; P.tube([(-.07, 0, .38), (-.06, 0, .415), (.06, 0, .415), (.07, 0, .38)], .009, 'dark', 5); [P.box(.06, .174, .06, 'brass', x, 0, z) for x in (-.252, .252) for z in (.001, .322)]
@piece(1.2)
def guitar(P):
    P.at(0, 0, .0, rx=-.12); out = [(.0, .0), (.12, .01), (.185, .08), (.19, .17), (.14, .25), (.115, .29), (.13, .35), (.14, .41), (.1, .47), (.03, .485)]; c = out + [(-x, z) for x, z in out[::-1][:-1]]; P.face([(x, 0, z) for x, z in c][::1], 'lightwood'); P.grid([[(x, .0, z) for x, z in c], [(x, .1, z) for x, z in c]], 'dark'); P.disc(.05, 'black', 0, -.002, .31, d=.002); P.box(.045, .018, .5, 'dark', 0, -.004, .4); P.box(.065, .014, .15, 'dark', 0, -.002, .9); P.box(.13, .01, .02, 'dark', 0, -.006, .15); P.at()
@piece(.7)
def iron(P): P.grid([[(x * w, y, z) for x, y in ((-1, .1), (-1, -.02), (-.45, -.09), (0, -.12), (.45, -.09), (1, -.02), (1, .1))] for w, z in ((.045, .06), (.058, .02), (.06, 0))], 'steel'); P.face([(x * .045, y, .06) for x, y in ((-1, .1), (-1, -.02), (-.45, -.09), (0, -.12), (.45, -.09), (1, -.02), (1, .1))], 'steel'); P.tube([(0, .07, .06), (0, .07, .115), (0, -.05, .115), (0, -.06, .06)], .013, 'blackm', 7)
@piece(.8)
def helmet(P): P.lathe([(.125, 0), (.13, .01), (.125, .06), (.1, .115), (.05, .142), (0, .148)], 'olive', 16, sy=1.15)
@piece(.7)
def canteen(P): P.lathe([(.05, 0), (.062, .02), (.064, .12), (.045, .155), (.02, .165), (.02, .185), (.024, .187), (.024, .21), (0, .212)], 'olive', 12, sy=.55)
@piece(.8)
def scale(P): P.box(.2, .2, .07, 'blue', taper=.8).box(.08, .08, .05, 'blue', z=.07); P.lathe([(.05, 0), (.15, .012), (.155, .022), (.05, .014), (0, .013)], 'steel', 16, 0, 0, .12); P.at(0, -.09, .05, rx=-.2); P.disc(.052, picture('dial4', lambda: dial('#fff', False, (12, 0)), .3), d=.01, rim='steel'); P.at()
@piece(1)
def framed(P):
    def ink():
        from PIL import Image, ImageFilter
        r = np.random.default_rng(4); h, w = 360, 512; a = np.ones((h, w)) * .86; x = np.arange(w)
        for k, (b, d) in enumerate(((120, .22), (190, .4), (260, .6))): y = b - 80 * np.abs(np.interp(x, np.arange(0, w + 60, 60), r.random(w // 60 + 2) - .3)); q = np.arange(h)[:, None] - y[None, :]; a -= d * np.where(q > 0, np.exp(-q / 50.), 0)
        a = np.repeat(a[..., None], 3, 2) * pic.hexc('#efe3c4'); return a * (1 + .1 * pic.noise(512, 8, r)[:h, :w, None])
    P.at(0, 0, 0, rx=-.16); P.box(.56, .025, .42, 'dark'); P.box(.5, .004, .36, picture('ink', ink), 0, -.0145, .03); P.at()
# ---- trays of small things, looked at from above
def tray_of(P, felt, fill, w=.42, d=.3): P.box(w, d, .02, felt); [P.box(w + .02, .014, .045, 'dark', 0, s * d / 2, 0) for s in (-1, 1)]; [P.box(.014, d, .045, 'dark', s * w / 2, 0, 0) for s in (-1, 1)]; fill()
@piece(1)
def watches(P):
    def f():
        for i in range(6):
            for j in range(3): x, y = -.165 + i * .066, -.09 + j * .09; m = ['leather', 'black', 'steel', 'gold'][R.integers(0, 4)]; P.box(.018, .078, .006, m, x, y, .02); P.lathe([(.0175, 0), (.0175, .008), (.015, .01)], ['gold', 'steel'][R.integers(0, 2)], 10, x, y, .022); P.lathe([(.015, 0), (0, .0008)], ['white', 'black', 'cream', 'felt'][R.integers(0, 4)], 10, x, y, .032); P.box(.002, .011, .001, 'blackm', x, y + .004, .033); P.box(.008, .002, .001, 'blackm', x + .003, y, .033)
    tray_of(P, 'felt', f)
@piece(1)
def rings(P):
    def f():
        for i in range(10):
            for j in range(6):
                x, y = -.18 + i * .04, -.12 + j * .048
                if R.random() < .12: continue
                P.at(x, y, .02, rx=.3); P.tube([(.009 * math.cos(t), 0, .007 + .009 * math.sin(t)) for t in np.linspace(0, math.tau, 8)], .0016, ['gold', 'steel'][R.integers(0, 2)], 3); P.ball(.0055, .0055, .005, ['jade', 'red', 'blue', 'white', 'steel', 'black'][R.integers(0, 6)], 0, 0, .018, 6, 4); P.at()
    tray_of(P, 'felt2', f)
@piece(1)
def coins(P):
    def f():
        for i in range(70): x, y = R.uniform(-.19, .19), R.uniform(-.13, .13); r = R.uniform(.009, .014); P.at(x, y, .02 + R.random() * .008, rx=R.normal(0, .15), ry=R.normal(0, .15)); P.lathe([(r, 0), (r, .002), (0, .0021)], ['copper', 'brass', 'steel', 'iron'][R.integers(0, 4)], 9); P.at()
    tray_of(P, 'felt', f)
@piece(1)
def knives(P):
    def f():
        for i in range(11): x = -.18 + i * .036; m = ['steel', 'brass', 'iron'][R.integers(0, 3)]; P.box(.014, .1, .009, ['wood', 'black', 'red', 'dark'][R.integers(0, 4)], x, -.06 + R.normal(0, .01), .02); P.box(.011, .11, .003, m, x, .045 + R.normal(0, .01), .022)
    tray_of(P, 'felt', f)
@piece(1)
def tools(P):
    """hand tools thrown together on a sheet"""
    for i in range(9):
        P.at(R.uniform(-.2, .2), R.uniform(-.13, .13), .002 + i * .004, rz=R.uniform(0, 6.3)); k = i % 4
        if k == 0: P.box(.026, .24, .022, 'lightwood'); P.box(.11, .028, .028, 'iron', 0, .12, 0)
        elif k == 1: P.box(.018, .2, .008, 'steel'); [P.box(.012, .03, .008, 'steel', s * .012, y, 0) for s in (-1, 1) for y in (-.11, .11)]
        elif k == 2: P.lathe([(.013, 0), (.013, .1)], ['red', 'yellow'][i // 4 % 2], 7); P.box(.026, .09, .024, ['red', 'yellow', 'blue'][i % 3], 0, -.08, 0).box(.007, .13, .007, 'steel', 0, .03, .008)
        else: [P.tube([(s * .03, -.11, .01), (s * .018, -.02, .01), (0, .02, .01), (-s * .012, .07, .01)], [.009, .009, .008, .005], 'red' if s > 0 else 'red', 5) for s in (-1, 1)]
    P.at()
@piece(1)
def phones(P):
    for i in range(16): P.at(-.18 + (i % 6) * .072 + R.normal(0, .006), -.1 + (i // 6) * .1 + R.normal(0, .006), 0, rz=R.normal(0, .25)); m = ['black', 'steel', 'blue', 'white', 'pink', 'red'][R.integers(0, 6)]; P.box(.046, .085, .014, m); P.box(.034, .032, .001, 'glass', 0, .02, .014); [P.box(.008, .006, .001, 'grey', -.012 + a * .012, -.028 + b * .011, .014) for a in range(3) for b in range(3)]
    P.at()
@piece(1)
def laptop(P):
    P.box(.34, .24, .018, 'blackm'); P.at(0, .115, .018, rx=-.35); P.box(.34, .01, .22, 'black'); P.box(.31, .002, .185, 'glass', 0, -.006, .018); P.at()
    for r in range(5): [P.box(.021, .017, .002, 'grey', -.143 + k * .026, .07 - r * .023, .018) for k in range(12)]
    P.box(.08, .045, .001, 'grey', 0, -.085, .018)
# ---- used books
def book(P, w, d, h, k, x=0, y=0, z=0, rz=0, rx=0, ry=0):
    """lying flat, its back to -y; k picks the drawn spine"""
    s = picture('spines', lambda: pic.spines(np.random.default_rng(2)), .55); c = picture('covers', lambda: pic.covers(np.random.default_rng(8))); g = picture('pages', lambda: pic.pages(np.random.default_rng(3)), .95); a, b = w / 2, d / 2; P.at(x, y, z, rx, ry, rz); u, v = (k % 4) / 4, (k // 4 % 16) / 16; cu, cv = (k * 7 % 4) / 4, (k * 5 // 4 % 4) / 4; U = [(0, 0), (1, 0), (1, 1), (0, 1)]
    P.face([(-a, -b, 0), (a, -b, 0), (a, -b, h), (-a, -b, h)], s, [(u + .004, v + .004), (u + .246, v + .004), (u + .246, v + .058), (u + .004, v + .058)]); P.face([(-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)], c, [(cu + .004, cv + .004), (cu + .246, cv + .004), (cu + .246, cv + .246), (cu + .004, cv + .246)]); e = .004
    for q in ([(a - e, -b, 0), (a - e, b - e, 0), (a - e, b - e, h), (a - e, -b, h)], [(a, b - e, 0), (-a, b - e, 0), (-a, b - e, h), (a, b - e, h)], [(-a + e, b, 0), (-a + e, -b, 0), (-a + e, -b, h), (-a + e, b, h)]): P.face(q, g, [(q0[0], q0[1] * h / .06) for q0 in U])
    P.at()
def stack(P, n, x, y, r, lean=.004, flip=.25):
    z = 0; dx = dy = 0; a = r.normal(0, .1)
    for i in range(n): w, d, h = r.uniform(.19, .25), r.uniform(.14, .18), r.uniform(.012, .04); book(P, w, d, h, int(r.integers(0, 64)), x + dx, y + dy, z, a + r.normal(0, .09) + (math.pi if r.random() < flip else 0)); z += h + .0006; dx += r.normal(lean, .006); dy += r.normal(0, .005)
    return z
@piece(2.2)
def bookstacks(P):
    r = np.random.default_rng(12)
    for i in range(4): stack(P, int(r.integers(13, 22)), -.42 + i * .28, r.normal(0, .02), r, r.normal(0, .003))
@piece(1.8)
def bookpile(P):
    """books tumbled over one another"""
    r = np.random.default_rng(14)
    for i in range(34): a = r.uniform(0, 6.28); q = math.sqrt(1 - i / 34) * .42; k = 1 - q / .5; book(P, r.uniform(.18, .24), r.uniform(.13, .17), r.uniform(.012, .035), int(r.integers(0, 64)), math.cos(a) * q * 1.3, math.sin(a) * q, .26 * k * k + .008 * (i % 5), r.uniform(0, 6.28), r.normal(0, .22), r.normal(0, .22))
@piece(1.4)
def bookbox(P):
    P.box(.46, .34, .01, 'card'); [P.box(.46, .006, .24, 'card', 0, s * .17, 0) for s in (-1, 1)]; [P.box(.006, .34, .24, 'card', s * .23, 0, 0) for s in (-1, 1)]; r = np.random.default_rng(15)
    for s in (-1, 1): P.at(0, s * .17, .24, rx=-s * 2.2); P.box(.45, .005, .13, 'card'); P.at()
    x = -.205
    while x < .2: h = r.uniform(.012, .034); book(P, r.uniform(.2, .24), .2, h, int(r.integers(0, 64)), x + h, -.02, .14 + r.normal(0, .01), 0, 0, 0) if False else spine_up(P, h, x, r); x += h + .001
def spine_up(P, h, x, r):
    s = picture('spines', None) if 'pic-spines' in MATS else picture('spines', lambda: pic.spines(np.random.default_rng(2)), .55); k = int(r.integers(0, 64)); u, v = (k % 4) / 4, (k // 4) / 16; z = .235 + r.normal(0, .012); a, b = -.155, .06 + r.uniform(0, .08); c = picture('covers', lambda: pic.covers(np.random.default_rng(8))); P.face([(x, a, z), (x + h, a, z), (x + h, b, z), (x, b, z)], s, [(u + .004, v + .058), (u + .004, v + .004), (u + .246, v + .004), (u + .246, v + .058)]); [P.face(q, c, [(.01, .01), (.24, .01), (.24, .24), (.01, .24)]) for q in ([(x + h, a, .1), (x + h, b, .1), (x + h, b, z), (x + h, a, z)], [(x, b, .1), (x, a, .1), (x, a, z), (x, b, z)])]; P.face([(x, a, .1), (x + h, a, .1), (x + h, a, z), (x, a, z)], 'paper')
# ---- shoes in pairs, toes to the front; the pale ones take any colour
def shoe(P, x, upper, sole, kind, turn=0):
    """a last: rings across the foot from heel to toe, open at the ankle"""
    L = .285; T = [0, .06, .16, .3, .44, .58, .72, .86, .95, 1]; Wd = [.02, .058, .07, .072, .078, .09, .1, .095, .07, .02]; Hh = dict(sneaker=[.05, .085, .1, .1, .1, .085, .066, .054, .046, .034], loafer=[.05, .075, .082, .074, .066, .068, .058, .046, .038, .03], boot=[.1, .2, .235, .235, .2, .11, .07, .056, .048, .036])[kind]
    P.at(x, L / 2, .022, rz=turn); rows = []
    for t, w, h in zip(T, Wd, Hh): y = -t * L; rows.append([(-w / 2 * math.cos(a) * (1 if a < 2.9 else 1), y, h * max(0, math.sin(a)) ** .62) for a in np.linspace(0, math.pi, 9)])
    P.grid(rows[::-1], upper, False); rim = []
    top = (1, 4) if kind != 'loafer' else (1, 4); n = 10
    for k in range(n): a = k * math.tau / n; c = (T[top[0]] + T[top[1]]) / 2; rim.append((.026 * math.cos(a), -(c + (T[top[1]] - T[top[0]]) * .5 * math.sin(a)) * L, float(np.interp(c + (T[top[1]] - T[top[0]]) * .5 * math.sin(a), T, Hh)) + .003))
    P.face(rim[::-1], 'blackm'); P.tube(rim + rim[:1], .005, upper, 5)
    if kind == 'sneaker': [P.tube([(-.024, -(.5 + k * .055) * L, .097 - k * .0085), (0, -(.5 + k * .055) * L, .104 - k * .0085), (.024, -(.5 + k * .055) * L, .097 - k * .0085)], .0035, 'white', 4) for k in range(5)]
    if kind == 'loafer': P.tube([(-.04, -.56 * L, .045), (0, -.56 * L, .074), (.04, -.56 * L, .045)], .009, upper, 5)
    if kind == 'boot': [P.tube([(-.022, -(.42 + k * .05) * L, .2 - k * .03), (.022, -(.42 + k * .05) * L, .2 - k * .03)], .003, 'cream', 4) for k in range(5)]
    P.at(x, L / 2, 0, rz=turn); out = [(-w / 2 - .004, -t * L) for t, w in zip(T, Wd)]; ring = out + [(-a, b) for a, b in out[::-1]]; P.grid([[(a, b, z) for a, b in ring] for z in (.026, 0)], sole, True, False); P.at()
@piece(1)
def sneakers(P): shoe(P, -.056, 'white', 'white', 'sneaker', .05); shoe(P, .056, 'white', 'white', 'sneaker', -.09)
@piece(.9)
def loafers(P): shoe(P, -.055, 'leather', 'blackm', 'loafer', -.06); shoe(P, .055, 'leather', 'blackm', 'loafer', .04)
@piece(.9)
def blacks(P): shoe(P, -.055, 'black', 'blackm', 'loafer', .03); shoe(P, .055, 'black', 'blackm', 'loafer', -.05)
@piece(1)
def boots(P): shoe(P, -.056, 'lightwood', 'dark', 'boot', .08); shoe(P, .058, 'lightwood', 'dark', 'boot', -.03)
# ---- what the stalls stand on and under
@piece(1.2)
def stool(P):
    """the round plastic stool"""
    P.lathe([(.165, 0), (.16, .02), (.135, .4), (.15, .425), (.15, .44), (.135, .45), (0, .447)], 'white', 14)
@piece(1.6)
def chair(P):
    """a folding chair: steel tube, padded seat"""
    for s in (-1, 1): P.tube([(s * .2, -.2, 0), (s * .2, .1, .46), (s * .2, .2, .82)], .011, 'steel', 5); P.tube([(s * .18, .2, 0), (s * .18, -.16, .44)], .011, 'steel', 5)
    P.tube([(-.2, .2, .82), (.2, .2, .82)], .011, 'steel', 5); P.box(.38, .36, .035, 'blackm', 0, -.01, .44); P.at(0, .165, .62, rx=.25); P.box(.38, .025, .19, 'blackm'); P.at()
@piece(1.3)
def crate(P):
    """a plastic bottle crate, open at the top"""
    for s in (-1, 1): P.box(.46, .014, .3, 'white', 0, s * .16, 0); P.box(.014, .32, .3, 'white', s * .225, 0, 0); P.box(.48, .03, .025, 'white', 0, s * .16, .28); P.box(.03, .34, .025, 'white', s * .225, 0, .28); [P.box(.02, .02, .27, 'pale', x, s * .166, .005) for x in (-.15, -.05, .05, .15)]; [P.box(.4, .008, .05, 'blackm', 0, s * .166, z) for z in (.06, .15)]
    P.box(.45, .32, .02, 'white')
@piece(1.3)
def carton(P):
    """an old cardboard box, taped"""
    P.box(.46, .34, .3, 'card'); P.box(.06, .344, .302, 'rope'); P.box(.2, .002, .1, 'paper', .1, -.171, .12); P.at(-.23, 0, .3, ry=-2.4); P.at()
@piece(1)
def wallfan(P): P.box(.1, .03, .14, 'white', 0, .13, .1); P.tube([(0, .12, .17), (0, .02, .2)], .02, 'white', 7); P.at(0, -.02, .2, rx=.2); P.disc(.05, 'white', y=0, d=.08, seg=12); P.disc(.03, 'blue', y=-.07, d=.01, seg=10); [P.tube([(r * math.cos(t), -.06, r * math.sin(t)) for t in np.linspace(0, math.tau, 19)], .0025, 'white', 3) for r in (.1, .18)]; [P.tube([(.03 * math.cos(t), -.065, .03 * math.sin(t)), (.18 * math.cos(t), -.06, .18 * math.sin(t)), (.18 * math.cos(t), .01, .18 * math.sin(t))], .002, 'white', 3) for t in np.linspace(0, math.tau, 13)[:-1]]; [P.face([(.03 * math.cos(t - .4), -.02, .03 * math.sin(t - .4)), (.15 * math.cos(t - .5), -.035, .15 * math.sin(t - .5)), (.16 * math.cos(t + .3), -.01, .16 * math.sin(t + .3)), (.03 * math.cos(t + .4), -.02, .03 * math.sin(t + .4))], 'sky') for t in (0, 2.09, 4.19)]; P.at()
def build(name):
    P = Piece(); MAKE[name][0](P); return P.made(name)
