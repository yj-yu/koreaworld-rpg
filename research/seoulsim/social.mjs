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
import { greedySites, emsSurvival, ASSUME, FACTS } from '../../public/social/social-model.js';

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

// Output -------------------------------------------------------------------------------------------------------------
const out = {
  v: 1, engine: ENGINE_VERSION, agents: AGENTS, days: DAYS, seed: SEED, scale: r2(P.scale),
  note: '가상 서울 시민(합성 인구)의 하루 동선과 관계망으로 사회문제를 재고 해결책을 비교한 시뮬레이션 결과입니다. 모형 추정이며 실제 행정 통계가 아닙니다.',
  origin: { lat: O.lat, lon: O.lon, kx: r2(O.kx), kz: O.kz }, gus: W.guName, cells, ems, heat, lonely, kids,
  assume: ASSUME, facts: FACTS,
  sources: [
    '시설 위치: Overture Maps (CDLA-Permissive-2.0, 일부 OpenStreetMap ODbL), scripts/fetch-overture-social-places.py',
    '생활인구: 서울 열린데이터광장 생활인구 2025 (합성 인구 보정)',
    ...Object.values(FACTS).map(f => f.src),
  ],
};
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(out));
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
- Survival model: ${ASSUME.survivalModel}. Scale calibrated so the baseline equals ${pct(FACTS.ohcaSurvival.v)} (${FACTS.ohcaSurvival.src}).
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
- Of the isolated, beyond ${R} m of any senior hall or senior or welfare centre: ${num(lonely.base.unreached)}.
- Most isolated by district: ${topGu(lonely.gu, 'iso')}.
- New community programme hubs (greedy, participation ${pct(ASSUME.hubParticipation)} assumed): first 10 hubs bring about ${num(hubSites[9]?.cum || 0)} isolated people into a group.
- Seoul's check-in service supports about ${num(FACTS.seoulCheckIn.v)} households (${FACTS.seoulCheckIn.src}); the simulated isolated group is ${num(lonely.base.isolated)} people.

## 4. Children's doctors

- Children under 10: ${num(kids.base.kids)}; beyond ${KR} m of a mapped pediatric clinic: **${num(kids.base.uncovered)}** (${peds.length} clinics in the map data, real count is higher).
- Most uncovered by district: ${topGu(kids.gu, 'unc')}.
- First 10 new clinic sites would bring ${num(clinicSites[9]?.cum || 0)} children within ${KR} m.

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
fs.writeFileSync(OUT_MD, md);
log('wrote', path.relative(ROOT, OUT_MD));
