"""Jeollanam-do Provincial Office, Namak, Muan. South forecourt, tower and council.

Run node scripts/gen-civic-jeonnam-office.mjs. The existing mapped plan,
105 m height, solar tables, rear wings and basins set the coordinate frame.
Hyolee2, May 2017, view from the south-west:
https://commons.wikimedia.org/wiki/File:Jeollanam-do_office.JPG
The tower has blue ribbons, a grey west core, an opening at the crown and
letters along the south rim. The low wing shows an oval opening, a lime drum
behind a screen, open roof slats and tall pale piers on the eastern end.
Roof and approach alignments compared with Esri World Imagery at
34.8161 N, 126.4629 E, for example
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/207995/446317
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/207996/446319

The depth of the portico, bays, glazing, trim, stair counts and light levels
are estimates. The landings meet the game terrain. Doors are closed exterior
elevations. No photograph, logo or source data is embedded.
"""
import json
import math
import sys
from pathlib import Path

import bpy

src, dst = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(src.read_text())
ground, floor, roof, top = (plan[k] for k in ("ground", "floor", "roof", "top"))
left, right = plan["east"]
bpy.ops.wm.read_factory_settings(use_empty=True)
groups = ([], [])
solids, platforms = [], []
DOOR, SKY, GLASS, WHITE, LIGHT = range(1, 6)
GRANITE, METAL, PAVING, LIT, TREAD = range(6, 11)
SHADOW, LOUVRE, TRIM, BASE = range(11, 15)


def rect(a, b, z, w):
    return [[a,z],[b,z],[b,w],[a,w]]


def barrier(a, b, z, w, high, low=None):
    solids.append([a,b,z,w,high] + ([] if low is None else [None,low]))


def floor_rect(a, b, z, w, h):
    # Ground-level slopes are also used by passing citizens.
    platforms.append({"pts":rect(a,b,z,w), "slope":[round(h,4),0,0]})


def face(mat, pts, tint=7, near=False, uv=None):
    groups[int(near)].append((pts,mat,tint,uv or [(0,0),(1,0),(1,1),(0,1)]))


def wall(mat, a,b,z, y,h, tint=7, near=False, uv=None):
    face(mat,[(a,y,z),(b,y,z),(b,h,z),(a,h,z)],tint,near,uv)


def deck(mat, a,b,z,w,y, tint=7, near=False):
    face(mat,[(a,y,w),(b,y,w),(b,y,z),(a,y,z)],tint,near)


def underside(mat, a,b,z,w,y, tint=7, near=False):
    face(mat,[(a,y,z),(b,y,z),(b,y,w),(a,y,w)],tint,near)


def box(mat, a,b,z,w, y,h, tint=7, near=False, hidden=""):
    # Keep little trim inexpensive by omitting backs and joined ends.
    if "f" not in hidden:
        wall(mat,a,b,w,y,h,tint,near)
    if "b" not in hidden:
        wall(mat,b,a,z,y,h,tint,near)
    for tag,x,lo,hi in (("l",a,z,w),("r",b,w,z)):
        if tag not in hidden:
            face(mat,[(x,y,lo),(x,y,hi),(x,h,hi),(x,h,lo)],max(tint-1,1),near)
    if "t" not in hidden:
        deck(mat,a,b,z,w,h,tint,near)
    if "d" not in hidden:
        underside(mat,a,b,z,w,y,tint,near)


def round_post(x, z, r, y, end, shift=0, mat=WHITE, sides=12, near=False):
    def p(k,t):
        a = math.tau*k/sides
        return x+shift*t+r*math.sin(a),y+t*(end-y),z+r*math.cos(a)
    for i in range(sides):
        face(mat,[p(i,0),p(i+1,0),p(i+1,1),p(i,1)],7,near)


def sky(a,b,z,y,h,span,tint=6, low=0, high=1):
    # One horizon continues across the entire facade, including different bays.
    u,v = [(x-span[0])/(span[1]-span[0]) for x in (a,b)]
    wall(SKY,a,b,z,y,h,tint,False,[(u,low),(v,low),(v,high),(u,high)])


def reveal(x,a,b,y,h,tint=4,near=False):
    face(GRANITE,[(x,y,a),(x,y,b),(x,h,b),(x,h,a)],tint,near)


def ribbon(a,b,z,y,h,count):
    for i in range(count):
        x=a+(b-a)*i/count
        wall(GLASS,x,x+(b-a)/count,z,y,h,4+(i*7)%4)
        wall(TRIM,x-.04,x+.04,z+.05,y,h,5,True)


def entrance(x,z,y,w=3.64):
    """Two leaves, deep stone return, transom, thresholds and pull bars."""
    a,b=x-w/2,x+w/2
    wall(SHADOW,a,b,z,y,y+3.36)
    for side in (-1,1):
        c=x+side*w/2
        box(METAL,c-.085,c+.085,z,z+.16,y,y+3.36,6,hidden="btd")
        u,v=(a+.105,x-.035) if side<0 else (x+.035,b-.105)
        s,t=(.04,.91) if side<0 else (.94,.02)
        wall(DOOR,u,v,z+.023,y+.10,y+2.72,6 if side<0 else 7,
             uv=[(s,0),(t,0),(t,1),(s,1)])
        # Steel frame inside the reflected transom and a shadow at the kick.
        wall(METAL,u,v,z+.043,y+2.53,y+2.577,6,True)
        wall(SHADOW,u,v,z+.042,y+.145,y+.178,5,True)
        wall(TRIM,u,v,z+.043,y+1.064,y+1.092,5,True)
        wall(DOOR,u,v,z+.02,y+2.8,y+3.29,4)
        wall(METAL,u,v,z+.051,y+.018,y+.14,5,True)
        # Stainless pulls, with a short mounting foot at each end.
        p=x+side*.235
        round_post(p,z+.165,.029,y+.75,y+1.76,mat=METAL,sides=6,near=True)
        for lift in (.8,1.71):
            box(METAL,p-.027,p+.027,z+.02,z+.17,y+lift,y+lift+.048,7,True,"fb")
    for lift in (2.72,3.29):
        box(TRIM,a,b,z,z+.15,y+lift,y+lift+.077,7,hidden="blr")
    box(METAL,x-.033,x+.033,z,z+.083,y,y+2.75,6,hidden="tbd")
    deck(LOUVRE,a,b,z+.06,z+.69,y+.016,3,True)


def tower():
    """Recess the highest storey behind the open southern roof."""
    a,b,z,w=-93.3,-55.2,-45.8,-6.2
    pitch=(top-10)/23
    # Blue panes behind alternating spandrels and shallow projecting lips.
    for i in range(5,23):
        y=i*pitch
        sky(a+1.8,b,w+.04,y,y+pitch,(a+1.8,b),4+(i%4==0),.09,.91)
        wall(GLASS,a+1.8,b,w+.075,y+.02,y+pitch*.32,6)
        wall(WHITE,a+1.8,b,w+.32,y+pitch-.17,y+pitch,6)
        underside(BASE,a+1.8,b,w+.03,w+.32,y+pitch-.17,4,True)
        deck(TRIM,a+1.8,b,w+.03,w+.32,y+pitch,6,True)
        wall(METAL,a+1.8,b,w+.095,y+pitch*.37,y+pitch*.40,6,True)
        # Leave most offices dark. Small groups of lit panes vary by floor.
        if i%5:
            c=a+2.1+((i*7)%16)*1.89
            wall(DOOR,c,c+1.74*(1+i%2),w+.081,y+pitch*.44,y+pitch-.28,2+(i*3)%4)
    for x in [a+1.8+i*1.9 for i in range(1,20)]:
        wall(BASE,x-.042,x+.042,w+.111,5*pitch,95,4,True)
    for x in (a+1.83,-68.6,b-.08):
        box(METAL,x-.135,x+.135,w,w+.44,5*pitch,95.13,6,hidden="bd")
    # The western service core is solid, with short slit windows.
    for i in range(23):
        y=i*pitch
        for n in range(3):
            edge=z+15.5+n*8.03
            face(GLASS,[(a,y,edge),(a,y,edge+8.04),(a,y+pitch,edge+8.04),(a,y+pitch,edge)],4+(i+n)%3)
        face(TRIM,[(a-.21,y,w-24.2),(a-.21,y,w),(a-.21,y+.15,w),(a-.21,y+.15,w-24.2)],6,True)
        for edge in (z+3,z+10.2):
            length=2.8 if edge==z+3 else .54
            face(SHADOW,[(a-.09,y+1,edge),(a-.09,y+1,edge+length),
                         (a-.09,y+2.7,edge+length),(a-.09,y+2.7,edge)],6,True)
    box(TRIM,a-.05,a+1.85,z,z+15.5,-3,99,5,hidden="rb")
    box(TRIM,a-.16,a+1.79,w-.7,w+.2,0,104,5,hidden="rd")
    deck(TRIM,a,b,z,w,95.08)
    box(BASE,a+1.9,b-10.1,z+1,w-4,95.08,99.61,6,hidden="d")
    ribbon(a+2,b-10.15,w-3.9,95.43,99.32,3)
    for x in (-67.6,-56.1):
        round_post(x,w-.9,.42,95.08,103.0,sides=6)
    for v in (z+1,z+11,z+25):
        round_post(a+.65,v,.39,95.08,103.0,sides=6)
    # The photographed opening in the roof coincides with the round field
    # beside the old helipad. Keep the original 21 m landing square.
    cx,cz,r=-64.4,-16.46,5.5
    u,v=cx-5.8,cx+5.8
    n=16
    for y,down in [(102.91,True),(103.6,False)]:
        flat=underside if down else deck
        flat(BASE,a-.8,u,z-.8,w+.8,y)
        flat(BASE,v,b+.8,z-.8,w+.8,y)
        flat(BASE,u,v,z-.8,cz-5.8,y)
        flat(BASE,u,v,cz+5.8,w+.8,y)
        def pos(i,rim):
            t=math.tau*i/n
            rr=r if not rim else 5.8/max(abs(math.sin(t)),abs(math.cos(t)))
            return (cx+rr*math.sin(t),y,cz+rr*math.cos(t))
        for i in range(n):
            pts=[pos(i,False),pos(i,True),pos(i+1,True),pos(i+1,False)]
            face(BASE,pts[::-1] if down else pts)
            if down:
                q,p=pos(i,False),pos(i+1,False)
                face(WHITE,[p,q,(q[0],104.92,q[2]),(p[0],104.92,p[2])])
    for a1,b1,z1,w1 in [(a-.8,b+.8,w-.12,w+.8),(a-.8,b+.8,z-.8,z+.12),
                         (a-.8,a+.12,z+.12,w-.12),(b-.12,b+.8,z+.12,w-.12)]:
        box(WHITE,a1,b1,z1,w1,102.87,top,7,hidden="d")
    for j in range(2):
        wall(BASE,a-.8,b+.8,w+.821,103.53+.7*j,103.616+.7*j,6,True)
    for k in range(19):
        x=a+1.1+2*k
        wall(BASE,x,x+.042,w+.82,102.93,104.95,5,True)
    for dx,dz in ((.19,5.52),(5.52,.19)):
        box(METAL,cx-dx,cx+dx,cz-dz,cz+dz,104.66,104.98,7,True,"lr")

def low_wing():
    """Stone below the slats, open screen in front of the green drum."""
    z=19.2
    wall(BASE,-87,left,z, -6, floor+.15)
    for i in range(20):
        x=-87+6.25*i
        wall(GLASS,x,x+6.25,z,floor+.13,2.1,3+i%4)
        box(WHITE,x,x+.41,z-.25,z+.23,floor,2.15,6,True,"btd")
        wall(GRANITE,x,x+6.25,z+.04,2.1,4.13,6)
        wall(GLASS,x,x+6.25,z,4.13,5.62,5)
        wall(WHITE,x,x+6.25,z+.04,5.62,8.6,7)
        wall(TRIM,x,x+.045,z+.064,5.62,8.6,4,True)
    # Projecting sill and shallow lintel bands.
    for lift in (2.1,4.04,5.62,8.56):
        box(TRIM,-87,left,z,z+.31,lift-.15,lift,7,True,"b")
    wall(WHITE,-87,-61,z,8.6,18.53)
    # Truncated oval window set into a deep lining on the white end wall.
    cx,cy=-72.6,13.6
    pts=[]
    for i in range(24):
        t=math.tau*i/24
        pts.append((cx+min(4.67,6.7*math.sin(t)),cy+2.77*math.cos(t)))
    for i,(x,h) in enumerate(pts):
        u,v=pts[i-1]
        def p(x,y,d):
            return x,y,z+d
        face(SKY,[p(cx,cy,.04),p(x,h,.04),p(u,v,.04)],5,
             uv=[(.5,.5),(.5+(x-cx)/14,.5+(h-cy)/6),(.5+(u-cx)/14,.5+(v-cy)/6)])
        face(METAL,[p(x,h,.04),p(x,h,.26),p(u,v,.26),p(u,v,.04)],5)
    for i in range(-2,3):
        x=cx+i*2.18
        h=2.77*math.sqrt(1-((x-cx)/6.7)**2)
        wall(TRIM,x-.053,x+.053,z+.078,cy-h,cy+h,5,True)
    # In the photograph the drum is visible through the open centre bays.
    wall(BASE,-61,left,4.6,7.75,roof)
    deck(BASE,-61,left,4.6,z,8.6)
    for a,b in [(-61,-58.2),(-40.4,left)]:
        n=round((b-a)/4.12)
        for i in range(n):
            x=a+(b-a)*i/n
            sky(x,x+(b-a)/n,z,8.6,18.53,(-61,left),4+i%3)
            wall(METAL,x-.06,x+.06,z+.24,8.6,18.53,6,True)
    for i in range(9):
        y=8.61+i*1.23
        wall(TRIM,-61,left,z+.3,y,y+.105,6)
        box(TRIM,-61,left,z-.08,z+.3,y,y+.105,6,True,"flr")
    for x in [-60.9,-58.1,-53.7,-49.3,-44.9,-40.5,-27.8,-15,-2.2,10.6,23.4,37.85]:
        wall(METAL,x-.112,x+.112,z+.38,8.58,18.57,6)
        box(METAL,x-.112,x+.112,z-.09,z+.38,8.58,18.57,6,True,"ftd")
    for x in [-75,-60.9,-47,-34,-21,-8,5,18,31]:
        round_post(x,16.2,.32,8.58,roof+.23,mat=WHITE,sides=6)
    # Ribbon of air on top. The retained slats sit between these beams.
    wall(BASE,-87,-61,15.95,8.6,roof)
    box(WHITE,-87,83.3,17.41,19.45,19.88,20.16,6,hidden="t")
    box(WHITE,-87,-79.45,5.8,17.41,19.88,20.15,6,hidden="t")
    for x in [-79.4,-31.45,27.6]:
        box(TRIM,x-.14,x+.14,5.79,17.46,19.89,roof+.63,6,hidden="t")
    for j in range(2):
        for i in range(9):
            x0,x1=(-79.52,-31.48) if not j else (-24.52,27.6)
            v=6.6+i*1.28
            wall(TRIM,x0,x1,v+.22,roof+.92,roof+1.12,6,True)
            underside(TRIM,x0,x1,v-.22,v+.22,roof+.92,6,True)


def hall():
    # The terminal screen is set 9 m behind the line of posts. Routes to all
    # three entrances are clear, including when the close fittings drop out.
    wall(SHADOW,left,right,10.18,floor,19.99)
    reveal(left,10.19,19.34,floor,20.09)
    reveal(right,19.34,10.19,floor,20.09)
    barrier(38,83.3,10.2,19.73,22.1,19.85)
    barrier(82.94,83.3,10.2,19.42,19.9)
    for x in (42.65,50.14,78.73):
        r=.69
        round_post(x,18.2,r,floor,20.03,-.63)
        for lo,hi in [(floor,floor+3.3),(floor+3.3,11.4),(11.4,20.03)]:
            barrier(round(x-r-.63*(hi-floor)/22,3),round(x+r-.63*(lo-floor)/22,3),
                    17.5,18.9,round(hi,3),None if lo==floor else round(lo,3))
        round_post(x,18.2,.775,floor,floor+.28,mat=BASE,near=True)
        for h in (.3,2.4,5.65,9.2,12.75,16.3,19.85):
            round_post(x-.63*h/22,18.2,.707,floor+h,floor+h+.045,mat=METAL,near=True)
    # Upper curtain wall with one continuous reflection.
    for i in range(15):
        a=left+(right-left)*i/15
        sky(a,a+3.025,10.22,1.2,20.02,(left,right),5+(i%3==0))
        box(METAL,a-.052,a+.052,10.15,10.37,1.2,20.02,6,True,"btd")
        if i in (1,4,5,11,13):
            y=4.33+3.14*(i%4)
            wall(DOOR,a+.11,a+2.95,10.236,y+.3,y+2.64,2)
    for i in range(6):
        h=1.2+i*3.14
        box(TRIM,left,right,10.15,10.42,h,h+.16,6,hidden="blr")
        wall(METAL,left,right,10.316,h+.83,h+.90,5,True)
    for i in range(6):
        a=left+i*(right-left)/6
        underside(WHITE,a,a+7.56,10.2,19.2,19.90,5)
        for z in (10.2,14.7):
            underside(LIGHT,a,a+7.56,z,z+4.49,19.868,5,True)
    # Two deep returns close the outer corners of the roof. The full height
    # of each face remains in the camera geometry at both levels.
    box(WHITE,38,38.38,10.2,19.35,floor,19.95,6,hidden="tbld")
    barrier(38,38.38,10.2,19.35,19.95)
    box(WHITE,82.94,83.3,10.2,19.35,floor,19.95,6,hidden="tbd")
    for a,b in ((38.1,47.8),(73.4,83.23)):
        ribbon(a,b,10.226,floor+.05,1.2,3)
    for i,x in enumerate((55.1,60.6,66.1)):
        entrance(x,10.244,floor)
        for d in (-1,1):
            u=x+d*2.3
            wall(GLASS,u-.44,u+.44,10.23,floor+.05,1.2,6-i%2)
        deck(LIT,x-2.73,x+2.73,10.19,15.98,floor+.013)
    for x in [51.265,69.935]:
        box(GRANITE,x-1.07,x+1.07,10.21,10.46,floor,1.82,5,hidden="btd")
        wall(BASE,x-.84,x+.84,10.475,floor+.14,floor+.28,6,True)
    for x in [48.96,72.24]:
        wall(DOOR,x-1.186,x+1.186,10.23,floor+.05,1.2,3)
    box(WHITE,47.73,73.47,10.2,16.12,1.82,2.24,7,hidden="bd")
    barrier(47.73,73.47,10.2,16.12,2.24,1.82)
    for i in range(8):
        x=47.73+3.2175*i
        underside(LIGHT,x,x+3.2175,10.2,16.11,1.82,6)
        wall(METAL,x,x+3.2175,16.15,1.89,1.97,6,True)
        if i%2==0:
            # Steel hangers terminate on the transom directly above.
            c=x+1.61
            for s in (-.05,.05):
                face(METAL,[(c+s,2.24,15.1),(c+s,2.24,15.2),
                            (c+s,4.5,10.38),(c+s,4.4,10.38)],6,True)
            face(TRIM,[(c-.05,2.24,15.2),(c+.05,2.24,15.2),
                       (c+.05,4.5,10.38),(c-.05,4.5,10.38)],6,True)


def chamber():
    # The local chamber canopy and its four columns are part of the old
    # shell. Close the vestibule just in front of the curved footprint.
    y=floor+.5
    box(BASE,108,126.4,15.4,21.09,y,2.92,5,hidden="t")
    barrier(108,126.4,15.4,21.32,2.92)
    for x in [111.9,117.2,122.45]:
        entrance(x,21.119,y,3.4)
        underside(LIGHT,x-2.6,x+2.6,21,25.31,2.875,6)
        deck(LIT,x-2.57,x+2.57,21,25.11,y+.014)
    for x in [109,114.8,119.6,125.4]:
        wall(GRANITE,x-.66,x+.66,21.127,y,2.915,6)
    wall(TRIM,108,126.4,21.16,y+3.38,2.92,6)
    box(BASE,98,130,8,31.8,-6,y,6,hidden="d")
    for i in range(5):
        x=98+i*6.4
        deck(PAVING,x,x+6.4,25.15,31.79,y+.008)
    floor_rect(98,130,8,31.8,y)
    # Occupied sides of the raised podium. Leave the full stair clear.
    for x in (98,130):
        barrier(x-.08,x+.08,8,31.8,y)
    for a,b in ((98,102),(126,130)):
        barrier(a,b,31.74,31.83,y)

def stair(a,b,z,l,high,low,n):
    """Tread heights for the visible mesh and platform use the same rise."""
    step=(high-low)/n
    dz=(l-z)/n
    platforms.append({"pts":rect(a,b,z,l), "slope":[high+step,-step/dz,-z,0,0,step]})
    for i in range(n):
        h=high-i*step
        v=z+dz*i
        deck(TREAD,a,b,v,v+dz,h,6+i%2)
        wall(BASE,a,b,v+dz,h-step,h,5)
        wall(TRIM,a,b,v+dz+.012,h-.032,h,7,True)
        for x in (a,b):
            reveal(x,v,v+dz,low-.4,h,near=True)
        for j in (1,2,3):
            x=a+j*(b-a)/4
            deck(BASE,x-.035,x+.035,v+.002,v+dz-.002,h+.012,4,True)
    # Granite cheeks finish open ends without allowing a sideways jump.
    for x in (a-.17,b+.17):
        box(BASE,x-.17,x+.17,z,l,low-.64,low+.016,6,hidden="d")
        for dx in (-.17,.17):
            face(GRANITE,[(x+dx,low,z),(x+dx,low,l),(x+dx,low+.3,l),(x+dx,high+.3,z)])
        face(WHITE,[(x-.17,low+.3,l),(x+.17,low+.3,l),(x+.17,high+.3,z),(x-.17,high+.3,z)])
        wall(BASE,x-.17,x+.17,l,low,low+.3)
        barrier(round(x-.17,3),round(x+.17,3),z,l,round(high+.3,3))


def court():
    box(BASE,-86,130,9.2,38,-6,floor-.025,6,hidden="d")
    floor_rect(-86,130,9.2,38,floor)
    deck(PAVING,38,83.3,10.2,19.4,floor,4)
    for x in [-86,-78,38,44.5,51,57.5,64,70.5,77,98]:
        w=8 if x<0 else 6.5
        deck(PAVING,x,x+w,19.4,31.73,floor,6)
    for i in range(27):
        u=-86+i*8
        deck(PAVING,u,u+8,31.73,38,floor)
    # Shallow reveals around the existing reflecting pools.
    for a,b in ((-69.9,37.7),(84.1,97.7)):
        deck(TRIM,a,b,31.25,31.62,floor+.435)
        wall(BASE,a,b,31.623,floor+.14,floor+.24,5)
    for x in (31,33.6,36.2):
        barrier(x-.13,x+.13,35.27,35.53,9.9)
    # The western covered walk and council doors share the same landing.
    for x in (-79.3,-70.9):
        for z in (24,32,39.8):
            barrier(x-.15,x+.15,z-.15,z+.15,1.1)
    # Retain thirteen exposed treads plus the landing. Bury the last
    # riser 5 cm into the local grade to meet the inclined ground at speed.
    stair(40.6,80.6,38,43.1,floor,-4.55,14)
    stair(-79,-71.2,38,43.1,floor,-3.05,7)
    stair(102,126,31.8,33,floor+.5,floor,3)
    # End the deck at the matching grade beyond the council steps.
    for a,b in ((-86,-79.34),(-70.86,40.26),(80.94,101.8)):
        box(GRANITE,a,b,37.73,38,-3.42,floor+.27,6,hidden="d")
        barrier(a,b,37.72,38,floor+.27)
    for x in (-86,130):
        barrier(x-.07,x+.07,9.2,38,floor)
    # Set the slotted drains slightly above the apron beyond the pools.
    for x in (40,81.2):
        deck(LOUVRE,x-.092,x+.092,19.7,37.94,floor+.017,3,True)


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for poly,mat,tint,uv in group:
        if not 1 <= mat <= 15 or not 0 < tint <= 7:
            raise ValueError("Unknown Namak surface")
        faces.append(tuple(range(len(points),len(points)+len(poly))))
        points.extend((x,-z,ground+y) for x,y,z in poly)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid court mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    layer = mesh.uv_layers.new(name="Namak")
    rows = []
    for poly,(_,slot,tint,uv) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,uv):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            if min(s,t)<-.001 or max(s,t)>1.001:
                raise ValueError("UV outside surface")
            u,v=64*(slot%4)+2+round(59*s),64*(slot//4)+61-round(59*t)
            layer.data[j].uv=(u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles)<1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


tower()
low_wing()
hall()
chamber()
court()
meshes=[mesh_data(group,name) for group,name in zip(groups,("Namak full site","Namak close fittings"))]
dst.write_text(json.dumps(dict(meshes=meshes,solids=solids,platforms=platforms),separators=(",",":")))
