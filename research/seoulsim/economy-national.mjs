// National economy: 17 provinces (시도) by 16 industries on the same weekly loop as Seoul (public/economy/econ-core.js).
// Inputs: research/seoulsim/data/economy-kr.json `national` (measured jobs, per capita income, population, households,
// capital region commuting) plus the baked Seoul base for sector cost ratios, wages and the CPI basket.
// Run: node research/seoulsim/economy-national.mjs [--weeks 52] [--bake]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from '../../public/economy/econ-core.js';
import { economyPopulation } from './economy-population.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const YEAR = 12;
const TRADABLE = ['UTIL', 'MFG', 'ICT', 'FIN', 'PRO'];

const hav = ([a, b], [c, d]) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };

export function loadNationalInputs() {
  const K = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/seoulsim/data/economy-kr.json'), 'utf8'));
  const SB = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/economy/base.json'), 'utf8'));
  return { K, SB };
}

// Commuting matrix C[g][h] (workers living in g, working in h, g != h): six measured capital region flows,
// the rest from a gravity model P_g * J_h / d^a fitted on those six flows (estimate).
export function commuteMatrix(N) {
  const G = N.ids.length, ix = Object.fromEntries(N.ids.map((k, i) => [k, i])), a = N.estimates.gravityDistanceExp;
  const J = N.jobs.map(r => r.reduce((x, y) => x + y, 0));
  const grav = (g, h) => N.population[g] * J[h] / Math.pow(Math.max(25, hav(N.latlon[g], N.latlon[h])), a);
  let m = 0, p = 0; for (const [f, t, v] of N.commuteMeasured) { m += v * 1e3; p += grav(ix[f], ix[t]); }
  const k = m / p, C = new Float64Array(G * G), measured = new Uint8Array(G * G);
  for (let g = 0; g < G; g++) for (let h = 0; h < G; h++) if (g !== h) C[g * G + h] = k * grav(g, h);
  for (const [f, t, v] of N.commuteMeasured) { C[ix[f] * G + ix[t]] = v * 1e3; measured[ix[f] * G + ix[t]] = 1; }
  // Cap any estimated flow at 8% of the origin's population (gravity overshoots for very close centroids)
  for (let g = 0; g < G; g++) for (let h = 0; h < G; h++) if (!measured[g * G + h]) C[g * G + h] = Math.min(C[g * G + h], N.population[g] * 0.08);
  return { C, measured, k };
}

// Trade shares T[g][h]: share of region g's tradable output bought in region h. Own share fixed, rest by gravity on
// destination GRDP and distance (estimate).
export function tradeMatrix(N) {
  const G = N.ids.length, own = N.estimates.tradeOwnShare, b = N.estimates.tradeDistanceExp;
  const grdp = N.perCapita.rows.map((r, g) => r[0] * N.population[g]);
  const T = new Float64Array(G * G);
  for (let g = 0; g < G; g++) {
    let t = 0; const w = new Float64Array(G);
    for (let h = 0; h < G; h++) if (h !== g) { w[h] = grdp[h] / Math.pow(Math.max(25, hav(N.latlon[g], N.latlon[h])), b); t += w[h]; }
    for (let h = 0; h < G; h++) T[g * G + h] = h === g ? own : (1 - own) * w[h] / t;
  }
  return { T, grdp };
}

export function buildNational({ K, SB } = loadNationalInputs()) {
  const N = K.national, G = N.ids.length, S = SB.sectors.length, SX = Object.fromEntries(SB.sectors.map((k, i) => [k, i]));
  const { seniors } = economyPopulation(N);
  const pcN = N.perCapita.national, pcS = N.perCapita.rows[N.ids.indexOf('서울')];
  // National pay by sector: Seoul base pay divided by the Seoul premium and the Seoul pay fit; primary jobs pay less
  const prem = pcS[2] / pcN[2], fit = SB.wageFit || 1, w0 = new Float64Array(S);
  for (let s = 0; s < S; s++) w0[s] = SB.w0[s] / fit / (['UTIL', 'MFG', 'CON', 'TRANS', 'FIN', 'PUB'].includes(SB.sectors[s]) ? prem : 1);
  let utilJ = 0, primJ = 0; for (let g = 0; g < G; g++) { utilJ += N.jobs[g][SX.UTIL]; primJ += N.primaryJobs[g]; }
  w0[SX.UTIL] = ((utilJ - primJ) * w0[SX.UTIL] + primJ * N.estimates.primaryWageAnnual) / utilJ;
  // Seoul per worker sales and shops, household share of demand
  const sGS = SB.gus.length, spw = new Float64Array(S), shopsPerJob = new Float64Array(S), hhSh = new Float64Array(S), D0s = new Float64Array(S);
  for (let s = 0; s < S; s++) { let d = 0, o = 0, h = 0; for (let g = 0; g < sGS; g++) { const i = g * S + s; d += SB.D0[i]; o += SB.O0[i]; h += SB.hhShare[i] * SB.D0[i]; } spw[s] = d / SB.Es[s]; shopsPerJob[s] = o / SB.Es[s]; hhSh[s] = d ? h / d : 0; D0s[s] = d; }
  const jobsS = N.jobs[N.ids.indexOf('서울')].reduce((a, b) => a + b, 0), grdpS = pcS[0] * N.population[N.ids.indexOf('서울')];
  const E0 = [], D0 = [], O0 = [], hhShare = [], Es = new Float64Array(S);
  const { C, measured } = commuteMatrix(N), { T, grdp } = tradeMatrix(N);
  const gu = [];
  const popN = N.population.reduce((a, b) => a + b, 0), hhN = N.households.reduce((a, b) => a + b, 0), H = K.households.monthly.all;
  for (let g = 0; g < G; g++) {
    const jobs = N.jobs[g].reduce((a, b) => a + b, 0), pc = N.perCapita.rows[g];
    const prod = Math.pow((grdp[g] / jobs) / (grdpS / jobsS), 0.5); // sales per worker relative to Seoul (estimate, damped)
    for (let s = 0; s < S; s++) {
      const e = N.jobs[g][s]; E0.push(e); Es[s] += e;
      D0.push(spw[s] * e * (g === N.ids.indexOf('서울') ? 1 : prod)); O0.push(Math.round(shopsPerJob[s] * e)); hhShare.push(+hhSh[s].toFixed(4));
    }
    let cin = 0, cout = 0; for (let h = 0; h < G; h++) { cin += C[h * G + g]; cout += C[g * G + h]; }
    const size = (N.population[g] / N.households[g]) / (popN / hhN), incR = pc[2] / pcN[2];
    gu.push({
      residents: N.population[g], households: N.households[g], jobs,
      hhIncomeMonth: Math.round(H.income * incR * size), hhSpendMonth: Math.round(H.consumption * (pc[3] / pcN[3]) * size),
      pcIncomeMonth: Math.round(pc[2] * 1e3 / YEAR), pcGrdp: pc[0] * 1e3, pcConsMonth: Math.round(pc[3] * 1e3 / YEAR),
      spendShares: SB.gu[0].spendShares, meanWageMonth: Math.round((pc[2] / pcN[2]) * w0.reduce((a, v, s) => a + v * N.jobs[g][s], 0) / jobs / YEAR),
      rentRatio: +Math.pow(incR / (pcS[2] / pcN[2]), 3).toFixed(3), shopRentRatio: +Math.pow(incR / (pcS[2] / pcN[2]), 3).toFixed(3), rentMeasured: g === N.ids.indexOf('서울'),
      commuteIn: Math.round(cin), commuteOut: Math.round(cout),
      topSectors: [...N.jobs[g].keys()].sort((a, b) => N.jobs[g][b] / Es0(N, b) - N.jobs[g][a] / Es0(N, a)).slice(0, 3),
    });
  }
  let wageBill0 = 0; for (let g = 0; g < G; g++) for (let s = 0; s < S; s++) wageBill0 += E0[g * S + s] * w0[s];
  const u = K.assumptions.unemploymentRate, emp = E0.reduce((a, b) => a + b, 0), popScale = popN / SB.gu.reduce((a, o) => a + o.residents, 0);
  const D0r = D0.map(Math.round);
  // Trade value for display: tradable sales of g sold in h (won per year)
  const flows = []; for (let g = 0; g < G; g++) for (let h = 0; h < G; h++) if (g !== h) { let v = 0; for (const id of TRADABLE) v += D0r[g * S + SX[id]] * T[g * G + h]; flows.push(Math.round(v / 1e8)); } else flows.push(0);
  return {
    v: core.CORE_VERSION, bakedAt: SB.bakedAt, area: '전국', noShopEvents: 1,
    gus: N.ids, guNames: N.ids, fullNames: N.names, latlon: N.latlon, sectors: SB.sectors, names: SB.names, short: SB.short,
    E0, D0: D0r, O0, hhShare, w0: Array.from(w0, Math.round), shopWage: Array.from(w0, Math.round), Es: Array.from(Es, Math.round),
    ratio: SB.ratio, shopSector: SB.shopSector, cpiW: SB.cpiW, cpiRentW: SB.cpiRentW,
    U0: Math.round(emp * u / (1 - u)), wageBill0: Math.round(wageBill0), wageShare0: SB.wageShare0, incomeTotal0: Math.round(SB.incomeTotal0 * popScale), taxShare: SB.taxShare, seniors,
    policy0: SB.policy0, cpiYoY0: SB.cpiYoY0, vac0: SB.vac0, oneRoom0: SB.oneRoom0, shopRent0: SB.shopRent0,
    commuteIn: gu.map(o => +(o.commuteIn / o.jobs).toFixed(4)), commuteAvg: +(gu.reduce((a, o) => a + o.commuteIn / o.jobs, 0) / G).toFixed(4), foodS: SX.FOOD, tradeS: SX.TRADE,
    guWage: N.perCapita.rows.map(r => +(r[2] / pcN[2]).toFixed(3)), gu,
    trade: Array.from(T, v => +v.toFixed(5)), tradeS: TRADABLE.map(id => SX[id]), tradeFlowsEok: flows,
    commute: Array.from(C, Math.round), commuteMeasured: Array.from(measured),
    hhMonth: { income: H.income },
    estimated: ['sales/job outside Seoul (Seoul scaled by damped GRDP/job)', 'shops outside Seoul (Seoul shops/job)', 'trade shares (gravity)', 'other commuting (gravity fitted to six capital region flows)', 'rent outside Seoul (income ratio cubed)', 'Gwangju and Jeonnam household split', `basic pension (${N.estimates.pensionCoverage65 * 100}% of age 65+)`],
    sources: ['KOSIS DT_1K52D01 (2023, 17 provinces)', 'KOSIS DT_1C86 (2022p)', 'KOSIS DT_1B040A3, DT_1B040B3 (2026-11)', '2020 Census commuting (capital region)', ...SB.sources.slice(2), 'MOIS age by district (2026-11)'],
  };
}
function Es0(N, s) { let t = 0; for (const r of N.jobs) t += r[s]; return t / N.population.reduce((a, b) => a + b, 0); }
// note: topSectors ranks sectors by location quotient (regional job share over national per capita job share)

export function nationalScenarios(B, weeks = 52) {
  const run = patch => { const { st } = core.runTo(B, weeks, patch ? [{ week: 0, patch }] : [], 0, 'korea'); return { ind: core.indicators(B, st), st }; };
  const out = {};
  const sum = (st, g) => { let e = 0, e0 = 0; for (let s = 0; s < B.sectors.length; s++) { e += st.E[g * B.sectors.length + s]; e0 += B.E0[g * B.sectors.length + s]; } return (e / e0 - 1) * 100; };
  for (const [k, p] of Object.entries({ baseline: null, minWage10: { minWage: Math.round(B.policy0.minWage * 1.1) }, rateCut1: { baseRate: B.policy0.baseRate - 1 }, rateHike1: { baseRate: B.policy0.baseRate + 1 } })) {
    const r = run(p); out[k] = { cpiYoY: +r.ind.cpiYoY.toFixed(2), unemployment: +r.ind.unemployment.toFixed(2), jobsChangePct: Object.fromEntries(B.gus.map((id, g) => [id, +sum(r.st, g).toFixed(2)])) };
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const B = buildNational(), weeks = +arg('--weeks', 52), SC = nationalScenarios(B, weeks);
  const out = path.join(ROOT, 'research/seoulsim/out/economy'); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'national-scenarios.json'), JSON.stringify(SC, null, 1));
  if (process.argv.includes('--bake')) { fs.writeFileSync(path.join(ROOT, 'public/data/economy/national.json'), JSON.stringify(B)); console.log('baked public/data/economy/national.json'); }
  const G = B.gus.length, cap = ['서울', '인천', '경기'].map(k => B.gus.indexOf(k));
  console.log(JSON.stringify({ regions: G, jobs: B.E0.reduce((a, b) => a + b, 0), U0: B.U0, toSeoul: B.gu.map((o, g) => [B.gus[g], Math.round(B.commute[g * G + cap[0]] / 1e3)]).filter(r => r[1] > 0), baseline: SC.baseline, rateHike1: { cpi: SC.rateHike1.cpiYoY, u: SC.rateHike1.unemployment } }, null, 1));
}
