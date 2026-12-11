#!/usr/bin/env node
// SeoulSim national model (research/seoulsim/korea.mjs): age shapes, gravity flows, determinism, first year fit,
// scenarios, and the game data file (public/data/korea-demography.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runKorea, loadKoreaTargets, nationalAgeShape, gravityOD } from '../research/seoulsim/korea.mjs';
import { loadDemographyTargets, fitLifeTable } from '../research/seoulsim/demography.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const t0 = Date.now(), kt = loadKoreaTargets(), tg = loadDemographyTargets(), PN = kt.provinces.length;
assert.equal(PN, 17);
for (const k of ['births', 'tfr', 'motherMeanAge']) assert.equal(kt.births2024[k].length, PN, k);
for (const k of ['deaths', 'crudePer100k', 'ageStdPer100k']) assert.equal(kt.deaths2024[k].length, PN, k);
assert.equal(kt.projection2022.pop.length, PN);

// 1. National age shape keeps the measured decade shares and the measured crude death rate
const life = [fitLifeTable(tg.mortality, 0), fitLifeTable(tg.mortality, 1)], nat = nationalAgeShape(kt, life);
assert.ok(Math.abs(nat.reduce((a, b) => a + b, 0) - 1) < 1e-6, 'shape sums to 1');
for (let d = 0; d < 7; d++) { let s = 0; for (let a = d * 10; a < d * 10 + 10; a++) s += nat[a]; assert.ok(Math.abs(s * 100 - kt.ageStructure.national10y[d]) < 1e-6, 'decade ' + d); }

// 2. Gravity flows are row stochastic, with no self flows
const dist = kt.centroids.latlon.map(() => kt.centroids.latlon.map(() => 100));
const od = gravityOD(Array(PN).fill(1), Array(PN).fill(1), dist, 50);
od.forEach((r, i) => { assert.equal(r[i], 0); assert.ok(Math.abs(r.reduce((a, b) => a + b, 0) - 1) < 1e-9); });

// 3. Deterministic reruns
const opt = { seed: 5, agents: 40000, years: 6, scenario: { official: true, international: 96000 } };
const a = runKorea(opt, kt, tg), b = runKorea(opt, kt, tg);
assert.equal(JSON.stringify({ ...a, ms: 0 }), JSON.stringify({ ...b, ms: 0 }), 'korea model must be deterministic');

// 4. First year: national totals near the 2024 counts (small run, loose bands), Seoul to Gyeonggi share fitted
const y0 = a.years[0], sum = v => v.reduce((x, y) => x + y, 0);
assert.ok(Math.abs(y0.deaths / sum(kt.deaths2024.deaths) - 1) < 0.12, 'deaths ' + y0.deaths);
assert.ok(Math.abs(y0.births / sum(kt.births2024.births) - 1) < 0.2, 'births ' + y0.births);
assert.ok(Math.abs(y0.marriages / kt.marriage.marriages - 1) < 0.2, 'marriages ' + y0.marriages);
assert.ok(Math.abs(a.od[0][8] - kt.migration2024.seoulToGyeonggiShare) < 0.02, 'Seoul to Gyeonggi ' + a.od[0][8]);
const movers = kt.migration2024.annualMovers * kt.migration2024.betweenProvinceShare;
assert.ok(Math.abs(y0.betweenProvinceMovers / movers - 1) < 0.15, 'movers ' + y0.betweenProvinceMovers);
assert.ok(y0.share65 > 0.18 && y0.share65 < 0.24, '65+ share ' + y0.share65);
const pr = y0.prov.reduce((s, p) => s + p.pop, 0); assert.ok(Math.abs(pr / y0.pop - 1) < 1e-6, 'province sum');
assert.ok(a.years.at(-1).international > 0, 'international arrivals in the scenario');

// 5. Game data file
const J = JSON.parse(fs.readFileSync(new URL('../public/data/korea-demography.json', import.meta.url)));
assert.equal(J.schema, 'koop.korea-demography.v1'); assert.equal(J.estimated, true);
assert.equal(J.provinces.length, PN);
for (const [k, s] of Object.entries(J.scenarios)) {
  assert.equal(s.pop.length, s.years.length, k); assert.equal(s.prov.length, PN, k);
  assert.ok(s.prov.every(p => p.pop.length === s.years.length && p.pop.every(v => v > 0)), k + ' province series');
}
assert.ok(J.scenarios.baseline && J.scenarios.official, 'baseline and official scenarios');
assert.ok(Array.isArray(J.validation) && J.validation.length >= 10);
assert.ok(!hasAiPunct(JSON.stringify(J)), 'no AI punctuation in game data');
assert.ok(!hasAiPunct(fs.readFileSync(new URL('../docs/research/KOREA-DEMOGRAPHY.md', import.meta.url), 'utf8')), 'no AI punctuation in the report');
console.log(`seoulsim-korea ok (${((Date.now() - t0) / 1e3).toFixed(1)} s)`);
