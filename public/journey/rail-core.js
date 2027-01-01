// 지방 철도 여행 카드,철도 여행자 도장 판정 (DOM 없음, node 테스트 가능)
// data: rail-data.js 의 RAIL_DATA(역, 노선, 초 단위 누적 추정 시간), toXZ(lat, lon) → [x, z], saved: 도장 저장 객체(.rail 을 씀)
// trip: 직행 또는 환승 한 번. 역 밖에서는 40 km 안의 직행 출발역을 우선한다.
// stamp(x, z): 역 250 m 안에 처음 오면 그 역 도장, 노선 완성, 전체 완성
import { planRailTrip, twoChanges } from './rail-route.js';
import { eachRailPoint } from './rail-points.js';
export const ARRIVE_R = 800, STAMP_R = 250, JUMP_M = 15e3, FROM_MAX = 40e3;

// Only station signs beyond the journey exit radius. These are station centres
// in data/small-stations.json (Korail via korean-train-stats, CC BY 4.0).
// [name, reviewed exit x/z, platform x/z]. Disable stale pairs if a pin moves
// or a caller uses another projection. No extra fetch in the stamp poll.
const platformStamps = [
  ['수서', 10897, 8821, 11162, 9009],
  ['서원주', 75796, 24043, 76017, 24198],
  ['동백산', 181480, 46119, 181443, 45667],
  ['사상', 177159, 266733, 177445, 266713],
  ['삼례', 7588, 184155, 7747, 184454],
];

const matchesExit = (s, point) => s.name === point[0] && Math.round(s.x) === point[1] && Math.round(s.z) === point[2];
const d2 = (s, x, z) => (s.x - x) ** 2 + (s.z - z) ** 2;

// A saved itinerary can revisit an already stamped station. Check the
// current position without writing to the stamp book or relying on its age.
export function atRailStation(station, position) {
  if (d2(station, position.x, position.z) < STAMP_R ** 2) return true;
  for (const point of platformStamps) {
    if (matchesExit(station, point)) return d2(position, point[3], point[4]) < STAMP_R ** 2;
  }
  return false;
}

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
  // Stamp-only visits do not need a trip index. Build it once on the
  // first actual journey, preserving indexOf's first stop on a loop.
  let indexed = false;
  function indexLines() {
    // Collisions beyond 32 services only trigger an extra exact lookup.
    // Never use a shared bit alone as proof of a transfer.
    const positions = new Uint8Array(lines.filter(l => l.st.length <= 255).length * stations.length);
    for (let i = 0; i < lines.length; i++) lines[i].bit = 1 << (i & 31);
    let start = 0;
    for (const l of lines) {
      l.changes = 0;
      const position = l.position = l.st.length <= 255
        ? positions.subarray(start, start + stations.length) : new Uint32Array(stations.length);
      if (l.st.length <= 255) start += stations.length;
      for (let i = 0; i < l.st.length; i++) {
        const id = l.st[i].i;
        for (const other of l.st[i].lines) l.changes |= other.bit;
        if (!position[id]) position[id] = i + 1;
      }
    }
    indexed = true;
  }
  // Most regional stops have just one service. Compact the append buffers
  // once the network is linked, preserving station and service order.
  const single = new Map();
  for (const station of stations) {
    if (station.lines.length !== 1) {
      station.lines = station.lines.slice();
      continue;
    }
    const line = station.lines[0];
    if (!single.has(line)) single.set(line, [line]);
    station.lines = single.get(line);
  }
  // Sorted references keep the twice-per-second stamp poll local even as
  // the network grows. Preserve the original order for saved station IDs.
  const byX = stations.slice();
  for (const point of platformStamps) {
    const station = stations.find(s => matchesExit(s, point));
    if (station) byX.push({ x: point[3], z: point[4], station });
  }
  byX.sort((a, b) => a.x - b.x);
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
      if (byX[i].station) continue; // Boarding and arrival use the journey exits.
      const distance = d2(byX[i], x, z);
      if (distance <= best) { found = byX[i]; best = distance; }
    }
    return found;
  }
  function trip(fx, fz, tx, tz, target) {
    if ((tx - fx) ** 2 + (tz - fz) ** 2 < JUMP_M ** 2) return null;
    const b = arrival(tx, tz);
    if (!b) return null;
    if (!indexed) indexLines();
    const origin = arrival(fx, fz);
    if (origin) {
      const simple = planRailTrip(origin, b, data);
      if (simple || !target || origin === b) return simple;
      // Only a verified station-to-station move can use two changes.
      // Never infer a third train for a 40 km feeder or a nearby map pin.
      if (arrival(target[4], target[5]) !== b) return null;
      return twoChanges(origin, b, data);
    }
    let best = null, bd = Infinity;
    for (const l of b.lines) for (const a of l.st) if (a !== b) { const d = d2(a, fx, fz); if (d < bd) { bd = d; best = a; } }
    if (best && bd <= FROM_MAX ** 2) return planRailTrip(best, b, data);

    // No nearby direct departure. Search only nearby exits for a feeder
    // sharing a station with a destination line. Keep the same access limit
    // even when the nearest station has no usable connection.
    let boarding = null, distance = FROM_MAX ** 2;
    for (let i = lowerBound(fx - FROM_MAX); i < byX.length && byX[i].x <= fx + FROM_MAX; i++) {
      const candidate = byX[i];
      if (candidate.station || candidate === b) continue;
      const d = d2(candidate, fx, fz);
      if (d > distance || (d === distance && boarding && candidate.i > boarding.i)) continue;
      if (!connects(candidate, b)) continue;
      boarding = candidate;
      distance = d;
    }
    return boarding && planRailTrip(boarding, b, data);
  }

  // Older teleports have no requested destination. Preserve their original
  // one-change limit. A longer trip needs a matching target and landing,
  // and must start at a station, never the 40 km feeder search radius.
  function travel(tp, x, z) {
    const [fx, fz, , kind, tx, tz] = tp;
    const confirmed = kind === 'travel' && Number.isFinite(tx) && Number.isFinite(tz);
    return trip(fx, fz, x, z, confirmed ? tp : null);
  }

  // Check reachability without building cards or a persistent reverse index.
  // Only the winning origin needs timing and interchange selection.
  function connects(a, b) {
    for (const left of a.lines) for (const stop of left.st) {
      if (stop.lines.length < 2) continue;
      for (const right of b.lines) if (right.position[stop.i]) return true;
    }
    return false;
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
      const point = byX[i], s = point.station || point;
      if (d2(point, x, z) < STAMP_R ** 2 && !S[s.name]) {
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

  return { stations, lines, trip, travel, stamp, progress, lineProgress, nextOnLine, get saved() { return S; } };
}
