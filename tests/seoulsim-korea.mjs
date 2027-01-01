#!/usr/bin/env node
// SeoulSim national model (research/seoulsim/korea.mjs): age shapes, gravity flows, determinism, first year fit,
// scenarios, and the game data file (public/data/korea-demography.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runKorea, loadKoreaTargets, provinceAgeSex, ipf } from '../research/seoulsim/korea.mjs';
import { loadDemographyTargets, fitLifeTable } from '../research/seoulsim/demography.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const t0 = Date.now(), kt = loadKoreaTargets(), tg = loadDemographyTargets(), PN = kt.provinces.length;
assert.equal(PN, 17);
for (const k of ['births', 'tfr', 'motherMeanAge']) assert.equal(kt.births2024[k].length, PN, k);
for (const k of ['deaths', 'crudePer100k', 'ageStdPer100k']) assert.equal(kt.deaths2024[k].length, PN, k);
assert.equal(kt.projection2022.pop.length, PN);

// 1. Registration age shapes keep the measured totals
const AS = provinceAgeSex(kt), R = kt.ageStructure.registration2024;
const tot = AS.reduce((a, [m, f]) => a + m.reduce((x, y) => x + y, 0) + f.reduce((x, y) => x + y, 0), 0);
assert.ok(Math.abs(tot - (R.nationalMale + R.nationalFemale)) < 1, 'registration total ' + tot);

// 2. IPF meets row and column totals, with no self flows
const M = kt.migration2024.od.matrix, rows = kt.migration2024.byAge.out.map(r => r[5]), cols = kt.migration2024.byAge.in.map(r => r[5]);
const F = ipf(M, rows, cols);
F.forEach((r, i) => { assert.equal(r[i], 0); assert.ok(Math.abs(r.reduce((a, b) => a + b, 0) / rows[i] - 1) < 1e-3, 'row ' + i); });
for (let j = 0; j < PN; j++) assert.ok(Math.abs(F.reduce((a, r) => a + r[j], 0) / cols[j] - 1) < 1e-3, 'col ' + j);

// 3. Deterministic reruns
const opt = { seed: 5, agents: 40000, years: 6, scenario: { official: true, international: 96000 } };
const a = runKorea(opt, kt, tg), b = runKorea(opt, kt, tg);
assert.equal(JSON.stringify({ ...a, ms: 0 }), JSON.stringify({ ...b, ms: 0 }), 'korea model must be deterministic');

// 4. First year: national totals near the 2024 counts (small run, loose bands), Seoul to Gyeonggi share fitted
const y0 = a.years[0], sum = v => v.reduce((x, y) => x + y, 0);
assert.ok(Math.abs(y0.deaths / sum(kt.deaths2024.deaths) - 1) < 0.12, 'deaths ' + y0.deaths);
assert.ok(Math.abs(y0.births / sum(kt.births2024.births) - 1) < 0.2, 'births ' + y0.births);
assert.ok(Math.abs(y0.marriages / kt.marriage.marriages - 1) < 0.2, 'marriages ' + y0.marriages);
assert.ok(Math.abs(a.od[0][8] - kt.migration2024.seoulToGyeonggiShare) < 0.002, 'Seoul to Gyeonggi ' + a.od[0][8]);
const sOut = kt.migration2024.byAge.out[0].reduce((x, y) => x + y, 0), sIn = kt.migration2024.byAge.in[0].reduce((x, y) => x + y, 0);
// (Seoul's net migration is checked on the published 400k agent run below; at 40k agents it is mostly noise)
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
const vr = n => J.validation.find(r => r.name === n);
assert.ok(Math.abs(vr('서울 시도간 순이동 (첫 해)').sim - (sIn - sOut)) < 15000, 'published Seoul net');
assert.ok(vr('시도별 사망자 평균 오차 (첫 해)').sim < 0.1 && vr(`시도 65세 이상 비율 평균 오차 2052`).sim < 0.04, 'published province errors');
assert.ok(!hasAiPunct(JSON.stringify(J)), 'no AI punctuation in game data');
assert.ok(!hasAiPunct(fs.readFileSync(new URL('../docs/research/KOREA-DEMOGRAPHY.md', import.meta.url), 'utf8')), 'no AI punctuation in the report');
console.log(`seoulsim-korea ok (${((Date.now() - t0) / 1e3).toFixed(1)} s)`);
