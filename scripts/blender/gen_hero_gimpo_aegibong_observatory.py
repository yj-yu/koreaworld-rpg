"""Jogang observatory on the summit of Aegibong, Gimpo. Metres, +X east.

Run node scripts/regional-landmarks/build-bespoke.mjs gimpo-aegibong-observatory.
The architect describes an entrance level, a basement and an upper level,
with a viewing deck as roof that gentle outside steps from the southeast hill
reach. Visitors report full-height windows below the open deck. A satellite
picture shows the deck as rows of wide terraces, a pale roof room with a sunken
top in the northwest, a slim stair house and a roof light. Which way the rows
fall, heights and window sizes are estimates.
"""
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, solid
from gen_hero_gimpo_aegibong_peace_park import BOARDS, Kit


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gimpo-aegibong-observatory.glb'
BASE, UPPER, DECK = -13, 4.7, 9.5
HILL = 4.3
# Map outline, x east and y north from its centre.
NW, N1, N2, N3 = (-33.4, 22.2), (-21.5, 23.7), (-8.5, 23.2), (2.5, 17.3)
FOOT_E, FOOT_S = (31.9, -21.3), (24.2, -28.8)
NE = (9.4, 15)
HEAD_E, HEAD_S = (17.8, .2), (.5, -13.3)
SW, W = (-16.6, -19.4), (-27.6, -7.8)
HOUSE = [NW, W, SW, HEAD_S, HEAD_E, NE, N3, N2, N1]
LOW = 7.2
PAVE = ['b3aa97', 'aea592', 'b8af9c', 'a99f8d']
WARM = ['cfc6b8', 'c9c0b2', 'd4ccbf']
STEPS = 34


def mix(a, b, t):
    return a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t


def clip(plan, axis, limit, keep):
    """Part of a convex plan on one side of a line along x or y."""
    out = []
    for a, b in zip(plan, plan[1:]+plan[:1]):
        u, v = (a[axis]-limit)*keep, (b[axis]-limit)*keep
        if u >= 0:
            out.append(a)
        if u*v < 0:
            out.append(mix(a, b, u/(u-v)))
    return out


def terraces():
    """Roof rows as (plan, height): a level middle, rows down to the river."""
    rows = [(clip(clip(HOUSE, 1, 2.5, -1), 0, -3, 1), DECK),
            (clip(clip(clip(HOUSE, 1, 2.5, -1), 0, -3, -1), 1, -8, 1), DECK)]
    for k in range(13):
        a = 2.5+1.6*k
        rows.append((clip(clip(HOUSE, 1, a, 1), 1, a+1.6, -1), DECK-.17*(k+1)))
    west = clip(HOUSE, 0, -3, -1)
    for k in range(8):
        a = -8-1.5*k
        rows.append((clip(clip(west, 1, a, -1), 1, a-1.5, 1), DECK-.1*(k+1)))
    return [(p, z) for p, z in rows if len(p) > 2]


def house(kit):
    for a, b in zip(HOUSE, HOUSE[1:]+HOUSE[:1]):
        kit.boards(Bay(a, b), BASE, LOW)
    for k, (plan, z) in enumerate(terraces()):
        kit.stone.face(PAVE[k*3 % 4], [(*p, z) for p in plan])
        for i, bay in enumerate(Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])):
            edge = any(abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0])) < .02*Bay(a, b).width
                       for a, b in zip(HOUSE, HOUSE[1:]+HOUSE[:1]) for q in [bay.at(bay.width/2, 0)])
            if bay.width < .05:
                continue
            # The outer wall climbs with the rows. Inside there are only risers.
            bay.panel(kit.stone, BOARDS[k % 6] if edge else '8c8475', 0, bay.width, LOW if edge else z-.2, z)
            if edge:
                bay.ledge(kit.stone, 'c4bba9', 0, bay.width, z-.3, z+.14, .2)
            elif abs(bay.u.x) > .9 and bay.width > 3 and k > 1:
                bay.panel(kit.stone, 'd0c8b8', 0, bay.width, z-.05, z, .02)
    # Paver joints across the level part.
    for y in (-6, -3.6, -1.2, 1.2):
        kit.stone.face('8f8778', [(-13.5, y-.03, DECK+.012), (16.2, y-.03, DECK+.012), (16.2, y+.03, DECK+.012), (-13.5, y+.03, DECK+.012)])
    roof_room(kit)
    stair_house(kit)


def roof_room(kit):
    """Pale room above the cafe. Its parapets hide a sunken service roof."""
    a, b, c, d = (-30.7, 20.4), (-26.3, 4.2), (-15.4, 4.6), (-18.8, 21.7)
    top, floor = 13, 11.9
    ring = [a, b, c, d]
    inner = [(-28.6, 18.2), (-25.4, 5.4), (-16.6, 5.8), (-18.9, 18.8)]
    for i, bay in enumerate(Bay(p, q) for p, q in zip(ring, ring[1:]+ring[:1])):
        n = max(1, round(bay.width/2.6))
        for k in range(n):
            for z0, z1 in ((LOW-1, 9.6), (9.6, 11.3), (11.3, top)):
                bay.panel(kit.stone, WARM[(k*2+i+int(z0)) % 3], bay.width*k/n, bay.width/n-.02, z0, z1)
    for i in range(4):
        p, q, u, v = ring[i], ring[(i+1) % 4], inner[(i+1) % 4], inner[i]
        kit.stone.face('ddd5c9', [(*p, top), (*q, top), (*u, top), (*v, top)])
        kit.stone.face('b5ab9c', [(*u, floor), (*v, floor), (*v, top), (*u, top)])
    kit.stone.face('c8b8a6', [(*p, floor) for p in inner])
    # Service strip with two low plant boxes and round vents.
    solid(kit.stone, '7d8277', [(-27.6, 15.5), (-25, 6.4), (-22.8, 6.5), (-24.4, 15.6)], floor, floor+.12)
    for x, y, w, l, h in ((-25.6, 13.2, 1.5, 2.6, .9), (-24.6, 8.8, 1.4, 2.2, .8), (-19.2, 9.5, .8, .8, .5)):
        solid(kit.stone, 'a9aca6', [(x-w/2, y-l/2), (x+w/2, y-l/2), (x+w/2, y+l/2), (x-w/2, y+l/2)], floor, floor+h)
    # Folded slab and ramp south of the room.
    e, f, g, h = (-25.8, -2.3), (-14.2, -1.7), (-10, -7.5), (-21.7, -8.8)
    flat = lambda p, z: (*p, z)
    kit.stone.face('d6cdc1', [flat(b, 12.4), flat(e, 10.7), flat(f, 10.7), flat(c, 12.4)])
    kit.stone.face('c3bbac', [flat(e, 10.7), flat(h, DECK-.02), flat(g, DECK+.03), flat(f, 10.7)])
    kit.stone.face(WARM[0], [flat(b, LOW), flat(e, LOW), flat(e, 10.7), flat(b, 12.4)])
    kit.stone.face(WARM[1], [flat(f, DECK-.1), flat(c, DECK-.6), flat(c, 12.4), flat(f, 10.7)])
    kit.stone.face(WARM[1], [flat(e, LOW), flat(h, LOW), flat(h, DECK), flat(e, 10.7)])
    kit.stone.face(WARM[0], [flat(g, DECK-.1), flat(f, DECK-.1), flat(f, 10.7), flat(g, DECK+.03)])
    # Long glass towards the river and the terraces.
    north, east = Bay(d, a), Bay(c, d)
    kit.window(north, .6, north.width-1.2, 8.6, 12.1, .5, .45, 2.2)
    kit.window(east, 6.4, 9.4, 9.2, 12.1, .4, .45, 2.2)
    west = Bay(a, b)
    for x in (4, 8, 12):
        kit.window(west, x, 1, 9.8, 12, .2, .5)
    # Seat walls beside the rows.
    solid(kit.stone, 'd8d0c4', [(-14.6, 14.4), (-13.4, 10), (-12.6, 10.1), (-13, 14.6)], LOW, 9.1)
    solid(kit.stone, 'd8d0c4', [(-1.2, 13.4), (-1.1, 10.6), (-.5, 10.6), (-.6, 13.5)], LOW, 9)


def stair_house(kit):
    """Slim dark roofed stair house, its low tail and the roof light."""
    a, b, c, d = (-1.7, 2.1), (7.9, -11.8), (10.7, -8.8), (.8, 5)
    m, n = mix(a, b, .7), mix(d, c, .7)
    plan = [a, m, n, d]
    for bay in [Bay(p, q) for p, q in zip(plan, plan[1:]+plan[:1])]:
        kit.boards(bay, 7.5, 12.1, 1.2)
    big = Bay(a, m)
    kit.window(big, 1.2, big.width-2.4, 9.7, 11.6, .25, .6, 1.8)
    back = Bay(n, d)
    kit.window(back, 5, 5, 9.6, 11.8, .25, .6, 1.8)
    solid(kit.stone, 'e0dcd3', plan, 12.1, 12.5)
    kit.stone.face('565d60', [(*p, 12.52) for p in (mix(mix(a, b, .03), mix(d, c, .03), .14), mix(mix(a, b, .67), mix(d, c, .67), .14),
                                                    mix(mix(a, b, .67), mix(d, c, .67), .86), mix(mix(a, b, .03), mix(d, c, .03), .86))])
    solid(kit.stone, 'd6cbc0', [m, b, c, n], 6.5, 10.6)
    light = [(12.9, -9.6), (15.3, -15.2), (20.8, -12.3), (20.4, -8.3)]
    solid(kit.stone, 'd9d2c6', light, 4, 9.3)
    cx, cy = 17.3, -11.4
    pane = [(cx+(x-cx)*.8, cy+(y-cy)*.8) for x, y in light]
    kit.glass.face(['4a6066', '4a6066', '70878c', '70878c'], [(*p, 9.33) for p in pane])
    for t in (.25, .5, .75):
        p, q = mix(pane[0], pane[3], t), mix(pane[1], pane[2], t)
        kit.stone.face('ded8cc', [(q[0]-.05, q[1], 9.36), (q[0]+.05, q[1], 9.36), (p[0]+.05, p[1], 9.36), (p[0]-.05, p[1], 9.36)])


def openings(kit):
    west, south = Bay(NW, W), Bay(W, SW)
    # The long view: one frame per side, both floors.
    for a, b in ((N1, NW), (N2, N1), (N3, N2)):
        bay = Bay(a, b)
        kit.window(bay, .5, bay.width-1, .35, 4.05, .7, .4, 2.4)
        kit.window(bay, .5, bay.width-1, UPPER+.3, 6.6, .7, .45, 2.4)
    east = Bay(HEAD_E, NE)
    kit.window(east, 5, 11, UPPER+.3, 6.8, .7, .45, 2.4)
    kit.window(east, 7, 7.5, .35, 4.05, .4, .35)
    kit.window(west, 1, 13, UPPER+.3, 6.8, .7, .4, 2.4)
    kit.window(west, 1, 8, .35, 4.05, .4, .35)
    for x in (18.5, 21.5, 24.5):
        kit.window(west, x, .9, UPPER+.3, 7.4, .2, .5)
    for x in (4, 9, 14):
        kit.window(west, x, 1.1, -3.6, -2.2, .2, .1)
    # Main door on the paved court to the south, below a deep concrete hood.
    kit.window(south, 3, 6, UPPER+.4, 7.6, .3, .5, 2)
    court = Bay(SW, HEAD_S)
    kit.window(court, 3, 11.5, UPPER+.4, 7.9, .5, .5, 2.3)
    kit.window(court, 4, 9.6, .05, 3.2, .4, .7, 1.9)
    kit.doors(court, 6.8, 4)
    hood = [court.at(2.8, 0, 3)[:2], court.at(14.8, 0, 3)[:2], court.at(14.8, 0, 0)[:2], court.at(2.8, 0, 0)[:2]]
    solid(kit.stone, 'c4bba9', hood, 3.5, 3.95, bottom=True)
    kit.blade(court.at(3, 0, .2)[:2], court.at(3, 0, 2.9)[:2], 3.5, 3.5, .35)
    kit.glow.face('ead9b0', [court.at(4.6, 3.48, 1.6), court.at(13.2, 3.48, 1.6), court.at(13.2, 3.48, 1.9), court.at(4.6, 3.48, 1.9)])
    solid(kit.stone, 'a39c8e', [court.at(1.6, 0, 4.4)[:2], court.at(16, 0, 4.4)[:2], court.at(16, 0, 0)[:2], court.at(1.6, 0, 0)[:2]], BASE, .03)


def hill_steps(kit):
    """Broad steps rise from the southeast hill to the open deck."""
    rise = (DECK-HILL)/STEPS
    for k in range(STEPS):
        a, b = mix(FOOT_S, HEAD_S, k/STEPS), mix(FOOT_E, HEAD_E, k/STEPS)
        c, d = mix(FOOT_E, HEAD_E, (k+1)/STEPS), mix(FOOT_S, HEAD_S, (k+1)/STEPS)
        z = HILL+(k+1)*rise
        tone = PAVE[(k*5) % 4]
        kit.stone.face(tone, [(*a, z), (*b, z), (*c, z), (*d, z)])
        Bay(a, b).panel(kit.stone, '989080', 0, Bay(a, b).width, z-rise, z)
        if k % 4 == 1:
            # Low step lights at both edges.
            bay = Bay(a, b)
            for x in (.9, bay.width-1.5):
                bay.panel(kit.glow, 'e6d3a8', x, .6, z-rise+.03, z-.03, .02)
    for a, b, flip in ((FOOT_S, HEAD_S, False), (HEAD_E, FOOT_E, True)):
        # The flank walls carry a kerb and a rail above the steps.
        lo, hi = (DECK, HILL) if flip else (HILL, DECK)
        kit.blade(a, b, lo+.35, hi+.35, .5, BASE)
        kit.rail(a, b, lo+.35, hi+.35, 2.2)
    solid(kit.stone, '8d8a82', [FOOT_S, FOOT_E, mix(FOOT_E, HEAD_E, .02), mix(FOOT_S, HEAD_S, .02)], BASE, HILL+.03)


def rails(kit):
    """Guard rails follow the rows down along the roof edge."""
    def height(p):
        x, y = p
        if y > 2.5:
            return DECK-.17*(int((y-2.5)/1.6-1e-6)+1)
        return DECK-.1*(int((-8-y)/1.5-1e-6)+1) if y < -8 and x < -3 else DECK
    c = (-6, 1)
    for a, b, m in ((HEAD_E, NE, 5), (NE, N3, 1), (N3, N2, 2), (N2, (-16, 23.1), 1), ((-26.8, -7.2), SW, 3), (SW, HEAD_S, 2)):
        for k in range(m):
            p, q = [mix(mix(a, b, (k+j)/m), c, .012) for j in (0, 1)]
            kit.rail(p, q, height(p), height(q), step=2.2)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    kit = Kit()
    house(kit)
    openings(kit)
    hill_steps(kit)
    rails(kit)
    kit.finish()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
