// The paving must not climb over the ground floor windows of a building beside the street (scripts/settle-fronts.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const b = fs.readFileSync(new URL('../public/chunks/height_-5_6.bin', import.meta.url));
const t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true);
const ground = (x, z) => {
  const u = (x - t.x0) / 10, v = (z - t.z0) / 10, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = j * t.n + i, h = t.heights;
  return (h[o] * (1 - p) + h[o + 1] * p) * (1 - q) + (h[o + t.n] * (1 - p) + h[o + t.n + 1] * p) * q;
};
// Daebang-dong: the wall runs from one corner to the other, 60 m along the pavement
const [ax, az, bx, bz] = [-4736, 6386, -4680, 6404];
for (let k = 1; k < 10; k++) {
  const s = k / 10, over = ground(ax + (bx - ax) * s, az + (bz - az) * s) - ground(ax, az) * (1 - s) - ground(bx, bz) * s;
  assert.ok(over < .8, `Daebang-dong, ${k * 6} m along the wall: the ground bulges ${over.toFixed(1)} m`);
}
const r = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/settle-fronts.mjs', import.meta.url)), '--check'], { encoding: 'utf8', maxBuffer: 1e8 });
const banks = +/ (\d+) with a bank/.exec(r.stdout)?.[1];
assert.ok(banks < 300, `${banks} walls in Seoul have a bank in front, run scripts/settle-fronts.mjs: ${r.stdout}${r.stderr}`);
const yards = +/ (\d+) yards with a hump/.exec(r.stdout)?.[1];
assert.ok(yards < 300, `${yards} yards in Seoul have a hump against a wall, run scripts/settle-fronts.mjs`);
{ // Garak-dong: the yard between the streets lies on the surface they span, no hump at the glass office
  const b = fs.readFileSync(new URL('../public/chunks/height_12_8.bin', import.meta.url)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true);
  const h = (x, z) => t.heights[(z - t.z0) / 10 * t.n + (x - t.x0) / 10];
  for (const [x, z] of [[12380, 8060], [12400, 8070], [12390, 8080], [12430, 8100], [12420, 8110], [12450, 8110]]) assert.ok(h(x, z) < 26.6, `Garak-dong ${x},${z}: ${h(x, z)} m`);
}
const steep = +/ (\d+) steep verge samples/.exec(r.stdout)?.[1];
assert.ok(steep < 16000, `${steep} places in Seoul where the ground climbs right beside a street, run scripts/settle-fronts.mjs`);
{ // Changsin-dong: a level strip beside the hill street before the bank begins
  const b = fs.readFileSync(new URL('../public/chunks/height_2_-2.bin', import.meta.url)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true);
  const h = (x, z) => t.heights[(z - t.z0) / 10 * t.n + (x - t.x0) / 10];
  assert.ok(h(2950, -1320) < h(2940, -1320) + 2.5, `Changsin-dong: ${h(2950, -1320)} m beside a street at ${h(2940, -1320)} m`);
}
{ // Hapjeong: alleys and yards lie level where houses had left mounds in the elevation data (scripts/settle-lots.mjs)
  const b = fs.readFileSync(new URL('../public/chunks/height_-6_2.bin', import.meta.url)), t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true);
  const h = (x, z) => t.heights[(z - t.z0) / 10 * t.n + (x - t.x0) / 10];
  for (const [x, z] of [[-5450, 2050], [-5450, 2060], [-5450, 2070], [-5450, 2100], [-5430, 2100], [-5440, 2110]]) assert.ok(h(x, z) < 20.9, `Hapjeong ${x},${z}: ${h(x, z)} m`);
  const lots = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/settle-lots.mjs', import.meta.url)), '--check'], { encoding: 'utf8', maxBuffer: 1e8 }), mounds = +/ (\d+) mounds/.exec(lots.stdout)?.[1];
  assert.ok(mounds < 300, `${mounds} mounds between the buildings of Seoul, run scripts/settle-lots.mjs: ${lots.stdout}${lots.stderr}`);
}
console.log(`[PASS] ground at the walls: Daebang-dong level, ${banks} banks and ${yards} humps left in Seoul`);
