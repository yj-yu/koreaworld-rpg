// 작은 역의 역사 고르기: 역 점 둘레의 건물 가운데 선로 곁에 있고, 승강장과 선로 위에 걸치지 않고, 점에 가깝고, 너무 작지 않은 것.
//   전국 건물 타일에는 "역"이라는 표시가 없어 자리로 고른다(추정). 앞면은 선로 반대쪽으로 난 가장 긴 변이다.
// 건물 종류(src/korea-stream.js): 1 아파트, 2 집, 6 온실은 역사가 아니다. 3 일반, 4 큰 시설만 본다
export const USE = new Set([3, 4]);
export const NEAR = 80, TRACK = 32, MIN_A = 70, FRONT_MIN = 4;
const { abs, hypot, max, min, sqrt } = Math;

export const area = P => { let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return a / 2; };
export const centre = P => { let x = 0, z = 0; for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; } return [x / P.length * 2, z / P.length * 2]; };
export function segDist(x, z, a, b, c, d) { const dx = c - a, dz = d - b, l = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / l)); return hypot(x - a - dx * t, z - b - dz * t); }
export const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
/** 건물 테두리(꼭짓점과 변 가운데)에서 가장 가까운 선로까지. 선로가 안을 지나면 -1 */
export function trackDist(P, rails) {
  let best = Infinity;
  for (const [a, b, c, d] of rails) {
    if (inside((a + c) / 2, (b + d) / 2, P) || inside(a, b, P)) return -1;
    for (let i = 0, n = P.length; i < n; i += 2) { const j = (i + 2) % n; best = min(best, segDist(P[i], P[i + 1], a, b, c, d), segDist((P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2, a, b, c, d)); }
  }
  return best;
}
/** buildings: [{ P, kind, h, est, ... }]. 가장 역사다운 건물 { ...건물, A, track, d } 또는 null */
export function pickStation(x, z, buildings, rails) {
  let best = null;
  for (const b of buildings) {
    if (!USE.has(b.kind)) continue; const A = abs(area(b.P)), [cx, cz] = centre(b.P), d = hypot(cx - x, cz - z); if (A < MIN_A || d > NEAR + sqrt(A) / 2) continue;
    const track = trackDist(b.P, rails); if (track < 1.5 || track > TRACK) continue;
    // 가깝고 선로 곁일수록, 넓을수록(1,200 m²까지) 좋다
    const cost = d + track * 1.2 - 2.2 * sqrt(min(A, 1200)); if (!best || cost < best.cost) best = { ...b, A, track, d, cost };
  }
  return best;
}
/** 앞면으로 삼을 변 번호. 선로에서 멀어지는 쪽을 보고, 길고, 앞 CLEAR m가 다른 건물(blocks)에 막히지 않은 변 */
export const CLEAR = [2, 4, 7];
export function frontEdge(P, rails, blocks = [], ok = null) {
  const n = P.length / 2, s = area(P) > 0 ? 1 : -1; let best = -1, bv = -Infinity;
  const near = (x, z) => { let m = Infinity; for (const r of rails) m = min(m, segDist(x, z, ...r)); return m; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, L = hypot(dx, dz); if (L < FRONT_MIN || ok && !ok(i)) continue;
    const nx = dz / L * s, nz = -dx / L * s, mx = ax + dx / 2, mz = az + dz / 2, away = near(mx + nx * 6, mz + nz * 6) - near(mx, mz), shut = CLEAR.filter(d => [-.3, 0, .3].some(k => blocks.some(B => inside(mx + dx * k + nx * d, mz + dz * k + nz * d, B)))).length, v = min(L, 40) * (away / 6 + .15) - shut * 15; if (v > bv) { bv = v; best = i; }
  }
  return best;
}
/** 층수를 모르는 역사의 높이(추정). 600 m²까지 한 층, 그 위는 두 층, 넓은 새 역은 높은 두세 층 */
export const heightFor = A => (A < 600 ? 4.5 : A < 1500 ? 9 : A < 4000 ? 12 : 15);
// 높이를 모를 때 넣은 기본값(scripts/lower-estimated-heights.mjs 설명 참고). 추정 표시가 빠진 것도 이 값이면 추정으로 본다
export const GUESSES = new Set([26, 29.5, 33, 36.5]);
/** 고칠 높이 또는 null: 추정값이고 역사로 보기에 MARGIN m 넘게 높을 때만 낮춘다. 실측과 비슷한 추정은 건드리지 않는다 */
export const MARGIN = 5;
export function lowered(b) { const h = heightFor(b.A); return (b.est || GUESSES.has(b.h)) && b.h > h + MARGIN ? h : null; }
/** 꼭짓점이 거의 네모를 이루면 { x, z, ux, uz, hl 긴 반변, hw 짧은 반변, fill 채운 비율 } (긴 변 방향의 상자) */
export function boxOf(P) {
  let best = null; const n = P.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], L = hypot(dx, dz); if (L < 1) continue; const ux = dx / L, uz = dz / L; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < n; k += 2) { const a = P[k] * ux + P[k + 1] * uz, b = P[k + 1] * ux - P[k] * uz; a0 = min(a0, a); a1 = max(a1, a); b0 = min(b0, b); b1 = max(b1, b); }
    const S = (a1 - a0) * (b1 - b0); if (best && S >= best.S) continue; const a = (a0 + a1) / 2, b = (b0 + b1) / 2, long = a1 - a0 >= b1 - b0;
    best = { S, x: a * ux - b * uz, z: a * uz + b * ux, ux: long ? ux : -uz, uz: long ? uz : ux, hl: max(a1 - a0, b1 - b0) / 2, hw: min(a1 - a0, b1 - b0) / 2 };
  }
  best.fill = abs(area(P)) / best.S; return best;
}
/** 선로 위에 걸친 역사(선상역사): 선로 곁에서 못 찾았을 때 본다. 역 점에 가깝고 넓은 건물 가운데 선로가 지나가는 것 */
export const OVER_A = 700, OVER_NEAR = 60, OVER_H = 40; // 더 높으면 역사가 아니라 백화점이나 호텔이다
export function pickOver(x, z, buildings, rails) {
  let best = null;
  for (const b of buildings) {
    if (!USE.has(b.kind) || b.h > OVER_H) continue; const A = abs(area(b.P)); if (A < OVER_A) continue; const [cx, cz] = centre(b.P), d = max(0, hypot(cx - x, cz - z) - sqrt(A) / 2); if (d > OVER_NEAR || trackDist(b.P, rails) !== -1) continue;
    const cost = d - sqrt(min(A, 4000)) * .5; if (!best || cost < best.cost) best = { ...b, A, track: -1, d, cost };
  }
  return best;
}
/** 앞면 후보에서 선로에 걸린 변을 뺀다: 변 위와 앞 8 m까지 선로에서 4 m 넘게 떨어진 변인가 */
export function clearEdge(P, i, rails) {
  const n = P.length / 2, j = (i + 1) % n, s = area(P) > 0 ? 1 : -1, dx = P[2 * j] - P[2 * i], dz = P[2 * j + 1] - P[2 * i + 1], L = hypot(dx, dz), nx = dz / L * s, nz = -dx / L * s;
  return ![.2, .5, .8].some(f => [0, 4, 8].some(d => rails.some(r => segDist(P[2 * i] + dx * f + nx * d, P[2 * i + 1] + dz * f + nz * d, ...r) < 4)));
}
