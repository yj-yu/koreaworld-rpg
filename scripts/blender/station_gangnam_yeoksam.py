"""Yeoksam side of Gangnam-daero, numbers 362 to 372. See station_facades.md."""
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import json
import subprocess
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_roofs import fan_tile, plant_room
from station_facades import Building, Layer, beam, direction, gradient, mix, panel, region, scale
from station_gangnam_crossing import (GLASS, awning, details, glass, lettering, lobby_doors,
                                      office_grid, screen, title, walls, windows)
from station_gangnam_south import plate, shop_level
from station_storeys import fit_rooms, room_front


LABELS = {185:'대륭강남타워',186:'동인빌딩',187:'강남대로 370',189:'화인타워',364:'미왕빌딩'}
PANES = {
    185: ((37,49,63), (85,101,116), 15, 16, 1),
    186: ((29,68,61), (84,129,125), 4, 8, 1),
    187: ((37,75,90), (111,144,150), 5, 12, 1),
    189: ((68,117,132), (158,192,195), 15, 16, 1),
    364: ((86,129,165), (196,213,226), 14, 15, 1),
}
GLASS.update(PANES)


def cladding(sheet):
    for k,lot in enumerate(PANES):
        windows(sheet,k,lot)
    details(sheet)
    lettering(sheet,LABELS)
    fit_rooms(sheet,extended=True,south=True)
    # Two original images for the vertical LED screen. A paper crane above
    # ripples, shown in warm and cool palettes as daylight changes.
    for i,(sky,horizon,ridge) in enumerate([
            ((138,32,35),(255,158,56),(90,38,51)),
            ((31,45,98),(115,223,216),(28,51,83))]):
        image = Image.new('RGB',(512,704))
        d = ImageDraw.Draw(image)
        gradient(d,(0,0,511,703),sky,horizon)
        d.ellipse((119,82,391,354),mix((255,235,187),horizon,.08))
        for j in range(4):
            a = [(x,485+31*j+26*sin(x*.019+j*1.7)+8*sin(x*.041+1)) for x in range(-2,517,4)]
            d.polygon(a+[(516,704),(-2,704)],mix(horizon,ridge,.24*(j+1)))
        for j in range(13):
            d.arc((26+j*16,604+j*3,486-j*16,678-j*3),32,289,
                  mix(horizon,ridge,.19*j%1),2)
        for points,f in [
            ([(151,389),(117,164),(204,345)],.16),
            ([(153,368),(273,266),(210,394)],.66),
            ([(104,347),(152,374),(268,258)],.29),
            ([(101,377),(13,323),(164,406)],.47),
            ([(74,393),(192,388),(128,427)],.73),
            ([(130,414),(109,266),(30,213)],.05),
            ([(157,388),(109,266),(130,414)],.39),
            ([(154,386),(229,419),(191,381)],.24),
            ([(191,381),(241,373),(229,419)],.09),
            ([(241,373),(273,409),(226,396)],.64)]:
            d.polygon([(u+112,v) for u,v in points],mix((255,248,218),ridge,f))
        x = 728+i*148
        sheet.paste(image.resize((144,198),Image.Resampling.LANCZOS),(x,2))
        region('fold'+str(i),x,2,144,198,1.5)
    d = ImageDraw.Draw(sheet)
    rng = Random(362)
    for i,col in enumerate([(188,156,138),(224,207,179)]):
        x = 728+i*148
        for u in range(x,x+144):
            for y in range(360,630):
                d.point((u,y),scale(col,rng.uniform(.927,1.055)))
        for y in range(360,630,18):
            d.line((x,y,x+143,y),scale(col,.711))
            d.line((x,y+1,x+143,y+1),scale(col,1.088))
        for u in range(x,x+144,12):
            d.line((u,360,u,629),scale(col,.812))
        region(('pink','buff')[i],x,360,144,270,.5)


def street_windows(b,w,door,bays,key):
    """Display bays either side of the lobby on walls without shop signs."""
    p,y = w.p,w.ground
    w.face(b.trim,'steel',y-.94,y+4.29,.091)
    w.shelf(b.trim,key,y+3.63,.51,.358)
    w.shelf(b.trim,'nickel',y+3.56,.077,.409)
    for sign in (-1,1):
        span = (w.w/2-door)/bays
        for k in range(bays if span>.88 else 0):
            x = sign*(door+span*(k+.5))
            a,r = x-span/2+.065,x+span/2-.065
            style = (2,3,1,0)[(k+(sign<0))%4]
            room_front(b,p,a,r,y-.31,y+3.37,.192,style,sign<0)
            b.stone.box(x,y-1.05,.163,span,1.27,.29,'granite',p,wall=True)
            b.trim.box(x,y+.21,.261,span,.104,.19,'nickel',p,wall=True)
            b.trim.box(x,y+2.52,.213,span,.084,.185,key,p,wall=True)
            for u in (a,(a+r)/2,r):
                b.trim.box(u,y+.19,.247,.099,3.381,.237,key,p,wall=True)
            b.lamp.box(x,y+3.43,.265,span*.615,.061,.124,'lamp',p)
        if door or sign>0:
            b.stone.box(sign*door,y-.69,.226,.267,4.29,.423,key,p,wall=True)
    if door:
        room_front(b,p,-door,door,y+2.53,y+3.58,.147,3)


def fine_tower(b,site):
    top,edge = site['top'],site['upper']['low']
    cap = top-2.58
    # Follow the old, narrower ground plan under the double-height arcade.
    for i,w in walls(site):
        p,y = w.p,w.ground+4.29
        w.face(b.stone,'cream',y,edge,.128)
        if w.w>4:
            shop_level(b,w,y,edge-.41,max(3,round(w.w/1.68)),'soffit',1)
            w.shelf(b.stone,'cream',edge-.67,.646,.481)
        if i in (1,5):
            street_windows(b,w,0,1,'soffit')
        if i==3:
            street_windows(b,w,2.46,1,'soffit')
            lobby_doors(b,w,2)
            awning(b,w,5.72,1.63)
            title(b,p,189,y+.77,.81,.56,labels=LABELS)
        if i in (1,5):
            for x in (-w.w*.35,w.w*.35):
                b.stone.box(x,w.ground-.51,2.32,.64,edge-w.ground+.49,.64,'cream',p)
                b.trim.box(x,edge-.91,2.32,.81,.948,.81,'soffit',p)
    for i,w in plate(b,site):
        p = w.p
        w.shelf(b.stone,'cream',edge,.65,.474)
        w.face(b.glass,189,edge+.53,cap,.201,-189)
        w.fins(b.trim,'aluminium',edge+.47,cap,16,.083,.142,True)
        for k in range(30):
            y = edge+.52+(cap-edge-.52)*k/30
            w.shelf(b.trim,'aluminium',y-.082,.159 if k%2==0 else .091,.296,.19)
            if k%2==0:
                w.face(b.trim,'nickel',y+.237,y+.318,.238)
        w.shelf(b.trim,'nickel',cap-.21,.36,.528)
        w.face(b.trim,'grille',cap,top-.32,.173)
        for j in range(9):
            x = (j/8-.5)*w.w
            b.trim.box(x,cap,.486,.184,top-cap,.486,'aluminium',p)
        w.shelf(b.trim,'steel',top-.48,.262,.912)
        w.shelf(b.trim,'aluminium',top-.264,.278,1.009)


def miwang(b,site):
    top,base = site['top'],site['top']-site['h']
    low,cap = base+19.63,top-2.93
    for i,w in walls(site):
        p,y = w.p,w.ground+4.29
        w.face(b.stone,'pewter',y,top,.14)
        w.shelf(b.trim,'steel',top-.28,.348,.475)
        if w.w<5:
            continue
        shop_level(b,w,y,low,round(w.w/1.48),'coal',3)
        w.shelf(b.trim,'dark',low-1.09,1.18,.596)
        w.face(b.glass,364,low,cap,.197,-364)
        w.fins(b.trim,'steel',low,cap,15,.081,.088,True)
        for j in range(14):
            h = low+(cap-low)*j/14
            w.shelf(b.trim,'steel',h-.079,.118,.266,.183)
            w.face(b.trim,'nickel',h+.57,h+.64,.218)
        if i in (6,7):
            w.face(b.trim,'grille',cap,top-.31,.179)
            w.shelf(b.trim,'dark',cap-.29,.441,.631)
            w.shelf(b.trim,'coal',top-.57,.587,1.16)
            w.fins(b.trim,'steel',cap,top-.36,15,.157,.454,True)
            for k in range(31):
                b.trim.box((k/30-.5)*w.w,top-.637,.791,.096,.136,.748,'nickel',p)
        if i in (6,7):
            street_windows(b,w,2.55 if i==6 else 0,2 if i==6 else 3,'coal')
        if i==6:
            for x in (w.w*.5-1.21,w.w*.5-.38):
                b.trim.box(x,low,.24,.441,top-low,.386,'aluminium',p,wall=True)
            for x in (-w.w*.485,-w.w*.246,0,w.w*.246,w.w*.485):
                b.trim.box(x,y,.324,.294,low-y,.52,'dark',p,wall=True)
            title(b,p,364,low-.987,.882,.699,labels=LABELS)
            lobby_doors(b,w,2)
            awning(b,w,7.64,1.62,'coal')
        elif i==7:
            # The station-facing screen is 12.6 x 17.3 m. Its mounting
            # elevation and distance from the west corner are estimated.
            def led(x,h,v=0):
                return p(x+4.13,h,v+.06)
            b.trim.box(0,low+1.6,.378,12.91,17.72,.528,'coal',led,wall=True)
            screen(b,led,12.6,low+1.82,17.3,artwork='fold')
        else:
            b.trim.box(0,low,.247,w.w*.28,top-low,.297,'grille',p,wall=True)


def arch(b,w,low):
    """Large granite voussoirs above a recessed semicircular curtain wall."""
    p,y = w.p,w.ground+4.22
    r = 5.71
    spring = low-7.73
    panel(b.glass,p,-r,r,y,spring+r,.214,185,-185,
          [(0,.01),(.5,.01),(.5,.2),(0,.2)])
    for j in range(-5,6):
        x = j*r/6
        b.trim.box(x,y,.283,.113,spring-y+sqrt(r*r-x*x),.151,'nickel',p,wall=True)
    for h in (y+1.64,spring,spring+2.16,spring+4.29):
        span = sqrt(r*r-max(0,h-spring)**2)
        b.trim.box(0,h,.29,2*span,.127,.179,'zinc',p,wall=True)
    for j in range(1,12):
        a = pi*j/12
        beam(b.trim,p,0,spring,r*cos(a),spring+r*sin(a),.339,.083,.124,'steel')
    for sign in (-1,1):
        left = sign*(w.w*.5-.63)
        x0,x1 = sorted([sign*(r+.36),left])
        for j in range(2):
            room_front(b,p,x0,x1,y+j*(low-y)/2,y+(j+1)*(low-y)/2,.217,j+2,sign<0)
        b.stone.box((x0+x1)*.5,(y+low)*.5-.62,.416,x1-x0,1.285,.458,'pink',p,wall=True)
        for u in (.25,.75):
            b.trim.box(x0+(x1-x0)*u,y,.24,.108,low-y,.136,'steel',p,wall=True)
        for u in (x0+.18,(x0+x1)*.5,x1-.18):
            b.stone.box(u,y,.394,.622,low-y,.512,'pink',p,wall=True)
        b.stone.box(sign*(r+.473),y,.579,1.104,low-y,.99,'pink',p,wall=True)
        b.stone.box(sign*r,y,.459,.28,spring-y,.585,'rose',p,wall=True)
        b.stone.box(sign*(r+.356),spring-.23,.661,1.29,.406,.912,'buff',p,wall=True)

    def at(a,radius,d):
        return p(radius*cos(a),spring+radius*sin(a),d)

    count = 36
    for j in range(count):
        a,c = j*pi/count,(j+1)*pi/count
        middle = (a+c)*.5
        # Close both sides, the soffit and the area over the arch. Break
        # the trim into blocks so even a close upward view has real depth.
        b.stone.panel([at(a,r,.74),at(c,r,.74),p(r*cos(c),low,.74),p(r*cos(a),low,.74)],
                      direction(p),'pink')
        down = direction(lambda u,h,d: p(u-d*cos(middle),h-d*sin(middle)))
        b.trim.panel([at(a,r,.206),at(a,r,.742),at(c,r,.742),at(c,r,.206)],down,'granite')
        for inner,outer,z0,z1,key in [(r-.18,r+.03,.218,.797,'rose'),
                                       (r+.03,r+.817,.72,1.062,'pink'),
                                       (r+.817,r+.965,.712,1.132,'buff')]:
            b.stone.panel([at(a,inner,z1),at(c,inner,z1),at(c,outer,z1),at(a,outer,z1)],
                          direction(p),key)
            for radius,n in ((inner,down),(outer,-down)):
                b.stone.panel([at(a,radius,z0),at(a,radius,z1),at(c,radius,z1),at(c,radius,z0)],n,key)
        if not j%2:
            beam(b.trim,p,(r+.02)*cos(a),spring+(r+.02)*sin(a),
                 (r+.8)*cos(a),spring+(r+.8)*sin(a),1.067,.026,.034,'granite')
    b.stone.box(0,spring+r-.28,.797,.915,1.628,.821,'buff',p)
    b.stone.box(0,spring+r+1.1,.819,1.181,.266,.91,'soffit',p)
    for sign in (-1,1):
        for x in (5.41,9.13):
            x *= sign
            room_front(b,p,x-1.67,x+1.67,y-4.37,y-1.48,.182,2 if x<0 else 3)
            for u in (-1.679,0,1.679):
                b.trim.box(x+u,y-4.52,.213,.101,3.14,.136,'steel',p,wall=True)
    b.trim.box(0,y,.33,11.41,.32,.623,'steel',p)
    lobby_doors(b,w,3)
    awning(b,w,8.28,2.13,'nickel')


def daeryung(b,site):
    top,base = site['top'],site['top']-site['h']
    low,cap = base+16.27,top-9.11
    for i,w in walls(site):
        p,y = w.p,w.ground+4.26
        w.face(b.stone,'pink',y,top,.158)
        w.shelf(b.stone,'rose',low-.749,1.061,.748)
        w.shelf(b.stone,'buff',low-.79,.19,.884)
        w.shelf(b.stone,'rose',cap-.39,.715,.68)
        w.shelf(b.stone,'buff',top-.46,.534,.596)
        w.shelf(b.trim,'soffit',top-1.11,.183,.525)
        if i==1:
            arch(b,w,low)
            title(b,p,185,low+.063,.858,1.016,labels=LABELS)
        else:
            shop_level(b,w,y,low-.75,round(w.w/2.39),'steel',3)
        n = 8 if i in (1,3) else 10
        length = w.w-2.68
        office_grid(b,w,-length/2,length/2,low+1.24,cap-.591,n,15,185,.394,'pink')
        for j in range(n):
            x = length*((j+.5)/n-.5)
            b.trim.box(x,low+1.11,.263,.096,cap-low-1.38,.142,'steel',p,wall=True)
        for j in (0,n//2,n):
            x = length*(j/n-.5)
            b.stone.box(x,low,.395,.735,cap-low,.537,'rose',p,wall=True)
            b.stone.box(x,low,.636,.284,cap-low,.273,'pink',p,wall=True)
        for sign in (-1,1):
            x = sign*(w.w/2-.52)
            b.stone.box(x,y,.307,.993,top-y,.582,'pink',p,wall=True)
            panel(b.trim,p,x-.317,x+.317,cap+1.07,top-1.47,.651,'grille')
        for j in range(n):
            x = length*((j+.5)/n-.5)
            panel(b.glass,p,x-1.04,x+1.04,cap+.842,top-1.52,.216,185,-185,
                  [(j/n,.78),((j+1)/n,.78),((j+1)/n,.91),(j/n,.91)])
            b.stone.box(x,cap+3.65,.341,2.28,.871,.376,'rose',p,wall=True)
            b.trim.box(x,cap+.83,.317,.064,top-cap-2.17,.146,'steel',p,wall=True)
        if i in (1,3):
            # Paired narrower shoulders rising into the top stone bay.
            for k,(width,d) in enumerate([(9.68,.513),(6.47,.682),(3.24,.768)]):
                b.stone.box(0,cap+k*1.04,d,width,top-cap-.23*k,.517,'pink',p,wall=True)
                b.stone.box(0,top+k*.811-.174,d-1.32,width+.28,.237,3.32,'buff',p)
            for x in (-.971,0,.971):
                b.trim.box(x,cap+3.21,1.062,.237,top-cap-2.761,.148,'granite',p)


def low_rise(b,site,lot):
    top = site['top']
    dongin = lot==186
    front = 1 if dongin else 6
    key = 'buff' if dongin else 'cream'
    count = 4 if dongin else 5
    for i,w in walls(site):
        y,p = w.ground+4.26,w.p
        w.face(b.stone,key,y,top,.164)
        w.shelf(b.trim,'zinc',top-.16,.222,.427)
        if i==front:
            n = 4 if dongin else 3
            office_grid(b,w,-w.w/2+.619,w.w/2-.619,y+.61,top-1.16,
                        n,count,lot,.37 if dongin else .29,key)
            street_windows(b,w,1.29,1,'nickel')
            lobby_doors(b,w,1)
            awning(b,w,4.13,1.25,'soffit')
            title(b,p,lot,y+.366,.664,.643,labels=LABELS)
            w.shelf(b.stone,key,top-.825,.712,.692)
            if dongin:
                b.stone.panel([p(-5.6,top-.71,.728),p(5.6,top-.71,.728),p(0,top+.928,.728)],
                              direction(p),key)
                for sign in (-1,1):
                    beam(b.trim,p,0,top+.938,sign*5.61,top-.677,.409,.183,.912,'soffit')
                for j in range(24):
                    a,c = j*pi/12,(j+1)*pi/12
                    for r,v,k in ((.59,.787,'soffit'),(.47,.832,'steel')):
                        b.trim.panel([p(0,top-.128,v),p(r*cos(a),top-.128+r*sin(a),v),
                                      p(r*cos(c),top-.128+r*sin(c),v)],direction(p),k)
            else:
                for j in range(6):
                    w.shelf(b.trim,'soffit',y+j*(top-y-.924)/5,.151,.521,.15)
        elif w.w>6:
            cols = max(2,round(w.w/3.18))
            office_grid(b,w,-w.w*.44,w.w*.44,y+.78,top-1.51,cols,count,lot,.446,key)
        elif i in (3,7,8) and w.w>1:
            panel(b.glass,p,-.357,.357,y+.52,top-1.22,.214,lot,-lot,
                  [(.4,0),(.5,0),(.5,1),(.4,1)])


if __name__ == '__main__':
    lots = json.loads(subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan']))
    row = Building('gangnam-yeoksam',light=1.04)
    fan_tile(row.tex)
    row.extra.append(Layer('Station screens',.51,.04,1.27))
    cladding(row.tex)
    for index,build in [(185,daeryung),(186,low_rise),(187,low_rise),(189,fine_tower),(364,miwang)]:
        site = lots[str(index)]
        if build==low_rise:
            build(row,site,index)
        else:
            build(row,site)
        plant_room(row,site,index)
        row.hosts.append((LABELS[index],site['ring'],min(site['street'])-1.2,site['top']))
    row.export()
