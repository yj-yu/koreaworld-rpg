"""West entrance of Busan Museum, attached to the existing two-hall shell.

Run with node scripts/gen-r7-busan-ulsan-details.mjs busan-museum.
Reference links in scripts/lib/r7-busan-ulsan/busan-museum.mjs. The stairs,
garden, lattice and underside use proportions estimated from the photographs.
Metres, y up, v facing out of the entrance, u to the viewer's right.
"""
import json
from math import cos, sin, pi, tau
from pathlib import Path
import sys

import bpy

source, output = sys.argv[sys.argv.index("--") + 1:]
g = json.loads(Path(source).read_text())
west, east = g["west"], g["east"]
floor, base = g["floor"], g["base"]
first, landing, last, toe = g["steps"]
half, outside, centre = g["half"], g["outside"], g["centre"]
upper, lower = g["upper"], g["lower"]
rise = (floor-base)/(upper+lower)
mid = base + rise*lower
vertices, faces, colours = [], [], []

ivory, white, edge = 0xEBE9DA, 0xDDDCD6, 0xC3BFB4
matte, bronze, stone = 0x39372F, 0x5D4A38, 0xB4AB9D
warm = 0xFFE3A6
iron, dark = 0x242831, 0x322F2D
glass = [0x234450, 0x355561, 0x294B5C, 0x425B67, 0x264B5B]

def local(frame, x, y, z):
    u, v, a = frame
    return (u + x*cos(a) + z*sin(a), y, v - x*sin(a) + z*cos(a))


def face(col, poly, fine=False):
    faces.append(tuple(range(len(vertices), len(vertices)+len(poly))))
    vertices.extend((x, -z, y) for x, y, z in poly)
    colours.append((int(fine), col))


def panel(frame, col, corners, fine=False):
    face(col, [local(frame, *p) for p in corners], fine)


def wall(frame, col, left, right, base, top, z, fine=False):
    panel(frame, col, [(left, base, z), (right, base, z), (right, top, z), (left, top, z)], fine)


def slab(frame, col, left, right, back, front, y, fine=False):
    panel(frame, col, [(left, y, back), (left, y, front), (right, y, front), (right, y, back)], fine)


def box(frame, col, a, b, h, k, r, t, fine=False, omit=""):
    bottom = [(a, h, r), (a, h, t), (b, h, t), (b, h, r)]
    lid = [(x, k, z) for x, y, z in bottom]
    if "u" not in omit:
        panel(frame, col, lid, fine)
    if "d" not in omit:
        panel(frame, col, bottom[::-1], fine)
    for j, edge in enumerate("lfrb"):
        if edge not in omit:
            i = (j+1) % 4
            panel(frame, col, [bottom[j], bottom[i], lid[i], lid[j]], fine)



def wedge(col, left, right, near, far, a, b, fine=False):
    """Stone cheeks with two sloped long sides."""
    p = [(left,a,near),(left,b,far),(right,b,far),(right,a,near)]
    panel(west,col,p,fine)
    for i,j in ((0,1),(1,2),(2,3)):
        panel(west,col,[(p[i][0],base,p[i][2]),(p[j][0],base,p[j][2]),p[j],p[i]],fine)


def hedge(x,y,z,r,h,depth,seed,green=True):
    """Low clipped shrubs, also used for the small planted stair trays."""
    n = 7 if green else 5
    rings = []
    for k,(height,radius) in enumerate(((0,.66),(.46,1),(.86,.7))):
        rings.append([(x+radius*r*cos(t*tau/n+.41*k+seed),
                       y+h*(height+.042*cos(t*k+seed)),
                       z-radius*depth*sin(t*tau/n+.41*k+seed)) for t in range(n)])
    tones = (0x364A25,0x607139,0x86934A) if green else (0x394F26,0x758237,0x829040)
    for i in range(n):
        j = (i+1)%n
        for k in range(2):
            panel(west,tones[k], [rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]], True)
    panel(west,tones[2],rings[-1],True)


def garden_light(x):
    # Paired stone lanterns visible from the forecourt. Chamfered stem,
    # projecting cap, recessed square aperture and a small carved finial.
    z = 26.75
    def taper(h0,r0,h1,r1,col,fine=False,n=4):
        a = [(cos((j+.5)*tau/n), -sin((j+.5)*tau/n)) for j in range(n)]
        top = [(x+r1*u,h1,z+r1*v) for u,v in a]
        for i,(u,v) in enumerate(a):
            j=(i+1)%n
            panel(west,col,[(x+r0*u,h0,z+r0*v),(x+r0*a[j][0],h0,z+r0*a[j][1]),top[j],top[i]],fine)
        if h1>2.67:
            panel(west,col,top,fine)
    taper(.14,.68,.36,.65,stone)
    taper(.36,.65,.53,.28,0xC3B9A1)
    taper(.53,.28,1.47,.31,0xAA9C81)
    taper(1.47,.31,1.64,.56,0xC8BCA1)
    taper(1.64,.56,1.74,.48,0xBAAC8D)
    taper(1.74,.48,1.79,.38,0xD5C9AF)
    taper(1.79,.38,2.19,.37,0xB3A788)
    for s in [-1,1]:
        wall(west,matte,x-.104,x+.104,1.785,2.123,z+s*.274)
        wall(west,warm,x-.078,x+.078,1.812,2.095,z+s*.287,True)
        panel(west,matte,[(x+s*.271,y,z+v) for y,v in ((1.79,-.1),(1.79,.1),(2.12,.1),(2.12,-.1))],True)
    taper(2.19,.39,2.246,.759,0x978A70)
    taper(2.246,.78,2.334,.78,0xB9A985)
    taper(2.334,.78,2.584,.158,0xDBCAAA)
    taper(2.584,.158,2.74,.096,stone)


def garden():
    a,b,c,d=g["apron"]
    # Grass joints frame rough square setts along the main approach.
    box(west,0xB6AD9D,a,b,-.18,base-.013,c,d,omit="d")
    slab(west,0x81815A,-6.64,6.64,toe,d,base)
    n,m=15,17
    for j in range(m):
        back=toe+j*(d-toe)/m
        for i in range(n):
            x=(i-n/2)*13.28/n
            tone=(0xC0BAAC,0xC9C3B4,0xB6B0A2,0xC7BFAC)[(i*j+5*i+3*j)%4]
            slab(west,tone,x+.045,x+13.28/n-.045,back+.042,back+(d-toe)/m-.042,base+.012,True)
    for s in (-1,1):
        l,r=sorted((s*6.64,s*11.64))
        for j in range(10):
            v=toe+.08+j*1.554
            slab(west,0x938572,l,r,v,v+.026,base+.002,True)
        slab(west,stone,l,r,d-.146,d,base+.001,True)
        for u in (7.714,9.322,11.1):
            slab(west,0x9A8C7B,s*u-.017,s*u+.017,toe,d,base+.011,True)
        x0,x1=sorted((s*outside,s*11.65))
        box(west,0xAEA796,x0,x1,base-.025,.178,c,toe,omit="db")
        slab(west,0x727A3C,x0+.09,x1-.09,c+.065,toe-.1,.196)
        garden_light(s*g["lamps"])
        for i,(u,v,r,h) in enumerate(((8.4,23.6,1.24,1.56),(8.21,25.5,.95,1.08),
                                      (10.55,24.12,1.02,1.61),(11.03,28.1,.52,.48),
                                      (7.72,28.06,.5,.64))):
            hedge(s*u,.174,v,r,h,r*.94,i+s*.31)


def stair():
    # Model the two flights and level intermediate landing. Perforations
    # are real voids in the pale cheek walls, not a pattern on a plane.
    for a,b,n,y in ((first,landing,upper,floor),(landing,last,1,mid),
                    (last,toe,lower,mid)):
        pitch=(b-a)/n
        h=y-(n*rise if n>1 else 0)
        for i in range(n):
            back=a+i*pitch
            front=back+pitch
            tread=y-i*rise
            slab(west,0xCCC4B7,-half,half,back,front,tread)
            if n>1:
                wall(west,0xA2998B,-half,half,tread-rise,tread,front)
                wall(west,0xDFD9C8,-half,half,tread-.033,tread,front+.011,True)
                slab(west,0x827863,-half,half,front-.069,front-.031,tread+.008,True)
            # A stepped centre of shallow stone trays and seasonal plants.
            box(west,0xAD9E87,-centre,centre,tread,tread+.115,back,front,omit="db")
            slab(west,0x605B36,-centre+.045,centre-.045,back+.038,front-.032,tread+.125,True)
            wall(west,0xE4CEB1,-centre,centre,tread+.079,tread+.116,front+.011,True)
            if n>1:
                hedge(0,tread+.127,back+pitch*.51,.772,.15,.146,i,False)
                # Three little flowering heads lean out from each trough.
                for j in range(3):
                    x=.429*(j-1)+.091*sin(7*i+j)
                    h=tread+.302+.05*sin(3*i-4*j)
                    col=(0xBD4557,0xE5AA4D,0xC94E58,0xCC7563,0xE7C9A8)[(j+3*i)%5]
                    ring=[(x+.106*cos(a*pi/2+.34*i),h+.024*cos(a*pi),
                           front-.115+.091*sin(a*pi/2+.34*i)) for a in range(4)]
                    for k in range(4):
                        panel(west,col,[(x,tread+.176,front-.112),ring[k],ring[(k+1)%4]],True)
                    panel(west,0xE2C383,ring,True)
            else:
                hedge(0,tread+.125,back+pitch*.49,.766,.275,.444,4,True)
        for s in (-1,1):
            l,r=sorted((s*half,s*outside))
            wedge(white,l,r,a,b,y+.19,h+.19)
            cap=[(l,y+1.02,a),(l,h+1.02,b),(r,h+1.02,b),(r,y+1.02,a)]
            panel(west,ivory,cap)
            for j in range(4):
                if (j==1 and b!=toe) or (j==3 and a!=first):
                    continue
                p,q=cap[j],cap[(j+1)%4]
                panel(west,white,[(p[0],p[1]-.17,p[2]),(q[0],q[1]-.17,q[2]),q,p])
            panel(west,edge,[(x,z-.17,v) for x,z,v in cap[::-1]],True)
            bars=n if n>1 else 3
            for i in range(bars+1):
                f=i/bars
                u=y+(h-y)*f
                v=a+(b-a)*f
                box(west,white,l,r,u+.13,u+.91,max(v-.077,a),min(v+.077,b),True,
                    "ud"+("b" if i==0 and a!=first else "f" if i==bars and b!=toe else ""))
        for x in (-4.42,-2.42,2.42,4.42):
            for j in range(n):
                slab(west,0x988F83,x-.013,x+.013,a+j*pitch,a+(j+1)*pitch,y-j*rise+.009,True)

def porch():
    z, cap, top = g["gate"],g["canopy"],g["soffit"]
    # The white cantilever meets the original dark timber name board.
    box(west,white,-6.3,6.3,top,6.5,17.82,cap,omit="b")
    box(west,edge,-6.16,6.16,top-.105,top,17.8,cap-.136,omit="ub")
    wall(west,0x9E9A8D,-6.3,6.3,top+.058,top+.124,cap+.014,True)
    wall(west,ivory,-6.3,6.3,6.45,6.50,cap+.015,True)
    for x in (-5.42,-3.4,-1,1,3.4,5.42):
        for v in (18.79,21.18):
            slab(west,0x605E53,x-.195,x+.195,v-.195,v+.195,top-.119,True)
            slab(west,warm,x-.124,x+.124,v-.124,v+.124,top-.129,True)
    for x in (-6.04, -2.35, 2.35, 6.04):
        box(west,0xBCB7A9,x-.242,x+.242,floor,top,17.75,z+.045,omit="bdu")
        for y in (3.3,4.55,5.25):
            wall(west,0x817970,x-.242,x+.242,y,y+.022,z+.061,True)
    # Recessed three-bay entrance. Glass leaves, brushed metal channels,
    # slim pull handles, frosted band, transoms and threshold grates.
    for n,(x,r) in enumerate(((-4.2,1.67),(0,2.14),(4.2,1.67))):
        pitch=2*r/4
        for j in range(4):
            a=x-r+j*pitch
            b=a+pitch
            v=z if j in (1,2) else z-.085
            wall(west,glass[(j+2*n)%5],a,b,floor,4.91,v)
            wall(west,glass[(j+3)%5],a,b,4.91,top,z-.092)
            wall(west,0xD4D1BD,a,b,3.78,3.834,v+.018,True)
            wall(west,0x4F6C77,a,b,4.59,4.84,v+.015,True)
            for y,q in ((2.6,2.7),(4.88,4.98),(5.27,5.32)):
                wall(west,edge,a,b,y,q,z+.042)
            if j in (1,2):
                u=x+(-.132 if j==1 else .132)
                box(west,0xD6C9A5,u-.025,u+.025,3.43,4.098,v+.076,v+.127,True,"b")
                for y in (3.47,4.04):
                    box(west,bronze,u-.022,u+.022,y,y+.027,v,v+.076,True,"bf")
        for i in range(5):
            u=x-r+i*pitch
            box(west,0xB8B6A9,u-.031,u+.031,floor,top,z-.104,z+.062,omit="udb")
            wall(west,0x655D54,u+.006,u+.025,floor,top,z+.071,True)
        slab(west,matte,x-r+.12,x+r-.12,z+.138,z+.718,floor+.009)
        for j in range(7):
            v=z+.17+j*.081
            slab(west,0x6A6A63,x-r+.124,x+r-.124,v,v+.026,floor+.021,True)
    for j in range(10):
        u=-6.3+1.4*j
        slab(west,0x958F83,u-.012,u+.012,z+.79,first,floor+.011,True)
    for j in range(4):
        v=z+.822+j*.896
        slab(west,0x938E7F,-6.34,6.34,v,v+.022,floor+.018,True)


def facade():
    # The stone window screens sit INSIDE the reveal, flanked by strips
    # of cool glass. Projecting black rectilinear grilles cross the piers.
    for j in range(-4,5):
        x=j*33.6/9
        y=6.46 if abs(j)<=1 else 3.26
        head=9.895
        p=[(x+u,z,17.894) for u,z in ((-1.47,y),(1.47,y),(1.47,head),
                  (.764,head+.15),(0,head+.196),(-.764,head+.15),(-1.47,head))]
        panel(west,glass[(j+1)%5],p)
        for k in range(1,len(p)):
            a,b=p[k],p[(k+1)%len(p)]
            panel(west,0x272421,[a,b,(b[0],b[1],17.982),(a[0],a[1],17.982)],True)
        box(west,0xBDB29F,x-.835,x+.835,y,9.996,17.87,18.003,omit="b")
        for q in (4.3,5.44,6.28,7.14,7.45,7.76,8.07,8.82,9.24,9.66):
            if q<y:continue
            wall(west,0x8F806D,x-.803,x+.803,q,q+.024,18.016,True)
        for q in (5.4,8.75):
            if q>y:
                wall(west,iron,x-1.47,x+1.47,q,q+.116,18.025)
        for q in (4.715,7.672):
            if q>y:
                wall(west,0x7C654D,x-.158,x+.158,q-.155,q+.155,18.032,True)
                wall(west,dark,x-.133,x+.133,q-.134,q+.133,18.045,True)
        for sign in (-1,1):
            u=x+sign*.819
            wall(west,iron,u-.04,u+.04,y,9.996,18.032,True)
            if abs(j)<=1:continue
            for i in range(3):
                r=.909-.246*i
                a,b=sorted((x+sign*.054,x+sign*r))
                for d in (-1,1):
                    q=6.31+d*(.866-.229*i)
                    wall(west,iron,a,b,q-.022,q+.022,18.288,True)
                u=x+sign*r
                wall(west,iron,u-.019,u+.019,5.465+.229*i,7.155-.229*i,18.296,True)
        if abs(j)>1:
            for q in (5.37,6.31,7.25):
                wall(west,iron,x-1.88,x+1.88,q-.032,q+.032,18.274,True)
            for u in (x-1.75,x,x+1.75):
                wall(west,iron,u-.041,u+.041,5.33,7.31,18.314,True)
    for j in range(10):
        u=(2*j-9)*20.4/9
        # Column tops disappear into dark pockets under the overhang.
        slab(west,0x38342A,u-.798,u+.798,20.67,22.13,10.97)
        for k in range(1,7):
            y=floor+k*1.19
            r=.5-.08*(y-floor)/8.3
            wall(west,0x928B7F,u-r,u+r,y,y+.026,21.415+r,True)
        panel(west,0x928B7F,[(u+q,y,z) for q,y,z in ((-.017,floor,21.914),(.017,floor,21.914),
                (.017,10.9,21.834),(-.017,10.9,21.834))],True)
        if j in (4,5):continue
        box(west,edge,u-.56,u+.56,-.18,floor,21.68,22.77,omit="db")
    # Short dark, jointed cladding courses and pale rail returns.
    for i in range(46):
        u=-16.534+i*.734
        wall(west,(0x514942,0x35312C,0x554F47)[i%3],u,u+.035,floor,10.9,17.814,True)
    for j in range(8):
        y=floor+j*1.07
        wall(west,0x302F2D,-16.8,16.8,y,y+.033,17.825,True)
    for sign in (-1,1):
        for j in range(3):
            u=sign*(9.055+j*4.534)
            wall(west,0x49433B,u-1.708,u+1.708,.3,1.92,22.618)
            wall(west,0x383A39,u-.76,u+.76,.32,1.495,22.641,True)
            for i in range(-3,4):
                wall(west,0x736F64,u+i*.21-.019,u+i*.21+.019,.32,1.5,22.656,True)
            box(west,0xC6C1AF,u-1.742,u+1.742,1.92,2.46,22.595,22.722,omit="db")

def eaves():
    # Fascia, shadow joints, leaned copper, coping and the red pitches
    # are joined at the same mitres. The lift at each corner is estimated.
    for j in range(4):
        frame=(0,0,west[2]+j*pi/2)
        span,depth,w,d=(29,28,12.4,13.4) if j%2 else (28,29,13.4,12.4)
        def edge_at(t,run,level,raise_end=1):
            bend=.18*max(0,1-4*min(t,1-t))**2*raise_end
            return ((2*t-1)*(span-run),level+bend,depth-run)
        def strip(a,b,col,fine=False):
            knots=[0,.07,.15,.25,.75,.85,.93,1]
            for m,n in zip(knots,knots[1:]):
                panel(frame,col,[a(m),a(n),b(n),b(m)],fine)
        soffit=lambda t: edge_at(t,11.2,10.9,0)
        fascia=lambda t: edge_at(t,0,11.4)
        lip=lambda t: edge_at(t,0,11.62)
        head=lambda t: edge_at(t,.75,13.7)
        crown=lambda t: edge_at(t,1.15,13.73)
        strip(soffit,fascia,0xD9D5C8)
        strip(fascia,lip,0xEAE6D9)
        strip(lip,head,0x7BA3A0)
        strip(head,crown,0x92AFA6)
        strip(crown,lambda t: ((2*t-1)*w,14.45,d),0x955D52)
        strip(lambda t:edge_at(t,-.016,11.56),lambda t:edge_at(t,-.016,11.638),0x475950,True)
        strip(lambda t:edge_at(t,.332,12.604),lambda t:edge_at(t,.35,12.653),0x47695F,True)
        strip(lambda t:edge_at(t,.54,11.338),lambda t:edge_at(t,1.25,11.305),0xF1E9D4,True)
        N=2*round(span/.724)
        for i in range(1,N):
            a,b=(i-.036)/N,(i+.036)/N
            panel(frame,0x507066,[edge_at(a,-.034,11.63),edge_at(b,-.034,11.63),
                                   edge_at(b,.714,13.703),edge_at(a,.714,13.703)],True)

def link():
    for sign in [-1,1]:
        v=-.10+sign*2.133
        for j in range(12):
            u=17.945+j*1.601
            wall(east,glass[(j+sign)%5],u,u+1.6,5.69,8.412,v)
            wall(east,0xB8B1A3,u-.048,u+.048,5.65,8.45,v+sign*.026)
        for y in (5.64,7.87,8.37,8.88):
            wall(east,edge,17.945,37.147,y,y+.084,v+sign*.044,True)
        wall(east,bronze,17.945,37.147,5.13,5.31,v)
    for u in (22.7,26.05,29.43,34.61):
        slab(east,0x665951,u-.333,u+.333,-.59,.39,4.987,True)
        slab(east,warm,u-.191,u+.191,-.358,.158,4.97,True)
    # Present inner faces on the court's band of glazing. Roof and opening
    # follow the existing game plan. Court details are interpretive.
    for j in range(4):
        f=(0,0,west[2]+j*pi/2)
        extent=12 if j%2 else 13
        v=12 if j%2==0 else 13
        for i in range(-8,9):
            x=i*extent/8
            wall(f,edge,x-.042,x+.042,3.21,7.214,v-.073,True)
        wall(f,edge,-extent,extent,6.41,6.50,v-.099,True)
        wall(f,0x7B725D,-extent,extent,7.23,7.39,v-.087)
        panel(f,stone,[(-extent+2.14,2.69,v-2.14),(-extent,2.69,v),(extent,2.69,v),(extent-2.14,2.69,v-2.14)])
        wall(f,0x998E78,-extent+2.14,extent-2.14,2.649,2.709,v-2.143,True)


for build in (garden,stair,porch,facade,link,eaves):
    build()

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Busan Museum, west stair and colonnade")
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate() or len(mesh.polygons) != len(colours):
    raise ValueError("Invalid Busan Museum mesh")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()
result=[]
for tri in mesh.loop_triangles:
    if tri.area < .000001:
        raise ValueError(f"Degenerate triangle {tri.polygon_index}, {tri.area}")
    fine,col=colours[tri.polygon_index]
    points=[]
    for index in tri.vertices:
        x,y,z=mesh.vertices[index].co
        points.append([round(x,5),round(z,5),round(-y,5)])
    result.append([fine,col,*points])
Path(output).write_text(json.dumps(result,separators=(",",":")))
print("Busan Museum Blender triangles",len(result))
