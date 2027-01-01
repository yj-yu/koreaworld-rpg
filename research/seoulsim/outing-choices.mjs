// What the game's own Seoul population does on its outings (planOutings in public/npc/daily-life.js), by day type.
// Usage: node research/seoulsim/outing-choices.mjs [agents=20000]. Rows are built the way public/npc/npc-sim.js planOf builds them
// (age fixed at 30, as planOf's default). Compare "person-days with a meal out" with the KNHANES daily eating-out rate
// (docs/research/frontiers/findings/2026-12-20-game-population-time-use.md). Model estimate, not a forecast.
const E = await import('./engine.mjs');
const CS = await import('../../scripts/lib/citizen-sim.mjs');
const { planOutings } = await import('../../public/npc/daily-life.js');
const W = E.world(E.loadInputs()), N = +process.argv[2] || 20000, P = CS.createPopulation(W.cap, { count: N, seed: 2026 });
const ACTK = ['home_rest', 'work_focus', 'commute_transit', 'errand_shop', 'work_focus'], seg = new Float32Array(5 * 14);
for (const [label, days, weekend] of [['weekday', [1, 2, 3], false], ['weekend', [5, 6], true]]) {
  const cnt = {}; let pd = 0, meal = 0, out = 0;
  for (const day of days) for (let i = 0; i < N; i++) {
    const k = CS.daySchedule(P, i, day, weekend, seg), rows = [];
    for (let s = 0; s < k; s++) {
      const a = seg[s * 5 + 2], ak = ACTK[a], key = a === 0 ? 'home' : a === 1 || a === 4 ? 'work' : 'v' + seg[s * 5 + 4], last = rows.at(-1);
      if (last && last[2] === ak && last[3] === key) { last[1] = seg[s * 5 + 1]; continue; }
      rows.push([seg[s * 5], seg[s * 5 + 1], ak, key, 1, +(a !== 2 && a !== 3), ak]);
    }
    const open = rows.map(r => r[2] === 'errand_shop'), p = planOutings(rows, P.seeds[i], day, 30);
    let m = false; pd++;
    p.forEach((r, j) => { if (!open[j]) return; out++; cnt[r[2]] = (cnt[r[2]] || 0) + 1; m ||= r[2] === 'lunch_local'; });
    meal += m;
  }
  console.log(`${label}: ${pd} person-days, ${out} outings (${(out / pd).toFixed(2)} a day): ` +
    Object.entries(cnt).sort().map(([k, v]) => `${k} ${(100 * v / out).toFixed(1)}%`).join(', ') + ` | person-days with a meal out ${(100 * meal / pd).toFixed(1)}%` +
    // a chat is held at a cafe (public/npc/life-goal.js social_chat: cafe), so the cafe share is cafe_break plus social_chat
    ` | outings at a cafe ${(100 * ((cnt.cafe_break || 0) + (cnt.social_chat || 0)) / out).toFixed(1)}%`);
}
