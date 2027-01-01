// The glass bridge between Avenuel and Young Plaza spans an open street.
// Its Overture polygon c883dd77-ca5c-47e0-82d7-888ee80f1bf7 matches OSM
// 711239221. Namdaemun-ro 7-gil runs through it via ways 1125774900,
// 711239222 and 1125774901 (© OpenStreetMap contributors, ODbL).
// https://fashionbiz.co.kr/article/130406
// https://www.doohnews.kr/news/articleView.html?idxno=263
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { propHostTest } from './lib/carriageway-buildings.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = p => root + 'public/' + p;
const hash = b => createHash('sha256').update(b).digest('hex');
const tile = file('chunks/c_0_0.bin'), world = file('chunks/manifest.json');
const inst = file('data/arch-inst/0_0.bin'), index = file('data/arch-map/index.json');
const src = readFileSync(tile), before = hash(src);
const { buildings, roads } = decodeChunk(Uint8Array.from(src).buffer);
const encode = () => Buffer.from(encodeChunk(0, 0, buildings, roads));
const xy = record => Array.from(record.pts, v => +v.toFixed(1));
assert.ok(src.equals(encode()), 'lossy tile update');

// Match just this site. Other teams can edit roofs elsewhere in the tile.
const portal = buildings[179], west = roads[144], east = roads[145];
const shell = [319.7,302.4,319.2,306.8,324.8,308.4,325.2,303.9,325.2,302,325.9,289.6,320.6,288,319.9,299.5];
const hidden = [322.7,298.3]; // single centroid preserves all building IDs; the worker skips n < 3
const original = portal.pts.length === shell.length;
assert.deepEqual([portal.k, portal.h, portal.flags, portal.hEst], [2, 18, 4, 0]);
assert.deepEqual(xy(portal), original ? shell : hidden);
for (const r of [west, east]) assert.deepEqual([r.c, r.w, r.flags], [4, 7.2, 0]);
assert.deepEqual(xy(west), [315.9,301.4,242.9,280.7,226.8,278.3,222.1,278.7]);
const from = [356.7,312.8,329.5,305.2], to = [...from, ...xy(west).slice(0,2)];
assert.deepEqual(xy(east), original ? from : to);
const text = readFileSync(world, 'utf8'), manifest = JSON.parse(text), row = manifest.chunks['0,0'];
assert.equal(JSON.stringify(manifest), text, 'manifest serialization changed');
assert.deepEqual([row.file, row.b, row.r, row.bytes], ['c_0_0.bin', buildings.length, roads.length, src.length]);
assert.ok(Number.isSafeInteger(manifest.stats.totalChunkBytes));
assert.ok(!propHostTest(root, manifest.origin)(shell), 'new hosted prop on the link');
const signs = JSON.parse(readFileSync(file('chunks/' + row.sFile)));
assert.ok(signs.every(([x,z]) => x < 316 || x > 329 || z < 285 || z > 312), 'new storefront on the link');

// ARCH stores the chunk signature separately in two places. No active
// instance references this ID. The archival clustering table stays intact.
const meta = readFileSync(index, 'utf8'), archive = readFileSync(inst);
assert.equal(JSON.parse(meta).chunks[row.file].chunkSha256, before);
assert.equal(meta.split(before).length, 2);
assert.equal(archive.toString('ascii', 0, 4), 'ARCH');
assert.equal(archive.length, 48 + 28 * archive.readUInt16LE(12));
assert.equal(archive.readUInt16LE(14), buildings.length);
assert.equal(archive.toString('hex', 16, 48), before);
for (let o = 48; o < archive.length; o += 28) assert.notEqual(archive.readUInt16LE(o + 26), 179);

// Preserve both ends of the original 27.2:7.6 east arm. Its tangent reaches
// the west arm exactly 13.6:3.8 further on. No new centerline or mapRoads ID.
portal.pts = hidden;
east.pts = to;
const out = encode(), after = hash(out), delta = out.length - src.length;
assert.equal(delta, original ? -24 : 0);
if (original) {
  assert.ok(process.argv.includes('--write'), 'fit Namdaemun-ro 7-gil with --write');
  row.bytes = out.length;
  manifest.stats.totalChunkBytes += delta;
  archive.write(after, 16, 'hex');
  const writes = [[tile,out], [world,JSON.stringify(manifest)], [inst,archive], [index,meta.replace(before,after)]];
  for (const [path] of writes) {
    const s = lstatSync(path);
    assert.ok(s.isFile() && s.nlink === 1 && realpathSync(path) === path, 'private file required: ' + path);
  }
  for (const [path, data] of writes) writeFileSync(path, data);
} else assert.ok(src.equals(out));
console.log('Namdaemun-ro 7-gil', original ? 'connected' : 'current', out.length, after);
