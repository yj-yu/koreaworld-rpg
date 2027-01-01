"""Paldang Dam on the Han river, from the south bank to the north bank.

Metres, true orientation, centre of the mapped road on the dam. Level 0 is
the lake. s runs from the south bank to the north bank, t to the lake side.
The outline, the road, the gate count and the two houses on the plant follow
map data and published figures. The long piers, the gate line on the lake side
with its walkway, the teal hoist houses, the grating strip beside the road and
the roofs, portal house and hatches of the plant follow a satellite picture.
All heights, the gates and the hoists are estimates. The last stretch of road
climbs to the ground the game has on the north bank.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_gangneung_skybay import solid
from gen_hero_peace_paju_odusan import export, start
from site_frame_kit import Frame

DAM = Frame((-131.3, -214.7), (131.3, 214.7))
ROAD, FOOT, GATE_TOP = 7.2, -19.6, .8
SPILL, PLANT = 10.5, 390       # first pier line and the start of the plant
PITCH = (PLANT-SPILL)/15
CONC, PALE, STAIN, SHADE, WET = 'a5a298', 'b9b6ab', '8d8a80', '75736c', '6a6a63'
GATE, RIB, STEEL = '7f9a95', '4d6a6b', '8b9499'
TEAL, MINT, WHITE = '5b8a7e', 'a9bfb6', 'dcddd6'


def spillway(rng):
    b = DAM.block
    # Low weir under the gates with the long apron behind it.
    DAM.prism(stone, WET, [(-16, FOOT), (30, FOOT), (30, -16.5), (24, -15.6), (18, -16), (9, -18.2), (-16, -18.8)], SPILL, PLANT)
    for i in range(16):
        s = SPILL+i*PITCH
        a, c = s-2.4, s+2.4
        # Long pier with a sharp nose to the lake.
        solid(stone, CONC, [DAM.xy(*p) for p in ((a, -8), (a, 29), (s, 32.5), (c, 29), (c, -8), (c, -13.5), (a, -13.5))], FOOT, ROAD-1.5)
        for h in (-6, -1, 3):
            for q in (a-.04, c+.01):
                b(stone, STAIN, q, q+.03, -13.5, 29, h, h+.12, False)
        b(stone, STAIN, a-.04, c+.04, -13.54, -13.5, FOOT, -14, False)
        b(stone, PALE, a-.25, c+.25, -14, -4.8, ROAD-1.5, ROAD-.5)
        b(stone, PALE, a-.25, c+.25, 4.8, 29.4, ROAD-1.5, ROAD-.5)
        # Teal hoist house behind the gate line.
        b(steel, TEAL, s-2.7, s+2.7, 15.6, 23, ROAD-.5, ROAD+3.1)
        b(steel, '6d9b8f', s-2.95, s+2.95, 15.35, 23.25, ROAD+3.1, ROAD+3.4)
        b(steel, '3f5450', s-2.74, s-2.7, 17, 18.2, ROAD-.5, ROAD+1.7, False)
        for t in (19.4, 21):
            b(glow if rng.random() < .3 else steel, '56696a', s-2.74, s-2.7, t, t+1, ROAD+.7, ROAD+2, False)
        # Posts of the grating strip.
        for t in (5.6, 9):
            b(stone, PALE, s-.4, s+.4, t, t+.8, ROAD-.5, ROAD+4.1)
    for i in range(15):
        bay(SPILL+i*PITCH+2.4, SPILL+(i+1)*PITCH-2.4, i, rng)
    # Grating strip on girders along the lake side of the road.
    end = PLANT+2
    for t in (5.4, 9.5):
        b(steel, 'c3c8c5', SPILL+16, end, t, t+.45, ROAD+3.5, ROAD+4.6)
    n = 80
    for k in range(n):
        s0, s1 = (SPILL+16+(end-SPILL-16)*(k+e)/n for e in (0, 1))
        b(steel, '8d9695' if k % 2 else 'aab1af', s0, s1, 5.85, 9.5, ROAD+4.1, ROAD+4.35)
    for t in (5.6, 9.75):
        for h in (5.1, 5.6):
            DAM.bar(steel, 'c9cecb', (SPILL+16, t, ROAD+h), (end, t, ROAD+h), .08, .08, sides=(0, 1, 3), ends=False)
        for k in range(61):
            q = SPILL+16+(end-SPILL-16.1)*k/60
            b(steel, 'c9cecb', q, q+.08, t-.04, t+.04, ROAD+4.6, ROAD+5.6, False)


def bay(a, c, i, rng):
    b, m = DAM.block, (a+c)/2
    # Curved steel gate at the lake end of the piers.
    arc = [(24.6, -15.6), (25.9, -12.2), (26.6, -8.6), (26.8, -5), (26.4, -1.8), (25.6, GATE_TOP)]
    for (t0, h0), (t1, h1) in zip(arc, arc[1:]):
        DAM.quad(steel, GATE, [(a, t0, h0), (a, t1, h1), (c, t1, h1), (c, t0, h0)][::-1])
        DAM.quad(steel, RIB, [(a, t0-.4, h0), (a, t1-.4, h1), (c, t1-.4, h1), (c, t0-.4, h0)])
    for t, h in arc[1:]:
        b(steel, RIB, a, c, t-1, t-.35, h-.35, h)
    for k in range(1, 4):
        s = a+(c-a)*k/4
        for (t0, h0), (t1, h1) in zip(arc[2:], arc[3:]):
            DAM.bar(steel, RIB, (s, t0-.4, h0), (s, t1-.4, h1), .3, .5, sides=(1, 3), ends=False)
    for s in (a+2, c-2):
        for h in (-9.5, -2.2):
            DAM.bar(steel, RIB, (s, 26, h), (s, 11, -6), .6, .7, sides=(0, 1, 3), ends=False)
        DAM.bar(steel, '3d4447', (s, 25.4, GATE_TOP), (s, 22.4, ROAD+.4), .16, .16, ends=False)
    # Lake walkway: two beams with an arched pale plate between them.
    b(stone, PALE, a-.1, c+.1, 23.6, 25, ROAD-1.9, ROAD-.5)
    b(stone, PALE, a-.1, c+.1, 28, 29.4, ROAD-1.9, ROAD-.5)
    n = 6
    for k in range(n):
        u, v = k/n, (k+1)/n
        w = lambda q: 27.6-2.2*(4*q*(1-q))**.7
        DAM.quad(steel, 'b9c4bd', [(a+(c-a)*u, 28, ROAD-1), (a+(c-a)*v, 28, ROAD-1), (a+(c-a)*v, w(v), ROAD-1), (a+(c-a)*u, w(u), ROAD-1)])
    # River side: thin outer beam and an arched ledge.
    b(stone, WHITE, a-.1, c+.1, -13.2, -12.3, ROAD-1.7, ROAD-.4)
    for k in range(n):
        u, v = k/n, (k+1)/n
        w = lambda q: -9.6+2*(4*q*(1-q))**.7
        DAM.quad(stone, 'b3b1a4', [(a+(c-a)*u, w(u), ROAD-1.9), (a+(c-a)*v, w(v), ROAD-1.9), (a+(c-a)*v, -12.3, ROAD-1.9), (a+(c-a)*u, -12.3, ROAD-1.9)])
    # Pale landing beside each pier and a narrow crossing in the middle.
    b(stone, 'cdc8b6', a, a+8, 11, 17, ROAD-2.3, ROAD-1.1)
    b(steel, 'e2e3dd', m+1.6, m+2.1, 9.6, 23.6, ROAD-1, ROAD-.6)


def level(s):
    return ROAD+max(0, s-468)*.14


def road():
    b, end = DAM.block, DAM.length
    b(stone, CONC, -14, 470, -4.6, 4.4, ROAD-1.4, ROAD-.02)
    b(stone, '55575a', -14, 470, -3.5, 3.3, ROAD-.02, ROAD)
    for s0, s1 in ((-14, 468), (468, end+4)):
        h0, h1 = level(s0), level(s1)
        if s0 > 0:
            DAM.quad(stone, '55575a', [(s0, 3.3, h0), (s1, 3.3, h1), (s1, -3.5, h1), (s0, -3.5, h0)])
            for t in (-4.6, 4.4):
                pts = [(s0, t, h0-1.4), (s1, t, h1-8), (s1, t, h1), (s0, t, h0)]
                DAM.quad(stone, CONC, pts if t > 0 else pts[::-1])
        n = round((s1-s0)/6)
        for k in range(n):
            p, q = s0+(s1-s0)*k/n, s0+(s1-s0)*(k+.5)/n
            DAM.quad(stone, 'd9c15c', [(p, .02, level(p)+.02), (q, .02, level(q)+.02), (q, -.14, level(q)+.02), (p, -.14, level(p)+.02)])
        for t in (-4.4, 3.8):
            # Kerb and rail on both edges.
            DAM.bar(stone, PALE, (s0, t+.3, h0+.3), (s1, t+.3, h1+.3), .7, .3)
            for h, w in ((1.35, .12), (.95, .07), (.62, .07)):
                DAM.bar(steel, 'b8bfc0', (s0, t+.3, h0+h), (s1, t+.3, h1+h), w, w, ends=False)
            n = round((s1-s0)/4)
            for k in range(n+1):
                s = s0+(s1-s0)*k/n
                b(steel, 'b8bfc0', s-.06, s+.06, t+.24, t+.36, level(s)+.3, level(s)+1.3)
    # Girders below the road between the piers.
    for i in range(15):
        a = SPILL+i*PITCH+2.4
        for t in (-3.6, -1.2, 1.2, 3.4):
            b(stone, SHADE, a, a+PITCH-4.8, t-.3, t+.3, ROAD-2.7, ROAD-1.4)
    for s in range(6, 500, 30):
        h = level(s)
        DAM.block(steel, '59636a', s-.08, s+.08, -4.18, -4.02, h+.3, h+7.6)
        DAM.bar(steel, '59636a', (s, -4.1, h+7.6), (s, -2.1, h+7.9), .1, .1)
        b(glow, 'f1dfb4', s-.16, s+.16, -2.9, -2, h+7.72, h+7.84)


def plant(rng):
    b = DAM.block
    b(stone, CONC, PLANT, 472, -22, 20, FOOT, ROAD-.12)
    b(stone, STAIN, PLANT-.02, 472.02, -22.03, -22, 1.6, 2)
    # Paved lane on the river side and the brown yard on the lake side.
    n = 9
    for k in range(n):
        s0, s1 = PLANT+82*k/n, PLANT+82*(k+1)/n
        b(stone, '9d9789' if k % 2 else 'a49e90', s0, s1, -22, -4.7, ROAD-.12, ROAD+.12)
        b(stone, '8f8477' if k % 2 else '93887b', s0, s1, 4.5, 20, ROAD-.12, ROAD+.06)
    # Intake piers and racks on the lake side, with hatches in the pale edge.
    for i in range(9):
        s = PLANT+1.6+i*9.85
        b(stone, CONC, s-1.5, s+1.5, 20, 28.5, FOOT, ROAD-.5)
        if i < 8:
            b(steel, '39434a', s+1.5, s+8.4, 21, 21.4, -14, ROAD-1.4)
            for k in range(6):
                b(steel, '67737a', s+2+k*1.1, s+2.12+k*1.1, 21.4, 21.6, -5, ROAD-1.4)
    b(stone, 'c4bba6', PLANT, 472, 20, 28.5, ROAD-.5, ROAD)
    for k in range(6):
        b(steel, '7d8a80', PLANT+5+k*13.6, PLANT+15+k*13.6, 16.8, 19.4, ROAD, ROAD+.5)
    b(steel, 'a5563f', PLANT+5, PLANT+11, 16.6, 19.6, ROAD+.5, ROAD+1.6)
    b(steel, MINT, 466, 471.5, 17, 23, ROAD, ROAD+3)
    # Draft tube wall with openings on the river side, and the long roof on it.
    for i in range(4):
        s = PLANT+3.5+i*14.6
        for k in (0, 6.4):
            b(steel, '2f373b', s+k, s+k+5, -22.2, -22, -18.4, -12.5)
        b(stone, PALE, s-2.6, s-1.2, -23.4, -22, FOOT, ROAD)
        for k in range(4):
            x = s+k*2.9
            b(glow if rng.random() < .3 else steel, '71858c' if k % 2 else '667a82', x, x+2.1, -22.12, -22, 1.2, 4.6)
    b(stone, 'bdb5a5', PLANT, 449, -21.9, -13, ROAD, ROAD+3.4)
    b(stone, 'c6bdac', PLANT-.2, 449.2, -22.1, -12.8, ROAD+3.4, ROAD+3.7)
    for i in range(4):
        s = PLANT+4.4+i*13.6
        for t0, t1 in ((-20.6, -17.8), (-17.2, -14.4)):
            b(steel, 'b4c2bd', s, s+11.2, t0, t1, ROAD+3.7, ROAD+4)
    wall = DAM.bay((449, -13), (PLANT, -13))
    for k in range(17):
        wall.panel(glow if rng.random() < .15 else steel, rng.choice(['4c5f66', '566a71', '43565d']), 1+3.45*k, 1.9, ROAD+1.3, ROAD+2.6, .04)
    # Transformers in a row beside the road.
    for i in range(5):
        s = 421+i*4.6
        b(steel, '6b767a', s, s+3, -9.8, -6.6, ROAD+.12, ROAD+3.6)
        for k in range(3):
            b(steel, '59646a', s+.3+k, s+.6+k, -10.3, -9.8, ROAD+.6, ROAD+3)
            b(steel, 'b9b4a4', s+.4+k, s+.65+k, -8.3, -8.05, ROAD+3.6, ROAD+5)
        b(stone, PALE, s+3.6, s+3.9, -10.6, -6, ROAD+.12, ROAD+4.4)
    b(steel, TEAL, PLANT+.6, PLANT+5, 9.6, 15.8, ROAD, ROAD+3.2)
    b(steel, 'c5c8c2', PLANT+1.6, PLANT+4.8, 4.9, 8.6, ROAD, ROAD+2.6)
    # Small white block at the corner of the plant.
    b(stone, 'cbc6b8', 455, 467, -21.9, -16.8, ROAD, ROAD+4.6)
    b(steel, 'd5dedb', 454.7, 467.3, -22.2, -16.5, ROAD+4.6, ROAD+4.9)
    # Two long houses on the lake side with green roofs, joined to the portal.
    house(424.5, 450.6, 5.4, 13.2, ROAD, 7.4, rng, '8fa392')
    house(451.2, 465.4, 5.4, 13.2, ROAD, 7.4, rng, '9dbdb5')
    portal(rng)


def portal(rng):
    """Tall pale house that stands across the road at the end of the plant."""
    b, lo, top = DAM.block, ROAD+7.4, ROAD+13.4
    for t0, t1 in ((-14, -5.4), (5.4, 11)):
        b(stone, 'c9cdc6', 465.5, 475, t0, t1, ROAD-.6, lo)
    b(stone, 'cfd3cc', 465.5, 475, -14, 11, lo, top)
    for k in range(3):
        t0, t1 = -14.3+8.55*k, -14.3+8.55*(k+1)-.15
        b(steel, 'b9d0cc', 465.1, 475.4, t0, t1, top, top+.5)
    for s0, s1 in ((465.42, 465.5), (475, 475.08)):
        b(steel, '5f7f7c', s0, s1, -13, 10, lo+.5, lo+1.1, False)
        for k in range(8):
            t = -12.6+2.85*k
            b(glow if rng.random() < .25 else steel, '52676c', s0, s1, t, t+1.9, lo+2.4, lo+4.4, False)
    for t in (-9, 0, 9):
        b(glow, 'f1dfb4', 469.6, 470.6, t/2-.3, t/2+.3, lo-.1, lo-.01)


def house(s0, s1, t0, t1, lo, h, rng, roof):
    b = DAM.block
    b(stone, 'cbc6b8', s0, s1, t0, t1, lo, lo+h)
    b(stone, 'd9ddd5', s0-.35, s1+.35, t0-.35, t1+.35, lo+h, lo+h+.5)
    b(steel, roof, s0+.3, s1-.3, t0+.3, t1-.3, lo+h+.5, lo+h+.62)
    n = round((s1-s0)/3.4)
    w = (s1-s0)/n
    for k in range(n):
        for z in (1.2, 4.4):
            for t, d in ((t0-.06, 0), (t1, 0)):
                c = rng.choice(['4d626a', '586e76', '435860'])
                b(glow if rng.random() < .2 else steel, c, s0+w*k+.7, s0+w*k+w-.7, t, t+.06, lo+z, lo+z+2)
                b(stone, PALE, s0+w*k+.5, s0+w*k+w-.5, t-.08 if t < t1 else t, t+.02 if t < t1 else t+.14, lo+z-.16, lo+z)
        b(stone, PALE, s0+w*k-.2, s0+w*k+.2, t0-.16, t0, lo, lo+h)
        b(stone, PALE, s0+w*k-.2, s0+w*k+.2, t1, t1+.16, lo, lo+h)


def banks():
    b, end = DAM.block, DAM.length
    b(stone, CONC, -14, SPILL-2.4, -13.5, 29, FOOT, ROAD-.6)
    b(stone, STAIN, -14, SPILL-2.4, -13.6, 29.1, ROAD-.6, ROAD-.3)
    b(stone, CONC, 472, end+4, -20, -4.6, FOOT, ROAD+.1)
    b(stone, CONC, 472, end+4, 4.4, 28, FOOT, ROAD+.1)
    b(stone, CONC, 470, end+4, -4.6, 4.4, FOOT, ROAD-1.4)
    # Gate keeper's cabin on the south bank, clear of the road.
    b(stone, 'cbc6b8', -8, -2, 7, 12, ROAD-.3, ROAD+3)
    b(stone, '8a8f8c', -8.5, -1.5, 6.5, 12.5, ROAD+3, ROAD+3.3)
    b(glow, 'e6d2a2', -7, -3, 6.94, 7, ROAD+1, ROAD+2.3)


if __name__ == '__main__':
    start()
    mats = stone, steel, glow = kit.finishes('Dam concrete')
    rng = Random(1973)
    spillway(rng)
    road()
    plant(rng)
    banks()
    export('dam-paldang', mats)
