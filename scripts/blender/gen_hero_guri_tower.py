"""Guri Tower, the observation deck on the chimney of the Guri incinerator.

Metres, true orientation, origin at the axis of the chimney. The round pod of
22 m and its position are from map outlines. The square shaft with cut corners,
the ribbed sage roof, the rim and the low foot building follow a satellite
picture. The deck at 80 m and the revolving restaurant above it are published.
Pod section, window bays, entrance and exact heights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid
from gen_hero_jeju_dream_tower import bays

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/guri-tower.glb'
PALE, WARM, SHADE, DARK = 'd3d2cb', 'c2bfb5', '8f9190', '3b444b'
TINTS = ['3f5d70', '486a7d', '38536a', '55788a', '426478']
FOOT = [(-11.6, 9.4), (-13.8, -8.6), (8.4, -11.4), (10.4, 6.7)]   # south is -y
FLOOR, TOP = 5.2, 100
rng = Random(2002)


def ring(r, n, turn=0.):
    return [(r*cos(2*pi*(i+turn)/n), r*sin(2*pi*(i+turn)/n)) for i in range(n)]


def lathe(mat, section, n=40, turn=0.):
    """Bands of (height, radius, colour of the band that starts here)."""
    for (z0, r0, c), (z1, r1, _) in zip(section, section[1:]):
        a, b = ring(r0, n, turn), ring(r1, n, turn)
        for i in range(n):
            j = (i+1) % n
            mat.face(c, [(*a[i], z0), (*a[j], z0), (*b[j], z1), (*b[i], z1)])


def glazing(r, lo, hi, n, sill, lean=0.):
    """A ring of windows, slightly raked outward at the top."""
    a, b = ring(r, n), ring(r+lean, n)
    for i in range(n):
        j = (i+1) % n
        c = rng.choice(TINTS)
        glass.face([c, c, '24343f', '24343f'], [(*a[i], lo), (*a[j], lo), (*b[j], hi), (*b[i], hi)])
        # Mullion with a triangular section.
        t, w = 2*pi*i/n, .11
        d = lambda q, u, z: (q*cos(t)-u*sin(t), q*sin(t)+u*cos(t), z)
        for s in (-1, 1):
            q = [d(r, s*w, lo), d(r+.2, 0, lo), d(r+lean+.2, 0, hi), d(r+lean, s*w, hi)]
            stone.face(PALE, q if s < 0 else q[::-1])
        # Lit ceiling strip behind the head of the glass, off in some bays.
        if i % 5:
            m = Bay(a[i], a[j])
            k = lean*(hi-.55-lo)/(hi-lo)
            m.panel(glow, 'd9c7a4', .22, m.width-.44, hi-.75, hi-.3, k+.05)
        m = Bay(a[i], a[j])
        m.panel(stone, SHADE, 0, m.width, lo+sill, lo+sill+.07, .09+lean*sill/(hi-lo))


def cast(r, turn=-.12):
    """Square plan with cut corners, for the shaft and the flue head."""
    k, c, w = r*.48, cos(turn), sin(turn)
    pts = [(-k, -r), (k, -r), (r, -k), (r, k), (k, r), (-k, r), (-r, k), (-r, -k)]
    return [(x*c-y*w, x*w+y*c) for x, y in pts]


def shaft():
    # Pale painted concrete with a joint at every climbing form.
    lifts = [-4, 5]+[9.2+i*4.4 for i in range(15)]
    plan = cast(4.3)
    for i, (a, b) in enumerate(zip(lifts, lifts[1:])):
        tone = ['c3cbd0', 'bbc4ca', 'c7ced2'][i % 3]
        for bay in bays(plan):
            bay.panel(stone, tone, 0, bay.width, a, b)
            bay.panel(stone, '98a1a7', 0, bay.width, b-.1, b, .02)
    # Raised strips frame the broad faces, stair windows climb north and south.
    for i, bay in enumerate(bays(plan)):
        if i % 2 == 0:
            for u in (0, bay.width-.34):
                bay.ledge(stone, 'd3d9dc', u, .34, FLOOR, 70.4, .16)
        if i in (0, 4):
            for k in range(14):
                z = 10+k*4.4
                bay.panel(stone, SHADE, bay.width/2-.6, 1.2, z-.12, z+2.12, .03)
                on = k % 3 == 1
                bay.panel(glow if on else glass, 'a99f86' if on else '3a5160', bay.width/2-.47, .94, z, z+2, .06)


def pod():
    n = 40
    # Funnel under the lower deck, with a shadow line at every ring.
    lathe(stone, [(69.8, 4.55, SHADE), (70.1, 4.8, PALE), (71., 4.95, PALE), (73.4, 6.1, WARM), (73.5, 6.1, SHADE),
                  (73.7, 6.25, PALE), (76.2, 8.5, WARM), (76.3, 8.5, SHADE), (76.5, 8.7, PALE),
                  (78.3, 10.5, PALE), (78.5, 10.95, 'e2e1db'), (79.6, 10.95, 'e2e1db'), (79.75, 10.8, SHADE), (79.75, 10.35, SHADE), (79.76, 10.3, SHADE)], n)
    for i in range(20):                            # ribs that carry the deck
        t = 2*pi*i/20
        c, s = cos(t), sin(t)
        pts = [(71, 4.8), (73.5, 6.), (76.3, 8.4), (78.4, 10.5)]
        for (z0, r0), (z1, r1) in zip(pts, pts[1:]):
            for w in (-1, 1):
                q = [(r*c-u*s, r*s+u*c, z) for r, u, z in ((r0, w*.17, z0), (r0+.45, w*.1, z0-.2), (r1+.35, w*.1, z1-.2), (r1, w*.17, z1))]
                stone.face(WARM, q if w < 0 else q[::-1])
            stone.face(PALE, [(r*c-u*s, r*s+u*c, z) for r, u, z in ((r0+.45, .1, z0-.2), (r0+.45, -.1, z0-.2), (r1+.35, -.1, z1-.2), (r1+.35, .1, z1-.2))][::-1])
    glazing(10.3, 79.7, 83.5, n, 1.05, .35)
    lathe(stone, [(83.45, 10.6, SHADE), (83.45, 10.9, PALE), (84.3, 10.95, PALE), (84.45, 10.8, WARM), (84.5, 9.1, WARM)], n)
    glazing(9.05, 84.5, 87.6, n, .8, .2)
    lathe(stone, [(87.55, 9.2, SHADE), (87.5, 9.75, PALE), (88.1, 9.8, 'e2e1db'), (88.25, 9.6, 'b3b69c'), (89.17, 7.6, 'bbbda4'), (90.2, 5.3, 'b3b69c'), (90.7, 4, 'b3b69c')], n)
    for i in range(36):                            # standing seams on the roof
        t = 2*pi*(i+.5)/36
        c, s = cos(t), sin(t)
        for (z0, r0), (z1, r1) in (((88.25, 9.6), (90.2, 5.3)),):
            for w in (-1, 1):
                q = [(r*c-u*s, r*s+u*c, z) for r, u, z in ((r0, w*.09, z0), (r0, 0, z0+.13), (r1, 0, z1+.13), (r1, w*.09, z1))]
                stone.face('989b82', q if w < 0 else q[::-1])
    # A rail around the terrace between the decks.
    for z in (85.05, 85.45):
        a, b = ring(10.72, n), ring(10.64, n)
        for i in range(n):
            j = (i+1) % n
            stone.face(SHADE, [(*a[i], z), (*a[j], z), (*a[j], z+.06), (*a[i], z+.06)])
            stone.face(SHADE, [(*b[j], z), (*b[i], z), (*b[i], z+.06), (*b[j], z+.06)])
            stone.face(SHADE, [(*a[i], z+.06), (*a[j], z+.06), (*b[j], z+.06), (*b[i], z+.06)])
    for i in range(n):
        x, y = ring(10.68, n)[i]
        stone.box(SHADE, x, y, .07, .07, 84.4, 85.5)
    # Warm light line under the deck edge.
    for m in bays(ring(10.95, n)):
        m.panel(glow, 'e4d6b6', .15, m.width-.3, 78.72, 78.9, .03)


def flue():
    # The flue head keeps the plan of the shaft and ends in a weathered rim.
    for lo, hi, r0, c in ((90, 93.2, 4.1, 'c3cbd0'), (93.2, 96.4, 4.1, 'bbc4ca'), (96.4, 98.3, 4.1, 'b09a88'), (98.3, 99.1, 4.4, 'c2a591')):
        solid(stone, c, cast(r0), lo, hi, bottom=True)
        for bay in bays(cast(r0)):
            bay.panel(stone, '8b8c88', 0, bay.width, hi-.12, hi, .02)
    outer, inner = cast(4.4), cast(3.5)
    for i in range(8):
        a, b, c, d = outer[i-1], outer[i], inner[i], inner[i-1]
        stone.face('c9ae9b', [(*a, 99.1), (*b, 99.1), (*b, 99.4), (*a, 99.4)])
        stone.face('c9ae9b', [(*a, 99.4), (*b, 99.4), (*c, 99.4), (*d, 99.4)])
        stone.face('6e5f55', [(*c, 99.12), (*d, 99.12), (*d, 99.4), (*c, 99.4)])
    stone.face(DARK, [(*p, 99.13) for p in inner])
    for x in (-1.45, 1.45):                       # steel liners of the two lines
        o = [(x+u, v) for u, v in ring(1.05, 14)]
        solid(stone, 'a7adaf', o, 99, TOP)
        stone.face(DARK, [(x+u, v, TOP+.01) for u, v in ring(.85, 14)])
    for i in range(3):                             # aviation lights
        t = 2*pi*(i+.2)/3
        x, y = 4.5*cos(t), 4.5*sin(t)
        glow.box('b0453a', x, y, .3, .3, 98.4, 98.9)


def foot():
    plan = FOOT
    solid(stone, WARM, plan, -4, FLOOR)
    for side, face in enumerate(bays(plan)):
        w = face.width
        # Plinth, one storey, parapet. North is the entrance side.
        face.panel(stone, '86847d', 0, w, -4, .5, .06)
        face.ledge(stone, PALE, 0, w, FLOOR-.1, FLOOR+.55, .16)
        m = 7
        for k in range(m):
            u, b = .5+(w-1)*k/m, (w-1)/m
            face.panel(stone, PALE, u-.16, .32, .5, FLOOR-.1, .12)
            for z, h in ((1.2, 2.6),):
                if side == 3 and z < 2 and k in (2, 3, 4):
                    continue
                face.panel(stone, SHADE, u+.3, b-.6, z-.1, z+h+.1, .03)
                lit = rng.random() < .2
                face.panel(glow if lit else glass, 'a8a08c' if lit else rng.choice(TINTS), u+.4, b-.8, z, z+h, .05)
                face.panel(stone, PALE, u+b/2-.05, .1, z, z+h, .08)
                face.panel(stone, PALE, u+.4, b-.8, z+h*.68, z+h*.68+.08, .08)
        face.panel(stone, PALE, w-.66, .32, .5, FLOOR-.1, .12)
    # Roof deck with a kerb, a round collar at the shaft and plant boxes.
    inner = [(x*.965+.12, y*.965) for x, y in plan]
    for a, b, p, q in zip(plan, plan[1:]+plan[:1], inner, inner[1:]+inner[:1]):
        stone.face(WARM, [(*a, FLOOR+.55), (*b, FLOOR+.55), (*q, FLOOR+.55), (*p, FLOOR+.55)])
        stone.face(SHADE, [(*q, FLOOR), (*p, FLOOR), (*p, FLOOR+.55), (*q, FLOOR+.55)])
    for x, y, w, d, h in ((-9.6, -4.6, 2.6, 3.4, 1.9), (-8.6, 1.6, 3.6, 2.2, 1.5)):
        stone.box('9fa4a4', x, y, w, d, FLOOR, FLOOR+h)
        for k in range(4):
            glass.box(DARK, x, y-d/2-.02, w*.84, .04, FLOOR+.25+k*.28, FLOOR+.4+k*.28)
    # Glazed roof on the side toward the plant hall.
    for i in range(5):
        for j in range(3):
            glass.box('4f6573' if (i+j) % 2 else '5d7482', 5.5+1.0*(j-.9), -8.6+1.9*i, .9, 1.75, FLOOR+.05, FLOOR+.4)


def entrance():
    """Glazed lobby doors on the north face, a canopy and steps to the ground."""
    face = bays(FOOT)[3]
    w = face.width
    u0, u1 = .5+(w-1)*2/7, .5+(w-1)*5/7
    face.panel(stone, DARK, u0+.3, u1-u0-.6, 0, 4.3, .07)
    n = 6
    for k in range(n):
        b = (u1-u0-.8)/n
        u = u0+.4+b*k
        face.panel(glass, rng.choice(TINTS), u+.05, b-.1, .08, 2.7, .1)
        face.panel(glow, 'cdbf9e', u+.05, b-.1, 2.85, 4.1, .1)
        if k in (2, 3):
            face.panel(stone, 'b9bdbd', u+(b-.2 if k == 2 else .12), .07, .9, 1.9, .16)
    face.ledge(stone, 'e2e1db', u0-.4, u1-u0+.8, 4.35, 4.75, 3.2)
    for k in range(5):
        u = u0+.4+(u1-u0-.8)*k/4
        x, y, _ = face.at(u, 0, 1.6)
        glow.box('eadfc4', x, y, .5, .5, 4.3, 4.36)
    for u in (u0+.1, u1-.1):
        x, y, _ = face.at(u, 0, 2.8)
        solid(stone, SHADE, [(x+a, y+b) for a, b in ring(.16, 10)], -.05, 4.36)
    def tread(color, d0, d1, lo, hi):
        solid(stone, color, [face.at(u, 0, d)[:2] for u, d in ((u0-.6, d0), (u0-.6, d1), (u1+.6, d1), (u1+.6, d0))], lo, hi)
    tread('a7a49b', 0, 3.3, -.17, 0)
    for k in range(9):
        z = -.17*(k+1)
        tread('b1aea5' if k % 2 else '9c998f', 3.3+.32*k, 3.3+.32*(k+1), z-.17 if k < 8 else -4, z)
    tread('9c998f', 0, 3.3+.32*8, -4, -1.6)
    for u in (u0-.6, (u0+u1)/2, u1+.55):
        p, q = face.at(u, 0, 3.3), face.at(u, 0, 3.3+.32*9)
        for t in (0, 1):
            x, y = (p if t == 0 else q)[:2]
            z = -1.53*t
            stone.box(SHADE, x, y, .06, .06, z-.05, z+.95)
        rail = Bay(p[:2], q[:2])
        for d in (-.03, .03):
            pts = [rail.at(0, .89, d), rail.at(rail.width, -.64, d), rail.at(rail.width, -.56, d), rail.at(0, .97, d)]
            stone.face(SHADE, pts if d > 0 else pts[::-1])
        a, b = rail.at(0, .97, .03), rail.at(rail.width, -.56, .03)
        c, e = rail.at(rail.width, -.56, -.03), rail.at(0, .97, -.03)
        stone.face(SHADE, [a, b, c, e])


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Painted concrete and panels', .74, .02)
    glass = Finish('Deck glazing', .24, .32)
    glow = Finish('Room and deck glow', .4, .05, (.7, .5, .27))
    shaft()
    pod()
    flue()
    foot()
    entrance()
    for material in (stone, glass, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True, export_texcoords=False,
                              export_animations=False, export_vertex_color='MATERIAL')
