#!/usr/bin/env node
// [FUN-03] 25개 자치구별 최고층 기본(청크) 건물 표 → public/data/roof-records.json
// 형식: { "강남구": [h, cx, cz], ... } (h=청크 데이터 건물 높이 m, cx/cz=풋프린트 꼭짓점 평균 월드 좌표)
// 사용: node scripts/build-roof-records.mjs  (청크 재생성 후 다시 실행)
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { setSeoulDistrictBoundaries, detectSeoulDistrict } from '../src/districts.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(root, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const dir = path.join(root, 'public/chunks');
const O = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).origin; // main.js detectDistrictName과 동일 원점
const best = {};
for (const f of fs.readdirSync(dir)) {
  if (!/^c_-?\d+_-?\d+\.bin$/.test(f)) continue;
  const ch = decodeChunk(Uint8Array.from(fs.readFileSync(path.join(dir, f))).buffer);
  for (const b of ch.buildings) {
    if (b.flags & 1) continue; // BFLAG_FILL 제외
    const n = b.pts.length >> 1;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += b.pts[i * 2]; cz += b.pts[i * 2 + 1]; }
    cx /= n; cz /= n;
    const lat = O.lat - cz / O.kz, lon = O.lon + cx / O.kx;
    const gu = detectSeoulDistrict(lat, lon)?.name;
    if (!gu) continue;
    if (!best[gu] || b.h > best[gu][0]) best[gu] = [Math.round(b.h * 10) / 10, Math.round(cx * 10) / 10, Math.round(cz * 10) / 10];
  }
}
const out = path.join(root, 'public/data/roof-records.json');
fs.writeFileSync(out, JSON.stringify(best) + '\n');
console.log(`wrote ${out}: ${Object.keys(best).length} districts`);
for (const [gu, [h]] of Object.entries(best).sort((a, b) => b[1][0] - a[1][0])) console.log(gu, h + 'm');
