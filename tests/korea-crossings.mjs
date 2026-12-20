import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import fs from 'node:fs';
import { decodeCrossingSlot, encodeCrossingMacros, fitRegionalCrossings } from '../scripts/lib/korea-crossings.mjs';

const roads = [[0, 0, 100, 0, 4, 3], [70, 0, 100, 0, 4, 3], [70, 0, 70, 40, 4, 2], [70, 0, 70, -40, 4, 2]];
const fitted = fitRegionalCrossings([
  [0, 20, 'marked'], [0.2, 23, 'marked'], [0, 58, 'marked'], [0, 50, 'unmarked'], [0, 150, 'marked'],
], { toXZ: (lon, lat) => [lon, lat], segsNear: (x, z, r) => roads.filter(s => {
  const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
  return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) <= r;
}) });
assert.equal(fitted.counts.input, 5);
assert.equal(fitted.counts.fitted, 1);
assert.equal(fitted.counts.duplicate, 1);
assert.equal(fitted.counts.atJunction, 1);
assert.equal(fitted.counts.skipTag, 1);
assert.equal(fitted.counts.offRoad, 1);

const packed = encodeCrossingMacros(fitted.rows), bytes = packed.get('xw_0_0.bin');
assert.ok(bytes?.length);
const points = decodeCrossingSlot(zlib.inflateRawSync(bytes), 0, 0);
assert.equal(points.length, 6);
assert.ok(Math.abs(points[0] - (fitted.rows[0].px - fitted.rows[0].ux * 1.8)) < .2);
assert.ok(Math.abs(points[1] - (fitted.rows[0].pz - fitted.rows[0].uz * 1.8)) < .2);
assert.ok(Math.abs(points[4] - 4) < .1);
assert.equal(points[5], 3);
assert.deepEqual(decodeCrossingSlot(zlib.inflateRawSync(bytes), 1, 0), []);
assert.throws(() => decodeCrossingSlot(Buffer.from('bad'), 0, 0), /Invalid XWRK/);
const streamer = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
const regional = fs.readFileSync(new URL('../src/korea-stream.js', import.meta.url), 'utf8');
assert.match(streamer, /m\.kr && lod === 'near' && krMod\?\.crossings/);
assert.match(regional, /xwTiles/);
assert.match(regional, /crossings: getCrossings/);
const atlas = JSON.parse(fs.readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url), 'utf8'));
assert.ok(atlas.xwTiles?.length && atlas.xwTiles.length % 2 === 0);
const roadMacros = new Set(Array.from({ length: atlas.rTiles.length / 2 }, (_, i) => `${atlas.rTiles[i * 2]}_${atlas.rTiles[i * 2 + 1]}`));
let dataRows = 0;
for (let i = 0; i < atlas.xwTiles.length; i += 2) {
  const gx = atlas.xwTiles[i], gz = atlas.xwTiles[i + 1], key = `${gx}_${gz}`;
  assert.ok(roadMacros.has(key), `crossing macro without road macro ${key}`);
  const macro = zlib.inflateRawSync(fs.readFileSync(new URL(`../public/korea/xw_${key}.bin`, import.meta.url)));
  assert.equal(macro.readUInt32LE(0), 0x4b525758);
  for (let slot = 0; slot < 4096; slot++) {
    const o0 = macro.readUInt32LE(4 + slot * 4), o1 = macro.readUInt32LE(8 + slot * 4);
    if (o1 === o0) continue;
    assert.ok(o0 >= 16392 && o1 <= macro.length && o1 >= o0 + 2);
    const n = macro.readUInt16LE(o0); assert.equal(o0 + 2 + n * 10, o1); dataRows += n;
  }
}
assert.ok(dataRows > 10000, `regional coverage unexpectedly small: ${dataRows}`);
console.log('[korea-crossings] fit, exclusions, dedupe, regional macro pack and decode ok');
