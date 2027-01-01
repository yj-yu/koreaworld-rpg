"""Bucheon Arts Center: pale frame, warm concert hall box and finned lobby.

Metres, turned by meta.ry. Local x runs across the building, z along it to the
south, and the long lobby front faces the lawn in the west. The plan, the frame
around the roof, the two warm boxes, the ribbed hall roof and the grouping of
the west front (wide fins, dark bay, screen, close fins, clear corner) follow
an aerial view. The other fronts, storeys, doors and lighting are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit

WHITE, PALE, JOINT, WARM, WARM2 = 'e6e4de', 'd6d5cf', 'a5a6a3', 'c08e6c', 'ad7c5d'
GREY, DARK, INK, STONE = '8f9493', '5b6162', '2c3438', 'b3afa6'
BASE, DECK, FRAME, TOP = -4, 20.6, 25, 28.8
W, E, N, S = -25.4, 25.4, -53.5, 53.5
FLOORS = [0, 6, 10.5, 15, 19.5]
GLASS = ['405159', '4a5d66', '39484f', '52666f']


def box(k, c, x0, x1, z0, z1, lo, hi, mat=None):
    return k.box(mat or k.s, c, x0, x1, z0, z1, lo, hi)


def cladding(k, bay, u0, u1, lo, hi, w=3, h=2.2, tones=(WHITE, 'e2e0d9', 'eae8e3')):
    n, m = max(1, round((u1-u0)/w)), max(1, round((hi-lo)/h))
    du, dh = (u1-u0)/n, (hi-lo)/m
    for r in range(m):
        for c in range(n):
            bay.panel(k.s, k.rng.choice(tones), u0+c*du, du, lo+r*dh, lo+(r+1)*dh, .01)
    for r in range(1, m):
        bay.panel(k.s, JOINT, u0, u1-u0, lo+r*dh-.025, lo+r*dh+.025, .018)
    for c in range(1, n):
        bay.panel(k.s, JOINT, u0+c*du-.025, .05, lo, hi, .018)


def lobby_glass(k, bay, u0, u1, lit=.45, mod=2.4):
    """Set back curtain wall. The storey slabs show as dark lines."""
    n = round((u1-u0)/mod)
    du = (u1-u0)/n
    for lo, hi in zip(FLOORS, FLOORS[1:]+[FRAME-2.4]):
        for i in range(n):
            on = k.rng.random() < lit
            tint = k.rng.choice(['8a8676', '7d7c70', '94907f']) if on else k.rng.choice(GLASS)
            bay.panel(k.l if on else k.g, tint, u0+i*du, du, lo+.35, hi-.05, .02)
        bay.panel(k.s, '6d7474', u0, u1-u0, lo-.05, lo+.35, .05)
    for i in range(n+1):
        bay.panel(k.s, '848b8c', min(max(u0+i*du-.05, u0), u1-.1), .1, 0, FRAME-2.4, .09)


def west(k):
    """Front toward the lawn, from the wide fins in the north to the clear corner."""
    lo, hi = .1, FRAME-2.3
    inner = k.edge((W+1.4, N), (W+1.4, S))
    lobby_glass(k, inner, 0, S-N)
    u = lambda z: z-N
    fins = [(N+.5+i*2.45, .55) for i in range(10)] + [(-7.6+i*1.05, .16) for i in range(40)]
    for z, t in fins:
        low = 3.9 if -2 < z < 8 else lo
        box(k, WHITE if t > .3 else PALE, W, W+1.35, z, z+t, low, hi)
    for z in (N, S-1.4):
        box(k, WHITE, W, W+1.45, z, z+.4, BASE, hi)
    # Dark bay and the large screen, shown as a plain dim panel.
    inner.ledge(k.s, DARK, u(-28.6), 2.2, lo, hi, .7)
    inner.ledge(k.s, '3c4346', u(-26), 17.6, 4.2, 20, 1.3)
    inner.panel(k.l, '3f5a78', u(-25.5), 16.6, 4.7, 19.5, 1.34)
    for i in range(1, 8):
        inner.panel(k.s, '35404c', u(-25.5)+i*16.6/8, .03, 4.7, 19.5, 1.36)
    # Entrance hood and glass doors under the close fins.
    box(k, WHITE, W-3.4, W+1.4, -2.4, 8.4, 3.4, 3.9)
    box(k, 'f2e6c8', W-3, W+1, -1.8, 7.8, 3.34, 3.42, k.l)
    for z in (-2.2, 7.9):
        box(k, WHITE, W-3.2, W-2.9, z, z+.3, BASE, 3.4)
    doors(k, inner, u(-1.4), 8.8, 5)
    # Clear corner in the south, only thin mullions.
    for i in range(8):
        inner.ledge(k.s, 'c9ccca', u(35.6)+i*2.45, .14, lo, hi, .35)
    for h in FLOORS[1:]:
        inner.ledge(k.s, 'c9ccca', u(34.8), S-34.8, h-.15, h+.15, .3)
    # Soffit lights below the frame.
    for i in range(20):
        z = N+3+i*5.3
        box(k, 'f2e6c8', W+.5, W+.9, z, z+.4, hi-.02, hi+.02, k.l)


def doors(k, bay, u, w, leaves):
    du = w/leaves
    for i in range(leaves):
        a = u+i*du
        bay.panel(k.l, '9c9682', a, du, .05, 3.1, .12)
        for b in (a, a+du/2-.04, a+du-.08):
            bay.ledge(k.s, 'b9bdbb', b, .08, 0, 3.15, .2)
        bay.ledge(k.s, 'b9bdbb', a, du, 2.4, 2.5, .2)
        for b in (a+du/2-.2, a+du/2+.15):
            bay.ledge(k.s, 'e2e4e2', b, .05, .9, 1.7, .28)
    bay.ledge(k.s, 'b9bdbb', u, w, 3.05, 3.2, .24)


def fronts(k):
    """South, east and north fronts. Clad walls with tall window slots."""
    south, east, north = k.edge((W, S), (E, S)), k.edge((E, S), (E, N)), k.edge((E, N), (W, N))
    corner = 13.5
    cladding(k, south, corner, E-W, 0, FRAME)
    lobby_glass(k, k.edge((W+1.4, S-1), (W+corner, S-1)), 0, corner-1.4)
    box(k, WHITE, W+corner-.5, W+corner, S-1.1, S, BASE, FRAME-2.3)
    for i in range(6):
        box(k, 'c9ccca', W+1.4+i*2.4, W+1.55+i*2.4, S-1, S-.5, 0, FRAME-2.4)
    for i in range(5):
        a = corner+4+i*6.6
        k.glazing(south, a, a+2.6, 6.4, 19.2, 2, 5, .35, depth=.1)
        south.ledge(k.s, WHITE, a-.25, .25, 6.1, 19.5, .4)
        south.ledge(k.s, WHITE, a+2.6, .25, 6.1, 19.5, .4)
    k.glazing(south, corner+3, corner+31, .2, 3.6, 10, 1, .5, depth=.1)
    south.ledge(k.s, WHITE, corner+2.4, 29.2, 3.9, 4.3, 1.5)
    cladding(k, north, E-W-9, E-W, 0, FRAME)
    for bay, a0, a1, top in ((east, 0, 75.5, FRAME), (north, 0, E-W-9, 23)):
        cladding(k, bay, a0, a1, 0, top)
        for i in range(int((a1-a0-6)/8.2)):
            a = a0+5+i*8.2
            for lo in FLOORS[1:]:
                if k.rng.random() < .75:
                    k.glazing(bay, a, a+3.4, lo+.9, lo+3, 2, 1, .35, depth=.1)
                    bay.ledge(k.s, WHITE, a-.15, 3.7, lo+.7, lo+.9, .25)
    # Loading doors on the street side.
    for i in range(3):
        a = 48+i*6.2
        east.panel(k.s, GREY, a, 5, 0, 4.4, .09)
        for h in range(1, 9):
            east.panel(k.s, '7d8281', a, 5, h*.5, h*.5+.05, .1)
        east.ledge(k.s, WHITE, a-.3, 5.6, 4.4, 4.7, 1)
    # Lower stair and service block in the northeast.
    for b in box(k, STONE, E, E+4.2, -50, -23, BASE, 21.5):
        cladding(k, b, 0, b.width, 0, 21.4, 2.6, 2.2, ('c2beb6', 'bcb8b0', 'c7c4bc'))
        if b.width > 10:
            for i in range(4):
                b.panel(k.g, '475960', 3+i*6, 1, 2, 19.5, .09)


def frame(k):
    """The pale frame stands around the lower roof deck."""
    hi, lo = FRAME, FRAME-2.4
    box(k, WHITE, W, W+2.1, N, S, lo, hi)
    box(k, WHITE, W+1.4, W+2.1, N, S, DECK, lo)
    box(k, WHITE, W+2.1, E, S-2, S, DECK, hi)
    box(k, WHITE, E-1.6, E, -22, S-2, DECK, hi)
    box(k, WHITE, W+2.1, W+9, N, N+1.8, DECK, hi)
    box(k, PALE, W+9, E, N, N+.6, DECK, 23)
    box(k, PALE, E-.6, E, N+.6, -22, DECK, 23)
    box(k, '6d6c68', W+1.4, E, N, S, 19.6, DECK)
    south = k.edge((W, S), (E, S))
    for u in (13.4, 25.8, 38.2):
        south.panel(k.s, JOINT, u, .05, lo, hi, .07)
    long = k.edge((W, N), (W, S))
    for i in range(1, 18):
        long.panel(k.s, JOINT, i*5.95, .04, lo, hi, .01)


def ring(k, x0, x1, z0, z1, hi, inside, t=.9):
    """Warm walled box with a parapet around a sunken roof."""
    box(k, WARM2, x0+t, x1-t, z0+t, z1-t, DECK, inside)
    for a, b, c, d in ((x0, x1, z0, z0+t), (x0, x1, z1-t, z1), (x0, x0+t, z0+t, z1-t), (x1-t, x1, z0+t, z1-t)):
        box(k, WARM, a, b, c, d, DECK, hi)
    for a, b in (((x0, z0), (x0, z1)), ((x0, z1), (x1, z1)), ((x1, z1), (x1, z0)), ((x1, z0), (x0, z0))):
        bay = k.edge(a, b)
        n = round(bay.width/1.5)
        for i in range(n):
            bay.panel(k.s, k.rng.choice([WARM, 'c69573', 'b98663', 'bd8a68']), i*bay.width/n, bay.width/n, DECK, hi, .02)


def roof(k):
    x0, x1, z0, z1 = -16.7, 17.1, -16.6, 42.6
    ring(k, x0, x1, z0, z1, TOP, 26.8)
    # Raised ribs across the hall roof with darker gutters between them.
    n = 8
    for i in range(n):
        z = z0+1.6+i*6.3
        box(k, '848983', x0+1.2, x1-3.2, z, z+4.1, 26.8, 28.2)
        box(k, '6a6f6a', x0+1.4, x1-3.4, z+.3, z+3.8, 28.2, 28.3)
        box(k, 'cfcfca', x0+1.2, x1-3.2, z, z+.16, 28.2, 28.42)
        box(k, 'c9c7c0', x1-3, x1-1.2, z+4.2, z+6, 26.8, 27.8)
    box(k, 'aaa79e', x0+1.2, x1-1.2, z1-7.4, z1-3.4, 26.8, 27.2)
    for i in range(16):
        box(k, DARK, x0+1.5+i*1.95, x0+2.7+i*1.95, z1-3, z1-1.3, 26.8, 27.9)
    ring(k, -15, 14.5, -51.4, -38, 26.6, 23.6)
    for i in range(3):
        box(k, WARM2, -9+i*6, -8.5+i*6, -50, -40, 23.6, 26)
    # Plant between the two boxes: fans, air handling units and white ducts.
    for x, z, w, d, h in ((-18, -36, 5, 6.5, 3.2), (-11, -35, 4, 4, 2.2), (-5.5, -36, 5.5, 5, 2.4), (1.5, -36, 5.5, 5, 2.6), (9, -36.5, 6, 9, 3.4), (-9, -28, 7, 3, 1.6), (0, -27, 8, 3, 1.6), (18.6, -48, 4, 9, 2)):
        box(k, 'cdd0ce', x, x+w, z, z+d, DECK, DECK+h)
        box(k, INK, x+.4, x+w-.4, z+.4, z+d-.4, DECK+h, DECK+h+.05)
    for x0_, x1_, z0_, z1_ in ((-6, 8.5, -30.5, -29.4), (7.4, 8.5, -30.5, -20), (19, 20, -14, 12), (20, 21.8, -14, -12.8), (19, 21.6, 11, 12), (19, 20, 18, 34), (-21, -19.8, 30, 48), (-21, -18, 47, 48.2)):
        box(k, 'dcdedb', x0_, x1_, z0_, z1_, DECK+.8, DECK+1.9)
    for i in range(9):
        box(k, '4d5553', -14+i*3.1, -11.8+i*3.1, -23.6, -19.2, DECK, DECK+1.5)


if __name__ == '__main__':
    k = Kit('Arts center', 2023, (.78, .62, .38))
    box(k, '9b9c98', W+1.4, E, N, S-1, BASE, 19.6)
    box(k, STONE, W-1.2, W+1.5, N, S, BASE, .06)
    box(k, STONE, W+1.5, W+13.5, S-1, S+.4, BASE, .06)
    west(k)
    fronts(k)
    frame(k)
    roof(k)
    k.save('bucheon-arts-center')
