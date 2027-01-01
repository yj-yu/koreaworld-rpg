"""Banner over the way into the toy street, modelled with raised letters and seen from the front (4 to 1).
The shop signs are drawn from what road view shows, in street-signs.mjs and fabric-signs.mjs. Run: python signs.py OUT [which ...]"""
import sys, random, math
from kit import *
W, H = 3.6, .9
DARK, WHITE = '#2a2a30', '#fbfaf4'

# --- figures, about 1 unit high round 0,0, scaled by the caller
def fig(kind, x, y, k, z=.05):
    P = lambda a, b, c=0: (x + a * k, y + b * k, z + c * k)
    B = lambda a, b, r, h, c=0, f=1.0, ro=.35: ball(P(a, b, c), ((r if not hasattr(r, '__len__') else r[0]) * k, (r if not hasattr(r, '__len__') else r[1]) * k, (r if not hasattr(r, '__len__') else r[0]) * k * .45), mat(h, ro))
    if kind in ('bear', 'pinkbear'):
        c, i = ('#b9824f', '#f0d3a6') if kind == 'bear' else ('#f29bb8', '#fbe0e8')
        for s in (-1, 1): B(s * .3, .36, .15, c); B(s * .3, .36, .08, i, .06)
        B(0, .06, (.42, .38), c, .02); B(0, -.06, (.17, .13), i, .19); B(0, 0, (.055, .04), DARK, .27)
        for s in (-1, 1): B(s * .16, .1, .045, DARK, .19); B(s * .27, -.05, .06, '#ef7f7f', .13)
        B(0, -.55, (.3, .24), c, -.04); B(0, -.55, (.18, .16), i, .06)
        for s in (-1, 1): B(s * .33, -.45, (.11, .17), c, 0)
    elif kind == 'rabbit':
        for s in (-1, 1): B(s * .14, .5, (.1, .32), WHITE); B(s * .14, .5, (.05, .24), '#f6b7c6', .06)
        B(0, 0, (.38, .34), WHITE, .02); B(0, -.05, (.045, .035), '#e8788f', .2)
        for s in (-1, 1): B(s * .15, .06, .045, DARK, .17); B(s * .24, -.09, .06, '#f8b9c6', .13)
    elif kind == 'dino':
        c = '#6fbf4e'; B(0, .2, (.3, .24), c, .05); B(.22, .14, (.2, .15), c, .06); B(-.05, -.3, (.34, .36), c); B(.02, -.34, (.2, .26), '#e6efb0', .1); B(-.42, -.5, (.24, .12), c, -.04)
        B(.1, .29, .06, WHITE, .16); B(.12, .29, .035, DARK, .2)
        for a, b in ((-.22, .38), (-.34, .18), (-.4, -.06)): poly([(x + a * k - .1 * k, y + b * k), (x + a * k + .06 * k, y + b * k + .08 * k), (x + a * k - .04 * k, y + b * k + .2 * k)], mat('#f28a2a'), z - .02)
    elif kind == 'ball':
        b = ball(P(0, 0), .42 * k, mat(WHITE, .3))
        for i, (a, e) in enumerate([(0, 0), (72, 52), (144, 52), (216, 52), (288, 52), (0, 52)]):
            a, e = math.radians(a + 90), math.radians(e); n = (math.sin(e) * math.cos(a), math.sin(e) * math.sin(a), math.cos(e)); r = .13 * k
            u = (-math.sin(a), math.cos(a), 0); v = (math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), -math.sin(e))
            me = bpy.data.meshes.new('q'); me.from_pydata([[x + n[0] * .422 * k + r * (math.cos(t * 1.2566) * v[0] + math.sin(t * 1.2566) * u[0]), y + n[1] * .422 * k + r * (math.cos(t * 1.2566) * v[1] + math.sin(t * 1.2566) * u[1]), z + n[2] * .424 * k + r * (math.cos(t * 1.2566) * v[2] + math.sin(t * 1.2566) * u[2])] for t in range(5)], [], [[0, 1, 2, 3, 4]]); put(bpy.data.objects.new('q', me), mat(DARK))
    elif kind == 'pencil':
        import mathutils
        r = (0, math.radians(90), math.radians(38)); d = mathutils.Euler(r).to_matrix() @ mathutils.Vector((0, 0, 1)); q = lambda t: P(d.x * t, d.y * t)
        tube(q(0), .1 * k, .75 * k, mat('#f2b51f'), r); tube(q(.46), .1 * k, .18 * k, mat('#f1d9b0'), r, .02 * k); tube(q(.53), .035 * k, .06 * k, mat(DARK), r, .004 * k); tube(q(-.42), .1 * k, .09 * k, mat('#c9ccd0', .3, .8), r); tube(q(-.5), .1 * k, .1 * k, mat('#ef7f9a'), r)
    elif kind == 'balloon':
        for a, b, h in ((-.24, .16, '#e8453c'), (.22, .2, '#2f86d0'), (0, .38, '#f2b51f'), (.02, 0, '#35a861')): B(a, b, (.2, .24), h, .05, ro=.15); tube(P(a * .5, b * .5 - .42), .006 * k, .62 * k, mat('#ddd'), (math.radians(90), 0, math.atan2(-a, 1)))
    elif kind == 'car':
        cube(P(0, -.02), (.95 * k, .24 * k, .1 * k), mat('#e8453c', .25), bevel=.03 * k); cube(P(-.04, .17), (.52 * k, .24 * k, .09 * k), mat('#e8453c', .25), bevel=.04 * k); cube(P(-.16, .17, .05), (.2 * k, .14 * k, .02 * k), mat('#cfe7f3', .1), bevel=.01 * k); cube(P(.09, .17, .05), (.2 * k, .14 * k, .02 * k), mat('#cfe7f3', .1), bevel=.01 * k)
        for s in (-1, 1): tube(P(s * .28, -.15, .06), .13 * k, .06 * k, mat(DARK)); tube(P(s * .28, -.15, .1), .06 * k, .03 * k, mat('#d8dade', .3, .6))
    elif kind == 'robot':
        cube(P(0, .22), (.5 * k, .4 * k, .16 * k), mat('#58a9d6', .3), bevel=.05 * k); cube(P(0, .22, .09), (.38 * k, .2 * k, .03 * k), mat('#1d2c44', .1), bevel=.02 * k); cube(P(0, -.27), (.42 * k, .42 * k, .14 * k), mat('#f2b51f', .3), bevel=.04 * k)
        for s in (-1, 1): B(s * .09, .23, .04, '#9df2ff', .25); cube(P(s * .3, -.25), (.12 * k, .36 * k, .1 * k), mat('#58a9d6', .3), bevel=.03 * k); cube(P(s * .12, -.6), (.15 * k, .22 * k, .12 * k), mat('#58a9d6', .3), bevel=.03 * k)
        tube(P(0, .5), .015 * k, .16 * k, mat('#888'), (math.radians(90), 0, 0)); B(0, .6, .05, '#e8453c')
    elif kind == 'bag':
        cube(P(0, -.05), (.56 * k, .66 * k, .14 * k), mat('#7fc3cf', .6), bevel=.09 * k); cube(P(0, -.2, .08), (.4 * k, .26 * k, .06 * k), mat('#f3f6ee', .6), bevel=.05 * k); cube(P(0, .08, .08), (.4 * k, .03 * k, .03 * k), mat('#e7a13d')); 
        bpy.ops.mesh.primitive_torus_add(location=P(0, .32), major_radius=.1 * k, minor_radius=.025 * k); bpy.context.object.data.materials.append(mat('#4f97a5'))
    elif kind == 'thread':
        for i, h in enumerate(('#d8344a', '#2f6fb0', '#e8b92c')): X = (i - 1) * .3; tube(P(X, 0), .11 * k, .42 * k, mat(h, .7), (math.radians(90), 0, 0)); [tube(P(X, s * .25), .14 * k, .07 * k, mat('#ead9b8'), (math.radians(90), 0, 0)) for s in (-1, 1)]
    elif kind == 'button':
        for a, b, r, h in ((-.18, .12, .24, '#8c5a3c'), (.22, -.02, .2, '#2f6fb0'), (-.08, -.26, .15, '#e8b92c')):
            tube(P(a, b, .03), r * k, .06 * k, mat(h, .25)); tube(P(a, b, .06), r * .72 * k, .05 * k, mat(shade(h, .8), .3)); [tube(P(a + c * r * .2, b + d * r * .2, .075), .03 * k, .04 * k, mat(DARK)) for c in (-1, 1) for d in (-1, 1)]
    elif kind == 'shoe':
        poly([(x + a * k, y + b * k) for a, b in ((-.45, -.18), (.46, -.18), (.48, -.05), (.3, .04), (.08, .1), (-.06, .28), (-.2, .24), (-.4, .3), (-.46, .1))], mat('#2f6fb0', .4), z, .08 * k, .012); cube(P(0, -.2, .05), (.96 * k, .07 * k, .12 * k), mat(WHITE), bevel=.02 * k)
        for i in range(3): cube(P(.02 + i * .08, .13 - i * .04, .12), (.03 * k, .1 * k, .02 * k), mat(WHITE), (0, 0, .7))


def shade(h, k): return '#' + ''.join('%02x' % max(0, min(255, round(int(h[i:i + 2], 16) * k))) for i in (1, 3, 5))
def cloud(x, y, k, z=.012):
    for i, (a, b, r) in enumerate(((-.5, 0, .3), (-.1, .16, .42), (.36, .02, .34), (.7, -.06, .2))): tube((x + a * k, y + b * k, z + i * .001), r * k, .012, mat(WHITE))
    cube((x + .05 * k, y - .17 * k, z + .005), (1.4 * k, .24 * k, .012), mat(WHITE))

def board(q):
    """q: bg ground, pan (x, w, h, colour, corner) panel on it, t word, f face, c fill, o outline, st 'puff' | 'metal' | 'print' | 'box', fig, sub lines, deco"""
    bg = q['bg']; cube((0, 0, -.05), (W + .4, H + .4, .1), mat(bg, .55)); r = random.Random(q['t']); z = 0
    d = q.get('deco')
    if d == 'cloud': cloud(-1.2, .28, .22); cloud(1.35, .3, .17); cloud(.3, -.32, .14)
    if d == 'dots': [tube((r.uniform(-1.8, 1.8), r.uniform(-.45, .45), .002 + i * .0004), r.uniform(.03, .09), .004, mat(r.choice(['#ffffff', '#f7d34a', '#f08fb0', '#7fd0e8']))) for i in range(34)]
    if d == 'wave': poly([(-1.9, -.5)] + [(-1.9 + i * .1, -.18 + .1 * math.sin(i * .33)) for i in range(39)] + [(1.9, -.5)], mat(q.get('d2', '#ffffff')), .001, .003)
    if d == 'slope': poly([(.7, -.5), (1.05, .5), (1.95, .5), (1.95, -.5)], mat(q.get('d2', '#ffffff')), .001, .003)
    if d == 'stripe': [cube((0, s * .4, .002), (3.8, .05, .006), mat(q.get('d2', '#ffffff'))) for s in (-1, 1)]
    if d == 'head': cube((0, .4, .003), (3.8, .14, .006), mat('#1c98a6')); text('문구, 완구, 교재, 체육, 화방, 파티용품', 0, .39, .1, mat(WHITE), 'gothic', .006, .002, 2.6)
    if d == 'check': [cube((-1.8 + i * .1, .4 - (i % 2) * .1, .002), (.1, .1, .006), mat(DARK)) for i in range(37)]
    if q.get('pan'):
        x, w, h, c, cor = q['pan']; poly(rounded(x, 0, w, h, cor), mat(c, .45), 0, .055, .006); z = .062
        if q.get('edge'): poly(rounded(x, 0, w + .05, h + .05, cor + .025), mat(q['edge'], .4), 0, .045, .004)
    elif q.get('frame'): [cube(p, s, mat(q['frame'], .35, .5)) for p, s in (((0, .43, .02), (3.6, .04, .06)), ((0, -.43, .02), (3.6, .04, .06)), ((-1.78, 0, .02), (.04, .9, .06)), ((1.78, 0, .02), (.04, .9, .06)))]
    x = q.get('x', 0); y = q.get('y', .02); h = q.get('h', .46); w = q.get('w', 2.3); st = q.get('st', 'puff'); f = q.get('f', 'heavy'); T = q['t']; tl = q.get('tilt', 0)
    parts = [(T, x, w, q['c'])]
    if q.get('t2'): a = len(T) / (len(T) + len(q['t2'])); parts = [(T, x - w * (1 - a) / 2 - .02, w * a - .03, q['c']), (q['t2'], x + w * a / 2 + .02, w * (1 - a) - .03, q['c2'])]
    for t, X, wd, c in parts:
        if st == 'puff':
            if q.get('o'): text(t, X, y, h, mat(q['o'], .4), f, z - .012, .03, wd, bevel=.024, slant=q.get('sl', 0), tilt=tl)
            text(t, X, y, h, mat(c, .28, coat=.4), f, z + .036, .035, wd, bevel=.006, slant=q.get('sl', 0), tilt=tl)
        elif st == 'metal': text(t, X, y, h, mat(c, .3, .3), f, z + .012, .06, wd, bevel=.003, slant=q.get('sl', 0))
        elif st == 'box': text(t, X, y, h, mat(shade(c, .72), .5), f, z, .07, wd); text(t, X, y, h, mat(c, .3), f, z + .07, .004, wd)
        else:
            if q.get('o'): text(t, X, y, h, mat(q['o'], .5), f, z - .014, .002, wd, bevel=.015)
            text(t, X, y, h, mat(c, .5), f, z + .002, .002, wd)
    if q.get('fig'): k, fx, fy, fs = q['fig']; fig(k, fx, fy, fs, z + .05)
    if q.get('fig2'): k, fx, fy, fs = q['fig2']; fig(k, fx, fy, fs, z + .05)
    for i, s in enumerate(q.get('sub', [])): text(s, q.get('sx', 1.32), q.get('sy', .13) - i * q.get('sd', .15), q.get('sh', .095), mat(q.get('sc', q['c']), .5), q.get('sf', 'gothic'), z, .002, q.get('sw', .8))
    # age: a little rust and rain dirt that runs from the upper edge and from screws
    a = q.get('age', .4) * .8; m = bpy.data.materials.new('dirt'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (.055, .045, .035, 1); b.inputs['Roughness'].default_value = 1
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5, .7, 1); mp.inputs['Location'].default_value = (r.random() * 50, r.random() * 50, 0); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .7
    rp = n.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value = .5; rp.inputs['From Max'].default_value = .85; rp.inputs['To Max'].default_value = a; l.new(co.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs[0]); l.new(nz.outputs[0], rp.inputs[0]); l.new(rp.outputs[0], b.inputs['Alpha'])
    me = bpy.data.meshes.new('d'); me.from_pydata([(-2, -.5, 0), (2, -.5, 0), (2, .5, 0), (-2, .5, 0)], [], [(0, 1, 2, 3)]); put(bpy.data.objects.new('d', me), m, (0, 0, .4)).visible_shadow = False

RED, BLUE, YEL, GRN, PINK, SKY, NAVY, LIME, ORG, MINT, LILAC = '#d9322e', '#1f62b5', '#f7d117', '#1f8a55', '#e5407c', '#8fd0ea', '#1f2f66', '#b9d836', '#f2832a', '#a9dcc6', '#cdbbe6'
BANNER = [dict(t='문구 완구', t2='도매 종합시장', c='#1d4f97', c2='#d8306a', bg='#dbe24c', f='black', st='print', w=3.1, h=.42, y=.0, sub=['동대문 문구 완구 시장 상인회'], sx=0, sy=-.36, sh=.13, sw=2.4, sc='#1d4f97', deco='head', age=.35)]
ALL = {'banner': BANNER}
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    for part, L in ALL.items():
        for i, q in enumerate(L):
            n = f'{part}-{i}'
            if pick and n not in pick and part not in pick: continue
            reset(); board(q); light(.48, 1.9); shoot(f'{out}/sign-{n}.png', W, H, 1024, 256, samples=24)
