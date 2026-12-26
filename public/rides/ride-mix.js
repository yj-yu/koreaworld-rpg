// Shared ride mixer. The park supplies its own motion and events. Credits in sounds/LICENSE.txt.
import { distGain } from '../sfx/sfx-core.js';
import { airCut, panOf } from '../sfx/street-core.js';
import { STAY } from './cycle.js';
const { abs, hypot, min, max, sin, floor } = Math;
export const FILES = ['park', 'motor', 'fall_1', 'fall_2', 'shriek_1', 'shriek_2', 'laugh', 'air', 'hiss', 'lock'], NEAR = 420;
const HEAR = { motor: [9, 170], rush: [9, 150], voice: [22, 400], bars: [6, 70], water: [7, 130], splash: [16, 260] };
/** The rush of air: nearly nothing below 5 m/s, full at the end of the long fall */
export const rush = v => min(1, max(0, v - 3) / 22) ** 1.5;

const mod = (a, n) => ((a % n) + n) % n;
/** One take or another of a sound, the same for everybody */
export const take = (e, n) => (e.name === 'fall' ? 'fall_' + (1 + mod(n, 2)) : e.name === 'shriek' ? 'shriek_' + (1 + mod(n * 5 + floor(e.t), 2)) : e.name);

/**
 * A host elsewhere brings its own book { LENGTH, moving, due }, far(P) metres to its middle, kinds() that can be heard and base(kind), the ground under a ride.
 * @param host { url(path), X, Y, Z, at: { kind: [x, z] }, now(kind) -> stage, riders(kind) -> people in the seats, crowd() 0..1, ways: { kind: t -> place }, mine() -> kind | null, room() -> true inside a room }
 */
export function createRideSound(host, book = host.book) {
  const { LENGTH: LONG, moving: motion, due: heard } = book;
  const mechanical = book.mechanical;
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
      const sfx = globalThis.__koopSfx;
      const d0 = sfx?.on ? host.far?.(P) ?? hypot(P.x - host.X - 25, P.z - host.Z - 30) : Infinity;
      if (!(d0 < NEAR) || host.room()) {
        if (bus) stop();
        return;
      }
      // Muting is immediate. Reacquire the port only on a mixer step.
      if ((wait += dt) < .05) return;
      wait = 0;
      const io = sfx.port?.();
      if (!io) { if (bus) stop(); return; }
      if (io.ctx.state !== 'running') return; ctx = io.ctx; if (!bus) { bus = ctx.createGain(); bus.connect(io.out); }
      if (!asked) { asked = true; for (const n of mechanical ? ['motor', 'lock'] : FILES) load(n, `rides/sounds/${n}.mp3`); }
      const [rx, rz] = right;
      if (!mechanical) {
        bufs.wind ||= io.sample('wind');
        bufs.water ||= io.sample('fountain'); bufs.splash ||= io.sample('splash');
        bed('park', 'park', io, .5 * host.crowd() * distGain(max(0, d0 - 45), 25, 200), { tau: 1.2, lp: airCut(max(0, d0 - 45)) });
      }
      for (const kind of host.kinds?.() || [...Object.keys(host.at), ...Object.keys(host.ways || {})]) {
        const Y = host.base?.(kind) ?? host.Y;
        const s = host.now(kind), way = host.ways?.[kind]?.(s.on ? s.t : 0), [ax, az] = way ? [way[0], way[2]] : host.at[kind], t = s.on ? s.t : -s.left, m = motion(kind, s.on ? s.t : 0), on = host.mine() === kind;
        const dx = host.X + ax - P.x, dz = host.Z + az - P.z, foot = hypot(dx, Y + 2 - P.y, dz), d = on ? 3 : hypot(dx, Y + 1 + m.y - P.y, dz), side = on ? 0 : panOf(dx, dz, rx, rz);
        bed(kind, 'motor', io, .85 * m.work * distGain(on ? min(foot, 14) : foot, HEAR.motor[0], mechanical ? HEAR.bars[1] : HEAR.motor[1]), { rate: m.rate, lp: airCut(foot), side });
        // the wind in one's own ears, or the seats sweeping by
        if (!mechanical) {
          const r = rush(m.speed); bed(kind + '~', 'wind', io, (on ? inside ? 2.2 : 1.6 : 1.5) * r * distGain(d, ...HEAR.rush), { rate: .9 + .6 * r, lp: min(airCut(d), 700 + 5000 * r), side, tau: .08 });
        }
        // the water in the trough round the hull
        if (way && kind.startsWith('boat')) bed(kind + '=', 'water', io, .8 * min(1, m.speed / 8) * distGain(d, ...HEAR.water), { rate: .85 + .3 * min(1, m.speed / 13), lp: airCut(d), side });
        // a run's clock goes from minus the time for getting on to its end; the air of the brakes comes just after it
        const was = past[kind], T = LONG[kind], rel = !s.on && !s.shut && !s.own && s.left > STAY - 2 ? T + STAY - s.left : t; past[kind] = rel; if (was == null || s.shut && !s.own) continue;
        const n = floor((Date.now() / 1000 - rel) / 10), full = mechanical ? 0 : min(1, host.riders(kind) / 3); // three riders or more make a full scream
        for (const e of heard(kind, was, rel)) {
          if (e.voice && !full) continue; const far = e.voice ? d : foot, own = on && e.voice ? .75 : 1;
          shot(take(e, n + e.t * 7 | 0), e.gain * own * (e.voice ? .55 + .45 * full : 1) * distGain(far, ...(e.voice ? HEAR.voice : e.name === 'splash' ? HEAR.splash : HEAR.bars)), far, side, 1 + .05 * sin(n * 3.1 + e.t));
        }
      }
    },
    dispose() { controller.abort(); stop(); half = ctx = null; for (const k in bufs) delete bufs[k]; },
  };
}
