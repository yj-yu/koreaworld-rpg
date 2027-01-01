// The streets round Nakwon Arcade: borders of the five areas, and every wall entry on its own building in its own area.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { AREAS, areaOf } from '../scripts/jongno/areas.mjs';
import { registry } from '../scripts/jongno/build.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
assert.equal(areaOf(874, -688), 'nakwon'); assert.equal(areaOf(922, -527), 'nakwon'); assert.equal(areaOf(814, -1032), 'nakwon'); // the arcade, Tapgol Park, Unhyeongung
assert.equal(areaOf(690, -770), 'insadong'); assert.equal(areaOf(600, -700), 'insadong'); assert.equal(areaOf(1048, -766), 'donhwamun');
assert.equal(areaOf(1100, -600), 'donhwamun'); assert.equal(areaOf(496, -473), 'avenue'); assert.equal(areaOf(700, -300), 'avenue'); assert.equal(areaOf(1504, -327), 'samga'); assert.equal(areaOf(1470, -252), 'samga'); assert.equal(areaOf(1500, -200), null); assert.equal(areaOf(1850, -400), null); assert.equal(areaOf(1500, -900), null); assert.equal(areaOf(0, 0), null); assert.equal(areaOf(700, -1200), null); assert.equal(areaOf(1053, -1260), null);
assert.equal(registry().text, fs.readFileSync(new URL('../public/data/building-colors.json', import.meta.url), 'utf8'), 'run node scripts/jongno/build.mjs');
execFileSync(process.execPath, ['scripts/jongno/heights.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'inherit' });
const FIELDS = ['roof', 'accent', 'wall', 'style', 'floors', 'bayWidth', 'detail', 'windows', 'frontage'], seen = new Set();
for (const a of AREAS) for (const e of JSON.parse(fs.readFileSync(new URL(`../data/jongno/${a}.json`, import.meta.url))).buildings) {
  const [chunk, i] = e.id.split('/'), b = buildingsOf(chunk)[+i], [x, z] = centre(b.pts);
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.equal(areaOf(x, z), a, `${e.n}: belongs to another area`);
  assert.ok(e.source || FIELDS.every(k => e[k] === undefined || e.estimated?.includes(k)), `${e.n}: name a source or mark the fields as estimated`);
  if (e.floors) assert.ok(b.h / e.floors > 2.3 && b.h / e.floors < 6.5, `${e.n}: ${e.floors} storeys in ${b.h.toFixed(1)} m`);
  // the entry must not recolour a neighbour: the game compares centres within r = 2 m
  assert.equal(buildingsOf(chunk).filter(q => { const [u, v] = centre(q.pts); return Math.hypot(u - x, v - z) < 2; }).length, 1, `${e.n}: another building has the same centre`);
}
console.log('jongno: ok,', seen.size, 'buildings');
