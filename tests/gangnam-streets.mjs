// The streets round Gangnam Station: borders of the three areas, every wall entry on its own building, and the fronts seen in the street in place.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, areaOf } from '../scripts/gangnam/areas.mjs';
import { registry } from '../scripts/gangnam/build.mjs';
import { raiseRows } from '../scripts/lib/raise-rows.mjs';
import { SEEN } from '../scripts/gangnam/fronts-seen.mjs';
import { src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(areaOf(4381, 7386), 'east'); assert.equal(areaOf(4185, 7269), 'west'); assert.equal(areaOf(4530, 7723), 'south'); assert.equal(areaOf(4240, 7800), 'south'); assert.equal(areaOf(0, 0), null);
assert.equal(registry().text, read('public/data/building-colors.json'), 'run node scripts/gangnam/build.mjs');
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = new Set(); let walls = 0;
for (const a of AREAS) for (const e of JSON.parse(read(`data/gangnam/${a}.json`)).buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts); walls++;
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x, z), a, `${e.n}: belongs to another area`);
  assert.ok(e.source && e.estimated?.length, `${e.n}: name the source and what is estimated`);
  assert.ok(b.h > 4.1, `${e.n}: hidden under a model`);
  assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.n}: too blue, the shader would choose its own cladding`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.ok(!buildingsOf(chunk).some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && q.h > 4.1 && Math.hypot(u - x, v - z) < 2; }), `${e.n}: a neighbour shares its centre`);
}
const files = Object.fromEntries(AREAS.map(a => [a, JSON.parse(fs.readFileSync(src('gangnam-' + a), 'utf8'))])); let fronts = 0;
for (const [key, bays] of Object.entries(SEEN)) {
  const [x, z, face] = key.split(',').map(Number), w = files[areaOf(x, z)].walls.find(q => q.at[0] === x && q.at[1] === z && q.face === face);
  assert.ok(w, `${key}: run node scripts/gangnam/fronts-seen.mjs`); assert.match(w.note, /^road view/);
  bays.forEach((o, i) => { if (o) { fronts++; assert.deepEqual(w.bays[i], JSON.parse(JSON.stringify(o)), `${key} bay ${i}: run node scripts/gangnam/fronts-seen.mjs`); } });
}
// what was not looked at says so
const all = Object.values(files).flatMap(j => j.walls), later = all.filter(w => /^road view of Kakao Map, .*looked at 2026-12-30/.test(w.note));
for (const w of all) assert.ok(w.note === 'estimate' || SEEN[[...w.at, w.face].join()] || later.includes(w), `${w.at}: neither seen nor marked as an estimate`);
assert.ok(later.length > 1000, 'the walls looked at in the second round are gone');
assert.equal(raiseRows({ file: 'data/gangnam/heights.json', tag: 'gangnam-heights', check: true }), 0, 'run node scripts/gangnam/heights.mjs');
console.log('gangnam streets ok:', walls, 'buildings,', fronts, 'fronts of the first round,', later.length, 'shop walls of the second,', all.filter(w => w.note === 'estimate').length, 'walls estimated');
