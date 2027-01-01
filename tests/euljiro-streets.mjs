// Euljiro 3-ga to 5-ga: every wall entry on its own building, and the shop fronts seen in the street marked as such.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, areaOf, registry } from '../scripts/euljiro/build.mjs';
import { src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(registry().text, read('public/data/building-colors.json'), 'run node scripts/euljiro/build.mjs');
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = new Set(); let walls = 0;
for (const a of AREAS) for (const e of JSON.parse(read(`data/euljiro/${a}.json`)).buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts); walls++;
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x), a, `${e.n}: belongs to another area`);
  assert.ok(x > 700 && x < 2070 && z < 360, `${e.n}: outside Euljiro`);
  assert.ok(e.source && e.estimated?.length, `${e.n}: name the source and what is estimated`);
  assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${e.n}: too blue, the shader would choose its own cladding`);
  // a storey of the pattern has a believable height
  if (e.floors) assert.ok(b.h / e.floors > 2.4 && b.h / e.floors < 5, `${e.n}: ${e.floors} storeys in ${b.h} m`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.ok(!buildingsOf(chunk).some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && Math.hypot(u - x, v - z) < 2; }), `${e.n}: a neighbour shares its centre`);
}
const list = JSON.parse(fs.readFileSync(src('jongno-euljiro'), 'utf8')).walls, looked = list.filter(w => w.note.startsWith('road view'));
assert.ok(looked.length > 400, 'fronts seen in the street');
for (const w of list) assert.ok(w.note === 'estimate' || w.note.startsWith('road view of Kakao Map'), `${w.at}: neither seen nor marked as an estimate`);
console.log('euljiro streets ok:', walls, 'buildings and', looked.length, 'shop walls seen,', list.length - looked.length, 'shop walls estimated');
