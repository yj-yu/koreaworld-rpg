// Rebuild entirely offline and independently match every stop back to a tile.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { generate, target } from '../scripts/regional-relay/build.mjs';
import { districts } from '../scripts/regional-relay/districts.mjs';
import { loadBoundaries } from '../scripts/regional-relay/geography.mjs';
import { verifyCatalogue } from '../scripts/regional-relay/validate.mjs';

const project = resolve(import.meta.dirname, '..');
const { values } = parseArgs({ options: { source: { type: 'string', default: project } } });
const source = resolve(values.source);
const read = path => JSON.parse(readFileSync(join(source, path), 'utf8'));
const centers = districts(read('data/gov/korea-sigungu-2025.json').rows);
const directory = join(project, target);
const metadata = readFileSync(join(directory, 'directory.js'), 'utf8');
assert.doesNotMatch(metadata, /\bimport\b|\bfetch\b|["']stops["']|rel-q/);
assert.ok(Buffer.byteLength(metadata) < 24576, 'Only region and district summaries belong in the directory');
const packsDir = join(directory, 'packs');
const names = readdirSync(packsDir).filter(name => name.endsWith('.json'));
assert.deepEqual(names.sort(), REGIONS.map(r => r.id + '.json').sort());
const packs = new Map();
for (const { id } of REGIONS) {
  const data = readFileSync(join(packsDir, id + '.json'), 'utf8');
  assert.ok(Buffer.byteLength(data) <= 49152, id + ' pack needs splitting before it grows further');
  assert.ok(data.trimEnd().split('\n').length <= 400);
  packs.set(id, JSON.parse(data));
}

const lookup = loadBoundaries(source, centers);
const result = verifyCatalogue(REGIONS, packs, centers, lookup);
assert.equal(result.districts, centers.filter(c => c.id).length, 'Every eligible city and county has a route');
assert.equal(result.districts, 153);
assert.equal(result.counties, 76);
for (const [lat, lon, expected] of [
  [35.004785, 128.060506, '사천시'], // 사천시청
  [35.16839, 128.32644, '진주시'], // 이반성면사무소
  [36.796416, 127.046845, '아산시'], // 탕정우체국
  [36.788293, 127.001794, '아산시'], // 아산시청
  [37.4844245, 130.9057808, '울릉군'],
  [37.3707694, 128.3902035, '평창군'],
]) assert.equal(lookup({ lat, lon })?.name, expected);
for (const [lat, lon, wrong] of [[35.2347, 128.3575, '사천시'], [36.35, 126.9167, '아산시']]) {
  assert.notEqual(lookup({ lat, lon })?.name, wrong);
}
assert.ok(result.routes >= 400 && result.countyRoutes >= 180, 'Keep routes for smaller towns');
assert.ok(result.postal >= 80, 'Prefer named postal stops where the tiles have them');
const towns = REGIONS.flatMap(r => r.districts.map(d => d.name));
for (const name of ['울릉군', '신안군', '완도군', '진도군', '제주시', '서귀포시']) {
  assert.ok(towns.includes(name), 'Missing island coverage: ' + name);
}

// Reverse the projection independently of the classifier. Six decimals of
// rounding can move the point by <0.06 m on either axis. Match both axes
// and the complete Korean label, including side-of-road annotations.
const { origin } = read('public/chunks/manifest.json');
const outstanding = new Map();
for (const routes of packs.values()) for (const route of routes) {
  for (const [name, , lat, lon] of route.stops) {
    const x = (lon - origin.lon) * origin.kx;
    const z = (origin.lat - lat) * origin.kz;
    if (!outstanding.has(name)) outstanding.set(name, []);
    outstanding.get(name).push({ x, z });
  }
}
const tiles = readdirSync(join(source, 'public/korea')).filter(name => /^bs_-?\d+_-?\d+\.json$/.test(name));
for (const file of tiles) {
  for (const [x, z, , , name] of read('public/korea/' + file)) {
    const wanted = outstanding.get(name);
    if (!wanted) continue;
    const index = wanted.findIndex(p => Math.abs(x / 10 - p.x) < 0.06 && Math.abs(z / 10 - p.z) < 0.06);
    if (index < 0) continue;
    wanted.splice(index, 1);
    if (!wanted.length) outstanding.delete(name);
  }
}
assert.deepEqual([...outstanding.keys()], [], 'Unmatched stop coordinates or labels');
assert.deepEqual(generate(source, project, true), REGIONS, 'Rebuild changed the directory');
console.log('[PASS] Regional relay', result);
