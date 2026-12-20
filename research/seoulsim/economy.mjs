// SeoulSim economy: industries, jobs and wages, household income and spending, real storefronts as businesses,
// prices, rents and simple labour and consumer markets, calibrated to Korean statistics.
//
// Micro layer (this file): every working agent gets an industry and a wage, every household an income, taxes and a
// 12 category spending basket; spending flows to the real shops (public/chunks/s_*.json) near home and work, topped
// up by visitor and business demand so each industry's Seoul sales match the 2024 Service Industry Survey.
// Macro layer (public/economy/econ-core.js, shared with the game): district by industry weekly loop.
//
// Usage: node research/seoulsim/economy.mjs [--agents 200000] [--seed 1] [--weeks 52] [--bake] [--out out/economy]

import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, rngFor, loadInputs, world, synthesize, calibrate, assignDestinations } from './engine.mjs';
import { ROLE, NO_CHUNK } from '../../scripts/lib/citizen-sim.mjs';
import * as core from '../../public/economy/econ-core.js';

export const ECON_VERSION = '1.0.0';
export const SECTORS = core.SECTOR_IDS;
export const DEFAULT_POLICY = core.DEFAULT_POLICY;
const S = SECTORS.length, SX = Object.fromEntries(SECTORS.map((k, i) => [k, i]));
const SHOP_SECTORS = ['TRADE', 'FOOD', 'HEALTH', 'EDU', 'ARTS', 'PERS', 'RE'];
const M = 1e6, YEAR = 12;

export function loadEconomyInputs() {
  const raw = fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/economy-kr.json'));
  return JSON.parse(raw);
}

// Real storefronts per chunk ----------------------------------------------------------------------------
export function loadShops(W) {
  const dir = path.join(ROOT, 'public/chunks'), chunk = [], sec = [], pull = [], cat = [], name = [], x = [], z = [];
  for (const f of fs.readdirSync(dir)) {
    const m = /^s_(-?\d+)_(-?\d+)\.json$/.exec(f); if (!m) continue;
    const c = W.idx.get(m[1] + ',' + m[2]); if (c === undefined || W.gu[c] < 0) continue;
    for (const r of JSON.parse(fs.readFileSync(path.join(dir, f)))) {
      chunk.push(c); cat.push(r[3]); name.push(r[4]); x.push(r[0]); z.push(r[1]);
      sec.push(core.shopSector(r[4], r[3])); pull.push(core.shopPull(r[4], r[3]));
    }
  }
  const n = chunk.length, cnt = new Float64Array(W.C * S), pullSum = new Float64Array(W.C * S);
  for (let i = 0; i < n; i++) { cnt[chunk[i] * S + sec[i]]++; pullSum[chunk[i] * S + sec[i]] += pull[i]; }
  return { n, chunk: Int32Array.from(chunk), sec: Uint8Array.from(sec), pull: Float64Array.from(pull), cat: Uint8Array.from(cat), name, x, z, cnt, pullSum };
}

// Seoul against national levels from the regional accounts (KOSIS DT_1C86, 2022p) and resident registration (2026-11):
// wage: per capita personal income ratio, applied to pay levels that are national averages (KEF survey, fallbacks);
// spend: per capita private consumption ratio over the income ratio, applied to the survey propensity to consume;
// hh: Seoul persons per household over the national figure. Derived targets, not a Seoul household survey.
export function seoulAdj(K) {
  const N = K.national; if (!N) return { wage: 1, spend: 1, hh: 1, income: 1, cons: 1 };
  const s = N.ids.indexOf('서울'), r = N.perCapita.rows[s], n = N.perCapita.national;
  const popN = N.population.reduce((a, b) => a + b, 0), hhN = N.households.reduce((a, b) => a + b, 0);
  const hh = (N.population[s] / N.households[s]) / (popN / hhN), income = r[2] / n[2], cons = r[3] / n[3];
  return { wage: income, spend: cons / income, hh, income, cons };
}

// Sector tables from the measured data -----------------------------------------------------------------
export function sectorTables(K) {
  const sv = K.serviceSurvey.rows, A = K.assumptions, fb = A.wageAnnualFallback, kef = K.wages.annual;
  const row = (...ks) => ks.map(k => sv[k]).reduce((a, r) => a.map((v, i) => v + r[i]), new Array(10).fill(0));
  const emp = r => Math.max(1, r[1] - r[0]); // employees ~ workers minus one owner per establishment
  const fromSurvey = { TRADE: row('retail', 'wholesale', 'autoSales'), FOOD: row('restaurants', 'lodging'), ICT: row('ict'), RE: row('realEstate'), PRO: row('professional'), BIZ: row('businessSupport'), EDU: row('education'), HEALTH: row('health', 'socialWelfare'), ARTS: row('arts'), PERS: row('repair', 'personal') };
  const assumed = { // labour, rent, other shares of sales and operating margin where the survey has no row (assumptions)
    UTIL: [0.10, 0.01, 0.80, 0.09], MFG: [0.15, 0.01, 0.77, 0.07], CON: [0.20, 0.01, 0.73, 0.06], TRANS: [0.30, 0.02, 0.60, 0.08], FIN: [0.30, 0.03, 0.50, 0.17], PUB: [0.60, 0, 0.40, 0] };
  const wage = new Float64Array(S), ratio = [], salesPerWorker = new Float64Array(S), sales = new Float64Array(S);
  for (let s = 0; s < S; s++) {
    const id = SECTORS[s], r = fromSurvey[id];
    if (r) {
      wage[s] = r[6] * M / emp(r); sales[s] = r[2] * M; salesPerWorker[s] = r[2] * M / r[1];
      const sl = r[2], cogs = r[4] / sl, labor = r[5] / sl, rent = r[7] / sl, other = r[8] / sl;
      ratio.push({ labor, rent, cogs, other, varRatio: cogs + other + labor * 0.5, margin: r[9] / sl, measured: true });
    } else {
      const [labor, rent, other, margin] = assumed[id];
      wage[s] = (kef[id] || fb[id]) * seoulAdj(K).wage; // national pay levels raised to Seoul by the regional income ratio
      salesPerWorker[s] = wage[s] / Math.max(0.05, labor) * 1.25; // labour cost incl. contributions ~ 1.25 x pay
      ratio.push({ labor, rent, cogs: 0, other, varRatio: other + labor * 0.5, margin, measured: false });
    }
  }
  // Education: the survey covers private academies only, public schools pay the fallback level (mixed by census jobs)
  const eduPriv = sv.education[1], eduAll = K.sectors.workers[SX.EDU];
  wage[SX.EDU] = (eduPriv * wage[SX.EDU] + (eduAll - eduPriv) * fb.EDU * seoulAdj(K).wage) / eduAll;
  // Shop level pay for job offers (retail only, not wholesale head offices)
  const shopWage = Float64Array.from(wage); shopWage[SX.TRADE] = sv.retail[6] * M / emp(sv.retail);
  // Share of sector sales that flows through storefronts (consumer facing)
  const storefront = new Float64Array(S);
  storefront[SX.TRADE] = sv.retail[2] / fromSurvey.TRADE[2] * K.assumptions.retailStorefrontShare; storefront[SX.FOOD] = 1; storefront[SX.HEALTH] = sv.health[2] / fromSurvey.HEALTH[2] * K.assumptions.clinicStorefrontShare;
  storefront[SX.EDU] = 1; storefront[SX.ARTS] = 1; storefront[SX.PERS] = 1; storefront[SX.RE] = 0.35;
  return { wage, shopWage, ratio, salesPerWorker, sales, storefront };
}

// 1. Industries: chunk level job mix from storefronts and office capacity, fitted to the 2023 census --------------
export function assignIndustries(W, P, K, shops, seed = P.seed) {
  const cen = K.sectors.workers, perEst = cen.map((w, s) => w / Math.max(1, K.sectors.establishments[s]));
  const shopJobs = new Float64Array(W.C * S), office = new Float64Array(W.C);
  for (let c = 0; c < W.C; c++) {
    let sj = 0; for (let s = 0; s < S; s++) { const j = shops.cnt[c * S + s] * Math.min(perEst[s], 6); shopJobs[c * S + s] = j; sj += j; }
    office[c] = Math.max(0, W.cap.jobs[c] - sj) + W.cap.jobs[c] * 0.15;
  }
  const workers = []; for (let i = 0; i < P.N; i++) if (P.work[i] !== NO_CHUNK && (P.role[i] === ROLE.WORKER || P.role[i] === ROLE.NIGHT || P.role[i] === ROLE.SHOPKEEPER) && W.gu[P.work[i]] >= 0) workers.push(i);
  const sector = new Int8Array(P.N).fill(-1), owner = new Int32Array(P.N).fill(-1), taken = new Uint8Array(shops.n), tmp = new Float64Array(S);
  const byChunkSec = new Map(); for (let i = 0; i < shops.n; i++) { const key = shops.chunk[i] * S + shops.sec[i]; (byChunkSec.get(key) || byChunkSec.set(key, []).get(key)).push(i); }
  // Shopkeepers first: each owns a real storefront in the work chunk when one is free
  const fixedCount = new Float64Array(S); let nFixed = 0;
  for (const i of workers) {
    if (P.role[i] !== ROLE.SHOPKEEPER) continue;
    const c = P.work[i], r = rngFor(seed, 41, i); let tt = 0;
    for (let q = 0; q < S; q++) { tmp[q] = shops.cnt[c * S + q]; tt += tmp[q]; }
    if (tt <= 0) continue;
    let u = r() * tt, q = 0; for (; q < S - 1; q++) if ((u -= tmp[q]) < 0) break;
    sector[i] = q; fixedCount[q]++; nFixed++;
    const list = byChunkSec.get(c * S + q) || [];
    for (let a = 0; a < 4 && list.length; a++) { const j = list[Math.floor(r() * list.length)]; if (!taken[j]) { taken[j] = 1; owner[i] = j; break; } }
  }
  // Everyone else: iterative proportional fitting of sector factors k_s so that the total matches census shares
  const rest = workers.filter(i => sector[i] < 0), n = workers.length;
  const target = cen.map((v, q) => Math.max(1e-6, v / K.sectors.total.workers * n - fixedCount[q]) / Math.max(1, n - nFixed));
  const perChunk = new Float64Array(W.C); for (const i of rest) perChunk[P.work[i]]++;
  const k = new Float64Array(S).fill(1);
  const nightOk = new Set([SX.TRANS, SX.HEALTH, SX.FOOD, SX.BIZ, SX.MFG, SX.ARTS]);
  const weight = (c, night, out) => { let t = 0; for (let q = 0; q < S; q++) { const v = (shopJobs[c * S + q] + office[c] * 0.1) * k[q] * (night && !nightOk.has(q) ? 0.1 : 1); out[q] = v; t += v; } return t; };
  for (let it = 0; it < 40; it++) {
    const got = new Float64Array(S); let tot = 0;
    for (let c = 0; c < W.C; c++) { if (!perChunk[c]) continue; const t = weight(c, false, tmp); if (t <= 0) continue; for (let q = 0; q < S; q++) got[q] += perChunk[c] * tmp[q] / t; tot += perChunk[c]; }
    for (let q = 0; q < S; q++) k[q] *= Math.pow(target[q] / Math.max(1e-9, got[q] / tot), 0.9);
  }
  for (const i of rest) {
    const c = P.work[i], r = rngFor(seed, 42, i), t = weight(c, P.role[i] === ROLE.NIGHT, tmp);
    let u = r() * t, q = 0; for (; q < S - 1; q++) if ((u -= tmp[q]) < 0) break;
    sector[i] = q;
  }
  return { sector, owner, workers, k: Array.from(k) };
}

// 2. Incomes, taxes and spending of households ------------------------------------------------------------------
function ageFactor(K, age) { const a = K.assumptions.ageWage, b = a.bands; let j = 0; while (j < b.length - 1 && age >= b[j + 1]) j++; return a.factor[j]; }
function spendShares(K) {
  const H = K.households, all = H.spendAll, totAll = all.reduce((a, b) => a + b, 0), out = {};
  for (const sz of ['1', '2', '3', '4', '5']) {
    const row = H.spendBySize[sz], tot = H.monthly[sz].consumption;
    const known = row.reduce((a, v) => a + (v ?? 0), 0), missW = row.reduce((a, v, k) => a + (v == null ? all[k] / totAll : 0), 0);
    out[sz] = row.map((v, k) => (v != null ? v : (tot - known) * (all[k] / totAll) / missW) / tot);
  }
  return out;
}

export function householdBudgets(W, P, K, T, IND, shopProfit, policy = DEFAULT_POLICY) {
  let af = 0, an = 0; for (const i of IND.workers) if (i < P.N0) { af += ageFactor(K, P.age[i]); an++; }
  const aNorm = an ? an / af : 1;
  const A = K.assumptions, sigma = A.wageSigma, mw = policy.minWage * 209 * 12, H = K.households.monthly;
  const inc = new Float64Array(P.N), wage = new Float64Array(P.N), biz = new Float64Array(P.N), tr = new Float64Array(P.N);
  for (let i = 0; i < P.N0; i++) {
    const r = rngFor(P.seed, 43, i), ro = P.role[i], s = IND.sector[i];
    if (s >= 0 && ro !== ROLE.SHOPKEEPER) {
      const z = Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2831853 * r());
      wage[i] = Math.max(mw * 0.85, T.wage[s] * ageFactor(K, P.age[i]) * aNorm * Math.exp(sigma * z - sigma * sigma / 2));
    } else if (ro === ROLE.SHOPKEEPER) biz[i] = IND.owner[i] >= 0 ? shopProfit(IND.owner[i]) : T.wage[Math.max(0, s)] * 0.9;
    if (P.age[i] >= 65) tr[i] += (ro === ROLE.RETIREE ? A.pensionMonthly : A.pensionMonthly * 0.4) * YEAR + 0.7 * policy.basicPension * YEAR;
    else if (P.age[i] < 18) tr[i] += A.childTransferMonthly * YEAR;
    else if (ro === ROLE.HOMEMAKER) tr[i] += A.homemakerTransferMonthly * YEAR;
    inc[i] = wage[i] + biz[i] + tr[i];
  }
  const nH = P.hhStart.length - 1, hInc = new Float64Array(nH), hSize = new Uint8Array(nH), hDisp = new Float64Array(nH), hCons = new Float64Array(nH), hTax = new Float64Array(nH), hWorkers = new Uint8Array(nH);
  for (let h = 0; h < nH; h++) {
    let t = 0, w = 0; for (let k = P.hhStart[h]; k < P.hhStart[h + 1]; k++) { const i = P.hhMembers[k]; t += inc[i]; if (wage[i] > 0) w++; }
    hInc[h] = t; hSize[h] = Math.min(5, P.hhStart[h + 1] - P.hhStart[h]); hWorkers[h] = w;
  }
  // Non consumption spending (taxes, social insurance, interest): progressive, level fitted to the survey share
  const target = K.households.monthly.all.nonConsumption / K.households.monthly.all.income;
  const rate0 = y => Math.min(0.38, Math.max(0.04, 0.10 + 0.055 * Math.log2(Math.max(0.25, y / YEAR / 3e6))));
  let num = 0, den = 0; for (let h = 0; h < nH; h++) { num += hInc[h] * rate0(hInc[h]); den += hInc[h]; }
  const kTax = target / (num / den) * policy.incomeTaxScale;
  for (let h = 0; h < nH; h++) { hTax[h] = hInc[h] * rate0(hInc[h]) * kTax; hDisp[h] = hInc[h] - hTax[h]; }
  // Consumption: survey propensity by household size, falling with income inside each size, rate sensitive
  const apc = {}; for (const sz of ['1', '2', '3', '4', '5']) apc[sz] = H[sz].consumption / (H[sz].income - H[sz].nonConsumption) * seoulAdj(K).spend;
  const rateF = 1 - A.rateSensitivity * (policy.baseRate - K.policy.baseRate.value);
  const meanD = new Float64Array(6), cntD = new Float64Array(6); for (let h = 0; h < nH; h++) { meanD[hSize[h]] += hDisp[h]; cntD[hSize[h]]++; }
  for (let z = 1; z <= 5; z++) meanD[z] /= Math.max(1, cntD[z]);
  const norm = new Float64Array(6), raw = new Float64Array(nH);
  for (let h = 0; h < nH; h++) { const z = hSize[h], d = Math.max(hDisp[h], 6e6); raw[h] = d * Math.pow(d / meanD[z], A.propensityElasticity); norm[z] += raw[h]; }
  for (let h = 0; h < nH; h++) { const z = hSize[h]; hCons[h] = raw[h] / norm[z] * meanD[z] * cntD[z] * apc[String(z)] * rateF; }
  return { inc, wage, biz, tr, hInc, hSize, hDisp, hCons, hTax, hWorkers, nH, shares: spendShares(K), kTax };
}

// 3. Spending flows to shops near home and work ------------------------------------------------------------------
export function spendingFlows(W, P, K, T, HB, shops) {
  const A = K.assumptions, map = A.coicopToSector, cats = K.households.coicop;
  const toSec = cats.map(c => Object.entries(map[c]).map(([k, v]) => [SX[k], v]));
  const atHome = new Float64Array(W.C * S), atWork = new Float64Array(W.C * S), hhSec = new Float64Array(S), sc = P.scale;
  for (let h = 0; h < HB.nH; h++) {
    const sh = HB.shares[String(HB.hSize[h])], c = HB.hCons[h] * sc, m0 = P.hhMembers[P.hhStart[h]], home = P.home[m0];
    const nMem = P.hhStart[h + 1] - P.hhStart[h];
    for (let k = 0; k < cats.length; k++) for (const [s, f] of toSec[k]) {
      const v = c * sh[k] * f; hhSec[s] += v;
      let away = 0;
      if (s === SX.FOOD && HB.hWorkers[h]) {
        away = v * A.workLunchShare * HB.hWorkers[h] / nMem;
        const per = away / HB.hWorkers[h];
        for (let q = P.hhStart[h]; q < P.hhStart[h + 1]; q++) { const i = P.hhMembers[q]; if (HB.wage[i] > 0 && P.work[i] !== NO_CHUNK) atWork[P.work[i] * S + s] += per; else away -= per; }
      }
      atHome[home * S + s] += v - away;
    }
  }
  // Diffuse over nearby chunks weighted by the number of storefronts of that sector (gravity, 500 m chunks)
  const R = A.homeRadiusChunks, D = new Float64Array(W.C * S), cap = W.cap, hh = new Float64Array(W.C * S);
  const nb = []; for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) { const d = Math.hypot(dx, dz); if (d <= R + 0.01) nb.push([dx, dz, Math.exp(-d / 1.2)]); }
  for (const src of [atHome, atWork]) for (let c = 0; c < W.C; c++) for (let s = 0; s < S; s++) {
    const v = src[c * S + s]; if (!v) continue;
    let t = 0; const ws = [];
    for (const [dx, dz, k] of nb) { const j = W.idx.get((cap.tx[c] + dx) + ',' + (cap.tz[c] + dz)); if (j === undefined || W.gu[j] < 0) continue; const w = k * shops.cnt[j * S + s]; if (w > 0) { ws.push([j, w]); t += w; } }
    if (t > 0) for (const [j, w] of ws) hh[j * S + s] += v * w / t;
    else hh[c * S + s] += v; // no storefront of that kind nearby: spending stays as a district level flow
  }
  // Top up to the measured storefront sales with visitor and business demand at commercial hubs
  const hubW = new Float64Array(W.C); let hubMean = 0, nC = 0;
  for (let c = 0; c < W.C; c++) if (W.gu[c] >= 0) { hubW[c] = cap.retail[c] + cap.leisure[c] + cap.jobs[c] / 40 + 1; hubMean += hubW[c]; nC++; }
  hubMean /= nC;
  const ext = new Float64Array(S), hhTot = new Float64Array(S);
  for (let s = 0; s < S; s++) {
    let got = 0; for (let c = 0; c < W.C; c++) got += hh[c * S + s];
    hhTot[s] = got;
    const tgt = T.sales[s] * T.storefront[s]; ext[s] = Math.max(0, tgt - got);
    let wsum = 0; for (let c = 0; c < W.C; c++) if (W.gu[c] >= 0) wsum += shops.cnt[c * S + s] * Math.sqrt(hubW[c] / hubMean);
    for (let c = 0; c < W.C; c++) { D[c * S + s] = hh[c * S + s] + (wsum > 0 && W.gu[c] >= 0 ? ext[s] * shops.cnt[c * S + s] * Math.sqrt(hubW[c] / hubMean) / wsum : 0); }
  }
  return { D, hh, hhSec, hhTot, ext };
}

// Per shop revenue and operating profit (won per year)
export function shopAccounts(W, K, T, shops, F, guRentRatio) {
  const rev = new Float64Array(shops.n), prof = new Float64Array(shops.n), meanRev = new Float64Array(S), cnt = new Float64Array(S);
  for (let i = 0; i < shops.n; i++) { const c = shops.chunk[i], s = shops.sec[i], ps = shops.pullSum[c * S + s]; rev[i] = ps > 0 ? F.D[c * S + s] * shops.pull[i] / ps : 0; meanRev[s] += rev[i]; cnt[s]++; }
  for (let s = 0; s < S; s++) meanRev[s] /= Math.max(1, cnt[s]);
  for (let i = 0; i < shops.n; i++) {
    const s = shops.sec[i], R = T.ratio[s], g = W.gu[shops.chunk[i]];
    const fixed = meanRev[s] * (R.rent * (guRentRatio[g] || 1) + R.labor * 0.5);
    prof[i] = rev[i] * (1 - R.varRatio) - fixed;
  }
  return { rev, prof, meanRev };
}

// 4. Full calibration -----------------------------------------------------------------------------------------------
export function buildEconomy(opt = {}, inputs = loadInputs(), K = loadEconomyInputs()) {
  const t0 = Date.now(), W = world(inputs), P = synthesize(W, inputs, opt);
  if (opt.calibrate !== false) calibrate(W, P, inputs, { iters: opt.iters ?? 4 }); else assignDestinations(W, P, opt);
  const shops = loadShops(W), T = sectorTables(K), IND = assignIndustries(W, P, K, shops);
  // District rent ratios: measured where reported, otherwise from mean household income (assumption)
  const G = W.G, guRent = new Float64Array(G).fill(1);
  let HB = householdBudgets(W, P, K, T, IND, () => 0, opt.policy);
  let F = spendingFlows(W, P, K, T, HB, shops), AC = shopAccounts(W, K, T, shops, F, guRent);
  for (let it = 0; it < 2; it++) { // owners' business income depends on their shop's profit, which depends on spending
    HB = householdBudgets(W, P, K, T, IND, j => Math.max(AC.prof[j], 0) * 0.85 + Math.min(AC.prof[j], 0) * 0.3, opt.policy);
    F = spendingFlows(W, P, K, T, HB, shops); AC = shopAccounts(W, K, T, shops, F, guRent);
  }
  // Seoul pay level: one scalar fitted so mean household income meets the derived Seoul target (seoulAdj), recorded as T.wageFit
  if (opt.fitWage !== false && K.national) {
    const ad = seoulAdj(K), target = K.households.monthly.all.income * ad.income * ad.hh * YEAR;
    let inc = 0, wg = 0; for (let h = 0; h < HB.nH; h++) inc += HB.hInc[h]; for (let i = 0; i < P.N0; i++) wg += HB.wage[i];
    T.wageFit = Math.min(1.25, Math.max(0.85, 1 + (target - inc / HB.nH) / (wg / HB.nH)));
    for (let s = 0; s < S; s++) { T.wage[s] *= T.wageFit; T.shopWage[s] *= T.wageFit; }
    const own = j => Math.max(AC.prof[j], 0) * 0.85 + Math.min(AC.prof[j], 0) * 0.3;
    HB = householdBudgets(W, P, K, T, IND, own, opt.policy); F = spendingFlows(W, P, K, T, HB, shops); AC = shopAccounts(W, K, T, shops, F, guRent);
    HB = householdBudgets(W, P, K, T, IND, own, opt.policy); F = spendingFlows(W, P, K, T, HB, shops); AC = shopAccounts(W, K, T, shops, F, guRent);
  }
  return { W, P, K, T, IND, HB, F, AC, shops, timing: { ms: Date.now() - t0 } };
}

// 5. District by industry base for the macro loop and the game ----------------------------------------------------------
export function bakeBase(X) {
  const { W, P, K, T, IND, HB, F, shops } = X, G = W.G, sc = P.scale;
  const E0 = new Float64Array(G * S), D0 = new Float64Array(G * S), O0 = new Float64Array(G * S), hhD = new Float64Array(G * S);
  for (const i of IND.workers) { const s = IND.sector[i]; if (s >= 0) E0[W.gu[P.work[i]] * S + s] += sc; }
  // Jobs level: rescale to the census total (the synthetic population also commutes in from outside Seoul)
  let e = 0; for (const v of E0) e += v; const eK = K.sectors.total.workers / e; for (let i = 0; i < E0.length; i++) E0[i] *= eK;
  for (let i = 0; i < shops.n; i++) { const s = shops.sec[i], g = W.gu[shops.chunk[i]]; if (SHOP_SECTORS.includes(SECTORS[s])) O0[g * S + s]++; }
  const shopD = new Float64Array(G * S), shopDs = new Float64Array(S), Es = new Float64Array(S);
  for (let c = 0; c < W.C; c++) { const g = W.gu[c]; if (g < 0) continue; for (let s = 0; s < S; s++) { shopD[g * S + s] += F.D[c * S + s]; shopDs[s] += F.D[c * S + s]; hhD[g * S + s] += F.hh[c * S + s]; } }
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) Es[s] += E0[g * S + s];
  const sales = T.sales.map((v, s) => v || T.salesPerWorker[s] * Es[s]);
  for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) {
    const a = T.storefront[s], i = g * S + s;
    D0[i] = sales[s] * (a * (shopDs[s] > 0 ? shopD[i] / shopDs[s] : 0) + (1 - a) * E0[i] / Math.max(1, Es[s]));
  }
  const hhShare = new Float64Array(G * S); for (let i = 0; i < hhShare.length; i++) hhShare[i] = D0[i] > 0 ? Math.min(1, hhD[i] / D0[i]) : 0;
  // Districts: residents, households, incomes, spending
  const gu = Array.from({ length: G }, () => ({ residents: 0, households: 0, inc: 0, cons: 0, wageSum: 0, wageN: 0, spend: new Float64Array(12), jobsWage: 0, jobsN: 0 }));
  for (let i = 0; i < P.N0; i++) { const g = W.gu[P.home[i]]; if (g >= 0) { gu[g].residents += sc; if (HB.wage[i] > 0) { gu[g].wageSum += HB.wage[i]; gu[g].wageN++; } } }
  for (const i of IND.workers) { const g = W.gu[P.work[i]]; if (HB.wage[i] > 0) { gu[g].jobsWage += HB.wage[i]; gu[g].jobsN++; } }
  for (let h = 0; h < HB.nH; h++) { const g = W.gu[P.home[P.hhMembers[P.hhStart[h]]]]; if (g < 0) continue; const o = gu[g]; o.households += sc; o.inc += HB.hInc[h] * sc; o.cons += HB.hCons[h] * sc; const sh = HB.shares[String(HB.hSize[h])]; for (let k = 0; k < 12; k++) o.spend[k] += HB.hCons[h] * sh[k] * sc; }
  const meanInc = gu.reduce((a, o) => a + o.inc, 0) / gu.reduce((a, o) => a + o.households, 0);
  const R = K.rent, jobsWageAll = gu.reduce((a, o) => a + o.jobsWage, 0) / Math.max(1, gu.reduce((a, o) => a + o.jobsN, 0));
  let shopRevAll = 0, shopNAll = 0; const shopRevG = new Float64Array(G), shopNG = new Float64Array(G);
  for (let g = 0; g < G; g++) for (const id of SHOP_SECTORS) { const i = g * S + SX[id]; shopRevG[g] += D0[i]; shopNG[g] += O0[i]; shopRevAll += D0[i]; shopNAll += O0[i]; }
  const guOut = gu.map((o, g) => {
    const incRatio = o.inc / Math.max(1, o.households) / meanInc;
    const rentRatio = R.guRatio[W.gus[g]] ?? +Math.pow(incRatio, 0.8).toFixed(3);
    const shopRentRatio = +Math.pow((shopRevG[g] / Math.max(1, shopNG[g])) / (shopRevAll / shopNAll), 0.7).toFixed(3);
    return { residents: Math.round(o.residents), households: Math.round(o.households), hhIncomeMonth: Math.round(o.inc / Math.max(1, o.households) / YEAR), hhSpendMonth: Math.round(o.cons / Math.max(1, o.households) / YEAR),
      spendShares: Array.from(o.spend, v => +(v / Math.max(1, o.cons)).toFixed(4)), meanWageMonth: Math.round(o.wageSum / Math.max(1, o.wageN) / YEAR), rentRatio, shopRentRatio, rentMeasured: R.guRatio[W.gus[g]] != null };
  });
  // CPI weights: Seoul household basket by sector (rent share kept separate for the residential rent index)
  const cats = K.households.coicop, map = K.assumptions.coicopToSector; let tot = 0; const cw = new Float64Array(S); let rentW = 0;
  for (let k = 0; k < 12; k++) { const v = guOut.reduce((a, o, g) => a + o.spendShares[k] * gu[g].cons, 0); tot += v; for (const [id, f] of Object.entries(map[cats[k]])) { if (id === 'RE') rentW += v * f; else cw[SX[id]] += v * f; } }
  const cpiRentW = rentW / tot; for (let s = 0; s < S; s++) cw[s] /= tot - rentW;
  const empRes = P.role.reduce((a, r, i) => a + (i < P.N0 && (r === ROLE.WORKER || r === ROLE.NIGHT || r === ROLE.SHOPKEEPER) ? 1 : 0), 0) * sc;
  const U0 = empRes * K.assumptions.unemploymentRate / (1 - K.assumptions.unemploymentRate);
  let wageBill0 = 0; for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) wageBill0 += E0[g * S + s] * T.wage[s];
  let incT = 0, wbT = 0, sen = 0; for (let i = 0; i < P.N0; i++) { incT += HB.inc[i] * sc; wbT += (HB.wage[i] + HB.biz[i]) * sc; if (P.age[i] >= 65) sen += 0.7 * sc; }
  const pol = K.policy;
  const cIn = guOut.map((o, g) => { let e = 0; for (let s = 0; s < S; s++) e += E0[g * S + s]; return e / (e + o.residents); });
  return {
    commuteAvg: +(cIn.reduce((a, b) => a + b, 0) / G).toFixed(4),
    v: core.CORE_VERSION, bakedAt: '2026-11-30', wageFit: +(T.wageFit || 1).toFixed(4), gus: W.gus, guNames: W.guName, sectors: SECTORS, names: K.sectors.names, short: K.sectors.short,
    E0: r0(E0), D0: r0(D0), O0: Array.from(O0), hhShare: r3(hhShare), w0: r0(T.wage), shopWage: r0(T.shopWage), Es: r0(Es),
    ratio: T.ratio.map(o => ({ labor: +o.labor.toFixed(4), rent: +o.rent.toFixed(4), varRatio: +o.varRatio.toFixed(4), margin: +o.margin.toFixed(4), measured: o.measured })),
    shopSector: SECTORS.map(id => (SHOP_SECTORS.includes(id) ? 1 : 0)), cpiW: r3(cw), cpiRentW: +cpiRentW.toFixed(4),
    U0: Math.round(U0), wageBill0: Math.round(wageBill0), wageShare0: +(wbT / incT).toFixed(4), incomeTotal0: Math.round(incT), taxShare: +(K.households.monthly.all.nonConsumption / K.households.monthly.all.income).toFixed(4), seniors: Math.round(sen),
    policy0: { ...DEFAULT_POLICY, minWage: pol.minWage.value, baseRate: pol.baseRate.value, vat: pol.vat.value }, cpiYoY0: pol.cpiYoY.value,
    vac0: R.groundFloorVacancySeoul.value, oneRoom0: R.oneRoomSeoul.value, shopRent0: R.shopMonthlySeoul.value,
    commuteIn: guOut.map((o, g) => { let e = 0; for (let s = 0; s < S; s++) e += E0[g * S + s]; return +(e / (e + o.residents)).toFixed(4); }), foodS: SX.FOOD, tradeS: SX.TRADE,
    guWage: guOut.map((o, g) => +((gu[g].jobsWage / Math.max(1, gu[g].jobsN)) / jobsWageAll).toFixed(3)), gu: guOut,
    hhMonth: { income: Math.round(incT / guOut.reduce((a, o) => a + o.households, 0) / YEAR) },
    sources: ['KOSIS DT_1K52D01 (2023)', 'KOSIS DT_3KB9001 (2024)', 'KOSIS DT_1L9U105 (2026 Q3)', 'Minimum Wage Commission 2026', 'Bank of Korea 2026-11-26', 'Statistics Korea CPI 2026-11', 'Dabang 2026-06', 'MSS Commercial Lease Survey 2025', 'Korea Real Estate Board 2026 Q1'],
  };
}
const r0 = a => Array.from(a, v => Math.round(v));
const r3 = a => Array.from(a, v => +v.toFixed(4));

// Chunk table for the game: per chunk and storefront sector, revenue per unit of shop pull (won per year).
// Layout: 'ECON' u32 magic, u16 version, u16 sectors, u32 records; record: i16 tx, i16 tz, u8 gu, u8 n, n x (u8 sector, f32 unit)
export function bakeChunks(X) {
  const { W, F, shops } = X, recs = [];
  for (let c = 0; c < W.C; c++) {
    if (W.gu[c] < 0) continue; const ent = [];
    for (let s = 0; s < S; s++) { const ps = shops.pullSum[c * S + s]; if (ps > 0) ent.push([s, F.D[c * S + s] / ps]); }
    if (ent.length) recs.push([W.cap.tx[c], W.cap.tz[c], W.gu[c], ent]);
  }
  const size = 12 + recs.reduce((a, r) => a + 6 + r[3].length * 5, 0), buf = Buffer.alloc(size); let o = 0;
  buf.writeUInt32LE(0x4e4f4345, o); o += 4; buf.writeUInt16LE(1, o); o += 2; buf.writeUInt16LE(S, o); o += 2; buf.writeUInt32LE(recs.length, o); o += 4;
  for (const [tx, tz, g, ent] of recs) { buf.writeInt16LE(tx, o); buf.writeInt16LE(tz, o + 2); buf.writeUInt8(g, o + 4); buf.writeUInt8(ent.length, o + 5); o += 6; for (const [s, u] of ent) { buf.writeUInt8(s, o); buf.writeFloatLE(u, o + 1); o += 5; } }
  return buf;
}

// 6. Validation against the measured targets ------------------------------------------------------------------------------
export function validate(X, B) {
  const { P, K, HB, IND, F, AC, shops, T } = X, H = K.households.monthly, out = {};
  const got = new Float64Array(S); for (const i of IND.workers) if (IND.sector[i] >= 0) got[IND.sector[i]]++;
  const tg = K.sectors.workers.map(v => v / K.sectors.total.workers), n = IND.workers.length;
  out.sectorShares = SECTORS.map((id, s) => ({ id, census: +tg[s].toFixed(4), sim: +(got[s] / n).toFixed(4) }));
  out.sectorShareMaxAbsErr = +Math.max(...out.sectorShares.map(o => Math.abs(o.census - o.sim))).toFixed(4);
  const bySize = {};
  for (let h = 0; h < HB.nH; h++) { const z = String(HB.hSize[h]); const o = bySize[z] ||= { n: 0, inc: 0, cons: 0, tax: 0 }; o.n++; o.inc += HB.hInc[h]; o.cons += HB.hCons[h]; o.tax += HB.hTax[h]; }
  let nAll = 0; for (const z in bySize) nAll += bySize[z].n;
  out.households = Object.fromEntries(Object.entries(bySize).sort().map(([z, o]) => [z, { share: +(o.n / nAll).toFixed(4), surveyShare: H[z].share, incomeMonth: Math.round(o.inc / o.n / YEAR), surveyIncomeMonth: H[z].income, consMonth: Math.round(o.cons / o.n / YEAR), surveyConsMonth: H[z].consumption, taxMonth: Math.round(o.tax / o.n / YEAR), surveyNonConsMonth: H[z].nonConsumption }]));
  let inc = 0, cons = 0; for (let h = 0; h < HB.nH; h++) { inc += HB.hInc[h]; cons += HB.hCons[h]; }
  out.meanIncomeMonth = Math.round(inc / HB.nH / YEAR); out.surveyIncomeMonthNational = H.all.income; out.meanConsMonth = Math.round(cons / HB.nH / YEAR); out.surveyConsMonthNational = H.all.consumption;
  const ad = seoulAdj(K); out.seoulTargetIncomeMonth = Math.round(H.all.income * ad.income * ad.hh); out.seoulTargetConsMonth = Math.round(H.all.consumption * ad.cons * ad.hh);
  out.seoulTargetNote = 'national survey mean times Seoul per capita ratio (regional accounts 2022p) times household size ratio (resident registration 2026-11), derived';
  out.storefrontSales = ['TRADE', 'FOOD', 'HEALTH', 'EDU', 'ARTS', 'PERS'].map(id => { const s = SX[id]; return { id, surveyStorefront: Math.round(T.sales[s] * T.storefront[s] / 1e12 * 10) / 10, households: Math.round(F.hhTot[s] / 1e12 * 10) / 10, visitorsAndBusiness: Math.round(F.ext[s] / 1e12 * 10) / 10, unit: 'trillion won per year' }; });
  const mr = (id, q) => { const s = SX[id], a = []; for (let i = 0; i < shops.n; i++) if (shops.sec[i] === s) a.push(AC.rev[i]); a.sort((x, y) => x - y); return Math.round(a[Math.floor(q * (a.length - 1))] / 1e6); };
  out.shopRevenueMillionWon = ['FOOD', 'TRADE', 'PERS', 'HEALTH'].map(id => ({ id, p25: mr(id, 0.25), median: mr(id, 0.5), p75: mr(id, 0.75), surveyMeanPerEstablishment: Math.round(T.sales[SX[id]] * T.storefront[SX[id]] / K.serviceSurvey.rows[{ FOOD: 'restaurants', TRADE: 'retail', PERS: 'personal', HEALTH: 'health' }[id]][0] / 1e6) }));
  let loss = 0, nShop = 0; for (let i = 0; i < shops.n; i++) if (SHOP_SECTORS.includes(SECTORS[shops.sec[i]])) { nShop++; if (AC.prof[i] < 0) loss++; }
  out.shopsLosingMoney = +(loss / nShop).toFixed(3);
  out.owners = { agentsOwningRealShop: IND.owner.reduce((a, v) => a + (v >= 0 ? 1 : 0), 0), shopkeeperAgents: P.role.reduce((a, r) => a + (r === ROLE.SHOPKEEPER ? 1 : 0), 0) };
  out.cpiWeights = Object.fromEntries(SECTORS.map((id, s) => [id, B.cpiW[s]]).filter(([, v]) => v > 0)); out.cpiRentWeight = B.cpiRentW;
  return out;
}

// 7. Scenario runs with the shared weekly loop ---------------------------------------------------------------------------------
export function runScenarios(B, weeks = 52) {
  const st = core.initState(B), base = [];
  for (let k = 0; k < weeks; k++) { core.step(B, st, core.policyAt(B, [], k)); if ((k + 1) % 4 === 0) base.push(core.indicators(B, st)); }
  const s0 = core.initState(B);
  const scen = {
    'minimum wage +10%': { minWage: Math.round(B.policy0.minWage * 1.1) },
    'base rate -1.0 pt': { baseRate: B.policy0.baseRate - 1 },
    'base rate +1.0 pt': { baseRate: B.policy0.baseRate + 1 },
    'residential rent cap 2%': { rentCapPct: 2 },
    'small business subsidy 300k won a month': { smallBizSubsidy: 300000 },
  };
  const out = { baseline: base };
  for (const [k, patch] of Object.entries(scen)) out[k] = core.project(B, s0, [], patch, weeks).alt;
  return out;
}

// CLI ---------------------------------------------------------------------------------------------------------------------------------
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const agents = +arg('agents', 200000), seed = +arg('seed', 1), weeks = +arg('weeks', 52), out = arg('out', 'out/economy');
  const X = buildEconomy({ agents, seed });
  const B = bakeBase(X), V = validate(X, B), SC = runScenarios(B, weeks);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'validation.json'), JSON.stringify(V, null, 1));
  fs.writeFileSync(path.join(out, 'scenarios.json'), JSON.stringify(SC, null, 1));
  if (process.argv.includes('--bake')) {
    const dir = path.join(ROOT, 'public/data/economy'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'base.json'), JSON.stringify(B));
    fs.writeFileSync(path.join(dir, 'chunks.bin'), bakeChunks(X));
    console.log('baked public/data/economy/base.json and chunks.bin');
  }
  console.log(JSON.stringify({ agents, seed, ms: X.timing.ms, sectorShareMaxAbsErr: V.sectorShareMaxAbsErr, meanIncomeMonth: V.meanIncomeMonth, seoulTargetIncomeMonth: V.seoulTargetIncomeMonth, meanConsMonth: V.meanConsMonth, seoulTargetConsMonth: V.seoulTargetConsMonth, wageFit: X.T.wageFit, shopsLosingMoney: V.shopsLosingMoney, owners: V.owners }, null, 1));
}
