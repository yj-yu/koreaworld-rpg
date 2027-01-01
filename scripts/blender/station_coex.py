"""Samseong, Seoul. A compact near model for the existing coex landmark.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_coex.py
Needs gltfpack, Pillow and Noto Sans CJK Bold (SIL OFL 1.1).
Set COEX_FONT to another location of the same TTC. Optional -- output.glb floors.json.

References, not redistributed:
- data/gwanghwamun/overture-coex.json, Overture 2026-11-18.0, OSM, ODbL.
  Trade Tower 8fc67162-d754-41d5-9189-af8c60773de3, 228 m, stepped east bay.
- https://en.wikipedia.org/wiki/Trade_Tower (55 floors).
- Wikimedia Commons: World_Trade_Center_Seoul.jpg, Vue_sur_coex_depuis_temple.jpg,
  Teheran-ro_Yeongdong-daero_crossing_7.jpg, COEX_Center.jpg,
  COEX_Crown_Media.jpg, Yeongdong-daero,_Gangnam-gu,_Seoul,_South_Korea.jpg
  (form, staircase and lights).

The 46f52f9b south hall and 8fc67162 tower follow the mapped axes. The
north hall has its own building. Heights other than the published tower
height, the east drum, lighting and facade details are estimates. For the
separate street display on the Artium see station_artium.py.
"""
import json
import struct
import math
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

FONT = os.getenv('COEX_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
SIZE = 1024
UV = {}
rng = random.Random(1988)


def trade_lights(d, side, ox, bays, seed):
    # Teheran-ro at dusk. Long narrow fluorescent strips behind blue glass,
    # quiet floors below the crown and a darker cabinet line near desks.
    floors = 54
    UV['floor-'+side] = (ox,10,bays*5,9*floors)
    light = random.Random(83405+seed*109)
    for j in range(floors):
        y = 10+j*9
        roof = j < 3
        service = roof or j in (7,19,31,43,53)
        group = 0
        occupancy = .155 + .22*light.random()
        if side == 'south' and j in (10,13,14,34,38):
            occupancy = .74
        if side == 'east':
            occupancy *= .65
        for i in range(bays):
            x=ox+i*5
            if group == 0:
                group = light.randint(2,7)
                tint = light.choice([(182,222,239),(169,209,233),(217,235,213),
                                     (248,205,134),(235,224,174)])
                on = not service and light.random()<occupancy
                if side == 'south' and j in (10,14):
                    tint=(206,229,248)
                    on=True
                brightness = light.uniform(.74,1.19) if on else light.uniform(.045,.168)
            group -= 1
            drop = light.random()
            k = brightness * (.19 if drop<.125 else .58 if drop<.25 else 1)
            def strip(j1,j2,amount):
                color = tuple(min(255,round(t*k*amount)) for t in tint)
                d.rectangle((x+1,y+j1,x+4,y+j2),fill=color)
            strip(1,1,1.21)
            strip(2,2,.89)
            strip(3,5,.31)
            strip(6,6,.16)
            # Some unlit floors catch light from a desk or a passing reflection.
            if not on and not service and (i*41+j*13+seed)%11<3:
                d.line((x+1,y+3,x+2,y+3), fill=(172,190,202))
            elif on and (i*19+j*31+seed)%17<8:
                d.line((x+1,y+2,x+2,y+2), fill=(230,246,249))
            if on and (i+j)%5:
                d.line((x+2,y+5,x+3,y+5),fill=(11,22,34))
            d.line((x,y+7,x+4,y+7),fill=(25,36,43))
        if service:
            d.line((ox,y+5,ox+bays*5-1,y+5),fill=(22,34,47))


def reflected_panes(d):
    """South glass seen across Teheran-ro. Bake one continuous field over
    all five plates. The printed mullions and the night grid share a floor.
    Artwork refers to the proportions of the opposite office in the photos.
    It is not a dynamic reflection.
    """
    for face in (0,1):
        ox = face*288
        k = 'tower-south' if not face else 'tower-north'
        UV[k] = (ox+3,515,282,456)
        for y in range(462):
            a = 1-y/461
            r,g,b = (round(61+127*a),round(86+132*a),round(114+124*a))
            d.line((ox,512+y,ox+287,512+y),fill=(r,g,b))
            # The paired office shape extends up the south glass. A strip
            # of sky on the west side separates it from the silver return.
            for x in range(0,288,6):
                u = (x-3)/282
                j = y//8
                da = .022*math.sin(u*14+j*.34)+.008*math.sin(u*37)
                if face:
                    roof = .12+.09*math.sin(4*u)+.08*math.sin(11*u)
                else:
                    roof = (.17 if u<.14 else .699+.031*u if u<.59 else .67-.23*(u-.59)) + da*.15
                pane = u>.35 and not face
                if a<roof:
                    dye = (28,41,50) if pane and u<.71 else (54,71,88)
                    tint = round(19*a+15*math.sin(u*13)+9*math.sin(y*.71+11*u))
                    d.line((ox+x,512+y,ox+x+5,512+y),fill=tuple(t+tint for t in dye))
                elif x%12:
                    d.line((ox+x,512+y,ox+x+5,512+y),fill=(r+3,g+3,b+4))
        # Shadow lip, narrow highlight and two small panes per bay.
        for j in range(55):
            y = 515+round(j*456/54)
            bright=face or j<16
            d.line((ox,y,ox+287,y),fill='#162a3e' if bright else '#152132')
            d.line((ox,y+1,ox+287,y+1),fill='#32526b' if bright else '#20344d')
            d.line((ox,y+2,ox+287,y+2),fill='#ccdee9' if bright else '#96a4ae')
        for i in range(49):
            x = ox+3+round(i*282/48)
            bright=face or i<8
            d.line((x,512,x,973),fill='#476582' if bright else '#263344')
            if not bright:
                h=973-int((.7 if i<29 else .67-.23*(i/48-.59))*462)
                d.line((x,512,x,h),fill='#3c5869')
            if i%6==0:
                d.line((x+1,512,x+1,973),fill='#708290' if not bright else '#8299ad')
    # Two original light panels around the curved east lobby. A pair of
    # moonlit ridgelines share the same horizon over the river.
    for half,key in enumerate(('dawn','moon')):
        y = 512+104*half
        UV[key] = (583,y+3,178,98)
        for j in range(104):
            t = min(1,j/74)
            col = (35+round(186*t*t),49+round(78*t),102+round(29*t))
            d.line((580,y+j,763,y+j),fill=col)
        if half:
            d.ellipse((688,y+18,725,y+53),fill='#ffe3ac')
        for k,colour in enumerate(('#8a71ae','#6e599b','#444d81','#1b325f')):
            for i in range(184):
                t = (i+half*178)/176
                w = round(44+9*k+7*math.sin(15*t+k)+5*math.cos(19*t+3*k)+
                          8*math.cos(5*t+k)+4*math.sin(52*t+4*k))
                d.line((580+i,y+w,580+i,y+100),fill=colour)
        for k in range(31):
            px = (k*11+half*76)%172
            py = 60+round(7*math.sin(px*.04))+k%6
            d.rectangle((580+px,y+py,581+px,y+86),fill='#293364')
            d.line((580+px,y+py,581+px,y+py),fill='#ffd782')
        d.rectangle((580,y+78,763,y+103),fill='#23466e')
        for i in range(184):
            x = 580+i
            a = (i+178*half)%57/57
            j = y+round(72-14*math.sin(math.pi*a))
            d.point((x,j),fill='#62d6dc')
            if i%5==1:
                d.line((x,j+1,x,y+72),fill='#479bb6')
            if i%19 in (1,2):
                d.line((x,y+74,x,y+78),fill='#ffdcaa')
        d.line((580,y+73,763,y+73),fill='#fff5bf',width=2)
        for i in range(112):
            x = 580+(i*23)%178
            j = y+78+i*9%24
            d.line((x,j,x+1+i%4,j),fill='#ffda9c' if i%7==2 else '#4ba1c6')


def atlas():
    """One source for base colour and emissive UVs, including window occupancy."""
    im = Image.new('RGB',(SIZE,SIZE),'#293847')
    d = ImageDraw.Draw(im)

    def tile(key,x,y,w,h,margin=3):
        UV[key] = (x+margin,y+margin,w-2*margin,h-2*margin)

    # Eight window bays by eight storeys. Lit offices group neighbouring
    # windows. A separate UV set varies the tenants even along repeated bays.
    tile('glass',0,0,512,512,1)
    for j in range(8):
        lit = False
        for i in range(8):
            if i==0 or rng.random()<.48:
                lit = rng.random()<.47
                tone = rng.choice([(214,193,152),(198,211,231),(246,216,167),(160,182,208)])
            x,y = i*64,j*64
            b = 10+11*math.sin(i*.52+j*.3)+rng.randrange(-5,5)+7*(7-j)
            d.rectangle((x,y,x+63,y+63),fill='#203046')
            for k in range(41):
                v = int(b+12-18*k/41)
                d.line((x+3,y+3+k,x+61,y+3+k),fill=(86+v,119+v,141+v))
            d.rectangle((x+3,y+46,x+61,y+61),fill=(72+2*j,96+3*j,117+3*j))
            # Faint reflected panes and roller blinds behind the outer glass.
            if (i+3*j)%5==0:
                d.rectangle((x+4,y+5,x+60,y+19),fill=(82+7*(7-j),118+7*(7-j),139+7*(7-j)))
            d.line((x+58,y+4,x+58,y+43),fill=(91+6*j,128+6*j,142+6*j))
            d.line((x+2,y+1,x+2,y+62),fill='#8aa7b7')
            d.line((x+4,y+47,x+61,y+47),fill='#637d93')
            x += 512
            d.rectangle((x,y,x+63,y+63),fill='#070e1b')
            if lit:
                val = rng.uniform(.42,.99)
                for k in range(37):
                    v = val*(1-.64*k/37)
                    d.line((x+5,y+5+k,x+59,y+5+k),fill=tuple(round(c*v) for c in tone))
                d.line((x+10,y+10,x+49,y+10),fill=tone,width=2)
                for _ in range(2):
                    u = x+rng.randint(7,39)
                    d.rectangle((u,y+rng.randint(25,36),u+11,y+42),fill='#1a2532')
    # Repack the smaller lobby windows to make room for four continuous
    # 54-floor light maps. The four faces share one unbroken elevation each.
    office = im.crop((512,0,1024,512)).resize((144,280),Image.Resampling.BOX)
    d.rectangle((512,0,1023,511),fill=(8,15,23))
    im.paste(office,(876,4))
    UV['offices']=(877,5,142,278)
    for i, (side,x,bays) in enumerate([('south',516,24),('north',644,24),
                                       ('east',772,8),('west',820,8)]):
        trade_lights(d, side, x, bays, i)
    reflected_panes(d)
    # Similar pixels per metre across and along the glass. A wide atlas
    # seen edge-on chooses a mip that blends neighbouring storeys.
    for i,key in enumerate(('tower-south','tower-north')):
        x,y,w,h=UV[key]
        pane = im.crop((x,y,x+w,y+h)).resize((120,h),Image.Resampling.LANCZOS)
        d.rectangle((i*288,512,i*288+287,973),fill=(57,76,92))
        x+=81
        im.paste(pane,(x,y))
        UV[key]=(x,y,120,h)
    # Panel joints on the outer wings, continuous across the four steps.
    UV['wing']=(947,290,64,216)
    for j in range(216):
        y=290+j
        v=j%4
        for col in range(8):
            x=947+col*8
            stripe = (0,8,6,2,-2,-3,4,1)[col]
            light=(155,236,224,221)[v]+stripe
            d.line((x,y,x+7,y),fill=(light-5,light+3,light+14))
            d.point((x,y),fill=(light-33,light-22,light-11))
    for index,key in enumerate(('lobby','lantern')):
        y = 512+220*index
        tile(key,768,y,256,220)
        d.rectangle((768,y,1023,y+219),fill='#1b303f' if not index else '#181826')
        for j in range(204):
            t = (1-j/204)**2
            rgb = (int(38+113*t),int(29+72*t),int(26+28*t)) if index else (39+int(24*t),65+int(35*t),79+int(45*t))
            d.line((773,y+7+j,1017,y+7+j),fill=rgb)
        # Recessed lobby: foreshortened ceiling runs, rear doors, warm
        # pillars, information screens and a floor reflected in the glass.
        for x in (778,850,925,1010):
            d.polygon([(x,y+13),(x+9,y+13),(927+.68*(x-922),y+84),
                       (920+.68*(x-922),y+84)],fill='#ffdda3' if index else '#abbab6')
        for i in range(5):
            x = 777+i*48
            d.rectangle((x+3,y+80,x+44,y+159),fill='#844c26' if index else '#466070')
            d.rectangle((x+6,y+87,x+41,y+151),fill='#321f1c' if index else '#162b39')
            d.line((x+22,y+88,x+22,y+154),fill='#926340' if index else '#597481',width=3)
            d.line((x+4,y+97,x+44,y+97),fill='#e6ab69' if index else '#869c9d',width=3)
            d.polygon([(x,y+162),(x+3,y+162),(x+(x-900)*.28,y+211)],
                      fill='#906137' if index else '#3e5262')
        for x in (799,962):
            d.rectangle((x,y+68,x+14,y+164),fill='#bb8955' if index else '#65818a')
            d.rectangle((x+15,y+68,x+21,y+164),fill='#473733' if index else '#334e5e')
        # A dark notice board. A bright picture here repeated in every bay.
        d.rectangle((826,y+107,866,y+140),fill='#102339')
        d.rectangle((829,y+110,863,y+136),fill='#2b4254' if index else '#2a4555')
        d.rectangle((887,y+136,981,y+166),fill='#392f28' if index else '#304454')
        d.rectangle((891,y+136,976,y+139),fill='#ffc985' if index else '#8fa8aa')
        for x in (782,839,898,959,1012):
            d.line((x,y+6,x,y+213),fill='#101e2d',width=5)
            d.line((x+2,y+6,x+2,y+212),fill='#475563',width=2)
        d.rectangle((771,y+60,1021,y+65),fill='#1c2a35')
    for key,word,x,y,w,h in [
        ('expo','coex',580,723,186,80), ('trade','TRADE TOWER',580,807,187,59)]:
        tile(key,x,y,w,h)
        d.rectangle((x,y,x+w-1,y+h-1),fill='#122639')
        face = ImageFont.truetype(FONT,round(h*.70),index=1)
        if face.getlength(word)>w-26:
            face = ImageFont.truetype(FONT,int(face.size*(w-26)/face.getlength(word)),index=1)
        d.text((x+w*.5,y+h*.45),word,font=face,anchor='mm',fill='#f2f9ff')
    for i,(key,color) in enumerate({
        'silver':'#a5b0b8','bright':'#d6dde0','concrete':'#b9babe','seam':'#566875',
        'bronze':'#aa9270','shadow':'#172634','navy':'#233544','ink':'#0e1825',
        'white':'#ecf7ff','amber':'#fed491','red':'#ff7251','ice':'#75d8f4',
        'mint':'#63e5ba','peach':'#ff928d','violet':'#b49bff'
    }.items()):
        x = 48*i
        d.rectangle((x,984,x+47,1023),fill=color)
        UV[key] = (x+24,1004,0,0)
    for key,y,base,light in [('entry',955,'#203746','#96b0b8'),('entryLit',989,'#46332b','#ffcc91')]:
        tile(key,768,y,256,34,1)
        d.rectangle((768,y,1023,y+33),fill=base)
        for x in range(777,1015,24):
            d.rectangle((x,y+5,x+17,y+28),fill='#121e28')
            d.line((x,y+4,x+17,y+4),fill=light,width=2)
    # The forecourt occupies the two narrow spaces below the lettering.
    # The first is dry paving. Its second UV points to the low spill from
    # the entrance and the two pools under the metal canopy.
    for index,key in enumerate(('stone','spill')):
        x = 576+index*80
        tile(key,x,869,80,113,2)
        for j in range(113):
            for i in range(80):
                u,v = (i-2)/76,(j-2)/109
                if index:
                    lamp1 = math.exp(-((u-.205)*6.7)**2-((v-.555)*5.2)**2)
                    lamp2 = math.exp(-((u-.39)*5.9)**2-((v-.283)*4.1)**2)
                    rgb = (40+130*lamp1+24*lamp2,
                           42+99*lamp1+97*lamp2,
                           50+73*lamp1+100*lamp2)
                else:
                    # Pavers set in a staggered bond. Restrained contrast
                    # keeps the joints from turning into a grate at distance.
                    a = int((i+(j//5%2)*4)/8)
                    t = (19*a+j//5*7)%9-4
                    t -= 16 if not j%5 or not (i+(j//5%2)*4)%8 else 0
                    t -= 32*max(0,1-abs(u-.17)*8)
                    for a,b in ((.38,.2),(.57,.2),(.57,.41),(.34,.91)):
                        t -= 45*math.exp(-((u-a)*14)**2-((v-b)*16)**2)
                    t -= 18 if j in (16,17,91,92) else 0
                    rgb = (133+t,132+t,128+t)
                d.point((x+i,869+j),fill=tuple(round(q) for q in rgb))
    # Planted terraces along the street. Keep the whole bed in one
    # protected strip with its granite kerb. Use a separate seed so that
    # these leaves never change which offices are lit.
    tile('hedge',736,869,32,113,2)
    leaf = random.Random(94)
    d.rectangle((736,869,767,981),fill='#a5a194')
    for j in range(873,978):
        for i in range(739,765):
            f = min(1,(i-739)/3,(764-i)/3,(j-873)/4,(977-j)/4)
            sun = leaf.randrange(13)+int(10*math.cos(j*.31+i*.36))
            shade = round(21*f+sun)
            d.point((i,j),fill=(38+shade,59+shade*2,37+shade))
    for i in range(60):
        x,y = leaf.randrange(743,761),leaf.randrange(878,972)
        d.ellipse((x,y,x+1,y+1),fill='#758748' if i%4 else '#9b874d')

    # A lit interior, with a second line of doors beyond the vestibule.
    for i in range(3):
        x = 770+i*84
        for y in (955,989):
            day = y==955
            d.rectangle((x,y+4,x+83,y+30),fill='#395c6a' if day else '#685368')
            d.rectangle((x+8,y+9,x+69,y+21),fill='#1e3946' if day else '#272843')
            d.rectangle((x+2,y+26,x+77,y+30),fill='#465768' if day else '#967560')
            d.line((x+8,y+9,x+71,y+9),fill='#607784' if day else '#ffd59a',width=2)
            d.line((x+32,y+11,x+32,y+24),fill='#425567' if day else '#76573a',width=3)
            d.line((x+2,y+17,x+79,y+17),fill='#597586' if day else '#a89686')
            if i==1:
                d.rectangle((x+44,y+10,x+53,y+22),fill='#4185a5' if day else '#5da3dc')



    # Small cool reflections in the glass at eye level. The skyline is
    # drawn in the atlas, so it stays still as the viewer walks past.
    def mix(x,y,c,w):
        rgb = zip(im.getpixel((x,y)),c)
        d.point((x,y),fill=tuple(round(a+(b-a)*w) for a,b in rgb))

    for i in range(246):
        x = i+773
        k = (i+6)//31
        h = (87,83,62,48,59,82,92,88,79)[k]
        for j in range(7,209):
            if any(abs(x-post)<4 for post in (782,839,898,959,1012)):
                continue
            f = math.sin(j*.023+1.3*(i//31))*2
            if j<142:
                edge = (i+2)%31 in (0,1)
                tint = (139,186,210) if edge else (117,149,165)
                if j<h+f:
                    tint = (192,223,238)
                elif (j+int(f))%10<3:
                    tint = (71,96,105)
                mix(x,512+j,tint,.37-.24*j/150)
            elif j>=165:
                mix(x,512+j,(160,177,196),.16)
            # In the evening use pale reflected skylights and pools of
            # colour from the canopy, fading out across the dark panes.
            brightness = .7*math.exp(-((i-62)/33)**2)+.55*math.exp(-((i-184)/14)**2)
            if 58<j<144:
                mix(x,732+j,(38,103,162),brightness*(.55-(j-58)/210))
            elif j>=158:
                mix(x,732+j,(92,115,150),brightness*.61)
    for x,y,colour in ((814,837,'#98edfc'),(826,837,'#e3e5ee'),
                       (937,841,'#fd8b91'),(950,841,'#f6d187')):
        d.rectangle((x,y,x+3,y+30),fill=colour)
        d.polygon([(x,y+61),(x+3,y+61),(x+12,y+84)],fill='#54899d' if x<900 else '#b57362')


    # Limit the new sky and office gradients to one byte value of error
    # per channel. This preserves the window spacing in the 1024px atlas.
    for box in ((0,512,576,974),(512,0,1024,512)):
        im.paste(im.crop(box).point(lambda q: 3*round(q/3)),box)
    return im


UP = (0,1,0)


class Layer:
    """Build one indexed draw per material, in east/up/south metres."""
    def __init__(self,name,rough,metal,light=0):
        self.name,self.rough,self.metal,self.light = name,rough,metal,light
        self.verts,self.faces,self.base,self.night = [],[],[],[]

    def panel(self,points,outward,key,uv=None,lit=None,uv2=None):
        p = [Vector(q) for q in points]
        uv = uv or [(0,0),(1,0),(1,1),(0,1)][:len(p)]
        uv2 = uv2 or uv
        if (p[1]-p[0]).cross(p[2]-p[0]).dot(Vector(outward))<0:
            p.reverse()
            uv,uv2 = uv[::-1],uv2[::-1]
        i = len(self.verts)
        self.faces.append(tuple(range(i,i+len(p))))
        self.verts.extend((x,-z,y) for x,y,z in p)
        for buf,k,coords in [(self.base,key,uv),(self.night,lit or key,uv2)]:
            ox,oy,w,h = UV[k]
            buf.extend(((ox+u*w)/SIZE,1-(oy+(1-v)*h)/SIZE) for u,v in coords)

    def box(self,x,y,z,w,h,d,key,frame=None,wall=False,ends=True):
        # Optionally oriented local box. y is the bottom.
        p = frame or (lambda a,b,c:(a,b,c))
        a,b,c,e = x-w/2,x+w/2,z-d/2,z+d/2
        origin = Vector(p(0,0,0))
        for s in (-1,1):
            X,Y,Z = (a,y,c) if s<0 else (b,y+h,e)
            if not wall or s>0:
                self.panel([p(a,y,Z),p(b,y,Z),p(b,y+h,Z),p(a,y+h,Z)],Vector(p(0,0,s))-origin,key)
            self.panel([p(X,y,c),p(X,y,e),p(X,y+h,e),p(X,y+h,c)],Vector(p(s,0,0))-origin,key)
            if ends:
                self.panel([p(a,Y,c),p(b,Y,c),p(b,Y,e),p(a,Y,e)],(0,s,0),key)

    def build(self,tex):
        m = bpy.data.meshes.new(self.name)
        m.from_pydata(self.verts,[],self.faces)
        m.update()
        m.uv_layers.new().data.foreach_set('uv',[q for uv in self.base for q in uv])
        if self.night!=self.base:
            m.uv_layers.new(name='Night').data.foreach_set('uv',[q for uv in self.night for q in uv])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = mat.use_backface_culling = True
        bsdf = mat.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = self.rough
        bsdf.inputs['Metallic'].default_value = self.metal
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = tex
        mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
        if self.light:
            if self.night!=self.base:
                node = mat.node_tree.nodes.new('ShaderNodeTexImage')
                node.image = tex
                coord = mat.node_tree.nodes.new('ShaderNodeUVMap')
                coord.uv_map = 'Night'
                mat.node_tree.links.new(coord.outputs['UV'],node.inputs['Vector'])
            mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Emission Color'])
            bsdf.inputs['Emission Strength'].default_value = self.light
        m.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(self.name,m))


mass = Layer('Cladding',.64,.08)
trim = Layer('Brushed metal',.34,.46)
glass = Layer('Stainless curtainwall',.208,.04,1.1)
lamp = Layer('Media and signs',.46,.06,1.6)


def frame(x,z,angle=0):
    c,s = math.cos(angle),math.sin(angle)
    return lambda u,y,v=0: (x+c*u+s*v,y,z-s*u+c*v)


def direction(p):
    return Vector(p(0,0,1))-Vector(p(0,0,0))


def sign(p,x,y,z,w,h,k):
    lamp.panel([p(x-w/2,y,z),p(x+w/2,y,z),p(x+w/2,y+h,z),p(x-w/2,y+h,z)],direction(p),k)


def curtain(p,left,right,lo,hi,floors,upper=None,z=0,bay=2.0,pane=None,tenants=None):
    """Map the mullion grid across straight walls and inclined setback faces."""
    bays = max(1,round((right-left)/bay))
    upper = upper if upper is not None else right

    def point(i,j):
        f = j/floors
        return p(left+(right+(upper-right)*f-left)*i/bays,lo+(hi-lo)*f,z)

    for i in range(0,bays,4):
        for j in range(0,floors,4):
            w,h = min(4,bays-i),min(4,floors-j)
            # The hall and podium share this sequence. Keep their original
            # choices even when replacing the tower with aligned windows.
            u,v = rng.randrange(9-w),rng.randrange(9-h)
            grid = [(0,0),(w/8,0),(w/8,h/8),(0,h/8)]
            shift = min(8-h,round((lo+(hi-lo)*j/floors)/50))
            uv = [(x+(i%8)/8,y+shift/8) for x,y in grid]
            offset = [(u/8+x,v/8+y) for x,y in grid]
            if rng.randrange(2):
                offset = [(1-x,y) for x,y in offset]
            if tenants:
                def floor(a,b):
                    f = b/floors
                    u = a/bays
                    if pane:
                        u *= (right+(upper-right)*f-left)/44.4
                    return (u, (lo-8+(hi-lo)*f)/216)
                offset = [floor(i,j),floor(i+w,j),floor(i+w,j+h),floor(i,j+h)]
                if pane:
                    uv = offset
            glass.panel([point(i,j),point(i+w,j),point(i+w,j+h),point(i,j+h)],direction(p),
                        pane or 'glass',uv,tenants or 'offices',offset)


# Paving height above the model base, read in the game .3 m outside the wall
# at each seam between 6 m bays (surfaceAt, December 2026). The terrain under
# it is an estimate, so read these again after the ground is rebuilt.
# Walls in the order of podium(): south, east, north, west. The north wall of
# the hall is hidden behind coex-north.glb.
PAVING = {
    'hall': [
        (.95,.73,.63,.50,.36,.14,.04,.18,-.39,-.78,-.26,0,-.37,-1.2,-2.08,-1.79,-1.1,
         -.69,-.27,-.05,.11,.15,.19,.2,.2,.2,.17,.11,-.46,-1,-1.47,-1.67,-1.61),
        (-1.59,-1.44,-1.4,-1.68,-1.78,-1.69,-1.77,-3.66,-5,-4.48,-4.37,-4.55,-4.72,-4.32,
         -3.14,-1.86,-2.96,-3.87,-2.53,-2.23,-1.75,-1.12,-.45,.31,.47,.48,.45),
        None,
        (1.1,1.17,1.23,1.46,1.7,1.85,1.55,1.59,1.45,.01,-.3,-.3,-.36,-.4,-.36,-.3,-.3,
         .48,1.62,1.3,1,1,.96,.95,1,1,.96)],
    'tower': [
        (1.31,1.53,1.66,1.77,.95,.07,-.81,-1.12,-.19),
        (-.24,-.8,.03,.78,.01,-.24,-.3,-.36),
        (-.38,-.39,-.24,-.16,-.1,.42,.74,.78,.72),
        (.69,.11,.24,.57,.69,.67,.95,1.29)]}
# Stretches (from, to) along those walls that other parts already fill: the
# main entrances, the two service shafts, the east lobby, and the library
# door that public/places draws.
TAKEN = {
    'hall': [[(-48.2,-42.2),(-15.6,5.2),(31.8,37.8)],[(-57.1,15.1)],[],[]],
    'tower': [[(-9,9)],[(-7.2,7.2)],[],[(-9.6,1.4)]]}


def shopfront(p,a,b,g0,g1,top,i):
    """Real depth at eye level for one 6 m bay: a granite plinth that follows
    the paving, mullions, a transom, a stone pier on every second seam and a
    pair of doors under a canopy in every fourth bay. The rhythm, the stone
    and the number of doors are estimates."""
    low,high = min(g0,g1),max(g0,g1)
    mid,w,foot = (a+b)/2,b-a,low-.5
    doors = i%4==2 and high-low<.3
    head = high+2.72

    def rail(layer,l,r,y0,y1,out,key,over=True,under=True):
        """Only the faces of a long bar that someone on the pavement can see."""
        layer.panel([p(l,y0,out),p(r,y0,out),p(r,y1,out),p(l,y1,out)],direction(p),key)
        for y,s,seen in ((y1,1,over),(y0,-1,under)):
            if seen:
                layer.panel([p(l,y,0),p(r,y,0),p(r,y,out),p(l,y,out)],(0,s,0),key)

    def post(x,y,w,h,out,key='silver'):
        trim.box(x,y,out/2,w,h,out,key,p,wall=True,ends=False)

    if i%2==0:
        mass.box(a,foot,.18,.92,top-.68-foot,.36,'concrete',p,wall=True,ends=False)
    # A closed frieze gives the ground floor a storey height of its own.
    rail(trim,a,b,top-1.5,top-.64,.11,'silver',False,False)
    rail(trim,a,b,top-1.62,top-1.5,.2,'ink',False)
    rail(trim,a,b,head,head+.13,.16,'silver',head<1.7+low,True)
    if not doors:
        for k in (1,2,3):
            post(a+w*k/4,low,.075,top-1.6-low,.12)
        rail(mass,a,b,foot,high+.42,.22,'seam',False,False)
        rail(trim,a,b,high+.42,high+.47,.26,'silver',True,False)
        return
    for s in (-1,1):
        post(mid+s*w/4,head,.075,top-1.6-head,.12)
        # Two leaves to a door, clear glass over the lit vestibule.
        x,u = mid+s*1.13,.02+.33*(s>0)
        glass.panel([p(x-1.1,low-.1,.1),p(x+1.1,low-.1,.1),p(x+1.1,head,.1),p(x-1.1,head,.1)],
                    direction(p),'entry',[(u,0),(u+.29,0),(u+.29,1),(u,1)],'entryLit')
        post(x+s*1.12,low-.2,.12,head-low+.2,.25)
        post(x,low-.1,.09,head-low+.1,.19,'bright')
        rail(trim,x-1.1,x+1.1,low-.1,low+.14,.18,'silver',True,False)
        for h in (-.13,.13):
            trim.box(x+h,low+.72,.2,.04,.86,.06,'bright',p,wall=True,ends=False)
        l,r = sorted((mid+s*2.3,mid+s*w/2))
        rail(mass,l,r,foot,high+.42,.22,'seam')
        lamp.panel([p(mid+s*1.5+q*.25,head+.15,1+q*v*.09) for q,v in ((-1,1),(1,-1),(1,1),(-1,-1))],
                   (0,-1,0),'amber')
    post(mid,low-.2,.1,head-low+.2,.24)
    trim.box(mid,head+.2,.86,5.3,.2,1.72,'silver',p,wall=True)
    lamp.panel([p(mid+u,head+y,1.725) for u,y in ((-2.55,.26),(2.55,.26),(2.55,.31),(-2.55,.31))],
               direction(p),'white')


def podium(cx,cz,w,d,top,name=None):
    # Keep the lobby on the mapped wall, continuing below the local DEM.
    mass.box(cx,-6,cz,w-.36,top+6,d-.36,'navy')
    for s in (-1,1):
        for wall,(p,length) in enumerate([(frame(cx,cz+s*d/2,0 if s==1 else math.pi),w),
                                          (frame(cx+s*w/2,cz,s*math.pi/2),d)]):
            wall += 1-s
            paving = PAVING[name][wall] if name else None
            n = round(length/6)
            for i in range(n):
                a,b = length*(i/n-.5),length*((i+1)/n-.5)
                uv = [(1,0),(0,0),(0,1),(1,1)] if (i%3==0) else None
                glass.panel([p(a,-1.6),p(b,-1.6),p(b,top),p(a,top)],direction(p),'lobby',uv,'lantern')
                if cx<0 and s==1 and length==d:
                    glass.panel([p(a,-6.1),p(b,-6.1),p(b,-1.6),p(a,-1.6)],
                                direction(p),'lobby',uv,'lantern')
                bottom = -6.1 if cx<0 and s==1 and length==d else -2
                front = paving and all(b<=lo or a>=hi for lo,hi in TAKEN[name][wall])
                # Not behind a stone pier, nor where the north hall covers the wall.
                if not (front and i%2==0) and (paving or not name):
                    trim.box(a+.11,bottom,.01,.22,top-bottom,.24,'seam',p,
                             wall=True,ends=False)
                if front:
                    shopfront(p,a,b,paving[i],paving[i+1],top,i)
            # A continuous transom. The old row of boxes created two
            # coincident end caps at each seam behind the glazing.
            trim.box(0,top-.36,0,length,.35,.27,'silver',p,wall=True)
            trim.box(0,top-.64,.09,length,.13,.22,'ink',p)
            lamp.box(0,top-.53,.23,length-.18,.08,.09,'amber',p)


def entrance(p,width,base,label=None):
    """Sliding door bays, projecting soffit, recessed downlights and a wayfinding band."""
    n = round(width/3.8)
    for side in (-1,1):
        x = side*(width/2+.21)
        trim.box(x,base-.85,.28,.50,5.15,.64,'silver',p)
        trim.box(x,base-.85,.62,.41,4.54,.16,'bronze',p)
        lamp.box(x,base+.27,.72,.13,3.24,.07,'amber',p)
    for i in range(n):
        x = width*((i+.5)/n-.5)
        w = width/n
        glass.panel([p(x-w/2,base-.44,.12),p(x+w/2,base-.44,.12),
                     p(x+w/2,base+3.15,.12),p(x-w/2,base+3.15,.12)],
                    direction(p),'entry',lit='entryLit')
        trim.box(x-w/2+.07,base-.68,.21,.19,4.75,.39,'silver',p)
        trim.box(x,base-.68,.16,.09,4.39,.22,'silver',p)
        trim.box(x,base+3.14,.18,w,.13,.28,'bright',p)
        for s in (-1,1):
            trim.box(x+s*.16,base+.84,.32,.065,.82,.12,'bright',p)
            trim.box(x+s*w*.331,base-.6,.20,.10,3.74,.13,'silver',p)
            trim.box(x+s*w*.235,base+1.27,.23,w*.46,.115,.045,'bronze',p)
            lamp.box(x+s*w*.24,base+1.5,.23,.32,.07,.04,'white',p)
            lamp.box(x+s*w*.23,base+3.68,1.68,.46,.08,.21,'amber',p)
    trim.box(0,base+3.77,1.37,width+1.55,.45,3.38,'silver',p)
    for i in range(n+1):
        trim.box((i/n-.5)*width,base+4.18,1.5,.12,.18,2.87,'bright',p)
    trim.box(0,base+3.73,1.41,width+1.12,.08,3.08,'bronze',p)
    lamp.box(0,base+3.9,3.09,width+1.47,.13,.085,'white',p)

    if label:
        trim.box(0,base+4.21,1.62,5.86,1.72,.29,'navy',p)
        sign(p,0,base+4.23,1.81,5.7,1.70,label)


def tower():
    cx,cz = 40,98
    p = frame(cx,cz)
    podium(cx,cz,50.2,41.8,8,'tower')
    podium(70.15,cz,10.18,13.7,7.56)
    entrance(frame(75.24,cz,math.pi/2),11,-.17)
    entrance(frame(cx,118.9),15,.82)
    trim.box(0,7.77,0,50.4,.35,42,'seam',p)
    # A continuous west spine and a paired east return. Four single-floor
    # bevels join five progressively shorter plates. 54 floors over the lobby.
    west,half = -21.4,18.8
    levels = [(10,23),(1,17.5),(11,17.5),(1,12),(11,12),
              (1,6.5),(11,6.5),(1,1),(7,1)]
    floor,edge = 0,23
    for floors,end in levels:
        y0,y1 = 8+floor*4,8+(floor+floors)*4
        floor += floors
        for s in [-1,1]:
            front = lambda u,y,v: p(u,y,s*(half+v))
            curtain(front,west,edge,y0,y1,floors,end,bay=1.85,
                    pane='tower-south' if s>0 else 'tower-north',
                    tenants='floor-south' if s>0 else 'floor-north')
            # Continuous aluminium outline follows the glass through each bevel.
            out = direction(front)
            trim.panel([front(edge-.42,y0,.07),front(edge,y0,.07),
                        front(end,y1,.07),front(end-.42,y1,.07)],out,'bright')
            # The two east legs have a dark central slit between their bright
            # edge strips, as seen from Yeongdong-daero.
            def side(x,h,z):
                return p(x,h,s*z)

            normal = Vector(p(1,0,0))-Vector(p(0,0,0))
            for a,b,style in [(7.2,8.1,'bright'),(8.1,17.9,'silver'),(17.9,18.8,'bright')]:
                v0,v1=(y0-8)/216,(y1-8)/216
                trim.panel([side(edge,y0,a),side(edge,y0,b),side(end,y1,b),side(end,y1,a)],
                           normal,'wing' if style=='silver' else style,
                           [(0,v0),(1,v0),(1,v1),(0,v1)])
            trim.panel([side(edge,y0,7.2),side(edge-2.0,y0,7.2),
                        side(end-2.0,y1,7.2),side(end,y1,7.2)],-out,'shadow')
            # Narrow white reveal on the leading edge of the aluminium.
            trim.panel([side(edge+.02,y0,18.32),side(edge+.02,y0,18.8),
                        side(end+.02,y1,18.8),side(end+.02,y1,18.32)],normal,'white')
            if floors==1:
                # Narrow light reveals pick out the offset edge, not whole
                # storeys of glowing cladding.
                lamp.panel([side(edge+.06,y0,7.45),side(edge+.06,y0,18.7),
                            side(edge+.06,y0+.12,18.7),side(edge+.06,y0+.12,7.45)],normal,'silver')
            # Horizontal metal joints are also legible when seen from below.
            for i in range(floors):
                u = edge+(end-edge)*i/floors
                trim.box(u+.034,y0+i*4,s*13,.10,.11,11.15,'seam',p)
        side = lambda u,y,v: p(edge-1.93+(end-edge)*(y-y0)/(y1-y0)+v,y,-u)
        curtain(side,-7.2,7.2,y0,y1,floors,bay=1.85,tenants='floor-east')
        if floors>1:
            mass.box((west+edge-2.1)/2,y0,0,edge-west-2.1,y1-y0,2*half-.28,'navy',p)
            for s in (-1,1):
                for j in range(1,round((edge-west)/3.75)):
                    x = west+j*3.75
                    trim.box(x,y0,s*(half+.03),.105,y1-y0,.17,'seam',p)
                if y0>9:
                    trim.box((west+edge)/2,y0,s*(half+.09),edge-west,.28,.19,'ink',p)
        edge = end
    assert floor==54
    back = lambda u,y,v: p(west-v,y,u)
    curtain(back,-7.3,7.3,8,224,54,tenants='floor-west')
    for s in (-1,1):
        trim.box(west,8,s*13.05,.55,216,11.55,'silver',p)
        trim.box(west+.08,8,s*18.83,.65,216,.28,'bright',p)
    # Lettered east crown, roof grilles and the aviation light.
    east = lambda u,y,v: p(edge+v,y,-u)
    trim.box(edge+.08,211,0,.46,13,37.68,'navy',p)
    sign(east,0,214.3,.36,29.5,5.75,'trade')
    trim.box(-10.2,223.8,0,23,.42,38,'bright',p)
    for z in (-11,11):
        mass.box(-10.2,224,z,14,1.25,8,'seam',p)
    for z in (-11,11):
        for i in range(7):
            trim.box(-16+i*1.95,225.25,z,.49,.11,7.9,'shadow',p)
    for i in range(5):
        trim.box(-10.2,224.2+.68*i,0,.46,.68,.46,'red' if i%2 else 'bright',p)
    # Cast shadows of the service rails read even in the farthest near view.
    for sign_z in (-1,1):
        for v in (2.4,6.9,11.4,15.9):
            trim.box(-21.69,8,sign_z*v,.09,215,.12,'bright',p)
    # A small lattice rises out of the mechanical screen. Keep the point
    # of the beacon at the published height of the mapped building.
    for s in (-1,1):
        trim.box(-10.2+.55*s,224.2,0,.17,2.47,1.5,'seam',p)
        trim.box(-10.2+.37*s,226.62,0,.14,.98,.25,'shadow',p)
    lamp.box(-10.2,227.6,0,.57,.4,.57,'red',p)


# The entrance floor and its two side ramps are built from the same
# faces that the player walks on. Only these faces travel with the metadata.
forecourt = []
trees = []


def paving(pts):
    tex = [((u-80)/29,1-(v+35)/34) for u,_,v in pts]
    glass.panel(pts,UP,'stone',tex,'spill',tex)
    c,s = math.cos(.382),math.sin(.382)
    p = [Vector((c*u+s*v,y,c*v-s*u)) for u,y,v in pts]
    n = (p[1]-p[0]).cross(p[2]-p[0])
    assert abs(n.y)>.001 and all(abs(n.dot(q-p[0]))<1e-4 for q in p)
    h = n.dot(p[0])/n.y
    forecourt.append({
        'pts':[[round(q.x,4),round(q.z,4)] for q in p],
        'slope':[round(h,7),round(-n.z/n.y,8) or 0,0,round(-n.x/n.y,8) or 0]
    })


def east_steps():
    """Approximate the rise visible at the Yeongdong-daero crossing.
    Both side routes descend continuously. The lower fan follows the
    game terrain along the footway. Coordinates are local metres.
    """
    top,base = -4.84,-5.90
    start,foot = 87.5,103.15
    outer,inner = 17,12
    centre = -18

    def slab(u,U,a,b,y,Y):
        paving([(u,y,a),(u,y,b),(U,Y,b),(U,Y,a)])

    # Top landing continues to the curved glass on both sides of the doors.
    slab(80,start,-35,-1,top,top)
    slab(start,100.15,-30,-6,top,top)
    for a,b in ((-35,-30),(-6,-1)):
        slab(start,foot,a,b,top,base)

    # Seven risers with full stone returns and a pale lip on each tread.
    for i in range(7):
        u = 100.15+i*.5
        y = top-(top-base)*i/7
        Y = top-(top-base)*(i+1)/7
        if i:
            slab(u-.5,u,-30,-6,y,y)
        mass.panel([(u,Y,-30),(u,y,-30),(u,y,-6),(u,Y,-6)],(1,0,0),'seam')
        trim.panel([(u+.009,y-.029,-30),(u+.009,y,-30),
                    (u+.009,y,-6),(u+.009,y-.029,-6)],(1,0,0),'bright')
        if i<6:
            for v,d in ((-30,-1),(-6,1)):
                mass.panel([(u+.5,base,v),(u+.5,Y,v),(u,Y,v),(u,base,v)],(0,0,d),'seam')

    # Fan out onto the public sidewalk. Each corner clears the DEM.
    toe = [(-35,18.391),(-29,18.483),(-17,18.515),(-9,18.602),(-1,18.476)]
    for (a,h),(b,g) in zip(toe,toe[1:]):
        p,q = (foot,base,a),(foot,base,b)
        r,t = (109,g-24.7,b),(109,h-24.7,a)
        paving([p,q,r])
        paving([p,r,t])
        mass.panel([t,r,(109,g-25.08,b),(109,h-25.08,a)],(1,0,0),'seam')

    # Close all edges with a stone skirt, including the ends beside the glass.
    mass.panel([(80,top,-35),(80,top,-1),(80,top-.5,-1),(80,top-.5,-35)],(-1,0,0),'seam')
    for sign in (-1,1):
        v = centre+sign*outer
        for x,y,X,Y in ((80,top,start,top),(start,top,foot,base),(foot,base,109,toe[0 if sign<0 else -1][1]-24.7)):
            mass.panel([(x,y,v),(X,Y,v),(X,Y-.55,v),(x,y-.55,v)],(0,0,sign),'seam')

        # Guard the drop between the stairs and the sloping walkway. The
        # handrail stays below the eye line, leaving the entire aisle clear.
        v = centre+sign*(inner+.08)
        edge = centre+sign*inner
        mass.panel([(start,top,edge),(100.15,top,edge),(100.15,base,edge),
                    (start,base,edge)],(0,0,sign),'seam')
        mass.panel([(start,top,v-sign*.08),(100.15,top,v-sign*.08),
                    (100.15,base,v-sign*.08),(start,base,v-sign*.08)],(0,0,sign),'seam')
        for i in range(6):
            x = start+(foot-start)*i/5
            y = top+(base-top)*i/5
            trim.box(x,y-.03,v,.081,.95,.081,'silver')
        for off in (.51,.91):
            for d in (-1,1):
                z = v+d*.038
                trim.panel([(start,top+off,z),(foot,base+off,z),
                            (foot,base+off+.069,z),(start,top+off+.069,z)],(0,0,d),'bright')
            trim.panel([(start,top+off+.069,v+.038),(foot,base+off+.069,v+.038),
                        (foot,base+off+.069,v-.038),(start,top+off+.069,v-.038)],UP,'silver')




def east_terraces():
    """Fold the stone-edged strips around the real terrain triangles.
    Keep through paths, the bus stops and the drop-off lane open."""
    data = Path('public/chunks/height_7_6.bin').read_bytes()
    assert struct.unpack_from('<4sHhhHHH',data)==(b'HDEM',1,7,6,10,105,2)
    dem = struct.unpack_from('<11025h',data,16)
    cover = data[16+22050:]
    c,s = math.cos(.382),math.sin(.382)
    def node(x,z):
        k = (z-5980)//10*105+(x-6980)//10
        assert cover[k]!=3
        return dem[k]/10
    assert node(7310,6100)==19.8, 'Fit the east terrain first.'
    def local(x,z):
        return c*x+s*z,c*z-s*x
    def grid(u,v):
        x,z = local(u,v)
        return x+7244.28895063,z+6157.725
    def uv(x,z):
        x -= 7244.28895063
        z -= 6157.725
        return c*x-s*z,c*z+s*x
    def clip(poly,axis,lim,side):
        pts = []
        for i,b in enumerate(poly):
            a = poly[i-1]
            p,q = side*(a[axis]-lim),side*(b[axis]-lim)
            if (p>=0)!=(q>=0):
                pts.append(tuple(x+(y-x)*p/(p-q) for x,y in zip(a,b)))
            if q>=0:
                pts.append(b)
        return pts

    def garden(left,right,lo,hi):
        h = .18
        pts = [(left,lo),(right,lo),(right,hi),(left,hi)]
        forecourt.append({'pts':[[round(k,4) for k in local(*t)] for t in pts], 'd':h})
        coords = [grid(*p) for p in pts]
        xs,zs = zip(*coords)
        for x in range(10*math.floor(min(xs)/10),math.ceil(max(xs)),10):
            for z in range(10*math.floor(min(zs)/10),math.ceil(max(zs)),10):
                for t in (10,-10):
                    i,j = (x,z) if t>0 else (x+10,z+10)
                    poly = [(*uv(a,b),node(a,b)-24.7+h) for a,b in ((i,j),(i+t,j),(i,j+t))]
                    bounds = [(0,left,1),(0,right,-1),(1,lo,1),(1,hi,-1)]
                    for axis,lim,side in bounds:
                        poly = clip(poly,axis,lim,side)
                    for k in range(1,len(poly)-1):
                        tri = (poly[0],poly[k],poly[k+1])
                        tex = [((u-left)/(right-left),1-(v-lo)/(hi-lo)) for u,v,_ in tri]
                        mass.panel([(u,y,v) for u,v,y in tri],UP,'hedge',tex)
                    for k,(u,v,y) in enumerate(poly):
                        a,b,Y = poly[k-1]
                        for axis,lim,side in bounds:
                            if max(abs(poly[jj][axis]-lim) for jj in (k,k-1))<.0001:
                                normal = (-side,0,0) if not axis else (0,0,-side)
                                mass.panel([(a,Y,b),(a,Y-h-.09,b),(u,y-h-.09,v),(u,y,v)],
                                           normal,'seam')
    garden(99.5,105.5,4.3,18.1)
    garden(100.2,106.2,22.3,40.4)
    garden(86,91.7,9.7,31.8)
    garden(100.2,105.1,-53.5,-40.5)
    garden(99.7,104.6,-78.8,-62.4)

    # Existing instanced trees, planted inside the low stone borders.
    for u,v,h in ((102,9,6.1),(102.6,15,5.25),(103,27,6.1),(103,36,6.6),
                  (88.7,14.8,5.75),(88.3,25.7,6.1),(102,-44.3,5.55),
                  (102,-50.3,6.0),(102,-66,6.15),(102,-75.8,6.1)):
        trees.append([*(round(k,3) for k in local(u,v)),h])



def portico():
    """Open steel canopy on the north side of the threshold."""
    # Off-centre so the doors and the line of sight from the crossing stay clear.
    # Slim posts sit outside the two main paths to the door.
    for u,v in [(90.9,-28.3),(96.65,-28.3),(96.65,-21.0),(89.8,-4.25)]:
        # The last bay stands on the sloping south side.
        y = -4.84 if v<-6 else -4.84-(u-87.5)*1.06/15.65
        trim.box(u,y,v,.31,.21,.31,'bronze')
        trim.box(u,y+.2,v,.19,1.77-y,.19,'seam')
        trim.box(u+.08,y+.23,v+.08,.065,1.63-y,.06,'bright')
        lamp.box(u+.102,y+.26,v,.017,1.62,.038,'ice')
        for direction in (-1,1):
            dd = direction*1.45
            trim.panel([(u+.1,.73,v),(u+.1,.73,v+.15),(u+.1,1.97,v+dd+.15),
                        (u+.1,1.97,v+dd)],(1,0,0),'silver')
    # Slender shaded eaves between the metal returns.
    trim.box(90.45,1.88,-24.75,14.44,.22,11.55,'silver')
    mass.box(90.45,1.81,-24.75,14.38,.105,11.48,'seam')
    for k in range(6):
        u = 84.6+k*2.34
        trim.box(u,2.09,-24.75,2.17,.091,11.49,'navy')
        trim.box(u-1.12,1.68,-24.75,.12,.24,11.39,'bronze')
    for v in (-30.48,-24.8,-19.05):
        trim.box(90.46,1.63,v,14.45,.31,.18,'silver')
    # Small, separate sources read as pin lights on approach. Each droplet
    # faces both the pavement and the road without adding a dynamic light.
    for i in range(12):
        x = 86+i
        for j in range(9):
            v = -29.77+j*1.25
            y = 1.47+.148*math.sin(i*.37+j*.48)
            key = ('mint','ice','ice','violet','peach','amber')[(i//4+j//2)%6]
            lamp.panel([(x-.086,y-.04,v-.086),(x+.086,y+.10,v-.086),
                        (x+.086,y+.10,v+.086),(x-.086,y-.04,v+.086)],(1,-1,0),key)
    trim.box(87.52,1.87,-6.73,6.8,.29,8.51,'silver')
    mass.box(87.52,1.75,-6.73,6.76,.13,8.45,'navy')
    lamp.box(90.89,1.87,-6.73,.08,.08,8.26,'white')
    trim.box(88.72,-.61,-16,.29,1.87,5.78,'navy')
    sign(frame(88.86,-16,math.pi/2),0,-.563,.034,5.7,1.78,'expo')



def east_lobby():
    """Segmented drum, a glazed main door and two flanking light panels."""
    radius = 39.8
    alpha = math.acos((62.4-46)/radius)
    count = 32

    def point(i,y,dr=0):
        a = alpha*(2*i/count-1)
        return (46+(radius+dr)*math.cos(a),y,-16+(radius+dr)*math.sin(a))

    for i in range(count):
        a = alpha*(2*(i+.5)/count-1)
        normal = (math.cos(a),0,math.sin(a))

        def strip(mat,y,Y,dr,key,out=None,uv=None,lit=None,uv2=None):
            mat.panel([point(i,y,dr),point(i+1,y,dr),point(i+1,Y,dr),point(i,Y,dr)],
                      out or normal,key,uv,lit,uv2)

        def ledge(mat,y,inner,outer,key,top=True):
            mat.panel([point(i,y,inner),point(i+1,y,inner),
                       point(i+1,y,outer),point(i,y,outer)],UP if top else (0,-1,0),key)

        strip(mass,-6.6,-5.31,-.05,'seam')
        a,b = (i%4)/4,(i%4+1)/4
        pan = [(a,0),(b,0),(b,1),(a,1)]
        strip(glass,-5.31,1.76,0,'lobby',uv=pan,lit='lantern')
        strip(glass,1.76,7,0,'glass',uv=[(0,0),(.25,0),(.25,.126),(0,.126)],
              lit='offices')
        u,v = (i%8)/8,(i%8+1)/8
        grid = [(u,0),(v,0),(v,5/8),(u,5/8)]
        strip(glass,7,29.6,0,'glass',uv=grid,lit='offices',
              uv2=[(x,(y+.25) if i<16 else y) for x,y in grid])
        for y in (6.86,10.9,15.1,19.3,23.5,27.7):
            strip(trim,y,y+.17,.06,'seam')
        coat = 'silver' if i%4==0 else 'ink'
        trim.panel([point(i,-5.49,.15),point(i+.063,-5.49,.15),
                    point(i+.063,29.6,.15),point(i,29.6,.15)],normal,coat)
        # Two independent panels flank the opening above the entrance.
        if 2<=i<13 or 19<=i<30:
            t = (i-(2 if i<13 else 19))/11
            strip(lamp,11.7,26.8,.29,'moon' if i<13 else 'dawn',uv=[(t,0),(t+1/11,0),(t+1/11,1),(t,1)])
            for y in (11.5,26.8):
                strip(trim,y,y+.2,.32,'ink')
        reach = 2.55 if 12<=i<20 else 1.16
        ledge(trim,6.75,-.15,reach,'bright')
        ledge(mass,6.4,-.15,reach,'bronze',False)
        strip(trim,6.4,6.75,reach,'silver')
        strip(lamp,6.46,6.56,reach+.02,'white')
        # Cap the curved facade and close its continuous cantilever.
        ledge(trim,29.6,-.2,1.52,'shadow',False)
        strip(trim,29.6,30.19,1.52,'silver')
        mass.panel([(53,30.19,-16),point(i,30.19,1.52),point(i+1,30.19,1.52)],UP,'seam')
        if not i%2:
            ledge(lamp,29.57,0,1.34,'amber',False)
    east_steps()
    east_terraces()
    entrance(frame(85.8,-16,math.pi/2),13,-4.82)
    portico()


def vault():
    """Long roof, rib seams, skylights and the exposed south soffit."""
    def point(i,z,h=0):
        t = 2*i/32-1
        return (-43+59*t,34.84+5.21*(1-t*t)+h,z)

    for i in range(32):
        def strip(z0,z1,h=0):
            return [point(i,z0,h),point(i+1,z0,h),point(i+1,z1,h),point(i,z1,h)]
        trim.panel(strip(-116.4,45.1),UP,'bright' if i not in (2,29) else 'seam')
        mass.panel(strip(-116.4,45.1,-.59),(0,-1,0),'seam')
        for z,out in [(-116.4,-1),(45.1,1)]:
            x0,y0,_ = point(i,z)
            x1,y1,_ = point(i+1,z)
            wall = -115.85 if out<0 else 41.95
            mass.panel([(x0,32.05,wall),(x1,32.05,wall),
                        (x1,y1-.54,wall),(x0,y0-.54,wall)],(0,0,out),'navy')
            trim.panel([point(i,z,-.59),point(i+1,z,-.59),point(i+1,z),point(i,z)],
                       (0,0,out),'silver')
        lamp.panel(strip(44.1,44.28,-.62),(0,-1,0),'white')
        if i%2:
            trim.box(x0,y0-.83,43.14,.18,.25,3.1,'silver')
        for j in range(1,13):
            z = -116.4+j*12.5
            trim.panel(strip(z,z+.15,.065),UP,'seam')
    for sign in (-1,1):
        i = 0 if sign==-1 else 32
        for bottom,top in [(-2.98,-.59),(-.59,0)]:
            trim.panel([point(i,-116.4,bottom),point(i,45.1,bottom),
                        point(i,45.1,top),point(i,-116.4,top)],(sign,0,0),'silver')
        for j in range(12):
            z = -109.95+12.5*j
            for edge in (46.5,50.1):
                x = -43+edge*sign
                y = 34.84+5.21*(1-(edge/59)**2)
                trim.box(x,y+.11,z,2.38,.28,11.81,'navy')
                trim.box(x,y+.39,z,2.03,.09,11.53,'seam')


def convention():
    left,right,north,south = -128,62.4,-116,42
    w,d = right-left,south-north
    x,z = (left+right)/2,(north+south)/2
    podium(x,z,w,d,6.92,'hall')
    mass.box(x,6.83,z,w-.36,25.32,d-.36,'concrete')
    front = frame(x,south)
    side = frame(right,z,math.pi/2)
    back = frame(x,north,math.pi)
    loading = frame(left,z,-math.pi/2)
    for p,a,b in [(front,-w/2,w/2),(side,-d/2,-57.1),(side,15.1,d/2),
                  (back,-w/2,-49),(back,67,w/2),(loading,-d/2,d/2)]:
        width = b-a
        curtain(p,a,b,6.9,29.7,5,bay=2.7)
        for y in (6.93,11.3,20.5,29.4):
            trim.box((a+b)/2,y,.14,width,.42,.53,'silver',p)
        count = round(width/6.6)
        for i in range(count):
            u = a+(i+.5)*width/count
            trim.box(u,6.56,.24,.22,23,.52,'seam',p,wall=True,ends=False)
            if not i%4:
                mass.box(u,6.72,.33,1.62,23.14,.9,'concrete',p)
    for height,width in [(31.9,.32),(32.3,.13)]:
        trim.box(x,height,z,w+.44,width,d+.44,'silver')
    # Mechanical galleries and louvred slots on the flat service edges.
    for u in (-115,28,50):
        for v in range(-98,36,34):
            mass.box(u,32.12,v,13,1.46,27,'shadow')
            for j in range(4):
                trim.box(u,33.55,v-9.33+j*6.22,12.6,.43,5.9,'silver')
    east_lobby()
    vault()
    entrance(frame(-38,42),18,-.35)
    for u in (-78,2):
        mass.box(u,-4,42.4,5.8,36.54,1.17,'concrete')
        for i in range(18):
            trim.box(u,1.4+i*1.74,43,5.83,.08,.16,'seam')



def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        tex = Path(tmp)/'facades.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        convention()
        tower()
        for group in (mass,trim,glass,lamp):
            # Bake the block bearing into the four draws. Leave frame()
            # and Layer shared by the adjacent landmark exporters.
            c,s = math.cos(.382),math.sin(.382)
            group.verts = [(c*x-s*y,s*x+c*y,z) for x,y,z in group.verts]
            group.build(image)
        raw = Path(tmp)/'coex.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-cc','-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    export(args[0] if args else 'public/models/heroes/coex.glb')
    if len(args)>1:
        Path(args[1]).write_text(json.dumps({'surfaces':forecourt,'trees':trees}, separators=(',', ':'))+'\n')
