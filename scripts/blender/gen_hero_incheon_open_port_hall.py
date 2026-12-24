"""Incheon Open Port Museum, the former Japan First Bank branch of 1899.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-open-port-hall.
Metres. Blender -Y faces the museum street to the northeast. The mapped
outline holds two houses: the granite bank hall, 14.8 m wide, and a white two
storey block beside it on +X. Front, dome, round dormers, balustrade and
downpipes are scaled from public photos, the hipped roof with a flat top from
a photo of the touch model at the door. Sides, back, depth of the roof and
the small rear house are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import (Bay, Finish, export, ngon, outline, pane, pierced,
                                                rect, shade, solid, start, surround, turned)

W, D, SHIFT = 14.8, 12.7, -3.3
STONE, LIGHT, JOINT = 'b9ad98', 'cbc0ac', '91877a'
WHITE, TIN, COPPER, PIPE, DOOR, DARK = 'e9e8e3', '7f9d8e', '4f6c62', '44615a', 'b56a2c', '2a3236'
SILL, HEAD, CORNICE, TOP = 1.45, 3.02, 4.5, 5.32


def joints(bay, lo, hi, step, a=0, b=None, gaps=(), out=.012):
    """Dressed stone joints with small tone changes, stopped at openings."""
    b, z, k = b or bay.width, lo, 0
    while z < hi-.05:
        cuts = [a]+[v for p, q, s, t in sorted(gaps) if s < z+step/2 < t for v in (p, q)]+[b]
        for p, q in zip(cuts[::2], cuts[1::2]):
            if q-p < .12:
                continue
            bay.panel(stone, JOINT, p, q-p, z, z+.03, out)
            u = p+(.0 if k % 2 else .45)
            while u < q-.1:
                w = min(q-u, .85+.35*rng.random())
                if rng.random() < .3 and w > .3:
                    bay.panel(stone, shade(STONE, rng.choice([.9, .95, 1.07])), max(u, p)+.02, w-.04, z+.03, min(z+step, hi), out-.004)
                if p+.1 < u < q-.1:
                    bay.panel(stone, JOINT, u, .022, z+.03, min(z+step, hi), out)
                u += w
        z, k = z+step, k+1


def window(bay, xc, w, lo, hi, lit):
    """Deep reveal, sash and an iron grille of round bars."""
    c = '9a8a6b' if lit else '46606a'
    pane(lamps if lit else sheen, [c]*2+['34444c']*2, bay, outline(xc, w, lo, hi, 0, 2), -.3)
    for z in (lo, (lo+hi)/2, hi-.07):
        bay.panel(stone, 'c9ccc4', xc-w/2, w, z, z+.07, -.25)
    bay.panel(stone, 'c9ccc4', xc-.03, .06, lo, hi, -.25)
    for k in range(6):
        bay.panel(sheen, '7d8d8f', xc-w/2+(k+.5)*w/6-.014, .028, lo, hi, -.06)
    for z in (lo+.3, hi-.3):
        bay.panel(sheen, '7d8d8f', xc-w/2, w, z, z+.035, -.05)


def balustrade(bay, a, b, holes):
    """Parapet field pierced by round openings, with coping and back."""
    lo, hi, t, r = CORNICE+.22, TOP-.14, .22, .15
    mid, step = (lo+hi)/2, (b-a)/holes
    for j in range(holes):
        c, h, k = a+(j+.5)*step, step/2, (hi-lo)/2
        ang = [pi/4*i for i in range(8)]
        ring = [(c+r*cos(v), mid+r*sin(v)) for v in ang]
        box = [(c+h*x, mid+k*y) for x, y in ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))]
        for i in range(8):
            n = (i+1) % 8
            pts = [box[i], box[n], ring[n], ring[i]]
            stone.face(LIGHT, [bay.at(*v) for v in pts])
            stone.face(shade(LIGHT, .8), [bay.at(*v, -t) for v in reversed(pts)])
            stone.face(shade(LIGHT, .6), [bay.at(*ring[i]), bay.at(*ring[n]), bay.at(*ring[n], -t), bay.at(*ring[i], -t)])


def hall():
    plan = rect(0, 0, W, D)
    faces = [Bay(plan[i], plan[(i+1) % 4]) for i in range(4)]
    solid(stone, shade(STONE, .85), rect(0, 0, W+.24, D+.24), -4, .3)
    m = W/2
    for i, bay in enumerate(faces):
        xs = [m+s*u for s in (-1, 1) for u in (2.68, 4.17, 5.66)] if i == 0 else \
            [] if i == 1 else [bay.width*(k+.5)/5 for k in range(5)]
        holes = [(x, .62, SILL, HEAD, 0) for x in xs]
        way = [(m, 1.7, .32, 3.2, 0)] if i == 0 else []
        pierced(stone, STONE, bay, .3, CORNICE-.18, holes+way, depth=.32, n=2)
        gaps = [(x-.55, x+.55, SILL-.2, HEAD+.25) for x in xs]+[(m-2, m+2, 0, 4) for _ in way]
        if i in (0, 2, 3):
            joints(bay, .3, 1.2, .3, 0, None, [(m-2, m+2, 0, 4) for _ in way])
            joints(bay, 1.46, 3.3, .37, 0, None, gaps)
            joints(bay, 3.42, CORNICE-.45, .3)
        for x in xs:
            window(bay, x, .62, SILL, HEAD, rng.random() < .35)
            # Flat stone frame with a raised outer edge.
            for u, w, z0, z1 in ((x-.53, .22, SILL-.06, HEAD+.24), (x+.31, .22, SILL-.06, HEAD+.24), (x-.31, .62, HEAD, HEAD+.24)):
                bay.panel(stone, LIGHT, u, w, z0, z1, .05)
            bay.ledge(stone, LIGHT, x-.56, 1.12, HEAD+.24, HEAD+.31, .1)
            for s in (-.42, .42):
                bay.ledge(stone, shade(LIGHT, .92), x+s-.09, .18, 1.08, 1.27, .12)
        # Sill course, string course, dentils and cornice run right round.
        for a, b in ((0, m-1.9), (m+1.9, bay.width)) if way else ((0, bay.width),):
            bay.ledge(stone, LIGHT, a, b-a, 1.27, 1.42, .16)
            bay.ledge(stone, LIGHT, a, b-a, 3.33, 3.42, .06)
        n = round(bay.width/.2)
        bay.panel(stone, shade(STONE, .72), 0, bay.width, CORNICE-.33, CORNICE-.17, .05)
        for k in range(n):
            bay.panel(stone, LIGHT, bay.width*(k+.2)/n, .11, CORNICE-.31, CORNICE-.19, .12)
        # Balustrade in fields of three openings between low piers.
        if i == 1:
            bay.panel(stone, LIGHT, 0, bay.width, CORNICE, TOP-.14, 0)
            continue
        ends = [(.55, 2.05, 3), (2.5, 4.0, 3), (4.35, 5.0, 1)]
        fields = ends+[(2*m-b, 2*m-a, c) for a, b, c in ends] if i == 0 else \
            [(.6+k*(bay.width-.95)/5, .6+(k+1)*(bay.width-.95)/5-.25, 3) for k in range(5)]
        at = 0
        for a, b, c in sorted(fields)+[(bay.width, bay.width, 0)]:
            if a-at > .02 and not (i == 0 and at > 4 and at < m):
                bay.ledge(stone, LIGHT, at, a-at, CORNICE+.2, TOP-.12, .06)
            if c:
                balustrade(bay, a, b, c)
            at = b
        for a, b in (((0, 5.4), (2*m-5.4, 2*m)) if i == 0 else ((0, bay.width),)):
            bay.ledge(stone, LIGHT, a, b-a, TOP-.14, TOP, .1)
            bay.panel(stone, LIGHT, a, b-a, CORNICE+.1, CORNICE+.23, .02)
            stone.face(LIGHT, [bay.at(a, TOP), bay.at(b, TOP), bay.at(b, TOP, -.24), bay.at(a, TOP, -.24)])
            back = Bay(bay.at(b, 0)[:2], bay.at(a, 0)[:2])
            back.panel(stone, shade(LIGHT, .8), 0, b-a, CORNICE, CORNICE+.24, .22)
            back.panel(stone, shade(LIGHT, .8), 0, b-a, TOP-.15, TOP, .22)
    for bay in faces:                            # narrow strips, one per side
        for z0, z1, o in ((CORNICE-.18, CORNICE-.08, .25), (CORNICE-.08, CORNICE+.1, .4)):
            for a, b in ((-o, bay.width/3), (bay.width/3, bay.width*2/3), (bay.width*2/3, bay.width+o)):
                bay.ledge(stone, LIGHT, a, b-a, z0, z1, o)
    # Blocked piers at the street corners and copper downpipes beside them.
    front = faces[0]
    for s in (-1, 1):
        u = 0 if s < 0 else W-.66
        for k in range(10):
            front.ledge(stone, LIGHT if k % 2 else STONE, u, .66, .3+k*.385+.015, .3+(k+1)*.385-.015, .1)
        x = m+s*6.56
        for z0, z1, w, o in ((.25, CORNICE-.5, .13, .22), (CORNICE-.95, CORNICE-.5, .3, .3), (CORNICE-.5, CORNICE-.2, .2, .26), (1.3, 1.45, .2, .27), (.25, .5, .19, .26)):
            front.ledge(sheen, PIPE, x-w/2, w, z0, z1, o)
        front.ledge(sheen, PIPE, x-.14, .28, CORNICE-.1, TOP-.35, .5)
        front.ledge(stone, LIGHT, u-.05, .76, CORNICE+.1, TOP+.06, .14)


def entrance():
    y = -D/2
    w, o, pier = 4.12, .5, .86
    front = Bay((-w/2, y-o), (w/2, y-o))
    m = w/2
    base = [(-w/2, y-o), (w/2, y-o), (w/2, y+.3), (-w/2, y+.3)]
    arch = (m, 1.66, .12, 2.18, 1)
    path = pierced(stone, STONE, front, 0, CORNICE-.1, [arch], depth=.55, n=16, start=pier, end=w-pier, back=-.12)[0]
    joints(front, .3, CORNICE-1.2, .38, pier, w-pier, [(m-1.2, m+1.2, 0, 3.5)], -.105)
    solid(stone, shade(STONE, .85), base, -4, .02)
    for s in (0, 1):
        a = 0 if s == 0 else w-pier
        x0, x1 = -w/2+a, -w/2+a+pier
        solid(stone, STONE, [(x0, y-o), (x1, y-o), (x1, y+.3), (x0, y+.3)], .3, CORNICE-.1)
        for k in range(8):                       # blocked pier faces
            z = 1.44+k*.33
            front.ledge(stone, LIGHT if k % 2 else shade(STONE, 1.05), a+.02, pier-.04, z+.015, z+.31, .05)
        joints(front, .3, 1.15, .28, a, a+pier)
        side = Bay((x1, y-o), (x1, y)) if s else Bay((x0, y), (x0, y-o))
        for k in range(8):
            side.panel(stone, LIGHT if k % 2 else shade(STONE, 1.05), .02, side.width-.02, 1.455+k*.33, 1.75+k*.33, .05)
        c = (x0+x1)/2
        for z0, z1, g in ((-.2, .3, .16), (1.17, 1.4, .24), (4.06, 4.16, .1), (CORNICE-.12, CORNICE, .24), (CORNICE, CORNICE+.2, .44)):
            solid(stone, LIGHT, rect(c, y-o+.35, pier+g, .7+g), z0, z1, True)
        for k in range(5):
            front.panel(stone, LIGHT, a+.02+k*.18, .1, CORNICE-.24, CORNICE-.12, .06)
        # Pedestal with a shell shaped cap.
        solid(stone, LIGHT, rect(c, y-o+.38, .74, .74), CORNICE+.2, 5.62)
        solid(stone, LIGHT, rect(c, y-o+.38, .92, .92), 5.62, 5.74, True)
        turned(stone, [LIGHT, shade(LIGHT, .93), LIGHT], c, y-o+.38, [(.44, 5.74), (.42, 5.92), (.27, 6.08), (0, 6.16)], 12)
    # Name panel without its letters, dentils, cornice and the panelled parapet.
    front.panel(stone, LIGHT, pier+.12, w-2*pier-.24, 3.92, 4.16, -.08)
    front.ledge(stone, LIGHT, pier, w-2*pier, 4.2, 4.27, -.02)
    for k in range(13):
        front.panel(stone, LIGHT, pier+.04+k*.185, .1, CORNICE-.24, CORNICE-.12, -.02)
    solid(stone, LIGHT, [(-w/2+pier, y-o-.12), (w/2-pier, y-o-.12), (w/2-pier, y+.2), (-w/2+pier, y+.2)], CORNICE-.12, CORNICE+.12, True)
    solid(stone, LIGHT, [(-w/2+pier, y-o+.12), (w/2-pier, y-o+.12), (w/2-pier, y-o+.42), (-w/2+pier, y-o+.42)], CORNICE+.1, 5.42)
    front.ledge(stone, LIGHT, pier, w-2*pier, 5.3, 5.44, -.02)
    for u, v in ((pier+.1, .75), (m-.24, .48), (w-pier-.85, .75)):
        front.panel(stone, shade(STONE, .85), u, v, 4.78, 5.16, -.105)
        front.panel(stone, LIGHT, u+.05, v-.1, 4.83, 5.11, -.095)
    # Archivolt in two steps, long scrolled keystone, imposts.
    surround(stone, LIGHT, front, *arch, .4, .02, 16, False)
    surround(stone, shade(LIGHT, 1.05), front, *arch, .13, .05, 16, False)
    for z0, z1, v, q in ((2.98, 3.3, .2, .1), (3.3, 3.62, .27, .14), (3.62, 3.74, .36, .2)):
        front.ledge(stone, shade(LIGHT, 1.04), m-v/2, v, z0, z1, q)
    # Orange timber screen: fan light over open door leaves, inner doors behind.
    deep = -.5
    pane(stone, '3a2a1e', front, path, deep-.1)
    fan = outline(m, 1.6, 2.2, 2.2, 1, 14)
    pane(lamps, '8b9a9c', front, fan, deep+.02)
    front.panel(stone, DOOR, m-.83, 1.66, 2.1, 2.2, deep+.06)
    for i in range(1, 6):
        t = pi*i/6
        p = [(m+q*cos(t)-e*sin(t), 2.2+q*sin(t)+e*cos(t)) for q, e in ((.32, -.022), (.82, -.022), (.82, .022), (.32, .022))]
        pane(stone, DOOR, front, p, deep+.05)
    for r0, r1 in ((.3, .36), (.74, .83)):
        for i in range(12):
            t0, t1 = pi*i/12, pi*(i+1)/12
            pane(stone, DOOR, front, [(m+r*cos(t), 2.2+r*sin(t)) for r, t in ((r0, t0), (r1, t0), (r1, t1), (r0, t1))], deep+.055)
    for s in (-1, 1):
        front.panel(stone, DOOR, m+s*.79-.04, .08, .12, 2.2, deep+.06)
        u = m-.72+(.73 if s > 0 else 0)
        front.panel(stone, '8a4f22', u, .71, .12, 2.1, deep-.05)
        front.panel(lamps, 'c9a765', u+.12, .47, 1.0, 1.95, deep-.03)
        front.panel(stone, DOOR, u+.33, .05, 1.0, 1.95, deep-.02)
        front.panel(stone, '74401b', u+.12, .47, .25, .85, deep-.03)
        # Leaf folded out in front of the pier.
        x, z = s*.86, .12
        a, b = (x, y-o+.1), (x+s*.16, y-o-.62)
        for leaf in (Bay(a, b), Bay(b, a)):
            leaf.panel(stone, DOOR, 0, leaf.width, z, 2.14, .025)
            leaf.panel(sheen, '5b6a69', .12, leaf.width-.24, 1.02, 2.0, .035)
            leaf.panel(stone, DOOR, leaf.width/2-.025, .05, 1.02, 2.0, .045)
            leaf.panel(stone, DOOR, .1, leaf.width-.2, 1.5, 1.55, .045)
            leaf.panel(stone, '95551f', .12, leaf.width-.24, .28, .88, .035)
    stone.box('5b5d5c', 0, y-o-.1, 1.6, .9, -.4, .1)
    stone.box('3a3f3f', 0, y-o-.62, 1.3, .34, -.4, .05)


def roof():
    """Hipped metal roof with a flat top, round dormers and the ribbed dome."""
    z0, z1, a, b = CORNICE+.12, 7.15, W/2-.35, D/2-.35
    ta, tb = a-3.6, b-3.6
    low, top = rect(0, 0, 2*a, 2*b), rect(0, 0, 2*ta, 2*tb)
    for i in range(4):
        j = (i+1) % 4
        sheen.face([shade(TIN, .9)]*2+[shade(TIN, 1.06)]*2, [(*low[i], z0), (*low[j], z0), (*top[j], z1), (*top[i], z1)])
        wide = Bay(low[i], low[j]).width
        n = round(wide/.62)
        for k in range(1, n):                    # standing seams
            u = wide*k/n
            t = min(1, u/3.6, (wide-u)/3.6)
            e, f = Bay(low[i], low[j]), 3.6*t
            sheen.face(shade(TIN, 1.2), [e.at(u-.022, z0+.05), e.at(u+.022, z0+.05), e.at(u+.022, z0+(z1-z0)*t+.05, -f), e.at(u-.022, z0+(z1-z0)*t+.05, -f)])
    sheen.face(shade(TIN, .95), [(*p, z1) for p in top])
    solid(sheen, shade(TIN, .85), rect(0, 0, 2*ta+.3, 2*tb+.3), z1-.05, z1+.12, True)
    solid(sheen, shade(TIN, 1.1), rect(0, 0, 2*ta-1.2, 2*tb-1.2), z1+.1, z1+.34)
    pitch = (z1-z0)/3.6
    for s in (-1, 1):
        x, y = s*3.15, -b+.75
        n, r, z = 12, .56, 5.95
        front = Bay((x-r, y), (x+r, y))
        pts = [front.at(0, z0), front.at(2*r, z0)]+[(x+r*cos(pi*i/n), y, z+r*sin(pi*i/n)) for i in range(n+1)]
        sheen.face(COPPER, pts)
        depth = lambda h: max(.1, (h-z0)/pitch-.75+.05)
        arc = [(x+(r+.09)*cos(pi*i/n), z+(r+.09)*sin(pi*i/n)) for i in range(n+1)]
        arc = [(arc[0][0], z0)]+arc+[(arc[-1][0], z0)]
        for (u0, h0), (u1, h1) in zip(arc, arc[1:]):
            sheen.face(shade(COPPER, 1.15), [(u0, y-.16, h0), (u0, y+depth(h0), h0), (u1, y+depth(h1), h1), (u1, y-.16, h1)])
        for (u0, h0), (u1, h1) in zip(arc[1:], arc[2:-1]):
            q = lambda u, h: (x+(u-x)*.84, h if h == z else z+(h-z)*.84)
            (p0, g0), (p1, g1) = q(u0, h0), q(u1, h1)
            sheen.face(COPPER, [(u0, y-.16, h0), (u1, y-.16, h1), (p1, y-.12, g1), (p0, y-.12, g0)])
        ring = [front.at(r+.32*cos(2*pi*i/12), z+.08+.32*sin(2*pi*i/12), .03) for i in range(12)]
        lamps.face('aeb7b5', ring)
        for u, v in ((r-.02, .04),):
            front.panel(sheen, COPPER, u, v, z-.22, z+.4, .05)
        front.panel(sheen, COPPER, r-.32, .64, z+.05, z+.09, .05)
        turned(sheen, COPPER, x, y-.05, [(.06, z+.62), (.03, z+.78), (.07, z+.86), (.02, z+.95), (0, z+1.15)], 6)
    cx, cy = 0, -b+1.75
    solid(sheen, shade(TIN, .85), ngon(cx, cy, 1.42, 16), z0, 6.3)
    solid(sheen, COPPER, ngon(cx, cy, 1.55, 16), 6.24, 6.42, True)
    for s in (-1, 1):                            # square vents beside the dome
        sheen.box(COPPER, s*1.55, cy-.2, .5, .5, 5.6, 6.62)
        sheen.box(DARK, s*1.55, cy-.2, .62, .62, 6.62, 6.7)
    prof = [(1.34*cos(t), 6.4+1.2*sin(t)) for t in [i*pi/2/7 for i in range(7)]]
    turned(sheen, [shade(COPPER, .95+.03*i) for i in range(7)], cx, cy, prof, 24)
    for i in range(12):
        t = 2*pi*(i+.5)/12
        for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
            sheen.face('8aa79a', [(cx+(r+.04)*cos(t)-e*sin(t), cy+(r+.04)*sin(t)+e*cos(t), h+.015)
                                  for r, h, e in ((r0, h0, -.03), (r0, h0, .03), (r1, h1, .03), (r1, h1, -.03))])
    turned(sheen, shade(COPPER, 1.05), cx, cy, [(.32, 7.54), (.3, 7.68), (.14, 7.74), (.1, 7.92), (.17, 8.0), (.08, 8.12), (0, 8.42)], 10)


def annex():
    """White two storey block against the west side, flat roofed."""
    x0, x1, y0, y1, h = 4.12, 10.7, -D/2+.25, D/2, 7.9
    plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(4):
        bay = Bay(plan[i], plan[(i+1) % 4])
        n = {0: 2, 1: 4, 2: 2, 3: 0}[i]
        holes = [(bay.width*(k+.5)/n, 1.0, z, z+1.75, 0) for k in range(n) for z in (1.35, 5.0)]
        bay.panel(stone, shade(WHITE, .7), 0, bay.width, -4, .35, .06)
        for lo, hi, part in ((.35, 4.15, [q for q in holes if q[2] < 4]), (4.15, h, [q for q in holes if q[2] > 4])):
            pierced(stone, WHITE, bay, lo, hi, part, depth=.22, n=2)
            for q in part:
                xc, w, s, t, _ = q
                lit = rng.random() < .35
                pane(lamps if lit else sheen, ['a08f6c' if lit else '58707a']*2+['3c4d55']*2, bay, outline(xc, w, s, t, 0, 2), -.2)
                for u in (xc-w/2, xc-.03, xc+w/2-.06):
                    bay.panel(stone, 'f4f4f0', u, .06, s, t, -.16)
                bay.panel(stone, 'f4f4f0', xc-w/2, w, s+1.1, s+1.16, -.16)
                bay.ledge(stone, 'f6f5f1', xc-w/2-.15, w+.3, s-.12, s, .12)
                bay.ledge(stone, 'f6f5f1', xc-w/2-.15, w+.3, t+.05, t+.2, .1)
        for k in range(18):                      # grooved render
            z = .6+.4*k
            if 4.0 < z < 4.5 or z > 7:
                continue
            cuts = [0]+[v for q in sorted(holes) if q[2]-.15 < z < q[3]+.2 for v in (q[0]-.68, q[0]+.68)]+[bay.width]
            for a, b in zip(cuts[::2], cuts[1::2]):
                bay.panel(stone, 'c9c8c3', a, b-a, z, z+.025, .008)
        for z, t, o in ((4.15, .2, .12), (7.05, .12, .1), (h-.25, .25, .25)):
            bay.ledge(stone, 'f6f5f1', -o, bay.width+2*o, z, z+t, o)
        bay.ledge(sheen, '4a5257', -.28, bay.width+.56, h, h+.09, .28)
    stone.face('a8b3a6', [(*p, h-.02) for p in plan])
    stone.box(WHITE, x0+.5, y0+.5, .8, .8, h, h+.85)
    stone.box('cfcfca', 7.6, 2.6, 2.4, 1.8, h, h+1.3)
    stone.box('8d9696', 8.8, -1.6, 1.0, .8, h, h+.7)


def rear():
    """Low flat roofed house on the mapped rear wing, seen from above only."""
    for x0, x1, y0, y1, h in ((2.3, 5.7, 6.3, 10.3, 3.2), (.4, 5.6, 10.2, 17.4, 3.9)):
        plan = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for i in range(4):
            bay = Bay(plan[i], plan[(i+1) % 4])
            bay.panel(stone, shade(WHITE, .7), 0, bay.width, -6, .3, .05)
            holes = [(bay.width*(k+.5)/2, .9, 1.2, 2.4, 0) for k in range(2)] if i in (1, 3) else []
            pierced(stone, shade(WHITE, .95), bay, .3, h+.35, holes, depth=.2, n=2)
            for q in holes:
                pane(sheen, ['58707a']*2+['3c4d55']*2, bay, outline(q[0], .9, 1.2, 2.4, 0, 2), -.18)
                bay.panel(stone, 'f4f4f0', q[0]-.03, .06, 1.2, 2.4, -.14)
                bay.ledge(stone, 'f0efea', q[0]-.55, 1.1, 1.1, 1.2, .1)
            bay.ledge(stone, 'd6d1c0', -.05, bay.width+.1, h+.27, h+.37, .06)
            back = Bay(plan[(i+1) % 4], plan[i])
            back.panel(stone, shade(WHITE, .8), 0, back.width, h, h+.35, 0)
        stone.face('4f7a62', [(*p, h) for p in plan])


def street():
    """Two timber benches with iron ends beside the entrance."""
    for x in (-4.4, 4.4):
        y = -D/2-.55
        for k in range(3):
            stone.box('b5623a', x, y-.18+.16*k, 1.5, .12, .42, .47)
        for k in range(3):
            stone.box('b5623a', x, y+.24, 1.5, .05, .56+.13*k, .66+.13*k)
        for s in (-.68, .68):
            sheen.box(DARK, x+s, y, .06, .5, -.3, .42)
            sheen.box(DARK, x+s, y+.27, .06, .06, .4, .95)
            sheen.box(DARK, x+s, y-.02, .06, .5, .62, .67)


def build():
    global stone, sheen, lamps, rng
    start()
    stone = Finish('Dressed granite, render and timber', .8, 0)
    sheen = Finish('Copper, painted roof and glass', .5, .15)
    lamps = Finish('Bank hall lamps glow', .4, .05, (.55, .4, .21))
    rng = Random(1899)
    hall()
    entrance()
    roof()
    street()
    for mat in (stone, sheen, lamps):            # the hall stands on the south-east part of the plot
        mat.vertices[:] = [(x+SHIFT, y, z) for x, y, z in mat.vertices]
    annex()
    rear()
    for finish in (stone, sheen, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-open-port-hall.glb')
