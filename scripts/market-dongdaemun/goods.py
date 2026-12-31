"""What lies on the stands and stands on the shelves, modelled thing by thing and rendered: from above (top: with heights) or from the front.
Run: python goods.py OUT [which ...]. Sizes and mixes follow the road view of July 2026 and the city magazine's pictures; the prints are our own."""
import sys, random, math
from kit import *
from labels import labels, HUE
L = labels('/tmp/bk/labels'); TALL, WIDE, SQ = L[0::3], L[1::3], L[2::3]
CART = ['#b58a58', '#a97f4e', '#c09a68', '#b3905f']; SOFT = ['#c7a58a', '#7d8a5c', '#27324f', '#a2513a', '#e9e0c9', '#7c3a3e', '#93a7b8', '#d9c9a4', '#5a5148', '#c98f9a', '#4f6f6a', '#efece2', '#34373d', '#b9a13f', '#1f4f7a', '#8d2f45', '#dcdcd8', '#6d5a86']
BRIGHT = ['#e23b3b', '#f0b31c', '#2c78c8', '#2fa35c', '#ec6f9f', '#7b54b5', '#f07f22', '#39b3cc', '#f5f2ea', '#b7d334']
R = random.Random(1); U = R.uniform; PI = math.pi

def pack(x, y, z, w, h, d, rot=(0, 0, 0), bag=.5, img=None):
    im = img or R.choice(TALL if h > w * 1.2 else WIDE if w > h * 1.2 else SQ); b = R.random() < bag
    return cube((x, y, z), (w, h, d), mat('#ffffff', .12 if b else .45, image=im, coat=1 if b else .2), rot, bevel=min(d, .02) * (.45 if b else .08))
def carton(x, y, w, h, high, z=0, flaps=True):
    """open box seen from above; its floor is at z"""
    c = mat(R.choice(CART), .85); t = .006
    cube((x, y, z + .004), (w, h, .008), c)
    for s in (-1, 1): cube((x + s * (w / 2 - t / 2), y, z + high / 2), (t, h, high), c); cube((x, y + s * (h / 2 - t / 2), z + high / 2), (w, t, high), c)
    if flaps and R.random() < .6: s = R.choice((-1, 1)); cube((x + s * (w / 2 + .035), y, z + high - .03), (.08, h * .96, .004), c, (0, s * U(.7, 1.1), 0))
def heap(x, y, w, h, z, kind, n=None):
    """a mixed layer of one kind of small things inside x, y, w, h starting at height z"""
    if kind == 'bags':
        a, b = R.choice(((.085, .12), (.075, .11), (.1, .1), (.11, .15))); im = R.sample(TALL if b > a else SQ, 2); nx, ny = max(1, math.ceil(w / a)), max(1, math.ceil(h / b * 1.35))
        for k in range(R.choice((2, 3))):
            for j in range(ny):
                for i in range(nx): pack(x - w / 2 + (i + .5) * w / nx + U(-.012, .012), y + h / 2 - (j + .4) * h / ny + U(-.01, .01), z + .02 + k * .018, a * 1.02, b, .02, (.2 + U(-.12, .12), U(-.12, .12), U(-.2, .2)), .85, im[(i // 3 + (j + k) // 2) % 2])
    elif kind == 'boxes':
        a, b, c = R.choice(((.12, .085, .05), (.15, .1, .045), (.085, .12, .045), (.18, .12, .05))); im = R.choice(WIDE if a > b else TALL); nx, ny = max(1, round(w / a)), max(1, round(h / b))
        for i in range(nx):
            for j in range(ny):
                for k in range(R.choice((1, 2, 2, 3))): pack(x - w / 2 + (i + .5) * w / nx, y - h / 2 + (j + .5) * h / ny, z + c * (k + .5), w / nx * .97, h / ny * .97, c * .97, (0, 0, U(-.05, .05)), .1, im)
    elif kind == 'balls':
        r = R.choice((.055, .075, .09)); hx = R.sample(BRIGHT, 4); q = r * 1.9
        for k in range(2):
            for i in range(max(1, int(w / q))):
                for j in range(max(1, int(h / q))): ball((x - w / 2 + (i + .5) * w / max(1, int(w / q)) + U(-.01, .01), y - h / 2 + (j + .5) * h / max(1, int(h / q)) + U(-.01, .01), z + r + k * r * 1.1), r, mat(R.choice(hx), .15, coat=.6))
    elif kind == 'squish':
        r = .042; hx = R.sample(['#f4b63a', '#b592d8', '#a9c77a', '#f2efe2', '#f0a0b8', '#8fd0e0'], 3); nx, ny = max(1, int(w / .09)), max(1, int(h / .09))
        for i in range(nx):
            for j in range(ny): ball((x - w / 2 + (i + .5) * w / nx, y - h / 2 + (j + .5) * h / ny, z + .03), (r, r, .034), mat(hx[(i + j) % 3], .35, coat=.5))
    elif kind == 'pop':
        for k in range(3):
            for i in range(max(1, round(w / .1))):
                X, Y, ro = x - w / 2 + (i + .5) * w / max(1, round(w / .1)), y + U(-.03, .03), U(-.4, .4); Z = z + .015 + k * .024
                cube((X, Y, Z), (.12, min(.17, h), .012), mat('#f2f4f4', .1, coat=1), (U(-.1, .1), U(-.1, .1), ro), .004)
                for s in range(6): cube((X + (s - 2.5) * .017 * math.cos(ro), Y + (s - 2.5) * .017 * math.sin(ro), Z + .009), (.016, min(.13, h * .8), .012), mat(['#e23b3b', '#f07f22', '#f0d31c', '#2fa35c', '#2c78c8', '#7b54b5'][s], .25), (0, 0, ro), .004)
    elif kind == 'tubes':
        n = max(2, int(w / .035)); hx = R.sample(BRIGHT, 3)
        for k in range(2):
            for i in range(n): tube((x - w / 2 + (i + .5) * w / n, y + U(-.01, .01), z + .016 + k * .03), .016, h * .92, mat(hx[(i // 3) % 3], .2, coat=.6), (PI / 2, 0, U(-.04, .04))); tube((x - w / 2 + (i + .5) * w / n, y + h * .4, z + .016 + k * .03), .0175, .03, mat('#f5f2ea', .3), (PI / 2, 0, 0))
    elif kind == 'cars':
        a = .075; hx = R.sample(BRIGHT, 4)
        for i in range(max(1, int(w / .095))):
            for j in range(max(1, int(h / .06))):
                X, Y = x - w / 2 + (i + .5) * w / max(1, int(w / .095)), y - h / 2 + (j + .5) * h / max(1, int(h / .06)); m = mat(R.choice(hx), .15, coat=1); cube((X, Y, z + .012), (a, .036, .016), m, bevel=.005); cube((X - .004, Y, z + .025), (.036, .03, .014), mat('#1c2630', .1), bevel=.004); cube((X - .004, Y, z + .033), (.026, .026, .003), m)
def stand(w, h, cols, rows, kinds, base='#2a2420', lift=.0):
    """a stand top seen from above: cartons, trays and heaps edge to edge, higher towards the shop (up the picture)"""
    cube((0, 0, -.02), (w + .4, h + .4, .04), mat(base, .9)); Y = h / 2
    for j in range(rows):
        rh = h / rows; xs = sorted([0, 1] + [min(.97, max(.03, (i + U(-.12, .12)) / cols)) for i in range(1, cols)]); y = Y - rh * (j + .5); z0 = lift * (rows - 1 - j)
        if z0: cube((0, y, z0 / 2), (w + .2, rh, z0), mat(base, .9))
        for a, b in zip(xs, xs[1:]):
            x, cw = (a + b - 1) / 2 * w, (b - a) * w; k = R.choice(kinds); t = R.random()
            if t < .35: g = U(.1, .16); carton(x, y, cw - .012, rh - .014, g, z0, False); heap(x, y, cw - .04, rh - .04, z0 + g * .45, k)
            elif t < .5: tr = mat(R.choice(['#2c5f9e', '#e9e6dc', '#c33a3a', '#d8dadc']), .4); cube((x, y, z0 + .008), (cw - .012, rh - .014, .016), tr); [cube((x + s * (cw / 2 - .01), y, z0 + .03), (.008, rh - .02, .06), tr) for s in (-1, 1)]; heap(x, y, cw - .045, rh - .045, z0 + .016, k)
            else: heap(x, y, cw - .02, rh - .02, z0, R.choice(['boxes', 'bags']))
def bay(w, h, d, back='#1d1a18', board='#cbbfa8', rows=5, first=.0):
    """a dark shelf seen from the front, open towards the viewer; gives the heights of its boards"""
    cube((0, 0, -d - .01), (w + .3, h + .3, .02), mat(back, .9)); y = [-h / 2 + first + i * (h - first) / rows for i in range(rows)]
    for v in y: cube((0, v + .009, -d / 2), (w + .3, .018, d), mat(board, .7))
    return y
def fill(w, y, high, d, one, gap=.004):
    x = -w / 2 - U(0, .05)
    while x < w / 2:
        a = one(x, y + .018, high - .03, d); x += a + gap
def t_shelf():
    for v in bay(2, 2, .34, rows=6):
        def one(x, y, high, d):
            im = R.choice(R.choice((TALL, WIDE, SQ))); a = U(.09, .2) if im not in WIDE else U(.16, .27); hh = min(high * U(.6, 1), a * U(.7, 1.4)); n = max(1, int(high / hh)) if R.random() < .6 else 1; c = R.choice((1, 1, 2, 3)); dp = U(.05, .16)
            for q in range(c):
                for k in range(n): pack(x + a * (q + .5), y + hh * (k + .5), -dp - .1 * R.random() * .4, a * .98, hh * .985, .16, (0, U(-.06, .06), 0), .2, im)
            return a * c
        fill(2, v, 2 / 6, .34, one)
def t_pens():
    for v in bay(2, 2, .3, back='#8b8578', board='#e2ddcf', rows=7):
        def one(x, y, high, d):
            k = R.random()
            if k < .4: # pots of pens
                a = U(.08, .11); c = R.sample(BRIGHT + ['#22304f', '#26262b'], 3); cube((x + a / 2, y + .045, -.1), (a * .94, .09, .1), mat(R.choice(['#e9e6dc', '#2c5f9e', '#d8dadc', '#26262b']), .3), bevel=.004)
                for i in range(13): tube((x + a * U(.12, .88), y + .1, -.1 + U(-.035, .035)), .0045, .15, mat(R.choice(c), .3), (PI / 2 + U(-.12, .12), U(-.13, .13), 0))
                return a
            if k < .75: # notebooks on edge
                n = R.randint(5, 12); c = R.sample(BRIGHT + SOFT, 3); hh = U(.6, .9) * high
                for i in range(n): cube((x + .013 * (i + .5), y + hh / 2, -.1 - U(0, .02)), (.0118, hh, .18), mat(R.choice(c), .4))
                return .013 * n
            im = R.choice(WIDE + SQ); a = U(.12, .2); hh = U(.035, .06); n = int(high * U(.6, 1) / hh)
            for i in range(n): pack(x + a / 2 + U(-.004, .004), y + hh * (i + .5), -.1, a * .97, hh * .97, .18, bag=.1, img=im)
            return a
        fill(2, v, 2 / 7, .3, one)
def t_hang():
    cube((0, 0, -.12), (1.5, 1.5, .02), mat('#24211f', .9)); [cube((0, -.6 + i * .1, -.105), (1.5, .006, .006), mat('#8d9094', .3, .8)) for i in range(13)]
    for j in range(4):
        x = -.62
        while x < .62:
            im = R.choice(TALL); a = U(.1, .15); hh = a * U(1.35, 1.7)
            for k in range(3): pack(x + a / 2 + U(-.004, .004), .6 - j * .31 - hh / 2 - .03 - U(0, .015), -.09 + k * .03, a * .96, hh, .012, (U(-.05, .02), U(-.1, .1), U(-.05, .05)), .9, im)
            tube((x + a / 2, .6 - j * .31, -.05), .004, .14, mat('#c9ccd0', .2, 1)); x += a + .006
def t_cards():
    cube((0, 0, -.06), (1.5, 1.5, .02), mat('#e4e0d6', .8))
    for j in range(5):
        for i in range(9): im = R.choice(TALL + SQ); pack(-.535 + i * .134, .5 - j * .25, U(0, .02), .12, .2, .008, (U(-.05, .02), U(-.08, .08), U(-.04, .04)), .95, im)
def t_packs(): stand(1.2, 1.2, 4, 5, ['bags', 'bags', 'pop', 'boxes', 'bags', 'tubes'])
def t_boxes(): stand(1.2, 1.2, 4, 5, ['boxes', 'boxes', 'cars', 'bags'], '#8c1f2a')
def t_mixed(): stand(1.2, 1.2, 4, 4, ['squish', 'balls', 'bags', 'cars', 'tubes', 'pop'], '#2c4f86')
def t_balls(): stand(1.2, 1.2, 3, 3, ['balls', 'balls', 'boxes'])
def t_cartons():
    cube((0, 0, -.3), (1.6, 1.1, .02), mat('#1c1916', .9)); y = -.4; 
    for hh in (.27, .3, .24):
        x = -.62 - U(0, .2)
        while x < .62:
            a = U(.3, .46); z = -.12 - U(0, .05); c = mat(R.choice(CART), .8); cube((x + a / 2, y + hh / 2, z), (a * .99, hh * .985, .24), c, (0, U(-.05, .05), 0), .004); cube((x + a / 2, y + hh / 2, z + .1215), (a * .97, .05, .003), mat('#d8c08e', .25, coat=.5)); 
            if R.random() < .7: cube((x + a * U(.25, .7), y + hh * .28, z + .122), (.09, .055, .002), mat('#f2efe6', .6))
            if R.random() < .6: text(R.choice(['완구', '문구', '취급주의', '24개입', '48개입']), x + a * .5, y + hh * .75, .05, mat('#3a2c1e', .8), 'gothic', z + .121, .001, a * .8)
            x += a
        y += hh
def t_plush():
    """soft toys sitting on shelves"""
    from signs import fig
    for v in bay(2, 2, .3, rows=5, back='#2a2622', board='#d8cfbd'):
        x = -.94
        while x < 1: k = R.choice(('bear', 'pinkbear', 'rabbit', 'dino', 'bear', 'pinkbear')); s = U(.24, .3); fig(k, x + s * .4, v + .018 + s * .78, s, -.12); x += s * .86
def t_bags():
    """school bags and pouches on hooks"""
    cube((0, 0, -.14), (2.2, 2.2, .02), mat('#33302d', .9)); 
    for j in range(3):
        y = .62 - j * .66; tube((0, y + .3, -.02), .008, 2.2, mat('#b9bcc0', .2, 1), (0, PI / 2, 0)); x = -.98
        while x < .95:
            s = U(.3, .38); c = R.choice(['#22304f', '#2b2b30', '#7a2f38', '#e79ab6', '#8f7ac0', '#3f8f8a', '#5a6a45', '#c9c4b6', '#2f6fb0', '#d9a441']); a = x + s / 2; h = s * 1.25; m = mat(c, .7); d = mat(shadeh(c, .72), .7)
            cube((a, y - h * .1, 0), (s * .92, h, .13), m, (0, U(-.15, .15), U(-.03, .03)), .05); cube((a, y - h * .32, .075), (s * .7, h * .42, .05), d, (0, 0, 0), .025); cube((a, y - h * .14, .1), (s * .6, .008, .008), mat('#d9dadb', .2, 1)); cube((a, y + h * .14, .068), (s * .74, .008, .008), mat('#d9dadb', .2, 1)); bpy.ops.mesh.primitive_torus_add(location=(a, y + h * .42, -.01), major_radius=.035, minor_radius=.008); bpy.context.object.data.materials.append(d); cube((a + s * .1, y - h * .36, .102), (.05, .035, .004), mat('#f1efe6', .5)); x += s + .015
def t_capsule():
    """a machine for capsules, two high; no maker's name"""
    cube((0, 0, -.2), (.7, 1.4, .02), mat('#3a3632', .9))
    for y, c in ((-.33, '#d23b3b'), (.29, '#2c78c8')):
        cube((0, y, -.05), (.47, .6, .2), mat(c, .3, coat=.5), bevel=.02); cube((0, y + .1, .05), (.4, .33, .01), mat('#171b20', .3)); 
        for i in range(8):
            for j in range(6): ball((-.165 + i * .047 + (j % 2) * .02, y - .03 + j * .044, .06), .025, mat(R.choice(BRIGHT), .12, coat=1)); ball((-.165 + i * .047 + (j % 2) * .02, y - .024 + j * .044, .068), .02, mat('#f2f4f4', .1, coat=1))
        tube((-.08, y - .17, .06), .042, .03, mat('#d8dadc', .25, .8)); cube((-.08, y - .17, .08), (.07, .014, .02), mat('#f2f2ee', .3)); cube((.11, y - .18, .055), (.11, .1, .02), mat('#1a1a1c', .4), bevel=.008); cube((-.01, y - .1, .055), (.012, .03, .01), mat('#111')); cube((.14, y - .1, .055), (.08, .03, .004), mat('#f7e27a', .6)); text('캡슐 뽑기', 0, y + .275, .035, mat('#ffffff'), 'round', .05, .002, .3)
def t_box1():
    c = mat('#b48a58', .8); cube((0, 0, -.1), (.6, .4, .2), c); cube((0, .02, .001), (.6, .045, .002), mat('#d6bd8a', .25, coat=.5)); cube((.13, -.09, .001), (.09, .055, .002), mat('#f2efe6', .6)); [cube((.13, -.075 - i * .012, .0025), (.07, .003, .001), mat('#444')) for i in range(3)]; text('취급주의', -.1, -.085, .04, mat('#4a3826', .8), 'gothic', .001, .001); text('48개입', -.12, .095, .035, mat('#4a3826', .8), 'gothic', .001, .001); dirt(.35)
# --- fabric market
def roll(at, r, h, c, rot, r0=.022): tube(at, r, h, mat(c, .9), rot); tube(at, r0, h * 1.04, mat('#c9a876', .9), rot)
def end(x, y, z, r, flat, c):
    """the end of a bolt: cloth wound round a board, its layers and its core"""
    for k, (q, sh) in enumerate(((1, 1), (.84, .62), (.8, .95), (.62, .6), (.58, .9), (.4, .55), (.36, .85))): t = tube((x, y, z + k * .0015), r * q, .4, mat(shadeh(c, sh), .95)); t.scale.y = r * q * flat
    cube((x, y, z + .204), (r * .5, .012 if flat < .7 else r * .4, .012), mat('#c9a876', .9))
def c_bolts():
    """bolts in deep shelves: some columns show wound ends, others the folded front with its soft edges"""
    for v in bay(2, 2, .5, back='#221d19', board='#8d7a62', rows=4):
        x = -1.06
        while x < 1:
            y = v + .02; cs = R.sample(SOFT, 4); ends = R.random() < .45; a = U(.15, .19) if ends else U(.42, .62)
            while y < v + .4:
                c = R.choice(cs)
                if ends: r = a / 2; fl = U(.42, .6); end(x + a / 2, y + r * fl, -.24 + U(-.03, .03), r, fl, c); y += 2 * r * fl * .97
                else:
                    t = U(.045, .07); cube((x + a / 2 + U(-.01, .01), y + t / 2, -.24 + U(-.02, .03)), (a * U(.93, .98), t * 1.02, .42), mat(c, .95), (0, U(-.03, .03), U(-.008, .008)), t * .46)
                    for q in range(3): cube((x + a / 2, y + t * (.3 + .2 * q), -.03 + .0), (a * .9, .0016, .012), mat(shadeh(c, .6), 1))
                    if R.random() < .3: cube((x + a * U(.2, .8), y + t / 2, -.005), (.055, .035, .002), mat('#f4f1e6', .7), (0, 0, U(-.1, .1)))
                    y += t
            x += a + .006
def c_rolls():
    """rolls standing in rows, plastic round some"""
    cube((0, 0, -.5), (2.2, 2.2, .02), mat('#2b2622', .9)); cube((0, -.99, -.2), (2.2, .02, .7), mat('#6d6256', .9))
    for k, (z, n) in enumerate(((-.36, 15), (-.2, 14), (-.05, 11), (-.44, 16))):
        for i in range(n): h = U(1.35, 1.75) if k < 2 else U(.9, 1.45) if k < 3 else U(1.7, 2); r = U(.05, .075); roll((-1 + (i + .5) * 2 / n + U(-.03, .03), -.98 + h / 2, z), r, h, R.choice(SOFT), (PI / 2 + U(-.05, .03), U(-.06, .06), 0)); 
def drape(x, w, y0, y1, c, waves, z=0, img=None):
    n, m = 60, 12; V = []; F = []
    ph = U(0, 6)
    for j in range(m + 1):
        for i in range(n + 1): t = i / n; V.append((x - w / 2 + w * t, y0 + (y1 - y0) * j / m, z + .03 * math.sin(t * waves * 6.283 + ph + .3 * math.sin(j * .5)) * (.6 + .4 * j / m) + .008 * math.sin(t * 40 + j)))
    for j in range(m):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('d'); me.from_pydata(V, [], F); [setattr(p, 'use_smooth', True) for p in me.polygons]; return put(bpy.data.objects.new('d', me), mat(c, .85))
def c_drapes():
    cube((0, 0, -.3), (2.2, 2.2, .02), mat('#39332e', .9)); tube((0, .93, 0), .012, 2.2, mat('#b9bcc0', .25, 1), (0, PI / 2, 0)); x = -1.02
    while x < 1: w = U(.16, .34); drape(x + w / 2, w * 1.06, U(-.95, -.75), .93, R.choice(SOFT + ['#f3efe6', '#e8ddc8', '#d8cfc4']), max(2, round(w / .06)), U(-.03, .03)); x += w
def c_swatch():
    """hangers with sample cloths, two rows"""
    cube((0, 0, -.3), (1.7, 1.7, .02), mat('#47413a', .9))
    for y in (.72, -.03):
        tube((0, y, 0), .01, 1.8, mat('#c3c6ca', .2, 1), (0, PI / 2, 0)); x = -.78
        while x < .78: w = U(.1, .15); c = R.choice(SOFT + BRIGHT[:4]); drape(x + w / 2, w, y - U(.55, .68), y - .05, c, 1.5, U(-.02, .05)); cube((x + w / 2, y - .06, .06), (w * .9, .06, .006), mat('#f3f0e6', .6)); x += w * U(.75, 1)
def c_tubes():
    """tubes of buttons with one button outside, wall to wall"""
    for v in bay(1.5, 1.5, .1, back='#d9d4c8', board='#b9b2a2', rows=9):
        n = 26
        for i in range(n):
            c = R.choice(SOFT + BRIGHT + ['#d9b45a', '#c9ccd0']); x = -.75 + (i + .5) * 1.5 / n; tube((x, v + .085, -.05), .022, .12, mat('#eceae2', .3, coat=.5), (PI / 2, 0, 0)); r = U(.013, .021); tube((x, v + .1, -.022), r, .008, mat(c, .2, .5 if c in ('#d9b45a', '#c9ccd0') else 0)); tube((x, v + .1, -.0185), r * .55, .003, mat('#2a2622', .5))
def c_beads():
    """trays of beads from above"""
    cube((0, 0, -.02), (1.4, 1.2, .04), mat('#efece3', .6)); n, m = 7, 6; w = 1.2 / n
    for i in range(n):
        for j in range(m):
            x, y = -.6 + (i + .5) * w, -.5 + (j + .5) / m; [cube((x + s * w * .48, y, .02), (.004, 1 / m * .97, .04), mat('#f8f7f2', .1, coat=1)) for s in (-1, 1)]; [cube((x, y + s * .48 / m, .02), (w * .97, .004, .04), mat('#f8f7f2', .1, coat=1)) for s in (-1, 1)]
            hx = R.sample(BRIGHT + ['#f7c9d8', '#bfe3ee', '#fff', '#26262b', '#d9b45a'], R.choice((1, 2, 5))); r = R.choice((.006, .009, .012, .014))
            for k in range(int(min(230, .012 / (r * r)))): ball((x + U(-.44, .44) * w, y + U(-.44, .44) / m, r + U(0, .014)), r, mat(R.choice(hx), .12, coat=1))
def c_strings():
    cube((0, 0, -.12), (1.4, 1.1, .02), mat('#4a3526', .7)); tube((0, .47, 0), .008, 1.4, mat('#c9ccd0', .2, 1), (0, PI / 2, 0))
    for i in range(38):
        x = -.59 + i * .032; c = R.choice(BRIGHT + SOFT[:6] + ['#f7c9d8', '#d9b45a', '#a9341f']); r = U(.008, .0135); y = .45
        while y > -.42 - U(0, .05): ball((x + U(-.002, .002), y, U(-.004, .004)), r, mat(c, .15, coat=.8)); y -= r * 1.9
def c_charms():
    cube((0, 0, -.14), (1.4, 1.4, .02), mat('#5b5650', .8))
    for j in range(7):
        y = .57 - j * .172; tube((0, y, -.02), .006, 1.4, mat('#c9ccd0', .15, 1), (0, PI / 2, 0)); c = R.sample(['#f2b8c9', '#bfe0ee', '#cfe6b8', '#cdbbe6', '#f5e08a', '#fff', '#e98f7a', '#8fc7b8'], 5)
        for i in range(30):
            x = -.59 + i * .0407; bpy.ops.mesh.primitive_torus_add(location=(x, y - .035, 0), major_radius=.015, minor_radius=.0025, major_segments=14, minor_segments=5); bpy.context.object.data.materials.append(mat('#c9ccd0', .15, 1)); k = c[(i // 4) % 5]
            if j % 2: ball((x, y - .095, 0), (.019, .021, .014), mat(k, .3, coat=.5)); [ball((x + s * .013, y - .076, 0), .007, mat(k, .3)) for s in (-1, 1)]; ball((x, y - .1, .012), (.008, .006, .005), mat('#fff'))
            else: cube((x, y - .1, 0), (.036, .05, .014), mat(k, .25, coat=.6), (0, U(-.3, .3), 0), .005)
def strand(c):
    k = 'strand' + c
    import kit
    if k in kit._mats: return kit._mats[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = 1
    co = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.bands_direction = 'DIAGONAL'; w.inputs['Scale'].default_value = 4.5; w.inputs['Distortion'].default_value = 3; w.inputs['Detail'].default_value = 1; w.inputs['Detail Scale'].default_value = .6; mx = n.new('ShaderNodeValToRGB')
    mx.color_ramp.elements[0].color = (*[v * .3 for v in lin(c)], 1); mx.color_ramp.elements[1].color = (*[min(1, v * 1.15) for v in lin(c)], 1); mx.color_ramp.elements[1].position = .55; l.new(co.outputs['Object'], w.inputs[0]); l.new(w.outputs[1], mx.inputs[0]); l.new(mx.outputs[0], b.inputs['Base Color']); kit._mats[k] = m; return m
def c_yarn():
    for v in bay(1.5, 1.5, .24, back='#4c4238', board='#c9bda6', rows=6):
        x = -.78
        while x < .75:
            c = R.choice(SOFT + BRIGHT); n = R.choice((2, 3, 4))
            m = strand(c)
            for i in range(n):
                for k in range(2 if R.random() < .85 else 1): ball((x + .1 * (i + .5) + U(-.006, .006), v + .062 + k * .08, -.1 + U(-.02, .02)), (.055, .045, .09), m, (U(-.2, .2), U(-.3, .3), U(-.5, .5)))
            x += .1 * n
def shadeh(h, k): return '#' + ''.join('%02x' % max(0, min(255, round(int(h[i:i + 2], 16) * k))) for i in (1, 3, 5)) if len(h) == 7 else h
def c_ribbon():
    for v in bay(1.5, 1.5, .16, back='#dcd6c8', board='#a99c84', rows=8):
        x = -.76
        while x < .75: r = U(.055, .078); c = R.choice(BRIGHT + SOFT + ['#f7c9d8', '#d9b45a']); tube((x + r, v + .018 + r, -.06), r, .05, mat(c, .3)); tube((x + r, v + .018 + r, -.034), r * .5, .004, mat('#f4f1e6', .5)); tube((x + r, v + .018 + r, -.0315), r * .2, .004, mat('#2a2622', .8)); x += 2 * r + .004
def c_beds():
    """folded covers and cushions, plastic round them"""
    for v in bay(2, 2, .5, back='#2d2824', board='#d8d3c6', rows=4):
        x = -1.03
        while x < 1:
            a = U(.4, .52); y = v + .02; c = R.sample(['#f1eee6', '#e6c9cf', '#bccbd6', '#e4d9c2', '#9fb0a0', '#8a5a66', '#51627a', '#f4e6d6', '#c9b6d2'], 4)
            while y < v + .4: t = U(.07, .11); cube((x + a / 2, y + t / 2, -.22), (a * .96, t * .97, .4), mat(R.choice(c), .3, coat=.35), (0, U(-.03, .03), 0), t * .45); y += t
            x += a
# --- shoe arcade
def shoe(x, y, z, s, c, sole, turn, kind):
    import mathutils
    M = mathutils.Matrix.Translation((x, y, z)) @ mathutils.Matrix.Rotation(turn, 4, 'Y')
    def lump(a, b, d, r, h, ro=.35): o = ball(tuple(M @ mathutils.Vector((a * s, b * s, d * s))), tuple(v * s for v in r), mat(h, ro)); o.rotation_euler = (0, turn, 0); return o
    lump(.02, .018, 0, (.145, .02, .05), sole, .5); lump(-.02, .045, 0, (.115, .04, .046), c); lump(.07, .038, 0, (.065, .03, .044), c); lump(-.075, .075, 0, (.052, .055, .04), c); lump(-.07, .118, 0, (.034, .014, .027), '#1b1a1a', .9)
    if kind: [cube(tuple(M @ mathutils.Vector(((.01 + i * .02) * s, (.088 - i * .009) * s, .0))), (.008 * s, .006 * s, .05 * s), mat('#f4f2ea', .7), (0, turn, -.5)) for i in range(4)]; lump(.0, .045, .042, (.05, .008, .01), sole)
    if kind == 2: tube(tuple(M @ mathutils.Vector((-.072 * s, .16 * s, 0))), .047 * s, .16 * s, mat(c, .4), (PI / 2, 0, 0)); tube(tuple(M @ mathutils.Vector((-.072 * s, .243 * s, 0))), .05 * s, .025 * s, mat('#efe9dc', 1), (PI / 2, 0, 0))
def s_shoes():
    for v in bay(2, 2, .3, back='#c9c4b8', board='#eceae2', rows=6):
        x = -.98
        while x < 1:
            c = R.choice(['#1f2126', '#f1efe8', '#6a4630', '#c9ccd0', '#a93530', '#2c4778', '#9a7a55', '#d98ba2', '#26262b', '#e6dfcd']); k = R.choice((0, 0, 1, 1, 1, 2)); so = '#f4f2ea' if k == 1 else shadeh(c, .5); t = -U(.5, 1.0); 
            for i in range(2): shoe(x + .1 + i * .085, v + .02, -.12 - i * .02, .95, c, so, t, k)
            x += .26
def s_boxes(seed=0, colours=('#f2f1ec', '#f2f1ec', '#ecebe6', '#f6f5f0', '#dfe3e6', '#c9b08a', '#2c3f6b', '#d8d2c2')):
    cube((0, 0, -.5), (1.6, 1.6, .02), mat('#2a2622', .9)); x = -.72
    while x < .7:
        a = U(.3, .34); y = -.6; top = U(.35, .6)
        while y < top:
            h = U(.105, .125); c = R.choice(colours); X = x + a / 2 + U(-.008, .008); z = -.1 + U(-.03, .03); tn = U(-.05, .05); cube((X, y + h * .4, z), (a * .95, h * .8, .19), mat(c, .7), (0, tn, 0), .001); cube((X, y + h * .84, z), (a * .97, h * .3, .196), mat(shadeh(c, .97), .7), (0, tn, 0), .001)
            if R.random() < .8: cube((X + a * .3 * R.choice((-1, 1)), y + h * .36, z + .097), (.06, .045, .002), mat('#ffffff', .6), (0, tn, 0)); cube((X + a * .27, y + h * .36, z + .0985), (.03, .006, .002), mat('#333', .6), (0, tn, 0))
            y += h
        x += a
def s_front():
    """shut wholesale front: white panel doors with aluminium frames, one with frosted glass, a wooden one (road view, June 2026)"""
    cube((0, 0, -.06), (3.2, 2.7, .02), mat('#dfdfda', .6)); al = mat('#b8bcc0', .3, .8)
    for i, k in enumerate(('panel', 'glass', 'panel', 'wood')):
        x = -1.125 + i * .75; m = {'panel': mat('#eceae3', .5), 'glass': mat('#8fa0a6', .12, coat=1), 'wood': mat('#8d6238', .5)}[k]; cube((x, -.05, -.03), (.68, 2.35, .03), m)
        for s in (-1, 1): cube((x + s * .355, -.05, 0), (.04, 2.45, .05), al)
        cube((x, 1.17, 0), (.75, .05, .05), al); cube((x + .25, -.15, .01), (.03, .16, .04), mat('#777', .2, 1))
        if k == 'glass': cube((x, -.2, 0), (.68, .05, .04), al); cube((x + .05, .35, -.012), (.3, .42, .003), mat('#f3f2ec', .7)); [cube((x + .05, .48 - q * .06, -.009), (.22, .014, .002), mat('#44536a', .7)) for q in range(5)]
        if k == 'panel': cube((x - .1, .3, -.012), (.2, .28, .003), mat(R.choice(['#f7e58a', '#fff']), .7)); [cube((x - .1, .39 - q * .05, -.009), (.15, .012, .002), mat('#a33', .7)) for q in range(4)]
def slats(word, w, face='gothic', c='#dfe6e2'):
    cube((0, 0, -.12), (w + .2, 1.2, .02), mat('#1d2a25', .8)); n = int(w / .1); [cube((-w / 2 + (i + .5) * w / n, 0, -.06), (.045, 1.2, .1), mat('#4d6459', .4, .3)) for i in range(n)]; text(word, 0, 0, .6, mat(c, .35, .3), face, .0, .09, w * .82, bevel=.004)
def s_sign(k): slats(f'동대문 신발도매상가  {k}동', 9)
def s_b(k, c): cube((0, 0, -.02), (9.4, 1.2, .04), mat('#d5d6d2', .7)); text('신 발 도 매 상 가', -.8, 0, .66, mat('#4a4c50', .4, .4), 'black', 0, .12, 6.4, bevel=.004); text(k + ' 동', 3.5, 0, .7, mat(c, .4, .2), 'black', 0, .12, 1.4, bevel=.004)
# --- cloth of awnings, sagging a little between its arms; the hanging hem is the lowest part
def awn(stripes):
    """stripes: list of (width, colour) repeated over 1.2 m"""
    from PIL import Image, ImageDraw
    p = f'/tmp/bk/awn{abs(hash(str(stripes)))}.png'; im = Image.new('RGB', (600, 64)); d = ImageDraw.Draw(im); x = 0; i = 0
    while x < 600: w, c = stripes[i % len(stripes)]; d.rectangle([x, 0, x + w * 500 - 1, 64], fill=c); x += w * 500; i += 1
    im.save(p); n, m = 72, 40; V = []; F = []
    for j in range(m + 1):
        for i in range(n + 1): u, v = i / n, j / m; V.append((-.6 + 1.2 * u, -.9 + 1.8 * v, -.02 * math.sin(v * PI) * (1 + .4 * math.sin(u * 6.283)) + .006 * math.sin(u * 6.283 * 2 + v * 3) * math.sin(v * PI) + .003 * math.sin(u * 60 + 5 * v) * math.exp(-((v - .1) ** 2) * 60)))
    for j in range(m):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new('a'); me.from_pydata(V, [], F); uv = me.uv_layers.new(); [setattr(p, 'use_smooth', True) for p in me.polygons]
    for l in me.loops: c = me.vertices[l.vertex_index].co; uv.data[l.index].uv = ((c.x + .6) / 1.2, .5)
    put(bpy.data.objects.new('a', me), mat('#ffffff', .8, image=p)); [cube((x, 0, -.004), (.006, 1.8, .003), mat('#6b6b66', .8)) for x in (-.6, .6)]; dirt(.5, (3, .8))
def dirt(a, sc=(5, .7)):
    m = bpy.data.materials.new('dirt'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (.05, .042, .034, 1); b.inputs['Roughness'].default_value = 1
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (*sc, 1); mp.inputs['Location'].default_value = (U(0, 50), U(0, 50), 0); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .7
    rp = n.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value = .5; rp.inputs['From Max'].default_value = .85; rp.inputs['To Max'].default_value = a; l.new(co.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], nz.inputs[0]); l.new(nz.outputs[0], rp.inputs[0]); l.new(rp.outputs[0], b.inputs['Alpha'])
    me = bpy.data.meshes.new('d'); me.from_pydata([(-6, -2, 0), (6, -2, 0), (6, 2, 0), (-6, 2, 0)], [], [(0, 1, 2, 3)]); put(bpy.data.objects.new('d', me), m, (0, 0, .5)).visible_shadow = False
def shutter():
    n = 26; [tube((0, -1.25 + (i + .5) * 2.5 / n, -.02), .05, 2.6, mat('#c2c6c8', .35, .5), (0, PI / 2, 0)) for i in range(n)]; cube((0, -1.2, .03), (2.6, .09, .05), mat('#8b9094', .3, .7)); cube((0, 0, -.05), (2.8, 2.8, .02), mat('#5d6163')); dirt(.6)
def tarp():
    drape(0, 2.1, -1.1, 1.1, '#dcdcdc', 5, 0); [cube((0, y, .055), (2.2, .012, .012), mat('#d8d2c0', .8), (0, 0, U(-.04, .04))) for y in (-.35, .2)]; dirt(.5)
G, W0, PK, NV = '#1f7a5c', '#dfe3da', '#e0a59d', '#3b3a5e'
TILES = { # name: (make, width m, height m, texels across, texels up, from above?)
 'shelf': (t_shelf, 2, 2, 512, 512, 0), 'pens': (t_pens, 2, 2, 512, 512, 0), 'hang': (t_hang, 1.2, 1.2, 384, 384, 0), 'cards': (t_cards, 1.2, 1.2, 384, 384, 0),
 'packs': (t_packs, 1.2, 1.2, 384, 384, 1), 'boxes': (t_boxes, 1.2, 1.2, 384, 384, 1), 'mixed': (t_mixed, 1.2, 1.2, 384, 384, 1), 'balls': (t_balls, 1.2, 1.2, 384, 384, 1), 'cartons': (t_cartons, 1.2, .8, 384, 256, 0),
 'plush': (t_plush, 2, 2, 384, 384, 0), 'bags': (t_bags, 2, 2, 384, 384, 0), 'capsule': (t_capsule, .5, 1.24, 128, 316, 0), 'box1': (t_box1, .5, .32, 128, 80, 0),
 'bolts': (c_bolts, 2, 2, 512, 512, 0), 'rolls': (c_rolls, 2, 2, 512, 512, 0), 'drapes': (c_drapes, 2, 2, 512, 512, 0), 'swatch': (c_swatch, 1.5, 1.5, 384, 384, 0), 'tubes': (c_tubes, 1.5, 1.5, 384, 384, 0), 'beads': (c_beads, 1.2, 1, 384, 320, 1), 'strings': (c_strings, 1.2, .9, 384, 288, 0), 'charms': (c_charms, 1.2, 1.2, 384, 384, 0), 'yarn': (c_yarn, 1.5, 1.5, 384, 384, 0), 'ribbon': (c_ribbon, 1.5, 1.5, 384, 384, 0), 'beds': (c_beds, 2, 2, 384, 384, 0),
 'shoes': (s_shoes, 2, 2, 512, 512, 0), 'shoebox': (s_boxes, 1.3, 1.2, 384, 356, 0), 'front': (s_front, 3, 2.5, 512, 428, 0), 'nameA': (lambda: s_b('A', '#2f4f7f'), 9, 1.1, 1024, 128, 0), 'nameB': (lambda: s_b('B', '#3f8a72'), 9, 1.1, 1024, 128, 0), 'nameC': (lambda: s_sign('C'), 9, 1.1, 1024, 128, 0), 'nameD': (lambda: s_sign('D'), 9, 1.1, 1024, 128, 0),
 'awn0': (lambda: awn([(.12, G), (.12, W0)]), 1.2, 1.8, 192, 256, 0), 'awn1': (lambda: awn([(.1, PK), (.1, '#3f8a76')]), 1.2, 1.8, 192, 256, 0), 'awn2': (lambda: awn([(.05, W0), (.012, NV), (.012, W0), (.012, NV), (.012, W0), (.012, '#6d7a48'), (.01, W0)]), 1.2, 1.8, 192, 256, 0), 'awn3': (lambda: awn([(.08, '#24262b'), (.08, '#f0efea')]), 1.2, 1.8, 192, 256, 0), 'awn4': (lambda: awn([(1.2, '#e2e2e2')]), 1.2, 1.8, 192, 256, 0), 'awn5': (lambda: awn([(.03, '#1f8f8c'), (.03, '#174a5e')]), 1.2, 1.8, 192, 256, 0),
 'shutter': (shutter, 2.4, 2.4, 256, 256, 0), 'tarp': (tarp, 2, 2, 256, 256, 0),
}
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:] or list(TILES)
    for k in pick:
        make, w, h, px, py, top = TILES[k]; reset(); R.seed(k); make()
        if top: light(.42, 1.75, (-.25, .45, 1), .6)
        elif k in ('shelf', 'pens', 'hang', 'bolts', 'rolls', 'drapes', 'swatch', 'beds'): light(.5, 1.5, (-.15, .75, 1), .7)
        else: light(.62, 2.0, (-.25, .7, 1), .5)
        q = 2 if px < 900 else 1.5; shoot(f'{out}/{k}.png', w, h, round(px * q), round(py * q), samples=32, depth=1 if top else None)
