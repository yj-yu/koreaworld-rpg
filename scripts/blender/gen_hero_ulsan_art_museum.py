"""Ulsan Art Museum entry and forecourt. Run via gen-r7-busan-ulsan-details.mjs.

The r7 layout is in metres, with south along +Z. The exact path and ground
reference used by the simulation come from museum-site.mjs. All surfaces and
word strokes are constructed here or in the original r7 script. No external
images, fonts, icons or floor plans are consumed.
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
GLASS, DOOR, SHADOW, METAL, GUARD, CEILING, LAMP = range(1, 8)
PAVING, TREAD, STUD, GRANITE, BRONZE, WHITE, SPILL, STONE = range(8, 16)
Y = plan["court"]


def quad(points, slot, shade=7, fine=False, uv=(0, 0, 1, 1)):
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


def rod(start, end, radius, mat=METAL, fine=False, n=5):
    """Handrails and grab handles. Ends are seated in posts or returns."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * radius
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    for p, q in zip(ring, ring[1:] + ring[:1]):
        quad([a + p, a + q, b + q, b + p], mat, 7, fine)


def panes(a, b, face, y, h, bays, east=False):
    """Full width reflection, with the corner return in a second run."""
    def panel(p, q, depth, lo, hi, mat, shade=7, fine=False, **kw):
        if east:
            side(face+depth, p, q, lo, hi, mat, shade, fine, **kw)
        else:
            front(p, q, face+depth, lo, hi, mat, shade, fine, **kw)

    for i in range(bays):
        p, q = (a + (b-a)*k/bays for k in (i, i+1))
        u, v = ((k+23)/23 for k in (p, q)) if not east else (i/bays, (i+1)/bays)
        panel(p, q, 0, y, h, GLASS, 6 if i % 11 in (3, 4, 9) else 7, uv=(u, 0, v, 1))
        panel(p-.018, p+.018, .036, y, h, SHADOW)
        if east:
            front(face, face+.036, p+.018, y, h, METAL, 3, True)
        else:
            side(p+.018, face, face+.036, y, h, METAL, 3, True)
    panel(a, b, .042, y+.025, y+.108, METAL, 4)
    panel(a, b, .042, h-.88, h-.85, SHADOW, 6, True)
    panel(a, b, .042, h-.075, h, SHADOW)


panes(-23, -9.98, -27, 0, 3.5, 10)
panes(-2.12, 0, -27, 0, 3.5, 2)
panes(-47, -27, 0, 0, 3.5, 15, True)
panes(-23, 0, -27, 4.6, 7.4, 22)
panes(-63, -27, 0, 4.6, 7.4, 30, True)
front(-9.98, -2.12, -27.38, 2.8, 3.5, GLASS)
front(-9.98, -2.12, -27.38, 0, 2.8, SHADOW)
for x in (-9.98, -2.12):
    side(x, -27.38, -27, 0, 3.5, METAL, 3)
for x in (-9.95, -7.32, -4.46, -2.15):
    block(x-.062, x+.062, -27.38, -26.92, 0, 2.8, METAL, 5)
    front(x-.028, x+.028, -26.91, .04, 2.8, METAL, 7, True)
block(-10.02, -2.08, -27.41, -26.88, 2.74, 2.85, METAL, 5)
deck(-9.9, -2.2, -27.14, -27.07, 2.728, LAMP, down=True)
front(-9.98, -2.12, -27.01, 3.37, 3.49, SHADOW, 5)
for x, a, b in zip(plan["doors"], (-9.88, -7.25, -4.39), (-7.39, -4.53, -2.22)):
    front(a, b, -27.36, .04, 2.56, DOOR, uv=((a+9.9)/7.7, 0, (b+9.9)/7.7, 1))
    front(a, b, -27.32, .015, .12, METAL, 5)
    front(a, b, -27.32, 2.57, 2.74, METAL, 4)
    front(x-.035, x+.035, -27.31, .08, 2.57, METAL)
    front(a, b, -27.297, 1.24, 1.285, GUARD, 7, True)
    deck(a, b, -27.38, -27.095, .015, METAL, 6, True)
    # Paired stainless pulls, their two brackets and the closer under the head.
    for u in (x-.13, x+.13):
        rod((u, .72, -27.22), (u, 1.57, -27.22), .024, n=7)
        for y in (.75, 1.54):
            rod((u, y, -27.34), (u, y, -27.22), .019, fine=True)
        front(u-.04, u+.04, -27.23, 2.47, 2.58, SHADOW, 5, True)

# Deep eaves. Broad panels with integrated spill remain when the small recessed
# lights and seam details leave the draw range.
for y in (3.5, 7.4):
    for i in range(17):
        a = -25 + 26.6*i/17
        b = -25 + 26.6*(i+1)/17
        deck(a, b, -27, -25.22, y-.018, CEILING, 7 if i % 2 else 1, down=True)
        deck(a, a+.014, -27, -25.22, y-.029, SHADOW, 5, True, down=True)
        if i % 2:
            c = (a+b)/2
            deck(c-.14, c+.14, -26.26, -26.04, y-.035, SHADOW, fine=True, down=True)
            deck(c-.096, c+.096, -26.23, -26.07, y-.044, LAMP, fine=True, down=True)
    for j in range(12):
        z = -27 - j*3
        deck(0, 1.57, z-3, z, y-.018, CEILING, 4, down=True)
        deck(.72, .86, z-1.6, z-1.4, y-.042, LAMP, fine=True, down=True)


def guard(a, b, y, n, h=.89):
    """Glass lower panels with an open space below the stainless top rail."""
    def at(t, up):
        return (a[0]+t*(b[0]-a[0]), y+up, a[1]+t*(b[1]-a[1]))

    rod(at(0, 1.055), at(1, 1.055), .033, n=4)
    rod(at(0, .078), at(1, .078), .027, fine=True, n=4)
    for i in range(n):
        l, r = i/n, (i+1)/n
        quad([at(l, .078), at(r, .078), at(r, h), at(l, h)], GUARD, 6 if i%5==0 else 7)
        quad([at(l-.006/n, 0), at(l+.018/n, 0), at(l+.018/n, 1.06),
              at(l-.006/n, 1.06)], METAL, 7, True)
    rod(at(1, 0), at(1, 1.06), .024, fine=True, n=4)


for y in (4.6, 8.4):
    guard((-24.7, -25.5), (1.3, -25.5), y, 17, .7)
    guard((1.3, -25.5), (1.3, -45 if y == 4.6 else -64), y, 12 if y == 4.6 else 25, .7)
guard((-24.7, -27), (-24.7, -25.5), 8.4, 1, .7)
# Existing dark upper inscription is read against the softly lit white fascia.
for i in range(7):
    a, b = (-25+26.6*k/7 for k in (i, i+1))
    front(a+.02, b-.02, -25.181, 7.405, 8.395, STONE, min(7, 2+i))

# Upper plaza. The former unbroken planting strips are interrupted at the
# entrance axis. Keep the entire sill clear even on the highest ground sample.
def plaza(a, b, l, r, y, m, n, warm=False):
    for i in range(m):
        for j in range(n):
            x0, x1 = (a+(b-a)*k/m for k in (i, i+1))
            z0, z1 = (l+(r-l)*k/n for k in (j, j+1))
            deck(x0, x1, z0, z1, y, SPILL if warm and j == 0 else PAVING)


deck(-25, 14, -76, -27, 0, PAVING)
plaza(-25, 14, -27, 1, 0, 10, 6, True)
west, east, lip = plan["flights"][1][:3]
plaza(-25, 4, 1, 13, 0, 7, 3)
plaza(-25, west, 13, 44, 0, 6, 7)
plaza(4, 7, 1, 7.5, 0, 1, 2)
plaza(4, 15, 1, 13, Y, 3, 3)
plaza(west, east, 13, lip, Y, 2, 7)
plaza(east, 15, 13, 44, Y, 2, 7)
side(4, 7.5, 13, -4.7, 0, STONE, 5)
front(west, 4, 13, -4.7, 0, STONE, 6)
side(west, 13, 44, -4.7, 0, STONE, 5)
side(7, 1, 7.5, -4.7, 0, STONE)
front(7, 15, 1, -4.7, -.75, GLASS)
front(7, 15, 1, -.75, 0, STONE)
front(7, 15.6, 44, -4.7, Y, STONE, 5)
for i in range(8):
    x = 7+i
    front(x, x+.034, 1.035, Y, -.75, METAL, 5, True)
for j in range(10):
    z = 13+j*3.1
    side(west+.016, z, z+.025, Y, 0, METAL, 4, True)
    side(west+.021, z+.25, z+.92, -.59, -.54, LAMP, 4, True)
side(west+.023, 13, 44, -.63, -.61, SHADOW)
guard((4, 7.5), (4, 13), 0, 4)
guard((west, 13), (4, 13), 0, 2)
guard((west, 13), (west, 44), 0, 19)
guard((7, 1), (7, 7.5), 0, 5)
guard((7, 1), (14, 1), 0, 5)
guard((9.27, 26.91), (14.13, 26.91), Y+.45, 4, .62)
guard((9.27, 5.08), (9.27, 26.91), Y+.45, 12, .62)

# Upper flight and street flight, including risers, edge inlays, returns,
# support posts and tactile strips. Walkable heights are shared with the game.
for a, b, z, tread, rise, n, top in plan["flights"]:
    lower = z == lip
    end = z+n*tread
    bottom = top-n*rise
    for i in range(n):
        h = top-(i+int(lower))*rise
        t = z+i*tread
        deck(a, b, t, t+tread, h, TREAD, 7 if i%3 else 6)
        edge = t if lower else t+tread
        front(a, b, edge, h-rise if not lower else h, h if not lower else h+rise, STONE, 1)
        deck(a, b, t+tread-.046, t+tread-.022, h+.008, METAL, 3, True)
        side(b, t, t+tread, -4.5, h, STONE, 5)
        if lower:
            side(a, t, t+tread, -4.5, h, STONE, 4)
    if lower:
        front(a, b, end, -4.5, bottom, STONE, 3)
    for x in (a+.02, b-.02):
        if x < 5 and not lower:
            x = 4.12
        for f in (0, .5, 1):
            t = z+(end-z)*f
            y = top-(top-bottom)*f
            rod((x, y-.21, t), (x, y+.94, t), .028)
            rod((x, y-.193, t), (x, y+.036, t), .052, fine=True)
        for h in ((.94, .66) if lower else (.94, .66, .42, .19)):
            rod((x, top+h, z), (x, bottom+h, end), .032 if h == .94 else .015, fine=h < .94)
        for t, y, sign in ((z, top, -1), (end, bottom, 1)):
            r = t+.21*sign
            rod((x, y+.94, t), (x, y+.94, r), .033)
            rod((x, y+.94, r), (x, y+.66, r), .033)
            rod((x, y+.66, r), (x, y+.66, t), .021, fine=True)
    # Bottom street strip is set into the lowest tread, fully inside the site.
    for t, y in ((z-.52, top), (end-.32 if lower else end+.21, bottom)):
        for i in range(12 if lower else 6):
            x = a+(.08 if lower else .14)+i*.46
            deck(x, x+.45, t, t+.286, y+.012, STUD, fine=True)

# Bronze freestanding directional boards to the right of the pedestrian line.
# Keep only verified words on the JS lettering pass. No copied diagram.
for a, b in plan["boards"]:
    block(a, b, 34.4, 34.65, Y, Y+2.6, BRONZE)
    block(a-.02, b+.02, 34.37, 34.69, Y, Y+.048, SHADOW, fine=True)
    front(a+.03, b-.03, 34.66, Y+.08, Y+2.555, BRONZE, 4, True)
    front(a+.05, a+.059, 34.668, Y+.09, Y+2.55, METAL, 2, True)
front(9.15, 10.63, 34.665, Y+.57, Y+2.25, GRANITE, 5)
for i in range(10):
    y = Y+.64+i*.145
    front(9.24, 10.57, 34.679, y, y+.012, METAL, 3, True)
    front(9.26, 9.32, 34.681, y+.046, y+.081, STUD, 4, True)
    front(9.39, 9.9+.14*(i%4), 34.681, y+.052, y+.066, METAL, 4, True)
for x, y, dx, dy in ((7.705, Y+2.24, 0, .13), (7.675, Y+1.65, -.13, 0)):
    rod((x-dx, y-dy, 34.687), (x, y, 34.687), .014, WHITE, True, 4)
    for k in (-1, 1):
        rod((x, y, 34.687), (x-.48*dx+k*.41*dy, y-.48*dy-k*.41*dx, 34.687), .014, WHITE, True, 4)

# Actual bilingual entry name on black stone. Letter supports and the five
# recessed uplights are aligned to the standing Korean name in the photo.
block(7.08, 15.45, 44, 46.08, -4.15, Y, GRANITE)
for i in range(7):
    x = 7.97+1.0791*i
    rod((x, Y, 45.71), (x, Y+.48, 45.71), .023, SHADOW, n=4)
    deck(x-.073, x+.073, 45.64, 45.79, Y+.01, METAL, 4, True)
    if i:
        front(x-.515, x-.5, 46.091, Y-1, Y, SHADOW, 4, True)
for i in range(5):
    x = 8.08+i*1.105
    deck(x-.145, x+.145, 45.84, 46.04, Y+.013, METAL, 6, True)
    deck(x-.083, x+.083, 45.88, 46.0, Y+.022, LAMP, 7, True)


def caption():
    # Original vector strokes, six by eight units per glyph.
    strokes = {
        'U': '080110405158', 'L': '080050', 'S': '580804545000',
        'A': '002850 1242', 'N': '00085058', 'R': '0008585404 2450',
        'T': '0858 2820', 'M': '0008245850', 'E': '58080050 0444',
    }
    start = 7.79
    for ch in 'ULSAN ART MUSEUM':
        for path in strokes.get(ch, '').split():
            for j in range(0, len(path)-2, 2):
                p, q = (Vector((start+.027*int(path[k]), Y-.49+.025*int(path[k+1]), 46.108))
                        for k in (j, j+2))
                d = (q-p).normalized()*.014
                w = Vector((-d.y, d.x, 0))
                quad([p-d-w, q+d-w, q+d+w, p-d+w], WHITE, 7, True)
        start += .208 if ch != ' ' else .128


caption()


def make_mesh(quads, name):
    # Triangulate in Blender after building explicit flat normals and UV seams.
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for points, *_ in quads for x, y, z in points], [],
                     [tuple(range(4*i, 4*i+4)) for i in range(len(quads))])
    if mesh.validate(verbose=True):
        raise ValueError("Invalid Ulsan forecourt")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    uv = mesh.uv_layers.new(name="Museum swatches")
    for face in mesh.polygons:
        _, slot, _, (x, y, u, v) = quads[face.index]
        for j, (a, b) in zip(face.loop_indices, ((x, y), (u, y), (u, v), (x, v))):
            uv.data[j].uv = ((slot % 4 * 64 + 2 + a*59)/255, 1 - (slot//4 * 64 + 61 - b*59)/255)
    mesh.calc_loop_triangles()
    rows = []
    for j, loop in enumerate(mesh.loops):
        x, z, y = mesh.vertices[loop.vertex_index].co
        nx, nz, ny = mesh.polygons[j//4].normal
        u, v = uv.data[j].uv
        rows.append([x, y, -z, nx, ny, -nz, quads[j//4][2], round(255*u), round(255*(1-v))])
    return [rows, [j for tr in mesh.loop_triangles for j in tr.loops]]


meshes = [make_mesh(group, label) for group, label in zip(parts, ("Ulsan forecourt", "Fittings"))]
target.write_text(json.dumps(meshes, separators=(",", ":")))
