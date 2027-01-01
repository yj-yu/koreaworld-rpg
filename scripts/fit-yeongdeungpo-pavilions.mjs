// Run after fit-yeongdeungpo.mjs, or after regenerating ARCH instances.
// The map and archived cluster assignments stay intact. Only the optional
// ?arch=1 renderer substitutes residential roofs for the five plaza buildings.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';

const file = p => new URL('../public/' + p, import.meta.url);
const hash = b => createHash('sha256').update(b).digest('hex');
const source = readFileSync(file('chunks/c_-14_10.bin'));
const path = file('data/arch-inst/-14_10.bin'), data = readFileSync(path);
const catalogPath = file('data/building-archetypes.json');
const text = readFileSync(catalogPath, 'utf8'), catalog = JSON.parse(text);
const { instanceData: m } = catalog;
const record = JSON.parse(readFileSync(file('data/arch-map/index.json'))).chunks['c_-14_10.bin'];
assert.equal(record.chunkSha256, hash(source));
assert.equal(data.toString('hex', 16, 48), record.chunkSha256);
assert.equal(data.toString('ascii', 0, 4), 'ARCH');
assert.equal(data.readUInt16LE(4), 2);
assert.equal(data.readUInt16LE(14), record.count);
assert.equal(data.length, 48 + 28*data.readUInt16LE(12));
assert.equal(m.bytes, m.files*48 + m.records*28);
assert.equal(m.records, catalog.activation.combined);

// Check all five original heights, types, flags and polygons before editing.
const ids = new Map([[138,9],[146,9],[147,9],[148,9],[157,7]]);
const points = createHash('sha256');
let pos = 20;
for (let i = 0; i <= 157; i++) {
  const end = pos + 6 + source.readUInt16LE(pos+4)*4;
  if (ids.has(i)) points.update(source.subarray(pos,end));
  pos = end;
}
assert.equal(points.digest('hex'),'f7df68b74a311079ad283766716b19acc00bb92f1e98a5613996a9e63f057a55');

const keep = [];
let previous = -1, removed = 0;
for (let i = 48; i < data.length; i += 28) {
  const bi = data.readUInt16LE(i+26);
  assert.ok(bi > previous && bi < record.count);
  previous = bi;
  if (ids.has(bi)) {
    assert.equal(data.readUInt16LE(i+24), ids.get(bi), 'Check the new plaza archetype');
    assert.equal(data.readFloatLE(i+20), 3.5);
    removed++;
  } else keep.push(data.subarray(i,i+28));
}
if (removed) {
  assert.ok(!process.argv.includes('--check'), 'Run fit-yeongdeungpo-pavilions.mjs');
  const out = Buffer.concat([data.subarray(0,48), ...keep]);
  out.writeUInt16LE(keep.length, 12);
  const serialize = () => JSON.stringify(catalog, null, 2) + '\n';
  assert.ok(text === serialize(), 'Unexpected catalog formatting');
  // Like fit-yongsan-plaza, update totals without counting a protected
  // storefront. These buildings have no shop signs or retail assignments.
  const counts = new Map(catalog.archetypes.map(a => [a.id, a.activatedAdditional]));
  updateArchStorefrontCoverage(catalog, counts, {}, m.records-removed, m.files, m.bytes-28*removed);
  writeFileSync(path, out);
  writeFileSync(catalogPath, serialize());
}
console.log('Times Square plaza, ARCH rows removed', removed);
