// Hours per person and day by activity for the game's own Seoul population (createPopulation + daySchedule), by role.
// Usage: node research/seoulsim/time-use.mjs [agents=60000]. Compare with the Statistics Korea time use survey
// (docs/research/frontiers/findings/2026-12-20-game-population-time-use.md). Model estimate, not a forecast.
const E = await import('./engine.mjs');
const CS = await import('../../scripts/lib/citizen-sim.mjs');
const W = E.world(E.loadInputs());
const N = +process.argv[2] || 60000, P = CS.createPopulation(W.cap, { count: N, seed: 2026 });
const ACTS = ['home', 'work', 'transit', 'out', 'school'], ROLES = Object.keys(CS.ROLE), seg = new Float32Array(5 * 14);
const row = () => ({ n: 0, h: [0, 0, 0, 0, 0], leave: 0, back: 0, movers: 0, goers: 0 });
for (const [label, days, weekend] of [['weekday', [1, 2, 3], false], ['weekend', [5, 6], true]]) {
  const acc = { ALL: row() }; for (const r of ROLES) acc[r] = row();
  for (const day of days) for (let i = 0; i < N; i++) {
    const k = CS.daySchedule(P, i, day, weekend, seg), a = [acc.ALL, acc[ROLES[P.role[i]]]];
    let first = -1, last = -1, out = false;
    for (let s = 0; s < k; s++) {
      const t0 = seg[s * 5], t1 = seg[s * 5 + 1], act = seg[s * 5 + 2];
      for (const x of a) x.h[act] += t1 - t0;
      if (act !== CS.ACT.HOME) { if (first < 0) first = t0; last = t1; }
      if (act === CS.ACT.OUT) out = true;
    }
    for (const x of a) { x.n++; if (first >= 0) { x.movers++; x.leave += first; x.back += last; } if (out) x.goers++; }
  }
  console.log(label);
  for (const [r, x] of Object.entries(acc)) if (x.n) console.log(' ', r.padEnd(10), (100 * x.n / acc.ALL.n).toFixed(1).padStart(5) + '%',
    ACTS.map((n, j) => n + ' ' + (x.h[j] / x.n).toFixed(2)).join('  '), '| leaves home', (100 * x.movers / x.n).toFixed(0) + '%',
    'first out', (x.leave / x.movers).toFixed(2), 'last back', (x.back / x.movers).toFixed(2), '| outing', (100 * x.goers / x.n).toFixed(0) + '%');
}
