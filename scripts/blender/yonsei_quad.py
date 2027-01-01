"""Sinchon campus, OSM contributors (ODbL), ways 246156118 and 246156116.
West and east elevations based on Seodaemun Cultural Center photographs
https://www.sdmcc.co.kr/Heritage/?bmode=view&idx=17890906
https://www.sdmcc.co.kr/Heritage/?bmode=view&idx=17890932
Story heights, stone modules and invisible rear elevations are estimates.
"""
from math import cos, sin, pi, atan2, hypot
from pathlib import Path
from functools import lru_cache
import json
import random
import struct

STONE, TRIM, SLATE, FRAME = 0x645B52, 0xD4C6AE, 0x41464B, 0x312D29
ROOT = Path(__file__).resolve().parents[2]


def hall(buckets, west):
    stone, trim, roof, ivy, glass, glow = buckets
    start = [len(b.bm.verts) for b in buckets]
    # Build looking at the entrance, rotate the six batches to face the court.
    # Set Stimson's projecting portal back from the service lane.
    x, z, base, span, half = (-40.9,51.58,3.18,32.6,6.46) if west else (36.31,54.13,2.12,34.75,7.15)
    rng = random.Random(502 if west else 503)
    eave, ridge = 10.6, 3.27
    stone.box(0,-3.7,0,span,14.3,half*2,STONE)
    trim.box(0,1.51,0,span+.18,.16,half*2+.18,TRIM)
    roof.gable_prism_x(0,0,eave,ridge,span+.24,half*2+.86,SLATE)
    roof.box(0,13.81,0,span+.42,.19,.24,0x535358)
    for sign in (-1,1):
        for j in range(12):
            roof.box(0,eave+ridge*j/12,sign*(half+.43)*(1-j/12),span,.045,.12,0x585A59)
        trim.box(0,10.31,sign*half,span,.22,.38,TRIM)
        edge = sign*(span/2+.15)
        stone.face([(edge,10.55,sign*half),(edge,10.55,-sign*half),(edge,13.87,0)],STONE)
        for side in (-1,1):
            u=side*(half+.3)
            pts=[(edge,10.46,u),(edge,13.79,0),(edge,14.04,0),(edge,10.71,u)]
            trim.face(pts if side*sign>0 else pts[::-1],TRIM)
        for j in (-1,0,1):
            for y in (2.67,6.83):
                trim.quad_x(edge,y,j*3.85,2.51,2.96,TRIM,facing_pos_x=sign>0)
                for k in (-1,1):
                    glass.quad_x(edge+.04*sign,y+.14,j*3.85+.56*k,.98,2.66,0x34454C,facing_pos_x=sign>0)
                trim.quad_x(edge+.06*sign,y+2.09,j*3.85,2.43,.10,TRIM,facing_pos_x=sign>0)
        glass.quad_x(edge+.04*sign,11.11,0,.94,1.18,FRAME,facing_pos_x=sign>0)
        if west:
            roof.box(8*sign,11.65,-1.64,.64,3.02,.65,0x9C9688)
            trim.box(8*sign,14.48,-1.64,.84,.36,.85,TRIM)

    # Random bond in warm and cool stone. Avoid covering the window reveals.
    for row in range(23):
        y = -.48 + row*.47
        left = -span/2
        while left < span/2-.04:
            w=min(rng.uniform(.58,1.31),span/2-left)
            stone.quad_z(left+w/2,y,half+.012,w-.019,.447,
                         rng.choice((0x635D55,0x796955,0x585650,0x786F60,0x8B7866,0x645D54)))
            left+=w

    def lights(cx,y,width,h,n,depth,front=True):
        direction = 1 if front else -1
        def panel(bucket, dx, dy, dz, w, height, color):
            bucket.quad_z(cx+dx,y+dy,direction*(depth+dz),w,height,color,facing_pos_z=front)
        panel(trim,0,-.12,.044,width+.25,h+.26,TRIM)
        panel(stone,0,0,.063,width,h,FRAME)
        for j in range(n):
            dx = width*((j+.5)/n-.5)
            panel(glass,dx,.07,.079,width/n-.18,h-.14,rng.choice((0x364854,0x405560,0x354451)))
            panel(roof,dx,.05,.10,.047,h-.1,FRAME)
            for f in (.43,.76):
                panel(roof,dx,h*f,.11,width/n-.13,.06,FRAME)
            if j:
                panel(trim,dx-width/n/2,0,.13,.128,h,TRIM)
        trim.box(cx,y-.19,direction*(depth+.115),width+.38,.14,.29,TRIM)
        trim.box(cx,y+h+.11,direction*(depth+.092),width+.36,.119,.22,TRIM)

    for side in (-1,1):
        for i in range(3):
            cx = side*(4.63+4.45*i) if west else side*(3.78+3.68*i)
            w=3.32 if west else 3.02
            lights(cx,.30,w-.26,.91,3,half)
            for y in (2.6,6.84):
                lights(cx,y,w,2.88,3,half)
                lights(cx,y,w,2.88,3,half,False)
            for j in range(36):
                u = cx + rng.uniform(-w/2,w/2)
                v = rng.choice((1.88,6.16,10.1))+rng.uniform(-.24,.22)
                r = rng.uniform(.065,.217)
                ivy.face([(u-r,v,half+.085),(u,v-r*1.7,half+.21),(u+r,v,half+.12),
                          (u,v+r,half+.094)],rng.choice((0x506135,0x42532C,0x7B6735,0x60733F)))
    # Stimson has a central oriel above its gate. Appenzeller has two
    # two-storey polygonal bays near the ends, with a continuous upper row.
    for u in ([0] if west else [-13.6,13.6]):
        y0 = 6.48 if west else 1.62
        stone.box(u,y0,half+.34,2.88,10.98-y0,.91,STONE)
        for sign in (-1,1):
            for y in ([6.91] if west else [2.68,6.91]):
                def cheek(a,b):
                    return (u+sign*(1.17+.68*a),y+b,half+.89-.84*a)
                for l,r,b,t,c in [(0,1,-.17,2.94,TRIM),(.14,.86,0,2.77,0x384852)]:
                    pts=[cheek(l,b),cheek(r,b),cheek(r,t),cheek(l,t)]
                    if l: pts=[(xx,yy,zz+.03) for xx,yy,zz in pts]
                    (trim if not l else glass).face(pts[::sign],c)
        for y in ([6.91] if west else [2.68,6.91]):
            lights(u,y,2.3,2.77,2,half+.8)
        trim.box(u,10.92,half+.36,3.52,.22,1.45,TRIM)
    if not west:
        lights(0,6.84,3.32,2.88,3,half)

    # Carved archivolt, recessed twin doors, transom, raised threshold.
    front=half+.62
    stone.box(0,1.17,half+.23,4.26,5.19,.76,0x726353)
    roof.box(0,1.74,front,2.66,2.83,.12,0x34271F)
    for side in (-1,1):
        trim.box(side*1.47,1.69,front+.06,.32,2.89,.28,TRIM)
        trim.box(side*1.47,4.43,front+.08,.52,.23,.41,TRIM)
        glass.quad_z(side*.63,2.17,front+.09,1.1,1.91,0x263239)
        trim.box(side*.12,2.49,front+.13,.046,.48,.08,0xC59A53)
        for j in range(6):
            def arc(k,r):
                a = (k/6)*1.15
                return (side*(r*cos(a)-1.16*a/1.15*.5),4.57+1.44*sin(a)+(r-1.32)*sin(a),front+.19)
            a,b=arc(j,1.32),arc(j+1,1.32)
            roof.face([(0,4.54,front+.1),a,b][::side],0x362E2A)
            trim.face([a,arc(j,1.62),arc(j+1,1.62),b][::side],TRIM,.89+.08*(j%2))
    for j in range(10):
        # Narrow west steps are recessed into the plinth beside the road.
        dz=.077 if west else .32
        trim.box(0,-1.5,front+.17+dz*(j+.5),3.69,3.22-.17*j,dz,TRIM,.96+.04*(j%2))

    angle = (pi/2 if west else -pi/2)-.0115
    for b,offset in zip(buckets,start):
        b.bm.verts.ensure_lookup_table()
        for vertex in b.bm.verts[offset:]:
            u,v,y = vertex.co
            vertex.co = (x+u*cos(angle)-v*sin(angle),-z+u*sin(angle)+v*cos(angle),base+y)


@lru_cache(None)
def tile(tx,tz):
    return (ROOT / 'public/chunks' / f'height_{tx}_{tz}.bin').read_bytes()


def grade(x,z):
    c,s=cos(.2524),sin(.2524)
    u=((126.93878-126.978)*88237.380641+c*x-s*z)/10
    v=((37.5665-37.566426)*110950+c*z+s*x)/10
    data=tile(int(u//100),int(v//100))
    _,_,_,cell,size,halo=struct.unpack_from('<HhhHHH',data,4)
    assert cell==10
    return sum(struct.unpack_from('<h',data,16+2*((int(v%100)+halo+j)*size+
               int(u%100)+halo+i))[0]*abs(1-i-u%1)*abs(1-j-v%1)
               for i in (0,1) for j in (0,1))/10-48.62


def garden(buckets):
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    stone, trim, roof, ivy, glass, glow = buckets
    # OSM contributors (ODbL), garden outlines keyed by way ID, in metres
    # about the Underwood Hall anchor, local Y rotation -0.2524 radians.
    beds=json.loads(Path(__file__).with_name('yonsei_garden.json').read_text())
    rng=random.Random(501)

    def turf(a,b,c,depth,hedge):
        # Bisect long triangles so their surfaces follow the grade.
        if depth:
            d, i = max(((v-u).length,k) for k,(u,v) in enumerate(((a,b),(b,c),(c,a))))
            if d>(4 if hedge else 2.65):
                a,b,c=[(a,b,c),(b,c,a),(c,a,b)][i]
                m=(a+b)*.5
                turf(a,m,c,depth-1,hedge)
                turf(m,b,c,depth-1,hedge)
                return
        pts=[(u.x,grade(u.x,u.y)+(.89 if hedge else .132),u.y) for u in (a,b,c)]
        if (b.x-a.x)*(c.y-a.y)>(b.y-a.y)*(c.x-a.x):
            pts.reverse()
        ivy.face(pts,0x526936 if hedge else 0x809755,rng.uniform(.96,1.04))

    for hedge,loop in beds.values():
        # Keep the mapped lawn edge inside the wider rendered service lane boundary.
        verts=[Vector((max(-27.15,x),z,0)) for x,z in loop]
        for triangle in tessellate_polygon([verts]):
            turf(*(verts[i] for i in triangle),7,hedge)
        if not hedge:
            continue
        for a,b in zip(verts,verts[1:]+verts[:1]):
            count=1+int((b-a).length/2)
            for i in range(count):
                u,v=a.lerp(b,i/count),a.lerp(b,(i+1)/count)
                pts=[(p.x,grade(p.x,p.y)+y,p.y) for p,y in ((u,-.15),(v,-.15),(v,.89),(u,.89))]
                ivy.face(pts,0x40562F,rng.uniform(.93,1.07))

    # Bronze memorial on a stepped stone plinth, OSM 1451291805.
    # Reference https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0002531426
    cx,cz=-2.88,72.08
    def lathe(bucket,x,z,rings,color,n=12):
        prev=None
        for y,rx,rz in rings:
            row=[(x+rx*cos(i*2*pi/n),y,z+rz*sin(i*2*pi/n)) for i in range(n)]
            if prev:
                for i in range(n):
                    bucket.face([prev[i],prev[i-1],row[i-1],row[i]],color)
            prev=row
        bucket.face(prev[::-1],color)
    # Tree placement is estimated along the wooded edge of the quad.
    for x,z in ((46,38),(48,45),(47,54),(48,63),(39,77),(32,79),
                (-37,29),(-44,28),(-43,73),(-38,75)):
        y=grade(x,z)
        lathe(roof,x,z,[(y-.3,.29,.29),(y+4.3,.15,.15)],0x594532,7)
        for side in (-1,1):
            h=rng.uniform(5.1,6.8)
            lathe(ivy,x+side*1.04,z+.45*side,[(y+3,.92,.88),(y+4.35,2.23,2.32),
                  (y+h,2.38,2.39),(y+h+1.55,1.02,.96)],rng.choice((0x58733A,0x4A6D38,0x355934)),9)

    lathe(stone,cx,cz,[(-.6,3,3),(.38,3,3),(.4,2.78,2.78),(.61,2.78,2.78),
                      (.63,2.37,2.37),(.83,2.37,2.37)],0xB6A991,24)
    for y,w,h in ((.83,2,.31),(1.14,1.73,.2),(1.34,1.49,1.74),(3.08,1.69,.16),(3.24,1.49,.1)):
        trim.box(cx,y,cz,w,h,w,0xDCD2BE)
    roof.box(cx,1.61,cz+.765,.78,1.21,.065,0x454439)
    bronze=0x393B34
    for side in (-1,1):
        lathe(roof,cx+side*.19,cz,[(3.34,.12,.24),(3.49,.11,.14),(4.26,.15,.17)],bronze,8)
        arm=[(cx+side*d,y,cz+dz) for d,y,dz in ((.21,4.88,0),(.37,4.6,.08),(.54,4.54,.32))]
        for u,v in zip(arm,arm[1:]):
            for i in range(8):
                def point(p,k):
                    a=pi*k/4
                    return (p[0],p[1]+.095*cos(a),p[2]+.096*sin(a))
                roof.face([point(u,i),point(u,i+1),point(v,i+1),point(v,i)][::side],bronze)
        lathe(roof,arm[-1][0],arm[-1][2],[(4.44,.045,.054),(4.56,.077,.114),(4.63,.039,.06)],bronze,7)
    lathe(roof,cx,cz,[(3.95,.32,.24),(4.53,.225,.17),(4.88,.33,.185),(4.98,.112,.10),
                      (5.05,.103,.105),(5.11,.123,.165),(5.3,.155,.165),(5.39,.115,.115),(5.43,.05,.05)],bronze)
    for x,z in [(-23,35),(-22,44),(-22,57),(-22,66),(16,35),(16,43),(17,57),(17,65),
                (-19,15),(-13,15),(10,15),(16,15)]:
        y=grade(x,z)
        lathe(ivy,x,z,[(y-.22,1.1,1.0),(y+.55,1.53,1.12),(y+1.13,1.19,.9),
                       (y+1.54,.51,.48)],rng.choice((0x4D6930,0x36522C,0x536C39)),9)


def build_quad(*buckets):
    hall(buckets,True)
    hall(buckets,False)
    garden(buckets)
