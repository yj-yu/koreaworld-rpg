"""Daegu Art Museum. New west entrance, lawn and curtain-wall assemblies.

Generate with node scripts/gen-daegu-details.mjs daegu-art-museum.
Sources in ../lib/daegu/artmuseum.mjs. Only the proportions and visible
structure inform this model. Depths, bays, paving, trees and lights are
estimates. There is no copied signage or representation of a sculpture.
"""
import json
from math import cos, sin, pi, tau
from pathlib import Path
import sys

import bpy

source, output = sys.argv[sys.argv.index("--") + 1:]
g = json.loads(Path(source).read_text())
F, angle = g["floor"], g["angle"]
site = (0,0,-angle)
# From the north, x=-u and depth=-v. From the west, x=v, depth=-u.
north, west = (0,0,pi-angle), (0,0,-pi/2-angle)
vertices, faces, colours = [], [], []

white, ivory, ash = 0xE0E0DB, 0xD3D2CB, 0xADAFAF
steel, frame, joint, dark = 0xC4C9CB, 0x87959F, 0x858785, 0x262F36
warm, shadow = 0xFFDEA0, 0x4E5660
blue = (0x1F3547,0x254055,0x29465C,0x304B60,0x355469,0x43647E,0x4F687B,0x495F78)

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


def curtain(frame, a, b, z, rows, start, end, count, top=14.73):
    # Long reflecting horizontal ribbons, cool sky above the dark glazing.
    # Dark bands between the louvres remain legible from the far camera.
    bottom = F+.12
    h = (top-bottom)/rows
    w = (b-a)/count
    for i in range(count):
        x, r = a+i*w, a+(i+1)*w
        first = start(i)
        for j in range(first, rows):
            y = bottom + h*j
            shade = min(7, max(0,int((j/rows)**.74*7)+(i*19+j//4*3)%3-1))
            wall(frame, blue[shade], x,r,y,y+h,z)
        # Recessed upright seals, with a narrower silver cap seen on edge.
        if i:
            y = bottom+h*max(first,start(i-1))
            wall(frame, dark,x-.095,x+.095,y,top,z+.015)
            box(frame, steel,x-.044,x+.044,y,top,z+.033,z+.143,True,"bdu")
    for j in range(rows+1):
        y = bottom+h*j
        left,right = end(j)
        if left >= right:
            continue
        wall(frame, dark, left,right,y-.101,y+.035,z+.019,True)
        box(frame, steel,left,right,y-.024,y+.053,z+.062,z+.249,j%2==1,"blr")
        if j%2==1:
            wall(frame, frame_colour(j),left,right,y-.021,y+.038,z+.16)
    wall(frame, ivory,a,b,top,top+.21,z+.015)


def frame_colour(j):
    return 0xB8BBBD if j%4==1 else 0xA9B0B5


def atrium():
    # Full-height exposed north-west corner and the upper ribbon above
    # the planted roof. The rear end wall sits 7 m inside the end blades.
    a, b, limit = -20.83, 59.82, -g["back"]
    # A split at the porch reveals the full height behind the last fin.
    bottom=F+.12
    h=(14.73-bottom)/21
    curtain(north,limit,b,41.88,21,lambda i:0,lambda j:(limit,b),9)
    curtain(north,a,limit,41.88,21,lambda i:11,lambda j:(a,limit) if j>=11 else (0,0),18)
    wall(north,dark,a,limit,3.42,bottom+h*11,41.88)
    wall(north,shadow,limit,b,-15,bottom,41.88)
    wall(north,ivory,-22,a,3.4,15.9,42)
    wall(north,ivory,b,61,-15,15.9,42)
    wall(north,white,a,b,14.73,15.9,42)
    for x in (a,b):
        box(north,ash,x-.025,x+.025,3.4 if x<0 else bottom,14.73,41.84,42.04,False,"ud")
    for j in range(1,27):
        x = a+(b-a)*j/27
        wall(north,joint,x-.022,x+.022,14.74,15.9,42.016,True)
    for j in range(1,15):
        y=F+j*1.61
        wall(north,joint,b,61,y,y+.03,42.019,True)
        if y>4.6:
            wall(north,joint,-22,a,y,y+.03,42.019,True)
    # Wrap the finned glass around the west end below the recessed roof.
    a,b=-37.3,-21
    wall(west,shadow,a,b,-15,F+.12,54)
    curtain(west,a,b,53.9,19,lambda i:0,lambda j:(a,b),6,12.41)


def doors(centre,width):
    # Brushed frames, cool fixed panes, paired moving leaves with a warm
    # reveal, shadowed kickplates and two handles per pair.
    z=-g["back"]
    a,b=centre-width/2,centre+width/2
    wall(west,dark,a,b,F,F+3.42,z)
    cuts=[a+.12,centre-1.20,centre,centre+1.20,b-.12]
    for i,(left,right) in enumerate(zip(cuts,cuts[1:])):
        col=(0x224355,0x435C67,0x3C5865,0x233B4F)[i]
        wall(west,col,left,right,F+.135,F+2.63,z+.047)
        wall(west,blue[1+i],left,right,F+2.75,F+3.33,z+.047)
        wall(west,steel,left,right,F+.064,F+.151,z+.077,True)
        wall(west,ash,left,right,F+1.03,F+1.077,z+.077,True)
    for x in cuts:
        box(west,steel,x-.04,x+.04,F+.03,F+3.37,z+.052,z+.129,False,"bud")
    for h in (.012,2.626,3.303):
        box(west,ash if h<1 else steel,a,b,F+h,F+h+.083,z+.05,z+.18,False,"blr")
    for s in (-1,1):
        x=centre+s*.181
        for h in (.88,1.44):
            box(west,shadow,x-.03,x+.03,F+h,F+h+.034,z+.04,z+.241,True,"bf")
        box(west,white,x-.021,x+.021,F+.78,F+1.58,z+.214,z+.261,True,"b")
    box(west,dark,centre-1.25,centre+1.25,F+2.86,F+3.03,z+.11,z+.32,True,"b")
    panel(west,warm,[(x,F+2.851,w) for x,w in
                    ((centre-1.1,z+.2),(centre+1.1,z+.2),(centre+1.1,z+.29),(centre-1.1,z+.29))],True)
    slab(west,0x60666A,centre-1.39,centre+1.39,z+.19,z+1.42,F+.018,True)
    for j in range(5):
        slab(west,0x343B40,centre-1.35,centre+1.35,z+.23+j*.24,z+.26+j*.24,F+.028,True)


def portico():
    toe, rear = -g["west"], -g["back"]
    fins, half = g["fins"], g["thickness"]/2
    ceiling=g["soffit"]
    # The slab wraps into a white fascia with a dark, continuous reveal.
    box(west,ash,-61,-42,ceiling,4.38,rear,toe,False,"ub")
    for a,b,col in ((ceiling,3.68,ivory),(3.68,3.98,dark),(3.98,4.38,white)):
        wall(west,col,-61,-42,a,b,toe+.016)
    wall(west,ivory,-42,-32.4,-14,4.38,toe)
    wall(west,shadow,-61,-42,-14,F,rear)
    for i,x in enumerate(fins):
        left,right=x-half,x+half
        box(west,ivory,left,right,F,ceiling,rear,toe,False,"bud")
        wall(west,white,left,right,F,4.16,toe+.041)
        wall(west,ash,left,right,F,F+.17,toe+.056,True)
        # Shadow under the soffit and individual joints on the deep returns.
        for u,sgn in ((left,-1),(right,1)):
            def lining(col,l,r,y0,y1,d=.02):
                panel(west,col,[(u+sgn*d,y,z) for (y,z) in
                               ((y0,l),(y0,r),(y1,r),(y1,l))],True)
            lining(0x908F8C,rear,toe,ceiling-.35,ceiling,.014)
            for j in (1,2):
                z=rear+(toe-rear)*j/3
                lining(joint,z-.011,z+.011,F,ceiling)
            for j in range(1,10):
                y=F+j*1.186
                lining(joint,rear,toe,y,y+.024)
        for j in range(1,10):
            y=F+j*1.186
            wall(west,joint,left,right,y,y+.024,toe+.061,True)
        a=right
        b=fins[i+1]-half if i+1<len(fins) else -42
        y0=F+3.42 if i<2 else F
        wall(west,ivory if i<2 else blue[0],a,b,y0,ceiling-1.51,rear)
        wall(west,dark,a,b,ceiling-1.51,ceiling,rear)
        if i<2:
            doors((a+b)/2,b-a)
            for j in range(3):
                y=F+4.63+j*1.23
                wall(west,joint,a,b,y,y+.026,rear+.032,True)
        else:
            for j in range(1,4):
                x=a+(b-a)*j/4
                wall(west,steel,x-.04,x+.04,F,ceiling,rear+.037)
            for j in range(1,8):
                y=F+j*1.19
                wall(west,frame,a,b,y,y+.074,rear+.035,True)
        for j in range(1,5):
            z=rear+j*(toe-rear)/5
            slab(west,shadow,a,b,z-.017,z+.017,ceiling-.022,True)
        for x in (a+.21*(b-a),b-.21*(b-a)):
            for z in (rear+1.27,toe-.99):
                slab(west,dark,x-.18,x+.18,z-.18,z+.18,ceiling-.04,True)
                slab(west,warm,x-.102,x+.102,z-.102,z+.102,ceiling-.055,True)


def paving():
    slate=0x8D9190
    for a,b,d,e in (g["court"],g["path"]):
        box(site,slate,a,b,F-.23,F,d,e,False,"d")
    # Alternating stone bands frame the route. The lighter field turns
    # east into the sheltered door bays, with grass outside that route.
    stones=(0xBEBDB8,0xC6C5BE,0xB7B9B7,0xC2C2BF,0xCECCC4,0xC1BEB5)
    for i in range(13):
        z=-42-2*i
        for j in range(9):
            a,b=-46.6+j*1.6,min(-45+j*1.6,g["back"])
            if j>=5 and z<=-60:
                continue
            if i%4==1:
                slab(site,0x9C9E9D,a,b,z-2,z-1.33,F+.009)
            slab(site,stones[(i*3+j*7+i*j)%6],a+.018,b-.018,
                 z-(1.303 if i%4==1 else 1.98),z-.017,F+.012,True)
    slab(site,0x657B3F,-51.2,-46.6,-64.8,-46.2,F+.014)
    slab(site,0x688041,-38.6,-32.75,-64.8,-61.02,F+.014)
    for a in (-46.68,-38.62):
        slab(site,ash,a,a+.1,g["path"][2],-61,F+.023,True)


def sapling(x,z,height,seed):
    # Three splayed stakes and compact crowns, as seen at either side
    # of the paved path. The specific positions and species are estimated.
    def branch(p,q,r,t,c,fine=False,n=5):
        a,b=[],[]
        for j in range(n):
            dx,dz=cos(tau*j/n),-sin(tau*j/n)
            a.append((p[0]+r*dx,p[1],p[2]+r*dz))
            b.append((q[0]+t*dx,q[1],q[2]+t*dz))
        for j in range(n):
            i=(j+1)%n
            panel(site,c,(a[j],a[i],b[i],b[j]),fine)

    def leaves(cx,cy,cz,r,k,fine=False):
        n=7
        rings=[]
        for w,h in ((.56,-.44),(1,-.07),(.81,.42),(.26,.77)):
            p=[]
            for i in range(n):
                a=(i+seed*.41+k*.31+h*.41)*tau/n
                t=w*r*(1+.158*sin(3*i+7*w+seed))
                p.append((cx+t*cos(a),cy+r*(h+.112*cos(5*i+3*w+seed)),cz-t*sin(a)))
            rings.append(p)
        colours=(0x3C542B,0x557431,0x799445,0x92A94F,0xAEC25E)
        for j in range(3):
            a,b=rings[j],rings[j+1]
            for i in range(n):
                t=(i+1)%n
                tone=colours[j+int((i+k+j)%3==0)]
                panel(site,tone,(a[i],a[t],b[t],b[i]),fine)
        panel(site,colours[0],rings[0][::-1],fine)
        panel(site,colours[-1],rings[-1],fine)

    base=(x,F,z)
    torso=(x+.07,F+1.75,z-.032)
    fork=(x-.08,F+2.94,z+.12)
    branch(base,torso,.113,.084,0x584935)
    branch(torso,fork,.084,.064,0x604E38)
    for j in range(3):
        a=seed+j*tau/3
        foot=(x+.64*cos(a),F,z+.64*sin(a))
        branch(foot,torso,.044,.039,0x8F7658,True)
    branch((x+.07,F+1.69,z-.032),torso,.164,.163,dark,True)
    branch(fork,(x,F+height-.58,z),.062,.025,0x574735)
    leaves(x,F+height-.7,z,1.22,seed)
    for i in range(5):
        a=seed+i*tau/5
        r=.97+.15*sin(a*3)
        c=(x+r*cos(a),F+height-1.34+.35*cos(a*3),z+r*sin(a))
        branch(fork,c,.052,.021,0x65533E,True)
        leaves(*c,.98,i+seed,True)
        leaves(c[0]+.53*cos(a),c[1]-.33,c[2]+.41*sin(a),.53,i,True)


def court_trees():
    for i,p in enumerate(g["trees"]):
        sapling(*p,i+1)


for part in (atrium,portico,paving,court_trees):
    part()

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Daegu Art Museum, west portico and glazed hall")
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate() or len(mesh.polygons) != len(colours):
    raise ValueError("Invalid Daegu Art Museum mesh")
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
print("Daegu Art Museum Blender triangles",len(result))
