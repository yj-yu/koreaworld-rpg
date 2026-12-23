"""Goyang Aram Nuri Arts Center. Metres, plan frame turned by 27.6 degrees.

Run node scripts/regional-landmarks/build-bespoke.mjs goyang-aramnuri.
Five buildings around the central plaza: theatre, concert hall, gallery,
small theatre and library. The Gyeonggi architecture map gives 36.5 m,
perforated aluminium panels and clear double glazing. Plans and roofs (slatted
white canopies, finned skylights, side pergolas, white stage tower, roof
sheds) follow a satellite picture. Panel sizes, floors and doors are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/goyang-aramnuri.glb'
TURN = radians(27.6)
BASE = -4
rng = Random(1887)
SILVER = ['b9bfc2', 'b2b9bd', 'c1c6c8', 'aab2b6']
SAND = ['b8a58a', 'c0ad92', 'ae9b80', 'b5a286']
SLATE = ['737b80', '7b8388', '6b7378', '80888c']
PALE = ['cfcec7', 'c8c7c0', 'd4d3cc', 'c3c2bb']
S, E, N, W = range(4)


def plan(u0, u1, v0, v1):
    return [(u*cos(TURN)-v*sin(TURN), u*sin(TURN)+v*cos(TURN)) for u, v in [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]]


def sides(u0, u1, v0, v1):
    p = plan(u0, u1, v0, v1)
    return [Bay(a, b) for a, b in zip(p, p[1:]+p[:1])]


def shade(c, f):
    return ''.join(f'{min(255, int(int(c[i:i+2], 16)*f)):02x}' for i in (0, 2, 4))


def panels(bay, tones, lo, hi, start=0, end=None, module=2.4, slots=0):
    """Metal cassettes with open joints and a perforated band in each."""
    end = bay.width if end is None else end
    n, rows = max(1, round((end-start)/module)), max(1, round((hi-lo)/3.9))
    w, rise = (end-start)/n, (hi-lo)/rows
    bay.panel(skin, shade(tones[0], .42), start, end-start, lo, hi, .02)
    for r in range(rows):
        z = lo+r*rise
        for k in range(n):
            c, x = rng.choice(tones), start+k*w
            if rng.random() < slots:
                bay.panel(glow if rng.random() < .3 else glass, ['5f7a86']*2+['34505d']*2, x+.1, w-.2, z+.1, z+rise-.1, .06)
                bay.ledge(skin, shade(c, .8), x+.03, .08, z+.05, z+rise-.05, .3)
                continue
            bay.panel(skin, [shade(c, .92)]*2+[c]*2, x+.03, w-.06, z+.03, z+rise-.03, .09)
            if k % 4 == 1:
                # Perforated sheets run up the wall as softer vertical fields.
                bay.panel(skin, shade(c, .87), x+.03, w-.06, z+.45, z+rise-.45, .1)


def glazing(bay, lo, hi, start=0, end=None, drum=None, lit=.3, module=2):
    """Tall foyer glass. drum marks the timber hall seen through it."""
    end = bay.width if end is None else end
    n, rows = max(1, round((end-start)/module)), max(1, round((hi-lo)/3.6))
    w, rise = (end-start)/n, (hi-lo)/rows
    for r in range(rows):
        z = lo+r*rise
        for k in range(n):
            x = start+k*w
            wood = drum and drum[0] < x+w/2 < drum[1] and 0 < r < rows-1
            bright = rng.random() < (lit+.35 if wood or r == 0 else lit)
            if wood:
                edge = abs((x+w/2-drum[0])/(drum[1]-drum[0])*2-1)
                colors = [shade('96795a', 1.05-.45*edge*edge)]*2+[shade('7d6650', 1.0-.45*edge*edge)]*2
            else:
                colors = [rng.choice(['6f919b', '7b9ba4', '64868f'])]*2+[rng.choice(['3f5e69', '476874'])]*2
            bay.panel(glow if bright else glass, colors, x, w, z, z+rise, .03)
        bay.panel(skin, 'd9d8d0', start, end-start, z-.02, z+.34, .06)
        bay.panel(skin, '8d9699', start, end-start, z+rise*.62, z+rise*.62+.07, .09)
    for k in range(n+1):
        x = min(start+k*w, end-.1)
        bay.panel(skin, 'c5cbcd', x-.04 if k else x, .1, lo, hi, .26)
        bay.panel(skin, '6e787c', x-.04 if k else x, .1, lo, hi, .1)
    bay.ledge(skin, 'c5cbcd', start, end-start, hi-.25, hi, .3)


def doors(bay, x, count, base):
    """A row of swing doors under a thin steel hood."""
    w = 1.9*count
    bay.panel(glow, ['c9b48f']*2+['93886f']*2, x, w, base+.04, base+2.6, .3)
    for k in range(count+1):
        bay.ledge(skin, '4e575b', x+min(1.9*k, w-.08), .08, base, base+2.7, .4)
        if k < count:
            bay.panel(skin, '4e575b', x+1.9*k+.91, .07, base, base+2.6, .33)
            for s in (.78, 1.08):
                bay.panel(skin, 'dfe2e2', x+1.9*k+s, .05, base+.9, base+1.7, .36)
    bay.ledge(skin, '4e575b', x-.3, w+.6, base+2.6, base+2.85, 2.2)
    bay.ledge(skin, 'a9a69d', x-1, w+2, BASE, base+.03, 2.8)


def box(tones, area, lo, hi, faces=(S, E, N, W), slots=0, module=2.4, roof='979c9c'):
    solid(skin, roof, plan(*area), lo, hi-.5)
    for i, bay in enumerate(sides(*area)):
        if i in faces:
            panels(bay, tones, max(lo, .9) if lo < 0 else lo, hi, slots=slots, module=module)
            if lo < 0:
                bay.panel(skin, '80807b', 0, bay.width, lo, .9, .06)
    u0, u1, v0, v1 = area
    inner = sides(u0+.4, u1-.4, v0+.4, v1-.4)
    for bay, back in zip(sides(*area), inner):
        a = Bay(back.at(back.width, 0)[:2], back.at(0, 0)[:2])
        a.panel(skin, shade(tones[0], .85), 0, a.width, hi-.5, hi)
        skin.face(tones[2], [bay.at(0, hi, .09), bay.at(bay.width, hi, .09), (*back.at(back.width, 0)[:2], hi), (*back.at(0, 0)[:2], hi)])


def slab(area, lo, hi, color='e1e2de'):
    solid(skin, color, plan(*area), lo, hi, bottom=True)


def column(u, v, r, lo, hi, color='d5d7d5'):
    x, y = u*cos(TURN)-v*sin(TURN), u*sin(TURN)+v*cos(TURN)
    solid(skin, color, [(x+r*cos(k*pi/4), y+r*sin(k*pi/4)) for k in range(8)], lo, hi)


def louvres(area, lo, hi):
    solid(skin, '9ca2a3', plan(*area), lo, hi)
    for bay in sides(*area):
        for k in range(4):
            z = lo+.3+k*(hi-lo-.4)/4
            bay.panel(skin, '676f72', .3, bay.width-.6, z, z+.28, .04)


def spot(u, v):
    return u*cos(TURN)-v*sin(TURN), u*sin(TURN)+v*cos(TURN)


def bar(u0, u1, v0, v1, lo, hi, color='e6e7e3'):
    solid(skin, color, plan(u0, u1, v0, v1), lo, hi, bottom=True)


def slats(edge, inner, z, step=1.6):
    """Slatted white canopy. edge lists (v, u) points of its free side."""
    v, stop = edge[0][0]+.5, edge[-1][0]
    while v < stop:
        for (a, p), (b, q) in zip(edge, edge[1:]):
            if a <= v <= b:
                u = p+(q-p)*(v-a)/(b-a)
        bar(u, inner, v-.42, v+.42, z, z+.55, 'e9eae6')
        v += step
    # Two steel beams under the slats run along the glass.
    for f in (.3, .75):
        for (a, p), (b, q) in zip(edge, edge[1:]):
            u, w = p+(inner-p)*f, q+(inner-q)*f
            c = Bay(spot(w, b), spot(u, a))
            c.ledge(skin, 'aeb5b7', 0, c.width, z-.6, z, .3)
            d = Bay(spot(u, a), spot(w, b))
            d.ledge(skin, 'aeb5b7', 0, d.width, z-.6, z, .3)


def skylight(u0, u1, v0, v1, z, count):
    """Glass roof strip with white fins across and a white frame around."""
    solid(skin, 'c9cdcc', plan(u0, u1, v0, v1), z-1.2, z)
    glass.face(['3c5159', '3c5159', '56707a', '56707a'], [(*spot(u, v), z+.04) for u, v in [(u0+.9, v0+.9), (u1-1.2, v0+.9), (u1-1.2, v1-.9), (u0+.9, v1-.9)]])
    for a, b, c, d in [(u0, u0+.9, v0, v1), (u1-1.2, u1, v0, v1), (u0+.9, u1-1.2, v0, v0+.9), (u0+.9, u1-1.2, v1-.9, v1)]:
        solid(skin, 'ecedea', plan(a, b, c, d), z, z+.6)
    for k in range(1, count):
        v = v0+.9+(v1-v0-1.8)*k/count
        solid(skin, 'eceeec', plan(u0+.9, u1-1.2, v-.16, v+.16), z+.04, z+.5)


def pergola(u0, u1, v0, v1, lo, z, wall):
    """Open white frame over the service roof beside the hall."""
    bar(u0, u1, v0, v0+.45, z-.5, z)
    bar(u0, u1, v1-.45, v1, z-.5, z)
    bar(u0, u1, (v0+v1)/2-.15, (v0+v1)/2+.15, z-.4, z-.05)
    n = round((u1-u0)/3.6)
    out = v1-.25 if wall < 0 else v0+.25
    for k in range(n+1):
        u = u0+.2+(u1-u0-.4)*k/n
        bar(u-.17, u+.17, v0+.45, v1-.45, z-.42, z-.02)
        if k % 2 == 0:
            solid(skin, 'd5d8d6', plan(u-.17, u+.17, out-.17, out+.17), lo, z-.5)


def theatre():
    """Large theatre: slatted canopy, glass foyer, hall and white stage tower."""
    foyer = (22, 45.5, -20.8, 39.2)
    solid(skin, '8a8f8f', plan(*foyer), BASE, 17.6)
    s, e, n, w = sides(*foyer)
    glazing(w, .35, 17.6, drum=(11, 48), lit=.3)
    for bay in (s, n):
        glazing(bay, .35, 17.6, lit=.25)
        bay.panel(skin, '80807b', 0, bay.width, BASE, .35, .06)
    w.panel(skin, '80807b', 0, w.width, BASE, .35, .06)
    doors(w, 20.2, 9, .3)
    skylight(28.6, 45.6, -21, 39.4, 18.6, 25)
    solid(skin, 'd6d8d5', plan(21.6, 28.6, -21, 39.4), 17.4, 18, bottom=True)
    slats([(-20.6, 21), (15.8, 17.3), (43.8, 12.9)], 28.6, 18.1)
    for v, u in [(40, 14.6), (31, 16), (22, 17.4), (13, 18.6)]:
        column(u, v, .28, BASE, 17.5)
        glow.face('e4dcc4', [(*p, 17.38) for p in plan(24, 24.4, v-3, v)][::-1])
    # Hall with a sunken gravel roof between two lower service strips.
    box(SILVER, (45.5, 83, -13, 31), BASE, 21.5, (S, N), roof='9c9384')
    for area, side in [((45.5, 105.5, -20.6, -13), S), ((45.5, 105.5, 31, 39.6), N)]:
        box(SILVER, area, BASE, 13.5, (side, E), .05, roof='6d7274')
    pergola(48, 105.3, -20.4, -13.1, 13.4, 19.6, 1)
    pergola(48, 105.3, 31.1, 39.4, 13.4, 19.6, -1)
    for area, tone in [((49, 53.5, 24.5, 28), '7b6a58'), ((53.6, 59, 22.5, 28.3), 'b9b1a2'), ((64, 69, 23, 29), 'a18468'), ((47.6, 49.2, -6, 2), '6f675b')]:
        solid(skin, tone, plan(*area), 20.9, 21.5)
    for v in (-4, -9):
        bar(50, 74, v-.12, v+.12, 21.9, 22.1, 'a9a496')
    # Stage tower: white roof, pale panels and a sloping west face.
    tower = (83, 107.6, -8.5, 27)
    solid(skin, 'e9ebe9', plan(*tower), BASE, 36.1)
    for i, bay in enumerate(sides(*tower)):
        if i != W:
            panels(bay, ['c9cdcd', 'c3c8c9', 'd0d3d2', 'bcc2c4'], (.9, 4, .9)[i], 36.1, module=2.5)
        bay.ledge(skin, 'eff0ee', 0, bay.width, 35.7, 36.5, .16)
    q = lambda u, v, z: (*spot(u, v), z)
    foot, top, z0, z1 = 74.5, 83, 21, 36.1
    v0, v1, split = -8.5, 27, 13
    for k in range(8):
        a, b = k/8, (k+1)/8
        ua, ub, za, zb = foot+(top-foot)*a, foot+(top-foot)*b, z0+(z1-z0)*a, z0+(z1-z0)*b
        for lo, hi, mat, tone in [(v0, split, skin, 'd3d7d7'), (split, v1, glass, '4d666c')]:
            m = 4 if mat is skin else 3
            for j in range(m):
                a0, a1 = lo+(hi-lo)*j/m+.05, lo+(hi-lo)*(j+1)/m-.05
                mat.face(shade(tone, rng.uniform(.93, 1.05)), [q(ua, a1, za), q(ua, a0, za), q(ub, a0, zb-.06), q(ub, a1, zb-.06)])
    for v, order in ((v0, 1), (v1, -1)):
        skin.face('b9bfc0', [q(foot, v, z0), q(top, v, z0), q(top, v, z1)][::order])
    dock = sides(*tower)[E]
    for x in (8.5, 15, 21.5):
        # Ground is higher here, so the loading doors sit on it.
        dock.panel(skin, '4d565a', x, 4.4, 4.4, 9.3, .16)
        for k in range(8):
            dock.panel(skin, '626c70', x, 4.4, 4.5+k*.6, 4.56+k*.6, .19)
    solid(skin, 'dcdedb', plan(80, 97, 27.2, 28.6), 21, 24.5)


def concert_hall():
    """Concert hall: slatted canopy, foyer with a finned roof, saw tooth sheds."""
    foyer = (-17, -2.2, -68, -29.6)
    solid(skin, '8a8f8f', plan(*foyer), BASE, 15.6)
    s, e, n, w = sides(*foyer)
    for bay, drum in ((w, (8, 31)), (n, None), (s, None)):
        glazing(bay, .35, 15.6, drum=drum, lit=.35)
        bay.panel(skin, '80807b', 0, bay.width, BASE, .35, .06)
    doors(w, 12, 6, .3)
    skylight(-15.2, -2.1, -68.3, -29.4, 16.6, 19)
    slats([(-66.4, -23.4), (-25.4, -25.5)], -15.2, 16)
    for v in (-62, -52, -42, -32):
        column(-22, v, .26, BASE, 15.42)
        glow.face('e4dcc4', [(*p, 15.35) for p in plan(-19.5, -19.1, v, v+3)][::-1])
    hall = (-2.2, 45.6, -68, -28.8)
    box(SAND, hall, BASE, 19, (S, E, N), .06, roof='a59c8c')
    # Shed roofs: grey slopes, their glazed faces turned north.
    for u0, u1, v0, v1 in [(5, 20.6, -37.8, -29.8), (21.8, 42.6, -36.6, -30.8), (18, 39.8, -46.4, -39.6), (21.2, 38.8, -59.4, -51), (5.6, 19.6, -62.4, -49.2)]:
        mid, z, h = v1-(v1-v0)*.42, 18.5, 21.9
        q = lambda u, v, y: (*spot(u, v), y)
        skin.face(['8f999d']*2+['a3acaf']*2, [q(u0, v0, z+.7), q(u1, v0, z+.7), q(u1, mid, h), q(u0, mid, h)])
        glass.face(['2c3d45']*2+['435a64']*2, [q(u1, v1, z), q(u0, v1, z), q(u0, mid, h), q(u1, mid, h)])
        skin.face('7d878a', [q(u0, v0, z), q(u1, v0, z), q(u1, v0, z+.7), q(u0, v0, z+.7)])
        for u, order in ((u0, -1), (u1, 1)):
            skin.face('8b9598', [q(u, v0, z), q(u, v1, z), q(u, mid, h), q(u, v0, z+.7)][::order])
        for k in range(1, 6):
            u = u0+(u1-u0)*k/6
            skin.face('b8bfc1', [q(u+.07, v1, z+.05), q(u-.07, v1, z+.05), q(u-.07, mid, h+.05), q(u+.07, mid, h+.05)])


def gallery():
    """Narrow gallery slab closing the west side of the plaza."""
    area = (-54.8, -43.6, -61.8, -13.6)
    solid(skin, '8a8f8f', plan(*area), BASE, 24.6)
    s, e, n, w = sides(*area)
    for bay in (e, w):
        glazing(bay, 1.2, 5.6, lit=.5)
        bay.panel(skin, '80807b', 0, bay.width, BASE, 1.2, .06)
        panels(bay, PALE, 5.6, 26, slots=.07)
    for bay in (s, n):
        panels(bay, PALE, 1.2, 26)
        bay.panel(skin, '80807b', 0, bay.width, BASE, 1.2, .06)
        bay.panel(glow, 'aab0a6', 4.9, 1.3, 2, 24, .16)
        for k in range(8):
            bay.panel(skin, '697276', 4.9, 1.3, 2+k*2.75, 2.12+k*2.75, .2)
    doors(e, 21, 4, 1.2)
    for i, bay in enumerate((s, e, n, w)):
        bay.ledge(skin, PALE[2], 0, bay.width, 25.4, 26, .25)
    solid(skin, '949ea2', plan(-54.4, -44, -61.4, -14), 25.4, 25.6)
    solid(skin, '4c565a', plan(-53.4, -49.6, -20.5, -17), 25.6, 26.4)
    # Lower glass topped wing on the court side.
    wing = (-60.4, -54.8, -60.5, -11)
    box(PALE, wing, BASE, 11.5, (S, N, W), .12, roof='6d7b80')
    for k in range(12):
        v = -59+k*4
        glass.face(['425862', '425862', '5d7882', '5d7882'], [(*spot(u, y), 11.08) for u, y in [(-59.6, v), (-55.4, v), (-55.4, v+3.6), (-59.6, v+3.6)]])


def pavilions():
    """Low glazed hall entrance in the plaza and the folded roof by the court."""
    area = (-35.6, -27, -17.6, 6)
    solid(skin, '4b5458', plan(*area), BASE, 3.9)
    for bay in sides(*area):
        glazing(bay, .4, 3.6, lit=.55)
        bay.panel(skin, '8b8b85', 0, bay.width, BASE, .4, .06)
        bay.ledge(skin, 'e6e7e3', 0, bay.width, 3.6, 4.4, .25)
    for k in range(9):
        v = -17+k*2.5
        glass.face(['4a6470', '4a6470', '67858f', '67858f'], [(*spot(u, y), 3.95) for u, y in [(-34.8, v), (-27.8, v), (-27.8, v+2.2), (-34.8, v+2.2)]])
    q = lambda u, v, z: (*spot(u, v), z)
    ridge = [q(-80.5, 1.8, 3.4), q(-75.6, 4.4, 6.4), q(-70.2, 3.2, 5.6), q(-65.6, 5.4, 4.2)]
    low, high = [q(-80.4, -1.4, 2.6), q(-75, -2, 2.8), q(-70, -1.6, 2.7), q(-65.2, -.6, 2.7)], [q(-79, 6, 2.7), q(-74.6, 9.2, 2.8), q(-69, 8.4, 2.7), q(-65, 9.6, 2.8)]
    for k in range(3):
        for a, b, tones in ((low, ridge, 'a7afb1'), (ridge, high, '8a9497')):
            for tri in ([a[k], a[k+1], b[k+1]], [a[k], b[k+1], b[k]]):
                c = shade(tones, rng.uniform(.88, 1.1))
                skin.face(c, tri)
                skin.face('5d6669', [(x, y, z-.12) for x, y, z in tri][::-1])
    for x, y, z in low[::3]+low[1:3]+high:
        solid(skin, 'cfd2d1', [(x+.13*cos(k*pi/3), y+.13*sin(k*pi/3)) for k in range(6)], BASE, z-.1)


def small_theatre():
    """Flexible studio theatre, a low dark box with an open yard beside it."""
    box(SLATE, (-10.2, 1.7, 42.5, 73), BASE, 9.5, slots=.03, roof='8d979b')
    s, e, n, w = sides(-10.2, 1.7, 42.5, 73)
    glazing(s, 1.6, 6.4, .5, 11.4, lit=.6, module=1.9)
    doors(w, 17, 3, 2)
    louvres((-7.6, 1, 49, 53), 9, 10.2)
    box(PALE, (1.7, 14.8, 54, 74), BASE, 7.5, (S, E, N), .1, roof='6a6f70')
    solid(skin, 'e4e5e1', plan(3, 6, 60, 72), 6.9, 7.9)
    # Dark glazed link towards the theatre.
    link = (2, 11.6, 39.6, 46)
    solid(skin, '3f484c', plan(*link), 4.4, 4.9, bottom=True)
    for bay in sides(*link):
        bay.panel(glass, ['5a737c']*2+['3b515a']*2, .2, bay.width-.4, .4, 4.4, .02)
        bay.panel(skin, '8b8b85', 0, bay.width, BASE, .4, .04)


def library():
    """Library with ribbon windows, a corner reading room and a roof frame."""
    area = (-61.6, -25.6, 32, 61.2)
    solid(skin, '8a8f8f', plan(*area), BASE, 16.4)
    for i, bay in enumerate(sides(*area)):
        bay.panel(skin, '8f8b81', 0, bay.width, BASE, 3, .06)
        for f in range(3):
            z = 3+f*4.5
            panels(bay, PALE, z, z+1.5, module=3)
            glazing(bay, z+1.5, z+4.5, .3, bay.width-.3, lit=.3, module=2.2)
            for k in range(1, int(bay.width/4.4)):
                bay.ledge(skin, 'b9b8b1', k*4.4, .16, z+1.5, z+4.5, .55)
        bay.ledge(skin, PALE[2], 0, bay.width, 16.4, 17, .7)
    s = sides(*area)[S]
    glazing(s, 3, 16, 24, 35.2, lit=.55)
    doors(s, 26, 3, 3.1)
    # Grey roof with a ribbed plant enclosure and dark roof lights.
    solid(skin, 'a3aeb2', plan(-61.2, -26, 32.4, 60.8), 16.3, 16.5)
    louvres((-50, -37, 50, 58), 16.4, 18)
    louvres((-42, -33, 37, 44), 16.4, 17.8)
    solid(skin, '4b5a60', plan(-46, -36, 45, 49), 16.4, 17.4)
    solid(skin, 'c3cbcd', plan(-53, -46, 43.4, 47.6), 16.4, 17.2)
    for k in range(3):
        solid(skin, 'd5d9d8', plan(-59+k*2.4, -57.2+k*2.4, 54.5, 56.5), 16.4, 17.5)


def build():
    global skin, glass, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    skin = Finish('Perforated aluminium and steel', .5, .22)
    glass = Finish('Clear foyer glazing', .22, .25)
    glow = Finish('Foyer glow', .35, .1, (.55, .46, .31))
    theatre()
    concert_hall()
    gallery()
    pavilions()
    small_theatre()
    library()
    for finish in (skin, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
