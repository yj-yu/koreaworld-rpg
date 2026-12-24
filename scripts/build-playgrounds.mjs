#!/usr/bin/env node
/**
 * build-playgrounds.mjs, 학교 운동장(골대 2,조회대,철봉) 자리를 빌드 단계에서 계산해 manifest.playgrounds에 싣는다.
 *   런타임(civic-props.js)은 이 표만 읽어 배치(길,건물 free 검사,지면 높이,충돌체는 런타임 그대로), 채우기,주축 계산 JS를 번들에서 뺌(totalJS −258B).
 *
 * estimated: true, 절차적 추정. 골대,조회대,철봉 위치 데이터 없음. 운동장 = 지형 피복 4(초,중,고 마사토, fix-dem-roads 2a-school),
 *   학교 = 청크 건물 용도 k=4. 결과는 '이런 자리에 있을 법함'이지 실측이 아니다.
 * When data/osm-school-fields.json (OSM school sports fields, ODbL) exists, it supplies the field centre, axis and size,
 *   drops yards that are not at a school, and adds missed school fields. Goal and platform placement stays estimated. See ① ② ③ under the B85 comment below.
 *
 * 규칙([B71e] 전역 한 번, B71d의 청크마다 3×3 계산을 대체, 리뷰 Q24):
 *   청크 파일 순서 → 그 청크 학교 동(k=4, 꼭짓점 3+) 기록 순서로, 동 bbox 중심을 10m로 반올림한 점 ±60m 13×13 격자 씨앗(169 → 0 순)에서
 *   피복 4 칸을 4방향 채우기(전역 방문 집합, 한 운동장은 한 번, 먼저 닿은 학교가 '학교 쪽'과 소유 청크를 정함)
 *   → 12칸 이상 → 칸 분포 2차 모멘트로 주축 각 t, 반길이 L = √(3λ₁), 반폭 − 3 = H = √(3λ₂) − 3 (균일 직사각형 분산 = 반길이²/3)
 *   → 런타임 배치 자리가 이 운동장 칸 안일 때까지 L(골대 기둥) → H(조회대 모서리,게양대 끝,반대쪽 철봉 두 기둥) 순으로 0.5m씩 줄임
 *   → L > 19,H > 7이면 소유 청크 키에 [중심 x, 중심 z, t, L, g] (g = ±H, 학교 동 중심이 주축의 + 쪽이면 +). 수치 반올림: 좌표,길이 0.01m, 각 1e-5 rad.
 *   피복 읽기 = 런타임 streamer.coverAt과 같은 식(10m 타일 반올림 색인, 타일 밖은 개요 격자).
 *
 * 출력: manifest.playgrounds = { "tx,tz": [[x, z, t, L, g(, n)], ...] }([B73,B74] 6번째 n = 생략 비트: 1 조회대, 2 스탠드, 지반 범위 > 0.6m, 스탠드는 피복 칸 밖도)(운동장 있는 청크만, 키 정렬), manifest.playgroundsMeta = 출처,추정,규칙,개수,입력 지문.
 *   결정적: 같은 입력(청크,지형 타일,개요) → 같은 바이트(시각 없음, 키 정렬, 고정 반올림). 다시 실행해도 같은 결과.
 *   입력 지문 = 청크 파일별 SHA + 개요 SHA + 읽은 타일별 SHA(없으면 'missing'), 키 정렬.
 *
 * 사용: node scripts/build-playgrounds.mjs [--dir <청크 폴더>] [--check]
 *   --dir: 그 폴더의 c_*.bin,manifest.json, 지형은 manifest.terrain 경로를 그 폴더의 부모(public 역할) 기준으로 읽음(build-seoul-25gu SEOUL_CHUNKS_OUT용)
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
// A sum over every input: like one hash, it changes with any input, but the changes of two branches add up (scripts/lib/json-merge.mjs).
let sum = 0n;
const fp = { update(line) { sum += BigInt('0x' + crypto.createHash('sha256').update(line).digest('hex')); } };

// ── 피복(런타임 coverAt과 같은 식)
// 리뷰 P2: 지문에 경로 문자열만이 아니라 개요와 읽은 타일의 내용(없는 타일은 'missing')도 넣음 → 피복만 바뀌어도 --check가 잡음
const sha = b => crypto.createHash('sha256').update(new Uint8Array(b)).digest('hex'), OVB = buf(path.join(PUB, man.terrain.overview));
const OV = decodeTerrainOverview(OVB), TL = new Map();
const tile = (x, z) => {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!TL.has(k)) { const f = path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.existsSync(f) ? buf(f) : null; TL.set(k, b && decodeTerrainTile(b));  }
  return TL.get(k);
};
const coverAt = (x, z) => {
  const t = tile(x, z);
  if (t) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
};

// ── 청크별 학교 동(기록 순서, 동 bbox = Float32 꼭짓점 min/max, 워커 충돌체 x0..z1과 같은 값)
const files = Object.values(man.chunks).map(c => c.file).sort(), SCH = new Map();
for (const f of files) {
  const b = fs.readFileSync(path.join(DIR, f)), c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), L = [];
  // Fingerprint only the chunk layers this script reads: building kind + footprint, road width + polyline.
  //   Signs, props and other layers can be rewritten (sign upgrades, audit-conflicts --fix) without changing playgrounds,
  //   so whole-file bytes made --check fail with identical output.
  const ch = crypto.createHash('sha256');
  for (const { k, pts } of c.buildings) { ch.update('b' + k + ':'); ch.update(new Uint8Array(Float32Array.from(pts).buffer)); }
  for (const { w, pts } of c.roads) { ch.update('r' + w + ':'); ch.update(new Uint8Array(Float32Array.from(pts).buffer)); }
  fp.update(f + ':' + ch.digest('hex') + '\n');
  for (const { k, pts } of c.buildings) if (k === 4 && pts.length >= 6) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    L.push({ x0, z0, x1, z1 });
  }
  if (L.length) SCH.set(c.tx + ',' + c.tz, L);
}

// ── 지반 높이 = 런타임 streamer.heightAt과 같은 식(타일 삼각 보간, 타일 밖,없으면 개요), 조회대 경사 범위 = 런타임 civic-props와 같은 자리
//   (반올림한 행 값으로 rect4 9표본: 중심 (0, g), 반 3 × 1.5) 최고 − 최저. > 0.6m면 행 6번째 = 1 → 런타임이 조회대만 생략(골대,게양대,깃발,철봉 유지)
//   (B73 조회대는 윗면 = 최고 지반 + 1.2라 경사 큰 자리에서 3.9m 상자가 됨, 실제라면 계단,옹벽 자리)
// 스탠드도 같은 식: 중심 (−10, g) 반 5 × 1.2, 범위 > 0.3m([B76b], 0.6m에서) 또는 피복 칸 밖이면 6번째 비트 2
const tri = (H, nx, nz, x0, z0, cell, x, z) => {
  let fx = (x - x0) / cell, fz = (z - z0) / cell;
  fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
};
const hAt = (x, z) => {
  const T = tile(x, z);
  return T && x >= T.x0 && z >= T.z0 && x <= T.x0 + (T.n - 1.0001) * T.cell && z <= T.z0 + (T.n - 1.0001) * T.cell ? tri(T.heights, T.n, T.n, T.x0, T.z0, T.cell, x, z) : tri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
};
// 일반화: 행의 (p, g) 중심,반 a × b 사각 rect4 9표본 지반 범위, 조회대 (0, g, 3, 1.5), 스탠드 (−10, g, 5, 1.2)
const rangeAt = ([mx, mz, t, , g], p, a, b) => {
  const ux = Math.cos(t), uz = Math.sin(t), cx = mx + p * ux - g * uz, cz = mz + p * uz + g * ux;
  const Q = [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([s, q]) => hAt(cx + s * a * ux - q * b * uz, cz + s * a * uz + q * b * ux));
  return Math.max(...Q) - Math.min(...Q);
};

// ── 전역 한 번 계산(리뷰 P2 경계 누락): 청크 파일 순서 → 그 청크 학교 동 기록 순서 → 씨앗 169 → 0, 방문 집합 V는 전역(한 운동장 = 한 번)
//   소유 청크 = 그 운동장에 처음 닿은 학교 동의 청크(학교가 있는 청크는 반드시 manifest 목록,Near 충돌 배열이 있음, 중심 청크가 빈 청크여서 빠지던 것 해소)
//   반길이: 균일 직사각형 분산 = 반길이²/3 → L = √(3λ₁), λ₁ = (a + d + r)/2 (B71d는 2λ₁로 √2배 과대, 리뷰 P2), H = √(3λ₂) − 3
//   배치 자리 검사(리뷰 P2 운동장 밖 배치): 런타임 civic-props와 같은 자리(골대 ±(L−4) 양 기둥,조회대 네 모서리,게양대 끝 7.9,철봉 12~14)가
//   이 운동장 칸(10m 격자 반올림)에 다 들어갈 때까지 L → H(철봉은 −g 쪽이라 H로 함께) 순으로 0.5m씩 줄임 → L ≤ 19 또는 H ≤ 7이면 버림. 런타임 바이트 0
const r2 = v => Math.round(v * 100) / 100, out = {}, V = new Set(), c10 = v => Math.round(v / 10) * 10;
let count = 0;
// OSM school field rectangles and education sites. Source: data/osm-school-fields.json (ODbL), written by scripts/extract-osm-school-fields.mjs.
//   Without the file, the B71e rule runs unchanged and the output is the same bytes. With it:
//   ① A cover component whose centre falls inside a school field rectangle (10 m margin) takes that field's centre, long axis t,
//      half-length a and half-width b − 3 as its starting values. The OK zone becomes the component's cells ∪ the field rectangle,
// then the same shrink and skip rules apply. If that fails, or the field was already used, the cell-based row is used instead.
//   ② A component with no school field, and with no school/university/college polygon within 40 m and no such node within 120 m,
//      is discarded. These are cover 4 next to kindergartens, academies or other education buildings, not school yards.
//   ③ A school field of at least 1,500 m² that no row hit gets a new row: zone = the field rectangle, school side = the school polygon's centre,
//      owner = the chunk containing the centre, if manifest.chunks has it. Fields are taken largest first, and a field whose rectangle contains
//      another row or an earlier field's centre is skipped, so a track and the pitch inside it give one row.
//   Positions come from real OSM data. Goal, platform and bar placement stays procedural (estimated). Runtime bytes: 0.
const osmFile = path.join(ROOT, 'data/osm-school-fields.json');
// Git may convert this JSON to CRLF in a Windows worktree.
const osmText = fs.existsSync(osmFile) ? fs.readFileSync(osmFile, 'utf8').replaceAll('\r\n', '\n') : null;
const OS = osmText === null ? null : JSON.parse(osmText);
const inF = (f, x, z, m = 0) => { const dx = x - f[0], dz = z - f[1], c = Math.cos(f[2]), sn = Math.sin(f[2]); return Math.abs(dx * c + dz * sn) <= f[3] + m && Math.abs(dz * c - dx * sn) <= f[4] + m; };
const FS = OS ? [...OS.fields].sort((p, q) => q[3] * q[4] - p[3] * p[4] || p[0] - q[0] || p[1] - q[1]) : [];
const fieldAt = (x, z, m) => FS.find(f => inF(f, x, z, m));
const eduNear = (x, z) => fieldAt(x, z, 25) || OS.edu.some(([x0, z0, x1, z1]) => x > x0 - 40 && x < x1 + 40 && z > z0 - 40 && z < z1 + 40) || OS.eduPts.some(([px, pz]) => Math.hypot(px - x, pz - z) <= 120);
const used = new Set(), osmN = { aligned: 0, added: 0, dropped: 0 };
// Buildings (all kinds) and roads, loaded lazily per chunk (3×3 around the sample point), for the plate clearance check
const BLK = new Map(), segD = (x, z, ax, az, bx2, bz2) => { const dx = bx2 - ax, dz = bz2 - az, l = dx * dx + dz * dz, u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - u * dx, z - az - u * dz); };
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) != (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const blkOf = k => {
  if (!BLK.has(k)) {
    const c = man.chunks[k], L = [];
    if (c) { const d = decodeChunk(buf(path.join(DIR, c.file))); for (const r of d.roads) L.push([0, r.w / 2 + .5, Array.from(r.pts)]); for (const b of d.buildings) L.push([1, 1, Array.from(b.pts)]); }
    for (const o of L) { const p = o[2]; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } o.push(x0 - o[1], z0 - o[1], x1 + o[1], z1 + o[1]); }
    BLK.set(k, L);
  }
  return BLK.get(k);
};
const blocked = (x, z) => {
  const ctx = Math.floor(x / man.chunkSize), ctz = Math.floor(z / man.chunkSize);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [kind, m, p, x0, z0, x1, z1] of blkOf((ctx + a) + ',' + (ctz + b))) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    if (kind) { if (pip(x, z, p)) return true; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; if (segD(x, z, p[i], p[i + 1], p[j], p[j + 1]) <= m) return true; } }
    else for (let i = 0; i + 3 < p.length; i += 2) if (segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) <= m) return true;
  }
  return false;
};
// a row from centre (cx, cz), axis t and starting L, H; Yon(x, z) = inside the OK zone; (bx, bz) = school-side reference point
const mk = (cx, cz, t, L, H, Yon, bx, bz) => {
  const ux = Math.cos(t), uz = Math.sin(t), s = (bz - cz) * ux > (bx - cx) * uz ? 1 : -1;
  const on = (p, k) => Yon(cx + p * ux - k * uz, cz + p * uz + k * ux);
  // The plate rectangle (L + 3) × (H + 3), the area school-yard.glb covers at runtime, must not hold a building or road:
  //   9×5 samples must all be clear of footprint + 1 m and road half-width + 0.5 m. If not, shrink the longer side (relative to 19 / 7) by 0.5 m
  //   and recheck the goal and platform positions. If it gets below L 19 or H 7, drop the row.
  for (;;) {
    while (L > 19 && ![4 - L, L - 4].every(p => on(p, -3.66) && on(p, 3.66))) L -= .5;
    while (H > 7 && ![[-3, -1.5], [3, -1.5], [-3, 1.5], [3, 1.5], [7.9, 0], [12 - L, -2 * H], [14 - L, -2 * H]].every(([p, k]) => on(p, s * (H + k)))) H -= .5;
    if (!(L > 19 && H > 7)) return null;
    let ok = true;
    for (let i = -4; i <= 4 && ok; i++) for (let j = -2; j <= 2 && ok; j++) { const p = i / 4 * (L + 3), k = j / 2 * (H + 3); ok = !blocked(cx + p * ux - k * uz, cz + p * uz + k * ux); }
    if (ok) break;
    if (L - 19 >= H - 7) L -= .5; else H -= .5;
  }
  // Fit the row to the flat ground, so the school-yard plate (bake-school-yard, ground range ≤ 0.3 m) can cover it with the goals, platform and stand on it.
  //   Same test as bake-school-yard: runtime heightAt on a 5 m grid over the (L + 3) × (H + 3) rectangle, edges and corners included.
  //   If the range is above 0.3 m, move one side in by 0.5 m at a time (the side nearest the sample farthest from the median); the centre may shift.
  //   Stop at L 19.5 or H 7.5 (regress guards L > 19, H > 7). If no fit is found, or the equipment positions of the fitted row leave the OK zone, keep the row as it was.
  {
    const S = [L + 3, L + 3, H + 3, H + 3];
    for (let n = 0; n < 200; n++) {
      const p0 = -S[1], p1 = S[0], k0 = -S[3], k1 = S[2], np = Math.max(2, Math.ceil((p1 - p0) / 5)), nk = Math.max(2, Math.ceil((k1 - k0) / 5)), Hs = [];
      for (let i = 0; i <= np; i++) for (let j = 0; j <= nk; j++) { const p = p0 + (p1 - p0) * i / np, k = (k0 + (k1 - k0) * j / nk) * s; Hs.push([hAt(cx + p * ux - k * uz, cz + p * uz + k * ux), p, k * s]); }
      const hs = Hs.map(h => h[0]).sort((a, b) => a - b);
      if (hs[hs.length - 1] - hs[0] <= .3) {
        if (!n) break;
        const cp = (S[0] - S[1]) / 2, ck = (S[2] - S[3]) / 2 * s, nx = cx + cp * ux - ck * uz, nz = cz + cp * uz + ck * ux, nL = (S[0] + S[1]) / 2 - 3, nH = (S[2] + S[3]) / 2 - 3;
        const on2 = (p, k) => Yon(nx + p * ux - k * uz, nz + p * uz + k * ux);
        if ([4 - nL, nL - 4].every(p => on2(p, -3.66) && on2(p, 3.66)) && [[-3, -1.5], [3, -1.5], [-3, 1.5], [3, 1.5], [7.9, 0], [12 - nL, -2 * nH], [14 - nL, -2 * nH]].every(([p, k]) => on2(p, s * (nH + k)))) { cx = nx; cz = nz; L = nL; H = nH; }
        break;
      }
      const med = hs[hs.length >> 1], [, bp, bk] = Hs.reduce((a, b) => Math.abs(b[0] - med) > Math.abs(a[0] - med) ? b : a), d = [S[0] - bp, bp + S[1], S[2] - bk, bk + S[3]];
      const side = [0, 1, 2, 3].sort((a, b) => d[a] - d[b]).find(i => i < 2 ? S[0] + S[1] - .5 >= 45 : S[2] + S[3] - .5 >= 21);
      if (side === undefined) break;
      S[side] -= .5;
    }
  }
  const row = [r2(cx), r2(cz), Math.round(t * 1e5) / 1e5, r2(L), r2(s * H)];
  // 6th value = skip bits (omitted when 0). Bit 1: no assembly platform (B73: ground range > 0.6 m).
  //   Bit 2: no stand ([B76b] ground range > 0.3 m, or any of its four corners outside this playground's cells).
  //   At 0.3 m, top step (highest ground + 1.6) − lowest ground ≤ 1.9 m, under the 2 m rooftop-landing record.
  const skip = (rangeAt(row, 0, 3, 1.5) > .6) | (rangeAt(row, -10, 5, 1.2) > .3 || ![-15, -5].every(p => on(p, s * H - 1.2) && on(p, s * H + 1.2))) << 1;
  if (skip) row.push(skip);
  return row;
};
for (const f of files) {
  const [, tx, tz] = f.slice(0, -4).split('_').map(Number), key = tx + ',' + tz, R = [];
  for (const b of SCH.get(key) || []) for (let i = 169; i--;) {
    const C = [[Math.round((b.x0 + b.x1) / 20 + i % 13 - 6) * 10, Math.round((b.z0 + b.z1) / 20 + (i / 13 | 0) - 6) * 10]], Y = new Set();
    let mx = 0, mz = 0, a = 0, d = 0, e = 0;
    for (const [x, z] of C) if (!V.has(x + ',' + z) && coverAt(x, z) == 4) V.add(x + ',' + z), Y.add(x + ',' + z), mx += x, mz += z, a += x * x, d += z * z, e += x * z, C.push([x + 10, z], [x - 10, z], [x, z + 10], [x, z - 10]);
    const n = Y.size; if (n < 12) continue; mx /= n; mz /= n;
    a = a / n - mx * mx; d = d / n - mz * mz; e = e / n - mx * mz;
    const t = Math.atan2(2 * e, a - d) / 2, r = Math.hypot(a - d, 2 * e), bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2;
    const Yc = (x, z) => Y.has(c10(x) + ',' + c10(z)), F = OS && fieldAt(mx, mz, 10);
    if (OS && !F && !eduNear(mx, mz)) { osmN.dropped++; continue; }
    let row = F && !used.has(F) && mk(F[0], F[1], F[2], F[3], F[4] - 3, (x, z) => Yc(x, z) || inF(F, x, z), bx, bz);
    if (row) osmN.aligned++;
    else row = mk(mx, mz, t, Math.sqrt(1.5 * (a + d + r)), Math.sqrt(1.5 * (a + d - r)) - 3, Yc, bx, bz);
    if (!row) continue;
    if (OS) for (const g of FS) if (inF(g, row[0], row[1], 10)) used.add(g);
    R.push(row);
  }
  if (R.length) { out[key] = R; count += R.length; }
}
if (OS) {
  const all = Object.values(out).flat(), cs = [];
  for (const f of FS) {
    if (4 * f[3] * f[4] < 1500 || used.has(f) || all.some(r => inF(f, r[0], r[1], 25)) || cs.some(([x, z]) => inF(f, x, z, 10))) continue;
    cs.push([f[0], f[1]]);
    const key = Math.floor(f[0] / man.chunkSize) + ',' + Math.floor(f[1] / man.chunkSize), row = man.chunks[key] && mk(f[0], f[1], f[2], f[3], f[4] - 3, (x, z) => inF(f, x, z), f[5], f[6]);
    if (!row) continue;
    (out[key] ||= []).push(row); count++; osmN.added++;
  }
  fp.update('osm:' + sha(Buffer.from(osmText)) + '\n');
}
// Terrain: the height and cover of every cell count by themselves, so that the changes of two branches in one file add up too.
const cells = (name, t) => {
  const n = t ? t.cover.length : 0, seed = crypto.createHash('sha256').update(name).digest().readUInt32LE(0);
  fp.update(name + ':' + (t ? n : 'missing') + '\n');
  let part = 0;
  for (let i = 0; i < n * 2; i++) {
    let h = Math.imul(i + 1, 0x9e3779b1) ^ seed;
    h = Math.imul(h ^ h >>> 16, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
    part += (i < n ? Math.round(t.heights[i] * 10) : t.cover[i - n]) * ((h ^ h >>> 16) >>> 0); // below 2 ** 47
    if (!(i + 1 & 31) || i === n * 2 - 1) { sum += BigInt(part); part = 0; }
  }
};
cells('overview', OV);
for (const [k, t] of TL) cells('tile ' + k, t);
const playgrounds = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
const meta = { estimated: true, source: 'BLDG-B71 procedural: school (k=4) + terrain cover 4 (masato); no goal/platform position data', rule: 'B74: row[5] bit 1 = no assembly platform, bit 2 = no stand (ground range > 0.3 m or stand off the playground cells). B73 platform rule. B71e: goals x2, assembly platform, flagpoles, pull-up bar inside the playground cover cells (see scripts/build-playgrounds.mjs)', count, inputSum: BigInt.asUintN(256, sum).toString(16).padStart(64, '0') };
if (OS) Object.assign(meta, { source: meta.source + '; B85: field centre/axis/size and school-site filter from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0, data/osm-school-fields.json)', osm: osmN });

if (CHECK) {
  const same = JSON.stringify(man.playgrounds) === JSON.stringify(playgrounds) && JSON.stringify(man.playgroundsMeta) === JSON.stringify(meta);
  console.log(`[build-playgrounds] --check: 운동장 ${count}곳, ${Object.keys(playgrounds).length}청크, manifest ${same ? '일치' : '불일치'}, estimated`);
  process.exit(same ? 0 : 1);
}
man.playgrounds = playgrounds; man.playgroundsMeta = meta;
const t = MAN + '.pgtmp'; fs.writeFileSync(t, JSON.stringify(man)); fs.renameSync(t, MAN);
console.log(`[build-playgrounds] 운동장 ${count}곳, ${Object.keys(playgrounds).length}청크 → manifest.playgrounds, estimated`);
