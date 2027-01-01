"""Cut the sounds in public/sfx/recorded/ from free-licence recordings: weather, water, steps, wings, and vehicles.

usage: python3 scripts/sfx/build_recorded_sounds.py [RAW_DIR]      needs numpy, ffmpeg and curl
They took the place of generated and computed sounds, so each is set to sound about as loud as the one before
(A-weighted, within about 3 dB) and the mix in the game stays as it was. Authors, licences and changes: public/sfx/recorded/LICENSE.txt, in step with SOURCES.
"""
import os
import numpy as np
from build_street_sounds import RAW, SR, calls, cut, envelope, fold, level, load, peak_at, save

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sfx/recorded')
SOURCES = {  # clip: FSD50K split
    395937: 'dev', 51033: 'dev', 392663: 'dev', 432163: 'dev', 155833: 'dev', 426860: 'dev', 61015: 'dev',
    404829: 'dev', 249911: 'dev', 398699: 'dev', 398708: 'dev', 398712: 'dev', 398716: 'dev', 215137: 'dev',
    429802: 'dev', 404472: 'dev', 431902: 'dev', 430708: 'dev', 7156: 'dev', 168030: 'eval', 352961: 'dev',
    394754: 'dev', 119145: 'dev', 76007: 'dev', 55050: 'dev', 261847: 'dev', 155113: 'dev', 277011: 'dev',
    140582: 'dev', 324311: 'dev', 219489: 'dev', 88499: 'dev', 276505: 'dev', 276506: 'dev', 276508: 'dev',
    118515: 'dev', 155620: 'eval', 341070: 'eval', 340510: 'dev', 340512: 'dev', 340608: 'dev',
}


def raw(clip, lo=None, hi=None):
    return load(clip, lo, hi, SOURCES[clip])


def put(name, x, **how):
    save(name, x, out=OUT, **how)


def onset(x, lead=.008, part=.25):
    """Drop what comes before the sound itself, so it is heard on the frame that asks for it."""
    return x[max(0, int(np.argmax(np.abs(x) > part * np.abs(x).max())) - int(lead * SR)):]


def loop(name, x, sec=.8, rate=64, db=-20):
    put(name, fold(x, sec), rms_db=db, rate=rate)


def takes(name, x, count, length, before=.05, db=-3, rms=None, sec=.03, fade=.005):
    """The clearest separate hits of one recording, each starting `before` seconds ahead of its loudest moment."""
    hits = sorted(calls(x, count, length, before, sec))
    for i, (a, b) in enumerate(hits):
        y = onset(cut(x, a, b + .06))[:int(length * SR)].copy()
        k = int(length * .45 * SR)
        y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2  # the next step or the room must not click in at the end
        put(f'{name}_{i + 1}' if count > 1 else name, y, rms_db=rms, peak_db=db, fade=fade, rate=80)


def tail(x, sec):
    k = int(sec * SR)
    x = x.copy()
    x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return x


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    # Weather
    loop('rain', cut(raw(395937, 120), 1, 12), 1)
    # Wind: gusts in tree leaves over the broad low wind of an open shore
    shore = cut(raw(392663, 70, 2500), 2, 17)
    leaves = np.resize(fold(level(cut(raw(51033, 90), .2, 7.6), 1.5, 2.0), 1), len(shore))
    loop('wind', leaves / np.std(leaves) + .7 * shore / np.std(shore), 1.2, 48)
    for i, (clip, a, b) in enumerate(((432163, .15, 7.5), (155833, 1.5, 8.5), (426860, 1.2, 8.5))):
        x = onset(cut(raw(clip, 28, 7000), a, b), .06)
        put(f'thunder_{i + 1}', tail(x, 3), peak_db=-3, fade=.02)
    # Water
    put('splash', tail(onset(raw(61015, 60)), .8), rms_db=-20.5, fade=.005, rate=80)
    put('pond_splash', tail(onset(raw(404829, 80)), .3), peak_db=-3, fade=.004, rate=80)
    takes('puddle', raw(249911, 100), 1, .8, .06, -1, rms=-29)
    for i, clip in enumerate((398699, 398708, 398712, 398716)):
        x = raw(clip, 150)
        p = peak_at(x, .3)
        put(f'swim_{i + 1}', tail(onset(cut(x, max(0, p - .3), p + .6), .04), .35), peak_db=-3, fade=.02, rate=80)
    loop('fountain', cut(raw(168030, 80), 2, 10), 1)
    loop('water_jet', cut(raw(352961, 120), 6, 12), .8)
    loop('shower', cut(raw(119145, 120), 8, 13.6), .6)
    loop('fire', cut(raw(394754, 60), 3, 10), .8, db=-25)
    # Steps
    takes('step_snow', raw(215137, 80), 4, .42, .1, -8.5, sec=.08)
    takes('step_grass', raw(429802, 90), 4, .32, .05, -9)
    takes('step_wet', raw(404472, 120), 4, .32, .05, -4)
    takes('step_walk', raw(431902, 90), 4, .3, .05, -4)
    takes('step_run', raw(430708, 90), 4, .24, .04, -6)
    put('wings', tail(onset(cut(raw(7156, 250), 1.5, 3), .02), .3), rms_db=-23, fade=.02, rate=80)
    # Vehicles: a pass-by is evened out around its closest point, so distance and speed can be set in the game
    for name, clip, lo, half, db in (('train_electric', 155113, 45, 3, -17.5), ('train_diesel', 277011, 35, 3.5, -25)):
        x = raw(clip, lo)
        p = peak_at(x, 1)
        loop(name, level(cut(x, max(0, p - half), p + half), 1, 4), .8, db=db)
    loop('jet_roar', level(cut(raw(140582, 70), .5, 7.5), 1, 2), .8)
    loop('jet_idle', level(cut(raw(324311, 150), 3, 10), 1, 2), .8)
    loop('boat_engine', cut(raw(55050, 30), .5, 6.5), .8, db=-23)
    loop('boat_wash', cut(raw(76007, 90), 0, 3.3), .5)
    put('boat_horn', raw(261847, 70), peak_db=-5, fade=.05)
    # Extractor fan of a kitchen, for alleys behind restaurants
    loop('fan', cut(raw(219489, 50), 6, 13), .8, 48)
    # Loose things in the street
    for i, clip in enumerate((276505, 276506, 276508)):
        put(f'can_{i + 1}', tail(onset(raw(clip, 200)), .1), peak_db=-6, fade=.004, rate=64)
    # Car glass: window panes for the doors and the rear, a hit windscreen. The low thud is cut, the crash itself brings one
    pane = raw(155620, 300)
    for i, x in enumerate((cut(pane, .95, 2.35), cut(pane, 6.6, 7.8), cut(raw(341070, 300), .1, 1.2))):
        put(f'glass_side_{i + 1}', tail(onset(x), .2), rms_db=-21, fade=.004, rate=80)
    put('glass_screen', tail(onset(raw(118515, 300)), .3), rms_db=-21, fade=.004, rate=80)
    # The floor of a car on a kerb, its side along a wall: a steel disc dragged over concrete
    for i, (clip, a, b) in enumerate(((340510, .1, .8), (340512, .1, .75), (340608, 1.9, 2.8))):
        put(f'scrape_{i + 1}', tail(cut(raw(clip, 120), a, b), .25), rms_db=-20, fade=.02, rate=64)
    takes('ball', raw(88499, 40), 1, .4, .05, -4)
