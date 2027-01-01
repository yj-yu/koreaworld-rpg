"""Samseong-dong, GBC excavation. See station_gbc.md for the dated evidence.
Original procedural surfaces. One opaque draw and one atlas for both UV sets.
The origin is the floor, x across from COEX, z toward Samseong Station.
"""
import json
from math import cos, sin, pi, floor, hypot, ceil, exp, dist
from pathlib import Path
import random
import struct
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, SIZE

C, S = cos(.408), sin(.408)
X, Z = 7308+C*337-S*237, 6353-S*337-C*237
UP = (0, 1, 0)
yard = Layer('GBC excavation and hoarding', .68, .085, 1.26)
rng = random.Random(112126)
colors = []
FLOOR = .08
# 5.85 m front panels and taller acoustic back. No lettering or logos.
FRONT = ['rose', 'cobalt', 'cobalt', 'navy', 'navy', 'navy', 'ice', 'ice', 'ochre',
         'ice', 'ice', 'ice', 'ochre', 'ice', 'navy', 'ice', 'rose', 'rose']
HAUL = [(-96,-91),(-87,-92),(-78,-91),(-62,-83),(-50,-74),(-38,-69),
        (-24,-69),(0,-72),(19,-73),(29,-71),(36,-66),(40,-59),
        (41,-51),(41,-38),(39,-16),(37,2)]
PADS = [(-25,-9,33,40), (-16,66,44,31)]
STEEL = [(-58,-19,12,6),(-72,-11,14,10),(-70,55,22,15),
         (-66,74,22,17),(-55,88,7,13),(-6,36,18,6),(19,45,8,12),
         (-52,22,13,5),(18,-18,7,12),(9,-24,7,8)]
PLANT = [(-30,38,11,13,'amber'),(-48,77,6,-21,'gold'),
         (-87,84,12,-19,'porcelain'),(-60,96,17,1,'jade')]
TIPPERS = [(51,15),(64,-39),(-84,9),(-37,33)]
DIGGERS = [(62,-64),(81,28),(49,-9),(-52,-36)]
LIGHTS = [(-93,-35),(-92,52),(-45,110),(44,106),(90,-8),(92,-99),(0,-107)]


def site_levels():
    values = {}
    for tz in (5,6):
        b = Path(f'public/chunks/height_7_{tz}.bin').read_bytes()
        assert struct.unpack_from('<4sHhhHHH', b) == (b'HDEM',1,7,tz,10,105,2)
        for i,h in enumerate(struct.unpack_from('<11025h', b, 16)):
            values[6980+(i%105)*10,1000*tz-20+(i//105)*10] = h/10-2
    # Generate identically from either state of the reversible map patch.
    data = json.loads(Path(__file__).with_name('station_gbc_survey.json').read_text())
    for z,x,heights in data['heights']:
        for i,h in enumerate(heights):
            assert values[x+i*10,z] in (0,h/10-2)
            values[x+i*10,z] = 0
    return values


levels = site_levels()


def grade(u,v):
    x,z = X+C*u+S*v, Z+C*v-S*u
    a,b = floor(x/10)*10, floor(z/10)*10
    p,q = (x-a)/10, (z-b)/10
    y,h = levels[a+10,b], levels[a,b+10]
    if p+q<=1:
        return p*y+q*h+(1-p-q)*levels[a,b]
    return (1-q)*y+(1-p)*h+(p+q-1)*levels[a+10,b+10]


def paint(w,h,base,noise,seed):
    """Mineral texture at several scales, with a little aggregate."""
    v = np.zeros((h,w,1),dtype=np.float32)
    g = np.random.default_rng(seed)
    for n,weight in ((40,.55),(12,.32),(4,.35),(1,.38)):
        a = g.normal(size=(ceil(h/n),ceil(w/n))).astype(np.float32)
        layer = Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC)
        v[:,:,0] += np.asarray(layer)*weight
    return Image.fromarray(np.clip(np.array(base)+v*noise,0,255).astype('uint8'))


def atlas():
    """Dirt, poured concrete, painted steel and hoarding. No photo pixels."""
    image = Image.new('RGB',(SIZE,SIZE),'#787875')
    g = random.Random(2137)

    def put(key,src,x,y,margin=3):
        w,h = src.size
        UV[key] = x+margin,y+margin,w-2*margin,h-2*margin
        image.paste(src,(x,y))

    def tile(key,x,y,w,h,base,noise=14):
        m = paint(w,h,base,noise,x+2701*y)
        return m,ImageDraw.Draw(m,'RGBA')

    # The entire working surface has one continuous road and patch pattern.
    ground,d = tile('floor',0,0,512,600,(164,159,150),23)
    uv = lambda x,z: (int(256+2.62*x),int(300+2.62*z))
    def path(points,w,col):
        d.line([uv(x,z) for x,z in points],col,width=max(1,round(w*2.62)),joint='curve')
    def rect(x,z,w,h,col):
        d.rectangle([uv(x-w/2,z-h/2),uv(x+w/2,z+h/2)],col)
    rect(-13,32,152,153,(148,151,147,118))
    # Concrete pours: staggered expansion lines, gravel, chipped panel edges.
    for x in range(-84,63,12):
        for z in range(-48,105,12):
            if z<0 and x<-56: continue
            rect(x,z,11.8,11.8,(g.randrange(137,166),146,151,65))
            if g.random()>.25:
                path([(x-6,z-6),(x+6,z-6)],.28,(80,78,72,61))
                path([(x+6,z-6),(x+6,z+6)],.28,(106,103,96,68))
    drive = [(41,-43),(38,0),(34,7),(20,13),(-18,15),(-42,20),(-52,28),(-52,39),(-49,59),(-39,85)]
    for route in [drive,[(40,-47),(45,-16),(63,-6),(68,18),(67,40)],
                  [(-48,29),(-80,30),(-93,28)]]:
        for w,a in [(10,32),(8,45),(5,36),(1,15)]:
            path(route,w,(71,69,65,a))
        for dx in (-2.6,-1.7,2,2.7):
            path([(x+dx,z) for x,z in route],.48,(66,63,54,49))
    # Soil stains, damp ruts and material handlings along the haul network.
    marks = random.Random(20526)
    for _ in range(189):
        x,z = marks.uniform(-94,94),marks.uniform(-111,111)
        palette = marks.choice([(83,65,56),(143,96,58),(214,213,192),(90,98,97)])
        for _ in range(17):
            u,v = marks.gauss(x,3.7),marks.gauss(z,2)
            a,b = marks.uniform(.2,3.2),marks.uniform(.2,1.35)
            d.ellipse((uv(u-a,v-b),uv(u+a,v+b)),palette+(marks.randrange(14,46),))
    # Repaired cuts, narrow service trenches and traces of standing water.
    for x,z,w,h in [(68,-27,16,8),(53,-10,9,6),(76,11,8,6),(14,-45,11,5),(-9,-39,21,4)]:
        rect(x,z,w+1,h+1,(82,84,80,117))
        rect(x,z,w,h,(193,186,155,153))
        rect(x,z,w-1,h-1,(59,72,79,156))
        for _ in range(24):
            a,b=marks.uniform(-w*.42,w*.42),marks.uniform(-h*.42,h*.42)
            rect(x+a,z+b,1.5,.29,(178,196,207,146))
    for route in [[(94,-54),(83,-46),(81,-12),(75,-6),(68,7),(68,29)],
                  [(9,47),(20,41),(35,44),(43,56),(43,89)],
                  [(-90,-13),(-91,48),(-88,72),(-87,98)]]:
        path(route,2.3,(65,58,48,132))
        path(route,1.1,(202,191,170,196))
        path(route,.31,(80,92,91,215))
        path([(x+1,z) for x,z in route],.4,(86,91,78,187))
    for i in range(7800):
        x,z=g.uniform(-96,96),g.uniform(-113,113)
        grey=g.choice([53,228,122,213,175,124])
        path([(x,z),(x+g.random()**4*1.8,z+g.uniform(-.5,.5))],.3,(grey,grey-4,grey-10,g.randrange(26,159)))
    for x,z,w,h in [*PADS,*STEEL]+[(x,z,6,9) for x,z,*_ in PLANT]+[
            (x,z,3,5) for x,z,*_ in [*TIPPERS,*DIGGERS]]:
        for pad,alpha in [(3,20),(1.5,31),(.7,51)]:
            rect(x,z,w+pad,h+pad,(45,39,34,alpha))
    for x,z,w,h in STEEL:
        for i in range(int(w*h*.22)):
            u=x+g.uniform(-w*.54,w*.54)
            v=z+g.uniform(-h*.54,h*.54)
            path([(u,v),(u+g.random()*3,v)],.46,(135,65,37,135))
    for x,z in [(50,-71),(70,-80),(59,-58),(79,-62),(-30,-10),(-83,40),(12,-38),(-6,96)]:
        for i in range(24):
            u,v=x+g.gauss(0,3),z+g.gauss(0,2)
            rect(u,v,g.uniform(.25,2.4),g.uniform(.35,1.4),g.choice([(97,85,76,105),(95,112,132,167),(212,207,198,98)]))
    # Contact at the retaining walls, independent of the sun direction.
    xx,zz = np.meshgrid(np.linspace(-97.5,97.5,512),np.linspace(-114.5,114.5,600))
    shadow = np.exp(-np.maximum(0,np.minimum(96-abs(xx),113-abs(zz)))/7.8)
    ao = (1-.51*shadow)*(1-.48*np.exp(-((xx-74)/27)**2-((zz-85)/32)**2))
    put('floor',Image.fromarray((np.asarray(ground)*ao[:,:,None]).astype('uint8')),0,0,4)
    # Work lights use another set of UV coordinates in the same material.
    xx,zz=np.meshgrid(np.linspace(-99,99,202),np.linspace(-116,116,232))
    light=np.zeros((232,202,3))
    for i,(x,z) in enumerate(LIGHTS+[(-42,40),(0,75),(-23,-10)]):
        fall = np.exp(-((xx-x*.75)**2+(zz-z*.74)**2)/325)
        light += fall[:,:,None]*np.array((86,79,61) if i%3 else (58,72,84))
    put('worklights',Image.fromarray(np.clip(light,0,255).astype('uint8')),512,0)
    # Swatches keep metalwork sharp even when the loaded asset is mipmapped.
    palette = {
        'black':'#000000','charcoal':'#353638','rubber':'#24252a','pane':'#354e5a',
        'lead':'#646c73','alloy':'#9ca4a5','silver':'#bdc5c8','porcelain':'#dbddd7',
        'sand':'#b7a994','steel':'#844130','oxide':'#b95735','rim':'#dc7751',
        'gold':'#f5b955','amber':'#e79131','copper':'#c85832','wash':'#b8ab91',
        'blue':'#3471ad','deep':'#285076','aqua':'#458e8b','jade':'#7acdc3',
        'tea':'#5e736b','safety':'#ffa349','lamp':'#fff5d7','led':'#ee8936',
    }
    pen=ImageDraw.Draw(image)
    for i,(name,col) in enumerate(palette.items()):
        x,y=717+(i%5)*61,(i//5)*46
        pen.rectangle((x,y,x+60,y+45),fill=col)
        UV[name]=(x+30,y+22,0,0)
    # Individual tie plates, joint seals and washed marks at the base.
    for k,name in enumerate(('shotcrete','wales')):
        m,d=tile(name,512+256*k,232,256,194,(189,178,156) if k==0 else (156,148,135),22)
        for x in range(2,256,14):
            d.line((x,0,x,194),(61,58,54,90),width=2)
            d.line((x+2,0,x+2,194),(249,247,232,75),width=2)
        for y in range(12,185,25):
            if k:
                d.rectangle((0,y-1,256,y+7),fill=(63,47,40,173))
                d.line((0,y,256,y),fill=(143,96,74,240),width=2)
            for x in range(8,256,28):
                d.line((x,y,x+1,y+g.randint(2,25)),fill=(112,77,43,106),width=2)
                d.rectangle((x-2,y-3,x+3,y+2),fill=(60,60,56,208))
                d.line((x-2,y-3,x+3,y-3),fill=(201,151,101,254))
        for y in range(150,194):
            d.line((0,y,256,y),fill=(28,33,38,(y-150)*3))
        put(name,m,512+256*k,232)
    m,d=tile('canvas',512,426,256,174,(46,80,135),21)
    for x in range(-15,292,6):
        q=g.randint(-13,11)
        d.line((x,-6,x+q,44,x+q*1.21,58,x+q*1.54,105,x+q*.8,180),(20,34,57,115),g.randint(1,3))
        d.line((x+1,-6,x+q+1,44,x+q*1.21+1,58,x+q*1.54+2,105,x+q*.8,180),(170,192,225,g.randint(40,92)),1)
    for y in (13,72,134):
        d.line((0,y,256,y+3),(40,42,64,163),2)
        for x in range(7,255,14):
            d.ellipse((x,y,x+1.7,y+1.7),fill=(227,163,78,213))
    put('canvas',m,512,426)
    m,d=tile('gate',768,426,256,174,(80,95,107),9)
    for x in range(4,256,5):
        d.line((x,0,x,173),(30,46,65,130),2)
    for x in (5,130):
        d.rectangle((x,4,x+118,164),outline='#46535d',width=5)
        d.line((x,4,x+118,164),fill='#acb7bf',width=4)
        for j in range(2):
            d.rectangle((x+6+j*57,46,x+56+j*57,71),fill='#34434d',outline='#c5d2d8',width=3)
    d.rectangle((0,128,256,132),fill='#d89e40')
    put('gate',m,768,426)

    # Original, unlettered coloured panels on the west perimeter.
    for i,(name,rgb) in enumerate([('ice',(227,229,230)),('cobalt',(73,134,188)),
                                   ('ochre',(203,159,99)),('navy',(61,74,118)),('rose',(213,151,167))]):
        m,d=tile(name,202*i,600,202,110,rgb,5)
        # An original layered cityscape. Offset the contours and window
        # bands so the same tile can be turned on adjacent panels.
        art=random.Random(7341+i)
        for y in range(40):
            d.line((0,y,202,y),fill=(29,49,105,(40-y) if i else (40-y)//2))
        for _ in range(31):
            x=art.randint(-20,182)
            y=art.randint(12,60)
            d.ellipse((x,y,x+art.randint(11,52),y+art.randint(1,7)),(246,249,249,21))
        for row in range(2):
            x=-4
            while x<202:
                w=art.randint(5,17)
                y=99-art.randint(10,41)-row*7
                ink=(70,97,129,43) if not i else (245,249,255,60)
                tone=(111,152,187,40) if not i else (22,66,115,art.randint(29,95))
                d.rectangle((x,y,x+w,100),fill=tone,outline=ink,width=1)
                d.line((x+2,y,x+2,95),fill=ink)
                if w>10:
                    d.rectangle((x+3,y-4,x+w-4,y),fill=tone)
                for X0 in range(x+4,x+w-1,3):
                    for Y0 in range(y+4,93,4):
                        if art.random()<.67:
                            d.line((X0,Y0,X0+1,Y0),fill=(235,240,235,art.randint(45,168)))
                x+=w+art.randint(0,4)
        for h,col in [(14,(18,70,114,65)),(11,(239,248,255,99)),(8,(39,79,113,45))]:
            pts=[(x,82+h+round(4.9*cos(x*.035+h*.063))) for x in range(204)]
            d.polygon(pts+[(203,110),(0,110)],col)
        for x in range(2,202,13):
            d.line((x,0,x,110),fill=(30,42,51,42))
            d.line((x+1,0,x+1,110),fill=(225,234,244,72))
        for x in range(4,201,14):
            for y in (9,97):
                d.line((x,y,x+1,y),fill=(45,56,65,144))
        d.rectangle((0,101,202,110),fill=(74,75,67,147))
        d.line((0,6,202,6),fill=(61,62,63,93))
        put(name,m,202*i,600)
    m,d=tile('sound',0,710,320,144,(204,208,203),10)
    for x in range(4,320,26):
        d.rectangle((x,0,x+4,144),fill='#965342' if x%52==4 else '#aab0b0')
        d.line((x+2,0,x+2,144),fill='#f3f4ea',width=1)
        d.line((x+4,0,x+4,144),fill='#727b82',width=1)
        for y in range(12,144,31):
            d.line((x+5,y,x+25,y),fill=(48,50,54,110))
            d.line((x+5,y+1,x+25,y+1),fill=(255,255,246,186))
            for u in (x+7,x+23):
                d.ellipse((u,y-7,u+1,y-6),fill='#6e787a')
    for i in range(1000):
        x,y=g.randrange(320),g.randrange(134,144)
        d.line((x,y,x,y-g.randint(1,13)),fill=(62,51,42,40))
    put('sound',m,0,710)
    m,d=tile('haul',320,710,224,144,(140,139,135),21)
    for x in (18,62,135,178):
        for w in (21,15,10):
            d.rectangle((x-w//2+9,0,x+w//2+9,144),fill=(69,63,57,18))
        for _ in range(15):
            a=x+g.randint(0,18)
            d.line((a,0,a+2,144),fill=(53,49,41,g.randrange(15,43)))
    # Dust accumulates at each shoulder, across the graded centre and on
    # the white guides. Both ends meet the next road segment.
    for i in range(540):
        x=g.choice((7,109,217))+int(g.gauss(0,10))
        y=g.randrange(144)
        d.ellipse((x,y,x+g.randrange(2,10),y+g.randrange(3,15)),(183,163,129,g.randrange(9,32)))
    for x in (12,209):
        d.line((x,0,x,144),fill=(245,239,218,195),width=3)
        d.line((x+3,0,x+3,144),fill=(67,65,58,126),width=1)
    for x in range(6,220,9):
        d.line((x,39,x+2,41),fill=(71,70,63,68))
        d.line((x,85,x+2,86),fill=(41,40,33,65))
    put('haul',m,320,710)
    m,d=tile('net',544,710,192,144,(60,111,111),12)
    for x in range(-144,204,4):
        d.line((x,0,x+144,144),fill=(138,192,179,110))
        d.line((x,144,x+144,0),fill=(33,62,55,119))
    for x in range(1,192,12):
        d.line((x,0,x,144),fill=(149,215,208,134),width=2)
        d.line((x+1,0,x+1,144),fill=(34,66,68,165))
    put('net',m,544,710)
    for name,top,rgb in [('roof',854,(152,162,162)),('cabin',710,(203,208,198))]:
        m,d=tile(name,736,top,288,144,rgb,10)
        for x in range(4,288,5):
            d.line((x,0,x,144),fill=(14,18,36,61),width=2)
            d.line((x+2,0,x+2,144),fill=(243,246,244,82),width=1)
        if name=='cabin':
            for x in (12,97):
                d.rectangle((x,32,x+74,93),fill='#304450',outline='#cedde4',width=4)
                d.rectangle((x+5,37,x+69,58),fill='#536d79')
                d.line((x+43,32,x+43,93),fill='#b7cacf',width=3)
            d.rectangle((211,18,274,138),fill='#bcc2b9',outline='#5f7274',width=3)
            d.rectangle((220,32,263,69),fill='#455969')
            d.rectangle((219,80,224,85),fill='#41434a')
            d.rectangle((0,1,288,12),fill='#3a648a')
        put(name,m,736,top)
    m,d=tile('rods',0,854,304,164,(144,77,54),16)
    for y in range(1,164,5):
        d.line((0,y,304,y),fill=(70,36,17,220),width=2)
        d.line((0,y+2,304,y+2),fill=(243,146,88,164))
    for x in (25,111,212,279):
        d.rectangle((x,0,x+4,163),fill='#6e6051')
        d.line((x+2,0,x+2,164),fill='#d5c9a1')
    put('rods',m,0,854)
    m,d=tile('slab',304,854,256,164,(185,184,178),26)
    for x in range(12,256,24):
        d.line((x,2,x,164),(70,60,50,89))
    for y in range(4,164,16):
        d.line((0,y,256,y),(86,71,70,76))
    for i in range(226):
        x,y=g.randrange(256),g.randrange(164)
        d.ellipse((x,y,x+g.randrange(2,25),y+g.randrange(1,8)),(42,36,24,g.randrange(17,66)))
    put('slab',m,304,854)
    m,d=tile('barrier',560,854,176,164,(198,207,204),8)
    d.rectangle((0,16,176,77),fill='#e77b35')
    d.rectangle((0,96,176,134),fill='#7e888a')
    for x in range(-20,176,40):
        d.polygon([(x,96),(x+17,96),(x+46,134),(x+29,134)],fill='#efc761')
    for x in range(6,176,16):
        d.ellipse((x,9,x+3,12),fill='#526367')
    put('barrier',m,560,854)
    return image


def face(p,n,key,lit='black',uv=None,strength=1):
    if lit=='worklights':
        night=[(.5+x/192,.5-z/226) for x,_,z in p]
    else:
        night=None
    yard.panel(p,n,key,uv,lit,night)
    colors.extend([strength]*len(p))


def box(x,y,z,w,h,d,key,top=None,front=None,base=False,shine='black'):
    a,b=x-w/2,x+w/2
    l,r=z-d/2,z+d/2
    t=y+h
    for s in (-1,1):
        X0,Z0=(a,l) if s<0 else (b,r)
        face([(a,y,Z0),(b,y,Z0),(b,t,Z0),(a,t,Z0)],(0,0,s),front or key,shine)
        face([(X0,y,l),(X0,y,r),(X0,t,r),(X0,t,l)],(s,0,0),key,shine)
    face([(a,t,r),(b,t,r),(b,t,l),(a,t,l)],UP,top or key,shine)
    if base:
        face([(a,y,l),(b,y,l),(b,y,r),(a,y,r)],(0,-1,0),key,shine)


def beam(a,b,w,key,d=None,closed=False,shine='black'):
    """Rolled member. Keep a real section for the exposed skyline."""
    a,b=Vector(a),Vector(b)
    e=(b-a).normalized()
    u=e.cross(Vector(UP if abs(e.y)<.985 else (1,0,0))).normalized()*(w/2)
    v=e.cross(u).normalized()*((d or w)/2)
    for r,t in ((u,v),(v,u)):
        for sign in (-1,1):
            n=r*sign
            face([a+n-t,b+n-t,b+n+t,a+n+t],n,key,shine)
    if closed:
        for end,s in ((a,-1),(b,1)):
            face([end-u-v,end+u-v,end+u+v,end-u+v],e*s,key,shine)


def strip(a,b,w,key,y,lit='black'):
    dx,dz=b[0]-a[0],b[1]-a[1]
    k=w/(2*hypot(dx,dz))
    x,z=dz*k,-dx*k
    face([(a[0]-x,y,a[1]-z),(b[0]-x,y,b[1]-z),
          (b[0]+x,y,b[1]+z),(a[0]+x,y,a[1]+z)],UP,key,lit)


def mix(a,b,t):
    return a+(b-a)*max(0,min(1,t))


def deck(x,z):
    # Graded perimeter above the terrain triangles, carrying the haul ring.
    north=mix(18.55,20.08,(x+124)/90)
    east=mix(13.72,19.65,(20-z)/66)
    west=mix(16.84,18.55,(-z-85)/56)
    south=mix(13.72,16.84,(-x-101)/23)
    return mix(mix(mix(east,west,(-x+65)/160),north,(-z-101)/32),south,(z-96)/37)


def perimeter():
    # Hold all four public paths outside the closed fence. Front panels
    # follow the changing grade. Narrow physical flanges break the silhouette.
    outer=[(-124,-141),(-124,141),(124,141),(124,-141)]
    pit=[(-96,-113),(-96,113),(96,113),(96,-113)]
    for side,(a,b) in enumerate(zip(outer,outer[1:]+outer[:1])):
        x,z=a
        X1,Z1=b
        ix,iz=pit[side]
        jx,jz=pit[(side+1)%4]
        normal=Vector((z-Z1,0,X1-x)).normalized()
        inward=-normal
        count=[len(FRONT),16,18,16][side]
        def at(t):
            u,v=mix(x,X1,t),mix(z,Z1,t)
            h=deck(u,v)
            q=Vector((u,h,v))
            q1=Vector((mix(ix,jx,t),h,mix(iz,jz,t)))
            return q,q1
        for i in range(count):
            A,L=at(i/count)
            B,R=at((i+1)/count)
            gate=(side,i) in [(0,1),(1,9),(2,5),(3,13)]
            art=FRONT[i] if side==0 else 'sound'
            H=[5.85,5.5,7.05,7.05][side]
            def edge(p):
                h=grade(p.x,p.z)
                return Vector((p.x,h-.45,p.z)),Vector((p.x,h+H,p.z))
            low,high=edge(A)
            lo,hi=edge(B)
            flip=[(1,0),(0,0),(0,1),(1,1)] if i%2 and not gate else None
            face([low,lo,hi,high],normal,'gate' if gate else art,uv=flip)
            k=inward*.28
            face([A+k,B+k,hi+k,high+k],inward,'sound',strength=.88)
            face([high,hi,hi+k,high+k],UP,'alloy')
            # Cap, steel post and dark toe board outside. The toe board
            # keeps the pavement joint flush on the steep southern verge.
            beam(high+normal*.035,hi+normal*.035,.13,'oxide' if side>1 else 'silver',.12)
            beam(low+normal*.065,high+normal*.065,.13,'lead',.13)
            beam(low+Vector((0,.64,0))+normal*.055,lo+Vector((0,.64,0))+normal*.055,
                 .105,'lead',.42)
            if gate:
                beam(high,hi,.37,'deep',.65,True)
                for p,q in [(low,high),(lo,hi)]:
                    beam(p,q,.4,'porcelain',closed=True)
                    box(p.x,p.y+.52,p.z,.5,1.47,.5,'barrier','silver')
                q=(high+hi)*.5
                box(q.x,q.y-.24,q.z,.54,.32,.54,'lamp',shine='lamp')
            if side==0 and not gate:
                # Raised cover strips at the joints in the public panels.
                for t in (.166,.333,.5,.667,.834):
                    a=low.lerp(lo,t)+normal*.041
                    b=high.lerp(hi,t)+normal*.041
                    w=Vector((0,0,.037))
                    face([a-w,a+w,b+w,b-w],normal,'silver',strength=.75)
                if i%3==1:
                    a=high.lerp(hi,.5)
                    beam(a,a+normal*.22+Vector((0,.67,0)),.13,'lead')
                    p=a+normal*.22+Vector((0,.67,0))
                    box(p.x,p.y,p.z,.39,.28,1.36,'lead','silver',base=True)
                    box(p.x-.05,p.y-.082,p.z,.33,.08,1.21,'lamp',base=True,shine='lamp')
            if side!=0:
                beam(A+inward*.39,high+inward*.39,.26,'oxide')
                beam(high+inward*.14,hi+inward*.14,.19,'oxide')
                mid=(A+B)*.5
                p=(high+hi)*.5
                beam(mid+inward*.32,p+inward*.32,.18,'steel')
                beam(mid+inward*2.15,p+inward*.41-Vector((0,1,0)),.14,'oxide')
            # The ring road has tyre streaks along it and a separate
            # concrete apron. Use four corners shared with the shoring.
            D,E=A.lerp(L,.36),B.lerp(R,.36)
            F,G=A.lerp(L,.78),B.lerp(R,.78)
            face([A,B,E,D],UP,'slab',strength=.44 if side==0 else .64)
            face([D,F,G,E],UP,'haul',strength=.78 if side==0 else 1)
            face([F,G,R,L],UP,'slab',strength=.52 if side==0 else .79)
            lift=Vector((0,.053,0))
            face([F+lift,G+lift,G.lerp(R,.054)+lift,F.lerp(L,.054)+lift],UP,'porcelain')
            wall='wales' if side in (0,3) or side==2 and i>=10 else 'shotcrete'
            baseL,baseR=Vector((L.x,-.26,L.z)),Vector((R.x,-.26,R.z))
            face([baseL,baseR,R,L],inward,wall)
            # The ramp reaches daylight on the northwest run.
            if not (side==0 and i in (1,2)):
                cap=Vector((0,1.05,0))
                tape=side==3 or side==2 and i>=10 or side==1 and i<2
                face([L+cap,R+cap,R+cap+normal*.37,L+cap+normal*.37],UP,
                     'safety' if tape and i%2==0 else 'silver')
                face([L+normal*.37,R+normal*.37,R+cap+normal*.37,L+cap+normal*.37],normal,'barrier')
                face([L,R,R+cap,L+cap],inward,'barrier' if tape else 'slab')
                if tape:
                    line=cap+Vector((0,.39,0))+normal*.22
                    beam(L+line,R+line,.13,'copper')
                    for t in (0,.5):
                        support=L.lerp(R,t)
                        beam(support+cap+normal*.22,support+line,.13,'copper')
            if wall=='wales':
                for t in (.22,.48,.71,.89):
                    p=baseL.lerp(L,t)+inward*.26
                    q=baseR.lerp(R,t)+inward*.26
                    beam(p,q,.37,'steel',.22)
                beam(baseL+inward*.11,L+inward*.11,.27,'lead',.18)
    # Temporary storage and portable generators sit in the narrow apron
    # against the gate. Keep the tyre paths through the access free.
    for x,z,h in [(-119,94,16.84),(-118,-32,16.84),(-119,-67,16.84),
                  (102,133,13.72),(116,87,13.72),(52,-135,20.08)]:
        box(x,h,z,2.84,1.63,3.32,'alloy','roof','barrier')
        box(x,h+1.63,z,1.52,.24,2.55,'deep','pane')
    for x,z in [(-118,-101),(-118,-59),(-118,-9),(-118,-4),(-118,37),(-118,86),
                (2,134),(98,-134),(117,26),(117,54)]:
        cabin(x,deck(x,z),z,6.6,3.7,blue=x<-100)
    for x,z in LIGHTS:
        # Light standards grow from the concrete apron and point inward.
        sx=x*1.08
        sz=z*1.08
        assert max(abs(sx)-96,abs(sz)-113)>1, 'Light mast must stand on the apron'
        h=(deck(sx*1.25,sz) if abs(x)>80 else deck(sx,sz*1.26))+4
        beam((sx,h-5,sz),(sx,h,sz),.17,'lead')
        box(sx,h-.1,sz,1.86,.73,.6,'lead',base=True)
        box(sx,h+.02,sz+(.33 if z<0 else -.33),1.6,.46,.075,'lamp',shine='lamp')


def cabin(x,y,z,w,d,blue=False):
    box(x,y-.6,z,w,3.3,d,'sound','alloy','cabin')
    box(x,y+2.7,z,w+.28,.23,d+.25,'deep' if blue else 'alloy','blue' if blue else 'roof')
    box(x+w*.32,y+.08,z+d/2+.25,1.3,.26,.64,'lead','silver')
    box(x+w*.22,y+2.93,z-d*.19,1.35,.63,1.02,'alloy','lead')
    box(x+w*.22,y+3.56,z-d*.19,.77,.085,.75,'pane','charcoal')


def ramp():
    # Use distance along the centreline so the grade stays continuous as the
    # loaded trucks descend. The upper end meets the graded perimeter.
    cross=[]
    chain=[0]
    for a,b in zip(HAUL,HAUL[1:]):
        chain.append(chain[-1]+dist(a,b))
    for i,(x,z) in enumerate(HAUL):
        a=HAUL[max(0,i-1)]
        b=HAUL[min(i+1,len(HAUL)-1)]
        e=Vector((b[0]-a[0],0,b[1]-a[1])).normalized()
        m=Vector((-e.z,0,e.x)) if i else Vector((0,0,1))
        h=mix(deck(-124,-114.1)+.035,FLOOR+.04,chain[i]/chain[-1])
        p=Vector((x,h,z))
        row=[]
        for j in (-1,1):
            shoulder=p+m*(j*5.48)
            crest=p+m*(j*6.55)
            if i==0:
                for pt in (shoulder,crest):
                    pt.y=deck(-124,pt.z*141/113)+.035
            crest.y+=.32
            width=(1.77*h if j>0 else h*.86)
            if 8<=i<=13 and j>0:
                width=min(width,8)
            toe=crest+m*(j*width)
            toe.x=max(-95.92,toe.x)
            toe.z=max(-112.9,toe.z)
            toe.y=FLOOR+.04
            fold=crest.lerp(toe,.46)
            fold.y+=rng.uniform(-.22,.32)
            row.append([shoulder,crest,fold,toe])
        cross.append(row)
    for i,(a,b) in enumerate(zip(cross,cross[1:])):
        face([a[0][0],a[1][0],b[1][0],b[0][0]],UP,'haul')
        for j in [0,1]:
            face([a[j][0],a[j][1],b[j][1],b[j][0]],UP,'sand')
            for k in (1,2):
                key='canvas' if j and i<11 else 'slab'
                if (i,k) in [(2,2),(5,1)]:
                    key='slab'
                face([a[j][k],b[j][k],b[j][k+1],a[j][k+1]],UP,key,
                     strength=rng.uniform(.85,1) if j else rng.uniform(.54,.78))
            if i<13:
                d=Vector((0,.23,0))
                beam(a[j][1]+d,b[j][1]+d,.48,'safety' if i in [2,8,9] else 'alloy',.49)
                for f in (.12,.57):
                    p=a[j][1].lerp(b[j][1],f)
                    box(p.x,p.y,p.z,.24,.86,.24,'copper','lamp')
            if j and 2<=i<=8:
                # Thin seams between the tensioned covers.
                for k in (1,2):
                    beam(a[j][k],a[j][k+1],.16,'deep')
    # Wheel tracks continue onto the slab after the descent.
    for x in (34.3,39.5):
        strip((x,2),(x-2,6),.38,'lead',FLOOR+.075)


def braces():
    # Consecutive diagonal banks, with a common bearing on the temporary
    # works platform. Recessed side walls remain visible through the steel.
    up=Vector(UP)
    base=14.81
    for (ax,az),(bx,bz),h in [
            ((96,40),(65,77),15.3),((65,77),(28,113),base)]:
        a=Vector((ax,h,az))
        b=Vector((bx,h,bz))
        corner=Vector((ax,h,bz))
        n=Vector((az-bz,0,bx-ax)).normalized()
        face([a,corner,b],UP,'net',uv=[(0,0),(1,0),(1,1)])
        # End walls face the pit. Keep the long back edges clear of the
        # existing shoring so the two skins never occupy the same plane.
        for L,R in ((a,corner),(corner,b)):
            foot=13.72 if L.x==R.x==96 or L.z==R.z==113 else 0
            q=Vector((L.x,foot,L.z))
            r=Vector((R.x,foot,R.z))
            face([q,r,R,L],n,'wales',strength=.52)
        for j in range(7):
            y=up*(-j*2.17)
            beam(a+y,b+y,.83,'aqua',.55)
            # Lighter cap and the welded front edge of each waler.
            p,q=a+y+n*.42+up*.11,b+y+n*.42+up*.11
            face([p,q,q+up*.2,p+up*.2],n,'porcelain')
            for t in (.29,.71):
                post=a.lerp(b,t)+y
                beam(post,corner+y,.44,'jade',.45)
        # The white transverse members read even in the overhead view.
        for j in range(8):
            l=a.lerp(corner,j/8)
            r=b.lerp(corner,j/8)
            beam(l+up*.18,r+up*.18,.66,'jade',.39)
            beam(l+up*.42,r+up*.42,.41,'porcelain',.12)
        for k in range(8):
            post=a.lerp(b,k/7)+n*.28
            beam((post.x,.05,post.z),post+up*.53,.42,'aqua')
            for j in range(0,7,2):
                delta=up*(-2.17*j)
                beam(post+delta+n*.29-up*.31,post+delta+n*.29+up*.31,.71,'jade',.19)
        for l,r in ((a,corner),(corner,b)):
            beam(l+up*.51,r+up*.51,.59,'silver')
    # Join the two bearing faces with a service deck, then the corrugated
    # shed and the row of temporary offices above it.
    face([(65,base,77),(96,base,77),(96,base,113),(65,base,113)],UP,'slab')
    for a,b in [((96,77),(96,113)),((96,113),(65,113))]:
        x,z=a
        u,v=b
        face([(x,13.72,z),(u,13.72,v),(u,base,v),(x,base,z)],(v-z,0,x-u),'lead')
    for x in (72.3,83.4):
        box(x,base,96.3,9.7,3.3,23,'sound','roof','cabin')
        for s in (-1,1):
            x0=x+s*5.14
            face([(x0,base+3.29,84.35),(x0,base+3.29,108.25),
                  (x,base+4.1,108.25),(x,base+4.1,84.35)],UP,'roof')
        beam((x,base+4.12,84.25),(x,base+4.12,108.35),.36,'porcelain')
    for x,z in [(73,81),(81,81),(92,90),(92,96),(92,102)]:
        cabin(x,base,z,6.1,3.92)
    for x,z in [(116,96),(116,82),(117,68),(116,108),(117,120),(74,133),(56,133)]:
        cabin(x,deck(x,z),z,7.6,5.2)
    # Covered stair towers inside the retaining wall.
    for x,z,h in [(94,-71,19.65),(-1,-111,20.08)]:
        box(x,0,z,2.28,h,3.16,'sound','silver','shotcrete')
        for i in range(8):
            box(x,i*h/8,z,2.71,.21,3.61,'lead','silver')


def foundations():
    face([(-96,FLOOR,113),(96,FLOOR,113),(96,FLOOR,-113),(-96,FLOOR,-113)],
         UP,'floor','worklights')
    # The wider November pours leave a working gap between the mirrored
    # red webs. Their projecting flanges cast real shadows on the slab.
    for k,(x,z,w,d) in enumerate(PADS):
        def point(i,h,j):
            return (x+j,h,z+i) if k==0 else (x+i,h,z+j)
        def part(i,h,j,l,t,b,key,top=None):
            a,_,c=point(i,h,j)
            box(a,h,c,b if k==0 else l,t,l if k==0 else b,key,top)
        for j in [-12,12]:
            part(0,FLOOR,j,41,.46,8.5,'lead','porcelain')
            part(0,.54,j,38,.09,2.7,'wales','steel')
            for side in [-1,1]:
                part(0,.63,j+side*1.16,38,.79,.21,'steel','oxide')
                part(0,1.42,j+side*1.16,38,.13,.53,'rim','oxide')
            for i in range(-19,16,4):
                part(i+1,.64,j,.29,.87,2.22,'oxide','rim')
                beam(point(i+1,1.1,j-1),point(i+4.7,1.1,j+1),.22,'steel')
                for side in (-1,1):
                    part(i+1,.54,j+side*2.55,.32,1.37,.32,'steel','rim')
        for i in ([-17] if k==0 else [-17,16]):
            part(i,FLOOR,0,7,.46,15.5,'lead','porcelain')
            part(i,.54,0,1.3,.8,21.35,'steel','oxide')
        for i in (-19,-13,-7,-1,5,11,17):
            for j in (-17.36,17.36):
                part(i,FLOOR,j,.89,.79,.89,'wash','safety')
    # Alternating orange reflectors on the temporary rail by the second pour.
    for i in range(15):
        a=Vector((11,1.16,37+5*i))
        b=Vector((11,1.16,42+5*i))
        beam(a,b,.17,'safety' if i%2 else 'copper',.27)
        beam((a.x,.08,a.z),(a.x,1.45,a.z),.17,'amber')
    # Rows of short piles, stacked lengths of primer-coated steel, cribbing.
    for x,z,w,d in STEEL:
        count=max(2,round(d/2.9))
        for i in range(count):
            a=x+rng.uniform(-.43,.48)
            b=z+d*((i+.5)/count-.5)
            h=rng.uniform(.31,1.21)
            box(a,FLOOR,b,w*rng.uniform(.75,1),h,d/count*.77,'steel','rods')
            if i%3==0:
                box(a,h+FLOOR,b,w*.75,.15,.48,'oxide','rim')
        for j in range(3):
            u=x+(j-1)*w*.33
            v=z+d*.5+1
            length=w*(.38+.1*j)
            beam((u-length/2,.29,v),(u+length/2,.29,v+.43*j),.42,'oxide',.41)
    for x in range(-83,15,9):
        for z in range(-47,91,13):
            if rng.random()<.22 or any(abs(x-u)<w*.6+2 and abs(z-v)<d*.6+3
                for u,v,w,d in [*PADS,*STEEL]): continue
            box(x,FLOOR,z,1.32,.37,1.32,'lead','sand')
            box(x,.45,z,.51,.6,.51,'steel','safety')
    for x,z in [(57,-64),(36,-86),(48,-57),(4,-55),(18,-33),(-64,6),(62,38)]:
        # Shielded supplies with loose blue covers.
        box(x,FLOOR,z,7.3,1.05,3.45,'alloy','canvas')
        for n in [-2,2]:
            box(x+n,1.13,z,.17,.11,3.48,'sand')
    for x,z in [(51,-93),(75,-82),(75,-57),(87,-45),(58,-75),(71,-15),(-55,-38)]:
        for i in range(7):
            a,b=x+rng.uniform(-5,5),z+rng.uniform(-4,4)
            h=rng.uniform(.7,2.53)
            p=[(a+cos(j*pi/3)*rng.uniform(3,6),FLOOR,b+sin(j*pi/3)*rng.uniform(3,5)) for j in range(6)]
            for A,B in zip(p,p[1:]+p[:1]):
                face([A,B,(a,h,b)],UP,'slab',strength=rng.uniform(.35,.62))


def crane(x,z,dx,dz,key,number):
    # Telescoping booms in separate sections, with a black hoist line,
    # counterweight, outrigger shoes and a cabin facing the working radius.
    h=FLOOR
    box(x,h,z,2.9,.93,8,'rubber')
    for y in (-2.94,2.94):
        box(x,h+.75,z+y,7,.28,.53,'alloy')
        for side in (-1,1):
            box(x+side*3.26,h,z+y,.89,.19,.89,'steel')
            box(x+side*3.26,h+.19,z+y,.4,1.12,.4,'silver')
    box(x,h+.93,z,3.22,.66,8.93,key)
    box(x,h+1.59,z+3.2,3.11,1.74,2.25,'pane',key)
    box(x,h+1.59,z-1.9,3.12,1.88,3.7,key,'lead')
    box(x-1.72,h+1.59,z-.42,1.3,2.1,2.71,'pane',key)
    D=Vector((dx,0,dz)).normalized()
    a=Vector((x,h+2.95,z))
    b=Vector((x+dx,[25,31,19,23][number],z+dz))
    boom=(b-a).normalized()
    offset=Vector((0,1,0))
    # Thick lower box and receding bare-metal extensions.
    if number!=3:
        for i in range(4):
            u,v=a.lerp(b,i/4),a.lerp(b,(i+1)/4)
            beam(u,v,1.16-i*.18,key if i<2 else 'lead',closed=True)
            beam(v-boom*.39,v+boom*.035,1.32-i*.18,'silver',closed=True)
        beam(a+1.55*D-offset*.74,a.lerp(b,.33),.28,'alloy')
    else:
        # Pale green lattice visible above the southern work area.
        e=boom.cross(offset).normalized()
        n=e.cross(boom).normalized()
        for m in [-1,1]:
            for side in [-1,1]:
                w=(e*m+n*side)*.72
                beam(a+w,b+w,.2,'jade')
            for i in range(8):
                beam(a.lerp(b,i/8)+n*.72*m-e*.72,a.lerp(b,(i+1)/8)+n*.72*m+e*.72,.122,'jade')
                beam(a.lerp(b,i/8)+e*.72*m+n*.72,a.lerp(b,(i+1)/8)+e*.72*m-n*.72,.122,'aqua')
    pivot=a-D*2.8+offset*1.84
    beam(a,pivot,.55,key)
    beam(pivot,b,.077,'charcoal')
    beam(b,b+offset*.93,.32,'copper',closed=True,shine='led')
    for side in (-1,1):
        q=b+D*.17*side
        beam(q,(q.x,4.88,q.z),.065,'charcoal')
    box(b.x,4.11,b.z,.63,.84,.72,'amber','lead',base=True)


def tipper(x,z,h,turned=False):
    # The front and rear axles share an octagonal tyre section.
    # Rotate all the components together on the east-west work roads.
    first=len(yard.verts)
    box(x,h+.44,z,2.17,.55,5.7,'rubber')
    box(x,h+.87,z+2,2.65,1.88,2.16,'porcelain','silver')
    box(x,h+1.72,z+2.27,2.73,.87,1.79,'pane','porcelain')
    box(x,h+.91,z-1.02,2.78,1.53,3.77,'lead','slab')
    for sign in (-1,1):
        box(x+1.22*sign,h+.93,z-.98,.24,1.69,3.89,'oxide','silver')
        for v in (2.03,-1.94):
            centre=Vector((x+1.42*sign,h+.55,z+v))
            corners=[centre+Vector((0,.55*cos(i*pi/4),.55*sin(i*pi/4))) for i in range(8)]
            side=Vector((sign,0,0))
            for i,a in enumerate(corners):
                b=corners[(i+1)%8]
                face([centre,a,b],side,'charcoal')
                face([a,b,b-side*.39,a-side*.39],a+b-centre*2,'rubber')
    if turned:
        for i in range(first,len(yard.verts)):
            u,v,y=yard.verts[i]
            yard.verts[i]=(x-v-z,u-x-z,y)


def transport():
    for i,p in enumerate(PLANT):
        crane(*p,i)
    for x,z in TIPPERS:
        tipper(x,z,FLOOR)
    for x,z,h in [(-108,31,16.84),(-108,-72,16.84),(-107,105,16.84),
                  (107,98,13.72),(36,125,13.72),(24,-126,20.08)]:
        tipper(x,z,h,abs(z)>120)
    # Short excavator arms and dark crawler belts at the remaining spoil.
    for x,z in DIGGERS:
        for s in (-1,1):
            box(x+s*.87,FLOOR,z,.7,.93,4.3,'rubber','lead')
        box(x,1,z,2.7,1.12,3.74,'amber')
        box(x-.67,2.12,z+.33,1.41,1.54,2.08,'pane','gold')
        beam((x+.46,1.71,z),(x+1,4.91,z+4.86),.47,'amber',.62)
        beam((x+1,4.91,z+4.86),(x+.8,.9,z+7.14),.39,'amber',.48)
        box(x+.8,.11,z+7.14,1.3,.97,1.4,'lead','charcoal')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'yard.png'
        atlas().save(path)
        for part in (perimeter,ramp,braces,foundations,transport):
            part()
            print(part.__name__,len(yard.faces),'faces')
        yard.build(bpy.data.images.load(str(path)))
        mesh=bpy.data.objects[yard.name].data
        mesh.materials[0]['receiveShadow']=True
        paint=mesh.color_attributes.new(name='AO',type='BYTE_COLOR',domain='POINT')
        for i,(x,z,y) in enumerate(yard.verts):
            light=colors[i]
            if abs(x)<96.5 and abs(z)<113.5 and .1<y<18:
                # Shade the lower rows of anchors, struts and steelwork.
                gap=max(0,min(96-abs(x),113-abs(z)))
                light*=1-.44*exp(-gap/8-y/15)
                if y<.2:
                    light*=.64
            paint.data[i].color=(light,light,light,1)
        raw=Path(tmp)/'yard.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_extras=True,
                                  export_image_format='WEBP',export_image_quality=84,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,'-ke','-km','-cc',
                        '-vp','16','-vt','14','-vn','8'],check=True)
    print('Samseong GBC',out,Path(out).stat().st_size,'bytes')


if __name__ == '__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    export(args[0] if args else 'public/models/heroes/samseong-gbc.glb')
