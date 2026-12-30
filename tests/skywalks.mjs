// Footbridges outside Seoul: every fact names its source, every line crosses the water of the game's own land cover from shore to shore.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { onLine, fitValley } from '../public/skywalks/fit.js';
import { PLACES } from '../public/skywalks/places.js';
import { wet } from '../scripts/bake-footbridges.mjs';

const { abs, hypot, sin, PI } = Math;
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
execFileSync(process.execPath, ['scripts/bake-footbridges.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });

const table = read('data/skywalks/footbridges.json');
const baked = read('public/data/skywalks/footbridges.json');
assert.equal(baked.length, table.bridges.length + table.known.length);
assert.deepEqual(PLACES.map(p => p[0]), baked.map(b => b.id));
assert.equal(new Set(PLACES.map(p => p[0])).size, PLACES.length, 'every bridge once');

for (const b of [...table.bridges, ...table.known]) for (const a of b.at) assert(table.sources[a.split(' ')[0]], `${b.id}: unknown source ${a}`);
for (const b of table.bridges) {
  for (const k of ['len', 'w', 'form', 'deck']) assert(b[k], `${b.id}: no ${k}`);
  for (const k of ['main', 'tower', 'up', 'shape']) assert(k in b || b.est.includes(k) || k !== 'up' && b.form === 'none' || b.fit === 'ground' || k === 'main' && b.form === 'one', `${b.id}: ${k} is neither given nor marked as an estimate`);
  for (const [from, to, opens, closes] of b.hours || []) assert(from >= 1 && to <= 12 && opens < closes, `${b.id}: hours`);
  assert(!b.hours || Array.from({ length: 12 }, (_, i) => i + 1).every(m => b.hours.filter(([f, t]) => (f <= t ? m >= f && m <= t : m >= f || m <= t)).length === 1), `${b.id}: one row of hours for each month`);
}
const fresh = baked.filter(b => b.form);
for (const b of fresh.filter(b => b.lake)) {
  const at = t => wet(...onLine(b, t));
  let n = 0;
  for (let i = -20; i <= 20; i++) if (at(b.len * .45 * i / 20)) n++;
  assert(n >= 29, `${b.id}: only ${n} of 41 points over water`);
  for (const s of [-1, 1]) assert([10, 20, 30].some(d => !at(s * (b.len / 2 + d))), `${b.id}: ends in the water`); // cells of 40 m
}

// Existing models of bridges keep their place: nothing here stands on one of them
const heroes = read('public/data/world-static.json').heroLandmarks.filter(h => /^sky-|bridge/.test(h.id));
const O = read('public/chunks/manifest.json').origin;
for (const b of fresh) for (const h of heroes) {
  const d = hypot((h.lon - O.lon) * O.kx - b.x, -(h.lat - O.lat) * O.kz - b.z);
  assert(d > b.len / 2 + 20, `${b.id} stands on ${h.id} (${Math.round(d)} m)`);
}

// A gorge that runs north east: the bridge is laid across it, over its floor
{
  const height = (x, z) => 100 - 60 * Math.exp(-(((x - z) / Math.SQRT2 - 12) ** 2) / 900);
  const line = fitValley({ x: 0, z: 0, len: 120 }, height, { reach: 30 });
  assert(line.drop > 45, `over ${line.drop} m`);
  assert(abs(sin(line.yaw - 3 * PI / 4)) < .25, `${line.yaw * 180 / PI} degrees`);
}
console.log(`skywalks: ${baked.length} bridges`);
