#!/usr/bin/env node
/**
 * audit-road-bends.mjs: count the places where a wide road turns in one hard corner, like a folded ruler.
 *
 * Counted: inner points of class 0 to 3 chunk roads, joins between two pieces of one road included, that turn 5 degrees or
 *   more, throw the outer kerb half a metre or more sideways (half width times turn) and stand 10 cm or more off a round
 *   line through their neighbours, and the bends of the Han bridges.
 * Left out: points shared with another class 0 to 3 road (real junction corners), and turns of 60 degrees or more, which
 *   are street corners (counted apart).
 * Usage: node scripts/audit-road-bends.mjs [--out=DIR] [--list=n] [--near=lat,lon,r]
 *   --out: read changed files from DIR first. --list: the n worst places.
 */
import path from 'node:path';
import { bends } from '../src/han-geo.js';
import { loadRoads, chainRoads, chainLine, reader, foldAt, turnAt, H } from './lib/road-bends.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), arg = n => process.argv.find(a => a.startsWith('--' + n + '='))?.split('=')[1];
const out = arg('out'), read = reader(ROOT, out && path.resolve(out));
const manifest = JSON.parse(read('public/chunks/manifest.json')), O = manifest.origin, deg = 180 / Math.PI;
const near = arg('near')?.split(',').map(Number), nx = near && (near[1] - O.lon) * O.kx, nz = near && (O.lat - near[0]) * O.kz;
const { roads } = loadRoads(manifest, read), { at, chains } = chainRoads(roads);
const rows = [], by = [0, 0, 0, 0], sum = { points: 0, km: 0, sharp: 0, deck: 0, joins: 0, over20: 0, corners: 0, turn: 0 };
for (const o of roads) if (o.r.c <= 3) sum.points += o.V.length;
for (const parts of chains) {
  const { c, w, flags } = parts[0][0].r, P = chainLine(parts, at);
  for (let i = 1; i < P.length; i++) sum.km += H(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) / 1000;
  for (let i = 1; i + 1 < P.length; i++) {
    const p = P[i];
    if (p.junction || near && H(p.x - nx, p.z - nz) > near[2]) continue;
    const q = [P[i - 1], p, P[i + 1]].map(v => [v.x, v.z]), t = turnAt(...q);
    if (!foldAt(w, ...q)) continue;
    if (t >= Math.PI / 3) { sum.corners++; continue; }
    sum.sharp++; by[c]++; sum.turn += t * deg;
    if (flags & 1) sum.deck++;
    if (p.cut) sum.joins++;
    if (t * deg >= 20) sum.over20++;
    rows.push([w / 2 * t, +(O.lat - p.z / O.kz).toFixed(5), +(O.lon + p.x / O.kx).toFixed(5), 'c' + c, 'w' + w, (t * deg).toFixed(0) + ' deg']);
  }
}
let han = 0, worst = 0;
for (const line of Object.values(bends)) for (let i = 1; i + 1 < line.length; i++) {
  const t = turnAt(line[i - 1], line[i], line[i + 1]) * deg;
  worst = Math.max(worst, t);
  if (t >= 2.5) han++;
}
console.log(`[audit-road-bends] ${sum.km.toFixed(0)} km of class 0 to 3 roads, ${sum.points} points: ${sum.sharp} hard corners (class 0 to 3: ${by.join(', ')}; on decks ${sum.deck}, at joins ${sum.joins}, 20 degrees or more ${sum.over20}), mean ${(sum.turn / Math.max(1, sum.sharp)).toFixed(1)} degrees; street corners of 60 degrees or more, left out: ${sum.corners}`);
console.log(`[audit-road-bends] Han bridges: ${han} bends of 2.5 degrees or more, sharpest ${worst.toFixed(1)}`);
rows.sort((a, b) => b[0] - a[0]);
for (const r of rows.slice(0, +(arg('list') || 0))) console.log(' ', r.slice(1).join(' '), 'kerb', r[0].toFixed(1), 'm');
