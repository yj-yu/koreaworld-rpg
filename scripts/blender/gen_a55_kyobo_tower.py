"""Kyobo Tower at Sinnonhyeon, Seocho-gu. MIT. Rebuild from the repository root:

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a55_kyobo_tower.py
Requires gltfpack, Pillow and Noto Sans CJK Bold (OFL 1.1), as in station_coex.

References for dimensions, identity and appearance (no images or logos copied):
  data/gwanghwamun/overture-gangnam.json, Overture 2026-11-18.0 (OSM, ODbL),
  building a3c2ce6b-f9ad-4b71-96f0-89de87c23931, two wings, height 118 m.
  https://www.kyobotower.co.kr/intro (April 2003, 25 floors, TPC-RED brick)
  https://www.kyobotower.co.kr/images/main/kyobo-main-day.webp
  https://www.kyobotower.co.kr/images/main/kyobo-main-night.webp
  https://www.botta.ch/en/SPAZI%20DEL%20LAVORO?idx=13 (three-storey base and lobby)
  https://architecture-tour.com/world/korea/kyobo-book-center-gangnam/ (entrance gallery)

The two measured footprints are regularized inside the original 48.8 x 62.4 m
collision envelope. Local +X faces Gangnam-daero, -Z faces Sapyeong-daero.
Keep the landmark's existing +0.365 rad rotation. Window spacing, grade,
entry steps, bridge and illumination are estimates. The poem and sign art are original.
"""
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, frame, direction, UV, FONT, UP

OUT = Path('public/models/heroes/kyobo-tower.glb')
BRICK = Layer('Red masonry',.78,.02,1)
STEEL = Layer('Frame and plinth',.48,.29)
GLASS = Layer('Black curtain wall',.19,.29,1.48)
LIGHT = Layer('Lobby and roof lighting',.40,.07,1.65)
rng = random.Random(200304)


def atlas():
    """One texture for all four draws. UV1 is independent of the daylight UVs."""
    im = Image.new('RGB',(1024,1024),'#392529')
    d = ImageDraw.Draw(im)

    def region(key,x,y,w,h):
        UV[key] = x+2,y+2,w-4,h-4

    def label(key,x,y,w,h,word):
        region(key,x,y,w,h)
        d.rectangle((x,y,x+w-1,y+h-1),fill='#302325')
        font = ImageFont.truetype(FONT,int(h*.72),index=1)
        if font.getlength(word)>w-20:
            font = ImageFont.truetype(FONT,int(font.size*(w-20)/font.getlength(word)),index=1)
        d.text((x+w*.5,y+h*.46),word,font=font,anchor='mm',fill='#fff3d6')

    # Each 5.4 m section has eight expressed joints between finer brick courses.
    region('brick',0,0,512,384)
    for j in range(64):
        y = j*6
        for k in range(29):
            x = 18*k-9*(j%2)
            a = rng.randrange(-10,10)
            d.rectangle((x,y,x+17,y+5),fill=(186+a,90+a,66+a))
            d.line((x,y,x+16,y),fill=(199+a,108+a,88+a))
            d.line((x,y,x,y+5),fill='#ac5338')
        if not j%8:
            d.rectangle((0,y,511,y+2),fill='#5a2f2a')
            d.line((0,y+3,511,y+3),fill='#db9071')
    # Soft base wash and two amber shafts beneath the metal roof grilles.
    region('wash',512,0,256,256)
    for j in range(256):
        h = 1-j/255
        for i in range(256):
            x = abs(i-128)/128
            beam = math.exp(-((x-.63)/.06)**2-((h-.785)/.18)**2)
            val = 42+82*(1-h)**2 + 25*math.exp(-((h-.16)/.16)**2) + 70*beam
            d.point((512+i,j),fill=(int(val),int(val*.54),int(val*.4)))
    region('ribs',768,0,256,256)
    d.rectangle((768,0,1023,255),fill='#4c2724')
    for u in (804,891,978):
        d.rectangle((u,0,u+20,255),fill='#b66249')
        d.rectangle((u,0,u+5,255),fill='#cd7859')
    region('vents',512,256,256,128)
    d.rectangle((512,256,767,383),fill='#411e20')
    for u in range(514,765,5):
        d.rectangle((u,256,u+1,383),fill='#894032')
    region('striped',768,256,256,128)
    for j in range(8):
        y = 256+j*16
        d.rectangle((768,y,1023,y+15),fill='#e2ded0' if j%2==0 else '#38353b')
        d.line((768,y+15,1023,y+15),fill='#665d56')

    # Small groups of ribbon windows, with varying blind heights and banks
    # of fluorescent office lighting. The mask stays stable across reloads.
    for j in range(4):
        for i in range(4):
            x,y = 128*i,384+48*j
            region('window'+str(i+4*j),x,y,128,48)
            region('office'+str(i+4*j),x+512,y,128,48)
            d.rectangle((x,y,x+127,y+47),fill='#182839')
            d.rectangle((x+512,y,x+639,y+47),fill='#100e12')
            for a in range(6):
                u = x+3+20*a
                c = rng.randrange(26,71)
                d.rectangle((u,y+6,u+18,y+42),fill=(c,c+16,c+27))
                d.line((u,y+9,u+17,y+9),fill='#87a1af',width=2)
                if rng.random()<(.66 if i%2 else .17):
                    tone = rng.choice(('#d3b28a','#c6d1df','#e8d4ae','#8f775b'))
                    d.rectangle((u+512,y+7,u+529,y+rng.randint(20,40)),fill=tone)
                    d.line((u+514,y+12,u+527,y+12),fill='#fff2bc',width=3)
    for i,key in enumerate(('lobby','lobbyLit','sky','skyLit')):
        x,y = 256*i,576
        region(key,x,y,256,224)
        lit = i%2
        d.rectangle((x,y,x+255,y+223),fill='#432417' if lit else '#192b39')
        if i<2:
            for k in range(5):
                u = x+5+49*k
                d.rectangle((u,y+67,u+43,y+171),fill='#c18a57' if lit else '#726157')
                d.rectangle((u+4,y+75,u+39,y+166),fill='#6a422f' if lit else '#263444')
                d.rectangle((u+6,y+97,u+36,y+124),fill='#ddb885' if lit else '#58717f')
                d.line((u,y+35,u+37,y+35),fill='#ffefbc' if lit else '#e5c8a8',width=5)
            d.rectangle((x+40,y+152,x+152,y+187),fill='#9d694a' if lit else '#473832')
        else:
            for k in range(8):
                for j in range(6):
                    u,v = x+5+31*k,y+6+35*j
                    tint = rng.randrange(31,68) + (48 if j in (3,4) else 0)
                    col = (tint-10,tint+12,tint+30)
                    if lit:
                        col = '#a67b50' if j in (2,3,4) and rng.random()<.58 else '#181727'
                    d.rectangle((u,v,u+27,v+30),fill=col)
                    if lit and col=='#a67b50':
                        d.rectangle((u,v+4,u+25,v+10),fill='#ffeead')
                    d.line((u,v+16,u+27,v+16),fill='#192234',width=2)
        for k in range(5):
            u = x+3+62*k
            d.line((u,y,u,y+223),fill='#161a1e',width=4)
        for k in range(1,4):
            d.line((x,y+k*55,x+255,y+k*55),fill='#15191f',width=4)

    region('poem',0,800,512,224)
    d.rectangle((0,800,511,1023),fill='#eedbc1')
    for i,c in enumerate(('#ecaf64','#ed8860','#b44739')):
        d.ellipse((396+i*8,866+i*10,473-i*8,943-i*6),fill=c)
    d.polygon([(344,1018),(405,937),(446,962),(481,927),(511,971),(511,1023)],fill='#8bafac')
    d.polygon([(366,1023),(418,984),(477,965),(511,993),(511,1023)],fill='#386279')
    poemfont = ImageFont.truetype(FONT,31,index=1)
    for i,line in enumerate(['매일 걷던 길에도','처음 보는 저녁이 온다']):
        d.text((34,861+i*51),line,font=poemfont,fill='#403232')
    label('name',512,800,320,80,'교보타워')
    label('english',512,880,320,80,'KYOBO TOWER')
    label('store',832,800,192,80,'교보문고')
    region('soffit',832,880,192,80)
    for j in range(80):
        for i in range(192):
            a = math.exp(-((1-j/80)/.58)**2)*(1-.57*abs(i-96)/96)
            d.point((832+i,880+j),fill=(round(69+171*a),round(29+126*a),round(21+52*a)))
    for i,(key,c) in enumerate({
        'earth':'#9a4b34','shade':'#572c24','black':'#171b23','metal':'#363a42',
        'basalt':'#48484e','grey':'#817a72','silver':'#d1c8ae','stone':'#cec0ac',
        'amber':'#ffb439','gold':'#e3ac64','ivory':'#ffedc3','cool':'#b3cedb',
        'deck':'#65584e','warm':'#d58644','navy':'#152431','red':'#b36146'
    }.items()):
        x = 512+i*32
        d.rectangle((x,960,x+31,1023),fill=c)
        UV[key] = x+16,992,0,0
    return im


def face(layer,p,a,b,y,h,r,key,lit=None,uv=None,uv2=None):
    layer.panel([p(a,y,r),p(b,y,r),p(b,y+h,r),p(a,y+h,r)],direction(p),key,uv,lit,uv2)


def brick(p,a,b,y,h,r=0):
    """Metric wall tile scale and a separate world-space floodlight projection."""
    ng,nv = math.ceil((b-a)/8.6), math.ceil(h/5.4)
    front = abs(direction(p).x)>.5
    for i in range(ng):
        x1,x2 = a+(b-a)*i/ng,a+(b-a)*(i+1)/ng
        for j in range(nv):
            lo,hi = y+h*j/nv,y+h*(j+1)/nv
            u = (x2-x1)/8.6
            v = (hi-lo)/5.4
            src = [(0,0),(u,0),(u,v),(0,v)]
            lit = []
            for x,k in [(x1,lo),(x2,lo),(x2,hi),(x1,hi)]:
                X,_,Z = p(x,k,r)
                lit.append((.5+(Z/63 if front else X/50),(k+4)/122))
            face(BRICK,p,x1,x2,lo,hi-lo,r,'brick','wash',src,lit)


def beam(a,b,r,key='silver'):
    a,b = Vector(a),Vector(b)
    axis = (b-a).normalized()
    u = axis.cross(Vector((0,0,1))).normalized()*r
    v = axis.cross(u)
    quad = [u+v,u-v,-u-v,-u+v]
    for i,x in enumerate(quad):
        y = quad[i-1]
        STEEL.panel([a+x,a+y,b+y,b+x],x+y,key)


def column(x,z,bottom,top,radius):
    for i in range(12):
        a,b = i*math.tau/12,(i+1)*math.tau/12
        def point(t,y):
            return (x+radius*math.cos(t),y,z+radius*math.sin(t))
        levels = round((top-bottom)/2.3)
        for j in range(levels):
            y = bottom+(top-bottom)*j/levels
            h = (top-bottom)/levels
            normal = (math.cos((a+b)*.5),0,math.sin((a+b)*.5))
            GLASS.panel([point(a,y),point(b,y),point(b,y+h),point(a,y+h)],normal,'striped',
                        [(0,0),(.15,0),(.15,1),(0,1)],'striped')


def lobby_doors(p, y, floor):
    # Fixed sidelights alternate with three pairs of leaves. The old
    # floating pulls now have studs seated through the door glass.
    face(GLASS,p,-4.85,4.85,floor-.02,y+2.92-floor,.36,'lobby','lobbyLit')
    for i in range(-3,3):
        STEEL.box((i+.5)*1.94,y,.28,.104,3.81,.31,'black',p,wall=True,ends=False)
    for u in (-3.88,0,3.88):
        STEEL.box(u,y,.357,.044,2.94,.134,'metal',p,wall=True,ends=False)
        for k in (-1,1):
            at = u+k*.14
            STEEL.box(at,floor+.76,.512,.052,1.06,.064,'silver',p)
            for h in (.81,1.72):
                STEEL.box(at,floor+h,.42,.041,.048,.176,'metal',p,wall=True)
    STEEL.box(0,floor-.036,.28,9.84,.16,.36,'metal',p,wall=True)
    STEEL.box(0,y+2.86,.278,9.84,.12,.35,'black',p,wall=True)
    # The canopy and the striped pilotis keep their original locations.
    # Set the name at the original atlas aspect, on a backing against the wall.
    STEEL.box(0,y+3.72,1.3,14.55,.49,3,'silver',p)
    LIGHT.box(0,y+3.9,2.84,14.48,.09,.11,'ivory',p,wall=True)
    STEEL.box(0,y+2.99,.286,2.71,.8,.62,'black',p,wall=True)
    face(LIGHT,p,-1.298,1.298,y+3.04,.625,.61,'name')


def podium(side):
    """Stone steps between the original striped piers, inside the collision box."""
    east = side>0
    if east:
        back,front,extent,base,level,finish = 13.7,24.3,20,.46,1.94,'grey'
    else:
        back,front,extent,base,level,finish = -24.4,24.4,31.2,-4,.52,'basalt'
    low,high = (base,base),(level,level)

    # Each point is (outward distance, height, southward offset).
    def panel(points,normal,key):
        STEEL.panel([(side*d,y,z) for d,y,z in points],normal,key)

    def wall(a,b,u,v,bottom,top,key,sign=side):
        panel([(u,bottom[0],a),(v,bottom[1],b),(v,top[1],b),(u,top[0],a)],
              (sign,0,0),key)

    def tread(a,b,u,v,l,r,h,key):
        panel([(u,h[0],a),(v,h[1],b),(r,h[1],b),(l,h[0],a)],UP,key)

    def cheek(z,d,e,y,sign):
        panel([(d,y,z),(e,y,z),(e,level,z),(d,level,z)],(0,0,sign),finish)

    def flat(a,b):
        wall(a,b,front,front,low,high,finish)
        tread(a,b,front,front,back,back,high,finish)

    def flight(a,b,left,right,grade,count,going,pier=False):
        previous = low
        if left<front:
            cheek(a,front,left,base,1)
        if right<front:
            cheek(b,front,right,base,-1)
        for i in range(count):
            u,v = left-i*going,right-i*going
            landing = i==count-1 or (pier and i==4)
            h = high if landing else [y+(level-y)*(i+1)/count for y in grade]
            nose = [y-.036 for y in h]
            wall(a,b,u,v,previous,nose,finish if pier and landing else 'grey')
            wall(a,b,u,v,nose,h,'basalt')
            l,r = (back,back) if landing else (u-going,v-going)
            tread(a,b,u,v,l,r,h,finish if landing else 'stone')
            if landing:
                break
            # Fan the exposed side panels from the upper corner. Each
            # shares the next step edge even after position quantization.
            for k,z,d,e,start,sign in [(0,a,u,l,left,1),(1,b,v,r,right,-1)]:
                first = 0 if east or abs(z)==4.92 else 4
                if i>=first:
                    following = grade[k]+(level-grade[k])*(i+2)/count
                    panel([(start-first*going,level,z),(d,h[k],z),
                           (e,h[k],z),(e,following,z)],(0,0,sign),finish)
            previous = h

    wall(-extent,extent,back,back,low,high,finish,-side)
    panel([(back,base,-extent),(back,base,extent),
           (front,base,extent),(front,base,-extent)],(0,-1,0),finish)
    for s in (-1,1):
        cheek(s*extent,back,front,base,s)
    flat(-extent,-4.92)
    flat(4.92,extent)
    # Approximate flights fitted to height_4_6.bin after the .365 rad yaw.
    # On Gangnam-daero the south flight follows the sloping pavement.
    if east:
        flat(-2.4,-.74)
        flat(.74,2.4)
        flight(-4.92,-2.4,front,front,(1.58,1.49),3,.36)
        flight(-.74,.74,front,front,(1.525,1.525),3,.36)
        flight(2.4,4.92,23.06,front,(1.05,1.05),5,.32)
    else:
        # Four full-width treads below the two piers, then three openings.
        cuts = (-4.92,-2.4,-.74,.74,2.4,4.92)
        grades = (-.985,-1.02,-1.01,-1,-.993,-.922)
        for i in range(5):
            flight(cuts[i],cuts[i+1],front,front,grades[i:i+2],9,.30,pier=i%2==1)


def entrance():
    for side in (-1,1):
        podium(side)
    STEEL.box(0,.47,0,35.12,6.76,58.30,'navy')
    for sign in (-1,1):
        p = frame(17.7*sign,0,sign*math.pi/2)
        y = 1.8 if sign==1 else .25
        for i in range(-4,4):
            face(GLASS,p,5.3*i,5.3*(i+1),-.15,13.1,0,'lobby','lobbyLit')
            STEEL.box(5.3*i,.4,.07,.15,12.5,.27,'metal',p,wall=True)
        lobby_doors(p,y,1.94 if sign==1 else .52)
        for x in (-10.9,-1.55,1.55,10.9):
            tall = abs(x)<2
            column(22.1*sign,x,y,11.04 if tall else 7.25,.73 if tall else .64)
        STEEL.box(0,10.96,4.45,17.9,6.92,4.01,'shade',p)
        face(LIGHT,p,-8.71,8.71,11.1,6.64,6.47,'poem' if sign==1 else 'name')
        LIGHT.box(0,10.93,5.96,17.34,.11,.17,'gold',p)


def street_face(s,side):
    """The broad street walls are substantially solid, unlike the office flanks."""
    p = frame(24.2*side,s*19.95,side*math.pi/2)
    inner = s*side
    brick(p,-11,11,7.16,9.64)
    brick(p,-11,11,16.8,75.6)
    a,b = sorted((-inner*11,-inner*1))
    brick(p,a,b,.46,6.7)
    # End the solid backing behind the returning lobby glass. The
    # previous end caps covered the glazing and the exposed brick pier.
    STEEL.box((a+b)/2,.45,-2.6,b-a-1.2,6.8,5.15,'earth',p)
    STEEL.box(0,7.1,-3.4,20.9,1.05,6.76,'shade',p)
    for j in range(11):
        y = 2+j*1.35
        lo,hi = (a+.5,b-.5) if y<7.2 else (-10.55,10.55)
        face(STEEL,p,lo,hi,y,.61,.072,'vents')
    # The tiny amber apertures mark a single axis, not every brick course.
    for j in range(2,56):
        y = 17+j*1.35
        face(GLASS,p,-.42,.42,y,.55,.065,'black','amber')
    # The paired upper screens have three narrow grooves per bay.
    for t in (-1,1):
        u = t*5.74
        STEEL.box(u,92.4,-.48,10.51,25.45,.76,'earth',p)
        brick(p,u-5.25,u+5.25,92.4,25.45)
        for j in range(8):
            v = u+(j-3.5)*1.205
            face(STEEL,p,v-.33,v+.33,92.87,24.43,.08,'ribs')
            STEEL.box(v-.38,92.87,.068,.095,24.45,.176,'shade',p,wall=True)
        STEEL.box(u,117.76,-.45,10.6,.14,1.04,'black',p)
    face(GLASS,p,-.47,.47,92.4,25.3,-.64,'black','shade')
    face(GLASS,p,-.22,.22,92.4,5.35,-.44,'shade','gold')
    if s<0 and side>0:
        STEEL.box(5.495,86.81,.05,8.82,2.38,.15,'black',p,wall=True)
        face(LIGHT,p,1.16,9.83,86.87,2.26,.14,'name')


def ribbon(p,a,b,rows,top=92.4):
    # Recessed dark windows and projecting brick lintels. Both returns are
    # necessary to keep the slots convincing from street level.
    y0 = top-rows*1.35
    for j in range(rows):
        y = y0+1.35*j
        i = rng.randrange(16)
        key = 'window'+str(i)
        night = 'office'+str(rng.randrange(16))
        face(GLASS,p,a,b,y,.68,-.34,key,night)
        brick(p,a,b,y+.68,.67)
        for v,out in [(y,UP),(y+.68,(0,-1,0))]:
            STEEL.panel([p(a,v,0),p(b,v,0),p(b,v,-.34),p(a,v,-.34)],out,'shade')
    for u,sign in ((a,1),(b,-1)):
        STEEL.panel([p(u,y0,0),p(u,y0,-.34),p(u,top,-.34),p(u,top,0)],
                    Vector(p(sign,0,0))-Vector(p(0,0,0)),'earth')


def flank(s,outer):
    normal = s if outer else -s
    p = frame(0,s*(30.95 if outer else 8.95),0 if normal>0 else math.pi)
    for side in (-1,1):
        base = .5 if outer else 7.1
        for a,b in [(10.51,11.68),(23.13,24.2)]:
            brick(p,*sorted([a*side,b*side]),base,92.4-base)
        if outer:
            a,b = sorted([1.78*side,10.51*side])
            ribbon(p,a,b,62)
            brick(p,a,b,7.07,1.63)
        a,b = sorted([11.68*side,23.13*side])
        ribbon(p,a,b,56)
        brick(p,a,b,11.2,5.6)
        face(GLASS,p,a,b,base,11.2-base,-.47,'lobby','lobbyLit')
        for u,k in ((a,1),(b,-1)):
            STEEL.panel([p(u,base,0),p(u,base,-.5),p(u,11.2,-.5),p(u,11.2,0)],
                        Vector(p(k,0,0))-Vector(p(0,0,0)),'shade')
        STEEL.panel([p(a,11.2,0),p(b,11.2,0),p(b,11.2,-.5),p(a,11.2,-.5)],
                    (0,-1,0),'shade')
        for i in range(6):
            STEEL.box(a+(b-a)*i/6,base-.03,-.4,.19,11.25-base,.25,'metal',p,wall=True,ends=False)
        if outer and s<0 and side<0:
            STEEL.box((a+b)/2,87.14,-.11,b-a-.075,2.13,.49,'black',p)
            face(LIGHT,p,a+.1,b-.1,87.2,2.01,.15,'english')
    if outer:
        brick(p,-1.78,1.78,7.05,85.35)
        face(GLASS,p,-10.51,10.51,.45,6.68,-1.35,'lobby','lobbyLit')
        # The centre pier stood 1.26 m in front of the illuminated text.
        # Attach the sign to its street side, within the existing plinth.
        STEEL.box(0,4.84,-.06,6.18,1.7,.38,'black',p)
        face(LIGHT,p,-3,3,4.92,1.54,.146,'store')
        for u in (-8,-4,0,4,8):
            STEEL.box(u,.41,-.46,.50,6.68,1.02,'basalt',p)
        # The upper opening frames the set-back dark window wall.
        for t in [-1,1]:
            brick(p,*sorted([t*7.22,t*10.15]),92.4,22.72)
            STEEL.box(8.7*t,92.4,-1.64,2.9,22.72,3.18,'shade',p)
        brick(p,-7.22,7.22,92.4,4.25)
        brick(p,-1.96,1.96,96.65,5.55)
        brick(p,-10.15,10.15,115.12,2.76)
        STEEL.box(0,115.12,-1.42,20.3,2.7,2.76,'shade',p)
        LIGHT.box(0,115.07,-1.50,14.46,.07,2.71,'gold',p)
        # Keep the window set back from the brick jambs, but in front
        # of the opaque core at -3.435 m. Return the sill and the pier
        # to this plane, leaving the opening above the glass clear.
        STEEL.box(0,96.55,-1.59,14.54,.15,3.26,'metal',p)
        STEEL.box(0,96.65,-1.62,3.91,5.54,3.21,'shade',p)
        STEEL.box(0,102.14,-1.59,3.98,.126,3.28,'metal',p)
        face(GLASS,p,-7.42,7.42,96.61,11.37,-3.12,'sky','skyLit')
        STEEL.box(0,107.76,-3.36,14.69,.30,.64,'metal',p)
        for x in (-3.71,0,3.71):
            STEEL.box(x,96.66,-3.13,.102,11.19,.19,'black',p,wall=True,ends=False)
    for t in [-1,1]:
        a,b = sorted([t*11.5,t*24.1])
        face(GLASS,p,a,b,92.35,19.7,-2.80,'sky','skyLit')
        for u in (a,b):
            # The outer jamb sits behind the ribbed street wall.
            edge = max(-23.97,min(23.97,u))
            STEEL.box(edge,92.22,-1.51,.35,22.38,2.94,'shade',p)
        # Extend the recessed glass into the shade behind each roof arch.
        STEEL.box((a+b)/2,111.91,-2.40,b-a,2.24,1.41,'metal',p)


def arch(cx,s):
    """Slightly vaulted steel canopy with exposed chords at each end."""
    def node(i,t,curved=True):
        u = i/6-1
        return (cx+6.16*u,114.25+(3.44*(1-u*u) if curved else 0),s*t)

    for i in range(12):
        STEEL.panel([node(i,9),node(i+1,9),node(i+1,31),node(i,31)],UP,'metal')
        for t in (9,31):
            beam(node(i,t),node(i+1,t),.12)
            # Both end segments run entirely inside the lower chord.
            if 0<i<11:
                a,b = node(i,t,i%2==0),node(i+1,t,i%2!=0)
                beam(a,b,.086)
    for t in (9,31):
        beam(node(0,t),node(12,t),.14)
    STEEL.box(cx,113.84,s*19.97,12.36,.32,21.9,'black')
    for t in (10.9,29):
        LIGHT.box(cx,113.74,s*t,11.82,.11,3.41,'ivory')


def build():
    entrance()
    for s in (-1,1):
        z = s*19.95
        STEEL.box(0,7.18,z,46.89,85.23,20.56,'black')
        STEEL.box(0,92.41,z,44.15,15.4,15.13,'black')
        for side in (-1,1):
            street_face(s,side)
            arch(side*17.8,s)
        flank(s,True)
        flank(s,False)
    # A deep slot divides the towers. The glass bridge sits high and well
    # behind the brick piers. Ground-level registration and collision are fixed.
    STEEL.box(0,.45,0,13.6,91.64,18.66,'navy')
    STEEL.box(0,92.1,0,20.59,14.2,18.9,'black')
    STEEL.box(0,106.3,0,21.16,.38,18.94,'grey')
    LIGHT.box(0,91.96,0,20.38,.12,17.98,'warm')
    for sign in (-1,1):
        p = frame(10.36*sign,0,math.pi*sign/2)
        face(GLASS,p,-8.95,8.95,92.26,13.89,0,'sky','skyLit')
        for j in range(4):
            STEEL.box(0,92.27+j*4.48,.01,17.97,.22,.28,'metal',p)
        for j in range(7):
            STEEL.box((j-3)*2.93,92.32,-.015,.16,13.69,.28,'black',p)
        # Keep the back of the slot dark, with small windows either side of
        # the central divider and light spilling from beneath the bridge.
        core = frame(7.33*sign,0,math.pi*sign/2)
        for t in (-1,1):
            ribbon(core,*sorted([t*.84,t*8.94]),48,82.95)
        brick(core,-.84,.84,18.15,64.8)
        face(GLASS,core,-8.94,8.94,82.95,9.16,0,'earth','soffit')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as directory:
        tex = Path(directory)/'masonry.png'
        atlas().save(tex)
        image = bpy.data.images.load(str(tex))
        build()
        for layer in (BRICK,STEEL,GLASS,LIGHT):
            layer.build(image)
        tmp = Path(directory)/'tower.glb'
        bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',tmp,'-o',out,
                        '-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else OUT)
