// 역에 서는 열차가 쓸 선로: 승강장에 바로 붙은 선로. findStops는 12 m 안에서 가장 긴 승강장을 고르므로 한 칸 건너 선로에도 자리를 준다.
//   run마다 역마다 가장 가까운 승강장과 그 틈(선로 가운데에서 승강장 끝까지)을 구해, 틈이 BESIDE m 안이면 붙은 선로로 본다.
import { crossCut } from './board-sites.js';
import { onRun } from './passes.js';
export const BESIDE = 3.6, MIN_LEN = 60, REACH = 12;
const { abs, max, min } = Math;

/** 선로 자리(at: onRun)에서 승강장 끝까지의 틈(m). 나란하지 않거나 테두리가 없으면 Infinity */
export function gapTo(p, at) {
  if (!p[6] || p[4] < MIN_LEN || abs(at.ux * p[2] + at.uz * p[3]) < .9) return Infinity;
  const dx = at.x - p[0], dz = at.z - p[1], t = dx * p[2] + dz * p[3], o = dz * p[2] - dx * p[3], m = p[4] / 2 - 5, c = crossCut(p[6], p[0], p[1], p[2], p[3], max(-m, min(m, t)));
  return c && abs(t) < p[4] / 2 + 5 ? max(o - c[1], c[0] - o) : Infinity;
}
/** 이 run이 역마다 설 자리. sites: findStops가 찾은 자리들. 더 가까운 승강장이 있으면 그 가운데로 바꾸고 틈을 적는다 */
export function berthsOf(r, sites, plats) {
  return sites.map(q => {
    let best = null;
    for (const p of plats) {
      if (!p[6] || Math.hypot(p[0] - q.x, p[1] - q.z) > 400) continue; const at = onRun(r, p[0], p[1]); if (at.d > REACH + 8) continue;
      const gap = gapTo(p, at); if (gap > -1 && gap < REACH && (!best || gap < best.gap - .3)) best = { ...q, s: at.s, x: p[0], z: p[1], len: p[4], gap };
    }
    return best || { ...q, gap: Infinity };
  });
}
/** 후보 [{ r }] 가운데 이 열차가 설 역(stops: 역 번호 집합)의 승강장에 붙은 선로만. 하나도 없으면 후보 그대로 */
export function besidePlatform(cands, stops) {
  if (!stops?.size) return cands;
  const ok = cands.filter(c => (c.r.calls || []).some(q => stops.has(q.station) && q.gap <= BESIDE)); return ok.length ? ok : cands;
}
