"""Odusan Unification Observatory, Paju.

Metres. Plan points are (x east, z south) from the centre, taken from the
mapped outline and smoothed. Level 0 is the arrival court on the east side.
The hill falls 10 m to the river side, so two lower storeys show there.
Storey heights, windows, portico and the roof are estimates.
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
DRUM, RADIUS = (-11.5, 23.5), 17.2
BODY = [(5.8, -48.9), (14.4, -43.5), (21, -46.5), (27.5, -41.5), (25.6, -35), (33.6, -28),
        (5.4, 20.5), (-28, 11.3), (-25.1, 2.8), (-20.7, -2.9), (-15.1, -13), (-14.4, -20),
        (-11.2, -26.4), (-8.1, -24)]
TERRACE = [(4, 20), (-.5, 35.2), (-5.2, 37.8), (-11.4, 49.7), (-21, 50.6), (-29.6, 48.5),
           (-34.3, 41), (-30.2, 29.5), (-26, 20)]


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


def body(rng):
    plan = ccw(BODY)
    solid(stone, BASE, plan, -14, 15.2)
    for bay in edges(plan):
        for z in range(-13, 0, 2):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.07, .03)
        if bay.width < 4:
            continue
        river = bay.out.x < .3
        if river:
            windows(bay, -9.2, -5, -8.1, -5.9, 3.4, .5, rng, .05)
            windows(bay, -4.8, -.4, -3.7, -1.4, 3.4, .5, rng, .08)
        windows(bay, .4, 4.9, 1.3, 3.9, 3.3, .56, rng, color=BASE)
        windows(bay, 5.1, 9.5, 6, 8.5, 3.3, .56, rng)
        windows(bay, 10.4, 14.8, 11, 14.1, 3.3, .84, rng, .2, .2, PALE)
    ring(stone, PALE, offset(plan, .75), offset(plan, -.1), 9.5, 10.3)
    ring(stone, PALE, offset(plan, 1.15), offset(plan, -1), 14.8, 16)
    ring(stone, GRANITE, offset(plan, .5), offset(plan, -.1), -.35, .35)
    railing(trim, offset(plan, .5), 16, 1.05, 2.6)
    # Rooftop plant and the lift tower beside the drum.
    solid(stone, PALE, rect(1.5, -3, 9, 8, .8), 15.2, 22.2)
    ring(stone, GRANITE, rect(1.5, -3, 10.2, 9.2, .8), rect(1.5, -3, 8.8, 7.8, .8), 21.6, 22.6)
    for bay in edges(rect(1.5, -3, 9.02, 8.02, .8)):
        if bay.width > 2:
            bay.panel(glass, '4c636d', bay.width*.3, bay.width*.4, 17, 21, .04)
    for x, y, w in [(16, 26, 6), (10, 12, 4.5), (19, 36, 4)]:
        trim.box('9aa0a0', x, y, w, 3.4, 15.2, 17.5)
        for k in range(4):
            trim.box('6f7779', x, y, w+.1, 3.5, 15.55+.45*k, 15.7+.45*k)


def drum(rng):
    """The round observation halls. Two full height glass storeys on a granite base."""
    c = (DRUM[0], -DRUM[1])
    base, hall = circle(c, RADIUS, 40), circle(c, RADIUS-.5, 40)
    solid(stone, BASE, base, -14, 8.6)
    for i, bay in enumerate(edges(base)):
        for z in range(-13, 8, 2):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.07, .03)
        if i % 2 == 0:
            for lo in (-4, 1.2, 5.2):
                bay.ledge(stone, PALE, .5, bay.width-1, lo-.25, lo, .22)
                bay.panel(glow if rng.random() < .15 else glass, [rng.choice(TINTS)]*2+['32424b']*2,
                          .72, bay.width-1.44, lo, lo+2.3, .05)
    ring(stone, PALE, circle(c, RADIUS+.9, 40), hall, 8.4, 9.3)
    solid(glass, DARK, hall, 9.3, 18.2)
    for i, bay in enumerate(edges(hall)):
        for lo, hi in ((9.5, 13), (13.9, 17.9)):
            mat = glow if rng.random() < .3 else glass
            bay.panel(mat, [rng.choice(TINTS)]*2+['3a505c']*2, 0, bay.width, lo, hi, .03)
            bay.panel(trim, '59646a', 0, bay.width, lo+1.05, lo+1.13, .08)
        bay.panel(trim, 'aab0b1', bay.width/2-.04, .08, 9.3, 18, .09)
        if i % 2 == 0:
            bay.ledge(stone, PALE, -.3, .6, 9.3, 18.2, .75)
    ring(stone, PALE, circle(c, RADIUS+.45, 40), hall, 13, 13.9)
    ring(glow, 'dccfae', circle(c, RADIUS+.2, 40), hall, 17.9, 18.1)
    outer, lip = circle(c, RADIUS+1.7, 40), circle(c, RADIUS+.2, 40)
    ring(stone, PALE, outer, circle(c, RADIUS-.7, 40), 18.2, 19.5)
    ring(stone, GRANITE, lip, circle(c, RADIUS-.7, 40), 19.5, 20)
    for i in range(40):
        a, b = circle(c, RADIUS-.7, 40)[i-1], circle(c, RADIUS-.7, 40)[i]
        p, q = circle(c, 6, 40)[i-1], circle(c, 6, 40)[i]
        stone.face('a9a79f', [(*a, 19), (*b, 19), (*q, 20.2), (*p, 20.2)])
    solid(trim, '8a9296', circle(c, 6, 20), 20.2, 20.9)


def terrace():
    """Lower viewing terrace on the south tip, open to the sky."""
    plan = ccw(TERRACE)
    solid(stone, GRANITE, plan, -14, .3)
    ring(stone, PALE, offset(plan, .35), offset(plan, -.45), -.3, .75)
    railing(trim, offset(plan, -.05), .75, .75, 2)
    for bay in edges(plan):
        for z in range(-13, 0, 2):
            bay.panel(stone, JOINT, 0, bay.width, z, z+.07, .03)
    # Coin telescopes along the parapet.
    for x, z in [(-9, 46.5), (-13, 48.6), (-17, 49), (-21, 49), (-25, 48), (-29, 46.4), (-31.8, 42)]:
        trim.box('566068', x, -z, .16, .16, .3, 1.35)
        trim.box('7f8b91', x, -z, .28, .62, 1.35, 1.65)


def portico():
    """Entrance on the long east side, facing the coach park."""
    a, b = (33.6, 28), (5.4, -20.5)
    side = Bay(b, a)
    m = side.width/2
    def block(mat, color, u, w, d0, d1, lo, hi):
        p = [side.at(u, 0, d1)[:2], side.at(u+w, 0, d1)[:2], side.at(u+w, 0, d0)[:2], side.at(u, 0, d0)[:2]]
        solid(mat, color, p, lo, hi, bottom=True)
    block(stone, 'b2ac9f', m-10, 20, .1, 8.6, -1.4, .3)
    for k in range(4):
        block(stone, 'bdb7aa', m-10+.02*k, 20, 8.6, 10.2-.4*k, -1.4, -.3+.15*k)
    for u in (m-8.4, m-3.4, m+2.2, m+7.2):
        block(stone, GRANITE, u, 1.2, 6, 7.2, .3, 5.3)
        block(stone, PALE, u-.15, 1.5, 5.85, 7.35, .3, .9)
        block(stone, PALE, u-.15, 1.5, 5.85, 7.35, 4.9, 5.3)
    block(stone, PALE, m-9.6, 19.2, .5, 8, 5.3, 6.5)
    block(stone, GRANITE, m-9.9, 19.8, .5, 8.3, 6.5, 7)
    for u in (m-6, m-.6, m+4.8):
        block(glow, 'f0dfb6', u, 1.2, 3.4, 4.6, 5.24, 5.3)
    side.panel(glass, DARK, m-7, 14, .3, 4.9, .4)
    for i in range(8):
        u = m-7+1.75*i
        side.panel(glow if i in (3, 4) else glass, ['8a998f' if i in (3, 4) else '5b747d']*2+['40535c']*2,
                   u+.06, 1.63, .35, 3.2, .45)
        side.ledge(trim, '9ba3a5', u-.05, .1, .3, 4.9, .52)
        side.panel(glass, '4d656f', u+.06, 1.63, 3.4, 4.8, .45)
    side.ledge(trim, '9ba3a5', m-7, 14, 3.2, 3.4, .55)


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
    body(rng)
    drum(rng)
    terrace()
    portico()
    export('peace-paju-odusan', mats)
