#!/usr/bin/env node
// SeoulSim population dynamics: determinism, first year calibration, life table fit, long run sanity,
// conversion back to an engine population, and the game data file (public/data/demography.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runDemography, stripState, toEnginePopulation, loadDemographyTargets, fitLifeTable } from '../research/seoulsim/demography.mjs';
import { loadInputs, world, simulate } from '../research/seoulsim/engine.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const t0 = Date.now(), inputs = loadInputs(), tg = loadDemographyTargets(), W = world(inputs);

// 1. Life table fit reproduces the 2024 Korean life table
for (const s of [0, 1]) {
  const f = fitLifeTable(tg.mortality, s);
  assert.ok(Math.abs(f.fit.e0 - f.target.e0) < 1, `e0 ${f.fit.e0} vs ${f.target.e0}`);
  assert.ok(Math.abs(f.fit.s80 - f.target.s80) < 0.03, `s80 ${f.fit.s80}`);
}

// 2. Byte identical reruns
const opt = { seed: 7, agents: 30000, years: 8, W };
const a = runDemography(opt, inputs, tg), b = runDemography(opt, inputs, tg);
assert.equal(JSON.stringify({ ...stripState(a), ms: 0 }), JSON.stringify({ ...stripState(b), ms: 0 }), 'demography must be deterministic');

// 3. First year calibration hits the measured rates (small population, loose bands)
const y0 = a.years[0];
assert.ok(Math.abs(y0.tfr - tg.fertility.seoulTfr) < 0.12, 'TFR ' + y0.tfr);
assert.ok(Math.abs(y0.cdr - tg.mortality.seoulCdr) < 1.2, 'CDR ' + y0.cdr);
assert.ok(Math.abs(y0.marriages / tg.marriage.seoulMarriages - 1) < 0.2, 'marriages ' + y0.marriages);
assert.ok(Math.abs(y0.mobility - tg.migration.mobility) < 0.02, 'mobility ' + y0.mobility);
assert.ok(Math.abs(y0.netMigration - tg.migration.seoulNet) < 15000, 'net migration ' + y0.netMigration);
assert.ok(y0.onePersonShare > 0.33 && y0.onePersonShare < 0.5, 'one person share ' + y0.onePersonShare);
assert.ok(y0.marriedShare15plus > 0.35 && y0.marriedShare15plus < 0.65, 'married share ' + y0.marriedShare15plus);

// 4. Long run sanity: Seoul shrinks and ages, all districts populated, life stories are consistent
const last = a.years.at(-1);
assert.ok(last.pop < y0.pop, 'population should decline');
assert.ok(last.share65 > y0.share65 + 0.03, 'population should age');
assert.ok(last.gu.every(g => g.pop > 0), 'every district keeps residents');
for (const y of a.years) assert.equal(y.gu.reduce((s, g) => s + g.pop, 0) > y.pop * 0.98, true, 'district sum matches');
const codes = new Set(['died', 'widowed', 'child', 'married', 'divorced', 'moved', 'leftHome', 'leftSeoul', 'joinedChild', 'university', 'graduated', 'job', 'leftJob', 'retired']);
for (const s of a.stories) {
  let dead = false;
  for (const [yr, c] of s.ev) { assert.ok(codes.has(c), 'event code ' + c); assert.ok(!dead, 'no events after death'); if (c === 'died' || c === 'leftSeoul') dead = true; assert.ok(yr >= tg.base.year); }
}

// 5. A projected year runs through the hourly engine
const Q = toEnginePopulation(a, inputs);
assert.equal(Q.hhStart.at(-1), Q.N);
const S = simulate(W, Q, inputs, { days: 1 });
assert.ok(S.trips > 0, 'projected population makes trips');

// 6. Game data
const J = JSON.parse(fs.readFileSync(new URL('../public/data/demography.json', import.meta.url), 'utf8'));
assert.equal(J.schema, 'koop.demography.v1');
const n = J.years.length;
for (const [k, v] of Object.entries(J.seoul)) assert.equal(v.length, n, 'series ' + k);
for (const k of ['pop', 'share65', 'births', 'netMove']) { assert.equal(J.gu[k].length, n); assert.equal(J.gu[k][0].length, J.gu.names.length); }
assert.equal(J.pyramid.length, n);
assert.ok(J.estimated === true && J.stories.length > 10);
for (const s of Object.values(J.scenarios)) assert.equal(s.pop.length, n);
for (const f of ['../public/data/demography.json', '../public/population/population.js', '../public/population/population.css', '../docs/research/DEMOGRAPHY.md', '../research/seoulsim/demography.mjs']) assert.ok(!hasAiPunct(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), f + ' uses a forbidden punctuation mark');
console.log(`seoulsim-demography ok (${((Date.now() - t0) / 1e3).toFixed(1)} s)`);
