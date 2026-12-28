"""Visitor entrance and approach for the existing Chuncheon National Museum.

The paired vestibules, narrow white canopy, reflecting curtain wall,
rose stone, metal rails and paving are based on the two December 2023
exterior views cited in contributions/assets/chuncheon-national-museum.json.
The connections from the bridge to either game terrain, details, colours,
abstract ridges and lighting are modelled here without source images.
"""
import json
import sys
from math import cos, sin, pi, hypot
from pathlib import Path

import bpy

STONE, GLASS, LIGHT = range(3)
BRIGHT = 'ffdaa0'
INK, RIM, SILVER = '222b32', '4a5155', 'bac3c6'
path = Path(sys.argv[sys.argv.index('--')+1])
plan = json.loads(path.read_text())
vertices, polygons, finishes = [], [], []
close = set()


def face(tone, *points, mat=STONE):
    tones = [tone] * len(points) if isinstance(tone, str) else tone
    assert len(tones) == len(points)
    start = len(vertices)
    vertices.extend((round(x, 4), -round(z, 4), round(y, 4)) for x, y, z in points)
    polygons.append(tuple(range(start, len(vertices))))
    finishes.append((mat, tones))


def plane(x0, x1, y0, y1, z, tone, mat=STONE):
    face(tone, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat=mat)


def block(x0, x1, z0, z1, y0, y1, tone, sides='flrtb', mat=STONE):
    """Omit concealed faces, especially at joints between metal profiles."""
    assert x0 < x1 and z0 < z1 and y0 < y1
    p = [(x, y, z) for y in (y0, y1) for x, z in
         ((x0, z1), (x1, z1), (x1, z0), (x0, z0))]
    for k, idx in zip('fraltb', [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                                 (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]):
        if k in sides:
            face(tone, *(p[i] for i in idx), mat=mat)


def detailed(start):
    close.update(range(start, len(polygons)))


def floor(l, r, a, b, y, tone):
    face(tone, (l, y, a), (l, y, b), (r, y, b), (r, y, a))


def paving():
    # Split the paving at door and lamp pools. The guide strip is inlaid,
    # without a stack of overlapping textured surfaces.
    for l, r, a, b in plan['area']:
        xs = [l] + [u for u in (-24, -20.4, -18.2, -15.2, -13.2, -12.16,
                                -11.84, -10.8, -8.8, -5.8, -3.6, 1) if l < u < r] + [r]
        zs = [a] + [v for v in (13.22, 16.33, 18.62, 23, 26, 29.3, 33.7) if a < v < b] + [b]
        for i, (x, u) in enumerate(zip(xs, xs[1:])):
            for j, (z, v) in enumerate(zip(zs, zs[1:])):
                stone = ('aaa9a2', 'bcb7af', 'b7b4af', 'afafa9')[(i*3 + j*j) % 4]
                if -13.2 <= x < -10.8:
                    stone = 'e3b43e' if x == -12.16 else '6f777d'
                elif i in (0, len(xs)-2):
                    stone = '999b9a'
                floor(x, u, z, v, 0, stone)
    l, r, a, b, m = plan['ramp']
    top = (r-l)*m
    face(['a8aaa8', '969797', 'aaaba8', 'b9b6ae'],
         (l, 0, a), (l, 0, b), (r, top, b), (r, top, a))
    face('97948c', (l, -3, b), (r, -3, b), (r, top, b), (l, 0, b))
    # Hairlines belong to the closer model only.
    start = len(polygons)
    for i in range(23):
        z = 14.67 + i*.91
        l, r = (-17.38, -6.62) if z > 31 else (-29.82, 9.84)
        floor(l, r, z, z+.024, .012, '858789')
    for i in range(-10, 11):
        if i:
            x = -12+i*1.62
            floor(x, x+.024, 14.2, 35.75 if abs(i) <= 3 else 31, .011, '858789')
    for u in (-12.092, -11.935):
        floor(u, u+.024, 13.22, 35.75, .017, 'd8a735')
    detailed(start)


def flights():
    l, r, _, v = plan['bridge']
    step = plan['stairs']
    n, dz, dy = step['count'], step['tread'], step['rise']
    landing = step['landing']
    for x in (l, r):
        face('838687', (x, -6, 31), (x, -6, v), (x, 0, v), (x, 0, 31))
    for flight in range(2):
        h = -flight*n*dy
        z = v+flight*(n*dz+landing)
        for i in range(n):
            u, y = z+i*dz, h-i*dy
            plane(l, r, y-dy, y, u, '787672')
            floor(l, r, u, u+dz, y-dy, 'bbb7ae' if i % 2 else 'b6b2ab')
            for x in (l, r):
                face('948c82', (x, -6, u), (x, -6, u+dz), (x, y-dy, u+dz), (x, y-dy, u))
            start = len(polygons)
            floor(l, r, u+dz-.064, u+dz, y-dy+.012, 'dfd9cd')
            detailed(start)
        end, bottom = z+n*dz, h-n*dy
        if not flight:
            block(l, r, end, end+landing, -6, bottom, 'bcb5aa', 'lrt')
        else:
            plane(l, r, -6.3, bottom, end, '7d7670')
        for x in (l+.14, r-.14):
            for i in range(6):
                u = z+i*n*dz/5
                y = h-i*n*dy/5
                block(x-.054, x+.054, u-.055, u+.055, y-.18, y+.84, RIM, 'falr')
            def rail(a, b, p, q, tone):
                face(tone, (x-.067, a, p), (x-.067, b, q), (x+.067, b, q), (x+.067, a, p))
                for s in (x-.067, x+.067):
                    face(tone, (s, a-.092, p), (s, b-.092, q), (s, b, q), (s, a, p))
            rail(h+.86, bottom+.86, z, end, '858889')
            if not flight:
                rail(bottom+.86, bottom+.86, end, end+landing, '858889')
            start = len(polygons)
            for dh in (.3, .56):
                face('8d8881', (x, h+dh, z), (x, bottom+dh, end),
                     (x, bottom+dh+.051, end), (x, h+dh+.051, z))
                if not flight:
                    face('8d8881', (x, bottom+dh, end), (x, bottom+dh, end+landing),
                         (x, bottom+dh+.051, end+landing), (x, bottom+dh+.051, end))
            detailed(start)


paving()
flights()


def foyer():
    # The visitor lobby is set 2.6 m behind the stone. Return panels and a
    # continuous head avoid open seams even when viewed from the bench.
    plane(-28, 4, -3, 10.2, 11.59, '151921')
    for x in (-28, 4):
        face('8b7367', (x, 0, 14.2), (x, 0, 11.57), (x, 10.21, 11.57), (x, 10.21, 14.2))
    floor(-28, 4, 11.57, 14.2, 10.2, '7c6860')
    # Individual reflective panes. The band between them suggests the
    # outline of trees in the glass, with a clear, darker lobby below.
    zs = 11.63
    for i in range(16):
        x, r = -28+2*i+.041, -26+2*i-.041
        a = 5.08+1.32*sin(i*.24-.6)+.22*sin(i*2.34)
        b = 5.08+1.32*sin((i+1)*.24-.6)+.22*sin((i+1)*2.34)
        low = ('152027', '1b242f', '121c24', '18202d')[i % 4]
        hi = ('465364', '3d4955', '425062', '435263')[i % 4]
        plane(x, r, .08, 2.97, zs, [low, low, '10171e', '172028'], GLASS)
        face(['172029', '111d24', low, low], (x, 3.024, zs), (r, 3.024, zs),
             (r, b, zs), (x, a, zs), mat=GLASS)
        face([hi, hi, '283540', '303c4b'], (x, a, zs), (r, b, zs),
             (r, 10.18, zs), (x, 10.18, zs), mat=GLASS)
        start = len(polygons)
        block(x-.077, x, 11.6, 11.76, 0, 10.19, INK, 'flr')
        for j in range(4):
            y = .72+j*2.48
            plane(x, r, y, y+.036, zs+.036, '1d242b')
        detailed(start)
    # Relative heights and the total width are estimated from perspective.
    block(-19.01, -4.99, 11.61, 13.176, .012, 2.96, '20272d', 'flr')
    for x in (-19.028, -4.972):
        face(['36464e', '273644', '517481', '455461'],
             (x, .09, 11.68), (x, .09, 13.15), (x, 2.86, 13.15), (x, 2.86, 11.68), mat=GLASS)
    for middle in (-15.2, -8.8):
        for j in range(4):
            l = middle-3.14+j*1.57
            r = l+1.57
            tone = ('24383e', '2c4550', '284653', '213641')[j]
            plane(l, r, 0, 2.93, 13.196, '838987')
            shades = [tone, '2c4754', '568093', '3b5963'] if j in (1, 2) else [tone, '213743', '436780', tone]
            plane(l+.064, r-.064, .135, 2.41, 13.22, shades, GLASS)
            plane(l+.064, r-.064, 2.49, 2.856, 13.22, '334b5a', GLASS)
            start = len(polygons)
            block(l, l+.075, 13.19, 13.278, .022, 2.87, 'aaaead', 'flr')
            plane(l+.064, r-.064, 1.06, 1.135, 13.25, 'd1ccc4')
            plane(l+.073, r-.076, 2.332, 2.39, 13.249, BRIGHT, LIGHT)
            # Recessed reveal, floor reflection and the grey line of the
            # lobby behind each leaf. Darker side lights frame the door.
            plane(l+.076, r-.074, .143, .39, 13.244,
                  ['4e6670', '38525b', '18343d', '1a363f'], GLASS)
            plane(l+.077, r-.072, .416, .482, 13.247, '7a6a57')
            if j in (0, 3):
                a = l+.255 if j == 0 else r-.43
                plane(a, a+.164, .59, 2.12, 13.241, '172127')
                plane(a+.16, a+.19, .59, 2.12, 13.242, 'be9f7a')
            else:
                plane(l+.081, r-.081, 1.93, 1.98, 13.239, '665a4a')
                for i in range(3):
                    a = l+.18+i*.43
                    plane(a, a+.18, 1.91, 1.957, 13.255, BRIGHT, LIGHT)
            # Reflections and the small pull at the inner edge of each leaf.
            w = (middle+j*1.57+14.21)*.198
            offset = l+.103+(w % .66)
            face('577581', (offset, 2.31, 13.252), (offset, 2.159, 13.252),
                 (offset+.513, 1.18, 13.252), (offset+.602, 1.18, 13.252), mat=GLASS)
            x = r-.21 if j < 2 else l+.21
            block(x-.017, x+.017, 13.232, 13.279, .76, 1.46, SILVER, 'flr')
            detailed(start)
        block(middle-3.18, middle+3.18, 13.15, 13.28, 2.84, 2.97, 'a7aaa5', 'fb')
        floor(middle-2.98, middle+2.98, 13.24, 14.12, .014, '494e50')
    start = len(polygons)
    for x in (-18.38, -12, -5.62):
        width = .25 if x == -12 else .112
        block(x-width, x+width, 13.14, 13.28, .03, 2.835, '263136', 'flr')
        plane(x-width+.03, x-width+.068, .05, 2.81, 13.291, SILVER)
    detailed(start)
    for x, z in plan['posts']:
        block(x-.12, x+.12, z-.12, z+.12, 0, 2.95, 'bfc3c1', 'fral')
    block(-20.48, -3.52, 11.61, 16.18, 2.94, 3.43, 'e6e5e0')
    block(-20.49, -3.51, 11.61, 16.21, 2.95, 3, '969998', 'frl')
    start = len(polygons)
    for x in range(-20, -3, 2):
        block(x-.015, x+.015, 11.64, 16.17, 2.908, 2.94, 'a4a3a0', 'b')
        plane(x-.009, x+.009, 3.018, 3.42, 16.204, 'acb0b0')
    for x in (-18.5, -16.8, -15.2, -13.6, -10.4, -8.8, -7.2, -5.5):
        for z in (13.54, 15.67):
            block(x-.19, x+.19, z-.10, z+.10, 2.912, 2.939, '756e65', 'b')
            block(x-.14, x+.14, z-.065, z+.065, 2.881, 2.91, BRIGHT, 'fb', LIGHT)
    detailed(start)


def south_bays():
    # Two frosted, deeply recessed window fields. Keep dark openings in
    # the glass blocks. No shop signs or additional doors.
    for x in (5.2, 13.1):
        plane(x, x+6.4, .042, 4.637, 13.84, '7e9090')
        for i in range(3):
            l = x+.74+i*1.99
            plane(l, l+.85, .055, 3.06, 13.95, '202b2f')
        start = len(polygons)
        for i in range(16):
            for j in range(12):
                if i % 5 in (2, 3) and j < 8:
                    continue
                l, a = x+i*.4+.012, .08+j*.377
                pale = ('cddada', 'b0c6c8', 'b5c8c7')[(i*7+j+i*j) % 3]
                plane(l, l+.368, a, a+.343, 13.99, ['8b9f9e', pale, 'd6e5e5', pale], GLASS)
        detailed(start)


def display(x, palette):
    # A pair of original, unlettered hanging panels. No photographed artwork.
    y, z = 2.44, 14.34
    plane(x, x+5.42, y, y+7.44, z, [palette[0], palette[1], palette[1], palette[0]])
    block(x-.047, x+5.467, z-.06, z+.06, y+7.44, y+7.51, '82898b', 'ftb')
    for i in range(2):
        path = (0, .35, .77, .88, .61, .49, .34, .29, .52, .38, .34, 0) if i else \
               (.57, .69, .81, .86, .79, .81, .92, .88, .71, .58, .39, .45)
        for j in range(len(path)-1):
            a, b = x+5.42*j/11, x+5.42*(j+1)/11
            f = z+.021+i*.023
            face(palette[2+i], (a, y, f), (b, y, f),
                 (b, y+.46+path[j+1]*(5.7-2.8*i), f), (a, y+.46+path[j]*(5.7-2.8*i), f))


foyer()
south_bays()
display(-40.8, ['242732', '394152', '566969', 'a1b6aa'])
display(-35.2, ['e1d8cb', 'ece6db', 'a28980', '805449'])


def guardrails():
    for x, z, u, v in plan['guards']:
        n = max(2, round(hypot(x-u, z-v)/1.91))
        for h, w in ((1.139, .08), (.087, .09)):
            block(min(x,u)-w, max(x,u)+w, min(z,v)-w, max(z,v)+w, h-.042, h+.041,
                  '858582' if h > .3 else '696764', 'fatb' if x != u else 'lrbt')
        for j in range(n+1):
            a, b = x+(u-x)*j/n, z+(v-z)*j/n
            # Skip the shared ends of the runs.
            key = round(a, 4), round(b, 4)
            if key in seen:
                continue
            seen.add(key)
            block(a-.051, a+.051, b-.051, b+.051, 0, 1.13, '686862', 'fral')
        start = len(polygons)
        for h in (.22, .395, .57, .745, .92):
            if x == u:
                face('8a8780', (x, h, z), (x, h, v), (x, h+.038, v), (x, h+.038, z))
            else:
                plane(min(x, u), max(x, u), h, h+.038, z, '8a8780')
        detailed(start)


def lamp(x, z):
    block(x-.066, x+.066, z-.066, z+.066, 0, 6.31, 'bfc0bd', 'fral')
    block(x-1.09, x+1.09, z-.106, z+.106, 6.31, 6.4, 'c9cac6', 'fraltb')
    for dx in (-.81, .81):
        block(x+dx-.27, x+dx+.27, z-.107, z+.107, 6.23, 6.31, BRIGHT, 'fab', LIGHT)
    start = len(polygons)
    for dx in (-.4, .4):
        # Unlettered fabric on the real two-sided mounts.
        left, r = x+dx-.269, x+dx+.269
        plane(left, r, 2.28, 4.08, z, 'e5e3d9' if dx < 0 else '77a9aa')
        face('a3c1bf', (left, 2.28, z+.02), (r, 2.28, z+.02), (left, 3.69, z+.02))
        block(left, r, z-.045, z+.045, 4.08, 4.14, SILVER, 'fbt')
    block(x-.095, x+.095, z-.095, z+.095, 0, .76, RIM, 'fralt')
    detailed(start)


seen = set()
guardrails()
for spot in plan['lamps']:
    lamp(*spot)


def bench(x, z):
    block(x-1.25, x+1.25, z-.35, z+.35, .34, .41, '8a614b', 'fraltb')
    for u in (-1, 1):
        block(x+u-.041, x+u+.041, z-.31, z+.3, 0, .34, RIM, 'fa')
    start = len(polygons)
    for j in range(5):
        p = z-.32+j*.13
        block(x-1.24, x+1.24, p, p+.107, .41, .441, 'b88c62', 'ft')
    for dx in (-1, 1):
        block(x+dx-.041, x+dx+.041, z-.31, z+.3, 0, .34, RIM, 'rl')
        block(x+dx-.034, x+dx+.034, z-.31, z-.24, .43, .75, RIM, 'fral')
    for h in (.491, .63):
        block(x-1.243, x+1.243, z-.33, z-.25, h, h+.103, '956248', 'fraltb')
    detailed(start)


def crown(x, y, z, r, h, seed, tone, n=8):
    # A coarse asymmetric spray, low by the bridge and higher to either side.
    ring = [(x+cos(i*2*pi/n)*r*(1+.136*cos(i*11+seed)),
             y+.158*h*sin(i*6.8+seed), z+sin(i*2*pi/n)*r) for i in range(n)]
    for i, p in enumerate(ring):
        q = ring[(i+1) % n]
        face([tone[0], tone[1], tone[2]], p, q, (x+r*.13, y+h*.58, z))
        face([tone[0], tone[1], tone[0]], q, p, (x, y-h*.45, z))


def tub(x, z, index):
    block(x-.25, x+.25, z-.771, z+.771, .04, .4, '989699', 'fralt')
    start = len(polygons)
    block(x-.27, x+.27, z-.78, z+.78, .403, .46, 'bbb8b3', 'fralt')
    floor(x-.221, x+.221, z-.722, z+.722, .479, '40332e')
    for i in range(4):
        a = z-.53+i*.35
        crown(x, .62, a, .223, .396+.083*sin(i+index), i+index,
              ['593e2b', '905c2f', 'ab7852'], 6)
        for j in range(3):
            p = x-.103+j*.118
            face(['63452e', '74523b', 'bc794c'], (p, .5, a+.09), (p+.06, .5, a+.16),
                 (p+.092*sin(index+j), .93+.07*sin(i-j), a+.09))
    detailed(start)


def tree(x, shift, z):
    block(x-.197, x+.197, z-.197, z+.197, -2.11, 5.1, '55402c', 'fral')
    crown(x, 4.42+shift, z, 2.49, 4.16, x, ['473e2d', '655738', '8b663e'])
    start = len(polygons)
    for i in range(12):
        a = i*2.4
        r = 1.86 if i < 8 else .99
        top = 4.21+shift+i*.16+.37*sin(i)
        u, v = x+cos(a)*r, z+sin(a)*r
        face('664f36', (x-.136, top-1.86, z), (x+.136, top-1.65, z+.022), (u, top, v))
        palette = ['654933', '835933', 'b2743f'] if i % 2 else ['51472f', '694e32', '94613d']
        crown(u, top, v, 1.44, 2.49, x+i, palette, 7)
    detailed(start)


for spot in plan['seats']:
    bench(*spot)
for i, spot in enumerate(plan['tubs']):
    tub(*spot, i)
for spot in plan['grove']:
    tree(*spot)


# Form an editable Blender mesh and bake Blender's loop order and colour
# splits. Use RGB swatches verbatim so the pre-existing glow rows stay exact.
mesh = bpy.data.meshes.new('Chuncheon visitor bridge and rose stone galleries')
mesh.from_pydata(vertices, [], polygons)
if mesh.validate(verbose=True):
    raise RuntimeError('Invalid portal geometry')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))
style = mesh.attributes.new('finish', type='INT', domain='FACE')
for i, (bucket, _) in enumerate(finishes):
    style.data[i].value = bucket
rgb = mesh.color_attributes.new(name='surface', type='BYTE_COLOR', domain='CORNER')
for poly, (_, palette) in zip(mesh.polygons, finishes):
    for i, tone in zip(poly.loop_indices, palette):
        rgb.data[i].color_srgb = [v/255 for v in bytes.fromhex(tone)] + [1]
style = mesh.attributes['finish']
mesh.calc_loop_triangles()
output = []
for t in mesh.loop_triangles:
    if t.area < 1e-6:
        raise RuntimeError(f'Degenerate face {t.polygon_index}')
    pts = []
    for i, j in zip(t.vertices, t.loops):
        x, y, z = mesh.vertices[i].co
        c = bytes(round(255*v) for v in rgb.data[j].color_srgb[:3]).hex()
        pts.append([round(x, 4), round(z, 4), round(-y, 4), '#'+c])
    output.append([style.data[t.polygon_index].value, *pts, t.polygon_index in close])
path.write_text(json.dumps(dict(triangles=output), separators=(',', ':')))
