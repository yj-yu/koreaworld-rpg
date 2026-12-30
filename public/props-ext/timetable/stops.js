// 열차가 실제로 서는 역만 멈추게 한다. 승강장 자리는 trains.js findStops가 찾은 것이고, 여기서는 그 자리가 어느 역인지와 서는 시간을 정한다.
export const STATION_R = 1500, WAIT = [40, 180], ENDS = 120;
const { hypot, min, max } = Math;

/** 이 자리에서 가장 가까운 역 번호(없으면 -1). stations: [[이름, x, z], ...] */
export function stationAt(stations, x, z, R = STATION_R) {
  let best = -1, bd = R;
  for (let i = 0; i < stations.length; i++) {
    const dx = stations[i][1] - x;
    if (Math.abs(dx) >= bd) continue;
    const dz = stations[i][2] - z;
    if (Math.abs(dz) >= bd) continue;
    const d = hypot(dx, dz);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
/** 불러온 타일에서 열차마다 서는 역: Map(열차 -> Map(역 -> { arr, wait })) */
export function callsOf(tiles) {
  const out = new Map();
  for (const t of tiles) for (const p of t.passes) for (let i = 0; i < p.calls.length; i += 3) {
    let m = out.get(p.train); if (!m) out.set(p.train, m = new Map());
    if (!m.has(p.calls[i])) m.set(p.calls[i], { arr: p.calls[i + 1], wait: p.calls[i + 2] });
  }
  return out;
}
/** 정차 시간(초). 시각표의 분 단위 차이에서 문 여닫는 시간만큼 줄이고, 출발역과 종착역은 ENDS초(추정) */
export function waitSec(call, end) { return end ? ENDS : min(WAIT[1], max(WAIT[0], call.wait * 60 - 15)); }
/** 이 열차가 run에서 설 자리 [{ q, dwell }] */
export function planOf(sites, calls, row) {
  if (!calls) return [];
  return sites.filter(q => calls.has(q.station)).map(q => ({ q, dwell: waitSec(calls.get(q.station), q.station === row[6] || q.station === row[7]) }));
}
