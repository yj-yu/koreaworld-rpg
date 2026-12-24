#!/usr/bin/env node
/**
 * hlod-add-tall.mjs, 원거리 HLOD(hlod.bin)에 높이 문턱 이상 건물을 덧붙이는 후처리
 *
 * 왜: build-seoul-25gu.mjs는 청크마다 h≥16m, bbox≥110㎡ 중 상위 8동만 HLOD 블록으로 굽는다. 고층이 몰린 청크(잠실 아파트 단지 등)는
 *     Mid(약 1.9km) → HLOD 전환에서 수십 동이 8동으로 줄어 스카이라인이 듬성해졌다(C29 조사). C30 측정에서 40m 문턱안 채택
 *     (블록 13,291 → 21,745, initialBootBytes +202,896B, DC 불변, 인스턴스 1회 그리기).
 *
 * 하는 일: 기존 블록,순서는 그대로 두고, h ≥ MIN_H, bbox ≥ 110㎡ 인 청크 건물 중 기존 블록과 같은 건물(중심 0.6m, 높이 0.15m 안)이
 *   아닌 것을 빌드와 같은 규칙으로 뒤에 붙인다: 중심 = 꼭짓점 평균, 크기 = minAreaRect w*d를 4~120m로 자름, yaw = 그 회전, 용도 = k.
 *   맞춤형 건물은 manifest.hlod.centres에 저장한 상부 중심에도 같은 높이의 원경이 있는지 확인한다.
 *   새 블록 순서 = 청크 파일 이름 정렬 → 청크 안 건물 순서(결정적). 색은 임시 회색(128), 아래 순서대로 recolor-hlod.mjs가 칠한다.
 *   manifest.json이 같은 폴더에 있으면 hlod.blocks, hlod.bytes, stats.hlodBlocks, stats.hlodBytes,
 *   stats.initialBootBytes(= initial3x3Bytes + initialTerrainBytes + hlod 원시, audit-conflicts.mjs와 같은 식)를 고친다.
 *
 * ⚠ 실행 순서(반드시): node scripts/hlod-add-tall.mjs → node scripts/recolor-hlod.mjs
 *   recolor-hlod는 위치로 건물을 찾아 워커 외벽색(+ C29 HLOD_DIM)을 굽기 때문에, 블록을 더한 뒤에 돌려야 새 블록도 칠해진다.
 *   build-seoul-25gu.mjs는 hlod.bin을 쓴 뒤 이 순서로 두 스크립트를 부른다.
 *
 * 재실행: 이미 덧붙인 hlod.bin에 다시 돌리면 더할 건물이 없어 hlod.bin,manifest가 바이트 단위로 그대로다(그 뒤 recolor-hlod도 동일 출력).
 *
 * 사용: node scripts/hlod-add-tall.mjs                 → public/chunks/hlod.bin(+manifest.json) 고쳐 씀
 *       node scripts/hlod-add-tall.mjs --check         → 쓰지 않고 통계만
 *       node scripts/hlod-add-tall.mjs --dir <청크 폴더> → 그 폴더의 c_*.bin, hlod.bin, manifest.json
 *       node scripts/hlod-add-tall.mjs --min-h 40      → 높이 문턱(m, 기본 40)
 */
import { fitLots } from '../src/station-spans.js';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeHLOD, encodeHLOD } from '../src/chunk-format.js';
import { proxyShape } from './lib/skyline-lots.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const CD = path.resolve(opt('--dir', path.join(ROOT, 'public/chunks')));
const MIN_H = Number(opt('--min-h', 40));
const CHECK = args.includes('--check');
const MIN_BBOX = 110, SAME_R = 0.6, SAME_DH = 0.15; // bbox 문턱은 빌드 HLOD 선택과 같음

const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const hlodFile = path.join(CD, 'hlod.bin');
const base = decodeHLOD(ab(hlodFile));

// 기존 블록 10m 격자, 같은 건물 판정
const grid = new Map(), gk = (x, z) => Math.floor(x / 10) + ',' + Math.floor(z / 10);
for (const b of base) { const k = gk(b.cx, b.cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
const inBase = (cx, cz, h) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    for (const b of grid.get(gk(cx + i * 10, cz + j * 10)) || []) if (Math.hypot(b.cx - cx, b.cz - cz) < SAME_R && Math.abs(b.h - h) < SAME_DH) return true;
  }
  return false;
};

const mf = path.join(CD, 'manifest.json');
const raw = fs.existsSync(mf) ? fs.readFileSync(mf, 'utf8') : null;
const m = raw && JSON.parse(raw);
const add = [];
for (const f of fs.readdirSync(CD).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const { tx, tz, buildings } = decodeChunk(ab(path.join(CD, f)));
  // Do not restore the survey box over a landmark's own distant shape.
  fitLots(buildings, m?.roofParts?.[tx + ',' + tz]);
  for (const [index, o] of buildings.entries()) {
    if (o.h < MIN_H) continue;
    const P = o.pts, n = P.length >> 1;
    if (n < 3) continue;
    let cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1];
      cx += x; cz += z;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    cx /= n; cz /= n;
    if ((x1 - x0) * (z1 - z0) < MIN_BBOX || inBase(cx, cz, o.h)) continue;
    const fitted = m?.hlod?.centres?.[tx + ',' + tz + '#' + index];
    if (fitted && inBase(...fitted, o.h)) continue;
    add.push({ cx, cz, ...proxyShape(P), h: o.h, r: 128, g: 128, b: 128, kind: o.k });
  }
}

const out = Buffer.from(encodeHLOD(base.concat(add)));
const total = base.length + add.length;
console.log(`[hlod-add-tall] 문턱 h≥${MIN_H}m, 기존 ${base.length}, 추가 ${add.length}, 합 ${total}, 원시 ${fs.statSync(hlodFile).size} → ${out.length}`);
if (CHECK) { console.log('  --check: 쓰지 않음'); process.exit(0); }
if (add.length) fs.writeFileSync(hlodFile, out);

if (m) {
  m.hlod = { ...(m.hlod || { file: 'chunks/hlod.bin' }), blocks: total, bytes: out.length };
  if (m.stats) {
    m.stats.hlodBlocks = total; m.stats.hlodBytes = out.length;
    if (m.stats.initial3x3Bytes != null) m.stats.initialBootBytes = m.stats.initial3x3Bytes + (m.stats.initialTerrainBytes || 0) + out.length;
  }
  const next = JSON.stringify(m);
  if (next !== raw) { fs.writeFileSync(mf, next); console.log(`  manifest: hlod ${total}블록, ${out.length}B, initialBootBytes ${m.stats?.initialBootBytes}`); }
}
console.log('  → 다음: node scripts/recolor-hlod.mjs' + (args.includes('--dir') ? ` --dir ${CD}` : '') + ' (새 블록 색 굽기)');
