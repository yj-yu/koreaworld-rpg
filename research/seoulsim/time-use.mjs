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
// 126회차: 취업 역할(WORKER, SHOPKEEPER, NIGHT) 가운데 그날 근무가 있는 사람의 비율. 2023년 근로환경조사는 토요일 근무 26.9%, 일요일 10.7%
//   (한 달 기준 응답이라 어느 한 날의 비율보다 높다). 모형은 토요일(5)과 일요일(6)에 같은 규칙을 쓴다.
{
  const EMP = new Set(['WORKER', 'SHOPKEEPER', 'NIGHT']);
  for (const [label, day, weekend] of [['weekday', 2, false], ['saturday', 5, true], ['sunday', 6, true]]) {
    let n = 0, w = 0;
    for (let i = 0; i < N; i++) {
      if (!EMP.has(ROLES[P.role[i]])) continue; n++;
      const k = CS.daySchedule(P, i, day, weekend, seg);
      for (let s = 0; s < k; s++) if (seg[s * 5 + 2] === CS.ACT.WORK) { w++; break; }
    }
    console.log('employed roles working on a', label + ':', (100 * w / n).toFixed(1) + '%');
  }
  // 130회차: 게임은 평일 연차 휴가도 켠다 (LEAVE_DAY)
  { CS.setLeave(CS.LEAVE_DAY); let n = 0, w = 0;
    for (let i = 0; i < N; i++) { if (!EMP.has(ROLES[P.role[i]])) continue; n++; const k = CS.daySchedule(P, i, 2, false, seg); for (let s = 0; s < k; s++) if (seg[s * 5 + 2] === CS.ACT.WORK) { w++; break; } }
    CS.setLeave(0); console.log('in the game (annual leave on), employed roles working on a weekday:', (100 * w / n).toFixed(1) + '%'); }
}
// 133회차: 한 주(평일 5, 토, 일) 평균으로 본 일터에 있는 시간. 조사(2024년 생활시간조사)는 취업자의 일 5시간 5분, 모든 사람 3시간 7분인데
//   조사는 일한 시간이고 모형은 일터에 있는 시간(점심과 쉬는 시간 포함)이라 정의가 다르다 (topics/agent-based-modeling.md Q7).
for (const game of [false, true]) {
  const EMP = new Set(['WORKER', 'SHOPKEEPER', 'NIGHT']); CS.setLeave(game ? CS.LEAVE_DAY : 0);
  let emp = 0, hw = 0, all = 0;
  for (let d = 0; d < 7; d++) {
    for (let i = 0; i < N; i++) {
      const k = CS.daySchedule(P, i, 10 + d, d >= 5, seg), e = EMP.has(ROLES[P.role[i]]); let h = 0;
      for (let s = 0; s < k; s++) if (seg[s * 5 + 2] === CS.ACT.WORK) h += seg[s * 5 + 1] - seg[s * 5];
      all += h; if (e) { hw += h; if (!d) emp++; }
    }
  }
  console.log(game ? 'week mean with annual leave (game):' : 'week mean without it:', 'at work per employed role', (hw / 7 / emp).toFixed(2), 'h a day, per person', (all / 7 / N).toFixed(2), 'h a day');
}
CS.setLeave(0);

// 144회차: 자영업 역할이 한 주에 일하는 날 수. 게임은 가게 쉬는 날(SHOP_OFF)을 켠다. 음식점 결제 자료는 주 5.54일 영업(정기 휴무 1.46일).
for (const game of [false, true]) {
  CS.setShopOff(game ? CS.SHOP_OFF : 0); let n = 0, d = 0;
  for (let k = 0; k < 7; k++) { // k: 0 = 월 ... 4 = 금, 5 = 토, 6 = 일
    CS.setWeekendDow(game ? () => (k === 6 ? 0 : k + 1) : null);
    for (let i = 0; i < N; i++) { if (ROLES[P.role[i]] !== 'SHOPKEEPER') continue; if (!k) n++; const c = CS.daySchedule(P, i, 10 + k, k > 4, seg); for (let s = 0; s < c; s++) if (seg[s * 5 + 2] === CS.ACT.WORK) { d++; break; } }
  }
  console.log(game ? 'in the game,' : 'research and bakes,', 'shopkeepers work', (d / n).toFixed(2), 'days a week');
}
CS.setShopOff(0); CS.setWeekendDow(null);
