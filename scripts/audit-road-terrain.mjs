#!/usr/bin/env node
// 도로와 지형 겹침 감사: 실제 chunk-worker.js로 청크 도로 메시를 만들고, 런타임 지형 메시와 같은 삼각 분할로
// 도로 윗면 아래에 지형이 솟아 보이는 곳(지형 뚫림)을 찾는다. 결과는 5 m 칸으로 묶어 위경도와 함께 낸다.
//   node scripts/audit-road-terrain.mjs --near=37.6173,127.0753,600 [--lod=near|mid] [--eps=0.02] [--json=out.json]
//   node scripts/audit-road-terrain.mjs --chunks=17,-12;18,-12
//   node scripts/audit-road-terrain.mjs --all [--limit=N] [--check=MAX]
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

// 도로 윗면 삼각형 안의 점들(꼭짓점 근처, 변 중점, 무게중심)에서 지형이 도로보다 EPS 이상 높으면 뚫림
const KIND = d => d >= 10 ? 'carriageway' : d == 1 ? 'sidewalk' : d == 2 ? 'marking' : d == 0 ? 'minor' : 'other';
const BARY = [[1 / 3, 1 / 3], [.5, .5], [0, .5], [.5, 0], [.8, .1], [.1, .8], [.1, .1]];
function auditChunk(tx, tz, cells) {
  const res = build(tx, tz);
  if (!res?.road) return null;
  const { pos, norm, detail, idx } = res.road;
  let tris = 0, bad = 0;
  // 고가 상판(ys 있는 길) 위 점은 'deck'으로 따로 센다
  const decks = (res.roadSegs || []).filter(s => s.ys);
  const onDeck = (x, z) => decks.some(s => { for (let i = 1; i < s.pts.length; i++) { const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < s.w / 2 + .6) return true; } return false; });
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (a == b || b == c) continue;
    const ny = norm[a * 3 + 1];
    if (ny < .8) continue;
    const det = detail ? detail[a] : 0;
    if (det < 0) continue; // 연석 옆면, 교량 측벽 같은 세로 면
    tris++;
    let worst = 0, wx = 0, wz = 0;
    for (const [u, v] of BARY) {
      const w = 1 - u - v, x = pos[a * 3] * w + pos[b * 3] * u + pos[c * 3] * v, y = pos[a * 3 + 1] * w + pos[b * 3 + 1] * u + pos[c * 3 + 1] * v, z = pos[a * 3 + 2] * w + pos[b * 3 + 2] * u + pos[c * 3 + 2] * v;
      const g = terrainY(x, z);
      if (g == null) continue;
      const d = g - y;
      if (d > worst) worst = d, wx = x, wz = z;
    }
    if (worst > EPS) {
      bad++;
      const k = Math.round(wx / 5) + ',' + Math.round(wz / 5), e = cells.get(k) || { x: wx, z: wz, n: 0, max: 0, kinds: {} };
      e.n++; if (worst > e.max) Object.assign(e, { max: worst, x: wx, z: wz });
      const kd = onDeck(wx, wz) ? 'deck' : KIND(det);
      e.kinds[kd] = (e.kinds[kd] || 0) + 1;
      cells.set(k, e);
    }
  }
  return { tris, bad };
}

let list = [];
if (arg('near')) {
  const [la, lo, r = 600] = arg('near').split(',').map(Number), [x, z] = toXZ(la, lo);
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) list.push([tx, tz]);
} else if (arg('chunks')) list = arg('chunks').split(';').map(s => s.split(',').map(Number));
else if (has('all') || arg('check')) list = Object.keys(manifest.chunks).map(k => k.split(',').map(Number));
if (arg('limit')) list = list.slice(0, +arg('limit'));
if (!list.length) { console.log('usage: --near=lat,lon,r | --chunks=tx,tz;... | --all'); process.exit(2); }

const cells = new Map(), t0 = Date.now();
let tris = 0, bad = 0, done = 0;
for (const [tx, tz] of list) {
  const r = auditChunk(tx, tz, cells);
  if (r) tris += r.tris, bad += r.bad, done++;
  if (done % 100 == 0 && done) process.stderr.write(`\r${done}/${list.length} chunks, ${cells.size} spots`);
}
const spots = [...cells.values()].sort((a, b) => b.max * b.n - a.max * a.n).map(e => ({ ll: toLL(e.x, e.z), x: Math.round(e.x), z: Math.round(e.z), maxM: +e.max.toFixed(2), tris: e.n, kinds: e.kinds }));
const byKind = {};
for (const s of spots) if (s.maxM > .1) { const k = Object.entries(s.kinds).sort((a, b) => b[1] - a[1])[0][0]; byKind[k] = (byKind[k] || 0) + 1; }
const sum = { byKind, lod: LOD, eps: EPS, chunks: done, roadTris: tris, pokeTris: bad, spots5m: spots.length, over10cm: spots.filter(s => s.maxM > .1).length, over30cm: spots.filter(s => s.maxM > .3).length, sec: Math.round((Date.now() - t0) / 1000) };
console.log(JSON.stringify(sum));
for (const s of spots.slice(0, +(arg('top') ?? 15))) console.log(JSON.stringify(s));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ sum, spots }));
if (arg('check') != null && sum.over10cm > +arg('check')) { console.error(`road terrain poke spots over 10 cm: ${sum.over10cm} > ${arg('check')}`); process.exit(1); }
