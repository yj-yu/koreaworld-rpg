"""Jeonbuk State office, Jeonju. Rebuild via node scripts/gen-civic-jeonbuk-office.mjs.

The 2018 photograph documents the horizontal glazing, white granite piers,
raked glass foyer, metal canopy and high grille above the entrance.
https://commons.wikimedia.org/wiki/File:Jeollabuk-do_office.JPG
The province lists the main hall and public counters on level 1.
https://www.jeonbuk.go.kr/index.jeonbuk?menuCd=DOM_000000101003003000
The council plan shows a recessed pair of double doors, reached from the
left-hand steps. https://www.jbstatecouncil.jeonbuk.kr/jbassem/contents/officeBuilding
The separate council wing and the outline of the approach follow the
earlier model and Esri World Imagery at 35.8204 N 127.1088 E, e.g.
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/206203/447259

Exact bay widths, leaf and step dimensions, materials and evening light
are estimates. The eastern slope is an in-game connection to the plaza. No lettering or photography has been reproduced.
The two doorsets are closed exterior elevations.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(src.read_text())
datum, floor, south = plan["ground"], plan["landing"], plan["south"]
bpy.ops.wm.read_factory_settings(use_empty=True)
solids, platforms, groups = [], [], ([], [])
DOOR, GLASS, RIBBON, BROW, SOFFIT = range(1, 6)
MARBLE, STEEL, STONE, WARM, TREAD = range(6, 11)
SEAL, GRILLE, FIN, BASE = range(11, 15)


def rect(x0,x1,z0,z1):
    return [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]


def face(mat, points, tint=7, near=False):
    groups[near].append((points,mat,tint))


def flat(mat, points, y, tint=7, near=False):
    face(mat,[(x,y,z) for x,z in points],tint,near)


def wall(mat, x0,x1,z, low,high, tint=7, near=False):
    face(mat,[(x0,low,z),(x1,low,z),(x1,high,z),(x0,high,z)],tint,near)


def solid(points, high, low=None):
    solids.append(dict(pts=points, h=high, **({"low":low} if low is not None else {})))


def box(mat, x0,x1,z0,z1, low,high, tint=7, near=False):
    edge = rect(x0,x1,z0,z1)
    for i,(x,z) in enumerate(edge):
        u,v = edge[i-1]
        face(mat,[(x,low,z),(u,low,v),(u,high,v),(x,high,z)],tint if i%2 else max(1,tint-1),near)
    flat(mat,edge,low,tint,near)
    flat(mat,edge[::-1],high,tint,near)
    return edge


def stair(x0,x1,z,front,count,lights, open_right=False):
    """Each exposed end turns the same steps round a mitred corner."""
    depth, rise = .4, floor/count
    width = count*depth
    a,b,c = x0+width,x1 if open_right else x1-width,front-width
    platforms.append(dict(pts=rect(a,b,z,c),slope=[floor,0,0,0,0]))
    platforms.append(dict(pts=[[a,c],[b,c],[x1,front],[x0,front]],
                          slope=[rise,-rise/depth,-front,0,0,rise]))
    sides = [(x0,a,1)] if open_right else [(x0,a,1),(x1,b,-1)]
    for edge,inside,direction in sides:
        platforms.append(dict(pts=[[edge,z],[inside,z],[inside,c],[edge,front]],
                              slope=[rise,0,0,direction*rise/depth,-edge,rise]))
    wall(BASE,x0,x1,z,-2,floor-.01,4)
    n = round((b-a)/5.5)
    m = max(1,round((c-z)/4.8))
    for i in range(n):
        s = a+(b-a)*i/n
        t = a+(b-a)*(i+1)/n
        for j in range(m):
            p,q = z+(c-z)*j/m, z+(c-z)*(j+1)/m
            lit = j<=1 and any(s<=x<=t for x in lights)
            flat(WARM if lit else STONE,rect(s,t,p,q)[::-1],floor,7 if lit else 6)
    right=0 if open_right else depth
    for i in range(count):
        y = (i+1)*rise
        low = i*rise if i else -.5
        u,v,d = x0+i*depth,x1-i*right,front-i*depth
        # Three risers, three treads and a narrow contrasting nosing.
        wall(BASE,u,v,d,low,y,5+(i%2))
        flat(TREAD,[[u,d],[v,d],[v-right,d-depth],[u+depth,d-depth]],y)
        wall(BROW,u,v,d+.006,y-.036,y,5+i%3,True)
        for x,sign in ([(u,1)] if open_right else [(u,1),(v,-1)]):
            face(BASE,[(x,low,z),(x,low,d),(x,y,d),(x,y,z)],5+(i%2))
            e=x+sign*depth
            flat(TREAD,[[x,d],[e,d-depth],[e,z],[x,z]],y)


stair(-43.6,plan["east"],south,44.4,5,[13.65,21,28.35])
stair(75.75,85.25,36.5,41.2,4,[81],open_right=True)

# The council plan places the stairs on the left. Keep both doors on a
# level landing and join the former east side path with a 1:12 slope.
entry_z=34.7
for a,b,z,lamp in [(85.25,87.5,36.5,False),(87.5,93,entry_z,True),
                   (93,98.5,entry_z,True),(98.5,100.25,36.5,False)]:
    pts = rect(a,b,z,39.6)
    flat(WARM if lamp else STONE,pts[::-1],floor)
    platforms.append(dict(pts=pts,slope=[floor,0,0,0,0]))
slope = rect(100.25,109.25,36.5,39.6)
platforms.append(dict(pts=slope,slope=[0,0,0,-floor/9,-109.25]))
face(STONE,[(x,(109.25-x)*floor/9,z) for x,z in reversed(slope)])
wall(BASE,85.25,100.25,39.6,-.21,floor)
face(BASE,[(100.25,-.21,39.6),(109.25,-.21,39.6),(109.25,0,39.6),(100.25,floor,39.6)])
# Low copings on the two exposed drops. Keep the front wall out of the
# usable landing so a visitor can turn past the last column.
solid(box(BASE,85.25,85.48,39.33,41.18,-.2,1.03),1.66)
solid(box(MARBLE,85.48,100.25,39.32,39.6,.74,1.03),1.66)
for z in (39.32,39.6):
    face(BASE,[(100.25,.75,z),(109.25,0,z),(109.25,.28,z),(100.25,1.03,z)])
face(FIN,[(100.25,1.03,39.6),(109.25,.28,39.6),(109.25,.28,39.32),(100.25,1.03,39.32)])
solid(rect(100.25,109.25,39.32,39.6),1.66)

# A thin guard follows the coping and the declining ramp, leaving the
# pedestrian route behind it. The lamp returns face the landing.
def guard(points):
    for i,(x,y) in enumerate(points):
        box(STEEL,x-.036,x+.036,39.424,39.498,y+.21,y+.89,6)
        if not i:
            continue
        a,b = points[i-1]
        face(STEEL,[(a,b+.85,39.42),(x,y+.85,39.42),(x,y+.91,39.42),(a,b+.91,39.42)])
        face(FIN,[(a,b+.91,39.42),(x,y+.91,39.42),(x,y+.91,39.50),(a,b+.91,39.50)],6,True)
        face(BROW,[(a,b+.36,39.48),(x,y+.36,39.48),(x,y+.39,39.48),(a,b+.39,39.48)],6,True)
        if i%2:
            mid,h=(a+x)*.5,(b+y)*.5
            face(SOFFIT,[(mid-.32,h+.04,39.605),(mid+.32,h+.04,39.605),
                          (mid+.32,h+.21,39.605),(mid-.32,h+.21,39.605)],6)


level_posts = [(85.37+(100.25-85.37)*i/7,floor) for i in range(8)]
guard(level_posts+[(100.25+1.8*i,floor*(1-i/5)) for i in range(1,6)])
box(STEEL,85.33,85.408,41.04,41.11,.91,1.66)
box(STEEL,85.33,85.408,39.42,41.11,1.60,1.66)


def door(center,z,span):
    # Two recessed leaves, fixed side lights, overhead transom and seals.
    a,b = center-1.42,center+1.42
    y = floor
    wall(SEAL,a,b,z,y,y+3.68)
    for x in (a,b):
        box(FIN,x-.05,x+.05,z,z+.119,y,y+3.65,6)
    for side in (-1,1):
        p,q=sorted([center+.036*side,center+1.33*side])
        wall(DOOR,p,q,z+.026,y+.1,y+2.47,7 if side<0 else 6)
        wall(STEEL,p,q,z+.053,y+.97,y+1.017,5,True)
        wall(STEEL,p,q,z+.052,y+.13,y+.17,6,True)
        m=center+side*.143
        box(STEEL,m-.024,m+.024,z+.098,z+.15,y+.78,y+1.49,7,True)
        for low in (y+.81,y+1.41):
            wall(STEEL,m-.027,m+.027,z+.077,low,low+.041,6,True)
            face(STEEL,[(m,low,z+.026),(m,low,z+.10),(m,low+.041,z+.10),(m,low+.041,z+.026)],6,True)
        p,q=sorted([center+side*1.43,center+side*(span-.04)])
        wall(GLASS,p,q,z+.022,y+.15,y+3.65,6)
        wall(FIN,p,q,z+.06,y+1.01,y+1.064,5,True)
    for x in (a+.04,center,b-.04):
        box(STEEL,x-.04,x+.04,z+.018,z+.088,y,y+2.5)
    wall(STEEL,a,b,z+.06,y,y+.105,5)
    wall(GLASS,a,b,z+.028,y+2.64,y+3.65)
    solid(box(STEEL,a-.04,b+.04,z+.02,z+.298,y+2.47,y+2.66),y+2.66,y+2.47)
    wall(BROW,a+.08,b-.08,z+.309,y+2.5,y+2.556,7,True)
    flat(GRILLE,rect(a,b,z+.104,z+.813)[::-1],y+.01,3,True)


def pier(x,z,r,depth,top):
    # A recessed plinth, square-cut shaft and darker joints on the returns.
    solid(box(MARBLE,x-r,x+r,z,z+depth,floor,top),top)
    box(BASE,x-r-.015,x+r+.015,z,z+depth+.017,-2,floor+.29,6)
    wall(STEEL,x-r,x+r,z+depth+.02,floor+.29,floor+.323,6,True)


# North, east, west wings and roofs remain in the original generator.
# Southern court, with the upper clerestory spanning the full frontage.
west,east,roof = plan["west"],plan["east"],plan["roof"]
wall(MARBLE,west,east,south,-datum,roof)
wall(SEAL,west,east,south+.04,15.52,18.82)
for i in range(23):
    x = west+(east-west)*i/23
    w = (east-west)/23
    wall(RIBBON,x+.065,x+w-.065,south+.068,15.61,18.76,5+(i*7%3))
    wall(FIN,x-.06,x+.06,south+.11,15.59,18.79,6,True)
box(BROW,west,east,south,south+.36,18.90,19.28)
piers = [-58.28,-51.2,-44.1,-37,-30.4,-23.8,-17.2,-10.6,-4,3,10,17.3,24.7,32,38.5,45,51.34]
for i,(a,b) in enumerate(zip(piers,piers[1:])):
    mid=(a+b)/2
    entry=10<=a<32
    wall(RIBBON,a+.75,b-.75,south+.05,11.23,14.42,5+(i%3))
    wall(FIN,a+.76,b-.76,south+.12,11.23,11.34,5,True)
    if entry:
        door(mid,south,(b-a)/2)
        wall(GLASS,a+.43,b-.43,south+.06,4.4,10.26,5)
        wall(GRILLE,a+.48,b-.48,south+.115,5.71,10.23)
        for j in range(1,8):
            x=a+.52+(b-a-1.04)*j/8
            wall(STEEL,x-.052,x+.052,south+.155,5.76,10.24,7,True)
    else:
        for j in range(2):
            low=1.23+4.78*j
            wall(RIBBON,a+.68,b-.68,south+.045,low,low+3.41,5+(i+j)%3)
            wall(STEEL,a+.7,b-.7,south+.079,low+1.33,low+1.41,6,True)
    if not -37<a<-4:
        pier(a,south,.54,.79,10.44)
pier(piers[-1],south,.54,.79,10.44)
box(BROW,-4.55,32.55,south,south+.81,10.27,10.69)
solid(rect(-4.55,32.55,south,south+.81),10.69,10.27)

# Fixed posts of the original canopy. Retain a continuous walking line
# between these and the facade and keep the underside in camera collision.
top=5.61
porch=[10,17.3,24.7,32]
for x in porch:
    solid(box(STEEL,x-.25,x+.25,33.35,33.85,floor,top,6),top)
    box(BASE,x-.267,x+.267,33.33,33.87,floor,1.09,6,True)
    box(STEEL,x-.28,x+.28,33.32,33.88,top-.24,top,7,True)
    box(FIN,x-.132,x+.132,south,34.54,top,top+.235)
    for d in (-.105,.105):
        face(STEEL,[(x+d,top+.27,33.66),(x+d,top+.39,33.66),
                    (x+d,8.92,26.1),(x+d,8.80,26.1)],6,True)
solid(rect(9,33,south,34.6),top+.44,top)
box(BROW,9,33,south,34.6,top+.234,top+.44)
for i in range(6):
    a=9+4*i
    flat(SOFFIT,rect(a,a+4,south,34.54),top+.222)
    flat(GLASS,rect(a+.14,a+3.86,south+1,34.15)[::-1],top+.46,5,True)
    wall(STEEL,a+.15,a+3.85,34.618,top+.345,top+.423,6,True)


# Half-oval sloping foyer on a stone drum. Narrow rails follow the glass
# on both axes, including the skyline in the standard distance mesh.
def foyer():
    n=16
    def point(i,j,extra=0):
        a = math.pi*(i/n-.5)
        r,y = [(15.18,1.48),(13.79,4.25),(12.18,6.56),(10.19,8.57),
               (7.61,10.01),(4.65,10.86),(.01,11.23)][j]
        return [-21+(r+extra)*math.sin(a),y+extra*.62,south+(r+extra)*math.cos(a)]
    edge = [[point(i,0,.12)[0],point(i,0,.12)[2]] for i in range(n+1)]
    solid(edge,11.25)
    for i in range(n):
        p,q=edge[i:i+2]
        face(BASE,[(p[0],floor,p[1]),(q[0],floor,q[1]),(q[0],1.55,q[1]),(p[0],1.55,p[1])])
        for j in range(6):
            face(GLASS,[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],5+(i+j*2)%3)
            if j<5:
                u,v = point(i,j,.059),point(i+1,j,.059)
                face(STEEL,[u,v,[v[0],v[1]+.091,v[2]],[u[0],u[1]+.091,u[2]]],6,True)
            if i:
                a=point(i-.026,j,.051)
                b=point(i+.026,j,.051)
                c=point(i+.026,j+1,.051)
                d=point(i-.026,j+1,.051)
                face(FIN,[a,b,c,d],7,(i%2)==1)


foyer()

# Council wing, same jamb centres and lean-to as on the original model.
for a,b in [(71,87.5),(98.5,115)]:
    wall(BASE,a,b,36.5,-datum,10.47,4)
    solid(rect(a,b,entry_z+.16,36.66),10.5)
wall(BASE,87.5,98.5,36.5,4.46,10.47,4)
wall(SEAL,87.5,98.5,entry_z,-datum,4.46,5)
for x in (87.5,98.5):
    face(MARBLE,[(x,floor,entry_z),(x,floor,36.5),(x,4.46,36.5),(x,4.46,entry_z)])
# Allow 11 cm for the recessed light trim when the trailing view rises.
solid(rect(87.5,98.5,entry_z,36.66),10.5,4.35)
for i in range(9):
    x=71+i*5.5
    if i==4:
        pier(x,entry_z,.3,.7,4.46)
        solid(box(MARBLE,x-.3,x+.3,36.5,37.2,4.45,10.22),10.22,4.45)
    else:
        pier(x,36.5,.3,.7,10.22)
    if i==8:
        break
    if i in (3,4):
        door(x+2.75,entry_z,2.75)
        flat(SOFFIT,rect(x,x+5.5,entry_z,36.5),4.46)
    else:
        wall(RIBBON,x+.3,x+5.2,36.56,.96,4.40,5+i%3)
    for j in range(2):
        h=4.57+2.54*j
        wall(GLASS,x+.3,x+5.2,36.55,h,h+2.41,5+(j+i)%3)
        wall(FIN,x+2.70,x+2.8,36.64,h,h+2.41,6,True)
    flat(SOFFIT,rect(x,x+5.5,36.51,37.98),9.588)
solid(rect(70,116.2,36.5,38),10.5,9.58)


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= 15 or not 0 < tint <= 7:
            raise ValueError("Unknown Jeonbuk material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid court mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Jeonbuk")
    rows = []
    for poly,(vertices,slot,tint) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            if slot == GLASS and x>70 and min(p[1] for p in vertices)>4.5:
                # Let one skyline cross the full run of council glazing.
                s = 2+round(59*(x-71)/44)
                t = 61-round(59*(y-datum-4.57)/4.95)
            elif slot == GLASS and x<-5:
                s = 2+round(59*(x+36.18)/30.36)
                t = 61-round(59*(y-datum-1.48)/9.75)
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Jeonbuk approaches","Close fittings"))]
dst.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
