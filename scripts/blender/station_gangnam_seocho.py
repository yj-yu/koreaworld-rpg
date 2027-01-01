"""Seocho side of Gangnam-daero, numbers 359 to 369. See station_facades.md."""
from math import cos, pi
from pathlib import Path
from random import Random
import json
import subprocess
import sys

from PIL import ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_roofs import fan_tile, plant_room
from station_facades import Building, beam, direction, panel, region, scale
from station_storeys import fit_rooms, room_front
from station_gangnam_crossing import (GLASS, awning, details, glass, lettering,
                                      lobby_doors, title, walls, windows)
from station_gangnam_south import shop_level


LABELS = {86:'디에프타워',87:'대우도씨에빛',88:'363강남타워',89:'대우도씨에빛2'}
PANES = {
    86: ((42,81,112), (125,161,181), 16, 24, 1),
    87: ((50,92,101), (133,171,174), 19, 12, 1),
    88: ((26,52,101), (88,118,157), 14, 12, 1),
    89: ((88,126,159), (194,208,225), 18, 24, 1),
}
GLASS.update(PANES)


def cladding(sheet):
    for k,lot in enumerate(PANES):
        windows(sheet,k,lot)
    details(sheet)
    lettering(sheet,LABELS)
    fit_rooms(sheet,extended=True,south=True)
    rng = Random(369)
    d = ImageDraw.Draw(sheet)
    for k,key,col in [(0,'basalt',(81,83,89)),(1,'sand',(202,185,175)),(2,'silver',(181,192,198))]:
        x = 584+144*k
        for i in range(136):
            for j in range(512):
                d.point((x+i,j),scale(col,rng.uniform(.952,1.036)))
        for y in range(0,512,8):
            d.line((x,y,x+135,y),scale(col,.68))
            d.line((x,y+1,x+135,y+1),scale(col,1.028))
        for i in range(0,136,17):
            d.line((x+i,0,x+i,511),scale(col,.8))
        region(key,x,0,136,512,.5)
    # Offset perforations in the bowed rear glass wall. Coarse details only.
    d.rectangle((586,526,1019,631),(180,205,210))
    for y in range(530,627,4):
        for x in range(590,1016,4):
            v = ((x-815)**2/950 + (y-566)**2/62)**.5
            if rng.random() < (.3+.2*cos(v*1.68))/(1+v*.46):
                d.rectangle((x,y,x+2,y+2),(67,91,97))
    for x in range(586,1020,24):
        d.line((x,526,x,631),(105,132,141))
    region('dots',586,526,434,106,.5)


def wing(b,w,low,cap,top,side):
    """Paired office wings straddle the narrow, continuous glass slot."""
    p = w.p
    # Hole between the wings. Split mullions climb past the last office.
    x = side*11.46
    for j in range(17):
        y = low+(cap-low)*j/16
        b.stone.box(x,y-.57,.294,17.46,1.12,.297,'basalt',p,wall=True)
        b.trim.box(x,y+.55,.38,17.46,.09,.183,'nickel',p,wall=True)
    for dx in (-8.42,-4.16,0,4.16,8.42):
        depth = .92 if dx==0 else .518
        key = 'coal' if dx==0 else 'basalt'
        b.stone.box(x+dx,low,depth/2,.96 if dx==0 else .62,
                    cap-low+.35,depth,key,p,wall=True)
        if dx==0:
            for u in (-.292,.292):
                b.trim.box(x+u,low,.954,.078,cap-low+.33,.127,'steel',p,wall=True)
    # Vent slots in the double granite attic, with a paired stepped rim.
    h = (top-cap)/2
    b.stone.box(x,cap,.257,17.53,top-cap,.389,'basalt',p,wall=True)
    for y in (cap,cap+h):
        for u in (-4.16,4.16):
            panel(b.trim,p,x+u-3.31,x+u+3.31,y+.54,y+h-1.16,.493,'grille')
            b.trim.box(x+u,y+.49,.497,6.91,.13,.28,'steel',p,wall=True)
        b.trim.box(x,y+h-.52,.34,17.87,.53,.74,'zinc',p,wall=True)
    b.stone.box(x,cap-1.02,.45,1.19,top-cap+1.74,1.26,'basalt',p)
    b.stone.box(x,top,-.19,6.39,.48,2.53,'granite',p)
    b.stone.box(x,top,-.81,2.14,1.13,4.48,'basalt',p)
    b.stone.box(x,top+.63,-.88,1.24,3.92,2.39,'pewter',p)
    b.trim.box(x,top+4.5,-.88,1.37,.16,2.53,'zinc',p)
    b.trim.box(x,top+4.61,-1.41,.088,2.47,.088,'steel',p)
    b.lamp.box(x,top+7.05,-1.41,.15,.21,.15,'red',p)


def df_tower(b,site):
    top,base = site['top'],site['top']-site['h']
    low,cap = base+21.8,top-8.31
    for i,w in walls(site):
        p,y = w.p,w.ground+4.26
        w.face(b.stone,'basalt',y,top,.164)
        w.shelf(b.trim,'granite',top-.46,.5,.303)
        if i==9:
            w.face(b.glass,86,low,cap,.201,-86)
            rng = Random(369)
            for side in (-1,1):
                wing(b,w,low,cap,top,side)
                for k in range(4):
                    x = side*(4.89+4.36*k)
                    for floor in range(4):
                        y0 = y+(low-y)*floor/4
                        room_front(b,p,x-2.15,x+2.15,y0,y0+(low-y)/4,.215,
                                   rng.randrange(4),rng.randrange(2))
                        if rng.random() < .36:
                            panel(b.trim,p,x-2.11,x+2.11,y0+2.68,y0+3.47,.247,'grille')
                    for offset in (-.72,.72):
                        b.trim.box(x+offset,y,.259,.072,low-y,.145,'nickel',p,wall=True)
                for k in range(5):
                    x = side*(2.73+4.31*k)
                    b.stone.box(x,y,.369,.684,low-y,.653,'pewter',p,wall=True)
                for k in range(5):
                    y0 = y+(low-y)*k/4
                    b.stone.box(side*11.48,y0-.245,.335,17.77,.692,.47,'pewter',p,wall=True)
                    b.trim.box(side*11.48,y0+.37,.536,17.79,.095,.286,'aluminium',p,wall=True)
            panel(b.glass,p,-2.7,2.7,y,top,.221,86,-86,
                  [(.427,0),(.568,0),(.568,1),(.427,1)])
            for x in (-2.6,-1.3,0,1.3,2.6):
                b.trim.box(x,y,.36,.123,top-y,.324,'aluminium',p,wall=True)
            for x in (-3.1,3.1):
                b.stone.box(x,y,.493,.69,top-y+1.05,.78,'granite',p,wall=True)
                b.stone.box(x,top,-1.1,.69,1.05,2.65,'granite',p)
            awning(b,w,7.61,2.46,'soffit')
            lobby_doors(b,w,2)
            title(b,p,86,y+1.19,.82,.76,labels=LABELS)
        elif i in (3,6,12,15):
            # The western stair core is narrower, with visible granite returns.
            glass(b,w,86,low,cap,a=.09,z=.59,band='basalt',thick=1.06,extent=.38)
            shop_level(b,w,y,low,9,'zinc',4)
            w.fins(b.stone,'basalt',low,cap,4,.712,.334,True)
            b.stone.box(0,low,.339,2.86,top-low,.471,'basalt',p,wall=True)
            for y0 in (cap+.94,cap+5.08):
                panel(b.trim,p,-w.w*.37,w.w*.37,y0,y0+1.71,.209,'grille')
        elif w.w>=3:
            panel(b.glass,p,-.68,.68,y,cap,.198,86,-86,
                  [(.1,0),(.157,0),(.157,1),(.1,1)])


def dossie_one(b,site):
    top,base = site['top'],site['top']-site['h']
    low,cap = base+22.35,top-1.75
    for i,w in walls(site):
        p,y = w.p,w.ground+4.26
        w.face(b.stone,'silver',y,top,.167)
        w.shelf(b.trim,'nickel',top-.19,.24,.376)
        if i==0:
            shop_level(b,w,y,low,8,'aluminium',4)
            for x in (-10.54,-5.27,0,5.27,10.54):
                b.trim.box(x,y,.402,.56,low-y,.457,'aluminium',p,wall=True)
            for j in range(5):
                h = y+(low-y)*j/4
                w.shelf(b.trim,'nickel',h-.29,.635,.566)
                w.shelf(b.trim,'aluminium',h-.235,.391,.603)
            w.shelf(b.trim,'steel',low-1.53,1.12,.792)
            b.trim.box(0,low-1.42,.837,20.85,.89,.214,'grille',p,wall=True)
            title(b,p,87,low-1.43,.82,1.04,labels=LABELS)
            lobby_doors(b,w,2)
            awning(b,w,5.8,1.58)
            glass(b,w,87,low,cap,band='aluminium',thick=1.09,extent=.341)
            pitch = (cap-low)/19
            for j in range(19):
                h = low+j*pitch
                w.face(b.trim,'nickel',h+.58,h+.79,.266)
                w.face(b.trim,'steel',h+pitch-1.07,h+pitch-.953,.243)
                w.shelf(b.trim,'nickel',h+.97,.068,.312,.197)
            w.fins(b.trim,'nickel',low,cap,12,.079,.094,True)
            w.shelf(b.stone,'aluminium',cap,top-cap,.49)
        elif i in (1,2,7):
            shop_level(b,w,y,low,max(4,round(w.w/2)),'zinc',4)
            a,e = w.limits(.21)
            if i==2:
                a,e = -3.61,3.61
            panel(b.glass,p,a,e,low,cap,.203,87,-87)
            for j in range(19):
                h = low+j*(cap-low)/19
                b.trim.box((a+e)/2,h,.241,e-a,.91,.204,'aluminium',p,wall=True)
                if i==7:
                    # Stack of projecting grilles just behind the side reveal.
                    x = w.w/2-1.92
                    b.trim.box(x,h,.416,3.75,.294,1.012,'nickel',p,wall=True)
                    b.trim.box(x,h+.28,.532,3.69,1.03,.535,'grille',p,wall=True)
                    b.trim.box(x,h+1.28,.823,3.79,.093,.158,'aluminium',p,wall=True)
            if i!=2:
                b.stone.box(-2.65,low,.284,6.14,top-low,.255,'silver',p,wall=True)
                b.trim.box(-3.1,low,.429,1.31,cap-low,.154,'grille',p,wall=True)
        elif i==6:
            panel(b.glass,p,-1.21,1.21,y,cap,.226,87,-87)


def gangnam363(b,site):
    top,base = site['top'],site['top']-site['h']
    low,cap = base+9.72,top-2.73
    for i,w in walls(site):
        p,y = w.p,w.ground+4.26
        w.face(b.stone,'sand',y,top,.175)
        w.shelf(b.trim,'soffit',top-.21,.25,.34)
        if i==4:
            shop_level(b,w,y,low,6,'nickel',1)
            awning(b,w,6.56,2.1,'steel')
            lobby_doors(b,w,2)
            for x in (-8.49,-5.04,5.04,8.49):
                b.stone.box(x,y,.341,.954,top-y,.591,'sand',p,wall=True)
            for x,half in [(-6.75,.85),(0,4.34),(6.75,.85)]:
                panel(b.glass,p,x-half,x+half,low,cap,.22,88,-88)
                for j in range(29):
                    h = low+(cap-low)*j/28
                    b.trim.box(x,h-.07,.337,2*half+.28,.144 if j%2 else .23,
                               .333,'aluminium',p,wall=True)
                for side in (-1,1):
                    b.trim.box(x+side*half,low,.368,.167,cap-low,.335,
                               'aluminium',p,wall=True)
                if x!=0:
                    b.trim.box(x,low,.3,.112,cap-low,.188,'nickel',p,wall=True)
            for j in range(7):
                x = -4.35+1.45*j
                b.trim.box(x,low,.279,.066,cap-low,.149,'nickel',p,wall=True)
            for x in (-3.54,3.54):
                beam(b.trim,p,x,cap,x*.61,cap+1.26,.371,.209,.293,'aluminium')
            b.stone.box(0,cap+.61,.312,10.54,top-cap-.58,.418,'sand',p,wall=True)
            title(b,p,88,cap+.98,1.14,.627,labels=LABELS)
        elif w.w>10:
            for x in (-w.w*.31,0,w.w*.31):
                panel(b.glass,p,x-1.2,x+1.2,low,cap,.213,88,-88,
                      [(.21,0),(.44,0),(.44,1),(.21,1)])
                for k in range(15):
                    b.stone.box(x,low+(cap-low)*k/14-.44,.235,
                                2.47,.91,.208,'soffit',p,wall=True)
            if i==2:
                shop_level(b,w,y,low,6,'ash',1)


def art_wall(b,w):
    """Estimated arc, with a stair and a deep central reveal on the back lane."""
    p = w.p
    y = w.ground
    def at(u,h):
        return p(u,y+h,.31+.49*cos(u*pi/26))
    for j in range(16):
        a,c = -13+26*j/16,-13+26*(j+1)/16
        low = 4.56 if 5<=j<11 else 3.95
        uv = [(u/26+.5,h/7.6) for u,h in ((a,low),(c,low),(c,7.6),(a,7.6))]
        b.trim.panel([at(a,low),at(c,low),at(c,7.6),at(a,7.6)],direction(p),'dots',uv)
        for h,sgn in [(low,-1),(7.6,1)]:
            b.trim.panel([at(a,h),at(c,h),p(c,y+h,0),p(a,y+h,0)],(0,sgn,0),'steel')
    # The real second-storey signs share a steel rail above the doorway.
    b.trim.box(0,y+6.43,.51,w.w-.52,.9,.655,'steel',p,wall=True)
    b.trim.box(0,y+7.3,.52,w.w-.47,.09,.69,'nickel',p,wall=True)
    for x in (-13,13):
        b.trim.box(x,y+3.95,.154,.084,3.65,.492,'steel',p)
    for x in (-4.94,4.94):
        b.trim.box(x,y,.486,.185,4.62,1.026,'steel',p)
    for j in range(6):
        d = 2.34-j*.321
        b.stone.box(0,y+j*.148-.21,d/2,7.54,.36,d,'zinc',p,wall=True)
        b.trim.box(0,y+j*.148+.118,d,7.54,.035,.058,'aluminium',p)
    lobby_doors(b,w,3,step=.882)


def retail_stair(b,w):
    """The street stair runs parallel to the glazing, clear of the centre door."""
    p,y = w.p,w.ground
    a,h = -15.89,4.29
    for j in range(26):
        x = a+.284*j
        b.stone.box(x,y+j*h/26-.16,1.01,.288,.329,1.87,'zinc',p,wall=True)
        b.trim.box(x-.127,y+(j+1)*h/26-.025,1.066,.058,.032,1.78,'nickel',p)
        if j%2==0:
            b.trim.box(x,y+j*h/26,1.92,.052,1.171,.052,'steel',p)
    for z in (.232,1.936):
        beam(b.stone,p,a-.11,y-.24,a+7.31,y+h-.24,z,.491,.206,'granite')
        beam(b.trim,p,a,y+1.118,a+7.39,y+h+1.118,z,.089,.096,'aluminium')
    b.stone.box(a+8.29,y+h-.35,1.011,2.13,.35,2.02,'steel',p)
    b.trim.box(a+9.29,y,1.831,.105,h+1.118,.105,'zinc',p)
    b.trim.box(a+8.35,y+h+1.05,1.87,2.16,.089,.096,'aluminium',p)
    for j in range(6):
        b.trim.box(a+7.38+.32*j,y+h,1.87,.042,1.105,.042,'zinc',p)


def dossie_two(b,site):
    top,low = site['top'],site['top']-site['h']+9.72
    cap = top-1.65
    crown = low+(cap-low)*15/18
    for i,w in walls(site):
        p,y = w.p,w.ground+4.26
        w.face(b.stone,'silver',y,top,.163)
        w.shelf(b.trim,'steel',top-.32,.363,.409)
        if i in (0,1,3,4,5,6,7):
            shop_level(b,w,y,low,max(2,round(w.w/2)),'steel',1)
            glass(b,w,89,low,cap,band='nickel',thick=.216,extent=.293)
            n = 24 if i==1 else max(2,round(w.w/1.67))
            w.fins(b.trim,'steel',low,cap,n,.094,.149,True)
            for k in range(18):
                h = low+(cap-low)*k/18
                w.face(b.trim,'aluminium',h+.46,h+.683,.247)
                w.face(b.trim,'nickel',h+1.16,h+1.293,.249)
                w.face(b.trim,'steel',h+3.68,h+3.74,.234)
            if i==1:
                # Thin divisions follow the apartments. A heavy steel outline
                # wraps the top three double-window bands on the north half.
                for j in range(13):
                    b.trim.box(w.w*(j/12-.5),low,.304,.136,cap-low,.222,
                               'nickel',p,wall=True)
                for x in (-w.w/2+.25,w.w/2-.25):
                    b.trim.box(x,y,.38,.635,cap-y,.998,'steel',p)
                for x in (-5.54,0,5.54,11.08,16.3):
                    b.trim.box(x,crown,.59,.477,top-crown,1.281,'steel',p)
                for h in (crown,cap):
                    b.trim.box(5.56,h-.19,.606,22.53,.536,1.409,'steel',p)
                b.trim.box(5.49,top-1.21,-.721,23.51,1.31,5.29,'coal',p)
                b.trim.box(5.49,top+.07,-.721,23.74,.166,5.46,'nickel',p)
                for j in range(8):
                    b.trim.box(5.49,crown+.95+1.55*j,.478,21.94,.107,.314,'aluminium',p)
                w.shelf(b.trim,'coal',low-.862,1.07,.613)
                title(b,p,89,low-.81,.91,.692,labels=LABELS)
                lobby_doors(b,w,2)
                awning(b,w,6.31,1.66)
                retail_stair(b,w)
            elif i==5:
                art_wall(b,w)
                for x in (-19.7,-8.8,11.95):
                    b.trim.box(x,low,.322,3.41,cap-low,.448,'grille',p,wall=True)
            elif i==3:
                b.trim.box(-1.38,low,.337,2.62,cap-low,.492,'grille',p,wall=True)


if __name__ == '__main__':
    lots = json.loads(subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan']))
    row = Building('gangnam-seocho',light=.99)
    fan_tile(row.tex)
    cladding(row.tex)
    for index,build in [(86,df_tower),(87,dossie_one),(88,gangnam363),(89,dossie_two)]:
        site = lots[str(index)]
        build(row,site)
        plant_room(row,site,index)
        row.hosts.append((LABELS[index],site['ring'],min(site['street'])-1.2,site['top']))
    row.export()
