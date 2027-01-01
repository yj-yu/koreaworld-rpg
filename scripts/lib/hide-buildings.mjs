// 건물 제자리 숨기기 (hide-carriageway-buildings.mjs, build-rail-station-houses.mjs 공용).
// 건물 순번,개수,청크 바이트 수는 그대로 두고 1) 꼭짓점을 중심 한 점으로 모으고 2) arch-inst 기록을 빼고 SHA를 맞추고
// 3) 붙은 간판(12.5 m 안)을 빼고 4) hlod.bin 의 같은 블록을 뺀다. targets: [{ ck, bi, h, P, cx, cz }]
// to(m)가 있는 건물은 지우지 않고 높이만 그 값으로 바꾼다(est면 추정 표시도 단다): 간판은 두고, 옛 높이에 맞춘 외벽 조각(arch-inst)과 원거리 블록은 똑같이 뺀다.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { chunkOrigin, QUANT } from '../../src/chunk-decode.js';
import { decodeHLOD, encodeHLOD } from '../../src/chunk-format.js';
import { isHiddenFootprint } from './carriageway-buildings.mjs';
import { updateArchStorefrontCoverage } from './arch-storefronts.mjs';

const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
export function hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag = 'hide', keepSigns = false }) {
  const DIR = path.join(ROOT, 'public/chunks'), MAN = path.join(DIR, 'manifest.json'), INST = path.join(ROOT, 'public/data/arch-inst');
  const ARCH = path.join(ROOT, 'public/data/arch-map/index.json'), CAT = path.join(ROOT, 'public/data/building-archetypes.json');
  const edgeD = (x, z, P) => {
    let best = Infinity;
    for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) {
      const ax = P[j * 2], az = P[j * 2 + 1], bx = P[i * 2], bz = P[i * 2 + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return best;
  };
  // 1. 꼭짓점 모으기
  const byCk = new Map();
  for (const t of targets) (byCk.get(t.ck) || byCk.set(t.ck, []).get(t.ck)).push(t);
  const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
  const catTxt = fs.readFileSync(CAT, 'utf8'), cat = JSON.parse(catTxt);
  let instDropped = 0, instBytes = 0;
  const counts = new Map(cat.archetypes.map(a => [a.id, a.activatedAdditional]));
  for (const [ck, list] of byCk) {
    const c = chunks.get(ck), buf = c.buf, dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
    const tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), [ox, oz] = chunkOrigin(tx, tz);
    const want = new Map(list.map(t => [t.bi, t]));
    for (let i = 0, q = 20, bC = dv.getUint16(10, true); i < bC; i++) {
      const n = dv.getUint16(q + 4, true), t = want.get(i);
      if (t?.to) {
        dv.setUint16(q, Math.round(t.to * 10), true);
        if (t.est) dv.setUint8(q + 2, dv.getUint8(q + 2) | 128); // the new height is an estimate
      }
      else if (t) {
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
          if (id >= 21) counts.set(id, counts.get(id) - 1);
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
  console.log(`[${tag}] chunks changed ${byCk.size}, arch instances dropped ${instDropped}`);
  if (instDropped) {
    const { records, files, bytes } = cat.instanceData;
    updateArchStorefrontCoverage(cat, counts, {}, records-instDropped, files, bytes-instBytes);
    fs.writeFileSync(CAT, JSON.stringify(cat, null, catTxt.startsWith('{\n') ? 2 : 0) + (catTxt.endsWith('\n') ? '\n' : ''));
  }

  // 3. 간판
  const G = 30, gk = (i, j) => i * 100003 + j, bGrid = new Map();
  const tSet = new Set(targets.filter(t => !t.to).map(t => `${t.ck}#${t.bi}`)), near = new Set();
  if (!keepSigns) for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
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
  if (!keepSigns) for (const c of chunks.values()) {
    if (!c.meta.sFile) continue;
    const sp = path.join(DIR, c.meta.sFile); if (!fs.existsSync(sp)) continue;
    const arr = JSON.parse(fs.readFileSync(sp, 'utf8'));
    if (!arr.some(s => near.has(gk(Math.floor(s[0] / G), Math.floor(s[1] / G))))) continue;
    const kept = arr.filter(s => {
      let best = Infinity, hide = false;
      for (const r of bGrid.get(gk(Math.floor(s[0] / G), Math.floor(s[1] / G))) || []) {
        const d = r.hide && inside(s[0], s[1], r.P) ? 0 : edgeD(s[0], s[1], r.P); // in the middle of a large building the edge is far
        if (d < best) { best = d; hide = r.hide; }
      }
      return !(hide && best <= 12.5);
    });
    if (kept.length === arr.length) continue;
    signsDropped += arr.length - kept.length;
    if (kept.length) { fs.writeFileSync(sp, JSON.stringify(kept)); manifest.chunks[c.ck].s = kept.length; }
    else { fs.unlinkSync(sp); delete manifest.chunks[c.ck].sFile; delete manifest.chunks[c.ck].s; }
  }
  console.log(`[${tag}] signs dropped ${signsDropped}`);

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
      if (manifest.stats) { manifest.stats.hlodBlocks = kept.length; manifest.stats.hlodBytes = hb.byteLength;
        manifest.stats.initialBootBytes = (manifest.stats.initial3x3Bytes || 0) + (manifest.stats.initialTerrainBytes || 0) + hb.byteLength; }
    }
  }
  console.log(`[${tag}] hlod blocks dropped ${hlodDropped}`);
  if (signsDropped || hlodDropped) {
    if (manifest.stats && 'signs' in manifest.stats) manifest.stats.signs = Object.values(manifest.chunks).reduce((a, m) => a + (m.s || 0), 0);
    if (manifest.stats && 'signChunks' in manifest.stats) manifest.stats.signChunks = Object.values(manifest.chunks).filter(m => m.sFile).length;
    fs.writeFileSync(MAN, JSON.stringify(manifest, null, manTxt.startsWith('{\n') ? (manTxt.startsWith('{\n  ') ? 2 : 1) : 0) + (manTxt.endsWith('\n') ? '\n' : ''));
  }
}
