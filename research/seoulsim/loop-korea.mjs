#!/usr/bin/env node
// SeoulSim national coupled loop: the yearly cycle of loop.mjs for all of Korea (17 provinces, 228 si-gun-gu).
//
//   year y:  korea.mjs province demography (births, deaths, marriages, moves between provinces, aging)
//        ->  economy (public/economy/econ-core.js on public/data/economy/national.json, 17 provinces by 16
//            industries, 52 weeks): household demand and labour demand per province follow the province population
//            (assumption, same coupling as the Seoul loop); the national tax rise lowers disposable income through
//            incomeTaxScale = 1 + 3 x tax (assumption: income tax is about a third of central revenue)
//        ->  national government (public/gov/gov-nation.js on public/data/gov/korea-gov.json): every si-gun-gu's
//            population follows its province; service loads, satisfaction and approval per si-gun-gu and province
//        ->  news of the year (economy events, births and ageing, the most common complaint, policy changes)
//        ->  opinion sample: synthetic adults in every province (count by population, age from the province's
//            projected age shares, employment from the province's job change). Priors on three national topics come
//            from the province's satisfaction, its job change and the person's age and role (assumed gradients,
//            estimated); then 12 rounds of bounded confidence talk (Deffuant, society/diffusion.mjs) over ties
//            inside the province plus ties to other provinces drawn from the fitted migration OD, and a national
//            media pull toward the year's top story
//        ->  policy rule for year y+1 (stylised, documented below; not a claim about how Korea decides).
//
// Deterministic for a fixed seed. Writes out/loop/loop-korea-<seed>.json and docs/research/LOOP-KOREA.md.
//   node research/seoulsim/loop-korea.mjs [--years 6] [--agents 100000] [--sample 3000] [--seed 1] [--no-doc]
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, rngFor } from './engine.mjs';
import { runKorea, loadKoreaTargets } from './korea.mjs';
import * as econ from '../../public/economy/econ-core.js';
import { evaluateNation, NSERVICES, NSECTORS, NDEFAULT, NCOMPLAINT } from '../../public/gov/gov-nation.js';
import { deffuant, mediaPull, opinionStats } from './society/diffusion.mjs';

export const LOOP_KOREA_VERSION = '0.1.0';
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r3 = v => Math.round(v * 1000) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Stylised national policy rule (assumption)
export const KRULE = { repealBelow: 0.4, shareStep: 0.02, localStep: 0.02, localMax: 0.1, jobsUnemployment: 3.5, jobsSupport: 0.5, subsidyWon: 300000, agree: 0.25, rest: 2, eps: 0.4 };
// Starting scenario: central revenue +3% by tax rise, the default budget split and balance weight
export const START_NATION = { tax: 0.03 };
export const NTOPICS = [
  { id: 'tax', label: '증세로 복지 재원 마련' },
  { id: 'local', label: '지방으로 재정 이전 확대' },
  { id: 'jobs', label: '지역 일자리 지원' },
];
const CAPITAL = new Set(['서울', '인천', '경기']);

// Province index (korea-targets order) of a korea-gov.json unit. 전남광주통합특별시: its 구 are Gwangju, the rest Jeonnam.
export function provOfUnit(u, provinces) {
  const s = u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short;
  return provinces.indexOf(s);
}

// Synthetic opinion sample for one year (exported for tests)
export function nationalSample(n, snap, provinces, od, seed, year) {
  const r = rngFor(seed, 'ksample', year), tot = snap.prov.reduce((a, p) => a + p.pop, 0), people = [];
  provinces.forEach((name, p) => {
    const pp = snap.prov[p], k = Math.max(12, Math.round(n * pp.pop / tot)), old = pp.share65 / Math.max(0.01, 1 - pp.share0to14);
    for (let j = 0; j < k; j++) {
      const age = r() < old ? 65 + Math.floor(r() * 25) : 19 + Math.floor(r() * 46);
      people.push({ id: people.length, prov: p, name, age, role: age >= 65 ? 'retiree' : r() < 0.68 ? 'worker' : r() < 0.4 ? 'self_employed' : 'other', traits: { openness: r(), agreeableness: r(), conscientiousness: r() } });
    }
  });
  // ties: 6 inside the province, 1 to another province drawn from the migration OD row (fitted gravity)
  const byP = provinces.map((_, p) => people.filter(a => a.prov === p)), edges = [];
  for (const a of people) {
    const own = byP[a.prov];
    for (let t = 0; t < 3; t++) { const b = own[Math.floor(r() * own.length)]; if (b !== a) edges.push([a.id, b.id]); }
    if (od && r() < 0.5) {
      const row = od[a.prov] || []; let s = 0; for (let q = 0; q < row.length; q++) if (q !== a.prov) s += row[q];
      let u = r() * s, q = 0; for (; q < row.length; q++) { if (q === a.prov) continue; if ((u -= row[q]) <= 0) break; }
      const other = byP[Math.min(q, provinces.length - 1)]; if (other?.length) edges.push([a.id, other[Math.floor(r() * other.length)].id]);
    }
  }
  return { people, edges };
}

export async function runLoopKorea(opt = {}) {
  const years = opt.years ?? 6, agents = opt.agents ?? 100000, seed = opt.seed ?? 1, n = opt.sample ?? 3000, rounds = opt.rounds ?? 8;
  const kt = loadKoreaTargets(), provinces = kt.provinces;
  const K = runKorea({ agents, years, seed }, kt), base = K.years[0];
  const B0 = read('public/data/economy/national.json'), KG = read('public/data/gov/korea-gov.json');
  const est = econ.initState(B0), Sx = B0.sectors.length, unitProv = KG.units.map(u => provOfUnit(u, provinces));
  const bix = provinces.map(p => B0.gus.indexOf(p));
  let pol = { ...NDEFAULT, share: { ...NDEFAULT.share }, ...START_NATION }, econPatch = {}, lastTo = [];
  const out = { version: LOOP_KOREA_VERSION, seed, agents, sample: n, rounds, years: [], rule: KRULE, start: START_NATION, provinces };
  for (let y = 0; y < years; y++) {
    const t0 = Date.now(), snap = K.years[y], ratio = provinces.map((_, p) => snap.prov[p].pop / base.prov[p].pop);
    // 1. economy: demand and labour demand per province follow the province population
    const B = { ...B0, D0: B0.D0.slice(), E0: B0.E0.slice() };
    provinces.forEach((_, p) => { const g = bix[p], k = ratio[p]; if (g < 0) return; for (let s = 0; s < Sx; s++) { const i = g * Sx + s, h = B0.hhShare[i]; B.D0[i] = B0.D0[i] * (h * k + (1 - h)); B.E0[i] = B0.E0[i] * (h * k + (1 - h)); } });
    const epol = { ...econ.policyAt(B, [], 0), ...econPatch, incomeTaxScale: r3(1 + 3 * pol.tax) }, events = [];
    for (let w = 0; w < 52; w++) { econ.step(B, est, epol, 'korea-loop' + seed); events.push(...econ.weekEvents(B, est, w)); }
    const ind = econ.indicators(B, est);
    const jobsChg = provinces.map((_, p) => { const g = bix[p]; let e = 0, e0 = 0; for (let s = 0; s < Sx; s++) { e += est.E[g * Sx + s]; e0 += B0.E0[g * Sx + s]; } return (e / e0 - 1) * 100; });
    // 2. national government: si-gun-gu population follows its province
    const Kg = { ...KG, units: KG.units.map((u, i) => ({ ...u, pop: Math.round(u.pop * (unitProv[i] >= 0 ? ratio[unitProv[i]] : 1)) })) };
    const ev = evaluateNation(Kg, pol), complaints = {};
    ev.units.forEach(u => { if (u.top) complaints[u.top] = (complaints[u.top] || 0) + Kg.units.find(x => x.name === u.name && x.sido === u.sido).pop; });
    const topComplaint = Object.entries(complaints).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null;
    const provSat = provinces.map(() => [0, 0]); ev.units.forEach((u, i) => { const p = unitProv[i]; if (p >= 0) { provSat[p][0] += u.sat * Kg.units[i].pop; provSat[p][1] += Kg.units[i].pop; } });
    const satP = provSat.map(([a, b]) => (b ? a / b : ev.nation.sat));
    // 3. news
    const news = [], big = events.filter(e => e.type !== 'price').sort((a, b) => Math.abs(b.value) - Math.abs(a.value) || a.id.localeCompare(b.id)).slice(0, 2);
    big.forEach(e => news.push(e.text.replace(/\.$/, '')));
    news.push(`올해 물가는 1년 전보다 ${ind.cpiYoY.toFixed(1)}% 올랐고 실업률은 ${ind.unemployment.toFixed(1)}%다`);
    news.push(`올해 전국에서 아기가 ${snap.births.toLocaleString('ko-KR')}명 태어났고 65세 이상이 ${(snap.share65 * 100).toFixed(1)}%가 됐다`);
    if (topComplaint) news.push(`전국에서 가장 많은 사람이 불만을 말한 것은 ${NCOMPLAINT[topComplaint] || topComplaint}이다`);
    const worst = jobsChg.map((v, p) => [v, p]).sort((a, b) => a[0] - b[0])[0];
    news.push(`일자리가 가장 많이 줄어든 곳은 ${provinces[worst[1]]}(${worst[0].toFixed(1)}%)이다`);
    // 4. opinion sample
    const { people, edges } = nationalSample(n, snap, provinces, K.od, seed, snap.year), r = rngFor(seed, 'kop', snap.year);
    const prior = {
      tax: a => 0.05 - pol.tax * 3 + (a.role === 'retiree' ? 0.25 : 0) + (a.age < 40 ? -0.1 : 0) + (a.traits.openness - 0.5) * 0.6 + (60 - satP[a.prov]) / 60,
      local: a => (CAPITAL.has(a.name) ? -0.35 : 0.3) + (60 - satP[a.prov]) / 40 + (a.traits.agreeableness - 0.5) * 0.4,
      jobs: a => (ind.unemployment - 3) * 0.3 - jobsChg[a.prov] * 0.15 + (a.role === 'worker' || a.role === 'self_employed' ? 0.15 : -0.05),
    };
    const X = Object.fromEntries(NTOPICS.map(t => [t.id, people.map(a => clamp(prior[t.id](a) + (r() - 0.5) * 0.8, -1, 1))]));
    const start = Object.fromEntries(NTOPICS.map(t => [t.id, opinionStats(X[t.id], edges)]));
    // media pull toward the top story: a complaint story favours the matching shift, job losses favour job support
    const media = { tax: topComplaint === 'tax' ? -0.6 : topComplaint === 'welfare' ? 0.4 : 0, local: topComplaint && topComplaint !== 'tax' ? 0.3 : 0, jobs: worst[0] < 0 ? 0.6 : 0 };
    let talks = 0;
    for (let k = 0; k < rounds; k++) {
      for (const [i, j] of edges) {
        if (r() > 0.2) continue; talks++;
        for (const t of NTOPICS) { const [xa, xb] = deffuant(X[t.id][i], X[t.id][j], people[i].traits, people[j].traits, { eps: KRULE.eps }); X[t.id][i] = xa; X[t.id][j] = xb; }
      }
      for (const t of NTOPICS) if (media[t.id]) for (let i = 0; i < people.length; i++) if (r() < 0.2) X[t.id][i] = mediaPull(X[t.id][i], media[t.id], people[i].traits);
    }
    const sup = Object.fromEntries(NTOPICS.map(t => [t.id, r3(X[t.id].filter(x => x >= KRULE.agree).length / people.length)]));
    const supProv = Object.fromEntries(NTOPICS.map(t => [t.id, provinces.map((_, p) => { const ids = people.filter(a => a.prov === p); return r3(ids.filter(a => X[t.id][a.id] >= KRULE.agree).length / Math.max(1, ids.length)); })]));
    const end = Object.fromEntries(NTOPICS.map(t => [t.id, opinionStats(X[t.id], edges)]));
    // 5. policy rule for next year
    const decisions = [], prev = { ...pol, share: { ...pol.share } }, nm = id => NSECTORS.find(s => s[0] === id)[1];
    if (pol.tax > 0 && sup.tax < KRULE.repealBelow) { pol.tax = 0; decisions.push(`증세 철회 (지지 ${Math.round(sup.tax * 100)}%)`); }
    const sec = topComplaint && (NSERVICES.find(s => s[0] === topComplaint)?.[2] || (topComplaint === 'soc' ? 'soc' : topComplaint === 'welfare' ? 'welfare' : null));
    if (sec) {
      // take from the largest sector that did not receive money in the last KRULE.rest years (stops two sectors trading the same points back and forth)
      const from = NSECTORS.map(s => s[0]).filter(s => s !== sec && !lastTo.includes(s)).sort((a, b) => pol.share[b] - pol.share[a])[0];
      const d = Math.min(KRULE.shareStep, pol.share[from] - 0.02); pol.share[from] -= d; pol.share[sec] += d;
      lastTo = [sec, ...lastTo].slice(0, KRULE.rest); decisions.push(`예산 ${(d * 100).toFixed(0)}%p를 ${nm(from)}에서 ${nm(sec)}(으)로`);
    } else if (topComplaint === 'tax' && pol.tax > 0) { pol.tax = r3(Math.max(0, pol.tax - 0.01)); decisions.push('세금 부담 불만으로 증세 폭 1%p 축소'); }
    if (sup.local >= 0.5 && pol.local < KRULE.localMax) { pol.local = r3(pol.local + KRULE.localStep); decisions.push(`지방 이전 재원 비중 ${Math.round((KG.nation.localShare0 + pol.local) * 100)}%로 확대`); }
    if (!econPatch.smallBizSubsidy && ind.unemployment > KRULE.jobsUnemployment && sup.jobs >= KRULE.jobsSupport) { econPatch = { ...econPatch, smallBizSubsidy: KRULE.subsidyWon }; decisions.push('소상공인 월 30만원 지원 시작'); }
    out.years.push({
      year: snap.year, ms: Date.now() - t0,
      population: { pop: snap.pop, births: snap.births, deaths: snap.deaths, tfr: snap.tfr, share65: snap.share65, movers: snap.betweenProvinceMovers, prov: snap.prov.map(p => p.pop) },
      economy: { unemployment: r3(ind.unemployment), cpiYoY: r3(ind.cpiYoY), meanWageMonth: Math.round(ind.meanWageMonth), events: events.length, jobsChangePct: jobsChg.map(v => +v.toFixed(2)), incomeTaxScale: epol.incomeTaxScale, subsidy: epol.smallBizSubsidy || 0 },
      government: { sat: ev.nation.sat, approval: ev.nation.approval, sido: ev.sido.map(s => ({ name: s.name, sat: s.sat })), topComplaint, policy: prev },
      news, opinion: { people: people.length, ties: edges.length, talks, support: sup, supportByProvince: supProv, sd: Object.fromEntries(NTOPICS.map(t => [t.id, [r3(start[t.id].sd), r3(end[t.id].sd)]])) },
      decisions,
    });
    if (!opt.quiet) console.log(`[loop-korea] ${snap.year}: pop ${snap.pop.toLocaleString('en')}, unemployment ${ind.unemployment.toFixed(2)}%, satisfaction ${ev.nation.sat}, support tax ${sup.tax} local ${sup.local} jobs ${sup.jobs}, decisions: ${decisions.join('; ') || 'none'} (${Date.now() - t0} ms)`);
  }
  return out;
}

export function loopKoreaDoc(L) {
  const rows = L.years.map(y => `| ${y.year} | ${y.population.pop.toLocaleString('en')} | ${(y.population.share65 * 100).toFixed(1)} | ${y.population.births.toLocaleString('en')} | ${y.economy.unemployment} | ${y.economy.cpiYoY} | ${y.government.sat} | ${y.government.policy.tax} | ${(y.government.policy.local).toFixed(2)} | ${y.opinion.support.tax} | ${y.opinion.support.local} | ${y.opinion.support.jobs} | ${y.decisions.join('; ') || 'none'} |`).join('\n');
  const last = L.years[L.years.length - 1], P = L.provinces;
  const prov = P.map((p, i) => `| ${p} | ${L.years[0].population.prov[i].toLocaleString('en')} | ${last.population.prov[i].toLocaleString('en')} | ${last.economy.jobsChangePct[i]} | ${last.opinion.supportByProvince.local[i]} | ${last.opinion.supportByProvince.jobs[i]} |`).join('\n');
  return `# SeoulSim national coupled loop

Generated by \`node research/seoulsim/loop-korea.mjs\` (loop ${L.version}, seed ${L.seed}, ${L.agents.toLocaleString('en')} demography agents, opinion sample ${L.sample.toLocaleString('en')}). Code: \`research/seoulsim/loop-korea.mjs\`.

Each simulated year runs the province demography (korea.mjs), 52 weeks of the national economy (17 provinces by 16
industries), the national government model over 228 si-gun-gu, the year's news and an opinion sample of synthetic
adults in every province, then a stylised rule sets next year's policy. Starting scenario: central revenue +${L.start.tax * 100}% by a tax rise.
Policy rule (assumption, for experiments): repeal the tax rise when fewer than ${L.rule.repealBelow * 100}% support it, move
${L.rule.shareStep * 100} points of the budget toward the most common complaint (weighted by population) but never take
from a sector that received money in the last ${L.rule.rest} years, raise the local transfer share by ${L.rule.localStep * 100} points when at least
half support it, and start a small business subsidy when unemployment exceeds ${L.rule.jobsUnemployment}% and at least half support job support.

| Year | Population | 65+ % | Births | Unemployment % | CPI y/y % | Satisfaction | Tax rise | Local transfer shift | Support: tax | Support: local | Support: jobs | Decisions for next year |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
${rows}

## Provinces, first and last year

| Province | Population ${L.years[0].year} | Population ${last.year} | Jobs change % (last year) | Support: local | Support: jobs |
|---|---:|---:|---:|---:|---:|
${prov}

Support is the share of the sample at 0.25 or above on the [-1, 1] opinion scale after ${L.rounds} rounds of talk (bounded confidence eps ${L.rule.eps}).
Couplings that are assumptions: demand and labour demand per province scale with the province population; si-gun-gu
population follows its province; the tax rise reaches households through incomeTaxScale; opinion priors are assumed
gradients (capital region against transfers, low satisfaction for change, job losses for job support). Use this to
see the modules respond to each other across the country, not as a forecast.

## News the sample heard, first and last year

${L.years[0].news.map(t => '- ' + t).join('\n')}

${L.years.length > 1 ? last.news.map(t => '- ' + t).join('\n') : ''}
`;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const L = await runLoopKorea({ years: +arg('--years', 6), agents: +arg('--agents', 100000), sample: +arg('--sample', 3000), seed: +arg('--seed', 1) });
  const dir = path.join(ROOT, 'out/loop'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `loop-korea-${L.seed}.json`), JSON.stringify(L, null, 1));
  if (!argv.includes('--no-doc')) fs.writeFileSync(path.join(ROOT, 'docs/research/LOOP-KOREA.md'), loopKoreaDoc(L));
  console.log('wrote out/loop' + (argv.includes('--no-doc') ? '' : ' and docs/research/LOOP-KOREA.md'));
}
