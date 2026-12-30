// 버스정류장 자리: 정류장 점을 25 m 안 도로 옆 쉘터 자리로 옮긴다. scripts/build-korea-bus-stops.mjs(쉘터)와 scripts/bake-bus.mjs(노선의 정류장)가 같은 자리를 쓴다
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/korea');
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8')), rSet = new Set();
for (let i = 0; i < atlas.rTiles.length; i += 2) rSet.add(atlas.rTiles[i] + '_' + atlas.rTiles[i + 1]);
const rMac = new Map(), slots = new Map();
const roadsOf = (tx, tz) => {
  const sk = tx + '_' + tz; if (slots.has(sk)) return slots.get(sk);
  const out = []; slots.set(sk, out);
  const mk = (tx >> 5) + '_' + (tz >> 5); if (!rSet.has(mk)) return out;
  if (!rMac.has(mk)) { const f = path.join(DIR, `r_${mk}.bin`); rMac.set(mk, fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = rMac.get(mk); if (!u8) return out;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return out;
  let o = o0; const ox = tx * 500 + 250, oz = tz * 500 + 250, nr = dv.getUint16(o, true); o += 2;
  for (let k = 0; k < nr; k++) {
    const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
    const P = []; for (let i = 0; i < np; i++, o += 4) P.push(ox + dv.getInt16(o, true) * .1, oz + dv.getInt16(o + 2, true) * .1);
    if (c <= 5 && !(flags & 1)) out.push({ c, w, P });
  }
  return out;
};
// 쉘터 발자국(로컬 u 길이 방향, v 법선 방향): 지붕 7.9 x 2.0 m와 안내 기둥(u 4.65, v -0.45)
const FOOT = []; for (let i = -4; i <= 4; i++) for (const v of [-1, 0, 1]) FOOT.push([i * .99, v]); FOOT.push([4.65, -.45]);
const seg = (x, z, ax, az, dx, dz, L2) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [t, Math.hypot(x - ax - dx * t, z - az - dz * t)]; };
// Named stops with explicit non-boarding status still locate a point on
// the route. 가상리 is a real village. A 회차지 may accept passengers.
export const NO_BOARDING = /\((?:무정차|승하차불가|(?:정류장)?폐쇄|가상\d+)\)/;
const markers = /미정차|가상정류[장소]|\(가상\)|^(?:b?test|테스트(?:\s*정류장\d*)?)$/;
export const PASS = new RegExp(markers.source + '|' + NO_BOARDING.source, 'i');

/** 월드 x, z → { x, z, tx, tz(가는 방향), c(길 등급) }. 25 m 안에 도로가 없으면 'noRoad', 쉘터가 차도에 걸리면 'roadOverlap' */
export function placeStop(x, z) {
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  // 쉘터는 가운데선에서 폭 반 + 1.8 m, 길 따라 15 m까지 밀린다: 점 둘레 90 m의 도로 조각만 본다
  const near = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const rd of roadsOf(tx + a, tz + b)) for (let i = 0; i + 3 < rd.P.length; i += 2) {
    const ax = rd.P[i], az = rd.P[i + 1], dx = rd.P[i + 2] - ax, dz = rd.P[i + 3] - az, L2 = dx * dx + dz * dz || 1, [t, d] = seg(x, z, ax, az, dx, dz, L2);
    if (d < 90) near.push({ ax, az, dx, dz, L2, t, d, w: rd.w, c: rd.c });
  }
  let best = 29, ux = 0, uz = 0, fx = 0, fz = 0, rw = 0, rc = 0;
  for (const q of near) if (q.c >= 1 && q.c <= 4 && q.L2 > 1) {
    // 간선(c 1, 2)을 4 m 먼저 고른다. 간선이 없으면 시골,동네길(c 3 지방도급, 4 소로)
    const sc = q.d + (q.c > 2 ? 4 : 0);
    if (q.d < 25 && sc < best) { best = sc; const L = Math.sqrt(q.L2); ux = q.dx / L; uz = q.dz / L; fx = q.ax + q.dx * q.t; fz = q.az + q.dz * q.t; rw = q.w; rc = q.c; }
  }
  if (!ux && !uz) return 'noRoad';
  // 방향은 정류장 쪽이 왼쪽 법선 n = (-uz, ux)이 되게. 쉘터 가운데 = 가운데선 + n * (반폭 + 1.8 m: 연석 여유 1 + 쉘터 반깊이 0.8)
  if (-uz * (x - fx) + ux * (z - fz) < 0) { ux = -ux; uz = -uz; }
  const nx = -uz, nz = ux, off = rw / 2 + 1.8;
  let ok = null;
  for (const ds of [0, -1.5, 1.5, -3, 3, -4.5, 4.5, -6, 6, -7.5, 7.5, -9, 9, -12, 12, -15, 15]) {
    const cx = fx + ux * ds + nx * off, cz = fz + uz * ds + nz * off;
    if (FOOT.some(([u, v]) => near.some(q => seg(cx + ux * u + nx * v, cz + uz * u + nz * v, q.ax, q.az, q.dx, q.dz, q.L2)[1] < q.w / 2 + .6))) continue;
    ok = [cx, cz]; break;
  }
  return ok ? { x: ok[0], z: ok[1], tx: ux, tz: uz, c: rc } : 'roadOverlap';
}
