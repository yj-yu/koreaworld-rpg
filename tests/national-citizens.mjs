import assert from 'node:assert/strict';
import fs from 'node:fs';
import { earns } from '../public/lib/kr-occupation.js';
import { createDirectory, matches } from '../public/npc/national-citizens.js';
const get = f => JSON.parse(fs.readFileSync('public/data/npc/' + f + '.json'));
const areas = get('citizen-areas'), tables = get('ko-personas-tables');
const roster = get('seoul-citizens'), routines = get('routines'), pool = get('spawn-pool');
const d = createDirectory(areas, tables, roster, routines, pool);
assert.deepEqual(new Set(d.regions.map(r => r.sido)), new Set(tables.provinces));
assert.equal(new Set(d.regions.map(r => r.key)).size, d.regions.length);
const ids = new Set(), districts = new Set(), stops = new Set();
const templates = JSON.stringify(routines);
let homemakers = 0, retired = 0;
// Tile keys predate the roadside offset, which can move a stop across an edge.
for (const file of fs.readdirSync('public/korea').filter(f => /^bs_.*\.json$/.test(f))) {
  for (const [x,z] of JSON.parse(fs.readFileSync('public/korea/' + file))) stops.add(x + ',' + z);
}
for (const area of d.regions) {
  const list = d.list(area, false);
  assert.ok(list.length >= 120);
  assert.ok(new Set(list.map(n => n.occupation)).size >= 8);
  for (const n of list) {
    assert.ok(n.age >= 19 && !ids.has(n.uuid));
    ids.add(n.uuid);
    const point = d.spawn(n);
    assert.ok(Number.isFinite(point.lat) && Number.isFinite(point.lon));
    assert.equal(point.u,n.uuid);
    const employed = routines.plans[n.base || n.uuid].some(row => row[2] === 'work_focus');
    assert.equal(earns(n), employed, n.occupation);
    if (!area.stops) continue;
    assert.equal(!!n.anchors.work, employed, n.occupation);
    assert.equal(n.planW.some(r => r[2] === 'work_focus'), employed);
    assert.ok(n.planR.every(row => n.anchors[row[3]]), 'rest day locations exist');
    if (n.occupation === '가사') homemakers++;
    if (n.occupation === '은퇴') retired++;
    assert.equal(n.province,area.sido);
    assert.equal(n.streetId, ['kr',area.sido,area.district,n.base].join(':'));
    assert.ok(n.hobbies_and_interests && n.plan === n.planW && n.plan.length); // 출근 시각은 work-day.js 가 직업과 id로 옮긴다
    assert.ok(n.plan.every(row => n.anchors[row[3]]));
    assert.ok(n.persona.includes(area.district));
    districts.add(n.region);
  }
  if (!area.stops) continue;
  const n = list.at(-1), restored = d.resolve(n.uuid, true);
  assert.equal(restored.displayName, n.displayName);
  assert.equal(restored.streetId, n.streetId);
  assert.equal(restored.occupation, n.occupation);
  assert.equal(restored.plan, routines.plansRest[n.base]);
  assert.deepEqual(restored.anchors, n.anchors);
  for (const [x,z] of area.stops) {
    assert.ok(stops.has(x + ',' + z), 'arrival in real stop data');
  }
}
assert.ok(ids.size >= 15000);
assert.ok(homemakers > 0 && retired > 0);
assert.equal(JSON.stringify(routines), templates, 'a local day must not change the shared templates');
assert.equal(d.resolve('national:missing:invalid'), undefined);
const busan = d.list(d.regions.find(r => r.sido === '부산'))[50];
for (const q of [busan.displayName, String(busan.age), Math.floor(busan.age / 10) + '0대', busan.occupation, '부산', busan.hobbies_and_interests.split(',')[0]]) assert.ok(matches(busan,q));
assert.ok(!matches(busan,'zzzzz'));
assert.ok(!fs.readFileSync('index.html','utf8').includes('data-c="npc-btn"'));
assert.ok(JSON.parse(fs.readFileSync('public/data/phone.json')).apps.some(a=>a[0]==='citizens'));
console.log('[PASS] nationwide personas',ids.size,'regional areas',districts.size,'provinces',tables.provinces.length);
