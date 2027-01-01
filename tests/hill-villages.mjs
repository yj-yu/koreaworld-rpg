// Shopkeepers at the doors of Buam-dong, Seongbuk-dong and the Eunpyeong hanok village: each before a shop front of data/streets that was looked at, the same for everybody
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DOORS, doors, outside } from '../public/visit/hill-villages.js';
import { PLACES } from '../public/visit/places.js';
const fronts = ['buam', 'seongbuk', 'seongbukro', 'eunpyeong'].flatMap(k => JSON.parse(fs.readFileSync(new URL(`../data/streets/${k}/fronts.json`, import.meta.url))).walls).filter(w => !/estimate$/.test(w.note));
let all = 0;
for (const name of Object.keys(DOORS)) {
  const place = PLACES.find(p => p.id === 'door-' + name), rows = doors(name); assert.ok(place, name);
  assert.equal(new Set(rows.map(q => q.id)).size, rows.length); all += rows.length;
  for (const q of rows) {
    const w = fronts.find(f => Math.hypot(f.at[0] - q.x, f.at[1] - q.z) < 1.7); assert.ok(w, `${name} ${q.id}: no shop front here`);
    const dx = q.x - w.at[0], dz = q.z - w.at[1]; assert.ok(dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw) > .8, `${name} ${q.id} stands in the wall`);
    assert.ok(Math.hypot(q.x - place.x, q.z - place.z) < place.r + 60, `${name} ${q.id} is out of reach of its place`);
  }
  assert.equal(typeof (await place.load()).create, 'function');
}
let out = 0; for (let t = 0; t < 2000; t++) out += outside('door-buam-3', t * 240);
assert.ok(out / 2000 > .3 && out / 2000 < .55, 'about two in five are at the door'); assert.equal(outside('a', 10), outside('a', 230));
console.log(`[PASS] ${all} shopkeepers at real fronts`);
