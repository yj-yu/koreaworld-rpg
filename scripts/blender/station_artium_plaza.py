"""The paved walk from Samseong Station to the public side of the Artium.
See station_artium_plaza.md for observations, visual estimates and rebuild.
"""
import json
from math import cos, sin, pi, hypot, exp, floor, ceil, sqrt
from pathlib import Path
import random
import struct
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, SIZE, frame

# Local Artium axes. Keep the pavement's own origin closer to its centroid.
C, S = cos(.382), sin(.382)
U, V = 47, 41
UP = (0, 1, 0)
ROAD = (73.86, .0468)
DIAG = 168.2
BANDS = [(-31.8, .65, 37.97), (.65, 30.3, 35.10), (30.3, 74.8, 12.91),
         (74.8, 91, 17.6), (91, 119, 12), (119, 124.5, 17.6)]
# OSM 838309246 (oval paving) and 838309247 (central sculpture).
OVAL = 29.32, 100.65
CENTRE = 28.60, 98.75
MARK = 21.1, 121.25
# The two banks of narrow uprights have individually supported foundations.
# There is no invisible fence between them.
POSTS = [(18.95, 98.76, 4.58), (20.2, 96.73, 5.27), (21.57, 95.83, 5.74),
         (22.20, 94.33, 5.28), (23.67, 94.62, 6.53), (24.84, 94.13, 5.37),
         (23.93, 96.63, 6.66), (22.78, 98.81, 5.59), (23.3, 101.25, 6.18),
         (21.93, 103.32, 5.76), (24.05, 105.34, 5.96), (25.62, 106.82, 5.54),
         (34.07, 96.10, 5.41), (35.33, 97.07, 6.17), (36.71, 98.46, 5.33),
         (36.12, 100.03, 5.86), (37.97, 101.98, 5.46), (36.6, 103.0, 6.14)]
# Short sections follow the public side of the sunken plaza. Leave crossings.
RIM = [(37.5, 47.75), (51.25, 59.5), (63, 72.5)]
WALLS = [(49.34, 17.63), (51.99, 44.42)]
PAVERS, GRASS, GRATE = .043, .153, .065
# Remaining roots sampled from the near worker, not new tree placements.
ROOTS = [(45.8002,70.2354),(56.9117,98.5950),(50.6474,85.6884),(33.1035,77.2165)]
grates = [[(u+a,v+b) for a,b in [(-.95,-.95),(.95,-.95),(.95,.95),(-.95,.95)]]
          for u,v in ROOTS]
# Leave headroom in the one emissive material for glazing and the two
# existing outdoor displays. Ordinary lights are compensated in the atlas.
EXPOSURE = 3.85
walk = Layer('Artium stone and gardens', .69, .03, 1.3*EXPOSURE)


def garden(x, z):
    return [(x+a, z+b) for a, b in [
        (-1.42, -5.29), (1.42, -5.29), (2.06, -4.65), (2.06, 4.65),
        (1.42, 5.29), (-1.42, 5.29), (-2.06, 4.65), (-2.06, -4.65)]]


beds = [garden(66.88, 18.11), garden(67.51, 45.16),
        [(48.3, -29.5), (65.2, -29.5), (66.55, -28.4), (66.55, -16.45), (64.8, -14.6),
         (58.7, -13.3), (55.3, -13.3), (48.3, -17.65), (47.2, -19.4), (47.2, -28.4)],
        garden(70.47, 70.95)]


def xz(u, v):
    return 7347+C*u+S*v, 6286-S*u+C*v


def offset(u, v):
    x, z = xz(u-U, v-V)
    return [round(x-7347, 4), round(z-6286, 4)]


# Use the exact terrain split consumed by the renderer and walking physics.
# The application switches the diagonal only on mixed water cells.
data = Path('public/chunks/height_7_6.bin').read_bytes()
magic, version, tx, tz, step, n, halo = struct.unpack_from('<4sHhhHHH', data)
assert (magic, version, tx, tz, step, n, halo) == (b'HDEM', 1, 7, 6, 10, 105, 2)
dem = struct.unpack_from('<%dh' % (n*n), data, 16)
cover = data[16+2*n*n:]


def node(x, z):
    i = (x-7000)//10 + halo + ((z-6000)//10 + halo)*n
    assert cover[i] != 3
    return dem[i]/10


def height(u, v):
    x, z = xz(u, v)
    a, b = floor(x/10)*10, floor(z/10)*10
    p, q = (x-a)/10, (z-b)/10
    y, h = node(a+10, b), node(a, b+10)
    if p+q <= 1:
        return p*y+q*h+(1-p-q)*node(a, b)
    return (1-q)*y+(1-p)*h+(p+q-1)*node(a+10, b+10)


assert node(7430, 6340) == node(7430, 6350) == 20.4, 'Run node scripts/fit-artium-plaza.mjs --write'
assert node(7430,6380) == 20.9 and node(7400,6380) == 26, 'Fit the south plaza too'
Y = height(U, V)


def point(x, z):
    x -= 7347
    z -= 6286
    return C*x-S*z, S*x+C*z


def mesh():
    for x in range(7330, 7480, 10):
        for z in range(6210, 6420, 10):
            for sign in (10, -10):
                a, b = (x, z) if sign > 0 else (x+10, z+10)
                yield [point(a, b), point(a+sign, b), point(a, b+sign)]


def edges(poly):
    for i, (x, z) in enumerate(poly):
        a, b = poly[i-1]
        yield b-z, x-a, b*x-a*z


def clip(poly, planes):
    """Clip inside A*u+B*v>=D, retaining every DEM and paving joint."""
    for a, b, d in planes:
        out = []
        for i, (u, v) in enumerate(poly):
            x, z = poly[i-1]
            p, q = a*x+b*z-d, a*u+b*v-d
            if (p >= 0) != (q >= 0):
                f = p/(p-q)
                out.append((x+f*(u-x), z+f*(v-z)))
            if q >= 0:
                out.append((u, v))
        poly = out
        if len(poly) < 3:
            return []
    return poly


def fan(poly, d, key, tex, light='pools', lit=None):
    for i in range(2, len(poly)):
        tri = [poly[0], poly[i-1], poly[i]]
        (a, b), (c, e), (x, z) = tri
        if abs((c-a)*(z-b)-(e-b)*(x-a)) < .0003:
            continue
        walk.panel([(u-U, height(u, v)-Y+d, v-V) for u, v in tri], UP, key,
                   [tex(u, v) for u, v in tri], light,
                   [(lit or exposure)(u, v) for u, v in tri])


def exposure(u, v):
    return (u-8)/74, (128-v)/164


def contacts(poly):
    # Split the paving only around the two stonework plinths. Shared contact
    # vertices let vertex tint describe the shadow without another decal.
    pieces = [poly]
    for x, z in WALLS:
        if not poly:
            continue
        xs, zs = zip(*poly)
        if min(xs)>x+4 or max(xs)<x-4 or min(zs)>z+7 or max(zs)<z-7:
            continue
        for a, b, h in [(1., -.021, 2.94), (.021, 1., 6)]:
            for sign in (-1,1):
                t = a*x+b*z+h*sign
                pieces = [q for p in pieces for plane in [(a,b,t),(-a,-b,-t)]
                          if (q := clip(p,[plane]))]
    return pieces


def paving(poly, i, j):
    if not poly:
        return
    # A narrow joint separates the stone walk from the old pavement.
    # Clip on the very same planes as the outer road boundary.
    for a,b,t in [(-1, ROAD[1], -ROAD[0]), (-1, -1, -DIAG)]:
        edge = t+.86*hypot(a,b)
        if min(a*u+b*v for u,v in poly) >= edge:
            continue
        rim = clip(poly,[(-a,-b,-edge)])
        fan(rim, PAVERS, 'channel',
            lambda u,v: (v/12-j, 1-(a*u+b*v-t)/(edge-t)))
        poly = clip(poly,[(a,b,edge)])
        if not poly:
            return
    # The oval and the inlaid stripes belong to the pavement itself, not
    # hovering decals. A split at the same DEM triangles keeps every sole
    # level with the visible paving, including the tilted south shoulder.
    if 1 <= i <= 3 and 7 <= j <= 9:
        fan(poly, PAVERS, 'oval', lambda u, v: ((u-12)/36, (120-v)/36))
    elif i in (1, 2) and 3 <= j <= 6:
        fan(poly, PAVERS, 'court' if i==1 else 'outer',
            lambda u, v: (v/12-j, 1-u/12+i))
    else:
        fan(poly, PAVERS, 'pavers', lambda u, v: (u/12-i, 1-v/12+j))


def surface():
    for tri in mesh():
        xs, zs = zip(*tri)
        for v0, v1, start in BANDS:
            if min(zs) >= v1 or max(zs) <= v0 or max(xs) < start:
                continue
            p = clip(tri, [(0, 1, v0), (0, -1, -v1), (1, 0, start),
                           (-1, ROAD[1], -ROAD[0]), (-1, -1, -DIAG)])
            if not p:
                continue
            # The oval uses one continuous UV island. All other stone
            # follows the 12 m texture resets and the terrain cuts.
            i0, j0 = floor(min(xs)/12), floor(min(zs)/12)
            for i in range(i0,ceil(max(xs)/12)):
                for j in range(j0,ceil(max(zs)/12)):
                    if 1 <= i <= 3 and 7 <= j <= 9:
                        a,b,c,d = 1,4,7,10
                    else:
                        a,b,c,d = i,i+1,j,j+1
                    if i != max(a,i0) or j != max(c,j0):
                        continue
                    t = clip(p, [(1,0,12*a),(-1,0,-12*b),(0,1,12*c),(0,-1,-12*d)])
                    for part in contacts(t):
                        paving(part,i,j)
        for j, poly in enumerate(beds):
            p = clip(tri, edges(poly))
            if not p:
                continue
            l, t = (47, -30) if j == 2 else poly[0]
            if j != 2:
                l -= .66
            w, h = (20, 17) if j == 2 else (4.16, 10.6)
            sample = lambda u, v: ((u-l)/w, 1-(v-t)/h)
            # Golden planting is concentrated beside the north walk.
            fan(p, GRASS, 'ivy', sample, 'ivy-light' if j == 2 else 'garden-glow')
        for poly in grates:
            p = clip(tri,edges(poly))
            if p:
                x,z = poly[0]
                fan(p,GRATE,'grate',lambda u,v: ((u-x)/1.9, 1-(v-z)/1.9))
    surface_verts = len(walk.verts)
    # Stone edging follows each cut in the terrain, including both diagonals.
    for poly in beds:
        for i, (u, v) in enumerate(poly):
            a, b = poly[i-1]
            x, z = xz(a, b)
            x1, z1 = xz(u, v)
            cuts = {0., 1.}
            for p, q in [(x,x1), (z,z1), (x+z,x1+z1)]:
                for k in range(ceil(min(p,q)/10), ceil(max(p,q)/10)):
                    cuts.add((10*k-p)/(q-p))
            prev = None
            for f in sorted(cuts):
                l, r = a+f*(u-a), b+f*(v-b)
                h = height(l, r)-Y
                e = [(l-U, h+d, r-V) for d in (PAVERS-.01, GRASS)]
                if prev:
                    walk.panel(prev+e[::-1], (v-b,0,a-u), 'edge', lit='off')
                prev = e
    return surface_verts


def housings():
    coll = []
    for i, (u, v) in enumerate(WALLS):
        F = frame(u-U, v-V, .021)
        def level(x, z):
            a, _, b = F(x, 0, z)
            return height(a+U,b+V)-Y

        front = [level(2.94, j*.5) for j in range(-12,13)]
        rear = [level(-2.94, j*.5) for j in range(-12,13)]
        top = round(max(max(front)+4.56,max(rear)+2.14), 3)
        foot = round(min(front)-.21, 3)
        p = [[round(a,4),round(b,4)] for a, _, b in
             [F(-2.94,0,-6), F(2.94,0,-6), F(2.94,0,6), F(-2.94,0,6)]]
        coll.append(dict(pts=p,h=top))
        def slab(x,y,z,w,h,d,key):
            # Keep the atlas' solid swatches unlit, even on the warm gleam.
            start = len(walk.night)
            # The buried base ends at the dark trim. Skip the two
            # hidden caps to cover the folded front of each shop.
            walk.box(x,y,z,w,h,d,key,F,ends=key!='concrete')
            a,b,_,_ = UV['off']
            for index in range(start,len(walk.night)):
                walk.night[index] = (a/SIZE,1-b/SIZE)

        slab(0,foot,0,5.78,top-foot-.18,11.96,'concrete')
        slab(0,top-.25,0,5.82,.08,11.98,'slate')
        slab(0,top-.17,0,5.88,.17,12,'rim')
        # Bake the 18 narrow joints into the same grille tile as
        # the vent. The cap remains level with the walkable roof.
        walk.panel([F(x,top+.004,z) for x,z in [(-2.94,-6),(-2.94,6),
                                                (2.94,6),(2.94,-6)]], UP, 'ventcap', lit='off')
        for side in (-1,1):
            # A louvred face shares the existing grille texture. Each slat
            # used to be a solid cuboid with five faces hidden from view.
            def vent(x, y, w, h, offset, key):
                walk.panel([F(a,b,offset*side) for a,b in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]],
                           (0,0,side), key, [(0,0),(0,1),(1,1),(1,0)], 'off')
            vent(-1.66, top-2.31, 3.32, 1.93, 5.994, 'iron')
            vent(-1.60, top-2.25, 3.20, 1.81, 6.002, 'grille')

        # A strip of the river mural on the avenue side. No commercial copy.
        a, b = top-3.87, top-.49
        slab(2.909,a-.087,0,.042,b-a+.174,10.89,'iron')
        walk.panel([F(2.934,y,z) for y,z in [(a,5.36),(a,-5.36),(b,-5.36),(b,5.36)]],
                   (1,0,0), 'river'+str(i))
        # Shallow silver flashings, inset service panels and stone joints.
        for j in range(-4,5):
            walk.panel([F(-2.912,y,z) for y,z in [(foot,j*1.27),(foot,j*1.27+.026),
                       (top-.25,j*1.27+.026),(top-.25,j*1.27)]],(-1,0,0),'slate',lit='off')
        for side in (-1,1):
            def strip(l, r, y0, y1, key, lighting='off'):
                walk.panel([F(x,y,5.989*side) for x,y in [(l,y0),(r,y0),(r,y1),(l,y1)]],
                           (0,0,side),key,lit=lighting)
            for cut in [-2.46,-1.78,1.78,2.46]:
                strip(cut,cut+.023,foot,top-.25,'slate')
            for k in range(1,6):
                h = top-.24-.79*k
                strip(-2.89,2.89,h,h+.022,'slate')
            strip(-1.86,1.86,top-2.54,top-2.408,'edge','soft')
        walk.panel([F(2.938,y,z) for y,z in [(a-.13,-5.45),(a-.13,5.45),
                    (a-.1,5.45),(a-.1,-5.45)]],(1,0,0),'rim',lit='soft')
    return coll


curved_normals = {}


def footprint(coll, u, v, rx, rz, top, sides=0):
    # A box remains a box. Only the narrow upright itself blocks walking.
    if not sides:
        coll.append([round(k, 3) for k in (u-U-rx, u-U+rx, v-V-rz, v-V+rz, top)])
        return
    points = [[round(u-U+rx*cos(i*2*pi/sides), 3), round(v-V+rz*sin(i*2*pi/sides), 3)]
              for i in range(sides)]
    coll.append(dict(pts=points, h=round(top, 3)))


def sculpture(coll):
    # Elliptical base under the polished ovoid, viewed from the east. The
    # street rises to the west so the lowest course has a deeper east side.
    a,b = CENTRE
    sides = 16
    angles = [i*2*pi/sides for i in range(sides+1)]
    rim = max(height(a+2.78*cos(t), b+3.1*sin(t)) for t in angles)-Y+.16

    def ring(rx,rz,y):
        return [(a-U+rx*cos(t),y,b-V+rz*sin(t)) for t in angles]

    base = ring(2.78,3.1,rim)
    foot = [(x,height(x+U,z+V)-Y-.09,z) for x,y,z in base]
    mid = ring(1.99,2.19,rim+.20)
    top = ring(1.34,1.43,rim+.41)
    footprint(coll, a,b,2.78,3.1,rim,sides)
    footprint(coll, a,b,1.99,2.19,rim+.20,sides)

    def band(low, high, key, flat=False):
        for i in range(sides):
            n = UP if flat else (cos(angles[i]),0,sin(angles[i]))
            walk.panel([low[i],low[i+1],high[i+1],high[i]],n,key,lit='off')
    band(foot, base, 'iron')
    band(base, ring(1.99,2.19,rim), 'basalt', True)
    band(ring(1.99,2.19,rim), mid, 'iron')
    band(mid, ring(1.34,1.43,rim+.20), 'basalt', True)
    band(ring(1.34,1.43,rim+.20), top, 'iron')
    for i in range(1,sides-1):
        walk.panel([top[0],top[i],top[i+1]],UP,'slate',lit='off')

    # Gloss without a second material or a reflection pass. A rendered
    # vertical strip in the stone atlas wraps in azimuth around the piece.
    # Tilt both the axis and analytical normals for the original silhouette.
    cx, cy, cz = a-U, rim+2.07, b-V
    tilt = .42
    c,s = cos(tilt),sin(tilt)

    slices, levels = 16, 10
    def point_at(i,j):
        lng,lat = 2*pi*i/slices,(j/levels-.5)*pi
        nx,ny,nz = cos(lng)*cos(lat), sin(lat), sin(lng)*cos(lat)
        x,y,z = nx*1.61,ny*1.89,nz*1.57
        return (cx+c*x+s*y,cy-s*x+c*y,cz+z), (i/slices,j/levels)
    for i in range(slices):
        for j in range(levels):
            corners = [(i,j), (i+1,j), (i+1,j+1), (i,j+1)]
            if j == 0:
                corners.pop(0)
            if j == levels-1:
                corners.pop()
            points, tex = zip(*(point_at(*q) for q in corners))
            start = len(walk.verts)
            walk.panel(points,Vector(points[1])-Vector((cx,cy,cz)),'silver',list(tex),'dusk')
            for idx in range(start,len(walk.verts)):
                xx, zz, yy = walk.verts[idx]
                x,y,z = xx-cx, yy-cy, -zz-cz
                dx,dy = (c*x-s*y)/1.61**2,(s*x+c*y)/1.89**2
                curved_normals[idx] = Vector((c*dx+s*dy,-z/1.57**2,c*dy-s*dx)).normalized()
    peak = cy+hypot(1.61*s,1.89*c)
    footprint(coll,a,b,1.63,1.57,peak,sides)

    for i,(u,v,h) in enumerate(POSTS):
        x,z = u-U,v-V
        low = height(u,v)-Y-.08
        high = low+h
        half = .105 if i%3 else .148
        corners = [(x-half,z-half),(x+half,z-half),(x+half,z+half),(x-half,z+half)]
        for j,(l,t) in enumerate(corners):
            r,b = corners[j-1]
            walk.panel([(r,low,b),(l,low,t),(l,high,t),(r,high,b)],
                       (t-b,0,r-l),'rib'+str(j%2),lit='steel-lit')
        walk.panel([(u,high,v) for u,v in corners],UP,'rim',lit='off')
        footprint(coll,u,v,half,half,high)


def terrace(coll):
    # The retail bays beneath the upper walk have a full-height opening
    # and a folded light-grey fascia in the 2025 view towards Glass Tower.
    # Keep the original three crossings and stay within the stone footprint.
    for lo,hi in RIM:
        back,front = 13.62,15.34
        base = [height(u,v)-Y for u in (back,front) for v in (lo,(lo+hi)/2,hi)]
        cap = max(base)+4.08
        low = min(base)-.12
        x,t = back-U,front-U
        a,b = lo-V,hi-V
        glass,soffit = t-.48,cap-.57
        walk.panel([(x,cap,a),(x,cap,b),(t-.115,cap,b),(t-.115,cap,a)],UP,'ivory',lit='coping')
        walk.panel([(x,low,a),(x,low,b),(x,cap,b),(x,cap,a)],(-1,0,0),'slate',lit='off')

        def face(u,y,h,l,r,key,light='off'):
            walk.panel([(u,y,l),(u,y,r),(u,h,r),(u,h,l)],(1,0,0),key,lit=light)

        def side(left,right,z,y,h,n,key,light='off'):
            walk.panel([(left,y,z),(right,y,z),(right,h,z),(left,h,z)],(0,0,n),key,lit=light)

        # The underside picks up a narrow warm highlight. The dark joint
        # above it separates the pale cap from the glass in daylight.
        walk.panel([(glass,soffit,a),(glass,soffit,b),(t,soffit,b),(t,soffit,a)],
                   (0,-1,0),'concrete',lit='soft')
        # A shallow roll at the lip catches the sky. The joints in
        # the folded cladding continue vertically over the setback.
        for u0,u1,h0,h1 in [(t,t,soffit,cap-.23),(t,t-.115,cap-.23,cap)]:
            walk.panel([(u0,h0,a),(u0,h0,b),(u1,h1,b),(u1,h1,a)],(1,0,0),
                       'eave',[(0,0),(0,1),(1,1),(1,0)],'steel-lit')
        for z,n in [(a,-1),(b,1)]:
            walk.panel([(x,low,z),(t,low,z),(t,cap-.23,z),(t-.115,cap,z),(x,cap,z)],
                       (0,0,n),'concrete',[(0,0),(1,0),(1,.94),(.94,1),(0,1)],'off')
            edge = z-n*.155
            face(t,low,soffit,min(z,edge),max(z,edge),'rim','steel-lit')
            side(glass,t,edge,low,soffit,-n,'slate','soft')

        # Project the glass beyond the local ground cut. Every bay keeps
        # its transom height when the terrain rises along the storefront.
        left,right = lanterns(a,b)
        for i,(l,r) in enumerate([(a+.155,left-.81),(left+.81,right-.81),(right+.81,b-.155)]):
            uv = [(0,0),(1,0),(1,1),(0,1)]
            if i%2:
                uv = [(1-u,v) for u,v in uv]
            walk.panel([(glass,low,l),(glass,low,r),(glass,soffit,r),(glass,soffit,l)],
                       (1,0,0),'bay',uv,'bay-lit')
            # Physical profiles sharpen the two uprights and transom at
            # walking distance. The lit shelves stay behind the frames.
            for j in (8.5,20.5):
                f = (j-1)/27
                z = l+(r-l)*(1-f if i%2 else f)
                face(glass+.017,low,soffit,z-.032,z+.032,'iron')
            y = low+(soffit-low)*.695
            face(glass+.019,y-.045,y+.045,l,r,'iron')
            if i==1:
                face(glass+.024,y-.051,y-.032,l,r,'rim','steel-lit')
        for j,centre in enumerate(lanterns(a,b)):
            # One image turns the two sides of each illuminated pier,
            # so its light remains visible when looking along the walk.
            l,r = centre-.81,centre+.81
            # The dark trapezoid above each pier interrupts the pale
            # rolled fascia, as seen from the lower walk in daylight.
            walk.panel([(t+.012,soffit,l),(t+.012,soffit,r),
                        (t+.012,soffit+.329,r-.148),(t+.012,soffit+.329,l+.148)],
                       (1,0,0),'baffle',lit='off')
            outline = [(glass,l,0),(t-.05,l,.174),(t-.05,r,.826),(glass,r,1)]
            for k,normal in enumerate([(0,0,-1),(1,0,0),(0,0,1)]):
                left,right = outline[k:k+2]
                corners,uv = [],[]
                for (u,z,f),h,v in [(left,low,0),(right,low,0),(right,soffit,1),(left,soffit,1)]:
                    corners.append((u,h,z))
                    uv.append((1-f if j else f,v))
                walk.panel(corners,normal,'whiteglass',uv,'litglass')
        footprint(coll,(front+back)/2,(lo+hi)/2,(front-back)/2,(hi-lo)/2,cap)


def lanterns(a,b):
    return (a*.75+b*.25,a*.25+b*.75)


def marker(coll):
    # Pale oval landmark in the foreground of the 3rd and 7th crossing
    # photos. Offset a little towards the plaza for the station's sidewalk.
    u,v = MARK
    rx,rz = 2.71,2.44
    n = 12
    t = [i*2*pi/n for i in range(n+1)]
    plate = max(height(u+rx*cos(q),v+rz*sin(q)) for q in t)-Y+.16
    def loop(a,b,h,tilt=0):
        return [(u-U+a*cos(q),plate+h+tilt*(.39*cos(q)-.92*sin(q)),v-V+b*sin(q)) for q in t]
    def tier(p,q,key,flat=False,smooth=False):
        for i in range(n):
            normal = UP if flat else (cos(t[i]),0,sin(t[i]))
            k = len(walk.verts)
            points = [p[i],p[i+1],q[i+1],q[i]]
            if smooth:
                uv = [((x+U-u)*.235+.5,(h-plate)/14.8) for x,h,z in points]
                walk.panel(points,normal,key,lit='uplight',uv2=uv)
            else:
                walk.panel(points,normal,key,lit='off')
            if smooth:
                for j in range(k,k+4):
                    x,z,h = walk.verts[j]
                    profile = .3*(h-plate)/12-.135
                    curved_normals[j] = Vector((x+U-u,z-V+v,profile)).normalized()
    out = loop(rx,rz,0)
    tier([(x,height(x+U,z+V)-Y-.08,z) for x,_,z in out],out,'iron')
    tier(out,loop(2.25,2.05,0),'slate',True)
    tier(loop(2.25,2.05,0),loop(1.37,1.23,.26),'rim')
    profile = [loop(1.37,1.23,.26),loop(1.96,1.8,3.82),loop(2.08,1.9,8.33),
               loop(1.81,1.66,11.64,1.04),loop(1.49,1.36,13.19,1.54)]
    for p,q in zip(profile,profile[1:]):
        tier(p,q,'ivory',smooth=True)
    top = profile[-1]
    for j in range(1,n-1):
        walk.panel([top[0],top[j],top[j+1]],UP,'iron',lit='off')
    # A slim tubular arc rises through the inclined top disc.
    last = None
    for i in range(12):
        q = (i/11-.5)*pi*1.24
        l,h = 1.50*sin(q),2.66*cos(q)
        a = []
        for j in range(3):
            angle = 2*pi*j/3
            off = .106*cos(angle)
            depth = .106*sin(angle)
            x = l+off*sin(q)
            y = h+off*cos(q)
            a.append((u-U+.78*x+.625*depth,plate+13.19+y+.90*x,v-V-.625*x+.78*depth))
        if last:
            for j in range(3):
                walk.panel([last[j-1],last[j],a[j],a[j-1]],
                           Vector(a[j])+Vector(a[j-1])-Vector(a[(j+1)%3])*2,'slate',lit='off')
        last=a
    footprint(coll,u,v,rx,rz,plate,n)
    footprint(coll,u,v,2.07,1.9,plate+13.19,n)


def paint_plaza(im, put):
    # The upper atlas shares one image across ordinary paving, the oval
    # inlay, the court, chrome reflections and recessed light. Leave a
    # gutter at every edge so distant mip levels retain the same colours.
    rng = random.Random(674)
    pixels = im.load()
    put('pavers',6,6,112,120)
    tint = [[rng.choice((-6,-3,-1,0,1,3,6)) for i in range(16)] for j in range(24)]
    for y in range(132):
        for x in range(124):
            a,b = (x-6)%112,(y-6)%120
            k = 160+tint[b//5][a//7]+rng.choice((-4,-1,0,2,4))
            if a%28 == 0 or b%30 == 0:
                k -= 22
            elif a%7 == 0 or b%5 == 0:
                k -= 11
            elif a%7 == 1 or b%5 == 1:
                k += 4
            pixels[x,y] = (k,k+1,k+3)

    # Carry the actual 12 m pavement grid through the two nonrepeating
    # inlays. Their borders meet a tile joint, including after the quarter
    # turn on the lower promenade. The repeats extend into the mip gutters.
    block = im.crop((6,6,118,126))
    def paving_sheet(cols,rows):
        sheet = Image.new('RGB',(112*cols,120*rows))
        for y in range(rows):
            for x in range(cols):
                sheet.paste(block,(112*x,120*y))
        return sheet
    def lay(sheet,x,y,w,h):
        patch = sheet.resize((w,h),Image.Resampling.LANCZOS)
        im.paste(patch,(x,y))
        for i in (1,2,3):
            im.paste(patch.crop((w-i,0,w-i+1,h)),(x-i,y))
            im.paste(patch.crop((i-1,0,i,h)),(x+w+i-1,y))
        for j in (1,2):
            im.paste(im.crop((x-3,y+h-j,x+w+3,y+h-j+1)),(x-3,y-j))
            im.paste(im.crop((x-3,y+j-1,x+w+3,y+j)),(x-3,y+h+j-1))

    # Meridians, transverse courses, interrupted bronze arc and four short
    # stone crossings. Draw the joints above display resolution and filter.
    put('oval',128,6,124,132)
    scale = 4
    layer = paving_sheet(3,3).resize((124*scale,132*scale),Image.Resampling.BICUBIC)
    d = ImageDraw.Draw(layer)
    a,b = OVAL
    def uv(u,v):
        return (u-12)*(124*scale/36),(v-84)*(132*scale/36)
    def rect(x,z,r,h,colour):
        d.rectangle([uv(x-r,z-h),uv(x+r,z+h)],colour)
    def oval(rx,rz,colour):
        d.ellipse([uv(a-rx,b-rz),uv(a+rx,b+rz)],colour)
    for dx,dz,key in [(16.02,12.97,'#5d6063'), (15.78,12.72,'#ab8f75'),
                      (14.48,11.38,'#595558'), (14.31,11.21,'#c5c6c3'),
                      (13.81,10.71,'#73777a'), (13.49,10.39,'#b9bcbd')]:
        oval(dx,dz,key)
    for j in range(92):
        t = 2*pi*j/92
        d.line([uv(a+14.5*cos(t),b+11.4*sin(t)),uv(a+15.74*cos(t),b+12.7*sin(t))],
               '#7d675d',2 if j%4==0 else 1)
    for j in range(-7,8):
        path = [uv(a+13.45*j/8*cos(t),b+10.36*sin(t))
                for t in (pi*(i/80-.5) for i in range(81))]
        d.line(path,'#676d72',1)
    for j in range(-6,7):
        d1 = j/7
        hw = 13.46*sqrt(1-d1*d1)
        d.line([uv(a-hw,b+10.38*d1),uv(a+hw,b+10.38*d1)],'#888d90',1)
    for sign in (-1,1):
        for dx,dz,h in [(0,12.38,True),(15.4,0,False)]:
            x,z = a+sign*dx,b+sign*dz
            for w,c in [(1.07,'#454b51'),(.9,'#adb0ae'),(.77,'#777e83')]:
                rx,rz = (w,1.43) if h else (1.43,w)
                rect(x,z,rx,rz,c)
    lay(layer,128,6,124,132)

    # Lay a course every 3 m across the existing 12 m grid. Keep separate
    # strips for the blue inlay and the outer walk so that foot-level views
    # sample denser stonework. The night UVs remain continuous along the row.
    court = paving_sheet(2,1).transpose(Image.Transpose.TRANSPOSE).crop((0,0,30,224))
    cells = court.load()
    for row,end,rgb in [(33,36,(70,113,138)),(36,49,(82,124,145)),
                        (49,59,(66,120,151)),(59,62,(73,126,157))]:
        for y in range(row,end):
            for x in range(court.width):
                joint = round((cells[x,y][0]-160)*1.34)
                cells[x,y] = tuple(q+joint for q in rgb)
    # The joint between the broad stone flags continues through
    # the coloured line. Leave the outer field on its existing pitch.
    for y in range(3,110):
        for x in range(court.width):
            a = cells[x,y]
            q = .82 if x%5==0 or y%7==0 else 1.05 if x%5==1 or y%7==1 else 1
            cells[x,y] = tuple(round(k*q) for k in a)
    d = ImageDraw.Draw(court)
    for j in (12,17,22,74,82,15,19):
        y = round((j+.5)*224/86)
        d.rectangle((0,y-1,court.width-1,y+1),'#c1c2be' if j in (15,19) else '#575a5f')
    for i,(name,x,w) in enumerate([('court',128,84),('outer',220,32)]):
        put(name,x,150,w,86)
        course = court.crop((0,i*112,30,(i+1)*112)).resize((w//4,86),Image.Resampling.LANCZOS)
        patch = Image.new('RGB',(w,86))
        for j in range(4):
            patch.paste(course,(j*w//4,0))
        lay(patch,x,150,w,86)

    # A compact reflection study in the same colour and glow UVs. Warm
    # pinpoints sit beneath the skyline in the dusk strip.
    for i,key in enumerate(('silver','dusk')):
        y0 = 137+i*43
        put(key,6,y0,112,37,1)
        for x in range(112):
            t = 2*pi*x/111
            line = 18+4*sin(t+1.2)+1.5*cos(4*t)
            tower = int(line-2-rng.randrange(2,5)-8*max(0,cos(t*9))**18)
            for j in range(37):
                glint = 184*max(0,cos(4*t+.042*j))**84+71*max(0,cos(t*9-.019*j))**42
                sky = (j/37)**.8
                col = (95+119*sky,125+95*sky,157+91*sky)
                if tower <= j < line:
                    k = 83+96*max(0,cos(t*15+j*.1))**3
                    col = (k,k+16,k+31)
                if j >= line:
                    k = 88+98*exp(-(j-line)/6.1)+21*cos(t*4+j*.1)
                    col = (k+11,k+10,k+6)
                if i:
                    lamp = (190 if j-line<1.7 and j>=line and x%7 in (1,2) else 20)
                    col = tuple(k*.235+lamp*f for k,f in zip(col,(1,.8,.49)))
                    glint *= .52
                pixels[x+6,y0+j] = tuple(min(255,max(0,round(k+glint))) for k in col)
    d = ImageDraw.Draw(im)
    for x,key,col in [(171,'basalt','#8c9294')]:
        d.rectangle((x,238,x+12,248),fill=col)
        put(key,x+6,243,0,0)
    put('garden-glow',201,392,0,62)
    for j in range(84):
        value = round(13+18*max(0,cos(j*.46))**18)
        d.line((197,384+j,203,384+j),(value+5,value,value-4))
    put('ivory',146,239,18,9,1)
    d.rectangle((145,237,165,249),fill='#cdccc4')
    for j in (240,243,246):
        d.line((146,j,164,j),'#bebdb7')
    d.line((147,237,147,249),'#c3c2bc')
    put('uplight',136,238,9,11,1)
    for k in range(9):
        for j in range(11):
            value = 48 + 78*exp(-((k-5)/2.7)**2)*(j/10)**1.4
            pixels[136+k,238+j] = (round(1.06*value),round(value),round(value*.95))
    put('steel-lit',125,143,0,0)
    d.rectangle((121,140,130,146),'#414857')
    # Fine edge of the pale block walk in front of the northbound entrance.
    put('channel',192,240,58,7)
    for j,k in enumerate([111,180,185,173,123,74,96,132,169,147]):
        d.line((189,238+j,253,238+j),(k,k+2,k+5))
    for i in range(0,58,6):
        d.line((192+i,239,192+i,242),'#888b8a')
        d.point((192+i,244),'#afa690')
    # Steel tree surrounds are almost flush with the paving. The base
    # stays dark and the thin radial grate catches only the ambient spill.
    put('grate',70,221,22,22,1)
    d.rectangle((69,220,93,244),'#a8a6a0')
    d.rectangle((72,223,89,240),'#575c5a')
    d.rectangle((73,224,88,239),'#414442')
    for i in range(20):
        a = i*pi/10
        d.line((80,231,80+7.5*cos(a),231+7.5*sin(a)),'#696e71')
    d.ellipse((76,227,85,236),outline='#777976')
    d.ellipse((78,229,83,234),fill='#343633')
    # Set the ceiling lights and the pale shelving behind blue reflections,
    # with a narrow return and a transom. Use the same mullions in both UVs.
    for x,key in [(5,'bay'),(37,'bay-lit')]:
        put(key,x,223,29,20,1)
        night = key=='bay-lit'
        for j in range(20):
            for k in range(29):
                if night:
                    value = ((229,178,120) if j<10 else (101,69,52))
                    if k<9:
                        value = (79,132,161)
                    if j in (4,5,11):
                        value = (255,242,202) if k>=9 else (190,231,250)
                    if j in (7,8,12) and k%5<3:
                        value = (197,135,95)
                else:
                    value = (82,122,144) if k<9 else (77,91,103)
                    if 16 < k+j*.9 < 22 or 12 < k+j*.9 < 14:
                        value = (173,198,207)
                    if j in (4,11,13):
                        value = (202,194,170)
                    if j in (2,3) and k%5<2:
                        value = (212,228,233)
                    if j in (9,10,12) and k%4 in (2,3):
                        value = (144,97,61) if k%3 else (198,161,87)
                if k in (0,1,8,20,27,28) or j in (0,1,6,16,17):
                    value = (12,16,23) if night else (34,47,56)
                if j>17:
                    value = (54,35,24) if night else (107,104,100)
                if 17>j>=12 and k in (12,13,14,23,24):
                    value = (78,50,32) if night else (69,88,88)
                pixels[x+k,223+j] = value
    # The narrow joint map is packed on its side.
    put('eave',121,151,3,28)
    for j in range(147,183):
        k = 171 if j%3==1 else 222 if j%3==2 else 205
        d.line((120,j,124,j),(k,k+2,k+4))
    put('coping',122,186,0,25)
    for y in range(183,215):
        k = round(48+102*min(1,max(0,(211-y)/25))**2)
        d.line((120,y,124,y),(k,k+5,k+9))
    put('baffle',176,239,10,8,1)
    d.rectangle((174,237,187,249),fill='#15191f')
    for x in range(175,187):
        k = 42 if x%4==2 else 28
        d.line((x,238,x,246),(k,k+6,k+8))
    d.line((175,245,186,245),'#080b14')
    for j,key in enumerate(('rib0','rib1')):
        x = 95+14*j
        put(key,x,223,12,20,1)
        for k in range(12):
            value = [69,105,155,204,223,185,146,123,91,76,64,52][k]-j*21
            d.line([(x+k,223),(x+k,242)],(value,value+5,value+9))


def dimmer(k):
    # sRGB swatches encode linear radiance in the emissive texture.
    def dim(c):
        v = c/255
        power = (v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4)/k
        srgb = 12.92*power if power <= .0031308 else 1.055*power**(1/2.4)-.055
        return round(255*srgb)
    return [dim(i) for i in range(256)]


def atlas():
    im = Image.new('RGB',(256,512),'#07090c')
    rng = random.Random(2412)
    def put(key,x,y,w,h,pad=0):
        UV[key] = ((x+pad)*SIZE/256,(y+pad)*SIZE/512,(w-2*pad)*SIZE/256,(h-2*pad)*SIZE/512)

    paint_plaza(im, put)
    pixels = im.load()

    # A second UV in the same image gives local pools of light that never
    # repeat with the paving. Positions are shared with the physical objects.
    put('pools',5,252,129,252)
    normal = dimmer(EXPOSURE)
    lamps = [v for a,b in RIM for v in lanterns(a,b)]
    for y in range(252):
        for x in range(129):
            u,v = 8+(x+.5)*74/129, -36+(y+.5)*164/252
            def tint(x,z,w,h):
                return exp(-((u-x)/w)**2-((v-z)/h)**2)
            light = (.68*tint(24,31,6.8,5.4)+.62*tint(37,9,6.8,9)+.55*tint(38,-15,5.2,8.1)+
                     .66*tint(59,-20,12.1,10.8)+sum(.56*tint(a,b,3.9,7.7) for a,b in [(66.88,18.11),(67.51,45.16)]))
            pool = sum(tint(a+3.55,b,6.7,8.4) for a,b in WALLS)
            panel = .49*tint(40,18,10.6,23)+.29*tint(29,33,10.2,9)
            # Keep a dimmer interval between the broad shop spill and
            # individual frosted returns. The cool line follows the blue
            # paving, with a warmer, softer fringe towards the outer walk.
            lobby = sum(tint(17.7,(a+b)*.5,7.5,(b-a)*.61) for a,b in RIM)
            beam = sum(tint(16.9,h,4.1,.87+.085*abs(u-16)) for h in lamps)
            track = exp(-((u-17.1)/1.48)**2)*lobby
            panel += .25*lobby+.39*beam+.24*track+.18*tint(25,58,6.2,21)
            pool += .68*lobby+.35*beam+.07*track+.46*tint(29.8,99,12.5,10.7)
            light += .24*lobby+.12*beam
            panel += .32*tint(29.8,106,16.7,6.5)
            light += .52*tint(21.15,121,4.9,4.9)+.18*tint(17.2,98,6.2,15)+.24*tint(68,72,5.2,7.5)
            # Mixed spill from the open arcade and the screen. Only a dim
            # tint reaches the tree surround nearest the subway entrance.
            pool += .33*tint(32,79,19,27)+.21*tint(57,93,20,20)
            panel += .21*tint(30,104,18,13)+.17*tint(51,53,15,26)
            light += .39*tint(21,120,6.5,6.5)+.16*tint(35,100,9,11)
            rgb = [min(255,round(2+light*a+panel*b+pool*c)) for a,b,c in [
                (150,36,136),(108,62,126),(54,96,138)]]
            # Keep the cool blue inlay legible through the softer
            # reflected light between the nearest pairs of piers.
            edge = min(1,.66*lobby+.46*beam)
            tintBlue = exp(-((u-17.05)/1.32)**2)*min(1,lobby)
            rgb = [round(k*(1-tintBlue*f)) for k,f in zip(rgb,(.27,.08,0))]
            pixels[x+5,y+252] = tuple(round(normal[k]+edge*(k-normal[k])) for k in rgb)

    # Original companion art for the two much smaller avenue-facing screens.
    # A pair of successive river bends carries the same warm and blue tones.
    d = ImageDraw.Draw(im)
    for i in range(2):
        x,y = 146,251+i*43
        put('river'+str(i),x,y,104,34,1)
        scale=5
        pane=Image.new('RGB',(104*scale,34*scale))
        paint=ImageDraw.Draw(pane)
        for a in range(104):
            for b in range(34):
                k = exp(-9*(a/103-.62+.29*i)**2)
                t = b/33
                color=(round(25+194*k*t),round(93+65*k+49*t),round(157+33*k+57*t))
                paint.rectangle((scale*a,scale*b,scale*(a+1),scale*(b+1)),fill=color)
        cx = 64 if not i else 34
        paint.ellipse(tuple(v*scale for v in (cx-8,7,cx+8,23)),fill='#fff0bb')
        for j,rgb in enumerate(['#8ecee0','#589caf','#236d8a','#173858']):
            p = [(a,scale*(17+4*j+4*sin(a*.078/scale+1.6*i+j)+1.4*cos(a*.29/scale+j)))
                 for a in range(104*scale)]
            paint.polygon(p+[(104*scale,34*scale),(0,34*scale)],rgb)
            if j in (1,2):
                paint.line(p,'#fee7ad' if j==2 else '#c3e8ff',3)
        im.paste(pane.resize((104,34),Image.Resampling.LANCZOS),(x,y))
    put('ventcap',146,336,104,38,1)
    put('grille',155,345,86,20,1)
    d.rectangle((146,336,249,373),fill='#d3d2c9')
    for k in range(156,245,10):
        d.line((k,337,k,372),'#71787d')
    d.rectangle((154,344,241,365),fill='#1c2329')
    for k in range(156,240,3):
        d.line((k,345,k,364),'#50565a')
    for k in range(348,365,7):
        d.line((155,k,240,k),'#868a8b')
    for col in (156,239):
        d.line((col,345,col,364),'#777e88')
    for key,x in [('ivy',145),('ivy-light',204)]:
        put(key,x,384,44,84,1)
        for a in range(44):
            for b in range(84):
                edge = min(a,43-a,b,83-b)
                if key=='ivy':
                    base = rng.choice([(61,87,53),(46,67,51),(87,101,53),(42,74,37),(97,114,75)])
                    col = base if edge>=2 else (104,107,101)
                elif edge < 2:
                    col = (33,25,16)
                else:
                    col = rng.choice([(37,23,7),(89,54,11),(108,71,19),(75,51,17),(178,116,42)])
                    if rng.random()<.112:
                        col = (255,213,127)
                pixels[x+a,384+b] = col
    for i,(key,rgb) in enumerate([
        ('concrete','#bebbb2'),('slate','#737881'),('iron','#22272f'),
        ('edge','#72716c'),('rim','#d3d2c9'),('off','#000000')]):
        x = 145+i*10
        put(key,x+5,492,0,0)
        d.rectangle((x,477,x+9,511),fill=rgb)
    # Original ribbons of light on the freestanding returns, with a
    # pale upper reflector. The central arc continues over both reveals.
    for i,key in enumerate(('whiteglass','litglass')):
        start = 206+i*25
        put(key,start,476,24,35,2)
        for x in range(24):
            t = (x-2)/19
            for y in range(35):
                v = (y-2)/30
                shoulder = .69 if t<.15 or t>.85 else 1
                edge = max(0,min(1,(v-.07)*3.85))
                pearl = (235,244,253)
                deep = (12,19,48) if i else (21,43,84)
                color = [a+(b-a)*edge for a,b in zip(pearl,deep)]
                # Curved luminous silk across a blue panel. The two
                # ends are shaded to describe the turn at the corner.
                for j,tone in enumerate([(52,140,218),(130,83,187),(237,156,120),(203,236,252)]):
                    arc = .52+.084*j+.14*sin(3.9*t+j*.72+.78)
                    f = exp(-((v-arc)/(.075 if j<3 else .038))**2)
                    color = [max(a,f*b) for a,b in zip(color,tone)]
                gain = shoulder*(.96 if i else .91)
                halo = exp(-((t-.49)/.26)**2-((v-.16)/.135)**2)
                color = [min(255,a+halo*b) for a,b in zip(color,(132,116,91))]
                if v>.896:
                    color = [18,24,39]
                pixels[start+x,476+y] = tuple(round(k*gain) for k in color)
    put('soft',140,493,0,0)
    d.rectangle((136,486,144,504),fill='#916643')
    # Retain the original glow on the sculpture, planting and marker.
    for key,pad in [('dusk',1),('steel-lit',3),('garden-glow',3),('ivy-light',1),
                    ('uplight',1),('soft',4),('bay-lit',1)]:
        x,y,w,h = UV[key]
        box = (round(x*256/SIZE)-pad,round(y*512/SIZE)-pad,
               round((x+w)*256/SIZE)+pad,round((y+h)*512/SIZE)+pad)
        lut = dimmer(2.1) if key=='bay-lit' else normal
        im.paste(im.crop(box).point(lut*3),box)
    return im


def decorate(surface_verts):
    # Preserve the source game's smooth terrain normal through tile seams.
    obj = bpy.data.objects[walk.name]
    m = obj.data
    mat = m.materials[0]
    mat['receiveShadow'] = True
    # Baking contact into diffuse colour also works with mobile shadows off.
    shade = m.color_attributes.new(name='Contact',type='BYTE_COLOR',domain='POINT')
    for i, vertex in enumerate(m.vertices):
        x,z,h = vertex.co
        u,v = x+U,V-z
        if i<surface_verts:
            east = max(0,u-(38 if v<.7 else 35.1))
            entry = hypot(east,max(0,v-30.3))
            gain = 1-.34*exp(-entry/2.8)
            for a,b in WALLS:
                du,dv = u-a,v-b
                dx,dz = max(0,abs(du-.021*dv)-2.94),max(0,abs(dv+.021*du)-6)
                gain *= 1-.48*exp(-hypot(dx,dz)/1.82)
            gain *= 1-.54*exp(-((u-21.1)/3.5)**2-((v-121.25)/3.5)**2)
            gain *= 1-.43*exp(-((u-28.6)/4.7)**2-((v-98.75)/4.15)**2)
            for z0, z1 in RIM:
                gain *= 1-.39*exp(-hypot(u-14.9,max(0,z0-v,v-z1))/1.88)
            for x0,z0 in ROOTS:
                gain *= 1-.28*exp(-((u-x0)**2+(v-z0)**2)/2.7)
            edge = min(ROAD[0]+ROAD[1]*v-u, DIAG-v-u)
            gain *= 1-.34*exp(-max(0,edge)/.64)
        else:
            gain = .63+.37*min(1,max(0,(h+Y-height(u,v))/1.75))
        shade.data[i].color = (gain,gain,gain,1)
    normals = [None]*len(m.vertices)
    for face in m.polygons:
        for idx in face.vertices:
            normals[idx] = face.normal.copy()
    for i in range(surface_verts):
        x,z,_ = m.vertices[i].co
        u,v = x+U,V-z
        gu = (height(u+5,v)-height(u-5,v))/10
        gv = (height(u,v+5)-height(u,v-5))/10
        normals[i] = Vector((-gu,gv,1)).normalized()
    for i, normal in curved_normals.items():
        normals[i] = normal
    m.shade_smooth()
    m.normals_split_custom_set_from_vertices(normals)


def metadata(coll):
    a,b = min(k[0] for k in BANDS),max(k[1] for k in BANDS)
    x,z = ROAD
    k = (DIAG-x)/(1+z)
    line = [(x+a*z,a),(x+k*z,k),(DIAG-b,b)]
    for low,high,left in reversed(BANDS):
        line += [(left,high),(left,low)]
    plat = [dict(d=d,pts=[offset(*p) for p in poly]) for poly,d in [(line,PAVERS),*((bed,GRASS) for bed in beds),
                                                            *((grate,GRATE) for grate in grates)]]
    return dict(anchor=[round(t,6) for t in xz(U,V)],dem=round(Y,5),h=round(max(t[2] for t in walk.verts),3),
                coll=coll,plat=plat)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        png = Path(temp)/'plaza.png'
        atlas().save(png)
        surface_verts = surface()
        coll = housings()
        sculpture(coll)
        terrace(coll)
        marker(coll)
        walk.build(bpy.data.images.load(str(png)))
        decorate(surface_verts)
        raw = Path(temp)/'plaza.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,export_extras=True,
                                  export_vertex_color='ACTIVE',
                                  export_animations=False, export_cameras=False,export_lights=False)
        subprocess.run(['node','node_modules/gltfpack/cli.js','-i',raw,'-o',out,'-ke','-km',
                        '-vp','16','-vt','14','-vn','8'],check=True)
    print('Plaza placement',json.dumps(metadata(coll),separators=(',',':')))


if __name__ == '__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/samseong-plaza.glb')
