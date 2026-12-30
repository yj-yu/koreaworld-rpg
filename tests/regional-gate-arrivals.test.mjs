import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildSite } from './lib/countryside.mjs';
import * as village from '../public/countryside/village/index.js';
import { customsOf } from '../public/countryside/village/customs.js';
import { toRow } from '../public/app-ext/regional/place.js';
import { copyStop, matches } from '../public/app-ext/regional/access/plan.js';
import { villages } from '../scripts/regional-services/hamlets.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { clear } from '../scripts/lib/country/ground.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { nearRail } from '../scripts/lib/korea-cells.mjs';

const json = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const index = json('app-ext/regional-index.json');
const gates = index.nearby.hamlet.flatMap(row => json('korea/regional-pages/' + row.at(-1) + '.json'));
const display = row => toRow(row, index.sources, index.areas);

test('the guide keeps a checked walking start without moving its pin', () => {
  const row = gates.find(r => r[1] === 48284 && r[2] === -78319);
  assert.equal(row[0], '마현2리 (근남면)');
  const view = display(row), copy = copyStop(view);
  assert.deepEqual(copy.slice(3,5), [48284,-78319]);
  assert.deepEqual(copy[6], { gate: [2,0] });
  assert.ok(matches([view],[copy]));
  view[6].gate[0]++;
  assert.ok(!matches([view],[copy]));
  assert.equal(copyStop([...copy.slice(0,6), { gate: [3,1] }]).length, 5);
  for (const invalid of [0,24,48,-1,49,20.5,'26',[2,0],null]) {
    assert.equal(display([...row.slice(0,5), invalid]).length, 5);
  }
  assert.equal(display([...row.slice(0,3),'bus',row[4],26]).length, 5);
});

test('each offset clears actual village geometry, stays on land and remains in the same township', () => {
  const pending = new Map(gates.filter(r => r.length > 5).map(r => [r[1]+','+r[2],r]));
  assert.ok(pending.size > 600 && new Set([...pending.values()].map(r => r[4])).size > 110);
  const locate = boundaryTowns();
  const env = { H: () => 12, day: 70, hour: 12, xz: lat => [0,-lat] };
  for (const v of villages()) {
    const key = Math.round(v.gate.x) + ',' + Math.round(v.gate.z);
    const row = pending.get(key);
    if (!row) continue;
    const [sido,county,town] = v.area.split('|'), names = { sido, county, town };
    const site = { ...v.gate, k: 'g'+v.key, v, town: names, customs: customsOf(v,names) };
    const { solids } = buildSite(village, site, env);
    const gap = (x,z) => Math.min(...solids.map(([a,b,r]) =>
      Math.hypot(Math.max(0, Math.abs(a-x)-r), Math.max(0, Math.abs(b-z)-r))));
    const [, , , x,z,, {gate: [dx,dz]}] = display(row);
    assert.ok(gap(x,z) < .4, row[0]);
    const a = x+dx, b = z+dz;
    assert.ok(Math.hypot(dx,dz) <= 3 && gap(a,b) >= .6);
    assert.equal(locate(a,b), v.area);
    assert.ok(clear(a,b,.6) && !nearRail([[a,b]],4));
    assert.ok(groundAt(a,b).every(c => [0,1,2,11,12].includes(c)));
    pending.delete(key);
  }
  assert.equal(pending.size, 0);
});
