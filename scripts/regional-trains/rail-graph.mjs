// 전국 여객 철도 선로(data/transit/korea-rail-tracks.json, OSM ODbL)를 그래프로 엮고 두 역 사이 길을 찾는다.
//   꼭짓점은 선로 꺾인 점, 변은 이웃한 두 점. 선로 끝이 다른 선로 중간에 닿는 곳(분기, 자료가 30 m로 줄여 놓아 조금 떨어짐)은
//   가장 가까운 꼭짓점이나 변에 잇는다. 고속 전용선은 KTX만 들어간다.
export const ORIGIN = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
export const toXZ = (lon, lat) => [(lon - ORIGIN.lon) * ORIGIN.kx, (ORIGIN.lat - lat) * ORIGIN.kz];
// 고속차량만 다니는 선. 중앙선, 강릉선, 동해선도 자료에서는 고속이지만 무궁화호와 ITX가 함께 쓴다
export const HS_ONLY = /고속선/;
// 길 고르기에 쓰는 평균 속도 m/s (추정). 시각을 만들지 않고 어느 선로로 가는지 정하는 데만 쓴다
export const SPEED = { hsOnly: 65, hs: 45, main: 27, branch: 16, join: 8, gap: 30 };
const JOIN_M = 400, STEP_M = 300;

/** 가장 작은 값을 먼저 꺼내는 힙 (다익스트라용) */
export class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, value) {
    const { k, v } = this; let i = k.length; k.push(key); v.push(value);
    while (i) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = value;
  }
  pop() {
    const { k, v } = this, top = [k[0], v[0]], key = k.pop(), value = v.pop(), n = k.length;
    if (!n) return top;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1; if (c >= n) break;
      if (c + 1 < n && k[c + 1] < k[c]) c++;
      if (k[c] >= key) break;
      k[i] = k[c]; v[i] = v[c]; i = c;
    }
    k[i] = key; v[i] = value; return top;
  }
}

/** 선분 a-b에서 p에 가장 가까운 곳 { d 거리, t 0~1, x, z } */
export function nearestOn(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)), x = ax + dx * t, z = az + dz * t;
  return { d: Math.hypot(px - x, pz - z), t, x, z };
}

/** 긴 직선에도 STEP_M마다 점을 넣는다. 역이 꺾인 점에서 멀어도 가까운 꼭짓점이 있게 */
export function dense(pts, step = STEP_M) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}

export function buildGraph(tracks) {
  const X = [], Z = [], id = new Map(), adj = [], segs = [];
  const node = (x, z) => {
    const key = Math.round(x) + ',' + Math.round(z); let i = id.get(key);
    if (i === undefined) { i = X.length; id.set(key, i); X.push(x); Z.push(z); adj.push([]); }
    return i;
  };
  const link = (a, b, tier) => {
    if (a === b) return; const L = Math.hypot(X[a] - X[b], Z[a] - Z[b]);
    adj[a].push([b, L, tier]); adj[b].push([a, L, tier]);
  };
  const ends = [];
  tracks.forEach((t, ti) => {
    const tier = HS_ONLY.test(t.name || '') ? 'hsOnly' : t.tier, ids = dense(t.coords.map(([lo, la]) => toXZ(lo, la))).map(p => node(...p));
    for (let i = 1; i < ids.length; i++) if (ids[i] !== ids[i - 1]) segs.push({ a: ids[i - 1], b: ids[i], tier, ti });
    ends.push([ids[0], ti], [ids.at(-1), ti]);
  });
  // 끝점을 다른 선로에 잇기: JOIN_M 안에서 선로마다 가장 가까운 자리
  const cuts = new Map();
  for (const [e, ti] of ends) {
    const best = new Map();
    segs.forEach((s, si) => {
      if (s.ti === ti || s.a === e || s.b === e) return;
      const q = nearestOn(X[e], Z[e], X[s.a], Z[s.a], X[s.b], Z[s.b]);
      if (q.d < JOIN_M && q.d < (best.get(s.ti)?.d ?? Infinity)) best.set(s.ti, { ...q, si });
    });
    for (const q of best.values()) {
      const n = node(q.x, q.z); link(e, n, 'join');
      (cuts.get(q.si) || cuts.set(q.si, []).get(q.si)).push([q.t, n]);
    }
  }
  segs.forEach((s, si) => {
    const via = (cuts.get(si) || []).sort((p, q) => p[0] - q[0]).map(c => c[1]); let a = s.a;
    for (const n of [...via, s.b]) { link(a, n, s.tier); a = n; }
  });
  return { X, Z, adj };
}

/** 자료에서 끊긴 짧은 틈(GAP_M까지)을 끝점의 앞쪽(COS 안)에 있는 가장 가까운 꼭짓점에 잇는다. 이은 수를 돌려준다 */
export const GAP_M = 7000, COS = .85;
export function bridgeGaps(g) {
  const ends = []; g.adj.forEach((a, i) => { if (new Set(a.map(q => q[0])).size === 1) ends.push(i); });
  let n = 0;
  for (const e of ends) {
    const p = g.adj[e][0][0], ux = g.X[e] - g.X[p], uz = g.Z[e] - g.Z[p], l = Math.hypot(ux, uz); let best = null;
    for (let j = 0; j < g.X.length; j++) {
      const dx = g.X[j] - g.X[e], dz = g.Z[j] - g.Z[e], d = Math.hypot(dx, dz);
      if (d < 1 || d > GAP_M || (dx * ux + dz * uz) / d / l < COS) continue;
      if (!best || d < best[0]) best = [d, j];
    }
    if (best) { g.adj[e].push([best[1], best[0], 'gap']); g.adj[best[1]].push([e, best[0], 'gap']); n++; }
  }
  return n;
}

/** 역에서 R m 안의 꼭짓점들 [꼭짓점, 거리]. 한 역에 고속선과 기존선이 함께 있어 여러 곳을 준다 */
export function anchors(g, x, z, R = 700) {
  let out = [], best = [-1, Infinity];
  for (let i = 0; i < g.X.length; i++) {
    const d = Math.hypot(g.X[i] - x, g.Z[i] - z);
    if (d < best[1]) best = [i, d];
    if (d < R) out.push([i, d]);
  }
  if (!out.length) out = [best];
  return out;
}

/** 두 역 사이 가장 빠른 길. use(tier)가 0이면 못 들어가는 선, 아니면 속도 배율. { sec, L, path [꼭짓점...] } 또는 null */
export function route(g, from, to, use = () => 1) {
  const cost = new Map(), prev = new Map(), goal = new Map(to), h = new Heap();
  for (const [n, d] of from) { const c = d / SPEED.join; if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); h.push(c, n); } }
  let end = -1, endCost = Infinity;
  while (h.size) {
    const [c, n] = h.pop(); if (c > cost.get(n)) continue; if (c >= endCost) break;
    if (goal.has(n)) { const e = c + goal.get(n) / SPEED.join; if (e < endCost) { endCost = e; end = n; } }
    for (const [m, L, tier] of g.adj[n]) {
      const k = tier === 'join' || tier === 'gap' ? 1 : use(tier); if (!k) continue;
      const q = c + L / (SPEED[tier] * k); if (q < (cost.get(m) ?? Infinity)) { cost.set(m, q); prev.set(m, n); h.push(q, m); }
    }
  }
  if (end < 0) return null;
  const path = [end]; while (prev.has(path[0])) path.unshift(prev.get(path[0]));
  let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(g.X[path[i]] - g.X[path[i - 1]], g.Z[path[i]] - g.Z[path[i - 1]]);
  return { sec: endCost, L, path };
}
