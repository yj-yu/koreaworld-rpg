// 승강장의 띠(칸마다 왼쪽 끝과 오른쪽 끝)를 철도 타일의 승강장 줄로: [테두리(0.1 m), 삼각형, 선로 쪽 변 '0101', 지붕, 고가, 추정 1]
import earcut from '../../src/earcut.js';
import { STEP } from './lanes.mjs';
export const EPS = .06;
const { abs, hypot, round } = Math;

/** 곧은 곳의 점을 덜어 낸다(라머, 더글러스, 포이커) */
export function thin(P, eps = EPS) {
  if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0, m = eps;
  for (let i = 1; i < P.length - 1; i++) { const d = abs((P[i][0] - a[0]) * (b[1] - a[1]) - (P[i][1] - a[1]) * (b[0] - a[0])) / L; if (d > m) { m = d; far = i; } }
  return far ? [...thin(P.slice(0, far + 1), eps).slice(0, -1), ...thin(P.slice(far), eps)] : [a, b];
}
export function rowOf(strip, axis, { roof, up }) {
  const { x, z, ux, uz } = axis, at = (k, o) => [x + ux * k * STEP - uz * o, z + uz * k * STEP + ux * o], left = thin(strip.c.map((c, i) => at(strip.k0 + i, c[0]))), right = thin(strip.c.map((c, i) => at(strip.k0 + i, c[1]))).reverse();
  // 도는 방향은 build-korea-railways.mjs와 같게(넓이 양수)
  let P = [...left, ...right], edge = [...left.map((_, i) => (i < left.length - 1 ? strip.l : 0)), ...right.map((_, i) => (i < right.length - 1 ? strip.r : 0))]; let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; });
  if (A < 0) { P = P.reverse(); edge = edge.reverse(); edge.push(edge.shift()); }
  return [P.flat().map(v => round(v * 10)), earcut(P.flat()), edge.join(''), roof ? 1 : 0, up ? 1 : 0, 1];
}
