// SeoulSim national population dynamics: the same yearly life course rules as demography.mjs, for all of Korea at
// province level (17 si-do). Node only, never bundled into the game.
//
//   population    every agent stands for `scale` residents; ages from the end 2024 registration (10 year shares) and
//                 each province's broad age shares; couples, children and parents from assumed prevalence tables
//   deaths        2024 national life table fit (demography.mjs) times the province's age standardized death ratio
//   births        married women by age band and parity; first year calibrated to each province's 2024 TFR
//   marriages     women's hazard by age band calibrated to the 2024 national count; partner from the same province
//                 or, with probability 0.15, another one
//   divorces, leaving home, late life co-residence as in demography.mjs
//   migration     household moves between provinces: out rates from Q4 2024 movers, destinations from a doubly
//                 constrained gravity model whose distance decay is fitted to the measured Seoul to Gyeonggi share
//
// Rates fitted in the first year are frozen. Validation: province deaths and births in the first year (not fitted),
// Seoul to Gyeonggi share, and the official 2022 based provincial projection under matching assumptions.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, rngFor } from './engine.mjs';
import { fitLifeTable, lifeStats, loadDemographyTargets } from './demography.mjs';

export const KOREA_VERSION = '1.0.0';
const MS = { NEVER: 0, MARRIED: 1, DIVORCED: 2, WIDOWED: 3 };
const r4 = v => Math.round(v * 1e4) / 1e4;
const bandOf = (table, a) => { for (const t of table) if (a >= t[0] && a <= t[1]) return t[2]; return table[table.length - 1][2]; };
function pickW(w, u) { let s = 0; for (const v of w) s += v; let x = u * s; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; }
const cdfOf = w => { const c = new Float64Array(w.length); let s = 0; w.forEach((v, i) => { c[i] = s += v; }); return c; };
const pickC = (c, u) => { let lo = 0, hi = c.length - 1; const x = u * c[c.length - 1]; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m + 1; else hi = m; } return lo; };
const gauss = r => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };

export const AGE10 = [[0, 0], [1, 9], [10, 19], [20, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 79], [80, 110]];
const age10 = a => a === 0 ? 0 : a >= 80 ? 9 : Math.floor(a / 10) + 1;
export function loadKoreaTargets() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/korea-targets.json'), 'utf8')); }

// Single year national age shape (0..100) from 10 year shares: piecewise linear density through decade midpoints,
// 70+ from survivorship times exp(-g (x - 70)) with g fitted to the measured 65+ share; each decade rescaled exactly.
export function nationalAgeShape(kt, life) {
  const s = kt.ageStructure.national10y.map(v => v / 100), dens = new Float64Array(101);
  const mid = s.slice(0, 7).map(v => v / 10);
  for (let a = 0; a < 70; a++) { const t = (a - 4.5) / 10, i = Math.max(0, Math.min(5, Math.floor(t))), f = Math.max(0, Math.min(1, t - i)); dens[a] = a < 5 ? mid[0] : mid[i] + (mid[i + 1] - mid[i]) * f; }
  for (let d = 0; d < 7; d++) { let t = 0; for (let a = d * 10; a < d * 10 + 10; a++) t += dens[a]; for (let a = d * 10; a < d * 10 + 10; a++) dens[a] *= s[d] / t; }
  const l = life.map(f => lifeStats(f.q).l), lm = x => (l[0][x] + l[1][x]) / 2;
  const old = g => { const w = []; for (let x = 70; x <= 100; x++) w.push(lm(x) * Math.exp(-g * (x - 70))); const t = w.reduce((a, b) => a + b, 0); return w.map(v => v / t * s[7]); };
  // g: the 70+ mass splits into 70-79 and 80+ so that the measured band death rates give the measured crude rate
  const R = kt.deaths2024.nationalAgeRatePer100k.rate, want = kt.deaths2024.national.crudePer100k;
  let base = 0; AGE10.forEach(([a0, a1], k) => { if (a0 < 70) for (let a = a0; a <= a1; a++) base += dens[a] * R[k]; });
  const crude = g => { const o = old(g); let c = base; o.forEach((v, k) => { c += v * (k < 10 ? R[8] : R[9]); }); return c; };
  let lo = -0.3, hi = 0.5;
  for (let it = 0; it < 50; it++) { const g = (lo + hi) / 2; if (crude(g) > want) lo = g; else hi = g; }
  old((lo + hi) / 2).forEach((v, k) => { dens[70 + k] = v; });
  return dens;
}
// Province shape: national shape rescaled inside 0-14, 15-64, 65+ to the province's shares (2022 shares shifted by
// the national change from 2022 to the 2024 shape).
export function provinceAgeShape(nat, kt, p, beta = 0) {
  const b = kt.ageStructure.broad2022, grp = a => a < 15 ? 0 : a < 65 ? 1 : 2, nNow = [0, 0, 0];
  for (let a = 0; a <= 100; a++) nNow[grp(a)] += nat[a];
  const pr = b.provinces[p].map((v, k) => v / 100 * nNow[k] / (b.national[k] / 100)), t = pr.reduce((a, c) => a + c, 0);
  const want = pr.map(v => v / t);
  return tiltShape(nat.map((v, a) => v * want[grp(a)] / nNow[grp(a)]), beta);
}
// Inside 15-64 and 65+ an exponential tilt exp(beta (a - 40) / 10) moves people older or younger while every broad share
// stays fixed; beta is fitted to the province's measured mean age.
export function tiltShape(d, beta) {
  const out = Float64Array.from(d);
  for (const [a0, a1] of [[15, 64], [65, 100]]) {
    let s0 = 0, s1 = 0; for (let a = a0; a <= a1; a++) { s0 += d[a]; out[a] = d[a] * Math.exp(beta * (a - 40) / 10); s1 += out[a]; }
    for (let a = a0; a <= a1; a++) out[a] *= s0 / s1;
  }
  return out;
}
const meanOf = d => { let s = 0, w = 0; d.forEach((v, a) => { s += v * (a + 0.5); w += v; }); return s / w; };
// beta per province so the mean age equals the measured one (shifted to end 2024); joint groups share one beta
export function fitAgeTilts(nat, kt, popP) {
  const m = kt.ageStructure.meanAge, PN = kt.provinces.length, beta = new Float64Array(PN), shift = m.national2024 - m.national;
  const groups = []; const inJoint = new Set(); for (const g of m.jointGroups || []) { groups.push(g); g.forEach(i => inJoint.add(i)); }
  for (let p = 0; p < PN; p++) if (!inJoint.has(p)) groups.push([p]);
  for (const g of groups) {
    const want = m.byProvince[g[0]] + shift, mean = b => { let s = 0, w = 0; for (const p of g) { const d = provinceAgeShape(nat, kt, p, b); s += meanOf(d) * popP[p]; w += popP[p]; } return s / w; };
    let lo = -1.5, hi = 1.5; for (let it = 0; it < 40; it++) { const b = (lo + hi) / 2; if (mean(b) < want) lo = b; else hi = b; }
    for (const p of g) beta[p] = (lo + hi) / 2;
  }
  return beta;
}

function makeState(cap) {
  const S = { cap, n: 0, free: [], nextHh: 0, nextId: 0 };
  for (const [k, T] of Object.entries({ alive: Uint8Array, age: Uint8Array, sex: Uint8Array, ms: Uint8Array, spouse: Int32Array, mom: Int32Array, dad: Int32Array, hh: Int32Array, prov: Uint8Array, parity: Uint8Array, mYear: Int16Array, id: Uint32Array })) S[k] = new T(cap);
  S.spouse.fill(-1); S.mom.fill(-1); S.dad.fill(-1); S.hh.fill(-1);
  return S;
}
function grow(S) {
  const cap = S.cap * 2;
  for (const k of ['alive', 'age', 'sex', 'ms', 'spouse', 'mom', 'dad', 'hh', 'prov', 'parity', 'mYear', 'id']) { const a = new S[k].constructor(cap); a.set(S[k]); if (['spouse', 'mom', 'dad', 'hh'].includes(k)) a.fill(-1, S.cap); S[k] = a; }
  S.cap = cap;
}
function newPerson(S) {
  const i = S.free.length ? S.free.pop() : S.n++; if (i >= S.cap) grow(S);
  S.alive[i] = 1; S.spouse[i] = S.mom[i] = S.dad[i] = -1; S.ms[i] = 0; S.parity[i] = 0; S.mYear[i] = 0; S.id[i] = S.nextId++;
  return i;
}
function remove(S, i) { S.alive[i] = 0; S.free.push(i); const sp = S.spouse[i]; if (sp >= 0 && S.alive[sp]) S.spouse[sp] = -1; S.spouse[i] = -1; }

// Gravity OD between provinces: flows_ij = a_i b_j O_i D_j exp(-d_ij / decay), balanced (Furness) to origin outflows O and
// destination inflows D; returns row stochastic probabilities.
export function gravityOD(O, D, dist, decay) {
  const n = O.length, f = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : Math.exp(-dist[i][j] / decay)));
  const a = new Float64Array(n).fill(1), b = new Float64Array(n).fill(1);
  for (let it = 0; it < 60; it++) {
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += b[j] * D[j] * f[i][j]; a[i] = 1 / s; }
    for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < n; i++) s += a[i] * O[i] * f[i][j]; b[j] = 1 / s; }
  }
  return f.map((row, i) => { const v = row.map((x, j) => a[i] * O[i] * b[j] * D[j] * x), t = v.reduce((p, q) => p + q, 0); return v.map(x => x / t); });
}
const km = (p, q) => { const R = 6371, la = (q[0] - p[0]) * Math.PI / 180, lo = (q[1] - p[1]) * Math.PI / 180, m = (p[0] + q[0]) / 2 * Math.PI / 180; return R * Math.hypot(la, lo * Math.cos(m)); };

// Simulation -------------------------------------------------------------------------------------------------
// opt: { seed, agents (default 400000), years, scenario: { official: true, international: net arrivals a year, fertility: (p, year) => multiplier } }
export function runKorea(opt = {}, kt = loadKoreaTargets(), tg = loadDemographyTargets()) {
  const t0 = Date.now(), seed = opt.seed ?? 1, years = opt.years ?? 28, sc = opt.scenario || {}, PN = kt.provinces.length, base = 2025;
  const life = [fitLifeTable(tg.mortality, 0), fitLifeTable(tg.mortality, 1)];
  const dz = kt.deaths2024, mult = dz.ageStdPer100k.map(v => v / dz.national.ageStdPer100k);
  const popP = dz.deaths.map((d, p) => d / dz.crudePer100k[p] * 1e5);            // mid 2024 population (derived)
  const total = popP.reduce((a, b) => a + b, 0), N0 = opt.agents ?? 400000, scale = total / N0;
  const nat = nationalAgeShape(kt, life);
  // band multipliers: the fitted life table reproduces e0, e60 and S80 but not the shape of young adult deaths, so each
  // 10 year band is scaled to the measured 2024 national death rate under the starting age shape (first year fit)
  const bm = AGE10.map(([a0, a1], k) => { let s = 0, q = 0; for (let a = a0; a <= Math.min(100, a1); a++) { s += nat[a]; q += nat[a] * (life[0].q[a] + life[1].q[a]) / 2; } return kt.deaths2024.nationalAgeRatePer100k.rate[k] / 1e5 / (q / s); });
  const beta = fitAgeTilts(nat, kt, popP), shapes = Array.from({ length: PN }, (_, p) => cdfOf(provinceAgeShape(nat, kt, p, beta[p])));
  const lS = life.map(f => lifeStats(f.q).l), maleShare = a => 0.512 * lS[0][a] / (0.512 * lS[0][a] + 0.488 * lS[1][a]);
  const S = makeState(Math.ceil(N0 * 1.3)), hk = kt.households, r0 = rngFor(seed, 60);
  // persons
  const byProv = Array.from({ length: PN }, () => []);
  for (let p = 0; p < PN; p++) {
    const n = Math.round(popP[p] / scale);
    for (let k = 0; k < n; k++) { const i = newPerson(S), a = pickC(shapes[p], r0()); S.age[i] = a; S.sex[i] = r0() < maleShare(a) ? 0 : 1; S.prov[i] = p; byProv[p].push(i); }
  }
  // couples: women married with the age prevalence, husbands drawn near age + 2 from unmarried men of the province
  for (let p = 0; p < PN; p++) {
    const men = new Map(); for (const i of byProv[p]) if (S.sex[i] === 0 && S.age[i] >= 19) (men.get(S.age[i]) || men.set(S.age[i], []).get(S.age[i])).push(i);
    for (const w of byProv[p]) {
      if (S.sex[w] !== 1 || S.age[w] < 19 || r0() >= bandOf(hk.marriedByAge, S.age[w])) continue;
      const want = Math.round(S.age[w] + 2 + 3 * gauss(r0)); let h = -1;
      for (let d = 0; d <= 6 && h < 0; d++) for (const s of d ? [d, -d] : [0]) { const L = men.get(want + s); if (L && L.length) { h = L.splice(Math.floor(r0() * L.length), 1)[0]; break; } }
      if (h < 0) continue;
      S.ms[w] = S.ms[h] = MS.MARRIED; S.spouse[w] = h; S.spouse[h] = w; S.mYear[w] = S.mYear[h] = base - Math.max(0, Math.min(S.age[w], S.age[h]) - 31 + Math.floor(r0() * 5));
      const hh = S.nextHh++; S.hh[w] = S.hh[h] = hh;
    }
    for (const i of byProv[p]) if (S.ms[i] === MS.NEVER && S.age[i] >= 40) { const u = r0(); if (u < Math.min(0.85, (S.age[i] - 35) / 40)) S.ms[i] = S.age[i] >= 65 && u < 0.5 ? MS.WIDOWED : MS.DIVORCED; }
    // children and never married adults: mother 20 to 45 years older (closest to the province's mean age at birth)
    const moms = new Map(); for (const i of byProv[p]) if (S.sex[i] === 1 && S.age[i] >= 20) (moms.get(S.age[i]) || moms.set(S.age[i], []).get(S.age[i])).push(i);
    const mAge = Math.round(kt.births2024.motherMeanAge[p] - 1.5);
    for (const c of byProv[p]) {
      if (S.ms[c] !== MS.NEVER) continue;
      const adult = S.age[c] >= 20; if (adult && r0() >= hk.livingWithParents * Math.max(0, 1 - (S.age[c] - 20) / 25)) continue;
      let m = -1; for (let d = 0; d <= 8 && m < 0; d++) for (const s of d ? [d, -d] : [0]) { const L = moms.get(S.age[c] + mAge + s); if (L && L.length) { const cand = L[Math.floor(r0() * L.length)]; if (S.parity[cand] < 3 || r0() < 0.1) { m = cand; break; } } }
      if (m < 0) continue;
      S.mom[c] = m; S.dad[c] = S.spouse[m]; S.parity[m]++;
      if (S.hh[m] < 0) S.hh[m] = S.nextHh++; S.hh[c] = S.hh[m];
    }
    for (const i of byProv[p]) {
      if (S.hh[i] >= 0) continue;
      if (S.age[i] < 18) { S.hh[i] = S.nextHh++; continue; }           // rare: minors without a matched mother
      S.hh[i] = S.nextHh++;
    }
    // older people alone sometimes live with a married child (elderWithChild)
    const kids = new Map(); for (const i of byProv[p]) if (S.mom[i] >= 0 && S.age[i] >= 30 && S.ms[i] === MS.MARRIED) (kids.get(S.mom[i]) || kids.set(S.mom[i], []).get(S.mom[i])).push(i);
    for (const i of byProv[p]) if (S.age[i] >= 70 && S.ms[i] !== MS.MARRIED && kids.get(i) && r0() < hk.elderWithChild) S.hh[i] = S.hh[kids.get(i)[0]];
  }
  // births of the first year are drawn from women; parity of mothers without linked children stays as drawn above

  const fe = tg.fertility, ma = tg.marriage, lh = tg.leavingHome, mz = kt.migration2024, bz = kt.births2024;
  const asfrN = bz.nationalAsfr, asfrSum = asfrN.reduce((a, b) => a + b, 0) * 5 / 1000;
  const fBand = a => (a < 15 || a > 49) ? -1 : Math.floor((a - 15) / 5);
  const brideBand = a => { for (let k = 0; k < ma.brideBands.length; k++) if (a >= ma.brideBands[k][0] && a <= ma.brideBands[k][1]) return k; return -1; };
  const dist = kt.centroids.latlon.map(p => kt.centroids.latlon.map(q => km(p, q)));
  const annual = mz.annualMovers / (mz.q4In.reduce((a, b) => a + b, 0) * 4), sh = mz.betweenProvinceShare;
  const O = mz.q4Out.map(v => v * 4 * annual * sh), Dn = mz.q4In.map(v => v * 4 * annual * sh);
  // distance decay fitted to the measured Seoul to Gyeonggi share of Seoul's between province movers
  let lo = 10, hi = 2000; for (let it = 0; it < 40; it++) { const d = Math.sqrt(lo * hi), s = gravityOD(O, Dn, dist, d)[0][8]; if (s > mz.seoulToGyeonggiShare) lo = d; else hi = d; }
  const decay = Math.sqrt(lo * hi), OD = gravityOD(O, Dn, dist, decay), odC = OD.map(cdfOf);
  // destination tilt by head age (estimated, see korea-targets migration2024.ageDestinationTilt)
  const tl = mz.ageDestinationTilt, odA = tl.tilt.map(t => OD.map(row => cdfOf(row.map((v, j) => v * t[j]))));
  const ageGrp = a => a < 30 ? 0 : a < 40 ? 1 : 2;
  const ageMove = a => bandOf([[0, 9, 13.8], [10, 19, 9.1], [20, 29, 20.7], [30, 39, 20.4], [40, 49, 11.2], [50, 59, 8.9], [60, 120, 6.5]], a);
  const R = { fertM: null, fertU: null, marry: null, divK: 0, outK: new Float64Array(PN) };
  const out = { years: [], provinces: kt.provinces, scale: r4(scale), seed, agents: S.n, decayKm: r4(decay), od: OD.map(r => r.map(r4)) };
  const living = () => { const l = []; for (let i = 0; i < S.n; i++) if (S.alive[i]) l.push(i); return l; };
  const tfr0 = bz.tfr, tfr52 = kt.projection2022.tfr2052;
  const fertMul = (p, y) => sc.official ? 1 + (tfr52[p] / tfr0[p] - 1) * Math.min(1, Math.max(0, (y - 2024) / 28)) : sc.fertility ? sc.fertility(p, y) : 1;
  const mortMul = (y) => sc.official ? Math.pow(1 - kt.officialScenario.mortalityImprovement, y - 2024) : 1;

  for (let yi = 0; yi < years; yi++) {
    const year = base + yi, cal = yi === 0, rs = k => rngFor(seed, 61, k, year);
    const ev = { births: new Float64Array(PN), deaths: new Float64Array(PN), marriages: 0, divorces: 0, inP: new Float64Array(PN), outP: new Float64Array(PN), wAge: Array.from({ length: PN }, () => new Float64Array(7)), bAge: Array.from({ length: PN }, () => new Float64Array(7)) };
    // 1. deaths
    let r = rs(1); const mm = mortMul(year);
    for (const i of living()) {
      const a = Math.min(110, S.age[i]), q = Math.min(1, life[S.sex[i]].q[a] * bm[age10(a)] * mult[S.prov[i]] * mm);
      if (r() < q) { const sp = S.spouse[i]; if (sp >= 0) S.ms[sp] = MS.WIDOWED; ev.deaths[S.prov[i]]++; remove(S, i); }
    }
    // 2. births (first year: per province, married and unmarried rates that give the province TFR with the national shape)
    r = rs(2);
    if (cal) {
      R.fertM = []; R.fertU = [];
      const wm = Array.from({ length: PN }, () => new Float64Array(7)), wu = wm.map(() => new Float64Array(7)), wa = wm.map(() => new Float64Array(7)), pw = wm.map(() => new Float64Array(7));
      for (const i of living()) { if (S.sex[i] !== 1) continue; const b = fBand(S.age[i]); if (b < 0) continue; const p = S.prov[i]; wa[p][b]++; if (S.ms[i] === MS.MARRIED) { wm[p][b]++; pw[p][b] += fe.parityWeights[Math.min(3, S.parity[i])]; } else wu[p][b]++; }
      for (let p = 0; p < PN; p++) { const f = asfrN.map(v => v / 1000 * tfr0[p] / asfrSum); R.fertM.push(f.map((v, b) => pw[p][b] ? v * (1 - fe.nonMaritalShare) * wa[p][b] / pw[p][b] : 0)); R.fertU.push(f.map((v, b) => wu[p][b] ? v * fe.nonMaritalShare * wa[p][b] / wu[p][b] : 0)); }
    }
    for (const m of living()) {
      if (S.sex[m] !== 1) continue; const b = fBand(S.age[m]); if (b < 0) continue; const p = S.prov[m]; ev.wAge[p][b]++;
      const pr = (S.ms[m] === MS.MARRIED ? R.fertM[p][b] * fe.parityWeights[Math.min(3, S.parity[m])] : R.fertU[p][b]) * (cal ? 1 : fertMul(p, year));
      if (r() >= pr) continue;
      const c = newPerson(S); S.age[c] = 0; S.sex[c] = r() < fe.sexRatioAtBirth / (100 + fe.sexRatioAtBirth) ? 0 : 1; S.mom[c] = m; S.dad[c] = S.spouse[m]; S.hh[c] = S.hh[m]; S.prov[c] = p; S.parity[m]++;
      ev.births[p]++; ev.bAge[p][b]++;
    }
    // 3. marriages (national hazards by bride age band)
    r = rs(3);
    const elig = i => S.alive[i] && S.ms[i] !== MS.MARRIED && S.age[i] >= 19;
    if (cal) { const nb = new Float64Array(ma.brideBands.length); for (const i of living()) if (S.sex[i] === 1 && elig(i)) { const k = brideBand(S.age[i]); if (k >= 0) nb[k]++; } R.marry = ma.brideShare.map((s, k) => nb[k] ? Math.min(0.6, kt.marriage.marriages / scale * s / nb[k]) : 0); }
    const pool = new Map(); for (const i of living()) if (S.sex[i] === 0 && elig(i)) { const k = S.prov[i] * 128 + S.age[i]; (pool.get(k) || pool.set(k, []).get(k)).push(i); }
    const hhMem = new Map(); for (const i of living()) (hhMem.get(S.hh[i]) || hhMem.set(S.hh[i], []).get(S.hh[i])).push(i);
    for (const w of living()) {
      if (S.sex[w] !== 1 || !elig(w)) continue; const k = brideBand(S.age[w]); if (k < 0 || r() >= R.marry[k]) continue;
      const want = Math.max(19, Math.min(99, Math.round(S.age[w] + ma.ageGapMean + ma.ageGapSd * gauss(r))));
      const ps = r() < kt.marriage.crossProvince ? [pickC(odC[S.prov[w]], r()), S.prov[w]] : [S.prov[w]]; let h = -1;
      for (const pp of ps) { for (let d = 0; d <= 4 && h < 0; d++) for (const s of d ? [d, -d] : [0]) { const L = pool.get(pp * 128 + want + s); if (L && L.length) { const q = Math.floor(r() * L.length); h = L[q]; L[q] = L[L.length - 1]; L.pop(); break; } } if (h >= 0) break; }
      if (h < 0) continue;
      S.ms[w] = S.ms[h] = MS.MARRIED; S.spouse[w] = h; S.spouse[h] = w; S.mYear[w] = S.mYear[h] = year;
      const nh = S.nextHh++, mem = [w, h];
      for (const i of hhMem.get(S.hh[w]) || []) if (S.mom[i] === w && S.age[i] < 19) mem.push(i);
      const dest = S.prov[w];                                       // the couple settles in the bride's province
      for (const i of mem) { if (S.prov[i] !== dest) { ev.outP[S.prov[i]]++; ev.inP[dest]++; } S.hh[i] = nh; S.prov[i] = dest; }
      ev.marriages++;
    }
    // 4. divorces
    r = rs(4);
    const couples = []; for (const i of living()) if (S.ms[i] === MS.MARRIED && S.sex[i] === 1 && S.spouse[i] >= 0) couples.push(i);
    const durW = w => bandOf(ma.divorceByDuration, year - S.mYear[w]);
    if (cal) { let s = 0; for (const w of couples) s += durW(w); R.divK = kt.marriage.divorces / scale / Math.max(1, s); }
    for (const w of couples) if (r() < R.divK * durW(w)) { const h = S.spouse[w]; S.ms[w] = S.ms[h] = MS.DIVORCED; S.spouse[w] = S.spouse[h] = -1; S.hh[h] = S.nextHh++; ev.divorces++; }
    // 5. leaving home and late life co-residence
    r = rs(5);
    for (const i of living()) {
      if (S.ms[i] !== MS.NEVER || S.age[i] < 19) continue;
      const wp = (S.mom[i] >= 0 && S.alive[S.mom[i]] && S.hh[S.mom[i]] === S.hh[i]) || (S.dad[i] >= 0 && S.alive[S.dad[i]] && S.hh[S.dad[i]] === S.hh[i]);
      if (wp && r() < bandOf(lh.ages, S.age[i])) S.hh[i] = S.nextHh++;
    }
    { const size = new Map(); for (const i of living()) size.set(S.hh[i], (size.get(S.hh[i]) || 0) + 1);
      const kids = new Map(); for (const i of living()) for (const q of [S.mom[i], S.dad[i]]) if (q >= 0 && S.age[i] >= 30) (kids.get(q) || kids.set(q, []).get(q)).push(i);
      for (const i of living()) { if (S.age[i] < lh.coresidenceAge || size.get(S.hh[i]) !== 1 || r() >= lh.coresidence) continue; const ks = (kids.get(i) || []).filter(k => S.alive[k]); if (!ks.length) continue; const k = ks[Math.floor(r() * ks.length)]; if (S.prov[k] !== S.prov[i]) { ev.outP[S.prov[i]]++; ev.inP[S.prov[k]]++; } S.hh[i] = S.hh[k]; S.prov[i] = S.prov[k]; } }
    // 6. migration between provinces (household level, head age profile)
    r = rs(6);
    const members = new Map(); for (const i of living()) (members.get(S.hh[i]) || members.set(S.hh[i], []).get(S.hh[i])).push(i);
    const hhs = [...members.keys()].sort((a, b) => a - b), headAge = m => { let b = -1; for (const i of m) if (S.age[i] >= 19 && (b < 0 || S.age[i] > S.age[b])) b = i; return b < 0 ? S.age[m[0]] : S.age[b]; };
    if (cal) {
      const w = new Float64Array(PN), pop = new Float64Array(PN);
      for (const h of hhs) { const m = members.get(h); const p = S.prov[m[0]], a = ageMove(headAge(m)); w[p] += a * m.length; pop[p] += m.length; }
      for (let p = 0; p < PN; p++) R.outK[p] = Math.max(0, O[p] / scale - ev.outP[p]) / Math.max(1, w[p]);
    }
    for (const h of hhs) {
      const m = members.get(h), p = S.prov[m[0]]; if (sc.noMigration && !cal) continue; if (r() >= Math.min(0.9, R.outK[p] * ageMove(headAge(m)))) continue;
      const q = pickC(odA[ageGrp(headAge(m))][p], r()); if (q === p) continue;
      for (const i of m) S.prov[i] = q; ev.outP[p] += m.length; ev.inP[q] += m.length;
    }
    // 7. international arrivals (scenario only): single person households, ages and provinces as assumed
    if (!cal && sc.international) {
      r = rs(7); const it = kt.international, sh = Object.values(it.ageShares), lim = [[0, 19], [20, 39], [40, 64]], pw = new Float64Array(PN);
      for (const i of living()) pw[S.prov[i]]++;
      const pc = cdfOf(pw), want = sc.international / scale, n = Math.floor(want) + (r() < want % 1 ? 1 : 0);
      for (let k = 0; k < n; k++) { const i = newPerson(S), g = lim[pickW(sh, r())]; S.age[i] = g[0] + Math.floor(r() * (g[1] - g[0] + 1)); S.sex[i] = r() < 0.55 ? 0 : 1; S.prov[i] = pickC(pc, r()); S.hh[i] = S.nextHh++; ev.inP[S.prov[i]]++; ev.intl = (ev.intl || 0) + 1; }
    }
    // 8. aging
    for (const i of living()) S.age[i] = Math.min(110, S.age[i] + 1);
    out.years.push(snap(year, ev));
  }
  out.rates = { decayKm: r4(decay), ageTilt: Array.from(beta, r4), mortalityBandMultipliers: bm.map(r4), divorceK: r4(R.divK), brideHazard: R.marry.map(r4) };
  out.ms = Date.now() - t0;
  return out;

  function snap(year, ev) {
    const pop = new Float64Array(PN), a65 = new Float64Array(PN), a014 = new Float64Array(PN), hh = Array.from({ length: PN }, () => new Map()), ages = Array.from({ length: PN }, () => new Float64Array(111));
    const pyr = [new Float64Array(21), new Float64Array(21)];
    for (let i = 0; i < S.n; i++) { if (!S.alive[i]) continue; const p = S.prov[i], a = S.age[i]; pop[p]++; ages[p][a]++; if (a >= 65) a65[p]++; else if (a < 15) a014[p]++; pyr[S.sex[i]][Math.min(20, Math.floor(a / 5))]++; hh[p].set(S.hh[i], (hh[p].get(S.hh[i]) || 0) + 1); }
    const med = p => { let c = 0; for (let a = 0; a <= 110; a++) { c += ages[p][a]; if (c >= pop[p] / 2) return a; } return 110; };
    const k = scale, T = pop.reduce((a, b) => a + b, 0), tf = p => 5 * ev.bAge[p].reduce((s, v, b) => s + (ev.wAge[p][b] ? v / ev.wAge[p][b] : 0), 0);
    const allW = new Float64Array(7), allB = new Float64Array(7); for (let p = 0; p < PN; p++) for (let b = 0; b < 7; b++) { allW[b] += ev.wAge[p][b]; allB[b] += ev.bAge[p][b]; }
    let one = 0, nh = 0; for (const m of hh) for (const v of m.values()) { nh++; if (v === 1) one++; }
    const sum = a => a.reduce((x, y) => x + y, 0), natAges = new Float64Array(111); for (let p = 0; p < PN; p++) for (let a = 0; a <= 110; a++) natAges[a] += ages[p][a];
    let c = 0, natMed = 0; for (let a = 0; a <= 110; a++) { c += natAges[a]; if (c >= T / 2) { natMed = a; break; } }
    return {
      year, pop: Math.round(T * k), births: Math.round(sum(ev.births) * k), deaths: Math.round(sum(ev.deaths) * k), marriages: Math.round(ev.marriages * k), divorces: Math.round(ev.divorces * k),
      tfr: r4(5 * Array.from(allB).reduce((s, v, b) => s + (allW[b] ? v / allW[b] : 0), 0)), share65: r4(sum(a65) / T), share0to14: r4(sum(a014) / T), medianAge: natMed, households: Math.round(nh * k), onePersonShare: r4(one / nh),
      betweenProvinceMovers: Math.round(sum(ev.outP) * k), international: Math.round((ev.intl || 0) * k),
      pyramid: { male: Array.from(pyr[0], v => Math.round(v * k)), female: Array.from(pyr[1], v => Math.round(v * k)) },
      prov: Array.from({ length: PN }, (_, p) => ({ pop: Math.round(pop[p] * k), share65: r4(a65[p] / pop[p]), share0to14: r4(a014[p] / pop[p]), medianAge: med(p), births: Math.round(ev.births[p] * k), deaths: Math.round(ev.deaths[p] * k), net: Math.round((ev.inP[p] - ev.outP[p]) * k), tfr: r4(tf(p)), households: Math.round(hh[p].size * k) })),
    };
  }
}
