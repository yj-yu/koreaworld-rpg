// The ways of all coasters, boats and trains, taken from the lines of the fixed models, with the speed limits of each ride.
import { V, hypot, smooth, frames } from './kit.mjs';
import { coasterTrack } from '../../lib/park-coaster.mjs';
import { route as expressRoute } from '../../gen-everland.mjs';
import * as looper from './loop-coaster.mjs';
import * as flumeRide from './flume.mjs';
import * as storm from './mega-storm.mjs';
import * as slides from './tower-slides.mjs';
import * as aqua from './aqua-loop.mjs';
import { route as racer, STEP as RACE } from './racing-coaster.mjs';
import { river } from './river-rapids.mjs';
import { way as gardenWay } from './garden-train.mjs';
import { rowsOf, clock, bends, wayWith } from './timetable.mjs';
import { tourWays } from './tour-ways.mjs';

export function ways() {
  const out = [], X = looper.route(), xf = frames(X.P, X.ups); out.push(wayWith('xtrain', rowsOf(X.P, xf.map(f => f.up), 1.6, true), { floor: 2.8, glide: 8, slow: 16, pull: 4.4 }));
  const E = coasterTrack(expressRoute(), { beam: () => {} }), P = smooth(E.map(f => f.center), 1.8, true), up = P.map(p => { let best = E[0], d = 1e9; for (const f of E) { const e = V(f.center).distanceToSquared(V(p)); if (e < d) { d = e; best = f; } } return best.up; }), ups = up.map((_, i) => [0, 1, 2].map(k => { let s = 0; for (let j = -3; j <= 3; j++) s += up[(i + j + up.length) % up.length][k]; return s / 7; }));
  out.push(wayWith('texpress', rowsOf(P, ups, 2, true), { floor: 3.4, slow: 20, pull: 3.8, mu: .014, k: .0007, brake: 3.4 }));
  { // once round, a stop in the station, and the same way backwards
    const R = racer(), way = rowsOf(R.P, R.ups, RACE, true), y = way.pts.map(p => p[1]), o = { floor: 3, cap: 11, slow: 6 }, stop = 4, tight = bends(way, 2.2), first = tight[0];
    const there = clock([...y, y[0]], way.step, { ...o, limit: [...tight, first] }), back = clock([y[0], ...y.toReversed()], way.step, { ...o, limit: [first, ...tight.toReversed()] }), T = there.at(-1);
    out.push({ name: 'racing', ...way, times: [...there, ...back.slice(1).map(t => T + stop + t)], back: true });
  }
  out.push(wayWith('train', rowsOf(gardenWay(), null, 1.6, true), { floor: 3.2, cap: 3.2, start: .25, slow: 0, brake: .3 }));
  { // flume: up, down backwards to the turntable, half a turn there, and the second half
    const A = rowsOf(flumeRide.first(), null, 1.5, false), B = rowsOf(flumeRide.second(), null, 1.5, false), spots = 14, o = { floor: 2.1, mu: .05, k: .004, slow: 0, start: .6, brake: 1.6 };
    const tA = clock(A.pts.map(p => p[1]), A.step, o), tB = clock(B.pts.map(p => p[1]), B.step, o), a = A.pts.at(-1), c = B.pts[0], qa = A.q.at(-1); let qb = B.q[0]; if (qa.reduce((s, v, i) => s + v * qb[i], 0) < 0) qb = qb.map(v => -v);
    const mid = Array.from({ length: spots }, (_, i) => { const t = (i + 1) / (spots + 1), k = t * t * (3 - 2 * t), q = qa.map((v, j) => v + (qb[j] - v) * k), l = hypot(...q); return { p: a.map((v, j) => v + (c[j] - v) * k), q: q.map(v => v / l) }; }), t0 = tA.at(-1), hold = 6;
    out.push({ name: 'boatfall', pts: [...A.pts, ...mid.map(m => m.p), ...B.pts], q: [...A.q, ...mid.map(m => m.q), ...B.q], step: 1.5, closed: false, n: A.n + spots + B.n, times: [...tA, ...mid.map((_, i) => t0 + hold * (i + 1) / (spots + 1)), ...tB.map(t => t0 + hold + t)] });
  }
  out.push(wayWith('boatriver', rowsOf(river(), null, 2, true), { floor: 1.9, cap: 4.6, mu: .004, k: .03, start: .5, brake: .7 }));
  const belly = (P, h) => P.map(([x, y, z]) => [x, y + h, z]);
  { const L = storm.line(); out.push(wayWith('boatstorm', rowsOf(L, null, 1.6, false), { pull: 3.2, floor: 4, cap: 14, mu: .035, k: .004, slow: 0, start: 1.6, brake: 4 })); }
  for (const k of ['orange', 'yellowEast']) out.push(wayWith(k, rowsOf(belly(slides.line(k), 0), null, 1.4, false), { floor: 3, cap: 10, mu: .04, k: .012, start: 1.4, brake: 4 }));
  out.push(wayWith('boatloop', rowsOf(smooth(aqua.LANES[1].map(([x, z, y]) => [x, y, z]), 1.6), null, 1.4, false), { floor: 3, cap: 17, mu: .03, k: .004, start: 2.4, brake: 6 }));
  out.push(...tourWays());
  return out;
}
