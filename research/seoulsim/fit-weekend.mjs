#!/usr/bin/env node
// Fit the weekend schedule parameters (public/npc/citizen-sim.js WEEKEND) to the 2025 Seoul living population
// weekend curves (OA-15439, mean of 121 weekend and holiday days, 25 districts x 24 hours).
// Districts are split in two: even index districts are used for fitting, odd index districts only to report
// out of sample fit, so the reported number is not the fitted number. Deterministic random search (seeded).
//
//   node research/seoulsim/fit-weekend.mjs [--agents 40000] [--iters 60] [--write]
// --write prints the best parameters as the new WEEKEND literal; copy it into citizen-sim.js.
import { pathToFileURL } from 'node:url';
import { loadInputs, world, synthesize, calibrate, calibrateWeekend, presenceAt, rngFor, WEEKEND_AWAY } from './engine.mjs';
import { WEEKEND } from '../../scripts/lib/citizen-sim.mjs';

const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? +argv[i + 1] : d; };
const AGENTS = arg('--agents', 40000), ITERS = arg('--iters', 60);
const pearson = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let c = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); x += (a[i] - ma) ** 2; y += (b[i] - mb) ** 2; } return c / Math.sqrt(x * y || 1); };
const median = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };

// Presence is scaled by the share of residents away for the weekend, as in the engine's simulation loop. If the caller ran
// calibrateWeekend, the district factors B_g (fitted to weekend 14:00 in all 25 districts) are in effect, so the 14:00 cells of
// the odd districts are not out of sample; the other 23 hours are.
export function weekendFit(W, P, lp, days = [0, 1]) {
  const G = W.G, sim = Array.from({ length: G }, () => new Float64Array(24));
  for (const d of days) for (let h = 0; h < 24; h++) { const p = presenceAt(W, P, h, true, d); for (let g = 0; g < G; g++) sim[g][h] += p[g] * (1 - WEEKEND_AWAY) / days.length; }
  const part = (keep) => {
    const rs = [], se = [], ob = [];
    for (let g = 0; g < G; g++) { if (!keep(g)) continue; const o = lp.tot[lp.gus[g]].we, s = Array.from(sim[g]); rs.push(pearson(s, o)); for (let h = 0; h < 24; h++) { se.push((s[h] - o[h]) ** 2); ob.push(o[h]); } }
    const mo = ob.reduce((a, b) => a + b, 0) / ob.length;
    return { shapeMedian: +median(rs).toFixed(4), nrmse: +(Math.sqrt(se.reduce((a, b) => a + b, 0) / se.length) / mo).toFixed(4) };
  };
  return { fit: part(g => g % 2 === 0), test: part(g => g % 2 === 1), all: part(() => true) };
}

async function main() {
  const inputs = loadInputs(), W = world(inputs), P = synthesize(W, inputs, { agents: AGENTS, seed: 1 }); calibrate(W, P, inputs);
  const lp = inputs.living, base = JSON.parse(JSON.stringify(WEEKEND)), score = f => f.fit.shapeMedian - f.fit.nrmse;
  const set = v => { Object.assign(WEEKEND, JSON.parse(JSON.stringify(v))); };
  calibrateWeekend(W, P, inputs);
  let best = base, bf = weekendFit(W, P, lp), bs = score(bf);
  console.log('start', JSON.stringify(bf));
  const r = rngFor(2026, 91), jit = (x, s, lo, hi) => Math.max(lo, Math.min(hi, +(x + (r() - 0.5) * 2 * s).toFixed(3)));
  for (let it = 0; it < ITERS; it++) {
    const c = JSON.parse(JSON.stringify(best)), k = 0.5 * (1 - it / ITERS) + 0.1;
    c.work = jit(c.work, 0.08 * k, 0.05, 0.4); c.shopWork = jit(c.shopWork, 0.15 * k, 0.3, 0.95); c.acad = jit(c.acad, 0.1 * k, 0, 0.7);
    for (const o of [c.o1, c.o2]) { o[0] = jit(o[0], 0.15 * k, 0.05, 0.95); o[1] = jit(o[1], 1.2 * k, 8, 21); o[2] = jit(o[2], 0.6 * k, 0.4, 3); o[3] = jit(o[3], 0.6 * k, 0.3, 4); o[4] = jit(o[4], 1 * k, 0.2, 5); o[5] = jit(o[5], 0.15 * k, 0, 0.9); }
    c.farDecay = jit(c.farDecay, 4 * k, 3, 30);
    set(c); calibrateWeekend(W, P, inputs); const f = weekendFit(W, P, lp), s = score(f);
    if (s > bs) { bs = s; best = c; bf = f; console.log(`iter ${it}: fit r ${f.fit.shapeMedian} nrmse ${f.fit.nrmse} | test r ${f.test.shapeMedian} nrmse ${f.test.nrmse}`); }
  }
  set(best); calibrateWeekend(W, P, inputs);
  console.log('best', JSON.stringify(bf));
  console.log('WEEKEND =', JSON.stringify(best));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
