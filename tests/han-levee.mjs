#!/usr/bin/env node
// 한강 제방 (scripts/raise-han-levee.mjs) 과 나들목 (build-road-structures type 8) 회귀 검사
//   1) 데이터 단계가 적용된 상태: --check 깨끗함 (두 번 돌려도 그대로)
//   2) 마루선 캐시 data/hangang/han-levee.json: 강변북로,올림픽대로 양방향 80 km 이상 (고가 상판 30 m 안은 둑 없음), 마루 높이는 정상 범위
//   3) 지형: 마루선 위 땅 = 마루 높이, 마루선 양옆 어딘가(60~90 m)는 3 m 이상 낮다 (둑 비탈이 실제로 있다)
//   4) 나들목: 이름 붙은 보행 통로가 15곳 이상, 통로 가운데는 땅 밑 (덮인 구간)
import { yeouidoGround } from '../scripts/lib/yeouido-ground.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fittedBank } from '../scripts/lib/approach-grade.mjs';
import { pathGround } from '../scripts/lib/han-path-ground.mjs';
import { decodeTerrainTile, terrainTileCoords } from '../src/chunk-format.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), '--check'], { encoding: 'utf8' });
assert.equal(r.status, 0, `raise-han-levee --check: ${r.stdout}${r.stderr}`);

// The crest used to restamp 866 fitted vertices, raising Cheonho by
// 10.6 m. The protected beds must still satisfy their OWN grade checks.
// Adjacent ramp feet and the opposite bank retain the levee constraints.
for (const file of ['fit-approach-lanes','grade-river-lanes','level-han-water']) {
  const fit=spawnSync(process.execPath,[path.join(ROOT,'scripts',file+'.mjs'),'--check'],{cwd:ROOT,encoding:'utf8'});
  assert.equal(fit.status,0,file+' --check '+fit.stdout+fit.stderr);
}
for (const [x,z] of [[12330,2820],[-2090,4550],[-2450,5600],[-3130,3300]])
  assert.ok(fittedBank(x,z),'lost fitted road '+[x,z]);
for (const [x,z] of [[12330,2500],[-3130,3000]])
  assert.ok(!fittedBank(x,z),'overbroad protection '+[x,z]);

// A clean levee must also preserve the independently graded Banpo south
// rotary and the three Jamsu approach sections below the expressway.
const banpo = spawnSync(process.execPath, [path.join(ROOT, 'scripts/grade-banpo.mjs'), '--check'], { encoding: 'utf8' });
assert.equal(banpo.status, 0, `grade-banpo --check: ${banpo.stdout}${banpo.stderr}`);

const { lines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee.json'), 'utf8'));
let km = 0;
for (const a of lines) {
  assert.ok(a[0] >= 4 && a[0] <= 30 && (a.length - 1) % 3 === 0 && a.length >= 7, 'crest line shape');
  for (let i = 4; i < a.length; i += 3) {
    km += Math.hypot(a[i] - a[i - 3], a[i + 1] - a[i - 2]) / 1000;
    assert.ok(a[i + 2] > 5 && a[i + 2] < 60, `crest y ${a[i + 2]}`);
  }
}
assert.ok(km > 80, `crest lines ${km.toFixed(1)} km < 80`);

const tiles = new Map();
const ht = (x, z) => {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null); }
  const t = tiles.get(k); if (!t) return NaN;
  const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
  return t.heights[j * t.n + i];
};
// The ground under the roads on the levee lies where scripts/fit-han-levee.mjs put it from the surveyed lane heights (NGII HD road map).
// Beside the roads the level ground of the cycle paths comes first (scripts/grade-han-paths.mjs).
let beds = 0, underPaths = 0; const paths = pathGround(), yeouido = yeouidoGround(ROOT); // Yeouido has its own survey
for (const [x0, z, ...h] of JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee-beds.json'), 'utf8')).rows)
  h.forEach((v, i) => { const y = ht(x0 + i * 10, z), p = paths.get(x0 + i * 10 + ',' + z); if (Number.isFinite(y) && !yeouido(x0 + i * 10, z)) { beds++; if (p !== undefined && p !== v) underPaths++; assert.ok(Math.abs(y - (p ?? v) / 10) < .06, `surveyed ground ${x0 + i * 10},${z}: ${y} m, not ${(p ?? v) / 10}`); } });
assert.ok(underPaths < beds * .08, `cycle paths change ${underPaths} of ${beds} points of the surveyed ground`);
assert.ok(beds > 40000, `surveyed ground ${beds}`);
// Noryangjin, two ramp feet next to a parallel levee: no step into the lower road.
for (const [x, z] of [[-3310, 5520], [-3010, 5450]]) {
  for (const start of [x, x + 10]) {
    const stepDm = Math.round(ht(start + 10, z) * 10) - Math.round(ht(start, z) * 10);
    assert.ok(Math.abs(stepDm) <= 6, `ramp join at ${start},${z}: ${stepDm} dm per 10 m`);
  }
}
// The eastern join crosses a tile boundary. The owner and halo tiles
// must produce the same heights whichever chunk the worker loads first.
const west = decodeTerrainTile(ab(path.join(CH, 'height_-4_5.bin')));
for (const x of [-3000, -2990]) {
  const i = (x - west.x0) / west.cell, j = (5450 - west.z0) / west.cell;
  assert.equal(west.heights[j * west.n + i], ht(x, 5450), `ramp halo at ${x},5450`);
}
let n = 0, onCrest = 0, face = 0;
for (const a of lines) for (let i = 4; i < a.length; i += 3 * 7) {
  const x = a[i], z = a[i + 1], y = a[i + 2], dx = a[i] - a[i - 3], dz = a[i + 1] - a[i - 2], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
  // grid vertex nearest to the crest line point (rounded to the 10 m grid, so within 7.1 m of the line: inside the flat crest band)
  const h = ht(Math.round(x / 10) * 10, Math.round(z / 10) * 10);
  if (!Number.isFinite(h)) continue;
  n++; if (h >= y - .35) onCrest++;
  let lo = Infinity; for (const s of [-1, 1]) for (let d = 60; d <= 90; d += 10) lo = Math.min(lo, ht(x + nx * d * s, z + nz * d * s));
  if (lo <= y - 3) face++;
}
assert.ok(n > 300, `samples ${n}`);
assert.ok(onCrest / n > .9, `ground on the crest line ${onCrest}/${n}`);
assert.ok(face / n > .6, `levee face (3 m drop within 90 m) ${face}/${n}`);

// road-structures.bin (RSTR): 나들목 통로
const buf = Buffer.from(ab(path.join(ROOT, 'public/data/road-structures.bin')));
let o = 4; const cnt = buf.readUInt32LE(o); o += 4;
const items = [];
for (let k = 0; k < cnt; k++) {
  const t = buf.readUInt8(o), np = buf.readUInt16LE(o + 2); o += 4;
  const P = []; for (let q = 0; q < np; q++, o += 10) P.push([buf.readInt32LE(o) / 10, buf.readInt32LE(o + 4) / 10, buf.readInt16LE(o + 8) / 10]);
  items.push({ t, P, nm: '' });
}
const nn = buf.readUInt16LE(o); o += 2;
for (let k = 0; k < nn; k++) { const i = buf.readUInt16LE(o), l = buf.readUInt8(o + 2); items[i].nm = buf.toString('utf8', o + 3, o + 3 + l); o += 3 + l; }
const nd = items.filter(it => it.t === 8 && /나들목/.test(it.nm));
assert.ok(nd.length >= 15, `나들목 passages ${nd.length} < 15`);
const htB = (x, z) => { // bilinear over the 10 m grid
  const x0 = Math.floor(x / 10) * 10, z0 = Math.floor(z / 10) * 10, u = (x - x0) / 10, v = (z - z0) / 10;
  return (ht(x0, z0) * (1 - u) + ht(x0 + 10, z0) * u) * (1 - v) + (ht(x0, z0 + 10) * (1 - u) + ht(x0 + 10, z0 + 10) * u) * v;
};
for (const it of nd) {
  // the passage runs under the levee: somewhere along it the ground is at least 3 m over the floor
  let cover = 0;
  for (let i = 1; i < it.P.length; i++) for (let t = 0; t <= 1; t += .05) {
    const [ax, az, ay] = it.P[i - 1], [bx, bz, by] = it.P[i];
    cover = Math.max(cover, htB(ax + (bx - ax) * t, az + (bz - az) * t) - (ay + (by - ay) * t));
  }
  assert.ok(cover > 3, `${it.nm} not under the levee (cover ${cover.toFixed(1)} m)`);
}
console.log(`[PASS] han-levee: ${lines.length} crest lines, ${km.toFixed(1)} km, on crest ${onCrest}/${n}, levee face ${face}/${n}, ${nd.length} named 나들목 passages`);
