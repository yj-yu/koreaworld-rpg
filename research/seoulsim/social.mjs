#!/usr/bin/env node
// SeoulSim social problem lab: uses the simulated city (synthetic residents, hourly whereabouts, social ties) to
// measure four public problems at 500 m resolution and to rank concrete interventions by their simulated effect.
//
//   1. ems     Cardiac arrest response: ambulance arrival, bystander CPR, survival; new 119 safety centres,
//              CPR training, a citizen responder app (uses where awake adults are, hour by hour).
//   2. heat    Heat wave: older people living alone versus walkable cooling shelters; designating bank branches,
//              night opening.
//   3. lonely  Social isolation: older people living alone without any tie outside the household in the simulated
//              week; new senior community programmes, check-in service capacity.
//   4. kids    Children's doctors: children under 10 versus pediatric clinics within 1 km; new clinic sites.
//
//   node research/seoulsim/social.mjs [--agents 400000] [--days 7] [--seed 1]
//
// Writes public/data/social/seoul-social.json (game dashboard public/social/social.js) and docs/research/SOCIAL-PROBLEMS.md.
// Deterministic for fixed arguments. Every rate that is not measured data is listed in ASSUME with its basis.
import fs from 'node:fs';
import path from 'node:path';
import { loadInputs, world, synthesize, calibrate, formGroups, simulate, buildNetwork, rngFor, ROOT, ENGINE_VERSION } from './engine.mjs';
import { SEOUL_ORIGIN as O } from '../../src/districts.js';
import { ACT } from '../../scripts/lib/citizen-sim.mjs';
import { decodeTerrainTile } from '../../src/chunk-format.js';
import { greedySites, emsSurvival, packPts, ASSUME, FACTS } from '../../public/social/social-model.js';

const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const AGENTS = +arg('--agents', 400000), DAYS = +arg('--days', 7), SEED = +arg('--seed', 1);
const OUT_JSON = path.join(ROOT, 'public/data/social/seoul-social.json'), OUT_MD = path.join(ROOT, 'docs/research/SOCIAL-PROBLEMS.md');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const pct = v => (v * 100).toFixed(1) + '%';
const t0 = Date.now(), log = (...a) => console.log(`[social ${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

// World and simulated population ---------------------------------------------------------------------------------
const inputs = loadInputs();
const W = world(inputs), C = W.C;
const P = synthesize(W, inputs, { seed: SEED, agents: AGENTS });
calibrate(W, P, inputs, {});
formGroups(W, P, inputs.targets);
log('population', P.N0, 'residents', P.nExt, 'inbound, scale', P.scale.toFixed(1));

// Hourly observer: awake adults out and about (responder pool) and where incidents can happen (everyone, by age risk)
const HRS = 24, N = P.N;
const awakeAdults = new Float64Array(C * HRS), risk = new Float64Array(C * HRS), riskHome = new Float64Array(C * HRS);
let nDays = 0;
const ohcaW = a => ASSUME.ohcaRateByAge.find(([lo]) => a >= lo)[1]; // relative incidence by age (table sorted high to low)
const ageRisk = new Float32Array(N); for (let i = 0; i < N; i++) ageRisk[i] = ohcaW(P.age[i]);
const S = simulate(W, P, inputs, {
  days: DAYS, startDow: 0,
  onDay(d, weekend, loc, act) {
    nDays++;
    for (let h = 0; h < HRS; h++) {
      const o = h * N;
      for (let i = 0; i < N; i++) {
        const c = loc[o + i], a = act[o + i]; if (W.gu[c] < 0) continue;
        if (P.ext[i] && a === ACT.HOME) continue; // inbound commuters at home are outside Seoul
        const k = c * HRS + h;
        risk[k] += ageRisk[i]; if (a === ACT.HOME) riskHome[k] += ageRisk[i];
        const asleep = a === ACT.HOME && (h < 7 || h >= 23);
        if (!asleep && P.age[i] >= 18 && P.age[i] < 70) awakeAdults[k] += 1;
      }
    }
  },
});
for (const arr of [awakeAdults, risk, riskHome]) for (let k = 0; k < arr.length; k++) arr[k] *= P.scale / nDays;
log('simulated', DAYS, 'days');

// Network: ties outside the household
const E = buildNetwork(P, S);
const outTies = new Uint16Array(N);
for (let e = 0; e < E.i.length; e++) if (E.layer[e] !== 0) { outTies[E.i[e]]++; outTies[E.j[e]]++; }
const hhSize = new Uint8Array(N);
for (let h = 0; h + 1 < P.hhStart.length; h++) { const n = P.hhStart[h + 1] - P.hhStart[h]; for (let p = P.hhStart[h]; p < P.hhStart[h + 1]; p++) hhSize[P.hhMembers[p]] = Math.min(255, n); }
log('network edges', E.i.length);

// Geometry helpers ----------------------------------------------------------------------------------------------------
const cx = new Float64Array(C), cz = new Float64Array(C), seoul = [];
for (let c = 0; c < C; c++) { cx[c] = (W.cap.tx[c] + 0.5) * 500; cz[c] = (W.cap.tz[c] + 0.5) * 500; if (W.gu[c] >= 0) seoul.push(c); }
const xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const ll5 = (x, z) => [Math.round((O.lat - z / O.kz) * 1e5) / 1e5, Math.round((O.lon + x / O.kx) * 1e5) / 1e5];
const inSeoulBox = ([x, z]) => x > -16000 && x < 22000 && z > -17000 && z < 18000;
const places = read('data/social/overture-social-places.json'), pub = read('data/gov/overture-public-services.json'), em = read('public/data/seoul-emergency.json');
const pts = (rows, kinds) => rows.filter(r => kinds.includes(r[0])).map(r => ({ kind: r[0], name: r[1], p: xz(r[2], r[3]) })).filter(f => inSeoulBox(f.p));
const dedup = (list, m) => { const out = []; for (const f of list) if (!out.some(g => Math.hypot(g.p[0] - f.p[0], g.p[1] - f.p[1]) < m)) out.push(f); return out; };
const dongs = read('public/data/seoul-dongs.json');
const dongAt = (x, z) => { const [lat, lon] = [O.lat - z / O.kz, O.lon + x / O.kx]; let b = null, bd = Infinity; for (const d of dongs) { const e = (d.lat - lat) ** 2 + ((d.lon - lon) * 0.79) ** 2; if (e < bd) { bd = e; b = d; } } return b ? `${b.gu} ${b.name}` : ''; };
const chunkAt = (x, z) => W.idx.get(Math.floor(x / 500) + ',' + Math.floor(z / 500));
const guOfPt = p => { const c = chunkAt(p[0], p[1]); return c === undefined ? -1 : W.gu[c]; };

// Residents placed at a deterministic random point of their home chunk (sub chunk position for walking access)
const rp = rngFor(SEED, 77), px = new Float32Array(P.N0), pz = new Float32Array(P.N0);
for (let i = 0; i < P.N0; i++) { const c = P.home[i]; px[i] = W.cap.tx[c] * 500 + rp() * 500; pz[i] = W.cap.tz[c] * 500 + rp() * 500; }
const resIn = c => W.gu[c] >= 0;

// Per chunk layers shipped to the game (index into seoul[])
const cells = seoul.map(c => [W.cap.tx[c], W.cap.tz[c], W.gu[c]]);
const guRows = W.guName.map(n => ({ name: n }));
const sumBy = (vals) => { const g = new Float64Array(W.G); seoul.forEach((c, k) => { g[W.gu[c]] += vals[k]; }); return g; };

// ===================================================================================================================
// 1. Cardiac arrest response
// ===================================================================================================================
const c119 = read('data/social/seoul-119-centers.json');
const fireList = c119.rows.map(([n, lat, lon]) => ({ kind: 'fire', name: n, p: xz(lat, lon) }));
const BIG = /(대학교|의료원|성모병원|백병원|아산|세브란스|삼성서울|보라매|적십자|경찰병원|한강성심|강남성심|이대|중앙대|건국대|고려대|경희|한양대|순천향|을지)/;
const erList = dedup([...pts(places.rows, ['er']), ...em.hospitals.filter(([n]) => BIG.test(n)).map(([n, lat, lon]) => ({ kind: 'er', name: n, p: xz(lat, lon) })).filter(f => inSeoulBox(f.p))], 400);
const speedKmh = h => (h >= 7 && h < 10) || (h >= 17 && h < 20) ? ASSUME.ambulanceKmhPeak : ASSUME.ambulanceKmh;
const driveMin = (m, h) => ASSUME.detour * m / (speedKmh(h) * 1000 / 60);
const nearest2 = (x, z, list) => { let a = Infinity, b = Infinity; for (const f of list) { const d = Math.hypot(f.p[0] - x, f.p[1] - z); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; };
const d1 = new Float64Array(C), d2 = new Float64Array(C), dEr = new Float64Array(C);
for (const c of seoul) { [d1[c], d2[c]] = nearest2(cx[c], cz[c], fireList); dEr[c] = nearest2(cx[c], cz[c], erList)[0]; }
// expected ambulance arrival (minutes) for a chunk at hour h, given distances to the nearest two stations
const arrive = (a, b, h) => ASSUME.callToDispatchMin + ASSUME.turnoutMin + (1 - ASSUME.nearestBusy) * driveMin(a, h) + ASSUME.nearestBusy * driveMin(b, h);
// responder app: awake adults in the 3 x 3 chunk block around c (density per m2), enrolled and accepting
const nbAwake = new Float64Array(C * HRS);
for (const c of seoul) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
  const j = W.idx.get((W.cap.tx[c] + dx) + ',' + (W.cap.tz[c] + dz)); if (j === undefined) continue;
  for (let h = 0; h < HRS; h++) nbAwake[c * HRS + h] += awakeAdults[j * HRS + h] / 9;
}
const totalRisk = seoul.reduce((s, c) => { let t = 0; for (let h = 0; h < HRS; h++) t += risk[c * HRS + h]; return s + t; }, 0);
const caseW = new Float64Array(C * HRS); for (const c of seoul) for (let h = 0; h < HRS; h++) caseW[c * HRS + h] = risk[c * HRS + h] / totalRisk; // share of yearly cases
function emsEval({ dist1 = d1, dist2 = d2, cpr = ASSUME.bystanderCpr, app = 0, s0 = 1 } = {}) {
  let surv = 0, within8 = 0, arrSum = 0; const hourS = new Float64Array(HRS), perCell = new Float64Array(seoul.length), arrCell = new Float64Array(seoul.length), wCell = new Float64Array(seoul.length);
  seoul.forEach((c, k) => {
    for (let h = 0; h < HRS; h++) {
      const w = caseW[c * HRS + h]; if (!w) continue;
      const tA = arrive(dist1[c], dist2[c], h), tEr = tA + ASSUME.onSceneMin + driveMin(dEr[c], h);
      const s = emsSurvival({ tAmb: tA, tEr, cpr, app, awakeDensity: nbAwake[c * HRS + h] / 250000, homeShare: risk[c * HRS + h] ? riskHome[c * HRS + h] / risk[c * HRS + h] : 0 }) * s0;
      surv += w * s; hourS[h] += w * s; perCell[k] += w * s; arrCell[k] += w * tA; wCell[k] += w; arrSum += w * tA; if (tA <= 8) within8 += w;
    }
  });
  return { surv, within8, arrMean: arrSum, hourS, perCell, arr: Array.from(arrCell, (v, k) => wCell[k] ? v / wCell[k] : 0), w: wCell };
}
const raw = emsEval();
const S0 = FACTS.ohcaSurvival.v / raw.surv; // calibrate the survival scale to the reported survival rate
const ems0 = emsEval({ s0: S0 });
const cprRatio = emsEval({ s0: S0, cpr: 1 }).surv / emsEval({ s0: S0, cpr: 0 }).surv; // sanity check vs registry
const cases = FACTS.seoulOhca.v, lives = e => (e.surv - ems0.surv) * cases;
log('ems baseline arrival', ems0.arrMean.toFixed(2), 'min, within 8 min', (ems0.within8 * 100).toFixed(1) + '%');
// greedy new 119 safety centres (candidate = centre of any populated Seoul chunk)
const cand = seoul.filter(c => W.cap.res[c] + W.cap.jobs[c] > 0);
function emsAfter(extra) {
  const a = new Float64Array(d1), b = new Float64Array(d2);
  for (const c of seoul) for (const [x, z] of extra) { const d = Math.hypot(x - cx[c], z - cz[c]); if (d < a[c]) { b[c] = a[c]; a[c] = d; } else if (d < b[c]) b[c] = d; }
  return [a, b];
}
// fast greedy: marginal gain of a site only changes cells within ~4 km, evaluate on cell-hour aggregates
const emsSites = greedySites({
  k: ASSUME.maxNewSites, cands: cand.map(c => [cx[c], cz[c]]),
  gain: (site, chosen) => { const [a, b] = emsAfter([...chosen, site]); return emsEval({ dist1: a, dist2: b, s0: S0 }).surv; },
  base: ems0.surv, prefilter: site => { let near = 0; for (const c of seoul) if (Math.hypot(site[0] - cx[c], site[1] - cz[c]) < d1[c]) near += caseW[c * HRS + 9] + caseW[c * HRS + 21]; return near; }, keep: 60,
}).map(s => ({ ll: ll5(...s.site), dong: dongAt(...s.site), lives: r2(s.cum * cases), add: r2(s.gain * cases) }));
log('ems sites', emsSites.slice(0, 3).map(s => s.dong + ' +' + s.add).join(', '));
const cprCurve = ASSUME.cprLevels.map(v => ({ v, lives: r2(lives(emsEval({ cpr: v, s0: S0 }))) }));
const appCurve = ASSUME.appLevels.map(v => { const e = emsEval({ app: v, s0: S0 }); return { v, lives: r2(lives(e)), surv: r3(e.surv) }; });
// where and when does the responder app help? share of the app's gain by hour block and by home vs elsewhere
const appEval = emsEval({ app: ASSUME.appLevels[2], s0: S0 });
const appGainCell = Array.from(appEval.perCell, (v, k) => (v - ems0.perCell[k]) * cases);
// where and when the app helps, versus where and when cases happen
const dayH = h => h >= 7 && h < 23;
let gDay = 0, gAll = 0, cDay = 0, cHome = 0, cAll = 0;
for (let h = 0; h < HRS; h++) { const g = appEval.hourS[h] - ems0.hourS[h]; gAll += g; if (dayH(h)) gDay += g; }
for (const c of seoul) for (let h = 0; h < HRS; h++) { const v = risk[c * HRS + h]; cAll += v; cHome += riskHome[c * HRS + h]; if (dayH(h)) cDay += v; }
const appDayShare = gDay / gAll, caseDayShare = cDay / cAll, caseHome = cHome / cAll;
const finding = `${pct(appDayShare)} of the responder app's simulated gain comes between 7 and 23 h, when ${pct(caseDayShare)} of cases happen; ${pct(caseHome)} of simulated cases are at home (reported ${pct(FACTS.ohcaHomeShare.v)}). The app works where awake adults are dense (business and shopping districts by day); home and night cases in residential areas depend on household members knowing CPR, so CPR training for families of older residents complements the app.`;
const emsGu = sumBy(Array.from(ems0.perCell, v => v)), emsW = sumBy(ems0.w), arrGu = sumBy(Array.from(ems0.arr, (v, k) => v * ems0.w[k]));
// validation: simulated case demand per district vs real 119 ambulance dispatches (all call types) per district
const disp = read('data/social/seoul-ems-dispatch-gu.json').gu, resGu = new Float64Array(W.G);
for (let i = 0; i < P.N0; i++) if (W.gu[P.home[i]] >= 0) resGu[W.gu[P.home[i]]] += P.scale;
const pear = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); };
const dispArr = W.guName.map(n => disp[n] || 0), demArr = Array.from(emsW), resArr = Array.from(resGu);
const valid = { rDemand: r3(pear(demArr, dispArr)), rResidents: r3(pear(resArr, dispArr)), dispatches: dispArr.reduce((a, b) => a + b), src: 'OA-22849' };
log('validation r(sim demand, real dispatches)', valid.rDemand, 'r(residents, dispatches)', valid.rResidents);
const ems = {
  valid,
  facts: { cases, survival: FACTS.ohcaSurvival.v, bystanderCpr: ASSUME.bystanderCpr },
  base: { arrMean: r2(ems0.arrMean), within8: r3(ems0.within8), surv: r3(ems0.surv) },
  stations: fireList.map(f => [...ll5(...f.p), f.name]), er: erList.map(f => [...ll5(...f.p), f.name]),
  cell: { arr: ems0.arr.map(r1), cases: Array.from(ems0.w, v => r2(v * cases)), appGain: appGainCell.map(v => r3(v)) },
  gu: W.guName.map((n, g) => ({ arr: emsW[g] ? r2(arrGu[g] / emsW[g]) : 0, surv: emsW[g] ? r3(emsGu[g] / emsW[g]) : 0, cases: r1(emsW[g] * cases) })),
  sites: emsSites, cpr: cprCurve, app: appCurve, appDayShare: r3(appDayShare), caseDayShare: r3(caseDayShare), caseHome: r3(caseHome),
};

// ===================================================================================================================
// 2. Heat wave: older people living alone and cooling shelters
// ===================================================================================================================
const halls = read('data/social/seoul-senior-halls.json').rows.map(([lat, lon]) => ({ kind: 'hall', name: '경로당', p: xz(lat, lon) }));
const shelterBase = dedup([...halls, ...pts(places.rows, ['senior', 'welfare']), ...pts(pub.rows, ['library', 'dong_office', 'gu_office', 'health_center'])], 25);
const banks = dedup(pts(places.rows, ['bank']), 60);
const DAY_OPEN = new Set(['hall', 'senior', 'library', 'dong_office', 'gu_office', 'health_center', 'welfare']); // all close in the evening (senior halls about 18 h) // close in the evening
const vuln = []; for (let i = 0; i < P.N0; i++) if (P.age[i] >= 65 && hhSize[i] === 1 && resIn(P.home[i])) vuln.push(i);
// heat index per chunk: building intensity (homes + jobs per chunk, a proxy for impervious cover and the urban heat island)
const dens = seoul.map(c => W.cap.res[c] + W.cap.jobs[c]), dMax = [...dens].sort((a, b) => a - b)[Math.floor(dens.length * 0.95)] || 1;
const heatIdx = dens.map(v => r2(0.6 + 0.8 * Math.min(1, v / dMax)));
const heatOfChunk = new Float64Array(C); seoul.forEach((c, k) => { heatOfChunk[c] = heatIdx[k]; });
const R = ASSUME.shelterWalkM;
function grid(list) { const g = new Map(); list.forEach((f, k) => { const key = Math.floor(f.p[0] / R) + ',' + Math.floor(f.p[1] / R); (g.get(key) || g.set(key, []).get(key)).push(k); }); return g; }
function covered(gridMap, list, x, z, filt) {
  const gx = Math.floor(x / R), gz = Math.floor(z / R);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of gridMap.get((gx + a) + ',' + (gz + b)) || []) { const f = list[k]; if ((!filt || filt(f)) && Math.hypot(f.p[0] - x, f.p[1] - z) <= R) return true; }
  return false;
}
const gB = grid(shelterBase);
const heatCov = vuln.map(i => covered(gB, shelterBase, px[i], pz[i])), heatCovNight = vuln.map(i => covered(gB, shelterBase, px[i], pz[i], f => !DAY_OPEN.has(f.kind)));
const NIGHT_OPEN = new Set(['dong_office', 'library']); // intervention: community service centres and libraries open at night during heat warnings
const heatCovNightOpen = vuln.map(i => covered(gB, shelterBase, px[i], pz[i], f => NIGHT_OPEN.has(f.kind)));
const heatW = i => heatOfChunk[P.home[i]];
const unc = (cov) => vuln.reduce((s, i, k) => s + (cov[k] ? 0 : P.scale), 0), uncW = cov => vuln.reduce((s, i, k) => s + (cov[k] ? 0 : P.scale * heatW(i)), 0);
// greedy designation of bank branches (each covers uncovered vulnerable residents within R), weighted by heat
const uncovered = vuln.filter((i, k) => !heatCov[k]);
const bankSites = greedySites({
  k: ASSUME.maxBankShelters, cands: banks.map(b => b.p), weighted: true,
  cover: site => uncovered.filter(i => Math.hypot(px[i] - site[0], pz[i] - site[1]) <= R), w: i => P.scale * heatW(i),
}).map(s => { const b = banks.find(x => x.p === s.site); return { ll: ll5(...s.site), name: b?.name || '', dong: dongAt(...s.site), add: Math.round(s.gainN * P.scale), cum: Math.round(s.cumN * P.scale) }; });
const vulnCell = new Float64Array(seoul.length), uncCell = new Float64Array(seoul.length), sIdx = new Map(seoul.map((c, k) => [c, k]));
vuln.forEach((i, k) => { const j = sIdx.get(P.home[i]); vulnCell[j] += P.scale; if (!heatCov[k]) uncCell[j] += P.scale; });
const heat = {
  facts: { shelters: FACTS.seoulShelters.v },
  base: { vulnerable: Math.round(vuln.length * P.scale), uncovered: Math.round(unc(heatCov)), uncoveredNight: Math.round(unc(heatCovNight)), uncoveredNightOpen: Math.round(unc(heatCovNightOpen)), nightOpenSites: shelterBase.filter(f => NIGHT_OPEN.has(f.kind)).length, weighted: Math.round(uncW(heatCov)), shelters: shelterBase.length, banks: banks.length },
  shelters: shelterBase.map(f => [...ll5(...f.p), f.kind === 'hall' ? '' : f.name, f.kind]),
  cell: { vuln: Array.from(vulnCell, Math.round), unc: Array.from(uncCell, Math.round), heat: heatIdx },
  gu: W.guName.map((n, g) => { let v = 0, u = 0; seoul.forEach((c, k) => { if (W.gu[c] === g) { v += vulnCell[k]; u += uncCell[k]; } }); return { vuln: Math.round(v), unc: Math.round(u) }; }),
  banks: bankSites,
};
log('heat vulnerable', heat.base.vulnerable, 'uncovered', heat.base.uncovered, 'night', heat.base.uncoveredNight);

// ===================================================================================================================
// 3. Social isolation of older people living alone
// ===================================================================================================================
const alone = vuln; // 65+, one person household
const isolated = alone.filter(i => outTies[i] === 0), weak = alone.filter(i => outTies[i] <= 1);
const isoCell = new Float64Array(seoul.length), aloneCell = new Float64Array(seoul.length);
for (const i of alone) aloneCell[sIdx.get(P.home[i])] += P.scale;
for (const i of isolated) isoCell[sIdx.get(P.home[i])] += P.scale;
const seniorBase = dedup([...halls, ...pts(places.rows, ['senior', 'welfare'])], 25);
const gS = grid(seniorBase);
const isoUnreached = isolated.filter(i => !covered(gS, seniorBase, px[i], pz[i]));
// new community programme hubs: reach isolated residents within R not already near a senior centre; participation share
const hubCands = dedup([...pts(pub.rows, ['dong_office', 'library']), ...seoul.filter(c => W.cap.res[c] > 0).map(c => ({ p: [cx[c], cz[c]], name: '' }))], 150);
const hubSites = greedySites({
  k: ASSUME.maxNewSites, cands: hubCands.map(h => h.p), weighted: false,
  cover: site => isoUnreached.filter(i => Math.hypot(px[i] - site[0], pz[i] - site[1]) <= R),
}).map(s => { const h = hubCands.find(x => x.p === s.site); return { ll: ll5(...s.site), name: h?.name || '', dong: dongAt(...s.site), reach: Math.round(s.gainN * P.scale), add: Math.round(s.gainN * P.scale * ASSUME.hubParticipation), cum: Math.round(s.cumN * P.scale * ASSUME.hubParticipation) }; });
const tieHist = [0, 0, 0, 0, 0]; for (const i of alone) tieHist[Math.min(4, outTies[i])] += P.scale;
const lonely = {
  facts: { checkIn: FACTS.seoulCheckIn.v },
  base: { alone: Math.round(alone.length * P.scale), isolated: Math.round(isolated.length * P.scale), weak: Math.round(weak.length * P.scale), unreached: Math.round(isoUnreached.length * P.scale), centres: seniorBase.length, tieHist: tieHist.map(Math.round) },
  cell: { alone: Array.from(aloneCell, Math.round), iso: Array.from(isoCell, Math.round) },
  gu: W.guName.map((n, g) => { let a = 0, s = 0; seoul.forEach((c, k) => { if (W.gu[c] === g) { a += aloneCell[k]; s += isoCell[k]; } }); return { alone: Math.round(a), iso: Math.round(s) }; }),
  centres: seniorBase.map(f => [...ll5(...f.p), f.name]),
  sites: hubSites,
};
log('lonely alone', lonely.base.alone, 'isolated', lonely.base.isolated, 'unreached', lonely.base.unreached);

// ===================================================================================================================
// 4. Children's doctors
// ===================================================================================================================
const peds = dedup(pts(places.rows, ['pediatric']), 30), KR = ASSUME.clinicM;
const kidsList = []; for (let i = 0; i < P.N0; i++) if (P.age[i] < 10 && resIn(P.home[i])) kidsList.push(i);
const near = (x, z, list, r) => list.some(f => Math.hypot(f.p[0] - x, f.p[1] - z) <= r);
const kidCov = kidsList.map(i => near(px[i], pz[i], peds, KR)), kidsUnc = kidsList.filter((i, k) => !kidCov[k]);
const kidCands = dedup(seoul.filter(c => W.cap.res[c] > 0).map(c => ({ p: [cx[c], cz[c]] })), 10);
const clinicSites = greedySites({ k: ASSUME.maxNewSites, cands: kidCands.map(h => h.p), cover: site => kidsUnc.filter(i => Math.hypot(px[i] - site[0], pz[i] - site[1]) <= KR) })
  .map(s => ({ ll: ll5(...s.site), dong: dongAt(...s.site), add: Math.round(s.gainN * P.scale), cum: Math.round(s.cumN * P.scale) }));
const kidCell = new Float64Array(seoul.length), kidUncCell = new Float64Array(seoul.length);
kidsList.forEach((i, k) => { const j = sIdx.get(P.home[i]); kidCell[j] += P.scale; if (!kidCov[k]) kidUncCell[j] += P.scale; });
const kids = {
  base: { kids: Math.round(kidsList.length * P.scale), uncovered: Math.round(kidsUnc.length * P.scale), clinics: peds.length },
  clinics: peds.map(f => [...ll5(...f.p), f.name]),
  cell: { kids: Array.from(kidCell, Math.round), unc: Array.from(kidUncCell, Math.round) },
  gu: W.guName.map((n, g) => { let a = 0, u = 0; seoul.forEach((c, k) => { if (W.gu[c] === g) { a += kidCell[k]; u += kidUncCell[k]; } }); return { kids: Math.round(a), unc: Math.round(u) }; }),
  sites: clinicSites,
};
log('kids', kids.base.kids, 'beyond 1 km', kids.base.uncovered);

// ===================================================================================================================
// 5. Childcare: daycare seats near home (two step floating catchment, Luo and Wang 2003)
// ===================================================================================================================
const dcData = read('data/social/seoul-daycare-oa20300.json'), ageOff = read('data/social/korea-sigungu-age-2026-11.json');
const off04 = new Float64Array(W.G); // official 0-4 residents per district (resident registration 2026-11)
for (const r of ageOff.rows) if (r[0].startsWith('11') && r[0] !== '11000') { const g = W.guName.indexOf(r[1]); if (g >= 0) off04[g] = r[3]; }
const simKid = new Float64Array(seoul.length), simKidGu = new Float64Array(W.G);
for (let i = 0; i < P.N0; i++) if (P.age[i] < 5 && resIn(P.home[i])) { simKid[sIdx.get(P.home[i])]++; simKidGu[W.gu[P.home[i]]]++; }
const kid04 = seoul.map((c, k) => simKid[k] * (off04[W.gu[c]] / Math.max(1, simKidGu[W.gu[c]]))); // sim spread inside the district, official total
const sCap = new Float64Array(seoul.length), sPub = new Float64Array(seoul.length), sEnr = new Float64Array(seoul.length), sN = new Float64Array(seoul.length);
let dcOut = 0;
for (const [tx, tz, cap, enr, pub, n] of dcData.rows) { const c = W.idx.get(tx + ',' + tz), k = c === undefined ? undefined : sIdx.get(c); if (k === undefined) { dcOut += n; continue; } sCap[k] += cap; sEnr[k] += enr; sPub[k] += pub; sN[k] += n; }
const CR = ASSUME.daycareM, nbr = seoul.map(c => { const out = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (Math.hypot(a, b) * 500 > CR + 1) continue; const d = W.idx.get((W.cap.tx[c] + a) + ',' + (W.cap.tz[c] + b)); const k = d === undefined ? undefined : sIdx.get(d); if (k !== undefined) out.push(k); } return out; });
function fca(supply, add) { // add: Map cell -> extra seats
  const Rj = new Float64Array(seoul.length), A = new Float64Array(seoul.length);
  for (let j = 0; j < seoul.length; j++) { const s = supply[j] + (add?.get(j) || 0); if (!s) continue; let dem = 0; for (const k of nbr[j]) dem += kid04[k]; Rj[j] = dem > 0 ? s / dem : 0; }
  for (let k = 0; k < seoul.length; k++) { let a = 0; for (const j of nbr[k]) a += Rj[j]; A[k] = a; }
  return A;
}
const T = ASSUME.publicSeatTarget, gapOf = A => { let g = 0; for (let k = 0; k < seoul.length; k++) g += kid04[k] * Math.max(0, T - A[k]); return g; };
const aPub = fca(sPub), aTot = fca(sCap), gap0 = gapOf(aPub);
const careCands = seoul.map((c, k) => k).filter(k => kid04[k] > 0);
const careSites = greedySites({
  k: ASSUME.maxNewSites, cands: careCands, base: -gap0, keep: 150,
  prefilter: k => nbr[k].reduce((s, j) => s + kid04[j] * Math.max(0, T - aPub[j]), 0),
  gain: (k, chosen) => { const add = new Map(); for (const j of [...chosen, k]) add.set(j, (add.get(j) || 0) + ASSUME.newDaycareSeats); return -gapOf(fca(sPub, add)); },
}).map(s => ({ ll: ll5(cx[seoul[s.site]], cz[seoul[s.site]]), dong: dongAt(cx[seoul[s.site]], cz[seoul[s.site]]), add: Math.round(s.gain / T), cum: Math.round(s.cum / T) }));
const careGu = W.guName.map((n, g) => { let kd = 0, cap = 0, pub = 0, enr = 0, gp = 0; seoul.forEach((c, k) => { if (W.gu[c] !== g) return; kd += kid04[k]; cap += sCap[k]; pub += sPub[k]; enr += sEnr[k]; gp += kid04[k] * Math.max(0, T - aPub[k]); }); return { kids: Math.round(kd), cap: Math.round(cap), pub: Math.round(pub), enr: Math.round(enr), short: Math.round(gp / T) }; });
const sum = a => a.reduce((s, v) => s + v, 0);
const care = {
  base: { kids: Math.round(sum(kid04)), centres: sum(sN) + dcOut, cap: Math.round(sum(sCap)), pub: Math.round(sum(sPub)), enr: Math.round(sum(sEnr)), short: Math.round(gap0 / T), target: T, radius: CR, newSeats: ASSUME.newDaycareSeats },
  cell: { kids: kid04.map(Math.round), aPub: Array.from(aPub, v => Math.round(v * 100)), aTot: Array.from(aTot, v => Math.round(v * 100)), cap: Array.from(sCap), pub: Array.from(sPub) },
  gu: careGu, sites: careSites,
};
log('care kids 0-4', care.base.kids, 'seats', care.base.cap, 'public', care.base.pub, 'children short of a public seat', care.base.short);

// ===================================================================================================================
// 6. Commuting burden (home chunk to work chunk of every simulated worker) and housing near jobs
// ===================================================================================================================
const WORKER_ROLES = new Set([0, 5, 6]);
const tripMin = dM => dM <= ASSUME.walkMaxM ? dM / ASSUME.walkKmh * 0.06 : ASSUME.transitAccessMin + dM * ASSUME.transitDetour / ASSUME.transitKmh * 0.06;
const workers = []; for (let i = 0; i < P.N0; i++) if (WORKER_ROLES.has(P.role[i]) && resIn(P.home[i]) && P.work[i] < C) workers.push(i);
const legM = (a, b) => a === b ? ASSUME.sameChunkM : Math.hypot(cx[a] - cx[b], cz[a] - cz[b]);
const tOld = new Float32Array(workers.length); workers.forEach((i, k) => { tOld[k] = tripMin(legM(P.home[i], P.work[i])); });
const cmCell = new Float64Array(seoul.length), cmN = new Float64Array(seoul.length), cmGu = new Float64Array(W.G), cmGuN = new Float64Array(W.G), cmLongGu = new Float64Array(W.G);
let tSum = 0, nLong = 0; const hist = new Array(8).fill(0);
workers.forEach((i, k) => { const t = tOld[k], j = sIdx.get(P.home[i]), g = W.gu[P.home[i]]; tSum += t; cmCell[j] += t; cmN[j]++; cmGu[g] += t; cmGuN[g]++; if (t > 60) { nLong++; cmLongGu[g]++; } hist[Math.min(7, Math.floor(t / 10))]++; });
// housing near jobs: a new complex of H homes in a job rich chunk; long commuters (> longMin) working within R km move in
const byWork = new Map(); workers.forEach((i, k) => { if (tOld[k] <= ASSUME.longCommuteMin) return; const w = P.work[i]; (byWork.get(w) || byWork.set(w, []).get(w)).push(k); });
const moved = new Set(), cap1 = Math.round(ASSUME.newHomes / P.scale), RR = Math.ceil(ASSUME.nearJobM / 500);
const jobCands = seoul.filter(c => W.cap.jobs[c] > 0).sort((a, b) => W.cap.jobs[b] - W.cap.jobs[a]).slice(0, 300);
const homeSites = [];
let cumSave = 0;
for (let step = 0; step < ASSUME.maxNewSites; step++) {
  let best = null;
  for (const s of jobCands) {
    if (homeSites.some(h => h.c === s)) continue;
    const sv = [];
    for (let a = -RR; a <= RR; a++) for (let b = -RR; b <= RR; b++) {
      const w = W.idx.get((W.cap.tx[s] + a) + ',' + (W.cap.tz[s] + b)); if (w === undefined) continue;
      if (Math.hypot(cx[w] - cx[s], cz[w] - cz[s]) > ASSUME.nearJobM) continue;
      for (const k of byWork.get(w) || []) { if (moved.has(k)) continue; const d = tOld[k] - tripMin(legM(s, w)); if (d > 0) sv.push([d, k]); }
    }
    sv.sort((x, y) => y[0] - x[0]); const take = sv.slice(0, cap1), v = take.reduce((q, x) => q + x[0], 0);
    if (!best || v > best.v) best = { c: s, v, take };
  }
  if (!best || best.v <= 0) break;
  for (const [, k] of best.take) moved.add(k);
  const hoursDay = best.v * 2 * P.scale / 60; cumSave += hoursDay;
  homeSites.push({ c: best.c, ll: ll5(cx[best.c], cz[best.c]), dong: dongAt(cx[best.c], cz[best.c]), movers: Math.round(best.take.length * P.scale), saveH: Math.round(hoursDay), cum: Math.round(cumSave), minEach: r1(best.v / Math.max(1, best.take.length)) });
}
const econ = read('public/data/economy/base.json'), rentMeasured = read('research/seoulsim/data/economy-kr.json').rent.guRatio;
const rentGu = W.guName.map(n => { const g = econ.guNames.indexOf(n); return g >= 0 ? { r: econ.gu[g].rentRatio, m: !!econ.gu[g].rentMeasured } : null; });
const pearsonR = (x, y) => { const n = x.length, mx = sum(x) / n, my = sum(y) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c || 1); };
const mGu = W.guName.map((n, g) => cmGu[g] / Math.max(1, cmGuN[g]));
const measured = W.guName.map((n, g) => g).filter(g => rentGu[g]?.m);
const commute = {
  base: { workers: Math.round(workers.length * P.scale), mean: r1(tSum / workers.length), long: Math.round(nLong * P.scale), longShare: r3(nLong / workers.length), hoursDay: Math.round(tSum * 2 * P.scale / 60), hist: hist.map(v => Math.round(v * P.scale)), newHomes: ASSUME.newHomes },
  cell: { min: seoul.map((c, k) => cmN[k] ? r1(cmCell[k] / cmN[k]) : 0) },
  gu: W.guName.map((n, g) => ({ min: r1(mGu[g]), long: Math.round(cmLongGu[g] * P.scale), rent: rentGu[g] ? Math.round(econ.oneRoom0 * rentGu[g].r / 1000) * 1000 : null, rentM: !!rentGu[g]?.m })),
  rentR: measured.length > 3 ? r2(pearsonR(measured.map(g => rentGu[g].r), measured.map(g => mGu[g]))) : null, rentN: measured.length,
  sites: homeSites.map(({ c, ...s }) => s),
};
// validation against official statistics: Seoul Survey 2025 commute time by district, registered older people living alone 2025
const svy = read('data/social/seoul-commute-survey-2025.json'), aloneOff = read('data/social/seoul-alone-elderly-2025.json');
const gOf = n => W.guName.indexOf(n);
const under30 = workers.reduce((s, i, k) => s + (tOld[k] < 30 ? 1 : 0), 0) / workers.length;
commute.valid = {
  src: svy.source, survey: svy.seoul, sim: { mean: commute.base.mean, under30: r3(under30), over60: commute.base.longShare },
  rGu: r2(pearsonR(svy.rows.map(r => r[1]), svy.rows.map(r => mGu[gOf(r[0])]))),
  rGuOver60: r2(pearsonR(svy.rows.map(r => r[3]), svy.rows.map(r => cmLongGu[gOf(r[0])] / Math.max(1, cmGuN[gOf(r[0])])))),
};
lonely.valid = {
  src: aloneOff.source, official: aloneOff.total, sim: lonely.base.alone,
  rGu: r2(pearsonR(aloneOff.rows.map(r => r[1]), aloneOff.rows.map(r => lonely.gu[gOf(r[0])].alone))),
};
log('valid commute', JSON.stringify(commute.valid.sim), 'survey', JSON.stringify(svy.seoul), 'r gu', commute.valid.rGu, 'r over60', commute.valid.rGuOver60, '| alone sim', lonely.base.alone, 'official', aloneOff.total, 'r gu', lonely.valid.rGu);
log('commute mean', commute.base.mean, 'min, over 60 min', commute.base.long, 'rent vs commute r', commute.rentR, 'n', commute.rentN);

// ===================================================================================================================
// 7. Flash floods: low lying homes near small streams at night, and how far the nearest safe shelter is
// ===================================================================================================================
const tiles = new Map();
const tileOf = (x, z) => { const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz; if (!tiles.has(k)) { const f = path.join(ROOT, `public/chunks/height_${tx}_${tz}.bin`); const b = fs.existsSync(f) ? fs.readFileSync(f) : null; tiles.set(k, b && decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1)); } return tiles.get(k); };
const hAt = (x, z) => { const t = tileOf(x, z); if (!t) return NaN; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.max(0, Math.min(t.n - 1, Math.round(fx))), j = Math.max(0, Math.min(t.n - 1, Math.round(fz))); return t.heights[j * t.n + i]; };
const han = read('public/data/han-river.json').spine.map(([lat, lon, w]) => [...xz(lat, lon), w]);
const nearHan = (x, z) => han.some(([hx, hz, w]) => Math.hypot(hx - x, hz - z) < w / 2 + 400);
const ww = read('data/social/overture-waterways.json').rows.map(([lat, lon]) => xz(lat, lon)).filter(([x, z]) => inSeoulBox([x, z]) && !nearHan(x, z));
const WG = 250, wGrid = new Map(); ww.forEach(([x, z], k) => { const key = Math.floor(x / WG) + ',' + Math.floor(z / WG); (wGrid.get(key) || wGrid.set(key, []).get(key)).push(k); });
const wLevel = ww.map(([x, z]) => hAt(x, z));
// height above the nearest stream (HAND, Renno et al. 2008) for sample points: 16 per chunk
function hand(x, z) {
  const gx = Math.floor(x / WG), gz = Math.floor(z / WG), RW = Math.ceil(ASSUME.streamReachM / WG); let best = Infinity, lv = NaN;
  for (let a = -RW; a <= RW; a++) for (let b = -RW; b <= RW; b++) for (const k of wGrid.get((gx + a) + ',' + (gz + b)) || []) { const d = Math.hypot(ww[k][0] - x, ww[k][1] - z); if (d < best) { best = d; lv = wLevel[k]; } }
  return best <= ASSUME.streamReachM ? hAt(x, z) - lv : Infinity;
}
const handS = seoul.map(() => new Float32Array(16)), elev = new Float64Array(seoul.length);
seoul.forEach((c, k) => { let e = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const x = W.cap.tx[c] * 500 + 62.5 + a * 125, z = W.cap.tz[c] * 500 + 62.5 + b * 125; e += hAt(x, z); handS[k][a * 4 + b] = hand(x, z); } elev[k] = e / 16; });
// residents at home at night; older people (75+) and children (under 10) need help to evacuate
const nightRes = new Float64Array(seoul.length), nightWeak = new Float64Array(seoul.length);
for (let i = 0; i < P.N0; i++) { if (!resIn(P.home[i])) continue; const k = sIdx.get(P.home[i]); nightRes[k] += P.scale; if (P.age[i] >= 75 || P.age[i] < 10) nightWeak[k] += P.scale; }
// one parameter calibrated: the HAND threshold is set so that the exposed share of residents equals the share of Seoul
// semi-basement homes inside the 100 mm per hour flood projection (15,102 of 202,741); districts are then checked against
// the independent list of districts with repeated flooding
const lowAt = th => seoul.map((c, k) => { let n = 0; for (const v of handS[k]) if (v < th) n++; return n / 16; });
const shareAt = th => { const l = lowAt(th); let e = 0, t = 0; seoul.forEach((c, k) => { e += nightRes[k] * l[k]; t += nightRes[k]; }); return e / t; };
const targetShare = FACTS.semiBasement.flood100 / FACTS.semiBasement.v;
let lo = -20, hi = 20; for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (shareAt(m) < targetShare) lo = m; else hi = m; }
const handTh = r2((lo + hi) / 2), lowShare = Float64Array.from(lowAt(handTh));
log('flood HAND threshold', handTh, 'm, exposed share', r3(shareAt(handTh)), 'target', r3(targetShare), 'at 0', r3(shareAt(0.01)));
const expo = seoul.map((c, k) => nightRes[k] * lowShare[k]), expoWeak = seoul.map((c, k) => nightWeak[k] * lowShare[k]);
// safe shelters: schools and public buildings standing above the flood line (HAND >= handLowM)
const schools = read('data/places/overture-schools.json').rows.map(([lat, lon, , name]) => ({ p: xz(lat, lon), name, kind: 'school' })).filter(f => inSeoulBox(f.p));
const shelterF = [...schools, ...pts(pub.rows, ['dong_office', 'gu_office', 'library', 'health_center'])].filter(f => hand(f.p[0], f.p[1]) >= handTh);
const FR = ASSUME.evacWalkM, fG = (() => { const g = new Map(); shelterF.forEach((f, k) => { const key = Math.floor(f.p[0] / FR) + ',' + Math.floor(f.p[1] / FR); (g.get(key) || g.set(key, []).get(key)).push(k); }); return g; })();
const nearShelter = (x, z) => { const gx = Math.floor(x / FR), gz = Math.floor(z / FR); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of fG.get((gx + a) + ',' + (gz + b)) || []) if (Math.hypot(shelterF[k].p[0] - x, shelterF[k].p[1] - z) <= FR) return true; return false; };
const weakLow = []; for (let i = 0; i < P.N0; i++) { if (!resIn(P.home[i]) || !(P.age[i] >= 75 || P.age[i] < 10)) continue; const k = sIdx.get(P.home[i]); if (lowShare[k] > 0 && rp() < lowShare[k] && !nearShelter(px[i], pz[i])) weakLow.push(i); }
const evacCands = dedup([...pts(pub.rows, ['dong_office', 'library']), ...pts(places.rows, ['senior', 'welfare'])].filter(f => hand(f.p[0], f.p[1]) >= handTh), 80);
const evacSites = greedySites({ k: ASSUME.maxNewSites, cands: evacCands.map(f => f.p), cover: site => weakLow.filter(i => Math.hypot(px[i] - site[0], pz[i] - site[1]) <= FR) })
  .map(s => { const f = evacCands.find(x => x.p === s.site); return { ll: ll5(...s.site), name: f?.name || '', dong: dongAt(...s.site), add: Math.round(s.gainN * P.scale), cum: Math.round(s.cumN * P.scale) }; });
const floodGu = W.guName.map((n, g) => { let e = 0, w = 0; seoul.forEach((c, k) => { if (W.gu[c] === g) { e += expo[k]; w += expoWeak[k]; } }); return { expo: Math.round(e), weak: Math.round(w) }; });
// check against the Seoul Institute list of districts with repeated flooding of semi-basement homes (2010 to 2014 traces)
const repeatTop = FACTS.semiBasement.repeatTop;
const expoRank = W.guName.map((n, g) => g).sort((a, b) => floodGu[b].expo - floodGu[a].expo).map(g => W.guName[g]);
const hit = repeatTop.filter(n => expoRank.slice(0, 8).includes(n));
const semiRisk = Math.round(FACTS.semiBasement.v * sum(expo) / sum(nightRes)); // assumes semi-basement homes are spread like residents
const flood = {
  base: { exposed: Math.round(sum(expo)), weak: Math.round(sum(expoWeak)), weakFar: Math.round(weakLow.length * P.scale), shelters: shelterF.length, waterPts: ww.length, semi: FACTS.semiBasement.v, semiLow: semiRisk, hand: handTh, target: r3(targetShare), walk: FR },
  cell: { low: Array.from(lowShare, v => Math.round(v * 100)), expo: expo.map(Math.round), elev: Array.from(elev, v => Math.round(v)) },
  gu: floodGu, top8: expoRank.slice(0, 8), check: { list: repeatTop, hit, src: FACTS.semiBasement.src },
  shelters: shelterF.map(f => [...ll5(...f.p)]),
  sites: evacSites,
};
log('flood exposed', flood.base.exposed, 'weak', flood.base.weak, 'weak beyond walk', flood.base.weakFar, 'top8', expoRank.slice(0, 8).join(','), 'hit', hit.join(','));

// Output -------------------------------------------------------------------------------------------------------------
const out = {
  v: 1, engine: ENGINE_VERSION, agents: AGENTS, days: DAYS, seed: SEED, scale: r2(P.scale),
  note: '가상 서울 시민(합성 인구)의 하루 동선과 관계망으로 사회문제를 재고 해결책을 비교한 시뮬레이션 결과입니다. 모형 추정이며 실제 행정 통계가 아닙니다.',
  origin: { lat: O.lat, lon: O.lon, kx: r2(O.kx), kz: O.kz }, gus: W.guName, cells, ems, heat, lonely, kids, care, commute, flood,
  assume: ASSUME, facts: FACTS,
  sources: [
    '시설 위치: Overture Maps (CDLA-Permissive-2.0, 일부 OpenStreetMap ODbL), scripts/fetch-overture-social-places.py',
    '생활인구: 서울 열린데이터광장 생활인구 2025 (합성 인구 보정)',
    ...Object.values(FACTS).map(f => f.src),
  ],
};
// 게임용 압축: 지점 목록은 이름 없이 정수 차분, 고립 거점은 쉼터 목록의 번호로 (쉼터에 다 들어 있다)
const pubOut = { ...out, heat: { ...heat }, lonely: { ...lonely }, kids: { ...kids }, flood: { ...flood } };
{
  const hp = packPts(heat.shelters.map(f => [f[0], f[1], f[3]])), pos = new Map();
  hp.order.forEach((src, j) => pos.set(heat.shelters[src][0] + ',' + heat.shelters[src][1], j));
  const ci = lonely.centres.map(c => pos.get(c[0] + ',' + c[1]));
  pubOut.heat.shelters = hp;
  pubOut.lonely.centres = ci.every(v => v !== undefined) ? { ref: 'heat.shelters', i: ci.sort((x, y) => x - y) } : packPts(lonely.centres.map(c => [c[0], c[1]]));
  pubOut.kids.clinics = packPts(kids.clinics.map(c => [c[0], c[1]]));
  pubOut.flood.shelters = packPts(flood.shelters);
  for (const o of [hp, pubOut.kids.clinics, pubOut.flood.shelters, pubOut.lonely.centres]) delete o.order;
}
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(pubOut));
// 시민 대화와 휴대폰 앱이 쓰는 칸별 요약 (실험실을 열지 않아도 이것만 받는다)
const cellsOut = { v: 1, origin: out.origin, gus: out.gus, cells,
  f: { emsMin: ems.cell.arr, heatUncovered: heat.cell.unc, isolated: lonely.cell.iso, kidsUncovered: kids.cell.unc, careKids: care.cell.kids, aPub: care.cell.aPub, commuteMin: commute.cell.min, floodLow: flood.cell.low, floodExposed: flood.cell.expo } };
fs.writeFileSync(OUT_JSON.replace('seoul-social.json', 'seoul-social-cells.json'), JSON.stringify(cellsOut));
log('wrote', path.relative(ROOT, OUT_JSON), (fs.statSync(OUT_JSON).size / 1024).toFixed(0) + ' KB');

// Report -------------------------------------------------------------------------------------------------------------
const num = v => Math.round(v).toLocaleString('en-US');
const topGu = (arr, key, n = 5) => arr.map((g, i) => [W.guName[i], g[key]]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([n, v]) => `${n} ${num(v)}`).join(', ');
const md = `# Social problem lab

Generated by \`npm run sim:social\` (research/seoulsim/social.mjs). Engine ${ENGINE_VERSION}, ${num(AGENTS)} resident agents
(1 agent = ${P.scale.toFixed(1)} people), ${DAYS} simulated days, seed ${SEED}. The game shows the same numbers in the
사회문제 실험실 window (Shift+U).

The simulated city is used as a testbed: where people actually are hour by hour (calibrated to the 2025 Seoul living
population), who lives alone, and who has ties outside the household. Each problem below has a baseline measured on the
synthetic population and a ranked list of interventions with their simulated effect. Facility locations come from open
map data (Overture Maps), which misses many real facilities; the numbers are therefore *model estimates for comparing
options*, not official statistics. Assumptions are listed at the end with their basis.

## 1. Cardiac arrest: getting help in time

- Yearly cases (Seoul, 119 transported): ${num(cases)} (${FACTS.seoulOhca.src}).
- Dispatch points: all ${fireList.length} Seoul 119 safety centres (${c119.source.split(',')[0]}). Emergency departments used: ${erList.length} (open map data, name based).
- Validation: simulated case demand per district vs real 119 ambulance dispatches per district (${num(valid.dispatches)} dispatches, OA-22849): r = ${valid.rDemand} (resident count alone: r = ${valid.rResidents}).
- Simulated mean ambulance arrival: **${ems0.arrMean.toFixed(1)} min**, cases reached within 8 min: **${pct(ems0.within8)}**.
- Survival model: ${ASSUME.survivalModel}. Scale calibrated so the baseline equals ${pct(FACTS.ohcaSurvival.v)} (${FACTS.ohcaSurvival.src}). The baseline uses the national rate because no Seoul rate is published in that release, so Seoul survival is probably understated.
- Sanity check: modelled survival with bystander CPR is ${cprRatio.toFixed(2)} times survival without it; the registry reports ${(FACTS.survivalByCpr.v[0] / FACTS.survivalByCpr.v[1]).toFixed(2)} times (${FACTS.survivalByCpr.v.map(pct).join(' vs ')}, ${FACTS.survivalByCpr.src}). The registry ratio is observational and confounded, so the model's CPR effect is, if anything, conservative.
- Slowest districts (mean arrival, min): ${ems.gu.map((g, i) => [W.guName[i], g.arr]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => `${n} ${v}`).join(', ')}.

| Intervention | Lives saved per year (model) |
|---|---:|
${emsSites.slice(0, 5).map((s, k) => `| New 119 safety centre #${k + 1} near ${s.dong} | +${s.add} (total ${s.lives}) |`).join('\n')}
${cprCurve.map(c => `| Bystander CPR rate ${pct(c.v)} | ${c.lives >= 0 ? '+' : ''}${c.lives} |`).join('\n')}
${appCurve.map(c => `| Citizen responder app, ${pct(c.v)} of adults enrolled | ${c.lives >= 0 ? '+' : ''}${c.lives} |`).join('\n')}

Finding: ${finding}

## 2. Heat waves: older people living alone and cooling shelters

- Residents 65+ living alone (synthetic population): **${num(heat.base.vulnerable)}**.
- Shelters modelled: ${shelterBase.length}: ${halls.length} senior halls (경로당) from the official Seoul list OA-15052 geocoded by address, plus senior and welfare centres, libraries, community service centres, district offices and health centres from open map data. Seoul designates about ${num(FACTS.seoulShelters.v)} cooling shelters (${FACTS.seoulShelters.src}); the official shelter list is an API without a file download, so it is approximated by these facility types.
- Beyond a ${R} m walk of any mapped shelter: **${num(heat.base.uncovered)}**; at night (only places open late): **${num(heat.base.uncoveredNight)}**.
- Most uncovered by district: ${topGu(heat.gu, 'unc')}.
- Night: no modelled shelter is open late, so every older person living alone is without a night shelter. Opening the ${heat.base.nightOpenSites} community service centres and libraries at night during heat warnings would leave ${num(heat.base.uncoveredNightOpen)} beyond a ${R} m walk.
- Designating bank branches as shelters (greedy, heat weighted): first 10 cover ${num(bankSites[9]?.cum || 0)} more people, first 30 cover ${num(bankSites[29]?.cum || 0)}.

## 3. Isolation: older people living alone without ties

- 65+ living alone: ${num(lonely.base.alone)}; with **no tie outside the household** in the simulated week: **${num(lonely.base.isolated)}** (${pct(lonely.base.isolated / lonely.base.alone)}); at most one tie: ${num(lonely.base.weak)}.
- Validation: registered older people living alone in 2025 (Seoul statistics DT_201004_F030013): ${num(lonely.valid.official)}; synthetic population ${num(lonely.valid.sim)} (${pct(lonely.valid.sim / lonely.valid.official)} of it, the census based household synthesis misses part of the registered single elderly). By district r = ${lonely.valid.rGu}.
- Of the isolated, beyond ${R} m of any senior hall or senior or welfare centre: ${num(lonely.base.unreached)}.
- Most isolated by district: ${topGu(lonely.gu, 'iso')}.
- New community programme hubs (greedy, participation ${pct(ASSUME.hubParticipation)} assumed): first 10 hubs bring about ${num(hubSites[9]?.cum || 0)} isolated people into a group.
- Seoul's check-in service supports about ${num(FACTS.seoulCheckIn.v)} households (${FACTS.seoulCheckIn.src}); the simulated isolated group is ${num(lonely.base.isolated)} people.

## 4. Children's doctors

- Children under 10: ${num(kids.base.kids)}; beyond ${KR} m of a mapped pediatric clinic: **${num(kids.base.uncovered)}** (${peds.length} clinics in the map data, real count is higher).
- Most uncovered by district: ${topGu(kids.gu, 'unc')}.
- First 10 new clinic sites would bring ${num(clinicSites[9]?.cum || 0)} children within ${KR} m.

## 5. Childcare seats near home

- Children aged 0 to 4: ${num(care.base.kids)} (resident registration 2026-11, spread inside each district by the synthetic population).
- Daycare centres in operation: ${num(care.base.centres)} with ${num(care.base.cap)} places, ${num(care.base.pub)} of them public, ${num(care.base.enr)} enrolled (official Seoul list OA-20300, 2026-12-11).
- Access is measured with the two step floating catchment method (Luo and Wang 2003, ${care.base.radius} m catchment). Children counted short: those living where public places per child fall below ${care.base.target}, weighted by the gap: **${num(care.base.short)}**.
- Most short by district: ${topGu(care.gu, 'short')}.
- New public centres of ${care.base.newSeats} places (greedy): the first 10 close the gap for about ${num(careSites[9]?.cum || 0)} children.

## 6. Commuting and homes near jobs

- Simulated Seoul residents who work in Seoul: ${num(commute.base.workers)}; mean one way trip **${commute.base.mean} min** (door to door model, see assumptions), over 60 min: ${num(commute.base.long)} (${pct(commute.base.longShare)}). For comparison, Statistics Korea reported 83.2 min for a round trip in the capital region in 2023 (Newsis 2023-12-20).
- Longest by district: ${W.guName.map((n, g) => [n, commute.gu[g].min]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => n + ' ' + v).join(', ')} min.
- Validation (Seoul Survey 2025, commuters and students, one way): survey mean ${commute.valid.survey.mean} min, under 30 min ${pct(commute.valid.survey.under30)}, over 60 min ${pct(commute.valid.survey.over60)}; model (workers) ${commute.valid.sim.mean} min, ${pct(commute.valid.sim.under30)}, ${pct(commute.valid.sim.over60)}. District means r = ${commute.valid.rGu}, share over 60 min r = ${commute.valid.rGuOver60}.
- Rent and commute: across the ${commute.rentN} districts with a measured one room rent, rent ratio vs mean commute r = ${commute.rentR} (cheaper rent, longer trips).
- A complex of ${num(ASSUME.newHomes)} homes near jobs, filled by long commuters who work within ${ASSUME.nearJobM / 1000} km: best sites ${homeSites.slice(0, 3).map(s => `${s.dong} (${num(s.saveH)} hours a day saved)`).join(', ')}.

## 7. Flash floods and night evacuation

- Flood prone points: within ${ASSUME.streamReachM} m of a stream or drain (Overture/OSM waterways, ${num(flood.base.waterPts)} points, Han river banks left out because of levees) and below a height above that stream (HAND). The threshold (${flood.base.hand} m against the DEM at the mapped stream line, which sits above the water surface where streams are covered or embanked) is the single calibrated parameter: it makes the exposed share of residents equal ${pct(flood.base.target)}, the share of semi-basement homes inside Seoul's 100 mm per hour flood projection (${FACTS.semiBasement.src}).
- Residents at home at night in flood prone parts: ${num(flood.base.exposed)}; aged 75+ or under 10: ${num(flood.base.weak)}; of those beyond a ${flood.base.walk} m walk from a school or public building above the flood line: **${num(flood.base.weakFar)}**.
- Check: districts with repeated flooding (2010 to 2014 traces) ${flood.check.list.join(', ')}; ${flood.check.hit.length} of them are in the model's top 8 by exposure (${flood.top8.join(', ')}); a random top 8 would hold 1.6 on average.
- First 10 extra night evacuation points (greedy over community centres, libraries, senior and welfare centres above the flood line, to be opened at night during heavy rain warnings) bring ${num(evacSites[9]?.cum || 0)} people within ${flood.base.walk} m.

## Assumptions

${Object.entries(ASSUME).filter(([k]) => !Array.isArray(ASSUME[k]) || k === 'ohcaRateByAge').map(([k, v]) => `- \`${k}\`: ${JSON.stringify(v)}${ASSUME.why[k] ? ' (' + ASSUME.why[k] + ')' : ''}`).filter(l => !l.includes('`why`')).join('\n')}

## Facts used

${Object.values(FACTS).map(f => `- ${f.label}: ${f.v} (${f.src})`).join('\n')}

## Limits and next data

- 119 safety centres and senior halls are official lists; emergency departments, pediatric clinics, banks and libraries come from open map data and are incomplete. The official cooling shelter (OA-21065), hospital (OA-20337) and emergency room (OA-20338) sets are API only and need an API key.
- Travel uses straight line distance times a detour factor and two speed regimes, not the road graph.
- Isolation is measured on simulated ties in one week; real isolation also depends on phone contact and family outside Seoul.
- The heat index is a building intensity proxy, not measured land surface temperature.
`;
fs.writeFileSync(OUT_MD, md + '\n## References\n\nLiterature and official sources for this layer: [REFERENCES.md](REFERENCES.md). Audit of 2026-12-11: [AUDIT-2026-12.md](AUDIT-2026-12.md).\n');
log('wrote', path.relative(ROOT, OUT_MD));
