// 강변 공원 추정 길이 둔치 덮개 위인지 검사 (node tests/regional-river-parks-bank.mjs)
// shots-1212-w 1: 태화강 하구(35.535, 129.370) 추정 길 192조각이 모두 항만 쪽 cover 0(도시 지면) 위, 6차로 간선 옆이었음.
// 런타임 지형(src/korea-stream.js buildTerrain, 오프라인: WorldCover 칸 + 건물 + 길)을 네 강(태화강, 금호강, 영산강, 갑천) 추정 길 따라 4 m마다 읽어:
//  1. 강마다 추정 길 2 km 이상 남음(OSM 없는 곳은 추정으로 채움)
//  2. 둔치 덮개(숲 1, 잔디 2, 캠퍼스 녹지 5, 7, 모래 8, 습지 10, 농경지 11, 맨땅 12, 둔치 흙 운동장 4) 99% 이상, 도시 지면(0) 0.2% 이하, 둔치 아닌 연속 구간 24 m 이하
//  3. 태화강 하구 점 400 m 안 추정 길 없음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { points as golfPoints } from '../scripts/paint-golf-ground.mjs';

const ROOT = process.cwd();
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const kr = createKoreaStreamer({ scene: null, manifest: JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const ll = (x, z) => (O.lat - z / O.kz).toFixed(5) + ',' + (O.lon + x / O.kx).toFixed(5);
const T = new Map();
const coverAt = async (x, z) => {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz;
  if (!T.has(k)) T.set(k, decodeTerrainTile(await kr.buildTerrain(tx, tz, undefined, false), 1));
  const t = T.get(k);
  return t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)];
};
// 4: 위성 흙 등급(850c40267)이 둔치 운동장을 마사토(4)로 넣는다. 맨땅(12)과 같은 흙이라 둔치로 본다
// 32: 지도에 있는 둔치 풀밭(scripts/paint-orchards-ground.mjs, 나무 없는 잔디). 같은 칸으로 그리는 골프장은 길이 지나면 안 되므로 따로 막는다
const BANK = new Set([1, 2, 4, 5, 7, 8, 10, 11, 12, 32]), golf = golfPoints();
const d = JSON.parse(fs.readFileSync('public/props/river-parks.json', 'utf8'));
assert.deepEqual(d.rivers.map(r => r.id), ['taehwa', 'geumho', 'yeongsan', 'gapcheon']);
const res = {};
for (const r of d.rivers) {
  let n = 0, bank = 0, urban = 0, run = 0, worst = [0, ''], len = 0;
  for (const q of r.paths) {
    if (!q.e) continue;
    for (let i = 2; i + 1 < q.pts.length; i += 2) {
      const ax = q.pts[i - 2], az = q.pts[i - 1], bx = q.pts[i], bz = q.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      len += L;
      for (let s = 0; s < L; s += 4) {
        const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L, c = await coverAt(x, z);
        n++;
        if (c === 0) urban++;
        assert.ok(c !== 32 || !golf.has(Math.round(x / 10) + ',' + Math.round(z / 10)), `${r.id}: estimated path on a golf course at ${ll(x, z)}`);
        if (BANK.has(c)) { bank++; run = 0; } else { run += 4; if (run > worst[0]) worst = [run, ll(x, z)]; }
      }
    }
  }
  res[r.id] = { km: +(len / 1000).toFixed(1), bank: +(bank / n * 100).toFixed(2), urban: +(urban / n * 100).toFixed(2), run: worst[0] };
  assert.ok(len >= 2000, `${r.id}: estimated paths ${len.toFixed(0)} m`);
  assert.ok(bank >= 0.99 * n, `${r.id}: bank cover ${(bank / n * 100).toFixed(2)}%`);
  assert.ok(urban <= 0.002 * n, `${r.id}: urban ground ${(urban / n * 100).toFixed(2)}%`);
  assert.ok(worst[0] <= 24, `${r.id}: non-bank run ${worst[0]} m at ${worst[1]}`);
}
const [ex, ez] = xz(35.535, 129.37);
let dm = Infinity;
for (const r of d.rivers) for (const q of r.paths) if (q.e) for (let i = 0; i + 1 < q.pts.length; i += 2) dm = Math.min(dm, Math.hypot(q.pts[i] - ex, q.pts[i + 1] - ez));
assert.ok(dm > 400, `Taehwa estuary: nearest estimated path ${dm.toFixed(0)} m`);
console.log(`[PASS] regional-river-parks-bank estimated paths ${JSON.stringify(res)} | Taehwa estuary nearest ${dm.toFixed(0)} m`);
