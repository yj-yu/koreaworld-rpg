"""EXCO forecourt, Daegu. Run via node scripts/gen-daegu-details.mjs civic-daegu-exco.

Korea Tourism Organization venue 64 shows the amber rim, glazed return,
tall entrance gallery and dark drum. Syonsi's Daegu EXCO 4 (2011, public
domain) shows splayed supports, white lattice braces and striped paving.
Lighting, door axes, levels and the arrangement of braces are estimates.
No photograph, brand, or visitor information is baked into the model.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf-8'))
paint = plan['colors']
vertices, faces, kinds = [], [], []
NEAR = True


def face(points, colour, near=False):
    # Blender XY = (-v,u) on the original diagonal site grid.
    i = len(vertices)
    vertices.extend((-v,u,h) for u,v,h in points)
    faces.append(tuple(range(i,len(vertices))))
    kinds.append((int(near),paint[colour]))


def front(u,a,b,y,Y,col,near=False):
    face([(u,b,y),(u,a,y),(u,a,Y),(u,b,Y)],col,near)


def side(v,a,b,y,Y,col,near=False):
    face([(a,v,y),(b,v,y),(b,v,Y),(a,v,Y)],col,near)


def lid(a,b,z,Z,y,col,near=False):
    face([(a,z,y),(b,z,y),(b,Z,y),(a,Z,y)],col,near)


def box(a,b,z,Z,y,Y,col,near=False,omit=''):
    if 'w' not in omit:
        front(a,z,Z,y,Y,col,near)
    if 'e' not in omit:
        front(b,Z,z,y,Y,col,near)
    if 's' not in omit:
        side(z,a,b,y,Y,col,near)
    if 'n' not in omit:
        side(Z,b,a,y,Y,col,near)
    if 'b' not in omit:
        lid(a,b,Z,z,y,col,near)
    if 't' not in omit:
        lid(a,b,z,Z,Y,col,near)


def doors(g):
    u,v,y,w = (g[k] for k in ('u','v','y','width'))
    V, v0 = v+w/2, v-w/2
    end=97.04 if u>0 else -62.38 if v>0 else -59.84
    box(u+.12,end,v0,V,y,4+y,'seal',False,'ebsn')
    for j in range(6):
        a,b = v0+j*w/6, v0+(j+1)*w/6
        d=u if j in (2,3) else u+.05
        front(d,a,b,y,y+3.1,'lobby')
        front(u+.02,a,b,y+3.1,y+4,'lobby')
        front(d-.037,a+.04,b-.04,y+1.23,y+1.29,'rail',NEAR)
        front(d-.03,a+.04,b-.04,y+.06,y+.18,'seal',NEAR)
        if j in (2,3):
            s=v+(-.13 if j==2 else .13)
            box(u-.116,u-.026,s-.026,s+.026,y+.81,y+1.72,'rail',NEAR,'ebt')
    for j in range(7):
        s=v0+j*w/6
        front(u-.068,s-.039,s+.039,y,y+4.01,'rail')
        side(s-.04,u-.07,u+.1,y,y+4.01,'frame',NEAR)
    for s in (v0,V):
        a,b=(u+.09,end) if s==v0 else (end,u+.09)
        side(s,a,b,y,y+3.94,'return')
        t=s+(-.044 if s==v0 else .044)
        side(t,a,b,y+3.04,y+3.17,'rail')
        side(t,a,b,y+.03,y+.22,'frame')
        if end-u>2:
            for i in range(1,4):
                d=u+(end-u)*i/4
                side(t,d-.05,d+.05,y+.20,y+3.94,'rail',NEAR)
        box(u-.07,u+.12,s-.058,s+.058,y,y+4.035,'white',False,'ebt')
    front(u-.082,v0,V,y+3.025,y+3.17,'frame')
    box(u-.174,u-.04,v-2,v+2,y+3.08,y+3.265,'seal',False,'et')
    lid(u-.16,u-.07,v+1.8,v-1.8,y+3.065,'lamp',NEAR)
    box(u-.17,end,v0-.05,V+.05,y+3.93,y+4.1,'white',False,'e')
    front(u-.185,v0+.14,V-.14,y+3.95,y+4.01,'lamp',NEAR)
    lid(u-.98,u+.05,v-w*.39,v+w*.39,y+.026,'stripe')
    for j in range(5):
        d=u-.91+j*.16
        lid(d,d+.026,v-w*.39,v+w*.39,y+.045,'frame',NEAR)


def fork(a,b,y,Y,z,w,h,H,col,near=False):
    # A tapered, raked box section. Widen at the knee.
    sides=[(a-w,y),(a+w,y),(b+h,Y),(b-h,Y)]
    for i,(x,q) in enumerate(sides):
        d,t=sides[(i+1)%4]
        face([(x,z-H,q),(x,z+H,q),(d,z+H,t),(d,z-H,t)],col,near)
    for sign in (-1,1):
        face([(x,z+H*sign,q) for x,q in sides[::sign]],col,near)


def north():
    # Five bays, sloping stems beside the walks instead of the former
    # vertical poles. Set a pair of crossed purlins above each post.
    for m in plan['forks']:
        v=m+2.5
        box(-71.73,-70.29,v-.41,v+.41,-1.9,.66,'stone',False,'b')
        fork(-71.08,-72.42,.63,3.85,v,.365,.307,.32,'white')
        fork(-72.42,-74.6,3.85,6.01,v,.306,.24,.32,'white')
        fork(-72.36,-69.14,3.66,5.84,v,.28,.17,.27,'white')
        box(-77.48,-63.8,v-.226,v+.226,5.62,6.1,'white',False,'et')
        box(-77.55,-77.42,v-.22,v+.22,5.65,6.09,'frame',NEAR,'e')
        for j in range(4):
            q=m-1.2+j*2.6
            box(-77.15,-63.88,q-.11,q+.11,5.96,6.25,'white',NEAR,'et')
            lid(-68.62,-66.61,q+.165,q-.165,5.92,'lamp')
        for j in range(3):
            q=m-1.09+j*2.6
            lid(-76.91,-64.49,q,q+2.32,6.043,'glassRoof',NEAR)
        for j in range(4):
            x=-76.79+j*3.93
            box(x,x+.19,m-2,m+7.54,6.13,6.68,'lattice',False,'nt')
            front(x-.01,m-2,m+7.54,6.14,6.203,'frame',NEAR)
    # Amber edge light at the high ledge and its cantilever outriggers.
    box(-57.86,-54.39,4,95,35.12,35.82,'white',False,'eb')
    lid(-57.85,-53,95,4,35.08,'gold')
    front(-57.89,4,95,35.19,35.67,'gold')
    for i in range(15):
        v=4.2+i*6.46
        box(-57.77,-53.05,v-.124,v+.124,34.87,35.13,'bronze',False,'et')
        front(-62.72,v-.082,v+.082,.12,5.03,'frame')
    for j in range(51):
        v=4.2+j*1.8
        if not any(abs(v-g['v'])<g['width']/2+.12 for g in plan['gates'][:3]):
            front(-62.58,v,v+.08,.2,5,'rail',NEAR)
    front(-62.59,4,95,3.76,3.91,'frame')
    front(-62.59,4,95,.2,.42,'stone')


def south():
    # The angled wall of the old map plan is shared with the roof.
    def edge(v,o=0):
        return -55+31*(v-3)/149-o

    def panel(a,b,y,Y,d,col,near=False):
        face([(edge(b,d),b,y),(edge(a,d),a,y),(edge(a,d),a,Y),(edge(b,d),b,Y)],col,near)

    panel(-146,3,-8,19.56,0,'white')
    for i in range(34):
        v=-146+i*149/34
        V=v+149/34
        glass = v>-74
        for j,(a,b) in enumerate([(.85,5.7),(6.25,10.45),(11.04,15.6),(16.16,18.91)]):
            if not glass and j==3:
                continue
            n=i+j*4
            col='ice' if glass and n%5<2 else 'aqua' if n%3==0 else 'glass'
            panel(v+.084,V-.084,a,b,.072,col)
            panel(v+.04,V-.04,a+.19,a+.27,.14,'frame',NEAR)
            if glass:
                mid=(v+V)*.5
                panel(mid-.048,mid+.048,a,b,.17,'frame',NEAR)
        if glass:
            panel(v-.036,v+.115,.68,18.96,.213,'lattice')
    for y in (5.72,10.47,15.62,19.19):
        panel(-146,3,y,y+.17,.15,'frame')
    # Overhanging white cornice on the glazed link beside the drum.
    for v,y,k,d in [(-66,18.78,19.62,'white'),(-64,18.57,18.74,'lamp')]:
        panel(v,2.93,y,k,1.92,d)
    face([(edge(-66),-66,18.79),(edge(-66,1.94),-66,18.79),
          (edge(3,1.94),3,18.79),(edge(3),3,18.79)],'soffit')
    face([(edge(-66),-66,19.56),(edge(3),3,19.56),
          (edge(3,1.94),3,19.56),(edge(-66,1.94),-66,19.56)],'white')
    for i in range(21):
        v=-65+i*3.25
        lid(edge(v,1.86),edge(v),v+.22,v-.22,18.747,'lamp',NEAR)
    box(-70.42,-59.16,-37.84,-22.16,5.45,6.34,'white',False,'e')
    lid(-70.36,-60.14,-22.24,-37.76,5.42,'soffit')
    front(-70.44,-37.78,-22.22,5.5,5.69,'frame')
    for i in range(10):
        v=-37.36+i*1.63
        lid(-69.78,-64.1,v+.062,v-.062,5.382,'frame',NEAR)
        lid(-69.75,-68.94,v+.127,v-.127,5.354,'lamp')

    # Close the old gap between the two roofs. It lies under their seam.
    box(-55,38,2.94,4.18,-6,19.62,'glass',False,'snt')


def drum():
    u,v=plan['drum']
    n=32
    def point(t,y,d=0):
        r=22.67+.092*max(y,0)+d
        return u+math.cos(t*math.tau/n)*r,v+math.sin(t*math.tau/n)*r,y

    def patch(t,T,y,Y,d,col,near=False):
        face([point(t,y,d),point(T,y,d),point(T,Y,d),point(t,Y,d)],col,near)

    for j in range(n):
        patch(j,j+1,-7,0,.01,'stone')
        patch(j,j+1,0,1.32,0,'seal')
        for i,(a,b) in enumerate([(1.32,5.32),(5.32,10.41),(10.41,15.63),(15.63,20.96)]):
            patch(j,j+1,a,b,0,'aqua' if (i+j)%5==0 else 'glass')
            patch(j,j+1,a,a+.14,.088,'frame')
            if 6<=j<=27:
                patch(j,j+1,a+.25,a+.93,.014,'dark',NEAR)
                patch(j+.49,j+.51,a,b,.185,'frame',NEAR)
        patch(j,j+1,20.74,21.25,.12,'white')
        patch(j,j+1,20.61,20.74,.14,'ice')
        # Opposing diagonals run over the glass panels. Split each rail
        # once to follow the increasing radius of the upper storeys.
        for k in (-1,1):
            for s in range(2):
                y=1.17+s*9.8
                t=j+k*s
                face([point(t-.027,y,.295),point(t+.027,y,.295),
                      point(t+k+.027,y+9.8,.295),point(t+k-.027,y+9.8,.295)],
                     'lattice',k<0 and not 6<=j<=25)


def square():
    for slab in plan['faces']:
        face(slab,'concrete')
    # The KTO night view and public 2011 north view show alternating
    # paving bands on the long western approach. Keep the bends flush.
    for z,Z,level in [(12,60,.34),(-54,-14,1.04)]:
        for j in range((Z-z)//3):
            v=z+.27+j*3
            for x in (-83.75,-76.35):
                lid(x,x+6.19,v,v+.046,level+.021,'stripe',NEAR)
            for x,d in [(-83.51,1.42),(-79.36,1.17),(-74.41,.76)]:
                lid(x,x+d,v+.15,v+.84,level+.028,'stripe',NEAR)
        for x in (-83.9,-83.55,-78.4,-76.28,-73.65):
            lid(x,x+.052,z,Z,level+.023,'stripe',NEAR)
    for g in plan['gates']:
        u,v,y=g['u'],g['v'],g['y']
        if u<0:
            for k in range(3):
                a=v-.27+k*.23
                lid(-83.78,u-1.03,a,a+.12,y+.039,'line',NEAR)


bpy.ops.wm.read_factory_settings(use_empty=True)
square()
north()
south()
drum()
for g in plan['gates']:
    doors(g)
mesh=bpy.data.meshes.new('EXCO west and east entrances')
mesh.from_pydata(vertices,[],faces)
if mesh.validate():
    raise ValueError('Invalid EXCO mesh')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()
out=[]
for tri in mesh.loop_triangles:
    pts=[]
    for i in tri.vertices:
        x,y,z=mesh.vertices[i].co
        pts.append([round(y,6),round(-x,6),round(z,6)])
    out.append([*kinds[tri.polygon_index],*pts])
dst.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
