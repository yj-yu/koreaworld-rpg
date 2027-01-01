#!/usr/bin/env node
/**
 * paint-squares-seoul.mjs, paved ground of Seoul's squares in the terrain tiles (cover bytes only, runtime JS 0 B).
 *   Input: data/overture-squares.json (scripts/fetch-overture-squares.py, OSM via Overture, ODbL), chunks.
 *   Satellite land cover read shaded or light paving as lawn, so the plaza of the Peace Gate and the one of Yeouido Park were meadows with trees.
 *   Lawn, wood, field and plain urban ground inside a square -> 6 paved square (the few asphalt ones too: worn asphalt is as light as stone from above).
 *   Only places at least two points (20 m) wide: a narrower strip would come out as a row of dots. Water, bare soil, school yards, campuses and car parks stay.
 *   TRACED (lib/squares-mask.mjs) adds squares that the map data leaves out.
 *   A point under a tree whose stone surround is part of a plaza model keeps its wood, or the surround would stand empty (tests/station-artium-plaza.mjs).
 *   The measured lawns and groves inside Gyeongbokgung stay too.
 *   Idempotent.
 * Usage: node scripts/paint-squares-seoul.mjs [--check], afterwards node scripts/build-playgrounds.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { squaresMask } from './lib/squares-mask.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const { origin: O, terrain: { template, tiles }, grid: { x0, z0, nx, nz, cell } } = read('public/chunks/manifest.json');

const TREES = [[7400, 6350]]; // COEX north plaza

const want = squaresMask({ O, x0, z0, nx, nz, cell });
for (const [x, z] of TREES) want[Math.round((z - z0) / cell) * nx + Math.round((x - x0) / cell)] = 0;
// Lawns, groves and yards read from satellite pictures inside Gyeongbokgung belong to paint-palace-grounds.mjs.
const GREEN = read('data/palaces/gyeongbokgung-green.json');
GREEN.rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') want[Math.round((GREEN.z0 + j * GREEN.step - z0) / cell) * nx + Math.round((GREEN.x0 + i * GREEN.step - x0) / cell)] = 0; }));

const OPEN = new Set([0, 1, 2, 11, 15, 32]), was = {};
let changed = 0;
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2;
  let dirty = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gi = Math.round((tx * 1000 + (i - halo) * step - x0) / cell), gj = Math.round((tz * 1000 + (j - halo) * step - z0) / cell);
    if (gi < 0 || gj < 0 || gi >= nx || gj >= nz) continue;
    const id = want[gj * nx + gi], old = b[at + j * n + i];
    if (!id || id === old || !OPEN.has(old)) continue;
    b[at + j * n + i] = id; dirty = true; was[old] = (was[old] || 0) + 1;
  }
  if (dirty) { changed++; if (!CHECK) fs.writeFileSync(file, b); }
}
console.log(`[paint-squares-seoul] ${changed} tiles, points painted by former cover: ${JSON.stringify(was)}` + (CHECK ? ' (check)' : ''));
if (CHECK && changed) process.exit(1);
