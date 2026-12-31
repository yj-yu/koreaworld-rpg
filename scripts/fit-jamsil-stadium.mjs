// Three 10 m posts under the south stand leak through the front rows
// onto the track apron. Extend the neighbouring 20.3 m field grade to
// those posts only. Preserve the survey extension and the outside bank.
// After --write, run node scripts/build-playgrounds.mjs to refresh the
// terrain input checksum in the chunk manifest.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeBaseTile } from '../src/chunk-base.js';
import { encodeTerrainTile } from '../src/chunk-format.js';

const file = new URL('../public/chunks/height_8_5.bin', import.meta.url);
const bytes = readFileSync(file);
const tile = decodeBaseTile(bytes);
const { x0, z0, n, cell, heights } = tile;
const index = (x, z) => (z-z0)/cell*n + (x-x0)/cell;
for (const x of [8340, 8390, 8400]) {
  const post = index(x, 5720), grade = heights[index(x, 5710)];
  assert(Math.abs(grade-20.3) < .06 && (heights[post] === grade || Math.abs(heights[post]-26.4) < .3));
  heights[post] = grade;
}
const fitted = Buffer.from(encodeTerrainTile({ ...tile, detailBytes: bytes.subarray(16+3*n*n) }));
if (!bytes.equals(fitted)) {
  assert(process.argv.includes('--write'), 'Run node scripts/fit-jamsil-stadium.mjs --write');
  writeFileSync(file, fitted);
  console.log('Run node scripts/build-playgrounds.mjs to refresh the terrain checksum.');
}
