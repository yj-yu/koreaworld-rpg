#!/usr/bin/env node
// Takes ready-made fronts off walls where they only look glued on: convenience stores and awnings across drawn shops or windows, glass canopies
//   without a door, hanok gates on ordinary houses, stair entrances taller than their house. The rule is frontFits in lib/front-fit.mjs.
//   bake-street-props.mjs runs this after it has placed them.
// A second run changes nothing.
// The host buildings are those of the game: the chunk worker builds each 500 m tile. Takes some minutes on four cores.
// Usage: node scripts/trim-glued-fronts.mjs [--check] [--part i/n (print the rows only)]
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { areaOf, frontFits } from './lib/front-fit.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), CD = path.join(ROOT, 'public/chunks'), S = 500, NEAR = 1.5;
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public', f), 'utf8')), FILES = json('data/rooftop-props-meta.json').files;
const KINDS = new Set(['building-glass-canopy', 'commercial-awning', 'hanok-gate', 'villa-stair-entry', 'seoul-convenience-front'].map(n => FILES.indexOf(n)));
const BY_HAND = new Set(['building-glass-canopy', 'commercial-awning', 'villa-stair-entry']);
const at = (x, z) => Math.floor(x / S) + ',' + Math.floor(z / S);
const edge = (x, z, a, b, c, d) => { const X = c - a, Z = d - b, L = X * X + Z * Z, t = L ? Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / L)) : 0; return Math.hypot(x - a - t * X, z - b - t * Z); };

async function glued([part, parts]) {
  await import('./lib/node-shim.mjs'); await import('./lib/world-static.mjs');
  const { nearBuilder } = await import('./lib/near-builder.mjs'), { chunkTerrainOffsets } = await import('../src/streamer.js'), { loadWorkerData } = await import('../src/worker-init-data.js');
  const ab = f => { const b = fs.readFileSync(path.join(ROOT, 'public', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const man = json('chunks/manifest.json'), build = await nearBuilder(man.grid, decodeTerrainOverview(ab(man.terrain.overview)), await loadWorkerData(p => p));
  const own = new Set(man.terrain.tiles), o = man.origin, tiles = new Map(), out = [], kept = {}, yards = Object.values(man.playgrounds || {}).flat();
  for (const r of json('chunks/bake.json')) if (KINDS.has(r[0])) { const k = at(r[1], r[3]); (tiles.get(k) || tiles.set(k, []).get(k)).push(r); }
  const { meta } = json('data/landmarks-meta.json'), spot = new Map([...json('data/world-static.json').heroLandmarks, ...meta].filter(m => m.lat).map(m => [m.id, m]));
  const models = meta.filter(m => m.glb && spot.has(m.id)).map(m => { const { lat, lon } = spot.get(m.id); return [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz, Math.min(m.r || 20, 60) + 6]; });
  // The houses of a tile as the game builds them. A wall on the edge belongs to the tile next to it, so the last few stay at hand.
  const cache = new Map(), houses = async k => {
    if (cache.has(k)) return cache.get(k);
    const c = man.chunks[k]; if (!c) return [];
    const { tx, tz } = c, [dem, ...extra] = chunkTerrainOffsets(tx, tz).map(([a, b]) => { const x = (tx >> 1) + a, z = (tz >> 1) + b; return own.has(x + ',' + z) ? ab(man.terrain.template.replace('{tx}', x).replace('{tz}', z)) : null; });
    const nbBufs = []; // a house across the edge of the tile hides a wall
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const n = (i || j) && man.chunks[(tx + i) + ',' + (tz + j)]; if (n) nbBufs.push(ab('chunks/' + n.file)); }
    const { coll } = await build(k, ab('chunks/' + c.file), dem, { extraDemBufs: extra.filter(Boolean), nbBufs });
    const list = coll.filter(b => !b.bx && !b.tank && !b.in && !b.ledge && b.k !== undefined && b.pts?.length >= 6);
    cache.set(k, list); if (cache.size > 220) cache.delete(cache.keys().next().value);
    return list;
  };
  const order = [...tiles].map(([k, rows]) => [...k.split(',').map(Number), k, rows]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), band = Math.ceil(order.length / parts);
  for (const [tx, tz, k, rows] of order.slice(band * part, band * (part + 1))) {
    for (const r of rows) {
      const [slot, x, y, z] = r, name = FILES[slot]; let b = null, best = NEAR;
      const look = list => { for (const q of list) if (x > q.x0 - 2 && x < q.x1 + 2 && z > q.z0 - 2 && z < q.z1 + 2)
        for (let P = q.pts, i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const d = edge(x, z, P[j], P[j + 1], P[i], P[i + 1]); if (d < best) { best = d; b = q; } } };
      look(await houses(k));
      if (!b) for (let i = -1; i < 2 && !b; i++) for (let j = -1; j < 2 && !b; j++) if (i || j) look(await houses((tx + i) + ',' + (tz + j)));
      const host = b && { k: b.k, rise: b.top - y, shop: !!b.tops, area: areaOf(b.pts), yard: b.k === 4 && yards.some(q => Math.hypot(q[0] - (b.x0 + b.x1) / 2, q[1] - (b.z0 + b.z1) / 2) < 85) };
      // Beside a model of its own a canopy, an awning or an entrance was set by hand.
      const stay = frontFits(name, host) || BY_HAND.has(name) && models.some(([a, c, m]) => Math.hypot(a - x, c - z) < m) && (!b || name !== 'commercial-awning');
      (kept[name] ||= { off: 0, stay: 0 })[stay ? 'stay' : 'off']++;
      if (!stay) out.push(JSON.stringify(r));
    }
  }
  return { out, kept };
}

const i = process.argv.indexOf('--part');
if (i > 0) { const r = JSON.stringify(await glued(process.argv[i + 1].split('/').map(Number))); await new Promise(done => process.stdout.write('\n' + r, done)); process.exit(0); }
const n = Math.min(availableParallelism(), 8), parts = await Promise.all(Array.from({ length: n }, (_, p) => new Promise((ok, no) =>
  execFile(process.execPath, [fileURLToPath(import.meta.url), '--part', p + '/' + n], { maxBuffer: 1 << 28 }, (e, o) => e ? no(e) : ok(JSON.parse(o.slice(o.lastIndexOf('\n{"out"'))))))));
const off = new Set(parts.flatMap(p => p.out)), sum = {};
for (const { kept } of parts) for (const [k, v] of Object.entries(kept)) for (const [a, m] of Object.entries(v)) (sum[k] ||= {})[a] = (sum[k][a] || 0) + m;
console.log(`[glued fronts] ${off.size} to take off ${JSON.stringify(sum)}`);
if (process.argv.includes('--check')) process.exit(off.size ? 1 : 0);
if (off.size) {
  const stay = r => !KINDS.has(r[0]) || !off.has(JSON.stringify(r)), put = (f, v) => { const p = path.join(CD, f); fs.writeFileSync(p + '.tmp', JSON.stringify(v)); fs.renameSync(p + '.tmp', p); };
  put('bake.json', json('chunks/bake.json').filter(stay));
  put('bake-tiles.json', json('chunks/bake-tiles.json').filter(k => {
    const f = `bake_${k}.json`, old = json('chunks/' + f), now = old.filter(stay);
    if (now.length === old.length) return true;
    if (now.length) put(f, now); else fs.unlinkSync(path.join(CD, f)); // an empty tile goes, with its key in the index
    return now.length > 0;
  }));
}
