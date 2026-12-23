"""Main hall of Jeondeungsa: three by three bays, rich brackets, lifted eaves.

The hall is drawn facing local -y and turned a little east of south.
Bays, roof form, rubble terrace, bulging columns, two outer bracket steps,
double eaves and the crouching figures under the corners are documented.
Metre sizes, joinery and colours are estimates.
"""
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import (
    JADE, OCHRE, OXIDE, Bay, Roof, Site, Vector, flight, frame, masonry, post, prism, rect, save, shade, start)

SPIN = .2
XS, YS = (-4.75, -1.75, 1.75, 4.75), (-4.3, -1.5, 1.5, 4.3)
TER, HEAD = 1.35, 4.55            # Terrace top and the top of the columns.
PLATE = HEAD+1.35                 # Top of the brackets.
WOOD, WHITE = '6f4334', 'c9c2b0'
r = Random(178)


def terrace(stone, site):
    w, d = 13.4, 12.6
    plan = rect(0, 0, w, d)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        masonry(stone, Bay(a, b), (0, 0, 0), -2.2, TER-.2, course=.4, stone=.66, tones=['8b8576', '9b9484', '77726a', 'a59d8b', '837b6b'])
        masonry(stone, Bay(a, b), (0, 0, 0), TER-.2, TER, course=.2, stone=1.5, tones=['aaa292', 'b3ab9b', '9f9888'])
    n = 9
    for i in range(n):
        for j in range(n):
            x, y = -w/2+w*i/n, -d/2+d*j/n
            stone.face(shade('9c9482', r.uniform(.88, 1.06)), [(x, y, TER), (x+w/n, y, TER), (x+w/n, y+d/n, TER), (x, y+d/n, TER)])
    site.block(plan, TER)
    site.floor(plan, TER)
    flight(stone, site, (0, -d/2), (0, -1), 3., TER, -.06, .33)
    for s in (-1, 1):
        prism(stone, 'a39b8b', (s*1.68, -d/2, TER-.12), (s*1.68, -d/2-2.65, 0), .32, .28)
        prism(stone, '8f8878', (s*1.68, -d/2, TER-.5), (s*1.68, -d/2-2.65, -.45), .3, .46)


def lattice(wood, lamps, bay, x, w, lo, hi):
    """One door leaf: a plank foot, warm paper and slanting glazing bars."""
    bay.panel(wood, WOOD, x, w, lo, hi, .02)
    foot = lo+.55
    bay.panel(wood, JADE, x+.07, w-.14, lo+.08, foot-.06, .05)
    a, b, h = x+.08, x+w-.08, hi-.08
    bay.panel(lamps, 'c9b68e', a, b-a, foot, h, .035)
    pitch, t = .37, .028
    for sign in (1, -1):
        k = foot-(b-a)
        while k < h:
            k += pitch
            pts = []
            for u in (0, b-a):
                pts.append((u, k+u if sign == 1 else k+(b-a)-u))
            (u0, z0), (u1, z1) = pts
            # Clip the bar to the leaf.
            m = (z1-z0)/(u1-u0)
            lo_u, hi_u = sorted(((foot-z0)/m, (h-z0)/m))
            u0c, u1c = max(0, lo_u), min(b-a, hi_u)
            if u1c-u0c < .06:
                continue
            q = [(u0c, z0+m*u0c), (u1c, z0+m*u1c)]
            quad = [bay.at(a+u, min(h, z+s), .06) for (u, z), s in ((q[0], -t), (q[1], -t), (q[1], t), (q[0], t))]
            wood.face('7d5a3c', quad)
    for k in (lo, foot-.05, hi-.08):
        bay.panel(wood, OXIDE, x, w, k, k+.08, .075)
    for u in (x, x+w-.075):
        bay.panel(wood, OXIDE, u, .075, lo, hi, .08)


def walls(wood, lamps):
    plan = [(XS[0], YS[0]), (XS[-1], YS[0]), (XS[-1], YS[-1]), (XS[0], YS[-1])]
    stops = [[x-XS[0] for x in XS], [y-YS[0] for y in YS], [x-XS[0] for x in XS], [y-YS[0] for y in YS]]
    sill, lintel = TER+.42, HEAD-.62
    for side, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay, cut = Bay(a, b), stops[side]
        bay.panel(wood, '4a2f26', 0, bay.width, TER, HEAD)
        bay.ledge(wood, OXIDE, 0, bay.width, TER+.14, sill, .1)
        bay.ledge(wood, OXIDE, 0, bay.width, lintel, lintel+.2, .1)
        for i, (p, q) in enumerate(zip(cut, cut[1:])):
            p, q = p+.24, q-.24
            w = q-p
            front_side = (side == 1 and i == 0) or (side == 3 and i == 2)
            if side == 0:
                n = 4
                for k in range(n):
                    lattice(wood, lamps, bay, p+w*k/n, w/n, sill, lintel)
            elif front_side:
                for k in range(2):
                    lattice(wood, lamps, bay, p+.45+(w-.9)*k/2, (w-.9)/2, sill, lintel)
                for u in (p, q-.42):
                    bay.panel(wood, WHITE, u, .42, sill, lintel, .03)
            else:
                # Planks below, plaster between timber rails above.
                n = 6
                for k in range(n):
                    bay.panel(wood, shade(WOOD, r.uniform(.85, 1.1)), p+w*k/n, w/n-.025, sill, sill+1.1, .03)
                bay.panel(wood, WHITE, p, w, sill+1.2, lintel, .03)
                bay.panel(wood, OXIDE, p, w, sill+1.1, sill+1.22, .08)
                bay.panel(wood, OXIDE, p+w/2-.07, .14, sill+1.2, lintel, .07)
            bay.panel(wood, WHITE, p, w, lintel+.2, HEAD-.24, .03)


def bracket(wood, x, y, out):
    """Two outward steps of curved arms, each with a cross arm on its end."""
    out = Vector(out)
    side = Vector((-out.y, out.x))
    c = Vector((x, y))
    z = HEAD+.24
    wood.box(OCHRE, x, y, .36, .36, z-.02, z+.16)
    for k, (reach, tone) in enumerate(((.42, JADE), (.78, '6c8a5e'), (1.02, OXIDE))):
        a, b = c-out*.2, c+out*reach
        h = z+.16+k*.27
        prism(wood, tone, (*a, h), (*b, h+(.09 if k < 2 else -.1)), .13, .2, 0, .8)
        tip = c+out*(reach-.12)
        if k < 2:
            half = .42-.05*k
            p, q = tip-side*half, tip+side*half
            prism(wood, JADE if k else '4d7264', (*p, h+.19), (*q, h+.19), .11, .13)
            for e in (p, tip, q):
                wood.box(OCHRE, e.x, e.y, .15, .15, h+.32, h+.4)
        half = .5-.08*k
        p, q = c-side*half, c+side*half
        prism(wood, '4d7264', (*p, h), (*q, h), .12, .17)


def frieze(wood):
    for y, out in ((YS[0], (0, -1)), (YS[-1], (0, 1))):
        for a, b in zip(XS, XS[1:]):
            for k in range(1, 3):
                bracket(wood, a+(b-a)*k/3, y, out)
        for x in XS[1:3]:
            bracket(wood, x, y, out)
    for x, out in ((XS[0], (-1, 0)), (XS[-1], (1, 0))):
        for a, b in zip(YS, YS[1:]):
            for k in ((1, 2) if b-a > 2.9 else (1,)):
                bracket(wood, x, a+(b-a)*k/(3 if b-a > 2.9 else 2), out)
        for y in YS[1:3]:
            bracket(wood, x, y, out)
    for x in (XS[0], XS[-1]):
        for y in (YS[0], YS[-1]):
            sx, sy = (1 if x > 0 else -1), (1 if y > 0 else -1)
            for d in ((sx, 0), (0, sy), (sx*.71, sy*.71)):
                bracket(wood, x, y, d)
    # Painted boards behind, tie beams below and the eave purlin on top.
    for w, d, lo, hi, tone in ((9.6, 8.7, HEAD+.24, PLATE, '7a4433'), (10., 9.1, HEAD-.22, HEAD+.04, JADE), (10.2, 9.3, HEAD+.04, HEAD+.24, '8d5a3c')):
        wood.box(tone, 0, 0, w, d, lo, hi)
    w, d = XS[-1]+.92, YS[-1]+.92
    for s in (-1, 1):
        prism(wood, JADE, (-w-.2, s*d, PLATE-.24), (w+.2, s*d, PLATE-.24), .2, .22)
        prism(wood, JADE, (s*w, -d-.2, PLATE-.24), (s*w, d+.2, PLATE-.24), .2, .22)


def figure(wood, x, y):
    """A plain crouching prop that seems to carry the corner rafter."""
    sx, sy = (1 if x > 0 else -1), (1 if y > 0 else -1)
    c = Vector((x+sx*.62, y+sy*.62))
    z = HEAD+.72
    tone = 'a5694a'
    post(wood, tone, c.x, c.y, [(z, .1), (z+.12, .17), (z+.36, .13), (z+.44, .07)], 8)
    post(wood, tone, c.x, c.y, [(z+.43, .05), (z+.5, .11), (z+.6, .1), (z+.66, .04)], 8)
    side = Vector((-sy, sx)).normalized()
    out = Vector((sx, sy)).normalized()
    for m in (-1, 1):
        hip, knee = c+side*m*.1, c+side*m*.2+out*.18
        prism(wood, tone, (*hip, z+.06), (*knee, z+.2), .1, .09)
        prism(wood, tone, (*knee, z+.2), (*(c+side*m*.17+out*.1), z-.05), .08, .08)
        prism(wood, tone, (*(c+side*m*.13), z+.36), (*(c+side*m*.2), z+.68), .07, .07)


def main():
    stone, wood, lamps = start((.36, .235, .11))
    site = Site(SPIN)
    frame(SPIN, (0, 0, 0), stone, wood, lamps)
    terrace(stone, site)
    walls(wood, lamps)
    for x in XS:
        for y in YS:
            if abs(x) < 4 and abs(y) < 4:
                continue
            stone.box('8f8979', x+.03, y, .78, .72, TER, TER+.13)
            post(wood, '7a3a2c', x, y, [(TER+.13, .235), (TER+1.2, .262), (HEAD, .205)], 10)
    frieze(wood)
    for x in (XS[0], XS[-1]):
        for y in (YS[0], YS[-1]):
            figure(wood, x, y)
    roof = Roof(7.55, 7.05, 4.75, .5, PLATE+.12, 9.7, 1.05, .5, 1.5)
    roof.build(wood, (XS[-1]+.95, YS[-1]+.95, PLATE), spacing=.52, rafters=.66)
    # Deep corner rafters end below the lifted tile corners.
    for sx in (-1, 1):
        for sy in (-1, 1):
            tip = Vector(roof.front(sx, 1, sy))-Vector((0, 0, .42))
            root = Vector((sx*(XS[-1]+.3), -sy*(YS[-1]+.3), PLATE-.05))
            prism(wood, OXIDE, root, root.lerp(tip, .97), .24, .26, 0, .85)
            prism(wood, WHITE, root.lerp(tip, .97), root.lerp(tip, .985), .2, .22)
    # A dark blank name board leans out under the front eave.
    wood.face('1f2326', [(-1.1, YS[0]-1.15, HEAD+.1), (1.1, YS[0]-1.15, HEAD+.1), (1.1, YS[0]-1.4, HEAD+.95), (-1.1, YS[0]-1.4, HEAD+.95)])
    for a, b in (((-1.1, HEAD+.1, 1.15), (1.1, HEAD+.1, 1.15)), ((-1.1, HEAD+.95, 1.4), (1.1, HEAD+.95, 1.4)),
                 ((-1.1, HEAD+.1, 1.15), (-1.1, HEAD+.95, 1.4)), ((1.1, HEAD+.1, 1.15), (1.1, HEAD+.95, 1.4))):
        p, q = [(x, YS[0]-d-.01, z) for x, z, d in (a, b)]
        prism(wood, OCHRE, p, q, .1, .1)
    site.block(rect(0, 0, 9.9, 9.), 9.6)
    save('ganghwa-jeondeungsa-daeungbojeon', site, stone, wood, lamps)


if __name__ == '__main__':
    main()
