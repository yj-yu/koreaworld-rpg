"""The way of the boats of the water ride on Magic Island: where the trough runs, how it leans, and how fast a boat goes.

The open stretches follow open aerial photographs. What lies inside the rock, every height and the speeds are ESTIMATES:
the boats coast by their weight and the drag of the water, and are only driven up the hill and into the station.
Used by gen_a79_magic_island.py, which draws the trough and writes the timetable to public/rides/boat-way.js.
"""
import math
import numpy as np

STATION = (-60, 3.9, 37.6)
POINTS = [
    STATION, (-65.5, 3.9, 36.2), (-71, 4.0, 37.2), (-74.4, 4.3, 41), (-72.8, 5.0, 45.4), (-68, 6.3, 48), (-62, 8.6, 49.8), (-57, 11.8, 50.1), (-54, 13.5, 50.4),
    # up in the open: out of the temple over the monorail, round the block, and down under the monorail (its beam hangs at 8.7 m)
    (-51.5, 14.6, 51.2), (-44, 14.6, 56.5), (-36, 14.8, 64.5), (-30.6, 14.8, 71.6), (-25.4, 14.6, 74.2), (-20.8, 13.9, 70.2), (-22.2, 11.6, 63.4), (-28.4, 7.6, 57.6), (-34.6, 5.9, 53.4), (-43.6, 5.1, 47.0), (-50, 4.6, 44),
    # brakes in the dark
    (-55.4, 4.5, 43), (-59.6, 4.6, 44.4), (-60.2, 4.8, 47.8), (-56.6, 5.0, 50.6), (-51, 5.1, 51.2),
    # the splash through the pond
    (-45.5, 5.0, 53.2), (-40, 3.5, 58.2), (-33.8, 2.6, 65.5), (-28.6, 2.4, 73.6), (-24.2, 2.4, 76.8), (-20.6, 2.4, 73.6), (-17.4, 2.4, 67.6), (-17.8, 2.4, 60.8), (-22.6, 2.5, 53.8), (-29.4, 2.8, 48), (-36.5, 3.4, 44), (-44, 3.7, 41), (-51.5, 3.9, 39.2),
]
STEP = 1.2                  # metres between two places of the table
G = 9.81
WET = ((-34.5, 64.5), (-17.4, 67.6))        # from here to here the trough is full: it slows the boat and throws up the spray
WIDE, WALL = 1.15, .75      # half the width of the trough, and the height of its sides


def _curve(points, n=40):
    """Closed centripetal Catmull-Rom curve."""
    p, out = [np.array(q, float) for q in points], []
    for i in range(len(p)):
        a, b, c, d = (p[(i + k) % len(p)] for k in (-1, 0, 1, 2))
        t = [0]
        for u, v in ((a, b), (b, c), (c, d)):
            t.append(t[-1] + math.sqrt(np.linalg.norm(v - u)))
        for k in range(n):
            x = t[1] + (t[2] - t[1]) * k / n
            mix = lambda u, v, s, e: u * ((e - x) / (e - s)) + v * ((x - s) / (e - s))
            q1, q2, q3 = mix(a, b, t[0], t[1]), mix(b, c, t[1], t[2]), mix(c, d, t[2], t[3])
            out.append(mix(mix(q1, q2, t[0], t[2]), mix(q2, q3, t[1], t[3]), t[1], t[2]))
    return np.array(out)


def way():
    """Closed table of places: dict with p (n, 3), t seconds, v metres a second, lean radians, wet (first, last)."""
    fine = _curve(POINTS)
    fine = np.vstack((fine, fine[:1]))
    s = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))))
    n = round(s[-1] / STEP)
    at = np.linspace(0, s[-1], n + 1)
    p = np.stack([np.interp(at, s, fine[:, k]) for k in range(3)], 1)
    for _ in range(2):                                      # take the last corners off
        q = p[:-1]
        p[:-1] = q * .5 + .25 * (np.roll(q, 1, 0) + np.roll(q, -1, 0))
        p[-1] = p[0]
    ds = np.linalg.norm(np.diff(p, axis=0), axis=1)
    near = lambda x, z, lo=0: lo + int(np.argmin(np.hypot(p[lo:-1, 0] - x, p[lo:-1, 2] - z)))
    top, dark, out = near(-54, 50.6), near(-50, 44), near(-45.5, 53.2, near(-55.4, 43))
    first, last = near(*WET[0], out), near(*WET[1], out)
    hill = near(-72.8, 45.4)
    v = np.zeros(n + 1)
    for i in range(n):
        sl = (p[i + 1, 1] - p[i, 1]) / ds[i]
        if i < hill:                                        # belt out of the station
            a, most = 1.2, 3.2
        elif i < top:                                       # driven up the hill
            a, most = 3.0, 6.5
        elif dark <= i < out:                               # brakes in the bend, then driven out into the open
            a, most = (-8.0, 99) if i < dark + 16 and v[i] > 5.4 else (6.0, 9.5) if i >= dark + 18 else (0, 99)
        else:
            a, most = -G * sl - .12 - .0025 * v[i] ** 2 - (.035 * v[i] ** 2 if first <= i < last else 0), 99
        v[i + 1] = min(most if v[i] <= most else 99, max(3.0 if i > 2 else .4, math.sqrt(max(0, v[i] ** 2 + 2 * a * ds[i]))))
    v[n] = 0
    for i in range(n - 1, last, -1):                        # and gently into the station
        v[i] = min(v[i], math.sqrt(v[i + 1] ** 2 + 2 * 1.4 * ds[i]))
    v[0] = 0
    t = np.zeros(n + 1)
    for i in range(n):
        t[i + 1] = t[i] + 2 * ds[i] / (v[i] + v[i + 1])
    # the lean that fits speed and bend, never more than 40 degrees, run in slowly
    q = p[:-1]
    d = np.roll(q, -2, 0) - np.roll(q, 2, 0)
    head = np.unwrap(np.arctan2(d[:, 0], d[:, 2]))
    bend = (np.roll(head, -2) - np.roll(head, 2) + math.pi) % (2 * math.pi) - math.pi
    pull = v[:-1] ** 2 * bend / (4 * STEP)
    lean = np.clip(np.arctan(pull / G), -.7, .7)
    for _ in range(6):
        lean = lean * .5 + .25 * (np.roll(lean, 1) + np.roll(lean, -1))
    lean[:3] = lean[-3:] = 0
    return {'p': p, 't': t, 'v': v, 'lean': np.append(lean, lean[0]), 'wet': (first, last), 'pull': pull, 'top': top, 'dark': dark, 'out': out}


if __name__ == '__main__':
    w = way()
    print('length %.0f m, %.1f s, fastest %.1f m/s, side pull %.1f g' % (len(w['p']) * STEP, w['t'][-1], w['v'].max(), abs(w['pull']).max() / G))
    for i in range(0, len(w['p']) - 1, 3):
        print(i, *np.round(w['p'][i], 1), 't %.1f v %.1f lean %.0f pull %.1f' % (w['t'][i], w['v'][i], math.degrees(w['lean'][i]), w['pull'][i] / G), '*' if w['wet'][0] <= i < w['wet'][1] else '')
