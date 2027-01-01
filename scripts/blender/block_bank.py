"""Bank of Korea Money Museum, Namdaemun-ro 39, Seoul. Metres, +Z towards the fountain.

node scripts/fit-bank-portico.mjs --write

Placement, 0.639 rad rotation, exclusion outline, 26.8 m height budget
and approxDims from the existing landmark. The ground at the front steps is about 0.44 m
below its DEM pivot. A pair of curved approaches flank the stairs.
Street details, slope and rise are estimated from the reference views.

Visual references, not textures:
https://commons.wikimedia.org/wiki/File:Bank_of_Korea_Museum_20240219.jpg
https://commons.wikimedia.org/wiki/File:韓国銀行貨幣金融博物館_2023.jpg
https://commons.wikimedia.org/wiki/File:Bank_of_Korea_20070103.jpg
https://commons.wikimedia.org/wiki/File:BankofKoreaMuseum.jpg
https://commons.wikimedia.org/wiki/File:Bank_of_Korea_Museum_-_panoramio.jpg
https://commons.wikimedia.org/wiki/File:Bank_of_Korea.jpg
https://commons.wikimedia.org/wiki/File:BOK_main_office2.jpg
https://commons.wikimedia.org/wiki/File:BOK_main_office3.jpg

Five bays between projecting gables, dark ribbed domes, a low stone
portico and an arched roof lantern. Depths, dimensions, reliefs, roof,
side and rear elevations and after-dark lighting are estimates.
"""
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/blender"))
from sky_hyperion import Plane, Surface

PI = math.pi
sin, cos = math.sin, math.cos
PALE, STONE, ASH = 0xeee7d9, 0xd8d1c7, 0xbab1a5
GRIT, VEIN = 0x948d83, 0x787167
SLATE, EDGE, COPPER = 0x525755, 0x343832, 0x656358
IRON, PANEL, BRASS = 0x302e29, 0x303a40, 0xa99062
stone = Surface("Museum_granite", .79, .025)
roof = Surface("Ribbed_copper", .56, .33)
iron = Surface("Cast_iron", .45, .45)
glass = Surface("Bronze_sash", .26, .34)
windows = Surface("Night_Glow_Exhibits", .32, .17, (.31, .19, .083))


class Portico(Surface):
    """Baked granite, engraved plaque and soft reflected light share the existing lamp batch."""
    def __init__(self):
        super().__init__("Night_Glow_Portico", .52, .03, (.82, .57, .28))
        self.tiles = {}

    def tile(self, pts, color=0xffffff, rect=(9, 75, 108, 48), gain=1):
        x, y, w, h = rect
        uv = [(x,y+h),(x+w,y+h),(x+w,y),(x,y)]
        for j, (u,v) in enumerate(uv):
            self.tiles[len(self.points)+j] = (u/256, 1-v/128)
        self.add(pts, color, gain)

    def emit(self):
        count = super().emit()
        mesh = bpy.data.meshes[self.name]
        tex = mesh.uv_layers.new(name="PortalUV").data
        for loop in mesh.loops:
            tex[loop.index].uv = self.tiles.get(loop.vertex_index, (232/256, 14/128))
        return count


lamps = Portico()
PLINTH = (136, 60, 111, 20)
SHRUB = (130, 95, 54, 30)
TREAD = (9, 75, 108, 48)
walk_planes = []
blockers = [[-26.8,32.8,-15,17.52,26.8], [-41.6,-18,-28.6,-9.6,16.3]]


# The local symmetry axis is 3 m east of the original pivot.
def xyz(x, y, z):
    return x + 3, y, z


world = Plane(xyz)


def lathe(m, x, z, profile, n=16, phase=0):
    """Profile is (height, radius, colour of the band below)."""
    old = None
    for y, r, color in profile:
        band = [xyz(x+r*sin(phase+i*2*PI/n), y, z+r*cos(phase+i*2*PI/n))
                for i in range(n)]
        if old:
            for i in range(n):
                m.add([old[i-1], old[i], band[i], band[i-1]], color,
                      .95 if i % 3 == 0 else 1)
        old = band
    m.add(band, color)


def rail(p, m, a, b, w, d, color):
    """A flat ornamental bar in the plane of the facade."""
    x, y = a
    u, v = b
    s = .5*w/math.hypot(u-x, v-y)
    dx, dy = s*(y-v), s*(u-x)
    m.add([p(x-dx,y-dy,d), p(u-dx,v-dy,d), p(u+dx,v+dy,d), p(x+dx,y+dy,d)], color)


def arch(p, m, x, y, r, h, width, d, color, n=12, start=0, stop=PI):
    def point(i, dr):
        a = start + (stop-start)*i/n
        return p(x+(r+dr)*cos(a), y+(h+dr)*sin(a), d)
    for i in range(n):
        m.add([point(i,0), point(i,width), point(i+1,width), point(i+1,0)], color)


def window(p, x, bottom, w, height, rise=0, lit=False, rods=5, detail=True):
    """Recessed inner glazing, splayed masonry reveals and a segmented lintel."""
    r, top = w/2, bottom+height
    l, t = x-r, x+r
    panel = windows if lit else glass
    shade = PANEL if lit else 0x354048
    p.panel(panel,l,t,bottom,top,.025,shade)
    p.box(stone,x,bottom-.16,.32,w+.44,.18,.55,ASH)
    for u, side in ((l,-1),(t,1)):
        stone.add([p(u,bottom,.04),p(u-.06*side,bottom,.39),
                   p(u-.06*side,top,.39),p(u,top,.04)][::side],VEIN)
        p.panel(iron,u-.065,u+.065,bottom,top,.40,IRON)
    # The front is flush at depth .39, with a dark edge under each voussoir.
    n = 8 if rise else 1
    def rim(i,dy,d):
        a = 2*i/n - 1
        return p(x+r*a,top+rise*(1-a*a)+dy,d)
    for j in range(n):
        if rise:
            panel.add([p(x,top,.025),rim(j+1,0,.025),rim(j,0,.025)],shade)
        stone.add([rim(j,0,.035),rim(j+1,0,.035),rim(j+1,0,.39),rim(j,0,.39)],VEIN)
        stone.add([rim(j,0,.39),rim(j+1,0,.39),rim(j+1,.19,.39),rim(j,.19,.39)],
                  ASH if j % 2 else STONE)
        iron.add([rim(j,-.07,.25),rim(j+1,-.07,.25),rim(j+1,0,.25),rim(j,0,.25)],IRON)
    if rise:
        stone.add([p(x-.18,top+rise-.05,.47),p(x+.18,top+rise-.05,.47),
                   p(x+.265,top+rise+.43,.47),p(x-.265,top+rise+.43,.47)],PALE)
    for j in range(1,rods):
        mid = l+j*w/rods
        half = .04 if j*2==rods else .02
        p.panel(iron,mid-half,mid+half,bottom,top+rise*(1-(2*j/rods-1)**2),.23,IRON)
    for j in range(1,6 if detail else 4):
        h = bottom+j*height/(6 if detail else 4)
        p.panel(iron,l,t,h-.03,h+.03,.26,IRON)
    if detail and not rise:
        for j in range(1,12,2):
            mid = l+j*w/12
            p.panel(iron,mid-.017,mid+.017,bottom,top,.28,EDGE)


def coping(p, width, height=15.38, balusters=True):
    for h, t, d, c in [(-1.63,.14,.49,ASH),(-1.39,.09,.50,PALE),(-.34,.13,.62,ASH),
                       (-.20,.18,.91,VEIN),(0,.17,.90,STONE),(.17,.08,.98,SLATE)]:
        p.box(roof if c==SLATE else stone,0,height+h,d*.5,width+.12,t,d,c)
    if not balusters:
        return
    n = round(width/.51)
    for i in range(n):
        x = width*((i+.5)/n-.5)
        p.panel(stone,x-.11,x+.11,height+.21,height+1.02,.48,ASH)
        p.panel(stone,x-.17,x+.17,height+.54,height+.82,.49,STONE)
    p.box(stone,0,height+.99,.39,width,.16,.63,PALE)
    for x in (-width*.49,width*.49):
        p.box(stone,x,height+.23,.43,.44,.79,.53,STONE)


def ashlar(p, width):
    # Four cut courses over a continuous backing. The heavier joint below
    # the water table catches the edge shadow from the dressed sill.
    span = width / round(width/1.38)
    for k in range(4):
        y = -.53+k*.46
        u = -width/2
        while u < width/2-.01:
            v = min(width/2,u+span*(.5 if k%2 and u == -width/2 else 1))
            color = (0xaea79d, 0xb8afa4, 0xb5ab9d)[(k+round(u*3))%3]
            lamps.tile([p(u,y,.356), p(v-.014,y,.356), p(v-.014,y+.442,.356),
                        p(u,y+.442,.356)], color, PLINTH, .81 if not k else 1)
            u = v
    p.panel(stone,-width/2,width/2,1.28,1.323,.368,VEIN)
    p.box(stone,0,-.38,.35,width,.22,.18,GRIT)


def walking(verts):
    # Coordinates before yaw, around the same +3 m offset as the model.
    walk_planes.append([[x+3,z,y] for x,y,z in verts])


def barrier(l,r,back,front,h,sign=1):
    blockers.append([3+l,3+r,back,front,h] if sign>0 else [3-r,3-l,back,front,h])


def slab(left,right,back,front,y,blocks):
    walking([(left,y,front),(right,y,front),(right,y,back),(left,y,back)])
    # The cap UVs point downhill. A thin bullnose casts a darker riser.
    world.panel(stone,left,right,-1.14,y,front,0x9d9182)
    world.panel(stone,left,right,y-.058,y-.032,front+.013,VEIN)
    world.panel(stone,left,right,y-.033,y,front+.022,PALE)
    for x,s in [(left,-1),(right,1)]:
        a,b = (back,front) if s<0 else (front,back)
        stone.add([xyz(x,-1.14,a),xyz(x,-1.14,b),xyz(x,y,b),xyz(x,y,a)],ASH)
    rows = max(1,round((front-back)/1.68))
    for i in range(blocks):
        l = left+(right-left)*i/blocks
        r = left+(right-left)*(i+1)/blocks
        for k in range(rows):
            b = back+(front-back)*k/rows
            f = back+(front-back)*(k+1)/rows
            cut = TREAD if f-b>.7 else (9,92,108,10)
            col = (0xc9bfaf,0xd1c8bb,0xccc4b7)[(i+k*2)%3]
            lamps.tile([xyz(l,y,f+.002),xyz(r,y,f+.002),xyz(r,y,b),xyz(l,y,b)],col,cut)


# Photo-matched end walls return into two quarter-circle ramps. A matte
# cap, undercut and coursed outside face articulate the pedestrian view.
def ramp(sign):
    # The existing C7 footpaths converge just outside the lawn. Stretch
    # the arc laterally, bringing each toe back inside the museum plot.
    toe = -.467 if sign<0 else -.397
    half, throat, radius, mouth = 4.54,3.15,7.12,28
    def p(a,r,h=0):
        y = .31+(toe-.31)*a*2/PI+h
        return sign*(half+(r+.65)*sin(a)),y,mouth-r*cos(a)-1.91*sin(a)**2

    def face(pts,col,tile=None):
        if sign<0:
            pts = [pts[j] for j in (1,0,3,2)]
        verts = [xyz(*q) for q in pts]
        if tile:
            lamps.tile(verts,col,tile)
        else:
            stone.add(verts,col)

    def cap(a,b,l,r,y,col,tile=None):
        face([p(a,l,y),p(b,l,y),p(b,r,y),p(a,r,y)],col,tile)

    def side(a,b,r,h,t,col,tile=None):
        face([p(a,r,h),p(b,r,h),p(b,r,t),p(a,r,t)],col,tile)

    # Keep the raised edges impassable from the ground. The tapered
    # final sections are flush with the approach, so leave them open.
    for edge,sign_r in ((throat,1),(radius,-1)):
        vertices = []
        for r,steps in ((edge,range(0,7,2)),(edge+.17*sign_r,range(6,-1,-2))):
            for step in steps:
                x,_,z=p(PI*step/16,r)
                vertices.append([round(3+x,2),round(z,2)])
        blockers.append(dict(pts=vertices,h=.41))
    for k in range(8):
        a,b = PI*k/16, PI*(k+1)/16
        walking([p(a,throat),p(b,throat),p(b,radius),p(a,radius)])
        for j in range(3):
            l=throat+(radius-throat)*j/3
            cap(a,b,l,l+(radius-throat)/3,0,0xc8bdaa if (j+k)%3 else 0xd6c9b7,TREAD)
        side(a,b,throat,-1.10,-.12,0x8b8073)
        for j in range(2):
            h = -.585-.414*j
            side(a+.002,b-.002,throat-.011,h,h+.39,0xb9afa3,PLINTH)
        side(b,a,radius,-1.10,-.12,0xb1a99a,PLINTH)
        for edge,flip in ((throat,1),(radius,-1)):
            l,r=sorted((edge-.028*flip,edge+.22*flip))
            # Both ramp entries finish flush. The stone cheeks taper at
            # the final segment so they never cut across the open toe.
            top=.105 if k<7 else .046
            side(a,b,l,-.145,top,ASH,PLINTH)
            side(b,a,r,-.145,top,ASH,PLINTH)
            cap(a,b,l,r,top,PALE)
            if k<7:
                side(a,b-.002,l-.002,-.188,-.147,VEIN)
                side(b-.002,a,r+.002,-.188,-.147,VEIN)
            if k in (6,7):
                face([p(b,l,-.145),p(b,r,-.145),p(b,r,top),p(b,l,top)],ASH)
    # Close the exposed lower end against the sloping DEM.
    face([p(PI/2,throat,-.48),p(PI/2,radius,-.48),
          p(PI/2,radius),p(PI/2,throat)],GRIT)


def planter(sign):
    # The plaque sits in a trimmed hedge to the left of the entrance.
    # Both plantings stay behind the outer line of the ramps.
    mid = 8.86*sign
    barrier(5.00,12.72,17.46,20.76,1.43,sign)
    world.box(stone,mid,-1.15,19.12,7.72,1.40,3.18,GRIT)
    world.box(stone,mid,.15,19.12,7.76,.18,3.27,ASH)
    for k in range(7):
        x=mid+(k-3)*1.10
        world.panel(stone,x-.53,x+.53,-.71,.14,20.728,ASH,.85+(k%3)*.036)
    # Uneven clipped crown, with a chamfer catching the afternoon sun.
    for low in (False, True):
        depth=20.69 if low else 19.96
        back=20.22 if low else 18.0
        def profile(x):
            t=.035*sin(12*x)+.017*cos(31*x)
            y=(.59 if low else 1.43+.22*cos(x*.5))+t
            return [xyz(mid+x,f,z) for z,f in [(depth-.03,.29),(depth,y-.135),
                    (depth-.12,y),(back+.13,y-.01),(back,y-.17),(back,.28)]]
        a=profile(-3.73)
        stone.add(list(reversed(a)),0x2b3829)
        for i in range(14):
            b=profile(-3.73+7.46*(i+1)/14)
            for k in range(5):
                color=(0x34432d,0x465c36,0x5a6d40,0x3a502f,0x243127)[k]
                lamps.tile([a[k],b[k],b[k+1],a[k+1]],color,SHRUB,.85+.055*(i%4))
            a=b
        stone.add(a,0x263828)
    if sign<0:
        world.box(stone,mid,.39,20.06,4.68,1.08,.38,0x6e6a62)
        lamps.tile([xyz(mid+u,h,z) for u,h,z in [(-2.32,.55,20.43),(2.32,.55,20.43),
                      (2.32,1.45,20.265),(-2.32,1.45,20.265)]],0xffffff,(2,2,252,43))


def forecourt():
    # Keep the 75 cm historic sill. Two shorter flights occupy the
    # photograph's lower approach and the recess inside the portico.
    slab(-4.55,4.55,17.14,19.52,.75,6)
    slab(-4.55,4.55,19.52,19.89,.6033,6)
    slab(-4.55,4.55,19.89,20.26,.4567,6)
    slab(-4.55,4.55,20.26,24.86,.31,6)
    for k in range(4):
        w=4.43+.149*k
        slab(-w,w,24.86+.393*k,25.253+.393*k,.16-.15*k,7)
    for sign in (-1,1):
        # Preserve the gatehouse and the two wings. Open the forecourt
        # only in the recess that was completely inside the old box.
        barrier(12.70,22.65,16.75,26.19,26.8,sign)
        # The front corner towers are round rather than 26 m deep boxes.
        circle=[[3+sign*24.55+4.56*cos(k*PI/6),20.47+4.56*sin(k*PI/6)] for k in range(12)]
        blockers.append(dict(pts=circle,h=26.8))
        barrier(1.41,2.13,17.43,18.31,6.1,sign)
        for d in (18.57,23.80):
            barrier(2.37,4.09,d-.855,d+.855,7.55,sign)
            world.box(stone,sign*3.23,.295,d,1.69,.467,1.69,ASH)
            world.box(stone,sign*3.23,.34,d,1.77,.10,1.77,GRIT)
        # Keep the narrow split sill at the base of each original leaf.
        world.box(iron,sign*.73,.75,17.36,1.42,.041,.145,BRASS)
        ramp(sign)
        planter(sign)


def courses(p, width):
    """Keep the reveals of the old windows. Lay the granite up to their sills."""
    left,right=-width/2,width/2
    p.panel(stone,left,right,-4,1.57,0,STONE)
    shades=(0xd2cbc0,0xd9d0c3,0xcfc5b7,0xd6cdbc,0xd3c9ba)
    rows=[(1.57,2.57,2),(2.57,7.18,8),(7.18,9.16,4),(9.16,13.42,8),(13.42,15.41,4)]
    for start,end,n in rows:
        for k in range(n):
            a=start+(end-start)*k/n
            b=start+(end-start)*(k+1)/n
            color=shades[(k+int(5*width)+int(end))%len(shades)]
            # The stone and mortar bands meet edge to edge.
            p.panel(stone,left,right,a,a+.032,0,0x958b7d)
            p.panel(stone,left,right,a+.032,b,0,color)


def jamb(p,x,width,top,near,far,color):
    # The jamb already meets an unbroken wall behind it and a sill below.
    # Keep its end cap, face and reveals. Omit only the buried bottom and rear.
    l,r=x-width/2,x+width/2
    p.panel(stone,l,r,1.57,top,far,color)
    for u,a,b in ((l,near,far),(r,far,near)):
        stone.add([p(u,1.57,a),p(u,1.57,b),p(u,top,b),p(u,top,a)],color,.83)
    stone.add([p(l,top,far),p(r,top,far),p(r,top,near),p(l,top,near)],color,1.04)


def granite_occlusion(tablet):
    """Bake short-range contact under the stone lips, eaves and portico."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    verts,faces=[],[]
    for batch in (stone,iron,roof,glass):
        offset=len(verts)
        verts.extend(batch.points)
        faces.extend([tuple(offset+i for i in f) for f in batch.faces])
    tree=BVHTree.FromPolygons(verts,faces)
    rays=[]
    # A fixed cosine hemisphere is independent of weather and sun angle.
    for k in range(24):
        r=math.sqrt((k+.5)/24)
        a=k*2.39996323
        rays.append((r*cos(a),r*sin(a),math.sqrt(1-r*r)))
    up=Vector((0,0,1))
    for f in stone.faces:
        if f is tablet:
            continue
        pts=[Vector(stone.points[j]) for j in f]
        center=sum(pts,Vector())/len(f)
        if not (1.3<center.z<17.5 and center.y<-13):
            continue
        sheltered=abs(center.x-3)<4.38 and -25<center.y<-17 and center.z<7.45
        reach=4.5 if sheltered else 2.8
        n=(pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
        if n.length<.99:
            continue
        x=Vector((1,0,0)) if abs(n.z)>.99 else up.cross(n).normalized()
        y=n.cross(x)
        dirs=[x*dx+y*dy+n*dz for dx,dy,dz in rays]
        for j,p in zip(f,pts):
            v=center-p
            o=p+v*min(.28,.047/max(v.length,.001))+n*.008
            shade=0
            for d in dirs:
                dist=tree.ray_cast(o,d,reach)[3]
                if dist is not None:
                    shade+=1-dist/reach
            strength=.81 if v.length<2.7 else .48
            # No baked sun shadow. Tinted local recesses retain sky detail.
            factor=.85 if sheltered else 1
            q=factor*(1-round(16*strength*shade/len(dirs))/16)
            r,g,b,_=stone.colors[j]
            stone.colors[j]=(q*r,.956*q*g,.91*q*b,1)


def wall(p, width, count, detail=True, entrance=False, dressed=False):
    # One masonry skin below the glazing. The dark return faces put
    # the windows behind the ashlar instead of on top of it.
    if detail:
        courses(p,width)
    else:
        p.panel(stone,-width/2,width/2,-4,15.41,0,STONE)
    # The old continuous sill crossed the first 80 cm of both door leaves.
    half=(width-3.2)/2
    parts=[(s*(1.60+half/2),half) for s in (-1,1)] if entrance else [(0,width)]
    for x,w in parts:
        p.box(stone,x,-4,.15,w,5.31,.38,GRIT)
        p.box(stone,x,1.31,.22,w,.26,.52,ASH)
        if dressed:
            ashlar(Plane(p,x,0),w)

    pitch = width/count
    for j in range(count):
        x = pitch*(j-(count-1)/2)
        w = 2.92 if detail else min(2.4,pitch-.94)
        if not entrance or j!=count//2:
            window(p,x,2.73,w,4.27,lit=j%3==1,rods=6 if detail else 4,detail=detail)
            p.panel(stone,x-w/2,x+w/2,7.18,8.02,.12,ASH)
            if detail:
                p.panel(stone,x-w/2,x+w/2,8.12,9.07,.16,VEIN)
                for k in range(10):
                    u = x+(k-4.5)*w/10
                    p.panel(stone,u-.08,u+.08,8.10,9.09,.20,STONE)
                for y in (8.03,8.96):
                    p.box(stone,x,y,.23,w+.21,.15,.41,PALE)
        window(p,x,9.32,w,3.34,.32,j%3!=1,6 if detail else 4,detail)
        for a in (-1,1):
            t = x+a*(w/2+.15)
            jamb(p,t,.31,13.42,-.055,.375,STONE)
    for j in range(count+1):
        x = pitch*(j-count/2)
        if j in (0,count):
            p.box(stone,x,1.57,.19,.45,13.38,.52,PALE)
        else:
            jamb(p,x,.45,14.95,-.07,.45,PALE)
        p.box(stone,x,12.74,.37,.82,1.02,.37,ASH)
        p.box(stone,x,13.73,.42,1.16,.16,.56,PALE)
        p.box(stone,x,14.08,.35,.71,1.03,.45,STONE)
        if detail:
            stone.add([p(x-.39,12.76,.59),p(x,12.44,.59),p(x+.39,12.76,.59)],ASH)
    coping(p,width,balusters=detail)


def cupola(x, z, base, r, crown, n):
    # The visible seams curve over a shallow dome, rising to a small
    # square vent rather than a second glazed drum.
    lathe(roof,x,z,[(base-.16,r,EDGE),(base,r+.10,EDGE),
                    (base+.31,r-.03,COPPER),(base+.51,r,EDGE)],n)
    def point(i,j,dr=0):
        a = i*2*PI/n
        t = j*1.375/6
        return xyz(x+(r+dr)*sin(a)*cos(t),base+.51+r*.9*sin(t),z+(r+dr)*cos(a)*cos(t))
    for i in range(n):
        for j in range(6):
            roof.add([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],COPPER,
                     .88+(i%3)*.05)
            if i%2==0:
                roof.add([point(i,j,.045),point(i+.086,j,.045),
                          point(i+.086,j+1,.045),point(i,j+1,.045)],EDGE)
    cap = base+.51+r*.9*sin(1.375)
    world.box(iron,x,cap-.12,z,1.35,.64,1.35,EDGE)
    world.box(roof,x,cap+.52,z,1.89,.14,1.89,SLATE)
    lathe(roof,x,z,[(cap+.65,.235,EDGE),(cap+.96,.11,EDGE),(crown,.038,COPPER)],8)


def tower(side):
    x, z = side*24.55, 20.47
    lathe(stone,x,z,[(-4,4.42,GRIT),(-.30,4.42,GRIT),(-.15,4.49,GRIT),
                      (-.09,4.43,ASH),(.34,4.43,GRIT),(.37,4.395,VEIN),(.40,4.43,ASH),
                      (.83,4.43,0xaca69a),(.86,4.395,VEIN),(.89,4.43,ASH),
                      (1.35,4.43,0xb3aa9f),(1.56,4.49,ASH),
                      (1.65,4.26,STONE),(16.61,4.26,STONE),(16.74,4.55,ASH),
                      (16.94,4.98,VEIN),(17.25,4.93,ASH),(17.44,4.51,STONE),
                      (18.64,4.51,STONE)],32)
    lathe(roof,x,z,[(17.23,4.99,EDGE),(17.4,5.02,SLATE),(17.45,4.56,EDGE),
                     (18.6,4.62,EDGE),(18.79,4.72,SLATE)],32)
    # Alternate the slit windows between the two lower stair landings.
    for j in range(-1,5):
        a = side*(j*.48+.09)
        p = Plane(world,x+4.27*sin(a),z+4.27*cos(a),cos(a),-sin(a))
        if j%2:
            window(p,0,7.05,1.04,1.74,rods=4,detail=False)
        else:
            window(p,0,2.45,1.12,1.94,rods=4,detail=False)
            window(p,0,9.71,1.12,1.94,rods=4,detail=False)
        y, r = 14.93, .60
        p.panel(windows,-r,r,13.15,y,.02,IRON)
        for i in range(8):
            def at(k):
                return p(r*cos(k*PI/8),y+r*sin(k*PI/8),.02)
            windows.add([p(0,y,.02),at(i),at(i+1)],IRON)
        arch(p,stone,0,y,r,r,.17,.18,ASH,8)
        for sign in (-1,1):
            p.box(stone,sign*(r+.08),13.16,.06,.16,y-13.16,.22,PALE)
            p.panel(iron,sign*.24-.026,sign*.24+.026,13.15,15.43,.085,IRON)
        for i in (13.55,14.24,14.92):
            p.panel(iron,-r,r,i,i+.062,.10,IRON)
        p.box(stone,0,12.93,.12,1.51,.22,.51,PALE)
        p.box(stone,0,15.38,.13,.31,.41,.23,PALE)
        p.box(stone,side*.97,1.58,-.12,.25,15.10,.37,ASH)
        p.box(stone,side*.97,14.07,-.02,.56,.21,.39,PALE)
    for i in range(24):
        a = i*PI/12
        p = Plane(world,x+4.59*sin(a),z+4.59*cos(a),cos(a),-sin(a))
        p.box(stone,0,16.35,-.08,.21,.53,.45,ASH)
    cupola(x,z,18.81,3.73,26.8,32)


def pediment(p):
    # Original foliate scroll relief below the deep pitched metal cornice.
    iron.add([p(-4.91,15.59,.49),p(4.91,15.59,.49),p(0,18.10,.49)],EDGE)
    for h in (.11,.24,.38):
        arch(p,roof,0,16.59,h,h,.07,.54,BRASS,16,0,2*PI)
    for sign in (-1,1):
        for i in range(3):
            cx, r = sign*(.98+i*.86), .46-i*.11
            x, y = cx, 16.04+r
            for j in range(1,13):
                a = -2.7*PI*j/12
                d = r*j/12
                u, v = cx+sign*d*cos(a),16.04+r+d*sin(a)
                rail(p,roof,(x,y),(u,v),.087,.60,COPPER)
                x,y = u,v
            rail(p,roof,(cx,15.91),(cx+sign*.61,15.98+r*.28),.082,.61,BRASS)
        for h,t,c in ((0,.43,SLATE),(.29,.115,EDGE),(-.31,.11,COPPER)):
            rail(p,roof,(0,18.16+h),(sign*5.21,15.57+h),t,.84,c)
        # Raised coping, including a real return visible from the street corners.
        a,b = sign*5.18,sign*5.18
        roof.add([p(0,18.49,.84),p(a,15.91,.84),p(b,15.91,-1),p(0,18.49,-1)][::sign],SLATE)
        roof.add([p(0,18.49,.84),p(0,18.10,.84),p(0,18.10,-.85),p(0,18.49,-.85)][::sign],EDGE)
    p.box(stone,0,15.19,.49,10.3,.19,.76,ASH)
    p.box(roof,0,15.38,.51,10.44,.21,.86,SLATE)
    p.panel(roof,-.89,.89,17.90,18.29,.03,EDGE)
    arch(p,stone,0,18.17,.50,.54,.32,.09,PALE)
    arch(p,stone,0,18.17,.08,.08,.42,.055,ASH)
    p.box(stone,0,17.93,.03,1.57,.36,.34,STONE)


def lantern():
    p = Plane(world,0,17.15)
    for j in (-1,0,1):
        p.panel(iron,j*.99-.48,j*.99+.48,16.25,18.47,.20,IRON)
        arch(p,stone,j*.99,17.81,.35,.38,.17,.52,STONE)
    for j in (-1.5,-.5,.5,1.5):
        p.box(stone,j,16.09,.35,.27,2.28,.6,PALE)
        p.box(stone,j,17.71,.41,.42,.15,.63,STONE)
    p.box(stone,0,18.32,.15,3.94,.28,1.31,PALE)
    def at(i,d,r):
        return p(r*cos(i*PI/18),18.52+r*sin(i*PI/18),d)
    for i in range(18):
        glass.add([p(0,18.52,.13),at(i,.13,1.69),at(i+1,.13,1.69)],PANEL)
        roof.add([at(i,.38,1.94),at(i,-4.7,1.94),at(i+1,-4.7,1.94),at(i+1,.38,1.94)],SLATE)
    arch(p,stone,0,18.52,1.16,1.16,.67,.46,STONE,18)
    arch(p,stone,0,18.52,1.78,1.78,.18,.51,PALE,18)
    arch(p,iron,0,18.52,.73,.73,.075,.27,BRASS,18)
    for j in range(1,10):
        rail(p,iron,(0,18.52),(1.19*cos(j*PI/10),18.52+1.19*sin(j*PI/10)),.035,.29,BRASS)
    for sign in (-1,1):
        p.box(roof,sign*1.72,16.05,-1.94,.19,2.53,4.78,SLATE)
    rear = Plane(world,0,12.44,-1,0)
    for j in range(12):
        roof.add([rear(0,18.49,0)]+[rear(1.94*cos(i*PI/12),18.49+1.94*sin(i*PI/12),0)
                                    for i in (j,j+1)],SLATE)


def portico():
    p = Plane(world,0,17.15)
    forecourt()
    for x in (-3.23,3.23):
        for z in (1.42,6.65):
            p.box(stone,x,.75,z,1.62,1.14,1.61,ASH)
            p.box(stone,x,1.81,z,1.81,.21,1.78,STONE)
            lathe(stone,x,17.15+z,[(2,.77,STONE),(2.15,.77,PALE),(2.25,.66,ASH),
                                    (4.535,.61,STONE),(6.82,.56,STONE),(6.95,.62,PALE),(7.02,.75,ASH),
                                    (7.27,.78,PALE)],20)
            p.box(stone,x,7.20,z,1.83,.23,1.80,STONE)
            p.panel(lamps,x-.30,x+.30,1.02,1.12,z+.817,BRASS)
    p.box(stone,0,7.43,4,8.31,1.71,7.72,STONE)
    p.box(stone,0,7.48,4,8.61,.22,8,PALE)
    p.box(stone,0,9.11,4,9.08,.19,8.51,VEIN)
    p.box(stone,0,9.30,4,9.37,.18,8.88,PALE)
    for sign in (-1,1):
        p.box(stone,sign*3.75,9.47,4,.77,.64,7.94,ASH)
        p.box(stone,sign*3.75,10.10,4,.94,.19,8.15,PALE)
        p.box(lamps,sign*1.50,7.34,4,.19,.09,5.93,PALE)
        p.box(stone,sign*1.77,.76,.55,.68,5.01,1.18,VEIN)
        p.box(stone,sign*1.77,5.70,.55,.88,.31,1.31,ASH)
        for i in range(5):
            p.box(stone,sign*1.71,6.09+i*.24,.57,.8,.13,1.10,ASH)
    p.box(stone,0,9.46,7.57,3.22,.75,.68,ASH)
    arch(p,stone,0,10.13,.13,.13,1.23,7.96,STONE)
    arch(p,stone,0,10.13,1.27,1.27,.19,8.05,PALE)
    p.box(stone,0,9.11,8.02,.97,1.36,.41,PALE)
    p.box(stone,0,10.38,8.02,1.41,.17,.48,STONE)
    for i in range(12):
        u = (i-5.5)*.665
        p.box(stone,u,7.77,7.84,.079,1.31,.18,ASH)
    p.box(stone,0,5.96,.61,4.71,.45,1.51,STONE)
    p.panel(iron,-1.59,1.59,.75,5.96,.09,EDGE)
    for i in range(4):
        x = (i-1.5)*.71
        p.panel(glass,x-.28,x+.28,1.67,4.11,.15,PANEL)
        p.panel(windows,x-.28,x+.28,4.26,5.73,.15,PANEL)
        p.panel(iron,x-.28,x+.28,.91,1.51,.19,COPPER)
        p.box(iron,x-.25,1.86,.26,.049,.78,.061,BRASS)
    p.panel(stone,-1.59,1.59,4.98,5.79,.27,PALE)
    tablet=stone.faces[-1]
    p.letters(iron,"한국은행",2.31,5.38,.31,BRASS)
    return tablet


def hip(x,z,w,d,h,rise,along=False):
    """Hipped slate roofs. The upper lantern and chimneys use the same datum."""
    a,b = w/2,d/2
    if along:
        lo,hi = (x,z+b-a),(x,z-b+a)
    else:
        lo,hi = (x-a+b,z),(x+a-b,z)
    corners = [(x-a,z+b),(x+a,z+b),(x+a,z-b),(x-a,z-b)]
    ridge = [lo,lo,hi,hi] if along else [lo,hi,hi,lo]
    for j in range(4):
        u,v = corners[j-1],corners[j]
        e,f = ridge[j-1],ridge[j]
        pts = [xyz(u[0],h,u[1]),xyz(v[0],h,v[1]),xyz(f[0],h+rise,f[1])]
        if e!=f:
            pts.append(xyz(e[0],h+rise,e[1]))
        roof.add(pts,SLATE)
    world.box(roof,x,h+rise-.07,z,abs(lo[0]-hi[0])+.25,.18,abs(lo[1]-hi[1])+.25,EDGE)


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # The original pivot, corner and court outline are retained. The wall
    # planes stop behind the granite returns, exposing a deeply set entry.
    world.box(stone,0,-4,-1.93,50.73,19.49,37.91,STONE)
    world.box(stone,0,-4,16.72,26.42,19.32,.81,STONE)
    wall(Plane(world,0,17.15),26.35,5,entrance=True,dressed=True)
    for sign in (-1,1):
        x = sign*17.73
        world.box(stone,x,-4,20.72,9.06,19.5,9.79,STONE)
        front = Plane(world,x,25.65)
        wall(front,9.13,1,dressed=True)
        for r in (-1,1):
            for offset in (2.67,3.86):
                u = r*offset
                front.box(stone,u,1.58,.36,.61,12.32,.56,PALE)
                front.box(stone,u,13.77,.42,.85,.39,.77,ASH)
                front.box(stone,u,1.60,.39,.93,.41,.85,STONE)
        pediment(front)
        wall(Plane(world,sign*13.16,21.43,0,sign),8.46,1)
        wall(Plane(world,sign*25.41,-.07,0,-sign),34.42,7,detail=False)
        tower(sign)
        hip(x,17.62,9.46,16.6,15.53,2.53,True)
    # Main hall and the raised central skylight behind the arched dormer.
    hip(0,-2.08,51.06,38.21,15.42,3.58)
    world.box(iron,0,18.01,-1,22.73,1.75,8.25,EDGE)
    for side in (-1,1):
        p = Plane(world,0,-1+side*4.15,side,0)
        for i in range(-10,11):
            p.panel(glass,i-.43,i+.43,18.53,19.56,0,0x546367)
    hip(0,-1,23.8,9.08,19.72,1.44)
    wall(Plane(world,1,-20.93,-1,0),48.75,10,detail=False)
    # The old map includes the smaller west annex in the same building.
    world.box(stone,-32.54,-4,-19.14,22.71,17.20,18.10,ASH)
    hip(-32.54,-19.14,23.01,18.57,13.17,3.06)
    for x,z,tx,tz,w in [(-34.78,-10.04,1,0,17.44),(-43.94,-19.14,0,1,17.87),
                        (-32.54,-28.26,-1,0,22.33)]:
        p = Plane(world,x,z,tx,tz)
        n = round(w/3.63)
        for i in range(n):
            u = (i-(n-1)/2)*w/n
            window(p,u,2.3,1.52,3.47,rods=3,detail=False)
            window(p,u,8.07,1.52,2.95,rods=3,detail=False,lit=i%2==1)
        p.box(stone,0,1.17,.14,w,.44,.38,GRIT)
        p.box(stone,0,12.84,.21,w,.31,.45,PALE)
    # Smaller rear corner roof on the Namdaemun-ro return.
    world.box(stone,21.26,14.91,-16.43,8.23,2.61,8.44,ASH)
    world.box(stone,21.26,17.24,-16.43,8.69,.32,8.83,STONE)
    cupola(21.26,-16.43,17.57,3.73,23.91,16)
    lantern()
    tablet=portico()
    granite_occlusion(tablet)
    budget = {s.name:s.emit() for s in (stone,roof,iron,glass,windows,lamps)}
    print("Bank",budget,sum(budget.values()),"triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", export_yup=True,
        export_normals=True, export_texcoords=True, export_tangents=False,
        export_materials="EXPORT", export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__=="__main__":
    # The packaging step embeds the UV sheets, compresses the scene, and
    # registers the matching tread elevations in the same operation.
    if "--" not in sys.argv:
        raise SystemExit("Build with node scripts/fit-bank-portico.mjs --write")
    out=Path(sys.argv[sys.argv.index("--")+1])
    build(out)
    out.with_suffix(".json").write_text(json.dumps(dict(walk=walk_planes,coll=blockers)))
