#!/usr/bin/env node
// 끊긴 고가 끝 바로잡기: 명시 교량(RFLAG_EXPLICIT)의 끝에 CONT 비트가 서 있는데 그 끝에서 이어지는 다른 교량이 없고
// 지상 차도가 붙어 있으면 CONT 비트를 지운다. CONT가 서 있으면 워커(src/chunk-worker.js isLandBr)는 그 끝을 상판 높이에서
// 바로 시작해서, 지상 도로가 분기점에서 뚝 끊기고 고가가 허공에서 시작했다 (노들역 앞 올림픽대로 고가 분기, 2026-12-11 사용자 제보).
// CONT를 지우면 그 끝은 지면에서 경사로로 올라간다. 청크 바이트 크기는 그대로, arch-inst 머리와 arch-map SHA를 같이 맞춘다.
//   node scripts/fix-bridge-dangling-cont.mjs          고치기
//   node scripts/fix-bridge-dangling-cont.mjs --check  고칠 곳이 있으면 실패
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RFLAG_BRIDGE, RFLAG_CONT0, RFLAG_CONT1, RFLAG_EXPLICIT, RFLAG_LAYER_MASK, RFLAG_LAYER_SHIFT, CHUNK_MAGIC, QUANT, chunkOrigin } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check');
const INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const G = 5, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), grid = new Map(), files = [], ends = [];

for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const p = path.join(DIR, f), buf = fs.readFileSync(p), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) throw new Error(f);
  const tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), bC = dv.getUint16(10, true), rC = dv.getUint16(12, true), [ox, oz] = chunkOrigin(tx, tz);
  const file = { f, p, buf, dv, tx, tz, dirty: false };
  files.push(file);
  let q = 20;
  for (let i = 0; i < bC; i++) q += 6 + dv.getUint16(q + 4, true) * 4;
  for (let i = 0; i < rC; i++) {
    const c = dv.getUint8(q), fo = q + 1, fl = dv.getUint8(fo), n = dv.getUint16(q + 4, true), P = [];
    for (let j = 0; j < n; j++) P.push(ox + dv.getInt16(q + 6 + j * 4, true) / QUANT, oz + dv.getInt16(q + 8 + j * 4, true) / QUANT);
    q += 6 + n * 4;
    if (c > 5 || n < 2) continue;
    for (const e of [0, 1]) {
      const x = e ? P[2 * n - 2] : P[0], z = e ? P[2 * n - 1] : P[1], ax = e ? P[2 * n - 4] : P[2], az = e ? P[2 * n - 3] : P[3];
      const L = Math.hypot(x - ax, z - az) || 1;
      // ux, uz: 끝에서 바깥으로 나가는 방향
      const o = { file, fo, e, x, z, ux: (x - ax) / L, uz: (z - az) / L, br: !!(fl & RFLAG_BRIDGE), exp: !!(fl & RFLAG_EXPLICIT), tier: (fl & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT, fl };
      ends.push(o);
      const k = gk(x, z);
      (grid.get(k) || grid.set(k, []).get(k)).push(o);
    }
  }
}
const near = (x, z, r) => {
  const out = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
    for (const o of grid.get((Math.floor(x / G) + a) + ',' + (Math.floor(z / G) + b)) || []) if (Math.hypot(o.x - x, o.z - z) < r) out.push(o);
  return out;
};

let fixed = 0;
const log = [];
for (const o of ends) {
  const bit = o.e ? RFLAG_CONT1 : RFLAG_CONT0;
  if (!o.br || !o.exp || o.tier === 3 || !(o.fl & bit)) continue;
  const nb = near(o.x, o.z, 2.5).filter(q => !(q.file === o.file && q.fo === o.fo));
  // fix-road-continuity.mjs hasContPeer와 같은 기준: 바깥 방향이 서로 반대쪽인(내적 0.35 이하) 교량 끝이 있으면 이어진다
  if (nb.some(q => q.br && q.tier !== 3 && o.ux * q.ux + o.uz * q.uz <= .35)) continue;
  if (!nb.some(q => !q.br)) continue; // 지상 차도가 붙지 않은 끝(청크 밖, 한강 상판 등)은 건드리지 않는다
  const dv = o.file.dv, cur = dv.getUint8(o.fo);
  dv.setUint8(o.fo, cur & ~bit);
  o.file.dirty = true;
  fixed++;
  log.push(`${o.file.f} 끝${o.e} (${o.x.toFixed(0)}, ${o.z.toFixed(0)})`);
}

const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
let nFiles = 0;
for (const file of files) {
  if (!file.dirty) continue;
  nFiles++;
  if (CHECK) continue;
  fs.writeFileSync(file.p, file.buf);
  const dg = createHash('sha256').update(file.buf).digest(), inst = path.join(INST, `${file.tx}_${file.tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap?.chunks[file.f]) archMap.chunks[file.f].chunkSha256 = dg.toString('hex');
}
if (archMap && nFiles && !CHECK) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n  ') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
console.log(`[bridge-cont] 이어지는 교량 없이 지상 차도에 붙은 고가 끝 ${fixed}곳 CONT 해제 (청크 ${nFiles}개)`);
for (const l of log) console.log('  ' + l);
if (CHECK && fixed) { console.error('[bridge-cont] node scripts/fix-bridge-dangling-cont.mjs 를 실행하세요.'); process.exit(1); }
