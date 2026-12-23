"""Gwanggyo Hongjae Library, Suwon. Metres, +X east, Blender -Y south, ry 0.

Four sided plan from the map on a slope that falls to the east. A glazed
reading level sits under a pale panel volume with book spine windows, a corner
terrace and a wooden soffit. Facade, storeys and lights are estimates.
"""
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/lib-suwon-gwanggyo-hongjae.glb'
PLAN = [(-13.4, 29.1), (-33, -7.2), (18.3, -22.4), (26.5, 3.9)]
BASE, FLOOR, TOP, PARAPET = -6.0, 4.5, 18.4, 19.6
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
    plan = inset(PLAN, 1.8)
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
        wall.panel(shell, '5a5f5e', 0, wall.width, 3.1, 3.2, .05)
    for wall in walls(inset(PLAN, .7)):
        n = max(2, round(wall.width/7))
        for k in range(1, n):
            x, y, _ = wall.at(k*wall.width/n, 0)
            shell.box('d8d6cd', x, y, .5, .5, 0, FLOOR)
    # Wooden soffit with recessed lights.
    wood = PLAN[::-1]
    shell.face('a47c55', [(*p, FLOOR) for p in wood])
    for wall in walls(inset(PLAN, 1.2)):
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
    levels = [FLOOR, 9.1, 13.7, TOP]
    for i, wall in enumerate(walls(PLAN)):
        for lo, hi in zip(levels, levels[1:]):
            if i == 1 and lo == levels[1]:
                # Long reading room window toward the valley.
                spine = Bay(wall.at(0, 0)[:2], wall.at(12, 0)[:2])
                spines(spine, lo, hi, rng)
                rest = Bay(wall.at(40, 0)[:2], wall.at(wall.width, 0)[:2])
                spines(rest, lo, hi, rng)
                for k in range(14):
                    on = k % 5 in (1, 2)
                    wall.panel(glow if on else glass, 'b1a68b' if on else GLASS[k % 4], 12+2*k, 2, lo+.4, hi-.4, .25)
                    wall.ledge(shell, '596060', 12+2*k, .1, lo+.4, hi-.4, .42)
                wall.ledge(shell, 'eceae3', 11.6, 28.8, lo, lo+.4, .8)
                wall.ledge(shell, 'eceae3', 11.6, 28.8, hi-.4, hi, .8)
                for x in (11.6, 40):
                    wall.ledge(shell, 'eceae3', x, .4, lo+.4, hi-.4, .8)
            else:
                spines(wall, lo, hi, rng)
            wall.panel(shell, '9a968b', 0, wall.width, lo-.02, lo+.12, .03)
        wall.panel(shell, 'e2e0d8', 0, wall.width, TOP, PARAPET)
        wall.ledge(shell, 'b9b6ac', 0, wall.width, PARAPET-.15, PARAPET, .12)
    inner = inset(PLAN, .4)
    for i in range(4):
        a, b, c, d = PLAN[i], PLAN[(i+1) % 4], inner[(i+1) % 4], inner[i]
        shell.face('d3d1c8', [(*p, PARAPET) for p in (a, b, c, d)])
        shell.face('aaa79d', [(*p, z) for p, z in ((d, PARAPET), (c, PARAPET), (c, TOP), (d, TOP))])
    shell.face('9b9a92', [(*p, TOP) for p in inner])


def roof():
    # Rooftop garden, stair house, solar array and plant.
    solid(shell, 'cbc8be', [(-14, 12), (-14, 4), (-3, 4), (-3, 12)], TOP, 21.9)
    glass.box('66828c', -8.5, 3.95, 8, .1, TOP+.2, TOP+2.8)
    solid(shell, 'b69468', [(-24, -1), (-24, -7), (-8, -11.5), (-8, -1)], TOP, TOP+.12)
    for x, y, w, d in ((-20, 4, 7, 5), (-10, 18, 7, 7), (-3, -12, 8, 4)):
        shell.box('b8b3a6', x, y, w, d, TOP, TOP+.5)
        shell.box('687a4f', x, y, w-.5, d-.5, TOP+.5, TOP+.85)
    for k in range(4):
        for j in range(3):
            x, y = 4+k*4.2, -11+j*4.6+k*.6
            p = [(x, y), (x+3.6, y), (x+3.6, y+2.4), (x, y+2.4)]
            z = [TOP+.5, TOP+.5, TOP+1.5, TOP+1.5]
            glass.face('2c3e50', [(*q, h) for q, h in zip(p, z)])
            shell.face('8b9090', [(*q, h) for q, h in zip(p, z)][::-1])
    shell.box('9ba1a0', 6, 6.5, 6, 4, TOP, TOP+1.9)
    shell.box('596062', 6, 6.5, 4.8, 3, TOP+1.9, TOP+2.02)


def entrance():
    """South door where the street level meets the ground floor."""
    wall = Bay(PLAN[1], PLAN[2])
    c = 27
    wall.ledge(shell, 'eceae3', c-7, 14, 3.9, 4.4, 3.4)
    p = [wall.at(x, 0, y)[:2] for x, y in ((c-6.8, .1), (c+6.8, .1), (c+6.8, 3.2), (c-6.8, 3.2))]
    shell.face('a47c55', [(*q, 3.88) for q in p])
    for x in (c-4.5, c, c+4.5):
        q = wall.at(x, 0, 1.7)
        glow.box('f0dfb8', q[0], q[1], 1.2, .3, 3.76, 3.84)
    for x in (c-6.6, c+6.3):
        wall.panel(shell, 'd8d6cd', x, .3, BASE, 3.9, 3.2)
        q = wall.at(x+.15, 0, 3)
        shell.box('d8d6cd', q[0], q[1], .3, .3, BASE, 3.9)
    door = Bay(wall.at(c-3, 0, -1.6)[:2], wall.at(c+3, 0, -1.6)[:2])
    door.panel(glow, 'c4b48f', 0, 6, .05, 3)
    for k in range(5):
        door.ledge(shell, '4f5656', 1.5*k-.05, .1, 0, 3.1, .1)
        if k % 2:
            for x in (-.2, .2):
                door.ledge(shell, 'cfc9b6', 1.5*k+x, .05, .9, 1.8, .14)
    solid(shell, 'b1ada2', [wall.at(x, 0, y)[:2] for x, y in ((c-7, 4.6), (c+7, 4.6), (c+7, 0), (c-7, 0))], BASE, .03)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = Finish('Pale panels, timber and frames', .72, .03)
    glass = Finish('Reading room glazing', .24, .28)
    glow = Finish('Reading room glow', .32, .1, (.56, .46, .31))
    ground()
    volume()
    entrance()
    roof()
    for finish in (shell, glass, glow):
        finish.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
