// 전국 길 그래프: 게임 지도의 도로(cellOf)로 고속버스가 지나는 길을 찾는다. 길은 빠른 차례(고속도로 먼저)로 고르므로 실제 경로가 아니라 추정이다.
// The whole country's road graph on the game's own roads, fastest path first (an estimate of the way a coach takes).
import { roadReader, xz } from '../../lib/korea-cells.mjs';

const KMH = [95, 55, 42, 32, 20], NEAR = 2000; // 길 등급마다의 표정 속도(추정). 골목(c 4)은 정류장 둘레(m)만 싣는다
const STEP = 1400;                             // 지나는 점 사이(m)
export function koreaRoads(stops) {
  const X = [], Z = [], id = new Map(), S = []; // S: 토막 [u, v, 등급, 반폭]
  const node = (x, z) => { const a = Math.round(x), b = Math.round(z); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = id.get((a + i) * 4194304 + b + j); if (k !== undefined) return k; } id.set(a * 4194304 + b, X.length); X.push(x); Z.push(z); return X.length - 1; };
  const at = stops.map(s => xz(s.lon, s.lat)), hot = new Set(); for (const [x, z] of at) for (let i = Math.floor((x - NEAR) / 500); i <= Math.floor((x + NEAR) / 500); i++) for (let j = Math.floor((z - NEAR) / 500); j <= Math.floor((z + NEAR) / 500); j++) hot.add(i + ',' + j);
  const have = new Set(), roads = roadReader();
  for (let tx = -300; tx < 820; tx++) for (let tz = -240; tz < 990; tz++) { // 뭍만(제주는 길이 이어지지 않아 뺀다)
    const h = hot.has(tx + ',' + tz);
    for (const [hw, P, c] of roads(tx, tz)) if (c <= (h ? 4 : 3)) for (let i = 2, u = node(P[0], P[1]); i + 1 < P.length; i += 2) { const v = node(P[i], P[i + 1]); if (u === v) continue; const k = Math.min(u, v) * 8388608 + Math.max(u, v); if (!have.has(k)) { have.add(k); S.push([u, v, c, hw]); } u = v; }
  }
  have.clear(); id.clear();
  // 끊긴 끝은 가까운 길에 잇는다
  const grid = new Map(), G = 60, put = k => { const [u, v] = S[k]; for (let a = Math.floor(Math.min(X[u], X[v]) / G); a <= Math.floor(Math.max(X[u], X[v]) / G); a++) for (let b = Math.floor(Math.min(Z[u], Z[v]) / G); b <= Math.floor(Math.max(Z[u], Z[v]) / G); b++) { const q = a * 1048576 + b; grid.has(q) ? grid.get(q).push(k) : grid.set(q, [k]); } };
  S.forEach((_, k) => put(k));
  const deg = new Uint8Array(X.length); for (const [u, v] of S) { deg[u]++; deg[v]++; }
  const seg = (x, z, k) => { const [u, v] = S[k], dx = X[v] - X[u], dz = Z[v] - Z[u], t = Math.max(0, Math.min(1, ((x - X[u]) * dx + (z - Z[u]) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(X[u] + dx * t - x, Z[u] + dz * t - z), t]; };
  const around = (x, z) => { const o = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of grid.get((Math.floor(x / G) + a) * 1048576 + Math.floor(z / G) + b) || []) o.add(k); return o; };
  const cut = new Map(), n0 = S.length; // 토막 → 그 위의 새 이음점 [비율, 점]
  for (let u = 0; u < deg.length; u++) if (deg[u] === 1) {
    let best = -1, bd = 14, bt = 0; for (const k of around(X[u], Z[u])) if (k < n0 && S[k][0] !== u && S[k][1] !== u) { const [d, t] = seg(X[u], Z[u], k); if (d < bd) { bd = d; best = k; bt = t; } }
    if (best >= 0) cut.has(best) ? cut.get(best).push([bt, u]) : cut.set(best, [[bt, u]]);
  }
  // 나란한 두 줄 가운데 어느 쪽이 가는 방향인지: 고속도로는 지도 선의 차례가 가는 방향이고(OSM), 넓은 길은 짝 선이 왼쪽에 있어야 오른쪽 차도다
  const wrong = k => { const [u, v, c] = S[k]; if (c === 0) return [0, 1]; if (c > 2) return [0, 0]; // [u→v로 가면 거꾸로인가, v→u로 가면 거꾸로인가]
    const mx = (X[u] + X[v]) / 2, mz = (Z[u] + Z[v]) / 2, L = Math.hypot(X[v] - X[u], Z[v] - Z[u]) || 1, dx = (X[v] - X[u]) / L, dz = (Z[v] - Z[u]) / L; let l = 0, r = 0;
    for (const q of around(mx, mz)) { if (q === k || q >= n0 || S[q][2] !== c) continue; const [a, b] = S[q], M = Math.hypot(X[b] - X[a], Z[b] - Z[a]) || 1; if (Math.abs((X[b] - X[a]) * dx + (Z[b] - Z[a]) * dz) / M < .96) continue; const [d, t] = seg(mx, mz, q); if (d < 5 || d > 32 || t <= 0 || t >= 1) continue; const side = dx * (Z[a] + (Z[b] - Z[a]) * t - mz) - dz * (X[a] + (X[b] - X[a]) * t - mx); side > 0 ? r++ : l++; } // z는 남쪽이라 +가 오른쪽
    return l && !r ? [0, 1] : r && !l ? [1, 0] : [0, 0]; };
  // One extra edge per cut. Keep the build's temporary edges in numeric
  // columns instead of allocating two arrays per road segment.
  let capacity = n0, count = 0;
  for (const cuts of cut.values()) capacity += cuts.length;
  const fromNode = new Uint32Array(capacity), toNode = new Uint32Array(capacity);
  const length = new Float64Array(capacity), width = new Float64Array(capacity);
  const roadClass = new Uint8Array(capacity), wrongWay = new Uint8Array(capacity);
  function add(u, v, c, w, h) {
    if (u === v) return;
    const i = count++;
    fromNode[i] = u;
    toNode[i] = v;
    length[i] = Math.hypot(X[u] - X[v], Z[u] - Z[v]);
    width[i] = h;
    roadClass[i] = c;
    wrongWay[i] = w[0] | (w[1] << 1);
  }
  for (let k = 0; k < n0; k++) { const [u, v, c, h] = S[k], w = wrong(k), C = cut.get(k); if (!C) { add(u, v, c, w, h); continue; } let p = u; for (const [, q] of C.sort((a, b) => a[0] - b[0])) { add(p, q, c, w, h); p = q; } add(p, v, c, w, h); }
  S.length = 0; grid.clear(); cut.clear();
  // 갈림길 사이를 한 줄로 줄인다
  // Preserve insertion order at every junction without allocating a JS array per node.
  const starts = new Uint32Array(X.length + 1);
  for (let i = 0; i < count; i++) { starts[fromNode[i] + 1]++; starts[toNode[i] + 1]++; }
  for (let i = 1; i < starts.length; i++) starts[i] += starts[i - 1];
  const edges = new Uint32Array(starts[X.length]);
  {
    const next = starts.slice();
    for (let i = 0; i < count; i++) {
      const u = fromNode[i], v = toNode[i];
      edges[next[u]++] = i;
      edges[next[v]++] = i;
    }
  }
  const cost = (k, back) => length[k] / (KMH[roadClass[k]] / 3.6) * (wrongWay[k] & (back ? 2 : 1) ? 25 : 1);
  const keep = u => starts[u + 1] - starts[u] !== 2 || roadClass[edges[starts[u]]] !== roadClass[edges[starts[u] + 1]];
  const chains = [], out = new Map(), used = new Uint8Array(count);
  const walk = (u, k) => {
    const P = [u], h = width[k], c = roadClass[k];
    let L = 0, f = 0, b = 0, cur = u;
    for (;;) {
      used[k] = 1;
      const fwd = fromNode[k] === cur, v = fwd ? toNode[k] : fromNode[k];
      L += length[k];
      f += cost(k, !fwd);
      b += cost(k, fwd);
      P.push(v);
      cur = v;
      if (keep(v) || v === u) break;
      const n = edges[starts[v]] === k ? edges[starts[v] + 1] : edges[starts[v]];
      if (used[n]) break;
      k = n;
    }
    const i = chains.length;
    chains.push({ P, L, f, b, c, u, v: cur, h });
    for (const [a, q] of [[u, [cur, f, i, 0]], [cur, [u, b, i, 1]]]) {
      if (out.has(a)) out.get(a).push(q);
      else out.set(a, [q]);
    }
  };
  for (let u = 0; u < X.length; u++) if (keep(u)) {
    for (let i = starts[u]; i < starts[u + 1]; i++) if (!used[edges[i]]) walk(u, edges[i]);
  }

  // 이웃 표를 작은 번호로
  const num = new Map([...out.keys()].map((u, i) => [u, i])), nodes = [...out.keys()], N = nodes.length, off = new Int32Array(N + 1), to = [], w = [], ch = [], bk = [];
  nodes.forEach((u, i) => { off[i] = to.length; for (const [v, c, k, b] of out.get(u)) { to.push(num.get(v)); w.push(c); ch.push(k); bk.push(b); } }); off[N] = to.length; out.clear();
  const cg = new Map(); chains.forEach((c, i) => { for (let j = 1; j < c.P.length; j++) { const u = c.P[j - 1], v = c.P[j]; for (let a = Math.floor(Math.min(X[u], X[v]) / 200); a <= Math.floor(Math.max(X[u], X[v]) / 200); a++) for (let b = Math.floor(Math.min(Z[u], Z[v]) / 200); b <= Math.floor(Math.max(Z[u], Z[v]) / 200); b++) { const q = a + ',' + b; cg.has(q) ? cg.get(q).push([i, j]) : cg.set(q, [[i, j]]); } } });
  // 큰 덩어리(이어진 길)만 정류장에 쓴다
  const comp = new Int32Array(N).fill(-1); let big = 0, top = 0; for (let s = 0; s < N; s++) if (comp[s] < 0) { const Q = [s]; comp[s] = s; for (const u of Q) for (let k = off[u]; k < off[u + 1]; k++) if (comp[to[k]] < 0) { comp[to[k]] = s; Q.push(to[k]); } if (Q.length > top) { top = Q.length; big = s; } }
  /** 가까운 길 위의 점 { c: 줄, m: 줄 처음부터 m, d }. 큰길을 조금 먼저 고른다 */
  const snap = (x, z, r = 400) => { let best = null, bd = Infinity; for (let ring = 1; ring <= Math.ceil(r / 200) && !best; ring++) for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) for (const [i, j] of cg.get((Math.floor(x / 200) + a) + ',' + (Math.floor(z / 200) + b)) || []) {
    const c = chains[i]; if (!c.c || comp[num.get(c.u)] !== big) continue; const u = c.P[j - 1], v = c.P[j], dx = X[v] - X[u], dz = Z[v] - Z[u], L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - X[u]) * dx + (z - Z[u]) * dz) / (L * L))), d = Math.hypot(X[u] + dx * t - x, Z[u] + dz * t - z);
    if (d > r) continue; const s = d + (c.c >= 4 ? 45 : c.c === 3 ? 10 : 0) + (c.L < 40 ? 20 : 0); if (s < bd) { bd = s; best = { i, j, t: t * L, d }; } } return best; };
  const arc = i => { const c = chains[i]; if (!c.a) { c.a = [0]; for (let j = 1; j < c.P.length; j++) c.a.push(c.a[j - 1] + Math.hypot(X[c.P[j]] - X[c.P[j - 1]], Z[c.P[j]] - Z[c.P[j - 1]])); } return c.a; };
  const point = (i, m) => { const a = arc(i), P = chains[i].P; let j = 1; while (j < P.length - 1 && a[j] < m) j++; const f = Math.max(0, Math.min(1, (m - a[j - 1]) / (a[j] - a[j - 1] || 1))), u = P[j - 1], v = P[j], L = a[j] - a[j - 1] || 1; return [X[u] + (X[v] - X[u]) * f, Z[u] + (Z[v] - Z[u]) * f, (X[v] - X[u]) / L, (Z[v] - Z[u]) / L]; };
  const pos = s => arc(s.i)[s.j - 1] + s.t;
  const dist = new Float64Array(N), prev = new Int32Array(N), heapN = new Int32Array(to.length + 9), heapD = new Float64Array(to.length + 9);
  /** 정류장 a(길 위의 점)에서 모든 곳까지. dir 0/1이면 그 방향으로만 떠난다. ends(정류장 목록)를 주면 거기까지 다 가면 멈춘다 */
  function from(a, dir = -1, ends = null) {
    const want = ends && new Set(ends.flatMap(b => [num.get(chains[b.i].u), num.get(chains[b.i].v)]));
    dist.fill(Infinity); prev.fill(-1); let n = 0; const c = chains[a.i], f = pos(a) / c.L;
    const push = (d, u) => { let j = n++; while (j) { const p = j - 1 >> 1; if (heapD[p] <= d) break; heapD[j] = heapD[p]; heapN[j] = heapN[p]; j = p; } heapD[j] = d; heapN[j] = u; };
    const U = num.get(c.u), V = num.get(c.v); if (dir !== 1) { dist[V] = c.f * (1 - f); push(dist[V], V); } if (dir !== 0 && c.b * f < dist[U]) { dist[U] = c.b * f; push(dist[U], U); }
    while (n) { const d = heapD[0], u = heapN[0], ld = heapD[--n], lu = heapN[n]; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= n) break; if (k + 1 < n && heapD[k + 1] < heapD[k]) k++; if (ld <= heapD[k]) break; heapD[i] = heapD[k]; heapN[i] = heapN[k]; i = k; } heapD[i] = ld; heapN[i] = lu;
      if (d > dist[u]) continue; if (want?.delete(u) && !want.size) break; const pc = prev[u] < 0 ? a.i : ch[prev[u]];
      for (let k = off[u]; k < off[u + 1]; k++) { if (ch[k] === pc) continue; const e = d + w[k] + 4, v = to[k]; if (e < dist[v]) { dist[v] = e; prev[v] = k; push(e, v); } } }
  }
  const owner = new Int32Array(to.length); for (let u = 0; u < N; u++) for (let k = off[u]; k < off[u + 1]; k++) owner[k] = u;
  /** from() 다음에: 정류장 b까지의 길 { sec, m, legs: [[줄, 거꾸로, 처음 m, 끝 m], ...], dir, end } */
  function path(a, b, end = -1) {
    const c = chains[b.i], f = pos(b) / c.L, L = [], bm = pos(b), am = pos(a);
    if (a.i === b.i) { const back = bm < am ? 1 : 0, m = Math.abs(am - bm); return { sec: m / 10, m, legs: [[a.i, back, am, bm]], dir: back, end: back }; }
    const V = end === 1 ? Infinity : dist[num.get(c.u)] + c.f * f, W = end === 0 ? Infinity : dist[num.get(c.v)] + c.b * (1 - f), back = W < V ? 1 : 0, sec = Math.min(V, W); if (!(sec < Infinity)) return null;
    let u = num.get(back ? c.v : c.u); L.push([b.i, back, back ? c.L : 0, bm]);
    while (prev[u] >= 0) { const k = prev[u], q = chains[ch[k]]; if (ch[k] === b.i) return null; L.push(bk[k] ? [ch[k], 1, q.L, 0] : [ch[k], 0, 0, q.L]); u = owner[k]; }
    const d = nodes[u] === chains[a.i].v ? 0 : 1; L.push([a.i, d, am, d ? 0 : chains[a.i].L]); L.reverse();
    return { sec, m: L.reduce((s, l) => s + Math.abs(l[3] - l[2]), 0), legs: L, dir: d, end: back };
  }
  /** 길 위에서 지나는 점들 [[점 번호, 길을 따라 온 m], ...]. 같은 길을 지나는 노선끼리 같은 점을 쓴다. 점의 자리는 spots[번호] = [x, z, 방향 x, 방향 z] */
  const spots = [], spot = new Map();
  function marks(p) {
    const out = []; let done = 0, last = 0;
    for (const [i, back, a, b] of p.legs) {
      const L = chains[i].L, lo = Math.min(a, b), hi = Math.max(a, b), n = Math.max(1, Math.round(L / STEP)), M = Array.from({ length: n }, (_, k) => L * (k + .5) / n); if (back) M.reverse();
      for (const m of M) { if (m < lo + 60 || m > hi - 60) continue; const d = done + Math.abs(m - a); if (n === 1 && (d - last < 1000 || L < 150)) continue; if (d - last < 500 || p.m - d < 500) continue; const k = i + ',' + back + ',' + Math.round(m); if (!spot.has(k)) { const q = point(i, m), s = back ? -1 : 1; spot.set(k, spots.length); spots.push([q[0], q[1], q[2] * s, q[3] * s]); } out.push([spot.get(k), d]); last = d; }
      done += hi - lo;
    }
    return out;
  }
  return { snap, from, path, marks, spots, point, pos, chains, nodes: N, size: top, X, Z };
}
