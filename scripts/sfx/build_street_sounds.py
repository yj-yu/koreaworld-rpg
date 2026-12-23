"""Cut the street sounds in public/sfx/street/ from free-licence field recordings.

usage: python3 scripts/sfx/build_street_sounds.py [RAW_DIR]      needs numpy, ffmpeg and curl
Raw clips come from FSD50K (Freesound uploads, each with its own CC0 or CC BY licence). Sources, authors and
changes are listed in public/sfx/street/LICENSE.txt; keep that list in step with SOURCES below.
"""
import os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fsd50k_fetch import fetch

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sfx/street')
RAW = sys.argv[1] if len(sys.argv) > 1 else '/tmp/koop-street-raw'
SOURCES = {  # clip: FSD50K split
    425504: 'dev', 425505: 'dev', 147924: 'dev', 337635: 'dev', 263523: 'dev', 194515: 'dev', 231907: 'dev',
    146704: 'dev', 58498: 'dev', 195617: 'dev', 394304: 'dev', 364694: 'eval', 145577: 'dev',
    72006: 'dev', 190894: 'dev', 145528: 'dev', 395105: 'dev', 155294: 'dev',
}


def load(clip, lo=None, hi=None, split=None):
    path = fetch(split or SOURCES[clip], clip, RAW)
    af = ','.join(f for f in (lo and f'highpass=f={lo}:p=2,highpass=f={lo}:p=2', hi and f'lowpass=f={hi}:p=2') if f) or 'anull'
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).astype(np.float64)


def envelope(x, sec):
    n = int(sec * SR)
    c = np.concatenate([[0], np.cumsum(np.pad(x * x, n // 2, mode='reflect'))])
    return np.sqrt(np.maximum((c[n:] - c[:-n])[:len(x)] / n, 1e-14))


def cut(x, a, b):
    return x[int(a * SR):int(b * SR)]


def level(x, sec=.4, limit=6.0):
    """Even out a pass-by or gusts: divide by the slow envelope, at most `limit` times up from the loudest moment."""
    e = envelope(x, sec)
    return x / np.maximum(e, e.max() / limit)


def fold(x, sec=.5):
    """Seamless loop: the tail is crossfaded (equal power) into the head."""
    f = int(sec * SR)
    n = len(x) - f
    t = np.linspace(0, np.pi / 2, f)
    y = x[:n].copy()
    y[:f] = x[:f] * np.sin(t) + x[n:n + f] * np.cos(t)
    return y


def save(name, x, rms_db=None, peak_db=-1.0, rate=64, fade=0.0, out=OUT):
    x = x - x.mean()
    if fade:
        k = int(fade * SR)
        x[:k] *= np.linspace(0, 1, k)
        x[-k:] *= np.linspace(1, 0, k)
    peak = 10 ** (peak_db / 20)
    if rms_db is not None:
        x = x * 10 ** (rms_db / 20) / np.sqrt(np.mean(x * x))
        x = np.where(np.abs(x) > peak * .7, np.sign(x) * (peak * .7 + peak * .3 * np.tanh((np.abs(x) - peak * .7) / (peak * .3))), x)
    else:
        x = x * peak / np.abs(x).max()
    path = os.path.join(out, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{rate}k', path],
                   input=x.astype(np.float32).tobytes(), check=True)
    print(f'{name:12} {len(x) / SR:5.1f} s  rms {20 * np.log10(np.sqrt(np.mean(x * x))):6.1f} dB  {os.path.getsize(path) / 1024:5.0f} KB')


def peak_at(x, sec=.4):
    return int(np.argmax(envelope(x, sec))) / SR


def calls(x, count, length, gap=.35, sec=.05):
    """The loudest separate moments of a recording, as [start, end] seconds."""
    e, out = envelope(x, sec).copy(), []
    while len(out) < count and e.max() > 0:
        c = int(np.argmax(e)) / SR
        a = min(max(0, c - gap), len(x) / SR - length)
        out.append((a, a + length))
        e[int(max(0, a - length * .5) * SR):int((a + length * 1.5) * SR)] = 0
    return out


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    # Tyres: the seconds around the closest point of a pass-by, evened out, so distance and speed can be set in the game
    for name, clip in (('tyres', 425504), ('tyres_wet', 425505)):
        x = load(clip, 60)
        p = peak_at(x)
        save(name, fold(level(cut(x, max(0, p - 1.6), p + 1.9))), -20)
    save('avenue', fold(level(cut(load(147924, 70), .3, 11.2), 1.5, 2.5), 1), -22)          # a Seoul pavement beside traffic
    save('roar', fold(cut(load(337635, 45), 1, 11), 1), -20, rate=48)                       # a far highway
    # Crowd: the same pavement laid over itself at three places and slightly different speeds, so no word can be made out
    x, n = load(263523, 180, 5000), int(11 * SR)
    mix = sum(np.interp(np.arange(n) * r + a * SR, np.arange(len(x)), x) for a, r in ((.2, .97), (6.5, 1.03), (13, 1.0)))
    save('crowd', fold(level(mix, 1.2, 2.0), 1), -20)
    save('sparrows', fold(cut(load(194515, 1700), .3, 9.3), .6), -24)
    save('cicada', fold(level(cut(load(58498, 1500), .5, 9), 1, 2.5), .8), -22)
    save('crickets', fold(cut(load(195617, 1500), .3, 9.7), .6), -24)
    save('shore', fold(cut(load(364694, 120), 1, 15), 1.2), -22)
    save('stream', fold(cut(load(394304, 150), 1, 10), 1), -22)
    for name, clip, lo, k, s in (('birds', 146704, 1500, 3, 1.1), ('magpie', 231907, 1200, 2, 1.2)):
        x = load(clip, lo)
        for i, (a, b) in enumerate(calls(x, k, s)):
            save(f'{name}_{i + 1}', cut(x, a, b).copy(), peak_db=-3, fade=.06)
    x = load(145577, 150)
    save('horn', x[:int(1.4 * SR)].copy(), peak_db=-3, fade=.03)
    # Places. The market is laid over itself like the crowd, so its Dutch words cannot be made out
    x, n = load(72006, 160, 5500), int(9.5 * SR)
    mix = sum(np.interp(np.arange(n) * r + a * SR, np.arange(len(x)), x) for a, r in ((.3, .96), (8, 1.04), (15.5, 1.0)))
    save('market', fold(level(mix, 1.2, 2.0), 1), -20, rate=48)
    save('children', fold(level(cut(load(190894, 300, 7000), 4, 13), 1.2, 2.0), 1), -21, rate=48)
    save('metro_gate', fold(cut(load(145528, 150, 6000), 8, 16), .8), -21, rate=48)          # fare gates of a Seoul metro station
    save('waterfall', fold(cut(load(395105, 60), 3, 10), .8), -20, rate=48)
    save('dog', load(155294, 250).copy(), peak_db=-3, rate=48, fade=.05)                      # a dog in a Seoul street
