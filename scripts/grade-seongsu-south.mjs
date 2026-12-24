#!/usr/bin/env node
// Seongsu Bridge south, Olympic-daero and the riverside park below it. Lowers the terrain only, never raises it, and leaves the
// cover bytes alone. Same vertices in every tile halo and in the overview. Idempotent.
// Run after raise-han-levee.mjs, then build-deck-profiles.mjs.
//   node scripts/grade-seongsu-south.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';
import { seongsuCeiling as ceiling, X0, X1, Z0, Z1 } from './lib/seongsu-grade.mjs';

const root = path.resolve(import.meta.dirname, '..'), chunks = path.join(root, 'public/chunks'), check = process.argv.includes('--check');
const { max, round, floor } = Math;

// The levee step stamps its crest lines again on a rebuild. Hold them to the same grade, or it would bring the humps back.
const leveeFile = path.join(root, 'data/hangang/han-levee.json'), leveeText = fs.readFileSync(leveeFile, 'utf8'), levee = JSON.parse(leveeText);
let crests = 0;
for (const l of levee.lines) for (let i = 1; i < l.length; i += 3) {
  const h = round(ceiling(l[i], l[i+1])*10)/10;
  if (l[i+2] > h) { l[i+2] = h; crests++; }
}
if (crests && !check) fs.writeFileSync(leveeFile, JSON.stringify(levee)+(leveeText.endsWith('\n') ? '\n' : ''));

const keep = new Set(), P = propTerrainVertices(root);
for (let i = 0; i < P.length; i += 2) keep.add(P[i]+','+P[i+1]);
let changes = 0, coarse = 0, deepest = 0;
for (let tx = floor(X0/1000)-1; tx <= floor(X1/1000)+1; tx++) for (let tz = floor(Z0/1000)-1; tz <= floor(Z1/1000)+1; tz++) {
  const file = path.join(chunks, `height_${tx}_${tz}.bin`);
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file), t = decodeTerrainTile(new Uint8Array(raw).buffer);
  if (!Buffer.from(encodeTerrainTile(t)).equals(raw)) throw Error('DEM round trip '+file);
  let n = 0;
  for (let i = 0; i < t.heights.length; i++) {
    const x = t.x0+(i%t.n)*t.cell, z = t.z0+floor(i/t.n)*t.cell;
    if (t.cover[i] === 3 || keep.has(x+','+z)) continue;
    const h = round(ceiling(x, z)*10)/10;
    if (t.heights[i] > h+.05) { deepest = max(deepest, t.heights[i]-h); t.heights[i] = h; n++; }
  }
  if (n && !check) fs.writeFileSync(file, Buffer.from(encodeTerrainTile(t)));
  changes += n;
}
// The worker reads this coarse copy as the datum of the elevated roads.
const file = path.join(chunks, 'terrain_overview.bin'), o = fs.readFileSync(file);
const step = o.readUInt16LE(6), ox = o.readFloatLE(8), oz = o.readFloatLE(12), nx = o.readUInt16LE(16), nz = o.readUInt16LE(18);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = ox+i*step, z = oz+j*step, h = ceiling(x, z), at = 20+2*(j*nx+i);
  if (h === Infinity || o[20+2*nx*nz+j*nx+i] === 3 || o.readInt16LE(at) <= round(h*10)) continue;
  o.writeInt16LE(round(h*10), at);
  coarse++;
}
if (coarse && !check) fs.writeFileSync(file, o);
console.log(`[seongsu-south] ${changes} terrain vertices lowered, at most ${deepest.toFixed(1)} m, ${coarse} in the overview, ${crests} levee crest points`);
if (check && (changes || coarse || crests)) process.exitCode = 1;
