"""Surf cove and fan shaped wave pool of the wave park on Geobukseom, Siheung.

World frame: blender x east, y north, origin between the two pools.
The cove outline is the mapped one. The pier with its roofed machine deck and
forked beach end, the lagoon, the round pools, sand, rocks and turf follow a
satellite picture. Heights, the pier section, rails, beach furniture, palms and
swells are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import solid
from gen_hero_fort_ganghwa_gwangseongbo import Bay, Mat, Site, Vector, bpy, post, prism, rect, save, shade
from mathutils.geometry import delaunay_2d_cdt

r = Random(56)
OX, OZ = 170, -20
WATER, RIM = .3, .55


def at(points):
    return [(x-OX, OZ-z) for x, z in points]


# Clockwise seen from above in map axes, so counterclockwise after the flip.
COVE = at([(111.8, -34.5), (234.9, 119.7), (241.7, 122.6), (326, -18.2), (306.1, -44.7), (273.7, -77.6), (246.7, -98.4),
           (229.6, -101.3), (209.1, -98.6), (186.9, -88.7), (153.4, -68.6)])
# These are x, z of the model frame itself.
def here(points):
    return [(x, -z) for x, z in points]


LAGOON = here([(-188, -140), (-181, -108), (-176, -98), (-149, -98), (-140, -92), (-134, -82), (-130, -70), (-128, -44), (-125, -29), (-84, -27),
               (-83, -44), (-79, -56), (-68, -62), (-57, -72), (-49, -83), (-42, -92), (-52, -101), (-65, -113), (-75, -127), (-88, -136),
               (-112, -139), (-140, -139), (-165, -141)])
ROUND = here([(-39+13*cos(t*pi/7), -58+(12 if sin(t*pi/7) > 0 else 9)*sin(t*pi/7)) for t in range(14)])[::-1]
SPLASH = here([(-62+12*cos(t*pi/7), -39+12*sin(t*pi/7)) for t in range(14)])[::-1]
SAND = here([(-191, -144), (-188, -158), (-130, -164), (-80, -160), (-58, -150), (-38, -126), (-12, -112), (18, -102), (50, -99), (80, -90),
             (108, -72), (138, -42), (163, -6), (153, 5), (60, 0), (-56, -15), (-84, -24), (-100, -60), (-170, -120)])
TURF = [here([(163, -3), (172, 22), (171, 34), (142, 62), (128, 60), (124, 52), (156, 4)]), here([(112, 82), (127, 96), (110, 121), (92, 112)])]
PIER = here([(69, 142), (53, -50)])


def mix(a, b, t):
    t = max(0, min(1, t))
    return ''.join(f'{round(int(a[i:i+2], 16)*(1-t)+int(b[i:i+2], 16)*t):02x}' for i in (0, 2, 4))


def grow(poly, d):
    """Move every edge outward by d."""
    out, n = [], len(poly)
    for i in range(n):
        a, b, c = (Vector(poly[(i+k) % n]) for k in (-1, 0, 1))
        e, f = (b-a).normalized(), (c-b).normalized()
        u, v = Vector((e.y, -e.x)), Vector((f.y, -f.x))
        m = u+v
        k = min(2.2, 2/m.length_squared) if m.length > .2 else 1
        out.append(tuple(b+m*d*k))
    return out


def ring(mat, color, inner, outer, z0, z1):
    for i in range(len(inner)):
        j = (i+1) % len(inner)
        mat.toward(color, [(*inner[i], z0), (*outer[i], z1), (*outer[j], z1), (*inner[j], z0)], (*inner[i], 99))


def wall(mat, color, poly, lo, hi, out=True):
    for a, b in zip(poly, poly[1:]+poly[:1]):
        q = [(*a, lo), (*b, lo), (*b, hi), (*a, hi)]
        mat.face(color, q if out else q[::-1])


def axis(y):
    (ax, ay), (bx, by) = PIER
    return ax+(bx-ax)*(y-ay)/(by-ay)


def pool(water, poly, tone, step, z=WATER):
    """Water inside any outline, triangulated with corners coloured by tone(x, y)."""
    pts = [Vector(p) for p in poly]
    xs, ys = [p.x for p in pts], [p.y for p in pts]
    grid = []
    y = min(ys)+step/2
    while y < max(ys):
        x = min(xs)+step/2
        while x < max(xs):
            q = Vector((x, y))
            inside = sum((a.y > y) != (b.y > y) and x < a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y) for a, b in zip(pts, pts[1:]+pts[:1])) % 2
            if inside and min((q-p).length for p in pts) > step*.4:
                grid.append(q)
            x += step
        y += step
    verts, _, faces, *_ = delaunay_2d_cdt(pts+grid, [], [list(range(len(pts)))], 1, 1e-4)
    for f in faces:
        water.toward([tone(*verts[i]) for i in f], [(*verts[i], z) for i in f], (verts[f[0]].x, verts[f[0]].y, 99))


def cove_tone(x, y):
    d = abs(x-axis(y))
    beach = max(0, (y-22)/60)
    deep = max(0, 1-d/26)
    c = mix('4cb9c4', '8fd6cf', min(1, d/85))
    c = mix(c, '1d6d9c', deep*(1-beach*.9))
    return mix(c, 'cfe6d8', beach**1.5)


def swell(water, y0, side, reach, size, broken):
    """A wave leaving the pier and peeling towards the outer wall."""
    n, prev = 12, None
    for i in range(n+1):
        u = i/n
        x = axis(y0)+side*(4+reach*u)
        y = y0-reach*u*.42
        h = size*max(0, sin(pi*min(1, .12+u*.88)))**.7
        foam = max(0, 1-abs(u-broken)*2.6) if u > broken else max(0, 1-(broken-u)*1.3)
        section = [(-5.5, .0), (-2.2, .45), (0, 1), (.8, .55), (1.5, 0)]
        line = [(x+side*k*.35, y+k, WATER+.02+h*v) for k, v in section]
        tones = [mix('5fc3c9', 'eef4f0', foam*.8), mix('3fa5b6', 'f4f7f4', foam), mix('9adbd6', 'fbfcfa', .3+foam), mix('2f8ea6', 'f2f6f4', foam), mix('5fc3c9', 'e3f0ec', foam)]
        if prev:
            for k in range(4):
                a, b = prev
                water.toward([b[k], b[k+1], tones[k+1], tones[k]], [a[k], a[k+1], line[k+1], line[k]], (x, y, 99))
        prev = line, tones


def rail(steel, poly, z, every=6, closed=False):
    pairs = zip(poly, poly[1:]+poly[:1]) if closed else zip(poly, poly[1:])
    for a, b in pairs:
        a, b = Vector(a), Vector(b)
        n = max(1, round((b-a).length/every))
        for k in range(n):
            p = a.lerp(b, k/n)
            steel.box('8d959a', p.x, p.y, .07, .07, z, z+1.1)
        for h in (.55, 1.05):
            prism(steel, 'a9b0b3', (*a, z+h), (*b, z+h), .06, .06)


def pier(stone, steel, lamps, site):
    """South half: ribbed wave screens in the west and a roofed machine deck.
    North half: a narrow causeway that forks where it meets the beach."""
    a, b = (Vector(p) for p in PIER)
    d = (b-a).normalized()
    s = Vector((-d.y, d.x))     # to the west
    long = (b-a).length

    def p(t, u, z):
        q = a+d*t+s*u
        return (q.x, q.y, z)
    n, w, top, cut, wide = 56, 5.6, 2.35, 142, 2.2
    step = cut/n
    for m in (-1, 1):
        for k in range(n):
            t0, t1 = k*step+.12, (k+1)*step-.12
            tone = shade('5d9ab8', r.uniform(.92, 1.06))
            far = p(t0, m*99, 1)
            steel.toward([shade(tone, .7)]*2+[tone]*2, [p(t0, m*w, -.6), p(t1, m*w, -.6), p(t1, m*(w-.35), top), p(t0, m*(w-.35), top)], far)
            for h in (.75, 1.25, 1.75):
                e_ = m*(w+.02-(h+.6)*.119)
                steel.toward('2f5f7a', [p(t0+.2, e_, h), p(t1-.2, e_, h), p(t1-.2, e_-m*.02, h+.16), p(t0+.2, e_-m*.02, h+.16)], far)
        for k in range(n+1):
            prism(stone, 'aeb2ae', p(k*step, m*(w+.1), -.5), p(k*step, m*(w-.25), top), .24, .22)
        prism(stone, 'b9bdb9', p(0, m*(w-.3), top), p(cut, m*(w-.3), top), .5, .22)
        rail(steel, [p(0, m*(w-.3), 0)[:2], p(cut, m*(w-.3), 0)[:2]], top+.2, 5)
        # Causeway sides.
        stone.toward(['8f938f']*2+['b4b7b2']*2, [p(cut, m*wide, -.6), p(long, m*wide, -.6), p(long, m*(wide-.2), 1.3), p(cut, m*(wide-.2), top)], p(cut, m*99, 1))
        rail(steel, [p(cut, m*(wide-.35), 0)[:2], p(long-16, m*(wide-.35), 0)[:2]], 1.95, 5)
    stone.toward('a7a9a3', [p(0, -w, top+.05), p(cut, -w, top+.05), p(cut, w, top+.05), p(0, w, top+.05)], (0, 0, 999))
    stone.toward('b9bab4', [p(cut, -wide, top+.05), p(long, -wide, 1.3), p(long, wide, 1.3), p(cut, wide, top+.05)], (0, 0, 999))
    for t0, u, face in ((cut, w, 1), (0, w, -1)):
        stone.toward('9a9e9b', [p(t0, -u, -.6), p(t0, u, -.6), p(t0, u-.3, top), p(t0, .3-u, top)], p(t0+99*face, 0, 1))
    # Fork: two short ramps on to the sand round a wedge of beach.
    for m in (-1, 1):
        stone.toward('c3c1b6', [p(long, 0, 1.3), p(long, m*wide, 1.3), p(long+11, m*8.5, .6), p(long+13, m*4, .6)], (0, 0, 999))
        stone.toward('9b9a92', [p(long, m*wide, -.4), p(long+11, m*8.5, -.4), p(long+11, m*8.5, .6), p(long, m*wide, 1.3)], p(long, m*99, 0))
    # Hatches on the open west deck.
    for k in range(0, 37):
        steel.toward(shade('4d6370', r.uniform(.9, 1.15)), [p((k+x)*step, u, top+.09) for x, u in ((.15, 2.6), (.85, 2.6), (.85, 4.9), (.15, 4.9))], (0, 0, 999))
    # Roofed machine deck.
    r0, r1, e, i, z0, z1 = 3, 92, -5, 2.2, 4.9, 4.9
    arc = [(-1.4+4*cos(pi*k/6), z0-.1+1.5*sin(pi*k/6)) for k in range(7)]
    for k in range(24):
        t0, t1 = r0+(r1-r0)*k/24, r0+(r1-r0)*(k+1)/24
        # Curved blue-grey roof sheet.
        tone = shade('74909e', r.uniform(.95, 1.05))
        for (u0, h0), (u1, h1) in zip(arc, arc[1:]):
            steel.toward(tone, [p(t0, u0, h0), p(t1-.12, u0, h0), p(t1-.12, u1, h1), p(t0, u1, h1)], (0, 0, 999))
            steel.toward('4e6673', [p(t1-.12, u0, h0-.02), p(t1, u0, h0-.02), p(t1, u1, h1-.02), p(t1-.12, u1, h1-.02)], (0, 0, 999))
        for u, c in ((e+.3, '7c8788'), (i-.2, '69767a')):
            prism(steel, '5f6b6f', p(t0, u, top), p(t0, u, z0), .16, .16)
            lo = top+.05 if k % 3 else top+1.6
            steel.toward([shade(c, .8)]*2+[c]*2, [p(t0+.1, u, lo), p(t1, u, lo), p(t1, u, z0-.35), p(t0+.1, u, z0-.35)], p(t0, 99 if u > 0 else -99, 3))
        if k % 3 == 1:
            lamps.toward('fff0cf', [p(t0+.8, i-.1, z0-.9), p(t1-.8, i-.1, z0-.9), p(t1-.8, i-.1, z0-.6), p(t0+.8, i-.1, z0-.6)], p(t0, 99, 4))
    for t0, f in ((r0, -1), (r1, 1)):
        steel.toward('7c8788', [p(t0, e, top), p(t0, i, top)]+[p(t0, u, h) for u, h in arc], p(t0+f*99, 0, 3))
        steel.toward('46545a', [p(t0+f*.05, -2.4, top+.05), p(t0+f*.05, -.4, top+.05), p(t0+f*.05, -.4, top+2.2), p(t0+f*.05, -2.4, top+2.2)], p(t0+f*99, 0, 3))
    steel.toward('5a6467', [p(r0, e, z0-.1), p(r1, e, z0-.1), p(r1, i, z1-.1), p(r0, i, z1-.1)], (0, 0, -99))
    # Two service cabins half way along.
    for t0 in (103, 119):
        q = [p(t0, -3.4, 0)[:2], p(t0+7, -3.4, 0)[:2], p(t0+7, .2, 0)[:2], p(t0, .2, 0)[:2]]
        solid(stone, 'c5c4ba', q if (Vector(q[1])-Vector(q[0])).cross(Vector(q[2])-Vector(q[1])) > 0 else q[::-1], top, top+2.6)
        steel.toward('4c5b61', [p(t0+1, .25, top+.7), p(t0+6, .25, top+.7), p(t0+6, .25, top+2), p(t0+1, .25, top+2)], p(t0, 99, 3))
        site.block(q, top+2.6)
    for k in range(6):
        t0 = 98+k*17
        lamp = 4.6 if t0 < cut else 1.5
        q = p(t0, lamp, 0)
        steel.box('7d868a', q[0], q[1], .12, .12, 1.4, top+3.6)
        lamps.box('fff0cf', q[0], q[1], .34, .34, top+3.6, top+3.85)
    box = lambda t0, t1, u0, u1: [p(t0, u0, 0)[:2], p(t1, u0, 0)[:2], p(t1, u1, 0)[:2], p(t0, u1, 0)[:2]]
    site.block(box(0, cut, -w, w), top)
    site.block(box(r0, r1, e, i), z0)
    site.block(box(cut, long, -wide, wide), 1.3)
    site.floor(box(0, cut, -w, w), top+.05)

    def plane(t0, h0, t1, h1, u0, u1):
        g = (h1-h0)/(t1-t0)
        site.plane(box(t0, t1, u0, u1), (h0-g*(t0+a.x*d.x+a.y*d.y), g*d.x, g*d.y))
    plane(cut, top+.05, long, 1.3, -wide, wide)
    plane(long, 1.3, long+13, .55, -3.4, 3.4)


def mast(steel, lamps, stone, site, x, y, aim, h=22):
    """Floodlight mast with one bank of lamps turned to the water."""
    d = (Vector(aim)-Vector((x, y))).normalized()
    s = Vector((-d.y, d.x))
    stone.box('9b9d99', x, y, 1.1, 1.1, -.6, .9)
    post(steel, 'a4abae', x, y, [(.9, .24), (h, .12)], 7)
    for j in range(2):
        z = h-.2-j*.95
        a, b = Vector((x, y))-s*1.7, Vector((x, y))+s*1.7
        prism(steel, '6d767a', (*a, z), (*b, z), .12, .12)
        for k in range(4):
            c = a.lerp(b, (k+.5)/4)+d*.2
            q = [c-s*.33, c+s*.33]
            f = [(*q[0], z-.05), (*q[1], z-.05), (*(q[1]-d*.3), z+.5), (*(q[0]-d*.3), z+.5)]
            lamps.toward('f4f1e4', f, (*(c+d*50), z))
            g = [(v[0]-d.x*.2, v[1]-d.y*.2, v[2]) for v in f]
            steel.toward('4d565a', g, (*(c-d*50), z+9))
            steel.toward('5d666a', [f[2], f[3], g[3], g[2]], (x, y, 99))
    site.block(rect(x, y, .8, .8), h)


def parasol(steel, stone, x, y, z):
    tone = r.choice(['d8c49a', 'cdb487', 'e0d2b4'])
    steel.box('8a6b4b', x, y, .1, .1, z, z+2.4)
    n, k = 8, r.uniform(0, 1)
    for i in range(n):
        a, b = 2*pi*(i+k)/n, 2*pi*(i+1+k)/n
        stone.face(shade(tone, .9+.18*(i % 2)), [(x+1.7*cos(a), y+1.7*sin(a), z+2.2), (x+1.7*cos(b), y+1.7*sin(b), z+2.2), (x, y, z+2.95)])
        stone.face('6e6047', [(x+1.7*cos(b), y+1.7*sin(b), z+2.2), (x+1.7*cos(a), y+1.7*sin(a), z+2.2), (x, y, z+2.6)])
    for m in (-1, 1):
        prism(steel, 'e6e1d4', (x+m*.9, y-1.2, z+.3), (x+m*.9, y+.5, z+.32), .62, .1)
        prism(steel, 'e6e1d4', (x+m*.9, y+.5, z+.32), (x+m*.9, y+1., z+.8), .62, .08)


def tower(steel, stone, site, x, y, z):
    """Lifeguard seat on four legs."""
    for u in (-.7, .7):
        for v in (-.7, .7):
            prism(steel, 'b8a17a', (x+u*1.2, y+v*1.2, z), (x+u, y+v, z+2.4), .12, .12)
    steel.box('c7b083', x, y, 1.8, 1.8, z+2.3, z+2.42)
    for u in (-.8, .8):
        for v in (-.8, .8):
            steel.box('b8a17a', x+u, y+v, .09, .09, z+2.4, z+4.3)
    for m in (-1, 1):
        stone.toward('c8553f', [(x-1.2, y, z+4.75), (x+1.2, y, z+4.75), (x+1.2, y+m*1.2, z+4.2), (x-1.2, y+m*1.2, z+4.2)], (x, y+m*9, z+99))
        stone.toward('7d3a2d', [(x-1.2, y, z+4.7), (x+1.2, y, z+4.7), (x+1.2, y+m*1.2, z+4.15), (x-1.2, y+m*1.2, z+4.15)], (x, y, -99))
    prism(steel, 'b8a17a', (x, y-2., z), (x, y-.9, z+2.35), .8, .06)
    site.block(rect(x, y, 2, 2), z+2.4)


def rock(stone, x, y, size, h):
    """Boulder: two rings of uneven corners and a flat crown."""
    n = 9
    rings = [[(x+size*k*r.uniform(.8, 1.2)*cos(2*pi*i/n), y+size*.7*k*r.uniform(.8, 1.2)*sin(2*pi*i/n), z) for i in range(n)]
             for k, z in ((1.1, -.2), (.95, h*.55), (.5, h))]
    for low, high in zip(rings, rings[1:]):
        for i in range(n):
            c = shade('a79c89', r.uniform(.82, 1.1))
            stone.face(c, [low[i-1], low[i], high[i], high[i-1]])
    stone.face('b3a895', rings[2])


def palm(steel, stone, x, y, z):
    h, lean = r.uniform(5, 7), r.uniform(-.5, .5)
    prism(stone, '8a7760', (x, y, z), (x+lean, y+lean*.4, z+h), .34, .34, taper=.6)
    x, y, z = x+lean, y+lean*.4, z+h
    for i in range(8):
        t = 2*pi*i/8+r.uniform(-.2, .2)
        c, s, w = cos(t), sin(t), .42
        tone = shade('5c7340', r.uniform(.85, 1.2))
        line = [(0, .1), (1.3, .55), (2.7, -.5)]
        for (d0, z0), (d1, z1), w0, w1 in ((*line[:2], .1, w), (*line[1:], w, .05)):
            q = [(x+c*d0-s*w0, y+s*d0+c*w0, z+z0), (x+c*d0+s*w0, y+s*d0-c*w0, z+z0), (x+c*d1+s*w1, y+s*d1-c*w1, z+z1), (x+c*d1-s*w1, y+s*d1+c*w1, z+z1)]
            steel.toward(tone, q, (x, y, 99))
            steel.toward(shade(tone, .6), q, (x, y, -99))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone, steel = Mat('Concrete and sand', .88, .0), Mat('Water and steel', .22, .05)
    lamps = Mat('Flood lamp glow', .4, .0, (.9, .86, .74))
    site = Site(0)
    pool(stone, SAND, lambda x, y: 'd9c388', 60, .14)
    for poly, tone in zip(TURF, ('4f8a45', '5a9a48')):
        pool(stone, poly, lambda x, y: tone, 60, .12)
    # Cove: sand slopes along the two northern sides, straight walls to the apex.
    inner = []
    for x, y in COVE:
        k = 12 if y > 45 else 6 if y > 0 else 0
        v = Vector((axis(20)-x, 15-y)).normalized()*k
        inner.append((x+v.x, y+v.y))
    pool(steel, inner, cove_tone, 9)
    ring(stone, ['c6c2b4', 'ddd6c4', 'ddd6c4', 'c6c2b4'], inner, COVE, WATER-.02, RIM)
    for i, j in ((1, 2), (2, 3), (0, 1)):
        stone.toward('b4b6b1', [(*COVE[i], -.2), (*COVE[j], -.2), (*COVE[j], RIM), (*COVE[i], RIM)], (*PIER[1], 0))
    edge = grow(COVE, 4)
    ring(stone, ['c2beb2', 'b5b1a6', 'b5b1a6', 'c2beb2'], COVE, edge, RIM, RIM)
    wall(stone, '9c9a90', edge, -.9, RIM)
    for i, j in ((0, 1), (2, 3)):
        rail(steel, [grow(COVE, .5)[k] for k in (i, j)], RIM)
    pier(stone, steel, lamps, site)
    for y0, reach, size, broken in ((-62, 26, .8, .2), (-30, 48, 1.25, .35), (2, 66, 1.35, .6)):
        for side in (-1, 1):
            swell(steel, y0+(9 if side > 0 else 0), side, reach-(4 if side > 0 else 0), size, broken)
    # White water rolling onto the beach.
    for y, half in ((30, 58), (42, 42), (52, 26)):
        for m in (-1, 1):
            c = axis(y)
            pts = [(c+m*(7+(half-7)*t), y-9*t*t+r.uniform(-.8, .8)) for t in [i/7 for i in range(8)]]
            for p, q in zip(pts, pts[1:]):
                w = r.uniform(.8, 1.9)
                steel.toward(['f1f5f1', 'f1f5f1', 'bfe3da', 'bfe3da'], [(*p, WATER+.12), (*q, WATER+.12), (q[0], q[1]-w, WATER+.02), (p[0], p[1]-w, WATER+.02)], (*p, 99))

    # Lagoon with its deep trough in the south and a bay in the west, two round pools.
    def lagoon_tone(x, y):
        deep = max(0, min(1, (62-y)/20)) if x > -130 else max(0, 1-abs(y-103)/8)
        return mix(mix('d3ebe0', '6cc7cc', min(1, max(0, 140-y)/45)), '2b83ab', deep)
    wet = grow(LAGOON, -2.5)
    pool(steel, wet, lagoon_tone, 8)
    ring(stone, 'e2dcca', wet, LAGOON, WATER-.03, RIM-.08)
    for poly, tone in ((ROUND, 'a9ddd8'), (SPLASH, '7ec4cb')):
        steel.face(tone, [(*p, WATER) for p in grow(poly, -.4)])
        ring(stone, 'dcd6c8', grow(poly, -.4), poly, WATER-.03, RIM-.08)
    for poly, w in ((LAGOON, 1.6), (ROUND, 1.8), (SPLASH, 2.4)):
        out = grow(poly, w)
        ring(stone, ['d2cbb6', 'c9c1ab', 'c9c1ab', 'd2cbb6'], poly, out, RIM-.08, RIM-.08)
        wall(stone, 'a8a294', out, -.9, RIM-.08)
    stone.toward('41618a', [(*p, .17) for p in here([(-44, -92), (-10, -83), (4, -77), (-6, -68), (-24, -62), (-30, -72), (-42, -76)])], (0, 80, 99))
    # Wave chamber wall behind the trough.
    for k in range(10):
        x = -122+4.2*k
        stone.box(shade('b3b4ad', r.uniform(.94, 1.05)), x, 25, 4.1, 3.2, -.9, 2.6)
        steel.box('33454e', x, 26.64, 3, .1, WATER, 1.5)
    stone.box('8d918e', -103.1, 25, 42.4, 3.8, 2.6, 2.85)
    site.block(rect(-103.1, 25, 42.2, 3.4), 2.8)
    # Boulders with a slide at the lagoon and by the beach.
    for x, y, size, h in ((-133, 132, 4, 3.4), (-126, 129.5, 4.6, 2.6), (-118, 133, 5, 4.2), (-112, 131, 3.4, 2.2), (-62, 109, 4, 3.2), (-58, 102, 3.2, 2.2)):
        rock(stone, x, y, size, h)
        site.block(rect(x, y, size*1.5, size), h*.8)
    prism(steel, '5f9fb5', (-118, 131, 3.4), (-121, 122, .5), 1.3, .25)
    # Splash frame in the ring pool and a shade island in the round one.
    for u in (-3, 3):
        for v in (-2.5, 2.5):
            steel.box('8aa3ac', -62+u, 39+v, .22, .22, 0, 4.2)
    steel.box('c9a96a', -62, 39, 6.6, 5.6, 2.4, 2.6)
    for m in (-1, 1):
        stone.toward('c26d55', [(-66, 39, 5.4), (-58, 39, 5.4), (-58, 39+m*3.4, 4.1), (-66, 39+m*3.4, 4.1)], (-62, 39+m*20, 99))
        stone.toward('7d4a3d', [(-66, 39, 5.3), (-58, 39, 5.3), (-58, 39+m*3.4, 4), (-66, 39+m*3.4, 4)], (-62, 39, -99))
        prism(steel, '6aa7b8' if m > 0 else 'd0a659', (-62, 39+m*2.8, 2.4), (-62+m*2, 39+m*8, .5), 1.2, .2)
    site.block(rect(-62, 39, 6.6, 5.6), 5.4, 2.4)
    rock(stone, -40, 62, 3.4, 2.4)
    # Four masts, where their shadows cross the pool.
    centre = (axis(0), 0)
    for x, y in ((-34, -13), (-3, -52), (132, -28), (111, -62)):
        mast(steel, lamps, stone, site, x, y, centre)
    # Parasols in two rows and palms on the sand.
    walk = [Vector(p) for p in here([(-176, -150), (-130, -153), (-88, -150), (-68, -139), (-48, -118), (-20, -102), (10, -92), (44, -90), (78, -83), (104, -64), (130, -36), (150, -12)])]
    for a, b in zip(walk, walk[1:]):
        d = b-a
        s = Vector((-d.y, d.x)).normalized()
        n = max(1, round(d.length/9))
        for k in range(n):
            c = a.lerp(b, (k+.5)/n)
            parasol(steel, stone, c.x-s.x*2.6, c.y-s.y*2.6, .14)
            if k % 2 == 0:
                c = c+s*(3.2 if k % 4 else 4.6)
                palm(steel, stone, c.x, c.y, .1)
    for x, y in ((62, 74), (-78, 124)):
        tower(steel, stone, site, x, y, .3)
    save('siheung-wave-park', site, stone, steel, lamps)


if __name__ == '__main__':
    main()
