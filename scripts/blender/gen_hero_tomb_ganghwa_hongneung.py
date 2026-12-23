"""Hongneung, the hillside tomb of King Gojong of Goryeo on Ganghwa Island.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-ganghwa-hongneung.
Three stone faced terraces step down the steep slope: on top a mound only about
four metres across, on the second two facing pairs of small guards, a new
offering table, the stele of 1867 and four loose railing posts, and on the
third the empty site of a ritual hall (Academy of Korean Studies). The spot, the
turn and the front edges of the terraces were read off a satellite picture of the
small clearing high on the slope. Heights and the stones are estimates.
"""
from joseon_tomb_kit import (GRANITE, GRANITE_DARK, GRASS, STONE, TURF, Bay, Court, Ground, at, cos, make, pi,
                             shade, sin, solid_at, tube, walk)

GROUND = Ground(-30, -40, [
    [3.8, -0.4, -4.3, -7.7, -9.8, -11, -11.6], [4.9, 1, -2.6, -5.7, -7.8, -9.1, -10],
    [5.8, 2.1, -1.3, -3.8, -5.7, -7.1, -8], [6.3, 3.1, 0.2, -2.2, -3.6, -4.7, -5.4],
    [7.4, 4.4, 2, 0, -1.2, -2, -2.4], [9.3, 6.9, 4.7, 3.1, 2, 1.3, 1], [12.2, 10.4, 8.5, 6.9, 5.9, 5.4, 5.1],
    [16.3, 15, 13.4, 11.8, 10.9, 10.4, 9.7], [21.3, 20.2, 19, 17.8, 16.5, 15.2, 14]])
# Front edge, back edge and half width of each terrace. The turf leans with the slope.
LEVELS = ((2.4, 11.4, 8.8), (-8.2, 2.4, 9.0), (-16.6, -8.2, 8.0))
TILT, LEAN = -.13, .1
BASE = [max(GROUND(w*i/4, f+(b-f)*j/4)-TILT*w*i/4-LEAN*(f+(b-f)*j/4) for i in range(-4, 5) for j in range(5))+.06
        for f, b, w in LEVELS]


STEPS = 5.2


def surf(k, x, y):
    return BASE[k]+TILT*x+LEAN*y


def rubble(stone, p, q, lo, hi):
    """Dry wall of uneven blocks, visible side to the right of p to q."""
    bay, z, r = Bay(p, q), lo, 0
    while z < hi-.05:
        h = min(.42, hi-z)
        n = max(2, round(bay.width/(.8+.25*(r % 3))))
        for i in range(n):
            a = bay.width*(i+(.3 if r % 2 and i else 0))/n
            b = bay.width*(i+1+(.3 if r % 2 and i < n-1 else 0))/n
            bay.panel(stone, shade('8f887b', .13), a, b-a-.02, z, z+h-.02, .05+.03*((i+r) % 2))
        z, r = z+h, r+1
    bay.panel(stone, '5d584e', 0, bay.width, lo-1, hi, .01)


def terraces(stone):
    for k, (f, b, w) in enumerate(LEVELS):
        for i in range(2):
            for j in range(4):
                y0, y1 = f+(b-f)*i/2, f+(b-f)*(i+1)/2
                x0, x1 = -w+w*j/2, -w+w*(j+1)/2
                stone.face(shade(TURF, .025), [(x, y, surf(k, x, y)) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
        under = lambda x: surf(k+1, x, f) if k < 2 else GROUND(x, f)-.5
        n = 6
        for i in range(n):
            x0, x1 = -w+2*w*i/n, -w+2*w*(i+1)/n
            rubble(stone, (x0, f), (x1, f), min(under(x0), under(x1))-.1, surf(k, (x0+x1)/2, f)-.1)
        for s in (-1, 1):
            # The side walls die into the hill toward the back.
            for i in range(3):
                y0, y1 = f+(b-f)*i/3, f+(b-f)*(i+1)/3
                z = surf(k, s*w, (y0+y1)/2)
                low = min(GROUND(s*w, y0), GROUND(s*w, y1), z-.4)-.2
                rubble(stone, *(((w, y0), (w, y1)) if s > 0 else ((-w, y1), (-w, y0))), low, z)
        n = 11
        for i in range(n):
            x = -w+2*w*(i+.5)/n
            z = surf(k, x, f)
            stone.box(shade(GRANITE, .1), x, f+.18, 2*w/n-.03, .4, z-.35, z+.05)
        walk([(-w, f), (w, f), (w, b), (-w, b)], surf(k, 0, 0), LEAN, 0, TILT, 0)
        # Rough steps beside the axis.
        z, foot = surf(k, STEPS, f), under(STEPS)
        m = max(3, round((z-foot)/.2))
        for i in range(m):
            h = foot+(z-foot)*(m-i)/m
            stone.box(shade('8f887b', .1), STEPS, f-.32*(i+.5), 1.7, .34, foot-.6, h)
        walk([(STEPS-.85, f), (STEPS+.85, f), (STEPS+.85, f-.32*m), (STEPS-.85, f-.32*m)], z, (z-foot)/(.32*m), f)
    # Turf cut behind the mound.
    b, w = LEVELS[0][1:]
    for j in range(4):
        x0, x1 = -w+w*j/2, -w+w*(j+1)/2
        stone.face(shade(GRASS, .03), [(x0, b, surf(0, x0, b)), (x1, b, surf(0, x1, b)), (x1, b+3, GROUND(x1, b+3)-.3), (x0, b+3, GROUND(x0, b+3)-.3)])
    for s in (-1, 1):
        p = [(s*w, b, surf(0, s*w, b)-3), (s*w, b+3, GROUND(s*w, b+3)-3), (s*w, b+3, GROUND(s*w, b+3)-.3), (s*w, b, surf(0, s*w, b))]
        stone.face(GRASS, p if s > 0 else p[::-1])


def mound(court, stone):
    """Twelve sided kerb of low slabs under a small turf dome."""
    x, y, z = court.x, court.y, court.z
    ring = [(x+2.25*cos(pi*(2*i+1)/12), y+2.25*sin(pi*(2*i+1)/12)) for i in range(12)]
    for i, (p, q) in enumerate(zip(ring, ring[1:]+ring[:1])):
        bay = Bay(p, q)
        bay.panel(stone, shade(STONE, .07), .02, bay.width-.04, z-.3, z+.46)
        bay.panel(stone, shade(GRANITE_DARK), 0, bay.width, z+.46, z+.62, .1)
        stone.face(TURF, [(*p, z+.62), (*q, z+.62), (x, y, z+.72)])
    court.mound(stone, 1.35, 18, .55, 2.12)


def spot(k, x, y):
    """Small level frame on terrace k."""
    return Court(GROUND, x, y, 2.3, fit=surf(k, x, y), slope=0)


def build(wood, stone, paper):
    terraces(stone)
    mound(spot(0, -.2, 7.4), stone)
    # Offering table near the edge, where the picture shows one bright stone.
    table = spot(1, .9, -5.9)
    table.put(0, 0)
    stone.box('c9c5ba', 0, 0, 2.0, 1.2, -.3, .42)
    stone.box('d6d2c8', 0, 0, 2.15, 1.3, .42, .56)
    stone.box(GRANITE, 0, -1.2, .5, .45, -.3, .4)
    table.block(0, 0, 2.15, 1.3, .56)
    stele = spot(1, 0, .6)
    stele.put(0, 0)
    stone.box(GRANITE_DARK, 0, 0, 1.0, .6, -.3, .28)
    stone.box('a39d91', 0, 0, .56, .2, .28, 1.5)
    tube(stone, 'a39d91', [(0, 0, 1.5), (0, 0, 1.66)], [(.28, .1), (.14, .1)], 8)
    stele.block(0, 0, 1.0, .6, 1.6)
    at()
    for s in (-1, 1):
        for y in (-1.6, -4.6):
            spot(1, s*3.7, y).figure(stone, 0, 0, pi/2 if s > 0 else -pi/2, 1.55)
    # Four railing posts gathered at the side.
    for i in range(4):
        post = spot(1, -7.2, -4.6+.7*i)
        post.put(0, 0)
        stone.box(shade(STONE, .08), 0, 0, .25, .25, -.2, .62+.06*(i % 3))
        tube(stone, STONE, [(0, 0, .62), (0, 0, .92), (0, 0, 1.02)], [(.11, .11), (.12, .12), (.03, .03)], 6)
    at()
    solid_at(-7.4, -7.0, -4.8, -2.3, surf(1, -7.2, -3.5)+1)
    # Rough base stones mark where the hall is thought to have stood.
    for x in (-3.2, 0, 3.2):
        for y in (-14.4, -10.4):
            z = surf(2, x, y)
            stone.box(shade('8f887b', .1), x, y, .6, .55, z-.3, z+.1)
    # Visitor notice, plain, with a dim lamp under its roof, where the path comes in.
    x, y = 10.6, -14.6
    g = GROUND(x, y)
    for s in (-1, 1):
        wood.box('6b5140', x+s*.8, y, .12, .12, g-.8, g+1.9)
    wood.box('6b5140', x, y, 1.9, .1, g+.75, g+1.75)
    Bay((x-.72, y-.05), (x+.72, y-.05)).panel(stone, 'cfcabd', 0, 1.44, g+.85, g+1.6, .02)
    wood.box('4b3b30', x, y, 2.1, .6, g+1.9, g+2.0)
    paper.box('d8c9a0', x, y-.16, 1.2, .1, g+1.82, g+1.9)
    solid_at(x-.95, x+.95, y-.1, y+.1, max(g+2, .1))
    # The lowest wall is too high to climb except by the steps.
    f, _, w = LEVELS[2]
    if max(surf(2, x, f)-GROUND(x, f) for x in (-w, 0, w)) > .5:
        solid_at(-w, STEPS-.9, f-.1, f+.3, max(.1, surf(2, 0, f)))
        solid_at(STEPS+.9, w, f-.1, f+.3, max(.1, surf(2, w, f)))


if __name__ == '__main__':
    make('tomb-ganghwa-hongneung', build)
