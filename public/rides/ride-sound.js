// What is heard on Magic Island, worked out from the same motion that moves the rides: motors, the rush of air past the seats, bars, brakes and riders.
// The recordings (sounds/, sources in sounds/LICENSE.txt) are fetched on the way to the island. It plays through sfx.js, so the menu's sound switch
// holds here too. How loud and how far things are heard is an ESTIMATE.
import { createRideSound as mix } from './ride-mix.js';
export { FILES, NEAR, rush, take } from './ride-mix.js';
import { LENGTH, drop, swing, bungee, chairs, pipe, boat, wet, rail } from './ride-motion.js';
const { abs, min, max, sin, cos } = Math;
const H = .05, slope = (f, t) => (f(t + H) - f(t - H)) / 2 / H;

/** Where the seats of a ride are at second t of a run, how fast they go in metres a second, and how hard the motor works from 0 to 1 */
export function moving(kind, t) {
  if (t <= 0 || t >= LENGTH[kind]) return { y: 0, speed: 0, work: 0, rate: 1 };
  if (kind === 'drop') { const v = slope(x => drop(x).y, t); return { y: drop(t).y, speed: abs(v), work: min(1, max(0, v) / 1.2), rate: .82 + .2 * min(1, max(0, v) / 1.5) }; }
  if (kind === 'swing') { const s = swing(t), v = abs(slope(x => swing(x).a, t)) * 22.5; return { y: 24 - 22.5 * cos(s.a), side: 22.5 * sin(s.a), speed: v, work: .35 * min(1, t / 6) + .65 * min(1, v / 20), rate: .7 + .55 * min(1, v / 22) }; }
  if (kind === 'bungee') { const v = slope(x => bungee(x).y, t); return { y: bungee(t).y, speed: abs(v), work: min(1, max(0, v) / 4) * .8, rate: 1.05 + .3 * min(1, max(0, v) / 8) }; }
  if (kind === 'chairs') { const v = abs(slope(x => chairs(x).turn, t)) * 5.2 * chairs(t).out; return { y: 4, speed: v, work: .7 * min(1, v / 5), rate: .6 + .3 * min(1, v / 8) }; }
  if (kind.startsWith('rail')) { const b = rail(t); return { y: b.p[1] - 1, speed: b.v, work: .4 * min(1, b.v / 2), rate: .6 + .25 * min(1, b.v / 2.9) }; }
  if (kind.startsWith('boat')) { const b = boat(t), up = b.f[1] > .05; return { y: b.p[1] - 1, speed: b.v, work: up || !b.open && t < 12 ? .55 : 0, rate: .75 + .2 * min(1, b.v / 7) }; }
  const v = abs(slope(x => pipe(x).u, t)) * 13; return { y: 3, speed: v, work: min(1, v / 9), rate: .55 + .5 * min(1, v / 12) };
}

const edge = t => { while (t < LENGTH.boat && boat(t).f[1] > -.25) t += .05; return t; }; // when a boat tips over the edge
/** Everything that is heard once in a run, in order: { t: seconds from the start of the run, name, gain, voice }. Below zero is while people get on. */
const runs = {};
export function events(kind) {
  if (runs[kind]) return runs[kind];
  const out = [{ t: -1.2, name: 'lock', gain: .5 }], T = LENGTH[kind], turns = (f, top) => { const at = []; let up = false; for (let t = .1; t < T; t += .1) { const v = slope(f, t); if (v > .02) up = true; else if (up && v < -.02) { if (f(t) > top) at.push(t); up = false; } } return at; };
  if (kind === 'drop') { let t = 1, a = 0; for (; t < T; t += .02) { const v = slope(x => drop(x).y, t); if (v < -2 && a >= -2) break; a = v; } out.push({ t: 2, name: 'laugh', gain: .35, voice: true }, { t: t + .1, name: 'fall', gain: 1, voice: true }); }
  // on the swing they shriek as it tips over at the end of each stroke, on the small tower each time it lets go
  if (kind === 'swing') for (const side of [1, -1]) turns(x => swing(x).a * side, .55).forEach((t, i) => out.push({ t: t + .15, name: 'shriek', gain: .55 + .25 * abs(swing(t).a), voice: true }));
  if (kind === 'bungee') turns(x => bungee(x).y, 5).forEach(t => out.push({ t: t + .1, name: bungee(t).y > 20 ? 'fall' : 'shriek', gain: .45 + bungee(t).y / 60, voice: true }, { t: t - .05, name: 'hiss', gain: .5 }));
  if (kind === 'chairs') for (const t of [17, 33, 52]) out.push({ t, name: 'laugh', gain: .4, voice: true });
  if (kind === 'spin') for (const side of [1, -1]) turns(x => pipe(x).u * side, .6).filter((t, i) => i % 2 === 0).forEach(t => out.push({ t, name: 'shriek', gain: .45, voice: true }));
  if (kind.startsWith('rail')) for (const t of [48, 121, 180]) out.push({ t, name: 'laugh', gain: .25, voice: true });
  // in the boats they scream over the edge and laugh when they are wet
  if (kind.startsWith('boat')) out.push({ t: edge(12), name: 'fall', gain: .7, voice: true }, { t: edge(28), name: 'shriek', gain: .8, voice: true }, { t: wet[0], name: 'splash', gain: 1.5 }, { t: wet[1] + .8, name: 'laugh', gain: .5, voice: true });
  out.push({ t: T + .1, name: 'air', gain: .55 });
  return runs[kind] = out.sort((a, b) => a.t - b.t);
}
/** Those that fall between two moments of a run, both counted from its start; a gap of more than two seconds is not made up for */
export function due(kind, from, to) { return to > from && to - from < 2 ? events(kind).filter(e => e.t > from && e.t <= to) : []; }

export function createRideSound(host) {
  return mix(host, host.book || { LENGTH, moving, due });
}
