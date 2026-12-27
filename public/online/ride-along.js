// 남의 차에 같이 타기 (번들 밖 모듈): 같은 채널의 누구 차든 서 있으면 다가가서 E로 탄다. 친구인지는 따지지 않는다.
// 자동차, 오토바이, 배, 비행기와 헬기가 모두 되고, 빈자리가 있어야 한다. 공항에서 정해진 시각에 뜨는 여객기는 좌석표가 따로 있다(aircrew.js).
const { hypot, cos, sin, abs } = Math;
export const SLOW = 1.5, HIGH = 3;      // 이보다 빠르면 탈 수 없다(m/s). 땅에서 이보다 높이 떠 있으면 내릴 수 없다(m)

/** 차에서 본 내 자리: 차체에서 떨어진 거리(m). 차 안이면 0 */
export function gap(e, spec, x, z) {
  const dx = x - e.x, dz = z - e.z, s = sin(e.yaw), c = cos(e.yaw), side = abs(dx * c - dz * s), ahead = abs(dx * s + dz * c);
  return hypot(Math.max(0, side - (spec?.width || 1.9) / 2), Math.max(0, ahead - (spec?.length || 4.6) / 2));
}
/** 탈 수 있는 차 가운데 가장 가까운 것 */
export function nearest(peers, P, { specOf, room, reach = 3 }) {
  let best = null, bd = reach;
  for (const e of peers) {
    if (e.mode !== 'd' && e.mode !== 'a' || e.flight || !e.has || !e.car || hypot(e.vx, e.vz) > SLOW || hypot(e.x - P.x, e.z - P.z) > 40) continue;
    const d = gap(e, specOf(e), P.x, P.z); if (d >= bd || abs(e.y - P.y) > 3 || room(e) < 1) continue;
    bd = d; best = e;
  }
  return best && { e: best, d: bd };
}
/** 내릴 자리: 차 오른쪽 옆. 앞은 (-sin, -cos)이므로 오른쪽은 (cos, -sin) */
export const beside = (e, spec) => { const d = (spec?.width || 1.9) / 2 + 1.1; return { x: e.x + cos(e.yaw) * d, z: e.z - sin(e.yaw) * d }; };
