"""Changwon Seongsan Art Hall, foreground in local metres, built by writeArtHall.

Viewed as architectural references only. No imagery, lettering or event signs
are packed. Front elevation and side plaza: Korea Tourism Organization
https://tong.visitkorea.or.kr/cms/resource/06/3584506_image2_1.jpg
https://tong.visitkorea.or.kr/cms/resource/03/3584503_image2_1.jpg
Night at the side plaza and the neighbouring wing: Changwon Cultural Foundation
https://www.cwcf.or.kr/cwcf/cwcf_sungsan_intro.asp
https://www.cwcf.or.kr/facility/facility_sungsan.asp
Esri World Imagery 18/103629/224776 and 18/103630/224776 and the existing
ODbL outline establish the alignment. Depth, heights below the stage tower,
slab joints, risers, lights and truss spacing are estimates. The vertical steel
forms below the roof opening are original abstract shapes.
"""
from math import cos, sin, pi
from pathlib import Path
import json
import sys
import bpy
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
plan=json.loads(Path(args[0]).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
verts,faces,labels=[],[],[]
GLASS,LIGHT=1,2
PALE,PINK,ROSE,SHADE=0xC5BDBB,0xAB807C,0x976965,0x766867
METAL,STEEL,INK,OPAL=0xC4C6C2,0x69777D,0x21343A,0xFFE2A8
EDGE,TRUSS=0x777979,0xD1D3D1
low,high,step=(plan[k] for k in ['apron','high','step'])


def face(points,col,mat=0,near=False):
    pts=list(points)
    faces.append(tuple(range(len(verts),len(verts)+len(pts))))
    verts.extend((x,-z,h) for x,z,h in pts)
    labels.append((int(near),mat,col))


def wall(a,b,y,h,col,mat=0,near=False):
    face([(*a,y),(*b,y),(*b,h),(*a,h)],col,mat,near)


def front(l,r,z,y,h,col,mat=0,near=False):
    wall((l,z),(r,z),y,h,col,mat,near)


def flat(l,r,a,b,y,col,mat=0,near=False):
    face([(l,a,y),(l,b,y),(r,b,y),(r,a,y)],col,mat,near)


def bar(l,r,z0,z1,y,h,col,mat=0,near=False,closed=False):
    front(l,r,z1,y,h,col,mat,near)
    for x in [l,r]:
        wall((x,z0),(x,z1),y,h,col,mat,near)
    flat(l,r,z0,z1,h,col,mat,near)
    if closed:
        front(r,l,z0,y,h,col,mat,near)
        flat(l,r,z1,z0,y,col,mat,near)


def spindle(x,z,y,profile,n=8,near=False):
    def at(i,r,h):
        a=2*pi*i/n
        return (x+r*cos(a),z+r*sin(a),y+h)
    for (r,h,*_),(R,H,c,*m) in zip(profile,profile[1:]):
        for i in range(n):
            p=[at(i,r,h),at(i+1,r,h),at(i+1,R,H)]
            if not r:p.pop(1)
            if R:p.append(at(i,R,H))
            face(p,c,m[0] if m else 0,near)


def beam(a,b,r,col,near=True,n=3,mat=0):
    a,b=Vector(a),Vector(b)
    f=(b-a).normalized()
    u=f.cross(Vector((0,0,1)) if abs(f.z)<.95 else Vector((1,0,0))).normalized()
    v=f.cross(u)
    def offset(j):
        return (u*cos(2*pi*j/n)+v*sin(2*pi*j/n))*r
    for i in range(n):
        p,q=offset(i),offset(i+1)
        face([a+p,a+q,b+q,b+p],col,mat,near)


def apron():
    # The central approach and both ends remain step free. The shallow
    # flanking kerbs are at the square edge, several metres from the doors.
    flat(-26.5,18.4,43.2,63.1,low,0x9F897B)
    flat(-12,14.2,43.2,58.4,high,0xAA9887)
    for l,r in [(-12,0),(6,14.2)]:
        flat(l,r,58.4,58.94,high-step,0xC9BDB1)
        front(l,r,58.4,high-step,high,0x86796C)
        front(l,r,58.94,low,high-step,0x938B7E)
        for z,h in [(58.4,high),(58.94,high-step)]:
            flat(l,r,z-.11,z,h+.008,0xDFD3BF,near=True)
    face([(0,58.4,high),(0,62.6,low),(6,62.6,low),(6,58.4,high)],0xB6A393)
    for x in [0,6]:
        face([(x,58.4,low),(x,58.4,high),(x,62.6,low)],0x857970)
        face([(x-.047,58.4,high+.01),(x-.047,62.6,low+.01),
              (x+.047,62.6,low+.01),(x+.047,58.4,high+.01)],PALE)
    for x,t in [(-12,-16.2),(14.2,18.4)]:
        face([(x,43.2,high),(x,58.4,high),(t,58.4,low),(t,43.2,low)],0xAFA493)
        face([(x,58.4,low),(x,58.4,high),(t,58.4,low)],0x8D7C69)
    for i in range(15):
        z=48.3+i*.706
        flat(-11.98,14.17,z,z+.017,high+.005,0x75665E,near=True)
    for i in range(37):
        x=-11.92+i*.719
        flat(x,x+.019,47.2,58.37,high+.006,0x736A62,near=True)
    for x in [-11.8,-8.7,-.9,6.9,13.9]:
        flat(x-.09,x+.09,47.3,58.29,high+.008,0xCDC2AF)
    for z in [51.8,55.4,58.1]:
        flat(-11.99,14.19,z,z+.14,high+.009,0xDCD4BF)
    for x,z in plan['doors']:
        flat(x-2.44,x+2.44,z+.14,z+1.39,high+.012,0x4D5050)
        for i in range(8):
            v=z+.2+i*.153
            flat(x-2.42,x+2.42,v,v+.021,high+.019,STEEL,near=True)
    for x in [-25,-22,-19,-16,-13,-10,-7,-4,-1,7,10,13,16]:
        flat(x,x+.062,59.06,63.07,low+.006,0xBCA599,near=True)
    for l,r in [(-26.5,-.18),(6.16,18.38)]:
        for z in [59.82,61.47,62.66]:
            flat(l,r,z,z+.156,low+.01,0xD6C1AD)
    front(-26.5,18.4,63.1,-.21,low,0x756653)


def flanks():
    for l,r in plan['wings']:
        # Pale granite over alternating rose and pale bands. Poster frames
        # stay empty. No logos, text, advertising or ornamental stand-ins.
        bar(l,r,35.94,43.2,-8,6.9,ROSE)
        bar(l,r,35.94,43.2,6.9,21.26,PALE)
        bar(l,r,35.94,43.2,21.26,23.55,PINK)
        for y,h,c in [(1.03,.27,PALE),(1.96,.27,PALE),(2.89,.27,PALE),
                      (3.82,.27,PALE),(4.75,.27,PALE),(5.68,.27,PALE),(6.61,.27,PALE),
                      (11.61,1.09,PINK),(22.17,.06,SHADE),(23.32,.13,SHADE)]:
            front(l,r,43.226,y,y+h,c)
            for x in [l-.017,r+.017]:
                wall((x,36),(x,43.2),y,y+h,c,near=True)
        for i in range(1,12):
            x=l+(r-l)*i/12
            front(x,x+.024,43.245,.3,23.5,0x856E6D,near=True)
        for i in range(1,24):
            y=i*.97
            front(l,r,43.244,y,y+.029,0x917F7E,near=True)
        m=(l+r)/2
        bar(m-3.83,m+3.83,43.21,43.36,12.77,20.83,0x8D9292)
        for j,c in enumerate([0x537077,0x506A72,0x4E666E,0x475C6A]):
            front(m-3.59,m+3.59,43.381,12.98+j*1.91,14.89+j*1.91,c)
        for x in [m-3.82,m+3.68]:
            bar(x,x+.14,43.33,43.54,12.75,20.87,METAL,near=True)
        for y in [12.74,20.75]:
            bar(m-3.88,m+3.88,43.32,43.57,y,y+.14,METAL,near=True)
        for i in range(12):
            x=m-3.55+i*.61
            front(x,x+.022,43.401,13,20.6,0x7A8D91,near=True)
        for y in [12.45,21.1]:
            for x in [m-3.33,m,m+3.33]:
                bar(x-.15,x+.15,43.26,43.55,y,y+.104,0x656765,near=True)
                front(x-.10,x+.10,43.563,y+.012,y+.044,OPAL,LIGHT,True)


def glass():
    # Sixteen chords share the same endpoints with the collision curve.
    # Dark, continuous transoms replace the former concrete colonnade.
    g=plan['glass']
    for i,(a,b) in enumerate(zip(g,g[1:])):
        for j in range(8):
            t=6.9+1.875*j
            shade=[0x154956,0x18657C,0x277F9F,0x3497B3,0x1F88A8,0x1579A2,0x136E9C,0x146B92][j]
            wall(a,b,t,t+1.875,shade+0x030403*((i*3+j)%4),GLASS)
            wall((a[0],a[1]+.024),(b[0],b[1]+.024),t,t+.073,0x243D4D,near=j%2==1)
        wall((a[0],a[1]+.032),(b[0],b[1]+.032),21.82,22.1,0x314653)
        wall((a[0]-.029,a[1]+.038),(a[0]+.029,a[1]+.038),6.9,21.96,0x243942)
        if i%4==2:
            front(a[0]+.059,a[0]+.096,a[1]+.066,7.1,21.8,0x7697A3,GLASS,True)
        face([(*a,22.1),(*b,22.1),(b[0],35.9,22.1),(a[0],35.9,22.1)],0x7A998A)
        face([(*a,6.9),(*b,6.9),(b[0],35.9,6.9),(a[0],35.9,6.9)],0x746765)
    for x in [-14.8,20.8]:
        wall((x,35.9),(x,43.2),6.9,22.1,STEEL)
    front(-14.8,20.8,35.9,17.1,22.1,0xA5918E)
    for l,r in [(-14.8,-8.7),(14.7,20.8)]:
        q=[l+(r-l)*i/4 for i in range(5)]
        for x,t in zip(q,q[1:]):
            a,b=(x,47.6-4.4*((x-3)/17.8)**2),(t,47.6-4.4*((t-3)/17.8)**2)
            wall(a,b,-4,6.9,ROSE)
            for k in range(7):
                y=1.03+.93*k
                wall((x,a[1]+.021),(t,b[1]+.021),y,y+.27,PALE)


def doors():
    for x,z in plan['piers']:
        bar(x-1.01,x+1.01,43.2,z,-.5,7.16,0xAA827E)
        bar(x-.63,x+.63,z,z+.12,.3,5.7,0xA0807B)
        front(x-.6,x+.6,z+.137,5.63,5.71,SHADE,near=True)
        for j in range(3):
            y=.98+j*.93
            front(x-1,x+1,z+.017,y,y+.25,PALE)
            front(x-.62,x+.62,z+.135,y,y+.25,PALE,near=True)
            for u in [x-1.023,x+1.023]:
                wall((u,45.52),(u,z),y,y+.25,PALE,near=True)
    for (x,z),edge in zip(plan['doors'],plan['canopies']):
        # Shallow curved aluminium soffit and a full-depth stone vestibule.
        a,b=3.57,4.32
        face([(*p,a) for p in edge],0x878D92)
        face([(*p,b) for p in edge],0x727A7F)
        for i,p in enumerate(edge):
            q=edge[(i+1)%len(edge)]
            wall(p,q,a,b,0xAAB3B9)
            wall((p[0],p[1]+.012),(q[0],q[1]+.012),b-.108,b-.041,0xD2D6D8,near=True)
            if 2<=i<=11:
                front(p[0]-.017,p[0]+.017,p[1]+.018,a,b,STEEL,near=True)
        for k in [-2,-1,0,1,2]:
            flat(x+k-.099,x+k+.099,z+1.3,z+1.57,a-.019,OPAL,LIGHT)
        front(x-2.95,x+2.95,z,high,6.92,0x153641,GLASS)
        front(x-2.95,x+2.95,z+.012,b,6.92,0x264F5F,GLASS)
        for u in [-2.46,-1.23,0,1.23,2.46]:
            bar(x+u-.061,x+u+.061,z,z+.126,high,3.46,0xCBD2D3)
            front(x+u-.026,x+u+.026,z+.038,b,6.88,0x283E49,near=True)
        for y in [high,2.74,3.39]:
            bar(x-2.54,x+2.54,z,z+.14,y,y+.093,METAL)
        front(x-2.4,x+2.4,z+.057,2.94,2.994,0xEBC884,LIGHT)
        for i in range(4):
            l=x-2.46+i*1.23
            front(l+.073,l+1.16,z+.022,.45,2.72,[0x16353D,0x28464F][i%2],GLASS)
            front(l+.117,l+1.09,z+.032,1.52,1.57,0x849697,near=True)
            front(l+.065,l+1.18,z+.056,.43,.59,0xA2A8A6,near=True)
            m=l+(.2 if i%2 else 1.03)
            bar(m-.023,m+.023,z+.17,z+.226,1.04,1.89,METAL,near=True,closed=True)
            for h in [1.1,1.79]:
                bar(m-.034,m+.034,z+.025,z+.184,h,h+.049,STEEL,near=True)
        for k in [-1,1]:
            u=x+k*2.88
            wall((u,z),(u,z+.89),.34,a,0x655659)
            front(u-.025,u+.025,z+.9,.34,a,METAL,near=True)


def furniture():
    # Two fluted circular bowls in the gaps between adjacent entrance bays.
    for x,z in plan['bowls']:
        spindle(x,z,high,[(.39,0),(.31,.12,STEEL),(.55,.28,PALE),(.59,.48,METAL),
                  (.55,.52,PALE),(0,.52,0x554E40)],10)
        for j in range(3):
            a=j*2*pi/3
            spindle(x+.225*cos(a),z+.225*sin(a),high+.51,[(.24,0),(.266,.093,0x435F4C),
                    (0,.21,0x65755B)],5,True)
    # Narrow timber seats set in the opaque bays of the side plaza.
    for x,z in plan['benches']:
        bar(x-.30,x+.27,z-1.21,z+1.21,.445,.54,0x8C6042,closed=True)
        bar(x+.205,x+.31,z-1.21,z+1.21,.65,.93,0x875336,closed=True)
        for a in [-.18,-.035,.11]:
            flat(x+a,x+a+.016,z-1.21,z+1.21,.546,0x493D36,near=True)
        for a in [-.86,.86]:
            for b in [-.226,.21]:
                bar(x+b-.04,x+b+.04,z+a-.05,z+a+.05,low,.47 if b<0 else .98,
                    0x383F40,closed=True)
            bar(x-.31,x+.3,z+a-.04,z+a+.04,.38,.45,INK,near=True,closed=True)
            beam((x-.24,z+a,.44),(x-.24,z+a,.76),.042,INK,True,4)
            beam((x-.24,z+a,.76),(x+.25,z+a,.76),.042,INK,True,4)
    # Openwork above the right centre pier. Four stacked, twisted cages
    # suggest the vertical accent in the photograph without copying artwork.
    x,z=plan['piers'][2]
    z-=.19
    spindle(x,z,7.11,[(.52,0),(.52,.19,STEEL),(0,.19,METAL)],8)
    beam((x,z,7.27),(x,z,15.64),.071,0x687F81,False,4)
    for tier in range(4):
        y=7.3+2.04*tier
        shade=[0x5BAAAA,0x825447,0x80A9AC,0x8C8669][tier]
        r=.91-.065*tier
        def point(i,h,r):
            a=i*pi/2+.22+tier*.47
            return (x+cos(a)*r,z+sin(a)*r,y+h)
        for i in range(4):
            a,b=point(i,1.06,r),point(i+1,1.06,r)
            beam(point(i+.4,0,.11),a,.076,shade,False)
            beam(a,point(i-.4,2.04,.11),.064,METAL,False)
            beam(a,b,.053,shade,True)
            beam(point(i-.4,.37,.44),point(i+.69,1.69,.52),.049,shade,True)


def square():
    flat(-62,-26.5,-19,39,low,0x916D5E)
    flat(-49,-26.5,39,58.4,low,0x9A7562)
    # Connect the square to the parking side without raising the roads.
    # Slopes and the taper at the return follow the in-game terrain.
    for pts in plan['approach']:
        face(reversed(pts),0x997864)
    face([plan['approach'][0][0],(-49,39,low),(-62,39,low)],0x735B50)
    front(-62,-26.5,-19,-.28,low,0x735B50)
    for i in range(47):
        x=-61.9+.75*i
        flat(x,x+.017,-18.92,38.98 if x<-49 else 58.38,low+.005,0x73594E,near=True)
    for i in range(102):
        z=-18.9+.75*i
        flat(-62 if z<39 else -49,-26.54,z,z+.021,low+.007,0x75584D,near=True)
    for x in [-59.2,-54,-50.2,-45.3,-40.5,-35.1,-29.5]:
        flat(x,x+.24,-18.97,39 if x<-49 else 58.32,low+.012,0x594941)
    for i in range(14):
        z=-17.6+5.7*i
        flat(-62 if z<38.8 else -49,-26.53,z,z+.16,low+.012,0x675248)
    for x,z in plan['poles']:
        spindle(x,z,low,[(.166,0),(.145,.23,INK),(.057,.34,STEEL),(.057,3.6,INK)],6)
        spindle(x,z,low,[(.067,3.56),(.31,3.89,OPAL,LIGHT),(.43,3.924,STEEL),
            (.43,4.02,0x455050),(0,4.09,0x424849)],8)


def truss():
    # The perforated space frame spans to the existing adjoining building.
    # The central two bays in each direction are deliberately left open.
    x,z=plan['feature']
    nx,nz=8,8
    def pos(i,j,top=True):
        return (x+4.77*(i-4),z+4.22*(j-4),18.86 if top else 16.84)
    def lattice(i,j,u,v,upper):
        beam(pos(i,j,upper),pos(u,v,upper),.104 if upper else .083,TRUSS,False,4)
    for i in range(9):
        spans=[(0,3),(5,8)] if i==4 else [(0,8)]
        for a,b in spans:
            lattice(i,a,i,b,True)
            lattice(a,i,b,i,True)
    for i in [.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5]:
        spans=[(.5,2.5),(5.5,7.5)] if 3<i<5 else [(.5,7.5)]
        for a,b in spans:
            lattice(i,a,i,b,False)
            lattice(a,i,b,i,False)
    for i in range(nx):
        for j in range(nz):
            if 3<=i<=4 and 3<=j<=4: continue
            p=pos(i+.5,j+.5,False)
            for u,v in [(0,0),(1,0),(1,1),(0,1)]:
                beam(pos(i+u,j+v),p,.077,TRUSS,True)
            if j in [1,6] and i%2==1:
                spindle(p[0],p[1],p[2]-.22,[(0,0),(.18,.06,OPAL,LIGHT),(.18,.23,STEEL)],6,True)
    for x in [-62.5,-26.89]:
        bar(x-.21,x+.21,-13.6,20.55,16.52,17.02,METAL,closed=True)
        for j in range(5):
            t=-12.5+7.99*j
            beam((x,t,16.65),(x,t+.69,18.85),.102,TRUSS,False,4)
    # Keep the recess in the main wall clear at head height.
    for j in range(3):
        z=-9+j*12
        bar(-27.48,-26.45,z-.18,z+.18,14.26,16.66,PALE,closed=True)
        bar(-63.46,-61.14,z-.21,z+.21,16.44,16.9,PALE,closed=True)


def centre():
    # Low circular stone seat and open guard framing the centre of the court.
    x,z=plan['feature']
    spindle(x,z,low,[(3.98,0),(3.98,.37,0xAE9B88),(4.1,.41,0xD1C7B9),
        (4.1,.53,0xCBC6BF),(0,.53,0x496F70)],20)
    spindle(x,z,low,[(4,.54),(4,1.05,0x477073,GLASS),(4.07,1.06,STEEL),
                       (4.07,1.15,METAL)],20)
    for i in range(12):
        a=i*pi/6
        beam((x+4.02*cos(a),z+4.02*sin(a),.51),(x+4.02*cos(a),z+4.02*sin(a),1.23),
            .047,METAL,True,3)
    # Three basalt-toned blades and a pair of folded bronze loops.
    for j in range(3):
        t=2*pi*j/3
        C,S=cos(t),sin(t)
        def point(r,a,h):
            return (x+C*r-S*a,z+S*r+C*a,h)
        strip=[(.79,-.43),(1.37,-.5),(1.58,.19),(1.12,.5),(.79,.44)]
        for k,p in enumerate(strip):
            q=strip[(k+1)%len(strip)]
            face([point(*p,.58),point(*q,.58),point(*q,13.4+.61*q[1]),point(*p,13.4+.61*p[1])],
                 [0x343133,0x47373A,0x675043,0x413D3C,0x696466][k])
        face([point(*p,13.4+.61*p[1]) for p in strip],0x9D8E79)
    for sign,h in [(1,4.98),(-1,10.57)]:
        def at(i,r,y):
            a=i*pi/8
            return x+r*cos(a),z+r*sin(a),h+y+1.62*sign*sin(a)
        for i in range(16):
            face([at(i,1.67,-.34),at(i+1,1.67,-.34),at(i+1,1.67,.34),at(i,1.67,.34)],
                 [0xA9906F,0x968774,0x71685D][i%3])
            face([at(i,1.67,.34),at(i+1,1.67,.34),at(i+1,1.34,.34),at(i,1.34,.34)],
                 0xD1BE99,near=True)
    for i in range(4):
        a=pi/2*i+.41
        spindle(x+2.2*cos(a),z+2.2*sin(a),.58,[(.16,0),(.16,.1,STEEL),(0,.12,OPAL,LIGHT)],6,True)


for fn in [apron,flanks,glass,doors,furniture,square,truss,centre]:
    count=sum(len(f)-2 for f in faces)
    fn()
    print('Seongsan',fn.__name__,sum(len(f)-2 for f in faces)-count)
mesh=bpy.data.meshes.new('Seongsan Art Hall forecourt and theatre')
mesh.from_pydata(verts,[],faces)
mesh.update()
if mesh.validate() or len(mesh.polygons)!=len(labels):
    raise ValueError('Invalid theatre geometry')
obj=bpy.data.objects.new(mesh.name,mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()


def game(i):
    x,y,z=mesh.vertices[i].co
    return [round(x,5),round(z,5),round(-y,5)]


out=[[*labels[t.polygon_index],*(game(i) for i in t.vertices)] for t in mesh.loop_triangles]
Path(args[1]).write_text(json.dumps(out,separators=(',',':')))
