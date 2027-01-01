#!/usr/bin/env node
/**
 * build-platform-houses.mjs: station platforms that the building data holds as houses.
 *
 * The map data drew some platform roofs and the lifts and booths on platforms as buildings, so Sangbong station had a
 * green house 12 m high, 162 m long and 8 m wide beside the tracks. This script hides them in the chunks
 * (scripts/lib/hide-buildings.mjs, the index stays) and puts the platforms that build-railways.mjs had left out because a
 * "building" stood there into the rail tiles, where public/props-ext/railways.js draws them with their roof.
 * Rule: at least 60 % of the footprint on OSM railway=platform areas, at most 15 m wide and 12.5 m high, no fitted model.
 * Platform top = nearest track + 1.6 m, as in build-railways.mjs. Heights and tracks of the tiles stay as they are.
 *
 * Usage: node scripts/build-platform-houses.mjs [--check]
 *   Houses and platforms found are kept in data/transit/platform-houses.json, so a run without raw/overture/railways.json
 *   (python3 scripts/fetch-overture-railways.py) repeats them after chunks or rail tiles were built again. Then audit-conflicts --fix.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import earcut from '../src/earcut.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), RAIL = path.join(ROOT, 'public/rail');
const RAW = path.join(ROOT, 'raw/overture/railways.json'), OUT = path.join(ROOT, 'data/transit/platform-houses.json');
const CHECK = process.argv.includes('--check'), O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const pip = (x, z, p) => { let c = false; for (let i = 0, n = p.length / 2, j = n - 1; i < n; j = i++) if ((p[i * 2 + 1] > z) !== (p[j * 2 + 1] > z) && x < (p[j * 2] - p[i * 2]) * (z - p[i * 2 + 1]) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]) c = !c; return c; };
const box = p => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return { p, x0, x1, z0, z1 }; };
const meet = (a, b) => a.x1 > b.x0 && a.x0 < b.x1 && a.z1 > b.z0 && a.z0 < b.z1;

const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const saved = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { houses: [], platforms: [] };
const areas = !fs.existsSync(RAW) ? [] : JSON.parse(fs.readFileSync(RAW, 'utf8')).platforms.map(q => {
  const P = q.pts.map(([lo, la]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]); P.pop();
  let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  if (A < 0) P.reverse();
  return { ...box(P.flat()), area: Math.abs(A) / 2, covered: q.covered ? 1 : 0 };
}).filter(a => a.p.length >= 6);

// 1. houses on platforms
const chunks = new Map(), targets = [], known = new Map(saved.houses.map(h => [h.ck + '#' + h.bi, h])), standing = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  if (!meta.file) continue;
  const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  chunks.set(ck, { ck, meta, buf, dec });
  dec.buildings.forEach((b, bi) => {
    const B = box(b.pts);
    if (isHiddenFootprint(b.pts)) return;
    const near = areas.filter(a => meet(a, B));
    let hide = known.has(ck + '#' + bi);
    if (!hide && near.length && b.h <= 12.5 && !manifest.roofParts?.[ck]?.[bi]) {
      const step = Math.max(.6, Math.sqrt((B.x1 - B.x0) * (B.z1 - B.z0) / 4000)); let all = 0, on = 0, long = 0;
      for (let x = B.x0 + step / 2; x < B.x1; x += step) for (let z = B.z0 + step / 2; z < B.z1; z += step) if (pip(x, z, b.pts)) { all++; if (near.some(a => pip(x, z, a.p))) on++; }
      for (let i = 0; i < b.pts.length; i += 2) for (let j = 0; j < i; j += 2) long = Math.max(long, Math.hypot(b.pts[i] - b.pts[j], b.pts[i + 1] - b.pts[j + 1]));
      hide = all > 0 && on / all >= .6 && all * step * step / long <= 15;
    }
    if (!hide) { if (near.length) standing.push({ ...B, h: b.h }); return; }
    let cx = 0, cz = 0; const n = b.pts.length / 2; for (let i = 0; i < n; i++) { cx += b.pts[i * 2] / n; cz += b.pts[i * 2 + 1] / n; }
    targets.push({ ck, bi, h: b.h, P: Array.from(b.pts), cx, cz });
  });
}
const houses = [...known.values(), ...targets.filter(t => !known.has(t.ck + '#' + t.bi)).map(t => ({ ck: t.ck, bi: t.bi, h: Math.round(t.h * 10) / 10, at: [Math.round(t.cx), Math.round(t.cz)] }))];

// 2. platforms without a drawing. A tile holds km cells of tracks [name, [x, z, y * 4 + state, steps ...]] in 0.1 m
const tiles = new Map(), track = [], drawn = new Set();
for (const f of fs.readdirSync(RAIL)) {
  if (!/^s_-?\d+_-?\d+\.json$/.test(f)) continue;
  const txt = fs.readFileSync(path.join(RAIL, f), 'utf8'), d = JSON.parse(txt); tiles.set(f, { txt, d });
  for (const cell of Object.values(d.t)) for (const [, v] of cell) { let x = 0, z = 0, y = 0; for (let i = 0; i < v.length; i += 3) { const px = x, pz = z; x += v[i]; z += v[i + 1]; y += v[i + 2]; if (i) track.push([px / 10, pz / 10, x / 10, z / 10, (y >> 2) / 10, y & 3]); } }
  for (const cell of Object.values(d.p || {})) for (const q of cell) drawn.add(q[0].join());
}
const grid = new Map(), key = (x, z) => Math.floor(x / 20) + ',' + Math.floor(z / 20);
for (const s of track) for (const k of new Set([key(s[0], s[1]), key(s[2], s[3])])) (grid.get(k) || grid.set(k, []).get(k)).push(s);
const nearest = (x, z) => { let best = null, m = 4.5; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get(key(x + i * 20, z + j * 20)) || []) {
  const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - s[0] - t * dx, z - s[1] - t * dz); if (d < m) { m = d; best = s; } } return best && [m, best]; };
const platforms = [...saved.platforms], have = new Set(platforms.map(q => q[0].join()));
for (const a of areas) {
  const flat = a.p.map(v => Math.round(v * 10)), n = flat.length / 2, id = flat.join();
  // the same area can have been read with another rounding: compare by its middle
  if (a.area < 20 || have.has(id) || drawn.has(id) || [...drawn].some(k => { const B = box(k.split(',').map(v => v / 10)); return Math.abs(B.x0 - a.x0) + Math.abs(B.x1 - a.x1) + Math.abs(B.z0 - a.z0) + Math.abs(B.z1 - a.z1) < 3; })) continue;
  const over = standing.filter(b => meet(a, b)), open = (x, z) => !over.some(b => pip(x, z, b.p));
  let all = 0, close = 0, up = 0, clear = 0; const ys = []; let edges = '';
  for (let i = 0; i < n; i++) {
    // every 10 m. Under station buildings the tile has no track, and a platform wholly inside one is never seen
    const j = (i + 1) % n, dx = a.p[j * 2] - a.p[i * 2], dz = a.p[j * 2 + 1] - a.p[i * 2 + 1], L = Math.hypot(dx, dz), m = Math.max(1, Math.round(L / 10)); let along = 0;
    for (let k = 0; k < m; k++) { const x = a.p[i * 2] + dx * (k + .5) / m, z = a.p[i * 2 + 1] + dz * (k + .5) / m; if (open(x, z)) clear += L / m; const hit = nearest(x, z); if (!hit) continue; close += L / m; ys.push(hit[1][4]); if (hit[1][5] === 1) up++; if (hit[0] < 3.2) along++; }
    all += L; edges += along * 2 > m ? 1 : 0;
  }
  if (clear < all * .25 || close < clear * .4) continue;
  const tri = earcut(a.p); if (!tri.length) continue;
  ys.sort((p, q) => p - q);
  platforms.push([flat, tri, Math.round((ys[ys.length >> 1] + 1.6) * 10), edges, a.covered, up * 2 > ys.length ? 1 : 0]);
}
let added = 0;
for (const q of platforms) {
  if (drawn.has(q[0].join())) continue;
  let x = 0, z = 0; for (let i = 0; i < q[0].length; i += 2) { x += q[0][i]; z += q[0][i + 1]; }
  const gx = Math.floor(x / (q[0].length / 2) / 1e4), gz = Math.floor(z / (q[0].length / 2) / 1e4), t = tiles.get(`s_${Math.floor(gx / 4)}_${Math.floor(gz / 4)}.json`);
  if (!t) continue;
  ((t.d.p ||= {})[gx + ',' + gz] ||= []).push(q); t.dirty = true; added++;
}
console.log(`[platform-houses] houses to hide ${targets.length} of ${houses.length}, platforms to add ${added} of ${platforms.length}`);
if (process.argv.includes('--list')) for (const t of targets) console.log(' ', t.ck, t.bi, t.h, (O.lat - t.cz / O.kz).toFixed(6) + ',' + (O.lon + t.cx / O.kx).toFixed(6));
if (CHECK) process.exit(targets.length || added ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'platform-houses', keepSigns: true });
for (const [f, t] of tiles) if (t.dirty) fs.writeFileSync(path.join(RAIL, f), JSON.stringify(t.d));
fs.writeFileSync(OUT, JSON.stringify({ note: 'Buildings that are really station platforms, and the platforms added to public/rail for them (scripts/build-platform-houses.mjs). Areas: OpenStreetMap via Overture (ODbL).', houses, platforms }) + '\n');
