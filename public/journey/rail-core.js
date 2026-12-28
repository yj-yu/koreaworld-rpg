// 지방 철도 여행 카드,철도 여행자 도장 판정 (DOM 없음, node 테스트 가능)
// data: rail-data.js 의 RAIL_DATA(역, 노선, 초 단위 누적 추정 시간), toXZ(lat, lon) → [x, z], saved: 도장 저장 객체(.rail 을 씀)
// trip: 역에서 출발하면 직행 또는 환승 한 번. 역 밖에서는 기존 직행 노선 추정만 적용.
// stamp(x, z): 역 250 m 안에 처음 오면 그 역 도장, 노선 완성, 전체 완성
import { planRailTrip } from './rail-route.js';
import { eachRailPoint } from './rail-points.js';
export const ARRIVE_R = 800, STAMP_R = 250, JUMP_M = 15e3, FROM_MAX = 40e3;

export function createRailCore(data, toXZ, saved) {
  if (!saved.rail || typeof saved.rail !== 'object' || Array.isArray(saved.rail)) saved.rail = {};
  const S = saved.rail;
  const stations = new Array(data.stations.length);
  eachRailPoint(data, (name, la, lo, i) => {
    const [x, z] = toXZ(la, lo);
    stations[i] = { i, name, x, z, lines: [] };
  });
  const lines = data.lines.map(([id, name, st, seconds]) => ({ id, name, seconds, st: st.map(i => stations[i]) }));
  for (const l of lines) for (const s of l.st) s.lines.push(l);
  // Most regional stops have just one service. Compact the append buffers
  // once the network is linked, preserving station and service order.
  for (const station of stations) station.lines = station.lines.slice();
  const d2 = (s, x, z) => (s.x - x) ** 2 + (s.z - z) ** 2;
  // Sorted references keep the twice-per-second stamp poll local even as
  // the network grows. Preserve the original order for saved station IDs.
  const byX = stations.slice().sort((a, b) => a.x - b.x);
  function lowerBound(x) {
    let lo = 0, hi = byX.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (byX[mid].x < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function arrival(x, z) {
    let found = null, best = ARRIVE_R ** 2;
    for (let i = lowerBound(x - ARRIVE_R); i < byX.length && byX[i].x <= x + ARRIVE_R; i++) {
      const distance = d2(byX[i], x, z);
      if (distance <= best) { found = byX[i]; best = distance; }
    }
    return found;
  }
  function trip(fx, fz, tx, tz) {
    if ((tx - fx) ** 2 + (tz - fz) ** 2 < JUMP_M ** 2) return null;
    const b = arrival(tx, tz);
    if (!b) return null;
    const origin = arrival(fx, fz);
    if (origin) return planRailTrip(origin, b, data);
    let best = null, bd = Infinity;
    for (const l of b.lines) for (const a of l.st) if (a !== b) { const d = d2(a, fx, fz); if (d < bd) { bd = d; best = a; } }
    if (!best || bd > FROM_MAX ** 2) return null;
    return planRailTrip(best, b, data);
  }

  function tally(list) {
    let got = 0;
    for (const s of list) if (S[s.name]) got++;
    return { got, n: list.length };
  }
  const lineProgress = l => tally(l.st);
  const progress = () => tally(stations);
  function stamp(x, z, now = Date.now()) {
    const ev = { stamped: [], lines: [], complete: false };
    for (let i = lowerBound(x - STAMP_R); i < byX.length && byX[i].x < x + STAMP_R; i++) {
      const s = byX[i];
      if (d2(s, x, z) < STAMP_R ** 2 && !S[s.name]) {
        S[s.name] = now || 1;
        ev.stamped.push(s);
      }
    }
    if (!ev.stamped.length) return ev;
    for (const l of lines) if (ev.stamped.some(s => s.lines.includes(l)) && lineProgress(l).got === l.st.length) ev.lines.push(l);
    ev.complete = progress().got === stations.length;
    return ev;
  }
  // 이 노선에서 아직 도장 없는 역 중 (x, z)에 가장 가까운 곳
  function nextOnLine(l, x, z) {
    let best = null, min = Infinity;
    for (const s of l.st) {
      const distance = d2(s, x, z);
      if (distance < min && !S[s.name]) {
        best = s;
        min = distance;
      }
    }
    return best;
  }

  return { stations, lines, trip, stamp, progress, lineProgress, nextOnLine, get saved() { return S; } };
}
