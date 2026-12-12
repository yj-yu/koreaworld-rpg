#!/usr/bin/env node
// 고가 램프 경사 감사: 실제 chunk-worker.js로 청크를 만들고 상판 길(ys 있는 c<=4)의 9 m 구간 경사가 10%를 넘는 표본과
// 이웃 9 m 구간끼리 경사가 6%p 넘게 꺾이는 곳을 센다 (가양동 램프가 한 점에서 꺾여 솟던 2026-12-12 제보).
//   node scripts/audit-ramp-grades.mjs --near=lat,lon,r | --all [--top=N] [--check=MAX_STEEP_PER_KM]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { quadFlip, quadH } from '../src/chunk-decode.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const has = k => process.argv.includes(`--${k}`);
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const EPS = +(arg('eps') ?? .02), LOD = arg('lod') || 'near';

const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6)];
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanData.packed);
const hanBridges = HAN_BRIDGE_PROFILES.map(b => { const d = b.decks[0]; return { ...b, nx: -b.uz, nz: b.ux, sA: d.sA, sB: d.sB, sa: d.sa, sb: d.sb, D: d.D, yA: d.yA, yB: d.yB }; });

// 런타임 지형 메시(streamer buildTerrainTileMesh)와 같은 높이: whOf + quadFlip 삼각형
const tiles = new Map();
const tile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f), 1) : null); }
  return tiles.get(k);
};
const whOf = (CV, H, q) => CV[q] == 3 && H[q] < 5.8 ? Math.min(H[q], 3.2) : H[q];
function terrainY(x, z) {
  const t = tile(Math.floor(x / 1000), Math.floor(z / 1000));
  if (!t) return null;
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), n = t.n, o = j * n + i, H = t.heights, C = t.cover;
  return quadH(whOf(C, H, o), whOf(C, H, o + 1), whOf(C, H, o + n), whOf(C, H, o + n + 1), fx - i, fz - j, quadFlip(H, C, o, n));
}

let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const send = m => { lastMsg = null; self.onmessage({ data: m }); return lastMsg; };
// 런타임처럼 입체 구조물 모듈(public/structs)을 붙인다: 지하차도 진입로 안의 평면 띠는 모듈이 빼고 따로 그린다
const sbuf = ab(path.join(ROOT, 'public/data/road-structures.bin'));
send({ type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: sbuf, sm: pathToFileURL(path.join(ROOT, 'public/structs/road-structs.js')).href });
for (let i = 0; i < 100 && lastMsg?.type !== 'ready'; i++) await new Promise(r => setTimeout(r, 20));

function build(tx, tz) {
  const f = path.join(CH, `c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) return null;
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2), ndx = tx & 1 ? 1 : -1, ndz = tz & 1 ? 1 : -1;
  const lt = (a, b) => { const p = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(p) ? ab(p) : null; };
  const nbBufs = [];
  if (LOD == 'near') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const p = path.join(CH, `c_${tx + a}_${tz + b}.bin`); if (fs.existsSync(p)) nbBufs.push(ab(p)); }
  const res = send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: LOD, buffer: ab(f), demBuf: lt(0, 0), extraDemBufs: [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => lt(a, b)).filter(Boolean), nbBufs });
  return res?.type == 'built' ? res : null;
}


let list = [];
if (arg('near')) {
  const [la, lo, r = 600] = arg('near').split(',').map(Number), [x, z] = toXZ(la, lo);
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) list.push([tx, tz]);
} else if (has('all') || arg('check')) list = Object.keys(manifest.chunks).map(k => k.split(',').map(Number));
if (!list.length) { console.log('usage: --near=lat,lon,r | --all'); process.exit(2); }
let tot = 0, steep = 0, kinks = 0, done = 0; const worst = [], t0 = Date.now();
for (const [tx, tz] of list) {
  const r = build(tx, tz); if (!r?.roadSegs) continue; done++;
  if (done % 100 == 0) process.stderr.write(`\r${done}/${list.length}`);
  for (const s of r.roadSegs) {
    if (!s.ys || s.c > 4) continue;
    const P = s.pts, Y = s.ys, d = [0];
    for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (let i = 0; i < P.length; i++) {
      let b = i; while (b < P.length - 1 && d[b] - d[i] < 9) b++;
      if (d[b] - d[i] < 8) continue;
      tot++;
      const g1 = (Y[b] - Y[i]) / (d[b] - d[i]);
      if (Math.abs(g1) > .1) { steep++; worst.push([+Math.abs(g1).toFixed(3), toLL(...P[i]), s.c]); }
      let c = b; while (c < P.length - 1 && d[c] - d[b] < 9) c++;
      if (d[c] - d[b] >= 8 && Math.abs((Y[c] - Y[b]) / (d[c] - d[b]) - g1) > .06) kinks++;
    }
  }
}
worst.sort((a, b) => b[0] - a[0]);
const km = tot * 3 / 1000, sum = { chunks: done, deckKm: +km.toFixed(1), steepOver10pct: steep, perKm: +(steep / (km || 1)).toFixed(1), kinksOver6pct: kinks, sec: Math.round((Date.now() - t0) / 1000) };
console.log(JSON.stringify(sum));
const seen = []; for (const w of worst) { if (seen.length >= +(arg('top') ?? 10)) break; if (!seen.some(s => Math.abs(s[1][0] - w[1][0]) + Math.abs(s[1][1] - w[1][1]) < .0005)) seen.push(w); }
for (const w of seen) console.log(JSON.stringify(w));
if (arg('check') != null && sum.perKm > +arg('check')) { console.error(`steep deck samples ${sum.perKm} per km > ${arg('check')}`); process.exit(1); }
