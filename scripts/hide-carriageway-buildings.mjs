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
import { createHash } from 'node:crypto';
import { decodeChunk, chunkOrigin, QUANT } from '../src/chunk-decode.js';
import { decodeHLOD, encodeHLOD } from '../src/chunk-format.js';
import { carriageIndex, carriageFraction, isOnCarriageway, isHiddenFootprint, propHostTest } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const MAN = path.join(DIR, 'manifest.json'), INST = path.join(ROOT, 'public/data/arch-inst');
const ARCH = path.join(ROOT, 'public/data/arch-map/index.json'), CAT = path.join(ROOT, 'public/data/building-archetypes.json');
const CHECK = process.argv.includes('--check');
const manTxt = fs.readFileSync(MAN, 'utf8'), manifest = JSON.parse(manTxt);

const chunks = new Map();
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
}
const grid = carriageIndex([...chunks.values()].map(c => c.dec.roads));
const edgeD = (x, z, P) => {
  let best = Infinity;
  for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], bx = P[i * 2], bz = P[i * 2 + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
};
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

// 1. 꼭짓점 모으기
const byCk = new Map();
for (const t of targets) (byCk.get(t.ck) || byCk.set(t.ck, []).get(t.ck)).push(t);
const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
const catTxt = fs.readFileSync(CAT, 'utf8'), cat = JSON.parse(catTxt);
let instDropped = 0, instBytes = 0;
const residual = new Map(cat.archetypes.filter(a => a.activatedAdditional > 0).map(a => [a.id, a]));
for (const [ck, list] of byCk) {
  const c = chunks.get(ck), buf = c.buf, dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  const tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), [ox, oz] = chunkOrigin(tx, tz);
  const want = new Map(list.map(t => [t.bi, t]));
  for (let i = 0, q = 20, bC = dv.getUint16(10, true); i < bC; i++) {
    const n = dv.getUint16(q + 4, true), t = want.get(i);
    if (t) {
      const qx = Math.round((t.cx - ox) * QUANT), qz = Math.round((t.cz - oz) * QUANT);
      for (let j = 0; j < n; j++) { const o = q + 6 + j * 4; dv.setInt16(o, qx, true); dv.setInt16(o + 2, qz, true); }
    }
    q += 6 + n * 4;
  }
  fs.writeFileSync(path.join(DIR, c.meta.file), buf);
  // 2. arch-inst
  const dg = createHash('sha256').update(buf).digest(), ip = path.join(INST, `${tx}_${tz}.bin`);
  if (fs.existsSync(ip)) {
    const ib = fs.readFileSync(ip), n = ib.readUInt16LE(12), keep = [];
    for (let k = 0; k < n; k++) {
      const o = 48 + k * 28, id = ib.readUInt16LE(o + 24), bi = ib.readUInt16LE(o + 26);
      if (want.has(bi)) {
        instDropped++; instBytes += 28;
        // 잔여(ARCH-7) 아키타입 기록은 activatedAdditional 로 세므로 같이 줄인다
        //   (활성 합계: 21~30 activation.additional, 31~38 tallCoverage.activated, 39~ compoundCoverage.activated, 31~ safetyAccepted)
        if (residual.has(id)) {
          const a = residual.get(id); a.activatedAdditional--;
          if (a.safetyAccepted) a.safetyAccepted--;
          if (id <= 30) cat.activation.additional--; else if (id <= 38) cat.tallCoverage.activated--; else cat.compoundCoverage.activated--;
        }
        continue;
      }
      keep.push(ib.subarray(o, o + 28));
    }
    const head = Buffer.from(ib.subarray(0, 48));
    head.writeUInt16LE(keep.length, 12);
    dg.copy(head, 16, 0, 32);
    fs.writeFileSync(ip, Buffer.concat([head, ...keep]));
  }
  if (archMap?.chunks[c.meta.file]) archMap.chunks[c.meta.file].chunkSha256 = dg.toString('hex');
}
if (archMap) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
console.log(`[carriageway] chunks changed ${byCk.size}, arch instances dropped ${instDropped}`);
if (instDropped) {
  cat.instanceData.records -= instDropped;
  cat.instanceData.bytes -= instBytes;
  fs.writeFileSync(CAT, JSON.stringify(cat, null, catTxt.startsWith('{\n') ? 2 : 0) + (catTxt.endsWith('\n') ? '\n' : ''));
}

// 3. 간판
const G = 30, gk = (i, j) => i * 100003 + j, bGrid = new Map();
const tSet = new Set(targets.map(t => `${t.ck}#${t.bi}`)), near = new Set();
for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
  if (isHiddenFootprint(b.pts)) return;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < b.pts.length; k += 2) { x0 = Math.min(x0, b.pts[k]); x1 = Math.max(x1, b.pts[k]); z0 = Math.min(z0, b.pts[k + 1]); z1 = Math.max(z1, b.pts[k + 1]); }
  const rec = { P: b.pts, hide: tSet.has(`${c.ck}#${bi}`) };
  for (let i = Math.floor((x0 - 13) / G); i <= Math.floor((x1 + 13) / G); i++) for (let j = Math.floor((z0 - 13) / G); j <= Math.floor((z1 + 13) / G); j++) {
    (bGrid.get(gk(i, j)) || bGrid.set(gk(i, j), []).get(gk(i, j))).push(rec);
    if (rec.hide) near.add(gk(i, j));
  }
});
let signsDropped = 0;
for (const c of chunks.values()) {
  if (!c.meta.sFile) continue;
  const sp = path.join(DIR, c.meta.sFile); if (!fs.existsSync(sp)) continue;
  const arr = JSON.parse(fs.readFileSync(sp, 'utf8'));
  if (!arr.some(s => near.has(gk(Math.floor(s[0] / G), Math.floor(s[1] / G))))) continue;
  const kept = arr.filter(s => {
    let best = Infinity, hide = false;
    for (const r of bGrid.get(gk(Math.floor(s[0] / G), Math.floor(s[1] / G))) || []) {
      const d = edgeD(s[0], s[1], r.P);
      if (d < best) { best = d; hide = r.hide; }
    }
    return !(hide && best <= 12.5);
  });
  if (kept.length === arr.length) continue;
  signsDropped += arr.length - kept.length;
  if (kept.length) { fs.writeFileSync(sp, JSON.stringify(kept)); manifest.chunks[c.ck].s = kept.length; }
  else { fs.unlinkSync(sp); delete manifest.chunks[c.ck].sFile; delete manifest.chunks[c.ck].s; }
}
console.log(`[carriageway] signs dropped ${signsDropped}`);

// 4. HLOD
let hlodDropped = 0;
if (manifest.hlod?.file) {
  const hp = path.join(ROOT, 'public', manifest.hlod.file), hr = fs.readFileSync(hp);
  const blocks = decodeHLOD(hr.buffer.slice(hr.byteOffset, hr.byteOffset + hr.byteLength));
  const kept = blocks.filter(hb => !targets.some(t => Math.abs(hb.cx - t.cx) < 1 && Math.abs(hb.cz - t.cz) < 1 && Math.abs(hb.h - t.h) < 0.2));
  hlodDropped = blocks.length - kept.length;
  if (hlodDropped) {
    const hb = encodeHLOD(kept);
    fs.writeFileSync(hp, Buffer.from(hb));
    manifest.hlod.blocks = kept.length; manifest.hlod.bytes = hb.byteLength;
    if (manifest.stats) { manifest.stats.hlodBlocks = kept.length; manifest.stats.hlodBytes = hb.byteLength; }
  }
}
console.log(`[carriageway] hlod blocks dropped ${hlodDropped}`);
if (signsDropped || hlodDropped) {
  if (manifest.stats && 'signs' in manifest.stats) manifest.stats.signs = Object.values(manifest.chunks).reduce((a, m) => a + (m.s || 0), 0);
  fs.writeFileSync(MAN, JSON.stringify(manifest, null, manTxt.startsWith('{\n') ? (manTxt.startsWith('{\n  ') ? 2 : 1) : 0) + (manTxt.endsWith('\n') ? '\n' : ''));
}
