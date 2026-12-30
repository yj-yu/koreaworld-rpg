"""창원중앙역. Changwon Jungang station, city side.

Generate via node scripts/gen-changwon-details.mjs station-ktx-changwon-jungang
The original rear link, three wells and rooflight live in jungang.mjs.

References, viewed only
https://commons.wikimedia.org/wiki/File:Korail0changwonjungang.jpg
    Long blue header, roof slot, dark supports and silver eastern bays.
https://commons.wikimedia.org/wiki/File:Changwon_Central_Station.jpg
    Paired V supports, green return, tiled forecourt and low kerb.
https://commons.wikimedia.org/wiki/File:昌原中央駅.JPG
    Tapered glazed drum, walkway, projecting canopy and globe lamps.
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/103618/224789
    Together with 103619/224789, roof plan and direction of the tracks.

Estimated heights, glazing, individual lamp locations, forecourt grade,
interior shading and colours. There is no copied imagery or signage.
The width of the main wing follows the game's rail-23 sliding doors.
"""
import json
from math import cos, sin, hypot, pi
from pathlib import Path
import sys

import bpy

args = sys.argv[sys.argv.index('--')+1:]
plan = json.loads(Path(args[0]).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
GLASS, LIGHT = 1, 2
WALL, STEEL, CHARCOAL = 0xD6D9D9, 0x455D69, 0x1F3848
STONE, ALLOY, TRIM = 0x949C9F, 0xADB9BE, plan['trim']
BLUE, FASCIA, NAVY = 0x356893, 0x668DAB, 0x254C6C
GOLD, LAMP, WHITE = 0xCDA754, 0xFFF5CB, 0xE8E9E5
HALL, DOOR, AQUA, LIFT = (plan['glass'][k] for k in ['hall','door','aqua','lift'])
verts, faces, data = [], [], []
base = plan['paving']


def orient(x=0,z=0,dx=1,dz=0):
    """Facade length, outward projection, height -> Blender X, Y, Z."""
    global transform
    transform = lambda s,o,h: (x+dx*s-dz*o,-z-dz*s-dx*o,h)


def along(p,q):
    x,z = p
    u,v = q[0]-x,q[1]-z
    n = hypot(u,v)
    orient(x,z,u/n,v/n)
    return n


def face(points,c,m=0,near=False):
    faces.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend(transform(*p) for p in points)
    data.append((int(near),m,c))


def wall(a,b,y,h,c,m=0,near=False):
    face([(*a,y),(*b,y),(*b,h),(*a,h)],c,m,near)


def front(l,r,o,y,h,c,m=0,near=False):
    wall((l,o),(r,o),y,h,c,m,near)


def flat(l,r,a,b,h,c,m=0,near=False):
    face([(l,a,h),(l,b,h),(r,b,h),(r,a,h)],c,m,near)


def bar(l,r,a,b,y,h,c,m=0,near=False,back=False,bottom=False,top=True):
    # Front + reveals. Add the remaining faces only if they are visible.
    pts=[(l,b),(r,b),(r,a),(l,a)]
    for i in (0,1,2,3) if back else (0,1,3):
        wall(pts[i],pts[(i+1)%4],y,h,c,m,near)
    if top:
        flat(l,r,a,b,h,c,m,near)
    if bottom:
        flat(l,r,b,a,y,c,m,near)


def post(x,z,r,y,h,c,n=8,near=False):
    ring=[(x+r*cos(-2*pi*i/n),z+r*sin(-2*pi*i/n)) for i in range(n)]
    for i in range(n):
        wall(ring[i-1],ring[i],y,h,c,0,near)


def portico():
    x,z,turn=plan['hall']
    orient(x,z,cos(turn*pi/180),sin(turn*pi/180))


def pipe(x,z,Z,r,y,h,c,n=8,near=False):
    # Tilt in the plane of the V, so both ends meet the plinth/soffit.
    def point(i,o,H):
        a=-2*pi*i/n
        return x+r*cos(a),o+r*sin(a),H
    for j in range(n):
        face([point(j,z,y),point(j+1,z,y),point(j+1,Z,h),point(j,Z,h)],c,near=near)


def paving():
    orient()
    for l,r,a,b in plan['courts']:
        bar(l,r,a,b,-1.25,base,0xB39D8C,back=True)
        n=round((r-l)/1.38)
        for i in range(1,n):
            x=l+(r-l)*i/n
            flat(x-.017,x+.017,a,b,base+.009,0x816A62,near=True)
        for j in range(1,round((b-a)/1.07)):
            z=a+j*(b-a)/round((b-a)/1.07)
            flat(l,r,z-.014,z+.014,base+.01,0x846F65,near=True)
        flat(l,r,b-.44,b-.31,base+.012,0x805D58)
        flat(l,r,b-.22,b-.035,base+.013,ALLOY)
    for a,b,z in [(-45.3,-13.56,16.91),(-13.5,29.41,14.8)]:
        flat(a,b,z-.38,z-.09,base+.016,0x8C594A)
    for x in [1.3,8.3,19.7,26.7]:
        flat(x-.19,x+.19,8.6,14.43,base+.016,0x926456)
    portico()
    for x in [-8,0,8]:
        flat(x-.176,x+.176,6.14,7.17,base+.017,GOLD)
        for i in [-1,0,1]:
            flat(x+i*.094-.021,x+i*.094+.021,6.14,7.17,base+.026,0xE6BD62,near=True)
    flat(-8.18,8.18,7.17,7.53,base+.02,GOLD)
    flat(-.18,.18,7.53,11.32,base+.022,GOLD)


def lobby():
    # Rail-building owns the three projecting, opening door pairs at
    # d=2.24. Keep the fixed backdrop behind the sliding leaves and rails.
    portico()
    bar(-14.91,14.91,-6.9,-1.52,-9,9.17,CHARCOAL,back=True,top=False)
    for i in range(15):
        x=-14.85+i*1.98
        front(x,x+1.96,-1.46,.16,3.18,HALL[(i*7+i//3)%3],GLASS)
        bar(x-.04,x+.04,-1.43,-1.25,.1,3.4,STEEL,near=True,top=False)
        if i%4 in (0,2):
            front(x+.07,x+1.9,-1.42,2.91,2.99,LAMP,LIGHT)
        front(x,x+1.95,-1.41,.25,.42,ALLOY,near=True)
        # An interior row behind the game glass also closes the recess
        # when rail-entry has unloaded the moving frontage at a distance.
        for j in range(3):
            y=3.18+j*1.99
            front(x,x+1.96,-1.45,y,y+1.99,AQUA[(i+2*j)%4],GLASS)
        front(x-.041,x+.041,-1.39,3.16,9.16,STEEL,near=i%2==1)
    for y in [3.16,5.16,7.16]:
        front(-14.92,14.92,-1.36,y,y+.084,ALLOY)
    for x in [-14.94,14.94]:
        a,b=(-1.52,1.85) if x<0 else (1.85,-1.52)
        wall((x,a),(x,b),.06,9.18,STEEL)
        for i in range(4):
            y=3.43+i*1.43
            wall((x*1.001,a),(x*1.001,b),y,y+1.38,HALL[(i+1)%3],GLASS)
    # A shallow, translucent-looking cap continues above the game
    # vestibule. The glazed band and intermediate ceiling support its roof.
    bar(-15.06,15.06,-7.24,2.01,9.17,9.44,STEEL,back=True,bottom=True)
    bar(-15.05,15.05,-7.21,2.03,9.35,9.5,ALLOY,back=True)
    for i in range(15):
        x=-15+2*i
        for j in range(2):
            y=9.5+j*1.4
            col=AQUA[(i*5+j*3)%3+2+j]
            front(x,x+2,1.98,y,y+1.4,col,GLASS)
        bar(x-.038,x+.038,1.99,2.085,9.4,12.34,TRIM,near=i%3!=0,top=False)
    for x,a in [(-15,-1),(15,1)]:
        for j in range(5):
            z=-7.2+1.84*j
            lo,hi=(z,z+1.84) if a<0 else (z+1.84,z)
            wall((x,lo),(x,hi),9.5,12.31,AQUA[2+j%3],GLASS)
            bar(x-.04,x+.04,z-.036,z+.036,9.4,12.41,TRIM,near=True,back=True)
    front(-15.04,15.04,2.10,10.87,10.94,TRIM)
    bar(-15.1,15.1,-7.3,2.18,12.29,12.45,ALLOY,back=True,bottom=True)
    for x in [-14.5,-10.2,10.2,14.5]:
        post(x,1.08,.151,12.36,14.68,WHITE)
    for x,d,r in plan['posts']:
        post(x,d,r,-.46,14.72,NAVY,10)
        post(x,d,r+.075,-.3,.46,STEEL,10,True)
    # Extend only the centre of the portico. The flanking leaves still
    # use the game's full 4.6 m canopy with their own lights and signage.
    bar(-4.96,4.96,6.44,10.6,3.72,4.16,BLUE,back=True,bottom=True)
    front(-4.96,4.96,10.62,4.11,4.17,FASCIA)
    flat(-4.68,4.68,6.65,10.35,4.182,0x708FA0)
    flat(-4.68,4.68,10.35,6.66,3.704,STEEL)
    for x in [-3.6,-2,-.5,.5,2,3.6]:
        flat(x-.04,x+.04,10.19,6.77,3.68,TRIM,near=True)
    for x in [-2.9,0,2.9]:
        flat(x-.13,x+.13,9.82,7.15,3.661,LAMP,LIGHT)
    for x,d,r in plan['supports']:
        post(x,d,r+.07,-.3,.51,STONE)
        for k in [-1,1]:
            pipe(x,d+.1*k,d+1.54*k,.165,.28,3.69,WHITE,10)
            post(x,d+1.54*k,.21,3.61,3.77,ALLOY,8,True)


def west():
    # Main concourse wall and the uphill stair shaft. Connect all returns
    # to the original roof rather than covering its round skylight.
    orient()
    front(-41.3,-1,2.2,-9,14.8,WALL)
    for j in range(1,11):
        y=.4+j*1.25
        front(-41.3,-1,2.216,y,y+.034,ALLOY,near=True)
    bar(-52.3,-41.3,-3.7,4.12,-9,14.6,0xA8B4B9,back=True)
    for i in range(11):
        u=-52.3+i
        front(u,u+.042,4.15,.3,14.5,0x768D9B,near=True)
    for j in range(10):
        y=.67+j*1.35
        front(-52.26,-41.36,4.15,y,y+.038,0x77909E,near=True)
    # Keep the glass stair on a solid retaining base on the uphill side.
    # The shaft projects beyond the drum and through the top canopy.
    bar(-52.43,-49.79,4.1,9.72,-4.1,1.92,STONE,back=True)
    for a,b in [((-52.43,9.72),(-49.79,9.72)),((-49.79,9.72),(-49.79,4.1))]:
        length=along(a,b)
        count=round(length/1.28)
        for i in range(count):
            l=length*i/count
            for j in range(6):
                y=1.92+j*2.13
                front(l,l+length/count,0,y,y+2.13,LIFT[(i*2+j*3+j//3)%5],GLASS)
            bar(l-.034,l+.034,.02,.115,1.86,14.62,TRIM,near=i%2==1,top=False)
        for j in range(12):
            y=1.92+j*1.065
            front(0,length,.136,y,y+.052,ALLOY,near=j%2==1)
        for x in [0,length]:
            bar(x-.084,x+.084,.023,.184,1.11,14.57,NAVY,back=True)
    orient()
    bar(-52.45,-49.66,4.1,9.78,15.43,16.12,LIFT[2],GLASS,back=True)
    bar(-52.53,-49.58,4.03,9.86,16.08,16.18,TRIM,back=True,bottom=True)
    for x in [-52.45,-51.06,-49.69]:
        front(x-.038,x+.038,9.804,15.56,16.14,TRIM)
    # The faintly conical glass drum and its angled aluminium mullions.
    n=14
    def point(i,t,s=0):
        a=-i*2*pi/n
        r=2.39-.65*t+s
        return -47.39+r*cos(a),6+r*sin(a),.22+t*7.14
    for i in range(n):
        for j in range(3):
            a,b=j/3,(j+1)/3
            face([point(i,a),point(i+1,a),point(i+1,b),point(i,b)],LIFT[(i+j)%4+1],GLASS)
        face([point(i-.04,0,.025),point(i+.04,0,.025),point(i+.04,1,.025),point(i-.04,1,.025)],TRIM,near=i%2==1)
        for j in (1,2,3):
            t=j/3
            face([point(i,t-.012,.035),point(i+1,t-.012,.035),point(i+1,t,.035),point(i,t,.035)],TRIM,near=j==1)
        face([(-47.39,6,7.43),point(i,1,.38),point(i+1,1,.38)],ALLOY)
    post(-47.39,6,2.41,-2,.37,STEEL,n)
    post(-47.39,6,2.13,7.27,7.41,WHITE,n)


def canopy():
    orient()
    # Long, slim blue box beam above the pale panel wall and slot.
    bar(-53,-3.8,2.31,14.5,14.46,15.42,FASCIA,back=True,bottom=True)
    bar(-53,-3.8,2.31,14.51,15.4,15.57,0x91B3C2,back=True)
    bar(-52.99,-3.81,2.34,14.52,14.42,14.54,BLUE,back=True,bottom=True)
    flat(-52.88,-3.88,14.38,2.38,14.404,0x405366)
    flat(-52.8,-4,2.5,14.25,15.594,0x989DA7)
    for i in range(1,30):
        x=-53+1.64*i
        front(x-.016,x+.016,14.541,14.58,15.49,BLUE,near=True)
        flat(x-.022,x+.022,14.34,2.41,14.382,0x7690A1,near=True)
        flat(x-.031,x+.031,2.55,14.28,15.612,0xB4BCC3,near=True)
    for z in [3.61,5.21,6.81,8.41,10.01,11.61,13.21]:
        flat(-52.9,-3.92,z+.022,z-.022,14.37,0x7690A1,near=True)
    for x in [-46,-43,-39,-19,-15,-11,-8]:
        flat(x-.35,x+.35,13.78,13.34,14.34,0xBBE0E0,LIGHT)
    # Blue portal at the far edge ties the high slab into the shaft.
    bar(-52.99,-52.42,-3.82,12.4,-8.4,14.52,FASCIA,back=True)
    for j in range(1,14):
        y=j*1.02
        front(-53,-52.4,12.415,y,y+.028,BLUE,near=True)
    for x in [-13,-6,-8.2]:
        post(x,3.46,.13,5.7,14.56,ALLOY)
    bar(-13.5,-1,2.2,6.73,-8,5.71,STEEL)
    for i in range(8):
        x=-13.5+i*1.5625
        front(x,x+1.5625,6.75,.22,3.16,HALL[i%3],GLASS)
        front(x,x+1.5625,6.75,3.17,5.79,AQUA[(i+1)%5],GLASS)
        bar(x-.043,x+.043,6.77,6.9,.14,5.8,TRIM,near=i%3==2)
    for y in [.3,1.31,3.1,4.59,5.73]:
        front(-13.5,-1,6.925,y,y+.083,TRIM,near=y==1.31)
    bar(-13.58,-1.01,2.24,6.88,5.74,5.9,ALLOY,bottom=True)


def side():
    orient()
    # Pale silver vertical panels. The narrow slot windows are inset
    # behind projecting reveals so the side bay reads from the street.
    front(-1,29.2,8.6,-9,.3,STONE)
    front(-1,29.2,8.6,5.5,14.8,STEEL)
    for i in range(20):
        x=-1+1.51*i
        col=[0xB0BBC5,0xD1D6DA,0xBECBD2,0xADBBC6,0xD0D4D8,0xBBCBD3][i%6]
        if i in (2,6,10,14,18):
            bar(x,x+.38,8.63,8.92,5.53,14.77,col)
            bar(x+.38,x+1.48,8.63,8.92,5.53,8.12,ALLOY)
            bar(x+.38,x+1.48,8.63,8.92,11.8,14.77,col,bottom=True)
            front(x+.4,x+1.45,8.698,8.09,11.9,LIFT[1+i%3],GLASS)
            front(x+.39,x+1.47,8.738,10,10.07,TRIM,near=True)
        else:
            bar(x,x+1.48,8.61,8.86,5.53,14.77,col,top=False)
        if i in (0,8,16):
            bar(x,x+.35,8.87,9.01,5.65,14.8,FASCIA)
        for j in (7.31,12.98):
            front(x,x+1.46,9.022,j,j+.026,0x8FA2B0,near=True)
        for y,h,c in [(.27,3.36,HALL[i%3]),(3.36,4.46,AQUA[2+i%3]),(4.46,5.6,AQUA[3+i%3])]:
            front(x,x+1.51,8.6,y,h,c,GLASS)
        bar(x-.043,x+.043,8.624,8.75,.19,5.53,TRIM,near=i%3==1,top=False)
    for y in [.28,1.17,3.23,4.42,5.49]:
        front(-1,29.2,8.77,y,y+.092,TRIM,near=y==1.17)
    bar(-1,29.2,8.61,8.94,14.74,14.81,TRIM)
    # Rolling glazed shelter along the east frontage.
    for l,r in [(-13.55,-1),(-1,10.36),(17.64,29.2)]:
        o=6.76 if l<-1 else 8.8
        def node(x,i):
            return x,o+(12.05-o)*i/5,3.34+.39*sin(i*pi/5)
        for j in range(5):
            face([node(l,j),node(l,j+1),node(r,j+1),node(r,j)],LIFT[2+j%3],GLASS)
            under=[(x,z,y-.078) for x,z,y in [node(l,j),node(r,j),node(r,j+1),node(l,j+1)]]
            face(under,0x526F76)
        for i in range(1,7):
            x=l+i*(r-l)/7
            for j in range(5):
                def n(k,a):
                    u,z,y=node(x+k,a)
                    return u,z,y+.025
                face([n(-.037,j),n(-.037,j+1),n(.037,j+1),n(.037,j)],TRIM,near=i%3!=0)
        bar(l,r,11.91,12.09,3.21,3.41,BLUE,back=True,bottom=True)
    # Side access retains its original 6.8 m opening at (14,10.4).
    bar(10.6,17.4,8.61,10.27,-2,3.52,STEEL,top=False)
    for i in range(6):
        x=10.6+i*6.8/6
        front(x,x+6.8/6,10.386,.17,2.75,DOOR[(i+i//2)%3],GLASS)
        front(x,x+6.8/6,10.386,2.75,3.23,HALL[i%3],GLASS)
        bar(x-.036,x+.036,10.39,10.51,.12,3.28,TRIM,near=i%2==1,top=False)
        for y,h,c in [(.14,.26,STEEL),(1.05,1.1,TRIM),(2.69,2.8,TRIM)]:
            front(x,x+6.8/6,10.523,y,h,c,near=y==1.05)
        if i%2==1:
            for s in (-.132,.132):
                bar(x+s-.021,x+s+.021,10.53,10.63,.85,1.6,WHITE,near=True,bottom=True)
    for x in (10.47,17.53):
        bar(x-.135,x+.135,8.77,10.6,.02,3.38,NAVY,back=True)
    bar(10.29,17.71,8.85,12.13,3.27,3.74,BLUE,back=True,bottom=True)
    front(10.29,17.71,12.151,3.65,3.73,FASCIA)
    for x in (11.82,14,16.18):
        flat(x-.58,x+.58,11.89,11.72,3.241,LAMP,LIGHT)


def lights():
    # White segmented columns and the circular reflectors above the
    # globes. These four form two pairs, outside the live railway doors.
    portico()
    for x,d,r in plan['lamps']:
        post(x,d,r,-1.84,2.49,0xD9D6CA,10)
        post(x,d,r+.03,-1.23,.42,0x9C9591,10,True)
        for y,k in [(.43,.006),(1.11,.009),(1.7,.009),(2.31,.015),(2.46,.022)]:
            post(x,d,r+k,y,y+.052,0xA29588,10,True)
        post(x,d,r+.03,2.49,2.61,TRIM)
        post(x,d,.098,2.59,2.87,STEEL)
        def globe(i,a,y):
            t=-2*pi*i/8
            return x+a*cos(t),d+a*sin(t),y
        for i in range(8):
            for a,y,b,Y in [(.076,2.78,.244,2.96),(.244,2.96,.213,3.13),(.213,3.13,.08,3.22)]:
                face([globe(i,a,y),globe(i+1,a,y),globe(i+1,b,Y),globe(i,b,Y)],LAMP,LIGHT)
            face([globe(i,.052,3.39),globe(i+1,.052,3.39),globe(i+1,.48,3.64),globe(i,.48,3.64)],0x9AA1A2,near=True)
            face([globe(i,.49,3.63),globe(i+1,.49,3.63),globe(i+1,.49,3.7),globe(i,.49,3.7)],TRIM,near=True)
            face([(x,d,3.73),globe(i,.49,3.7),globe(i+1,.49,3.7)],STEEL,near=True)
        for off in [-.265,.265]:
            bar(x+off-.017,x+off+.017,d-.031,d+.031,2.55,3.64,STEEL,near=True,back=True)


for part in [paving,lobby,west,canopy,side,lights]:
    n=sum(len(f)-2 for f in faces)
    part()
    print('Jungang',part.__name__,sum(len(f)-2 for f in faces)-n)
mesh=bpy.data.meshes.new('Jungang hall, street canopy and forecourt')
mesh.from_pydata(verts,[],faces)
mesh.update()
if mesh.validate() or len(mesh.polygons)!=len(data):
    raise ValueError('Invalid Jungang geometry')
obj=bpy.data.objects.new(mesh.name,mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()


def game(i):
    x,y,z=mesh.vertices[i].co
    return [round(x,5),round(z,5),round(-y,5)]


out=[[*data[t.polygon_index], *(game(i) for i in t.vertices)] for t in mesh.loop_triangles]
Path(args[1]).write_text(json.dumps(out,separators=(',',':')))
