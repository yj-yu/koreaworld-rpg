#!/usr/bin/env node
/**
 * build-playgrounds.mjs — [BLDG-B71] 학교 운동장(골대 2·조회대·철봉) 자리를 빌드 단계에서 계산해 manifest.playgrounds에 싣는다.
 *   런타임(civic-props.js)은 이 표만 읽어 배치(길·건물 free 검사·지면 높이·충돌체는 런타임 그대로) — 채우기·주축 계산 JS를 번들에서 뺌(totalJS −258B).
 *
 * estimated: true — 절차적 추정. 골대·조회대·철봉 위치 데이터 없음. 운동장 = 지형 피복 4(초·중·고 마사토, fix-dem-roads 2a-school),
 *   학교 = 청크 건물 용도 k=4. 결과는 '이런 자리에 있을 법함'이지 실측이 아니다.
 *
 * 규칙(B71 런타임 시제품과 같은 계산 — 청크마다):
 *   이웃 3×3 청크(z 바깥·x 안 순서)의 학교 동(k=4, 꼭짓점 3+)을 청크 기록 순서대로, 동 bbox 중심을 10m로 반올림한 점 ±60m 13×13 격자 씨앗(169 → 0 순)에서
 *   피복 4 칸을 4방향 채우기(청크 계산 안에서 한 번 방문한 칸은 다시 안 씀 — 먼저 닿은 학교가 그 운동장의 '학교 쪽'을 정함)
 *   → 12칸 이상·칸 평균(중심)이 이 청크 안인 운동장만(청크 경계 중복 0) → 칸 분포 2차 모멘트로 주축 각 t, 반길이 L = √(3λ₁), 반폭 − 3 = H = √(3λ₂) − 3
 *   → L > 19·H > 7일 때 [중심 x, 중심 z, t, L, g] (g = ±H, 학교 동 중심이 주축의 + 쪽이면 +). 수치 반올림: 좌표·길이 0.01m, 각 1e-5 rad.
 *   피복 읽기 = 런타임 streamer.coverAt과 같은 식(10m 타일 반올림 색인, 타일 밖은 개요 격자).
 *
 * 출력: manifest.playgrounds = { "tx,tz": [[x, z, t, L, g], ...] }(운동장 있는 청크만, 키 정렬) · manifest.playgroundsMeta = 출처·추정·규칙·개수·입력 지문.
 *   결정적: 같은 입력(청크·지형 타일·개요) → 같은 바이트(시각 없음, 키 정렬, 고정 반올림). 다시 실행해도 같은 결과.
 *
 * 사용: node scripts/build-playgrounds.mjs [--dir <청크 폴더>] [--check]
 *   --dir: 그 폴더의 c_*.bin·manifest.json, 지형은 manifest.terrain 경로를 그 폴더의 부모(public 역할) 기준으로 읽음(build-seoul-25gu SEOUL_CHUNKS_OUT용)
 *   --check: 쓰지 않고 현재 manifest와 비교, 다르면 exit 1
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { decodeChunk, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2), ai = argv.indexOf('--dir'), CHECK = argv.includes('--check');
const DIR = ai >= 0 ? path.resolve(argv[ai + 1]) : path.join(ROOT, 'public/chunks'), PUB = path.dirname(DIR);
const MAN = path.join(DIR, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const fp = crypto.createHash('sha256');

// ── 피복(런타임 coverAt과 같은 식)
const OV = decodeTerrainOverview(buf(path.join(PUB, man.terrain.overview))), TL = new Map();
const tile = (x, z) => {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!TL.has(k)) { const f = path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); TL.set(k, fs.existsSync(f) ? decodeTerrainTile(buf(f)) : null); }
  return TL.get(k);
};
const coverAt = (x, z) => {
  const t = tile(x, z);
  if (t) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
};

// ── 청크별 학교 동(기록 순서, 동 bbox = Float32 꼭짓점 min/max — 워커 충돌체 x0..z1과 같은 값)
const files = Object.values(man.chunks).map(c => c.file).sort(), SCH = new Map();
for (const f of files) {
  const b = fs.readFileSync(path.join(DIR, f)); fp.update(f + ':' + crypto.createHash('sha256').update(b).digest('hex') + '\n');
  const c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), L = [];
  for (const { k, pts } of c.buildings) if (k === 4 && pts.length >= 6) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    L.push({ x0, z0, x1, z1 });
  }
  if (L.length) SCH.set(c.tx + ',' + c.tz, L);
}
for (const k of ['overview', 'template']) fp.update(k + ':' + man.terrain[k] + '\n');

// ── 청크마다 B71 계산
const r2 = v => Math.round(v * 100) / 100, out = {};
let count = 0;
for (const f of files) {
  const [, tx, tz] = f.slice(0, -4).split('_').map(Number), blds = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) blds.push(...(SCH.get((tx + dx) + ',' + (tz + dz)) || []));
  if (!blds.length) continue;
  const V = new Set(), R = [];
  for (const b of blds) for (let i = 169; i--;) {
    const C = [[Math.round((b.x0 + b.x1) / 20 + i % 13 - 6) * 10, Math.round((b.z0 + b.z1) / 20 + (i / 13 | 0) - 6) * 10]], Y = [];
    let mx = 0, mz = 0, a = 0, d = 0, e = 0;
    for (const [x, z] of C) if (!V.has(x + ',' + z) && coverAt(x, z) == 4) V.add(x + ',' + z), Y.push([x, z]), mx += x, mz += z, a += x * x, d += z * z, e += x * z, C.push([x + 10, z], [x - 10, z], [x, z + 10], [x, z - 10]);
    const n = Y.length; if (!n) continue; mx /= n; mz /= n;
    if (n < 12 || Math.floor(mx / 500) - tx || Math.floor(mz / 500) - tz) continue;
    a = a / n - mx * mx; d = d / n - mz * mz; e = e / n - mx * mz;
    const t = Math.atan2(2 * e, a - d) / 2, ux = Math.cos(t), uz = Math.sin(t), r = Math.hypot(a - d, 2 * e), L = Math.sqrt(3 * (a + d + r)), H = Math.sqrt(3 * (a + d - r)) - 3;
    const g = ((b.z0 + b.z1) / 2 - mz) * ux > ((b.x0 + b.x1) / 2 - mx) * uz ? H : -H;
    if (L > 19 && H > 7) R.push([r2(mx), r2(mz), Math.round(t * 1e5) / 1e5, r2(L), r2(g)]);
  }
  if (R.length) { out[tx + ',' + tz] = R; count += R.length; }
}
const playgrounds = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
const meta = { estimated: true, source: 'BLDG-B71 procedural: school (k=4) + terrain cover 4 (masato); no goal/platform position data', rule: 'goals x2, assembly platform, pull-up bar at playground ends/long sides (see scripts/build-playgrounds.mjs)', count, inputSha256: fp.digest('hex') };

if (CHECK) {
  const same = JSON.stringify(man.playgrounds) === JSON.stringify(playgrounds) && JSON.stringify(man.playgroundsMeta) === JSON.stringify(meta);
  console.log(`[build-playgrounds] --check: 운동장 ${count}곳 · ${Object.keys(playgrounds).length}청크 · manifest ${same ? '일치' : '불일치'} · estimated`);
  process.exit(same ? 0 : 1);
}
man.playgrounds = playgrounds; man.playgroundsMeta = meta;
const t = MAN + '.pgtmp'; fs.writeFileSync(t, JSON.stringify(man)); fs.renameSync(t, MAN);
console.log(`[build-playgrounds] 운동장 ${count}곳 · ${Object.keys(playgrounds).length}청크 → manifest.playgrounds · estimated`);
