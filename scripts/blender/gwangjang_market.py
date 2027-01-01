"""Shapes of Gwangjang Market: stalls with tarpaulins, shop fronts, hanbok on stands, boards, gates and the vaulted roof, for public/markets/gwangjang-kit.js.

  python scripts/blender/gwangjang_market.py PLACES.json OUT.glb [name ...]      (pip install bpy; PLACES.json comes from gwangjang_sheet.py)

One mesh per shape, all on the one sheet of pictures. Numbers are whole: places in steps of 1/3000 of 10 m, directions in 8 bits, the shade between things
(baked here) and the colour in 8 bits. The fourth colour number: under .5 how glossy (0 cloth, .25 paint, .5 steel), over .5 how much it shines by itself.
Sizes were judged by eye from the picture articles named in public/markets/gwangjang-plan.js (추정). Local x along the wall or lane, y up, z to the front.
"""
import json, math, random, struct, sys
import numpy as np
import bpy

sin, cos, pi, hypot = math.sin, math.cos, math.pi, math.hypot
A = json.load(open(sys.argv[1])); OUT = sys.argv[2]; ONLY = sys.argv[3:]
R = random.Random(3)
UNIT = 10 / 30000
CLOTH, PAINT, STEEL = 0, .25, .5
def glow(k): return .5 + k / 2


def rgb(h): return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)
def T(name, x0=0, y0=0, x1=1, y1=1):
    """a part of a picture, counted from its upper left corner"""
    x, y, w, h = A['at'][name]; e = .5; return ((x + e + x0 * (w - 2 * e)) / A['w'], (y + e + y0 * (h - 2 * e)) / A['h'], (x + e + x1 * (w - 2 * e)) / A['w'], (y + e + y1 * (h - 2 * e)) / A['h'])
WHITE = T('white', .4, .4, .6, .6)


class Kit:
    def __init__(s): s.P, s.N, s.U, s.C, s.I, s.M, s.keep = [], [], [], [], [], np.eye(4), []

    def push(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1):
        s.keep.append(s.M); c, n = cos(ry), sin(ry); Y = np.array([[c, 0, n, 0], [0, 1, 0, 0], [-n, 0, c, 0], [0, 0, 0, 1.]]); c, n = cos(rx), sin(rx); X = np.array([[1, 0, 0, 0], [0, c, -n, 0], [0, n, c, 0], [0, 0, 0, 1.]]); c, n = cos(rz), sin(rz); Z = np.array([[c, -n, 0, 0], [n, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]])
        t = np.eye(4); t[:3, 3] = (x, y, z); s.M = s.M @ t @ Y @ X @ Z @ np.diag([k, k, k, 1]); return s

    def pop(s): s.M = s.keep.pop(); return s

    def add(s, P, F, uv, col, m, N=None):
        """points, faces of 3 or 4, sheet position of each point; flat faces unless directions are given"""
        P = np.asarray(P, float); P = P @ s.M[:3, :3].T + s.M[:3, 3]; col = rgb(col) if isinstance(col, int) else col
        if N is not None:
            N = np.asarray(N, float) @ s.M[:3, :3].T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); b = len(s.P); s.P += list(P); s.N += list(N); s.U += list(uv); s.C += [(*col, m)] * len(P)
            for f in F: s.I += [(b + f[0], b + f[k], b + f[k + 1]) for k in range(1, len(f) - 1) if len({f[0], f[k], f[k + 1]}) == 3]
            return s
        for f in F:
            q = P[list(f)]; n = np.cross(q[1] - q[0], q[2] - q[0]); L = np.linalg.norm(n)
            if L < 1e-12: continue
            b = len(s.P); s.P += list(q); s.N += [n / L] * len(f); s.U += [uv[i] for i in f] if len(uv) == len(P) else list(uv)[:len(f)]; s.C += [(*col, m)] * len(f); s.I += [(b, b + k, b + k + 1) for k in range(1, len(f) - 1)]
        return s

    def quad(s, a, b, c, d, t=WHITE, col=0xffffff, m=CLOTH, both=False):
        """a lower left, b lower right, c upper right, d upper left, as seen from the front"""
        u = [(t[0], t[3]), (t[2], t[3]), (t[2], t[1]), (t[0], t[1])]; s.add([a, b, c, d], [(0, 1, 2, 3)], u, col, m)
        if both: s.add([b, a, d, c], [(0, 1, 2, 3)], [u[1], u[0], u[3], u[2]], col, m)
        return s

    def box(s, x, y, z, w, h, d, col=0xffffff, m=PAINT, front=None, top=None, side=None, skip='', ends=None):
        """x, z middle, y foot. front, top, side: pictures. skip: faces left out (b bottom, k back, l, r, f, t)"""
        x0, x1, y1, z0, z1 = x - w / 2, x + w / 2, y + h, z - d / 2, z + d / 2; f, t, e = front or side or WHITE, top or WHITE, side or WHITE
        if 'f' not in skip: s.quad((x0, y, z1), (x1, y, z1), (x1, y1, z1), (x0, y1, z1), f, col, m)
        if 'k' not in skip: s.quad((x1, y, z0), (x0, y, z0), (x0, y1, z0), (x1, y1, z0), e, col, m)
        if 'l' not in skip: s.quad((x0, y, z0), (x0, y, z1), (x0, y1, z1), (x0, y1, z0), e, col, m)
        if 'r' not in skip: s.quad((x1, y, z1), (x1, y, z0), (x1, y1, z0), (x1, y1, z1), e, col, m)
        if 't' not in skip: s.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), t, col, m)
        if 'b' not in skip: s.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), WHITE, col, m)
        return s

    def bar(s, a, b, r, col, m=PAINT, t=WHITE, up=(0, 1, 0), flat=1):
        """square bar from a to b, 4 faces"""
        a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); u = np.array(up, float)
        if abs(d @ u) > .95: u = np.array([1., 0, 0])
        v = np.cross(d, u); v /= np.linalg.norm(v); u = np.cross(v, d); u *= r * flat; v *= r
        c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; p = [a + v * i + u * j for i, j in c] + [b + v * i + u * j for i, j in c]
        q = [(t[0], t[3]), (t[2], t[3]), (t[2], t[1]), (t[0], t[1])]
        if r <= .03 and t == WHITE: return s.add(p, [(i, 4 + i, 4 + (i + 1) % 4, (i + 1) % 4) for i in range(4)], [q[0]] * 8, col, m, [v * i + u * j for i, j in c] * 2)  # thin rods: round shading, half the points
        for i in range(4): j = (i + 1) % 4; s.add([p[i], p[4 + i], p[4 + j], p[j]], [(0, 1, 2, 3)], q, col, m)
        return s

    def tube(s, pts, r, col, m=PAINT, n=6, t=WHITE):
        pts = [np.array(p, float) for p in pts]; P, N, U = [], [], []; k = len(pts); last = np.array([.3, .2, .93])
        for i, p in enumerate(pts):
            d = pts[min(i + 1, k - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d); v = np.cross(d, last); v /= np.linalg.norm(v); w = np.cross(v, d); q = r[i] if isinstance(r, (list, tuple)) else r; last = w
            for j in range(n): a = j / n * 2 * pi; e = v * cos(a) + w * sin(a); P.append(p + e * q); N.append(e); U.append((t[0] + (t[2] - t[0]) * j / n, t[1] + (t[3] - t[1]) * i / (k - 1)))
        return s.add(P, [(i * n + j, i * n + n + j, i * n + n + (j + 1) % n, i * n + (j + 1) % n) for i in range(k - 1) for j in range(n)], U, col, m, N)

    def lathe(s, prof, col, m=PAINT, n=12, t=WHITE, top=None, sharp=True, arc=1):
        """profile of (radius, height) from the foot up; the outside is on the right of the way. top: picture seen from above on the last ring"""
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            d = hypot(r1 - r0, y1 - y0) or 1; ny, nr = -(r1 - r0) / d, (y1 - y0) / d; P, N, U = [], [], []
            for r, y, v in ((r0, y0, 1), (r1, y1, 0)):
                for i in range(n + 1): a = i / n * 2 * pi * arc; P.append((r * sin(a), y, r * cos(a))); N.append((nr * sin(a), ny, nr * cos(a))); U.append((t[0] + (t[2] - t[0]) * (i / n), t[1] + (t[3] - t[1]) * v))
            s.add(P, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], U, col, m, N)
        if top: s.disc(prof[-1][0], prof[-1][1], top, n)
        return s

    def disc(s, r, y, t, n=12, col=0xffffff, m=PAINT, up=0):
        P = [(0, y + up, 0)] + [(r * sin(i / n * 2 * pi), y, r * cos(i / n * 2 * pi)) for i in range(n)]; cx, cy, a, b = (t[0] + t[2]) / 2, (t[1] + t[3]) / 2, (t[2] - t[0]) / 2, (t[3] - t[1]) / 2; U = [(cx, cy)] + [(cx + a * sin(i / n * 2 * pi), cy + b * cos(i / n * 2 * pi)) for i in range(n)]
        return s.add(P, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], U, col, m, [(0, 1, 0)] + [(sin(i / n * 2 * pi) * .5, 1, cos(i / n * 2 * pi) * .5) for i in range(n)])

    def grid(s, f, nu, nv, t, col=0xffffff, m=CLOTH, both=False):
        """a sheet f(u, v) with u to the right and v upwards"""
        g = np.array([[f(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], float); du = np.gradient(g, axis=1); dv = np.gradient(g, axis=0); n = np.cross(du, dv).reshape(-1, 3); U = [(t[0] + (t[2] - t[0]) * i / nu, t[3] + (t[1] - t[3]) * j / nv) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1
        F = [(j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i) for j in range(nv) for i in range(nu)]; s.add(g.reshape(-1, 3), F, U, col, m, n)
        if both: s.add(g.reshape(-1, 3), [q[::-1] for q in F], U, col, m, -n)
        return s

    def heap(s, x, y, z, w, d, up, t, nu=6, nv=4, seed=0, m=.12, tilt=0):
        """a heap of goods seen from above on a picture, `tilt` raises the far edge"""
        def f(u, v): e = min(u, 1 - u, .25) * 4 * min(v, 1 - v, .25) * 4; return (x + (u - .5) * w, y + up * min(1, e + .0) * (.72 + .28 * sin(u * 17 + seed) * cos(v * 13 + seed)) + tilt * v, z + d / 2 - v * d)
        return s.grid(f, nu, nv, t, m=m)


# ---------------------------------------------------------------- small things
def bulb(k, x, y, z, cord=.35):
    """white LED lamp: black cord and socket, grey neck, milky cylinder with a round foot (12 cm)"""
    k.push(x, y, z); k.bar((0, .1, 0), (0, .1 + cord, 0), .006, 0x141414); k.lathe([(.022, .045), (.024, .11)], 0x1a1a1a, PAINT, 5); k.lathe([(.057, 0), (.046, .035), (.02, .06)], 0xb9bcc0, PAINT, 6); k.lathe([(.03, -.145), (.058, -.115), (.057, 0)], 0xffe9c4, glow(1), 7); k.push(0, -.145, 0, 0, pi).disc(.03, 0, WHITE, 7, 0xfff6e4, glow(1)).pop(); k.pop()


def pot(k, x, y, z, r, h, t=None, lid=False, n=10):
    k.push(x, y, z); k.lathe([(r * .97, 0), (r, .02), (r, h), (r * 1.05, h + .01), (r * 1.05, h + .025), (r * .97, h + .025), (r * .95, h * .82)], 0xc9cdd0, STEEL, n, T('steel'))
    if lid: k.lathe([(r * .98, h + .025), (r * .7, h + .07), (r * .12, h + .09), (.0, h + .092)], 0xd3d6d8, STEEL, n); k.lathe([(.025, h + .09), (.03, h + .12), (0, h + .125)], 0x1c1c1c, PAINT, 6)
    else: k.disc(r * .95, h * .84, t or T('banchan', .77, .06, .98, .44), n)
    for e in (-1, 1): k.tube([(e * r, h * .72, -.05), (e * (r + .045), h * .74, -.04), (e * (r + .045), h * .74, .04), (e * r, h * .72, .05)], .009, 0xb4b8bb, STEEL, 4)
    k.pop()


def bowls(k, x, y, z, n=8, r=.075, c=0xcfd3d6, m=STEEL):
    k.push(x, y, z); k.lathe([(r * .5, 0), (r * .85, .03), (r, .055)], c, m, 8); h = .055
    for i in range(1, n): k.lathe([(r * .93, h - .008), (r, h + .016)], c, m, 8); h += .018
    k.lathe([(r, h), (r * .55, h - .035), (0, h - .038)], c, m, 8); k.pop()


def bottle(k, x, y, z, c=0x2c6a38, label=0xf4f4f0, h=.27):
    k.push(x, y, z); k.lathe([(.033, 0), (.034, .02), (.034, h * .6), (.014, h * .8), (.014, h), (0, h)], c, .4, 7); k.lathe([(.0348, h * .18), (.0348, h * .5)], label, CLOTH, 7); k.pop()


def can(k, x, y, z, what=0):
    """steel can with spoons and chopsticks, or a stack of paper cups"""
    k.push(x, y, z)
    if what: k.lathe([(.028, 0), (.038, .09), (.04, .1), (.04, .34), (.036, .345), (.0, .3)], 0xf6f4ee, CLOTH, 8)
    else:
        k.lathe([(.05, 0), (.05, .13), (.046, .13), (.044, .02)], 0xc6cacd, STEEL, 9)
        for i in range(6): a = i * 1.1; k.bar((cos(a) * .02, .04, sin(a) * .02), (cos(a) * .05, .23 + .02 * (i % 3), sin(a) * .05), .004, 0xd4d7d9 if i % 2 else 0xa8743c, STEEL if i % 2 else CLOTH)
    k.pop()


def pile(k, n, r, i):
    """pancakes on each other, seen from the side"""
    p = [(r * .9, 0)]
    for j in range(n): p += [(r + .006 * sin(j * 5 + i), .012 + j * .024), (r * .955 + .004 * sin(j * 3 + i), .024 + j * .024)]
    k.lathe(p[:-1] + [(r, .02 + n * .024)], 0xb87c30, .15, 9)


def dish(k, x, y, z, t, r=.1, up=.03):
    k.push(x, y, z); k.lathe([(r * .6, 0), (r, .022), (r * .96, .024)], 0xf2f2ee, PAINT, 10); k.disc(r * .95, .022, t, 10, up=up, m=.12); k.pop()


def cooker(k, x, y, z):
    k.push(x, y, z); k.lathe([(.17, 0), (.185, .03), (.185, .22), (.19, .24)], 0xb9bdc0, STEEL, 14, T('steel')); k.lathe([(.19, .24), (.19, .28), (.165, .34), (.06, .365), (0, .368)], 0x26282a, .32, 14); k.tube([(-.1, .345, 0), (-.08, .40, 0), (.08, .40, 0), (.1, .345, 0)], .014, 0x101010, PAINT, 5); k.box(0, .07, .185, .1, .09, .02, 0x1c1d1f, PAINT, skip='kb'); k.pop()


def jeogori(k, col, trim, rib, t, fold=True, s=1):
    """hanbok jacket, 3D: body, two wide curved sleeves, white collar, long ribbons. Neck at the origin, sleeves hang and bend"""
    for e in (-1, 1): k.grid(lambda u, v, e=e: ((u - .5) * (.40 + .05 * (1 - v)) * (1 - .25 * max(0, v - .75) * 4 * .6), -.36 * (1 - v) - .06 * abs(u * 2 - 1) ** 2 * v, e * (.05 + .085 * (1 - (u * 2 - 1) ** 2) ** .5 * (1 + .1 * sin(u * 30))) * 1), 8, 4, t, col, .1) if e > 0 else k.grid(lambda u, v: ((.5 - u) * (.40 + .05 * (1 - v)) * (1 - .25 * max(0, v - .75) * 4 * .6), -.36 * (1 - v) - .06 * abs(u * 2 - 1) ** 2 * v, -(.05 + .085 * (1 - (u * 2 - 1) ** 2) ** .5)), 6, 3, t, col, .1)
    for e in (-1, 1):
        path = [(e * .15, -.10, 0), (e * .25, -.19, .02), (e * .31, -.33, .06), (e * .27, -.46, .14), (e * .15, -.52, .21)] if fold else [(e * .15, -.09, 0), (e * .28, -.17, 0), (e * .40, -.27, 0), (e * .47, -.36, .01)]
        k.tube(path, [.075, .09, .105, .095, .055] if fold else [.075, .09, .1, .08], col, .1, 8, t)
        k.tube([path[-2], [a * .1 + b * .9 for a, b in zip(path[-2], path[-1])], [b + (b - a) * .06 for a, b in zip(path[-2], path[-1])]], [.0, .062 if fold else .083, .06], trim, .1, 8)
    k.tube([(-.055, .03, -.03), (-.06, 0, .05), (-.02, -.09, .125), (.045, -.19, .142)], .014, trim, CLOTH, 4); k.tube([(.055, .03, -.03), (.06, 0, .05), (.03, -.06, .115), (0, -.12, .13)], .014, trim, CLOTH, 4)
    for x, L in ((.035, .62), (.075, .5)): k.grid(lambda u, v: (x + (u - .5) * .035 + .012 * sin(v * 5), -.2 - L * (1 - v), .155 + .03 * (1 - v)), 1, 4, WHITE, rib, .1, True)
    k.push(.05, -.2, .16); k.box(-.03, -.015, 0, .07, .035, .02, rib, .1); k.box(.05, -.015, 0, .05, .035, .02, rib, .1); k.pop()


def chima(k, col, t, h=1.02, r=.36, n=26, foot=0):
    """full pleated skirt from the chest to the floor"""
    k.grid(lambda u, v: ((.13 + (r - .13) * (1 - v) ** .8 + .016 * (1 - v) * sin(u * 2 * pi * 13)) * sin(u * 2 * pi), foot + h * v, (.11 + (r - .13) * (1 - v) ** .8 * .92 + .016 * (1 - v) * sin(u * 2 * pi * 13)) * cos(u * 2 * pi)), n, 4, t, col, .1)


def doll(k, x, z, ry, coat, skirt, rib, ct='brocade', st='gauze', trim=0xf5f3ee, saek=False):
    """a stand with a hanbok: black neck knob, jacket over a full skirt (tailor's dummy without a head)"""
    k.push(x, .02, z, ry); k.lathe([(.16, 0), (.15, .02), (.02, .03)], 0x222222, PAINT, 10); chima(k, skirt, T(st)); k.push(0, 1.32, 0); k.lathe([(.06, -.03), (.045, .05), (.047, .08)], 0xf0ece4, CLOTH, 8); k.lathe([(.049, .08), (.05, .095), (.018, .11), (.026, .15), (.012, .19), (0, .195)], 0x161616, .35, 8)
    jeogori(k, coat, trim, rib, T(ct)); k.pop(); k.pop()


def menu_plate(k, x, y, z, name, w, h, ry=0, both=True, c=0xffffff, lit=.05):
    k.push(x, y, z, ry); t = T(name)
    for e in (0, pi): k.push(0, 0, 0, e).quad((-w / 2, -h, .008), (w / 2, -h, .008), (w / 2, 0, .008), (-w / 2, 0, .008), t, c, glow(lit)).pop()
    for e in (-1, 1): k.bar((e * w * .4, 0, 0), (e * w * .4, .16, 0), .003, 0x555555)
    k.pop()


def cloth_plate(k, x, y, z, name, w, h, ry=0, rx=0):
    k.push(x, y, z, ry, rx); k.grid(lambda u, v: ((u - .5) * w, -h * (1 - v), .02 * sin(u * 5 + 1) * (1 - v) + .012 * sin(v * 7)), 4, 4, T(name), 0xffffff, .1); t = T(name); k.grid(lambda u, v: ((.5 - u) * w, -h * (1 - v), .02 * sin((1 - u) * 5 + 1) * (1 - v) + .012 * sin(v * 7) - .004), 4, 4, t, 0xffffff, .1); k.pop()


# ---------------------------------------------------------------- the food stall: 3.9 m along the lane, a ring of steel counters with the cook inside, guests on both long sides
HX, HZ, TOP = 1.95, .75, .80
def stall(kind, seed):
    k = Kit(); q = random.Random(seed); st = T('steel')
    for e in (-1, 1):  # counters along both sides, tiled base, steel top with a rolled edge
        for i in range(6): k.box(-1.93 + 3.86 * (i + .5) / 6, .06, e * .56, 3.86 / 6, TOP - .10, .30, [0xffffff, 0xdfe6e8, 0xe4e7e8][kind], PAINT if kind != 2 else .4, side=T('tiles') if kind != 2 else T('steel'), skip='bt' + ('' if i == 0 else 'l') + ('' if i == 5 else 'r')); k.box(0, TOP - .04, e * .545, 3.9, .04, .42, 0xd2d6d9, STEEL, top=st, skip='b')
        k.box(0, 0, e * .54, 3.7, .06, .24, 0x3a3834, CLOTH, skip='bt')
        # bench: a plank on two trestles
        k.box(0, .395, e * 1.03, 3.3, .04, .26, 0xffffff, .12, top=T('wood'), side=T('wood', 0, .6, 1, .8))
        for a in (-1.3, 0, 1.3): k.box(a, 0, e * 1.03, .05, .4, .2, 0x7a5a3a, CLOTH, skip='bt')
    k.box(-1.72, .06, 0, .42, TOP - .10, .74, 0xc9cdd0, STEEL, side=st, skip='b')
    # frame of angle steel, a sheet of tarpaulin over it, cardboard laid under the middle
    for a in (-HX, 0, HX):
        for e in (-1, 1): k.bar((a, 0 if a else TOP, e * .74), (a, 2.32, e * .74), .018, 0x9aa0a3, PAINT)
        k.bar((a, 2.32, -.98), (a, 2.32, .98), .016, 0x8f9598, PAINT); k.bar((a, 2.32, 0), (a, 2.52, 0), .014, 0x8f9598); k.bar((a, 2.34, -.98), (a, 2.52, 0), .013, 0x8f9598); k.bar((a, 2.52, 0), (a, 2.34, .98), .013, 0x8f9598)
    for e in (-1, 1): k.bar((-2.02, 2.32, e * .74), (2.02, 2.32, e * .74), .016, 0x9aa0a3); k.bar((-2.02, 2.34, e * .98), (2.02, 2.34, e * .98), .014, 0x9aa0a3)
    tp = T('tarp')
    for e in (-1, 1): k.grid(lambda u, v, e=e: ((u - .5) * 4.12 * e, 2.545 - .19 * (1 - v) - .035 * sin(u * 4 * pi) ** 2 * sin(v * pi) - (.10 + .03 * sin(u * 23 + seed)) * max(0, .12 - v) / .12, e * (1.04 * (1 - v) + (.03 if v < .1 else 0))), 12, 5, tp, [0xe6e6de, 0xdfe2e0, 0xd9d6c8][kind], .16, True)
    for i, a in enumerate((-1.02, .98)):
        for e in (-1, 1):
            if q.random() < .75: k.push(a, 2.42, e * .47, 0, e * .18).quad((.86, 0, -.38), (-.86, 0, -.38), (-.86, 0, .38), (.86, 0, .38), T('card', 0, .0, 1, 1), 0xffffff, CLOTH).pop()
    # lamps in a row, a box with switches, wires
    for i in range(6): a = -1.62 + i * .65; bulb(k, a, 1.93 + .05 * (i % 3), .34 * (-1) ** i, .4)
    k.tube([(-1.95, 2.3, .3), (-.9, 2.24, .34), (0, 2.31, .2), (1, 2.25, .32), (1.95, 2.3, .3)], .007, 0x1a1a1a, PAINT, 4); k.box(1.93, 1.5, .5, .06, .16, .1, 0xe9e4d4, PAINT)
    # plates, sheets of paper and printed cloths along the edge
    P = [['hang1', 'hang0', 'hang4', 'hang1'], ['hang2', 'hang5', 'hang2', 'hang6'], ['hang3', 'hang7', 'hang0', 'hang3']][kind]; Q = ['paper0', 'paper1', 'paper2'][kind]; C = [['cloth0', 'cloth1'], ['cloth2', 'cloth1'], ['cloth3', 'cloth0']][kind]
    for i, n in enumerate(P): w = .36; h = w * A['at'][n][3] / A['at'][n][2]; menu_plate(k, -1.5 + i * .98, 2.34, .97 * (-1) ** i, n, w, h, 0)
    for e, a in ((1, .55), (-1, -.6)): menu_plate(k, a, 2.24, e * .8, Q, .3, .41, .06 * e, lit=.02)
    cloth_plate(k, 1.36, 2.31, 1.0, C[0], .44, .55, .03); cloth_plate(k, -1.0, 2.31, -1.0, C[1], .44, .55, pi - .03)
    # what stands on the counters
    cells = lambda i: T('banchan', i % 4 / 4 + .03, i // 4 / 2 + .06, i % 4 / 4 + .22, i // 4 / 2 + .44)
    if kind == 0:
        pot(k, -1.72, TOP - .02, .12, .25, .34); pot(k, -1.72, TOP - .02, -.34, .16, .2, lid=True); k.box(-1.45, TOP, -.02, .02, .3, .9, 0xc4c8cb, STEEL, side=T('steel'), skip='b')
        cooker(k, 1.2, TOP, -.52); [bowls(k, -1.05 + i * .17, TOP, -.46, 6 + i % 3 * 3) for i in range(3)]; [bowls(k, .55 + i * .17, TOP, .46, 5 + i * 3) for i in range(2)]
        k.box(-.2, TOP, -.5, .7, .05, .3, 0xc6cacd, STEEL, skip='b'); k.heap(-.2, TOP + .05, -.5, .66, .28, .06, T('banchan', .27, .55, .48, .94), 5, 3)
        for i, (x, e) in enumerate([(-.7, .48), (.1, .5), (1.4, .48), (.75, -.5)]): dish(k, x, TOP, e, [T('banchan', .02, .06, .22, .44), T('banchan', .27, .06, .47, .44), cells(5), cells(4)][i])
        k.heap(1.75, TOP, .5, .3, .3, .16, T('snacks', .1, .1, .35, .5), 4, 3)
    elif kind == 1:
        k.box(-.75, TOP, .5, 1.5, .05, .36, 0x2a2826, .4, skip='bt'); k.quad((-1.5, TOP + .051, .68), (0, TOP + .051, .68), (0, TOP + .051, .32), (-1.5, TOP + .051, .32), T('griddle', 0, 0, 1, .52), 0xffffff, .3)
        for i in range(5):  # stacks of pancakes
            x, z, n = [(.35, .5, 7), (.68, .47, 5), (-1.2, -.5, 8), (-.86, -.5, 6), (-.52, -.5, 4)][i]; k.push(x, TOP, z)
            pile(k, n, .132, i); k.disc(.132, .02 + n * .024, T('griddle', .30, .02, .50, .46), 11, up=.012, m=.2); k.pop()
        pot(k, -1.72, TOP - .02, .05, .24, .26, T('nuts', .77, .56, .98, .94)); [bottle(k, .1 + i * .09, TOP, -.42, [0xe8e2c4, 0x2c6a38][i % 2], [0xf4f4f0, 0x2a8a4a][i % 2]) for i in range(6)]; bowls(k, 1.0, TOP, .47, 9); bowls(k, 1.2, TOP, .47, 5, .06, 0xe6b84a, PAINT)
        for i, (x, e) in enumerate([(1.5, .5), (.95, -.5), (1.35, -.5)]): dish(k, x, TOP, e, cells(i * 2 + 1), .11)
        k.box(1.7, TOP, -.45, .3, .24, .3, 0xffffff, CLOTH, side=T('card', 0, .5, .4, 1), top=T('card', .4, 0, 1, .5), skip='b')
    else:
        k.box(-.95, TOP, .5, 1.1, .07, .36, 0xc6cacd, STEEL, skip='bt'); k.heap(-.95, TOP + .05, .5, 1.06, .33, .07, T('banchan', .01, .52, .49, .98), 8, 3)
        k.box(.35, TOP, .5, 1.2, .04, .36, 0xc6cacd, STEEL, skip='bt'); rolls_(k, .35, TOP + .04, .5, 1.1, 6)
        k.box(-.6, TOP, -.5, 1.5, .06, .34, 0xc6cacd, STEEL, skip='bt'); k.heap(-.6, TOP + .04, -.5, 1.46, .32, .06, T('banchan', .0, .0, 1, .48), 10, 3)
        pot(k, -1.72, TOP - .02, .05, .23, .24, T('banchan', .02, .55, .23, .94)); cooker(k, 1.55, TOP, .5); bowls(k, .5, TOP, -.48, 10); bowls(k, .68, TOP, -.48, 6)
        for i in range(3): dish(k, .95 + i * .26, TOP, -.5, cells([7, 2, 5][i]), .1)
    for x, e, w in ((-.35, .42, 0), (.95, .62, 1), (-.1 if kind else -1.35, -.42 if kind else .42, 0), (1.62, -.62, 1)): can(k, x, TOP, e, w)
    for i in range(3): bottle(k, 1.05 + i * .085 if kind != 2 else 1.12 + i * .08, TOP, .42 if kind != 1 else -.4, [0x2c6a38, 0xcfe0e6, 0x6a3a1a][i], [0xf4f4f0, 0x3a78b8, 0xe8b81e][i])
    k.box(.5, 0, 0, .34, .3, .3, [0x2456a8, 0xb82a24, 0x2a7a4a][kind], PAINT, skip='b'); k.lathe([(0, 0)], 0) if 0 else None
    return k


def stall_shut(seed=0):
    """the stall at night: the same frame and counters under a tied down tarpaulin"""
    k = Kit(); tp = T('tarp'); q = random.Random(seed)
    for a in (-HX, HX):
        for e in (-1, 1): k.bar((a, 0, e * .74), (a, 2.32, e * .74), .018, 0x9aa0a3)
    for e in (-1, 1):
        k.grid(lambda u, v, e=e: ((u - .5) * 4.12 * e, 2.545 - .19 * (1 - v) - .035 * sin(u * 4 * pi) ** 2 * sin(v * pi), e * 1.04 * (1 - v)), 8, 3, tp, 0xe2e2da, .16, True)
        k.grid(lambda u, v, e=e: ((u - .5) * 4.0 * e, .08 + v * 1.12 - .05 * sin(u * 9 + e), e * (.80 + .05 * sin(u * 17 + e) * (1 - v) + .03 * sin(u * 7) - .30 * max(0, v - .8) / .2)), 14, 4, tp, [0x5f7f9a, 0x55705f][seed], .16)
        k.box(0, .395, e * 1.03, 3.3, .04, .26, 0xffffff, .12, top=T('wood'), side=T('wood', 0, .6, 1, .8)); [k.box(a, 0, e * 1.03, .05, .4, .2, 0x7a5a3a, CLOTH, skip='bt') for a in (-1.3, 0, 1.3)]
        k.grid(lambda u, v, e=e: (e * (2.0 + .03 * sin(v * 9)), .08 + v * 1.12, (.5 - u) * 1.5 * e), 4, 2, tp, [0x5f7f9a, 0x55705f][seed], .16)
        k.tube([(-1.9, .75, e * .87), (0, .7, e * .9), (1.9, .75, e * .87)], .008, 0xd8a838, CLOTH, 4)
    k.grid(lambda u, v: ((u - .5) * 4, 1.2 + .12 * sin(u * 11) * sin(v * pi) + .1 * sin(v * pi), .5 - v), 12, 4, tp, [0x5f7f9a, 0x55705f][seed], .16); return k


# ---------------------------------------------------------------- shop fronts, 4.3 m wide. deep: goods stand .72 m out, else a flat rack of .26 m; the merchant stands on the right
W0 = 4.3; X0, X1 = -W0 / 2 + .16, W0 / 2 - 1.1
def shell(k, back, deep, light=True, wall=0xffffff):
    """the open front: wall behind the goods up to 2.5 m, posts, ceiling edge with a tube light"""
    L, D = X1 - X0, .72 if deep else .26; k.quad((X0, 0, .03), (X1, 0, .03), (X1, .72, .03), (X0, .72, .03), T('dark'), 0xffffff); n = 4 if back == T('tiles') else 1; [k.quad((X0 + L * i / n, a, .04), (X0 + L * (i + 1) / n, a, .04), (X0 + L * (i + 1) / n, b, .04), (X0 + L * i / n, b, .04), back, wall, glow(.14)) for a, b in (((.62, 1.57), (1.57, 2.52)) if back == T('tiles') else ((.62, 2.52),)) for i in range(n)]
    own = next((n for n in ('silks', 'rolls', 'quilts', 'gowns', 'buttons', 'shirts', 'drapes', 'seafood', 'snacks') if back == T(n)), None)  # the strip behind the merchant: more of the same goods, white tiles in kitchens
    if deep: [k.quad((X1, a, .03), (W0 / 2 - .1, a, .03), (W0 / 2 - .1, a + h, .03), (X1, a + h, .03), t, 0xe6e0d6, glow(.16)) for a, h, t in ([(.12, 2.4, T({'gowns': 'silks', 'shirts': 'rail', 'drapes': 'rolls'}.get(own, own), .02, 0, .32, 1))] if own else [(.12, 1.2, T('tiles')), (1.32, 1.2, T('tiles'))])]
    for x in ((X0 - .05, W0 / 2 - .06) if deep else (X0 - .05, X1 + .05)): k.box(x, 0, .07, .07, 2.62, .14, 0xa9adaf, .3, skip='bk')
    x1 = W0 / 2 - .02 if deep else X1 + .08; k.box((X0 - .08 + x1) / 2, 2.52, D * .36, x1 - X0 + .08, .10, D * .72, 0xd9dbd9, PAINT, skip='k')
    if light: k.box((X0 + X1) / 2, 2.485, D * .52, 1.25, .035, .06, 0xf6faff, glow(1), skip='t')
def lamps(k, deep, n=4):
    for i in range(n): bulb(k, X0 + .35 + i * (X1 - X0 - .5) / (n - 1), 2.24, .46 if deep else .2, .2)
def shelf(k, y, z, d, c=0xe6e2da): k.box((X0 + X1) / 2, y, z, X1 - X0, .025, d, c, PAINT, skip='kb')


def silk(deep):
    k = Kit(); shell(k, T('silks'), deep); L = X1 - X0
    for j in range(6): shelf(k, .62 + j * 1.9 / 6, .1, .13)
    if deep:
        k.box(X0 + L / 2, 0, .5, L, .78, .4, 0xf1f1ee, PAINT, side=T('paint'), skip='bkt'); k.quad((X0, .78, .7), (X1, .78, .7), (X1, .78, .3), (X0, .78, .3), WHITE, 0xe9e7e2, PAINT)
        for i in range(7):  # folded lengths laid out, the front one half unrolled
            c = [0xb0365a, 0x2f7a6a, 0xd8b04a, 0xe9e0ea, 0x3f4f92, 0xd98aa4, 0x7f9a4a][i]; x = X0 + .22 + i * .42
            for j in range(2 + i % 3): k.box(x + .01 * (j % 2), .785 + j * .05, .47, .34, .046, .3, [c, 0xefe6d4, 0x6a2a54, 0x5f8fa8][j], .2, side=T('brocade', 0, 0, .8, .2), top=T('brocade', 0, 0, .8, .7), skip='b')
            if i % 3 == 1: k.grid(lambda u, v, x=x: (x + (u - .5) * .34, .2 + .6 * v, .735 + .015 * sin(u * 12) * (1 - v)), 5, 3, T('brocade'), c, .15)
    lamps(k, deep, 3); return k


def hanbok(deep, v=0):
    k = Kit(); shell(k, T('gowns'), deep)
    if deep:
        C = [(0x1f6a48, 0xf1ebe6, 0x1f6a48), (0xe9d7dc, 0xb8405a, 0x7a2450), (0x24407c, 0xe9e4dc, 0xc23a3a)] if not v else [(0xf4f0ea, 0xe8c6cc, 0xb03a5a), (0xd8b23c, 0xa8283a, 0x2f6a4a), (0x5a3a7a, 0xe6dfe8, 0xe0a83a)]
        for i, (a, b, c) in enumerate(C): doll(k, X0 + .38 + i * .82, .42, [.3, -.15, -.35][i], a, b, c, 'gauze' if i == 0 else 'brocade', 'gauze' if i != 1 else 'brocade')
        k.box(X1 - .26, 0, .4, .5, .74, .5, 0xf4f4f1, PAINT, side=T('paint'), skip='b')
        for j in range(5): k.box(X1 - .26 + .01 * (j % 2), .74 + j * .055, .4, .4, .05, .34, [0xf4eef0, 0xd9e2ea, 0xf0dada, 0xf6f4ee, 0xdfe8dc][j], .3, side=T('quilts', .02, .3, .22, .36), top=T('gauze'), skip='b')
    for i in range(3 if deep else 5):  # jackets that hang from the ceiling
        c = [(0x2a4a9a, 0xe9c34a), (0xf2e6e0, 0xc23a5a), (0x20303a, 0xd8d8d8), (0x3a8a6a, 0xf0d050), (0xd8708f, 0x3a4a9a)][(i + v * 2) % 5]; k.push(X0 + .5 + i * (.9 if deep else .58), 2.36, .5 if deep else .17, [.2, -.3, .1, -.2, .25][i], k=.78 if deep else .62); jeogori(k, c[0], 0xf5f3ee, c[1], T('brocade' if i % 2 else 'gauze'), False); k.bar((-.16, .0, 0), (.16, .0, 0), .008, 0xf2f2f2); k.bar((0, 0, 0), (0, .15, 0), .004, 0xb0b4b8, STEEL); k.pop()
    lamps(k, deep, 4); return k


def roll_of(k, x, y, z, r, L, c, t, along='x', n=9):
    k.push(x, y, z, 0, pi / 2 if along == 'z' else 0, pi / 2 if along == 'x' else 0)
    k.push(0, -L / 2, 0).lathe([(r, 0), (r, L)], c, .06, n, t).disc(r, L, T('gauze', .1, .1, .3, .3), n, tuple(min(1, v * .75 + .2) for v in rgb(c))).push(0, 0, 0, 0, pi).disc(r, 0, WHITE, n, c).pop().lathe([(.022, L), (.022, L + .03), (0, L + .03)], 0xb8976a, CLOTH, 6).pop(); k.pop()


def fabric(deep, v=0):
    k = Kit(); shell(k, T('rolls'), deep, wall=0xffffff)
    if deep:
        C = [0x8a4436, 0xd4ccbe, 0x34466a, 0x58604a, 0xa67c44, 0xe6e2d8, 0x7a4654, 0x62788e, 0x3c3c42, 0xc2b28e, 0xb8958a, 0x5a6f5c]; k.box((X0 + X1) / 2, 0, .42, X1 - X0, .5, .5, 0x8a6a48, CLOTH, side=T('wood'), skip='bk')
        i = v * 5
        for row in range(3):  # rolls lying across the table, their ends to the lane
            for j in range(12 - row): r = .105; roll_of(k, X0 + .13 + (j + row * .5) * .235, .5 + r + row * r * 1.72, .42, r, .5, C[i % 12], [T('gauze'), T('floral'), T('brocade'), WHITE][i % 4 if i % 3 else 0], 'z', 8); i += 1
    else:
        for j in range(9): k.push(X0 + .2 + j * .32, 0, .16, 0, -.05).lathe([(.075, .05), (.075, 1.5 + .12 * (j % 3))], [0x8a4436, 0xd4ccbe, 0x34466a, 0xa67c44, 0xe6e2d8][j % 5], .06, 9, [T('floral'), WHITE, T('gauze')][j % 3]).disc(.075, 1.5 + .12 * (j % 3), WHITE, 9, 0xb8a888).pop()
    lamps(k, deep, 3); return k


def bedding(deep):
    k = Kit(); shell(k, T('quilts'), deep)
    if deep:
        for i in range(5):
            x = X0 + .3 + i * .6; y = .1; k.box(x, 0, .42, .56, .1, .54, 0xb99a6a, CLOTH, side=T('wood'), skip='bk')
            for j in range([4, 3, 5, 3, 4][i]):
                h = .19; c = [0xf6efe8, 0xe6bcc4, 0xc2d0e0, 0xf3efe6, 0xd6c8e2, 0xf0dcae, 0xc6dcd2, 0xb86a78][(i * 3 + j) % 8]; t = T('floral') if (i + j) % 4 == 3 else T('brocade') if (i + j) % 2 else T('gauze')
                k.grid(lambda u, v, y=y, x=x: (x + (u - .5) * .56, y + h * (.5 - .5 * cos(v * pi)) , .40 + .29 * (.72 + .28 * sin(v * pi)) + .006 * sin(u * 22)), 5, 5, (t[0], t[1], t[2], t[1] + (t[3] - t[1]) * .4), c, .08)
                for e in (-1, 1): k.quad(*[(x + e * .28, y + a * h, .42 + b * .27 * e * 1) for a, b in ((0.05, 1), (0.05, -1), (.95, -1), (.95, 1))], WHITE, c, .08)
                k.quad((x - .28, y + h, .69 - .03), (x + .28, y + h, .69 - .03), (x + .28, y + h, .15), (x - .28, y + h, .15), t, c, .08); y += h + .004
    lamps(k, deep, 3); return k


def curtain(deep):
    k = Kit(); shell(k, T('drapes'), deep); C = [0xcfc3ab, 0x8fa394, 0xf0ece2, 0xb0806e, 0x5f7090, 0xe0d6b8, 0x9a8aa8, 0xf4f2ec]
    k.bar((X0, 2.42, .5 if deep else .2), (X1, 2.42, .5 if deep else .2), .014, 0xc0a060, STEEL)
    for i in range(6 if deep else 8):
        w = .42 if deep else .34; x = X0 + .24 + i * (.5 if deep else .37); z = .5 if deep else .19; h = [1.9, 1.5, 2.1, 1.7, 2.0, 1.6, 1.9, 1.5][i]
        k.grid(lambda u, v, x=x, h=h: (x + (u - .5) * w * (1 - .12 * sin(v * pi)), 2.40 - h * (1 - v), z + .045 * sin(u * 2 * pi * 4) * (1.15 - v * .4) + .02 * sin(v * 6 + i)), 16, 3, [T('gauze'), T('floral'), T('brocade')][i % 3], C[i], .05, True)
    if deep: k.box(X0 + .7, 0, .5, 1.2, .5, .36, 0xffffff, CLOTH, side=T('silks', 0, .5, .5, .66), top=T('gauze'), skip='bk')
    lamps(k, deep, 3); return k


def vintage(deep, v=0):
    k = Kit(); shell(k, T('shirts'), deep, wall=0xf0ece6); L = X1 - X0
    for row, (z, y, a, b) in enumerate([(.62, 1.32, 0, .98)] if deep else [(.24, 1.3, .1, .95)]):  # a rail with its clothes bulging out, their shoulders seen from above
        t = T('rail', a, .06, b, 1) if not v else T('rail', b, .06, a, 1); k.bar((X0 - .02, y + .05, z - .13), (X1, y + .05, z - .13), .014, 0xb8bcc0, STEEL)
        for e in (X0 + .02, X1 - .03): k.bar((e, 0, z - .13), (e, y + .05, z - .13), .014, 0xb8bcc0, STEEL)
        k.grid(lambda u, w, z=z, y=y: (X0 + .04 + u * (L - .1), .3 + (y - .28) * w, z - .02 + (.045 * sin(u * 61) + .03 * sin(u * 143)) * (1 - w * .5) - .10 * max(0, w - .8) / .2 - .03 * (1 - w)), 44, 4, t, 0xffffff, .04)
        if deep: k.grid(lambda u, w, z=z, y=y: (X0 + .04 + u * (L - .1), y - .02 + .035 * sin(u * 61) - .08 * w, z - .12 - .24 * w), 22, 1, (t[0], t[1] + (t[3] - t[1]) * .1, t[2], t[1] + (t[3] - t[1]) * .3), 0xb8b4ae, .04)
    if deep:
        for i in range(3): k.push(X0 + .45 + i * .95, 2.38, .46, [.3, -.2, .15][i], k=.95); garment(k, [0x46689a, 0x6b4a34, 0x3a4438, 0xc8a04a, 0x8a4436, 0xd9d3c4][i + v * 3]); k.pop()
        for j in range(4): k.box(X1 - .3, .02 + j * .08, .5, .44, .075, .34, [0x34466a, 0x46689a, 0x24344e, 0x7a92b4][j], .04, side=T('gauze', 0, 0, 1, .2), skip='b')
    lamps(k, deep, 3); return k


def garment(k, c, t='gauze'):
    for e in (1, -1): k.grid(lambda u, v, e=e: ((u - .5) * .48 * e, -.62 * (1 - v) - .07 * abs(u * 2 - 1) ** 1.6 * v, e * (.02 + .07 * (1 - (u * 2 - 1) ** 2) ** .5) + .012 * sin(u * 19) * (1 - v)), 8, 3, T(t), c, .04)
    for e in (-1, 1): k.tube([(e * .2, -.09, 0), (e * .3, -.3, .02), (e * .33, -.56, .03)], [.07, .06, .045], c, .04, 6, T(t))
    k.tube([(-.07, .0, .02), (0, -.09, .1), (.07, 0, .02)], .014, 0xe6e2d8, CLOTH, 4); k.bar((0, 0, 0), (0, .12, 0), .004, 0xb0b4b8, STEEL)


def goods(back, sheet, deep, cells, rows=3, up=.05, crate=0xb08a56, front='wood', tilt=.55, packs_=None):
    """a stepped stand: crates or trays with heaps on a picture seen from above. cells: columns, rows of the picture"""
    k = Kit(); shell(k, back, deep); L = X1 - X0; nx, ny = cells
    if deep:
        for r in range(rows):
            y, z, d = .34 + r * .24, .72 - .24 * (r + .5), .24; n = nx; w = L / n; k.box((X0 + X1) / 2, y - .34 if r == 0 else y - .24, z, L, .34 if r == 0 else .24, d, 0xffffff, .1, side=T(front), skip='bkt' + ('lr' if r else ''))
            for i in range(n):
                x = X0 + w * (i + .5); a, b = i % nx, (r + i // 3) % ny; t = T(sheet, (a + .07) / nx, (b + .08) / ny, (a + .93) / nx, (b + .92) / ny)
                k.heap(x, y + .015, z, w * .94, d * .96, up, t, 5, 3, r * 7 + i, tilt=.03); k.box(x, y - .02, z + d / 2, w * .97, .06, .012, crate, CLOTH, skip='bk'); k.box(x + w * .48, y - .02, z, .012, .06, d, crate, CLOTH, skip='b')
                if (i + r) % 2 == 0: k.push(x - w * .2, y + .06, z + .09, 0, -.25).quad((-.045, 0, 0), (.045, 0, 0), (.045, .06, 0), (-.045, .06, 0), T('note'), 0xffffff, glow(.03)).pop()
    lamps(k, deep, 4 if deep else 3); return k


def dried(deep): k = goods(T('seafood'), 'nuts', deep, (4, 2), 3, .10); return k
def candy(deep):
    k = goods(T('snacks'), 'snacks', deep, (3, 2), 3, .12, 0xd8d2c4, 'card')
    if deep: k.box((X0 + X1) / 2, 1.03, .17, X1 - X0, .03, .3, 0xd8d2c4, CLOTH, skip='k'); [k.heap(X0 + .4 + i * .7, 1.06, .16, .66, .24, .2, T('snacks', .1 + i * .2, .2, .35 + i * .2, .8), 5, 3, i) for i in range(4)]
    return k
def banchan(deep):
    k = goods(T('tiles'), 'banchan', deep, (4, 2), 2, .045, 0xc6cacd, 'steel')
    if deep: k.box((X0 + X1) / 2, .79, .18, X1 - X0, .03, .3, 0xc6cacd, STEEL, skip='k'); [bowls(k, X0 + .2 + i * .3, .82, .2, 5 + i % 4 * 2) for i in range(4)]; [bottle(k, X0 + 1.5 + i * .12, .82, .2, 0x7a2a14, 0xf2d21e, .24) for i in range(8)]
    return k
def fruit(deep): return goods(T('tiles'), 'fruit', deep, (3, 2), 3, .12, 0x2f6a3a, 'card')


def trim(deep):
    k = Kit(); shell(k, T('buttons'), deep)
    if deep:
        k.box((X0 + X1) / 2, 0, .45, X1 - X0, .82, .5, 0xf0ede6, PAINT, side=T('paint'), skip='bkt'); k.push(0, .82, .7, 0, -pi / 2 + .12).quad((X0, 0, 0), (X1, 0, 0), (X1, .48, 0), (X0, .48, 0), T('buttons', 0, .1, 1, .62), 0xffffff, .2).pop()
        for i in range(8): k.push(X0 + .25 + i * .35, .98, .3, 0, pi / 2 - .3); c = [0xf4f0ea, 0xd8b04a, 0xb03a5a, 0x2d3568][i % 4]; k.lathe([(.09, 0), (.09, .06)], c, .06, 10, T('gauze')).disc(.09, .06, T('gauze'), 10, c).disc(.035, .064, WHITE, 8, 0xf4f0e8); k.pop()
    lamps(k, deep, 3); return k


# ---------------------------------------------------------------- food shops behind a counter, .72 m deep; guests of the lane look at the food
def photos(k, names, y=1.28, h=.92, x0=None, n=None):
    x = X0 + .06 if x0 is None else x0
    for nme in names: w = h * .8; k.quad((x, y, .055), (x + w, y, .055), (x + w, y + h, .055), (x, y + h, .055), T(nme), 0xffffff, glow(.22)); x += w + .03


def showcase(k, x0, x1, t, n, y=.86):
    """refrigerated case: steel body, white shelf with plates under a slanted front, a lit canopy"""
    L = x1 - x0; m = (x0 + x1) / 2; k.box(m, 0, .42, L, y - .06, .58, 0xcdd1d4, STEEL, side=T('steel'), skip='bk'); k.box(m, y - .06, .42, L, .06, .6, 0xe9ebec, PAINT, skip='bk'); k.box(m, y + .34, .30, L, .03, .36, 0xd6d9db, STEEL, skip='k'); k.box(m, y + .32, .42, L - .1, .02, .05, 0xf4faff, glow(1), skip='t')
    for x in np.linspace(x0 + .015, x1 - .015, 3): k.bar((x, y, .70), (x, y + .35, .47), .009, 0xc9cdd0, STEEL); k.bar((x, y, .14), (x, y + .35, .14), .012, 0xc9cdd0, STEEL)
    for i in range(n):
        for r in range(2): dish(k, x0 + L * (i + .5) / n, y + .005 + r * .07, .56 - r * .24, t[(i + r) % len(t)], min(.13, L / n * .47), .055)


def yukhoe(deep):
    k = Kit(); shell(k, T('dark'), deep); photos(k, ['cloth1', 'paper3', 'cloth1'], x0=X0 + .1)
    if deep: showcase(k, X0, X1, [T('beef', .16, .04, .84, .96)] * 3 + [T('banchan', .52, .55, .73, .94)], 8); bowls(k, X1 - .2, 1.24, .3, 8, .08, 0xf4f4f0, PAINT); bowls(k, X1 - .42, 1.24, .3, 5, .08, 0xf4f4f0, PAINT); k.box(X0 + .5, 1.24, .3, .5, .16, .26, 0xffffff, CLOTH, side=T('card', 0, .5, .5, 1), skip='b')
    lamps(k, deep, 4); return k
def pancake(deep):
    k = Kit(); shell(k, T('dark'), deep); photos(k, ['cloth2', 'paper1', 'cloth2'], x0=X0 + .1)
    if deep:
        k.box((X0 + X1) / 2, 0, .44, X1 - X0, .8, .54, 0xcdd1d4, STEEL, side=T('steel'), skip='bkt'); k.box(X0 + .95, .8, .46, 1.86, .05, .5, 0x262422, .42, skip='bkt'); k.quad((X0 + .02, .851, .71), (X0 + 1.88, .851, .71), (X0 + 1.88, .851, .21), (X0 + .02, .851, .21), T('griddle'), 0xffffff, .3); k.quad((X0 + 1.88, .80, .71), (X1, .80, .71), (X1, .80, .17), (X0 + 1.88, .80, .17), T('steel'), 0xd2d6d9, STEEL)
        for i in range(6):
            n = [9, 7, 11, 6, 8, 5][i]; k.push(X0 + 2.05 + (i % 3) * .29, .80, .56 - i // 3 * .28)
            pile(k, n, .127, i); k.disc(.127, .02 + n * .024, T('griddle', .30, .02, .50, .46), 10, up=.012, m=.2); k.pop()
    lamps(k, deep, 4); return k
def gimbap(deep):
    k = Kit(); shell(k, T('dark'), deep); photos(k, ['cloth3', 'paper0', 'cloth0'], x0=X0 + .1)
    if deep:
        k.box((X0 + X1) / 2, 0, .44, X1 - X0, .8, .54, 0xffffff, PAINT, side=T('tiles'), skip='bkt'); k.quad((X0, .8, .71), (X1, .8, .71), (X1, .8, .17), (X0, .8, .17), T('steel'), 0xd2d6d9, STEEL)
        rolls_(k, X0 + .62, .8, .46, 1.16, 7)
        for i, c in enumerate([(.0, .5, .25, 1), (.25, .5, .5, 1)]): k.box(X0 + 1.5 + i * .52, .8, .46, .5, .06, .44, 0xc6cacd, STEEL, skip='bt'); k.heap(X0 + 1.5 + i * .52, .84, .46, .47, .42, .06, T('banchan', c[0] + .02, .56, c[2] - .02, .94), 5, 4)
        pot(k, X1 - .22, .8, .44, .19, .2, lid=True)
    lamps(k, deep, 4); return k
def donut(deep):
    k = Kit(); shell(k, T('dark'), deep); photos(k, ['front_donut'], 1.5, .62, X0 + .1); k.quad((X0 + .75, 1.45, .055), (X0 + 2.5, 1.45, .055), (X0 + 2.5, 2.15, .055), (X0 + .75, 2.15, .055), T('front_donut'), 0xffffff, glow(.3))
    if deep:
        k.box((X0 + X1) / 2, 0, .44, X1 - X0, .86, .54, 0xffffff, PAINT, front=T('front_donut'), side=T('steel'), skip='bkt'); k.quad((X0, .86, .71), (X1, .86, .71), (X1, .86, .17), (X0, .86, .17), T('steel'), 0xd2d6d9, STEEL)
        for i in range(3): k.box(X0 + .42 + i * .72, .86, .46, .68, .05, .42, 0xc6cacd, STEEL, skip='bt'); k.heap(X0 + .42 + i * .72, .885, .46, .64, .40, .09, T('donut', .02 + i * .02, .02, .98, .98), 6, 4, i)
        for i in range(7): twist(k, X0 + .25 + i * .3, .985, .5 + .06 * (i % 2), .5 * (-1) ** i)
        pot(k, X1 - .28, .86, .42, .22, .16, T('nuts', .52, .06, .72, .44)); k.box((X0 + X1) / 2, .86, .705, X1 - X0, .3, .008, 0xdfeaec, .4, skip='bklr') if 0 else None
    lamps(k, deep, 5); return k


def twist(k, x, y, z, ry, L=.2):
    k.push(x, y, z, ry)
    for e in (0, pi): k.tube([((i / 9 - .5) * L, sin(i / 9 * pi * 3.4 + e) * .018, cos(i / 9 * pi * 3.4 + e) * .018) for i in range(10)], [.012] + [.022] * 8 + [.012], 0xb8742a if e else 0xa9621f, .2, 6)
    k.pop()


def beefbar():
    """raw beef counter in the middle of the east lane, 4.4 m: glass case on one side of the board, benches, lamps, sign over it"""
    k = Kit(); k.box(0, 0, 0, 4.3, .72, .62, 0xffffff, PAINT, side=T('tiles'), skip='bt'); k.box(0, .72, 0, 4.44, .04, 1.0, 0xd2d6d9, STEEL, top=T('steel'), skip='')
    for e in (-1, 1):
        k.box(0, .39, e, 4.2, .04, .3, 0xffffff, .12, top=T('wood'), side=T('wood', 0, .6, 1, .8)); [k.box(a, 0, e, .05, .39, .24, 0x7a5a3a, CLOTH, skip='bt') for a in (-1.9, -.6, .6, 1.9)]
    k.box(-.1, .76, -.02, 3.6, .05, .34, 0xe4e7e8, PAINT, skip='b'); k.box(-.1, 1.12, -.02, 3.6, .03, .36, 0xd6d9db, STEEL)
    for x in (-1.9, -.7, .5, 1.7): [k.bar((x, .8, e * .16), (x, 1.13, e * .16), .01, 0xc9cdd0, STEEL) for e in (-1, 1)]
    k.box(-.1, 1.105, -.02, 3.4, .015, .05, 0xf4faff, glow(1), skip='t')
    for i in range(12): dish(k, -1.72 + i * .295, .815, -.02, T('beef', .16, .04, .84, .96) if i % 4 != 3 else T('banchan', .52, .55, .73, .94), .125, .06)
    for a in (-2.12, 0, 2.12): k.bar((a, .76 if a else 1.15, 0), (a, 2.5, 0), .02, 0x9aa0a3); k.bar((a, 2.5, -.95), (a, 2.5, .95), .016, 0x9aa0a3)
    for e in (-1, 1): k.bar((-2.2, 2.5, e * .95), (2.2, 2.5, e * .95), .016, 0x9aa0a3); k.grid(lambda u, v, e=e: ((u - .5) * 4.5 * e, 2.68 - .16 * (1 - v) - .03 * sin(u * 4 * pi) ** 2 * sin(v * pi) - .10 * max(0, .12 - v) / .12, e * 1.02 * (1 - v)), 12, 5, T('tarp'), 0xe6e4da, .16, True)
    for i in range(7): bulb(k, -1.8 + i * .6, 2.05, .22 * (-1) ** i, .42)
    for i, n in enumerate(['cloth1', 'hang6', 'cloth1']): cloth_plate(k, -1.5 + i * 1.5, 2.46, .97, n, .46, .575 if 'cloth' in n else .32); cloth_plate(k, -1.5 + i * 1.5, 2.46, -.97, n, .46, .575 if 'cloth' in n else .32, pi)
    for e in (-1, 1): can(k, -.38, .76, e * .4); can(k, 1.22, .76, e * .4, 1); bottle(k, -.5, .76, e * .4); bottle(k, 1.1, .76, e * .4, 0x6a3a1a, 0xe8b81e); dish(k, -1.2 * e, .76, e * .36, T('banchan', .02, .06, .22, .44), .07); dish(k, 1.95 * e, .76, e * .3, T('beef', .16, .04, .84, .96), .13, .06)
    k.box(2.02, .76, 0, .3, .03, .4, 0xe8ece8, PAINT); bowls(k, -2.05, .76, 0, 9, .08, 0xf4f4f0, PAINT); return k


# ---------------------------------------------------------------- over the shops
def fascia():
    k = Kit(); w = W0 + .02; k.quad((-w / 2, 0, .06), (w / 2, 0, .06), (w / 2, .42, .06), (-w / 2, .42, .06), T('louvre', 0, 0, 1, 1), 0xffffff, .2); [k.quad((-w / 2 + i * w / 3, .42, .09), (-w / 2 + (i + 1) * w / 3, .42, .09), (-w / 2 + (i + 1) * w / 3, 1.25, .09), (-w / 2 + i * w / 3, 1.25, .09), T('ribbed'), 0xffffff, .2) for i in range(3)]; k.box(0, .40, .075, w, .03, .09, 0x7d8284, .3, skip='k'); k.tube([(-w / 2, .52, .13), (0, .5, .13), (w / 2, .52, .13)], .016, 0x3a3c3e, PAINT, 4); return k
def disc_body(top=None, r=.33):
    """a round light box on an arm, read from along the lane. The arm starts at the wall (z 0), the middle of the box is .65 m out. Its faces are separate shapes: white here, coloured in full or down to a white lip"""
    k = Kit(); k.bar((0, .0, 0), (0, .0, .32), .016, 0x55585a); k.bar((0, .22, 0), (0, .12, .36), .010, 0x55585a); N = 20; k.push(0, 0, .65, 0, 0, pi / 2); k.push(0, -.075, 0).lathe([(r * .97, 0), (r, .012), (r, .138), (r * .97, .15)], 0xd9dcde, .3, N); k.pop(); k.pop(); segment(k, r * .97, .0755, -1, 0xffffff); return k
def segment(k, r, d, low, col, N=20):
    """both faces of the disc: the part above `low` (in shares of the radius)"""
    a0 = math.asin(low); A = [a0 + (pi - 2 * a0) * i / N for i in range(N + 1)] if low > -1 else [2 * pi * i / N for i in range(N)]
    for e in (-1, 1): P = [(e * d, r * sin(a), .65 - e * r * cos(a)) for a in A]; k.add(P, [tuple(range(len(P)))], [((WHITE[0] + WHITE[2]) / 2, (WHITE[1] + WHITE[3]) / 2)] * len(P), col, glow(.42))
    return k
def disc_top(): return segment(Kit(), .312, .078, -.42, 0xffffff)
def disc_full(): return segment(Kit(), .295, .078, -1, 0xffffff)
def disc_ring():
    k = Kit()
    for e in (-1, 1):
        for i in range(20): a, b = [2 * pi * (i + j) / 20 for j in (0, 1)]; p = lambda r, a: (e * .078, r * sin(a), .65 - e * r * cos(a)); k.quad(p(.312, a), p(.312, b), p(.275, b), p(.275, a), WHITE, 0xffffff, glow(.42))
    return k
def disc_bulbs():
    k = Kit()
    for i in range(22):
        a = 2 * pi * i / 22
        for e in (-1, 1): y, z = .345 * sin(a), .65 - e * .345 * cos(a); k.quad((e * .06, y - .017, z + e * .017), (e * .06, y - .017, z - e * .017), (e * .06, y + .017, z - e * .017), (e * .06, y + .017, z + e * .017), WHITE, 0xfff2cc, glow(1))
    return k
def waves_():
    k = Kit(); k.quad((-.25, .015, 0), (.25, .015, 0), (.25, 1.085, 0), (-.25, 1.085, 0), T('waves'), 0xffffff, glow(.22)); return k
def dishes():
    """framed pictures of the food under the board"""
    k = Kit(); w = W0 * .92; k.quad((-w / 2, 0, .07), (w / 2, 0, .07), (w / 2, .44, .07), (-w / 2, .44, .07), T('dishes'), 0xffffff, glow(.28)); k.box(0, -.02, .035, w + .02, .02, .09, 0x6b6f72, .3, skip='k'); return k
def menu(i):
    k = Kit(); k.box(0, 0, .02, .50, 1.44, .03, 0xe8e8e4, PAINT, skip='kf'); k.quad((-.25, 0, .036), (.25, 0, .036), (.25, 1.44, .036), (-.25, 1.44, .036), T(f'menu{i}'), 0xffffff, glow(.24)); return k
def fruits():
    k = Kit(); k.quad((-.45, .015, 0), (.45, .015, 0), (.45, 1.085, 0), (-.45, 1.085, 0), T('fruit', .1, 0, .5, 1), 0xffffff, glow(.25)); return k
def rolls_(k, x, y, z, w, n, d=.044):
    """small gimbap stacked lengthwise, cut ends to the lane: n layers, each a little further back, every end 4.4 cm"""
    m = round(w / d / 8)
    for j in range(n):
        h, f, o = y + j * d * .9, z + .17 - j * .022, (j % 2) * d / 2; L = w - 2 * o
        for i in range(m): a = x - w / 2 + o + i * L / m; k.quad((a, h, f), (a + L / m, h, f), (a + L / m, h + d, f), (a, h + d, f), T('gimbap', .02, .215 + .175 * (j % 2), .98, .355 + .175 * (j % 2)), 0xffffff, .2)
        k.quad((x - L / 2, h + d, f), (x + L / 2, h + d, f), (x + L / 2, h + d, f - (.30 if j == n - 1 else .03)), (x - L / 2, h + d, f - (.30 if j == n - 1 else .03)), WHITE, 0x18210f, .3)
    for e in (-1, 1): k.quad((x + e * w / 2, y, z + .17 * e), (x + e * w / 2, y, z - .17 * e), (x + e * (w / 2 - .02), y + n * d * .9, z - .17 * e if e > 0 else z + .05), (x + e * (w / 2 - .02), y + n * d * .9, z + .05 if e > 0 else z - .17 * e), WHITE, 0x141b0e, .25)
def shutter():
    k = Kit(); w = W0 - .06; [k.quad((-w / 2 + i * w / 2, .03 + a, .05), (-w / 2 + (i + 1) * w / 2 - .05, .03 + a, .05), (-w / 2 + (i + 1) * w / 2 - .05, 1.265 + a, .05), (-w / 2 + i * w / 2, 1.265 + a, .05), T('slats'), 0xffffff, .22) for i in range(2) for a in (0, 1.235)]; [k.box(-w / 2 + i * w / 2 - .02, 0, .05, .08, 2.55, .08, 0x8a8f91, .3, skip='bk') for i in range(3)]; k.box(0, 2.5, .10, w + .1, .26, .2, 0x9ea3a5, .3, skip='k'); k.box(-.9, .02, .06, .3, .06, .04, 0x6a6e70, .4); return k
def cross_board(names, w=1.6, h=.4):
    k = Kit(); return k


# ---------------------------------------------------------------- the roof over the lane: 5 m of a flat vault, 8 m wide, eaves 4.9 m, crown 6.9 m; green steel across and along
RL, RW, RE, RC = 5.0, 8.2, 4.9, 6.9
def arch(t): a = 1.02 * (t * 2 - 1); r = (RW / 2) / sin(1.02); return (sin(a) * r, RE + (cos(a) - cos(1.02)) * r * (RC - RE) / (r * (1 - cos(1.02))))
def roof(lamp=True):
    k = Kit(); G = 0x2f7d42; n = 14; t = T('pane')
    for i in range(n):  # seen from below first; the sheet lets the day through
        (z0, y0), (z1, y1) = arch(i / n), arch((i + 1) / n); u = (t[0], t[1] + (t[3] - t[1]) * (i % 4) / 4, t[2], t[1] + (t[3] - t[1]) * (i % 4 + 1) / 4); k.quad((-RL / 2, y0, z0), (RL / 2, y0, z0), (RL / 2, y1, z1), (-RL / 2, y1, z1), u, [0xffffff, 0xf4f8f4, 0xe9ecdf, 0xffffff, 0xdfe6e2][i * 3 % 5], .751, True)
    for x in (-RL / 2 + .02, -RL / 6, RL / 6): k_ = [(x, arch(i / n)[1] - .05, arch(i / n)[0]) for i in range(n + 1)]; [k.bar(a, b, .028, 0x5b615e, PAINT, flat=1.7) for a, b in zip(k_, k_[1:])]
    for i in (3, 7, 11): z, y = arch(i / n); k.bar((-RL / 2, y - .04, z), (RL / 2, y - .04, z), .02, 0x6a706c)
    for e in (-1, 1): k.bar((-RL / 2, RE - .06, e * RW / 2), (RL / 2, RE - .06, e * RW / 2), .07, G, .3, flat=1.6); k.bar((-RL / 2, RE - .42, e * RW / 2), (RL / 2, RE - .42, e * RW / 2), .045, G, .3); [k.bar((-RL / 2 + RL * j / 4, RE - .42, e * RW / 2), (-RL / 2 + RL * (j + .5) / 4 * 1, RE - .1, e * RW / 2), .02, G, .3) for j in range(4)]
    k.bar((0, RE - .02, -RW / 2), (0, RE - .02, RW / 2), .06, G, .3, flat=1.7); k.bar((0, RE - .02, 0), (0, RC - .1, 0), .02, 0x6a706c)
    for a in (-2.1, 2.1): k.box(0, RE - .27, a, .16, .10, 1.3, 0xc79a5c, CLOTH, skip=''); k.box(0, RE - .285, a, .10, .02, 1.2, 0xfff4e0, glow(1), skip='t')
    return k
def hall(poly, mouths):
    """the high roof where lanes meet: poly round its middle, mouths = the sides where a vault of the lane comes in. Walls of the same milky sheets stand from the eaves of the lanes up to Y0, on them a flat dome with ribs"""
    k = Kit(); G = 0x2f7d42; t = T('pane'); Y0, H = RC + .12, 1.9; P = []; ring = []; tops = []
    def skin(rows, m=.751):  # a sheet of shared points; the picture is mirrored from field to field
        nv, nu = len(rows), len(rows[0]); p = np.array(rows, float); du = np.gradient(p, axis=1); dv = np.gradient(p, axis=0); n = np.cross(du, dv).reshape(-1, 3); u = [(t[0] if i % 2 else t[2], t[1] if j % 2 else t[3]) for j in range(nv) for i in range(nu)]; F = [(j * nu + i, j * nu + i + 1, j * nu + nu + i + 1, j * nu + nu + i) for j in range(nv - 1) for i in range(nu - 1)]
        k.add(p.reshape(-1, 3), F, u, 0xf2f5f0, m, n); k.add(p.reshape(-1, 3), [f[::-1] for f in F], u, 0xf2f5f0, m, -n)
    for i, a in enumerate(poly):
        b = poly[(i + 1) % len(poly)]; L = hypot(b[0] - a[0], b[1] - a[1]); mouth = i in mouths; n = 8 if mouth else max(1, round(L / 2.6)); at = lambda u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
        low = [(*at(u / n), arch(u / n)[1] - .06 if mouth else RE - .5) for u in range(n + 1)]; skin([[(x, y, z) for x, z, y in low], [(x, Y0, z) for x, z, y in low]])
        c, d = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; e = -1 if c * a[0] + d * a[1] > 0 else 1; c *= e; d *= e  # inwards; the beams are bands: only their inner face and underside are ever seen
        def band(p, q, h, w): i = lambda P, y, w: (P[0] + c * w, P[1] + y, P[2] + d * w); f = [(p, q, h, w)]; [(k.quad(i(p, 0, w), i(q, 0, w), i(q, h, w), i(p, h, w), WHITE, G, .3) if e > 0 else k.quad(i(q, 0, w), i(p, 0, w), i(p, h, w), i(q, h, w), WHITE, G, .3), k.quad(i(p, 0, 0), i(q, 0, 0), i(q, 0, w), i(p, 0, w), WHITE, G, .3) if e > 0 else k.quad(i(q, 0, 0), i(p, 0, 0), i(p, 0, w), i(q, 0, w), WHITE, G, .3)) for p, q, h, w in f]
        for (x, z, y), (X, Z, Y) in zip(low, low[1:]) if mouth else [(low[0], low[-1])]: band((x, y, z), (X, Y, Z), .16, .1)
        band((a[0], Y0 - .1, a[1]), (b[0], Y0 - .1, b[1]), .24, .16); m = 3 if mouth else n; ring += [at(u / m) for u in range(m)]
    rise = lambda s: Y0 + H * (1 - s ** 1.7); S = (1, .7, .38, .001); skin([[(x * s, rise(s), z * s) for x, z in ring + ring[:1]] for s in S])
    for i, (x, z) in enumerate(ring):  # ribs and purlins as flat bands under the sheets
        L = hypot(x, z); a, b = -z / L * .045, x / L * .045; X, Z = ring[(i + 1) % len(ring)]
        if i % 2 == 0: [k.quad((x * s - a, rise(s) - .09, z * s - b), (x * s + a, rise(s) - .09, z * s + b), (x * q + a, rise(q) - .09, z * q + b), (x * q - a, rise(q) - .09, z * q - b), WHITE, G, .3, True) for s, q in zip(S, S[1:])]
        for s in S[1:3]: e = .05 / L; k.quad((x * s, rise(s) - .07, z * s), (X * s, rise(s) - .07, Z * s), (X * (s - e), rise(s) - .07, Z * (s - e)), (x * (s - e), rise(s) - .07, z * (s - e)), WHITE, 0x5b615e, PAINT, True)
    for i in range(6):  # tubes of light hang from the ribs
        a = i * pi / 3 + .3; r = min(hypot(*q) for q in poly) * .5; k.push(cos(a) * r, RC - .5, sin(a) * r, -a); k.box(0, 0, 0, .16, .1, 1.5, 0xe6e8e4, PAINT, skip=''); k.box(0, -.015, 0, .1, .02, 1.4, 0xfff4e0, glow(1), skip='t'); k.bar((0, .1, 0), (0, 2, 0), .008, 0x6a706c); k.pop()
    k.P = [p * .5 for p in k.P]; return k  # whole numbers reach 10.9 m: put up at twice the size
def halls():
    """the same corners as in the plan"""
    import re, os
    text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/markets/gwangjang-plan.js')).read(); L = json.loads(re.search(r'export const HALLS = (\[.*?\]);\n', text, re.S)[1]); return [([(x - at[0], z - at[1]) for x, z in poly], mouths) for at, mouths, poly in L]
def post():
    k = Kit(); k.box(0, 0, 0, .14, RE - .05, .14, 0x9ba19e, .3, skip='bt'); k.box(0, 0, 0, .3, .02, .3, 0x7d8280, .3, skip='b'); k.box(0, 1.35, .09, .24, .34, .05, 0xd9d6cc, PAINT, skip='b'); return k
def canopy():
    """frame, tarpaulin, plates and printed cloths over a stall of the food lane (its counters are those of public/visit/gwangjang.js)"""
    k = Kit(); tp = T('tarp'); X = 2.1
    for a in (-X, 0, X):
        k.bar((a, 2.34, -1.22), (a, 2.34, 1.22), .016, 0x8f9598); k.bar((a, 2.34, 0), (a, 2.56, 0), .014, 0x8f9598); [k.bar((a, 2.56, 0), (a, 2.36, e * 1.22), .013, 0x8f9598) for e in (-1, 1)]
    for e in (-1, 1):
        k.bar((-X, 2.34, e * 1.05), (X, 2.34, e * 1.05), .016, 0x9aa0a3); k.bar((-2.2, 2.36, e * 1.22), (2.2, 2.36, e * 1.22), .014, 0x9aa0a3)
        k.grid(lambda u, v, e=e: ((u - .5) * 4.44 * e, 2.59 - .22 * (1 - v) - .035 * sin(u * 4 * pi) ** 2 * sin(v * pi) - (.10 + .03 * sin(u * 23)) * max(0, .12 - v) / .12, e * (1.28 * (1 - v))), 12, 5, tp, 0xe2e0d6, .16, True)
        k.push(-1.0, 2.44, e * .55, 0, e * .18).quad((.9, 0, -.42), (-.9, 0, -.42), (-.9, 0, .42), (.9, 0, .42), T('card'), 0xffffff, CLOTH).pop()
    for i, n in enumerate(['hang2', 'hang1', 'hang5', 'hang3', 'hang4']): w = .44; menu_plate(k, -1.75 + i * .86, 2.3, 1.2 * (-1) ** i, n, w, w * A['at'][n][3] / A['at'][n][2])
    cloth_plate(k, 1.15, 2.36, 1.25, 'cloth3', .46, .58); cloth_plate(k, -1.2, 2.36, -1.25, 'cloth2', .46, .58, pi); menu_plate(k, .2, 2.28, 1.0, 'paper0', .32, .43, .05, lit=.02); menu_plate(k, -.2, 2.28, -1.0, 'paper1', .32, .43, .05, lit=.02); return k
def sign_exit():
    k = Kit(); [k.push(0, 0, 0, e).quad((-.3, 0, .06), (.3, 0, .06), (.3, .36, .06), (-.3, .36, .06), T('exit'), 0xffffff, glow(.75)).pop() for e in (0, pi)]; k.box(0, -.01, 0, .62, .38, .115, 0xe6e6e2, PAINT, skip='fk'); k.bar((0, .36, 0), (0, .85, 0), .012, 0x6a6e70); return k


# ---------------------------------------------------------------- gates, 13 m between the posts (stretched to the place)
GW = 13.0
def letters(k, text, x, y, z, size, deep, col, edge, gap):
    """raised letters from Blender's own text object, few points per curve"""
    f = bpy.data.fonts.load(FONT) if FONT else None
    for i, ch in enumerate(text):
        c = bpy.data.curves.new('t', 'FONT'); c.body = ch; c.size = size; c.extrude = deep / 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; c.offset = size * .012
        if f: c.font = f
        o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); m = o.to_mesh(); m.calc_loop_triangles(); X = x + (i - (len(text) - 1) / 2) * gap
        for tr in m.loop_triangles:
            p = [m.vertices[v].co for v in tr.vertices]; n = tr.normal
            if n.z < -.5: continue
            k.add([(X + v.x, y + v.y, z + v.z) for v in p], [(0, 1, 2)], [((WHITE[0] + WHITE[2]) / 2, (WHITE[1] + WHITE[3]) / 2)] * 3, col if n.z > .5 else edge, PAINT)
        o.to_mesh_clear(); bpy.data.objects.remove(o)
def ribbon(k, pts, w, d, col, t):
    t = T('paint', .02, .0, .98, .22)
    """a white enamel rib: flat steel box along pts (x, y), w wide in the plane, d deep"""
    P = [np.array(p, float) for p in pts]; L = []
    for i, p in enumerate(P): q = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; q /= np.linalg.norm(q); s = np.array([-q[1], q[0]]) * w / 2; L.append((p + s, p - s))
    for i, ((a, b), (c, e)) in enumerate(zip(L, L[1:])):
        for z, o in ((d / 2, 1), (-d / 2, -1)): v = [(*b, z), (*e, z), (*c, z), (*a, z)]; k.quad(*(v if o > 0 else [v[1], v[0], v[3], v[2]]), t, col, .3)
        k.quad((*a, d / 2), (*c, d / 2), (*c, -d / 2), (*a, -d / 2), t, col, .3); k.quad((*b, -d / 2), (*e, -d / 2), (*e, d / 2), (*b, d / 2), t, col, .3)
    for (a, b), o in ((L[0], -1), (L[-1], 1)): v = [(*b, d / 2), (*b, -d / 2), (*a, -d / 2), (*a, d / 2)]; k.quad(*(v if o > 0 else v[::-1]), WHITE, col, .3)
def gate(form):
    """a: slim arch from post to post with the name plate standing on it; b: high posts that bend in, the plate hangs between them"""
    k = Kit(); t = T('paint'); WH = 0xf0f1f1 if form == 'a' else 0x6f7679; h = GW / 2
    if form == 'a':
        for e in (-1, 1):
            for dz, top, out_ in ((.17, 5.9, .55), (-.17, 5.5, .35)):  # two ribs a post: they lean in and turn out again at the top
                k.push(0, 0, dz); ribbon(k, [(e * h, 0), (e * (h - .06), 2.2), (e * (h - .16), 4.0), (e * (h - .22), 4.8), (e * (h - .55), top - .35), (e * (h - .55 - out_ * 1.4), top + .1)], .34, .2, WH, t); k.pop()
            for y in (1.0, 2.6): k.box(e * (h - .02 - y * .02), y, 0, .1, .5, .5, 0xb8bcbe, .3)
            k.box(e * h, 0, 0, .62, .18, .8, 0x8c8f8f, CLOTH, skip='b')
        n = 11
        for dz, y, s in ((.20, 4.55, 1.0), (-.18, 4.75, .8)): k.push(0, 0, dz); ribbon(k, [((i / n * 2 - 1) * (h + .15), y + s * (1 - (i / n * 2 - 1) ** 2)) for i in range(n + 1)], .26 if dz > 0 else .2, .16, WH, t); k.pop()
        for i in range(-3, 4): x = i * .95; k.bar((x, 5.45 - .012 * i * i, 0), (x, 5.98 + .028 * i * i, 0), .035, 0xd9dcdd, .3)
        # crescent under the plate and the plate, a lens 6.6 m long
        ribbon(k, [((i / 10 * 2 - 1) * 3.75, 5.92 + .62 * (i / 10 * 2 - 1) ** 2) for i in range(11)], .2, .42, WH, t); m = 13; L = 3.0
        up = [((i / m * 2 - 1) * L, 6.42 + .52 * (1 - (i / m * 2 - 1) ** 2)) for i in range(m + 1)]; lo = [((i / m * 2 - 1) * L, 6.42 - .40 * (1 - (i / m * 2 - 1) ** 2)) for i in range(m + 1)]
        for i in range(m):
            for z, o in ((.13, 1), (-.13, -1)): v = [(*lo[i], z), (*lo[i + 1], z), (*up[i + 1], z), (*up[i], z)]; k.quad(*(v if o > 0 else [v[1], v[0], v[3], v[2]]), T('paint', i / m, 0, (i + 1) / m, .5), 0xd3d7d8, .3)
            k.quad((*up[i], .13), (*up[i + 1], .13), (*up[i + 1], -.13), (*up[i], -.13), WHITE, 0xeff0f0, .3); k.quad((*lo[i], -.13), (*lo[i + 1], -.13), (*lo[i + 1], .13), (*lo[i], .13), WHITE, 0xaeb2b4, .3)
        letters(k, '광장시장', 0, 6.44, .20, .84, .16, 0xfafbfb, 0x6d7376, 1.0); y0 = 4.35
    else:
        for e in (-1, 1): ribbon(k, [(e * h, 0), (e * h, 3.4), (e * (h - .1), 5.2), (e * (h - .5), 6.2), (e * (h - 1.3), 6.75), (e * (h - 2.3), 6.8), (e * (h - 2.9), 6.45)], .42, .46, WH, t); k.box(e * h, 0, 0, .75, .3, .75, 0x8c8f8f, CLOTH, skip='b'); k.bar((e * (h - .2), 5.0, 0), (e * (h - 2.4), 6.0, 0), .05, WH, .3)
        n = 11; ribbon(k, [((i / n * 2 - 1) * (h - .1), 5.0 + .72 * (1 - (i / n * 2 - 1) ** 2)) for i in range(n + 1)], .28, .3, WH, t)
        for x in (-2.4, 0, 2.4): k.bar((x, 5.55, 0), (x, 6.1, 0), .04, 0x9ea3a5, .3)
        m = 12; L = 3.2; up = [((i / m * 2 - 1) * L, 6.35 + .55 * (1 - (i / m * 2 - 1) ** 2)) for i in range(m + 1)]; lo = [((i / m * 2 - 1) * L, 6.35 - .42 * (1 - (i / m * 2 - 1) ** 2)) for i in range(m + 1)]
        for i in range(m):
            for z, o in ((.12, 1), (-.12, -1)): v = [(*lo[i], z), (*lo[i + 1], z), (*up[i + 1], z), (*up[i], z)]; k.quad(*(v if o > 0 else [v[1], v[0], v[3], v[2]]), T('paint', i / m, 0, (i + 1) / m, .5), 0x858d92, .3)
            k.quad((*up[i], .12), (*up[i + 1], .12), (*up[i + 1], -.12), (*up[i], -.12), WHITE, 0xa3a9ac, .3); k.quad((*lo[i], -.12), (*lo[i + 1], -.12), (*lo[i + 1], .12), (*lo[i], .12), WHITE, 0x646b70, .3)
        letters(k, '광장시장', 0, 6.38, .19, .84, .16, 0xfafbfb, 0x43494d, 1.02); y0 = 4.7
    return k
def gate_plate(i):
    k = Kit(); k.box(0, 0, 0, .74, .42, .05, 0x1763ae, PAINT, front=T(f'gate{i}'), skip=''); return k
def gate_cloth():
    k = Kit(); w = 8.4; k.grid(lambda u, v: ((u - .5) * w, -.95 * (1 - v) - .22 * sin(u * pi) - .02 * sin(u * 40) * (1 - v), .06 * sin(u * 13) * (1 - v) + .03), 24, 3, T('welcome'), 0xffffff, .06, True); [k.bar((e * w / 2, 0, .03), (e * (w / 2 + 1.6), .3, .03), .008, 0xdadada) for e in (-1, 1)]; return k


FONT = None
if '--font' in ONLY: i = ONLY.index('--font'); FONT = ONLY[i + 1]; del ONLY[i:i + 2]
SHAPES = {f'stall{i}': (lambda i=i: stall(i, i + 1)) for i in range(3)} | {f'cover{i}': (lambda i=i: stall_shut(i)) for i in range(1)} | {'beefbar': beefbar, 'roof': roof, 'fascia': fascia, 'post': post, 'canopy': canopy, 'shutter': shutter, 'exit': sign_exit, 'gate_a': lambda: gate('a'), 'gate_b': lambda: gate('b'), 'gate_cloth': gate_cloth}
for i in range(6): SHAPES[f'plate{i}'] = lambda i=i: gate_plate(i)
for d in (1, 0):
    e = '' if d else '_flat'
    SHAPES |= {'silk0' + e: lambda d=d: silk(d), 'silk1' + e: lambda d=d: hanbok(d), 'fabric0' + e: lambda d=d: fabric(d), 'bedding0' + e: lambda d=d: bedding(d), 'curtain0' + e: lambda d=d: curtain(d), 'vintage0' + e: lambda d=d: vintage(d)}
    for f in (dried, candy, banchan, fruit, trim, yukhoe, pancake, gimbap, donut): SHAPES[f.__name__ + '0' + e] = lambda f=f, d=d: f(d)
for i, h in enumerate(halls()): SHAPES[f'roof_hall{i}'] = lambda h=h: hall(*h)
SHAPES |= {'silk2': lambda: hanbok(1, 1)}
SHAPES |= {'disc': disc_body, 'disc_top': disc_top, 'disc_full': disc_full, 'disc_ring': disc_ring, 'disc_bulbs': disc_bulbs, 'waves': waves_, 'dishes': dishes, 'fruits': fruits} | {f'menu{i}': (lambda i=i: menu(i)) for i in range(3)}


def shade(k, dist=.35, samples=24):
    """darkness between things, baked by Blender into each point"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    me = bpy.data.meshes.new('k'); P = np.array(k.P); me.from_pydata((P + np.array(k.N) * .002).tolist(), [], k.I); a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; o = bpy.data.objects.new('k', me); bpy.context.collection.objects.link(o)
    f = bpy.data.meshes.new('f'); f.from_pydata([(-9, 0, -.0), (9, 0, -.0), (9, 0, 9), (-9, 0, 9)], [], [(0, 3, 2, 1)]); g = bpy.data.objects.new('f', f); bpy.context.collection.objects.link(g)
    m = bpy.data.materials.get('m') or bpy.data.materials.new('m'); me.materials.append(m)
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = dist; bpy.context.view_layer.objects.active = o; o.select_set(True); g.select_set(False); s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    c = np.empty(len(P) * 4); a.data.foreach_get('color', c); bpy.data.objects.remove(o); bpy.data.objects.remove(g); return c.reshape(-1, 4)[:, 0]


def pack(k, ao):
    """same points joined, everything in whole numbers"""
    P = np.round(np.array(k.P) / UNIT).astype(np.int32); assert abs(P).max() < 32767, abs(P).max() * UNIT
    N = np.round(np.array(k.N) * 127).astype(np.int8); C = np.array(k.C); lit = np.clip(.40 + .60 * np.clip(ao, 0, 1) ** .8, 0, 1); lit = np.where(C[:, 3] > .5, np.maximum(lit, np.clip((C[:, 3] - .5) * 2.4, 0, 1)), lit); C[:, :3] *= lit[:, None]; C = np.round(np.clip(C, 0, 1) * 255).astype(np.uint8); U = np.round(np.clip(np.array(k.U), 0, 1) * 65535).astype(np.uint16)
    b = np.zeros(len(P), dtype=[('p', '<i2', 3), ('q', '<i2'), ('n', 'i1', 3), ('m', 'i1'), ('u', '<u2', 2), ('c', 'u1', 4)]); b['p'], b['n'], b['u'], b['c'] = P, N, U, C; v, inv = np.unique(b, return_inverse=True); I = inv.reshape(-1)[np.array(k.I).reshape(-1)].reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; return v, I.astype(np.uint16)


bpy.ops.wm.read_factory_settings(use_empty=True)
J = dict(asset=dict(version='2.0', generator='KO-OP scripts/blender/gwangjang_market.py', copyright='KO-OP contributors, CC-BY-SA-4.0'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[], materials=[dict(name='gwangjang')])
blob = b''; tv = tt = 0
for name, f in SHAPES.items():
    if ONLY and not any(name.startswith(o) for o in ONLY): continue
    k = f(); v, I = pack(k, shade(k, .9 if 'roof' in name or 'gate' in name else .35, 8 if name.startswith(('disc', 'waves', 'menu')) else 24)); a = len(J['accessors']); raw = v.tobytes(); idx = I.tobytes(); idx += b'\0' * (-len(idx) % 4); n = len(v)
    J['bufferViews'] += [dict(buffer=0, byteOffset=len(blob), byteLength=len(raw), byteStride=20, target=34962), dict(buffer=0, byteOffset=len(blob) + len(raw), byteLength=I.nbytes, target=34963)]; blob += raw + idx; bv = len(J['bufferViews']) - 2; p = v['p']
    J['accessors'] += [dict(bufferView=bv, byteOffset=0, componentType=5122, count=n, type='VEC3', min=p.min(0).tolist(), max=p.max(0).tolist()), dict(bufferView=bv, byteOffset=8, componentType=5120, normalized=True, count=n, type='VEC3'), dict(bufferView=bv, byteOffset=12, componentType=5123, normalized=True, count=n, type='VEC2'), dict(bufferView=bv, byteOffset=16, componentType=5121, normalized=True, count=n, type='VEC4'), dict(bufferView=bv + 1, componentType=5123, count=I.size, type='SCALAR')]
    J['meshes'].append(dict(name=name, primitives=[dict(attributes=dict(POSITION=a, NORMAL=a + 1, TEXCOORD_0=a + 2, COLOR_0=a + 3), indices=a + 4, material=0)])); J['nodes'].append(dict(name=name, mesh=len(J['meshes']) - 1, scale=[UNIT] * 3)); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1); tv += n; tt += len(I); print(f'{name:16} {n:6} points {len(I):6} triangles', flush=True)
J['buffers'] = [dict(byteLength=len(blob))]; js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(blob), 0x004E4942) + blob); print('all', tv, 'points', tt, 'triangles', len(js) + len(blob), 'bytes')
