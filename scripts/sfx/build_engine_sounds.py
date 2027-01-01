"""Cut the engine loops in public/sfx/engines/ from free-licence recordings of real cars, a diesel and scooters.

usage: python3 scripts/sfx/build_engine_sounds.py [RAW_DIR]      needs numpy, ffmpeg and curl
Most of these recordings speed up or slow down. The firing note is followed through the recording and time is
stretched so that it stays level, which turns a pull through the gears into steady loops at several engine speeds.
Each loop holds whole engine cycles, and its file repeats a little of the loop before and after it, so the player can
jump back by exactly `len` seconds and never hears a seam or the silence an MP3 encoder adds.
loops.json lists them: hz = firing note of the loop, load = 1 pulling, 0 rolling with the pedal up, null for both.
Authors, licences and changes: public/sfx/engines/LICENSE.txt, in step with LOOPS.
"""
import json, os, subprocess
import numpy as np
from build_street_sounds import RAW, SR, level, load

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/sfx/engines')
PAD = .08       # seconds of the loop repeated before and after it
LOUD = {'car': -29, 'diesel': -23.5, 'moto': -21.5}  # A-weighted level of the loops: a drive sounds as loud as with the generated engines before them
# Every recording had another microphone in another place. Each loop is moved most of the way to one tone per kind
# (level by octave, dB, estimates between an engine bay and a cabin), so that going from loop to loop changes the engine and not the room.
OCTAVES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000]
TONE = {
    'car': [-12, -4, 0, -5, -10, -13, -17, -23, -32],
    'diesel': [-6, -2, -1, -5, -8, -9, -11, -16, -26],
    'moto': [-14, -8, -4, -5, -4, -5, -7, -14, -24],
}
# kind, load, name, clip, highpass, firings per engine cycle, pieces: note tracks [(second, Hz) ...], joined on a firing
LOOPS = [
    ('car', None, 'car_idle', 269771, 25, 4, [[(.05, 29.3), (2.3, 29.3)]]),
    ('car', 1, 'car_pull_1', 152661, 40, 4, [[(1.75, 58), (2.5, 65.5), (3.6, 82)]]),
    ('car', 1, 'car_pull_2', 152661, 45, 4, [[(3.5, 80), (4.5, 97), (5.5, 109)], [(9.3, 101), (10.5, 107), (11.4, 113)]]),
    ('car', 1, 'car_pull_3', 152661, 60, 4, [[(6.35, 118), (7.3, 131), (8.2, 144)]]),
    ('car', 0, 'car_coast_1', 425656, 35, 4, [[(11.55, 76), (12.0, 60), (12.6, 40)], [(6.9, 73), (7.4, 55), (7.85, 40)], [(3.0, 74), (3.55, 54)]]),
    ('car', 0, 'car_coast_2', 425656, 45, 4, [[(4.15, 125), (4.7, 97), (5.25, 69)], [(1.9, 128), (2.4, 104), (2.95, 76)], [(10.8, 119), (11.2, 97), (11.6, 75)]]),
    ('car', 0, 'car_coast_3', 425656, 60, 4, [[(9.85, 178), (10.2, 150), (10.75, 122)], [(1.6, 155), (1.95, 125)], [(5.9, 135), (6.25, 116)]]),
    ('diesel', None, 'diesel_idle', 401552, 20, 4, [[(.05, 27.95), (3.05, 27.95)]]),
    ('diesel', None, 'diesel_mid', 401555, 40, 4, [[(.05, 66.95), (2.75, 66.95)]]),
    ('diesel', None, 'diesel_high', 401551, 60, 4, [[(.05, 85), (1.98, 85)]]),
    ('moto', None, 'moto_idle', 343686, 40, 1, [[(2.9, 13.5), (4.0, 13.5)], [(1.0, 13.5), (2.05, 13.5)]]),
    ('moto', 1, 'moto_pull_1', 97159, 28, 1, [[(1.6, 37.5), (1.9, 40), (2.35, 40), (3.0, 48)], [(.8, 34), (1.1, 35), (1.5, 34)]]),
    ('moto', 1, 'moto_pull_2', 343686, 50, 1, [[(9.5, 56), (10.2, 55.5), (11.4, 60)]]),
    ('moto', 1, 'moto_pull_3', 343686, 60, 1, [[(15.4, 60), (16.0, 70), (16.7, 77)], [(19.4, 58), (20.1, 67), (20.8, 65)]]),
    ('moto', 0, 'moto_coast_1', 343686, 35, 1, [[(21.4, 57), (22.0, 46), (22.55, 38)], [(11.8, 54), (12.5, 43), (12.8, 41)]]),
    ('moto', 0, 'moto_coast_2', 343686, 50, 1, [[(17.0, 72), (17.5, 62), (18.1, 52)], [(20.9, 64), (21.5, 55)]]),
]


def a_level(x):
    """A-weighted level in dB of full scale."""
    p, f = np.abs(np.fft.rfft(x)) ** 2, np.fft.rfftfreq(len(x), 1 / SR) ** 2
    a = 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2)) * 1.2589
    return 10 * np.log10(np.sum(p * a * a) * 2 / len(x) ** 2)


def note(x, track, orders):
    """Frequency of the firing note for each sample: the ridge near `track`, summed over its first harmonics."""
    step, n = .01, int(.16 * SR)
    t0, t1 = track[0][0], track[-1][0]
    times = np.arange(t0, t1 + step / 2, step)
    guess = np.interp(times, *zip(*track))
    k, win, found = np.arange(n) / SR, np.hanning(n), []
    for t, g in zip(times, guess):
        i = int(np.clip(t * SR - n // 2, 0, len(x) - n))
        seg, trial = x[i:i + n] * win, g * np.linspace(.93, 1.07, 57)
        power = sum(np.abs(np.exp(-2j * np.pi * np.outer(trial * o, k)) @ seg) * w for o, w in orders)
        found.append(trial[int(np.argmax(power))])
    fit = np.polynomial.Polynomial.fit(times, found, min(7, 2 + int((t1 - t0) * 3)))
    return fit, t0, t1


def straighten(x, track, orders):
    """Resample so that the firing note is level. Returns the sound and its note in Hz."""
    if track[0][1] == track[-1][1]:
        # already steady: only find the exact note
        x = x[int(track[0][0] * SR):int(track[-1][0] * SR)]
        t, trial = np.arange(len(x)) / SR, track[0][1] * np.linspace(.96, 1.04, 401)
        win = np.hanning(len(x))
        power = [sum(abs(np.dot(x * win, np.exp(-2j * np.pi * f * o * t))) * w for o, w in orders) for f in trial]
        return x, float(trial[int(np.argmax(power))])
    fit, t0, t1 = note(x, track, orders)
    t = np.arange(int(t0 * SR), int(t1 * SR)) / SR
    turns = np.concatenate([[0], np.cumsum(fit(t))[:-1]]) / SR
    for _ in range(2):  # take out what is left: the slow drift of the note against a level one
        o = max(orders, key=lambda q: q[1])[0]
        drift = x[int(t0 * SR):int(t0 * SR) + len(t)] * np.exp(-2j * np.pi * turns * o)
        n = int(.12 * SR)
        slow = np.convolve(drift, np.hanning(n), 'same')
        turns = turns + np.unwrap(np.angle(slow)) / (2 * np.pi * o)
    turns = np.maximum.accumulate(turns - turns[0])
    hz = turns[-1] / (t[-1] - t[0])
    at = np.interp(np.arange(0, turns[-1], hz / SR), turns, t)
    return np.interp(at * SR, np.arange(len(x)), x), float(hz)


def stretch(x, was, now):
    """Play at another speed, so that a note of `was` Hz becomes `now` Hz."""
    return np.interp(np.arange(0, len(x) - 1, now / was), np.arange(len(x)), x)


def phase(x, hz):
    return np.angle(np.sum(x * np.exp(-2j * np.pi * hz * np.arange(len(x)) / SR)))


def join(a, b, hz, cycle, sec=.15):
    """Fade from a to b where they resemble each other most within one engine cycle."""
    f, turn = int(sec * SR), int(cycle * SR / hz)
    end = a[-f:]
    like = [np.dot(end, b[i:i + f]) for i in range(0, turn, 4)]
    b = b[int(np.argmax(like)) * 4:]
    t = np.sin(np.linspace(0, np.pi / 2, f)) ** 1.5
    return np.concatenate([a[:-f], end * t[::-1] + b[:f] * t, b[f:]])


def ring(x, hz, cycle):
    """One loop of whole engine cycles, its end faded into its start."""
    f = int(min(.4, len(x) / SR * .3) * SR)
    beat = cycle / hz * SR
    n = int(round(int((len(x) - f) / beat) * beat))
    t = np.sin(np.linspace(0, np.pi / 2, f)) ** 1.5
    y = x[:n].copy()
    y[:f] = x[:f] * t + x[n:n + f] * t[::-1]
    return y


def tone(y, kind):
    """The loop is a whole number of cycles, so filtering its spectrum keeps the seam closed."""
    p, f = np.fft.rfft(y), np.fft.rfftfreq(len(y), 1 / SR)
    e = np.array([10 * np.log10(np.sum(np.abs(p[(f >= c / 2 ** .5) & (f < c * 2 ** .5)]) ** 2) + 1e-9) for c in OCTAVES])
    want = np.array(TONE[kind], float)
    # as loud overall in the middle octaves, then at most 14 dB either way
    gain = np.clip(.8 * (want - e - np.mean((want - e)[2:7])), -14, 14)
    return np.fft.irfft(p * 10 ** (np.interp(np.log(np.maximum(f, 1)), np.log(OCTAVES), gain) / 20), len(y))


def build(kind, on, name, clip, low, cycle, tracks):
    # scooters: the second harmonic of the firing note is the loudest
    orders = [(1, .5), (2, 1)] if kind == 'moto' else [(1, 1), (2, .4)]
    raw = load(clip, low, 9000, 'dev')
    parts = [straighten(raw, t, orders) for t in tracks]
    hz = float(np.exp(np.mean([np.log(h) for _, h in parts])))
    x = None
    for p, h in parts:
        p = level(stretch(p, h, hz), .35, 3.0)
        p = p / np.std(p)
        x = p if x is None else join(x, p, hz, cycle)
    y = ring(x, hz, cycle)
    y = tone(y - y.mean(), kind)
    y *= 10 ** ((LOUD[kind] - a_level(y)) / 20)
    top = .89
    y = np.where(np.abs(y) > top * .7, np.sign(y) * (top * .7 + top * .3 * np.tanh((np.abs(y) - top * .7) / (top * .3))), y)
    # start every loop on the same moment of a firing, so that loops played side by side add up and do not cancel
    y = np.roll(y, int(round(phase(y, hz) / (2 * np.pi) * SR / hz)))
    k = int(PAD * SR)
    whole = np.concatenate([y[-k:], y, y[:k]])
    path = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', '-ar', '32000', path],
                   input=whole.astype(np.float32).tobytes(), check=True)
    print(f'{name:13} {hz:6.1f} Hz  {len(y) / SR:5.2f} s  peak {np.abs(y).max():.2f}  {os.path.getsize(path) / 1024:4.0f} KB')
    return {'file': name + '.mp3', 'hz': round(hz, 2), 'load': on, 'len': round(len(y) / SR, 6)}


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    table = {}
    for row in LOOPS:
        table.setdefault(row[0], []).append(build(*row))
    with open(os.path.join(OUT, 'loops.json'), 'w') as f:
        json.dump({'pad': PAD, **table}, f, indent=1)
        f.write('\n')
