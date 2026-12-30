// 사회문제 실험실(public/social, research/seoulsim/social.mjs) 계약, 모형 방향성, 데이터 출처 검사
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emsSurvival, greedySites, ASSUME, FACTS, unpackPts } from '../public/social/social-model.js';

const root = new URL('../', import.meta.url);
const J = p => JSON.parse(readFileSync(new URL(p, root)));
const D = J('public/data/social/seoul-social.json');
// 게임용 압축 풀기 (social.js 와 같은 방식)
D.heat.shelters = unpackPts(D.heat.shelters); D.kids.clinics = unpackPts(D.kids.clinics); D.flood.shelters = unpackPts(D.flood.shelters);
D.lonely.centres = D.lonely.centres.ref ? D.lonely.centres.i.map(i => D.heat.shelters[i]) : unpackPts(D.lonely.centres);
assert.ok(D.lonely.centres.every(Boolean), 'senior centre refs resolve');
// 칸별 요약 (시동 모듈의 near, at 용): 본 자료와 같은 칸, 같은 값
const CS = J('public/data/social/seoul-social-cells.json');
assert.equal(CS.cells.length, D.cells.length); assert.deepEqual(CS.f.emsMin, D.ems.cell.arr); assert.deepEqual(CS.f.commuteMin, D.commute.cell.min);
assert.equal(D.gus.length, 25);
assert.ok(D.note.includes('모형 추정'), 'note must say these are model estimates');
const n = D.cells.length; assert.ok(n > 2000, 'Seoul 500 m cells ' + n);
for (const [k, arr] of [['ems.arr', D.ems.cell.arr], ['ems.cases', D.ems.cell.cases], ['heat.vuln', D.heat.cell.vuln], ['heat.unc', D.heat.cell.unc], ['lonely.iso', D.lonely.cell.iso], ['kids.unc', D.kids.cell.unc]]) {
  assert.equal(arr.length, n, k); assert.ok(arr.every(v => Number.isFinite(v) && v >= 0), k);
}
// cardiac arrest: calibrated, sane arrival times, interventions help, sites ordered by gain
assert.ok(Math.abs(D.ems.base.surv - FACTS.ohcaSurvival.v) < 0.002, 'baseline survival calibrated');
assert.ok(D.ems.base.arrMean > 3 && D.ems.base.arrMean < 12, 'mean arrival ' + D.ems.base.arrMean);
assert.ok(Math.abs(D.ems.cell.cases.reduce((a, b) => a + b, 0) - FACTS.seoulOhca.v) < 30, 'cases sum to the yearly count');
assert.ok(D.ems.stations.length >= 100, 'official 119 safety centres');
assert.ok(D.ems.valid.rDemand > 0.7, 'simulated demand follows real dispatches by district');
for (let i = 1; i < D.ems.sites.length; i++) { assert.ok(D.ems.sites[i].lives >= D.ems.sites[i - 1].lives); assert.ok(D.ems.sites[i].add <= D.ems.sites[i - 1].add + 1e-9, 'greedy gains shrink'); }
for (const c of [D.ems.cpr, D.ems.app]) for (let i = 1; i < c.length; i++) assert.ok(c[i].lives > c[i - 1].lives, 'more training, more lives');
// survival model directions
const base = { tAmb: 6, tEr: 25, cpr: 0.3 };
assert.ok(emsSurvival({ ...base, tAmb: 4 }) > emsSurvival(base), 'faster ambulance helps');
assert.ok(emsSurvival({ ...base, cpr: 0.6 }) > emsSurvival(base), 'bystander CPR helps');
assert.ok(emsSurvival({ ...base, app: 0.02, awakeDensity: 0.005 }) > emsSurvival(base), 'responder app helps where people are awake');
assert.equal(emsSurvival({ ...base, app: 0.02, awakeDensity: 0 }), emsSurvival(base), 'no awake responders, no app effect');
assert.ok(emsSurvival({ ...base, app: 1, awakeDensity: 1 }) <= emsSurvival({ ...base, cpr: 1 }) + 1e-9 || ASSUME.appMaxReach < 1, 'app reach is capped');
// heat, isolation, kids: coverage counts consistent
assert.ok(D.heat.base.uncovered <= D.heat.base.vulnerable && D.heat.base.uncoveredNightOpen <= D.heat.base.uncoveredNight);
assert.ok(D.heat.shelters.filter(s => s[2] === 'hall').length > 2500, 'geocoded senior halls are used');
for (let i = 1; i < D.heat.banks.length; i++) assert.ok(D.heat.banks[i].cum >= D.heat.banks[i - 1].cum);
assert.ok(D.heat.banks.at(-1).cum <= D.heat.base.uncovered + 1);
assert.ok(D.lonely.base.isolated <= D.lonely.base.weak && D.lonely.base.weak <= D.lonely.base.alone);
assert.ok(D.kids.base.uncovered <= D.kids.base.kids);
const inSeoul = ([lat, lon]) => lat > 37.41 && lat < 37.72 && lon > 126.75 && lon < 127.2;
for (const s of [...D.ems.sites, ...D.heat.banks, ...D.lonely.sites, ...D.kids.sites]) assert.ok(inSeoul(s.ll) && s.dong, 'site in Seoul with a dong name');
// childcare: official seats and children, gap shrinks as centres are added
assert.ok(D.care.base.centres > 3500 && D.care.base.cap > 150000 && D.care.base.pub < D.care.base.cap, 'official daycare list');
assert.ok(Math.abs(D.care.base.kids - 209416) < 50, 'children 0 to 4 match resident registration');
for (let i = 1; i < D.care.sites.length; i++) assert.ok(D.care.sites[i].cum >= D.care.sites[i - 1].cum);
assert.ok(D.care.cell.aPub.length === n && D.care.cell.kids.length === n);
// commuting: plausible door to door times, housing sites help, rent vs commute recorded
assert.ok(D.commute.base.mean > 20 && D.commute.base.mean < 60, 'mean commute ' + D.commute.base.mean);
assert.ok(D.commute.sites.length && D.commute.sites.every(s => s.saveH > 0 && inSeoul(s.ll)));
assert.ok(D.commute.rentN >= 8 && D.commute.rentR !== null);
// flood: calibrated to the semi-basement flood share, shelters above the line
assert.ok(Math.abs(D.flood.base.target - 15102 / 202741) < 0.002, 'calibration target is the semi-basement flood share');
assert.ok(D.flood.base.weakFar <= D.flood.base.weak && D.flood.base.weak <= D.flood.base.exposed);
assert.ok(D.flood.check.hit.length >= 2, 'repeated flood districts show up in the model top 8');
for (let i = 1; i < D.flood.sites.length; i++) assert.ok(D.flood.sites[i].cum >= D.flood.sites[i - 1].cum);
// nationwide: all 228 units, index from official age data, greedy hospitals in units without one
const K = J('public/data/social/korea-social.json');
assert.equal(K.units.length, 228);
assert.ok(K.base.risk > 100 && K.base.risk < 200 && K.base.high < K.base.risk, 'extinction risk counts');
for (const u of K.units) assert.ok(u[7] > 0 && u[7] < 5 && u[8] >= 0 && u[8] <= 4);
for (let i = 1; i < K.sites.length; i++) assert.ok(K.sites[i].cum >= K.sites[i - 1].cum);
// Gangwon and Gyeongnam each have a Goseong. Resolve the full province
// before matching the social table, which stores abbreviated labels.
const government = J('public/data/gov/korea-gov.json').units;
const byDistrict = new Map(government.map(u => [u.short + ' ' + u.name, u]));
assert.equal(byDistrict.size, K.units.length);
for (const row of K.units) {
  const key = row[1] + ' ' + row[0];
  assert.equal(row[10], byDistrict.get(key)?.fac.hospital, key);
  assert.ok(byDistrict.delete(key), 'duplicate social district ' + key);
}
assert.equal(byDistrict.size, 0, 'all governments are represented in the social model');
for (const site of K.sites) {
  const unit = government.find(u => u.sido === site.sido && u.name === site.name);
  assert.ok(unit, site.sido + ' ' + site.name);
  const matches = K.units.filter(u => u[0] === site.name && u[1] === unit.short);
  assert.equal(matches.length, 1, 'unique hospital site district');
  assert.deepEqual(matches[0].slice(2, 4), site.ll);
  assert.equal(matches[0][10], 0, 'new hospitals go where there is none');
  assert.equal(unit.fac.hospital, 0, 'national and social hospital counts agree');
}
// greedy cover helper
const g = greedySites({ k: 3, cands: [[0], [1], [2]], cover: c => [[1, 2, 3], [3, 4], [9]][c[0]] });
assert.deepEqual(g.map(x => x.gainN), [3, 1, 1]);
// sources recorded
const halls = J('data/social/seoul-senior-halls.json'), c119 = J('data/social/seoul-119-centers.json');
assert.ok(halls.source.includes('OA-15052') && c119.source.includes('OA-21072'));
assert.ok(halls.rows.every(inSeoul) && c119.rows.every(r => inSeoul([r[1], r[2]])));
console.log('social-lab ok', n, 'cells,', D.ems.stations.length, '119 centres,', D.heat.shelters.length, 'shelters');
