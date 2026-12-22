"""Seams, overlays, eyelets, grain and soles painted on the flat pieces of a shoe (see shoes.py). Colours are linear."""
import numpy as np
from fabric import Sheet, bend

DOT = np.stack([np.cos(np.linspace(0, 6.283, 16)), np.sin(np.linspace(0, 6.283, 16))], 1)


class Paint:
    """Draws on one shoe in shoe terms: station s along the foot and height f (0 sole, 1 top) of the upper."""

    def __init__(self, q, colour, pixels):
        self.q, self.made = q, q['made']; self.S = Sheet(q, colour, pixels); self.colour = np.array(colour, 'f4')
        self.grid = {g: q['panels']['upper' + g].p.reshape(self.made.n, self.made.m, 2) for g in ('In', 'Out') if 'upper' + g in q['panels']}

    def at(self, side, s, f):
        g = self.grid[side]; i = np.interp(s, self.made.s, np.arange(self.made.n)); j = np.clip(f, 0, 1) * (self.made.m - 1); a, b = min(int(i), self.made.n - 2), min(int(j), self.made.m - 2); u, w = i - a, j - b
        return (g[a, b] * (1 - w) + g[a, b + 1] * w) * (1 - u) + (g[a + 1, b] * (1 - w) + g[a + 1, b + 1] * w) * u

    def path(self, side, points, n=40):
        """A smooth line through (s, f) points."""
        return bend([self.at(side, *p) for p in points], n)

    def ridge(self, side, a, b):
        """The top line of the upper, a hair outside its edge."""
        return np.array([self.at(side, s, 1) + [0, .0008] for s in np.linspace(a, b, 12)])

    def seam(self, side, points, thread=None, rows=(.0022,), dip=-.6, gain=.82, flip=1):
        n = 'upper' + side; p = self.path(side, points); S = self.S; S.line(n, p, .0012, dip, soft=.0005); S.shade(n, p, .0032, gain, .001)
        t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; k = np.stack([-t[:, 1], t[:, 0]], 1) * flip
        for d in rows if thread is not None else (): S.stitches(n, p + k * d, thread, .0019, .0008, .0005)

    def overlay(self, side, points, colour=None, height=.8, thread=None, gain=1., rows=(.0022,)):
        """A second layer sewn on: raised, with an edge and stitches just inside."""
        n = 'upper' + side; S = self.S; c = self.path(side, points, 90); S.shade(n, np.vstack([c, c[:1]]), .0045, .74, .0014); S.fill(n, c, height, colour, gain, .0003)
        if thread is not None:
            from matplotlib.path import Path
            t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; k = np.stack([-t[:, 1], t[:, 0]], 1); k *= 1 if Path(c).contains_points(c + k * .003).mean() > .5 else -1
            for d in rows: S.stitches(n, c + k * d, thread, .0019, .0008, .0005)

    def band(self, panel, colour, lo=None, hi=None, height=0.):
        """Fill a strip of a panel between two heights."""
        p = self.q['panels'][panel].p; a, b = p.min(0) - .004, p.max(0) + .004; lo = a[1] if lo is None else lo; hi = b[1] if hi is None else hi
        self.S.fill(panel, np.array([[a[0], lo], [b[0], lo], [b[0], hi], [a[0], hi]]), height, colour)

    def eyelets(self, metal=None, back=.0145):
        R = self.made.rows()
        for g in ('In', 'Out'):
            for a in R:
                c = self.at(g, a, 1) - [0, back]
                if metal is not None: self.S.fill('upper' + g, c + DOT * .0029, .5, metal)
                self.S.fill('upper' + g, c + DOT * .0016, -.6, (.02, .02, .02))

    def grain(self, scale=.0016, deep=.10):
        """Fine leather grain in the relief."""
        from PIL import Image
        S = self.S; k = int(S.q['sheet'] / scale); S.h += np.asarray(Image.fromarray(S.R.normal(size=(k, k)).astype('f4')).resize((S.n, S.n), Image.BICUBIC)) * deep

    def creases(self, count=5, deep=-.35, at=(.66, .74)):
        """Lines across the vamp where the toes bend."""
        R = self.S.R
        for a in np.linspace(*at, count):
            for g in ('In', 'Out'): self.S.line('upper' + g, self.path(g, [(a + R.normal() * .003, 1), (a + R.normal() * .006, .85), (a + .012 + R.normal() * .006, R.uniform(.55, .7))]), .0016, deep * R.uniform(.5, 1), soft=.0012)

    def welt(self, colour, side, thread=None, tread=None, lines=(), heel=None):
        """The sole: its edge, stitches on top, grooves and tread."""
        S = self.S; w = self.q['panels']['wall'].p; a, b = w[:, 0].min(), w[:, 0].max(); low = w[:, 1].min(); self.band('wall', side)
        if colour is not None: self.band('wall', colour, -.0012)
        if thread is not None: S.stitches('wall', np.array([[a, .0016], [b, .0016]]), thread, .0024, .0011, .0006)
        for y, d in lines: S.line('wall', np.array([[a, -y], [b, -y]]), .0010, d, soft=.0004); S.shade('wall', np.array([[a, -y], [b, -y]]), .002, .75, .0008)
        self.band('tread', tread if tread is not None else np.array(side) * .7); t = self.q['panels']['tread'].p; lo, hi = t.min(0), t.max(0)
        for i, y in enumerate(np.arange(lo[1], hi[1], .0065)): z = np.linspace(lo[0], hi[0], 24); S.line('tread', np.stack([z, y + .002 * (-1.) ** np.arange(24)], 1), .0018, -1.3)
        for g in self.grid: p = self.grid[g][:, 0]; S.shade('upper' + g, p + [0, .0015], .005, .55, .0015)

    def knit(self, panel, colour, rib=.0032, top=.02):
        """A sock or knitted lining: ribs."""
        self.band(panel, colour); p = self.q['panels'][panel].p; a, b = p.min(0), p.max(0)
        for x in np.arange(a[0], b[0], rib): l = np.array([[x, a[1]], [x, b[1]]]); self.S.line(panel, l, rib * .45, .5, soft=.0005); self.S.shade(panel, l + [rib / 2, 0], rib * .35, .84, .0005)
        self.S.line(panel, np.array([[a[0], b[1] - top], [b[0], b[1] - top]]), .0012, -.4, soft=.0006)

    def lace(self, colour):
        self.band('lace', colour); p = self.q['panels']['lace'].p; lo, hi = p.min(0), p.max(0)
        for x in np.arange(lo[0], hi[0], .0018): self.S.line('lace', np.array([[x, lo[1]], [x + .0012, hi[1]]]), .0006, -.22, soft=.0002)

    def lining(self, colour, edge=None, edge_at=.0022):
        p = 'collar' if 'collar' in self.q['panels'] else 'shaft'
        if p == 'collar': self.band(p, colour, self.made.o['roll'] * 1.9); a, b = self.q['panels'][p].p[:, 0].min(), self.q['panels'][p].p[:, 0].max(); self.S.shade(p, np.array([[a, 0], [b, 0]]), .0022, .8, .0008)
        else: h = self.made.shaft_rows; self.band(p, colour, h[-3])

    def done(self, base, **fx):
        q = self.q; self.S.save(base); q['uv'][q['twin']:] = q['uv'][:q['twin']]; q['c'] = q['shade'][:, None] * np.ones(3); return fx


def leather(q, base, colour=(.80, .79, .76), pixels=1024, **look):
    return globals()[q['o'].get('paint') or q['name'].replace('-', '_')](q, base, colour, pixels, **look)


def sneakers(q, base, colour, pixels, sole=(.78, .76, .71), thread=(.70, .69, .66), lace=(.86, .86, .84), sock=(.82, .82, .81), heel=(.62, .62, .60)):
    """Plain court shoe in smooth leather."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.02, .012); P.grain(deep=.05); t = q['o']['throat']; r = P.made.rows(); low = r[0] + .03
    for g in ('In', 'Out'):
        P.seam(g, [(.80, 0), (.775, .35), (.745, .7), (.735, 1)], thread, (.0022, .0044), flip=-1)                          # toe cap
        for a in np.arange(.70, .635, -.016):                                                                             # air holes in rows
            for f in (.97, .90, .83): S.fill('upper' + g, P.at(g, a + (1 - f) * .10, f) + DOT * .0008, -.4, gain=.55, soft=.0002)
        P.overlay(g, [(low + .012, 1), (low + .012, .80), (low - .02, .70), (t + .06, .60), (t - .06, .60), (t - .13, .52), (t - .13, .2), (t - .10, 0), (t - .18, 0), (t - .19, .5), (t - .16, .99), (t - .06, 1), (t + .05, 1)], None, .7, thread, 1.0)
        P.overlay(g, [(0, .02), (.13, .02), (.15, .4), (.13, .7), (.07, .86), (0, .88)], heel, .7, thread)
    P.eyelets(); P.creases(4, -.22, (.68, .73)); P.lace(lace); P.lining(np.array(colour) * .62); P.knit('sock', sock)
    P.welt(sole, sole, thread, np.array(sole) * .6, [(.0065, -.5), (.0215, -.6)]); y = q['panels']['tongue'].p[:, 1].max(); S.stitches('tongue', np.array([[-.02, y - .004], [.02, y - .004]]), thread, .0021, .0009, .0005)
    return P.done(base, weave='pores', amt=.30, fuzz=0, rough=.52)


def runners(q, base, colour, pixels, sole=(.80, .79, .76), accent=(.80, .20, .05), second=(.10, .13, .17), thread=(.5, .5, .5), lace=(.82, .82, .80), sock=(.82, .82, .81)):
    """Running shoe: airy mesh, welded overlays in two colours, thick foam sole."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.02, .012); t = q['o']['throat']; r = P.made.rows(); low = r[0] + .03
    for g in ('In', 'Out'):
        n = 'upper' + g; p = P.grid[g].reshape(-1, 2); a, b = p.min(0), p.max(0)
        for i, y in enumerate(np.arange(a[1], b[1], .0026)):
            for x in np.arange(a[0], b[0], .0034): S.fill(n, np.array([x + (i % 2) * .0017, y]) + DOT[::3] * .0008, -.5, gain=.62, soft=.0003)
        c = [(.925, 1), (.922, .95), (.91, .8), (.87, .42), (.78, .17), (.66, .12), (.62, 0)]; S.fill(n, np.vstack([P.at(g, 1, 0), P.ridge(g, 1, c[0][0]), P.path(g, c)]), .5, second); S.shade(n, P.path(g, c), .004, .75, .0014)          # bumper
        P.overlay(g, [(0, .02), (.16, .02), (.21, .25), (.17, .62), (.08, .98), (0, 1)], second, .7, None); P.overlay(g, [(.015, .55), (.10, .52), (.09, .66), (.015, .72)], accent, .4)
        P.overlay(g, [(low + .012, 1), (low + .01, .82), (t + .05, .72), (t - .05, .74), (t - .10, .98), (t, 1), (t + .06, 1)], second, .5, None)
        P.overlay(g, [(.30, .02), (.60, .02), (.575, .30), (.50, .60), (.455, .72), (.40, .72), (.385, .35)], second, .5, None); P.overlay(g, [(.315, .02), (.345, .02), (.405, .38), (.415, .72), (.40, .72), (.38, .36)], accent, .3)          # one broad stay at the arch
    P.eyelets(back=.014); P.lace(lace); P.lining(np.array(second) * .8); P.knit('sock', sock); P.band('tongue', np.array(colour) * .9)
    P.welt(sole, sole, None, second, [(.006, -.6), (.0135, -.9), (.0145, -.9)]); w = q['panels']['wall'].p; a, b, lo = w[:, 0].min(), w[:, 0].max(), w[:, 1].min()
    S.fill('wall', np.array([[a, -.0135], [b, -.0135], [b, -.017], [a, -.017]]), -.2, accent); S.fill('wall', np.array([[a, lo], [b, lo], [b, lo + .005], [a, lo + .005]]), .2, second)
    for x in np.arange(a, b, .011): S.line('wall', np.array([[x, -.019], [x + .006, lo + .006]]), .0018, -.7, soft=.0006)
    return P.done(base, weave='nylon', amt=.55, fuzz=0, rough=.72)


def derby(q, base, colour, pixels, sole=(.030, .024, .020), thread=(.34, .32, .29), lace=(.45, .44, .42), sock=(.055, .055, .06)):
    """Plain leather derby: quarters with open lacing over the vamp, stitched welt, stacked heel."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); P.grain(deep=.045); t = q['o']['throat']; r = P.made.rows(); low = r[0] + .022
    for g in ('In', 'Out'):
        P.overlay(g, [(low, 1), (low + .004, .88), (low - .012, .72), (t + .02, .56), (t + .015, .30), (t + .045, 0), (0, 0), (0, 1), (t - .2, 1), (t, 1)], None, 1.0, thread, 1., (.0020, .0040))
        P.seam(g, [(.085, 1), (.10, .6), (.11, 0)], thread, (.0020,)); n = 'upper' + g; S.shade(n, P.path(g, [(.9, .2), (.98, .5), (1, .9)]), .03, .90, .012)
    for a in r:
        for g in ('In', 'Out'): c = P.at(g, a, 1) - [0, .0145]; S.fill('upper' + g, c + DOT * .0015, -.5, (.02, .02, .02))
    P.creases(5, -.32, (.665, .745)); P.lace(lace); P.lining((.38, .27, .17)); P.knit('sock', sock, .0024); P.band('tongue', np.array(colour) * .92)
    P.welt(None, sole, (.20, .17, .13), np.array(sole) * .8, [(.0050, -.4), (.0095, -.3), (.0140, -.3)])
    return P.done(base, weave='pores', amt=.22, fuzz=0, rough=.34)


def ankle_boots(q, base, colour, pixels, sole=(.028, .024, .022), thread=(.36, .34, .31), elastic=(.10, .10, .10)):
    """Pull-on ankle boot with elastic at the sides and loops at front and back."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); P.grain(deep=.045); h = P.made.shaft_rows; p = q['panels']['shaft'].p; a, b = p[:, 0].min(), p[:, 0].max(); w = b - a; top = h[-4]
    for m in (-w * .25, w * .25):                                   # the side panel narrows downwards
        c = np.array([[m - .027, top - .002], [m + .027, top - .002], [m + .024, h[2]], [m + .012, .004], [m - .012, .004], [m - .024, h[2]]]); c = bend(np.vstack([c[1:], c[:1]]), 50); S.fill('shaft', np.vstack([c, [[m, top]]]), -.8, elastic)
        for x in np.arange(m - .026, m + .026, .0026): k = max(.006, .006 + (abs(x - m) / .027) ** 3 * .045); S.line('shaft', np.array([[x, k], [x, top - .003]]), .0011, .7, soft=.0004); S.shade('shaft', np.array([[x + .0013, k], [x + .0013, top - .003]]), .0009, .6, .0003)
        S.stitches('shaft', c + (c - [m, h[2]]) / np.linalg.norm(c - [m, h[2]], axis=1, keepdims=True) * .0024, thread, .0019, .0008, .0005); S.shade('shaft', c, .004, .7, .0012)
    for x in (a, b): S.line('shaft', np.array([[x, 0], [x, top]]), .0024, -.6, soft=.0006); S.stitches('shaft', np.array([[x + .003 * np.sign(-x), 0], [x + .003 * np.sign(-x), top]]), thread, .0019, .0008, .0005)
    S.stitches('shaft', np.array([[a, top - .003], [b, top - .003]]), thread, .0019, .0008, .0005)
    for g in ('In', 'Out'): P.seam(g, [(.36, 1), (.40, .6), (.43, .25), (.44, 0)], thread, (.0020, .0040), flip=1); P.seam(g, [(.33, 1), (.27, .55), (.24, 0)], thread, (.0020,)); S.shade('upper' + g, P.path(g, [(.9, .2), (.98, .5), (1, .9)]), .03, .90, .012)
    P.creases(4, -.28, (.63, .72)); P.lining((.36, .26, .17)); P.welt(None, sole, (.20, .17, .13), np.array(sole) * .8, [(.0055, -.4), (.0105, -.3), (.0155, -.3)])
    return P.done(base, weave='pores', amt=.24, fuzz=0, rough=.40)


def winter_boots(q, base, colour, pixels, sole=(.045, .043, .042), rubber=(.075, .072, .07), thread=(.5, .5, .5), lining=(.72, .68, .60), lace=(.12, .12, .125)):
    """Padded snow boot: rubber foot, quilted shaft, pile lining."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); h = P.made.shaft_rows; p = q['panels']['shaft'].p; a, b = p[:, 0].min(), p[:, 0].max(); top = h[-4]
    for g in ('In', 'Out'):
        c = [(.86, 1), (.857, .95), (.835, .80), (.76, .58), (.55, .42), (.3, .44), (.12, .60), (0, .62)]; pts = np.vstack([P.at(g, 1, 0), P.ridge(g, 1, .86), P.path(g, c), P.at(g, 0, 0)]); n = 'upper' + g; S.fill(n, pts, 1.2, rubber, soft=.0004); S.shade(n, P.path(g, c), .005, .7, .0016)
        S.line(n, P.path(g, [(x, f - .10) for x, f in c]), .0016, -.5, soft=.0006); P.seam(g, [(.60, .5), (.56, .75), (.55, 1)], thread, (.0022,))
    for y in np.arange(.018, top - .012, .030):
        l = np.array([[a, y], [b, y]]); S.line('shaft', l, .0020, -1.6, soft=.0010); S.shade('shaft', l, .010, .74, .0035); S.stitches('shaft', l, thread, .0026, .0014, .0005)
        for x in np.arange(a, b, .008): x += S.R.normal() * .002; k = S.R.uniform(.006, .012); [S.line('shaft', np.array([[x, y], [x + S.R.normal() * .003, y + g * k]]), .0022, S.R.uniform(-.8, -.3), soft=.0010) for g in (-1, 1)]
    P.band('shaft', lining, top - .008); R = S.R
    for _ in range(5000): c = np.array([R.uniform(a, b), R.uniform(top - .010, h[-1])]); S.line('shaft', np.array([c, c + R.normal(size=2) * .002]), .0014, R.uniform(.2, .9), soft=.0004)
    for _ in range(900): c = np.array([R.uniform(a, b), top - .010 + abs(R.normal()) * .002]); S.line('shaft', np.array([c, c + [R.normal() * .0015, -.004]]), .0010, .5, lining, soft=.0002)
    P.lace(lace); P.eyelets((.35, .35, .36)); P.welt(None, sole, None, np.array(sole) * .8, [(.0060, -.8), (.0125, -.6)]); w = q['panels']['wall'].p; lo = w[:, 1].min()
    for x in np.arange(w[:, 0].min(), w[:, 0].max(), .013): S.fill('wall', np.array([[x, lo - .002], [x + .005, lo - .002], [x + .0035, lo + .012], [x + .0015, lo + .012]]), -2., gain=.5)
    return P.done(base, weave='nylon', amt=.40, fuzz=.05, rough=.58)


def flats(q, base, colour, pixels, sole=(.05, .04, .035), thread=(.60, .58, .54)):
    """Soft ballet flat with a small bow."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); P.grain(deep=.04)
    for g in ('In', 'Out'): P.seam(g, [(.46, 0), (.45, .5), (.44, 1)], thread, (.0018,)); S.shade('upper' + g, P.path(g, [(.9, .3), (.98, .6), (1, 1)]), .02, .92, .010)
    P.creases(4, -.2, (.80, .84)); P.lining((.50, .38, .27)); p = q['panels']['collar'].p; S.stitches('collar', np.array([[p[:, 0].min(), .0016], [p[:, 0].max(), .0016]]), thread, .0018, .0009, .0004)
    P.welt(None, sole, None, np.array(sole) * .9)
    return P.done(base, weave='pores', amt=.22, fuzz=0, rough=.38)


def pumps(q, base, colour, pixels, **look):
    """Plain court shoe with a low block heel."""
    return flats(q, base, colour, pixels, **look)


def slides(q, base, colour, pixels, bed=(.40, .39, .37)):
    """Moulded house and bath slippers in one soft plastic."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .012); p = q['panels']['band'].p; a, b = p.min(0), p.max(0); P.band('bed', bed)
    for y in (a[1] + .012, b[1] - .012): S.line('band', np.array([[a[0], y], [b[0], y]]), .0022, -.8, soft=.0007); S.shade('band', np.array([[a[0], y], [b[0], y]]), .003, .82, .001)
    for x in np.arange(a[0] + .02, b[0] - .018, .011):                                                                    # soft ribs across the band
        S.line('band', np.array([[x, a[1] + .020], [x, b[1] - .020]]), .0042, .9, soft=.0010)
    t = q['panels']['bed'].p; lo, hi = t.min(0), t.max(0)
    for i, x in enumerate(np.arange(lo[0] + .008, hi[0], .0065)):
        for y in np.arange(lo[1] + .004 + (i % 2) * .00325, hi[1], .0065): S.fill('bed', np.array([x, y]) + DOT[::2] * .0016, .6, gain=1.06, soft=.0004)
    P.welt(np.array(colour) * .96, np.array(colour) * .96, None, np.array(colour) * .7, [(.007, -.5)])
    return P.done(base, weave='pores', amt=.12, fuzz=0, rough=.60)


def loafers(q, base, colour, pixels, sole=(.030, .024, .020), thread=(.30, .27, .24)):
    """Slip-on leather shoe: a raised seam around the vamp and a strap across it."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); P.grain(deep=.045); t = q['o']['throat']
    for g in ('In', 'Out'):
        n = 'upper' + g; c = P.path(g, [(t - .10, .99), (t + .04, .80), (.70, .70), (.82, .74), (.90, .88), (.915, 1)]); S.line(n, c, .0040, 1.3, soft=.0012); S.shade(n, c, .0060, .74, .0016)          # the gathered seam
        for a in range(3, 38, 2): S.line(n, np.array([c[a], c[a] + (c[a + 1] - c[a - 1])[::-1] * [-1, 1] / np.linalg.norm(c[a + 1] - c[a - 1]) * .0032]), .0009, -.7, soft=.0004)
        P.overlay(g, [(t + .025, 1), (t + .03, .72), (t + .005, .36), (t - .02, 0), (t + .065, 0), (t + .085, .36), (t + .115, .72), (t + .12, 1)], None, 1.1, thread, .97)
        P.seam(g, [(.085, 1), (.10, .6), (.11, 0)], thread, (.0020,)); S.shade(n, P.path(g, [(.93, .3), (.98, .6), (1, .9)]), .02, .90, .010)
    P.creases(4, -.24, (.72, .77)); P.lining((.38, .27, .17)); P.welt(None, sole, (.20, .17, .13), np.array(sole) * .8, [(.0050, -.4), (.0095, -.3)])
    return P.done(base, weave='pores', amt=.22, fuzz=0, rough=.36)


def work_boots(q, base, colour, pixels, sole=(.040, .037, .034), thread=(.52, .47, .36), lace=(.12, .11, .10), lining=(.22, .20, .18)):
    """Safety boot: stout leather, toe cap, padded top edge, heavy rubber sole."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.05, .02); P.grain(.0019, .09); h = P.made.shaft_rows; p = q['panels']['shaft'].p; a, b = p[:, 0].min(), p[:, 0].max(); top = h[-4]
    for g in ('In', 'Out'):
        P.seam(g, [(.80, 0), (.775, .35), (.75, .7), (.74, 1)], thread, (.0022, .0044), flip=-1); n = 'upper' + g; S.shade(n, P.path(g, [(.9, .2), (.98, .5), (1, .9)]), .03, .88, .012)
        P.overlay(g, [(0, .02), (.17, .02), (.20, .4), (.16, .8), (.06, .98), (0, 1)], None, .8, thread, .94); P.seam(g, [(.44, 0), (.47, .4), (.52, .75), (.53, 1)], thread, (.0022, .0044), flip=1)
    for y in (top - .030, top - .016): l = np.array([[a, y], [b, y]]); S.line('shaft', l, .0022, -1.1, soft=.0010); S.shade('shaft', l, .008, .80, .003); S.stitches('shaft', l + [0, .003], thread, .0022, .0011, .0005)
    for x in (a, b): S.line('shaft', np.array([[x, 0], [x, top]]), .0024, -.6, soft=.0006); S.stitches('shaft', np.array([[x + .004 * np.sign(-x), 0], [x + .004 * np.sign(-x), top]]), thread, .0021, .0010, .0005)
    for m in (-(b - a) * .34, (b - a) * .34): S.stitches('shaft', np.array([[m, .002], [m * 1.04, top - .032]]), thread, .0021, .0010, .0005); S.shade('shaft', np.array([[m, .002], [m * 1.04, top - .032]]), .003, .82, .001)
    P.lace(lace); P.eyelets((.35, .35, .36)); P.creases(4, -.34, (.64, .71)); P.lining(lining); P.welt(None, sole, thread, np.array(sole) * .8, [(.0060, -.8), (.0125, -.6)]); w = q['panels']['wall'].p; lo = w[:, 1].min()
    for x in np.arange(w[:, 0].min(), w[:, 0].max(), .015): S.fill('wall', np.array([[x, lo - .002], [x + .006, lo - .002], [x + .0045, lo + .011], [x + .0015, lo + .011]]), -2., gain=.5)
    return P.done(base, weave='pores', amt=.34, fuzz=0, rough=.58)


def long_boots(q, base, colour, pixels, sole=(.028, .024, .022), thread=(.36, .34, .31), metal=(.40, .39, .37)):
    """Leather boot up to the calf with a zip at the inner side."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.03, .02); P.grain(deep=.045); h = P.made.shaft_rows; p = q['panels']['shaft'].p; a, b = p[:, 0].min(), p[:, 0].max(); w = b - a; top = h[-4]
    for x in (a, b): S.line('shaft', np.array([[x, 0], [x, top]]), .0024, -.6, soft=.0006); S.stitches('shaft', np.array([[x + .003 * np.sign(-x), 0], [x + .003 * np.sign(-x), top]]), thread, .0019, .0008, .0005)
    z = np.array([[a + w * .25, .004], [a + w * .25, top - .006]]); S.shade('shaft', z, .006, .7, .002); S.line('shaft', z, .0030, -.8, metal, soft=.0005); [S.stitches('shaft', z + [d, 0], thread, .0019, .0008, .0005) for d in (-.007, .007)]
    S.stitches('shaft', np.array([[a, top - .003], [b, top - .003]]), thread, .0019, .0008, .0005); S.shade('shaft', np.array([[a, .010], [b, .010]]), .022, .88, .010)
    for y, k in ((.022, .8), (.038, 1.), (.056, .6)): x = np.linspace(a, b, 60); S.line('shaft', np.c_[x, y + .005 * np.sin(x * 70 + y * 90)], .006, -k, soft=.004)          # soft folds over the ankle
    for g in ('In', 'Out'): P.seam(g, [(.33, 1), (.27, .55), (.24, 0)], thread, (.0020,)); S.shade('upper' + g, P.path(g, [(.9, .2), (.98, .5), (1, .9)]), .03, .90, .012)
    P.creases(4, -.28, (.63, .72)); P.lining((.30, .24, .18)); P.welt(None, sole, (.10, .09, .08), np.array(sole) * .8, [(.0055, -.4), (.0105, -.3), (.0155, -.3)])
    return P.done(base, weave='pores', amt=.32, fuzz=0, rough=.46)


def fur_boots(q, base, colour, pixels, sole=(.40, .34, .26), thread=(.50, .47, .42), lining=(.74, .69, .60)):
    """Soft suede boot with a woolly lining that shows at the top."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.05, .05); S.noise(.0022, .05); h = P.made.shaft_rows; p = q['panels']['shaft'].p; a, b = p[:, 0].min(), p[:, 0].max(); top = h[-4]; R = S.R
    for g in ('In', 'Out'): P.seam(g, [(.80, 0), (.78, .35), (.74, .7), (.72, 1)], thread, (.0026,), flip=-1); P.seam(g, [(.13, 1), (.14, .6), (.15, 0)], thread, (.0026,)); S.shade('upper' + g, P.path(g, [(.9, .2), (.98, .5), (1, .9)]), .03, .88, .012)
    for x in (a, b): S.line('shaft', np.array([[x, 0], [x, top]]), .006, .8, soft=.0015); S.shade('shaft', np.array([[x, 0], [x, top]]), .009, .74, .003)
    P.band('shaft', lining, top - .010)
    for _ in range(5000): c = np.array([R.uniform(a, b), R.uniform(top - .012, h[-1])]); S.line('shaft', np.array([c, c + R.normal(size=2) * .002]), .0014, R.uniform(.2, .9), soft=.0004)
    P.creases(4, -.30, (.60, .70)); P.lining(lining); P.welt(None, sole, None, np.array(sole) * .8, [(.0060, -.6)])
    return P.done(base, weave='wool', amt=.30, fuzz=.35, rough=.96)


def gomusin(q, base, colour, pixels):
    """Rubber shoe worn with hanbok: one smooth piece with a thin rim, sole in the same colour."""
    P = Paint(q, colour, pixels); S = P.S; S.noise(.02, .02); c = np.array(colour)
    for g in ('In', 'Out'): S.line('upper' + g, P.path(g, [(.02, .93), (.3, .92), (.62, .92), (.72, .94)]), .0016, .6, soft=.0006); S.shade('upper' + g, P.path(g, [(.02, .90), (.3, .89), (.62, .89), (.72, .91)]), .0016, .88, .0008)
    P.lining(c * .86); P.welt(c * .96, c * .96, None, c * .8, [(.003, -.3)])
    return P.done(base, weave='pores', amt=.06, fuzz=0, rough=.34)
