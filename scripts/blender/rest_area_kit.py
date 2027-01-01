"""Parts shared by the expressway rest area models. Metres, front toward -Y.

Plans use x along the front and d outward from the front line, so y = -d.
Each place supplies its own plan, roof and rhythm. Nothing here is a brand.
"""
from copy import copy
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
TINTS = ['4f6770', '5b747c', '465c65', '667f86', '587079']


class Site:
    def __init__(self, seed, ox=0, od=0, base=-3):
        self.ox, self.od, self.base = ox, od, base
        self.rng = Random(seed)
        self.stone = Finish('Walls, roofs and paving', .8, .02)
        self.glass = Finish('Glazing and dark metal', .28, .25)
        self.glow = Finish('Lit windows and lamps glow', .45, .02, (.8, .62, .36))
        self.turn = None

    def turned(self, x, d, degrees):
        """The same materials seen from a frame at (x, d), its x axis turned toward the front."""
        s = copy(self)
        s.turn = (x, d, cos(radians(degrees)), sin(radians(degrees)))
        return s

    def pt(self, x, d, h):
        if self.turn:
            tx, td, c, s = self.turn
            x, d = tx+x*c-d*s, td+x*s+d*c
        return (x-self.ox, -(d-self.od), h)

    def side(self, x0, x1, d0, d1, s):
        a, b, c, e = [self.pt(*p, 0)[:2] for p in [(x0, d1), (x1, d1), (x1, d0), (x0, d0)]]
        return Bay(*{'S': (a, b), 'E': (b, c), 'N': (c, e), 'W': (e, a)}[s])

    def box(self, mat, color, x0, x1, d0, d1, lo, hi):
        if self.turn:
            return solid(mat, color, [self.pt(*p, 0)[:2] for p in [(x0, d1), (x1, d1), (x1, d0), (x0, d0)]], lo, hi, bottom=True)
        mat.box(color, (x0+x1)/2-self.ox, -((d0+d1)/2-self.od), x1-x0, d1-d0, lo, hi)

    def top(self, color, x0, x1, d0, d1, h):
        self.stone.face(color, [self.pt(*p, h) for p in [(x0, d1), (x1, d1), (x1, d0), (x0, d0)]])

    def mass(self, color, x0, x1, d0, d1, hi, roof='8d9190', lip=.7, lo=None, cap=None):
        """Walls, a sunk flat roof and a coping."""
        lo = self.base if lo is None else lo
        t = .3
        for s in 'SENW':
            b = self.side(x0, x1, d0, d1, s)
            b.panel(self.stone, color, 0, b.width, lo, hi-lip)
        self.top(roof, x0+t, x1-t, d0+t, d1-t, hi-lip)
        for a in [(x0, x1, d1-t, d1), (x0, x1, d0, d0+t), (x0, x0+t, d0+t, d1-t), (x1-t, x1, d0+t, d1-t)]:
            self.box(self.stone, cap or color, *a, hi-lip, hi+.08)

    def edge(self, p, q):
        return Bay(self.pt(*p, 0)[:2], self.pt(*q, 0)[:2])

    def prism(self, color, plan, lo, hi, roof=None, under=None):
        """Flat-topped block on any plan given as (x, d) corners."""
        pts = [self.pt(*p, 0)[:2] for p in plan]
        if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(pts, pts[1:]+pts[:1])) < 0:
            pts.reverse()
        for a, b in zip(pts, pts[1:]+pts[:1]):
            self.stone.wall(a, b, lo, hi, color, color)
        self.stone.face(roof or color, [(*p, hi) for p in pts])
        if under:
            self.stone.face(under, [(*p, lo) for p in reversed(pts)])

    def shopfront(self, bay, x0, x1, lo, hi, module=2.4, lit=.45, doors=(), frame='3a4247', rail=2.6, sill=.0):
        """Tall glazing with mullions, a transom rail and warm bays."""
        n = max(1, round((x1-x0)/module))
        w = (x1-x0)/n
        if sill:
            bay.panel(self.stone, '77736b', x0, x1-x0, lo, lo+sill, .1)
        for i in range(n):
            u, c = x0+i*w, self.rng.choice(TINTS)
            warm = self.rng.random() < lit or i in doors
            low = ['a68e68', 'a68e68', '7d7059', '7d7059'] if warm else [c, c, '3c4d55', '3c4d55']
            for a, b in ((lo+sill, min(lo+rail, hi)), (lo+rail, hi)):
                if b-a > .1:
                    (self.glow if warm and a < lo+rail else self.glass).face(low if a < lo+rail else ['39494f']*2+[c]*2,
                        [bay.at(*p, .05) for p in [(u, a), (u+w, a), (u+w, b), (u, b)]])
            bay.ledge(self.glass, frame, u-.045, .09, lo, hi, .16)
            if i in doors:
                bay.panel(self.glass, frame, u, w, lo+2.25, lo+2.42, .15)
                bay.panel(self.glass, frame, u+w/2-.05, .1, lo, lo+2.3, .14)
                for s in (-.22, .16):
                    bay.panel(self.stone, 'cfd3d2', u+w/2+s, .06, lo+.75, lo+1.5, .17)
        bay.ledge(self.glass, frame, x1-.045, .09, lo, hi, .16)
        for h in (rail, hi-lo-.12):
            if lo+h < hi:
                bay.panel(self.glass, frame, x0, x1-x0, lo+h, lo+h+.12, .15)

    def windows(self, bay, x0, x1, lo, hi, n, w, lit=.2, frame='c9cbc7'):
        step = (x1-x0)/n
        for i in range(n):
            u, c = x0+i*step+(step-w)/2, self.rng.choice(TINTS)
            bay.ledge(self.stone, frame, u-.12, w+.24, lo-.14, lo, .16)
            (self.glow if self.rng.random() < lit else self.glass).face([c, c, '36464d', '36464d'],
                [bay.at(*p, .03) for p in [(u, lo), (u+w, lo), (u+w, hi), (u, hi)]])
            bay.panel(self.stone, frame, u+w/2-.04, .08, lo, hi, .06)

    def joints(self, bay, x0, x1, lo, hi, module, color='a5a7a3', rows=(), depth=.02):
        n = round((x1-x0)/module)
        for i in range(1, n):
            bay.panel(self.stone, color, x0+i*(x1-x0)/n-.02, .04, lo, hi, depth)
        for h in rows:
            bay.panel(self.stone, color, x0, x1-x0, h, h+.04, depth)

    def fins(self, bay, x0, x1, lo, hi, step, depth, colors, w=.12):
        n = round((x1-x0)/step)
        for i in range(n+1):
            u, c = min(x0+i*(x1-x0)/n, x1-w), self.rng.choice(colors)
            dark = '%02x%02x%02x' % tuple(int(v*.75) for v in bytes.fromhex(c))
            self.stone.face(c, [bay.at(*p, depth) for p in [(u, lo), (u+w, lo), (u+w, hi), (u, hi)]])
            self.stone.face(dark, [bay.at(u, lo), bay.at(u, lo, depth), bay.at(u, hi, depth), bay.at(u, hi)])
            self.stone.face(dark, [bay.at(u+w, lo, depth), bay.at(u+w, lo), bay.at(u+w, hi), bay.at(u+w, hi, depth)])

    def canopy(self, x0, x1, d0, d1, lo, hi, color, soffit='a98660', lamps=4.8):
        self.box(self.stone, color, x0, x1, d0, d1, lo, hi)
        self.box(self.stone, soffit, x0+.25, x1-.25, d0+.05, d1-.25, lo-.04, lo+.02)
        n = max(1, round((x1-x0)/lamps))
        for i in range(n):
            x = x0+(i+.5)*(x1-x0)/n
            self.box(self.glow, 'efdcb4', x-.55, x+.55, (d0+d1)/2-.1, (d0+d1)/2+.1, lo-.08, lo-.03)

    def posts(self, xs, d, lo, hi, w=.28, color='d7d9d5'):
        for x in xs:
            self.box(self.stone, color, x-w/2, x+w/2, d-w/2, d+w/2, lo, hi)
            self.box(self.stone, '8b8b86', x-w/2-.08, x+w/2+.08, d-w/2-.08, d+w/2+.08, 0, .22)

    def deck(self, x0, x1, d0, d1, color='aaa69c', edge='8a867d', joint='928e85', lines=6):
        self.box(self.stone, edge, x0, x1, d0, d1, self.base, -.14)
        self.box(self.stone, color, x0-.08, x1+.08, d0, d1+.08, -.14, 0)
        n = max(1, round((x1-x0)/lines))
        for i in range(1, n):
            x = x0+i*(x1-x0)/n
            self.top(joint, x-.03, x+.03, d0, d1, .012)

    def steps(self, x0, x1, d, drop, color='b9b5ab'):
        """Flight down from the deck edge at d."""
        n = round(drop/.165)
        for k in range(n):
            self.box(self.stone, color if k % 2 else 'a5a198', x0, x1, d+.34*k, d+.34*(k+1), self.base, -.165*(k+1))
        for x in (x0+.1, x1-.1):
            self.stone.face('b8bebf', [self.pt(*p) for p in [(x-.03, d+.34*n, .9-.165*n), (x+.03, d+.34*n, .9-.165*n), (x+.03, d, .95), (x-.03, d, .95)]])
            for k in (0, n):
                self.box(self.stone, 'b8bebf', x-.03, x+.03, d+.34*k-.03, d+.34*k+.03, -.165*k-.3, .92-.165*k)

    def railing(self, x0, x1, d, lo=0, h=1.1, color='6b7274', gap=2):
        n = max(1, round((x1-x0)/gap))
        for i in range(n+1):
            x = x0+i*(x1-x0)/n
            self.box(self.stone, color, x-.03, x+.03, d-.03, d+.03, lo, lo+h)
        for z in (.35, .7, h-.06):
            self.box(self.stone, color, x0, x1, d-.025, d+.025, lo+z, lo+z+.05)

    def loft(self, x0, x1, profile, thick, color, soffit, seam=0, rib='7f8789'):
        """Roof sheet swept along x. The profile runs from front to back."""
        for (d, h), (e, k) in zip(profile, profile[1:]):
            q = [(x0, d, h), (x1, d, h), (x1, e, k), (x0, e, k)]
            self.stone.face(color, [self.pt(*p) for p in q])
            self.stone.face(soffit, [self.pt(x, a, z-thick) for x, a, z in reversed(q)])
            for x, flip in ((x0, 0), (x1, 1)):
                f = [self.pt(x, e, k-thick), self.pt(x, d, h-thick), self.pt(x, d, h), self.pt(x, e, k)]
                self.stone.face(rib, f[::-1] if flip else f)
            if seam:
                n = round((x1-x0)/seam)
                for i in range(1, n):
                    x = x0+i*(x1-x0)/n
                    self.stone.face(rib, [self.pt(*p) for p in [(x-.05, d, h+.05), (x+.05, d, h+.05), (x+.05, e, k+.05), (x-.05, e, k+.05)]])
        for (d, h), front in ((profile[0], 1), (profile[-1], 0)):
            f = [self.pt(x0, d, h-thick), self.pt(x1, d, h-thick), self.pt(x1, d, h), self.pt(x0, d, h)]
            self.stone.face(rib, f if front else f[::-1])

    def gable(self, color, x, profile, lo, right, mat=None):
        """End wall between the floor and a roof profile."""
        pts = [self.pt(x, profile[-1][0], lo), self.pt(x, profile[0][0], lo)] + [self.pt(x, *p) for p in profile]
        (mat or self.stone).face(color, pts[::-1] if right else pts)

    def table(self, x, d, sun=None, h=0):
        w = '9a7650'
        self.box(self.stone, w, x-.9, x+.9, d-.38, d+.38, h+.7, h+.76)
        for s in (-1, 1):
            self.box(self.stone, w, x-.9, x+.9, d+s*.72-.15, d+s*.72+.15, h+.42, h+.47)
            self.box(self.stone, '5d6062', x+s*.6-.04, x+s*.6+.04, d-.8, d+.8, h+.34, h+.42)
            self.box(self.stone, '5d6062', x+s*.6-.05, x+s*.6+.05, d-.3, d+.3, h, h+.7)
        if sun:
            self.box(self.stone, 'd0d0ca', x-.03, x+.03, d-.03, d+.03, h+.7, h+2.5)
            ring = [(x+1.5*cos(i*pi/4), d+1.5*sin(i*pi/4)) for i in range(8)]
            for i in range(8):
                a, b = ring[i], ring[(i+1) % 8]
                c = sun if i % 2 else 'dedcd2'
                self.stone.face(c, [self.pt(*b, h+2.2), self.pt(*a, h+2.2), self.pt(x, d, h+2.75)])
                self.stone.face('9b978d', [self.pt(*a, h+2.2), self.pt(*b, h+2.2), self.pt(x, d, h+2.7)])

    def planter(self, x0, x1, d0, d1, h=0, wall='9b978d'):
        self.box(self.stone, wall, x0, x1, d0, d1, min(h, 0)-.3, h+.45)
        n = max(1, round((x1-x0)/1.6))
        for i in range(n):
            a, b = x0+.12+i*(x1-x0-.24)/n, x0+.12+(i+1)*(x1-x0-.24)/n
            self.box(self.stone, self.rng.choice(['556b3c', '61763f', '4c6238']), a, b, d0+.12, d1-.12, h+.4, h+.85+self.rng.random()*.35)

    def vending(self, x, d, n=3):
        for i in range(n):
            u = x+i*1.05
            self.box(self.stone, self.rng.choice(['59656a', 'c9ccca', '7c6658']), u, u+.98, d-.75, d, 0, 1.85)
            self.box(self.glow, 'd9dccf', u+.08, u+.66, d, d+.03, .75, 1.7)

    def bins(self, x, d):
        for i, c in enumerate(('4d5a55', '6d7478', '7e6f58')):
            self.box(self.stone, c, x+i*.62, x+i*.62+.55, d-.28, d+.28, 0, 1)

    def plant(self, x, d, h, n=3, w=2.6):
        """Cooling units on the roof."""
        for i in range(n):
            u = x+i*(w+.7)
            self.box(self.stone, 'a7adad', u, u+w, d-1.1, d+1.1, h+.25, h+1.75)
            self.box(self.glass, '3d474b', u+.3, u+w-.3, d-.75, d+.75, h+1.75, h+1.8)
            self.box(self.glass, '4c575b', u+.15, u+w-.15, d+1.1, d+1.13, h+.5, h+1.5)
            self.box(self.stone, '6e7372', u+.1, u+w-.1, d-.9, d+.9, h-.1, h+.25)

    def duct(self, x0, x1, d, h, w=.9):
        self.box(self.stone, 'b3b8b7', x0, x1, d-w/2, d+w/2, h+.3, h+1)

    def hip(self, color, x0, x1, d0, d1, lo, hi, over=.5, shade=None):
        """Hipped roof with its ridge along the longer side."""
        x0, x1, d0, d1 = x0-over, x1+over, d0-over, d1+over
        r, m = min(x1-x0, d1-d0)/2, ((x0+x1)/2, (d0+d1)/2)
        a, b = ((x0+r, m[1]), (x1-r, m[1])) if x1-x0 > d1-d0 else ((m[0], d0+r), (m[0], d1-r))
        P = lambda *c: [self.pt(*p) for p in c]
        fl, fr, br, bl, ra, rb = (x0, d1, lo), (x1, d1, lo), (x1, d0, lo), (x0, d0, lo), (*a, hi), (*b, hi)
        shade = shade or color
        if x1-x0 > d1-d0:
            faces = [(color, [fl, fr, rb, ra]), (shade, [fr, br, rb]), (color, [br, bl, ra, rb]), (shade, [bl, fl, ra])]
        else:
            faces = [(shade, [fl, fr, rb]), (color, [fr, br, ra, rb]), (shade, [br, bl, ra]), (color, [bl, fl, rb, ra])]
        for c, f in faces:
            self.stone.face(c, P(*f))
        self.stone.face('6b6a66', P(bl, br, fr, fl))

    def sheet(self, mat, colors, x0, x1, profile, n, rib=None, w=.12, thick=.12):
        """Roof of n panels along x over a (d, h) profile that runs front to back."""
        for i in range(n):
            a, b = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
            for (d, h), (e, k) in zip(profile, profile[1:]):
                mat.face(colors[i % len(colors)], [self.pt(*p) for p in [(a, d, h), (b, d, h), (b, e, k), (a, e, k)]])
        for (d, h), (e, k) in zip(profile, profile[1:]):
            self.stone.face('8b8e8a', [self.pt(*p) for p in [(x0, e, k-thick), (x1, e, k-thick), (x1, d, h-thick), (x0, d, h-thick)]])
        if rib:
            for i in range(n+1):
                x = min(max(x0+(x1-x0)*i/n, x0+w/2), x1-w/2)
                for (d, h), (e, k) in zip(profile, profile[1:]):
                    self.stone.face(rib, [self.pt(*p) for p in [(x-w/2, d, h+.06), (x+w/2, d, h+.06), (x+w/2, e, k+.06), (x-w/2, e, k+.06)]])
        for (d, h), front in ((profile[0], 1), (profile[-1], 0)):
            f = [self.pt(*p) for p in [(x0, d, h-thick), (x1, d, h-thick), (x1, d, h+.04), (x0, d, h+.04)]]
            self.stone.face(rib or '8b8e8a', f if front else f[::-1])

    def save(self, name):
        for mat in (self.stone, self.glass, self.glow):
            mat.build()
        bpy.ops.export_scene.gltf(filepath=str(HEROES / f'{name}.glb'), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_texcoords=False,
                                  export_extras=True, export_animations=False)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
