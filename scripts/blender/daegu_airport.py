"""Build the Daegu terminal's kerb wall in Blender. See airport-front.mjs.

The clock, boarding strip and both wings are the game's. The two photographs
show the steel work above the glass and the blue awnings. Spans and shades
here are fitted to the existing 88 m central hall, in metres.
"""
import json
from math import cos, sin, pi
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector


src, dst = map(Path, argv[argv.index('--')+1:])
data = json.loads(src.read_text(encoding='utf8'))
paint = data['paint']
section = data['section']
vertices, faces, layers = [], [], []


def face(points, material, fine=False):
    # Local game coordinates (along the frontage, up, out) to Blender.
    start = len(vertices)
    vertices.extend((u, -v, h) for u, h, v in points)
    faces.append(tuple(range(start, len(vertices))))
    layers.append((int(fine), paint[material] if isinstance(material, str) else material))


def pane(a, b, h, top, v, material, fine=False):
    face([(a,h,v), (b,h,v), (b,top,v), (a,top,v)], material, fine)


def rail(a, b, h, H, v, V, material, fine=False, ends=False):
    # Fascia with an upper edge and a visible underside. The back meets
    # the wall. Close the two returns only on projecting ends.
    pane(a,b,h,H,V,material,fine)
    face([(a,H,v), (a,H,V), (b,H,V), (b,H,v)], material, fine)
    face([(a,h,v), (b,h,v), (b,h,V), (a,h,V)], material, fine)
    if ends:
        for u,x,y in [(a,v,V),(b,V,v)]:
            face([(u,h,x),(u,h,y),(u,H,y),(u,H,x)], material, fine)


def rod(path, radius, material, fine=False, sides=4):
    # Parallel-transported cross sections keep the arched ties smooth at
    # bends. The ends embed in a chord or in a projecting edge beam.
    line = list(map(Vector,path))
    axis = Vector((0,1,0))
    last = None
    for i,p in enumerate(line):
        d = (line[min(i+1,len(line)-1)] - line[max(0,i-1)]).normalized()
        if abs(axis.dot(d)) > .99:
            axis = Vector((0,0,1))
        side = d.cross(axis).normalized()
        axis = side.cross(d)
        rim = []
        for j in range(sides):
            theta = 2*pi*(j+.5)/sides
            rim.append(p+radius*(axis*cos(theta)+side*sin(theta)))
        if last is not None:
            for j in range(sides):
                face([last[j-1],last[j],rim[j],rim[j-1]],material,fine)
        last = rim


def soffit(v):
    for (a,y),(b,z) in zip(section,section[1:]):
        if a <= v <= b:
            return y+(z-y)*(v-a)/(b-a)
    raise ValueError('Outside the roof')


def curtain_wall():
    # A dark horizontal truss band wraps over the pale blue departure
    # glass. Keep the long, uninterrupted reflections visible from a taxi.
    shades = ['bay','tint','bay','sky','tint','bay','sky']
    for i in range(32):
        a = -44+2.75*i
        b = a+2.75
        pane(a,b,.15,4.52,21,'lower' if i%3 else 'shaded')
        pane(a,b,4.52,12.8,21,shades[i%7])
        pane(a,b,12.8,soffit(21),21,'upper')
        pane(a,a+.075,.43,12.8,21.034,'seal',i%2==1)
        pane(a+.075,a+.095,4.6,12.76,21.043,'rim',True)
        pane(a+1.353,a+1.393,12.86,18.52,21.058,'seal',True)
        pane(a+.09,b-.03,7.78,7.806,21.044,'skyline',True)
        if i%4 in [0,1]:
            pane(a+.26,b-.46,11.14,11.207,21.046,'upperLight',True)
    for h in [2.8,7.7,10.24,15.55]:
        pane(-44,44,h,h+.052,21.071,'seal',h<4 or h>13)
    rail(-44,44,.156,.45,21,21.086,'granite')
    rail(-44,44,4.38,4.54,21,21.25,'shadow')
    for u in [-43.88,43.88]:
        rod([(u,.16,21),(u,soffit(21),21)],.19,'pearl',sides=10)
    # Lower panes include a dark skirt and a narrow reflection from the
    # roadway. The vestibules cover the three interruptions in the skirt.
    for a,b in [(-43.8,-32.1),(-21.9,-5.1),(5.1,21.9),(32.1,43.8)]:
        pane(a,b,.49,.96,21.078,'shade',True)
        pane(a,b,1.36,1.426,21.08,'muted',True)
        pane(a,b,2.19,2.216,21.082,'amber',True)


def trusses():
    # Seventeen posts at the base of the overhang and sixteen deep
    # cross-braced panels. Their upper chord supports the rafters.
    rail(-44,44,12.59,12.87,21,21.7,'truss')
    rail(-44,44,12.56,12.61,21.68,21.74,'bronze',True)
    for h in [17.24,18.14]:
        rail(-44,44,h,h+.21,21,21.78,'truss',h>18)
    for i in range(17):
        u = 5.47*(i-8)
        rod([(u,12.72,21.52),(u,soffit(21.52),21.52)],.207,'truss')
        if i < 16:
            rod([(u,12.75,21.3),(u+5.47,17.32,21.3)],.107,'bronze')
            rod([(u,17.32,21.55),(u+5.47,12.75,21.55)],.105,'bronze')
            pane(u+2.59,u+2.88,14.89,15.2,21.65,'steel',True)
        line=[(u,soffit(v)-.14,v) for v in (21.42,25.55,28.89)]
        rod(line,.21,'rib',i%2==1)
        if i%2:
            continue
        # Curved diagonal in front of the glass. Preserve the silhouette
        # in the distance model. Add the forked seats only at close range.
        arc=[]
        for j in range(7):
            t=j/6
            arc.append((u,12.71+(soffit(28.68)-12.89)*t+.50*sin(pi*t),21.59+7.09*t))
        rod(arc,.153,'bronze',sides=6)
        for j in (2,4):
            _,h,v=arc[j]
            rod([arc[j],(u,soffit(v)-.11,v)],.067,'steel',True)
        for k in (-1,1):
            rod([arc[3],(u+k*.48,soffit(25.35)-.09,25.35)],.062,'bronze',True)
    # Purlins and narrow corrugations in the shadow of the overhang.
    for i in range(1,9):
        v=21.52+.902*i
        y=soffit(v)
        rail(-44.53,44.53,y-.245,y+.012,v-.105,v+.095,'rib',i%2==1,True)
    for i in range(64):
        u=-44+(i+.5)*88/64
        for a,b in [(21.05,25.55),(25.55,28.9)]:
            face([(u,soffit(a)-.024,a),(u+.055,soffit(a)-.024,a),
                  (u+.055,soffit(b)-.024,b),(u,soffit(b)-.024,b)],'shade',True)
    rail(-44.6,44.6,soffit(29)-.074,soffit(29)+.004,28.74,29.028,'steel',False,True)
    for i in range(1,32):
        u=-44.6+i*89.2/32
        pane(u-.015,u+.015,soffit(29)+.01,soffit(29)+.584,29.017,'seam',True)


def vestibule(u):
    # Thin fixed sidelights, paired automatic leaves and a continuous
    # recessed head. No post or handle intrudes beyond the walk collision
    # margin. The working check-in is on the existing eastern wing.
    rail(u-5.01,u+5.01,3.17,3.84,20.99,21.245,'pearl',False,True)
    pane(u-5,u+5,.15,3.17,21.119,'seal')
    pane(u-5,u+5,2.63,3.10,21.15,'threshold')
    pane(u-4.91,u+4.91,3.33,3.57,21.263,'shadow',True)
    rail(u-4.87,u+4.87,3.104,3.158,21.18,21.226,'line')
    for k in range(8):
        a=u-5+k*1.25
        sliding=k%4 in (1,2)
        v=21.158 if sliding else 21.191
        pane(a+.026,a+1.227,.19,2.53,v,'door' if sliding else 'fixed')
        pane(a+.04,a+1.22,.231,.47,v+.016,'kick',True)
        pane(a+.04,a+1.22,.886,.95,v+.012,'frost',True)
        pane(a+.04,a+1.22,1.453,1.509,v+.012,'frost',True)
        for j in range(4):
            x=a+.205+.28*j
            pane(x-.036,x+.036,1.56,1.633,v+.012,'frost',True)
        if not sliding:
            pane(a+.175,a+.29,.48,2.51,v+.009,'reflect',True)
            pane(a+.292,a+.334,.48,2.51,v+.009,'amber',True)
        pane(a-.038,a+.038,.15,3.116,21.219,'frame')
        pane(a-.038,a-.017,.19,2.5,21.24,'pearl',True)
        pane(a+.015,a+1.228,.164,.22,21.22,'steel',True)
    pane(u+4.95,u+5.04,.15,3.116,21.219,'frame')
    rail(u-5.04,u+5.04,2.53,2.66,21.10,21.25,'steel')
    for s in [-1,1]:
        a=u+s*2.5
        rail(a-.225,a+.225,2.60,2.71,21.235,21.284,'seal',True,True)
        pane(a-.064,a+.064,2.622,2.656,21.295,'signal',True)
        pane(a-1.1,a+1.1,3.399,3.448,21.276,'guide',True)


def canopy(a,b,n,front,peak):
    # The higher, gently arched roof overlaps its lower neighbours. No
    # pillar fragments across the sidewalk. Cantilevers root in the wall.
    def y(u):
        t=(2*u-a-b)/(b-a)
        return 6.32-.68*t*t if peak else 4.99-.25*t*t

    def point(u,v,d):
        return (u,y(u)-d-.093*(v-21)/(front-21),v)

    for i in range(n):
        l=a+(b-a)*i/n
        r=a+(b-a)*(i+1)/n
        mat='roofsky' if i%3 else 'roofshade'
        face([point(l,21,0),point(l,front,0),point(r,front,0),point(r,21,0)],mat)
        face([point(l,21,.096),point(r,21,.096),point(r,front,.096),point(l,front,.096)],'diffuser')
        for start,end,tint in [(-.01,.32,'blue'),(.31,.386,'steel')]:
            face([point(l,front,end),point(r,front,end),point(r,front,start),point(l,front,start)],tint)
        face([point(l,front-.26,.386),point(r,front-.26,.386),
              point(r,front,.386),point(l,front,.386)],'shade',True)
        face([point(l,front+.012,.044),point(r,front+.012,.044),
              point(r,front+.012,.012),point(l,front+.012,.012)],'glint',True)
        rod([point(l,21,-.006),point(l,front,-.006)],.061,'rim',True)
        rod([point(l,front-.52,.13),point(r,front-.52,.13)],.072,'steel',True)
        if i%2==0:
            rod([point(l+.2,front-1.38,.117),point(r-.2,front-1.38,.117)],.075,'line')
        # Open Warren truss, visible in silhouette at the edge of the
        # elevated centre canopy. A deep lower rail catches warm light.
        d=.84 if peak else .57
        rod([point(l,front-.33,d),point(r,front-.33,d)],.087,'rim',not peak)
        steps=4 if peak else 2
        for j in range(steps):
            u=l+(r-l)*j/steps
            v=l+(r-l)*(j+1)/steps
            rod([point(u,front-.33,d if j%2 else .125),
                 point(v,front-.33,.125 if j%2 else d)],.056,'steel',True)
    # Return end caps.
    for u,v,V in [(a,21,front),(b,front,21)]:
        face([point(u,v,.35),point(u,V,.35),point(u,V,0),point(u,v,0)],'blue')
    for i in range(n//2+1):
        u=a+(b-a)*i/(n//2)
        d=.84 if peak else .57
        rod([point(u,21.06,d),point(u,front-.28,d)],.106,'steel')
        rod([point(u,21.04,-1.51),point(u,front-.34,.11)],.07,'steel',True)
        rod([point(u,21.15,.12),point(u,front-.25,.12)],.092,'rim',True)
        for j in range(4):
            v=21.15+(front-21.45)*j/4
            V=v+(front-21.45)/4
            rod([point(u,v,d if j%2 else .13),point(u,V,.13 if j%2 else d)],.048,'steel',True)


def walk():
    # Stay behind the white edge line of the existing game road. The
    # lamps light the stone under the canopy as well as the glass itself.
    def slab(a,b,v,V,h,tint,fine=False):
        face([(a,h,v),(a,h,V),(b,h,V),(b,h,v)],tint,fine)
    slab(-44,44,21.24,30.20,.119,'stone')
    for j in range(-28,29):
        u=j*1.536
        slab(u-.014,u+.014,21.27,30.2,.13,'grout',True)
    for j in range(1,7):
        v=21.25+j*1.26
        slab(-44,44,v,v+.024,.131,'grout',True)
    slab(-44,44,29.87,30.19,.137,'granite')
    for u in [-27,0,27]:
        slab(u-5.02,u+5.02,21.23,21.56,.154,'frame')
        slab(u-4.96,u+4.96,21.56,22.87,.141,'mat')
        for k in range(9):
            v=21.64+.141*k
            slab(u-4.96,u+4.96,v,v+.025,.155,'shade',True)
    pane(-44,44,.033,.13,30.20,'granite')


curtain_wall()
trusses()
for x in [-27,0,27]:
    vestibule(x)
canopy(-44,-11.60,12,27.95,False)
canopy(11.60,44,12,27.95,False)
canopy(-13.55,13.55,10,29.50,True)
walk()

mesh=bpy.data.meshes.new('Daegu arrivals, arched awnings and roof steelwork')
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate():
    raise ValueError('Check the terminal mesh')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()


def game(i):
    x,y,z=mesh.vertices[i].co
    return round(x,5),round(z,5),round(-y,5)


dst.write_text(json.dumps([[*layers[t.polygon_index],*map(game,t.vertices)]
                           for t in mesh.loop_triangles],separators=(',',':')),encoding='utf8')
