// 출발 안내판을 세울 자리: 사는 자리에서 가까운 승강장마다 하나, 가운데에서 조금 비켜 승강장 폭 한가운데.
//   너무 좁거나(MIN_W) 짧은 승강장, 역 점에서 먼 승강장에는 세우지 않는다. 자리와 크기는 추정이다.
export const SHOW_R = 220, MIN_W = 3.4, MIN_L = 60, SHIFT = 9, MAX_BOARDS = 3, FROM_STATION = 500;
const { hypot, min, max } = Math;

/** 승강장 테두리 pp(0.1 m)를 축 위 t 자리에서 가로로 자른 [왼쪽, 오른쪽] 거리. 자르지 못하면 null */
export function crossCut(pp, cx, cz, ux, uz, t) {
  const n = pp.length / 2, o = [], P = i => { const x = pp[2 * i] / 10 - cx, z = pp[2 * i + 1] / 10 - cz; return [x * ux + z * uz, z * ux - x * uz]; };
  for (let i = 0; i < n; i++) { const [a, p] = P(i), [b, q] = P((i + 1) % n); if ((a > t) !== (b > t)) o.push(p + (q - p) * (t - a) / (b - a)); }
  return o.length > 1 ? [min(...o), max(...o)] : null;
}
/** plats: railways.js의 [cx, cz, ux, uz, 길이, 윗면 높이, 테두리]. -> [{ x, y, z, ux, uz, w }] 가까운 순 */
export function boardSites(plats, px, pz, station) {
  const out = [];
  for (const [cx, cz, ux, uz, len, y, pp] of plats) {
    if (!pp || len < MIN_L || hypot(cx - px, cz - pz) > SHOW_R + len / 2 || hypot(cx - station.x, cz - station.z) > FROM_STATION) continue;
    const cut = crossCut(pp, cx, cz, ux, uz, SHIFT); if (!cut || cut[1] - cut[0] < MIN_W) continue;
    const m = (cut[0] + cut[1]) / 2, x = cx + ux * SHIFT - uz * m, z = cz + uz * SHIFT + ux * m, d = hypot(x - px, z - pz);
    if (d < SHOW_R) out.push({ x, y, z, ux, uz, w: cut[1] - cut[0], d });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, MAX_BOARDS);
}
