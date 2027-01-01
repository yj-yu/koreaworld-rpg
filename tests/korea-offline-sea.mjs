// 오프라인(지도 MVT, terrarium DEM 못 받음) 지방 지형의 바다: src/korea-stream.js buildTerrain은 DEM이 없으면 2 km 개요 평균 높이를 쓰는데,
// 부산 자갈치는 그 값이 50~90 m라 WorldCover 물을 바다로 바꾸는 h < 4 조건이 막혀 항구 전체가 포장 땅으로 그려졌다(shots-1211-f 2절).
// 고친 뒤: DEM 없는 칸은 4 km 안에 개요 바다 칸이 있으면 WorldCover 물이 바다(0 m)가 되고, 그 둘레 땅은 800 m에 걸쳐 2 m로 내려온다.
// 검사: 자갈치 타일 바다 칸, 물가 높이 계단, 이웃 타일 경계 높이 차, 그 앞 항구 배(public/data/port-boats.bin) 선체 9점, 내륙 소양호(바다 4 km 밖)는 그대로 땅.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';

const ROOT = process.cwd(), O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const lcF = path.join(ROOT, 'public/korea/lc_11_17.bin');
if (!fs.existsSync(lcF)) { console.log('[SKIP] korea offline sea: public/korea lc tiles not present'); process.exit(0); }
// 저장소 파일만, 온라인 요청은 모두 404(오프라인)
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const tile = async (tx, tz) => decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1);
const at = (t, x, z) => t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];

// 1) 자갈치 타일(35.0955, 129.027)
const [jx, jz] = xz(35.0955, 129.027), JX = Math.floor(jx / 1000), JZ = Math.floor(jz / 1000), J = await tile(JX, JZ);
let sea = 0, maxStep = 0;
for (let j = 1; j < J.n - 1; j++) for (let i = 1; i < J.n - 1; i++) { const q = j * J.n + i; if (J.cover[q] !== 3) continue; sea++; for (const o of [1, -1, J.n, -J.n]) if (J.cover[q + o] !== 3) maxStep = Math.max(maxStep, J.heights[q + o] - J.heights[q]); }
assert.ok(sea >= 2000, `Jagalchi offline: ${sea} sea cells (online draws about 2,600; before the fix 0)`);
assert.ok(maxStep < 8, `Jagalchi offline: ${maxStep.toFixed(1)} m height step from sea to land (online about 7 m; before easing 55 m)`);
// 2) 동쪽 이웃 타일과 겹치는 경계 열 높이 차
const E = await tile(JX + 1, JZ); let seam = 0;
for (let j = 0; j < J.n; j++) for (let k = 0; k < 3; k++) seam = Math.max(seam, Math.abs(J.heights[j * J.n + J.n - 3 + k] - E.heights[j * E.n + 2 + k]));
assert.ok(seam < 1.5, `Jagalchi offline seam with the east tile: ${seam.toFixed(2)} m`);
// 3) 자갈치 앞 배: 런타임 port-boats.js와 같은 선체 9점이 모두 바다
const B = fs.readFileSync('public/data/port-boats.bin'), SIZE = [[5.75, 1.8], [23, 5.5]]; let boats = 0, onSea = 0;
for (let i = 0, N = B.readUInt32LE(8); i < N; i++) {
  const o = 12 + i * 10, x = B.readInt32LE(o) / 10, z = B.readInt32LE(o + 4) / 10; if (Math.floor(x / 1000) !== JX || Math.floor(z / 1000) !== JZ) continue;
  const y = B[o + 8] * Math.PI / 128, [hl, hw] = SIZE[B[o + 9]], fx = Math.sin(y), fz = Math.cos(y); let all = true;
  for (const a of [0, hl, -hl]) for (const s of [0, hw, -hw]) if (at(J, x + fx * a + fz * s, z + fz * a - fx * s) !== 3) all = false;
  boats++; onSea += all;
}
assert.ok(boats >= 10 && onSea >= boats * 0.75, `Jagalchi offline: ${onSea} of ${boats} port boats fully on drawn sea`);
// 4) 내륙 소양호(37.95, 127.82): WorldCover 물이지만 개요 바다 칸이 4 km 밖이라 바다로 바뀌지 않는다
const [sx, sz] = xz(37.95, 127.82), S = await tile(Math.floor(sx / 1000), Math.floor(sz / 1000)); let sSea = 0; for (const c of S.cover) sSea += c === 3;
assert.equal(sSea, 0, `Soyang lake offline: ${sSea} sea cells`);
console.log(`[PASS] korea offline sea: Jagalchi ${sea} sea cells, shore step ${maxStep.toFixed(1)} m, east seam ${seam.toFixed(2)} m, ${onSea} of ${boats} port boats on drawn sea; inland Soyang lake 0 sea cells`);
process.exit(0);
