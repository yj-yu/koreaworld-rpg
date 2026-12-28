"""Blender surfaces for Sejong Arts Center.

Run via scripts/regional-landmarks/chungcheong/sejong.mjs.
The folded roof, rails at the plaza, glazed park stair and entrances
follow the architect's photographs and plans. Dimensions, the number
of treads and metal details are estimates in the existing game outline.
"""
import json
from math import cos, hypot, pi, sin
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector

src, dst = map(Path, argv[argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf8'))
paint = plan['colours']
vertices, faces, tags = [], [], []
origin, end = plan['start'], plan['end']


def floor(x, z):
    return plan['datum'] - .01 * (x * plan['c'] + z * plan['s'])


def west(z):
    return origin[0] - plan['skew'] * (z - origin[1])


def roof(x, z):
    return floor(x, z) + (x-west(z)) * plan['pitch']


def face(points, colour, fine=False):
    i = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(i, len(vertices))))
    tags.append((int(fine), paint[colour]))


def ground(points, h, colour, fine=False, down=False):
    xyz = [(x, h(x, z), z) for x, z in points]
    area = sum(p[0]*q[2] - q[0]*p[2] for p, q in zip(xyz, xyz[1:]+xyz[:1]))
    if (area > 0) != down:
        xyz.reverse()
    face(xyz, colour, fine)


def flat(l, r, a, b, level, colour, fine=False):
    ground([(l,a), (l,b), (r,b), (r,a)], lambda x,z: floor(x,z)+level, colour, fine)


def strip(p, q, height, width, colour, fine=True):
    a, b = p
    x, z = q
    k = .5*width/hypot(x-a, z-b)
    i, j = k*(z-b), k*(a-x)
    ground([(a-i,b-j), (a+i,b+j), (x+i,z+j), (x-i,z-j)], height, colour, fine)


def tube(p, q, radius, colour, fine=False, n=5):
    p, q = Vector(p), Vector(q)
    axis = (q-p).normalized()
    u = axis.cross(Vector((0,1,0) if abs(axis.y)<.94 else (0,0,1))).normalized()
    v = axis.cross(u)
    rim = [(u*cos(a*2*pi/n)+v*sin(a*2*pi/n))*radius for a in range(n)]
    for j, b in enumerate(rim):
        a = rim[j-1]
        face([p+a, p+b, q+b, q+a], colour, fine)


def wall(p, q, h, hi, colour, fine=False):
    def pair(t):
        x, z = t
        return [(x, f(x,z), z) for f in (h,hi)]
    a, b = pair(p)
    c, d = pair(q)
    face([a, c, d, b], colour, fine)


def wire(p, q, h, hi, colour, fine=True):
    # A thin vertical strip for infill bars, well behind the handrail.
    wall(p, q, lambda x,z: h(x,z)+hi, lambda x,z: h(x,z)+hi+.024, colour, fine)


def roof_fan():
    east_top, east_bottom = (50, -38.3), (50.5, 49.6)
    rim = [origin, east_top, east_bottom, end]
    def station(a, b, f):
        return tuple(l+(r-l)*f for l,r in zip(a,b))
    def uv(u, v):
        return station(station(origin,east_top,u), station(end,east_bottom,u), v)
    def seam(a, b, width, colour):
        strip(uv(*a), uv(*b), lambda x,z: roof(x,z)+.015, width, colour)
    # The uphill edge is wafer-thin at the sky. A deeper graphite reveal
    # shades the glass below. The west edge meets the plaza at grade.
    ground(rim, roof, 'roof')
    ground(rim, lambda x,z: roof(x,z)-.88, 'shell', down=True)
    for p, q in zip(rim, rim[1:]+rim[:1]):
        for a,b,shade in [(-.88,-.53,'return'), (-.53,-.48,'seam'), (-.48,0,'cap')]:
            wall(q,p,lambda x,z: roof(x,z)+a,lambda x,z: roof(x,z)+b,shade)
    for a, b in [(.022,.978), (.027,.973)]:
        for v in [a,b]:
            seam((a,v),(b,v),.092,'seam')
            seam((v,a),(v,b),.092,'seam')
    for u in [.18,.41,.65,.829]:
        seam((u,.027),(u,.973),.094,'ash')
    for i in range(1,52):
        u=i/52
        seam((u,.03),(u,.97),.022,'tile')
    for i in range(1,31):
        v=i/31
        seam((.03,v),(.97,v),.024,'tile')


def plaza():
    for key in ['north','court','east','south','turn','apron']:
        poly=plan[key]
        ground(poly, floor, 'paving')
        for p,q in zip(poly,poly[1:]+poly[:1]):
            wall(q,p,lambda x,z: -3.4,floor,'ash')
    ramp=plan['ramp']
    toe, top=ramp[0][1],ramp[2][1]
    ground(ramp,lambda x,z:floor(x,z)+.1*(z-top)/(top-toe),'paving')
    for x in [-23,25]:
        face([(x,floor(x,top),top),(x,floor(x,top)-.10,top),(x,floor(x,toe)-.10,toe)],'ash')
    # In plan, long narrow grass wedges fan out away from the lobby.
    # Stone edging is flush with the public walk. Leave the doorway clear.
    for l,r,tx,w in [(-22.85,-17.92,-10.2,2.44),(-14.61,-10.13,-4.14,1.71),
                     (-5.8,-1.65,1.45,1.29),(17.65,22.37,14.61,1.71)]:
        polygon=[(l,-45.73),(r,-45.73),(tx+w,-39.93),(tx,-39.93)]
        ground(polygon,lambda x,z:floor(x,z)+.009,'turf')
        for p,q in zip(polygon,polygon[1:]+polygon[:1]):
            strip(p,q,lambda x,z:floor(x,z)+.016,.112,'edge',False)
            strip(p,q,lambda x,z:floor(x,z)+.018,.053,'tile')
        for a,d in [(.15,.078),(.47,.09),(.85,.045)]:
            strip((l+(r-l)*a,-45.70),(tx+w*a,-40.05),
                  lambda x,z:floor(x,z)+.014,d,'moss')
    for l,r in [(-22.93,-22.71),(-2.06,4.66),(12.13,16.7),(24.65,24.82)]:
        strip((l,-45.79),(r,-39.8),lambda x,z:floor(x,z)+.011,.11,'band',False)
    for k in range(5):
        z=-45.67+1.37*k
        flat(3.82,13.27,z,z+.035,.009,'edge',True)
    # Pale stone curb and saw cuts. The parking court stays open.
    for l,r,z in [(-40.7,50,-39.48),(22.6,50,42.51)]:
        flat(l,r,z,z+.16,.012,'band')
    for a,b,x in [(-39.45,-18.1,49.96),(-18.02,25.28,52.02),
                  (25.34,42.45,49.96),(-38.7,5.9,-49.65)]:
        flat(x,x+.16,a,b,.012,'band')
    for a,b,l,r in [(-39.28,-34.8,-32.9,49.91),(35.3,42.49,22.55,49.91),
                    (-34.75,-17.32,43.6,49.91),(24.5,35.1,43.6,49.91)]:
        for i in range(1,int((r-l)/2.15)+1):
            x=l+i*2.15
            flat(x,x+.026,a,b,.009,'edge',True)
        for i in range(1,int((b-a)/1.28)+1):
            z=a+i*1.28
            flat(l,r,z,z+.026,.009,'edge',True)
    # Shallow cross-bands run out from each level threshold.
    for x in [4.65,12.78]:
        flat(x,x+.18,-39.22,-34.86,.014,'band')
    for x in [33.08,38.69]:
        flat(x,x+.18,35.22,42.44,.014,'band')
    for z in [-33.33,-27.23]:
        flat(43.51,49.9,z,z+.15,.014,'band')
    for i in range(9):
        strip((-49.68,-38.5+i*4.84),(west(-38.5+i*4.84),-38.5+i*4.84),
              lambda x,z: floor(x,z)+.013,.035,'edge')
    for i in range(4):
        u=1.6*i+.68
        strip((west(-38.63)+u,-38.63),(west(5.9)+u,5.9),
              lambda x,z: roof(x,z)+.018,.034,'edge')
    # Rails across the inclined stone apron, as in the plaza photograph.
    limit=plan['limit']
    def rails(p,q,posts):
        def at(i,h):
            x=p[0]+(q[0]-p[0])*i/posts
            z=p[1]+(q[1]-p[1])*i/posts
            return (x,roof(x,z)+h,z)
        tube(at(0,1.025),at(posts,1.025),.042,'rail')
        for h in [.18,.49,.77]:
            wire(p,q,roof,h,'rail')
        for i in range(posts+1):
            tube(at(i,0),at(i,1.03),.034,'rail',i%3!=0,4)
            if i!=posts:
                for j in range(1,7):
                    x,y,z=at(i+j/7,.18)
                    face([(x-.009,y,z-.013),(x+.009,y,z+.013),
                          (x+.009,y+.845,z+.013),(x-.009,y+.845,z-.013)],'rail',True)
    lo, hi=-38.66,5.86
    rails((west(lo)+limit,lo),(west(hi)+limit,hi),24)
    rails((west(lo)+limit,lo),(-19.4,lo+.085),8)
    for z in [lo,hi]:
        rails((west(z),z),(west(z)+limit,z),4)


def stairs():
    r=plan['stair']
    count, rise, depth, toe = r['count'], r['rise'], r['depth'], r['toe']
    rails=r['rails']
    a,b=rails[0]-.17,rails[-1]+.17
    landing=toe-depth*count
    flat(43.5,landing,a,b,rise*count,'paving')
    for z in [a,b]:
        wall((43.5,z),(landing,z),floor,lambda x,z: floor(x,z)+rise*count,'ash')
    for k in range(count):
        right=toe-depth*k
        left=right-depth
        h=rise*(k+1)
        flat(left,right,a,b,h,'paving')
        flat(right-.054,right-.011,a,b,h+.007,'edge',True)
        wall((right,b),(right,a),lambda x,z: floor(x,z)+h-rise,lambda x,z:floor(x,z)+h,'ash')
        for z in [a,b]:
            wall((left,z),(right,z),floor,lambda x,z:floor(x,z)+h,'ash')
        for z in rails[1:-1]:
            flat(left+.003,right-.058,z-.023,z+.023,h+.007,'edge',True)
    for z in rails:
        def p(k,h):
            x=toe-k*depth
            return (x,floor(x,z)+rise*k+h,z)
        tube(p(.12,1.008),p(count+.2,1.008),.047,'bright',False,6)
        tube(p(.12,.49),p(count+.2,.49),.027,'rail',True,5)
        for k in [.32,3.9,7.9,11.86]:
            tube(p(k,0),p(k,1.008),.039,'rail',False,5)
            tube(p(k,.12),p(k,.19),.074,'cap',True,6)
        if z in (rails[0],rails[-1]):
            x=landing-.01
            y=floor(x,z)+rise*count
            for h in [1.05,.5]:
                tube((43.6,y+h,z),(x,y+h,z),.037,'bright')
            for i in range(11):
                q=43.65+i*.18
                tube((q,y,z),(q,y+1.04,z),.018,'rail',True,3)
    for z in [-11.8,-.4,11.51,23.51]:
        flat(43.72,45.46,z,z+.11,1.817,'band')


def glazing(p,q,shade,bays,doors=()):
    # A graphite grid with alternating short rails, as opposed to a full
    # spandrel at every floor. The curved foyer image is generated from
    # the positions of these faces and remains visible from a distance.
    dx, dz=q[0]-p[0], q[1]-p[1]
    L=hypot(dx,dz)
    dx/=L
    dz/=L
    def at(u,h,v=0):
        return (p[0]+u*dx-v*dz,h,p[1]+u*dz+v*dx)
    def top(u):
        x,_,z=at(u,0)
        return roof(x,z)-.82
    def quad(a,b,lo,y,z,c,fine=False):
        a1,b1=min(top(a),y),min(top(b),y)
        if min(a1,b1)<lo+.006:
            if max(a1,b1)<lo+.006:
                return
            t=(lo-a1)/(b1-a1)
            if a1<lo+.006:
                face([at(a+t*(b-a),lo,z),at(b,lo,z),at(b,b1,z)],c,fine)
            else:
                face([at(a,lo,z),at(a+t*(b-a),lo,z),at(a,a1,z)],c,fine)
            return
        face([at(a,lo,z),at(b,lo,z),at(b,b1,z),at(a,a1,z)],c,fine)
    width=L/bays
    for i in range(bays):
        a,b=width*i, width*(i+1)
        door=any(abs(a-u)<w+.145 for u,w in doors)
        quad(a,b,-4,36,0,shade)
        top0,top1=top(a),top(b)
        face([at(a,top0-.23,.04),at(b,top1-.23,.04),at(b,top1,.04),at(a,top0,.04)],'frame')
        start=3.37 if door else -.5
        w=.15 if i%4==0 else .072
        quad(a,a+w,start,36,.155,'frame',i%2==1)
        for x in [a,a+w]:
            if top(x)>start+.01:
                face([at(x,start,.012),at(x,start,.155),at(x,top(x),.155),at(x,top(x),.012)],
                     'muntin',i%4!=0)
        if i%4==0:
            quad(a+.012,a+.035,start,36,.162,'bright',True)
            # Paired extrusions at the main bays catch a fine rim of sky.
            quad(a+.198,a+.245,start,36,.112,'muntin',True)
            face([at(a+.21,start,.014),at(a+.21,top(a+.21),.014),
                  at(a+.21,top(a+.21),.112),at(a+.21,start,.112)],'muntin',True)
        if not door and top(a)>1.45:
            quad(a+.14,b-.06,.28,.37,.052,'frame',True)
            quad(a+.14,b-.06,.37,.396,.056,'bright',True)
        # Alternating upper and lower short rungs between the main rails.
        for j in range(4):
            h=4.13+4.74*j
            quad(a,b,h,h+.13,.088,'frame')
            if min(top0,top1)>h+.17:
                face([at(a,h,.02),at(b,h,.02),at(b,h,.093),at(a,h,.093)],'return',True)
                quad(a,b,h+.102,h+.13,.091,'bright',True)
            y=h-(1.48 if i%2 else 3.16)
            if y>=start:
                quad(a,b,y,y+.069,.062,'muntin',True)
        if shade!='east' and not door:
            x,_,z=at(a,0)
            quad(a,b,floor(x,z)-.22,floor(x,z)+.178,.125,'return')
    quad(L-.14,L,-.5,36,.145,'frame')


def lobby():
    # Opaque-faced curtain wall and its return. The first and second
    # floors of the architect's plan show separate doors to the park.
    glazing((43.5,-34.8),(-33.7,-34.8),'north',38,[(34.7,3.99)])
    glazing((43.5,35.2),(43.5,-34.8),'east',36,[(65.4,3),(41.45,3.47)])
    glazing((27,35.2),(43.5,35.2),'sky',9,[(9,2.8)])
    # Diagonal backstage return, solid above a recessed ribbon. The
    # projection of the fly tower breaks the rhythm along this edge.
    p,q=(west(4.6)+plan['limit'],4.6),(27,35.2)
    def front(t,v=0):
        return (p[0]+(q[0]-p[0])*t-.431*v, p[1]+(q[1]-p[1])*t+.903*v)
    wall(p,q,lambda x,z:-5,lambda x,z: roof(x,z)-.8,'limestone')
    for k in range(1,8):
        y=2.1*k
        a=.54+max(0,k-6)*.16
        if y+.1>roof(*front(a))-.88:
            continue
        wall(front(a,.028),front(.999,.028),lambda x,z:y,lambda x,z:y+.035,'edge',True)
    for k in range(15):
        a,b=front(.541+k*.030,.02),front(.541+k*.030,.046)
        wall(a,b,lambda x,z:.75,lambda x,z:roof(x,z)-1,'edge',True)
        wall(b,front(.5416+k*.030,.046),lambda x,z:.75,lambda x,z:roof(x,z)-1,'ash',True)
    for i in range(15):
        a,b=front(.542+i*.030,.059),front(.569+i*.030,.059)
        for j in [0,1]:
            y=1.17+j*4.07
            for d in [.542,.555,.568]:
                u=d+i*.03
                wall(front(u,.085),front(u+.0011,.085),lambda x,z:y,lambda x,z:y+1.96,'frame',True)
            wall(front(.541+i*.030,.11),front(.57+i*.030,.11),
                 lambda x,z:y+1.88,lambda x,z:y+1.97,'seam',True)
            ground([front(.541+i*.030,.052),front(.57+i*.030,.052),
                    front(.57+i*.030,.24),front(.541+i*.030,.24)],
                   lambda x,z:y+1.97,'cap',True)
            wall(a,b,lambda x,z:y,lambda x,z:y+1.93,['smoke','sky','smoke','glow'][i%4])
            wall(front(.541+i*.030,.083),front(.57+i*.030,.083),
                 lambda x,z:y-.08,lambda x,z:y+.023,'seam',True)
    barrier=plan['limit']
    for v in [-34.8,4.6]:
        a=west(v)+barrier
        wall((a,v),(a+.22,v),lambda x,z:-4,lambda x,z:roof(x,z)-.24,'ash')
    wall((west(4.6)+barrier,4.6),(west(-34.8)+barrier,-34.8),
         lambda x,z:-4,lambda x,z:roof(x,z)-.5,'ash')
    # The low corner under the incline is faced in stone up to the point
    # where there is enough headroom to use the north porch.
    wall((-33.2,-38.72),(-27.55,-38.72),lambda x,z:-4,lambda x,z:roof(x,z)-.77,'tile')
    wall((-27.55,-38.72),(-27.55,-34.8),lambda x,z:-4,lambda x,z:roof(x,z)-.8,'ash')


def entry(x,z,dx,dz,h,span):
    w = span*.5
    def pt(u,y,v):
        a, b=x+u*dx-v*dz, z+u*dz+v*dx
        return (a, y+h+floor(a,b), b)
    def front(a,b,lo,hi,v,c,fine=False):
        face([pt(a,lo,v),pt(b,lo,v),pt(b,hi,v),pt(a,hi,v)],c,fine)
    def trim(a,b,lo,hi,v0,v1,c,fine=False):
        front(a,b,lo,hi,v1,c,fine)
        for u in [a,b]:
            face([pt(u,lo,v0),pt(u,lo,v1),pt(u,hi,v1),pt(u,hi,v0)],c,fine)
        for y in [lo,hi]:
            face([pt(a,y,v0),pt(b,y,v0),pt(b,y,v1),pt(a,y,v1)],c,fine)
    # The door remains closed like the rest of the exterior. Pale glass,
    # dark returns, sill, transom, push bars and brushed-metal handles.
    trim(-w,w,-.04,3.31,.006,.225,'ink')
    trim(-w-.22,w+.22,3.18,3.34,.015,1.22,'muntin')
    front(-w-.22,w+.22,3.207,3.25,1.228,'return',True)
    # Brushed portal reveals and a pair of narrow recessed soffit strips.
    for v in [.43,1.067]:
        face([pt(-w-.08,3.165,v),pt(w+.08,3.165,v),
              pt(w+.08,3.165,v+.044),pt(-w-.08,3.165,v+.044)],'return',True)
    for sign in [-1,1]:
        u=sign*(w-.094)
        trim(u-.104,u+.104,-.02,3.2,.114,.394,'frame')
        front(u-.041,u+.041,.016,3.14,.4,'bright')
        trim(u-.083,u+.083,.025,.24,.392,.426,'cap',True)
        trim(u-.054,u+.054,2.65,3.132,.397,.42,'lamp',True)
    for i in range(6):
        a=(i-3)*(span-.39)/6
        b=(i-2)*(span-.39)/6
        colour=['smoke','door','glow','glow','door','smoke'][i]
        front(a+.022,b-.021,.07,2.54,.249,colour)
        front(a+.01,b-.01,2.65,3.131,.262,'glow')
        if i!=0:
            trim(a-.036,a+.036,.04,3.15,.239,.304,'frame',i%2==1)
        front(a+.03,b-.03,.957,1.017,.274,'bright',True)
        front(a+.045,b-.045,.082,.172,.276,'seam',True)
        front(a+.045,b-.045,.172,.215,.278,'bright',True)
        front(a+.05,b-.05,2.47,2.512,.278,'cap',True)
        front(a+.03,b-.03,1.42,1.459,.274,'band')
        if i in [1,2,3,4]:
            u=b-.129 if i%2==1 else a+.129
            tube(pt(u,.79,.35),pt(u,1.43,.35),.034,'brass',True,6)
            for y in [.80,1.42]:
                tube(pt(u,y,.263),pt(u,y,.35),.023,'bright',True,4)
        m=(a+b)*.5
        face([pt(m-.29,3.17,.74),pt(m+.29,3.17,.74),
              pt(m+.29,3.17,.83),pt(m-.29,3.17,.83)],'lamp')
    for y in [.022,2.54]:
        trim(-w+.09,w-.09,y,y+.097,.218,.321,'muntin')
    front(-.17,.17,2.56,2.638,.326,'ink',True)
    # Recessed bronze threshold grate with steel edges.
    for a,b in [(.409,.94),(.95,1.08)]:
        face([pt(-w,.011,a),pt(w,.011,a),pt(w,.011,b),pt(-w,.011,b)],'seam')
    for i in range(10):
        v=.443+.062*i
        face([pt(-w,.016,v),pt(w,.016,v),pt(w,.016,v+.023),pt(-w,.016,v+.023)],
             'cap',True)


def eaves():
    # Dark joints in the folded metal soffit. Slots in the reveals align
    # with the lobby mullions instead of floating in front of the glass.
    def low(x,z):
        return roof(x,z)-.898
    def wing(t):
        return 49.90 + .5*(t+38.3)/87.9
    for i in range(43):
        z=-37.91+i*2.03
        x=wing(z)
        strip((43.56,z),(x,z),low,.042,'return')
        strip((x-.11,z),(x,z),low,.078,'cap')
    for k in [1.6,3.3,5.1]:
        strip((50-k,-38.13),(50.44-k,43.72),low,.046,'return')
    for z in [-32,-28,-12,-8,-4,0,4,8,12,16,20,24,28,32]:
        strip((45.7,z),(46.4,z),low,.088,'lamp')
    for i in range(35):
        x=-27.2+i*2.07
        z=-38.8+.5*(x+40.7)/90.7
        strip((x,z+.04),(x,-34.88),low,.041,'return')
        if i%2 and x>-14:
            strip((x-.29,-36.39),(x+.29,-36.39),low,.081,'lamp')
    strip((-26.9,-36.71),(43.4,-36.31),low,.046,'return')


def benches():
    # Leave clear routes around the low seats. The two articulated
    # backs frame the north porch in the KTO street photograph.
    for x,z,back in plan['benches']:
        def slat(a,b,y,h,v,w,shade,fine):
            def level(x,z):
                return floor(x,z)+h
            if back:
                a,b,v,w=v,w,a,b
            poly=[(x+a,z+v),(x+b,z+v),(x+b,z+w),(x+a,z+w)]
            ground(poly,level,shade,fine)
            for p,q in zip(poly,poly[1:]+poly[:1]):
                wall(q,p,lambda x,z:floor(x,z)+y,level,shade,fine)
        for k in [-1.05,1.05]:
            slat(-.235,.235,0,.10,k-.08,k+.08,'return',False)
            slat(-.21,.21,.09,.43,k-.052,k+.052,'rail',False)
        slat(-.31,.31,.39,.454,-1.37,1.37,'return',False)
        for j in range(5):
            a=-.30+j*.123
            slat(a,a+.103,.455,.481,-1.36,1.36,'timber' if back else 'slat',True)
        if back:
            for k in [-1.05,1.05]:
                slat(.22,.273,.441,.875,k-.039,k+.039,'rail',False)
            for k in range(3):
                h=.536+.128*k
                slat(.156,.218,h,h+.108,-1.36,1.36,'timber',False)


def entrances():
    for frame in plan['entrances']:
        entry(*frame)


for build in [roof_fan,plaza,stairs,lobby,entrances,eaves,benches]:
    before=len(faces)
    build()
    print(build.__name__,sum(len(p)-2 for p in faces[before:]),'triangles')


mesh=bpy.data.meshes.new('Sejong folded stone roof and public entrances')
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate():
    raise ValueError('Malformed glass or paving')
obj=bpy.data.objects.new(mesh.name,mesh)
bpy.context.scene.collection.objects.link(obj)
mesh.calc_loop_triangles()
triangles=[]
for tri in mesh.loop_triangles:
    detail, shade=tags[tri.polygon_index]
    xyz=[]
    for i in tri.vertices:
        x,z,y=mesh.vertices[i].co
        xyz.append([round(x,5),round(y,5),round(-z,5)])
    triangles.append([detail,shade,*xyz])
dst.write_text(json.dumps(triangles,separators=(',',':')),encoding='utf8')
