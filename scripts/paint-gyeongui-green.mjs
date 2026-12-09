#!/usr/bin/env node
/**
 * paint-gyeongui-green.mjs — [SV-MAPO] Paint 경의선숲길 (Gyeongui Line Forest Park, Mapo) as terrain cover 2 (park, lawn).
 *   SV-MAPO audit: the Yeonnam section (연트럴파크, OSM way 477482749) and the other 경의선 숲길 sections were cover 0 (urban),
 *   so the park rendered as bare grey yard ground. The build's park rule only keeps hand-listed PARK_BOXES, and a long
 *   diagonal park cannot be a box.
 *
 * Source: © OpenStreetMap contributors, ODbL 1.0 (Overpass API). Only derived outlines are stored (world metres, 0.1 m rounding).
 *   Parks: outer rings of leisure=park ways and relations whose name contains 경의선 (5 ways on 2026-12-10, 연트럴파크 included).
 *   OSM's landuse=grass and natural=wood polygons inside them cover only about 4,200 m² of the parks, so the whole park outline is used.
 *   The park's paved paths are OSM footways and still render as path ribbons on top of the lawn.
 *
 * Rule: a terrain vertex (10 m grid, own tile and halo copies) inside a park outline with cover 0 becomes cover 2.
 *   Other covers (the stream's water cells, forest, school dirt) are left. The overview (80–100 m fallback) is unchanged.
 *   Cover 2 changes ground colour and gives the worker's sparse park trees (12 %, never on roads or buildings).
 *   Deterministic. A second run changes nothing (--check exit 0).
 *
 * Usage:
 *   node scripts/paint-gyeongui-green.mjs --fetch   Fetch from Overpass (raw response in .cache/osm-gyeongui/), write data/osm-gyeongui-green.json, paint
 *   node scripts/paint-gyeongui-green.mjs           Paint from data/osm-gyeongui-green.json
 *   node scripts/paint-gyeongui-green.mjs --check   Exit 1 if any vertex would change
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile, terrainTileCoords } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const DATA = path.join(ROOT, 'data/osm-gyeongui-green.json');
const man = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = man.origin;
const BB = '(37.535,126.900,37.575,126.975)';
const QUERY = `[out:json][timeout:120];(way["leisure"="park"]["name"~"경의선"]${BB};relation["leisure"="park"]["name"~"경의선"]${BB};);out tags geom;`;

const inR = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };

if (process.argv.includes('--fetch')) {
  const dir = path.join(ROOT, '.cache/osm-gyeongui');
  fs.mkdirSync(dir, { recursive: true });
  let txt = '';
  for (let n = 0; n < 4 && !txt.startsWith('{'); n++) {
    if (n) await new Promise(r => setTimeout(r, 30000 * n));
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(QUERY), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-park-green-extract/1.0' } }).catch(() => null);
    txt = r ? await r.text() : '';
  }
  if (!txt.startsWith('{')) { console.error('[gyeongui-green] Overpass query failed'); process.exit(1); }
  fs.writeFileSync(path.join(dir, 'q.json'), txt);
  const P = g => [Math.round((g.lon - O.lon) * O.kx * 10) / 10, Math.round((O.lat - g.lat) * O.kz * 10) / 10];
  const ringsOf = e => (e.type === 'way' ? [e.geometry] : (e.members || []).filter(m => m.type === 'way' && m.role !== 'inner').map(m => m.geometry)).filter(g => g && g.length >= 3).map(g => g.map(P));
  const parks = JSON.parse(txt).elements.filter(e => e.tags?.leisure === 'park' && /경의선/.test(e.tags?.name || '')).sort((a, b) => a.id - b.id);
  fs.writeFileSync(DATA, JSON.stringify({
    source: '© OpenStreetMap contributors, ODbL 1.0 (Overpass API); derived outlines only, world metres (manifest.origin), 0.1 m',
    rule: 'outer rings of leisure=park ways and relations named ~경의선',
    parks: parks.flatMap(e => ringsOf(e).map(r => [e.type + '/' + e.id, e.tags.name, r])),
  }) + '\n');
  console.log(`[gyeongui-green] parks ${parks.length} → ${path.relative(ROOT, DATA)}`);
}

const { parks } = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const TL = new Map(), tfile = (tx, tz) => path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
const tile = k => { if (!TL.has(k)) { const [tx, tz] = k.split(',').map(Number), f = tfile(tx, tz); TL.set(k, fs.existsSync(f) ? { tx, tz, f, d: decodeTerrainTile(buf(f)), ch: 0 } : null); } return TL.get(k); };
const cell = man.terrain.cell || 10, holders = (gx, gz) => {
  const x = gx * cell, z = gz * cell, out = [], [tx, tz] = terrainTileCoords(x, z);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const t = tile((tx + a) + ',' + (tz + b)); if (!t) continue;
    const i = Math.round((x - t.d.x0) / t.d.cell), j = Math.round((z - t.d.z0) / t.d.cell);
    if (i >= 0 && j >= 0 && i < t.d.n && j < t.d.n && Math.abs(t.d.x0 + i * t.d.cell - x) < 1e-3 && Math.abs(t.d.z0 + j * t.d.cell - z) < 1e-3) out.push([t, j * t.d.n + i]);
  }
  return out;
};
let inside = 0, painted = 0;
const seen = new Set();
for (const [, , r] of parks) {
  const xs = r.map(p => p[0]), zs = r.map(p => p[1]);
  for (let gx = Math.ceil(Math.min(...xs) / cell); gx * cell <= Math.max(...xs); gx++) for (let gz = Math.ceil(Math.min(...zs) / cell); gz * cell <= Math.max(...zs); gz++) {
    const k = gx + ',' + gz;
    if (seen.has(k) || !inR(r, gx * cell, gz * cell)) continue;
    seen.add(k); inside++;
    let hit = 0;
    for (const [T, q] of holders(gx, gz)) if (T.d.cover[q] === 0) { T.d.cover[q] = 2; T.ch++; hit = 1; }
    painted += hit;
  }
}
const changed = [...TL.values()].filter(t => t && t.ch);
console.log(`[gyeongui-green] park rings ${parks.length}, vertices inside ${inside}, 0→2 ${painted}, tiles ${changed.length}`);
if (CHECK) process.exit(changed.length ? 1 : 0);
for (const t of changed) fs.writeFileSync(t.f, Buffer.from(encodeTerrainTile({ tx: t.tx, tz: t.tz, cell: t.d.cell, n: t.d.n, halo: t.d.halo, heights: t.d.heights, cover: t.d.cover })));
