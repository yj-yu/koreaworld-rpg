"""Seaqurium, the public exhibition hall in Seocheon.

Use with node scripts/regional-landmarks/chungcheong/chungnam-more.mjs
aqua-seocheon-mabik. The plan and the collision surfaces share dimensions.
See the generated contribution notes for sources and estimated details.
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
deck, mid = plan['deck'], plan['mid']
toe, turn = plan['toe'], plan['turn']
chalk, stone, shadow = 'e3e4df','c9ced0','77808b'
metal, silver, graphite = '9fa8b2','c8cdd1','414d57'
iron, charcoal = '344453','222f3a'
pane, blue, ice = '375474','4c7192','7099b7'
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


def east(s,n):
    return 12+(5*s+12*n)/13,35+(-12*s+5*n)/13


def at(s,y,n):
    x,z=east(s,n)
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


def edges(poly):
    for i,(x,z) in enumerate(poly):
        u,v=poly[(i+1)%len(poly)]
        m=math.hypot(u-x,v-z)
        a,b=(u-x)/m,(v-z)/m
        def at(s,y,d=0):
            return (x+a*s+b*d,y,z+b*s-a*d)
        yield i,m,at


def from_wall(frame,a,b,h,t,d,col):
    face(col,frame(a,h,d),frame(a,t,d),frame(b,t,d),frame(b,h,d))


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


def v(p,h):
    return p[0],h,p[1]


def along(a,b,x):
    return mix(a,b,x/math.dist(a,b))


def tint(base,offset):
    return ''.join(f'{max(0,min(255,int(base[i:i+2],16)+int(offset))):02x}' for i in (0,2,4))


def pavement():
    global fine
    # Five independent grades form a mitred apron. Smaller pavers around
    # the planters also supply samples for the warm light at foot level.
    for i,cell in enumerate(plan['pavingTiles']):
        if not i:
            continue
        h,a,b=cell['h'],cell['a'],cell['b']

        def height(x,z):
            return h+a*((x-12)*5-(z-35)*12)/13+b*((x-12)*12+(z-35)*5)/13
        area([east(s,n) for s,n in cell['pts']],height,('','b98369','b6ada1','b5afa6','b9b4aa','b9b4aa')[i])
    S=[-3.3,0,3.3,6,8,9.6,11.2,15,19,22.2,25.4,29.5,32.5,36.5,40.5,44,47,50.1,53.2,57,59,61.4,63,65]
    N=[-18.3,-8.5,-4,-2.45,0,2.4,4.51,6.3]
    for j,(a,b) in enumerate(zip(S,S[1:])):
        for k,(c,d) in enumerate(zip(N,N[1:])):
            if k<=1 and j>6:
                continue  # entirely under the closed lobby
            col=('bdb8af','c3beb4','c9c4b9','c6c0b7')[(j*13+k*7)%4]
            if k==5:
                col=('938d87','9f9991')[j%2]
            if j==0:
                col='ac7967'
            floor(a,b,ground,c,d,col)
    fine=True
    for x in range(0,65,2):
        floor(x,x+.042,ground+.011,-.62,6.3,'898985')
    for n in (0,1.2,2.4,3.55,4.51,5.55):
        floor(0,65,ground+.012,n,n+.036,'8d8b83')
    for s in (31.75,41.25):
        floor(s-.19,s+.19,ground+.014,-2.3,6.3,'766f66')
    # Brick bands continue down the south grade towards the campus.
    for i in range(3):
        a=-4.6-1.81*i
        b=a-.39
        y=ground+.148*(a+3.3)+.018
        t=y-.39*.148
        face('965c50',at(a,y,6.3),at(a,y,-18.3),at(b,t,-18.3),at(b,t,6.3))
    fine=False


def lobby():
    global fine
    # Retain the footprint behind the public face. The east wall changes
    # from stone to a splayed entrance, then to inclined gallery glass.
    body=plan['body']
    for j,L,A in edges(body):
        if 3<=j<=7:
            continue
        from_wall(A,0,L,-4,deck,0,stone if j==8 else pane)
        if j!=8:
            from_wall(A,0,L,deck-1.04,deck,.08,chalk)
        else:
            from_wall(A,0,L,-3,ground+.17,.016,shadow)
        fine=True
        for k in range(1,round(L/2)):
            s=k*L/round(L/2)
            from_wall(A,s-.038,s+.038,-.28,deck-1,.125,metal if j!=8 else shadow)
        if j in (8,9):
            for k in range(1,5):
                h=ground+k*1.1
                from_wall(A,0,L,h,h+.031,.022,'9ba4ae')
        fine=False
    # Two tall, tapered reveals. The threshold is flush with the square.
    n=-.65
    face(stone,at(32.19,-4,n),at(32.19,ground,n),at(3.65,ground,n),at(3.65,-4,n))
    face('b3b9bf',at(32.19,ground,n),at(30.22,4.38,n),at(3.65,4.38,n),at(3.65,ground,n))
    front(3.65,69,4.38,deck,n,'bfc4ca')
    face(shadow,at(32.5,ground,-2.45),at(32.5,4.09,-2.45),at(30.22,4.38,n),at(32.19,ground,n))
    face('737d8a',at(41.25,ground,n),at(42.1,4.38,n),at(40.5,4.09,-2.45),at(40.5,ground,-2.45))
    face('818996',at(32.5,4.09,-2.45),at(40.5,4.09,-2.45),at(42.1,4.38,n),at(30.22,4.38,n))
    front(32.5,40.5,-4,4.09,-2.45,'1f3747')
    front(32.19,41.25,-4,ground,-.66,'627582')
    # Along the stone a narrow plinth, along the glass a deep lintel.
    front(3.65,32.12,ground,ground+.173,n+.032,shadow)
    front(41.25,69,-4,ground+.17,n,'4f6274')
    for i in range(14):
        t=i/14
        a=41.25+27.75*t
        b=42.1+26.9*t
        da,db=27.75/14,26.9/14
        face((pane,'426782','3e617e','325873')[i%4],at(a+da,ground+.17,n),
             at(b+db,4.38,n),at(b,4.38,n),at(a,ground+.17,n))
        face('8699a6',at(a+.1,ground+.17,n+.04),at(b+.1,4.38,n+.04),
             at(b,4.38,n+.04),at(a,ground+.17,n+.04))
    # Door leaves, transoms and warm light just behind their frames.
    for i in range(4):
        a=32.5+2*i
        front(a+.06,a+1.94,ground,1.67,-2.407,'294355' if i in (1,2) else pane)
        front(a+.06,a+1.94,1.67,3.14,-2.407,'355979' if i in (1,2) else '467091')
        front(a+.07,a+1.93,3.26,4.07,-2.41,'5e798a')
        front(a,a+.087,ground,4.09,-2.37,'8d9da7')
    front(40.42,40.5,ground,4.09,-2.37,metal)
    front(32.5,40.5,3.14,3.26,-2.37,silver)
    fine=True
    for k in range(5):
        a=ground+.97*(k+1)
        b=32.19-(a-ground)*1.97/3.88 if k<4 else 69
        front(3.65,b,a,a+.03,n+.023,'788594')
    for i in range(1,24):
        s=3.65+i*2.69
        if s<32.19:
            front(s,s+.031,ground+.14,min(5.37,ground+3.88*(32.19-s)/1.97),n+.02,'788594')
        front(s,s+.031,4.38,5.37,n+.02,'788594')
    for i in range(14):
        a=41.58+i*27.44/14
        front(a,a+1.9,2.07,2.16,n+.065,'8093a0')
        h=2.73+.23*sin(.72*i)
        face(('4d7996','527894','507490')[i%3],at(a+1.9,h+.08,n+.02),at(a+2.2,4.32,n+.02),
             at(a+.45,4.32,n+.02),at(a+.16,h,n+.02))
    for i in range(4):
        a=32.5+2*i
        front(a+.09,a+1.91,1.54,1.616,-2.342,stone)
        # An interior ceiling and secondary frame, seen through the door.
        front(a+.16,a+1.82,2.91,2.945,-2.38,lamp)
        front(a+.17,a+.243,1.71,3.07,-2.376,'5c615f')
        front(a+.79,a+.95,3.37,3.96,-2.37,'718798')
        front(a+.07,a+1.94,3.94,4.07,-2.358,graphite)
        front(a+.1,a+.15,.7,3.14,-2.343,metal)
        front(a+1.9,a+1.95,.7,3.14,-2.343,metal)
        front(a+.09,a+1.91,ground+.05,ground+.162,-2.34,metal)
        face('43647a',at(a+1.89,3.06,-2.40),at(a+.12,3.06,-2.40),
             at(a+.12,2.16,-2.40),at(a+1.89,2.45,-2.40))
    for s in (36.32,36.91):
        box(s-.041,s+.041,.98,1.91,-2.37,-2.275,'f1d5ab')
    for s in (33.5,35.5,37.5,39.5):
        floor(s+.49,s-.49,4.167,-1.706,-1.524,lamp)
    front(32.55,40.45,3.816,3.88,-2.364,lamp)
    floor(34.56,38.54,ground+.016,-2.33,-.81,'77746e')
    for s in (34.57,38.38):
        floor(s,s+.1,ground+.022,-2.33,-.8,'d1ad68')
    # Horizontal underside visible below the white-edged balcony.
    for a,b in ((0,3.65),(3.65,28),(28,42),(42,69)):
        for s in range(round(a)+1,round(b),3):
            floor(s+.21,s-.21,deck-1.27,-.42,-.2,lamp)
    fine=False


def terrace():
    global fine
    base=deck-1.24
    # Projecting corner, kept open under the two clad structural columns.
    box(0,69,base,deck,-4.68,0,chalk,'etw')
    for j in range(29):
        front(69*j/29,69*(j+1)/29,base,deck,0,chalk)
    box(0,3.65,base,deck,toe,-4.68,stone,'nwt')
    floor(69,0,base,-4.68,0,'8996a3')
    floor(3.65,0,base,toe,-4.68,'74818c')
    for s,n in plan['posts']:
        post(*east(s,n),-3,base,.47,.47,stone,14)
    front(0,69,base-.05,base+.057,.023,'788591')
    front(0,69,deck-.097,deck+.015,.033,silver)
    # A narrow stone curb and top bar read even on the coarse model.
    front(0,69,deck,deck+.16,-.061,'77838c')
    front(0,69,deck+1.01,deck+1.078,-.061,'475763')
    for s in (0,69):
        side(s,deck+1,deck+1.07,toe if s==0 else -4.61,0,metal)
    fine=True
    for s,n in plan['posts']:
        for i in range(4):
            y=ground+(base-ground)*(i+1)/5
            post(*east(s,n),y,y+.031,.482,.482,shadow,12)
        floor(s+.375,s-.375,base-.034,n+.56,n+.77,lamp)
    for i in range(1,29):
        a=69*i/29
        front(a,a+.034,base,deck,.018,'848e9a')
    front(0,69,deck-.69,deck-.66,.017,'9ca7ad')
    for y in (.3,.57,.83):
        front(0,69,deck+y,deck+y+.032,-.082,'7a8991')
    for n in (-4.32,-2.83,-1.34):
        floor(0,69,deck+.012,n,n+.033,'9fa8af')
    for j in range(31):
        s=.08+j*68.84/30
        box(s-.036,s+.036,deck,deck+1.083,-.124,-.032,silver,'nsew')
    for y in (.3,.66,1.04):
        for a,b in (((0,toe),(0,0)),((69,0),(69,-4.6)),
                    ((2.48,toe),(3.66,toe)),((69,-4.6),(66.1,-4.6))):
            beam(at(a[0],deck+y,a[1]),at(b[0],deck+y,b[1]),.05,graphite)
    for s in (.06,68.93):
        for n in ((-2,-4,-6,toe) if s<1 else (-2,-4.61)):
            side(s,deck,deck+1.055,n,n+.077,silver)
            side(s-.045,deck,deck+1.055,n+.077,n,silver)
    fine=False


def steps():
    global fine
    # Public view of the return stair. Eighteen equal risers in each
    # run and a square landing. Keep the actual treads at both ranges.
    w,h=plan['tread'],plan['riser']
    for up in (False,True):
        a,b=(0,2.5) if up else (-2.5,0)
        base,first,sgn=(mid,turn,1) if up else (ground,toe,-1)
        for j in range(plan['count']):
            t=base+h*(j+1)
            n=first+j*sgn*w
            floor(a,b,t,min(n,n+w*sgn),max(n,n+w*sgn),'a5a8a7')
            front(b if up else a,a if up else b,t-h,t,n,'606970')
            fine=True
            floor(a,b,t+.01,min(n,n+.052*sgn),max(n,n+.052*sgn),silver)
            fine=False
        # Endpoint heights at the south end and the landing, not in
        # walking order. The return run reaches the deck at the south end.
        a1,b1=(deck,mid) if up else (ground,mid)
        for s in (a,b):
            if not up and s==b:
                continue  # shared cheek is on the taller run
            left,right=(toe,turn) if s==a else (turn,toe)
            lo,hi=(a1,b1) if s==a else (b1,a1)
            face('676e73',at(s,ground,left),at(s,lo+.18,left),at(s,hi+.18,right),at(s,ground,right))
        for s in ((.01,2.45) if up else (-2.45,)):
            beam(at(s,a1+1.06,toe),at(s,b1+1.06,turn),.078,iron)
            fine=True
            for y in (.47,.78):
                beam(at(s,a1+y,toe),at(s,b1+y,turn),.043,metal)
            for k in range(7):
                n=toe+(turn-toe)*k/6
                y=a1+(b1-a1)*k/6
                beam(at(s,y+.03,n),at(s,y+1.08,n),.064,iron)
            fine=False
    box(-2.5,2.5,-4,mid,-17.52,turn,stone,'netw')
    front(0,2.5,-3,deck-1.24,toe,'596370')
    fine=True
    for s in (.18,.6,1.04,1.48,1.92,2.36):
        front(s-.033,s+.033,ground,deck-1.24,toe+.036,'435061')
    beam(at(-.133,ground+1.06,toe),at(-.133,mid+1.06,turn),.065,metal)
    # Short returns into the stair wall secure the low inside handrail.
    for f in (0,.22,.44,.66,.83):
        y=ground+1.06+f*(mid-ground)
        n=toe+f*(turn-toe)
        beam(at(-.133,y,n),at(.012,y-.071,n),.038,iron)
    beam(at(-.133,mid+1.06,turn),at(.01,mid+1.06,turn),.05,metal)
    fine=False
    for a,b in (((-2.43,turn),(-2.43,-17.45)),((-2.43,-17.45),(2.43,-17.45)),
                ((2.43,-17.45),(2.43,turn))):
        for y in (1.06,.55):
            beam(at(a[0],mid+y,a[1]),at(b[0],mid+y,b[1]),.054,iron)
        beam(at(a[0],mid,a[1]),at(a[0],mid+1.06,a[1]),.062,iron)
    fine=True
    for j in range(3):
        y=ground+.3+j*.87
        side(-2.511,y,y+.111,-15,-17.25,lamp if j==2 else shadow)
    # Narrow side facing the return landing.
    side(3.59,1.1,5.23,turn,-16.5,iron)
    for y in (1.63,3.73):
        side(3.55,y,y+1.16,turn,-16.5,blue)
    side(3.52,5.11,5.18,turn,-16.5,lamp)
    fine=False


def crown():
    global fine
    # Keep the mapped folds, narrowing the south notch into the overhang
    # seen from the public square. Corner fillets follow quadratic arcs.
    O=[(-51.5,24.5,5.8),(1.5,-36.5,4.5),(46.5,-40,5.2),(11.8,40.1,8.3),(-6,21.5,5.2)]
    J=[(-18,12),(-1.5,-11.5),(16,-12.5),(7,16.5),(-4,13)]
    hi=[25,26.5,27.5,24.5,24.5]
    H=[20.5,23,25,19.7,18.05]
    B=[17.42,11.05,16.1,10.77,14.23]
    edges5=[(0,.16,.38,.56,.79,1),(0,.41,.63,1),
            (0,.05,.24,.366,.54,.74,.85,1),(0,.08,.35,.63,.88,1),(0,.2,.36,.43,.77,1)]
    K=[plan['glass'][i] for i in (0,1,2,4,9)]
    arcs=[]
    for i,(x,z,r) in enumerate(O):
        point=(x,z)
        a=along(point,O[i-1][:2],r)
        b=along(point,O[(i+1)%5][:2],r)
        arcs.append([mix(mix(a,point,k/6),mix(point,b,k/6),k/6) for k in range(7)])
    # Every span ends on a metal seam. Along the east wall the lower
    # hem jumps a storey ahead of the roof and exposes a high glass bay.
    A=[]
    for i in range(5):
        j=(i+1)%5
        for k,o in enumerate(arcs[i][:-1]):
            A.append((o,H[i],B[i],J[i],hi[i],K[i],i,None))
        for t in edges5[i][:-1]:
            h=H[i]*(1-t)+H[j]*t
            def step(a,b):
                return max(0,min(1,(t-a)/(b-a)))
            if i==2:
                h=25-5.3*step(.23,1)
            if i==0:
                low=17.42-6.37*step(.16,.56)
            elif i==1:
                low=11.05+5.05*step(.41,.63)
            elif i==2:
                low=16.1-5.33*step(.24,.366)
            elif i==3:
                low=10.77+3.46*t*t
            else:
                low=14.23+3.19*step(.36,.43)
            if i==2:
                glass=mix(K[2],plan['glass'][3],t/.05) if t<=.05 else mix(plan['glass'][3],K[3],(t-.05)/.95)
            elif i==3:
                glass=plan['glass'][4+edges5[i].index(t)]
            else:
                glass=mix(K[i],K[j],t)
            A.append((mix(arcs[i][-1],arcs[j][0],t),h,low,mix(J[i],J[j],t),
                      hi[i]*(1-t)+hi[j]*t,glass,i,t))
    for idx,(p,h,b,P,g,U,i,t) in enumerate(A):
        q,k,c,Q,f,W,_,_=A[(idx+1)%len(A)]
        L=math.dist(p,q)
        if math.dist(P,Q)<.001:
            face(chalk,v(p,h),v(P,g),v(q,k))
        else:
            face(('d8d9d3','e8e5db','e5e5df','d9dbd8','dedfda')[i],v(p,h),v(P,g),v(Q,f),v(q,k))
            face(iron,v(P,23.66),v(P,g),v(Q,f),v(Q,23.66))
        # The silver envelope leans out over the lower ribbon windows.
        a=along(p,U,.63)
        z=along(q,W,.63)
        face(tint('b6b9bc',3*sin(1.38*idx)),v(a,b),v(p,h),v(q,k),v(z,c))
        if math.dist(U,W)<.001:
            face('887c69',v(z,c),v(U,b),v(a,b))
        else:
            curtain(U,W,b,c,i,idx)
            face('91897e',v(z,c),v(W,c),v(U,b),v(a,b))
            if i==2:
                fine=True
                # Registered to the ruled soffit, including its sloping end.
                def spot(u,d):
                    return v(mix(mix(U,W,u),mix(a,z,u),d),b+(c-b)*u-.049)
                lamps=max(1,round(L/4.8))
                for r in range(lamps):
                    s=(r+.5)/lamps
                    w=.134/L
                    face(lamp,spot(s+w,.26),spot(s+w,.21),spot(s-w,.21),spot(s-w,.26))
                fine=False
        nx,nz=(q[1]-p[1])/L,(p[0]-q[0])/L
        def skin(u,y,d=.034):
            x,r=mix(mix(a,z,u),mix(p,q,u),y)
            return x+nx*d,(b+(c-b)*u)*(1-y)+(h+(k-h)*u)*y,r+nz*d
        def band(u,r,y,l,col):
            face(col,skin(u,y),skin(u,l),skin(r,l),skin(r,y))
        Hm=(h+k-b-c)*.5
        rows=max(2,round(Hm/1.41))
        fine=True
        for row in range(1,rows):
            band(0,1,row/rows-.017/Hm,row/rows+.017/Hm,'727881')
        cols=max(1,round(L/1.6))
        for j in range(cols):
            u=j/cols
            band(u,u+.042/L,0,1,'797e84')
        band(0,1,0,.099/Hm,'7a8088')
        band(0,1,1-.125/Hm,1,metal)
        if i in (0,1) and (t is None or i==0 and t<.18):
            fine=False
            continue
        for j in range(cols):
            u=(j+.5)/cols
            # Portholes do not follow a regular rectangular array. Vary
            # their diameter and density in waves on the panel grid.
            X,Z=mix(a,z,u)
            phase=.54*X-.28*Z
            for row in range(rows):
                signal=sin(.61*phase+.66*row)+.76*cos(.197*phase-.96*row)
                if signal < (-.025 if i>1 else 1.08):
                    continue
                size=.185+.13*(.5+.5*sin(4*phase+2*row))**2
                if signal>1.14:
                    size+=.108
                size=min(size,L/cols*.37,.37*(h-b+(k-c-h+b)*u)/rows)
                if size<.09:
                    continue
                n=10 if size>.285 else 8 if size>.18 else 6
                y=(row+.51)/rows
                fine=size<.352
                def ring(r,d):
                    return [skin(u+r*cos(-m*2*pi/n)/L,y+r*sin(-m*2*pi/n)/(h-b+(k-c-h+b)*u),d)
                            for m in range(n)]
                loop=ring(size,.071)
                for m in range(1,n-1):
                    face('1e303e' if size>.204 else '263640',loop[0],loop[m],loop[m+1])
                if size>.345:
                    fine=True
                    # Warm metal lip and a reflected crescent at the sill.
                    inner=ring(size*.81,.086)
                    for m in (1,2,3):
                        face('75828c' if m<2 else '8596a0',loop[m],loop[m+1],inner[m+1],inner[m])
        fine=False

    area(J,lambda x,z:23.67,'406582')
    for i,p in enumerate(J):
        j=(i+1)%5
        q=J[j]
        face(graphite,v(q,23.65),v(q,hi[j]),v(p,hi[i]),v(p,23.65))
        beam(v(p,min(27.32,hi[i]+.043)),v(q,min(27.32,hi[j]+.043)),.17,silver)
        beam(v(p,min(27.407,hi[i]+.073)),v(arcs[i][3],H[i]+.06),.08,silver)
    for i in range(-15,16,3):
        ends=sorted(z+(d-z)*(i-x)/(a-x) for (x,z),(a,d) in zip(J,J[1:]+J[:1]) if min(x,a)<=i<max(x,a))
        if len(ends)!=2:
            continue
        a,b=ends
        beam((i,23.92,a),(i,23.92,b),.087,metal)
        fine=True
        beam((i,24.31,a),(i,24.31,b),.065,stone)
        for m in range(0,5):
            beam((i,23.92+.39*(m%2),a+(b-a)*m/5),(i,24.31-.39*(m%2),a+(b-a)*(m+1)/5),.053,silver)
        fine=False


def curtain(p,q,a,b,j,idx):
    global fine
    # Alternating transoms, sloping returns and reflected bands of sky.
    # One opaque layer keeps the existing mobile draw cost.
    L=math.dist(p,q)
    def frame(u,y,d=0):
        x,z=mix(p,q,u)
        return x+(q[1]-p[1])*d/L,y,z-(q[0]-p[0])*d/L
    bays=max(1,round(L/(1.74 if j in (2,3) else 2.24)))
    for i in range(bays):
        u=i/bays
        r=(i+1)/bays
        h=a+(b-a)*u
        t=a+(b-a)*r
        face(tint('2b4562',6*cos(1.71*(idx+i))),frame(u,deck),frame(u,h),frame(r,t),frame(r,deck))
        fine=True
        if j in (2,3,4) and h-deck>2:
            y=deck+1.21+.35*sin(.585*i+idx)
            z=deck+1.21+.35*sin(.585*(i+1)+idx)
            face(tint('3c5d7b',8*sin(.91*i+idx)),frame(u,y,.025),frame(u,h-.26,.025),
                 frame(r,t-.26,.025),frame(r,z,.025))
        from_wall(frame,u,u+.119/L,deck,h,.068,'8494a3')
        from_wall(frame,u,u+.055/L,deck,h,.097,iron)
        fine=False
    for y in (deck+.27,deck+2.83,deck+5.92,deck+8.81):
        if y+.1<min(a,b):
            from_wall(frame,0,1,y,y+.113,.078,'243c55')
    if j==2 and idx%2:
        face(graphite,frame(0,a-.16,.038),frame(0,a,.038),frame(1,b,.038),frame(1,b-.16,.038))


def atrium():
    global fine
    glass=plan['glass']
    # The dark floor under the gallery and the white belt continue
    # around the rear. Leave the open terrace clear of that surface.
    area(glass,lambda x,z:deck-.016,'506474')
    for j,L,A in edges(glass):
        if j in (0,1,9):
            from_wall(A,0,L,deck-1.21,deck,.08,stone)
    for p,q in zip((0,1,2,9),(0,1,2,10)):
        a,b=glass[p],glass[(p+1)%10]
        c,d=plan['body'][q],plan['body'][(q+1)%11]
        face(shadow,v(b,deck-1.21),v(d,deck-1.21),v(c,deck-1.21),v(a,deck-1.21))
    # Two panes reached by the terrace.
    for center in (9.12,45.6):
        front(center-1.38,center+1.38,deck,deck+2.82,-4.448,iron)
        for k in (-1,1):
            a=center+k*.66
            front(a-.593,a+.593,deck+.075,deck+2.64,-4.417,pane)
            fine=True
            front(a-.59,a+.59,deck+1.1,deck+1.16,-4.39,metal)
            front(a-.49*k-.046,a-.49*k+.046,deck+.61,deck+1.43,-4.345,stone)
            fine=False


def landscape():
    global fine
    # Four young trees in the square, each inside a short dark seat curb.
    for i,(s,n) in enumerate(plan['planters']):
        box(s-.97,s+.97,ground,ground+.407,n-.77,n+.77,graphite,'nsewt')
        box(s-1,s+1,ground+.407,ground+.47,n-.8,n+.8,'92806d','nsewt')
        floor(s-.73,s+.73,ground+.484,n-.51,n+.51,'534f44')
        x,z=east(s,n)
        post(x,z,ground+.47,ground+2.88,.112,.065,'55463d',6)
        fine=True
        for k in (-1,1):
            post(*east(s+.66*k,n),ground+.44,ground+1.98,.048,.037,'584e40',4)
            beam(at(s+.63*k,ground+1.9,n),at(s,ground+2,n),.049,iron)
        fine=False
        for m in range(5):
            a=2.4*m+i
            p=at(s+.66*sin(a),ground+2.69+.26*m,n+.69*cos(a))
            if m<3:
                beam((x,ground+1.77,z),p,.06,'554c42')
            top=(p[0]+.13,p[1]+.57,p[2])
            base=(p[0],p[1]-.55,p[2]+.04)
            for k in range(5):
                r=.72-.14*sin(2*a)
                b,c=((p[0]+r*cos(a+j*2*pi/5),p[1]+.053*cos(j),p[2]+r*sin(a+j*2*pi/5)) for j in (k,k+1))
                face(('70894a','91a455','84984e')[(m+i+k)%3],top,c,b)
                face('536d40',base,b,c)
        fine=True
        front(s-.83,s+.83,ground+.311,ground+.346,n+.779,lamp)
        for k in (-1,1):
            side(s+k*.986,ground+.294,ground+.34,n-.54*k,n+.54*k,lamp)
        fine=False


pavement()
lobby()
terrace()
steps()
landscape()
atrium()
crown()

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
        raise ValueError('Seaqurium contains invalid faces')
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
