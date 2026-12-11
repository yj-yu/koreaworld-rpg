#!/usr/bin/env node
/**
 * build-seoul-bus-lanes.mjs, 서울시 공식 버스전용차로 선형으로 청크 도로의 중앙버스전용차로 플래그(RFLAG_BUSLANE)를 다시 매긴다.
 *
 * 입력: data/roads/seoul-bus-lanes-oa22396.bin (서울 열린데이터광장 OA-22396 "서울시 버스전용차로 위치정보" A058_L shp를
 *   EPSG:5186 에서 세계 좌표(m)로 바꾸고 1 m 양자화, 1 m DP 단순화한 varint 스트림. 항목마다 code, 점 수, 점(x, z 지그재그 델타, 항목 사이로 이어짐).
 *   code bit0 = A058_KND_C '017'(중앙버스전용차로), 나머지 비트 = A058_KND2_ (1..4). '005'(가로변)는 bit0 = 0.
 *   017 이 중앙인 근거: 방향별로 나뉜 차도에서 017 선은 진행 방향 왼쪽(중앙분리대 쪽) 가장자리, 005 선은 오른쪽(보도 쪽)에 몰린다(이 스크립트 --stats).
 * 출력: public/chunks/c_*.bin 도로 flags 바이트를 제자리에서 고친다(바이트 수 그대로, manifest 변경 없음).
 *   보조 이상(c <= 3) 차도 중 길이의 45% 이상(최소 20 m)이 중앙 버스차로 선과 나란히(cos >= .9) 차도 폭 안(반폭 + 2 m)에 있으면 켜고, 아니면 끈다.
 *   예전 이름 목록(BUS_ROADS 19개 도로명) 추정 플래그와 워커의 "넓은 주간선이면 버스차로" 추정은 이걸로 대체한다.
 * 사용: node scripts/build-seoul-bus-lanes.mjs [--dir 청크폴더] [--check] [--stats]
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RFLAG_BUSLANE, RFLAG_CURBBUS, RFLAG_EXPLICIT, RFLAG_ONEWAY, CHUNK_MAGIC, QUANT, chunkOrigin } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ai = process.argv.indexOf('--dir'), SRC = path.join(ROOT, 'data/roads/seoul-bus-lanes-oa22396.bin'), DIR = ai > 0 ? path.resolve(process.argv[ai + 1]) : path.join(ROOT, 'public/chunks');
const CHECK = process.argv.includes('--check'), STATS = process.argv.includes('--stats');
if (!fs.existsSync(SRC)) { console.log('[skip] data/roads/seoul-bus-lanes-oa22396.bin 없음'); process.exit(0); }

const b = fs.readFileSync(SRC);
let o = 0;
const vr = () => { let r = 0, s = 0, c; do { c = b[o++]; r += (c & 127) * 2 ** s; s += 7; } while (c & 128); return r; };
const zz = v => (v % 2 ? -(v + 1) / 2 : v / 2);
const items = [];
for (let lx = 0, lz = 0; o < b.length;) {
  const code = vr(), n = vr(), pts = [];
  for (let i = 0; i < n; i++) { lx += zz(vr()); lz += zz(vr()); pts.push(lx, lz); }
  items.push({ code, pts });
}
const G = 40, grid = new Map(), gk = (i, j) => i * 100003 + j;
let cenLen = 0, curbLen = 0;
for (const { code, pts } of items) for (let i = 2; i < pts.length; i += 2) {
  const s = [pts[i - 2], pts[i - 1], pts[i], pts[i + 1], code & 1], L = Math.hypot(s[2] - s[0], s[3] - s[1]);
  if (code & 1) cenLen += L; else curbLen += L;
  for (let a = Math.floor(Math.min(s[0], s[2]) / G); a <= Math.floor(Math.max(s[0], s[2]) / G); a++)
    for (let c = Math.floor(Math.min(s[1], s[3]) / G); c <= Math.floor(Math.max(s[1], s[3]) / G); c++) (grid.get(gk(a, c)) || grid.set(gk(a, c), []).get(gk(a, c))).push(s);
}
// 점(x, z), 진행 방향(ux, uz) 근처 나란한 버스차로 선: 가장 가까운 것의 [수직 거리, 부호(+ = 진행 방향 왼쪽), 중앙 여부]
const near = (x, z, ux, uz, lim, type) => {
  let best = null;
  const gi = Math.floor(x / G), gj = Math.floor(z / G);
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const s of grid.get(gk(gi + a, gj + c)) || []) {
    const dx = s[2] - s[0], dz = s[3] - s[1], L = Math.hypot(dx, dz);
    if (!L || type != null && s[4] !== type || Math.abs(dx * ux + dz * uz) / L < .9) continue;
    const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (L * L))), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t);
    if (d <= lim && (!best || d < best[0])) best = [d, (dz * (x - s[0]) - dx * (z - s[1])) * Math.sign(dx * ux + dz * uz) / L, s[4]];
  }
  return best;
};

const INST = path.join(DIR, '../data/arch-inst'), ARCH = path.join(DIR, '../data/arch-map/index.json');
const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
const files = fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort();
let on = 0, off = 0, changed = 0, files2 = 0, onLen = 0, kOn = 0, kLen = 0;
const byC = {}, side = { 0: [0, 0], 1: [0, 0] };
for (const f of files) {
  const p = path.join(DIR, f), buf = fs.readFileSync(p), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) throw new Error(f);
  const tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), bC = dv.getUint16(10, true), rC = dv.getUint16(12, true), [ox, oz] = chunkOrigin(tx, tz);
  let q = 20, dirty = false;
  for (let i = 0; i < bC; i++) q += 6 + dv.getUint16(q + 4, true) * 4;
  for (let i = 0; i < rC; i++) {
    const c = dv.getUint8(q), fo = q + 1, fl = dv.getUint8(fo), w = dv.getUint16(q + 2, true) / 10, n = dv.getUint16(q + 4, true), P = [];
    for (let j = 0; j < n; j++) P.push(ox + dv.getInt16(q + 6 + j * 4, true) / QUANT, oz + dv.getInt16(q + 8 + j * 4, true) / QUANT);
    q += 6 + n * 4;
    let want = 0;
    if (c <= 3 && w >= 6) {
      let tot = 0, hit = 0, hitK = 0;
      for (let j = 2; j < P.length; j += 2) {
        const ax = P[j - 2], az = P[j - 1], dx = P[j] - ax, dz = P[j + 1] - az, L = Math.hypot(dx, dz);
        if (!L) continue;
        const ux = dx / L, uz = dz / L, m = Math.max(1, Math.round(L / 4));
        for (let k = 0; k < m; k++) {
          const x = ax + ux * L * (k + .5) / m, z = az + uz * L * (k + .5) / m, r = near(x, z, ux, uz, w / 2 + 2, 1);
          tot += L / m;
          if (r) hit += L / m;
          if (near(x, z, ux, uz, w / 2 + 2, 0)) hitK += L / m;
          const a = STATS && fl & RFLAG_ONEWAY && near(x, z, ux, uz, w / 2 + 2);
          if (a) side[a[2]][a[1] > 0 ? 1 : 0] += L / m;
        }
      }
      want = tot > 0 && hit >= 20 && hit / tot >= .45 ? RFLAG_BUSLANE : 0;
      if (want) { byC[c] = (byC[c] || 0) + tot; onLen += tot; }
      // 가로변 버스차로(005): 중앙이 아니고 교량,명시 도로(RFLAG_EXPLICIT, CONT 비트를 씀)가 아닌 차도만
      else if (!(fl & RFLAG_EXPLICIT) && tot > 0 && hitK >= 20 && hitK / tot >= .45) { want = RFLAG_CURBBUS; kOn++; kLen += tot; }
    }
    if (want & RFLAG_BUSLANE) on++; else if (fl & RFLAG_BUSLANE) off++;
    const nf = fl & RFLAG_EXPLICIT ? (fl & ~RFLAG_BUSLANE) | want : (fl & ~(RFLAG_BUSLANE | RFLAG_CURBBUS)) | want;
    if (nf !== fl) { dv.setUint8(fo, nf); dirty = true; changed++; }
  }
  if (dirty) {
    files2++;
    if (CHECK) continue;
    fs.writeFileSync(p, buf);
    // 청크 SHA를 쓰는 arch-inst 머리(16..48)와 arch-map 색인도 같이 맞춘다(fix-road-continuity.mjs와 같은 방식, tests/data-contracts.mjs)
    const dg = createHash('sha256').update(buf).digest(), inst = path.join(INST, `${tx}_${tz}.bin`);
    if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
    if (archMap?.chunks[f]) archMap.chunks[f].chunkSha256 = dg.toString('hex');
  }
}
if (archMap && files2 && !CHECK) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n  ') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
console.log(`[bus-lanes] 공식 선형 ${items.length}개 (중앙 017 ${(cenLen / 1000).toFixed(1)} km, 가로변 005 ${(curbLen / 1000).toFixed(1)} km)`);
console.log(`[bus-lanes] 중앙버스차로 도로 ${on}개 ${(onLen / 1000).toFixed(1)} km (등급별 km ${Object.entries(byC).map(([c, l]) => c + ':' + (l / 1000).toFixed(1)).join(' ')}), 가로변 버스차로 도로 ${kOn}개 ${(kLen / 1000).toFixed(1)} km, 추정 플래그 해제 ${off}개, 바뀐 도로 ${changed}개 / 청크 ${files2}개`);
if (STATS) console.log('[stats] 방향별 차도에서 선 위치(왼쪽 km, 오른쪽 km): 가로변', side[0].map(v => (v / 1000).toFixed(1)), '중앙', side[1].map(v => (v / 1000).toFixed(1)));
if (CHECK && changed) { console.error('[bus-lanes] 청크 플래그가 공식 데이터와 다릅니다. node scripts/build-seoul-bus-lanes.mjs 를 실행하세요.'); process.exit(1); }
