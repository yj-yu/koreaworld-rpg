// KO-OP governance model: districts, public service load, city budget, policy levers and citizen satisfaction.
// Pure functions, no DOM and no three.js. The same file runs in Node (research/seoulsim/governance.mjs bakes
// public/data/gov/seoul-gov.json with it) and in the browser (public/gov/gov.js recomputes it live while the
// player moves policy sliders), so the baked numbers and the in-game numbers always come from one formula.
//
// Every coefficient below is a model assumption unless a source is named next to it. The output is a model
// index for play and for counterfactual comparison, not a survey or an official statistic.

export const SERVICES = [
  // id, label, budget sector
  ['police', '치안', 'safety'], ['fire', '소방 구급', 'safety'], ['health', '의료', 'health'], ['school', '학교', 'edu'],
  ['transit', '대중교통', 'transit'], ['admin', '주민 행정', 'admin'], ['library', '도서관', 'admin'],
];
export const SECTORS = [['safety', '안전'], ['health', '보건'], ['edu', '교육'], ['transit', '교통'], ['admin', '행정 문화']];
export const GROUPS = [['worker', '직장인'], ['student', '학생'], ['child', '어린이'], ['retiree', '은퇴자'], ['homemaker', '주부'], ['self_employed', '자영업자'], ['night_shift', '야간 근무자']];
// How much each group cares about each service (rows follow GROUPS, columns follow SERVICES)
export const RELEVANCE = [
  [0.20, 0.10, 0.10, 0.05, 0.35, 0.10, 0.10],
  [0.15, 0.05, 0.05, 0.40, 0.25, 0.05, 0.05],
  [0.15, 0.10, 0.20, 0.45, 0.00, 0.05, 0.05],
  [0.20, 0.15, 0.40, 0.00, 0.10, 0.10, 0.05],
  [0.20, 0.10, 0.20, 0.20, 0.10, 0.10, 0.10],
  [0.30, 0.15, 0.10, 0.05, 0.15, 0.15, 0.10],
  [0.35, 0.15, 0.10, 0.05, 0.20, 0.10, 0.05],
];
export const DEFAULT_SHARE = { safety: 0.22, health: 0.2, edu: 0.18, transit: 0.26, admin: 0.14 };
export const DEFAULT_POLICY = { wfh: 0, fare: 0, tax: 0, housing: 0, equity: 0, share: { ...DEFAULT_SHARE } };
export const LIMITS = { wfh: [0, 0.45], fare: [-0.3, 0.3], tax: [-0.1, 0.1], equity: [0, 1] };
export const K = {
  fareElasticity: -0.3,   // transit demand vs fare, short run (order of magnitude from Paulley et al. 2006, Transport Policy 13)
  budgetReturn: 0.7,      // capacity grows with sector money^0.7 (diminishing returns, assumed)
  equityMax: 0.35,        // largest capacity shift toward overloaded districts when equity = 1
  base: 62, scale: 18,    // satisfaction = base + scale x (service + commute + cost)
  spread: 15,             // within-group spread used to turn mean satisfaction into an approval share
  commuteRef: 40, commuteSpan: 45,
  taxWeight: [1, 0.4, 0, 0.5, 0.5, 1.1, 1],   // who feels a local tax change (by group)
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerpRow = (rows, xs, x) => {
  // piecewise linear interpolation of equally shaped numeric arrays sampled at xs
  let k = 0; while (k < xs.length - 2 && x > xs[k + 1]) k++;
  const t = clamp((x - xs[k]) / (xs[k + 1] - xs[k]), 0, 1);
  return rows[k].map((v, i) => v + (rows[k + 1][i] - v) * t);
};
// Standard normal CDF (Abramowitz and Stegun 7.1.26)
export function phi(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

export function normPolicy(p = {}) {
  const o = { ...DEFAULT_POLICY, ...p, share: { ...DEFAULT_SHARE, ...(p.share || {}) } };
  for (const [k, [a, b]] of Object.entries(LIMITS)) o[k] = clamp(+o[k] || 0, a, b);
  o.housing = o.housing ? 1 : 0;
  let s = 0; for (const [id] of SECTORS) s += o.share[id] = Math.max(0.02, +o.share[id] || 0);
  for (const [id] of SECTORS) o.share[id] /= s;
  return o;
}

// Demand per district and service for a policy: interpolate the baked remote work runs, then add the housing delta
function demandFor(D, gi, p) {
  const g = D.gus[gi], xs = D.scen.wfh;
  let d = lerpRow(g.dem.wfh, xs, p.wfh);
  if (p.housing) d = d.map((v, k) => v + g.dem.housing[k] - g.dem.wfh[0][k]);
  const ti = SERVICES.findIndex(s => s[0] === 'transit');
  d[ti] *= Math.max(0.2, 1 + K.fareElasticity * p.fare);
  return d;
}

export function budget(D, p) {
  const B0 = D.city.budget0, rev = B0 * (1 + p.tax), fare0 = D.city.fareRevenue0;
  const fareRev = fare0 * (1 + p.fare) * (1 + K.fareElasticity * p.fare);
  const sector = {}, mult = {};
  for (const [id] of SECTORS) {
    sector[id] = rev * p.share[id] + (id === 'transit' ? fareRev - fare0 : 0);
    mult[id] = Math.pow(Math.max(1e-6, sector[id] / (B0 * DEFAULT_SHARE[id])), K.budgetReturn);
  }
  return { revenue: rev, fareRevenue: fareRev, sector, mult };
}

// Full evaluation: loads, satisfaction, approval, complaints for every district and for the city
export function evaluate(D, policy) {
  const p = normPolicy(policy), G = D.gus.length, S = SERVICES.length, bud = budget(D, p);
  const dem = D.gus.map((_, gi) => demandFor(D, gi, p));
  // baseline city ratio per service: the reference that makes load 1.0 the Seoul average under default policy
  const ref = SERVICES.map((_, k) => { let a = 0, b = 0; for (const g of D.gus) { a += g.dem.wfh[0][k]; b += g.cap[k]; } return a / b; });
  const base = D.gus.map((g, gi) => SERVICES.map((_, k) => (g.dem.wfh[0][k] / g.cap[k]) / ref[k]));
  const cap = D.gus.map((g, gi) => SERVICES.map(([, , sec], k) => {
    const tilt = p.equity * K.equityMax * clamp(Math.log2(base[gi][k]), -1, 1.7);
    return g.cap[k] * bud.mult[sec] * (1 + tilt);
  }));
  // keep total capacity per service independent of the equity tilt (it moves capacity, it does not create it)
  for (let k = 0; k < S; k++) {
    let want = 0, got = 0; for (let gi = 0; gi < G; gi++) { want += D.gus[gi].cap[k] * bud.mult[SERVICES[k][2]]; got += cap[gi][k]; }
    for (let gi = 0; gi < G; gi++) cap[gi][k] *= want / got;
  }
  let cityN = 0, citySat = 0, cityApp = 0, commuteN = 0, commuteM = 0;
  const groupCity = GROUPS.map(() => [0, 0]);
  const gus = D.gus.map((g, gi) => {
    const load = SERVICES.map((_, k) => (dem[gi][k] / cap[gi][k]) / ref[k]);
    const svcPart = load.map(L => -clamp(Math.log2(L), -1.5, 1.5));
    const grp = p.housing ? g.grp.housing : g.grp.base;
    let n = 0, sat = 0, app = 0; const comp = { commute: 0, cost: 0, svc: new Array(S).fill(0) }, gs = [];
    grp.forEach(([cnt, cm, ts, kids], r) => {
      if (!cnt) { gs.push(null); return; }
      const rel = RELEVANCE[r].map((w, k) => SERVICES[k][0] === 'school' ? w + 0.25 * kids : w), rs = rel.reduce((a, b) => a + b, 0);
      let svc = 0; const sv = rel.map((w, k) => (w / rs) * svcPart[k]); for (const v of sv) svc += v;
      const cmEff = r === 0 ? cm * (1 - p.wfh) : cm; // remote work days skip the commute (workers only)
      const commute = cm > 0 ? -clamp((cmEff - K.commuteRef) / K.commuteSpan, -0.8, 1.2) * 0.6 : 0;
      const cost = -(ts * p.fare * 1.2) - p.tax * K.taxWeight[r];
      const s = clamp(K.base + K.scale * (svc + commute + cost), 0, 100), a = phi((s - 50) / K.spread);
      n += cnt; sat += cnt * s; app += cnt * a; comp.commute += cnt * commute; comp.cost += cnt * cost; sv.forEach((v, k) => { comp.svc[k] += cnt * v; });
      if (r === 0 || r === 1) { commuteN += cnt; commuteM += cnt * cmEff; }
      groupCity[r][0] += cnt; groupCity[r][1] += cnt * s;
      gs.push(Math.round(s));
    });
    const parts = [['commute', comp.commute / n], ['cost', comp.cost / n], ...SERVICES.map(([id], k) => [id, comp.svc[k] / n])];
    parts.sort((a, b) => a[1] - b[1]);
    cityN += n; citySat += sat; cityApp += app;
    return { code: g.code, name: g.name, load: load.map(v => +v.toFixed(3)), sat: +(sat / n).toFixed(1), approval: +(app / n).toFixed(3), top: parts[0][1] < -0.02 ? parts[0][0] : null, best: parts[parts.length - 1][1] > 0.02 ? parts[parts.length - 1][0] : null, groups: gs, residents: n, transitDemand: dem[gi][SERVICES.findIndex(s => s[0] === 'transit')] };
  });
  return {
    policy: p, gus, budget: bud,
    city: { sat: +(citySat / cityN).toFixed(1), approval: +(cityApp / cityN).toFixed(3), commuteMin: +(commuteM / Math.max(1, commuteN)).toFixed(1), residents: cityN,
      transitDemand: gus.reduce((a, g) => a + g.transitDemand, 0), groups: groupCity.map(([c, s]) => c ? +(s / c).toFixed(1) : null) },
  };
}

// City and district differences between a policy and the default policy, for the policy lab and the docs table
export function compare(D, policy) {
  const a = evaluate(D, DEFAULT_POLICY), b = evaluate(D, policy);
  return {
    a, b,
    city: { sat: +(b.city.sat - a.city.sat).toFixed(2), approval: +(b.city.approval - a.city.approval).toFixed(4), commuteMin: +(b.city.commuteMin - a.city.commuteMin).toFixed(2), transit: +(b.city.transitDemand / a.city.transitDemand - 1).toFixed(4), revenue: b.budget.revenue - a.budget.revenue },
    gus: b.gus.map((g, i) => ({ name: g.name, sat: +(g.sat - a.gus[i].sat).toFixed(2), load: g.load.map((v, k) => +(v - a.gus[i].load[k]).toFixed(3)) })),
  };
}

export const LOAD_WORD = L => L < 0.8 ? '여유' : L < 1.25 ? '보통' : L < 1.8 ? '혼잡' : '매우 혼잡';
export const COMPLAINT = { commute: '출퇴근 시간', cost: '요금과 세금', police: '치안 인력', fire: '소방 구급', health: '병원 접근', school: '학교 과밀', transit: '대중교통 혼잡', admin: '행정 창구', library: '도서관 부족' };
