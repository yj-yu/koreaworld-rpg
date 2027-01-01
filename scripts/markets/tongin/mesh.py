"""Tongin Market as one mesh: vault, posts, rows of boards, shop fronts, counters, both gates. python3 mesh.py GROUND.json SHEET.json OUT_DIR
Everything is set out along the middle of the street: s metres from its east end, o metres from the middle to a side, h metres over the ground.
Then daylight through the vault and the light of the lamps are worked out for every corner with rays (embree), so that nothing of that costs at play.
Sizes are read off photographs by eye against people and doors (estimate). OUT_DIR/tongin.bin and tongin.json (goods, people, solids)."""
import json, math, os, random, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from layout import *; from signs import ROUND, UNDER
GROUND, SHEET = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); OUT = sys.argv[3]; R = random.Random(11)
PLAIN, PIC, LIT, BOARD, LOUVRE, SLATS, MILK, ASPHALT, GLOW, GLASS, ROOM, BRICK, SHUTTER, CONCRETE, WOOD, LETTERS, STEEL, CLOTH, STONE = range(19)
L = np.array([(-600., -1593.43)] + LINE + [(-850., -1582.25)]); D = np.diff(L, axis=0); LEN = np.hypot(*D.T); S0 = np.concatenate([[0], np.cumsum(LEN)]); S0 -= S0[1]          # s = 0 at the first point of the street
def s_of(x): return float(np.interp(-x, -L[:, 0], S0))
def at(s):          # middle and direction, softly turned at the bends
    def p(t): return np.array([np.interp(t, S0, L[:, 0]), np.interp(t, S0, L[:, 1])])
    a, b = p(s - 1.2), p(s + 1.2); d = b - a; d /= np.hypot(*d); return (p(s - .5) + p(s + .5)) / 2, d
rows = np.array(GROUND['rows'])
def ground(x, z):
    u, v = x - GROUND['x0'], z - GROUND['z0']; i, j = int(max(0, min(rows.shape[1] - 2, u))), int(max(0, min(rows.shape[0] - 2, v))); a, b = u - i, v - j
    return float((rows[j, i] * (1 - a) + rows[j, i + 1] * a) * (1 - b) + (rows[j + 1, i] * (1 - a) + rows[j + 1, i + 1] * a) * b)
def middle(s): return sum(ground(*at(s + k)[0]) for k in (-6, -4, -2, 0, 2, 4, 6)) / 7
TOTAL = S0[-2]; SS = np.arange(-24, TOTAL + 24, 1.); MID = np.array([middle(s) for s in SS])
def base(s): return float(np.interp(s, SS, MID))
def P(s, n, h):          # n: + north, - south
    m, d = at(s); x, z = m[0] - d[1] * n, m[1] + d[0] * n; return np.array([x, base(s) + h, z])          # d runs west, so north is (-d1, d0)
_m, _d = at(20); assert P(20, 1, 0)[2] < _m[1], 'n must run north'

class Mesh:
    def __init__(self): self.v = []; self.t = {'all': [], 'open': [], 'shut': [], 'glass': []}; self.part = 'all'; self.n = 0
    def face(self, pts, want, col, kind=PLAIN, uv=None, par=0, both=False):
        """a flat piece with 3 or 4 corners. want: the way it looks"""
        q = [np.asarray(p, float) for p in pts]; n = np.cross(q[1] - q[0], q[2] - q[0]) + (np.cross(q[2] - q[0], q[3] - q[0]) if len(q) > 3 else 0); k = np.linalg.norm(n)
        if k < 1e-9: return
        n /= k; w = np.asarray(want, float); flip = n @ w < 0; uv = uv or [(0, 0)] * len(q)
        if flip: q = q[::-1]; uv = uv[::-1]; n = -n
        c = sum(q) / len(q)
        for p, t in zip(q, uv): self.v.append((*p, *n, *col, kind, par, *t, *c))
        T = self.t['glass' if kind == GLASS else self.part]; i = self.n; T.append((i, i + 1, i + 2))
        if len(q) > 3: T.append((i, i + 2, i + 3))
        self.n += len(q)
        if both: self.face(pts, -w, col, kind, uv[::-1] if flip else uv, par)
M = Mesh()
def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)) if isinstance(h, str) else h
def rect(name, inset=0):          # corners of a picture: left bottom, right bottom, right top, left top
    x, y, w, h = SHEET['at'][name]; a, b, c, d = (x + inset) / SHEET['w'], (y + inset) / SHEET['h'], (x + w - inset) / SHEET['w'], (y + h - inset) / SHEET['h']; return [(a, d), (c, d), (c, b), (a, b)]

class Side:
    """Things of one side, seen from the street: x runs to the right, o away from the middle, h up. sc: the middle of the piece along the street"""
    def __init__(self, sc, e): self.sc, self.e = sc, e; self.k = -1 if e > 0 else 1
    def p(self, x, o, h): return P(self.sc + self.k * x, self.e * o, h)
    def way(self, x, o, h): a = self.p(0, 0, 0); return self.p(x * .01, o * .01, h * .01) - a
    def quad(self, pts, want, col, kind=PLAIN, uv=None, par=0, both=False): M.face([self.p(*q) for q in pts], self.way(*want), rgb(col), kind, uv, par, both)
    def box(self, x0, x1, o0, o1, h0, h1, col, kind=PLAIN, skip='', par=0):
        F = {'f': ([(x0, o0, h0), (x1, o0, h0), (x1, o0, h1), (x0, o0, h1)], (0, -1, 0), (x1 - x0, h1 - h0)), 'b': ([(x0, o1, h0), (x1, o1, h0), (x1, o1, h1), (x0, o1, h1)], (0, 1, 0), (x1 - x0, h1 - h0)),
             'l': ([(x0, o0, h0), (x0, o1, h0), (x0, o1, h1), (x0, o0, h1)], (-1, 0, 0), (o1 - o0, h1 - h0)), 'r': ([(x1, o0, h0), (x1, o1, h0), (x1, o1, h1), (x1, o0, h1)], (1, 0, 0), (o1 - o0, h1 - h0)),
             't': ([(x0, o0, h1), (x1, o0, h1), (x1, o1, h1), (x0, o1, h1)], (0, 0, 1), (x1 - x0, o1 - o0)), 'u': ([(x0, o0, h0), (x1, o0, h0), (x1, o1, h0), (x0, o1, h0)], (0, 0, -1), (x1 - x0, o1 - o0))}
        for k, (q, w, (a, b)) in F.items():
            if k in skip: continue
            n = max(1, round(a / 1.6)) if k in 'fbtu' else 1          # long pieces in steps, for the light on them
            for i in range(n): u, v = i / n, (i + 1) / n; mix = lambda A, B, t: tuple(A[j] + (B[j] - A[j]) * t for j in range(3)); self.quad([mix(q[0], q[1], u), mix(q[0], q[1], v), mix(q[3], q[2], v), mix(q[3], q[2], u)], w, col, kind, [(a * u, 0), (a * v, 0), (a * v, b), (a * u, b)], par)
    def pic(self, name, x0, x1, h0, h1, o, kind=PIC, o1=None, par=0, inset=.5):          # a picture facing the street; o1: its upper edge lies elsewhere
        self.quad([(x0, o, h0), (x1, o, h0), (x1, o if o1 is None else o1, h1), (x0, o if o1 is None else o1, h1)], (0, -1, .01), (1, 1, 1), kind, rect(name, inset), par)
    def tube(self, pts, r, col, n=8, kind=STEEL, ends=False):
        q = [self.p(*a) for a in pts]; rings = []
        for i, a in enumerate(q):
            t = q[min(i + 1, len(q) - 1)] - q[max(i - 1, 0)]; t /= np.linalg.norm(t); u = np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(t, u); rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([a + (u * math.cos(k / n * 2 * math.pi) + w * math.sin(k / n * 2 * math.pi)) * rr for k in range(n)])
        smooth(rings, q, col, n, kind)
        if ends:
            for i, s in ((0, 1), (-1, -1)): fan(q[i], rings[i], (q[i] - q[1 if i == 0 else -2]), col, kind)
    def lamp(self, x, o, h, r=.17, long=.4):          # a cone shade of zinc on its cord, a bulb in it
        self.tube([(x, o, h + .1), (x, o, h + long)], .006, (.1, .1, .1), 3); n = 8; a, b = self.p(x, o, h + .21), self.p(x, o, h - .07); ring = lambda c, q: [c + np.array([math.cos(k / n * 6.2832), 0, math.sin(k / n * 6.2832)]) * q for k in range(n)]
        smooth([ring(b, r), ring(a, .034)], [b, a], (.52, .54, .55), n, STEEL); smooth([ring(b, r), ring(a, .034)], [b, a], (.95, .82, .6), n, GLOW, inside=True, par=60); c = self.p(x, o, h + .0); fan(c, ring(c, .055), (0, -1, 0), (1, .9, .68), GLOW, par=255); LAMPS.append((*self.p(x, o, h - .13), 1.5))
def smooth(rings, mids, col, n, kind, inside=False, par=0):          # a round surface with shared corners
    b = M.n; g = -1 if inside else 1; c = sum(mids) / len(mids)
    for i, ring in enumerate(rings):
        j = min(i, len(rings) - 2); slope = np.mean([np.linalg.norm(p - mids[j + 1]) for p in rings[j + 1]]) - np.mean([np.linalg.norm(p - mids[j]) for p in rings[j]]); ax = mids[j + 1] - mids[j]; l = np.linalg.norm(ax); ax = ax / (l or 1)
        for p in ring: w = p - mids[i]; w = w / (np.linalg.norm(w) + 1e-9) - ax * slope / (l or 1); w *= g / np.linalg.norm(w); M.v.append((*p, *w, *rgb(col), kind, par, .5, .5, *(p * .9 + (mids[i] * .5 + mids[j if i > j else j + 1] * .5) * .1)))
    M.n += len(rings) * n; T = M.t[M.part]
    for i in range(len(rings) - 1):
        for k in range(n):
            q = [b + i * n + k, b + i * n + (k + 1) % n, b + (i + 1) * n + (k + 1) % n, b + (i + 1) * n + k]; A, B, C = (np.array(M.v[t][:3]) for t in q[:3]); w = np.array(M.v[q[0]][3:6]) + np.array(M.v[q[2]][3:6])
            if np.cross(B - A, C - A) @ w < 0: q = q[::-1]
            T += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
def fan(c, ring, want, col, kind=PLAIN, par=0, uv=None):
    n = len(ring)
    for k in range(0, n, 2): M.face([c, ring[k], ring[(k + 1) % n], ring[(k + 2) % n]], want, rgb(col), kind, None if uv is None else [uv[0], uv[1][k], uv[1][(k + 1) % n], uv[1][(k + 2) % n]], par)
BUYERS = []
TRADE = dict(tteokbokki='food', banchan='food', case='food', gimbap='food', jeon='food', tteok='food', dumpling='food', soup='food', diner='food', grill='food', temple='food', kimchi='food', gim='food', eggs='greens', butcher='meat', boxes='meat', chicken='meat', grain='dried', mill='dried', salt='dried', herb='dried', shoes='goods', bags='goods', bedding='cloth', clothes='cloth')
LAMPS, GOODS, PEOPLE, SOLID, ROOMS = [], [], [], [], {'kitchen': 0, 'jars': 1, 'clothes': 2, 'soft': 3, 'plastics': 4, 'table': 5, 'herbs': 6, 'fridge': 7}

# how far the houses stand from the middle on both sides, read off the map of the game (metres), by x
WALL = {'N': [(-627, 3.4), (-656, 3.4), (-668, 3.5), (-676, 3.7), (-690, 3.75), (-697, 3.55), (-705, 3.35), (-711, 3.12), (-715, 2.95), (-719, 3.4), (-724, 3.25), (-730, 3.3), (-735, 3.6), (-740, 3.5), (-742, 3.05), (-751, 3.1), (-756, 2.2), (-760, 2.35), (-763, 2.6), (-767, 2.8), (-774, 3.3), (-776, 3.1), (-778, 2.7), (-780, 2.2), (-786, 2.05), (-792, 2.0), (-795, 3.05), (-821, 3.25)],
        'S': [(-627, 2.75), (-634, 2.95), (-636, 3.5), (-646, 3.5), (-651, 3.3), (-660, 3.25), (-671, 3.2), (-673, 3.7), (-690, 3.7), (-702, 3.5), (-706, 3.15), (-715, 2.95), (-725, 3.2), (-735, 3.5), (-749, 3.1), (-756, 3.4), (-764, 3.6), (-770, 3.4), (-776, 3.6), (-778.4, 2.7), (-790, 2.85), (-792, 3.5), (-821, 3.6)]}
def wall(side, x0, x1):          # the nearest it comes between two x
    W = WALL[side]; a = [w for w, _ in W][::-1]; b = [d for _, d in W][::-1]; return min(np.interp(np.linspace(x0, x1, 6), a, b)) - .17

STEELC, DARK, BROWN, GALV = (.50, .515, .52), (.13, .13, .135), (.40, .28, .22), (.60, .615, .62)
def arch(o, half=2.68, foot=5.08, rise=1.32): return foot + rise * (1 - min(1, abs(o) / half)) ** .60

def vault():
    n = int(TOTAL / 2.0); st = np.linspace(-1.6, TOTAL + .6, n + 1); cut = [2.72, 2.3, 1.7, 1.0, .42, 0]
    for i in range(n):
        for e in (1, -1):
            for a, b in zip(cut, cut[1:]):          # milky sheets, the crown brighter
                q = [(st[i], a), (st[i + 1], a), (st[i + 1], b), (st[i], b)]; M.face([P(s, e * o, arch(o, 2.72, 5.12) + .05) for s, o in q], (0, -1, 0), (.86, .9, .92), MILK, [((k in (1, 2)) * (st[1] - st[0]), o) for k, (s, o) in enumerate(q)], 255 if b < .5 else 140, True)
    k = 0; s = .4
    while s < TOTAL:          # ribs over every post
        for e in (1, -1):
            f = Side(s, e); O = [2.66, 2.3, 1.7, 1.0, .4, 0]; f_box = [(o, arch(o) - .02) for o in O]
            for (a, ha), (b, hb) in zip(f_box, f_box[1:]):
                for x in (-.04, .04): f.quad([(x, a, ha), (x, b, hb), (x, b, hb - .13), (x, a, ha - .13)], (x, 0, 0), BROWN, STEEL)
                f.quad([(-.04, a, ha - .13), (.04, a, ha - .13), (.04, b, hb - .13), (-.04, b, hb - .13)], (0, -.3, -1), BROWN, STEEL)
            post(f, k); k += 1
        s += 4.55
    for e in (1, -1):          # beams along the feet of the vault, pipes and a cable tray below them
        for a in np.arange(-1.6, TOTAL + .4, 3.0):
            f = Side(a + 1.5, e); f.quad([(-1.55, 2.745, 3.55), (1.55, 2.745, 3.55), (1.55, 2.745, 3.93), (-1.55, 2.745, 3.93)], (0, -1, 0), (.30, .27, .25), PLAIN); f.box(-1.5, 1.5, 2.56, 2.70, 4.98, 5.12, BROWN, STEEL, 'lrt'); f.box(-1.5, 1.5, 2.60, 2.70, 3.84, 3.90, (.32, .33, .34), STEEL, 'lrb'); f.tube([(-1.5, 2.62, 4.86), (1.5, 2.62, 4.86)], .035, (.42, .43, .44), 5)
POSTS = []
def post(f, k):
    s, e = f.sc, f.e; x = float(at(s)[0][0]); side = 'N' if e > 0 else 'S'
    d = wall(side, x - .3, x + .3); o = min(2.44, d - .12)
    if any(a[0] == side and a[2] - .3 < x < a[1] + .3 for a in ALLEYS) and True: o = 2.5
    f.tube([(0, o, -.35), (0, o, 1.6), (0, o, 4.15)], .072, GALV, 8); f.tube([(0, o, 4.15), (0, 2.6, 5.02)], [.066, .05], BROWN, 6)
    for h, q, c in ((0, .105, (.40, .41, .42)), (2.70, .19, BROWN), (2.98, .19, BROWN), (3.92, .19, BROWN)): f.tube([(0, o, h), (0, o, h + (.14 if h == 0 else .022))], [q, q], c, 8, STEEL); h and fan(f.p(0, o, h), [f.p(0, o, h) + np.array([math.cos(t), 0, math.sin(t)]) * q for t in np.arange(8) / 8 * 6.2832], (0, -1, 0), c, STEEL)
    for a, b, r in ((4.1, 4.95, .55),):          # the plate with holes between post and rib
        Q = [(0, o - .05, a), (0, 2.6, b + .1), (0, 1.86, b + .52), (0, 2.02, b + .12), (0, 2.22, b - .34)]
        for w in (-.02, .02):
            f.quad([(w, o - .05, a + .05), (w, 2.62, b + .1), (w, 2.0, b + .34), (w, 2.22, b - .25)], (w, 0, 0), BROWN, STEEL)
            for h, q, rr in ((4.62, 2.36, .055), (4.86, 2.30, .07), (5.08, 2.22, .05)): c = f.p(w * 1.3, q, h); ring = [f.p(w * 1.3, q + math.cos(t) * rr, h + math.sin(t) * rr) for t in np.arange(6) / 6 * 6.2832]; fan(c, ring, f.way(w, 0, 0), (.62, .66, .68), PLAIN)
    POSTS.append((side, x)); SOLID.append(['post', *map(lambda v: round(float(v), 2), f.p(0, o, 0)[[0, 2]]), .1])
    if k % 5 == 1: f.tube([(.14, o - .12, 1.02), (.14, o - .12, 1.42)], .062, (.72, .05, .04), 8, STEEL, True); f.tube([(.14, o - .12, 1.42), (.14, o - .12, 1.5)], .025, DARK, 5); f.pic('note5', .02, .30, 1.62, 1.80, o - .10)
    if k % 6 == 4: f.box(-.05, .05, o - .32, o - .12, 3.30, 3.40, (.86, .87, .87)); f.tube([(0, o - .12, 3.35), (0, o, 3.35)], .015, DARK, 4)
    if k % 4 == 2:          # a street lamp on a curved arm: a wide dark disc with a bulb under it
        f.tube([(0, o, 3.96), (0, o - .3, 4.2), (0, o - .62, 4.14), (0, o - .66, 4.02)], .016, (.55, .57, .58), 5); c = f.p(0, o - .66, 4.02); n = 12; ring = lambda y, r: [c + np.array([math.cos(t / n * 6.2832) * r, y, math.sin(t / n * 6.2832) * r]) for t in range(n)]; smooth([ring(-.09, .23), ring(0, .05)], [c - (0, .09, 0), c], GALV, n, STEEL); smooth([ring(-.09, .23), ring(0, .05)], [c - (0, .09, 0), c], (.9, .85, .72), n, GLOW, True, par=40); b = c - np.array([0, .1, 0]); fan(b, [b + np.array([math.cos(t / 8 * 6.2832), 0, math.sin(t / 8 * 6.2832)]) * .07 for t in range(8)], (0, -1, 0), (1, .93, .78), GLOW, 255); LAMPS.append((*b, 1.6))

def clerestory():          # milky windows between dark louvres over the boards, set back a hand's width
    for e, side in ((1, 'N'), (-1, 'S')):
        s = -1.4; i = 0
        while s < TOTAL:
            f = Side(s + .6, e); x = float(at(s + .6)[0][0]); o = 2.715; j = (i // 3 + (0 if e > 0 else 1)) % 2
            for h0, h1, k in ((3.9, 4.46, LOUVRE if j else MILK), (4.46, 4.98, MILK if j else LOUVRE)):
                f.quad([(-.6, o, h0), (.6, o, h0), (.6, o, h1), (-.6, o, h1)], (0, -1, 0), (.26, .245, .235) if k == LOUVRE else (.88, .91, .92), k, [(0, 0), (1.2, 0), (1.2, h1 - h0), (0, h1 - h0)], 120)
            f.box(-.62, -.58, 2.68, 2.72, 3.9, 4.98, (.30, .26, .24), STEEL, 'btu'); f.quad([(-.6, 2.69, 4.44), (.6, 2.69, 4.44), (.6, 2.69, 4.48), (-.6, 2.69, 4.48)], (0, -1, 0), (.30, .26, .24), STEEL); s += 1.2; i += 1

# ---- one shop
OPEN = {'fruit', 'greens', 'eggs', 'grain', 'dried', 'salt', 'kimchi', 'banchan', 'fish', 'butcher', 'boxes', 'chicken', 'gimbap', 'gim', 'jeon', 'case', 'tteokbokki', 'dumpling', 'mill', 'tteok', 'pots', 'plastics', 'shoes', 'clothes', 'cloth', 'bags', 'bedding', 'soup', 'herb', 'wood', 'craft'}
INSIDE = dict(fruit='jars', grill='table', soup='kitchen', pots='plastics', eggs='jars', banchan='kitchen', shoes='jars', gimbap='kitchen', diner='table', gim='kitchen', grain='herbs', tailor='clothes', greens='jars', salon='table', cloth='clothes', fish='fridge', clothes='clothes', boxes='fridge', craft='herbs', chicken='fridge', herb='herbs', dried='jars', butcher='fridge', bags='clothes', tteok='kitchen', tteokbokki='kitchen', jeon='kitchen', case='kitchen', mill='kitchen', dumpling='kitchen', bedding='soft', salt='herbs', kimchi='kitchen', plastics='plastics', temple='table', wood='herbs')
FRAMES = [(.40, .24, .11), (.62, .64, .65), (.34, .21, .11), (.20, .42, .32), (.46, .30, .15)]
def shop(i, S):
    side, x0, x1, trade = S; a, b = s_of(x0), s_of(x1); W = b - a; e = 1 if side == 'N' else -1; f = Side((a + b) / 2, e); d = wall(side, x0, x1); r = random.Random(i * 13 + 5); w = W / 2 - .02; F = min(2.60, d - .10)
    if trade == 'center': return center(f, w, d)
    # the board: a leaning sheet in a thin frame, pressed in waves on the north side, flat on the south
    lo, hi, lean = 2.76, 3.78, .13
    for q in range(4):
        u0, u1 = -w + 2 * w * q / 4, -w + 2 * w * (q + 1) / 4; A = rect(f'board{i}', 1); m = lambda t: [(A[0][0] + (A[1][0] - A[0][0]) * t), A[0][1], A[3][1]]; g0, g1 = m(q / 4), m((q + 1) / 4)
        f.quad([(u0, F, lo), (u1, F, lo), (u1, F + lean, hi), (u0, F + lean, hi)], (0, -1, .1), (1, 1, 1), BOARD, [(g0[0], g0[1]), (g1[0], g1[1]), (g1[0], g1[2]), (g0[0], g0[2])], 255 if side == 'N' and trade not in ('craft', 'chicken', 'tailor', 'grill', 'cloth', 'clothes') and x0 not in (-729.2, -762.4, -690) else 0)
    trim = (.56, .57, .57) if i % 3 else (.30, .24, .20)
    f.box(-w, w, F - .02, F + .03, lo - .045, lo, trim, STEEL, 'blr'); f.box(-w, w, F + lean - .03, F + lean + .05, hi, hi + .04, trim, STEEL, 'blr')
    for x in (-w, w - .025): f.quad([(x, F - .012, lo - .03), (x + .025, F - .012, lo - .03), (x + .025, F + lean - .012, hi + .02), (x, F + lean - .012, hi + .02)], (0, -1, 0), trim, STEEL)
    f.quad([(-w, F + lean, hi + .04), (w, F + lean, hi + .04), (w, 2.75, hi + .06), (-w, 2.75, hi + .06)], (0, 0, 1), (.4, .4, .4), PLAIN)
    n = max(2, round(W / 1.6)); lift = 2.66
    for x in (-w, w): [f.quad([(x, F + .02, h0), (x, max(d, 2.8) + .22, h0), (x, max(d, 2.8) + .22, h1), (x, F + .02, h1)], (-x, 0, 0), (.62, .54, .40), CONCRETE, [(0, h0), (.8, h0), (.8, h1), (0, h1)], 0, True) for h0, h1 in ((-.3, 1.2), (1.2, 2.72), (2.72, 3.86))]
    for q in range(n): u, v = -w + 2 * w * q / n, -w + 2 * w * (q + 1) / n; f.quad([(u, F, lo - .04), (v, F, lo - .04), (v, d, lift), (u, d, lift)], (0, 0, -1), (.47, .30, .16) if i % 4 != 2 else (.55, .53, .48), SLATS, [(u, 0), (v, 0), (v, d - F), (u, d - F)])
    # the front below it
    fr = FRAMES[(i * 7 + 2) % 5]; room = ROOMS[INSIDE[trade]]; jam = .16; brick = trade in ('jeon', 'tteokbokki', 'dumpling', 'salt', 'kimchi', 'grill') or i % 9 == 4
    for x in (-w, w - jam): f.quad([(x, d, -.3), (x + jam, d, -.3), (x + jam, d, lift), (x, d, lift)], (0, -1, 0), (.42, .22, .15) if brick else [(.66, .58, .42), (.70, .66, .55), (.58, .47, .30), (.62, .60, .54)][i % 4], BRICK if brick else CONCRETE, [(x, -.3), (x + jam, -.3), (x + jam, lift), (x, lift)])
    top = 2.34; M.part = 'open'; X0, X1 = -w + jam, w - jam; WW = X1 - X0
    def window(x0, x1, h0, h1, o=d): f.quad([(x0, o, h0), (x1, o, h0), (x1, o, h1), (x0, o, h1)], (0, -1, 0), (min(1, WW / 12), room / 8 + 1 / 16, .85 + .15 * r.random()), ROOM, [(x0 - X0, h0), (x1 - X0, h0), (x1 - X0, h1), (x0 - X0, h1)], 40 if brick else 90 + r.randrange(120))
    M.part = 'all'; f.box(X0, X1, d - .16, d, top, lift, (.62, .63, .62) if i % 3 else (.50, .44, .36), SHUTTER, 'blr')          # the shutter rolled up in its box
    M.part = 'open'
    glassy = trade in ('grill', 'diner', 'tailor', 'salon', 'temple') or trade in ('herb', 'wood', 'gim', 'bags', 'craft', 'clothes', 'tteok') and i % 2
    if glassy:
        n = max(3, round(WW / .95)); door = r.randrange(n); kick = .55 if trade != 'temple' else .15
        for q in range(n):
            u, v = X0 + WW * q / n, X0 + WW * (q + 1) / n; k = .12 if q == door else kick; window(u, v, k, top); f.quad([(u, d - .01, -.3), (v, d - .01, -.3), (v, d - .01, k), (u, d - .01, k)], (0, -1, 0), fr, WOOD if fr[0] > fr[2] * 1.3 else STEEL, [(u, 0), (v, 0), (v, .5), (u, .5)])
            f.box(u - .03, u + .03, d - .05, d, -.2, top, fr, STEEL, 'btu'); f.quad([(u, d - .03, k), (v, d - .03, k), (v, d - .03, top), (u, d - .03, top)], (0, -1, 0), (.7, .8, .8), GLASS, [(u, k), (v, k), (v, top), (u, top)], 40)
            for h in (k, 1.78, top - .05): f.box(u, v, d - .045, d, h - .025, h + .025, fr, STEEL, 'blr')
            if q == door: f.tube([(v - .1, d - .09, .95), (v - .1, d - .09, 1.25)], .014, GALV, 5)
            else: dress(f, r, u, v, d, trade, q)
    else:
        window(X0, X1, -.3, top)
        if trade not in ('greens', 'fruit', 'fish') and WW > 3: u = X0 + WW * r.uniform(.3, .7); f.box(u - .035, u + .035, d - .05, d, -.2, top, fr, STEEL, 'btu')
        if trade in ('salt', 'kimchi', 'jeon', 'dumpling', 'tteok', 'mill', 'gimbap', 'banchan'):          # short cloths over the opening
            n = max(1, int(WW / .78)); k0 = {'gimbap': 4, 'tteok': 4, 'mill': 4, 'jeon': 5, 'dumpling': 5}.get(trade, 0)
            for q in range(n):
                if r.random() < .3: continue
                u = X0 + WW * (q + .2) / n + r.uniform(-.06, .06); v = u + .46; y = 1.76 + r.random() * .06; f.quad([(u, d - .10, y), (v, d - .09, y + .01), (v, d - .07, top), (u, d - .07, top)], (0, -1, 0), (1, 1, 1), CLOTH, rect(f'noren{(k0 + q) % 4 if k0 == 0 else 5 if trade == 'gimbap' else 4 if k0 == 4 else (3, 5)[q % 2]}', .5), 255)
        if trade not in ('greens', 'fruit', 'fish', 'tteokbokki', 'kimchi', 'salt') and WW > 2.2:          # part of the opening is closed with doors and panes, full of notices
            g = WW * r.uniform(.36, .58); n = max(1, round(g / .82)); s0 = X0 if r.random() < .5 else X1 - g
            for q in range(n):
                u, v = s0 + g * q / n, s0 + g * (q + 1) / n; k = r.choice((.12, .62, .78)); f.quad([(u, d - .03, -.3), (v, d - .03, -.3), (v, d - .03, k), (u, d - .03, k)], (0, -1, 0), fr, WOOD if fr[0] > fr[2] * 1.3 else STEEL, [(u, 0), (v, 0), (v, .5), (u, .5)])
                f.box(u - .03, u + .03, d - .06, d, -.2, top, fr, STEEL, 'btu'); f.quad([(u, d - .04, k), (v, d - .04, k), (v, d - .04, top), (u, d - .04, top)], (0, -1, 0), (.7, .8, .8), GLASS, [(u, k), (v, k), (v, top), (u, top)], 60); [f.box(u, v, d - .055, d, h - .025, h + .025, fr, STEEL, 'blr') for h in (k, 1.86, top - .05)]
                if trade == 'gim': f.pic('tiled', u + .03, v - .03, max(k, .15), 1.84, d - .035)
                else: dress(f, r, u, v, d, trade, q)
            f.box(s0 + g - .03, s0 + g + .03, d - .06, d, -.2, top, fr, STEEL, 'btu')
    M.part = 'shut'; f.quad([(X0, d - .02, -.3), (X1, d - .02, -.3), (X1, d - .02, top), (X0, d - .02, top)], (0, -1, 0), [(.60, .61, .60), (.47, .53, .55), (.62, .58, .48), (.42, .46, .44)][i % 4], SHUTTER, [(X0, 0), (X1, 0), (X1, 2.6), (X0, 2.6)]); M.part = 'all'
    if trade in PIN or trade == 'gim': m = {'butcher': 2, 'boxes': 2, 'chicken': 2, 'tteok': 3, 'mill': 3, 'jeon': 1, 'tteokbokki': 1, 'dumpling': 1}.get(trade, 0); long = min(WW * .8, 2.9); u = X0 + (WW - long) * r.random(); f.pic(f'photos{m}', u, u + long, 2.33, 2.33 + long * .1375, d - .17)
    if (side, x0) in (('S', -680.2), ('S', -688.8), ('S', -684.6), ('S', -661), ('N', -729.2), ('S', -739.4)): roll(f, -w + .1, w * r.uniform(.3, .8), F - .10, 2.74, r)
    for q in range(r.choice([1, 2, 2, 3])): u = r.choice([-1, 1]) * (w - .1 - r.random() * .3); h = 1.3 + r.random() * .7; f.pic(slip(r, trade) if r.random() < .7 else 'member', u - .14, u + .14, h, h + .2, d - .10 - q * .004)
    if x0 == -721.8: [f.quad([(u, F - .02, 1.95), (u + .52, F - .02, 1.95), (u + .52, F, 2.62), (u, F, 2.62)], (0, -1, 0), (1, 1, 1), CLOTH, rect(k, .5), 255, True) for u, k in ((-.54, 'noren6'), (.04, 'noren7'))]
    n = max(2, round(W / 1.75))
    for q in range(n): f.lamp(-w + W * (q + .5) / n + r.uniform(-.12, .12), F - .22, 2.26 + r.uniform(-.06, .05), .16 + .02 * (i % 2), .52)
    if S[:2] in ROUND: roundsign(f, w - .3, F, f'round{side}{x0}')
    stand(i, f, trade, w, d, F, r); clutter(i, f, trade, w, d, F, random.Random(i * 7 + 1))
    if trade in ('greens', 'fruit', 'banchan', 'case', 'gimbap', 'jeon', 'fish', 'butcher', 'grain', 'tteok', 'dried', 'clothes', 'dumpling', 'kimchi') and i % 5 != 2:
        x = random.Random(i).uniform(-w * .5, w * .5); buyer(f, x, 1.32); i % 4 == 1 and buyer(f, x + .62, 1.28)
PIN = dict(banchan=(0, 1, 2, 3, 5), case=(0, 1, 2, 3, 5), gimbap=(7, 3, 7), jeon=(5, 6, 9), tteok=(12, 8, 7), mill=(12, 8, 12), dumpling=(9, 9, 5), butcher=(10, 11), boxes=(10, 11), chicken=(10,), diner=(2, 5, 6, 9), grill=(1, 6, 2), temple=(0, 2, 5), soup=(1, 1, 0), tteokbokki=(4, 6, 4, 5), kimchi=(1, 0), salt=(1, 0))
MENU = dict(gimbap='gimbap', gim='gimbap', tteokbokki='tteokbokki', banchan='banchan', case='banchan', kimchi='banchan', salt='banchan', soup='banchan', jeon='tteokbokki', butcher='butcher', boxes='butcher', chicken='butcher', tteok='tteok', mill='tteok')
def slip(r, trade): return 'member' if r.random() < .5 else 'note%d' % r.choice([3, 2] + [4] * (trade in FOOD) + [1, 1] * (trade in ('tteok', 'mill', 'gimbap')) + [0] * (trade in ('tteokbokki', 'jeon')))
def menu(r, trade): t = MENU.get(trade, 'diner'); return f'menu-{t}{r.randrange(len(MENUS[t]))}'
def dress(f, r, u, v, d, trade, q):          # what sticks to a pane: a word on the glass, a poster of a dish, slips of paper
    m = (u + v) / 2; k = r.random(); w = min(.27, (v - u) * .42)
    if k < .30: f.pic(f"pane{ {'grain': 0, 'mill': 0, 'tailor': 2, 'herb': 5, 'salt': 4}.get(trade, r.choice((1, 3, 5))) }", m - w, m + w, 1.12, 1.12 + w * 2, d - .036)
    elif k < .82 and trade in PIN:
        for j in range(r.choice((1, 2, 2))): x = m + (j - .3) * .1; h = 1.42 - j * .52; f.pic(f'poster{r.choice(PIN[trade])}', x - .17, x + .17, h, h + .43, d - .056 - j * .002)
    elif k < .92 and trade in FOOD: f.pic(menu(r, trade), m - .2, m + .2, 1.1, 1.64, d - .056)
    if r.random() < .3: x = m + r.uniform(-.15, .15); h = r.uniform(.95, 1.2); f.pic(slip(r, trade), x - .13, x + .13, h, h + .17, d - .062)
def roll(f, a, b, o, h, r):          # the clear plastic that is let down on cold days, rolled up and strapped
    n = max(2, round((b - a) / 1.1)); P_ = [(a + (b - a) * q / n, o + r.uniform(-.01, .01), h + (r.uniform(-.03, .015) if 0 < q < n else 0)) for q in range(n + 1)]; f.tube(P_, [.085 + r.uniform(-.012, .012) for _ in P_], (.60, .53, .49), 7, STEEL, True)
    for x in np.arange(a + .5, b - .2, 1.25): f.tube([(x - .02, o, h - .005), (x + .02, o, h - .005)], .098, (.05, .05, .05), 7, PLAIN)
def roundsign(f, x, F, word):
    f.tube([(x, F + .12, 3.98), (x, F - .14, 4.18), (x, F - .42, 4.14), (x, F - .5, 4.02)], .014, (.55, .57, .58), 5); c = f.p(x, F - .5, 3.75); n = 14; k = [t / n * 6.2832 for t in range(n)]; X, Y, W, H = SHEET['at'][word]; r = .27
    for s in (1, -1):
        ring = [f.p(x + s * .055, F - .5 + math.cos(t) * r, 3.75 + math.sin(t) * r) for t in k]; m = -s if f.k * 1 else s
        fl = lambda t: math.cos(t) * s * 1.0; uv = [((X + W / 2 + fl(t) * W * .47) / SHEET['w'], (Y + H / 2 - math.sin(t) * H * .47) / SHEET['h']) for t in k]; fan(f.p(x + s * .055, F - .5, 3.75), ring, f.way(s, 0, 0), (1, 1, 1), LIT, 90, (((X + W / 2) / SHEET['w'], (Y + H / 2) / SHEET['h']), uv))
    for a, b, c in ((-.055, .055, (.76, .72, .64)), (-.016, .016, (.08, .11, .30))): q = r + (.003 if a > -.02 else 0); smooth([[f.p(x + s, F - .5 + math.cos(t) * q, 3.75 + math.sin(t) * q) for t in k] for s in (a, b)], [f.p(x + a, F - .5, 3.75), f.p(x + b, F - .5, 3.75)], c, n, STEEL)

# ---- what stands in front: counters, crates, cases. The goods themselves are laid on by the game from the shared picture sheets (GOODS)
def goods(f, name, x, o, h, w, d, tilt=0, **k): p = f.p(x, o, h); q = f.p(x, o - .1, h) - p; GOODS.append(dict(n=name, x=round(float(p[0]), 3), y=round(float(p[1]), 3), z=round(float(p[2]), 3), a=round(math.atan2(q[0], q[2]), 3), w=round(w, 3), d=round(d, 3), t=tilt, **k))
def buyer(f, x, o, seat=0):          # somebody who looks at the goods, or eats on a stool
    p = f.p(x, o, 0); q = f.p(x, 2, 0) - f.p(x, 1, 0); p[0] < -630.2 and BUYERS.append(dict(x=round(float(p[0]), 2), y=round(float(p[1] if seat else ground(p[0], p[2]) + .02), 2), z=round(float(p[2]), 2), yaw=round(math.atan2(q[0], q[2]), 3), **({'seat': seat} if seat else {})))
def crate(f, x, o, h, w, d, t, col, kind=PLAIN, tilt=0):          # an open box: four sides and a floor, leaning to the street by tilt
    a, b = o - d / 2, o + d / 2; y = lambda q: h + (q - a) * tilt; e = .018
    for A, B, n in (((-w / 2, a), (w / 2, a), (0, -1, 0)), ((w / 2, a), (w / 2, b), (1, 0, 0)), ((w / 2, b), (-w / 2, b), (0, 1, 0)), ((-w / 2, b), (-w / 2, a), (-1, 0, 0))):
        q = [(x + A[0], A[1], y(A[1])), (x + B[0], B[1], y(B[1])), (x + B[0], B[1], y(B[1]) + t), (x + A[0], A[1], y(A[1]) + t)]; l = math.hypot(A[0] - B[0], A[1] - B[1]); f.quad(q, n, col, kind, [(0, 0), (l, 0), (l, t), (0, t)], 0, n[1] < 0) if n[1] < 0 else f.quad(q, (-n[0], -n[1], 0), col, kind, [(0, 0), (l, 0), (l, t), (0, t)])
        i = (n[0] * -e, n[1] * -e); f.quad([q[3], q[2], (q[2][0] + i[0], q[2][1] + i[1], q[2][2]), (q[3][0] + i[0], q[3][1] + i[1], q[3][2])], (0, 0, 1), col, kind)
def tub(f, x, o, h, r, t, col, flare=.8, n=10):          # a round basin
    c0, c1 = f.p(x, o, h), f.p(x, o, h + t); ring = lambda c, q: [c + np.array([math.cos(k / n * 6.2832), 0, math.sin(k / n * 6.2832)]) * q for k in range(n)]; A, B = ring(c0, r * flare), ring(c1, r); smooth([A, B], [c0, c1], col, n, PLAIN); smooth([A, B], [c0, c1], tuple(v * .85 for v in rgb(col)), n, PLAIN, True)
def stool(f, x, o): c = f.p(x, o, .46); n = 12; ring = lambda y, r: [f.p(x, o, y) + np.array([math.cos(k / n * 6.2832) * r, 0, math.sin(k / n * 6.2832) * r]) for k in range(n)]; smooth([ring(.42, .16), ring(.47, .165)], [f.p(x, o, .42), f.p(x, o, .47)], (.24, .09, .05), n, PLAIN); fan(f.p(x, o, .475), ring(.47, .165), (0, 1, 0), (.30, .12, .06), WOOD); [f.tube([(x + a * .13, o + b * .13, -.1), (x + a * .09, o + b * .09, .43)], .011, (.12, .12, .12), 3) for a in (-1, 1) for b in (-1, 1)]; f.tube([(x + math.cos(t) * .115, o + math.sin(t) * .115, .2) for t in np.arange(7) / 6 * 6.2832], .007, (.12, .12, .12), 3)
def tarp(f, x0, x1, o0, o1, h, col):
    M.part = 'shut'; n = max(2, round((x1 - x0) / .7)); r = random.Random(int(abs(f.sc * 10))); H = [[h + r.uniform(-.03, .07) for _ in range(3)] for _ in range(n + 1)]; O = [o0 - .04, (o0 + o1) / 2, o1 + .02]
    for q in range(n):
        u, v = x0 + (x1 - x0) * q / n, x0 + (x1 - x0) * (q + 1) / n
        for k in (0, 1): f.quad([(u, O[k], H[q][k]), (v, O[k], H[q + 1][k]), (v, O[k + 1], H[q + 1][k + 1]), (u, O[k + 1], H[q][k + 1])], (0, 0, 1), col, CLOTH, [(u, O[k]), (v, O[k]), (v, O[k + 1]), (u, O[k + 1])])
        f.quad([(u, O[0] - .05, .12), (v, O[0] - .05, .12), (v, O[0], H[q + 1][0]), (u, O[0], H[q][0])], (0, -1, 0), col, CLOTH, [(u, 0), (v, 0), (v, h), (u, h)])
    M.part = 'all'
def case(f, x0, x1, o0, o1, stripe, red=False):          # a cooled show case: white foot with a stripe, bent glass, a lit shelf
    w = x1 - x0; f.box(x0, x1, o0 + .05, o1, .08, .74, (.80, .81, .80), STEEL, 'bu'); f.box(x0 + .03, x1 - .03, o0 + .12, o1, -.3, .08, (.09, .09, .09), PLAIN, 'btu'); f.quad([(x0, o0 + .045, .50), (x1, o0 + .045, .50), (x1, o0 + .045, .60), (x0, o0 + .045, .60)], (0, -1, 0), stripe); f.quad([(x0, o0 + .045, .70), (x1, o0 + .045, .70), (x1, o0 + .045, .735), (x0, o0 + .045, .735)], (0, -1, 0), GALV, STEEL)
    C = [(o0 + .05, .74), (o0 + .03, .92), (o0 + .10, 1.07), (o0 + .25, 1.17)]; f.box(x0, x1, o0 + .25, o1, 1.16, 1.20, (.82, .83, .82), STEEL, 'b'); f.quad([(x0, o1 - .02, .74), (x1, o1 - .02, .74), (x1, o1 - .02, 1.17), (x0, o1 - .02, 1.17)], (0, -1, 0), (.55, .60, .61), STEEL)
    f.quad([(x0 + .04, o0 + .30, 1.155), (x1 - .04, o0 + .30, 1.155), (x1 - .04, o0 + .36, 1.155), (x0 + .04, o0 + .36, 1.155)], (0, 0, -1), (1, .32, .25) if red else (1, .97, .9), GLOW, None, 200); m, _ = divmod(w, 1.0)
    for a in np.arange(x0 + .4, x1, .9): LAMPS.append((*f.p(a, o0 + .33, 1.14), .25))
    for (a, h), (b, k) in zip(C, C[1:]): n = max(1, round(w / 1.4)); [f.quad([(x0 + w * q / n, a, h), (x0 + w * (q + 1) / n, a, h), (x0 + w * (q + 1) / n, b, k), (x0 + w * q / n, b, k)], (0, -1, .2), (.75, .85, .85), GLASS, [(x0 + w * q / n, h), (x0 + w * (q + 1) / n, h), (x0 + w * (q + 1) / n, k), (x0 + w * q / n, k)], 26) for q in range(n)]
    for x in (x0, x1): f.quad([(x, o0 + .05, .74), (x, o1, .74), (x, o1, 1.17), (x, o0 + .2, 1.14)], (x - (x0 + x1) / 2, 0, 0), (.75, .85, .85), GLASS, None, 34); f.tube([(x, a, h) for a, h in C], .012, GALV, 4)
KRAFT, PLY, BLUEP, GREENP, REDP, WHITEP, YELP = (.50, .36, .21), (.58, .43, .26), (.07, .20, .45), (.06, .30, .16), (.50, .06, .05), (.80, .80, .78), (.72, .52, .06)
VISIT = [(-709.2, 'S'), (-721.1, 'N'), (-677.7, 'S'), (-682.8, 'S'), (-727, 'S'), (-686.7, 'S'), (-720.5, 'S')]          # the shops of the lunch box: visit/seochon.js puts their people there
def stand(i, f, trade, w, d, F, r):
    side, x0, x1 = SHOPS[i][:3]
    X0, X1 = -w + .12, w - .12; near = d < 2.88; o1 = d - .12 if near else 2.52; o0 = o1 - .80; solid = lambda a, b, p, q, h: SOLID.append(['box', *[round(float(v), 2) for c in ((a, p), (b, p), (b, q), (a, q)) for v in f.p(c[0], c[1], 0)[[0, 2]]], h]); who = []
    visit = any(side == q and x1 < v < x0 for v, q in VISIT)
    def man(x, o=None, **k):
        if visit: return
        p = f.p(x, d - .26 if o is None else o, 0); g = max(ground(p[0], p[2]), p[1]); q = f.p(x, 1, 0) - f.p(x, 2, 0); PEOPLE.append(dict(id=f'{f.e > 0 and "n" or "s"}{i}{len(who) or ""}', x=round(float(p[0]), 2), y=round(g, 2), z=round(float(p[2]), 2), yaw=round(math.atan2(q[0], q[2]), 3), trade=TRADE.get(trade, trade if trade in ('fish', 'greens', 'fruit', 'dried', 'cloth') else 'goods'), **k)); who.append(1)
    gap = .62 if near else 0          # a narrow place: the merchant stands beside the goods, in the opening
    if trade in ('greens', 'fruit', 'dried', 'eggs', 'salt', 'kimchi', 'soup'):
        a, b = X0, X1 - gap; T = {'greens': ['namul', 'lettuce', 'cabbage', 'pumpkin', 'carrot', 'onion', 'potato', 'chilli', 'radish', 'spring-onion', 'mushroom', 'sprouts'], 'fruit': ['apple', 'mandarin', 'pear', 'persimmon', 'strawberry', 'grape', 'banana', 'tomato'], 'dried': ['anchovy', 'squid', 'pollack', 'laver', 'kelp', 'shrimp-dry', 'nuts', 'jujube'], 'eggs': ['egg', 'tofu', 'fishcake', 'egg', 'laver', 'muk'], 'salt': ['bean', 'salt', 'sesame', 'rice', 'namul-dry', 'chilli-dry'], 'kimchi': ['kimchi', 'jeotgal', 'kimchi-radish', 'garlic', 'jeotgal', 'kimchi'], 'soup': ['muk', 'tofu', 'sikhye', 'tofu', 'muk']}[trade]; n = max(3, round((b - a) / (.62 if trade != 'fruit' else .7))); c = (b - a) / n; k0 = r.randrange(len(T))
        low, high = .34 + .04 * (i % 3), .62 + .05 * (i % 2); f.box(a, b, o0 - .02, o1 - .36, -.35, low, PLY if i % 3 else (.42, .44, .45), WOOD if i % 3 else STEEL, 'b'); f.box(a, b, o1 - .36, o1, -.35, high, PLY if i % 3 else (.42, .44, .45), WOOD if i % 3 else STEEL, 'b')
        for q in range(n):
            for row, (o, h, dd) in enumerate(((o0 + .20, low, .42), (o1 - .19, high, .38))):
                x = a + c * (q + .5) + r.uniform(-.02, .02); col, kind = r.choice([(KRAFT, WOOD), (PLY, WOOD), (BLUEP, PLAIN), (GREENP, PLAIN), (YELP, PLAIN), (KRAFT, WOOD)] if trade in ('greens', 'fruit') else [(WHITEP, PLAIN), (REDP, PLAIN), (WHITEP, PLAIN), (KRAFT, WOOD)]); g = T[(k0 + q * 2 + row * 3) % len(T)]
                if trade in ('kimchi', 'salt') and (q + row) % 2: tub(f, x, o, h, c * .44, .15, r.choice([REDP, (.72, .72, .70), (.62, .30, .08)])); goods(f, g, x, o, h + .10, c * .74, c * .74, 0, r=1)
                else: crate(f, x, o, h + .01, c * .93, dd * .94, .11, col, kind, .16); goods(f, g, x, o, h + .045, c * .9, dd * .9, .16, **({'b': 1} if row else {}))
                if r.random() < .4: f.pic(f'price{r.randrange(6)}', x - .07, x + .07, h + .22, h + .31, o + .06); f.quad([(x - .005, o + .065, h + .08), (x + .005, o + .065, h + .08), (x + .005, o + .065, h + .24), (x - .005, o + .065, h + .24)], (0, -1, 0), (.8, .8, .8))
        solid(a, b, o0, o1, high + .15); tarp(f, a, b, o0, o1, high + .2, [(.10, .20, .42), (.45, .46, .46), (.38, .20, .08), (.12, .30, .22)][i % 4]); man((X1 - .3) if near else r.uniform(-.6, .6))
    elif trade in ('banchan', 'case', 'gimbap', 'jeon', 'tteok', 'dumpling', 'herb', 'gim', 'chicken', 'butcher', 'boxes'):
        glass = trade in ('case', 'chicken', 'butcher', 'boxes', 'tteok') or trade == 'banchan' and i % 2; meat = trade in ('butcher', 'boxes', 'chicken'); a, b = X0, X1 - gap; T = {'banchan': ['japchae', 'namul-dish', 'jorim', 'anchovy-fried', 'kimchi', 'egg-roll', 'braised'], 'gimbap': ['gimbap', 'gimbap', 'yubu', 'egg-roll', 'gimbap'], 'jeon': ['jeon', 'pumpkin-jeon', 'jeon-kimchi', 'jeon', 'donggeurang'], 'tteok': ['songpyeon', 'injeolmi', 'sirutteok', 'garae', 'jeolpyeon'], 'dumpling': ['mandu', 'mandu', 'donkatsu', 'jjinppang'], 'herb': ['ginseng', 'jujube', 'bellflower', 'honey'], 'gim': ['laver', 'laver', 'laver'], 'chicken': ['chicken', 'duck', 'chicken'], 'butcher': ['beef', 'pork', 'samgyeop', 'bulgogi'], 'boxes': ['beef', 'bulgogi', 'pork', 'samgyeop']}; T['case'] = T['banchan'] + ['jeon', 'kkakdugi']; T = T[trade]; k0 = r.randrange(len(T))
        if glass:
            case(f, a, b, o0, o1, [(.62, .06, .05), (.06, .25, .50), (.08, .36, .20)][i % 3], meat); n = max(3, round((b - a) / .46)); c = (b - a) / n
            for q in range(n):
                for row in (0, 1): x = a + c * (q + .5); o = o0 + .25 + row * .30; crate(f, x, o, .75 + row * .05, c * .9, .27, .05, (.62, .64, .65), STEEL, .1); goods(f, T[(k0 + q + row * 2) % len(T)], x, o, .775 + row * .05, c * .86, .25, .1, **({'b': 1} if row else {}))
            f.pic('member', b - .42, b - .14, 1.21, 1.50, o0 + .5, par=0); h = 1.2
        else:
            h = .80; f.box(a, b, o0 + .04, o1, -.35, h, [(.62, .44, .22), (.40, .25, .13), (.74, .70, .60)][i % 3], [WOOD, WOOD, PLAIN][i % 3], 'b'); f.box(a - .02, b + .02, o0, o1 + .02, h, h + .035, (.66, .68, .69), STEEL, 'bu'); n = max(3, round((b - a) / .52)); c = (b - a) / n
            for q in range(n):
                for row in (0, 1):
                    x = a + c * (q + .5) + r.uniform(-.02, .02); o = o0 + .20 + row * .37; g = T[(k0 + q * 2 + row) % len(T)]
                    if (q + row + i) % 3 == 0: tub(f, x, o, h + .035, min(c, .4) * .47, .09, [(.82, .81, .77), (.46, .10, .05), (.82, .81, .77), (.10, .28, .52)][(q + i) % 4], .68); goods(f, g, x, o, h + .095, min(c, .4) * .80, min(c, .4) * .80, 0, r=1)
                    else: crate(f, x, o, h + .036, c * .88, .32, .055, (.62, .64, .65) if (q + row) % 2 else WHITEP, STEEL, .06); goods(f, g, x, o, h + .062, c * .84, .30, .06)
            if trade in ('jeon', 'gimbap'): f.quad([(a, o0 + .02, h + .035), (b, o0 + .02, h + .035), (b, o0 + .06, h + .34), (a, o0 + .06, h + .34)], (0, -1, 0), (.75, .85, .85), GLASS, None, 24); f.tube([(a, o0 + .06, h + .34), (b, o0 + .06, h + .34)], .01, GALV, 4)
            for q in range(int((b - a - .9) / .52)):          # posters along the front of the counter
                if r.random() < .75 and trade in PIN: x = a + .8 + q * .52; j = r.uniform(-.03, .03); f.pic(f'poster{r.choice(PIN[trade])}', x - .16 + j, x + .16 + j, .26 + j, .67 + j, o0 + .03)
            f.pic(slip(r, trade), a + .15, a + .60, .30, .58, o0 + .03); f.pic('member', b - .5, b - .2, .26, .60, o0 + .03)
        solid(a, b, o0, o1, h); tarp(f, a, b, o0, o1, h + .05, [(.50, .51, .50), (.10, .20, .42), (.45, .40, .30)][i % 3]); man((X1 - .3) if near else -w * .35)
        if W2(w) > 5.2 and not near: man(w * .45)
    elif trade == 'tteokbokki':          # the griddles with stools in front, as people know this market
        a, b = X0, X1 - .1; h = .86; o0 = 1.72; o1 = 2.56; f.box(a, b, o0 + .14, o1, -.35, h, (.30, .19, .11), WOOD, 'b'); f.box(a - .02, b, o0 - .02, o1, h, h + .045, (.60, .44, .25), WOOD, 'bu'); n = 3; c = (b - a) / 4
        for q in range(4):
            x = a + c * (q + .5)
            if q < 3: p = f.p(x, o0 + .50, h + .05); tub(f, x, o0 + .50, h + .045, .33, .05, (.05, .048, .045), .9, 18); fan(f.p(x, o0 + .5, h + .055), [f.p(x, o0 + .5, h + .055) + np.array([math.cos(t / 14 * 6.2832) * .31, 0, math.sin(t / 14 * 6.2832) * .31]) for t in range(14)], (0, 1, 0), (.035, .03, .028), STEEL); goods(f, ['tteokbokki-soy', 'tteokbokki', 'tteokbokki-soy'][q], x + (.0 if q else -.04), o0 + .5, h + .06, .46, .46, 0, r=1)
            else: crate(f, x, o0 + .45, h + .046, c * .8, .5, .07, (.62, .64, .65), STEEL); goods(f, 'jeon', x, o0 + .45, h + .08, c * .76, .46)
        for q in range(max(3, int((b - a) / .78))): stool(f, a + .4 + q * .78, o0 - .22); q in (1, 2, 4) and buyer(f, a + .4 + q * .78, o0 - .22, .47)
        f.tube([(a + .1, o0 + .12, h + .045), (a + .1, o0 + .12, h + .25)], .035, (.72, .10, .06), 7, PLAIN, True); f.tube([(b - .15, o0 + .2, h + .045), (b - .15, o0 + .2, h + .19)], .05, GALV, 8, STEEL, True); solid(a, b, o0, o1, h); tarp(f, a, b, o0, o1, h + .1, (.10, .20, .42)); man(-w * .3, 2.95); man(w * .5, 2.95)
    elif trade == 'fish':
        a, b = X0, X1 - gap; f.box(a, b, o0, o1, -.35, .58, (.55, .57, .58), STEEL, 'b'); n = max(3, round((b - a) / .62)); c = (b - a) / n; T = ['mackerel', 'hairtail', 'croaker', 'squid-fresh', 'clam', 'shrimp']
        for q in range(n):
            for row in (0, 1):
                x = a + c * (q + .5); o = o0 + .2 + row * .4
                if (q * 2 + row + i) % 5 in (1, 4): tub(f, x, o - .02, .585 + row * .08, .20, .10, [(.50, .12, .05), (.05, .22, .50), (.80, .80, .78), (.40, .09, .05)][(q + row) % 4], .74, 12); goods(f, T[3 + (q + row) % 3], x, o - .02, .665 + row * .08, .35, .35, 0, r=1)
                else: crate(f, x, o, .585 + row * .06, c * .95, .38, .08, WHITEP if (q + row) % 4 else (.10, .30, .58), PLAIN, .16); goods(f, T[(q + row * 3) % 6], x, o, .62 + row * .06, c * .9, .35, .16)
        solid(a, b, o0, o1, .8); tarp(f, a, b, o0, o1, .8, (.10, .20, .42)); man(X1 - .3 if near else 0)
    elif trade in ('grain', 'mill'):
        a, b = X0, X1 - gap; n = max(3, round((b - a) / .5)); c = (b - a) / n; T = ['rice', 'bean', 'sesame', 'redbean', 'chilli-powder', 'barley', 'millet', 'blackbean']; f.box(a, b, o0 + .4, o1, -.35, .42, (.26, .10, .06), WOOD, 'b'); f.box(a, b, o0, o0 + .4, -.35, .22, (.26, .10, .06), WOOD, 'b')
        for q in range(n):
            for row in (0, 1): x = a + c * (q + .5); o = o0 + .2 + row * .4; h = .23 + row * .20; crate(f, x, o, h, c * .96, .39, .15, (.30, .09, .05), WOOD, .12); goods(f, T[(q + row * 3 + i) % 8], x, o, h + .09, c * .9, .35, .12); (f.pic(f'price{(q + row) % 6}', x - .07, x + .07, h + .24, h + .33, o + .05) if (q + row) % 2 else None)
        solid(a, b, o0, o1, .75); tarp(f, a, b, o0, o1, .72, (.45, .46, .46)); man(X1 - .3 if near else w * .4)
    elif trade in ('shoes', 'clothes', 'cloth', 'bags', 'bedding', 'pots', 'plastics', 'craft'):          # racks and shelves: standing pictures of goods
        o0 = max(o0, 1.26); a, b = X0, X1 - .75; T = {'shoes': ['shoes', 'shoes2'], 'clothes': ['rack', 'dress', 'rack2'], 'cloth': ['underwear', 'socks', 'shirt'], 'bags': ['bags', 'umbrella', 'bags2'], 'bedding': ['bedding', 'bedding2'], 'pots': ['pots', 'bowls', 'pots2'], 'plastics': ['basins', 'plastics', 'basins2'], 'craft': ['gifts', 'gifts2']}[trade]; n = max(2, round((b - a) / 1.0)); c = (b - a) / n
        for q in range(n):
            x = a + c * (q + .5); g = T[q % len(T)]; hang = trade in ('clothes',)
            if hang: f.tube([(x - c * .45, o0 + .4, -.2), (x - c * .45, o0 + .4, 1.62), (x + c * .45, o0 + .4, 1.62), (x + c * .45, o0 + .4, -.2)], .014, GALV, 5); goods(f, g, x, o0 + .4, .42, c * .86, 1.18, up=1)
            else: f.box(x - c * .48, x + c * .48, o0 + .3, o1, -.35, .30, PLY if q % 2 else (.5, .5, .5), WOOD if q % 2 else STEEL, 'b'); goods(f, g, x, o0 + .56, .30, c * .94, 1.0, up=1); goods(f, g + '-flat', x, o0 + .02, .30, c * .9, .5, .3)
            if not hang: f.box(x - c * .47, x + c * .47, o0 - .24, o0 + .29, -.35, .26, PLY, WOOD, 'b')
        solid(a, b, o0 - .2, o1, 1.2); tarp(f, a, b, o0 - .22, o1, 1.32 if trade != 'clothes' else 1.5, (.38, .42, .47)); man(X1 - .32, d - .35 if not near else o1 - .2)
    else:          # restaurants, repair shops: a bench, a menu stand, a gas range with a pot
        if trade in ('diner', 'grill', 'temple'):
            x = -w * .55; f.box(x - .45, x + .45, o1 - .55, o1, -.35, .72, (.60, .62, .63), STEEL, 'b'); tub(f, x - .2, o1 - .28, .73, .19, .26, GALV, 1, 14); tub(f, x + .22, o1 - .28, .73, .17, .2, GALV, 1, 14); goods(f, 'soup', x - .2, o1 - .28, .95, .33, .33, 0, r=1); goods(f, 'soup', x + .22, o1 - .28, .89, .3, .3, 0, r=1); solid(x - .45, x + .45, o1 - .55, o1, .95); f.box(w * .25, w * .8, o1 - .42, o1 - .36, .05, 1.05, (.2, .2, .2), STEEL); f.pic(menu(r, trade), w * .25 + .02, w * .8 - .02, .12, 1.0, o1 - .43); f.tube([(w * .3, o1 - .3, -.1), (w * .3, o1 - .3, .4)], .015, DARK, 4); man(-w * .5 if not near else 0, d - .26 if not near else o1 - .1)
        elif trade == 'wood': f.box(X0, X1, o0 + .1, o1 + .2, -.3, .40, (.40, .26, .14), WOOD, 'b'); solid(X0, X1, o0 + .1, o1 + .2, .4); man(X1 - .5, o1 - .3, seat=.40)
        else: f.box(-w * .6, w * .1, o1 - .4, o1, .40, .45, (.42, .28, .15), WOOD); [f.box(x - .03, x + .03, o1 - .38, o1 - .05, -.3, .40, (.2, .2, .2), STEEL) for x in (-w * .55, w * .05)]; solid(-w * .6, w * .1, o1 - .4, o1, .45); man(w * .5, d - .3)
def W2(w): return 2 * w
FOOD = {'diner', 'grill', 'jeon', 'tteokbokki', 'gimbap', 'dumpling', 'soup', 'banchan', 'case', 'tteok', 'temple'}
def clutter(i, f, trade, w, d, F, r):          # what gathers round a shop: a bare tube under the ceiling, cartons, menus, clothes hung out
    room = d - F; a = min(1.2, w * .8)
    for x in ([-w * .5, w * .5] if w > 2 else [0]):
        o = F + max(.18, room * .5); f.box(x - a / 2, x + a / 2, o - .05, o + .05, 2.56, 2.61, (.75, .75, .73), PLAIN, 'tu'); f.quad([(x - a / 2, o - .03, 2.555), (x + a / 2, o - .03, 2.555), (x + a / 2, o + .03, 2.555), (x - a / 2, o + .03, 2.555)], (0, 0, -1), (1, .97, .90), GLOW, None, 220)
        for q in (-.3, .3): LAMPS.append((*f.p(x + q * a, o - .04, 2.5), .55))
    if room > .75 and trade not in ('tteokbokki', 'temple', 'salon', 'tailor'):          # cartons and foam boxes by the jambs
        for e in ((-1, 1) if r.random() < .5 else (r.choice((-1, 1)),)):
            h = -.02; x = e * (w - .42)
            for k in range(r.randint(2, 4)):
                bw, bd, bh = r.uniform(.36, .52), r.uniform(.3, .4), r.uniform(.2, .32); c = (.80, .81, .80) if trade in ('fish', 'butcher', 'chicken', 'boxes') or r.random() < .25 else (r.uniform(.44, .56), r.uniform(.31, .38), .20); q = x + r.uniform(-.04, .04)
                f.box(q - bw / 2, q + bw / 2, d - .16 - bd, d - .16, h, h + bh, c, PLAIN, 'bu'); f.quad([(q - .03, d - .163 - bd, h + bh * .45), (q + .03, d - .163 - bd, h + bh * .45), (q + .03, d - .163 - bd, h + bh), (q - .03, d - .163 - bd, h + bh)], (0, -1, 0), tuple(v * .8 for v in c)); h += bh + .004
    if trade in FOOD:          # menus in a row under the board
        n = max(2, int(w * 2 / .62)); h = 2.02 + r.random() * .06
        for q in range(n):
            if r.random() < .5: continue
            x = -w + .1 + (2 * w - .2) * (q + .5) / n; L = MENUS[MENU.get(trade, 'diner')]; c = MENU.get(trade, 'diner'); f.pic(f'menu-{c}{(q + i) % len(L)}', x - .19, x + .19, h, h + .51, F + .16, LIT, par=70); f.quad([(x - .2, F + .165, h - .01), (x + .2, F + .165, h - .01), (x + .2, F + .165, h + .52), (x - .2, F + .165, h + .52)], (0, 1, 0), (.5, .5, .48))
    if trade in ('clothes', 'cloth', 'bags', 'bedding'):          # hung out over the counter
        n = max(2, int(w * 2 / 1.05)); g = {'clothes': 'dress', 'cloth': 'shirt', 'bags': 'umbrella', 'bedding': 'rack2'}[trade]; f.tube([(-w + .1, F + .08, 2.44), (w - .1, F + .08, 2.44)], .012, GALV, 4)
        for q in range(n): x = -w + .1 + (2 * w - .2) * (q + .5) / n; goods(f, g, x, F + .08, 1.62, 1.0, .8, up=1)

def center(f, w, d):          # the customer centre: a bare concrete storey over a sunken front with brick, an old map and wide glass
    n = 8
    for q in range(n): u, v = -w + 2 * w * q / n, -w + 2 * w * (q + 1) / n; f.quad([(u, d - .1, 2.72), (v, d - .1, 2.72), (v, d - .1, 5.1), (u, d - .1, 5.1)], (0, -1, 0), (.68, .68, .66), CONCRETE, [(u, 0), (v, 0), (v, 2.4), (u, 2.4)], 200); f.quad([(u, d - .1, 2.72), (v, d - .1, 2.72), (v, d, 2.70), (u, d, 2.70)], (0, 0, -1), (.3, .3, .3))
    f.box(-w, w, d - .32, d - .1, 2.72, 2.86, (.20, .21, .22), STEEL, 'b'); f.pic('center', -3.0, -.1, 2.95, 3.5, d - .12, LIT, par=120)
    parts = [(-w, -4.4, 'brick'), (-4.4, .6, 'map'), (.6, 1.4, 'brick'), (1.4, w - .4, 'glass'), (w - .4, w, 'brick')]
    for a, b, k in parts:
        if k == 'brick' or k == 'map':
            n = max(1, round((b - a) / 1.2)); [f.quad([(a + (b - a) * q / n, d, -.3), (a + (b - a) * (q + 1) / n, d, -.3), (a + (b - a) * (q + 1) / n, d, 2.72), (a + (b - a) * q / n, d, 2.72)], (0, -1, 0), (.46, .22, .13), BRICK, [(a + (b - a) * q / n, -.3), (a + (b - a) * (q + 1) / n, -.3), (a + (b - a) * (q + 1) / n, 2.72), (a + (b - a) * q / n, 2.72)]) for q in range(n)]
        if k == 'map': f.box(a + .15, b - .15, d - .06, d, .62, 2.28, (.16, .12, .08), WOOD, 'b'); f.pic('oldmap', a + .2, b - .2, .67, 2.23, d - .065, LIT, par=60)
        if k == 'glass':
            n = 4
            for q in range(n): u, v = a + (b - a) * q / n, a + (b - a) * (q + 1) / n; f.quad([(u, d, -.3), (v, d, -.3), (v, d, 2.72), (u, d, 2.72)], (0, -1, 0), ((b - a) / 12, ROOMS['table'] / 8 + 1 / 16, 1), ROOM, [(u - a, -.3), (v - a, -.3), (v - a, 2.72), (u - a, 2.72)], 200); f.box(u - .03, u + .03, d - .06, d, -.2, 2.72, (.14, .15, .16), STEEL, 'btu'); f.quad([(u, d - .03, 0), (v, d - .03, 0), (v, d - .03, 2.7), (u, d - .03, 2.7)], (0, -1, 0), (.7, .8, .8), GLASS, None, 36); f.box(u, v, d - .05, d, 2.1, 2.16, (.14, .15, .16), STEEL, 'blr')
    f.pic('note2', .75, 1.2, 1.3, 1.62, d - .02); f.pic('member', .8, 1.15, .85, 1.22, d - .02)
    for x in (-5.4, -2.2, 1.0, 4.0): f.lamp(x, 2.35, 2.3, .17, .45)
    g = Side(s_of(-702), 1); g.box(-1.5, 1.5, 1.66, 2.26, -.35, .82, (.24, .14, .07), WOOD, 'b'); g.box(-1.56, 1.56, 1.6, 2.3, .82, .86, (.42, .28, .15), WOOD, 'b'); g.pic('coin0', -.95, .95, .44, .78, 1.65); g.pic('coin1', -1.42, -.04, .12, .38, 1.65); g.pic('coin2', .04, 1.42, .12, .38, 1.65)
    for x in (-1.45, 1.45): g.box(x - .03, x + .03, 2.2, 2.26, .86, 2.08, (.24, .14, .07), WOOD)
    g.box(-1.5, 1.5, 2.2, 2.26, 1.72, 2.12, (.24, .14, .07), WOOD); g.pic('coin0', -1.4, .1, 1.78, 2.06, 2.19, LIT, par=90); g.pic('coin3', .15, 1.42, 1.80, 2.04, 2.19); g.lamp(-.7, 1.7, 1.95 + .3, .16, .5); g.lamp(.7, 1.7, 2.25, .16, .5)
    for x in (-705.6, -708.4, -711.2):          # tables and benches for the lunch box
        g = Side(s_of(x), 1); g.box(-.95, .95, 1.76, 2.38, .70, .74, (.52, .36, .20), WOOD)
        for a in (-.8, .8): g.box(a - .035, a + .035, 1.82, 2.32, -.3, .70, (.34, .21, .11), WOOD, 'tu')
        for o in (1.47, 2.67):
            g.box(-.95, .95, o - .14, o + .14, .41, .45, (.48, .32, .17), WOOD)
            for a in (-.75, .75): g.box(a - .03, a + .03, o - .11, o + .11, -.3, .41, (.34, .21, .11), WOOD, 'tu')

def alleys():          # the ways out at the sides: a low lintel with green words, dark walls of the houses beside it
    for i, (side, x0, x1, word) in enumerate(ALLEYS):
        a, b = s_of(x0), s_of(x1); f = Side((a + b) / 2, 1 if side == 'N' else -1); w = (b - a) / 2; d = 2.62
        f.box(-w, w, d, d + .12, 3.0, 3.9, (.25, .27, .26), STEEL, 'b'); f.box(-w, w, d - .14, d, 2.72, 2.76, (.5, .5, .5), STEEL, 'b'); f.pic(f'alley{i}', -w, w, 2.76, 3.78, d - .14, LIT, d, 60, 1)
        f.quad([(-w, d + .1, 3.0), (w, d + .1, 3.0), (w, d + 1.2, 3.1), (-w, d + 1.2, 3.1)], (0, 0, -1), (.3, .31, .31), SHUTTER, [(-w, 0), (w, 0), (w, 1.1), (-w, 1.1)])
        for x in (-w, w): f.quad([(x, d - .02, -.3), (x, d + 1.1, -.3), (x, d + 1.1, 3.05), (x, d - .02, 3.05)], (-x, 0, 0), (.44, .40, .36), CONCRETE, [(0, -.3), (1.1, -.3), (1.1, 3.05), (0, 3.05)])
def under():          # what hangs below the boards: banners, printed strips, small house plates
    for i, (side, x, long, high, *_) in enumerate(UNDER):
        f = Side(s_of(x), 1 if side == 'N' else -1); w = long / 2; o = min(2.60, wall(side, x + w * .6, x - w * .6) - .10) + (-.03 if i % 2 else .015); h = 2.70 - high; f.box(-w, w, o, o + .02, h, h + high, (.55, .54, .50), PLAIN, 'fb'); f.pic(f'under{i}', -w, w, h, h + high, o - .001)
        for q in (-w * .9, w * .9): f.tube([(q, o, h + high), (q, o + .03, 2.76)], .005, (.3, .3, .3), 3)
def uprights():
    for i, (side, x, t, g, k, form) in enumerate(UPRIGHTS):
        f = Side(s_of(x), 1 if side == 'N' else -1); d = wall(side, x - .3, x + .3); o = min(2.18, d - .45) if form != 'front' else 1.42; w = .21; h0, h1 = (1.3, 2.98) if form == 'boxes' else (.12, 1.72); nm = f'upright{i}'; n = len(t) if form == 'boxes' else 1; w = .17 if n > 1 else w; (X, Y), (X1, _), _, (_, Y1) = rect(nm, .5)
        if n > 1: h0 = 2.98 - n * .42
        for j in range(n):          # single lit boxes one above the other, or one tall case
            a, b = h1 - (h1 - h0) * (j + 1) / n + (.025 if n > 1 else 0), h1 - (h1 - h0) * j / n; v0, v1 = Y1 + (Y - Y1) * (.035 + .93 * (j + 1) / n if n > 1 else 1), Y1 + (Y - Y1) * (.035 + .93 * j / n if n > 1 else 0); f.box(-.09, .09, o - w - .015, o + w + .015, a - .012, b + .012, (.10, .10, .11) if n > 1 else (.5, .5, .5), STEEL)
            for s in (1, -1): q = [(s * .095, o - w, a), (s * .095, o + w, a), (s * .095, o + w, b), (s * .095, o - w, b)]; u = [(X, v0), (X1, v0), (X1, v1), (X, v1)]; f.quad(q, (s, 0, 0), (1, 1, 1), LIT, u if s > 0 else [u[1], u[0], u[3], u[2]], 200)
        if form != 'boxes': SOLID.append(['post', *[round(float(v), 2) for v in f.p(0, o, 0)[[0, 2]]], .2]); f.box(-.16, .16, o - .22, o + .22, -.3, .11, (.12, .12, .12))
def cloths():
    spots = [(-652 - k * 5.4, k) for k in range(19)] + [(-634, 21), (-641, 22), (-772, 25), (-781, 27), (-790, 29), (-803, 31), (-812, 32)]
    for x, k in spots:
        s = s_of(x) + (k * 37 % 10 - 5) * .12; r = random.Random(k); nm = f'cloth{[0, 5, 1, 3, 2, 5, 0, 4, 1, 5, 3][k % 11]}'; long = 1.45 if nm != 'cloth5' else 1.25; hh = 4.72 + r.uniform(-.12, .1); sag = .42 + r.uniform(-.08, .1); A = rect(nm, 1); n = 8; m = 3
        q = lambda u, v: P(s + (v - .5) * long * (1 - .12 * math.sin(u * math.pi)), (u - .5) * 4.86, hh - sag * 4 * u * (1 - u) + .06 * math.sin(v * 3.1 + k) - .10 * (v - .5) * (1 if k % 2 else -1) * 2)
        for i in range(n):
            for j in range(m):
                a, b, c, d = i / n, (i + 1) / n, j / m, (j + 1) / m; uv = lambda u, v: (A[0][0] + (A[1][0] - A[0][0]) * u, A[0][1] + (A[3][1] - A[0][1]) * v); M.face([q(a, c), q(b, c), q(b, d), q(a, d)], (0, -1, 0), (1, 1, 1), CLOTH, [uv(a, c), uv(b, c), uv(b, d), uv(a, d)], 255, True)
        for e in (1, -1): f = Side(s, e); [f.tube([(z, 2.42, hh + .0), (z, 2.62, hh + .18)], .006, (.7, .66, .5), 3) for z in (-long * .45, long * .45)]
def strings():          # small bulbs on a wire, from one side to the other
    for k, x in enumerate(np.arange(-629, -818, -6.3)):
        s = s_of(x); q = [(s + .9 * (-1) ** k * (t * 2 - 1), (t - .5) * 4.9, 4.42 - .30 * 4 * t * (1 - t)) for t in np.linspace(0, 1, 8)]; Side(0, -1).tube([(a, -b, h) for a, b, h in q], .006, (.06, .06, .06), 3)
        for a, b, h in q[1:-1]:
            c = P(a, b, h - .075); T = [c + np.array(v) * .032 for v in ((1, 0, 0), (0, 0, 1), (-1, 0, 0), (0, 0, -1))]
            for i in range(4): [M.face([T[i], T[(i + 1) % 4], c + np.array([0, y, 0])], T[i] + T[(i + 1) % 4] - 2 * c, (1, .84, .55), GLOW, None, 255) for y in (.05, -.045)]
        LAMPS.append((*P(s, 0, 4.0), .7))
def floor():
    a, b = s_of(-625.5), s_of(-822.5); n = round((b - a) / 1.0); O = [-4.0, -3.1, -2.1, -1.05, 0, 1.05, 2.1, 3.1, 4.0]
    for i in range(n):
        s0, s1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        x = float(at((s0 + s1) / 2)[0][0])
        for u, v in zip(O, O[1:]):
            q = []
            for s, o in ((s0, u), (s1, u), (s1, v), (s0, v)):
                lim = wall('N' if o > 0 else 'S', x - .5, x + .5) + .03; o2 = max(-lim, min(lim, o)); p = P(s, o2, 0); p[1] = ground(p[0], p[2]) + .022; q.append((p, (s % 12 if s < b else s % 12, o2)))
            s_ = [t[1][0] for t in q]; uv = [((t[1][0] if max(s_) - min(s_) < 6 or t[1][0] > 6 else t[1][0] + 12), t[1][1]) for t in q]; M.face([t[0] for t in q], (0, 1, 0), (.30, .275, .25), ASPHALT, uv)

def gate(x, out, east):          # a pointed arch of grey green steel with upright fins, white brush letters in front, an awning and a banner under it. out: the way it looks along s
    s = s_of(x); f = Side(s, -1) if out < 0 else Side(s, 1)          # seen from outside: x to the right, here across the street
    m, dr = at(s); right = -1 if out < 0 else 1          # looking in from the east (towards s+) north is on the right
    def Q(u, h, z=0): return P(s + out * z, -right * u * (1 if out > 0 else 1) * (1), h)          # u right as seen from outside, z out towards the viewer
    face = P(s + out, 0, 0) - P(s, 0, 0); face[1] = 0; GG, DK = (.50, .56, .54), (.11, .12, .12)
    def slab(a, b, w, z0, z1, col, kind=STEEL):          # a flat bar from a to b (u, h), w wide, z0 to z1 deep
        t = np.array(b) - np.array(a); l = np.hypot(*t); t = t / l; n = np.array([-t[1], t[0]]) * w / 2; A = [tuple(np.array(a) - n), tuple(np.array(b) - n), tuple(np.array(b) + n), tuple(np.array(a) + n)]; M.face([Q(*p, z1) for p in A], face, col, kind, [(0, 0), (l, 0), (l, w), (0, w)]); M.face([Q(*p, z0) for p in A], -face, col, kind)
        for i in (0, 1, 2, 3): p, q = A[i], A[(i + 1) % 4]; c = (np.array(p) + np.array(q)) / 2 - (np.array(a) + np.array(b)) / 2; M.face([Q(*p, z0), Q(*q, z0), Q(*q, z1), Q(*p, z1)], Q(*(np.array([0, 5]) + c), 0) - Q(0, 5, 0), col, kind)
    half, foot, peak = 2.95, 4.35, 7.95; T = np.linspace(0, 1, 9); curve = [(half * (1 - t ** 2.0), foot + (peak - foot) * t) for t in np.linspace(0, 1, 11) ** .72]
    for e in (1, -1):
        for a, b in zip(curve, curve[1:]): slab((e * a[0], a[1]), (e * b[0], b[1]), .34, -.42, .30, GG)
        slab((e * half, -.3), (e * half, foot + .1), .30, -.30, .16, (.42, .45, .44)); slab((e * (half + .24), 3.2), (e * (half + .24), foot), .10, -.2, .1, GG)
        for k, a in enumerate(np.linspace(.12, 2.55, 9)):          # fins, each as high as the arch leaves it
            hh = np.interp(-a, [-c[0] for c in curve], [c[1] for c in curve]) - .16; slab((e * a, 4.4), (e * a, hh), .055, -.16, .02, (.30, .36, .34))
        if east:
            for q in (.55, 1.15, 1.75): slab((e * q, 4.45), (0, min(7.4, 4.45 + 3.0 + q * .15 - (1.75 - q) * .9)), .06, -.05, .06, (.40, .46, .44))
    for a, b in zip(curve, curve[1:]):          # the dark sheet behind
        M.face([Q(-a[0], a[1], -.2), Q(a[0], a[1], -.2), Q(b[0], b[1], -.2), Q(-b[0], b[1], -.2)], face, DK, PLAIN); M.face([Q(-a[0], a[1], -.24), Q(a[0], a[1], -.24), Q(b[0], b[1], -.24), Q(-b[0], b[1], -.24)], -face, (.5, .52, .53), MILK, None, 60)
    u = rect('gate', 2); w, hh = (2.15, 5.10) if east else (1.95, 4.75); M.face([Q(-w, hh, .36), Q(w, hh, .36), Q(w, hh + w * .833, .36), Q(-w, hh + w * .833, .36)], face, (.95, .96, .94), LETTERS, u, 255)
    if not east: slab((-3.3, 4.32), (3.3, 4.32), .12, -.2, 1.2, (.40, .42, .42)); slab((-3.0, 5.0), (3.0, 5.0), .1, -.1, .08, GG)
    n = 5; aw = (.17, .175, .18)
    for k in range(n): u0, u1 = -2.75 + 5.5 * k / n, -2.75 + 5.5 * (k + 1) / n; M.face([Q(u0, 4.0, .18), Q(u1, 4.0, .18), Q(u1, 3.42, 1.35), Q(u0, 3.42, 1.35)], (0, 1, 0), aw, CLOTH, [(u0, 0), (u1, 0), (u1, 1.3), (u0, 1.3)], 0, True); M.face([Q(u0, 3.42, 1.35), Q(u1, 3.42, 1.35), Q(u1, 3.24, 1.36), Q(u0, 3.24, 1.36)], face, aw, CLOTH, None, 0, True)
    bn = rect('banner-e' if east else 'banner-w', 1); y1, y0 = 3.2, 2.72; M.face([Q(-2.0, y0, 1.30), Q(2.0, y0, 1.30), Q(2.0, y1, 1.30), Q(-2.0, y1, 1.30)], face, (1, 1, 1), PIC, bn); M.face([Q(2.0, y0, 1.28), Q(-2.0, y0, 1.28), Q(-2.0, y1, 1.28), Q(2.0, y1, 1.28)], -face, (1, 1, 1), PIC, rect('way-s', 1))
    LAMPS.append((*Q(-1.4, 3.3, .7), .9)); LAMPS.append((*Q(1.4, 3.3, .7), .9))
    for e in (1, -1): p = Q(e * half, 0); SOLID.append(['post', round(float(p[0]), 2), round(float(p[2]), 2), .2])
    if not east:          # a barber's pole on the left, the bell of the alarm on the right
        c = [Q(-3.45, h, .35) for h in (3.6, 5.0)]; k = 10; ring = [[p + np.array([math.cos(t / k * 6.2832), 0, math.sin(t / k * 6.2832)]) * .13 for t in range(k)] for p in c]; smooth(ring, c, (.9, .9, .9), k, GLOW, par=1)
        return
    # the timber canopy before the east gate: one post on a white stone, brackets one over another, rafters that open like a fan, sheets of glass on them
    TB, front = (.33, .18, .115), 4.3; ridge = lambda z: 5.02 + .10 * math.sin(z / front * 3.1)
    def bar(a, b, w, h, col=TB, kind=WOOD):          # a beam from a to b (u, height, z), w wide, h high
        A, B = Q(a[0], a[1], a[2]), Q(b[0], b[1], b[2]); t = B - A; l = np.linalg.norm(t); t /= l; sd = np.cross(t, (0, 1, 0) if abs(t[1]) < .99 else (1, 0, 0)); sd /= np.linalg.norm(sd); up = np.cross(sd, t); c = [(sd * i * w / 2 + up * j * h / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4): j = (i + 1) % 4; M.face([A + c[i], B + c[i], B + c[j], A + c[j]], c[i] + c[j], col, kind, [(0, 0), (l, 0), (l, .2), (0, .2)])
        for p, w_ in ((A, -t), (B, t)): M.face([p + k for k in c], w_, col, kind)
    zc = front - .75; bar((0, -.3, zc), (0, 1.75, zc), .34, .34, (.72, .72, .69), STONE); bar((0, 1.75, zc), (0, 3.7, zc), .27, .27); p = Q(0, 0, zc); SOLID.append(['post', round(float(p[0]), 2), round(float(p[2]), 2), .24])
    for k, (h, r) in enumerate(((3.72, .55), (3.94, .95), (4.16, 1.35), (4.38, 1.75))): bar((-r, h, zc), (r, h, zc), .15, .16); bar((0, h, zc - r), (0, h, min(front - .1, zc + r * .5)), .15, .16); [bar((e * r * .9, h + .08, zc - .1), (e * r * .9, h + .2, zc + .1), .16, .1) for e in (1, -1)]
    bar((0, 4.72, .1), (0, 4.72, front - .1), .24, .34)
    for e in (1, -1): bar((e * .95, 4.56, .1), (e * .95, 4.56, front - .5), .15, .2); bar((e * 1.75, 4.44, .1), (e * 1.75, 4.44, front - .9), .15, .2)
    wide = lambda z: 2.35 + .75 * math.sin(max(0, min(1, (z + .4) / (front + .4))) * math.pi * .86) - (max(0, z - front + 1.3) ** 2) * .55; Z = np.linspace(.15, front, 13)
    for i, z in enumerate(Z):
        for e in (1, -1): z2 = z + (z - 2.2) * .13; ue = wide(z); bar((e * .05, ridge(z) - .1, z), (e * ue * .55, 4.76, (z + z2) / 2), .075, .11); bar((e * ue * .55, 4.76, (z + z2) / 2), (e * ue, 4.72, z2), .075, .10)
    for z, z1 in zip(Z, Z[1:]):
        q = lambda z: z + (z - 2.2) * .13
        for e in (1, -1):
            a, b = wide(z) + .22, wide(z1) + .22; M.face([Q(0, ridge(z) + .05, z), Q(0, ridge(z1) + .05, z1), Q(e * b, 4.80, q(z1)), Q(e * a, 4.80, q(z))], (0, 1, 0), (.40, .48, .47), SHUTTER, [(0, 0), (.4, 0), (.4, 2.6), (0, 2.6)], 0); M.face([Q(0, ridge(z) + .03, z), Q(0, ridge(z1) + .03, z1), Q(e * b, 4.78, q(z1)), Q(e * a, 4.78, q(z))], (0, -1, 0), (.62, .70, .68), MILK, None, 40)
            bar((e * a, 4.80, q(z)), (e * b, 4.80, q(z1)), .09, .12, (.50, .53, .53), STEEL)

def count(name, f, had=[0]): f(); n = sum(len(v) for v in M.t.values()); print(f'{name} {n - had[0]}', end='  '); had[0] = n
count('vault', vault); count('windows', clerestory); count('floor', floor); count('shops', lambda: [shop(i, S) for i, S in enumerate(SHOPS)]); count('alleys', alleys); count('uprights', uprights); count('under', under); count('cloths', cloths); count('strings', strings); count('east gate', lambda: gate(-626.6, -1, True)); count('west gate', lambda: gate(-822.2, 1, False)); print()

# ---- light: how much of the bright vault and sky each corner sees, how much the lamps give it
V = np.array(M.v); pos, nor, col, kind, par, uv, mid = V[:, :3], V[:, 3:6], V[:, 6:9], V[:, 9].astype(int), V[:, 10], V[:, 11:13], V[:, 13:16]
T = {k: np.array(v, int).reshape(-1, 3) for k, v in M.t.items()}
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
tri = np.concatenate([T['all'], T['open']]); tri = tri[~np.isin(kind[tri[:, 0]], [GLASS])]; origin = pos.mean(axis=0)
scene = rs.EmbreeScene(); TriangleMesh(scene, (pos[tri] - origin).astype('float32')); tk = kind[tri[:, 0]]; tn = nor[tri[:, 0]]
RAYS = int(os.environ.get('RAYS', 96)); rng = np.random.RandomState(1); start = pos + (mid - pos) * .06 + nor * .025 - origin; N = len(pos)
sky = np.zeros(N); warm = np.zeros(N)
t = np.where(np.abs(nor[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]); a = np.cross(nor, t); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(nor, a)
for k in range(RAYS):
    u, v = (k + rng.rand(N)) / RAYS, (k * .618034 + rng.rand(N) * .3) % 1; r = np.sqrt(u); th = v * 2 * np.pi; dr = a * (r * np.cos(th))[:, None] + b * (r * np.sin(th))[:, None] + nor * np.sqrt(1 - u)[:, None]
    hit = scene.run(start.astype('float32'), dr.astype('float32'), query='INTERSECT'); s = np.where(hit < 0, np.where(dr[:, 1] > 0, 1.15, .22), np.where(tk[hit] == MILK, 1.0, np.where(tk[hit] == ROOM, .20, .13))); sky += s
sky /= RAYS; lamps = np.array(LAMPS)
from collections import defaultdict
for x, y, z, p in lamps:
    d = np.array([x, y, z]) - pos; l2 = (d ** 2).sum(axis=1); near = np.where(l2 < 25)[0]; dd = d[near]; l = np.sqrt(l2[near]) + 1e-6; un = dd / l[:, None]; c = (un * nor[near]).sum(axis=1); down = np.clip(un[:, 1] * 1.6 + .25, 0, 1); g = np.clip(c, 0, 1) * down * p / (l ** 2 + .25); k = near[g > .004]; g = g[g > .004]
    if len(k): dist = scene.run(start[k].astype('float32'), (np.array([x, y, z]) - origin - start[k]).astype('float32'), query='DISTANCE'); warm[k] += g * (dist > .93)
b = np.where(kind == BOARD)[0].reshape(-1, 16)          # one sheet, one light: no seams where its pieces meet
for q in b:
    up = pos[q, 1] > pos[q, 1].mean()
    for k in (up, ~up): sky[q[k]] = sky[q[k]].mean(); warm[q[k]] = warm[q[k]].mean()
print('corners', N, 'triangles', {k: len(v) for k, v in T.items()}, 'lamps', len(lamps), 'sky', np.percentile(sky, [5, 50, 95]).round(2), 'warm', np.percentile(warm, [5, 50, 95]).round(2), 'goods', len(GOODS), 'people', len(PEOPLE))
# ---- file: the triangles, then 20 bytes a corner: places (int16, 4 mm), uv, [kind, its own number, daylight, lamp light], normals, colours
O = np.round((pos.max(axis=0) + pos.min(axis=0)) / 2, 2); STEP = .004; q = np.round((pos - O) / STEP); assert np.abs(q).max() < 32767; pictures = np.isin(kind, [PIC, LIT, BOARD, LETTERS]) | (kind == CLOTH) & (par == 255)
b1 = lambda v: np.round(np.clip(v, 0, 1) * 255).astype('u1')
A = [q.astype('<i2'), np.round(np.clip(np.where(pictures[:, None], uv, (uv + 16) / 32), 0, 1) * 65535).astype('<u2'), np.stack([kind.astype('u1'), np.clip(par, 0, 255).astype('u1'), b1((sky * 1.6).clip(0, 1) ** .62), b1((warm / 1.6).clip(0, 1) ** .5)], axis=1), np.round(nor * 127).astype('i1'), b1(col)]
os.makedirs(OUT, exist_ok=True); idx = np.concatenate([T[k] for k in ('shut', 'all', 'open', 'glass')]).ravel().astype('<u4'); order = {k: len(T[k]) * 3 for k in T}
with open(f'{OUT}/tongin.bin', 'wb') as fh: fh.write(idx.tobytes()); [fh.write(a.tobytes()) for a in A]
json.dump(dict(n=N, o=O.tolist(), step=STEP, idx=[order[k] for k in ('shut', 'all', 'open', 'glass')], rooms=[SHEET['at'].get('room' + str(i), [0, 0, 8, 8]) for i in range(8)], sheet=[SHEET['w'], SHEET['h']], goods=GOODS, people=PEOPLE, buyers=BUYERS, solid=SOLID), open(f'{OUT}/tongin.json', 'w'), separators=(',', ':')); print(os.path.getsize(f'{OUT}/tongin.bin') // 1024, 'KB', os.path.getsize(f'{OUT}/tongin.json') // 1024, 'KB')
