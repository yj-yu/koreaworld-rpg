"""Majang lake suspension footbridge, Paju.

Metres, true orientation, centre of the mapped span. The map tags it as a
simple suspension bridge, so the ropes run in the deck and the hand rails,
without tall towers. The deck is 1.5 m wide with 18 m of glass floor in the
middle. Bank levels follow the terrain data. Sag, portals and rail details
are estimates.
"""
from math import hypot
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_peace_paju_odusan as kit
from gen_hero_lake_ilsan_goyang import beam
from gen_hero_peace_paju_odusan import export, start

WEST, EAST = (-66, -82), (66, 82)
SPAN = hypot(132, 164)
U = 132/SPAN, 164/SPAN
STEEL, ROPE, DARK, CONCRETE = 'a9b0b3', '7c8589', '4b5357', 'aaa69c'
PANELS = 84


def level(s):
    """Deck height along the span. West landing 14.0, east 8.6, sag 3 m."""
    t = min(1, max(0, s/SPAN))
    return 14-5.4*t-12*t*(1-t)


def at(s, side, h=0, base=None):
    x, y = WEST
    return (x+U[0]*s-U[1]*side, y+U[1]*s+U[0]*side, (level(s) if base is None else base)+h)


def block(mat, color, s0, s1, a, b, lo, hi):
    """Box in bridge coordinates with absolute heights."""
    p = [at(s0, a, 0, 0), at(s1, a, 0, 0), at(s1, b, 0, 0), at(s0, b, 0, 0)]
    kit.solid(mat, color, [(q[0], q[1]) for q in (p if b > a else p[::-1])], lo, hi, bottom=True)


def deck(rng):
    step = SPAN/PANELS
    for i in range(PANELS):
        a, b = i*step, (i+1)*step
        mid = (a+b)/2
        clear = abs(mid-SPAN/2) < 9
        # Cross beam, edge ropes and the two under-deck ropes.
        beam(steel, DARK, at(a, -1.05, -.14), at(a, 1.05, -.14), .14, .16)
        for side in (-.98, .98):
            beam(steel, STEEL, at(a, side, .03), at(b, side, .03), .13, .2, ends=False)
        for side in (-.45, .45):
            beam(steel, ROPE, at(a, side, -.2), at(b, side, -.2), .07, .07, ends=False)
        if clear:
            for k in (-.75, 0, .75):
                beam(steel, 'c3c9ca', at(a, k, .03), at(b, k, .03), .07, .05, ends=False)
            beam(steel, 'c3c9ca', at(a, -.75, .03), at(a, .75, .03), .07, .05)
            steel.face('6fa0a8', [at(a, -.72, .02), at(b, -.72, .02), at(b, .72, .02), at(a, .72, .02)])
        else:
            n = 5
            for k in range(n):
                p, q = a+(b-a)*k/n, a+(b-a)*(k+.93)/n
                wood.face(rng.choice(['8a6f55', '94785c', '7f664e', '9b8064']),
                          [at(p, -.78, .02), at(q, -.78, .02), at(q, .78, .02), at(p, .78, .02)])
        # Open steel grating on both edges and the underside.
        for s0, s1 in ((-.92, -.78), (.78, .92)):
            wood.face('6b7376', [at(a, s0, .01), at(b, s0, .01), at(b, s1, .01), at(a, s1, .01)])
        wood.face('5d5a52', [at(a, -.92, -.06), at(a, .92, -.06), at(b, .92, -.06), at(b, -.92, -.06)])
        for side in (-1, 1):
            post(a, side)
            for h, w, c in ((1.4, .09, ROPE), (1.05, .035, STEEL), (.8, .025, ROPE), (.55, .025, ROPE), (.3, .025, ROPE)):
                k = side*(1+.09*h/1.4)
                beam(steel, c, at(a, k, h), at(b, k, h), w, w, (0, 1, 3) if h < 1.3 else (0, 1, 2, 3), ends=False)
        if i % 6 == 3:
            for side in (-1, 1):
                x = at(a, side*.93, .16)
                glow.box('f3dfb2', x[0], x[1], .1, .1, x[2], x[2]+.09)


def post(s, side):
    """Rail post leaning slightly outward."""
    lo = [at(s+d, side*k, .03) for d, k in ((-.035, .98), (.035, .98), (.035, 1.05), (-.035, 1.05))]
    hi = [at(s+d, side*k, 1.44) for d, k in ((-.035, 1.06), (.035, 1.06), (.035, 1.13), (-.035, 1.13))]
    order = range(4) if side > 0 else range(3, -1, -1)
    lo, hi = [lo[i] for i in order], [hi[i] for i in order]
    for i in range(4):
        steel.face(STEEL, [lo[i-1], lo[i], hi[i], hi[i-1]])
    steel.face(STEEL, hi)


def bank(end, length, base):
    """Anchor block, landing with rails and an open portal over the deck."""
    s0, s1 = (-length, .4) if end == 0 else (SPAN-.4, SPAN+length)
    top = level(0 if end == 0 else SPAN)
    block(wood, CONCRETE, s0, s1, -2.6, 2.6, base, top+.02)
    n = int(length/.8)
    for i in range(n):
        p = s0+(s1-s0)*i/n
        q = p+(s1-s0)/n-.03
        wood.face('a59f92' if i % 2 else '9b9588', [at(p, -2.3, .04, top), at(q, -2.3, .04, top), at(q, 2.3, .04, top), at(p, 2.3, .04, top)])
    for side in (-1, 1):
        block(wood, 'bdb8ad', s0, s1, side*2.38-.18, side*2.38+.18, top, top+.3)
        for h in (.65, 1, 1.35):
            beam(steel, STEEL, at(s0, side*2.38, h, top), at(s1, side*2.38, h, top), .06, .06)
        for i in range(int(length/1.8)+1):
            p = min(s1-.1, s0+.05+1.8*i)
            block(steel, STEEL, p, p+.07, side*2.38-.035, side*2.38+.035, top+.3, top+1.35)
    # Portal legs with rope saddles, a plain cross beam and braces.
    p = -.9 if end == 0 else SPAN+.9
    for side in (-1, 1):
        block(wood, 'bdb8ad', p-.55, p+.55, side*1.75-.5, side*1.75+.5, top, top+.7)
        block(steel, 'c8cdce', p-.2, p+.2, side*1.75-.2, side*1.75+.2, top+.7, top+4.5)
        block(steel, DARK, p-.28, p+.28, side*1.75-.28, side*1.75+.28, top+1.25, top+1.6)
        far = p-4.6 if end == 0 else p+4.6
        near = 0 if end == 0 else SPAN
        beam(steel, ROPE, at(p, side*1.75, 1.5, top), at(near, side*1.1, 1.45, top), .1, .1)
        beam(steel, ROPE, at(p, side*1.75, 1.5, top), at(far, side*2.1, .15, top), .1, .1)
        block(wood, CONCRETE, far-.5, far+.5, side*2.1-.35, side*2.1+.35, top, top+.45)
        block(glow, 'f3dfb2', p-.12, p+.12, side*1.45-.08, side*1.45+.08, top+3.7, top+4)
        beam(steel, 'c8cdce', at(p, side*1.75, 3.5, top), at(p, side*.85, 4.3, top), .14, .14)
    block(steel, 'c8cdce', p-.17, p+.17, -2.3, 2.3, top+4.3, top+4.7)
    block(steel, '6c4b38', p-.12, p+.12, -1.5, 1.5, top+4.7, top+4.8)


if __name__ == '__main__':
    start()
    mats = wood, steel, glow = kit.finishes('Timber deck and concrete')
    deck(Random(220))
    bank(0, 13.5, -12)
    bank(1, 5, -6)
    export('sky-paju-majang-bridge', mats)
