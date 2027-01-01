"""정읍역의 열린 동쪽 계단과 서쪽 승강기, Blender 4.3.2.
Generate with node scripts/gen-station-branch-jeongeup.mjs

Reference views, for proportions only
https://commons.wikimedia.org/wiki/File:정읍역_전경.jpg (2023-06-06)
https://commons.wikimedia.org/wiki/File:정읍역_일대_전경.jpg (2024-07-01)

Retain the mapped roof outline, track piers, crossing, covered stairs to
the platforms and green roof office. The two views show a pair of posts,
an open flight on the left, two escalators on the right, two skylights,
a blue glass concourse, raised letters and the line of tactile paving.
The inside of the stair enclosure, tread count, west door and light levels
are model estimates. The roller treads are static in this exterior model.
No photograph, logo or artwork is embedded.

두 사진에서 확인한 개방형 계단과 두 줄의 에스컬레이터, 천창,
파란 유리와 지붕 위 역명, 기둥 두 곳과 유도블록을 참고했다.
계단 수와 내부 높이, 서쪽 출입구 마감과 야간 조명은 추정이다.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(source.read_text())
datum, floor, high = plan["ground"], plan["plaza"], plan["hall"]
L, R = plan["left"], plan["right"]
low_z, flights, count = plan["bottom"], plan["flights"], plan["perFlight"]
depth, rest = plan["tread"], plan["rest"]
high_z = low_z - flights * count * depth - (flights - 1) * rest
divider, twin = -9.68, -7.03
bpy.ops.wm.read_factory_settings(use_empty=True)
groups = ([], [])
solids, platforms = [], []
STONE, BLUE, GLASS, GREY, RUBBER, STEEL, LAMP = range(1, 8)
TILE, TREAD, GOLD, SKY, LINER, LIGHT, RIB, WINDOW = range(8, 16)


def panel(slot, pts, tint=7, near=False, uv=None):
    groups[near].append((pts, slot, tint, uv or [(0,0), (1,0), (1,1), (0,1)]))


def face(slot, x0, x1, y0, y1, z, *opt):
    panel(slot, [(x0,y0,z), (x1,y0,z), (x1,y1,z), (x0,y1,z)], *opt)


def cap(slot, x0, x1, y, a, b, *opt):
    panel(slot, [(x0,y,b), (x1,y,b), (x1,y,a), (x0,y,a)], *opt)


def side(slot, x, a, b, y0, y1, *opt):
    panel(slot, [(x,y0,a), (x,y0,b), (x,y1,b), (x,y1,a)], *opt)


def box(slot, x0, x1, y0, y1, a, b, *opt):
    assert x0 < x1 and y0 < y1 and a < b
    face(slot, x0,x1,y0,y1,b,*opt)
    face(slot, x1,x0,y0,y1,a,*opt)
    side(slot,x0,a,b,y0,y1,*opt)
    side(slot,x1,b,a,y0,y1,*opt)
    cap(slot,x0,x1,y1,a,b,*opt)
    cap(slot,x0,x1,y0,b,a,*opt)


def wall(l, r, a, b, top, low=None):
    solids.append([l,r,a,b,top] + ([] if low is None else [None,low]))


def walk(l, r, a, b, h, start=0, grade=0, step=0):
    platforms.append(dict(pts=[(l,a),(r,a),(r,b),(l,b)], h=h, start=start, grade=grade, step=step))


def slat(slot, l, r, a, b, y, t, near=False, tint=7):
    panel(slot, [(l,t,b),(r,t,b),(r,y,a),(l,y,a)], tint, near)


def strip(slot, x, a, b, y, t, bottom, top, near=False, tint=7):
    panel(slot, [(x,y+bottom,a),(x,t+bottom,b),(x,t+top,b),(x,y+top,a)], tint, near)


def girder(slot, l, r, a, b, y, t, h, near=False):
    slat(slot,l,r,a,b,y,t,near)
    slat(slot,r,l,a,b,y-h,t-h,near)
    strip(slot,l,a,b,y,t,-h,0,near)
    strip(slot,r,b,a,t,y,-h,0,near)


def upper():
    # Follow the original transfer slab. Two inset blue banks continue
    # the same sky behind the stainless mullions on either side of it.
    for left,right in [(-33,L-.28),(R+.28,13)]:
        bays = 10
        for i in range(bays):
            a = left + (right-left)*i/bays
            b = left + (right-left)*(i+1)/bays
            s, t = (a+33)/46, (b+33)/46
            face(BLUE,a,b,9.02,13.42,27.09,7-i%3//2,False,[(s,0),(t,0),(t,1),(s,1)])
            face(GREY,a-.034,a+.034,9,13.43,27.17)
            if i%3 == 0:
                box(STEEL,a-.026,a+.026,9,13.47,27.1,27.25,6,True)
        for y in [9.08,10.01,11.32,12.11,13.38]:
            face(GREY,left,right,y-.04,y+.04,27.19)
            cap(STEEL,left,right,y-.04,27.26,27.11,6,True)
        for x in [left+.12,right-.12]:
            box(STONE,x-.115,x+.115,7.65,13.44,27,27.25)
        # Small silver wedge under the reflected gallery.
        k = -1 if left < -20 else 1
        middle = (left+right)/2
        for i in range(bays):
            a, b = i/bays, (i+1)/bays
            def ledge(q):
                return (middle+(right-left)*(q-.5), 9.37 + .65*(.5-q)*k, 27.43)
            p, q = ledge(a), ledge(b)
            panel(STONE,[(p[0],7.61,27.43),(q[0],7.61,27.43),q,p])
            panel(STEEL,[p,q,(q[0],q[1],27.1),(p[0],p[1],27.1)],6,True)
        cap(GREY,left,right,7.61,27.43,26.94)
    # High letters use the existing Hangul strokes in the parent script.
    for x in [-13.54,-11.8,-10,-8.2,-6.46]:
        box(STEEL,x-.044,x+.044,13.80,16.42,34.77,34.91,6)
    for y in [15.24,15.71]:
        box(GREY,-14.48,-5.52,y-.037,y+.037,34.84,35.09)
        cap(STEEL,-14.48,-5.52,y+.054,34.83,35.11,7,True)
    for x in [-14.12,-10,-5.88]:
        girder(STEEL,x-.044,x+.044,34.81,33.05,15.72,13.84,.075)
    # Lower landing, vertical lift and truss returns below the deck.
    for x in [-31.55,-20.1,6.7,11.6]:
        box(STONE,x-.44,x+.44,-1,7.75,24.8,25.72)
        wall(x-.44,x+.44,24.8,25.72,7.75)
        box(GREY,x-.57,x+.57,7.29,7.7,24.65,25.87,6,True)
    for x0,x1 in [(-19.15,L), (R,.76)]:
        box(STONE,x0,x1,-1,10.75,24.75,27.8,6)
        wall(x0,x1,24.75,27.8,10.75)
        if x1 < -10:
            face(BLUE,x0+.16,x1-.16,2.4,13.26,27.84)
            for y in [4.3,6.6,8.9,11.18]:
                face(GREY,x0+.15,x1-.15,y,y+.1,27.87,6)
    wall(L,R,24.4,plan["threshold"],13.7)
    box(STONE,L,R,-1,13.7,24.4,plan["threshold"])
    # Recessed backdrop. The existing intercity terminal occupies the
    # space between this plane and its two sliding glass leaves.
    z = plan["threshold"]+.012
    for i in range(6):
        a = L + (R-L)*i/6
        face(WINDOW,a+.03,a+(R-L)/6-.03,high+.02,high+3.82,z,6)
        face(STEEL,a-.025,a+.025,high,high+3.8,z+.025)
    face(GREY,L,R,high+3.4,high+3.58,z+.046)
    for x in [-12.28,-10.72]:
        box(STEEL,x-.044,x+.044,high+.88,high+1.48,z+.04,z+.115,7,True)


    # The existing rail controller builds sliding leaves between these
    # jambs. Only the fixed glass and recess beside that opening are solid.
    for a,b in [(L,-13.10),(-9.9,R)]:
        face(WINDOW,a,b,high+.06,high+3.02,33.22)
        for x in [a+.05,b-.05]:
            box(GREY,x-.04,x+.04,high,high+3.05,33.16,33.29,6)
        for y in [high+.13,high+1.18]:
            face(STEEL,a,b,y,y+.056,33.24,6,True)
        wall(a,b,plan["threshold"],33.54,high+3.04)
    # The two outboard posts stand clear of the roller and stair runs.
    for x in [-14.97,-4.83]:
        wall(x-.25,x+.25,34.91,35.41,high+3.87)
        box(GREY,x-.14,x+.14,high,high+3.80,35.03,35.29,6)
    cap(LINER,L+.1,R-.1,high+3.94,35.72,31.15,6)
    face(GREY,L+.1,R-.1,high+3.91,high+4.09,35.73)
    wall(L+.1,R-.1,31.06,35.73,high+4.22,high+3.66)


def handrails(x, chain, wide=False):
    # Folded sides give the handrails a silhouette at street level as
    # well as a small highlight when looking down from the concourse.
    w = .13 if wide else .065
    for (a,y),(b,t) in zip(chain,chain[1:]):
        girder(GREY,x-w,x+w,a,b,y+.27,t+.27,.32)
        strip(GLASS,x,a,b,y,t,.215,.90)
        girder(RUBBER if wide else STEEL,x-.074,x+.074,a,b,y+.98,t+.98,.087)
        strip(LIGHT,x-w-.005,a,b,y,t,.158,.199,True)
        strip(LIGHT,x+w+.005,a,b,y,t,.158,.199,True)
        N = max(1,round((a-b)/1.58))
        for i in range(N):
            z0, h = a+(b-a)*i/N, y+(t-y)*i/N
            side(STEEL,x-.011,z0-.026,z0+.026,h+.21,h+.93,7,True)
    wall(x-w,x+w,chain[-1][0],chain[0][0],high+1)


def stair():
    # The height law of every flight is also emitted for the shared walker.
    # The first riser starts immediately beyond the lower tactile strip.
    x0,x1 = L+.17,divider-.10
    rise = (high-floor)/(flights*count)
    z = low_z
    chain = [(z+.25,floor)]
    for n in range(flights):
        lower = floor+n*count*rise
        z0, end = z, z-count*depth
        walk(x0-.04,x1+.04,end,z,lower+rise,z,-rise/depth,rise)
        for i in range(count):
            y = lower+rise*(i+1)
            cap(TREAD,x0,x1,y,z-depth,z)
            face(LIGHT,x0,x1,y-rise,y,z,6)
            cap(STEEL,x0,x1,y+.009,z-.04,z,6,True)
            for x in [x0+.1,x1-.26]:
                face(LAMP,x,x+.16,y-.107,y-.065,z+.009,6,True)
            z -= depth
        chain.append((end,y))
        if n < flights-1:
            cap(TILE,x0,x1,y,end-rest,end,6)
            cap(GOLD,x0+.25,x1-.25,y+.01,end-.42,end-.15,6,True)
            walk(x0-.04,x1+.04,end-rest,end,y)
            z = end-rest
            chain.append((z,y))
    handrails(x0+.1,chain)
    handrails(divider,chain,True)
    # Keep the moving parts static to match a walker at either detail.
    rise, steps = (high-floor)/40, 40
    run = (low_z-high_z)/steps
    for x0,x1 in [(divider+.13,twin-.13),(twin+.13,R-.15)]:
        walk(x0-.04,x1+.04,high_z,low_z,floor+rise,low_z,-rise/run,rise)
        for i in range(steps):
            z, y = low_z-run*i, floor+rise*(i+1)
            face(RIB,x0,x1,y-rise,y,z)
            cap(RIB,x0,x1,y,z-run,z)
            cap(GOLD,x0+.065,x1-.065,y+.009,z-.035,z,6,True)
        for a in [high_z-.59,low_z]:
            cap(STEEL,x0,x1,(high if a<high_z else floor)+.018,a,a+.59,6)
    for x in [twin,R-.19]:
        handrails(x,[(low_z+.84,floor),(low_z,floor),(high_z,high),(high_z-.8,high)],True)
    # The landing leaves room to turn from the escalators to the ticket hall.
    walk(L+.1,R-.1,plan["threshold"], high_z,high)
    for i in range(3):
        for j in range(3):
            a = L+.11+(R-L-.22)*i/3
            z = plan["threshold"]+(high_z-plan["threshold"])*j/3
            cap(TILE,a,a+(R-L-.22)/3,high,z,z+(high_z-plan["threshold"])/3,6)
    cap(GOLD,-11.69,-11.31,high+.014,37.24,high_z-.41)
    cap(GOLD,-14.92,-10.14,high+.014,high_z-.43,high_z-.15)
    cap(GREY,L,R,high-.36,high_z,plan["threshold"])
    assert abs(chain[-1][0]-high_z)<1e-6


def enclosure():
    # Keep the bright rim over both bands of glazing. The short part
    # under the roof is level above the transfer landing.
    def lid(z):
        return 6.98+(13.84-6.98)*min(1,(59.5-z)/(59.5-high_z))
    def ledge(z):
        return min(high,floor+max(0,(low_z-z)/(low_z-high_z))*(high-floor))
    zs = [59.5-(59.5-high_z)*i/10 for i in range(11)]+[37,33.7,30.2,27]
    for i,(a,b) in enumerate(zip(zs,zs[1:])):
        y,t = lid(a),lid(b)
        # Layered seam, inner liner and translucent ceiling cassettes.
        for j,(u,v) in enumerate([(L-.3,L+1.1),(L+1.1,L+4.1),(L+4.1,R-4.1),
                                   (R-4.1,R-1.1),(R-1.1,R+.3)]):
            glass = j%2 and i<12
            k = -.09 if glass else 0
            if glass:
                # A single reflection spans the curved run and its seams.
                s = .1 if u < -10 else .52
                panel(SKY,[(u,t+k,b),(v,t+k,b),(v,y+k,a),(u,y+k,a)],7,False,
                      [(s,(i+1)/12),(s+.38,(i+1)/12),(s+.38,i/12),(s,i/12)])
            else:
                slat(STONE,u,v,a,b,y+k,t+k,False,7-(i%5==2))
            slat(WINDOW if glass else LINER,v,u,a,b,y-.32,t-.32)
            if glass:
                slat(GREY,u,v,a,a-.075,y-.062,y-.037)
                z = (a+b)*.5
                slat(STEEL,u,v,z+.031,z-.031,lid(z)-.08,lid(z)-.059,True,5)
                for x in [u+.065,v-.11]:
                    slat(GREY,x,x+.058,a,b,y-.067,t-.067)
                if i%2==0:
                    slat(LIGHT,u+.1,v-.1,a-.10,a-.143,lid(a-.1)-.079,lid(a-.14)-.078,True,5)
                for x in [u,v]:
                    strip(STEEL,x,a,b,y,t,-.11,.025,True)
                for x in [u+.1,v-.15]:
                    slat(STEEL,x,x+.045,a,b,y-.343,t-.343,True)
        # Matched underside for the third-person camera under the slope.
        wall(L-.3,R+.3,b,a,t+.04,y-.40)
        face(STEEL,L,R,y-.428,y-.319,a,5,True)
        if i%2==0:
            for x in [-13.04,-6.76]:
                slat(LAMP,x-.64,x+.64,a,a-.11,y-.44,lid(a-.11)-.44)
        for x,k in [(L,-1),(R,1)]:
            wall(x-.13,x+.13,b,a,t)
            h,g = ledge(a),ledge(b)
            # Match the glass line to the slope, with solid stone beneath.
            panel(STONE,[(x,-1,a),(x,-1,b),(x,g+.44,b),(x,h+.44,a)],6)
            for cur,d in [(BLUE,k*.02),(WINDOW,-k*.115)]:
                u=x+d
                panel(cur,[(u,h+.4,a),(u,g+.4,b),(u,t-.46,b),(u,y-.46,a)],6 if cur==BLUE else 7)
            strip(STONE,x+k*.30,a,b,y,t,-.53,.01)
            slat(GREY,x+k*.30,x,a,b,y-.53,t-.53)
            for edge in [x+k*.047,x-k*.144]:
                side(GREY,edge,a-.046,a+.046,h+.27,y-.43)
                strip(STEEL,edge,a,b,h,g,.39,.465)
                strip(GREY,edge,a,b,h,g,2.14,2.2,True)
            # Continuous reveal on the stair side.
            edge = x-k*.136
            panel(LIGHT,[(edge,h-.42,a),(edge,g-.42,b),(edge,g+.44,b),(edge,h+.44,a)])
    # Kickboards below the glass are solid on the outer return.
    for x,k in [(L,-1),(R,1)]:
        face(STONE,x-.14,x+.14,-.5,6.96,59.5)
        box(STEEL,x-.105,x+.105,floor,6.36,59.52,59.64,7,True)


def porch():
    # Thin folded returns along the fascia, and a soffit of six coffers.
    for i in range(6):
        u = L-.32+2.04*i
        cap(STONE,u,u+2.04,6.978,59.49,68.14)
        face(STONE,u,u+2.04,6.22,6.98,68.14)
        face(STEEL,u,u+2.04,6.78,6.811,68.153,5,True)
        for j in range(3):
            a = 59.49+j*2.88
            cap(LINER,u,u+2.04,6.264,a+2.88,a,6)
            cap(GREY,u+.012,u+.044,6.25,a+2.88,a,6,True)
            if i in [1,4]:
                cap(LAMP,u+.44,u+1.60,6.235,a+1.52,a+1.38)
    for j in range(4):
        a = 59.51+j*2.86
        cap(GREY,L-.32,R+.32,6.22,a+.068,a,6,True)
    for x in [L-.32,R+.32]:
        side(STONE,x,59.49,68.14,6.22,6.978)
    wall(L-.32,R+.32,59.49,68.14,6.98,6.20)
    for x in [L+.25,R-.25]:
        box(STONE,x-.17,x+.17,floor,6.28,67.08,67.51,7)
        box(STEEL,x-.205,x+.205,floor,floor+.21,67.05,67.54,5,True)
        box(LIGHT,x-.193,x+.193,6.03,6.21,67.05,67.54,7)
        for d in [-.13,.13]:
            face(STEEL,x+d-.012,x+d+.012,floor+.2,6.1,67.525,6,True)
        wall(x-.21,x+.21,67.05,67.55,6.28)
    # A narrow raised guidance line, a cross strip at both ends, and the
    # lighter perpendicular paving course visible just outside the canopy.
    walk(-16.85,-2.95,low_z,78.5,floor)
    for i in range(4):
        for j in range(6):
            u,a = -16.85+3.475*i, low_z+3.3*j
            cap(TILE,u,u+3.475,floor,a,a+3.3,6 if j<3 else 7)
    face(GREY,-16.85,-2.95,floor-.44,floor,78.5)
    for x in [-16.85,-2.95]:
        side(GREY,x,low_z,78.5,floor-.44,floor)
    for x in [-15.63,-5.43]:
        cap(STONE,x,x+.18,floor+.009,59.5,78.5)
    for j in range(6):
        a=59.83+3.1*j
        cap(GOLD,-11.69,-11.31,floor+.016,a,a+3.1)
    for a in [59.49,68.32]:
        cap(GOLD,-15.18,-9.98,floor+.028,a,a+.34)
    cap(STONE,-16.82,-2.96,floor+.009,71.1,71.45)
    cap(STONE,-8.72,-8.13,floor+.014,67.66,77.9)
    for j in range(5):
        a=68.02+1.96*j
        cap(GLASS,-8.72,-8.13,floor+.022,a,a+.39,7,True)
    # Keep the right turn from the paired rollers into the square open.
    for x in [-16.26,-3.64]:
        box(GREY,x-.079,x+.079,floor,floor+4.59,73,73.158)
        box(STEEL,x-.38,x+.38,floor+4.59,floor+4.69,72.86,73.28)
        cap(LAMP,x-.36,x+.36,floor+4.58,73.26,72.88)
        wall(x-.125,x+.125,72.96,73.20,floor+4.69)
    # The plaza photo shows low flower bowls to the left of the posts.
    # Spacing and planting are estimates inside the pedestrian strip.
    for i,(x,z) in enumerate([(-16.15,71.69),(-15.11,71.69),(-16.11,76.16)]):
        bowl(x,z,i)


def bowl(x,z,seed):
    def rad(a,r,y):
        return (x+math.sin(a)*r,floor+y,z+math.cos(a)*r)
    for i in range(12):
        a,b = math.tau*i/12,math.tau*(i+1)/12
        for r1,r2,y,t,slot in [(.18,.18,0,.125,GREY),(.18,.39,.125,.316,STONE),
                               (.39,.39,.316,.372,GREY),(.39,.34,.372,.386,STONE)]:
            panel(slot,[rad(a,r1,y),rad(b,r1,y),rad(b,r2,t),rad(a,r2,t)])
        panel(RUBBER,[rad(a,.34,.386),rad(b,.34,.386),rad(0,0,.39)])
    wall(x-.36,x+.36,z-.36,z+.36,floor+.58)
    def leaf(style,pts,near):
        panel(0,pts,7,near,[(.125+.25*style,.055)]*len(pts))
    for i in range(17):
        angle=seed*.76+i*2.4
        reach=.17+.132*(i%3)
        h=.67-.35*reach+.034*math.sin(i)
        leaf(i%2,[rad(angle-.5,.14,.39),rad(angle,reach,h),rad(angle+.5,.14,.39)],i>8)
        if i<10:
            x1,y,z1=rad(angle,reach*.71,h+.018)
            w=.082
            leaf(2+i%2,[(x1-w,y,z1),(x1,y+.024,z1-w),(x1+w,y,z1),(x1,y+.05,z1+w)],i>5)
            leaf(3-i%2,[(x1,y-.051,z1-w),(x1,y+.084,z1),(x1,y-.018,z1+w)],True)


def west():
    # Preserve the west lift door. The shallow approach disappears into
    # the street grade where the earth is higher than the model.
    x = -40.55
    y = plan["west"]
    cap(TILE,x-2.54,x+2.54,y,-78.79,-77)
    walk(x-2.54,x+2.54,-78.79,-77,y)
    # The outer corners must stay within the original 92 m platform search.
    slat(TILE,x-2.54,x+2.54,-78.79,-81.10,y,y-.47)
    walk(x-2.54,x+2.54,-81.10,-78.79,y,-78.79,.47/2.31)
    for k in (-1,1):
        u = x+k*2.47
        side(GREY,u,-78.79,-77,y-.7,y+.1)
        girder(STONE,u-.07,u+.07,-77.2,-78.79,y+.14,y+.14,.4)
        girder(STONE,u-.07,u+.07,-78.79,-80.23,y+.14,y-.14,.4)
        girder(STEEL,u-.047,u+.047,-77.3,-78.79,y+.91,y+.91,.09)
        girder(STEEL,u-.047,u+.047,-78.79,-80.23,y+.91,y+.63,.09)
        for v,d in [(-77.4,0),(-78.79,0),(-80.19,-.28)]:
            box(STEEL,u-.033,u+.033,y+d+.09,y+d+.86,v-.033,v+.033)
        wall(u-.08,u+.08,-80.23,-77,y+.91)
    cap(GOLD,x-1.48,x+1.48,y+.017,-78.41,-78.10)
    face(BLUE,x-3.42,x+3.42,y+3.4,y+10.2,-77.21)
    wall(x-3.47,x+3.47,-77.34,-76.96,y+10.26,y+3.34)
    for j in range(6):
        u=x-3.4+j*1.36
        box(STEEL,u-.034,u+.034,y+3.35,y+10.24,-77.32,-77.2,6)
    for j in range(4):
        h=y+3.4+j*6.8/3
        box(GREY,x-3.45,x+3.45,h-.038,h+.043,-77.32,-77.2)
    for u in [-1.32,.03]:
        face(WINDOW,x+u,x+u+1.29,y+.08,y+2.45,-77.25)
        face(STEEL,x+u,x+u+1.29,y+1.03,y+1.09,-77.27)
    for u in [-.16,.16]:
        box(STEEL,x+u-.024,x+u+.024,y+.86,y+1.49,-77.36,-77.25,7,True)
    for d in [-1.55,1.55]:
        box(STEEL,x+d-.054,x+d+.054,y,y+2.9,-77.4,-77.17)
        face(LAMP,x+d-.03,x+d+.03,y+.31,y+2.62,-77.415,6,True)
    cap(LAMP,x-1.18,x+1.18,y+2.915,-77.68,-77.9)
    wall(x-2.60,x+2.6,-78.8,-77,y+3.23,y+2.90)
    wall(x-1.64,x+1.64,-77.40,-76.90,y+2.96)


upper()
stair()
enclosure()
porch()
west()


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint,_ in group:
        if not 0 <= slot <= 15 or not 0 < tint <= 7:
            raise ValueError("Unknown station material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid station surface")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Jeongeup")
    rows = []
    for poly,(_,slot,tint,coords) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,coords):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            u,v = 64*(slot%4)+2+round(s*59), 64*(slot//4)+61-round(t*59)
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(g,n) for g,n in zip(groups,("Jeongeup stair and porch","Fittings"))]
target.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
