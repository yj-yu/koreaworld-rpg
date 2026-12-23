"""C shaped office block on a shopping podium beside Pangyo station.

Run node scripts/regional-landmarks/build-bespoke.mjs pangyo-agit
Metres, +X east, Blender -Y south. The outline comes from map data. The
valley that opens to the east, the roof with its curved solar field, plant
yards, planted beds and helipad follow the satellite picture. Storey datums,
panel rhythm, entrances and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_bundang_green_factory import export, round_column, shade
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/pangyo-agit.glb'
# The street falls about 20 m from south to north, so six podium storeys show
# on the north side and two on the south.
PITCH, STREET, DECK, ROOF, TOP = 4.54, -12.24, 15, 59.6, 63.4
BASE = STREET-3
WHITE, STONE = 'e3e5e3', 'aaa69d'
GLASS = ['55717f', '4a6675', '64808c', '587784', '6d8790']

PODIUM = [(-43.9, -54.9), (9.2, -54.7), (26.4, -54.6), (26.4, -40.6), (31.6, -40.6),
          (32.5, -33.9), (33.7, -11.9), (30.7, -12.4), (30.8, 15.8), (43.8, 21.4),
          (44.2, 47.3), (9.4, 47.6), (1.9, 54.8), (-44.1, 54.7)]
# One C shaped tower. Both wings meet on the west side of the valley.
TOWER = [(-44, -54.8), (26.4, -54.6), (26.4, -40.6), (31.6, -40.6), (33.2, -12), (19, -13.8),
         (-2, -11.3), (-18.3, -13), (-18.3, 3.3), (-1.3, 5), (23.5, 2.7), (30.8, 3.5),
         (30.8, 15.8), (43.8, 21.4), (44.2, 47.3), (-44.1, 47.3)]


def edges(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def band(bay, color, lo, hi, d):
    """Projecting belt: front, sill and soffit without the hidden faces."""
    w = bay.width
    bay.panel(trim, color, 0, w, lo, hi, d)
    trim.face(shade(color, .9), [bay.at(0, hi, d), bay.at(w, hi, d), bay.at(w, hi), bay.at(0, hi)])
    trim.face(shade(color, .5), [bay.at(0, lo), bay.at(w, lo), bay.at(w, lo, d), bay.at(0, lo, d)])


def wing(plan, seed):
    """Each bay is a one or a zero: a raised aluminium panel or clear glass."""
    rng = Random(seed)
    floors = 10
    step = (ROOF-DECK)/floors
    for bay in edges(plan):
        n = max(2, round(bay.width/4))
        w = bay.width/n
        for f in range(floors):
            z = DECK+f*step
            band(bay, WHITE, z, z+.75, .22)
            for i in range(n):
                c = rng.choice(GLASS)
                mat = glow if rng.random() < .17 else glass
                bay.panel(mat, [c]*2+[shade(c, .7)]*2, i*w, w, z+.75, z+step)
                one = rng.random() < .33
                pw = .95 if one else .13
                x = i*w+(w*.5-.47 if one and rng.random() < .5 else 0)
                x = min(x, bay.width-pw)
                d = .22 if one else .12
                c = WHITE if one else '5c6a72'
                bay.panel(trim, c, x, pw, z+.75, z+step, d)
                for u, lit in ((x, .72), (x+pw, .8)):
                    p, q = bay.at(u, 0, 0)[:2], bay.at(u, 0, d)[:2]
                    if not one:
                        break
                    if u > x:
                        p, q = q, p
                    trim.wall(p, q, z+.75, z+step, shade(c, lit), shade(c, lit))
        bay.ledge(trim, WHITE, 0, bay.width, ROOF, ROOF+1.3, .22)
        Bay(bay.at(bay.width, 0, -.35)[:2], bay.at(0, 0, -.35)[:2]).panel(trim, 'b9b6ab', 0, bay.width, ROOF, ROOF+1.3)
    trim.face('b7b2a4', [(*p, ROOF) for p in plan])


def podium():
    solid(trim, '7d7a74', PODIUM, BASE, STREET)
    for k, bay in enumerate(edges(PODIUM)):
        n = max(1, round(bay.width/7.4))
        w = bay.width/n
        # Storeys that stay below the hillside on the south need no windows.
        first = 4 if k < 2 else 2 if k < 6 else 0
        bay.panel(trim, STONE, 0, bay.width, STREET, STREET+first*PITCH+.01)
        for f in range(first, 6):
            z = STREET+f*PITCH
            band(bay, STONE, z+PITCH-1.05, z+PITCH, .3)
            for i in range(n):
                lit = (i*5+f*3+k) % 7 < 4
                bay.panel(glow if lit else glass, ['6c7f85']*2+['485c65']*2,
                          i*w, w, z, z+PITCH-1.05)
                for t in (1, 2):
                    bay.panel(trim, 'b8bfc0', i*w+.5+(w-1)*t/3-.05, .1, z+.2, z+PITCH-1.05, .06)
        for i in range(n+1):
            x = min(max(i*w-.5, 0), bay.width-1)
            if bay.width > 2:
                bay.panel(trim, '9a968e', x, 1, STREET, DECK-1.05, .24)
        bay.ledge(trim, 'cfcfc9', 0, bay.width, DECK, DECK+.35, .3)
        bay.panel(glass, 'a5bcc0', 0, bay.width, DECK+.35, DECK+1.35, .05)
        Bay(bay.at(bay.width, 0)[:2], bay.at(0, 0)[:2]).panel(glass, '93abb0', 0, bay.width, DECK, DECK+1.35)
    trim.face('a49e92', [(*p, DECK) for p in PODIUM])


def entrance(a, b, mid, z, span):
    """Glazed two storey portal under a deep canopy with a lit soffit."""
    bay = Bay(a, b)
    x = mid-span/2
    bay.ledge(trim, WHITE, x-.8, .8, z, z+8.6, 1.2)
    bay.ledge(trim, WHITE, x+span, .8, z, z+8.6, 1.2)
    bay.ledge(trim, WHITE, x-.8, span+1.6, z+8, z+8.9, 5.5)
    bay.panel(glow, 'f4ead2', x, span, z+8.1, z+8.4, 5.53)
    n = round(span/1.5)
    for i in range(n):
        u = x+i*span/n
        bay.panel(glow, ['7d8d8f']*2+['55676e']*2, u, span/n, z+.03, z+3.1, .5)
        bay.panel(glow, ['73868a']*2+['4d6068']*2, u, span/n, z+3.3, z+8, .5)
        bay.panel(trim, 'c7cccc', u-.04, .08, z, z+8, .56)
        bay.panel(trim, 'dfe2e0', u+span/n-.25, .06, z+.9, z+1.7, .6)
    bay.panel(trim, '4b565c', x, span, z+3.1, z+3.3, .55)
    for u in (x-.2, x+span+.2):
        cx, cy, _ = bay.at(u, 0, 5)
        round_column(trim, 'c6cac8', cx, cy, .22, z, z+8, 8)


def garden():
    """The outdoor terrace between the wings, over the glazed atrium."""
    trim.face('a49e92', [(*p, DECK+.03) for p in ((-44.1, 47.2), (9.6, 47.2), (1.9, 54.8), (-44.1, 54.7))])
    for i in range(9):
        x = -15.6+i*5
        for j in range(3):
            solid(glass, '39474d', rect(x, -8.6+j*4.4, 4.5, 3.9), DECK, DECK+.25)
    for i in range(6):
        solid(trim, 'c9c3b6', rect(-13+i*7.6, 1.2, 6, 1.8), DECK, DECK+.55)
        solid(trim, '5f7a4c', rect(-13+i*7.6, 1.2, 5.5, 1.3), DECK+.55, DECK+.95)


def seen(px, py):
    """Roof picture position to the plan, with the lean of a 60 m tower taken out."""
    return (px-600)/7.06-2, 16-(py-600)/7.06


def patch(color, x0, y0, x1, y1, lo, hi, top=None):
    (a, b), (c, d) = seen(x0, y0), seen(x1, y1)
    plan = rect((a+c)/2, (b+d)/2, abs(c-a), abs(d-b))
    for bay in edges(plan):
        bay.panel(trim, color, 0, bay.width, lo, hi)
    trim.face(top or color, [(*p, hi) for p in plan])
    return plan


SOLAR = [(485, 458, 527, 483), (535, 456, 628, 483), (636, 458, 685, 484), (425, 494, 545, 536),
         (576, 494, 598, 536), (628, 494, 642, 536), (676, 494, 733, 536), (742, 494, 812, 536),
         (366, 546, 405, 574), (422, 546, 545, 574), (576, 546, 598, 574), (628, 546, 642, 574),
         (676, 546, 828, 574), (340, 594, 418, 636), (327, 644, 472, 689), (332, 695, 470, 738),
         (340, 744, 470, 788), (370, 794, 470, 836)]


def roofs():
    z = ROOF
    # Curved field with solar tables, set off from the pale outer roof by a kerb.
    arc = [(835, 525), (795, 500), (740, 474), (685, 454), (630, 442), (570, 438), (510, 446), (455, 465),
           (408, 494), (372, 530), (345, 575), (328, 630), (323, 690), (332, 745), (356, 800), (395, 858), (430, 905)]
    pts = [seen(*p) for p in arc]
    field = pts+[seen(485, 905), seen(485, 585), seen(835, 585)]
    trim.face('cfcfc8', [(*p, z+.25) for p in field])
    for p, q in zip(pts, pts[1:]):
        Bay(q, p).panel(trim, 'a8a59b', 0, Bay(q, p).width, z, z+.7)
        Bay(p, q).panel(trim, '6f6d67', 0, Bay(p, q).width, z+.2, z+.7)
        Bay(q, p).ledge(trim, 'dedcd4', 0, Bay(q, p).width, z+.6, z+.75, .25)
    for x0, y0, x1, y1 in SOLAR:
        rows = max(1, round((y1-y0)/14))
        h = (y1-y0)/rows
        for r in range(rows):
            (a, b), (c, d) = seen(x0, y0+r*h+1), seen(x1, y0+(r+1)*h-1.5)
            glass.face('27313d', [(a, d, z+.6), (c, d, z+.6), (c, b, z+1.15), (a, b, z+1.15)])
            trim.face('9aa0a0', [(c, b, z+.25), (a, b, z+.25), (a, b, z+1.15), (c, b, z+1.15)])
            n = max(1, round((c-a)/4))
            for i in range(1, n):
                x = a+i*(c-a)/n
                trim.face('8c969d', [(x-.04, d, z+.62), (x+.04, d, z+.62), (x+.04, b, z+1.17), (x-.04, b, z+1.17)])
    # Plant yards on both sides of the valley.
    for x0, y0, x1, y1 in ((420, 592, 826, 674), (487, 812, 826, 888)):
        trim.face('6f7270', [(*p, z+.1) for p in rect(*[(m+n)/2 for m, n in zip(seen(x0, y0), seen(x1, y1))], (x1-x0)/7.06, (y1-y0)/7.06)])
        patch('b9bab3', x0, y0, x1, y0+3, z, z+2.2)
    tan, pale, grey = 'b9a78a', 'c8ccca', '8d9596'
    for x in (498, 518, 538, 560, 596, 654, 792, 817):
        patch(tan, x-7, 628, x+7, 672, z+.1, z+1.9)
        patch(pale, x-5, 600, x+5, 628, z+.6, z+1.4)
    patch(pale, 440, 598, 545, 607, z+.6, z+1.5)
    patch(pale, 432, 604, 478, 624, z+.1, z+1.3)
    for k in range(3):
        patch(grey, 700+28*k, 626, 726+28*k, 672, z+.1, z+2.3, '5d666a')
        patch(grey, 622+21*k, 828, 641+21*k, 866, z+.1, z+2.3, '5d666a')
    for x0, y0, x1, y1, c in ((550, 826, 566, 884, tan), (574, 826, 590, 884, tan), (490, 816, 512, 880, pale), (518, 816, 530, 868, pale),
                              (600, 868, 690, 880, pale), (705, 830, 742, 884, pale), (752, 820, 820, 832, grey), (752, 850, 820, 862, grey)):
        patch(c, x0, y0, x1, y1, z+.1, z+1.7)
    # Units and louvres on the north east annex.
    for x, y in ((858, 400), (880, 392), (896, 410), (862, 430), (886, 440), (870, 460), (896, 462)):
        patch(pale, x-8, y-8, x+8, y+8, z, z+1.6, 'aab0ae')
    for k in range(8):
        patch('6c7374', 850, 490+11*k, 902-3*max(0, k-3), 496+11*k, z, z+1.5)
    # Planted beds and the helipad on the south wing.
    for b in ((313, 940, 412, 1068), (616, 917, 787, 1068)):
        patch('b5b0a4', *b, z, z+.45, '7c6640')
    patch('e4e4df', 440, 916, 608, 1069, z, z+.6, 'e6e6e1')
    patch('a9b3b6', 445, 921, 603, 1064, z+.6, z+.66, 'aeb8bb')
    cx, cy = seen(523, 993)
    for i in range(28):
        a, b = (2*pi*k/28 for k in (i, i+1))
        trim.face('f2f2ee', [(cx+r*cos(t), cy+r*sin(t), z+.69) for r, t in ((3.5, a), (4, a), (4, b), (3.5, b))])
    for x, w, d in ((-1.1, .5, 4), (1.1, .5, 4), (0, 2, .5)):
        trim.face('f2f2ee', [(*p, z+.69) for p in rect(cx+x, cy, w, d)])
    patch('c9c9c2', 650, 948, 675, 975, z, TOP)
    patch('b9bab3', 472, 850, 477, 912, z, z+2.4)
    patch('b9bab3', 455, 893, 497, 897, z, z+2.4)


def build():
    global glass, trim, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Low-e office glazing', .26, .24)
    trim = Finish('Aluminium panels and stone', .56, .16)
    glow = Finish('Office and shop glow', .32, .1, (.72, .64, .46))
    podium()
    wing(TOWER, 61)
    garden()
    roofs()
    entrance((1.9, 54.8), (-44.1, 54.7), 16, STREET, 15)
    entrance((-43.9, -54.9), (9.2, -54.7), 34, STREET+4*PITCH, 15)
    entrance((30.7, -12.4), (30.8, 15.8), 9, STREET+3*PITCH, 13)
    export(GLB, (glass, trim, glow))


if __name__ == '__main__':
    build()
