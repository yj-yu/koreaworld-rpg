#!/usr/bin/env node
/**
 * paint-yards-seoul.mjs, ground of railway yards, open car parks and building sites in Seoul's terrain tiles (cover bytes only, runtime JS 0 B).
 *   Input: data/overture-yards.json (scripts/fetch-overture-yards.py, OSM via Overture, ODbL), public/rail (ground tracks), chunks.
 *   railway:      points within 8 m of a drawn ground track -> 33 ballast, also where satellite grass or trees had made a lawn between the tracks.
 *                 Other ground of the yard keeps its cover, what lies there is not mapped.
 *   parking:      urban ground -> 14 asphalt under baked stall plates (slot 149), or 16 + stall direction where no plate stands (estimated stalls).
 *   construction: urban ground -> 12 bare soil, away from roads and buildings. Sites that still hold many buildings are skipped.
 *                 The ground of estates that are finished since (lots of scripts/lib/seoul-new-estates.json) keeps its own.
 *                 Redevelopment zones that are building sites today (data/seoul-sites/sites.json) are bare all over, gardens of the old houses too.
 *                 `soil`: 4 there paints sandy earth, which shows between houses as well, where 12 is drawn as paving,
 *                 up to the hoarding.
 *   Idempotent. Water, forest, fields, schools and campuses are never changed, apart from the track rule above.
 * Usage: node scripts/paint-yards-seoul.mjs [--check] [--stats], afterwards node scripts/build-playgrounds.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readSeoulSites, ringsOf, toRing } from './lib/seoul-sites.mjs';
import { trackPoints } from './lib/track-points.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const man = read('public/chunks/manifest.json'), { origin: O, terrain: { template, tiles } } = man, { x0, z0, nx, nz, cell } = man.grid;
const near = (lo, hi, base, n) => [Math.max(0, Math.ceil((lo - base) / cell)), Math.min(n - 1, Math.floor((hi - base) / cell))];

// 1 = close to a road or a building
const tmp = path.join(os.tmpdir(), 'seoul-road-cells.bin');
execFileSync('node', [path.join(ROOT, 'scripts/lib/seoul-road-cells.mjs'), tmp], { stdio: 'ignore' });
const taken = fs.readFileSync(tmp);
execFileSync('node', [path.join(ROOT, 'scripts/lib/seoul-road-cells.mjs'), tmp, '--no-houses'], { stdio: 'ignore' });
const road = fs.readFileSync(tmp);

const track = trackPoints(PUB, man.grid);
const plates = read('public/chunks/bake.json').filter(r => r[0] === 149).map(r => [r[1], r[3]]);

const inside = (x, z, rings) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
// Direction of the long side of the smallest rectangle around the lot, in 16 steps of a quarter turn
function stalls(p) {
  let best = [Infinity, 0];
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az);
    if (l < 1) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l, a = p.map(q => q[0] * ux + q[1] * uz), b = p.map(q => q[1] * ux - q[0] * uz);
    const w = Math.max(...a) - Math.min(...a), h = Math.max(...b) - Math.min(...b);
    if (w * h < best[0]) best = [w * h, Math.atan2(uz, ux)];
  }
  const q = Math.PI / 2;
  return Math.round(((best[1] % q + q) % q) / q * 16) % 16;
}

// Flat outlines [x, z, x, z ...] of new estates: the map still shows some of them as building sites
const lots = Object.values(read('scripts/lib/seoul-new-estates.json').lots).flat().map(l => l.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v) : o.push([v]), o), []));
const finished = q => { const x = x0 + q % nx * cell, z = z0 + Math.floor(q / nx) * cell; return lots.some(l => inside(x, z, [l])); };

const want = new Uint8Array(nx * nz), stats = { yards: 0, lots: 0, sites: 0, builtSites: 0 };
for (const [kind, raw] of read('data/overture-yards.json').rows) {
  const rings = raw.map(r => r.reduce((o, v, i) => (i % 2 ? o.at(-1).push(-(v - O.lat) * O.kz) : o.push([(v - O.lon) * O.kx]), o), []));
  const xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1]);
  const [i0, i1] = near(Math.min(...xs), Math.max(...xs), x0, nx), [j0, j1] = near(Math.min(...zs), Math.max(...zs), z0, nz), cells = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (inside(x0 + i * cell, z0 + j * cell, rings)) cells.push(j * nx + i);
  if (!cells.length) continue;
  if (kind === 'r') { stats.yards++; for (const q of cells) if (track[q]) want[q] = 33; }
  else if (kind === 'p') {
    stats.lots++;
    const id = plates.some(p => inside(p[0], p[1], rings)) ? 14 : 16 + stalls(rings[0]);
    for (const q of cells) if (!want[q]) want[q] = id;
  } else if (cells.filter(q => taken[q]).length > .4 * cells.length) stats.builtSites++;
  else { stats.sites++; for (const q of cells) if (!want[q] && !taken[q] && !finished(q)) want[q] = 12; }
}

// A finished estate has paving and lawns again, so its ground stays. Behind a hoarding known from pictures the earth reaches to its foot
const cleared = new Uint8Array(nx * nz);
for (const { ring: whole, down, share, fence, soil = 12 } of readSeoulSites().flatMap(s => ringsOf(s).map(ring => ({ ...s, ring })))) {
  const ring = down || whole; // where houses still stand the ground stays too
  if (share > .9) continue;
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), [i0, i1] = near(Math.min(...xs), Math.max(...xs), x0, nx), [j0, j1] = near(Math.min(...zs), Math.max(...zs), z0, nz);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * nx + i; const x = x0 + i * cell, z = z0 + j * cell; if ((soil === 4 ? toRing(x, z, ring) > 2.5 : !road[q] || fence && toRing(x, z, ring) > 7) && inside(x, z, [ring])) { want[q] = soil; cleared[q] = 1; } }
}

const LAWN = new Set([0, 1, 2, 15]), LOT = c => c === 14 || c > 15 && c < 32, count = {};
let changed = 0;
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), at = 16 + n * n * 2;
  let dirty = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const gi = Math.round((tx * 1000 + (i - halo) * step - x0) / cell), gj = Math.round((tz * 1000 + (j - halo) * step - z0) / cell);
    if (gi < 0 || gj < 0 || gi >= nx || gj >= nz) continue;
    const id = want[gj * nx + gi], was = b[at + j * n + i];
    if (!id || id === was || !(id === 33 ? LAWN.has(was) : was === 0 || LOT(id) && LOT(was) || cleared[gj * nx + gi] && (LAWN.has(was) || LOT(was)))) continue;
    b[at + j * n + i] = id; dirty = true; count[id] = (count[id] || 0) + 1;
  }
  if (dirty) { changed++; if (!CHECK) fs.writeFileSync(file, b); }
}
const sum = f => Object.entries(count).reduce((a, [k, v]) => a + (f(+k) ? v : 0), 0);
console.log(`[paint-yards-seoul] ${changed} tiles: ballast ${sum(k => k === 33)}, car park ${sum(LOT)}, bare soil ${sum(k => k === 12 || k === 4)} points` + (CHECK ? ' (check)' : ''));
if (process.argv.includes('--stats')) console.log(stats, count);
if (CHECK && changed) process.exit(1);
