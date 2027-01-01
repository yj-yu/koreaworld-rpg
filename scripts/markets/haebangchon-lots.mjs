// Opens the ring lane of Sinheung Market (신흥시장, Haebangchon) in the city tile.
//   The map had the inner block and the west row of old houses. The east row was missing and was filled in by a script (add-seoul-gap-buildings.mjs), five metres
//   too far west: those five houses stood in the lane. Here they move to their place between the lane and Sowol-ro 20-gil, the two houses at the north bend and the
//   low one at the stairs draw back to leave the lane as wide as the satellite picture shows it, and the house at the west gate leaves its ground floor passage open.
//   Its upper floors over the passage are drawn by public/markets/haebangchon.js.
//   Corners were read by eye off satellite pictures (0.25 m a pixel, about 1 m sure): estimates. Heights stay. No house comes, goes or changes its number.
//   node scripts/markets/haebangchon-lots.mjs [--check]     may run again over a newer tile
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';

process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
export const TILE = '1_4';
/** house number: [first corner before, corners after] */
export const LOTS = {
  595: [[636.3, 2359.3], [638, 2359.4, 633, 2359.2, 632.4, 2363.6, 637, 2363.9]],
  592: [[634.6, 2366], [636.6, 2366.1, 632.1, 2365.9, 631.4, 2371.2, 635.4, 2371.4]],
  587: [[634.3, 2372], [635.2, 2372.1, 630.9, 2371.9, 630.2, 2376.9, 634.4, 2377.2]],
  580: [[632.7, 2379.4], [634, 2379.3, 629.8, 2378.9, 628.6, 2386.4, 633.1, 2387]],
  593: [[631.8, 2387.7], [633, 2387.8, 628.4, 2387.2, 627.4, 2392.2, 632.2, 2392.8]],
  91: [[630.7, 2347.8], [630.1, 2345.6, 623.9, 2343.1, 625.5, 2338.9, 629.2, 2339.9, 631.4, 2343.1]],
  92: [[617.7, 2353.5], [617.7, 2353.5, 619.7, 2347.2, 628.8, 2350.1, 628.3, 2355.1]],
  62: [[641.8, 2340.8], [641.8, 2340.8, 641.4, 2344, 636.7, 2343.7, 636.9, 2340.4]],
  95: [[617.6, 2343.5], [612.1, 2337.5, 616, 2329, 624.2, 2333.3, 624.1, 2333.5, 626.3, 2334.4, 624.5, 2337.8, 622.9, 2336.9, 621.3, 2339.9, 618.9, 2339.2]],
};
const hash = b => createHash('sha256').update(b).digest('hex'), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .06;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), tile = `public/chunks/c_${TILE}.bin`, list = 'public/chunks/manifest.json', inst = `public/data/arch-inst/${TILE}.bin`, map = 'public/data/arch-map/index.json';
  const src = readFileSync(tile), { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(src).buffer), encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads));
  assert.ok(src.equals(encode()), 'the tile would lose something');
  let open = 0;
  for (const [i, [was, to]] of Object.entries(LOTS)) {
    const p = buildings[i].pts; if (p.length === to.length && to.every((v, k) => Math.abs(v - p[k]) < .06)) continue;
    assert.ok(near(p, was), `house ${TILE}/${i} is not where it was`); buildings[i].pts = Float32Array.from(to); open++;
  }
  // manifest and the tables of house types know the tile by its size and its hash: brought up to date even when the houses are right already
  const out = encode(), text = readFileSync(list, 'utf8'), manifest = JSON.parse(text), row = manifest.chunks[TILE.replace('_', ',')], bytes = readFileSync(inst), table = JSON.parse(readFileSync(map, 'utf8')), ref = table.chunks[`c_${TILE}.bin`], to = hash(out);
  assert.equal(JSON.stringify(manifest), text, 'manifest serialization');
  const late = open || row.bytes !== out.length || bytes.toString('hex', 16, 48) !== to || ref.chunkSha256 !== to;
  if (check) { assert.ok(!late, `${open} houses to move: run without --check`); console.log('lane open'); } else if (late) {
    manifest.stats.totalChunkBytes += out.length - row.bytes; row.bytes = out.length;
    bytes.write(to, 16, 'hex'); const old = readFileSync(map, 'utf8'), from = ref.chunkSha256; assert.equal(old.split(from).length, 2);
    for (const [f, v] of [[tile, out], [list, JSON.stringify(manifest)], [inst, bytes], [map, from === to ? old : old.replace(from, to)]]) writeFileSync(f, v);
    console.log(open, 'houses moved');
  } else console.log('nothing to do');
}
