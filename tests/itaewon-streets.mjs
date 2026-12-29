// The streets round Itaewon Station: borders of the three areas, every wall entry on its own building, and every front either seen in the street or marked as an estimate.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, areaOf } from '../scripts/itaewon/areas.mjs';
import { registry } from '../scripts/itaewon/build.mjs';
import { src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(areaOf(1330, 3499), 'north'); assert.equal(areaOf(1200, 3625), 'west'); assert.equal(areaOf(1610, 3645), 'east'); assert.equal(areaOf(0, 0), null);
assert.equal(registry().text, read('public/data/building-colors.json'), 'run node scripts/itaewon/build.mjs');
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = new Set(); let walls = 0;
for (const a of AREAS) for (const e of JSON.parse(read(`data/itaewon/${a}.json`)).buildings) {
  const [chunk, i] = e.id.split('/'), [x, z] = centre(buildingsOf(chunk)[+i].pts); walls++;
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x, z), a, `${e.id}: belongs to another area`);
  assert.ok(e.source && e.estimated?.length, `${e.id}: name the source and what is estimated`);
  assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.id}: too blue, the shader would choose its own cladding`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.ok(!buildingsOf(chunk).some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && q.h > 4.1 && Math.hypot(u - x, v - z) < 2; }), `${e.id}: a neighbour shares its centre`);
}
assert.ok(walls >= 250, `${walls} buildings`);
let looked = 0, fronts = 0, guessed = 0;
for (const a of AREAS) for (const w of JSON.parse(fs.readFileSync(src('itaewon-' + a), 'utf8')).walls) {
  assert.equal(areaOf(...w.at), a, `${w.at}: belongs to another area`);
  if (w.note === 'estimate') guessed++;
  else { assert.match(w.note || '', /^road view/, `${w.at}: neither seen nor marked as an estimate`); looked++; fronts += w.bays.filter(Boolean).length; }
}
assert.ok(looked >= 320, `${looked} walls seen in the street`);
console.log('itaewon streets ok:', walls, 'buildings and', fronts, 'fronts on', looked, 'walls seen,', guessed, 'walls estimated');
