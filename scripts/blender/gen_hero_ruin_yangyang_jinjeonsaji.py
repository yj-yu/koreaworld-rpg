"""Three storey pagoda of the Jinjeonsa temple site, Yangyang, with its carved
heavenly beings, eight guardians and four Buddhas, on a level lawn inside a green fence.

python3 scripts/blender/gen_hero_ruin_yangyang_jinjeonsaji.py
Game frame: metres, +Y up, front facing +Z, origin at the pagoda, y = 0 on the
natural slope there.
"""
from math import cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_ruin_wonju_geodonsaji import Ruin, noise, tone  # noqa: E402

m = Ruin('ruin-yangyang-jinjeonsaji', 12)
TOP = 1.3
m.gain = .72
STONE = 'a29f96'
RELIEF = 'afaba0'
def disc(x, y, z, rx, ry, color, n=10):
    m.face([(x + rx * cos(i * tau / n), y + ry * sin(i * tau / n), z) for i in range(n)], color)


def lotus(y, w, n=5):
    for i in range(n):
        m.blob(-w / 2 + w * (i + .5) / n, y, 0, w / n * .52, .035, .04, tone(RELIEF, .96), 5, 3, 0, True)


def heavenly(x, y, h, turn):
    """Seated heavenly being with a double halo and a flying scarf."""
    m.frame, keep = (*shift(x, y), *m.frame[3:]), m.frame
    disc(0, h * .5, .004, h * .33, h * .46, '8b8475')
    disc(0, h * .78, .008, h * .19, h * .19, '9d9686', 8)
    lotus(.035, h * .85, 4)
    m.blob(0, h * .2, 0, h * .36, h * .1, .055, RELIEF, 6, 3, 0, True)
    m.blob(0, h * .44, 0, h * .15, h * .2, .055, RELIEF, 6, 3, 0, True)
    m.blob(0, h * .78, .008, h * .1, h * .13, .055, tone(RELIEF, 1.06), 6, 3, 0, True)
    for s in (-1, 1):
        e = h * (.36 if s == turn else .27)
        m.tube([(s * h * .14, h * .56, .03), (s * h * .27, h * .4, .045), (s * h * (.03 if s != turn else .24), e, .05)], [.022, .02, .016], RELIEF, 4)
        m.tube([(s * h * .2, h * .66, .015), (s * h * .42, h * .74, .02), (s * h * .47, h * .4, .02), (s * h * .56, h * .18, .015)], [.008, .013, .013, .005], tone(RELIEF, .95), 3)
    m.frame = keep


def shift(x, y):
    fx, fy, fz, a, k = m.frame
    return fx + k * x * cos(a), fy + k * y, fz - k * x * sin(a)


def guardian(x, y, h, i):
    """One of the eight legions: armour, spread knees, helmet and weapon, seated on cloud."""
    m.frame, keep = (*shift(x, y), *m.frame[3:]), m.frame
    disc(0, h * .76, .006, h * .2, h * .2, '8e8778', 9)
    for u, v, r in ((-.3, .06, .13), (0, .03, .15), (.3, .06, .13)):
        m.blob(u * h, v * h + .02, 0, r * h, .05, .05, tone(RELIEF, .9), 5, 3, 0, True)
    for s in (-1, 1):
        m.blob(s * h * .19, h * .2, 0, h * .17, h * .1, .075, RELIEF, 6, 3, 0, True)
        m.blob(s * h * .18, h * .56, 0, h * .075, h * .08, .07, tone(RELIEF, 1.04), 5, 3, 0, True)
        up = (i + (s > 0)) % 3 != 0
        m.tube([(s * h * .2, h * .55, .04), (s * h * .31, h * (.42 if up else .36), .06), (s * h * (.27 if up else .1), h * (.62 if up else .3), .06)], [.03, .027, .024], RELIEF, 4)
        m.tube([(s * h * .1, h * .92, .01), (s * h * .33, h * .82, .02), (s * h * .4, h * .5, .02), (s * h * .43, h * .18, .015)], [.006, .014, .014, .005], tone(RELIEF, .94), 3)
    m.blob(0, h * .43, 0, h * .16, h * .2, .085, RELIEF, 7, 3, 0, True)
    m.blob(0, h * .33, .03, h * .13, h * .045, .06, tone(RELIEF, 1.1), 6, 3, 0, True)
    m.blob(0, h * .75, .01, h * .095, h * .12, .075, tone(RELIEF, 1.08), 7, 3, 0, True)
    m.blob(0, h * .87, .01, h * (.05 + .02 * (i % 2)), h * .055, .055, tone(RELIEF, 1.02), 5, 3, 0, True)
    s = 1 if i % 2 else -1
    if i % 4 < 2:
        m.tube([(s * h * .27, h * .22, .07), (s * h * .28, h * .95, .06)], [.013, .009], tone(RELIEF, 1.1), 4)
    else:
        m.tube([(s * h * .27, h * .6, .07), (s * h * .1, h * .98, .04)], [.015, .007], tone(RELIEF, 1.1), 4)
    m.frame = keep


def buddha(h, i):
    disc(0, h * .5, .004, h * .4, h * .47, '8b8475', 12)
    disc(0, h * .47, .007, h * .33, h * .38, 'a09988', 12)
    disc(0, h * .74, .01, h * .2, h * .2, '8b8475', 10)
    lotus(.05, h * .84, 5)
    m.blob(0, h * .185, 0, h * .36, h * .1, .095, RELIEF, 8, 3, 0, True)
    m.blob(0, h * .42, 0, h * .175, h * .22, .1, RELIEF, 7, 3, 0, True)
    m.blob(0, h * .73, .01, h * .1, h * .125, .09, tone(RELIEF, 1.07), 7, 3, 0, True)
    m.blob(0, h * .87, .01, h * .055, h * .045, .06, tone(RELIEF, .97), 5, 3, 0, True)
    for s in (-1, 1):
        high = (i == 1 and s < 0) or i in (2, 3)
        m.tube([(s * h * .17, h * .55, .05), (s * h * .27, h * .36, .075), (s * h * .07, h * (.43 if high else .25), .11)], [.035, .032, .026], RELIEF, 5)
    if i == 1:
        m.blob(0, h * .42, .09, .03, .035, .035, tone(RELIEF, 1.12), 5, 3, 0, True)


def pagoda():
    k = 5.04 / 5.52
    m.at(0, TOP, 0, 0, k)
    c = STONE
    m.tier(3.25, -.3, .1, tone(c, .93))
    m.tier(2.95, .1, .2, c, -.03)
    w, y0, y1 = 2.62, .2, .74
    m.tier(w, y0, y1, tone(c, .88), low=.86, cap=False)
    m.pillars(w, y0, y1, 'b4ad9b', [-w / 2 + .08, 0, w / 2 - .08], .15, .035)

    def one(s):
        for i, x in enumerate((-.6, .6)):
            heavenly(x, y0 + .02, .5, 1 if (i + s) % 2 else -1)
    m.bay_all(w / 2, one)
    m.under(w, 2.92, y1, tone(c, .5))
    m.tier(2.92, y1, y1 + .11, c, cap=False)
    m.tier(2.92, y1 + .11, y1 + .17, c, -.24)
    y0, y1, w = .91, 1.93, 2.06
    m.tier(w + .1, y0, y0 + .06, c)
    m.tier(w, y0 + .06, y1, tone(c, .88), low=.86, cap=False)
    m.pillars(w, y0 + .06, y1, 'b4ad9b', [-w / 2 + .08, 0, w / 2 - .08], .15, .035)

    def two(s):
        for i, x in enumerate((-.475, .475)):
            guardian(x, y0 + .08, .88, s * 2 + i)
    m.bay_all(w / 2, two)
    m.under(w, 2.34, y1, tone(c, .5))
    m.tier(2.34, y1, y1 + .11, c, cap=False)
    m.tier(2.34, y1 + .11, y1 + .16, c, -.22)
    m.tier(1.26, y1 + .16, y1 + .22, c)
    y = y1 + .22
    for n, (w, h, roof, t) in enumerate(((1.1, .92, 1.92, .115), (.94, .28, 1.68, .1), (.83, .26, 1.46, .09))):
        m.tier(w, y, y + h, tone(c, .95), low=.88, cap=False)
        m.pillars(w, y, y + h, 'b6af9e', [-w / 2 + .06, w / 2 - .06], .12, .02)
        if n == 0:
            m.bay_all(w / 2, lambda s: (m.frame.__class__, set_up(y), buddha(.86, s), set_up(-y)))
        y = m.eaves(roof, y + h, .3, w * .84, .06, t, c, 5, .042, w)
    m.tier(.42, y, y + .06, c)
    m.tier(.5, y + .06, y + .17, c, .03)
    m.tier(.44, y + .17, y + .38, tone(c, .95), -.15)
    return (y + .38) * k + TOP


def set_up(d):
    x, y, z, a, k = m.frame
    m.frame = (x, y + k * d, z, a, k)


def ground(x, z):
    """Hillside round the pagoda, falling to the front."""
    return -.22 * z + (-.02 * x if z > 0 else 0)


def lawn():
    """Level lawn cut into the slope with grass banks."""
    m.at()

    def height(x, z):
        t = max(0, abs(x) - 6.6, z - 6.6, -6.2 - z)
        run = 5.2 if z > 6.6 else 3.4
        t = min(1, t / run)
        return TOP * (1 - t) + (ground(x, z) - .45) * t + .04 * noise(x * .7, z * .7) * (1 - t)
    m.gain = .5
    m.lawn([-10, -8.3, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.3, 10], [-9.6, -7.9, -6.2, -4.2, -2.1, 0, 2.2, 4.4, 6.6, 8.3, 10, 11.8],
           height, bare=lambda x, z: .3 if max(abs(x), abs(z)) < 2.4 else .02)
    m.gain = .72


def fence():
    """Low green metal lattice fence, four panels a side."""
    e, n, post, bar = 4.8, 4, '1f5a4c', '2c7763'
    w = 2 * e / n

    def side(_):
        for i in range(n):
            x = -e + w * i
            m.block(x - .045, x + .045, -.25, .82, -.045, .045, post, 'snewt')
            flat = lambda x0, x1, y0, y1: m.face([(x + x0, y0, 0), (x + x1, y0, 0), (x + x1, y1, 0), (x + x0, y1, 0)], bar)
            for h, t in ((.68, .05), (.1, .04)):
                m.block(x + .04, x + w - .04, h, h + t, -.02, .02, bar, 'snt')
            # Key pattern between the rails.
            k = 3
            for j in range(k):
                u = .06 + (w - .12) * j / k
                v = (w - .12) / k
                flat(u + .1, u + v - .1, .5, .53)
                flat(u + .1, u + v - .1, .27, .3)
                flat(u + .1, u + .13, .27, .53)
                flat(u + v - .13, u + v - .1, .27, .53)
                flat(u + v / 2 - .015, u + v / 2 + .015, .53, .68)
                flat(u + v / 2 - .015, u + v / 2 + .015, .13, .27)
                flat(u + v - .1, u + v + .1 if j < k - 1 else u + v, .385, .415)
    m.at(0, TOP, 0)
    for s in range(4):
        m.bay(s, e, side)
    # Weathered marker stone in the front corner.
    m.at(3.1, TOP, 3.4, .05)
    m.block(-.17, .17, -.2, .95, -.09, .09, 'c9c5b8', 'snewt')
    m.block(-.1, .1, .95, 1.02, -.07, .07, 'bdb8aa', 'snewt')


if __name__ == '__main__':
    print('pagoda top', pagoda())
    lawn()
    fence()
    m.save()
