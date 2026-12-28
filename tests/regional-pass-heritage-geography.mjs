// Rebuild against the committed Korean registers and test invalid candidates
// without downloading data or altering the generated files.
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { compile } from '../scripts/regional-pass/heritage-build.mjs';
import { selections } from '../scripts/regional-pass/heritage-history.mjs';
import { selections as west } from '../scripts/regional-pass/heritage-history-west.mjs';
import { selections as towns } from '../scripts/regional-pass/heritage-towns.mjs';
import { selections as landscapes } from '../scripts/regional-pass/heritage-trails.mjs';
import { selections as coast } from '../scripts/regional-pass/heritage-coast.mjs';
import {
  areaNames, indexSites, loadSources, resolveStop, title,
} from '../scripts/regional-pass/heritage-register.mjs';
import {
  decodeLand, inspectLegs, landReader, meters, project, tileAddress, waterGap,
} from '../scripts/regional-pass/heritage-geo.mjs';

const sources = loadSources();
const records = { tourism: [...selections, ...west, ...towns], trails: [...landscapes, ...coast] };
const generated = compile(sources, landReader(), records);
for (const [category, file] of generated.files) {
  const target = new URL('../public/data/regional-pass/heritage-' + category + '.json', import.meta.url);
  assert.equal(file.text, readFileSync(target, 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(file.routes, records[category].length);
  const parsed = JSON.parse(file.text);
  for (const [slug, area, , , , points] of parsed.rows) {
    const selection = records[category].find(row => row.id === slug);
    assert.equal(area, selection.area);
    assert.equal(points.length, selection.stops.length);
    for (const [i, [key, ko, en]] of selection.stops.entries()) {
      const [kind, region, number] = key.split('-');
      const source = sources.byRef.get(key).find(r =>
        r.name === ko && region === r.province_code && number === r.number && kind === r.kind_code);
      assert.ok(source, key);
      assert.deepEqual(points[i], [ko, en, Number(source.lat), Number(source.lon)]);
    }
  }
}
assert.ok(generated.measures.every(route => route.legs.every(leg => leg.length <= 10000)));
assert.ok(generated.measures.every(route => route.legs.every(leg => leg.water <= 800)));
assert.ok(generated.measures.some(route => route.area === '경북 울릉군'));
assert.ok(generated.measures.some(route => route.area === '경남 고성군'));
assert.ok(generated.measures.some(route => route.area === '강원 고성군'));

// A CSV reordering must leave the route order, identifiers and coordinates
// unchanged. A mistaken title, swapped county or missing row must not silently
// point a saved trip to an unrelated place.
const candidate = selections[0];
const [ref, name, en] = candidate.stops[0];
const row = sources.byRef.get(ref).find(r => r.name === name);
const mutated = (...changes) => ({
  areas: sources.areas,
  byRef: indexSites(changes.map(fields => ({ ...row, ...fields }))),
});
const lookup = (s, stop = candidate.stops[0]) => resolveStop(s, candidate.area, stop);
const expected = lookup(sources);
assert.deepEqual(lookup(mutated({ county: '가평군' }, {})), expected);
assert.deepEqual(lookup(mutated({}, { county: '가평군' })), expected);
assert.throws(() => lookup(mutated()), /missing site/);
assert.throws(() => lookup(mutated({}, {})), /Ambiguous/);
assert.throws(() => lookup(mutated({ county: '가평군' })), /missing site/);
assert.throws(() => lookup(mutated({ province: '경기' })), /missing site/);
assert.throws(() => lookup(mutated({ name: name + 'X' })), /missing site/);
assert.throws(() => lookup(mutated({ lat: row.lon, lon: row.lat })), /Coordinates/);
assert.throws(() => lookup(mutated({ lon: 'NaN' })), /Coordinates/);
assert.throws(() => lookup(mutated({ lat: 33.2 })), /offset/);
assert.throws(() => lookup(sources, ['wrong', name, en]), /reference/);
assert.throws(() => lookup(sources, [ref, name, name]), /display label/);
assert.throws(() => lookup({ byRef: sources.byRef, areas: new Map() }), /Unknown area/);
assert.throws(() => lookup(mutated({ name: '개인 소장 석탑' }), [ref, '개인 소장 석탑', en]), /site type/);
assert.throws(() => title('<a>'), /display label/);
assert.throws(() => title(' ' + name), /display label/);
assert.throws(() => title('line\nbreak', true), /display label/);
const unit = { short: '충북', name: '옥천군', lat: 36.3, lon: 127.6 };
assert.throws(() => areaNames([unit, unit]), /Duplicate area/);

const allLand = () => true;
const duplicate = { ...candidate, id: candidate.id + '-other' };
assert.throws(() => compile(sources, allLand, { tourism: [candidate, candidate] }), /Duplicate route/);
assert.throws(() => compile(sources, allLand, { tourism: [candidate, duplicate] }), /Repeated heritage/);
assert.throws(() => compile(sources, () => false, { tourism: [candidate] }), /water/);

// Land-cover coordinates span all four quadrants. Verify the exact edge,
// including a cell just to the west or north of the origin.
assert.deepEqual(tileAddress(0, 0), { file: 'lc_0_0.bin', index: 0 });
assert.deepEqual(tileAddress(-0.01, -0.01), { file: 'lc_-1_-1.bin', index: 159999 });
assert.deepEqual(tileAddress(-16000, 16000), { file: 'lc_-1_1.bin', index: 0 });
assert.deepEqual(tileAddress(15999, 15999), { file: 'lc_0_0.bin', index: 159999 });
assert.deepEqual(tileAddress(16000, -40), { file: 'lc_1_-1.bin', index: 159600 });
assert.throws(() => tileAddress(NaN, 0), /Invalid world/);
assert.throws(() => project(126, 37), /Coordinates/);

const tile = Buffer.alloc(160008);
tile.writeUInt32LE(0x434c4b53, 0);
tile.writeUInt16LE(400, 4);
tile.writeUInt16LE(40, 6);
tile[8] = 13;
assert.throws(() => decodeLand(deflateRawSync(tile.subarray(0, 8000))), /tile format/);
for (const offset of [0, 4, 6]) {
  const broken = Buffer.from(tile);
  broken[offset] = 0;
  assert.throws(() => decodeLand(deflateRawSync(broken)), /tile format/);
}
const bytes = deflateRawSync(tile);
let reads = 0;
const dry = landReader(() => { reads++; return bytes; });
assert.equal(dry(0, 0), false);
assert.equal(dry(39.99, 39.99), false);
assert.equal(dry(40, 0), true);
assert.equal(reads, 1);
for (let i = 1; i <= 8; i++) dry(i * 16000, 0);
assert.equal(reads, 9);
dry(0, 0);
assert.equal(reads, 10, 'old bake tiles should be released');

const from = project(36, 128);
const next = project(36.01, 128);
const far = project(36.3, 128);
const near = project(36.001, 128);
assert.equal(meters(from, from), 0);
assert.ok(Math.abs(meters(from, next) - 1112) < 1);
assert.equal(waterGap(from, next, allLand), 0);
assert.throws(() => inspectLegs([from, near], allLand, 120), /too close/);
assert.throws(() => inspectLegs([from, next, near], allLand, 120), /too close/);
assert.throws(() => inspectLegs([from, far], allLand, 120), /Long leg/);
const onlyBanks = (_x, z) => Math.abs(z - from.z) < 60 || Math.abs(z - next.z) < 60;
assert.throws(() => inspectLegs([from, next], onlyBanks, 120), /water crossing/);
console.log('[PASS] Heritage register, municipal identity, land coverage and route spacing');
