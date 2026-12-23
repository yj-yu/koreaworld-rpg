"""Yeouido LG Twin Towers, two office shafts and the renovated Connectwin atrium.

From the repository root, Blender 4.3.2 with Pillow:
nice -n 16 env OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_a66_lg_twin_towers.py -- raw.glb
cp raw.glb lg-twin-towers.glb
node scripts/compress-heroes.mjs lg-twin-towers.glb

References viewed 2026-12-16. Original geometry and procedural textures only.
- https://www.som.com/projects/lg-corporation-headquarters/
  Architect's 34-storey, nominally 143 m towers. Historic northwest and side
  views, stepped wings and alternating folded and inset windows. 2024 renewal:
  section, courtyard at dusk, rear fountain, white truss and timber ceilings.
- https://www.lg.co.kr/media/release/27493 (2024-03-28)
  The lobby, garden, bridge and new staircase down to the food court.
- https://www.lg.co.kr/media/release/2206 (2013-04-22)
  Night view of the window grid and obstruction lights. Omit the campaign.
- https://en.wikipedia.org/wiki/File:LG_Twin_Tower_(2015).jpg
  2015. Yeoui-daero forecourt, offset and height of the two towers.
- https://commons.wikimedia.org/wiki/File:IFC_Seoul.jpg
  2016-04-02. East tower corner looking from the Han. Granite ribs, roof lip.
- https://commons.wikimedia.org/wiki/File:November_2019_Yeouido_02.jpg
  2019-11. River view to the southeast facades. Tall recessed bays, blank
  inside corner, dark terraced clerestories above the short side elevations.
- https://ko.wikipedia.org/wiki/LG트윈타워
  Street number 128 in the courtyard view, address 여의대로 128.
- https://www.openstreetmap.org/way/384946742
  https://www.openstreetmap.org/way/461308712 (parts through 461308723)
  https://www.openstreetmap.org/way/462465102 (parts through 462465131)
  OpenStreetMap contributors, ODbL. Rounded plan and roof steps. Retain the
  game's anchor, rotation and 144 m envelope including the corner lights.

Approximation. Local -Z faces Yeoui-daero, +X faces the Han. The two service
cores, glazing, roof equipment, landscape and night occupancy are inferred.
31 typical office rows above a two-storey base and below the screened roof.
The lower garden, wall, pools and fountain fit the public site's sloping DEM.
Closed exterior with a shallow lobby behind the glass. No subterranean rooms.
"""
from math import cos, sin, pi, hypot
from pathlib import Path
from random import Random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts/blender'))
from station_coex import Layer, UV, SIZE, FONT

stone = Layer('Yeouido_granite', .64, .045)
metal = Layer('Yeouido_brushed_metal', .37, .53)
lit = Layer('Yeouido_rooms_glow', .32, .16, 1.18)
clear = Layer('Yeouido_atrium_glow', .19, .17, .12)
layers = [stone, metal, lit, clear]
C = -2.85
Y0, DY, SKIRT = 10.3, 4.09, -1.42
X0, Z0 = 39.65, 36.6
TOWERS = [(-35.3, -22.8, -1, [0, 3.18, 6.19, 9.84, 12.95, 16.42]),
          (29.6, -1.9, 1, [0, 2.71, 5.97, 9.03, 12.08, 14.51])]
UP, DOWN = (0, 1, 0), (0, -1, 0)
seed = Random(19870401)


def rgb(s):
    return tuple(bytes.fromhex(s))


def mix(a, b, f):
    return tuple(round(u + (v - u) * f) for u, v in zip(a, b))


def gradient(d, x, y, w, h, a, b, steps=9):
    for j in range(steps):
        d.rectangle((x, y + h*j//steps, x+w-1, y + h*(j+1)//steps-1),
                    mix(rgb(a), rgb(b), j/(steps-1)))


def office(d, kind, i, night):
    # A single 40 x 56 unit. Separate light map so the stone cannot light up.
    wrap = kind == 'wrap'
    day = ['475d70','384956','425166','50637a','494f56','657582','546070',
           '3d4b5b','556579','647384','4c5862','415262']
    x0, y0, y1 = (0,4,49) if wrap else (0,7,43)
    if not night:
        gradient(d, 0, 0, 40, 56, 'b9b5b0','d3ccc4')
        d.line((0, 55, 39, 55), '#928e8c')
        d.line((0, 0, 39, 0), '#d8d2c9')
        if kind == 'bay':
            d.line((20, 0, 20, 55), '#92918f')
        d.rectangle((0, y0, 39, y1), '#172535')
        gradient(d, 1, y0+2, 38, y1-y0-4, day[i], day[(i+2)%len(day)])
        if i in (1,4,5,9,10):
            h = [4,6,19,23,29][i%5]
            for k in range(0,h,2):
                d.line((2,y0+3+k,37,y0+3+k),'#88959f' if i in (5,9) else '#636d75')
            d.line((2,y0+h+3,37,y0+h+3),'#394452')
        if i in (0,2,3,7,8,9,11):
            a = 3+i*2
            d.polygon([(a, y1-9), (a, y0+15), (a+11, y0+12), (a+11,y1-9)],'#505e6a')
            for j in range(y0+16, y1-8, 5):
                d.line((a, j, a+10, j-3),'#455561')
        d.line((1,y0+1,37,y0+1), '#243040')
        d.line((2,y1-9,37,y1-9),'#8896a3')
        d.line((0,y1-8,39,y1-8),'#15202a',2)
        d.rectangle((1,y1-6,38,y1-1),'#334758')
        d.line((0,y1+1,39,y1+1),'#e0d9ce')
        if kind=='bay':
            d.rectangle((19,y0,20,y1),'#293745')
        if wrap:
            d.line((0,y0+5,39,y0+5),'#273642',2)
    else:
        warm = i in (3,4,7,9)
        a = '7a634f' if warm else '525d64'
        b = ['bccbd1','a8b7c3','84939a','ddba84','b79a78',
             'd0dcde','889697','c1986f','687789','86735c'][i]
        gradient(d, x0+3, y0+4, 34, y1-y0-14, a, b, 12)
        for j in range(2):
            x = 4+(i*3)%9+j*11
            y = y0+7+(i+j)%6
            d.line((x, y, x+7,y-2), '#fff2c2' if warm else '#f6fbff', 2)
        if i in (2,3,6,7,8):
            for j in range(y0+3, y0+18, 2):
                d.line((2,j,37,j),'#3b3935')
        for x in (5,19,26):
            k = 2+(x+i)%5
            d.rectangle((x,y1-9-k,x+6,y1-8),'#14181c')
        d.line((2,y0+4,2,y1-10),'#181d21')
        if kind=='bay':
            d.line((20,y0,20,y1),'#121620',2)


def entry_glass(d, i, night):
    # A reflected street at head height and the lit lobby beyond.
    if night:
        gradient(d, 0,0,72,96,'352320','c6935d')
    else:
        gradient(d, 0,0,72,96,['536879','4f626f','415263','728697'][i], '293033')
    d.rectangle((0,1,71,16),'#473526' if night else '#343a3d')
    for j in (4,19,43,60):
        d.line((j,0,j+6,15),'#ffdc91' if night else '#938676',1)
    d.rectangle((0,22,71,25),'#211c19' if night else '#24282c')
    d.rectangle((0,25,71,28),'#ffe0a3' if night else '#9f9486')
    for x in (9+i*11,38+i*9):
        d.rectangle((x, 29, x+4, 92),'#261f1a' if night else '#444949')
        d.rectangle((x+2, 29, x+3, 83),'#705342' if night else '#768084')
    if not night:
        for a in range(6):
            x=11*a
            y=39+(i*11+x*3)%23
            d.rectangle((x,y,x+9,81),'#3e4c54')
            for v in range(y+1,82,5):
                d.line((x,v,x+8,v),'#566269')
    for k in range(9):
        x=(k*23+i*11)%65
        y=77-(k*33)%16
        d.rectangle((x,y,x+8,91),'#201a17' if night else '#262d32')
    for y in (78,91):
        d.line((0,y,71,y),'#644a38' if night else '#3b444b')
    d.rectangle((0,0,71,95),outline='#0c0f15',width=2)


def atlas():
    image = Image.new('RGB',(SIZE,SIZE))
    def add(name,x,y,w,h,base='000000'):
        # Four pixels of edge dilation around each chip.
        x,y=x+4,y+4
        UV[name]=(x,y,w,h)
        part=Image.new('RGB',(w,h),rgb(base))
        parts.append((x,y,w,h,part))
        return ImageDraw.Draw(part)
    parts=[]
    for j,kind in enumerate(['flat','wrap','bay']):
        for i in range(12):
            office(add((kind,i), i*48,j*64,40,56),kind,i,False)
        for i in range(10):
            office(add(('night'+kind,i), i*48,192+j*64,40,56),kind,i,True)
    for j in range(2):
        for i in range(4):
            entry_glass(add(('entry',j,i),584+i*80,j*104,72,96),i,j)
    swatches = dict(
        snow='e1dcd6',ash='c7c3be',warm='b3ada6',nose='d5d1cc',
        reveal='827f7b',slate='5c6166',under='4e4d4d',graphite='373d42',
        joint='24282d',seal='161a1e',steel='8e989e',chrome='b6bdc2',
        pale='cbd0cf',enamel='ebeae4',brass='ac8658',oak='b28257',
        bed='303a26',pine='334733',darkleaf='253b30',leaf='4a613d',
        sunleaf='647447',bark='655345',cloud='76899b',water='41525e',
        rim='a49f97',red='ff2513',honey='ffdfab',line='ffeccb',
        off='000000',opal='8e806e',light='ffedca',teal='5b6d6c')
    for i,(k,c) in enumerate(swatches.items()):
        add(k,912+i%4*28,i//4*28,20,20,c)

    # Granite blocks and milled metal have a small number of deterministic
    # tonal steps. Avoid photographic noise at the scale of the full tower.
    for i,(a,b) in enumerate([('b7b0a9','cbc5bd'),('a59e96','c4bdb6'),
                              ('8d8985','a5a09b'),('c9c5bf','dfdad4')]):
        d=add(('tile',i),i*88,384,80,96,a)
        gradient(d,0,0,80,96,a,b)
        for y in (0,48,95):
            d.line((0,y,79,y),'#8f8984')
            if y<90:
                d.line((0,y+1,79,y+1),'#cfc9c2')
        for x in (0,79):
            d.line((x,0,x,95),'#a39e99')
    for j in range(3):
        d=add(('rib',j),480+j*32,192,24,184,'c6c1bc')
        gradient(d,0,0,24,184,['b3aea9','b8b3ae','b9b4af'][j],'d1cbc3')
        for k in range(0,184,23):
            d.line((0,k,23,k),'#908a87')
            d.line((0,k+1,23,k+1),'#cec9c5')
        d.line((0,0,0,183),'#e0dbd3')
        d.line((23,0,23,183),'#9b9692')
    for i in range(2):
        d=add(('rail',i),584+i*152,208,144,64,'43484c')
        for y in range(1,63,5):
            d.line((0,y,143,y),'#83888b' if i else '#666d74',2)
            d.line((0,y+2,143,y+2),'#2c353f')
        for x in range(0,144,28):
            d.line((x,0,x,63),'#434848',2)
    d=add('satin',584,280,144,80,'667077')
    for x in range(144):
        u=min(1,.45+.24*cos(x*.061)+.08*sin(x*.13)+.02*sin(x*1.51))
        d.line((x,0,x,79),mix(rgb('48535b'),rgb('e9e9e9'),u))
    d=add('roof',736,280,144,80,'808282')
    for k in range(0,79,10):
        d.line((0,k,143,k),'#686e71')
    for k in range(0,144,16):
        d.line((k,0,k,79),'#707677')
    d=add('roofglass',888,232,128,128,'566a78')
    for x in range(0,128,32):
        for y in range(0,128,32):
            gradient(d,x+1,y+1,30,30,'526475','99a7ac',8)
            for x1,x2 in [(x,x+31),(x+31,x)]:
                d.line((x1,y,x2,y+31),'#667782')
            d.rectangle((x,y,x+31,y+31),outline='#b1b6b5')
    d=add('timber',352,384,124,96,'af8058')
    for i in range(0,124,6):
        d.line((i+1,0,i+1,95),'#d5a478',3)
        d.line((i+3,0,i+3,95),'#7c5b40',2)
    d=add('stonework',484,384,200,96,'a59991')
    for y in (0,24,48,72,95):
        d.line((0,y,199,y),'#746d68',2)
        for x in range(0,200,40):
            d.line((x,y,x,y+24),'#746d68',2)
            d.line((x+2,y+2,x+39,y+2),'#c5bcb5')
            d.line((x+2,y+2,x+2,y+23),'#b8aea6')
    d=add('pavers',692,384,164,164,'c0bcb4')
    for x in range(0,164,41):
        for y in range(0,164,41):
            d.rectangle((x,y,x+40,y+40),['#b9b6b2','#adaeac','#c7c3be'][(y+x//41)%3],'#84807a')
    d=add('brise',864,384,152,164,'a6a29e')
    for i in range(0,152,12):
        d.line((i,0,i,163),'#7a7773')
        d.line((i+1,0,i+1,163),'#cbcac7',2)

    # A triangular inlaid bronze band on the stone wall facing Yeoui-daero.
    d=add('inlay',0,488,288,144,'75837c')
    for y in range(-24,168,24):
        for x in range(-24,312,24):
            path=[(x,y+12),(x+12,y+24),(x+24,y+12),(x+18,y+6),(x+12,y+12)]
            d.line(path,'#283330',3)
            d.line([(u,v-1) for u,v in path],'#879991',1)
            d.line((x+6,y+6,x+12,y,x+18,y+6),'#233430',2)
            d.line((x,y,x+12,y+12,x+6,y+18),'#34413a',2)
    for y in range(0,145,18):
        for x in range(0,288,18):
            if x<y or x>=288-y:
                d.rectangle((x,y,x+17,y+17),'#a2988f','#706961')
                d.line((x+1,y+1,x+16,y+1),'#c3bbb4')
    d=add('address',512,610,148,110,'16365d')
    d.rounded_rectangle((2,2,145,107),7,outline='#fafbf6',width=3)
    for label,y,size in [('여의대로',24,24),('128',68,63)]:
        font=ImageFont.truetype(FONT,size,index=1)
        d.text((74,y),label,font=font,fill='#ffffff',anchor='mm')
    d=add('pool',296,488,176,144,'21363d')
    gradient(d,0,0,176,144,'303a42','617784')
    r=Random(79)
    for i in range(56):
        x,y=r.randrange(172),r.randrange(144)
        d.line((x,y,x+r.randrange(2,27),y),r.choice(['#4e6772','#374951','#6f8791']))
    d=add('leaves',480,488,104,104,'344632')
    for i in range(620):
        x,y=r.randrange(104),r.randrange(104)
        d.ellipse((x,y,x+4,y+3),r.choice(['#4e603e','#283928','#526a42','#3e5335']))
    d=add('soffit',592,488,92,104,'716d68')
    gradient(d,0,0,92,104,'535352','9a9891')
    for y in (0,52,103):
        d.line((0,y,91,y),'#41413f')
    # Reflection of the courtyard on the sloping steel fountain.
    d=add('spill',0,640,504,136,'7a888e')
    for x in range(504):
        k=cos(x*pi/63)
        g=mix(rgb('303846'),rgb('dce6ec'),min(1,.61+.30*k+.08*sin(x*.051)))
        d.line((x,0,x,135),g)
        if k<-.16:
            for y in range(0,136,12):
                d.line((x,y,x,y+2),'#a4a9a6')
            if x%10<2:
                d.line((x,0,x,135),'#bec4c5')
    d.line((0,1,503,1),'#e9eff1',3)
    d.line((0,132,503,132),'#474f54',4)
    # Lobby backplates show the warm timber soffits and daylight bridges.
    for i in range(2):
        d=add(('gallery',i),i*432,784,424,224,'60727f' if not i else '524633')
        gradient(d,0,0,424,224,'8493a2' if not i else '584839',
                 '39454d' if not i else 'ad8150')
        for y in (0,80,149):
            d.rectangle((0,y,423,y+15),'#77614d' if not i else '#aa7a4f')
            d.line((0,y+15,423,y+15),'#dac9ae' if not i else '#ffe5b4',2)
            d.line((0,y+23,423,y+23),'#343a41' if not i else '#6e5334',3)
            for x in range(0,424,26):
                d.line((x,y,x+(211-x)*.15,y+12),'#b2926f' if not i else '#967048')
            for x in range(0,424,53):
                d.rectangle((x+1,y+25,x+4,y+79),'#484f56' if not i else '#4f4033')
                d.line((x+9,y+34,x+38,y+34),'#a79984' if not i else '#f6d698',2)
            for x in range(26,424,106):
                d.rectangle((x-4,y,x+4,y+80),'#b1afaa' if not i else '#af875d')
        for x in range(0,424,7):
            y=196+r.randint(-4,15)
            d.rectangle((x,y,x+6,223),'#394534' if not i else '#483828')
    for x,y,w,h,part in parts:
        image.paste(part,(x,y))
        for a,b in ((0,-4),(w-1,w)):
            image.paste(part.crop((a,0,a+1,h)).resize((4,h)),(x+b,y))
        for a,b in ((0,-4),(h-1,h)):
            edge=image.crop((x-4,y+a,x+w+4,y+a+1))
            image.paste(edge.resize((w+8,4)),(x-4,y+b))
    indexed=image.quantize(220,dither=Image.Dither.NONE)
    # Keep all surfaces opaque except the atrium. Glass alpha lives in the
    # texture to preserve transmission when the game adjusts material opacity.
    colors=indexed.getpalette()[:660]
    colors += [0]*(660-len(colors))
    palette=bytearray([255]*256)
    mask=ImageDraw.Draw(indexed)
    for j in range(4):
        x,y=695+80*j,558
        UV['glass',j]=(x+4,y+4,68,206)
        for k in range(8):
            color=mix(rgb('536d84'),rgb('bcd5ee'),(k+j*.27)/8)
            colors.extend(color)
            idx=220+j*8+k
            palette[idx]=[69,88,114,142][j]
            mask.rectangle((x,y+(7-k)*27,x+75,y+(8-k)*27-1),idx)
    # Preserve the small safety lights and the civic plate in the palette.
    colors.extend(rgb('ff2712')+rgb('153564'))
    mask.rectangle((940,168,967,195),252)
    for y in range(614,724):
        for x in range(516,664):
            if image.getpixel((x,y))[0]<69:
                mask.point((x,y),253)
    indexed.putpalette(colors+[0]*(768-len(colors)))
    indexed.info['transparency']=bytes(palette)
    return indexed


def uv(a=0,b=1,u=0,v=1):
    return [(a,u),(b,u),(b,v),(a,v)]


def slab(a,b,c,d,y,key,layer=stone,down=False,lamp=None):
    layer.panel([(a,y,c),(b,y,c),(b,y,d),(a,y,d)],
                DOWN if down else UP,key,lit=lamp)


def block(a,b,c,d,y,h,key,layer=stone):
    if y!=SKIRT:
        layer.box((a+b)/2,y,(c+d)/2,abs(b-a),h-y,abs(d-c),key)
        return
    # Plinths stop below the terrain. Omit their invisible shared bottoms.
    a,b=sorted((a,b))
    c,d=sorted((c,d))
    for z,s in ((c,-1),(d,1)):
        layer.panel([(a,y,z),(b,y,z),(b,h,z),(a,h,z)],(0,0,s),key)
    for x,s in ((a,-1),(b,1)):
        layer.panel([(x,y,c),(x,y,d),(x,h,d),(x,h,c)],(s,0,0),key)
    slab(a,b,c,d,h,key,layer)


class Run:
    """One wall run, with lateral, elevation and outward coordinates."""
    def __init__(self,p,q,n):
        self.x,self.z=p
        self.w=hypot(q[0]-self.x,q[1]-self.z)
        self.u,self.v=(q[0]-self.x)/self.w,(q[1]-self.z)/self.w
        self.n=(n[0],0,n[1])

    def p(self,x,h,d=0):
        return (self.x+self.u*x+self.n[0]*d,h,self.z+self.v*x+self.n[2]*d)

    def wall(self,a,b,y,h,d,key,layer=stone,lamp=None,coords=None,end=None):
        e=d if end is None else end
        layer.panel([self.p(a,y,d),self.p(b,y,e),self.p(b,h,e),self.p(a,h,d)],
                    self.n,key,coords,lamp)

    def side(self,a,y,h,d,e,s,key,layer=stone):
        layer.panel([self.p(a,y,d),self.p(a,y,e),self.p(a,h,e),self.p(a,h,d)],
                    (s*self.u,0,s*self.v),key)

    def top(self,a,b,y,d,e,key,down=False,layer=stone):
        layer.panel([self.p(a,y,d),self.p(b,y,d),self.p(b,y,e),self.p(a,y,e)],
                    DOWN if down else UP,key)

    def rail(self,a,b,y,h,d,e,key,layer=stone,ends=False):
        self.wall(a,b,y,h,e,key,layer)
        self.top(a,b,y,d,e,key,True,layer)
        self.top(a,b,h,d,e,key,False,layer)
        if ends:
            self.side(a,y,h,d,e,-1,key,layer)
            self.side(b,y,h,d,e,1,key,layer)


def office_column(e,kind,left,right,n,occupancy,col,depth,offset):
    mid=(left+right)*.5
    for i in range(n):
        floor=Y0+i*DY
        a=(i*3+int(col*1.2)+offset+seed.randrange(5))%12
        chip=(kind,a)
        variation=seed.random()
        strength=occupancy[i]
        lamp=('night'+kind,seed.choice([0,1,2,4,5,6,7,8,8,9]) if strength<.55
              else seed.choice([0,0,1,1,2,3,5,5,6,8])) if variation<strength else 'off'
        if kind=='bay':
            for l,r,t,w,x1,x2 in [(left,mid,0,.5,0,.415),(mid,right,.5,1,.415,0)]:
                e.wall(l,r,floor,floor+DY,x1,chip,lit,lamp,uv(t,w),x2)
        else:
            e.wall(left,right,floor,floor+DY,depth,chip,lit,lamp)


def lower(e,wrap,j):
    # The lower two levels have larger stone lintels and actual window wells.
    w=e.w
    a=.392 if not wrap else .304
    b=w-a
    e.wall(0,w,SKIRT,.28,0,('tile',2))
    e.wall(0,w,.28,.49,.026,'rim')
    e.wall(0,a,.49,9.93,0,('rib',1))
    e.wall(b,w,.49,9.93,0,('rib',2))
    for k,(lo,hi) in enumerate([(.49,4.52),(5.86,8.19)]):
        d=(-.283 if wrap else -.373)+.064*k
        lamp=('entry',1,j%4) if (j+3*k)%5 else 'off'
        e.wall(a,b,lo,hi,d,('entry',0,j%4),lit,lamp)
        e.top(a,b,lo,d,0,'nose')
        e.top(a,b,hi,d,0,'reveal',True)
        for x,s in [(a,1),(b,-1)]:
            e.side(x,lo,hi,d,0,s,'warm')
    e.wall(a,b,4.52,5.86,0,('tile',1))
    e.wall(a,b,8.19,9.93,0,('tile',0))
    e.rail(a,b,5.02,5.26,0,.122,'nose')
    e.wall(0,w,9.93,Y0,0,'warm')


def bay(e,kind,step,j,light,offset):
    wrap=kind in ('wrapL','wrapR')
    w=e.w
    lower(e,wrap,j)
    n=31-step
    deck=Y0+n*DY
    left,right=.425,w-.425
    depth=-.34
    if kind=='wrapL':
        left,right,depth=.0,w-.418,0
    elif kind=='wrapR':
        left,right,depth=.418,w,0
    elif kind=='bay':
        depth=0
    elif kind=='slot':
        left,right,depth=w*.64,w*.85,-.22
    elif kind=='blank':
        left,right,depth=.0,w,0
    if kind=='blank':
        e.wall(0,w,Y0,deck,0,'brise')
    else:
        for a,b in ((0,left),(right,w)):
            if b-a>.01:
                e.wall(a,b,Y0,deck,0,('rib',j%3))
        if depth:
            for x,s in [(left,1),(right,-1)]:
                e.side(x,Y0,deck,depth,0,s,'reveal')
            e.top(left,right,Y0,depth,0,'nose')
            e.top(left,right,deck,depth,0,'warm',True)
        if kind=='slot':
            e.wall(left,right,Y0,deck,depth,('rail',0),metal)
        else:
            office_column(e,'wrap' if wrap else kind,left,right,n,light,j,depth,offset)
        if kind=='bay':
            for y,normal in [(Y0,DOWN),(deck,UP)]:
                stone.panel([e.p(left,y),e.p((left+right)/2,y,.415),e.p(right,y)],normal,'warm')
    if step:
        e.wall(0,w,deck,deck+2.28,0,('rail',0),metal)
    else:
        e.wall(0,w,deck,deck+2.28,0,('tile',0))
    e.rail(0,w,deck+2.28,deck+2.47,0,.065,'nose')


def roof(x,z,s,steps):
    def p(u,v):
        return x+s*u,z+v

    def box(u,v,w,d,y,h,key,layer=stone):
        layer.box(x+s*u,y,z+v,w,h-y,d,key)

    top=Y0+31*DY+2.47
    slab(x,x+s*X0,z,z+Z0,top,'roof')
    # Clerestories step down a full office pitch over each projecting corner.
    for i in range(5):
        u=X0+i*2.74
        a=top-i*DY
        b=a-DY
        run=Run(p(u,steps[i+1]),p(u,Z0),(s,0))
        for k in range(5):
            run.wall(run.w*k/5,run.w*(k+1)/5,b,a-.27,0,('rail',0),metal)
        run.rail(0,run.w,a-.27,a,0,.077,'ash')
        slab(x+s*u,x+s*(u+2.74),z+steps[i+1],z+Z0,b,'roof')
        box(u+2.62,(Z0+steps[i+1])/2,.23,Z0-steps[i+1],b,b+.19,'pale')
    # The silver setback, projecting roof shade and low plant are quite
    # distinct from a continuous crown. Keep the service deck below the lip.
    box(19.8,18.3,32.9,29.8,top,142.28,'brise')
    box(19.8,18.3,33.22,30.16,142.28,142.56,'ash')
    slab(x+s*3.5,x+s*36.1,z+3.5,z+33.2,142.62,'roof')
    for v in (3.08,33.52):
        box(19.8,v,26,2.85,142.86,143.06,'roofglass',metal)
        for i in range(12):
            box(7.4+2.25*i,v,.135,2.92,142.51,143.11,'steel',metal)
    for u,v in ((13,10),(24,24)):
        box(u,v,8.5,4.68,142.55,143.17,('rail',1),metal)
        for k in (-1,1):
            box(u+1.84*k,v,3.02,3.1,143.17,143.29,('rail',0),metal)
    for u,v in ((3.6,3.7),(36.1,3.7),(3.6,32.9),(36.1,32.9)):
        box(u,v,.18,.18,142.4,143.59,'steel',metal)
        box(u,v,.425,.425,143.59,144,'red',lit)
    for j in (10,21):
        for u,v in ((3.04,-.115),(36.6,-.115),(39.8,.1),(3.04,36.71),(50.9,36.71)):
            box(u,v,.55,.37,Y0+j*DY-.10,Y0+j*DY+.167,'red',lit)


def tower(x,z,s,steps):
    def point(u,v):
        return (x+s*u,z+v)

    def row(a,b,outward,types,steps):
        p,q=point(*a),point(*b)
        for j,(kind,k) in enumerate(zip(types,steps)):
            left=tuple(u+(v-u)*j/len(types) for u,v in zip(p,q))
            right=tuple(u+(v-u)*(j+1)/len(types) for u,v in zip(p,q))
            e=Run(left,right,(s*outward[0],outward[1]))
            bay(e,kind,k,j,occupancy,jitter)
    occupancy=[seed.choice([.04,.08,.09,.15,.21,.24,.36,.42,.65,.89]) for i in range(31)]
    occupancy[0]=.76
    occupancy[-1]=.4
    jitter=seed.randrange(10)
    row((0,0),(X0,0),(0,-1),['wrapL']+['flat']*11+['wrapR'],[0]*13)
    for j in range(5):
        u=X0+j*2.74
        row((u,steps[j]),(u,steps[j+1]),(1,0),['wrapL'],[j])
        row((u,steps[j+1]),(u+2.74,steps[j+1]),(0,-1),['wrapR'],[j+1])
    w=X0+5*2.74
    row((w,steps[5]),(w,Z0),(1,0),['wrapL']+['bay']*5+['wrapR'],[5]*7)
    row((0,Z0),(X0,Z0),(0,1),['blank','slot']+['flat']*11,[0]*13)
    row((X0,Z0),(w,Z0),(0,1),['flat']*4+['wrapR'],range(1,6))
    row((0,0),(0,Z0),(-1,0),['wrapL']+['bay']*9+['slot','blank'],[0]*12)
    # The solid core casts shadows even when daylight switches off emission.
    block(x+s*.68,x+s*39,z+.65,z+35.96,SKIRT,136.1,'reveal')
    block(x+s*39,x+s*52.68,z+steps[5]+.68,z+35.96,SKIRT,116,'reveal')
    roof(x,z,s,steps)

def curtain(e,y,H,zone,principal=False):
    """One segment of the Korean lattice glazing and its interior return."""
    n=max(1,round(e.w/3.09))
    step=e.w/n
    edge=.084
    depth=-2.21 if principal else -1.26
    for k in range(n):
        x0=step*k
        u=(zone+k)%6
        e.wall(x0,x0+step,y,H,depth,('gallery',0),lit,('gallery',1),
               uv(u/6,(u+1)/6,0,min(1,(H-y)/12)))
        if principal:
            e.wall(x0-.036,x0+.12,y,H-.18,-.98,'enamel')
            e.side(x0+.12,y,H-.18,-1.15,-.98,1,'ash')
            e.side(x0-.036,y,H-.18,-1.15,-.98,-1,'ash')
    for a,s in [(0,1),(e.w,-1)]:
        # Do not sheet the two stone shaft walls in the same plane.
        wall_x=e.p(a,y)[0]
        if min(abs(wall_x+35.3),abs(wall_x-29.6))>.01:
            e.side(a,y,H,depth,-.08,s,'slate')
    if y==0:
        e.wall(0,e.w,SKIRT,.24,0,'warm')
        y=.24
    e.wall(0,e.w,y,H,0,('glass',1 if principal else 2),clear)
    for k in range(n+1):
        # Two-thirds panes interrupted by narrow one-third side-lights.
        mid=max(0,k*step-edge/2)
        for x in ([mid,mid+step*.682] if k<n else [e.w-edge]):
            e.wall(x,x+edge,y,H,.073,'graphite',metal)
            if principal:
                e.wall(x,x+.021,y,H,.086,'steel',metal)
                e.side(x,y,H,0,.073,-1,'joint',metal)
                e.side(x+edge,y,H,0,.073,1,'joint',metal)
    levels={y,H-.09}
    for j in (4,8,12,16,20):
        if j>y and j<=H:
            levels.update([j-.69,j-1.39])
        if y<j<H:
            levels.add(j)
    for k in sorted(levels):
        if k>H or k<y:
            continue
        e.wall(0,e.w,k,k+.09,.105,'graphite',metal)
        if principal:
            e.wall(0,e.w,k+.061,k+.09,.116,'steel',metal)
            e.top(0,e.w,k,-.077,.105,'joint',True,metal)
    if principal:
        for k in (4.86,8.93,13.13,17.13):
            if y<=k and k+.24<H:
                e.rail(0,e.w,k,k+.24,-2,-1,'enamel')
                e.wall(0,e.w,k-.031,k+.017,-.938,'honey',lit)
    lip=H+(.031 if e.n[0] else .059)
    e.top(0,e.w,lip,-.18,.15,'steel',False,metal)
    e.wall(0,e.w,H-.04,lip,.15,'steel',metal)


def arcade():
    # Hand-set plan of the cascade facing Yeoui-daero. Generate only the
    # exposed interfaces of adjoining terraces, avoiding overlapping shells.
    pitch=64.9/21
    x=[C+(k-10.5)*pitch for k in range(22)]
    z=[-16.85,-13.78,-10.7,-7.63,-4.55,-1.47,1.6,11.76]
    cells={}
    for i in range(21):
        offset=abs(i-10)
        for j in range(7):
            if j==6:
                h=20 if offset<=4 else 16
            elif offset<=2:
                h=16 if j<3 else 20
            elif offset-2<=j:
                h=min(16,4*(j-offset+3))
            else:
                continue
            cells[i,j]=h
            slab(x[i],x[i+1],z[j],z[j+1],h,'roofglass',metal)
    edges={}
    for (i,j),h in cells.items():
        for dx,dz in ((0,1),(0,-1),(-1,0),(1,0)):
            lo=cells.get((i+dx,j+dz),0)
            if lo>=h:
                continue
            a,b=(i,j+(dz>0)) if dz else (j,i+(dx>0))
            edges.setdefault((dx,dz,b,lo,h),[]).append(a)
    for idx,((dx,dz,b,lo,h),indices) in enumerate(edges.items()):
        for i in sorted(indices):
            if i-1 not in indices:
                start=i
            if i+1 in indices:
                continue
            p,q=((x[start],z[b]),(x[i+1],z[b])) if dz else ((x[b],z[start]),(x[b],z[i+1]))
            if dz or b not in (0,21):
                e=Run(p,q,(dx,dz))
                curtain(e,lo,h,idx,bool(dz and (e.w>=9 and b in [0,6,7])))
    # A solid service spine provides the broad shadow of the atrium.
    block(C-31.9,C+31.9,4.6,8.33,SKIRT,13.8,'slate')
    block(C-5.2,C+5.2,-13,4.6,SKIRT,14.32,'slate')
    # The southeast portal has a lower projecting three-step surround.
    for half,d,y,H in [(15.5,.75,.33,13.6),(5.58,1.24,13.6,17.52)]:
        e=Run((C-half,11.76+d),(C+half,11.76+d),(0,1))
        # The lower skin terminates inside the portal jambs and lintel.
        # Preserve its continuous UV ramp on the two sides and above the head.
        left,right,head=half-4.81,half+4.81,10.85
        split=y<head
        bands=[(0,left,y,head),(right,2*half,y,head),(0,2*half,head,H)] if split else [(0,2*half,y,H)]
        for a,b,lo,hi in bands:
            coords=uv(a/(2*half),b/(2*half),(lo-y)/(H-y),(hi-y)/(H-y))
            e.wall(a,b,lo,hi,0,('glass',0),clear,coords=coords)
        for k in range(round(2*half/3.1)+1):
            u=k*2*half/round(2*half/3.1)
            lo=head if split and left<u<right else y
            e.wall(u-.04,u+.04,lo,H,.034,'graphite',metal)
        for k in [4.2,6,6.62,H-1.58,H-.78,H-.14]:
            if k>=y and k<H:
                for a,b in ([(0,left),(right,2*half)] if k<head else [(0,2*half)]):
                    e.wall(a,b,k,k+.09,.055,'graphite',metal)
        e.top(0,2*half,H, -d,.07,'roofglass',False,metal)
        for a,s in [(0,-1),(2*half,1)]:
            e.side(a,y,H,-d,.07,s,'steel',metal)


def revolving(e,u,y):
    r,H=1.19,3.24
    south=e.n[2]>0
    steps=20 if south else 10
    rim=y+H-.24
    lid=rim if south else rim-.02
    bands=[(y,y+.18,'steel',metal),(y+.18,rim,('glass',3),clear),(rim,y+H,'satin',metal)]
    for k in range(steps):
        a,b=k*pi/steps,(k+1)*pi/steps
        x1,d1=u+cos(a)*r,.875+sin(a)*r
        x2,d2=u+cos(b)*r,.875+sin(b)*r
        # Two stationary wings with a clear passage below a continuous hood.
        # The 72 degree aperture and fittings are inferred from the existing drum.
        for lo,hi,key,layer in bands:
            if south and 6<=k<14 and lo<rim:
                if layer is not clear:
                    continue
                # Keep the continuous glass head and the original outer radius.
                lo=rim-.18
            e.wall(x1,x2,lo,hi,d1,key,layer,end=d2)
        if not south and k%2==0:
            e.wall(x1-.042,x1+.042,y+.18,y+H-.24,d1+.046,'steel',metal)
        metal.panel([e.p(u,y+H,.875),e.p(x1,y+H,d1),e.p(x2,y+H,d2)],UP,'steel')
        metal.panel([e.p(u,lid,.875),e.p(x1,lid,d1),e.p(x2,lid,d2)],DOWN,'chrome')
    if south:
        # Return the drum to the luminous backing and seat the ribs in the rim.
        for a in (-1,1):
            x=u+a*r
            for lo,hi,key,layer in bands:
                if layer is clear:
                    # The glazing seats inside both rails, including after compression.
                    e.side(x-a*.016,lo-.018,hi+.018,.395,.875,a,key,layer)
                else:
                    e.side(x,lo,hi,.395,.875,a,key,layer)
            l,h=sorted((x,x-a*.026))
            e.top(l,h,y+.18,.395,.875,'steel',False,metal)
        e.top(u-r,u+r,y+H,.395,.875,'steel',False,metal)
        e.top(u-r,u+r,rim,.395,.875,'chrome',True,metal)

        def post(x,d,width,lo,key):
            metal.box(x,lo,d,width,rim-lo,width,key,frame=e.p,ends=False)

        for k in (0,3,6,14,17,20):
            theta=k*pi/steps
            post(u+cos(theta)*r,.875+sin(theta)*r,.078,y if k in (6,14) else y+.18,'steel')
        # The shallow lobby clips the far leaf at its backplate.
        post(u,.875,.132,y,'chrome')
        for k,length in enumerate((1.1,1.1,1.1,.53)):
            a=pi/8+k*pi/2
            x,d=u+length*cos(a),.875+length*sin(a)
            e.wall(u,x,y+.1,rim,.875,('glass',1),clear,end=d)
            if k!=3:
                post(x,d,.067,y,'chrome')
                # A shallow shoe seats the moving glass and makes the turn legible.
                def frame(dx,h,dz):
                    return e.p(u+cos(a)*dx-sin(a)*dz,h,.875+sin(a)*dx+cos(a)*dz)

                metal.box((length+.055)/2,y+.043,0,length-.055,.084,.047,'steel',frame=frame)
        return
    e.wall(u-.076,u+.076,y,y+H-.25,1.02,'chrome',metal)
    for s in (-1,1):
        x=u+s*.91
        e.wall(u,x,y+.15,y+H-.34,1.02,('glass',1),clear,end=1.02+s*.53)
        e.wall(x-.041,x+.041,y,y+H-.25,1.02+s*.53,'chrome',metal)


def vestibule(s):
    north=s<0
    z=-16.85 if north else 11.76
    floor=.135 if north else .248
    def span(x1,x2,d0,d1,y,h,key,layer=stone):
        block(C+x1,C+x2,z+s*d0,z+s*d1,y,h,key,layer)
    e=Run((C,z),(C+1,z),(0,s))
    for a in (-1,1):
        c=4.81*a
        span(c-.16,c+.16,.06,1.24,SKIRT,10.49,'pale',metal)
        e.wall(c-.116,c+.116,floor,11.37,1.26,'satin',metal)
        e.wall(c-.14,c-.102,floor,11.37,1.27,'enamel',metal)
        j=4.427*a
        span(j-.11,j+.11,.45,1.07,floor,10.45,'steel',metal)
    span(-4.99,4.99,.095,1.25,10.49,11.37,'pale',metal)
    e.wall(-4.94,4.94,10.51,11.27,1.267,'satin',metal)
    for y in (10.46,11.38):
        e.wall(-4.98,4.98,y,y+.065,1.28,'enamel',metal)
    # Deep, thin projecting entrance canopy with a luminous recess below.
    span(-5.27,5.27,.04,5.73,5.36,5.59,'soffit',metal)
    span(-5.33,5.33,.03,5.8,5.58,5.682,'steel',metal)
    e.wall(-5.32,5.32,5.56,5.68,5.818,'pale',metal)
    for k in (-1,1):
        for x in (1.57,3.86):
            xx=k*x
            slab(C+xx-.055,C+xx+.055,z+s*1.42,z+s*5.04,5.344,'opal',lit,True,'honey')
    for y in (9.84,7.71):
        e.rail(-4.61,4.61,y,y+.17,.05,.82,'graphite',metal)
    for x in (-2.36,0,2.36):
        span(x-.056,x+.056,.21,.79,5.72,10.45,'graphite',metal)
    for k in range(4):
        u=-4.67+2.335*k
        e.wall(u,u+2.335,5.706,10.44,.66,('glass',1),clear)
    # Timber soffit of the upper bridge.
    e.wall(-4.61,4.61,9.52,10.48,.53,'timber')
    e.wall(-4.6,4.6,9.48,9.53,.55,'honey',lit)
    for k in range(6):
        a=-4.54+k*1.514
        e.wall(a,a+1.514,floor,5.34,.395,('entry',0,k%4),lit,('entry',1,k%4))
        e.wall(a-.044,a+.044,floor,5.35,.462,'graphite',metal)
    for y in (floor+.24,floor+3.28,floor+3.57,4.88):
        width=1.435 if not north and y==floor+.24 else 4.56
        e.rail(-width,width,y,y+.11,.42 if north else .375,.63,'chrome',metal)
    back,front,top=(.43,.762,3.48) if north else (.375,.58,floor+3.31)
    for u in (-1.43,0,1.43):
        span(u-.052,u+.052,back,front,floor,top,'satin',metal)
    for side in (-1,1):
        revolving(e,side*2.87,floor)
        x=side*.196
        if north:
            span(x-.031,x+.031,.57,.81,floor+.74,floor+1.53,'brass',metal)
            e.wall(side*.1,side*1.28,floor+1.23,floor+1.30,.775,'steel',metal)
        else:
            # Two fixings meet the glass. Allow a 72 mm grip behind each pull.
            for y in (floor+.805,floor+1.465):
                span(x-.021,x+.021,.38,.582,y-.022,y+.022,'brass',metal)
            span(x-.031,x+.031,.56,.618,floor+.74,floor+1.53,'brass',metal)
            a,b=sorted((side*.03,side*1.43))
            span(a,b,.445,.488,floor+1.23,floor+1.30,'steel',metal)
    if north:
        # All four risers are within the stopped threshold.
        for i in range(4):
            d=2.13+.34*i
            span(-4.99,4.99,.24 if not i else d-.34,d,SKIRT,floor-.125*i,'warm')
            e.wall(-4.99,4.99,floor-.125*i-.024,floor-.125*i,d+.01,'pale')
    else:
        span(-4.99,4.99,.1,2.31,SKIRT,floor,'warm')


def podium():
    arcade()
    for side in (-1,1):
        vestibule(side)


def bush(x,y,z,w,h,d,light):
    # Staggered, low crowns on the garden walls.
    phase=seed.random()*pi
    p=[]
    upper=[]
    count=5
    for j in range(count):
        a=phase+2*pi*j/count
        q=seed.uniform(.83,1.14)
        k=seed.uniform(.46,.84)
        p.append((x+w*cos(a)*q,y+h*seed.uniform(-.47,.08),z+d*sin(a)*q))
        upper.append((x+w*cos(a+.33)*k,y+h*seed.uniform(.39,.86),z+d*sin(a+.33)*k))
    for j,a in enumerate(p):
        k=(j+1)%count
        b=p[k]
        n=(a[0]+b[0]-2*x,0,a[2]+b[2]-2*z)
        stone.panel([a,b,upper[k]],n,seed.choice(['leaf','leaves','pine']))
        stone.panel([a,upper[j],upper[k]],n,seed.choice(['leaves','leaf',light]))
        stone.panel([upper[j],upper[k],(x,y+h,z)],UP,seed.choice(['leaf','leaves',light]))
        stone.panel([a,b,(x,y-.76*h,z)],DOWN,seed.choice(['darkleaf','pine','leaves']))


def branch(x,z,y,x2,z2,h,r):
    for a in (0,pi*2/3,pi*4/3):
        b=a+pi*2/3
        stone.panel([(x+cos(a)*r,y,z+sin(a)*r),(x+cos(b)*r,y,z+sin(b)*r),
                     (x2+cos(b)*r*.59,h,z2+sin(b)*r*.59),
                     (x2+cos(a)*r*.59,h,z2+sin(a)*r*.59)],
                    (cos(a)+cos(b),0,sin(a)+sin(b)),'bark')


def front_garden(s):
    # The base runs back to meet the stepped glazing. The upper screen
    # features a triangular fretted inlay inset in a granite surround.
    w=27.1
    a=C+s*5.1
    x=C+s*32.2
    z=-17.04
    e=Run((a,z),(x,z),(0,-1))
    block(a,x,z,1.89,SKIRT,3.48,'warm')
    for j in range(4):
        l,r=w*j/4,w*(j+1)/4
        e.wall(l,r,SKIRT,.49,.025,'stonework')
        e.wall(l,r,.49,3.36,.025,'inlay')
    e.rail(0,w,3.36,3.54,0,.148,'ash',ends=True)
    for k in range(5):
        e.side(-.027,SKIRT,3.48,-k*3.78,-(k+1)*3.78,-1,'stonework')
        e.side(w+.027,SKIRT,3.48,-k*3.78,-(k+1)*3.78,1,'stonework')
    if s<0:
        e.rail(.35,.995,2.125,2.584,0,.106,'steel',metal,True)
        e.wall(.37,.975,2.132,2.578,.124,'address')
    for k in range(3):
        slab(a+(x-a)*k/3,a+(x-a)*(k+1)/3,z+.21,1.83,3.506,'roof')
    # Interrupted hedge beds with space beside the central approach.
    block(C+s*8.03,C+s*24.98,-19.69,-16.97,SKIRT,.16,'ash')
    block(C+s*8.34,C+s*24.71,-19.45,-16.99,.16,.24,'bed')
    for i in range(24):
        t=9.1+(i%12)*1.329
        bush(C+s*t,.57,-17.6-1.12*(i//12),1.11,seed.uniform(.43,.84),.92,'leaf')
    # Small raised pine and cut stone opposite each reflecting pool.
    u=C+s*10.47
    for i in range(4):
        k=i*.206
        block(u-1.98+k,u+1.98-k,-27.3+k,-24.2-k,SKIRT if not i else -.47+.149*(i-1),
              -.47+.149*i,'slate')
    branch(u,-25.64,-.03,u+s*.38,-25.78,1.46,.159)
    for dx,dz,y in [(.2,-.36,2.1),(-.72,.21,1.26),(1.03,.08,1.5)]:
        x=u+s*dx
        t=-25.71+dz
        branch(u+s*.28,-25.7,.88,x,t,y,.078)
        for i in range(3):
            bush(x+cos(i*2.1)*.52,y+seed.random()*.28,t+sin(i*2.1)*.45,.84,.39,.71,'pine')
    u=C+s*3.61
    block(u-1.36,u+1.36,-30.21,-22.99,SKIRT,-.497,'under')
    slab(u-1.28,u+1.28,-30.12,-23.08,-.483,'pool',metal)
    for k in (-1,1):
        v=u+k*1.29
        block(v-.087,v+.087,-30.27,-22.93,-.498,-.406,'rim')
        z=-26.6+k*3.57
        block(u-1.2,u+1.2,z-.091,z+.091,-.497,-.406,'rim')
    for k in range(6):
        z=-29.71+k*1.22
        for t in (-1,1):
            v=u+t*1.15
            slab(v-.048,v+.048,z-.046,z+.046,-.462,'opal',lit,False,'honey')


def fountain():
    # Rear fountain with a broad oval rim and inclined reflective metal.
    z=26.38
    rings=[(2.21,SKIRT),(2.21,.122),(2.07,.28),(1.85,.28),
           (1.85,.086),(1.69,.086),(.784,1.67),(.736,1.695),(.69,1.58)]
    for k in range(32):
        a,b=2*pi*k/32,2*pi*(k+1)/32

        def p(idx,t):
            r,h=rings[idx]
            return (C+r*cos(t),h,z+r*sin(t)*.9)

        for j,key in enumerate(['ash','nose','snow','reveal','water','spill','pale','steel']):
            layer=metal if j>=4 else stone
            normal=UP if j in (1,2,4,6) else (cos(a),0,sin(a))
            if j in (3,7):
                normal=(-cos(a),0,-sin(a))
            coords=uv(k/32,(k+1)/32) if j==5 else None
            layer.panel([p(j,a),p(j,b),p(j+1,b),p(j+1,a)],normal,key,coords)
        metal.panel([p(8,a),p(8,b),(C,1.58,z)],UP,'water')


def rear_garden(s):
    a,b=C+s*6.04,C+s*31.7
    block(a,b,11.83,15.28,SKIRT,1.018,'warm')
    block(a,b,11.78,15.34,1.018,1.139,'ash')
    e=Run((a,15.28),(b,15.28),(0,1))
    for j in range(7):
        l,r=e.w*j/7,e.w*(j+1)/7
        e.wall(l,r,SKIRT,1.002,.025,('tile',1))
    for y in (.414,.72):
        e.wall(0,e.w,y,y+.022,.045,'reveal')
    block(a+s*.23,b-s*.23,11.96,15.12,1.14,1.19,'bed')
    block(a+s*.37,b-s*.37,14.31,15.06,1.19,1.47,'leaves')
    for k in range(9):
        u=a+s*(k*2.85+1.32)
        z=13.074+seed.uniform(-.32,.32)
        h=seed.uniform(2.75,3.87)
        for t in (-1,1):
            x=u+t*.46
            branch(u,z,1.16,x,z+.16*t,h,.112)
            branch(u+t*.17,z,1.76,x+t*.46,z-.28,h+.17,.054)
            branch(u+t*.26,z+.1,2.06,x+t*.12,z+.51,h+.17,.043)
            bush(x,h,z,.841,.73,.93,'sunleaf')
        bush(u,h+.44,z,1.12,.64,1.14,'sunleaf')


def site():
    for s in (-1,1):
        front_garden(s)
        rear_garden(s)
    # A paving strip that follows the sloping approach between the pools.
    profile=[(-31,-.712),(-29,-.697),(-27,-.638),(-25,-.543),
             (-23,-.464),(-21,-.348),(-20,-.264)]
    for (z,y),(b,h) in zip(profile,profile[1:]):
        stone.panel([(C-1.84,y,z),(C+1.84,y,z),(C+1.84,h,b),(C-1.84,h,b)],UP,'pavers')
        for x in (C-1.84,C+1.84):
            stone.panel([(x,y,z),(x,h,b),(x,h-.46,b),(x,y-.46,z)],(x-C,0,0),'rim')
    for z,y in [profile[0],profile[-1]]:
        stone.panel([(C-1.84,y,z),(C+1.84,y,z),(C+1.84,y-.41,z),(C-1.84,y-.41,z)],
                    (0,0,z+25),'rim')
    fountain()

def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    tex=atlas()
    for spec in TOWERS:
        tower(*spec)
    podium()
    site()
    tris=sum(len(f)-2 for layer in layers for f in layer.faces)
    print('LG Twin Towers',tris,'triangles')
    assert tris<=34000
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        png=Path(tmp)/'Yeouido_twins.png'
        tex.save(png,optimize=True)
        print('Atlas bytes',png.stat().st_size)
        image=bpy.data.images.load(str(png))
        for layer in layers:
            if layer.faces:
                layer.build(image)
        if clear.faces:
            mat=bpy.data.materials[clear.name]
            bsdf=mat.node_tree.nodes['Principled BSDF']
            node=bsdf.inputs['Base Color'].links[0].from_node
            mat.node_tree.links.new(node.outputs['Alpha'],bsdf.inputs['Alpha'])
            mat.surface_render_method='BLENDED'
            mat.use_transparency_overlap=False
        image.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(build, 'lg-twin-towers')
