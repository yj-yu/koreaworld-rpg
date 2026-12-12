#!/usr/bin/env node
// 차로를 막는 방호벽 감사: 실제 chunk-worker.js로 가까운 청크를 만들고, 만들어진 도로 메시의 난간 정점이
// 다른 지상 차도(c<=4) 차로 안에 낮게(땅에서 BLOCK m + 난간 높이 안) 서 있는 곳을 찾는다. 차가 그 벽에 막힌다
// (반포대교 남단, 한남대교 남단 진입로 2026-12-12 제보). 결과는 5 m 칸으로 묶어 위경도와 함께 낸다.
//   node scripts/audit-road-barriers.mjs --near=lat,lon,r | --chunks=tx,tz;... | --all [--json=f] [--top=N] [--check=MAX]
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


const BLOCK = 3; // 상판이 땅 차도보다 이만큼 낮으면 난간이 차로를 막는 벽이 된다 (워커는 3.2 m 안에서 난간을 연다)
const sd = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
// 난간 정점 찾기: 워커 rail()은 TB[7] 색에 면 방향 음영(.72 + .16 ny + .1 |nx|)을 곱해 넣는다. 음영은 세 채널에 같은 배수라 색 비율로 가려낸다
const RC = WORKER_TABLES[7], RG = RC[0] / RC[1], GB = RC[1] / RC[2];
function auditChunk(tx, tz, cells) {
  const res = build(tx, tz);
  if (!res?.roadSegs || !res.road) return null;
  const ground = res.roadSegs.filter(s => !s.ys && !s.bridge && s.c <= 4), { pos, col } = res.road;
  let n = 0;
  for (let v = 0; v < pos.length; v += 3) {
    const r = col[v], g = col[v + 1], b = col[v + 2];
    if (!(g > .05 && b > .05 && Math.abs(r / g - RG) < .002 && Math.abs(g / b - GB) < .003)) continue;
    const x = pos[v], y = pos[v + 1], z = pos[v + 2], gy = terrainY(x, z);
    // 난간 윗면 정점만(땅에서 .5 m 넘게): 같은 색을 쓰는 연석(높이 .13 ~ .37 m)과 회전교차로 섬은 뺀다
    if (gy == null || y - gy > BLOCK + .98 || y - gy < .5) continue;
    const hit = ground.find(q => { for (let k = 1; k < q.pts.length; k++) if (sd(x, z, ...q.pts[k - 1], ...q.pts[k]) < q.w / 2 - .6) return true; return false; });
    if (!hit) continue;
    n++;
    const key = Math.round(x / 5) + ',' + Math.round(z / 5), e = cells.get(key) || { x, z, n: 0, h: y - gy, c: -1, gc: hit.c };
    e.n++; cells.set(key, e);
  }
  return { n };
}
let list = [];
if (arg('near')) {
  const [la, lo, r = 600] = arg('near').split(',').map(Number), [x, z] = toXZ(la, lo);
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) list.push([tx, tz]);
} else if (arg('chunks')) list = arg('chunks').split(';').map(s => s.split(',').map(Number));
else if (has('all') || arg('check')) list = Object.keys(manifest.chunks).map(k => k.split(',').map(Number));
if (!list.length) { console.log('usage: --near=lat,lon,r | --chunks=tx,tz;... | --all'); process.exit(2); }
const cells = new Map(), t0 = Date.now();
let n = 0, done = 0;
for (const [tx, tz] of list) { const r = auditChunk(tx, tz, cells); if (r) n += r.n, done++; if (done % 100 == 0 && done) process.stderr.write(`\r${done}/${list.length} chunks, ${cells.size} spots`); }
const spots = [...cells.values()].sort((a, b) => b.n - a.n).map(e => ({ ll: toLL(e.x, e.z), x: Math.round(e.x), z: Math.round(e.z), h: +e.h.toFixed(2), c: e.c, gc: e.gc, n: e.n }));
// 이어진 5 m 칸을 한 곳으로 (30 m 안)
const places = [];
for (const s of spots) { const p = places.find(p => Math.hypot(p.x - s.x, p.z - s.z) < 30); if (p) p.n += s.n; else places.push({ ...s }); }
const sum = { chunks: done, railSamples: n, spots5m: spots.length, places: places.length, sec: Math.round((Date.now() - t0) / 1000) };
console.log(JSON.stringify(sum));
for (const s of places.slice(0, +(arg('top') ?? 15))) console.log(JSON.stringify(s));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ sum, places }));
if (arg('check') != null && places.length > +arg('check')) { console.error(`rails blocking carriageways: ${places.length} > ${arg('check')}`); process.exit(1); }
