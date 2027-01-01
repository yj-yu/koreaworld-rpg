"""Seoul Central Post Office, looking east from the Bank of Korea junction.
The western curtain wall, V opening and curved entrance share one small atlas.
See seoul_post.md for the elevation references and modelling assumptions.
"""
import math
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, SIZE, FONT

# In the building frame X is south, Z faces west. The centre is (368, 542).
# The mapped street wall splays slightly differently on either side of the door.
FRONT = [(-37.3,11.2),(-1.7,16.3),(-1.3,18.3),(1.1,18.6),
         (2.9,18.5),(4.7,18),(4.7,16.2),(39,7.2)]
BACK = [(-37.7,-12.2),(-17.8,-17.4),(-12.8,-18.6),(13,-20),(37.9,-15.9)]
ROOF = 89.8
FLOOR = 4.2
BELT = 15.5
CAP = BELT+14*FLOOR
NOTCH = BELT+7*FLOOR
BLACK = (3,5,7)
rng = random.Random(20070917)
lamps = {}


def tone(c,k):
    return tuple(min(255,max(0,round(v*k))) for v in c)


def blend(a,b,k):
    return tuple(round(v+(w-v)*k) for v,w in zip(a,b))


def register(key,x,y,w,h,margin=3):
    UV[key]=(x+margin,y+margin,w-2*margin,h-2*margin)


def office(draw,variant,i,x,y):
    """A two-bay office, with the same mullions in both lighting states."""
    night = variant=='e'
    register(variant+str(i),x,y,60,66)
    level, shade = divmod(i,6)
    left = (32,53,74)
    right = (110,160,194)
    end = blend(left,right,.15+.16*level)
    room = [(6,13,20),(10,17,24),(26,40,50),(103,102,75),(95,124,140),(132,145,145)][level]
    # Reflected sky above the sill, darker floor at the slab, thin lines
    # for the maintenance rail. Full bays never light up as white rectangles.
    for k in range(66):
        y0=y+k
        col=blend(end,(163,200,218),.25*(1-k/66))
        if k<6:col=(52,76,94)
        if k in (5,43,46,58):col=(36,55,74)
        if 46<k<59:col=tone(end,.65)
        if k in (7,44,59):col=(156,184,189)
        if k>59:col=(40,55,76)
        if night:
            col=BLACK if k<6 or k>=43 else tone(room,.24+.32*(42-k)/36)
        draw.line((x,y0,x+59,y0),col)
    for j in range(2):
        a=x+4+26*j
        c= (154,171,175) if not night else (11,16,21)
        if night and level>=2:
            pane=tone(room,.81+.15*((j+shade)%3))
            light=(250,219,158) if level==3 else (186,223,231)
            draw.polygon([(a+1,y+9),(a+24,y+8),(a+24,y+29),(a+1,y+30+shade)],tone(pane,.77))
            if level>2:
                draw.line((a+4,y+10+shade,a+19,y+10+shade),light,width=2)
                if j==shade%2:
                    draw.line((a+17,y+13+shade,a+19,y+20),tone(light,.83),width=2)
            draw.rectangle((a+5+shade,y+22,a+7+shade,y+42),tone(pane,.4))
            draw.rectangle((a+4,y+38,a+17,y+42),tone(pane,.25))
        if (i*9+j)%7 < 2:
            blind = 10+((8*i+5*j)%23)
            for t in range(7,blind):
                fill=room if night else tone(end,1.22)
                draw.line((a+1,y+t,a+25,y+t),tone(fill,1 if t%3 else .73))
        if not night:
            a0=6+(i*7+j*11)%24
            draw.line((a+5,y+8,a+a0/3,y+41),tone(end,1.14),width=1)
            draw.line((a+4,y+39,a+20,y+39),tone(end,.80))
        draw.line((a-1,y+2,a-1,y+64),BLACK if night else (27,42,58),width=2)
        draw.line((a+1,y+2,a+1,y+64),c,width=1)
    draw.line((x+56,y,x+56,y+65),BLACK if night else left,width=2)


def shop(d,x,y,lit,i):
    key=('lobbyE' if lit else 'lobby')+str(i)
    register(key,x,y,126,148,4)
    glow=(255,220,153) if i<2 else (186,220,223)
    wall= (86,86,68) if i<2 else (59,77,83)
    for k in range(148):
        col=blend((88,109,124),(30,44,47),min(1,k/116))
        if lit: col=tone(wall, .34 if k>=118 else .63+.49*math.exp(-(k-24)**2/1200))
        d.line((x,y+k,x+125,y+k),col)
    def panel(a,b,u,v,c):
        d.rectangle((x+a,y+b,x+u,y+v),c)
    trim=BLACK if lit else (55,73,84)
    rib=(21,25,22) if lit else (131,146,155)
    # Behind the glazing, lights in perspective, counters and a service hall.
    for off in (0,58):
        for j in range(3):
            span=9*j
            c=tone(glow, .92-j*.18) if lit else (124,156,162)
            panel(15+off+span//2,12+span,45+off-span//2,14+span,c)
        panel(off+35,46,off+38,115,trim)
        panel(off+39,46,off+42,115,rib)
        panel(off+10,58,off+28,79,tone(wall,.63) if lit else (70,106,117))
        panel(off+12,61,off+26,63,tone(glow,.55) if lit else (113,138,145))
        panel(off+12,65,off+22,66,tone(glow,.46) if lit else (113,138,145))
        panel(off+10,90,off+36,95,tone(glow,.49) if lit else (99,120,120))
    for k in range(3):
        a=15+((i*39+k*26)%84)
        b=12+((k*23+i*29)%19)
        c=tone(wall,.3) if lit else (27,49,55)
        panel(a,99-b,a+6,108,c)
        d.ellipse((x+a-1,y+90-b,x+a+7,y+99-b),c)
    panel(0,110,125,117,tone(wall,.73) if lit else (87,101,105))
    panel(0,118,125,122,trim)
    for k in (3,61,119):
        panel(k,0,k+3,147,trim)
        panel(k+3,0,k+4,147,rib)
    for k in (3,36,139):
        panel(0,k,125,k+3,trim)
        panel(0,k+3,125,k+4,rib)
    if i==3:
        for k in (13,100):
            panel(k,49,k+10,79,(52,93,144) if not lit else (21,44,52))
            for j in (0,6,12):panel(k+2,53+j,k+8,55+j,glow if lit else (201,210,213))


def palette():
    image=Image.new('RGB',(SIZE,SIZE),BLACK)
    draw=ImageDraw.Draw(image)
    for i in range(36):
        a,b=i%6,i//6
        office(draw,'d',i,a*60,b*66)
        office(draw,'e',i,360+a*60,b*66)
    for v in range(2):
        for j in range(4): shop(draw,j*126,400+v*148,v,j)
    # Plate seams stay visible at street scale. Isolate the tile edges from
    # their neighbours so mortar and mullions do not bleed into the night map.
    for i,(base,lit) in enumerate([((185,194,204),(15,19,23)),
                                    ((216,220,220),(22,25,29)),
                                    ((136,154,169),(12,16,20)),
                                    ((193,197,196),(82,62,37))]):
        x,y=512+i*126,400
        for k in range(2):
            oy=y+148*k
            register(('stoneE' if k else 'stone')+str(i),x,oy,126,148,3)
            for t in range(148):
                if k:
                    f=.27+.84*math.exp(-((t-147)/63)**2)
                    col=tone(lit,f)
                else:
                    f=.93+.07*math.sin((t%35)*.082)+rng.uniform(-.009,.009)
                    col=tone(base,f)
                draw.line((x,oy+t,x+125,oy+t),col)
            for t in (3,38,73,108,144):
                draw.line((x,oy+t,x+125,oy+t),tone(lit,.27) if k else tone(base,.75))
            for t in (3,63,122):
                draw.line((x+t,oy,x+t,oy+147),tone(lit,.41) if k else tone(base,.85))
        lamps['stone'+str(i)]='stoneE'+str(i)
    colors={
        'dark':BLACK,'edge':(67,87,105),'nickel':(151,171,184),'cream':(207,211,211),
        'shade':(89,105,115),'stripe':(159,55,36),'pillar':(62,79,89),'roof':(85,103,108),
        'seal':(47,54,62),'bright':(237,238,220),'rim':(175,194,208),'brass':(166,118,63),
        'ember':(137,34,15),'red':(177,33,25),'ruby':(42,9,5),'dim':(20,27,37),
        'led':(178,155,127),'cool':(138,177,193),'aqua':(17,58,72),'amber':(66,44,25),
        'weak':(15,16,17),'brushed':(103,126,143),'onyx':(42,53,59),'clad':(162,165,161),
        'bark':(82,60,48),'jade':(44,77,59),'olive':(77,108,64),'bronze':(125,91,61),
        'orange':(236,161,68),'box':(219,52,32),'rust':(126,39,20),'bar':(218,224,222)
    }
    for i,(key,c) in enumerate(colors.items()):
        x,y=728+36*(i%8),92*(i//8)
        draw.rectangle((x,y,x+35,y+91),c)
        register(key,x,y,36,92,11)
    lamps.update(stripe='ember',red='ruby',edge='dim',cream='weak',nickel='weak',box='ruby')
    # A locally typeset name rather than a cropped photograph or a logo.
    for j,(fg,bg) in enumerate([((255,253,249),(189,34,21)),((243,241,226),(95,12,10))]):
        oy=706+148*j
        register('sign'+str(j),0,oy,884,148,6)
        draw.rectangle((0,oy,883,oy+147),bg)
        # Two languages are painted on the actual fascia. Keep the small
        # English line plain, without a corporate emblem or borrowed type.
        draw.polygon([(0,oy),(391,oy),(317,oy+147),(0,oy+147)],(228,234,231) if not j else (104,94,90))
        draw.text((175,oy+71),'KOREA POST',font=ImageFont.truetype(FONT,49,index=1),
                  anchor='mm',fill=(64,71,78) if not j else (17,21,23))
        draw.text((629,oy+72),'서울중앙우체국',font=ImageFont.truetype(FONT,66,index=1),
                  anchor='mm',fill=fg)
    lamps['sign0']='sign1'
    # Narrow strip to the right of the fascia. Independent baked samples
    # for the revolving doors and the outer faces of the bronze figure.
    for i,(key,c) in enumerate([('copper',(151,103,63)),('bronzeEdge',(187,145,102)),
                                ('bronzeFold',(81,57,46)),('brassTrim',(211,169,99)),
                                ('granite',(191,176,161)),('basalt',(76,61,62))]):
        x=893+(i%3)*42
        y=704+(i//3)*43
        draw.rectangle((x,y,x+41,y+42),c)
        register(key,x,y,42,43,14)
    for night in range(2):
        for i in range(3):
            ox,oy=890+44*i,798+111*night
            key=('turnE' if night else 'turn')+str(i)
            register(key,ox,oy,44,110,4)
            for k in range(110):
                t=k/110
                c=blend((54,76,89),(17,25,32),min(1,t*1.34))
                if night:c=tone((77,61,42),(.29,.09,.5)[i])
                for a in range(44):
                    f=(1.03+.44*math.sin(.08*a+1.86*i))*rng.uniform(.96,1.02)
                    draw.point((ox+a,oy+k),tone(c,f))
            c=(12,19,21) if not night else (16,12,11)
            def area(x,y,u,v,f):
                draw.rectangle((ox+x,oy+y,ox+u,oy+v),f)
            area(5+5*i,13,7+5*i,88,c)
            area(0,67,43,69,c)
            area(0,82,43,87,c)
            area(26,28,41,32,(95,121,148) if not night else (160,128,83))
            if night:
                area(6,21,17,23,(91,81,63))
                area(18,48,23,96,(26,27,24))
                area(28,74,42,82,(134,106,54))
            else:
                area(8+2*i,24,9+2*i,62,(68,87,106))
                area(28,21,29,63,(116,143,159))
                area(31,50,33,69,(14,29,36))
            if not night:lamps[key]='turnE'+str(i)
    return image


class Skin(Layer):
    # Opaque panes, two UV sets and a single atlas. No lamp objects.
    def panel(self,points,outward,key,uv=None,lit=None,uv2=None):
        super().panel(points,outward,key,uv,lit or lamps.get(key,'dark'),uv2)


metal=Skin('Pearl aluminium and limestone',.42,.22,1.14)
glass=Skin('Low iron curtain and hall',.218,.051,1.52)


def lerp(a,b,k):
    return a+(b-a)*k


def depth(profile,u):
    for (x,z),(X,Z) in zip(profile,profile[1:]):
        if x<=u<=X and X>x:
            return lerp(z,Z,(u-x)/(X-x))
    return profile[0 if u<profile[0][0] else -1][1]


def front(u):
    # Extend only the main outer sweeps, not the round projection of the doors.
    a,b=FRONT[:2] if u<0 else FRONT[-2:]
    return lerp(a[1],b[1],(u-a[0])/(b[0]-a[0]))


def back(u):
    return depth(BACK,u)


def pane(lay,a,b,c,d,n,key,lit=None):
    lay.panel([a,b,c,d],n,key,lit=lit)


def wall(lay,a,b,lo,hi,n,key,lit=None):
    p=lambda t,y:(t[0],y,t[1])
    pane(lay,p(a,lo),p(b,lo),p(b,hi),p(a,hi),n,key,lit)


def deck(ps,y,key='roof',sign=1,lit=None):
    metal.panel([(u,y,v) for u,v in ps],(0,sign,0),key,lit=lit)


def beam(a,b,width,height,key,lit=None,ends=False):
    # A narrow rectangular section between points. Used also for sloped rails.
    from mathutils import Vector
    A,B=Vector(a),Vector(b)
    direction=(B-A).normalized()
    axis=Vector((0,1,0)) if abs(direction.y)<.97 else Vector((0,0,1))
    n=direction.cross(axis).normalized()*(width/2)
    t=n.cross(direction).normalized()*(height/2)
    for s in (-1,1):
        pane(metal,A+n*s-t,A+n*s+t,B+n*s+t,B+n*s-t,n*s,key,lit)
        pane(metal,A+t*s-n,A+t*s+n,B+t*s+n,B+t*s-n,t*s,key,lit)
        if ends:
            p=B if s>0 else A
            pane(metal,p-n-t,p+n-t,p+n+t,p-n+t,direction*s,key,lit)


def office_light(i,j,phase):
    shade=(7*i+3*j+phase)%6
    # Office groups have a common light temperature and blind. Several
    # stories remain mostly dark so the two wings read independently.
    r=random.Random((j+4)*500+(i//3)*7+phase*23)
    floor=[2,4,0,1,2,4,3,0,2,5,1,4,3,2,3][j%15]
    k=(.68 if floor>=3 else .25)
    state=r.choice((3,4,5,floor)) if r.random()<k else r.randrange(3)
    if (i*11+phase*7+j*3)%13==5:state=1
    return 'e'+str(6*state+shade)


def slot(y):
    # The two front edges flare away from the stair core. Stay within
    # the anchor measured at the top of the mapped 89.8 metre shell.
    return 2.86+15.14*max(0,y/ROOF)**2.82


def wing(sign):
    U=37.25 if sign<0 else 37.86
    W=U-3.05
    phase=11 if sign>0 else 23
    def at(u,y,offset=0):
        return (sign*u,y,front(sign*u)+offset)
    def front_band(a,b,c,d,y,Y,key,off=.22,lit=None,lay=metal):
        pane(lay,at(a,y,off),at(b,y,off),at(d,Y,off),at(c,Y,off),(0,0,1),key,lit)
    # Vertical piers and ceramic blades around fourteen rows of faceted glass.
    # Leave the reveal of each spandrel visible even from street level.
    for j in range(14):
        y=BELT+FLOOR*j
        Y=y+FLOOR
        a,b=slot(y),slot(Y)
        at0,at1=a+3.05,b+3.05
        front_band(a,at0,b,at1,y,Y,'stone1',.29)
        front_band(W,U,W,U,y,Y,'stone0',.29)
        beam(at(at0,y,.25),at(at1,Y,.25),.24,.20,'rim')
        n=12
        for i in range(n):
            l,r=[lerp(at0,W,w/n) for w in (i,i+1)]
            L,R=[lerp(at1,W,w/n) for w in (i,i+1)]
            nn=min(5,max(0,round(.94+j*.242+1.43*math.sin(i*.56+phase)+rng.uniform(-.57,.47))))
            key='d'+str(6*nn+(j*13+i*5)%6)
            em=office_light(i,j,phase)
            front_band(l,r,L,R,y,Y,key,.126,em,glass)
            if i:
                beam(at(l,y,.18),at(L,Y,.18),.095,.088,'edge')
        beam(at(W,y,.23),at(W,Y,.23),.20,.14,'nickel')
        beam(at(at0,y+.045,.23),at(W,y+.045,.23),.19,.136,'brushed')
        if j in (2,6,11):
            beam(at(at0,y+.61,.33),at(W,y+.61,.33),.29,.11,'rim')
        # Deep office plate and the warm bands that face into the opening.
        zi,zi1=front(sign*a),front(sign*b)
        zo,zo1=back(sign*a),back(sign*b)
        for side in ('outer','inner','rear'):
            if side=='inner' and j<7:continue
            if side=='outer':
                point=lambda u,t,h:(sign*U,h,lerp(back(sign*U)-.05,front(sign*U)+.29,u))
                normal=(sign,0,0)
            elif side=='inner':
                point=lambda u,t,h:(sign*lerp(a,b,t),h,lerp(lerp(zo,zo1,t)-.06,lerp(zi,zi1,t)+.29,u))
                normal=(-sign,.1,0)
            else:
                def point(u,t,h):
                    x=sign*lerp(lerp(a,b,t),U,u)
                    return (x,h,back(x)-.06)
                normal=(0,0,-1)
            for i in range(9):
                lo,hi=i/9,(i+1)/9
                k=(i+phase+j*3)%6
                key='d'+str((1+int(j>4)+int(j>10))*6+k)
                em=office_light(i,j,phase+(7 if side=='outer' else 15))
                frame=side=='outer' and i in (0,8) or side=='rear' and i==8
                pts=[point(lo,0,y),point(hi,0,y),point(hi,1,Y),point(lo,1,Y)]
                if frame:
                    metal.panel(pts,normal,'stone2')
                else:
                    glass.panel(pts,normal,key,lit=em)
            if side=='inner':
                beam(point(0,0,y+.18),point(.89,0,y+.18),.34,.28,'stripe',ends=True)
                beam(point(.04,0,y+.55),point(.89,0,y+.55),.45,.10,'shade')
            elif side=='outer':
                beam(point(.11,0,y+.13),point(.89,0,y+.13),.39,.20,'nickel')
        if j in (6,13):
            # Actual horizontal roof, recessed from the thin open screen.
            side0=sign*b
            far=U*sign
            deck([(side0,front(side0)-.03),(far,front(far)-.03),
                  (far,back(far)-.04),(side0,back(side0)-.04)],Y+.015)

    # Folded parapet, white return and a perforated louvre above the last floor.
    ci,co=slot(CAP),slot(ROOF)
    low=CAP+3.15
    def crown(t):
        return ROOF-5.7*t-.65*t*t
    def outer(t):
        return lerp(co,U,t)
    for i in range(10):
        t0,t1=i/10,(i+1)/10
        u,v=outer(t0),outer(t1)
        y0,y1=crown(t0),crown(t1)
        x0,x1=lerp(ci,U,t0),lerp(ci,U,t1)
        # Closed lower spandrel and two ends. Between them, a view through
        # a harp of mullions, offset from the deeper crown on the roof.
        front_band(x0,x1,lerp(x0,u,.3),lerp(x1,v,.3),CAP,low,'stone2',.29)
        p,q=lerp(x0,u,.3),lerp(x1,v,.3)
        h0,h1=y0-2.65,y1-2.65
        if i in (0,9):
            pane(metal,at(p,low,.29),at(q,low,.29),at(v,h1,.29),at(u,h0,.29),(0,0,1),'stone1')
        else:
            beam(at(p,low,.18),at(u,h0,.18),.13,.13,'edge')
        pane(metal,at(u,h0,.29),at(v,h1,.29),at(v,y1,.29),at(u,y0,.29),(0,0,1),'stone0')
        pane(metal,at(u,y0,.29),at(v,y1,.29),at(v,y1,-.72),at(u,y0,-.72),(0,1,0),'nickel')
        pane(metal,at(u,h0,-.73),at(v,h1,-.73),at(v,y1,-.73),at(u,y0,-.73),(0,0,-1),'brushed')
        pane(metal,at(u,h0,-.73),at(v,h1,-.73),at(v,h1,.29),at(u,h0,.29),(0,-1,0),'cream','led')
        beam(at(u,h0,.22),at(v,h1,.22),.2,.12,'bright','led')
    for s,u,x in ((-1,ci,co),(1,U,U)):
        pane(metal,at(u,CAP,.29),at(u,CAP,-.73),at(x,crown(int(s>0)),-.73),
             at(x,crown(int(s>0)),.29),(s*sign,0,0),'nickel')
    # Plant floor with a dark roof garden rail, two screen banks and
    # a stepped roof that can be landed on from above.
    x1,x2=(14.35,U-1.1)
    loz,hiz=-11.8,6.15
    top=80.12
    centre=sign*(x1+x2)/2
    metal.box(centre,CAP-.12,(loz+hiz)/2,x2-x1,top-CAP+.12,hiz-loz,'shade')
    for r in (-1,1):
        v=loz-.08 if r<0 else hiz+.08
        for i in range(6):
            x=lerp(x1,x2,i/6)
            X=lerp(x1,x2,(i+1)/6)
            wall(glass,(sign*x,v),(sign*X,v),CAP+.43,top-.34,(0,0,r),'d9','e8')
        for i in range(3):
            beam((x1*sign,top-.38-i*.84,v),(x2*sign,top-.38-i*.84,v),.3,.14,'edge')
    for u in (x1,x2):
        for v in (loz,hiz):
            metal.box(sign*u,top,v,.3,2.05,.3,'brass')
        beam((sign*u,top+2,loz),(sign*u,top+2,hiz),.38,.45,'brass')
    for v in (loz,hiz):
        beam((sign*x1,top+2,v),(sign*x2,top+2,v),.39,.45,'brass',ends=True)
    # Hollow crown frame, free of the glazing. Show the section and braces
    # from both the junction and the upper storeys of the neighbouring hotel.
    for i in range(9):
        u=lerp(x1+.5,x2-.5,i/8)
        beam((sign*u,top+1.93,loz),(sign*u,top+1.93,hiz),.16,.25,'edge',ends=True)
        if i in (0,4,8):
            for a,b in ((loz,loz+1.76),(hiz,hiz-1.76)):
                beam((sign*u,top,a),(sign*u,top+1.88,b),.18,.18,'nickel')
    for i in range(1,10):
        t=i/10
        u=outer(t)
        beam(at(u,crown(t)-1.6,-.77),(sign*lerp(x1,x2,t),top+1.78,hiz),.14,.18,'brushed')
        if i%2==0:
            beam(at(u,crown(t)-2.59,-.9),(sign*lerp(x1,x2,t),top,hiz),.08,.092,'nickel')
    for u in (19.75,30.75):
        metal.box(sign*u,top,-4,7,1.25,7.4,'brushed')
        for i in (-1,1):
            metal.box(sign*u+i*1.8,top+1.25,-4,3.06,.12,5.83,'pillar')
            for k in range(5):
                metal.box(sign*u+i*1.8,top+1.38,-6.64+k*1.3,3.03,.10,.13,'nickel')


def link():
    # The central stair links both wings up to the large V opening.
    # The daylight line continues from the bridge into the glass next door.
    for j in range(7):
        y=BELT+j*FLOOR
        Y=y+FLOOR
        a,b=slot(y),slot(Y)
        if j<5:
            for u in (-1,1):
                x,X=u*a,u*b
                pane(metal,(0,y,17.93),(x,y,front(x)+.31),(X,Y,front(X)+.31),
                     (0,Y,17.93),(0,0,1),'stone0')
            # Stacked rounded projections with a lit ceiling and curved frame.
            y0=y+.5
            radius=1.46+.27*j
            for i in range(8):
                def point(k):
                    t=(k-4)*math.pi/8
                    return (radius*math.sin(t),16.53+radius*math.cos(t)+1.05)
                c,d=point(i),point(i+1)
                normal=((i-3.5)*.25,0,1)
                wall(metal,c,d,y0,y0+.64,normal,'nickel')
                wall(glass,c,d,y0+.64,Y-.33,normal,'lobby2','lobbyE2' if j in (3,4) else 'e6')
                wall(metal,c,d,Y-.33,Y,normal,'cream','led')
                beam((c[0],y0,c[1]),(c[0],Y,c[1]),.067,.07,'nickel')
                deck([(0,16.17),c,d],Y,'nickel')
                deck([(0,16.17),c,d],y0,'pillar',-1)
        else:
            for i in range(4):
                u,v=(i-2)/2,(i-1)/2
                key='e31' if j==6 else 'e14'
                pane(glass,(u*a,y,16.12),(v*a,y,16.12),(v*b,Y,16.12),
                     (u*b,Y,16.12),(0,0,1),'d26',key)
                beam((a*u,y,16.14),(b*u,Y,16.14),.12,.11,'nickel')
        pane(glass,(-a,y,back(-a)-.06),(a,y,back(a)-.06),
             (b,Y,back(b)-.06),(-b,Y,back(-b)-.06),(0,0,-1),'d12','e6')
        if j==6:
            deck([(-b,16.24),(b,16.24),(b,back(b)-.06),(-b,back(-b)-.06)],Y+.01)
            beam((-b,Y,16.24),(b,Y,16.24),.55,.6,'cream','led',True)
    for s in (-1,1):
        x=s*slot(NOTCH)
        # Slim warm line runs from the top of the stair into both wings.
        for k in range(2):
            a,b=lerp(x,s*22,k/2),lerp(x,s*22,(k+1)/2)
            beam((a,NOTCH-.24,front(a)+.45),(b,NOTCH-.52,front(b)+.45),.23,.27,'bar','led')


def plinth():
    # Follow all thirteen corners, including the small projecting entrance.
    # The survey extrusion is kept as a low, solid collision and shop base.
    outline = [*BACK,(39,7.2),*reversed(FRONT[:-1])]
    for i,(x,z) in enumerate(outline):
        X,Z=outline[(i+1)%len(outline)]
        dx,dz=X-x,Z-z
        length=math.hypot(dx,dz)
        nx,nz=dz/length,-dx/length
        out=(nx,0,nz)
        def offset(t,h):
            return (x+dx*t+nx*h,z+dz*t+nz*h)
        def point(t,y,h):
            a,b=offset(t,h)
            return (a,y,b)
        count=max(1,round(length/3.62))
        forward=nz>.5 and length>7
        for k in range(count):
            a,b=k/count,(k+1)/count
            lobby=(i+k*3)%4
            def band(lay,y,Y,tile,d=.118,lit=None):
                wall(lay,offset(a,d),offset(b,d),y,Y,out,tile,lit)
            band(metal,-2.7,.23,'stone2')
            band(glass,.23,5.96,'lobby'+str(lobby),.132,'lobbyE'+str(lobby))
            band(glass,5.96,9.59,'d'+str(15+(i+k)%14),.14,'e'+str(18+3*((i+2*k)%5)))
            band(metal,9.59,11.52,'stone1')
            band(metal,11.52,BELT,'stone0')
            if forward:
                for t in (.22,.68):
                    u,v=lerp(a,b,t),lerp(a,b,t+.19)
                    wall(glass,offset(u,.156),offset(v,.156),12.03,14.92,out,'d12',
                         'e17' if (i+k)%5 else 'e22')
                    beam(point(u,12,.183),point(u,14.92,.183),.107,.14,'rim')
            beam(point(a,-2.55,.14),point(a,9.85,.14),.158,.14,'nickel')
        for y,w,h,key in [(5.91,.23,.18,'edge'),(9.57,.45,.26,'cream'),(11.49,.23,.24,'rim')]:
            beam(point(0,y,.17),point(1,y,.17),w,h,key,'amber' if y==9.57 else None)
        # Closing return at the exterior corner. The step at the door is
        # covered by the vestibule, the back wall by the lower terrace.
        beam(point(0,-2.58,.07),point(0,BELT,.07),.335,.34,'stone1')
    # Capped ring above the mapped roof. A fan avoids triangulating the
    # recessed jambs as a single concave polygon.
    for i,c in enumerate(outline):
        deck([(0,0),c,outline[(i+1)%len(outline)]],BELT-.016,'brushed')
    for s in (-1,1):
        u=s*slot(BELT)
        a=37.25 if s<0 else 37.86
        wall(metal,(u,front(u)+.28),(a*s,front(a*s)+.28),BELT-.48,BELT,(0,0,1),'rim')
    # Stretch the jambs over the deeper main entrance. This is the centre
    # of the facade, not an additional building behind the post office.
    wall(metal,(-1.89,18.69),(4.93,18.67),9.62,BELT,(0,0,1),'stone1')
    for x,X in ((-1.89,-2.18),(4.93,5.27)):
        wall(metal,(x,18.67),(X,front(X)),9.62,BELT,(1 if x>0 else -1,0,0),'stone0')


def canopy():
    # The glazed canopy bows over the front walk. A short return on each
    # frame shades the door without putting supports across the pavement.
    def canopy_point(i,f,dh=0):
        t=(i-10)/10
        x=1.1+t*26.6
        z=front(x)-.24
        h=7.82+2.46*(1-t*t)
        return (x,h+dh-.16*f,lerp(z,20.5-3.1*t*t,f))
    for i in range(20):
        outer,inner=canopy_point(i,1),canopy_point(i,0)
        outer1,inner1=canopy_point(i+1,1),canopy_point(i+1,0)
        pane(glass,inner,inner1,outer1,outer,(0,1,0),'d22','dim')
        pane(metal,inner,outer,outer1,inner1,(0,-1,0),'nickel','amber')
        beam(outer,outer1,.16,.31,'rim')
        beam(canopy_point(i,.82,-.13),canopy_point(i+1,.82,-.13),.12,.09,'bar','led')
        beam(canopy_point(i,.46,.11),canopy_point(i+1,.46,.11),.16,.18,'shade')
        for t in (.09,.32,.7,.98):
            beam(canopy_point(i,t,.08),canopy_point(i+1,t,.08),.05,.063,'brushed')
    for i in range(21):
        beam(canopy_point(i,.005),canopy_point(i,1),.154,.255,'nickel',ends=True)
        if i%2==0:
            beam(canopy_point(i,.02,1.19),canopy_point(i,.92,.11),.059,.08,'edge')


def entrance():
    # Main vestibule, with a wider revolving door between two narrow side
    # doors. The three curved mullions sit in front of the glazed drum.
    cx,v=1.55,18.695
    metal.box(cx,3.705,18.873,9.19,1.44,.57,'brushed')
    wall(metal,(-2.97,19.18),(6.07,19.18),3.765,5.095,(0,0,1),'sign0')
    metal.box(cx,3.485,19.127,9.45,.24,1.70,'nickel')
    metal.box(cx,3.389,19.09,9.27,.091,1.74,'shade')
    for s in (-1,1):
        frame=cx+s*4.63
        for x in (frame,cx+s*1.752):
            metal.box(x,-.32,19.12,.24,3.79,1.48,'nickel')
        for i in (0,1):
            x=cx+s*(1.86+i*1.327)
            X=x+1.328*s
            wall(glass,(x,v+.147),(X,v+.147),-.15,3.404,(0,0,1),'turn'+str(i*2))
            metal.box(X,-.18,v+.151,.109,3.59,.111,'rim')
            for y in (.108,2.645,3.33):
                beam((x,y,v+.18),(X,y,v+.18),.115,.105,'brushed')
            a=x+.097*s if i else X-.137*s
            metal.box(a,.736,v+.283,.036,.813,.056,'bright')
        beam((cx+s*1.91,3.364,19.695),(cx+s*4.49,3.364,19.695),.12,.06,'bar','led')
    def ring(t,r):
        return cx+math.sin(t)*r,v+math.cos(t)*r
    for i in range(16):
        t,T=(i-8)*math.pi/16,(i-7)*math.pi/16
        a,b=ring(t,1.52),ring(T,1.52)
        normal=(math.sin(t+.098),0,math.cos(t+.098))
        key='turn'+str(1 if 5<=i<11 else (2 if i%3 else 0))
        wall(glass,a,b,-.17,2.988,normal,key)
        l,r=ring(t,1.656),ring(T,1.656)
        wall(metal,l,r,2.904,3.397,normal,'nickel')
        deck([(cx,v-.015),l,r],2.9,'pillar',-1,'amber')
        for y in (.09,2.884,3.366):
            beam((l[0],y,l[1]),(r[0],y,r[1]),.089,.076,'edge' if y<1 else 'rim')
        if i in (0,2,4,5,8,11,12,14):
            metal.box(a[0],-.1,a[1],.055,3.059,.067,'nickel')
    for j in (-1,1):
        for k in (0,1):
            u=cx+(.23+1.16*k)*j
            w=cx+(.89+1.11*k)*j
            beam((u,1.07,v+1.38-.85*k),(w,1.07,v+1.06-1.1*k),.06,.038,'rim')
    # Alternating deep and reflective panes under a curved canopy.
    for i in range(6):
        x=-1.58+1.054*i
        wall(glass,(x,18.751),(x+1.054,18.751),5.17,9.48,(0,0,1),
             'd'+str(25+i),'e'+str(13+i))
        beam((x,5.16,18.777),(x,9.48,18.777),.04,.047,'edge')
    beam((-1.71,9.5,18.821),(4.87,9.5,18.821),.114,.158,'brushed')
    for y in (5.66,7.14,8.64):
        beam((-1.66,y,18.803),(4.81,y,18.803),.056,.062,'edge')


def memorial():
    # Small bronze silhouette in the entrance square. The robe folds,
    # plinth and rolled letter are modelled by hand. No portrait texture.
    cx,cz=-10.49,23.67
    def cast(x,y,z,w,h,d,key):
        metal.box(cx+x,y,cz+z,w,h,d,key)
    cast(.74,.153,0,3.26,.04,1.68,'basalt')
    cast(.82,.166,0,3.05,.37,1.32,'granite')
    cast(0,.492,.004,1.08,1.063,1.031,'granite')
    cast(0,1.553,.004,1.134,.074,1.067,'stone0')
    cast(.04,.589,.533,.189,.837,.021,'bronze')
    cast(0,1.623,.015,.926,.076,.854,'basalt')
    for x in (1,1.87):
        pane(metal,(cx+x-.396,.57,cz+.64),(cx+x+.396,.57,cz+.64),
             (cx+x+.396,.852,cz-.081),(cx+x-.396,.852,cz-.081),
             (0,1,1),'pillar')
        wall(metal,(cx+x+.397,cz-.081),(cx+x-.397,cz-.081),.47,.85,
             (0,0,-1),'stone2')
        for s in (-1,1):
            x1=cx+x+s*.394
            metal.panel([(x1,.524,cz-.11),(x1,.85,cz-.11),(x1,.574,cz+.65)],(s,0,0),'granite')
    # Each ring = centre x, height above pedestal, centre z, lateral and
    # front radii. Lower hem uses alternating radii to catch the side light.
    def cast_rings(loops,n=10,pleat=False,key='copper'):
        def pt(k,i):
            x,y,z,w,d=loops[k]
            t=i*math.tau/n
            f=1-.152*(i%2) if pleat and k<4 else 1
            return cx+x+math.sin(t)*w*f,1.687+y,cz+z+math.cos(t)*d*f
        for k in range(len(loops)-1):
            for i in range(n):
                t=(i+.5)*math.tau/n
                mat='bronze' if pleat and i%2 else key
                pane(metal,pt(k,i),pt(k,i+1),pt(k+1,i+1),pt(k+1,i),
                     (math.sin(t),0,math.cos(t)),mat)
        for k,m in ((0,-1),(-1,1)):
            centre=(cx+loops[k][0],1.687+loops[k][1],cz+loops[k][2])
            for i in range(n):
                metal.panel([centre,pt(k,i),pt(k,i+1)],(0,m,0),key)
    for s in (-1,1):
        cast_rings([(s*.149,0,.074,.091,.174),(s*.149,.102,.075,.089,.15),
                    (s*.137,.257,.015,.075,.089)],8,key='bronzeFold')
    cast_rings([(0,.173,0,.377,.307),(-.01,.216,0,.39,.316),(.013,.55,0,.319,.25),
                (.019,.96,0,.261,.226),(.021,1.05,.03,.218,.157),(.02,1.298,0,.292,.191),
                (0,1.451,0,.258,.132),(0,1.525,.003,.142,.114)],16,True)
    cast_rings([(0,1.48,.03,.083,.084),(0,1.56,.061,.098,.101),(.01,1.635,.047,.135,.136),
                (.01,1.77,.008,.121,.111)],12,key='bronzeEdge')
    cast_rings([(.01,1.737,.011,.155,.156),(.01,1.785,0,.152,.146),
                (.01,1.846,.002,.104,.112),(.01,1.879,-.002,.06,.084)],10,key='bronzeFold')
    for s in (-1,1):
        u=s*.255
        lift=.29 if s<0 else 0
        cast_rings([(u,.836+lift,.095,.092,.094),(s*.34,.93+lift,.1,.119,.157),
                    (s*.31,1.251+lift*.5,.066,.121,.157),(u,1.424,.001,.09,.088)],10)
        beam((cx+s*.085,3.16,cz+.111),(cx-s*.116,2.91,cz+.19),.034,.029,'bronzeEdge')
    cast_rings([(-.307,1.224,.129,.072,.068),(-.281,1.36,.265,.086,.088),
                (-.298,1.467,.274,.059,.072)],8,key='bronzeEdge')
    beam((cx-.154,2.802,cz+.287),(cx-.464,3.286,cz+.284),.084,.091,'brassTrim',ends=True)

def forecourt():
    # Rounded steel posting box north of the glazed door. The mapped point
    # is on the edge of the curtain, so put the slot on the open side.
    x,z=-12.01,16.36
    def part(dx,y,dz,w,h,d,k):
        metal.box(x+dx,y,z+dz,w,h,d,k)
    part(0,-.103,0,.744,.244,.65,'pillar')
    part(0,.141,0,.392,.221,.387,'rust')
    part(0,.36,0,.584,.917,.454,'red')
    part(0,.368,.233,.491,.78,.025,'box')
    part(0,.433,.25,.4,.022,.019,'rust')
    part(.12,.846,.256,.126,.102,.013,'cream')
    part(-.029,1.17,.262,.402,.084,.061,'seal')
    part(-.029,1.24,.292,.47,.037,.162,'red')
    part(-.029,1.139,.263,.438,.034,.09,'rust')
    part(-.075,.971,.25,.173,.024,.018,'cream')
    part(-.075,1.023,.257,.173,.022,.019,'cream')
    for i in range(10):
        def arch(q,a):
            t=q*math.pi/10
            return (x+.292*math.cos(t),1.272+.213*math.sin(t),z+a*.228)
        pane(metal,arch(i,-1),arch(i+1,-1),arch(i+1,1),arch(i,1),
             (math.cos((i+.5)*math.pi/10),1,0),'box' if i<7 else 'red')
        for s in (-1,1):
            metal.panel([(x,1.272,z+s*.228),arch(i,s),arch(i+1,s)],(0,0,s),'red')
    # Keep the central span clear between the two rails. They flank the
    # entrance, ending before the public path. No floor across the approach.
    for u in (-3.305,6.405):
        metal.box(u,-.112,23.36,.229,.298,7.34,'stone2')
        for i in range(5):
            v=19.76+i*1.79
            metal.box(u,.184,v,.078,.935,.078,'nickel',ends=False)
        for h in (.406,.62,.84,1.13):
            beam((u,h,19.73),(u,h,26.965),.064,.069,'bar',ends=True)
    # The west-facing planting bed and a low plinth at the bottom of
    # the openwork metal column. Shapes and landscaping are simplified.
    metal.box(-9.73,-.235,23.63,4.32,.348,2.97,'stone0')
    metal.box(-9.73,.114,23.63,4.09,.08,2.73,'olive')
    for j in range(2):
        v=22.46+j*2.34
        for i in range(10):
            t=-11.53+i*.398
            h=.15+math.sin(i*1.552+j)*.067
            key='olive' if (i+2*j)%4 else 'jade'
            for side in (-1,1):
                l=(t-.245,.135,v+.22*side)
                r=(t+.242,.135,v+.22*side)
                pane(metal,l,r,(t+.154,h+.196,v),(t-.129,h+.194,v),(0,1,side),key)
    metal.box(-5.711,-.102,23.93,2.841,.62,2.481,'stone2')
    metal.box(-5.711,.52,23.93,2.72,.166,2.38,'basalt')
    # A broken circular silhouette, seen as dark steel against the sky.
    # Alternate openings in the two curved leaves to keep daylight through.
    cx,cz=-5.711,23.93
    for j in range(2):
        for i in range(10):
            def edge(t,h,r):
                a=(t/10-.5)*2.314+j*math.pi+h*.195
                return (cx+math.sin(a)*r,h,cz+math.cos(a)*r)
            a=(i/10-.45)*2.314+j*math.pi+.76
            n=(math.sin(a),0,math.cos(a))
            def section(lo,hi):
                for r,s in [(1.056,1),(.99,-1)]:
                    pane(metal,edge(i,lo,r),edge(i+1,lo,r),edge(i+1,hi,r),edge(i,hi,r),
                         tuple(q*s for q in n),'seal' if i%5 else 'pillar')
            if i in (3,4,6):
                section(.68,2.1)
                section(2.81,4.18)
                section(4.86,5.46)
            else:
                section(.68,3.13)
                section(3.13,5.46)
            for hi in (1.26,5.47):
                beam(edge(i,hi,1.026),edge(i+1,hi,1.026),.093,.067,'edge')


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        tex=Path(temp)/'seoul-post.png'
        palette().save(tex)
        image=bpy.data.images.load(str(tex))
        wing(-1)
        wing(1)
        link()
        plinth()
        canopy()
        entrance()
        forecourt()
        memorial()
        for layer in (metal,glass):
            print(layer.name,len(layer.faces),'faces')
            layer.build(image)
            mesh=bpy.data.objects[layer.name].data
            mesh.materials[0]['receiveShadow']=True
        raw=Path(temp)/'seoul-post.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False,export_extras=True)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-cc','-ke','-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/seoul-post-tower.glb')
