#!/usr/bin/env node
/**
 * lake-woods.mjs: the belt of trees round Seokchon Lake (석촌호수), which stood as bare lawn.
 * Source: water and land cover of the terrain, ways and buildings of the chunks. That the belt is closed wood on both lakes was read off a satellite
 *   picture (for looking only). Single places, heights and kinds are ESTIMATES, not a tree survey: cherries line the lakeside walks, which the
 *   district is known for, with zelkovas and a few pines on the slopes behind them.
 * Clearance: 2.5 m from the waterline, 0.9 m from footpaths, 2.6 m from streets, 3 m from buildings, and the circles of landmark-tree-clear.json.
 * Output: public/data/nature/lake-woods.json { woods: [{ n, x, z, r, t: [x cm, z cm, y cm, height dm, kind, ...] }] }, kind 0 cherry, 1 pine, 2 zelkova,
 *   x and z from the centre of the wood. public/nature/lake-woods.js plants them.
 * Usage: node scripts/nature/lake-woods.mjs [--check]   (rerun after terrain, road or building changes there)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, decodeChunk, RFLAG_BRIDGE } from '../../src/chunk-format.js';
import { pip } from '../../public/props-ext/alley-life.js';
import { edgeD } from '../../public/props-ext/small-parks-seoul.js';
import { wayIndex } from '../../public/props-ext/park-planting.js';
import { hash } from '../../public/nature/kit.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/nature/lake-woods.json');
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const { floor, hypot, round } = Math, O = json('public/chunks/manifest.json').origin;
// inside: a point of each lake. belt: how far from the water the wood reaches, metres. gap: mean distance between trees
const WOODS = [{ n: 'seokchon', inside: [[10820, 6340], [11200, 6120]], belt: 62, gap: 7.6 }];

const ground = new Map(), tileAt = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!ground.has(k)) ground.set(k, decodeTerrainTile(buf(path.join(CH, `height_${k}.bin`)), 1)); return ground.get(k); };
const heightAt = (x, z) => { const t = tileAt(x, z), u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * t.n + i, h = t.heights; return a + b <= 1 ? h[q] + (h[q + 1] - h[q]) * a + (h[q + t.n] - h[q]) * b : h[q + t.n + 1] + (h[q + t.n] - h[q + t.n + 1]) * (1 - a) + (h[q + 1] - h[q + t.n + 1]) * (1 - b); };
const coverAt = (x, z) => { const t = tileAt(x, z); return t.cover[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)]; };
const CLEAR = json('public/data/landmark-tree-clear.json').circles.map(([la, lo, r]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz, r]);
const GREEN = { 1: 1, 2: 1, 32: 1 }, S = 5;

export function build() {
  return { woods: WOODS.map(({ n, inside, belt, gap }) => {
    const wet = new Map(), key = (i, j) => i + ',' + j, todo = inside.map(([x, z]) => [round(x / S), round(z / S)]);
    while (todo.length) { const [i, j] = todo.pop(), k = key(i, j); if (wet.has(k) || coverAt(i * S, j * S) !== 3) continue; wet.set(k, [i * S, j * S]); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
    const W = [...wet.values()], x0 = Math.min(...W.map(p => p[0])) - belt, x1 = Math.max(...W.map(p => p[0])) + belt, z0 = Math.min(...W.map(p => p[1])) - belt, z1 = Math.max(...W.map(p => p[1])) + belt;
    const shore = (x, z) => { let d = 1e9; for (const p of W) d = Math.min(d, hypot(p[0] - x, p[1] - z)); return d - S / 2; };
    const ways = [], blds = [];
    for (let tx = floor((x0 - 40) / 500); tx <= floor((x1 + 40) / 500); tx++) for (let tz = floor((z0 - 40) / 500); tz <= floor((z1 + 40) / 500); tz++) {
      const c = decodeChunk(buf(path.join(CH, `c_${tx}_${tz}.bin`)));
      for (const r of c.roads) { const pts = []; for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]); if (pts.length > 1) ways.push({ c: r.c, w: r.w, bridge: !!(r.flags & RFLAG_BRIDGE), pts }); }
      for (const b of c.buildings) blds.push(b.pts);
    }
    const foot = wayIndex(ways.filter(w => w.c === 6 || w.c === 7)), street = wayIndex(ways.filter(w => w.c !== 6 && w.c !== 7));
    const cx = round((x0 + x1) / 2), cz = round((z0 + z1) / 2), t = []; let far = 0;
    for (let i = floor(x0 / gap); i * gap < x1; i++) for (let j = floor(z0 / gap); j * gap < z1; j++) {
      const x = (i + .5 + (hash(i, j) - .5) * .62) * gap, z = (j + .5 + (hash(j, i + 9) - .5) * .62) * gap;
      if (![[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].every(([a, b]) => GREEN[coverAt(x + a, z + b)])) continue;
      const d = shore(x, z), f = foot(x, z); if (d < 2.5 || d > belt || f < .9 || street(x, z) < 2.6) continue;
      if (CLEAR.some(c => hypot(c[0] - x, c[1] - z) < c[2]) || blds.some(P => pip(x, z, P) || edgeD(x, z, P) < 3)) continue;
      const r = hash(i + 5, j + 3), kind = f < 5 || d < 14 || r < .3 ? 0 : r > .88 ? 1 : 2, h = (kind === 0 ? 7.2 : kind === 1 ? 8.5 : 9) + 3.2 * hash(i + 1, j + 7);
      t.push(round((x - cx) * 100), round((z - cz) * 100), round(heightAt(x, z) * 100), round(h * 10), kind); far = Math.max(far, hypot(x - cx, z - cz));
    }
    return { n, x: cx, z: cz, r: Math.ceil(far), t };
  }) };
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const d = build(), s = JSON.stringify({ src: 'terrain, ways and buildings of the chunks (OpenStreetMap, ODbL)', note: 'places, heights and kinds are estimates', ...d }) + '\n', same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === s;
  for (const w of d.woods) { const k = [0, 0, 0]; for (let i = 4; i < w.t.length; i += 5) k[w.t[i]]++; console.log(`[lake-woods] ${w.n}: ${w.t.length / 5} trees (cherry ${k[0]}, pine ${k[1]}, zelkova ${k[2]})${same ? ', no change' : ''}`); }
  if (process.argv.includes('--check')) process.exit(same ? 0 : 1);
  if (!same) fs.writeFileSync(OUT, s);
}
