// 역사를 세울 자리. 고가역은 고가 아래 역 점 앞에, 지상역은 바깥 선로 옆 빈터 가운데 역 점과 길에 가까운 곳에. 자리, 크기, 높이는 추정이다.
import { STEP } from '../regional-platforms/lanes.mjs';
// 크기 [선로 방향 m, 깊이 m, 높이 m]: 고가 아래, 큰 역, 작은 역, 승강장만 있던 간이역
export const SIZE = { under: [38, 20, 3.5], large: [34, 13, 7.5], small: [19, 9, 4.5], halt: [9, 5, 3.5] };
export const OUT = [8.5, 11, 14, 18, 22, 27], ALONG = [0, 10, -10, 20, -20, 32, -32, 45, -45, 60, -60];
const { abs, max, min } = Math;
export const at = (axis, t, o) => [axis.x + axis.ux * t - axis.uz * o, axis.z + axis.uz * t + axis.ux * o];
export const rect = (axis, t, o, L, D) => [[-L / 2, -D / 2], [L / 2, -D / 2], [L / 2, D / 2], [-L / 2, D / 2]].flatMap(([a, b]) => at(axis, t + a, o + b));
/** 네모 안의 점들(2.5 m 간격, 가장자리 포함) */
export function cover(axis, t, o, L, D, gap = 0) { const out = [], a = L + 2 * gap, b = D + 2 * gap, n = Math.ceil(a / 2.5), m = Math.ceil(b / 2.5); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) out.push(at(axis, t - a / 2 + a * i / n, o - b / 2 + b * j / m)); return out; }

/** 고가 아래: 역 점 자리의 선로들 가운데 */
export function under(axis, lanes) { const O = lanes.map(l => l.o.get(0)).filter(o => abs(o) < 26), [L, D, h] = SIZE.under; return { P: rect(axis, 0, (min(...O) + max(...O)) / 2, L, D), h }; }
/** 지상: free(점들)이 참인 첫 좋은 자리. road(x, z) = 가장 가까운 길까지 */
export function beside(axis, lanes, size, free, road) {
  const [L, D, h] = size; let best = null;
  for (const dir of [-1, 1]) for (const t of ALONG) {
    const k = Math.round(t / STEP), O = lanes.map(l => l.o.get(k)).filter(o => o !== undefined); if (!O.length) continue; const edge = dir > 0 ? max(...O) : min(...O);
    for (const d of OUT) { const o = edge + dir * (d + D / 2); if (abs(o) > 75) break; const cost = abs(t) * .7 + abs(o) + 1.2 * min(90, road(...at(axis, t, o + dir * D / 2))); if (best && cost >= best.cost) continue; if (free(cover(axis, t, o, L, D, 1.5))) best = { P: rect(axis, t, o, L, D), h, cost }; }
  }
  return best;
}
