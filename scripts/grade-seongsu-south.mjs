#!/usr/bin/env node
// Seongsu Bridge south and Hannam Bridge south: Olympic-daero and the riverside below it. Hannam-daero up to the Namsan tunnels. Lowers the terrain, and
// raises it only on the bank of Hannam-daero at the north end of Hannam Bridge and at the ends listed in viaduct-ends.mjs, or at the points in street-crossfall.mjs. Leaves the
// cover bytes alone. Same vertices in every tile halo and in the overview. Idempotent.
// Run after raise-han-levee.mjs, then build-deck-profiles.mjs.
//   node scripts/grade-seongsu-south.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';
import * as seongsu from './lib/seongsu-grade.mjs';
import * as hannam from './lib/hannam-grade.mjs';
import * as daero from './lib/hannam-daero-grade.mjs';
import { fittedBank, sites as banks } from './lib/approach-grade.mjs';
import { areas as ramps, hannamRampsCeiling, hannamRampsFloor } from './lib/hannam-ramps-grade.mjs';
import { levelled } from './lib/street-crossfall.mjs';
import { approachAreas, approachCeiling, approachFloor } from './lib/viaduct-ends.mjs';

const root = path.resolve(import.meta.dirname, '..'), chunks = path.join(root, 'public/chunks'), check = process.argv.includes('--check');
const { max, min, round, floor } = Math, areas = [seongsu, hannam, daero, ...ramps, ...approachAreas];
// The streets below the viaducts may not pull the ground from under a railway beside them. Banks fitted by hand stay too.
const rails = new Set();
for (const f of fs.readdirSync(path.join(root, 'public/rail'))) for (const rows of Object.values(JSON.parse(fs.readFileSync(path.join(root, 'public/rail', f))).t)) for (const [, p] of rows) {
  let x = 0, z = 0, s = 0;
  for (let i = 0; i < p.length; i += 3) {
    x += p[i]; z += p[i+1]; s += p[i+2];
    if ((s&3) !== 1) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) rails.add((round(x/100)+a)+','+(round(z/100)+b));
  }
}
const railway = (x, z) => rails.has(round(x/10)+','+round(z/10));
// grade-river-lanes.mjs knows its tiles by their hash.
const sealed = banks.map(({ tile }) => tile.split('_').map(v => v*1000));
// Banks fitted by hand in fit-seoul-shores.mjs, and the foot of the levee ramp at Heukseok.
const shores = [[-14170, -2270, -14070, -2190], [-5050, 2540, -4980, 2600], [8520, 2680, 8850, 3020], [12180, 4810, 12480, 5490], [8510, 6870, 9210, 7190],
  [11320, -5520, 11490, -5360], [4940, -1010, 4980, -830], [4700, 2440, 4990, 2660], [-11160, -190, -10930, -10], [5670, -6170, 5720, -6080], [-3460, 5370, -3160, 5670]];
// Tunnel mouths: the portals of public/structs/tunnels.js are cut into the ground that stands there. x, z, radius.
const mouths = [[-1892, -3262, 60], [-15007, -2130, 40]];
const fitted = (x, z) => mouths.some(([a, b, r]) => (x-a)**2+(z-b)**2 < r*r) || fittedBank(x, z) || sealed.some(([a, b]) => x > a-60 && x < a+1060 && z > b-60 && z < b+1060) || shores.some(([a, b, c, d]) => x > a-25 && x < c+25 && z > b-25 && z < d+25);
// Nor may they drop the bank of a stream below its water.
const wet = new Map();
function water(x, z) {
  const k = floor(x/1000)+'_'+floor(z/1000);
  if (!wet.has(k)) {
    const f = path.join(chunks, `height_${k}.bin`), q = fs.existsSync(f) ? decodeTerrainTile(new Uint8Array(fs.readFileSync(f)).buffer) : null, m = new Map();
    if (q) for (let i = 0; i < q.heights.length; i++) if (q.cover[i] === 3) m.set((q.x0+(i%q.n)*q.cell)+','+(q.z0+floor(i/q.n)*q.cell), q.heights[i]);
    wet.set(k, m);
  }
  return wet.get(k).get(x+','+z) ?? -Infinity;
}
// A cut deeper than DEEP is a hillside or a tunnel beside the road, not its ground: it stays.
const DEEP = 11;
function street(x, z, now) {
  let y = approachCeiling(x, z);
  if (y === Infinity || now-y > DEEP || railway(x, z) || fitted(x, z)) return Infinity;
  for (let a = -10; a <= 10; a += 10) for (let b = -10; b <= 10; b += 10) y = max(y, water(x+a, z+b)+.3);
  return y;
}
const ceiling = (x, z, now) => min(seongsu.seongsuCeiling(x, z), hannam.hannamCeiling(x, z), daero.hannamDaeroCeiling(x, z), hannamRampsCeiling(x, z), street(x, z, now));
const lowest = (x, z) => max(hannamRampsFloor(x, z), railway(x, z) || fitted(x, z) ? -Infinity : approachFloor(x, z));

// The levee step stamps its crest lines again on a rebuild. Hold them to the same grade, or it would bring the humps back.
const leveeFile = path.join(root, 'data/hangang/han-levee.json'), leveeText = fs.readFileSync(leveeFile, 'utf8'), levee = JSON.parse(leveeText);
let crests = 0;
for (const l of levee.lines) for (let i = 1; i < l.length; i += 3) {
  const h = round(ceiling(l[i], l[i+1], l[i+2])*10)/10;
  if (l[i+2] > h) { l[i+2] = h; crests++; }
}
if (crests && !check) fs.writeFileSync(leveeFile, JSON.stringify(levee)+(leveeText.endsWith('\n') ? '\n' : ''));

const keep = new Set(), P = propTerrainVertices(root);
for (let i = 0; i < P.length; i += 2) keep.add(P[i]+','+P[i+1]);
let changes = 0, raised = 0, coarse = 0, deepest = 0;
const visit = new Set();
for (const { X0, X1, Z0, Z1 } of areas) for (let tx = floor((X0-50)/1000); tx <= floor((X1+50)/1000); tx++) for (let tz = floor((Z0-50)/1000); tz <= floor((Z1+50)/1000); tz++) visit.add(tx+'_'+tz);
for (const name of visit) {
  const file = path.join(chunks, `height_${name}.bin`);
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file), t = decodeTerrainTile(new Uint8Array(raw).buffer);
  if (!Buffer.from(encodeTerrainTile(t)).equals(raw)) throw Error('DEM round trip '+file);
  let n = 0;
  for (let i = 0; i < t.heights.length; i++) {
    const x = t.x0+(i%t.n)*t.cell, z = t.z0+floor(i/t.n)*t.cell;
    if (t.cover[i] === 3 || keep.has(x+','+z)) continue;
    const level = levelled.get(x+','+z), h = level ?? round(ceiling(x, z, t.heights[i])*10)/10, low = level ?? round(lowest(x, z)*10)/10;
    if (t.heights[i] < low-.05) { t.heights[i] = low; n++; raised++; }
    else if (t.heights[i] > max(h, low)+.05) { deepest = max(deepest, t.heights[i]-max(h, low)); t.heights[i] = max(h, low); n++; }
  }
  if (n && !check) fs.writeFileSync(file, Buffer.from(encodeTerrainTile(t)));
  changes += n;
}
// The worker reads this coarse copy as the datum of the elevated roads.
const file = path.join(chunks, 'terrain_overview.bin'), o = fs.readFileSync(file);
const step = o.readUInt16LE(6), ox = o.readFloatLE(8), oz = o.readFloatLE(12), nx = o.readUInt16LE(16), nz = o.readUInt16LE(18);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = ox+i*step, z = oz+j*step, level = levelled.get(x+','+z), low = level ?? lowest(x, z), at = 20+2*(j*nx+i), h = level ?? max(ceiling(x, z, o.readInt16LE(at)/10), low);
  const old = o.readInt16LE(at), y = max(round(low*10), min(round(h*10), old));
  if (y === old || o[20+2*nx*nz+j*nx+i] === 3) continue;
  o.writeInt16LE(y, at);
  coarse++;
}
if (coarse && !check) fs.writeFileSync(file, o);
console.log(`[bridge-south] ${changes} terrain vertices changed, lowered at most ${deepest.toFixed(1)} m, ${raised} raised, ${coarse} in the overview, ${crests} levee crest points`);
if (check && (changes || coarse || crests)) process.exitCode = 1;
