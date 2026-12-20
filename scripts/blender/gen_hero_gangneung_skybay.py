"""Skybay Hotel Gyeongpo. Local +X heads southeast, Blender +Y faces the sea.

Run node scripts/regional-landmarks/build-modern.mjs gangneung-skybay.
The hotel floor guide shows a continuous base, the open wind channel on
floors 4 through 19, then the bridge with the pools and two end lounges.
Bay counts, floor datums, projecting screens and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_jeju_dream_tower import Surface, Bay, bays, rect, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gangneung-skybay.glb'
BASE, PODIUM, BRIDGE, POOL, ROOF = -1.3, 16.4, 70, 82, 91.64
ICE, CHALK, INK = 'ecebe4', 'c7cbd0', '31404b'


class Finish(Surface):
    """Bake shade at the back of recesses and below projecting decks."""
    def face(self, color, points):
        if isinstance(color, str):
            return super().face(color, points)
        assert len(points) == len(color)
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, len(self.vertices))))
        self.colors.extend(bytes.fromhex(c) for c in color)

    def wall(self, a, b, lo, hi, base, top):
        self.face([base, base, top, top], [(*a, lo), (*b, lo), (*b, hi), (*a, hi)])

    def box(self, color, x, y, w, d, lo, hi):
        solid(self, color, rect(x, y, w, d), lo, hi, bottom=True)


def half_plan(side, inner, shoulder, radius, n=10):
    """Counterclockwise D plan. All floors use the same arc stations."""
    arc = [(shoulder + radius*sin(i*pi/n), -radius*cos(i*pi/n)) for i in range(n+1)]
    line = [(inner, -radius)] + arc + [(inner, radius)]
    return line if side == 1 else [(-x, y) for x, y in reversed(line)]


def stadium(shoulder, radius):
    return [p for side in (1, -1) for p in half_plan(side, 0, shoulder, radius)[1:-1]]


def skin(mat, lower, upper, lo, hi, base, top, closed=True):
    """Join successive rings. Equal heights form a terrace or a soffit."""
    for i in range(0 if closed else 1, len(lower)):
        if lo == hi and lower[i-1][0] == lower[i][0] == upper[i-1][0] == upper[i][0]:
            continue  # The straight inboard end has no horizontal overhang.
        mat.face([base, base, top, top], [(*lower[i-1], lo), (*lower[i], lo),
                                          (*upper[i], hi), (*upper[i-1], hi)])


def profile(plan, section):
    for (lo, r0, low, high), (hi, r1, *_) in zip(section, section[1:]):
        skin(stone, plan(r0), plan(r1), lo, hi, low, high)


def guestrooms(side):
    # 16 full storeys between the podium and the pool support structure.
    # Each white ribbon projects out from the window line by 1.58 m.
    inside = half_plan(side, 10.6, 37.4, 9.02)
    outside = half_plan(side, 10.6, 37.4, 10.6)
    glass_tints = ['63879a', '4b6470', '527480', '678d9b', '7799a3']
    rng = Random(503+side)
    inner, outer = bays(inside), bays(outside)
    step = (BRIDGE-PODIUM) / 16
    for level in range(16):
        h = PODIUM + level*step
        # The soffit is darkest at the window line. The capping rail follows
        # the full convex end, including the corner rooms.
        skin(stone, inside, outside, h, h, '777e85', 'c6c7c4', False)
        skin(stone, outside, outside, h, h+.57, 'dadbd8', ICE, False)
        skin(stone, outside, inside, h+.57, h+.57, 'bec0bf', '77716c', False)
        for j, (window, deck) in enumerate(zip(inner[:-1], outer[:-1])):
            n = 7 if window.width > 20 else 1
            w = window.width / n
            deck.panel(glass, ['627685']*2+['b1c5c7']*2, 0, deck.width, h+.57, h+1.27)
            deck.panel(metal, '526170', 0, deck.width, h+1.27, h+1.361, .012)
            for bay in range(n):
                # A few closed blinds. Room lights are independent from
                # the continuous warm cove strips around the lobby.
                occupied = rng.random() < .23
                color = 'b2a698' if rng.random() < .14 else rng.choice(glass_tints)
                mat = glow if occupied else glass
                window.panel(mat, [color]*2+['394750']*2, w*bay, w, h+.57, h+step)
                window.panel(stone, CHALK, w*bay, .24, h+.57, h+step, .04)
                if n > 1:
                    deck.panel(stone, ICE, w*bay, .28, h+.57, h+step, .024)
                    if bay and (j == 0 or bay not in (3, 4)):
                        # Vertical privacy screens close the sides of the loggias.
                        p, q = window.at(bay*w, h+.57), deck.at(bay*w, h+.57)
                        stone.wall(p[:2], q[:2], h+.57, h+step, 'c1bcb6', '948e89')
                        stone.wall(q[:2], p[:2], h+.57, h+step, 'c1bcb6', '948e89')
    # The two walls flanking the gap are mostly solid in the beach view.
    outer[-1].panel(stone, ['c2c0ba']*2+['e6e5df']*2, 0, outer[-1].width, PODIUM, BRIDGE)
    face = inner[-1]
    for u in (2.5, 11.7, 16.3):
        face.panel(stone, 'a4a8aa', u, .12, PODIUM, BRIDGE, .02)
    for h in [PODIUM+level*step for level in range(16)]:
        face.panel(glass, INK, 11.9, .66, h+1, h+2.45, .05)
    # Fluted lift core and slotted vertical glazing face Gyeongpo Lake.
    x = 25 * side
    stone.box(ICE, x, -10.45, 9.8, 1.6, 8.3, BRIDGE)
    core = Bay((x-4.9, -11.25), (x+4.9, -11.25))
    u = 0 if side == 1 else 5.1
    core.panel(glass, '243747', u, 4.7, 9.1, BRIDGE-1, .03)
    for level in range(18):
        h = 9.8 + step*level
        core.panel(metal, '829299', u, 4.7, h, h+.12, .08)
    for i in range(3):
        core.panel(metal, '9faeb4', u+i*2.3, .12, 9, BRIDGE, .09)
    for i in range(6):
        core.ledge(stone, CHALK, 5.1-u + .82*i, .2, 10.1, BRIDGE-.3, .13)


def arrival():
    # Slim diagonal end returns frame the lake-facing curtain wall.
    plan = [(-57, 0), (-53, -9), (-47, -14), (47, -14), (53, -9), (57, 0),
            (54, 10), (45, 15), (16, 15), (11, 11), (-11, 11), (-16, 15),
            (-45, 15), (-54, 10)]
    solid(stone, '515358', plan, BASE, 1)
    solid(glass, '364f58', plan, 1, 7.1)
    solid(stone, 'e4ded1', plan, 7.1, 7.7)
    for face in bays(plan):
        count = round(face.width / 3.6)
        for i in range(count):
            w = face.width / count
            low = '907963' if i % 4 == 0 else '526764'
            face.panel(glass, [low]*2+['26343b']*2, i*w, w, 1.05, 7.05, .035)
            face.panel(metal, '97a9a4', w*i, .125, .99, 7.1, .08)
            if i % 4 == 0:
                face.panel(glow, 'c5a98b', w*i+.16, w-.23, 4.95, 5.28, .09)
        for h in (1, 3.84, 5.48, 6.9):
            face.panel(metal, '92a6ab', 0, face.width, h, h+.12, .12)
        face.panel(edge, 'e2ca9c', 0, face.width, 7.12, 7.25, .1)
    for side in (-1, 1):
        x = 19*side
        # Keep the forecourt under the entrance hood clear.
        stone.box(ICE, x, -16.5, 15, 5.2, 4.72, 5.26)
        metal.box('544239', x, -16.5, 14.6, 4.9, 4.61, 4.75)
        for k in (-1, 0, 1):
            edge.box('efcd91', x, -16.5+1.4*k, 13.7, .12, 4.57, 4.65)
        for j in (-1, 1):
            stone.box('cec4ac', x+5.85*j, -14.44, .8, 1, BASE, 4.62)
            metal.box(INK, x+5.85*j, -14.44, .88, 1.08, BASE, .9)
        metal.box('39434a', x, -14.27, 6.36, .56, BASE, 4.64)
        for j in range(4):
            dx = x+(j-1.5)*1.51
            glass.box('577880', dx, -14.57, 1.43, .12, .12, 3.23)
            edge.box('c9b28b', dx, -14.57, 1.43, .12, 3.39, 3.6)
            metal.box('caa76f', dx+.55, -14.67, .075, .13, .85, 1.79)
    # The two low guest levels cross the gap. The lower lobby remains
    # continuous below the raised wooden terrace.
    low = stadium(38, 10.1)
    solid(glass, '3b525c', low, 7.7, PODIUM)
    for face in bays(low):
        n = max(1, round(face.width/3.8))
        for i in range(n):
            face.panel(stone, CHALK, face.width*i/n, .32, 7.7, PODIUM, .08)
        for h in (7.72, 11.66, 15.83):
            face.panel(stone, ICE, 0, face.width, h, h+.51, .15)
            if h < 15:
                face.panel(metal, INK, 0, face.width, h+1.19, h+1.27, .16)
    stone.box('946b51', 0, 0, 21.2, 20.2, PODIUM, PODIUM+.13)
    for side in (-1, 1):
        metal.box(INK, 0, 10*side, 21.2, .1, PODIUM+1.18, PODIUM+1.27)
        for x in range(-10, 11, 2):
            metal.box('969da1', x, 10*side, .085, .085, PODIUM+.13, PODIUM+1.18)


def crown():
    # Swept stepped edge of the sky deck, and recessed horizontal glazing
    # wrapping both ends. The underside spans only the two upper towers.
    full = lambda r: stadium(40, r)
    stone.face('9ca2a5', [(*p, BRIDGE) for p in reversed(full(10.8))])
    profile(full, [(70, 10.8, '9ea2a4', 'c1c4c4'), (70.4, 11.9, 'c1c4c4', ICE),
                   (71.2, 12.36, CHALK, ICE), (73.5, 12.36, CHALK, '727a83'), (73.62, 11.8)])
    for face in bays(full(11.8)):
        face.panel(glass, ['738c98']*2+['394950']*2, 0, face.width, 73.62, 77.3)
        count = max(1, round(face.width / 2.44))
        for j in range(count):
            face.panel(stone, CHALK, j*face.width/count, .17, 73.62, 77.3, .02)
        if face.width > 50:
            for offset in (13, 61):
                face.panel(stone, ICE, offset, 6, 73.62, 77.3, .08)
        face.panel(edge, 'e4c599', 0, face.width, 73.67, 73.82, .07)
    profile(full, [(77.3, 11.8, '9d9d98', CHALK), (77.7, 13, CHALK, ICE),
                   (78.6, 13.48, 'c4c7c7', ICE), (81.8, 13.48, ICE, ICE), (POOL, 13.3)])
    stone.face('c6b194', [(*p, POOL) for p in full(13.3)])
    for side in (-1, 1):
        def lounge(radius):
            return half_plan(side, 14, 40, radius)
        for face in bays(lounge(12.16)):
            face.panel(glass, ['577a8a']*2+['273746']*2, 0, face.width, POOL, 89.18)
            n = max(1, round(face.width / 3.75))
            for i in range(n):
                w = face.width/n
                face.panel(stone, ICE, i*w, .32, POOL, 89.18, .12)
                face.panel(metal, '6e7e81', (i+.5)*w, .085, POOL, 89.18, .08)
                if i % 3 != 2:
                    face.panel(glow, 'ac997d', i*w+.48, w-.64, 82.64, 84.09, .06)
            face.panel(edge, 'e5d3a0', 0, face.width, 88.15, 88.28, .18)
        profile(lounge, [(89.12, 12.16, '8c8e8b', CHALK), (89.12, 13.32, CHALK, ICE),
                         (90.98, 13.32, ICE, ICE), (ROOF, 12.87)])
        # Perimeter curb and shallow screened rooftop mechanical grilles.
        stone.face('c5c8c5', [(*p, ROOF-.48) for p in lounge(12.87)])
        skin(stone, lounge(12.87), lounge(12.44), ROOF, ROOF, ICE, CHALK)
        skin(stone, lounge(12.44), lounge(12.44), ROOF, ROOF-.48, CHALK, '969a9c')
        for x in (23, 31, 39):
            metal.box('8c989c', x*side, 0, 7.6, 5.4, ROOF-.48, ROOF-.24)
            for y in (-1.55, 0, 1.55):
                metal.box('78848a', x*side, y, 6.7, 1.2, ROOF-.24, ROOF-.15)
    # Estimated pool layout with the long infinity edge facing the sea.
    stone.box('ded9c8', 0, 8, 26.3, 7, POOL, 82.22)
    glass.box('2789a1', 0, 8, 25, 6, 82.21, 82.28)
    for dy in (6, 8, 10):
        glass.box('146982', 0, dy, 24.6, .09, 82.28, 82.3)
    for j in range(10):
        x = 2.5*(j-4.5)
        stone.box('eae4d4', x, .7, 1.35, 3.2, POOL, 82.5)
        metal.box('b3a38d', x, -.65, 1.35, .5, 82.5, 82.87)
    solid(glass, '355165', rect(0, -7.9, 28, 8), POOL, 86.6)
    stone.box(ICE, 0, -7.9, 28, 8.6, 86.58, 87.05)
    for i in range(-5, 6):
        metal.box(CHALK, i*2.45, -11.94, .15, .17, POOL, 86.6)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Marine enamel and concrete', .69, .04)
    metal = Finish('Satin mullions and rails', .43, .36)
    glass = Finish('Sea glazing', .27, .3)
    glow = edge = Finish('Room and cove glow', .32, .18, (.62, .416, .221))
    arrival()
    guestrooms(-1)
    guestrooms(1)
    crown()
    for material in (stone, metal, glass, glow):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')
