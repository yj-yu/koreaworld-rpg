// 형상을 눈에 띄지 않는 만큼만 성기게: 메시 M = { p, n, c } (smooth-mesh.mjs)에서 없어도 되는 꼭짓점을 이웃 꼭짓점으로 접는다.
// 지운 점을 모두 기억해 두고, 접을 때마다 새 면이 그 점들에서 eps(m) 안, 법선이 bend(라디안) 안에 있는지 다시 잰다. 그래서 여러 번 접어도 오차가 쌓이지 않는다.
// 색이나 모서리가 갈리는 선(창틀, 줄무늬, 글자)은 그 선을 따라서만 접고 line(m) 안을 지킨다. 셋 이상 만나는 점은 그대로 둔다.
const { sqrt, cos, max, min, round, floor } = Math;

/** 잘린 조각끼리 한쪽에만 점이 있는 변(T 자 이음)을 찾아 맞은편 면도 그 점에서 나눈다. 그래야 두 면이 이어진 것으로 보인다 */
export function stitch(M, tol = 6e-4) {
  const key = (a, k) => `${round(a[k] * 2e4)},${round(a[k + 1] * 2e4)},${round(a[k + 2] * 2e4)}`, cell = .25, grid = new Map();
  let tris = []; for (let i = 0; i < M.p.length; i += 9) tris.push([0, 3, 6].map(k => ({ p: M.p.slice(i + k, i + k + 3), n: M.n.slice(i + k, i + k + 3), c: M.c.slice(i + k, i + k + 3), id: key(M.p, i + k) })));
  const edges = new Map(), name = (a, b) => a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
  for (const t of tris) for (let k = 0; k < 3; k++) { const e = name(t[k], t[(k + 1) % 3]); edges.set(e, (edges.get(e) || 0) + 1); }
  const seen = new Set();
  for (const t of tris) for (let k = 0; k < 3; k++) if (edges.get(name(t[k], t[(k + 1) % 3])) === 1) for (const v of [t[k], t[(k + 1) % 3]]) if (!seen.has(v.id)) { seen.add(v.id); const g = v.p.map(x => floor(x / cell)).join(); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(v); }
  const out = [];
  while (tris.length) {
    const t = tris.pop(); let hit = null;
    for (let k = 0; k < 3 && !hit; k++) {
      const a = t[k], b = t[(k + 1) % 3]; if (edges.get(name(a, b)) !== 1) continue;
      const d = b.p.map((v, i) => v - a.p[i]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], lo = a.p.map((v, i) => floor((min(v, b.p[i]) - tol) / cell)), hi = a.p.map((v, i) => floor((max(v, b.p[i]) + tol) / cell));
      let best = tol * tol;
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const v of grid.get(`${x},${y},${z}`) || []) {
        if (v.id === a.id || v.id === b.id || v.id === t[(k + 2) % 3].id) continue;
        const w = v.p.map((q, i) => q - a.p[i]), s = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / L; if (s <= 1e-4 || s >= 1 - 1e-4) continue;
        const e = w.reduce((q, r, i) => q + (r - d[i] * s) ** 2, 0); if (e > .01 * L * min(s, 1 - s) ** 2) continue; if (e < best) { best = e; hit = { k, v, s }; }
      }
    }
    if (!hit) { out.push(t); continue; }
    const { k, v, s } = hit, a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; let n = a.n.map((q, i) => q + (b.n[i] - q) * s); const l = sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); n = n.map(q => q / l);
    if (n[0] * v.n[0] + n[1] * v.n[1] + n[2] * v.n[2] > .995) n = v.n;
    const m = { p: v.p, n, c: a.c, id: v.id }; edges.delete(name(a, b));
    edges.set(name(m, c), (edges.get(name(m, c)) || 0) + 2);
    for (const q of [[a, m, c], [m, b, c]]) { const e = name(q[0], q[1]); edges.set(e, (edges.get(e) || 0) + 1); tris.push(q); }
  }
  return { p: out.flatMap(t => t.flatMap(v => v.p)), n: out.flatMap(t => t.flatMap(v => v.n)), c: out.flatMap(t => t.flatMap(v => v.c)) };
}

/** soft 는 [선형 색, 배율]: 그 색(타이어)은 오차를 배율만큼 작게 잡아 가까이서도 둥글게 남긴다 */
export function reduce(M, { eps = .003, line = eps * .5, bend = .1, passes = 14, soft = null } = {}) {
  const nt = M.p.length / 9, P = [], A = [], posId = new Map(), attId = new Map(), T = new Int32Array(nt * 3), W = new Int32Array(nt * 3), live = new Uint8Array(nt).fill(1);
  const id = (map, key, make) => { let i = map.get(key); if (i === undefined) { map.set(key, i = map.size); make(); } return i; };
  for (let i = 0, k = 0; i < nt * 3; i++, k += 3) {
    const { p, n, c } = M;
    T[i] = id(posId, `${round(p[k] * 2e4)},${round(p[k + 1] * 2e4)},${round(p[k + 2] * 2e4)}`, () => P.push(p[k], p[k + 1], p[k + 2]));
    W[i] = id(attId, `${round(n[k] * 200)},${round(n[k + 1] * 200)},${round(n[k + 2] * 200)},${c[k]},${c[k + 1]},${c[k + 2]}`, () => A.push(n[k], n[k + 1], n[k + 2], c[k], c[k + 1], c[k + 2]));
  }
  const nv = P.length / 3, star = Array.from({ length: nv }, () => []), kept = new Map(), flat = cos(bend), colour = (a, b) => A[a * 6 + 3] === A[b * 6 + 3] && A[a * 6 + 4] === A[b * 6 + 4] && A[a * 6 + 5] === A[b * 6 + 5];
  for (let t = 0; t < nt; t++) { const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (a === b || b === c || a === c) { live[t] = 0; continue; } star[a].push(t); star[b].push(t); star[c].push(t); }
  const corner = (t, v) => T[t * 3] === v ? 0 : T[t * 3 + 1] === v ? 1 : 2;

  /** 점 q 가 면 (a, b, c) 에서 떨어진 거리의 제곱과 가장 가까운 자리의 무게 좌표 */
  const bar = [0, 0, 0];
  function away(q, a, b, c) {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az, wx = q[0] - ax, wy = q[1] - ay, wz = q[2] - az;
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uu * vv - uv * uv;
    let s = (vv * wu - uv * wv) / D, t = (uu * wv - uv * wu) / D;
    const err = () => { const x = wx - ux * s - vx * t, y = wy - uy * s - vy * t, z = wz - uz * s - vz * t; return x * x + y * y + z * z; };
    if (!(D > 0) || s < 0 || t < 0 || s + t > 1) { // 밖이면 세 변 가운데 가까운 곳
      const lim = x => min(1, max(0, x)); let best = Infinity, bs = 0, bt = 0;
      const k = lim(((wu - wv) - (uv - vv)) / (uu - 2 * uv + vv || 1));
      for (const [x, y] of [[lim(wu / (uu || 1)), 0], [0, lim(wv / (vv || 1))], [k, 1 - k]]) { s = x; t = y; const e = err(); if (e < best) { best = e; bs = x; bt = y; } }
      s = bs; t = bt; bar[0] = 1 - s - t; bar[1] = s; bar[2] = t; return best;
    }
    bar[0] = 1 - s - t; bar[1] = s; bar[2] = t; return err();
  }

  const E2 = eps * eps, L2 = line * line, done = new Uint32Array(nv);
  const has = (t, x) => T[t * 3] === x || T[t * 3 + 1] === x || T[t * 3 + 2] === x;
  const near = (q, a, b) => { const d = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), w = [0, 1, 2].map(k => q[k] - P[a * 3 + k]), s = min(1, max(0, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return w.reduce((e, x, k) => e + (x - d[k] * s) ** 2, 0); };
  /** u 를 이웃 v 로 접어 본다. 되면 접고 true */
  function fold(u, v, seam, ring, open) {
    const S = star[u], gone = S.filter(t => T[t * 3] === v || T[t * 3 + 1] === v || T[t * 3 + 2] === v), stay = S.filter(t => !gone.includes(t));
    if (!stay.length) return false;
    // 두 점의 공통 이웃은 사라지는 면의 셋째 꼭짓점뿐이어야 겉면이 찢어지지 않는다
    let shared = 0; const seen = new Set(); for (const t of star[v]) for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; if (x !== v && x !== u && !seen.has(x)) { seen.add(x); if (ring.has(x)) shared++; } }
    if (shared !== gone.length) return false;
    // 남는 면이 v 에서 가질 성질: 같은 쪽에서 사라지는 면의 것
    const to = new Map(); for (const t of gone) to.set(W[t * 3 + corner(t, u)], W[t * 3 + corner(t, v)]);
    const next = [];
    for (const t of stay) {
      const k = corner(t, u), w = to.get(W[t * 3 + k]); if (w === undefined) return false;
      const a = k ? T[t * 3] : v, b = k === 1 ? v : T[t * 3 + 1], c = k === 2 ? v : T[t * 3 + 2], wa = k ? W[t * 3] : w, wb = k === 1 ? w : W[t * 3 + 1], wc = k === 2 ? w : W[t * 3 + 2];
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx, l = sqrt(gx * gx + gy * gy + gz * gz); if (l < 1e-9) return false;
      for (const q of [wa, wb, wc]) if (gx * A[q * 6] + gy * A[q * 6 + 1] + gz * A[q * 6 + 2] < .35 * l) { // 원래 그만큼 누운 면이 아니면 뒤집히거나 접히는 것으로 본다
        return false;
      }
      next.push([t, a, b, c, wa, wb, wc]);
    }
    // 지금까지 지운 점과 u 자신이 새 면에 잘 붙는지
    const points = []; for (const t of S) { const q = kept.get(t); if (q) points.push(...q); }
    for (const w of to.keys()) points.push([P[u * 3], P[u * 3 + 1], P[u * 3 + 2], w, seam, open]);
    // 열린 가장자리는 맞은편 면이 막아 주지 않으므로, 지운 점이 새 가장자리 선 위에 남는지도 본다(안 보면 오목한 곳이 메워진다)
    if (points.some(q => q[5])) {
      const rim = [];
      for (const [, a, b, c] of next) for (const [x, y] of [[a, b], [b, c], [c, a]]) if (x === v || y === v ? next.filter(([, i, j, k]) => (i === x || j === x || k === x) && (i === y || j === y || k === y)).length + star[v].filter(t => !gone.includes(t) && has(t, x) && has(t, y)).length === 1 : star[x].filter(t => has(t, y)).length === 1) rim.push([x, y]);
      for (const q of points) if (q[5] && !rim.some(([x, y]) => near(q, x, y) <= L2)) return false;
    }
    const home = [];
    for (const q of points) {
      let best = Infinity, at = -1; const w = q[3] * 6, lim = (q[4] ? L2 : E2) * (soft && A[w + 3] === soft[0][0] && A[w + 4] === soft[0][1] && A[w + 5] === soft[0][2] ? soft[1] * soft[1] : 1);
      for (let i = 0; i < next.length; i++) {
        const [, a, b, c, wa, wb, wc] = next[i]; if (!colour(q[3], wa)) continue;
        const e = away(q, a, b, c); if (e > lim || e >= best) continue;
        let x = 0, y = 0, z = 0; [wa, wb, wc].forEach((w, k) => { x += A[w * 6] * bar[k]; y += A[w * 6 + 1] * bar[k]; z += A[w * 6 + 2] * bar[k]; });
        if ((x * A[q[3] * 6] + y * A[q[3] * 6 + 1] + z * A[q[3] * 6 + 2]) < flat * sqrt(x * x + y * y + z * z)) continue;
        best = e; at = i;
      }
      if (at < 0) return false;
      home.push(at);
    }
    for (const t of S) kept.delete(t);
    points.forEach((q, i) => { const t = next[home[i]][0]; if (kept.has(t)) kept.get(t).push(q); else kept.set(t, [q]); });
    for (const t of gone) { live[t] = 0; for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; if (x !== u) star[x] = star[x].filter(q => q !== t); } }
    for (const [t, a, b, c, wa, wb, wc] of next) { T[t * 3] = a; T[t * 3 + 1] = b; T[t * 3 + 2] = c; W[t * 3] = wa; W[t * 3 + 1] = wb; W[t * 3 + 2] = wc; star[v].push(t); }
    star[u] = [];
    return true;
  }
  for (let pass = 1; pass <= passes; pass++) {
    let folds = 0;
    for (let u = 0; u < nv; u++) {
      const S = star[u]; if (!S.length || done[u] === pass || done[u] === 0xffffffff) continue;
      // 이웃과, 그 변이 이음선(색, 모서리, 열린 가장자리)인지
      const ring = new Map(); let bad = false;
      for (const t of S) { const k = corner(t, u); for (const j of [(k + 1) % 3, (k + 2) % 3]) { const x = T[t * 3 + j], e = ring.get(x), w = W[t * 3 + k], q = W[t * 3 + j]; if (!e) ring.set(x, { n: 1, w, q, seam: false }); else { if (++e.n > 2) bad = true; if (e.w !== w || e.q !== q) e.seam = true; } } }
      let seams = 0, open = false; for (const e of ring.values()) { if (e.n === 1) e.seam = open = true; if (e.seam) seams++; }
      if (bad || seams && seams !== 2) { if (bad) done[u] = 0xffffffff; continue; }
      const list = []; for (const [x, e] of ring) if (!seams || e.seam) { const a = P[x * 3] - P[u * 3], b = P[x * 3 + 1] - P[u * 3 + 1], c = P[x * 3 + 2] - P[u * 3 + 2]; list.push([a * a + b * b + c * c, x]); }
      list.sort((a, b) => a[0] - b[0]);
      for (const [, v] of list) if (fold(u, v, seams > 0, ring, open)) { folds++; for (const x of ring.keys()) done[x] = done[x] === 0xffffffff ? done[x] : pass; break; }
    }
    if (folds < nv * .002) break;
  }
  const out = { p: [], n: [], c: [] };
  for (let t = 0; t < nt; t++) if (live[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k] * 3, w = W[t * 3 + k] * 6; out.p.push(P[v], P[v + 1], P[v + 2]); out.n.push(A[w], A[w + 1], A[w + 2]); out.c.push(A[w + 3], A[w + 4], A[w + 5]); }
  return out;
}

/**
 * 멀리서 볼 때 쓰는 모습의 바탕: 대각선이 part(m)보다 작은 부품은 빼고, 폭이 paint(m)보다 가는 칠(문틈, 창틀)은 옆 색에 묻는다.
 * 이음선이 줄어 reduce 가 훨씬 크게 접을 수 있다
 */
export function simplify(M, { part, paint }) {
  const nt = M.p.length / 9, ids = new Map(), V = [], pt = k => [M.p[k], M.p[k + 1], M.p[k + 2]];
  for (let i = 0; i < nt * 3; i++) { const key = pt(i * 3).map(q => round(q * 2e4)).join(); if (!ids.has(key)) ids.set(key, ids.size); V.push(ids.get(key)); }
  const edges = new Map(), far = (a, b) => sqrt(a.reduce((s, q, k) => s + (q - b[k]) ** 2, 0));
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const i = t * 3 + k, j = t * 3 + (k + 1) % 3, a = min(V[i], V[j]), b = max(V[i], V[j]); if (a === b) continue; const e = a * ids.size + b; if (!edges.has(e)) edges.set(e, { l: far(pt(i * 3), pt(j * 3)), t: [] }); edges.get(e).t.push(t); }
  const next = Array.from({ length: nt }, () => []); for (const { l, t } of edges.values()) for (const a of t) for (const b of t) if (a !== b) next[a].push([b, l]);
  const flood = same => { const g = new Int32Array(nt).fill(-1), list = []; for (let s = 0; s < nt; s++) if (g[s] < 0) { const q = [s]; g[s] = list.length; for (const t of q) for (const [b] of next[t]) if (g[b] < 0 && same(t, b)) { g[b] = g[s]; q.push(b); } list.push(q); } return [g, list]; };
  const c = [...M.c], hue = t => c[t * 9] * 1e6 + c[t * 9 + 1] * 1e3 + c[t * 9 + 2];
  const area = t => { const [a, b, d] = [0, 3, 6].map(k => pt(t * 9 + k)), x = b.map((q, k) => q - a[k]), y = d.map((q, k) => q - a[k]); return sqrt((x[1] * y[2] - x[2] * y[1]) ** 2 + (x[2] * y[0] - x[0] * y[2]) ** 2 + (x[0] * y[1] - x[1] * y[0]) ** 2) / 2; };
  for (let pass = 0; pass < 3; pass++) {
    const [g, list] = flood((a, b) => hue(a) === hue(b));
    list.map((q, i) => ({ q, i, s: q.reduce((s, t) => s + area(t), 0) })).sort((a, b) => a.s - b.s).forEach(({ q, i, s }) => {
      const side = new Map(); let rim = 0; for (const t of q) for (const [b, l] of next[t]) if (g[b] !== i) { rim += l; const e = side.get(hue(b)) || { l: 0, b }; e.l += l; side.set(hue(b), e); }
      if (!rim || 2 * s / rim > paint) return;
      const { b } = [...side.values()].reduce((a, e) => e.l > a.l ? e : a), k = c.slice(b * 9, b * 9 + 3); for (const t of q) for (let j = 0; j < 9; j++) c[t * 9 + j] = k[j % 3];
    });
  }
  const [, parts] = flood(() => true), out = { p: [], n: [], c: [] };
  for (const q of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const t of q) for (let k = 0; k < 9; k++) { lo[k % 3] = min(lo[k % 3], M.p[t * 9 + k]); hi[k % 3] = max(hi[k % 3], M.p[t * 9 + k]); }
    if (far(lo, hi) >= part) for (const t of q.sort((a, b) => a - b)) for (let k = 0; k < 9; k++) { out.p.push(M.p[t * 9 + k]); out.n.push(M.n[t * 9 + k]); out.c.push(c[t * 9 + k]); }
  }
  return out;
}
