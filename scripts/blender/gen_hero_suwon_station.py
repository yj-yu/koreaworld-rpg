"""Suwon Station with its department store and the later mall to the north.

Metres. Plan points are written as (x, z) with z along the tracks toward the
south-southeast, so Blender y = -z. The west half stands on columns above the
tracks. Facade, storey heights, columns and roof layout are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
IVORY, PALE, GREY, DARK, INK = 'dcd9d0', 'c9cac7', '9aa0a3', '596269', '2f3a42'
TINTS = ['4d636d', '566d77', '475b65', '5d747d', '42545e']


class Kit:
    """Three finishes and helpers for walls that face the four sides."""
    def __init__(self, name, seed, light=(.8, .6, .35)):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.unit_settings.system = 'METRIC'
        self.s = Finish(name + ' cladding', .72, .05)
        self.g = Finish(name + ' glazing', .25, .3)
        self.l = Finish(name + ' window glow', .4, .05, light)
        self.rng = Random(seed)

    def mass(self, mat, color, pts, lo, hi, bottom=True):
        p = [(x, -z) for x, z in pts]
        if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1])) < 0:
            p.reverse()
        solid(mat, color, p, lo, hi, bottom=bottom)
        return [Bay(a, b) for a, b in zip(p, p[1:]+p[:1])]

    def box(self, mat, color, x0, x1, z0, z1, lo, hi, bottom=True):
        return self.mass(mat, color, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], lo, hi, bottom)

    @staticmethod
    def edge(a, b):
        """Wall from a to b, seen from outside with a on the left."""
        return Bay((a[0], -a[1]), (b[0], -b[1]))

    def glazing(self, bay, u0, u1, lo, hi, cols, rows, lit=.2, mull='8f9a9f', depth=.02, w=.12):
        """Tinted panes with mullions in front. Some panes are lit rooms."""
        du, dh = (u1-u0)/cols, (hi-lo)/rows
        for r in range(rows):
            for c in range(cols):
                on = self.rng.random() < lit
                tint = self.rng.choice(['6f7c7d', '7b8583', '66767a'] if on else TINTS)
                bay.panel(self.l if on else self.g, tint, u0+c*du, du, lo+r*dh, lo+(r+1)*dh, depth)
        for c in range(cols+1):
            bay.panel(self.s, mull, min(max(u0+c*du-w/2, u0), u1-w), w, lo, hi, depth+.06)
        for r in range(1, rows):
            bay.panel(self.s, mull, u0, u1-u0, lo+r*dh-w/2, lo+r*dh+w/2, depth+.05)

    def rail(self, bay, u0, u1, h, step=2.5):
        bay.ledge(self.s, GREY, u0, u1-u0, h+1.05, h+1.13, .08)
        bay.panel(self.g, '7f98a2', u0, u1-u0, h+.08, h+1.05, .03)
        Bay(bay.at(u1, 0)[:2], bay.at(u0, 0)[:2]).panel(self.g, '7f98a2', 0, u1-u0, h+.08, h+1.05)
        for i in range(int((u1-u0)/step)+1):
            bay.ledge(self.s, GREY, min(u0+i*step, u1-.07), .07, h, h+1.05, .07)

    def save(self, asset):
        for m in (self.s, self.g, self.l):
            m.build()
        bpy.ops.export_scene.gltf(filepath=str(HEROES / (asset+'.glb')), export_format='GLB',
                                  export_yup=True, export_vertex_color='ACTIVE',
                                  export_texcoords=False, export_animations=False)


UNDER, ROOF, TOP = 8.6, 32.6, 39.5
WEST, SPLIT, EAST = -66.2, 27, 62
FLOORS = [8.6, 13.4, 18.2, 23, 27.8, 32.6]


def cladding(k, bay, u0, u1, lo, hi, module=7.5, slots=True):
    """Pale metal panels with joints, and a strip window on some storeys."""
    n = max(1, round((u1-u0)/module))
    du = (u1-u0)/n
    for i in range(n):
        c = k.rng.choice([IVORY, IVORY, 'd5d3cb', 'e2dfd7'])
        bay.panel(k.s, c, u0+i*du+.05, du-.1, lo, hi, .06)
    for h in FLOORS[1:-1]:
        if lo < h < hi:
            bay.panel(k.s, 'a9aba8', u0, u1-u0, h-.06, h+.06, .09)
    if slots:
        for h in FLOORS[:-1]:
            if h < lo-.1 or h+4 > hi:
                continue
            for i in range(n):
                if k.rng.random() < .34:
                    k.glazing(bay, u0+i*du+.5, u0+(i+1)*du-.5, h+1.2, h+3.3, 3, 1, .35, depth=.1)


def undercroft(k):
    """Columns stand on the platforms and leave the tracks open."""
    for i in range(14):
        z = -84+i*18
        for x in (11.5, -7.5-6.5*(z+90)/247, -37.5, -64.8):
            k.box(k.s, 'a3a5a3', x-.6, x+.6, z-.6, z+.6, -4, UNDER, False)
        k.box(k.s, '84888a', WEST+.4, SPLIT, z-.5, z+.5, UNDER-1, UNDER)
        for x in (18.5, -3, -31):
            k.box(k.l, 'd8d2c0', x-.15, x+.15, z+4, z+13, UNDER-.35, UNDER-.2)


def forecourt(k):
    """Glazed meeting hall set back under the department store."""
    z0, z1, back = -60, -4, 48
    hall = k.edge((back, z1), (back, z0))     # faces the plaza
    w = z1-z0
    p0, p1 = 12, 31                            # ground passage toward the platforms
    k.glazing(hall, 0, p0, .2, 7.6, 4, 2, .5)
    k.glazing(hall, p1, w, .2, 7.6, 8, 2, .5)
    k.glazing(hall, 0, w, 9, 27.6, 18, 6, .42, w=.16)
    for u in range(0, 57, 14):
        hall.ledge(k.s, PALE, min(max(u-.45, 0), w-.9), .9, 0, 27.6, .7)
    hall.ledge(k.s, PALE, 0, w, 7.6, 9, .5)
    # Side walls and ceiling of the recess.
    for bay in (k.edge((EAST, z1), (back, z1)), k.edge((back, z0), (EAST, z0))):
        bay.panel(k.s, IVORY, 0, 14, 0, 28, .02)
        for h in (4.5, 9, 13.5, 18, 22.5):
            bay.panel(k.s, 'a9aba8', 0, 14, h, h+.1, .05)
    k.s.face('bfc0bb', [(back, -z0, 28), (EAST, -z0, 28), (EAST, -z1, 28), (back, -z1, 28)])
    for i in range(8):
        for x in (51, 55, 59):
            z = z0+4+i*7
            k.box(k.l, 'f0e2c0', x-.5, x+.5, z-.5, z+.5, 27.8, 27.98)
    k.s.face('a5a39c', [(back, -z1, .06), (EAST, -z1, .06), (EAST, -z0, .06), (back, -z0, .06)])
    # Deck on the second floor, with stairs and escalators along the glass.
    k.box(k.s, 'b9b8b1', back, back+5.2, z0, z1, 8, 8.7)
    k.box(k.l, 'f0e2c0', back+4.9, back+5.1, z0+1, z1-1, 7.85, 8)
    front = k.edge((back+5.2, z1), (back+5.2, z0))
    k.rail(front, 0, 16.8, 8.7)
    k.rail(front, 20, 36, 8.7)
    k.rail(front, 39.2, w, 8.7)
    # The flights turn at a landing and leave the passage in the middle free.
    for side in (-1, 1):
        mid = (z0+z1)/2
        for j in range(17):
            a = mid+side*(26.8-j*.92)
            lo, hi = sorted((a, a-side*.92))
            top = 8.7*(j+1)/17
            k.box(k.s, 'c2c0b8' if j % 2 else 'b0aea6', back+5.3, back+8.6, lo, hi, max(-.5, top-1.1), top)
            k.box(k.s, '4a5258', back+9, back+10.2, lo, hi, max(-.5, top-1.1), top)
        # The strip that joins the landing to the deck.
        lo, hi = sorted((mid+side*11.16, mid+side*8))
        k.box(k.s, 'b9b8b1', back+5.2, back+10.4, lo, hi, 8, 8.7)
        for x in (back+5.25, back+8.75, back+10.3):
            a, b = (mid+side*26.8, mid+side*11.16)
            pts = [(x, -a, 1), (x, -b, 9.7), (x, -b, 8.5), (x, -a, -.1)]
            k.g.face('8ba0a8', pts)
            k.g.face('8ba0a8', pts[::-1])
    for z in (z0+.9, -49.5, -14.5, z1-.9):
        k.box(k.s, 'd4d2ca', EAST-2.4, EAST-.8, z-.8, z+.8, -3, 28)
        k.box(k.s, DARK, EAST-2.5, EAST-.7, z-.9, z+.9, -3, .8)
    # Hung entrance canopy, 26.1 m wide, below crossed tie rods.
    a, b = (-45.05, -18.95)
    k.box(k.s, 'd9dad6', EAST-1, EAST+5.6, a, b, 9.6, 10.1)
    k.box(k.g, '6d8a96', EAST-.6, EAST+5.2, a+.4, b-.4, 10.1, 10.16)
    for i in range(6):
        z = a+2.2+i*4.34
        k.box(k.l, 'f5e6c2', EAST, EAST+5, z-.1, z+.1, 9.52, 9.6)
    for z in (a+.3, (a+b)/2, b-.3):
        for h0, x1 in ((28.5, EAST+5.3), (28.5, EAST+2.6)):
            q = [(EAST, -z, h0), (x1, -z, 10.1), (x1+.14, -z, 10.1), (EAST+.14, -z, h0)]
            k.s.face('e4e4e0', q)
            k.s.face('e4e4e0', q[::-1])
    # Passage below the hall, lit along both walls.
    k.s.face('8f8e88', [(SPLIT, 16, .05), (back, 16, .05), (back, 35, .05), (SPLIT, 35, .05)])
    k.s.face('c9c7bf', [(SPLIT, 35, 7.6), (back, 35, 7.6), (back, 16, 7.6), (SPLIT, 16, 7.6)])
    for bay in (k.edge((back, -16), (SPLIT, -16)), k.edge((SPLIT, -35), (back, -35))):
        bay.panel(k.s, 'd2cfc4', 0, 21, 0, 7.6, .02)
        bay.panel(k.l, 'e6d5ae', .5, 20, 5.9, 6.5, .04)
        for i in range(5):
            bay.panel(k.g, '49616d', .6+i*4.1, 3.4, .3, 4.6, .04)
    for z in (-31, -25.5, -20):
        k.box(k.l, 'f0e2c0', SPLIT+1, back-1, z-.12, z+.12, 7.45, 7.58)


def store(k):
    # Ground floor east of the tracks, with the passage and forecourt left out.
    k.mass(k.s, 'b5b4ae', [(SPLIT, -90), (EAST, -90), (EAST, -60), (48, -60), (48, -35), (SPLIT, -35)], -4, UNDER, False)
    k.mass(k.s, 'b5b4ae', [(SPLIT, -16), (48, -16), (48, -4), (EAST, -4), (EAST, 94), (42.6, 94), (42.6, 157.5), (SPLIT, 157.5)], -4, UNDER, False)
    # Upper storeys. The notch is the forecourt.
    up = [(WEST, -92), (EAST-1, -90), (EAST, -60), (48, -60), (48, -4), (EAST, -4), (EAST, 94), (WEST, 94)]
    k.mass(k.s, PALE, up, UNDER, 28)
    k.mass(k.s, PALE, [(WEST, -92), (EAST-1, -90), (EAST, -60), (EAST, 94), (WEST, 94)], 28, ROOF)
    k.box(k.s, PALE, WEST, 42.6, 94, 157.5, UNDER, 23)
    undercroft(k)
    forecourt(k)
    # Plaza front south of the forecourt: shop windows, then clad storeys.
    front = k.edge((EAST, 94), (EAST, -4))
    for i in range(12):
        u = .6+i*8.15
        k.glazing(front, u, u+7, .5, 5, 4, 1, .55, depth=.05)
        front.ledge(k.s, DARK, u-.2, 7.4, 5.1, 5.6, .9)
        front.panel(k.l, 'd9c79c', u, 7, 5.75, 6.5, .08)
    front.ledge(k.s, GREY, 0, 98, 7.6, 8.2, .5)
    cladding(k, front, 0, 62, 8.8, ROOF)
    k.glazing(front, 62.6, 97.4, 9.4, 31.4, 12, 7, .3, depth=.12)
    for u in (62, 73.6, 85.3, 97):
        front.ledge(k.s, PALE, min(u, 97), .8, 8.6, ROOF, .65)
    # Fascia above the forecourt and the low vaulted crown over it.
    head = k.edge((EAST, -4), (EAST, -60))
    cladding(k, head, 0, 56, 28, ROOF, 7, False)
    n = 20
    arc = [(-60+56*i/n, ROOF+(TOP-ROOF)*sin(pi*(.12+.76*i/n))) for i in range(n+1)]
    for (za, ha), (zb, hb) in zip(arc, arc[1:]):
        k.g.face(k.rng.choice(TINTS), [(EAST, -zb, ROOF), (EAST, -za, ROOF), (EAST, -za, ha-.9), (EAST, -zb, hb-.9)])
        k.s.face(IVORY, [(EAST+.6, -zb, hb-.9), (EAST+.6, -za, ha-.9), (EAST+.6, -za, ha), (EAST+.6, -zb, hb)])
        k.s.face(GREY, [(EAST, -zb, hb-.9), (EAST, -za, ha-.9), (EAST+.6, -za, ha-.9), (EAST+.6, -zb, hb-.9)])
        k.s.face('d7d8d4', [(EAST+.6, -zb, hb), (EAST+.6, -za, ha), (8, -za, ha), (8, -zb, hb)])
        k.s.face(PALE, [(8, -za, ROOF), (8, -zb, ROOF), (8, -zb, hb), (8, -za, ha)])
        k.box(k.s, 'e6e5df', EAST-.02, EAST+.22, za-.07, za+.07, ROOF, ha-.9)
    for z, h, f in ((-60, arc[0][1], 1), (-4, arc[-1][1], 0)):
        q = [(8, -z, ROOF), (EAST+.6, -z, ROOF), (EAST+.6, -z, h), (8, -z, h)]
        k.s.face(PALE, q[::-1] if f else q)
    head.panel(k.l, 'efe6cf', 15, 26, 29, 31.6, .12)      # plain lit name board
    # Corner prow toward the crossing.
    k.mass(k.g, '3f5a69', [(60.8, -79), (72.5, -67.4), (EAST, -60)], 5, 30)
    k.box(k.s, 'd4d2ca', 70.3, 71.3, -68, -67, -3, 5, False)
    for a, b in (((72.5, -67.4), (60.8, -79)), ((EAST, -60), (72.5, -67.4))):
        bay = k.edge(a, b)
        k.glazing(bay, 0, bay.width, 5.1, 29.4, 6 if bay.width > 14 else 4, 8, .3, mull='c8ccca')
        bay.ledge(k.s, PALE, 0, bay.width, 29.6, 30.8, .5)
        bay.ledge(k.s, PALE, 0, bay.width, 7.6, 8.4, .5)
    north = k.edge((EAST-1, -79), (EAST-1, -90))
    cladding(k, north, 0, 11, 8.8, ROOF, 5)
    # West side above the tracks, facing the bus transfer centre.
    west = k.edge((WEST, -92), (WEST, 157.5))
    k.glazing(west, 44, 100, 9.4, 13, 24, 1, .5, depth=.1)
    cladding(k, west, 0, 186, 14, ROOF, 9.3)
    cladding(k, west, 186, 249.5, 9, 23, 9, False)
    # South wing, a parking structure with open slots.
    for bay, w in ((k.edge((WEST, 157.5), (42.6, 157.5)), 108.8), (k.edge((42.6, 157.5), (42.6, 94)), 63.5)):
        for h in (9.4, 14, 18.6):
            bay.panel(k.g, '262e33', .6, w-1.2, h+1.1, h+3.1, .03)
            for i in range(int(w/6)+1):
                bay.ledge(k.s, PALE, min(i*6, w-.6), .6, h, h+4.2, .3)
        for i in range(int((w-4)/8)):
            if bay.start.x > 0:
                bay.panel(k.g, '49616d', 3+i*8, 6, .5, 4.6, .05)
        bay.ledge(k.s, IVORY, 0, w, 22.2, 23.9, .35)
    cladding(k, k.edge((WEST, 94), (EAST, 94)), 0, 128, 24, ROOF, 9, False)
    k.edge((42.6, 94), (EAST, 94)).panel(k.s, IVORY, 0, 19.4, 8.8, 24, .06)
    cladding(k, k.edge((4, -92), (WEST, -92)), 0, 70, 9, ROOF, 9)


def roof(k):
    # Parapets, plant, skylights and the roof parking bays.
    for a, b in (((EAST, 94), (EAST, -4)), ((WEST, 94), (EAST, 94)), ((WEST, -92), (WEST, 94)), ((EAST, -90), (WEST, -92))):
        bay = k.edge(a, b)
        bay.ledge(k.s, PALE, 0, bay.width, ROOF-.6, ROOF+1.1, .3)
    k.s.face('73787a', [(-60, -88, ROOF+.05), (2, -88, ROOF+.05), (2, 86, ROOF+.05), (-60, 86, ROOF+.05)])
    for row in (-52, -30, -8):
        for i in range(29):
            z = -80+i*5.4
            k.s.face('dcdcd4', [(row-5, -z-.07, ROOF+.08), (row+5, -z-.07, ROOF+.08), (row+5, -z+.07, ROOF+.08), (row-5, -z+.07, ROOF+.08)])
    for x0, x1, z0, z1, h in ((12, 40, 8, 30, 5.2), (14, 34, 44, 58, 3.6), (40, 56, 40, 74, 4.4), (12, 30, 68, 86, 3), (-24, -12, 76, 90, 4)):
        for bay in k.box(k.s, '9ba1a2', x0, x1, z0, z1, ROOF, ROOF+h):
            for j in range(int(h/.6)):
                bay.panel(k.s, '7d8587', .4, bay.width-.8, ROOF+.4+j*.6, ROOF+.62+j*.6, .04)
    for i in range(6):
        x = 14+i*4.4
        k.box(k.s, 'c5c8c8', x, x+3, 90, 92.5, ROOF, ROOF+1.7)
    for i in range(3):
        for j in range(8):
            x, z = -55+i*34, 101+j*7
            k.s.face('dcdcd4', [(x-5, -z-.07, 23.05), (x+16, -z-.07, 23.05), (x+16, -z+.07, 23.05), (x-5, -z+.07, 23.05)])


def mall(k):
    """The 2014 mall to the north. The ground there is about 3 m higher."""
    plan = [(5, -88.6), (60.6, -90), (61.5, -98.6), (64.4, -99), (61, -124.2), (54, -171.5), (50.6, -171.5), (50.6, -191), (42.8, -191), (41.2, -163.6), (6, -163)]
    k.mass(k.s, 'e3e2dd', plan, 12, 35)
    k.mass(k.s, 'a4a5a2', [(28, -88.6), (60.4, -90), (61.3, -98.6), (64.2, -99), (60.8, -124.2), (53.8, -171.3), (50.4, -171.3), (50.4, -190.8), (43, -190.8), (41.4, -163.4), (28, -163.2)], -3, 12, False)
    for i in range(5):
        z = -96-i*15.5
        k.box(k.s, 'a3a5a3', 11, 12.2, z-.6, z+.6, -2, 12, False)
    for a, b, n in (((54, -171.5), (61, -124.2), 7), ((61, -124.2), (64.4, -99), 4), ((6, -163), (5, -88.6), 9), ((41.2, -163.6), (6, -163), 5)):
        bay = k.edge(b, a) if a[0] > 50 else k.edge(a, b)
        w = bay.width
        if a[0] > 50:
            k.glazing(bay, .5, w-.5, 3.6, 8.2, n*3, 1, .55, depth=.05)
            bay.ledge(k.s, INK, 0, w, 8.4, 9.2, .8)
            bay.panel(k.l, 'd9c79c', .6, w-1.2, 9.4, 10, .1)
        # Tall irregular slits over white panels.
        for i in range(n*2):
            u = (i+.5)*w/(n*2)
            bay.panel(k.s, 'b9bab7', (i+1)*w/(n*2)-.06, .1, 12, 35, .04)
            for h in (12.6, 17.2, 21.8, 26.4):
                if k.rng.random() < .55:
                    lit = k.rng.random() < .35
                    v = u+k.rng.uniform(-1, .5)
                    bay.panel(k.l if lit else k.g, '7b8583' if lit else k.rng.choice(TINTS), v, k.rng.choice([.7, 1.1, 1.6]), h, h+k.rng.choice([3.4, 4.4]), .06)
        bay.ledge(k.s, 'cfcfca', 0, w, 34.4, 36, .3)
    for x0, x1, z0, z1, h in ((14, 36, -116, -98, 4), (14, 34, -150, -130, 3.4), (44, 54, -150, -130, 3)):
        k.box(k.s, '9ba1a2', x0, x1, z0, z1, 35, 35+h)


if __name__ == '__main__':
    kit = Kit('Suwon Station', 1905)
    store(kit)
    roof(kit)
    mall(kit)
    kit.save('suwon-station')
