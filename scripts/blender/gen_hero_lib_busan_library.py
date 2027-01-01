"""Busan Library, 1F entrance and 4F outdoor reading gardens.

Run through node scripts/gen-seomyeon-details.mjs lib-busan-library.
The site generator supplies the plaza grades, columns and seat locations
used by the walking surfaces. Opening sizes, colours and lighting are estimates.
See busan-library.mjs and the contribution notes for public references.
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
level, door = plan['level'], plan['door']
left, right = plan['opening']
chalk, stone, shadow = 'eae8e2', 'd3cec7', '7a8082'
metal, silver, graphite = '92a3a4', 'cad3d3', '354049'
iron, charcoal, wood = '495865', '1e2830', 'a67852'
pane, blue, ice = '435f70', '547080', '769099'
lamp = 'ffdaa0'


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


def at(x,y,z):
    return x,y,z


def front(a,b,y,t,n,col):
    face(col,at(b,y,n),at(b,t,n),at(a,t,n),at(a,y,n))


def side(s,y,t,c,d,col):
    face(col,at(s,y,c),at(s,t,c),at(s,t,d),at(s,y,d))


def floor(a,b,y,c,d,col):
    face(col,at(a,y,c),at(a,y,d),at(b,y,d),at(b,y,c))


def box(a,b,y,t,c,d,col,sides='nsewtb'):
    if 'n' in sides:
        front(b,a,y,t,c,col)
    if 's' in sides:
        front(a,b,y,t,d,col)
    if 'e' in sides:
        side(b,y,t,c,d,col)
    if 'w' in sides:
        side(a,y,t,d,c,col)
    if 't' in sides:
        floor(a,b,t,c,d,col)
    if 'b' in sides:
        floor(b,a,y,c,d,col)


def post(x,z,y,t,w,h,col,n=7):
    for j in range(n):
        a,b=2*pi*j/n,2*pi*(j+1)/n
        face(col,(x+w*cos(a),y,z+w*sin(a)),(x+h*cos(a),t,z+h*sin(a)),
             (x+h*cos(b),t,z+h*sin(b)),(x+w*cos(b),y,z+w*sin(b)))


def beam(a,b,r,col):
    # Three sided section gives a real edge even when seen end on.
    u,v=Vector(a),Vector(b)
    axis=(v-u).normalized()
    pole=Vector((0,1,0)) if abs(axis.y)<.96 else Vector((1,0,0))
    X=axis.cross(pole).normalized()*r
    Y=axis.cross(X)
    ring=[X*cos(i*pi*2/3)+Y*sin(i*pi*2/3) for i in range(3)]
    for j,c in enumerate(ring):
        d=ring[(j+1)%3]
        face(col,u+c,u+d,v+d,v+c)


def mix(a,b,k):
    return tuple(x+(y-x)*k for x,y in zip(a,b))


def tint(base,offset):
    return ''.join(f'{max(0,min(255,int(base[i:i+2],16)+int(offset))):02x}' for i in (0,2,4))


def grate(x,z):
    return min(c['h']+x*c['a']+z*c['b'] for c in plan['pavingTiles'])


def clip(loop,x,z,h):
    out=[]
    for j,(u,v) in enumerate(loop):
        l,r=loop[(j+1)%len(loop)]
        a,b=h-u*x-v*z,h-l*x-r*z
        if a>=0:
            out.append((u,v))
        if (a>=0)!=(b>=0):
            out.append(mix((u,v),(l,r),a/(a-b)))
    return [p for j,p in enumerate(out) if math.dist(out[j-1],p)>.00001]


def paving():
    # A level threshold. Narrow pavers just outside the entrance pick up
    # the warm spill from the glass hall. Other joints follow the ramp.
    global fine
    U=[-42,-31,-26,-23,-20,-17,-14,-8,-4.4,-3,-1.6,0,1.6,3,4.4,
       6.5,8.6,12,16,20,24,28,32,38]
    V=[-40,18,21,23.1,25,27,30,32.2,33.4,34.6,35.8,37,38.2,40.6,46]
    for cell in plan['pavingTiles']:
        poly=cell['pts']
        h,a,b=cell['h'],cell['a'],cell['b']
        def rise(x,z):
            return h+a*x+b*z
        for j,(u,v) in enumerate(zip(V,V[1:])):
            strip=clip(clip(poly,0,1,v),0,-1,-u)
            if not strip:
                continue
            cuts=U if j else [-42,38]
            for i,(l,r) in enumerate(zip(cuts,cuts[1:])):
                tile=clip(clip(strip,1,0,r),-1,0,-l)
                if len(tile)<3:
                    continue
                base='b5b3aa' if j in (3,10) else 'c4c0b8'
                if l>=-4.4 and r<=4.4 and j in (7,8,9):
                    base='b5aea5'
                area(tile,rise,tint(base,((i+5*j)%7-3)*2))
    fine=True
    for x in (-3.41,-2,-.35,1.3,2.8):
        floor(x-.016,x+.016,level+.011,32.2,35.98,'97928d')
    for z in (32.75,33.4,34.05,34.7,35.35,35.93):
        floor(-3.6,2.9,level+.012,z,z+.019,'908b85')
    for x in (-3.52,2.82):
        floor(x-.08,x+.08,level+.016,32.19,35.97,'706d68')
    for z in (21.45,24,26.35,29.2,32.05):
        floor(6,24.1,level+.011,z,z+.038,'918c85')
    for x in (7,10,13,16,19,22):
        floor(x,x+.032,level+.009,19.5,32.05,'928d85')
    fine=False


def colonnade():
    global fine
    for x,z in plan['posts']:
        box(x-.45,x+.45,-3.8,4.9,z-.45,z+.45,'c2bfb7','nsew')
        if z<18:
            continue
        fine=True
        box(x-.454,x+.454,4.53,4.86,z-.455,z+.455,'949690','nsew')
        for t in (-.29,.29):
            front(x+t-.014,x+t+.014,-2.55,4.53,z+.465,'898c89')
        fine=False
    for x in (-29,-24,-19,10.4,14.4,18.4,22.4,26.4,30.4):
        for z in (21.66,26.48,31.04):
            floor(x+.095,x-.095,4.868,z-.095,z+.095,lamp)
            fine=True
            floor(x+.144,x-.144,4.883,z-.144,z+.144,'635e57')
            fine=False
    fine=True
    for a,b in ((-31.45,-16.85),(8.44,31.46)):
        for k in range(7):
            z=20.15+1.83*k
            floor(b,a,4.884,z,z+.032,'827f79')
        for k in range(int((b-a)/2.37)):
            x=a+2.37*k
            floor(x+.032,x,4.884,19.54,32.14,'797975')
    # Ground seats stand beside the through route. Their supports extend to
    # the actual pavers even on the sloping west side.
    for x,z in plan['benches']:
        y=grate(x,z)
        sign=-1 if x<0 else 1
        fine=False
        for d in (-1.09,1.09):
            box(x-.23,x+.23,y-.065,y+.398,z+d-.09,z+d+.09,iron,'nsew')
        box(x-.33,x+.33,y+.376,y+.46,z-1.44,z+1.44,wood,'nsewt')
        a=x+.288*sign
        box(a-.042,a+.042,y+.46,y+.85,z-1.44,z+1.44,'946344','nsewt')
        fine=True
        for k in range(5):
            u=x-.22+.11*k
            floor(u-.008,u+.008,y+.468,z-1.44,z+1.44,'5b4837')
        for k in range(3):
            h=y+.546+.102*k
            side(a-.052*sign,h,h+.015,z-1.44,z+1.44,'604531')
        for d in (-1.17,1.17):
            box(x-.25,x+.25,y+.625,y+.66,z+d-.038,z+d+.038,graphite)
            box(x-.25,x-.205,y+.461,y+.635,z+d-.036,z+d+.036,graphite,'nsew')
    fine=False


def curtain():
    # A continuous radius for pane edges AND the outer rim of each louvre.
    # Meeting adjacent facets at the same radius avoids open mitres.
    global fine
    r=2.4
    def path(t):
        l,b=-14.4+r,6-r
        n=5
        a=[j*pi/(2*n) for j in range(n+1)]
        return [(-14.4-t,26.25)]+[(l-(r+t)*cos(u),33.25+(r+t)*sin(u)) for u in a]+[
            (b+(r+t)*sin(u),33.25+(r+t)*cos(u)) for u in a]+[(6+t,26.25)]

    def point(p,h):
        return p[0],h,p[1]

    def vertical(i,a,b,h,t,d,col):
        straight=i==6
        p,q=path(d)[i:i+2]
        u,v=((a,p[1]),(b,q[1])) if straight else (mix(p,q,a),mix(p,q,b))
        face(col,point(u,h),point(v,h),point(v,t),point(u,t))

    def ledge(i,a,b,h,d,e,col):
        def xy(k):
            p,q=path(k)[i:i+2]
            return ((a,p[1]),(b,q[1])) if i==6 else (mix(p,q,a),mix(p,q,b))
        u,v=xy(d)
        w,l=xy(e)
        face(col,point(u,h),point(w,h),point(l,h),point(v,h))

    for i in range(13):
        main=i==6
        p,q=path(0)[i:i+2]
        a,b=(p[0],q[0]) if main else (0,1)
        # The glass returns flank the entrance and tie back to the reading rooms.
        def bays(j):
            return [(a,left),(right,b)] if main and j<4.94 else [(a,b)]
        for h,t in ((-2.8,.48),(.48,4.94),(4.94,9.54),(9.54,14.22),(14.22,18.93),(18.93,23.8)):
            for u,v in bays(h):
                n=round((v-u)/1.18) if main else 6 if i in (0,12) else 1
                for k in range(n):
                    c=u+(v-u)*k/n
                    d=u+(v-u)*(k+1)/n
                    base=('425964','4e6973','566d73','374e59','496770','354957')[(k+3*i+int(t*3.8))%6]
                    if i in (2,3,9,10) or main and (k==4 or k==9 or k==12):
                        base=tint(base,18)
                    vertical(i,c,d,h,t,0,'45515a' if h<0 else base)
                    if h<0:
                        continue
                    fine=True
                    vertical(i,c,d,h+.05,h+.42,.018,tint(base,25))
                    if main or i in (0,12):
                        start=c+(d-c)*.38
                        vertical(i,start,d-.11*(d-c),h+.51,h+.63,.021,tint(base,34))
                        if (i+k+int(t))%3:
                            vertical(i,c+.12*(d-c),d-.12*(d-c),t-.81,t-.77,.023,'bad0c5')
                    fine=False
        fine=True
        for u,v in bays(0):
            n=round((v-u)/1.17) if main else 6 if i in (0,12) else 1
            for j in range(n):
                s=u+(v-u)*j/n
                vertical(i,s,s+(v-u)*.047/n,-.68 if main else -1.2,23.8,.044,charcoal)
        if main:
            for j in range(6):
                c=left+j*(right-left)/6
                vertical(i,c,c+.055,4.94,23.8,.044,charcoal)
        for t in (4.97,9.56,14.24,18.94):
            vertical(i,a,b,t,t+.14,.042,'243749')
        if main:
            # Tall mullion fins carry through the reflection bands.
            for x in (-10.63,-8.28,-5.92,-3.55,-1.39,.77,2.95):
                for dx,d in ((0,.071),(.046,.093)):
                    vertical(i,x+dx,x+dx+.046,5.08,23.8,d,iron if dx else metal)
                side(x,5.08,23.8,35.654,35.743,'2e444b')
        fine=False
        vertical(i,a,b,23.8,25.3,.0,'e7e6df')
        ledge(i,a,b,25.3,0,-.66,chalk)
        fine=True
        vertical(i,a,b,23.8,25.3,-.66,shadow)
        fine=False
        for j in range(30):
            h=.66+j*.791
            for u,v in bays(h):
                vertical(i,u,v,h,h+.077,.224,'c2cccc')
                fine=True
                ledge(i,u,v,h+.077,.015,.224,'dce0dc')
                ledge(i,u,v,h,.224,.015,'8a938f')
                fine=False
    # Tie off the exposed ends at the recess instead of leaving slits.
    fine=True
    for x in (left,right):
        for j in range(6):
            h=.66+j*.791
            side(x,h,h+.077,35.65,35.88,silver)
    fine=False


def entrance():
    global fine
    # Set the double doors behind the solar screen. Fixed sidelights,
    # dark framing, a low transom and reflections separated by the mullions.
    box(left,right,4.94,5.05,door,35.88,'e5e2d9','sweb')
    for x,sign in ((left,-1),(right,1)):
        a,b=sorted((x,x+.19*sign))
        box(a,b,level,4.94,door,35.84,'ede9df','nsew')
        fine=True
        u=x-.009*sign
        for j in range(3):
            z=door+.23+j*1.04
            side(u,.61,4.38,z,z+1,'496470' if j!=1 else '395560')
            for h in (.68,1.76,2.71,3.79):
                side(u-.014*sign,h,h+.043,z,z+1,silver)
        fine=False
    columns=[left,left+.49,-2.18,-1.32,-.35,.62,1.48,right-.49,right]
    for j,(a,b) in enumerate(zip(columns,columns[1:])):
        offset=.025 if j in (3,4) else 0
        v=door+offset
        h,t=level+.08,3.38
        front(a,b,level,t,v,('3e4e53','254451','3d534e','304d57','345457','455b61','3c5658','314552')[j])
        front(a,b,t,4.94,door,'648188' if j%3==1 else '475f69')
        box(a-.026,a+.026,level,4.94,door+.026,door+.088,iron,'sew')
        fine=True
        front(a-.011,a+.009,level,4.94,door+.096,silver)
        # A reflected strip of daylight and the shadow of the upper seal.
        def reflect(x,k):
            return (x,h+k+.074*x+.052*sin(x*1.55),v+.015)
        face('74888a',reflect(a,.74),reflect(b,.74),reflect(b,.99),reflect(a,.99))
        face('647476',reflect(a,.44),reflect(b,.44),reflect(b,.49),reflect(a,.49))
        face('6b8185',reflect(a,1.69),reflect(b,1.69),reflect(b,1.74),reflect(a,1.74))
        front(a+.098,b-.092,4.34,4.389,door+.012,'d4dccb')
        front(a+.044,b-.044,1.33,1.367,v+.022,'dde3db')
        front(a+.044,b-.044,1.428,1.443,v+.022,'bdc9c5')
        front(a,b,.422,.504,v+.038,metal)
        if 1<=j<=6:
            front(a+.095,b-.113,2.97,3.005,v+.024,'c2cfc6')
            front(a+.073,b-.095,2.86,2.88,v+.026,silver)
            if j%2:
                front(a+.17,a+.215,1.6,2.69,v+.02,'64868d')
        fine=False
    box(right-.041,right+.025,level,4.94,door+.026,door+.09,iron,'sew')
    box(left,right,3.335,3.49,door+.034,door+.139,metal,'stb')
    box(left,right,4.73,4.94,door+.014,door+.138,'67797a','sb')
    for x in [-1.32,-.35,.62]:
        box(x-.022,x+.022,level,3.34,door+.045,door+.117,silver,'sew')
    fine=True
    box(-.55,-.15,3.352,3.465,door+.14,door+.19,charcoal,'nsewtb')
    front(-.45,-.25,3.388,3.41,door+.195,'7899a8')
    for x in (-2.59,1.89):
        box(x-.026,x+.026,1.05,2.02,door+.1,door+.151,'afbbb7')
        for y in (1.13,1.93):
            box(x-.024,x+.024,y,y+.041,door+.02,door+.102,metal)
    for k in range(6):
        x=left+.92+k*.93
        floor(x+.015,x-.015,4.928,door+.12,35.75,'c8c4bc')
    for k in range(3):
        z=door+.79+k*1.04
        floor(right,left,4.928,z,z+.029,'c2bfb6')
    fine=False
    for x in (-2.6,-1.125,.425,1.9):
        for z in (33.27,34.96):
            floor(x+.117,x-.117,4.925,z-.117,z+.117,shadow)
            floor(x+.084,x-.084,4.911,z-.084,z+.084,lamp)
    # Two narrow metal tracks form a flush sill, not a free-standing step.
    for z in (32.315,32.411):
        floor(left,right,level+.017,z,z+.052,'70777a')


def decks():
    global fine
    y=16.3
    for a,b,u,v in plan['decks']:
        # Timber deck courses lead to the cafe. Keep the strip shading in
        # the standard mesh. Finer plank ends only appear nearby.
        count=round((v-u)/.49)
        gap=(v-u)/count
        for j in range(count):
            z=u+gap*j
            floor(a,b,y,z,z+gap,tint('b58b66',(j*7%17)-7))
            fine=True
            floor(a,b,y+.009,z,z+.024,'754d35')
            floor(a,b,y+.01,z+gap*.49,z+gap*.49+.013,'916548')
            for k in range(3):
                x=a+1.29+j%3*1.5+k*5
                if x<b-.04:
                    floor(x,x+.021,y+.012,z,z+gap,'79513b')
            fine=False
        # Clear glazing and paired doors on the cafeteria side, with
        # a continuous head, a scooped light and a pale skirting.
        x,sign=(a,1) if a>0 else (b,-1)
        c=x+.12*sign
        def pane_at(h,t,l,r,d,col):
            f=c+(d*sign)
            if sign<0:
                l,r=r,l
            side(f,h,t,l,r,col)
        for k in range(12):
            l=u+(v-u)*k/12
            r=u+(v-u)*(k+1)/12
            pane_at(y,19.62,l,r,0,('3e5968','627d88','52747d','415666')[k%4])
            pane_at(y,19.62,l,l+.072,.043,iron)
            fine=True
            pane_at(y+.094,19.59,l+.013,l+.041,.052,silver)
            pane_at(y+.51,y+.69,l+.072,r,.022,'687d81')
            pane_at(19.07,19.135,l+.19,r-.155,.023,'e5cfb6')
            pane_at(18.72,18.86,l+.072,r,.033,graphite)
            if k in (3,4,7,8):
                p=r-.12 if k in (3,7) else l+.16
                pane_at(y+.6,y+1.52,p,p+.069,.114,silver)
            else:
                pane_at(y+1.14,y+1.22,l+.072,r,.028,'83949a')
            fine=False
        lo,hi=sorted((c,c+.44*sign))
        box(lo,hi,19.56,19.78,u,v,'b3b3a8','bwe')
        pane_at(y,y+.075,u,v,.091,metal)
        for k in range(4):
            z=u+(v-u)*(.12+k*.25)
            floor(hi-.068,lo+.068,19.55,z-.32,z+.32,lamp)
        for z,o in ((u,1),(v,-1)):
            def along_wall(p,q,h,t,d,col):
                front(p,q,h,t,z+d*o,col)
            along_wall(a,b,y,y+.24,.023,'92918a')
            along_wall(a,b,19.42,19.56,.023,'a4a09b')
            fine=True
            for k in range(round((b-a)/1.55)):
                p=a+.81+k*1.55
                along_wall(p,p+.033,y+.26,19.44,.031,'999893')
            fine=False
    for i,(x,z,s,t) in enumerate(plan['seats']):
        planter(i,x,z,s,t,y)


def planter(i,x,z,s,t,y):
    global fine
    def board(l,r,a,b,h,k,col,ends='nsewtb'):
        A=[x+l*s-a*t,x+r*s-b*t]
        B=[z+l*t+a*s,z+r*t+b*s]
        box(min(A),max(A),h,k,min(B),max(B),col,ends)

    board(-.50,.5,-.50,.5,y,y+.54,'a67652','nsew')
    board(-.49,.49,-.49,.49,y+.45,y+.545,'4b4730','t')
    board(.52,4.5,-.405,.405,y+.31,y+.47,'b48053','nsewtb')
    for v in (.59,3.94):
        board(v,v+.20,-.34,.34,y,y+.31,'735842','nsew')
    # Break the planter into timber slats. The tree sits at the end of
    # the seat, leaving the pedestrian side free for a continuous path.
    fine=True
    for v in range(6):
        a=-.41+.14*v
        board(.52,4.5,a,a+.111,y+.47,y+.484,tint('c7905e',v%4*4),'t')
    for q in (-.5,.425):
        board(-.51,.51,q,q+.075,y+.491,y+.58,wood,'nsewt')
        board(q,q+.075,-.43,.43,y+.49,y+.58,wood,'nsewt')
    fine=False
    post(x,z,y+.52,y+1.69,.08,.044,'6c5841',5)
    for j in range(4):
        fine=j>0
        u,v=x+.54*sin(j*2.15+i),z+.46*cos(j*2.15+i)
        if not j:
            u,v=x,z
        h=y+(2.17+.15*sin(i) if not j else 1.68+.27*sin(i*.7+j))
        radius=.73 if not j else .46+.07*cos(2*i+j)
        if j:
            beam((x,y+1.08,z),(u,h-.02,v),.044,'796049')
        rings=[(-.96,.25),(-.21,1),(.56,.72),(.98,.018)]
        for k,((low,a),(high,b)) in enumerate(zip(rings,rings[1:])):
            def leaf(q,dy,d):
                theta=2*pi*(q%5)/5+.43*i+.2*j+.37*dy
                length=d*radius*(1+.21*cos(theta*2.1+i))
                return (u+length*sin(theta),h+radius*(dy+.21*d*sin(theta*2.3-j)),v+length*cos(theta))
            for q in range(5):
                col=tint(('46684b','769052','9aaa67')[k],(i+q*6+j*5)%21-11)
                face(col,leaf(q,low,a),leaf(q+1,low,a),leaf(q+1,high,b),leaf(q,high,b))
    fine=False


paving()
colonnade()
curtain()
entrance()
decks()

# Validate in Blender before handing vertex colours and normals to the
# shared encoder. Local axes x east, y up, z south are converted here.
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
        raise ValueError('Busan Library contains invalid faces')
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
            raise ValueError(('Degenerate polygon',title,polygon.index,group[polygon.index]))
        colour='#'+mesh.materials[polygon.material_index].name[:6]
        result.append([lod,colour,at(polygon.normal),[at(mesh.vertices[k].co) for k in polygon.vertices]])

with open(output,'w',encoding='utf8') as f:
    json.dump(result,f,separators=(',',':'))
