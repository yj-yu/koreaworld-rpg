// Bend the east and lakeside footways around the two existing mall walls.
// Keep the 2.6 m widths and the joins, including the shared southern fork.
// Rebuild with --write. The unmodified run only reports a stale output.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const file = name => new URL('../public/'+name, import.meta.url);
const name = 'c_22_11.bin', path = file('chunks/'+name);
const index = file('data/arch-map/index.json'), inst = file('data/arch-inst/22_11.bin');
const digest = b => createHash('sha256').update(b).digest('hex');
const from = 'ae618c20e415eb31c1b6ad29b994abd2b9556038daf9fdce9d470ea991a32fed';
const to = '81e12d236431c3bd6dd55e3395d569082a1f2c0e043e668d17396f7eee9d84cd';
const input = readFileSync(path), before = digest(input);
assert.ok([from,to].includes(before), 'Review any changes in Jamsil before fitting the paths');
const {buildings,roads} = decodeChunk(Uint8Array.from(input).buffer);
const fork = [11187,5909.9];
roads[8].pts.set([11215.3,5755.1,11224.9,5762.4,11259.3,5848.7],2);
roads[92].pts.set([11116.1,5934.3,11129.2,5933.5,11134.9,5933.1,11165.3,5919.8,
  11175.6,5915.2,...fork,11201.8,5902.1],24);
roads[94].pts.set(fork);
const out = Buffer.from(encodeChunk(22,11,buildings,roads));
assert.equal(digest(out),to, 'Unexpected changes to the surrounding block');

// Both runtime lookups authenticate the entire tile, including footways.
const text = readFileSync(index,'utf8'), ref = JSON.parse(text).chunks[name];
const instances = readFileSync(inst);
assert.equal(instances.toString('ascii',0,4),'ARCH');
assert.equal(instances.readUInt16LE(14),buildings.length);
const changes = [];
if (before !== to) changes.push([path,out]);
const header = instances.toString('hex',16,48);
assert.ok([from,to].includes(header) && [from,to].includes(ref.chunkSha256));
if (header !== to) {
  instances.write(to,16,'hex');
  changes.push([inst,instances]);
}
if (ref.chunkSha256 !== to) {
  assert.equal(text.split(from).length,2);
  changes.push([index,text.replace(from,to)]);
}
if (process.argv.includes('--write')) {
  for (const [url,data] of changes) writeFileSync(url,data);
} else assert.equal(changes.length,0,'Run node scripts/fit-jamsil-walks.mjs --write');
console.log('Jamsil footways, changed files',changes.length);
