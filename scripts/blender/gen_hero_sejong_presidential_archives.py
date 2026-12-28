"""Presidential Archives visitor exterior. Input units are metres.

Geometry references and explicit estimates travel with the generated asset.
Build with node scripts/regional-landmarks/chungcheong/sejong.mjs
sejong-presidential-archives from the project root.
"""
import bpy
import json
import math
import sys
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

layout, output = sys.argv[sys.argv.index('--') + 1:]
with open(layout, encoding='utf8') as f:
    plan = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
faces, tags = [], []
fine = False
sin, cos, pi = math.sin, math.cos, math.pi
ground = plan['level']
H = plan['top']
stone, shadow, sun = 'b3a997', '786e63', 'd4cec0'
steel, silver, soffit = 'abb7b5', 'd0d6cf', '69777b'
bronze, coal, graphite = '615041', '282b2c', '44494a'
cyan, bottle, ice = '567888', '35515b', '87a7aa'
lamp = 'ffd89e'


def face(col, *pts):
    faces.append([(x,-z,y) for x,y,z in pts])
    tags.append((int(fine),col))


def area(poly, height, col):
    loop = [Vector((x,-z,height(x,z))) for x,z in poly]
    for t in tessellate_polygon([loop]):
        a,b,c = [loop[i] for i in t] if isinstance(t[0],int) else t
        if (b-a).cross(c-a).z < 0:
            b,c = c,b
        face(col,*[(v.x,v.z,-v.y) for v in (a,b,c)])


def front(a,b,y,t,z,col):
    face(col,(b,y,z),(b,t,z),(a,t,z),(a,y,z))


def floor(a,b,y,f,r,col):
    face(col,(a,y,f),(a,y,r),(b,y,r),(b,y,f))


def box(a,b,y,t,f,r,col,sides='nsewtb'):
    if 'n' in sides:
        front(b,a,y,t,f,col)
    if 's' in sides:
        front(a,b,y,t,r,col)
    if 'e' in sides:
        face(col,(b,y,f),(b,t,f),(b,t,r),(b,y,r))
    if 'w' in sides:
        face(col,(a,y,r),(a,t,r),(a,t,f),(a,y,f))
    if 't' in sides:
        floor(a,b,t,f,r,col)
    if 'b' in sides:
        floor(b,a,y,f,r,col)


def post(x,z,y,t,w,h,col,n=7):
    for j in range(n):
        a,b=2*pi*j/n,2*pi*(j+1)/n
        face(col,(x+w*cos(a),y,z+w*sin(a)),(x+h*cos(a),t,z+h*sin(a)),
             (x+h*cos(b),t,z+h*sin(b)),(x+w*cos(b),y,z+w*sin(b)))


def edges(poly):
    for i,(x,z) in enumerate(poly):
        u,v=poly[(i+1)%len(poly)]
        m=math.hypot(u-x,v-z)
        a,b=(u-x)/m,(v-z)/m
        def at(s,y,d=0):
            return (x+a*s+b*d,y,z+b*s-a*d)
        yield i,m,at


def line(at,x,b,u,t,d,w,col):
    face(col,at(x-w,b,d),at(u-w,t,d),at(u+w,t,d),at(x+w,b,d))


def cube():
    global fine
    # Recess the opaque lining, leaving actual openings around the perimeter
    # and through the upper frame. A second plane samples the sky reflection.
    steel_pale='b0c1bf'
    for i,L,A in edges(plan['panel']):
        def pane(a,b,y,t,d,col):
            face(col,A(a,y,d),A(a,t,d),A(b,t,d),A(b,y,d))
        def sill(a,b,y,d,f,col):
            face(col,A(a,y,d),A(b,y,d),A(b,y,f),A(a,y,f))

        a=3.12
        landing = 4.84 if i==2 else .58
        # Stone backing with occasional small clear openings, visible
        # through the lattice when approaching from either edge.
        for j in range(6):
            w=(L-2*a)/6
            s=a+w*j
            pane(s,s+w,landing,26.37,-a,('5b605e','626562','60625d')[j%3])
            if j in [1,4]:
                h=13.55 if (j+i)%2 else 18.87
                pane(s+1.47,s+2.68,h,h+1.49,-a+.094,'273d46')
                pane(s+1.58,s+2.57,h+.14,h+1.36,-a+.13,ice)
        for y in [landing+.14,26.38]:
            sill(0,L,y,-3.18,-.21,soffit)
        pane(0,L,-7,landing+.08,-.046,bronze if i!=2 else '4d514f')
        # Quiet broken reflections. No alpha sorting or separate glass draw.
        n=11
        w=L/n
        for j in range(1,n-1):
            x=j*w
            base=landing if i!=3 else 1.68
            for k,(low,high) in enumerate(((base,8.05),(8.05,17.47),(17.47,26.29))):
                tone=(('4c5856','465352','535c5d'),
                      ('627072','656f6f','606c71'),
                      ('657983','697b83','687882'))[k][(j*7+i)%3]
                if (i,j,k) in ((2,7,1),(3,4,1),(3,8,2),(0,6,1)):
                    tone='3e4a4c'
                pane(x,x+w,low,high,-1.56,tone)
            fine=True
            # A painted joint in the backing reads through the reflection.
            pane(x+.009,x+.041,base+.06,26.26,-1.534,'596262')
            if not (j+i)%3:
                h=10.91+((i+j)%4)*2.33
                pane(x+.24,x+1.09,h,h+1.27,-1.498,'2a3941')
                pane(x+.321,x+1.021,h+.08,h+1.16,-1.464,ice)
            if j%2:
                pane(x+.33,x+1.537,landing+.27,landing+.82,-1.51,'303d42')
            fine=False
        # Preserve the exposed perimeter between the two skins.
        for s in [0,L-.19]:
            pane(s,s+.19,landing,30.36,.05,steel_pale)
            pane(s+.042,s+.141,landing,30.36,-.39,graphite)
        for y in [landing,26.5,30.23]:
            pane(0,L,y-.109,y+.111,.14,steel_pale)
            sill(0,L,y-.103,.085,-.28,soffit)
        for j in range(n+1):
            x=j*w
            pane(x-.044,x+.044,26.47,30.22,-.57,soffit)
            fine=True
            pane(x-.026,x+.026,landing,26.41,-.521,'82908a')
            for y in [landing+.052,26.43]:
                sill(x-.069,x+.069,y,-3.09,-.09,steel)
            fine=False
        # The steel diamonds do not cover the opening under the entrance
        # canopy. Each band has its own return in the near index range.
        for k in [-1,1]:
            d=.099 if k==1 else -.041
            for j in range(-4,n):
                x,u=max(0,j*w),min(L,(j+5)*w)
                b=landing+(x-j*w)*(30.28-landing)/(5*w)
                t=landing+(u-j*w)*(30.28-landing)/(5*w)
                if k<0:
                    x,u=L-x,L-u
                line(A,x,b,u,t,d,.115,steel_pale if (j+k)%3 else steel)
                fine=True
                face(soffit,A(x+.115,b,d),A(u+.115,t,d),
                     A(u+.115,t,d-.264),A(x+.115,b,d-.264))
                fine=False
        # The night reference shows scattered reflected lamps at depth.
        fine=True
        for j in range(1,10):
            for k in range(5):
                if (i+3*j+2*k)%7 in [0,2]:
                    continue
                x=(j+.36*(k%2)+.29)*w
                y=5.56+3.996*k
                pane(x-.137,x+.137,y-.129,y+.091,-1.15,lamp)
        for y in [8.05,17.48,24.17]:
            pane(0,L,y,y+.049,-1.255,soffit)
        fine=False

        # The high horizontal braces sit between the two skins. Keep the
        # alternating open edges so a moving viewer sees the roof depth.
        for j in range(n):
            x=j*w
            face('83989d',A(x,29.81,-.17),A(x,29.81,-3.22),
                 A(x+w*.69,29.81,-3.22),A(x+w*.69,29.81,-.17))
            fine=True
            for t in (26.59,28.81,29.7):
                pane(x,x+w,t,t+.058,-1.01,'71858b')
            if j%2:
                face(soffit,A(x,26.52,-3.01),A(x+.077,26.52,-3.01),
                     A(x+w,29.93,-.06),A(x+w-.127,29.93,-.06))
            fine=False

    # Shallow photovoltaic inset, with open framing along the roof edges.
    floor(-15.39,16.39,26.379,-15.69,15.69,'51636a')
    for i in range(12):
        x=-18.46+3.448*i
        u=-18.73+i*3.403
        box(x-.071,x+.071,29.94,30.12,-18.79,18.79,steel,'tew')
        box(-18.51,19.51,30.15,30.34,u-.071,u+.071,silver,'tns')
    for i in range(7):
        x=-10.286+i*3.08
        for j in range(6):
            v=-10.03+j*3.371
            floor(x,x+2.91,29.64,v,v+3.247,'394751' if j%3 else '33444f')
            fine=True
            for q in [1.08,2.16]:
                floor(x,x+2.91,29.659,v+q,v+q+.044,'889799')
            fine=False

def wings():
    global fine
    for kind in ('main','green','west'):
        poly=plan[kind]

        def roof(x,z):
            if kind=='green':
                return H+plan['rise']*(x-plan['end'])
            if kind=='west':
                return 6.15-(x+66.87)*.109 if x>-66.87 else 6.15
            return H

        area(poly,roof,'87905f' if kind!='west' else '809059')
        for i,L,A in edges(poly):
            if kind=='green' and i in [0,5]:
                continue
            if kind=='main' and i in [13,16,17,18,19]:
                continue
            left,right=A(0,0),A(L,0)
            low=roof(left[0],left[2])
            high=roof(right[0],right[2])

            def h(s):
                return low+(high-low)*s/L

            def band(a,b,f,t,d,col):
                face(col,A(a,h(a)+f,d),A(a,h(a)+t,d),
                     A(b,h(b)+t,d),A(b,h(b)+f,d))

            def ledge(a,b,f,d,r,col):
                face(col,A(a,h(a)+f,d),A(b,h(b)+f,d),
                     A(b,h(b)+f,r),A(a,h(a)+f,r))

            # Outer arc and the smaller, barrel-shaped west wing share
            # repeated light stone bands, dark reveals and tall glazing.
            face(stone,A(0,-7),A(0,low),A(L,high),A(L,-7))
            band(0,L,-.84,.071,.27,stone)
            band(0,L,-.97,-.84,.266,graphite)
            ledge(0,L,-.962,.264,-.01,shadow)
            ledge(0,L,.067,.27,-.045,sun)
            if L<.95:
                continue
            bays=max(1,round(L/2.8))
            w=L/bays
            near=(kind=='green' and i==len(poly)-1) or (kind=='west' and i==len(poly)-2)
            for j in range(bays):
                a,b=j*w,(j+1)*w
                y=min(.48,min(h(a),h(b))-1.22)
                if min(h(a),h(b))<2.15:
                    continue
                shade=(bottle,cyan,'46636e','526a71')[(j+i)%4]
                face(shade,A(a+.042,y,.031),A(a+.042,h(a)-.996,.031),
                     A(b-.042,h(b)-.996,.031),A(b-.042,y,.031))
                fine=True
                face(steel,A(a-.058,y,.139),A(a-.058,h(a)-.91,.139),
                     A(a+.058,h(a)-.91,.139),A(a+.058,y,.139))
                if near and j%2==0:
                    x,_,v=A(a+w/2,0,.121)
                    post(x,v,-2,h(a+w/2)-.895,.184,.18,'d7d5ce')
                fine=False
            if min(low,high)>3.5:
                band(0,L,-2.233,-2.14,.118,steel)
            if near or (kind=='main' and i<12):
                band(0,L,.03,.23,.052,shadow)
                fine=True
                ledge(0,L,.896,.072,-.031,steel)
                band(0,L,.84,.902,.034,soffit)
                for j in range(bays*2+1):
                    u=j*w*.5
                    band(u-.036,u+.036,.024,.914,.055,graphite)
                fine=False

    # Short lawn path joins the public edge to the planted crest. No
    # separate terrain object, paving follows the same plane as the walk.
    def turf(x):
        return H+plan['rise']*(x-plan['end'])
    for j in range(23):
        x=-23.32+1.964*j
        a=x+1.895 if j<22 else plan['end']
        face('c4b192',(x,turf(x)+.014,50),(x,turf(x)+.014,53.16),
             (a,turf(a)+.014,53.16),(a,turf(a)+.014,50))
    # Archive rooftop garden follows the lanes in the original model.
    lanes=[(22,51.58),(27.8,48.45),(34,39),(38.5,25.7),
           (38.79,7.2),(35.38,-11.02),(25.5,-32.52),
           (13,-47.6),(-5,-61),(-27,-75.94),(-54.1,-85)]
    strips=[]
    for i,(x,z) in enumerate(lanes):
        # One shared cross-section on both sides of every bend. Only the
        # first section follows the seam with the sloping lawn.
        p,t=lanes[max(0,i-1)]
        q,r=lanes[min(len(lanes)-1,i+1)]
        a=(r-t)/math.hypot(r-t,q-p)*1.31 if i else 0
        b=(p-q)/math.hypot(r-t,q-p)*1.31 if i else -1.57
        strips.append(((x+a,H+.015,z+b),(x-a,H+.015,z-b)))
    for (a,b),(c,d) in zip(strips,strips[1:]):
        face('bdad91',a,b,d,c)
    # Ground lights sit beside the strips of pavers, leaving a clear
    # walk from the lawn to the ridge. No poles across the path.
    fine=True
    for j in range(7):
        x=-18+j*6
        for z in (49.15,54.13):
            face(lamp,(x,turf(x)+.02,z),(x,turf(x)+.02,z+.31),
                 (x+.34,turf(x+.34)+.02,z+.31),(x+.34,turf(x+.34)+.02,z))
    # The eastern edge steps back at the visitor court. Keep every low
    # tuft on the flat garden, including the row above the lobby return.
    for i in range(17):
        z=-22.41+i*3.587
        x=26+3.72*sin(i*1.18) if z<18 or z>34 else 29.64+1.08*cos(i*2.52)
        h=H+.39+.119*sin(i)
        for j in range(5):
            a,b=pi*j*.4+i,pi*(j+1)*.4+i
            A=(x+1.41*cos(a),H-.031,z+1.42*sin(a))
            B=(x+1.41*cos(b),H-.031,z+1.42*sin(b))
            C=(x+.716*cos(b),h,z+.728*sin(b))
            D=(x+.716*cos(a),h,z+.728*sin(a))
            face(('647344','81954b','73783b')[(i+j)%3],A,B,C,D)
            face('869852',D,C,(x+.14,h+.118,z))
    fine=False
    # Recessed lightwell and solar awning from the original footprint.
    well=plan['lightwell']
    area(well,lambda x,z:8.493,'566d78')
    for _,L,A in edges(well):
        face(steel,A(0,H-.02),A(0,8.51),A(L,8.51),A(L,H-.02))
        fine=True
        face(silver,A(0,8.43,.04),A(0,8.53,.04),A(L,8.53,.04),A(L,8.43,.04))
        fine=False
    x,v=plan['solar']
    box(x-7,x+7,4.6,5,v-6,v+6,'354a55')
    for i in [-6,6]:
        for j in [-5,5]:
            box(x+i-.2,x+i+.2,-4,4.6,v+j-.2,v+j+.2,soffit,'nsew')
    fine=True
    for j in range(1,7):
        a=v-6+12*j/7
        floor(x-7,x+7,5.03,a,a+.055,steel)
    fine=False


def plaza():
    global fine
    # Retain vertices beneath the lamp heads. Each paver can take a little
    # of their reflected warmth without a runtime light or an overlay.
    seeds=[-18.5,-16.1,-13.87,-11.20,-8.53,-6.48,-4.05,-1.71,
           1,3.1,5.9,8.08,10.41,12.68,14.9,17.07,19.38,23.09,26.85]
    def station(x,f):
        r=41.825+(32.435-41.825)*(x+18.5)/45.35
        return (x,ground,18.64+f*(r-18.64))
    for i,(a,b) in enumerate(zip(seeds,seeds[1:])):
        for j in range(8):
            f,r=j/8,(j+1)/8
            face(('bdbab1','b7b7af','b9b7ae','bab7ae')[(i*j+2*i+j)%4],
                 station(a,f),station(a,r),station(b,r),station(b,f))
    for i,(polygon,base,m,n) in enumerate(plan['cross'][1:]):
        area(polygon,lambda x,z:base+m*x+n*z,'bdbab1' if i%2==0 else '859361')
    # Continuous threshold in front of the deep glazed vestibule.
    y=ground
    box(7.15,18.92,y-.035,y+.108,18.72,21.26,'cfc7b5','sewt')
    # Pavers and the guide strip on the approach photograph.
    fine=True
    for i in range(18):
        x=-18.39+i*2.59
        z=42.89-.207*(x+23.77)
        floor(x,x+.025,y+.014,18.948,z-.19,'96938b')
    for j in range(12):
        z=19.69+j*1.914
        b=min(26.6,-23.77+(42.74-z)/.207)
        if b>-18.44:
            floor(-18.44,b,y+.012,z,z+.025,'979890')
    for x in [-17,-11,-5,1,7,13,19]:
        for v in [23.87,28.73,30.74]:
            floor(x,x+2.587,y+.011,v,v+.76,'b1afa7')
    fine=False
    floor(-18.51,12.92,y+.02,26.61,27.04,'bf9748')
    floor(12.49,12.92,y+.02,21.26,26.62,'c9a557')
    for segment,((a,h),(b,t)) in enumerate(zip(plan['ridge'],plan['ridge'][1:])):
        wall=plan['cross'][1+2*segment][0]
        start,end=wall[3][1],wall[2][1]
        face('bf9748',(a,h+.018,26.61),(a,h+.018,27.04),
             (b,t+.018,27.04),(b,t+.018,26.61))
        fine=True
        for z in (25.34,27.96,29.32,30.56,31.72):
            ratio=max(0,(z+.08-start)/(end-start))
            if ratio>=1:
                continue
            l=a+(b-a)*ratio
            f=h+(t-h)*ratio
            face('9f9b91',(l,f+.013,z),(l,f+.013,z+.031),
                 (b,t+.013,z+.031),(b,t+.013,z))
        for i in range(12):
            x=a+(i+.24)*(b-a)/12
            k=h+(t-h)*(i+.24)/12
            last=start+(end-start)*(x-a)/(b-a)-.14
            floor(x,x+.028,k+.014,24.38,last,'a09d97')
        fine=False
    for x,v in plan['lamps']:
        post(x,v,y,4.058,.103,.074,graphite,7)
        post(x,v,4.028,4.538,.094,.324,lamp,7)
        post(x,v,4.517,4.7,.364,.177,coal,7)
        fine=True
        for k in range(7):
            p,t=k*2*pi/7,(k+1)*2*pi/7
            face(coal,(x+.177*cos(p),4.7,v+.177*sin(p)),
                 (x+.177*cos(t),4.7,v+.177*sin(t)),(x,4.724,v))
        post(x,v,y,1.12,.135,.112,bronze,6)
        for k in range(3):
            a=2*pi*k/3
            dx,dz=cos(a),sin(a)
            face(coal,(x+.092*dx-.036*dz,4.01,v+.092*dz+.036*dx),
                 (x+.092*dx+.036*dz,4.01,v+.092*dz-.036*dx),
                 (x+.345*dx+.033*dz,4.56,v+.345*dz-.033*dx),
                 (x+.345*dx-.033*dz,4.56,v+.345*dz+.033*dx))
        fine=False
    # A low planted wall links the sloping roof to the approach. The
    # dark panels have to stand separately, not on top of the doors.
    def rim(x):
        return ground-(x+18.5)*2.282/21.75+.385
    left,right=-34.31,-18.53
    for z in (18.71,24.24):
        face(stone,(left,-2,z),(left,rim(left),z),(right,rim(right),z),(right,-2,z))
    for x in [left,right]:
        face(shadow,(x,-2,18.71),(x,rim(x),18.71),(x,rim(x),24.24),(x,-2,24.24))
    face('7f8951',(left,rim(left),18.71),(left,rim(left),24.24),
         (right,rim(right),24.24),(right,rim(right),18.71))
    for x,h in plan['sign']:
        box(x-.602,x+.602,h-.31,h+.975,23.619,23.932,coal,'nsewt')
        fine=True
        box(x-.608,x+.608,h-.167,h-.12,23.584,23.945,bronze,'nsewt')
        fine=False
    fine=True
    for j in range(21):
        x=left+.52+j*.729
        z=21.97+.4*sin(2.445*j)
        t=rim(x)+.42+.138*sin(j*1.04)
        for i in range(6):
            u=pi*i/3
            v=u+pi/3
            A=(x+.704*cos(u),rim(x)-.041,z+.71*sin(u))
            B=(x+.704*cos(v),rim(x)-.041,z+.71*sin(v))
            C=(x+.37*cos(v),t,z+.39*sin(v))
            D=(x+.37*cos(u),t,z+.39*sin(u))
            face(('6a7b43','778243','6a793d')[(i+j)%3],A,B,C,D)
            face('859357',D,C,(x,t+.087,z))
    fine=False

def entrance():
    global fine
    # The facade returns into a low glazed wing. The entrance faces the
    # long court rather than the buried side of the inner stone box.
    y=ground+.108
    front(-18.5,6.78,ground-.06,1.564,18.827,'5e5448')
    for j in range(10):
        u=-18.5+j*2.525
        front(u+.052,u+2.507,1.568,4.867,18.824,(bottle,cyan,'374c52')[j%3])
        fine=True
        front(u+.024,u+.078,1.584,4.85,18.86,'435151')
        front(u+.116,u+.146,ground+.042,1.555,18.844,'433f35')
        front(u+.92,u+.951,ground+.042,1.555,18.844,'433f35')
        front(u+1.76,u+1.791,ground+.042,1.555,18.844,'433f35')
        front(u+.037,u+2.537,.77,.799,18.866,'a7967c')
        front(u+.048,u+2.505,1.542,1.611,18.89,bronze)
        front(u+.047,u+2.503,3.36,3.435,18.856,soffit)
        front(u+.063,u+2.486,3.474,4.764,18.849,'4e6368')
        face('607983',(u+.066,2.515,18.849),(u+.066,2.18,18.849),
             (u+2.465,2.823,18.849),(u+2.465,3.11,18.849))
        fine=False
    front(6.74,19.5,y-.11,4.7,18.813,'243033')
    for j in range(8):
        x=6.79+j*1.577
        tone='425d63' if j in (0,7) else ('5a757b','426671')[j%2]
        front(x+.065,x+1.541,y,3.39,18.853,tone)
        front(x+.058,x+1.548,3.47,4.18,18.853,'82a09c')
        front(x-.024,x+.074,y,4.213,18.906,steel)
        fine=True
        front(x+.083,x+1.539,y+.066,y+.161,18.887,silver)
        front(x+.078,x+1.526,y+1.04,y+1.077,18.878,'bbccc7')
        face('799995',(x+.096,2.98,18.871),(x+.096,3.28,18.871),
             (x+1.52,2.728,18.871),(x+1.52,2.384,18.871))
        if j in (1,2,3,4,5,6):
            u=x+(.28 if j%2==0 else 1.263)
            box(u-.031,u+.031,1.32,2.27,18.909,18.983,'cbc3ae','nsew')
        fine=False
    fine=True
    for col in (7.578,10.73,13.88,17.037):
        box(col-.05,col+.05,.78,3.389,18.951,19.014,bronze,'sew')
        front(col-.042,col+.042,1.12,1.193,19.034,lamp)
    for i in range(18):
        x=7.35+i*.63
        floor(x,x+.032,y+.014,18.935,21.218,'a49786')
    front(7.17,18.904,y-.066,y-.043,21.281,'ceb48a')
    fine=False
    front(6.72,19.5,3.38,3.488,18.932,soffit)
    for u in (6.79,19.43):
        box(u-.139,u+.139,.424,4.266,18.846,18.935,bronze,'sew')
    box(6.71,19.51,4.155,4.837,18.51,22.415,'3f3830')
    front(6.68,19.54,4.198,4.784,22.46,'8c7862')
    front(6.7,19.52,4.769,4.871,22.478,'504b40')
    fine=True
    for i in range(15):
        a=6.85+i*.896
        front(a,a+.023,4.221,4.755,22.479,'665342')
        floor(a,a+.026,4.141,18.97,22.359,'231f1f')
    for v in (19.48,21.726):
        for j in range(7):
            u=7.714+j*1.788
            floor(u-.134,u+.134,4.114,v-.136,v+.136,lamp)
    floor(7.16,18.88,4.123,21.235,21.315,'daab74')
    fine=False
    front(19.48,26.84,-7,7.43,18.817,graphite)
    for i in range(5):
        a=19.53+1.44*i
        front(a+.039,a+1.417,ground,4.475,18.85,cyan if i%2 else bottle)
        front(a+.039,a+1.417,4.586,6.612,18.85,ice)
        box(a-.01,a+.069,ground,6.81,18.87,19.015,soffit,'sew')
    box(19.49,26.84,6.503,7.421,18.55,19.89,stone,'sewb')
    box(19.5,26.84,6.134,6.51,18.81,20.01,bronze,'sewb')
    fine=True
    for j in range(5):
        x=20.24+j*1.446
        floor(x-.129,x+.129,6.097,19.42,19.677,lamp)
    for j in range(8):
        z=21.991+j*1.27
        box(26.55,26.73,ground,6.412,z,z+.089,soffit,'wns')
    fine=False


cube()
wings()
plaza()
entrance()

# Build two editable meshes in Blender, evaluate normals there, then pass the
# authored polygons to the project's quantizer. No Blender material or image
# is exported. Positions convert from Blender Z-up to the game's Y-up metres.
result = []
for lod, title in enumerate(('Outer shell and visitor approach', 'Glazing and plaza fittings')):
    group=[(f,col) for f,(n,col) in zip(faces,tags) if n==lod]
    vertices, indices = [], []
    for f,_ in group:
        start=len(vertices)
        vertices.extend(f)
        indices.append(tuple(range(start,len(vertices))))
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],indices)
    if mesh.validate():
        raise ValueError('Archive contains invalid faces')
    mesh.update()
    item=bpy.data.objects.new(title,mesh)
    bpy.context.collection.objects.link(item)
    swatches={}
    for polygon,(_,col) in zip(mesh.polygons,group):
        if col not in swatches:
            mat=bpy.data.materials.new(col)
            mat.diffuse_color=(*[(int(col[k:k+2],16)/255)**2.2 for k in (0,2,4)],1)
            swatches[col]=len(mesh.materials)
            mesh.materials.append(mat)
        polygon.material_index=swatches[col]
    bpy.context.view_layer.update()
    def at(v):
        return [round(v.x,6),round(v.z,6),round(-v.y,6)]
    for polygon in mesh.polygons:
        if polygon.area<.00001:
            raise ValueError(('Degenerate polygon',title,polygon.index))
        colour='#'+mesh.materials[polygon.material_index].name[:6]
        result.append([lod,colour,at(polygon.normal),[at(mesh.vertices[k].co) for k in polygon.vertices]])

with open(output,'w',encoding='utf8') as f:
    json.dump(result,f,separators=(',',':'))
