"""Daejeon Arts Center. Exterior only, authored in Blender from public views.

Run scripts/regional-landmarks/chungcheong/daejeon-civic.mjs arts-daejeon-center.
All heights in the plan are relative to streamed terrain. X is east, Z south.
The last step converts to Blender's Z up, then back to model-local positions.
"""
import json
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

source, target = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
SKY, FACADE, END, DOOR, FRAME, SILVER, ROCK = range(1, 8)
STEP, TREAD, RED, PALE, SOFFIT, BLUE, LAMP, LEAF = range(8, 16)
H, TOP, ARC = plan['deck'], plan['top'], plan['arc']
RISE, RUN, N = plan['rise'], plan['run'], plan['steps']
BASE, STREET = plan['base'], H - RISE*N
C = (plan['x'], plan['z'])
RAD = pi/180


def quad(points, slot, shade=7, fine=False, uv=(0, 0, 1, 1)):
    if isinstance(uv[0], (int, float)):
        x, y, u, v = uv
        uv = [(x, y), (u, y), (u, v), (x, v)]
    assert len(points) == len(uv) and 0 <= shade <= 7
    parts[int(fine)].append((points, slot, shade, uv))


def p(t, r, y, side=0, centre=C):
    c, s = cos(t*RAD), sin(t*RAD)
    return (centre[0]+c*r-s*side, y, centre[1]+s*r+c*side)


def skin(a, b, r, lo, hi, mat, shade=7, fine=False, uv=(0, 0, 1, 1), centre=C, top=None):
    q = r if top is None else top
    quad([p(b,r,lo,centre=centre), p(a,r,lo,centre=centre),
          p(a,q,hi,centre=centre), p(b,q,hi,centre=centre)], mat, shade, fine, uv)


def deck(a, b, inside, outside, y, mat, shade=7, fine=False, down=False, centre=C):
    u, v = (outside, inside) if down else (inside, outside)
    quad([p(a,u,y,centre=centre), p(b,u,y,centre=centre),
          p(b,v,y,centre=centre), p(a,v,y,centre=centre)], mat, shade, fine)


def panel(t, r, w, lo, hi, mat, shade=7, fine=False, off=0):
    quad([p(t,r,lo,w+off), p(t,r,lo,off-w), p(t,r,hi,off-w), p(t,r,hi,w+off)], mat, shade, fine)


def column(t, r, depth, w, lo, hi, mat, shade=7, fine=False, rim=False):
    a, b = r-depth, r+depth
    panel(t, b, w, lo, hi, mat, shade, fine)
    panel(t, a, -w, lo, hi, mat, shade-1, fine)
    for m, n, d in [(a,b,w), (b,a,-w)]:
        quad([p(t,m,lo,d), p(t,n,lo,d), p(t,n,hi,d), p(t,m,hi,d)], mat, shade-1, fine)
    if rim:
        quad([p(t,a,hi,-w), p(t,a,hi,w), p(t,b,hi,w), p(t,b,hi,-w)], mat, shade, fine)


def rod(start, end, radius, mat=SILVER, fine=False, n=5, shade=7):
    """Tubes. Ends are seated in the next bend, shaving off hidden caps."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * radius
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    for l, r in zip(ring, ring[1:] + ring[:1]):
        quad([a+l, a+r, b+r, b+l], mat, shade, fine)


def balustrade(point):
    # Only the ends are guarded. The centre of the photographed steps is clear.
    length = (N-1)*RUN
    for i in (0, 4, 7, 10, 14):
        y = H-(i+.5)*RISE
        rod(point(i*RUN,y-.14),point(i*RUN,y+.94),.039,n=5)
    for off in (.49, .94):
        start, end = H-.5*RISE+off, H-(N-.5)*RISE+off
        for a,b,c,d in [(-.42,start,0,start), (0,start,length,end), (length,end,length+.42,end)]:
            rod(point(a,b),point(c,d),.045 if off>.8 else .024, fine=off<.8)
    for u,y in [(-.42,H-.5*RISE+.94),(length+.42,H-(N-.5)*RISE+.94)]:
        rod(point(u,y-.22),point(u,y),.045)


def apron():
    # The curved flight is 12 planar stair sectors. Their nosings coincide
    # with the step quantiser in the game, including the two end sectors.
    for i in range(12):
        a, b = i*ARC, (i+1)*ARC
        quad([p(a,0,H),p(b,25,H),p(a,25,H)], PALE, 6, uv=[(.5,0),(0,1),(1,1)])
        for k,(r0,r1) in enumerate([(25,30.75),(30.75,36.5),(36.5,TOP)]):
            deck(a,b,r0,r1,H,PALE,5+k)
        for j in range(N):
            r, h = TOP+j*RUN, H-j*RISE
            skin(a,b,r+(.012 if j==0 else 0),h-RISE,h,STEP,7 if j%3 else 6)
            if j<N-1:
                deck(a,b,r,r+RUN,h-RISE,TREAD)
            if i in (0,11) and j:
                t, u, v = (0,r-RUN,r) if i==0 else (90,r,r-RUN)
                quad([p(t,u,-1),p(t,v,-1),p(t,v,h),p(t,u,h)],ROCK,5)
        deck(a,b,r,BASE,STREET,RED)
        skin(a,b,BASE,-1,STREET,STEP,5)
    for t in (0,90):
        balustrade(lambda u,y:p(t,TOP+u,y))
        r = TOP+(N-1)*RUN
        u, v = (r,BASE) if t==0 else (BASE,r)
        quad([p(t,u,-1),p(t,v,-1),p(t,v,STREET),p(t,u,STREET)], STEP)
    # The narrow straight flight beside the half-moon skylight.
    a, b, z = plan['lower'], plan['upper'], plan['wing']
    for j in range(N):
        v, y = z+j*RUN, H-j*RISE
        f = v+.012 if j==0 else v
        quad([(a,y-RISE,f),(b,y-RISE,f),(b,y,f),(a,y,f)],STEP)
        q = v+(RUN if j<N-1 else 1.92)
        quad([(a,y-RISE,q),(b,y-RISE,q),(b,y-RISE,v),(a,y-RISE,v)],
             TREAD if j<N-1 else RED)
        for x,l,r in [(a,v,q),(b,q,v)]:
            quad([(x,-1,l),(x,-1,r),(x,y-RISE,r),(x,y-RISE,l)], ROCK)
    quad([(a,-1,q),(b,-1,q),(b,STREET,q),(a,STREET,q)],STEP,5)
    for x in (a,b):
        balustrade(lambda u,y:(x,y,u+z))


def foyer():
    # One continuous reflection, including the flight visible behind the
    # curtain wall. The window joints follow the curve, the reflection does not.
    r = plan['drum']
    for i in range(36):
        a, b = 5*i, 5*i+5
        cell=0 if i<6 else 1 if i<12 else 2 if i<18 else i//6%3
        u = (i%6)/6
        skin(a,b,r,H, H+3.72,BLUE,5)
        skin(a,b,r,H+3.72,H+4.24,SILVER,5)
        skin(a,b,r,H+4.24,16.44, SKY+cell, 7 if i<19 else 5,
             uv=(1-u-1/6,0,1-u,1))
        # Slender mullions continue above the outer canopy.
        for t in (a,a+2.5):
            panel(t,r+.028 if t==a else r+.007,.034,H+4.24,16.42,FRAME,7,True)
        for y in (8.18,9.81,11.44,13.07,14.7):
            skin(a,b,r+.039,y,y+.047,SILVER,4,True)
        skin(a,b,r+.15,16.38,16.65,SILVER)
        deck(a,b,r-.12,r+.15,16.38,FRAME,down=True)
        if i>=18:
            skin(a,b,r+.02,H,H+.19,SILVER,4)
            continue
        # Pale recessed beam behind the ashlar arcade, closed outer doors.
        skin(a,b,r+.26,H+2.56,H+3.29,ROCK)
        deck(a,b,r-.05,r+.26,H+2.56,SOFFIT,down=True)
        skin(a,b,30.73,H+3.69,H+4.3,ROCK)
        deck(a,b,25.34,30.73,H+3.69,SOFFIT,down=True)
        deck(a,b,r-.05,30.73,H+4.3,SILVER,6)
        skin(a,b,30.76,H+3.66,H+3.71,SILVER,7,True)
        if i%3==1:
            deck(a+1,b-1,r+2,29.15,H+3.66,LAMP,6,True,True)
    for t in range(0,91,15):
        column(t,plan['post'],.39,.37,H,H+3.71,ROCK)
        for j in range(9):
            lo=H+.024+j*.408
            tone=7 if j%3 else 6
            column(t,plan['post'],.442,.415,lo,lo+.34,ROCK,tone,True)
            # Splayed edges catch light on the rough courses.
            for i in range(4):
                angle=t+90*i
                x,y,z=p(t,plan['post'],lo)
                q=.442 if i%2==0 else .415
                w=.415 if i%2==0 else .442
                quad([p(angle,q,lo+.34,w,(x,z)),p(angle,q,lo+.34,-w,(x,z)),
                      p(angle,q-.06,lo+.38,-w+.06,(x,z)),p(angle,q-.06,lo+.38,w-.06,(x,z))],
                     TREAD,tone,True)
    for t in (0,90):
        for i in range(4):
            column(t,26.01+1.044*i,.522,.278,H,H+3.71,ROCK,6)
        for j in range(8):
            y=H+.39*(j+1)
            for a in (-.295,.295):
                quad([p(t,25.44,y,a),p(t,29.8,y,a),p(t,29.8,y+.045,a),p(t,25.44,y+.045,a)],
                     FRAME,4,True)
    for t in (7.5,82.5):
        for i in range(4):
            q=(i-1.5)*1.115
            panel(t,r+.08,.545,H,H+2.55,DOOR,6,off=q)
            panel(t,r+.10,.025,H,H+2.55,SILVER,7,True,q+.55)
            rod(p(t,r+.18,H+.74,q+.37),p(t,r+.18,H+1.54,q+.37),.034,fine=True,n=4)


def vestibule(t):
    # A closed cylindrical windbreak. Four leaves under a satin eyebrow.
    r, rim = plan['glass'], plan['brim']
    x, _, z = p(t,plan['door'],H)
    centre=(x,z)
    for i in range(10):
        a, b = t-90+i*18, t-72+i*18
        # One reflected entrance and a continuous lintel across ten panes.
        skin(a,b,r,H,H+2.45,DOOR,7 if 2<i<7 else 5,
             uv=(1-(i+1)/10,0,1-i/10,1),centre=centre)
        skin(a,b,r+.024,H,H+.095,SILVER,6,True,centre=centre)
        skin(a,b,r+.024,H+2.13,H+2.18,SILVER,6,True,centre=centre)
        # Both the top and soffit are closed. No image or lettering is used.
        quad([(x,H+2.86,z),p(b,rim,H+2.86,centre=centre),p(a,rim,H+2.86,centre=centre)],
             SILVER,uv=[(.5,0),(0,1),(1,1)])
        deck(a,b,r-.15,rim,H+2.45,SOFFIT,down=True,centre=centre)
        skin(a,b,rim,H+2.45,H+2.84,SILVER,uv=(1-(i+1)/10,0,1-i/10,1),centre=centre,top=rim-.055)
        skin(a,b,rim+.01,H+2.43,H+2.5,FRAME,6,True,centre=centre)
        skin(a,b,rim-.053,H+2.84,H+2.88,SILVER,7,True,centre=centre)
        rod(p(a,r+.025,H,centre=centre),p(a,r+.025,H+2.45,centre=centre),.047,n=4)
    for angle in (t-20,t-16,t+16,t+20):
        def handle(d,y):
            return p(angle,r+d,H+y,centre=centre)
        rod(handle(.122,.69),handle(.122,1.56),.029,fine=True)
        for h in (.76,1.49):
            rod(handle(-.04,h),handle(.122,h),.017,n=4,fine=True)
    # Glazed side return. Its unlettered teal panel is integral to the frame.
    a = t+7.05
    panel(a,25.71,.35,H+.16,H+2.37,BLUE,7)
    for off in (-.32,.32):
        panel(a,25.74,.026,H+.16,H+2.37,SILVER,6,True,off)


def mast():
    # Five small metal hoods in the stepped forecourt, from the plaza view.
    x, _, z = p(*plan['lamp'],STREET)
    rod((x,STREET,z),(x,9.41,z),.112,n=8)
    rod((x,STREET,z),(x,.52,z),.194,n=8)
    for j in range(5):
        a=72*j
        cx, _, cz = p(a,.54,0,centre=(x,z))
        rod((x,9.06,z),(cx,9.06,cz),.061,n=4)
        for k in range(6):
            u,v=60*k,60*k+60
            skin(u,v,.33,8.93,9.33,SILVER,centre=(cx,cz),top=.23)
            quad([(cx,8.95,cz),p(u,.32,8.93,centre=(cx,cz)),p(v,.32,8.93,centre=(cx,cz))],
                 LAMP,uv=[(.5,0),(0,1),(1,1)])
            quad([(cx,9.48,cz),p(v,.23,9.33,centre=(cx,cz)),p(u,.23,9.33,centre=(cx,cz))],
                 SILVER,uv=[(.5,0),(0,1),(1,1)])


def terrace_trees():
    # The existing semicircular skylight stays clear of the planted ledge.
    # Tapered limbs lean out over it. Only the planter touches the walk.
    x0,x1,z0,z1 = 1.72, 11.32, 29.95, 34.51
    for lo,hi,off,mat in [(H,H+.72,0,ROCK),(H+.72,H+.82,.08,TREAD)]:
        pts=[(x0-off,z0-off),(x1+off,z0-off),(x1+off,z1+off),(x0-off,z1+off)]
        for (x,z),(u,v) in zip(pts,pts[1:]+pts[:1]):
            quad([(x,lo,z),(x,hi,z),(u,hi,v),(u,lo,v)],mat)
        if off:
            quad([(x,hi,z) for x,z in pts[::-1]],LEAF,4)

    def crown(cx,y,cz,length,height,az,shade,detail):
        # Asymmetric plates break up the sky cut-out. Low silhouettes stay
        # with the trunks even outside the close range.
        rings=[]
        for j in range(2):
            ring=[]
            for k in range(7):
                t=360/7*k
                q=length*(1-.31*j)*(.91+.13*sin((2*t+az)*RAD))
                dy=height*(j*.82+.18*cos((3*t+az)*RAD))
                ring.append(p(az,q*cos(t*RAD),y+dy,.75*q*sin(t*RAD),(cx,cz)))
            rings.append(ring)
        a,b=rings
        for i in range(7):
            j=(i+1)%7
            quad([a[j],a[i],b[i],b[j]],LEAF,shade-1+i%2,detail)
            for ring,h,tone in [(a,-.31,shade-3),(b,1.14,shade)]:
                edge = (i,j) if h<0 else (j,i)
                quad([(cx,y+h*height,cz),*(ring[n] for n in edge)],LEAF,tone,detail,
                     [(.5,.3),(0,1),(1,1)])

    for j,(x,z,d) in enumerate([(3.36,31.5,4.73),(6.81,32.36,5.9),(9.5,31.34,4.9)]):
        delta = (j-1)*.46-.08
        root, bend = (x,H+.78,z),(x+delta,H+d*.51,z+.19)
        rod(root,bend,.143,LEAF,n=6,shade=2)
        top=(x-delta,H+d,z-.11)
        rod(bend,top,.085,LEAF,n=5,shade=3)
        crown(*top,1.79,.89,45*j+10,7,False)
        for i,t in enumerate([63+67*j,173+23*j,297+28*j,42-41*j]):
            tip=p(t,1.54,H+d*.65+i*.41,centre=(x,z))
            rod(bend,tip,.079-i*.011,LEAF,n=4,shade=3,fine=i>1)
            crown(*tip,1.65-i*.12,.72-i*.052,t+32,6+i%2,i>1)


def skylight():
    # Bronze-blue cap above the side descent, using the existing glazing box.
    for i in range(5):
        a,b=42.19+2.65*i,44.62+2.65*i
        for x,q,v in [(14.582,a,b),(18.018,b,a)]:
            quad([(x,H+0.13,q),(x,H+0.13,v),(x,4.042,v),(x,4.042,q)],BLUE,6,True)
            quad([(x,H,q),(x,H,v),(x,H+.13,v),(x,H+.13,q)],FRAME,5,True)
        for u in [14.574,18.026]:
            rod((u,H,a),(u,4.132,a),.047,n=4,fine=True)
        quad([(14.64,4.083,b),(17.97,4.083,b),(17.97,4.083,a),(14.64,4.083,a)],BLUE,7,True)
    for z,x,u in [(55.518,14.58,18.02),(41.982,18.02,14.58)]:
        quad([(x,H,z),(u,H,z),(u,4.044,z),(x,4.044,z)],BLUE,7,True)
        for k in range(5):
            v=x+(u-x)*k/4
            rod((v,H,z),(v,4.06,z),.043,n=4,fine=True)
    for j in range(10):
        a, b = 90+18*j, 108+18*j
        quad([(14,3.215,44),p(b,6.28,3.215,centre=(14,44)),p(a,6.28,3.215,centre=(14,44))],
             BLUE,5,True,uv=[(.5,0),(0,1),(1,1)])
        rod((14,3.235,44),p(a,6.33,3.235,centre=(14,44)),.06,n=4,fine=True)


def rim():
    # Rolled leading edges at the two fine ends of the existing ship hull.
    for x,direction in [(-17.5,-1),(65.2,1)]:
        for i in range(5):
            a, b = (i/5-.5)*pi, ((i+1)/5-.5)*pi
            u,v=x+.20*direction*cos(a),x+.20*direction*cos(b)
            y,w=24.8+.2*sin(a),24.8+.2*sin(b)
            quad([(u,y,-31.8),(u,y,34.4),(v,w,34.4),(v,w,-31.8)],SILVER,7,True)
    for i in range(36):
        a,b=5*i,5*i+5
        skin(a,b,25.53,16.57,17.98,ROCK,5,True)
        skin(a,b,25.69,16.49,16.57,SILVER,5,True)


apron()
skylight()
foyer()
rim()
terrace_trees()
for azimuth in plan['gates']:
    vestibule(azimuth)
mast()


def make_mesh(faces, name):
    # Keep every UV seam until triangulation. The common exporter later
    # welds only corners with matching normal, colour and texture coordinates.
    mesh = bpy.data.meshes.new(name)
    verts, indices = [], []
    for points, *_ in faces:
        indices.append(tuple(range(len(verts),len(verts)+len(points))))
        verts.extend((x,-z,y-plan["pivot"]) for x,y,z in points)
    mesh.from_pydata(verts, [], indices)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid theatre mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="theatre surfaces")
    for face in mesh.polygons:
        _, slot, _, coords = faces[face.index]
        for j, (a, b) in zip(face.loop_indices, coords):
            uv.data[j].uv = ((slot % 4 * 64 + 2 + a*59)/255, 1 - (slot//4 * 64 + 61 - b*59)/255)
    mesh.calc_loop_triangles()
    rows = []
    for face in mesh.polygons:
        nx, nz, ny = face.normal
        for j in face.loop_indices:
            x, z, y = mesh.vertices[mesh.loops[j].vertex_index].co
            u, v = uv.data[j].uv
            rows.append([x, y, -z, nx, ny, -nz, faces[face.index][2], round(255*u), round(255*(1-v))])
    print(name, len(mesh.loop_triangles), "triangles")
    return [rows, [j for tri in mesh.loop_triangles for j in tri.loops]]


meshes = [make_mesh(group, name) for group, name in zip(parts, ("Round foyer and plaza", "Entry details"))]
target.write_text(json.dumps(meshes, separators=(",", ":")))
