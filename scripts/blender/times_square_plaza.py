"""Times Square forecourt, made in the existing four Blender finishes.

The operator's aerial shows blue inlaid lights in alternating stone courses,
three folded little roofs, a framed end wall and a curved roof on the hotel side.
https://www.timessquare.co.kr/ts-theme/pc/images/sub/img_bg_timessquare_introduction.png
https://www.kyungbang.co.kr/images/bus_retail.jpg
Pitches, fixture spacing, paving limits and the pavilion elevations are estimates.
The original buildings provide all collision. No raised object occupies the plaza.
"""
from math import cos, hypot, pi, sin
from sky_hyperion import Plane, linear
from times_square_plan import footprint
from times_square_light import light, tiles

white, warm, cool, dim, pewter, cyan, brass, steel = tiles[0]
slab = tiles[6][6]
SILVER, ZINC, INK = 0xbebbb2, 0x6a777b, 0x1e2a32

# Decimetres above the landmark's 15.10 m datum, from height_-7_5.bin,
# x = -6600  to  -6540, z = 5380  to  5430, at the same 10 m grid as the game.
# A changed DEM must pass the packed-surface height check before reprojection.
GRADE = (
    (18, 18, 18, 18, 18, 18, 18),
    (2, 2, 7, 9, 11, 12, 14),
    (0, 1, 1, 1, 1, 1, 1),
    (1, 1, 1, 1, 1, 0, 0),
    (1, 1, 1, 1, 1, 0, 0),
    (1, 1, 0, 0, 0, 0, 0),
)


def grade(x, z):
    # Terrain triangles run between the NE and SW corners of each cell.
    i, u = divmod((x+56)/10, 1)
    j, v = divmod((z+57)/10, 1)
    if j == 5:
        j,v = 4,1.
    i, j = int(i), int(j)
    a, b = GRADE[j][i:i+2]
    c, d = GRADE[j+1][i:i+2]
    if u+v <= 1:
        return (a+(b-a)*u+(c-a)*v)*.1
    return (d+(c-d)*(1-u)+(b-d)*(1-v))*.1


def paving(metal):
    # Half-cell tiles preserve the game's diagonal. Follow the incline, leaving
    # the footpath to the north and every access lane to the east untouched.
    a,b = slab.uv[0]
    w,h = slab.uv[2][0]-a, slab.uv[2][1]-b
    full = [(a,b),(a+w,b),(a+w,b+h*.68),(a,b+h*.68)]

    def spill(u,v):
        # Warm reflections pool against the lit glass then taper at the curb.
        k = .60
        if u in (-56,-1) or v == -52 or v <= -42 and u <= -41:
            k = .11
        elif v >= -12:
            k = .94 if -51 <= u <= -36 else .34
            if v == -7 and -36 <= u <= -11:
                k = .79+.19*cos(u*.24)
        elif u >= -11:
            k = .52+.17*sin(.37*u+.74*v)
        return a+w*k,b+h*.94

    for z in range(-52,-11,5):
        for x in range(-41 if z < -42 else -56,-11 if z == -12 else -1,5):
            lens = (-51 <= x < -16 and -42 <= z < -17 or
                    -36 <= x < -11 and z == -47 or x in (-16,-11) and z in (-42,-37))
            pts = [(u,grade(u,v)+.026,v) for u,v in
                   ((x,z+5),(x+5,z+5),(x+5,z),(x,z))]
            uv = full if lens else [spill(u,v) for u,_,v in pts]
            k = .94+.063*cos(x*1.8+z*.87)
            for corners in ((0,1,2), (0,2,3)):
                light.add([pts[i] for i in corners],0xafa599 if z%10 == 3 else 0x9a9083,k)
                light.uv.extend(uv[i] for i in corners)
            if lens:
                # Flush lens stays legible after mip filtering.
                cyan.add([(u,grade(u,v)+.045,v) for u,v in
                          ((x+2.38,z+2.62),(x+2.62,z+2.62),
                           (x+2.62,z+2.38),(x+2.38,z+2.38))],0x8698a2)
    # Flush metal joints mark the long stone courses visible by day.
    for z in range(-42,-11,5):
        for x in range(-51,-16,5):
            metal.add([(u,grade(u,v)+.043,v) for u,v in
                       ((x,z+.046),(x+5,z+.046),(x+5,z-.046),(x,z-.046))],0x625d57)


# The small buildings are existing, occupied map footprints. Keep them
# independent. Each roof spans only its own footprint.
PAVILIONS = (
    (138, 'dcbf369560d7dbdbc363984e7cd6a9ddc4d4143c5d4942724516f835791ad084', .06),
    (147, 'bb62cf786b88f6ed70e63a782ea65833010737dfc5b895a63bed6ead4114d7dc', .02),
    (146, '9e32a58d2128d490212ee221af75c39bf55f0ac063349bd20ab734db7e699268', 0.),
    (148, '27c7c38d59f989872d82553aefa5ed12c79450ce766da51d0d1bc37b70408978', 0.),
    (157, '08bec3a2dbbb089dddba0114adf22a9da13c6f93a8ccae951d3e284c6dc22e48', .05),
)


def zinc(poly, y, metal, curved):
    # All four corners lie on the old wall. End caps close both gables.
    def roof(u, v):
        x,z = poly[0]
        a,b = poly[1]
        c,d = poly[2]
        e,f = poly[3]
        h = .82*sin(u*pi) if curved else 1.04-2.08*abs(u-.5)
        return ((x+(e-x)*u)*(1-v)+(a+(c-a)*u)*v, y+h,
                (z+(f-z)*u)*(1-v)+(b+(d-b)*u)*v)
    n = 8 if curved else 2
    for k in range(n):
        l,r = k/n,(k+1)/n
        mat = tiles[7][2] if curved and 0<k<n-1 else metal
        mat.add([roof(l,0),roof(r,0),roof(r,1),roof(l,1)],ZINC if k<n/2 else 0x899394)
        for side in (0,1):
            p,q = roof(l,side),roof(r,side)
            # Use a shared point on the base so that neighbouring slices close.
            a = roof(.5,side)
            pts = [p,q,(a[0],y-.05,a[2])]
            steel.add(pts if side else pts[::-1],ZINC)
            def rim(p):
                return p[0],p[1]-.1,p[2]
            pts = [p,q,rim(q),rim(p)]
            (warm if side == 0 else brass).add(pts if side else pts[::-1],SILVER)


def pavilions(world, metal):
    for idx,identity,grade0 in PAVILIONS:
        ring = footprint(idx,identity,3.5)
        if idx == 157:
            # Original west edge has two intermediate collinear points.
            ring = [ring[i] for i in (3,4,5,2)]
        y = 3.74+grade0
        if idx == 138:
            metal.add([(u,y,v) for u,v in ring[::-1]],ZINC)
        else:
            zinc(ring,y,metal,idx == 157)
        for i,((x,z),(a,b)) in enumerate(zip(ring,ring[1:]+ring[:1])):
            w = hypot(x-a,z-b)
            p = Plane(world,a,b,(x-a)/w,(z-b)/w)
            p.panel(metal,-.034,w+.034,-.17,y,.070,INK)
            p.panel(metal,0,w,y-.27,y,.087,ZINC)
            p.panel(brass,0,w,y-.28,y-.223,.094,SILVER)
            # Narrow side alleys retain their current width and stay dark.
            if (i == 2 and idx in (146,147,148)) or (i == 0 and idx in (138,146,147)):
                continue
            n = 4 if w > 6 else 2
            for j in range(n):
                l,r = w*j/n,w*(j+1)/n
                if idx == 138 and i == 2:
                    mat = tiles[6][4 if j in (0,3) else 5]
                elif idx == 157 and i in (2,3):
                    mat = tiles[7][4 if j == 0 else 5]
                else:
                    mat = tiles[7][6+(j+i)%2]
                p.panel(mat,l+.067,r-.067,.25,y-.40,.086,0x65848b)
                mat.colors[-4:] = [linear(col,gain) for col,gain in
                                   ((INK,.74),(INK,1.),(0x718a93,1.),(ZINC,.93))]
                if idx == 138 and i == 2:
                    p.panel(metal,l+.014,l+.093,.19,y-.29,.091,SILVER)
                    p.panel(brass,l+.4,r-.4,y-.78,y-.67,.096,0xdecba4)
                elif idx == 157:
                    p.panel(metal,l+.093,r-.093,.86,1.03,.108,ZINC)
                    p.panel(metal,l+.07,r-.07,2.44,2.52,.11,INK)
                    if i == 3:
                        c = (l+r)*.5
                        p.panel(metal,c-.046,c+.046,.25,y-.44,.105,SILVER)
                        p.panel(steel,l+.07,r-.07,2.54,3.08,.096,SILVER)
            p.panel(metal,.035,w-.035,y-.53,y-.40,.1,SILVER)
            if idx == 138 or idx == 157:
                p.panel(warm,.09,w-.09,.21,.263,.103,0xe2c794)


def plaza(world, metal):
    paving(metal)
    pavilions(world,metal)
