"""Junghwaga, the first gate of Incheon Chinatown, facing Incheon Station.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-chinatown-gate.
Metres. Blender -Y faces the station and the street runs through the arches
along Y. Column spacing, heights, tile counts and painted bands are estimates.
The dragon reliefs are plain gold spirals, not copies of the carvings.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_incheon_dapdong_cathedral import Bay, Finish, export, shade, start, turned

RED, GOLD, STONE = 'a8322a', 'c9a043', 'b8b4a8'
TILE, BLUE, GREEN, IVORY = 'c08a35', '2f5583', '3b7a63', 'e3dcc4'
INNER, OUTER = 4.05, 7.35


def column(x, r, top):
    # Carved stone foot with drum stones before and behind the column.
    paint.box(STONE, x, 0, .98, 1.5, -1.5, .34)
    paint.box(shade(STONE, .93), x, 0, .84, 1.3, .34, .5)
    paint.box(STONE, x, 0, .78, .84, .5, 1.12)
    for s in (-1, 1):
        for i in range(12):
            a, b = 2*pi*i/12, 2*pi*(i+1)/12
            p = [(x-.13, s*.5+.24*cos(t), .74+.24*sin(t)) for t in (a, b)]
            q = [(x+.13, y, z) for _, y, z in p]
            paint.face(STONE, [p[0], q[0], q[1], p[1]])
            paint.face(shade(STONE, 1.08), [q[0], (x+.13, s*.5, .74), q[1]])
            paint.face(shade(STONE, 1.08), [p[1], (x-.13, s*.5, .74), p[0]])
    turned(paint, [STONE, STONE, GOLD, RED, GOLD, RED], x, 0,
           [(r+.14, 1.12), (r+.16, 1.24), (r+.04, 1.36), (r+.01, 1.48), (r, top-.5), (r+.02, top-.36), (r, top)], 16)
    # A gold ribbon climbs the shaft in place of the carved dragon.
    n, z0, z1 = 46, 1.6, top-.75
    for i in range(n):
        q = []
        for k, dz in ((i, 0), (i+1, 0), (i+1, 1), (i, 1)):
            t = 2*pi*3.2*k/n+(0 if x > 0 else pi)
            wide = .13+.05*sin(k*1.7)
            q.append((x+(r+.03)*cos(t), (r+.03)*sin(t), z0+(z1-z0)*k/n+dz*wide*1.5))
        gilt.face(GOLD if i % 3 else 'dcbb63', q)
        if i % 4 == 0:
            t = 2*pi*3.2*i/n+.25+(0 if x > 0 else pi)
            z = z0+(z1-z0)*i/n+.38
            ring = [(x+(r+.025)*cos(t+a), (r+.025)*sin(t+a), z+b) for a, b in ((-.3, 0), (0, -.09), (.3, 0), (0, .09))]
            gilt.face('d8c48f', ring)


def beam(x0, x1, z, h, d, ground, border=GOLD):
    """Painted beam with ends in green, a blue field and gold rims."""
    c, w = (x0+x1)/2, x1-x0
    paint.box(ground, c, 0, w, 2*d, z, z+h)
    for s in (-1, 1):
        bay = Bay((x0, -d), (x1, -d)) if s < 0 else Bay((x1, d), (x0, d))
        for lo in (z+.03, z+h-.08):
            bay.panel(gilt, border, 0, w, lo, lo+.05, .012)
        n = max(3, 2*round(w/1.4/2)+1)
        for k in range(n):
            u, m = w*(k+.5)/n, w/n
            q = [bay.at(u+a, z+h/2+b, .016) for a, b in ((-m*.42, 0), (-m*.3, -h*.3), (m*.3, -h*.3), (m*.42, 0), (m*.3, h*.3), (-m*.3, h*.3))]
            paint.face(BLUE if k % 2 else GREEN, q)
            q = [bay.at(u+a, z+h/2+b, .024) for a, b in ((-m*.24, 0), (0, -h*.17), (m*.24, 0), (0, h*.17))]
            gilt.face('d5b45c', q)


def brackets(x0, x1, z, tiers, d):
    """Stepped bracket sets widening toward the eaves."""
    n = round((x1-x0)/.78)
    for k in range(n):
        x = x0+(x1-x0)*(k+.5)/n
        for t in range(tiers):
            y = d+.24*(t+1)
            c = [GREEN, BLUE][(k+t) % 2]
            paint.box(c, x, 0, .15, 2*y, z+.2*t, z+.2*t+.13)
            for s in (-1, 1):
                paint.box(shade(c, 1.15), x, s*(y-.08), .34+.08*t, .13, z+.2*t+.05, z+.2*t+.17)
                gilt.box(GOLD, x, s*(y+.012), .1, .03, z+.2*t+.02, z+.2*t+.11)
        if k:
            m = x-(x1-x0)/n/2
            for s in (-1, 1):
                p = [(m-.24, s*(d+.02), z), (m+.24, s*(d+.02), z), (m, s*(d+.02), z+.2*tiers)]
                paint.face(IVORY, p if s < 0 else p[::-1])
    paint.box(RED, (x0+x1)/2, 0, x1-x0, 2*d, z, z+.2*tiers)


def roof(cx, w, d, z, rise, lift):
    """Glazed tile roof with a sagging slope and upturned corners."""
    nu, nv = 26, 4

    def at(u, v, up=0):
        a = 1-v
        flare = 1+.05*abs(u)**4*a
        return (cx+u*w/2*(1-.13*v)*flare, -d*a*flare, z+rise*(.5*v+.5*v*v)+lift*abs(u)**4*a*a+up)

    for s in (1, -1):
        def pt(u, v, up=0):
            x, y, h = at(u, v, up)
            return x, s*y, h
        for i in range(nu):
            u0, u1 = -1+2*i/nu, -1+2*(i+1)/nu
            for j in range(nv):
                q = [pt(u0, j/nv), pt(u1, j/nv), pt(u1, (j+1)/nv), pt(u0, (j+1)/nv)]
                paint.face([shade(TILE, .72+.05*j)]*4, q if s > 0 else q[::-1])
                # Round tile rolls between the pans.
                m, e = (u0+u1)/2, .34/nu
                for (a, ha), (b, hb) in (((m-e, 0), (m, .085)), ((m, .085), (m+e, 0))):
                    q = [pt(a, j/nv, ha), pt(b, j/nv, hb), pt(b, (j+1)/nv, hb), pt(a, (j+1)/nv, ha)]
                    paint.face(shade(TILE, 1.08 if ha else .98), q if s > 0 else q[::-1])
            # Eave edge, rafters and the soffit behind them.
            low = [pt(u0, 0, -.13), pt(u1, 0, -.13), pt(u1, 0), pt(u0, 0)]
            paint.face(GREEN, low if s > 0 else low[::-1])
            soffit = [pt(u1, 0, -.13), pt(u0, 0, -.13), (pt(u0, 0)[0], 0, z+.02), (pt(u1, 0)[0], 0, z+.02)]
            paint.face(shade(RED, .7), soffit if s > 0 else soffit[::-1])
            m = pt((u0+u1)/2, 0)
            gilt.box('d7ad4e', m[0], m[1]-s*.03, .11, .05, m[2]-.1, m[2]+.03)
    # Gable ends and descending ridges.
    for e in (-1, 1):
        for j in range(nv):
            a, b = at(e, j/nv), at(e, (j+1)/nv)
            q = [(a[0], a[1], a[2]), (a[0], -a[1], a[2]), (b[0], -b[1], b[2]), (b[0], b[1], b[2])]
            paint.face(shade(RED, .85), q if e > 0 else q[::-1])
            for s in (1, -1):
                p = [(a[0], s*a[1], a[2]), (b[0], s*b[1], b[2])]
                x0, x1 = p[0][0], p[1][0]
                side = [(x0+e*.06, p[0][1], p[0][2]-.05), (x1+e*.06, p[1][1], p[1][2]-.05), (x1+e*.06, p[1][1], p[1][2]+.2), (x0+e*.06, p[0][1], p[0][2]+.2)]
                inn = [(x-e*.2, y, h) for x, y, h in side]
                paint.face(GREEN, side if (e > 0) == (s > 0) else side[::-1])
                paint.face(GREEN, inn[::-1] if (e > 0) == (s > 0) else inn)
                cap = [side[3], side[2], inn[2], inn[3]]
                paint.face(shade(GREEN, 1.15), cap if (e > 0) == (s > 0) else cap[::-1])
        a = at(e, 0)
        for s in (1, -1):
            # Curled corner tip.
            t = [(a[0]-e*.35, s*a[1], a[2]+.02), (a[0]+e*.3, s*(a[1]-.16), a[2]+.55), (a[0]+e*.05, s*a[1], a[2]-.06)]
            paint.face(GOLD, t)
            paint.face(GOLD, t[::-1])
    top, half = z+rise, w/2*.87
    paint.box(GREEN, cx, 0, 2*half+.1, .2, top-.05, top+.26)
    paint.box(TILE, cx, 0, 2*half+.14, .28, top+.26, top+.34)
    for k in range(int(2*half/.6)):
        for s in (-1, 1):
            gilt.box(GOLD, cx-half+.35+.6*k, s*.105, .3, .03, top+.05, top+.18)
    for e in (-1, 1):
        # Simple curved ridge ends.
        prev = None
        for k in range(6):
            t = k/5
            c = (cx+e*(half-.05+.24*sin(t*2.6)), top+.2+.75*t, .2*(1-.7*t))
            if prev:
                q = [(prev[0]-prev[2], prev[1]), (prev[0]+prev[2], prev[1]), (c[0]+c[2], c[1]), (c[0]-c[2], c[1])]
                f = [(x, -.09, h) for x, h in q]
                g = [(x, .09, h) for x, h in q]
                paint.face(TILE, f)
                paint.face(TILE, g[::-1])
                paint.face(TILE, [f[1], g[1], g[2], f[2]])
                paint.face(TILE, [g[0], f[0], f[3], g[3]])
            prev = c
    # Flaming pearl on the central ridge.
    if w > 8:
        turned(gilt, GOLD, cx, 0, [(.1, top+.33), (.22, top+.5), (.26, top+.68), (.16, top+.88), (.05, top+1.02), (0, top+1.2)], 10)


STROKES = {
    'zhong': [(1.2, 7.6, 8.8, 7.6), (1.2, 3.4, 8.8, 3.4), (1.2, 7.6, 1.2, 3), (8.8, 7.6, 8.8, 3), (5, 10, 5, 0)],
    'hua': [(1, 9, 9, 9), (3.3, 10, 3.3, 8.2), (6.7, 10, 6.7, 8.2), (1.8, 7.2, 8.2, 7.2), (1, 5.7, 9, 5.7), (.4, 4.1, 9.6, 4.1),
            (1.8, 2.5, 8.2, 2.5), (5, 7.9, 5, 0), (3, 7.2, 3, 4.1), (7, 7.2, 7, 4.1)],
    'jie': [(2.3, 10, .7, 8), (2.4, 7.5, .3, 4.9), (1.7, 6, 1.7, 0), (3.3, 8.7, 6.2, 8.7), (4.7, 10, 4.7, 5.9), (3, 5.9, 6.5, 5.9),
            (3.3, 3.6, 6.2, 3.6), (4.7, 5, 4.7, .5), (3, .5, 6.5, .5), (7.2, 8.8, 9.6, 8.8), (6.9, 5.8, 10, 5.8), (8.6, 5.8, 8.6, 0)]}


def signboard(z):
    """Blue board naming the Chinese street, hung on both faces."""
    for s in (-1, 1):
        y = s*.62
        gilt.box(GOLD, 0, y, 3.9, .1, z, z+1.32)
        paint.box('1f4474', 0, y+s*.03, 3.66, .1, z+.12, z+1.2)
        face = Bay((-1.83, y-.08), (1.83, y-.08)) if s < 0 else Bay((1.83, y+.08), (-1.83, y+.08))
        for k, glyph in enumerate(STROKES.values()):
            for order, (x0, h0, x1, h1) in enumerate(glyph):
                u0, v0, u1, v1 = [q*.084 for q in (x0, h0, x1, h1)]
                l = hypot(u1-u0, v1-v0)
                nx, nz = -(v1-v0)/l*.042, (u1-u0)/l*.042
                q = [(u0-nx, v0-nz), (u1-nx, v1-nz), (u1+nx, v1+nz), (u0+nx, v0+nz)]
                area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(q, q[1:]+q[:1]))
                q = q if area > 0 else q[::-1]
                gilt.face('e6c968', [face.at(.27+1.13*k+a, z+.24+b, .012+.0025*order) for a, b in q])


def build():
    global paint, gilt, lamps
    start()
    paint = Finish('Lacquer, glazed tile and carved stone', .55, .02)
    gilt = Finish('Gilded relief', .38, .45)
    lamps = Finish('Lantern glow', .5, 0, (.8, .28, .1))
    for x in (-INNER, INNER):
        column(x, .3, 8.0)
    for x in (-OUTER, OUTER):
        column(x, .26, 5.9)
    i, o = INNER, OUTER
    # Middle span, tall enough for service vehicles.
    beam(-i, i, 5.25, .52, .2, GREEN)
    beam(-i, i, 6.1, .34, .16, RED)
    paint.box(RED, 0, 0, 2*i, .16, 5.77, 6.1)
    paint.box(shade(RED, .9), 0, 0, 2*i, .16, 6.44, 7.6)
    for k in range(10):
        for s in (-1, 1):
            u = -i+.45+(2*i-.9)*k/9
            if abs(u) > 2:
                gilt.box(GOLD, u, s*.085, .5, .03, 6.62, 7.42)
                paint.box(BLUE if k % 2 else GREEN, u, s*.1, .4, .03, 6.68, 7.36)
    beam(-i, i, 7.6, .4, .24, GREEN)
    brackets(-i-.15, i+.15, 8.0, 4, .24)
    roof(0, 10.3, 1.75, 8.78, 1.35, .55)
    signboard(6.32)
    for s in (-1, 1):
        a, b = sorted((s*(i+.25), s*(o+.05)))
        beam(a, b, 3.95, .42, .17, GREEN)
        c = (a+b)/2
        paint.box(shade(RED, .9), c, 0, b-a, .14, 4.37, 5.45)
        for t in (-1, 1):
            gilt.box(GOLD, c, t*.075, 2.3, .04, 4.55, 5.28)
            paint.box(BLUE, c, t*.095, 2.12, .04, 4.63, 5.2)
            for k in range(5):
                gilt.box('d9bb66', c-.8+.4*k, t*.12, .2, .02, 4.8, 5.03)
        beam(a, b, 5.45, .38, .22, GREEN)
        brackets(a-.05, b+.2 if s > 0 else b+.05, 5.85, 3, .22)
        roof(s*(i+o)/2+s*.22, 4.25, 1.45, 6.42, 1.05, .42)
        # Open corner brackets where the beams meet the columns.
        for x, e, z in ((s*(i-.3), -s, 5.25), (s*(i+.3), s, 3.95), (s*(o-.26), -s, 3.95)):
            for y in (-.07, .07):
                q = [(x, y, z), (x, y, z-.85), (x+e*.3, y, z-.42), (x+e*1.0, y, z)]
                flip = (e > 0) == (y > 0)
                paint.face(GREEN, q if flip else q[::-1])
            q = [(x, -.07, z-.85), (x, .07, z-.85), (x+e*.3, .07, z-.42), (x+e*.3, -.07, z-.42)]
            paint.face(GOLD, q[::-1] if e > 0 else q)
            q = [(x+e*.3, -.07, z-.42), (x+e*.3, .07, z-.42), (x+e, .07, z), (x+e, -.07, z)]
            paint.face(GOLD, q[::-1] if e > 0 else q)
    # Red lanterns under the beams and small uplights at the feet.
    for x, z in ((-2.6, 5.2), (2.6, 5.2), (-5.7, 3.9), (5.7, 3.9)):
        for y in (-.42, .42):
            paint.box(GOLD, x, y, .03, abs(y)-.1, z-.05, z-.02)
            paint.box(GOLD, x, y, .02, .02, z-.25, z-.02)
            turned(lamps, 'b23a2c', x, y, [(.12, z-.72), (.25, z-.6), (.29, z-.48), (.25, z-.36), (.12, z-.24)], 12)
            for lo in (z-.76, z-.25):
                paint.box(GOLD, x, y, .2, .2, lo, lo+.05)
            paint.box(GOLD, x, y, .05, .05, z-1.02, z-.76)
    for x in (-o, -i, i, o):
        for s in (-1, 1):
            lamps.box('d9c39a', x, s*.8, .22, .06, .12, .22)
    for finish in (paint, gilt, lamps):
        finish.build()


if __name__ == '__main__':
    build()
    export('incheon-chinatown-gate.glb')
