#!/usr/bin/env node
/**
 * hide-carriageway-buildings.mjs, 차로 위에 서 있는 건물(좌표가 어긋난 가판대,초소,출입구 상자 등)을 숨긴다.
 *
 * 근거: 사용자 화면(2026-12-11), 가장자리 차로 위 벽돌 상자. scripts/audit-conflicts.mjs 의 중심선 관통 검사는
 *   가장자리 차로를 놓쳤다. 판정 규칙은 scripts/lib/carriageway-buildings.mjs (차로 위 비율 f, 낮은 건물 0.3, 높은 건물 0.6).
 * 하는 일 (build-station-exits, build-hangang-pools 와 같은 제자리 방식, 건물 순번,개수,청크 바이트 수 그대로)
 *   1. 대상 건물의 꼭짓점을 중심 한 점으로 모은다(워커는 넓이 0이라 그리지 않음, 감사는 숨긴 상자로 건너뜀).
 *   2. arch-inst 에서 그 건물의 인스턴스 기록을 빼고(building-archetypes.json instanceData 갱신), 청크 SHA를 arch-inst 머리,arch-map 색인에 맞춘다.
 *   3. 그 건물에 붙은 간판(가장 가까운 건물이 숨긴 건물, 12.5 m 안)을 s_*.json 에서 뺀다.
 *   4. hlod.bin 에서 같은 건물의 원거리 블록(중심 1 m, 높이 0.2 m 안)을 뺀다.
 * 사용: node scripts/hide-carriageway-buildings.mjs [--check]   (청크를 원본에서 다시 만든 뒤 다시 돌린다, 멱등)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { carriageIndex, carriageFraction, isOnCarriageway, propHostTest } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const MAN = path.join(DIR, 'manifest.json');
const CHECK = process.argv.includes('--check');
const manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt);

const chunks = new Map();
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
}
const grid = carriageIndex([...chunks.values()].map(c => c.dec.roads));
const hostsProp = propHostTest(ROOT, manifest.origin);
const targets = [];
let keptForProps = 0;
for (const c of chunks.values()) {
  c.dec.buildings.forEach((b, bi) => {
    const f = carriageFraction(grid, b.pts);
    if (f && isOnCarriageway(f, b.h) && hostsProp(b.pts)) { keptForProps++; return; }
    if (f && isOnCarriageway(f, b.h)) {
      let cx = 0, cz = 0; const n = b.pts.length / 2;
      for (let k = 0; k < b.pts.length; k += 2) { cx += b.pts[k]; cz += b.pts[k + 1]; }
      targets.push({ ck: c.ck, bi, h: b.h, f, P: b.pts, cx: cx / n, cz: cz / n });
    }
  });
}
console.log(`[carriageway] buildings on carriageway: ${targets.length} (kept, community props attached: ${keptForProps})`);
if (CHECK) process.exit(targets.length ? 1 : 0);
if (!targets.length) process.exit(0);

hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'carriageway' });
