"""Original, procedural surface studies specific to the restored Gwanghwamun.

Visual references only (Wikimedia Commons):
  Gwanghwamun_Woldae(20240413)_1.jpg and Gwanghwamun_20240413_02.jpg:
    smaller courses on the flanking walls, shade beneath the tiled coping
  Gwanghwamun_20240413.jpg and Gwanghwamun_Close_Up_of_Roof_and_Title.jpg
    (2023-12-20): black and gold plaque, tile ends, masonry and parapet
  광화문_처마.jpg (2018-01-11): bracket rhythm and eave soffits only
  경복궁_광화문_내부.jpg and 경복궁_광화문_내부_(1).jpg (2012-10-16):
    paired phoenixes on a timber ceiling under the central passage
These are stylised drawings, not tracings, surveyed dimensions or colour samples.
"""

import math
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter


def phoenixes():
    """Two brush birds spiralling around a pearl, painted on joined boards."""
    im = Image.new('RGB', (320, 472), '#2b2322')
    ink, gold, cloud = '#281e20', '#f1bb57', '#f3dcc0'
    plumage = ['#c14330', '#e88b34', '#289765', '#2a65a2', '#ae3c26']
    d = ImageDraw.Draw(im)

    def coil(x, y, r, color):
        pts = []
        for j in range(44):
            t = 2.9 * math.pi * j / 43
            q = r * (1 - j / 48)
            pts.append((x + q * math.cos(t), y + q * math.sin(t)))
        for w, c in [(r*.52, cloud), (r*.38, color)]:
            d.line(pts, fill=c, width=max(1, round(w)), joint='curve')

    def curve(a, b, c):
        return [((1-t)**2*a[0] + 2*(1-t)*t*b[0] + t*t*c[0],
                 (1-t)**2*a[1] + 2*(1-t)*t*b[1] + t*t*c[1])
                for t in (j / 15 for j in range(16))]

    def plume(a, b, tip, c, fill, line=ink):
        d.polygon(curve(a, b, tip) + curve(tip, c, a), fill=fill, outline=line)

    for _ in range(2):
        for i, (x, y) in enumerate([(35, 29), (282, 48), (42, 174), (281, 149)]):
            for j in range(3):
                c = plumage[(i+j+1) % 4]
                X, Y = x+18*(j-1), y+(12 if j==1 else 0)
                d.ellipse((X-14, Y-14, X+14, Y+14), fill=c, outline=cloud)
                coil(X, Y, 11, '#173d42')
            # Curling bands of cloud between the plumes.
            for j in range(2):
                a = 1 if x<160 else -1
                plume((x, y+10), (x+30*a, y+27+j*12), (x+52*a, y+22+j*12),
                      (x+34*a, y+21+j*10), plumage[(i+j) % 4], gold)
        # Five swept tail streamers. The pale nibs give the barbs a cut edge.
        for i, color in enumerate(plumage):
            tip = (35 + i*36, 97-i*20)
            line = curve((212+i*4, 137), (260+i*13, -9+i*7), tip)
            for w,c in [(15, ink), (13, cloud), (11, color)]:
                d.line(line, fill=c, width=w, joint='curve')
            for j in range(3, 15, 2):
                x, y = line[j]
                d.polygon([(x+2, y+1), (x+14, y-12), (x-9, y)], fill=color)
                d.line([(x-9,y), (x+14,y-12)], fill=gold)
            coil(*tip, 10, color)
        # Far wing, breast, then the near fan and alternating coverts.
        for j in range(8):
            plume((167+j*4, 156+j*2), (162+j*4, 109), (184+j*7, 63-j*3),
                  (177+j*6, 122), '#36a87b')
        for j, color in enumerate([gold, '#345799', '#cc502f']):
            for i in range(8):
                x = 171+i*6+j*2
                y = 92+j*12+10*math.cos(i*.4)
                plume((x+2,y+18), (x-7,y+5), (x+2,y), (x+7,y+3), color, cloud)
        plume((116, 163), (181, 127), (233, 113), (179, 213), '#ba4926', gold)
        for j in range(7):
            d.arc((160+j*7, 121-j*2, 178+j*7, 166-j*3), 57, 178, fill=gold, width=2)
        plume((107, 159), (148, 145), (213, 215), (175, 210), '#358e6c', gold)
        d.line(curve((134, 157), (184, 171), (208, 211)), fill=ink, width=4)
        for i in range(10):
            x = 63+i*9
            plume((92+i*6, 162), (x-26, 148), (x-10, 74+i*2),
                  (x+8, 138), '#42af7b')
        for j,col in enumerate([gold, '#245aaa', '#c3482b']):
            for i in range(10):
                x,y = 65+i*8+j*7, 123+j*12-12*math.sin(i*.29)
                plume((x+13,y+23), (x-7,y+7), (x,y), (x+7,y-3), col, cloud)
        plume((90, 178), (105, 124), (160, 165), (128, 215), '#a33c21', gold)
        for j in range(5):
            for i in range(6-j):
                x, y = 103+i*8+j*3, 158+j*5
                d.arc((x, y-2, x+8, y+5), 10, 170, fill=gold)
        for j in range(4):
            plume((205, 213), (187, 200-j), (183-j*5, 186+j*11), (198, 209+j*4), '#c93622', gold)
        d.ellipse((191, 201, 226, 222), fill='#3ca878', outline=gold)
        d.polygon([(216, 210), (245, 223), (216, 219)], fill=gold, outline=ink)
        d.ellipse((209, 207, 216, 214), fill=ink, outline=cloud)
        d.line(curve((211, 218), (178, 247), (160, 235)), fill='#df6e36', width=3)
        for i in range(3):
            plume((224, 220), (247, 196+i*7), (262+i*9, 209+i*3),
                  (245, 206+i*7), plumage[i], gold)
        for i in range(3):
            d.line(curve((114, 181), (111+i*3, 203), (96+i*8, 210+i*5)),
                   fill=gold, width=2)
        im = im.transpose(Image.Transpose.ROTATE_180)
        d = ImageDraw.Draw(im)
    coil(160, 236, 16, '#d0442d')
    for y in range(19, 470, 32):
        d.line((0, y, 319, y), fill=ink)
    return im


def masonry(w, h, courses, seed, dressed=False):
    """Large courses at the thresholds, finer granite under the gallery."""
    rng = random.Random(seed)
    light = Image.new('L', (w, h))
    d = ImageDraw.Draw(light)
    for j, (y, end) in enumerate(zip(courses, courses[1:])):
        big = end-y >= 20
        x = 2
        while x < w-3:
            span = rng.randint(54, 91) if big else rng.randint(39, 68)
            if j % 2 and x == 2:
                span //= 2
            if x+span > w-25:
                span = w-2-x
            c = rng.randint(209, 228) if big else rng.randint(225, 232)
            if dressed:
                c = int(213+(c-219)*1.58 if big else 224+(c-229)*1.65)
                # Some reused blocks from the old gate are darker.
                if rng.random() < .07:
                    c -= rng.randint(10,20)
            d.rectangle((x, y, x+span-1, end-1), fill=c)
            d.line((x, y, x+span-1, y), fill=c-(61 if dressed else 36))
            d.line((x, y, x, end-1), fill=c-(51 if dressed else 24))
            d.line((x+1, y+1, x+span-1, y+1), fill=c+10)
            if dressed:
                d.line((x+1, y+1, x+1, end-2), fill=c+8)
                d.line((x+1, end-1, x+span-1, end-1), fill=c-10)
            x += span
    # Low-frequency mineral variation, with fine grain at the stone surface.
    for scale, strength in ([(19, 19), (8, 13), (1, 18)] if dressed else [(17, 14), (6, 10), (1, 11)]):
        size = w//scale, h//scale
        grain = Image.frombytes('L', size, rng.randbytes(math.prod(size)))
        grain = grain.resize((w, h), Image.Resampling.BICUBIC)
        light = ImageChops.add(light, grain.point(lambda v: v*strength/255), offset=-strength//2)
    if dressed:
        # Faint rain marks run down across several courses.
        for size, strength in [((w//9, 4), 10), ((w//4, 9), 8), ((w//40, 6), 12)]:
            runs = Image.frombytes('L', size, rng.randbytes(math.prod(size)))
            runs = runs.resize((w, h), Image.Resampling.BICUBIC)
            light = ImageChops.add(light, runs.point(lambda v: v*strength/255), offset=-strength//2)
    # Bake a soft contact band under the coping, at the foot or inside the jamb.
    field = Image.new('L', (w, h))
    for y in range(h):
        for x in range(w):
            a = 1 - .30*math.exp(-abs(y-3)*.19) - .11*math.exp(-abs(y-196)*.05)
            if dressed:
                # A broad weathered base, no sharp waterline across a slope.
                # The left margin faces an inside corner on the returns only.
                # The game terrain under the SE pier rises 1.4-1.7 m above
                # the gate origin. The UV registration leaves this strip free.
                rise = max(0, min(1, (x-375)/16))
                a = (1-.44*math.exp(-abs(y-3)*.165)-.32/(1+math.exp((188-36*rise-y)/8)))
                a *= 1-.40*math.exp(-x/17)
            if w == 256:
                a *= .61+.33*math.exp(-x/67)
            field.putpixel((x,y), round(255*a))
    light = ImageChops.multiply(light, field)
    light.paste(light.crop((3,0,6,h)), (0,0))
    light.paste(light.crop((w-6,0,w-3,h)), (w-3,0))
    # Quantise only the stone. Keep grout and sunlight in the same warm grey ramp.
    ramp = light.point(lambda v: 3*(v//3))
    return Image.merge('RGB', (ramp, ramp.point(lambda v: v*.963), ramp.point(lambda v: v*.903)))


def flanking_wall():
    """Twenty-two half-bond modules and one shaded module against the tower."""
    rng = random.Random(1894)
    light = Image.new('L', (144, 128))
    for j in range(128):
        y = max(0, j-4)
        row, v = divmod(y, 4)
        values = random.Random(1541+row).choices(range(191, 218), k=22)
        for i in range(144):
            x = i-3
            block, u = divmod(x+3*(row%2), 6)
            c = values[block%22] + rng.randint(-8, 8)
            if v == 0 or u == 0:
                c = 236 + rng.randint(-5,5)
            elif v == 1:
                c -= 16
            eave = 1-.50*math.exp(-y/8)*(1+.11*math.cos(x*math.pi/2))
            corner = 1-.34*math.exp(-max(x,0)/1.8)
            base = 1-.38/(1+math.exp((103-y)/6))
            light.putpixel((i,j), round(c*eave*corner*base))
    return Image.merge('RGB', (light, light.point(lambda v: v*.966), light.point(lambda v: v*.91)))


def wash_shade():
    """Soften the existing uplights at the footing and below each overhang."""
    shadow = Image.new('L', (256, 128))
    for j in range(128):
        y = (125-j)*11/122-2.5
        for i in range(256):
            x = abs(i-128)*64/125
            cap = 8.25 if x < 15.7 else 6.96 if x < 19.85 else 6.25 if x < 24 else 5.2
            grade = -.85 if x > 19.85 else .24
            angle = min(abs(x-c) for c in [15.7, 19.85, 24])
            a = 1-.23*math.exp(-abs(y-cap)/.42)-.18/(1+math.exp((y-grade)*3))
            shadow.putpixel((i,j), round(255*a*(1-.21*math.exp(-angle/.57))))
    return shadow


def rosette(d, x, y, r, colors):
    ink, red, gold, leaf = colors
    d.ellipse((x-r,y-r,x+r,y+r), fill=ink, outline=leaf)
    for j in range(8):
        t = j*math.pi/4
        u,v = x+.55*r*math.cos(t), y+.55*r*math.sin(t)
        s = r*.235
        d.ellipse((u-s,v-s,u+s,v+s), fill=red, outline=gold, width=max(1, int(r*.065)))
    s = r*.22
    d.ellipse((x-s,y-s,x+s,y+s), fill=gold, outline=red)


def finish(atlas, uv):
    """Repack the roof and door patches to reserve one 320x472 mural."""
    def place(key, x, y, im):
        uv[key] = (x+3, y+3, im.width-6, im.height-6)
        atlas.paste(im, (x,y))

    def paint(key, x, y, w, h, bg):
        nonlocal im
        im = Image.new('RGB', (w,h), bg)
        place(key, x, y, im)
        return ImageDraw.Draw(im)

    def put(key):
        x,y = uv[key][:2]
        atlas.paste(im, (x-3,y-3))

    im = None
    courses = [0,14,25,36,47,58,69,80,91,102,129,156,183,210,237,256]
    place('granite', 0, 0, masonry(512, 256, courses, 1926))
    place('vault', 512, 0, masonry(256, 256, [0,18,34,50,66,82,98,114,130,146,162,182,207,229,256], 1592))
    # Each radial wedge has a dressed edge and a narrow bedding joint.
    d = paint('wedge', 768, 0, 128, 128, '#aa9e8b')
    for i,c in [(4,'#c9bba8'), (6,'#e2d7c7'), (8,'#eae1d6')]:
        d.rectangle((i,i,127-i,127-i), fill=c)
    for j in range(14):
        d.line((6,121-j,121,121-j), fill=(212+j,201+j,189+j))
    put('wedge')
    # Bake raking light into a shallow carved stone mask.
    relief = Image.new('L',(128,128),30)
    d = ImageDraw.Draw(relief)
    for x in (39,89):
        d.arc((x-26,24,x+26,66), 150,375,fill=190,width=11)
        d.arc((x-20,35,x+20,74), -10,210,fill=110,width=8)
        d.arc((x-24,52,x+24,98), -40,206,fill=125,width=9)
        d.ellipse((x-7,45,x+7,59),fill=165)
        d.ellipse((x-3,48,x+3,54),fill=60)
    d.arc((29,59,99,112), 9,172,fill=175,width=10)
    d.line([(37,28),(64,49),(91,28)],fill=200,width=10)
    d.ellipse((46,55,82,77),fill=165)
    d.ellipse((51,66,58,71),fill=60)
    d.ellipse((70,66,77,71),fill=60)
    relief = relief.filter(ImageFilter.GaussianBlur(2.4))
    grey = ImageChops.subtract(relief,ImageChops.offset(relief,1,4),scale=1.9,offset=219)
    place('relief',896,0,Image.merge('RGB',(grey,grey.point(lambda c:c*.94),grey.point(lambda c:c*.86))))
    d = paint('spout',224,736,32,28,'#d5c7b5')
    for r,c in [(11,'#efe6d8'),(8,'#c8b9a5'),(5,'#625444'),(4,'#2b251c')]:
        d.ellipse((16-r,14-r,16+r,14+r),fill=c)
    put('spout')

    # Dark brick parapet, pierced meander panels and three louvred grilles.
    d = paint('rail', 0, 424, 256, 128, '#37373a')
    for j in range(12):
        for x in range((j%2)*12-24,256,24):
            d.rectangle((x,j*11,x+24,j*11+11), outline='#615d58')
    d.rectangle((65,4,191,124), fill='#efe6d3', outline='#bea88e', width=3)
    for i in range(5):
        for j in range(5):
            if i not in (0,4) and j not in (0,4):
                continue
            x,y = 68+i*24, 6+j*23
            d.line([(x,y+22),(x,y),(x+21,y),(x+21,y+19),(x+7,y+19),
                    (x+7,y+7),(x+15,y+7),(x+15,y+13)], fill='#9c6244', width=4)
    d.regular_polygon((128,64,6), n_sides=8, fill='#513020')
    put('rail')
    d = paint('grille', 0, 680, 128, 86, '#544b43')
    for j in range(9):
        for x in range((j%2)*8-16,128,16):
            d.rectangle((x,j*10,x+16,j*10+10), fill='#37373a', outline='#615d58')
    for x in range(34,95,12):
        d.line((x,3,x,83),fill='#f4e9d5',width=3)
    for y in range(5,84,7):
        d.line((33,y,95,y),fill='#f4e9d5',width=4)
    put('grille')

    # Hardwood leaves opened flat within the existing walkable clearances.
    d = paint('door', 256, 552, 192, 472, '#842d22')
    for x in range(6,191,14):
        d.line((x,0,x,472),fill='#4e211c',width=2)
        d.line((x+2,0,x+2,472),fill='#a74630')
    d.rectangle((5,4,185,468),outline='#53221b',width=6)
    for y in range(32,458,43):
        d.rectangle((6,y-4,185,y+7), fill='#54221e')
        d.rectangle((6,y-5,185,y+4), fill='#713127')
        for x in range(13,184,17):
            d.ellipse((x-3,y-2,x+3,y+4), fill='#321d19')
            d.ellipse((x-3,y-3,x+3,y+3), fill='#665147',outline='#311f1b')
            d.line((x-1,y-2,x+1,y-2),fill='#d4b394')
    put('door')
    # These two patches face downwards, catching only bounced sky light.
    def bounce(c):
        return 255*(c/255)**.67
    place('phoenix', 704, 552, phoenixes().point(bounce))

    colors = ('#10362f', '#c74629', '#ffe2a6', '#7fbd99')
    # The new plaque retains the right-to-left calligraphy and dark ground.
    d = ImageDraw.Draw(atlas)
    for i in (8, 160):
        for x in range(10,511,18):
            rosette(d, x, 256+i, 7, colors)
    for i in (8,504):
        for y in range(22,155,16):
            rosette(d, i, 256+y, 7, colors)

    # Diaper windows set in red lacquer.
    d = paint('lattice', 256, 424, 256, 128, '#132624')
    for x in range(-118, 376, 13):
        for k in [-1,1]:
            d.line((x,0,x+128*k,128), fill='#7baa94', width=3)
    for k, color in enumerate(['#4e2221', '#922e20', '#62251f']):
        i = 4+5*k
        d.rectangle((i,i,255-i,127-i), outline=color, width=5)
    put('lattice')

    # Paired floral beam heads frame a quieter green centre.
    d = paint('beam', 512, 256, 512, 96, '#337b58')
    for i, c in enumerate(['#221716','#96372a','#0e3c34','#68ad89','#204635']):
        for v in (3+i*3, 90-i*3):
            d.rectangle((0,v,511,v+2),fill=c)
    for x,s in [(0,1),(511,-1)]:
        for i,c in enumerate(['#173334','#c55533','#edb665','#242962','#57919d','#213e46','#a13c25']):
            u = x+(8+i*5)*s
            d.line([(u,16),(u-9*s,48),(u,80)],fill=c,width=5)
        for i,c in enumerate(['#191f31','#358168','#e9b660','#ad4536','#3d2124','#227745']):
            u = x+(115+i*5)*s
            d.line([(u,16),(u+6*s,32),(u,48),(u+6*s,64),(u,80)],fill=c,width=5)
        for v in (26,70):
            d.ellipse((min(x+43*s,x+109*s),v-9,max(x+43*s,x+109*s),v+9),
                      fill='#203c58',outline='#ec9156',width=3)
        for u,v,r in [(51,48,17),(97,48,24),(78,27,10),(78,68,10)]:
            rosette(d, x+u*s, v, r, colors)
    put('beam')
    # Painted ends of the stepped bracket stack.
    d = paint('capital', 768, 128, 256, 128, '#163e34')
    for j,c in enumerate(['#411921','#ce442a','#8fd199','#143e40','#eeaf59','#194a44']):
        x, y = 11+j*11, 12+j*10
        d.line([(x,125),(x,84),(x+30,73),(97,73),(106,y),(150,y),
                (159,73),(225-x,73),(255-x,84),(255-x,125)],
               fill=c,width=8,joint='curve')
    rosette(d,128,89,32,colors)
    put('capital')
    d = paint('lotus', 0, 552, 128, 128, '#1b4a3c')
    rosette(d,64,64,57,colors)
    put('lotus')
    d = paint('barge', 128, 552, 128, 128, '#214d40')
    for j,c in enumerate(['#311820','#c05239','#f1b06a','#184036','#77af82','#234134']):
        for y in (j*8,119-j*8):
            d.rectangle((0,y,127,y+7),fill=c)
    place('barge',128,552,im.resize((128,72)))
    d = paint('boards',128,624,128,56,'#4c2e25')
    for y in range(2,56,5):
        d.line((0,y,127,y),fill='#321c19')
    put('boards')

    # Separate bands along the eave: stone-grey round tile ends, green
    # rafters with scrollwork on the tips, and painted lotus faces.
    d = paint('edge', 512, 352, 512, 72, '#282721')
    for i in range(8):
        x = 35+63*i
        d.ellipse((x-34,-32,x+34,39),fill='#777779',outline='#282425',width=3)
        d.arc((x-32,-31,x+32,35), 0, 176, fill='#c4c0ae', width=3)
        d.rectangle((x-8,44,x+8,63),fill='#654026')
        rosette(d,x,53,8,colors)
        for s in (-31,32):
            d.ellipse((x+s-14,-2,x+s+14,27),fill='#9b9b97',outline='#383738',width=2)
            d.ellipse((x+s-9,3,x+s+9,22),outline='#bdbeb6',width=2)
    put('edge')
    d = paint('rafters', 512, 424, 512, 128, '#142a20')
    for i in range(8):
        x = 35+63*i
        for k in range(-27,28):
            t = math.sqrt(max(0,1-(k/27)**2))
            d.line((x+k,0,x+k,128),fill=(round(18+47*t),round(30+87*t),round(25+54*t)))
        for j,c in enumerate(['#361b21','#b43625','#e7b25d','#0c5143']):
            y = j*5+74
            d.line([(x-24,y),(x,y+5),(x+24,y)],fill=c,width=5)
        d.line((x-22,0,x-22,128),fill='#93b09a',width=3)
        rosette(d, x, 108, 18, colors)
    im = im.point(bounce)
    put('rafters')
    d = paint('ends', 448, 944, 256, 80, '#173831')
    for x in (34,96,159,222):
        rosette(d,x,40,30,colors)
    # Eight ends per strip, matching the roof courses.
    group = im.resize((128,64))
    im.paste(group,(0,8))
    im.paste(group,(128,8))
    place('ends',448,944,im.crop((0,8,256,72)))

    # Repack the giwa texture with a closer course spacing on the curved hips.
    d = paint('tile', 448, 552, 256, 392, '#393d42')
    rng = random.Random(1395)
    for j in range(20):
        y = round(3+j*19.3)
        for i in range(8):
            x = round(3+i*31.25)
            g = rng.randint(83,96)
            for k in range(32):
                f = g-25*math.exp(-.11*k)+10*math.sin(k*.07)
                c = int(f)
                d.line((x+k,y,x+k,y+18), fill=(c-3,c,c+4))
            d.line((x,y+18,x+30,y+18),fill='#313136',width=2)
            d.line((x+6,y+16,x+29,y+16),fill='#7f8181')
    put('tile')
    # A single indexed PNG leaves the GPU texture unchanged. Reserve ramps
    # for the two light curves so the small highlights survive quantisation.
    lamps = atlas.crop((0,768,256,1024))
    atlas.paste((41,27,24),(0,768,256,1024))
    indexed = atlas.quantize(colors=154, dither=Image.Dither.NONE)
    palette = indexed.getpalette()[:154*3]
    for start,count,lo,scale in [(0,42,64,(255,242,224)),(128,60,58,(255,168,80))]:
        offset = len(palette)//3
        for j in range(count):
            v = lo+(255-lo)*j/(count-1)
            palette.extend(round(c*v/255) for c in scale)
        patch = lamps.crop((0,start,256,start+128)).getchannel('R')
        if start == 0:
            patch = ImageChops.multiply(patch, wash_shade())
        patch = patch.point(lambda c: offset+max(0,round((c-lo)*(count-1)/(255-lo))))
        indexed.paste(patch,(0,768+start))
    # Shade only the masonry beneath the lintels. On devices without shadow
    # maps the recessed arch can otherwise be as bright as its sunlit face.
    # Reuse the established palette to preserve all other paintings exactly.
    patch = atlas.crop((512,0,768,133))
    shadow = Image.new('L', (1,133))
    shadow.putdata([round(255*(.41+.59*(y/133)**1.4)) for y in range(133)])
    patch = ImageChops.multiply(patch, shadow.resize(patch.size).convert('RGB'))
    indexed.paste(patch.quantize(palette=indexed, dither=Image.Dither.NONE),(512,0))
    # Keep the wood, arch interior and paintings on the exact same palette.
    # The two halves of the passage share the right half of a symmetric lamp
    # gradient. Its spare left side fits the smaller bond of the outer walls.
    patch = masonry(512, 256, courses, 1926, dressed=True)
    indexed.paste(patch.quantize(palette=indexed, dither=Image.Dither.NONE),(0,0))
    indexed.paste(flanking_wall().quantize(palette=indexed, dither=Image.Dither.NONE),(0,896))
    uv['flank'] = (3,900,138,120)
    uv['ashlar'] = (67,3,442,250)
    indexed.putpalette(palette)
    return indexed
