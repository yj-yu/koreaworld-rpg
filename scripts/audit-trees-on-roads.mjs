#!/usr/bin/env node
// 도로 위 나무 감사: Near 워커 결과의 절차 수목(trees0/1) 줄기,수관이 차도(c0~c5, 이웃 청크 도로 포함)에 겹치는지 센다.
// 사용: node scripts/audit-trees-on-roads.mjs [--all | --step N] [--canopy k (수관 반경 = k*h, 기본 수종별)] [--max-trunk N --max-canopy N]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = path.resolve(import.meta.dirname, '..'), P = f => pathToFileURL(path.join(ROOT, f)).href;
const CD = path.join(ROOT, 'public/chunks'), man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8'));
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const { decodeTerrainOverview, ROOF_PALETTE } = await import(P('src/chunk-format.js'));
const { WORKER_TABLES } = await import(P('src/worker-tables.js'));
await import(P('scripts/lib/world-static.mjs'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
let last; globalThis.self = { location: { href: P('src/chunk-worker.js') }, postMessage: m => { last = m; } };
await import(P('src/chunk-worker.js'));
// 런타임과 같은 init 데이터 (src/worker-init-data.js), 파일 fetch를 디스크 읽기로 대체
const realFetch = globalThis.fetch;
globalThis.fetch = async u => { const f = path.join(ROOT, 'public', String(u).replace(/^\/+/, '')); return fs.existsSync(f) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) } : realFetch(u); };
const { loadWorkerData } = await import(P('src/worker-init-data.js'));
const { bldgColors, treeClear, tables } = await loadWorkerData(p => p);
globalThis.fetch = realFetch;
const { haloRoadSegs } = await import(P('src/streamer.js'));
self.onmessage({ data: { type: 'init', grid: man.grid, overview: OV, roofPalette: ROOF_PALETTE, bldgColors, treeClear, tables: tables || WORKER_TABLES, haloRoads: haloRoadSegs(man.mapRoads) } });
const demF = (tx, tz) => { const t = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); return fs.existsSync(t) ? ab(t) : null; };
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : null; };
const STEP = process.argv.includes('--all') ? 1 : arg('--step') || 7, CAN = arg('--canopy') ?? 0;
const cache = new Map();
const build = (tx, tz) => {
  const k = tx + ',' + tz;
  if (cache.has(k)) return cache.get(k);
  const f = path.join(CD, `c_${tx}_${tz}.bin`);
  let r = null;
  if (fs.existsSync(f)) {
    self.onmessage({ data: { type: 'build', id: 1, key: k, lod: 'near', buffer: ab(f), demBuf: demF(Math.floor(tx / 2), Math.floor(tz / 2)) } });
    if (last.type === 'built') r = { segs: (last.roadSegs || []).filter(w => w.c <= 5 && w.pts), trees: [last.trees0Mats, last.trees1Mats] };
  }
  cache.set(k, r);
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return r;
};
const segD = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, L = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)); return Math.hypot(x - a - dx * t, z - b - dz * t); };
const keys = Object.values(man.chunks).sort((a, b) => a.tz - b.tz || a.tx - b.tx).filter((_, i) => i % STEP === 0);
let trees = 0, trunk = 0, canopy = 0, trunkOwn = 0, canopyOwn = 0; const worst = [];
const gapOf = (segs, x, z) => { let gap = Infinity, cls = -1; for (const w of segs) for (let i = 0; i + 1 < w.pts.length; i++) { const d = segD(x, z, w.pts[i][0], w.pts[i][1], w.pts[i + 1][0], w.pts[i + 1][1]) - w.w / 2; if (d < gap) { gap = d; cls = w.c; } } return [gap, cls]; };
// 수관 반경: streamer-shaders tGeo (소나무 원뿔 밑면 0.28h, 느티,은행 구 0.38h)
for (const { tx, tz } of keys) {
  const me = build(tx, tz);
  if (!me) continue;
  const segs = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = build(tx + dx, tz + dz); if (c) segs.push(...c.segs); }
  me.trees.forEach((M, kind) => { if (M) for (let o = 0; o < M.length; o += 16) {
    const x = M[o + 12], z = M[o + 14], h = M[o + 5], cr = CAN || (kind ? 0.38 : 0.28) * h;
    trees++;
    const [gap, cls] = gapOf(segs, x, z), [own] = gapOf(me.segs, x, z);
    if (own < 0.3) trunkOwn++; else if (own < cr) canopyOwn++;
    if (gap < 0.3) { trunk++; if (worst.length < 400) worst.push({ tx, tz, x: +x.toFixed(1), z: +z.toFixed(1), h: +h.toFixed(1), gap: +gap.toFixed(2), c: cls }); }
    else if (gap < cr) canopy++;
  } });
}
const MT = arg('--max-trunk'), MC = arg('--max-canopy');
console.log(JSON.stringify({ chunks: keys.length, trees, trunkOnRoad: trunk, canopyOverRoad: canopy, trunkOwnChunk: trunkOwn, canopyOwnChunk: canopyOwn, worst }, null, 1));
if ((MT != null && trunk > MT) || (MC != null && canopy > MC)) { console.error(`[FAIL] trees on roads: trunk ${trunk} > ${MT} or canopy ${canopy} > ${MC}`); process.exit(1); }
