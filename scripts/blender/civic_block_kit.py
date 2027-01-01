"""Parts for hospitals, courts and county halls. Metres, front toward -Y.

Each building keeps its own plan, storeys and colours in its own generator.
The kit only draws window bands, reveals, parapets, porches and roof plant.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

MODELS = Path(__file__).resolve().parents[2] / 'public/models/heroes'
TINTS = ['566f7c', '5f7985', '4b626e', '6a838d', '728a92']


def shade(color, k):
    return '%02x%02x%02x' % tuple(min(255, int(v*k)) for v in bytes.fromhex(color))


class Block:
    def __init__(self, title, seed, glow=(.6, .5, .34), rough=.72):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.skin = Finish(title + ' walls', rough, .04)
        self.glass = Finish(title + ' glazing', .28, .24)
        self.lamp = Finish(title + ' glow', .36, .1, glow)
        self.rng = Random(seed)

    def save(self, name):
        for mat in (self.skin, self.glass, self.lamp):
            mat.build()
        bpy.ops.export_scene.gltf(filepath=str(MODELS / (name + '.glb')), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_texcoords=False, export_animations=False)

    def pane(self, bay, x, w, lo, hi, depth=0, lit=.2, blind=.18):
        """One window: a lit or dark sheet, now and then with a blind."""
        tint, top = self.rng.choice(TINTS), '3f525c'
        if self.rng.random() < blind:
            top = 'b4b1a5'
        mat = self.lamp if self.rng.random() < lit else self.glass
        bay.panel(mat, [tint]*2+[top]*2, x, w, lo, hi, depth)

    def reveal(self, bay, x, w, lo, hi, d, color, sides=True):
        """Head, sill and cheeks of an opening set back by d."""
        s, a, b = shade(color, .62), x, x+w
        self.skin.face(s, [bay.at(a, hi), bay.at(b, hi), bay.at(b, hi, -d), bay.at(a, hi, -d)][::-1])
        self.skin.face(shade(color, 1.06), [bay.at(a, lo), bay.at(b, lo), bay.at(b, lo, -d), bay.at(a, lo, -d)])
        if sides:
            self.skin.face(s, [bay.at(a, lo), bay.at(a, lo, -d), bay.at(a, hi, -d), bay.at(a, hi)])
            self.skin.face(s, [bay.at(b, lo, -d), bay.at(b, lo), bay.at(b, hi), bay.at(b, hi, -d)])

    def ribbon(self, bay, lo, floors, step, sill=.95, head=2.75, module=3.6, wall='d8d4c9', band=None,
               lit=.2, ends=1.2, d=.25, mull='c9cccb'):
        """Continuous window band on every storey between solid ends."""
        band = band or wall
        w = bay.width
        if w < 2*ends+1.5:
            bay.panel(self.skin, wall, 0, w, lo, lo+floors*step)
            return
        n = max(1, round((w-2*ends)/module))
        m = (w-2*ends)/n
        for u in (0, w-ends):
            bay.panel(self.skin, wall, u, ends, lo, lo+floors*step)
        for f in range(floors):
            z = lo+f*step
            under = lo if f == 0 else z-step+head
            bay.panel(self.skin, band, ends, w-2*ends, under, z+sill)
            self.reveal(bay, ends, w-2*ends, z+sill, z+head, d, band)
            for i in range(n):
                self.pane(bay, ends+i*m, m, z+sill, z+head, -d, lit)
                if i:
                    bay.panel(self.skin, mull, ends+i*m-.05, .1, z+sill, z+head, -d+.06)
        bay.panel(self.skin, band, ends, w-2*ends, lo+(floors-1)*step+head, lo+floors*step)

    def punched(self, bay, lo, floors, step, sill=.95, head=2.75, module=3.6, open=2.3, wall='d8d4c9', lit=.2,
                d=.28, spandrel=None, cross='c9cccb'):
        """Separate windows. A spandrel colour ties them into tall strips."""
        n = max(1, round(bay.width/module))
        m = bay.width/n
        o = min(open, m-.5)
        g = (m-o)/2
        top = lo+floors*step
        for i in range(n+1):
            a, b = max(0, i*m-g), min(bay.width, i*m+g)
            bay.panel(self.skin, wall, a, b-a, lo, top)
        for i in range(n):
            x = i*m+g
            for f in range(floors):
                z = lo+f*step
                bay.panel(self.skin, spandrel or wall, x, o, lo if f == 0 else z-step+head, z+sill)
                self.reveal(bay, x, o, z+sill, z+head, d, wall)
                self.pane(bay, x, o, z+sill, z+head, -d, lit)
                if cross and o > 1.4:
                    bay.panel(self.skin, cross, x+o/2-.04, .08, z+sill, z+head, -d+.05)
            bay.panel(self.skin, spandrel or wall, x, o, top-step+head, top)

    def curtain(self, bay, lo, hi, step, module=1.6, lit=.25, mull='aeb6b8', spandrel='55666f', cap=.12, x0=0, x1=None):
        """Glass wall with mullions and one opaque strip on every storey."""
        x1 = bay.width if x1 is None else x1
        n = max(1, round((x1-x0)/module))
        m = (x1-x0)/n
        for f in range(max(1, round((hi-lo)/step))):
            z = lo+f*step
            top = min(hi, z+step)
            for i in range(n):
                self.pane(bay, x0+i*m, m, z, top-.6, .02, lit, .06)
            bay.panel(self.glass, spandrel, x0, x1-x0, top-.6, top, .02)
            bay.panel(self.skin, mull, x0, x1-x0, top-.08, top, .1)
        for i in range(n+1):
            bay.panel(self.skin, mull, min(max(x0, x0+i*m-.05), x1-.1), .1, lo, hi, cap)

    def crown(self, plan, z, rise=1.0, wall='dedad0', roof='9b9b95', out=0.0, t=.35):
        """Flat roof behind a parapet, with an optional projecting cornice."""
        sk = self.skin
        sk.face(roof, [(*p, z+.05) for p in plan])
        e, n = bays(plan), len(plan)

        def ring(off):
            pts = []
            for i in range(n):
                a, b = e[i-1], e[i]
                k = off/max(.3, 1+a.out.dot(b.out))
                pts.append((plan[i][0]+(a.out.x+b.out.x)*k, plan[i][1]+(a.out.y+b.out.y)*k))
            return pts
        o, q = ring(out) if out else list(plan), ring(-t)
        for i in range(n):
            a, b, c, d = o[i], o[(i+1) % n], q[(i+1) % n], q[i]
            lo = z if not out else z-.25
            sk.wall(a, b, lo, z+rise, wall, wall)
            sk.wall(c, d, z+.05, z+rise, shade(wall, .7), shade(wall, .85))
            sk.face(shade(wall, 1.07), [(*a, z+rise), (*b, z+rise), (*c, z+rise), (*d, z+rise)])
            if out:
                sk.face(shade(wall, .6), [(*plan[i], lo), (*plan[(i+1) % n], lo), (*b, lo), (*a, lo)])

    def plant(self, x, y, w, d, lo, h, color='a4a8a8'):
        """Roof machine room with louvre lines."""
        solid(self.skin, color, rect(x, y, w, d), lo, lo+h)
        for bay in bays(rect(x, y, w, d)):
            for k in range(int((h-1)/.6)):
                bay.panel(self.skin, shade(color, .7), .5, bay.width-1, lo+.6+.6*k, lo+.8+.6*k, .03)

    def coolers(self, x, y, n, step, lo, along='x'):
        for i in range(n):
            u, v = (x+i*step, y) if along == 'x' else (x, y+i*step)
            self.skin.box('a9aeae', u, v, step*.72, step*.72, lo, lo+1.7)
            self.skin.box('4a5256', u, v, step*.5, step*.5, lo+1.7, lo+1.78)

    def foot(self, plan, lo, hi=.1, color='8b887f'):
        for bay in bays(plan):
            bay.panel(self.skin, color, 0, bay.width, lo, hi, .06)
            self.skin.face(shade(color, 1.1), [bay.at(0, hi, .06), bay.at(bay.width, hi, .06),
                                               bay.at(bay.width, hi), bay.at(0, hi)])

    def doors(self, bay, x, w, h=2.7, lo=0, d=.35, frame='4b5458'):
        """Lit glass doors in a dark frame standing off the wall."""
        bay.ledge(self.skin, frame, x-.15, w+.3, lo+h, lo+h+.3, d+.12)
        n = max(2, round(w/1.15))
        for i in range(n):
            u = x+i*w/n
            bay.panel(self.lamp, ['8e8672']*2+['c5b896']*2, u, w/n, lo+.05, lo+h, d)
            bay.panel(self.skin, frame, u-.05, .1, lo, lo+h, d+.03)
            bay.panel(self.skin, 'd5d8d8', u+(w/n-.2 if i % 2 == 0 else .14), .05, lo+.8, lo+1.8, d+.05)
        bay.panel(self.skin, frame, x+w-.05, .1, lo, lo+h, d+.03)
        for u, s in ((x-.15, 1), (x+w+.15, -1)):
            q = [bay.at(u, lo), bay.at(u, lo, d), bay.at(u, lo+h, d), bay.at(u, lo+h)]
            self.skin.face(frame, q[::-1] if s > 0 else q)

    def canopy(self, x, y, w, d, z, t=.55, posts=(), color='dfdfda', base=-1, size=.5, pc='c6c7c3'):
        """Porch roof on posts, with downlights below."""
        self.skin.box(color, x, y, w, d, z, z+t)
        self.skin.box(shade(color, .6), x, y, w-.5, d-.5, z-.06, z)
        for px, py in posts:
            self.skin.box(pc, px, py, size, size, base, z)
        nx, ny = max(1, round(w/3.6)), max(1, round(d/3.6))
        for i in range(nx):
            for j in range(ny):
                self.lamp.box('efe2bf', x-w/2+w*(i+.5)/nx, y-d/2+d*(j+.5)/ny, .7, .7, z-.12, z-.05)

    def steps(self, x, y, w, n, rise=.16, run=.34, base=-1.5, color='b3aea3'):
        """Steps falling toward -Y from the line y."""
        for k in range(n):
            self.skin.box(color if k % 2 else shade(color, .93), x, y-run*(k+.5), w, run, base, -rise*(k+1))
