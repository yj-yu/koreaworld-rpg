// What is heard on Magic Island, worked out from the same motion that moves the rides: motors, the rush of air past the seats, bars, brakes and riders.
// The recordings (sounds/, sources in sounds/LICENSE.txt) are fetched on the way to the island. It plays through sfx.js, so the menu's sound switch
// holds here too. How loud and how far things are heard is an ESTIMATE.
import { distGain } from '../sfx/sfx-core.js';
import { airCut, panOf } from '../sfx/street-core.js';
import { LENGTH, STAY, drop, swing, bungee, chairs, pipe, boat, wet, rail } from './ride-motion.js';
const { abs, hypot, min, max, sin, cos, exp, floor } = Math;
export const FILES = ['park', 'motor', 'fall_1', 'fall_2', 'shriek_1', 'shriek_2', 'laugh', 'air', 'hiss', 'lock'], NEAR = 420;
const HEAR = { motor: [9, 170], rush: [9, 150], voice: [22, 400], bars: [6, 70], water: [7, 130], splash: [16, 260] };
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
/** The rush of air: nearly nothing below 5 m/s, full at the end of the long fall */
export const rush = v => min(1, max(0, v - 3) / 22) ** 1.5;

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
const mod = (a, n) => ((a % n) + n) % n;
/** Those that fall between two moments of a run, both counted from its start; a gap of more than two seconds is not made up for */
export function due(kind, from, to) { return to > from && to - from < 2 ? events(kind).filter(e => e.t > from && e.t <= to) : []; }
/** One take or another of a sound, the same for everybody */
export const take = (e, n) => (e.name === 'fall' ? 'fall_' + (1 + mod(n, 2)) : e.name === 'shriek' ? 'shriek_' + (1 + mod(n * 5 + floor(e.t), 2)) : e.name);

/**
 * A host elsewhere brings its own book { LENGTH, moving, due }, far(P) metres to its middle, kinds() that can be heard and base(kind), the ground under a ride.
 * @param host { url(path), X, Y, Z, at: { kind: [x, z] }, now(kind) -> stage, riders(kind) -> people in the seats, crowd() 0..1, ways: { kind: t -> place }, mine() -> kind | null, room() -> true inside a room }
 */
export function createRideSound(host) {
  const { LENGTH: LONG, moving: motion, due: heard } = host.book || { LENGTH, moving, due };
  const controller = new AbortController(), { signal } = controller, shots = new Set();
  const bufs = {}, beds = {}, past = {}, stats = { shots: 0, beds: 0 }; let asked = false, ctx = null, bus = null, wait = 0, wind = null, lost = 0;
  // unpacked for 20,000 samples a second: the recordings hold little above 9 kHz, and it halves the memory
  let half = null; const unpack = a => { try { half ||= new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(1, 1, 20000); } catch {} return (half || ctx).decodeAudioData(a); };
  async function load(name, path) {
    try {
      const res = await fetch(host.url(path), { signal });
      if (!res.ok) throw new Error(path + ' ' + res.status);
      const raw = await res.arrayBuffer();
      if (signal.aborted) return;
      const b = await unpack(raw);
      if (!signal.aborted) bufs[name] = b;
    } catch (e) { if (!signal.aborted && !lost++) console.warn('[ride sound]', e); }
  }
  const set = (p, v, tau = .12) => { if (abs((p.last ?? 1e9) - v) > .004 + abs(v) * .02) { p.last = v; p.setTargetAtTime(v, ctx.currentTime, tau); } };
  const pan = () => ctx.createStereoPanner?.() || ctx.createGain();
  function bed(key, name, sfx, gain, { rate = 1, lp = 18000, side = 0, tau = .15 } = {}) {
    let L = beds[key]; if (!(gain > .004)) { if (L) { set(L.g.gain, 0, .2); L.idle ||= ctx.currentTime + 4; if (ctx.currentTime > L.idle) drops(key); } return; }
    if (!L) {
      const b = bufs[name]; if (!b) return; L = beds[key] = { s: ctx.createBufferSource(), f: ctx.createBiquadFilter(), g: ctx.createGain(), p: pan() };
      L.s.buffer = b; L.s.loop = true; [L.s.loopStart, L.s.loopEnd] = sfx.edges(b); L.f.type = 'lowpass'; L.g.gain.value = 0; L.s.connect(L.f); L.f.connect(L.g); L.g.connect(L.p); L.p.connect(bus); L.s.start(0, L.s.loopStart + (key.length * .7) % 3); stats.beds++;
    }
    L.idle = 0; set(L.g.gain, gain, tau); set(L.s.playbackRate, rate, tau); set(L.f.frequency, lp, .2); if (L.p.pan) set(L.p.pan, side);
  }
  function drops(key) { const L = beds[key]; if (!L) return; try { L.s.stop(); } catch {} L.s.disconnect(); L.p.disconnect(); delete beds[key]; }
  function shot(name, gain, d, side, rate) {
    const b = bufs[name]; if (!b || !(gain > .003)) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = pan(); s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = airCut(d); g.gain.value = gain; if (p.pan) p.pan.value = side;
    s.connect(f); f.connect(g); g.connect(p); p.connect(bus); s.onended = () => { s.onended = null; shots.delete(s); s.disconnect(); p.disconnect(); }; shots.add(s); s.start(); stats.shots++;
  }
  function stop() {
    for (const k in beds) drops(k);
    for (const s of shots) { try { s.stop(); } catch {} s.onended?.(); }
    bus?.disconnect(); bus = null; for (const k in past) delete past[k];
  }
  return {
    stats, beds, stop,
    /** P: where the ears are. right: the camera's right hand on the ground. inside: riding with the rider's own eyes */
    update(dt, P, right, inside) {
      if (signal.aborted) return;
      const sfx = globalThis.__koopSfx, d0 = host.far?.(P) ?? hypot(P.x - host.X - 25, P.z - host.Z - 30);
      const io = sfx?.on && d0 < NEAR && !host.room() ? sfx.port?.() : null; if (!io) { if (bus) stop(); return; }
      if (io.ctx.state !== 'running') return; ctx = io.ctx; if (!bus) { bus = ctx.createGain(); bus.connect(io.out); }
      if (!asked) { asked = true; for (const n of FILES) load(n, `rides/sounds/${n}.mp3`); }
      bufs.wind ||= io.sample('wind');
      if ((wait += dt) < .05) return; wait = 0;
      const [rx, rz] = right, crowd = host.crowd();
      bed('park', 'park', io, .5 * crowd * distGain(max(0, d0 - 45), 25, 200), { tau: 1.2, lp: airCut(max(0, d0 - 45)) });
      bufs.water ||= io.sample('fountain'); bufs.splash ||= io.sample('splash');
      for (const kind of host.kinds?.() || [...Object.keys(host.at), ...Object.keys(host.ways || {})]) {
        const Y = host.base?.(kind) ?? host.Y;
        const s = host.now(kind), way = host.ways?.[kind]?.(s.on ? s.t : 0), [ax, az] = way ? [way[0], way[2]] : host.at[kind], t = s.on ? s.t : -s.left, m = motion(kind, s.on ? s.t : 0), on = host.mine() === kind;
        const dx = host.X + ax - P.x, dz = host.Z + az - P.z, foot = hypot(dx, Y + 2 - P.y, dz), d = on ? 3 : hypot(dx, Y + 1 + m.y - P.y, dz), side = on ? 0 : panOf(dx, dz, rx, rz);
        bed(kind, 'motor', io, .85 * m.work * distGain(on ? min(foot, 14) : foot, ...HEAR.motor), { rate: m.rate, lp: airCut(foot), side });
        // the wind in one's own ears, or the seats sweeping by
        const r = rush(m.speed); bed(kind + '~', 'wind', io, (on ? inside ? 2.2 : 1.6 : 1.5) * r * distGain(d, ...HEAR.rush), { rate: .9 + .6 * r, lp: min(airCut(d), 700 + 5000 * r), side, tau: .08 });
        // the water in the trough round the hull
        if (way && kind.startsWith('boat')) bed(kind + '=', 'water', io, .8 * min(1, m.speed / 8) * distGain(d, ...HEAR.water), { rate: .85 + .3 * min(1, m.speed / 13), lp: airCut(d), side });
        // a run's clock goes from minus the time for getting on to its end; the air of the brakes comes just after it
        const was = past[kind], T = LONG[kind], rel = !s.on && !s.shut && !s.own && s.left > STAY - 2 ? T + STAY - s.left : t; past[kind] = rel; if (was == null || s.shut && !s.own) continue;
        const n = floor((Date.now() / 1000 - rel) / 10), full = min(1, host.riders(kind) / 3); // three riders or more make a full scream
        for (const e of heard(kind, was, rel)) {
          if (e.voice && !full) continue; const far = e.voice ? d : foot, own = on && e.voice ? .75 : 1;
          shot(take(e, n + e.t * 7 | 0), e.gain * own * (e.voice ? .55 + .45 * full : 1) * distGain(far, ...(e.voice ? HEAR.voice : e.name === 'splash' ? HEAR.splash : HEAR.bars)), far, side, 1 + .05 * sin(n * 3.1 + e.t));
        }
      }
    },
    dispose() { controller.abort(); stop(); half = ctx = null; for (const k in bufs) delete bufs[k]; },
  };
}
