"""Raised detail for station_seoul.py. Same axes, atlas and five batches.
Depths and counts are estimates read from public photographs, see station_seoul.md.
"""
from math import cos, sin, pi, hypot

E, W, S, N = (1, 0), (-1, 0), (0, 1), (0, -1)
UP, DOWN = (0, 1, 0), (0, -1, 0)


def boss(batch, x, y, z, out, w, h, d, key, caps='tb'):
    """A box standing d proud of a wall. (x, y, z) is the bottom middle of its back.
    The back is never built. caps: t top, b bottom, s the two ends."""
    nx, nz = out

    def p(u, v, k):
        return x+nx*k-nz*u, y+v, z+nz*k+nx*u
    a, b = -w/2, w/2
    batch.face([p(a, 0, d), p(b, 0, d), p(b, h, d), p(a, h, d)], key, (nx, 0, nz))
    if 's' in caps:
        for u, s in [(a, -1), (b, 1)]:
            batch.face([p(u, 0, 0), p(u, 0, d), p(u, h, d), p(u, h, 0)], key, (-nz*s, 0, nx*s))
    if 't' in caps:
        batch.face([p(a, h, 0), p(b, h, 0), p(b, h, d), p(a, h, d)], key, UP)
    if 'b' in caps:
        batch.face([p(a, 0, 0), p(b, 0, 0), p(b, 0, d), p(a, 0, d)], key, DOWN)


def ring(batch, x, y, z, out, r0, r1, d, key, count=8, span=pi):
    """Arched moulding, front face and both curved returns."""
    nx, nz = out

    def p(r, t, k):
        u = r*sin(t)
        return x+nx*k-nz*u, y+r*cos(t), z+nz*k+nx*u
    for i in range(count):
        a, b = span*(i/count-.5), span*((i+1)/count-.5)
        m = (a+b)/2
        batch.face([p(r0, a, d), p(r0, b, d), p(r1, b, d), p(r1, a, d)], key, (nx, 0, nz))
        for r, s in [(r1, 1), (r0, -1)]:
            batch.face([p(r, a, 0), p(r, b, 0), p(r, b, d), p(r, a, d)], key,
                       (-nz*sin(m)*s, cos(m)*s, nx*sin(m)*s))


def tube(batch, x, y, z, r, h, key, sides=6, top=None):
    """Small column or pipe, no caps."""
    q = r if top is None else top
    for i in range(sides):
        a, b = 2*pi*i/sides, 2*pi*(i+1)/sides
        batch.face([(x+r*cos(a), y, z+r*sin(a)), (x+r*cos(b), y, z+r*sin(b)),
                    (x+q*cos(b), y+h, z+q*sin(b)), (x+q*cos(a), y+h, z+q*sin(a))],
                   key, (cos((a+b)/2), 0, sin((a+b)/2)))


def rod(batch, a, b, t, key):
    """Square section strut between two points in a vertical plane."""
    d = [q-p for p, q in zip(a, b)]
    plan = hypot(d[0], d[2]) or 1
    side = (-d[2]/plan, 0, d[0]/plan) if hypot(d[0], d[2]) > 1e-6 else (0, 0, 1)
    l = hypot(plan, d[1])
    lift = (-d[1]*d[0]/plan/l, plan/l, -d[1]*d[2]/plan/l)
    for n, m in [(side, lift), (lift, side)]:
        for s in [-1, 1]:
            batch.face([tuple(q[i]+t/2*(s*n[i]+k*m[i]) for i in range(3))
                        for q, k in [(a, -1), (b, -1), (b, 1), (a, 1)]], key, tuple(s*c for c in n))


def old(shell, steel, wall, glass, lights):
    """Culture Station Seoul 284: quoins, courses, window dressings, eaves and lantern."""
    # Granite courses cut through the brick, between and above the windows.
    for side in [-1, 1]:
        c = side*22.7
        for y, h, d in [(8.42, .2, .12), (12.62, .16, .1), (13.2, .3, .2)]:
            boss(wall, 36.425, y, c, E, 9.1, h, d, 'cream')
            boss(wall, 35, y, side*13.7, E, 8.7, h, d, 'cream')
            boss(wall, 24, y, side*28, (0, side), 20.2, h, d, 'cream')
            boss(wall, 13, y, side*14, W, 27.4, h, d, 'cream')
        # Alternate long and short blocks on every corner of the end pavilions.
        for edge, s in [(c-4.48, -1), (c+4.48, 1)]:
            for k in range(7):
                y = 6.62+1.03*k
                if y > 13:
                    break
                w = 1.24 if k % 2 else .84
                boss(wall, 36.63, y, edge-s*(w/2-.09), E, w, .56, .11, 'rock', 'tbs')
        for x in [13.2, 34.8]:
            for k in range(10):
                w = 1.62 if k % 2 else 1.2
                boss(wall, x, 3.42+1.02*k, side*28.41, (0, side), w, .56, .1, 'rock', 'tbs')
        for k in range(10):
            w = 1.62 if k % 2 else 1.1
            boss(wall, 12.5, 3.42+1.02*k, side*(28.41-w/2), W, w, .56, .1, 'rock', 'tbs')
        # Dentils carried on small brackets along the eaves.
        for i in range(9):
            boss(wall, 35.7, 13.28, side*(9.75+i*.95), E, .3, .32, .42, 'cream', 'bs')
        for i in range(10):
            boss(wall, 36.45, 13.3, c-4.05+i*.9, E, .3, .32, .42, 'cream', 'bs')
        for i in range(17):
            boss(wall, 14.4+i*1.2, 13.28, side*28, (0, side), .34, .32, .6, 'cream', 'bs')
        # Windows: a keyed head, brackets under each sill and a meeting rail.
        for z in [10.5, 15.5, 21, 24.35]:
            x, t = (36.45 if z > 18 else 35), side*z
            for y in [3.8, 9]:
                boss(wall, x+.3, y+3.22, t, E, .42, .5, .2, 'stone', 'tbs')
                for s in [-1, 1]:
                    boss(wall, x, y-.46, t+s*1.2, E, .24, .28, .28, 'stone', 'bs')
                    boss(wall, x+.06, y+.95, t+s*.6, E, 1.1, .07, .06, 'trim', 't')
                    boss(wall, x+.06, y, t+s*1.13, E, .09, 3.3, .07, 'trim', 's')
        # End walls repeat the front: arched below, square headed above.
        for j in range(5):
            x, out = 24+4.4*(j-2), (0, side)
            z = side*28
            ring(wall, x, 6.51, z, out, 1.38, 1.74, .16, 'stone', 7)
            boss(wall, x, 7.78, z, out, .4, .62, .26, 'cream', 'tbs')
            boss(wall, x, 3.86, z, out, 3.3, .2, .24, 'cream', 'tbs')
            for s in [-1, 1]:
                boss(wall, x+s*1.56, 4.05, z, out, .36, 2.46, .16, 'stone', 's')
                boss(wall, x+s*1.8, 9.1, z, out, .3, 3.5, .14, 'rock', 's')
            boss(wall, x, 4.05, z, out, .1, 3.8, .06, 'trim', 's')
            boss(wall, x, 12.5, z, out, 4, .3, .22, 'cream', 'tbs')
            boss(wall, x, 8.93, z, out, 4, .19, .26, 'stone', 'tbs')
        # Rainwater pipes with hoppers at each internal corner.
        for x, z in [(35.16, side*17.82), (12.84, side*17), (12.84, side*5)]:
            tube(steel, x, 1.3, z, .085, 12, 'iron', 5)
            steel.block(x, 13.02, z, .34, .36, .4, 'iron')
        # Slate courses rolled along the gabled wings, ridge and gutters.
        for f in [-1, 1]:
            edge = c+4.48*f
            nz, ny = 3.02*f, 4.48
            for i in range(20):
                x = 13.4+i*1.18
                q = [(x-.05, 16.86, edge), (x+.05, 16.86, edge), (x+.05, 19.88, c), (x-.05, 19.88, c)]
                steel.face(q, 'steel', (0, ny, nz))
            boss(steel, 24.7, 16.66, edge, (0, f), 23.6, .18, .2, 'iron', 'tb')
        steel.block(24.7, 19.8, c, 23.7, .16, .34, 'steel')
        # Raised seams over the vaulted link roof.
        for i in range(12):
            z = side*(5+i*1.15)
            for k in range(6):
                a, b = k*pi/6, (k+1)*pi/6
                p = [(24+10.24*cos(t), 14.96+2.49*sin(t), z+w)
                     for t, w in [(a, -.045), (b, -.045), (b, .045), (a, .045)]]
                steel.face(p, 'steel', (cos((a+b)/2), 2, 0))
        # Belfry: corner colonnettes, impost, sill and a ball finial.
        z = side*8
        for dx in [-1.03, 1.03]:
            for dz in [-1.03, 1.03]:
                tube(wall, 35.94+dx, 14.87, z+dz, .13, 2.68, 'cream', 6)
        wall.block(35.94, 17.5, z, 2.5, .2, 2.5, 'cream')
        wall.block(35.94, 14.86, z, 2.42, .14, 2.42, 'stone')
        boss(wall, 37.3, 13.62, z, E, 1.5, .62, .16, 'stone', 'tbs')
        boss(wall, 37.3, 9.05, z, E, 1.5, .2, .22, 'cream', 'tbs')
        tube(steel, 35.94, 19.6, z, .05, .8, 'iron', 4, .02)
        # Entrance flank walls carrying a stone urn, behind the stair ends.
        wall.block(39.55, .2, side*8.86, 1.9, 2.12, .66, 'ashlar')
        wall.block(39.55, 2.32, side*8.86, 2.06, .16, .8, 'cream')
        for r, y, h, q in [(.16, 2.48, .2, .12), (.12, 2.68, .34, .36), (.36, 3.02, .1, .36)]:
            tube(wall, 39.9, y, side*8.86, r, h, 'stone', 8, q)
        wall.face([(39.9+.36*cos(i*pi/4), 3.12, side*8.86+.36*sin(i*pi/4)) for i in range(8)],
                  'shade', UP, [(.5, .5)]*8)
    # Rear windows: heads, sills and piers on the platform side.
    for j in range(14):
        z = -26+4*j
        for y in [3.4, 8.55]:
            boss(wall, 13, y+.3 if y > 8 else y+.36, z, W, 3.5, .18, .24, 'cream', 'tbs')
            if y > 8:
                boss(wall, 13, y+3.86, z, W, 3.6, .26, .2, 'cream', 'tbs')
            else:
                ring(wall, 13, y+2.63, z, W, 1.2, 1.5, .15, 'stone', 5)
    # Doorways in the main porch: moulded arch, key, jambs, plinths and capitals.
    for z in [-5.2, 0, 5.2]:
        boss(wall, 38, 6.62, z, E, .44, .42, .22, 'cream', 'bs')
        for s in [-1, 1]:
            boss(wall, 38, 2.12, z+s*1.7, E, .16, 4.5, .14, 'cream', 's')
            boss(wall, 38.03, 2.2, z+s*.77, E, 1.2, .1, .07, 'wood', 't')
        boss(steel, 38.06, 4.96, z, E, 3.2, .13, .1, 'iron', 'tb')
    for z in [-8, -2.7, 2.7, 8]:
        wall.block(38, 1.4, z, 1.3, .52, 1.2, 'rock')
        wall.block(38, 6.2, z, 1.18, .2, 1.06, 'stone')
    # Fascia and raised seams on the porch canopy.
    for s in [-1, 1]:
        boss(steel, 41.9, 6.78, s*5.05, E, 4.2, .3, .08, 'iron', 'tbs')
        boss(steel, 39.85, 6.72, s*7.3, (0, s), 4.1, .34, .08, 'iron', 'tbs')
    for i in range(1, 12):
        steel.face([(x, 7.0, -7.3+i*1.217+w) for x, w in
                    [(38, -.04), (41.9, -.04), (41.9, .04), (38, .04)]], 'alloy', UP)
    # Drum: raised string courses and brackets that carry the wide stone eave.
    for nx, nz in [E, S, W, N]:
        for y, h, d in [(15.9, .16, .1), (19.12, .2, .12)]:
            boss(wall, 24+nx*8.93, y, nz*8.93, (nx, nz), 10.7, h, d, 'cream')
        for i in range(9):
            u = -4.8+1.2*i
            boss(wall, 24+nx*8.93-nz*u, 19.5, nz*8.93+nx*u, (nx, nz), .3, .42, .4, 'cream', 'bs')
    # Lantern on the dome: eight lights between slender columns.
    for i in range(8):
        a = (i+.5)*pi/4
        nx, nz = cos(a), sin(a)
        tube(wall, 24+1.4*cos(i*pi/4), 29.5, 1.4*sin(i*pi/4), .1, 1.55, 'cream', 5)
        boss(glass, 24+1.14*nx, 29.68, 1.14*nz, (nx, nz), .56, 1.18, .12, 'spire', 's')


def path_strip(batch, pts, y, h, d, key):
    """A projecting rail that follows a plan outline. Neighbouring bays share mitres."""
    norms = []
    for (x, z), (a, b) in zip(pts, pts[1:]):
        l = hypot(a-x, b-z)
        norms.append(((z-b)/l, (a-x)/l))
    def out(i):
        n = norms[max(0, i-1)], norms[min(len(norms)-1, i)]
        m = [(p+q)/2 for p, q in zip(*n)]
        s = m[0]**2+m[1]**2
        return m[0]/s, m[1]/s
    for i, ((x, z), (a, b)) in enumerate(zip(pts, pts[1:])):
        p, q, n = out(i), out(i+1), norms[i]
        X, Z, A, B = x+p[0]*d, z+p[1]*d, a+q[0]*d, b+q[1]*d
        batch.face([(X, y, Z), (A, y, B), (A, y+h, B), (X, y+h, Z)], key, (n[0], 0, n[1]))
        batch.face([(x, y+h, z), (a, y+h, b), (A, y+h, B), (X, y+h, Z)], key, UP)
        batch.face([(x, y, z), (a, y, b), (A, y, B), (X, y, Z)], key, DOWN)


def plant(steel, x, y, z, w, d, h, fans=2):
    """Packaged roof unit on skids with cowled fans."""
    steel.block(x, y+.3, z, w, h, d, 'louvers')
    steel.block(x, y+.3+h, z, w+.16, .1, d+.16, 'alloy')
    for s in [-1, 1]:
        steel.block(x+s*w*.36, y, z, .2, .3, d, 'dark')
    for i in range(fans):
        q = z+d*((i+.5)/fans-.5)
        r = min(w, d/fans)*.36
        tube(steel, x, y+h+.4, q, r, .34, 'steel', 10)
        steel.face([(x+r*cos(k*pi/5), y+h+.62, q+r*sin(k*pi/5)) for k in range(10)],
                   'dark', UP, [(.5, .5)]*10)


def ktx(shell, steel, wall, glass, lights, letters):
    """The 2004 station: curtain wall fittings, podium order, eaves, west entry, roof plant."""
    # Horizontal glazing rails and four-armed point fittings over the hall.
    rows = [10.7, 13.7, 16.8, 19.9, 23.02, 26.1]
    for y in rows[1:]:
        boss(steel, -3.98, y-.045, 120, E, 80, .09, .2, 'frame', 'tb')
    for i in range(19):
        z = 80+i*80/18
        for y in rows[1:]:
            if i in (0, 18):
                continue
            for k in range(4):
                a = pi/4+k*pi/2
                u, v = .46*cos(a), .46*sin(a)
                du, dv = -.05*sin(a), .05*cos(a)
                steel.face([(-3.62, y-dv, z-du), (-3.62, y+dv, z+du),
                            (-3.72, y+v+dv, z+u+du), (-3.72, y+v-dv, z+u-du)], 'alloy', (1, 0, 0))
            steel.face([(-3.6, y+.13*sin(k*pi/3), z+.13*cos(k*pi/3)) for k in range(6)],
                       'alloy', (1, 0, 0), [(.5, .5)]*6)
    # The two ends of the glass box get a full height metal jamb.
    for s in [-1, 1]:
        boss(steel, -4.1, 10.6, 120+s*39.8, E, .5, 18.6, .74, 'alloy', 's')
    # Cantilever girders under the main eave, tapering outwards.
    for z in range(80, 161, 10):
        for s in [-1, 1]:
            wall.face([(-7.14, 31.7, z+s*.16), (-7.14, 32.88, z+s*.16), (6.55, 32.88, z+s*.16),
                        (6.55, 32.62, z+s*.16)], 'panel', (0, 0, s))
        wall.face([(-7.14, 31.7, z-.16), (-7.14, 31.7, z+.16), (6.55, 32.62, z+.16),
                    (6.55, 32.62, z-.16)], 'panel', (.05, -1, 0))
    for x in [-3.6, .2, 4.3]:
        wall.block(x, 32.66, 120, .16, .2, 85.6, 'panel')
    # Deep gutter fascia with a dark shadow gap, then the raised roof edge.
    boss(steel, 6.8, 33.12, 120, E, 86, .22, .14, 'frame', 'tb')
    boss(steel, 6.62, 33.45, 120, E, 86, .26, .1, 'alloy', 'tb')
    for s in [-1, 1]:
        boss(steel, -7.1, 33.12, 120+s*43, (0, s), 27.8, .22, .14, 'frame', 'tb')
    # Lower canopy: gutter, transverse ribs and drain covers at the posts.
    boss(steel, 2.7, 7.3, 120, E, 54, .26, .16, 'frame', 'tb')
    for s in [-1, 1]:
        boss(steel, -1.3, 7.3, 120+s*27, (0, s), 8, .26, .16, 'frame', 'tb')
    for z in [95, 105, 115, 125, 135, 145]:
        steel.block(-1.2, 6.78, z, 7.4, .19, .26, 'frame')
        tube(steel, 1.9, 6.6, z, .16, .2, 'dark', 6)
    # Fascia band above the canopy, broken into cassettes by raised joints.
    for i in range(17):
        boss(steel, -3.44, 9.04, 80+5*i, E, .1, 1.5, .1, 'frame', 's')
    boss(steel, -3.44, 10.42, 120, E, 80, .2, .24, 'alloy', 'tb')

    # Podium. Slab edges, piers, mullions, a stone base and shop doors.
    def podium(x, out, bays):
        for z0, z1 in bays:
            mid, w = (z0+z1)/2, z1-z0
            for y, h, d, key in [(-4.4, 2.25, .32, 'rock'), (1.38, .3, .34, 'frame'),
                                 (5.12, .3, .34, 'frame'), (8.5, .5, .5, 'alloy')]:
                boss(steel if key != 'rock' else wall, x, y, mid, out, w, h, d, key, 'tbs')
            n = max(1, round(w/9.667))
            for i in range(n+1):
                boss(steel, x, -4.6, z0+w*i/n, out, .8, 13.1, .46, 'alloy', 's')
            for i in range(n*4):
                if i % 4:
                    boss(steel, x, -2.15, z0+w*i/n/4, out, .1, 10.6, .2, 'frame', 's')
            # Lit fascia line below the first floor slab, no shop names.
            boss(lights, x, 1.2, mid, out, w-1, .1, .24, 'white', 'b')
    podium(-5, E, [(36, 52.4), (81, 91.2), (149, 210)])
    podium(-118, W, [(36, 104), (136, 210)])
    for x, w in [(-112, 12), (-10, 10)]:
        for z, s in [(36, -1), (210, 1)]:
            for y in [1.38, 5.12]:
                boss(steel, x, y, z, (0, s), w, .3, .3, 'frame', 'tbs')
            boss(wall, x, -4.4, z, (0, s), w, 2.6, .26, 'rock', 'tbs')
            glass.face([(x+(u-.5)*w, -1.8+v*10.6, z+s*.08) for u, v in
                        [(0, 0), (1, 0), (1, 1), (0, 1)]], 'wing1', (0, 0, s))
            for i in range(5):
                boss(steel, x+w*(i/4-.5)*.97, -1.8, z, (0, s), .14, 10.6, .22, 'frame', 's')

    # Rounded retail corner: floor bands, coping and pairs of glazing fins.
    pts = [(-5, 80-i*8.5) for i in range(4)]
    pts += [(-15+10*cos(t), 46-10*sin(t)) for t in [i*pi/12 for i in range(6)]]
    pts += [(-15-i*8.5, 36) for i in range(12)] + [(-117, 36)]
    for y, h, d in [(10.5, .3, .3), (14.5, .24, .2), (18.56, .24, .2), (22.86, .34, .42), (25.42, .26, .22)]:
        path_strip(steel, pts, y, h, d, 'alloy' if d > .2 else 'frame')
    for (x, z), (a, b) in zip(pts, pts[1:]):
        l = hypot(a-x, b-z)
        if l < 4:
            continue
        n = ((z-b)/l, (a-x)/l)
        for k in [1, 2, 3, 4]:
            boss(steel, x+(a-x)*k/4, 10.8, z+(b-z)*k/4, n, .12, 12, .24, 'frame', 's')
    for z, s in [(39.5, -1), (76.5, 1)]:
        boss(steel, -61, 32.2, z, (0, s), 103.2, .34, .2, 'alloy', 'tb')
    for x, s in [(-112.5, -1), (-9.5, 1)]:
        boss(steel, x, 32.2, 58, (s, 0), 37.2, .34, .2, 'alloy', 'tb')

    # Escalator and steps from the square to the upper concourse level, set
    # against the podium between the shops and the main canopy (estimated).
    x0, x1, z0, z1, lo, hi = -4.9, -1.5, 79.2, 55.2, -3.4, 10.62
    cx, w = (x0+x1)/2, x1-x0
    rise = [(z0-1.6, lo+.3), (z1, hi)]
    (za, ya), (zb, yb) = rise
    steel.face([(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], 'dark', (0, 1, .6))
    shell.face([(x0, ya-1.3, za), (x1, ya-1.3, za), (x1, yb-1.3, zb), (x0, yb-1.3, zb)], 'soffit', DOWN)
    for i in range(36):
        t = (i+.5)/36
        y, z = ya+(yb-ya)*t, za+(zb-za)*t
        for c in [cx-.82, cx+.82]:
            steel.block(c, y-.12, z, 1.04, .32, .3, 'louvers')
    for x, s in [(x1, 1), (cx+.1, 1), (cx-.1, -1), (x0+.02, 1)]:
        outer = x == x1
        base = -1.3 if outer else 0
        (steel if outer else glass).face(
            [(x, ya+base, za), (x, ya+.16, za), (x, yb+.16, zb), (x, yb+base, zb)],
            'alloy' if outer else 'wing2', (s, 0, 0))
        if x > x0+1:
            for q in [1, -1]:
                k = x+q*.012
                glass.face([(k, ya+.16, za), (k, ya+1.02, za), (k, yb+1.02, zb), (k, yb+.16, zb)],
                           'wing2', (q, 0, 0))
            rod(steel, (x, ya+1.06, za), (x, yb+1.06, zb), .1, 'dark')
    lights.face([(x1+.02, ya-.02, za), (x1+.02, ya+.05, za), (x1+.02, yb+.05, zb), (x1+.02, yb-.02, zb)],
                'white', (1, 0, 0))
    steel.block(cx, lo-1, za+.8, w, 1.3, 1.7, 'alloy')
    steel.block(cx, hi-.5, (zb+50.6)/2, w, .5, zb-50.6, 'alloy')
    for q in [z1+.4, 66]:
        t = (q-za)/(zb-za)
        steel.block(cx, -4.6, q, .5, ya+(yb-ya)*t-1.3+4.6, .5, 'frame')
    # Glazed roof carried on hoops, parallel to the flight.
    hoops = [za+(zb-za)*i/6 for i in range(7)] + [50.7]
    level = [ya+(yb-ya)*i/6+3 for i in range(7)] + [yb+3]
    for (a, b), (p, q) in zip(zip(hoops, hoops[1:]), zip(level, level[1:])):
        for n in [UP, DOWN]:
            k = .012*n[1]
            glass.face([(x0, p+k, a), (x1+.35, p-.24+k, a), (x1+.35, q-.24+k, b), (x0, q+k, b)], 'wing2', n)
        rod(steel, (x1+.35, p-.24, a), (x1+.35, q-.24, b), .14, 'alloy')
    for z, y in zip(hoops, level):
        rod(steel, (x0, y-.02, z), (x1+.35, y-.26, z), .16, 'alloy')
        steel.block(x1-.05, y-3, z, .12, 2.8, .12, 'alloy')

    # West entrance from Cheongpa-ro: hanging canopy, doors and a small name sign.
    x = -118.08
    for j in range(5):
        z = 112+4*j
        glass.face([(x-.16, -2.4+4.5*v, z+(u-.5)*4) for u, v in [(0, 0), (1, 0), (1, 1), (0, 1)]],
                   'entrance', (-1, 0, 0), [(u, .29+.71*v) for u, v in [(0, 0), (1, 0), (1, 1), (0, 1)]])
        for y in [-1.3]:
            for s in [-1, 1]:
                boss(steel, x-.16, y, z+s*.2, W, .06, 1, .09, 'alloy', 's')
        boss(steel, x-.16, -2.4, z, W, .1, 4.5, .1, 'frame', 's')
    for j in range(6):
        boss(steel, x, -3.4, 110+4*j, W, .34, 7, .5, 'alloy', 's')
    boss(steel, x, 2.1, 120, W, 20.3, .8, .36, 'dark', 'tb')
    boss(steel, x, 2.9, 120, W, 32, 5.6, .1, 'panel', 's')
    boss(wall, x, -3.6, 120, W, 21, 1.2, .3, 'rock', 'tbs')
    wall.block(-120.9, 3.2, 120, 5.6, .34, 24, 'roof')
    boss(steel, -123.7, 3.16, 120, W, 24, .42, .14, 'alloy', 'tbs')
    lights.block(-122.9, 3.13, 120, .16, .05, 22, 'white')
    for z in [109, 115.6, 124.4, 131]:
        rod(steel, (-118.1, 6.6, z), (-123.2, 3.52, z), .14, 'alloy')
        steel.block(-120.9, 3.02, z, 5.4, .18, .2, 'frame')
    letters('서울역', x-.14, 5.3, 120, W, .36)
    # Covered walk along the plaza side of the southern block, bracketed off its piers.
    wall.block(-2.35, 1.95, 180, 5.1, .3, 46, 'roof')
    boss(steel, .2, 1.92, 180, E, 46, .4, .14, 'alloy', 'tbs')
    lights.block(-.6, 1.9, 180, .14, .05, 44, 'white')
    for j in range(8):
        z = 159+6*j
        rod(steel, (-4.7, 4.9, z), (-.2, 2.24, z), .13, 'alloy')
        steel.block(-2.35, 1.8, z, 4.9, .16, .18, 'frame')

    # Track roof: standing ribs, verge trims and louvred vents along the haunch.
    n = 18
    for i in range(n+1):
        z = 80+80*i/n
        y = 22.5+13*sin(pi*i/n)+1.4
        steel.face([(-121, y+.13, z-.1), (-21, y+.13, z-.1), (-21, y+.13, z+.1), (-121, y+.13, z+.1)],
                   'alloy', UP)
        if i % 3 == 0 and 0 < i < n and i != 9:
            for x in [-108, -88, -48, -34]:
                steel.block(x, y-.5, z, 2.6, 1.3, 1.8, 'louvers')
                steel.block(x, y+.8, z, 3, .14, 2.2, 'alloy')
    # Flat roofs: packaged plant, ducts, stair heads and safety rails.
    for x, z, w, d, h in [(-104, 58, 5, 9, 2.4), (-40, 58, 6, 11, 2.6), (-20, 58, 5, 8, 2.2)]:
        plant(steel, x, 32.5, z, w, d, h, 3)
    steel.block(-72, 32.5, 58.5, 40, .9, 1.3, 'alloy')
    steel.block(-88, 32.5, 57, 7, 3, 6, 'louvers')
    for x, z, y in [(-92, 170, 26.7), (-92, 186, 26.7), (-31, 170, 31.7), (-31, 186, 31.7)]:
        plant(steel, x, y, z-1, 7, 9, 2.4, 2)
        steel.block(x+9, y, z, 2, 1.6, 7, 'alloy')
    for x, z, w, d, top in [(-92, 185, 50, 50, 26.72), (-31, 185, 52, 50, 31.72)]:
        for y in [.55, 1.1]:
            for s in [-1, 1]:
                boss(steel, x+s*(w/2+.2), top+y, z, (s, 0), d, .06, .05, 'frame', 't')
        for i in range(11):
            for s in [-1, 1]:
                steel.block(x+s*(w/2+.2), top, z-d/2+i*d/10, .06, 1.16, .06, 'frame')
    # Office ends: vertical blades across each window bay.
    for x, top in [(-92, 26), (-31, 31)]:
        w = 50 if x < -50 else 52
        for i in range(1, 14):
            boss(steel, x-w/2+w*i/14, 10.6, 210, (0, 1), .14, top-10.6, .5, 'frame', 's')
