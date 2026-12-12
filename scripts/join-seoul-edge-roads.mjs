#!/usr/bin/env node
// 서울 청크 밖으로 나가는 차도가 경계에서 끊기지 않게: 서울 청크(public/chunks) 차도(c <= 4) 끝이 청크 경계에 있고
// 그 너머 청크가 서울 청크 집합 밖이면, 그 너머는 전국 도로 타일(public/korea/r_*.bin, build-korea-roads.mjs)이 그린다.
// 두 자료의 선형이 달라 끝이 3 m 넘게 떨어져 있으면(서울 가장자리 끝 618곳 중 331곳, 2026-12-12) 길이 뚝 끊겨 보였다.
// 끝에서 진행 방향 45도 안, 80 m 안에 있는 전국 차도(c <= 5, 다리 아님)의 가장 가까운 점까지 이음 조각을 그 너머 칸(슬롯)에
// 덧붙인다(등급, 폭은 서울 쪽 길). 이미 이어진 끝(3 m 안)은 건드리지 않아 다시 돌려도 같다.
//   node scripts/join-seoul-edge-roads.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-decode.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check'), REACH = 80, ANG = Math.cos(45 * Math.PI / 180), OK = 3;
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), has = new Set(Object.keys(man.chunks));
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
// 매크로 타일: [매직 4 B][슬롯 1024개 + 끝 오프셋 u32][슬롯: 길 수 u16, 길마다 c u8, flags u8, w u16(0.1 m), 점 수 u16, 점 i16 x,z(슬롯 중심 기준 0.1 m)]
const mac = new Map();
const macro = mk => {
  if (!mac.has(mk)) {
    const f = path.join(ROOT, `public/korea/r_${mk}.bin`);
    if (!rSet.has(mk) || !fs.existsSync(f)) { mac.set(mk, null); return null; }
    const raw = fs.readFileSync(f), u8 = new Uint8Array(zlib.inflateRawSync(raw)), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), slots = [];
    for (let sl = 0; sl < 1024; sl++) {
      const o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true), roads = [];
      if (o1 > o0 + 1) {
        let o = o0; const nr = dv.getUint16(o, true); o += 2;
        for (let k = 0; k < nr; k++) { const c = u8[o], flags = u8[o + 1], w = dv.getUint16(o + 2, true), np = dv.getUint16(o + 4, true); o += 6; const P = []; for (let i = 0; i < np; i++, o += 4) P.push(dv.getInt16(o, true), dv.getInt16(o + 2, true)); roads.push({ c, flags, w, P }); }
      }
      slots.push({ roads, raw: o1 > o0 ? u8.subarray(o0, o1) : null, dirty: false });
    }
    mac.set(mk, { f, raw, head: u8.subarray(0, 4), slots });
  }
  return mac.get(mk);
};
const slotOf = (tx, tz) => { const m = macro((tx >> 5) + '_' + (tz >> 5)); return m ? m.slots[((tz & 31) << 5) | (tx & 31)] : null; };
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
let ends = 0, joined = 0, already = 0, noTarget = 0;
for (const k of has) {
  const [tx, tz] = k.split(',').map(Number), f = path.join(ROOT, `public/chunks/c_${tx}_${tz}.bin`);
  if (!fs.existsSync(f)) continue;
  for (const r of decodeChunk(ab(fs.readFileSync(f))).roads) {
    if (r.c > 4 || (r.flags & RFLAG_BRIDGE)) continue;
    const p = r.pts, n = p.length;
    for (const [x, z, px, pz] of [[p[0], p[1], p[2], p[3]], [p[n - 2], p[n - 1], p[n - 4], p[n - 3]]]) {
      const bx = Math.round(x / 500) * 500, bz = Math.round(z / 500) * 500;
      const ntx = Math.abs(x - bx) < .2 ? (bx > tx * 500 ? tx + 1 : tx - 1) : tx, ntz = Math.abs(z - bz) < .2 ? (bz > tz * 500 ? tz + 1 : tz - 1) : tz;
      if (ntx == tx && ntz == tz || has.has(ntx + ',' + ntz)) continue;
      const slot = slotOf(ntx, ntz); if (!slot) continue;
      ends++;
      const ox = ntx * 500 + 250, oz = ntz * 500 + 250, dl = Math.hypot(x - px, z - pz) || 1, ux = (x - px) / dl, uz = (z - pz) / dl;
      let near = 1e9, best = null;
      for (const q of slot.roads) {
        if (q.c > 5 || (q.flags & RFLAG_BRIDGE)) continue;
        for (let i = 2; i < q.P.length; i += 2) {
          const ax = ox + q.P[i - 2] / 10, az = oz + q.P[i - 1] / 10, cx = ox + q.P[i] / 10, cz = oz + q.P[i + 1] / 10, dx = cx - ax, dz = cz - az, L2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x, qz - z);
          near = Math.min(near, d - q.w / 20);
          if (d > REACH || d < .5) continue;
          if (((qx - x) * ux + (qz - z) * uz) / d < ANG) continue;
          if (!best || d < best.d) best = { d, qx, qz };
        }
      }
      if (near <= OK) { already++; continue; }
      if (!best) { noTarget++; continue; }
      const P = [x, z, best.qx, best.qz].map((v, i) => Math.round((v - (i % 2 ? oz : ox)) * 10));
      if (P.some(v => Math.abs(v) > 32767)) { noTarget++; continue; }
      slot.roads.push({ c: r.c, flags: 0, w: Math.round(r.w * 10), P }); slot.dirty = true; joined++;
    }
  }
}
const dirty = [...mac.values()].filter(m => m && m.slots.some(s => s.dirty));
console.log(`[join-seoul-edge-roads] ${ends} Seoul road ends at the edge of the Seoul chunk set, ${already} already meet a nationwide road, ${joined} joined (${dirty.length} macro tiles), ${noTarget} with no road ahead within ${REACH} m`);
if (CHECK) { if (joined) { console.error('[join-seoul-edge-roads] --check: ends left, run node scripts/join-seoul-edge-roads.mjs'); process.exit(1); } process.exit(0); }
for (const m of dirty) {
  const parts = [], off = new Uint32Array(1025);
  let o = 4 + 1025 * 4;
  m.slots.forEach((s, sl) => {
    off[sl] = o;
    let b = s.raw;
    if (s.dirty) {
      let sz = 2; for (const q of s.roads) sz += 6 + q.P.length * 2;
      b = new Uint8Array(sz); const dv = new DataView(b.buffer);
      dv.setUint16(0, s.roads.length, true); let p = 2;
      for (const q of s.roads) { b[p] = q.c; b[p + 1] = q.flags; dv.setUint16(p + 2, q.w, true); dv.setUint16(p + 4, q.P.length / 2, true); p += 6; for (const v of q.P) { dv.setInt16(p, v, true); p += 2; } }
    }
    if (b) { parts.push(b); o += b.length; }
  });
  off[1024] = o;
  const out = new Uint8Array(o); out.set(m.head, 0); new DataView(out.buffer).setUint32(0, new DataView(m.head.buffer, m.head.byteOffset).getUint32(0, true), true);
  for (let i = 0; i < 1025; i++) new DataView(out.buffer).setUint32(4 + i * 4, off[i], true);
  let p = 4 + 1025 * 4; for (const b of parts) { out.set(b, p); p += b.length; }
  fs.writeFileSync(m.f, zlib.deflateRawSync(out, { level: 9 }));
}
