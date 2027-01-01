"""Shared parts of expressway toll plazas. Each plaza has its own canopy.

Metres. +X runs across the lanes, traffic along Y (Blender +Y = model -Z).
Height 0 is the ground at the centre. GRID holds real ground heights relative
to that, rows from the north (Y 28) to the south (Y -28), every 10 m in X.
Lanes under a mapped road stay free. Islands fill only the gaps between them.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

from gen_hero_gangneung_skybay import Finish, rect, solid

ROWS = [28, 14, 0, -14, -28]
DARK, STEEL, PALE = '39434a', 'a7afb3', 'e0e3e2'

# Plain strokes in a unit box, (x0, y0, x1, y1).
JAMO = {
    'g': [(0, 1, 1, 1), (1, 1, .75, 0)], 'n': [(0, 1, 0, 0), (0, 0, 1, 0)],
    'd': [(0, 1, 1, 1), (0, 1, 0, 0), (0, 0, 1, 0)],
    'r': [(0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5), (0, .5, 0, 0), (0, 0, 1, 0)],
    's': [(.5, 1, 0, 0), (.42, .66, 1, 0)],
    'c': [(.3, 1, .7, 1), (0, .76, 1, .76), (.5, .76, 0, 0), (.42, .46, 1, 0)],
}
# Consonant boxes (letter, x0, y0, x1, y1), then the strokes of the vowel.
SYLLABLES = {
    'dong': ([('d', .16, .7, .84, 1), ('o', .22, 0, .78, .32)], [(.5, .5, .5, .7), (0, .47, 1, .47)]),
    'seo': ([('s', 0, 0, .6, 1)], [(.9, 0, .9, 1), (.64, .55, .9, .55)]),
    'ul': ([('o', .22, .68, .78, 1), ('r', .16, 0, .84, .34)], [(0, .56, 1, .56), (.5, .42, .5, .56)]),
    'in': ([('o', 0, .45, .58, 1), ('n', .2, 0, .92, .27)], [(.88, .36, .88, 1)]),
    'cheon': ([('c', 0, .4, .6, 1), ('n', .2, 0, .92, .24)], [(.9, .32, .9, 1), (.66, .64, .9, .64)]),
    'su': ([('s', .1, .5, .9, 1)], [(0, .36, 1, .36), (.5, 0, .5, .36)]),
    'won': ([('o', .06, .66, .54, 1), ('n', .2, 0, .92, .2)], [(0, .52, .62, .52), (.3, .32, .3, .52), (.64, .38, .9, .38), (.9, .3, .9, 1)]),
    'sin': ([('s', 0, .42, .6, 1), ('n', .2, 0, .92, .27)], [(.88, .36, .88, 1)]),
    'gal': ([('g', 0, .5, .56, 1), ('r', .14, 0, .84, .36)], [(.8, .45, .8, 1), (.8, .73, 1, .73)]),
}


class Plaza:
    def __init__(self, place, grid, roads, seed):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.unit_settings.system = 'METRIC'
        self.place, self.grid, self.roads = place, grid, roads
        self.span = (len(grid[0])-1)*5
        self.rng = Random(seed)
        self.metal = Finish('Canopy metal', .5, .1)
        self.solid = Finish('Islands and booths', .75, .02)
        self.glow = Finish('Lane sign and lamp glow', .4, 0, (.75, .7, .58))

    def export(self):
        for m in (self.metal, self.solid, self.glow):
            m.build()
        out = Path(__file__).resolve().parents[2]/f'public/models/heroes/{self.place}.glb'
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_texcoords=False,
                                  export_animations=False, export_vertex_color='MATERIAL')

    def ground(self, x, y):
        u = min(max((x+self.span)/10, 0), 2*self.span/10-.001)
        v = min(max((28-y)/14, 0), 3.999)
        i, j = int(u), int(v)
        a, b = self.grid[j], self.grid[j+1]
        u, v = u-i, v-j
        return (a[i]*(1-u)+a[i+1]*u)*(1-v)+(b[i]*(1-u)+b[i+1]*u)*v

    def crest(self, x, reach=11):
        return max(self.ground(x, y) for y in range(-reach, reach+1, 2))

    def level(self, x, clear=6.6, half=26):
        """A smooth canopy line that keeps its clearance above the real slope."""
        near = [self.crest(x+d) for d in range(-half, half+1, 4)]
        return max(sum(near)/len(near)+clear, self.crest(x)+clear-.7)

    def out(self, mat, color, points, way):
        """Face turned towards `way`, whatever the order of the points."""
        a, b, c = (Vector(p) for p in points[:3])
        n = (b-a).cross(c-b)
        mat.face(color, points if n.dot(Vector(way)) > 0 else points[::-1])

    def tube(self, mat, color, a, b, r0, r1, n=8, turn=0):
        a, b = Vector(a), Vector(b)
        axis = (b-a).normalized()
        u = axis.cross(Vector((0, 1, 0)) if abs(axis.y) < .9 else Vector((1, 0, 0))).normalized()
        v = axis.cross(u)
        ways = [u*cos(turn+2*pi*i/n)+v*sin(turn+2*pi*i/n) for i in range(n)]
        for i in range(n):
            p, q = ways[i-1], ways[i]
            self.out(mat, color, [a+p*r0, a+q*r0, b+q*r1, b+p*r1], p+q)

    def loft(self, xs, section, colors, mat=None):
        """section(x) gives (y, z) points counterclockwise as seen from +X."""
        mat = mat or self.metal
        rings = [[(x, y, z) for y, z in section(x)] for x in xs]
        for a, b in zip(rings, rings[1:]):
            for j in range(len(a)):
                k = (j+1) % len(a)
                mat.face(colors[j], [a[j], a[k], b[k], b[j]])
        mat.face(colors[0], rings[0][::-1])
        mat.face(colors[0], rings[-1])

    def gaps(self, x0, x1):
        """Free strips between the mapped roads, from one canopy end to the other."""
        out, x = [], x0
        for c, w in sorted(self.roads):
            if c-w/2 > x:
                out.append((x, c-w/2))
            x = max(x, c+w/2)
        return out+([(x, x1)] if x < x1 else [])

    def islands(self, x0, x1, pitch):
        """Island centres with half widths. Lanes in between share the gap."""
        out = []
        for a, b in self.gaps(x0, x1):
            w = b-a
            if w < 1.1:
                continue
            if w < 4.6:
                out.append(((a+b)/2, min(.85, w/2-.25)))
                continue
            n = max(1, round((w-2.3)/pitch))
            out += [(a+1.15+i*(w-2.3)/n, .8) for i in range(n+1)]
        return out

    def block(self, color, x, y, w, d, lo, hi):
        """Box that stands on something, so it needs no underside."""
        solid(self.solid, color, rect(x, y, w, d), lo, hi)

    def apron(self, x0, x1, reach=26):
        """Concrete paving in the gaps. It follows the slope, the roads stay as they are."""
        ys = [-reach, -14, 0, 14, reach]
        for a, b in self.gaps(x0, x1):
            a, b = a+.25, b-.25
            if b-a < 1:
                continue
            xs = [a]+[x for x in range(-200, 201, 10) if a+2 < x < b-2]+[b]
            z = lambda x, y: self.ground(x, y)+.15
            for p, q in zip(xs, xs[1:]):
                for i, (s, t) in enumerate(zip(ys, ys[1:])):
                    c = ['878a88', '8f918e', '929490', '898c8a'][(i+int(p)) % 4]
                    self.solid.face(c, [(p, s, z(p, s)), (q, s, z(q, s)), (q, t, z(q, t)), (p, t, z(p, t))])
                for y, way in ((-reach, (0, -1, 0)), (reach, (0, 1, 0))):
                    self.out(self.solid, '7c7f7d', [(p, y, z(p, y)), (q, y, z(q, y)), (q, y, z(q, y)-1.2), (p, y, z(p, y)-1.2)], way)
            for x, way in ((a, (-1, 0, 0)), (b, (1, 0, 0))):
                for s, t in zip(ys, ys[1:]):
                    self.out(self.solid, '7c7f7d', [(x, s, z(x, s)), (x, t, z(x, t)), (x, t, z(x, t)-1), (x, s, z(x, s)-1)], way)

    def island(self, x, w, reach=16, hazard='d0a336'):
        """Raised island with pointed ends that follows the slope, and a crash cushion at each end."""
        ys = [-reach-1.4, -reach, 0, reach, reach+1.4]
        ws = [w*.3, w, w, w, w*.3]
        top = [self.ground(x, y)+.32 for y in ys]
        for i in range(4):
            q = [(x-ws[i], ys[i], top[i]), (x+ws[i], ys[i], top[i]), (x+ws[i+1], ys[i+1], top[i+1]), (x-ws[i+1], ys[i+1], top[i+1])]
            self.solid.face('aaaba6', q)
            for s in (1, -1):
                e = [(x+s*ws[i], ys[i]), (x+s*ws[i+1], ys[i+1])]
                self.out(self.solid, '9b9c98', [(*e[0], top[i]), (*e[1], top[i+1]), (*e[1], top[i+1]-2.1), (*e[0], top[i]-2.1)], (s, 0, 0))
        for i, way in ((0, (0, -1, 0)), (4, (0, 1, 0))):
            self.out(self.solid, '9b9c98', [(x-ws[i], ys[i], top[i]), (x+ws[i], ys[i], top[i]), (x+ws[i], ys[i], top[i]-2.1), (x-ws[i], ys[i], top[i]-2.1)], way)
        for s in (1, -1):
            for i in range(2):
                y = s*(reach-.2-.8*i)
                self.block((hazard, '34393c')[i], x, y, w*1.5, .8, self.ground(x, y)+.1, self.ground(x, y)+1.05)

    def booth(self, x, y, base='7d878b', band='b98a3e', lit=True, w=1.36, d=2.7):
        """Attendant booth: solid base, window band, sill, corner posts and a flat roof."""
        g = self.ground(x, y)+.25
        self.block(base, x, y, w, d, g-.4, g+.98)
        self.block(band, x, y, w+.05, d+.05, g+.72, g+.84)
        self.block('5b7885' if lit else '4a565b', x, y, w-.08, d-.08, g+.98, g+2.1)
        (self.glow if lit else self.solid).box('efe0ba' if lit else '6d7475', x, y, w-.14, d-.14, g+2.1, g+2.3)
        self.solid.box(PALE, x, y, w+.45, d+.6, g+2.3, g+2.5)
        for s in (1, -1) if lit else ():
            for v in (-d/2+.06, d/2-.06):
                self.block(DARK, x+s*(w/2-.03), y+v, .08, .08, g+.98, g+2.3)

    def ticket_machine(self, x, y):
        g = self.ground(x, y)+.2
        self.block('5f6a70', x, y, .62, .7, g, g+1.85)
        self.block('c4c8c8', x, y, .7, .8, g+1.85, g+2.0)
        self.glow.box('bcd4dc', x, y, .66, .34, g+1.2, g+1.5)

    def gate(self, x, y, arm=True):
        """Barrier cabinet with its arm raised, or a plain camera post."""
        g = self.ground(x, y)+.2
        if arm:
            self.block('c08a3c', x, y, .36, .42, g, g+1.05)
            for i in range(2):
                self.block('dcdcd6' if i % 2 else 'b0483c', x+.02, y+.27, .07, .08, g+.9+1.5*i, g+2.4+1.5*i)
        else:
            self.block('667077', x, y, .16, .16, g, g+3)
            self.block(PALE, x, y, .4, .55, g+2.7, g+3.05)

    def sign(self, x, y, s, top, kind, width=2.7):
        """Lane panel below the canopy edge. s is the side it faces in Y."""
        lo, f = top-1.45, y+s*.1
        color = {'hipass': '35649c', 'cash': '2f6b50', 'shut': '4d5558'}[kind]
        self.metal.box(DARK, x, y, width, .18, lo, top-.25)
        self.tube(self.metal, STEEL, (x, y-s*.02, top-.25), (x, y-s*.02, top+.35), .08, .08, 4)
        def plate(mat, c, u0, u1, h0, h1, k=.012):
            self.out(mat, c, [(x+u0, f+s*k, lo+h0), (x+u1, f+s*k, lo+h0), (x+u1, f+s*k, lo+h1), (x+u0, f+s*k, lo+h1)], (0, s, 0))
        r = width/2
        plate(self.metal, color, -r+.08, r-.75, .08, 1.12)
        plate(self.glow if kind != 'shut' else self.metal, 'dfe9ee' if kind != 'shut' else '8b9396', -r+.3, r-1, .22, .36, .024)
        plate(self.glow if kind != 'shut' else self.metal, 'dfe9ee' if kind != 'shut' else '8b9396', -r+.5, r-1.2, .56, .9, .024)
        m = r-.38
        if kind == 'shut':
            for e in (1, -1):
                q = [(m-.24*e, .22), (m-.12*e, .15), (m+.24*e, .92), (m+.12*e, 1)]
                self.out(self.glow, 'd9503f', [(x+u, f+s*.024, lo+h) for u, h in q], (0, s, 0))
        else:
            plate(self.glow, '6fd6a0', m-.06, m+.06, .45, 1, .024)
            self.out(self.glow, '6fd6a0', [(x+m-.24, f+s*.024, lo+.55), (x+m+.24, f+s*.024, lo+.55), (x+m, f+s*.024, lo+.18)], (0, s, 0))

    def name(self, syllables, y, s, z, size, color='2f5f9f', x=0, weight=.13, mat=None):
        """Place name in plain block strokes, standing on z and facing s."""
        mat = mat or self.glow
        t, turn = weight*size, [0]
        step = size*1.28
        left = -(len(syllables)*step-size*.28)/2
        def bar(px, pz, qx, qz, o):
            dx, dz = qx-px, qz-pz
            d = (dx*dx+dz*dz)**.5
            ux, uz = dx/d*t/2, dz/d*t/2
            q = [(px-ux-uz, pz-uz+ux), (qx+ux-uz, qz+uz+ux), (qx+ux+uz, qz+uz-ux), (px-ux+uz, pz-uz-ux)]
            put(q, o)
        def put(q, o):
            turn[0] += 1
            deep = .2+.014*(turn[0] % 4)  # crossing strokes never share a plane
            q = [(x-s*(o+u), z+v) for u, v in q]
            self.out(mat, color, [(u, y+s*deep/2, v) for u, v in q], (0, s, 0))
            self.out(self.metal, '59656c', [(u, y-s*deep/2, v) for u, v in q], (0, -s, 0))
            mx, mz = sum(p[0] for p in q)/4, sum(p[1] for p in q)/4
            for a, b in zip(q, q[1:]+q[:1]):
                self.out(self.metal, 'c3c9cb', [(a[0], y-deep/2, a[1]), (b[0], y-deep/2, b[1]), (b[0], y+deep/2, b[1]), (a[0], y+deep/2, a[1])],
                         ((a[0]+b[0])/2-mx, 0, (a[1]+b[1])/2-mz))
        for i, key in enumerate(syllables):
            o = left+i*step
            parts, vowel = SYLLABLES[key]
            for c, x0, y0, x1, y1 in parts:
                if c == 'o':
                    cx, cz, rx, rz, n = (x0+x1)/2*size, (y0+y1)/2*size, (x1-x0)/2*size, (y1-y0)/2*size, 12
                    for k in range(n):
                        a, b = 2*pi*k/n, 2*pi*(k+1)/n
                        put([(cx+rx*cos(a), cz+rz*sin(a)), (cx+rx*cos(b), cz+rz*sin(b)),
                             (cx+(rx-t)*cos(b), cz+(rz-t)*sin(b)), (cx+(rx-t)*cos(a), cz+(rz-t)*sin(a))], o)
                    continue
                for a, b, c2, d in JAMO[c]:
                    bar((x0+a*(x1-x0))*size, (y0+b*(y1-y0))*size, (x0+c2*(x1-x0))*size, (y0+d*(y1-y0))*size, o)
            for a, b, c2, d in vowel:
                bar(a*size, b*size, c2*size, d*size, o)
