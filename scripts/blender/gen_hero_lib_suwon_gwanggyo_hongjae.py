"""Gwanggyo Hongjae Library, Suwon. Metres, +X east, Blender -Y south, ry 0.

Four sided block on a slope that falls to the east. The roof follows the
satellite picture: dark seamed deck, trapezoid skylight over the atrium, sunk
lawn, three brown roof houses, cooling plant and a strip of small rooflights.
The east wall is pale and nearly blank above a round white terrace with a tree
opening. Window rhythm, storeys and lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/lib-suwon-gwanggyo-hongjae.glb'
# True plan of the tall volume: mapped west side, roof size from the picture.
PLAN = [(-13.4, 29.1), (-33, -7.2), (11.8, -20.4), (19.2, 6.9)]
BASE, STREET, FLOOR, TOP, PARAPET = -6.0, 2.5, 6.4, 18.4, 19.5
PANEL = ['d8d6cd', 'cfccc2', 'e0ded6', 'c6c3b8']
SPINE = ['a4714f', '8f8a7c', 'b69a72', '6f7a78', 'c4b89c']
GLASS = ['5e7c88', '6d8a94', '506c78', '7a959c']


def walls(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def inset(plan, d):
    e = walls(plan)
    out = []
    for i, p in enumerate(plan):
        a, b = e[i-1].out, e[i].out
        m = (a+b)/(1+a.dot(b))
        out.append((p[0]-m.x*d, p[1]-m.y*d))
    return out


def ground():
    rng = Random(4)
    plan = inset(PLAN, 1.2)
    solid(shell, 'a29d92', PLAN, BASE, .02)
    for i, wall in enumerate(walls(PLAN)):
        # Basement windows show where the ground drops away.
        if i in (2, 1, 3):
            n = round(wall.width/4)
            for k in range(n):
                wall.panel(glow if rng.random() < .3 else glass, '7f8f8d', (k+.15)*wall.width/n, .7*wall.width/n, -3.6, -.9, .03)
    for i, wall in enumerate(walls(plan)):
        n = round(wall.width/2.2)
        m = wall.width/n
        for k in range(n):
            on = rng.random() < .45
            wall.panel(glow if on else glass, 'b8aa8c' if on else rng.choice(GLASS), k*m, m, .3, FLOOR)
            wall.ledge(shell, '5a5f5e', k*m, .1, 0, FLOOR, .14)
        wall.panel(shell, '777a76', 0, wall.width, 0, .3)
        wall.panel(shell, '5a5f5e', 0, wall.width, 3.3, 3.45, .05)
    for wall in walls(inset(PLAN, .5)):
        n = max(2, round(wall.width/7))
        for k in range(1, n):
            x, y, _ = wall.at(k*wall.width/n, 0)
            shell.box('d8d6cd', x, y, .5, .5, 0, FLOOR)
    # Wooden soffit with recessed lights.
    wood = PLAN[::-1]
    shell.face('a47c55', [(*p, FLOOR) for p in wood])
    for wall in walls(inset(PLAN, .6)):
        for k in range(round(wall.width/3)):
            x, y, _ = wall.at(1.5+3*k, 0)
            glow.box('f0dfb8', x, y, .35, .35, FLOOR-.07, FLOOR-.01)


def spines(wall, lo, hi, rng):
    """Tall narrow windows set like books, in reveals 0.45 m deep."""
    x, w = 0, wall.width
    while x < w-.01:
        pier = min(w-x, rng.choice([.5, .8, 1.2, 1.7]))
        wall.panel(shell, rng.choice(PANEL), x, pier, lo, hi)
        x += pier
        bay = rng.choice([.9, .9, 1.3, 1.9])
        if x+bay > w-.6:
            if x < w:
                wall.panel(shell, rng.choice(PANEL), x, w-x, lo, hi)
            break
        a, b = lo+rng.choice([.35, .35, 1.1]), hi-rng.choice([.35, .35, .9])
        on = rng.random() < .3
        c = rng.choice(PANEL)
        wall.panel(shell, c, x, bay, lo, a)
        wall.panel(shell, c, x, bay, b, hi)
        wall.panel(glow if on else glass, 'aca48d' if on else rng.choice(GLASS), x, bay, a, b, -.45)
        p = [wall.at(u, 0, d)[:2] for u, d in ((x, 0), (x, -.45), (x+bay, -.45), (x+bay, 0))]
        color = rng.choice(SPINE)
        shell.face(color, [(*p[0], a), (*p[1], a), (*p[1], b), (*p[0], b)])
        shell.face(color, [(*p[2], a), (*p[3], a), (*p[3], b), (*p[2], b)])
        shell.face('b3aea1', [(*p[0], a), (*p[3], a), (*p[2], a), (*p[1], a)])
        shell.face('8f8a7f', [(*p[1], b), (*p[2], b), (*p[3], b), (*p[0], b)])
        if bay > 1.5:
            wall.panel(shell, '4f5656', x+bay/2-.03, .06, a, b, -.4)
        wall.panel(shell, '4f5656', x, bay, (a+b)/2, (a+b)/2+.07, -.4)
        x += bay


def volume():
    rng = Random(12)
    levels = [FLOOR, 10.4, 14.4, TOP]
    for i, wall in enumerate(walls(PLAN)):
        if i == 2:
            east(wall)
        else:
            for lo, hi in zip(levels, levels[1:]):
                spines(wall, lo, hi, rng)
                wall.panel(shell, '9a968b', 0, wall.width, lo-.02, lo+.12, .03)
        wall.panel(shell, 'e2e0d8', 0, wall.width, TOP, PARAPET)
        wall.ledge(shell, 'b9b6ac', 0, wall.width, PARAPET-.15, PARAPET, .12)
    inner = inset(PLAN, .5)
    for i in range(4):
        a, b, c, d = PLAN[i], PLAN[(i+1) % 4], inner[(i+1) % 4], inner[i]
        shell.face('d3d1c8', [(*p, PARAPET) for p in (a, b, c, d)])
        shell.face('aaa79d', [(*p, z) for p, z in ((d, PARAPET), (c, PARAPET), (c, TOP), (d, TOP))])
    shell.face('4e4c50', [(*p, TOP) for p in inner])


def east(wall):
    """Pale blank wall with panel joints, one tall glazed slot at its south end."""
    w = wall.width
    a, b = 2.2, 6.4
    wall.panel(shell, 'd6d1c6', 0, a, FLOOR, TOP)
    wall.panel(shell, 'd6d1c6', a, b-a, 17.2, TOP)
    wall.panel(shell, 'd0cbc0', b, w-b, FLOOR, TOP)
    for x, y in ((a, 0), (b, 1)):
        p, q = wall.at(x, 0)[:2], wall.at(x, 0, -.6)[:2]
        if y:
            p, q = q, p
        shell.face('b9b3a6', [(*p, FLOOR), (*q, FLOOR), (*q, 17.2), (*p, 17.2)])
    for k in range(9):
        lo = FLOOR+k*1.2
        for j in range(3):
            wall.panel(glow if (k, j) in ((1, 0), (4, 2), (5, 2)) else glass, GLASS[(k+j) % 4], a+1.4*j, 1.4, lo, lo+1.2, -.6)
        wall.panel(shell, '5a5f5e', a, b-a, lo, lo+.07, -.55)
    for x in (a+1.37, a+2.77):
        wall.panel(shell, '5a5f5e', x, .07, FLOOR, 17.2, -.55)
    for h in (9.4, 12.4, 15.4):
        wall.panel(shell, 'a9a497', b, w-b, h, h+.05, .012)
    for k in range(1, 6):
        wall.panel(shell, 'a9a497', b+k*(w-b)/6, .05, FLOOR, TOP, .012)


def raised(color, top, plan, h, cap):
    """Low roof house with a light coping."""
    solid(shell, color, plan, TOP, TOP+h)
    for wall in walls(plan):
        wall.ledge(shell, cap, 0, wall.width, TOP+h-.18, TOP+h+.12, .15)
    shell.face(top, [(*p, TOP+h+.02) for p in inset(plan, .25)])


def roof():
    # Seams of the dark deck run parallel to the south wall.
    s = walls(PLAN)[1]
    for k, w in ((2.6, 41), (5.4, 41), (8.2, 40), (11, 39)):
        p = [s.at(x, 0, -y)[:2] for x, y in ((3, k), (3+w, k), (3+w, k+.12), (3, k+.12))]
        shell.face('77747a', [(*q, TOP+.03) for q in p])
    for k in range(22):
        p = [s.at(x, 0, -y)[:2] for x, y in ((3+k, 1.1), (3.75+k, 1.1), (3.75+k, 1.9), (3+k, 1.9))]
        solid(shell, '8f8d92', p, TOP, TOP+.16)
        glass.face('9aa3a8', [(*q, TOP+.17) for q in p])
    # Atrium skylight: a glazed trapezoid that rises towards the roof houses.
    sky = [(-9.1, 13), (-16.2, 1.7), (3.3, -4.3), (4.4, 4)]
    high = [TOP+2.2, TOP+1.1, TOP+1.1, TOP+2.2]
    for i in range(4):
        j = (i+1) % 4
        shell.face('8d9194', [(*sky[i], TOP), (*sky[j], TOP), (*sky[j], high[j]), (*sky[i], high[i])])
    n, m = 13, 8
    at = lambda u, v: [(sky[1][k]*(1-u)+sky[2][k]*u)*(1-v)+(sky[0][k]*(1-u)+sky[3][k]*u)*v for k in (0, 1)]+[TOP+1.1+1.1*v]
    rng = Random(8)
    for i in range(n):
        for j in range(m):
            q = [at(u, v) for u, v in ((i/n, j/m), ((i+.9)/n, j/m), ((i+.9)/n, (j+.92)/m), (i/n, (j+.92)/m))]
            shell.face('cdd2d2', [at(u, v) for u, v in ((i/n, j/m), ((i+1)/n, j/m), ((i+1)/n, (j+1)/m), (i/n, (j+1)/m))])
            (glow if rng.random() < .3 else glass).face(rng.choice(['8ca3ad', '7f98a3', '99aeb6', '86a0a8']), [(x, y, z+.05) for x, y, z in q])
    # Sunk lawn beside the street.
    lawn = [(-15.6, 19.8), (-22.4, 10.8), (-15.7, 5.4), (-9.4, 14.6)]
    solid(shell, 'b4b0a4', lawn, TOP, TOP+.35)
    shell.face('6f7f45', [(*p, TOP+.37) for p in inset(lawn, .3)])
    raised('b3a18a', '97836d', [(-8.4, 23.6), (-11.9, 17.2), (2.2, 7.3), (7, 14.6)], 2.9, 'c6bbaa')
    raised('a99a86', '8f7d69', [(7.4, 14.2), (3.6, 7.5), (7, 5.8), (11.2, 12)], 1.7, 'c6bbaa')
    raised('b3a18a', '97836d', [(-26.6, 2.9), (-29.6, -2.6), (-21.6, -4.9), (-19.6, 1)], 2.6, 'c6bbaa')
    door = Bay((-21.6, -4.9), (-19.6, 1))
    door.panel(shell, '5a5f5e', 2.5, 1.1, TOP+.05, TOP+2.1, .03)
    # Cooling plant and ducts in the north corners.
    for x, y in ((11.2, 7.2), (12.6, 4.6), (9.4, 4.4)):
        shell.box('c9cdcc', x, y, 1.9, 1.9, TOP+.25, TOP+2)
        shell.box('4c5254', x, y, 1.3, 1.3, TOP+2, TOP+2.12)
        shell.box('7a8082', x, y, 1.6, 1.6, TOP, TOP+.25)
    for x, y in ((-13, 25.8), (-14.6, 22.8), (-11.6, 23.4)):
        shell.box('c3c8c8', x, y, 1.6, 1.1, TOP, TOP+1.5)
        shell.box('676e70', x, y, 1.1, .7, TOP+1.5, TOP+1.6)
    shell.box('aeb4b4', -10.4, 25.6, 3.6, .5, TOP+.3, TOP+.8)


def terrace():
    """Round white deck at the foot of the east wall, open around a tree."""
    cx, cy, r, n = 18, -6.6, 7.3, 28
    ring = [(cx+r*cos(k*2*pi/n), cy+r*sin(k*2*pi/n)) for k in range(n)]
    hole = [(cx-1.6+1.7*cos(k*2*pi/n), cy-1.2+1.7*sin(k*2*pi/n)) for k in range(n)]
    for k in range(n):
        j = (k+1) % n
        shell.face('efeee9', [(*p, .5) for p in (ring[k], ring[j], hole[j], hole[k])])
        shell.face('c9c7bf', [(*ring[k], -5), (*ring[j], -5), (*ring[j], .5), (*ring[k], .5)])
        shell.face('b8b4a8', [(*hole[j], 0), (*hole[k], 0), (*hole[k], .5), (*hole[j], .5)])
        if cos(k*2*pi/n) > -.45:
            q = [(cx+(r-.15)*cos(t*2*pi/n), cy+(r-.15)*sin(t*2*pi/n)) for t in (k, k+1)]
            shell.face('7d8482', [(*q[0], 1.52), (*q[1], 1.52), (*q[1], 1.6), (*q[0], 1.6)])
            shell.face('7d8482', [(*q[1], 1.52), (*q[0], 1.52), (*q[0], 1.6), (*q[1], 1.6)])
            shell.box('7d8482', *q[0], .06, .06, .5, 1.55)
    shell.face('6b5a44', [(*p, .05) for p in hole])


def entrance():
    """Door on the street side, where the ground is one storey higher."""
    wall = walls(PLAN)[0]
    c, z = 21, STREET
    wall.ledge(shell, 'eceae3', c-6, 12, 5.7, 6.1, 3)
    wall.ledge(shell, 'b1ada2', c-6.5, 13, BASE, z, 4)
    for x in (c-4, c, c+4):
        q = wall.at(x, 0, 1.5)
        glow.box('f0dfb8', q[0], q[1], .5, .5, 5.62, 5.72)
    for x in (c-5.6, c+5.6):
        q = wall.at(x, 0, 2.7)
        shell.box('c9c6bc', q[0], q[1], .3, .3, z, 5.7)
    wall.panel(glow, 'c4b48f', c-3, 6, z+.05, 5.5, -1.1)
    for k in range(5):
        wall.ledge(shell, '4f5656', c-3+1.5*k-.05, .1, z, 5.6, .02)
        if k % 2:
            for x in (-.2, .2):
                wall.ledge(shell, 'cfc9b6', c-3+1.5*k+x, .05, z+.9, z+1.8, .06)
    wall.ledge(shell, '4f5656', c-3, 6, z+2.4, z+2.5, .04)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Finish('Pale panels, timber and frames', .72, .03)
    glass = Finish('Reading room glazing', .24, .28)
    glow = Finish('Reading room glow', .32, .1, (.56, .46, .31))
    ground()
    volume()
    entrance()
    terrace()
    roof()
    for finish in (shell, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
