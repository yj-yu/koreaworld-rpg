#!/usr/bin/env node
// SeoulSim coupled loop: population, daily life, economy, city government, news and the AI society in one
// yearly cycle, so that each module's output becomes another module's input.
//
//   year y:  demography.mjs (births, deaths, marriages, moves, aging; frozen rates after the calibration year)
//        ->  engine.mjs daily life of the year y population (schedules, contacts, tie network), remote work share
//            from the current city policy
//        ->  economy (public/economy/econ-core.js weekly macro loop, 52 weeks): household demand and labour demand per
//            district scale with the district population (assumption), remote work and business policy from the city
//        ->  city government (public/gov/gov-model.js): service demand scales with district population, health
//            demand with the 65+ share, school demand with the 0 to 14 share; satisfaction and approval per group
//        ->  news of the year (economy events, demography milestones, service complaints, policy changes)
//        ->  AI society tier (society/index.mjs): a connected sample hears the news, talks, and forms opinions on the
//            year's policy topics, with priors from their group's satisfaction in their own district
//        ->  policy rule for year y+1 (documented below): unpopular policies are repealed, the budget drifts toward
//            the most common complaint, a small business subsidy starts when unemployment is high and supported.
//
// The policy rule is a stylised decision model for experiments, not a claim about how Seoul decides.
// Everything is deterministic for a fixed seed. Writes out/loop/loop-<seed>.json and docs/research/LOOP.md.
//
//   node research/seoulsim/loop.mjs [--years 5] [--agents 60000] [--society 200] [--seed 1] [--no-doc]
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadInputs, simulate, buildNetwork, rngFor, ROLE_NAMES } from './engine.mjs';
import { runDemography, toEnginePopulation } from './demography.mjs';
import * as econ from '../../public/economy/econ-core.js';
import { evaluate, SERVICES, SECTORS, DEFAULT_POLICY as GOV0, COMPLAINT } from '../../public/gov/gov-model.js';
import { runSociety } from './society/index.mjs';
import { RuleBrain, brainFrom } from './society/llm.mjs';

export const LOOP_VERSION = '0.1.0';
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r3 = v => Math.round(v * 1000) / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Stylised policy rule (assumption): see the header
export const RULE = { repealBelow: 0.4, shareStep: 0.02, rest: 2, subsidyUnemployment: 3.5, subsidyWon: 300000, subsidySupport: 0.5 };
// The scenario that starts the loop: in year 1 the city raises public transit fares by 10% and lets 15% of workers
// work from home on any weekday (both policy levers of gov-model.js).
export const START_POLICY = { fare: 0.1, wfh: 0.15 };

export async function runLoop(opt = {}) {
  const years = opt.years ?? 5, agents = opt.agents ?? 60000, seed = opt.seed ?? 1, N = opt.society ?? 200, brain = opt.brain || new RuleBrain();
  const inputs = loadInputs(), B0 = read('public/data/economy/base.json'), G0 = read('public/data/gov/seoul-gov.json');
  let gov = { ...GOV0, share: { ...GOV0.share }, ...START_POLICY }, econPatch = {};
  const est = econ.initState(B0), out = { version: LOOP_VERSION, seed, agents, years: [], rule: RULE, start: START_POLICY };
  let base = null, prevGov = null, prevEcon = null, lastTo = [];
  for (let y = 1; y <= years; y++) {
    const t0 = Date.now();
    // 1. population of year y (same seed, so year y extends year y-1)
    const D = runDemography({ years: y, agents, seed }, inputs), snap = D.years[D.years.length - 1];
    if (!base) base = D.years[0];
    const ratio = name => { const i = D.gu.indexOf(name), a = snap.gu[i], b = base.gu[i]; return a && b ? { pop: a.pop / b.pop, old: (a.pop * a.share65) / Math.max(1, b.pop * b.share65), kid: (a.pop * a.share0to14) / Math.max(1, b.pop * b.share0to14) } : { pop: 1, old: 1, kid: 1 }; };
    // 2. daily life of that population (one week)
    const P = toEnginePopulation(D, inputs, { seed }), W = D._W, S = simulate(W, P, inputs, { days: 7, wfh: gov.wfh }), E = buildNetwork(P, S);
    // 3. economy: demand and labour demand per district follow the population
    const B = { ...B0, D0: B0.D0.slice(), E0: B0.E0.slice() }, Sx = B0.sectors.length;
    B0.guNames.forEach((name, g) => { const k = ratio(name).pop; for (let s = 0; s < Sx; s++) { const i = g * Sx + s, h = B0.hhShare[i]; B.D0[i] = B0.D0[i] * (h * k + (1 - h)); B.E0[i] = B0.E0[i] * (h * k + (1 - h)); } });
    const pol = { ...econ.policyAt(B, [], 0), ...econPatch, wfh: gov.wfh }, events = [];
    for (let w = 0; w < 52; w++) { econ.step(B, est, pol, 'loop' + seed); events.push(...econ.weekEvents(B, est, w)); }
    const ind = econ.indicators(B, est);
    // 4. city government
    const Dg = { ...G0, gus: G0.gus.map(g => { const r = ratio(g.name); const mul = SERVICES.map(([id]) => r.pop * (id === 'health' ? r.old / r.pop : id === 'school' ? r.kid / r.pop : 1));
      return { ...g, dem: { ...g.dem, wfh: g.dem.wfh.map(row => row.map((v, k) => v * mul[k])), housing: g.dem.housing.map((v, k) => v * mul[k]) },
        grp: { base: g.grp.base.map((x, k) => [Math.round(x[0] * (k === 3 ? r.old : k === 1 || k === 2 ? r.kid : r.pop)), x[1], x[2], x[3]]), housing: g.grp.housing.map((x, k) => [Math.round(x[0] * (k === 3 ? r.old : k === 1 || k === 2 ? r.kid : r.pop)), x[1], x[2], x[3]]) } }; }) };
    const ev = evaluate(Dg, gov), complaints = {}; for (const g of ev.gus) if (g.top) complaints[g.top] = (complaints[g.top] || 0) + 1;
    const topComplaint = Object.entries(complaints).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null;
    // 5. news of the year
    const news = [];
    const big = events.filter(e => e.type !== 'price').sort((a, b) => Math.abs(b.value) - Math.abs(a.value) || a.id.localeCompare(b.id)).slice(0, 2);
    big.forEach((e, k) => news.push({ id: 'econ' + k, text: e.text.replace(/\.$/, '') }));
    news.push({ id: 'prices', text: `올해 서울 물가는 1년 전보다 ${ind.cpiYoY.toFixed(1)}% 올랐고 실업률은 ${ind.unemployment.toFixed(1)}%다` });
    news.push({ id: 'births', text: `올해 서울에서 아기가 ${Math.round(snap.births).toLocaleString('ko-KR')}명 태어났고 65세 이상이 ${(snap.share65 * 100).toFixed(1)}%가 됐다` });
    if (topComplaint) news.push({ id: 'complaint', text: `시민들이 가장 많이 불만을 말한 것은 ${COMPLAINT[topComplaint] || topComplaint}이다` });
    if (prevGov && prevGov.fare !== gov.fare) news.push({ id: 'policy', text: gov.fare ? `대중교통 요금이 ${Math.round(gov.fare * 100)}% 올랐다` : '대중교통 요금 인상이 철회됐다' });
    // 6. AI society: policy topics with priors from the person's group satisfaction in their district
    const grpSat = new Map(ev.gus.map(g => [g.name, g.groups]));
    const satOf = a => { const gs = grpSat.get(a.homeGu); const v = gs?.[ROLE_NAMES.indexOf(a.role)]; return v == null ? ev.city.sat : v; };
    const topics = [
      { id: 'fare', label: '대중교통 요금 인상', prior: (a, r) => (satOf(a) - 55) / 40 - (a.role === 'worker' || a.role === 'student' ? 0.25 : 0) - gov.fare * 2 + (r() - 0.5) * 0.6 },
      { id: 'subsidy', label: '소상공인 지원 확대', prior: (a, r) => (a.role === 'self_employed' ? 0.6 : 0) + (ind.unemployment - 3) * 0.2 + (a.traits.agreeableness - 0.5) + (r() - 0.5) * 0.6 },
      { id: 'remote', label: '재택근무 확대', prior: (a, r) => (a.role === 'worker' ? 0.35 : -0.05) + (a.traits.openness - 0.5) - (a.age - 45) * 0.01 + (r() - 0.5) * 0.6 },
    ];
    const R = { W, P, S, E }, SO = await runSociety(R, { agents: { n: N }, engine: { days: 3 }, environment: { news: { seeds: 4 }, media: { topic: 0, bias: -0.3 } } }, brain, { topics, news, startDow: 0 });
    const support = id => { const k = topics.findIndex(t => t.id === id), w = SO.waves.w1; return w.filter(x => x['op_' + id] >= 4).length / Math.max(1, w.length); };
    const sup = Object.fromEntries(topics.map(t => [t.id, r3(support(t.id))]));
    // 7. policy rule for next year
    const decisions = [];
    prevGov = { ...gov, share: { ...gov.share } };
    if (gov.fare > 0 && sup.fare < RULE.repealBelow) { gov.fare = 0; decisions.push('대중교통 요금 인상 철회 (지지 ' + Math.round(sup.fare * 100) + '%)'); }
    if (topComplaint) {
      const sec = SERVICES.find(s => s[0] === topComplaint)?.[2] || (topComplaint === 'commute' ? 'transit' : null);
      if (sec) { const from = SECTORS.map(s => s[0]).filter(s => s !== sec && !lastTo.includes(s)).sort((a, b) => gov.share[b] - gov.share[a])[0]; lastTo = [sec, ...lastTo].slice(0, RULE.rest); const d = Math.min(RULE.shareStep, gov.share[from] - 0.05); gov.share[from] -= d; gov.share[sec] += d; const nm = id => SECTORS.find(x => x[0] === id)[1]; decisions.push(`예산 ${(d * 100).toFixed(0)}%p를 ${nm(from)}에서 ${nm(sec)}(으)로`); }
    }
    if (!econPatch.smallBizSubsidy && ind.unemployment > RULE.subsidyUnemployment && sup.subsidy >= RULE.subsidySupport) { econPatch = { ...econPatch, smallBizSubsidy: RULE.subsidyWon }; decisions.push('소상공인 월 30만원 지원 시작'); }
    if (sup.remote >= 0.5 && gov.wfh < 0.3) { gov.wfh = r3(gov.wfh + 0.05); decisions.push(`재택근무 비율 ${Math.round(gov.wfh * 100)}%로 확대`); }
    out.years.push({
      year: snap.year, ms: Date.now() - t0,
      population: { pop: snap.pop, households: snap.households, births: snap.births, deaths: snap.deaths, tfr: snap.tfr, share65: snap.share65, netMigration: snap.netMigration },
      daily: { agents: P.N, contactsPerPersonDay: r3(Array.from(S.contactsPer).reduce((a, b) => a + b, 0) / P.N / S.days), ties: E.i.length, wfh: prevGov.wfh },
      economy: { unemployment: r3(ind.unemployment), cpiYoY: r3(ind.cpiYoY), meanWageMonth: Math.round(ind.meanWageMonth), rentIdx: r3(ind.rentIdx), vacancy: r3(ind.vacancy), shops: Math.round(ind.shops), events: events.length },
      government: { sat: ev.city.sat, approval: ev.city.approval, commuteMin: ev.city.commuteMin, topComplaint, policy: { fare: prevGov.fare, wfh: prevGov.wfh, share: prevGov.share }, subsidy: prevEcon?.smallBizSubsidy || 0 },
      news: news.map(n => n.text), society: { agents: SO.agents, dialogues: SO.metrics.dialogues, newsReach: SO.metrics.newsReach, support: sup, opinionSd: Object.fromEntries(Object.entries(SO.metrics.opinions).map(([k, v]) => [k, v.end.sd])) },
      decisions,
    });
    prevEcon = { ...econPatch };
    if (!opt.quiet) console.log(`[loop] ${snap.year}: pop ${snap.pop.toLocaleString('en')}, unemployment ${ind.unemployment.toFixed(2)}%, satisfaction ${ev.city.sat}, fare support ${sup.fare}, decisions: ${decisions.join('; ') || 'none'} (${Date.now() - t0} ms)`);
  }
  return out;
}

export function loopDoc(L) {
  const rows = L.years.map(y => `| ${y.year} | ${y.population.pop.toLocaleString('en')} | ${(y.population.share65 * 100).toFixed(1)} | ${y.population.births.toLocaleString('en')} | ${y.economy.unemployment} | ${y.economy.cpiYoY} | ${y.government.sat} | ${y.government.policy.fare} | ${y.government.policy.wfh} | ${y.society.support.fare} | ${y.society.support.subsidy} | ${y.society.support.remote} | ${y.decisions.join('; ') || 'none'} |`).join('\n');
  return `# SeoulSim coupled loop

Generated by \`node research/seoulsim/loop.mjs\` (loop ${L.version}, seed ${L.seed}, ${L.agents.toLocaleString('en')} demography agents). Code: \`research/seoulsim/loop.mjs\`.

Each simulated year runs demography, a week of daily life, 52 weeks of the economy, the city government model, the
year's news and three days of the AI society tier, then a stylised policy rule sets next year's policy. Starting
scenario: transit fares +${L.start.fare * 100}% and ${L.start.wfh * 100}% remote work. Policy rule (assumption, for experiments):
repeal the fare rise when fewer than ${L.rule.repealBelow * 100}% of the sample support it, move ${L.rule.shareStep * 100} points of budget toward the
most common complaint (never taking from a sector that received money in the last ${L.rule.rest} years, which
stopped two sectors trading the same points back and forth), start a small business subsidy when unemployment exceeds ${L.rule.subsidyUnemployment}% and at least half support it,
and widen remote work by 5 points when at least half support it.

| Year | Population | 65+ % | Births | Unemployment % | CPI y/y % | City satisfaction | Fare rise | Remote work | Support: fare | Support: subsidy | Support: remote | Decisions for next year |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
${rows}

Support is the share of the society sample answering 4 or 5 on the five point item at the end of the three days.
Couplings that are assumptions: district demand and labour demand scale with district population; service demand
scales with population (health with 65+, schools with 0 to 14); opinion priors come from group satisfaction.
Use this table to see that the modules respond to each other, not as a forecast for Seoul.

## News the society heard, first and last year

${L.years[0].news.map(t => '- ' + t).join('\n')}

${L.years.length > 1 ? L.years[L.years.length - 1].news.map(t => '- ' + t).join('\n') : ''}
`;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const L = await runLoop({ years: +arg('--years', 5), agents: +arg('--agents', 60000), society: +arg('--society', 200), seed: +arg('--seed', 1), brain: brainFrom({ brain: arg('--brain', 'rule'), endpoint: arg('--endpoint'), model: arg('--model'), record: arg('--record'), replay: arg('--replay'), kinds: arg('--kinds')?.split(',') }) });
  const dir = path.join(ROOT, 'out/loop'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `loop-${L.seed}.json`), JSON.stringify(L, null, 1));
  if (!argv.includes('--no-doc')) fs.writeFileSync(path.join(ROOT, 'docs/research/LOOP.md'), loopDoc(L) + '\n## References\n\nLiterature and official sources for this layer: [REFERENCES.md](REFERENCES.md). Audit of 2026-12-11: [AUDIT-2026-12.md](AUDIT-2026-12.md).\n');
  console.log('wrote out/loop and docs/research/LOOP.md');
}
