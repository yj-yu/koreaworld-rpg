// 시정 시뮬레이션(public/gov/gov-model.js + public/data/gov/seoul-gov.json) 계약과 정책 방향성 검사
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SERVICES, SECTORS, GROUPS, DEFAULT_POLICY, evaluate, compare, normPolicy, budget } from '../public/gov/gov-model.js';

const root = new URL('../', import.meta.url);
const D = JSON.parse(readFileSync(new URL('public/data/gov/seoul-gov.json', root)));
assert.equal(D.schema, 'koop-gov/1');
assert.equal(D.gus.length, 25);
assert.ok(D.estimated === true && D.note.includes('가상'));
for (const g of D.gus) {
  assert.ok(g.name.endsWith('구') && /^11\d{3}$/.test(g.code), g.name);
  assert.ok(Number.isFinite(g.lat) && Number.isFinite(g.lon));
  assert.equal(g.cap.length, SERVICES.length); assert.ok(g.cap.every(v => v >= 0.5));
  assert.equal(g.dem.wfh.length, D.scen.wfh.length); for (const row of [...g.dem.wfh, g.dem.housing]) assert.ok(row.length === SERVICES.length && row.every(v => Number.isFinite(v) && v >= 0));
  for (const k of ['base', 'housing']) assert.ok(g.grp[k].length === GROUPS.length && g.grp[k].every(r => r.length === 4));
  assert.ok(g.pop.night > 50000 && g.pop.day > 50000);
  assert.ok(g.dongs.length > 0);
}

const t0 = performance.now(), a = evaluate(D, DEFAULT_POLICY), ms = performance.now() - t0;
assert.ok(ms < 30, `evaluate must be cheap enough for live sliders (${ms.toFixed(1)} ms)`);
assert.deepEqual(evaluate(D, DEFAULT_POLICY), a, 'deterministic');
assert.ok(a.city.sat > 40 && a.city.sat < 85, 'baseline satisfaction ' + a.city.sat);
for (const g of a.gus) { assert.ok(g.sat >= 0 && g.sat <= 100); assert.ok(g.approval >= 0 && g.approval <= 1); assert.ok(g.load.every(v => v > 0)); }
// load 1.0 = Seoul average: demand weighted load equals 1 for every service under the default policy
for (let k = 0; k < SERVICES.length; k++) {
  let dem = 0, cap = 0; D.gus.forEach((g, i) => { dem += g.dem.wfh[0][k]; cap += g.cap[k]; });
  const w = D.gus.reduce((s, g, i) => s + g.cap[k] * a.gus[i].load[k], 0) / cap;
  assert.ok(Math.abs(w - 1) < 0.01, SERVICES[k][0] + ' capacity weighted load ' + w);
}
// policy directions
const wfh = compare(D, { wfh: 0.3 }); assert.ok(wfh.city.commuteMin < 0 && wfh.city.transit < 0 && wfh.city.sat > 0);
const fareUp = compare(D, { fare: 0.2 }); assert.ok(fareUp.city.transit < 0 && fareUp.city.sat < 0);
assert.ok(budget(D, normPolicy({ fare: 0.2 })).fareRevenue > budget(D, normPolicy({})).fareRevenue);
const tax = compare(D, { tax: 0.05 }); assert.ok(tax.city.revenue > 0);
const eq = compare(D, { equity: 1 }); assert.ok(Math.max(...eq.gus.map(g => g.sat)) > 0 && Math.min(...eq.gus.map(g => g.sat)) < 0, 'equity moves capacity between districts');
const hous = compare(D, { housing: 1 }); assert.ok(hous.gus.some(g => g.sat !== 0));
// policy normalisation and limits
const p = normPolicy({ wfh: 9, fare: -9, share: { safety: 5, health: 0, edu: 1, transit: 1, admin: 1 } });
assert.equal(p.wfh, 0.45); assert.equal(p.fare, -0.3);
assert.ok(Math.abs(SECTORS.reduce((s, [id]) => s + p.share[id], 0) - 1) < 1e-9);
// nationwide model
import('../public/gov/gov-nation.js').then(({ NSERVICES, NDEFAULT, evaluateNation, compareNation, normNation }) => {
  const K = JSON.parse(readFileSync(new URL('public/data/gov/korea-gov.json', root)));
  assert.ok(K.units.length >= 220, 'si/gun/gu count ' + K.units.length);
  for (const u of K.units) { assert.ok(u.pop > 1000 && u.area > 0 && Number.isFinite(u.lat) && Number.isFinite(u.lon), u.name); assert.equal(u.cap.length, NSERVICES.length); }
  const pops = K.units.reduce((s, u) => s + u.pop, 0); assert.ok(pops > 48e6 && pops < 53e6, 'national population ' + pops);
  const t1 = performance.now(), n = evaluateNation(K, NDEFAULT), nms = performance.now() - t1;
  assert.ok(nms < 40, 'nation evaluate ' + nms.toFixed(1) + ' ms');
  assert.ok(n.sido.length >= 16 && n.nation.sat > 40 && n.nation.sat < 80);
  assert.ok(compareNation(K, { share: { soc: 0.07, industry: 0.09 } }).sido.some(s => s.sat > 0));
  const bal = compareNation(K, { balance: 1 }); assert.ok(bal.b.units.some((u, i) => u.sat > bal.a.units[i].sat) && bal.b.units.some((u, i) => u.sat < bal.a.units[i].sat), 'balance moves capacity');
  assert.ok(compareNation(K, { tax: 0.05 }).revenue > 0);
  assert.equal(normNation({ local: 5 }).local, 0.1);
  const bad2 = new RegExp('[' + String.fromCharCode(0x2014, 0x2013, 0xb7) + ']');
  for (const f of ['public/gov/gov-nation.js', 'public/data/gov/korea-gov.json', 'docs/research/GOVERNANCE-KOREA.md']) assert.ok(!bad2.test(readFileSync(new URL(f, root), 'utf8')), f);
  console.log(`gov-sim nation ok: ${K.units.length} si/gun/gu, ${n.sido.length} provinces, satisfaction ${n.nation.sat}, evaluate ${nms.toFixed(1)} ms`);
}).catch(e => { console.error(e); process.exit(1); });
// house text rules: no em dash, en dash or middle dot in the shipped files
const bad = new RegExp('[' + String.fromCharCode(0x2014, 0x2013, 0xb7) + ']');
for (const f of ['public/gov/gov.js', 'public/gov/gov-model.js', 'public/gov/gov.css', 'public/data/gov/seoul-gov.json', 'docs/research/GOVERNANCE.md']) assert.ok(!bad.test(readFileSync(new URL(f, root), 'utf8')), f);
console.log(`gov-sim ok: city satisfaction ${a.city.sat}, approval ${(a.city.approval * 100).toFixed(1)}%, evaluate ${ms.toFixed(1)} ms`);
