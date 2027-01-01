"""Dapdong Cathedral, Incheon. Run node scripts/regional-landmarks/build-bespoke.mjs incheon-dapdong-cathedral.

Metres. The apse points along +X, the three towers stand at -X and
Blender +Y is the north side. The ground plan follows the mapped outline.
A satellite picture shows one unbroken roof whose ridge runs to the end of
the apse, with two rows of small vents and no cross roof over the side arms.
Heights, bay spacing, tower stages, side arms and stone trim are estimates.
The arch, dome and roof helpers are shared by the other old port models.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid


HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
BRICK, DEEP, GRANITE, PALE = '96513f', '7d4236', 'b9b3a6', 'cdc8bb'
COPPER, TILE, DARK = '6f8d80', '4b4f52', '23282c'
EAVE, RIDGE, ARM = 8.8, 13.9, 6.1
PANES = ['4d6f86', '7d5f6d', '8a7a4e', '4f7766', '5e6687', '86604f']


def shade(color, k):
    return bytes(max(0, min(255, round(int(color[i:i+2], 16)*k))) for i in (0, 2, 4)).hex()


def outline(xc, w, sill, spring, rise, n):
    """Opening seen from outside, counterclockwise from the lower left. rise 0 is a flat head."""
    r = w/2
    head = [(xc+r*cos(pi*i/n), spring+rise*r*sin(pi*i/n)) for i in range(n+1)] if rise else \
        [(xc+r, spring), (xc-r, spring)]
    return [(xc-r, sill), (xc+r, sill)] + head


def pierced(mat, color, bay, lo, hi, holes, start=0, end=None, depth=.32, n=8, back=0, inner=None):
    """Wall with real openings. holes hold (centre, width, sill, spring, rise). Returns the outlines."""
    x, end, out = start, bay.width if end is None else end, []
    pair = [shade(color, .9)]*2+[color]*2
    for xc, w, sill, spring, rise in sorted(holes):
        l, r = xc-w/2, xc+w/2
        if l > x+.001:
            bay.panel(mat, pair, x, l-x, lo, hi, back)
        if sill > lo+.001:
            bay.panel(mat, pair, l, w, lo, sill, back)
        path = outline(xc, w, sill, spring, rise, n)
        for (a, za), (b, zb) in zip(path[2:], path[3:]):
            mat.face(color, [bay.at(b, zb, back), bay.at(a, za, back), bay.at(a, hi, back), bay.at(b, hi, back)])
        for (a, za), (b, zb) in zip(path, path[1:]+path[:1]):
            if a != b or za != zb:
                mat.face(shade(inner or color, .72), [bay.at(a, za, back), bay.at(b, zb, back),
                                                      bay.at(b, zb, back-depth), bay.at(a, za, back-depth)])
        out.append(path)
        x = r
    if end > x+.001:
        bay.panel(mat, pair, x, end-x, lo, hi, back)
    return out


def pane(mat, color, bay, path, depth):
    pts = [p for i, p in enumerate(path) if p != path[i-1]]
    mat.face(color, [bay.at(x, z, depth) for x, z in pts])


def surround(mat, color, bay, xc, w, sill, spring, rise, t=.2, out=.07, n=8, foot=True):
    """Raised stone band beside and over an opening."""
    def ring(extra):
        return outline(xc, w+2*extra, sill, spring, rise and rise*(w/2+extra)/(w/2+extra), n)[1:]+[(xc-w/2-extra, sill)]
    a, b = ring(0), ring(t)
    if not rise:
        b = [(x, z+(t if z > sill else 0)) for x, z in b]
    for i in range(len(a)-1):
        if a[i] == a[i+1]:
            continue
        mat.face(color, [bay.at(*b[i], out), bay.at(*b[i+1], out), bay.at(*a[i+1], out), bay.at(*a[i], out)])
        mat.face(shade(color, .8), [bay.at(*b[i]), bay.at(*b[i+1]), bay.at(*b[i+1], out), bay.at(*b[i], out)])
        mat.face(shade(color, .7), [bay.at(*a[i], out), bay.at(*a[i+1], out), bay.at(*a[i+1]), bay.at(*a[i])])
    if foot:
        bay.ledge(mat, color, xc-w/2-t, w+2*t, sill-.16, sill, out+.08)


def turned(mat, color, cx, cy, section, n=16, phase=0):
    """Dome, drum or cone from (radius, height) pairs, listed from the bottom up."""
    for k, ((r0, z0), (r1, z1)) in enumerate(zip(section, section[1:])):
        c = color[k] if isinstance(color, list) else color
        for i in range(n):
            a, b = (phase+2*pi*i/n, phase+2*pi*(i+1)/n)
            p = [(cx+r0*cos(a), cy+r0*sin(a), z0), (cx+r0*cos(b), cy+r0*sin(b), z0),
                 (cx+r1*cos(b), cy+r1*sin(b), z1), (cx+r1*cos(a), cy+r1*sin(a), z1)]
            if r1 < .01:
                p.pop()
            elif r0 < .01:
                p.pop(1)
            mat.face(c, p)


def ngon(cx, cy, r, n, phase=0):
    return [(cx+r*cos(phase+2*pi*i/n), cy+r*sin(phase+2*pi*i/n)) for i in range(n)]


def slab(mat, color, corners, thick=.16):
    """Thin roof plane. corners run counterclockwise seen from above."""
    low = [(x, y, z-thick) for x, y, z in corners]
    mat.face(color, corners)
    mat.face(shade(color, .55), low[::-1])
    for i in range(len(corners)):
        mat.face(shade(color, .75), [low[i-1], low[i], corners[i], corners[i-1]])


def cross(mat, color, x, y, z, h, along='y'):
    mat.box(color, x, y, .13, .13, z, z+h)
    size = (.13, h*.56) if along == 'y' else (h*.56, .13)
    mat.box(color, x, y, *size, z+h*.6, z+h*.6+.13)


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(HEROES / name), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'


def stained(bay, xc, w, sill, spring, lit, out=0, depth=.3):
    """Leaded coloured window, bars and granite frame inside one reveal."""
    path = outline(xc, w, sill, spring, 1, 8)
    c = rng.choice(PANES)
    pane(lamps if lit else sheen, [shade(c, 1.05)]*2+[shade(c, .72)]*(len(path)-2), bay, path, out-depth)
    bay.panel(sheen, DARK, xc-.04, .08, sill, spring+w/2, out-depth+.03)
    for k in range(1, max(2, round((spring-sill)/.8))+1):
        z = sill+(spring-sill)*k/max(2, round((spring-sill)/.8))
        bay.panel(sheen, DARK, xc-w/2, w, z-.03, z+.03, out-depth+.02)


def band(bay, z, h=.22, out=.1, color=GRANITE):
    bay.ledge(brick, color, 0, bay.width, z, z+h, out)


def nave():
    # Buttressed side walls, one tall window in each bay.
    for side in (-1, 1):
        for x0, x1 in [(-20.3, 9.1)]:
            bay = Bay((x0, -7.1), (x1, -7.1)) if side < 0 else Bay((x1, 7.1), (x0, 7.1))
            n, w = 7, (x1-x0)/7
            holes = [((i+.5)*w, 1.45, 3.1, 6.45, 1) for i in range(n)]
            pierced(brick, BRICK, bay, .9, EAVE, holes)
            bay.ledge(brick, GRANITE, 0, bay.width, -2.5, .9, .16)
            for i, (xc, ww, sill, spring, rise) in enumerate(holes):
                stained(bay, xc, ww, sill, spring, rng.random() < .5)
                surround(brick, PALE, bay, xc, ww, sill, spring, rise, .2)
            for i in range(n+1):
                u = min(max(i*w-.34, 0), bay.width-.68)
                bay.ledge(brick, DEEP, u, .68, .9, 5.2, .62)
                bay.ledge(brick, GRANITE, u-.05, .78, 5.2, 5.38, .68)
                bay.ledge(brick, BRICK, u+.04, .6, 5.38, 7.9, .36)
                bay.ledge(brick, GRANITE, u-.02, .72, 7.9, 8.05, .44)
            # Corbel course below the eaves.
            for i in range(int(bay.width/.55)):
                bay.ledge(brick, DEEP, .1+i*.55, .27, EAVE-.5, EAVE-.22, .2)
            band(bay, EAVE-.22, .22, .28, PALE)
    # One roof from the front to the end of the apse.
    for s in (-1, 1):
        q = [(x, s*y, rake(y)) for x, y in ((-22.5, 7.75), (17.9, 7.75), (22.2, 6.6), (25, 3.9), (25, 0), (-22.5, 0))]
        slab(sheen, TILE, q if s < 0 else q[::-1])
        for i in range(30):
            x = -22.2+i*1.6
            low = 7.75 if x < 17.8 else 7.75-(x-17.9)*.27 if x < 22.1 else 6.6-(x-22.2)*.96
            q = [(x, s*low, rake(low)+.03), (x+.07, s*low, rake(low)+.03), (x+.07, 0, RIDGE+.03), (x, 0, RIDGE+.03)]
            sheen.face('5b6063', q if s < 0 else q[::-1])
        for y, xs in ((2.4, (-15.5, -8.5, -1.5, 5.5, 12.5, 20.5)), (6.1, (-15.5, -8, 12.5))):
            for x in xs:
                sheen.box('3c4043', x, s*y, .55, .5, rake(y)-.2, rake(y)+.55)
    sheen.box('5f6466', 1.2, 0, 47.4, .34, RIDGE-.05, RIDGE+.14)
    cross(brick, PALE, 24.8, 0, RIDGE, 1.3)


def rake(y):
    """Height of the roof plane at the distance y from the ridge."""
    return RIDGE-(RIDGE-EAVE)*y/7.75


def transept():
    for s in (-1, 1):
        a, b = ((9.1, -10), (17.6, -10)) if s < 0 else ((17.6, 10), (9.1, 10))
        end = Bay(a, b)
        # Low arms with lean-to roofs, below the eaves of the nave.
        hole = [(2.3, 1.15, 2, 4.1, 1), (end.width/2, 1.5, 2, 4.2, 1), (end.width-2.3, 1.15, 2, 4.1, 1)]
        pierced(brick, BRICK, end, .9, ARM, hole)
        end.ledge(brick, GRANITE, 0, end.width, -2.5, .9, .16)
        for h in hole:
            stained(end, *h[:4], rng.random() < .6)
            surround(brick, PALE, end, *h, .2)
        band(end, ARM-.2, .2, .14, PALE)
        for u in (0, end.width-.7):
            end.ledge(brick, DEEP, u, .7, .9, 5.2, .42)
            end.ledge(brick, PALE, u-.05, .8, 5.2, 5.38, .5)
        # Nave wall above the arm.
        wall = [(9.1, s*7.1), (17.6, s*7.1)][::-s]
        Bay(*wall).panel(brick, BRICK, 0, 8.5, 6, 9.2)
        # Return walls from the arm to the nave.
        for x in (9.1, 17.6):
            p, q = ((x, s*7.1), (x, s*10))
            ret = Bay(p, q) if (x < 10) == (s > 0) else Bay(q, p)
            if (x < 10):
                ret = Bay((x, 10), (x, 7.1)) if s > 0 else Bay((x, -7.1), (x, -10))
            else:
                ret = Bay((x, 7.1), (x, 10)) if s > 0 else Bay((x, -10), (x, -7.1))
            ret.panel(brick, BRICK, 0, ret.width, -2.5, ARM)
            inner = 0 if (x < 10) != (s > 0) else ret.width
            brick.face(BRICK, [ret.at(0, ARM), ret.at(ret.width, ARM), ret.at(inner, 7.7)])
        q = [(8.8, s*10.35, ARM), (17.9, s*10.35, ARM), (17.9, s*7.1, 7.75), (8.8, s*7.1, 7.75)]
        slab(sheen, COPPER, q if s < 0 else q[::-1])


def apse():
    plan = [(17.6, -7.1), (21.4, -6.2), (24.1, -3.6), (24.1, 3.6), (21.4, 6.2), (17.6, 7.1)]
    for a, b in zip(plan, plan[1:]):
        bay = Bay(a, b)
        hole = [(bay.width/2, 1.2, 3.2, 6, 1)]
        pierced(brick, BRICK, bay, .9, 8, hole)
        bay.ledge(brick, GRANITE, 0, bay.width, -2.5, .9, .14)
        stained(bay, *hole[0][:4], True)
        surround(brick, PALE, bay, *hole[0], .18)
        band(bay, 7.75, .25, .2, PALE)
        bay.ledge(brick, DEEP, 0, .5, .9, 7.3, .3)
        # The wall climbs to the slopes of the main roof.
        top = [bay.at(0, rake(abs(a[1]))-.1), bay.at(bay.width, rake(abs(b[1]))-.1)]
        if a[1]*b[1] < 0:
            top.insert(1, bay.at(bay.width/2, RIDGE-.1))
        brick.face([BRICK, BRICK]+[DEEP]*len(top), [bay.at(0, 8), bay.at(bay.width, 8)]+top[::-1])


def annexes():
    # Lean-to sacristy on the south side.
    plan = [(-1.3, -10), (9.1, -10)]
    bay = Bay(*plan)
    holes = [(1.7+i*2.33, .95, 1.6, 2.95, 1) for i in range(4)]
    pierced(brick, BRICK, bay, .6, 4.1, holes)
    bay.ledge(brick, GRANITE, 0, bay.width, -2.5, .6, .1)
    for h in holes:
        stained(bay, *h[:4], rng.random() < .5)
        surround(brick, PALE, bay, *h, .14)
    band(bay, 3.95, .16, .14, PALE)
    west = Bay((-1.3, -7.1), (-1.3, -10))
    west.panel(brick, BRICK, 0, 2.9, -2.5, 4.1)
    brick.face(BRICK, [west.at(0, 4.1), west.at(2.9, 4.1), west.at(0, 5.5)])
    door(west, 1.45, 1.1, 0, 2.2)
    slab(sheen, COPPER, [(-1.6, -10.3, 4.12), (9.1, -10.3, 4.12), (9.1, -7.1, 5.6), (-1.6, -7.1, 5.6)])
    # Small north porch.
    solid(brick, BRICK, [(-1.9, 7.1), (1.6, 7.1), (1.6, 10.7), (-1.9, 10.7)], -2.5, 3.5)
    porch = Bay((1.6, 10.7), (-1.9, 10.7))
    door(porch, 1.75, 1.5, 0, 2.35)
    porch.ledge(brick, GRANITE, .6, 2.3, -.6, .06, .9)
    for u in (0, porch.width-.4):
        porch.ledge(brick, PALE, u, .4, -.2, 3.5, .08)
    brick.face(DEEP, [porch.at(0, 3.5), porch.at(3.5, 3.5), porch.at(1.75, 5)])
    for x0, x1 in ((-2.2, -.15), (1.9, -.15)):
        q = [(x0, 7.1, 3.45), (x1, 7.1, 5.1), (x1, 11, 5.1), (x0, 11, 3.45)]
        slab(sheen, COPPER, q[::-1] if x0 < 0 else q)


def door(bay, xc, w, lo, spring, leaf='4a3227', out=.05):
    path = outline(xc, w, lo, spring, 1, 8)
    pane(brick, shade(leaf, .8), bay, path, out)
    for k in (-1, 0):
        u = xc+k*w/2+.05
        for j in range(2):
            z = lo+.15+j*(spring-lo-.1)/2
            bay.panel(brick, leaf, u, w/2-.1, z, z+(spring-lo-.35)/2, out+.03)
        bay.ledge(sheen, 'a58b52', xc+(.07 if k else -.12), .05, lo+.9, lo+1.4, out+.09)
    fan = outline(xc, w-.3, spring+.08, spring+.08, 1, 8)
    pane(lamps, 'b79a68', bay, fan[1:-1], out+.05)
    surround(brick, PALE, bay, xc, w, lo, spring, 1, .2, out+.1, foot=False)


def facade():
    x = -22.9
    front = Bay((x, 7), (x, -7))
    # Sloping gable shoulders between the towers.
    for a, b in ((1.3, 4.6), (9.4, 12.7)):
        hole = [((a+b)/2, 1.5, 0, 2.5, 1)]
        pierced(brick, BRICK, front, 0, 4.7, hole, a, b, .35)
        door(front, (a+b)/2, 1.5, 0, 2.5, out=-.3)
        surround(brick, PALE, front, (a+b)/2, 1.5, 0, 2.5, 1, .28, .1, foot=False)
        up = [((a+b)/2, 1.0, 5.7, 7.6, 1)]
        pierced(brick, BRICK, front, 4.7, 9, up, a, b)
        stained(front, *up[0][:4], True)
        surround(brick, PALE, front, *up[0], .18)
        front.ledge(brick, PALE, a, b-a, 4.55, 4.78, .12)
        h0, h1 = (9.4, 12.2) if a < 5 else (12.2, 9.4)
        brick.face([BRICK, BRICK, DEEP, DEEP], [front.at(a, 9), front.at(b, 9), front.at(b, h1), front.at(a, h0)])
        cop = [front.at(a, h0+.1, .16), front.at(b, h1+.1, .16), front.at(b, h1+.1, -.5), front.at(a, h0+.1, -.5)]
        slab(brick, PALE, cop, .24)
        front.panel(brick, GRANITE, a, b-a, -2.5, 0, 0)
    # Close the back of the raised front wall.
    back = Bay((-22.4, -7), (-22.4, 7))
    brick.face(DEEP, [back.at(0, EAVE-1), back.at(14, EAVE-1), back.at(7, 13.6)])

    # Corner turrets, octagonal with a small open belfry and dome.
    for s in (-1, 1):
        cx, cy, ph = -21.75, s*5.7, pi/8
        solid(brick, GRANITE, ngon(cx, cy, 1.95, 8, ph), -2.5, 1)
        ring = ngon(cx, cy, 1.78, 8, ph)
        for i in range(8):
            bay = Bay(ring[i], ring[(i+1) % 8])
            m = bay.width/2
            pierced(brick, BRICK, bay, 1, 8.2, [(m, .42, 5.2, 7, 1)], depth=.2, n=4)
            pane(sheen, DARK, bay, outline(m, .42, 5.2, 7, 1, 4), -.2)
            pierced(brick, BRICK, bay, 8.2, 11.1, [], depth=.2)
            pierced(brick, BRICK, bay, 11.1, 14.1, [(m, .62, 11.6, 13.1, 1)], depth=.3, n=6)
            pane(lamps, '6b5746', bay, outline(m, .62, 11.6, 13.1, 1, 6), -.3)
            surround(brick, PALE, bay, m, .62, 11.6, 13.1, 1, .12, .05, 6)
            for k in range(4):
                bay.panel(sheen, '55493f', m-.31, .62, 11.7+k*.36, 11.85+k*.36, -.24)
        for z, r, h in ((4.6, 1.92, .2), (8.2, 1.92, .22), (11.0, 1.98, .26), (14.1, 2.08, .3)):
            solid(brick, PALE, ngon(cx, cy, r, 8, ph), z, z+h, True)
        turned(sheen, COPPER, cx, cy, [(1.84, 14.4), (1.88, 14.85), (1.62, 15.5), (1.05, 16.15), (.5, 16.65), (.3, 17.1), (.4, 17.2), (0, 17.8)], 8, ph)
        cross(sheen, 'b9a36a', cx, cy, 17.7, 1.05)

    # Main tower. Square shaft, octagonal bell stage and ribbed dome.
    cx, r = -20.65, 2.85
    plan = rect(cx, 0, 2*r, 2*r)
    faces = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    solid(brick, GRANITE, rect(cx, 0, 2*r+.35, 2*r+.35), -2.5, 0)
    for i, bay in enumerate(faces):
        w, m = bay.width, bay.width/2
        if i == 3:
            pierced(brick, BRICK, bay, 0, 6.1, [(m, 2.9, 0, 3.2, 1)], depth=.95, n=12, inner=GRANITE)
            # Three stepped granite orders inside the porch arch.
            for k in range(3):
                surround(brick, [PALE, GRANITE, PALE][k], bay, m, 2.9-.5*k, 0, 3.2, 1, .25, .12-.3*k, 12, False)
            for k in range(3):
                for s in (-1, 1):
                    p = bay.at(m+s*(1.52-.25*k), 0, .02-.3*k)
                    turned(brick, GRANITE, p[0], p[1], [(.13, 0), (.13, .3), (.09, .34), (.09, 2.95), (.15, 3.2)], 8)
            door(bay, m, 1.9, 0, 3.0, out=-.85)
            # Tall arched window with two lights and an oculus, framed in granite.
            big = (m, 2.3, 6.9, 9.35, 1)
            path = pierced(brick, BRICK, bay, 6.1, 11.4, [big], depth=.5, n=14, inner=GRANITE)[0]
            pane(lamps, '6b6079', bay, path, -.5)
            surround(brick, PALE, bay, *big, .3, .12, 14)
            surround(brick, GRANITE, bay, m, 1.9, 6.9, 9.35, 1, .2, -.25, 14, False)
            for s in (-.49, .49):
                pane(lamps, '4d6f86', bay, outline(m+s, .8, 6.95, 8.9, 1, 8), -.44)
                surround(brick, PALE, bay, m+s, .8, 6.95, 8.9, 1, .09, -.36, 8, False)
                for k in range(5):
                    c = [(m+s+.2*cos(2*pi*q/8), 7.25+.42*k+.2*sin(2*pi*q/8)) for q in range(8)]
                    pane(lamps, PANES[k], bay, c, -.42)
            for rad, col, d in ((.42, PALE, -.42), (.33, '9a7c48', -.4), (.14, '86604f', -.39)):
                pane(lamps if d > -.42 else brick, col, bay, [(m+rad*cos(2*pi*j/12), 9.78+rad*sin(2*pi*j/12)) for j in range(12)], d)
        else:
            bay.panel(brick, BRICK, 0, w, 0, 11.4)
        holes = [(m+d, .85, 12.5, 15, 1) for d in (-1.0, 1.0)]
        pierced(brick, BRICK, bay, 11.4, 16.7, holes, depth=.35)
        for h in holes:
            pane(sheen, DARK, bay, outline(*h, 8), -.35)
            surround(brick, PALE, bay, *h, .15)
            for k in range(6):
                bay.ledge(sheen, '6a5a4c', h[0]-.42, .84, 12.65+.4*k, 12.74+.4*k, -.2)
        for k in range(9):
            bay.ledge(brick, DEEP, .3+k*.6, .3, 16.2, 16.5, .2)
    for z, d in ((5.95, .14), (11.3, .2), (16.45, .32)):
        solid(brick, PALE, rect(cx, 0, 2*r+2*d, 2*r+2*d), z, z+.25, True)
    # Brick corner piers with alternating granite quoins.
    for sx in (-1, 1):
        for sy in (-1, 1):
            solid(brick, DEEP, rect(cx+sx*(r-.22), sy*(r-.22), .76, .76), 0, 16.4)
            for k in range(13):
                size = .86 if k % 2 else .82
                brick.box(PALE, cx+sx*(r+.2-size/2), sy*(r+.2-size/2), size, size, .4+1.22*k, .75+1.22*k)
    solid(brick, PALE, rect(cx, 0, 2*r+.8, 2*r+.8), 16.7, 17, True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            solid(brick, GRANITE, rect(cx+sx*2.5, sy*2.5, .66, .66), 17, 18.1)
            turned(brick, PALE, cx+sx*2.5, sy*2.5, [(.52, 18.1), (.44, 18.3), (0, 19.2)], 4, pi/4)
    ring = ngon(cx, 0, 2.55, 8, pi/8)
    for i in range(8):
        bay = Bay(ring[i], ring[(i+1) % 8])
        m = bay.width/2
        h = (m, .95, 18.1, 20.1, 1)
        pierced(brick, BRICK, bay, 17, 21.5, [h], depth=.4)
        pane(lamps, '6e5945', bay, outline(*h, 8), -.4)
        surround(brick, PALE, bay, *h, .16)
        for k in range(5):
            bay.ledge(sheen, '5d5046', m-.47, .94, 18.2+k*.4, 18.29+k*.4, -.25)
        bay.ledge(brick, GRANITE, -.1, .24, 17, 21.3, .1)
        bay.ledge(brick, GRANITE, bay.width-.14, .24, 17, 21.3, .1)
    solid(brick, PALE, ngon(cx, 0, 2.95, 8, pi/8), 21.4, 21.8, True)
    dome = [(2.78, 21.8), (2.86, 22.4), (2.66, 23.2), (2.15, 24), (1.45, 24.65), (.85, 25.15), (.56, 25.6)]
    turned(sheen, [COPPER, COPPER, shade(COPPER, 1.05), shade(COPPER, 1.08), shade(COPPER, 1.1), shade(COPPER, 1.12)], cx, 0, dome, 8, pi/8)
    for i in range(8):
        t = pi/8+i*pi/4
        for (r0, z0), (r1, z1) in zip(dome, dome[1:]):
            q = [(cx+(r0+.06)*cos(t+e), (r0+.06)*sin(t+e), z0) for e in (-.035, .035)] + \
                [(cx+(r1+.06)*cos(t+e), (r1+.06)*sin(t+e), z1+.03) for e in (.035, -.035)]
            sheen.face('8aa396', q)
    turned(sheen, shade(COPPER, .9), cx, 0, [(.6, 25.55), (.48, 25.7), (.48, 26.3), (.66, 26.4), (.3, 26.8), (0, 27.3)], 8, pi/8)
    cross(sheen, 'c2ab6b', cx, 0, 27, 1.7)
    # Broad granite steps before the three doors.
    for k in range(4):
        brick.box(shade(GRANITE, 1-.04*k), -24.1-.18*k, 0, 1.3+.36*k, 13.6+.5*k, -1.2, -.02-.15*k)
    for y in (-3.05, 3.05):
        lamps.box('d8c79c', -23.75, y, .2, .24, 2.75, 3.15)
        sheen.box(DARK, -23.7, y, .3, .3, 3.15, 3.22)


def build():
    global brick, sheen, lamps, rng
    start()
    brick = Finish('Red brick and granite', .82, .0)
    sheen = Finish('Copper, slate and leaded glass', .48, .18)
    lamps = Finish('Stained glass glow', .4, .05, (.42, .29, .16))
    rng = Random(1937)
    nave()
    transept()
    apse()
    annexes()
    facade()
    for finish in (brick, sheen, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-dapdong-cathedral.glb')
