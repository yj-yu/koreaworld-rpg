#!/usr/bin/env node
// SeoulSim governance layer: administrative units (city, 25 districts, dongs), public services with capacity from
// open facility data and demand from the simulated population, the city budget, policy levers run as
// counterfactual simulations, and a citizen satisfaction model.
//
//   node research/seoulsim/governance.mjs [--agents 100000] [--days 3] [--seeds 1,2]
//
// Writes public/data/gov/seoul-gov.json (read by the in-game dashboard, public/gov/gov.js) and
// docs/research/GOVERNANCE.md (methods and policy experiment results). Deterministic for fixed arguments.
// The satisfaction and budget formulas live in public/gov/gov-model.js and are shared with the game.
import fs from 'node:fs';
import path from 'node:path';
import { loadInputs, world, synthesize, calibrate, assignDestinations, formGroups, simulate, ROOT, ENGINE_VERSION } from './engine.mjs';
import { detectSeoulDistrictStrict, SEOUL_ORIGIN } from '../../src/districts.js';
import { NO_CHUNK } from '../../scripts/lib/citizen-sim.mjs';
import { SERVICES, SECTORS, GROUPS, DEFAULT_POLICY, evaluate, compare, COMPLAINT, LOAD_WORD } from '../../public/gov/gov-model.js';

const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const AGENTS = +arg('--agents', 100000), DAYS = +arg('--days', 3), SEEDS = arg('--seeds', '1,2').split(',').map(Number);
const WFH = [0, 0.15, 0.3, 0.45];
// Housing supply counterfactual: 15% more homes in six job rich districts, residents drawn from the rest of the city
const HOUSING = { mul: 1.15, gus: ['11110', '11140', '11440', '11560', '11650', '11680'] };
const OUT_JSON = path.join(ROOT, 'public/data/gov/seoul-gov.json'), OUT_MD = path.join(ROOT, 'docs/research/GOVERNANCE.md');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r1 = v => Math.round(v * 10) / 10;

// Anchors with sources. Everything else is a model assumption (see gov-model.js).
const CITY = {
  name: '서울특별시',
  budget0: 48.0407e12, budgetSrc: '서울시 2025년 예산안 48조 407억원 (서울시 발표, 2024-10-31 보도)',
  fareRevenue0: 2.5e12, fareSrc: '지하철과 시내버스 연간 운임 수입 규모를 2조 5천억원으로 둔 모형 가정 (추정)',
};

const inputs = loadInputs();
const W = world(inputs), G = W.G, codes = W.gus, names = W.guName;
const guOf = (lat, lon) => { const d = detectSeoulDistrictStrict(lat, lon); const g = d ? codes.indexOf(d.code) : -1; return g; };

// 1. Facilities (capacity) per district ------------------------------------------------------------------
const fac = Array.from({ length: G }, () => ({ police_hq: 0, police: 0, fire: 0, hospital: 0, health_center: 0, school: 0, station: 0, dong_office: 0, gu_office: 0, library: 0 }));
const ps = read('data/gov/overture-public-services.json');
for (const [kind, , lat, lon] of ps.rows) { const g = guOf(lat, lon); if (g >= 0 && kind in fac[g]) fac[g][kind]++; }
const em = read('public/data/seoul-emergency.json');
for (const [, lat, lon] of em.hospitals) { const g = guOf(lat, lon); if (g >= 0) fac[g].hospital++; }
for (const [, lat, lon] of em.fire) { const g = guOf(lat, lon); if (g >= 0) fac[g].fire++; }
for (const [lat, lon] of read('data/places/overture-schools.json').rows) { const g = guOf(lat, lon); if (g >= 0) fac[g].school++; }
const stations = read('public/data/subway-stations.json').stations;
const stScore = new Float64Array(G);
for (const s of stations) { const g = guOf(s.lat, s.lon); if (g >= 0) { fac[g].station++; stScore[g] += 1 + 0.5 * Math.max(0, (s.lines?.length || 1) - 1); } }
// capacity units per service (column order = SERVICES); +0.5 keeps a district with no mapped facility finite
const capOf = g => {
  // Floors: every district has its own district office and public health centre (Regional Public Health Act), and is
  // assumed to have at least one police station and one fire station even when the open map data misses them.
  const f = { ...fac[g], police_hq: Math.max(1, fac[g].police_hq), fire: Math.max(1, fac[g].fire), health_center: Math.max(1, fac[g].health_center), gu_office: Math.max(1, fac[g].gu_office) };
  return [f.police_hq * 4 + f.police, f.fire, f.hospital + 2 * f.health_center, f.school, stScore[g] + 1, f.dong_office + 3 * f.gu_office, f.library].map(v => v + 0.5);
};

// 2. Dongs: nearest listed dong of the same district for every chunk ------------------------------------------
const dongs = read('public/data/seoul-dongs.json');
const dongOf = new Int16Array(W.C).fill(-1);
for (let c = 0; c < W.C; c++) {
  const g = W.gu[c]; if (g < 0) continue;
  let best = -1, bd = Infinity;
  dongs.forEach((d, k) => { if (d.gu !== names[g]) return; const e = (d.lat - W.lat[c]) ** 2 + ((d.lon - W.lon[c]) * 0.79) ** 2; if (e < bd) { bd = e; best = k; } });
  dongOf[c] = best;
}

// 3. Simulation runs -----------------------------------------------------------------------------------------
function runScenario(seed, { wfh = 0, homeMul = null, A = null }) {
  const P = synthesize(W, inputs, { seed, agents: AGENTS, homeMul });
  let cal = null;
  if (A) { P.A.set(A); assignDestinations(W, P, {}); } else cal = calibrate(W, P, inputs, {});
  formGroups(W, P, inputs.targets);
  const S = simulate(W, P, inputs, { days: DAYS, startDow: 0, wfh });
  return { P, S, cal };
}
const util = a => a < 20 ? 0.8 : a < 65 ? 1 : 2.8; // relative health care use by age (assumed)
function measure(P, S) {
  const nd = Math.max(1, S.dayCount.wd), sc = P.scale;
  const dem = Array.from({ length: G }, () => new Float64Array(SERVICES.length));
  const grp = Array.from({ length: G }, () => GROUPS.map(() => [0, 0, 0, 0, 0])); // n, commute n, commute min sum, transit sum, kids sum
  const dongRes = new Float64Array(dongs.length);
  const kidsHH = new Uint8Array(P.hhStart.length);
  for (let i = 0; i < P.N0; i++) if (P.age[i] < 18 && P.hh[i] >= 0) kidsHH[P.hh[i]] = 1;
  for (let i = 0; i < P.N0; i++) {
    const g = W.gu[P.home[i]]; if (g < 0) continue;
    const a = P.age[i], d = dem[g];
    d[2] += util(a) * sc; if (a >= 6 && a <= 18) d[3] += sc; d[5] += sc; d[6] += sc * (1 + (a >= 6 && a <= 24 ? 1.5 : 0));
    if (a >= 65) d[1] += 1.5 * sc;
    if (dongOf[P.home[i]] >= 0) dongRes[dongOf[P.home[i]]] += sc;
    const row = grp[g][P.role[i]]; row[0] += sc; row[4] += P.hh[i] >= 0 && kidsHH[P.hh[i]] ? sc : 0;
    if (P.work[i] !== NO_CHUNK) {
      const km = Math.hypot(W.cap.tx[P.home[i]] - W.cap.tx[P.work[i]], W.cap.tz[P.home[i]] - W.cap.tz[P.work[i]]) * 0.5;
      const min = 12 + km * 1.35 / 24 * 60; // door to door: 12 min access plus 1.35 x straight line at 24 km/h (assumed)
      row[1] += sc; row[2] += sc * min; row[3] += sc * (km > 1.2 ? 0.66 : 0.15);
    } else row[3] += sc * 0.3;
  }
  for (let g = 0; g < G; g++) {
    const pr = S.presence.wd[g]; let mean = 0, night = 0;
    for (let h = 0; h < 24; h++) mean += pr[h] / nd / 24;
    for (const h of [20, 21, 22, 23, 0, 1]) night += pr[h] / nd / 6;
    dem[g][0] = 0.7 * mean + 0.3 * night; dem[g][1] += mean;
    let t = 0; for (let b = 0; b < G; b++) { t += S.od[g * G + b] + (b !== g ? S.od[b * G + g] : 0); }
    dem[g][4] = t / nd;
  }
  return { dem, grp, dongRes };
}
const avg = list => list[0].map((_, i) => list.reduce((s, x) => s + x[i], 0) / list.length);
const t0 = Date.now(), base = [], wfhRuns = WFH.map(() => []), housing = [];
for (const seed of SEEDS) {
  const b = runScenario(seed, {});
  console.log(`seed ${seed}: calibrated (nrmse14 ${b.cal.at(-1).nrmse14}) ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
  const mb = measure(b.P, b.S); base.push(mb); wfhRuns[0].push(mb);
  const A = Float64Array.from(b.P.A);
  for (let k = 1; k < WFH.length; k++) { const r = runScenario(seed, { wfh: WFH[k], A }); wfhRuns[k].push(measure(r.P, r.S)); console.log(`seed ${seed}: wfh ${WFH[k]} ${((Date.now() - t0) / 1e3).toFixed(0)} s`); }
  const hm = Object.fromEntries(HOUSING.gus.map(c => [c, HOUSING.mul]));
  const h = runScenario(seed, { homeMul: hm, A }); housing.push(measure(h.P, h.S)); console.log(`seed ${seed}: housing ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
}
const meanDem = (runs, g) => avg(runs.map(m => Array.from(m.dem[g]))).map(v => Math.round(v));
const meanGrp = (runs, g) => GROUPS.map((_, r) => {
  const s = avg(runs.map(m => m.grp[g][r]));
  return [Math.round(s[0]), s[1] ? r1(s[2] / s[1]) : 0, s[0] ? +(s[3] / s[0]).toFixed(3) : 0, s[0] ? +(s[4] / s[0]).toFixed(3) : 0];
});
const dongMean = avg(base.map(m => Array.from(m.dongRes)));

// 4. Bake ---------------------------------------------------------------------------------------------------------
const lp = inputs.living;
// 500 m district lookup grid for the game (chunk cells of the sim world): one character per cell, '.' = outside Seoul
function districtGrid() {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let c = 0; c < W.C; c++) if (W.gu[c] >= 0) { x0 = Math.min(x0, W.cap.tx[c]); x1 = Math.max(x1, W.cap.tx[c]); z0 = Math.min(z0, W.cap.tz[c]); z1 = Math.max(z1, W.cap.tz[c]); }
  const w = x1 - x0 + 1, h = z1 - z0 + 1, a = new Array(w * h).fill('.');
  for (let c = 0; c < W.C; c++) if (W.gu[c] >= 0) a[(W.cap.tz[c] - z0) * w + W.cap.tx[c] - x0] = String.fromCharCode(97 + W.gu[c]);
  return { lon0: SEOUL_ORIGIN.lon, lat0: SEOUL_ORIGIN.lat, dlon: 500 / SEOUL_ORIGIN.kx, dlat: 500 / SEOUL_ORIGIN.kz, tx0: x0, tz0: z0, w, h, s: a.join('') };
}
function center(code) { const g = codes.indexOf(code); let sx = 0, sz = 0, n = 0; for (let c = 0; c < W.C; c++) if (W.gu[c] === g) { sx += W.lat[c]; sz += W.lon[c]; n++; } return { lat: +(sx / n).toFixed(5), lon: +(sz / n).toFixed(5) }; }
const SEOUL_LL = Object.fromEntries(codes.map(c => [c, center(c)]));
const D = {
  schema: 'koop-gov/1', estimated: true,
  note: '모형 결과입니다. 시설 위치와 생활인구는 공개 데이터, 수요와 만족도, 예산 배분은 SeoulSim 합성 인구로 계산한 추정치입니다. 실존 정치인, 정당과 무관한 가상 시정입니다.',
  engine: ENGINE_VERSION, agents: AGENTS, days: DAYS, seeds: SEEDS,
  sources: [
    '생활인구: 서울 열린데이터광장 OA-15439 자치구 단위 2025',
    '시설: Overture Maps places 2026-11-18.0 (경찰, 소방, 병원, 보건소, 주민센터, 도서관, 학교), 지하철역 OSM과 Wikidata',
    CITY.budgetSrc,
  ],
  city: CITY,
  services: SERVICES, sectors: SECTORS, groups: GROUPS,
  scen: { wfh: WFH, housing: HOUSING },
  grid: districtGrid(),
  gus: codes.map((code, g) => {
    const d = SEOUL_LL[code];
    return {
      code, name: names[g], lat: d?.lat, lon: d?.lon,
      pop: { night: Math.round(lp.tot[code].wd[3]), day: Math.round(lp.tot[code].wd[14]) },
      fac: fac[g], cap: capOf(g).map(r1),
      dem: { wfh: WFH.map((_, k) => meanDem(wfhRuns[k], g)), housing: meanDem(housing, g) },
      grp: { base: meanGrp(base, g), housing: meanGrp(housing, g) },
      dongs: dongs.map((x, k) => [x, k]).filter(([x]) => x.gu === names[g]).map(([x, k]) => [x.name, Math.round(dongMean[k]), x.lat, x.lon]),
    };
  }),
};
fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(D));

// 5. Experiments and report -----------------------------------------------------------------------------------------
const base0 = evaluate(D, DEFAULT_POLICY);
const EXP = [
  ['재택근무 15%', { wfh: 0.15 }], ['재택근무 30%', { wfh: 0.3 }], ['재택근무 45%', { wfh: 0.45 }],
  ['대중교통 요금 20% 인하', { fare: -0.2 }], ['대중교통 요금 20% 인상', { fare: 0.2 }],
  ['지방세 5% 인상, 늘어난 돈은 기존 비율로', { tax: 0.05 }], ['지방세 5% 인하', { tax: -0.05 }],
  ['직주근접 주택 공급 (6개 구 주택 15% 증가)', { housing: 1 }],
  ['취약 지역 우선 배분 (형평 1.0)', { equity: 1 }],
  ['교통 예산 +5%p, 행정 문화 -5%p', { share: { transit: 0.31, admin: 0.09 } }],
  ['보건 예산 +5%p, 교통 -5%p', { share: { health: 0.25, transit: 0.21 } }],
];
const pct = v => (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + '%';
const sg = v => (v >= 0 ? '+' : '') + v.toFixed(2);
const rows = EXP.map(([label, p]) => {
  const c = compare(D, p), order = c.gus.map((g, i) => [g.sat, g.name]).sort((a, b) => a[0] - b[0]);
  return `| ${label} | ${sg(c.city.sat)} | ${pct(c.city.approval)} | ${sg(c.city.commuteMin)} | ${pct(c.city.transit)} | ${(c.city.revenue / 1e12).toFixed(2)} | ${order.at(-1)[1]} ${sg(order.at(-1)[0])} | ${order[0][1]} ${sg(order[0][0])} |`;
});
const svcHead = SERVICES.map(s => s[1]).join(' | ');
const guRows = base0.gus.map((g, i) => `| ${g.name} | ${D.gus[i].pop.night.toLocaleString('en')} | ${D.gus[i].pop.day.toLocaleString('en')} | ${g.load.map(v => v.toFixed(2)).join(' | ')} | ${g.sat.toFixed(1)} | ${(g.approval * 100).toFixed(0)}% | ${g.top ? COMPLAINT[g.top] : '없음'} |`);
const facRows = codes.map((c, g) => `| ${names[g]} | ${fac[g].police_hq} | ${fac[g].police} | ${fac[g].fire} | ${fac[g].hospital} | ${fac[g].health_center} | ${fac[g].school} | ${fac[g].station} | ${fac[g].dong_office} | ${fac[g].library} |`);
const md = `# Governance and policy simulation

Generated by \`node research/seoulsim/governance.mjs --agents ${AGENTS} --days ${DAYS} --seeds ${SEEDS.join(',')}\` (SeoulSim engine ${ENGINE_VERSION}).
The in-game dashboard (Shift+I, or the 시정 app on the phone) reads the same baked file, \`public/data/gov/seoul-gov.json\`,
and recomputes every number below with the same code (\`public/gov/gov-model.js\`) while the player moves policy sliders.

This is a fictional city administration for play and for counterfactual comparison. It names no real politician or
party, and its satisfaction index is a model output, not a survey.

## What is modelled

| Layer | Content | Source or status |
|---|---|---|
| Administrative units | Seoul (si), 25 districts (gu), ${dongs.length} listed dongs | District boundaries and dong points already in the game |
| Facilities (capacity) | police stations and posts, fire and rescue centres, hospitals, public health centres, schools, subway stations, dong offices, public libraries | Overture Maps places 2026-11-18.0, subway from OSM and Wikidata. Points inside each district only |
| Demand | presence by hour and weekday trips from the simulated population, residents by age | SeoulSim (${AGENTS.toLocaleString('en')} resident agents, ${DAYS} weekdays, seeds ${SEEDS.join(', ')}), calibrated to OA-15439 living population |
| Budget | ${CITY.budgetSrc}; sector split ${SECTORS.map(([id, n]) => `${n} ${Math.round(DEFAULT_POLICY.share[id] * 100)}%`).join(', ')} | Total is the published figure, the split is a game assumption |
| Policy levers | remote work, transit fare, local tax, housing supply, budget shares, equity weighting | Remote work and housing are re-simulated; the rest act through the formulas in gov-model.js |
| Satisfaction | per district and citizen group: service load, commute time, fares and taxes | Model index (0 to 100); approval assumes a within-group spread of 15 points |

Load index: demand divided by capacity, relative to the Seoul average under the default policy (1.00 = average,
above 1.25 crowded). Capacity units: police station 4, police post 1, hospital 1, health centre 2, district office 3,
transfer station 1 + 0.5 per extra line. Fare elasticity ${-0.3} (Paulley et al. 2006 order of magnitude). Budget
money buys capacity with exponent 0.7. All of these are assumptions stated so they can be changed and rerun.

## Facilities found per district

| District | Police stations | Police posts | Fire and rescue | Hospitals | Health centres | Schools | Subway stations | Dong offices | Libraries |
|---|---|---|---|---|---|---|---|---|---|
${facRows.join('\n')}

Counts are what the open map data has, not official registers. Police posts and fire stations in particular are incomplete in Overture, so the capacity model assumes at least one police station, fire station, district office and health centre per district.

## Baseline (default policy)

City satisfaction ${base0.city.sat}, approval ${(base0.city.approval * 100).toFixed(1)}%, mean one way commute ${base0.city.commuteMin} min (workers and students).

| District | Night pop. (03h) | Day pop. (14h) | ${svcHead} | Satisfaction | Approval | Main complaint |
|---|---|---|${SERVICES.map(() => '---|').join('')}---|---|---|
${guRows.join('\n')}

## Policy experiments

Differences against the default policy. Remote work and housing come from separate simulation runs (same seeds, the
district attraction factors of the calibrated baseline are kept fixed so only the policy changes).

| Policy | Satisfaction | Approval | Commute (min) | Transit trips | Revenue (trillion won) | Largest change | Smallest change |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}

Reading: remote work lowers daytime demand in the business districts and shortens average commutes, so satisfaction
rises most where commuters live. Housing near jobs shortens commutes but raises service load in the receiving
districts, so their own satisfaction can fall while the city average rises. Equity weighting moves capacity without
adding money, so it trades the best served districts against the worst served ones.

## Limits

No mode choice inside the engine (fares act through an elasticity), no land prices or rents, facility capacity is
counted rather than staffed, and the tax lever does not change behaviour. Separate layers add the economy, population
change and news; this layer reads only the simulated population and the open facility data.
`;
fs.writeFileSync(OUT_MD, md + '\n## References\n\nLiterature and official sources for this layer: [REFERENCES.md](REFERENCES.md). Audit of 2026-12-11: [AUDIT-2026-12.md](AUDIT-2026-12.md).\n');
console.log(`wrote ${path.relative(ROOT, OUT_JSON)} (${(fs.statSync(OUT_JSON).size / 1024).toFixed(1)} KB) and ${path.relative(ROOT, OUT_MD)} in ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
console.log('baseline city', base0.city);
