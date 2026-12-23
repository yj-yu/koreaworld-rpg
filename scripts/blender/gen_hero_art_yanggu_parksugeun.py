"""Park Soo-keun museum, Yanggu: a low horseshoe of broken granite set in a bank.

python3 scripts/blender/gen_hero_art_yanggu_parksugeun.py
"""
from math import atan2, cos, hypot, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_cheorwon_labor_party_hq import Sculpt, mix, noise, tone  # noqa: E402

m = Sculpt('art-yanggu-parksugeun', 31)
STONES = ['8c8479', '9d9486', '77716a', 'a99e8c', '8a7c6c', '6c6963', 'b0a898', '94887a']
A0, A1 = radians(48), radians(312)
EDGE = 5.1


def spot(a, r):
    return 1.0 * r * sin(a), 1.08 * r * cos(a)


def arc(r0, r1, a0, a1):
    """Point on a spiral that opens from r0 to r1, with its arc length."""
    n = 60
    pts = [spot(a0 + (a1 - a0) * i / n, r0 + (r1 - r0) * i / n) for i in range(n + 1)]
    run = [0]
    for p, q in zip(pts, pts[1:]):
        run.append(run[-1] + hypot(q[0] - p[0], q[1] - p[1]))

    def at(s):
        s = min(run[-1], max(0, s))
        for i in range(n):
            if s <= run[i + 1] or i == n - 1:
                t = (s - run[i]) / (run[i + 1] - run[i])
                p, q = pts[i], pts[i + 1]
                d = run[i + 1] - run[i]
                return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t,
                        (q[0] - p[0]) / d, (q[1] - p[1]) / d)
    return at, run[-1]


def masonry(at, length, y0, y1, side, fine=1.0, gaps=()):
    """Coursed rubble face. side = 1 puts the visible face to the left of travel."""
    def p(s, y, d):
        x, z, ux, uz = at(s)
        return x + side * uz * d, y, z - side * ux * d

    n = max(2, round(length / 1.6))
    cuts = sorted({length * i / n for i in range(n + 1)} | {g for a, b, _ in gaps for g in (a, b)})
    for s, t in zip(cuts, cuts[1:]):
        mid = (s + t) / 2
        low = max([h for a, b, h in gaps if a < mid < b] or [None], key=lambda v: v or -9)
        lo_s, lo_t = (low, low) if low is not None else (y0(s), y0(t))
        q = [p(s, lo_s, 0), p(t, lo_t, 0), p(t, y1(t), 0), p(s, y1(s), 0)]
        m.face(q if side < 0 else q[::-1], '4b4740')
    y = min(y0(0), y0(length), y0(length / 2))
    top = max(y1(0), y1(length), y1(length / 2))
    while y < top - .08:
        h = m.rng.uniform(.27, .50) * fine
        s = -m.rng.random() * .5
        while s < length:
            w = m.rng.uniform(.42, 1.15) * fine
            a, b = max(0, s), min(length, s + w)
            mid = (a + b) / 2
            s += w
            if b - a < .12 or y + h * .3 > y1(mid) or y + h < y0(mid):
                continue
            if any(g0 - .05 < b and a < g1 + .05 and y < gh for g0, g1, gh in gaps):
                continue
            hi = min(y + h, y1(mid) + .03)
            j = lambda k: m.rng.uniform(-k, k)
            g = .022
            q = [p(a + g, y + g + j(.02), .05), p(b - g, y + g + j(.02), .05),
                 p(b - g - abs(j(.05)), hi - g + j(.03), .05), p(a + g + abs(j(.05)), hi - g + j(.03), .05)]
            c = tone(m.rng.choice(STONES), m.rng.uniform(.82, 1.14) * (.72 + .28 * min(1, max(0, y + .6) / 1.4)))
            peak = p(mid + j(.12), (y + hi) / 2 + j(.05), .05 + m.rng.uniform(.04, .15))
            if side > 0:
                q = q[::-1]
            for k in range(4):
                e = q[k], q[(k + 1) % 4]
                m.face([e[0], e[1], peak], [tone(c, .62), tone(c, .62), tone(c, 1.08)], smooth=True)
        y += h


def band(r0, r1, a0, a1, y0, y1, color, n=48, sides=True, glow=False):
    for i in range(n):
        a, b = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        P, Q, S, T = spot(a, r0), spot(a, r1), spot(b, r1), spot(b, r0)
        c = tone(color, .94 + .12 * noise(i * .8, y1 * 3))
        m.face([(P[0], y1, P[1]), (Q[0], y1, Q[1]), (S[0], y1, S[1]), (T[0], y1, T[1])], c, glow)
        if sides:
            m.face([(Q[0], y0, Q[1]), (S[0], y0, S[1]), (S[0], y1, S[1]), (Q[0], y1, Q[1])], c, glow)
            m.face([(T[0], y0, T[1]), (P[0], y0, P[1]), (P[0], y1, P[1]), (T[0], y1, T[1])], tone(c, .9), glow)
            m.face([(T[0], y0, T[1]), (S[0], y0, S[1]), (Q[0], y0, Q[1]), (P[0], y0, P[1])], tone(c, .55), glow)


R_OUT, R_IN = 16.6, 9.3


def roofline(a):
    return EDGE + .55 * sin((a - A0) / (A1 - A0) * pi)


# Outer face of the horseshoe, buried by the bank along its rear.
at, L = arc(R_OUT, R_OUT, A0, A1)
turn = lambda s: A0 + (A1 - A0) * s / L


def bank(a):
    """Height of the grass against the outer wall."""
    t = max(0, 1 - abs(a - pi) / radians(74))
    return -.4 + 4.6 * min(1, t * 1.7) ** 1.3


masonry(at, L, lambda s: bank(turn(s)) - .25, lambda s: roofline(turn(s)), -1)
# Returns at the two ends, with a window slot in the ticket office end.
for a, sgn in ((A0, 1), (A1, -1)):
    P, Q = spot(a, R_IN), spot(a, R_OUT)
    d = hypot(Q[0] - P[0], Q[1] - P[1])
    ends = lambda s, P=P, Q=Q, d=d: (P[0] + (Q[0] - P[0]) * s / d, P[1] + (Q[1] - P[1]) * s / d,
                                     (Q[0] - P[0]) / d, (Q[1] - P[1]) / d)
    masonry(ends, d, lambda s: -.6, lambda s: EDGE, -sgn, .9)

# Planted roof inside a concrete coping, roof lights over the galleries.
n = 44
for i in range(n):
    a, b = A0 + (A1 - A0) * i / n, A0 + (A1 - A0) * (i + 1) / n
    for r0, r1 in ((R_IN + .5, 13), (13, R_OUT - .5)):
        q = [(a, r0), (a, r1), (b, r1), (b, r0)]
        m.face([(spot(u, r)[0], roofline(u) - .12, spot(u, r)[1]) for u, r in q],
               [mix('5f7038', '8a8752', noise(u * 5, r * .5)) for u, r in q], smooth=True)
    for r0, r1 in ((R_IN - .12, R_IN + .5), (R_OUT - .5, R_OUT + .16)):
        P, Q, S, T = spot(a, r0), spot(a, r1), spot(b, r1), spot(b, r0)
        ya, yb = roofline(a) + .1, roofline(b) + .1
        c = tone('a9a69d', .92 + .14 * noise(i * .7, r0))
        m.face([(P[0], ya, P[1]), (Q[0], ya, Q[1]), (S[0], yb, S[1]), (T[0], yb, T[1])], c)
        m.face([(Q[0], ya - .34, Q[1]), (S[0], yb - .34, S[1]), (S[0], yb, S[1]), (Q[0], ya, Q[1])], tone(c, .95))
        m.face([(T[0], yb - .34, T[1]), (P[0], ya - .34, P[1]), (P[0], ya, P[1]), (T[0], yb, T[1])], tone(c, .9))
for a in (100, 128, 232, 262):
    a = radians(a)
    x, z = spot(a, 13)
    y = roofline(a)
    m.box((x, y + .3, z), (2.4, .9, 1.5), 'b3b0a7', a)
    m.box((x, y + .78, z), (2.1, .08, 1.2), '6f8790', a)

# Courtyard: exposed concrete frame, deep glazing and a slatted timber soffit.
bays = 20
for i in range(bays):
    a, b = A0 + (A1 - A0) * i / bays, A0 + (A1 - A0) * (i + 1) / bays
    mid = (a + b) / 2
    P, Q = spot(a, R_IN), spot(b, R_IN)
    w = hypot(Q[0] - P[0], Q[1] - P[1])
    ux, uz = (Q[0] - P[0]) / w, (Q[1] - P[1]) / w
    inx, inz = uz * -1, ux
    if inx * -P[0] + inz * -P[1] < 0:
        inx, inz = -inx, -inz

    def at2(u, y, d):
        return P[0] + ux * u + inx * d, y, P[1] + uz * u + inz * d

    def pane(u0, u1, y0, y1, d, color, glow=False):
        m.face([at2(u0, y0, d), at2(u0, y1, d), at2(u1, y1, d), at2(u1, y0, d)], color, glow)
    top = roofline(mid) - .1
    door = i in (4, 15)
    glazed = i % 5 != 2
    pane(0, w, 3.45, top, 0, ['8f8d85', 'a6a39a', 'a19e95', '86847c'])
    ang = atan2(inx, inz)
    if glazed:
        pane(.16, w - .16, .12 if door else .45, 3.45, -.32, '26343a')
        # Warm gallery light in the upper part of the glazing.
        pane(.34, w - .34, 2.55, 3.2, -.29, 'ffdca6', True)
        for u in (.16, w / 2, w - .16):
            c = at2(u, 1.85, -.2)
            m.box(c, (.07, 3.2, .16), '3b3f40', ang)
        for y in (.5, 2.45, 3.32):
            m.box(at2(w / 2, y, -.2), (w - .3, .07, .16), '3b3f40', ang)
        if not door:
            m.box(at2(w / 2, .2, -.12), (w - .2, .52, .34), '8d8a82', ang)
    else:
        line = lambda s, P=P, ux=ux, uz=uz: (P[0] + ux * s, P[1] + uz * s, ux, uz)
        masonry(line, w, lambda s: -.1, lambda s: 3.45, 1, .85)
    m.box(at2(0, 1.7, .04), (.42, 3.5, .5), '9c9a92', ang)
    m.box(at2(w / 2, 3.52, .16), (w + .1, .3, .7), 'aaa79e', ang)

# Upper lobby: concrete and glass box with a door on to the roof garden.
ua = radians(196)
ux0, uz0 = spot(ua, 13.0)
m.box((ux0, 7.0, uz0), (6.4, 2.9, 4.4), '9b9890', ua)
m.box((ux0, 8.55, uz0), (7.2, .26, 5.2), 'aeaba2', ua)
for s in (-1, 1):
    c, d = cos(ua), sin(ua)
    fx, fz = ux0 + d * 2.23 * s, uz0 + c * 2.23 * s
    m.box((fx, 7.0, fz), (4.9, 2.2, .08), '2b3a40', ua)
    m.box((fx + d * .05 * s, 7.55, fz + c * .05 * s), (4.4, .75, .05), 'ffdca6', ua, True)
    for k in range(-2, 3):
        m.box((fx + c * 1.2 * k, 7.0, fz - d * 1.2 * k), (.08, 2.25, .2), '3b3f40', ua)

# Free standing wall that leads visitors around half a turn into the court.
lead, LL = arc(20.4, 12.9, radians(-104), radians(39))
low = lambda s: 1.5 + 2.6 * min(1, s / (LL * .55)) ** .8
masonry(lead, LL, lambda s: -.7, low, -1)
inner = lambda s: (lambda x, z, ux, uz: (x + uz * .55, z - ux * .55, ux, uz))(*lead(s))
masonry(lambda s: (lambda x, z, a, b: (x + b * .55, z - a * .55, a, b))(*lead(s)), LL, lambda s: -.7, low, 1)
for i in range(40):
    s, t = LL * i / 40, LL * (i + 1) / 40
    P, Q, S, T = lead(s), inner(s), inner(t), lead(t)
    q = [(P[0], low(s), P[1]), (T[0], low(t), T[1]), (S[0], low(t), S[1]), (Q[0], low(s), Q[1])]
    m.face(q, tone('8f887b', .85 + .3 * m.rng.random()))
for s, flip in ((0, 1), (LL, 0)):
    P, Q = lead(s), inner(s)
    q = [(P[0], -.7, P[1]), (Q[0], -.7, Q[1]), (Q[0], low(s), Q[1]), (P[0], low(s), P[1])]
    m.face(q if flip else q[::-1], '7d766b')


# Ground: gravel court, stone path, the grass bank against the rear wall.
def court(r, a):
    return mix('9a917f', '7f8a55', noise(r * .6, a * 4) * .7)


for i in range(40):
    a, b = -pi + 2 * pi * i / 40, -pi + 2 * pi * (i + 1) / 40
    for r0, r1 in ((0, 4.4), (4.4, R_IN + .3)):
        q = [(a, r0), (a, r1), (b, r1), (b, r0)]
        pts = [(spot(u, r)[0], .07, spot(u, r)[1]) for u, r in (q if r0 else q[1:])]
        if not r0:
            pts = [(0, .07, 0)] + pts[:2]
        grass = r0 == 0
        m.face(pts, [mix('66773f', '7d8650', noise(p[0], p[2])) if grass else court(p[0], p[2]) for p in pts], smooth=True)
band(4.35, 4.6, 0, 2 * pi - 1e-6, 0, .2, '8c887e', 32)
steps = [(R_OUT - .1, 0), (R_OUT + 3, 1), (R_OUT + 6.4, 2), (R_OUT + 9.4, 3)]
for i in range(30):
    a, b = radians(100) + radians(160) * i / 30, radians(100) + radians(160) * (i + 1) / 30
    for (r0, k0), (r1, k1) in zip(steps, steps[1:]):
        lift = lambda u, k: (bank(u) + .5) * (1, .8, .3, 0)[k] - (.5 if k < 3 else 1.6)
        q = [(a, r0, k0), (a, r1, k1), (b, r1, k1), (b, r0, k0)]
        m.face([(spot(u, r)[0], lift(u, k), spot(u, r)[1]) for u, r, k in q],
               [mix('4f6233', '7f8449', noise(u * 9, r * .4)) for u, r, k in q], smooth=True)
for i in range(26):
    s = LL * (i + .5) / 26
    x, z, ux, uz = lead(s)
    for k in range(2):
        d = -1.0 - 1.25 * k
        m.box((x - uz * d * -1, .02, z + ux * d * -1), (1.15, .14, LL / 26 - .12),
              m.rng.choice(['9c9484', '8d8678', 'a79f8e']), atan2(ux, uz), vary=.1, bottom=False)
# Level gravel apron in front, graded into the lower lawn beyond it.
rows = [(8.8, .02, 0), (23.4, .02, 0), (25.6, -.8, 1), (29.5, -2.4, 1)]
for i in range(26):
    a, b = radians(-112 + 224 * i / 26), radians(-112 + 224 * (i + 1) / 26)
    for (r0, y0, g0), (r1, y1, g1) in zip(rows, rows[1:]):
        q = [(a, r0, y0, g0), (a, r1, y1, g1), (b, r1, y1, g1), (b, r0, y0, g0)]
        m.face([(spot(u, r)[0], y, spot(u, r)[1]) for u, r, y, g in q],
               [mix('9a917f', '6d7b46', .9 if g else .5 * noise(u * 8, r)) for u, r, y, g in q], smooth=True)
# One young tree in the court and pines on the bank.
m.pine(-1.6, .1, .8, 5.0, (.03, .02), .85, 5)
for a, r, h in ((128, 21.5, 8.5), (160, 23, 9.5), (207, 22.6, 8.8), (238, 21.6, 7.8)):
    x, z = spot(radians(a), r)
    m.pine(x, .4, z, h, (.05, -.03), 1, 6)
for i in range(7):
    a = radians(66 + 6 * i)
    x, z = spot(a, 19)
    m.box((x, .12, z), (.2, .7, .2), '3d4040', a)
    m.box((x, .5, z), (.2, .1, .2), 'ffdca6', a, True)

if __name__ == '__main__':
    m.save()
