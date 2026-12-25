// 경찰서, 지구대, 소방서, 응급실 병원의 건물 표(data/base-buildings/<지역>.json) 읽기. 번들 밖 모듈.
// 표는 scripts/fit-base-buildings.mjs가 만든다. 한 줄: { k 종류, n 이름, x, z 거점 자리, m 방식(MODE), f 층, h 처마 높이(m), e 정면 벽 번호, p 바닥 윤곽(x, z에서 잰 m), r 정면에서 길까지 m, est 추정, lot 빼야 할 윤곽의 상자(넷씩 여러 개) }
// 쓰는 곳 둘: app-ext/korea-stream.js가 서울 밖 칸을 지을 때 fitBases로 그 건물의 종류와 높이를 맞추고 지도에 없던 건물을 더한다(그래서 충돌, 멀리서 보이는 모습, 나무와 주차 칸이 저절로 맞는다).
//   traffic-ext/base-buildings.js가 가까운 건물에 외벽, 간판, 차고, 현관을 입힌다.
import { regionsNear } from './bases.js';
export const MODE = { wall: 0, fresh: 1, model: 2, part: 3, none: 4 };
/** 이 칸(500 m)의 건물이 들어 있을 수 있는 표의 이름들 */
export const tablesFor = (x, z, O) => regionsNear(x, z, O, 800).map(r => r.id);
/** 읽은 표를 500 m 칸으로 나눈다: 'tx,tz' -> 줄들. box: 윤곽의 상자 */
export function indexRows(rows) {
  const M = new Map();
  for (const r of rows) {
    if (!r.p || r.m === MODE.part) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < r.p.length; i += 2) { x0 = Math.min(x0, r.p[i]); x1 = Math.max(x1, r.p[i]); z0 = Math.min(z0, r.p[i + 1]); z1 = Math.max(z1, r.p[i + 1]); }
    const q = { r, x0: x0 + r.x, z0: z0 + r.z, x1: x1 + r.x, z1: z1 + r.z };
    if (r.lot) q.lot = r.lot.map((v, i) => v + (i % 2 ? r.z : r.x)); const L = q.lot || [q.x0, q.z0, q.x1, q.z1], l = Math.min(...L.filter((_, i) => i % 4 === 0)), t = Math.min(...L.filter((_, i) => i % 4 === 1)), R = Math.max(...L.filter((_, i) => i % 4 === 2)), B = Math.max(...L.filter((_, i) => i % 4 === 3));
    for (let a = Math.floor(Math.min(l, q.x0) / 500); a <= Math.floor(Math.max(R, q.x1) / 500); a++) for (let b = Math.floor(Math.min(t, q.z0) / 500); b <= Math.floor(Math.max(B, q.z1) / 500); b++) { const k = a + ',' + b; (M.get(k) || M.set(k, []).get(k)).push(q); }
  }
  return M;
}
const boxOf = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
/** 새 건물 줄(이 칸에 가운데가 든 것)을 칸의 건물 목록에 넣는 모양으로 */
export const freshIn = (list, tx, tz) => (list || []).filter(q => q.r.m === MODE.fresh && Math.floor((q.x0 + q.x1) / 1000) === tx && Math.floor((q.z0 + q.z1) / 1000) === tz)
  .map(q => ({ h: q.r.h, k: 4, hEst: 1, base: q.r, pts: q.r.p.map((v, i) => v + (i % 2 ? q.r.z : q.r.x)), x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1, cx: (q.x0 + q.x1) / 2, cz: (q.z0 + q.z1) / 2, score: 1e9 }));
/** 고른 건물의 종류를 공공(4)으로, 높이를 표의 높이로. paint(b): 지붕 색과 유리 표시를 지운다. 가게 간판과 유리 외벽이 사라지고 상한에 걸려 빠지지 않는다 */
export function fitBases(list, blds, paint) {
  // lot: 지도의 "건물"이 사실 터 전체의 윤곽이거나, 고른 건물 위에 겹친 다른 윤곽인 곳. 그 덩어리를 뺀다
  for (const q of list || []) for (let j = 0; j < (q.lot?.length || 0); j += 4) { const i = blds.findIndex(b => !b.base && boxOf(b.pts).every((v, k) => Math.abs(v - q.lot[j + k]) < .6)); if (i >= 0) blds.splice(i, 1); }
  if (list?.length) for (const b of blds) {
    if (b.base) continue; const [x0, z0, x1, z1] = boxOf(b.pts);
    const q = list.find(q => Math.abs(q.x0 - x0) < .6 && Math.abs(q.z0 - z0) < .6 && Math.abs(q.x1 - x1) < .6 && Math.abs(q.z1 - z1) < .6);
    if (q) { b.k = 4; b.h = q.r.h; b.score = 1e9; b.base = q.r; paint(b); }
  }
}

/** 서울 칸: 줄의 윤곽과 상자가 같은 건물의 종류와 높이를 워커로 보낼 사본에 바로 고쳐 쓴다(가게 앞면, 차양, 튀어나온 간판이 생기지 않는다). 찾은 수를 센다.
 * 형식은 src/chunk-decode.js decodeChunk와 같다: 항목 머리 [높이 2, 종류, 표시, 점 수 2]에 점. 'SEO3'(배포판)은 머리를 바이트 자리별로 앞에 모으고 점은 차이의 가변 길이 정수 */
export function fitChunk(buf, list) {
  if (!list?.length) return 0;
  const v = new DataView(buf), packed = v.getUint8(3) === 51, n = v.getUint16(10, true), all = n + v.getUint16(12, true), ox = v.getInt16(6, true) * 500 + 250, oz = v.getInt16(8, true) * 500 + 250; if (v.getUint8(3) === 50) return 0;
  const want = list.map(r => { const [a, b, c, d] = boxOf(r.p); return [a + r.x, b + r.z, c + r.x, d + r.z]; }), vary = () => { let z = 0, s = 1, c; do { c = v.getUint8(o++); z += (c & 127) * s; s *= 128; } while (c & 128); return z >> 1 ^ -(z & 1); };
  let o = packed ? 20 + 6 * all : 20, fx = 0, fz = 0, hit = 0;
  for (let i = 0; i < n; i++) {
    const at = packed ? f => 20 + f * all + i : (a => f => a + f)(o), m = v.getUint8(at(4)) | v.getUint8(at(5)) << 8; if (!packed) o += 6; let x = fx, z = fz, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let j = 0; j < m; j++) { if (packed) { x += vary(); z += vary(); if (!j) { fx = x; fz = z; } } else { x = v.getInt16(o, true); z = v.getInt16(o + 2, true); o += 4; } if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const k = want.findIndex(w => Math.abs(ox + x0 / 10 - w[0]) < .7 && Math.abs(oz + z0 / 10 - w[1]) < .7 && Math.abs(ox + x1 / 10 - w[2]) < .7 && Math.abs(oz + z1 / 10 - w[3]) < .7); if (k < 0) continue;
    const h = Math.round(list[k].h * 10); v.setUint8(at(0), h & 255); v.setUint8(at(1), h >> 8); v.setUint8(at(2), 4 | v.getUint8(at(2)) & 128); v.setUint8(at(3), v.getUint8(at(3)) & 253); hit++;
  }
  return hit;
}
/** 새 건물(m 1)을 서울 칸의 건물 목록 끝에 더한 사본. 두 형식 모두. SEO3에서는 다음 항목(첫 길)의 첫 점이 앞 항목과의 차이라 그것도 고친다 */
export function addToChunk(buf, list) {
  const v = new DataView(buf), u = new Uint8Array(buf), kind = v.getUint8(3), packed = kind === 51, n = v.getUint16(10, true), all = n + v.getUint16(12, true), ox = v.getInt16(6, true) * 500 + 250, oz = v.getInt16(8, true) * 500 + 250;
  if (!list.length || kind === 50) return buf;
  const zz = d => { let z = d < 0 ? -2 * d - 1 : 2 * d; const b = []; while (z >= 128) { b.push(z & 127 | 128); z = Math.floor(z / 128); } b.push(z); return b; }, heads = [], tail = [];
  let o = packed ? 20 + 6 * all : 20, fx = 0, fz = 0, nx = 0, nz = 0;
  const vary = () => { let z = 0, s = 1, c; do { c = u[o++]; z += (c & 127) * s; s *= 128; } while (c & 128); return z >> 1 ^ -(z & 1); };
  for (let i = 0; i < n; i++) if (packed) { const m = u[20 + 4 * all + i] | u[20 + 5 * all + i] << 8; for (let j = 0; j < m; j++) { const a = vary(), b = vary(); if (!j) { fx += a; fz += b; } } } else o += 6 + v.getUint16(o + 4, true) * 4;
  const cut = o; if (packed && all > n) { nx = fx + vary(); nz = fz + vary(); }
  for (const r of list) {
    const P = r.p.map((a, i) => Math.round((a + (i % 2 ? r.z - oz : r.x - ox)) * 10)), h = Math.round(r.h * 10), m = P.length / 2, H = [h & 255, h >> 8, 4 | 128, 4 << 2, m & 255, m >> 8]; if (packed) heads.push(H); else tail.push(...H);
    let px = fx, pz = fz; for (let j = 0; j < m; j++) { const x = P[j * 2], z = P[j * 2 + 1]; if (packed) tail.push(...zz(x - px), ...zz(z - pz)); else tail.push(x & 255, x >> 8 & 255, z & 255, z >> 8 & 255); px = x; pz = z; } fx = P[0]; fz = P[1];
  }
  if (packed && all > n) tail.push(...zz(nx - fx), ...zz(nz - fz));
  const out = [u.subarray(0, 20)]; if (packed) { for (let q = 0; q < 6; q++) out.push(u.subarray(20 + q * all, 20 + q * all + n), Uint8Array.from(heads, H => H[q]), u.subarray(20 + q * all + n, 20 + (q + 1) * all)); out.push(u.subarray(20 + 6 * all, cut)); } else out.push(u.subarray(20, cut));
  out.push(Uint8Array.from(tail), u.subarray(o)); const W = new Uint8Array(out.reduce((a, b) => a + b.length, 0)); let w = 0; for (const b of out) { W.set(b, w); w += b.length; } new DataView(W.buffer).setUint16(10, n + list.length, true); return W.buffer;
}
/** src/streamer.js가 서울 칸을 짓기 전에 부른다: (tx, tz, 사본) -> 사본 */
export async function seoulFit(url) {
  const M = new Map(); for (const r of (await (await fetch(url)).json()).rows) if (r.s) { const k = r.s[0] + ',' + r.s[1]; (M.get(k) || M.set(k, []).get(k)).push(r); }
  return (tx, tz, buf) => { const L = M.get(tx + ',' + tz); if (!L) return buf; fitChunk(buf, L.filter(r => r.m !== MODE.fresh)); return addToChunk(buf, L.filter(r => r.m === MODE.fresh)); };
}
