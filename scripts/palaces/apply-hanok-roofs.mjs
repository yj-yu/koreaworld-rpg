// 한옥 근거(data/palaces/hanok-evidence.json, Overture roof_tiles/gabled/hipped, ODbL)가 있는 청크 건물에
// 먹기와 지붕(ROOF_PALETTE 8)과 저층 주거형(k=2)을 준다. 근거 없는 건물은 바꾸지 않는다.
// 사용: node scripts/palaces/apply-hanok-roofs.mjs [--check]
// 청크를 바꾸면 arch-inst 머리 SHA와 arch-map chunkSha256도 같이 맞춘다 (build-seoul-bus-lanes.mjs와 같은 방식).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CHUNK_MAGIC, QUANT, chunkOrigin, BFLAG_ROOF_SHIFT, BFLAG_ROOF_MASK } from '../../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHECK = process.argv.includes('--check');
const DIR = path.join(ROOT, 'public/chunks'), INST = path.join(ROOT, 'public/data/arch-inst'), ARCH = path.join(ROOT, 'public/data/arch-map/index.json');
const LAT0 = 37.5665, LON0 = 126.978, KX = 88237.38, KZ = 110950;
const ev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/palaces/hanok-evidence.json'), 'utf8')).buildings.map(b => {
  const P = b.ring.flatMap(([la, lo]) => [(lo - LON0) * KX, (LAT0 - la) * KZ]);
  return { P, ...bounds(P), a: Math.abs(area(P)), ...cen(P) };
});
const heroes = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks
  .filter(h => Array.isArray(h.exclusionPoly)).map(h => h.exclusionPoly.flatMap(([la, lo]) => [(lo - LON0) * KX, (LAT0 - la) * KZ]));
// 한옥 밀집 구역(추정, data/palaces/hanok-zones.json est: true): 근거 건물이 없을 때만 저층 소형 건물에 적용
const zones = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/palaces/hanok-zones.json'), 'utf8'))).filter(z => z.ring)
  .map(z => ({ ...z, P: z.ring.flatMap(([la, lo]) => [(lo - LON0) * KX, (LAT0 - la) * KZ]) }));
for (const z of zones) ev.push({ P: z.P, ...bounds(z.P), a: 0, ...cen(z.P), zone: z });
function bounds(P) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return { x0, z0, x1, z1 }; }
function area(P) { let s = 0; for (let i = 0, n = P.length; i < n; i += 2) { const j = (i + 2) % n; s += P[i] * P[j + 1] - P[j] * P[i + 1]; } return s / 2; }
function cen(P) { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return { cx: x / (P.length / 2), cz: z / (P.length / 2) }; }
function pip(x, z, P) { let c = false; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }
const E = ev.reduce((a, e) => ({ x0: Math.min(a.x0, e.x0), z0: Math.min(a.z0, e.z0), x1: Math.max(a.x1, e.x1), z1: Math.max(a.z1, e.z1) }), { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 });

const archTxt = fs.existsSync(ARCH) ? fs.readFileSync(ARCH, 'utf8') : '', archMap = archTxt ? JSON.parse(archTxt) : null;
let matched = 0, changed = 0, files = 0, already = 0;
for (let tx = Math.floor(E.x0 / 500); tx <= Math.floor(E.x1 / 500); tx++) for (let tz = Math.floor(E.z0 / 500); tz <= Math.floor(E.z1 / 500); tz++) {
  const f = `c_${tx}_${tz}.bin`, p = path.join(DIR, f);
  if (!fs.existsSync(p)) continue;
  const buf = fs.readFileSync(p), dv = new DataView(buf.buffer, buf.byteOffset, buf.length);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) throw new Error(f);
  const bC = dv.getUint16(10, true), [ox, oz] = chunkOrigin(tx, tz);
  let q = 20, dirty = false;
  for (let i = 0; i < bC; i++) {
    const h = dv.getUint16(q, true) / 10, k = dv.getUint8(q + 2), fl = dv.getUint8(q + 3), n = dv.getUint16(q + 4, true), P = [];
    for (let j = 0; j < n; j++) P.push(ox + dv.getInt16(q + 6 + j * 4, true) / QUANT, oz + dv.getInt16(q + 8 + j * 4, true) / QUANT);
    const rec = q; q += 6 + n * 4;
    if (n < 3 || h > 9 || !(k === 0 || k === 2 || k === 3)) continue;
    const c = cen(P), a = Math.abs(area(P)), b = bounds(P);
    if (heroes.some(H => pip(c.cx, c.cz, H))) continue;
    const zh = zones.find(z => pip(c.cx, c.cz, z.P) && h <= z.maxH && a <= z.maxA);
    const hit = zh || ev.find(e => !e.zone && e.x0 <= b.x1 && e.x1 >= b.x0 && e.z0 <= b.z1 && e.z1 >= b.z0 && a <= e.a * 2.5 && a >= e.a * .4 &&
      (pip(c.cx, c.cz, e.P) || pip(e.cx, e.cz, P)));
    if (!hit) continue;
    matched++;
    const nf = (fl & ~BFLAG_ROOF_MASK) | ((8 << BFLAG_ROOF_SHIFT) & BFLAG_ROOF_MASK);
    if (nf === fl && k === 2) { already++; continue; }
    dv.setUint8(rec + 2, 2); dv.setUint8(rec + 3, nf); dirty = true; changed++;
  }
  if (!dirty) continue;
  files++;
  if (CHECK) continue;
  fs.writeFileSync(p, buf);
  const dg = createHash('sha256').update(buf).digest(), inst = path.join(INST, `${tx}_${tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap?.chunks[f]) archMap.chunks[f].chunkSha256 = dg.toString('hex');
}
if (archMap && files && !CHECK) fs.writeFileSync(ARCH, JSON.stringify(archMap, null, archTxt.startsWith('{\n  ') ? 2 : 0) + (archTxt.endsWith('\n') ? '\n' : ''));
console.log(`[hanok-roofs] 근거 ${ev.length - zones.length}동, 추정 구역 ${zones.length}곳, 청크 매칭 ${matched}동 (이미 기와 ${already}), 바뀐 건물 ${changed}동 / 청크 ${files}개`);
if (CHECK && changed) { console.error('[hanok-roofs] node scripts/palaces/apply-hanok-roofs.mjs 를 실행하세요.'); process.exit(1); }
