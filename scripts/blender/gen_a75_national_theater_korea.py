"""국립극장 해오름극장, 달오름극장, 하늘극장 and 문화광장 below Namsan.

Build from the repository root with Blender 4.3, Pillow and Noto Sans CJK Bold (OFL).
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_a75_national_theater_korea.py -- raw.glb
cp raw.glb national-theater-korea.glb
node scripts/compress-heroes.mjs national-theater-korea.glb

No photos, brand marks, posters, private interiors or original signs embedded.
Public references viewed 2026-12-16. Photos are undated unless noted below.
https://www.ntok.go.kr/ntok/cm/cntnts/cntntsView.do?mi=21564&cntntsId=2623
https://www.ntok.go.kr/images/web/ntok/sub/state_map_kor01.png
https://www.ntok.go.kr/images/web/ntok/sub/state01.png
Official campus perspective and map. Haeoreum faces the ringed square, with
Daloreum behind it and the round Haneul to the right. Preserve the game's
original origin and yaw. In the old model the main front faced across the hill.
https://www.ntok.go.kr/ntok/cm/cntnts/cntntsView.do?mi=21226&cntntsId=2541
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_01_01.png
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_01_02.png
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_01_03.png
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_01_04.png
Official current front, both obliques and dusk. Fourteen supports, faceted
ribbed cornice, raised glazed terrace, shaded doors, no central grand stair.
https://www.ntok.go.kr/ntok/cm/cntnts/cntntsView.do?mi=21227&cntntsId=2539
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_02_01.png
https://www.ntok.go.kr/00_common/images/template/T0001/sub/img0302_02_02.png
Daloreum stair, paired shafts, curtain wall and projecting fly tower.
https://www.ntok.go.kr/ntok/cm/cntnts/cntntsView.do?mi=21228&cntntsId=2540
https://www.ntok.go.kr/upload/common/2025/img_66162794-4b46-4a1c-8bc6-7cb7e6de033c1736925240719.png
https://www.ntok.go.kr/upload/common/2025/img_47fae9fb-2f09-41bd-905d-f6463f0c00f21736925240719.png
2025 uploads. Haneul rounded eaves, main east return, lateral stair.
https://www.openstreetmap.org/way/486317489
https://www.openstreetmap.org/way/486317490
https://www.openstreetmap.org/way/420186101
OpenStreetMap contributors, ODbL. Measured plan axes about 46.88 degrees
and sizes 75 x 60 m, attached 136 x 56 m including west service wings.
Fit the east edge around existing c_3_3 building 21. Keep its low shell.
Roofs follow an aerial view (Esri World Imagery, looked at only, 2026-12-26):
pale membranes, the brown deck over the auditorium, eleven rows of solar
panels at the front, green coating on the west service wing.
Heights, profiles, planting, distant returns, equipment, glazing, entrances
and nighttime light levels are estimates (approxDims and approxFacade).
The plaza follows the game slope with a shallow descent off the lower edge.
Companions coll.json and far.json propose revised collision and distance
volumes. meta.json includes individual stair treads. compact.json contains
the same site with directional slopes and stepped slopes, all world-relative.
"""
import json
from math import cos, sin, pi, hypot, tau
from pathlib import Path
import random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts/blender'))
from station_coex import Layer, UV, SIZE, FONT  # noqa: E402

ID = 'national-theater-korea'
YAW, TURN = .7854, .0329
ANGLE = YAW + TURN
X = -18.25
FLOOR = -6.28
TERRACE = FLOOR + 5.16
SOFFIT = TERRACE + 15.68
ROOF = SOFFIT + 2.12
PITCH = 4.91
FRONT = 61.64
SKY_X, SKY_Z = 39.91, 37.70
RADIUS = 20.01

stone = Layer('National_theatre_granite', .72, .025)
metal = Layer('National_theatre_aluminium', .32, .39)
glass = Layer('National_theatre_glass', .29, .20, 1)
lamps = Layer('National_theatre_lights', .39, .08, 1.35)
LAYERS = (stone, metal, glass, lamps)
colliders, platforms, compact, distant = [], [], [], []


def rotate(x, z, angle):
    return x*cos(angle)+z*sin(angle), z*cos(angle)-x*sin(angle)


def plane(points, angle):
    return [[round(a, 3) for a in rotate(x,z,angle)] for x,z in points]


def rectangle(x0,x1,z0,z1):
    return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]


def hit(x0,x1,z0,z1,y):
    colliders.append(dict(pts=plane(rectangle(x0,x1,z0,z1),TURN),h=round(y,3)))


def platform(x0,x1,z0,z1,y,tier=False):
    # platformAt uses world-relative X and Z even for rotated landmarks.
    level=dict(pts=plane(rectangle(x0,x1,z0,z1),ANGLE),h=round(y,3))
    platforms.append(level)
    if not tier:
        compact.append(level)


def slope(points,base,x,z,du,dv,rise=0):
    """Store a plane or stepped plane in world-relative X/Z.

    slope is [y0, dz, offsetZ, dx, offsetX, optional rise]. At (lx,lz)
    compute q = dz*(lz + offsetZ) + dx*(lx + offsetX). For stairs replace
    q by floor(q/rise)*rise. The result is the landmark height plus y0 + q.
    Both offsets are negative coordinates of the foot of the slope.
    """
    x0,z0=rotate(x,z,ANGLE)
    dx,dz=rotate(du,dv,ANGLE)
    values=[base,dz,-z0,dx,-x0]
    if rise:
        values.append(rise)
    compact.append(dict(pts=plane(points,ANGLE),slope=[round(q,10)for q in values]))


def slope_stair(w,l,r,start,end,base,rise,n):
    pts=[w.p(u,0,d)[::2]for u,d in rectangle(l,r,start,end)]
    x,z=w.p((l+r)/2,0,end)[::2]
    # Protect both outer edges against 1 mm plan rounding. The 0.83 mm
    # extension is longer than half the diagonal of the rounding cell.
    epsilon=.00083
    x+=w.nx*epsilon
    z+=w.nz*epsilon
    g=-n*rise/(end-start+2*epsilon)
    slope(pts,base,x,z,g*w.nx,g*w.nz,rise)


def far(x0,x1,z0,z1,base,top,color):
    x,z=rotate((x0+x1)/2,(z0+z1)/2,ANGLE)
    distant.append(['b',round(x,2),round(base,2),round(z,2),round(x1-x0,2),
                    round(top-base,2),round(z1-z0,2),ANGLE,int(color,16)])


def atlas():
    """Single palette texture. Lighted layers use a separate night UV."""
    img = Image.new('RGB',(2048,2048),'#192634')
    d = ImageDraw.Draw(img)
    UV.clear()
    rng = random.Random(197310)

    def tile(name,x,y,w,h):
        UV[name] = x*SIZE/2048,y*SIZE/2048,w*SIZE/2048,h*SIZE/2048

    def fill(x,y,w,h,c):
        d.rectangle((x,y,x+w-1,y+h-1),'#'+c)

    def line(x1,y1,x2,y2,w,c):
        d.line((x1,y1,x2,y2),'#'+c,w)

    # Glass above the main balcony and at the smaller theatre. Paint the
    # interior ceiling bands separately from reflected sky and foliage.
    for key,yy,h,count in (('foyer',8,584,12),('dal',1028,310,10)):
        for is_night in (False,True):
            x0 = 8+1024*is_night
            tile(key+('N' if is_night else ''),x0,yy,1000,h)
            for i in range(count):
                u,v = x0+round(i*1000/count),x0+round((i+1)*1000/count)
                w = v-u
                for j in range(3):
                    y=yy+round(h*j/3)
                    t=yy+round(h*(j+1)/3)
                    if is_night:
                        warm = i%5!=4
                        c=('171d24','27272a','4d4039')[j] if warm else ('142031','192835','37474c')[j]
                        fill(u,y,w,t-y,c)
                        ceiling = ('6d5944','97714f','d7b789')[j] if warm else ('455363','566b76','a1b9bd')[j]
                        fill(u+2,y+8,w-4,12+6*j,ceiling)
                        fill(u+7,y+10,w-14,4,'ffe9b2' if warm else 'daf2fa')
                        if i%5 in (1,2,3):
                            strip=12 if i%2 else w-26
                            fill(u+strip,y+40,18,t-y-58,'66503a' if warm else '35464e')
                            for b in range(y+43,t-18,12):
                                fill(u+strip,b,18,2,'735536' if warm else '60707c')
                        for k in range(4):
                            line(u+9+18*k,y+14,u+20+9*k,y+(t-y)//3,1,'d9b17e')
                            fill(u+7+18*k,y+12,5,6,'fff3c8')
                            fill(u+18+9*k,y+(t-y)//3-2,4,4,'fff1cf')
                        fill(u+2,t-20,w-4,18,'2a211e')
                        if j==2 and i%4:
                            fill(u+8,t-72,w-20,38,'a7693d')
                            fill(u+9,t-70,w-22,4,'d5b586')
                            for k in range(5):
                                fill(u+15+k*10,t-65,2,28,'855833')
                    else:
                        c=('435f6c','678590','759598')[j]
                        fill(u,y,w,t-y,c)
                        fill(u+3,y+12,w-6,t-y-34,
                             rng.choice(('779fb4','8eaec1','97b6bd','7095a9')))
                        fill(u+4,y+26,w-8,5,'92a8b1')
                        fill(u+2,y+4,w-5,10,'203539')
                        fill(u+1,t-23,w-2,20,'344951')
                        fill(u+4,t-23,w-8,2,'95a5a1')
                        if i in (0,1,count-2,count-1):
                            fill(u+4,y+14,w//3,t-y-44,'263c45')
                        if (i+2*j)%4!=0:
                            a,b=u+round(.28*w),round(.38*w)
                            fill(a,y+30,b,t-y-57,'b3c3c9')
                            for s in range(a+1,a+b-1,6):
                                fill(s,y+30,2,t-y-58,'a9b9bd')
                            fill(a+b-2,y+30,2,t-y-57,'d0d5ce')
                        if j==2:
                            # Broken tree line. A few narrow curtain folds
                            # remain brighter than the shaded upper storeys.
                            for k in range(11):
                                a=u+4+int(k*w/13)
                                ht=rng.randint(12,34)
                                fill(a,t-ht-5,8,ht,'3e5351' if k%3 else '455b56')
                        else:
                            d.polygon([(u+4,y+25),(u+w//3,y+25),
                                       (u+w//3+13,t-29),(u+w//3+7,t-29)],'#7f9ca8')
                    for k in range(1,3):
                        xx=u+round(k*w/3)
                        fill(xx,y,2,t-y,'0a131c' if is_night else '31434c')
                        if not is_night:
                            fill(xx+2,y,1,t-y,'b5bdb9')
                    fill(u,y,3,t-y,'0b1219' if is_night else '22363e')
                    fill(u,y,w,3,'0b1219' if is_night else '152931')
                for k in range(3):
                    y=yy+round(h*(k+.76)/3)
                    fill(u,y,w,4,'0d141a' if is_night else '3c4a50')
                    if not is_night:
                        fill(u,y,w,1,'b0bab8')

    # Ground-level foyer. Cool laminated panes, timber slats, bright ticket
    # counter, ceiling slots and door stickers are drawn from scratch.
    for is_night in (False,True):
        x0=8+1024*is_night
        tile('entry'+('N' if is_night else ''),x0,610,1000,402)
        for i in range(10):
            x=x0+i*100
            if is_night:
                fill(x,610,100,402,'131b21')
                fill(x+5,621,90,67,'836449')
                fill(x+6,625,88,18,'c5ab83')
                fill(x+6,701,88,300,'7a6a55' if i%3 else '40454a')
                fill(x+7,705,86,40,'d4b079')
                fill(x+8,708,84,8,'ffefc7')
                fill(x+8,732,84,3,'fff1be')
                fill(x+8,821,84,111,'8d5b38' if i in (2,3,6,7) else '6b6259')
                fill(x+10,939,80,52,'514738')
                for k in range(8):
                    fill(x+12+k*10,836,3,92,'74503b')
                fill(x+8,930,84,7,'bf915d')
                if i in (1,8):
                    fill(x+11,782,78,82,'312d2e')
                    fill(x+17,793,66,10,'bb8965')
                    fill(x+18,817,60,36,'3f6474')
            else:
                fill(x,610,100,402,'14212a')
                fill(x+4,621,92,67,'30454b')
                fill(x+8,629,86,12,'6e7c80')
                fill(x+4,701,91,300,('556f73','6c8185','718c94')[i%3])
                for y,h,c in ((701,36,'213237'),(727,6,'79827d'),(738,3,'afaa97'),
                              (746,4,'707f7e'),(809,28,'415252'),(866,33,'354942'),
                              (903,46,'384238'),(955,11,'586566')):
                    fill(x+8,y,84,h,c)
                for a in range(8):
                    ht=rng.randrange(8,56)
                    fill(x+9+10*a,930-ht,10,ht,'30473e' if a%4 else '576859')
                fill(x+6,941,87,3,'929d94')
                fill(x+5,946,90,3,'636e69')
                if i%3==1:
                    fill(x+26,753,10,172,'657978')
                    fill(x+35,753,3,173,'80928b')
                if i in (1,8):
                    fill(x+12,782,76,76,'283536')
                    fill(x+18,793,64,11,'879089')
                    fill(x+19,817,60,36,'587887')
                fill(x+5,880,88,6,'899da3')
                fill(x+5,689,90,5,'b8beb9')
                fill(x+1,614,2,395,'8b9ca3')
                fill(x+95,614,2,395,'6e858a')

    # Twelve small repeatable architectural finishes. Real parallax at
    # eaves and reveals is modelled separately.
    for j,name in enumerate(('rib','ashlar','column','clay','silverGrid','air',
                             'pavers','roof','rail','glassBlock','mosaic','soffit')):
        x,y=6+340*(j%6),1350+164*(j//6)
        tile(name,x,y,328,152)
        if name in ('rib','column'):
            tones=('9f9585','a59a86','aea38e','b1a692','a79b89')
            if name=='column':
                tones=('ada08a','b1a58f','b9aa93','c6bba5')
            for i in range(41):
                xx=x+8*i
                fill(xx,y,8,152,rng.choice(tones))
                fill(xx,y,2,152,'897c6f')
                fill(xx+2,y,1,152,'c7bca6')
                for k in range(3):
                    fill(xx+4,y+rng.randrange(125),1,rng.randint(3,24),rng.choice(tones))
            if name=='column':
                for off in range(18,149,34):
                    fill(x,y+off,328,1,'897b6b')
        elif name=='mosaic':
            # New ceramic tessellation. No image or artwork is sampled.
            fill(x,y,328,152,'90a8ad')
            for row in range(25):
                for col in range(54):
                    a=x+2+6*col
                    b=y+1+6*row
                    wave=sin(col/7+row/4)+cos(col/4-row/6)
                    c=rng.choice(('6594ae','78a4b5','a4c6cb','add1d5'))
                    if wave>.75:
                        c=rng.choice(('d5cca1','eedfa9','d5d6ae','b2ccbf'))
                    elif wave<-.92:
                        c=rng.choice(('406f85','56879a','3c6484'))
                    fill(a,b,5,5,c)
                    fill(a,b,4,1,'c7d4d4')
        elif name=='air':
            fill(x,y,328,152,'253032')
            for t in range(0,148,8):
                fill(x,y+t,328,3,'58676f')
                fill(x,y+t+2,328,1,'899395')
            for s in range(0,326,66):
                fill(x+s,y,3,152,'a2a6a4')
        elif name=='rail':
            for i in range(8):
                xx=x+i*41
                fill(xx,y,41,152,rng.choice(('75969d','809ca3','789699','819d9f')))
                fill(xx+1,y+6,39,13,'9aafb0')
                fill(xx+2,y+89,36,59,'628185')
                fill(xx,y,2,152,'bdccca')
                fill(xx+30,y+124,4,17,'95a7a6')
                fill(xx,y+147,41,4,'5e686a')
        elif name=='glassBlock':
            for row in range(8):
                for col in range(16):
                    u,v=x+20*col,y+19*row
                    fill(u,v,20,19,'697f89')
                    fill(u+1,v+2,18,16,'bfcacc')
                    fill(u+4,v+4,14,12,'93acb6' if (col+row)%3 else '839faa')
                    fill(u+5,v+5,10,3,'d5ded5')
                    fill(u+6,v+13,8,2,'8397a0')
        else:
            tones={
                'ashlar': ('9e988d','928c80','969184','a49e91'),
                'clay': ('813f31','925342','804534','894b39'),
                'silverGrid': ('bfc6ca','c6cacc','cbd1d4','c9ced1'),
                'pavers': ('c0bcb3','c5c0b7','c4bfb4','c7c4bc'),
                'roof': ('797d7d','737a78','757b7b','717877'),
                'soffit': ('8e8476','928778','8c8274','918678')
            }[name]
            for row in range(8):
                for col in range(8):
                    xx,yy=x+41*col,y+19*row
                    fill(xx,yy,41,19,rng.choice(tones))
                    fill(xx,yy,41,1,'9c9c95' if name in ('pavers','silverGrid') else '68635d')
                    fill(xx,yy,1,19,'a2a29e' if name in ('pavers','silverGrid') else '6b6760')
                    if name in ('ashlar','clay'):
                        for i in range(3):
                            fill(xx+rng.randrange(36),yy+rng.randrange(15),3,3,rng.choice(tones))
    # Plain Korean labels drawn in a freely licensed typeface.
    for i,(text,name,bg) in enumerate((
        ('해오름극장','hae','b5bdc4'),
        ('달오름극장','dalText','827664'), ('하늘극장','sky','3a3c40'))):
        for night in (False,True):
            x,y=520+512*i,1686+116*night
            tile(name+('N' if night else ''),x,y,496,104)
            fill(x,y,496,104,'040609' if night else bg)
            font=ImageFont.truetype(FONT,88 if len(text)==5 else 95,index=1)
            if not night:
                d.text((x+251,y+49),text,'#474740',font,anchor='mm')
            d.text((x+248,y+46),text,'#f8f7ed' if not night else '#fff5d8',
                   font,anchor='mm')
    # Amber light grazes the lower few metres of the front shafts.
    tile('grazing',8,1686,496,220)
    fill(8,1686,496,220,'000000')
    for i in range(28):
        for j in range(42):
            x=8+124-112+i*8
            h=j/41
            dx=abs(i-13.5)/14
            gain=max(0,1-dx/(.51-.39*h))**.64*max(0,min(1,h*1.44))
            r,g,b=(round(c*gain)for c in (237,149,62))
            fill(x,1690+j*5,8,5,'%02x%02x%02x'%(r,g,b))
    palette=dict(lime='b3a697',straw='a99c85',sand='bbae95',columnEdge='c2b49e',
                 recess='675f54',concrete='9e9586',ash='847c72',light='c8c6bd',
                 top='7a8081',base='777470',dark='263438',blue='546e7c',
                 stone='b2ada1',railCap='dae0df',metal='abb5b6',alum='c4ccd0',
                 line='4f5559',sill='849399',joint='454d50',brass='aa8e61',
                 marble='d6d4cc',white='efefe8',wall='a69e90',mist='899b9b',
                 black='101921',lamp='ffe3a7',cool='eff8f6',lightOff='525758',
                 bark='5c5144',bark2='796450',pine='384d37',green='4d5a3c',
                 leaf='525a3a',olive='5c623f',grass='6d6f4a',teal='51756b',
                 moss='77754e',rock='8a8174',ochre='c8a679',wine='8d4334',
                 slate='4d5253',strip='575d5e',copper='806554',shadow='565650',
                 indigo='5065a4',oak='99704f',russet='9e5a3c',cedar='846037',
                 gold='bf9f49',lawn='6f6d48',sage='646b4c',spruce='426244',membrane='bfc5c6',seam='a7aeb0',deck='85775f',
                 deckLine='a89c84',coating='5f7f55',coatingLine='7c9672',panel='33474f',
                 cell='4c646c')
    for i,(key,value) in enumerate(palette.items()):
        x,y=(i%32)*64,1924+(i//32)*61
        fill(x,y,64,61,value)
        tile(key,x+32,y+30,0,0)
    # Supersample the eaves and letters without keeping four times as many
    # texels resident on the phone.
    img = img.resize((1024,1024),Image.Resampling.LANCZOS)
    # Small flat swatches (planting, roof coating) lose their hue in a shared
    # palette. Reserve one entry for each, then share the rest.
    rows=img.crop((0,962,1024,1023))
    flat=[rows.getpixel((16+32*(i%32),15+30*(i//32))) for i in range(len(palette))]
    shared=img.convert('P',palette=Image.Palette.ADAPTIVE,colors=256-len(flat),dither=Image.Dither.NONE)
    table=Image.new('P',(1,1))
    table.putpalette([v for c in flat for v in c]+shared.getpalette()[:3*(256-len(flat))])
    return img.quantize(palette=table,dither=Image.Dither.NONE)


def quad(u=0,v=1,b=0,t=1):
    return [(u,b),(v,b),(v,t),(u,t)]


def rect(x0,x1,z0,z1,y,key,layer=stone,s=1,uv=None):
    layer.panel([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],(0,s,0),key,uv)


def block(x0,x1,z0,z1,y0,y1,key,layer=stone,cap=None,under=None):
    assert x0<x1 and z0<z1 and y0<y1
    for side in (-1,1):
        x,z=(x0,z0) if side<0 else (x1,z1)
        layer.panel([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],(0,0,side),key)
        layer.panel([(x,y0,z0),(x,y0,z1),(x,y1,z1),(x,y1,z0)],(side,0,0),key)
    if cap:
        rect(x0,x1,z0,z1,y1,cap,layer)
    if under:
        rect(x0,x1,z0,z1,y0,under,layer,-1)


def circle(x,z,r,n=12,start=0):
    return [(x+r*cos(start+tau*i/n),z+r*sin(start+tau*i/n)) for i in range(n)]


def skin(a,b,y0,y1,key,layer=stone,inside=False,uv=None):
    """Bridge two plan loops with the same vertex count."""
    assert len(a)==len(b)
    for i in range(len(a)):
        p,q=a[i-1],a[i]
        r,s=b[i-1],b[i]
        nx,nz=q[1]-p[1],p[0]-q[0]
        if y0==y1:
            normal=(0,-1 if inside else 1,0)
        else:
            normal=(-nx,0,-nz) if inside else (nx,0,nz)
        coords=uv(i) if uv else None
        layer.panel([(p[0],y0,p[1]),(q[0],y0,q[1]),(s[0],y1,s[1]),(r[0],y1,r[1])],
                    normal,key,coords)


def flat(loop,y,key,layer=stone,up=True):
    for i in range(1,len(loop)-1):
        layer.panel([(x,y,z)for x,z in (loop[0],loop[i],loop[i+1])],
                    (0,1 if up else -1,0),key)


def post(x,z,y0,y1,r0,r1,key,n=10,layer=stone,cap=False):
    a,b=circle(x,z,r0,n,pi/n),circle(x,z,r1,n,pi/n)
    skin(a,b,y0,y1,key,layer)
    if cap:
        flat(b,y1,key,layer)


class Wall:
    """Store all distances on the visible side of one straight elevation."""
    def __init__(self,x,z,nx,nz):
        self.x,self.z=x,z
        self.nx,self.nz=nx,nz
        self.n=(nx,0,nz)

    def p(self,u,y,d):
        return (self.x+self.nz*u+self.nx*d,y,self.z-self.nx*u+self.nz*d)

    def front(self,a,b,y,t,d,key,mat=stone,uv=None,light=None):
        mat.panel([self.p(a,y,d),self.p(b,y,d),self.p(b,t,d),self.p(a,t,d)],
                  self.n,key,uv,light)

    def side(self,x,y,t,d,e,s,key,mat=stone):
        mat.panel([self.p(x,y,d),self.p(x,y,e),self.p(x,t,e),self.p(x,t,d)],
                  (s*self.nz,0,-s*self.nx),key)

    def horizontal(self,a,b,y,d,e,s,key,mat=stone):
        mat.panel([self.p(a,y,d),self.p(b,y,d),self.p(b,y,e),self.p(a,y,e)],
                  (0,s,0),key)

    def band(self,a,b,y,t,d,e,key,mat=stone,ends=True,top='metal',bottom='joint'):
        self.front(a,b,y,t,e,key,mat)
        if ends:
            self.side(a,y,t,d,e,-1,key,mat)
            self.side(b,y,t,d,e,1,key,mat)
        if top:
            self.horizontal(a,b,t,d,e,1,top,mat)
        if bottom:
            self.horizontal(a,b,y,d,e,-1,bottom,mat)

    def shaft(self,x,z,y,t,r,small=False,lit=False):
        u,_,v=self.p(x,0,z)
        n=10 if small else 12
        lower=circle(u,v,r,n,pi/n)
        upper=circle(u,v,r*1.03,n,pi/n)
        cap=circle(u,v,r*2.20,n,pi/n)
        stop=t-(.25 if small else .49)
        if lit:
            jlim=.36
            join=circle(u,v,r*(1+.03*jlim),n,pi/n)
            h=y+jlim*(stop-y)
            for i in range(n):
                (ax,az),(bx,bz)=lower[i-1],lower[i]
                (cx,cz),(dx,dz)=join[i-1],join[i]
                lamps.panel([(ax,y,az),(bx,y,bz),(dx,h,dz),(cx,h,cz)],(bz-az,0,ax-bx),
                            'column',quad(max(0,(i-.5)/n),(i+.5)/n,0,jlim),'grazing',
                            quad(max(0,(i-.5)/n),(i+.5)/n))
            skin(join,upper,h,stop,'column',uv=lambda i:quad(i/n,(i+1)/n,jlim,1))
        else:
            skin(lower,upper,y,stop,'column',uv=lambda i:quad(i/n,(i+1)/n))
        if small:
            # Shallow octagonal slabs, distinctly different from Haeoreum.
            top=circle(u,v,r*2.38,n,pi/n)
            skin(upper,top,stop,stop+.085,'straw')
            skin(top,top,stop+.085,t,'sand')
        else:
            skin(upper,cap,stop,t,'sand')
            # Casting ribs are separate at close range. The broad strip
            # across the centre remains open for the uplight.
            for s in (-1,1):
                k=x+s*r*.34
                self.band(k-r*.054,k+r*.054,y,stop,z+r*.87,z+r*.987,
                          'columnEdge',ends=True,top=None,bottom=None)


def walls(x0,x1,z0,z1):
    a,b=(x0+x1)/2,(z0+z1)/2
    return [Wall(a,z1,0,1),Wall(x1,b,1,0),Wall(a,z0,0,-1),Wall(x0,b,-1,0)]


def cornice(w,count,pitch,b,t,d,flare,depth):
    """Ribbed precast perimeter with a folded soffit and flared outside face."""
    half=count*pitch/2
    pattern=[(-half,d)]
    for i in range(count+1):
        c=-half+i*pitch
        for dx,dz in ((-.25,0),(-.105,1),(.105,1),(.25,0)):
            u=c+dx*pitch
            if -half<u<half:
                pattern.append((u,d+depth*dz))
    pattern.append((half,d))

    def p(u,y,e):
        if abs(u)==half:
            u += e if u>0 else -e
        return w.p(u,y,e)

    for (u,e),(v,f) in zip(pattern,pattern[1:]):
        a,c=p(u,b,e),p(v,b,f)
        g,l=p(u,t,e+flare),p(v,t,f+flare)
        span=hypot(c[0]-a[0],c[2]-a[2])
        stone.panel([a,c,l,g],w.n,'rib',quad(0,min(1,span/6)))
        stone.panel([p(u,b,0),p(v,b,0),c,a],(0,-1,0),'recess')
        stone.panel([p(u,t,0),p(v,t,0),l,g],(0,1,0),'top')


def entry_wall(w,width,y,top,n,doors):
    """A timber-backed glass lobby with paired recessed sliding doors."""
    span=width/n
    for i in range(n):
        a=-width/2+span*i
        b=a+span
        offset=-.44 if i in doors else 0
        c=((3*i)%7)/10
        w.front(a,b,y,top,offset,'entry',glass,quad(c,c+.4),'entryN')
        w.band(a-.052,a+.052,y,top,-.5,.07,'metal',metal,top=None,bottom=None)
        if i in doors:
            w.horizontal(a+.052,b-.052,top-.041,-.46,.015,-1,'metal',metal)
            w.horizontal(a,b,y+.014,-.47,.075,1,'slate')
            w.band(a,b,y+2.57,y+2.75,-.47,-.13,'alum',metal,False)
            for k in range(1,4):
                u=a+k*span/4
                w.band(u-.033,u+.033,y,y+2.57,-.45,-.35,'alum',metal,
                       top=None,bottom=None)
            for s in (-1,1):
                u=(a+b)/2+s*.13
                w.band(u-.027,u+.027,y+.76,y+1.38,-.45,-.275,'railCap',metal)
            w.front(a+.13,b-.13,y+.89,y+.94,-.33,'mist',metal)
            w.front(a+.14,b-.14,y+2.80,y+2.87,-.35,'lamp',lamps)
        else:
            w.band(a,b,y+2.7,y+2.78,0,.085,'alum',metal,False)
    w.band(width/2-.052,width/2+.052,y,top,-.5,.07,'metal',metal,top=None,bottom=None)
    w.band(-width/2,width/2,y+.01,y+.09,-.08,.115,'joint',metal,False)
    w.band(-width/2,width/2,top-.15,top+.01,-.08,.15,'sill',metal,False)


def curtain(w,width,y,t,bays,light,side=False):
    pane=width/bays
    lo,hi=-width/2,width/2
    uv=quad(.1,.6) if side else None
    w.front(lo,hi,y,t,0,light,glass,uv,light+'N')
    for i in range(bays+1):
        x=lo+pane*i
        w.band(x-.055,x+.055,y,t,-.02,.135,'sill',metal,top=None,bottom=None)
    # Staggered intermediate sun shelves. Backs stay in the curtain wall.
    for r in (.038,.140,.198,.259,.418,.476,.532,.689,.75,.815,.971):
        h=y+(t-y)*r+(.022 if w.nx else 0)
        w.band(lo-.21,hi+.21,h-.08,h+.08,-.015,.46,'alum',metal,
               ends=False,top='railCap',bottom='sill')
    for h in (y+.21,t-.31):
        h+=.022 if w.nx else 0
        w.band(lo,hi,h,h+.16,0,.205,'sill',metal,False)


def raised_letters(w,centre,y,width,height,d,depth):
    """Plain stick lettering in the two large stone elevations. No logomark."""
    # Use individual channel letters with dark returns. In the eave sign a
    # pair of aluminium rails bridges the concrete folds behind the letters.
    pitch=width/4

    for i,letter in enumerate('국립극장'):
        base=centre+(i-2)*pitch

        def point(p,offset=0):
            return w.p(base+p[0]*pitch,y+p[1]*height,d+offset)

        def line(x0,y0,x1,y1,t=.092):
            dx,dy=x1-x0,y1-y0
            r=t/(2*hypot(dx*pitch,dy*height))
            u,v=dy*r*height*height/pitch,-dx*r*pitch
            a,b=(x0+u,y0+v),(x1+u,y1+v)
            c,e=(x1-u,y1-v),(x0-u,y0-v)
            poly=(a,b,c,e)
            lamps.panel([point(p,depth)for p in poly],w.n,'white',lit='cool')
            for j in range(4):
                pp,qq=poly[j-1],poly[j]
                u,v=qq[0]-pp[0],qq[1]-pp[1]
                normal=(w.nz*v*height,-u*pitch,-w.nx*v*height)
                metal.panel([point(pp),point(qq),point(qq,depth),point(pp,depth)],
                            normal,'joint')

        def bar(a,b,h,t=.092):
            line(a,h,b,h,t)

        def upright(x,b,t,th=.092):
            line(x,b,x,t,th)

        if letter in '국극':
            for a,b in ((.93,.65),(.287,.029)):
                bar(.11,.79,a,.102)
                upright(.75,b,a-.051,.109)
            bar(.046,.876,.54,.092)
            if letter=='국':
                upright(.472,.365,.494,.102)
        if letter=='립':
            bar(.083,.512,.932,.089)
            bar(.083,.512,.732,.083)
            upright(.474,.774,.888)
            upright(.12,.58,.69)
            bar(.083,.558,.535,.088)
            upright(.738,.469,1,.111)
            bar(.141,.779,.079,.095)
            bar(.22,.70,.253,.085)
            for x in (.183,.737):
                upright(x,.126,.428,.112)
        if letter=='장':
            bar(.072,.556,.921,.098)
            upright(.316,.79,.872,.107)
            line(.327,.806,.077,.541,.102)
            line(.314,.77,.552,.55,.10)
            upright(.695,.477,1,.116)
            bar(.739,.877,.735,.103)
            for j in range(16):
                def ring(k,inner=False):
                    a=tau*k/16
                    return .448+(.237 if inner else .321)*cos(a),.228+(.121 if inner else .221)*sin(a)
                a,b=ring(j),ring(j+1)
                c,e=ring(j+1,True),ring(j,True)
                lamps.panel([point(p,depth)for p in (a,b,c,e)],w.n,'white',lit='cool')
                for pp,qq in ((a,b),(c,e)):
                    u,v=qq[0]-pp[0],qq[1]-pp[1]
                    metal.panel([point(pp),point(qq),point(qq,depth),point(pp,depth)],
                                (w.nz*v*height,-u*pitch,-w.nx*v*height),'joint')


def membrane(x0,x1,z0,z1,y):
    """Low kerb and welded seams of a pale sheet roof."""
    for a,b,c,d in ((x0,x1,z0,z0+.3),(x0,x1,z1-.3,z1),
                    (x0,x0+.3,z0+.3,z1-.3),(x1-.3,x1,z0+.3,z1-.3)):
        block(a,b,c,d,y-.02,y+.3,'light',cap='light')
    n=round((x1-x0)/4)
    for i in range(1,n):
        x=x0+(x1-x0)*i/n
        rect(x-.05,x+.05,z0+.3,z1-.3,y+.03,'seam')


def main_stage():
    # The stepped rear spans the covered work yard and both public halls.
    block(-78.72,-51.4,-51.55,4.28,-3.9,9.48,'ashlar',cap='coating')
    for z in (-41,-31,-21.7,-12,-3):
        rect(-78.4,-51.7,z-.12,z+.12,9.5,'coatingLine')
    block(-51.5,9.28,-46.55,4.31,-9.2,10.56,'ashlar',cap='membrane')
    hit(-78.72,-51.4,-51.55,4.28,9.48)
    hit(-51.5,9.28,-46.55,4.31,10.56)
    far(-78.72,-51.4,-51.55,4.28,-3.9,9.48,'91897c')
    far(-51.5,9.28,-46.55,4.31,-9.2,10.56,'91897c')
    for w,wid,top in ((Wall(-65.06,-51.55,0,-1),26.62,9.48),
                      (Wall(-21.11,-46.55,0,-1),60.56,10.56),
                      (Wall(-78.72,-23.63,-1,0),55.83,9.48)):
        for row in range(2):
            y=3.3+row*3.42
            for j in range(round(wid/4.2)):
                x=(j+.5)*wid/round(wid/4.2)-wid/2
                w.front(x-1.23,x+1.23,y,y+1.32,.048,'dal',glass,quad(.2,.3,.04,.38),'dalN')
            w.band(-wid/2,wid/2,y-.26,y-.12,0,.21,'wall',ends=False)
        w.band(-wid/2,wid/2,top-.28,top+.18,-.32,.29,'concrete',ends=False)
    # Fly tower. Tall narrow joints and two short window banks visible over
    # Daloreum. Set the equipment back from the silhouette.
    left,right,rear,face=-43.7,7.3,-20.25,5.8
    block(left,right,rear,face,10.55,35.68,'ashlar')
    block(left-.18,right+.18,rear-.18,face+.18,35.67,36,'ash',cap='membrane')
    membrane(left,right,rear,face,36)
    hit(left,right,rear,face,36)
    far(left,right,rear,face,10.56,36,'918a7f')
    for w,width in zip(walls(left,right,rear,face),(51,26.05,51,26.05)):
        count=round(width/1.94)
        for j in range(count):
            l=-width/2+j*width/count
            w.front(l+.02,l+width/count-.02,10.67,35.66,.025,
                    'column' if j%4 in (0,1) else 'ashlar')
        for s in (-1,1):
            x=(width*.5-2.24)*s
            for i in range(4):
                y=20.34+3.73*i
                w.front(x-.57,x+.57,y,y+.86,.07,'black',metal)
                w.front(x-.41,x+.41,y+.11,y+.72,.105,'blue',metal)
        w.front(-width/2,width/2,35.08,35.27,.055,'recess')
    right_side=Wall(right,-7.225,1,0)
    raised_letters(right_side,.74,31.55,14.24,3.67,.063,.22)
    for x in (-37,-26,-15):
        block(x,x+5,-41,-37,10.51,12.42,'air',cap='sill')
        block(x-.14,x+5.14,-41.15,-36.87,12.4,12.54,'metal',metal,'metal')


def roof_hae(half,rear):
    # Detached tall scalloped roof with a rectangular clerestory and ledges.
    for j,w in enumerate(walls(X-half,X+half,rear,FRONT)):
        cornice(w,13 if j%2==0 else 11,PITCH,SOFFIT,ROOF,2.01,.32,.63)
    rect(X-half,X+half,rear,FRONT,ROOF,'membrane')
    for side in (-1,1):
        for z in range(10,40,6):
            a,b=sorted((X+side*21.2,X+side*half))
            rect(a,b,z-.06,z+.06,ROOF+.03,'seam')
    rect(X-half,X+half,rear,FRONT,SOFFIT,'soffit',stone,-1)
    # Anchor the grid of recessed square soffit coffers at the column heads.
    front=Wall(X,FRONT,0,1)
    for w in (front,Wall(X-half,(rear+FRONT)/2,-1,0),Wall(X+half,(rear+FRONT)/2,1,0)):
        broad=w==front
        count=13 if broad else 11
        for i in range(count):
            u=PITCH*(i-(count-1)/2)
            offset=0 if broad else .059
            w.horizontal(u-1.69,u+1.69,SOFFIT-.021-offset,-2.4,1.16,-1,'soffit')
            w.horizontal(u-1.33,u+1.33,SOFFIT-.05-offset,-2.16,.92,-1,'ash')
            w.horizontal(u-.16,u+.16,SOFFIT-.066-offset,-1.24,-.93,-1,'lamp',lamps)
    # Raised roof of the auditorium, from the fly tower to the solar panels.
    x0,x1,z0,z1,top=X-20.1,X+20.7,5.98,39.8,ROOF+4.6
    block(x0,x1,z0,z1,ROOF-.05,top,'ashlar',cap='deck')
    for a,b,c,d in ((x0,x1,z1-.35,z1),(x0,x0+.35,z0,z1-.35),(x1-.35,x1,z0,z1-.35)):
        block(a,b,c,d,top-.02,top+.35,'ash',cap='concrete')
    rect(x0+.4,x1-.4,22.4,22.6,top+.03,'deckLine')
    rect(X-.1,X+.1,z0,22.4,top+.03,'deckLine')
    rect(X+2.9,X+3.1,22.6,z1-.4,top+.03,'deckLine')
    hit(x0,x1,z0,z1,top)
    far(x0,x1,z0,z1,ROOF,top,'857a68')
    # Eleven rows of panels, 6.25 m apart, tilted towards the south west.
    for i in range(11):
        x=X+6.25*(i-5)
        a,b,l,h,f,g=x-2.05,x+2.05,ROOF+.35,ROOF+1.85,41.9,59.3
        metal.panel([(a,l,g),(b,h,g),(b,h,f),(a,l,f)],(-(h-l),b-a,0),'panel')
        metal.panel([(b,ROOF,f),(b,ROOF,g),(b,h,g),(b,h,f)],(1,0,0),'metal')
        for z,s in ((f,-1),(g,1)):
            metal.panel([(a,l,z),(b,h,z),(b,ROOF,z)],(0,0,s),'metal')
        for k in range(1,9):
            z=f+(g-f)*k/9
            metal.panel([(a,l+.02,z+.05),(b,h+.02,z+.05),(b,h+.02,z-.05),(a,l+.02,z-.05)],
                        (-(h-l),b-a,0),'cell')
        c,m=(a+b)/2,(l+h)/2
        metal.panel([(c-.06,m,g),(c+.06,m+.05,g),(c+.06,m+.05,f),(c-.06,m,f)],(-(h-l),b-a,0),'cell')
    # Cooling units beside the auditorium.
    for x,z,u,v in ((X-25.4,26,3.2,3.6),(X-26.2,33.6,3.7,4.2)):
        block(x-u,x+u,z-v,z+v,ROOF,ROOF+1.9,'air',metal,'sill')
    for x in (X-half-1.8,X,X+half+1.8):
        post(x,FRONT+1.66,ROOF-.05,ROOF+2.74,.049,.024,'metal',6,metal)
    # Dimensional name band across the right-hand folds. Omit the logo.
    for y in (SOFFIT+.56,SOFFIT+1.45):
        front.band(20.35,28.4,y,y+.04,2.86,3.025,'ash',metal,
                   top='concrete',bottom='ash')
    raised_letters(front,24.51,SOFFIT+.30,8.46,1.38,3.01,.126)


def main_doors(half,wall_z,glass_half):
    # Beneath the deep overhang a low row of square, tapered stone piers
    # carries the first-floor terrace. Set three double-door banks behind it.
    underside=FLOOR+3.73
    w=Wall(X,wall_z,0,1)
    entry_wall(w,2*glass_half,FLOOR,underside,12,{3,5,6,8})
    for x in (-27.33,-17.05,-5.72,5.72,17.05,27.33):
        cx=X+x
        skin(rectangle(cx-.86,cx+.86,60.4,62.16),rectangle(cx-.65,cx+.65,60.62,61.95),
             FLOOR,underside,'ashlar')
        hit(cx-.75,cx+.75,60.48,62.06,underside)
    for side in (-1,1):
        x=X+side*half
        for z in (11.4,20.9,30.46,40.03,49.6,59.13):
            post(x,z,-10.74,underside,.87,.69,'ashlar',8)
            hit(x-.69,x+.69,z-.69,z+.69,underside)
    # Deep, silver-clad centre with a separate balcony guard. An angled
    # return over the entrance is visible below the theatre name.
    w=Wall(X,FRONT,0,1)
    w.band(-21.33,21.33,underside,TERRACE,2.19,3.65,'silverGrid',metal)
    w.front(-20.93,20.93,underside+.08,TERRACE-.06,3.68,'silverGrid',metal,quad(0,1,.2,.47))
    w.front(-3.19,3.19,underside+.33,TERRACE-.29,3.725,'hae',lamps,light='haeN')
    w.front(-20.8,20.8,TERRACE,TERRACE+1.31,3.47,'rail',metal)
    w.band(-20.84,20.84,TERRACE+1.29,TERRACE+1.355,3.40,3.55,'railCap',metal)
    for i in range(25):
        a=41.6*(i/24-.5)
        w.front(a-.025,a+.025,TERRACE+.10,TERRACE+1.3,3.498,'metal',metal)
    for s in (-1,1):
        w.side(s*20.8,TERRACE,TERRACE+1.31,-.2,3.48,s,'rail',metal)
    # A shallow three-part canopy on the upper terrace with individual
    # recessed downlights and steel brackets.
    for a,b,t in ((-19.28,-9.52,3.03),(-9.52,9.52,3.49),(9.52,19.28,3.03)):
        y=TERRACE+t
        w.band(a,b,y,y+.16,-4.52,1.65,'alum',metal,top='rail',bottom='mist')
        steps=round((b-a)/1.65)
        for j in range(steps):
            u=a+(b-a)*(j+.5)/steps
            w.band(u-.06,u+.06,y-.145,y,-4.73,1.89,'metal',metal)
            w.horizontal(u-.21,u+.21,y-.18,1.12,1.55,-1,'lamp',lamps)
            w.front(u-.11,u+.11,y-.111,y-.02,1.91,'lamp',lamps)
            for s in (-1,1):
                metal.panel([w.p(u+s*.074,y-.16,1.88),w.p(u+s*.074,y-.16,-3.45),
                             w.p(u+s*.074,y-.45,-3.45)],(s,0,0),'sill')
    for j in range(11):
        x=PITCH*(j-5)
        w.horizontal(x-.16,x+.16,underside-.02,-.98,-.57,-1,'lamp',lamps)
    # Walkable threshold below the gallery.
    block(X-half-1.91,X+half+1.91,wall_z-.09,66,-10.83,FLOOR,'ashlar',cap='pavers')
    platform(X-half-1.91,X+half+1.91,wall_z-.09,66,FLOOR)
    hit(X-half-1.91,X+half+1.91,wall_z-.09,66,FLOOR-.10)


def haeoreum():
    half=PITCH*6.5
    glass_half=half-PITCH
    rear=FRONT-PITCH*11
    wall_z=FRONT-PITCH
    middle=(rear+FRONT)/2
    underside=FLOOR+3.73
    # Lower sides, the recessed glazed corners and the opaque auditorium.
    block(X-glass_half,X+glass_half,4.24,wall_z-.55,-10.73,underside,'ashlar')
    rect(X-glass_half,X+glass_half,wall_z-.60,wall_z-.09,FLOOR,'joint')
    for side in (-1,1):
        Wall(X,wall_z,0,1).side(side*glass_half,-10.73,underside,-.55,0,side,'ashlar')
    hit(X-glass_half,X+glass_half,4.22,wall_z-.06,ROOF)
    far(X-29,X+29,4.25,58,-9.95,SOFFIT,'9b9284')
    block(X-half-2.29,X+half+2.29,4.27,FRONT+2.19,underside,TERRACE,
          'rib',cap='pavers',under='soffit')
    far(X-half-2.35,X+half+2.35,4.27,FRONT+2.84,SOFFIT,ROOF,'978b7b')
    block(X-glass_half,X+glass_half,4.2,41.55,TERRACE,SOFFIT,'clay')
    curtain(Wall(X,wall_z,0,1),2*glass_half,TERRACE,SOFFIT,11,'foyer')
    for side in (-1,1):
        x=X+side*glass_half
        w=Wall(x,(wall_z+41.55)/2,side,0)
        curtain(w,wall_z-41.55,TERRACE,SOFFIT,3,'foyer',True)
        w=Wall(x,26.1,side,0)
        w.front(-11,11,TERRACE,SOFFIT,.065,'clay')
        for i in range(-2,3):
            k=4.34*i
            w.band(k-.41,k+.41,TERRACE,SOFFIT,.01,.26,'concrete',
                   top=None,bottom=None)
            w.front(k+.61,k+1.84,TERRACE+3.36,TERRACE+12.75,.083,'rib')
        for j in range(2):
            ww=Wall(x,38+j*9,side,0)
            ww.front(-3.33,3.33,-7.08,underside,.08,'entry',glass,
                     quad(.1,.54),'entryN')
    front=Wall(X,FRONT,0,1)
    for i in range(14):
        front.shaft(PITCH*(i-6.5),0,TERRACE,SOFFIT,.647,lit=2<=i<12)
    for s in (-1,1):
        side=Wall(X+s*half,middle,s,0)
        for i in range(11):
            z=rear+PITCH*i
            side.shaft(s*(middle-z),0,TERRACE,SOFFIT,.647)
    main_doors(half,wall_z,glass_half)
    roof_hae(half,rear)


def stair(w,half,start,end,los,his,n,rails=True,cross=0):
    """Rise toward a wall. The short right-hand flight banks with the plaza."""
    rise=(his-los)/n
    tread=(end-start)/n

    def p(u,h,dist):
        return w.p(u,h+u*cross,dist)

    def corners(a,b,l,r):
        v,w0=p(l,0,a),p(r,0,b)
        return min(v[0],w0[0]),max(v[0],w0[0]),min(v[2],w0[2]),max(v[2],w0[2])

    for i in range(n):
        a=end-(i+1)*tread
        b=end-i*tread
        y=los+(i+1)*rise
        lower=y-rise-(1.41 if i==0 else 0)
        stone.panel([p(-half,lower,b),p(half,lower,b),p(half,y,b),p(-half,y,b)],w.n,'ash')
        stone.panel([p(-half,y,a),p(half,y,a),p(half,y,b),p(-half,y,b)],(0,1,0),'pavers')
        stone.panel([p(-half,y-.036,b+.014),p(half,y-.036,b+.014),
                     p(half,y,b+.014),p(-half,y,b+.014)],w.n,'light')
        sections=max(1,round(2*half*abs(cross)/.178))
        for j in range(sections):
            l,r=half*(2*j/sections-1),half*(2*(j+1)/sections-1)
            platform(*corners(a,b,l,r),y+cross*(l+r)/2,tier=True)
            if i==0:
                slope_stair(w,l,r,start,end,y+cross*(l+r)/2,rise,n)
        # Low solid volumes stop the player entering the upper stairs
        # from the side while allowing normal travel across the treads.
        if i%5==0:
            hit(*corners(max(start,a-4*tread),b,-half,half),y-half*abs(cross)-.09)
    for s in (-1,1):
        u=s*half
        normal=(s*w.nz,0,-s*w.nx)
        stone.panel([p(u,los-1.45,start),p(u,los-1.45,end),p(u,los+.16,end),
                     p(u,his+.16,start)],normal,'ashlar')
        for h,h2,key in ((.11,.24,'stone'),(.97,1.04,'sill')):
            if h>.5 and not rails:
                continue
            u0,u1=u-s*.075,u+s*.075
            for xx,ns in ((u0,-1),(u1,1)):
                metal.panel([p(xx,los+h,end),p(xx,his+h,start),
                             p(xx,his+h2,start),p(xx,los+h2,end)],
                            (ns*normal[0],0,ns*normal[2]),key)
            metal.panel([p(u0,los+h2,end),p(u1,los+h2,end),
                         p(u1,his+h2,start),p(u0,his+h2,start)],(0,1,0),'railCap')
        if rails:
            for j in sorted(set(range(0,n+1,4))|{n}):
                k=start+tread*j
                y=his-rise*j+u*cross
                w.band(u-.035,u+.035,y+.14,y+1.01,k-.035,k+.035,'sill',metal,
                       top=None,bottom=None)


def side_stair():
    # The side flight beside Haneul, visible from the round theatre plaza.
    w=Wall(18.08,0,0,1)
    stair(w,1.22,6.42,17.54,-7.19,TERRACE,34)
    block(15.955,19.38,4.29,6.42,-8.42,TERRACE,'ashlar',cap='pavers')
    platform(15.955,19.37,4.29,6.42,TERRACE)
    hit(15.955,19.38,4.29,6.42,TERRACE-.05)
    for j in range(11):
        z=FRONT-PITCH*(j+1)
        hit(13.11,14.22,z-.555,z+.555,SOFFIT)
    platform(9.31,15.955,4.28,56.65,TERRACE)
    # Separate glass parapet below the tall piers.
    w=Wall(15.82,37.04,1,0)
    w.front(-19.18,19.18,TERRACE,TERRACE+1.05,0,'rail',metal)
    w.band(-19.18,19.18,TERRACE+1.05,TERRACE+1.12,-.08,.08,'railCap',metal)


def daloreum():
    # Smaller house facing the eastern drive. The right end has a separate
    # entry stair, twin columns and deeper amber glazing than the main hall.
    ground=-9.07
    floor=-4.33
    beam=7.03
    top=8.53
    x0,x1,z0,z1=10.82,47.82,-25.65,2.35
    cx,cz=(x0+x1)/2,(z0+z1)/2
    block(9.24,44.94,-27.7,-.20,-10.4,floor,'ashlar')
    block(9.26,44.72,-27.46,-11.44,floor,beam,'clay')
    block(9.24,26.7,-12.0,-.14,floor,beam,'ashlar')
    hit(9.24,44.79,-27.64,-.15,top)
    far(9.24,46.8,-27.6,.20,-10.4,beam,'897f70')
    far(9.46,49.28,-27.7,4.3,beam,top,'b0a18e')
    block(9.23,49.41,-27.65,4.25,floor-1.1,floor,'rib',cap='pavers',under='recess')
    w=Wall(44.99,cz,1,0)
    curtain(w,23.4,floor,beam,6,'dal')
    curtain(Wall(35.82,-.095,0,1),18.58,floor,beam,5,'dal')
    entry_wall(Wall(45.51,cz,1,0),14.7,floor,floor+3.36,4,{1,2})
    w=Wall(0,cz,1,0)
    stair(w,8.5,49.41,57.08,ground,floor,26)
    platform(44.92,49.41,-25.61,3.98,floor)
    platform(9.32,44.92,-.10,4.24,floor)
    for j,wall in enumerate(walls(x0,x1,z0,z1)):
        count=9 if j%2==0 else 7
        pitch=(x1-x0)/count if j%2==0 else (z1-z0)/count
        cornice(wall,count,pitch,beam,top,1.43,.22,.47)
        if j<2:
            for k in range(count+1):
                u=pitch*(k-count/2)
                if j==1 and k==0:
                    continue
                for offset in ((0,) if k in (0,count) else (-.47,.47)):
                    wall.shaft(u+offset,0,floor,beam,.327,True)
                px,_,pz=wall.p(u,0,0)
                span=.25 if k in (0,count) else .71
                dx,dz=(span,.25) if j==0 else (.25,span)
                hit(px-dx,px+dx,pz-dz,pz+dz,beam)
            for k in range(count):
                u=pitch*(k-(count-1)/2)
                wall.horizontal(u-.15,u+.15,beam-.06,-.14,.16,-1,'lamp',lamps)
    rect(x0,x1,z0,z1,beam,'soffit',stone,-1)
    rect(x0,x1,z0,z1,top,'membrane')
    block(10.9,35.6,-19.6,-5.4,top-.06,top+4.6,'sand',cap='membrane')
    membrane(10.9,35.6,-19.6,-5.4,top+4.6)
    hit(10.9,35.6,-19.6,-5.4,top+4.6)
    far(10.9,35.6,-19.6,-5.4,top,top+4.6,'b7a993')
    w.front(-3.77,3.77,beam+.18,top-.04,50.01,'dalText',lamps,light='dalTextN')
    w=Wall(cx,4.45,0,1)
    w.front(-2.52,2.52,beam+.19,top-.18,0,'dalText',lamps,light='dalTextN')
    for x in (11.3,19.5,27.7,35.9,44.1):
        post(x,2.25,-9.47,floor-1.1,.47,.38,'ashlar',8)
        hit(x-.38,x+.38,1.87,2.63,floor-1.1)


def haneul():
    """Close the open part of the retained C-shaped low shell, then cap it."""
    x,z=SKY_X,SKY_Z
    n=48
    lower,band,top=-11.1,-4.74,1.12
    for radius,y,t,key,mat in ((RADIUS+.02,lower,band,'ashlar',stone),
                               (20.12,band,band+.62,'joint',metal),
                               (20.02,band+.62,.66,'silverGrid',stone),
                               (20.16,.66,top,'alum',metal)):
        loop=circle(x,z,radius,n)
        skin(loop,loop,y,t,key,mat,
             uv=(lambda i:quad(.09,.47)) if y==lower else None)
    for j in range(n):
        a=tau*(j+.5)/n
        w=Wall(x,z,cos(a),sin(a))
        offset=20.02*cos(pi/n)
        if j not in (3,4,5,15,16):
            w.front(-1.19,1.19,band+.85,.14,offset+.033,'glassBlock',metal,quad(0,.54))
            w.front(-1.14,1.14,.20,.61,offset+.047,'air',metal)
        else:
            w.front(-.95,.95,band+1,.23,offset+.055,'rail',metal)
        if j%4==1:
            w.band(-.155,.155,band+.60,.94,offset-.03,offset+.35,'stone',
                   top=None,bottom=None)
            w.band(-.38,.38,-1.20,-.84,offset+.02,offset+.56,'silverGrid')
        if j%3==1 and j not in (10,13,16,40):
            w.front(-.65,.65,-7.76,-6.23,offset+.049,'air',metal)
    # A broad shallow drum. Keep all sectors clear of the road on the east.
    loop0=circle(x,z,20.14,n)
    def eave(r):
        def vertex(a):
            extra=min(1,max(0,.86-1.06*cos(a)))
            return x+(r+extra)*cos(a),z+(r+extra)*sin(a)
        return [vertex(tau*j/n)for j in range(n)]
    loop1=eave(20.76)
    loop2=eave(20.87)
    loop3=eave(20.63)
    loop4=circle(x,z,17.3,n)
    loop5=circle(x,z,6.13,n)
    skin(loop0,loop1,top,top+.05,'mist',metal,True)
    skin(loop1,loop2,top+.05,top+.34,'metal',metal)
    skin(loop2,loop3,top+.34,top+.54,'alum',metal)
    skin(loop3,loop4,top+.54,top+.71,'railCap',metal)
    skin(loop4,loop5,top+.71,3.22,'silverGrid',metal)
    flat(loop5,3.22,'metal',metal)
    for j in range(0,n,2):
        u,v=loop4[j]
        a,b=loop5[j]
        ex,ez=-.048*sin(tau*j/n),.048*cos(tau*j/n)
        metal.panel([(u-ex,top+.75,v-ez),(u+ex,top+.75,v+ez),
                     (a+ex,3.26,b+ez),(a-ex,3.26,b-ez)],(0,1,0),'sill')
    # A long sign above the entry. Face the diagonal approach from the
    # circular plaza, keeping the east service lane completely clear.
    a=2.29
    w=Wall(x,z,cos(a),sin(a))
    w.band(-3.72,3.72,-5.4,-4.09,19.36,20.26,'line',metal)
    w.front(-2.95,2.95,-5.23,-4.25,20.29,'sky',lamps,light='skyN')
    for i in range(3):
        a=2.29+(i-1)*.13
        k=Wall(x+20.12*cos(a),z+20.12*sin(a),cos(a),sin(a))
        k.front(-1.28,1.28,-8.4,-5.29,.12,'entry',glass,quad(.17,.42),'entryN')
        k.band(-.032,.032,-8.37,-5.36,.1,.16,'alum',metal)
        k.front(-1.14,1.14,-7.39,-7.33,.14,'metal',metal)
        k.band(-1.31,-1.21,-8.4,-5.3,-.10,.18,'sill',metal,top=None,bottom=None)
    # Glazed ceramic infill and coloured relief squares. The abstract
    # pattern is original. The poster panels carry no reproductions.
    for j in (9,10,11,12,13,14):
        a=tau*(j+.5)/n
        w=Wall(x,z,cos(a),sin(a))
        d=20.03*cos(pi/n)+.05
        w.front(-1.29,1.29,-8.84,-5.97,d,'line',metal)
        c=(j-9)/6
        w.front(-1.26,1.26,-8.74,-6.05,d+.02,'mosaic',stone,quad(c,c+1/6))
        w.band(-1.31,1.31,-8.98,-8.83,d-.09,d+.21,'stone',ends=False)
        for off,yy in ((-.79,-5.3),(.54,-5.15)):
            key=('ochre','wine','teal','indigo','silverGrid')[(j+int(off>0)*3)%5]
            w.band(off-.18,off+.18,yy-.19,yy+.19,d-.03,d+.13,'metal',metal)
            w.front(off-.13,off+.13,yy-.15,yy+.15,d+.142,key)
    # The entry on the road side sits under a very shallow silver hood.
    a=tau*42/n
    w=Wall(x,z,cos(a),sin(a))
    w.band(-2.83,2.83,-6.20,-5.72,19.36,21.46,'joint',metal,top='silverGrid')
    for s0 in (-1,1):
        w.band(s0*2.37-.19,s0*2.37+.19,-10.05,-6.20,19.6,20.41,
               'concrete',top=None,bottom=None)
    for j in (41,42):
        a=tau*(j+.5)/n
        w=Wall(x,z,cos(a),sin(a))
        w.front(-1.28,1.28,-9.92,-6.25,20.03,'entry',glass,quad(.1,.35),'entryN')
        for k in (-1,0,1):
            w.band(k*1.13-.04,k*1.13+.04,-9.91,-6.28,20.02,20.13,'alum',metal,
                   top=None,bottom=None)
        w.front(-1.03,1.03,-6.42,-6.35,20.06,'lamp',lamps)
    for j in range(1,n,4):
        a=tau*j/n
        u,v=x+20.44*cos(a),z+20.44*sin(a)
        rect(u-.09,u+.09,v-.09,v+.09,top-.006,'lamp',lamps,-1)
    for j in (2,6,8,19,39,44):
        a=tau*(j+.5)/n
        w=Wall(x,z,cos(a),sin(a))
        w.band(-.48,.48,-8.15,-6.32,20,20.16,'metal',metal)
        w.front(-.37,.37,-7.94,-6.46,20.19,'air',metal,quad(.15,.49))


    colliders.append(dict(pts=plane(circle(x,z,19.97,24),TURN),h=3.22))
    # Preserve Haneul's circular silhouette when seen from Namsan.
    u,v=(round(q,2)for q in rotate(x,z,ANGLE))
    distant.append(['f',u,-10.8,v,20,20,20.4,20.4,12.36,16,0,0x9ba4a3])
    distant.append(['f',u,1.56,v,20.7,20.7,6.1,6.1,1.66,16,0,0xb8c1c7])


def pavement(x,z,mm=0):
    return x,FLOOR-.124*(z-66)+mm,z


def path_quad(x0,x1,z0,z1,key,dy=0,mat=stone,uv=None):
    mat.panel([pavement(x,z,dy)for x,z in rectangle(x0,x1,z0,z1)],(0,1,0),key,uv)


def plaza():
    """Set the granite rings on a continuous sloping forecourt."""
    left,right,start,end = -40,15,66,112
    for j in range(8):
        for i in range(8):
            x=left+(right-left)*i/8
            z=start+(end-start)*j/8
            path_quad(x,x+(right-left)/8,z,z+(end-start)/8,'pavers')
    # Keep foot height within 9 cm of the sloping slab throughout the
    # approach. At street level the far edge meets a short flight of steps.
    slope(rectangle(left,right,start,end),FLOOR,0,start,0,-.124)
    for i in range(32):
        z=start+(end-start)*i/32
        platform(left,right,z,z+(end-start)/32,pavement(0,z+(end-start)/64)[1],tier=True)
    for i in range(6):
        z=start+(end-start)*i/6
        z2=z+(end-start)/6
        hit(left,right,z,z2,pavement(0,z2)[1]-.07)
    for x,s in ((left,-1),(right,1)):
        stone.panel([(x,-15,start),(x,-15,end),pavement(x,end),pavement(x,start)],
                    (s,0,0),'ashlar')
    for l,r in ((left,-30),(9,right)):
        stone.panel([(l,-15,end),(r,-15,end),pavement(r,end),pavement(l,end)],
                    (0,0,1),'ashlar')
    for p,q in ((left+.12,left+.30),(right-.34,right-.16)):
        path_quad(p,q,start,end,'air',.019,metal)
    # Interlocking dark bands recall the paving rhythm, with a plain
    # central inset replacing the venue emblem.
    cx,cz=-13.3,89.2
    for lo,hi in ((6.5,7.53),(13.3,14.4),(19.5,20.41)):
        n=80
        a,b=circle(cx,cz,lo,n),circle(cx,cz,hi,n)
        for i in range(n):
            stone.panel([pavement(*v,.029) for v in (a[i-1],a[i],b[i],b[i-1])],
                        (0,1,0),'slate' if i%5 else 'strip')
    path_quad(cx-4.03,cx+4.03,cz-1.94,cz+1.94,'slate',.026)
    for i in range(-3,4):
        h=1.2-.12*abs(i)
        path_quad(cx+i-.24,cx+i+.24,cz-h,cz+h,'stone',.043)
    for s in (-1,1):
        # Tactile paving at the plaza approach and the lower flight.
        x=cx+s*2.11
        path_quad(x-.18,x+.18,66.13,68.08,'ochre',.021)
    path_quad(-29.82,8.78,111.58,111.88,'ochre',.028)
    w=Wall(-10.5,0,0,1)
    end_y=pavement(0,end)[1]
    stair(w,19.5,112,115.82,end_y-2.73,end_y,15,False)
    # The ground slopes away on either side. Two short side flights wrap
    # the entrance terrace rather than obstructing the central plaza.
    stair(Wall(-46.05,0,0,1),5.85,66,71.96,-9.37,FLOOR,18)
    stair(Wall(0,77,1,0),2.18,15,19.90,-9.88,pavement(0,77)[1],13,cross=.124)


def plant(x,z,y,r,height,seed,russet=False):
    """Irregular broadleaf clusters, branching trunks and stone planter lips."""
    rng=random.Random(seed)
    shape=circle(x,z,r,12)
    outer=circle(x,z,r+.15,12)
    skin(outer,outer,y-1.05,y+.24,'rock')
    skin(outer,shape,y+.24,y+.24,'light')
    flat(shape,y+.21,'green')
    post(x,z,y+.17,y+height*.59,.178,.105,'bark',7)
    # Branched stems with a pentagonal section. Lean the plateaux apart
    # and flatten the top lobes. This keeps side views volumetric too.
    lobes=7 if r>1.54 else 5
    shade=('wine','cedar') if russet else ('pine','green','spruce')
    crown=('russet','gold','cedar') if russet else ('leaf','olive','grass','sage')
    for k in range(lobes):
        a=tau*k/lobes+rng.uniform(-.16,.16)
        u,v=x+cos(a)*r*.68,z+sin(a)*r*.68
        b,t=y+height*.36,y+height*rng.uniform(.69,.96)
        skin(circle(x,z,.105,5),circle(u,v,.067,5),b,t,'bark2')
        for j in range(2):
            xx=u+cos(a)*(j-.45)*r*.85
            zz=v+sin(a)*(j-.45)*r*.85
            yy=t+j*rng.uniform(-.59,.54)
            if j:
                skin(circle(u,v,.059,4),circle(xx,zz,.028,4),t-.77,yy-.04,'bark')
            rad=r*rng.uniform(.72,1.15)
            bottom=circle(xx,zz,rad*.34,5,a)
            middle=circle(xx,zz,rad,5,a+.24)
            top=circle(xx,zz,rad*.47,5,a+.19)
            skin(bottom,middle,yy-.65*rad,yy,rng.choice(shade))
            skin(middle,top,yy,yy+.69*rad,rng.choice(crown))
            flat(top,yy+.69*rad,rng.choice(crown))
            flat(bottom,yy-.65*rad,shade[0],up=False)
    for k in range(7):
        a=tau*k/7
        u,v=x+.73*r*cos(a),z+.73*r*sin(a)
        height2=.63+rng.random()*.29
        post(u,v,y+.2,y+height2,.49,.22,rng.choice(('olive','moss','grass','green')),
             5,cap=True)
    hit(x-.15,x+.15,z-.15,z+.15,y+height*.58)


def frontage():
    # Pair of small, independently shaped landscaped groups at the front.
    for side in (-1,1):
        x=X+side*28.91
        plant(x,65.37,FLOOR,1.86,8.78,9+side)
        post(x+side*2.15,65.20,FLOOR,FLOOR+1.08,.32,.218,'rock',8,cap=True)
        for a in range(6):
            px=x+side*(2.05+a*.35)
            post(px,64.54-.31*sin(a),FLOOR,FLOOR+.41+.16*sin(a*1.6),
                 .48,.22,'olive' if a%2 else 'grass',6,cap=True)
        pole=x-side*2.27
        post(pole,64.72,FLOOR,FLOOR+5.32,.081,.061,'sill',7,metal)
        block(pole-.37,pole+.37,64.66,64.78,FLOOR+5.25,FLOOR+5.34,'sill',metal,'metal')
        block(pole-.055,pole+.055,64.35,65.09,FLOOR+5.24,FLOOR+5.33,'sill',metal,'metal')
        for j in range(4):
            xx,zz=pole+.34*cos(j*pi/2),64.72+.34*sin(j*pi/2)
            post(xx,zz,FLOOR+5.21,FLOOR+5.53,.108,.226,'silverGrid',7,metal,True)
            post(xx,zz,FLOOR+5.16,FLOOR+5.23,.101,.115,'lamp',7,lamps,True)

def bench(x,z,y):
    """Backless timber bench following the slope along the plaza."""
    def p(u,v,h):
        return x+u,y+h-.124*v,z+v
    for k in (-1,0,1):
        u=k*.176
        lo,hi=u-.077,u+.077
        metal.panel([p(lo,-1.22,.46),p(hi,-1.22,.46),p(hi,1.22,.46),p(lo,1.22,.46)],
                    (0,1,0),'oak')
        for a,s in ((lo,-1),(hi,1)):
            metal.panel([p(a,-1.22,.385),p(a,1.22,.385),p(a,1.22,.46),p(a,-1.22,.46)],
                        (s,0,0),'copper')
        for v,s in ((-1.22,-1),(1.22,1)):
            metal.panel([p(lo,v,.385),p(hi,v,.385),p(hi,v,.46),p(lo,v,.46)],
                        (0,0,s),'oak')
    for a in (-.85,.85):
        block(x-.263,x+.263,z+a-.04,z+a+.04,y-.124*a+.32,y-.124*a+.41,'joint',metal)
        for v in (-.19,.19):
            k=y-.124*a
            block(x+v-.04,x+v+.04,z+a-.04,z+a+.04,k-.04,k+.36,'line',metal)


def terrace_side():
    """The sheltered cafe strip under Daloreum and the uphill side entrance."""
    w=Wall(29.8,-.18,0,1)
    for i in range(7):
        a=(i-3.5)*4.02
        w.front(a,a+4,-8.04,-5.47,.101,'entry',glass,quad(.40,.77),'entryN')
        w.band(a,a+.09,-8.04,-5.46,0,.19,'sill',metal,top=None,bottom=None)
        w.band(a+.09,a+4.02,-5.88,-5.76,.08,.23,'brass',metal)
        w.horizontal(a+.64,a+3.39,-5.49,.79,1.01,-1,'lamp',lamps)
    w=Wall(33.97,4.25,0,1)
    w.front(-3.29,3.29,-5.34,-4.45,.048,'dalText',lamps,light='dalTextN')
    for x in (20.52,24.56,28.66,32.82,36.94,41.05):
        w=Wall(x,4.1,0,1)
        w.front(-1.9,1.9,-4.33,-3.49,0,'rail',metal)
        w.band(-2.005,2.005,-3.48,-3.41,-.06,.06,'railCap',metal)
        for k in (-1,0,1):
            w.band(1.91*k-.026,1.91*k+.026,-4.33,-3.48,-.03,.046,'sill',metal)
    # Upper return. The silver inset is the access route from the steep
    # public stair at the side of the main auditorium.
    w=Wall(8.77,10.96,1,0)
    w.band(-4.74,4.74,TERRACE+.015,TERRACE+4.06,.04,.29,'metal',metal)
    w.front(-4.5,4.5,TERRACE+.04,TERRACE+3.82,.32,'entry',glass,quad(0,.69),'entryN')
    for i in range(7):
        u=1.5*(i-3)
        w.band(u-.048,u+.048,TERRACE+.04,TERRACE+3.84,.304,.41,'alum',metal,
               top=None,bottom=None)
    w.band(-4.88,4.88,TERRACE+4.06,TERRACE+4.23,.15,1.43,'alum',metal)
    w.horizontal(-4.35,4.35,TERRACE+4.02,.65,.82,-1,'lamp',lamps)
    # Deep masonry joints at the studio returns.
    for s in (-1,1):
        w=Wall(X+27.01*s,36.21,s,0)
        w.band(-5.36,5.36,TERRACE,SOFFIT,.09,.37,'concrete',top=None,bottom=None)
        for j in range(3):
            y=TERRACE+3.22+j*4.39
            w.band(-5.44,5.44,y,y+.28,.31,.62,'light',metal)
            w.front(-4.8,4.8,y+.32,y+.89,.417,'air',metal,quad(0,1,.15,.39))
        for z in (22.5,30.6,39.1,47,54.6):
            for i in (-1,0,1):
                u=X+s*(29.23+.51*i)
                rect(u-.09,u+.09,z-.09,z+.09,FLOOR+3.705,'lamp',lamps,-1)
    w=Wall(18.08,4.33,0,1)
    for s in (-1,1):
        u=s*1.37
        w.band(u-.04,u+.04,TERRACE,TERRACE+.92,-.03,.08,'sill',metal)
    w.band(-2.16,1.24,TERRACE+.86,TERRACE+.94,-.032,.07,'metal',metal)
    # Frame the side landing above the lower restaurant level.
    w=Wall(19.34,5.36,1,0)
    w.front(-1.02,1.02,TERRACE,TERRACE+.86,0,'rail',metal)
    w.band(-1.06,1.06,TERRACE+.87,TERRACE+.94,-.038,.042,'railCap',metal)


def retaining_garden():
    """Step the ground under the gallery at the high point beside Haneul."""
    rng=random.Random(2573)
    # The hill drops steeply from the service core toward the side flight.
    # Low bands of shrubs keep the clear passage in front of the piers.
    beds=((8.73,10.94,8.78,20.07,-4.03),
          (10.94,12.19,9.51,19.19,-5.08),
          (12.19,13.23,10.16,18.82,-5.68))
    for i,(a,b,c,d,y) in enumerate(beds):
        block(a,b,c,d,-7.86,y,'ashlar')
        block(a-.03,b+.04,c-.05,d+.05,y,y+.11,'light',cap='stone')
        rect(a+.13,b-.13,c+.14,d-.14,y+.13,'green')
        hit(a,b,c,d,y+.11)
        for j in range(12):
            z=c+.43+j*(d-c-.86)/11
            h=y+.24+rng.uniform(.06,.43)
            x=(a+b)/2+rng.uniform(-.09,.09)
            post(x,z,y+.12,h,.49,.27,rng.choice(('leaf','olive','grass','sage','spruce')),
                 5,cap=True)


def gardens():
    # Separate compact crowns keep views of the two Haneul doors open.
    for i,(x,z,y,r,h) in enumerate((
            (57.84,50.83,-10.17,1.02,6.63),
            (54.17,55.76,-10.39,1.48,7.58),
            (49.73,58.27,-10.30,1.09,5.18),
            (45.14,60.44,-10.22,1.04,4.36),
            (38.62,60.36,-9.83,1.55,7.03))):
        plant(x,z,y,r,h,89+i,russet=i==3)
    # The smaller house sits among trees at the edge of the driveway.
    plant(48.65,8.35,-7.71,1.39,6.42,147)
    plant(53.28,4.18,-8.4,1.22,5.61,153)
    for z in (69.55,72.77,81.85):
        bench(13.83,z,pavement(0,z)[1])
    # Stainless steel posts mark the change from roadway to footpath.
    for i in range(6):
        x,z=8.54+1.11*i,112.57
        y=-13.85-.02*i
        post(x,z,y-.86,y+.71,.092,.087,'dark',7,metal)
        post(x,z,y+.71,y+.84,.092,.092,'metal',7,metal,True)


def passage():
    """Tie the side stairs and Haneul doors into the existing terrain.

    Decimetres from the two game HDEM tiles 1_1 and 2_1. Samples at 10 m
    start at world x 1920, z 1470. The paving is cut along the native
    diagonals. A 5 cm offset above terrain keeps walking at the game grade.
    """
    heights=(
        (979, 970, 970, 972, 973, 968, 961, 955, 951, 940),
        (983, 975, 975, 973, 972, 964, 956, 950, 952, 940),
        (1001, 996, 993, 988, 981, 963, 958, 955, 951, 938),
        (991, 989, 989, 998, 991, 973, 968, 963, 955, 939),
        (992, 990, 990, 989, 1001, 983, 973, 967, 956, 940),
        (1060, 992, 991, 990, 989, 978, 971, 964, 956, 940),
        (1066, 1054, 991, 991, 989, 979, 971, 964, 954, 942),
        (1066, 1053, 991, 990, 989, 979, 971, 964, 956, 942),
        (992, 991, 989, 989, 988, 978, 970, 964, 956, 942),
        (991, 990, 997, 996, 995, 991, 970, 963, 956, 941),
        (990, 998, 986, 987, 987, 983, 978, 975, 955, 941),
    )

    def point(i,j):
        dx,dz=1920+i*10-1918.898317,1470+j*10-1521.346400
        x,z=rotate(dx,dz,-ANGLE)
        return x,.1*heights[j][i]-106.24+.052,z

    def clip(polygon,axis,d,sign):
        ring=[]
        for i,q in enumerate(polygon):
            p=polygon[i-1]
            a,b=(p[axis]-d)*sign,(q[axis]-d)*sign
            if a*b<0:
                ring.append(tuple(u+(v-u)*a/(a-b) for u,v in zip(p,q)))
            if b>=0:
                ring.append(q)
        return ring

    # Use the same physical paving size throughout the side paths.
    tiles=[]
    for a,b,wide,deep in ((9.5,.25,9,3),(9.5,15.25,10,1),(9.5,20.25,4,2),
                          (49.5,20.25,2,2),(9.5,30.25,3,3),(9.5,45.25,5,1),
                          (9.5,50.25,10,1),(14.5,55.25,7,2),(15.25,65.25,3,3)):
        for i in range(wide):
            for j in range(deep):
                x,z=a+i*5,b+j*5
                if hypot(x+2.5-SKY_X,z+2.5-SKY_Z)>16.25:
                    tiles.append((x,z))
    for i in range(9):
        for j in range(10):
            a,b=point(i,j),point(i+1,j)
            c,d=point(i,j+1),point(i+1,j+1)
            for tri in ((a,b,c),(c,b,d)):
                for x,z in tiles:
                    ps=clip(tri,0,x,1)
                    ps=clip(ps,0,x+5,-1)
                    ps=clip(ps,2,z,1)
                    ps=clip(ps,2,z+5,-1)
                    for k in range(1,len(ps)-1):
                        pts=(ps[0],ps[k],ps[k+1])
                        u,v,w=pts
                        if abs((v[0]-u[0])*(w[2]-u[2])-(v[2]-u[2])*(w[0]-u[0]))<.001:
                            continue
                        uv=[((xx-x)/5,(zz-z)/5)for xx,_,zz in pts]
                        stone.panel(pts,(0,1,0),'pavers',uv)


def haneul_entry():
    """Shallow entry landing above the slanting eastern approach."""
    w=Wall(SKY_X,SKY_Z,cos(2.29),sin(2.29))
    width=4.12
    for i in range(5):
        y=-8.366-.166*i
        a=19.3 if i==0 else 21.55+(i-1)*.362
        b=21.55+i*.362
        w.horizontal(-width,width,y,a,b,1,'pavers')
        w.front(-width,width,y-(.166 if i<4 else .91),y,b,'ashlar')
        w.front(-width,width,y-.034,y,b+.012,'light')
        for s in (-1,1):
            w.side(s*width,-9.5,y,a,b,s,'ashlar')
        pts=[w.p(u,0,d)[::2] for u,d in rectangle(-width,width,max(a,19.99),b)]
        level=dict(pts=plane(pts,ANGLE),h=round(y,3))
        platforms.append(level)
        if i==0:
            compact.append(level)
    slope_stair(w,-width,width,21.55,21.55+4*.362,-9.03,.166,4)
    w.band(-3.44,3.44,-5.48,-5.31,19.98,20.98,'metal',metal)
    w.horizontal(-3.29,3.29,-5.54,20.53,20.73,-1,'lamp',lamps)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    palette=atlas()
    for component in (main_stage,haeoreum,side_stair,daloreum,haneul,plaza,frontage,
                      terrace_side,gardens,retaining_garden,passage,haneul_entry):
        component()
        print(component.__name__,sum(len(f)-2 for m in LAYERS for f in m.faces),'triangles total')
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        texture=Path(folder)/'Namsan.png'
        palette.save(texture,optimize=True)
        print('Atlas',texture.stat().st_size)
        image=bpy.data.images.load(str(texture))
        for m in LAYERS:
            # Match the surveyed centre line without moving the game anchor.
            m.verts=[(x*cos(TURN)-z*sin(TURN),x*sin(TURN)+z*cos(TURN),y)
                     for x,z,y in m.verts]
            m.build(image)
            print(m.name,sum(len(f)-2 for f in m.faces))
        image.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
    meta=dict(id=ID,lat=37.552788,lon=126.999747,ry=YAW,r=120,h=36,approxDims=True)
    for name,data in (('coll',colliders),('far',distant),
                      ('meta',dict(meta,plat=platforms)),('compact',dict(meta,plat=compact))):
        out.with_name(name+'.json').write_text(json.dumps(data,separators=(',',':'))+'\n',
                                               encoding='utf-8')


if __name__ == '__main__':
    from hero_output import export_hero
    export_hero(build, 'national-theater-korea')
