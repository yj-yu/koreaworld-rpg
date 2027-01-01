"""Street level of the existing Taebaek Paleozoic Natural History Museum.

Called by scripts/gen-eco-taebaek-paleozoic.mjs. Dimensions in metres.
Observation: Kjoonlee, 2025-11-15, Taebaek Paleozoic Museum (Wikimedia
Commons), and sources in contributions/assets/eco-taebaek-paleozoic.json.
The tapered screen, continuous louvres, dark solar field, layered glazing,
brown rails and white standards are visible. The bridge grade, rise count,
door divisions, rear walls and luminance are design estimates for the game.
No images, artwork or lettering are imported.
"""
import json
import sys
from math import cos, sin, pi
from pathlib import Path

import bpy

STONE, GLASS, LIGHT = range(3)
BRIGHT = 'ffe6b8'
INK, RIM, SILVER = '222b32', '4a5155', 'bac3c6'
FOYER, TOP = .04, 4.6
vertices, polygons, finishes = [], [], []
walls, floors, screens = [], [], []
close = set()


def face(tone, *points, mat=STONE):
    tones = [tone] * len(points) if isinstance(tone, str) else tone
    assert len(tones) == len(points)
    start = len(vertices)
    vertices.extend((round(x, 4), -round(z, 4), round(y, 4)) for x, y, z in points)
    polygons.append(tuple(range(start, len(vertices))))
    finishes.append((mat, tones))


def plane(x0, x1, y0, y1, z, tone, mat=STONE):
    face(tone, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), mat=mat)


def block(x0, x1, z0, z1, y0, y1, tone, sides='flrtb', mat=STONE):
    """Omit concealed faces, especially at joints between metal profiles."""
    assert x0 < x1 and z0 < z1 and y0 < y1
    p = [(x, y, z) for y in (y0, y1) for x, z in
         ((x0, z1), (x1, z1), (x1, z0), (x0, z0))]
    for k, idx in zip('fraltb', [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                                 (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]):
        if k in sides:
            face(tone, *(p[i] for i in idx), mat=mat)


def detailed(start):
    close.update(range(start, len(polygons)))


def xz(l, r, a, b):
    return [[l, a], [r, a], [r, b], [l, b]]


def slab(pts, y, slope=0, z=0, step=None):
    floors.append(dict(pts=pts, y=y, dv=slope, z=z, step=step))


def floor(l, r, a, b, y, tone):
    face(tone, (l, y, a), (l, y, b), (r, y, b), (r, y, a))


def wall(pts, top, low=None):
    walls.append(dict(pts=pts, top=top, low=low))


def horizontal_rail(l, r, z, base):
    for h in (.42, .73, 1.04):
        block(l, r, z-.04, z+.04, base+h-.043, base+h+.043, '654537', 'ftb')
    n = max(2, round((r-l)/2))
    for i in range(n+1):
        start = len(polygons)
        u = l+(r-l)*i/n
        block(u-.067, u+.067, z-.069, z+.069, base, base+1.14, '533d36', 'frlt')
        if i%2:
            detailed(start)
    wall(xz(l-.06, r+.06, z-.07, z+.07), base+1.18)


def glazing(l, r, lo, hi, z, n, m, *, warm=False):
    plane(l, r, lo, hi, z, '344447')
    for i in range(n):
        for j in range(m):
            x0 = l+(r-l)*i/n+.034
            y0 = lo+(hi-lo)*j/m+.031
            glow = warm and (i+2*j) % 5 == 1
            tones = (('204542', '488474'), ('305c53', '6bab9c'),
                     ('254c4f', '55887e'), ('36524f', '7cb59c'))
            a, b = ('968963', 'dac69a') if glow else tones[(i*i+i+j*3) % len(tones)]
            plane(x0, x0+(r-l)/n-.068, y0, y0+(hi-lo)/m-.062, z+.032,
                  [a, a, b, b], LIGHT if glow else GLASS)


def west():
    # White west hall. The six blinds cross the joint between metal and glass.
    glazing(-42.65, -14.16, 6.57, 10.08, 12.09, 16, 4, warm=True)
    glazing(-42.65, -37.04, 10.08, 14.97, 12.10, 3, 4)
    glazing(-36.12, -32.1, 13.18, 14.09, 12.08, 5, 1)
    for i in range(6):
        y = 11.82+i*.611
        block(-42.85, -13.43, 12.16, 12.57, y, y+.104, '533b34', 'ftblr')
    start = len(polygons)
    for u in (-42.45, -40.62, -38.87, -37.14, -23.30, -21.76, -20.28):
        block(u-.041, u+.041, 12.28, 12.43, 10.05, 15.19, 'acb9b6', 'frl')
    for i in range(5):
        u = -34.29+4.45*i
        plane(u-.19, u+.19, 10.43, 10.68, 12.072, '656968')
        block(u-.23, u+.23, 12.07, 12.24, 10.67, 10.73, 'e7e3d9', 'ft')
    detailed(start)
    for u in (-42.62, -37.02):
        block(u-.064, u+.064, 12.04, 12.24, 6.58, 15.05, 'abb4b4', 'frl')
    # The west end projects from the wall and is cut on a rake.
    def fascia(pts, tone, z=11.99):
        face(tone, *((x, y, z) for x, y in pts))
    fascia([(-51.3, 8.63), (-49.48, 8.63), (-49.48, 15.92), (-53.02, 15.92)], '41474a')
    fascia([(-51.55, 8.63), (-51.04, 8.63), (-52.65, 15.92), (-53.28, 15.92)], 'dae0e1', 12.032)
    # Return soffit and raked outboard wall.
    for z in (-13.6, 11.99):
        plane(-53.28, -49.44, 14.65, 15.92, z+.023, 'dce2e4')
        plane(-51.55, -49.46, 8.63, 9.72, z+.023, 'e0e6e7')
    face('cdd3d4', (-51.55, 8.63, -13.6), (-51.55, 8.63, 11.99),
         (-53.28, 15.92, 11.99), (-53.28, 15.92, -13.6))
    floor(-53.28, -49.47, -13.6, 11.99, 15.92, 'c8d1d2')
    floor(-51.55, -49.49, -13.6, 11.99, 8.63, '959ca1')
    # Angled roof panels. Preserve the model's 18.45 m crown.
    block(-47.24, -20.12, 11.14, 11.94, 17.56, 17.59, '3f505b', 'fral')
    for i in range(18):
        x = -47.28+1.506*i
        for j in range(2):
            y = 18.45-.416*j
            z = 11.14+.52*j
            face(['557898', '557898', '273b57', '273b57'],
                 (x, y, z), (x, y-.409, z+.512),
                 (x+1.46, y-.409, z+.512), (x+1.46, y, z), mat=GLASS)
    block(-47.35, -20.1, 12.169, 12.226, 17.557, 17.636, '83969e', 'ftb')
    for i in range(19):
        x = -47.31+1.506*i
        face('c5cdcd', (x, 18.45, 11.14), (x, 17.623, 12.18),
             (x+.044, 17.623, 12.18), (x+.044, 18.45, 11.14))


def entrance(x, y, z, w, height):
    # Sidelights, two sliding panels and a recessed transom in a folded reveal.
    l, r = x-w/2, x+w/2
    a, b = y+2.65, y+height
    plane(l, r, y, b, z, '2d373b')
    glazing(l, r, a, b-.13, z+.024, 4, 1, warm=True)
    for i in range(4):
        u, t = l+w*i/4+.049, l+w*(i+1)/4-.049
        side = i in (0, 3)
        colors = ['33535a', '2b4e51', '82a5a0', '86b1a6'] if side else [
            '675c46', '665e46', 'd4bb91', 'dbc5a1']
        plane(u, t, y+.14, a-.027, z+.063, colors, GLASS if side else LIGHT)
        # Leave coloured panels and door skirts visible from the approach
        # road. Handgrips and the reflected reveal are close details.
        start = len(polygons)
        for h, color in [(y+.98, 'b9c0bb'), (y+1.066, 'e2e1d8'), (y+.116, '84918e')]:
            plane(u, t, h, h+.04, z+.082, color)
        # Deep stile cut and a narrow reflected edge across each light.
        if side:
            face(['33535a', '33535a', '86b1a6', '82a5a0'],
                 (u, y+.23, z+.072), (u+.09, y+.23, z+.072),
                 (t, a-.15, z+.072), (t-.12, a-.15, z+.072), mat=GLASS)
        if not side:
            v = x+(-.149 if i==1 else .149)
            block(v-.022, v+.022, z+.097, z+.18, y+.71, y+1.43, 'ccd0cc', 'frlt')
        if i:
            block(u-.085, u-.019, z+.06, z+.11, y+.028, a, '778687', 'frl')
        if not side:
            plane(u+.024, t-.024, y+1.79, y+1.829, z+.082, '806441')
            for j in range(3):
                v = u+.095+j*(t-u-.12)/3
                plane(v, v+.123, y+1.814, y+1.862, z+.098, BRIGHT, LIGHT)
        plane(u+.04, t-.04, y+.146, y+.35, z+.086,
              ['33535a', '2b4e51', '82a5a0', '86b1a6'], GLASS)
        detailed(start)
    for u in (l, r):
        block(u-.11, u+.11, z-.05, z+.238, y, b, '626d70', 'frl')
        block(u-.025, u+.025, z+.237, z+.25, y+.18, a-.18, 'dfbc83', 'f', LIGHT)
    block(l, r, z+.045, z+.156, a-.034, a+.043, RIM, 'ftb')
    block(l, r, z, z+.218, b-.245, b, '4a5457', 'ftb')
    block(l+.15, r-.15, z+.19, z+.23, b-.209, b-.145, BRIGHT, 'fb', LIGHT)
    wall(xz(l-.11, r+.11, z-.23, z+.241), b)
    start = len(polygons)
    # The bevel and grille stand just over the existing walk plane.
    block(l+.10, r-.10, z+.024, z+.31, y+.008, y+.031, '82837b', 'ft')
    for j in range(14):
        u = x+(j-6.5)*.173
        floor(u-.055, u+.055, z+.37, z+.81, y+.015, '716854')
    for u in (l-.117, r+.117):
        block(u-.086, u+.086, z-.048, z+.283, y, y+.38, '505754', 'frlt')
    detailed(start)


def arcade():
    # Lower museum approach. Base, ceilings and fascia share the old slab.
    # Two ceiling vents and the reveal behind the open carriage line.
    for l in (-41.7, -36.8):
        plane(l, l+1.85, 3.71, 4.46, 12.78, '4a4e4b')
        start = len(polygons)
        for i in range(5):
            y = 3.755+i*.139
            block(l+.03, l+1.82, 12.78, 12.886, y, y+.048, '949a93', 'fb')
        detailed(start)
    # A recessed base and shadow joints on the plain service wall.
    block(-43.19, -33.61, 12.64, 12.83, .026, .23, '62554a', 'ft')
    start = len(polygons)
    for x in (-43.18, -33.57):
        block(x-.085, x+.085, 12.62, 12.876, .08, 4.72, '978a7c', 'flr')
    block(-43.24, -33.51, 12.65, 12.89, 4.61, 4.77, '9e9689', 'fb')
    for i in range(5):
        x = -43.15+i*1.9
        plane(x, x+1.875, 3.44, 3.65, 12.779, '877e73')
    detailed(start)
    for y in (.13, .47, 1.45, 2.43, 3.41):
        plane(-43.15, -33.64, y, y+.029, 12.767, '685e53')
    for i in range(1, 5):
        u = -43.17+1.91*i
        plane(u, u+.027, .13, 3.4, 12.769, '645c51')
    glazing(-26.8, -15.45, .27, 4.36, 12.594, 6, 3, warm=True)
    glazing(-10.66, -5.7, .27, 4.36, 12.594, 3, 3)
    entrance(-13.06, FOYER, 12.645, 4.68, 4.29)
    block(-28.1, -5.35, 12.55, 12.78, 4.39, 4.84, '746555', 'frlb')
    for i in range(11):
        x = -59+i*5.4
        if -44 < x < -33:
            continue
        for z, r in [(22.6, .45), (16.4, .4)]:
            wall(xz(x-r, x+r, z-r, z+r), 4.92)
            start = len(polygons)
            block(x-r-.038, x+r+.038, z-r-.036, z+r+.036, .05, .49, '71675f', 'flra')
            block(x-r-.129, x+r+.129, z-r-.13, z+r+.13, 4.71, 4.886, 'afa18d', 'flrab')
            detailed(start)
        if i==10:
            continue
        x += 2.7
        for z in (14.27, 19.44, 23.44):
            block(x-1.33, x+1.33, z-.19, z+.19, 4.84, 4.87, '615952', 'b')
            block(x-1.18, x+1.18, z-.10, z+.10, 4.80, 4.83, BRIGHT, 'fb', LIGHT)
    for u in (-27.0, -22.9, -18.8, -14.7, -10.6, -6.5):
        block(u-.076, u+.076, 12.82, 24, 4.83, 4.88, 'b6a590', 'brl')
    start = len(polygons)
    for h in (5.12, 5.54, 5.875, 6.136):
        plane(-60.66, -3.33, h, h+.026, 24.009 if h<5.9 else 24.721, '8d7e6c')
    for i in range(27):
        x = -60.54+i*2.13
        plane(x, x+.028, 4.92, 5.892, 24.01, '807260')
        plane(x, x+.028, 5.912, 6.46, 24.726, '8e7d6b')
    detailed(start)
    block(-60.71, -3.4, 23.91, 24.09, 4.91, 4.999, 'b7a390', 'f')
    block(-60.45, -3.61, 24.019, 24.048, 5.762, 5.81, 'eeb976', 'f', LIGHT)

def forecourt():
    # Extension of the original brick landing. The lower and upper doors
    # keep a clear central path through the column grid and off the stairs.
    block(-60.5, 6.35, 23.56, 39.5, -16, FOYER, 'af907d', 'fral')
    block(-60.5, -3.15, 12.5, 23.56, -16, FOYER, 'a6937f', 'rl')
    for l, r in [(-60.5, -27.89), (-27.89, -18.58), (-18.58, -7.54), (-7.54, -3.15)]:
        for v1, v2 in [(12.5, 16.21), (16.21, 19.52), (19.52, 23.56)]:
            tones = ['dbcba6', '918875', '918875', 'dbcba6'] if v1==12.5 and l>-28 else ['ac9988']*4
            face(tones, (l, FOYER, v1), (l, FOYER, v2), (r, FOYER, v2), (r, FOYER, v1))
    floor(-60.5, -43.8, 23.56, 39.5, FOYER, '858374')
    floor(-43.8, -32.6, 23.56, 39.5, FOYER, '85898c')
    # Seal the visible base even where the fallback hillside sits far below.
    wall(xz(-60.5, -3.15, 12.5, 39.5), FOYER)
    wall(xz(-3.15, 6.35, 23.56, 39.5), FOYER)
    slab(xz(-60.5, -3.15, 12.5, 39.5), FOYER)
    slab(xz(-3.15, 6.35, 23.56, 39.5), FOYER)
    for j in range(8):
        # Pave the pale sweeps as adjacent strips, not overlapping decals.
        def boundaries(i):
            w = 1.07*sin(pi*i/8)
            return [-32.6, -26.8+w, -23.8+w, -20.3+w, -17.3+w, -13.8+w,
                    -10.8+w, -7.3+w, -4.3+w, 6.35]
        a, b = boundaries(j), boundaries(j+1)
        for i in range(len(a)-1):
            z0, z1 = 23.56+j*1.9925, 23.56+(j+1)*1.9925
            color = 'cfbc9d' if i%2 else ('a75d45' if (i+j)%2 else 'a46049')
            face(color, (a[i], FOYER, z0), (b[i], FOYER, z1),
                 (b[i+1], FOYER, z1), (a[i+1], FOYER, z0))
    # Ballast and a parapet keep visitors on the elevated part of the apron.
    for x in (-60.31, 6.16):
        block(x-.15, x+.15, 23.85, 39.46, FOYER, .99, '958474', 'frlat')
        block(x-.18, x+.18, 23.84, 39.46, .99, 1.08, 'd2c5b3', 'frlat')
        wall(xz(x-.18, x+.18, 23.85, 39.46), 1.12)
    horizontal_rail(-60.11, -44.65, 39.29, FOYER)
    horizontal_rail(-31.54, 5.99, 39.29, FOYER)
    start = len(polygons)
    for i in range(12):
        z = 13.1+i*.92
        floor(-59.8, -4.1, z, z+.026, .057, '93816e')
    for i in range(25):
        u = -58.7+i*2.205
        floor(u, u+.022, 12.76, 23.56, .058, '968473')
    for i in range(6):
        u = -42.83+i*1.86
        floor(u, u+.032, 23.56, 39.5, .056, '656865')
    for i in range(9):
        z = 24.58+i*1.68
        floor(-32.6, 5.94, z, z+.02, .058, '87583f')
    # Subtle joints return along the exposed west plinth. The original
    # concrete wall continues below both the detailed and coarse slopes.
    for v in range(-12, 24, 3):
        block(-60.922, -60.899, v, v+.035, -15.7, 4.754, '6d6055', 'l')
    for i in range(-12, 4):
        y = 1.22*i
        block(-60.934, -60.899, -13.92, 23.98, y, y+.034, '715f52', 'l')
    block(-60.974, -60.887, -13.98, 23.99, 4.758, 4.89, 'a79381', 'fltb')
    for y in range(-12, 0, 2):
        plane(-60.4, 6.27, y-.08, y+.065, 39.525, '8b7165')
        plane(5.92, 53.35, y-.08, y+.065, 8.031, '7c6f62')
    for u in range(7, 53, 4):
        block(u, u+.219, 7.98, 8.14, -16, 4.2, '7c7369', 'lrf')
    for i in range(16):
        x = -59.91+i*4.21
        block(x, x+.36, 39.48, 39.68, -16, -.41, '857365', 'lrf')
    detailed(start)


def stairs():
    # 28 risers and a shallow landing step. The walk plane uses the same
    # 550 mm tread pitch at both detail levels and in either direction.
    pitch, n, rise, toe = .55, 28, .16, 24
    l, r = -2.4, 5.6
    for i in range(n):
        a, y = toe-i*pitch, FOYER+i*rise
        plane(l, r, y, y+rise, a, '967661')
        floor(l, r, a-pitch, a, y+rise, 'd6c5a9')
        start = len(polygons)
        floor(l+.19, r-.19, a-.081, a-.019, y+rise+.009, 'ad9a81')
        for x in (-2.17, 5.08):
            plane(x, x+.29, y+.035, y+.104, a+.01, 'd19961' if i%3==1 else '816451',
                  LIGHT if i%3==1 else STONE)
        detailed(start)
    slab(xz(l, r, toe-n*pitch, toe), FOYER+rise, -rise/pitch, toe, rise)
    slab(xz(-3.54, 53.4, 1.2, 8.60), TOP)
    plane(l, r, FOYER+n*rise, TOP, 8.604, '90796a')
    for x in (l-.14, r+.14):
        # Keep the stair width and both rails. Fit the stone to the west
        # wall and carry the visible return to the full foundation depth.
        a, b = (-3.1, l) if x < l else (r, x+.14)
        v1, v2 = 8.6, 24
        end = FOYER+rise
        stone = '907a65'
        face(stone, (a, TOP+.15, v1), (b, TOP+.15, v1),
             (b, end+.15, v2), (a, end+.15, v2))
        plane(a, b, FOYER, end+.15, v2, stone)
        u = b if x < l else a
        face(stone, (u, FOYER, v1), (u, TOP+.15, v1),
             (u, end+.15, v2), (u, FOYER, v2))
        if x > r:
            face(stone, (b, -16, v1), (b, TOP+.15, v1),
                 (b, end+.15, v2), (b, -16, v2))
            block(r, b, 8, v1, -16, 4.2, stone, 'r')
        wall(xz(-3.1 if x < l else x-.139, x+.139, v1, v2), TOP+1.1)
        a, b = x-.0425, x+.0425
        tone = '665042'
        for u in (a, b):
            face(tone, (u, TOP+.92, v1), (u, TOP+1.003, v1),
                 (u, end+1.003, v2), (u, end+.92, v2))
        for q in (.92, 1.003):
            face(tone, (a, TOP+q, v1), (b, TOP+q, v1),
                 (b, end+q, v2), (a, end+q, v2))
        plane(a, b, end+.92, end+1.003, v2, tone)
        for i in range(12):
            z = 8.64+i*1.39
            h = TOP-(z-8.6)*(TOP-.2)/15.4
            block(x-.038, x+.038, z-.035, z+.035, h+.132, h+.945, '51423c', 'fral')
    horizontal_rail(5.65, 53.34, 8.43, TOP)
    block(53.12, 53.37, 1.16, 8.4, TOP, TOP+1.03, 'a19985', 'frlt')
    wall(xz(53.12, 53.37, 1.16, 8.4), TOP+1.03)
    entrance(.60, TOP, 6.66, 3.87, 3.85)
    for i in range(8):
        x = .6+7.05*i
        wall(xz(x-2.13, x+2.13, 1.19, 6.66), 14.35)
        wall(xz(x+3.37, x+3.63, 1.14, 3.42), 15.2)
        block(x-2.32, x+2.32, 6.58, 7.93, 8.84, 9.02, 'abb7ac', 'frltb')
        block(x-1.94, x+1.94, 7.68, 7.82, 8.79, 8.824, 'dcb887', 'bf', LIGHT)
        start = len(polygons)
        for k in (-1, 1):
            u = x+k*2.065
            block(u-.052, u+.052, 6.58, 6.73, 4.69, 13.99, 'afbcb3', 'frl')
        for h in (9.1, 11.0, 12.19, 13.37):
            block(x-2.07, x+2.07, 6.63, 6.855, h, h+.057, '66887d', 'ftb')
        detailed(start)


def bridge():
    # The game road lies on the opposite side of the ravine. Slope the
    # bridge to tuck its end beneath both native grades before the curb.
    lip, far, slope = 39.5, 109.15, -.112
    def y(z):
        return FOYER+slope*max(z-lip, 0)
    def cx(z):
        return -38.10-.029*(z-lip)
    def w(z):
        return 6.80-.085*max(z-64, 0)
    def u(z, k):
        return cx(z)+w(z)*k
    for a, b in [(lip, 64), (64, far)]:
        slab([[u(a, -1), a], [u(a, 1), a], [u(b, 1), b], [u(b, -1), b]], y(a), slope, a)
        for k in (-1, 1):
            x, X = u(a, k), u(b, k)
            face('988472', (x, y(a)-.95, a), (X, y(b)-.95, b), (X, y(b), b), (x, y(a), a))
        face('7c6f66', (u(a, -1), y(a)-.95, a), (u(a, 1), y(a)-.95, a),
             (u(b, 1), y(b)-.95, b), (u(b, -1), y(b)-.95, b))
        # Slightly raised transverse movement joints at the pier lines.
        for zz in (48, 65.2, 82.4, 98.8):
            if not a<zz<b:
                continue
            start = len(polygons)
            face('686b67', (u(zz, -.966), y(zz)+.012, zz),
                 (u(zz+.118, -.966), y(zz+.118)+.012, zz+.118),
                 (u(zz+.118, .966), y(zz+.118)+.012, zz+.118),
                 (u(zz, .966), y(zz)+.012, zz))
            detailed(start)
        count = round((b-a)/1.77)
        for j in range(count):
            v0, v1 = a+(b-a)*j/count, a+(b-a)*(j+1)/count
            for p, q in zip([-1, -.9, -.69, 0, .69, .9], [-.9, -.69, 0, .69, .9, 1]):
                tone = ('ac6b51' if abs(p+q)>1.83 else 'c3b297') if abs(p+q)>1 else ('828687' if j%2 else '85898c')
                face(tone, (u(v0, p), y(v0), v0), (u(v1, p), y(v1), v1),
                     (u(v1, q), y(v1), v1), (u(v0, q), y(v0), v0))
    for z in (48, 65.2, 82.4, 98.8):
        block(u(z, -.93), u(z, .93), z-.76, z+.76, y(z)-1.67, y(z)-.838, 'a39481', 'frlab')
        for k in (-.59, .59):
            x = u(z, k)
            block(x-.7, x+.7, z-.7, z+.7, -16, y(z)-1.66, '8c8075', 'fral')
            wall(xz(x-.7, x+.7, z-.7, z+.7), y(z)-1.66)
    for k in (-1, 1):
        def rx(z): return u(z, k)-k*.238
        def rail(a, b, h, d, r, color, caps=True):
            for side in (-1, 1):
                x, X = rx(a)+side*r, rx(b)+side*r
                face(color, (x, y(a)+h, a), (X, y(b)+h, b),
                     (X, y(b)+h+d, b), (x, y(a)+h+d, a))
            if caps:
                for t in (h, h+d):
                    face(color, (rx(a)-r, y(a)+t, a), (rx(b)-r, y(b)+t, b),
                         (rx(b)+r, y(b)+t, b), (rx(a)+r, y(a)+t, a))
        for a, b in [(29, lip), (lip, 64), (64, 86), (86, 106)]:
            for h in (.38, .726, 1.067):
                rail(a, b, h, .079, .054, '523728')
            rail(a, b, .012, .143, .195, 'c0ac95')
            # The standard line and the posts occupy the same narrow kerb.
            left, right = (-.45, .23) if k<0 else (-.23, .45)
            if a>=64:
                left, right = -.21, .21
            # Keep the route along the ravine open beneath the span.
            wall([[rx(a)+left, a], [rx(a)+right, a], [rx(b)+right, b],
                  [rx(b)+left, b]], y(a)+1.24, y(b)-1.01 if a>=lip else None)
            # Shallow return beneath the timber cap. Its low light gently
            # picks out the two edges of the ramp in the evening.
            m = rx(a)-k*.057
            n = rx(b)-k*.057
            face('b18356', (m, y(a)+1.057, a), (n, y(b)+1.057, b),
                 (n, y(b)+1.088, b), (m, y(a)+1.088, a), mat=LIGHT)
            count = round((b-a)/2.18)
            for i in range(count+int(b==106)):
                begin = len(polygons)
                z = a+(b-a)*i/count
                x = rx(z)
                block(x-.093, x+.093, z-.09, z+.09, y(z), y(z)+1.18, '583d30', 'fralt')
                start = len(polygons)
                block(x-.098, x+.098, z-.102, z+.102, y(z)+1.19, y(z)+1.23,
                      'e3b478' if i%3==0 else 'a98c70', 'fralt', LIGHT if i%3==0 else STONE)
                detailed(begin if i%2 else start)
        for i in range(15):
            v = 29+2.42*i
            u0 = rx(v)+k*.266
            h = 7.58+2.21*sin(i*.35)
            foot, crown = y(v)-.35, y(v)+h
            screens.append([u0-.175, u0+.175, v-.175, v+.175, foot, crown])
            # Six-sided, smooth-looking white poles, banded every three.
            for j in range(6):
                q, r = j*pi/3, (j+1)*pi/3
                x0, x1 = u0+.174*cos(q), u0+.174*cos(r)
                z0, z1 = v+.174*sin(q), v+.174*sin(r)
                face(['c6c8c2', 'd2d5d0', 'f4f6f1', 'f6f8f3'],
                     (x0, foot, z0), (x1, foot, z1), (x1, crown, z1), (x0, crown, z0))
            face('e1e5df', *((u0+.174*cos(j*pi/3), crown, v+.174*sin(j*pi/3)) for j in range(6)))
            if i%3!=2:
                h = 5.09+2.12*sin((i-i%3+1)*.35)
                z = v+2.42
                x1 = rx(z)+k*.266
                face('e6ece9', (u0, y(v)+h, v), (x1, y(z)+h, z),
                     (x1, y(z)+h+.174, z), (u0, y(v)+h+.174, v))


west()
arcade()
forecourt()
stairs()
bridge()

# Form an editable Blender mesh and bake Blender's loop order and colour
# splits. Use RGB swatches verbatim so the pre-existing glow rows stay exact.
mesh = bpy.data.meshes.new('Taebaek bridge and galleries')
mesh.from_pydata(vertices, [], polygons)
if mesh.validate(verbose=True):
    raise RuntimeError('Invalid portal geometry')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name, mesh))
style = mesh.attributes.new('finish', type='INT', domain='FACE')
for i, (bucket, _) in enumerate(finishes):
    style.data[i].value = bucket
rgb = mesh.color_attributes.new(name='surface', type='BYTE_COLOR', domain='CORNER')
for poly, (_, palette) in zip(mesh.polygons, finishes):
    for i, tone in zip(poly.loop_indices, palette):
        rgb.data[i].color_srgb = [v/255 for v in bytes.fromhex(tone)] + [1]
style = mesh.attributes['finish']
mesh.calc_loop_triangles()
output = []
for t in mesh.loop_triangles:
    if t.area < 1e-6:
        raise RuntimeError(f'Degenerate face {t.polygon_index}')
    pts = []
    for i, j in zip(t.vertices, t.loops):
        x, y, z = mesh.vertices[i].co
        c = bytes(round(255*v) for v in rgb.data[j].color_srgb[:3]).hex()
        pts.append([round(x, 4), round(z, 4), round(-y, 4), '#'+c])
    output.append([style.data[t.polygon_index].value, *pts, t.polygon_index in close])
Path(sys.argv[sys.argv.index('--')+1]).write_text(
    json.dumps(dict(triangles=output, walls=walls, plat=floors, screens=screens), separators=(',', ':')))
