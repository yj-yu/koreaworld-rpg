// 오프라인(지도 MVT, terrarium DEM 못 받음) 부산 남포동,자갈치 4 x 3 km 지형 회귀(shots-1211-i 2절: 건물 뒤 땅이 사라지고 탑이 기둥처럼 뜸):
// V13 오프라인 바다 채움 뒤 높이 낮춤이 제 타일에 대체 바다가 있을 때만 돌아, 바로 안쪽 타일은 개요 높이(50~90 m) 그대로라 타일 경계에 수십 m 벼랑(구멍)이 생겼다.
// 검사: 1) 건물 윤곽 안 칸은 바다(cover 3)가 아니다, 2) 이웃 타일이 겹치는 경계 칸 높이 차 < 1.5 m, 3) 타일 안 이웃 땅 칸 높이 차 < 8 m.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'public/korea/lc_11_17.bin'))) { console.log('[SKIP] korea offline coast seams: public/korea lc tiles not present'); process.exit(0); }
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
// 1 km 타일 179..182 x 272..274 (자갈치 35.0955, 129.027은 180, 274; 남포동은 그 북쪽)
const T = new Map();
for (let tx = 179; tx <= 182; tx++) for (let tz = 272; tz <= 274; tz++) T.set(tx + ',' + tz, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1));
let sea = 0, bSea = 0, bCells = 0, seam = 0, seamAt = '', step = 0, stepAt = '';
for (const [k, t] of T) {
  const [tx, tz] = k.split(',').map(Number), n = t.n;
  for (const c of t.cover) sea += c === 3;
  // 1) 건물 윤곽 안 칸(타일 본체 칸만)
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const B of cellOf(tx * 2 + a, tz * 2 + b).b) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); }
    for (let j = Math.max(2, Math.ceil((z0 - t.z0) / 10)); j <= Math.min(n - 3, Math.floor((z1 - t.z0) / 10)); j++) for (let i = Math.max(2, Math.ceil((x0 - t.x0) / 10)); i <= Math.min(n - 3, Math.floor((x1 - t.x0) / 10)); i++)
      if (inPoly(t.x0 + i * 10, t.z0 + j * 10, B)) { bCells++; if (t.cover[j * n + i] === 3) bSea++; }
  }
  // 2) 동쪽, 남쪽 이웃과 겹치는 칸(이 타일 n-3..n-1 = 이웃 2..4, x0 = tx * 1000 - 20)
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const u = T.get((tx + dx) + ',' + (tz + dz)); if (!u) continue;
    for (let m = 0; m < n; m++) for (let s = 0; s < 3; s++) {
      const qa = dx ? m * n + n - 3 + s : (n - 3 + s) * n + m, qb = dx ? m * n + 2 + s : (2 + s) * n + m;
      if (t.cover[qa] === 3 || u.cover[qb] === 3) continue;
      const d = Math.abs(t.heights[qa] - u.heights[qb]); if (d > seam) { seam = d; seamAt = `${k} | ${tx + dx},${tz + dz}`; }
    }
  }
  // 3) 타일 안 이웃 땅 칸
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; if (t.cover[q] === 3) continue; for (const o of [i + 1 < n ? q + 1 : -1, j + 1 < n ? q + n : -1]) if (o >= 0 && t.cover[o] !== 3) { const d = Math.abs(t.heights[q] - t.heights[o]); if (d > step) { step = d; stepAt = k; } } }
}
assert.ok(sea >= 2000, `offline Nampo/Jagalchi: ${sea} sea cells (the V13 fallback sea is still drawn)`);
assert.ok(bCells > 20000, `${bCells} building cells`);
assert.equal(bSea, 0, `${bSea} of ${bCells} cells under buildings became sea`);
assert.ok(seam < 1.5, `tile seam height jump ${seam.toFixed(1)} m at ${seamAt} (a hole between tiles)`);
assert.ok(step < 8, `land height step ${step.toFixed(1)} m between neighbouring cells in tile ${stepAt}`);
console.log(`[PASS] korea offline coast seams: Nampo/Jagalchi 4 x 3 km offline, ${sea} sea cells, 0 of ${bCells} building cells sea, max tile seam ${seam.toFixed(2)} m, max land step ${step.toFixed(2)} m`);
process.exit(0);
