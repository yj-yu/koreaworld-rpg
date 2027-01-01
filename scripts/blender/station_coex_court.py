"""Bongeunsa-ro approach to COEX. See station_coex_court.md for the survey.

The stonework follows the existing two-triangle terrain cells, including
the tile edge west of the entrance. All coordinates use the north hall's
axes, in metres. The independent near mesh has its own, closer centre.
"""
import json
from math import cos, sin, pi, hypot, exp, floor, ceil, atan2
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
from station_coex import Layer, UV, SIZE

X, Z = 7128.3418312, 5984.4585423
C, S = cos(.382), sin(.382)
U, V = -25, -108
PAVE, BED = .045, .172
UP = (0, 1, 0)
court = Layer('COEX gardens and forecourt', .62, .055, 1.23)
platforms, crowns, roots, beds = [], {}, [], []
rng = random.Random(20191215)


def xz(u, v):
    return X+C*u+S*v, Z-S*u+C*v


def local(x, z):
    return C*(x-X)-S*(z-Z), S*(x-X)+C*(z-Z)


def offset(u, v):
    x, z = xz(u-U, v-V)
    # Platform and tree positions are measured in world axes.
    return [round(x-X, 3), round(z-Z, 3)]


def terrain(k):
    b = Path('public/chunks/height_%d_5.bin' % k).read_bytes()
    assert struct.unpack_from('<4sHhhHHH', b) == (b'HDEM', 1, k, 5, 10, 105, 2)
    n = 105*105
    return struct.unpack_from('<%dh' % n, b, 16), b[16+2*n:]


tiles = {k: terrain(k) for k in [6, 7]}


def node(x, z):
    tx = x//1000
    dem, cover = tiles[tx]
    i = (x-1000*tx)//10+2 + ((z-5000)//10+2)*105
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


Y = height(U, V)


def raised(u, v, d):
    return (u-U, height(u, v)-Y+d, v-V)


def night(u, v):
    return (u+120)/200, (-v-45)/120


def plate(poly, d):
    platforms.append(dict(d=d, pts=[offset(*p) for p in poly]))


def edges(p):
    for i, q in enumerate(p):
        yield p[i-1], q


def clip(poly, line):
    """Retain A*u+B*v>=D. All floor cuts use the original terrain split."""
    a, b, d = line
    out = []
    for (x, z), (u, v) in edges(poly):
        p, q = a*x+b*z-d, a*u+b*v-d
        if (p >= 0) != (q >= 0):
            f = p/(p-q)
            out.append((x+f*(u-x), z+f*(v-z)))
        if q >= 0:
            out.append((u, v))
    return out


def panes(poly, repeat=None):
    # Clip to both grid axes, the diagonal and any material repeats.
    cuts = [(C, S, X, 10), (-S, C, Z, 10), (C-S, S+C, X+Z, 10)]
    if repeat:
        cuts += [(1, 0, 0, repeat[0]), (0, 1, 0, repeat[1])]
    parts = [poly]
    for a, b, o, w in cuts:
        result = []
        for area in parts:
            t = [a*u+b*v+o for u, v in area]
            low, high = floor((min(t)+1e-6)/w), floor((max(t)-1e-6)/w)
            if low >= high:
                result.append(area)
                continue
            for k in range(low, high):
                h = w*(k+1)-o
                left = clip(area, (-a, -b, -h))
                if len(left) >= 3:
                    result.append(left)
                area = clip(area, (a, b, h))
            if len(area) >= 3:
                result.append(area)
        parts = result
    yield from parts


def patch(poly, d=PAVE, tile='stone', repeat=(16, 12), paint=None, lit='lights', light=night):
    """A convex region on the walking grade with optional custom UVs."""
    # Grass can use the existing DEM's 10 metre cells without cutting
    # a second grid. Keep the rectangular paving aligned with the hall.
    lawn = tile=='lawn'
    for p in panes(poly, None if lawn else repeat):
        if lawn:
            x,z = xz(sum(x for x,z in p)/len(p),sum(z for x,z in p)/len(p))
            a,b = floor(x/10),floor(z/10)
            paint = lambda u,v: (xz(u,v)[0]/10-a, 1+b-xz(u,v)[1]/10)
        elif repeat:
            r, s = repeat
            a = floor(sum(x for x, z in p)/len(p)/r)
            b = floor(sum(z for x, z in p)/len(p)/s)
            paint = lambda x, z: (x/r-a, 1-(z/s-b))
        for i in range(2, len(p)):
            tri = p[0], p[i-1], p[i]
            (x,z), (u,v), (j,k) = tri
            if abs((u-x)*(k-z)-(v-z)*(j-x)) < .00015:
                continue
            court.panel([raised(*q, d) for q in tri], UP, tile,
                        [paint(*q) for q in tri], lit, [light(*q) for q in tri])


def joins(a, b):
    # A long vertical rim needs a vertex at each break in slope too.
    x, z = xz(*a)
    u, v = xz(*b)
    values = {0., 1.}
    for i, j in [(x, u), (z, v), (x+z, u+v)]:
        for k in range(floor(min(i, j)/10)+1, ceil(max(i, j)/10)):
            t = (10*k-i)/(j-i)
            if .00005 < t < .99995:
                values.add(t)
    points = [(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t) for t in sorted(values)]
    yield from zip(points, points[1:])


def rim(poly, hi=BED, key='kerb', glowing=False, closed=True):
    for a, b in (edges(poly) if closed else zip(poly, poly[1:])):
        for (x, z), (u, v) in joins(a, b):
            if hypot(x-u, z-v) < .001:
                continue
            q = [(x,z,-.03), (u,v,-.03), (u,v,hi), (x,z,hi)]
            t = min(1, hypot(x-u, z-v)/4)
            court.panel([raised(*p) for p in q], (v-z, 0, x-u), key,
                        [(0,0), (t,0), (t,1), (0,1)], 'stripe' if glowing else 'lights',
                        None if glowing else [night(i,j) for i,j,d in q])


def outline(x, z, ru, rv, n=14):
    return [(x+ru*cos(2*pi*i/n), z+rv*sin(2*pi*i/n)) for i in range(n)]


# Pines are supplied by the existing engine pool. Scale, placement and
# species are estimates. Reserve the open parts of both kerbside stops.
trees = [(-17.2,-106.45,5.3), (15.45,-105.83,5.6),
         (-3.38,-128.62,6.15), (5.06,-131.8,6.25),
         (-26.1,-126.2,7.45), (-32.8,-137.5,7.1), (-47.5,-130.9,6.25),
         (-65.1,-137.4,7.65), (-89.3,-146.2,7.1), (-102.5,-138.8,6.55),
         (29.2,-121.8,7.25), (42.9,-115.5,7.4),
         (-65.1,-100.2,5.95), (-68.9,-82,6.8), (-90.6,-74.7,6.35)]


def round_lane(rows):
    # Use short tangents on the turns, not across the entry piers. If a
    # rounding cut would approach the road, push it back into the apron.
    out = [rows[0]]
    for (u, v, _), (x,z,b), (a,h,_) in zip(rows,rows[1:],rows[2:]):
        a1, a2 = min(.22,2.1/hypot(u-x,v-z)), min(.22,2.1/hypot(a-x,h-z))
        p = x+a1*(u-x), z+a1*(v-z)
        q = x+a2*(a-x), z+a2*(h-z)
        gap = (p[1]+q[1])/2-z - ((p[0]+q[0])/2-x)*(h-v)/(a-u)
        if abs(gap)<.10:
            out.append((x,z,b))
            continue
        out.extend([(p[0],p[1],b), ((p[0]+2*x+q[0])/4,
                    (p[1]+2*z+q[1])/4+max(0,-gap*.38), b), (q[0],q[1],b)])
    return [*out,rows[-1]]


def band(rows, tile='stone', *, curve=False, back_edge=False):
    # The approach runs around the service lane, keeping its own paving
    # wholly outside the asphalt. Each section can turn independently.
    if curve:
        rows = round_lane(rows)
    for (x, a, b), (u, j, k) in zip(rows, rows[1:]):
        if u > x:
            patch([(x,a), (u,j), (u,k), (x,b)], tile=tile)
    front = [(x,a) for x,a,b in rows]
    back = [(x,b) for x,a,b in rows[::-1]]
    if len(set(z for x,z in back))==1:
        back = [back[0],back[-1]]
    plate(front+back, PAVE)
    rim(back if back_edge else front, PAVE, closed=False)


def paving():
    # Hotel and west side. The tall hotel corner and west wall remain clear.
    band([(-116.85,-122.16,-116.5), (-114.4,-122.49,-113.3), (-112.6,-122.71,-109.82),
          (-110.7,-122.89,-105.63), (-108.9,-122.54,-101.06), (-106.7,-122.12,-94.07),
          (-104.8,-121.74,-85.8), (-103.25,-121.44,-77.48), (-102.3,-121.27,-67.4),
          (-102.1,-121.24,-53.7), (-62,-113.49,-53.7),
          (-60.47,-113.2,-55.9)], 'warm')
    # A kerb curves around the five doors. The eastern pier projects 5.5 m.
    band([(-60.47,-113.2,-87.41), (-54.1,-112.16,-87.41), (-33.53,-109.68,-87.41),
          (-30.57,-106.41,-87.41), (-24.64,-99.49,-87.41), (-14.15,-95.30,-87.41),
          (-.56,-94.94,-87.41), (12.07,-95.46,-87.41), (19.54,-97.02,-87.41),
          (29.43,-104.98,-87.41), (39.16,-102.42,-87.41)], curve=True)
    band([(39.16,-102.42,-93.04), (45.1,-100.91,-93.04), (49.72,-99.03,-93.04)])
    band([(49.72,-99.03,-87.41), (54,-97.36,-87.41), (58.46,-95.18,-87.41)])
    band([(58.46,-95.18,-69.22), (60.84,-93.89,-69.22),
          (65.21,-90.32,-69.22), (68.07,-86.97,-71.32)], 'warm')
    # Street side. Leave the Bongeunsa-ro pavement and the diagonal path
    # to the underground car park free at their full mapped widths.
    band([(-120,-159.04,-129.35), (-111,-157.61,-130.07), (-54,-147.02,-118.84),
          (-31.65,-142.98,-116.25), (-18.73,-140.56,-116.75)], 'warm', back_edge=True)
    band([(-11.13,-139.31,-116.97), (-1.8,-137.68,-117.72),
          (10.64,-135.25,-116.91), (12.65,-134.16,-118.64)], back_edge=True)
    band([(20.89,-132.34,-114.78), (35,-130.42,-110.21),
          (44.12,-128.89,-107.93), (59.76,-118.73,-102.11), (63.4,-115.31,-100.15)], 'warm', back_edge=True)


def inset(poly, w):
    """Inset a convex plot for its horizontal granite nose."""
    for (a,b),(u,v) in list(edges(poly)):
        j,k = b-v,u-a
        poly = clip(poly, (j,k,j*u+k*v+w*hypot(j,k)))
    return poly


def planting(poly, edge=.23, trim=False):
    assert len(poly) >= 3
    inner = inset(poly, edge)
    assert len(inner) >= 3
    patch(poly, BED, 'coping', (20, 20))
    rim(poly, glowing=trim)
    beds.append(inner)
    patch(inner, BED+.014, 'lawn')
    plate(poly, BED)


def greens():
    # Keep paths into both bus stops, the eastern diagonal and the doors.
    planting([(-9.1,-134.5),(-7.2,-136.4),(6.6,-134.2),(8.1,-131.9),
              (7.8,-122.9),(5.9,-120.7),(-7.3,-120.2),(-9,-122.5)], trim=True)
    planting([(-52.8,-141.4),(-51.4,-143.65),(-22.9,-138.33),(-21.8,-136.2),
              (-21.5,-122.1),(-23.84,-120.25),(-48.1,-122.75),(-52.8,-125.3)])
    planting([(-71.4,-145.4),(-70.3,-147.24),(-62.43,-145.93),(-60.88,-143.2),
              (-60.52,-126.47),(-62.16,-124.92),(-70.72,-126.61),(-71.5,-128.37)])
    planting([(-114.3,-149.9),(-112.1,-154.1),(-82.55,-148.38),
              (-80.81,-146.22),(-80.25,-131.84),(-82.2,-129.39),(-110.84,-134.91)])
    planting([(23.7,-125.9),(25.32,-128.72),(42.99,-125.7),(55.69,-117.43),
              (56.61,-113.4),(55.35,-108.7),(52.87,-107.82),(24.55,-116.99)])
    # Base of the north hall, aligned to each solid end of the glass.
    planting([(-55.3,-105.85),(-51.92,-109.45),(-39.3,-107.99),(-34.54,-102.86),
              (-28.6,-93.95),(-28.6,-89.6),(-54.1,-89.6)])
    planting([(28.1,-99.28),(30.68,-101.49),(35.56,-100.46),(36.4,-98.85),
              (36.4,-89.68),(28.1,-89.68)])
    planting([(-69.83,-110.2),(-63.56,-109.48),(-62.17,-107.72),
              (-62.17,-92.11),(-63.55,-90.18),(-69.88,-90.18)])
    # The planted bank covers the steeper grade behind the turning circle.
    planting([(-75.23,-85.2),(-63.54,-85.2),(-62.2,-82.86),(-62.2,-59.8),
              (-75.23,-59.8),(-78.6,-64.4),(-78.6,-78.7)])
    planting([(-94.95,-82.2),(-93.22,-84.36),(-87.38,-84.1),(-83.66,-79.85),
              (-83.66,-62.11),(-87.1,-59.5),(-94.95,-59.5)])


def corner_cut(poly):
    # Weighted control points stay inside the surveyed lane envelope.
    return [(x+(u-x)*t,z+(v-z)*t) for (x,z),(u,v) in edges(poly) for t in (.2,.8)]


def island():
    # The narrow blue-green inset sits between two round planters.
    # Follow the grade of the site. The finish is opaque and traversable.
    poly = [(-22.81,-107.1),(-21.12,-109.08),(-2.27,-110.78),
            (6.33,-110.65),(14.42,-109.99),(19.22,-108.41),(20.37,-106.66),
            (17.42,-103.75),(11.17,-102.03),(-1.04,-101.62),
            (-12.99,-102.11),(-19.94,-104.35)]
    # Let the ends widen into two planted disks.
    poly = corner_cut(poly)
    patch(poly, BED, 'coping', (20, 20))
    rim(poly, key='blue-edge', glowing=True)
    plate(poly, BED)
    inset_glass = inset(poly, .5)
    inset_glass = clip(clip(inset_glass, (1, 0, -16.77)), (-1, 0, -15.1))
    glint = lambda u,v: ((u+16.8)/32, 1-(v+111)/10)
    patch(inset_glass, BED+.014, 'teal', None, glint, 'reflected', glint)
    for x, z, _ in trees[:2]:
        p = outline(x, z, 2.62, 2.42, 22)
        patch(p, .313, 'coping', (20,20))
        rim(p, .313, 'blue-edge')
        beds.append(inset(p, .23))
        patch(beds[-1], .328, 'lawn')
        plate(p, .313)


def turning_circle():
    # A low round garden between the hotel and the west wing. The central
    # circle and two curved planting runs leave the paved lane open.
    x, z = -84.69, -98.52
    ellipse = outline(x, z, 12.4, 9.14, 40)
    plate(ellipse[::2], .063)
    patch(ellipse, .063, 'court', None, lambda u,v: (.5+(u-x)/25, .5-(v-z)/18.5))
    planting(outline(x,z,3.1,3.1,20), .32, True)
    for sign in (-1,1):
        garden = [(3.8,-3.4),(5.08,-5.8),(7.24,-5.8),(9.6,-3.65),
                  (10.41,-1.19),(10.41,1.7),(9.06,3.93),(6.72,5.5),
                  (4.76,5.11),(3.8,3.16)]
        planting([(x+sign*u,z+v) for u,v in garden[::sign]], .17, True)


def bush(u,v,rx,rz,h,key='hedge',yaw=0,base=BED,steps=7):
    # Slightly crowned, irregular clipped shrubs, shaded down to the root.
    c,s = cos(yaw),sin(yaw)
    roots.append((u,v,1/(rx*rz)))
    # Keep the widest leaves inside the granite edge at the turns.
    for plot in beds:
        sides = [(b-z, x-a, (b-z)*(u-a)+(x-a)*(v-b)) for (a,b),(x,z) in edges(plot)]
        if all(d>0 for _,_,d in sides):
            break
    else:
        raise ValueError(('No planting under bush',u,v))
    points = []
    for i in range(steps):
        a = (i+rng.uniform(-.12,.12))*2*pi/steps
        x,z = rx*cos(a)*rng.uniform(.94,1.05), rz*sin(a)*rng.uniform(.92,1.05)
        x,z = x*c-z*s, z*c+x*s
        t = min([1]+[d/q for i,j,d in sides if (q:=-i*x-j*z)>0])
        points.append((x*t, z*t, rng.uniform(.48,.94)*h))
    for i, (x,z,y) in enumerate(points):
        a,b,l = points[i-1]
        lo = [(u+a,v+b,base-.13), (u+x,v+z,base-.13)]
        hi = [(u+.71*x,v+.71*z,base+y), (u+.71*a,v+.71*b,base+l)]
        # One tile for each pair of facets. Maintain leaf scale on the
        # short sides instead of stretching a full tile up each face.
        lo_x, hi_x = (i%2)*.5, (i%2+1)*.5
        lo_y = .09+.155*(i//2%4)
        hi_y = lo_y+min(.41,.15+.23*h)
        court.panel([raised(*q) for q in lo+hi], (x+a,.28,z+b),key,
                    [(lo_x,lo_y),(hi_x,lo_y),(hi_x,hi_y),(lo_x,hi_y)],'lights',[night(i,j) for i,j,d in lo+hi])
        hpts = hi+[(u,v,base+h)]
        coords = [(.5+.46*(dx*c+dz*s)/rx,.5+.46*(-dx*s+dz*c)/rz) for dx,dz in [(x,z),(a,b),(0,0)]]
        court.panel([raised(*q) for q in hpts],UP,key,coords,'lights',[night(i,j) for i,j,d in hpts])
        for j in range(len(court.verts)-7,len(court.verts)):
            px, pz, py = court.verts[j]
            d = py+Y-height(px+U,V-pz)
            rise = .22 if d < base else .87
            crowns[j] = Vector(((px+U-u)/rx, (pz-V+v)/rz, rise)).normalized()


def hedge(a,b,r,h,key='hedge',n=5):
    x,z = a
    u,v = b
    # Group irregular lobes into one continuous clipped bank. Dips in
    # the canopy and groups of flowers break up the long runs at eye level.
    angle = atan2(v-z,u-x)
    length = hypot(u-x,v-z)
    parts = [rng.uniform(.62,1.39) for _ in range(n)]
    scale = length/sum(parts)
    start,phase = 0,rng.uniform(0,2*pi)
    for p in parts:
        w = p*scale
        t = (start+w/2)/length
        start += w
        offset = r*(.34*sin(t*2*pi+phase)+rng.uniform(-.18,.18))
        k = 1+.25*cos(t*2*pi+phase)
        tint = 'flowers' if k<.81 and key=='laurel' else key
        bush(x+(u-x)*t-sin(angle)*offset, z+(v-z)*t+cos(angle)*offset,
             w*rng.uniform(.61,.79), r*rng.uniform(.74,1.15),
             h*k*rng.uniform(.82,1.25),tint,angle+rng.uniform(-.23,.23),steps=6)


def shrubs():
    # An open central sight line to the five portals from Bongeunsa.
    for x,z,_ in trees[:2]:
        for j in range(5):
            a = 2*pi*j/5 + .3*x
            bush(x+1.11*cos(a),z+sin(a),1.29,1.25,.41+.13*sin(2*a),
                 'laurel' if j in (0,3) else 'hedge',base=.31,steps=6)
    hedge((-7.2,-123.05),(6,-123.38),1.54,.69,'laurel',5)
    hedge((-5.94,-134.46),(5.58,-132.95),1.12,.48,'flowers',6)
    hedge((-7.38,-132.21),(-7.04,-125.3),.96,.46,'flowers',4)
    hedge((-48.25,-139.86),(-24.95,-136.61),2.15,.86,'flowers',6)
    hedge((-49.4,-126.48),(-24.1,-123.55),2.11,.68,'laurel',7)
    hedge((-66.45,-144.73),(-65.44,-129.74),1.96,.7,'laurel')
    hedge((-107.7,-150.68),(-83.94,-145.58),2.61,.93)
    hedge((-108.6,-138.45),(-84.43,-133.66),2.14,.67,'laurel')
    hedge((26.1,-125.76),(44.92,-121.18),1.95,.57)
    hedge((27.17,-118.85),(52.22,-111.3),1.68,.48,'flowers',8)
    hedge((-52.45,-104.87),(-36.35,-102.89),1.91,.86,'laurel')
    hedge((-51.84,-92.25),(-29.47,-92.6),1.42,.53,'flowers',8)
    hedge((32.24,-99.23),(32.22,-91.68),1.4,.59,'laurel',4)
    hedge((-66.55,-108.78),(-65.26,-92.86),1.97,.65,'laurel')
    hedge((-72.94,-81.43),(-68.6,-63.8),2.47,1.02)
    hedge((-90.28,-81.44),(-89.82,-62.29),2.75,.86,'laurel',4)
    # Pale and pink low planting alternates on the two curved wings.
    x,z = -84.69,-98.52
    for s in (-1,1):
        for i in range(-2,3):
            bush(x+s*(8.38-.57*i*i),z+i*1.96,1.73,1.73,.41,
                 'flowers' if i%2 else 'laurel')
    bush(x,z,2.74,2.6,.79,'flowers',steps=12)


def atlas():
    """Both daylight stone and the separate dusk UV field in one atlas."""
    im = Image.new('RGB', (512,512), '#03070a')
    seed = random.Random(20131018)

    def put(key, tile, x, y, border=3):
        # A clamped border keeps the neighbouring tiles out of the mip levels.
        w,h = tile.size
        UV[key] = tuple(n*(SIZE//512) for n in (x+border,y+border,w,h))
        im.paste(tile,(x+border,y+border))
        for a in (0,w-1):
            pad = tile.crop((a,0,a+1,h)).resize((border,h))
            im.paste(pad,(x if a==0 else x+border+w,y+border))
        for b in (0,h-1):
            line = im.crop((x,y+border+b,x+w+2*border,y+border+b+1))
            im.paste(line.resize((w+2*border,border)),(x,y if b==0 else y+border+h))

    def shade(rgb, t):
        return tuple(min(255,max(0,round(v*t))) for v in rgb)

    def granite(w,h,base,cols,rows):
        tile = Image.new('RGB',(w,h),shade(base,.69))
        d = ImageDraw.Draw(tile)
        for row in range(rows):
            y = round(row*h/rows)
            step = (row%2)*.42
            for col in range(-1,cols):
                x = round((col+step)*w/cols)
                b = round((col+step+1)*w/cols)
                z = round((row+1)*h/rows)
                p = shade(base,seed.uniform(.93,1.08))
                d.rectangle((x+1,y+1,b-1,z-1),fill=p)
                if z-y>7:
                    d.line((x+1,y+1,b-1,y+1),fill=shade(p,1.085))
                for j in range(6):
                    d.point((seed.randrange(x+1,b),seed.randrange(y+1,z)),fill=shade(p,seed.uniform(.8,1.19)))
        return tile

    tile = granite(242,152,(185,178,166),16,18)
    d = ImageDraw.Draw(tile)
    for x in [0,121]:
        d.rectangle((x,0,x+4,151),fill='#786f68')
        d.line((x+2,0,x+2,151),fill='#a8916c')
    for y in [0,76]:
        d.line((0,y,241,y),fill='#716c66',width=2)
    put('stone',tile,0,0)
    tile = granite(120,152,(175,151,132),15,24)
    d = ImageDraw.Draw(tile)
    for y in range(0,152,38):
        d.line((0,y,119,y),fill='#897667',width=2)
        d.line((0,y+3,119,y+3),fill='#dbc6ac')
    put('warm',tile,248,0)
    put('coping',granite(132,22,(175,172,158),12,3),374,130)
    tile = granite(132,124,(133,128,116),18,18)
    d = ImageDraw.Draw(tile)
    for i,p in [(0,'#b6ad99'),(2,'#e4d3bc'),(4,'#675e50'),(11,'#b0a693')]:
        d.ellipse((i,i,131-i,123-i),outline=p,width=2)
    d.ellipse((43,32,88,91),fill='#626768',outline='#d3c8ae',width=2)
    put('court',tile,374,0)

    # A narrow reflective blue-green strip in the hotel view. The lips,
    # transoms and canopy highlights are baked in the same projection.
    for dark in (False, True):
        tile = Image.new('RGB',(242,72))
        d = ImageDraw.Draw(tile)
        for j in range(72):
            f = .76+.18*cos(j*.139)+.23*exp(-((j-35)/9)**2)
            d.line((0,j,241,j),fill=shade((19,74,78) if dark else (40,108,112), f))
            for k in range(21):
                x = 14+11*k+round(sin(.79*j+.27*k)*1.2+seed.random()*1.45)
                tint = (116,83,43) if dark else (130,174,166)
                t = seed.uniform(.27,.91)*exp(-((j-38)/28)**2)
                d.line((x,j,x+seed.randrange(1,5),j),fill=shade(tint,t))
        # Bowed canopy edge, light through the five portals and the
        # darker band of planting in the hotel view. Break the reflected
        # lines into short pieces so they read from the drop-off lane too.
        for x in range(242):
            span = (x-121)/121
            edge = 39-round(18*span*span+1.12*sin(x*.14))
            for y in range(edge):
                f = .54+.08*sin(y*.4)+.17*exp(-((y-edge+4)/3)**2)
                d.point((x,y),fill=shade(tile.getpixel((x,y)),f))
            d.line((x,edge-1,x,edge+1),fill='#39615d' if dark else '#719787')
            if (x+3)%47<8 or 11<(x+3)%47<18:
                for y in range(edge-7,60):
                    t = (.53+.11*cos((x+6)%47+.5*y))*(1-.35*abs(span))
                    i = x+round(sin(y*.6+span)*1.5)
                    d.point((i,y),fill=shade((178,133,78) if dark else (95,177,171),t))
        for k in range(1150):
            x,y = seed.randrange(242),seed.randrange(72)
            d.line((x,y,x+seed.randrange(1,7),y),
                   fill=shade((51,108,112) if dark else (87,168,161),seed.uniform(.36,1.11)))
        for y in (18,53):
            d.line((0,y,241,y),fill='#112e34')
            d.line((0,y+1,241,y+1),fill='#417277' if dark else '#90aba8')
        for x in range(29,235,31):
            for size,p in [(4,'#286064'),(2,'#61a6a9'),(1,'#ceeeef')]:
                d.ellipse((x-size,35-size,x+size,35+size),fill=p)
        put('reflected' if dark else 'teal',tile,0,236 if dark else 158)

    for key,x,y,n,base in [('lawn',248,158,94,(85,110,48)),('hedge',380,158,94,(55,93,43)),
                           ('laurel',248,258,50,(98,127,38)),('flowers',380,258,50,(78,113,43))]:
        tile = Image.new('RGB',(126,n),base)
        d = ImageDraw.Draw(tile)
        grass = key=='lawn'
        for i in range(2180):
            a,b = seed.randrange(126),seed.randrange(n)
            t = seed.uniform(.88,1.08) if grass else seed.uniform(.55,1.34)
            r = seed.randint(1,4) if grass else seed.randint(1,2)
            colour = shade(base,t)
            d.ellipse((a-r,b-r,a+r,b+r),fill=colour)
            d.line((a,b-r,a+1,b),fill=shade(colour,1.08 if grass else 1.21))
        for j in range(2800 if grass else 1500):
            a,b = seed.randrange(126),seed.randrange(n)
            d.point((a,b),fill=shade(base,seed.uniform(.63,1.32)))
        if key=='flowers':
            for _ in range(46):
                a,b = seed.randrange(126),seed.randrange(n)
                tint = seed.choice([(237,75,72),(248,181,133),(244,231,185),(211,68,88)])
                for _ in range(10):
                    i,j = a+seed.randrange(-8,9),b+seed.randrange(-6,7)
                    d.ellipse((i-2,j-2,i+2,j+1),fill=shade(tint,seed.uniform(.63,1.17)))
                    d.line((i-1,j-2,i+1,j-2),fill=shade(tint,1.17))
        put(key,tile,x,y)

    for j,key in enumerate(['kerb','stripe','blue-edge']):
        tile = Image.new('RGB',(122,17),'#13171b' if j==1 else '#605c54')
        d = ImageDraw.Draw(tile)
        if j==1:
            d.rectangle((6,5,115,8),fill='#5f3b22')
            d.line((7,6,114,6),fill='#d89047',width=2)
        else:
            base = (142,141,127) if j==0 else (48,70,70)
            for i in range(15):
                d.line((0,i,121,i),fill=shade(base,1.24 if i<2 else 1-i*.022))
            for i in range(0,122,30):
                d.line((i,0,i,14),fill=shade(base,.48))
        put(key,tile,384,314+23*j)
    put('lights',lamp_field(),0,314)
    return im


def lamp_field():
    # Lobby spill, the rim of the porch, and a few warm highlights on
    # the plantings. Nothing here needs a runtime light or an alpha pass.
    w,h = 378,192
    image = Image.new('RGB',(w,h),(8,11,13))

    def fill(u,v,ru,rv,rgb):
        i,j = (u+120)*w/200, (v+165)*h/120
        rx,rz = ru*w/200,rv*h/120
        pix = image.load()
        for a in range(max(0,floor(i-2.4*rx)),min(w,ceil(i+2.4*rx))):
            for b in range(max(0,floor(j-2.4*rz)),min(h,ceil(j+2.4*rz))):
                t = exp(-((a-i)/rx)**2-((b-j)/rz)**2)
                pix[a,b] = tuple(min(255,x+round(t*y)) for x,y in zip(pix[a,b],rgb))

    for x in range(-18,19,9):
        fill(x,-88.2,3.95,6.13,(182,130,72))
        fill(x,-92.52,5.66,4.62,(74,57,27))
    for x in range(-24,25,3):
        fill(x,-94.3+.0092*x*x,1.38,1.45,(70,61,39))
    for x in [-50,-41,-32,31,43,55]:
        fill(x,-92.09 if x!=43 else -96,3.42,4.68,(105,70,41))
    # Pools of borrowed light at both street entrances and beside the
    # reception walk. The service lanes are deliberately left unpainted.
    for sign in (-1,1):
        for z in (-134,-121):
            fill(9.85*sign,z,4.1,4.62,(105,78,44))
        fill(25.52*sign,-96.7,4.86,3.62,(101,77,43))
        fill(18.4*sign,-106.6,3.5,3.24,(46,62,57))
    for x,z,_ in trees:
        fill(x+.7,z+1.04,4.37,4.65,(79,57,24))
        fill(x+1.25,z+1.55,1.12,1.48,(103,78,35))
    for i in range(12):
        a = 2*pi*i/12
        fill(-84.69+12.1*cos(a),-98.52+8.4*sin(a),2.48,2.62,(114,78,38))
    # Warm light spilling out of the curved hotel frontage to the west.
    fill(-84,-111.5,14.6,6.3,(58,46,31))
    fill(-98.2,-99.3,8.4,11.5,(71,55,38))
    for x,z in [(-111,-112),(-106,-102),(-103,-93),(-101,-84),(-100,-75)]:
        fill(x,z,5.5,4.33,(104,77,43))
    for x in (-96,-88,-80,-72):
        fill(x,-87.1,4.12,4.9,(105,77,41))
    for x in (-45,-39,-32,32,53):
        fill(x,-93.7,1.48,1.42,(68,39,20))
    for x in (-10,0,10):
        fill(x,-106,7.7,4.17,(9,36,38))
    return image


def finish(flat):
    mesh = bpy.data.objects[court.name].data
    mesh.materials[0]['receiveShadow'] = True
    paint = mesh.color_attributes.new(name='AO', type='BYTE_COLOR', domain='POINT')
    norms = [None]*len(mesh.vertices)
    for face in mesh.polygons:
        for i in face.vertices:
            norms[i] = face.normal.copy()
    for i, vertex in enumerate(mesh.vertices):
        x,z,y = vertex.co
        u,v = U+x,V-z
        lift = y+Y-height(u,v)
        # Root and wall contact also survives when mobile shadows are off.
        light = .95
        if -60.8<u<58.86:
            light *= 1-.29*exp(-abs(v+87.56)/3.07)
            if abs(u)<26.3:
                light *= 1-.33*exp(-((v+90.2)/4.45)**2)
        for tx,tz,th in trees:
            d = ((u-tx)**2+(v-tz)**2)/((th*.62)**2)
            if d<5:
                light *= 1-.58*exp(-d)
        if i<flat and lift<=BED+.02:
            d = min(((u-x)**2+(v-z)**2)*a for x,z,a in roots)
            if d<5:
                light *= 1-.62*exp(-d*.62)
        if i>=flat:
            light *= min(1,.24+max(0,lift-.08)*1.71)
            # Bend hedge normals outward instead of facet highlights.
            norms[i] = crowns[i]
        elif norms[i].z>.72:
            dx = (height(u+2.7,v)-height(u-2.7,v))/5.4
            dz = (height(u,v+2.7)-height(u,v-2.7))/5.4
            norms[i] = Vector((-dx,dz,1)).normalized()
        paint.data[i].color = (light,light,light,1)
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices(norms)


def placement():
    posts = []
    for x,z,_ in trees:
        posts.append([round(t,2) for t in (x-U-.17,x-U+.17,z-V-.17,z-V+.17,height(x,z)+2.4-Y)])
    return dict(anchor=[round(t,6) for t in xz(U,V)], dem=round(Y,5),
                h=round(max(t[2] for t in court.verts),3), coll=posts, plat=platforms,
                trees='pine', treePts=[[*offset(x,z),h] for x,z,h in trees])


def export(out, metadata):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp)/'court.png'
        atlas().quantize(colors=256, dither=Image.Dither.NONE).save(png, optimize=True)
        paving()
        greens()
        island()
        turning_circle()
        n = len(court.verts)
        shrubs()
        court.build(bpy.data.images.load(str(png)))
        finish(n)
        raw = Path(tmp)/'court.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_extras=True,
                                  export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,'-ke','-km',
                        '-vp','16','-vt','14','-vn','8'],check=True)
    if metadata:
        Path(metadata).write_text(json.dumps(placement(),separators=(',',':'))+'\n')
    print('COEX north plaza',len(court.verts),'corners',len(court.faces),'faces')


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    export(args[0] if args else 'public/models/heroes/coex-north-plaza.glb',
           args[1] if len(args)>1 else None)
