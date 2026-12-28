"""Hospital 214 in the Kangwon campus guide, seen from the forecourt.

Run through scripts/gen-hospital-kangwon-univ.mjs. The window spacing,
door depths, levels and lighting are an interpretation, not a survey.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf-8'))
paint, L = plan['colors'], plan['level']
verts, faces, kinds = [], [], []
NEAR = True
west = False
rng = random.Random(1562)


def face(points, colour, near=False):
    i = len(verts)
    # Two local frames let both entrances share door and soffit sections.
    if west:
        verts.extend((-z, -x, h) for x, z, h in points)
    else:
        verts.extend((x, -z, h) for x, z, h in points)
    faces.append(tuple(range(i, len(verts))))
    kinds.append((int(near), paint[colour] if isinstance(colour, str) else colour))


def front(x, X, z, y, Y, colour, near=False):
    face([(x, z, y), (X, z, y), (X, z, Y), (x, z, Y)], colour, near)


def side(x, z, Z, y, Y, colour, near=False):
    face([(x, z, y), (x, z, Y), (x, Z, Y), (x, Z, y)], colour, near)


def lid(x, X, z, Z, y, colour, near=False):
    face([(x, z, y), (x, Z, y), (X, Z, y), (X, z, y)], colour, near)


def box(x, X, z, Z, y, Y, colour, near=False, omit=''):
    if 's' not in omit:
        front(x, X, Z, y, Y, colour, near)
    if 'n' not in omit:
        front(X, x, z, y, Y, colour, near)
    if 'w' not in omit:
        side(x, Z, z, y, Y, colour, near)
    if 'e' not in omit:
        side(X, z, Z, y, Y, colour, near)
    if 'b' not in omit:
        lid(x, X, Z, z, y, colour, near)
    if 't' not in omit:
        lid(x, X, z, Z, Y, colour, near)


def post(x, z, r, a, b, colour, near=False, n=9, arc=math.tau):
    def at(i, h):
        t = arc * i / n
        return x + r*math.cos(t), z + r*math.sin(t), h
    for j in range(n):
        face([at(j, a), at(j, b), at(j+1, b), at(j+1, a)], colour, near)


def bay(a, b, z, y, Y, n, mat, blind=False):
    # The narrow blue-green window units share a darker recessed lower rail.
    front(a,b,z,y,Y,mat)
    front(a,b,z+.024,y+.12,y+.21,'lower',NEAR)
    front(a,b,z+.047,y-.065,y+.06,'sill')
    if blind:
        front(a+.1,b-.1,z+.035,Y-.31,Y-.035,'blind',NEAR)
    for j in range(1,n):
        x=a+(b-a)*j/n
        front(x-.041,x+.041,z+.057,y,Y,'frame',NEAR)


def cross_wing():
    # The near cross wing appears one storey taller in the university
    # photograph. Its upper cap wraps back to the original plant room.
    a, b = -42.4,-17.6
    front(a,b,8.4,-7,.1,'plinth')
    front(a,b,8.4,.1,24.23,'stone')
    front(a,b,8.47,23.35,23.52,'seam')
    box(a,b,-17.9,8.4,19.65,24.24,'stone',False,'swbt')
    lid(a,b,-17.9,8.4,24.24,0x859ca7)
    for r in range(5):
        y=4.26+r*3.77
        for j in range(6):
            x=a+.46+j*3.38
            bay(x,x+3.05,8.46,y+.75,y+2.69,3,
                ('glass','jade','ocean','lit','ocean','glass')[(j*2+r)%6],(r+j)%5==0)
            front(x-.21,x-.188,8.441,y,y+.72,'seam',NEAR)
        front(a,b,8.43,y+.16,y+.186,'seam',NEAR)
    for i in range(10):
        y=4.26+i*1.89
        bay(-21.41,-18.02,8.477,y,y+1.78,3,'ocean' if i%3 else 'glass')
    box(-21.89,-21.42,8.43,8.66,3.97,23.41,'panel',False,'nb')
    # Shaded windows on either side of the old lobby.
    for x,X in [(-41.85,-35.32),(-24.68,-18.33)]:
        bay(x,X,8.49,1,3.58,5,'glass')
    box(a,b,8.41,8.61,3.9,4.28,'sill',False,'n')


def end_and_gallery():
    # Short return visible above the street, with the narrow stair light.
    front(-17.9,8.4,42.4,-7,.18,'plinth')
    front(-17.9,8.4,42.4,.18,24.24,'stone')
    for i in range(6):
        y=.32+i*3.85
        for j in range(4):
            u=-17.32+4.2*j
            bay(u,u+3.77,42.47,y+.83,y+2.96,3,'jade' if (i+j)%3 else 'lit')
        bay(-.22,2.06,42.46,y+.08,y+3.76,2,'ocean')
        front(-17.86,8.35,42.43,y+.18,y+.202,'seam',NEAR)
    bay(2.07,7.96,42.46,21.98,23.48,5,'glass')
    front(-17.86,8.35,42.46,23.89,24.22,'panel')
    # The west front includes the long horizontal glazed strip and white
    # overhang from the campus-map thumbnail. Return to the old perimeter.
    front(8.4,75.1,18,-7,.12,'plinth')
    front(8.4,75.1,18,.12,20.79,'stone')
    front(8.4,75.1,18.05,20.34,20.81,'sill')
    for r in range(2):
        y=12.34+r*3.75
        for j in range(16):
            a=9.22+j*4.08
            bay(a,a+3.6,18.056,y+.58,y+2.68,3,
                'lit' if (j+r*3)%6==0 else 'glass' if j%2 else 'jade')
        front(8.4,75.1,18.04,y+.12,y+.149,'seam',NEAR)
    for y in (.24,4.44,8.36):
        for j in range(6):
            a=10.16+3.14*j
            bay(a,a+1.02,18.048,y+.95,y+2.99,1,'ocean')
        for a in (65.6,70.21):
            bay(a,a+3.88,18.07,y+.77,y+3.12,3,'glass')
    for r in range(3):
        y=.28+4.12*r
        for i in range(15):
            a=28.05+2.454*i
            if r==0 and 42<=a<=53:
                continue
            mat='lit' if (i+2*r)%9==2 else ('glass','jade','ocean')[(i//3+r)%3]
            bay(a,a+2.36,18.062,y+.18,y+3.55,2,mat,(r==1 and i%4==1))
            front(a,a+2.36,18.12,y+1.09,y+1.17,'frame')
            front(a,a+2.36,18.106,y+.28,y+1.08,'lower',NEAR)
        box(27.95,64.92,18,18.344,y+3.65,y+4.19,'wall',False,'new')
        front(27.96,64.92,18.35,y+3.662,y+3.76,'frame',NEAR)
    for i in range(16):
        a=27.98+2.454*i
        front(a-.045,a+.045,18.164,.36,12.48,'steel')


def doors(mid, z, base):
    # Double doors, glazed return, aluminium rails and hand pulls.
    a,b=mid-5,mid+5
    box(a,b,base,z-.2,L,4.01,'edge',False,'nbt')
    for x in (a,b):
        box(x-.07,x+.07,base,z+.068,L,4.045,'steel',False,'n')
        side(x,z+.07,base,L+.32,3.87,'glass',NEAR)
    for j in range(8):
        p=a+1.25*j
        v=z if j in (3,4) else z-.048
        front(p,p+1.25,v,L,3.13,'lobby' if j in (2,3,4,5) else 'panelGlass')
        front(p,p+1.25,z-.063,3.13,4.025,'panelGlass')
        front(p+.06,p+1.19,v+.025,L+1.27,L+1.325,'sill',NEAR)
        front(p+.06,p+1.19,v+.021,L+.07,L+.22,'frame',NEAR)
        front(p+.1,p+1.15,z+.035,3.74,3.82,'cove',NEAR)
        if j:
            box(p-.037,p+.037,z-.14,z+.078,L,4.018,'steel',False,'nbt')
        if 2<=j<=5:
            u=p+.15 if j%2==0 else p+1.1
            box(u-.023,u+.023,v+.02,z+.117,L+.77,L+1.68,'steel',NEAR,'n')
            for y in (L+.78,L+1.62):
                side(u,v,z+.097,y,y+.044,'steel',NEAR)
    front(a,b,z+.084,3.056,3.18,'sill')
    box(mid-2.8,mid+2.8,z+.01,z+.18,3.081,3.28,'frame',False,'n')
    lid(mid-2.67,mid+2.67,z+.16,z+.03,3.07,'cove',NEAR)
    lid(mid-3.06,mid+3.06,z-.08,z+1.64,L+.017,'matt')
    for j in range(7):
        v=z+.28+j*.192
        lid(mid-3,mid+3,v,v+.017,L+.027,'rib',NEAR)


def canopy(a,b,z,Z,n):
    box(a,b,z,Z,3.93,4.79,'panel',False,'n')
    front(a,b,Z+.046,3.937,4.053,'edge')
    lid(a+.08,b-.08,Z-.07,z,3.91,'ceiling')
    for j in range(1,n*2):
        x=a+(b-a)*j/(n*2)
        front(x-.019,x+.019,Z+.027,4.08,4.77,'flute',NEAR)
        lid(x-.016,x+.016,Z-.18,z,3.9,'rib',NEAR)
    for j in range(1,n,2):
        x=a+(b-a)*j/n
        for v in (Z-.59,Z-1.96):
            lid(x-.33,x+.33,v+.21,v-.21,3.88,'edge',NEAR)
            lid(x-.28,x+.28,v+.14,v-.14,3.867,'bulb')
    for x in (a+.26,b-.26):
        side(x,z+.01,Z-.15,4.77,4.92,'sill',NEAR)
    lid(a+.26,b-.26,z+.12,Z-.12,4.806,'roof',NEAR)


def galleries():
    doors(-30,10.27,8.39)
    canopy(-35.88,-24.12,8.4,12.8,8)
    global west
    west=True
    end_and_gallery()
    doors(48,21.34,17.99)
    canopy(28,65,18.14,24.18,22)
    front(41.6,54.4,24.268,4.063,4.785,'red')
    for p in plan['posts']:
        box(p-.28,p+.28,23.071,23.64,-5,3.93,'wall',False,'bt')
        box(p-.34,p+.34,23.012,23.702,-5,.61,'granite',False,'b')
        for j in range(4):
            y=.73+.73*j
            front(p-.274,p+.274,23.659,y,y+.035,'flute',NEAR)
    west=False

def plaza():
    for pts in plan['slabs']:
        face(pts,'concrete')
    # Guide strips stay on the two level landings. The turn out of
    # the lobby and the bypass inside the outer pillars remain open.
    lid(-30.21,-29.79,11.96,17.03,L+.026,'yellow')
    lid(-35.5,-29.79,16.61,17.03,L+.026,'yellow')
    lid(-30.87,-29.13,12.03,12.38,L+.036,'yellow',NEAR)
    for i in range(3):
        x=-30.11+.11*i
        lid(x-.017,x+.017,12.43,16.61,L+.038,'paint',NEAR)
        v=16.71+.11*i
        lid(-35.46,-30.21,v,v+.034,L+.038,'paint',NEAR)
    for j in range(10):
        x=-35.42+j*1.86
        lid(x,x+.023,8.46,17.96,L+.008,'seam',NEAR)
    for i in range(6):
        v=9.57+i*1.39
        lid(-35.5,-17.9,v,v+.024,L+.011,'seam',NEAR)
    for j in range(16):
        v=18.34+j*2
        lid(-23.97,-17.96,v,v+.022,L+.009,'seam',NEAR)
    # Entry and drop-off edge markings split exactly at the change of slope.
    for z in (43.14,51-1.2):
        for i in range(6):
            x=-24-2.52*i
            def pos(p,q):
                return (p,q,L+.034+.205*(p+24))
            face([pos(x-1.7,z),pos(x-1.7,z+.11),pos(x,z+.11),pos(x,z)],'paint',NEAR)
    def run(a,b,z,Z,h,col,detail=False):
        def at(x,t):
            return (x,t,L+h+.08*(x+35.5))
        face([at(a,z),at(a,Z),at(b,Z),at(b,z)],col,detail)
    run(-60.5,-35.5,16.61,17.03,.026,'yellow')
    for i in range(3):
        z=16.71+.11*i
        run(-60.5,-35.5,z,z+.034,.038,'paint',NEAR)
    for z in (13.9,17.6):
        run(-60.5,-35.5,z,z+.12,.033,'paint')



def crown(x, z, y, w, d, r, palette, n=7, near=False):
    # Hand-shaped layers of clipped foliage, irregular edges on the pine.
    def ring(i,t):
        a = math.tau*i/n + t*.38
        k = .78 + rng.random()*.28
        return (x+math.cos(a)*k*w, z+math.sin(a)*k*d, y+r*(t+rng.random()*.21))
    lower = [ring(i,-.32) for i in range(n)]
    upper = [ring(i,.52) for i in range(n)]
    for i in range(n):
        j = (i+1)%n
        face([(x,z,y-r),lower[i],lower[j]],palette[0],near)
        face([lower[i],upper[i],upper[j],lower[j]],palette[1+i%2],near)
        face([upper[j],upper[i],(x,z,y+1.04*r)],palette[3-i%2],near)
    return upper


def branch(x,z,h,X,Z,H,r):
    u = math.atan2(Z-z,X-x)
    a, b = -r*math.sin(u), r*math.cos(u)
    face([(x,z,h-r),(x,z,h+r),(X,Z,H+r*.4),(X,Z,H-r*.4)],0x5a4739)
    face([(x+a,z+b,h),(x-a,z-b,h),(X-a*.4,Z-b*.4,H),(X+a*.4,Z+b*.4,H)],0x443b31)


def island():
    # A low planting bed in the inside corner. Its position on the
    # approach is adapted to the two game terrain profiles.
    a,b,z,Z=plan['garden']
    box(a,b,z,Z,-5,.04,'granite',False,'b')
    lid(a+.14,b-.14,z+.14,Z-.14,.07,0x738451)
    for j in range(6):
        h=.036-.316*j
        front(a,b,Z+.012,h-.03,h,'flute',NEAR)
        side(b+.012,z,Z,h-.03,h,'flute',NEAR)
    leaves = [0x1e372e,0x305238,0x4e653b,0x718351]
    low = [0x24362b,0x405830,0x527836,0x6f923c]
    for i,(x,v) in enumerate([(-42,27.27),(-38.6,24.37)]):
        post(x,v,.16,.051,4.8,0x6c5443,n=7)
        for j in range(7):
            angle=2.38*j+.4*i
            X=x+1.53*math.cos(angle)
            V=v+1.53*math.sin(angle)
            h=3.08+j*.394
            branch(x,v,h-1.42,X,V,h,.116)
            crown(X,V,h,1.91,1.56,1.02,leaves,6,j%2==0)
        crown(x,v,5.72,2.1,1.66,1.09,leaves,7)
    for j in range(8):
        x=a+.61+(b-a-1.22)*(j%4)/3
        v=z+.75 if j<4 else Z-.78
        crown(x,v,.52,.91,.74,.56,low,6,j%2==1)


bpy.ops.wm.read_factory_settings(use_empty=True)
cross_wing()
galleries()
plaza()
island()
mesh=bpy.data.meshes.new('Kangwon National University Hospital')
mesh.from_pydata(verts,[],faces)
if mesh.validate():
    raise ValueError('Invalid hospital mesh')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()
out=[]
for t in mesh.loop_triangles:
    pts=[]
    for i in t.vertices:
        x,y,h=mesh.vertices[i].co
        pts.append([round(x,6),round(h,6),round(-y,6)])
    out.append([*kinds[t.polygon_index],*pts])
dst.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
