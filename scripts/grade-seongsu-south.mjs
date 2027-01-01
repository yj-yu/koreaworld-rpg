#!/usr/bin/env node
// Seongsu Bridge south and Hannam Bridge south: Olympic-daero and the riverside below it. Hannam-daero up to the Namsan tunnels. Lowers the terrain, and
// raises it only on the bank of Hannam-daero at the north end of Hannam Bridge and at the ends listed in viaduct-ends.mjs, or at the points in street-crossfall.mjs. Leaves the
// cover bytes alone. Same vertices in every tile halo and in the overview. Idempotent.
// Run after raise-han-levee.mjs, then build-deck-profiles.mjs.
// Superseded in part on 2026-12-26: the Han levee was lowered to the survey afterwards, so --check now reports about 160 vertices there. Do not run it again over that ground.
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
import { banpoGrade } from './lib/banpo-grade.mjs';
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
// grade-river-lanes.mjs knows its tiles by their hash. In 12_2 the streets of Cheonho and Gwangjin bridges go down too: put the
// new hash into approach-grade.mjs after a change.
const sealed = banks.filter(({ tile }) => tile !== '12_2').map(({ tile }) => tile.split('_').map(v => v*1000));
// Banks fitted by hand in fit-seoul-shores.mjs, and the foot of the levee ramp at Heukseok.
const shores = [[-14170, -2270, -14070, -2190], [-5050, 2540, -4980, 2600], [8520, 2680, 8850, 3020], [12180, 4810, 12480, 5490], [8510, 6870, 9210, 7190],
  [11320, -5520, 11490, -5360], [4940, -1010, 4980, -830], [4700, 2440, 4990, 2660], [-11160, -190, -10930, -10], [5670, -6170, 5720, -6080], [-3460, 5370, -3160, 5670]];
// Tunnel mouths: the portals of public/structs/tunnels.js are cut into the ground that stands there. x, z, radius.
// South ends of Cheonho and Gwangjin bridges: the survey replaces the estimated level of the site in tile 12_2.
const south = (x, z) => x > 11990 && x < 13010 && z > 1990 && z < 3010;
const mouths = [[-1892, -3262, 60], [-15007, -2130, 40], [-8660, 2120, 5]];
const fitted = (x, z) => mouths.some(([a, b, r]) => (x-a)**2+(z-b)**2 < r*r) || fittedBank(x, z) && !south(x, z) || sealed.some(([a, b]) => x > a-60 && x < a+1060 && z > b-60 && z < b+1060) || shores.some(([a, b, c, d]) => x > a-25 && x < c+25 && z > b-25 && z < d+25);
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
// Water that the surface model lifts into an island, up to 11.6 m high, east of Seongsan Bridge. Photographs of October 2022 show open
// river there (commons.wikimedia.org/wiki/File:Seongsan_Bridge1.jpg). x, z, x, z and the level of the river bed.
const shoal = (x, z) => x > -7870 && x < -7630 && z > 1850 && z < 2065 ? 3.2 : Infinity;
// A cut deeper than DEEP is a hillside or a tunnel beside the road, not its ground: it stays.
const DEEP = 11;
// At the ends of the surveyed Han bridges the model stands up to 13 m above the streets. x, z, radius.
const ends = [[6716, 4636, 520], [7202, 3560, 520], [10397, 5277, 520], [9699, 4148, 520], [12383, 2812, 520], [11218, 2403, 520], [12488, 2629, 520], [11405, 2203, 520],
  [-10601, 171, 520], [-10019, -822, 520], [-7908, 2113, 520], [-7381, 1015, 520], [-4936, 3768, 520], [-4479, 2899, 520],
  [-13811, -1970, 520], [-12799, -2956, 520], [-6834, 3012, 520], [-6186, 2222, 520], [11466, 4049, 520], [10716, 3113, 520],
  [-8407, 1695, 520], [-7955, 586, 520], [210, 6801, 520], [444, 5707, 520], [7553, 4979, 520], [7820, 4012, 520], [1470, 5228, 520]];
const deepest14 = (x, z) => ends.some(([a, b, r]) => (x-a)**2+(z-b)**2 < r*r);
// Foot of Haneul Park, of Yongwangsan and of the ridge of Seodalsan, which restore-hills.mjs holds.
const feet = new Set(['300,7260', '300,7270', '330,7260', '-8150,240', '-8100,280', '-8060,310', '-8800,2250']);
// The stack south of Banpo Bridge has its own profiles (grade-banpo.mjs).
for (const [x, z, ...row] of banpoGrade) row.forEach((_, i) => feet.add((x+10*i)+','+z));
function street(x, z, now) {
  if (feet.has(x+','+z)) return Infinity;
  let y = approachCeiling(x, z);
  if (y === Infinity || now-y > (deepest14(x, z) ? 14 : DEEP) || railway(x, z) || fitted(x, z)) return Infinity;
  for (let a = -10; a <= 10; a += 10) for (let b = -10; b <= 10; b += 10) y = max(y, water(x+a, z+b)+.3);
  return y;
}
const ceiling = (x, z, now) => min(seongsu.seongsuCeiling(x, z), hannam.hannamCeiling(x, z), daero.hannamDaeroCeiling(x, z), hannamRampsCeiling(x, z), street(x, z, now));
const lowest = (x, z) => max(hannamRampsFloor(x, z), feet.has(x+','+z) || railway(x, z) || fitted(x, z) ? -Infinity : approachFloor(x, z));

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
    if (t.cover[i] === 3 && t.heights[i] > shoal(x, z)+.05) { t.heights[i] = shoal(x, z); n++; }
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
  const wetCell = o[20+2*nx*nz+j*nx+i] === 3, bed = shoal(x, z)*10;
  if (wetCell ? !(old > bed) : y === old) continue;
  o.writeInt16LE(wetCell ? bed : y, at);
  coarse++;
}
if (coarse && !check) fs.writeFileSync(file, o);
console.log(`[bridge-south] ${changes} terrain vertices changed, lowered at most ${deepest.toFixed(1)} m, ${raised} raised, ${coarse} in the overview, ${crests} levee crest points`);
if (check && (changes || coarse || crests)) process.exitCode = 1;
