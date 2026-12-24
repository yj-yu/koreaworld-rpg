#!/usr/bin/env node
// Drives every carriageway (c0 to c4) along its centre and both wheel tracks over the road surface the game's car stands on
// (real chunk worker and ChunkCollider) and lists the places where it would jolt, drop or fall through.
// 게임의 자동차가 딛는 노면을 모든 차도의 가운데와 두 바퀴 자리로 달려 보고, 덜컹이거나 떨어지는 곳을 찾는다.
//   node scripts/audit-road-jolts.mjs --near=lat,lon,r | --shard=i/n [--top=20] [--json=out.json] [--check=MAX_PER_100KM]
// step: the surface jumps by more than STEP within half a metre. drop: the road is gone under a wheel. crest: at 60 km/h the
// wheels would need more than 8 m/s2 up or down over 6 m. Joints are crossed by driving 3 m past the end of a road onto the next.
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { roadTiles } from './lib/road-tiles.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { ChunkCollider } from '../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8'));
const O = manifest.origin, toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6)];
const ov = fs.readFileSync(path.join(PUB, manifest.terrain.overview));
const build = await roadTiles(manifest, decodeTerrainOverview(ov.buffer.slice(ov.byteOffset, ov.byteOffset + ov.byteLength)), getWorkerBridges());

let list;
if (arg('near')) {
  const [la, lo, r = 600] = arg('near').split(',').map(Number), x = (lo - O.lon) * O.kx, z = -(la - O.lat) * O.kz;
  list = [];
  for (let i = Math.floor((x - r) / 500); i <= Math.floor((x + r) / 500); i++) for (let j = Math.floor((z - r) / 500); j <= Math.floor((z + r) / 500); j++) if (manifest.chunks[i + ',' + j]) list.push([i, j]);
} else if (arg('shard')) {
  const [i, n] = arg('shard').split('/').map(Number);
  list = Object.keys(manifest.chunks).map(k => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const m = Math.ceil(list.length / n); list = list.slice(i * m, i * m + m);
} else { console.log('usage: --near=lat,lon,r | --shard=i/n'); process.exit(2); }

// a road on the ground starts from the ground, never from a deck above it
const ground = new Map();
function groundAt(x, z) {
  const k = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!ground.has(k)) { const f = path.join(PUB, `chunks/height_${k}.bin`), b = fs.existsSync(f) && fs.readFileSync(f); ground.set(k, b ? decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), 1) : null); }
  const t = ground.get(k); if (!t) return null;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, q = j * t.n + i, H = t.heights;
  return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + t.n] * (1 - u) + H[q + t.n + 1] * u) * v;
}
const STEP = .2, DS = .5, V2 = (60 / 3.6) ** 2, coll = new ChunkCollider(), made = new Map();
async function tile(tx, tz) {
  const k = tx + ',' + tz;
  if (!made.has(k)) { const r = manifest.chunks[k] ? await build(tx, tz) : null; made.set(k, r?.roadSegs || []); if (r?.road) coll.setRoad(k, r.road, r.roadSegs); }
  return made.get(k);
}
const spots = new Map(); let metres = 0;
const hit = (kind, x, z, v, s) => { const k = kind + Math.round(x / 8) + ',' + Math.round(z / 8), e = spots.get(k); if (!e || v > e.v) spots.set(k, { kind, v: +v.toFixed(2), ll: toLL(x, z), c: s.c, w: s.w, deck: !!s.ys }); };
function drive(s, side) {
  const P = s.pts, off = side * Math.min(1.6, s.w / 2 - .8), line = [];
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, from = line.length ? 0 : -3, to = i === P.length - 1 ? L + 3 : L;
    for (let t = from; t < to; t += DS) line.push([ax + ux * t - uz * off, az + uz * t + ux * off, t < 0 || t > L, s.ys ? s.ys[i - 1] + (s.ys[i] - s.ys[i - 1]) * Math.max(0, Math.min(1, t / L)) : null]);
  }
  const mid = line[line.length >> 1]; if (!mid) return;
  const at = (x, z, y) => coll.roadAt(x, z, y + .8, y);
  for (const dir of [1, -1]) {
    let y = null; const Y = [];
    for (let k = dir > 0 ? 0 : line.length - 1; k >= 0 && k < line.length; k += dir) {
      const [x, z, past, deck] = line[k];
      if (y == null) { if (past) continue; const g = deck ?? groundAt(x, z); if (g == null) continue; y = deck ?? coll.roadAt(x, z, g + 1.5, g); if (!Number.isFinite(y)) { y = null; continue; } }
      const h = at(x, z, y);
      if (!past) metres += DS / 6;
      if (!Number.isFinite(h) || h < y - 1.2) { if (!past) { const v = Number.isFinite(h) ? y - h : 9; hit('drop', x, z, v, s); y = deck ?? (Number.isFinite(h) ? h : null); } else if (Number.isFinite(h)) hit('drop', x, z, y - h, s); Y.length = 0; if (past) break; continue; }
      if (Math.abs(h - y) > STEP) { hit('step', x, z, Math.abs(h - y), s); Y.length = 0; }
      Y.push(h); y = h;
      const n = Y.length; if (n > 12) { const a = Math.abs(Y[n - 1] - 2 * Y[n - 7] + Y[n - 13]) / 9 * V2; if (a > 8) hit('crest', x, z, a, s); }
    }
  }
}
const t0 = Date.now(); let col = null;
for (const [tx, tz] of list) {
  if (tx !== col) { col = tx; for (const k of [...made.keys()]) if (+k.split(',')[0] < tx - 1) { made.delete(k); coll.setRoad(k, null); } }
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) await tile(tx + a, tz + b);
  for (const s of made.get(tx + ',' + tz)) if (s.c <= 4 && s.pts.length > 1) for (const side of [0, -1, 1]) drive(s, side);
}
const all = [...spots.values()], km = metres / 1000, count = k => all.filter(s => s.kind === k).length;
const sum = { chunks: list.length, km: +km.toFixed(1), step: count('step'), drop: count('drop'), crest: count('crest'), per100km: +((count('step') + count('drop')) / (km || 1) * 100).toFixed(1), sec: Math.round((Date.now() - t0) / 1000) };
console.log(JSON.stringify(sum));
for (const k of ['drop', 'step', 'crest']) for (const s of all.filter(s => s.kind === k).sort((a, b) => b.v - a.v).slice(0, +(arg('top') ?? 12))) console.log(JSON.stringify(s));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ sum, spots: all }));
if (arg('check') != null) { if (!(km > 0)) throw Error('No road was driven'); if (sum.per100km > +arg('check')) { console.error(`jolts per 100 km: ${sum.per100km} > ${arg('check')}`); process.exit(1); } }
