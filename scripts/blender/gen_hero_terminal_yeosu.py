"""여수종합버스터미널 정면 및 두 출입부. Blender 4.3.2.
Rebuild from the repository root with node scripts/gen-terminal-yeosu.mjs.

Street photos, viewed as references only. Nothing was traced or embedded.
https://commons.wikimedia.org/wiki/File:Yeosu_Bus_terminal_2013.JPG
https://commons.wikimedia.org/wiki/File:Yeosu_bus_terminal_2017.jpg

The photographs place the terminal name on the roof fascia, a green screen
beside the west ramp, four condensers on the small blue canopy, and stairs
parallel to the frontage. The upper windows, pale piers and two balcony
arrangements follow those views. These are historical observations. The
original plan, coach positions and heights are retained or used as guides.
Landings, riser counts, screen length, colours and evening light are
estimates for an exterior, not a survey of the current station.
사진은 관찰에만 사용했다. 문은 닫힌 외관이며 단수, 치수와 야간 배광은 추정이다.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(source.read_text())
datum, floor = plan["ground"], plan["floor"]
top, west, east = plan["levels"]
left, a, b, right, _, z = plan["bounds"]
bpy.ops.wm.read_factory_settings(use_empty=True)
groups = ([], [])
solids, platforms = [], []
CREAM, SKY, GLASS, WINDOW, SCREEN = range(1, 6)
STEEL, STEP, SEAL, GREEN, SOFFIT = range(6, 11)
LOBBY, LIGHT, CONDENSER, STONE, WALL = range(11, 16)
NEEDLE, BARK = 16, 17


def panel(mat, verts, tint=7, near=False):
    groups[near].append((verts, mat, tint))


def face(mat, l, r, lo, hi, d, tint=7, near=False):
    panel(mat, [(l, lo, d), (r, lo, d), (r, hi, d), (l, hi, d)], tint, near)


def cap(mat, l, r, h, p, q, tint=7, near=False):
    panel(mat, [(l, h, q), (r, h, q), (r, h, p), (l, h, p)], tint, near)


def box(mat, l, r, lo, hi, p, q, tint=7, near=False):
    assert l < r and p < q and hi > lo
    face(mat, l, r, lo, hi, q, tint, near)
    face(mat, r, l, lo, hi, p, tint, near)
    for x, s, t in [(l, p, q), (r, q, p)]:
        panel(mat, [(x, lo, s), (x, lo, t), (x, hi, t), (x, hi, s)], tint, near)
    cap(mat, l, r, hi, p, q, tint, near)
    cap(mat, l, r, lo, q, p, tint, near)


def wall(l, r, p, q, hi, lo=None):
    solids.append([l, r, p, q, hi] + ([] if lo is None else [None, lo]))


def floor_at(l, r, p, q, origin, base=floor, gradient=0, rise=0):
    points = [(l, p), (r, p), (r, q), (l, q)]
    platforms.append(dict(pts=points, x=origin, base=base, gradient=gradient, rise=rise))


def strip(mat, l, r, h1, h2, d, depth, width, near=False):
    for offset in (-depth, depth):
        panel(mat, [(l, h1-width, d+offset), (r, h2-width, d+offset),
                    (r, h2+width, d+offset), (l, h1+width, d+offset)], near=near)
    for offset in (-width, width):
        panel(mat, [(l, h1+offset, d+depth), (r, h2+offset, d+depth),
                    (r, h2+offset, d-depth), (l, h1+offset, d-depth)], near=near)


def rail(l, r, h1, h2, d, height=1.06, interval=1.2):
    strip(STEEL, l, r, h1+height, h2+height, d, .036, .034)
    strip(STEEL, l, r, h1+.47, h2+.47, d, .024, .023, True)
    count = math.ceil(abs(r-l)/interval)
    for k in range(count+1):
        t = k/count
        x, h = l+(r-l)*t, h1+(h2-h1)*t
        box(STEEL, x-.031, x+.031, h-.18, h+height, d-.031, d+.031, near=(k%2==1 and k<count))
    # Split sloping guards to avoid camera volumes extending too high
    # above their low ends.
    sections = max(1, math.ceil(abs(h2-h1)/.65))
    for i in range(sections):
        start, stop = (l+(r-l)*k/sections for k in (i, i+1))
        h = max(h1+(h2-h1)*k/sections for k in (i, i+1))
        wall(min(start, stop)-.03, max(start, stop)+.03, d-.043, d+.043, h+height)


def stairs(x, sign, count, p, q):
    # Lower courses extend into the naturally sloping footway. Depending on
    # the terrain the first exposed tread changes. Both use the same profile.
    run, rise = .34, .1625
    outside = x + sign*count*run
    floor_at(min(x, outside), max(x, outside), p, q, x, floor, -sign*rise/run, rise)
    for i in range(count):
        u, v = x + sign*i*run, x + sign*(i+1)*run
        h = floor - rise*(i+1)
        cap(STEP, u, v, h, p, q, 7 if i%2 else 6)
        face(CREAM, min(u, v), max(u, v), -1, h, q)
        face(WALL, min(u, v), max(u, v), h-.12, h, q+.019, near=True)
        panel(WALL, [(u, h, p), (u, h, q), (u, h+rise, q), (u, h+rise, p)], 5)
    rail(x, outside, floor-.07, floor-count*rise, q-.04)
    rail(x, outside, floor-.07, floor-count*rise, p+.05, interval=1.6)


def landing(l, r, p, q):
    cap(STONE, l, r, floor, p, q)
    floor_at(l, r, p, q, l)
    face(CREAM, l, r, -1, floor, q)
    box(WALL, l, r, floor-.33, floor-.07, q+.007, q+.06)
    box(STEEL, l, r, floor-.11, floor-.06, q+.01, q+.089, 5, True)
    rail(l, r, floor, floor, q-.04, interval=1.52)
    # Lower skirting below the stainless guard.
    box(CREAM, l, r, floor, floor+.16, q-.15, q+.015)
    for i in range(1, 5):
        x = l+(r-l)*i/5
        face(WALL, x-.008, x+.008, -.5, floor-.33, q+.006, 6, True)


def portal(l, r, q, central):
    m = (l+r)*.5
    wall(l, r, z, z+.29, floor+3.24)
    # Recessed pairs with a return at each jamb, a narrow transom,
    # kick plates, steel handles and a reflective interior lobby strip.
    face(SEAL, l, r, floor, floor+3.23, z+.06)
    width = (r-l-.46)/6
    for k in range(6):
        u = l+.23+width*k
        v = u+width
        d = z+.14+(.03 if k in (1, 4) else 0)
        face(LOBBY if k in (1, 2, 3, 4) else GLASS, u, v, floor+.08, floor+2.38, d, 7 if k%2 else 6)
        face(GLASS, u, v, floor+2.43, floor+3.1, d)
        box(STEEL, u-.03, u+.03, floor, floor+3.13, z+.07, z+.22, 6)
        face(STEEL, u, v, floor+.014, floor+.14, z+.21, 5, True)
        if k in (1, 2, 3, 4):
            at = v-.13 if k%2 else u+.13
            box(STEEL, at-.026, at+.026, floor+.81, floor+1.54, z+.27, z+.32, near=True)
            face(CREAM, at-.012, at+.006, floor+.84, floor+1.49, z+.327, near=True)
            for h in (.89, 1.49):
                box(STEEL, at-.023, at+.023, floor+h, floor+h+.025, d, z+.28, near=True)
    for x in (l+.1, r-.1):
        box(CREAM if central else GREEN, x-.11, x+.11, floor, floor+3.4, z-.08, z+.41)
    for y in (2.36, 3.1):
        box(STEEL, l+.19, r-.19, floor+y, floor+y+.072, z+.05, z+.24)
    box(STEEL, l+.16, r-.16, floor-.015, floor+.025, z+.1, z+.39, 6)

    # The fascia wraps a short projecting canopy. No post blocks a doorway.
    ceiling = floor + 3.23
    wall(l-.34, r+.34, z, q, ceiling+.43, ceiling)
    box(SKY, l-.34, r+.34, ceiling+.015, ceiling+.43, z-.03, q)
    cap(SOFFIT, l-.34, r+.34, ceiling, z, q)
    face(STEEL, l-.32, r+.32, ceiling+.03, ceiling+.057, q+.007, 3, True)
    box(STEEL, l-.36, r+.36, ceiling+.4, ceiling+.46, q-.13, q+.03, near=True)
    for x in (m-(r-l)/3, m, m+(r-l)/3):
        cap(LIGHT, x-.63, x+.63, ceiling-.018, z+.94, z+1.12)
        box(SEAL, x-.719, x-.66, ceiling-.08, ceiling+.03, z, q-.16, 4, True)
    if central:
        for x in (m-2.42, m-.79, m+.65, m+2.34):
            box(CREAM, x-.49, x+.49, ceiling+.43, ceiling+1.22, z+1.28, z+1.87, 6)
            face(CONDENSER, x-.47, x+.47, ceiling+.48, ceiling+1.18, z+1.89)
            box(SEAL, x-.46, x+.46, ceiling+.43, ceiling+.51, z+1.26, z+1.91, 4, True)


def window_run(l, r, low, high, n, upper):
    # Recess the windows behind the piers. Upper runs are solid infill
    # with pairs of small unequal windows, not a glass curtain wall.
    pitch = (r-l)/n
    for k in range(n):
        x, y = l+pitch*k, l+pitch*(k+1)
        mid = (x+y)/2
        width = (.53 if k%4 else .73) if upper else pitch*.415
        bottom = low + (.77 if upper else 3.78)
        head = bottom + (1.14 if upper else 1.18)
        face(CREAM, x, y, floor if not upper else low, high, z+.028, 7 if k%4 else 6)
        face(WINDOW, mid-width, mid+width, bottom, head, z+.063, 4+(k%4))
        foot = floor+3.61 if not upper and -11.85 < x < -4.55 else low
        box(CREAM, x-.115, x+.115, foot, high+.08, z-.04, z+.48, 7)
        box(STEEL, mid-width-.03, mid+width+.03, bottom-.08, bottom+.012, z+.03, z+.18, 6, True)
        if not upper:
            face(STEEL, mid-width, mid+width, head-.28, head-.24, z+.084, 5, True)
            for t in (-.46, 0, .46):
                u = mid+t*width
                face(STEEL, u-.024, u+.024, bottom, head, z+.09, 7, True)
        else:
            face(STEEL, mid-.022, mid+.022, bottom, head, z+.085, 6, True)


# Long sky-blue roof bands and projecting stair house cap. Omit the
# old fictitious roof lettering, storefront brands and destination boards.
sill = west-.37
face(CREAM, left, b, -.96, sill+.1, z+.006)
face(CREAM, b, right, -.96, floor, z+.006)
for u in (.92, 1.79, 2.66):
    box(STEEL, u-.4, u+.4, 2.08, 3.18, z+.028, z+.095, 5, True)
    face(GLASS, u-.35, u+.35, 2.14, 3.12, z+.1)
window_run(left, a, floor, sill, 3, False)
window_run(a, b, floor, sill, 10, False)
window_run(a, b, west+.46, top-.69, 11, True)
box(SKY, left-.26, b+.26, sill-.31, west+.65, z-.03, z+.72)
box(SKY, a-.29, b+.24, top-.71, top+.76, z-.03, z+.75)
box(SKY, left-.26, left+.02, sill-.31, west+.65, -z, z-.03)
box(SKY, a-.29, a+.02, top-.71, top+.76, -z, z-.03)
for l, r, h in [(left, b, west+.65), (a, b, top+.76)]:
    box(STEEL, l-.25, r+.27, h-.01, h+.05, z+.63, z+.79, near=True)
    box(SEAL, l-.14, r+.23, h-1.47, h-1.41, z+.27, z+.69, 4, True)
box(SKY, -12.15, -4.52, top+2.86, top+3.26, -2.04, 6.04)
for u in (-10.63, -7.86, -5.91):
    box(CREAM, u-.08, u+.08, top+.16, top+2.88, 5.46, 5.62, near=True)

# A pitched green screen sits behind the west ramp, as seen from the bridge.
# Keep it separate from the railing and out of the clear walking width.
for l, r, y1, y2 in [(-29.2, -20, 3.01, 3.01), (-20, -11.8, 3.01, 5.09)]:
    panel(SCREEN, [(l, y1-1.62, 9.54), (r, y2-1.62, 9.54), (r, y2, 9.54), (l, y1, 9.54)])
    panel(SCREEN, [(l, y1, 9.54), (r, y2, 9.54), (r, y2+.29, 9), (l, y1+.29, 9)])
    strip(STEEL, l, r, y1, y2, 9.56, .03, .033)
    for t in (0, .25, .5, .75):
        x, y = l+(r-l)*t, y1+(y2-y1)*t
        box(STEEL, x-.025, x+.025, y-1.63, y, 9.53, 9.59, near=True)
wall(-29.2, -11.8, 9, 9.6, 5.16)

# Principal door approached along the facade from both sides.
landing(-11.8, -4.6, 9, 12.34)
portal(-11.8, -4.6, 11.93, True)
stairs(-4.6, 1, 15, 9.52, 12.34)
start, finish, low = -34.4, -11.8, -.32
floor_at(start, finish, 9.6, 12.34, finish, floor, (floor-low)/(finish-start))
panel(STONE, [(start, low, 12.34), (finish, floor, 12.34),
              (finish, floor, 9.6), (start, low, 9.6)])
for d in (9.6, 12.34):
    panel(CREAM, [(start, -1, d), (finish, -1, d), (finish, floor, d), (start, low, d)])
    rail(start, finish, low, floor, d, interval=1.52)
    strip(CREAM, start, finish, low+.06, floor+.06, d, .073, .076)
    strip(STEEL, start, finish, low+.88, floor+.88, d, .021, .019, True)

# East hall. The dark green arcade of the older photo has a blue cap and
# short secondary canopy in the view from 2017. No storefront lettering.
face(CREAM, b, right, floor, east, z+.014)
for k in range(7):
    u, v = b+4*k, b+4*k+4
    face(GLASS, u+.12, v-.12, floor+.04, floor+3.84, z+.074, 7-k%3)
    if not 18 < u < 24:
        box(GREEN, u-.135, u+.135, -.75, east, z-.06, z+.44)
    face(STEEL, u+1.96, u+2.04, floor+.08, floor+3.86, z+.106, 6, True)
    face(STEEL, u+.1, v-.1, floor+2.85, floor+2.92, z+.12, 6, True)
box(GREEN, b, right, floor+3.76, east-.11, z-.01, z+.49)
box(SKY, b, right+.05, east-.21, east+.59, z-.01, z+.63)
box(GREEN, right-.11, right+.13, -1, east+.52, z-.05, z+.45)
wall(b, right+.1, z, z+.45, east+.58)
landing(18, 24, 9, 12.34)
portal(18, 24, 11.9, False)
stairs(18, -1, 17, 9.57, 12.34)
stairs(24, 1, 16, 9.57, 12.34)

# Rear canopy and stationary coach positions come from the existing model.
# Low edges are flush enough to enter from either side of the apron.
cap(STONE, -1.5, 39.5, floor, -12.8, -9)
face(WALL, 39.5, -1.5, -1, floor, -12.8)
floor_at(-1.5, 39.5, -12.8, -9, 0)
for x in (-1.5, 39.5):
    panel(WALL, [(x, -1, -12.8), (x, -1, -9), (x, floor, -9), (x, floor, -12.8)])
rail(-1.5, 7.15, floor, floor, -12.76, interval=1.64)
box(CREAM, -1.56, -1.43, floor, floor+1.04, -12.8, -9)
wall(-1.56, -1.43, -12.8, -9, floor+1.04)
for i in range(8):
    x = .44 + 5.2*i
    cap(SOFFIT, x, x+3.18, floor+3.426, -12.97, -9.22)
    cap(LIGHT, x+.73, x+2.42, floor+3.41, -11.43, -11.3)


# Trimmed street trees visible on both sides of the eastern steps. Low
# faceted leaf pads and splayed branches leave the pedestrian route open.
def branch(base, tip, width):
    cap1, cap2 = [], []
    for k in range(5):
        u = math.tau*k/5
        for ring, origin, w in ((cap1, base, width), (cap2, tip, .67*width)):
            x, y, d = origin
            ring.append((x+w*math.cos(u), y, d+w*math.sin(u)))
    for i in range(5):
        panel(BARK, [cap1[i-1], cap1[i], cap2[i], cap2[i-1]])


def tuft(x, h, d, radius, angle, near):
    # Two offset rings, alternately nicked at the rim. Keep triangles
    # deterministic across Blender versions and across loading distances.
    rim, crown = [], []
    for k in range(7):
        t = angle + math.tau*k/7
        r = radius*(.96+.08*math.sin(k*2.4+angle))
        rim.append((x+r*math.cos(t), h+.038*math.sin(3*t), d+r*.83*math.sin(t)))
        crown.append((x+r*.73*math.cos(t+.18), h+.34*r, d+r*.62*math.sin(t+.18)))
    for i in range(7):
        panel(NEEDLE, [rim[i-1], rim[i], crown[i], crown[i-1]], 4+i%3, near)
        panel(NEEDLE, [crown[i-1], crown[i], (x, h+.56*radius, d)], 7-i%3, near)
        panel(NEEDLE, [rim[i-1], rim[i], (x, h-.32*radius, d)], 2+i%2, near)


def pine(x, d, h, angle):
    bend = (x+.29*math.sin(angle), h*.54, d-.07)
    tip = (x+.09, h, d)
    branch((x, -1, d), bend, .152)
    branch(bend, tip, .114)
    wall(x-.21, x+.21, d-.2, d+.19, h)
    tuft(*tip, 1.13, angle, False)
    for i in range(4):
        theta = angle+math.tau*i/4
        r = 1.07+.14*math.sin(theta)
        end = (x+r*math.cos(theta), h-.6-.19*i, d+.66*r*math.sin(theta))
        branch(bend, end, .076)
        tuft(*end, .81, theta, False)
        if i%2:
            tuft(end[0]+.39, end[1]+.1, end[2]-.29, .65, theta, True)


for i, u in enumerate((3.51, 6.57, 9.33, 32.55, 35.64, 39.2, 42.94)):
    pine(u, 11.18+.16*math.cos(i*2.3), 4.45+.24*math.sin(i*3.6)+.14*(i%4), i*2.1)


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= 17 or not 0 < tint <= 7:
            raise ValueError("Unknown Yeosu material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid terminal mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Yeosu")
    rows = []
    for poly,(vertices,slot,tint) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            if slot == NEEDLE:
                u, v = 18+round(s*.39), 2+round(t*.91)
            elif slot == BARK:
                u, v = 45+round(s*.24), 2+round(t*.91)
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Yeosu approaches","Close fittings"))]
target.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
