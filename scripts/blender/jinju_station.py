"""Photograph-guided Jinju station walls, painted portico and railway porch.
Rebuild with scripts/gen-changwon-details.mjs station-city-jinju.
The three tiled roofs, sign strokes and lighting come from the JS recipe.
Dimensions are an interpretation of the views listed there, not a survey.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, output = sys.argv[sys.argv.index("--") + 1:]
cfg = json.loads(Path(source).read_text())
C, F, B, P = [cfg[k] for k in ("centre", "front", "back", "porch")]
cream, stone, coping = 0xE1DCCC, 0xA59E94, 0xC9C0AC
red, dark, vermilion = 0x994331, 0x652D23, 0xB8593D
cedar, ochre, gilt = 0xB46D42, 0xCD914F, 0xE4C082
jade, pine, mint = 0x457F6A, 0x245248, 0x81BDA1
steel, silver, lamp = 0x424A4B, 0xB9BEBB, 0xFFEABF
sash, rail, vent = 0x679C8E, 0x478375, 0x33454A
panes = (0x689992, 0x568581, 0x598B87, 0x709E98)
lobby = (0x446465, 0x26474A, 0x506E6C)
verts, faces, finishes = [], [], []


def face(col, pts, fine=False):
    # Rotate from Y-up building coordinates into Blender.
    faces.append(tuple(range(len(verts), len(verts) + len(pts))))
    verts.extend((x, -z, y) for x, y, z in pts)
    finishes.append((int(fine), col))


def wall(a, b, h, k, v, col, fine=False, side=-1):
    pts = [(a, h, v), (a, k, v), (b, k, v), (b, h, v)]
    face(col, pts if side < 0 else pts[::-1], fine)


def end(x, z, t, y, k, col, fine=False, side=1):
    pts = [(x, y, z), (x, k, z), (x, k, t), (x, y, t)]
    face(col, pts if side > 0 else pts[::-1], fine)


def box(a, b, z, t, y, k, col, fine=False, cap=True, bottom=False):
    wall(a, b, y, k, z, col, fine)
    wall(a, b, y, k, t, col, fine, 1)
    end(a, z, t, y, k, col, fine, -1)
    end(b, z, t, y, k, col, fine)
    if cap:
        face(col, [(a, k, z), (a, k, t), (b, k, t), (b, k, z)], fine)
    if bottom:
        face(col, [(a, y, z), (b, y, z), (b, y, t), (a, y, t)], fine)


def column(x, z, base, top, radius):
    box(x-radius, x+radius, z-radius, z+radius, base, .49, coping)
    def ring(i, y, r):
        a = (i+.5) * math.pi / 5
        return x + math.cos(a)*r, y, z + math.sin(a)*r
    for i in range(10):
        face(red, [ring(i,.49,radius), ring(i,top,.83*radius),
                   ring(i+1,top,.83*radius), ring(i+1,.49,radius)])


def offices():
    for a, b, z, t in cfg["wings"]:
        box(a, b, z, t, -9, 7.35, cream, cap=False)
        dy = .63 if a>0 else -.48
        for side, at in ((-1, z), (1, t)):
            def strip(l, r, y, h, col, d=.045, fine=False):
                wall(l, r, y, h, at+d*side, col, fine, side)
            strip(a, b, -9, 1.68+dy, stone)
            strip(a, b, 5.47, 7.34, jade)
            strip(a, b, 5.91, 6.36, dark, .082)
            strip(a, b, 6.36, 6.58, gilt, .082, True)
            step = (b-a)/7
            for i in range(8):
                x = a+i*step
                box(x-.23, x+.23, at-.2, at+.2, -7, 6.41, red, cap=False)
                if i == 7:
                    continue
                x += step/2
                strip(x-1.14, x+1.14, 2.24+dy, 4.38+.55*dy, lobby[i%3])
                strip(x-.046, x+.046, 2.24+dy, 4.38+.55*dy, steel, .088, True)
                strip(x-1.14, x+1.14, 3.91+.55*dy, 4+.55*dy, steel, .088, True)
                box(x-1.25, x+1.25, at-.21, at+.21, 2.11+dy, 2.24+dy, stone, True)
        x, side = (a,-1) if b < 0 else (b,1)
        end(x+.04*side, z, t, -9, 1.7+dy, stone, side=side)
        for v in (z+2, z+6.9, z+12):
            end(x+.04*side, v, v+2.2, 2.24+dy, 4.38+.55*dy, vent, side=side)
    for l, r in ((-44.9,-41), (14.5,19.8)):
        box(l,r,-7,4,-9,6.24,cream)
        wall(l+.76,r-.76,.8,3.71,-7.06,vent)


def sash_wall(z, side):
    # Five leaves in each side panel, solid mint kick panels and narrow
    # shaded high glass. The centre stays clear for the game ticket vestibule.
    def strip(a, b, y, k, col, d=.048, fine=False):
        wall(a,b,y,k,z+d*side,col,fine,side)
    strip(-41,14.5,-9,.48,stone)
    strip(-41,14.5,8.34,9.1,jade)
    strip(-41,14.5,9.1,11.33,dark)
    positions = sorted(C + s*x for s in (-1,1) for x in [7.4,14.05,20.58,27.15])
    for x in positions:
        box(x-.29,x+.29,z-.28,z+.28,-4,9.13,red,cap=False)
    for i, (l, r) in enumerate(zip(positions, positions[1:])):
        a,b = l+.44, r-.44
        if i==3:
            strip(a,b,-.07,5.03,vent,.08)
            continue
        strip(a,b,6.73,7.84,vent)
        strip(a,b,7.67,7.78,steel,.083,True)
        strip(a,b,.53,5.21,sash)
        for j in range(4):
            x = a+(b-a)*j/4
            t = x+(b-a)/4
            strip(x+.088,t-.088,1.57,5.05,panes[(i+j)%4],.086)
            strip(x+.088,t-.088,.68,1.39,mint,.086,True)
            strip(x+.05,x+.12,1.58,5.1,rail,.119,True)
            strip(x+.046,x+.115,6.73,7.84,steel,.098,True)
            # Diamond fanlight slats across both elevations.
            for k in ((0,1) if side<0 else (0,)):
                u = x+.12 if not k else t-.21
                v = t-.21 if not k else x+.12
                q = z+side*(.127+.017*k)
                face(sash,[(u,3.82,q),(v,5,q),(v+.076,5,q),(u+.076,3.82,q)],True)
        strip(a,b,3.72,3.82,rail,.119,True)


def tie_beam(z, side):
    # Painted tie and stepped bracket clusters below the curved soffit.
    def strip(a,b,h,k,col,d=.33,fine=True):
        wall(a,b,h,k,z+side*d,col,fine,side)
    a,b=C-27.54,C+27.54
    box(a,b,z-.32,z+.32,8.13,10.4,jade,bottom=True)
    for h,k,col in [(8.16,8.35,pine),(8.4,8.49,mint),(8.92,9.09,red),
                    (9.09,9.6,ochre),(9.6,9.78,gilt),(9.78,10.21,pine)]:
        strip(a,b,h,k,col,.362,h not in (9.09,9.78))
    for i in range(-12,13, 1 if side<0 else 2):
        x=C+i*2.237
        shade=red if i%3==0 else pine
        q=z+.82*side
        box(x-.225,x+.225,min(z,q),max(z,q),8.81,10.36,shade,True,bottom=True)
        strip(x-.41,x+.41,9.04,9.25,jade,.851)
        strip(x-.54,x+.54,9.39,9.67,red,.858)
        strip(x-.63,x+.63,9.8,10.04,jade,.85)
        for j in (-1,0,1):
            l=x+j*.39
            strip(l-.075,l+.075,9.82,9.977,gilt,.892)
        strip(x-.102,x+.102,9.416,9.61,mint,.885)
        strip(x-.108,x+.108,9.074,9.206,gilt,.888)


def entrance():
    for s in (-1,1):
        for x in cfg["columns"]:
            column(C+s*x, P, -.45, 8.35, .49)
        # The outer leaves retract to 9.27 m from the centre.
        l,r = sorted(C+s*offset for offset in cfg["jamb"])
        box(l,r,-29.18,F,-.38,4.52,dark)
        x0,x1,z0,z1 = cfg["beds"]
        a,b=sorted([C+s*x0,C+s*x1])
        box(a,b,z0,z1,-.43,.615,stone)
        box(a-.06,b+.06,z0-.04,z1+.04,.60,.75,coping,True)
        wall(a,b,.39,.46,z0-.035,steel,True)
        box(a+.18,b-.18,z0+.14,z1-.15,.618,1.04,0x465737)
        for i in range(17):
            u=a+.64+.778*i
            y=1.15+(i*3%7)*.033
            col=(0x546C45,0x627A44,0x6C7242)[i%3]
            for j in range(5):
                def point(k):
                    return (u+.69*math.cos(k*math.tau/5), .82,
                            (z0+z1)*.5+.47*math.sin(k*math.tau/5))
                face(col,[point(j),(u,y,(z0+z1)*.5),point(j+1)],True)
    # Deep glazed entrance behind the three moving doors of the station.
    for i in range(-9,10):
        x=C+i*1.01
        wall(x-.485,x+.485,.09,4.53,F-.14,lobby[abs(i)%3])
        wall(x-.053,x+.053,.09,4.5,F-.204,silver,True)
        wall(x+.1,x+.17,.13,3.01,F-.199,steel,True)
        wall(x-.5,x+.5,2.98,3.09,F-.225,steel)
    box(C-9.73,C+9.73,-27.92,-24.96,4.52,4.72,dark,bottom=True)
    box(C-9,C+9,-27.83,-27.61,4.438,4.532,lamp,bottom=True)
    box(C-6.29,C+6.29,-27.89,-27.42,4.72,8.13,dark,bottom=True)
    wall(C-6.14,C+6.14,4.815,8.03,-27.932,cream)
    for h,k in ((4.896,4.983),(7.83,7.92)):
        wall(C-5.83,C+5.83,h,k,-27.973,ochre,True)
    for s in (-1,1):
        x=C+s*5.83
        wall(x-.06,x+.06,4.92,7.84,-27.975,cedar,True)
        for h in (5.007,7.3):
            for d in (0,.25,.5):
                u=x-s*d
                wall(u-.033,u+.033,h,h+.5,-28.012,dark,True)
                l,r=sorted([x,x-s*.5])
                wall(l,r,h+d-.03,h+d+.03,-28.014,dark,True)


def rail_side():
    # A low brick screen under the wooden gable, open along both sides.
    a,b,z,t=cfg["passage"]
    centre=(a+b)/2
    box(a+.32,b-.32,t-.74,t,-5,1.5,0x797875)
    box(a+.22,b-.22,t-.81,t+.08,1.5,1.64,coping)
    for j in range(8):
        wall(a+.32,b-.32,.22+.162*j,.25+.162*j,t+.032,stone,True,1)
    for x in (a,b):
        for v in (11.51,15.27,19):
            column(x,v,-6,4.14,.46)
        box(x-.32,x+.32,z,t,3.78,4.34,dark,bottom=True)
    box(a-.2,b+.2,t-.77,t,3.85,4.3,cedar,bottom=True)
    def gable(x):
        return 7.91-.53*abs(x)+.01*x*x
    for s in (-1,1):
        for i in range(8):
            x,y=i*1.08*s,(i+1)*1.08*s
            h,k=gable(x),gable(y)
            X,Y=centre+x,centre+y
            face(cedar,[(X,3.98,t+.035),(Y,3.98,t+.035),(Y,k,t+.035),(X,h,t+.035)])
            wall(X-.035,X+.035,3.99,h-.15,t+.069,0x9E5834,True,1)
            for low,high,col in ((-.15,.18,dark),(.18,.42,cream),(.42,.68,steel)):
                face(col,[(X,h+low,t+.63),(Y,k+low,t+.63),
                          (Y,k+high,t+.63),(X,h+high,t+.63)])
            for d,col in ((.68,0x47515B),(-.15,dark)):
                face(col,[(X,h+d,z),(X,h+d,t+.63),(Y,k+d,t+.63),(Y,k+d,z)])
            for j in range(8):
                v=8.55+j*1.53
                face(0x626D75,[(X,h+.701,v),(X,h+.701,v+.146),
                              (Y,k+.701,v+.146),(Y,k+.701,v)],True)
    box(centre-.17,centre+.17,z,t+.79,8.5,8.92,0x62686E)
    box(a+.16,b-.16,t-.55,t-.38,3.788,3.852,lamp,bottom=True)
    for x in (-38,10):
        box(x-1.2,x+1.2,8.7,10.42,-6,1.24,stone)
        box(x-1.29,x+1.29,8.64,10.48,1.24,1.39,coping,True)


def pavement():
    # All inlay shares the slope of its bed. Bands are separate regions,
    # not decals: the colour boundaries stay stable from street to skyline.
    x0,x1,z0,z1=cfg["square"]
    centre=(z0+z1)/2
    def p(x,z):
        return (x,cfg["floor"]+cfg["slope"]*min(z-z1,0),z)
    def tile(l,r,a,b,col):
        face(col,[p(l,a),p(l,b),p(r,b),p(r,a)])
    stone1,stone2,stone3=0xCA9C75,0x996555,0xC18A68
    a,b,z,t=cfg["apron"]
    # The square and apron share both endpoints along their border.
    # no mid-edge vertices that can separate under GLB quantisation.
    for l,r,col in ((a,x0,0xB2ABA2),(x0,x1,0xB9B1A7),(x1,b,0xB2ABA2)):
        tile(l,r,z,z+.49,stone2)
        tile(l,r,z+.49,t,col)

    def corners(r):
        return [p(C+x*r,centre+y*r) for x,y in ((1,1),(-1,1),(-1,-1),(1,-1))]
    r=(x1-x0)/2
    border=corners(r)
    for _ in range(3):
        for w,col in ((.21,stone2),(.95,stone1),(.22,stone3)):
            r-=w
            inner=corners(r)
            for i in range(4):
                face(col,[inner[i-1],inner[i],border[i],border[i-1]])
            border=inner
    N=48
    for i in range(N):
        def path(j):
            a=math.tau*j/N
            dx,dz=math.cos(a),math.sin(a)
            tip=math.cos(8*a)
            return [p(C+dx*r,centre+dz*r) for r in (2.05,2.36,5.1+tip,5.4+tip,9.13,
                        10.21+.67*tip,10.53+.67*tip,11.45,11.73)]
        L,R=path(i),path(i+1)
        face(0xB26A57,[p(C,centre),R[0],L[0]])
        for j,col in enumerate([coping,0xBA876B,0x886553,0xBEB1A3,0xA77360,
                                0x887468,0x8A9393,0x686965]):
            face(col,[L[j],R[j],R[j+1],L[j+1]])
        # Fan each quadrant into its corner, then close the four straight sides.
        side=i//(N//4)
        face(stone1,[L[-1],R[-1],border[side]])
        if i%(N//4)==0:
            face(stone1,[L[-1],border[side],border[side-1]])
    for a,b,z,t in (cfg["apron"],cfg["square"]):
        for x in (a,b):
            face(stone,[p(x,z),p(x,t),(x,-5,t),(x,-5,z)])
    for a,b,z in ((x0,x1,z0),(cfg["apron"][0],x0,z1),(x1,cfg["apron"][1],z1)):
        face(stone,[(a,-5,z),p(a,z),p(b,z),(b,-5,z)])


offices()
box(-41,14.5,F,B,-9,11.34,cream,cap=False)
sash_wall(F,-1)
sash_wall(B,1)
tie_beam(P,-1)
tie_beam(B+.4,1)
entrance()
rail_side()
pavement()

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Jinju station and tiled square")
mesh.from_pydata(verts, [], faces)
mesh.update()
if mesh.validate() or len(mesh.polygons) != len(finishes):
    raise ValueError("Invalid Jinju station mesh")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()
result = []
for tri in mesh.loop_triangles:
    if tri.area < .000001:
        raise ValueError("Degenerate station triangle")
    fine, col = finishes[tri.polygon_index]
    points = []
    for i in tri.vertices:
        x, y, z = mesh.vertices[i].co
        points.append([round(x,5), round(z,5), round(-y,5)])
    result.append([fine,col,*points])
Path(output).write_text(json.dumps(result,separators=(",",":")))
print("Jinju Blender triangles", len(result))
