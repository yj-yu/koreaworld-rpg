"""Odusan Unification Observatory, Paju.

Metres. Local u runs along the entrance front, v out of it to the north east.
The masses line up on one axis: battered stone wings with a bronze coloured
canopy, the theatre block with a green roof, the split lift tower and the round
glass observatory, then a lookout terrace. Plan and roofs follow the satellite
picture and the mapped outline, the elevations follow two tourism photos.
Level 0 is the entrance floor. Heights are read from the photos.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

MODELS = Path(__file__).resolve().parents[2] / 'public/models/heroes'
GRANITE, PALE, JOINT, DARK, BASE = 'c8c0b0', 'dcd7ca', '9f9788', '39424a', 'b5ac9b'
TINTS = ['56707b', '4b646f', '5f7a84', '688089', '506a72']
U, V, FRONT = (.8829, -.4695), (.4695, .8829), (20.1, 37.7)
TURF, BRONZE, SMOOTH = '3f6b3c', '7a5a34', 'cbc3b3'


def ccw(plan):
    """World plan (x, z south) to a counterclockwise Blender plan (x, y north)."""
    p = [(x, -z) for x, z in plan]
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1]))
    return p if area > 0 else p[::-1]


def edges(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def offset(plan, d):
    """Move every edge of a counterclockwise plan outward by d with mitred corners."""
    out, e = [], edges(plan)
    for a, b, p in zip(e[-1:]+e[:-1], e, plan):
        k = d/max(.35, 1+a.out.dot(b.out))
        out.append((p[0]+k*(a.out.x+b.out.x), p[1]+k*(a.out.y+b.out.y)))
    return out


def ring(mat, color, outer, inner, lo, hi, under=True):
    """Band with top and soffit between two plans of equal point count."""
    n = len(outer)
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = outer[i], outer[j], inner[j], inner[i]
        mat.face(color, [(*a, lo), (*b, lo), (*b, hi), (*a, hi)])
        mat.face(color, [(*a, hi), (*b, hi), (*c, hi), (*d, hi)])
        if under:
            mat.face(color, [(*b, lo), (*a, lo), (*d, lo), (*c, lo)])
        mat.face(color, [(*c, lo), (*d, lo), (*d, hi), (*c, hi)])


def circle(c, r, n, turn=0):
    return [(c[0]+r*cos(2*pi*(i+turn)/n), c[1]+r*sin(2*pi*(i+turn)/n)) for i in range(n)]


def railing(mat, plan, z, h=1.1, step=2.2, color='8d959a', closed=True):
    """Thin posts and three rails, seen from both sides."""
    for bay in edges(plan)[:None if closed else -1]:
        n = max(1, round(bay.width/step))
        for i in range(n):
            bay.ledge(mat, color, i*bay.width/n, .05, z, z+h, .05)
        for k in (.4, .7, 1):
            bay.ledge(mat, color, 0, bay.width, z+h*k-.05, z+h*k, .05)


def windows(bay, lo, hi, sill, head, module, wide, rng, lit=.12, reveal=.34, color=GRANITE):
    """One storey. Glass in the wall line, granite piers and bands in front."""
    n = max(1, int(bay.width/module))
    w = bay.width/n
    pier = w*(1-wide)
    bay.panel(glass, DARK, 0, bay.width, lo, hi)
    bay.ledge(stone, color, 0, bay.width, lo, sill, reveal)
    bay.ledge(stone, color, 0, bay.width, head, hi, reveal)
    for i in range(n+1):
        a, b = max(0, i*w-pier/2), min(bay.width, i*w+pier/2)
        bay.ledge(stone, color, a, b-a, sill, head, reveal)
    for i in range(n):
        u, v = i*w+pier/2, w-pier
        mat = glow if rng.random() < lit else glass
        bay.panel(mat, [rng.choice(TINTS)]*2+['34454f']*2, u, v, sill, head, .03)
        bay.panel(trim, '4d565c', u+v/2-.035, .07, sill, head, .07)
        bay.panel(trim, '4d565c', u, v, head-.62, head-.55, .07)


def at(u, v):
    return FRONT[0]+u*U[0]+v*V[0], FRONT[1]+u*U[1]+v*V[1]


def lot(points):
    return [at(*p) for p in points]


def box(u0, u1, v0, v1):
    return lot([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def arc(u, v, r, a0, a1, n):
    return [(u+r*cos(a0+(a1-a0)*i/n), v+r*sin(a0+(a1-a0)*i/n)) for i in range(n+1)]


def courses(bay, lo, hi, step=1.1, long=2.4, start=0, end=None, d=.02):
    """Joints of large granite slabs."""
    end = bay.width if end is None else end
    z = lo+step
    while z < hi-.2:
        bay.panel(stone, JOINT, start, end-start, z, z+.05, d)
        z += step
    n = max(1, round((end-start)/long))
    for k in range(1, n):
        bay.panel(stone, JOINT, start+k*(end-start)/n, .05, lo, hi, d)


def parapet(plan, z, h, w=.45, color=PALE):
    ring(stone, color, plan, offset(plan, -w), z, z+h, False)


def wing(side, rng):
    """Rough stone wall that leans back, with three slits and a smooth coping."""
    u0, u1 = (7.6, 16.6) if side > 0 else (-16.6, -7.6)
    out = .9
    foot = [(u0-(out if side < 0 else 0), out), (u1+(out if side > 0 else 0), out)]
    top = [(u0, 0), (u1, 0)]
    levels = [-5, 0, .75, 1.5, 2.25, 3, 3.75, 4.5, 5.2]
    at_z = lambda z: max(0, 1-max(0, z)/5.2)
    def corner(i, z):
        k = at_z(z)
        return (top[i][0]+(foot[i][0]-top[i][0])*k, top[i][1]+(foot[i][1]-top[i][1])*k)
    for lo, hi in zip(levels, levels[1:]):
        a, b, c, d = corner(0, lo), corner(1, lo), corner(1, hi), corner(0, hi)
        n = 8
        for k in range(n):
            t0, t1 = k/n, (k+1)/n
            q = [(a, b, t0, lo), (a, b, t1, lo), (d, c, t1, hi), (d, c, t0, hi)]
            shade = rng.choice(['a59d8b', '9c9483', 'aea693', '958d7d'])
            stone.face(shade, [(*at(p[0]+(r[0]-p[0])*t, p[1]+(r[1]-p[1])*t), z) for p, r, t, z in q][::-1])
        i = 1 if side > 0 else 0
        e0, e1 = corner(i, lo), corner(i, hi)
        q = [(*at(*e0), lo), (*at(e0[0]-side*.0, -8), lo), (*at(e1[0], -8), hi), (*at(*e1), hi)]
        stone.face(rng.choice(['a59d8b', '9c9483', 'aea693']), q if side < 0 else q[::-1])
    solid(stone, SMOOTH, box(u0-.15, u1+.15, -8, .15), 5.2, 6.7)
    for bay in edges(box(u0-.15, u1+.15, -8, .15)):
        courses(bay, 5.2, 6.7, 1.5, 1.2)
    face = Bay(at(u1, 0), at(u0, 0))
    for k in range(3):
        x = 4.5+(k-1)*1.5-.35
        face.ledge(stone, SMOOTH, x-.16, 1.02, 1.0, 3.2, .92-.1)
        face.panel(glass, '27343a', x, .7, 1.25, 2.9, .84)


def entrance():
    """Curved canopy in four bronze steps on granite columns over a glass lobby."""
    back = 0
    def tray(w, reach, lo, hi, color):
        pts = [(-w, back), (w, back)]
        n = 14
        pts += [(w*cos(pi*i/n)*1.0, back+.9+(reach-.9)*sin(pi*i/n)**.62) for i in range(n+1)]
        plan = lot(pts)
        area = sum(p[0]*q[1]-q[0]*p[1] for p, q in zip(plan, plan[1:]+plan[:1]))
        solid(stone, color, plan if area > 0 else plan[::-1], lo, hi, bottom=True)
    for i, (w, reach, lo, hi) in enumerate([(5.7, 4.6, 4.0, 5.0), (6.3, 5.2, 5.0, 6.1), (7.1, 6, 6.1, 7.3), (7.9, 6.7, 7.3, 8.3), (8.8, 7.4, 8.3, 9.2)]):
        tray(w, reach, lo, hi-.12, [BRONZE, '6c4f2d', '7d5d37', '735432', '806039'][i])
        tray(w-.12, reach-.12, hi-.12, hi, '3d2f1f')
    tray(8.6, 7.2, 9.2, 9.26, '6f6656')
    solid(stone, SMOOTH, box(-7.6, 7.6, -8, -1.2), -5, 8.7)
    lobby = Bay(at(7.6, -1.2), at(-7.6, -1.2))
    lobby.panel(glass, DARK, 1.6, 12, .05, 3.95, .02)
    for i in range(8):
        lit = i in (3, 4)
        lobby.panel(glow if lit else glass, ['a39a80' if lit else '3c4b50']*2+['49564f' if lit else '4d6066']*2, 1.65+1.5*i, 1.4, .1, 2.75, .04)
        lobby.panel(glass, '4d6066', 1.65+1.5*i, 1.4, 2.9, 3.85, .04)
        lobby.ledge(trim, '2f3639', 1.55+1.5*i, .1, .05, 3.95, .1)
    lobby.ledge(trim, '2f3639', 1.6, 12, 2.75, 2.9, .1)
    for u in (-5.2, 5.2):
        solid(stone, SMOOTH, circle(at(u, 3.4), .55, 14), -.2, 4.0)
        solid(stone, PALE, circle(at(u, 3.4), .68, 14), -.2, .25)
    for u in (-3.6, 0, 3.6):
        glow.box('f0dfb6', *at(u, 2), .5, .5, 3.93, 3.99)
    # Landing and steps down to the round plaza.
    solid(stone, 'b8b1a3', box(-7.6, 7.6, -1.2, 6.2), -5, .02)
    for k in range(16):
        solid(stone, 'b8b1a3' if k % 2 else 'aca597', box(-7.6, 7.6, 6.2+.32*k, 6.52+.32*k), -5, -.17*(k+1))
    for u in (-7.9, 7.6):
        solid(stone, SMOOTH, box(u, u+.3, .5, 11.4), -5, .5)


def low_building(rng):
    """Granite podium around the theatre, with a slit band on the east side."""
    plan = lot([(-16.6, -8), (-16.6, -50), (13.4, -50), (13.4, -8)])
    solid(stone, GRANITE, plan, -14, 5.8)
    parapet(plan, 5.8, .9)
    for bay in edges(plan):
        courses(bay, -13, 6.7, 1.3, 3)
    east = Bay(at(13.4, -50), at(13.4, -8))
    n = 18
    for k in range(n):
        x = 6+k*1.75
        east.panel(glass, '2a363b', x, .8, 4.35, 5.55, .03)
        east.ledge(stone, PALE, x-.12, 1.04, 4.2, 4.35, .12)
    east.ledge(stone, PALE, 0, 42, 6.35, 6.7, .3)
    for k in range(7):
        east.panel(glow if k == 2 else glass, rng.choice(TINTS) if k != 2 else 'a89a78', 7+k*4.6, 1.5, -.2, 1.6, .03)
    # Glazed gallery on the river side.
    west = box(-19.4, -16.6, -38, -7)
    solid(stone, BASE, west, -14, .3)
    w = Bay(at(-19.4, -7), at(-19.4, -38))
    for k in range(18):
        m = w.width/18
        lit = rng.random() < .3
        w.panel(glow if lit else glass, ['9a9a80' if lit else '4d7f80']*2+['5c9190']*2, k*m, m, .3, 3.6)
        w.panel(trim, '59646a', k*m, .08, .3, 3.6, .04)
        p, q = w.at(k*m, 3.6), w.at((k+.95)*m, 3.6)
        r, t = w.at((k+.95)*m, 5, -2.8), w.at(k*m, 5, -2.8)
        glass.face('6fa3a0', [p, q, r, t])
    for v in (-7, -38):
        q = [(*at(-19.4, v), .3), (*at(-16.6, v), .3), (*at(-16.6, v), 5), (*at(-19.4, v), 3.6)]
        glass.face('4d7f80', q[::-1] if v == -7 else q)
    # Skylight over the foyer.
    sky = box(-6.4, 6.4, -12.5, -8.2)
    solid(stone, SMOOTH, box(-7.4, 7.4, -13.4, -8), 5.8, 8.7)
    solid(stone, PALE, box(-9.5, 9.5, -9, -7.9), 5.8, 9.6)
    for k in range(6):
        for j in range(2):
            q = box(-6.3+k*2.13, -4.3+k*2.13, -12.4+j*2.1, -10.45+j*2.1)
            glass.face(rng.choice(['8f9fb8', '7f92ad', '9aa9bf']), [(*c, 8.78) for c in q])
    parapet(sky, 8.7, .25, .12)


def theatre():
    """Block with a bowed front, a lawn coloured roof and a high parapet."""
    front = [(-8.7+16.2*i/8, -14.6+1.9*sin(pi*i/8)) for i in range(9)]
    plan = lot([(-8.7, -32.4), (7.5, -32.4)]+front[::-1])
    solid(stone, GRANITE, plan, 5.8, 10.2)
    for bay in edges(plan):
        courses(bay, 5.8, 11.3, 1.1, 2.4)
    parapet(plan, 10.2, 1.1, .5)
    stone.face(TURF, [(*p, 10.24) for p in offset(plan, -.5)])
    solid(stone, '8a6a4c', circle(at(-.6, -22.5), 1.5, 8), 10.24, 10.5)
    rail = offset(plan, -.25)
    railing(trim, rail, 11.3, .3, 3, '4a3a32')
    for u, v in [(-7.9+2.6*i, -31.6) for i in range(6)]:
        x, y = at(u, v)
        trim.box('566068', x, y, .14, .14, 10.24, 11.6)
        trim.box('7f8b91', x, y, .3, .55, 11.6, 11.95)
    # Plant and vents on the lower roofs.
    for u, v, w, d, h in ((10.4, -40, 2.4, 3, 1.5), (10.4, -44.5, 2.4, 2.4, 1.3), (-12.6, -36, 3.4, 2.4, 1.6), (6.8, -34.6, 2, 1.2, .8)):
        q = box(u-w/2, u+w/2, v-d/2, v+d/2)
        solid(trim, '9aa0a0', q, 5.8, 5.8+h)
        solid(trim, '6f7779', offset(q, -.3), 5.8+h, 5.86+h)


def lift_tower():
    """Two stone shells with rounded corners and a slot of glass between them."""
    v0, v1, top = -49.2, -40.4, 27
    for s in (1, -1):
        r = 2.6
        shell = [(1.25, v0), (4.4-r, v0)]+arc(4.4-r, v0+r, r, -pi/2, 0, 6)[1:]+arc(4.4-r, v1-r, r, 0, pi/2, 6)+[(1.25, v1)]
        plan = lot([(s*u, v) for u, v in shell][::s])
        solid(stone, SMOOTH, plan, 5.8, top)
        for bay in edges(plan):
            z = 7.2
            while z < top-.3:
                bay.panel(stone, JOINT, 0, bay.width, z, z+.05, .015)
                z += 1.3
        parapet(plan, top, .35, .3)
        for k in range(3):
            trim.box('6e7678', *at(s*(1.8+.8*k), v0+3+k), .06, .06, top, top+1.1+.5*k)
    slot = box(-1.25, 1.25, v0+.7, v1-.7)
    solid(stone, DARK, slot, 5.8, top-.8)
    for bay in (edges(slot)[0], edges(slot)[2]):
        for k in range(12):
            z = 6+k*1.68
            bay.panel(glow if k in (3, 8) else glass, '7b9a92' if k in (3, 8) else ['4f7f84', '5b8d90', '447278'][k % 3], .05, 2.4, z, z+1.6, .03)
        for x in (.8, 1.66):
            bay.panel(trim, '3b4a4e', x, .06, 6, top-1, .06)


def observatory(rng):
    """Two glazed storeys between dark rings, a set back stone crown above."""
    c, n = at(0, -66), 48
    r = 17
    solid(stone, BASE, circle(c, r-1.1, n), -14, 3)
    for i, bay in enumerate(edges(circle(c, r-1.1, n))):
        for z in range(-13, 3, 2):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.07, .03)
        if i % 3 == 0:
            bay.panel(glass, '3a4a50', .5, bay.width-1, .7, 2, .04)
    ring(stone, '5b4b3c', circle(c, r+.25, n), circle(c, r-1.4, n), 3, 4)
    floors = ((4, 10.4), (11.4, 18.4))
    for lo, hi in floors:
        solid(glass, DARK, circle(c, r-.2, n), lo-.3, hi+.3)
        rows = [lo, lo+1.6, lo+3.9, hi]
        for i, bay in enumerate(edges(circle(c, r-.1, n))):
            for j, (a, b) in enumerate(zip(rows, rows[1:])):
                lit = rng.random() < .22 and j
                tint = rng.choice(['3f7478', '487f82', '376a70', '52898a'])
                bay.panel(glow if lit else glass, ['7d9c90' if lit else tint]*2+['5f9a9a']*2, 0, bay.width, a, b)
                bay.panel(trim, '2d3a3e', 0, bay.width, b-.07, b+.07, .05)
            bay.panel(trim, '2d3a3e', 0, .1, lo, hi, .06)
    ring(stone, '5b4b3c', circle(c, r+.3, n), circle(c, r-.4, n), 10.4, 11.4)
    ring(stone, '4c4a45', circle(c, r+.3, n), circle(c, r-3, n), 18.4, 19.3)
    crown = circle(c, 14.4, n)
    solid(stone, SMOOTH, crown, 19.3, 21.6)
    for i, bay in enumerate(edges(crown)):
        bay.panel(stone, JOINT, 0, .06, 19.3, 23.4, .02)
        for z in (20.6, 21.9):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.05, .02)
        if i % 8 < 5:
            bay.panel(glass, '4a4a46', .55, .8, 20.75, 21.8, .03)
    ring(stone, PALE, crown, circle(c, 12.4, n), 21.6, 23.4, False)
    stone.face(TURF, [(*p, 21.66) for p in circle(c, 12.4, n)])
    railing(trim, circle(c, 14.1, 24), 23.4, .45, 4, '4a3a32')
    # Roof house with its frame, and the seam of the roof lawn.
    house = box(-10, -5, -71.5, -64.2)
    solid(stone, 'cfcabc', house, 21.6, 24.4)
    solid(stone, 'e6e6e0', offset(house, .25), 24.4, 24.7, bottom=True)
    e = edges(house)[1]
    e.panel(glass, '4a5f64', .8, 1, 21.7, 23.8, .03)
    e.panel(glass, '4a5f64', 3, 3.4, 22.6, 23.7, .03)
    # Glazed passage from the lift tower.
    q = box(-3.4, 3.4, -51, -48.9)
    solid(glass, '3f6d72', q, 5.8, 18.6)
    for bay in (edges(q)[1], edges(q)[3]):
        for k in range(8):
            bay.panel(trim, '2d3a3e', 0, bay.width, 7+1.6*k, 7.1+1.6*k, .04)


def terrace(rng):
    """Lookout on the south tip and the walk along the east side, on a stone wall."""
    tip = [(13.2, -78), (13.2, -92), (10.6, -92.4), (8.9, -96), (4.5, -96.4), (2.3, -99.3), (-.6, -100), (-3.4, -99.4), (-5.6, -96.6),
           (-10.3, -95.9), (-12.6, -92.8), (-12.9, -82.9), (-14.4, -81.4), (-14.4, -70)]
    walk = [(13.4, -4), (17.4, -4), (17, -45), (17.8, -62), (17.7, -69.3), (16.5, -73.7), (13.2, -78.2)]
    level = 2.9
    plan = ccw_xy(lot(walk+tip[1:]+[(-2, -62), (13.4, -50)]))
    solid(stone, 'c2b7a3', plan, -14, level)
    for bay in edges(plan):
        if bay.width < 1.2:
            continue
        for z in range(-13, 2, 2):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.07, .03)
        bay.ledge(stone, SMOOTH, 0, bay.width, level, level+.85, -.4)
        bay.ledge(stone, PALE, 0, bay.width, level+.85, level+1, .06)
    # Steps from the entrance court up to the walk.
    for k in range(17):
        solid(stone, 'b8b1a3', box(13.6, 17.3, -4+.32*k, -3.68+.32*k), -8, level-.17*(k+1))
    # Low stone beacon, plan table and benches.
    for k in range(5):
        solid(stone, ['8d8676', '9a9282'][k % 2], circle(at(-7.5, -90.5), 1.75-.14*k, 14), level+.85*k, level+.85*(k+1))
    solid(stone, '5a5348', circle(at(-7.5, -90.5), .8, 12), level+4.25, level+4.3)
    solid(stone, GRANITE, box(-3, 5, -88.4, -87.4), level, level+.9)
    solid(trim, '56666c', box(-2.8, 4.8, -88.3, -87.5), level+.9, level+.96)
    for u, v in [(-10, -95), (-6.8, -96), (-4, -98.3), (-.5, -99.1), (2.6, -98.2), (5, -95.6), (8.4, -95.2), (10.4, -91.6)]:
        x, y = at(u*.94, v+1.1)
        trim.box('566068', x, y, .16, .16, level, level+1.05)
        trim.box('7f8b91', x, y, .3, .6, level+1.05, level+1.4)
    for k in range(6):
        solid(stone, '7b6148', box(15.9, 16.4, -20-k*7, -18.2-k*7), level+.3, level+.45, bottom=True)
        for v in (-19.7, -18.6):
            solid(stone, '6e7578', box(15.95, 16.35, v-k*7-.1, v-k*7+.1), level, level+.3)
    for k in range(7):
        glow.box('f0dfb6', *at(13.6, -10-k*6), .14, .14, 3.5, 3.9)


def ccw_xy(plan):
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(plan, plan[1:]+plan[:1]))
    return plan if area > 0 else plan[::-1]


def finishes(granite='Granite cladding'):
    global glass, trim, glow, stone
    stone = Finish(granite, .82, .02)
    glass = trim = Finish('Tinted glazing and metal', .3, .3)
    glow = Finish('Hall glow lights', .4, .05, (.75, .58, .34))
    return stone, trim, glow


def export(name, mats):
    for m in mats:
        m.build()
    bpy.ops.export_scene.gltf(filepath=str(MODELS / (name+'.glb')), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'


if __name__ == '__main__':
    start()
    mats = finishes()
    rng = Random(92)
    wing(1, rng)
    wing(-1, rng)
    entrance()
    low_building(rng)
    theatre()
    lift_tower()
    observatory(rng)
    terrace(rng)
    export('peace-paju-odusan', mats)
