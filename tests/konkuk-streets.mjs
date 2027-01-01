// The streets round Konkuk Univ. Station: borders of the three areas, every wall entry on its own building, heights in place, fronts with a source.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, areaOf } from '../scripts/konkuk/areas.mjs';
import { registry } from '../scripts/konkuk/build.mjs';
import { src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(areaOf(8000, 2700), 'food'); assert.equal(areaOf(7920, 2900), 'rodeo'); assert.equal(areaOf(7850, 3080), 'lamb'); assert.equal(areaOf(0, 0), null);
assert.equal(registry().text, read('public/data/building-colors.json'), 'run node scripts/konkuk/build.mjs');
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = new Set(); let walls = 0;
for (const a of AREAS) for (const e of JSON.parse(read(`data/konkuk/${a}.json`)).buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts); walls++;
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x, z), a, `${e.id}: belongs to another area`);
  assert.ok(e.source && e.estimated?.length, `${e.id}: name the source and what is estimated`);
  assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.id}: too blue, the shader would choose its own cladding`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.ok(!buildingsOf(chunk).some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && q.h > 4.1 && Math.hypot(u - x, v - z) < 2; }), `${e.id}: a neighbour shares its centre`);
}
const { rows } = JSON.parse(read('data/konkuk/heights.json'));
for (const r of rows) {
  const [chunk, i] = r.id.split('/'), h = buildingsOf(chunk)[+i].h;
  assert.ok(Math.abs(h - r.to) < .06, `${r.id}: ${h} m on the map, ${r.to} m in the list. Run node scripts/konkuk/heights.mjs`);
  assert.ok(r.to > r.was && r.est && r.source, `${r.id}: a height needs its source and the mark of an estimate`);
}
let fronts = 0, looked = 0;
for (const a of AREAS) for (const w of JSON.parse(fs.readFileSync(src('konkuk-' + a), 'utf8')).walls) {
  assert.match(w.note, /^(road view of Kakao Map|estimate)/); if (w.note !== 'estimate') looked++; fronts += w.bays.filter(Boolean).length;
}
assert.ok(walls > 450 && rows.length > 150 && looked > 900, 'entries went missing');
console.log(`konkuk streets ok: ${walls} walls, ${rows.length} heights, ${fronts} fronts, ${looked} shop walls after the road view`);
