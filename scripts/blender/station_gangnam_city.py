"""North end of Gangnam Station. See station_facades.md for data and estimates."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import os
import sys

from PIL import ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import UP, beam, direction, panel, region, gradient
from station_gangnam_crossing import Wall, awning, glass, lobby_doors, title, walls
from station_gangnam_north import BACKING, artwork, lantern, lintel, north_block, shutters
from station_gangnam_south import shop_level

LABELS = {321:'우신빌딩', 318:'규정빌딩', 257:'창림빌딩',
          256:'역삼빌딩', 255:'씨티빌딩', 254:'진우빌딩'}

PANES = {
    321: ((43,63,74),(126,162,172),3,8,1),
    318: ((22,44,45),(104,136,140),4,11,1),
    257: ((45,85,89),(157,183,181),4,16,1),
    256: ((78,99,124),(162,193,200),3,17,2),
    255: ((24,41,64),(68,96,129),7,8,1),
    254: ((53,84,77),(111,147,140),5,9,1),
}


def finish(tex):
    artwork(tex,'river',513,641,210,60,1)
    artwork(tex,'jade',867,2,154,65,1)
    d = ImageDraw.Draw(tex)
    # A warm ochre pattern of folded metal cassettes.
    for i in range(16):
        for j in range(18):
            x,y = 728+i*9,640+j*7
            d.polygon([(x,y),(x+9,y),(x+9,y+7)],fill=(191,127,44))
            d.polygon([(x,y),(x,y+7),(x+9,y+7)],fill=(228,169,74))
    region('honey',728,640,144,126,.4)
    # Original posters in the foyer lightboxes.
    font = ImageFont.truetype(os.getenv('STATION_FONT','NotoSansKR-VF.ttf'),15)
    for i,t in enumerate(('여름의 끝','서울의 밤')):
        x = 868+i*78
        gradient(d,(x,140,x+73,305),*((((41,113,156),(234,212,153)),
                                       ((26,25,58),(220,113,74)))[i]))
        d.ellipse((x+25,186,x+62,223),fill=(245,222,176))
        rng = Random(255+i)
        for j in range(19):
            u = x+j*4
            y = 218+rng.randrange(31)
            d.rectangle((u,y,u+3,305),fill=(30,51,74) if not i else (61,42,53))
            for k in range(3):
                v = y+4+4*k
                d.line((u+1,v,u+2,v),fill=(254,168,91))
        d.text((x+37,161),t,font=font,fill='white',anchor='mm')
        for j in range(4):
            d.line((x+12+j*4,277+j*3,x+61-j*4,277+j*3),fill='#b6bcc3')
        region('poster'+str(i),x,140,74,166,1)


def bend(b,p,y,h,parts,key):
    """Follow a measured length around tangent quarter circles, at constant pixel pitch.

    Each part is (arc length, signed change of tangent, number of supporting
    ribs). The UV seam runs along the cabinet edge behind the display.
    """
    length = sum(part[0] for part in parts)
    runs = [(0.,0.,0.,0.)]  # travelled, local u, local v, angle
    for span,angle,count in parts:
        start,x,v,phi = runs[-1]
        for j in range(1,count+1):
            t = j/count
            a = phi+angle*t
            if angle:
                r = span/angle
                u,z = x+r*(sin(a)-sin(phi)),v+r*(cos(a)-cos(phi))
            else:
                u,z = x+cos(a)*span*t,v-sin(a)*span*t
            runs.append((start+span*t,u,z,a))
    for j,(r,s) in enumerate(zip(runs,runs[1:])):
        def pt(k,level,depth=0):
            _,x,z,phi = k
            return p(x+sin(phi)*depth,y+level,z+cos(phi)*depth)
        norm = direction(lambda u,l,v: pt(r,l,v))
        u,v = r[0]/length,s[0]/length
        uv = [(u,0),(v,0),(v,1),(u,1)]
        b.extra[0].panel([pt(r,0),pt(s,0),pt(s,h),pt(r,h)],norm,key+'0',uv,key+'1')
        b.trim.panel([pt(r,-.154,-.062),pt(s,-.154,-.062),
                      pt(s,h+.154,-.062),pt(r,h+.154,-.062)],norm,'dark')
        b.trim.panel([pt(r,-.154,-.64),pt(s,-.154,-.64),
                      pt(s,h+.154,-.64),pt(r,h+.154,-.64)],-norm,'grille')
        for lo,up in [(-.155,-1),(h+.155,1)]:
            b.trim.panel([pt(r,lo,-.062),pt(s,lo,-.062),pt(s,lo,-.645),pt(r,lo,-.645)],
                         (0,up,0),'coal')
        if j in (0,len(runs)-2):
            k = r if not j else s
            b.trim.panel([pt(k,-.155,-.65),pt(k,-.155),pt(k,h+.155),pt(k,h+.155,-.65)],
                         direction(lambda u,l,v: p(v*(-1 if not j else 1)*cos(k[3]),l,
                                                   v*(1 if not j else -1)*sin(k[3]))),'steel')


def roof_screen(b,w,top):
    p = w.p
    r = 1.66
    half = 8
    side = (28-2*half-pi*r)*.5
    # Start at the back of the short north face. First straight segment
    # points west, then the long front faces Gangnam-daero.
    def place(x,y,z):
        return p(-half-r-z,y,x-side-r-.6)
    bend(b,place,top+.95,8,[(side,0,2),(pi*r/2,pi/2,12),
                            (2*half,0,8),(pi*r/2,pi/2,12),(side,0,2)],'river')
    # Cross-braced service galleries, not a hollow sign floating at roof height.
    for j in range(-4,5):
        x = j*2.
        b.trim.box(x,top,-1.53,.174,9.09,.48,'steel',p)
        if j<4:
            for k in range(2):
                beam(b.trim,p,x,top+1+k*3.83,x+2,top+4.8+k*3.83,-1.65,.083,.13,'zinc')
        if j in (-4,4):
            for a in (-5.42,-3.17):
                b.trim.box(x*1.114,top,a,.159,8.98,.19,'steel',p)
    for h in (top+.7,top+4.91,top+8.32):
        b.trim.box(0,h,-1.92,17.89,.108,1.55,'zinc',p)
        b.trim.box(0,h+.65,-2.61,17.89,.086,.091,'nickel',p)
        for j in range(-4,5):
            b.trim.box(j*2,h,-2.61,.068,.669,.068,'steel',p)
        for side in (-1,1):
            b.trim.box(side*8.56,h,-3.43,1.06,.114,4.58,'steel',p)


def wooshin(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.07
        if i!=4:
            w.face(b.stone,'basalt',lo,top,.183)
            if w.w>2:
                shutters(b,w,321,lo,top-.38,3,.41,'steel')
            continue
        w.face(b.glass,321,lo,top-.71,.193,-321)
        w.shelf(b.trim,'basalt',top-.74,.8,.461)
        for x in (-4.97,4.97):
            b.trim.box(x,w.ground,.206,.732,top-w.ground,.53,'coal',p,wall=True)
        panel(b.trim,p,-4.46,1.07,lo,lo+6.23,.34,'honey')
        for j in range(6):
            b.trim.box(1.12+j*.13,lo+j*1.04,.274,.166,1.043,.214,'titanium',p,wall=True)
        for j in range(3):
            b.trim.box(0,lo+j*3.11,.294,9.35,.183,.289,'coal',p,wall=True)
        title(b,p,321,lo+7.16,.79,.479,labels=LABELS)
        lobby_doors(b,w,2)
        lintel(b,w,lo-.19,6.04,'basalt',1.17)


def gyujeong(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.43
        w.face(b.stone,'ivory',lo,top,BACKING)
        if i!=4:
            if w.w>6:
                shutters(b,w,318,lo,top-.35,4,.42,'pewter')
            continue
        base = top-4.47
        # Two recessed dark-glass bays split by a tall pale wall.
        for side in (-1,1):
            x = 6.7*side
            for j in range(3):
                y = lo+(base-lo)*j/3
                panel(b.glass,p,x-3.45,x+3.45,y,y+2.807,.252,318,-318,
                      [(0,.25*j),(.59,.25*j),(.59,.25*j+.237),(0,.25*j+.237)])
                for k in range(5):
                    b.trim.box(x+(k-2)*1.341,y,.314,.096,2.81,.142,'coal',p,wall=True)
                b.stone.box(x,y-.27,.327,7.187,.372,.36,'ivory',p,wall=True)
            for u in (3.19,10.03):
                b.stone.box(u*side,w.ground,.235,.52,base-w.ground,.549,'ivory',p,wall=True)
        for j in range(6):
            x = (j-2.5)*3.11
            panel(b.glass,p,x-1.54,x+1.54,base+1.17,base+2.88,.281,318,-318,
                  [(0,0),(.29,0),(.29,.25),(0,.25)])
        for y in (base+1.15,base+2.91,top-.16):
            w.shelf(b.trim,'steel',y,.111,.334)
        title(b,p,318,top-1.33,.86,.417,-6.67,LABELS)
        lobby_doors(b,w,1)
        lintel(b,w,lo-.22,4.32,'nickel')
        roof_screen(b,w,top)


def changnim(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.05
        base = lo+3.77
        if w.w<3:
            w.face(b.stone,'cedar',lo,top,.223)
            continue
        shop_level(b,w,lo,base,max(4,round(w.w/2.38)),'nickel',1)
        w.shelf(b.trim,'coal',base-.36,.47,.727)
        glass(b,w,257,base,top-.57,band='nickel',thick=.148,extent=.298)
        w.shelf(b.trim,'steel',top-.6,.637,.533)
        bays = 12 if i in (1,4) else 5
        for k in range(bays):
            x = w.w*((k+.5)/bays-.5)
            if not (i==1 and 3<=k<9):
                b.stone.box(x,base,.284,w.w/bays*.543,top-.41-base,.374,'sand',p,wall=True)
            else:
                b.trim.box(x,base,.317,.154,top-.5-base,.219,'nickel',p,wall=True)
            b.trim.box(x-w.w/bays*.246,base,.491,.09,top-.41-base,.059,'cedar',p,wall=True)
        if i==1:
            for x in (-15.82,-8.42,-3.81,3.81,8.42,15.82):
                b.stone.box(x,w.ground,.196,.628,base-w.ground,.528,'limestone',p,wall=True)
            lobby_doors(b,w,3)
            lintel(b,w,lo-.137,7.71,'titanium',1.61)
            title(b,p,257,base+.65,1.03,.462,labels=LABELS)
            for j in range(4):
                lantern(b,p,-6+j*4,top-.48,.75,.146,.632)


def yeoksam(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+3.94
        if i!=8:
            w.face(b.stone,'ivory',lo,top,BACKING)
            if w.w>6:
                shutters(b,w,256,lo,top-.6,3,.4,'pewter')
            continue
        shop_level(b,w,lo,top-.83,16,'steel',3)
        for k in range(5):
            x = (k-2)*5.66
            for j in (-1,1):
                b.stone.box(x+j*2.693,w.ground,.197,.263,
                            top-w.ground,.592,'pewter',p,wall=True)
            lintel(b, Wall(lambda u,h,v=0:p(u+x,h,v),5.52,0,0,w.ground),lo-.18,5.23,'steel',1.14)
        b.trim.box(0,top-1.334,.224,w.w,1.346,.56,'ivory',p,wall=True)
        lobby_doors(b,w,2)
        title(b,p,256,top-1.211,.939,.654,labels=LABELS)


def city(b,site):
    top = site['top']
    # Deep blue curved glass, paired stone piers and the long return of
    # the cinema marquee. This edge looks directly down Gangnam-daero.
    base,cap = 12.29,top-1.44
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.21
        if i not in (11,15,19):
            w.face(b.stone,'titanium',lo,base,.234)
            w.face(b.glass,255,base,cap,.196,-255,a=.62,b=.71)
            w.face(b.stone,'coal',cap,top,.272)
            for k in range(7):
                y = base+(cap-base)*k/7
                w.face(b.trim,'titanium',y,y+.37,.28)
            continue
        shop_level(b,w,lo,base,round(w.w/1.601),'steel',2)
        shutters(b,w,255,base,cap,7,.098,'titanium',.066,.287)
        w.fins(b.trim,'coal',base,cap,round(w.w/1.623),.079,.092)
        w.shelf(b.trim,'coal',cap,top-cap,.318)
        w.shelf(b.trim,'nickel',top-.129,.167,.364)
        if i==15:
            for x in (-2.06,2.06):
                b.stone.box(x,lo,.311,3.479,cap-lo,.399,'titanium',p,wall=True)
                for j in range(1,14):
                    b.trim.box(x,lo+(cap-lo)*j/14,.509,3.46,.034,.051,'steel',p,wall=True)
            for j in (-1,1):
                b.trim.box(.464*j,base,.319,.125,cap-base,.31,'nickel',p,wall=True)
            # Original two lightboxes below the continuous LED ribbon.
            for j in range(2):
                x = (j-.5)*4.385
                b.trim.box(x,6.61,.528,4.463,8.62,.586,'titanium',p,wall=True)
                panel(b.lamp,p,x-2,x+2,6.879,14.99,.853,'poster'+str(j))
            title(b,p,255,4.63,1.16,.67,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo-.282,6.308,'coal',1.943)
            r = 2.53
            first = 15.34
            bend(b,lambda u,h,v=0:p(u-7.09,h,v+1.663),16.53,8.6,
                 [(first,0,7),(r*pi/2,pi/2,16),(24.4-first-r*pi/2,0,3)],'jade')
            # Steel rails transfer the load across the gap behind the video wall.
            for h in (16.92,20.71,24.73):
                b.trim.box(.36,h,.57,15.55,.198,1.057,'coal',p,wall=True)
                b.trim.box(9.63,h,-2.713,.974,.202,5.687,'coal',p)
        if i==11:
            for j in range(4):
                x = 6.53-j*4
                b.trim.box(x,5.27,.282,3.96,9.878,.537,'basalt',p,wall=True)
                panel(b.lamp,p,x-1.865,x+1.865,5.464,14.97,.581,'poster'+str((1+j)%2))
            for j in range(2):
                b.trim.box(-7-j*1.453,base,.336,1.061,cap-base,.41,'titanium',p,wall=True)
            side = Wall(lambda u,h,v=0:p(u+5.83,h,v),5,0,0,w.ground)
            lobby_doors(b,side,2)
            lintel(b,side,lo-.05,6.98,'steel',1.398)
    # The two radial fan cases visible over the parapet sit beside the plant.
    for z in (-49.97,-42.18):
        for j in range(24):
            a,e = [pi*(j+i)/12 for i in (0,1)]
            def q(angle,level,r):
                return (-1.83+r*cos(angle),top+level,z+r*sin(angle))
            b.stone.panel([q(a,0,2.19),q(e,0,2.19),q(e,2.34,1.58),q(a,2.34,1.58)],
                          (cos(a),.32,sin(a)),'aluminium')
            b.trim.panel([q(a,2.34,1.58),q(e,2.34,1.58),q(e,2.34,1.33),q(a,2.34,1.33)],
                         UP,'steel')
            uv = [(.5+cos(t)*.5,.5+sin(t)*.5) for t in (a,e)]
            b.trim.panel([q(a,2.297,1.4),q(e,2.297,1.4),q(0,2.297,0)],
                         UP,'axial',uv+[(.5,.5)])


def jinwoo(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.17
        if w.w<4:
            w.face(b.stone,'steel',lo,top,.32)
            continue
        glass(b,w,254,lo,top-.67,band='sand',thick=.214,extent=.363)
        w.shelf(b.trim,'basalt',top-.692,.72,.541)
        bays = max(2,round(w.w/1.518))
        w.fins(b.trim,'titanium',lo,top-.39,bays,.143,.293,True)
        for k in range(bays):
            x = w.w*((k+.5)/bays-.5)
            for j in range(5):
                y = lo+(top-.67-lo)*j/5
                if (k-j)%4==0:
                    b.trim.box(x-.322,y,.306,.753,1.66,.306,'titanium',p,wall=True)
            b.trim.box(x-.738,lo,.492,.092,top-.551-lo,.133,'sand',p,wall=True)
        if i==8:
            title(b,p,254,lo+.49,.97,.63,labels=LABELS)
            lobby_doors(b,w,2)
            awning(b,w,5.94,1.43,'nickel')


if __name__ == '__main__':
    north_block('city',PANES,LABELS,{
        321:wooshin,318:gyujeong,257:changnim,256:yeoksam,255:city,254:jinwoo,
    },finish,True)
