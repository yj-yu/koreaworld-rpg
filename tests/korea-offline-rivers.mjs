// 오프라인(지도 MVT, terrarium DEM 못 받음) 지방 강: src/korea-stream.js buildTerrain은 지도 타일이 없으면 WorldCover 물 칸(강 꼴: 1 km 안 물이
// 땅에서 200 m 넘게 떨어지지 않음)을 내륙 물(cover 3, 높이 - 1.1 m)로 그린다(shots-1211-k 3: 울산 태화강이 회색 포장 땅이었음).
// 검사(태화강 울산, 금호강 대구, 갑천 대전 상자마다): 물 칸 10 % 이상, 건물 윤곽 안 칸은 물이 아님, 다리 아닌 도로 중심선의 가장 가까운 칸은 물이 아님,
// 이웃 타일 겹치는 칸의 물,땅이 같고 땅 높이 차 < 1.5 m. 소양호(넓은 호수)는 그대로 땅.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'public/korea/lc_12_13.bin'))) { console.log('[SKIP] korea offline rivers: public/korea lc tiles not present'); process.exit(0); }
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// [이름, 위도 범위, 경도 범위, 최소 물 비율]
const SITES = [['Taehwa', 35.544, 35.552, 129.295, 129.304, 0.1], ['Geumho', 35.900, 35.910, 128.590, 128.606, 0.1], ['Gapcheon', 36.369, 36.379, 127.390, 127.405, 0.1], ['Soyang', 37.945, 37.955, 127.814, 127.826, -1]];
const out = [];
for (const [nm, la0, la1, lo0, lo1, minW] of SITES) {
  const [xa, za] = xz(la1, lo0), [xb, zb] = xz(la0, lo1), T = new Map();
  for (let tx = Math.floor(xa / 1000); tx <= Math.floor(xb / 1000); tx++) for (let tz = Math.floor(za / 1000); tz <= Math.floor(zb / 1000); tz++) T.set(tx + ',' + tz, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1));
  const at = (x, z) => { const t = T.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t.cover[Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10)]; };
  let w = 0, cells = 0, bIn = 0, bW = 0, rP = 0, rW = 0, seamC = 0, seamH = 0;
  for (let x = Math.ceil(xa / 10) * 10; x < xb; x += 10) for (let z = Math.ceil(za / 10) * 10; z < zb; z += 10) { cells++; w += at(x, z) === 3; }
  const inBox = (x, z) => x >= xa && x < xb && z >= za && z < zb;
  for (let cx = Math.floor(xa / 500); cx <= Math.floor(xb / 500); cx++) for (let cz = Math.floor(za / 500); cz <= Math.floor(zb / 500); cz++) {
    const C = cellOf(cx, cz);
    for (const B of C.b) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); }
      for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) for (let z = Math.ceil(z0 / 10) * 10; z <= z1; z += 10) if (inBox(x, z) && inPoly(x, z, B)) { bIn++; bW += at(x, z) === 3; } }
    for (const [, P, , br] of C.r) if (!br) for (let i = 0; i + 3 < P.length; i += 2) { const L = Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]); for (let s = 0; s <= L; s += 5) { const x = P[i] + (P[i + 2] - P[i]) * s / (L || 1), z = P[i + 1] + (P[i + 3] - P[i + 1]) * s / (L || 1); if (inBox(x, z)) { rP++; rW += at(x, z) === 3; } } }
  }
  // 이웃 타일 겹치는 칸(이 타일 n-3..n-1 = 동,남 이웃 2..4). 물,땅은 그려지는 공유 가장자리(n-3 = 2)에서 같아야 하고
  // (그 바깥 halo 칸은 그리지 않고 법선에만 쓰임, 건물 메움이 제 타일 칸만 보므로 다를 수 있음), 땅 높이는 세 칸 모두 비교
  for (const [k, t] of T) { const [tx, tz] = k.split(',').map(Number), n = t.n; for (const [dx, dz] of [[1, 0], [0, 1]]) { const u = T.get((tx + dx) + ',' + (tz + dz)); if (!u) continue;
    for (let m = 0; m < n; m++) for (let s = 0; s < 3; s++) { const qa = dx ? m * n + n - 3 + s : (n - 3 + s) * n + m, qb = dx ? m * n + 2 + s : (2 + s) * n + m; if ((t.cover[qa] === 3) !== (u.cover[qb] === 3)) { if (!s) seamC++; } else if (t.cover[qa] !== 3) seamH = Math.max(seamH, Math.abs(t.heights[qa] - u.heights[qb])); } } }
  const share = w / cells;
  if (minW > 0) assert.ok(share >= minW, `${nm} offline: ${(share * 100).toFixed(1)} % of cells are water (river not drawn)`);
  else assert.equal(w, 0, `${nm} offline: ${w} water cells in the wide lake`);
  assert.equal(bW, 0, `${nm} offline: ${bW} of ${bIn} cells under buildings are water`);
  assert.equal(rW, 0, `${nm} offline: ${rW} of ${rP} non-bridge road points on water`);
  assert.equal(seamC, 0, `${nm} offline: ${seamC} cells on the drawn shared tile edge disagree on water`);
  assert.ok(seamH < 1.5, `${nm} offline: tile seam height jump ${seamH.toFixed(2)} m`);
  out.push(`${nm} ${(share * 100).toFixed(1)} % water, 0 of ${bIn} building cells, 0 of ${rP} road points`);
}
console.log(`[PASS] korea offline rivers: ${out.join('; ')}; tile seams agree`);
process.exit(0);
