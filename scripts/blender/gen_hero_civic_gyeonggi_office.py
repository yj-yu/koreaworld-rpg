"""Gyeonggi provincial office, Gwanggyo. Metres, +X east, Blender -Y south, ry 0.

A curved 25 storey office slab to the north, the lower curved council wing to
the east and a glazed four storey link between them that opens to the plaza.
Outlines follow the map. White floor blades all round, the solar roofs, the
helipad, the sunken roof garden and the paved link terrace with its stepped
oval light follow a satellite view. Storey heights and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/civic-gyeonggi-office.glb'
OX, OZ, BASE = 17, -12, -9.0
GLASS = ['5f7f8f', '6b8b99', '54727f', '7896a1', '4c6675']


def curve(pts, n=2):
    """Smooth arc through surveyed points, given as x east and z south."""
    q = [(x-OX, OZ-z) for x, z in pts]
    q = [q[0]]+q+[q[-1]]
    out = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for k in range(n):
            t = k/n
            out.append(tuple(.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t
                                 + (3*b[i]-a[i]-3*c[i]+d[i])*t**3) for i in (0, 1)))
    return out+[q[-1]]


NORTH = curve([(48.3, -63.6), (36.1, -69), (20.7, -72.1), (3.9, -73.5), (-13.3, -72.6), (-31.1, -67.5), (-46.3, -60.1)])
SOUTH = curve([(-30, -24.9), (-14.1, -30.9), (1.4, -34.8), (19.3, -35.6), (41.5, -34.5)], 3)
OFFICE = NORTH+SOUTH
EAST = curve([(89.1, 26.2), (87.8, 9), (81.7, -6.1), (71.1, -22.1), (60.1, -31.5), (48.2, -39)])
WEST = curve([(31.8, -9.1), (41, -3.3), (47.9, 4), (54.8, 16.2), (57.5, 25.8), (59.3, 36), (59.6, 47.3)], 2)
COUNCIL = EAST+WEST
PLAZA = curve([(-30, -24.9), (-23, -8.8), (-9.1, -1.4), (1.1, 7.3), (10.9, 18.7), (22, 36.7), (30.3, 47.1),
               (38.9, 52.1), (47.3, 52.8), (56.1, 49.7), (59.6, 47.3)], 2)
LINK = PLAZA+WEST[::-1][1:]+SOUTH[::-1][:-1]


def walls(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def blade(wall, z, depth, h=.24, back=0, color='eceeea'):
    """Thin white shelf along a floor line: top, edge and shaded soffit."""
    w = wall.width
    at = lambda u, k, d: wall.at(u, k, d)
    shell.face(color, [at(0, z+h, depth), at(w, z+h, depth), at(w, z+h, back), at(0, z+h, back)])
    shell.face(color, [at(0, z, depth), at(w, z, depth), at(w, z+h, depth), at(0, z+h, depth)])
    shell.face('8e9592', [at(0, z, back), at(w, z, back), at(w, z, depth), at(0, z, depth)])


def offices(plan, levels, crown, lit, rng, ends=()):
    """Continuous glazing behind white blades at every floor, pale end walls."""
    top = levels[-1]
    solid(shell, 'b8bcba', plan, BASE, .02)
    shell.face('aeb1ac', [(*p, top) for p in plan])
    for wi, wall in enumerate(walls(plan)):
        w = wall.width
        for lo in levels[1:]:
            blade(wall, lo-.12, .95)
        blade(wall, crown-.35, .6, .35)
        Bay(wall.at(w, 0, -.4)[:2], wall.at(0, 0, -.4)[:2]).panel(shell, 'c4c7c2', 0, w, top, crown)
        shell.face('eff0ec', [wall.at(0, crown, 0), wall.at(w, crown, 0), wall.at(w, crown, -.4), wall.at(0, crown, -.4)])
        wall.panel(shell, 'dcdeda', 0, w, top, crown)
        if wi in ends:
            # Pale end wall ruled by the same floor blades, one window strip.
            wall.panel(shell, ['cbcbc4']*2+['e2e2dc']*2, 0, w, 0, top)
            wall.panel(glass, '4f6b79', w*.44, w*.12, 6, top, .05)
            for lo, hi in zip(levels[1:], levels[2:]):
                wall.panel(shell, 'a9aca7', 0, w, (lo+hi)/2-.05, (lo+hi)/2+.06, .07)
            continue
        n = max(1, round(w/3))
        m = w/n
        for f, (lo, hi) in enumerate(zip(levels, levels[1:])):
            wall.panel(shell, ['8c969a', '8c969a', 'c9ceca', 'c9ceca'], 0, w, lo, lo+.95)
            wide = 2 if f < 8 else n     # one pane per facet far above the street
            for k in range(0, n, wide):
                step = min(n-k, wide)
                on = rng.random() < lit and f
                c = rng.choice(['8c9a9b', '969b93', '84959a'] if on else GLASS)
                wall.panel(glow if on else glass, [c, c]+[c if on else '405763']*2, k*m, step*m, lo+.95, hi)
        # Mullions only where people pass close by.
        for k in range(n):
            wall.panel(shell, 'd9dcd8', k*m, .12, .1, levels[2], .1)


def roof_field(north, south, z, cells, cut, keep):
    """Deck between two facades with solar tables. cut gives the south edge of the deck."""
    def on(line, t):
        k = min(int(t*(len(line)-1)), len(line)-2)
        f = t*(len(line)-1)-k
        return [line[k][i]+(line[k+1][i]-line[k][i])*f for i in (0, 1)]

    def at(s, t, h):
        a, b = on(north, s), on(south, s)
        return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, h)
    ns, nt = cells
    for i in range(ns):
        a, b = .02+.96*i/ns, .02+.96*(i+1)/ns
        e, f = cut(a), cut(b)
        shell.face('c3c6c1', [at(a, .05, z), at(a, e, z), at(b, f, z), at(b, .05, z)])
        shell.face('d6d8d3', [at(a, e, z-2.1), at(b, f, z-2.1), at(b, f, z), at(a, e, z)])
        for j in range(nt):
            c, d = .09+.86*j/nt, .09+.86*(j+1)/nt
            if d > min(e, f)-.02 or not keep(i, j):
                continue
            g, h = (b-a)*.05, (d-c)*.06
            glass.face('3c434a' if (i+j) % 3 else '444c53', [at(a+g, c+h, z+.5), at(a+g, d-h, z+.75), at(b-g, d-h, z+.75), at(b-g, c+h, z+.5)])
            for u in (.5,):
                glass.face('7a8083', [at(a+(b-a)*(u-.012), c+h, z+.53), at(a+(b-a)*(u-.012), d-h, z+.78),
                                      at(a+(b-a)*(u+.012), d-h, z+.78), at(a+(b-a)*(u+.012), c+h, z+.53)])
    return at


def oval(cx, cy, a, b, z0, z1, mat, color, inner=0, turn=0, n=28):
    """Low oval drum, or a rim when inner is set."""
    from math import cos, pi, sin
    c, s = cos(turn), sin(turn)
    at = lambda k, r, z: (cx+a*r*cos(2*pi*k/n)*c-b*r*sin(2*pi*k/n)*s, cy+a*r*cos(2*pi*k/n)*s+b*r*sin(2*pi*k/n)*c, z)
    for k in range(n):
        mat.face(color, [at(k, 1, z0), at(k+1, 1, z0), at(k+1, 1, z1), at(k, 1, z1)])
        if inner:
            mat.face(color, [at(k, inner, z1), at(k, 1, z1), at(k+1, 1, z1), at(k+1, inner, z1)])
            mat.face('8b908d', [at(k+1, inner, z0), at(k, inner, z0), at(k, inner, z1), at(k+1, inner, z1)])
    if not inner:
        mat.face(color, [at(k, 1, z1) for k in range(n)])


def roofs():
    from math import pi, sin
    z = 110.2-.2
    lens = lambda s: .95 if s < .34 else .95-.5*sin(pi*(s-.34)/.66)
    hub = ((5, 0), (5, 1), (6, 0), (6, 1), (2, 1), (9, 2), (12, 1))
    at = roof_field(NORTH[::-1], SOUTH, z-.4, (16, 6), lens, lambda i, j: (i, j) not in hub and not (j == 0 and i % 5 == 4))
    # Helipad between the solar tables.
    x, y = -9.4, 48.5
    shell.box('e9ebe7', x, y, 11, 11, z-.4, z+.6)
    oval(x, y, 4.4, 4.4, z+.6, z+.66, shell, 'b9bdba', .9)
    for dx, dy, w, d in ((-1.3, 0, .5, 3.4), (1.3, 0, .5, 3.4), (0, 0, 2.2, .5)):
        shell.box('9da2a0', x+dx, y+dy, w, d, z+.6, z+.65)
    for s, t in ((.17, .2), (.74, .24), (.9, .2)):
        p = at(s, t, 0)
        shell.box('bfc2bc', p[0], p[1], 5, 4, z-.4, z+1.1)
        shell.box('6c7476', p[0], p[1], 4, 3, z+1.1, z+1.3)
    oval(-18.4, 30.5, 4.8, 3.9, z-2.4, z+.4, shell, 'dfe2de', .88, .1)
    # Sunken garden along the plaza side.
    for i in range(10):
        a, b = .36+.6*i/10, .36+.6*(i+1)/10
        shell.face('b3a78f' if i % 2 else 'aa9e87', [at(a, lens(a), 108.15), at(a, .97, 108.15), at(b, .97, 108.15), at(b, lens(b), 108.15)])
        if 0 < i < 9:
            e, f = lens(a), lens(b)
            shell.face('66774c', [at(a, .84, 108.6), at(a, .92, 108.6), at(b, .92, 108.6), at(b, .84, 108.6)])
            shell.face('8f9a72' if i % 3 else '66774c', [at(a, e+.03, 108.5), at(a, e+.08, 108.5), at(b, f+.08, 108.5), at(b, f+.03, 108.5)])
    # Council wing: one solar field from end to end.
    line = EAST[::-1]
    roof_field(line, WEST, 54.6, (12, 7), lambda s: .95, lambda i, j: True)


def link():
    """Glazed hall over the plaza with slender columns and a planted roof."""
    top = 19.4
    solid(shell, 'b0b2ad', PLAZA+[(35-OX, OZ+15)], BASE, .02)
    shell.face('cbc5b8', [(*p, top) for p in LINK])
    front = [Bay(a, b) for a, b in zip(PLAZA, PLAZA[1:])]
    rng = Random(5)
    for i, wall in enumerate(front):
        w = wall.width
        n = max(1, round(w/2))
        entry = 7 <= i <= 12
        for k in range(n):
            for lo, hi in ((.2, 5.2), (5.8, 10), (10.4, 14.6), (15, 18.3)):
                on = rng.random() < (.45 if lo < 1 else .14)
                if on:
                    wall.panel(glow, 'b0a78f' if lo < 1 else '9ea59c', k*w/n, w/n, lo, hi, -.3)
                else:
                    c = rng.choice(GLASS)
                    wall.panel(glass, [c, c, '3f5561', '3f5561'], k*w/n, w/n, lo, hi, -.3)
            wall.ledge(shell, 'dfe1dc', k*w/n, .14, .1, 18.4, .1)
            if entry:
                for g in (.42, .58):
                    wall.ledge(shell, 'c8ccc8', (k+g)*w/n, .05, .9, 1.8, .06)
        wall.panel(shell, '767c7c', 0, w, 0, .22, -.25)
        for z in (5.2, 10, 14.6):
            wall.ledge(shell, 'eceeea', 0, w, z, z+.6, .55)
        # Deep eave along the whole plaza front.
        p, q = PLAZA[i], PLAZA[i+1]
        def off(j, d):
            a = front[max(0, j-1)].out
            b = front[min(len(front)-1, j)].out
            m = (a+b)/(1+a.dot(b))
            return (PLAZA[j][0]+m.x*d, PLAZA[j][1]+m.y*d)
        a, b = off(i, 3.4), off(i+1, 3.4)
        c, d = off(i+1, -1), off(i, -1)
        shell.face('d9d6cb', [(*r, 18.3) for r in (d, c, b, a)])
        shell.face('f0f0eb', [(*a, 18.3), (*b, 18.3), (*b, 20.2), (*a, 20.2)])
        shell.face('d9dbd6', [(*r, 20.2) for r in (a, b, c, d)])
        shell.face('b9bcb8', [(*c, 19.4), (*d, 19.4), (*d, 20.2), (*c, 20.2)])
        e, f = off(i, 1.8), off(i+1, 1.8)
        g, h = off(i+1, 1.5), off(i, 1.5)
        glow.face('e6dcc0', [(*r, 18.26) for r in (h, g, f, e)])
        if 1 < i < len(front)-2 and i % 2 == 0:
            x, y = off(i, 2.8)
            shell.box('e6e7e2', x, y, .55, .55, BASE, 18.3)
        if entry:
            a, b, c, d = off(i, 5.2), off(i+1, 5.2), off(i+1, 0), off(i, 0)
            shell.face('f0f0eb', [(*r, 4.75) for r in (a, b, c, d)])
            shell.face('cfcabb', [(*r, 4.4) for r in (d, c, b, a)])
            shell.face('e8e9e5', [(*a, 4.4), (*b, 4.4), (*b, 4.75), (*a, 4.75)])
            u, v = off(i, 4.4), off(i+1, 4.4)
            s, t = off(i+1, 4.1), off(i, 4.1)
            glow.face('efe3c4', [(*r, 4.37) for r in (t, s, v, u)])
    for (i, dirs) in ((7, 1), (13, -1)):
        x, y = off(i, 0)
        a, b = off(i, 5.2), off(i, 0)
        side = [(*a, 4.4), (*b, 4.4), (*b, 4.75), (*a, 4.75)]
        shell.face('e8e9e5', side[::-1] if dirs > 0 else side)
    # Glazed end between the two buildings.
    gap = Bay(WEST[0], SOUTH[-1])
    gap.panel(shell, 'c9ccc7', 0, gap.width, BASE, top)
    for z in (1, 5.8, 10.4, 15):
        gap.panel(glass, '5f7f8f', .6, gap.width-1.2, z, z+3.4, .05)
    # Stepped oval light over the lobby beside the council wing.
    x, y = 31.4, -37.6
    for k in range(5):
        oval(x, y, 6.6-1.0*k, 5.2-.8*k, top, top+.5+.42*k, shell, ('dcdcd4', 'b7b9b2')[k % 2], .82, 1.9, 24)
    oval(x, y, 1.9, 1.5, top, top+1.6, glow, '8ea1a6', 0, 1.9, 20)
    # Joints fan out from the plaza front, planted strips curve between them.
    p, q = LINK_AXIS
    for k in range(9):
        t = k/8
        a, b = mix(PLAZA, .12+.62*t), mix(q, t)
        shell.face('a29c90', band(a, b, .12, top+.03))
    for lane, (t0, t1) in enumerate(((.02, .34), (.0, .3), (.08, .42))):
        side = []
        for w in (0, 1):
            side.append([lerp(mix(PLAZA, .14+.16*lane+.62*t), mix(q, .1+.3*lane+.3*t), .25+.5*t+.09*w) for t in [t0+(t1-t0)*k/6 for k in range(7)]])
        for k in range(6):
            quad = [side[0][k], side[0][k+1], side[1][k+1], side[1][k]]
            area = sum(quad[i-1][0]*quad[i][1]-quad[i][0]*quad[i-1][1] for i in range(4))
            quad = quad if area > 0 else quad[::-1]
            solid(shell, ('6f7f4f', '7d8b58', '66774c')[k % 3], quad, top, top+.55)
    for k in range(5):
        x, y = 20.6+1.0*k, -40-2.9*k
        solid(shell, ('6f7f4f', '7d8b58')[k % 2], [(x-1.8, y-1.6), (x+1.8, y-1.6), (x+1.8, y+1.4), (x-1.8, y+1.4)], top, top+.6)
    # Glass balustrade behind the eave.
    for a, b in zip(PLAZA[1:], PLAZA[2:-1]):
        wall = Bay(a, b)
        wall.panel(glass, '9db4ba', 0, wall.width, top+.8, top+1.9, -1.1)
        Bay(b, a).panel(glass, '9db4ba', 0, wall.width, top+.8, top+1.9, 1.12)


def lerp(a, b, t):
    return tuple(a[i]+(b[i]-a[i])*t for i in (0, 1))


def mix(line, t):
    t = min(max(t, 0), 1)*(len(line)-1)
    k = min(int(t), len(line)-2)
    return lerp(line[k], line[k+1], t-k)


def band(a, b, w, z):
    d = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
    n = (-(b[1]-a[1])/d*w, (b[0]-a[0])/d*w)
    return [(a[0]-n[0], a[1]-n[1], z), (b[0]-n[0], b[1]-n[1], z), (b[0]+n[0], b[1]+n[1], z), (a[0]+n[0], a[1]+n[1], z)]


LINK_AXIS = PLAZA, SOUTH[3:]+WEST[:-3]


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Finish('White fins and stone', .6, .06)
    glass = Finish('Office glazing', .25, .3)
    glow = Finish('Office glow', .32, .12, (.5, .43, .31))
    rng = Random(25)
    offices(OFFICE, [0, 6]+[6+4.25*k for k in range(1, 25)], 110, .1, rng, (12, 25))
    offices(COUNCIL, [0, 6]+[6+4.25*k for k in range(1, 12)], 55, .12, rng, (10, 23))
    link()
    roofs()
    for finish in (shell, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
