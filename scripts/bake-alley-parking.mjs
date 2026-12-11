#!/usr/bin/env node
// 골목,동네길 길가 주차 차량 자리 (청크 도로선 c3 tertiary, c4 동네길 폭 5m 이상, OSM ODbL에서 절차적 추정).
// 실제 주차 위치 데이터는 없어서 한쪽 길가에 5.8m 간격으로 자리를 잡고 일부를 비운다(추정 배치, 실측 아님).
// 교차로(다른 도로선 가까이), 다리, 건물 안에 걸리는 자리는 뺀다. 교통 AI가 달리는 간선(c0~c2)에는 세우지 않는다.
// 출력: public/data/parking/p_{X}_{Z}.bin, 2km 타일(청크 4x4), 'ALPK' u32 + count u32 + count x (u16 x, u16 z (0.05m, 타일 원점 기준), u8 yaw(256분할), u8 차종)
// 차종: 0 sedan 1 grandeur 2 suv 3 sorento 4 ray 5 ev 6 truck. 청크를 다시 만들면 다시 돌린다.
// Usage: node scripts/bake-alley-parking.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHK = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/parking');
const pointInPoly = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const TILE = 2000, PITCH = 5.8, LEN = 4.7, WID = 1.9;
const chunks = new Map();
for (const f of fs.readdirSync(CHK)) {
  const m = f.match(/^c_(-?\d+)_(-?\d+)\.bin$/); if (!m) continue;
  const raw = fs.readFileSync(path.join(CHK, f));
  chunks.set(m[1] + ',' + m[2], decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
}
const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const MODEL = [0.26, 0.40, 0.56, 0.66, 0.80, 0.88, 1];
const tiles = new Map();
let total = 0;
for (const [key, d] of chunks) {
  const [tx, tz] = key.split(',').map(Number);
  // 3x3 청크의 도로 선분과 건물(교차로,건물 겹침 검사)
  const segs = [], blds = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const n = chunks.get(tx + dx + ',' + (tz + dz)); if (!n) continue;
    n.roads.forEach((r, ri) => { if (r.c > 6) return; const P = r.pts; for (let i = 0; i + 3 < P.length; i += 2) segs.push([P[i], P[i + 1], P[i + 2], P[i + 3], r.w * 0.5, dx === 0 && dz === 0 ? ri : -1]); });
    for (const b of n.buildings) { const P = b.pts; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } blds.push([x0, x1, z0, z1, P]); }
  }
  const segD = (x, z, s) => { const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
  d.roads.forEach((r, ri) => {
    if (!(r.c === 3 || r.c === 4 && r.w >= 5) || r.flags & 1) return;
    const P = r.pts, side = hash(ri * 7 + tx * 131, tz * 977 + P.length) < 0.5 ? 1 : -1, off = r.w * 0.5 - WID * 0.5 - 0.12;
    let acc = 0;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], L = Math.hypot(P[i + 2] - ax, P[i + 3] - az); if (L < 0.5) continue;
      const ux = (P[i + 2] - ax) / L, uz = (P[i + 3] - az) / L, nx = -uz * side, nz = ux * side;
      for (let s = (PITCH - acc % PITCH) % PITCH; s < L; s += PITCH) {
        const k = Math.round((acc + s) / PITCH);
        if (hash(k + ri * 1013, tx * 31 + tz) < 0.38 || hash((k >> 2) + ri * 389, tz * 17 - tx) < 0.22) continue;
        const cx = ax + ux * s + nx * off, cz = az + uz * s + nz * off;
        if (cx < tx * 500 || cx >= tx * 500 + 500 || cz < tz * 500 || cz >= tz * 500 + 500) continue;
        const pts = [[cx, cz], [cx + ux * LEN * 0.5, cz + uz * LEN * 0.5], [cx - ux * LEN * 0.5, cz - uz * LEN * 0.5]];
        for (const sg of [1, -1]) for (const sl of [1, -1]) pts.push([cx + ux * LEN * 0.5 * sg + nx * WID * 0.5 * sl, cz + uz * LEN * 0.5 * sg + nz * WID * 0.5 * sl]);
        // 다른 길(교차로,골목 입구)이 차 가까이 오면 빼고, 같은 길의 굽은 다른 부분도 차체에서 떨어져 있어야 한다.
        let bad = false;
        for (const sgm of segs) {
          if (sgm[5] === ri) continue;
          if (Math.abs(sgm[0] - cx) > 60 && Math.abs(sgm[2] - cx) > 60) continue;
          if (Math.abs(sgm[1] - cz) > 60 && Math.abs(sgm[3] - cz) > 60) continue;
          if (pts.some(([x, z]) => segD(x, z, sgm) < sgm[4] + 4)) { bad = true; break; }
        }
        if (!bad) for (const [x0, x1, z0, z1, BP] of blds) if (cx > x0 - 4 && cx < x1 + 4 && cz > z0 - 4 && cz < z1 + 4 && pts.some(([x, z]) => pointInPoly(x, z, BP))) { bad = true; break; }
        if (bad) continue;
        const h = hash(k * 3 + 1, ri + tx * 7 - tz), mdl = MODEL.findIndex(v => h < v), fw = hash(k, ri * 5) < 0.7 ? 1 : -1;
        const yaw = Math.atan2(ux * side * fw, uz * side * fw);
        const X = Math.floor(cx / TILE), Z = Math.floor(cz / TILE), tk = X + ',' + Z;
        let t = tiles.get(tk); if (!t) tiles.set(tk, t = []);
        t.push([Math.round((cx - X * TILE) / 0.05), Math.round((cz - Z * TILE) / 0.05), Math.round(((yaw / (2 * Math.PI)) % 1 + 1) % 1 * 256) & 255, mdl]);
        total++;
      }
      acc += L;
    }
  });
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
// 청크가 있는 모든 타일을 쓴다(빈 타일도 8바이트, 런타임 404 없음).
for (const key of chunks.keys()) { const [tx, tz] = key.split(',').map(Number), tk = Math.floor(tx / 4) + ',' + Math.floor(tz / 4); if (!tiles.has(tk)) tiles.set(tk, []); }
// 고속도로 휴게소 주차 칸(scripts/bake-highway-stops.mjs, 추정)도 같은 타일에 넣는다
const RS = path.join(ROOT, 'data/roads/rest-area-spots.json');
if (fs.existsSync(RS)) for (const [x, z, y, m] of JSON.parse(fs.readFileSync(RS, 'utf8'))) {
  const X = Math.floor(x / TILE), Z = Math.floor(z / TILE), tk = X + ',' + Z;
  let t = tiles.get(tk); if (!t) tiles.set(tk, t = []);
  t.push([Math.round((x - X * TILE) / 0.05), Math.round((z - Z * TILE) / 0.05), y, m]);
}
let bytes = 0;
for (const [tk, t] of tiles) {
  const b = Buffer.alloc(8 + t.length * 6); b.writeUInt32LE(0x4b504c41, 0); b.writeUInt32LE(t.length, 4);
  t.forEach(([x, z, y, m], i) => { const o = 8 + i * 6; b.writeUInt16LE(x, o); b.writeUInt16LE(z, o + 2); b.writeUInt8(y, o + 4); b.writeUInt8(m, o + 5); });
  const [X, Z] = tk.split(','); fs.writeFileSync(path.join(OUT, `p_${X}_${Z}.bin`), b); bytes += b.length;
}
console.log(`[parking] ${total} parked cars in ${tiles.size} tiles, ${(bytes / 1024).toFixed(0)} KB`);
