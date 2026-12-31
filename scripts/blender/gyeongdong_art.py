"""The picture sheet of the herb street: heaps (gyeongdong_heaps.py), a rendered herb shop, dancheong, paving, shutters, wood, price tags.
Own work, no photographs, no real shop names. MIT License.   python scripts/blender/gyeongdong_art.py OUT_DIR HEAPS_DIR FONTS_DIR public/markets/sheets"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 1024
HERBS = ['licorice', 'angelica', 'astragalus', 'peony', 'atractylodes', 'goji', 'cornus', 'omija', 'jujube', 'ophiopogon', 'cassia', 'reishi', 'cinnamon', 'ginseng', 'peel']
NAMES = ['감초', '당귀', '황기', '작약', '백출', '구기자', '산수유', '오미자', '대추', '맥문동', '결명자', '영지', '계피', '수삼', '진피']
RECT = {'white': (964, 4, 1020, 28), 'wood': (964, 36, 1020, 292), 'pine': (964, 300, 1020, 428), 'stone': (964, 436, 1020, 572),
        'beam': (0, 578, 512, 670), 'arms': (516, 578, 764, 670), 'plank': (768, 578, 1022, 670), 'inside': (2, 802, 446, 1022), 'pave': (450, 802, 670, 1022), 'road': (674, 802, 894, 1022), 'shutter': (898, 802, 1022, 926), 'bags': (898, 930, 1022, 1022)}
herb = lambda i: (i % 5 * 192 + 2, i // 5 * 192 + 2, i % 5 * 192 + 190, i // 5 * 192 + 190)
tag = lambda i: (i % 8 * 128 + 2, 674 + i // 8 * 64, i % 8 * 128 + 126, 674 + i // 8 * 64 + 60)


def uv(r): return (r[0] / S, r[3] / S, r[2] / S, r[1] / S)       # u0, v0 (bottom), u1, v1 (top); v runs downwards as in glTF


def grain(im, k, seed=1, sx=1, sy=1):
    a = np.asarray(im).astype(float); r = np.random.default_rng(seed); n = r.normal(0, 1, (math.ceil(a.shape[0] / sy), math.ceil(a.shape[1] / sx))); n = np.asarray(Image.fromarray(n.astype(np.float32)).resize((a.shape[1], a.shape[0]), Image.BICUBIC))
    return Image.fromarray(np.clip(a * (1 + k * n[..., None]), 0, 255).astype(np.uint8))


def wood(w, h, base, seed, vertical=True, k=.16):
    im = Image.new('RGB', (w, h), base); im = grain(im, k * .6, seed, 1 if vertical else 40, 40 if vertical else 1); im = grain(im, k * .5, seed + 1, 3 if vertical else 90, 90 if vertical else 3); return grain(im, .04, seed + 2)


def beam(w, h):
    """a painted beam: ends with lotus and bands, medallions between, a dragon board in the middle"""
    q = 4; im = Image.new('RGB', (w * q, h * q), '#2f6a58'); d = ImageDraw.Draw(im); W, H = w * q, h * q
    def ring(x, y, r, cols):
        for i, c in enumerate(cols): k = r * (1 - i / len(cols)); d.ellipse((x - k, y - k, x + k, y + k), fill=c)
    d.rectangle((0, 0, W, H * .13), fill='#1d4438'); d.rectangle((0, H * .87, W, H), fill='#1d4438')
    for x in range(0, W, 22 * q // 2):
        for y in (H * .065, H * .935): ring(x, y, H * .045, ['#e8dcc0', '#b9402e'])
    for m in (0, 1):
        X = lambda x: W - x if m else x
        def bar(a, b, c): d.rectangle((min(X(a), X(b)), H * .14, max(X(a), X(b)), H * .86), fill=c)
        for i, c in enumerate(['#b8402c', '#e9dfc4', '#2c5a9a', '#7fb0d0', '#e9dfc4', '#2f6a58', '#d98a35']): bar(i * 9 * q, (i + 1) * 9 * q, c)
        for k in range(3):
            x = X((100 + k * 44) * q); ring(x, H / 2, H * .30, ['#e9dfc4', '#c0452f', '#e88f7a', '#e9dfc4', '#2c5a9a', '#7fb0d0', '#e3b34a'])
            for a in range(8): t = a * math.pi / 4; ring(x + math.cos(t) * H * .215, H / 2 + math.sin(t) * H * .215, H * .055, ['#e9dfc4', '#b8402c' if a % 2 else '#2f7a5c'])
            for s in (-1, 1): ring(X((100 + k * 44 + 22) * q), H / 2 + s * H * .25, H * .1, ['#e9dfc4', '#3f8a6a', '#a8d0a8']); ring(X((100 + k * 44 + 22) * q), H / 2, H * .07, ['#e3b34a', '#b8402c'])
    a, b = W * .43, W * .57; d.rectangle((a, H * .14, b, H * .86), fill='#e9dfc4'); d.rectangle((a + 5 * q, H * .19, b - 5 * q, H * .81), fill='#23487c')
    P = [(a + 14 * q + i * (b - a - 28 * q) / 60, H / 2 + math.sin(i / 60 * 12) * H * .13) for i in range(61)]
    for c, k in (('#e3b34a', 9), ('#c98a2c', 5), ('#f2dc92', 2)): d.line(P, fill=c, width=k * q, joint='curve')
    for i in range(4, 60, 6): d.line((P[i], (P[i][0] + 3 * q, P[i][1] + (12 if i % 12 else -12) * q)), fill='#e3b34a', width=2 * q)
    ring(P[-1][0], P[-1][1], 7 * q, ['#f2dc92', '#c98a2c']); return grain(im.resize((w, h), Image.LANCZOS), .05, 4)


def arms(w, h):
    """the faces of the brackets: green arms with white and orange edges, blocks with flowers"""
    q = 4; im = Image.new('RGB', (w * q, h * q), '#1f4a3c'); d = ImageDraw.Draw(im); H = h * q
    d.rectangle((0, 0, w * q, H * .5), fill='#2f7058'); d.rectangle((0, H * .03, w * q, H * .07), fill='#e9dfc4'); d.rectangle((0, H * .40, w * q, H * .44), fill='#e9dfc4'); d.rectangle((0, H * .44, w * q, H * .5), fill='#c96a34')
    for x in range(0, w * q, 31 * q):
        d.polygon([(x + 4 * q, H * .36), (x + 15 * q, H * .13), (x + 26 * q, H * .36)], fill='#e9dfc4'); d.polygon([(x + 7 * q, H * .35), (x + 15 * q, H * .18), (x + 23 * q, H * .35)], fill='#b8402c')
        d.rectangle((x, H * .5, x + 31 * q, H), fill='#275a86' if x // (31 * q) % 2 else '#2f7058'); d.rectangle((x + 2 * q, H * .54, x + 29 * q, H * .96), outline='#e9dfc4', width=q)
        for a in range(6): t = a * math.pi / 3; X, Y = x + 15.5 * q + math.cos(t) * 7 * q, H * .75 + math.sin(t) * 7 * q; d.ellipse((X - 5 * q, Y - 5 * q, X + 5 * q, Y + 5 * q), fill='#d88a7a' if a % 2 else '#e9dfc4')
        d.ellipse((x + 11 * q, H * .75 - 4 * q, x + 20 * q, H * .75 + 5 * q), fill='#e3b34a')
    return grain(im.resize((w, h), Image.LANCZOS), .05, 5)


def paving(w, h):
    """two metres of the pavement: sand coloured blocks of 20 by 10 cm in bond, a brown square pattern is laid by the tint of single tiles"""
    q = 2; im = Image.new('RGB', (w * q, h * q), '#968c78'); d = ImageDraw.Draw(im); r = random.Random(3); bw, bh = w * q / 10, h * q / 20
    for j in range(20):
        for i in range(-1, 10):
            x = (i + (j % 2) * .5) * bw; k = r.uniform(.88, 1.06); c = tuple(int(v * k) for v in (203, 190, 160)); d.rectangle((x + 1.2, j * bh + 1.2, x + bw - 1.2, j * bh + bh - 1.2), fill=c)
            if i < 0: d.rectangle((x + 10 * bw + 1.2, j * bh + 1.2, x + 11 * bw - 1.2, j * bh + bh - 1.2), fill=c)
    return grain(grain(im.resize((w, h), Image.LANCZOS), .04, 7), .06, 8, 40, 40)


def road(w, h):
    q = 2; im = Image.new('RGB', (w * q, h * q), '#50464a'); d = ImageDraw.Draw(im); r = random.Random(4); bw, bh = w * q / 10, h * q / 20
    for j in range(20):
        for i in range(-1, 11):
            x = (i + (j % 2) * .5) * bw; k = r.uniform(.84, 1.1); c = tuple(int(v * k) for v in r.choice([(124, 98, 100), (112, 90, 94), (132, 104, 102)])); d.rectangle((x + 1.2, j * bh + 1.2, x + bw - 1.2, j * bh + bh - 1.2), fill=c)
    return grain(grain(im.resize((w, h), Image.LANCZOS), .05, 9), .07, 10, 50, 50)


def shutter(w, h):
    """the striped roller shutters of the street: thin coloured lines on ivory slats"""
    im = Image.new('RGB', (w, h), '#d9d4c4'); d = ImageDraw.Draw(im)
    for y in range(0, h, 4): d.line((0, y, w, y), fill='#a9a492'); d.line((0, y + 1, w, y + 1), fill='#efebdf')
    for y, c in [(8, '#c23a30'), (16, '#d98a2c'), (24, '#2f6fae'), (44, '#d9b52c'), (52, '#c23a30'), (60, '#3a8a55'), (80, '#2f6fae'), (88, '#d98a2c'), (96, '#c23a30'), (112, '#d9b52c')]: d.rectangle((0, y + 1, w, y + 3), fill=c)
    im = grain(im, .05, 11, 3, 30); return im


def bags(w, h):
    """clear bags of dried herbs side by side on a shelf, each with a white label"""
    q = 4; im = Image.new('RGB', (w * q, h * q), '#3a3128'); d = ImageDraw.Draw(im); r = random.Random(6); cols = ['#c9a45e', '#8a6236', '#d9c08a', '#7c2a24', '#a97c66', '#5f4a2e', '#b98a45']
    for j in range(2):
        for i in range(5):
            x, y = (i * 25 + 1) * q, (j * 46 + 4) * q; c = cols[(i * 3 + j * 2) % 7]; d.rounded_rectangle((x, y, x + 23 * q, y + 41 * q), 5 * q, fill=c)
            for _ in range(130): a, b = x + r.uniform(1, 21) * q, y + r.uniform(2, 38) * q; k = r.uniform(.6, 1.35); d.ellipse((a, b, a + 2.2 * q, b + 1.4 * q), fill=tuple(int(min(255, int(c[n:n + 2], 16) * k)) for n in (1, 3, 5)))
            d.line((x + 4 * q, y + 3 * q, x + 6 * q, y + 37 * q), fill='#f4efe4', width=q); d.rectangle((x + 5 * q, y + 14 * q, x + 18 * q, y + 25 * q), fill='#f4f1e8'); d.line((x + 7 * q, y + 18 * q, x + 16 * q, y + 18 * q), fill='#333', width=2 * q); d.line((x + 7 * q, y + 22 * q, x + 14 * q, y + 22 * q), fill='#a33', width=q)
    return im.resize((w, h), Image.LANCZOS)


def tags(fonts):
    out = []
    for i, n in enumerate(NAMES):
        q = 4; im = Image.new('RGB', (124 * q, 60 * q), '#f6f3ea'); d = ImageDraw.Draw(im); c = '#2f78b8' if i % 3 else '#3a9a56'; d.rectangle((0, 0, 124 * q, 9 * q), fill=c); f = ImageFont.truetype(fonts + '/NanumBrushScript-Regular.ttf', (44 if len(n) < 3 else 38) * q); g = ImageFont.truetype(fonts + '/NanumPenScript-Regular.ttf', 17 * q)
        d.text((62 * q, 30 * q), n, '#1a1a1a', f, 'mm'); d.text((62 * q, 52 * q), '국산' if i % 4 != 2 else '국산 햇것', '#b02a24', g, 'mm'); out.append(im.rotate(0).resize((124, 60), Image.LANCZOS))
    return out


def shop(path):
    """a herb shop seen from the street: a wall of small drawers, jars, paper bags on strings, a counter with scales, fluorescent light"""
    import bpy
    from gyeongdong_heaps import paint, lin
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 64; s.cycles.use_denoising = False; s.cycles.device = 'CPU'; s.render.resolution_x, s.render.resolution_y = 888, 440; s.view_settings.view_transform = 'Standard'
    M = {}
    def mat(k, c, r=.6, e=0, metal=0):
        if k not in M:
            m = M[k] = bpy.data.materials.new(k); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*lin(c), 1); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = metal
            if e: p.inputs['Emission Color'].default_value = (1, .95, .85, 1); p.inputs['Emission Strength'].default_value = e
        return M[k]
    def box(x, y, z, w, d, h, m):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), scale=(w, d, h)); o = bpy.context.object; o.data.materials.append(m)
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(w, d, h) * .06; return o
    def cyl(x, y, z, r, h, m): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z + h / 2), vertices=20); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
    r = random.Random(2); wd, wd2, brass = mat('wd', '7a4a26'), mat('wd2', '5c3419'), mat('br', 'c9a54a', .3, 0, 1)
    box(0, 3.1, 0, 5, .1, 3, mat('wall', 'd8cdb4')); box(0, 1.5, -.1, 5, 3.4, .1, mat('fl', '8c8274')); box(0, 1.5, 2.75, 5, 3.4, .1, mat('ce', 'e4dfd2'))
    for x in (-2.35, 2.35): box(x, 1.5, 0, .1, 3.4, 2.8, mat('wall', 'd8cdb4'))
    box(-.2, 2.85, 0, 2.5, .34, 2.0, wd2)
    for i in range(12):
        for j in range(9): x, z = -1.34 + i * .207, .12 + j * .205; box(x, 2.66, z, .19, .04, .185, wd); cyl(x, 2.62, z + .08, .012, .02, brass); box(x, 2.635, z + .12, .08, .012, .035, mat('lb', 'efe7d2'))
    cols = ['c9a45e', '8a2018', 'd9c08a', '5a1a20', 'a97c66', '3a2a18', 'e0b050']
    for side, xs in ((1, (1.35, 2.2)), (-1, (-2.25, -1.62))):
        for k in range(6):
            z = .35 + k * .38; box(sum(xs) / 2, 2.8, z - .03, xs[1] - xs[0], .4, .03, wd); x = xs[0] + .09
            while x < xs[1]: c = r.choice(cols); cyl(x, 2.72, z, .06, .2, mat('j' + c, c, .25)); cyl(x, 2.72, z + .2, .055, .035, mat('lid', 'b8322a')); x += .145
    for i in range(16):
        x = -1.3 + i * .15; box(x, 2.8, 2.03, .12, .2, r.uniform(.18, .34), mat('bx%d' % (i % 5), ['a8231f', 'c9a23a', '4a2a18', 'd8cdb4', '7a1a3a'][i % 5]))
    for i in range(13): x = -2 + i * .33; h = r.uniform(.22, .34); box(x, 1.7 + r.uniform(-.2, .2), 2.32 - h / 2, .2, .1, h, mat('pb%d' % (i % 2), ['e6dcc0', 'cdb68a'][i % 2])); cyl(x, 1.7, 2.4, .004, .4, mat('st', '555555'))
    box(.35, 1.75, 0, 1.9, .55, .92, wd); box(.35, 1.75, .92, 2, .62, .04, mat('top', 'c9b48c', .3)); box(.1, 1.7, .96, .3, .26, .09, mat('sc', 'd8dadc', .3)); box(.1, 1.72, 1.05, .32, .28, .015, mat('sc2', 'aab0b4', .2, 0, 1)); box(.9, 1.7, .96, .35, .25, .2, mat('bx0', 'a8231f'))
    for i in range(9): x = -2.05 + i * .5; cyl(x, 1.0, 0, .2, .42, mat('sk', 'd9d6cc', .3)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.19, location=(x, 1.0, .4), scale=(1, 1, .5)); bpy.context.object.data.materials.append(paint('h%d' % i, cols[i % 7], cols[(i + 2) % 7], scale=80)); box(x, .84, .52, .16, .01, .09, mat('tg', 'f6f3ea'))
    for x in (-1, 1.1): box(x, 1.5, 2.68, 1.2, .1, .05, mat('tube', 'ffffff', .5, 14))
    a = bpy.data.objects.new('k', bpy.data.lights.new('k', 'AREA')); a.data.energy = 60; a.data.size = 2.5; a.location = (0, -.6, 2.3); a.rotation_euler = (1.0, 0, 0); s.collection.objects.link(a)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .33, .3, 1)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; c.location = (0, -2.6, 1.5); c.rotation_euler = (math.pi / 2 - .04, 0, 0); c.data.sensor_width = 36; c.data.lens = 40; s.render.filepath = path; bpy.ops.render.render(write_still=True)


def sheet(out, heaps, fonts):
    im = Image.new('RGB', (S, S), '#ffffff')
    def put(r, p):
        w, h = r[2] - r[0], r[3] - r[1]; p = p.convert('RGB').resize((w, h), Image.LANCZOS) if p.size != (w, h) else p.convert('RGB')
        for m in (2, 1): im.paste(p.resize((w + 2 * m, h + 2 * m)), (r[0] - m, r[1] - m))       # a rim of the same colours, so that the smaller steps do not mix neighbours
        im.paste(p, r[:2])
    for i, n in enumerate(HERBS): put(herb(i), Image.open(f'{heaps}/{n}.png').convert('RGB').filter(ImageFilter.GaussianBlur(.4)))
    for i, t in enumerate(tags(fonts)): put(tag(i), t)
    size = lambda k: (RECT[k][2] - RECT[k][0], RECT[k][3] - RECT[k][1])
    put(RECT['wood'], wood(*size('wood'), '#6b4630', 1)); put(RECT['pine'], wood(*size('pine'), '#b98a58', 5)); put(RECT['stone'], grain(grain(Image.new('RGB', size('stone'), '#b9b5ac'), .10, 2), .05, 3, 6, 6)); put(RECT['beam'], beam(*size('beam'))); put(RECT['arms'], arms(*size('arms')))
    p = wood(*size('plank'), '#7c4c32', 9, False); d = ImageDraw.Draw(p)
    for y in range(0, 92, 23): d.line((0, y, 254, y), fill='#3a2115', width=2)
    put(RECT['plank'], p); put(RECT['pave'], paving(*size('pave'))); put(RECT['road'], road(*size('road'))); put(RECT['shutter'], shutter(*size('shutter'))); put(RECT['bags'], bags(*size('bags')))
    if not os.path.exists(out + '/shop.png'): shop(out + '/shop.png')
    put(RECT['inside'], Image.open(out + '/shop.png')); im.save(out + '/herb-sheet.png'); im.save(out + '/herb-sheet.webp', quality=88, method=6)



# the sheet of the market lanes. Goods and tags lie as on the herb sheet, so that one shader reads both
GOODS = ['apple', 'tangerine', 'pear', 'persimmon', 'onion', 'potato', 'sweetpotato', 'garlic', 'carrot', 'radish', 'greenchilli', 'redchilli', 'cabbage', 'scallion', 'mushroom']
PRICES = [('사과', '5,000'), ('귤', '5,000'), ('배', '10,000'), ('단감', '5,000'), ('양파', '3,000'), ('감자', '3,000'), ('고구마', '5,000'), ('마늘', '5,000'), ('당근', '2,000'), ('무', '2,000'), ('풋고추', '2,000'), ('홍고추', '3,000'), ('배추', '3,000'), ('대파', '3,000'), ('표고', '5,000')]   # won for one basket (추정)
GATES = {'white': (964, 4, 1020, 28), 'wood': (964, 36, 1020, 292), 'steel': (964, 300, 1020, 428), 'scale': (964, 436, 1020, 504), 'clad': (2, 578, 190, 670), 'pine': (194, 578, 446, 670), 'board': (450, 578, 702, 670), 'glass': (706, 578, 830, 670), 'glow': (834, 578, 958, 670),
         'store': (2, 804, 446, 1022), 'louvre': (450, 804, 638, 910), 'roller': (450, 914, 638, 1022), 'carton': (642, 804, 766, 896), 'foam': (642, 900, 766, 962), 'tub': (642, 966, 766, 1022), 'net': (770, 804, 894, 924), 'bagged': (770, 928, 894, 1022), 'stripe': (898, 804, 1022, 900), 'fridge': (898, 904, 1022, 1022)}


def store(path):
    """a greengrocer and dried goods shop seen from the lane: steel shelves with cartons and bags, strings of bags, a freezer, bare lamps. Quite dark at the back"""
    import bpy
    from gyeongdong_heaps import paint, lin
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; s.cycles.device = 'CPU'; s.render.resolution_x, s.render.resolution_y = 888, 436; s.view_settings.view_transform = 'Standard'
    M, r = {}, random.Random(7)
    def mat(c, rough=.6, e=0, metal=0):
        k = (c, rough, e, metal)
        if k not in M:
            m = M[k] = bpy.data.materials.new(c); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*lin(c), 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
            if e: p.inputs['Emission Color'].default_value = (1, .96, .86, 1); p.inputs['Emission Strength'].default_value = e
        return M[k]
    def box(x, y, z, w, d, h, m, turn=0):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), scale=(w, d, h), rotation=(0, 0, turn)); o = bpy.context.object; o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = min(w, d, h) * .07; return o
    def ball(x, y, z, q, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, z), scale=q, segments=16, ring_count=10); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
    box(0, 3.4, 0, 6, .1, 3, mat('b9b3a4')); box(0, 1.6, -.1, 6, 4, .1, mat('77726a')); box(0, 1.6, 2.75, 6, 4, .1, mat('8f897c'))
    for x in (-2.75, 2.75): box(x, 1.6, 0, .1, 4, 2.8, mat('a9a394'))
    card, bagc = ['b98f5c', 'a87c4a', 'c79f6c', 'b08a5a', 'd9d3c4'], ['c9352c', 'd9b23a', 'e9e4d8', '3f7f4a', 'c98a3a', '7a3a22', '2f5fa0']
    for x0, x1, back in ((-2.6, -.95, 3.05), (-.8, .75, 3.1), (.95, 2.6, 3.05)):                              # shelves
        for x in (x0, x1): box(x, back - .22, 0, .04, .04, 2.3, mat('9aa0a6', .4, 0, .6)); box(x, back + .22, 0, .04, .04, 2.3, mat('9aa0a6', .4, 0, .6))
        for k in range(5):
            z = .18 + k * .46; box((x0 + x1) / 2, back, z, x1 - x0, .46, .03, mat('a7adb2', .4, 0, .5)); x = x0 + .06
            while x < x1 - .16:
                if (k + int(x * 3)) % 3: w = r.uniform(.24, .38); w = min(w, x1 - x - .02); box(x + w / 2, back - .02, z + .03, w - .02, .34, r.uniform(.2, .36), mat(r.choice(card)), r.uniform(-.06, .06)); box(x + w / 2, back - .2, z + .1, w * .5, .02, .07, mat(r.choice(['c9352c', '2f7a4a', 'f2efe4'])))
                else: w = .15; ball(x + w / 2, back - .1, z + .15, (.075, .07, .125), mat(r.choice(bagc), .25))
                x += w
    for i in range(24):                                                                                        # flat bags of dried goods on a rail
        x = -2.55 + i * .222; w, h = r.uniform(.15, .2), r.uniform(.24, .36); c = bagc[i * 3 % 7] if i % 3 else 'd9c9a0'; o = box(x, 1.95 + r.uniform(-.12, .12), 2.38 - h, w, .07, h, paint('b%d' % i, c, card[i % 5], scale=26), r.uniform(-.25, .25)); o.modifiers['b'].width = .03; o.modifiers['b'].segments = 3; box(x, 1.86, 2.2, w * .55, .01, .05, mat('f2efe4'))
    box(1.7, 2.0, 0, 1.5, .62, .84, mat('e8eaec', .25)); box(1.7, 2.0, .84, 1.5, .62, .03, mat('9fb4c0', .1)); box(1.7, 1.68, .3, 1.1, .01, .2, mat('2f6fb0'))
    box(-1.55, 1.9, 0, 1.6, .7, .7, mat('6f5a44')); box(-1.55, 1.9, .7, 1.7, .8, .03, mat('c9b48c'))
    for i in range(7): x = -2.2 + i * .23; h = r.uniform(.14, .3); box(x, 1.9 + r.uniform(-.1, .1), .73, .19, .28, h, mat(r.choice(card + bagc)), r.uniform(-.2, .2))
    for i in range(10): x = -2.3 + i * .5; ball(x, 1.35, .2, (.22, .2, .24), mat(['e6e2d6', 'c9542c', 'dfd9ca', 'b8322a', 'e9c23a'][i % 5], .4))
    for x in (-1.5, .1, 1.6): box(x, 1.7, 2.66, 1.1, .09, .05, mat('ffffff', .5, 11))
    for i in range(5): x = -2 + i; box(x, 1.0, 2.35, .006, .006, .4, mat('222222')); ball(x, 1.0, 2.3, (.05, .05, .065), mat('fff4d8', .5, 26))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.22, .22, .22, 1)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; c.location = (0, -2.7, 1.4); c.rotation_euler = (math.pi / 2 - .02, 0, 0); c.data.sensor_width = 36; c.data.lens = 38; s.render.filepath = path; bpy.ops.render.render(write_still=True)


def gates_sheet(out, fonts, kit):
    """kit: public/markets/sheets, the pictures of vegetables, fruit, cartons and shutters that all markets share (scripts/markets/raw_goods.py, shop_parts.py)"""
    import json, re
    im = Image.new('RGB', (S, S), '#ffffff'); q = 4
    def put(r, p):
        w, h = r[2] - r[0], r[3] - r[1]; p = p.convert('RGB').resize((w, h), Image.LANCZOS) if p.size != (w, h) else p.convert('RGB')
        for m in (2, 1): im.paste(p.resize((w + 2 * m, h + 2 * m)), (r[0] - m, r[1] - m))
        im.paste(p, r[:2])
    size = lambda k: (GATES[k][2] - GATES[k][0], GATES[k][3] - GATES[k][1])
    def cell(sheet, name, bg=None):
        at = int(re.search(r'"?%s"?: \{ ?"?at"?: (\d+)' % name, open(f'{kit}/{sheet}.js').read()).group(1)); p = Image.open(f'{kit}/{sheet}.webp').convert('RGBA').crop((at % 4 * 256 + 2, at // 4 * 192 + 2, at % 4 * 256 + 254, at // 4 * 192 + 190))
        if bg: b = Image.new('RGBA', p.size, bg); b.alpha_composite(p); p = b
        return p.convert('RGB')
    for i, n in enumerate(GOODS): put(herb(i), cell('raw', n).crop((32, 0, 220, 188)))
    for i, (n, w) in enumerate(PRICES):                                                          # written by hand on cardboard, white or yellow card
        bg = ['#c39a66', '#f4f1e6', '#f0d23a', '#c39a66', '#f4f1e6'][i % 5]; t = grain(Image.new('RGB', (124 * q, 60 * q), bg), .03, 40 + i, 60, 2); d = ImageDraw.Draw(t); f = ImageFont.truetype(fonts + '/NanumBrushScript-Regular.ttf', 27 * q); g = ImageFont.truetype(fonts + '/NanumBrushScript-Regular.ttf', 34 * q)
        d.text((62 * q, 15 * q), n if i % 2 else '국산 ' + n, '#1a1a1a', f, 'mm'); d.text((62 * q, 42 * q), w, '#b3221c', g, 'mm', stroke_width=q // 2, stroke_fill='#b3221c'); put(tag(i), t)
    put(GATES['wood'], wood(*size('wood'), '#6b4630', 1)); put(GATES['steel'], grain(grain(Image.new('RGB', size('steel'), '#b9bfc2'), .06, 31, 1, 40), .04, 32, 14, 14)); put(GATES['scale'], cell('shop', 'scale', '#5a5650').crop((40, 10, 212, 186)))
    p = wood(*size('clad'), '#9c5644', 21); d = ImageDraw.Draw(p)                   # red stained boards, upright
    for x in range(0, 188, 9): d.line((x, 0, x, 92), fill='#6a3529')
    put(GATES['clad'], p); p = wood(*size('pine'), '#b39068', 22, False, .07); d = ImageDraw.Draw(p)
    for y in range(0, 92, 23): d.line((0, y, 252, y), fill='#7d5a38')
    put(GATES['pine'], p); p = wood(*size('board'), '#4e3324', 23, False); d = ImageDraw.Draw(p)
    for y in range(0, 92, 18): d.line((0, y, 252, y), fill='#2c1b12')
    put(GATES['board'], p); p = grain(grain(Image.new('RGB', size('glass'), '#d5dbdc'), .05, 24, 60, 1), .04, 25, 20, 20); d = ImageDraw.Draw(p)      # milky sheets with ribs and dust
    for x in range(0, 124, 31): d.line((x, 0, x, 92), fill='#b4bcbe')
    put(GATES['glass'], p); put(GATES['glow'], grain(Image.new('RGB', size('glow'), '#f4efe0'), .02, 26, 20, 20))
    put(GATES['louvre'], cell('shop', 'louvre')); put(GATES['roller'], cell('shop', 'shutter')); put(GATES['carton'], cell('shop', 'carton')); put(GATES['foam'], cell('shop', 'foam', '#d8dcdc')); put(GATES['net'], cell('shop', 'netbag', '#6b4a2c')); put(GATES['bagged'], cell('shop', 'sack', '#b9b6ac')); put(GATES['stripe'], cell('shop', 'awning'))
    p = cell('shop', 'crate', '#1b1b1b'); put(GATES['tub'], p.crop((0, 20, 252, 188)))                      # grey plastic crate, takes the colour of the instance
    t = Image.new('RGB', (124 * q, 118 * q), '#8f979b'); d = ImageDraw.Draw(t); R2 = random.Random(5); d.rectangle((6 * q, 10 * q, 118 * q, 112 * q), fill='#a9b3b2')                        # a glass fridge with packed goods
    for j in range(4):
        x, y = 8, 14 + j * 25
        while x < 112: w = R2.randint(7, 13); c = R2.choice(['#9c3a30', '#b89a44', '#4f7a4a', '#b0aa98', '#8a6844', '#c2c2ba', '#9c6234']); d.rounded_rectangle((x * q, (y + R2.randint(0, 5)) * q, (x + w) * q, (y + 21) * q), 2 * q, fill=c); d.rectangle(((x + 1.5) * q, (y + 10) * q, (x + w - 1.5) * q, (y + 14) * q), fill='#f6f3ea'); x += w + 1
        d.rectangle((6 * q, (y + 21) * q, 118 * q, (y + 23) * q), fill='#aeb6ba')
    for x in (4, 61, 118): d.rectangle((x * q, 6 * q, (x + 3) * q, 114 * q), fill='#8f979b')
    put(GATES['fridge'], t)
    if not os.path.exists(out + '/store.png'): store(out + '/store.png')
    put(GATES['store'], Image.open(out + '/store.png')); im.save(out + '/gates-sheet.png'); im.save(out + '/gates-sheet.webp', quality=88, method=6)


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(__file__)); a = [os.path.abspath(p) for p in sys.argv[1:5]]; sheet(*a[:3]); gates_sheet(a[0], a[2], a[3])
