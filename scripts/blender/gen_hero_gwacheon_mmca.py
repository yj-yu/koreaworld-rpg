"""National Museum of Modern and Contemporary Art, Gwacheon.

Run build-bespoke.mjs gwacheon-mmca. Metres. The plan is drawn along the long
axis of the museum and turned TURN degrees at the end, so ry stays 0.
Storey blocks follow the mapped building parts: a stepped granite base, a ring
around the roof garden, the ramp tower and the round-ended east galleries.
Roof colours, ridge lights, courts and the round garden follow a satellite
picture. Storey heights, joints, windows and planting are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwacheon-mmca.glb'
TURN, BASE = 23.2, -9
L1, L2, L3, L4, CORE = 6, 11.6, 17.2, 21.8, 24.6
GRANITE = ['b9aaa0', 'b3a499', 'beb0a6', 'b6a79e', 'ad9f95']
CAP, JOINT, DARK, LAWN, HEDGE = 'd6cabf', '94877e', '3b4043', '66774a', '4d6138'
LOW = [(-77.9, -72.8), (63.1, -71.6), (62.6, -50), (62.2, -26), (79.2, -26), (79.1, -21.4), (96.9, -21.8),
       (96.9, -17), (114.5, -17.2), (115.1, -13), (129.8, -12.7), (130.8, 20.9), (114.1, 21.4), (113.9, 25.7),
       (81.1, 25.7), (81.1, 34.3), (3.7, 35.3), (-77.5, 36.3), (-89.9, 36.8), (-116.1, 20.3), (-117.6, -14.4), (-78.2, -14.8)]
MID = [(-78.4, -50), (-53, -50), (-53.4, -25.7), (-41, -25.7), (-40.4, -50), (-21.3, -50), (-21.2, -25.6), (3, -25.8),
       (3.9, -50), (27.7, -50), (29.5, -71.9), (42.9, -71.8), (42.5, -59.5), (53.3, -59.5), (53.9, -71.7), (63.1, -71.6),
       (62.6, -50), (62.2, -26), (79.2, -26), (79.1, -21.4), (96.9, -21.8), (96.9, -17), (114.5, -17.2), (114.1, 21.4),
       (113.9, 25.7), (81.1, 25.7), (81.1, 34.3), (3.7, 35.3), (-77.6, 36.3)]
WHITE = 'dfe3e3'         # light roof coating
rng = Random(86)


def arc(x, y, r, a0, a1, n):
    return [(x+r*cos(radians(a0+(a1-a0)*i/n)), y+r*sin(radians(a0+(a1-a0)*i/n))) for i in range(n+1)]


HIGH3 = arc(29.3, 5.2, 25, 90, 270, 16) + [(96.9, -21.8), (96.9, -17), (114.5, -17.2), (113.9, 25.7), (81.1, 25.7), (81.1, 30.2)]
HIGH4 = arc(36, 5.1, 20.6, 90, 270, 16) + [(114.5, -17.2), (114.7, -3.5), (90, -3.4), (90, 12.8), (114.1, 13.4), (113.9, 25.6)]
RING = (-47, 5.2, 20, 12.7)
DRUM = (-7.1, 4.5, 10.3)


def granite(bay, lo, hi, module=5.2, top=True):
    """Dry-laid stone in long panels, with open joints and a pale coping."""
    n, m = max(1, round(bay.width/module)), max(1, round((hi-lo)/2.8))
    w, h = bay.width/n, (hi-lo)/m
    for j in range(m):
        for i in range(n):
            bay.panel(stone, rng.choice(GRANITE), i*w, w, lo+j*h, lo+(j+1)*h)
        if j:
            bay.panel(stone, JOINT, 0, bay.width, lo+j*h-.04, lo+j*h+.04, .015)
    if n > 1:
        for i in range(1, n):
            bay.panel(stone, JOINT, i*w-.03, .06, max(lo, -1), hi, .015)
    if top:
        bay.panel(stone, CAP, -.1, bay.width+.2, hi-.35, hi, .09)


def deck(plan, z, color='a99d93', inset=.55, rail=.95):
    """Flat roof one parapet below the coping of the wall around it."""
    stone.face(color, [(*p, z-rail) for p in plan])
    for bay in bays(plan):
        a, b = bay.start, bay.start+bay.u*bay.width
        p, q = a-bay.out*inset, b-bay.out*inset
        stone.face(CAP, [(*a, z), (*b, z), (*q, z), (*p, z)])
        stone.wall(tuple(q), tuple(p), z-rail, z, '857a72', '9d9189')


def block(plan, lo, hi, color='a99d93', skip=()):
    for k, bay in enumerate(bays(plan)):
        if k not in skip:
            granite(bay, lo, hi)
    deck(plan, hi, color)


def window(bay, u, w, lo, hi, depth=.05, lit=.4, module=1.6):
    """Bronze-framed strip, sitting in a dark reveal just off the stone."""
    bay.panel(stone, DARK, u-.18, w+.36, lo-.18, hi+.18, depth)
    n = max(1, round(w/module))
    for i in range(n):
        mat = glow if rng.random() < lit else glass
        bay.panel(mat, [rng.choice(['587079', '4d656f', '637b83'])]*2+['34464f']*2, u+i*w/n+.05, w/n-.1, lo, hi, depth+.03)
    bay.ledge(stone, CAP, u-.3, w+.6, lo-.42, lo-.18, .3)


def skylight(x, y, w, d, z, h=1.9):
    """Gabled rooflight along X with glazing bars."""
    solid(stone, CAP, rect(x, y, w, d), z-1, z+.45)
    x0, x1, y0, y1, a, b = x-w/2, x+w/2, y-d/2, y+d/2, z+.45, z+.45+h
    n = max(2, round(w/2.6))
    for i in range(n):
        u, v = x0+(x1-x0)*i/n, x0+(x1-x0)*(i+1)/n
        mat = glow if i % 3 == 1 else glass
        mat.face(['7d979e']*2+['a4b8bc']*2, [(u, y0, a), (v, y0, a), (v, y, b), (u, y, b)])
        mat.face(['64808a']*2+['8ba3a9']*2, [(v, y1, a), (u, y1, a), (u, y, b), (v, y, b)])
        stone.face('d2d2cd', [(u, y0-.03, a+.05), (u+.13, y0-.03, a+.05), (u+.13, y, b+.05), (u, y, b+.05)])
        stone.face('d2d2cd', [(u+.13, y1+.03, a+.05), (u, y1+.03, a+.05), (u, y, b+.05), (u+.13, y, b+.05)])
    glass.face('6d868e', [(x1, y0, a), (x1, y1, a), (x1, y, b)])
    glass.face('6d868e', [(x0, y1, a), (x0, y0, a), (x0, y, b)])


def ridges(x0, x1, y0, y1, z, n):
    """Row of narrow gabled rooflights that run across the wing."""
    w = (x1-x0)/n
    solid(stone, 'c9ccca', rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0), z-.4, z+.5)
    for i in range(n):
        a, m, b = x0+w*i, x0+w*(i+.5), x0+w*(i+1)
        lo, hi = z+.5, z+1.9
        (glow if i % 4 == 1 else glass).face(['8b9da1']*2+['aebcbe']*2, [(a, y1, lo), (a, y0, lo), (m, y0, hi), (m, y1, hi)])
        stone.face('cdd0ce', [(b, y0, lo), (b, y1, lo), (m, y1, hi), (m, y0, hi)])
        stone.face('d6d8d5', [(a, y0, lo), (b, y0, lo), (m, y0, hi)])
        stone.face('d6d8d5', [(b, y1, lo), (a, y1, lo), (m, y1, hi)])
        for k in range(1, 6):
            y = y0+(y1-y0)*k/6
            stone.face('d9dbd8', [(a, y+.06, lo+.05), (a, y-.06, lo+.05), (m, y-.06, hi+.05), (m, y+.06, hi+.05)])


def cone(x, y, r, lo, hi, n, top=.0):
    """Glazed cone with metal ribs, over the ramp tower and stair heads."""
    a, b = arc(x, y, r, 0, 360, n), arc(x, y, max(top, .05), 0, 360, n)
    for i in range(n):
        mat = glow if i % 2 else glass
        mat.face(['8fb3ad']*2+['a9c6c0']*2, [(*a[i], lo), (*a[i+1], lo), (*b[i+1], hi), (*b[i], hi)])
        p = arc(x, y, r+.02, 360*i/n, 360*i/n+3.4, 1)
        stone.face('d4d4cf', [(*p[0], lo+.07), (*p[1], lo+.07), (*b[i], hi+.07)])


def terraces():
    block(LOW, BASE, L1, 'b0a59b')
    block(MID, L1-.95, L2, WHITE)
    south = bays(LOW)[0]
    # Entrance in the base below the wide court, under a deep stone lintel.
    u = -8.5-LOW[0][0]
    south.panel(stone, DARK, u-13, 26, 0, 4.5, .04)
    for i in range(16):
        w = 24.8/16
        south.panel(glow if i % 3 else glass, ['7d8d8e']*2+['46575d']*2, u-12.4+i*w+.05, w-.1, .1, 3.5, .1)
        south.ledge(stone, '4a4038', u-12.4+i*w-.05, .1, .1, 4.4, .25)
    south.ledge(stone, CAP, u-14, 28, 4.5, 5.4, 4.6)
    for k in (-13.2, -4.6, 4, 12.4):
        south.ledge(stone, 'b8aa9f', u+k, .8, BASE, 4.5, 4.4)
        south.ledge(stone, 'b8aa9f', u+k, .8, BASE, 4.5, .3)
    for k in range(4):
        d0, d1 = 0 if k == 0 else 6.55+k*.45, 7+k*.45
        solid(stone, ['c4b9af', 'b9aea4'][k % 2], [south.at(x, 0, d)[:2] for x, d in ((u-15, d0), (u-15, d1), (u+15, d1), (u+15, d0))], BASE if k in (0, 3) else -.4, .1-.16*k)
    # Strip windows along the base, both sides of the entrance.
    for x in (8, 26, 102, 119):
        window(south, x, 12, 2.2, 3.8)
    # Planted terraces step up behind the base wall.
    for x0, x1, y0, y1 in ((-76, -23, -71, -52), (4, 11, -71, -52), (-114, -80, -12.5, 18)):
        w, d, x, y = x1-x0, y1-y0, (x0+x1)/2, (y0+y1)/2
        stone.box(LAWN, x, y, w-1.5, d-6, L1-1, L1-.7)
        stone.box(CAP, x, y+d/2-1.6, w-1.5, 1, L1-1, L1+.05)
        for i in range(int(w/5)):
            if rng.random() < .8:
                stone.box(rng.choice([HEDGE, '596b3f', '455936']), x0+3+i*5, y-d/2+4.3, 3.6, 1.3, L1-.8, L1+rng.uniform(.1, .7))
    for k in range(5):
        stone.box('bfb3a8', -12, -51.2+k*.5, 15, .5, L1-1, L1-.8+.18*k)
    # Courts between the galleries open through tall glazing to the south.
    mid = bays(MID)
    for k, a, b in ((2, 1.2, 1.2), (6, 1.4, 1.4)):
        bay = mid[k]
        window(bay, a, bay.width-a-b, L1+.35, L2-1.6, .06, .55, 1.5)
        bay.panel(stone, 'bdbab3', 1, bay.width-2, L1+3, L1+3.15, .12)
    for k in (1, 3, 5, 7):
        window(mid[k], 5, 14, L1+1, L1+2.4)
    for k in (0, 4, 8):
        window(mid[k], 2.2, mid[k].width-4.4, L2-2.9, L2-1.4)
    # The east bay is roofed by a row of ridge lights, the west bays are plain.
    ridges(14.5, 61, -48.5, -27, L2-.95, 11)
    for x in (-66, -32):
        stone.box('c9cdcd', x, -38, 1.4, 1.4, L2-.9, L2-.2)
        for u in (-5, 4):
            stone.box('b4b8b8', x+u, -30, 2, 1.2, L2-.9, L2+.1)
    stone.box(LAWN, -47, -37.8, 13, 24.6, L1-.95, L1-.6)
    for i in range(9):
        x, y, t = -50.5+3.3*(i % 3), -46+7.6*(i//3), rng.uniform(1.8, 2.6)
        a = [(x+t*cos(k*pi/3), y+t*sin(k*pi/3)) for k in range(6)]
        for p, q in zip(a, a[1:]+a[:1]):
            stone.face(rng.choice([HEDGE, '596b3f', '64744a']), [(*p, L1+1), (*q, L1+1), (x, y, L1+3.6+t)])
            stone.face('3f5031', [(*q, L1+1), (*p, L1+1), (x, y, L1-.4)])
    for x in (-19.2, .8):
        stone.box(LAWN, x, -36, 3, 18, L1-.95, L1-.5)
        for k in range(5):
            stone.box(HEDGE, x, -43.5+3.7*k, 2, 2.6, L1-.5, L1+rng.uniform(.4, 1.6))
    stone.box('c9b8a8', -8.8, -38, 25.4, 25, L1-.95, L1-.88)
    stone.box('c9b8a8', -9.2, -62, 26, 22, L1-.95, L1-.88)
    stone.box('b5a89c', 48.1, -65.7, 10.6, 12.6, L1-.95, L1-.88)
    stone.box('8e6552', 20.7, -61, 18.2, 22, L1-.95, L1-.85)
    # North face: service doors and high strip windows.
    for bay in mid[26:28]:
        for i in range(int(bay.width/16)):
            window(bay, 4+16*i, 9, L2-2.6, L2-1.3, lit=.2)
    for k in (20, 21):
        window(bays(LOW)[k], 5, bays(LOW)[k].width-10, 2.6, 4.2)


def garden_ring():
    """Circular gallery around an open garden on the second roof."""
    x, y, r, q = RING
    n = 40
    outer, inner = arc(x, y, r, 0, 360, n), arc(x, y, q, 0, 360, n)
    z = L2-.95
    for i in range(n):
        a, b, c, d = outer[i], outer[i+1], inner[i+1], inner[i]
        tone = rng.choice(GRANITE)
        for k in range(2):
            stone.wall(a, b, z+(L3-z)*k/2, z+(L3-z)*(k+1)/2, rng.choice(GRANITE), tone)
        out = bays([a, b])[0]
        out.panel(stone, JOINT, 0, .06, z, L3, .02)
        out.panel(stone, CAP, 0, out.width, L3-.4, L3, .1)
        if i % 5 in (1, 2):
            window(out, .25, out.width-.5, L2+1.2, L2+3.9, .04, .4, 3)
        stone.face('dccbbb' if i % 2 else 'd5c4b5', [(*a, L3), (*b, L3), (*c, L3), (*d, L3)])
        side = bays([c, d])[0]
        side.panel(stone, 'a99b91', 0, side.width, z, z+.7)
        side.panel(glow if i % 3 == 0 else glass, ['5f7982']*2+['3c5059']*2, 0, side.width, z+.7, L3-.9)
        side.panel(stone, CAP, 0, side.width, L3-.9, L3)
        side.ledge(stone, 'c4b8ae', 0, .35, z, L3-.9, .3)
    disk = arc(x, y, q-.05, 0, 360, n)[:-1]
    stone.face('6b665f', [(*p, z+.04) for p in disk])
    bed, walk = arc(x, y, q-.3, 20, 290, 24), arc(x, y, q-5.4, 20, 290, 24)
    for i in range(24):
        stone.face(LAWN, [(*bed[i], z+.16), (*bed[i+1], z+.16), (*walk[i+1], z+.16), (*walk[i], z+.16)])
    solid(stone, 'd9dad6', arc(x, y, 2.3, 0, 360, 14)[:-1], z, z+1.1)
    for i in range(18):
        a, d = rng.uniform(.4, 5), rng.uniform(7.8, 11.4)
        s = rng.uniform(.9, 2)
        stone.box(rng.choice([HEDGE, '7d8a52', '8d8a57', '566b41']), x+d*cos(a), y+d*sin(a), s, s*.8, z+.1, z+rng.uniform(.5, 1.5))


def ramp_tower():
    x, y, r = DRUM
    n, z = 32, L2-.95
    ring = arc(x, y, r, 0, 360, n)
    for i in range(n):
        bay = bays([ring[i], ring[i+1]])[0]
        for k in range(5):
            lo, hi = z+(CORE-z)*k/5, z+(CORE-z)*(k+1)/5
            bay.panel(stone, rng.choice(GRANITE), 0, bay.width, lo, hi)
            bay.panel(stone, JOINT, 0, bay.width, lo-.04, lo+.04, .02)
        bay.panel(stone, JOINT, 0, .06, z, CORE, .02)
        bay.ledge(stone, CAP, 0, bay.width, CORE-.6, CORE, .35)
        if i % 4 == 0:
            bay.panel(stone, DARK, .45, 1.05, L3-.4, CORE-1.4, .04)
            bay.panel(glow, '718489', .55, .85, L3-.3, CORE-1.5, .08)
    stone.face('a99d93', [(*p, CORE) for p in ring[:-1]])
    lip = arc(x, y, r-1.5, 0, 360, n)
    for i in range(n):
        stone.wall(lip[i], lip[i+1], CORE, CORE+.7, 'bdb1a7', CAP)
    cone(x, y, r-1.5, CORE+.7, CORE+4.4, 24, .5)
    stone.box('c8c9c5', x, y, 1.1, 1.1, CORE+4.2, CORE+4.9)
    # Glazed links from the tower to the ring and to the east galleries.
    for a, b, w in ((-27.5, -17, 3.4), (2.8, 6.5, 3.4)):
        solid(glass, '587079', rect((a+b)/2, 5, b-a, w), z, L3-.8)
        stone.box(CAP, (a+b)/2, 5, b-a, w+.5, L3-.8, L3-.3)
        stone.box('a3978d', (a+b)/2, 5, b-a, w+.2, z, z+1)


def east_galleries():
    for plan, lo, hi in ((HIGH3, L2-.95, L3), (HIGH4, L3-.95, L4)):
        for bay in bays(plan):
            granite(bay, lo, hi, 4.8)
        deck(plan, hi, WHITE)
    b3, b4 = bays(HIGH3), bays(HIGH4)
    for i in range(3, 13):
        window(b3[i], .5, b3[i].width-1, L2+1.4, L2+3.4, .05, .5, 4)
    for i in range(6):
        window(b3[16], 4+i*11, 6.6, L2+1.8, L2+3.3)
        window(b4[16], 4+i*12, 7, L3+1.5, L3+3)
    for i in range(5):
        window(b4[-1], 6+i*14, 8, L3+1.6, L3+3, lit=.2)
    # Long roof lantern: ten ridge lights behind a rounded west end.
    lantern = arc(38, 8.6, 9.6, 90, 270, 14)+[(85.5, -1), (85.5, 18.2)]
    solid(stone, 'e9ebea', lantern, L4-.95, L4+1.1)
    for bay in bays(lantern):
        bay.panel(stone, CAP, 0, bay.width, L4+.75, L4+1.15, .1)
        if bay.width > 20:
            window(bay, 2, bay.width-4, L4-.1, L4+.6, .04, .5, 3)
    ridges(39, 80, .4, 16.8, L4+1.1, 10)
    skylight(23.5, 4, 2, 4.6, L4-.9, .5)
    # Roof plant behind a louvred screen at the back.
    solid(stone, '9c9a94', rect(101, 19, 17, 8), L4-.9, L4+1.8)
    for k in range(4):
        stone.box('80807b', 101, 19, 17.2, 8.2, L4+.2+.4*k, L4+.3+.4*k)


def build():
    global glass, stone, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone = Finish('Pink granite and planting', .84, 0)
    glass = Finish('Gallery glazing', .28, .25)
    glow = Finish('Gallery window glow', .36, .1, (.6, .47, .29))
    terraces()
    garden_ring()
    ramp_tower()
    east_galleries()
    c, s = cos(radians(TURN)), sin(radians(TURN))
    for finish in (glass, stone, glow):
        finish.vertices = [(x*c-y*s, x*s+y*c, z) for x, y, z in finish.vertices]
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
