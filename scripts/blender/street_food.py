"""Paint the daytime atlas, window light and counter reflections for Myeongdong.

These are original illustrations. Menu names and prices on the working
carts come from the same two all-season items as the interaction panel.
"""
import json
import math
import os
from pathlib import Path
import random

from PIL import Image, ImageDraw, ImageFont

FONT = os.getenv('MYEONG_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')


def tint(c, k):
    return tuple(max(0, min(255, round(v*k))) for v in c)


def shade(w, h, colors):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        a = min(len(colors)-1.001, y/(h-1)*(len(colors)-1))
        i = int(a)
        c = tuple(round(v + (b-v)*(a-i)) for v, b in zip(colors[i], colors[i+1]))
        d.line((0, y, w, y), c)
    return im


def text(d, xy, s, size, color):
    font = ImageFont.truetype(FONT, size, index=1)
    left, top, w, h = d.textbbox((0, 0), s, font=font)
    x, y = xy
    d.text((round(x-(left+w)/2), round(y-(top+h)/2)), s, color, font=font)


def boards(i, menu):
    # Vary the layout as well as the colour. The pinstripe is the edge
    # of the backlit acrylic and its return, not another lit rectangle.
    k, en = [
        (menu[0][0], 'TTEOKBOKKI'), (menu[1][0], 'FISH CAKE'),
        (menu[0][0], 'RICE CAKES'), (menu[1][0], 'EOMUK'),
        ('군밤', 'ROASTED CHESTNUTS'), ('호떡', 'HOTTEOK'),
        ('찐 옥수수', 'CORN'), ('붕어빵', 'BUNGEOPPANG'),
    ][i]
    bg, pen, tab = [
        ((162, 42, 23), '#fff5da', '#ffd887'),
        ((255, 198, 56), '#5e2115', '#aa381f'),
        ((255, 223, 151), '#bb2f16', '#582d18'),
        ((19, 70, 90), '#fff6d5', '#7be2f3'),
        ((72, 44, 36), '#ffcf86', '#f9eee3'),
        ((245, 133, 26), '#351831', '#611e1a'),
        ((245, 217, 129), '#365231', '#302816'),
        ((17, 94, 83), '#ffdd95', '#faffed'),
    ][i]
    scale = 2 if i<4 else 1
    im = shade(232*scale, 40*scale, [tint(bg, .65), bg, tint(bg, 1.07), bg, tint(bg, .76)])
    d = ImageDraw.Draw(im)
    if scale == 2:
        d.rounded_rectangle((3, 3, 460, 77), radius=6, outline=tab, width=2)
        text(d, (130, 39), k, 54 if len(k) > 3 else 58, pen)
        text(d, (359, 39), en, 32, tab)
        return im
    if i in (5, 6):
        d.rounded_rectangle((2, 2, 229, 37), radius=4, outline=tab)
    else:
        d.line((5, 3, 227, 3), tab)
        d.line((5, 36, 227, 36), tab)
    text(d, (67, 19), k, 27 if len(k) > 3 else 30, pen)
    text(d, (172, 19), en, min(16, 164//len(en)), tab)
    return im


def price(i, menu):
    # Twin menu cards, also legible obliquely as a single bright/dark stripe.
    bg = [(248, 209, 107), (59, 40, 36), (242, 222, 197), (32, 68, 81)][i]
    pen = '#563222' if not i % 2 else '#ffe1a2'
    tab = '#ba3419' if not i % 2 else '#fcfaf0'
    im = shade(200, 60, [tint(bg, .7), bg, tint(bg, .85)])
    d = ImageDraw.Draw(im)
    for j, (label, won, _) in enumerate(menu):
        y = 15+29*j
        text(d, (53, y), label, 22, pen)
        text(d, (151, y), f'{won:,}원', 22, tab)
    return im


def food(kind):
    r = random.Random(123+kind)
    im = shade(136, 92, [(62, 65, 68), (161, 151, 131), (86, 76, 68)])
    d = ImageDraw.Draw(im)
    bg = ['#912e0a', '#814415', '#a9662c', '#342620', '#452815', '#3f281e'][kind]
    d.rounded_rectangle((2, 2, 133, 89), 7, bg, '#e6dbc6', width=3)
    if kind == 0:
        for _ in range(130):
            x, y = r.randrange(9, 111), r.randrange(13, 78)
            dx, dy = r.randrange(9, 18), r.randrange(-5, 6)
            for s, w, c in [(2, 8, '#752006'), (0, 7, r.choice(['#d5480d', '#e6731a', '#ff8339'])), (-2, 1, '#ffc894')]:
                d.line((x, y+s, x+dx, y+s+dy), c, width=w)
        for _ in range(35):
            x, y = r.randrange(9, 121), r.randrange(12, 81)
            d.ellipse((x, y, x+4, y+2), r.choice(['#a9ad45', '#fff1bc', '#6d8133']))
    elif kind == 1:
        for j in range(8):
            x = 15+j*15
            d.line((x, 9, x, 84), '#f5d2ae', 2)
            for y in range(27+r.randrange(-4, 3), 71, 11):
                d.polygon([(x-6, y+1), (x+4, y-5), (x+7, y+5), (x-3, y+13)], '#c28542')
                d.line((x-5, y, x+4, y-4), '#ffda89', 4)
                d.line((x-3, y+3, x+3, y+1), '#efb75d', 2)
    elif kind == 2:
        for y in range(16, 89, 17):
            for x in range(12, 124, 39):
                for a, b, c in [(1, 2, '#76441b'), (0, 0, '#efa434')]:
                    d.ellipse((x+a, y-7+b, x+a+26, y+6+b), c)
                    d.polygon([(x+18, y), (x+32, y-6), (x+32, y+5)], c)
                d.arc((x, y-6, x+22, y+6), 156, 287, '#ffdf9e', 2)
                for j in range(3):
                    d.line((x+12+j*3, y+3, x+14+j*3, y-3), '#b66319')
                d.ellipse((x+4, y-3, x+6, y-1), '#5c2c17')
    elif kind == 3:
        for _ in range(90):
            x, y = r.randrange(13, 121), r.randrange(13, 78)
            d.ellipse((x-6, y-6, x+7, y+6), r.choice(['#7e3819', '#a64920']), '#432619')
            d.arc((x-5, y-4, x+6, y+4), 177, 276, '#eb9d5b', 2)
    elif kind == 4:
        for j in range(7):
            x = 16+j*17
            d.rounded_rectangle((x-7, 10, x+7, 81), 7, '#c97418')
            for y in range(12, 76, 5):
                for a in [-5, 0, 5]:
                    d.rounded_rectangle((x+a-2, y, x+a+1, y+3), 1, r.choice(['#ffce47', '#ffe36b', '#f6ae33']))
    else:
        for x in range(21, 128, 23):
            for y in range(20, 84, 25):
                d.ellipse((x-11, y-11, x+11, y+12), '#d4913a', '#733016')
                d.arc((x-9, y-9, x+10, y+10), 157, 298, '#ffe2a0', 2)
                for _ in range(9):
                    px, py = x+r.randint(-6, 5), y+r.randint(-6, 6)
                    d.ellipse((px, py, px+2, py+2), '#9d491b')
    return im


def steel(color, vertical=False):
    im = shade(112, 84, [tint(color, a) for a in (.45, .76, .91, .72, .68, .84, .66, 1.3, .5)])
    if vertical:
        im = im.transpose(Image.Transpose.ROTATE_90)
    d = ImageDraw.Draw(im)
    w, h = im.size
    d.rectangle((2, 1, w-3, h-3), outline=tint(color, .38), width=2)
    for x in (6, w-8):
        for y in (6, h-9):
            d.ellipse((x, y, x+2, y+2), '#e7ded3')
    if vertical:
        for j in range(6):
            y = 55+j*7
            d.line((15, y, w-16, y), '#332f2e', 4)
            d.line((15, y+2, w-16, y+2), '#c7b9a6', 2)
    else:
        for x in (54, 57):
            d.line((x, 4, x, h-5), '#392f28')
        d.rectangle((41, 15, 51, 19), '#3b322b', '#d6cabd')
        d.rectangle((60, 15, 70, 19), '#3b322b', '#d6cabd')
    return im


def screen(i):
    # Original abstract playback on the two freestanding LED cases.
    im = shade(138, 200, ([(245, 170, 116), (236, 231, 184), (74, 162, 180)]
                         if i else [(29, 46, 114), (114, 172, 213), (255, 172, 127)]))
    d = ImageDraw.Draw(im)
    r = random.Random(32)
    if i:
        for x, y, scale in [(89, 36, 41), (23, 102, 18), (96, 164, 55)]:
            d.line((x, y, x-64, y+108), '#2a5148', 4)
            for j in range(6):
                a = j*math.pi/3-.51
                xx, yy = x+int(scale*.66*math.cos(a)), y+int(scale*.66*math.sin(a))
                s = scale*.55
                d.ellipse((xx-s, yy-s, xx+s, yy+s), ['#c12c55', '#d34867', '#e96469'][j % 3])
            s = scale*.34
            d.ellipse((x-s, y-s, x+s, y+s), '#fcce50')
    else:
        d.ellipse((32, 36, 88, 92), '#ffe1ac')
        for j, k in enumerate(['#7460a1', '#524e88', '#243c75', '#122945']):
            a = 87+j*33
            q = [(x, int(a+14*math.sin(x*.057+j*1.5)+r.uniform(-2, 2))) for x in range(0, 142, 3)]
            d.polygon(q+[(142, 202), (0, 202)], k)
        for j in range(220):
            x, y = r.randrange(138), r.randrange(155, 201)
            d.line((x, y, x+r.randrange(1, 4), y), r.choice(['#eea073', '#fcdec0', '#2d607b']))
        d.rectangle((97, 79, 99, 158), '#242745')
        d.rectangle((91, 76, 105, 84), '#333658')
        d.rectangle((93, 67, 103, 77), '#333658')
        d.rectangle((91, 70, 105, 74), '#eacc98')
        d.line((98, 41, 98, 78), '#221d50', width=2)
        d.point((98, 41), '#f23735')
    for y in range(1, im.height, 3):
        row = im.crop((0, y, im.width, y+1)).point(lambda a: a*.76)
        im.paste(row, (0, y))
    return im


def pavers():
    r = random.Random(2114)
    im = Image.new('RGB', (192, 192), '#7d766e')
    d = ImageDraw.Draw(im)
    for i in range(12):
        y = i*16
        for j in range(-1, 7):
            x = j*32 + (i % 2)*16
            color = r.choice([(171, 163, 150), (177, 176, 169), (191, 181, 170), (181, 165, 146)])
            d.rectangle((x+1, y+1, x+31, y+15), color)
            d.line((x+1, y+1, x+31, y+1), tint(color, 1.13))
            for a in range(12):
                d.point((x+r.randint(1, 31), y+r.randint(2, 15)), tint(color, r.uniform(.9, 1.08)))
    return im


def spill(warm):
    im = Image.new('RGBA', (120, 100))
    for i in range(im.width):
        for j in range(im.height):
            x, z = (i-59.5)/59.5, (j-49.5)/49.5
            # UV origin at bottom. The pool reaches the buyer, with the
            # strongest occlusion directly under the steel body.
            e = max(0, 1-x*x-z*z)
            under = math.exp(-((x*2.55)**6 + ((z+.18)*4.65)**4))
            a = round(255*(1-(1-.56*e**1.18)*(1-.56*under)))
            if warm:
                t = max(0, 1-.95*under)*(1-.57*max(0, -z+.1))
                im.putpixel((i, j), tint((203, 151, 78), t)+(255,))
            else:
                im.putpixel((i, j), tint((170, 161, 149), .96-.63*under)+(a,))
    return im



def trim(i):
    # The warm motorised cart panels are painted in the sheet. The two
    # prices appear only on staffed carts and are never invented store names.
    cream, black = '#ffe3a6', '#30272a'
    col = ['#a53d28', '#f9be43', '#f5d4a6', '#284e61', '#744734', '#d97024', '#ffe09a', '#106957'][i]
    pen = black if i in (1,2,6) else cream
    tile = Image.new('RGB',(216,80), col)
    d = ImageDraw.Draw(tile)
    for y in (3, 75):
        d.line((1,y,215,y),pen,width=2)
    if i < 4:
        for x in [22, 157]:
            d.ellipse((x-14, 20, x+43, 60), '#382526')
            d.pieslice((x-14, 11, x+42, 64), 0, 180, '#eae4de', outline='#533732')
            d.ellipse((x-13, 24, x+41, 46), '#eee2cd')
            d.ellipse((x-9, 26, x+37, 43), '#c3511a' if x<40 else '#77452b')
            if x < 40:
                for j in range(12):
                    a, b = x+j*11%28-5, 27+j*9%13
                    d.line((a,b,a+13,b-6),'#902419',6)
                    d.line((a,b-2,a+13,b-7),'#ffab43',5)
                for j in range(18):
                    a, b = x+(j*7)%31, 28+j*8%11
                    d.line((a,b,a+2,b+2),'#906d1c',2)
            else:
                for j in range(3):
                    dx = 10*j-8
                    d.line((x+13+dx,37,x+14+dx*2,8),'#653c22',2)
                    for yi in range(19,37,6):
                        xx=x+15+int(dx*(1+(37-yi)/32))
                        d.line((xx-5,yi,xx+4,yi-5),'#a76125',8)
                        d.line((xx-5,yi-2,xx+4,yi-7),'#ffcf79',5)
    return tile


def halo():
    tile = Image.new('RGBA',(64,64))
    for x in range(64):
        for y in range(64):
            r2 = ((x-31.5)**2+(y-31.5)**2)/992
            alpha = max(0,1-r2)**3
            tile.putpixel((x,y),(255,185,93,int(91*alpha)))
    return tile


def poster(j):
    # Illustrated food photos on the ends of the cart, with coloured
    # edges and a small view of a tray. Kept clear of the cooking surface.
    bg = ['#c43a12','#ffb92c','#235563','#75391d','#496238','#e86d24'][j]
    im = Image.new('RGB',(90,108), bg)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((3,3,86,104),4,outline='#ffefb2',width=2)
    im.paste(food(j).resize((74,54),Image.Resampling.LANCZOS),(8,11))
    name = ['떡볶이','어묵','붕어빵','군밤','옥수수','호떡'][j]
    text(d,(44,83),name,22,'#402818' if j==1 else '#fff3cb')
    return im

def atlas(uv):
    sheet = Image.new('RGBA', (1024, 1024), '#171619')

    def add(k, x, y, tile):
        assert k not in uv
        w, h = tile.size
        assert x+w+4 <= 1024 and y+h+4 <= 1024
        # Gutter keeps adjacent boards out of the mip chain at street scale.
        for a, b, c, e in ((0, 0, w, 1), (0, h-1, w, h)):
            sheet.paste(tile.crop((a, b, c, e)).resize((w, 4)), (x, y-4 if not b else y+h))
        sheet.paste(tile, (x, y))
        for a in (x, x+w-1):
            edge = sheet.crop((a, y-4, a+1, y+h+4))
            sheet.paste(edge.resize((4, h+8)), (x-4 if a == x else x+w, y-4))
        uv[k] = (x+.5, y+.5, w-1, h-1)

    menu = json.loads(Path('public/data/city-interact.json').read_text())['menu']['street'][:2]
    assert [a[0] for a in menu] == ['떡볶이', '어묵 꼬치']
    for i in range(8):
        if i<4:
            add(f'board{i}', 8+491*(i % 2), 702+i//2*91, boards(i, menu))
        else:
            add(f'board{i}', 8+252*(i % 4), 10, boards(i, menu))
        if i<4:
            add(f'trim{i}', 8+231*i, 60, trim(i).resize((216,45)))
    for i in range(6):
        add(f'poster{i}', 8+93*i, 887, poster(i).resize((76,92)))
    for i in range(4):
        add(f'price{i}', 8+212*i, 115, price(i, menu))
    for i in range(6):
        add(f'tray{i}', 8+152*i, 188, food(i))
    for i, c in enumerate([(204, 206, 196), (171, 66, 47), (31, 89, 100), (231, 157, 53),
                            (68, 74, 76), (225, 231, 234), (205, 188, 147)]):
        add(f'steel{i}', 8+125*i, 295, steel(c))
    add('grille', 913, 295, steel((182, 186, 179), True))
    for i in range(4):
        panel = screen((i+1)%2).resize((84,120),Image.Resampling.LANCZOS)
        rr, gg, bb = panel.split()
        if i == 0:
            panel = Image.merge('RGB', (gg, bb, rr))
        elif i == 1:
            panel = Image.merge('RGB', (rr, bb, gg)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        elif i == 2:
            panel = Image.merge('RGB', (rr,bb,gg)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        else:
            panel = Image.merge('RGB', (bb,gg,rr))
        add(f'screen{i+2}', 575+102*i, 889, panel)
    for i in range(2):
        add(f'screen{i}', 8+150*i, 410, screen(i))
    add('paving', 311, 410, pavers())
    add('occlusion', 515, 410, spill(False))
    add('radiance', 515, 521, spill(True))

    # Brushed and polished metals, roof vinyl and hot strip reflections.
    colors = {
        'post': [(65, 67, 72), (136, 133, 127), (40, 40, 46)],
        'frame': [(83, 78, 79), (222, 218, 207), (131, 143, 154), (62, 64, 68)],
        'fascia': [(181, 165, 146), (236, 226, 195), (149, 159, 173), (61, 64, 68)],
        'base': [(36, 37, 39), (94, 91, 85), (49, 46, 43), (16, 16, 16)],
        'awning': [(94, 92, 91), (147, 154, 158), (168, 167, 161), (108, 110, 111)],
        'blue': [(21, 38, 57), (58, 87, 116), (62, 102, 128), (22, 38, 76)],
        'jade': [(51, 85, 88), (85, 131, 126), (52, 104, 114), (15, 48, 65)],
        'case': [(217, 226, 223), (98, 134, 140), (88, 96, 92), (181, 154, 118)],
        'bounce': [(159, 119, 71), (72, 47, 30), (24, 19, 17), (57, 39, 31)],
        'soft': [(83, 68, 47), (106, 83, 59), (62, 43, 27), (38, 32, 21)],
        'gold': [(111, 79, 37), (250, 182, 77), (160, 97, 36), (240, 167, 82)],
        'tile': [(202, 199, 188), (141, 143, 135), (197, 184, 170), (78, 82, 82)],
        'light': [(135, 95, 56), (248, 190, 107), (187, 130, 68)],
        'satin': [(55, 55, 58), (91, 91, 92), (56, 54, 53), (122, 116, 112)],
    }
    for i, (k, cols) in enumerate(colors.items()):
        add(k, 654+(i % 7)*50, 429+(i//7)*82, shade(37, 63, cols))
    for i, (k, c) in enumerate({
        'black':'#000000', 'dim':'#282023', 'rubber':'#191b1d', 'paper':'#ffedd0',
        'bulb':'#fff4cf', 'white':'#e9faff', 'amber':'#ffcb6c', 'bamboo':'#d3b282',
        'hub':'#9b9fa2', 'tan':'#6c472c', 'metal':'#5d6062', 'edge':'#bdbeb8',
        'electric':'#8ea7c2', 'coral':'#b8361f', 'navy':'#343842', 'golden':'#986737',
    }.items()):
        add(k, 8+53*i, 646, Image.new('RGB', (39, 39), c))
    add('halo', 913, 623, halo())
    add('caster', 889, 113, shade(46,56,[(61,48,32),(224,215,208),(97,101,110)]))
    return sheet
