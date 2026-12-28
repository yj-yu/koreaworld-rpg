"""Wando harbour, exterior arrival forecourt and quay. Blender 4.3.2.
Rebuild with node scripts/gen-ferry-wando-coastal.mjs, which passes in the
existing wall corners, roof, drum and model datum.

Korea Tourism Organization, street view (leaning glass, two lines of text,
white round piers, louvres, square windows, waiting seats and orange brick)
https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=604d8a78-4fa2-4912-9b5f-13e5d309dac3
Esri World Imagery, 34.316662 N 126.761437 E (shape of the two wings,
seaward galleries, approach and parking side). No imagery is embedded.

Apertures, heights, column centres, paving pattern, quay elevation and
evening light are architectural estimates. This is an exterior model,
with no operable doors, berthing points or service announcements.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(src.read_text())
wall, roof, datum = plan["wall"], plan["roof"], plan["ground"]
bpy.ops.wm.read_factory_settings(use_empty=True)
solids, platforms = [], []
groups = ([], [])
PAVING = 5/64
DOOR, GLASS, BRICK, EAVE, SOFFIT = range(1, 6)
PORCELAIN, CHROME, STONE, LIT_STONE, KERB = range(6, 11)
GASKET, GRILLE, FIN, BASE = range(11, 15)


def mix(p, q, t):
    return [a+t*(b-a) for a,b in zip(p,q)]


def level(p, y):
    return (p[0],y,p[1])


def face(mat, vertices, tint=7, near=False):
    groups[near].append((vertices,mat,tint))


def cover(mat, points, height, tint=7, near=False):
    face(mat,[level(p,height) for p in points],tint,near)


def panel(mat, p, q, lo, hi, tint=7, near=False):
    face(mat,[level(p,lo),level(q,lo),level(q,hi),level(p,hi)],tint,near)


def solid(pts, high, low=None):
    solids.append(dict(pts=pts, h=high, **({"low":low} if low is not None else {})))


class Wall:
    """Distance along a wall and perpendicular offset towards the street."""
    def __init__(self, p, q):
        self.p = p
        self.length = math.dist(p,q)
        self.u,self.v = [(b-a)/self.length for a,b in zip(p,q)]

    def at(self, x, d=0):
        return [self.p[0]+self.u*x-self.v*d, self.p[1]+self.v*x+self.u*d]

    def sheet(self, mat, a,b,d, lo,hi, tint=7, near=False):
        panel(mat,self.at(a,d),self.at(b,d),lo,hi,tint,near)

    def reveal(self, mat, x,d,e, lo,hi, tint=7, near=False):
        panel(mat,self.at(x,d),self.at(x,e),lo,hi,tint,near)

    def rect(self,a,b,d,e):
        return [self.at(a,d),self.at(b,d),self.at(b,e),self.at(a,e)]

    def box(self, mat, a,b,d,e, lo,hi, tint=7, near=False):
        outline = self.rect(a,b,d,e)
        for i,p in enumerate(outline):
            panel(mat,outline[i-1],p,lo,hi,tint if i%2 else max(1,tint-2),near)
        for y in (lo,hi):
            cover(mat,outline,y,tint,near)


def circle(p, r, count):
    return [[p[0]+r*math.cos(math.tau*i/count),p[1]+r*math.sin(math.tau*i/count)]
            for i in range(count)]


def band(p, r, lo, hi, mat, count, tint=7, near=False):
    edge = circle(p,r,count)
    for i,q in enumerate(edge):
        panel(mat,edge[i-1],q,lo,hi,tint,near)


def column(p, r, top, count=12):
    shoe = r+.044
    band(p,r,PAVING,top,PORCELAIN,count)
    band(p,shoe,PAVING,.27,BASE,count)
    band(p,shoe,.27,.305,CHROME,count,near=True)
    band(p,r+.018,top-.12,top,EAVE,count,6,True)
    outer,inner = circle(p,shoe,count),circle(p,r,count)
    for i,b in enumerate(outer):
        face(CHROME,[level(outer[i-1],.302),level(b,.302),
                     level(inner[i],.32),level(inner[i-1],.32)],6,True)
    solid(circle(p,shoe,8),top)


def curve(axis, a,b, y0,y1, mat, shift, tint=7, near=False):
    # The upper storey leans towards the eave. Its top meets the existing
    # underside exactly. All vertical rails follow the same rake.
    points = [(a,y0),(b,y0),(b,y1),(a,y1)]
    face(mat,[level(axis.at(x,shift-.115*(9.58-y)),y) for x,y in points],tint,near)


street = Wall(wall["a"],wall["B"])
east = Wall(wall["B"],wall["C"])
quay = Wall(wall["g"],wall["H"])

def entrance(axis, centre, width, low, light=7):
    # Two recessed leaves and an aluminium header. The collision face is
    # the glass plane, rather than the front edge of the projecting jambs.
    a,b = centre-width/2,centre+width/2
    y = PAVING
    axis.sheet(GASKET,a,b,.0,-.5,low)
    for i,(x0,x1) in enumerate(((a+.1,centre-.036),(centre+.036,b-.1))):
        axis.sheet(DOOR,x0,x1,.022,y+.116,y+2.41,light-i)
        axis.sheet(FIN,x0,x1,.052,y+.94,y+.981,5,True)
        axis.sheet(CHROME,x0,x1,.052,y+.15,y+.184,5,True)
        position = centre+(-1 if not i else 1)*.165
        axis.box(CHROME,position-.025,position+.025,.097,.155,y+.77,y+1.52,7,True)
        for bottom in (y+.8,y+1.42):
            axis.reveal(CHROME,position,.02,.116,bottom,bottom+.05,7,True)
    axis.sheet(CHROME,a,b,.059,y,y+.116,5)
    for x in (a+.05,b-.05,centre):
        axis.sheet(CHROME,x-.04,x+.04,.068,y,y+2.47,6)
    for x in (a,b):
        axis.reveal(BASE,x,.02,.083,y,y+2.59)
        axis.sheet(CHROME,x-.048,x+.048,.083,y,y+2.59)
    axis.box(CHROME,a-.06,b+.06,.02,.32,y+2.44,y+2.66,6)
    solid(axis.rect(a-.06,b+.06,.02,.332),y+2.67,y+2.44)
    axis.sheet(EAVE,a+.1,b-.1,.328,y+2.47,y+2.53,7,True)
    for left,right in ((a,centre-.04),(centre+.04,b)):
        axis.sheet(GLASS,left,right,.026,y+2.71,low-.06,light)
    cover(GRILLE,axis.rect(a-.065,b+.065,.08,.89),y+.012,4)


# Street entrance. Preserve the two door centres on the original wall.
for mid in (4.4,9):
    entrance(street,mid,3.15,4.04)
for a,b in ((0,2.825),(5.975,7.425),(10.575,11.89)):
    street.sheet(BASE,a,b,0,-.5,.26)
    street.sheet(GLASS,a,b,0,.26,4.08,4)
    for x in (a+.02,(a+b)/2,b-.02):
        street.sheet(CHROME,x-.032,x+.032,.066,.21,4.08,4)
    street.sheet(CHROME,a,b,.066,2.72,2.78,5)
street.sheet(BRICK,11.89,street.length,0,-.55,4.1)
street.sheet(CHROME,0,street.length,0,4.0,4.94,5)
# Sloping upper glass above both entrances. Turn the corner behind the
# original silver infill and bring the sunshade out in front of the glass.
for side,count in ((street,8),(east,15)):
    start = 0 if side == street else .03
    for j in range(count):
        x0,x1 = j*side.length/count,(j+1)*side.length/count
        curve(side,x0,x1,4.76,9.81,GLASS,start,7-(j+1)%3)
        curve(side,x0-.037,x0+.037,4.76,9.81,GASKET,.112,6)
        curve(side,x0-.019,x0+.019,4.76,9.81,CHROME,.137,6,True)
    for y in (4.96,6.4,7.96,9.47):
        curve(side,0,side.length,y,y+.065,GASKET,.141,5)
    # Close the return at the head of the angled wall.
    for x in (0,side.length):
        face(GASKET,[level(side.at(x,d),y) for d,y in ((-.56,4.75),(.095,4.75),(.095,9.81))],5)

# Brick reveal and small square windows under the louvres on the parking side.
for i in range(6):
    p,q = i*east.length/6,(i+1)*east.length/6
    east.sheet(BRICK,p,q,0,-.67,4.07,7-i%2)
    if i in (0,1):
        continue
    middle = (p+q)*.5
    east.sheet(GASKET,middle-.64,middle+.64,.021,1.16,2.47)
    east.sheet(GLASS,middle-.53,middle+.53,.039,1.24,2.39,5)
    for u in (middle-.63,middle+.63):
        east.sheet(FIN,u-.046,u+.046,.064,1.16,2.47)
    east.box(BASE,middle-.7,middle+.7,0,.16,1.1,1.18,7,True)
east.sheet(CHROME,0,east.length,0,4.0,4.94,5)
for u in (22.49,27.31):
    east.sheet(GRILLE,u-.83,u+.83,.07,2.94,3.76,7)
for group in ((1.04,11.3),(11.97,21.9)):
    a,b = group
    for j in range(7):
        y=5.17+.615*j
        east.sheet(FIN,a,b,.46,y,y+.116,7)
        cover(CHROME,east.rect(a,b,.14,.46),y+.116,6,True)
        cover(BASE,east.rect(a,b,.14,.46),y,6,True)
    for k in range(5):
        x = a+.09+(b-a-.18)*k/4
        east.sheet(BASE,x-.056,x+.056,.118,5.11,9.18,5)
        for y in (5.18,8.87):
            east.reveal(CHROME,x,-.53,.28,y,y+.083,5,True)

def loops(pairs):
    return [p for p,q in pairs]+[q for p,q in reversed(pairs)]


def awning(pairs, underside, top):
    # Work in transverse bands so joints and recessed downlights continue
    # round the bend. Only cap the ends once, with no coincident faces.
    for j,(a,b) in enumerate(pairs[1:]):
        p,q = pairs[j]
        cover(EAVE,[p,a,b,q],top,6-j%2)
        panel(BASE,p,a,underside,top,4)
        panel(EAVE,q,b,underside,top)
        cuts = max(1,round(math.dist(q,b)/3.4))
        for k in range(cuts):
            lo,hi = k/cuts,(k+1)/cuts
            u,v = mix(q,b,lo),mix(q,b,hi)
            cover(SOFFIT,[mix(p,a,lo),mix(p,a,hi),v,u],underside,7-j%2)
            seam = Wall(u,v)
            seam.sheet(GASKET,0,seam.length,.014,underside+.07,underside+.105,6)
            seam.sheet(CHROME,0,.03,.022,underside+.03,top-.035,3,True)
    for a,b in (pairs[0],pairs[-1]):
        panel(EAVE,a,b,underside,top)
    # Include a 9 cm camera margin under the soffit. When the walking boom
    # lifts above a shoulder, the pitched near plane can otherwise graze it.
    solid(loops(pairs),top,underside-.09)


# Open colonnade with room for a straight approach to each door.
# Position the right pier *between* the two paths, not in the second path.
canopy = [
    ([-47,17.3],[-47,24.8]), ([-43,17.8],[-43,28.3]),
    ([-34,17.8],[-34,29.5]), ([-23,17.8],[-23,30.12]),
    ([-16.4,18.8],[-15.4,30.65]), ([-12.5,24.81],[-12.1,30.52]),
    (street.at(5,-.29),[-6.2,29.86]), (street.at(9,-.29),[-1,27.42]),
    (street.at(street.length,-.36),[6,23.3]),
    (east.at(14,-.36),[17.84,14.09]), (east.at(east.length,-.36),[29.12,5.37]),
]
awning(canopy,4,4.6)
for p in ([-43.4,26.2],[-33,27.6],[-22.6,28.4],[-12.4,28.6],street.at(6.7,4.35)):
    column(p,.52,4)

# The seat bank visible under the canopy is outside both approach lanes.
east.box(BASE,.7,3.84,.16,.57,.437,.501,5)
for x in (1.12,3.41):
    east.box(GASKET,x-.071,x+.071,.23,.53,PAVING,.454,6)
for i in range(5):
    x=.79+.603*i
    east.sheet(CHROME,x,x+.55,.19,.47,1.06,6)
    cover(CHROME,east.rect(x,x+.55,.17,.65),.517,7)
    for u in (x+.13,x+.27,x+.41):
        east.sheet(GASKET,u,u+.029,.21,.59,.96,5,True)
solid(east.rect(.68,3.87,.1,.66),1.066)

# Quay wing. Keep three existing openings but make no claim that the game
# provides sailings here. Place supports in the gaps between doorways.
for x in (5,13,21):
    entrance(quay,x,2.8,4.19,5)
for a,b in ((0,3.6),(6.4,11.6),(14.4,19.6),(22.4,quay.length)):
    quay.sheet(BASE,a,b,0,-.55,.82)
    for i in range(3):
        x=a+i*(b-a)/3
        quay.sheet(GLASS,x,x+(b-a)/3,0,.82,4.2,5-i)
        quay.sheet(CHROME,x-.05,x+.05,.052,.8,4.2,5)
awning([([x,-25.2],[x,-32.04]) for x in (54,44,32,20,10,2)],3.3,3.65)
for x in (53.4,47.8,42.2,36.6,31,23,15,7,2.6):
    column([x,-31.62],.125,3.3,8)

# The landing, arcade and open east path are one continuous surface. The
# two central paving bands line up with the two doorways, including the
# shallow dropped kerb to the forecourt.
inside = [0,2.28,6.7,11.12,street.length]
apron = [
    ([-47,17],[-47,31]), ([-38,17],[-38,32]),
    ([-24,17],[-24,32.4]), ([-16.1,19.2],[-16.1,33.55]),
    *[(street.at(u,-.19),street.at(u,9.8)) for u in inside],
    ([12.5,12.28],[19,19.6]), ([25.2,2.49],[31,8]),
    ([37,-9.32],[41,-5.2]), ([44.93,-20.32],[51,-17]),
    ([43.13,-25.2],[54,-25.4]), ([42.95,-25.2],[54,-32.56]),
    ([31.84,-26.1],[31.84,-33.12]), ([22.7,-26.43],[22.7,-33.12]),
    ([14.91,-26.66],[14.91,-33.12]), ([6.93,-27],[6.93,-33.12]),
    ([1,-26.8],[1,-33.12]),
]
for j,(a,b) in enumerate(apron[1:]):
    p,q = apron[j]
    surface = LIT_STONE if j in (5,6) else STONE
    n = max(1,round(math.dist(q,b)/5.65))
    for i in range(n):
        p0,p1 = mix(p,a,i/n),mix(p,a,(i+1)/n)
        q0,q1 = mix(q,b,i/n),mix(q,b,(i+1)/n)
        cover(surface,[p0,p1,q1,q0],PAVING,7)
    panel(BASE,p,a,-.2,PAVING)
    if j not in range(4,8):
        panel(BASE,q,b,-.2,PAVING)
for a,b in (apron[0],apron[-1]):
    panel(BASE,a,b,-.2,PAVING)
platforms.append(dict(pts=loops(apron),d=PAVING))

# The world-ground layer uses a 10 m relative grade under this terrace.
# Keep the kerb bevel and its walkable plane on the same control points.
edge, drop, length = 1/128, 9.8, 1.5
for lo,hi in zip(inside,inside[1:]):
    face(KERB,[level(street.at(u,v),y) for u,v,y in (
        (lo,drop,PAVING),(hi,drop,PAVING),(hi,drop+length,edge),(lo,drop+length,edge))])
for x in (0,street.length):
    face(BASE,[level(street.at(x,v),y) for v,y in (
        (drop,-.1),(drop+length,-.1),(drop+length,edge),(drop,PAVING))])
platforms.append(dict(pts=street.rect(0,street.length,drop,drop+length),end=edge))

def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= 15 or not 0 < tint <= 7:
            raise ValueError("Unknown Wando material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid terminal mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Wando")
    rows = []
    for poly,(vertices,slot,tint) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        # A continuous reflection across each angled run of upper glazing.
        upper = slot == GLASS and min(p[1] for p in vertices) > 4.6
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            if upper:
                axis = street if abs(nx) < .5 else east
                distance = (x-axis.p[0])*axis.u+(-z-axis.p[1])*axis.v
                s = 2+round(59*max(0,min(1,distance/axis.length)))
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Wando approaches","Close fittings"))]
dst.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
