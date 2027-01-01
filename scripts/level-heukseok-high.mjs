#!/usr/bin/env node
/**
 * level-heukseok-high.mjs, the even ground of Heukseok High School (opened March 2026) in the corner of the Heukseok 9 redevelopment zone.
 *   The survey under the map is older: an alley hill that fell 14 m across the plot. Road view of Kakao Map (June 2026) shows a level soil yard a little
 *   below the street in the east, planting along the fence, and the aerial picture a retaining wall in the west and north.
 *   Every point of the plot goes to LEVEL, both on the 10 m grid and in the metre-wide patches (HBM1, src/survey-surface.js), whose old lanes leave.
 *   Streets and everything outside the plot stay. Idempotent. estimated: LEVEL, the yard's edge.
 * Usage: node scripts/level-heukseok-high.mjs [--check], then build-playgrounds.mjs and resnap-baked-ground.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { decodeMeter } from '../src/survey-surface.js';
import { inRing, toRing } from './lib/seoul-sites.mjs';

const LEVEL = 42, EDGE = 3, BANK = 7, SEAM = 5; // metres: of the sea, kept at the edge, of the bank down from the street, of the change to the 10 m grid
const SOIL = 4, LAWN = 1, PAVED = 0;
const YARD = [[-1203, 6926], [-1150, 6926], [-1150, 6968], [-1172, 6992], [-1203, 6992]];
const DIR = path.resolve(import.meta.dirname, '../public/chunks'), CHECK = process.argv.includes('--check');
const flat = JSON.parse(fs.readFileSync(new URL('lib/seoul-new-estates.json', import.meta.url))).lots['-3,13'][0];
const PLOT = Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(i * 2, i * 2 + 2));
const SOUTH = 7000; // the sports hall ends at 6990, from there the ground climbs to the street
const depth = (x, z) => (z < SOUTH && inRing(x, z, PLOT) ? Math.min(SOUTH - z, toRing(x, z, PLOT)) : 0);
const smooth = v => { const w = Math.max(0, Math.min(1, v)); return w * w * (3 - 2 * w); };

const tiles = [[-2, 6], [-2, 7]].map(([tx, tz]) => {
  const file = path.join(DIR, `height_${tx}_${tz}.bin`), b = fs.readFileSync(file), t = decodeTerrainTile(Uint8Array.from(b).buffer);
  const detail = Buffer.from(b.subarray(16 + t.n * t.n * 3)), links = new Map();
  // HTM1, the heights that replace the grid of 10 m beside the patches: point -> where its centimetres stand
  const at = detail.indexOf('HTM1', 0, 'latin1');
  if (at >= 0) for (let k = 0, o = at + 6; k < detail.readUInt16LE(at + 4); k++, o += 4) links.set(detail.readUInt16LE(o), o + 2);
  return { file, b, t, detail, links, fine: decodeMeter(b, 16 + t.n * t.n * 3) || new Map() };
});
// 1. the grid of 10 m
let moved = 0, painted = 0, posts = 0;
const patches = new Set();
for (const e of tiles) {
  const { t, fine, detail, links } = e; e.was = Float32Array.from(t.heights); e.now = Float32Array.from(t.heights); e.cover = Uint8Array.from(t.cover);
  for (let k = 0; k < t.heights.length; k++) {
    const x = t.x0 + k % t.n * t.cell, z = t.z0 + Math.floor(k / t.n) * t.cell, d = depth(x, z), link = links.get(k);
    const old = link ? detail.readInt16LE(link) / 100 : t.heights[k];
    const now = d >= EDGE ? LEVEL : z >= SOUTH && inRing(x, z, PLOT) ? Math.max(old, LEVEL) : old;
    if (d >= EDGE) {
      const cover = inRing(x, z, YARD) ? SOIL : d < BANK && x > -1200 ? LAWN : PAVED;
      if (t.cover[k] !== cover) { t.cover[k] = cover; painted++; }
    }
    if (now !== old || (d >= EDGE && Math.abs(t.heights[k] - LEVEL) > .01)) {
      t.heights[k] = now; moved++;
      if (link) detail.writeInt16LE(Math.round(now * 100), link);
    }
    e.was[k] = old; e.now[k] = now;
  }
  for (const key of fine.keys()) { const j = ((key % 2048) + 2048) % 2048; patches.add(`${(key - j) / 2048},${j}`); }
}
// the ground beside the patches as the game draws it, in triangles of 10 m
const coarse = (x, z, e, from = e.now, cover = e.t.cover) => sampleTri(from, e.t.n, e.t.n, e.t.x0, e.t.z0, e.t.cell, x, z, cover);
// 2. the metre-wide patches over the eastern half: level, with a bank up to the street. Beside ground without a patch they meet the grid of 10 m.
const toSeam = (i, j, u, v) => Math.min(...[[-1, 0, u], [1, 0, 50 - u], [0, -1, v], [0, 1, 50 - v]].map(([a, c, d]) => (patches.has(`${i + a},${j + c}`) ? SEAM : d)));
for (const e of tiles) {
  const { b, t, detail, fine } = e;
  let o = 0;
  for (const tag of ['YDM1', 'HBM1']) {
    if (detail.toString('latin1', o, o + 4) !== tag) continue;
    const count = detail.readUInt16LE(o + 4), long = tag === 'HBM1' ? 5858 : 5206; o += 6;
    for (let n = 0; n < count; n++, o += long) {
      const i = detail.readInt16LE(o), j = detail.readInt16LE(o + 2), h = fine.get(i * 2048 + j); let any = false;
      for (let k = 0; k < 2601; k++) {
        const u = k % 51, v = Math.floor(k / 51), x = i * 50 + u, z = j * 50 + v, d = depth(x, z);
        const s = smooth(1 - toSeam(i, j, u, v) / SEAM);
        if (d <= 0) { // beside the plot only what follows the grid at a seam
          const to = s ? coarse(x, z, e) : 0, by = s ? to - coarse(x, z, e, e.was, e.cover) : 0; let cm = h[k];
          if (Math.abs(by) > .001) cm = Math.round(s === 1 ? to * 100 : h[k] + by * s * 100);
          if (z >= SOUTH && inRing(x, z, PLOT)) cm = Math.max(cm, LEVEL * 100);
          if (cm !== h[k]) { h[k] = cm; any = true; posts++; }
          continue;
        }
        // the bank is measured from the street that stands, which the first run reads at the edge of the plot
        const edge = Math.max(0, 1 - d / BANK), [ex, ez] = edge ? nearest(x, z) : [x, z], street = edge ? Math.max(LEVEL, heightOf(ex, ez) ?? LEVEL) : LEVEL;
        let y = LEVEL + (street - LEVEL) * smooth(edge);
        y += (coarse(x, z, e) - y) * s;
        const cm = Math.round(y * 100);
        if (Math.abs(h[k] - cm) > (s === 1 ? 0 : 2)) { h[k] = cm; any = true; posts++; }
        const w = o + 5206 + (k >> 3) * 2, bits = 3 << (k & 7) * 2;
        if (tag === 'HBM1' && d > 1 && detail.readUInt16LE(w) & bits) { detail.writeUInt16LE(detail.readUInt16LE(w) & ~bits & 65535, w); any = true; posts++; }
      }
      if (any) for (let k = 0; k < 2601; k++) {
        const less = h[k] - (k ? h[k % 51 ? k - 1 : k - 51] : 0);
        detail[o + 4 + k] = less & 255; detail[o + 4 + 2601 + k] = less >> 8 & 255;
      }
    }
  }
  const out = Buffer.from(encodeTerrainTile({ ...t, detailBytes: detail }));
  if (!CHECK && !out.equals(b)) fs.writeFileSync(tiles.find(e => e.b === b).file, out);
}
console.log(`[level-heukseok-high] ${moved} points of the grid, ${posts} posts a metre apart, ${painted} of cover ${CHECK ? 'missing' : 'made'}`);
if (CHECK && moved + posts + painted) process.exit(1);

/** The next point just outside the plot */
function nearest(x, z) {
  let best = [SOUTH - z, x, SOUTH + .5];
  for (let i = 0, j = PLOT.length - 1; i < PLOT.length; j = i++) {
    const [ax, az] = PLOT[j], dx = PLOT[i][0] - ax, dz = PLOT[i][1] - az, w = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + w * dx, pz = az + w * dz, far = Math.hypot(x - px, z - pz);
    if (far < best[0]) best = [far, px + (px - x) / (far || 1) * 1.5, pz + (pz - z) / (far || 1) * 1.5];
  }
  return best.slice(1);
}
/** Height of the patches at a point, undefined without one */
function heightOf(x, z) {
  const i = Math.floor(x / 50), j = Math.floor(z / 50), h = tiles.map(e => e.fine.get(i * 2048 + j)).find(Boolean);
  return h && h[Math.floor(z - j * 50) * 51 + Math.floor(x - i * 50)] / 100;
}
