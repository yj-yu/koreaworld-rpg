"""Teheran-ro 113, 115 and 117. White panels, punched stone and a metal screen."""
from math import cos, sin
from random import Random
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from PIL import ImageDraw
from station_facades import beam, panel, region, scale
from station_gangnam_crossing import title, walls
from station_teheran import block, door, grid, pane, pier, return_wall, slab, storefront

LABELS = {1113:'목화밀라트',1115:'서림빌딩',1117:'KB손해보험'}
PANES = {
    1113: ((70,102,115),(149,180,176),17,9,1),
    1115: ((33,57,79),(103,120,131),12,6,1),
    1117: ((23,55,88),(104,147,186),17,32,1),
    1170: ((37,76,110),(136,165,182),17,16,1),
    1171: ((23,37,57),(64,97,117),2,16,1),
    1150: ((17,36,52),(75,104,118),3,9,1),
}


def paint(tex):
    d = ImageDraw.Draw(tex)
    rng = Random(113)
    # A bank of tiny ivy leaves with warmer growing tips. Each cluster
    # occupies a separate tile so its edge is picked up by the geometry.
    for i in range(4):
        x0,y0 = 867+(i%2)*78,3+(i//2)*76
        col = [(39,66,39),(55,79,37),(67,96,46),(64,82,48)][i]
        d.rectangle((x0,y0,x0+76,y0+74),scale(col,.51))
        for j in range(325):
            x,y,r = x0+rng.randint(5,70),y0+rng.randint(4,68),rng.randint(1,4)
            t = rng.uniform(.46,1.38)*(1.17-(y-y0)/191)
            d.polygon([(x-r,y-r/2),(x,y-r),(x+r,y),(x,y+r+1)],scale(col,t))
            d.line((x-r,y-1,x,y-r),scale(col,t*1.28))
        region('leaf'+str(i),x0,y0,76,74,1.5)
    # Folded aluminium. Horizontal joints carry a thin shadow.
    for i in range(5):
        for j in range(6):
            a,y = 867+31*i,160+24*j
            d.rectangle((a,y,a+30,y+23),scale((217,221,220),rng.uniform(.958,1.032)))
            d.line((a,y,a+30,y),(142,149,158))
            d.line((a,y,a,y+23),(167,171,177))
    region('silver',867,160,155,144,.5)


def ivy(b,p,x,y,d,width,seed):
    rng = Random(seed)
    count = round(width/.304)
    for j in range(count):
        left = x+width*(j/count-.5)
        a,c = left-.073,left+width/count+.07
        h = y+rng.uniform(-.103,.097)+.052*sin(j*.831)
        length = rng.uniform(.33,.74)+.58*cos(j*.33)**2
        if rng.random()<.24:
            length *= 1.73
        f = d+rng.uniform(.01,.16)
        mid = (a+c)/2
        normal = tuple(u-v for u,v in zip(p(0,0,1),p(0,0,0)))
        b.stone.panel([p(a,h-length*.74,f),p(mid+.09,h-length,f+.071),
                       p(c,h+.15,d),p(a,h+.092,d)],normal,'leaf'+str(j%3))
        b.stone.panel([p(a,h-length*.52,f+.04),p(c,h-length*.16,f+.084),
                       p(c,h+.123,d+.071),p(a,h+.092,d+.05)],normal,'leaf3')
        if j%7==1 or (seed==113 and j>count-6) or (seed==226 and j%11<4):
            # Thin, untidy runners that hang free from the main carpet.
            length *= 1.78 if seed in (113,226) else 1.23
            for k in range(1,9):
                u = mid+.091*sin(j+k*.65)
                yy = h-length*(.06+.108*k)
                r = .135-.009*k
                b.stone.panel([p(u-r,yy,f+.116),p(u+.028,yy-r*1.62,f+.177),
                               p(u+r,yy,f+.151),p(u,yy+length*.119,f+.105)],normal,'leaf'+str((j+k)%4))
        for k in range(7):
            a0 = left+rng.uniform(-.036,.369)
            z = f+rng.uniform(.112,.157)
            r = rng.uniform(.046,.135)
            level = h-rng.uniform(.03,.79)*length
            b.stone.panel([p(a0-r,level,z),p(a0,level-r,z+.108),
                           p(a0+r,level,z),p(a0,level+r,z-.036)],normal,'leaf'+str(rng.randrange(4)))


def mokhwa(b,site):
    top = site['top']
    base = site['street'][0]
    y0 = base+9.65
    for i,w in walls(site):
        p = w.p
        if i in (0,1,3):
            storefront(b,w,w.ground,y0,i+1,rim='steel',reflect=1171)
        else:
            slab(b,w,w.ground-3,y0,'titanium')
        slab(b,w,y0,top,'silver')
        count = 1 if i in (0,2) else 2
        width = 9.53 if count==1 else 10.14
        dy = (top-.45-y0)/17
        # Groups of three pale windows with ventilation sashes, flanked
        # by narrow green glass joints and almost blank end panels.
        for side in range(count):
            centre = (side-(count-1)/2)*13.77
            a,z = centre-width/2,centre+width/2
            grid(b,w,1113,a,z,y0,top-.45,3,17,'silver',.359,.17,.243)
            for j in range(3):
                u = a+(j+.73)*width/3
                b.trim.box(u,y0,.233,.097,top-y0-.45,.101,'nickel',p,wall=True,ends=False)
                for k in range(17):
                    y = y0+dy*(k+.733)
                    panel(b.trim,p,u,u+.48,y,y+.06,.277,'steel')
                    if (k+side+2*j)%5==1:
                        panel(b.trim,p,u,u+.481,y+.048,y+.556,.285,'grille')
            for sign in (-1,1):
                x = centre+sign*(width/2+.71)
                pane(b,w,1113,x-.594,x+.594,y0,top-.12,.285,.23,.41)
                b.trim.box(x,y0,.334,.082,top-y0,.124,'nickel',p,wall=True,ends=False)
                b.stone.box(x+sign*.756,y0,.46,.352,top-y0,.715,'silver',p,wall=True)
        for sign in (-1,1):
            a = (count-1)*6.885+width/2+1.609
            z = w.w/2+.323
            b.stone.box(sign*(a+z)/2,y0,.426,z-a,top-y0,.626,'silver',p,wall=True)
        for k in range(0,18,3):
            y = y0+dy*k-.109
            w.shelf(b.trim,'steel',y,.171,.893)
            w.face(b.trim,'nickel',y+.086,y+.184,.911)
        w.shelf(b.stone,'silver',y0-1.09,1.164,1.059)
        w.shelf(b.trim,'nickel',top-.19,.205,.939)
        if i==0:
            door(b,w,1113,LABELS,7.84,4.18,1.962,'steel',2,.526)
            for sign in (-1,1):
                x = sign*4.267
                b.stone.box(x,base-.518,.561,.679,10.092,1.218,'ivory',p,wall=True)
                b.stone.box(sign*5.432,base-.72,.553,1.963,1.461,1.149,'titanium',p)
                ivy(b,p,sign*5.432,base+.907,1.075,1.811,seed=60+sign)
            b.stone.box(0,base+5.12,.58,9.126,.572,1.175,'silver',p,wall=True)
            ivy(b,p,-.31,base+5.546,1.213,8.743,seed=113)
            for k in range(6):
                ivy(b,p,4.163+.167*sin(k),base+5.233-.71*k,1.19,.924,seed=32+k)
            ivy(b,p,2.7,y0-.037,1.12,12.344,seed=226)
        if i==1:
            b.stone.box(-1.83,y0-2.382,.831,16.61,1.376,1.822,'ivory',p,wall=True)
            ivy(b,p,-2.6,y0-1.129,1.821,9.72,seed=331)


def seorim(b,site):
    top = site['top']
    low = site['street'][11]
    y0 = low+12.706
    for i,w in walls(site):
        p,g = w.p,w.ground
        if w.w<2.65:
            return_wall(b,w,top,'sand')
            continue
        slab(b,w,g-3,top,'sand')
        if i in (8,11,13,5,18):
            storefront(b,w,g,y0,2,reflect=1150,d=.168)
        if i in (8,11,13,25):
            if i in (11,25):
                grid(b,w,1115,-w.w*.5,w.w*.5,y0,top-.495,6,12,'ivory',.463,.214,.424)
            else:
                # Two glazing bays break up the otherwise punched facade.
                w.face(b.glass,1115,y0,top-.678,.212,-1115)
                for k in range(12):
                    y = y0+(top-y0-.678)*k/12
                    w.shelf(b.stone,'ivory',y,.884,.473)
                    w.face(b.trim,'steel',y+.882,y+.992,.49)
                w.fins(b.trim,'aluminium',y0,top-.678,3,.098,.14)
                for s in (-1,1):
                    b.stone.box(s*(w.w/2-.307),y0,.251,.602,top-y0,.481,'sand',p,wall=True)
            if i!=25:
                # A stepped set of display windows on the three lower floors.
                d = .836 if i==11 else 1.303
                gap = 4.392 if i==11 else 0
                a,z = w.limits(d)
                pane(b,w,1150,a,z,low+gap,y0-.338,d)
                for k in range(1,5):
                    b.trim.box(a+(z-a)*k/5,low+gap,d+.026,.07,y0-.35-low-gap,.14,'steel',p,wall=True)
                w.shelf(b.trim,'coal',y0-.66,.749,d+.229)
                w.face(b.trim,'red',y0-.357,y0-.128,d+.253)
                for k in (1,2):
                    w.shelf(b.trim,'nickel',low+k*4.371,.216,d+.116)
            if i==11:
                door(b,w,1115,LABELS,5.472,4.123,2.091,'coal',1,.496)
                title(b,p,1115,top-3.21,1.095,.648,labels=LABELS)
        elif w.w>5:
            grid(b,w,1115,-w.w*.39,w.w*.39,y0,top-.91,round(w.w/2.32),12,'sand')
        w.shelf(b.trim,'nickel',top-.19,.235,.523)


def blade(b,w,x,base,cap,lift,sign):
    """Folded fins project above the roof. Split the polished edges so the
    light can reach one face while the neighbour stays in shade."""
    p = w.p
    high = cap+lift
    b.trim.box(x,base,.383,.396,high-base,.444,'steel',p,wall=True)
    b.trim.box(x,base,.662,.201,high-base,.321,'aluminium',p,wall=True)
    for s in (-1,1):
        y = high-(1.064 if sign==s else 2.071)
        u = x+s*.228
        # Each step returns onto the roof. The narrow ribs are
        # closed at the back as well, visible from the pedestrian bridge.
        b.trim.box(u,cap-2.634,.143,.226,2.634+y-cap,1.239,'aluminium',p)
        b.trim.box(x+s*.293,cap-.352,.787,.112,y-cap+.388,.128,'porcelain',p)
        b.trim.box(x+s*.399,cap-3.991,.357,.168,3.151+y-cap,.51,'nickel',p)
        b.trim.box(x+s*.208,base,.487,.133,y-base,.367,'nickel',p,wall=True)
        b.trim.box(x+s*.223,base,.693,.083,y-base,.095,'porcelain',p,wall=True)
        # A small fillet of exposed dark glass separates the paired strips.
        u = x+s*.342
        b.trim.box(u,base,.303,.065,cap-base,.266,'steel',p,wall=True)
    b.trim.box(x,cap-4.523,.146,.304,high-cap+4.523,1.517,'aluminium',p)
    b.trim.box(x,high-.087,.145,.327,.09,1.554,'porcelain',p)
    b.trim.box(x,cap-.25,.936,.119,high-cap+.24,.112,'porcelain',p)


def bank_wall(b,w,i,low,top):
    p = w.p
    key = 1117 if i==1 else 1170
    n = 8 if i==1 else max(2,round(w.w/5.56))
    cap = top-.24
    w.face(b.glass,key,low,cap,.196,-key)
    # Four glass modules per structural bay, two different planes of silver
    # between the floors, and a heavier projecting joint every four storeys.
    w.fins(b.trim,'nickel',low,cap,n*4,.061,.104)
    dy = (cap-low)/17
    for k in range(17):
        y = low+dy*k
        if k%4==0:
            w.shelf(b.trim,'steel',y-.167,.387,.424,.183)
            w.shelf(b.trim,'aluminium',y-.142,.139,.606,.412)
            w.shelf(b.trim,'nickel',y+.175,.129,.622,.412)
            if i==1:
                w.face(b.trim,'bronze',y+.021,y+.132,.565)
        else:
            w.shelf(b.trim,'steel',y,.104,.347,.178)
        for off in (-.426,.559):
            if y+off>low:
                w.face(b.trim,'aluminium',y+off,y+off+.052,.315)
    for k in range(n+1):
        x = (w.w-.238)*(k/n-.5)
        if i in (1,11) and 0<k<n:
            blade(b,w,x,low,cap,3.684+(k%4==0)*.739,1 if k>n/2 else -1)
        elif k in (0,n):
            b.trim.box(x,low,.348,.263,top-low,.468,'nickel',p,wall=True)
        else:
            b.trim.box(x,low,.389,.224,top-low+1.22,.449,'aluminium',p,wall=True)
    w.shelf(b.trim,'nickel',top-.261,.262,.357)
    for k in range(n):
        x = (w.w-.238)*((k+.5)/n-.5)
        panel(b.trim,p,x-w.w/(2*n)+.273,x+w.w/(2*n)-.273,
              cap-.032,top+.623,.244,'grille')


def insurance(b,site):
    top = site['top']
    hall = site['street'][1]+9.148
    for i,w in walls(site):
        p,g = w.p,w.ground
        if i not in (0,1,2,11):
            return_wall(b,w,top,'silver')
            if w.w>4.1:
                # Slit windows and a folded edge on the north service core.
                x = w.w*.23
                pane(b,w,1170,x-.755,x+.755,hall,top-.23,.184,.4,.55)
                for j in (-1,1):
                    b.trim.box(x+j*.809,hall,.296,.13,top-hall+1.21,.496,'aluminium',p,wall=True)
            continue
        bank_wall(b,w,i,hall,top)
        storefront(b,w,g,hall,1,rim='nickel',reflect=1171)
        w.shelf(b.trim,'steel',hall-.732,.653,.799)
        w.face(b.trim,'aluminium',hall-.219,hall-.105,.821)
        cols = 8 if i==1 else max(2,round(w.w/5.56))
        for j in range(cols+1):
            x = (w.w-.714)*(j/cols-.5)
            if i==1 and j==4:
                continue
            pier(b,p,x,g-.819,.641,hall-g+.76,.373,'nickel',12)
            pier(b,p,x,g-.572,.641,1.285,.414,'coal',12)
            pier(b,p,x,g+.678,.641,.134,.431,'aluminium',12)
            b.trim.box(x,hall-.613,.594,1.03,.497,1.068,'steel',p,wall=True)
        if i!=1:
            continue
        door(b,w,1117,LABELS,9.786,4.77,3.52,'steel',2,0)
        # Long stainless head with a finer gold address line at eye level.
        b.trim.box(0,g+4.76,1.95,12.846,.702,3.841,'coal',p,wall=True)
        b.trim.box(0,g+5.4,1.95,12.991,.182,3.945,'aluminium',p,wall=True)
        title(b,p,1117,g+4.881,.501,3.912,labels=LABELS)
        for s in (-1,1):
            b.trim.box(s*4.812,g+4.866,3.892,3,.049,.069,'gold',p)
            for j in range(4):
                x = s*(1.59+j*1.261)
                beam(b.trim,lambda a,h,d:p(x+d,h,a),.42,hall-.528,3.529,g+5.56,0,
                     .068,.077,'nickel')
        title(b,p,1117,hall-2.606,1.067,.764,x=14.026,labels=LABELS)
        for j in range(8):
            x = w.w*((j+.5)/8-.5)
            b.lamp.box(x,hall-.787,.69,w.w/8-.931,.084,.189,'lamp',p,wall=True)


if __name__=='__main__':
    block('kb',PANES,LABELS,{1113:mokhwa,1115:seorim,1117:insurance},paint)
