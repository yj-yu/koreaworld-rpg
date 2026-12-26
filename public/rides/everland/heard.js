// What is heard of the rides, in the words of ../ride-sound.js: motors and air (moving) and single sounds in order of time (events). Loudness is an ESTIMATE.
import { base } from './list.js';
const { hypot, max, min } = Math;

export function createBook({ LENGTH, seat, isWay }) {
  const H = .06, motion = (kind, t) => { const a = seat(kind, 0, t - H).p, b = seat(kind, 0, t + H).p, v = b.map((x, i) => (x - a[i]) / 2 / H); return { v: hypot(...v), up: v[1] }; };
  function moving(kind, t) {
    if (t <= 0 || t >= LENGTH[kind]) return { y: 0, speed: 0, work: 0, rate: 1 }; const { v, up } = motion(kind, t), wet = kind.startsWith('boat');
    return { y: max(-5, seat(kind, 0, t).p[1] - 1), speed: v, work: isWay(kind) ? (up > .25 && v < 4.5 ? .75 : wet ? 0 : min(.5, v / 30)) : .25 + .6 * min(1, v / 11), rate: isWay(kind) ? .7 + .5 * min(1, v / 25) : .6 + .5 * min(1, v / 14) };
  }
  const heard = {};
  function events(kind) {
    const b = base(kind); if (heard[b]) return heard[b]; const T = LENGTH[kind], out = [{ t: -1.2, name: 'lock', gain: .5 }]; let last = -9;
    for (let t = 1; t < T - 1; t += .2) {
      const { v, up } = motion(kind, t), wild = isWay(kind) ? up < -4.5 && v > 6 : v > 8.5; if (!wild || t - last < (isWay(kind) ? 6 : 8)) continue;
      const deep = min(...[.4, .8, 1.2, 1.6].map(d => motion(kind, t + d).up)); // a long fall is known by what comes next
      out.push({ t, name: deep < -11 ? 'fall' : 'shriek', gain: min(.95, .4 + v / 40), voice: true }); last = t;
    }
    if (out.length < 2) for (const k of [.25, .6]) out.push({ t: T * k, name: 'laugh', gain: .35, voice: true }); else out.push({ t: min(T - .5, last + 5), name: 'laugh', gain: .4, voice: true });
    if (kind.startsWith('boat')) { let t = 1, fast = 0, when = 0; for (; t < T - 1; t += .2) { const m = motion(kind, t); if (m.v > fast) { fast = m.v; when = t; } } out.push({ t: when + .3, name: 'splash', gain: min(1.4, fast / 9) }); }
    out.push({ t: T + .1, name: 'air', gain: .5 }); return heard[b] = out.sort((p, q) => p.t - q.t);
  }
  const due = (kind, from, to) => (to > from && to - from < 2 ? events(kind).filter(e => e.t > from && e.t <= to) : []);
  return { LENGTH, moving, events, due };
}
