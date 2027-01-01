"""North end of Gangnam Station. See station_facades.md for data and estimates."""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import os
import sys

from PIL import ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import UP, beam, direction, panel, region
from station_gangnam_crossing import awning, glass, lobby_doors, office_grid, screen, title, walls
from station_gangnam_north import BACKING, artwork, lantern, lintel, north_block, shutters
from station_gangnam_south import shop_level
from station_storeys import room_front

LABELS = {415:'대동빌딩', 419:'파고다타워', 421:'삼영빌딩',
          423:'한승빌딩', 651:'효봉빌딩', 429:'유창빌딩'}

PANES = {
    415: ((123,86,59),(246,214,168),11,13,2),
    419: ((26,53,64),(91,137,150),15,16,1),
    421: ((100,143,146),(192,218,218),5,14,1),
    423: ((42,63,79),(96,118,139),8,10,1),
    651: ((47,58,75),(101,117,138),8,14,1),
    429: ((78,121,136),(165,186,201),8,16,2),
}


def finish(tex):
    artwork(tex,'jade',871,2,150,150,0)
    d = ImageDraw.Draw(tex)
    # The Hangul title is part of the actual render, in the vertical panel
    # on the corner. The linked photo shows Roman lettering here.
    font = ImageFont.truetype(os.getenv('STATION_FONT','NotoSansKR-VF.ttf'),40)
    d.rectangle((512,640,565,766),(235,232,226))
    for j,t in enumerate('파고다'):
        d.text((539,661+42*j),t,font=font,anchor='mm',fill=(137,28,51))
    region('tower',512,640,54,126,1)
    for i,(key,rgb) in enumerate([('deck',(46,142,109)),('leaf',(65,104,57)),
                                   ('pine',(40,75,53)),('sun',(118,147,72))]):
        x = 566+i*55
        d.rectangle((x,640,x+54,765),rgb)
        region(key,x,640,55,126,5)
    # Concentric metal medallion inside the arch at Hanseung.
    d.rectangle((788,640,878,765),(23,38,49))
    for r,col in [(40,'#e0dbce'),(37,'#77603f'),(31,'#b39c78'),(27,'#594f46')]:
        d.ellipse((833-r,701-r,833+r,701+r),col)
    d.polygon([(813,716),(833,676),(853,716),(833,706)],fill='#eee2c7')
    region('crest',788,656,90,90,1)


def roof_box(b,site,x,z,w,d,key='deck'):
    top = site['top']
    b.stone.panel([(x+i*w,top+.028,z+j*d) for i,j in [
        (-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],UP,key)


def planter(b,x,y,z,length,depth,seed):
    """Shrubs on the sheltered roof terraces, with staggered irregular crowns."""
    rng = Random(seed)
    b.stone.box(x,y-.01,z,length,.42,depth,'sand')
    b.trim.box(x,y+.365,z,length+.076,.146,depth+.076,'ivory')
    b.trim.box(x,y+.481,z,length-.19,.044,depth-.19,'pine')
    n = round(length/1.57)
    for j in range(n):
        u = x+length*((j+.5)/n-.5)
        v = z+rng.uniform(-.18,.18)
        h = rng.uniform(1.27,2.3)
        rings = []
        for k,(radius,level) in enumerate([(.61,.2),(1.1,.47),(.71,.82),(.23,1)]):
            ring = []
            for i in range(7):
                a = i*2*pi/7+.41*k
                r = radius*rng.uniform(.76,1.16)
                ring.append((u+r*cos(a),y+level*h+rng.uniform(-.18,.19),v+r*sin(a)))
            rings.append(ring)
        for k,(low,hi) in enumerate(zip(rings,rings[1:])):
            for i in range(7):
                a = (i-.5)*2*pi/7+.41*(k+.5)
                tint = ('pine','leaf','leaf','sun')[k+rng.randint(0,1)]
                b.stone.panel([low[i-1],low[i],hi[i],hi[i-1]],(cos(a),k-1,sin(a)),tint)
        for i in range(7):
            b.stone.panel([rings[-1][i-1],rings[-1][i],(u,y+h+.1,v)],UP,'leaf')


def daedong(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.19
        if i not in (0,7,13,15,16):
            w.face(b.stone,'aluminium',lo,top,.337)
            continue
        # Bronze reflective wall, dark transoms and a pair of deep silver piers.
        base = lo+7.83
        shop_level(b,w,lo,base,round(w.w/1.75),'steel')
        glass(b,w,415,base,top-.54,band='coal',thick=.116,extent=.257)
        bays = 13 if i==0 else round(w.w/1.42)
        w.fins(b.trim,'coal',base,top-.51,bays,.074,.094,True)
        for j in range(11):
            y = base+(top-.54-base)*(j+.24)/11
            w.face(b.trim,'dark',y,y+.089,.211)
        w.shelf(b.stone,'nickel',top-.59,.62,.325)
        if i in (0,7,13,16):
            for side in (-1,1):
                u = side*(w.w*.5-(.47 if i==0 else 1.29))
                span = 1.31 if i==0 else 2.54
                b.stone.box(u,lo,.252,span,top-lo,.683,'ivory',p,wall=True)
                for j in range(14):
                    b.trim.box(u,top-.17-j*3.79,.565,span,.129,.129,'nickel',p,wall=True)
                if i==0:
                    b.stone.box(u,w.ground,.235,span,lo-w.ground,.57,'ivory',p,wall=True)
        if i==0:
            w.shelf(b.stone,'aluminium',lo-.12,.37,.475)
            title(b,p,415,lo+.46,.78,.544,labels=LABELS)
            lobby_doors(b,w,2)
            for u in (-3.53,3.53):
                b.stone.box(u,w.ground,.233,.81,3.9,.572,'ivory',p,wall=True)
                lantern(b,p,u,w.ground+1.56,.22,1.36,.62,2)
            lintel(b,w,lo-.34,7.84,'porcelain',1.26)
    roof_box(b,site,-.4,61,20,13)


def pagoda(b,site):
    """White perforated corners and tiers in front of dark, stepped spandrels."""
    top = site['top']
    base,cap = 13.16,top-5.58
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.03
        if w.w < 6:
            w.face(b.stone,'umber',lo,base,.405)
            w.face(b.stone,'porcelain',base,top,.463)
            continue
        front = i==15
        # The original silver curtain is retained as a backing at mid range.
        w.face(b.stone,'umber',lo,base,.41)
        w.face(b.glass,419,base,cap,.379,-419)
        w.face(b.stone,'ivory',cap,top,.47)
        for k in range(-6,7):
            b.trim.box(k*1.31,base,.408,.065,cap-base,.094,'coal',p,wall=True,ends=False)
        for j in range(15):
            y = base+(cap-base)*j/15
            w.shelf(b.trim,'aluminium',y,.197,.483,.35)
            # Alternating returns in the two-storey frame.
            step = .97 if j%2 else -.97
            b.stone.box(-step,y+.07,.488,13.65,.823,.246,'porcelain',p,wall=True)
            b.trim.box(0,y+1.32,.419,15.11,.063,.101,'steel',p,wall=True)
        for j in range(12):
            u = (j-5.5)*1.38
            panel(b.trim,p,u-.229,u+.229,cap+1.19,cap+2.94,.502,'dark')
            b.trim.box(u,cap+2.52,.531,.53,.056,.11,'nickel',p,wall=True)
        w.shelf(b.trim,'aluminium',top-.26,.314,.57)
        for side in (-1,1):
            x = side*(w.w/2-1.99)
            b.stone.box(x,w.ground,.19,3.94,base-w.ground,.64,'umber',p,wall=True)
            for j in range(3):
                a = x+(j-1)*.913
                panel(b.glass,p,a-.245,a+.245,lo+.17,base-1.34,.527,419,-419)
            b.stone.box(x,base,.379,3.99,top-base,.297,'ivory',p,wall=True)
            for j in range(15):
                y = base+(cap-base)*j/15
                for k in range(3):
                    u = x+(k-1)*.967
                    for yy,h,material in [(y+.18,.42,'steel'),(y+.77,.42,'steel'),(y+1.38,2.52,'dark')]:
                        panel(b.trim,p,u-.246,u+.246,yy,yy+h,.548,material)
                    panel(b.glass,p,u-.174,u+.174,y+1.52,y+3.75,.563,419,-419,
                          [(0,0),(.14,0),(.14,.065),(0,.065)])
            b.stone.box(side*(w.w/2-4.08),base,.49,.31,cap-base,.278,'porcelain',p,wall=True)
        # Four-sided perforated granite podium and tall shop windows.
        for j in range(3):
            x = (j-1)*5.25
            room_front(b,p,x-2.24,x+2.24,lo+.07,lo+1.67,.436,j+1,j==1)
            if not front or j!=1:
                for k in range(5):
                    a = x+(k-2)*.82
                    panel(b.glass,p,a-.249,a+.249,lo+2.72,lo+4.22,.427,419,-419)
        room_front(b,p,-7.39,7.39,base-2.64,base-.14,.43,3)
        for j in range(13):
            b.trim.box(j*1.233-7.398,base-2.74,.441,.11,2.68,.091,'umber',p,wall=True)
        if i in (15,8):
            # One corner blade stands a few cm proud of the flat grid.
            x = 9.74 if i==15 else -9.7
            b.trim.box(x,top-14.1,.513,3.19,13.83,.192,'ivory',p,wall=True)
            panel(b.trim,p,x-1.524,x+1.524,top-13.95,top-.43,.642,'tower')
        if front:
            for x in (-7.85,-2.58,2.58,7.85):
                b.stone.box(x,w.ground,.214,.58,lo-w.ground,.544,'umber',p,wall=True)
            lintel(b,w,lo-.24,4.77,'red',1.08)
            for x in (-5.23,5.23):
                b.trim.box(x,lo-.237,.506,4.66,.241,1.13,'red',p,wall=True)
            lobby_doors(b,w,2)
            title(b,p,419,lo+2.38,.98,.554,labels=LABELS)
            for x in (-7.25,7.25):
                b.trim.box(x,11.21,.523,.254,20,.36,'steel',p,wall=True)
            screen(b,lambda u,y,v=0:p(u,y,v+.186),13.09,11.86,17.34,0,'jade')
    # Formerly flat roof, now a perimeter service path and two green strips.
    roof_box(b,site,0,32,21.7,22,'titanium')
    for z in (24.52,39.96):
        planter(b,-.65,top,z,14.8,2.1,419+round(z))
    for x in (-9,7.56):
        b.stone.box(x,top-.036,32,1.46,.74,16.23,'ivory')


def samyeong(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.16
        if i!=0:
            w.face(b.stone,'cream',lo,top,BACKING)
            if w.w>5:
                shutters(b,w,421,lo,top-.37,7,.49,'ivory')
            continue
        base = 10.71
        shop_level(b,w,lo,base,12,'coal')
        glass(b,w,421,base,top-1.18,band='nickel',thick=.088,extent=.26)
        w.fins(b.trim,'aluminium',base,top-1.07,14,.098,.121,True)
        # Metal strip windows to the left, larger glass shop on the right.
        for j in range(5):
            y = base+(top-1.18-base)*(j+.5)/5
            b.stone.box(-5.69,y-.67,.33,12.99,1.469,.188,'ivory',p,wall=True)
            for k in range(7):
                b.trim.box(-11.97+k*1.79,y-.68,.412,.051,1.491,.055,'nickel',p,wall=True)
        w.shelf(b.stone,'ivory',top-1.2,1.233,.365)
        b.stone.box(-11.33,lo,.214,1.48,top-lo,.521,'porcelain',p,wall=True)
        b.stone.box(-10.08,lo,.22,.557,top-lo,.472,'coal',p,wall=True)
        title(b,p,421,base-.94,.73,.465,labels=LABELS)
        lobby_doors(b,w,2)
        awning(b,w,5.83,1.63,'steel')
    roof_box(b,site,8.9,2,6.5,18.91)


def hanseung(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.22
        cap,base = top-2.12,11.91
        if i!=0:
            w.face(b.stone,'cream',lo,top,BACKING)
            if w.w>5:
                office_grid(b,w,-w.w*.45,w.w*.45,lo+1.01,top-.96,
                            max(1,round(w.w/3.65)),10,423,.56,'cream')
            continue
        shop_level(b,w,lo,base,13,'nickel')
        w.face(b.stone,'cream',base,top,BACKING)
        for j in (-1,1):
            x = 8.52*j
            office_grid(b,w,x-3.77,x+3.77,base+.3,cap-.62,2,8,423,.49,'ivory')
            for k in (-1,0,1):
                b.stone.box(x+k*3.74,base,.342,.63,cap-base,.439,'cream',p,wall=True)
        panel(b.glass,p,-3.88,3.88,base,cap,.291,423,-423)
        for j in range(1,8):
            b.trim.box(0,base+j*(cap-base)/8,.312,8.09,.126,.156,'coal',p,wall=True)
        for side in (-1,1):
            b.stone.box(side*4.09,base,.374,.655,cap-base-4.21,.575,'ivory',p,wall=True)
        # Recessed round head, continuous soffit and a narrow offset archivolt.
        def arc(t,r):
            return cos(t)*r,cap-4.21+sin(t)*r
        for k in range(24):
            a,e = [pi*(k+j)/24 for j in (0,1)]
            x,y = arc(a,3.77)
            u,h = arc(e,3.77)
            b.stone.panel([p(x,y,.595),p(u,h,.595),p(u,cap,.595),p(x,cap,.595)],
                          direction(p),'ivory')
            outward = [p(-cos(a),0)[i]-p(0,0)[i] for i in range(3)]
            outward[1] = -sin(a)
            b.stone.panel([p(x,y,.273),p(u,h,.273),p(u,h,.595),p(x,y,.595)],outward,'sand')
            beam(b.trim,p,*arc(a,3.895),*arc(e,3.895),.636,.115,.155,'limestone')
        panel(b.trim,p,-1.344,1.344,cap-5.45,cap-2.762,.387,'crest')
        # Sloping cornice and the small triangular pediment.
        for sign in (-1,1):
            b.stone.panel([p(0,cap,.22),p(sign*11.12,cap,.22),p(0,top+.063,.22)],direction(p),'cream')
            beam(b.stone,p,0,top-.22,sign*11.51,cap-.1,.445,.36,.621,'limestone')
        w.shelf(b.trim,'limestone',cap-.21,.288,.646)
        w.shelf(b.trim,'sand',base-.47,.642,.67)
        title(b,p,423,base-1.44,.868,.473,labels=LABELS)
        lobby_doors(b,w,2)
        lintel(b,w,lo-.17,7.54,'ivory',1.79)
        for x in (-4.09,4.09):
            b.stone.box(x,w.ground,.14,.57,base-w.ground,.577,'cream',p,wall=True)
    roof_box(b,site,2.8,-26,17.9,21.16)
    for i in (-1,1):
        planter(b,3.56,top,-26+8.01*i,15.6,2.52,423+i)
    for z in (-30.42,-26,-21.68):
        planter(b,8.4,top,z,6.41,2.15,round(z))


def hyobong(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.26
        base = 11.81
        if w.w<4:
            w.face(b.stone,'basalt',lo,top,.256)
            continue
        shop_level(b,w,lo,base,max(3,round(w.w/1.71)),'steel')
        shutters(b,w,651,base,top-.67,8,.44,'basalt',.095,.395)
        w.fins(b.trim,'coal',base,top-.44,round(w.w/1.448),.074,.083)
        for j in range(8):
            y = base+(top-.67-base)*j/8
            w.face(b.trim,'steel',y+.7,y+.785,.406)
        w.shelf(b.trim,'basalt',top-.72,.746,.414)
        if i in (2,3):
            for j in (-1,1):
                b.stone.box(j*(w.w*.5-.95),w.ground,.276,1.944,base-w.ground,.742,'ivory',p,wall=True)
            w.shelf(b.stone,'porcelain',base-1.54,1.52,.574)
            title(b,p,651,base-1.38,1,.679,labels=LABELS)
            if i==3:
                lobby_doors(b,w,2)
                lintel(b,w,lo,5.65,'porcelain',1.61)
    # The pale lattice frames the perimeter of the roof equipment.
    for x in (-7.56,-3.78,0,3.78,7.56):
        for z in (-56.84,-45.16):
            b.stone.box(x,top,z,.321,1.897,.367,'ivory')
        b.stone.box(x,top+1.67,-51,.342,.324,12.07,'ivory')
    for z in (-56.84,-53.92,-48.08,-45.16):
        b.stone.box(0,top+1.61,z,15.54,.369,.324,'ivory')


def yuchang(b,site):
    top = site['top']
    for i,w in walls(site):
        p,lo = w.p,w.ground+4.18
        base = lo+3.86
        shop_level(b,w,lo,base,round(w.w/1.59),'nickel',1)
        w.face(b.stone,'limestone',base,top,.178)
        n = 11 if i in (1,3) else 6
        sides = w.w/2-.65
        office_grid(b,w,-sides,sides,base+.49,top-.88,n,8,429,.435,'ivory')
        w.shelf(b.stone,'limestone',top-.69,.72,.494)
        if i==3:
            title(b,p,429,base-.99,.82,.435,labels=LABELS)
            lobby_doors(b,w,2)
            lintel(b,w,lo,6.23,'nickel',1.48)
            for x in (-11.76,11.76):
                b.trim.box(x,lo,.341,.36,top-lo,.575,'limestone',p,wall=True)
    roof_box(b,site,2,-84,16,31)


if __name__ == '__main__':
    north_block('pagoda',PANES,LABELS,{
        415:daedong,419:pagoda,421:samyeong,423:hanseung,651:hyobong,429:yuchang,
    },finish,True)
