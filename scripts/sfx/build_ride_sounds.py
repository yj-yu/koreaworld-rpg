"""Cut the sounds of the rides on Magic Island (public/rides/sounds/) from free-licence recordings.

usage: python3 scripts/sfx/build_ride_sounds.py [RAW_DIR]      needs numpy, ffmpeg and curl
Authors, licences and changes: public/rides/sounds/LICENSE.txt, in step with SOURCES. The riders are single
recorded voices laid over each other at other pitches and moments, since no free recording of a whole ride was good enough.
"""
import os
import numpy as np
from build_street_sounds import RAW, SR, cut, fold, level, load, save

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/rides/sounds')
SOURCES = {  # clip: FSD50K split
    320469: 'dev', 136628: 'dev', 315828: 'dev', 315833: 'dev', 220814: 'dev', 220815: 'dev', 219661: 'dev',
    350605: 'dev', 220295: 'dev', 87316: 'dev', 339369: 'dev', 388568: 'dev',
}


def raw(clip, lo=None, hi=None):
    return load(clip, lo, hi, SOURCES[clip])


def put(name, x, **how):
    save(name, x, out=OUT, **how)


def faded(x, a=.01, b=.25):
    x, i, k = x.copy(), int(a * SR), int(b * SR)
    x[:i] *= np.linspace(0, 1, i)
    x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return x


def pitched(x, r):
    """Another throat: r times as high and as short."""
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)


def voices():
    parts = {'girl': (219661, 0, 1.75), 'woman': (220814, 0, .8), 'kid': (220815, 0, 1.15), 'long': (350605, 1.72, 3.75),
             'shriek': (315833, .6, 1.7), 'laugh': (315828, 0, 1.55), 'joy': (220295, 0, .55)}
    out = {}
    for name, (clip, a, b) in parts.items():
        x = faded(cut(raw(clip, 220, 9000), a, b))
        out[name] = x / np.sqrt(np.mean(x * x))
    return out


def group(v, sec, cast):
    """cast: (voice, start in seconds, pitch, loudness). A short scatter of late copies stands for the open air round a ride."""
    y = np.zeros(int((sec + .5) * SR))
    for name, at, r, g in cast:
        x, i = pitched(v[name], r) * g, int(at * SR)
        n = min(len(x), len(y) - i)
        y[i:i + n] += x[:n]
    rng, wet = np.random.default_rng(5), np.zeros_like(y)
    for d in rng.uniform(.03, .45, 26):
        k = int(d * SR)
        wet[k:] += y[:-k] * np.exp(-d * 7) * rng.choice((-1, 1))
    y = y + .22 * wet
    return faded(y, .005, .5)


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    put('park', fold(level(cut(raw(320469, 90), .4, 6), 1.5, 2), 1), rms_db=-22, rate=64)
    put('motor', fold(level(cut(raw(136628, 45), .4, 4), 1, 2), .6), rms_db=-20, rate=64)
    v = voices()
    # The long fall of the drop tower
    put('fall_1', group(v, 2.1, [('girl', 0, 1, 1), ('long', .1, .92, .8), ('kid', .16, 1.05, .6), ('woman', .05, .84, .8), ('girl', .35, .87, .7), ('shriek', .8, .95, .6), ('long', .5, 1.08, .5)]), rms_db=-17, rate=64)
    put('fall_2', group(v, 2.0, [('long', 0, 1, 1), ('kid', .1, .9, .6), ('girl', .25, 1.1, .7), ('girl', .6, .82, .7), ('woman', .02, .93, .7), ('joy', .9, .9, .6), ('shriek', .3, 1.06, .5)]), rms_db=-17, rate=64)
    # Shrieks as a seat tips over the top or drops a little
    put('shriek_1', group(v, 1.4, [('shriek', 0, 1, 1), ('girl', .12, .94, .6), ('joy', .3, 1, .7), ('kid', .2, .86, .4)]), rms_db=-18, rate=64)
    put('shriek_2', group(v, 1.4, [('woman', 0, .9, .8), ('laugh', .15, 1.04, .8), ('girl', .3, 1.12, .5)]), rms_db=-18, rate=64)
    put('laugh', group(v, 1.4, [('laugh', 0, .96, 1), ('joy', .5, .95, .5)]), rms_db=-20, rate=64)
    # Compressed air as the bars let go and as the pistons of the small tower empty, and the bars locking
    put('air', faded(cut(raw(87316, 200), 1.42, 3.05), .02, .5), rms_db=-20, rate=64)
    put('hiss', faded(cut(raw(388568, 200), .05, 1.05), .02, .6), rms_db=-24, rate=64)
    put('lock', faded(cut(raw(339369, 70), .12, 1.02), .004, .5), peak_db=-3, rate=64)
