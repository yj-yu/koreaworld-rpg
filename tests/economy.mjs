// SeoulSim economy: calibration to Korean statistics, stability of the weekly loop, policy responses, game bake.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildEconomy, bakeBase, validate, runScenarios, loadEconomyInputs, SECTORS } from '../research/seoulsim/economy.mjs';
import * as core from '../public/economy/econ-core.js';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const K = loadEconomyInputs();
for (const k of ['sectors', 'serviceSurvey', 'households', 'policy', 'rent']) assert.equal(K[k].measured, true, `${k} is measured data`);
assert.equal(K.assumptions.measured, false);
assert.equal(K.sectors.workers.reduce((a, b) => a + b, 0), K.sectors.total.workers, 'census sector jobs add up to the Seoul total');

// 1. Micro calibration on a small population
const X = buildEconomy({ agents: 30000, seed: 3, calibrate: false });
const B = bakeBase(X), V = validate(X, B);
assert.ok(V.sectorShareMaxAbsErr < 0.02, `industry shares within 2 points of the 2023 census (${V.sectorShareMaxAbsErr})`);
for (const [z, o] of Object.entries(V.households)) {
  const r = o.incomeMonth / o.surveyIncomeMonth;
  assert.ok(r > 0.75 && r < 1.4, `household income for size ${z} near the survey (${r.toFixed(2)})`);
  const c = o.consMonth / o.surveyConsMonth;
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
console.log('[PASS] economy: census industries, household budgets, storefront sales, weekly loop, policy responses, bake');
