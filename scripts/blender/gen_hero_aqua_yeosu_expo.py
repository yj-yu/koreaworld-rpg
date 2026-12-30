"""Author both Yeosu Expo approaches, in metres, via gen-aqua-yeosu-expo.mjs.

The Expo gate on the east end opens visually towards +X, the short road
portal towards +Z. Keep both glazed screens closed. The broad sloping
pavement and the smaller approach share their levels with site.mjs.
The source audit separates observed features from estimated dimensions.
"""
import json
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector


source, target = map(Path, sys.argv[sys.argv.index('--') + 1:])
plan = json.loads(source.read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = [[], []]
STONE, GLASS, DARK, METAL, ORANGE, SOFFIT, LAMP = range(1, 8)
PAVER, BASIN, SOLAR, LEAF, WOOD, SCREEN, SPILL, CONCRETE = range(8, 16)
p, g = plan["plaza"], plan["side"]
C = p["centre"]


def quad(points, slot, shade=7, fine=False, uv=(0, 0, 1, 1)):
    if isinstance(uv[0], (int, float)):
        x, y, u, v = uv
        uv = [(x, y), (u, y), (u, v), (x, v)]
    assert len(points) == len(uv) and 0 <= shade <= 7
    parts[int(fine)].append((points, slot, shade, uv))


def front(a, b, z, low, high, mat, shade=7, fine=False, **kw):
    quad([(a, low, z), (b, low, z), (b, high, z), (a, high, z)], mat, shade, fine, **kw)


def side(x, a, b, low, high, mat, shade=7, fine=False, **kw):
    front_to_back = [(x, low, b), (x, low, a), (x, high, a), (x, high, b)]
    quad(front_to_back, mat, shade, fine, **kw)


def deck(a, b, l, r, y, mat, shade=7, fine=False, down=False):
    m, n = (l, r) if down else (r, l)
    quad([(a, y, m), (b, y, m), (b, y, n), (a, y, n)], mat, shade, fine)


def block(a, b, l, r, y, h, mat, shade=7, fine=False):
    for z in (l, r):
        front(a, b, z, y, h, mat, shade, fine)
    for x in (a, b):
        side(x, l, r, y, h, mat, shade, fine)
    deck(a, b, l, r, h, mat, shade, fine)
    deck(a, b, l, r, y, mat, shade, fine, down=True)


def rod(start, end, radius, mat=METAL, fine=False, n=5, shade=7):
    """Tubes. Ends are seated in the next bend, shaving off hidden caps."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * radius
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    for l, r in zip(ring, ring[1:] + ring[:1]):
        quad([a+l, a+r, b+r, b+l], mat, shade, fine)


def plaza_y(x, z):
    t = (x - p["landing"]) / (p["toe"] - p["landing"])
    return p["y0"] + min(1, max(0, t)) * (p["y1"] - p["y0"]) + p["fall"] * (z - C)


def sidewalk_y(x, z):
    t = (z - g["landing"]) / (g["toe"] - g["landing"])
    return g["y0"] + min(1, max(0, t)) * (g["y1"] - g["y0"])


def pavement(x0, x1, z0, z1, surface, rows, cols, spill):
    """Tiled plane terminating in a stone edge, no hovering infinitesimal decals."""
    def at(x, z):
        return (x, surface(x, z), z)
    for i in range(rows):
        a, b = [x0 + (x1-x0)*k/rows for k in (i, i+1)]
        for j in range(cols):
            l, r = [z0 + (z1-z0)*k/cols for k in (j, j+1)]
            points = [at(a, l), at(a, r), at(b, r), at(b, l)]
            if surface == sidewalk_y:
                points = [points[i] for i in (0, 3, 2, 1)]
            stripe = (i if surface == plaza_y else j) % 3
            quad(points, SPILL if spill else PAVER, 7 if spill else (2, 7, 6)[stripe])
    for a, b in (((x0,z0),(x1,z0)), ((x1,z0),(x1,z1)),
                 ((x1,z1),(x0,z1)), ((x0,z1),(x0,z0))):
        quad([at(*a), at(*b), (b[0], -.4, b[1]), (a[0], -.4, a[1])], CONCRETE, 4)


pavement(50, p["landing"], p["z0"], p["z1"], plaza_y, 2, 5, True)
pavement(p["landing"], p["toe"], p["z0"], p["z1"], plaza_y, 12, 2, False)
pavement(g["x0"], g["x1"], 20.32, g["landing"], sidewalk_y, 6, 1, True)
pavement(g["x0"], g["x1"], g["landing"], g["toe"], sidewalk_y, 6, 2, False)


def entrance(main):
    """Doors seen from outside, in a recessed frame. No implied interior."""
    width, bays, h = (6.48, 6, 3.36) if main else (11.52, 10, 3.18)
    door, y0 = (p["door"], p["y0"]) if main else (g["door"], g["y0"])

    def place(t, y, d):
        return (door+d, y0+y, C-t) if main else (.72+t, y0+y, door+d)

    def sheet(a, b, low, high, d, mat, shade=7, fine=False, uv=(0, 0, 1, 1)):
        quad([place(a, low, d), place(b, low, d), place(b, high, d),
              place(a, high, d)], mat, shade, fine, uv)

    def trim(a, b, lo, hi, d, e, mat=METAL, shade=7, fine=True):
        sheet(a, b, lo, hi, e, mat, shade, fine)
        for x in (a,b):
            quad([place(x, lo, d), place(x, lo, e), place(x, hi, e),
                  place(x, hi, d)], mat, max(0, shade-2), fine)
        for y in (lo,hi):
            quad([place(a, y, d), place(b, y, d), place(b, y, e),
                  place(a, y, e)], mat, shade, fine)

    def t(i):
        return width * (i/bays - .5)

    # Narrow reveals cast an actual shadow on the recessed outer leaves.
    half = width / 2
    sheet(-half-.61, half+.61, -.12, h+.52, -.065, DARK, 3)
    for side_x in (-half-.23, half+.23):
        trim(side_x-.23, side_x+.23, -.14, h+.44, -.58, .168, DARK, 7, False)
    for i in range(bays):
        a, b = t(i), t(i+1)
        sheet(a, b, -.073, 2.37, 0, GLASS, 7, False, (i/bays, 0, (i+1)/bays, .75))
        sheet(a, b, 2.37, h, .014, GLASS, 7, False, (i/bays, .75, (i+1)/bays, 1))
        sheet(a, b, .82, .884, .017, METAL, 6, True)
        sheet(a, b, 1.376, 1.408, .017, METAL, 7, True)
        if i % 2 == 0:
            # Two returns connect each grab rail to the glazing.
            for u in (b-.124, b+.124):
                rod(place(u, .61, .143), place(u, 1.6, .143), .025, fine=True)
                for v in (.624, 1.586):
                    rod(place(u, v, .004), place(u, v, .145), .023, fine=True, n=4)
    for i in range(bays+1):
        u = t(i)
        trim(u-.034, u+.034, -.083, h, 0, .093 if i%2 else .126, METAL, 6)
    trim(-half, half, 2.311, 2.457, .01, .132, METAL, 4)
    trim(-half, half, -.088, .109, 0, .079, DARK, 6)
    trim(-half-.51, half+.51, h-.17, h+.4, -.21, .185, DARK, 7, False)
    sheet(-half+.05, half-.05, h-.099, h-.059, .193, LAMP, 7, True)
    # Tall clerestory, with its upper louvres set back towards the roof.
    bottom = h+.28
    levels = (bottom, 6, 9.12, 12.28, 15, 17.1) if main else (bottom, 5.57, 6.44)
    panes = 5 if main else 10

    def clerestory(i, y, depth=0):
        scale = (1-.38*y/17.1) if main else 1
        return place(width*(i/panes-.5)*scale, y + (0 if main or y<6 else (i/panes-.5)*1.16), depth-.17 - (.305 if main else 0)*(y-bottom))
    for j, (low, high) in enumerate(zip(levels, levels[1:])):
        for i in range(panes):
            corners = [clerestory(i, low), clerestory(i+1, low),
                       clerestory(i+1, high), clerestory(i, high)]
            quad(corners, SCREEN, 5 if j%2 == 0 else 7, False, (i/panes, 0, (i+1)/panes, 1))
        quad([clerestory(0,high-.064,.055), clerestory(panes,high-.064,.055),
              clerestory(panes,high,.055), clerestory(0,high,.055)], DARK, 7, True)
    for i in range(panes+1):
        # Keep the lift within the tapered clerestory even at the top.
        quad([clerestory(i-.034,bottom,.041), clerestory(i+.034,bottom,.041),
              clerestory(i+.034,levels[-1],.041), clerestory(i-.034,levels[-1],.041)], DARK, 7, True)

    for i in range(len(levels)-1):
        for j in (0, panes):
            # Close the outer reveals where one block steps behind the other.
            quad([clerestory(j,levels[i]), clerestory(j,levels[i+1]),
                  clerestory(j,levels[i+1],-2.3), clerestory(j,levels[i],-2.3)], DARK, 5)
    if main:
        # The shadow gap between the high lantern and the existing low roofs
        # stays solid, including when seen from an oblique side view.
        quad([clerestory(0,levels[-1]), clerestory(panes,levels[-1]),
              clerestory(panes,levels[-1],-6), clerestory(0,levels[-1],-6)], DARK, 4)
    else:
        for t0 in (-width/2,width/2):
            quad([place(t0,h,.01),place(t0,6.98,.01),
                  place(t0*1.25,6.98,-.57),place(t0*1.25,h,-.57)],DARK,4)


entrance(True)
entrance(False)


def flare(sign):
    """Swept cheek of the Expo gate, widening onto the plaza."""
    profile = [(0, 58.7, 6.19, 6.18), (.09, 56.82, 5.36, 4.72),
               (.24, 54.15, 4.48, 3.53), (.46, 51.42, 3.84, 3.41),
               (.65, 49.87, 3.89, 3.4), (.83, 48.83, 4.06, 3.39),
               (1, 48.59 if sign>0 else 46.64, 3.95 if sign>0 else 6.77, 3.2)]
    roof = 20.42 if sign>0 else 27.02

    def station(values, depth, outside=False):
        v, leading, offset, inner = values
        # Inner returns wrap the edges of the high glazing.
        t = min(1, max(0, (roof*v-5.15)/13.54))
        back = 50.94 - 4.28*t
        span = min(3.23-.99*t, inner) if v else 3.18
        x = leading + depth*(back-leading)
        z = C + sign*(offset+(span-offset)*depth)
        return x, .32+(roof-.32)*v, z+(.57*sign if outside else 0)

    for low, high in zip(profile, profile[1:]):
        for j in range(3):
            a, b = j/3, (j+1)/3
            quad([station(low,a), station(low,b), station(high,b), station(high,a)],
                 ORANGE, 7-j//2, False, (a, low[0], b, high[0]))
        quad([station(low,0,True), station(low,1,True), station(high,1,True),
              station(high,0,True)], ORANGE, 6)
        quad([station(low,0), station(low,0,True), station(high,0,True), station(high,0)],
             ORANGE, 7, False, (0, low[0], .2, high[0]))
        if low[0] < .24:
            a, b = station(low,0), station(high,0)
            rod((a[0]+.025,a[1],a[2]), (b[0]+.025,b[1],b[2]), .053, LAMP, True, 4)
    # A folded backplate meets the roof in the high, otherwise open cavity.
    # Restrict it to the inside return so the original roof still overhangs.
    for j in range(2):
        v0, v1 = profile[-3+j], profile[-2+j]
        a, b = station(v0,1), station(v1,1)
        q = [a, b, (41,b[1],b[2]), (41,a[1],a[2])]
        quad(q, ORANGE, 5, True)
    top = profile[-1]
    quad([station(top,0),station(top,1),station(top,1,True),station(top,0,True)],ORANGE,6)
    for k in range(3):
        x, y, z = station(profile[3], .24+k*.29)
        rod((x,y,z), (x,y,z-.13*sign), .095, DARK, True, 6)


flare(1)
flare(-1)

# Main door head and clerestory ribs. The shallow downlights sit within the
# dark reveal, not on independent floating planes over the walking surface.
block(50.5,54.02,-10.2,-2.76,5.091,5.58,DARK)
for i in range(5):
    a = -10.2 + i*1.488
    deck(51,54.01,a,a+1.488,5.078,SOFFIT,7,False,True)
    deck(52.15,52.7,a+.68,a+.808,5.06,LAMP,7,True,True)
side(54.03,-10.17,-2.79,5.115,5.151,LAMP,6,True)
for i in range(12):
    x = 42.65 + i*.455
    block(x, x+.12, -12.45, -.45, 18.25+.014*i, 18.45+.014*i, DARK, 7, True)
deck(42.51,48.11,-12.45,-.45,18.25,SCREEN,3)

# Road-facing joint: preserve the original bent frame, folding the narrow
# fascia around the ends. Under it are a ribbed soffit and three light pools.
def slab(points, shift, slot=ORANGE):
    shifted = [tuple(v+s for v,s in zip(p,shift)) for p in points]
    quad(points, slot)
    quad(shifted[::-1], slot, 6)
    for i, a in enumerate(points):
        j = (i+1)%4
        quad([a, points[j], shifted[j], shifted[i]], slot, 6)


slab([(-7.4,8.45,18.8),(6.6,9.85,18.8),(8,9.05,23),(-5.6,7.45,23.8)],(0,-.7,0))
slab([(-8,-.8,18.8),(-7.4,8.45,18.8),(-5.6,7.45,23.8),(-6.8,-.8,22.4)],(.6,0,0))
slab([(7.6,-.8,19.2),(6.6,9.65,19.2),(8,8.95,23),(8.5,-.8,21.6)],(-.6,0,0))


def soffit(i, k, d=0):
    t = i / 6
    return (-7.4 + 14*t + k*(1.8-.4*t),
            7.75 + 1.4*t - k*(1-.2*t) - .12 - d,
            18.8 + k*(5-.8*t))


for j in range(6):
    quad([soffit(j,0),soffit(j+1,0),soffit(j+1,1),soffit(j,1)], SOFFIT)
    quad([soffit(j+.28,.61,.035),soffit(j+.72,.61,.035),
          soffit(j+.72,.64,.035),soffit(j+.28,.64,.035)], LAMP, 7, True)
for i in range(13):
    rod(soffit(i*.5, .3,.025),soffit(i*.5,.98,.025),.024,DARK,True,4)


def ribbon(x0,x1,z0,z1,h0,h1,mat,shade=7,fine=False):
    """A solid curb following the pitch of the walk."""
    q = [(x,plaza_y(x,z)+h1,z) for x,z in ((x0,z1),(x1,z1),(x1,z0),(x0,z0))]
    quad(q,mat,shade,fine)
    for a,b in zip(q,q[1:]+q[:1]):
        quad([(a[0],a[1]+h0-h1,a[2]),(b[0],b[1]+h0-h1,b[2]),b,a],
             mat,max(0,shade-1),fine)


# Run of stone-lined shallow pools alongside the walking slope.
a,b,l,r = plan["channel"]
ribbon(a,b,l,l+.205,-1.4,.36,CONCRETE)
ribbon(a,b,r-.205,r,-1.4,.36,CONCRETE)
for i in range(7):
    start, end = a+(b-a)*i/7, a+(b-a)*(i+1)/7
    y = plaza_y(start,l)+.195
    deck(start,end,l+.19,r-.19,y,BASIN)
    block(end-.093,end,l+.195,r-.195,-.46,y+.017,CONCRETE,5)
    block(start,start+.088,l+.19,r-.19,y-.075,y+.106,CONCRETE,5,True)
    front_light = start+.16
    for z in (l+.35,r-.35):
        deck(front_light,front_light+.083,z,z+.082,y+.012,LAMP,7,True)
block(a,a+.132,l,r,-.39,plaza_y(a,l)+.38,CONCRETE)

# Planted edge, with a few low, slatted sitting ledges. These are an
# adaptation of the mapped edge, not a claim about the number of seats.
a,b,l,r = plan["bed"]
ribbon(a,b,l,r,-1.3,.36,CONCRETE)
ribbon(a+.21,b-.21,l+.18,r-.16,.36,.385,DARK,3,True)
for x0,x1 in plan["seats"]:
    ribbon(x0,x1,r-.12,r+.49,.11,.35,DARK,5)
    for j in range(5):
        z = r-.044+j*.11
        ribbon(x0-.016,x1+.016,z,z+.09,.349,.437,WOOD,6+j%2,True)
    for x in (x0+.18, x1-.29):
        ribbon(x,x+.113,r+.05,r+.414,0,.23,DARK,5,True)
    # Recessed light on the front lip. The user sees the seating edge
    # rather than an unbroken band of self-lit concrete.
    ribbon(x0+.12,x1-.12,r+.486,r+.505,.17,.199,LAMP,4,True)

# Thin rail and a lower return on the ramp side of the upper basins.
def baluster(x,h):
    return (x,plaza_y(x,1.01)+h,.911)


for h in (1.045,.635):
    rod(baluster(58.76,h),baluster(68.77,h),.034,DARK,True,5)
for i in range(8):
    x=58.76+1.43*i
    rod(baluster(x,.32),baluster(x,1.045),.036,DARK,True,4)
    if i%2==0:
        rod(baluster(x,.422),baluster(x,.459),.059,LAMP,True,6)

# Low warm skirt lights lie flat along the coping edge of the planters.
for x in (58.21,62.87,64.32,68.84,73.58):
    ribbon(x,x+.34,-12.37,-12.313,.24,.3,LAMP,6,True)



def crown(x, y, z, rx, h, phase, shade, fine=False):
    """Wind-pruned plant masses and smaller, offset tufts."""
    rings=[]
    for k,t in enumerate((.49,1,.53)):
        ring=[]
        for i in range(6):
            a=i*pi/3+phase+.23*k
            r=rx*t*(1+.17*sin(7*a+.33*k))
            ring.append((x+cos(a)*r+.086*k, y+h*(.405*k+.16*cos(a*3+phase)), z+sin(a)*r*.85))
        rings.append(ring)
    for j in range(2):
        for i in range(6):
            quad([rings[j][i-1],rings[j][i],rings[j+1][i],rings[j+1][i-1]],
                 LEAF, min(7,shade+(i*3+j)%4), fine)
    uv=[(.5+.42*cos(i*pi/3),.5+.42*sin(i*pi/3)) for i in range(6)]
    quad(rings[2],LEAF,min(7,shade+2),fine,uv)
    quad(rings[0][::-1],LEAF,max(0,shade-2),fine,uv)


for i,x in enumerate((59.7,64.6,69.55,72.77)):
    z = -13.53+.13*sin(i*3)
    y = plaza_y(x,z)
    base=Vector((x,y+.33,z))
    trunk=base+Vector((.16*sin(i*2),1.67+.45*sin(i*4+1.7),-.18))
    knee=base+Vector((.19*sin(i*3+2),1,.15))
    rod(base,knee,.14,WOOD,False,5,2)
    rod(knee,trunk,.122,WOOD,False,5,3)
    for j in range(3):
        a = 2*pi*j/3+i
        end=trunk+Vector((.87*cos(a),.31+j*.19,.67*sin(a)))
        rod(trunk,end,.068,WOOD,True,4,3)
        crown(*end,1.18+.23*sin(j*7+i),.92,j+i,2+j,j!=1)
        offset = end+Vector((.62*cos(a),.36+.15*sin(5*a),.51*sin(a)))
        crown(*offset,.78,.69,a,4,True)
    crown(trunk.x-.24,trunk.y+.88,trunk.z,1.12,1.1,i+.74,4,True)
for i in range(11):
    x=58.39+i*1.407
    crown(x,plaza_y(x,-13.3)+.34,-13.35+.41*sin(7*i),.69,.61+.12*sin(i*4),.29*i,3,True)


def disk(x, y, z, radius, phase):
    """Thin photovoltaic disk. The light ring is baked into both faces."""
    n=12
    uvs=[(.5+.49*cos(i*2*pi/n),.5+.49*sin(i*2*pi/n)) for i in range(n)]

    def ring(h):
        return [(x+radius*(u-.5)*2, y+h+.12*(v-.5)+.066*sin(phase)*(u-.5),
                 z+radius*(v-.5)*2) for u,v in uvs]

    top, base=ring(.058),ring(-.034)
    quad(top[::-1],SOLAR,7,False,uvs[::-1])
    quad(base,SOLAR,5,True,uvs)
    for i in range(n):
        quad([base[i-1],base[i],top[i],top[i-1]],LAMP,6,True)


def solar_tree(x, z, k):
    """Photographs show groups of overlapping leaves on white, curved arms."""
    y = plaza_y(x,z)
    high=5.42+.21*sin(1.26*k)
    rod((x,y-.022,z),(x,y+high,z),.137,METAL,False,8)
    rod((x,y-.022,z),(x,y+.22,z),.165,DARK,True,8)
    disk(x,y+high,z,.98,1.6+k)
    for j in range(4):
        a = (.28+k*.056+j*.5)*pi
        u, v = cos(a), sin(a)
        # Each arm leaves the trunk tangent to the walk, then curves up.
        h=4.02+.73*((k+j*3)%5)/4
        b=(x,y+h-1.38,z)
        for t in (.2,.4,.6,.8,1):
            e=(x+1.44*u*sin(pi*.5*t),y+h-1.38*cos(pi*.5*t),z+1.44*v*sin(pi*.5*t))
            rod(b,e,.088,METAL,False,3)
            b=e
        disk(*b,.88+.065*sin(k-j),a)
        rod((b[0],b[1]-.18,b[2]),b,.127,DARK,True,6)


for k,(x,z) in enumerate(plan["trees"]):
    solar_tree(x,z,k)


def make_mesh(faces, name):
    # Keep every UV seam until triangulation. The common exporter later
    # welds only corners with matching normal, colour and texture coordinates.
    mesh = bpy.data.meshes.new(name)
    verts, indices = [], []
    for points, *_ in faces:
        indices.append(tuple(range(len(verts),len(verts)+len(points))))
        verts.extend((x,-z,y+plan["datum"]) for x,y,z in points)
    mesh.from_pydata(verts, [], indices)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid Expo entrance mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="Expo surfaces")
    for face in mesh.polygons:
        _, slot, _, coords = faces[face.index]
        for j, (a, b) in zip(face.loop_indices, coords):
            uv.data[j].uv = ((slot % 4 * 64 + 2 + a*59)/255, 1 - (slot//4 * 64 + 61 - b*59)/255)
    mesh.calc_loop_triangles()
    rows = []
    for face in mesh.polygons:
        nx, nz, ny = face.normal
        for j in face.loop_indices:
            x, z, y = mesh.vertices[mesh.loops[j].vertex_index].co
            u, v = uv.data[j].uv
            rows.append([x, y, -z, nx, ny, -nz, faces[face.index][2], round(255*u), round(255*(1-v))])
    print(name, len(mesh.loop_triangles), "triangles")
    return [rows, [j for tri in mesh.loop_triangles for j in tri.loops]]


meshes = [make_mesh(group, name) for group, name in zip(parts, ("Yeosu Expo plaza", "Entry details"))]
target.write_text(json.dumps(meshes, separators=(",", ":")))
