"""The old wire mill courtyard in Mangmi. Driven by gen-south11-details.

References: operator's space guide, images space6_img1 through space6_img4.
These show a stepped wooden stand, white gallery, long beds of grasses in
front of ochre paint with blue bases, exposed glass roof frames and a stage
rig. Counts, details, access grades and colours are model estimates.
"""
import random
import bpy
import json
import math
import sys
from mathutils import Vector

layout, output = sys.argv[sys.argv.index('--') + 1:]
with open(layout, encoding='utf8') as f:
    p = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
deck = p['level']
rng = random.Random(1963)
fine = False
faces, tags = [], []
sin, cos, pi = math.sin, math.cos, math.pi
frame = (0, 0, p['yaw'])
ivory, edge, white = 'e4e4de', 'babdb8', 'f2f2ee'
bronze, cedar, oak, lower = '544338', '944f33', 'b96d47', '4e372b'
stone, shade, slate, bed = 'b8b2a9', '7f817e', '474c50', '2b2d2d'
rail, steel, rubber = '666a68', 'b2b9bc', '22292d'
glass, sky, dusk, lamp = '385060', '688997', '223846', 'ffd49d'
ochre, ochre2, blue, iron = 'bd9d66', 'd1b278', '46657c', '353937'


def point(q):
    x, y, z = q
    a, b, yaw = frame
    return (a + cos(yaw)*x + sin(yaw)*z, -b + sin(yaw)*x - cos(yaw)*z, y)


def face(col, *pts):
    faces.append([point(q) for q in pts])
    tags.append((int(fine), col))


def front(a,b,y,t,z,col):
    face(col,(a,y,z),(a,t,z),(b,t,z),(b,y,z))


def floor(a,b,y,f,r,col):
    face(col,(a,y,f),(a,y,r),(b,y,r),(b,y,f))


def box(a,b,y,t,f,r,col,sides='nsewtb'):
    if 'n' in sides:
        front(a,b,y,t,f,col)
    if 's' in sides:
        front(b,a,y,t,r,col)
    if 'e' in sides:
        face(col,(b,y,f),(b,t,f),(b,t,r),(b,y,r))
    if 'w' in sides:
        face(col,(a,y,r),(a,t,r),(a,t,f),(a,y,f))
    if 't' in sides:
        floor(a,b,t,f,r,col)
    if 'b' in sides:
        floor(b,a,y,f,r,col)


def beam(a,b,w,h,col,sides=4):
    a, b = Vector(a),Vector(b)
    n = (b-a).normalized()
    u = n.cross(Vector((0,1,0) if abs(n.y)<.94 else (1,0,0))).normalized()
    v = n.cross(u)
    if sides == 4:
        ring = [u*(w*i*.5) + v*(h*j*.5) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    else:
        ring = [u*(w*.5*cos(2*pi*i/sides)) + v*(h*.5*sin(2*pi*i/sides)) for i in range(sides)]
    for x,z in zip(ring,ring[1:]+ring[:1]):
        face(col,a+x,a+z,b+z,b+x)


def light(a,b,y,z,d=.12):
    floor(b,a,y,z-d/2,z+d/2,lamp)


def flank(u,y,t,f,r,col):
    face(col,(u,y,f),(u,t,f),(u,t,r),(u,y,r))


def paving():
    global fine
    # The approach lies on four simple planes and disappears under the
    # ground at its outer edges. Walkers use these same equations.
    for poly,b,x,z in p['ramps']:
        face('b5ab96',*[(a,b+a*x+v*z,v) for a,v in reversed(poly)])
    for i in range(8):
        u=-4+17*i/8
        w=u+17/8
        for j in range(6):
            v=-47+26*j/6
            floor(u,w,deck,v,v+26/6,rng.choice(('c9b6a0','c5b29c','c9b599','c8b49c')))
    fine=True
    # End the paving joints before the raised timber starts, including the
    # small tolerance needed by the packed model's 1/256 m vertices.
    for i in range(2,7):
        u=-4+17*i/8
        floor(u,u+.019,deck+.017,-47,-23.09,'918579')
    for j in range(1,12):
        v=-47+26*j/12
        floor(-1.26,10.24,deck+.014,v,v+.017,'a49689')
    # A surviving strip of timber paving along the covered routes.
    for x in [-3.84,10.25]:
        for j in range(36):
            v=-46.98+j*.665
            floor(x,x+2.57,deck+.016,v,v+.648,'ae9477' if j%3 else 'aa9075')
    fine=False


def seating():
    global fine
    f,step,rise,last=p['front'],p['step'],p['rise'],p['last']
    for i in range(7):
        n=f-2*i*step
        h=deck+2*i*rise
        # Each broad seat has a darker undercut. Separate running treads
        # at the outer edges take the pedestrian past the seats.
        box(1.14,7.86,h,h+.22,n-.111,n-.071,'623f30','s')
        box(1.14,7.86,h+.214,h+2*rise,n-2*step,n,oak,'sewtb')
        fine=True
        for a in [1.43,3.51,5.49,7.57]:
            front(a+.079,a-.079,h,h+.219,n-.057,'704534')
        front(7.85,1.15,h+.274,h+.285,n+.013,'693b31')
        for j in range(1,4):
            v=n-2*j*step/4
            floor(1.14,7.86,h+2*rise+.013,v,v+.014,bronze)
        fine=False
    for a,b in p['aisles']:
        for j in range(14):
            n=f-j*step
            t=deck+(j+1)*rise
            front(b,a,t-rise,t,n,cedar)
            floor(a,b,t,n-step,n,'c17d55')
            fine=True
            floor(a,b,t+.014,n-.044,n-.017,'ecc995')
            if not j%2:
                front(b-.27,a+.27,t-.105,t-.073,n+.019,lamp)
            fine=False
    t=deck+14*rise
    floor(-.23,9.23,t,p['edge'],last,cedar)
    box(-.33,9.33,deck-.09,t+1.02,-47.07,-46.923,lower,'nsewt')
    for x in [-.269,9.269]:
        flank(x,deck-.055,t+1.03,-46.96,last,cedar)
        for d in [-.051,.051]:
            face(cedar,(x+d,deck-.06,last),(x+d,t+1.03,last),
                 (x+d,deck+1.06,f),(x+d,deck-.06,f))
        beam((x,deck+1.051,f),(x,t+1.035,last),.128,.101,oak)
        box(x-.06,x+.06,deck,deck+1.06,f-.045,f,cedar,'st')
    for j in range(8):
        y=deck+j*.415
        front(-.324,9.324,y,y+.381,-47.092,'997563' if j%3 else '795a48')
    # Open white gallery behind the seating. Keep the side walks clear.
    box(-4,13,4.86,5.39,-50.2,-47.59,white,'nstb')
    box(-4,13,6.61,6.86,-50.29,-47.47,ivory,'nstb')
    front(13,-4,5.36,6.55,-50.137,'425063')
    for j in range(6):
        u=-4+j*3.4
        box(u-.11,u+.11,5.28,6.68,-47.83,-47.6,ivory,'sew')
    fine=True
    for j in range(42):
        u=-4+j*17/42
        front(u+.039,u,5.31,6.47,-47.482,steel)
    front(13,-4,6.46,6.54,-47.455,rail)
    for i in range(5):
        u=-3.66+3.4*i
        light(u,u+2.32,4.833,-48.19,.168)
    fine=False


def weathering(x,z,w,h,axis,base):
    # Independent islands of chipped paint. All colours are original swatches.
    # Coordinates are seeded so authoring and repeats have identical output.
    for i in range(7):
        a=w*rng.uniform(-.45,.29)
        u=min(.087,w*.171)*rng.uniform(.3,1.3)
        y=base+h*rng.uniform(.065,.9)
        t=y+rng.uniform(.079,.229)
        pts=[(a,y),(a+u*.55,t),(a+u,t-.068),(a+u*.72,y-.014)]
        face(rng.choice(('80695a','918776','dec184','aca598')),
             *((x,y,z+v) if axis else (x+v,y,z)for v,y in pts))


def planting(x,z0,z1,k):
    global fine
    # A pale curb contains the herbs. The occupied part of the bench is
    # on the court side, and the seats stop at each crossing.
    y=deck
    box(x-.394,x+.394,y,y+.393,z0,z1,'bebeb3','nsewt')
    box(x-.33,x+.33,y+.391,y+.425,z0+.076,z1-.076,bed,'t')
    seat=x+k*.354
    box(seat-.085,seat+.085,y+.294,y+.482,z0+.176,z1-.176,cedar,'newst')
    fine=True
    flank(seat+k*.107,y+.374,y+.397,z0+.207,z1-.207,lower)
    flank(seat+k*.105,y+.431,y+.463,z0+.207,z1-.207,oak)
    for i in range(37):
        z=z0+.146+(z1-z0-.232)*(i+rng.random()*.52)/37
        u=x+rng.uniform(-.223,.223)
        ht=rng.uniform(.44,.87)
        for v in [-1,1]:
            col=rng.choice(('6e854a','536637','796f3b','849349','617442'))
            face(col,(u-.126,y+.421,z-.083*v),(u+.126,y+.421,z+.083*v),
                 (u+v*rng.uniform(.091,.25),y+.42+ht,z+.123))
        if i%3==0:
            face('9e9950',(u-.118,y+.423,z),(u+.079,y+.423,z-.048),
                 (u+rng.uniform(-.15,.14),y+.51+ht,z+.266))
    fine=False


def passage(k,x):
    global fine
    wall=-4 if k>0 else 13
    def X(d):
        return wall+k*d
    def side(d,y,t,a,b,col):
        flank(X(d),y,t,a,b,col)
    # Metal backing is deliberately dark at the joint between the old brick
    # and the glazed bays. Recess individual leaves behind the painted uprights.
    side(0,-4,6.41,-50,-21,'363b38')
    side(.07,4.25,5.65,-50,-21,'b1a27e')
    side(.09,5.68,6.62,-50,-21,'c9ced0')
    side(.16,6.59,6.74,-50,-21,'525960')
    breaks=[-49.99,-47.45,-44.87,-42.13,-40.66,-38.1,
            -35.32,-32.1,-29.34,-26.59,-23.71,-21.17]
    for i,(a,b) in enumerate(zip(breaks,breaks[1:])):
        y=deck if i>0 else -.12
        door=i in [1,4,7,9]
        side(.045,y,1.36,a+.057,b-.048,'2c4146')
        pane='435961' if door else ('5f7171' if i%2 else '4b616c')
        side(.045,1.36,2.22,a+.057,b-.048,pane)
        side(.045,2.22,3.25,a+.057,b-.048,pane)
        side(.045,3.32,4.19,a+.061,b-.04,'748b8f')
        side(.134,3.23,3.34,a,b,slate)
        fine=True
        side(.138,y,4.26,a,a+.082,steel)
        if door:
            mid=(a+b)*.5
            side(.16,y,3.27,mid-.032,mid+.032,steel)
            side(.112,y,y+.12,a,b,steel)
        # Oblique broken reflections separate panels from the canopy glass.
        face('74898d',(X(.074),2.68,a+.159),(X(.074),2.87,a+.159),
             (X(.074),2.34,b-.135),(X(.074),2.19,b-.135))
        side(.164,1.26,1.302,a+.083,b-.073,'9faca9')
        side(.167,4.17,4.26,a,b,iron)
        if door:
            for v in [mid-.161,mid+.161]:
                beam((X(.223),1.29,v),(X(.223),2.01,v),.051,.058,ivory)
        for t in [.46,1.27,2.21]:
            side(.126,5.667,6.582,a+t,a+t+.035,'929897')
        fine=False

    # Linear uplight at the exposed high edge. A visible warm spot below
    # every second beam lights the plaster and old paint.
    side(.126,6.41,6.479,-49.74,-21.38,lamp)
    # The deep fascia is supported by weathered original concrete columns
    # beside the planted benches. Blue protects the base of each pier.
    b0=x-.175
    box(b0,x+.175,3.981,4.359,-49.72,-21.47,'c9b68a','nsewb')
    box(x-.202,x+.202,4.326,4.422,-49.77,-21.34,'636e74','newst')
    for index,(a,b) in enumerate(p['runs']):
        planting(x,a,b,k)
        for z in (a+.26,b-.26):
            box(x-.177,x+.177,deck+.36,3.987,z-.2,z+.2,ochre2 if index%2 else ochre,'nsew')
            box(x-.186,x+.186,deck+.31,1.61,z-.21,z+.21,blue,'nsew')
            fine=True
            weathering(x+k*.195,z,.37,2.18,True,1.57)
            weathering(x,z+.222,.33,2.08,False,1.56)
            face('858177',(x+k*.199,1.325,z-.02),(x+k*.199,1.614,z-.19),
                 (x+k*.199,1.685,z+.12),(x+k*.199,1.393,z+.08))
            face('554d38',(x+k*.201,1.235,z-.154),(x+k*.201,1.584,z-.023),
                 (x+k*.201,1.858,z-.043))
            flank(x+k*.193,3.54,3.952,z-.068,z+.068,lamp)
            box(x-.243,x+.243,3.884,3.984,z-.262,z+.262,'7f6843','nsewb')
            light(x-.207,x+.207,3.858,z,.395)
            fine=False
    # Alternate narrow open skylights with opaque blue-grey reflections.
    # The facade material stays single-pass and requires no transparent sort.
    inner=X(.022)
    for i in range(11):
        a=-49.68+i*2.563
        d=a+2.563
        face('91a8ac' if i%2 else '829aa3',
             (inner,5.5,a),(x,4.4,a),(x,4.4,d-.77),(inner,5.5,d-.77))
        beam((inner,5.512,a),(x,4.391,a),.114,.158,'8f9692')
        fine=True
        beam((inner,5.41,a+.041),(x,4.28,a+.041),.062,.082,slate)
        beam((inner,5.538,d-.774),(x,4.43,d-.774),.058,.064,edge)
        if i%2==1:
            light(min(x,X(.45))+.37,max(x,X(.45))-.37,4.46,d-.761,.147)
            beam((X(.78),4.51,d-.768),(X(.78),5.24,d-.768),.039,.04,rail)
        fine=False
    beam((inner,5.512,-21.471),(x,4.391,-21.471),.116,.166,'959e9e')
    beam((X(1.43),4.96,-49.66),(X(1.43),4.96,-21.41),.081,.076,slate)


def stage():
    global fine
    t=deck+.147
    box(-3.89,12.89,deck,t,-23.08,-20.994,cedar,'nt')
    # Wide, slightly recessed shutter in the centre. At the sides the
    # translucent end wall sits behind the stage's transverse truss.
    front(-4.06,13.04,-2,5.73,-21.044,'372b27')
    for i in range(8):
        x=-3.94+2.118*i
        if i in (0,1,6,7):
            front(x+.083,x+2.034,t,1.99,-21.092,'405660' if i>1 else '34445d')
            front(x+.083,x+2.034,1.99,3.29,-21.092,'405660' if i>1 else '34445d')
            front(x+.083,x+2.034,3.37,4.16,-21.09,'616e79')
            front(x+.93,x+1.02,t,3.326,-21.135,steel)
            front(x+1.23,x+1.277,1.52,2.115,-21.16,edge)
        else:
            front(x+.012,x+2.113,t,4.16,-21.087,('4c392c','533d31')[i%2])
    # Blue mesh gable retained behind pale translucent ribs.
    face('7b98ae',(-4.36,5.57,-22.4),(4.6,9.194,-22.4),(13.37,5.57,-22.4))
    front(-4.34,13.34,4.99,5.582,-22.403,'7c8e98')
    beam((-4.32,5.61,-22.478),(4.6,9.17,-22.478),.132,.24,ivory)
    beam((4.6,9.17,-22.478),(13.35,5.64,-22.478),.132,.24,ivory)
    beam((4.6,5.591,-22.59),(4.6,9.105,-22.59),.165,.164,white)
    box(-4.4,13.4,5.516,5.735,-22.689,-22.318,ivory,'ntb')
    box(-4.21,13.24,4.76,5.051,-22.7,-21.016,'b2b6ae','nb')
    # A line of small hanging cans. Barrels and glints only resolve nearby.
    box(-2.31,11.3,4.649,4.8,-22.944,-22.786,iron,'ntb')
    fine=True
    for i in range(9):
        x=-1.25+i*1.433
        box(x-.133,x+.133,4.241,4.689,-23.053,-22.804,rubber,'nsew')
        light(x-.116,x+.116,4.227,-22.935,.214)
    for i in range(44):
        x=-4.17+i*.397
        y=9.1-abs(x-4.6)*.4
        front(x,x+.028,5.628,y,-22.431,'b2c4c7')
    for j in (0,1):
        x=4.6 if not j else -4.107
        beam((x,5.724,-22.493),(x+4.216,7.27,-22.493),.087,.128,steel)
        beam((x+4.216,7.27,-22.493),(x+8.32,5.724,-22.493),.087,.128,steel)
    for i in range(30):
        x=.337+i*.28
        front(x,x+.023,t+.025,4.15,-21.12,'322a28')
    for n in range(9):
        x=-1.25+n*1.433
        beam((x,4.48,-22.991),(x,4.253,-23.176),.28,.28,iron,7)
        front(x-.093,x+.092,4.222,4.304,-23.214,'fdd5aa')
    for i in range(12):
        z=-22.75
        a=-3.86+1.41*i
        beam((a,4.59,z),(a+.705,5.03,z),.049,.053,steel)
        beam((a+.705,5.03,z),(a+1.41,4.59,z),.049,.053,steel)
    beam((-3.92,4.59,-22.75),(13.06,4.59,-22.75),.071,.07,iron)
    for j in range(12):
        x=-3.678+1.359*j
        floor(x,x+.02,t+.013,-23.076,-21.21,'764132')
    fine=False


def footbridge():
    global fine
    for x,z in p['piers']:
        # A twin pier straddles the walking direction. Keep the solid foot
        # as narrow as the collision rectangle on the passage below.
        base=min(deck-.001,deck+p['grade']*(z-p['edge'])-p['side']*max(0,x-13,-4-x))
        top=max(base+.061,-2.61)
        box(x-.216,x+.216,-5.52,top,z-1,z+1,'9f9f97','nsewt')
        for v in (z-.795,z+.795):
            box(x-.146,x+.146,top-.014,9.44,v-.143,v+.143,white,'nsew')
            fine=True
            box(x-.177,x+.177,top,top+.573,v-.177,v+.177,edge,'nsewt')
            beam((x,8.46,v),(x+.71,9.39,v),.097,.115,ivory)
            beam((x,8.46,v),(x-.71,9.39,v),.097,.115,ivory)
            fine=False
        box(x-.2,x+.2,9.067,9.355,z-1.1,z+1.1,white,'nsewb')
    # Industrial perforated lift frame. Darker staggered glazing and a
    # door at the bottom anchor the gallery to the public lane.
    for a,b,f,r in [(-7.8,-3.8,-61,-51),(34,39,-59,-50.6)]:
        box(a+.112,b-.112,-5.53,12.91,f+.11,r-.11,'455761','nsewt')
        fine=True
        for j in range(5):
            y=-2.02+2.81*j
            for x in [a-.03,b+.03]:
                flank(x,y,y+2.65,f+.23,r-.23,('8a959a','637681')[j%2])
                flank(x+.017,y+.076,y+.263,f+.26,r-.26,edge)
        for z in [f-.046,r+.046]:
            for j in range(4):
                y=1.42+j*2.91
                front(a+.29,b-.29,y,y+2.791,z,'6c7f86' if j%2 else '89999d')
                front(a+.25,b-.25,y,y+.081,z-.017,white)
        front(a+.76,b-.76,-1.98,2.82,f-.089,rail)
        front(a+1.11,b-1.11,-1.814,2.55,f-.112,edge)
        front((a+b)*.5-.041,(a+b)*.5+.041,-1.79,2.53,f-.129,slate)
        light(a+.726,b-.726,2.89,f-.24,.172)
        fine=False
    # White bridge ribs and lintels facing the square in the same rhythm
    # as the photo. The original high walking span is kept above them.
    for x in (-3.92,12.92):
        box(x-.149,x+.149,-2.08,9.43,-49.99,-49.71,white,'nsew')
    box(-3.92,12.92,9,9.27,-50,-49.55,white,'nseb')
    fine=True
    for x in (-3.55,12.55):
        for y in (4.785,6.646,8.984):
            beam((x,y,-49.82),(x,y,-54.53),.151,.214,edge)
    for i in range(8):
        x=-3.48+i*2.287
        face('555d5c',(x,6.83,-49.99),(x,8.967,-49.99),
             (x+2.26,8.967,-49.99),(x+2.26,6.83,-49.99))
        front(x+.031,x+2.223,6.97,8.83,-49.915,'6a7b81')
        box(x-.053,x+.053,6.792,9.072,-49.914,-49.796,white,'sew')
        front(x+.05,x+2.2,8.43,8.49,-49.84,edge)
    fine=False


def passage_fronts():
    global fine
    # A strip of patchwork ceramic tile under the old mill's roof lights.
    # Keep the loading doors free and do not add storefront text or logos.
    fine=True
    for a,b,h in [(-34.5,-31,2.9),(-13.5,-9.5,3),(17,24,3.2)]:
        y=deck-p['grade']*3-p['side']*max(0,a-13,-4-b)
        box(a-.21,a+.026,-4.5,h,-50.2,-50.04,steel,'new')
        box(b-.026,b+.21,-4.5,h,-50.2,-50.04,steel,'new')
        light(a+.26,b-.26,h-.042,-50.764,.158)
        for i in range(4):
            u=a+.056+i*(b-a)/4
            front(u,u+(b-a)/4-.126,h-.914,h-.233,-50.152,'56717f')
        for i in range(16):
            u=a+.025+i*(b-a)/16
            front(u,u+.019,y-.28,h-.987,-50.15,'453833')
        front(a,b,h-.952,h-.91,-50.154,edge)
    for a,b in ((-38.95,-34.78),(-30.83,-13.71),(-9.28,-4.03),(13.08,16.79),(24.21,30.36)):
        for j in range(int((b-a)/.74)):
            u=a+j*.74+.022
            front(u,u+.024,-1.89,5.995,-50.076,'a59f94')
        for j in range(8):
            u=rng.uniform(a,b-.54)
            y=rng.uniform(.79,5.819)
            face(rng.choice(('aca7a0','c9c3b5','b5b19c')),
                 (u,y,-50.066),(u+.038,y+.24,-50.066),
                 (u+.39,y+.251,-50.066),(u+.443,y-.034,-50.066))
    fine=False
    # The north wing meets a steeper hillside. Its full-height industrial
    # openings remain legible in both reliefs. Avoid extra commercial signs.
    for a,b in ((-31.1,-28.1),(-20.6,-15.1)):
        front(b,a,3.4,5.95,-69.865,'65808a')
        front(b+.17,a-.17,5.89,6.06,-69.52,'438ab8')
        box(a-.19,b+.19,5.81,5.97,-70.02,-69.47,steel,'stbew')
        fine=True
        for j in range(5):
            x=a+j*(b-a)/4
            front(x+.039,x-.039,3.45,5.913,-69.808,rail)
        front(b,a,5.092,5.18,-69.802,edge)
        light(a+.16,b-.16,5.793,-69.72,.14)
        for j in range(21):
            x=a+.065+(b-a-.22)*j/21
            front(x+.042,x,-4.2,3.42,-69.858,'4d413b')
        fine=False


paving()
seating()
for k,x in zip((1,-1),p['columns']):
    passage(k,x)
stage()
footbridge()
passage_fronts()


# Build two editable meshes in Blender, evaluate normals there, then pass the
# authored polygons to the project's quantizer. No Blender material or image
# is exported. Positions convert from Blender Z-up to the game's Y-up metres.
result = []
for lod, title in enumerate(('Square and access', 'Mill finishes')):
    group=[(f,col) for f,(n,col) in zip(faces,tags) if n==lod]
    vertices, indices = [], []
    for f,_ in group:
        start=len(vertices)
        vertices.extend(f)
        indices.append(tuple(range(start,len(vertices))))
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],indices)
    if mesh.validate():
        raise ValueError('Courtyard contains invalid faces')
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
        if polygon.area<.000015:
            raise ValueError(('Degenerate polygon',title,polygon.index))
        colour='#'+mesh.materials[polygon.material_index].name[:6]
        result.append([lod,colour,at(polygon.normal),[at(mesh.vertices[k].co) for k in polygon.vertices]])

with open(output,'w',encoding='utf8') as f:
    json.dump(result,f,separators=(',',':'))
