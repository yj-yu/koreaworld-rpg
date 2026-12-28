"""Ulsan Museum entrance in Blender. Run the R7 builder with ulsan-museum.

Geometry is authored here. Photos are references only. Dimensions, the
number of pots, fittings and pool depths are estimates in local metres.
"""
import json
from math import cos, sin, pi, hypot
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector

src, dst = map(Path, argv[argv.index('--') + 1:])
P = json.loads(src.read_text(encoding='utf8'))
paint = P['paint']
C, S = P['c'], P['s']
vertices, faces, tags = [], [], []


def face(points, colour, fine=False):
    n = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(n, len(vertices))))
    tags.append((int(fine), paint[colour]))


def pt(u, v, y=0):
    return (-25 + C*u + S*v, y, -40 + S*u - C*v)


def floor(u, v):
    return P['lip'] + P['grade'] * (P['x0'] - pt(u, v)[0])


def pave(u, v, h=0):
    return pt(u, v, floor(u,v)+h)


def slab(a,b,l,r,h,colour,fine=False,level=False):
    f=pt if level else pave
    face([f(a,l,h),f(b,l,h),f(b,r,h),f(a,r,h)],colour,fine)


def panel(a,b,y,t,v,colour,fine=False):
    face([pt(a,v,y),pt(b,v,y),pt(b,v,t),pt(a,v,t)],colour,fine)


def wall(a,b,h,t,colour,fine=False):
    face([pt(*a,h),pt(*b,h),pt(*b,t),pt(*a,t)],colour,fine)


def block(a,b,l,r,h,t,colour,fine=False):
    slab(a,b,l,r,t,colour,fine,True)
    corners=[(a,l),(b,l),(b,r),(a,r)]
    for p,q in zip(corners,corners[1:]+corners[:1]):
        wall(p,q,h,t,colour,fine)


def strip(p,q,width,colour,fine=True):
    x,y,z=p
    a,b,c=q
    k=width*.5/hypot(a-x,c-z)
    u,v=k*(c-z),k*(x-a)
    face([(x+u,y,z+v),(x-u,y,z-v),(a-u,b,c-v),(a+u,b,c+v)],colour,fine)


def rod(a,b,r,colour,fine=True,count=5):
    p,q=Vector(a),Vector(b)
    axis=(q-p).normalized()
    u=axis.cross(Vector((0,1,0) if abs(axis.y)<.94 else (0,0,1))).normalized()
    v=axis.cross(u)
    rim=[(u*cos(2*pi*i/count)+v*sin(2*pi*i/count))*r for i in range(count)]
    for j,B in enumerate(rim):
        A=rim[j-1]
        face([p+A,p+B,q+B,q+A],colour,fine)


def court():
    # A crossfall down towards the car park follows the existing hillside.
    for key in ('lobby','forecourt'):
        pts=P[key]
        face([pave(*p) for p in reversed(pts)],'pave')
        for p,q in zip(pts,pts[1:]+pts[:1]):
            if p[1]==q[1]==0:
                continue
            face([pt(*p,-1),pt(*q,-1),pave(*q),pave(*p)],'stone')
    for n in range(1,20):
        u=27.20+n*.755
        a=5.0+1.39*min(1,(u-27.06)/3.54)
        slab(u,u+.016,-4.74 if 27.5<u<41.38 else .02,a,.008,'grout',True)
    for j in range(-6,9):
        v=.745*j
        a=27.54 if v<0 else 27.17+max(0,v-4.98)*2.53
        slab(a,41.45 if v<0 else 42.35,v,v+.018,.008,'grout',True)
    for u in [31.74,36.27]:
        for j in range(-3,5):
            v=-.304+1.408*j
            slab(u,u+.505,v,v+.43,.012,'accent')
            slab(u+.01,u+.5,v+.04,v+.08,.018,'edge',True)
    for u in [27.32,41.95]:
        slab(u,u+.19,.01,4.98,.011,'stone')
    # The steel threshold drains follow the glass rather than world axes.
    slab(27.56,41.42,-4.53,-3.71,.012,'dark')
    for j in range(14):
        v=-4.517+j*.058
        slab(27.59,41.39,v,v+.025,.017,'steel',True)


def entry():
    # The wing tips have a five-metre-deep soffit and dark returns.
    for u in [27.5,41.5]:
        wall((u,-5),(u,0),-.6,4.8,'reveal')
        offset=.011 if u<34 else -.011
        for j in range(9):
            h=.44+.47*j
            wall((u+offset,-5),(u+offset,0),h,h+.082,'band')
        for j in range(3):
            v=-.96-j*1.6
            wall((u+offset*2,v),(u+offset*2,v+.026),.44,4.68,'dark',True)
    slab(27.5,41.5,-5,0,4.8,'soffit',level=True)
    for h in [4.77,4.847]:
        panel(27.44,41.56,h,h+.035,.024,'seam',True)
    for j in range(13):
        u=27.94+j*1.094
        slab(u,u+.021,-5,-.03,4.786,'dark',True,True)
    for v in [-4.46,-2.33,-.41]:
        slab(27.53,41.45,v,v+.029,4.784,'dark',True,True)
    for j in range(6):
        u=28.4+j*2.425
        for v in [-3.78,-1.07]:
            slab(u,u+.34,v,v+.34,4.771,'dark',True,True)
            slab(u+.055,u+.284,v+.055,v+.284,4.756,'lamp',level=True)
    panel(27.5,41.5,-.65,4.81,-4.998,'dark')
    # Recessed double pairs of doors, eight side lights, upper transom
    # and steel push bars in the manner of the KTO approach photograph.
    L=27.69
    du=(41.31-L)/12
    for i in range(12):
        a=L+du*i
        b=a+du
        door=i in (3,4,7,8)
        l,r=a+.043,b-.043
        v=-4.898 if door else -4.957
        base=min(floor(l,v),floor(r,v))
        panel(l,r,base-.07,3.01,v,'door' if door else 'side')
        panel(l,r,3.11,4.51,-4.935,'upper')
        face([pave(l,v+.043,.04),pave(r,v+.043,.04),pave(r,v+.043,.178),pave(l,v+.043,.178)],'steel')
        panel(l,r,1.372,1.428,v+.044,'bright',True)
        panel(l,r,1.392,1.411,v+.057,'band',True)
        if door:
            sx=r-.133 if i%2 else l+.133
            rod(pt(sx,v+.155,.94),pt(sx,v+.155,1.95),.038,'bright',True,6)
            for h in [1.04,1.85]:
                rod(pt(sx,v+.033,h),pt(sx,v+.157,h),.027,'steel',True,4)
            for d in [a+.058,b-.083]:
                panel(d,d+.021,base+.07,2.98,v+.055,'bright',True)
        for h in [2.924,3.15]:
            panel(l,r,h,h+.023,-4.816,'bright',True)
    for i in range(13):
        u=L+du*i
        block(u-.045,u+.045,-4.978,-4.799,-.36,4.59,'steel')
        panel(u-.037,u-.007,-.18,4.6,-4.785,'bright',True)
    for h,t in [(3,3.13),(4.51,4.71)]:
        block(27.57,41.43,-4.99,-4.76,h,t,'steel')
        panel(27.55,41.45,t-.025,t,-4.744,'bright')
    for i in [4,8]:
        u=L+du*i
        block(u-.3,u+.3,-4.811,-4.72,3.004,3.095,'ink',True)


def pools():
    # Level, terraced reflections beside the higher western ground.
    # Small rectangular wall washers are visible in the night view.
    for a,b,h in P['pools']:
        panel(a,b,-2,h+.16,8.12,'stone')
        for u in [a,b]:
            wall((u,.03),(u,8.12),-2,h+.16,'face')
        slab(a,b,.02,8.11,h,'pool',level=True)
        slab(a,b,.02,.5,h+.07,'dark',level=True)
        for l,r in [(a,a+.21),(b-.21,b)]:
            block(l,r,.02,8.13,h-.02,h+.18,'coping')
            slab(l+.023,r-.023,.06,8.04,h+.189,'edge',True,True)
        block(a+.215,b-.215,7.84,8.13,h-.06,h+.16,'coping')
        for j in range(1,8):
            u=a+(b-a)*j/8
            slab(u,u+.021,.6,7.81,h+.01,'ripple',True,True)
            slab(a+.211,b-.211,j,j+.018,h+.01,'ripple',True,True)
        for j in range(3):
            u=a+(j+.5)*(b-a)/3
            block(u-.22,u+.22,.059,.39,h+.015,h+.42,'dark')
            panel(u-.162,u+.162,h+.24,h+.355,.405,'lamp',True)
            slab(u-.161,u+.161,.114,.34,h+.435,'lamp',level=True)
            slab(u-.133,u+.133,.58,1.78,h+.019,'mirror',True,True)


def pots():
    # Paired stone bowls on dark steel stands, set clear of both doors.
    for j,(u,v) in enumerate(P['pots']):
        h=floor(u,v)
        def rim(i,y,r):
            angle=i*pi/6
            return pt(u+cos(angle)*r,v+sin(angle)*r,h+y)
        bands=[(.19,.29),(.29,.39),(.55,.566),(.63,.58),(.64,.509),(.57,.482)]
        for k,((a,r),(b,w)) in enumerate(zip(bands,bands[1:])):
            for i in range(12):
                face([rim(i,a,r),rim(i+1,a,r),rim(i+1,b,w),rim(i,b,w)],
                     ('shade','bowl','bowl','stone','dark')[k],k>2)
        face([rim(i,.58,.49) for i in range(12)],'green')
        for i in [0,3,6,9]:
            rod(rim(i,-.04,.285),rim(i,.245,.221),.04,'dark',False,4)
        for i in range(12):
            a,b,c=rim(i,.61,.46),rim(i,.718,.31),rim(i+1,.62,.38)
            face([a,b,c],'green' if i%3 else 'leaf')
            for k in range(2):
                hue=['red','coral','ivory','red'][(j+i%2)%4]
                x,y,z=rim(i+.01+k*.38,.689+((i*3+k)%4)*.04,.145+.17*k)
                face([(x-.069,y,z),(x,y+.109,z+.036),(x+.096,y,z+.05),
                      (x,y-.039,z-.047)],hue,True)
                face([(x+.066,y,z-.095),(x,y+.081,z),(x-.031,y,z+.073)],hue,True)


def gallery():
    # Brushed stainless liners, side channels and the deep glass
    # reflection at the end of the elevated gallery.
    a,b=P['B'][:2]
    length=hypot(a[0]-b[0],a[1]-b[1])
    dx=(b[0]-a[0])/length
    dz=(b[1]-a[1])/length
    def at(u,v,h):
        return (a[0]+u*dx+v*dz,h,a[1]+u*dz-v*dx)
    for k in range(9):
        u=.7+(length-1.4)*k/8
        for y,t in [(6.902,7.793),(15.414,16.39)]:
            face([at(u,.018,y),at(u+.029,.018,y),at(u+.029,.018,t),at(u,.018,t)],'seam',True)
        for h in [7.818,15.38]:
            face([at(u,-1.58,h),at(u+.029,-1.58,h),at(u+.029,0,h),at(u,0,h)],'seam',True)
        if k>0:
            face([at(u-.07,-1.581,7.8),at(u-.07,-1.46,7.8),
                  at(u-.07,-1.46,15.4),at(u-.07,-1.581,15.4)],'dark',True)
        if k<8:
            u+=.41
            face([at(u,-1.1,15.369),at(u+.79,-1.1,15.369),
                  at(u+.79,-1.01,15.369),at(u,-1.01,15.369)],'lamp')
    for y in [8.22,9.85,11.48,13.11,14.74]:
        for l in [0,length-.7]:
            face([at(l,.024,y),at(l+.705,.024,y),at(l+.705,.024,y+.029),at(l,.024,y+.029)],'seam',True)
    for y in [8.02,12.84]:
        face([at(.71,-1.464,y),at(length-.71,-1.464,y),
              at(length-.71,-1.464,y+.054),at(.71,-1.464,y+.054)],'frame')
    # The narrow underside seams are visible above the entry plaza.
    for k in range(9):
        u=.1+k*1.845
        face([at(u,-.02,6.888),at(u,-2.11-.42*u,6.888),at(u+.034,-2.11-.42*u,6.888),
              at(u+.034,-.02,6.888)],'seam',True)
    for k in range(5):
        v=-1.1*k-.47
        start=max(.05,(-2.18-v)*1.61)
        face([at(start,v,6.888),at(14.78,v,6.888),at(14.78,v+.037,6.888),
              at(start,v+.037,6.888)],'seam',True)


def roof():
    # Fine secondary rails in the three existing banks of solar panels.
    T=P['T']
    for k in range(3):
        for t in [.1,.27,.44,.61,.78,.95]:
            z=-23+k*8.2+t*5.2
            x=-24-k*1.1-t*1.1
            strip((x,T+1.928-t*1.2,z),(x+30.5,T+1.928-t*1.2,z+6.4),.046,'steel')
    # Brush strokes of grass, drainage edges and low border lighting
    # along the existing path, ending at the hillside.
    path=P['path']
    for j,((x,z),(a,b)) in enumerate(zip(path,path[1:])):
        dx,dz=a-x,b-z
        for side in [-1,1]:
            u,v=.51*side,.16*side
            strip((x+u,T+.067,z+v),(a+u,T+.067,b+v),.055,'coping')
        for k in range(1,6):
            u,v=x+dx*k/6,z+dz*k/6
            strip((u-.47,T+.061,v-.14),(u+.47,T+.061,v+.14),.03,'grout')
        if j in (0,2,4):
            u,v=x+.47*dx-1.31,z+.47*dz
            rod((u,T,v),(u,T+.53,v),.075,'frame',False,5)
            rod((u,T+.44,v),(u,T+.58,v),.089,'lamp',True,5)
    # Split the stone around the two courtyard light wells into copings.
    for key in ['cA','cB']:
        ring=P[key]
        for (x,z),(a,b) in zip(ring,ring[1:]+ring[:1]):
            n=max(1,round(hypot(a-x,b-z)/2.35))
            u,v=(a-x)/n,(b-z)/n
            for k in range(1,n):
                X,Z=x+u*k,z+v*k
                strip((X,T+.815,Z),(X+v*.285,T+.815,Z-u*.285),.034,'grout')
                # The edge normal points into the open courtyard.
                A,D=X-v*.01,Z+u*.01
                B,E=A+u*.017,D+v*.017
                face([(A,T+.79,D),(B,T+.79,E),(B,6.72,E),(A,6.72,D)],'grout',True)
    # One low courtyard pine visible through the glazing in the
    # architect's photo. It sits inside the light well, off the paths.
    x,z=-2.3,13.35
    trunk=(x+.53,6.12,z-.39)
    rod((x,1.81,z),trunk,.126,'wood',False,7)
    def branch(a,h,r,scale):
        X,Z=x+cos(a)*r,z+sin(a)*r
        rod((trunk[0],h-.82,trunk[2]),(X,h,Z),.063,'wood',True,5)
        ring=[(X+size*scale*cos(t),h+size*.21,Z+size*scale*sin(t))
              for t,size in [(2*pi*i/9,1+(i*13%5)*.071) for i in range(9)]]
        for i,p in enumerate(ring):
            face([p,ring[i-1],(X,h+.89,Z)],'leaf' if i%4==2 else 'green',True)
            face([p,ring[i-1],(X,h-.19,Z)],'pine',False)
    for a,h,r,s in [(0,4.45,1.14,1.26),(2.31,5,1.26,1.15),(3.93,5.61,1.24,1.51),
                    (5.24,5.81,1.23,1.14),(1.06,6.52,.38,1.27)]:
        branch(a,h,r,s)


def rear():
    # Solid retaining courses run into the existing embankment. The
    # panels add construction joints without suggesting a second entry.
    for i in [4,5]:
        x,z=P['ring'][i]
        a,b=P['ring'][i+1]
        length=hypot(x-a,z-b)
        dx,dz=(a-x)/length,(b-z)/length
        def at(t,h,d):
            return (x+t*dx+d*dz,h,z+t*dz-d*dx)
        for k in range(1,round(length/2.1)):
            t=k*2.1
            face([at(t,.02,.021),at(t+.034,.02,.021),
                  at(t+.034,12.35,.021),at(t,12.35,.021)],'grout',True)
        for k in range(1,12):
            h=.7*k-.12
            face([at(0,h,.026),at(length,h,.026),at(length,h+.044,.026),at(0,h+.044,.026)],'grout',True)
        for k in range(1,round(length/6.1)):
            t=k*6.1
            face([at(t,10.43,.03),at(t+1.66,10.43,.03),at(t+1.66,10.5,.03),at(t,10.5,.03)],'edge',True)
    # Coping on the rear gallery exit and a trim around its roof light.
    for (x,z),(a,b) in zip(P['B'],P['B'][1:]+P['B'][:1]):
        strip((x,16.396,z),(a,16.396,b),.115,'steel',False)


for build in (court,entry,pools,pots,gallery,roof,rear):
    begin=len(faces)
    build()
    print(build.__name__,sum(len(f)-2 for f in faces[begin:]),'triangles')

mesh=bpy.data.meshes.new('Ulsan Museum entrance, lantern, carved wall and roof courts')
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
