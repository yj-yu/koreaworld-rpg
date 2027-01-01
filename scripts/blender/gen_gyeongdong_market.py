"""Models of the herb street (서울약령시) and of the entrances and road canopies of Gyeongdong Market. Own work, no real shop names. MIT License.

python scripts/blender/gen_gyeongdong_market.py OUT_DIR SHEET_DIR FONTS_DIR [herb|gates]     (bpy, numpy; sheets from gyeongdong_art.py)

One GLB for each half of the market: one mesh, one picture sheet, and the ranges of every shape in its extras. Each shape comes in up to
three steps: near, middle, far. public/markets/gyeongdong-draw.js sets them out as instances in one draw.
Compared by eye with road views of June and July 2026 and with photographs of the city's news site. Sizes are read from them (estimates).
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from gyeongdong_kit import Shape, write, PLAIN, PICK, LAMP, LIT, INSIDE, FLOOR, SKY, TINT, ROUGH, SATIN, GLOSS
from gyeongdong_art import RECT, GATES, HERBS, uv, herb, tag, S as SHEET
from mathutils import Vector, noise

FONT = lambda n: os.path.join(sys.argv[3], n)
R = {k: uv(v) for k, v in RECT.items()}; WHITE = ((RECT['white'][0] + 20) / SHEET, (RECT['white'][1] + 12) / SHEET)
part = lambda r, a, b, c, d: (r[0] + (r[2] - r[0]) * a, r[1] + (r[3] - r[1]) * b, r[0] + (r[2] - r[0]) * c, r[1] + (r[3] - r[1]) * d)
RED, REDD, GREEN, GREEND, CREAM, TILE, TILED, STONE = '84382a', '6a2a1e', '2b6350', '1d4438', 'd8ceb2', '6c6f70', '4b4e50', 'cfccc4'


# ---- the gate of the herb street, seen from Wangsan-ro
def gate(q):
    s = Shape('gate'); X = 4.35
    for a in (-X, X):
        s.box('ffffff', a, 0, 0, 1.5, .78, 1.5, R['stone']); s.box('e8e6e0', a, .78, 0, 1.62, .1, 1.62, R['stone']); s.box('ffffff', a, .88, 0, 1.0, .1, 1.0, R['stone'])
        n = [20, 12, 8][q]; s.lathe('ffffff', [(.50, .98), (.52, 1.04), (.47, 1.14), (.43, 1.16)], n, x=a); s.lathe([RED, RED, RED, RED, RED, RED, GREEN, GREEN, CREAM, GREEND], [(.40, 1.16), (.395, 2), (.38, 3), (.37, 3.8), (.365, 4.26), (.365, 4.3), (.365, 4.3), (.365, 4.62), (.37, 4.64), (.37, 4.72)], n, SATIN, x=a)
        if q < 2:                                                        # a stone medicine pot on a turtle foot, on the plinth beside each post
            o = Shape('p'); o.lathe('c9c5bb', [(.24, 0), (.26, .05), (.2, .1), (.17, .13), (.24, .2), (.27, .3), (.25, .39), (.17, .43), (.18, .46), (.12, .5), (.05, .54), (.05, .58), (0, .6)], [16, 10, 8][q]); o.box('c9c5bb', .29, .26, 0, .16, .07, .08); s.add(o, a + (.48 if a < 0 else -.48), .88, .55)
    W = 5.35
    # the painted beam, front and back, with its nose at both ends
    s.box(GREEND, 0, 4.7, 0, 2 * W, .2, .56); s.box('ffffff', 0, 4.9, 0, 2 * W - .1, 1.12, .52, None, skip='sn')
    for f, y in ((1, 0), (-1, 0)):
        for k in range(8 if q == 0 else 4):
            m = 8 if q == 0 else 4; a, b = k / m, (k + 1) / m; x0, x1 = -W + .05 + (2 * W - .1) * a, -W + .05 + (2 * W - .1) * b; u = part(R['beam'], a, 0, b, 1); z = .265 * f
            P = [(x0, 4.9, z), (x1, 4.9, z), (x1, 6.02, z), (x0, 6.02, z)]; U = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]
            s.poly(P if f > 0 else P[::-1], 'b4b8b2', U if f > 0 else U[::-1])
    u = part(R['beam'], 0, 0, .18, 1)
    for a in (-1, 1): s.box('b4b8b2', a * (W + .16), 4.86, 0, .34, 1.16, .66, u); s.box(CREAM, a * (W + .16), 6.02, 0, .4, .05, .72)
    s.box(GREEN, 0, 6.02, 0, 2 * W + .5, .16, .86, part(R['arms'], 0, .52, 1, 1)); s.box(CREAM, 0, 6.18, 0, 2 * W + .52, .03, .9)
    # brackets: five storeys of arms, each reaching further out, small bearing blocks between
    y0, steps, dy, dz = 6.21, 6, .36, .385
    if q < 2:
        n = 12 if q == 0 else 9
        for i in range(n):
            x = -W + .35 + i * (2 * W - .7) / (n - 1); o = Shape('b')
            for k in range(steps):
                y, r = y0 + k * dy, .34 + k * dz; o.box('a9b2ac', 0, y, 0, .13, .2, 2 * r, part(R['arms'], 0, .5, .25, 1), skip='sn' if q else '')
                for f in (-1, 1):
                    z = f * r
                    if q == 0:                                              # the tongue at the end of the arm: rises and tapers
                        o.poly([(-.065, y + .2, z), (-.065, y + .02, z), (-.05, y + .2, z + f * .2), (-.05, y + .27, z + f * .22)][::f], CREAM); o.poly([(.065, y + .02, z), (.065, y + .2, z), (.05, y + .27, z + f * .22), (.05, y + .2, z + f * .2)][::f], CREAM)
                        o.poly([(-.065, y + .02, z), (.065, y + .02, z), (.05, y + .2, z + f * .2), (-.05, y + .2, z + f * .2)][::f], 'c96a34'); o.poly([(-.05, y + .2, z + f * .2), (.05, y + .2, z + f * .2), (.05, y + .27, z + f * .22), (-.05, y + .27, z + f * .22)][::f], CREAM); o.poly([(-.065, y + .2, z), (-.05, y + .27, z + f * .22), (.05, y + .27, z + f * .22), (.065, y + .2, z)][::f], GREEN)
                    L = .36 + .1 * (k % 2); o.box('a9b2ac', 0, y + .02, f * (r - .1), 2 * L, .16, .1, part(R['arms'], 0, .5, .5, 1) if k % 2 else part(R['arms'], 0, 0, .5, .5), skip='tew' if q else 't')
                    if q == 0:
                        for a in (-1, 1): o.box([GREEN, '3f7a62', '9c4a34'][(k + a) % 3], a * (L - .07), y + .18, f * (r - .1), .13, .11, .13, skip='tb')
                    elif k == 4: o.box(CREAM, 0, y + .18, f * (r - .1), 2 * L, .1, .1, skip='tb')
            s.add(o, x)
    for k in range(steps + 1):                                                 # the painted boards behind and above the brackets
        y, r = y0 + k * dy, (.16 if q < 2 else .4) + max(0, k - 1) * dz
        s.box('8a948e' if k % 2 else '76827c', 0, y, 0, 2 * W - .3 + .1 * k, dy + .02, 2 * r, part(R['arms'], 0, .5, 1, 1) if k % 2 else part(R['arms'], 0, 0, 1, .5), skip='t')
    # roof
    E, H, Y, T = 4.45, 6.9, 8.18, 10.9
    lift = lambda x: .62 * abs(x / H) ** 2.6
    def top(x, t):  # t 0 at the eave .. 1 at the ridge
        return Y + lift(x) * (1 - .35 * t) + (T - Y) * (t * .62 + .38 * t * t)
    def pt(x, t, f, up=0): return Vector((x, top(x, t) + up, f * E * (1 - t)))
    nx, nt = [(14, 7), (10, 5), (8, 3)][q]
    for f in (1, -1):
        g = lambda u, v, f=f: pt((u * 2 - 1) * H * f, v, f, 0); s.sheet(TILED if q < 2 else '64686a', g, nx, nt)
        s.sheet('6e3526', lambda u, v, f=f: pt((1 - 2 * u) * (H - .1) * f, v * .9, f, -.24), nx, 2 if q else 3)
        if q < 2:
            n = 42 if q == 0 else 24; r = .085 if q == 0 else .13                   # round tiles
            for i in range(n + 1):
                x = -H + .12 + i * (2 * H - .24) / n; m = nt; ring = []
                for k in range(m + 1):
                    p = pt(x, k / m, f); d = (pt(x, min(1, k / m + .05), f) - pt(x, max(0, k / m - .05), f)).normalized(); up = Vector((1, 0, 0)).cross(d) * (-f if True else 1); up = up if up.y > 0 else -up
                    ring.append([(p + Vector((math.cos(a) * r, 0, 0)) + up * math.sin(a) * r * 1.15, Vector((math.cos(a), 0, 0)) + up * math.sin(a)) for a in ([0, 1.05, 2.09, math.pi] if q == 0 else [0, 1.57, math.pi])])
                c = ['757879', '6a6d6e', '7e8182', '63676a'][(i * 7) % 4]
                for k in range(m):
                    for j in range(len(ring[0]) - 1):
                        P = [ring[k][j], ring[k][j + 1], ring[k + 1][j + 1], ring[k + 1][j]]; P = P if f < 0 else P[::-1]; s.poly([a for a, _ in P], c, None, 0, [b for _, b in P])
                p = pt(x, 0, f, .02); z = p.z + .02 * f; s.poly([(p.x + math.cos(a) * r * 1.1 * f, p.y + math.sin(a) * r * 1.2, z) for a in [i2 * math.pi / 3 for i2 in range(6)]], '9a9d9c')
        # the edge of the eave: green board, round rafters with painted ends in two rows
        for k in range(nx):
            a, b = -H + 2 * H * k / nx, -H + 2 * H * (k + 1) / nx
            for up, dn, z, c in ((-.02, -.11, 0, '55595a'), (-.11, -.22, -.03, GREEN)):
                P = [(a, top(a, 0) + dn, f * (E + z)), (b, top(b, 0) + dn, f * (E + z)), (b, top(b, 0) + up, f * (E + z)), (a, top(a, 0) + up, f * (E + z))]; s.poly(P if f > 0 else P[::-1], c)
        if q < 2:
            n = 40 if q == 0 else 20
            for i in range(n + 1):
                x = -H + .3 + i * (2 * H - .6) / n
                for (r, z0, z1, y, c, e) in ((.055, .12, 1.9, -.30, '9c4a34', 'e3b34a'), (.06, .85, 2.6, -.46, '8a3c2a', CREAM)) if q == 0 else ((.075, .15, 1.5, -.33, '9c4a34', CREAM),):
                    a = pt(x, z0 / E, f, y + .1); b = pt(x, z1 / E, f, y + .02 - .1); s.tube(c, b, a, r, r, 6 if q == 0 else 4); d = Vector((0, 0, f)); s.poly([(a.x + math.cos(t) * r * f, a.y + math.sin(t) * r, a.z + .01 * f) for t in [k2 * math.pi / 3 for k2 in range(6)]], e)
    for f in (1, -1):                                                         # purlins on the outermost arms and the boards between them and the rafters
        s.box('9c4a34', 0, 8.36, f * 2.2, 2 * (H - .5), .3, .2); s.sheet('7b3f2e', lambda u, v, f=f: Vector(((u * 2 - 1) * f * (H - .6), 8.6 + v * (.42 + .5 * abs(u * 2 - 1) ** 2.6), f * 2.2)), nx, 1)
        s.sheet('5a2c22', lambda u, v, f=f: Vector(((1 - u * 2) * f * (W + .9), 8.4, f * (.3 + 1.9 * v))), 2, 1)
    # ridge, its raised ends, and the red boards that close the gables
    for k in range(nx):
        a, b = -H + .15 + (2 * H - .3) * k / nx, -H + .15 + (2 * H - .3) * (k + 1) / nx; ya, yb = top(a, 1), top(b, 1)
        for w, h0, h1, c in ((.42, -.06, .1, '7d8081'), (.3, .1, .42, 'a3a5a2'), (.38, .42, .52, '5b5e60')):
            for f in (1, -1): P = [(a, ya + h0, f * w / 2), (b, yb + h0, f * w / 2), (b, yb + h1, f * w / 2), (a, ya + h1, f * w / 2)]; s.poly(P if f > 0 else P[::-1], c)
            s.poly([(a, ya + h1, w / 2), (b, yb + h1, w / 2), (b, yb + h1, -w / 2), (a, ya + h1, -w / 2)], c)
    for f in (-1, 1):
        y = top(H, 1); o = Shape('e'); o.box('4b4e50', 0, -.1, 0, .32, .72, .44); o.box('5b5e60', .02 * f, .62, 0, .4, .14, .3); o.box('3f4244', .12 * f, .5, 0, .18, .5, .2); s.add(o, f * (H - .1), y)
        m = [12, 8, 5][q]; x = f * (H - .55); P, B = [], []
        for i in range(m + 1):
            t = i / m; z = (1 - 2 * t) * (E - .45); a = abs(z) / E; up = top(x, 1 - a) - .2; low = 6.0 + (8.05 - 6.0) * (abs(z) / (E - .45)) ** 1.7 ; P.append((z, up)); B.append((z, min(low, up - .06)))
        for i in range(m):
            for g, dx, c in ((1, .07, '7e3526'), (-1, -.07, '6e2e22')):
                Q = [(x + dx * f, B[i][1], B[i][0]), (x + dx * f, B[i + 1][1], B[i + 1][0]), (x + dx * f, P[i + 1][1], P[i + 1][0]), (x + dx * f, P[i][1], P[i][0])]; s.poly(Q if g * f > 0 else Q[::-1], c if i % 2 else '763122')
            Q = [(x - .07, B[i][1], B[i][0]), (x + .07, B[i][1], B[i][0]), (x + .07, B[i + 1][1], B[i + 1][0]), (x - .07, B[i + 1][1], B[i + 1][0])]; s.poly(Q[::-1], REDD)
        for side in (1, -1):                                                          # the tiles that hang over the gable
            for k in range(nt): a, b = pt(f * (H + .02), k / nt, side, .1), pt(f * (H + .02), (k + 1) / nt, side, .1); s.tube('6a6d6e', a, b, .13, .13, 6 if q == 0 else 4)
    # name board
    o = Shape('n'); o.box('5a4030', 0, -.42, 0, 3.3, .84, .1); o.box('ded6c2', 0, -.34, .035, 3.12, .68, .06)
    if q == 0: o.text('서울藥令市', FONT('NotoSerifKR-Black.ttf'), 1.4, '191715', .03, 0, 0, .065, res=1, fit=2.75)
    elif q == 1: o.text('서울藥令市', FONT('NotoSerifKR-Black.ttf'), 1.4, '191715', .01, 0, 0, .066, res=0, fit=2.75)
    s.add(o, 0, 6.98, 2.02, rx=.16); return s


# ---- goods
def heap(s, r, y, h, n, rings, seed=1, sq=1.0, fill='f4f4f4'):
    """a heap with an uneven top; the picture of the herb lies on it in four turned quarters, so that single pieces keep their size"""
    c = herb(0); cell = lambda a, b: ((c[0] + 1 + a * 186) / SHEET, (c[1] + 1 + b * 186) / SHEET); P = []
    for k in range(rings + 1):
        t = k / rings; row = []
        for i in range(n):
            a = 2 * math.pi * i / n; x, z = math.cos(a) * r * t, math.sin(a) * r * t * sq; row.append(Vector((x, y + h * (1 - t * t) ** .8 + (.16 * h + .006) * noise.noise(Vector((x * 14, z * 14, seed))) * (t < 1) + .035 * r * noise.noise(Vector((x * 40, z * 40, seed))), z)))
        P.append(row)
    def nor(k, i): a, b = P[min(rings, k + 1)][i] - P[max(0, k - 1)][i], P[k][(i + 1) % n] - P[k][i - 1]; v = (b.cross(a) if k else Vector((0, 1, 0))); v = v if v.y > 0 else -v; return v.normalized() if v.length > 1e-9 else Vector((0, 1, 0))
    for k in range(rings):
        for i in range(n):
            j = (i + 1) % n; q = i * 4 // n; w = [(k, i), (k + 1, i), (k + 1, j), (k, j)]; w = w[1:] if k == 0 else w; w = w[::-1]
            if k == 0: w = [(0, i), (1, j), (1, i)]
            U = []
            for a, b in w:
                p = P[a][b] if a else P[0][0]; x, z = p.x / r, p.z / (r * sq)
                for _ in range(q): x, z = z, -x
                U.append(cell(min(1, max(0, x)) * min(1, r / .28), min(1, max(0, z)) * min(1, r / .28)))
            s.poly([P[a][b] for a, b in w], fill, U, PICK, [nor(a, b) for a, b in w])


def label(s, x, y, z, ry, w=.17, tilt=-.35, stick=True):
    o = Shape('t'); u = uv(tag(0)); a, h = w / 2, w * .5; o.poly([(-a, 0, 0), (a, 0, 0), (a, h, 0), (-a, h, 0)], 'ffffff', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])], PICK); o.poly([(a, 0, -.002), (-a, 0, -.002), (-a, h, -.002), (a, h, -.002)], 'e4e0d4')
    if stick: o.box('b98a58', 0, -.12, -.008, .012, .16, .006)
    s.add(o, x, y, z, ry, 1, tilt)


def sack(q):
    """a clear plastic sack with its rim rolled down: the herb shows through, paler along the folds"""
    s = Shape('sack'); n = [20, 12, 8][q]; c = herb(0)
    wob = lambda a, y: 1 + .045 * math.sin(a * 2 * math.pi * 3 + y * 9) + .03 * math.sin(a * 2 * math.pi * 7 + 1 + y * 5)
    prof = [(.17, .0), (.232, .03), (.262, .18), (.258, .34), (.243, .47), (.24, .53)]; prof = prof if q == 0 else prof[::2] + [prof[-1]] if q == 1 else [prof[0], prof[2], prof[-1]]
    R0 = [[Vector((r * wob(i / n, y) * math.cos(-2 * math.pi * i / n), y, r * wob(i / n, y) * math.sin(-2 * math.pi * i / n))) for i in range(n)] for r, y in prof]
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n; a = (i % (n // 4)) / (n / 4); b = a + 4 / n; v0, v1 = prof[k][1] / .6, prof[k + 1][1] / .6; f = lambda a, v: ((c[0] + 2 + a * 184) / SHEET, (c[3] - 2 - v * 184) / SHEET)
            nn = [Vector((R0[x][w].x, .06, R0[x][w].z)).normalized() for x, w in ((k, i), (k, j), (k + 1, j), (k + 1, i))]; t = .72 + .28 * math.sin(i * 2.4) ** 2; s.poly([R0[k][i], R0[k][j], R0[k + 1][j], R0[k + 1][i]], (t, t, t), [f(a, v0), f(b, v0), f(b, v1), f(a, v1)], PICK | GLOSS, nn)
    s.lathe(['8f8a7c', 'b4afa0', 'cbc7ba', 'bdb8aa', '9a9586'] if q == 0 else 'b4afa0', [(.24, .5), (.262, .508), (.268, .53), (.254, .546), (.228, .542)] if q == 0 else [(.24, .5), (.266, .53), (.228, .545)], n, GLOSS, wob=lambda a, y: wob(a, y) + .02 * math.sin(a * 2 * math.pi * 10))
    heap(s, .232, .53, .15, n, [6, 3, 2][q])
    if q < 2: label(s, .02, .70, .10, 0, .23)
    return s


def crate(q):
    """a shallow wooden box with a heap, for the slanted stands"""
    s = Shape('crate'); W, D = .56, .42
    for x, z, w, d in ((0, D / 2, W, .018), (0, -D / 2, W, .018), (W / 2, 0, .018, D), (-W / 2, 0, .018, D)): s.box('ffffff', x, 0, z, w, .12, d, R['pine'])
    c = herb(0); n = [8, 5, 2][q]
    def f(u, v): x, z = (u - .5) * (W - .02), (.5 - v) * (D - .02); e = min(1, 6 * min(u, 1 - u)) * min(1, 6 * min(v, 1 - v)); return Vector((x, .095 + e * (.055 + .03 * noise.noise(Vector((x * 11, z * 11, 3))) + .012 * noise.noise(Vector((x * 40, z * 40, 3)))), z))
    m = max(2, n * 3 // 4)
    for a in (0, 1):                                                                              # two pictures side by side, the second turned round
        g = lambda u, v, a=a: f((u + a) / 2, v); r = ((c[0] + 2) / SHEET, (c[3] - 2) / SHEET, (c[2] - 2) / SHEET, (c[1] + 2) / SHEET); r = r if not a else (r[2], r[3], r[0], r[1]); s.sheet('f4f4f4', g, max(1, n // 2), m, PICK, r)
    if q < 2: label(s, .1, .17, -.1, 0, .21)
    return s


def pot(q):
    """a clay pot for boiling herbs, tied with paper"""
    s = Shape('pot'); n = [16, 10, 6][q]; s.lathe('5e3b28', [(.09, 0), (.13, .04), (.155, .11), (.145, .18), (.115, .215), (.125, .23)], n, SATIN); s.lathe('e6dcc0', [(.135, .215), (.128, .245), (.06, .262), (0, .27)], n)
    if q < 2: s.path('c9b48c', [(.132 * math.cos(a), .222, .132 * math.sin(a)) for a in [i * math.pi / 5 for i in range(11)]], .007, 4); s.tube('5e3b28', (.14, .15, 0), (.29, .19, 0), .022, .02, 8, SATIN, True); s.tube('5e3b28', (0, .13, .14), (0, .18, .2), .02, .012, 6, SATIN)
    return s


def boxes(q):
    """gift boxes of ginseng and red ginseng, piled"""
    s = Shape('boxes'); r = random.Random(4)
    for j in range(4):
        for i in range(3 if j < 3 else 2):
            x, y = -.36 + i * .36 + (j % 2) * .02 + (.1 if j == 3 else 0), j * .105; w, d = .335, .25; a = r.uniform(-.04, .04); o = Shape('b'); o.box('f4f4f4', 0, 0, 0, w, .1, d, None, TINT | SATIN)
            if q < 2: o.box('d8b45a', 0, .034, 0, w + .004, .03, d + .004, None, SATIN, skip='tb'); o.poly([(-.1, .101, .07), (.1, .101, .07), (.1, .101, -.07), (-.1, .101, -.07)], 'e9d9a8'); 
            if q == 0: o.path('6a4a20', [(-.06, .103, 0), (-.01, .103, .012), (.03, .103, -.005), (.07, .103, .02)], .007, 4)
            s.add(o, x, y, 0, a)
    return s


def antlers(q):
    """velvet antlers on a stand: rounded tips, brown velvet, sliced discs in front"""
    s = Shape('antlers'); s.box('ffffff', 0, 0, 0, .9, .05, .4, R['wood']); s.box('8c1c22', 0, .05, 0, .84, .012, .34)
    n = [8, 5, 4][q]
    def horn(x, m):
        c = '7d6048'; A = [(x, .06, -.06), (x + m * .03, .2, -.07), (x + m * .1, .36, -.09), (x + m * .13, .52, -.07), (x + m * .1, .66, -.03)]; r = [.034, .03, .028, .027, .03]; s.path(c, A, lambda i: r[i], n)
        for b, e, f in ((1, (x + m * -.06, .3, .06), .024), (2, (x + m * .24, .46, -.03), .025), (3, (x + m * .22, .66, -.1), .026)): a = A[b]; k = tuple((a[i] + e[i]) / 2 + (0, .02, 0)[i] for i in range(3)); s.path(c, [a, k, e], lambda i, f=f: f, n)
        for e, f in ((A[-1], .032), ((x + m * -.06, .3, .06), .026), ((x + m * .24, .46, -.03), .027), ((x + m * .22, .66, -.1), .028)): o = Shape('t'); o.lathe('9a7c60', [(f, -.006), (f * 1.02, .012), (f * .75, .034), (0, .044)], n); s.add(o, *e)
    horn(-.27, 1); horn(-.02, -1); horn(.2, 1)
    if q == 0:
        for i in range(24): a = i * 2.4; o = Shape('d'); o.lathe('c98a5a' if i % 3 else 'a8603c', [(.02, 0), (.02, .004), (0, .0045)], 8); s.add(o, -.36 + (i % 8) * .1, .064 + (i % 2) * .003, .11 + (i // 8) * .022, a)
    return s


def jar(q):
    """a glass jar with a ginseng root in liquor: amber glass, red lid"""
    s = Shape('jar'); n = [14, 8, 6][q]; c = herb(13); u = lambda p: ((c[0] + 40 + (math.atan2(p.x, p.z) / math.pi * .5 + .5) * 100) / SHEET, (c[3] - 12 - p.y / .3 * 160) / SHEET)
    s.lathe('e0b050', [(.075, 0), (.085, .012), (.085, .25), (.062, .285)], n, GLOSS, u); s.lathe('b32a22', [(.066, .282), (.068, .325), (.05, .335), (0, .336)], n, SATIN); return s


def stand(q):
    """a slanted three step stand of angle steel in front of a shop, 1.9 m wide, goods are set on it one by one"""
    s = Shape('stand')
    for k, (y, z) in enumerate(((.42, .42), (.62, 0), (.82, -.42))): s.box('ffffff', 0, y - .03, z, 1.9, .03, .44, R['pine']); s.box('8c9298', 0, y - .07, z + .21, 1.9, .05, .02, None, SATIN)
    if q < 2:
        for x in (-.93, 0, .93):
            for z, h in ((.6, .38), (-.6, .8)): s.box('8c9298', x, 0, z, .035, h, .035, None, SATIN)
            s.tube('8c9298', (x, .36, .6), (x, .78, -.6), .014, .014, 4, SATIN)
    s.poly([(-.94, .02, .6), (.94, .02, .6), (.94, .36, .61), (-.94, .36, .61)], '9db8a4' if q == 0 else '9db8a4'); return s


def shelf(q):
    """angle steel shelves with rows of packed herbs"""
    s = Shape('shelf'); W = 1.5
    for x in (-W / 2, W / 2):
        for z in (-.2, .2): s.box('9aa0a6', x, 0, z, .035, 1.75, .035, None, SATIN)
    for k in range(4):
        y = .22 + k * .42; s.box('b4b9be', 0, y, 0, W, .025, .42, None, SATIN)
        for i, z in enumerate((.14, .0)) if q < 2 else ((0, .14),):
            u = part(R['bags'], 0, .5 * ((k + i) % 2), 1, .5 * ((k + i) % 2) + .5); s.poly([(-W / 2 + .05, y + .025, z + .02), (W / 2 - .05, y + .025, z + .02), (W / 2 - .05, y + .34 + .02 * i, z - .03), (-W / 2 + .05, y + .34 + .02 * i, z - .03)], 'ffffff', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])])
        s.poly([(-W / 2 + .05, y + .34, .10), (W / 2 - .05, y + .34, .10), (W / 2 - .05, y + .3, -.18), (-W / 2 + .05, y + .3, -.18)], '6a4c30')
    return s


def tarp(q):
    """goods under a green cover, tied down, as they stand here at night"""
    s = Shape('tarp'); W, D, H = 2.1, 1.05, .85; nx, nz = [(16, 10), (10, 6), (5, 3)][q]
    def f(u, v):
        x, z = (u - .5) * 2, (.5 - v) * 2; e = max(abs(x), abs(z)); k = min(1, (1 - e) * 5); h = k * (H - .12 + .12 * noise.noise(Vector((x * 2.2, z * 1.6, 2))) - .1 * z) ; sw = 1 + .06 * (1 - k); return Vector((x * W / 2 * sw + .015 * math.sin(z * 14), max(.0, h + .02 * math.sin(x * 11 + z * 7) * k), z * D / 2 * sw + .02 * math.sin(x * 16) * (1 - k)))
    s.sheet('ffffff', f, nx, nz, TINT | SATIN)
    if q == 0:
        for x in (-.55, .5): s.path('e8d23a', [tuple(f(x / W + .5, v / 10) + Vector((0, .012, 0))) for v in range(11)], .008, 4)
    return s


# ---- the shops
B = 3.6
DEEP = .8
def frame(s, q, closed):
    for x in (-B / 2 + .09, B / 2 - .04): s.box('ffffff', x, 0, DEEP / 2, .18 if x < 0 else .08, 2.62, DEEP, R['wood'], 0, skip='bn')
    s.box('4a4038', 0, 2.5, DEEP / 2, B - .2, .14, DEEP, None, SATIN, skip='n'); s.box('a19c92', 0, 0, DEEP / 2, B - .18, .05, DEEP, None, 0, skip='bn')
    # the board over the shop: planks in a frame, a small tiled eave above it
    m = 3 if q < 2 else 1; Z = DEEP - .02
    for i in range(m): a, b = i / m, (i + 1) / m; s.box('ffffff', -B / 2 + B * (a + b) / 2, 2.64, Z / 2, B / m, .8, Z, part(R['plank'], 0, 0, 1, 1), skip='nb' + ('e' if i < m - 1 else '') + ('w' if i else ''))
    if q < 2:
        for y in (2.64, 3.4): s.box('4a2c1c', 0, y, Z + .015, B, .05, .05, None, SATIN)
        for x in (-B / 2 + .025, B / 2 - .025): s.box('4a2c1c', x, 2.64, Z + .015, .05, .8, .05, None, SATIN)
    E = DEEP + .18; s.sheet('4e5253', lambda u, v: Vector(((u - .5) * B, 3.46 + .2 * v, E - E * v)), 1, 1); s.poly([(-B / 2, 3.43, E), (B / 2, 3.43, E), (B / 2, 3.47, E), (-B / 2, 3.47, E)], '3a3d3e'); s.poly([(B / 2, 3.44, E), (-B / 2, 3.44, E), (-B / 2, 3.44, 0), (B / 2, 3.44, 0)], '3b2418')
    if q == 0:
        for i in range(18): x = -B / 2 + .1 + i * .2; s.tube('6a6d6e', (x, 3.47, E + .01), (x, 3.67, .01), .035, .035, 5)


def front(q, closed=False):
    s = Shape('shut' if closed else 'shop'); frame(s, q, closed)
    x0, x1 = -B / 2 + .18, B / 2 - .08
    if closed:
        n = 2; z = DEEP - .16
        for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; u = R['shutter']; s.poly([(a, .05, z), (b, .05, z), (b, 2.5, z), (a, 2.5, z)], 'f4f4f4', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])], SATIN)
        s.box('9a958a', 0, .05, z + .02, B - .3, .06, .05, None, SATIN); s.box('6b665c', .1, .2, z + .02, .16, .05, .03, None, SATIN)
    else:
        u = R['inside']; w = x1 - x0; m = 4 if q == 0 else 1; z = .06
        for i in range(m): a, b = i / m, (i + 1) / m; s.poly([(x0 + w * a, .05, z), (x0 + w * b, .05, z), (x0 + w * b, 2.5, z), (x0 + w * a, 2.5, z)], 'ffffff', [(u[0] + (u[2] - u[0]) * (.12 + .76 * a), u[1]), (u[0] + (u[2] - u[0]) * (.12 + .76 * b), u[1]), (u[0] + (u[2] - u[0]) * (.12 + .76 * b), u[3]), (u[0] + (u[2] - u[0]) * (.12 + .76 * a), u[3])], INSIDE)
        if q < 2:                                                                    # sliding doors pushed to the sides, a tube lamp under the beam
            Z = DEEP - .2
            for x in (x0 + .03, x0 + .62, x1 - .62, x1 - .03): s.box('5c5248', x, .05, Z, .05, 2.45, .05, None, SATIN)
            for x in ((x0 + x0 + .65) / 2, (x1 + x1 - .65) / 2): s.box('5c5248', x, .05, Z, .6, .14, .04, None, SATIN); s.box('5c5248', x, 1.0, Z, .6, .05, .04, None, SATIN); s.box('5c5248', x, 2.42, Z, .6, .08, .05, None, SATIN)
            s.box('fff6e0', 0, 2.46, .45, 1.6, .035, .06, None, LAMP)
    return s


WORDS = ['한약재', '약초마당', '인삼 녹용', '건강원', '한약 도매', '탕제원', '국산 약재', '홍삼', '약재상', '한방차']
SIDES = ['한약재', '인삼', '녹용', '건강원', '약초', '탕제원']
def word(i, q):
    s = Shape('word%d' % i); s.shade = False
    if q > 1: s.poly([(-.9, -.18, .02), (.9, -.18, .02), (.9, .18, .02), (-.9, .18, .02)], 'd8d2c4', None, LIT); return s
    f = ['BlackHanSans-Regular.ttf', 'NanumMyeongjo-ExtraBold.ttf', 'SongMyung-Regular.ttf', 'NotoSerifKR-Black.ttf'][i % 4]; s.text(WORDS[i], FONT(f), .58, 'f4efe2', .04, .0, 0, 0, LIT, 'b8ac94', res=1, fit=2.5, space=1.12)
    return s


def blade(i, q):
    """a tall sign that stands out from the wall, both sides written on"""
    s = Shape('blade%d' % i); t = SIDES[i].replace(' ', ''); H = .34 * len(t) + .3; bg, ink = [('d9c22a', '14306a'), ('8c1c22', 'f6f0e0'), ('4a2c1c', 'f2e6c8'), ('d9c22a', 'a8231f'), ('1f5a40', 'f6f0e0'), ('8c1c22', 'f2d43a')][i]
    s.box('6a6e70', 0, -H / 2, .5, .15, H, .6, None, SATIN); s.box(bg, 0, -H / 2 + .03, .5, .17, H - .06, .54, None, SATIN)
    for a in (-H / 2 + .2, H / 2 - .2): s.box('55595c', 0, a, .12, .04, .04, .24)
    if q < 2:
        for f in (1, -1): s.text(list(t), FONT('BlackHanSans-Regular.ttf' if i % 2 else 'NotoSansKR-Black.ttf'), .36, ink, .012, .086 * f, 0, .5, LIT, res=1, vertical=True, ry=f * math.pi / 2)
    return s


def awning(q):
    """a cloth awning on arms, 3.5 m wide, reaching 1.4 m into the street: one colour with thin pale lines"""
    s = Shape('awning'); W, D = 3.5, 1.4; cuts = [-W / 2]; n = [10, 10, 1][q]
    for i in range(n): x = -W / 2 + W * i / n; cuts += [x + W / n * .8, x + W / n] if q < 2 else [W / 2]
    y = lambda t: -.42 * t - .06 * math.sin(t * math.pi); under = (.42, .42, .42)
    for i in range(len(cuts) - 1):
        a, b = cuts[i], cuts[i + 1]; c, k = ('ffffff', TINT) if i % 2 == 0 else ('e6e2d6', 0); m = 2 if q == 0 else 1
        for j in range(m): t0, t1 = j / m, (j + 1) / m; P = [(a, y(t1), D * t1), (b, y(t1), D * t1), (b, y(t0), D * t0), (a, y(t0), D * t0)]; s.poly(P, c, None, k); s.poly(P[::-1], under if k else (.4, .39, .36), None, k)
        for f in ((1, -1) if q == 0 else (1,)): P = [(a, y(1) - .2, D), (b, y(1) - .2, D), (b, y(1), D), (a, y(1), D)]; s.poly(P[::f], c, None, k)
        if q == 0 and k: s.poly([(a, y(1) - .2, D), ((a + b) / 2, y(1) - .25, D), (b, y(1) - .2, D)], c, None, k)
    if q < 2:
        s.tube('b8bcc0', (-W / 2, -.43, D - .02), (W / 2, -.43, D - .02), .022, .022, 6, SATIN)
        for x in (-W / 2 + .3, W / 2 - .3): s.tube('b8bcc0', (x, -.12, .0), (x, -.42, D - .05), .015, .015, 4, SATIN)
    return s


# ---- the street
def lamp(q):
    """the lamp posts of the street: dark post, a white glass box widening upwards, a small tiled roof"""
    s = Shape('lamp'); n = [12, 8, 5][q]; s.lathe('3a3f42', [(.16, 0), (.17, .1), (.12, .16), (.115, .7), (.09, .76), (.075, .8), (.065, 3.6)], n, SATIN); s.box('2c2f31', 0, 3.6, 0, .34, .06, .34, None, SATIN)
    a, b, y0, y1 = .15, .27, 3.68, 4.38
    for k in range(4):
        r = lambda x, z: (x, z) if k == 0 else (z, -x) if k == 1 else (-x, -z) if k == 2 else (-z, x); P = [(-a, y0, a), (a, y0, a), (b, y1, b), (-b, y1, b)]; s.poly([(r(x, z)[0], y, r(x, z)[1]) for x, y, z in P], 'f4f1e6', None, LAMP)
        if q < 2:
            for t in (-1, 0, 1): p, w = r(t * a, a + .005), r(t * b, b + .005); s.tube('2c2f31', (p[0], y0, p[1]), (w[0], y1, w[1]), .014 if t else .008, None, 4, SATIN)
            for y, h in ((y0, a), (y1, b)): p, w = r(-h, h), r(h, h); s.tube('2c2f31', (p[0], y, p[1]), (w[0], y, w[1]), .018, None, 4, SATIN)
    for (h0, y), (h1, y2), c in (((.44, 4.40), (.24, 4.52), '4b4e50'), ((.24, 4.52), (.05, 4.72), '5b5e60')):
        for k in range(4): r = lambda x, z: (x, z) if k == 0 else (z, -x) if k == 1 else (-x, -z) if k == 2 else (-z, x); s.poly([(r(x, z)[0], yy, r(x, z)[1]) for x, yy, z in ((-h0, y + .05 * 0, h0), (h0, y, h0), (h1, y2, h1), (-h1, y2, h1))], c)
    s.poly([(-.44, 4.4, -.44), (.44, 4.4, -.44), (.44, 4.4, .44), (-.44, 4.4, .44)], '2c2f31'); return s


def lantern(q):
    """a paper lantern of the street: six sides, two colours that run into each other"""
    s = Shape('lantern'); n = 8 if q < 2 else 5; rows = [4, 2, 1][q]; top_, low = (1, 1, 1), (.34, .26, .62)
    for k in range(rows):
        for i in range(n):
            a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; y0, y1 = -.62 + .5 * k / rows, -.62 + .5 * (k + 1) / rows; c = [tuple(l + (t - l) * min(1, max(0, ((y + .62) / .5 - .3) * 2)) for l, t in zip(low, top_)) for y in (y0, y1)]
            P = [(.125 * math.cos(-a), y0, .125 * math.sin(-a)), (.125 * math.cos(-b), y0, .125 * math.sin(-b)), (.125 * math.cos(-b), y1, .125 * math.sin(-b)), (.125 * math.cos(-a), y1, .125 * math.sin(-a))]; o = len(s.V); s.poly(P, c[0], None, LAMP | TINT); 
            for j in (0, 1): s.C[o + j] = c[0]; s.C[o + 2 + j] = c[1]
    s.lathe('3a2a1c', [(.13, -.125), (.13, -.105), (.0, -.06)], n)
    if q < 2: s.tube('2a2a2a', (0, -.07, 0), (0, 0, 0), .005, .005, 3); s.tube('b8402c', (0, -.62, 0), (0, -.8, 0), .012, .02, 4)
    return s


def bollard(q):
    s = Shape('bollard'); s.lathe('a5a29a', [(.19, 0), (.19, .36), (.17, .4), (0, .41)], [16, 10, 6][q], SATIN); return s


def tray(q):
    """a round basket of bamboo with fresh ginseng or dates in the middle of a stand"""
    s = Shape('tray'); n = [20, 12, 8][q]; s.lathe(['8a6236', 'b98a58', 'a87a48', 'c99a60', '8a6236'] if q == 0 else 'b08250', [(.25, 0), (.27, .05), (.285, .1), (.3, .13), (.28, .135)] if q == 0 else [(.25, 0), (.3, .13), (.28, .13)], n); heap(s, .28, .1, .1, n, [5, 3, 2][q], 5)
    if q < 2: label(s, .05, .23, .04, 0, .22)
    return s


def cart(q):
    """the blue hand cart of the porters"""
    s = Shape('cart'); c = '2a5fa8'; t = lambda a, b, r=.014: s.tube(c, a, b, r, r, 6 if q == 0 else 4, SATIN)
    s.box('35383a', 0, .16, .12, .5, .02, .32, None, SATIN); t((-.24, .16, 0), (-.24, 1.25, -.12)); t((.24, .16, 0), (.24, 1.25, -.12)); t((-.24, 1.25, -.12), (.24, 1.25, -.12)); 
    for y in (.45, .75, 1.05): t((-.24, y, -.12 * y / 1.25), (.24, y, -.12 * y / 1.25), .01)
    for x in (-.29, .29): o = Shape('w'); o.lathe('1b1b1b', [(.05, -.03), (.13, -.03), (.13, .03), (.05, .03)], [14, 8, 6][q]); o.lathe('b8bcc0', [(.055, .03), (0, .034)], 8); s.add(o, x, .13, -.06, 0, 1, 0, -math.pi / 2)
    return s


def wire(q):
    s = Shape('wire'); s.shade = False; s.tube('1c1c1c', (0, 0, 0), (1, 0, 0), .009, .009, 3); return s


def tile(q, r, name):
    s = Shape(name); s.shade = False; s.poly([(0, 0, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)], 'ffffff', [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])]); return s


def glass(q):
    """the same timber front with aluminium and glass doors: clinics, makers of brewing machines, offices"""
    s = Shape('glass'); frame(s, q, False); x0, x1 = -B / 2 + .18, B / 2 - .08; z = .08
    u = R['inside']; s.poly([(x0, .05, z), (x1, .05, z), (x1, 2.5, z), (x0, 2.5, z)], 'e8ecea', [(u[0] + (u[2] - u[0]) * .12, u[1]), (u[0] + (u[2] - u[0]) * .88, u[1]), (u[0] + (u[2] - u[0]) * .88, u[3]), (u[0] + (u[2] - u[0]) * .12, u[3])], INSIDE)
    if q == 2: return s
    Z = DEEP - .22; W = x1 - x0; s.box('ffffff', 0, 2.44, .3, 2.2, .04, .08, None, LAMP)
    for i in range(5): s.box('70777a', x0 + W * i / 4, .05, Z, .05, 2.45, .05, None, SATIN, skip='bt')
    for i in range(4):
        x = x0 + W * (i + .5) / 4; w = W / 8 - .025; g = lambda a, b, y0, y1, c, d=0: s.poly([(x + a, y0, Z + d), (x + b, y0, Z + d), (x + b, y1, Z + d), (x + a, y1, Z + d)], c, None, GLOSS)
        if i == 1: continue                                                              # one door stands open
        s.box('70777a', x, .05, Z, W / 4, .1, .04, None, SATIN, skip='bew'); s.box('70777a', x, 2.42, Z, W / 4, .08, .04, None, SATIN, skip='tew'); s.box('70777a', x, 1.95, Z, W / 4, .05, .04, None, SATIN, skip='ew')
        g(-w, w, 2.0, 2.42, '6a7472')                                                     # dark glass, the sky and the other side of the street faintly in it
        for k, (y0, y1, c) in enumerate(((.15, .55, '33383a'), (.55, 1.0, '40474a'), (1.0, 1.5, '565f62'), (1.5, 1.95, '69736f'))): g(-w, w, y0, y1, c)
        g(-w, w, 1.16, 1.2, 'dfe5e4', .004); g(-w, w, 1.36, 1.4, 'dfe5e4', .004)
        if i == 2: s.box('c9ced0', x - w + .06, .95, Z + .04, .025, .5, .03, None, SATIN)
    return s


def plant(q):
    """a young tree in a big red tub, as they stand along the kerb"""
    s = Shape('plant'); n = [16, 10, 6][q]; s.lathe(['5e2320', '6a2824', '74302a', '7d3a32', '3a2c20'], [(.19, 0), (.24, .3), (.25, .42), (.28, .5), (.22, .46)], n, SATIN); s.lathe('3a2c20', [(.24, .45), (0, .47)], n); r = random.Random(9)
    for i in range(3 if q < 2 else 1): a = i * 2.1; s.path('6b5138', [(0, .45, 0), (.05 * math.cos(a), .9, .05 * math.sin(a)), (.18 * math.cos(a), 1.35, .18 * math.sin(a))], .018, 5 if q == 0 else 3)
    m = [230, 90, 26][q]; k = [.085, .14, .27][q]
    for i in range(m):
        a, b = r.uniform(0, 2 * math.pi), math.acos(r.uniform(-.75, 1)); d = r.uniform(.55, 1) ** .6; c = Vector((.42 * d * math.sin(b) * math.cos(a), 1.25 + .5 * d * math.cos(b) + .05 * math.sin(a * 3), .42 * d * math.sin(b) * math.sin(a))); u = Vector((r.uniform(-1, 1), r.uniform(-.5, .5), r.uniform(-1, 1))).normalized(); v = u.cross(Vector((math.sin(b) * math.cos(a), .6, math.sin(b) * math.sin(a)))).normalized()
        P = [c - u * k, c - v * k * .5, c + u * k, c + v * k * .5]; col = '%02x%02x%02x' % tuple(int(t * (.6 + .5 * d + r.uniform(-.1, .1))) for t in (62, 98, 48)); s.poly(P, col); s.poly(P[::-1], col)
    return s


HERB = {'gate': gate, 'shop': front, 'shut': lambda q: front(q, True), 'awning': awning, 'sack': sack, 'crate': crate, 'tray': tray, 'stand': stand, 'shelf': shelf, 'boxes': boxes, 'antlers': antlers, 'jar': jar, 'pot': pot, 'tarp': tarp, 'lamp': lamp, 'lantern': lantern, 'bollard': bollard, 'cart': cart, 'wire': wire, 'glass': glass, 'plant': plant}



# ---- Gyeongdong Market: entrances 4 and 5 on Gosanja-ro, the canopies over the pavements, signs that hang into the lanes
guv = uv
G = {k: guv(v) for k, v in GATES.items()}; GWHITE = (984 / SHEET, 16 / SHEET)


def portal(q):
    """the timber front of an entrance: a gable with a curved edge, raised letters, a number in a white disc, white lattice in the corners"""
    s = Shape('portal'); W = 4.55; m = [16, 10, 4][q]; T = .34
    top = lambda x: 7.15 + 1.75 * (1 - abs(x) / W) ** 1.35; low = lambda x: 5.0 - .75 * (abs(x) / W) ** 2.4
    for i in range(m):
        a, b = -W + 2 * W * i / m, -W + 2 * W * (i + 1) / m; r = G['clad']; k = lambda x, y: (r[0] + (r[2] - r[0]) * ((x + W) / 2.3 % 1.0001), r[1] + (r[3] - r[1]) * min(1, (y - 4.2) / 4.8)); u0 = k(a, 0)[0]; u1 = u0 + (r[2] - r[0]) * (b - a) / 2.3
        if u1 > r[2]: u0, u1 = r[0], r[0] + (r[2] - r[0]) * (b - a) / 2.3
        P = [(a, low(a)), (b, low(b)), (b, top(b)), (a, top(a))]; U = [(u, k(0, y)[1]) for (_, y), u in zip(P, (u0, u1, u1, u0))]
        s.poly([(x, y, T / 2) for x, y in P], 'ffffff', U); s.poly([(x, y, -T / 2) for x, y in P][::-1], 'c0c0c0', U[::-1])
        s.poly([(b, low(b), T / 2), (a, low(a), T / 2), (a, low(a), -T / 2), (b, low(b), -T / 2)], '5a2b20')
        for y0, y1, z, c in ((-.02, .14, .30, 'b9bcbd'), (.14, .2, .36, 'dfe1e0')):                           # the grey metal edge of the roof
            t = lambda x, d: top(x) + d; s.poly([(a, t(a, y0), z), (b, t(b, y0), z), (b, t(b, y1), z), (a, t(a, y1), z)], c, None, SATIN); s.poly([(b, t(b, y0), -z), (a, t(a, y0), -z), (a, t(a, y1), -z), (b, t(b, y1), -z)], c, None, SATIN); s.poly([(a, t(a, y1), z), (b, t(b, y1), z), (b, t(b, y1), -z), (a, t(a, y1), -z)], '8f9496', None, SATIN); s.poly([(b, t(b, y0), z), (a, t(a, y0), z), (a, t(a, y0), -z), (b, t(b, y0), -z)], '6f7476')
    for x in (-W, W): s.box('8a4634', x + (.02 if x > 0 else -.02), low(W), 0, .06, top(W) - low(W), T)
    for x in (-W + .25, W - .25):                                                                         # four slim dark posts on each side
        for dx, dz in ((-.16, .12), (.16, .12), (-.16, -.12), (.16, -.12)) if q < 2 else ((0, 0),): s.tube('2f3234', (x + dx, 0, dz), (x + dx, 4.6, dz), .06 if q < 2 else .2, None, 8 if q == 0 else 5, SATIN)
        if q < 2: s.box('55595b', x, 0, 0, .62, .1, .5); [s.box('2f3234', x, y, 0, .44, .06, .34, None, SATIN) for y in (1.5, 3.0, 4.3)]
    if q < 2:
        F = FONT('DoHyeon-Regular.ttf'); s.text('경동시장', F, 1.5, 'dfe0da', .12 if q == 0 else .03, 0, 5.72, T / 2, LIT | SATIN, 'a3a5a0', res=2 if q == 0 else 1, fit=4.2, bevel=.0, space=1.05); s.text('어서오십시오', FONT('SongMyung-Regular.ttf'), .5, 'd9c58a', .03, 0, 6.72, T / 2, LIT, res=1, fit=2.3)
        o = Shape('d'); o.lathe('f0efea', [(.42, -.03), (.42, .05), (.36, .07), (0, .07)], 24 if q == 0 else 12); s.add(o, 0, 7.72, T / 2, 0, 1, math.pi / 2)
        # white lattice in both corners
        c = .16; cells = ['1111011', '1010110', '1101101', '0101010', '0110110', '0010100', '0011100', '0001000', '0011000']
        for f in (-1, 1):
            for j, row in enumerate(cells):
                for i, v in enumerate(row):
                    if v == '1': x, y = f * (W - .16 - i * c), 7.0 - j * c; s.box('f2f1ec', x, y - .02, T / 2 + .02, c if i < 6 and row[i + 1] == '1' else .05, .045, .05); s.box('f2f1ec', x, y - .02, T / 2 + .02, .045, c if j < 8 and cells[j + 1][i] == '1' else .05, .05)
        if q == 0:                                                                                                   # clouds
            for f in (-1, 1):
                for dx, dy, r in ((0, 0, .11), (.2, .06, .13), (.42, .0, .1), (.6, .05, .07)): s.path('e4e2da', [(f * (1.75 + dx + r * k / 12 * math.cos(k * .62)), 6.98 + dy + r * k / 12 * math.sin(k * .62), T / 2 + .03) for k in range(4, 15)], .016, 5)
                s.path('e4e2da', [(f * (1.6 + k * .09), 6.86 + .015 * math.sin(k * 1.4), T / 2 + .03) for k in range(10)], .014, 4)
    return s


def cube(q):
    """the blue number box on its dark post with four coloured rings, beside every entrance"""
    s = Shape('cube'); s.tube('34383a', (0, 0, 0), (0, 6.2, 0), .11, .11, [14, 8, 5][q], SATIN); s.box('2368b8', 0, 4.75, 0, .74, .8, .74, None, SATIN); s.box('c43038', 0, 5.55, 0, .75, .2, .75, None, SATIN); s.box('2368b8', 0, 5.75, 0, .4, .3, .4, None, SATIN)
    for y, c in ((4.35, 'c43038'), (4.08, 'e0962c'), (3.8, '3ba58a'), (3.52, '2a78c8')): s.box(c, 0, y, 0, .46, .12, .46, None, SATIN)
    return s


def number(n, q):
    """the number of an entrance: in the white disc of the gable and on the four sides of the blue box"""
    s = Shape('no%d' % n); s.shade = False
    if q > 1: return s
    s.text(str(n), FONT('NotoSerifKR-Black.ttf'), 1.25, 'a03240', .03, 0, 7.72, .24, 0, res=1)
    for k in range(4): a = k * math.pi / 2; s.text(str(n), FONT('NotoSansKR-Black.ttf'), 1.25, 'ffffff', .012, -5.15 + .37 * math.sin(a), 5.14, .5 + .37 * math.cos(a), LIT, res=1, ry=a)
    return s


PORCH, BLUE_ = 4.0, 3.0
def porch(q):
    """4 m of the canopy on Gosanja-ro: white posts, a timber fascia, an orange beam, white arms that carry milky sheets"""
    s = Shape('porch'); W = PORCH; n = [12, 8, 5][q]; s.tube('e9eae6', (-W / 2, 0, 1.6), (-W / 2, 3.9, 1.6), .1, .1, n, SATIN); s.box('8f9496', -W / 2, 0, 1.6, .3, .06, .3)
    s.box('ffffff', 0, 3.0, 1.66, W, .72, .1, G['pine']); s.box('d5552a', 0, 3.76, 1.6, W, .4, .3, None, SATIN); s.poly([(W / 2, 3.02, 0), (-W / 2, 3.02, 0), (-W / 2, 3.02, 1.6), (W / 2, 3.02, 1.6)][::-1] if 0 else [(-W / 2, 3.72, 0), (W / 2, 3.72, 0), (W / 2, 3.72, 1.6), (-W / 2, 3.72, 1.6)], 'b9b4a8')
    m = 2 if q < 2 else 1; Y = lambda z: 4.36 + .5 * (z / 4.4) ** 1.2
    s.sheet('ffffff', lambda u, v: Vector(((u - .5) * W, Y(4.4 * v), 4.4 * v)), 2 if q == 0 else 1, 2, SKY, G['glass']); s.sheet('9aa0a2', lambda u, v: Vector(((u - .5) * W, Y(4.4 - 4.4 * v) + .02, 4.4 - 4.4 * v)), 1, 1, 0, G['glass'])
    s.box('e9eae6', 0, Y(4.4) - .1, 4.42, W, .16, .05, None, SATIN)
    if q < 2:
        for i in range(2):                                                                                         # arms, high at the beam, thin at the tip
            x = -W / 2 + W / 4 + i * W / 2
            for f in (1, -1): P = [(x + .03 * f, 4.12, 1.6), (x + .03 * f, Y(2.6) - .12, 2.6), (x + .03 * f, Y(4.3) - .1, 4.3), (x + .03 * f, Y(4.3), 4.3), (x + .03 * f, Y(1.6), 1.6)]; s.poly(P[::-1] if f > 0 else P, 'f0f0ec', None, SATIN)
            s.poly([(x - .03, 4.12, 1.6), (x + .03, 4.12, 1.6), (x + .03, Y(2.6) - .12, 2.6), (x - .03, Y(2.6) - .12, 2.6)], 'c9cac6'); s.poly([(x - .03, Y(2.6) - .12, 2.6), (x + .03, Y(2.6) - .12, 2.6), (x + .03, Y(4.3) - .1, 4.3), (x - .03, Y(4.3) - .1, 4.3)], 'c9cac6'); s.box('e9eae6', x, 4.12, .8, .08, .14, 1.6)
        for z in (.6, 2.3, 3.4): s.box('e4e5e1', 0, Y(z) - .06, z, W, .05, .05)
        for i in range(2): s.box('fff6e0', -1 + 2 * i, 3.66, .9, 1.2, .05, .1, None, LAMP)
    return s


def blue(q):
    """3 m of the canopy on Gyeongdongsijang-ro: blue steel ribs with round holes under a bent milky roof, over a dark board for the names"""
    s = Shape('blue'); W, D = BLUE_, 3.7; c = '1f4f86'; Y = lambda z: 3.75 + 1.05 * math.sin(min(1, z / D) * 1.75) - .0 * z; m = [8, 5, 2][q]
    s.sheet('ffffff', lambda u, v: Vector(((u - .5) * W, Y(D * v), D * v)), 1, m, SKY, G['glass']); s.sheet('8e9698', lambda u, v: Vector(((u - .5) * W, Y(D - D * v) + .03, D - D * v)), 1, m, 0, G['glass'])
    s.box('ffffff', 0, 2.95, .5, W, .72, .12, G['board']); s.box('2a1c14', 0, 3.67, .28, W, .05, .56); s.box(c, 0, Y(D) - .13, D, W, .13, .05, None, SATIN); s.tube(c, (-W / 2, Y(2.9) - .16, 2.9), (W / 2, Y(2.9) - .16, 2.9), .07, .07, 6 if q == 0 else 4, SATIN)
    if q < 2:
        for x in (-W / 2 + .75, W / 2 - .75):
            for i in range(m):
                a, b = D * i / m, D * (i + 1) / m; h = lambda z: .26 - .16 * abs(z / D * 2 - 1.0)
                for f in (1, -1): P = [(x + .03 * f, Y(a) - .03 - h(a), a), (x + .03 * f, Y(b) - .03 - h(b), b), (x + .03 * f, Y(b) - .03, b), (x + .03 * f, Y(a) - .03, a)]; s.poly(P[::-1] if f > 0 else P, c, None, SATIN)
                s.poly([(x - .03, Y(a) - .03 - h(a), a), (x + .03, Y(a) - .03 - h(a), a), (x + .03, Y(b) - .03 - h(b), b), (x - .03, Y(b) - .03 - h(b), b)], '1a3f6c', None, SATIN)
                if q == 0 and 0 < i < m - 1:
                    z = (a + b) / 2; y = Y(z) - .03 - h(z) / 2; r = h(z) * .27
                    for f in (1, -1): s.poly([(x + .032 * f, y + r * math.sin(t), z - f * r * math.cos(t)) for t in [k * math.pi / 4 for k in range(8)]], 'c3cdd2')
        for z in (.55, 1.3, 2.1, 3.3): s.box(c, 0, Y(z) - .08, z, W, .05, .05, None, SATIN)
        s.box('fff6e0', 0, 2.88, .75, 1.4, .05, .1, None, LAMP)
    return s


def bpost(q):
    s = Shape('bpost'); s.tube('1f4f86', (0, 0, 2.9), (0, 4.55, 2.9), .085, .085, [12, 8, 5][q], SATIN); s.box('6f7476', 0, 0, 2.9, .28, .05, .28); s.tube('1f4f86', (0, 3.8, 2.9), (0, 4.45, 2.35), .035, .035, 5, SATIN) if q < 2 else None; return s


def cloth(q):
    """a plain cloth awning of the greengrocers, 2.96 m wide, with one pale band and a deep front"""
    s = Shape('cloth'); W, D = 2.96, 2.0; m = [6, 3, 1][q]; f = lambda u, v: Vector(((u - .5) * W, -.95 * v - .05 * math.sin(v * math.pi) - .02 * math.sin(u * math.pi) * math.sin(v * math.pi), .1 + D * v)); n = [4, 2, 1][q]
    s.sheet('ffffff', lambda u, v: f(u, 1 - v), n, m, TINT); s.sheet((.45, .45, .45), lambda u, v: f(u, v) - Vector((0, .01, 0)), n, m, TINT)
    s.sheet('ffffff', lambda u, v: f(u, 1) + Vector((0, -.34 + .34 * v, .02 * (1 - v))), n, 1, TINT); s.sheet((.6, .6, .6), lambda u, v: f(1 - u, 1) + Vector((0, -.34 + .34 * v, -.01)), n, 1, TINT)
    if q < 2: s.sheet('e6e2d4', lambda u, v: f(u, .86 - .07 * v) + Vector((0, .008, .004)), n, 1); s.tube('c9ccce', tuple(f(0, 1)), tuple(f(1, 1)), .025, .025, 6, SATIN); [s.tube('c9ccce', (x, -.35, .1), tuple(f(x / W + .5, .96)), .018, .018, 4, SATIN) for x in (-1.2, 1.2)]
    return s


def parasol(q):
    s = Shape('parasol'); n = 8; s.tube('d5d7d8', (0, 0, 0), (0, 2.75, 0), .022, .022, 6, SATIN); s.lathe('6f7476', [(.24, 0), (.24, .1), (.06, .14)], 12 if q == 0 else 6); s.lathe('8e8e8e', [(1.18, 2.02), (1.2, 2.2), (.65, 2.5), (0, 2.72)], n, TINT)
    P = [(1.17, 2.19), (.64, 2.48), (.02, 2.68)]
    for k in range(2):
        for i in range(n): a, b = -2 * math.pi * i / n, -2 * math.pi * (i + 1) / n; r0, y0 = P[k]; r1, y1 = P[k + 1]; s.poly([(r0 * math.cos(b), y0, r0 * math.sin(b)), (r0 * math.cos(a), y0, r0 * math.sin(a)), (r1 * math.cos(a), y1, r1 * math.sin(a)), (r1 * math.cos(b), y1, r1 * math.sin(b))], '5a5a5a', None, TINT)
    return s


HANG = [('농산', '1f8f86', 8), ('건어물', '1f8f86', 8), ('청과', 'e8b820', 0), ('과일', 'e8b820', 0), ('축산', '1f8f86', 8), ('나물', '1f8f86', 8)]
def hang(i, q):
    """a lit sign on an arm over the lane: an octagon in an aluminium frame, or an apple with its leaf"""
    t, c, sides = HANG[i]; s = Shape('hang%d' % i); T = .1; s.tube('b8bcc0', (0, .62, .3), (0, .62, .9), .018, .018, 6 if q == 0 else 4, SATIN); [s.tube('b8bcc0', (0, 2.3, z), (0, .3, z), .009, .009, 4) for z in (.4, .8)]; Z = .6
    if sides: O = [(math.cos(math.pi / 8 + k * math.pi / 4) * .36, math.sin(math.pi / 8 + k * math.pi / 4) * .36) for k in range(8)]
    else:
        m = 18 if q == 0 else 10; O = [(.37 * math.cos(a) * (1 - .10 * math.sin(a) * (math.sin(a) < 0) * -1), .33 * math.sin(a) - (.09 * math.exp(-((a - math.pi / 2) / .3) ** 2)) + .05 * math.exp(-((a - 1.5 * math.pi) / .25) ** 2)) for a in [2 * math.pi * k / m for k in range(m)]]
    n = len(O)
    for f in (1, -1):
        def F(k, r, d): x, y = O[k % n]; return (f * (T + d), y * r, Z - f * x * r)
        for r0, r1, d, col, kind in ((0, .84, .012, 'f6f2e4' if sides else c, LAMP), (.84, 1.0, .02, 'c4c9cc' if sides else 'f4f1e4', SATIN if sides else LAMP)):
            for k in range(n): s.poly([F(k, r0, d), F(k, r1, d), F(k + 1, r1, d), F(k + 1, r0, d)][:: 1] if r0 else [(f * (T + d), 0, Z), F(k, r1, d), F(k + 1, r1, d)], col, None, kind)
        if q < 2: s.text(t, FONT('DoHyeon-Regular.ttf'), .5, c if sides else '6a2412', .01, f * (T + .02), 0, Z, LIT, res=1, fit=.5 if sides else .46, ry=f * math.pi / 2)
    for k in range(n): (x0, y0), (x1, y1) = O[k], O[(k + 1) % n]; s.poly([(T, y0, Z - x0), (-T, y0, Z - x0), (-T, y1, Z - x1), (T, y1, Z - x1)], '9aa0a4' if sides else 'd8a818', None, SATIN)
    if not sides: o = Shape('l'); o.sheet('3f9a4d', lambda u, v: Vector((0, .3 + .12 * v + .05 * math.sin(u * 3), Z + .02 + .26 * u - .05 * v)), 3, 1, LAMP, None, True); s.add(o); s.tube('5a3a20', (0, .24, Z), (0, .36, Z - .03), .015, .012, 5)
    return s


NAMES = ['청과', '채소', '과일', '나물', '농산물', '건어물', '잡곡', '버섯', '마늘 고추', '산나물', '건고추', '도라지 더덕', '밤 대추', '견과', '수산', '정육']
def name(i, q):
    """a word of raised letters in the colour of the instance; far away a plain bar"""
    s = Shape('name%d' % i); s.shade = False; w = .3 * len(NAMES[i].replace(' ', ''))
    if q > 1: s.poly([(-w, -.12, .02), (w, -.12, .02), (w, .12, .02), (-w, .12, .02)], (.55, .55, .55), None, LIT | TINT); return s
    s.text(NAMES[i], FONT(['BlackHanSans-Regular.ttf', 'DoHyeon-Regular.ttf', 'NotoSansKR-Black.ttf', 'NotoSerifKR-Black.ttf'][i % 4]), .62, 'ffffff', .04, 0, 0, 0, LIT | TINT, (.42, .42, .42), res=1, fit=2.4, space=1.06); return s


# ---- the shops of the covered lanes, built from parts: 3.6 m wide, z 0 is the front plane, the wall of the house lies up to 2.4 m behind it
LANE = 3.6
def bay(q):
    """walls between the shops, sill, and the name board in the colour of the lane in an aluminium frame"""
    s = Shape('bay'); W = LANE; D = 2.3
    for f in (-1, 1): s.box('a8a294', f * (W / 2 - .05), 0, -D / 2, .1, 2.62, D, G['steel'], skip='tbn'); s.box('6f7476', f * (W / 2 - .05), 0, .02, .1, 2.62, .05, None, SATIN, skip='tbn')
    s.box('8d8a82', 0, 0, -.35, W - .2, .06, .7, None, skip='bnew'); s.box('55534e', 0, 2.55, -.35, W - .1, .1, .75, None, skip='nt')
    s.box('ffffff', 0, 2.64, .03, W - .02, .8, .1, G['glow'], TINT | LIT, skip='ntb'); z = .09
    for y in (2.62, 3.42): s.box('b9bec0', 0, y, z, W, .04, .05, None, SATIN)
    if q < 2: [s.box('b9bec0', x, 2.64, z, .035, .8, .05, None, SATIN, skip='tb') for x in (-W / 2 + .02, W / 2 - .02)]
    s.poly([(-W / 2, 3.46, .1), (W / 2, 3.46, .1), (W / 2, 3.46, -.1), (-W / 2, 3.46, -.1)], '6b6a64')
    for f in (-1, 1): s.box('a8a294', f * (W / 2 - .03), 2.62, -D / 2, .05, 2.75, D, G['louvre'], skip='tbns')            # tin sheets on the open end of a row
    return s


def louv(q, milky=False):
    """grey slats above the name boards, up to the roof of the lane, on steel posts"""
    s = Shape('louv'); W = LANE; kind = TINT | (SKY if milky else 0)
    for i in range(2 if q < 2 else 1):
        u = G['glass' if milky else 'louvre']; n = 2 if q < 2 else 1; x = -W / 2 + W / n * (i + .5); s.box('ffffff', x, 3.46, -.04, W / n - .06, 1.95, .05, u, kind, skip='nbt' + ('ew' if q else ''))
    if q < 2: [s.box('8b8f90', x, 3.46, 0, .07, 1.95, .09, None, SATIN, skip='tbn') for x in (-W / 2 + .03, 0)]
    s.box('8b8f90', 0, 5.38, -.02, W, .07, .12, None, SATIN); s.poly([(-W / 2, 5.4, .02), (W / 2, 5.4, .02), (W / 2, 5.4, -2.3), (-W / 2, 5.4, -2.3)], '77756e'); return s


def inside(k, q):
    """what is seen of the shop: shelves, cartons, bags on strings; an open front"""
    s = Shape('in%d' % k); u = G['store']; a = [0, .34][k]; w = u[2] - u[0]; m = LANE / 2 - .1; z = -.14; r = (u[0] + w * a, u[1], u[0] + w * (a + .66), u[3])
    s.poly([(-m, .06, z), (m, .06, z), (m, 2.56, z), (-m, 2.56, z)], 'ffffff', [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], INSIDE)
    if q < 2:
        if k: f = G['fridge']; s.box('c9cfd2', 1.12, .06, -.06, 1.1, 1.9, .16, None, SATIN, skip='nbs'); s.poly([(.57, .06, .022), (1.67, .06, .022), (1.67, 1.96, .022), (.57, 1.96, .022)], 'ffffff', [(f[0], f[1]), (f[2], f[1]), (f[2], f[3]), (f[0], f[3])], INSIDE | GLOSS)
        else: carton(s, 1.35, .06, -.02, 3, .52, .26); carton(s, -1.4, .06, -.02, 2, .5, .26)
    return s


def carton(s, x, y, z, n, w=.46, d=.34, seed=1, k='carton', h=.3):
    r = random.Random(seed + n)
    for i in range(n): o = Shape('c'); o.box(['b39166', 'a98a62', 'b99a70'][(seed + i) % 3] if k == 'carton' else 'ffffff', 0, 0, 0, w, h - .01, d, None, skip='bs', top='bb9b70' if k == 'carton' else 'f2f3f2'); u = G[k]; o.poly([(-w / 2, 0, d / 2), (w / 2, 0, d / 2), (w / 2, h - .01, d / 2), (-w / 2, h - .01, d / 2)], 'ffffff', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]); s.add(o, x + r.uniform(-.02, .02), y + i * h, z, r.uniform(-.08, .08))
    if k == 'carton':
        for i in range(len(s.C)): pass


def roll(q):
    """the roller shutter of the lane"""
    s = Shape('roll'); u = G['roller']; m = LANE / 2 - .1
    for f in (-1, 0): a, b = f * m, (f + 1) * m; s.poly([(a, .06, -.02), (b, .06, -.02), (b, 2.56, -.02), (a, 2.56, -.02)], 'ffffff', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])], SATIN)
    s.box('8f9496', 0, .06, 0, 2 * m, .07, .05, None, SATIN); s.box('8f9496', 0, .06, 0, .05, 2.5, .05, None, SATIN); return s


def jamb(q):
    """posts and lintel of a shop under the canopies of the road, 3 m wide"""
    s = Shape('jamb'); W = 3.0
    for f in (-1, 1): s.box('8d887c', f * (W / 2 - .06), 0, .25, .12, 2.56, .5, None, skip='tbn')
    s.box('ffffff', 0, 2.55, .25, W, .44, .5, G['steel'], skip='nt'); s.box('8d8a82', 0, 0, .25, W - .2, .06, .5, None, skip='nb'); return s


def bulbs(q):
    """bare lamps on a wire over the goods"""
    s = Shape('bulbs'); s.shade = False
    if q < 2: s.tube('1c1c1c', (-1.6, 2.5, 0), (1.6, 2.5, 0), .008, .008, 3)
    for x in (-1.2, -.4, .4, 1.2):
        if q < 2: s.tube('1c1c1c', (x, 2.24, 0), (x, 2.5, 0), .006, .006, 3); s.lathe('e4e4e0', [(.02, 2.26), (.028, 2.2)][::-1], 6, x=x)
        s.lathe('fff6e2', [(0, 2.06), (.034, 2.08), (.044, 2.13), (.026, 2.2)] if q < 2 else [(0, 2.05), (.05, 2.12), (0, 2.2)], [10, 6, 4][q], INSIDE, x=x)
    return s


def bench(q, rows=2):
    """steps of boards on plastic crates, 3.3 m wide, a cloth in front. The goods are set on it in rows"""
    s = Shape('bench%d' % rows); W = 3.3
    for k in range(rows):
        y, z = .66 - k * .15, .42 + k * .4; s.box('ffffff', 0, y - .03, z, W, .03, .42, G['pine'], skip='n'); s.box('ffffff', 0, y - .19 if k < rows - 1 else .3, z + .19, W, .16 if k < rows - 1 else y - .33, .02, G['pine'], skip='nt')
    z = .42 + (rows - 1) * .4; y = .66 - (rows - 1) * .15; n = [7, 7, 1][q]
    for i in range(n): w = W / n; x = -W / 2 + w * (i + .5); s.box(['2f63a8', '2f63a8', '4f8f5a', '2f63a8', 'c9a42c', '4f8f5a', '2f63a8'][i], x, .0, z + .02, w - .03, .31, .34, G['tub'], SATIN, skip='nt' + ('ew' if q else ''))
    s.poly([(W / 2, 0, .22), (W / 2, 0, z + .18), (W / 2, y - .03, z + .18), (W / 2, .63, .22)][::-1], '5a4a38'); s.poly([(-W / 2, 0, .22), (-W / 2, 0, z + .18), (-W / 2, y - .03, z + .18), (-W / 2, .63, .22)], '5a4a38'); return s


def tubs(q):
    """three round plastic baskets in a row, heaped, with a card; the colour of the instance is that of the baskets"""
    s = Shape('tubs'); n = [16, 10, 6][q]
    for i in range(3):
        o = Shape('b'); o.lathe('ffffff', [(.115, 0), (.155, .085), (.17, .09), (.165, .1), (.15, .09)] if q == 0 else [(.115, 0), (.168, .095)], n, TINT | SATIN); heap(o, .155, .075, [.105, .09, .115][i], n, [5, 3, 1][q], 3 + i); s.add(o, -.355 + i * .355, 0, 0, i * 1.3)
    if q < 2: label(s, -.17, .12, -.15, .1, .24, -.15)
    return s


def bins(q):
    """two plastic crates side by side, full"""
    s = Shape('bins'); W, D = .52, .37; c = herb(0); n = [9, 5, 2][q]
    for i in range(2):
        o = Shape('b'); o.box('ffffff', 0, 0, 0, W, .15, D, G['tub'], TINT | SATIN, skip='tb' + ('n' if q else ''))
        def f(u, v): x, z = (u - .5) * (W - .02), (.5 - v) * (D - .02); e = min(1, 5 * min(u, 1 - u)) * min(1, 5 * min(v, 1 - v)); return Vector((x, .11 + e * (.075 + .035 * noise.noise(Vector((x * 12 + i, z * 12, 3))) + .02 * noise.noise(Vector((x * 34, z * 34, 3 + i)))), z))
        r = ((c[0] + 2) / SHEET, (c[3] - 40) / SHEET, (c[2] - 2) / SHEET, (c[1] + 14) / SHEET); r = r if not i else (r[2], r[3], r[0], r[1]); o.sheet('f4f4f4', f, n, max(1, n * 3 // 4), PICK, r); s.add(o, -.27 + i * .54, 0, 0)
    if q < 2: label(s, .0, .17, -.12, 0, .24, -.15)
    return s


def bagsack(q):
    """a white woven sack rolled open, heaped: dried chillies, garlic, beans"""
    s = Shape('psack'); n = [16, 10, 6][q]; wob = lambda a, y: 1 + .05 * math.sin(a * 2 * math.pi * 3 + y * 8) + .03 * math.sin(a * 2 * math.pi * 7 + 1)
    s.lathe(['c9c7bd', 'dcdad0', 'e4e2d8', 'efede4', 'd9d7cc'] if q == 0 else 'dcdad0', [(.2, 0), (.27, .05), (.28, .26), (.25, .4), (.29, .43), (.25, .46)] if q == 0 else [(.2, 0), (.28, .2), (.27, .45)], n, 0, wob=wob); heap(s, .25, .43, .15, n, [5, 3, 1][q], 8)
    if q < 2: label(s, .02, .6, .08, 0, .26)
    return s


def nets(q):
    """net sacks of onions, piled two and one"""
    s = Shape('nets'); u = G['net']; n = [12, 8, 5][q]
    def bag(o):
        P = [(.0, .0), (.17, .02), (.23, .13), (.21, .27), (.12, .36), (.03, .42)] if q < 2 else [(.0, .0), (.23, .14), (.03, .42)]
        o.lathe('ffffff', P, n, 0, lambda p: (u[0] + (u[2] - u[0]) * (.5 + .42 * p.x / .23), u[1] + (u[3] - u[1]) * min(.94, p.y / .43)))
    for x, y, z, t in ((-.24, 0, 0, .2), (.24, 0, .02, 1.1), (.0, .27, -.02, 2.2)): o = Shape('n'); bag(o); s.add(o, x, y, z, t if q < 2 else 0, 1, .1, .12 - x)
    return s


def stack(q):
    """cartons and foam boxes piled beside the shop"""
    s = Shape('stack'); carton(s, -.28, 0, 0, 4, .5, .36, 2); carton(s, .27, 0, .02, 2, .5, .36, 5); carton(s, .27, .6, .0, 2, .5, .34, 6, 'foam', .27); return s


def tank(q):
    """blue tubs with lids and a red stool"""
    s = Shape('tank'); n = [16, 10, 6][q]
    for x, z, h, c in ((-.2, 0, .62, '2458a0'), (.24, .05, .5, '2458a0')): s.lathe([c, c, c, 'c9352c' if x > 0 else c, c][:4], [(.17, 0), (.205, h * .9), (.225, h * .9), (.225, h), (0, h + .02)], n, SATIN, x=x, z=z)
    return s


def scale(q):
    """a green dial scale on a crate"""
    s = Shape('scale'); s.box('3f8f6a', 0, 0, 0, .24, .24, .2, None, SATIN); u = G['scale']; s.poly([(-.12, 0, .102), (.12, 0, .102), (.12, .25, .102), (-.12, .25, .102)], 'ffffff', [(u[0], u[1]), (u[2], u[1]), (u[2], u[3] + .012), (u[0], u[3] + .012)]); s.lathe('c9ced0', [(.03, .24), (.03, .28), (.17, .3), (.18, .33), (.15, .31), (0, .305)], [14, 8, 5][q], GLOSS); return s


def hung(q):
    """plastic bags of dried goods hung on a rail under the name board"""
    s = Shape('hung'); u = G['bagged']; s.tube('8f9496', (-1.0, 2.42, 0), (1.0, 2.42, 0), .01, .01, 4)
    for i in range(6 if q < 2 else 2): w = .3 if q < 2 else .95; x = -.85 + i * (.34 if q < 2 else 1.2); c = ['e8c49a', 'c98a5a', 'ffffff', 'd8b46a', 'c25a44', 'e2d2b0'][i]; o = Shape('h'); o.sheet(c, lambda a, b: Vector(((a - .5) * w, b * .36, .05 * math.sin(a * math.pi) * math.sin(b * math.pi))), 3 if q == 0 else 1, 2 if q == 0 else 1, GLOSS, u); s.add(o, x, 2.05 - (i % 2) * .05, .0)
    return s


def doors(q):
    """a shop behind aluminium sliding doors, white and bright inside, the middle two pushed open"""
    s = Shape('in2'); m = LANE / 2 - .1; z = -.15
    u = G['store']; w = u[2] - u[0]; p = lambda t: u[0] + w * t; s.poly([(-m, .06, z), (m, .06, z), (m, 2.56, z), (-m, 2.56, z)], 'ffffff', [(p(.02), u[1]), (p(.68), u[1]), (p(.68), u[3]), (p(.02), u[3])], INSIDE); s.poly([(-m, .062, z), (m, .062, z), (m, .062, 0), (-m, .062, 0)][::-1], '8d8a80', None, INSIDE)
    for x in (-m, m): s.poly([(x, .06, z), (x, .06, 0), (x, 2.56, 0), (x, 2.56, z)][::1 if x < 0 else -1], 'cfd5d2', None, INSIDE)
    if q == 2: return s
    s.box('f2f5f4', 1.15, .06, z + .06, .8, 1.75, .1, None, INSIDE, skip='bn'); s.box('6f96a6', 1.15, .3, z + .112, .68, 1.38, .02, None, INSIDE | GLOSS, skip='bn')     # a tall fridge
    s.box('ffffff', 0, 2.44, .02, 2.4, .04, .1, None, LAMP)
    for x in (-m + .03, -m + .78, m - .78, m - .03): s.box('b6bcbe', x, .06, 0, .05, 2.5, .05, None, SATIN, skip='bt')
    for a in (-m + .405, m - .405):
        for y, h in ((.06, .5), (1.02, .05), (2.48, .08)): s.box('c3c9ca' if h > .4 else 'b6bcbe', a, y, 0, .7, h, .035, None, SATIN)
        s.poly([(a - .35, .56, 0), (a + .35, .56, 0), (a + .35, 1.02, 0), (a - .35, 1.02, 0)], '9fb2b4', None, INSIDE | GLOSS); s.poly([(a - .35, 1.07, 0), (a + .35, 1.07, 0), (a + .35, 2.48, 0), (a - .35, 2.48, 0)], 'aebfbf', None, INSIDE | GLOSS)
    s.box('f0e6b8', -m + .42, 1.3,   .022, .26, .36, .004); s.box('b3332c', -m + .42, 1.56,   .026, .22, .05, .004); return s


def cave(q):
    """an open store with block walls, cartons and foam boxes piled to the ceiling, a jacket on a nail, one tube lamp"""
    s = Shape('in3'); m = LANE / 2 - .1; z = -.15
    s.poly([(-m, .06, z), (m, .06, z), (m, 2.56, z), (-m, 2.56, z)], '8f887b', None, INSIDE); s.poly([(-m, .062, z), (m, .062, z), (m, .062, 0), (-m, .062, 0)][::-1], '716c62', None, INSIDE)
    for x in (-m, m): s.poly([(x, .06, z), (x, .06, 0), (x, 2.56, 0), (x, 2.56, z)][::1 if x < 0 else -1], '857e72', None, INSIDE)
    if q == 2: carton(s, -.8, .06, z + .2, 5, .8, .4, 3); carton(s, .6, .06, z + .2, 4, .8, .4, 4, 'foam'); return s
    for y in (.45, .85, 1.25, 1.65, 2.05): s.box('6f695f', 0, y, z + .004, 2 * m, .012, .004, None, INSIDE, skip='nbt')
    for y in range(6):
        for i in range(9): s.box('6f695f', -1.6 + i * .4 + (y % 2) * .2, .06 + y * .4, z + .004, .012, .39, .004, None, INSIDE, skip='nbt')
    for x, n, k, sd in ((-1.45, 7, 'carton', 1), (-.98, 8, 'foam', 2), (-.5, 6, 'carton', 3), (-.03, 7, 'carton', 8), (.45, 5, 'foam', 5), (1.45, 8, 'carton', 6)): carton(s, x, .06, z + .19, n, .45, .3, sd, k, .3 if k == 'carton' else .27)
    s.sheet('2f4a78', lambda u, v: Vector((.98 + (u - .5) * (.3 + .14 * v), 1.95 - .72 * v, z + .05 + .06 * math.sin(u * math.pi))), 4 if q == 0 else 2, 2, SATIN); s.box('ffffff', -.2, 2.46, .05, 1.2, .04, .08, None, LAMP); return s


def tubes(q):
    """bare tube lamps under the name board"""
    s = Shape('tubes'); s.shade = False
    for x in (-.8, .75): s.box('c9cdcd', x, 2.52, .1, 1.1, .022, .05, None, SATIN); s.box('ffffff', x, 2.498, .1, 1.06, .022, .024, None, LAMP)
    return s


def mound(q):
    """a load of one crop heaped on a pallet, as high as the hip: garlic in summer, cabbage in autumn"""
    s = Shape('mound'); W, D, H = 1.75, 1.05, .78; c = herb(0); nx, nz = [(6, 5), (4, 3), (2, 2)][q]
    for x in (-.6, 0, .6): s.box('8a9a4a', x, 0, 0, .12, .1, D, None, SATIN)
    s.box('93a352', 0, .1, 0, W, .03, D, None, SATIN)
    def f(u, v): x, z = (u - .5) * 2, (.5 - v) * 2; e = max(abs(x), abs(z)); k = min(1, (1 - e) * 2.6) ** .7; n = noise.noise(Vector((x * 2.4, z * 1.7, 4))); g = noise.noise(Vector((x * 11, z * 8, 2))) if q == 0 else 0; return Vector((x * W / 2 * (1.0 - .16 * k) + .03 * g, .13 + k * (H + .16 * n + .05 * g), z * D / 2 * (1.0 - .16 * k)))
    for i in range(3):                                                                    # the picture of the crop lies on it in six pieces, so that a bulb keeps its size
        for j in range(2): s.sheet('f4f4f4', lambda u, v, i=i, j=j: f((i + u) / 3, (j + v) / 2), nx, nz, PICK, ((c[0] + 4) / SHEET, (c[3] - 6) / SHEET, (c[2] - 4) / SHEET, (c[1] + 6) / SHEET))
    return s


def rednets(q):
    """net sacks of onions and chillies, red, laid three deep and three high"""
    s = Shape('rednets'); u = G['net']; n = [10, 7, 4][q]
    for k in range(3):
        for i in range(3 - (k == 2)):
            o = Shape('n'); P = [(0, 0), (.15, .03), (.18, .2), (.17, .42), (.1, .52), (.02, .58)] if q < 2 else [(0, 0), (.18, .3), (.02, .58)]
            o.lathe(['ff7a62', 'f0604c', 'ff8a6a'][(i + k) % 3], P, n, 0, lambda p: (u[0] + (u[2] - u[0]) * (.5 + .42 * p.x / .19), u[1] + (u[3] - u[1]) * min(.94, p.y / .6))); s.add(o, -.4 + i * .36 + k * .1, .15 + k * .25, .3 - .02 * i, (i - 1) * .06, 1, -math.pi / 2 + .05)
    return s


def fruitbox(q):
    """open cartons of fruit, three high, the lid flaps up; the colour of the instance is that of the carton"""
    s = Shape('fruitbox'); W, D = .44, .33; n = [8, 5, 2][q]; c = herb(0); r = ((c[0] + 2) / SHEET, (c[3] - 40) / SHEET, (c[2] - 2) / SHEET, (c[1] + 14) / SHEET)
    for i, up in ((-1, 3), (0, 2), (1, 3)):
        o = Shape('b')
        for k in range(up): o.box('ffffff' if k % 2 else 'f2efe6', 0, k * .17, 0, W, .165, D, None, TINT | SATIN, skip='b' + ('n' if q else '')); o.box('b8322a' if i else '2f7a4a', 0, k * .17 + .05, D / 2 + .002, W * .62, .07, .003, None, SATIN, skip='nbt')
        y = up * .17 - .02; o.sheet('f4f4f4', lambda u, v: Vector(((u - .5) * (W - .03), y + min(1, 6 * min(u, 1 - u), 6 * min(v, 1 - v)) * (.07 + .02 * noise.noise(Vector((u * 9 + i, v * 7, 1)))), (.5 - v) * (D - .03))), n, max(1, n * 3 // 4), PICK, r)
        if q < 2: o.sheet('ffffff', lambda u, v: Vector(((u - .5) * W, y + .02 + .1 * v, -D / 2 - .05 * v)), 1, 1, TINT, None, True); o.sheet('ffffff', lambda u, v: Vector(((.5 - u) * W, y + .02 + .05 * v, D / 2 + .07 * v)), 1, 1, TINT, None, True)
        s.add(o, i * .47, 0, 0, i * .05)
    if q < 2: label(s, .0, .4, .02, 0, .26, -.15)
    return s


def table(q):
    """a plain table on steel legs with a cloth hanging down in front"""
    s = Shape('table'); W = 3.3; s.box('d9cfb8', 0, .66, .5, W, .035, .95, G['pine']); s.sheet('ffffff', lambda u, v: Vector(((u - .5) * W, .68 - .5 * v, .98 + .02 * math.sin(u * 40) * v)), [22, 8, 1][q], 1, TINT | SATIN)
    for x in (-1.6, 0, 1.6):
        for z in (.08, .92): s.box('8f979a', x, 0, z, .04, .66, .04, None, SATIN, skip='tb')
    carton(s, -.9, 0, .4, 1, .5, .4, 1); carton(s, .7, 0, .4, 1, .5, .4, 2, 'foam'); return s


def foams(q):
    """foam boxes of fish and greens on the ground, five and three high"""
    s = Shape('foams'); carton(s, -.27, 0, 0, 5, .5, .34, 4, 'foam', .25); carton(s, .26, 0, .03, 3, .5, .34, 7, 'foam', .25); return s


def stones(q, name='stones', cols=('93816f', '8a7868', '9c8974', '847466', '95816a'), joint='b9b0a0', far='917f6e'):
    """two metres of the lane floor laid with broken slabs, pale joints between them"""
    s = Shape(name); s.shade = False; s.poly([(0, 0, 2), (2, 0, 2), (2, 0, 0), (0, 0, 0)], joint if q < 2 else far, None, FLOOR)
    if q == 2: return s
    r = random.Random(12); P = [((i + r.uniform(.12, .88)) * .4, (j + r.uniform(.12, .88)) * .4) for i in range(5) for j in range(5)]; A = [(x + a, y + b) for x, y in P for a in (-2, 0, 2) for b in (-2, 0, 2)]      # the pattern goes on from tile to tile
    for i, (x, y) in enumerate(P):
        C = [(x - 1, y - 1), (x + 1, y - 1), (x + 1, y + 1), (x - 1, y + 1)]
        for a, b in A:
            dx, dy = a - x, b - y; l = math.hypot(dx, dy)
            if not 0 < l < 1.6: continue
            nx, ny = dx / l, dy / l; h = l / 2 - .011; out = []; f = lambda p: (p[0] - x) * nx + (p[1] - y) * ny - h
            for k in range(len(C)):
                p, e = C[k], C[(k + 1) % len(C)]; fp, fe = f(p), f(e)
                if fp <= 0: out.append(p)
                if fp * fe < 0: t = fp / (fp - fe); out.append((p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t))
            C = out
        for ox in (-2, 0, 2):
            for oy in (-2, 0, 2):                                                          # cut at the edge of the tile
                D = [(a + ox, b + oy) for a, b in C]
                for ax, lim, sg in ((0, 0, -1), (0, 2, 1), (1, 0, -1), (1, 2, 1)):
                    out = []
                    for k in range(len(D)):
                        p, e = D[k], D[(k + 1) % len(D)]; fp, fe = (p[ax] - lim) * sg, (e[ax] - lim) * sg
                        if fp <= 0: out.append(p)
                        if fp * fe < 0: t = fp / (fp - fe); out.append((p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t))
                    D = out
                    if not D: break
                if len(D) > 2: s.poly([(a, .003, b) for a, b in D[::-1]], cols[i % 5], None, FLOOR)
    return s


def slabs(q):
    """two metres of grey cement blocks, 25 cm square, worn"""
    s = Shape('slabs'); s.shade = False; s.poly([(0, 0, 2), (2, 0, 2), (2, 0, 0), (0, 0, 0)], '6a665e' if q < 2 else '98938a', None, FLOOR); r = random.Random(5)
    if q == 2: return s
    for i in range(8):
        for j in range(8): a, b = i * .25 + .006, j * .25 + .006; c = r.choice(['a09b90', '9a9588', 'a7a297', '928d82', '9d988c']); s.poly([(a, .003, b + .238), (a + .238, .003, b + .238), (a + .238, .003, b), (a, .003, b)], c, None, FLOOR)
    return s


def blot(s, r, x, z, a, col, n=20, y=.004, long=1.0):
    """one flat spot with a ragged edge: water, grease, a patch"""
    f1, f2, f3 = (r.uniform(0, 6.3) for _ in range(3)); g = lambda t: .85 + .16 * math.sin(2 * t + f1) + .1 * math.sin(3 * t + f2) + .06 * math.sin(5 * t + f3); p = [(x + a * long * g(t) * math.cos(t), y, z + a * g(t) * math.sin(t)) for t in (-i / n * 2 * math.pi for i in range(n))]; s.poly([(min(1.995, max(.005, u)), v, min(1.995, max(.005, w))) for u, v, w in p], col, None, FLOOR)


def crack(s, r, x, z, a, n, col='66605a', w=.004):
    """a hairline that wanders from x, z"""
    for _ in range(n):
        a += r.uniform(-.5, .5); l = r.uniform(.12, .3); u, v = x + l * math.cos(a), z + l * math.sin(a)
        if not (.01 < u < 1.99 and .01 < v < 1.99): return
        dx, dz = -math.sin(a) * w / 2, math.cos(a) * w / 2; s.poly([(x + dx, .0045, z + dz), (u + dx, .0045, v + dz), (u - dx, .0045, v - dz), (x - dx, .0045, z - dz)], col, None, FLOOR); x, z = u, v


def cement(k, q):
    """two metres of the bare floor, trodden smooth and brown: cloudy, a saw cut across, hairlines, drops of water from the crates, a mended piece. Four that differ"""
    s = Shape('cement%d' % k); s.shade = False; r = random.Random(31 + k); u = G['glow']; n = [8, 4, 1][q]; h = lambda x, z: noise.noise(Vector((math.cos(math.pi * x) * .9, math.sin(math.pi * x) * .9 + 7, 3))) * .5 + noise.noise(Vector((x * 1.7 + 9 * k, z * 1.7, k))) * min(1, 4 * min(x, 2 - x, z, 2 - z))     # alike along the edges, so tiles meet
    for i in range(n):
        for j in range(n):
            w = 2 / n; t = 1 + .045 * h((i + .5) * w, (j + .5) * w); c = '%02x%02x%02x' % tuple(int(v * t) for v in (128, 124, 120)); e = lambda a, b: (u[0] + (u[2] - u[0]) * (.04 + .92 * a / n), u[1] + (u[3] - u[1]) * (.04 + .92 * b / n))
            s.poly([(i * w, 0, (j + 1) * w), ((i + 1) * w, 0, (j + 1) * w), ((i + 1) * w, 0, j * w), (i * w, 0, j * w)], c, [e(i, j + 1), e(i + 1, j + 1), e(i + 1, j), e(i, j)], FLOOR)
    if q == 2: return s
    if k in (0, 2): s.poly([(.0, .004, 2), (.014, .004, 2), (.014, .004, 0), (0, .004, 0)], '66615b', None, FLOOR)                  # the cut
    if k == 1: s.poly([(.7, .003, 1.5), (1.6, .003, 1.5), (1.6, .003, .75), (.7, .003, .75)], '857f78', None, FLOOR)
    for i in range([5, 3, 6, 2][k]): blot(s, r, r.uniform(.3, 1.7), r.uniform(.3, 1.7), r.uniform(.08, .26), ['77726d', '736e69', '7a7570'][i % 3], long=r.uniform(.8, 1.6))
    if q == 0:
        for i in range([4, 46, 8, 60][k]): a = r.gauss(0, .3); blot(s, r, 1 + a + r.uniform(-.5, .5), 1 + r.gauss(0, .38), r.uniform(.008, .045), '625d58', 8, .0042)
        for i in range([1, 0, 1, 0][k]): crack(s, r, r.uniform(.2, 1.8), r.uniform(.2, 1.8), r.uniform(0, 6.3), 7)
    return s


def drain(q):
    """two metres of the gutter along the shops, iron grates with slots, a cement edge"""
    s = Shape('drain'); s.shade = False; s.poly([(0, 0, .3), (2, 0, .3), (2, 0, 0), (0, 0, 0)], '8f8374', None, FLOOR); s.poly([(0, .003, .27), (2, .003, .27), (2, .003, .03), (0, .003, .03)], '4a4a47', None, FLOOR)
    if q < 2:
        for i in range(4): s.poly([(i * .5, .0045, .27), (i * .5 + .012, .0045, .27), (i * .5 + .012, .0045, .03), (i * .5, .0045, .03)], '1c1b19', None, FLOOR)
        for i in range(40 if q == 0 else 20): w = 2 / (40 if q == 0 else 20); s.poly([(i * w + w * .3, .0045, .23), (i * w + w * .7, .0045, .23), (i * w + w * .7, .0045, .07), (i * w + w * .3, .0045, .07)], '1f1e1c', None, FLOOR)
    return s


def blocks(q, name, joint, far):
    """two metres of blocks, 33 cm square, the joints filled with sand-coloured cement, some of it cracked out"""
    s = Shape(name); s.shade = False; s.poly([(0, 0, 2), (2, 0, 2), (2, 0, 0), (0, 0, 0)], joint if q < 2 else far, None, FLOOR); r = random.Random(17)
    if q == 2: return s
    for i in range(6):
        for j in range(6): w = 1 / 3; a, b = i * w + .007, j * w + .007; e = w - .014; s.poly([(a, .003, b + e), (a + e, .003, b + e), (a + e, .003, b), (a, .003, b)], r.choice(['827c74', '7e7870', '867f77', '7a746d', '847d75']), None, FLOOR)
    if q == 0:
        for i in range(1): crack(s, r, 2 / 3, .4, math.pi / 2, 4, '5a544d', .005)
        for i in range(3): blot(s, r, r.uniform(.3, 1.7), r.uniform(.3, 1.7), r.uniform(.05, .13), '746e67', y=.0042)
    return s


def plain(q):
    """a front without a name: the walls of `bay`, tin sheets where a board would hang"""
    s = Shape('plain'); W = LANE; D = 2.3
    for f in (-1, 1): s.box('a8a294', f * (W / 2 - .05), 0, -D / 2, .1, 2.62, D, G['steel'], skip='tbn'); s.box('6f7476', f * (W / 2 - .05), 0, .02, .1, 2.62, .05, None, SATIN, skip='tbn'); s.box('a8a294', f * (W / 2 - .03), 2.62, -D / 2, .05, 2.75, D, G['louvre'], skip='tbns')
    s.box('8d8a82', 0, 0, -.35, W - .2, .06, .7, None, skip='bnew'); s.box('55534e', 0, 2.55, -.35, W - .1, .1, .75, None, skip='nt'); u = G['louvre']
    for x in (-W / 4, W / 4): s.box('d8d6cf', x, 2.64, .0, W / 2 - .03, .82, .05, u, skip='nbt')
    s.box('8b8f90', 0, 2.62, .03, W, .05, .06, None, SATIN); return s


GATE_SHAPES = {'portal': portal, 'cube': cube, 'no4': lambda q: number(4, q), 'no5': lambda q: number(5, q), 'porch': porch, 'blue': blue, 'bpost': bpost, 'cloth': cloth, 'parasol': parasol, 'cart': cart,
               'bay': bay, 'louv': louv, 'milk': lambda q: louv(q, True), 'in0': lambda q: inside(0, q), 'in1': lambda q: inside(1, q), 'roll': roll, 'jamb': jamb, 'bulbs': bulbs, 'bench2': bench, 'bench3': lambda q: bench(q, 3), 'tubs': tubs, 'bins': bins, 'psack': bagsack, 'nets': nets, 'stack': stack, 'tank': tank, 'scale': scale, 'hung': hung, 'tarp': tarp,
               'in2': doors, 'in3': cave, 'tubes': tubes, 'mound': mound, 'rednets': rednets, 'fruitbox': fruitbox, 'table': table, 'foams': foams, 'stones': stones, 'slabs': slabs, 'cement0': lambda q: cement(0, q), 'cement1': lambda q: cement(1, q), 'cement2': lambda q: cement(2, q), 'cement3': lambda q: cement(3, q), 'drain': drain, 'plain': plain,
               'greystones': lambda q: stones(q, 'greystones', ('7f8479', '777c72', '868b80', '72776d', '7c8176'), '4d4e47', '767a70'), 'blocks': lambda q: blocks(q, 'blocks', '94805f', '807a72'), 'sandblocks': lambda q: blocks(q, 'sandblocks', '938961', '807a71')}


def main():
    out, art, only = sys.argv[1], sys.argv[2], sys.argv[4:] or ['herb']; bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in only:
        shapes = {}
        for n, f in {'herb': HERB, 'gates': GATE_SHAPES}[name].items():
            shapes[n] = [f(q) for q in ((0, 0, 2) if n in ('gate', 'portal') else range(3))]
            for q, s in enumerate(shapes[n]): s.occlude([32, 32 if n in ('gate', 'portal') else 20, 12][q], 1.6 if n == 'gate' else .6, floor=n not in ('gate', 'awning', 'lantern') and not n.startswith('blade') and n not in ('porch', 'blue', 'cloth', 'louv', 'milk', 'hung'))
        info = write(f'{out}/gyeongdong-{name}.glb', shapes, WHITE if name == 'herb' else GWHITE, {'name': 'gyeongdong-' + name, **({'pave': R['pave'], 'road': R['road'], 'white': WHITE} if name == 'herb' else {})}, f'{art}/{name}-sheet.webp'); print(info['vertices'], info['bytes'], 'gpu', info['gpu'])
        for k, v in info['triangles'].items(): print(' ', k, v)


if __name__ == '__main__': main()
