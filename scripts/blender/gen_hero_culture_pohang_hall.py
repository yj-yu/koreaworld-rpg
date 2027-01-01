"""Pohang Culture and Arts Hall. Rebuild only culture-pohang-hall.

blender -b --factory-startup --disable-autoexec -t 1 -P scripts/blender/gen_hero_culture_pohang_hall.py -- hall.glb [single-site.json]

The former outline in r4-pohang/hall.mjs described a different building in
the adjacent park. Keep the existing ID. The original east building remains
in the game's OSM geometry and becomes visible again outside this outline.

Visual and dimensional references, never embedded:
https://www.phcf.or.kr/phcf/facilities/intro_detail.do?spaceName=포항문화예술회관
https://www.phcf.or.kr/resources/view/phcf/images/facilities/intro/map_1_1.png
https://www.phcf.or.kr/resources/view/phcf/images/facilities/intro/place_intro_img4.png
https://www.phcf.or.kr/common/downloadImage.do?fileSeq=30702690
Esri World Imagery 19, columns 450546-450547, rows 205861-205863.
Plan, roof, curved vestibule, outdoor apron, sawtooth glazing and red
space frame are based on the public views. Heights, openings away from
the outdoor stage, entrance framing, stair count, practical lighting,
ramp, plant and rear finishes are estimates. Local +Z faces Huimang-daero.
"""
from copy import copy
from math import cos, sin, pi
from pathlib import Path
from random import Random
import json
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint
from gen_hero_jeju_dream_tower import Surface

ID='culture-pohang-hall'
ROOT=Path(__file__).resolve().parents[2]
YAW=-pi+.277
C,S=cos(YAW),sin(YAW)
MARBLE,CAP,JOINT,FOOT='d4d2cd','eeeae1','908f8c','77787a'
DARK,ALLOY,GOLD,BRONZE='2c373d','a9b0b1','cba067','82694a'
BLUE,GLAZE,COLD='193549','517384','86a8b2'
PAVE,EDGING,TEAL,RED='bfb7aa','79756e','139c90','dc5223'
F=36.6
UP,FRONT=(0,1,0),(0,0,1)
coll,view,plat=[],[],[]


def surface(name,rough,metal,glow=None):
    k=copy(K)
    k.matte=Surface(name,rough,metal,glow)
    return k


def cells(a,b,n):
    for i in range(n):yield i,a+(b-a)*i/n,a+(b-a)*(i+1)/n


def wall(k,a,b,y,h,z,color):
    k.face([(a,y,z),(b,y,z),(b,h,z),(a,h,z)],color,FRONT)


def deck(k,a,b,p,q,y,color):
    k.face([(a,y,q),(b,y,q),(b,y,p),(a,y,p)],color,UP)


def block(a,b,p,q,h,low=None,sight=True):
    if sight:view.append(len(coll))
    row=[round(n,4) for n in (a,b,p,q,h)]
    if low is not None:row.extend([None,round(low,4)])
    coll.append(row)


def local(x,z):
    return [round(x*C+z*S,6),round(z*C-x*S,6)]


def plate(a,b,p,q,y,grade=0):
    u=.00025
    outline=[(a-u,p-u),(b+u,p-u),(b+u,q+u),(a-u,q+u)]
    plat.append(dict(pts=[local(x,z) for x,z in outline],slope=[
      round(y-p*grade,8),round(grade*C,9),0,round(grade*S,9)]))


def upright(k,x,z,r,y,h,color,n=10):
    k.post(x,z,r,y,h,color,n,False)


def panel(a,b,y,h,z,rows=None,w=3.26):
    """Cut stone above a darker plinth. Faces share the backing at a distance."""
    if b-a<.06 or h-y<.06:return
    wall(K,a,b,y,h,z,JOINT)
    count=max(1,round((b-a)/w))
    for j,t,u in cells(y,h,rows or max(1,round((h-y)/1.46))):
        for i,l,r in cells(a,b,count):
            col=tint(MARBLE,rng.uniform(.955,1.033))
            wall(K,l+.014,r-.014,t+.018,u-.018,z+.029,[tint(col,.96),tint(col,.96),col,col])


def wing(a,b,h,z,kind='strip',bays=4):
    wall(K,a,b,-5,.55,z,FOOT)
    sill=1.22
    panel(a,b,.55,sill,z,1)
    depth=z-.31
    for i,l,r in cells(a,b,bays):
        span=(r-l)*(.34 if kind=='slit' else .71)
        m=(r+l)*.5
        left,right=m-span*.5,m+span*.5
        rows=[(sill,3.72),(6.22,8.74)] if h>9 else [(sill,3.74)]
        panel(l,left,sill,h,z,rows=5 if h==10.12 else None,w=4.6)
        panel(right,r,sill,h,z,rows=5 if h==10.12 else None,w=4.6)
        for j,(u,v) in enumerate(rows):
            top=rows[j+1][0] if j+1<len(rows) else h
            panel(left,right,v,top,z,w=6.2)
            # Single returns share the stone edges. No hidden jamb boxes.
            for x,n in ((left,1),(right,-1)):
                K.face([(x,u,depth),(x,u,z+.033),(x,v,z+.033),(x,v,depth)],'aaa69e',(n,0,0))
            K.face([(left,v,depth),(right,v,depth),(right,v,z+.032),(left,v,z+.032)],JOINT,(0,-1,0))
            deck(K,left,right,depth,z+.096,u,CAP)
            lit=(i+3*j)%5==2
            wall(W if lit else G,left,right,u,v,depth,[BLUE,BLUE,GLAZE,COLD])
            if kind!='slit':
                wall(M,m-.039,m+.039,u,v,depth+.062,'414e53')
                wall(M,left,right,u+.62,u+.684,depth+.06,DARK)
    K.box(a,b,h-.35,h,z,z+.108,CAP,'n')


def roof(a,b,p,q,y,cap='adb2ad'):
    deck(K,a,b,p,q,y,cap)
    for t,v in ((p,p+.38),(q-.38,q)):K.box(a,b,y,y+.46,t,v,MARBLE,'b',top=CAP)
    for l,r in ((a,a+.38),(b-.38,b)):K.box(l,r,y,y+.46,p+.38,q-.38,MARBLE,'b',top=CAP)


def massing():
    # Exhibition to the east, smaller auditorium to the west. The
    # northern corners extend on either side of the three door bays.
    block(-32.56,38,-3.2,F,11.97)
    block(-38,-32.56,-3.2,5.4,11.97)
    block(-38,-32.56,29.4,F,11.97)
    roof(-38,38,-3.2,F,11.97,'c3c5c0')
    for sign in (-1,1):
        x=sign*25
        a,b=x-7.32,x+7.32
        rear,front=F,47.8
        block(a,b,rear,front,9.52)
        roof(a,b,rear,front,9.52,'c0c3c0')
        wing(a,b,9.51,front,'slit',5)
        for u,yaw in ((a,-pi/2),(b,pi/2)):
            with K.at(u,(front+rear)/2,yaw):
                wing(-5.6,5.6,9.52,0,'strip',3)
        for l,r in ((a,b),(min(sign*38,sign*32.32),max(sign*38,sign*32.32)),
                    (min(sign*12.25,sign*17.68),max(sign*12.25,sign*17.68))):
            low=9.5 if l==a else 0
            if not low:wall(K,l,r,-5,0,F,FOOT)
            panel(l,r,low,11.97,F,2 if low else 10,2.08)
        if sign>0:
            with K.at(38,16.7,pi/2):wing(-19.9,19.9,11.97,0,'slit',9)
        with K.at(sign*30.9,-3.2,pi):
            panel(-7.1,7.1,-2,11.97,0,6,4.2)
    # Service recesses facing the parking court.
    for m in (-14.64,14.64):
        wall(G,m-1.018,m+1.018,.57,3.58,F+.062,[BLUE,BLUE,GLAZE,GLAZE])
        for x in (m-1.03,m,m+1.03):M.box(x-.048,x+.048,.53,3.59,F+.05,F+.174,ALLOY,'bnt')
        M.box(m-1.2,m+1.2,3.54,3.76,F,37.54,ALLOY,'n')
        wall(M,m-1,m+1,1.54,1.62,F+.121,ALLOY)
    # East rehearsal rooms and the stage loft. The detached utility
    # building outside this side remains part of the standard city tile.
    block(-26.4,26,-48,-3.2,10.12)
    K.box(-26.4,26,-5,10.12,-48,-3.2,'acaead','bswe',top='c7cac9',foot=FOOT)
    for u,yaw in ((-26.4,-pi/2),(26,pi/2)):
        with K.at(u,-25.6,yaw):
            wing(-22.4,22.4,10.12,0,'slit',9)
    with K.at(0,-48,pi):
        panel(-26,26,0,10.1,0,5,5.5)
    for a,b in ((-26.4,-18.1),(18.1,26)):
        roof(a,b,-48,-3.2,10.13)
    K.box(-18,18,10.12,16.36,-49.6,11.3,'bbbcb9','b',top='929794',foot='989898')
    block(-18,18,-49.6,11.3,16.36)
    for s in (-1,1):
        K.box(17.68*s-.28,17.68*s+.28,16.3,16.78,-49.6,11.3,CAP,'b')
        for i in range(5):
            z=-7.1+i*3.8
            K.box(s*18-.078,s*18+.078,11,16.48,z,z+.48,CAP,'b')
    # Dark fly-tower roof, pale acoustic enclosure, plinth down to the hill.
    K.box(-18,18,-6,10.14,-49.6,-47.97,'a8a9a8','bt',foot=FOOT)
    K.box(-15.8,15.8,16.34,24.45,-48.3,-7.32,'424847','b',top='474d4d')
    block(-15.8,15.8,-48.3,-7.32,24.45)
    for sign in (-1,1):
        x=sign*15.78
        K.box(x-.18,x+.18,24.34,24.68,-48.4,-7.31,'686f71','b')
        for i in range(13):
            z=-47+i*3.12
            M.box(x-.061,x+.061,16.35,24.4,z,z+.092,'727878','bt')
        for z in (-45,-9.2):
            K.box(x-.27,x+.27,16.35,24.38,z,z+1.21,'9da3a1','bt')
    for i in range(13):
        x=-14+i*2.34
        deck(M,x,x+.071,-48.15,-7.4,24.48,'62696b')
        wall(M,x,x+.071,16.37,24.46,-7.253,'62696b')
    # Array on the flat roof in the public aerial, behind the north parapet.
    for j in range(5):
        x=-8+j*4
        K.box(x-1.42,x+1.42,11.96,13.08,22,24.5,ALLOY,'b',top=CAP)
        M.post(x,23.26,1.02,13.075,13.17,DARK,9)
    for x in (-29,26):
        K.box(x-2.4,x+2.4,11.96,13.51,9,14,CAP,'b',top='8f9592')
        for j in range(4):wall(M,x-2,x+2,12.25+.205*j,12.35+.205*j,14.046,DARK)

def doors(x):
    with K.at(x,0):
        for slope in (-1,1):
            u=slope*2.14
            M.box(u-.057,u+.057,.48,4.42,F,37.96,'646f71','ntb')
            wall(G,u-.057,u+.057,.73,3.35,37.984,BLUE)
        for i,a,b in cells(-2.14,2.14,4):
            lit=i in (1,2)
            wall(W if lit else upper,a,b,.49,2.89,37.84,['334652','3d5962','71909a','668595'])
            # A second reflection and the vertical stiles behind the doors.
            wall(G,a+.07,b-.06,.61,1.08,37.865,['243341','283740','3d5157','43555a'])
            wall(D if lit else W,a+.076,b-.07,2.35,2.75,37.874,'79908b')
            wall(M,a+.146,a+.178,1.07,2.66,37.89,DARK)
            M.box(a-.045,a+.045,.49,4.38,37.68,37.982,'8e9292','ntb',foot=DARK)
            wall(M,a+.04,b-.04,1.48,1.57,37.908,'d0d3ca')
            wall(M,a+.07,b-.07,1.598,1.62,37.913,GOLD)
            wall(T,a,b,2.88,4.31,37.839,['637d85','687d85','a4c1ce','8fabb1'])
            if lit:
                u=(-.178 if i==1 else .178)
                M.box(u-.028,u+.028,1.25,2.04,38.06,38.106,GOLD,'')
                for h in (1.29,1.973):
                    M.box(u-.03,u+.03,h,h+.045,37.88,38.066,BRONZE,'ns')
        for y,h in ((.48,.66),(2.79,2.97),(4.2,4.4)):
            M.box(-2.16,2.16,y,h,37.81,38.005,'858c8c','n')
            wall(M,-2.14,2.14,y,y+.04,38.018,BRONZE)
        M.box(-.22,.22,2.85,2.97,37.99,38.074,'20272b','n')
        wall(L,-.036,.036,2.90,2.934,38.084,'97713c')
        deck(K,-2.2,2.2,37.87,39.4,.509,'3e4749')
        for j in range(6):
            deck(M,-2.2,2.2,38.17+j*.2,38.21+j*.2,.519,'707774')
    block(x-2.2,x+2.2,F,38.006,4.37)


def north_portico():
    wall(K,-12.25,12.25,-5,.52,F,FOOT)
    panel(-12.25,12.25,10.62,11.97,F,2,3.04)
    for j,l,r in cells(-12.25,12.25,14):
        wall(sky,l,r,.5,10.62,F,[BLUE,BLUE,GLAZE,GLAZE])
        M.box(l-.051,l+.051,.47,10.61,F,F+.28,ALLOY,'ntb')
        if j in (1,2,5,8,11,12):
            wall(W,l+.06,r-.06,2.28,4.56,F+.054,'577374')
            for y in (2.86,4.05):wall(M,l+.05,r-.06,y,y+.048,F+.082,BRONZE)
    for h in (1.51,2.93,4.37,5.06):
        M.box(-12.24,12.24,h,h+.088,F,F+.14,ALLOY,'n')
    for x in (-5.5,0,5.5):doors(x)
    # A curved gallery over the three banks of public doors, like the
    # upper-floor curve on the floor plan. Champagne reveals to pale stone.
    def bend(u):return 40.07+4.52*(1-(u/12.25)**2)
    for i,l,r in cells(-12.25,12.25,20):
        f,g=bend(l),bend(r)
        def band(k,y,h,d,col):
            k.face([(l,y,f+d),(r,y,g+d),(r,h,g+d),(l,h,f+d)],col,FRONT)
        for y,h,d,col in ((5.15,5.48,.054,CAP),(5.48,5.67,.064,ALLOY),
                          (5.67,5.78,.079,GOLD),(10.44,10.57,.052,BRONZE),(10.57,11.14,.05,CAP)):
            band(M if col in (ALLOY,GOLD,BRONZE) else K,y,h,d,col)
        band(upper if 4<=i<=15 else sky,5.78,7.15,0,['304f59','304f59','65838a','5b7c85'])
        band(W if i in (5,6,7,8,11,12,13,14) else upper if i in (4,15) else sky,7.15,10.44,0,
             ['465967','415565','80a2af','799dba'])
        for h in (7.15,9.56):
            band(M,h,h+.061,.037,'414951')
        if i in (4,7,8,11,12,15):
            band(D,9.2,9.26,.042,'b29e7a')
        M.box(l-.037,l+.037,5.67,10.64,f-.103,f+.16,'45525b','ntb')
        K.face([(l,11.14,F),(l,11.14,f+.05),(r,11.14,g+.05),(r,11.14,F)],'aeb8b3',UP)
        K.face([(l,5.15,F),(l,5.15,f+.05),(r,5.15,g+.05),(r,5.15,F)],'d4cdc1',(0,-1,0))
    for x in (-12.25,12.25):
        K.box(x-.082,x+.082,5.15,11.16,F,bend(x)+.051,MARBLE,'nb')
        K.box(x-.35,x+.35,.46,11.86,F,F+.52,MARBLE,'n',foot=JOINT)
        block(x-.35,x+.35,F,F+.52,11.86)
    for i,l,r in cells(-12.25,12.25,8):
        block(l,r,F,max(bend(l),bend(r))+.07,11.14,5.15)
    # Translucent green porch in the aerial, visible from the plaza.
    reveal.box(-12.11,12.11,4.73,5.10,F,49.63,'d3d4cd','n',top='6f9d93')
    block(-12.11,12.11,F,49.72,5.1,4.52)
    for i,l,r in cells(-12.08,12.08,12):
        deck(T,l+.045,r-.045,39.0,49.49,5.125,'7eafaa')
        M.box(l-.045,l+.045,4.55,4.76,F,49.62,ALLOY,'nt')
        wall(T,l+.012,r-.012,4.71,5.11,49.658,['859e9a','859e9a','b9d0c9','bacfc4'])
        for z in (39.64,43.2,46.46,48.93):
            L.box(l+.43,r-.43,4.678,4.755,z,z+.114,'ede2bf','tewn')
    for z in (38.21,42.21,45.87,49.54):
        M.box(-12.13,12.13,4.532,4.815,z,z+.145,ALLOY,'t')
        deck(M,-12.13,12.13,z-.04,z+.04,5.146,'bdc4c2')
    for y in (4.64,5.086):
        M.box(-12.16,12.16,y,y+.066,49.53,49.74,'b6bdbd','n')
    for x in (-10.14,10.14):
        for z in (42.28,48.46):
            base=.49 if z<43 else .09
            upright(reveal,x,z,.315,base,4.61,'c9cbc7',12)
            K.post(x,z,.39,base,base+.36,'737776',12)
            for y in (1.63,3.27,4.23):
                M.post(x,z,.326,y,y+.046,BRONZE,12,False)
            block(x-.334,x+.334,z-.334,z+.334,4.64)


def paving():
    # A 49 cm raised landing, three 13.5 cm risers on its centre line,
    # and two ramps at 6.75 percent down its sides.
    a,b=-16.1,16.1
    def slab(l,r,p,q,y):
        finish=spill if p==F else portico if y>.15 else stone if l>=-8.17 and r<=8.17 else K
        finish.box(l,r,-2,y,p,q,PAVE,'bn',foot=EDGING)
        plate(l,r,p,q,y)
    slab(a,b,F,44.17,.49)
    # Keep the tread longer than a 10.5 m/s bicycle step at 20 Hz.
    for j in range(3):
        p=44.17+j*.55
        h=.49-.135*(j+1)
        slab(-8.17,8.17,p,p+.55,h)
        deck(K,-8.17,8.17,p+.419,p+.535,h+.015,'787368')
        wall(M,-8.17,8.17,h-.036,h,p+.557,ALLOY)
    slab(-8.17,8.17,45.82,50.17,.085)
    for j in range(7):
        z=37.71+j
        deck(M,a,b,z,z+.026,.505,'817c73')
    for i in range(19):
        x=-15.91+i*1.773
        deck(M,x,x+.022,F,44.15,.505,'817c73')
    for x in (-5.5,0,5.5):
        deck(K,x-.21,x+.21,40.91,43.98,.514,'d7ac55')
    for x in (-8.17,8.17):
        for z in (43.6,45.18):
            u=x*.87
            w=.49 if z<44 else .22
            upright(M,u,z,.054,w,w+.94,ALLOY,7)
            block(u-.074,u+.074,z-.086,z+.086,w+.95,sight=False)
        M.beam((x*.87,1.472,43.33),(x*.87,1.084,45.7),.067,.073,ALLOY)
        u=x*.87
        block(u-.079,u+.079,43.33,45.71,1.47,sight=False)
    for l,r in ((a,-8.17),(8.17,b)):
        plate(l,r,44.17,50.17,.49,-.0675)
        for i,u,v in cells(44.17,50.17,8):
            h=.49-(u-44.17)*.0675;j=h-(v-u)*.0675
            K.face([(l,h,u),(r,h,u),(r,j,v),(l,j,v)],PAVE if i%2 else 'b8b1a7',UP)
        for t in (l,r):
            K.face([(t,.49,44.17),(t,.085,50.17),(t,-2,50.17),(t,-2,44.17)],FOOT,(1 if t==r else -1,0,0))
        wall(K,l,r,-2,.085,50.17,'968e84')
        edge=l if l<0 else r
        for j in range(5):
            z=44.18+j*1.49
            h=.49-(z-44.17)*.0675
            M.box(edge-.064,edge+.064,h,h+.99,z-.052,z+.052,ALLOY,'bt')
        for y in (.2,.62,1):
            M.beam((edge,.49+y,44.17),(edge,.085+y,50.17),.082,.08,ALLOY)
        block(edge-.067,edge+.067,44.12,50.2,1.49,sight=False)
        block(edge-.044,edge+.044,F,44.17,.49,sight=False)
    # Slightly darker noses mark the foot of the apron across the approaches.
    deck(K,a,b,50.062,50.17,.10,'726e67')
    for x in (-8.17,8.17):
        for z,h in ((44.18,.49),(45.94,.371),(48.1,.225),(50.13,.09)):
            M.box(x-.054,x+.054,h,h+.95,z-.038,z+.038,ALLOY,'bt')
        M.beam((x,1.44,44.18),(x,1.04,50.13),.069,.068,ALLOY)
        block(x-.06,x+.06,44.175,50.16,1.44,sight=False)

def outdoor():
    # The outdoor stage faces east, away from the main doors. Its public
    # close-up shows a recessed brick wall, segmented grey granite columns,
    # a painted teal apron and triangulated orange outrigger trusses.
    centre=17.4
    edge=-38
    depth=5.44
    j0,j1=centre-12,centre+12
    # The middle of the east wall has a deep recess under the gallery.
    with K.at(edge,centre,-pi/2):
        for a,b in ((-20.6,-12),(12,19.2)):
            panel(a,b,-2,11.97,0,11,2.4)
            for t in (a+1.65,b-1.54):
                wall(G,t-.46,t+.46,1.34,3.65,.072,[BLUE,BLUE,'507a89','537886'])
                M.box(t-.53,t+.53,1.23,1.37,.01,.14,ALLOY,'n')
        panel(-12,12,5.16,11.97,0,7,2.39)
        K.box(-12,12,5.16,5.34,-depth,0,JOINT,'tnwe')
        wall(stage_wash,-12,12,.5,5.19,-depth,'b7754c')
        for side in (-1,1):
            x=side*12
            K.face([(x,.72,-depth),(x,.72,0),(x,5.16,0),(x,5.16,-depth)],'9d613e',(-side,0,0))
            K.box(x-.33,x+.33,.58,5.2,-.28,.41,MARBLE,'tb')
        # The brick returns flank an inset semicircular fan of brickwork.
        for a,b in ((-12,-8.38),(8.38,12)):
            stall.box(a,b,.75,5.16,-depth,-2.66,'b76f45','btn')
            block(edge+2.66,edge+depth,centre+a,centre+b,5.16)
            wall(K,a,b,.78,.99,-2.635,'8a4528')
            m=(a+b)*.5
            wall(M,m-.24,m+.24,1.18,1.64,-2.627,'9c9788')
            wall(M,m-.18,m+.18,1.24,1.58,-2.609,'726857')
            for j in range(22):
                y=1.023+j*.182
                wall(K,a,b,y,y+.021,-2.633,'d6986c')
        for j in range(29):
            y=.956+j*.14
            wall(K,-12,12,y,y+.018,-depth+.023,'bb8159')
        # Shallow round pattern in the brickwork under the stage lights.
        for i in range(18):
            a,b=pi*i/18,pi*(i+1)/18
            K.face([(0,.787,-depth+.047),(2.72*cos(a),.787+2.72*sin(a),-depth+.047),
                    (2.72*cos(b),.787+2.72*sin(b),-depth+.047)],tint('aa5630',1+(i%2)*.069),FRONT)
            K.face([(r*cos(t),.787+r*sin(t),-depth+.062) for r,t in ((2.73,a),(3.08,a),(3.08,b),(2.73,b))],
                   'c48c63',FRONT)
        # Projecting glazed bays above the opening, with brick returns.
        for j,a,b in cells(-11.74,11.74,8):
            m=(a+b)/2
            for u,v,f,g in ((a,m,.094,1.06),(m,b,1.06,.094)):
                (upper if j in (1,2,5,6) else sky).face([(u,7.46,f),(v,7.46,g),(v,10.31,g),(u,10.31,f)],
                       [GLAZE,'507890','8db3c8','a3bfce'],FRONT)
                M.box(u-.041,u+.041,7.32,10.39,f-.037,f+.047,ALLOY,'bt')
                for h in (7.38,10.32):
                    M.beam((u,h,f),(v,h,g),.10,.125,'9aa6aa')
                if j in (0,1):
                    for y in (7.49,8.28,10.23):
                        M.beam((u,y,f+.064),(v,y,g+.064),.092,.106,DARK,ends=False)
            for y,normal in ((7.4,(0,-1,0)),(10.31,UP)):
                K.face([(a,y,0),(m,y,1.06),(b,y,0)],'aab3b3',normal)
        for x in (-7.22,7.22):
            upright(portico,x,.15,.356,.784,5.16,MARBLE,12)
            for y in (1.61,2.63,3.65,4.67):
                M.post(x,.15,.366,y,y+.039,JOINT,12,False)
        # Slender members of the bright truss. Two rows of triangulated
        # chords guard both the silhouette and a view from underneath.
        def bar(a,b,r=.065):
            R.beam(a,b,r,r,RED,ends=False)
        for z in (.04,1.5,2.96):bar((-12.12,5.61,z),(12.12,5.61,z),.086)
        for z in (.77,2.23):bar((-12.12,4.64,z),(12.12,4.64,z),.078)
        for i,l,r in cells(-12.12,12.12,12):
            m=(l+r)*.5
            bar((l,5.615,.075),(l,5.615,2.96),.08)
            for z in (.77,2.23):
                a=(m,4.64,z)
                for x in (l,r):
                    for v in (z-.73,z+.73):
                        bar(a,(x,5.615,v))
            bar((m,4.64,.77),(m,4.64,2.23))
            if i%2==0:
                M.box(m-.24,m+.24,4.51,4.66,1.34,1.68,'494746','b')
                L.box(m-.225,m+.225,4.482,4.523,1.36,1.66,'d7be93','t')
        bar((12.12,5.615,.075),(12.12,5.615,2.96))
        for j in range(5):
            L.box(-9.8+j*4,-9.1+j*4,5.065,5.173,-4.7,-4.46,'fac886','t')
        stone.box(-12.26,12.26,-2,.78,-depth,3.69,TEAL,'n',top='349f92')
        # Side treads climb from the public lawn. The centre of the apron
        # remains uninterrupted, as in the foundation photograph.
        for sign in (-1,1):
            x=sign*9.32
            for j in range(5):
                z=3.69+j*.55
                h=.78-(j+1)*.146
                K.box(x-2.21,x+2.21,-1,h,z,z+.55,'269886','bn',top='49ad9e',foot='175552')
                deck(K,x-2.2,x+2.2,z+.427,z+.536,h+.016,'3c8075')
                plate(edge-z-.55,edge-z,centre+x-2.21,centre+x+2.21,h)
        for j in range(12):
            x=-11+j*2
            deck(K,x,x+.023,-depth,3.67,.797,'257467')
    plate(edge-3.69,edge+depth,centre-12.26,centre+12.26,.78)
    block(edge,edge+depth,j0,j1,11.97,5.16)
    block(edge-3.02,edge+.08,j0-.18,j1+.18,5.68,4.48)
    for v in (centre-7.22,centre+7.22):block(edge-.51,edge+.21,v-.36,v+.36,5.16)
    for v in (j0,j1):block(edge-.41,edge+.28,v-.33,v+.33,5.16)
    block(edge-3.69,edge,centre-7.11,centre+7.11,.78,sight=False)
    for a,b in ((-12.26,-11.53),(11.53,12.26)):
        block(edge-3.69,edge,centre+a,centre+b,.78,sight=False)


def record():
    # Restore the old park tiles, using the one original ID at the correct
    # theatre footprint. The service block to the east is a separate tile box.
    lat,lon=36.009670158,129.366021035
    hull=[(-38.2,-3.2),(-27,-3.2),(-27,-50.25),(26.45,-50.25),(26.45,-3.2),
          (38.35,-3.2),(38.35,36.97),(32.54,36.97),(32.54,48.17),(16.62,48.17),
          (16.62,50.38),(-16.62,50.38),(-16.62,48.17),(-32.54,48.17),
          (-32.54,36.97),(-38.35,36.97),(-38.35,29.81),(-44.57,29.81),
          (-44.57,4.88),(-38.2,4.88)]
    hero=dict(id=ID,name='포항문화예술회관',gu='경북 포항시',lat=lat,lon=lon,h=24.68,
              exclusionRadius=61,kr=1,est=1,exclusionOutline=[local(x,z) for x,z in hull])
    meta=dict(id=ID,r=61,far=False,near=1500,pre=300,ev=600,approxFacade=True,approxDims=True,
              emissiveNight=1,glb='models/heroes/'+ID+'.glb',ry=YAW,coll=coll,yOff=0,walkableRoof=True,
              walkSlope=True,plat=plat,viewColl=view,viewWalls=[[-12.25,12.25,F,36.9,.49,5.19]])
    # Before streaming, the approach is at 4.1 m. With detailed terrain
    # approachHeight reads 2.6 m directly and reseats the entire theatre.
    return dict(hero=hero,demY=4.1,meta=meta,treeClear=[lat,lon,59,'지방 랜드마크 포항문화예술회관'],
                i18n={'포항문화예술회관': 'Pohang Culture and Arts Hall', '경북 포항시': 'Pohang, Gyeongbuk'})


def build(path,data=None):
    global K,G,W,L,D,M,T,R,rng,spill,portico,stone,stage_wash,upper,reveal,sky,stall
    rng=Random(1995)
    K=Kit('Warm granite',rough=.78,metal=.01,seed=1995)
    G=surface('Sky glass',.22,.35)
    W=surface('Light behind the windows',.28,.26,(.53,.375,.21))
    D=surface('Foyer glow',.31,.09,(.79,.58,.325))
    L=surface('Canopy practicals',.36,.04,(.88,.602,.38))
    M=surface('Brushed steel',.48,.42)
    T=surface('Tinted porch',.29,.23,(.056,.134,.126))
    R=surface('Painted space truss',.57,.13,(.13,.025,.007))
    # Bake reflected light into the other half of the 16-pixel palette.
    # The three door bays light the top landing, then the top tread and
    # apron receive successively less. The stage uses a dim working wash.
    spill=surface('Lobby stone',.78,.01,(.123,.084,.048))
    portico=surface('Top tread',.78,.01,(.082,.055,.039))
    stone=surface('Apron',.78,.01,(.047,.033,.022))
    stage_wash=surface('Stage brick',.78,.01,(.093,.034,.014))
    upper=surface('Gallery windows',.22,.35,(.19,.118,.057))
    reveal=surface('Canopy bounce',.78,.01,(.145,.103,.066))
    sky=surface('Glazing reflection',.22,.35,(.016,.038,.069))
    stall=surface('Wall return',.78,.01,(.032,.028,.024))
    coll.clear();view.clear();plat.clear()
    for step in (massing,north_portico,paving,outdoor):step()
    for k in (K,G,W,L,D,M,T,R,spill,portico,stone,stage_wash,upper,reveal,sky,stall):k.matte.build()
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,
                              export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                              export_texcoords=False,export_animations=False)
    if data:data.write_text(json.dumps(record(),ensure_ascii=False,indent=1)+'\n')


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    out=Path(args[0]).resolve() if args else ROOT/'public/models/heroes'/(ID+'.glb')
    build(out,Path(args[1]).resolve() if len(args)>1 else None)
