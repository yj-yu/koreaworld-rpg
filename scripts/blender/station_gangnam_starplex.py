"""North end of Gangnam Station. See station_facades.md for data and estimates."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import os
import sys

from PIL import ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import UP, beam, direction, panel, region, gradient, mix
from station_gangnam_crossing import awning, glass, lobby_doors, office_grid, screen, title, walls
from station_gangnam_north import BACKING, lantern, lintel, north_block, shutters
from station_gangnam_south import shop_level
from station_storeys import room_front

LABELS = {252:'만이빌딩', 251:'에이비씨마트빌딩', 250:'점프밀라노',
          249:'스타플렉스', 248:'흥국화재빌딩'}

PANES = {
    252: ((42,70,87),(122,146,150),7,13,1),
    251: ((68,96,118),(158,180,196),5,9,1),
    250: ((19,52,83),(85,149,175),6,14,1),
    249: ((47,85,89),(121,168,168),9,19,1),
    248: ((56,79,98),(117,143,166),6,19,1),
}


def finish(tex):
    d = ImageDraw.Draw(tex)
    # Night and dawn above the mountains. Each key shares a single texture
    # with the rest of the street, no video streams or extra image requests.
    for k in range(2):
        x,y = 724,2+151*k
        blue = [(23,27,77),(3,76,94)][k]
        rose = [(241,96,100),(254,191,97)][k]
        gradient(d,(x,y,x+297,y+144),blue,rose)
        rng = Random(140+k)
        for _ in range(82):
            u,v = x+rng.randrange(296),y+rng.randrange(73)
            d.point((u,v),'#ffd4b2')
        cx = x+204-k*100
        d.ellipse((cx-36,y+29,cx+36,y+101),fill='#fff4cc')
        for j in range(5):
            ridge = [(x+i,y+66+12*j+11*sin(.046*i+j)+4*cos(i*.154-j))
                     for i in range(298)]
            d.polygon(ridge+[(x+297,y+144),(x,y+144)],mix(rose,blue,.32+j*.166))
        for j in range(82):
            u,v = x+rng.randrange(294),y+rng.randrange(106,143)
            d.line((u,v,u+rng.randrange(1,4),v),'#ffd9a9')
        for j in range(9):
            u,v = x+45+13*j,y+31+14*cos(.53*j)
            d.line([(u-4,v-2),(u,v),(u+4,v-2)],'#fcdbb6',1)
        region('river'+str(k),x,y,298,145,1)
        # The portrait board is a pair of original late-evening concert
        # posters. Large highlights read all the way from the crosswalk.
        x,y = 723,308+165*k
        base,accent = [((33,17,71),(244,128,204)),((13,47,67),(111,227,219))][k]
        gradient(d,(x,y,x+139,y+158),base,mix(base,accent,.32))
        for i in range(64):
            r = i/64
            a = i*.038+1.3*k
            d.line([(x+68+int(55*cos(2*pi*t/80+a)+9*sin(10*pi*t/80)),
                     y+79+int(55*sin(2*pi*t/80)+12*cos(4*pi*t/80+a)))
                    for t in range(81)],mix(accent,base,r))
        d.ellipse((x+45,y+55,x+93,y+103),accent)
        for i in range(22):
            u = x+19+i*4.75
            h = 18.3+14*sin(i*.9+k)
            d.line((u,y+79-h,u,y+79+h),base if 6<i<15 else accent,2)
        region('fold'+str(k),x,y,140,159,1.5)
    # A narrow backlit filmstrip on the lower level.
    for i in range(5):
        x,y = 513+i*72,641
        u = [(39,90,133),(23,29,57),(63,39,38),(30,86,75),(94,39,73)][i]
        gradient(d,(x,y,x+67,y+123),u,(221,149,86))
        d.ellipse((x+14,y+18,x+54,y+58),fill='#fde7bb')
        for j in range(13):
            a = x+j*5
            d.rectangle((a,y+59+int(11*sin(j+i)),a+5,y+123),u)
        f = ImageFont.truetype(os.getenv('STATION_FONT','NotoSansKR-VF.ttf'),13)
        d.text((x+34,y+84),['새벽별','다시 봄','노을','서울숲','달빛'][i],font=f,anchor='mm',fill='white')
        d.line((x+18,y+103,x+51,y+103),fill='#ecbd8a')
        region('film'+str(i),x,y,68,124,1)


def starplex(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.28
        if i==1:
            # The billboard, narrow slots and the glazed vertical strip sit
            # on the long street wall. The diagonal return carries no title.
            w.face(b.stone,'ivory',lo,top,BACKING)
            shop_level(b,w,lo,lo+5.19,23,'steel',1)
            w.shelf(b.stone,'ivory',lo+4.88,1.384,.467)
            glass_base = lo+6.21
            panel(b.glass,p,-18.63,17.5,glass_base,glass_base+5.42,.27,249,-249,
                  [(0,0),(1,0),(1,.124),(0,.124)])
            for k in range(23):
                x = -18.63+36.13*k/22
                b.trim.box(x,glass_base,.29,.077,5.46,.196,'steel',p,wall=True)
            for x,y,span in ((-11.4,glass_base,14.59),(5.98,glass_base-1.08,20.39)):
                b.trim.box(x,y-.68,.448,span,.732,1.151,'coal',p,wall=True)
                b.lamp.box(x,y-.696,.956,span-.237,.045,.08,'lamp',p,wall=True)
            for j,(x,y,span) in enumerate([(-14,21.3,9.24),(-11,30.41,13.93),
                                        (3.1,35.37,23.76),(-6.6,41.12,18.45),(-12.14,47.2,9.12)]):
                b.trim.box(x,y,.257,span,.567,.112,'nickel',p,wall=True)
                panel(b.glass,p,x-span/2+.12,x+span/2-.12,y+.054,y+.486,.331,249,-249,
                      [(0,.169),(.44,.169),(.44,.202),(0,.202)])
            panel(b.glass,p,14.01,18.18,glass_base,top-.75,.289,249,-249)
            for j in range(25):
                b.trim.box(16.14,glass_base+2.147*j,.301,4.42,.085,.17,'zinc',p,wall=True)
            for x in (-19.6,20.13):
                b.stone.box(x,lo,.327,3.354,top-lo,.57,'ivory',p,wall=True)
            for j in range(16):
                b.trim.box(0,top-.67-j*3.05,.211,32.01,.046,.029,'pewter',p,wall=True)
            # 25 by 12 m illuminated area with a raised dark surround.
            b.trim.box(.33,17.29,.362,26.22,13.14,.529,'coal',p,wall=True)
            screen(b,lambda x,y,v=0:p(x+.33,y,v+.183),25,17.83,12,0,'river')
            for j in range(2):
                b.stone.box(j*30.61-15.8,top-17.22,.257,.56,17.22,.45,'aluminium',p,wall=True)
            panel(b.glass,p,-15.35,14.34,top-13.42,top-4.86,.25,249,-249,
                  [(0,.39),(1,.39),(1,.62),(0,.62)])
            for j in range(18):
                b.trim.box(-15.31+j*1.743,top-13.42,.296,.077,8.6,.16,'steel',p,wall=True)
            for j in range(2):
                b.stone.box(-.4,top-12.81+j*4.22,.314,30.12,.57,.305,'ivory',p,wall=True)
            w.shelf(b.trim,'aluminium',top-.418,.468,.55)
            title(b,p,249,lo+4.98,1.07,.612,labels=LABELS)
            lobby_doors(b,w,3)
            lintel(b,w,lo-.03,8.67,'steel',1.75)
            for k in range(5):
                x = 5.13+k*1.49
                b.trim.box(x,lo+.42,.322,1.459,3.15,.308,'coal',p,wall=True)
                panel(b.lamp,p,x-.658,x+.658,lo+.526,lo+3.469,.491,'film'+str(k))
        else:
            w.face(b.stone,'cream',lo,top,BACKING)
            if w.w<4:
                continue
            for j in range(1,18):
                y = lo+(top-lo)*j/18
                w.face(b.trim,'pewter',y,y+.058,.229)
            # Sealed cinema walls between slim service glazing and the office floors.
            for u in (-.37,.37):
                x = u*w.w
                panel(b.glass,p,x-1.391,x+1.391,lo,top-.947,.242,249,-249,[(0,0),(.11,0),(.11,1),(0,1)])
                b.trim.box(x-1.38,lo,.259,.128,top-.88-lo,.143,'steel',p,wall=True)
            b.trim.box(0,top-7.3,.231,w.w*.55,3.43,.327,'grille',p,wall=True)
            shop_level(b,w,lo,lo+6.34,round(w.w/1.98),'steel',1)
            w.shelf(b.trim,'aluminium',top-.37,.401,.352)


def jump(b,site):
    top = site['top']
    cap = top-1.43
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.26
        base = 14.63
        if i in (9,10,11,12,13,14):
            w.face(b.stone,'pewter',lo,base,BACKING)
            w.face(b.glass,250,base,cap,.206,-250,a=0,b=min(1,w.w/19.1))
            w.shelf(b.trim,'red',cap,1.462,.639)
            w.shelf(b.trim,'steel',cap-.221,.234,.376)
            for j in range(6):
                y = base+(cap-base)*j/6
                w.shelf(b.trim,'steel',y,.092,.291)
                if j in (2,4):
                    w.shelf(b.trim,'red',y+.166,.211,.366)
            if w.w>5:
                w.fins(b.trim,'nickel',base,cap,round(w.w/1.504),.069,.082)
                shop_level(b,w,lo,8.51,round(w.w/1.7),'steel',1)
                for j in range(7):
                    x = w.w*(j/6-.5)
                    b.trim.box(x,8.55,.24,.055,6.06,.091,'steel',p,wall=True)
                for j in range(3):
                    b.trim.box(0,8.55+2*j,.24,w.w,.05,.086,'steel',p,wall=True)
            if i==14:
                # The narrow return on the right projects beyond the main shop.
                # Two vertical slots and the portrait display cover its joint.
                b.stone.box(10.33,lo,.794,8.09,top-lo,1.694,'ivory',p,wall=True)
                for x in (8.11,11.732):
                    panel(b.glass,p,x-.84,x+.84,lo,cap,1.679,250,-250,
                          [(0,0),(.106,0),(.106,1),(0,1)])
                    for j in range(10):
                        b.trim.box(x,lo+(cap-lo)*j/10,1.712,1.7,.084,.129,'nickel',p,wall=True)
                b.stone.box(10.27,cap-.49,.762,8.79,1.333,2.071,'red',p,wall=True)
                b.trim.box(10.22,13.91,1.623,11.64,20.47,.625,'coal',p,wall=True)
                screen(b,lambda u,y,v=0:p(u+10.22,y,v+1.389),11.2,14.12,20,.272,'fold')
                # All low trim returns to a solid wall behind the canopy.
                b.trim.box(0,lo-.121,.774,13.67,.354,1.81,'coal',p,wall=True)
                title(b,p,250,lo+.88,1.28,.493,labels=LABELS)
                lobby_doors(b,w,3)
                for x in (-5.902,5.902):
                    lantern(b,p,x,w.ground+.72,.192,2.822,.29,4)
                for x in (6.69,10.04,13.47):
                    b.stone.box(x,w.ground,.779,.648,lo-w.ground,1.821,'ivory',p,wall=True)
        else:
            w.face(b.stone,'pewter',lo,top,BACKING)
            if w.w>4:
                shutters(b,w,250,lo,cap,9,.51,'pewter')
                w.fins(b.trim,'zinc',lo,cap,round(w.w/2.18),.116,.179,True)
            w.shelf(b.trim,'red',cap,1.46,.402)


def abc(b,site):
    top = site['top']
    for i,w in walls(site):
        lo,p = w.ground+4.11,w.p
        if i!=2:
            w.face(b.stone,'cream',lo,top,BACKING)
            if w.w>7:
                shutters(b,w,251,lo,top-.9,7,.45,'ash')
            continue
        shop_level(b,w,lo,12.37,6,'steel')
        b.trim.box(0,lo,.352,w.w,5.44,.591,'basalt',p,wall=True)
        glass(b,w,251,12.31,top-.81,band='ash',thick=.734,extent=.33)
        w.fins(b.trim,'steel',12.22,top-.61,8,.124,.242)
        for side in (-1,1):
            b.stone.box(side*4.79,lo,.27,1.382,top-lo,.689,'pewter',p,wall=True)
        w.shelf(b.trim,'pewter',top-.986,.997,.546)
        title(b,p,251,lo+2.78,.991,.741,labels=LABELS)
        lobby_doors(b,w,2)
        lintel(b,w,lo,7.62,'coal',1.73)


def mani(b,site):
    top = site['top']
    for i,w in walls(site):
        lo,p = w.ground+4.17,w.p
        if w.w<6:
            w.face(b.stone,'cream',lo,top,.195)
            continue
        base = 12.13
        shop_level(b,w,lo,base,round(w.w/1.74),'zinc')
        shutters(b,w,252,base,top-.55,7,.34,'sand',.084,.385)
        w.shelf(b.stone,'sand',top-.6,.665,.497)
        w.fins(b.trim,'zinc',base,top-.4,round(w.w/1.755),.066,.105)
        if i in (3,4):
            for side in (-1,1):
                x = side*(w.w/2-.886)
                b.stone.box(x,lo,.319,1.77,top-lo,.47,'sand',p,wall=True)
                b.trim.box(x,lo,.587,.145,top-lo,.144,'titanium',p,wall=True)
        if i==4:
            b.stone.box(-5.59,base,.481,2.11,top-base,.752,'pewter',p,wall=True)
            for j in range(7):
                panel(b.glass,p,-6.39,-4.82,base+1+j*4.34,base+4+j*4.34,.898,252,-252,
                      [(0,0),(.16,0),(.16,.125),(0,.125)])
            w.shelf(b.trim,'basalt',lo-.08,.471,.836)
            title(b,p,252,lo+.54,1.17,.483,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo-.4,7.11,'titanium',1.39)


def heungkuk(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.13
        if w.w<3.91:
            w.face(b.stone,'limestone',lo,top,.254)
            continue
        base = lo+4.04
        shop_level(b,w,lo,base,round(w.w/2),'nickel',1)
        w.face(b.stone,'ivory',base,top,.184)
        n = max(1,round(w.w/2.676))
        office_grid(b,w,-w.w*.483,w.w*.483,base+.48,top-.971,n,6,248,.364,'limestone')
        w.shelf(b.trim,'pewter',top-.71,.738,.472)
        if i==13:
            for x in (-16.31,-8.11,8.11,16.31):
                b.stone.box(x,lo,.352,.735,top-lo,.539,'cream',p,wall=True)
            lobby_doors(b,w,3)
            lintel(b,w,lo,8.44,'limestone',1.57)
            title(b,p,248,lo+.582,.922,.514,labels=LABELS)
            for x in (-6.33,6.33):
                lantern(b,p,x,lo+.302,.147,2.32,.36,2)


if __name__ == '__main__':
    north_block('starplex',PANES,LABELS,{
        252:mani,251:abc,250:jump,249:starplex,248:heungkuk,
    },finish,True)
