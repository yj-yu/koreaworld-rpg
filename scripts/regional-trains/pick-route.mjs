// 열차가 두 정차역 사이에서 어느 선로로 갔는지 고른다. KTX는 고속선과 기존선 길을 둘 다 찾아 시각표의 소요 시간에 가까운 쪽을 쓴다.
import { anchors, GAP_M, route, toXZ } from './rail-graph.mjs';
const KTX = 0, FAR_M = 800;
// 이보다 빨라야 맞는 길은 자료에서 선로가 빠져 멀리 돌아간 것이다 (m/s, KTX와 나머지)
const TOO_FAST = [89, 48];
// 고속 전용선에 들어갈 수 있는지: KTX만
const VIA = { fast: tier => (tier === 'branch' ? .6 : 1), slow: tier => (tier === 'hsOnly' ? 0 : tier === 'branch' ? .6 : 1) };

export function createRouter(graph, stations) {
  const pos = stations.map(([, la, lo]) => toXZ(lo, la)), near = pos.map(p => anchors(graph, ...p)), memo = new Map(), stats = { legs: 0, slowKtx: 0, none: [] };
  // anchors() always returns a nearest node, even for an unmapped station.
  // Do not stretch a short section at Uiseong over the journey to Gunwi.
  const unmapped = near.map(nodes => nodes.every(([, distance]) => distance > GAP_M));
  const find = (a, b, via) => {
    const key = `${a}|${b}|${via}`; if (memo.has(key)) return memo.get(key);
    const back = memo.get(`${b}|${a}|${via}`), r = back ? { ...back, pts: back.pts.slice().reverse() } : route(graph, near[a], near[b], VIA[via]);
    if (r && !back) r.pts = r.path.map(i => [graph.X[i], graph.Z[i]]);
    memo.set(key, r); return r;
  };
  const straight = (a, b) => ({ L: Math.hypot(...[0, 1].map(k => pos[a][k] - pos[b][k])), pts: [pos[a], pos[b]], straight: true });
  /** 역 a에서 b까지 min분 걸린 열차의 길 { L, pts [[x, z], ...] }. 자료에 선로가 없으면 곧은 선이고 straight */
  function leg(type, a, b, min) {
    stats.legs++;
    const r = choose(type, a, b, min);
    if (!r || r.L / (min * 60) > TOO_FAST[type === KTX ? 0 : 1]) { stats.none.push([a, b]); return straight(a, b); }
    return r;
  }
  function choose(type, a, b, min) {
    if (unmapped[a] || unmapped[b]) return null;
    const slow = find(a, b, 'slow'), fast = type === KTX ? find(a, b, 'fast') : null;
    if (!fast || !slow) return slow || fast;
    if (fast.L === slow.L) return fast;
    // 평균 속도가 기존선 길로는 나올 수 없으면(150 km/h 넘음) 고속선, 아니면 걸린 시간이 가까운 쪽
    if (slow.L / (min * 60) > 41) return fast;
    const off = r => Math.abs(Math.log(r.sec / (min * 60))); if (off(slow) < off(fast)) { stats.slowKtx++; return slow; }
    return fast;
  }
  /** 선로 자료가 역 앞에서 끝나는 역(목포)의 자리 */
  const cut = pos.filter((_, i) => near[i].length === 1 && near[i][0][1] > FAR_M);
  return { leg, stats, cut };
}
