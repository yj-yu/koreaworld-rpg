// Classroom buildings keep the floors of data/places/seoul-school-floors.json after a rebuild of the tiles, and the estimated ones say so.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';

const { rows } = JSON.parse(fs.readFileSync('data/places/seoul-school-floors.json', 'utf8'));
for (const [lat, lon, was, floors, est] of rows) {
  assert.ok(lat > 37.4 && lat < 37.7 && lon > 126.7 && lon < 127.2 && (est === 0 || est === 1));
  assert.ok(floors * 3.5 > was - 1 && floors <= 8, 'a row only ever adds floors');
}
execFileSync(process.execPath, ['scripts/raise-school-blocks.mjs', '--check'], { stdio: 'inherit' });

// Seongsan Middle School in Hapjeong: a classroom building of 105 m, drawn as one storey before.
const buf = fs.readFileSync('public/chunks/' + JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).chunks['-11,4'].file);
const school = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).buildings
  .find(b => b.pts.some((v, i) => i % 2 === 0 && Math.hypot(v + 5422.9, b.pts[i + 1] - 2100.5) < .3));
assert.ok(Math.abs(school.h - 17.8) < .06 && school.hEst, 'five storeys, marked as an estimate');
console.log(`[PASS] ${rows.length} school buildings with their floors`);
