// 충청권 변환기가 같이 쓰는 것: 노선이 지나는 길(좌표 줄)에서 길가 정류장을 차례대로 뽑는다. 결과는 추정(est: stops)이다.
// Shared by the Chungcheong converters: ordered stops beside a route's real path. The result is an estimate.
import { xz } from '../../lib/korea-cells.mjs';
import { key, nationalStops } from '../lib.mjs';

const CELL = 200;
let grid;
function near(x, z) {
  if (!grid) {
    grid = new Map();
    for (const s of nationalStops()) if (s.lat > 35.7 && s.lat < 37.4 && s.lon > 125.8 && s.lon < 128.8) {
      const p = xz(s.lon, s.lat), k = Math.floor(p[0] / CELL) + ',' + Math.floor(p[1] / CELL);
      if (!grid.has(k)) grid.set(k, []);
      const L = grid.get(k);
      // 두 기관이 같은 정류장을 따로 적은 것은 하나로
      if (!L.some(([o, q]) => key(o.name) === key(s.name) && Math.hypot(q[0] - p[0], q[1] - p[1]) < 8)) L.push([s, p]);
    }
  }
  return grid.get(x + ',' + z) || [];
}
const R = 28, LEFT = 4;
/** path: [[경도, 위도], ...] 다니는 방향대로. 지나는 정류장 [{ s, at(m), off(m, 오른쪽이 +) }] */
export function along(path) {
  const P = path.map(([lo, la]) => xz(lo, la)), hits = new Map(); let at = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < .3) continue;
    for (let a = Math.floor((Math.min(ax, bx) - R) / CELL); a <= Math.floor((Math.max(ax, bx) + R) / CELL); a++) for (let b = Math.floor((Math.min(az, bz) - R) / CELL); b <= Math.floor((Math.max(az, bz) + R) / CELL); b++) for (const [s, [x, z]] of near(a, b)) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))), d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); if (d > R) continue;
      const off = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / L >= 0 ? d : -d, q = { s, at: at + t * L, d, off };
      if (!hits.has(s)) hits.set(s, []);
      const H = hits.get(s), o = H.find(h => Math.abs(h.at - q.at) < 150);
      if (!o) H.push(q); else if (d < o.d) Object.assign(o, q);
    }
    at += L;
  }
  const all = [...hits.values()].flat().sort((a, b) => a.at - b.at), pass = q => all.filter(o => o !== q && Math.abs(o.at - q.at) < 300 && key(o.s.name) === key(q.s.name));
  // 가는 방향의 오른쪽 정류장만. 길 왼쪽에 있는 것은 건너편 짝이 없을 때만 (외길 종점, 한쪽에만 세운 시골 정류장)
  const keep = all.filter(q => q.off >= -LEFT || q.d < 13 && !pass(q).some(o => o.off >= -LEFT) && ![...hits.keys()].some(o => o !== q.s && key(o.name) === key(q.s.name) && Math.hypot((o.lat - q.s.lat) * 111e3, (o.lon - q.s.lon) * 89e3) < 200));
  const out = [];
  for (const q of keep) {
    const p = out.at(-1);
    if (p && (p.s === q.s || key(p.s.name) === key(q.s.name) && q.at - p.at < 200)) { if (q.d < p.d && q.off >= -LEFT) out[out.length - 1] = q; continue; }
    out.push(q);
  }
  return { hits: out, length: at };
}
/** 차례에서 기점부터 가장 먼 곳: 왕복 노선이 돌아서는 자리 */
export function turnOf(stops) {
  let far = 0, at = 0; const [a] = stops;
  stops.forEach((s, i) => { const d = Math.hypot(s.lat - a.lat, (s.lon - a.lon) * .8); if (d > far) { far = d; at = i; } });
  return at;
}
/** 거리와 정류장 수에서 하루 횟수: 운행 시간 / 간격 + 1 */
export const runsOf = (first, last, gap) => { const m = t => +t.slice(0, 2) * 60 + +t.slice(3); return Math.max(1, Math.round((m(last) - m(first)) / gap) + 1); };
let dense;
/** 정류장 둘레 400 m 안의 정류장 수 */
function around(s) {
  near(0, 0); dense ||= new Map();
  if (!dense.has(s)) { const [x, z] = xz(s.lon, s.lat), a = Math.floor(x / CELL), b = Math.floor(z / CELL); let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) n += near(a + i, b + j).filter(([, q]) => Math.hypot(q[0] - x, q[1] - z) < 400).length; dense.set(s, n); }
  return dense.get(s);
}
/**
 * 공개된 시간이 없는 노선의 첫차, 막차, 횟수를 정한다(추정: est에 runs, hours). 같은 충청권에서 시간이 공개된 세종과 아산의 배차를 본떴다:
 * 정류장이 드문 곳(둘레 400 m에 넷 이하)을 넷에 하나 미만으로 지나면 18분, 절반까지는 45분, 그보다 많으면 120분 간격. 주말은 시내 노선만 80 %로 줄인다(세종 평균)
 */
export function guess(stops) {
  const thin = stops.filter(s => around(s) <= 4).length / stops.length;
  const [first, last, gap, rest] = thin > .5 ? ['06:30', '20:30', 120, 1] : thin > .25 ? ['06:10', '21:40', 45, .9] : ['06:00', '22:30', 18, .8];
  const n = runsOf(first, last, gap), w = Math.max(1, Math.round(n * rest));
  return { wd: [first, last, n], ...(w !== n && { sat: [first, last, w], sun: [first, last, w] }) };
}
