"""Daejeon Complex Bus Terminal, seen from the two forecourts and the bus lane.

Run through scripts/regional-landmarks/chungcheong/daejeon-oldtown.mjs terminal-daejeon.
Operator photographs slide01 and slide02 and the second floor map show the
rising reveals, glass pier, sloping vestibule and covered bridge. Door axes,
panel sizes, bridge soffit, loading bays and night lights are approximations.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf-8'))
vertices, faces, kinds = [], [], []
NEAR = True


def face(points, colour, near=False):
    # Site +z faces the main plaza. Blender +Z points upwards.
    start = len(vertices)
    vertices.extend((x, -z, h) for x, z, h in points)
    faces.append(tuple(range(start, len(vertices))))
    kinds.append((int(near), plan['colors'][colour]))


def panel(a, b, y, Y, z, col, near=False):
    face([(a,z,y),(b,z,y),(b,z,Y),(a,z,Y)], col, near)


def end(a, b, y, Y, x, col, near=False):
    face([(x,b,y),(x,a,y),(x,a,Y),(x,b,Y)], col, near)


def lid(a, b, z, Z, y, col, near=False):
    face([(a,Z,y),(b,Z,y),(b,z,y),(a,z,y)], col, near)


def box(a, b, z, Z, y, Y, col, near=False, omit=''):
    if 'w' not in omit:
        end(Z,z,y,Y,a,col,near)
    if 'e' not in omit:
        end(z,Z,y,Y,b,col,near)
    if 's' not in omit:
        panel(a,b,y,Y,Z,col,near)
    if 'n' not in omit:
        panel(b,a,y,Y,z,col,near)
    if 't' not in omit:
        lid(a,b,z,Z,Y,col,near)
    if 'b' not in omit:
        lid(a,b,Z,z,y,col,near)


def gate(g):
    # Local t runs along a storefront, d points out to the street.
    x,z,h,n,m,w = (g[k] for k in ('x','z','h','n','m','width'))
    def p(t,d,y):
        return (x+m*t+n*d,z-n*t+m*d,h+y)
    def bar(a,b,y,Y,d,col,near=False):
        face([p(a,d,y),p(b,d,y),p(b,d,Y),p(a,d,Y)],col,near)
    a,b=-w/2,w/2
    for i in range(6):
        s,t=a+w*i/6,a+w*(i+1)/6
        d=.032 if i in (2,3) else 0
        bar(s,t,0,2.89,d,'lobby')
        bar(s,t,2.89,3.52,d,'lobby')
        bar(s,t,1.18,1.24,d+.024,'silver',NEAR)
        bar(s,t,.04,.16,d+.03,'black',NEAR)
    for i in range(7):
        s=a+w*i/6
        bar(s-.045,s+.045,0,3.53,.082,'cap')
        face([p(s+.045,.082,0),p(s+.045,-.02,0),p(s+.045,-.02,3.53),p(s+.045,.082,3.53)],'steel',NEAR)
    for s in (-.14,.14):
        bar(s-.03,s+.03,.84,1.61,.118,'strip',NEAR)
    for t,sign in [(a,-1),(b,1)]:
        s=t+.13*sign
        bar(t-.095,t+.095,0,3.78,.14,'silver')
        d,D=(-.75,.14) if sign<0 else (.14,-.75)
        face([p(s,d,0),p(s,D,0),p(s,D,3.78),p(s,d,3.78)],'steel')
    bar(a,b,2.74,2.97,.1,'black')
    bar(a-.12,b+.12,3.5,3.82,.17,'steel')
    bar(a+.15,b-.15,3.57,3.68,.2,'strip')
    face([p(a-.12,-.75,3.51),p(b+.12,-.75,3.51),p(b+.12,.17,3.51),p(a-.12,.17,3.51)],'under')
    for k in range(3):
        t=-1.85+.17*k
        face([p(t,.93,.026),p(t+.1,.93,.026),p(t+.1,.21,.026),p(t,.21,.026)],'tactile',NEAR)
    face([p(a,.2,.02),p(b,.2,.02),p(b,.03,.02),p(a,.03,.02)],'edge',NEAR)


def west():
    # The tilted wall recesses behind the roofline. The pale reveals curve
    # around both sides of the continuous horizontal shopping floor bands.
    def at(x,h,d=0):
        return (x,97-(h-4.6)*.415+d,h)
    def patch(rows,d,col,near=False):
        face([at(x,h,d) for x,h in rows],col,near)
    def span(a,b,y,Y,d,col,near=False):
        patch([(a,y),(b,y),(b,Y),(a,Y)],d,col,near)
    a,b=-84.8,-26
    span(a,b,4.6,24.6,0,'pearl')
    lid(a,b,97,87.44,4.6,'tile')
    lid(a,b,87.44,89,24.6,'pearl')
    for x in (a,b):
        pts=[at(x,4.6),(x,87.4,4.6),(x,87.4,24.6),at(x,24.6)]
        face(pts if x==b else pts[::-1],'tile')
    # Split the blue wall into broad reflective bands. The white borders
    # lean in opposite directions. No full wall of luminous random squares.
    for i in range(3):
        y=4.75+i*4.85
        span(a,b,y,y+4.85,.046,'blue' if i!=1 else 'tint')
        span(a,b,y+1.07,y+2.31,.08,'glass2' if i else 'atrium')
        for h in (y+.06,y+1.1,y+2.34,y+3.56):
            span(a,b,h,h+.086,.12,'cap',NEAR)
        span(a,b,y+4.54,y+4.85,.13,'black')
    for j in range(21):
        x=a+.2+2.91*j
        span(x,x+.086,4.74,19.27,.144,'black',NEAR)
    patch([(a,4.6),(-67.5,4.6),(-77.5,15.35),(-78.3,15.95),(-79.6,16.2),(a,16.2)],.19,'pearl')
    patch([(-43.5,19.33),(-42.4,19.14),(-41.4,18.6),(-33.3,9.2),(-32.3,8.73),
           (-31,8.6),(b,8.6),(b,19.33)],.19,'pearl')
    span(a,b,19.26,24.6,.21,'pearl')
    span(a,b,23.02,24.02,.25,'blue')
    for i in range(19):
        x=a+.43+i*3.12
        span(x,x+.075,19.45,24.49,.28,'tile',NEAR)
        for j in range(3):
            h=20.73+j*.62
            for dx in (.36,1.52):
                span(x+dx,x+dx+.32,h,h+.34,.29,'steel',NEAR)
    for h in (20.2,22.66,24.04):
        span(a,b,h,h+.05,.27,'tile',NEAR)
    # Two folds wrapping into the projecting south-west corner.
    for p,q in [((-115.7,106.8),(-90.5,106.7)),((-90.5,106.7),(-84.6,98))]:
        def fold(coords,col,d):
            face([(p[0]+(q[0]-p[0])*t+d*.35,p[1]+(q[1]-p[1])*t+d,y)
                  for t,y in coords],col)
        corner=p[0]<-100
        y,Y=(10.6,10.6) if corner else (10.6,16.15)
        fold([(0,y),(1,Y),(1,Y+3.16),(0,y+3.16)],'blue',.19)
        if corner:
            fold([(.22,24),(.92,16.88),(1,17.9),(1,24)],'glass2',.22)
            for i in range(8):
                x=-115+i*3.15
                panel(x,x+2.92,-3.4,2.16,107,'shop' if i%3 else 'blind')
        else:
            fold([(0,17.9),(1,23.7),(1,24),(0,24)],'tint',.22)
    # Keep the long inset on the sign return blank. Its border and
    # projecting reveal remain visible without a commercial image.
    box(-114.72,-91.26,106.72,107.04,3.26,9.83,'steel',omit='n')
    panel(-114.42,-91.56,3.56,9.51,107.08,'fog')
    panel(-113.68,-92.28,4.18,8.94,107.116,'tile',NEAR)
    for i in range(7):
        x=-113.41+i*2.94
        panel(x,x+2.79,4.38,8.72,107.16,'seam' if i%3 else 'fog',NEAR)
    for i in range(4):
        t,T=i/4,(i+1)/4
        def q(k,h):
            return (-90.42+5.9*k,106.78-8.7*k,h)
        y,Y=10.63+5.55*t,10.63+5.55*T
        face([q(t,y),q(T,Y),q(T,Y+.13),q(t,y+.13)],'steel',NEAR)
        face([q(t,y),q(t+.011,y),q(t+.011,y+3.08),q(t,y+3.08)],'cap',NEAR)
        face([q(t,-3.76),q(T-.011,-3.76),q(T-.011,2.33),q(t,2.33)],'shop')
    for j in range(24):
        a=-84.64+j*2.435
        panel(a,a+2.37,-3,3.84,94.044,['shop','blind','glass'][j%3])
        panel(a,a+2.37,3.1,3.7,94.09,'wallwash',NEAR)
        panel(a,a+.092,-3,4.03,94.1,'cap')
        panel(a+.1,a+2.36,2.15,2.24,94.087,'steel',NEAR)
        panel(a+.17,a+2.31,2.81,2.91,94.105,'brass' if j%4 else 'cap',NEAR)
        panel(a+1.23,a+1.295,-3,3.06,94.105,'steel',NEAR)
        # Recessed bulkheads over alternating retail bays, kept behind
        # every projecting portal. No fabricated tenant names.
        if j%4==1:
            box(a+.09,a+2.36,94,94.16,3,3.76,'steel',NEAR,'nt')
            panel(a+.19,a+2.25,3.11,3.69,94.185,'under',NEAR)
    for i in range(14):
        x=-115.6+i*1.75
        panel(x,x+.065,10.73,13.62,107.081,'steel',NEAR)
    for h in (10.79,11.68,12.65,13.46):
        panel(-115.62,-90.54,h,h+.071,107.055,'black',NEAR)
    for j in range(5):
        y=2.74+j*1.4
        panel(-115.64,-90.55,y,y+.047,106.918,'tile',NEAR)
    for j in range(6):
        x=-114.52+j*4.62
        panel(x,x+.046,2.49,10.61,106.92,'tile',NEAR)
    for i in range(4):
        t=.26+i*.166
        x=-115.7+25.2*t
        y=24-(t-.22)*7.12/.7
        panel(x,x+.084,y+.12,23.98,107.09,'steel',NEAR)
    # Frame the storefront under the chamfered return.
    for j in range(4):
        a=-115.2+5.4*j
        panel(a,a+4.98,2.05,2.52,106.955,'steel')
        panel(a+.08,a+4.9,1.91,2.02,106.967,'brass',NEAR)
        for k in range(2):
            u=a+1.56+1.61*k
            panel(u,u+.072,-3.3,2.05,107.075,'cap',NEAR)
    # A regular run of small glazed pitched roofs below the leaning wall.
    box(-78,-30,93.8,102.5,4,4.35,'steel')
    lid(-77.8,-30.2,102.36,94,3.97,'under')
    panel(-78,-30,4.27,4.37,102.53,'silver')
    for j in range(16):
        x=-78+3*j
        for a,b,y,Y in [(x,x+1.5,4.36,4.94),(x+1.5,x+3,4.94,4.36)]:
            face([(a,102.47,y),(b,102.47,Y),(b,96.4,Y),(a,96.4,y)],'glass2' if y<Y else 'fog')
            face([(a,102.5,y),(b,102.5,Y),(b,102.5,Y+.08),(a,102.5,y+.08)],'cap',NEAR)
        face([(x,102.45,4.36),(x+3,102.45,4.36),(x+1.5,102.45,4.94)],'tint')
        for z in (96.4,100.5):
            lid(x+.66,x+2.34,z+.14,z,3.945,'lit',NEAR)
    for x in plan['posts']:
        for i in range(8):
            a,b=i*math.pi/4,(i+1)*math.pi/4
            face([(x+.28*math.sin(t),101.6+.28*math.cos(t),h)
                  for t,h in ((a,-5),(b,-5),(b,4),(a,4))],'cap')


def corner():
    # The blue corner tower is set back from a low outward-leaning prism.
    for i in range(6):
        x=-25.98+i*2.42
        panel(x,x+2.35,5.4,28.47,102.08,['tint','pool','azure'][i%3])
        panel(x,x+.075,6,28.5,102.15,'steel',NEAR)
    for j in range(14):
        y=6.3+1.56*j
        panel(-25.98,-11.41,y,y+.109,102.18,'black')
        if j in (3,6,10,13):
            panel(-25.97,-11.42,y+.11,y+.86,102.167,'blue')
    for i in range(9):
        a=78+2.66*i
        end(a,a+2.59,7.9,28.47,-11.34,'blue' if i<6 else 'azure')
        end(a,a+.08,8,28.47,-11.28,'steel',NEAR)
    # The lower gallery turns under the tower and meets the lane stores.
    for i in range(9):
        z=77.89+i*2.68
        end(z,z+2.59,-1.23,4.02,-11.314,'shop' if i%4==1 else 'glass')
        end(z,z+2.59,4.61,7.96,-11.314,'glass2' if i%2 else 'blue')
        end(z,z+.08,-1.24,7.96,-11.236,'cap',NEAR)
    for h in (2.87,3.84,6.31,7.9):
        end(77.86,101.99,h,h+.093,-11.212,'cap',NEAR)
    end(77.84,102,4,4.67,-11.28,'pearl')
    end(77.84,102,3.97,4.088,-11.218,'brass',NEAR)
    for h in range(9,29,2):
        end(77.84,102,h,h+.09,-11.22,'steel')
    for i in range(6):
        a=-25.4+13.4*i/6
        b=a+13.4/6
        face([(a,111,6),(b,111,6),(b,101.8,9.1),(a,101.8,9.1)],'glass2' if i%2 else 'tint')
        face([(a,111,6.03),(a+.094,111,6.03),(a+.094,101.8,9.13),(a,101.8,9.13)],'cap',NEAR)
        panel(a,b-.08,-1,5.99,111.05,'atrium' if i%3 else 'glass')
        panel(a,a+.084,-1,6,111.1,'steel',NEAR)
    panel(-25.4,-12,2.92,3.92,111.15,'pearl')
    for x in (-25.4,-12):
        pts=[(x,111,6),(x,101.86,6),(x,101.86,9.1)]
        face(pts if x==-12 else pts[::-1],'glass2')
        for j in range(4):
            z=102+j*2.26
            if x==-12:
                end(z,z+2.19,-1,6,x+.05,'glass')
            else:
                end(z+2.19,z,-1,6,x-.05,'glass')
    for y in (1.86,2.9,4,5.86):
        panel(-25.4,-12,y,y+.085,111.2,'cap',NEAR)
        end(102,111,y,y+.085,-11.9,'cap',NEAR)


def east():
    # Faceted strip of glazing wrapping around the arrivals hall. Lower
    # corners and return strips stay visible from the bus stop across the lane.
    points=[(20.55,13.12),(26,12.58),(44,7.48),(59,7.52),(69,11.48),(91.83,11.56)]
    for k,((a,h),(b,H)) in enumerate(zip(points,points[1:])):
        def at(x,y,d=0):
            return (x,25.96+d,y)
        def strip(y,Y,d,col):
            face([at(a,h+y,d),at(b,H+y,d),at(b,H+Y,d),at(a,h+Y,d)],col)
        strip(0,3.47,0,'glass' if k%2 else 'tint')
        strip(0,.16,.025,'steel')
        strip(1.15,1.22,.027,'cap')
        strip(2.29,2.37,.027,'cap')
        strip(3.42,3.62,.03,'steel')
        count=round((b-a)/1.63)
        for i in range(count):
            t=a+(b-a)*i/count
            y=h+(H-h)*i/count
            panel(t,t+.063,y,y+3.55,26.016,'steel',NEAR)
        top=21.27 if k<3 else 17.74
        face([at(a,h+3.62,.08),at(b,H+3.62,.08),at(b,top,.08),at(a,top,.08)],'pearl')
        face([at(a,6.3,.08),at(b,6.3,.08),at(b,H,.08),at(a,h,.08)],'pearl')
    box(56.42,59,24.25,25.94,17.5,21.27,'pearl',omit='wbst')
    lid(20.55,58.99,24.8,26.04,21.27,'pearl')
    end(24.9,26.04,6.3,17.74,91.83,'tile')
    end(26.04,24.7,6.3,21.27,20.55,'tile')
    lid(59,91.83,25,26.04,17.74,'pearl')
    for i in range(19):
        x=21+3.66*i
        front=25.58 if i<10 else 25.88
        panel(x,x+3.57,.12,6.34,front,'shop' if i<10 else 'glass2')
        panel(x,x+.088,.18,6.31,front+.06,'steel')
        panel(x+.12,x+3.54,4.96,5.09,front+.073,'cap',NEAR)
        panel(x+1.8,x+1.89,.16,5,front+.069,'steel',NEAR)
        panel(x+.08,x+3.55,3.78,3.84,front+.082,'steel',NEAR)
        if i<10:
            panel(x,x+3.57,5.43,5.82,25.66,'wallwash')
        else:
            panel(x+.1,x+3.49,5.28,6.26,front+.052,'steel')
            panel(x+.12,x+3.45,5.42,5.54,front+.077,'brass',NEAR)
        for y in (6.94,16.92,17.51):
            panel(x,x+3.65,y,y+.039,26.086,'tile',NEAR)
    for j in range(3):
        h=7.12+j*1.48
        panel(20.68,30.02-j*2.6,h,h+.049,26.112,'tile',NEAR)
        panel(73.03,91.76,h,h+.049,26.112,'tile',NEAR)
    for i in range(17):
        x=21.19+i*2.31
        panel(x,x+.048,16.96,21.1,26.104,'tile',NEAR)
    for y in (18.76,20.12):
        panel(20.8,58.83,y,y+.042,26.098,'tile',NEAR)
    for i in range(8):
        x=61.6+3.77*i
        panel(x,x+.058,6.53,10.94,26.09,'tile',NEAR)
    box(21,56.5,24.9,28.95,5.96,6.44,'pearl')
    lid(21,56.5,28.9,25.8,5.935,'under')
    panel(21,56.5,5.93,6.05,28.976,'steel')
    box(21,56.5,28.63,28.91,5.81,5.97,'steel',NEAR,'t')
    for a in (22,31,40,49):
        panel(a,a+6.3,5.835,5.91,28.936,'strip',NEAR)
    for j in range(12):
        x=21+j*2.94
        lid(x+.4,x+2.5,28.3,28.14,5.92,'lit',NEAR)
        lid(x,x+.14,25.8,28.9,6.46,'seam',NEAR)


def lane():
    # Street canopies end short of the two coach stops. West faces east,
    # east faces west. The blue strip climbs into the stepped east fascia.
    for west in (True,False):
        x=-11.4 if west else 20.6
        lo,hi=(-25,78) if west else (-97,25.4)
        sign=1 if west else -1
        def wall(a,b,y,Y,d,col,near=False):
            X=x+sign*d if west else x-d
            if west:
                end(a,b,y,Y,X,col,near)
            else:
                def t(v):
                    return X+(25-v)*.0099
                face([(t(a),a,y),(t(b),b,y),(t(b),b,Y),(t(a),a,Y)],col,near)
        y=4.36 if west else 5.55
        k=23 if west else 27
        for i in range(k):
            a=lo+i*(hi-lo)/k
            b=a+(hi-lo)/k
            wall(a,b-.09,-1.04,y-.1,.077,'shop' if i%3 else 'blind')
            wall(a,a+.084,-.45,y,.116,'steel')
            wall(a+.1,b-.1,y-1.27,y-1.18,.118,'steel',NEAR)
            wall(a+.15,b-.13,y-.23,y-.165,.14,'brass',NEAR)
            wall((a+b)*.5,(a+b)*.5+.09,-.5,y-1.24,.123,'cap',NEAR)
            wall(a,b-.09,y-.71,y-.3,.12,'wallwash' if i%4==2 else 'steel',NEAR)
            wall(a,b-.06,y+.64,y+4.09,.073,'glass2' if i%4 else 'tint')
            wall(a,a+.074,y+.64,y+4.12,.093,'steel',NEAR)
            if i%2==0:
                wall(a,a+.062,y+4.47,23 if west else 20,.068,'tile',NEAR)
        for Y in (y+.68,y+2.5,y+4):
            wall(lo,hi,Y,Y+.08,.126,'cap')
        for Y in ([18.7,21.54] if west else [16.3,18.54]):
            wall(lo+4,hi-4,Y,Y+.89,.11,'glass')
            wall(lo+4,hi-4,Y,Y+.12,.148,'black')
            for t in range(round(lo)+5,round(hi)-4,3):
                wall(t,t+.1,Y,Y+.91,.15,'tile',NEAR)
        if west:
            for a in (26,42,57):
                wall(a,a+11,10.4,15.9,.084,'seam')
                for j in range(11):
                    wall(a+.25+j*.97,a+.67+j*.97,10.65,15.65,.11,'steel',NEAR)
        else:
            # Keep the side strip continuous where it turns into the
            # upswept east front. No serrated steps on the return.
            def band(z,y):
                return (20.42+(25-z)*.0099,z,y)
            for j in range(16):
                a=1.4+j*1.51
                b=a+1.51
                h=9.46+.15*(a-1.4)
                face([band(a,h),band(b,h+.2265),band(b,h+3.5865),band(a,h+3.36)],'glass2' if j%3 else 'tint')
                wall(a,a+.08,h,h+3.37,.226,'steel',NEAR)
        a,b,z,Z=(-11.5,-7.5,-22,78) if west else (17.12,21.9,-18,24)
        box(a,b,z,Z,y,y+.48,'pearl')
        lid(a,b,Z,z,y-.025,'under')
        for j in range(z+1,Z-2,5):
            lid(a+.8,b-.9,j+.17,j,y-.045,'lit',NEAR)


def bridge():
    # The lower edge leaves the entire street open. A double-depth frame
    # and a dark soffit keep the passage readable from beneath.
    box(-12.1,21.1,-6.2,2.4,6.7,7.16,'tile')
    box(-12.1,21.1,-6.2,2.4,11.52,12.05,'pearl')
    lid(-11.5,20.98,2.28,-6.09,6.675,'steel')
    for sign in (-1,1):
        z=-1.9+sign*3.94
        def side(a,b,y,Y,d,col,near=False):
            panel(a if sign==1 else b,b if sign==1 else a,y,Y,z+sign*d,col,near)
        side(-12.1,21.1,7.15,11.54,0,'link')
        for j in range(10):
            a=-11.9+j*3.28
            h,H=(7.35,11.35) if j%2 else (11.35,7.35)
            q=z+sign*.24
            pts=[(a-.16,q,h),(a+.16,q,h),(a+3.44,q,H),(a+3.12,q,H)]
            face(pts if (h<H)==(sign==1) else pts[::-1],'cap')
            side(a,a+.074,7.16,11.52,.09,'steel')
            side(a+1.64,a+1.71,7.16,11.52,.09,'steel',NEAR)
            side(a+.25,a+3.12,10.94,11.03,.12,'strip',NEAR)
        for h in (7.14,11.3):
            side(-11.89,21.08,h,h+.22,.21,'steel')
        side(-11.89,21.08,8.85,8.96,.11,'steel',NEAR)
        side(-11.89,21.08,11.64,11.76,.39,'silver')
    for x in (-9,17):
        box(x-.6,x+.6,-3,-1,-5,6.7,'seam',omit='bt')
        box(x-.62,x+.62,-3.02,-.98,1.6,1.91,'steel',NEAR,'bt')
    for x in range(-11,21,4):
        lid(x,x+.25,2.29,-6.05,6.63,'black',NEAR)
        for z in (-5.3,1.06):
            lid(x+.72,x+3.2,z+.18,z,6.628,'lit',NEAR)


def bays():
    # A compressed rhythm of external loading openings, not a timetable
    # or a one-to-one platform map. The lanes remain free of fake coaches.
    for west in (True,False):
        n,z,Z,x,X,y=(14,-21,77,-120.1,-115.6,2.45) if west else (11,-78,6,56.6,61,8.61)
        base=y-5.68
        def wall(a,b,h,H,d,col,near=False):
            if west:
                end(b,a,h,H,-116.32-d,col,near)
            else:
                end(a,b,h,H,57.28+d,col,near)
        box(x,X,z,Z,y,y+.61,'tile')
        lid(x+.04,X-.04,Z-.04,z+.04,y-.03,'under')
        for i in range(n):
            a=z+(Z-z)*i/n
            b=a+(Z-z)/n
            wall(a,b,base-2.8,y,.04,'blind')
            wall(a+.45,b-.45,base-1.5,y-1.06,.07,'glass' if i%3 else 'shop')
            wall(a+.42,b-.42,y-.95,y-.46,.092,'coach' if west and i<6 else 'local')
            wall(a+.64,b-.64,y-.4,y-.27,.098,'strip',NEAR)
            wall(a,a+.45,base-2,y,.1,'tile')
            for h in (y-1.22,y-1.82,y-3.61):
                wall(a+.51,b-.49,h,h+.08,.127,'cap',NEAR)
            mid=(a+b)*.5
            for t in (mid-1.14,mid+1.06):
                wall(t,t+.08,base-.8,y-1.06,.117,'cap',NEAR)
            for j in range(1,4):
                t=a+(b-a)*j/4
                wall(t,t+.084,base-1.6,y-1.1,.094,'black',NEAR)
            lid(x+.59,X-.62,a+.95,a+.66,y-.06,'lit',NEAR)
            lid(x+.17,X-.17,a+.27,a+.1,y-.055,'steel',NEAR)
            wall(a,a+.087,y+.67,20,.061,'seam',NEAR)
        for h in ([7,12,17,21] if west else [12.8,17.5]):
            wall(z,Z,h,h+1.35,.078,'glass')
            wall(z,Z,h,h+.18,.089,'steel')
            for t in range(z+1,Z,4):
                wall(t,t+.117,h,h+1.35,.11,'cap',NEAR)


bpy.ops.wm.read_factory_settings(use_empty=True)
west()
corner()
east()
lane()
bridge()
bays()
for item in plan['faces']:
    face(item,'floor')
for item in plan['gates']:
    gate(item)
mesh=bpy.data.meshes.new('Daejeon departure and arrival halls')
mesh.from_pydata(vertices,[],faces)
if mesh.validate():
    raise ValueError('Invalid terminal surface')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()
out=[]
for tri in mesh.loop_triangles:
    pts=[]
    for i in tri.vertices:
        x,y,z=mesh.vertices[i].co
        pts.append([round(x,6),round(-y,6),round(z,6)])
    out.append([*kinds[tri.polygon_index],*pts])
dst.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
