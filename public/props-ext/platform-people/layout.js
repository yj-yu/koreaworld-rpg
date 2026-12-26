// 승강장 위의 자리. 승강장 축 위의 거리 t와 축에서 옆으로 벗어난 거리 o로 생각하고, 세상 좌표는 toWorld로 바꾼다.
//   plat: railways.js가 넘긴 [cx, cz, ux, uz, 길이, 윗면 높이, 테두리(0.1 m)]. o의 부호는 board-sites.js crossCut과 같다.
import { crossCut } from '../timetable/board-sites.js';
export const EDGE = 1.35, LANE = 1.6, END = 4, MIN_W = 3, ZONE = 62;
const { min, max, abs, hypot } = Math;

export const toWorld = (p, t, o) => [p[0] + p[2] * t - p[3] * o, p[1] + p[3] * t + p[2] * o];
export const toPlat = (p, x, z) => { const dx = x - p[0], dz = z - p[1]; return [dx * p[2] + dz * p[3], dz * p[2] - dx * p[3]]; };
/** run 위 거리 s의 [x, z] */
export function onTrack(r, s) {
  const D = r.D; s = max(0, min(r.L, s)); let i = 1; while (i < D.length - 1 && D[i] < s) i++;
  const f = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), a = r.pts[i - 1], b = r.pts[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
/** t 자리에서 승강장의 [왼쪽 끝, 오른쪽 끝]. 끝에서 벗어나거나 좁으면 null */
export function span(p, t) {
  if (abs(t) > p[4] / 2 - END) return null;
  const c = crossCut(p[6], p[0], p[1], p[2], p[3], t); return c && c[1] - c[0] >= MIN_W ? c : null;
}
/** 선로가 승강장의 어느 편인지: o가 큰 쪽 1, 작은 쪽 -1 */
export function sideOf(p, r, s) { const [t, o] = toPlat(p, ...onTrack(r, s)), c = crossCut(p[6], p[0], p[1], p[2], p[3], max(-p[4] / 2 + END, min(p[4] / 2 - END, t))); return !c || o > (c[0] + c[1]) / 2 ? 1 : -1; }
/** 선로 쪽 끝에서 d m 안쪽의 o. 반대편 끝을 넘지 않는다 */
export function inside(p, side, t, d) { const c = span(p, t); if (!c) return null; const w = c[1] - c[0]; return side > 0 ? c[1] - min(d, w - .6) : c[0] + min(d, w - .6); }
/** 사람들이 지나는 줄: 가운데 기둥과 안내판을 비켜 선로 쪽으로 조금 치우친 자리 */
export function lane(p, side, t) { const c = span(p, t); if (!c) return null; const m = (c[0] + c[1]) / 2, room = (c[1] - c[0]) / 2 - EDGE; return m + side * min(LANE, max(0, room)); }
/** 걸을 만큼 넓은 자리 가운데 t에 가장 가까운 곳: 끝이 좁아지는 승강장에서는 가운데 쪽으로 물러난다 */
export function usable(p, t) { const m = p[4] / 2 - END - 1; t = max(-m, min(m, t)); for (let k = 0; k < 200 && !span(p, t); k++) t -= Math.sign(t) * min(2, abs(t)); return t; }
/** 드나드는 곳의 t: 역 건물에 가장 가까운 자리(계단 위치 자료가 없어 추정) */
export function exitAt(p, x, z) { return usable(p, toPlat(p, x, z)[0]); }

// 문이 있는 차: 객차(1, 3), 전동차(6, 7). 동력차와 기관차에는 타지 않는다. 문은 양 끝에서 1.1 m 안쪽
const DOORS = { 1: [1], 3: [-1, 1], 6: [-1, 1], 7: [-1, 1] };
/** 서 있는 열차의 문 앞 [{ t }], 승강장 밖의 문은 뺀다 */
export function doorsOf(train, p) {
  const out = [];
  for (const c of train.cars) for (const e of DOORS[c.part] || []) {
    const u = train.u - c.o + e * (c.L / 2 - 1.1), [t] = toPlat(p, ...onTrack(train.r, train.dir > 0 ? u : train.r.L - u)); if (span(p, t)) out.push({ t });
  }
  return out;
}
/** 기다리는 자리: 열차 가운데가 승강장 가운데에 서므로 그 둘레 ZONE m 안에 두세 명씩 무리 지어, 노란 선 안쪽에 */
export function waitSpots(p, side, n, rnd) {
  const out = [], z = min(ZONE, p[4] / 2 - END - 3);
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const g = Math.floor(i / 3), t = (rnd(g + 211) * 2 - 1) * z + (i % 3) * 1.1 + rnd(i) * .5, o = inside(p, side, t, EDGE + rnd(i + 97) * 1.1); if (o === null) continue;
    if (out.every(q => hypot(q.t - t, q.o - o) > .75)) out.push({ t, o });
  }
  return out;
}
