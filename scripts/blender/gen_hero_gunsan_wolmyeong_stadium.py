"""군산 월명종합운동장 주경기장. 접힌 지붕, 곡선부 진입로와 본부석 계단.

Wolmyeong Stadium in Gunsan. Keep the estimated plan of the two rings,
the 105 m pitch and the 84.4 m straights in the original model. The
grandstand, fascia, bank and openings follow the oblique view GC057P01301
and the aerial view. Heights, stair counts, entry use and lighting are
estimates. No imagery is baked into this model.

node scripts/regional-landmarks/build-bespoke.mjs gunsan-wolmyeong-stadium
To update the walk surfaces, pass -- --site to this script in Blender.
"""
import json
from math import atan2, cos, degrees, hypot, pi, radians, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gyeonggi_stadium_kit import Finish, Placed, Stadium, beam, rect, solid

NAME = 'gunsan-wolmyeong-stadium'
PALE, GREEN, TAN = ['cad5cf', 'c3cfc8', 'dce0d5'], ['79a191', '85a697', '679685'], ['d8c9af', 'c8bca0', 'decfb6']
IVORY, BLUE, NAVY, METAL = 'dddeda', '4779a4', '324d69', '9eacb3'
NORTH, AISLE, SOUTH = [(radians(a), radians(b)) for a, b in [(123.55, 127.8), (186.8, 189.0), (241.28, 243.42)]]
CUTS = (NORTH, AISLE, SOUTH)


def mix(p, q, t):
    return tuple(a+(b-a)*t for a, b in zip(p, q))


def bracket(mat, color, a, b, width, depth):
    beam(mat, color, a, b, width, depth, ends=False)


class Wolmyeong(Stadium):
    def begin(self):
        super().begin()
        self.solids, self.paths = [], []
        # One atlas. Keep the bright lamps small and make the reflected
        # light on paths and under the roof much less intense.
        def finish(name, rough, metal, intensity):
            part = Finish(name, rough, metal, intensity)
            self.mats += (part,)
            return Placed(part, self.turn, 0, 0)

        self.cool = finish('Flood lamp', .4, .1, (.64, .78, .82))
        self.egress = finish('Aisle marker', .59, .1, (.13, .21, .22))
        self.warm = finish('Concourse reflection', .8, .01, (.053, .038, .022))
        self.dim = finish('Reflected light', .75, .05, (.012, .017, .024))
        self.glass = finish('Warm interior', .29, .25, (.21, .14, .074))

    def at(self, a, f, h=0):
        # A new opening splits an existing panel at both ends. Keep the
        # old chord under its neighbours instead of bulging out to the arc.
        if any(a in pair for pair in CUTS):
            lo, hi = next((p, q) for i, p, q in super().pairs() if p <= a <= q)
            return mix(super().at(lo, f, h), super().at(hi, f, h), (a-lo)/(hi-lo))
        return super().at(a, f, h)

    def pairs(self):
        # Keep the seat boundaries and colours away from the three aisles.
        for i, a, b in super().pairs():
            breaks = [a, *(t for gap in CUTS for t in gap if a < t < b), b]
            for p, q in zip(breaks, breaks[1:]):
                if not any(left < (p+q)/2 < right for left, right in CUTS):
                    yield i, p, q

    def quad(self, mat, color, a, b, f0, h0, f1, h1):
        if isinstance(color, str) and .15 < f1-f0 < .17:
            # Keep the actual seating surface under the spectator and shade
            # only the recessed strip at the rear of each broad tier.
            color = [color, '949f9a', '929b98', color]
        super().quad(mat, color, a, b, f0, h0, f1, h1)

    def point(self, p):
        u, v = self.world(p)
        return [round(u, 3), round(-v, 3)]

    def block(self, points, h, low=None):
        box = dict(pts=[self.point(p) for p in points], h=round(h, 3))
        if low is not None:
            box['low'] = round(low, 3)
        self.solids.append(box)

    def path(self, points):
        # The front and back edges of a bay are not parallel. Use the
        # same diagonal as the walking surface at the foot of the stands.
        for a, b, c in ((0, 1, 2), (2, 3, 0)):
            q = [points[k] for k in (a, b, c)]
            pts = [self.point(p) for p in q]
            (x, z), (u, v), (j, k) = pts
            dx, dz, ex, ez = u-x, v-z, j-x, k-z
            s, t, det = q[1][2]-q[0][2], q[2][2]-q[0][2], dx*ez-dz*ex
            slope = [q[0][2]+.026, (t*dx-s*ex)/det, -z, (s*ez-t*dz)/det, -x]
            self.paths.append(dict(pts=pts, slope=[round(n, 7) for n in slope]))

    def ring(self):
        # Mark both cuts precisely in the original collision ring. Give
        # the player standing on the stairs real cheek walls on both sides.
        angles = [2*pi*i/28 for i in range(28)]
        for lo, hi in CUTS:
            angles = [a for a in angles if not lo-.04 < a < hi+.04]
            angles.extend((lo, hi))
            if (lo, hi) == SOUTH:
                angles.extend((lo-.071, hi+.081))
        angles.sort()
        field = [self.point(self.at(t, 0)) for t in angles]
        self.paths.append(dict(pts=field, h=1.83, slope=[1.83, 0, 0]))
        for a, b in zip(angles, angles[1:]+[2*pi]):
            if (a, b) in CUTS:
                continue
            top = self.top((a+b)/2)
            gate = any(a == hi or b == lo for lo, hi in (NORTH, SOUTH))
            sill = top+.6 if gate else 3.1+(top-3.1)*.25
            edge = 1.095 if self.bank_angle(degrees((a+b)/2)) or gate else 1.014
            for f, g, h in ((0, .5, sill), (.5, edge, top+1.1)):
                self.block([self.at(t, d) for t, d in ((a, f), (b, f), (b, g), (a, g))], h)

    def terrace(self):
        # Short painted bench backs in the home straight. The exposed
        # tiers on the far curve are pale concrete with green risers.
        for i, a, b in self.pairs():
            ang = degrees((a+b)/2)
            if i % 2 or b-a < .012:
                continue
            home = 161 < ang < 211
            for r in range(self.rows):
                f = .02+.168*(r+1)-.014
                H = lambda t: 3+(self.top(t)-2.8)*r/5
                if home:
                    for k in range(5):
                        t, v = a+(b-a)*(k+.028)/5, a+(b-a)*(k+.972)/5
                        p, q = self.at(t, f, H(t)), self.at(v, f, H(v))
                        c = ('69a19c', '58918c', '598582', '82b1a7')[(r+k+i//2) % 4]
                        self.steel.face(['426865', c, c, '426865'], [p, self.at(t, f+.006, H(t)+.41),
                                                                      self.at(v, f+.006, H(v)+.41), q])
                        self.steel.face('c2d3c9', [self.at(t, f+.006, H(t)+.41), self.at(t, f+.015, H(t)+.41),
                                                 self.at(v, f+.015, H(v)+.41), self.at(v, f+.006, H(v)+.41)])
                elif r in (0, 2, 4):
                    self.quad(self.stone, '77988b' if 107 < ang < 310 else 'b9cfc7', a, b,
                              f+.015, lambda t: H(t)+.25, f+.019, lambda t: H(t)+.54)
            # Recessed track edge and lane access markers.
            self.quad(self.dim, '54817a', a, b, -.003, 2.49, -.003, 2.74)
            if home:
                beam(self.steel, '94b5bb', self.at(a, 0, 3.14), self.at(b, 0, 3.14), .09, .08)
                for t in (a, (a+b)/2, b):
                    self.steel.box('697b82', *self.at(t, 0)[:2], .08, .08, 2.76, 3.10)

    @staticmethod
    def bank_angle(d):
        return 121 < d < 166 or 211 < d < 313

    def shell(self):
        # Grass banks flank the concrete grandstand. The narrow reveal
        # below the coping casts a continuous outline around the curve.
        def out(m, c, a, b, f, lo, g, hi):
            self.quad(m, c, a, b, g, hi, f, lo)
        for i, a, b in self.pairs():
            d = degrees((a+b)/2)
            upper = lambda t: self.top(t)+1.1
            bank = self.bank_angle(d)
            if bank:
                panel = ('747a4c', '777f49', '878d56', '777f50')[(i//2) % 4] if not i % 2 else 'adb4a6'
                out(self.stone, ['778073', '6b716c', '727871', '778073'], a, b, 1.07, self.base, 1.07, .89)
                out(self.stone, IVORY, a, b, 1.09, .74, 1.09, 1.03)
                self.quad(self.stone, IVORY, a, b, 1.04, 1.03, 1.09, 1.03)
                # Grass and earth are recessed between battered buttresses.
                out(self.stone, ['959559', '667044', '5c633b', '80884f'] if i % 2 == 0 else panel,
                    a, b, 1.067, 1.01, 1.018, lambda t: self.top(t)*.44)
                out(self.stone, ['535d38', panel, panel, '485333'] if i % 2 == 0 else panel, a, b,
                    1.018, lambda t: self.top(t)*.44, .977, self.top)
                self.quad(self.stone, '6a6c64', a, b, 1.011, self.top, .977, self.top)
                if b in (NORTH[0], SOUTH[0]) or a in (NORTH[1], SOUTH[1]):
                    t = b if b in (NORTH[0], SOUTH[0]) else a
                    side = [self.at(t, .975, self.base), self.at(t, 1.087, self.base),
                            self.at(t, 1.087, 1.01), self.at(t, 1, self.top(t)), self.at(t, .975, self.top(t))]
                    self.stone.face('a9b2ac', side if t == b else side[::-1])
            else:
                out(self.stone, '777f7f', a, b, 1, self.base, 1, .4)
                out(self.stone, ['b1b9ba', '8d9391', '8d9391', 'b1b9ba'], a, b, 1, .4, .985, self.top)
                if i % 2 == 0:
                    out(self.steel, NAVY, a, b, 1.006, 2.6, 1.006, 4.85)
                    for k in range(3):
                        t, v = a+(b-a)*(k+.028)/3, a+(b-a)*(k+.96)/3
                        mat = self.warm if (i//2+3*k) % 7 == 2 else self.steel
                        out(mat, ['8a9d9c', '3b5861', '415b67', '849d99'], t, v, 1.01, 2.78, 1.01, 4.63)
                    out(self.stone, IVORY, a, b, 1.016, 4.84, 1.016, 5.07)
            out(self.stone, IVORY, a, b, .985, self.top, 1, upper)
            out(self.steel, '748791', a, b, 1.002, self.top, 1.002, lambda t:self.top(t)+.22)
            if i % 2 and b-a > .004:
                base = 1.095 if bank else 1.024
                out(self.stone, 'd2d3c8', a, b, base, self.base, 1.011, upper)
                for t in (a, b):
                    side = [self.at(t, .97, self.base), self.at(t, base, self.base),
                            self.at(t, 1.011, upper(t)), self.at(t, .97, upper(t))]
                    self.stone.face('a3aaab', side if t == b else side[::-1])


    def passage(self, cut):
        # Open the straight access at the northwest turn, the steps at
        # the south end, and the sightline up to the sheltered stand.
        a, b = cut
        watch = cut == AISLE
        run, end, n = (.77, 8.04, 39) if watch else (1, -1.44, 21) if cut == SOUTH else (1, .06, 0)
        def H(t):
            return self.FIELD+(end-self.FIELD)*min(1, t/run)

        def pair(t, h):
            return self.at(a, t, h), self.at(b, t, h)

        p, q = pair(0, self.FIELD)
        r, s = pair(run, end)
        self.path([p, r, s, q])
        if n:
            # The same sloped foundation that supports the feet stops a
            # long, low camera boom looking back uphill through the steps.
            # The walking camera checks the top of each segment. Keep
            # each rise below head height even near the segment boundary.
            # The lower south stairs are below the asset origin. Split at
            # that datum so the first ridge starts at ground level and
            # its slope still runs all the way down to the parking apron.
            sections = [0, .2, .4, .6, .8, 1] if watch else [1, self.FIELD/(self.FIELD-end), .3, 0]
            for i, j in zip(sections, sections[1:]):
                lo, hi = pair(i*run, 0), pair(j*run, 0)
                x, y, _ = hi[0]
                u, v = hi[1][0]-x, hi[1][1]-y
                depth = min(abs((px-x)*v-(py-y)*u)/hypot(u, v) for px, py, _ in lo)
                start, peak = H(i*run), H(j*run)
                self.block([*hi, *reversed(lo)], peak+.04)
                self.solids[-1]['fall'] = [round(peak-start, 4), round(depth, 4)]
        if not n:
            self.warm.face(['78978b', '71847a', 'a09b87'], [p, r, s])
            self.warm.face(['a09b87', '7f9c8e', '78978b'], [s, q, p])
            for t in (a+.005, b-.005):
                bracket(self.dim, 'ccdbbf', self.at(t, 0, 1.814), self.at(t, 1, end+.014), .12, .045)
        else:
            # The walking plane passes through the centre of each tread.
            for j in range(n):
                t, v = run*j/n, run*(j+1)/n
                h = H((t+v)/2)
                slab = self.warm if j % 4 == 0 else self.dim
                self.quad(slab, 'bdc5bf' if j % 2 else 'a2b2b0', a, b, t, h, v, h)
                # Keep small edge lights on the side of the stair, with
                # a dimmer nosing at each fourth step on the upper flight.
                if j % 4 == 0 or j == n-1:
                    toe = t if watch else v-.004
                    for edge in (a+.0023, b-.007):
                        self.quad(self.cool, 'c1d7ce', edge, edge+.0047, toe, h+.009, toe+.004, h+.009)
                    self.quad(self.egress, 'bdcac8', a+.0071, b-.0071, toe, h+.009, toe+.003, h+.009)
                lo, hi = h, H(v+run/(2*n))
                self.quad(self.stone, '808a8f', a, b, v, lo, v, hi)
            self.quad(self.stone, '849791', a, b, 0, self.FIELD, 0, H(run/(2*n)))
        if watch:
            self.quad(self.stone, 'a0aba7', a, b, run, end, .985, end)
            self.path([r, self.at(a, .985, end), self.at(b, .985, end), s])
            self.quad(self.stone, 'c1c8c7', a, b, .985, end, .985, self.top(a)+1.1)
            self.quad(self.stone, IVORY, a, b, .985, self.top(a)+1.1, 1, self.top(a)+1.1)
            self.block([*pair(.858, 0), *reversed(pair(1, 0))], self.top(a)+1.1)
            self.block([self.at(t, f) for t, f in ((a-.11, .1), (b+.11, .1), (b+.11, 1.06), (a-.11, 1.06))],
                       16.4, 11.6)
        else:
            # Sky over the inner half, a short bridge for the circulation
            # deck over the outer half. The profiled returns frame each end.
            for t, v, z, c in ((.51, 1.048, 5.05, '9ca8a6'), (.52, 1.048, 5.6, 'acc0bb')):
                self.quad(self.dim, c, a, b, v if z < 5.5 else t, z, t if z < 5.5 else v, z)
            for t in (.51, 1.048):
                u, v = (a, b) if t < 1 else (b, a)
                self.quad(self.stone, IVORY, u, v, t, 5.05, t, 5.6)
                for h, h2 in ((5.72, 5.85), (6.45, 6.56)):
                    beam(self.steel, NAVY, *pair(t, h2), .1, h2-h)
                for k in range(7):
                    self.steel.box('8dadaa', *self.at(a+(b-a)*k/6, t)[:2], .075, .08, 5.56, 6.48)
            self.block([*pair(.51, 0), *reversed(pair(1.048, 0))], 6.54, 4.86)
            for t in (.59, .94):
                self.quad(self.glow, 'e9eadb', a+.005, b-.005, t+.014, 5.022, t, 5.022)
                self.quad(self.warm, 'e8dfcb', a, b, t+.042, 5.037, t+.014, 5.037)
                self.quad(self.warm, 'e8dfcb', a, b, t, 5.037, t-.028, 5.037)
        for t, sign in ((a, 1), (b, -1)):
            # Retaining walls meet the raking edges of the five rows.
            top = self.top(t)
            def height(f):
                if watch:
                    return H(f)+.56
                return 2.82+(top-2.8)*min(1, f/.86)

            for f, g in ((0, run), (run, 1)) if watch else ((0, .86), (.86, 1)):
                wall = [self.at(t, f, H(f)-.21), self.at(t, g, H(g)-.21),
                        self.at(t, g, height(g)), self.at(t, f, height(f))]
                self.stone.face(['647174', '65797b', 'a4b6b5', 'abbfb8'], wall[::-1] if sign > 0 else wall)
                if watch:
                    # A narrow return keeps the camera above the sloped
                    # cheek when the visitor looks across the stairs.
                    for k in range(2):
                        u, v = f+(g-f)*k/2, f+(g-f)*(k+1)/2
                        self.block([self.at(t+sign*h, x) for x,h in ((u,-.003),(v,-.003),(v,.002),(u,.002))], H(v)+1.04)
                if not watch:
                    cover = [self.at(t, f, height(f)), self.at(t, g, height(g)),
                             self.at(t-.003*sign, g, height(g)), self.at(t-.003*sign, f, height(f))]
                    self.steel.face('dee5da', cover[::-1] if sign > 0 else cover)
            if not watch:
                self.block([self.at(t+sign*extra, f) for f, extra in ((0, -.003), (1, -.003), (1, .0024), (0, .0024))], top+.63)
                # Parapet on either side of the inner mouth.
                bracket(self.steel, 'a6bab4', self.at(t, 0, 3.41), self.at(t, .86, top+.59), .11, .11)
                for k in range(6):
                    f = .86*k/5
                    self.steel.box('a9b3b9', *self.at(t, f)[:2], .07, .07, height(f)-.3, height(f)+.5)
                box = [self.at(t+.001*sign, 1.05), self.at(t-.004*sign, 1.05),
                       self.at(t-.004*sign, .9), self.at(t+.001*sign, .9)]
                solid(self.stone, 'a4b3b6', [p[:2] for p in box[::sign]], self.base, 5.11)
                self.block(box, 5.11)
            rail = t+.0012*sign
            bracket(self.steel, BLUE, self.at(rail, 0, 2.79), self.at(rail, run, end+.99), .09, .09)
            for k in range(7):
                f = run*k/6
                self.steel.box(NAVY, *self.at(rail, f)[:2], .065, .065, H(f)-.03, H(f)+.94)
                if k % 2:
                    self.egress.box('c4e5d5', *self.at(rail, f)[:2], .086, .086, H(f)+.55, H(f)+.74)


    def porch(self):
        angle = radians(188)
        x, y, _ = self.at(angle, 1)
        p, q = self.at(angle-.02, 1), self.at(angle+.02, 1)
        d = atan2(q[1]-p[1], q[0]-p[0])+pi
        def P(u, v, h=0):
            return x+cos(d)*u-sin(d)*v, y+sin(d)*u+cos(d)*v, h

        def wall(u, v, w, depth, top, low=None):
            self.block([P(*point) for point in rect(u, v, w, depth)], top, low)

        stone, steel, glow, _, guide, warm, dim, glass = [
            Placed(m, self.turn+d, *self.world((x, y))) for m in self.mats]
        landing, foot = -.64, -1.44
        # Stairs and the shaded landing stop outside the closed hall.
        stone.box('9aa5a2', 0, 3.29, 26, 5.98, self.base, landing-.01)
        for i in range(10):
            m = warm if i in (1, 4, 5, 8) else dim
            x0 = (i-5)*2.6
            m.face(['9faaa8', 'adb9b8', 'cfccc0', 'c0bbb2'],
                   [(*point, landing) for point in rect(x0+1.30, 3.30, 2.6, 6)])
        self.path([P(-13, .3, landing), P(-13, 6.3, landing), P(13, 6.3, landing), P(13, .3, landing)])
        for i in range(5):
            h = landing-.16*(i+.5)
            v = 6.30+i*.46
            stone.box('95a29f', 0, v+.23, 26, .46, self.base, h)
            for u in (-11.4, -5.8, 0, 5.8, 11.4):
                (guide if i in (0,4) else dim).face('d3dbcc', [(*point, h+.008) for point in rect(u, v+.38, 2.65, .082)])
        self.path([P(-13, 6.3, landing), P(-13, 8.6, foot), P(13, 8.6, foot), P(13, 6.3, landing)])
        for sign in (-1, 1):
            u = sign*12.85
            stone.box('839598', u, 4.42, .34, 8.48, self.base, -.52)
            wall(u, 4.42, .35, 8.48, .52)
            for v in (1.5, 3.8, 6.3, 8.54):
                steel.box(NAVY, u, v, .095, .095, -.55, .42)
            beam(steel, 'a0b8b9', (u, 1.5, .46), (u, 8.55, .46), .09, .09)
        # White structural bays with alternating sets of doors and
        # recessed panes. Never paint a bright wall across the whole front.
        stone.box('536572', 0, -.84, 28.4, 2.78, self.base, 9.85)
        wall(0, -.46, 28.45, 3.42, 10.14)
        for i in range(6):
            u = (i-2.5)*4.6
            stone.box(IVORY, u-2.3, .69, .41, .92, self.base, 9.96)
            stone.box('7896ae', u-2.3, 1.14, .52, .48, 4.08, 10.45)
            steel.box(BLUE, u-2.3, 1.44, .31, .21, 4.08, 10.45)
            steel.box(BLUE, u-2.3, 1.16, .16, .055, 3.65, 9.94)
            stone.box('cbd3ce', u, .78, 4.26, .39, 3.15, 4.16)
            steel.box(NAVY, u, .60, 4.26, .08, -.72, 3.18)
            for k in range(4):
                mid = u+(k-1.5)*1.03
                highlight = i in (1, 2, 3, 4) and k in (1, 2)
                c = ('8fa7ad', '536f83', '394f65', '7c999e')[(k+i) % 4]
                for z, h, part in ((-.59, 1.91, warm if highlight else dim),
                                   (2.04, 3.03, glass if (i+k) % 3 == 0 else warm),
                                   (4.47, 6.44, glass if i in (1,3) and k < 3 else steel),
                                   (7.03, 9.49, warm if (i*3+k) % 6 < 3 else steel)):
                    part.face([c, '304963', '597789', 'a9bfc1'],
                              [(mid+.486, .736, z), (mid-.486, .736, z), (mid-.486, .736, h), (mid+.486, .736, h)])
                    if h > 7 or h < 2:
                        def horizon(point):
                            return z+.71+sin(.35*point+.7*z)*.23+sin(.81*point+1)*.12
                        l, r = mid-.476, mid+.476
                        steel.face(['607f94', '7195a2', '94b1b6', '829ea8'],
                                   [(r, .744, horizon(r)), (l, .744, horizon(l)),
                                    (l, .744, horizon(l)+.32), (r, .744, horizon(r)+.32)])
                steel.box('8096a6', mid-.51, .778, .068, .11, -.65, 3.11)
                if highlight:
                    steel.box('d4cabe', mid+(.39 if k == 1 else -.39), .841, .055, .095, .31, .91)
            for h, c in ((1.97, 'aebec4'), (4.25, '7296a5'), (6.71, IVORY), (9.65, BLUE)):
                steel.box(c, u, .88, 4.32, .36, h-.07, h+.07)
            for v in (.98, 5.53):
                steel.box('a6b2b3', u, v, 4.45, .10, 3.39, 3.50)
            for h in (4.27, 6.82):
                stone.box('c6d1d3', u, 1.17, 4.19, .82, h-.14, h+.04)
                steel.box('5a7281', u, 1.55, 4.19, .09, h-.15, h-.03)
            if i in (0, 2, 3, 5):
                stone.box('9babb1', u, 5.74, .81, .83, landing-.15, 3.93)
                wall(u, 5.74, 1.05, 1.14, 4.03)
                steel.box(BLUE, u, 6.17, .56, .058, -.4, 3.42)
                stone.box(IVORY, u, 5.74, 1.04, 1.12, 3.14, 3.5)
                glass.box('f6e4bc', u, 6.19, .59, .075, 2.57, 2.69)
            # A soft reflection on the soffit catches the canopy edge.
            glass.face('f7ecda', [(*p, 3.553) for p in rect(u, 6.8, 3.9, .097)[::-1]])
            # Thin beams and a recessed warm strip between each pair.
            stone.box('708595', u-2.22, 4.02, .29, 6.91, 3.29, 3.61)
            warm.box('dce0dd', u, 3.34, 3.95, 4.86, 3.563, 3.601)
            for v in (1.85, 4.85):
                glow.face('f4ecd5', [(*p, 3.53) for p in rect(u, v, 2.19, .20)[::-1]])
        stone.box(IVORY, 13.8, .69, .41, .92, self.base, 9.96)
        stone.box('7896ae', 13.8, 1.14, .52, .48, 4.08, 10.45)
        steel.box(BLUE, 13.8, 1.44, .31, .21, 4.08, 10.45)
        steel.box('e0e6e2', 0, 3.69, 29.1, 7.57, 3.59, 4.01)
        stone.box('bcc8c9', 0, .04, 28.65, 2.86, 9.82, 10.14)
        steel.box(BLUE, 0, 7.51, 29.16, .10, 3.78, 3.99)
        wall(0, 3.69, 29.17, 7.77, 4.06, 3.24)


    def pavilion(self):
        self.pleats(166, 211, 10, .1, 15.5, ('92adbf', '7196ad'), 3, .9)
        # The blue ribs fold out above the pale grandstand. A rake beam,
        # not a cantilevered line in the air, supports each ridge.
        for i in range(11):
            a = radians(166+4.5*i)
            p, q = self.at(a, .105, 15.5), self.at(a, 1.05, 12.66)
            bracket(self.steel, BLUE, p, q, .24, .40)
            for j in range(5):
                u, v = j/5, (j+1)/5
                r, t = mix(p, q, u), mix(p, q, v)
                h = 1.1
                bracket(self.steel, 'd4dedd', (*r[:2], r[2]-(h if j % 2 else .12)),
                        (*t[:2], t[2]-(.12 if j % 2 else h)), .12, .14)
            bracket(self.steel, IVORY, (*p[:2], p[2]-1), (*q[:2], q[2]-1), .21, .17)
            if i == 10:
                break
            b, m = a+radians(4.5), a+radians(2.25)
            for f, h in ((.096, 15.53), (1.053, 12.64)):
                self.quad(self.dim, 'c8d7dc', a, b, f, h, f, h-.19)
                beam(self.steel, BLUE, self.at(a, f, h), self.at(m, f, h+.91), .16, .21)
                beam(self.steel, BLUE, self.at(m, f, h+.91), self.at(b, f, h), .16, .21)
            self.quad(self.dim, 'abb8bd', a, b, .925, 12.73, .13, 15.12)

    def lights(self):
        # Retain the four estimated light positions in the existing model.
        # Separate lenses from their dark housings and ground the columns.
        for deg in (40, 140, 222, 318):
            x, y, _ = self.at(radians(deg), 1.10)
            d = atan2(self.pitch[1]-y, self.pitch[0]-x)-pi/2
            stone, steel, _, cool = [Placed(m, self.turn+d, *self.world((x, y))) for m in self.mats[:4]]
            stone.box('919e9b', 0, 0, 1.31, 1.31, self.base, 1.36)
            self.block(rect(x, y, 1.54, 1.54), 32.3)
            for lo, hi, w in ((1.36, 16, .88), (16, 30.5, .58)):
                steel.box('94a0a9', 0, 0, w, w, lo, hi)
            for sign in (-1, 1):
                beam(steel, '808f96', (0, 0, 22.8), (sign*3.18, .12, 26.38), .26, .28)
                steel.box('96a2aa', sign*2.45, .1, .25, .29, 26, 32.3)
            steel.box(NAVY, 0, .46, 8.45, .34, 26.04, 32.18)
            for r in range(4):
                z = 26.17+1.49*r
                steel.box('b8c3be', 0, .7, 8.54, .3, z-.06, z+.08)
                for k in range(7):
                    x0 = (k-3)*1.184
                    cool.face('ebeedc', [(x0+.454, .686, z+.19), (x0-.454, .686, z+.19),
                                         (x0-.454, .98, z+1.19), (x0+.454, .98, z+1.19)])


def stadium():
    rim = lambda d: 8.6+.8*cos(radians(2*d))
    seats = lambda d, r: PALE if d < 118 or d > 330 else GREEN if d < 146 or d > 262 else TAN
    s = Wolmyeong(29.6, (4.1, -6.9), (2.6, -6.8, 60.3, 93.4, 2.5), (3.1, -6.1, 77.6, 103.2, 2.19), 1.8, rim, seats, 1988)
    s.rows = 5
    return s


def register(s):
    # The existing pitch terrace is at 10.8 m in both terrain variants.
    # Keep its original anchor. These extra nodes meet the two entrances
    # and the front steps and taper into the southern parking rows.
    path = Path(__file__).resolve().parents[1] / 'regional-landmarks' / 'bespoke' / (NAME+'.json')
    site = json.loads(path.read_text(encoding='utf-8'))
    pad, = site['pads']
    assert pad['level'] == 10.8
    nodes = {(a, b): h for a, b, *h in pad['nodes']}
    for x, lo, hi, rise in [(-20530, 177750, 177770, 0), (-20520, 177750, 177750, 0),
                            (-20520, 177830, 177860, -15), (-20510, 177830, 177870, -15),
                            (-20500, 177840, 177870, -15), (-20490, 177850, 177870, -15),
                            # Blend from the stair toe toward the three rows of
                            # cars. Cars here are level even on sloping ground.
                            (-20440, 177890, 177890, -5), (-20430, 177890, 177890, 0),
                            (-20440, 177900, 177900, -25), (-20430, 177900, 177900, -24),
                            (-20450, 177900, 177900, -26), (-20450, 177910, 177910, -33),
                            (-20440, 177910, 177910, -32), (-20430, 177910, 177910, -31)]:
        for z in range(lo, hi+1, 10):
            nodes[x, z] = [rise] if rise else []
    pad['nodes'] = [[u, v, *h] for (u, v), h in nodes.items()]
    site['meta'].update(coll=s.solids, viewColl=list(range(len(s.solids))), plat=s.paths, walkSlope=True)
    path.write_text(json.dumps(site, ensure_ascii=False, indent=1)+'\n', encoding='utf-8')


if __name__ == '__main__':
    s = stadium()
    s.begin()
    s.ring()
    s.stands(wall=1)
    s.terrace()
    s.shell()
    s.ground('4f9068', 'b4605a', 'dcc3bd')
    for mouth in CUTS:
        s.passage(mouth)
    s.porch()
    s.pavilion()
    s.lights()
    s.save(NAME)
    if '--site' in sys.argv:
        register(s)
