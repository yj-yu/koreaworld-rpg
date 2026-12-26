"""Athletics stadiums from a few measured rings. Used by the gen_hero scripts of Gwangju, Uijeongbu, Paju, Gimpo,
Chuncheon, Cheonan, Nonsan, Gimcheon, Sokcho, Jecheon, Jeju, Gunsan, Goheung, Yangyang, Seosan, Taean and Gurye.

Metres, Blender +y north, origin at the pivot of the place. Everything is
drawn in the turned frame of the pitch (local y along the pitch, `turn` in
degrees counterclockwise) and written out north up, so placement needs no ry.
Each place gives the front and back ring of its stands, the pitch centre, the
seat colours and the roof sectors as measured on the satellite picture.
Heights, facade and lights are estimates.
"""
from math import atan2, cos, degrees, hypot, pi, radians, sin
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_hero_goyang_stadium as bowl
import gen_hero_peace_paju_odusan as house
from gen_hero_gangneung_skybay import Finish, rect, solid
from gen_hero_lake_ilsan_goyang import beam

CONCRETE, PALE, STEEL, DARK = 'b5b1a7', 'd2cfc6', 'c6cbcd', '3b464e'
FONT = {'P': '11110 10001 10001 11110 10000 10000 10000', 'A': '01110 10001 10001 11111 10001 10001 10001',
        'J': '00111 00010 00010 00010 00010 10010 01100', 'U': '10001 10001 10001 10001 10001 10001 01110',
        'C': '01111 10000 10000 10000 10000 10000 01111', 'I': '01110 00100 00100 00100 00100 00100 01110',
        'T': '11111 00100 00100 00100 00100 00100 00100', 'Y': '10001 10001 01010 00100 00100 00100 00100',
        'H': '10001 10001 10001 11111 10001 10001 10001', 'N': '10001 11001 10101 10101 10011 10001 10001',
        'E': '11111 10000 10000 11110 10000 10000 11111', 'O': '01110 10001 10001 10001 10001 10001 01110',
        'F': '11111 10000 10000 11110 10000 10000 10000', ' ': '00000 00000 00000 00000 00000 00000 00000'}


class Placed(Finish):
    """Finish that turns and moves everything drawn on it and may swap colours."""
    def __init__(self, mat, turn, x, y, swap=None):
        self.mat, self.c, self.s, self.x, self.y, self.swap = mat, cos(turn), sin(turn), x, y, swap or {}

    def face(self, color, points):
        color = self.swap.get(color, color) if isinstance(color, str) else color
        self.mat.face(color, [(self.x+p[0]*self.c-p[1]*self.s, self.y+p[0]*self.s+p[1]*self.c, p[2]) for p in points])


class Stadium:
    """turn, pitch: heading and centre of the pitch. front, back: (cx, cy, rx, ry, power) of the stands, local axes
    through the pivot. rim(a), seats(a, row): height and colours by local angle in degrees (0 east side, 90 far end)."""
    sectors, rows, base = 44, 7, -6

    def __init__(self, turn, pitch, front, back, field, rim, seats, seed):
        self.turn, self.pitch, self.front, self.back = radians(turn), pitch, front, back
        self.FIELD, self.rim, self.seats, self.rng = field, rim, seats, Random(seed)
        self.angles = [((i//2)+(.88 if i % 2 else 0))*2*pi/self.sectors for i in range(2*self.sectors)]

    def begin(self):
        house.start()
        self.mats = house.finishes('Concrete, seats and turf')
        self.stone, self.steel, self.glow = [Placed(m, self.turn, 0, 0) for m in self.mats]

    def at(self, a, f, h=0):
        (cx, cy, rx, ry, p), (dx, dy, sx, sy, q) = self.front, self.back
        u, v = bowl.oval(a, rx, ry, p), bowl.oval(a, sx, sy, q)
        x, y = u[0]+cx, u[1]+cy
        return x+(v[0]+dx-x)*f, y+(v[1]+dy-y)*f, h

    def world(self, p):
        c, s = cos(self.turn), sin(self.turn)
        return p[0]*c-p[1]*s, p[0]*s+p[1]*c

    def top(self, a):
        return self.rim(degrees(a) % 360)

    def quad(self, mat, color, a, b, f0, h0, f1, h1):
        k = lambda h, t: h(t) if callable(h) else h
        mat.face(color, [self.at(a, f0, k(h0, a)), self.at(a, f1, k(h1, a)), self.at(b, f1, k(h1, b)), self.at(b, f0, k(h0, b))])

    def pairs(self):
        n = len(self.angles)
        for i, a in enumerate(self.angles):
            yield i, a, self.angles[(i+1) % n]+(2*pi if i == n-1 else 0)

    def stands(self, wall=1.3, deck=.86, skip=lambda d: False):
        """Seat rows with stairs, a walk behind the last row and the parapet."""
        F, R = self.FIELD, self.rows
        for i, a, b in self.pairs():
            m = degrees((a+b)/2) % 360
            self.quad(self.stone, PALE, a, b, 0, F-.5, 0, F+wall)
            up = lambda t, r: F+wall+(self.top(t)-F-wall)*r/R
            for r in range(R):
                f, g = .02+(deck-.02)*r/R, .02+(deck-.02)*(r+1)/R
                lo, hi = (lambda t, r=r: up(t, r)), (lambda t, r=r: up(t, r+1))
                seat = 'b4b1a8' if i % 2 else self.rng.choice(self.seats(m, r))
                if i % 2 == 0 and skip(m) and r > 0:
                    seat = None
                if seat:
                    self.quad(self.stone, seat, a, b, f, lo, g-.012, lambda t: lo(t)+.2)
                else:
                    self.quad(self.stone, self.seats(m, r)[0], a, b, f, lo, g-.012, lambda t: lo(t)+.2)
                self.quad(self.stone, '92908a', a, b, g-.012, lambda t: lo(t)+.2, g, hi)
            self.quad(self.stone, CONCRETE, a, b, deck, self.top, .985, self.top)
            self.quad(self.stone, PALE, a, b, .985, self.top, .985, lambda t: self.top(t)+1.1)
            self.quad(self.stone, PALE, a, b, .985, lambda t: self.top(t)+1.1, 1, lambda t: self.top(t)+1.1)
        for k in range(8):                      # stair mouths between the blocks
            a = (k+.5)*pi/4
            x, y, _ = self.at(a, .45)
            h = F+wall+(self.top(a)-F-wall)*.5
            self.stone.box('e2ded5', x, y, 3, 3, h-2, h+1)
            self.stone.box('34383a', x, y, 2.1, 2.1, h+1, h+1.04)

    def write(self, text, mid, cell, color, lift=.45):
        """Letters of coloured seats, read from the pitch. mid is the local angle of the middle, cell the width in degrees."""
        F, R, deck, wall, n = self.FIELD, self.rows, .86, 1.3, len(text)*6-1
        for i, ch in enumerate(text):
            for r, line in enumerate(FONT[ch].split()):
                for c, on in enumerate(line):
                    if on == '1':
                        a = radians(mid+(n/2-i*6-c)*cell)
                        # seven dots over the upper six rows
                        f0, f1 = (.18+.66*(6-r)/7, .18+.66*(7-r)/7)
                        h = lambda f: (lambda t: F+wall+(self.top(t)-F-wall)*min(1, (f-.02)/(deck-.02))+lift)
                        self.quad(self.stone, color, a-radians(cell), a, f0, h(f0), f1, h(f1))

    def facade(self, levels=(0, 4.6, 9.2), closed=.35, tint=('4d636d', '435964', '566d77'), fins=True):
        """Outer wall: closed base, glazed or open storeys between slabs, parapet band and raking fins."""
        out = lambda mat, c, a, b, f0, h0, f1, h1: self.quad(mat, c, a, b, f1, h1, f0, h0)
        for i, a, b in self.pairs():
            crest = lambda t: self.top(t)+1.1
            low = min(crest(a), crest(b))-1.6
            out(self.stone, '9d998f', a, b, 1, self.base, 1, levels[0]+.7)
            hs = [h for h in levels if h+2.4 < low]
            for j, h in enumerate(hs):
                hi = min(hs[j+1] if j+1 < len(hs) else 99, low)
                out(self.stone, PALE, a, b, 1.0, h, 1.0, h+.8)
                self.quad(self.stone, 'a8a59b', a, b, .955, h+.8, 1, h+.8)
                wide = i % 2 == 0
                lit = wide and self.rng.random() < .25
                shut = self.rng.random() < closed or not wide
                out(self.glow if lit else self.stone if shut else self.steel,
                    '9a8f72' if lit else 'a9a59b' if shut else self.rng.choice(tint), a, b, .955, h+.8, .955, hi)
                self.quad(self.stone, '7a766e', a, b, 1, hi, .955, hi)
                if wide and not shut:           # window posts and a transom
                    for k in (1, 2, 3):
                        t = a+(b-a)*k/4
                        out(self.steel, 'aab2b5', t-.0012, t+.0012, .96, h+.8, .96, hi)
                    out(self.steel, 'aab2b5', a, b, .96, h+2.7, .96, h+2.82)
            out(self.stone, PALE, a, b, 1.0, low if hs else levels[0], 1.0, crest)
            if fins and i % 2 == 0:
                t, w = a-.008, .35
                c, s = -sin(t)*w, cos(t)*w
                prof = [self.at(t, 1, self.base), self.at(t, 1.05, self.base), self.at(t, 1.02, crest(t)+.2), self.at(t, .99, crest(t)+.2)]
                for d in (-1, 1):
                    side = [(p[0]+d*c, p[1]+d*s, p[2]) for p in prof]
                    self.stone.face('c4c0b5', side if d > 0 else side[::-1])
                for p, q in zip(prof[1:3], prof[2:4]):
                    self.stone.face(PALE, [(p[0]-c, p[1]-s, p[2]), (p[0]+c, p[1]+s, p[2]), (q[0]+c, q[1]+s, q[2]), (q[0]-c, q[1]-s, q[2])])

    def bank(self, reach=9, colors=('706d50', '6a674c', '767255')):
        """Grass slope behind the last row, for bowls dug or heaped in earth."""
        def foot(t, d, h):
            (x0, y0, _), (x1, y1, _) = self.at(t, .9), self.at(t, 1)
            n = hypot(x1-x0, y1-y0)
            return x1+(x1-x0)/n*d, y1+(y1-y0)/n*d, h
        for i, a, b in self.pairs():
            crest = lambda t: self.top(t)+1.1
            c = self.rng.choice(colors)
            self.stone.face(PALE, [foot(b, 0, crest(b)), foot(a, 0, crest(a)), foot(a, 0, self.top(a)), foot(b, 0, self.top(b))])
            self.stone.face(c, [foot(b, 0, self.top(b)), foot(a, 0, self.top(a)), foot(a, reach, 0), foot(b, reach, 0)])
            self.stone.face(c, [foot(b, reach, 0), foot(a, reach, 0), foot(a, reach+4, self.base), foot(b, reach+4, self.base)])

    def roof(self, a0, a1, bays, f0, f1, rise, fall, color, edge=PALE, under='a9adad', thick=1.1, taper=0, joints=True, panels=None):
        """Cantilever roof over a sector. f0 pitch edge, f1 back edge, rise and fall their heights over the rim."""
        a0, a1 = radians(a0), radians(a1)
        k = lambda i: a0+(a1-a0)*i/bays
        e = lambda t: 1-taper*abs(2*(t-a0)/(a1-a0)-1)**2.2
        F0, F1 = lambda t: f1-(f1-f0)*e(t), lambda t: f1
        peak = max(self.top(k(i)) for i in range(bays+1))
        H = lambda t, f: peak+fall+(rise-fall)*(1-((f-F0(t))/max(.01, f1-F0(t)))**1.4)
        P = lambda t, u, d=0: self.at(t, F0(t)+(F1(t)-F0(t))*u, H(t, F0(t)+(F1(t)-F0(t))*u)+d)
        for i in range(bays):
            a, b = k(i), k(i+1)
            for j in range(3):
                u, v = j/3, (j+1)/3
                self.steel.face(color[(i+j) % len(color)], [P(a, u), P(a, v), P(b, v), P(b, u)])
            self.steel.face(under, [P(a, 1, -.6), P(a, 0, -.6), P(b, 0, -.6), P(b, 1, -.6)])
            self.steel.face(edge, [P(a, 0, -thick), P(a, 0, .15), P(b, 0, .15), P(b, 0, -thick)])
            self.steel.face(edge, [P(b, 1, -thick), P(b, 1, .15), P(a, 1, .15), P(a, 1, -thick)])
            if panels and panels[0] <= i < panels[1]:
                for j in range(3):
                    u, v = .24+.23*j, .24+.23*j+.2
                    w = (b-a)*.04
                    self.steel.face('27323f', [P(a+w, u, .3), P(a+w, v, .3), P(b-w, v, .3), P(b-w, u, .3)])
            if i % 2 == 0:
                x, y, z = P((a+b)/2, .12, -.7)
                self.glow.box('f4f0e2', x, y, 1.3, 1.3, z-.3, z)
        for i in range(bays+1):
            t = k(i)
            if joints:
                beam(self.steel, edge, P(t, 1, .22), P(t, 0, .22), .35, .25, (0, 1, 3), False)
            foot = self.at(t, .93, self.top(t))
            beam(self.steel, STEEL, foot, P(t, .82, -.6), .55, .55, (1, 2, 3), False)
            beam(self.steel, STEEL, P(t, .82, -2.2), P(t, .05, -.7), .35, .8, (1, 2, 3), False)
        for t, flip in ((a0, 0), (a1, 1)):
            q = [P(t, 1, -.9), P(t, 1, .15), P(t, .5, .15), P(t, 0, .15), P(t, 0, -.9)]
            self.steel.face(edge, q if flip else q[::-1])

    def pleats(self, a0, a1, bays, front, high, colors=('eceae3', 'dad8d1'), slope=6.5, fold=1.5):
        """Tilted sheets between raking masts, folded once in every bay. high: height of the pitch edge."""
        a0, a1 = radians(a0), radians(a1)
        P, mid = self.at, (front+1.06)/2
        H = lambda f: high-slope*(f-front)
        for i in range(bays):
            a, b = a0+(a1-a0)*i/bays, a0+(a1-a0)*(i+1)/bays
            m = (a+b)/2
            for f0, f1 in ((front, mid), (mid, 1.05)):
                for p, q, c in ((a, m, colors[0]), (m, b, colors[1])):
                    hp, hq = (0, fold) if q == m else (fold, 0)
                    self.steel.face(c, [P(p, f0, H(f0)+hp), P(p, f1, H(f1)+hp), P(q, f1, H(f1)+hq), P(q, f0, H(f0)+hq)])
            low = lambda t, f: P(t, f, H(f)-.1)
            self.steel.face('a9adad', [low(a, 1.05), low(a, front), low(b, front), low(b, 1.05)])
            self.steel.face('e4e2dc', [low(a, front), P(m, front, H(front)+fold), low(b, front)])
            self.steel.face('e4e2dc', [low(b, 1.05), P(m, 1.05, H(1.05)+fold), low(a, 1.05)])
            self.glow.box('f4f0e2', *P(m, front+.1)[:2], 1.2, 1.2, high-1.6, high-1.3)
        for i in range(bays+1):
            t = a0+(a1-a0)*i/bays
            beam(self.steel, STEEL, P(t, 1.0, self.top(t)-1), P(t, .97, high+2), .6, .6, (0, 1, 2, 3), False)
            beam(self.steel, STEEL, P(t, .97, high+1.8), P(t, front+.04, H(front)+.2), .22, .22, (0, 1, 2, 3), False)
            beam(self.steel, STEEL, P(t, 1.0, H(1)-.5), P(t, front+.01, H(front)-.5), .35, .6, (1, 2, 3), False)

    def ground(self, color, track='b05c48', line='d8cfc6', turf=('5d7f45', '68894e'), verge='6f9562'):
        """Apron, running track, turf and lines of the pitch. Nothing overlaps, so no surface flickers through another."""
        F, n = self.FIELD, 12
        x, y = self.world(self.pitch)
        stone, steel = [Placed(m, self.turn, x, y) for m in self.mats[:2]]

        def lane(r, k):
            """Straights of 84.4 m joined by half circles, k counts 2n+2 stations from the east."""
            s = 1 if k <= n else -1
            t = pi*(k if s > 0 else k-n-1)/n
            return s*r*cos(t), s*(42.2+r*sin(t))

        def band(c, r0, r1, h):
            for k in range(2*n+2):
                j = (k+1) % (2*n+2)
                a, b, d, e = lane(r1, k), lane(r1, j), lane(r0, j), lane(r0, k)
                stone.face(c, [(*q, F+h) for q in (a, b, d, e)])
        band(track, 37.2, 47.6, 0)
        for r in (37.5, 39.9, 42.4, 44.8, 47.2):
            band(line, r-.08, r+.08, .1)
        # Apron from the outer lane to the front row: rays from the pitch centre.
        px, py = self.pitch
        rim = [self.at(a, 0) for a in self.angles]
        rim = sorted(((q[0]-px, q[1]-py) for q in rim), key=lambda q: atan2(q[1], q[0]) % (2*pi))

        def outer(q):
            """The point of the outer lane on the ray to q."""
            d = hypot(*q)
            u, v = q[0]/d, q[1]/d
            if abs(u) > 1e-6 and abs(v)*47.6/abs(u) <= 42.2:
                m = 47.6/abs(u)
            else:
                m = abs(v)*42.2+((v*42.2)**2-42.2**2+47.6**2)**.5
            return u*m, v*m
        for a, b in zip(rim, rim[1:]+rim[:1]):
            stone.face(color, [(*a, F), (*b, F), (*outer(b), F), (*outer(a), F)])
        # Inside of the track: both ends and the strips beside the pitch.
        for sg in (1, -1):
            arc = [(sg*37.2*cos(pi*k/n), sg*(42.2+37.2*sin(pi*k/n))) for k in range(n+1)]
            full = [p for p in arc if abs(p[1]) >= 54]
            w = (37.2**2-(54-42.2)**2)**.5
            stone.face(color, [(*q, F) for q in [(sg*w, sg*54)]+full+[(-sg*w, sg*54)]])
            for e in (1, -1):
                # between the pitch and the first lane, bent end included
                side = [(e*35.5, -54), (e*w, -54), (e*37.2, -42.2), (e*37.2, 42.2), (e*w, 54), (e*35.5, 54)]
                if sg > 0:
                    stone.face(verge, [(*q, F) for q in (side if e > 0 else side[::-1])])
        for i in range(12):
            y0 = -54+9*i
            stone.face(turf[i % 2], [(-35.5, y0, F), (35.5, y0, F), (35.5, y0+9, F), (-35.5, y0+9, F)])

        def mark(x0, y0, x1, y1):
            stone.face('dfe2da', [(x0, y0, F+.1), (x1, y0, F+.1), (x1, y1, F+.1), (x0, y1, F+.1)])
        w = .15
        for sg in (-1, 1):
            mark(sg*34-w, -52.5, sg*34+w, 52.5)
            mark(-34, sg*52.5-w, 34, sg*52.5+w)
            for u, d in ((20.15, 16.5), (9.15, 5.5)):
                y0, y1 = sorted((sg*52.5, sg*(52.5-d)))
                mark(-u-w, y0, -u+w, y1)
                mark(u-w, y0, u+w, y1)
                mark(-u, sg*(52.5-d)-w, u, sg*(52.5-d)+w)
            for u in (-3.72, 3.72):
                steel.box('e4e6e4', u, sg*52.5, .12, .12, F, F+2.5)
            steel.box('e4e6e4', 0, sg*52.5, 7.56, .12, F+2.44, F+2.56)
        mark(-34, -w, 34, w)
        for k in range(24):
            a, b = 2*pi*k/24, 2*pi*(k+1)/24
            stone.face('dfe2da', [(9.3*cos(a), 9.3*sin(a), F+.1), (9.3*cos(b), 9.3*sin(b), F+.1), (9*cos(b), 9*sin(b), F+.1), (9*cos(a), 9*sin(a), F+.1)])

    def board(self, a, width=22, lift=2, tall=8.5, f=.9):
        """Score board that faces the pitch."""
        a = radians(a)
        x, y, _ = self.at(a, f)
        h = self.top(a)+lift
        d = atan2(self.pitch[1]-y, self.pitch[0]-x)
        put = lambda m: Placed(m, self.turn+d-pi/2, *self.world((x, y)))
        stone, steel, glow = [put(m) for m in self.mats]
        steel.box(DARK, 0, 0, width, 1.4, h, h+tall)
        glow.box('5b6b72', 0, .76, width-1.4, .12, h+.7, h+tall-.7)
        for u in (-width*.36, width*.36):
            steel.box(STEEL, u, -.3, .8, .8, h-lift-2, h+.2)

    def masts(self, places, height=34, f=1.06):
        """Flood light masts with a tilted lamp frame."""
        for deg in places:
            a = radians(deg)
            x, y, _ = self.at(a, f)
            d = atan2(self.pitch[1]-y, self.pitch[0]-x)
            stone, steel, glow = [Placed(m, self.turn+d-pi/2, *self.world((x, y))) for m in self.mats]
            for lo, hi, w in ((self.base, height*.5, 1.0), (height*.5, height, .6)):
                steel.box('9aa1a4', 0, 0, w, w, lo, hi)
            for r in range(4):
                steel.box('6d7478', 0, .55, 8, .5, height-6+r*1.7, height-5.8+r*1.7)
                glow.box('f4f1e4', 0, .85, 7.6, .12, height-5.8+r*1.7, height-4.8+r*1.7)

    def gate(self, a, width, depth=9, high=5.2, color='b3ada1'):
        """Entrance hall with a canopy on the street side."""
        a = radians(a)
        x, y, _ = self.at(a, 1)
        p, q = self.at(a-.02, 1), self.at(a+.02, 1)
        d = atan2(q[1]-p[1], q[0]-p[0])+pi        # local +y points out
        stone, steel, glow = [Placed(m, self.turn+d, *self.world((x, y))) for m in self.mats]
        stone.box(color, 0, depth/2-1, width, depth, self.base, .3)
        solid(steel, 'dcdfde', rect(0, depth/2+.5, width+3, depth+3), high, high+.7, bottom=True)
        for k in range(5):
            stone.box(PALE, (k-2)*width/4.4, depth, .8, .8, .3, high)
        glow.box('b3a684', 0, 1.2, width-3, .4, .4, high-.4)
        for k in range(9):
            steel.box(DARK, (k-4)*(width-3)/8, 1.45, .16, .14, .4, high)

    def deck(self, back, h, color, rail='6d9a86'):
        """Raised walk around the stadium with a retaining wall. back: ring like the stands."""
        keep, self.front, self.back = (self.front, self.back), self.back, back
        for i, a, b in self.pairs():
            self.quad(self.stone, color if i % 2 == 0 else '7d6a5c', a, b, 0, h, 1, h)
            self.quad(self.stone, 'a29d92', a, b, 1, h+1.1, 1, self.base)
            self.quad(self.stone, rail, a, b, .97, h, .97, h+1.1)
            self.quad(self.stone, rail, a, b, .97, h+1.1, 1, h+1.1)
        self.front, self.back = keep

    def save(self, name):
        house.export(name, self.mats)

    def site(self, extra=(), steps=28, skirt=None):
        """Outline, collision and floor for scripts/regional-landmarks/bespoke, x east and z south."""
        r = lambda p: [round(p[0], 1), round(-p[1], 1)]
        ang = [2*pi*i/steps for i in range(steps)]
        W = lambda a, f: r(self.world(self.at(a, f)))
        coll = []
        for a, b in zip(ang, ang[1:]+[2*pi]):
            m = (a+b)/2
            for f0, f1 in ((0, .5), (.5, 1)):
                h = self.FIELD+1.3+(self.top(m)-self.FIELD-1.3)*(f0+f1)/2
                coll.append(dict(pts=[W(a, f0), W(b, f0), W(b, f1), W(a, f1)], h=round(h if f0 == 0 else self.top(m)+1.1, 1)))
        keep = self.back
        if skirt:
            self.back = skirt
        edge = [W(a, 1.0) for a in ang]
        self.back = keep
        return dict(outline=edge, coll=coll+list(extra), plat=[dict(pts=[W(a, 0) for a in ang], h=round(self.FIELD+.03, 2))])
