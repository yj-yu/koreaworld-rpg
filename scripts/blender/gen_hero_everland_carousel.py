"""Everland carousel, Yongin. Run build-bespoke.mjs everland-carousel.

Metres, centre at the origin. The object Ride holds everything that turns and
keeps its pivot on the axis, so src/landmarks/park-motion.js can spin it.
The turning floor has two levels: carriages and fixed horses on the low outer
ring, galloping horses inside. The twelve sided shallow metal roof, its crest
boards, the small roof vent, the orange queue awning on the south-west side and
the cream booth follow a satellite picture. Horse and carriage counts, columns,
heights, ornament and paint are estimates.
"""
from math import cos, pi, radians, sin, tau
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/everland-carousel.glb'
IVORY, CREAM, GOLD, BRASS = 'f3e8d2', 'e2d3b6', 'd2a54e', 'a87a35'
ROSE, TEAL, WOOD, IRON, MIRROR = 'd9a09c', '2f5d62', '9a6b49', '39414a', '93a9b0'
COATS = ['f1e9da', 'e9dcc4', 'f4efe6', 'c9a67e', 'e6e1da', '8c6a52']
TACK = ['8d2f3a', '2f5f8a', '3b6e57', '7a4a86', 'b8862f']
N = 48
EDGE = 12.25


def polar(r, a, z):
    return Vector((r*cos(a), r*sin(a), z))


def ring(mat, r0, z0, r1, z1, color, n=N, wave=0):
    """Band of quads between two circles, facing out when z rises."""
    for i in range(n):
        a, b = tau*i/n, tau*(i+1)/n
        c = color[i % len(color)] if isinstance(color, list) else color
        lift = [wave if (i+k) % 2 else 0 for k in (0, 1)]
        mat.face(c, [polar(r0, a, z0-lift[0]), polar(r0, b, z0-lift[1]), polar(r1, b, z1), polar(r1, a, z1)])


def rod(mat, color, a, b, r, s=None, n=4):
    a, b = Vector(a), Vector(b)
    w = (b-a).normalized()
    u = w.cross(Vector((1, 0, 0) if abs(w.z) > .9 else (0, 0, 1))).normalized()
    v = w.cross(u)
    s = r if s is None else s
    p = [[c+(u*cos(tau*i/n)+v*sin(tau*i/n))*q for i in range(n)] for c, q in ((a, r), (b, s))]
    for i in range(n):
        j = (i+1) % n
        mat.face(color, [p[0][i], p[0][j], p[1][j], p[1][i]])


class Seat:
    """Frame of one place on the turning floor: x along the ride, y outward."""
    def __init__(self, r, a, z):
        self.o, self.f, self.r = polar(r, a, z), Vector((-sin(a), cos(a), 0)), Vector((cos(a), sin(a), 0))

    def at(self, x, y, z):
        return self.o+self.f*x+self.r*y+Vector((0, 0, z))

    def loft(self, color, stations, n=6):
        """Rounded sections (x, z, half width, half height) joined into a body."""
        rows = [[self.at(x, w*sin(tau*k/n), z+h*cos(tau*k/n)) for k in range(n)] for x, z, w, h in stations]
        for p, q in zip(rows, rows[1:]):
            for k in range(n):
                j = (k+1) % n
                ride.face(color, [p[k], p[j], q[j], q[k]])
        ride.face(color, rows[0][::-1])
        ride.face(color, rows[-1])

    def box(self, color, x0, x1, y0, y1, z0, z1):
        p = [self.at(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        for q in ((7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
            ride.face(color, [p[i] for i in q])


def horse(r, a, floor, k, lift, top):
    """About 1.5 m nose to tail, the size of a real carousel horse."""
    s = Seat(r, a, floor+lift)
    coat, tack = COATS[k % 6], TACK[k*3 % 5]
    mane = 'b99a62' if k % 6 < 3 else '6d5038'
    s.loft(coat, [(-.52, .03, .1, .12), (-.34, .02, .21, .22), (.02, -.01, .19, .18), (.32, .05, .19, .22), (.46, .12, .1, .13)], 5)
    s.loft(coat, [(.3, .12, .13, .2), (.58, .56, .07, .11)], 5)
    s.loft(coat, [(.53, .63, .055, .085), (.68, .57, .07, .085), (.9, .44, .04, .05)], 4)
    for y in (-.035, .035):
        rod(ride, coat, s.at(.56, y, .68), s.at(.55, y*1.4, .8), .025, .004, 3)
    rod(ride, mane, s.at(.2, 0, .2), s.at(.46, 0, .68), .07, .035, 3)
    rod(ride, mane, s.at(-.48, 0, .08), s.at(-.72, 0, -.3), .06, .02, 3)
    for y in (-.095, .095):
        reach = .1 if y > 0 else -.02
        for knee, foot in (((.5+reach, -.2), (.42+reach, -.48)), ((-.44-reach, -.28), (-.62-reach, -.52))):
            hip = .3 if knee[0] > 0 else -.32
            rod(ride, coat, s.at(hip, y, -.06), s.at(knee[0], y, knee[1]), .085, .045, 3)
            rod(ride, coat, s.at(knee[0], y, knee[1]), s.at(foot[0], y, foot[1]), .045, .045, 3)
    s.box(tack, -.2, .16, -.18, .18, .1, .19)
    s.box(GOLD, -.24, -.17, -.15, .15, .19, .3)
    rod(ride, GOLD, (*s.at(.06, 0, 0).xy, floor), (*s.at(.06, 0, 0).xy, top), .028, n=3)


def carriage(r, a, floor):
    """Swan-backed bench carriage for four."""
    s = Seat(r, a, floor)
    for y in (-.75, .75):
        w = .04 if y > 0 else -.04
        side = [(-1.1, .1), (1.1, .1), (1.3, .75), (.95, .55), (.3, .5), (-.4, .62), (-.95, 1.25), (-1.3, 1.3)]
        for d, flip in ((y+w, y < 0), (y-w, y > 0)):
            p = [s.at(x, d, z) for x, z in side]
            ride.face(IVORY, p[::-1] if flip else p)
        for (x0, z0), (x1, z1) in zip(side[2:], side[3:]):
            rod(ride, GOLD, s.at(x0, y, z0), s.at(x1, y, z1), .05, n=4)
        for x in (-.75, 0, .75):
            rod(ride, ROSE, s.at(x, y+w*1.1, .36), s.at(x, y+w*2.2, .36), .16, .12, 6)
    s.box('8d2f3a', -1, -.45, -.7, .7, .1, .55)
    s.box('8d2f3a', -1.1, -.92, -.7, .7, .55, 1.15)
    s.box('8d2f3a', .5, .95, -.7, .7, .1, .5)
    s.box(WOOD, -1.1, 1.1, -.72, .72, .02, .1)


def floor_and_mounts():
    # Low outer ring, a gold line at the step, then the raised inner floor.
    ring(ride, 10.3, .12, 10.3, .36, CREAM)
    ring(ride, 10.3, .36, 10.1, .36, GOLD)
    ring(ride, 10.1, .36, 7.5, .36, [WOOD, '91643f'])
    ring(ride, 7.55, .36, 7.55, .6, CREAM, 40)
    ring(ride, 7.55, .6, 7.38, .6, 'e3b93c', 40)
    ring(ride, 7.38, .6, 2.4, .6, [WOOD, '91643f'], 40)
    ceiling = 5.05
    k = 0
    for i in range(16):
        a = tau*i/16
        if i % 4 == 0:
            carriage(8.85, a, .36)
        else:
            horse(8.35 if i % 2 else 9.4, a, .36, k, .82, ceiling)
        k += 1
    for r, n, turn in ((6.4, 13, .1), (4.7, 9, .25)):
        for i in range(n):
            horse(r, turn+tau*i/n, .6, k, .92+.2*sin(tau*i*3/n), ceiling)
            k += 1


def core():
    """Mirrored drum around the machinery."""
    ring(frame, 2.5, .1, 2.5, 1.2, TEAL, 16)
    ring(frame, 2.5, 1.2, 2.62, 1.3, GOLD, 16)
    ring(frame, 2.42, 1.3, 2.42, 4.2, MIRROR, 16)
    ring(frame, 2.5, 4.2, 2.8, 5.15, IVORY, 16)
    ring(frame, 2.55, 4.12, 2.55, 4.3, GOLD, 16)
    for i in range(16):
        a = tau*i/16
        rod(frame, GOLD, polar(2.46, a, 1.2), polar(2.46, a, 4.25), .07, n=5)
        glow.face('ffe9b8', [polar(2.6, a+x, z) for x, z in ((.15, 4.42), (.245, 4.42), (.245, 4.62), (.15, 4.62))])


def side(i):
    """Corner angles of one side of the twelve sided roof."""
    return tau*(i+.5)/12, tau*(i+1.5)/12


def flat(i, u, d, z):
    """Point on a side: u from -1 to 1 along it, d outward from the wall line."""
    a, b = side(i)
    p, q = polar(EDGE, a, z), polar(EDGE, b, z)
    m = (a+b)/2
    return (p+q)/2+(q-p)/2*u+Vector((cos(m)*d, sin(m)*d, 0))


def plate(mat, i, color, d, points):
    mat.face(color, [flat(i, u, d, z) for u, z in points])


def canopy():
    # Painted ceiling with gold ribs and rings of bulbs.
    ring(frame, 11.6, 5.15, 2.7, 5.15, [CREAM, CREAM, 'cfb6a6', 'cfb6a6'])
    for r in (5, 9.5):
        ring(frame, r+.1, 5.12, r-.1, 5.12, GOLD)
    for i in range(24):
        a = tau*i/24
        rod(frame, GOLD, polar(2.7, a, 5.12), polar(11.5, a, 5.12), .05, n=3)
        for r in (5.6, 8.8, 11):
            p = polar(r, a+tau/48, 5.1)
            glow.face('fff0c4', [p+Vector((x, y, 0)) for x, y in ((-.09, -.09), (-.09, .09), (.09, .09), (.09, -.09))])
    for i in range(12):
        # Ceiling edge, scalloped valance, frieze with ovals, two mouldings.
        frame.face(CREAM, [flat(i, 1, 0, 5.14), flat(i, -1, 0, 5.14), polar(11.2, side(i)[0], 5.14), polar(11.2, side(i)[1], 5.14)])
        for k in range(8):
            u, v = -1+k/4, -1+(k+1)/4
            plate(frame, i, GOLD, .03, [(u, 5.12), (u+.05, 4.95), (v-.05, 4.95), (v, 5.12), (v, 5.35), (u, 5.35)])
        plate(frame, i, IVORY, 0, [(-1, 5.35), (1, 5.35), (1, 6.75), (-1, 6.75)])
        for z0, z1, d, c in ((5.33, 5.45, .1, GOLD), (6.62, 6.84, .16, BRASS)):
            plate(frame, i, c, d, [(-1.01, z0), (1.01, z0), (1.01, z1), (-1.01, z1)])
            frame.face(c, [flat(i, -1.01, d, z1), flat(i, 1.01, d, z1), flat(i, 1, -.15, z1), flat(i, -1, -.15, z1)])
            frame.face(BRASS, [flat(i, -1, 0, z0), flat(i, 1, 0, z0), flat(i, 1.01, d, z0), flat(i, -1.01, d, z0)][::-1])
        for c0 in (-.62, 0, .62):
            for w, h, d, c in ((.25, .42, .03, GOLD), (.215, .33, .06, TEAL if c0 else ROSE), (.105, .2, .09, CREAM)):
                plate(frame, i, c, d, [(c0+w*cos(tau*k/10), 6.03+h*sin(tau*k/10)) for k in range(10)])
        for c0 in (-.31, .31):
            plate(frame, i, GOLD, .05, [(c0-.02, 5.45), (c0+.02, 5.45), (c0+.02, 6.62), (c0-.02, 6.62)])
        # Curved pale crest board on every side, a gold lip along its top.
        arch = [(-.84+1.68*k/8, 7.02+1.0*sin(pi*(k+.35)/8.7)) for k in range(9)]
        base = [(-.84, 6.8), (.84, 6.8)]
        plate(frame, i, 'e9e9e0', .02, base+arch[::-1])
        plate(frame, i, 'cfd1c8', -.2, (base+arch[::-1])[::-1])
        for (u, z), (v, y) in zip(arch, arch[1:]):
            frame.face('f2f2ea', [flat(i, u, .06, z), flat(i, v, .06, y), flat(i, v, -.24, y), flat(i, u, -.24, z)])
            plate(frame, i, GOLD, .06, [(u, z-.1), (v, y-.1), (v, y), (u, z)])
        for u0 in (-.5, 0, .5):
            plate(frame, i, GOLD if u0 else TEAL, .05, [(u0+.09*cos(tau*k/8), 7.3+.22*sin(tau*k/8)) for k in range(8)])
        for k in range(9):
            u = -.9+k*.225
            plate(glow, i, 'fff0c4', .12, [(u-.022, 5.47), (u+.022, 5.47), (u+.022, 5.62), (u-.022, 5.62)])
            u, z = -.72+k*.18, arch[min(8, k)][1]
            if k < 8:
                z = 7.02+1.0*sin(pi*((u+.84)/.21+.35)/8.7)-.26
            plate(glow, i, 'fff0c4', .07, [(u-.018, z), (u+.018, z), (u+.018, z+.12), (u-.018, z+.12)])
        # A slim lamp post stands on every corner of the roof.
        a = side(i)[0]
        rod(frame, BRASS, polar(EDGE, a, 6.8), polar(EDGE, a, 7.9), .1, .05, 5)
        rod(frame, GOLD, polar(EDGE, a, 7.9), polar(EDGE, a, 8.05), .05, .16, 5)
        rod(glow, 'fff0c4', polar(EDGE, a, 8.05), polar(EDGE, a, 8.35), .15, .1, 5)
        rod(frame, GOLD, polar(EDGE, a, 8.35), polar(EDGE, a, 8.55), .14, .01, 5)
    roof()


def roof():
    """Shallow pale metal cone of twelve panels with a rib on every joint."""
    r0, r1, z0, z1 = EDGE-.35, 1.1, 6.9, 8.75
    for i in range(12):
        a, b = side(i)
        m = (a+b)/2
        k = cos(pi/12)
        e, t = polar(r0*k, m, z0), polar(r1*k, m, z1)
        # Two halves of a panel catch the light a little differently.
        frame.face(['c3c8bf', 'c3c8bf', 'd0d4cb', 'd0d4cb'], [polar(r0, a, z0), e, t, polar(r1, a, z1)])
        frame.face(['bdc2ba', 'bdc2ba', 'cacec6', 'cacec6'], [e, polar(r0, b, z0), polar(r1, b, z1), t])
        n = Vector((-sin(m), cos(m), 0))
        for x, w, c in ((-1.95, .035, 'aeb4ab'), (0, .06, 'dfe2da'), (1.95, .035, 'aeb4ab')):
            # Seams run up the slope and stop where the panel narrows.
            f = 0 if not x else .62
            p, q = e+n*x, e+(t-e)*(1-f)+n*x*(1 if f else 0)
            up = Vector((0, 0, .06))
            frame.face(c, [p-n*w+up, p+n*w+up, q+n*w+up, q-n*w+up])
        p, q = polar(r0, a, z0+.07), polar(r1, a, z1+.07)
        n = Vector((-sin(a), cos(a), 0))
        frame.face('e6e8e0', [p-n*.08, p+n*.08, q+n*.08, q-n*.08])
        # Gutter between the panels and the crest boards.
        frame.face('8f958e', [polar(EDGE, a, 6.84), polar(EDGE, b, 6.84), polar(r0, b, z0), polar(r0, a, z0)])
    # Ridge vent: a small white frame turned across the axis, open in the middle.
    turn = -.98
    c, s = cos(turn), sin(turn)
    put = lambda x, y, z: Vector((x*c-y*s, x*s+y*c, z))
    for x0, x1, y0, y1, z in ((-1.6, 1.6, .5, .95, 9.35), (-1.6, 1.6, -.95, -.5, 9.35), (-1.6, -.9, -.5, .5, 9.35),
                              (.9, 1.6, -.5, .5, 9.35), (-.9, .9, -.5, .5, 8.95)):
        p = [put(x, y, 8.3) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        q = [put(x, y, z) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
        for i in range(4):
            j = (i+1) % 4
            frame.face('dfe1da', [p[i], p[j], q[j], q[i]])
        frame.face('f1f2ec' if z > 9 else '5b625f', q)
    rod(frame, GOLD, (0, 0, 8.9), (0, 0, 9.9), .09, .04, 6)
    rod(frame, GOLD, (0, 0, 9.9), (0, 0, 10.15), .16, .01, 6)


def surround():
    # Fixed kerb, twelve slim columns at the corners and a low fence with two gates.
    ring(frame, 12, -4, 12, .1, 'a29a8d')
    ring(frame, 12, .1, 10.36, .1, 'b9b0a1')
    for i in range(12):
        a = tau*(i+.5)/12
        rod(frame, TEAL, polar(11.35, a, .1), polar(11.35, a, .8), .2, .16, 6)
        rod(frame, IVORY, polar(11.35, a, .8), polar(11.35, a, 4.7), .11, .1, 6)
        rod(frame, GOLD, polar(11.35, a, 4.7), polar(11.35, a, 5.12), .1, .3, 6)
        if i % 6 == 5:
            continue
        for j in range(4):
            p, q = [a+tau*(j+x)/48 for x in (0, 1)]
            rod(frame, GOLD, polar(11.35, p, 1.1), polar(11.35, q, 1.1), .03, n=3)
            for x in (.5, 1):
                b = p+(q-p)*x
                rod(frame, IRON, polar(11.35, b, .1), polar(11.35, b, 1.1), .016, n=3)


def awning(a0, a1, n, r0=12.75, r1=16.4):
    """Fabric queue roof: orange gores, each a soft fold, on slim posts."""
    a0, a1 = radians(a0), radians(a1)
    step = (a1-a0)/n
    for i in range(n):
        a, m, b = a0+i*step, a0+(i+.62)*step, a0+(i+1)*step
        for p, q, c, zp, zq in ((a, m, 'e08a5e', 0, .16), (m, b, 'b9603c', .16, 0)):
            top = [polar(r1, p, 2.75+zp), polar(r1, q, 2.75+zq), polar(r0, q, 3.45+zq), polar(r0, p, 3.45+zp)]
            frame.face(c, top)
            frame.face('a86a4c', [v-Vector((0, 0, .03)) for v in top[::-1]])
            frame.face(c, [polar(r1, p, 2.5), polar(r1, q, 2.5), top[1], top[0]])
            frame.face('a86a4c', [polar(r1-.02, q, 2.5), polar(r1-.02, p, 2.5), top[0], top[1]])
        if i % 3 == 0 or i == n-1:
            for r, h in ((r1-.15, 2.72), (r0+.1, 3.4)):
                rod(frame, 'e5e2d8', polar(r, a+step*.1, -1), polar(r, a+step*.1, h), .05, n=5)
            rod(frame, 'e5e2d8', polar(r1-.15, a+step*.1, 2.66), polar(r0+.1, a+step*.1, 3.36), .035, n=4)
    # Queue rails under the cloth.
    for r in (13.6, 15):
        for i in range(n-2):
            p, q = polar(r, a0+(i+.6)*step, 1), polar(r, a0+(i+1.6)*step, 1)
            rod(frame, 'c9ccc6', p, q, .025, n=3)
            rod(frame, 'c9ccc6', (p.x, p.y, -1), p, .025, n=3)


def booth():
    """Ticket booth west of the ride with a cream roof in two parts."""
    for a0, a1, z, c in ((168, 178, 3, 'e3ddc6'), (178, 191, 3.35, 'efe9d6')):
        a, b = radians(a0), radians(a1)
        plan = [polar(13.2, a, 0), polar(13.2, b, 0), polar(16.1, b, 0), polar(16.1, a, 0)]
        plan = plan if a0 > 170 else [plan[0], plan[1], polar(15.9, b, 0), polar(14.9, a, 0)]
        at = lambda p, z, k=1: Vector((p.x*k, p.y*k, z))
        order = plan[::-1]
        for i in range(4):
            p, q = order[i], order[(i+1) % 4]
            frame.face(CREAM, [at(p, -2), at(q, -2), at(q, z), at(p, z)])
            frame.face(TEAL, [at(p, .1, 1.003), at(q, .1, 1.003), at(q, .9, 1.003), at(p, .9, 1.003)])
        mid = sum(order, Vector((0, 0, 0)))/4
        o = [mid+(p-mid)*1.1 for p in order]
        for i in range(4):
            p, q = o[i], o[(i+1) % 4]
            frame.face(GOLD, [at(p, z-.05), at(q, z-.05), at(q, z+.12), at(p, z+.12)])
            frame.face(c, [at(p, z+.12), at(q, z+.12), at(mid, z+.5)])
    # Serving windows look away from the ride.
    a, b = radians(180), radians(189)
    p, q = polar(16.14, a, 0), polar(16.14, b, 0)
    for k in range(3):
        u, v = p+(q-p)*(k/3+.03), p+(q-p)*((k+1)/3-.03)
        frame.face(IRON, [Vector((*w.xy, z)) for w, z in ((v, 1.05), (u, 1.05), (u, 2.35), (v, 2.35))][::-1])
        glow.face('ffe9b8', [Vector((w.x-.02, w.y, z)) for w, z in ((v, 1.15), (u, 1.15), (u, 2.25), (v, 2.25))][::-1])


def build():
    global frame, ride, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    frame = Finish('Frame', .6, .05)
    ride = Finish('Ride', .5, .05)
    glow = Finish('Glow', .4, 0, (1, .74, .4))
    floor_and_mounts()
    core()
    canopy()
    surround()
    awning(191, 274, 18)
    awning(294, 316, 4)
    booth()
    for finish in (frame, ride, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE',
                              export_texcoords=False, export_extras=True, export_animations=False)
