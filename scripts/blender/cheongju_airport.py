"""Cheongju airport. Rebuild through scripts/regional-landmarks/chungcheong/cheongju.mjs.

The airport's introduction photo shows the blue cylindrical sleeves, white
fans behind a rolled edge, aluminium cladding over tinted glazing, and the
tall sheltered walk. KAC's transport drawing places gates 3, 2, 1 in that
order. Door widths and pitches are a fit to the existing two folded roofs.
"""
import json
from math import cos, pi, sin
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector

src, dst = map(Path, argv[argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf8'))
paint = plan['colours']
gates = plan['centres']
floor = plan['top']
vertices, faces, tags = [], [], []


def face(points, colour, fine=False):
    # The builder reads (u, up, v). In Blender the walk faces -Y.
    i = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(i, len(vertices))))
    tags.append((int(fine), paint[colour]))


def front(l, r, y, h, z, c, fine=False):
    face([(l,y,z), (r,y,z), (r,h,z), (l,h,z)], c, fine)


def side(x, a, b, y, h, c, fine=False):
    face([(x,y,a), (x,h,a), (x,h,b), (x,y,b)], c, fine)


def flat(l, r, a, b, y, c, fine=False):
    face([(l,y,a), (l,y,b), (r,y,b), (r,y,a)], c, fine)


def panel(l, r, y, h, a, b, c, fine=False, back=False):
    # A closed return on either end, open to the wall at the back.
    front(l,r,y,h,b,c,fine)
    side(r,a,b,y,h,c,fine)
    side(l,b,a,y,h,c,fine)
    flat(l,r,a,b,h,c,fine)
    flat(l,r,b,a,y,c,fine)
    if back:
        front(r,l,y,h,a,c,fine)


def tube(p, q, radius, c, fine=False, n=5):
    p, q = Vector(p), Vector(q)
    axis = (q-p).normalized()
    u = axis.cross(Vector((0,1,0) if abs(axis.y)<.94 else (0,0,1))).normalized()
    v = axis.cross(u)
    rim = [(u*cos(a*2*pi/n)+v*sin(a*2*pi/n))*radius for a in range(n)]
    for j, b in enumerate(rim):
        a = rim[j-1]
        face([p+a, p+b, q+b, q+a], c, fine)


def kerb():
    loop = plan['paving']
    # Split where the short return starts, so projected light over the
    # door walk stays confined to its real depth rather than stretching
    # halfway down the return on a long triangle.
    flat(-68,61.4,63,68.35,floor,'granite')
    flat(56,61.4,45.8,63,floor,'granite')
    flat(56,84,41.7,45.8,floor,'granite')
    for i,(x,z) in enumerate(loop):
        l,a = loop[i-1]
        face([(l,-1,a),(l,floor,a),(x,floor,z),(x,-1,z)],'kerb')
    # Bands of joints, the yellow tactile edge and turns at the portals.
    for i in range(62):
        x=-67.5+i*2.08
        flat(x,x+.027,63.2,68.23,floor+.005,'grout',True)
    for z in [63.43,64.56,65.68,66.83,67.92]:
        flat(-67.9,61.36,z,z+.028,floor+.009,'grout',True)
    flat(-67.96,61.38,68.1,68.34,floor+.016,'kerb')
    flat(-63.65,59.17,65.14,65.42,floor+.019,'runner')
    flat(58.89,59.17,43.6,65.14,floor+.019,'runner')
    flat(59.17,81.15,43.6,43.88,floor+.019,'runner')
    flat(80.87,81.15,41.75,43.6,floor+.019,'runner')
    for x in gates:
        flat(x-2.98,x+2.98,63.18,64.03,floor+.013,'pad')
        flat(x-.14,x+.14,64.03,65.14,floor+.019,'runner')
        flat(x-.14,x+.14,65.42,68.07,floor+.019,'runner')
        for i in range(-3,4):
            flat(x+i*.079-.019,x+i*.079+.019,65.04,65.52,floor+.026,'safety',True)
        for i in range(-11,12):
            flat(x+i*.24-.015,x+i*.24+.015,63.24,64.02,floor+.018,'stem',True)


def canopy():
    # Uprights with steel shoes, depth collars and four splayed roof ties.
    z=plan['belt']
    for i,x in enumerate(plan['sleeves']):
        tube((x,.1,z),(x,10.29,z),.556,'cobalt',n=12)
        tube((x,-.45,z),(x,.21,z),.59,'cuff',n=12)
        tube((x,10.23,z),(x,10.46,z),.59,'cap',n=12)
        for y in [.21,10.46]:
            face([(x+.59*cos(-a*pi/6),y,z+.59*sin(-a*pi/6)) for a in range(12)],'cap')
        # Six narrow annuli. The far model retains the blue sleeve.
        for y in [1.48,3.06,4.64,6.22,7.8,9.38]:
            tube((x,y,z),(x,y+.034,z),.569,'ring',True,n=12)
        for d in [-1,1]:
            tube((x,10.42,z),(x+d*5.17,15.21,69.04),.182,'brace',n=5)
            tube((x,10.42,z),(x+d*4.52,15.21,63.21),.163,'brace',n=5)
        tube((x,10.45,z),(x,15.31,66.84),.12,'brace',True)
        if i:
            tube((x-14.7,11.12,z),(x,11.12,z),.115,'brace')
            tube((x-14.7,15.04,64.1),(x,15.04,69.02),.1,'band',True)
            tube((x-14.7,15.04,69.02),(x,15.04,64.1),.1,'band',True)
            for d in [2.1,7.16,12.2]:
                flat(x-d-1.18,x-d+1.18,66.38,66.03,14.74,'grille',True)
                flat(x-d-.95,x-d+.95,66.33,66.08,14.71,'lite',True)
    for a,b in [(-71,-10),(-1,59.5)]:
        for i in range(4):
            z=63.89+i*1.55
            front(a,b,14.97,15.4,z,'side',True)
            flat(a,b,z+.075,z-.075,14.97,'band',True)
        for y in [15.45,15.86,16.27]:
            front(a,b,y,y+.37,69.544,'eave')
            flat(a,b,69.55,69.5,y,'joint',True)
        for i in range(1,20):
            x=a+(b-a)*i/20
            front(x,x+.032,15.42,16.66,69.572,'joint',True)


def curtain():
    # Dark reveal between the deliberately uneven reflected bays.
    front(-67,56,.1,15.4,63.006,'seal')
    for i in range(42):
        a=-67+123*i/42
        b=-67+123*(i+1)/42
        c=['panel','blue','tower','panel','tower','blue','tower'][i%7]
        front(a+.05,b-.05,.31,4.26,63.04,c)
        front(a+.05,b-.05,4.26,15.34,63.04,c)
        front(a-.05,a+.05,.17,15.38,63.117,'rack')
        side(a+.05,63.03,63.117,.17,15.38,'reveal',True)
        side(a-.05,63.117,63.03,.17,15.38,'reveal',True)
    for y in [1.05,2.27,3.35,5.74,6.92,8.2,9.42,10.66,11.9,13.14,14.38]:
        front(-67,56,y-.039,y+.039,63.084,'sill')
        front(-67,56,y-.076,y-.04,63.084,'grille',True)
    panel(-67,56,.066,.36,63.011,63.148,'band')
    panel(-67,56,4.1,5.01,63.02,63.16,'fascia')
    for i in range(1,41):
        x=-67+3*i
        front(x,x+.04,4.105,4.995,63.17,'joint',True)
    for y in [7.33,12.2]:
        for x in range(-65,55,4):
            front(x,x+3.5,y,y+.055,63.052,'safety',True)
    for x in [-58.8,-27.1,2.25]:
        front(x-2.26,x+2.26,.43,4.09,63.133,'frost')
        for i in range(16):
            u=x-2.26+.298*i
            front(u,u+.03,.43,4.09,63.149,'rack',True)
        for i in range(13):
            h=.43+i*.30
            front(x-2.26,x+2.26,h,h+.03,63.154,'rack',True)
    # Pale right-hand return and its continuous low fascia. The raised
    # Korean name, emitted by the original lettering tool, sits on this face.
    panel(33,56,4.12,9.24,62.98,63.5,'fascia')
    for i in range(1,8):
        x=33+23*i/8
        front(x,x+.03,4.16,9.23,63.522,'joint',True)
    for y in [5.32,6.61,7.86,9.11]:
        front(33,56,y,y+.036,63.514,'joint',True)
    panel(30.5,56.08,9.24,9.7,62.98,68.1,'eave')
    for x in [31,35.7,40.5,45.2,49.9,54.6]:
        side(x,63.6,68.08,9.19,9.25,'joint',True)
        flat(x-.41,x+.41,65.87,65.61,9.18,'lite',True)
    # The blank return has a row of low windows, not another door.
    for x in [36.58,43.1,49.73,54.53]:
        front(x-.82,x+.82,.27,4.13,63.153,'fascia')
    for x in [40.3,46.6,52.58]:
        front(x-2,x+2,.59,3.93,63.141,'wing')
        front(x-.06,x+.06,.59,3.93,63.161,'sill',True)
    front(33,56,3.88,4.11,63.22,'lite',True)


def portals():
    # Three glazed vestibules, with the repeated shadow boxes overhead.
    for x in gates:
        panel(x-5.1,x+5.1,4.1,5.18,63.12,67.2,'fascia')
        spans=[(x-5.1,x+5.1)]
        for c in plan['covers']:
            if abs(x-c)<7.7:
                spans=[(x-5.1,c-2.6),(c+2.6,x+5.1)]
        for l,r in spans:
            panel(l,r,8.49,9.28,63.12,67.2,'fascia')
            front(l,r,8.63,8.70,67.226,'joint',True)
        for d in (-1,1):
            u=x+d*4.85
            panel(u-.145,u+.145,5.16,8.54,63.08,63.34,'steel',True)
        front(x-5.02,x+5.02,4.18,4.25,67.222,'joint',True)
        for i in range(-3,4):
            flat(x+i*1.32-.55,x+i*1.32+.55,66.37,65.2,4.085,'coffer',True)
            flat(x+i*1.32-.46,x+i*1.32+.46,66.26,65.32,4.064,'lite',True)
        panel(x-3.77,x+3.77,.086,3.93,63.04,63.184,'reveal')
        for i in range(4):
            u=x-3.5+1.75*i
            depth=63.237 if i in (1,2) else 63.203
            front(u+.04,u+1.71,.19,2.87,depth,'entry')
            front(u+.04,u+1.71,2.99,3.7,63.207,'wing')
            front(u+.078,u+1.68,1.24,1.37,depth+.012,'safety')
            front(u+.078,u+1.68,.14,.32,depth+.012,'sill',True)
            front(u-.035,u+.035,.14,3.74,63.266,'sill')
            side(u+.035,depth,63.266,.14,2.93,'grille',True)
            front(u+.08,u+1.67,2.55,2.61,depth+.012,'rack',True)
        front(x+3.465,x+3.535,.14,3.74,63.266,'sill')
        for dx in [-1,1]:
            panel(x+3.65*dx-.13,x+3.65*dx+.13,.14,3.92,63.17,63.31,'sill')
        panel(x-3.7,x+3.7,2.858,3.02,63.17,63.29,'sill')
        front(x-3.49,x+3.49,3.723,3.81,63.237,'lite')
        front(x-.29,x+.29,2.912,3.086,63.323,'seal',True)
        front(x-.075,x+.075,2.968,3.02,63.339,'safety',True)



def crossings():
    # The original transverse covers retain their spans over the pickup
    # side. Keep a full 5.4 m below each span and support the far end.
    for x in plan['covers']:
        panel(x-2.6,x+2.6,5.4,5.91,63,86,'eave',back=True)
        panel(x-2.58,x+2.58,8.83,9.2,63,86,'eave',back=True)
        panel(x-2.6,x+2.6,-5,9.4,82.4,86,'fascia',back=True)
        # The coloured insets on the outside pier are shallow cladding.
        # Even the side facing the footpath is closed at ground level.
        panel(x-2.625,x+2.625,-5,.54,82.38,86.025,'stem',True,True)
        front(x+2.22,x-2.22,1.05,5.26,82.369,'frost',True)
        for y in [1.02,2.47,3.91,5.26]:
            front(x+2.24,x-2.24,y,y+.074,82.33,'sill',True)
        for d in [-.73,.73]:
            front(x+d+.04,x+d-.04,1.02,5.26,82.34,'rack',True)
        for sign in [-1,1]:
            def clad(depth,z1,z2,y,h,c):
                if sign<0:
                    z1,z2=z2,z1
                side(x+depth*sign,z1,z2,y,h,c,True)
            clad(2.62,82.75,85.65,.92,8.79,'frost')
            for z in [82.72,84.18,85.61]:
                clad(2.66,z,z+.08,.90,8.84,'sill')
            for y in [.86,2.32,3.94,5.35,6.94,8.77]:
                clad(2.64,82.71,85.70,y,y+.083,'steel')
            clad(2.68,82.72,85.70,5.37,5.43,'fire')
            for z in [82.6,85.77]:
                clad(2.64,z,z+.021,.61,9.36,'joint')
            side(x+2.39*sign,63.11,82.4,5.89,8.86,'deck')
            for j in range(12):
                z=63.15+j*1.61
                side(x+2.402*sign,z+.08,z+1.55,5.98,8.73,'wing',True)
                side(x+2.46*sign,z,z+.1,5.91,8.83,'steel',True)
            side(x+2.44*sign,63.1,82.4,7.69,7.81,'sill',True)
            side(x+2.48*sign,63.1,82.4,8.49,8.56,'fire',True)
        for y in [.65,2.2,3.75,5.3,6.85,8.4]:
            front(x-2.58,x+2.58,y,y+.045,86.018,'joint',True)
        front(x-2.08,x+2.08,3.66,8.68,86.04,'wing')
        for d in [-1.37,0,1.37]:
            front(x+d-.045,x+d+.045,3.65,8.7,86.08,'sill',True)
        for z in [70,74,78,81]:
            flat(x-2.46,x+2.46,z+.12,z-.12,5.37,'lite',True)


def returns():
    # The walk to the working gate turns along the two-storey return.
    # Fit the edges of the original twelve window bays on each short side.
    pitch=65.5/12
    for x,out in [(56,1),(-67,-1)]:
        for i in range(12):
            start=-2.5+i*pitch
            if x>0 and start+pitch<=18.6:
                continue
            a,b=max(start+.18,18.63 if x>0 else -2.5),start+pitch-.18
            mid=(a+b)*.5
            def transom(depth,left,right,y,h,c):
                if out<0:
                    left,right=right,left
                side(x+depth*out,left,right,y,h,c,True)
            for low,high in [(1,4.2),(6,9.4)]:
                transom(.111,mid-.044,mid+.044,low,high,'rack')
                transom(.102,a,b,high-.054,high+.043,'sill')
                transom(.099,a,b,high-.78,high-.72,'steel')
                transom(.076,a,b,high-.7,high-.12,'blue' if i%3 else 'panel')
                transom(.088,a+.3,b-.3,high-.37,high-.30,'safety')
            transom(.363,a,b,4.86,4.925,'joint')
            for y in [10.7,12.02,13.34,14.66]:
                transom(.027,a,b,y,y+.03,'joint')
    # Trim the existing open court on three sides. Keep the roof opening.
    for x,out in [(-10,1),(-1,-1)]:
        for i in range(7):
            z=-2.5+i*3.1
            a,b=(z,z+3.1) if out>0 else (z+3.1,z)
            side(x,a,b,.35,15.4,'panel',True)
            side(x+out*.05,z,z+.098,.35,15.4,'rack',True)
        for y in [4.18,9.63,12.6,15.32]:
            side(x+out*.03,-2.5,19.2,y,y+.072,'sill',True)
    front(-1,-10,.35,8,19.18,'frost',True)
    for i in range(1,4):
        u=-10+i*2.25
        front(u+.04,u-.04,.42,15.19,19.12,'rack',True)


def folded_roof():
    for x0,x1 in [(-71,-10),(-1,59.5)]:
        xm=(x0+x1)*.5
        for x in [xm-4.04,xm-2,xm,xm+2,xm+4.04]:
            flat(x-.08,x+.08,15.5,24,20.95,'eave',True)
        for z in [15.47,23.94]:
            flat(xm-4.1,xm+4.1,z,z+.12,20.97,'steel',True)
        # Follow the old folds. Centre is 20.2, eave midpoint 18, corners 16.8.
        for a,b in [(x0,xm),(xm,x1)]:
            for c,d in [(-5.8,32),(32,69.5)]:
                mid=((a+b)*.5,20.24,(c+d)*.5)
                for u,v in [(a,c),(a,d),(b,c),(b,d)]:
                    tube((u,16.87,v),mid,.092,'steel',True,n=4)
                for i in range(-3,4):
                    if i==0:
                        continue
                    f=abs(i)/4
                    x=(a+b)*.5+(b-a)*i/8
                    q=(x,18.024-1.2*f,c)
                    r=(x,20.23-3.4*f,mid[2]-(d-c)*.5*f)
                    for p,t in [(q,r),((x,q[1],d),(x,r[1],2*mid[2]-r[2]))]:
                        face([p,t,(t[0]+.06,*t[1:]),(p[0]+.06,*p[1:])],'side',True)
    # Solar module frames follow the original slope of the two arrays.
    for row in range(3):
        z=-24.5+3.4*row
        for l,r in [(4,28),(31,57)]:
            for i in range(12):
                a=l+(r-l)*i/11
                face([(a,10.73,z),(a,9.93,z+2.6),(a+.06,9.93,z+2.6),(a+.06,10.73,z)],'steel',True)
            flat(l,r,z+1.27,z+1.33,10.33,'sill',True)
    for i in range(7):
        z=-25.2+i
        flat(-18.4,-4.5,z,z+.46,12.44,'stem',True)


def apron():
    # Retain the old two boarding bridges. The working aircraft has its
    # own gate and animated sleeve on the other side (u=71).
    for j in range(40):
        l=-104+4.1*j
        front(l+4.025,l+.095,4.38,8.09,-32.798,'wing' if j%6 in (2,3) else 'blue')
        front(l+4.025,l+.095,7.49,7.60,-32.852,'safety',True)
        front(l+.075,l-.075,4.28,8.41,-32.895,'steel')
        side(l+.075,-32.89,-32.68,4.28,8.41,'reveal',True)
        if j%4==1:
            front(l+3.75,l+.35,4.5,4.76,-32.859,'fire',True)
    for y in [4.26,6.37,8.26]:
        front(60,-104,y,y+.137,-32.909,'sill')
        flat(-104,60,-32.94,-32.6,y+.14,'sill',True)
    for start,pivot,end in [((-74,-32),(-77,-52),(-91,-61)),((19.5,-32),(22,-51),(7.5,-65))]:
        for x,z in [pivot,end]:
            tube((x,7.34,z),(x,7.55,z),2.44,'stem',True,n=12)
        middle=tuple((a+b)*.5 for a,b in zip(pivot,end))
        for a,b,w,count in [(start,pivot,2.8,9),(pivot,middle,3.3,4),(middle,end,2.7,4)]:
            p,q=Vector(a),Vector(b)
            d=q-p
            n=Vector((-d.y,d.x)).normalized()
            for s in [-1,1]:
                for i in range(1,count):
                    c=p+d*i/count+n*((w*.5+.085)*s)
                    e=d.normalized()*.057
                    face([(v.x,y,v.y) for v,y in [(c-e,5.41),(c+e,5.41),(c+e,6.77),(c-e,6.77)]],'steel',True)
                u=p+n*((w*.5+.095)*s)
                v=q+n*((w*.5+.095)*s)
                face([(t.x,y,t.y) for t,y in [(u,6.37),(v,6.37),(v,6.45),(u,6.45)]],'safety',True)


for build in [kerb, canopy, curtain, portals, crossings, folded_roof, apron, returns]:
    before=len(faces)
    build()
    print(build.__name__, sum(len(p)-2 for p in faces[before:]), 'triangles')

mesh=bpy.data.meshes.new('CJJ landside and apron')
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate():
    raise ValueError('Malformed CJJ mesh')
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
