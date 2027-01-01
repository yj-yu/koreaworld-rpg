// The streets round Seongsu Station: borders of the three areas, every wall entry on its own building, every front seen or marked as an estimate.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, BOX, areaOf } from '../scripts/seongsu/areas.mjs';
import { registry } from '../scripts/seongsu/build.mjs';
import { src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { DISTRICTS } from '../public/props-ext/storefronts.js';
import { WALLS } from '../public/places/seongsu-popups-street.js';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(areaOf(6790, 2440), 'station'); assert.equal(areaOf(6738, 2637), 'yeonmu'); assert.equal(areaOf(7100, 2680), 'east'); assert.equal(areaOf(0, 0), null);
assert.deepEqual(DISTRICTS.find(d => d.files[0] === 'seongsu-station').box, BOX);
assert.equal(registry().text, read('public/data/building-colors.json'), 'run node scripts/seongsu/build.mjs');
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = new Set(); let walls = 0;
for (const a of AREAS) for (const e of JSON.parse(read(`data/seongsu/${a}.json`)).buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts); walls++;
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x, z), a, `${e.n}: belongs to another area`);
  assert.ok(e.source && e.estimated?.length, `${e.n}: name the source and what is estimated`);
  assert.ok(e.style === 'glass' || linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.n}: too blue, the shader would choose its own cladding`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.ok(!buildingsOf(chunk).some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && Math.hypot(u - x, v - z) < 2; }), `${e.n}: a neighbour shares its centre`);
}
let looked = 0, estimates = 0;
for (const a of AREAS) for (const w of JSON.parse(fs.readFileSync(src('seongsu-' + a), 'utf8')).walls) {
  const own = /pop-up/.test(w.note); w.note === 'estimate' ? estimates++ : own || looked++;
  assert.match(w.note, /^(?:estimate$|road view |the street of the pop-up)/, `${w.at}: neither seen nor marked as an estimate`);
  // the pop-up street draws these walls itself, a front in the same place would flicker
  const on = Object.values(WALLS).some(({ a: p, b: q }) => { const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), t = ((w.at[0] - p[0]) * dx + (w.at[1] - p[1]) * dz) / L / L; return t > 0 && t < 1 && Math.abs((w.at[0] - p[0]) * dz - (w.at[1] - p[1]) * dx) / L < 1.5; });
  if (on) assert.ok(w.bays.every(b => !b), `${w.at}: drawn by seongsu-popups-street.js already`);
}
console.log('seongsu streets ok:', walls, 'buildings,', looked, 'shop walls seen,', estimates, 'estimated');
