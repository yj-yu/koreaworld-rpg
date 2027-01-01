"""North end of Gangnam Station. See station_facades.md for data and estimates."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import beam, direction, panel, region
from station_gangnam_crossing import awning, glass, lobby_doors, office_grid, title, walls
from station_gangnam_north import BACKING, lantern, lintel, north_block, shutters
from station_gangnam_south import shop_level
from station_storeys import room_front

LABELS = {19:'강남대로 433', 18:'주류성빌딩', 16:'대원빌딩',
          15:'유화빌딩', 14:'서산빌딩'}

PANES = {
    19: ((53,95,118),(172,191,199),4,8,1),
    18: ((81,112,122),(184,202,206),13,15,1),
    16: ((51,89,107),(126,161,177),9,13,1),
    15: ((46,65,87),(128,159,175),11,10,1),
    14: ((43,74,89),(145,176,199),13,14,1),
}


def small_store(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.17
        if w.w<3:
            w.face(b.stone,'basalt',lo,top,.207)
            continue
        shop_level(b,w,lo,top-.861,round(w.w/1.612),'nickel',4)
        for x in (-w.w/2+.27,w.w/2-.27):
            b.stone.box(x,lo,.285,.54,top-lo,.372,'titanium',p,wall=True)
        w.shelf(b.trim,'basalt',top-.883,.91,.592)
        if i==0:
            for j in range(7):
                x = (j-3)*.631
                b.trim.box(x-5.13,lo,.358,.242,top-lo,.397,'cedar',p,wall=True)
            title(b,p,19,lo+2.63,.822,.57,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo-.17,5.718,'cedar',1.281)


def juryuseong(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.225
        base = 11.38
        if i!=3:
            shop_level(b,w,lo,base,max(5,round(w.w/2.09)),'nickel')
            glass(b,w,18,base,top-.48,band='pewter',thick=.113,extent=.31)
            w.fins(b.trim,'nickel',base,top-.347,round(w.w/1.638),.073,.115,True)
            x = (1 if i==2 else -1)*w.w*.274
            b.stone.box(x,lo,.259,4.12,top-lo,.342,'ivory',p,wall=True)
            w.shelf(b.trim,'aluminium',top-.49,.526,.325)
            continue
        # Irregular divisions in the silk-screened wall beside the tall red portal.
        shop_level(b,w,lo,base,9,'nickel')
        glass(b,w,18,base,top-.34,band='nickel',thick=.092,extent=.238)
        for j in range(1,13):
            x = -7.79+j*1.048
            b.trim.box(x,base,.207,.051,top-base,.084,'nickel',p,wall=True)
        pane = (top-.34-base)/13
        for k in range(13):
            for j in ((k*3)%10,(k*2+4)%10):
                x,y = -7.72+j*1.048,base+pane*k
                panel(b.glass,p,x+.044,x+.979,y+.135,y+pane-.067,.237,14,-14,
                      [(0,.12),(.23,.12),(.23,.21),(0,.21)])
                b.trim.box(x+.52,y+.27,.262,.941,.079,.11,'steel',p,wall=True)
        # One translucent side strip and a second, narrower offset seam.
        b.stone.box(6.38,lo,.266,2.82,top-lo,.34,'ivory',p,wall=True)
        for x in (4.7,5.27,7.387):
            b.trim.box(x,lo,.389,.076,top-lo,.161,'nickel',p,wall=True)
        for j in range(14):
            b.trim.box(6.35,base+j*pane,.4,2.81,.069,.13,'pewter',p,wall=True)
        b.trim.box(-7.06,w.ground,.319,1.19,base-w.ground,.778,'red',p,wall=True)
        b.trim.box(0,base-1.31,.329,15.73,1.33,.821,'red',p,wall=True)
        b.trim.box(6.35,w.ground,.316,2.24,base-w.ground,.709,'aluminium',p,wall=True)
        for k in range(7):
            b.trim.box(5.16,lo+k*.86,.644,3.48,.706,.221,'basalt',p,wall=True)
        w.shelf(b.trim,'nickel',top-.395,.43,.369)
        title(b,p,18,lo+.249,.887,.558,labels=LABELS)
        lobby_doors(b,w,2)
        lintel(b,w,lo-.02,5.365,'ivory',1.193)


def daewon(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.24
        if w.w<4:
            w.face(b.stone,'umber',lo,top,.261)
            continue
        base = 8.449
        shop_level(b,w,lo,base,max(3,round(w.w/1.514)),'steel',1)
        shutters(b,w,16,base,top-.56,8,.498,'umber',.069,.359)
        for side in (-1,1):
            x = side*(w.w/2-.681)
            b.stone.box(x,lo,.288,1.349,top-lo,.338,'umber',p,wall=True)
        n = round(w.w/1.651)
        w.fins(b.trim,'steel',base,top-.43,n,.099,.121)
        w.shelf(b.trim,'umber',top-.616,.672,.503)
        if i==0:
            b.stone.box(-5.377,base,.349,1.473,top-base,.377,'umber',p,wall=True)
            w.shelf(b.trim,'basalt',lo-.24,.595,.53)
            title(b,p,16,base+.474,.866,.487,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo-.385,5.823,'basalt',1.631)


def yuhwa(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.07
        if i!=1:
            w.face(b.stone,'ivory',lo,top,BACKING)
            office_grid(b,w,-w.w*.397,w.w*.397,lo+.84,top-3.1,
                        round(w.w/4.08),13,15,.48,'sand')
            for side in (-1,1):
                x = side*(w.w*.5-1.061)
                b.stone.box(x,lo,.217,2.194,top-lo,.487,'cream',p,wall=True)
            w.shelf(b.trim,'pewter',top-.262,.291,.524)
            continue
        base,cap = 13.64,top-4.591
        w.face(b.stone,'cream',lo,top,.231)
        # Folded metal pyramids along the two shoulders of the entrance.
        for side in (-1,1):
            for row in range(3):
                for col in range(2):
                    u = side*(3.333+col*3.034)
                    y = lo+row*(base-lo)/3
                    pts = [p(u+a*side*3.032,y+h*(base-lo)/3,.272)
                           for a,h in [(0,0),(1,0),(1,1),(0,1)]]
                    peak = p(u+1.515*side,y+(base-lo)/6,.778)
                    for j in range(4):
                        b.trim.panel([pts[j-1],pts[j],peak],direction(p),'sand')
        room_front(b,p,-3.29,3.29,lo,base-.27,.265,2)
        w.shelf(b.trim,'steel',base-.37,.41,.474)
        panel(b.glass,p,-6.931,6.931,base,cap,.241,15,-15)
        for j in range(11):
            y = base+(cap-base)*j/11
            b.stone.box(0,y,.325,14.36,.849,.29,'cream',p,wall=True)
            b.trim.box(0,y+.853,.429,14.35,.057,.139,'pewter',p,wall=True)
            for k in (-1,0,1):
                b.trim.box(k*4.46,y+.872,.275,.094,(cap-base)/11-.771,.138,'coal',p,wall=True)
        for side in (-1,1):
            b.stone.box(side*8.143,base,.297,2.663,cap-base,.44,'cream',p,wall=True)
            beam(b.stone,p,side*9.08,cap-.174,side*5.758,top-.214,.409,.562,.572,'cream')
        panel(b.trim,p,-1.77,1.77,cap+.433,top-.492,.27,'grille')
        for k in range(9):
            b.trim.box(0,cap+.55+k*.389,.361,3.31,.112,.275,'aluminium',p,wall=True)
        for j in range(20):
            psi,t = pi*j/20,pi*(j+1)/20
            beam(b.trim,p,1.907*cos(psi),top-1.78+1.911*sin(psi),
                 1.907*cos(t),top-1.78+1.911*sin(t),.491,.247,.41,'pewter')
        title(b,p,15,base-1.42,.82,.385,labels=LABELS)
        lobby_doors(b,w,2)
        awning(b,w,6.68,2.071,'steel')


def seosan(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.27
        base = 11.4
        shop_level(b,w,lo,base,round(w.w/1.647),'coal',1)
        span = top-.31-base
        glass(b,w,14,base,top-.31,band='nickel',thick=.088,extent=.274)
        for j in range(13):
            y = base+span*(j+.24)/13
            w.face(b.trim,'nickel',y,y+.118,.224)
        n = 14 if i in (1,3) else 17
        w.fins(b.trim,'aluminium',base,top-.184,n,.112,.185,True)
        w.shelf(b.trim,'aluminium',top-.316,.354,.37)
        w.shelf(b.trim,'coal',base-.26,.349,.612)
        if i==3:
            for j in range(12):
                x = j*1.62-8.861
                b.trim.box(x,lo,.341,.24,base-lo,.549,'coal',p,wall=True)
            b.trim.box(-6.42,lo,.438,6.61,base-lo,.412,'basalt',p,wall=True)
            title(b,p,14,top-7.91,1.765,.485,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo-.04,8.453,'basalt',1.811)
            for x in (-3.26,3.26):
                lantern(b,p,x,w.ground+1.07,.126,2.303,.38,3)


if __name__ == '__main__':
    north_block('yuhwa',PANES,LABELS,{
        19:small_store,18:juryuseong,16:daewon,15:yuhwa,14:seosan,
    })
