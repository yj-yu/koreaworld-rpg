"""Cut the sounds of a street that reacts (public/sfx/reacts/): recorded horns by vehicle size, and crowds that gasp or take fright.

usage: python3 scripts/sfx/build_reaction_sounds.py [RAW_DIR]      needs numpy, ffmpeg and curl
Raw clips come from FSD50K like the other street sounds. Sources, authors and changes: public/sfx/reacts/LICENSE.txt.
Horns: a short attack, then one steady stretch repeated so that the game can hold the note for as long as the driver does.
The length of that stretch is printed and must match HOLD in public/sfx/street-reacts.js.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_street_sounds import SR, cut, fold, level, load, save

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sfx/reacts')
RAW = sys.argv[1] if len(sys.argv) > 1 else '/tmp/koop-street-raw'


def horn(name, x, on, a, b, lo=.09, hi=.2, repeats=3):
    """x from `on` (s): attack up to a, then the steady stretch best repeated within a..b."""
    x = x / np.abs(x[int(a * SR):int(b * SR)]).max()
    s, f = int(a * SR), int(.03 * SR)                       # 30 ms crossfade
    best = max(range(int(lo * SR), min(int(hi * SR), int((b - a) * SR) - f), 3),
               key=lambda n: np.dot(x[s:s + f], x[s + n:s + n + f]) / (np.linalg.norm(x[s:s + f]) * np.linalg.norm(x[s + n:s + n + f]) + 1e-9))
    match = np.corrcoef(x[s:s + f], x[s + best:s + best + f])[0, 1]
    t = np.linspace(0, 1, f)
    turn = x[s:s + best].copy()
    turn[:f] = x[s:s + f] * t + x[s + best:s + best + f] * (1 - t)      # what follows the stretch, faded into its start
    y = np.concatenate([x[int(on * SR):s], x[s:s + best], *[turn] * repeats])
    k = int(.002 * SR)
    y[:k] *= np.linspace(0, 1, k)
    save(name, y, -15, rate=64, out=OUT)
    print(f'   {name}: attack {a - on:.3f} s, hold {best / SR:.5f} s, match {match:.3f}')


def resample(x, r):
    return np.interp(np.arange(int(len(x) / r)) * r, np.arange(len(x)), x)


def ease(x, a, b):
    x = x.copy(); n, m = int(a * SR), int(b * SR)
    x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x


def over(*parts):
    n = min(map(len, parts))
    return sum(p[:n] for p in parts)


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    import build_street_sounds as street
    street.RAW = RAW
    raw = lambda clip, lo=None, hi=None, split='dev': load(clip, lo, hi, split)
    horn('horn_sedan', raw(381774, 200, 9000), .095, .13, .385, .08, .2)                       # two notes, 430 and 489 Hz
    horn('horn_small', raw(94868, 250, 8000, 'eval'), .18, .22, .46, .08, .18)                 # one weak note, 430 Hz
    van = raw(425848, 180, 8000)
    horn('horn_van', van, 1.995, 2.1, 2.8, .1, .25)                                            # one note, 363 Hz
    # A coach or lorry: the van's note lowered to about 240 and 302 Hz and sounded together, as a pair of large horns does
    deep = over(resample(van[int(1.995 * SR):int(2.85 * SR)], .66), resample(van[int(1.995 * SR):int(2.85 * SR)], .83))
    f = np.fft.rfft(deep); hz = np.fft.rfftfreq(len(deep), 1 / SR)
    deep = np.fft.irfft(f / (1 + (hz / 2600) ** 2), len(deep))
    horn('horn_big', deep, 0, .12, .9, .1, .3)

    # A startled crowd breathing in: three takes of the same group
    x = raw(324895, 120, 9000)
    for i, (a, b) in enumerate(((.72, 1.75), (3.32, 4.35), (5.72, 6.5)), 1):
        save(f'gasp_{i}', ease(cut(x, a, b), .03, .25), -17, out=OUT)
    # Shock, then talk: a small theatre crowd, two takes laid over each other at different speeds so that no words stand out
    a, b = level(raw(333397, 150, 7000), .8, 2.5), level(raw(333399, 150, 7000), .8, 2.5)
    save('shock', ease(over(resample(cut(a, .1, 4.4), 1.0), np.pad(resample(cut(b, .5, 3.4), .94), (int(.5 * SR), SR))), .05, 1.1), -18, rate=48, out=OUT)
    # Fright: about forty people, also over themselves
    x = raw(150961, 160, 8000)
    save('fright', ease(over(cut(x, .2, 4.0), .7 * resample(cut(x, 2.6, 6.4), 1.07)), .08, 1.3), -17, rate=56, out=OUT)
