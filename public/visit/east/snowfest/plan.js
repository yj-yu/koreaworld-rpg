// The Taebaeksan snow festival at Danggol: days, hours, the block that one carves, the sled run. Pure.
//   30 January to 9 February 2027, 34th time (ajunews.com 20261224135626137; newsis.com NISX20261224_0003922377; heraldcorp.com 10979831). Large
//   snow sculptures, sleds, ice fishing. University teams carve theirs from 22 to 30 January on the car park of the Danggol visitor centre.
//   Hours of the festival before: 10:00 to 17:00 (heraldk.com 2026012516015010616), sculptures lit until 22:00 every night (heraldk.com
//   2026020417082216027); taken over for 2027. Later years are not known: 11 days from the last Saturday of January (estimate).
//   Estimates: which figures stand where and what they show (invented), height and length of the sled run, the snow of the run.
import { dayNumber, dateOf } from '../when.js';

export const LAT = 37.11934, LON = 128.95018;
export function first(y) { const e = dateOf(dayNumber(y, 1, 31)); return e.n - (e.dow + 1) % 7; }
export const inSeason = d => d.n >= first(d.y) && d.n < first(d.y) + 11, inContest = d => d.n >= first(d.y) - 8 && d.n < first(d.y);
export const isOpen = d => inSeason(d) && d.h >= 10 && d.h < 17, isLit = d => inSeason(d) && d.h >= 17 && d.h < 22;
export const nextFirst = d => (d.n < first(d.y) + 11 ? first(d.y) : first(d.y + 1));

// ---- the block: 3 x 4 x 3 pieces of 40 cm round a figure; they come off from the top and from outside, one for each stroke
export const PIECE = .4, GRID = [3, 4, 3];
export const PIECES = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) if (x !== 1 || z !== 1 || y === 3) PIECES.push([x - 1, y, z - 1]);
export const ORDER = PIECES.map((p, i) => i).sort((a, b) => PIECES[b][1] - PIECES[a][1] || (a * 7) % 9 - (b * 7) % 9);
/** a stroke is clean when the hand has come back: 0.35 s and more after the last one */
export function createBlock(done = 0) { const b = { done, t: 9, clean: 0, all: PIECES.length, stroke() { if (b.done >= b.all || b.t < .16) return ''; const ok = b.t > .35; b.t = 0; if (ok) b.clean++; else if (b.done % 2) return 'chip'; b.done++; return b.done === b.all ? 'done' : 'off'; }, step(dt) { b.t += dt; } }; return b; }

// ---- the sled run: a ramp of packed snow with a flat end
export const RUN = { high: 5.2, long: 30, out: 22, top: 2.4, wide: 7, stairs: 3 }, G = 9.81;
export const heightAt = s => { const { high: H, long: L, top } = RUN; if (s <= top) return H; const u = (s - top) / L; return u >= 1 ? 0 : H * (1 - u * u * (3 - 2 * u)); };
/** s: metres from the back of the platform. push: 0 to 1 of the start, lean: -1 to 1 */
export function createSled(push = 1) {
  const r = { s: 1.4, v: .8 + push, top: 0, t: 0, over: false, step(dt) { const k = (heightAt(r.s + .1) - heightAt(r.s - .1)) / .2, flat = r.s > RUN.top + RUN.long; r.v += (-G * k / Math.hypot(1, k) - (flat ? 2.1 : .35) - .012 * r.v * r.v) * dt; if (r.v < .15 && !flat) r.v = .15; r.s += Math.max(0, r.v) * dt; r.t += dt; r.top = Math.max(r.top, r.v); if (flat && r.v <= .05 || r.s > RUN.top + RUN.long + RUN.out) r.over = true; return !r.over; } };
  return r;
}
