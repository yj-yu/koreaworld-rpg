"""Kukkiwon intersection, Teheran-ro 119 under construction and 121.

The November site view supplies the formwork sequence, red screens and
external hoist. The crane pose, rear faces and safety markings are estimates.
"""
from math import cos, pi, sin
from random import Random
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from mathutils import Vector
from PIL import ImageDraw
from station_facades import beam, frame, panel, region, scale
from station_gangnam_crossing import title, walls
from station_roofs import plant_room
from station_teheran import block, door, grid, pane, return_wall, slab, storefront

LABELS = {1119:'안전제일',1121:'원빌딩',1190:'공사 중',1191:'출입 금지'}
PANES = {
    1121: ((46,70,79),(113,148,155),12,6,1),
    1210: ((31,64,80),(104,136,149),3,9,1),
    1190: ((26,39,42),(57,75,86),1,2,1),
}


def paint(tex):
    rng = Random(774)
    d = ImageDraw.Draw(tex)
    # Uneven tarpaulins, mesh and re-used wood-grain concrete forms.
    for i,(key,col) in enumerate([
        ('cloth',(179,163,149)), ('slab',(177,172,158)),
        ('net',(128,49,53)), ('screen',(48,117,92)),
    ]):
        u,y = 433+204*(i%2),3+218*(i//2)
        for j in range(211):
            for k in range(198):
                if i==0:
                    fold = k*.85+j*1.14
                    light = .96+.071*sin(fold*.16)+.037*cos(fold*.54)+.047*sin(k*.18)
                    light *= .79+.21*min(1,j/33,k/8,(198-k)/7)
                elif i==1:
                    light = .934+.044*sin(k*.146)+.014*cos(j*.53)
                    if k%49==0 or j%70==0:
                        light *= .68
                    if (k%49-9)**2+(j%35-14)**2<3:
                        light *= .631
                else:
                    light = .74+.052*sin(.066*k)+.046*cos(.104*j)
                    light *= 1.16 if k%3==0 or j%4==0 else 1
                    light *= .68 if k%39<3 or j%70<3 else 1
                d.point((u+k,y+j),scale(col,light*rng.uniform(.927,1.08)))
        if i==0:
            for k in (0,99,197):
                d.line((u+k,y,u+99,y+210),(111,89,68),1)
        region(key,u,y,198,211,.72)
    for i,key in enumerate(('lightstrap','hazard')):
        x,y = 435+i*203,454
        d.rectangle((x,y,x+192,y+58),(201,53,28) if not i else (29,29,27))
        for j in range(5):
            a = x+40*j
            d.polygon([(a,y+46),(a+18,y+46),(a+33,y+10),(a+15,y+10)],
                      (227,214,182) if not i else (229,171,31))
        region(key,x+2,y+10,190,36,.5)


def tower_crane(b,site):
    c = site['crane']
    base = site['top']
    p = frame(c['x'],c['z'],c['yaw'])
    high = base+c['bearing']
    run,reach,slope = c['length'],c['counter'],c['slope']
    def bar(start,end,size,key='gold'):
        a = Vector(start)
        v = Vector(end)-a
        span = v.length
        v.normalize()
        axis = v.cross(Vector((0,1,0) if abs(v.y)<.95 else (0,0,1))).normalized()
        side = axis.cross(v)
        def pose(x,y,z):
            return p(*(a+x*side+y*v+z*axis))
        b.trim.box(0,0,0,size,span,size,key,pose,ends=False)
    # Shoes and the triangulated tower. The ladder is on the inner face.
    for s in (-1,1):
        for t in (-1,1):
            b.stone.box(.84*s,base,.84*t,.58,.25,.58,'slab',p)
            b.trim.box(.84*s,base,.84*t,.14,high-base,.14,'gold',p)
    for j in range(7):
        y = base+.31+(high-base-.33)*j/7
        h = (high-base-.33)/7
        for k in range(4):
            def side(u,y):
                a = k*pi/2
                return u*cos(a)-.84*sin(a), y, u*sin(a)+.84*cos(a)
            bar(side(-.84,y),side(.84,y),.091)
            bar(side(-.84,y),side(.84,y+h),.086)
            bar(side(.84,y),side(-.84,y+h),.069)
        for k in range(5):
            b.trim.box(.56,y+h*k/5,.07,.074,.055,.62,'zinc',p)
    # Turntable and cab overlooking the load, with two panes of blue glass.
    b.trim.box(0,high-.489,0,3.02,.62,3.021,'steel',p)
    b.trim.box(.08,high+.108,.112,3.14,.482,3.32,'gold',p)
    b.trim.box(.151,high-.243,1.968,2.48,3.089,1.035,'gold',p)
    panel(b.glass,p,-.926,1.17,high+.667,high+2.666,2.511,1190,-1190)
    b.trim.box(.134,high+.666,2.526,.114,2.028,.098,'steel',p)
    b.trim.box(.153,high+2.784,1.98,2.67,.142,1.226,'linen',p)
    b.trim.box(-reach/2,high-.132,0,reach,.394,2.004,'gold',p)
    for j in range(4):
        b.stone.box(-reach+.361+.592*j,high-.856,0,.573,1.961,2.101,'slab',p)
    for sign in (-1,1):
        bar((-reach,high+.934,.926*sign),(-1,high+.934,.926*sign),.076)
        for j in range(6):
            b.trim.box(-reach+j*1.33,high+.235,sign*.926,.067,.732,.081,'gold',p)
        bar((-reach+1.073,high+1.054,sign*.858),(-.44,high+7.45,.27*sign),.06,'steel')
        bar((-1.018,high+.352,.822*sign),(-.44,high+7.45,.27*sign),.171)
        bar((1.737,high+.352,.868*sign),(-.44,high+7.45,.27*sign),.134)
    # Luffing jib, service walkway, reeved cables, a striped travelling block.
    depth = c['depth']
    def rib(u,s):
        return u,high+slope*u+(.086 if s else depth-.06),s*.69
    for i in range(15):
        u,v = run*i/15,run*(i+1)/15
        paint = 'linen' if i//3%2 else 'gold'
        bar(rib(u,0),rib(v,0),.137,paint)
        bar(rib(u,-1),rib(u,1),.1,paint)
        for s in (-1,1):
            bar(rib(u,s),rib(v,s),.135,paint)
            bar(rib(u,s),rib((u+v)/2,0),.082,paint)
            bar(rib(v,s),rib((u+v)/2,0),.082,paint)
    for end in (run*.54,run):
        bar((-.44,high+7.45,0),rib(end,0),.055,'steel')
    b.lamp.box(run,high+run*slope+1.48,0,.21,.179,.239,'orange',p)
    hook = run*.675
    for s in (-1,1):
        b.trim.box(hook+s*.229,high-6.2,0,.037,6.2+hook*slope,.041,'coal',p)
    b.trim.box(hook,high-6.449,0,.876,.81,.33,'gold',p)
    panel(b.trim,p,hook-.417,hook+.417,high-6.34,high-5.8,.174,'hazard')
    for j in range(7):
        def tip(k):
            a = k*pi*1.45/7
            return hook+.28*sin(a),high-6.704+.31*cos(a),0
        bar(tip(j),tip(j+1),.077,'steel')


def unfinished_roof(b,site,index):
    if index!=1119:
        return plant_room(b,site,index)
    x,z,w,d,h = site['plant']
    y = site['top']
    # The unfinished headhouse has no in-service equipment or lit windows.
    b.stone.box(x,y-.064,z,w,h+.064,d,'slab')
    for i in range(2):
        b.trim.box(x,y+i*2.134,z+d/2,w+.34,.199,.43,'zinc')
    for j in range(6):
        b.trim.box(x-w/2+.5+j*1.542,y+h-.13,z-d/2+.222,.069,.684,.079,'umber')
    for i,wall in walls(site):
        if wall.w<1.5:
            continue
        p = wall.p
        for level in (.316,1.139):
            b.trim.box(0,y+level,-.286,wall.w-.473,.069,.066,'orange',p,ends=False)
        count = round(wall.w/2.16)
        for k in range(count+1):
            b.trim.box((wall.w-.445)*(k/count-.5),y,-.284,.071,1.178,.072,'zinc',p,ends=False)
    for j in range(6):
        b.stone.box(-18+j*1.087,y,4.98,.975,.41+j%3*.087,3.321,'slab',frame(0,0,.086))
    # Tie rods, temporary formwork and bundled lengths of rebar.
    for i in range(12):
        b.trim.box(-24.46+i*.122,y+.026,3.648,.082,.13,5.202,'umber')
    for z0 in (1.994,5.302):
        b.trim.box(-23.771,y+.172,z0,1.594,.051,.063,'nickel')
    for i in range(4):
        for j in range(5):
            b.trim.box(-8.348+.462*j,y+.014+i*.102,6.293,.376,.085,3.352,'gold')
    for i in range(2):
        for j in range(8):
            b.trim.box(-9+.223*j,y+h-.042,-7.78+7.352*i,.074,.814,.087,'umber')
    tower_crane(b,site)


def hoist(b,w,low,high,step):
    p = w.p
    x = w.w*.307
    # Two cages, one landing on each side of the mast.
    for k in range(1,20):
        y = low+step*k
        for s in (-1,1):
            u = x+s*1.089
            b.trim.box(u,y+.38,.916,1.482,step-.891,.549,'bronze',p,wall=True)
            panel(b.trim,p,u-.598,u+.598,y+.575,y+step-.861,1.221,'grille')
            b.trim.box(u,y+.31,1.104,1.596,.16,1.482,'gold',p,wall=True)
            for side in (-1,1):
                b.trim.box(u+.718*side,y+.396,1.237,.068,step-.898,.093,'gold',p)
            if (s==-1 and k==7) or (s==1 and k==16):
                b.trim.box(u,y+.38,1.799,1.702,2.645,1.61,'gold',p)
                panel(b.trim,p,u-.714,u+.714,y+1.047,y+2.689,2.613,'grille')
                panel(b.trim,p,u-.806,u+.806,y+.51,y+.836,2.624,'hazard')
        for j in range(3):
            a = x-.291 if j%2 else x+.291
            beam(b.trim,p,a,y+step*j/3,2*x-a,y+step*(j+1)/3,1.698,.074,.085,'steel')
    for s in (-1,1):
        b.trim.box(x+s*.289,low+step,1.704,.114,high-low-step+3.21,.22,'zinc',p)
    b.trim.box(x,low+step-.081,1.139,4.028,.362,2.144,'coal',p)
    panel(b.trim,p,x-1.888,x+1.888,low+step+.036,low+step+.251,2.238,'hazard')
    for j in range(4):
        b.trim.box(x,high+j*.924,1.713,.588,.079,.132,'steel',p)


def deck(b,w,base):
    p = w.p
    # Folded scaffold net and outriggers at the street entry.
    a,z = -w.w/2+.31,.481
    h = base+16.41
    panel(b.stone,p,a,z,base+2.71,h,1.024,'net')
    for i in range(8):
        x = a+(z-a)*i/7
        b.trim.box(x,base+2.547,.966,.086,13.86,.121,'umber',p)
    for y in (base+8.64,base+15.716):
        b.trim.box((a+z)/2,y,1.354,z-a+.67,.147,1.049,'umber',p)
        b.stone.box((a+z)/2,y+.091,1.769,z-a+.741,1.482,.19,'net',p,wall=True)
        for i in range(4):
            x = a+(z-a)*i/3
            beam(b.trim,lambda u,v,d:p(x+d,v,u),.51,y+1.822,1.854,y,0,.063,.064,'steel')
    # Light gauge cladding rails have reached a few floors higher.
    for i in range(10):
        x = a+(z-a)*i/9
        b.trim.box(x,h,.626,.099,20.422,.099,'nickel',p)
    for j in range(14):
        b.trim.box((a+z)/2,h+j*1.527,.555,z-a,.096,.133,'aluminium',p,wall=True)
    title(b,p,1119,base+6.85,.994,1.222,x=-6.165,labels=LABELS)
    # Set the site entrance on its walking anchor, just outside the fence.
    # Thin fixing rails sit inside the fence rather than on the approach.
    w.shelf(b.stone,'ivory',base-2.61,7.016,.733)
    project = w.p
    p = lambda x,y,v:project(x,y,v-.60)
    for i in range(16):
        x = w.w*(i/16-.5)
        b.trim.box(x,base-1.276,1.351,.067,5.326,.109,'nickel',p,wall=True)
        if i in (1,2,10,11,12,15):
            panel(b.trim,p,x+.067,x+w.w/16-.049,base+.427,base+3.619,1.373,'terracotta')
    w.face(b.trim,'red',base+.247,base+.384,.796)
    w.shelf(b.trim,'nickel',base+4.305,.145,.871)
    b.trim.box(0,base-.628,1.402,4.46,4.329,.174,'steel',p,wall=True)
    for s in (-1,1):
        b.trim.box(s*1.077,base-.528,1.493,2.051,4.117,.116,'grille',p,wall=True)
        panel(b.trim,p,s*1.059-.965,s*1.059+.965,base+.668,base+.926,1.582,'hazard')
        title(b,p,1190 if s<0 else 1191,base+1.74,.334,1.613,x=s*1.083,labels=LABELS)
        b.lamp.box(s*2.154,base+3.752,1.565,.207,.209,.219,'orange',p)
    b.trim.box(0,base+3.781,1.323,4.878,.174,1.057,'aluminium',p)
    panel(b.lamp,p,-1.59,1.59,base+3.789,base+3.828,1.884,'lamp')


def construction(b,site):
    low,top = site['street'][1],site['top']
    dy = (top-low)/20
    for i,w in walls(site):
        p = w.p
        slab(b,w,low-3.18,top,'slab')
        if i in (3,4):
            continue
        a,z = w.limits(.176)
        if i in (0,2):
            x = (1 if i==0 else -1)*w.w*.181
            a,z = (a,x) if i==0 else (x,z)
            for j in range(2,20):
                u = x+3.45*(1 if i==0 else -1)
                panel(b.stone,p,u-.258,u+.258,low+dy*j+1.11,low+dy*j+1.918,.154,'coal')
        n = 2 if w.w>9 else 1
        for j in range(n+1):
            x = a+(z-a)*j/n
            b.stone.box(x,low-1,.341,.613,top-low+1.532,.571,'slab',p,wall=True)
        for j in range(20):
            y = low+dy*j
            b.stone.box((a+z)/2,y,.301,z-a,.594,.568,'slab',p,wall=True)
            for k in range(n):
                u,v = a+(z-a)*k/n,a+(z-a)*(k+1)/n
                mat = 'cloth' if i==1 and j>=3 else 'basalt' if j>=2 else 'coal'
                panel(b.stone,p,u,v,y+.502,y+dy,.177,mat)
                panel(b.stone,p,u,v,y+.573,y+1.116,.417,'screen')
                b.trim.box((u+v)/2,y+1.281,.452,v-u,.068,.108,'orange' if i!=1 else 'teal',p)
            if i in (0,1,2) and j in (4,8,12,16):
                # Cantilevered catch fans. The outer rail sits higher.
                mat = 'steel' if i==1 else 'ink'
                b.trim.panel([p(a,y,.582),p(z,y,.582),p(z,y+.421,1.841),p(a,y+.421,1.841)],(0,1,0),mat)
                b.trim.panel([p(z,y,.562),p(a,y,.562),p(a,y+.421,1.841),p(z,y+.421,1.841)],(0,-1,0),mat)
                b.trim.box((a+z)/2,y+.412,1.838,z-a,.104,.092,'nickel',p)
                for t in range(5):
                    x = a+(z-a)*t/4
                    beam(b.trim,lambda u,h,v:p(x+v,h,u),.36,y-1.16,1.859,y+.404,0,.088,.084,'steel')
        b.stone.box((a+z)/2,top-.131,.319,z-a,.679,.576,'slab',p,wall=True)
        if i==1:
            hoist(b,w,low,top,dy)
            deck(b,w,low)
        else:
            w.shelf(b.stone,'ivory',low-2.61,7.018,.733)


def won(b,site):
    top = site['top']
    low = site['street'][1]
    hall = low+10.915
    for i,w in walls(site):
        p = w.p
        if w.w<2.92:
            return_wall(b,w,top,'sand')
            continue
        slab(b,w,w.ground-2.7,top,'ivory')
        if i in (1,7,9,12):
            storefront(b,w,w.ground,hall,i,reflect=1210,d=.152)
        if i==1:
            w.face(b.glass,1121,hall,top-.678,.231,-1121)
            w.fins(b.trim,'steel',hall,top-.678,6,.11,.26,True)
            for k in range(12):
                w.shelf(b.stone,'titanium',hall+(top-.678-hall)*k/12,1.169,.429)
            for s in (-1,1):
                b.stone.box(s*4.224,hall,.341,.885,top-hall,.572,'ivory',p,wall=True)
            door(b,w,1121,LABELS,5.881,4.231,2.265,'nickel',1,.515)
            title(b,p,1121,top-4.123,.837,.588,labels=LABELS)
        elif w.w>4.4:
            a,z = -w.w/2,w.w/2
            if i==12:
                a += 3.017
            if i==9:
                z -= 5.512
            grid(b,w,1121,a+.14,z-.14,hall,top-.643,round((z-a)/2.438),12,'ivory',.347,.216,.398)
            for j in range(4):
                w.shelf(b.trim,'nickel',hall+(top-.643-hall)*j/4,.131,.416)
        w.shelf(b.stone,'titanium',top-.484,.461,.528)
        w.shelf(b.trim,'nickel',top-.067,.227,.598)


if __name__=='__main__':
    block('gukgiwon',PANES,LABELS,{1119:construction,1121:won},paint,unfinished_roof)
