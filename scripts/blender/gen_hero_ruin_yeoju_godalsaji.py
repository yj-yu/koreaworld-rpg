"""Octagonal stone stupa of the Godalsa temple site, Yeoju (early Goryeo).

Metres, Blender -Y south, downhill. A lotus base, a middle stone with a turtle
head and four dragons in cloud, a lotus support, an octagonal body with door,
lattice and guardian panels, a thick roof with raised corner flowers and a small
canopy stone. The carvings are plain relief masses. The total height of 3.4 m is
published; the split between the tiers, the
terrace, the rope fence and the ground lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/ruin-yeoju-godalsaji.glb'
G = .34  # Terrace top above the ground at the centre.
rng = Random(4)


def tone(c, amount=.05):
    t = 1+rng.uniform(-amount, amount)
    return bytes(max(0, min(255, round(v*t))) for v in bytes.fromhex(c)).hex()


def octagon(r, turn=pi/8):
    """Corner radius r, a flat face to the south."""
    return [(r*cos(turn+k*pi/4), r*sin(turn+k*pi/4)) for k in range(8)]


def lathe(rings, colors, n=8, turn=pi/8, wave=None):
    """Join rings of (radius, height). wave(i, ring) bends the corners upward."""
    pts = [[(r*cos(turn+2*pi*k/n), r*sin(turn+2*pi*k/n), z+(wave(k, j) if wave else 0))
            for k in range(n)] for j, (r, z) in enumerate(rings)]
    for j, (a, b) in enumerate(zip(pts, pts[1:])):
        for k in range(n):
            stone.face([colors[j]]*2+[colors[j+1]]*2, [a[k-1], a[k], b[k], b[k-1]])


def petals(n, turn, r0, z0, r1, z1, width, c, bulge=.05):
    """Carved lotus petals between two heights, each a raised pointed shell."""
    for k in range(n):
        a = turn+2*pi*k/n
        u, v = (cos(a), sin(a)), (-sin(a), cos(a))

        def p(s, t, lift):
            r = r0+(r1-r0)*t+lift
            return (u[0]*r+v[0]*s, u[1]*r+v[1]*s, z0+(z1-z0)*t)
        prof = [(0, .34), (.35, .5), (.7, .42), (1, .05)]
        for (t0, w0), (t1, w1) in zip(prof, prof[1:]):
            m0, m1 = bulge*sin(pi*min(1, t0+.15)), bulge*sin(pi*min(1, t1+.05))+.012
            for s in (1, -1):
                q = [p(0, t0, m0+.01), p(s*w0*width, t0, .008), p(s*w1*width, t1, .008), p(0, t1, m1)]
                up = z1 > z0
                stone.face([tone(c), '7f7a6e', '7f7a6e', tone(c)], q if (s > 0) == up else q[::-1])


def blob(c, x, y, z, rx, ry, rz, n=8, m=5, yaw=0):
    """Rounded carved mass."""
    ca, sa = cos(yaw), sin(yaw)

    def p(i, j):
        t, f = pi*j/m-pi/2, 2*pi*i/n
        a, b = rx*cos(t)*cos(f), ry*cos(t)*sin(f)
        return (x+a*ca-b*sa, y+a*sa+b*ca, z+rz*sin(t))
    for j in range(m):
        for i in range(n):
            q = [p(i, j), p(i+1, j), p(i+1, j+1), p(i, j+1)]
            if j == 0:
                q = [q[0], q[2], q[3]]
            elif j == m-1:
                q = q[:3]
            stone.face([tone(c, .03)]*len(q), q)


def tube(c, path, radii, n=6):
    """Dragon bodies and cloud scrolls, swept with horizontal and vertical radii."""
    rings = []
    for i, (x, y, z) in enumerate(path):
        a = path[max(0, i-1)]
        b = path[min(len(path)-1, i+1)]
        dx, dy, dz = b[0]-a[0], b[1]-a[1], b[2]-a[2]
        d = (dx*dx+dy*dy+dz*dz)**.5
        dx, dy, dz = dx/d, dy/d, dz/d
        l = (x*x+y*y)**.5
        ox, oy = x/l, y/l
        k = ox*dx+oy*dy
        o = (ox-k*dx, oy-k*dy, -k*dz)
        m = sum(v*v for v in o)**.5
        o = tuple(v/m for v in o)
        s = (dy*o[2]-dz*o[1], dz*o[0]-dx*o[2], dx*o[1]-dy*o[0])
        rings.append([tuple(q+radii[i]*(cos(2*pi*j/n)*o[e]+sin(2*pi*j/n)*s[e]) for e, q in enumerate((x, y, z)))
                      for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            stone.face(tone(c, .04), [a[j-1], a[j], b[j], b[j-1]])
    stone.face(c, rings[0][::-1])
    stone.face(c, rings[-1])


def base():
    z = G
    # Broad ground slab built of eight stones, then two steps.
    for k in range(8):
        o, i = octagon(1.62), octagon(.6)
        stone.face(tone('a19a8b', .08), [(*o[k-1], z+.17), (*o[k], z+.17), (*i[k], z+.17), (*i[k-1], z+.17)])
        Bay(o[k-1], o[k]).panel(stone, tone('989183', .08), .008, Bay(o[k-1], o[k]).width-.016, z-.25, z+.17)
    lathe([(1.36, z+.17), (1.36, z+.24), (1.3, z+.24), (1.3, z+.31), (1.2, z+.31)], ['958f82', 'a9a294', 'a9a294', 'a9a294', 'b0a99a'])
    # Lower stone: two recessed panels on every face.
    z += .31
    plan = octagon(1.2)
    solid(stone, 'a59e8f', octagon(1.16), z, z+.36)
    for k in range(8):
        b = Bay(plan[k-1], plan[k])
        w = b.width
        b.panel(stone, 'aaa394', 0, w, z, z+.07)
        b.panel(stone, 'aaa394', 0, w, z+.29, z+.36)
        for u, l in ((0, .06), (w/2-.03, .06), (w-.06, .06)):
            b.panel(stone, 'aaa394', u, l, z+.07, z+.29)
        for u in (.06, w/2+.03):
            l = w/2-.09
            b.panel(stone, ['777266']*2+['6b665c']*2, u, l, z+.07, z+.29, -.035)
            # Pointed arch hood and a small flower in the panel.
            stone.face('a59e8f', [b.at(u, z+.29), b.at(u, z+.2), b.at(u+l*.25, z+.255), b.at(u+l/2, z+.235), b.at(u+l*.75, z+.255), b.at(u+l, z+.2), b.at(u+l, z+.29)])
            x, y, h = b.at(u+l/2, z+.14, -.02)
            blob('a8a192', x, y, h, .055, .055, .04, 6, 4)
    lathe([(1.2, z+.36), (1.27, z+.38), (1.27, z+.45), (1.22, z+.47), (.93, z+.66), (.86, z+.67), (.86, z+.71)],
          ['8c8679', 'aaa394', 'b0a99a', 'aaa394', 'a69f90', 'b0a99a', 'b0a99a'])
    petals(8, 0, 1.13, z+.46, .84, z+.66, .62, 'b5ae9f')
    petals(8, pi/8, 1.2, z+.46, .86, z+.66, .5, 'b0a99a')
    return z+.71


def dragons(z):
    """Middle stone, .78 m high: a turtle at the front and four winding dragons."""
    h = .8
    lathe([(.86, z), (.86, z+.06), (.78, z+.08), (.74, z+.12), (.72, z+h/2), (.74, z+h-.12), (.8, z+h-.07), (.88, z+h-.05), (.88, z+h)],
          ['aaa394', 'aaa394', '7f796d', '777166', '7d776b', '777166', '9a9385', 'aaa394', 'aaa394'], 16, 0)
    # Clouds fill the ground between the bodies.
    for k in range(34):
        a = 2*pi*k/34+rng.uniform(-.06, .06)
        t = rng.uniform(.17, h-.17)
        r = .755
        blob(tone('989183', .07), r*cos(a), r*sin(a), z+t, .035+.02*rng.random(), .1, .055, 6, 4, a)
    for k in range(4):
        side = 1 if k % 2 else -1
        a0 = pi/4+k*pi/2
        path, radii = [], []
        for i in range(15):
            t = i/14
            a = a0+side*(.62-1.2*t)
            path.append(((.79+.05*sin(t*9))*cos(a), (.79+.05*sin(t*9))*sin(a), z+h/2+.2*sin(t*7.2+k)*(1-.3*t)))
            radii.append(.035+.055*sin(pi*min(1, t*.8+.12)))
        tube('b0a99a', path, radii)
        # Head with snout, brow and horns, turned outward.
        x, y, w = path[-1]
        a = a0+side*(.62-1.2)
        r = 1.0
        blob('b8b1a2', .88*cos(a), .88*sin(a), w, .14, .12, .11, 8, 5, a)
        blob('b0a99a', r*cos(a), r*sin(a), w-.02, .1, .075, .055, 8, 4, a)
        for e in (1, -1):
            b = a+e*.1
            blob('beb7a8', .97*cos(b), .97*sin(b), w+.08, .035, .035, .035, 6, 4)
            tube('a59e8f', [(.86*cos(b), .86*sin(b), w+.09), (.8*cos(a+e*.2), .8*sin(a+e*.2), w+.17), (.8*cos(a+e*.3), .8*sin(a+e*.3), w+.16)], [.03, .022, .008], 5)
        # Clawed leg.
        i = 7
        x, y, w = path[i]
        a = a0+side*(.62-.6)
        tube('aaa394', [(x, y, w), (.92*cos(a+side*.12), .92*sin(a+side*.12), w-.1), (.88*cos(a+side*.24), .88*sin(a+side*.24), w-.19)], [.05, .04, .045], 5)
    # The turtle looks south, with a curved shell edge behind the head.
    blob('a39c8d', 0, -.76, z+.33, .36, .2, .24, 12, 6)
    for k in range(5):
        a = -pi/2+(k-2)*.2
        blob('b0a99a', .955*cos(a), .955*sin(a), z+.42-.03*abs(k-2), .05, .05, .05, 6, 4)
    tube('b0a99a', [(0, -.86, z+.3), (0, -1.0, z+.36), (0, -1.1, z+.42)], [.1, .095, .09], 8)
    blob('bab3a4', 0, -1.17, z+.44, .105, .15, .1, 10, 6)
    for e in (1, -1):
        blob('8a8477', e*.075, -1.23, z+.48, .025, .025, .025, 6, 4)
        blob('aaa394', e*.27, -.93, z+.13, .1, .11, .05, 8, 4)
    return z+h


def support(z):
    lathe([(.8, z), (.8, z+.05), (.88, z+.07), (1.17, z+.33), (1.2, z+.36), (1.2, z+.44), (1.02, z+.44), (1.02, z+.48), (.97, z+.48), (.97, z+.52), (.92, z+.52), (.92, z+.56), (.7, z+.56)],
          ['8c8679', '8c8679', '928c7e', 'a59e8f', 'aaa394']+['b2ab9c']*8)
    petals(8, 0, .8, z+.07, 1.06, z+.35, .72, 'b5ae9f', .06)
    petals(8, pi/8, .88, z+.07, 1.15, z+.35, .56, 'aea798', .04)
    return z+.56


def body(z):
    h, plan = .74, octagon(.84)
    solid(stone, '9d9688', octagon(.8), z, z+h)
    for k in range(8):
        b = Bay(plan[k-1], plan[k])
        w = b.width
        for u in (0, w-.075):
            b.panel(stone, tone('b2ab9c'), u, .075, z, z+h)
        b.panel(stone, 'b2ab9c', .075, w-.15, z+h-.08, z+h)
        b.panel(stone, 'b2ab9c', .075, w-.15, z, z+.05)
        b.panel(stone, ['a8a192']*2+['938c7e']*2, .075, w-.15, z+.05, z+h-.08, -.022)
        kind = k % 4  # South and north doors, east and west lattices.
        if kind == 2:
            b.ledge(stone, 'b8b1a2', .14, .05, z+.09, z+.53, .012)
            b.ledge(stone, 'b8b1a2', w-.19, .05, z+.09, z+.53, .012)
            b.ledge(stone, 'b8b1a2', .14, w-.28, z+.53, z+.59, .016)
            b.ledge(stone, 'b8b1a2', .12, w-.24, z+.06, z+.09, .02)
            b.panel(stone, 'a59e8f', .19, w-.38, z+.09, z+.53, -.008)
            b.panel(stone, '69645a', w/2-.006, .012, z+.09, z+.53, .002)
            b.ledge(stone, 'bdb6a7', w/2-.1, .2, z+.29, z+.335, .035)
            for u in (w/2-.075, w/2+.05):
                b.ledge(stone, 'bdb6a7', u, .025, z+.27, z+.36, .042)
        elif kind == 0:
            b.panel(stone, '69645a', .15, w-.3, z+.13, z+.57, -.018)
            for i in range(7):
                b.ledge(stone, 'b2ab9c', .15+i*(w-.33)/6, .026, z+.13, z+.57, .004)
            for v in (.11, .335, .56):
                b.ledge(stone, 'b8b1a2', .14, w-.28, z+v, z+v+.035, .012)
        else:
            # Guardian in low relief, reduced to simple armour masses.
            m = w/2
            for u, v, a, c, d in ((0, .47, .055, .065, .05), (0, .34, .1, .1, .055), (0, .2, .085, .09, .05), (-.13, .36, .04, .07, .04), (.13, .33, .04, .08, .04), (-.055, .11, .035, .05, .04), (.055, .11, .035, .05, .04)):
                x, y, t = b.at(m+u, z+v, -.012)
                blob('b2ab9c', x, y, t, a, d, c, 8, 4, k*pi/4)
            tube('b2ab9c', [b.at(m+.17, z+.12, 0), b.at(m+.16, z+.55, 0)], [.012, .012], 5)
    return z+h


def roof(z):
    """Thick roof stone with a deep support below and flowers on the corners."""
    def lift(k, j, amount=(0, 0, 0, .0, .05, .07, .07, .03, 0, 0)):
        return amount[j] if k % 2 == 0 else 0
    lathe([(.8, z), (.88, z), (.88, z+.05), (.98, z+.06), (1.36, z+.02), (1.4, z+.05), (1.4, z+.17), (.98, z+.38), (.62, z+.58), (.5, z+.62)],
          ['7c766a', '7c766a', '8a8477', '7c766a', '9a9385', 'a8a192', 'b0a99a', 'a39c8d', 'a8a192', 'aea798'], 16, pi/8,
          lambda k, j: lift(k, j))
    for k in range(8):
        a = pi/8+k*pi/4
        c, s = cos(a), sin(a)
        # Hip line.
        tube('b2ab9c', [(r*c, r*s, z+t) for r, t in ((.5, .63), (.62, .605), (.98, .41), (1.3, .29))], [.03, .032, .036, .04], 5)
        # Upright corner flower: a curled fan facing outward.
        for u, t, q in ((0, .4, .13), (-.09, .33, .085), (.09, .33, .085), (0, .27, .1)):
            blob('b8b1a2', 1.33*c-u*s, 1.33*s+u*c, z+t, .05, .75*q, q, 8, 4, a)
    lathe([(.5, z+.62), (.5, z+.66), (.44, z+.68), (.3, z+.76), (.2, z+.77)], ['aea798', 'b2ab9c', 'a8a192', 'aea798', 'aaa394'])
    petals(8, 0, .5, z+.66, .3, z+.76, .3, 'b8b1a2', .025)
    # Round stem, then the canopy stone, a small copy of the roof.
    z += .77
    lathe([(.17, z), (.2, z+.05), (.15, z+.1), (.17, z+.13)], ['928c7e', 'a8a192', '928c7e', '928c7e'], 12)
    z += .13
    lathe([(.17, z), (.3, z), (.46, z-.01), (.48, z+.02), (.48, z+.07), (.3, z+.17), (.17, z+.27), (.16, z+.29), (.075, z+.29), (.07, z+.22)],
          ['7c766a', '857f72', '928c7e', 'a8a192', 'b0a99a', 'a39c8d', 'aea798', 'b2ab9c', 'aaa394', '4a463f'], 16, pi/8,
          lambda k, j: (0, 0, .02, .03, .03, 0, 0, 0, 0, 0)[j] if k % 2 == 0 else 0)
    for k in range(8):
        a = pi/8+k*pi/4
        blob('b8b1a2', .455*cos(a), .455*sin(a), z+.14, .025, .045, .065, 6, 4, a)
    return z+.29


def terrace():
    """Level terrace cut into the hillside, rubble walls, steps and a low fence."""
    w = 4.3
    solid(stone, '807b6c', rect(0, 0, 2*w-.2, 2*w-.2), -2.6, G-.06)
    for i in range(9):
        for j in range(9):
            a, b = -w+.1+i*.9444, -w+.1+j*.9444
            stone.face(tone('a08f70', .05), [(a, b, G-.02), (a+.945, b, G-.02), (a+.945, b+.945, G-.02), (a, b+.945, G-.02)])
    for s in range(4):
        c, n = [(1, 0), (0, 1), (-1, 0), (0, -1)][s], [(0, -1), (1, 0), (0, 1), (-1, 0)][s]
        for row in range(5):
            lo, hi = -1.75+.42*row, -1.75+.42*(row+1)
            u = -w
            while u < w-.05:
                l = min(rng.uniform(.5, 1.05), w-u)
                if w-u-l < .3:
                    l = w-u
                d = w+rng.uniform(-.03, .05)
                x, y = c[0]*(u+l/2)+n[0]*(d-.15), c[1]*(u+l/2)+n[1]*(d-.15)
                stone.box(tone('8f897c', .12), x, y, (l-.025) if s % 2 == 0 else .34, .34 if s % 2 == 0 else (l-.025), lo+.012, hi)
                u += l
        # Kerb.
        v = w+.04 if s % 2 == 0 else w-.3
        for k in range(6):
            u = -v+(k+.5)*v/3
            stone.box(tone('aaa394', .06), c[0]*u+n[0]*(w-.13), c[1]*u+n[1]*(w-.13), *((v/3-.02, .34) if s % 2 == 0 else (.34, v/3-.02)), G-.08, G+.05)
    # Flagstones around the base.
    for k in range(8):
        o, i = octagon(2.0), octagon(1.25)
        stone.face(tone('99927f', .08), [(*o[k-1], G+.02), (*o[k], G+.02), (*i[k], G+.02), (*i[k-1], G+.02)])
    for k in range(8):
        stone.box(tone('a69f90', .08), 0, -w-.2-.36*k, 1.9, .4, -3.0, G-.24*(k+1)+.05)
    # Knee-high fence, open at the steps.
    e = 2.95
    posts = [(-.95, -e), (-e, -e), (-e, -e/3), (-e, e/3), (-e, e), (-e/3, e), (e/3, e), (e, e), (e, e/3), (e, -e/3), (e, -e), (.95, -e)]
    for x, y in posts:
        stone.box('b2ab9c', x, y, .15, .15, G-.1, G+.78)
        stone.box('bdb6a7', x, y, .19, .19, G+.78, G+.84)
    for (x, y), (a, b) in zip(posts, posts[1:]):
        for h in (.35, .65):
            metal.box('4f4b45', (x+a)/2, (y+b)/2, max(.035, abs(x-a)-.15), max(.035, abs(y-b)-.15), G+h, G+h+.035)
    # Sloping information board without lettering, west of the steps.
    for s in (-.45, .45):
        metal.box('4f4b45', -2.6+s, -3.62, .07, .07, G-.1, G+.85)
    metal.face('6e6a60', [(-3.2, -3.85, G+.78), (-2.0, -3.85, G+.78), (-2.0, -3.4, G+1.12), (-3.2, -3.4, G+1.12)])
    metal.face('4f4b45', [(-3.2, -3.4, G+1.1), (-2.0, -3.4, G+1.1), (-2.0, -3.85, G+.75), (-3.2, -3.85, G+.75)])
    for s in (-1, 1):
        for y in (-2.1, 2.1):
            metal.box('3b3a37', s*2.1, y, .2, .2, G-.1, G+.16)
            glow.box('ecd9ae', s*2.1, y, .15, .15, G+.16, G+.2)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Weathered granite', .93, 0)
    metal = Finish('Painted steel', .6, .3)
    glow = Finish('Ground light glow', .4, 0, (.8, .6, .35))
    terrace()
    first = len(stone.vertices)
    roof(body(support(dragons(base()))))
    # Drawn at 4.31 m, set to the published height of 3.4 m.
    k = 3.4/4.31
    stone.vertices[first:] = [(x*k, y*k, G+(z-G)*k) for x, y, z in stone.vertices[first:]]
    for m in (stone, metal, glow):
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
