"""Street facade for the existing corner block at Myeongdong Station.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/myeongdong_cinema.py
Uses the station exporter, Pillow and gltfpack.
"""
import json
from math import cos, exp, pi, sin
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UP, UV, direction, frame


class Facade(Layer):
    def panel(self, points, normal, key, uv=None, lit=None, uv2=None):
        super().panel(points, normal, key, uv, lit or key+' Light', uv2)


skin = Facade('Myeongdong Station Cinema', .51, .12, 1)
DOWN = (0, -1, 0)


def block():
    # The map already provides the body. Read its actual winding, elevation
    # and shop-side ground instead of placing another block at the POI.
    js = """
    import {stationCinema} from './scripts/fit-myeongdong-cinema.mjs';
    console.log(JSON.stringify(stationCinema().edges));
    """
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js]))


def tone(rgb, scale):
    return tuple(max(0, min(255, round(scale*t))) for t in rgb)


def panel_key(key, x, y, w, h, margin=3):
    assert x+w <= 512 and y+h <= 512
    for off, suffix in ((0, ''), (512, ' Light')):
        UV[key+suffix] = x+off+margin, (y+margin)*2, w-2*margin, 2*(h-2*margin)


def swatches(d):
    palette = [
        ('reveal', '#162732', '#040709'), ('metal', '#909a9c', '#080e12'),
        ('light', '#c4caca', '#0c1114'), ('edge', '#e0dacf', '#2e2c25'),
        ('shadow', '#303c40', '#020305'), ('stone', '#737377', '#0c161d'),
        ('soffit', '#7c888a', '#241d13'), ('burnish', '#997454', '#704e2a'),
        ('lamp', '#f3eee2', '#ffdb91'), ('cove', '#afad9a', '#a67443'),
        ('halo', '#dee4df', '#9ac8ce'), ('core', '#20272d', '#010304'),
    ]
    for i, (key, day, night) in enumerate(palette):
        x = i*36
        panel_key(key, x, 0, 36, 32, 8)
        for origin, fill in ((x, day), (x+512, night)):
            d.rectangle((origin, 0, origin+35, 31), fill=fill)


def face(p, a, b, y, top, d, key, uv=None):
    assert b>a and top>y
    skin.panel([p(a, y, d), p(b, y, d), p(b, top, d), p(a, top, d)], direction(p), key, uv)


def shelf(p, a, b, h, near, far, normal, key):
    skin.panel([p(a, h, near), p(b, h, near), p(b, h, far), p(a, h, far)], normal, key)


def band(p, a, b, y, height, d, key, back=.05, base='shadow'):
    face(p, a, b, y, y+height, d, key)
    shelf(p, a, b, y, back, d, DOWN, base)
    shelf(p, a, b, y+height, back, d, UP, 'metal')


def door(tile, night, retail, library):
    """An interior drawn behind the front mullions, with a street reflection."""
    d = ImageDraw.Draw(tile)
    w, h = tile.size
    shadow, lintel = ('#221f1f', '#bb8e57') if night else ('#1e3540', '#847463')
    glass = '#365462' if not night else '#675038'
    d.rectangle((0, 0, w, h), glass)
    for j in range(h):
        t = j/h
        if night:
            rgb = (106, 64, 35) if library else (136, 102, 71)
            gain = .4+.7*exp(-((t-.25)*4)**2)+.42*exp(-((t-.72)*3)**2)
        else:
            rgb = (69, 96, 111)
            gain = .46+.9*exp(-((t-.41)*4)**2)+.26*exp(-((t-.91)*12)**2)
        d.line((0, j, w-1, j), fill=tone(rgb, gain))

    # Lit soffit and the receding strips of a second plane.
    focus = int(w*.57)
    bottom = int(h*.28)
    for x in range(-w, 2*w+1, 20):
        proj = round(focus+(x-focus)*.42)
        d.line((x, 0, proj, bottom), '#85664a' if night else '#233946', 2)
    d.rectangle((0, bottom-6, w, bottom), shadow)
    d.rectangle((0, bottom-4, w, bottom-3), '#e9bc7b' if night else '#948b76')
    for x in range(12, w, 28):
        d.ellipse((x-7, 16, x+7, 19), '#bb8140' if night else '#354451')
        d.ellipse((x-5, 16, x+5, 17), '#fff1ce' if night else '#e2ded7')

    if retail or library:
        shelf_count = 5 if library else 3
        y = bottom+4
        step = (h*3//4-y)//shelf_count
        length = w//4
        for panel in range(4):
            a = panel*length+3
            b = a+length-7
            d.rectangle((a, y, b, y+step*shelf_count), shadow)
            for row in range(shelf_count):
                Y = y+step*row
                d.rectangle((a, Y, b, Y+2), lintel)
                d.rectangle((a+1, Y+1, b-1, Y+1), '#fce0ad' if night else '#958775')
                x = a+2
                while x < b-2:
                    salt = x*37+row*45+panel*31
                    size = 2+salt%3 if library else 4+salt%4
                    top = Y+3+salt%(3 if library else 6)
                    rgb = [(184, 93, 48), (220, 176, 104), (177, 190, 170),
                           (95, 100, 99), (196, 117, 62), (220, 203, 155)][salt%6]
                    d.rectangle((x, top, min(b-1, x+size-1), Y+step-2),
                                tone(rgb, (1 if night else .54)*(.8+.1*(salt%3))))
                    x += size+int(not library)
            d.rectangle((a-3, y, a-2, y+step*shelf_count), lintel)
        if retail:
            for x in (6, w-64):
                d.rectangle((x, h-70, x+54, h-27), shadow)
                d.rectangle((x+2, h-67, x+52, h-29), '#925331' if night else '#515356')
                for j in range(5):
                    X = x+5+j*9
                    d.rectangle((X, h-58, X+5, h-49), '#d99640' if j%2 else '#d7a95a')
                    d.rectangle((X, h-46, X+5, h-39), '#d9bc71' if j%3 else '#d56941')
                d.rectangle((x+1, h-64, x+53, h-62), '#fff5dd' if night else '#c3ccc3')
    else:
        for a, b in ((-5, 33), (w-34, w+3)):
            d.rectangle((a, bottom, b, h-44), '#473325' if night else '#1c3440')
            for x in range(a, b, 8):
                d.line((x, bottom, x, h-44), '#c28f57' if night else '#777165', 2)
            d.line((a, bottom+3, b, bottom+3), '#ffcb84' if night else '#aba99a', 2)
        for u in range(3):
            dx = u*38
            d.rectangle((39+dx, bottom, 71+dx, h-54), shadow)
            d.rectangle((42+dx, bottom, 68+dx, h-58),
                        ('#d0955d' if u>0 else '#6ba1b1') if night else '#6c8181')
            d.line((43+dx,bottom+5,67+dx,bottom+5), '#ffdfa3' if night else '#d1ceba', 3)
            d.rectangle((46+dx,h-76,65+dx,h-59),shadow)
        for x in range(-w, 2*w, 27):
            dx = round((focus-x)*.74)
            d.line((x, h-3, x+dx, h-45), shadow)
        for dY in (22, 36, 42):
            d.line((0, h-dY, w, h-dY), shadow)
        d.rectangle((6, h-57, 45, h-40), lintel)
        d.line((6, h-55, 45, h-55), '#e6c887', 2)
    # Reflected opposite shop windows and a subdued patch of sky.
    layer = Image.new('RGBA', tile.size)
    ld = ImageDraw.Draw(layer)
    for i in range(6):
        x = int(i*w/5)
        col = [(76, 117, 150), (147, 164, 176), (90, 143, 169)][i%3]
        ld.rectangle((x, 50+i*6, x+w//5-4, h-3), col+(37 if night else 92,))
        ld.rectangle((x+3, h-50, x+8, h-31), (194, 67, 35, 72))
        ld.line((x+10, h-58, x+w//5-6, h-58), (153, 210, 233, 100), 2)
    if not night:
        ld.polygon((0, 12, w, 48, w, 65, 0, 82), fill=(140, 174, 185, 61))
    tile.paste(layer, (0, 0), layer)


def glazing(tile, night, variant):
    d = ImageDraw.Draw(tile)
    w,h = tile.size
    for y in range(h):
        factor = .79+.30*exp(-((y/h-.34)*2)**2)-.31*exp(-y*.19)
        d.line((0,y,w,y),tone((16,30,42) if night else (82,123,146),factor))
    for j in range(6):
        a,b = j*w//6,(j+1)*w//6
        on = ((2,0,1,1,0,0), (0,0,0,0,1,0), (0,2,2,0,0,2))[variant][j]
        if night:
            if on:
                glass = '#cca471' if on==1 else '#8bbadd'
                d.rectangle((a+1,12,b-2,h-10),glass)
                d.rectangle((a+2,27,b-3,h-31),'#887457' if on==1 else '#557181')
                d.rectangle((a+5,h-44,b-5,h-25),'#303537' if on==1 else '#21343b')
                d.rectangle((a+3,17,b-3,20),'#ffffed' if on==1 else '#d5effd')
                for x in range(a+1,b-4,6):
                    if (j+variant)%2:
                        d.rectangle((x,12,x+2,h-11),'#443c33' if on==1 else '#304a59')
            else:
                d.rectangle((a+1,33+5*j,b-2,h-14),'#0f1f2b')
                d.line((a+2,h-26,b-3,h-26),'#1e3643',1)
        else:
            y = 38+(j+2*variant)%6*5
            d.rectangle((a+1,y,b-1,h-11),['#435d6a','#415467','#47677a'][j%3])
            for yy in range(y+3,h-6,8):
                d.line((a+3,yy,b-2,yy),'#374c59',2)
            if on:
                d.line((a+5,19,b-4,19),'#aec5d2',2)
        d.line((a,0,a,h),'#081317' if night else '#263845',2)
    for y in (9, h-15):
        d.line((0,y,w,y),'#0a161c' if night else '#40505f',3)


def cladding(tile, night, key):
    d = ImageDraw.Draw(tile)
    w, h = tile.size
    rgb = {
        'pearl': ((199, 202, 201), (19, 30, 40)),
        'plum': ((186, 145, 147), (111, 62, 56)),
    }[key][night]
    for y in range(h):
        v = y/h
        scale = 1-.4*exp(-y*.12)+.12*exp(-((v-.69)*3)**2)
        if night:
            scale *= .58+.85*exp(-v*5)+.88*exp(-(1-v)*4)
        d.line((0,y,w,y),tone(rgb,scale))
    if night and key=='plum':
        # Soft washes from the fittings below the fascia. Use the same
        # wall section per bay and keep the backs of the projecting signs free.
        for j in range(h):
            v = j/h
            for x in range(w):
                u = abs(x/w-.5)
                beam = exp(-(u/(.47-.28*v))**2)
                stripe = .86+.11*cos(x*.11)
                gain = .42+.9*v**5 + .92*beam*v**1.5
                d.point((x,j),fill=tone((132,74+18*v,65+13*v),gain*stripe))
    for x in range(4,w,23 if key!='plum' else 54):
        d.line((x,0,x,h),tone(rgb,.76),1)
        d.line((x+1,0,x+1,h),tone(rgb,1.06),1)
    if key!='plum':
        for y in range(4,h,24):
            d.line((0,y,w,y),tone(rgb,.68),1)
            d.line((0,y+1,w,y+1),tone(rgb,1.01),1)


def feature_display(tile, night, goods):
    """Alternate a warm bakery counter and a cooler rail of clothes."""
    d = ImageDraw.Draw(tile)
    w,h = tile.size
    ink = '#17191e' if night else '#2c4554'
    amber = '#ffd187' if night else '#d0a772'
    white = '#fff4da' if night else '#b3cdd1'
    copper = '#926138' if night else '#676457'
    for y in range(h):
        v = y/h
        base = (152,86,49) if goods else (68,95,108)
        if not night:
            base = (67,91,109)
        value = .48+.79*exp(-((v-.27)*4)**2)+.45*exp(-((v-.74)*6)**2)
        d.line((0,y,w-1,y),tone(base,value))
    # Ceiling depth, floor joints and vertical reflections.
    for i in range(-2,9):
        x = i*27
        d.line((x,0,50+.4*x,22),ink,2)
        d.line((x,h,48+.4*x,h-22),ink)
    for y in [h-18,h-10]:
        d.line((0,y,w,y),ink)
    d.rectangle((0,17,w,24),ink)
    d.line((6,20,w-6,20),white,2)
    if goods:
        for x in (17,48,81,114):
            d.line((x,16,x,32),ink)
            d.ellipse((x-10,26,x+10,40),copper)
            d.ellipse((x-8,32,x+8,42),amber)
            d.ellipse((x-5,33,x+5,40),white)
        # A rack of trays, then a deeper glazed case seen in front.
        for y in (48,57,66):
            d.rectangle((15,y,94,y+2),ink)
            for j in range(7):
                x=16+j*11
                d.rounded_rectangle((x,y-5,x+9,y-1),2,fill=copper)
                d.line((x+2,y-5,x+7,y-5),amber)
        d.rectangle((7,62,w-7,102),ink)
        d.rectangle((10,88,w-11,100),copper)
        for x in range(12,w-16,6):
            d.line((x,89,x,100),ink)
        for y in (66,77):
            d.rectangle((11,y,w-11,y+9),'#713b21' if night else '#423d38')
            d.line((13,y,w-13,y),white)
            for i in range(10):
                x=12+12*i
                d.ellipse((x,y+3,x+9,y+8),amber if y==66 else copper)
                d.arc((x+2,y+4,x+7,y+7),195,325,white)
        d.line((11,87,w-11,87),amber,2)
        for x in (48,93):
            d.line((x,65,x,87),white)
    else:
        for x in range(13,w,29):
            d.ellipse((x-5,9,x+5,11),white)
            d.rectangle((x-11,28,x+7,75),ink)
            d.line((x-8,37,x+5,37),white)
        for x in (20,116):
            d.line((x,39,x,98),copper,2)
            d.line((x-9,98,x+8,98),ink,3)
        d.line((17,39,119,39),white,2)
        for i,col in enumerate(('#d9c6a4','#172432','#9a897d','#172b47','#57747f','#becbcc','#283035','#527280')):
            x = 28+i*11
            y = 70+8*((i+1)%3)
            d.line((x,39,x,44),ink)
            d.polygon(((x,43),(x-11,49),(x-8,y),(x+6,y),(x+9,49)),fill=col,outline=ink)
            d.line((x-4,48,x-3,y-2),ink)
        d.rectangle((13,95,123,100),ink)
        d.line((17,96,118,96),white,2)
    layer = Image.new('RGBA',tile.size)
    ld = ImageDraw.Draw(layer)
    for j in range(4):
        x=j*35
        ld.rectangle((x,18+j*11,x+29,109),(69,116,165,36 if night else 90))
        ld.line((x+8,52,x+10,97),(178,206,227,30),3)
    tile.paste(layer,(0,0),layer)


def street_bays(width, west, corner):
    # The central four bays of the western elevation straddle the existing
    # shop labels. Keep both the glazed doorway and the blade signs clear.
    if west:
        points = [0,4.9,10.55,14.08,17.42,21.08,24.90,29.24,width]
        keys = ('goods','doors','rack','doors','case','goods','doors','case')
    else:
        keys = ('doors',) if corner else ('rack','doors','goods','doors','case')
        points = [width*j/len(keys) for j in range(len(keys)+1)]
    return zip(points,points[1:],keys)



def atlas():
    tex = Image.new('RGB', (1024,512), '#16242b')
    swatches(ImageDraw.Draw(tex))
    layouts = [
        ('doors', 0,32,184,160), ('goods', 184,32,168,160), ('wallbooks',352,32,160,160),
        ('pearl',0,192,112,120), ('plum',112,192,112,120),
        ('case',224,192,144,120), ('rack',368,192,144,120),
        ('glass0',0,312,168,128), ('glass1',168,312,168,128), ('glass2',336,312,176,128),
        ('louvre',0,440,232,72), ('wash',232,440,168,72), ('plinth',400,440,112,72),
    ]
    for key,x,y,w,h in layouts:
        panel_key(key,x,y,w,h)
        for night in (False,True):
            patch = Image.new('RGB', (w,h))
            d = ImageDraw.Draw(patch)
            if key in ('doors','goods','wallbooks'):
                door(patch, night, key=='goods', key=='wallbooks')
            elif key.startswith('glass'):
                glazing(patch, night, int(key[-1]))
            elif key in ('rack','case'):
                feature_display(patch,night,key=='case')
            elif key in ('plum','pearl'):
                cladding(patch, night, key)
            elif key=='louvre':
                for j in range(h):
                    d.line((0,j,w,j), tone((10,20,26) if night else (89,106,116), .43+.19*(j%6)))
                for j in range(5,w,37):
                    d.line((j,0,j,h),'#09191f' if night else '#384850',2)
            elif key=='wash':
                for j in range(h):
                    d.line((0,j,w,j),tone((245,165,91) if night else (202,197,189),
                                             (.4 if night else .73)+.45*exp(-j*.07)))
                for j in range(7,w,26):
                    d.ellipse((j,5,j+12,8), '#fff5db' if night else '#fff1d7')
            else:
                for j in range(h):
                    d.line((0,j,w,j),tone((96,61,39) if night else (98,100,104),.18+1.1*exp(-j*.08)))
                for k in range(3,w,33):
                    d.line((k,0,k,h),'#171513' if night else '#44494c')
            tex.paste(patch,(x+512*night,y))
    return tex.quantize(146, dither=Image.Dither.NONE).convert('RGB')


def wall(p, width, y, top, key, span=7.0, depth=.074):
    n = max(1, round(width/span))
    for i in range(n):
        a, b = i*width/n,(i+1)*width/n
        face(p,a,b,y,top,depth,key)


def sill(p, a, b, y, depth):
    band(p, a,b,y,.13,depth,'metal',.025)
    face(p,a,b,y+.068,y+.125,depth+.02,'edge')


def strip(p, width, y, top, floor, cinema=False):
    n = max(1, round(width/(5 if cinema else 7.5)))
    for i in range(n):
        a,b = width*i/n,width*(i+1)/n
        glass = 'glass'+str((i*2+floor+int(i>n//2))%3)
        key = 'wallbooks' if cinema and (i+floor)%4 else glass
        face(p,a,b,y,top,.052,key)
        for t in (0,.33,.66):
            if t and b-a < 4:
                continue
            x = a+(b-a)*t
            face(p,x,x+.07,y,top,.116,'reveal')
            face(p,x,x+.03,y,top,.132,'metal')
        if cinema:
            face(p,a,b,top-.2,top-.1,.097,'cove')
    band(p,0,width,top-.09,.09,.117,'metal',.033)
    sill(p,0,width,y,.17)


def entrances(p, width, ground, west, chamfer):
    # Real shop info is generated on the west wall by signs.js, including
    # four existing low signs and a stack projecting from the wall. Keep the
    # front clear throughout both intervals, including the day/night inset.
    cap = 3.58 if west else 3.16
    for a,b,key in street_bays(width,west,chamfer):
        u = (a+b)*.5
        h = ground[round((len(ground)-1)*u/width)]
        door = key=='doors'
        sill_y = h+(.026 if door else .18)
        face(p,a,b,h-.74,sill_y,.07,'plinth')
        face(p,a,b,sill_y,cap,.057,key)
        # Break up the uninterrupted glass with deep returns and inset
        # mullions. Floor and ceiling hiding behind the original wall are
        # painted in the atlas instead of creating a second interior.
        for t in (0,.5) if not door else (0,.235,.5,.765):
            x = a+(b-a)*t
            skin.box(x+.049,h-.52,.076,.084,cap-h+.52,.122,'reveal',p,True,False)
            face(p,x+.005,x+.037,h-.12,cap,.145,'metal')
        transom = cap-.48
        face(p,a,b,transom-.085,transom,.128,'shadow')
        if door:
            for s in (-1,1):
                x = u+.05+s*.144
                skin.box(x,h+.78,.13,.035,.67,.053,'burnish',p,True)
                face(p,x-.009,x+.01,h+.8,h+1.42,.168,'edge')
            face(p,a,b,sill_y,sill_y+.05,.118,'metal')
        else:
            face(p,a,b,sill_y-.07,sill_y,.104,'cove')
        band(p,a,b,cap-.075,.075,.19,'burnish',.03,'lamp')
    # The auxiliary sign rails start at 3 cm. The trim recessed behind
    # them is only 14 mm forward. Leave a gap for the vertical panels too.
    face(p,0,width,cap,4.65,.014 if west else .062,'shadow' if west else 'wash')
    if not west:
        face(p,0,width,cap+.18,cap+.265,.102,'lamp')
        face(p,0,width,4.43,4.54,.085,'burnish')
        count = max(2, round(width/1.5))
        for j in range(count):
            x = (j+.5)*width/count
            face(p,x-.21,x+.21,4.21,4.26,.087,'cove')
    segments = [(0,width)]
    if west:
        segments = [(0,10.3),(width-7.7,width)]
    for a,b in segments:
        band(p,a,b,4.64,.215,.827,'shadow',.035,'soffit')
        face(p,a,b,4.68,4.731,.835,'cove')
        shelf(p,a,b,4.625,.67,.78,DOWN,'lamp')
        k = max(1,round((b-a)/2.4))
        for j in range(k):
            x = a+(j+.5)*(b-a)/k
            shelf(p,x-.20,x+.20,4.61,.29,.43,DOWN,'lamp')
            skin.box(x,4.63,.419,.061,.16,.84,'metal',p,True,False)


def facade(edge, number):
    p = frame(edge['ox'],edge['oz'],edge['angle'])
    w = edge['w']
    west, corner = number==21, number==19
    entrances(p,w,edge['ground'],west,corner)
    # Separate pale shop lining, one tall windowless panel and the
    # reflective crown. The centre of the west frontage has a muted warm
    # blush recalling the changing shop wrap, with no advertising copy.
    face(p,0,w,4.59,4.89,.067,'reveal')
    if west:
        wall(p,w,4.89,10.60,'plum',w/6,.068)
        for i in range(9):
            x = i*w/9
            face(p,x,x+.064,4.89,10.60,.080,'stone')
        for i in range(2):
            a = .37+i*4.78
            face(p,a,a+4.42,5.16,10.22,.106,'glass1' if i else 'glass0')
            for j in range(3):
                x = a+1.46*j
                face(p,x,x+.078,5.11,10.25,.172,'metal')
    else:
        wall(p,w,4.89,10.60,'plum' if corner else 'pearl')
        if not corner:
            strip(p,w,5.20,9.97,1)
    sill(p,0,w,10.6,.207)
    if corner:
        for i in range(3):
            y = 10.73+4.91*i
            strip(p,w,y,y+4.91,i)
    else:
        wall(p,w,10.73,15.3,'pearl')
        strip(p,w,15.3,17.4,2)
        wall(p,w,17.4,25.5,'pearl')
    band(p,0,w,25.34,.16,.187,'light',.054,'reveal')
    for i in range(5):
        y = 25.5+4.3*i
        strip(p,w,y,y+4.3,i,cinema=i==4)
        face(p,0,w,y+3.83,y+4.15,.096,'shadow')
    # The upper lobby reads warmer through the next band of glass.
    strip(p,w,47,51.7,5,cinema=True)
    for j in range(2):
        y = 51.7+4.65*j
        strip(p,w,y,y+4.65,j)
    wall(p,w,61,63.71,'louvre')
    band(p,0,w,63.71,.46,.18,'light')
    face(p,0,w,63.69,63.74,.187,'halo')
    face(p,0,w,63.7,64.28,.043,'reveal')
    bays = 9 if west else (3 if corner else 6)
    for i in range(bays+1):
        x = .11+(w-.22)*i/bays
        for y,top,d in [(10.77 if not corner else 4.94,25.32,.14),
                        (25.44,63.68,.248)]:
            if y<20 and i not in (0,bays) and not corner:
                continue
            skin.box(x,y,d*.5,.162,top-y,d,'metal',p,True,False)
            face(p,x-.08,x-.027,y,top,d+.015,'light')
            face(p,x+.041,x+.08,y,top,d+.015,'shadow')


def sculpt(edges):
    # Follow the real 22-segment worker polygon. The short returns at the
    # corner are part of its shape. No displaced footprint or second roof.
    assert len(edges)==22
    for i in (17,19,21):
        facade(edges[i],i)
    for i in (16,18,20):
        e=edges[i]
        p = frame(e['ox'],e['oz'],e['angle'])
        for y,top,key in [(-2,4.69,'stone'),(4.69,10.67,'reveal'),(10.67,25.5,'pearl'),
                          (25.5,47,'louvre'),(47,61,'pearl'),(61,64.24,'louvre')]:
            face(p,0,e['w'],y,top,.055,key)



def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp)/'skin.png'
        atlas().save(png)
        sculpt(block())
        skin.build(bpy.data.images.load(str(png)))
        raw = Path(tmp)/'raw.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_animations=False, export_lights=False, export_cameras=False)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', out, '-cc', '-ke', '-km',
                        '-vp', '16', '-vt', '14', '-vn', '8'], check=True)


if __name__ == '__main__':
    export('public/models/heroes/myeongdong-station-cinema.glb')
