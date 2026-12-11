#!/usr/bin/env node
// 짧은 고가 토막 바로잡기: 명시 교량(RFLAG_EXPLICIT)이 청크 분할이나 OSM way 분할로 15m 미만 토막이 되고, 한쪽 끝은 지상 차도,
// 다른 끝은 CONT로 다음 교량 토막에 이어지면 워커(src/chunk-worker.js isLandBr)는 그 몇 미터 안에서 지면부터 상판 높이(6.5m 이상)까지
// 올라가야 해서 경사 70% 이상인 판이 하늘로 솟았다 (천호대로 정릉천 다리 앞, 내부순환로 옆, 2026-12-11 촬영).
// 그런 토막은 지상 차도로 바꾼다 (교량, CONT, 층 비트를 지우고 일방,버스 비트는 둔다). 이어지던 교량 끝의 CONT는
// fix-bridge-dangling-cont.mjs가 지워서 그 토막이 지면에서 길게 올라간다. 청크 바이트 크기는 그대로, arch-inst 머리와 arch-map SHA를 같이 맞춘다.
//   node scripts/fix-bridge-short-stubs.mjs          고치기 (이어서 fix-bridge-dangling-cont.mjs 실행)
//   node scripts/fix-bridge-short-stubs.mjs --check  고칠 곳이 있으면 실패
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RFLAG_BRIDGE, RFLAG_CONT0, RFLAG_CONT1, RFLAG_EXPLICIT, RFLAG_LAYER_MASK, RFLAG_LAYER_SHIFT, CHUNK_MAGIC, QUANT, chunkOrigin } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check');
const INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const MAX_L = 15, G = 5, gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G), grid = new Map(), files = [], ways = [];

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
    let L = 0;
    for (let j = 1; j < n; j++) L += Math.hypot(P[2 * j] - P[2 * j - 2], P[2 * j + 1] - P[2 * j - 1]);
    const w = { file, fo, c, fl, L, br: !!(fl & RFLAG_BRIDGE), exp: !!(fl & RFLAG_EXPLICIT), tier: (fl & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT, ends: [] };
    ways.push(w);
    for (const e of [0, 1]) {
      const x = e ? P[2 * n - 2] : P[0], z = e ? P[2 * n - 1] : P[1], ax = e ? P[2 * n - 4] : P[2], az = e ? P[2 * n - 3] : P[3], l = Math.hypot(x - ax, z - az) || 1;
      const o = { w, e, x, z, ux: (x - ax) / l, uz: (z - az) / l };
      w.ends.push(o);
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
for (const w of ways) {
  if (!w.br || !w.exp || w.tier === 3 || w.L >= MAX_L) continue;
  const c0 = !!(w.fl & RFLAG_CONT0), c1 = !!(w.fl & RFLAG_CONT1);
  if (c0 === c1) continue;
  const top = w.ends[c1 ? 1 : 0], foot = w.ends[c1 ? 0 : 1];
  const others = (o, r) => near(o.x, o.z, r).filter(q => q.w !== w);
  // 위쪽 끝: 반대 방향으로 이어지는 긴 명시 교량 하나만 붙어야 한다 (그 교량이 대신 지면에서 올라간다). 교량 여럿이 만나는 공중 분기점은 두면 끊긴다
  const peers = others(top, 2.5).filter(q => q.w.br && q.w.exp && q.w.tier !== 3 && top.ux * q.ux + top.uz * q.uz <= .35);
  if (peers.length !== 1 || others(top, 2.5).some(q => q.w.br && q !== peers[0]) || !peers.every(q => q.w.L >= 2 * MAX_L && q.w.fl & (q.e ? RFLAG_CONT1 : RFLAG_CONT0))) continue;
  // 아래쪽 끝: 지상 차도에 붙고, 다른 교량에는 붙지 않아야 한다
  const feet = others(foot, 2.5), ground = feet.filter(q => !q.w.br);
  if (!ground.length || feet.some(q => q.w.br)) continue;
  const bus = ground.some(q => !q.w.exp && q.w.fl & RFLAG_CONT0) ? RFLAG_CONT0 : 0;
  const nf = (w.fl & ~(RFLAG_BRIDGE | RFLAG_CONT0 | RFLAG_CONT1 | RFLAG_LAYER_MASK | RFLAG_EXPLICIT)) | bus;
  w.file.dv.setUint8(w.fo, nf);
  w.file.dirty = true;
  fixed++;
  log.push(`${w.file.f} c${w.c} 층${w.tier} ${w.L.toFixed(1)}m (${foot.x.toFixed(0)}, ${foot.z.toFixed(0)})`);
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
console.log(`[bridge-stub] 지상 차도에서 ${MAX_L}m 안에 상판 높이까지 솟던 짧은 고가 토막 ${fixed}개를 지상 차도로 (청크 ${nFiles}개)`);
for (const l of log) console.log('  ' + l);
if (CHECK && fixed) { console.error('[bridge-stub] node scripts/fix-bridge-short-stubs.mjs 를 실행하세요.'); process.exit(1); }
if (fixed && !CHECK) execFileSync(process.execPath, [path.join(ROOT, 'scripts/fix-bridge-dangling-cont.mjs')], { stdio: 'inherit' });
