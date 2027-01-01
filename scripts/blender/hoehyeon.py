"""Hoehyeon Underground Shopping Center, entrances 1 and 2 by the post office.
Reference images are not needed to regenerate this asset. See hoehyeon.md.
Run from the project root with Blender 4.3, Pillow, Noto Sans CJK Bold and gltfpack.
"""
import json
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import station_coex as studio

SITE = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))
OX, OZ, OY = SITE['origin']
UP = (0, 1, 0)
DOWN = (0, -1, 0)
FRONT = (0, 0, -1)
BACK = (0, 0, 1)
studio.SIZE = 512
UV = studio.UV


def color(base, factor):
    return tuple(max(0, min(255, round(k*factor))) for k in base)


def palette():
    """One atlas for cladding, frosted reflections, tactile paving and lights."""
    im = Image.new('RGB', (512, 512), '#101316')
    pen = ImageDraw.Draw(im)
    rng = random.Random(7558)

    def slot(key, x, y, w, h, pad=3):
        UV[key] = (x+pad, y+pad, w-2*pad, h-2*pad)

    def area(key, x, y, w, h, fn):
        slot(key, x, y, w, h)
        for j in range(h):
            for i in range(w):
                im.putpixel((x+i, y+j), fn(i, j))

    def text(s, rect, rgb):
        x,y,w,h = rect
        font = ImageFont.truetype(studio.FONT, 88, index=1)
        a,b,c,d = font.getbbox(s)
        mask = Image.new('L', (c-a, d-b))
        ImageDraw.Draw(mask).text((-a,-b),s,font=font,fill=255)
        im.paste(rgb, (x,y,x+w,y+h), mask.resize((w,h), Image.Resampling.LANCZOS))

    # Heading and yellow numeral. Omit the logo and all rotating advertisements.
    for i in range(2):
        y=i*56
        slot('header'+str(i+1),0,y,512,56)
        pen.rectangle((0,y,511,y+55),(21,30,43))
        pen.line((6,y+5,505,y+5),(61,74,89))
        pen.line((6,y+51,505,y+51),(10,17,22))
        text(str(i+1),(23,y+11,18,32),(255,195,63))
        text('회 현 지 하 쇼 핑 센 터',(105,y+21,308,22),(232,237,248))
        text('HOEHYEON UNDERGROUND SHOPPING CENTER',(106,y+9,288,8),(187,201,223))

    def roof(i,j):
        # Long folds run across the canopy every 60 to 70 cm.
        y = j%9
        value = 1 - .25*(y==3)+.14*(y==4) - .17*(i%43==4) + .033*math.sin(i*.135)
        return color((154,163,165),value)
    area('roof',0,112,266,88,roof)
    # Horizontal folded skin and drip course, six shallow joints at the door.
    for k in range(2):
        slot('fascia'+str(k),266,112+44*k,246,44)
        for j in range(44):
            tint=(163,170,173) if k==0 else (117,127,134)
            pen.line((266,112+44*k+j,511,112+44*k+j),
                     color(tint,1-.09*(j/44)+.055*math.cos(j*.13)))
        for i in range(269,511,40):
            pen.line((i,112+44*k,i,155+44*k),(88,96,98))
            pen.line((i+1,112+44*k,i+1,155+44*k),(178,185,190))

    # Paired downlights with a soft pool across panel seams.
    for k in range(2):
        x=128*k
        def ceiling(i,j):
            d=math.hypot(i-57,j-64)
            gain=math.exp(-(d/35)**2)
            shade=(.5+.36*gain if k else .76+.24*gain)
            if i in (3,65) or j==3: shade *= .59
            if i in (4,66) or j==4: shade *= 1.18
            return color((178,187,194) if not k else (179,183,172),shade)
        area(('lit' if k else '')+'ceiling',x,200,128,128,ceiling)
        for a,b in [(12,(74,79,80)),(11,(192,194,195)),(9,(252,247,226)),(7,(255,251,244))]:
            pen.ellipse((x+57-a,264-a,x+57+a,264+a),fill=b)
    # Transmitted sky, dark lower return and a slender glint across the glass.
    def pane(i,j):
        shade=1-.38*j/127+.04*math.sin(.17*i)+.04*math.sin(.14*j)
        if 15<i+j*.25<18: shade+=.26
        if (43<i<49) and j<78: shade-=.15
        return color((174,216,218),shade)
    area('glazing',256,200,64,128,pane)
    area('hazard',320,200,40,128,lambda i,j:(218,187,67) if (.22*i-j)%15<7.5 else (33,36,40))
    # Use the centre's own heading in place of transient scrolling notices.
    for k, notice in enumerate(('회현지하','쇼핑센터')):
        x=360+k*36
        slot('matrix'+str(k),x,200,36,128)
        pen.rectangle((x,200,x+35,327),(34,28,32))
        for j,ch in enumerate(notice):
            text(ch,(x+7,212+27*j,22,21),(255,84,55))
        for j in range(206,324,3):
            pen.line((x+5,j,x+31,j),(90,33,28))
        for i in range(x+6,x+32,3):
            pen.line((i,208,i,321),(98,35,28))
    def brushed(i,j):
        v = i/80
        shade = .76+.15*math.sin(v*15)+.24*math.exp(-((v-.32)/.088)**2)
        shade *= 1-.16*math.cos(j*.069)+.023*(j%4)
        return color((172,180,183),shade)
    area('inox',432,200,80,128,brushed)

    # The bottom of a shallow relief stays above the map. Short treads, handrail
    # profiles and the receding lines carry the eye into the darker opening.
    for k in range(2):
        x=k*128
        slot('flight'+str(k),x,328,128,124)
        for j in range(124):
            d=(123-j)/124
            step=(d*7+9*d*d)%1
            edge=10+d*25
            for i in range(128):
                side=min(i,127-i)
                tone = (87,89,89) if k else (45,51,56)
                f=.18+.77*(1-d)**1.4
                if side<edge: f*=.53+.2*math.sin(.29*i)
                elif side-edge<2: tone=(204,179,99)
                elif side-edge<4: tone=(145,159,170)
                elif step<.16: f*=1.63
                elif step>.8: f*=.45
                elif not k: f*=.8+.14*(i%3)
                im.putpixel((x+i,328+j),color(tone,f))
    # Dotted metal plates and light on the landing.
    def plate(i,j):
        f = .57+.13*math.sin(.13*i)+.18*math.exp(-((j-80)/26)**2)
        if i%7==4: f*=.73
        if j in (4,62,119): f*=.62
        if j in (5,63,120): f*=1.25
        return color((171,176,182),f)
    area('plate',256,328,64,124,lambda i,j:plate(i*2,j))
    # The twin banks of downlights leave two pale pools across the sill.
    # Soften the light along the comb. The dark well beyond stays unlit.
    def litplate(i,j):
        pool=math.exp(-((i-33)/26)**2-((j-72)/54)**2)
        bands=.33+.32*pool+.069*math.sin(i*.21)
        return color(plate(i*2,j),bands)
    area('litplate',320,328,64,124,litplate)
    slot('tactile',384,328,64,124)
    pen.rectangle((384,328,447,451),(222,170,70))
    for j in range(337,450,12):
        for i in range(392,445,12):
            pen.ellipse((i-3,j-2,i+3,j+4),fill=(164,112,21))
            pen.ellipse((i-3,j-4,i+3,j+2),fill=(246,198,99))
            pen.line((i-1,j-3,i+2,j-3),fill=(255,229,166))
    def stone(i,j):
        return color((172,165,153),.96+.035*math.cos(.12*j)+rng.choice((-.18,-.04,0,0,0,.14)))
    area('granite',448,328,64,124,stone)

    flat={'off':'#020304','graphite':'#292e34','black':'#14171c','warm':'#544b3f',
          'foil':'#bbc5c8','zinc':'#929ea0','lip':'#687171','steel':'#656f75',
          'pale':'#d0d6d3','amber':'#edcb5a','stop':'#b82c21','go':'#279960',
          'floor':'#aba49b','seam':'#736f6b','darken':'#474843','night':'#9e8143',
          'foot':'#726960','faint':'#353936','marine':'#364858','pool':'#696c64'}
    for i,(name,hexcode) in enumerate(flat.items()):
        x,y=(i%5)*25,452+15*(i//5)
        UV[name]=(x+12,y+7,0,0)
        pen.rectangle((x,y,x+24,y+14),hexcode)
    # Vertical name on the return of each front pillar. Pack the tall
    # label sideways into the last strip of the same atlas.
    for name,y,bg,ink in [('pillar',482,(178,186,189),(50,62,74)),
                          ('litpillar',452,(21,26,30),(184,197,205))]:
        slot(name,128,y,256,30)
        pen.rectangle((128,y,383,y+29),bg)
        for j,ch in enumerate('회현지하쇼핑센터'):
            text(ch,(141+29*j,y+5,23,20),ink)
            x=140+29*j
            r=(x,y+3,x+25,y+28)
            im.paste(im.crop(r).transpose(Image.Transpose.ROTATE_90),r)
    def light_pool(i,j):
        f=.33+.69*math.exp(-((i-45)/36)**2)+.31*math.exp(-((i-93)/14)**2)
        return color((122,128,124),f*(.89+.12*j/30))
    area('litsteel',384,452,128,30,light_pool)
    for n in (1,2):
        x=384+(n-1)*64
        slot('number'+str(n),x,482,64,30)
        pen.rectangle((x,482,x+63,511),(23,30,35))
        text(str(n),(x+26,489,11,16),(236,194,89))
    return im


class Course(studio.Layer):
    """Geometry in lateral, height and inward distance from the local portal."""
    def set_frame(self,e):
        self.x = e['center'][0]-OX
        self.z = e['center'][1]-OZ
        self.y = e['landing']-OY
        self.length = e['length']
        a = math.atan2(*e['front'])
        self.c, self.s = math.cos(a), math.sin(a)

    box_light=None

    def box(self,*args,lit=None,**kwargs):
        self.box_light=lit
        super().box(*args,**kwargs)
        self.box_light=None

    def panel(self,points,outward,key,uv=None,lit=None,uv2=None):
        def pos(u,y,d):
            v=self.length/2-d
            return self.x+self.c*u+self.s*v, self.y+y, self.z-self.s*u+self.c*v
        u,y,d=outward
        n=self.c*u-self.s*d,y,-self.s*u-self.c*d
        super().panel([pos(*p) for p in points],n,key,uv,lit or self.box_light or ('off' if self.light else key),uv2)


solid = Course('Hoehyeon granite steel and light',.59,.11,1.35)
glass = Course('Hoehyeon clear walls',.18,.045)


def face(a,b,lo,hi,n,key,lit=None,layer=solid):
    p=lambda t,y:(t[0],y,t[1])
    layer.panel([p(a,lo),p(b,lo),p(b,hi),p(a,hi)],n,key,lit=lit)


def front(x,y,d,w,h,key,lit=None):
    face((x-w/2,d),(x+w/2,d),y,y+h,FRONT,key,lit)


def plane(x,y,d,w,depth,key,lit=None,normal=UP):
    a,b=x-w/2,x+w/2
    solid.panel([(a,y,d),(b,y,d),(b,y,d+depth),(a,y,d+depth)],normal,key,lit=lit)


def beam(start,end,width,depth,key,lit=None,ends=False):
    a,b=Vector(start),Vector(end)
    axis=(b-a).normalized()
    guide=Vector(BACK if abs(axis.y)>.976 else UP)
    n=axis.cross(guide).normalized()*width*.5
    t=n.cross(axis).normalized()*depth*.5
    for s in (-1,1):
        for u,v in [(s*n,t),(s*t,n)]:
            solid.panel([a+u-v,b+u-v,b+u+v,a+u+v],u,key,lit=lit)
        if ends:
            p=b if s>0 else a
            solid.panel([p-t-n,p-t+n,p+t+n,p+t-n],s*axis,key,lit=lit)


def shell(e):
    width,L,H=e['width'],e['length'],e['height']
    z=H-.325
    w=width/2-e['overhang']
    col=e['post']
    one=e['exit']==1
    # Folded roof edge, caps, narrow rain gutter and the underside.
    for j in range(3):
        plane(0,H,j*L/3,width,L/3,'roof')
    plane(0,z,0,width,L,'fascia1',normal=DOWN)
    for sign in (-1,1):
        x=sign*width/2
        for j in range(3):
            a=L*j/3
            face((x,a),(x,a+L/3),z,H,(sign,0,0),'fascia0')
        solid.box(x-sign*.035,z-.042,L/2,.069,.049,L,'steel',ends=True)
        solid.box(x-sign*.123,H-.002,L/2,.059,.027,L,'foil',ends=False)
    front(0,z,0,width,H-z,'fascia0')
    face((-width/2,L),(width/2,L),z,H,BACK,'fascia1')
    # Recessed downlights are part of the aluminium soffit. The two rows flank
    # the shallow service spine down the centre.
    depth=(L-1.32)/8
    for s in (-1,1):
        for i in range(8):
            plane(w*.5*s,z-.011,1.03+i*depth,w,depth,'ceiling','litceiling',DOWN)
    solid.box(0,z-.116,L*.5+.35,.257,.112,L-1.02,'steel',lit='darken')
    # Header suspended from short black brackets.
    sw=3.23 if one else 2.89
    for s in (-1,1):
        solid.box(s*sw*.36,z-.159,.83,.044,.16,.048,'graphite',ends=False)
    solid.box(0,z-.462,.83,sw,.348,.151,'graphite')
    key='header'+str(e['exit'])
    front(0,z-.458,.75,sw-.016,.339,key,key)
    solid.box(0,z-.19,1.87,.16,.076,.163,'pale')
    solid.box(0,z-.246,1.87,.103,.066,.11,'black')
    # Rear return behind the glass.
    solid.box(0,-.25,L-.462,.338,z+.25,.46,'steel',ends=False)
    solid.box(0,-.002,L-.473,.384,.51,.52,'granite',ends=True)
    for s in (-1,1):
        x=s*(w-col*.5)
        n=(s,0,0)
        solid.box(x,-.42,1.19,col+.031,.985,.62,'granite',lit='darken')
        solid.box(x,.565,1.19,col,z-.55,.56,'steel',lit='pool',ends=False)
        solid.box(x,.562,1.19,col+.016,.021,.584,'lip')
        face((s*(w+.004),.912),(s*(w+.004),1.47),.59,z-.015,n,'inox','darken')
        front(x,.589,.905,col-.015,z-.603,'inox','litsteel')
        out=s*(w+.012)
        a,b=1.19-.28*s,1.19+.28*s
        no='number'+str(e['exit'])
        face((out,a),(out,b),z-.878,z-.433,n,no,no)
        a,b=1.19-.14*s,1.19+.14*s
        solid.panel([(out,.665,a),(out,.665,b),(out,z-.902,b),(out,z-.902,a)],
                    n,'pillar',[(1,0),(1,1),(0,1),(0,0)],lit='litpillar')
        # Dot panels on the observed escalator entrance.
        if one:
            solid.box(x,1.14,.878,.342,1.785,.058,'black')
            leg='matrix'+str(int(s>0))
            front(x,1.177,.843,.3,1.702,leg,leg)
        # Granite kerb with handrail and a horizontal gasket beneath the roof.
        length=L-1.78
        middle=1.41+length/2
        u=s*(w-.134)
        solid.box(u,-.45,middle,.245,.759,length,'granite')
        solid.box(u,.303,middle,.264,.065,length,'zinc')
        solid.box(u,z-.118,middle,.136,.114,length,'steel')
        solid.box(u,.347,L-.467,.122,z-.44,.142,'zinc',ends=False)
        panes=8 if one else 7
        for j in range(panes):
            a=1.41+length*j/panes
            b=1.41+length*(j+1)/panes
            for direction in (s,-s):
                face((u,a),(u,b),.364,z-.11,(direction,0,0),'glazing',layer=glass)
            if j:
                edge=u+s*.124
                face((edge,a-.008),(edge,a+.008),-.17,.303,n,'seam')
                solid.box(u,.36,a,.039,z-.46,.027,'steel',ends=False)
                solid.box(u,z-.342,a,.068,.124,.087,'foil')
        for direction in (BACK,FRONT):
            face((0,L-.436),(u,L-.436),.36,z-.113,direction,'glazing',layer=glass)
        solid.box(u*.5,-.434,L-.438,abs(u),.793,.24,'granite')
        solid.box(u*.5,z-.121,L-.438,abs(u),.118,.14,'steel')
        for j in range(6):
            solid.box(u-s*.16,.311,1.62+2.42*j,.045,.561,.048,'inox',ends=False)
        solid.box(u-s*.16,.852,middle,.053,.049,length,'foil',lit='pool')
        solid.box(u-s*.16,.694,middle,.033,.029,length,'steel',lit='faint')
        if one:
            bar=u-s*.037
            for j in (1.41+length/panes,1.41+2*length/panes):
                face((bar,j-.053),(bar,j+.053),.37,2.11,(-s,0,0),'hazard')
                face((u+s*.034,j-.053),(u+s*.034,j+.053),.37,2.11,n,'hazard')
                # A second face catches the eye on the direct approach.
                marker=u-s*.111
                solid.box(marker,.847,j,.126,1.17,.071,'graphite',ends=False)
                front(marker,.85,j-.043,.12,1.164,'hazard','warm')


def landing(e):
    one=e['exit']==1
    w=e['width']/2-e['overhang']
    # Shallow raised sill on granite, with brass tactile mats and thresholds.
    edge=2.72 if one else 2.19
    solid.box(0,-.36,(edge+.4)/2,2*w+.032,.35,edge-.4,'granite')
    plane(0,-.008,.4,2*w+.035,edge-.4,'floor','pool')
    solid.box(0,-.069,.408,2*w+.04,.056,.021,'foot')
    solid.box(0,-.007,.421,2*w+.04,.008,.05,'foil')
    count=7 if one else 6
    width=2*w-.18
    for j in range(count):
        x=width*((j+.5)/count-.5)
        # Rotate the texture along the run of the yellow warning strip.
        a,b=x-width/(2*count)+.005,x+width/(2*count)-.005
        solid.panel([(a,0,.465),(a,0,.781),(b,0,.781),(b,0,.465)],UP,
                    'tactile',lit='night')
    for x in (-.5,.5):
        plane(x*(w-.494),.002,.869,w-.495,edge-.87,'plate','litplate')
    face((-w,edge+.004),(w,edge+.004),-.067,.002,BACK,'steel')
    # Behind the opening, the enclosed well has an opaque dark curb. The
    # high corner of the existing terrain rises 6 cm above the front sill.
    end=e['length']-.428
    rear=.119 if one else -.047
    solid.box(0,-.465,(end+5.4)/2,2*w-.29,.465+rear,end-5.4,'graphite')
    plane(0,rear+.005,5.4,2*w-.32,end-5.4,'black')
    for s in (-1,1):
        solid.box(s*(w-.349),-.414,(end+1.4)/2,.238,.747,end-1.4,'granite')
        solid.box(s*(w-.349),.323,(end+1.4)/2,.252,.032,end-1.4,'foil',lit='pool')
    # Closed skirts conceal the seam where the relief meets the terrain.
    # Keep the narrow divider between the paired belts above the DEM.
    skirt_top=-.096 if one else -.158
    solid.box(0,-.301,(edge+5.44)/2,2*w-.457,.301+skirt_top,5.44-edge,'black')
    for s in (-1,1):
        face((s*(w-.466),edge),(s*(w-.466),5.44),-.16,.32,(-s,0,0),'graphite')


def escalator():
    # Each pair of newels has its own rounded stainless shell, rubber belt,
    # comb, inset plates, anti-pass posts and three foreshortened treads.
    profile=[(2.32,.015),(2.12,.15),(2.04,.33),(2.025,.59),(2.09,.771),
             (2.22,.891),(2.43,.965),(2.63,.98),(3.33,.98),(3.65,.935),
             (4.02,.796),(5.36,.242),(5.64,.12)]
    for s in (-1,1):
        cx=.765*s
        for k in (-1,1):
            x=cx+k*.617
            for (a,h),(b,t) in zip(profile,profile[1:]):
                for side in (-1,1):
                    edge=x+side*.072
                    solid.panel([(edge,h-.116,a),(edge,h,a),(edge,t,b),(edge,t-.116,b)],
                                (side,0,0),'black')
                solid.panel([(x-.073,h,a),(x+.073,h,a),(x+.073,t,b),(x-.073,t,b)],
                            (0,b-a,h-t),'graphite')
            # A spring gap below the handrail catches the light.
            for (a,h),(b,t) in zip(profile[2:],profile[3:]):
                for side in (-1,1):
                    edge=x+side*.066
                    solid.panel([(edge,-.067,a),(edge,-.067,b),(edge,t-.11,b),(edge,h-.11,a)],
                                (side,0,0),'inox',lit='litsteel')
            solid.box(x,.112,2.102,.127,.41,.119,'steel')
            solid.box(x,.182,1.956,.135,.45,.126,'inox')
            solid.box(x,.002,1.841,.118,.853,.109,'inox')
            front(x,.017,1.782,.109,.825,'inox','litsteel')
            front(x,.688,1.778,.074,.105,'graphite')
            status='go' if s>0 else 'stop'
            front(x,.734,1.775,.056,.035,status,status)
        solid.box(cx,-.021,2.54,1.111,.024,.607,'steel')
        plane(cx,.014,2.238,1.125,.067,'amber','night')
        plane(cx,.013,2.305,1.125,.539,'plate','darken')
        for j in range(4):
            a=2.844+j*.243
            h=.007-j*.024
            plane(cx,h,a,1.105,.244,'plate','faint')
            front(cx,h-.022,a+.242,1.105,.023,'black')
            plane(cx,h+.006,a+.227,1.05,.015,'amber','warm')
        plane(cx,-.079,3.815,1.108,1.594,'flight0')
        # Narrow flanks between the moving belts and the fixed kerbs.
        solid.box(s*1.708,-.267,3.721,.51,.28,3.446,'graphite')
        # Tubular guard on the outer flank behind the end post.
        x=s*1.759
        solid.box(x,.014,1.978,.112,.82,.129,'inox',lit='faint')
        solid.box(x,.787,3.48,.049,.047,3.024,'foil',lit='pool')
        solid.box(x,.31,3.48,.041,.039,3.024,'steel')
        for j in range(1,7):
            solid.box(x,.012,1.98+.498*j,.032,.78,.041,'zinc',ends=False)
        front(x,.025,1.91,.096,.785,'inox','litsteel')
    # Low transverse skirt at the back of the descent.
    solid.box(0,-.145,5.528,3.79,.406,.219,'graphite')
    front(0,-.071,5.414,3.665,.284,'marine')
    solid.box(0,.23,5.518,3.78,.066,.225,'steel')


def stairs(e):
    # The second roof is narrower. The internal straight stair is estimated.
    w=e['width']/2-e['overhang']-.462
    for j in range(5):
        d=2.191+j*.255
        h=-.018-j*.024
        plane(0,h,d,2*w,.258,'granite','darken')
        plane(0,h+.007,d,2*w,.055,'lip','faint')
        front(0,h-.026,d+.25,2*w,.026,'graphite')
    for s in (-1,1):
        plane(s*w/2,-.133,3.464,w,1.973,'flight1')
        solid.box(s*(w-.039),-.2,3.91,.091,.494,3.87,'steel')
    for x in (-w+.123,0,w-.123):
        path=[(x,.013,1.764),(x,.717,1.764),(x,.832,1.815),(x,.858,1.946),
              (x,.858,2.34),(x,.79,2.637),(x,.12,5.212),(x,.02,5.421)]
        for a,b in zip(path,path[1:]):
            beam(a,b,.065,.052,'foil','pool')
        for d,h in [(2.28,.86),(3.14,.646),(4.03,.433)]:
            solid.box(x,-.134,d,.049,h+.134,.067,'inox',lit='darken',ends=False)
    solid.box(0,-.173,5.545,2*w,.304,.256,'black')
    solid.box(0,.115,5.531,2*w,.064,.254,'steel')


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for e in SITE['entrances']:
        solid.set_frame(e)
        glass.set_frame(e)
        shell(e)
        landing(e)
        if e['exit']==1:
            escalator()
        else:
            stairs(e)


def materials(image):
    for layer in (solid,glass):
        layer.build(image)
        print(layer.name,len(layer.faces),'faces')
    mat=bpy.data.objects[solid.name].data.materials[0]
    mat['receiveShadow']=True
    mat=bpy.data.objects[glass.name].data.materials[0]
    mat.surface_render_method='BLENDED'
    mat.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.238


def export(output):
    output=str(output)
    with tempfile.TemporaryDirectory() as tmp:
        tex=Path(tmp)/'hoehyeon.png'
        palette().save(tex)
        build()
        materials(bpy.data.images.load(str(tex)))
        raw=Path(tmp)/'hoehyeon.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False,
                                  export_extras=True,export_image_format='WEBP',export_image_quality=91)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',output,
                        '-cc','-ke','-km','-vp','16','-vt','14','-vn','8'],check=True)
    print('Hoehyeon canopies',Path(output).stat().st_size,'bytes')


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    export(args[0] if args else 'public/models/heroes/'+SITE['id']+'.glb')
