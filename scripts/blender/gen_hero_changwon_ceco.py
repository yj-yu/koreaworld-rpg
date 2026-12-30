"""CECO, Changwon. Geometry pass of node scripts/gen-changwon-details.mjs changwon-ceco.
Plan units are metres east along the main facade, south, up. The packer
handles the street rotation, quantisation, night atlas and two draw ranges.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--')+1:])
plan = json.loads(src.read_text(encoding='utf-8'))
gates = plan['gates']
paint = plan['paint']
top = plan['top']
verts, faces, kinds = [], [], []
NEAR = True


def face(points, colour, detail=False):
    first = len(verts)
    verts.extend((x, -z, y) for x, z, y in points)
    faces.append(tuple(range(first, len(verts))))
    kinds.append((int(detail), paint.get(colour, colour)))


def front(a, b, z, low, high, colour, d=False):
    face([(a,z,low), (a,z,high), (b,z,high), (b,z,low)], colour, d)


def side(x, z0, z1, lo, hi, colour, d=False):
    face([(x,z0,lo), (x,z1,lo), (x,z1,hi), (x,z0,hi)], colour, d)


def lid(a, b, z0, z1, y, colour, d=False):
    face([(a,z0,y), (a,z1,y), (b,z1,y), (b,z0,y)], colour, d)


def casing(a, b, z0, z1, lo, hi, colour, d=False):
    # Face, returns and exposed underside. The far edge meets the facade.
    front(a,b,z0,lo,hi,colour,d)
    for x in (a,b):
        side(x,z0,z1,lo,hi,colour,d)
    lid(a,b,z1,z0,lo,colour,d)
    lid(a,b,z0,z1,hi,colour,d)


def tube(x, z, r, bottom, height, colour, n=10, d=False):
    def p(i, h):
        t = math.tau*i/n
        return (x + math.cos(t)*r, z + math.sin(t)*r, h)
    for i in range(n):
        face([p(i,bottom), p(i,height), p(i+1,height), p(i+1,bottom)], colour, d)


def barrel():
    # K-MICE 3003, broad barrel glazing rather than a solid curved roof.
    # Each applied strip follows the same chord as the glass underneath it.
    def arc(x, f, lift=0):
        a = f*math.pi/2
        return (x, -25.5-(14.5+lift)*math.cos(a), 6.48+(16.12+lift)*math.sin(a))
    def strip(x, X, k, t, lift, mat, d):
        face([arc(x,k,lift),arc(x,t,lift),arc(X,t,lift),arc(X,k,lift)],mat,d)
    n = 10
    for j in range(n):
        a, b = j/n, (j+1)/n
        for i in range(17):
            x = -96+i*166/17
            strip(x,x+166/17,a,b,0,('curve','curve2','curve')[i%3],False)
        # Mullions stay visible under the sky highlight.
        for i in range(69):
            x = -96+i*166/68
            heavy = i in (0, 2, 44, 45, 68)
            w = .154 if heavy else .036
            strip(x-w,x+w,a,b,.055,'silver' if heavy else 'rib',i%4!=0 and not heavy)
        def rail(x, f):
            p,q = arc(x,a,.041),arc(x,b,.041)
            return tuple(l+(r-l)*f for l,r in zip(p,q))
        for u in (0, .5):
            face([rail(-96,u),rail(-96,u+.031),rail(70,u+.031),rail(70,u)],
                 'rib', u != 0)
        p,q = arc(70,a),arc(70,b)
        face([p,q,(70,q[1],-7),(70,p[1],-7)],'stone')
    front(-96,70,-40,-7,.2,'plinth')
    # Foyer behind the main gate, interrupted by the side buildings.
    for i in range(68):
        x, w = -96+i*166/68, 166/68
        front(x,x+w,-40,.2,6.48,'lobby' if i%5 else 'lobby2')
        front(x-.053,x+.053,-40.06,.16,6.55,'frame',NEAR)
        front(x+.06,x+w-.06,-40.035,1.73,2.03,'horizon',NEAR)
        if i%4:
            u = x+.22+(.32 if i%2 else 0)
            front(u,u+.14,-40.043,.26,3.55,'tint',NEAR)
            front(u+.142,u+.171,-40.05,.35,3.26,'zinc',NEAR)
        if i%3!=2:
            face([(x+.012,-40.049,3.25),(x+.78,-40.049,3.25),
                  (x+1.43,-40.049,3.61),(x+.013,-40.049,3.61)],'reflection',NEAR)
        if i%3:
            front(x+.42,x+w-.3,-40.025,4.32,4.385,'lamp',NEAR)
    for y in (1.38,3.68,5.08,6.32):
        front(-96,70,-40.07,y,y+.095,'rib')
    # Lower crown and the meeting rooms along the back edge of the roll.
    casing(-94,17,-26,-19,22.5,23.28,'stone')
    front(-94,17,-19,22.5,23.28,'frame')
    front(-94,16,-26.05,22.58,22.92,'shadow')


def west_tower():
    # 1F entrance under a lifted corner. 3F Hall 3, 6F and 7F rooms
    # and the office floors are identified in CECO's published section.
    x0,x1,z,y = -130,-96,-63,8.6
    front(x0,x1,-58,-7,2.45,'plinth')
    front(x0,x1,-58,2.45,y,'lobby')
    for i in range(14):
        x = x0+i*2.43
        front(x-.042,x+.042,-58.065,2.48,y,'frame',NEAR)
    for x in (x0,x1):
        side(x,-58,45,-7,34,'stone')
        side(x,z,-58,y,34,'stone')
        side(x,z,-10,34,top,'stone')
        for j in range(11):
            zz = z+4.78*j
            side(x+(-.042 if x==x0 else .042),zz,zz+.065,y,top,'joint',NEAR)
        for i in range(9):
            h = 9.05+i*3.43
            outside = x+(-.06 if x==x0 else .06)
            side(outside,z,-10,h,h+.07,'joint',NEAR)
            side(outside,z+(3 if i>4 else 10),-13,h+.6,h+2.43,'office')
            for j in range(10):
                zz = z+4.68*j+1
                side(x+(-.093 if x==x0 else .093),zz,zz+.12,h+.5,h+2.57,'silver',NEAR)
    front(x0,x1,45,-7,34,'stone')
    front(x0,x1,-10,34,top,'stone')
    lid(x0,x1,-10,45,34,'zinc')
    lid(x0,x1,-63,-10,top-.06,'stone')
    for z0 in (-55,-45,-35):
        lid(-127,-99,z0,z0+7,top,'zinc',NEAR)
    for i in range(7):
        side(-130.046,-10,44,9+i*3.43,9.1+i*3.43,'joint',NEAR)
        front(x0,x1,45.04,9+i*3.43,9.12+i*3.43,'joint',NEAR)
    for j in range(10):
        side(-130.066,-9+5*j,-4.5+5*j,24.4,27.3,'office')
        side(-130.066,-9+5*j,-4.5+5*j,29.1,32,'office')
    for i in range(22):
        lid(-129,-97,-9+2.4*i,-8.93+2.4*i,34.033,'joint',NEAR)

    # A creased metal return bisects the two glass planes. Clip each
    # diagonal ribbon to the raised edge before sending it to Blender.
    # Recess the mirrored corner behind the diagonal edge where the
    # tall screen lifts off the lower glass. Retain depth at street level.
    face([(x0,z,y),(x0,z,top),(x1,z,top),(x1,z,y+1.73*8.2),(-104.2,z,y)],'screen')
    side(x1-.12,z,-58,y,y+1.73*8.2,'frame')
    front(x0,x0+3.2,z-.039,y,top,'stone')
    def clip(points, boundary):
        out = []
        for a,b in zip(points, points[1:]+points[:1]):
            u,v = boundary(*a),boundary(*b)
            if u*v<0:
                out.append(tuple(i+(j-i)*u/(u-v) for i,j in zip(a,b)))
            if v>=0:
                out.append(b)
        return out
    slope = 1.68
    for sign in (-1,1):
        for i in range(-12,28):
            def endpoint(t, offset):
                return (t, slope*sign*(t+113)+i*3.09+offset)
            p = [endpoint(-126.8,-.123),endpoint(-126.8,.123),
                 endpoint(-96,.123),endpoint(-96,-.123)]
            for bound in (lambda x,h:h-y, lambda x,h:top-h,
                          lambda x,h:h-y-1.73*(x+104.2)):
                p = clip(p,bound)
            if len(p)>=3:
                face([(x,z-.089,h) for x,h in p],'lattice',i%2!=0)
    p,r = (-104.2,z-.062,y), (x1,z-.062,y+1.73*8.2)
    m = (x1,z+4.93,y)
    face([p,r,m],'mirror')
    face([p,r,(x1,z-.12,r[2]+.55),(-104.52,z-.12,y)],'silver')
    # Horizontal display glass returns from this corner to the foyer.
    for i in range(1,7):
        t = i/7
        u = -104.2+t*8.2
        h1 = y+1.73*8.2*t
        z1 = z-.062+4.992*t
        face([(u,z1-.04,y),(u,z-.104,h1),(u+.061,z-.104,h1),(u+.061,z1-.04,y)],'frame',NEAR)
        face([(u,z-.104,h1),(x1,z1-.04-4.992*(2*t-1),h1),(x1,z1-.04-4.992*(2*t-1),h1+.07),
              (u,z-.104,h1+.07)],'frame',NEAR)
    for i in range(12):
        u=-126.6+2*i
        height = y+max(0,1.73*(u+.04+104.2))
        front(u,u+.042,z-.035,height,top,'rib',NEAR)
    for i in range(1,10):
        h1=y+i*3.13
        front(-126.52,min(-96,-104.2+(h1-y)/1.73),z-.035,h1,h1+.052,'rib',NEAR)
    # Silver mullions, a sill and darker mirror glass flank the western doors.
    front(-104.2,-96,z+4.94,2.37,8.58,'mirror')
    for i in range(4):
        u=-104.2+i*2.05
        front(u,u+.067,z+4.905,2.37,8.61,'rib',NEAR)
    front(-104.2,-96,z+4.921,2.38,2.86,'zinc')
    front(-104.2,-96,z+4.911,3.23,3.88,'horizon',NEAR)
    front(-127,x1,z-.135,y,y+.45,'silver')
    front(-127,x1,z-.08,top-1.05,top,'silver')
    # Horizontal reveals, ends and crown above the first floor.
    for i in range(11):
        h=9.02+i*3.04
        front(x0,x0+3.2,z-.07,h,h+.058,'joint',NEAR)
    face([(-126.8,z-.145,33.68),(-126.8,z-.145,35.77),(-109,z-.145,35.77),
          (-110.25,z-.145,33.68)],'stone')
    front(-126.8,-110.25,z-.16,33.74,34.1,'plinth')


def east_wing():
    front(24,43,-53,-7,18,'stone')
    lid(24,43,-53,-39,18,'zinc')
    for x in (24,43):
        side(x,-53,-39,-7,18,'stone')
    for j in range(4):
        y = j*3.93+1.2
        front(24,43,-53.041,y,y+2.67,'teal')
        side(23.96,-53,-39,y,y+2.67,'teal')
        for i in range(8):
            x = 24+i*2.39
            front(x,x+.067,-53.08,y,y+2.67,'frame',NEAR)
    front(43,80,-58,-7,7.6,'stone')
    # Split ashlar, the parking grille and a sloping reveal to the lobby.
    for u in range(44,80,2):
        front(u,u+.049,-58.02,.8,7.6,'joint',NEAR)
    for i in range(7):
        y=.96+i*.89
        front(43,80,-58.022,y,y+.042,'joint',NEAR)
    front(65.8,76.32,-58.067,5.69,7.32,'shadow')
    for i in range(12):
        y=5.7+i*.135
        front(65.8,76.32,-58.107,y,y+.046,'frame',NEAR)
    for t in (67,69.5,72,74):
        front(t,t+.061,-58.131,5.7,7.31,'zinc',NEAR)
    front(50,62,-58.05,1.32,7.6,'teal')
    face([(50,-58.085,2.05),(50,-58.085,7.6),(48.7,-58.085,7.6)],'teal')
    face([(62,-58.085,2.05),(62,-58.085,7.6),(63.3,-58.085,7.6)],'teal')
    for u in (50,51.5,53,54.5,56,57.5,59,60.5,62):
        front(u,u+.058,-58.099,1.4,7.59,'frame',NEAR)
    for y in (4.85,6.12):
        front(50,62,-58.091,y,y+.051,'rib',NEAR)
    # Shuttered parking recess beside the east pedestrian entry.
    front(66,76,-58.13,-7,5.2,'shadow')
    front(66,76,-58.16,5.2,5.48,'silver')
    for j in range(21):
        y = -.15+j*.254
        front(66,76,-58.185,y,y+.054,'frame',NEAR)
    for i in (65.72,76):
        front(i,i+.28,-58.26,-7,5.5,'stone')
        for j in range(3):
            y = 1.9+j*.35
            front(i,i+.28,-58.31,y,y+.135,'brass',NEAR)
    for x in (43,80):
        side(x,-58,-42,-7,7.6,'stone')
        side(x,-61,-42,7.6,23,'teal')
    front(43,80,-61,7.6,23,'teal')
    for i in range(16):
        x = 43+i*37/16
        front(x,x+.1,-61.05,7.6,23,'rib',NEAR)
    for j in range(4):
        y = 8+j*3.86
        front(43,80,-61.07,y,y+.71,'shadow')
        for x in (42.94,80.06):
            side(x,-61,-42,y,y+.71,'shadow')
    front(43,80,-42,-7,23,'stone')
    lid(43,80,-61,-42,23,'zinc')
    casing(55,67,-56,-46,23,24.5,'stone')
    front(55,67,-46,23,24.5,'stone')
    for x in range(56,67):
        front(x,x+.42,-56.07,23.1,24.1,'joint',NEAR)
    # Upper convention hall on the rising street. 3008 and 3009 show
    # uninterrupted glazing below a projected soffit. Extend the bays
    # down to the lower level too. The overview has no corresponding hill.
    ring = plan['corner']
    face([(x,z,19.5) for x,z in ring],'zinc')
    def offset(i):
        x,z=ring[i]
        def normal(a,b):
            u,v=b[0]-a[0],b[1]-a[1]
            h=math.hypot(u,v)
            return v/h,-u/h
        a,b=normal(ring[i-1],ring[i])
        c,d=normal(ring[i],ring[(i+1)%len(ring)])
        k=1+a*c+b*d
        return ((a+c)/k,(b+d)/k)
    for j,((x,z),(X,Z)) in enumerate(zip(ring,ring[1:]+ring[:1])):
        span = math.hypot(X-x,Z-z)
        a,b = offset(j)
        u,v = offset((j+1)%len(ring))
        def at(t, h, depth=0):
            return (x+(X-x)*t+(a+t*(u-a))*depth,z+(Z-z)*t+(b+t*(v-b))*depth,h)
        def panel(t,T,y,Y,d,colour,near=False):
            face([at(t,y,d),at(t,Y,d),at(T,Y,d),at(T,y,d)],colour,near)
        if j>=len(ring)-3:
            panel(0,1,-7,19.5,0,'stone')
            continue
        n=max(1,round(span/2.4))
        panel(0,1,-7,1.03,0,'plinth')
        panel(0,1,1.03,8.5,0,'stone')
        panel(0,1,8.5,9.72,0,'silver')
        panel(0,1,18.75,19.5,0,'frame')
        if x>=109:
            panel(0,1,1.11,8.46,.037,'lobby')
        for i in range(n):
            t,T=i/n,(i+1)/n
            tint = ('blue','blue','azure','blue','teal')[(j+i)%5]
            panel(t,T,9.72,18.75,0,tint)
            panel(t,t+.034/n,9.71,18.74,.058,'rib',NEAR)
            panel(t,t+.031/n,1,8.5,.06,'frame',NEAR)
            panel(t,t+.032/n,8.5,9.72,.061,'joint',NEAR)
            face([at(t,19.13),at(t,19.13,2.68),at(t+.033/n,19.13,2.68),at(t+.033/n,19.13)],'joint',NEAR)
        for y in (4.35,8.55,9.71,12.27,15.4,18.53):
            panel(0,1,y,y+.085,.067,'frame',NEAR)
        for y in (19.17,19.5):
            face([at(0,y),at(1,y),at(1,y,2.68),at(0,y,2.68)],'stone' if y>19.4 else 'zinc')
        panel(0,1,19.17,19.5,2.68,'silver')
        panel(0,1,19.19,19.26,2.704,'cove',NEAR)
    # Framing at the hillside road. Follow its angled face, not an x-aligned plane.
    def trim(z0,z1,lo,hi,depth,mat,detail=False):
        def pt(t,y):
            return (110+(t+25)*1.4/65.2+depth,t,y)
        face([pt(z0,lo),pt(z1,lo),pt(z1,hi),pt(z0,hi)],mat,detail)
    for t in (9.3,16.7):
        trim(t-.17,t+.17,1.03,15.36,.18,'silver')
    for t in (10.7,12.2,13.7,15.2):
        trim(t-.05,t+.05,9.78,14.77,.16,'post',NEAR)
    trim(9.3,16.7,9.8,14.8,.098,'lobby2')
    trim(9.14,16.86,14.8,15.36,.184,'silver')
    trim(9.3,16.7,14.61,14.72,.14,'cove',NEAR)


def canopy(g):
    name,z0,z1,roof = g['name'],g['z'],g['column'],g['soffit']
    west = name == 'west'
    main = name == 'main'
    a,b,n = {'main':(-91,12,-51.5),'west':(-130,-96,-63),'east':(43,80,-61)}[name]
    lid(a,b,z0,n,roof,'ceiling')
    if main:
        front(a,b,n,roof,roof+.64,'silver')
        lid(a,b,n,z0,roof+.64,'zinc')
        for x in (a,b):
            side(x,n,z0,roof,roof+.64,'zinc')
        front(a,b,n-.038,roof+.14,roof+.21,'shadow',NEAR)
        front(a,b,n-.041,roof+.38,roof+.467,'frame',NEAR)
    else:
        front(a,b,n-.014,roof,roof+.24,'silver')
    for z in (n+.13, z0-.19):
        lid(a,b,z,z+.105,roof-.04,'linear')
    for i in range(1,round((b-a)/1.4)):
        x = a+i*1.4
        lid(x,x+.047,z0,n,roof-.019,'frame',NEAR)
    n_slats = 16 if main else 22
    for j in range(1,n_slats):
        z = n+(z0-n)*j/n_slats
        lid(a,b,z,z+.038,roof-.024,'frame',NEAR)
    for i in range(round((b-a)/3)):
        x = a+1.35+i*3
        for z in ([n+2,z0-3.1] if main else [n+1.38]):
            lid(x-.23,x+.23,z-.23,z+.23,roof-.04,'shadow',NEAR)
            lid(x-.163,x+.163,z-.15,z+.15,roof-.057,'lamp',NEAR)
    for x in g['posts']:
        radius = g['radius']
        tube(x,z1,radius,-7,roof,'granite' if west else 'post',12)
        # Plinth spans below local grade even if the street tile is still loading.
        base = g['h'] if abs(x-g['x'])<=g['width'] else 0
        tube(x,z1,radius+.027,-5,base+.125,'shadow',8,NEAR)
        tube(x,z1,radius+.045,roof-.26,roof,'silver',10,NEAR)
        for t in (.31, .7):
            h = base+(roof-base)*t
            tube(x,z1,radius+.023,h,h+.044,'joint',8,NEAR)
        if main:
            side(x,z1,z0,roof-.22,roof,'silver',NEAR)
            lid(x-.24,x+.24,z1,z0,roof-.208,'zinc',NEAR)
            for dx in (-.195,.195):
                side(x+dx,z1,z0,roof-.21,roof,'frame',NEAR)


def portals(g):
    h,z,p,doors = g['h'],g['z'],g['pitch'],g['doors']
    width = 1.5*p
    a,b = doors[0]-width-.51,doors[-1]+width+.51
    casing(a,b,z-1.96,z,h+3.24,h+3.78,'header')
    front(a,b,z-1.99,h+3.25,h+3.38,'linear')
    lid(a,b,z-1.77,z-.83,h+3.21,'cove')
    for x in doors:
        a,b = x-width,x+width
        casing(a-.22,b+.22,z-.83,z,h-.14,h+3.24,'silver')
        for t in (a-.22,b+.028):
            casing(t,t+.192,z-.988,z-.83,h,h+3.24,'post')
            front(t,t+.192,z-1.012,h+.04,h+.21,'frame',NEAR)
        front(a,b,z-.961,h+3.087,h+3.14,'frame',NEAR)
        front(a,b,z-.849,h,h+3.15,'lobby2')
        front(a,b,z-.877,h+2.49,h+2.65,'silver')
        front(a,b,z-.88,h+2.66,h+2.93,'reflection',NEAR)
        front(a,b,z-.89,h+3.025,h+3.09,'lamp',NEAR)
        front(a,b,z-.896,h+.037,h+.185,'silver')
        for i in range(3):
            u = a+i*p
            # Three pairs of sliding glass leaves, transom and inner door frames.
            for j in range(2):
                t = u+j*p/2
                front(t,t+p/2,z-.862,h+.18,h+2.49,('leaf','leaf2','leaf3')[(i+j)%3])
                front(t,t+p/2,z-.884,h+.9,h+1.118,'horizon',NEAR)
                front(t+.1,t+p/2-.12,z-.893,h+1.32,h+1.375,'reflection',NEAR)
                front(t+.08,t+p/2-.11,z-.893,h+2.14,h+2.19,'interior',NEAR)
                # Backlit pulls sit just in front of the glass.
                v = u+p/2+(j-.5)*.32
                front(v-.043,v+.043,z-.927,h+.64,h+1.58,'shadow',NEAR)
                tube(v,z-.955,.035,h+.66,h+1.57,'brass',6,NEAR)
                for y in (h+.68,h+1.54):
                    side(v,z-.955,z-.866,y,y+.045,'brass',NEAR)
                # Interior returns and reflected ceiling baffles.
                front(t+.16,t+.21,z-.874,h+.23,h+2.12,'frame',NEAR)
                front(t+.215,t+.249,z-.878,h+.23,h+2.12,'interior',NEAR)
                front(t+.847,t+.904,z-.878,h+.21,h+2.1,'horizon',NEAR)
                face([(t+.14,z-.883,h+2.414),(t+.31,z-.883,h+2.414),
                      (t+.51,z-.883,h+2.225),(t+.435,z-.883,h+2.225)],'cove',NEAR)
            front(u+p/2-.032,u+p/2+.032,z-.91,h+.18,h+2.49,'silver',NEAR)
            # Flush sensor window and slim seal over each pair.
            front(u+p/2-.2,u+p/2+.2,z-.916,h+2.53,h+2.614,'shadow',NEAR)
            lid(u+.16,u+p-.16,z-1.7,z-1.49,h+3.17,'lamp',NEAR)
        for i in range(4):
            t = a+i*p
            front(t-.065,t+.065,z-.937,h+.03,h+3.19,'post')
            side(t+.065,z-.937,z-.865,h+.03,h+3.19,'frame',NEAR)
        for t in (a-.14,b+.14):
            front(t-.052,t+.052,z-.911,h+.09,h+3.24,'cove',NEAR)
        # Inset mat sits within the flat landing.
        lid(a-.14,b+.14,z-2.69,z-.94,h+.016,'mat',NEAR)
        for k in range(5):
            v=z-2.39+.281*k
            lid(a,b,v,v+.048,h+.029,'joint',NEAR)


def plaza(g):
    name = g['name']
    for polygon in g['slabs']:
        face(polygon,name)
    x,z,w,f = g['x'],g['z'],g['width'],g['flat']
    def inlay(left,right,start,end,colour):
        # Subdivide at the grade break to follow both walking planes.
        def at(u,v):
            h = g['h']-g['grade']*max(0,v-f)
            return (x+u,z-v,h+.014)
        for i,j in [(start,min(f,end)),(max(start,f),end)]:
            if j>i:
                face([at(left,i),at(right,i),at(right,j),at(left,j)],colour,NEAR)
    main = name=='main'
    for k in range(1,22):
        v=g['depth']*k/22
        inlay(-w,w,v,v+(.35 if k%3==0 else .046),
              'rose' if main and k%3==0 else 'paver')
    for i in range(-int(w),int(w)+1):
        inlay(i-.014,i+.014,0,g['depth'],'paver')
    for dx in ([-.2,.16] if main else [g['doors'][0]-x]):
        inlay(dx-.06,dx+.06,2.74,g['depth'],'guide')


bpy.ops.wm.read_factory_settings(use_empty=True)
barrel()
west_tower()
east_wing()
for gate in gates:
    canopy(gate)
    portals(gate)
    plaza(gate)
mesh = bpy.data.meshes.new('Changwon Convention Center')
mesh.from_pydata(verts, [], faces)
if mesh.validate():
    raise ValueError('Invalid CECO faces')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()
out = []
for t in mesh.loop_triangles:
    corners = []
    for i in t.vertices:
        x, y, h = mesh.vertices[i].co
        corners.append([round(x,6),round(h,6),round(-y,6)])
    out.append([*kinds[t.polygon_index],*corners])
dst.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
