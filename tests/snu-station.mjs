// The walls of the streets round Seoul Nat'l Univ. station: the registry holds what data/snu-station says, each entry on its own building.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, buildingsOf, centre, merged } from '../scripts/snu-station/build.mjs';
import { raiseRows } from '../scripts/lib/raise-rows.mjs';

assert.equal(raiseRows({ file: 'data/snu-station/heights.json', tag: 'snu-heights', check: true }), 0, 'run node scripts/snu-station/heights.mjs');
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { text } = merged();
assert.equal(text, read('public/data/building-colors.json'), 'run node scripts/snu-station/build.mjs');
const FIELDS = ['roof', 'accent', 'wall', 'style', 'floors', 'bayWidth', 'detail', 'windows', 'frontage'], seen = new Set();
for (const a of AREAS) {
  const f = new URL(`../data/snu-station/${a}.json`, import.meta.url);
  if (!fs.existsSync(f)) continue;
  for (const e of JSON.parse(fs.readFileSync(f)).buildings) {
    const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts);
    assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
    assert.ok(e.source || FIELDS.every(k => e[k] === undefined || e.estimated?.includes(k)), `${e.n}: name a source or mark the fields as estimated`);
    if (e.floors) assert.ok(b.h / e.floors > 2.3 && b.h / e.floors < 6.5, `${e.n}: ${e.floors} storeys in ${b.h.toFixed(1)} m`);
    // the entry must not recolour a neighbour: the game compares centres within r = 2 m
    assert.equal(buildingsOf(chunk).filter(q => { const [u, v] = centre(q.pts); return Math.hypot(u - x, v - z) < 2; }).length, 1, `${e.n}: another building has the same centre`);
  }
}
console.log('snu-station: ok,', seen.size, 'buildings');
