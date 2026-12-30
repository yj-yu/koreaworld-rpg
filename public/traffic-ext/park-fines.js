// 세워 둔 차의 주정차 위반: 어디가 위반이고 얼마인가. 언제 신고되는지는 park-watch.js.
//   구역(안전신문고 주민신고 6대 구역 가운데 놀이에서 아는 곳): 소화전 5 m, 어린이보호구역 길, 버스정류소 10 m, 신호 교차로 모퉁이와 횡단보도(신호 반폭 + 5 m), 인도(보도 면).
//     소화전은 거리에 그려진 것(propObstacles의 hydrant 상자)으로 잰다. 그 자리와, 모두 표지나 적색 노면표시가 있다고 보는 것은 추정.
//     일반 길가 주차(고정 CCTV, 단속 요원)는 놀이에서 차를 아무 데나 내리므로 넣지 않음(단순화)
//   과태료(도로교통법 시행령 별표 6): 승용은 승용차와 4톤 이하 화물차, 승합은 승합차, 4톤 넘는 화물차, 특수차. 어린이보호구역 값은 8~20시, 그 밖의 시간은 일반 값.
//     한 자리에 여러 구역이 겹치면 가장 비싼 하나만 낸다. 2시간 이상이면 1만 원 더 붙지만 놀이에서는 5분 만에 한 번 신고되므로 넣지 않음(단순화)
//   이륜차: 시행령에 과태료 기준이 없어 신고해도 나오지 않는다. 3만~9만 원을 물리는 개정안은 2026년 6~7월 입법예고 뒤 공포를 찾지 못해 넣지 않음(공포 6개월 뒤 시행)
//   전기차 충전구역(지방 충전소 칸, fuel-stations.js evNear PARK.ev m 안): 일반차를 세우면, 전기차라도 급속 1시간을 넘기면 10만 원
//     (환경친화적 자동차법, 서울시 미디어허브 2025 안내)
import { SCAM, SCAM_EXEMPT, edgeHere } from './school-cam.js';
export const PARK = { bus: 10, corner: 5, fire: 5, ev: 5, evFine: 100000,
  won: { car: { gen: 40000, fire: 80000, sz: 120000 }, bus: { gen: 50000, fire: 90000, sz: 130000 } } };
export const PARK_MSG = {
  sz: '🚫 어린이보호구역에 세운 차가 주민신고로 단속됐어요. 과태료 {w}원', fire: '🚫 소화전 옆 5 m 안에 세운 차가 주민신고로 단속됐어요. 과태료 {w}원',
  bus: '🚫 버스정류소 앞에 세운 차가 주민신고로 단속됐어요. 과태료 {w}원', cross: '🚫 교차로 모퉁이, 횡단보도에 세운 차가 주민신고로 단속됐어요. 과태료 {w}원',
  walk: '🚫 인도에 올려 세운 차가 주민신고로 단속됐어요. 과태료 {w}원',
  evBay: '🔌 전기차 충전구역에 일반차를 세워 과태료 {w}원이 나왔어요', evLong: '🔌 급속충전 구역에 1시간 넘게 세워 둬 과태료 {w}원이 나왔어요', spend: '주정차 위반 과태료',
};
/** 과태료 차종: 'car' | 'bus', 과태료가 없는 차(이륜차, 긴급차, 도로 차가 아닌 것)는 null */
export const parkClass = (kind = 'car', vid) => SCAM_EXEMPT.has(vid) || !PARK.won[kind] ? null : kind;
/** 차(가운데 x, z, 방위 yaw, 길이 len)에서 소화전까지 가장 가까운 거리. 차는 앞뒤로 긴 선분으로 본다. 없으면 Infinity */
export function hydrantGap(car, boxes = []) {
  const u = Math.sin(car.yaw || 0), v = Math.cos(car.yaw || 0), half = (car.len || 4.7) / 2;
  let best = Infinity;
  for (const b of boxes) {
    if (!b.hydrant) continue;
    const dx = (b.x0 + b.x1) / 2 - car.x, dz = (b.z0 + b.z1) / 2 - car.z, a = Math.max(-half, Math.min(half, dx * u + dz * v));
    best = Math.min(best, Math.hypot(dx - a * u, dz - a * v));
  }
  return best;
}
/** 차가 선 자리에 걸리는 구역 모두. ctx: src/traffic/index.js rwCtx, G: 교통 그래프(busStops [{x, z}], lights [[x, z, ..., 폭]]), C: 충돌면(streamer.collider) */
export function parkZones(ctx, G, car, C = globalThis.__game?.streamer?.collider) {
  const { x, z } = car, out = [], near = C?.nearbyProps?.({ x, z });
  if (near && hydrantGap(car, near) < PARK.fire) out.push('fire');
  if (C?.kindAt?.(x, z) === 2) return [...out, 'walk'];
  const e = edgeHere(ctx, x, z); if (!e) return []; // 길도 인도도 아니면(주차장, 마당) 소화전이 가까워도 넣지 않음(단순화)
  if (e.szR || e.sz) out.push('sz');
  if ((G?.busStops || []).some(b => Math.hypot(b.x - x, b.z - z) < PARK.bus)) out.push('bus');
  if ((G?.lights || []).some(L => Math.hypot(L[0] - x, L[1] - z) < (L[7] || 12) / 2 + PARK.corner)) out.push('cross');
  return out;
}
/** 구역 하나의 과태료(원). h: 게임 시각, cls: parkClass */
export function parkFine(zone, h, cls = 'car') {
  const w = PARK.won[cls], hh = ((h % 24) + 24) % 24;
  if (!w) return 0;
  return zone === 'fire' ? w.fire : zone === 'sz' && hh >= SCAM.day[0] && hh < SCAM.day[1] ? w.sz : w.gen;
}
/** 겹친 구역 가운데 가장 비싼 [구역, 원], 없으면 null */
export const worstZone = (zones, h, cls) => zones.map(k => [k, parkFine(k, h, cls)]).reduce((a, b) => (b[1] > (a?.[1] ?? 0) ? b : a), null);
