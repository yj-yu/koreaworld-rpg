"""Cheongju Express Bus Terminal. Run node scripts/regional-landmarks/chungcheong/cheongju.mjs terminal-cheongju

Opening photograph, Chungcheong Times, 19 June 2025. The large inset
of folded glazing, pale upper corner, paired vents and thin canopies
face the street. Inside the coach court the same report shows square
piers, suspended wayfinding, a ribbed ceiling, a yellow strip and
concrete stops. https://www.cctimes.kr/news/articleView.html?idxno=851813
The adjoining shop's directory confirms Gagyeong-dong 1416 and the
bus stop on 2sunhwan-ro. No store artwork or trademarks are used.
https://www.ehyundai.com/newPortal/DP/WC/WC000000_V.do?branchCd=B00179000

Approximate the elevations on the existing game outline. The open
corner, bay spacing, dimensions and light levels are artistic estimates.
Closed doors only. This exterior does not run a ticket hall or buses.
"""
import json
import math
import sys
from pathlib import Path

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
solids, platforms, groups = [], [], ([], [])
DOOR, SKY, RIBBON, PANEL, LIGHT = range(1, 6)
PILLAR, STEEL, TRANSOM, LOBBY, TACTILE = range(6, 11)
SEAL, VENT, IVORY, CONCRETE, RESERVED = range(11, 16)
PAVEMENT = .125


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

def jamb(mat, p, q, low, high, tint=7, near=False):
    a, b = p
    x, z = q
    face(mat,[(a,low,b),(x,low,z),(x,high,z),(a,high,b)],tint,near)


def panel(mat,x0,x1,z0,z1,low,high,tint=7,near=False):
    """Three-sided projecting trim. The hidden rear is against the wall."""
    wall(mat,x0,x1,z1,low,high,tint,near)
    for x, a, b in [(x0,z0,z1),(x1,z1,z0)]:
        jamb(mat,(x,a),(x,b),low,high,max(1,tint-2),near)


def slab(x0,x1,z0,z1,finish):
    footprint = box(CONCRETE,x0,x1,z0,z1,-.26,PAVEMENT-.03)
    platforms.append(dict(pts=footprint,h=PAVEMENT))
    nx, nz = max(1,round((x1-x0)/4)), max(1,round((z1-z0)/5))
    for i in range(nx):
        for j in range(nz):
            a = x0+(x1-x0)*i/nx
            c = z0+(z1-z0)*j/nz
            flat(finish,rect(a,a+(x1-x0)/nx,c,c+(z1-z0)/nz)[::-1],PAVEMENT)


def post(x,z,w,d,h):
    edge = box(PILLAR,x-w/2,x+w/2,z-d/2,z+d/2,-8,h)
    solid(edge,h)
    box(STEEL,x-w/2-.023,x+w/2+.023,z-d/2-.023,z+d/2+.023,.10,.30,6,True)


def hall(p,q,span,depth,outward):
    """Reusable bay in the front and side elevations. Outward is the glass normal."""
    nx,nz = outward
    ux,uz = nz,-nx

    def pt(t,d):
        return (p+t*ux+d*nx,q+t*uz+d*nz)

    def sheet(mat,a,b,lo,hi,d,tint=7,near=False):
        jamb(mat,pt(a,d),pt(b,d),lo,hi,tint,near)

    def rail(mat,a,b,lo,hi,d,thick,near=False):
        sheet(mat,a,b,lo,hi,d+thick,7,near)
        if hi-lo > b-a:
            for s,t,k in [(d,d+thick,a),(d+thick,d,b)]:
                jamb(mat,pt(k,s),pt(k,t),lo,hi,6,near)
        else:
            flat(mat,[pt(a,d),pt(b,d),pt(b,d+thick),pt(a,d+thick)],lo,6,near)
            flat(mat,[pt(a,d+thick),pt(b,d+thick),pt(b,d),pt(a,d)],hi,6,near)

    # A return behind each entrance and a deeper fixed sidelight.
    r = span/2
    sheet(SEAL,-r,r,-8,4.18,-.09)
    for side in [-1,1]:
        sheet(TRANSOM,1.25*side,r*side,.15,3.96,.02,6)
        rail(STEEL,side*1.23-.046,side*1.23+.046,.13,4.19,.0,depth+.08)
        rail(STEEL,side*r-.034,side*r+.034,.13,4.18,0,.09)
        a,b = sorted([1.18*side,0])
        sheet(DOOR,a,b,.14,2.65,depth,7 if side>0 else 6)
        rail(STEEL,a,b,.14,.29,depth,.038)
        rail(STEEL,a-.025,a+.025,.16,2.65,depth,.046)
        # Twin brushed pull handles and two fixing lugs.
        t = .145*side
        rail(STEEL,t-.023,t+.023,.79,1.62,depth+.09,.058,True)
        for y in [.85,1.53]:
            rail(STEEL,t-.027,t+.027,y,y+.05,depth,.12,True)
        for y in [1.21,1.27]:
            sheet(IVORY,a+.03,b-.03,y,y+.025,depth+.013,5,True)
    sheet(RIBBON,-1.19,1.19,2.64,3.94,depth,6)
    rail(STEEL,-r,r,2.62,2.77,0,depth+.09)
    rail(STEEL,-r,r,3.94,4.17,0,depth+.17)
    sheet(LIGHT,-r+.06,r-.06,3.97,4.13,depth+.18,6,True)


# The lower wall steps back at the main doors and turns onto the
# passenger side. A single covered walking route follows that return.
solid(rect(-27.7,27.7,-36.8,36.8),35,5.66)
solid(rect(-27.7,26.7,-36.8,24),5.7)
solid(rect(26.7,27.7,-36.8,-6),5.7)
solid(rect(-27.7,-10.5,24,36.8),5.7)
solid([(-10.5,24),(26.7,24),(17.2,34.7),(-10.5,34.7)],5.7)
slab(-13.5,31.8,34,43,LOBBY)
slab(17,31.8,24,34,LOBBY)
slab(26.1,31.8,-6,24,LOBBY)

# Enclosed sides, left return and rear of the podium.
jamb(PANEL,(-27.7,36.8),(-27.7,-36.8),-8,35,6)
jamb(PANEL,(-27.7,-36.8),(27.7,-36.8),-8,35,5)
jamb(PANEL,(27.7,-6),(27.7,-36.8),-8,7.1,5)
jamb(SEAL,(27.7,-6),(26.34,-6),-8,5.7)
wall(PANEL,-27.7,-10.5,36.8,-8,7.1)
jamb(IVORY,(-10.5,36.8),(-10.5,34.25),-8,7.1)
jamb(IVORY,(26.34,24),(17.12,34.24),-8,5.7,5)
wall(PANEL,-10.5,17.12,34.24,-8,5.7,6)
jamb(PANEL,(26.34,24),(26.34,-6),-8,5.7,6)
flat(IVORY,rect(-27.7,27.7,-36.8,36.8),5.7,6)
flat(CONCRETE,rect(-27.7,27.7,-36.8,36.8)[::-1],35)
for x in [-6.4,0,6.4]:
    hall(x,34.35,6.32,.18,(0,1))
for x in [-9.92,-3.2,3.2,9.58]:
    post(x,34.7,.59,.94,5.7)

# Pale masonry arch on the neighbouring shopfront, set back under the return.
wall(SKY,10,17.06,34.28,.24,4.9,4)
for i in range(17):
    a,b = math.pi*i/17,math.pi*(i+1)/17
    def arch(t,r,z):
        return (13.49+.89*r*math.cos(t),1.4+r*math.sin(t),z)
    face(IVORY,[arch(a,3.44,34.61),arch(a,3.87,34.61),
                arch(b,3.87,34.61),arch(b,3.44,34.61)],7)
    face(PILLAR,[arch(a,3.44,34.61),arch(b,3.44,34.61),
                 arch(b,3.44,34.32),arch(a,3.44,34.32)],6,True)
for x in (10.05,16.51):
    panel(IVORY,x,x+.43,34.27,34.61,-8,1.405)
for i in range(-2,3):
    panel(STEEL,13.45+1.12*i,13.54+1.12*i,34.26,34.39,.22,4.6-abs(i)*.57)

# Black-and-silver eyebrow, square supports, reflected pools below the eave.
box(SEAL,-10,9.7,34.27,41.82,4.25,4.84)
solid(rect(-10.05,9.75,34.27,41.92),4.86,4.15)
box(IVORY,-10.05,9.75,41.79,41.92,4.42,4.86)
for x in (-9.18,8.9):
    post(x,40.7,.62,.62,4.26)
for j in range(6):
    for i in range(2):
        flat(LIGHT,rect(-9.94+3.26*j,-6.68+3.26*j,34.55+3.59*i,38.14+3.59*i),4.23)
for i in range(1,6):
    box(STEEL,-10+i*3.29,-9.94+i*3.29,34.48,41.78,4.17,4.25,5,True)
for i in range(5):
    t=i/5
    p=(26.37-9.22*t,24.02+10.25*t)
    q=(p[0]-1.84,p[1]+2.05)
    jamb(RIBBON,q,p,.17,4.25,5)
    jamb(STEEL,q,(q[0]+.08,q[1]-.075),.15,4.25)
flat(LIGHT,[(17.25,34.66),(26.75,24.08),(27.6,24.08),(27.6,36.7),(17.25,36.7)],5.68)

# Long sheltered side. The darker passenger ceiling stops short of
# the brighter, higher roof over the vehicle swept path.
solid(box(IVORY,27.64,38,-33,33,6.5,7.13),7.13,6.27)
box(SEAL,26.45,31.58,-6.26,32.82,4.37,4.78)
solid(rect(26.45,31.73,-6.26,32.82),4.8,4.25)
box(STEEL,31.55,31.73,-6.26,32.82,4.53,4.8,6)
for z in (-32,-16,0,16,32):
    post(37,z,.7,.7,6.55)
for i in range(6):
    z=-5.82+5*i
    post(26.98,z,1.12,1.03,5.7)
    hall(26.47,z+2.5,4.03,.135,(1,0))
    flat(LIGHT,rect(26.56,31.56,z,z+4.99),4.345)
    # The tactile strip and its crossways can be followed back to the corner.
    flat(TACTILE,rect(29.51,29.89,z,z+5)[::-1],.136)
    flat(TACTILE,rect(27.04,29.51,z+2.3,z+2.7)[::-1],.136,6,True)
    flat(TACTILE,rect(30.87,31.13,z,z+5)[::-1],.136,5)
    # Low edging at each gate. Leave the door sightline free.
    box(CONCRETE,31.27,31.81,z+.29,z+.83,.119,.218,7,True)
    box(SEAL,31.63,31.82,z+.29,z+.37,.121,.222,5,True)
post(26.34,24.12,.82,.90,5.7)
for i in range(2):
    flat(LIGHT,rect(26.65,31.56,24.18+i*4.3,28.48+i*4.3),4.345)
for i in range(10):
    x=26.65+.51*i
    box(SEAL,x,x+.051,-6.08,32.7,4.277,4.36,6,True)
for i in range(16):
    z=-31.65+4.14*i
    flat(LIGHT,rect(31.81,37.85,z,z+2.7),6.47,5)
    box(CONCRETE,28,37.92,z-.3,z-.12,6.29,6.55,6,True)
    flat(IVORY,rect(32.2,37.31,z+.75,z+.94),6.39,7,True)


# Carry the tactile route through the estimated open corner. Mitred joints
# share vertices at the bend and leave the passenger lane clear of piers.
def guide(points):
    unit = []
    for (a,b),(x,z) in zip(points,points[1:]):
        length = math.hypot(x-a,z-b)
        unit.append(((z-b)/length,(a-x)/length))
    sides = []
    for i,(x,z) in enumerate(points):
        u,v = unit[max(0,i-1)]
        s,t = unit[min(i,len(unit)-1)]
        k = .19/(1+u*s+v*t)
        sides.append([(x+(u+s)*k*d,z+(v+t)*k*d) for d in (-1,1)])
    for (p,q),(r,t) in zip(sides,sides[1:]):
        flat(TACTILE,[q,p,r,t],.136,6)


guide([(29.7,24.18),(29.7,25),(29.28,26.17),(18.42,37.71),
       (16.55,38.6),(.26,38.6)])
guide([(0,35.07),(0,38.34)])
guide([(0,38.86),(0,42.92)])
flat(TACTILE,rect(-.26,.26,38.34,38.86)[::-1],.136)

# Only the arrival label actually visible in the opening photograph.
# No route names or commercial graphics.
solid(box(SEAL,28.75,30.45,23.19,23.36,3.17,4.34),4.34,3.16)
wall(IVORY,28.8,30.4,23.38,3.38,4.28)


# Existing 55.4 x 73.6 m podium. Keep its roof, garden and two towers
# in the original JS frame. Roll the principal upper window out in facets.
wall(PANEL,-27.7,-10.5,36.8,7.1,35)
panel(IVORY,-27.7,-10.5,36.76,37.21,18.3,35.6)
flat(IVORY,rect(-27.7,-10.5,36.76,37.21),18.3,5)
# The high dark advertising area is left as plain cladding.
panel(SEAL,-27.55,-21.05,37.19,37.28,29.3,35.51)
for i in range(7):
    for k in range(5):
        x,z=-26.8+2.32*i,19.19+3.12*k
        if (i<3 and k>=3) or (i<2 and k<3):
            continue
        wall(CONCRETE,x,x+1.14,37.26,z,z+.83,7,True)
        wall(IVORY,x+.03,x+1.14,37.27,z,z+.72,7,True)
for i in range(12):
    x=-27.57+i*1.39
    wall(RIBBON,x,x+1.29,36.88,15.85,18.32,7)
for x in (-27,-25.2):
    wall(VENT,x,x+1.45,37.25,20.1,28.21,5)

edge=[(-10.5,36.77),(-9.25,34.35),(-1.5,34.35),
      (1.15,34.57),(3.65,35.26),(6.1,36.21),(8.42,37.02)]
for i,((a,c),(b,d)) in enumerate(zip(edge,edge[1:])):
    jamb(PANEL,(a,c),(b,d),9.25,15)
    jamb(SKY,(a,c),(b,d),15,26.25,6 if i in (0,3) else 7)
    jamb(PANEL,(a,c),(b,d),26.25,35)
    # Close the returns above and below the inset.
    flat(IVORY,[(a,c),(b,d),(b,31),(a,31)],35)
    flat(PANEL,[(a,c),(a,37.09),(b,37.09),(b,d)],9.25,5)
    count = max(1,round(math.hypot(b-a,d-c)/1.38))
    for j in range(count):
        x,z=a+(b-a)*j/count,c+(d-c)*j/count
        panel(STEEL,x-.046,x+.046,z-.085,z+.205,14.92,26.33,6)
        jamb(SKY,(x+.17,z+.068),(x+.72*(b-a)/count,z+.068+.72*(d-c)/count),27.34,29.7,5,True)
    for y in (15,18.69,22.47,26.2):
        jamb(STEEL,(a,c+.099),(b,d+.099),y,y+.095,6,True)
wall(IVORY,-10.5,8.42,36.76,5.7,9.27)
for i in range(9):
    x=-10.33+i*2.06
    wall(RIBBON,x,x+1.875,36.81,6.1,8.85,6)
box(STEEL,-10.46,8.47,36.76,37.02,5.63,5.87)
# Right ventilation array with the slim, silver-edged strip of windows.
wall(PANEL,8.42,27.7,36.8,5.7,35)
jamb(PANEL,(8.42,37.02),(8.42,36.8),5.7,35)
for i in range(8):
    x=8.68+2.32*i
    wall(SKY,x,x+2.28,36.87,24.13,26.47,6)
for y in (23.88,26.47):
    box(IVORY,8.37,27.76,36.78,37.24,y,y+.25)
for x in (17.63,23.05):
    for y in (6.79,12.23,17.68,28.41):
        wall(VENT,x,x+3.06,36.89,y,y+3.74,6)
        panel(PILLAR,x-.14,x+3.21,36.84,37.01,y-.14,y,5,True)
        wall(PANEL,x+1.46,x+1.58,36.94,y,y+3.74,6,True)

for i in range(6):
    z=-36.8+i*73.6/6
    jamb(PANEL,(27.7,z+73.6/6),(27.7,z),7.1,35,6 if i%2 else 7)
    for x in (-27.74,27.74):
        for y in (11.9,24.2):
            jamb(RIBBON,(x,z+10.8),(x,z+1),y,y+2.44,6)
        for y in (16,28.5):
            jamb(VENT,(x,z+7.6),(x,z+4.24),y,y+3.3,6,True)
for y in (9.2,20.7,28.6):
    for k in range(6):
        x=-26.95+k*9
        wall(RIBBON,x,x+7.5,-36.88,y,y+2.3,6)


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= 15 or not 0 < tint <= 7:
            raise ValueError("Unknown Cheongju material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid court mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Cheongju")
    rows = []
    for poly,(vertices,slot,tint) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2),(2,32)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            if slot == DOOR:
                # Reflect one continuous beam across the two leaves.
                s = (32 if tint == 7 else 2)+round((s-2)*.49)
            if slot == SKY and min(p[1] for p in vertices) == 15:
                # One reflection across the folded window.
                s = 2+round(59*(x+10.5)/18.92)
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    if len(rows) != len(mesh.loops):
        raise ValueError("Unexpected face size in "+name)
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Cheongju approaches","Close fittings"))]
dst = Path(sys.argv[sys.argv.index("--")+1])
dst.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
