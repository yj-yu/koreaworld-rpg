"""Blender 4.3. Run via node scripts/gen-civic-gwangju-convention.mjs.

The south approach at 30 Sangmunuri-ro, Gwangju, in the frame of the
existing roof ribbons. KTO K-MICE, aerial 01, west 02 and music fountain
https://k-mice.visitkorea.or.kr/vr/sites/KDJ.kto?lang=ko
Twilight view of the soffit, stair and glazed ribbon
https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=fa86d7b1-dc36-4bdc-9866-f9da3849f7e4

The square continues under the bridge past the shop on its right. The
fountain is represented dry and flush, as in the panorama. The scene is
exterior only. Dimensions, step count, joints and luminance are estimated.
No signs, sponsor graphics, photographs or survey data are copied.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dest = map(Path, sys.argv[sys.argv.index("--") + 1:])
site = json.loads(src.read_text())
wing, deck, street = site["wing"], site["deck"], site["oval"]
ground = site["ground"]
floor = 5/64
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
solids, platforms = [], []
# Procedural atlas. Tile 10 spans the bottom right quadrant.
DOOR, GLASS, STRIP, PANEL, SOFFIT, STONE, METAL, PAVING, STAIR, FOUNTAIN = range(1, 11)
LAMP, POOL, TRIM, EDGE, LEAF, BLOSSOM = 11, 12, 13, 14, 15, 16
WARM, COOL, DARK = 17, 18, 19


def face(mat, pts, tint=7, close=False):
    parts[close].append((pts, mat, tint))


def lerp(a, b, t):
    return [x+(y-x)*t for x, y in zip(a, b)]


def level(p, y):
    return p[0], y, p[1]


def solid(pts, top, low=None):
    solids.append(dict(pts=pts, h=top, **({"low": low} if low is not None else {})))


class Axis:
    """Local width, outward depth and height above the terrain pivot."""
    def __init__(self, p, q):
        self.x, self.z = p
        self.length = math.dist(p, q)
        self.ux, self.uz = [(b-a)/self.length for a, b in zip(p, q)]

    def xy(self, a, d=0):
        return [self.x+self.ux*a-self.uz*d, self.z+self.uz*a+self.ux*d]

    def point(self, a, d, y):
        return level(self.xy(a, d), y)

    def outline(self, a, b, c, d):
        return [self.xy(x, z) for x, z in [(a,c),(b,c),(b,d),(a,d)]]

    def front(self, a, b, d, bottom, top, mat, tint=7, close=False, right=None):
        if right is None:
            right = top
        face(mat, [self.point(a,d,bottom), self.point(b,d,bottom),
                   self.point(b,d,right), self.point(a,d,top)], tint, close)

    def side(self, x, c, d, bottom, top, mat, tint=7, close=False):
        face(mat, [self.point(x,c,bottom), self.point(x,d,bottom),
                   self.point(x,d,top), self.point(x,c,top)], tint, close)

    def slab(self, a, b, c, d, y, mat, tint=7, close=False):
        face(mat, [level(p, y) for p in self.outline(a,b,c,d)], tint, close)

    def block(self, a, b, c, d, bottom, top, mat, tint=7, close=False):
        for depth in (c,d):
            self.front(a,b,depth,bottom,top,mat,tint,close)
        for s in (a,b):
            self.side(s,c,d,bottom,top,mat,max(0,tint-2),close)
        for h in (bottom,top):
            self.slab(a,b,c,d,h,mat,tint,close)


def ring(p, r, n=8, width=1):
    return [(p[0]+width*r*math.cos(i*math.tau/n), p[1]+r*math.sin(i*math.tau/n)) for i in range(n)]


def column(p, q, r, bottom, top, mat=METAL, tint=7, n=8, close=False, base=None):
    a, b = ring(p,base or r,n), ring(q,r,n)
    for i in range(n):
        face(mat,[level(a[i-1],bottom), level(a[i],bottom),
                  level(b[i],top), level(b[i-1],top)],tint,close)
    return a


def pier(p, radius, bottom, top):
    solid(column(p,p,radius,bottom,top),top)
    column(p,p,radius+.048,bottom,bottom+.26,STONE,4,close=True)
    column(p,p,radius+.053,top-.25,top-.04,PANEL,6,close=True)


def guard(a, b, bottom, height=.94, gap=3):
    edge = Axis(a,b)
    span = edge.length
    edge.block(0,span,-.055,.055,bottom+height-.086,bottom+height,METAL)
    edge.front(0,span,0,bottom+.43,bottom+.49,METAL,5,True)
    posts = math.ceil(span/gap)
    for i in range(posts):
        u = i*span/posts
        edge.front(u-.045,u+.045,0,bottom,bottom+height,METAL)
    solid(edge.outline(0,span,-.09,.09),bottom+height)

# Two banks under the return of the link roof. The upper ribbon projects
# past the row of full-height piers. Recesses are open up to the leaves.
front = Axis(site["left"],wing[0])
span = front.length
line = [front.xy(0)]
for a, b in [(0,4.65),(12.05,12.95),(20.35,span)]:
    front.front(a,b,0,-2,floor,STONE)
    bays = math.ceil((b-a)/3.5)
    for i in range(bays):
        x = a+(b-a)*i/bays
        front.front(x,x+(b-a)/bays,0,floor,4.02,GLASS,4+i%2)
        front.front(x-.046,x+.046,.04,floor,4.02,METAL,3)
for k, a in enumerate([4.65,12.95]):
    b = a+7.4
    # Stop at the outer edge of the pulls and the lit transom above them.
    line.extend(front.outline(a,b,-1.11,0)[i] for i in (3,0,1,2))
    front.front(a,b,-1.35,-2,floor+.05,STONE)
    for j in range(6):
        s, e = a+j*(b-a)/6, a+(j+1)*(b-a)/6
        front.front(s,e,-1.35,floor,2.78,DOOR,5+(j+k)%3)
        front.front(s,s+.07,-1.30,floor,2.78,METAL,4)
        front.front(s,e,-1.29,floor,.20,METAL,4,True)
        front.front(s,e,-1.29,1.28,1.335,TRIM,6,True)
        front.front(s,e,-1.29,1.35,1.377,METAL,5,True)
        handle = s+.17 if j%2 else e-.17
        front.block(handle-.026,handle+.026,-1.172,-1.116,.72,1.58,METAL,7,True)
        for h in [.745,1.52]:
            front.side(handle,-1.32,-1.149,h,h+.042,METAL,6,True)
        front.front(s,e,-1.35,2.78,4.02,GLASS,4+(j+1)%2)
    front.block(a,b,-1.38,-1.22,2.71,2.85,METAL)
    for x in (a,b):
        front.side(x,-1.35,0,floor,4.04,GLASS,4)
        front.block(x-.075,x+.075,-.11,.075,floor,4.02,METAL)
    for i in range(4):
        x = a+i*1.85
        front.slab(x,x+1.85,-1.37,1.28,3.99,SOFFIT,6)
        front.slab(x+.21,x+1.64,1,1.11,3.962,LAMP,7,True)
    front.front(a,b,1.28,3.99,4.36,METAL,5)
    front.slab(a,b,-.05,1.28,4.36,PANEL)
    front.slab(a,b,-1.34,5.45,floor+.024,POOL,7)
    front.slab(a,b,-1.34,-1.15,floor+.042,METAL,5)
    front.front(a,b,-1.11,2.75,2.80,EDGE,4)
    front.front(a,b,1.30,4.00,4.06,LAMP,4)
    for s in (a+.07,b-.07):
        front.front(s-.024,s+.024,.10,.24,3.88,EDGE,5)
    solid(front.outline(a,b,-1.4,1.28),4.36,3.95)
line.append(front.xy(span))
solid([[-55,-106],[-25,-106],[-23,38],*reversed(line),[-55,64]],12.1)
for j in range(12):
    a,b = j*span/12,(j+1)*span/12
    front.front(a,b,0,4,10.83,GLASS,6 if j%4 else 5)
    front.front(a-.054,a+.054,.09,4,10.83,METAL,3)
    front.slab(a,b,-.2,2.27,10.8,SOFFIT,4)
for y in [4.0,7.5,10.45]:
    front.block(0,span,0,.2,y,y+.11,METAL,4)
for s in [4.2,12.5,20.8,29.1]:
    pier(front.xy(s,1.48),.36,floor,10.8)
front.front(-1,span,2.27,10.8,11.99,PANEL)
front.front(-1,span,2.31,10.81,10.92,LAMP,5)
front.slab(-1,span,-1,2.27,11.99,PANEL,6)
solid(front.outline(-1,span,-.2,2.3),12,10.8)

# Three branches of the existing canopy meet the pointed roof over a low
# dark basin. The slim collar and taper leave the glass return visible.
root = [-56.4,74.5]
for x,y,z in site["tips"]:
    column(root,[x,z],.325,floor+.22,y-ground,METAL,7,base=.28)
column(root,root,.58,floor,.79,METAL)
lip = ring(root,2.11,16,1.55)
inner = ring(root,1.91,16,1.55)
outer = ring(root,2.2,16,1.55)
for i in range(16):
    face(STONE,[level(outer[i-1],-.14),level(outer[i],-.14),level(lip[i],.28),level(lip[i-1],.28)],5)
    face(METAL,[level(lip[i-1],.28),level(lip[i],.28),level(inner[i],.28),level(inner[i-1],.28)])
    face(STONE,[level(inner[i-1],.27),level(inner[i],.27),level(root,.27)],0)
solid(outer,.34)
solid(ring(root,.97),5)
for p, q, a, b, u, v in zip(deck,deck[1:],street,street[1:],site["oy"],site["oy"][1:]):
    edge = Axis(a,b)
    for j in range(3):
        lo, hi = j*edge.length/3,(j+1)*edge.length/3
        edge.front(lo,hi,0,4.6,u-ground+(v-u)*j/3,GLASS,6,right=u-ground+(v-u)*(j+1)/3)
        edge.front(lo-.045,lo+.045,.08,4.6,u-ground+(v-u)*j/3,METAL,4)
    street_edge = Axis(p,q)
    # Continuous ground gallery along the curved street edge
    street_edge.front(0,street_edge.length,-.27,-1,2.83,GLASS,6)
    street_edge.slab(0,street_edge.length,-.36,.21,2.795,SOFFIT,6)
    street_edge.front(0,street_edge.length,.238,2.82,5.4,PANEL,6)
    street_edge.front(0,street_edge.length,.25,2.83,2.93,LAMP,4)

# The west entrance photograph shows two staggered runs of narrow windows
# and folded metal seams. Sample the same three roof folds as the shell so
# the reveals follow its curve rather than floating on a flat plane.
skin = site["skin"]


def fold(p, t):
    x,y,z,base = p
    return x-1.7*math.sin(t*math.pi/2)-.066,y+(base-y)*t-ground,z


for i in range(4):
    p,q = skin[i],skin[i+1]
    count = [7,5,4,3][i]
    for j in range(count):
        a,b = lerp(p,q,(j+.35)/count),lerp(p,q,(j+.63)/count)
        for u,v in [(.30,.62),(.62,.92)]:
            face(STONE,[fold(a,u),fold(a,v),fold(lerp(a,b,.12),v),fold(lerp(a,b,.12),u)],3,True)
        for upper in (0,1):
            if upper and (i>=2 or j%3==0):
                continue
            if not upper and (i+j)%6==1:
                continue
            top,base = (.12,.31) if upper else (.36,.58+.045*((i+j)%3))
            tone = (WARM,COOL,DARK,WARM)[(i+j+upper)%4]
            face(tone,[fold(a,base),fold(b,base),fold(b,top),fold(a,top)])

# Close the west return between the fan roof and the low oval. The first
# opening is a closed glass door. No invented interior beyond this wall.
west = Axis([-98,-20],[-98,6])
west.front(0,26,0,-3.6,-1.5,STONE)
for i in range(8):
    a,b = i*3.25,(i+1)*3.25
    west.front(a,b,0,-1.5,5.26,DOOR if i==0 else GLASS,5)
    west.front(a,a+.11,.063,-1.5,5.3,METAL,4)
    west.slab(a,b,-.22,1.95,3.93,SOFFIT,5)
west.front(0,26,1.95,3.93,4.3,METAL)
west.front(0,26,1.96,3.96,4.04,EDGE)
solid(west.outline(0,26,-.22,1.95),4.32,3.92)
seam = Axis([-99.6,-21],[-98,-20])
seam.front(0,seam.length,0,-4,9.4,STONE)
turn = Axis(street[-1],site["left"])
turn.front(0,turn.length,0,4.6,17.4,GLASS,5)

# Line of light under the fine copper edge towards the mast.
for p,q in zip(site["rim"],site["rim"][1:]):
    def under(point, y):
        x,h,z = point
        return x-.025,h-ground-y,z+.021
    face(LAMP,[under(p,.69),under(q,.69),under(q,.57),under(p,.57)])

# The high white wing is open across its width. From the south door a
# pedestrian can now pass between the curved shop and the foot of the hall.
def bay(u, v):
    return lerp(lerp(wing[0],wing[1],u),lerp(wing[3],wing[2],u),v)


wing_low = site["soffit"]
rail = Axis(wing[0], wing[1])
for i in range(20):
    a, b = rail.length*i/20, rail.length*(i+1)/20
    # Deep folded sill with tightly spaced, projecting aluminium fins
    rail.front(a,b,0,wing_low,10.68,METAL,6)
    rail.front(a,b,-.38,10.64,15.2,STRIP,6+i%2)
    rail.front(a,b,0,15,25-3.6*i/20,PANEL,7,right=25-3.6*(i+1)/20)
    for s in (a,(a+b)*.5):
        rail.side(s,-.4,.095,10.66,15.07,METAL,5)
        rail.front(s-.055,s+.055,.095,10.66,15.07,METAL)
        rail.side(s+.87,-.4,-.03,10.66,15.07,METAL,4,True)
    rail.slab(a,b,-.48,.24,10.68,METAL)
    rail.slab(a,b,-.48,.24,15,METAL)
    rail.front(a,b,.16,12.79,12.97,METAL,5)
    rail.front(a,b,.15,15.02,15.14,LAMP,5)
for y in (10.62,14.96):
    rail.block(0,rail.length,-.18,.33,y,y+.12,METAL,5)
for a in (0,rail.length):
    rail.side(a,-.52,0,10.6,15.26,METAL)

# Light catches the edge of the exhibition wing and fades into its underside.
for i in range(9):
    for j in range(6):
        face(SOFFIT, [level(bay(u/9,v/6),wing_low)
                      for u,v in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]],
             6 if j in (0,5) else 2+i%2)
solid(wing,22,wing_low)
heel = [bay(0,0),bay(.063,0),bay(.063,1),bay(0,1)]
for a,b in zip(heel,heel[1:]):
    edge = Axis(a,b)
    for i in range(1+int(edge.length/6)):
        t = edge.length/(1+int(edge.length/6))
        edge.front(i*t,(i+1)*t,0,-2,.51,STONE,4)
        edge.front(i*t,(i+1)*t,0,.51,wing_low,GLASS,3+i%3)
solid(heel,wing_low)

# The rounded glazed return faces the square at the top of the steps.
# The service rooms farther back close off the side of the raised terrace.
shop = [[2.54,92.14],[-.94,91.16],[-2.9,89.44],[-3.8,86.91],
        [-3.5,84.87],[-1.7,82.7],[1,81.37],bay(.39,.46),
        bay(.466,.96),bay(.512,.95),bay(.512,0)]
deck_top = floor+2.375
for i,(p,q) in enumerate(zip(shop,shop[1:]+shop[:1])):
    edge = Axis(p,q)
    span = edge.length
    edge.front(0,span,0,-2,deck_top-.09,GLASS if i<7 else STONE,3)
    edge.front(0,span,.05,deck_top-.11,deck_top+.34,METAL,4)
    count = math.ceil(span/4.5)
    for j in range(count):
        a, b = span*j/count,span*(j+1)/count
        edge.front(a,b,0,deck_top+.32,wing_low,GLASS,5+i%3)
        edge.front(a-.07,a+.07,.03,deck_top+.32,wing_low,METAL,4)
    if i<7:
        edge.front(0,span,.04,.17,2.27,DOOR,5)
        edge.front(0,span,.06,deck_top+.23,deck_top+.29,LAMP,4,True)
solid(shop,wing_low)
for u in [.56,.7,.84,.97]:
    for v in [.08,.92]:
        pier(bay(u,v),.60,deck_top,wing_low)

# One skewed flight follows the two axes of the old wing. Each tread and
# the two edge parapets use the same rise and run as the walkable slope.
foot, right = bay(.50,-.28), bay(.99,-.28)
uphill = bay(.50,-.03)
footline = Axis(foot,right)
width = footline.length
vx,vz = [q-p for p,q in zip(foot, uphill)]
steps = 16
rise = (deck_top-floor)/steps


def stair(x, t, dy=0):
    a,b = footline.xy(x)
    return a+t*vx,floor+rise*steps*t+dy,b+t*vz


last = stair(width,1)[::2]
points = [uphill, last, bay(.99,.95), bay(.50,.95)]
s = (deck_top-floor)/(vx*footline.uz-vz*footline.ux)
# The runtime floors the sixth field to the preceding rise. A millimetre
# allowance keeps rounding at the far edge from producing a 17th tread.
grad = [floor+rise,-s*footline.ux,-foot[1],s*footline.uz,-foot[0]-.001,rise]
platforms.append(dict(pts=[foot,right,last,uphill],slope=grad))
platforms.append(dict(pts=points,slope=[deck_top,0,0]))
for i in range(steps):
    a, b = i/steps,(i+1)/steps
    face(STONE,[stair(0,a),stair(width,a),stair(width,a,rise),stair(0,a,rise)],4+i%2)
    # Pale paving picks out the narrow climbing lanes beside wider terraces.
    for l,r,tint in [(.0,6,7),(6,19,4),(19,width-4,5),(width-4,width,7)]:
        face(STAIR,[stair(l,a,rise),stair(r,a,rise),stair(r,b),stair(l,b)],tint)
    # Narrow edge highlights remain readable from the foot of the stairs.
    for l,r in [(.28,6),(width-4,width-.29)]:
        face(EDGE,[stair(l,a-.001,rise-.041),stair(r,a-.001,rise-.041),
                   stair(r,a-.001,rise-.004),stair(l,a-.001,rise-.004)],5)
    face(TRIM,[stair(6,a-.001,rise-.039),stair(width-4,a-.001,rise-.039),
               stair(width-4,a-.001,rise-.006),stair(6,a-.001,rise-.006)],3)
    for j in range(4):
        l = 21+j*3.2+.36*(i%4)
        if i%4 == 1:
            face(PANEL,[stair(l,a,rise+.032),stair(l+2.65,a,rise+.032),
                        stair(l+2.65,b,.032),stair(l,b,.032)],6,True)
for l,r in [(0,.29),(width-.29,width)]:
    for x in (l,r):
        face(STONE,[level(stair(x,t)[::2],-.75) for t in (0,1)]+[stair(x,1,.28),stair(x,0,.28)],4)
    for y in (.28,1.06):
        face(METAL,[stair(l,0,y),stair(r,0,y),stair(r,1,y),stair(l,1,y)])
    for d in (.50,.98):
        face(METAL,[stair(l,0,d),stair(l,1,d),stair(l,1,d+.075),stair(l,0,d+.075)])
    for t in range(9):
        a = t/8
        face(METAL,[stair(l,a,.28),stair(l+.096,a,.28),stair(l+.096,a,1.03),stair(l,a,1.03)])
    solid([stair(x,t)[::2] for x,t in [(l,0),(r,0),(r,1),(l,1)]],deck_top+1.06)
for i in range(5):
    for j in range(7):
        def paving(u, v):
            return lerp(lerp(points[0],points[1],u/5),lerp(points[3],points[2],u/5),v/7)
        face(PAVING,[level(paving(u,v),deck_top)
                     for u,v in [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]],5+(i+j)%2)
for a,b in zip(points[1:],points[2:]+points[:1]):
    edge = Axis(a,b)
    edge.front(0,edge.length,0,-1.8,deck_top,STONE)
    guard(a,b,deck_top)

# Shallow stone apron, pale diagonal bands and flush grating circles.
# The paving rows run through the portal to meet the back of the wing.
def pave(p, q, r, s, nx, nz):
    def tile(i, j):
        return level(lerp(lerp(p,q,i/nx),lerp(s,r,i/nx),j/nz),floor)
    for j in range(nz):
        for i in range(nx):
            face(PAVING,[tile(i,j),tile(i+1,j),tile(i+1,j+1),tile(i,j+1)],6+(i+j)%2)


a,b,c,d = [-59,60],[41.3,43.85],[47.2,70],[-57,81]
mid = lerp(d,c,.52)
e,f,g = [-45,96],[-33,111],[11.4,128.7]
pave(a,b,c,d,14,4)
# Return around the west curb rather than grading the triangle that
# also touches the roadway beyond the pavement.
corner = [-49,82]
face(PAVING,[level(p,floor) for p in (d,mid,corner)],6)
pave(corner,mid,foot,e,7,3)
pave(e,foot,right,f,5,3)
face(PAVING,[level(p,floor) for p in (f,right,g)])
face(PAVING,[level(p,floor) for p in (mid,c,foot)])
perimeter = [a,b,c,foot,right,g,f,e,corner,d]
platforms.append(dict(pts=perimeter,slope=[floor,0,0]))
for p,q in zip(perimeter,perimeter[1:]+perimeter[:1]):
    edge = Axis(p,q)
    edge.front(0,edge.length,0,-.42,floor,STONE,4)
for j in range(6):
    p = [-53.5+4.54*j,70.2+5.13*j]
    q = lerp(bay(.05,.02),bay(.42,.10),j/5)
    joint = Axis(p,q)
    joint.slab(.7,joint.length-1,-.32,.32,floor+.012,TRIM,3)
    joint.slab(.7,joint.length-1,.36,.44,floor+.016,METAL,3,True)
square = Axis([-26,96],[-16,96])
square.slab(-9.25,9.25,-9.25,9.25,floor+.028,FOUNTAIN)

# Freestanding stone bowls seen in the K-MICE fountain panorama. Keep the
# centre, both door approaches and the direct path to the stair open.
for k,p in enumerate([[-37.5,92],[-33.8,104],[-23,106],[-16,100],[-18,87]]):
    column(p,p,.57,floor,floor+.49,STONE,1,n=10,base=.32)
    column(p,p,.60,floor+.49,floor+.58,METAL,3,n=10)
    rim = ring(p,.59,10)
    for j in range(10):
        face(LEAF,[level(rim[j-1],floor+.58),level(rim[j],floor+.58),
                   level(p,floor+.9)],2+(j+k)%4)
    for j in range(17):
        a = j*2.4+k
        x,z = math.cos(a),math.sin(a)
        length = .38+.09*(j%5)
        h = floor+.81+.064*((j+k)%4)
        left = (p[0]+.31*x+.12*z,h,p[1]+.31*z-.12*x)
        right = (p[0]+.31*x-.12*z,h,p[1]+.31*z+.12*x)
        tip = level((p[0]+length*x,p[1]+length*z),h-.19)
        face(LEAF,[level(p,floor+.63),left,tip,right],2+j%6,True)
        if j%3 == 0:
            face(BLOSSOM,[left,right,level(p,h+.09)],6,True)
    solid(ring(p,.58),floor+.94)


# Author indexed triangles in Blender. Keep loop UVs independent at each
# swatch seam. The host's leveled exporter quantises both ranges together.
def build(group, name):
    mesh = bpy.data.meshes.new(name)
    vertices, faces = [], []
    for points, mat, tint in group:
        assert len(points) in (3,4) and 0 <= tint <= 7
        faces.append(tuple(range(len(vertices),len(vertices)+len(points))))
        vertices.extend((x,-z,ground+y) for x,y,z in points)
    mesh.from_pydata(vertices,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid convention hall mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Finishes")
    rows = []
    for polygon, (_, slot, shade) in zip(mesh.polygons,group):
        end = 125 if slot == FOUNTAIN else 61
        nx, nz, ny = polygon.normal
        for i,(u,v) in zip(polygon.loop_indices,[(2,end),(end,end),(end,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[i].vertex_index].co
            if slot in (LAMP, EDGE, LEAF, BLOSSOM):
                u,v = 56,{LAMP:7, EDGE:23, LEAF:39, BLOSSOM:55}[slot]
                uv.data[i].uv = (u/255,1-v/255)
            elif slot in (WARM, COOL, DARK):
                uv.data[i].uv = (40/255,1-{WARM:6, COOL:20, DARK:55}[slot]/255)
            else:
                uv.data[i].uv = ((slot%4*64+u)/255,1-(slot//4*64+v)/255)
            s,t = uv.data[i].uv
            rows.append([x,y,-z,nx,ny,-nz,shade,round(255*s),round(255*(1-t))])
    mesh.calc_loop_triangles()
    return rows,[loop for triangle in mesh.loop_triangles for loop in triangle.loops]


meshes = [build(group,name) for group,name in zip(parts,("South arcade","Close detail"))]
dest.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
