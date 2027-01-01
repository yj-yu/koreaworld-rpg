// SeoulSim economy: calibration to Korean statistics, stability of the weekly loop, policy responses, game bake.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildEconomy, bakeBase, validate, runScenarios, loadEconomyInputs, SECTORS, seoulAdj } from '../research/seoulsim/economy.mjs';
import * as core from '../public/economy/econ-core.js';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';
import { buildNational, nationalScenarios, commuteMatrix } from '../research/seoulsim/economy-national.mjs';

const K = loadEconomyInputs();
for (const k of ['sectors', 'serviceSurvey', 'households', 'policy', 'rent']) assert.equal(K[k].measured, true, `${k} is measured data`);
assert.equal(K.assumptions.measured, false);
assert.equal(K.sectors.workers.reduce((a, b) => a + b, 0), K.sectors.total.workers, 'census sector jobs add up to the Seoul total');

// 1. Micro calibration on a small population
const X = buildEconomy({ agents: 30000, seed: 3, calibrate: false });
const B = bakeBase(X), V = validate(X, B);
assert.ok(V.sectorShareMaxAbsErr < 0.02, `industry shares within 2 points of the 2023 census (${V.sectorShareMaxAbsErr})`);
const AD = seoulAdj(K); // national survey levels moved to Seoul by the regional accounts ratios
for (const [z, o] of Object.entries(V.households)) {
  const r = o.incomeMonth / (o.surveyIncomeMonth * AD.income);
  assert.ok(r > 0.75 && r < 1.4, `household income for size ${z} near the survey (${r.toFixed(2)})`);
  const c = o.consMonth / (o.surveyConsMonth * AD.cons);
  assert.ok(c > 0.75 && c < 1.4, `household spending for size ${z} near the survey (${c.toFixed(2)})`);
}
for (const s of V.storefrontSales) assert.ok(Math.abs(s.households + s.visitorsAndBusiness - s.surveyStorefront) < 0.6 || s.households > s.surveyStorefront, `${s.id} storefront sales reach the survey total`);
assert.ok(V.owners.agentsOwningRealShop > 0.8 * V.owners.shopkeeperAgents, 'most self employed agents own a real storefront');
assert.ok(V.shopsLosingMoney > 0.1 && V.shopsLosingMoney < 0.6, `some but not most shops lose money (${V.shopsLosingMoney})`);
const cw = B.cpiW.reduce((a, b) => a + b, 0); assert.ok(Math.abs(cw - 1) < 0.01, 'CPI weights sum to one');

// 2. Weekly loop: stable baseline and sensible policy responses
const SC = runScenarios(B, 52), L = k => SC[k].at(-1);
const base = L('baseline');
assert.ok(base.cpiYoY > 0.5 && base.cpiYoY < 4.5, `baseline inflation stays moderate (${base.cpiYoY.toFixed(2)})`);
assert.ok(base.unemployment > 1.5 && base.unemployment < 6.5, `baseline unemployment stays moderate (${base.unemployment.toFixed(2)})`);
assert.ok(L('minimum wage +10%').cpiYoY > base.cpiYoY, 'a higher minimum wage raises prices');
assert.ok(L('minimum wage +10%').meanWageMonth > base.meanWageMonth, 'a higher minimum wage raises pay');
assert.ok(L('base rate +1.0 pt').unemployment > base.unemployment && L('base rate +1.0 pt').cpiYoY < base.cpiYoY, 'tighter money cools the economy');
assert.ok(L('base rate -1.0 pt').unemployment < base.unemployment, 'looser money lowers unemployment');
assert.ok(L('small business subsidy 300k won a month').vacancy < base.vacancy, 'a shop subsidy lowers vacancy');
assert.ok(L('residential rent cap 2%').rentIdx <= base.rentIdx + 1e-9, 'a rent cap does not raise rents');

// 3. Determinism and events: every player computes the same week
const a = core.runTo(B, 20), b = core.runTo(B, 20);
assert.deepEqual(core.indicators(B, a.st), core.indicators(B, b.st));
for (const e of a.events) {
  assert.ok(e.id && e.type && typeof e.text === 'string' && e.text.endsWith('.'), 'event shape');
  assert.ok(!hasAiPunct(e.text), 'no middle dot or dashes in event text');
}
assert.ok(SECTORS.every(id => core.SECTOR_IDS.includes(id)));
assert.equal(core.shopSector('행운공인중개사사무소', 4), SECTORS.indexOf('RE'));
assert.equal(core.shopSector('우리은행 가산', 5), SECTORS.indexOf('FIN'));
assert.equal(core.shopSector('토크쇼노래방', 5), SECTORS.indexOf('ARTS'));
assert.equal(core.shopSector('본디', 0), SECTORS.indexOf('FOOD'));

// 4. Baked game files match the code and stay small; game module is outside the Vite bundle
const baked = JSON.parse(fs.readFileSync('public/data/economy/base.json'));
assert.equal(baked.v, core.CORE_VERSION);
assert.deepEqual(baked.sectors, SECTORS);
assert.equal(baked.E0.length, baked.gus.length * SECTORS.length);
const bin = fs.readFileSync('public/data/economy/chunks.bin');
assert.equal(bin.readUInt32LE(0), 0x4e4f4345, 'chunks.bin magic');
assert.ok(bin.length < 160e3 && fs.statSync('public/data/economy/base.json').size < 60e3, 'economy bake stays small');
const main = fs.readFileSync('src/main.js', 'utf8');
assert.match(main, /new URL\('economy\/economy\.js', D\.baseURI\)/, 'economy is loaded out of bundle');
assert.ok(!fs.readdirSync('src').some(f => /econom/i.test(f)), 'no economy code inside src');
// 5. National economy: 17 provinces on the same loop, trade and commuting
const N = K.national;
assert.equal(N.ids.length, 17);
for (let g = 0; g < 17; g++) assert.equal(N.jobs[g].length, 16);
assert.ok(Math.abs(N.population.reduce((a, b) => a + b, 0) - 51064455) < 1, 'provinces add up to the national population (2026-11)');
assert.ok(V.seoulTargetIncomeMonth > V.surveyIncomeMonthNational, 'Seoul household income target sits above the national survey');
assert.ok(Math.abs(V.meanIncomeMonth / V.seoulTargetIncomeMonth - 1) < 0.08, `Seoul household income near the Seoul target (${V.meanIncomeMonth} vs ${V.seoulTargetIncomeMonth})`);
const NB = buildNational({ K, SB: JSON.parse(fs.readFileSync('public/data/economy/base.json')) });
const Gn = NB.gus.length, S16 = NB.sectors.length;
for (let g = 0; g < Gn; g++) { let t = 0; for (let h = 0; h < Gn; h++) t += NB.trade[g * Gn + h]; assert.ok(Math.abs(t - 1) < 1e-3, 'trade shares sum to one'); }
const CM = commuteMatrix(N), ix = k => N.ids.indexOf(k);
assert.equal(CM.C[ix('경기') * Gn + ix('서울')], 1142e3, 'measured Gyeonggi to Seoul commuters kept');
assert.ok(NB.gu[ix('서울')].commuteIn > NB.gu[ix('서울')].commuteOut, 'Seoul is a net commuting destination');
assert.ok(NB.gu[ix('울산')].topSectors.includes(NB.sectors.indexOf('MFG')), 'Ulsan specialises in manufacturing');
const NS = nationalScenarios(NB, 52);
assert.ok(NS.baseline.cpiYoY > 0.5 && NS.baseline.cpiYoY < 4.5 && NS.baseline.unemployment > 1.5 && NS.baseline.unemployment < 6.5, 'national baseline stays moderate');
assert.ok(NS.rateHike1.unemployment > NS.baseline.unemployment && NS.rateHike1.cpiYoY < NS.baseline.cpiYoY, 'national rate hike cools the economy');
const bakedN = JSON.parse(fs.readFileSync('public/data/economy/national.json'));
assert.deepEqual(bakedN.E0, NB.E0, 'national bake matches the code (rerun: node research/seoulsim/economy-national.mjs --bake)');
assert.ok(fs.statSync('public/data/economy/national.json').size < 60e3, 'national bake stays small');
const na = core.runTo(NB, 12, [], 12, 'korea');
for (const e of na.events) { assert.ok(!hasAiPunct(e.text) && e.text.endsWith('.')); assert.ok(e.type !== 'shop-close' && e.type !== 'shop-open', 'no shop events from estimated province shop counts'); }
// A chart needs only the trailing weeks. Verify against the old separate
// simulation, including the bake instant and the first week dropped.
for (const [base, seed, weeks, keep] of [[baked, 'seoul', 0, 6], [baked, 'seoul', 27, 6], [bakedN, 'korea', 3, 0]]) {
  const timeline = [{ week: 1, patch: { minWage: 12100 } }, { week: 2, patch: { vat: .12 } }];
  const epoch = Date.parse(base.bakedAt + 'T00:00:00+09:00');
  const plain = core.runTo(base, weeks, timeline, keep, seed, epoch);
  const { hist, ...replay } = core.runTo(base, weeks, timeline, keep, seed, epoch, 26);
  assert.deepEqual(replay, plain, 'chart collection preserves the state and dated events');
  const reference = core.initState(base), rows = [];
  if (!weeks) rows.push(core.indicators(base, reference));
  for (let w = 0; w < weeks; w++) {
    core.step(base, reference, core.policyAt(base, timeline, w), seed);
    rows.push(core.indicators(base, reference));
  }
  assert.deepEqual(hist, rows.slice(-26), seed + ' week ' + weeks);
}
const seoulOnly = core.runTo(B, 10); assert.ok(!seoulOnly.st.rg, 'Seoul base runs without the trade block');
console.log('[PASS] economy national: 17 provinces, trade shares, measured commuting, Seoul income target, scenarios, bake');
console.log('[PASS] economy: census industries, household budgets, storefront sales, weekly loop, policy responses, bake');
