#!/usr/bin/env node
// Nodeul Island, Seoul. Match the lawn to the gate and the north walk to its
// two open ends. No change to river vertices, land cover, bridge or tile seams.
// Coordinates are in the game survey frame. The paved path follows the OSM
// walk in c_-4_10. Lawn outline and connections from https://nodeul.org/floor-guide/
// and the built park. Heights are estimates between existing game surfaces.
// Run node scripts/fit-nodeul.mjs [--check] [--root <copy of the repo>].
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const cn = Math.cos(.4593), sn = Math.sin(.4593);
const lawn = [[-110,8],[-100,2],[-77,-6],[-52,-5],[-52,60],[-75,61],[-101,49],[-111,40],[-112,18]];
const drive = [[-37,91],[-54,89],[-69,78],[-106,55],[-116,44],[-118,23],[-116,8],[-110,2],[-82,-10],[-55,-19],[-37,-20]];
const west = [[-161,43],[-151,47],[-139,55],[-126,58],[-115,58],[-107,55]];
const grove = [[-165,76],[-130,89],[-129,81],[-139,65],[-139,55]];
const landing = [[-163,93],[-130,92],[-98,104],[-88,112]];
const north = [[142,-59],[177,-59],[191,-59],[202,-56],[224,-53],[241,-50],[259,-48]];

function distance(u, v, line, close = false) {
  let d = Infinity, inside = false;
  for (let i = close ? 0 : 1, j = close ? line.length - 1 : 0; i < line.length; j = i++) {
    const [x,z] = line[j], [a,b] = line[i], l = a-x, w = b-z;
    const k = Math.max(0, Math.min(1, ((u-x)*l + (v-z)*w) / (l*l + w*w)));
    d = Math.min(d, Math.hypot(u-x-k*l, v-z-k*w));
    if (close && (z > v) !== (b > v) && u < x + l*(v-z)/w) inside = !inside;
  }
  return inside ? 0 : d;
}

function level(x, z) {
  const dx = x + 1761.5710671167, dz = z - 5365.43105;
  const u = dx*cn + dz*sn, v = dz*cn - dx*sn;
  if (v < -85 || v > 142) return;
  if (u < -10 && u > -181) {
    const d = Math.min(distance(u,v,lawn,true) - Math.SQRT2*10, distance(u,v,drive) - 15, distance(u,v,west) - 9, distance(u,v,grove) - 12, distance(u,v,landing) - 11);
    // The west wing has an 8.93 m finished floor. Leave space for the paving.
    if (d < 18) {
      // Preserve the climb to Hangang Bridge on the southern approach.
      const climb = Math.max(0, Math.min(5, (u+80)*.074, (v-66)*.20+Math.max(0,u+42)*.075));
      const step = Math.min(1.5, Math.max(0, (v-91)*.05), Math.max(0, (u+127)*.04)) * Math.max(0,Math.min(1,(-58-u)/20));
      return [8.7 + climb + step - Math.max(0, -u-134)*(.049 + Math.max(0, Math.min(.009, (v-52)*.0003))), d/18];
    }
  }
  if (u > 120 && u < 284) {
    const d = distance(u,v,north) - 11;
    if (d < 14) return [4.1 + Math.max(0, Math.min(3.5,(u-180)*.055)), d/14];
  }
}

export { cn, sn, distance, level, north };

export function fit(tile) {
  const { cover, heights, n, cell, x0, z0 } = tile;
  const next = heights.slice();
  // Recompute the easing band only for a strip that still needs levelling.
  const changed = [false, false], band = [];
  for (let k = 0; k < heights.length; k++) {
    if (cover[k] === 3) continue;
    const x = x0 + k%n*cell, z = z0 + Math.floor(k/n)*cell;
    const target = level(x,z);
    if (!target) continue;
    const [y,t] = target, h = Math.round(y*10)/10, part = +(x > -1700);
    if (t > 0) band.push([k,h,t,part]);
    else if (Math.abs(heights[k]-h) > .04) { next[k] = h; changed[part] = true; }
  }
  for (const [k,h,t,part] of band) if (changed[part]) {
    next[k] = Math.round(10 * (h + (heights[k] - h)*t*t*(3-2*t))) / 10;
  }
  return next;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = i < 0 ? path.resolve(import.meta.dirname, '..') : path.resolve(process.argv[i+1]);
  const file = path.join(root, 'public/chunks/height_-2_5.bin');
  const input = fs.readFileSync(file);
  const tile = decodeTerrainTile(new Uint8Array(input).buffer);
  const heights = fit(tile);
  const count = heights.reduce((sum,v,k) => sum + (Math.abs(v - tile.heights[k]) > .04), 0);
  console.log('Nodeul Island terrain, differing vertices', count);
  if (count && process.argv.includes('--check')) process.exitCode = 1;
  else if (count) {
    // Editing the coarse DEM must not truncate the metre grid or transition table.
    const detailBytes = input.subarray(16 + 3 * tile.n * tile.n);
    fs.writeFileSync(file, Buffer.from(encodeTerrainTile({ ...tile, tx:-2, tz:5, heights, detailBytes })));
  }
}
