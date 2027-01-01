// 길을 따라 정류장 순서를 채운다. 노선 안내에 큰 경유지만 적혀 있을 때(군 지역 대부분) 그 사이를 게임 지도의 도로로 잇고, 길가 정류장을 지나는 차례대로 넣는다.
// Fills in the stops between known stops: the shortest road path on the game's own roads, then every stop beside it in order. The result is an estimate.
import { cellOf } from '../lib/korea-cells.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { noderizeWays } from '../../public/traffic-ext/regional.js';
import { key, nationalStops } from './lib.mjs';

const COST = [1.3, 1, 1, 1.15, 1.7]; // 길 등급마다의 값: 버스는 큰길로 다니고 고속도로는 피한다
/** 위도, 경도 상자 [남, 서, 북, 동]의 길 그래프 */
export function roadGraph([s, w, n, e], margin = 1500) {
  const [x0, z1] = xz(w, s), [x1, z0] = xz(e, n), R = [], F = [];
  for (let tx = Math.floor((x0 - margin) / 500); tx <= Math.floor((x1 + margin) / 500); tx++) for (let tz = Math.floor((z0 - margin) / 500); tz <= Math.floor((z1 + margin) / 500); tz++)
    for (const [hw, P, c] of cellOf(tx, tz).r) if (c <= 4 && P.length >= 4) { R.push([c, hw * 2, ...P]); F.push(0); }
  const [W] = noderizeWays(R, F), id = new Map(), X = [], Z = [], A = [], segs = new Map();
  const node = (x, z) => { const a = Math.round(x), b = Math.round(z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = id.get((a + i) + ',' + (b + j)); if (k != null) return k; } id.set(a + ',' + b, X.length); X.push(x); Z.push(z); A.push([]); return X.length - 1; };
  for (const r of W) for (let i = 2; i + 3 < r.length; i += 2) {
    const u = node(r[i], r[i + 1]), v = node(r[i + 2], r[i + 3]); if (u === v) continue;
    const L = Math.hypot(X[u] - X[v], Z[u] - Z[v]), q = [u, v, L, r[0], r[1]];
    A[u].push([v, L * COST[r[0]], q]); A[v].push([u, L * COST[r[0]], q]);
    for (let a = Math.floor(Math.min(X[u], X[v]) / 100); a <= Math.floor(Math.max(X[u], X[v]) / 100); a++) for (let b = Math.floor(Math.min(Z[u], Z[v]) / 100); b <= Math.floor(Math.max(Z[u], Z[v]) / 100); b++) { const k = a + ',' + b; if (!segs.has(k)) segs.set(k, []); segs.get(k).push(q); }
  }
  /** 가장 가까운 길 [길 조각, 비율, 거리] */
  const snap = (x, z, r = 60) => {
    let best = null, bd = r;
    const a = Math.floor(x / 100), b = Math.floor(z / 100);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of segs.get((a + i) + ',' + (b + j)) || []) {
      const [u, v, L] = q, t = Math.max(0, Math.min(1, ((x - X[u]) * (X[v] - X[u]) + (z - Z[u]) * (Z[v] - Z[u])) / (L * L))), d = Math.hypot(x - X[u] - (X[v] - X[u]) * t, z - Z[u] - (Z[v] - Z[u]) * t) + (q[3] >= 3 ? 4 : 0);
      if (d < bd) { bd = d; best = [q, t, d]; }
    }
    return best;
  };
  /** a에서 b까지의 길 점 목록 [[x, z], ...]. 못 가면 null */
  function route(a, b) {
    const P = snap(...a, 300), Q = snap(...b, 300); if (!P || !Q) return null;
    const pt = ([[u, v], t]) => [X[u] + (X[v] - X[u]) * t, Z[u] + (Z[v] - Z[u]) * t];
    if (P[0] === Q[0]) return [pt(P), pt(Q)];
    const D = new Map(), from = new Map(), H = [], end = new Map([[Q[0][0], Q[1] * Q[0][2]], [Q[0][1], (1 - Q[1]) * Q[0][2]]]);
    const push = (d, n) => { H.push([d, n]); for (let i = H.length - 1; i > 0;) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
    const pop = () => { const o = H[0], l = H.pop(); if (H.length) { H[0] = l; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return o; };
    for (const [n, d] of [[P[0][0], P[1] * P[0][2]], [P[0][1], (1 - P[1]) * P[0][2]]]) { D.set(n, d); push(d, n); }
    let best = Infinity, last = -1;
    while (H.length) {
      const [d, u] = pop(); if (d >= best) break; if (d > D.get(u)) continue;
      if (end.has(u) && d + end.get(u) < best) { best = d + end.get(u); last = u; }
      for (const [v, w] of A[u]) { const k = d + w; if (k < (D.get(v) ?? Infinity)) { D.set(v, k); from.set(v, u); push(k, v); } }
    }
    if (last < 0) return null;
    const o = [pt(Q)]; for (let n = last; n != null; n = from.get(n)) o.push([X[n], Z[n]]);
    o.push(pt(P)); return o.reverse();
  }
  return { snap, route, nodes: X.length };
}

/** 정류장 찾기. want: 정류장 번호 또는 이름, near: [위도, 경도]이면 가까운 것부터 */
export function findStops(want, { city = '', near = null, list = nationalStops() } = {}) {
  const k = key(want), L = list.filter(s => s.id === want || s.ars === want && s.city.includes(city) || s.city.includes(city) && key(s.name) === k);
  const M = L.length ? L : list.filter(s => s.city.includes(city) && key(s.name).includes(k));
  return near ? M.sort((a, b) => Math.hypot(a.lat - near[0], (a.lon - near[1]) * .8) - Math.hypot(b.lat - near[0], (b.lon - near[1]) * .8)) : M;
}

/** 경유지 정류장 via 사이를 길로 잇고 길가 정류장을 차례대로 채운다. { stops, km, miss: [못 이은 구간] } */
export function fill(graph, via, list = nationalStops()) {
  const V = via.map(s => xz(s.lon, s.lat)), out = [via[0]], miss = []; let m = 0;
  const grid = new Map(); for (const s of list) { const p = xz(s.lon, s.lat), k = Math.floor(p[0] / 200) + ',' + Math.floor(p[1] / 200); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([s, p]); }
  for (let i = 1; i < via.length; i++) {
    const P = graph.route(V[i - 1], V[i]);
    if (!P) { miss.push([via[i - 1].name, via[i].name]); out.push(via[i]); continue; }
    const got = new Map(); let at = 0;
    for (let j = 1; j < P.length; j++) {
      const [ax, az] = P[j - 1], [bx, bz] = P[j], L = Math.hypot(bx - ax, bz - az); if (L < .1) continue;
      for (let a = Math.floor((Math.min(ax, bx) - 25) / 200); a <= Math.floor((Math.max(ax, bx) + 25) / 200); a++) for (let b = Math.floor((Math.min(az, bz) - 25) / 200); b <= Math.floor((Math.max(az, bz) + 25) / 200); b++) for (const [s, [x, z]] of grid.get(a + ',' + b) || []) {
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))), d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
        const right = (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0; // z는 남쪽: 가는 방향의 오른쪽
        if (d < 25 && d < (got.get(s)?.d ?? 25)) got.set(s, { d, right, at: at + t * L });
      }
      at += L;
    }
    m += at;
    // 길 양쪽에 짝이 있으면 가는 방향 오른쪽 것만, 한쪽에만 있으면 그것을 쓴다
    const L = [...got].filter(([s]) => s !== via[i - 1] && s !== via[i]).sort((a, b) => a[1].at - b[1].at);
    for (const [s, q] of L) {
      if (!q.right && L.some(([o, p]) => p.right && key(o.name) === key(s.name) && Math.abs(p.at - q.at) < 250)) continue;
      if (key(s.name) === key(out.at(-1).name) || key(s.name) === key(via[i].name) && at - q.at < 250) continue;
      out.push(s);
    }
    out.push(via[i]);
  }
  return { stops: out, km: +(m / 1000).toFixed(1), miss };
}

/** 경유지 이름을 차례대로 정류장으로 바꾼다(같은 이름이 여럿이면 바로 앞 경유지에서 가까운 것). 못 찾은 이름은 miss에 남긴다 */
export function viaStops(names, city) {
  const stops = [], miss = [];
  for (const n of names) { const p = stops.at(-1), s = findStops(n, { city, near: p && [p.lat, p.lon] })[0]; if (s) stops.push(s); else miss.push(n); }
  return { stops, miss };
}
/** 정류장들을 담는 상자의 길 그래프 */
export const graphOf = S => roadGraph([Math.min(...S.map(s => s.lat)), Math.min(...S.map(s => s.lon)), Math.max(...S.map(s => s.lat)), Math.max(...S.map(s => s.lon))], 4000);
