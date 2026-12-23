"""The Imprint at Paradise City, Yeongjongdo: Chroma nightclub and Wonderbox.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-paradise-city.
Metres, +X east, Blender +Y north. Two windowless volumes wear their walls like
cloth: smooth panels toward the plaza, blank window relief elsewhere. The cloth
lifts at the entrances. A round gold spot covers the middle of the east side of
the club, its roof edge and the ground in front. Plan, roof wells, spot, lifts
and box windows follow pictures. Relief modules and rear walls are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/incheon-paradise-city.glb'
OX, OZ = -50, -8          # survey frame to model origin
LIFT = 14                 # the file sits 14 m up so its deep base stays above -20 m
FLOOR = LIFT+2.0          # plaza level, 2 m above the ground sample at the origin
BASE = -19.9
WHITE, GOLD = ('e6e5e0', 'd6d6d2', 'bfc1c0', 'f0efeb'), ('d3a02c', 'c08d22', '94691a', 'e0b341')


def at(x, z):
    return x-OX, OZ-z


CLUB = [at(*p) for p in [(-3.6, 50.3), (31.4, -14.9), (3.35, -30), (-31.5, 34.8)]]
# Wonderbox: outer curve from the west end to the plaza, then back inside.
WONDER = [at(*p) for p in [(-122.3, 4), (-110, 7), (-97.6, 8.1), (-86.8, 7.5), (-72.4, 3.6), (-64.9, -.4), (-57, -7.2),
                           (-50.2, -15.2), (-30.7, -53.2), (-57.6, -67.3), (-74.4, -35.6), (-79.2, -28.5),
                           (-85.6, -23.4), (-99.8, -17.4), (-131.2, -10.8)]]
DECK = [at(*p) for p in [(-125, 10), (-85, 13.5), (-60, 10), (-46, 14), (-36, 37), (-2, 57), (14, 63), (53, -9),
                         (47, -40), (18, -49), (-9, -72), (-30, -78), (-60, -78), (-82, -36), (-100, -23), (-136, -13)]]
SPOT, RADIUS = at(22.5, 11.5), 25.5


def gold(p):
    """Positive inside the round spot, which falls straight down."""
    return RADIUS-hypot(p[0]-SPOT[0], p[1]-SPOT[1])


def paint(tone, pts, spot):
    """Split one panel exactly at the edge of the gold spot."""
    if not spot:
        return shell.face(WHITE[tone], pts)
    f = [gold(p) for p in pts]
    if min(f) >= -.02 or max(f) <= .02:
        return shell.face((GOLD if sum(f) > 0 else WHITE)[tone], pts)
    for sign, palette in ((1, GOLD), (-1, WHITE)):
        out = []
        for i, q in enumerate(pts):
            p, a, b = pts[i-1], sign*f[i-1], sign*f[i]
            if (a < 0) != (b < 0):
                out.append(tuple(u+(v-u)*a/(a-b) for u, v in zip(p, q)))
            if b >= 0:
                out.append(q)
        if len(out) >= 3:
            shell.face(palette[tone], out)


class Cloth:
    """One closed facade. Relief lives in (u, v), lifted by the hems.

    A lift is (bay, distance along it, height, roof rise, half width) and the
    porch behind it (depth, half width at the back, half width at the front).
    """
    def __init__(self, plan, height, lifts):
        self.bays = [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]
        self.height, self.starts, t = height, [], 0
        for b in self.bays:
            self.starts.append(t)
            t += b.width
        self.total = t
        self.lifts = [(self.starts[i]+x, *rest) for i, x, *rest in lifts]

    def pulls(self, i, x):
        for at_, lift, rise, width, *_ in self.lifts:
            d = abs(self.starts[i]+x-at_)
            d = min(d, self.total-d)
            yield (.5+.5*cos(pi*d/width))**1.25 if d < width else 0, lift, rise, d

    def reach(self, i, x):
        """Depth of the porch wall behind this spot of the cloth."""
        best = .7
        for at_, *_, deep, flat, end in self.lifts:
            d = abs(self.starts[i]+x-at_)
            d = min(d, self.total-d)
            best = max(best, .3+deep*min(1, max(0, (end-d)/(end-flat))))
        return best

    def pull(self, i, x):
        return max(k for k, *_ in self.pulls(i, x))

    def point(self, i, x, v, depth=0):
        k, lift, rise, away = max(self.pulls(i, x))
        lo, hi = FLOOR+lift*k, FLOOR+self.height+rise*k**2
        # The hem flares out, with folds, where the cloth is gathered.
        fold = k*(1-v)**2*(.13*lift+.32*sin(1.5*away))
        bay, z = self.bays[i], lo+(hi-lo)*v
        end = x > bay.width-1e-6
        if x > 1e-6 and not end:
            return bay.at(x, z, depth+fold)
        # Mitre the relief so the cloth runs around the corner unbroken.
        other = self.bays[(i+1) % len(self.bays) if end else i-1]
        n = (bay.out+other.out)/(1+bay.out.dot(other.out))
        return (*(bay.start+bay.u*x+n*(depth+fold)), z)

    def quad(self, tone, i, x0, x1, v0, v1, d, spot, d2=None):
        d2 = d if d2 is None else d2
        paint(tone, [self.point(i, x0, v0, d), self.point(i, x1, v0, d),
                     self.point(i, x1, v1, d2), self.point(i, x0, v1, d2)], spot)

    def module(self, i, x0, x1, v0, v1, inset, spot, sill):
        """A blank window: frame face, four reveals and the shut pane."""
        w, h = x1-x0, v1-v0
        a, b, c, e = x0+w*inset, x1-w*inset, v0+h*sill, v1-h*.16
        P = lambda x, v, d: self.point(i, x, v, d)
        R = -.34
        outer = [P(x0, v0, 0), P(x1, v0, 0), P(x1, v1, 0), P(x0, v1, 0)]
        rim = [P(a, c, 0), P(b, c, 0), P(b, e, 0), P(a, e, 0)]
        back = [P(a, c, R), P(b, c, R), P(b, e, R), P(a, e, R)]
        for k in range(4):
            n = (k+1) % 4
            paint(0, [outer[k], outer[n], rim[n], rim[k]], spot)
            paint(3 if k == 0 else 2, [rim[k], rim[n], back[n], back[k]], spot)
        paint(1, back, spot)

    def smooth(self, i, spot, rows=7, module=3.4):
        """Large plain panels with dark joints that follow the cloth."""
        rng = Random(i)
        n = max(1, round(self.bays[i].width/module))
        w = self.bays[i].width/n
        for j in range(n):
            for r in range(rows):
                v0, v1 = r/rows, (r+1)/rows
                x0, x1 = j*w, (j+1)*w
                near = spot and max(gold(self.point(i, x, .5)) for x in (x0, x1)) > -1
                self.quad(0 if rng.random() < .7 else 3, i, x0, x1, v0, v1, 0, near)
                self.quad(2, i, x0, x1, v1-.003, v1, .015, near)
                self.quad(2, i, x0, x0+.05, v0, v1, .02, near)

    def clad(self, rows, module, spot=False, plain=()):
        for i, bay in enumerate(self.bays):
            n = max(1, round(bay.width/(3.4 if i in plain else module)))
            w = bay.width/n
            if i in plain:
                self.smooth(i, spot)
            for j in range(n):
                x0, x1 = j*w, (j+1)*w
                near = spot and max(gold(self.point(i, x, v)) for x in (x0, x1) for v in (0, 1)) > -1
                for v0, v1, inset, sill in () if i in plain else rows:
                    if inset is None:
                        self.quad(3, i, x0, x1, v0, v1, .26, near)
                        self.quad(2, i, x0, x1, v0, v0, 0, near, .26)
                        self.quad(3, i, x0, x1, v1, v1, .26, near, 0)
                    else:
                        self.module(i, x0, x1, v0, v1, inset, near, sill)
                if self.pull(i, (x0+x1)/2) > .004:
                    # Lined underside of the cloth, running in to the porch.
                    for s in range(2):
                        a, b = x0+s*w/2, x0+(s+1)*w/2
                        ring = []
                        for t, up in ((0, 0), (.1, .02), (1, .6)):
                            pa, pb = (self.point(i, x, 0, -t*self.reach(i, x)) for x in (a, b))
                            ring.append([(*pa[:2], pa[2]+up), (*pb[:2], pb[2]+up)])
                        for k, tone in ((0, 3), (1, 2)):
                            (p, q), (r, t) = ring[k], ring[k+1]
                            shell.face((GOLD if spot else WHITE)[tone], [q, p, r, t])


def porch(chain, front, ceiling, tint):
    """Mirrored recess behind a lifted hem, with doors and a lit floor.

    chain runs along the recess walls from left to right as seen from outside.
    front is the closing corner of the ceiling, if the porch cuts a corner."""
    z0, z1 = FLOOR, FLOOR+ceiling
    for p, q in zip(chain, chain[1:]):
        wall = Bay(p, q)
        n = max(3, round(wall.width/2.2))
        w = wall.width/n
        for k in range(n):
            wall.panel(glass, [tint]*2+['8b8f90']*2, k*w, w, z0, z1)
            wall.panel(shell, '3b3d3e', k*w-.04, .08, z0, z1, .06)
            if k in (n//2-1, n//2):
                wall.panel(glass, '15181a', k*w+.08, w-.16, z0+.02, z0+2.9, .05)
                wall.panel(glow, 'f0cf90', k*w+.08, w-.16, z0+3, z0+3.3, .06)
        wall.panel(glow, 'e9c98f', 0, wall.width, z1-.45, z1-.3, .08)
    # Faceted mirror ceiling.
    rim = [(*p, z1) for p in ([front] if front else [])+chain]
    mid = [sum(p[k] for p in rim)/len(rim) for k in range(2)]+[z1+.5]
    for k, p in enumerate(rim):
        glass.face(('8f9698', '777f82', 'a3a9aa')[k % 3], [p, rim[(k+1) % len(rim)], tuple(mid)])


def strip(mat, color, p, q, w, z):
    """Flat line on a roof."""
    b = Bay(p, q)
    mat.face(color, [b.at(x, z, d) for x, d in ((0, w/2), (b.width, w/2), (b.width, -w/2), (0, -w/2))])


def well(plan, z):
    """Sunken plant yard in the roof: dark louvres inside a low kerb."""
    glass.face('2c343d', [(*p, z+.04) for p in plan])
    for p, q in zip(plan, plan[1:]+plan[:1]):
        b = Bay(p, q)
        b.ledge(shell, 'cfcfca', 0, b.width, z, z+.35, .22)
    a, b, c, d = plan
    mix = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
    for k in range(1, 12):
        p, q = mix(a, b, k/12), mix(d, c, k/12)
        strip(glass, '56626d', p, q, .18, z+.09)


def club():
    h = 20.5
    east, west = 45, 57
    cloth = Cloth(CLUB, h, [(0, east, 8.2, .6, 15, 7, 8.2, 13.6), (2, west, 7.2, 0, 10, 4.5, 5.4, 9)])
    rows = [(0, .27, .17, .06), (.27, .295, None, 0), (.295, .53, .24, .2), (.53, .75, .24, .2),
            (.75, .775, None, 0), (.775, .955, .3, .22), (.955, 1, None, 0)]
    cloth.clad(rows, 4.15, True, (2,))
    for i, x, half, deep, top in ((0, east, 13.6, 7, 8.6), (2, west, 9, 4.5, 7.5)):
        b = cloth.bays[i]
        P = lambda u, d: tuple(b.start+b.u*u-b.out*d)
        porch([P(x-half, .45), P(x-half*.6, deep), P(x+half*.6, deep), P(x+half, .45)], None, top, '6d6f6e')
    # Roof as a grid, so the rising edge and the gold circle carry over.
    a, b, c, d = CLUB
    nu, nv = 5, 20

    def roof(u, v):
        x = (1-v)*((1-u)*a[0]+u*d[0])+v*((1-u)*b[0]+u*c[0])
        y = (1-v)*((1-u)*a[1]+u*d[1])+v*((1-u)*b[1]+u*c[1])
        k = cloth.pull(0, v*cloth.bays[0].width) if u == 0 else 0
        return x, y, FLOOR+h+.6*k**2-.05
    for i in range(nu):
        for j in range(nv):
            paint(1, [roof(i/nu, j/nv), roof(i/nu, (j+1)/nv), roof((i+1)/nu, (j+1)/nv), roof((i+1)/nu, j/nv)], True)
    z = FLOOR+h-.05
    w = lambda x, zz: (x, -zz)
    well([w(33.2, 32.8), w(45.4, 40.2), w(49, 28), w(48.5, 6.7)], z)
    well([w(50.5, -1), w(56, 2.4), w(60, -4), w(55, -6)], z)
    for x, zz, ww, dd, hh in [(40, 48, 5, 3, 1.5), (35, 44, 3, 3, 1.1)]:
        box = [(x+p*.88-q*.47, -zz-p*.47-q*.88) for p, q in rect(0, 0, ww, dd)]
        solid(shell, 'c3c5c3', box, z, z+hh)


def wonder():
    h = 18
    cloth = Cloth(WONDER, h, [(8, 0, 9.2, 2.2, 25, 10.5, 10.5, 22)])
    # Wider bays here, copied from the hotel and the plaza arcade.
    rows = [(0, .36, .12, .05), (.36, .39, None, 0), (.39, .66, .3, .16), (.66, .93, .3, .16), (.93, 1, None, 0)]
    cloth.clad(rows, 5, plain=(5, 6, 7))
    prev, nxt = cloth.bays[7], cloth.bays[8]
    P = lambda s, t: tuple(nxt.start-prev.u*s+nxt.u*t)
    porch([P(22, .45), P(10.5, 10.5), P(.45, 22)], P(.45, .45), 9.5, '7d8584')
    # Two box windows that push out of the smooth plaza wall.
    for x, v in ((14, .6), (3, .52)):
        z = FLOOR+h*v
        for u, ww, lo, hi in ((0, 3.6, 0, .18), (0, 3.6, 2.3, 2.48), (0, .18, .18, 2.3), (3.42, .18, .18, 2.3)):
            prev.ledge(shell, 'd9dad7', x+u, ww, z+lo, z+hi, 1.5)
        prev.panel(glass, ['4a565c']*2+['8fa0a6']*2, x+.18, 3.24, z+.18, z+2.3, 1.2)
        prev.panel(shell, '9aa0a0', x+1.7, .08, z+.18, z+2.3, 1.25)
    z = FLOOR+h-.05
    far, near = WONDER[:9], WONDER[9:][::-1]
    near = [near[0], near[1], near[1], near[2], near[3], near[4], near[4], near[4], near[5]]
    for k in range(8):
        q = [far[k], far[k+1], near[k+1], near[k]]
        q = [p for n, p in enumerate(q) if p != q[n-1]]
        shell.face(WHITE[1], [(*p, z) for p in q])
        # Seams of the pale roof slabs.
        strip(shell, WHITE[2], far[k+1], near[k+1], .12, z+.02)
    m = lambda u, d: tuple(prev.start+prev.u*u-prev.out*d)
    well([m(31, 9), m(38, 9), m(38, 13), m(31, 13)][::-1], z)


def plaza():
    solid(shell, 'bdbcb6', DECK, BASE, FLOOR)
    for bay in [Bay(a, b) for a, b in zip(DECK, DECK[1:]+DECK[:1])]:
        bay.ledge(shell, 'd8d7d1', 0, bay.width, FLOOR-.5, FLOOR+.01, .18)
    east = Bay(CLUB[0], CLUB[1])
    # The gold runs on over the ground in front of the east side.
    n, reach = 24, 13.5
    front = lambda t: min(reach, (max(0, RADIUS**2-(t-away[0])**2))**.5+away[1])
    d = SPOT[0]-CLUB[0][0], SPOT[1]-CLUB[0][1]
    away = d[0]*east.u[0]+d[1]*east.u[1], d[0]*east.out[0]+d[1]*east.out[1]
    lo, hi = away[0]-RADIUS+.6, min(away[0]+RADIUS-.6, 73)
    for k in range(n):
        a, b = lo+(hi-lo)*k/n, lo+(hi-lo)*(k+1)/n
        shell.face('cda33f' if k % 2 else 'cba03b', [east.at(a, FLOOR+.015, max(.1, front(a))), east.at(b, FLOOR+.015, max(.1, front(b))),
                                                    east.at(b, FLOOR+.015, -6), east.at(a, FLOOR+.015, -6)])
    # Stone paving of the court between the two buildings.
    west = Bay(CLUB[2], CLUB[3])
    P = lambda u, d: tuple(west.start+west.u*u+west.out*d)
    for k in range(12):
        strip(shell, '9d9c97', P(0, 2.2*k), P(66, 2.2*k), .05, FLOOR+.012)
    for k in range(31):
        strip(shell, '9d9c97', P(2.2*k, 0), P(2.2*k, 24.2), .05, FLOOR+.012)


def build():
    global shell, glass, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    shell = Finish('Painted relief panels', .72, .02)
    glass = Finish('Mirrored porch lining', .22, .45)
    glow = Finish('Porch and media floor glow', .4, .05, (.8, .6, .35))
    plaza()
    club()
    wonder()
    for finish in (shell, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
