"""Teheran-ro 108 to 111. A mirror tower, stone reveals and street shops."""
from math import cos, sin
from random import Random
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from PIL import Image, ImageDraw
from station_facades import gradient, panel, region, scale
from station_gangnam_crossing import title, walls
from station_teheran import block, door, grid, pane, return_wall, slab, storefront

LABELS = {1108:'영림빌딩',1109:'강남제일빌딩',1110:'캠브리지 강남빌딩',1111:'대건빌딩'}
PANES = {
    1110: ((13,61,113),(57,149,194),18,13,1),
    1108: ((37,56,69),(86,99,112),9,6,1),
    1109: ((45,41,39),(98,108,104),9,7,1),
    1111: ((31,52,64),(116,151,152),7,9,1),
    1080: ((38,84,110),(142,191,214),9,8,1),
    1100: ((17,39,54),(54,89,121),2,10,1),
}


def paint(tex):
    rng = Random(108)
    # Reflections are analytic silhouettes in the same atlas as the
    # windows. Keep the cobalt sky in one plane across all 18 upper floors.
    alias = 4
    tile = Image.new('RGB',(140*alias,440*alias))
    d = ImageDraw.Draw(tile)
    gradient(d,(0,0,tile.width-1,tile.height-1),(7,59,119),(45,145,201))
    for i,(x,y,w) in enumerate(((-19,238,82),(79,312,68),(17,344,49))):
        wall = [(31,50,62),(74,84,89),(33,65,71)][i]
        for k in range(w*alias):
            u = x*alias+k
            start = y*alias+round(k*(-.31 if i==1 else .23))
            col = scale(wall,.687 if k>w*alias*.81 else .993)
            if k%(12*alias)<3:
                col = scale(col,1.43)
            d.line((u,start,u,tile.height-1),col)
            for t in range(start,tile.height,19*alias):
                d.line((u,t,u,t+4),(95,117,132))
                d.line((u,t+6,u,t+9),scale(col,.74))
                if k%(6*alias)<16:
                    d.line((u,t+33,u,t+35),scale(col,1.671))
    tile = tile.resize((140,440),Image.Resampling.LANCZOS)
    glass = Image.blend(tex.crop((2,2,142,442)),tile,.784)
    for i in range(13):
        for k in range(18):
            u,v = round(i*140/13),round(k*440/18)
            p = glass.crop((u,v,u+11,v+25))
            tint = rng.uniform(.976,1.053)
            glass.paste(p.point(lambda n:round(n*tint)),(u,v))
    tex.paste(glass,(2,2))
    d = ImageDraw.Draw(tex)
    # Painted ceramic waves on the sloping shop canopy, and red cloth.
    x,y = 868,5
    d.rectangle((x,y,x+153,y+86),(234,229,210))
    for j in reversed(range(3)):
        for k in range(11):
            a = x-6+15*k+j%2*7
            v = y+77-j*7
            if a<x+7 or a>x+145:
                continue
            for r in (3,5,7):
                d.arc((a-r,v-r,a+r,v+r),180,359,(51,89,111))
    region('waves',x+12,y+4,130,78,.5)
    for j in range(151):
        col = scale((196,61,64),.78+.154*cos(j*.264)+.058*sin(j*.75))
        d.line((870+j,104,870+j,211),col)
    region('curtain',870,104,151,108,1)


def cambridge(b,site):
    top = site['top']
    hall = site['street'][4]+8.918
    for i,w in walls(site):
        p = w.p
        g = w.ground
        if i in (0,6,7):
            return_wall(b,w,top,'sand')
            if w.w>3.5:
                grid(b,w,1100,-w.w*.271,w.w*.271,hall,top-.554,2,18,'ivory',.431,.452,.4)
            continue
        if i==2:
            return_wall(b,w,top,'ivory')
            continue
        storefront(b,w,g,hall,1,rim='coal',reflect=1100)
        # Deep dark reveal between the stone podium and the reflecting skin.
        w.shelf(b.stone,'sand',hall-2.715,.679,.709)
        w.face(b.trim,'coal',hall-1.982,hall,.351)
        for k in range(max(1,round(w.w/1.345))):
            x = (w.w-.35)*(k/max(1,round(w.w/1.345))-.5)
            b.trim.box(x,hall-2.36,.424,.126,2.442,.406,'zinc',p,wall=True)
        w.shelf(b.trim,'ink',hall-.29,.364,.927)
        a,z = w.limits(.493)
        pane(b,w,1110,a,z,hall,top-.245,.493)
        n = max(2,round(w.w/1.689))
        for k in range(1,n):
            x = a+(z-a)*k/n
            panel(b.trim,p,x-.014,x+.014,hall,top-.235,.515,'ink')
        for k in range(18):
            y = hall+(top-hall-.245)*k/18
            w.shelf(b.trim,'dark',y,.237,.749,.453)
            w.face(b.trim,'ink',y+.253,y+.299,.711)
            if k in (0,17):
                w.shelf(b.trim,'nickel',y+.198,.065,.77,.481)
        if i in (1,5):
            sign = -1 if i==5 else 1
            x = sign*(w.w/2-2.053)
            b.stone.box(x,hall-.118,.721,4.27,top-hall+.187,.574,'sand',p,wall=True)
            for k in range(18):
                y = hall+(top-hall-.245)*k/18
                for s in (-1,1):
                    u = x+.785*s
                    pane(b,w,1100,u-.297,u+.297,y+.838,y+2.905,1.047,.14,.34,.12,.45)
                    b.trim.box(u,y+.699,1.077,.741,.154,.215,'nickel',p,wall=True)
            # An open rectangular frame at the head of the service core.
            for j in (-1,1):
                b.stone.box(x+j*1.982,top-.082,.446,.31,3.45,.76,'chalk',p)
            for k in (1.417,3.043):
                b.stone.box(x,top+k,.446,4.27,.373,.767,'chalk',p)
        if i==4:
            door(b,w,1110,LABELS,7.316,4.27,2.639,'aluminium',2,.595)
            for s in (-1,1):
                x = s*6.591
                b.stone.box(x,g-1.493,.341,.846,hall-g+1.278,.952,'sand',p,wall=True)
                b.trim.box(x,g-.127,.568,.881,.521,.575,'basalt',p,wall=True)
            b.trim.box(0,hall-3.168,.441,w.w+.122,.466,.923,'nickel',p,wall=True)
        w.shelf(b.trim,'ink',top-.276,.288,.627)


def yeongnim(b,site):
    top = site['top']
    hall = site['street'][5]+4.73
    for i,w in walls(site):
        p = w.p
        if w.w<1.592:
            return_wall(b,w,top,'ivory')
            continue
        slab(b,w,w.ground-3,top,'ivory')
        if i in (0,4,5,7):
            storefront(b,w,w.ground,hall,i,'steel',d=.164)
        a,z = w.limits(.215)
        if i in (4,5,7):
            end = z-4.769 if i==5 else z
            if i!=7:
                grid(b,w,1108,a,end,hall,top-.781,6,9,'ivory',.614,.413,.429)
                dy = (top-.781-hall)/9
                for k in range(9):
                    for j in range(6):
                        x = a+(end-a)*(j+.5)/6
                        d = (end-a)/6*.317
                        y = hall+dy*(k+.605)
                        panel(b.trim,p,x-d,x+d,y,y+.077,.249,'nickel')
                        if (j+2*k)%8==2:
                            # Tilted top light recessed within the deep reveal.
                            tilt = lambda u,h,v:p(u,h,v+(y+.962-h)*.223)
                            panel(b.glass,tilt,x-d+.077,x+d-.075,y+.089,y+.919,.212,
                                  1108,-1108,[(0,.17),(.19,.17),(.19,.29),(0,.29)])
            if i in (5,7):
                start = end if i==5 else a
                pane(b,w,1080,start,z,hall,top-.386,.349)
                for j in range(4):
                    x = start+(z-start)*j/4
                    b.trim.box(x,hall,.395,.093,top-hall,.148,'aluminium',p,wall=True)
                for k in range(9):
                    dy = (top-.386-hall)/9
                    y = hall+k*dy
                    b.trim.box((start+z)/2,y,.459,z-start,.302,.638,'aluminium',p,wall=True)
                    for u in (0,2):
                        x = start+(z-start)*(u+.388+.627*(k%2))/4
                        b.trim.box(x,y+.224,.496,.235,dy-.203,.27,'red',p,wall=True)
            if i==5:
                door(b,w,1108,LABELS,5.159,4.027,2.077,'nickel',1,.477)
                b.trim.box(-7.881,hall,.416,.75,top-hall,.621,'ivory',p,wall=True)
        else:
            grid(b,w,1108,a+.608,z-.608,hall,top-.912,max(2,round(w.w/2.81)),9,
                 'ivory',.336,.351,.432)
        w.shelf(b.stone,'ivory',top-.741,.647,.626)
        w.shelf(b.trim,'aluminium',top-.095,.144,.718)


def shop_canopy(b,w):
    p,y = w.p,w.ground
    # A pitched canopy of backlit ceramic panels with a row of short
    # cloth curtains. Store and tenant names still come from the city.
    start = -w.w/2+.17
    def slope(x,h,v):
        return p(x,y+h,v+.249+(4.856-h)*.532)
    for i in range(12):
        a = start+i*1.57
        panel(b.lamp,slope,a,a+1.57,3.17,4.823,.215,'waves')
        b.trim.box(a,3.136,.236,.072,1.746,.097,'coal',slope,wall=True)
    b.trim.box(-.086,y+4.782,.456,18.979,.167,.272,'coal',p)
    b.trim.box(-.086,y+3.126,1.389,18.992,.172,.136,'coal',p)
    for j in range(10):
        x = (j-4.5)*.568
        f = y+2.606+.026*sin(j)
        # Two panels per fold, the fabric projects beyond the door.
        def fold(u,h,v):
            return p(x+u,h,1.246+.124*cos(u*6)+v+(y+3.178-h)*.123)
        for a in (-.274,0):
            panel(b.stone,fold,a,a+.274,f,3.163+y,0,'curtain')
    for s in (-1,1):
        b.trim.box(s*3.032,y-.371,.501,.331,3.518,.816,'cedar',p,wall=True)
        b.trim.box(s*6.42,y-.748,.246,5.357,1.385,.414,'umber',p,wall=True)
        for k in range(8):
            x = s*(3.981+k*.697)
            b.trim.box(x,y+.55,.36,.079,2.518,.393,'cedar',p,wall=True,ends=False)
    b.entrance(p,4.992,y+.081,1.565,2,1,3.192,'coal',True)


def jeil(b,site):
    top = site['top']
    low = site['street'][0]
    hall = low+4.827
    for i,w in walls(site):
        p = w.p
        a,z = w.limits(.218)
        slab(b,w,low-2.711,top,'sand')
        if i==0:
            storefront(b,w,low,hall,2,'coal',d=.168)
            grid(b,w,1109,a,z,hall,top-.907,7,9,'sand',.464,.419,.44,.214)
            dy = (top-.907-hall)/9
            for k in range(9):
                y = hall+k*dy
                for j in range(7):
                    u = a+(z-a)*(j+.5)/7
                    panel(b.trim,p,u-.776,u+.776,y+dy*.657,y+dy*.681,.271,'zinc')
                    if (j+k)%5==2:
                        panel(b.trim,p,u-.698,u+.711,y+dy*.781,y+dy*.935,.24,'grille')
                w.face(b.stone,'ash',y+dy*.194,y+dy*.211,.481)
            shop_canopy(b,w)
            title(b,p,1109,top-4.634,.604,.679,labels=LABELS)
        else:
            grid(b,w,1109,a+1.411,z-1.411,hall,top-.622,6,9,'sand',.309,.348,.479)
            for k in (0,1):
                x = (a,z)[k]+(1 if k==0 else -1)*2.173
                b.trim.box(x,hall,.299,.138,top-hall,.193,'nickel',p,wall=True)
            if i==1:
                b.trim.box(0,w.ground,.46,5.689,4.533,.827,'basalt',p,wall=True)
                panel(b.trim,p,-2.537,2.537,w.ground,w.ground+3.776,.913,'grille')
                b.trim.box(0,w.ground+3.799,.719,6.228,.335,1.569,'nickel',p,wall=True)
        w.shelf(b.trim,'zinc',top-.286,.29,.538)


def daegeon(b,site):
    top = site['top']
    hall = site['street'][3]+4.812
    for i,w in walls(site):
        p,g = w.p,w.ground
        if w.w<2.702:
            return_wall(b,w,top,'basalt')
            continue
        slab(b,w,g-3.45,top,'titanium')
        if i in (2,3,4,6,8):
            storefront(b,w,g,hall,3,d=.174)
        if i==3:
            # Setback between two projecting corners. Horizontal sign
            # rails stay continuous across the individual office suites.
            w.face(b.glass,1111,hall,top-.861,.241,-1111)
            dy = (top-.861-hall)/7
            w.fins(b.trim,'nickel',hall,top-.861,12,.102,.218,True)
            for k in range(7):
                y = hall+dy*k
                w.shelf(b.stone,'basalt',y,dy*.376,.668)
                w.shelf(b.trim,'aluminium',y+dy*.364,.098,.728)
                w.face(b.trim,'nickel',y+dy*.788,y+dy*.813,.442)
                for j in range(6):
                    x = w.w*((j+.5)/6-.5)
                    b.trim.box(x,y+.176,.696,w.w/6-.124,.059,.083,'steel',p,wall=True)
            door(b,w,1111,LABELS,5.837,4.137,2.087,'steel',2,.54)
            for s in (-1,1):
                b.trim.box(s*7.394,g-.57,.438,.899,hall-g+.568,.756,'basalt',p,wall=True)
                b.lamp.box(s*7.391,g+.291,.846,.115,3.76,.083,'lamp',p,wall=True)
        elif i in (2,4):
            w.face(b.glass,1111,hall,top-.633,.213,-1111)
            for k in range(7):
                y = hall+(top-.633-hall)*k/7
                w.shelf(b.trim,'zinc',y,.995,.517)
            w.fins(b.trim,'coal',hall,top-.667,2,.114,.119)
        elif w.w>4.115:
            grid(b,w,1111,-w.w*.451,w.w*.451,hall,top-.614,round(w.w/2.61),7,
                 'titanium',.334,.258,.416)
            if i in (0,13):
                x = w.w*(.259 if i==0 else -.2)
                b.stone.box(x,hall,.256,2.632,top-hall,.476,'ivory',p,wall=True)
                for k in range(7):
                    y = hall+(top-.614-hall)*(k+.45)/7
                    panel(b.trim,p,x-.61,x+.61,y,y+.874,.513,'grille')
        w.shelf(b.stone,'basalt',top-.888,.868,.732)
        w.shelf(b.trim,'aluminium',top-.162,.166,.786)


if __name__=='__main__':
    block('cambridge',PANES,LABELS,{1108:yeongnim,1109:jeil,1110:cambridge,1111:daegeon},paint)
