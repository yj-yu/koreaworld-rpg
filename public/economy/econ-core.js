// Seoul economy core: district by industry macro loop shared by the Node research model
// (research/seoulsim/economy.mjs) and the in-game module (public/economy/economy.js).
// No dependencies, deterministic for a given base, policy timeline and week index.
// Units: money in won per year unless named Month, prices and wages as indices (1 = bake week).

export const CORE_VERSION = 1;
export const WEEK_MS = 7 * 864e5;

// Hash based uniform and normal noise: identical in every browser and in Node
export function h32(...k) {
  let h = 0x811c9dc5;
  for (const v of k) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= 0x2c; }
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return h >>> 0;
}
export const u01 = (...k) => (h32(...k) + 0.5) / 4294967296;
export const gauss = (...k) => { const a = u01(...k, 'a'), b = u01(...k, 'b'); return Math.sqrt(-2 * Math.log(a)) * Math.cos(6.283185307 * b); };

export const DEFAULT_POLICY = Object.freeze({
  minWage: 10320,        // won per hour (2026)
  baseRate: 3.25,        // percent, Bank of Korea since 2026-11-26
  vat: 0.10,
  incomeTaxScale: 1,     // multiplies income tax and social contributions
  basicPension: 349700,  // won per month per eligible senior (assumption level, policy knob)
  rentCapPct: null,      // yearly cap on residential rent growth in percent, null = none
  commRentCapPct: null,  // yearly cap on commercial rent growth in percent
  smallBizSubsidy: 0,    // won per month per small shop
  autoRate: false,       // true: base rate follows a Taylor rule
  wfh: 0,                // share of workers working from home (from the government module), moves lunch and shopping to residential districts
});

// Shared behavioural parameters (assumptions, tagged in research/seoulsim/data/economy-kr.json; audit and sources in
// docs/research/AUDIT-2026-12.md). phillips 0.4: wage growth per point of labour market tightness, inside the US range
// of Gali and Gambetti (2019), 0.11 to 0.58 per point of unemployment; no Korean wage slope is published as a number in
// the Bank of Korea notes reviewed (issue notes 2022-44, 2022-47). rateDemand 0.0025: fitted so a 1 point base rate
// cut raises CPI y/y by 0.12 points after a year (Bank of Korea estimate cited in the audit); one number, one parameter,
// not validated (docs/research/frontiers/findings/2026-12-19-rate-passthrough.md).
export const PARAM = Object.freeze({
  targetInfl: 2.0, demandElasticity: 0.85, priceElasticity: 0.3, laborElasticity: 0.75, wageElasticity: 0.3,
  shockRho: 0.92, shockSigma: 0.012, aggSigma: 0.004, sepMonth: 0.018, match: 0.55, layoff: 0.03,
  phillips: 0.4, priceAdj: 0.9, expectAdj: 0.08, rateDemand: 0.0025, rentRate: 1.2, rentIncome: 0.6, rentRepriceRes: 0.5, rentRepriceCom: 0.2,
  closureYear: 0.105, entryYear: 0.105, closureK: 1.5,
  // Yearly closure (= entry, steady state) by storefront sector: Statistics Korea 2024 Business Demography (preliminary,
  // 2025-10-23) enterprise death rates, accommodation and food 14.7%, wholesale and retail 13.0%, arts and leisure 13.5%,
  // all industries 10.5% (used for the other shop sectors)
  closureBySector: { FOOD: 0.147, TRADE: 0.13, ARTS: 0.135 },
});

// Minimum wage pass through: share of each sector's wage bill tied to the minimum wage
const MW_BIND = { FOOD: 0.38, PERS: 0.3, TRADE: 0.2, ARTS: 0.25, BIZ: 0.22, EDU: 0.08, HEALTH: 0.12, TRANS: 0.06, MFG: 0.06, CON: 0.04 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Initial state from a baked base (see economy.mjs bakeGame) --------------------------------------
export function initState(B) {
  const G = B.gus.length, S = B.sectors.length, GS = G * S;
  const E = Float64Array.from(B.E0), D = Float64Array.from(B.D0), O = Float64Array.from(B.O0);
  const hist = new Float64Array(52);
  for (let k = 0; k < 52; k++) hist[k] = Math.pow(1 + B.cpiYoY0 / 100, (k - 51) / 52); // backfill so y/y starts at the measured rate
  return {
    week: 0, E, D, O, V: new Float64Array(GS), shock: new Float64Array(GS), agg: 0,
    U: B.U0, w: new Float64Array(S).fill(1), p: new Float64Array(S).fill(1), Rres: new Float64Array(G).fill(1), Rcom: new Float64Array(G).fill(1),
    cpi: 1, hist, pie: B.cpiYoY0, rate: B.policy0.baseRate, mw: B.policy0.minWage, closed: new Float64Array(GS), opened: new Float64Array(GS),
    hires: 0, seps: 0, last: null,
  };
}

const cpiYoY = st => (st.cpi / st.hist[(st.week) % 52] - 1) * 100;

// One simulated week. `pol` is the policy in force this week, `seed` keys the shared random shocks.
export function step(B, st, pol, seed = 'seoul', stress = null) {
  const P = PARAM, G = B.gus.length, S = B.sectors.length, GS = G * S, wk = st.week, dt = 1 / 52, sepW = P.sepMonth * 12 * dt;
  const prev = { E: Float64Array.from(st.E), p: Float64Array.from(st.p), w: Float64Array.from(st.w), cpi: st.cpi, O: Float64Array.from(st.O), Rres: Float64Array.from(st.Rres), Rcom: Float64Array.from(st.Rcom), U: st.U, rate: st.rate };
  // Policy: base rate (fixed or Taylor rule) and minimum wage pass through
  const infl = cpiYoY(st);
  let empNow = 0, empBase = 0; for (let i = 0; i < GS; i++) { empNow += st.E[i]; empBase += B.E0[i]; }
  const gap = (empNow / empBase - 1) * 100;
  const targetRate = pol.autoRate ? clamp(2.5 + 1.5 * (infl - P.targetInfl) + 0.5 * gap, 0.5, 8) : pol.baseRate;
  st.rate += (targetRate - st.rate) * (pol.autoRate ? 0.08 : 1);
  if (pol.minWage !== st.mw) {
    const jump = pol.minWage / st.mw - 1;
    for (let s = 0; s < S; s++) st.w[s] *= 1 + (MW_BIND[B.sectors[s]] || 0.02) * jump;
    st.mw = pol.minWage;
  }
  const dr = st.rate - B.policy0.baseRate, vatF = (1 + pol.vat) / (1 + B.policy0.vat);
  // Household real income index: labour income plus transfers net of tax policy, deflated by CPI
  let wb = 0; for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) wb += st.E[g * S + s] * B.w0[s] * st.w[s];
  const pen = (pol.basicPension - B.policy0.basicPension) * 12 * B.seniors / B.incomeTotal0;
  const tax = 1 - (pol.incomeTaxScale - 1) * B.taxShare / (1 - B.taxShare);
  const yNom = (B.wageShare0 * wb / B.wageBill0 + (1 - B.wageShare0) * st.cpi + pen) * tax;
  const yReal = yNom / st.cpi, rateF = 1 - P.rateDemand * dr;
  st.agg = 0.95 * st.agg + P.aggSigma * gauss(seed, wk, 'agg');
  // Demand (real), labour demand and open posts
  let V = 0; const Ls = new Float64Array(GS), real = new Float64Array(GS);
  // Region wide demand shocks (national base only), shared by all sectors of a region
  const rg = B.trade ? (st.rg ||= new Float64Array(G)) : null;
  if (rg) for (let g = 0; g < G; g++) rg[g] = 0.95 * rg[g] + P.aggSigma * 1.5 * gauss(seed, wk, 'r', g);
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) {
    const i = g * S + s, h = B.hhShare[i], px = st.p[s] / st.cpi * (B.shopSector[s] ? vatF : 1);
    st.shock[i] = P.shockRho * st.shock[i] + P.shockSigma * gauss(seed, wk, g, s);
    let hh = h * Math.pow(yReal, P.demandElasticity) * rateF * Math.pow(px, -P.priceElasticity);
    if (stress) hh *= 1 - stress.consumption;
    const wf = pol.wfh && B.commuteIn && (s === B.foodS || s === B.tradeS) ? 1 - pol.wfh * 0.35 * (B.commuteIn[g] - B.commuteAvg) * 2 : 1;
    real[i] = Math.max(0.05, (hh + (1 - h) * (1 - 0.5 * P.rateDemand * dr)) * wf * (1 + st.shock[i] + st.agg + (rg ? rg[g] : 0)));
    // Temporary experiment only. Apply before trade so destination demand flows to producers.
    if (stress && s === stress.sector) real[i] *= 1 - stress.drop;
  }
  // Inter-regional trade (national base only): a tradable sector in region g sells to every region h by trade[g][h]
  if (B.trade) {
    const r0 = Float64Array.from(real);
    for (const s of B.tradeS) for (let g = 0; g < G; g++) { let v = 0; for (let h = 0; h < G; h++) v += B.trade[g * G + h] * r0[h * S + s]; real[g * S + s] = v; }
  }
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) {
    const i = g * S + s;
    st.D[i] = B.D0[i] * real[i] * st.p[s] * (B.shopSector[s] ? vatF : 1);
    Ls[i] = B.E0[i] * Math.pow(real[i], P.laborElasticity) * Math.pow(st.w[s] / st.cpi, -P.wageElasticity);
    const si = st.E[i] * sepW;
    st.V[i] = Math.max(0, si + (Ls[i] - st.E[i]) * 0.25); V += st.V[i];
  }
  // Matching: efficiency set so that hires equal separations in the bake week (steady state)
  const mu = Math.sqrt(empBase * sepW / B.U0), U = Math.max(1, st.U), M = Math.min(V, U * 0.6, mu * Math.sqrt(U * V));
  let hiresT = 0, outT = 0;
  for (let i = 0; i < GS; i++) {
    const hire = V > 0 ? M * st.V[i] / V : 0, lay = Math.max(0, st.E[i] - Ls[i] - st.E[i] * sepW) * P.layoff, out = st.E[i] * sepW + lay;
    st.E[i] = Math.max(0, st.E[i] + hire - out); hiresT += hire; outT += out;
  }
  st.U = Math.max(B.U0 * 0.3, st.U + outT - hiresT); st.hires = hiresT; st.seps = outT;
  // Wages: expectations plus sector tightness (Phillips curve); prices: expectations, utilisation and wage costs
  const uRate = st.U / (st.U + empNow), u0 = B.U0 / (B.U0 + empBase);
  for (let s = 0; s < S; s++) {
    let es = 0, ls = 0, rs = 0, r0 = 0; for (let g = 0; g < G; g++) { const i = g * S + s; es += st.E[i]; ls += Ls[i]; rs += real[i] * B.D0[i]; r0 += B.D0[i]; }
    const tight = (ls / Math.max(1, es) - 1) * 100 - (uRate - u0) * 100;
    const gw = st.pie + P.phillips * tight;
    st.w[s] *= 1 + gw / 100 * dt;
    const util = (rs / Math.max(1, r0)) / Math.max(0.05, es / Math.max(1, B.Es[s])) - 1;
    const gp = st.pie + P.priceAdj * util * 100 + B.ratio[s].labor * (gw - st.pie);
    st.p[s] *= 1 + gp / 100 * dt;
  }
  // Rents: error correction toward a target level (audit 2026-12-11). Income and rates move the rent LEVEL that the
  // market clears at, and contracts reprice toward it at the lease renewal speed. The earlier form put the income and
  // rate gaps into the growth rate, so a permanent rate cut raised rent growth forever (rents x2.2 in ten years).
  //   residential target: cpi x real income^rentIncome x exp(-rentRate% x dr); income elasticity of housing demand
  //   about 0.5 to 0.8 (Mayo 1981, Hanushek and Quigley 1980); repricing 0.5 per year (two year leases, Korean
  //   Housing Lease Protection Act). Commercial: district shop revenue^0.8, repricing 0.2 per year (renewal right up
  //   to 10 years with a 5% cap, Commercial Building Lease Protection Act).
  for (let g = 0; g < G; g++) {
    let rev = 0, rev0 = 0; for (let s = 0; s < S; s++) if (B.shopSector[s]) { rev += real[g * S + s] * B.D0[g * S + s]; rev0 += B.D0[g * S + s]; }
    const tRes = st.cpi * Math.pow(Math.max(0.05, yReal), P.rentIncome) * Math.exp(-P.rentRate / 100 * dr);
    let gr = st.pie + P.rentRepriceRes * Math.log(tRes / st.Rres[g]) * 100;
    if (pol.rentCapPct != null) gr = Math.min(gr, pol.rentCapPct);
    st.Rres[g] *= 1 + gr / 100 * dt;
    const tCom = st.cpi * Math.pow(Math.max(0.05, rev / Math.max(1, rev0)), 0.8) * Math.exp(-0.006 * dr);
    let gc = st.pie + P.rentRepriceCom * Math.log(tCom / st.Rcom[g]) * 100;
    if (pol.commRentCapPct != null) gc = Math.min(gc, pol.commRentCapPct);
    st.Rcom[g] *= 1 + gc / 100 * dt;
  }
  // Storefronts: operating margin against the bake margin drives closures and entries
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) {
    if (!B.shopSector[s]) continue;
    const i = g * S + s, O = st.O[i], O0 = B.O0[i]; if (O0 <= 0) continue;
    const R = B.ratio[s], perShop = st.D[i] / Math.max(1, O), base = B.D0[i] / O0;
    const fixed = base * (R.rent * st.Rcom[g] + R.labor * 0.5 * st.w[s]) - pol.smallBizSubsidy * 12;
    const margin = (perShop * (1 - R.varRatio) - fixed) / Math.max(1, perShop);
    const x = clamp(P.closureK * (margin - R.margin) / (Math.abs(R.margin) + 0.05), -3, 3);
    const gapF = clamp((O0 * 1.05 - O) / (O0 * 0.05), 0, 2);
    const cr = P.closureBySector[B.sectors[s]] ?? P.closureYear, er = P.closureBySector[B.sectors[s]] ?? P.entryYear;
    const c = O * cr * dt * Math.exp(-x), o = O0 * er * dt * Math.exp(x) * gapF;
    st.O[i] = Math.max(0, O - c + o); st.closed[i] += c; st.opened[i] += o;
  }
  // CPI and inflation expectations
  let cpi = 0; for (let s = 0; s < S; s++) cpi += B.cpiW[s] * st.p[s] * (B.shopSector[s] ? vatF : 1);
  cpi = cpi * (1 - B.cpiRentW) + B.cpiRentW * avg(st.Rres);
  st.hist[st.week % 52] = st.cpi; st.cpi = cpi; st.week++;
  st.pie += P.expectAdj * (cpiYoY(st) - st.pie) + 0.03 * (P.targetInfl - st.pie);
  st.last = prev;
  return st;
}
function avg(a) { let s = 0; for (const v of a) s += v; return s / a.length; }

// Indicators for display and for the news feed ------------------------------------------------------
export function indicators(B, st) {
  const G = B.gus.length, S = B.sectors.length;
  let emp = 0; for (const v of st.E) emp += v;
  const meanWage = B.sectors.reduce((a, _, s) => a + B.w0[s] * st.w[s] * sumG(st.E, s, G, S), 0) / Math.max(1, emp);
  let shops = 0, shops0 = 0; for (let i = 0; i < st.O.length; i++) if (B.shopSector[i % S]) { shops += st.O[i]; shops0 += B.O0[i]; }
  return {
    week: st.week, cpiYoY: cpiYoY(st), cpi: st.cpi, rate: st.rate, minWage: st.mw, unemployment: st.U / (st.U + emp) * 100, employment: emp,
    meanWageMonth: meanWage / 12, rentIdx: avg(st.Rres), commRentIdx: avg(st.Rcom), vacancy: Math.max(0, 1 - shops / shops0 * (1 - B.vac0)) * 100, shops,
  };
}
const sumG = (a, s, G, S) => { let t = 0; for (let g = 0; g < G; g++) t += a[g * S + s]; return t; };

export function guView(B, st, g) {
  const S = B.sectors.length, o = g * S;
  const jobs = B.sectors.map((id, s) => ({ id, name: B.short[s], jobs: st.E[o + s], wageMonth: B.w0[s] * st.w[s] / 12 * (B.guWage[g] || 1), vac: st.V[o + s] }));
  let rev = 0, rev0 = 0, sh = 0; for (let s = 0; s < S; s++) if (B.shopSector[s]) { rev += st.D[o + s]; rev0 += B.D0[o + s] * st.cpi; sh += st.O[o + s]; }
  const G0 = B.gu[g];
  return {
    code: B.gus[g], name: B.guNames[g], jobs, residents: G0.residents, households: G0.households,
    hhIncomeMonth: G0.hhIncomeMonth * avgW(st, B), hhSpendMonth: G0.hhSpendMonth * st.cpi, spendShares: G0.spendShares,
    oneRoomMonth: B.oneRoom0 * G0.rentRatio * st.Rres[g], shopRentMonth: B.shopRent0 * G0.shopRentRatio * st.Rcom[g],
    shopRevIdx: rev / Math.max(1, rev0), shops: sh, meanWageMonth: G0.meanWageMonth * avgW(st, B),
  };
}
function avgW(st, B) { let t = 0, n = 0; for (let s = 0; s < B.sectors.length; s++) { t += st.w[s] * B.Es[s]; n += B.Es[s]; } return t / n; }

// Events between two consecutive weeks (st.last holds the previous week). Text: one plain Korean sentence.
export function weekEvents(B, st, t) {
  const L = st.last; if (!L) return [];
  const out = [], G = B.gus.length, S = B.sectors.length, wk = st.week, pct = (a, b) => (a / b - 1) * 100;
  const push = (type, g, s, value, text) => out.push({ id: `w${wk}-${type}-${g}-${s}`, week: wk, t, type, gu: g >= 0 ? B.gus[g] : null, guName: g >= 0 ? B.guNames[g] : (B.area || '서울'), sector: s >= 0 ? B.short[s] : null, value: Math.round(value * 10) / 10, text });
  if (Math.abs(st.rate - L.rate) >= 0.12) push('rate', -1, -1, st.rate - L.rate, `기준금리가 연 ${st.rate.toFixed(2)}%로 ${st.rate > L.rate ? '올랐습니다' : '내렸습니다'}.`);
  const yo = cpiYoY(st);
  if (wk % 4 === 0) push('price', -1, -1, yo, `${B.area || '서울'} 소비자물가가 1년 전보다 ${yo.toFixed(1)}% ${yo >= 0 ? '올랐습니다' : '내렸습니다'}.`);
  for (let s = 0; s < S; s++) {
    const d = pct(st.p[s], L.p[s]) * 4.33;
    if (B.shopSector[s] && Math.abs(d) > 0.6) push('price', -1, s, d, `${B.short[s]} 물가가 한 달 기준 ${Math.abs(d).toFixed(1)}% ${d > 0 ? '뛰었습니다' : '내렸습니다'}.`);
    const dw = pct(st.w[s], L.w[s]) * 52;
    if (Math.abs(dw) > 8) push('wage', -1, s, dw, `${B.short[s]} 임금이 연율 ${Math.abs(dw).toFixed(0)}% 속도로 ${dw > 0 ? '오르고 있습니다' : '내리고 있습니다'}.`);
  }
  let best = null;
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) {
    const i = g * S + s, dE = st.E[i] - L.E[i];
    if (Math.abs(dE) > 300 && Math.abs(dE) / Math.max(1, L.E[i]) > 0.004 && (!best || Math.abs(dE) > Math.abs(best[2]))) best = [g, s, dE];
    if (B.shopSector[s] && !B.noShopEvents) {
      if (st.O[i] < L.O[i] - 2.5) push('shop-close', g, s, L.O[i] - st.O[i], `${B.guNames[g]} ${B.short[s]} 가게 ${Math.round(L.O[i] - st.O[i])}곳이 이번 주 문을 닫았습니다.`);
      else if (st.O[i] > L.O[i] + 2.5) push('shop-open', g, s, st.O[i] - L.O[i], `${B.guNames[g]}에 ${B.short[s]} 가게 ${Math.round(st.O[i] - L.O[i])}곳이 새로 문을 열었습니다.`);
    }
  }
  if (best) push('jobs', best[0], best[1], best[2], `${B.guNames[best[0]]} ${B.short[best[1]]} 일자리가 이번 주 ${Math.round(Math.abs(best[2])).toLocaleString('ko-KR')}개 ${best[2] > 0 ? '늘었습니다' : '줄었습니다'}.`);
  for (let g = 0; g < G; g++) { const d = pct(st.Rres[g], L.Rres[g]) * 52; if (d > 7) push('rent', g, -1, d, `${B.guNames[g]} 월세가 연율 ${d.toFixed(0)}% 속도로 오르고 있습니다.`); }
  return out;
}

// Policy timeline: [{ week, patch }] sorted by week. Returns the policy in force at `week`.
// 이미 고시된 법정 변경(날짜, 바꿀 값). 구운 날(B.bakedAt) 뒤 그 날짜가 든 다음 주부터 적용하고, 플레이어(정부)가 바꾼 값이 이긴다.
//   2027 최저임금 시간급 10,700원 (고용노동부 고시 2026-08-05, 2027-01-01 시행)
export const LAW = Object.freeze([{ date: '2027-01-01', patch: { minWage: 10700 } }]);
export const lawWeek = (B, date) => Math.ceil((Date.parse(date + 'T00:00:00+09:00') - Date.parse((B.bakedAt || '2026-11-30') + 'T00:00:00+09:00')) / WEEK_MS);
export function policyAt(B, timeline, week) {
  let p = { ...DEFAULT_POLICY, ...B.policy0 };
  for (const e of LAW) if (lawWeek(B, e.date) <= week) p = { ...p, ...e.patch };
  for (const e of timeline || []) if (e.week <= week) p = { ...p, ...e.patch };
  return p;
}

// Run from the bake week to `week`, collecting events of the last `keep` weeks.
// Optionally collect indicators in the same pass, without retaining each state.
export function runTo(B, week, timeline = [], keep = 8, seed = 'seoul', t0 = 0, historyWeeks = 0) {
  const st = initState(B), ev = [], hist = historyWeeks > 0 ? [] : null;
  for (let k = 0; k < week; k++) {
    step(B, st, policyAt(B, timeline, k), seed);
    if (k >= week - keep) ev.push(...weekEvents(B, st, t0 + st.week * WEEK_MS));
    if (hist && k >= week - historyWeeks) hist.push(indicators(B, st));
  }
  if (!hist) return { st, events: ev };
  if (!hist.length) hist.push(indicators(B, st));
  return { st, events: ev, hist };
}

// What if: run `weeks` ahead from a state copy under a policy patch, return indicator paths
export function project(B, st0, timeline, patch, weeks = 52, seed = 'seoul') {
  const cp = s => ({ ...s, E: Float64Array.from(s.E), D: Float64Array.from(s.D), O: Float64Array.from(s.O), V: Float64Array.from(s.V), shock: Float64Array.from(s.shock), w: Float64Array.from(s.w), p: Float64Array.from(s.p), Rres: Float64Array.from(s.Rres), Rcom: Float64Array.from(s.Rcom), hist: Float64Array.from(s.hist), rg: s.rg && Float64Array.from(s.rg), closed: Float64Array.from(s.closed), opened: Float64Array.from(s.opened) });
  const a = cp(st0), b = cp(st0), base = [], alt = [], w0 = st0.week;
  for (let k = 0; k < weeks; k++) {
    const pol = policyAt(B, timeline, w0 + k);
    step(B, a, pol, seed); step(B, b, { ...pol, ...patch }, seed);
    if ((k + 1) % 4 === 0) { base.push(indicators(B, a)); alt.push(indicators(B, b)); }
  }
  return { base, alt };
}

// Storefronts: sector of a real shop row [x, z, angle, cat, name] from its signboard name and category.
// cat: 0 food, 1 retail, 2 medical, 3 education, 4 service, 5 other, 6 large building
export const SECTOR_IDS = ['UTIL', 'MFG', 'CON', 'TRADE', 'TRANS', 'FOOD', 'ICT', 'FIN', 'RE', 'PRO', 'BIZ', 'PUB', 'EDU', 'HEALTH', 'ARTS', 'PERS'];
const SX = Object.fromEntries(SECTOR_IDS.map((k, i) => [k, i]));
const RX = [
  [/공인중개|부동산|중개사/, 'RE'],
  [/은행|증권|보험|캐피탈|저축|금고|신협|카드|자산운용|투자/, 'FIN'],
  [/세무|회계|법무|변호사|특허|노무|건축사|설계|감정평가|컨설팅|광고|디자인/, 'PRO'],
  [/노래|코인|PC방|피씨방|오락|게임|볼링|당구|골프|헬스|필라테스|요가|짐$|GYM|gym|피트니스|스포츠|탁구|수영|클라이밍|만화|방탈출|스크린/, 'ARTS'],
  [/모텔|호텔|게스트하우스|스테이|펜션|레지던스|여관|여인숙/, 'FOOD'],
  [/인테리어|건설|설비|공사|타일|도배|창호|샤시|전기|조경/, 'CON'],
  [/의원|병원|치과|한의원|약국|의료|요양|검진|보건|클리닉/, 'HEALTH'],
  [/학원|교습|아카데미|공부방|과외|어학|코딩|태권도|미술|피아노|음악|발레|어린이집|유치원|독서실|스터디/, 'EDU'],
  [/세탁|수선|수리|미용|헤어|네일|속눈썹|에스테틱|피부|마사지|사진|이용원|뷰티|왁싱|타투|반려|애견|펫|목욕|사우나/, 'PERS'],
  [/택배|퀵|운송|물류|렌트|주차|택시|여행사/, 'TRANS'],
  [/소개소|청소|용역|경비|파견|인력|복사|인쇄|렌탈/, 'BIZ'],
  [/소프트|정보|시스템|미디어|출판|방송|엔터|통신/, 'ICT'],
];
const CAT_DEFAULT = ['FOOD', 'TRADE', 'HEALTH', 'EDU', 'PERS', 'BIZ', 'TRADE'];
export function shopSector(name, cat) {
  const n = String(name || '');
  if (cat === 0 && !/모텔|호텔|스테이|게스트하우스/.test(n)) return SX.FOOD;
  for (const [re, k] of RX) if (re.test(n)) return SX[k];
  return SX[CAT_DEFAULT[cat] || 'BIZ'];
}
// Relative pull of one shop inside its block: lognormal by name, chains and large buildings draw more
const CHAIN = /스타벅스|이디야|투썸|메가|컴포즈|빽다방|파리바게뜨|뚜레쥬르|맥도날드|버거킹|롯데리아|맘스터치|KFC|BBQ|bhc|교촌|GS25|CU|세븐일레븐|이마트|홈플러스|롯데마트|다이소|올리브영|하나로/;
export function shopPull(name, cat, sigma = 0.6) {
  const g = gauss('pull', name);
  return Math.exp(sigma * g - sigma * sigma / 2) * (CHAIN.test(String(name)) ? 2.2 : 1) * (cat === 6 ? 12 : 1);
}
