"""Build the court envelope and approach for node scripts/gen-civic-chuncheon-district-court.mjs.

The official front photo, and Twotwo2019's Commons photo taken in 2023, show
three glazed tiers, seven bays, two posts, and the rising red path. Dimensions,
night light, the unphotographed sides and the planting are interpretations.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf-8'))
paint, door, L, top = (plan[k] for k in ('colors', 'door', 'landing', 'top'))
W, E, N, S, WX, NZ = plan['wall']
cap = 11.62
verts, faces, kinds = [], [], []
NEAR = True
rng = random.Random(1975)


def face(points, colour, near=False):
    i = len(verts)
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


def offices():
    # Rear elevations retained on the L of the mapped plan. Recessed
    # ribbons and the green service roof distinguish the short return.
    points = [(E, S), (E, NZ), (WX, NZ), (WX, N), (W, N), (W, S)]
    for j, ((x, z), (X, Z)) in enumerate(zip(points, points[1:])):
        w = math.hypot(X-x, Z-z)
        ax, az = (X-x)/w, (Z-z)/w

        def wall(a, b, low, high, dep, material, near=False):
            def p(u, h):
                return (x + ax*u - az*dep, z + az*u + ax*dep, h)
            face([p(a, low), p(b, low), p(b, high), p(a, high)], material, near)

        wall(0, w, -9, L, 0, 'plinth')
        for row in range(3):
            y = L + row*4.2
            cols = max(2, round(w/4.05))
            low, high = y+.93, y+3.08
            wall(0, w, y, low, 0, 'stone')
            wall(0, w, high, y+4.2, 0, 'wall')
            wall(0, w, low-.1, low, .07, 'sill', NEAR)
            wall(0, w, y+.06, y+.095, .012, 'seam', NEAR)
            for i in range(cols):
                a, b = w*i/cols, w*(i+1)/cols
                mid = (a+b)/2
                mat = ('glass', 'ocean', 'jade', 'glass', 'lit')[(i+row*3+j)%5]
                wall(a, b, low, high, 0, mat)
                wall(a, a+.51, low, high, .047, 'stone')
                wall(mid, mid+.06, low, high, .065, 'frame', NEAR)
                wall(a+.51, b, low+.47, low+.53, .069, 'sill', NEAR)
                if i == cols-1:
                    wall(b-.46, b, low, high, .053, 'stone')
                if i%2 == row%2:
                    wall(a+.51,b-.46,high-.23,high-.07,.056,'blind',NEAR)
                if row:
                    wall(mid,mid+.018,y,low-.105,.021,'seam',NEAR)
                if (row+j+i)%3==1:
                    wall(a+.52,b-.46,low+.96,low+1.005,.046,'steel',NEAR)
        wall(0, w, L+12.6, cap, 0, 'stone')
        if j >= 3:
            for i in range(round(w/4.8)):
                wall(i*4.8+.85, i*4.8+2.65, -3.5, -2.48, .02, 'lower', NEAR)
    # A smaller set-back upper storey, visible beyond the parapet.
    for j in range(9):
        a = .38 + j*3.16
        front(a, a+1.75, .63, 13.45, 14.8, 'glass' if j%3 else 'lit')
        front(a+.83, a+.9, .68, 13.45, 14.8, 'sill', NEAR)
    # Recessed inner parapet caps and shallow ribs on the upper green deck.
    # Mechanical details on the upper deck are approximate.
    for x in (-.73,29.32):
        box(x,x+.21,-8.86,.35,15.2,15.42,'sill',NEAR,'bns')
    for j in range(1,20):
        x=-.5+1.53*j
        lid(x,x+.065,-8.83,.31,15.218,0x6a907b,NEAR)
    for x,z in [(-12,-5), (-9,-5), (21,-20)]:
        post(x,z,1.07,13.55,13.73,'frame',NEAR,10)
        for j in range(4):
            u=z-.59+.39*j
            lid(x-.741,x+.741,u,u+.12,13.864,'frame',NEAR)
    for x in (-3.6, .35, 4.3):
        post(x, 6.4, .064, cap, top, 'steel', n=6)
        box(x-.23,x+.23,6.2,6.6,cap,cap+.65,'plinth',NEAR,'b')


def street():
    # Green window walls in seven wide bays. The larger upper panes sit
    # over pairs of smaller opening lights. Round piers shade the joints.
    x0, x1 = W+.72, E-.72
    span = (x1-x0)/7
    front(W,E,S,-9,L,'plinth')
    front(W,E,S,L,cap,'stone')
    for i in range(8):
        x = x0 + span*i
        if i == 4:
            post(x,S,.61,2.91,cap,'wall',n=10,arc=math.pi)
            for h in [L+7.82,L+8.4,L+11.67]:
                post(x,S,.626,h,h+.037,'flute',NEAR,10,math.pi)
        elif i in (0, 3, 7):
            post(x,S,.61,L-.18,cap,'wall',n=10,arc=math.pi)
            for j in range(1,10):
                t = j*math.pi/10
                u, v = x + .615*math.cos(t), S + .615*math.sin(t)
                front(u-.009,u+.009,v,L+.1,cap-.07,'flute',NEAR)
            for h in [L+.23, L+3.57, L+4.17, L+7.82, L+8.4, L+11.67]:
                post(x,S,.626,h,h+.037,'flute',NEAR,10,math.pi)
        else:
            box(x-.43,x+.43,S,S+.62,L-.18,cap,'wall',False,'nbt')
            front(x-.38,x-.33,S+.65,L,cap,'sill',NEAR)
            front(x+.33,x+.38,S+.65,L,cap,'sill',NEAR)
        if i == 7:
            continue
        a, b = x+.45,x+span-.45
        for row in range(3):
            if row == 0 and abs((a+b)/2 - door)<7:
                continue
            y = L+4.2*row
            s, f, h = y+1.01, y+1.66, y+3.12
            bay = (b-a)/3
            box(a,b,S,S+.23,s-.083,s,'sill',False,'new')
            front(a,b,S+.024,s,h,'shade')
            for k in range(3):
                u = a+k*bay
                warm = (row,i) in [(0,1),(1,4),(2,5)] or (k==2 and (i*7+row)%9==3)
                mat = 'lit' if warm else ('jade','ocean','glass')[(row+i*2+k//2)%3]
                front(u+.042,u+bay-.042,S+.061,f,h,mat)
                front(u+.042,u+bay-.042,S+.063,s,f-.07,'blind' if warm else 'lower',NEAR)
                front(u-.04,u+.041,S+.136,s,h,'sill')
                front(u+bay*.5-.037,u+bay*.5+.037,S+.13,s,f,'wall',NEAR)
                if k!=2:
                    front(u+bay-.047,u+bay-.026,S+.119,f,h,'frame',NEAR)
                if (k+row+i)%4==0:
                    front(u+.046,u+bay-.05,S+.084,h-.18,h-.02,'blind',NEAR)
                if warm:
                    front(u+.43,u+bay-.31,S+.096,h-.4,h-.35,'cove',NEAR)
                if row:
                    front(u-.013,u+.013,S+.05,y-.03,s-.07,'seam',NEAR)
            front(a,b,S+.142,f-.078,f+.028,'wall')
            front(a,b,S+.147,h-.08,h+.03,'sill',NEAR)
            for v in [y+.018,y+3.48]:
                front(a,b,S+.022,v,v+.031,'seam',NEAR)
    front(W-1.28,E+1.28,8.315,cap,13.25,'crown')
    for j in range(1,28):
        x=W-1.28+(E-W+2.56)*j/28
        front(x-.013,x+.013,8.338,cap+.04,13.22,'flute',NEAR)
    for x in [-28.85,-15.08]:
        box(x-.075,x+.075,8.32,8.93,12.93,13.02,'frame',NEAR,'n')
        box(x-.18,x+.18,8.82,9.1,12.86,13.14,'sill',NEAR,'')
        lid(x-.13,x+.13,9.05,8.84,12.84,'cove',NEAR)


def porch():
    a,b=-4.1,13.1
    box(a,b,6.96,13.95,2.90,4.18,'panel',False,'n')
    lid(a+.12,b-.12,7.3,13.78,4.193,0x648779,NEAR)
    front(a,b,13.976,2.92,3.015,'edge')
    for i in range(1,24):
        x=a+(b-a)*i/24
        front(x-.019,x+.019,13.974,3.035,4.17,'seam',NEAR)
    for i in range(1,10):
        z=S+6.95*i/10
        side(a-.017,z+.029,z,2.96,4.18,'seam',NEAR)
        side(b+.017,z,z+.029,2.96,4.18,'seam',NEAR)
    lid(a+.1,b-.1,13.83,S,2.876,'ceiling')
    for i in range(1,24):
        x=a+(b-a)*i/24
        lid(x-.017,x+.017,13.8,S,2.862,'edge',NEAR)
    for i in range(1,10):
        z=S+6.8*i/10
        lid(a+.1,b-.1,z+.017,z-.017,2.862,'rib',NEAR)
    for x in [-2.1,1.8,4.5,7.2,11.1]:
        for z in (8.32,10.4,12.85):
            lid(x-.29,x+.29,z+.22,z-.22,2.85,'edge',NEAR)
            lid(x-.218,x+.218,z+.146,z-.146,2.84,'bulb')
    for x in plan['posts']:
        box(x-.55,x+.55,12.1,13.2,L,2.94,'granite',False,'bt')
        box(x-.64,x+.64,12.02,13.28,L-.03,L+.33,'shade',False,'b')
        for t in range(1,6):
            v=L+.69*t
            box(x-.558,x+.558,12.091,13.209,v,v+.033,'seam',NEAR,'bt')
        for a in (x-.513,x+.513):
            front(a-.012,a+.012,13.213,L+.33,2.884,'flute',NEAR)
    # Pull the doors forward to match the wrapped lobby frame. Keep the
    # public name on the west fascia. The canopy is unlettered.
    box(-1.2,10.2,S,7.24,L,2.86,'edge',False,'nbt')
    for x in (-1.2,10.04):
        box(x,x+.16,S,7.52,L,2.84,'steel',False,'nbt')
    # Recessed returns in each jamb and the dark shadow line of the
    # transom remain visible in the standing view below the portico.
    for x in (-1.21,10.18):
        box(x-.069,x+.069,7.24,7.57,L+.02,2.83,'granite',NEAR,'nbt')
        for j in range(1,6):
            t=L+.69*j
            front(x-.063,x+.063,7.58,t,t+.023,'flute',NEAR)
    for j in range(8):
        a=-1.04+1.385*j
        b=a+1.385
        z=7.41 if j in (3,4) else 7.33
        front(a,b,z,L,L+2.83,'lobby' if j in (2,3,4,5) else 'panelGlass')
        front(a,b,7.344,L+2.83,2.84,'panelGlass')
        box(a-.038,a+.038,7.27,7.48,L,2.84,'steel',False,'nbt')
        if 2<=j<=5:
            u=a+(.16 if j%2==0 else 1.226)
            box(u-.029,u+.029,z+.02,7.55,L+.76,L+1.62,'brass',NEAR,'n')
            for y in (L+.81,L+1.57):
                side(u,z,7.52,y,y+.035,'steel',NEAR)
        # Double rail with a narrow safety band at standing height.
        front(a+.05,b-.05,z+.021,L+1.24,L+1.29,'steel',NEAR)
        front(a+.05,b-.05,z+.021,L+1.195,L+1.209,'steel',NEAR)
        for k in range(5):
            u=a+.14+k*.26
            front(u,u+.075,z+.022,L+1.325,L+1.36,'sill',NEAR)
        front(a+.065,b-.065,z+.034,L+2.32,L+2.37,'frame',NEAR)
        front(a+.05,b-.05,z+.023,L+.05,L+.17,'frame',NEAR)
        front(a+.13,b-.13,7.38,L+3.53,L+3.61,'cove',NEAR)
    box(-1.075,10.081,7.31,7.52,L+2.78,L+2.93,'steel',False,'n')
    front(1.745,7.255,7.547,L+2.742,L+2.822,'edge',NEAR)
    box(1.64,7.36,7.47,7.98,L+2.91,L+3.14,'frame',False,'n')
    lid(1.81,7.19,7.9,7.74,L+2.888,'bulb',NEAR)
    lid(1.26,7.74,7.43,9.23,L+.016,'matt')
    for x in (1.34,7.66):
        lid(x-.032,x+.032,7.43,9.23,L+.034,'steel',NEAR)
    for j in range(15):
        z=7.6+.104*j
        lid(1.38,7.62,z,z+.022,L+.024,'frame',NEAR)


def desk():
    # Small booth to the left of the portico in the official forecourt view.
    a,b=-5.28,-1.58
    z,Z=14.95,17.78
    box(a,b,z,Z,-4,L+.91,'panel',False,'b')
    box(a+.05,b-.05,z+.07,Z-.06,L+.91,L+2.45,'glass',False,'bt')
    for x in (a+.05,(a+b)/2,b-.05):
        front(x-.04,x+.04,Z-.014,L+.91,L+2.45,'steel',NEAR)
    for x in (a,b):
        side(x,z+.05,z+.13,L+.91,L+2.42,'steel',NEAR)
        side(x,Z-.08,Z,L+.91,L+2.42,'steel',NEAR)
    box(a-.08,b+.08,z-.07,Z+.08,L+.87,L+.995,'frame',NEAR,'b')
    box(a-.3,b+.3,z-.35,Z+.37,L+2.42,1.718,'sill')
    front(a-.22,b+.22,Z+.391,1.21,1.47,'rib')
    lid(a+.3,b-.3,Z+.29,Z+.04,L+2.409,'cove',NEAR)


def paving():
    p=plan['path']
    a,b,t,d,k=(p[key] for key in ('left','right','turn','run','grade'))
    for slab in plan['slabs']:
        face(slab,'concrete')
    def stripe(x,X,z,Z,mat,dy=.016,near=True):
        for u,v in ((z,min(t,Z)),(max(z,t),Z)):
            if v<=u:
                continue
            def h(q):
                return L + dy - k*max(0,q-t)
            face([(x,u,h(u)),(x,v,h(v)),(X,v,h(v)),(X,u,h(u))],mat,near)
    for i in range(11):
        x=a+(b-a)*i/10
        stripe(x-.016,x+.016,S+.3,t,'seam',.007)
    for j in range(6):
        z=S+.6+j*1.56
        stripe(a,b,z,z+.028,'seam',.008)
    # A red rising footway with a yellow tactile strip and warning fields.
    stripe(door-1.65,door+1.65,t,t+d,'red',.012,False)
    for x in (door-1.71,door+1.71):
        stripe(x-.063,x+.063,t,t+d,'paint',.022,False)
    stripe(door-.23,door+.23,9.25,t+d,'yellow',.029,False)
    for z in [9.27,t-.55,t+5,t+21]:
        stripe(door-1.21,door+1.21,z,z+.45,'yellow',.036)
    for z in [10+i*1.68 for i in range(24)]:
        stripe(door-.22,door+.22,z,z+.028,'shade',.036)
    for x in [door-.12,door,door+.12]:
        stripe(x-.019,x+.019,9.74,t+d,'paint',.038)
    for z in [18+i*2.5 for i in range(12)]:
        stripe(door-1.56,door-.26,z,z+.021,'shade',.021)
        stripe(door+.26,door+1.56,z,z+.021,'shade',.021)
    for x in (door-3.74,door-3.54):
        stripe(x-.049,x+.049,20.25,t+d,'yellow',.013,False)
    for j in range(6):
        stripe(a+.6,a+.82,t+2+j*3,t+3.5+j*3,'paint')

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


def planting():
    pine = [0x21372a,0x395035,0x475a36,0x536641]
    yew = [0x324127,0x49602d,0x526838,0x647c3b]
    rose = [0x4f482c,0x985063,0xbd466f,0xf173a1]
    pale = [0x5a5936,0x908171,0xcaa7a5,0xe5d2c8]
    for i,(x,X,z,Z,y) in enumerate(plan['beds']):
        box(x,X,z,Z,-4.7,y,'plinth',False,'b')
        lid(x+.1,X-.1,z+.1,Z-.1,y+.03,0x4d5f2b)
        for j in range(4):
            v=y-j*.33
            front(x,X,Z+.015,v-.035,v,'seam',NEAR)
            side(x-.015,Z,z,v-.035,v,'seam',NEAR)
            for k in range(6):
                s=x+(X-x)*(k+.5*(j%2))/6
                front(s,s+.025,Z+.024,v-.33,v,'shade',NEAR)
                t=z+(Z-z)*(k+.5*(j%2))/6
                side(x-.026,t+.031,t,v-.33,v,'shade',NEAR)
        # Ashlar caps, rounded corners and an irregular strip of low shrubs.
        for j in range(7):
            a=x+(X-x)*j/7
            box(a+.02,a+(X-x)/7-.02,Z-.44,Z+.086,y-.15,y+.047,
                0xbab1aa if j%3 else 0xa59f9b,NEAR,'nb')
            b=z+(Z-z)*j/7
            box(x-.086,x+.31,b+.01,b+(Z-z)/7-.023,y-.145,y+.057,
                0xaba099 if j%2 else 0x99918e,NEAR,'be')
        for j in range(3):
            a=x+.24+rng.random()*.45
            b=z+.31+(Z-z-.66)*j/2
            crown(a,b,y+.21,.54,.58,.32,yew)
    post(-11.28,11.5,.17,-2.1,1.38,0x513925,n=7)
    for j in range(4):
        crown(-11.28+.13*(j%2),11.5,-1.33+j*.86,1.67-j*.19,1.12-j*.09,.62,yew,9)
    # One broad pine like the crown beside the real drive. Its trunk is
    # wholly inside the bed so it never obstructs the tactile path.
    x,z=11.78,18.53
    post(x,z,.23,-.55,4.92,0x514131)
    for j in range(11):
        a=2.4*j
        h=3.4+j*.212
        d=3.8-.18*j
        u,v=x+math.cos(a)*d,z+math.sin(a)*d*.76
        branch(x,z,h-1.46,u,v,h,.128)
        crown(u,v,h,2.45,1.09,.63,pine,8)
        crown(u+.43,v+.44,h+.17,1.57,1.08,.58,pine,6,NEAR)
        crown(u-.61,v+.67,h-.17,1.14,.8,.45,pine,6,NEAR)
    crown(x,z,5.97,2.64,2,.84,pine,9)
    for x,X,z,Z,y in plan['beds'][1:]:
        for i in range(26):
            a=x+.57+rng.random()*(X-x-1.2)
            b=z+.27+rng.random()*(Z-z-.54)
            bunch=crown(a,b,y+.12+.2*rng.random(),.79,.66,.43,
                        yew if i%7==0 else pale if i%5==0 else rose,5,i>6)
            if i>=9 and i%7:
                # Root small pale accents in the rim of each flowering bush.
                for j in range(3):
                    px,pz,h=bunch[j]
                    face([(px-.12,pz-.07,h-.07),(px,pz+.13,h+.07),
                          (px+.16,pz-.1,h+.03)],0xf3afbd if j%2 else 0xf693b9,NEAR)


bpy.ops.wm.read_factory_settings(use_empty=True)
offices()
street()
porch()
desk()
paving()
planting()
mesh=bpy.data.meshes.new('Chuncheon District Court')
mesh.from_pydata(verts,[],faces)
if mesh.validate():
    raise ValueError('Invalid court mesh')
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
