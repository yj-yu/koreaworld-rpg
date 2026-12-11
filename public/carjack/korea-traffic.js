// 서울 밖 교통(번들 밖 모듈, carjack.js가 불러 매 프레임 update): 교통 그래프(manifest.mapRoads)는 서울 간선만 있어
// 부산,대전 같은 다른 도시와 도시 사이 고속도로에는 차가 없었다. 플레이어 주변 Near 청크 도로선(streamer.roadWaysAround,
// 전국은 OpenFreeMap 도로)으로 간선을 만들어 교통 매니저 그래프(graph.edges, nodes, edgeBuckets)에 더한다.
// 일방통행 정보가 청크에 없어 고속도로(등급 0)와 나란한 짝 선(4~30m)이 있는 간선은 선 방향(OSM 진행 방향)만, 나머지는 양방향으로 둔다(추정).
// 교차로는 같은 묶음 안에서 꼭짓점을 공유하는 곳과 선 끝(3m 안)에서만 잇는다. 신호는 없다(교차로 진입 순서 양보만).
export function createKoreaTraffic() {
  const G = () => window.__game || {}, { hypot, floor, min, max, abs } = Math;
  const key = (i, j) => i * 100003 + j, BUCKET = 250, MAX_ADD = 40000;
  const seen = new WeakSet(), nodeGrid = new Map();
  let origN = -1, added = 0, t = 0;
  const push = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
  function mkEdge(id, u, v, c, w, pts) {
    const n = pts.length >> 1, cumLen = new Float32Array(n);
    let L = 0;
    for (let i = 1; i < n; i++) cumLen[i] = (L += hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
    if (L < 6) return null;
    const k = n * 2, l0 = cumLen[1] || 1, l1 = L - cumLen[n - 2] || 1;
    return {
      id, u, v, c, w, pts, ys: undefined, cumLen, L, mx: (pts[0] + pts[k - 2]) * 0.5, mz: (pts[1] + pts[k - 1]) * 0.5,
      dx0: (pts[2] - pts[0]) / l0, dz0: (pts[3] - pts[1]) / l0, dx1: (pts[k - 2] - pts[k - 4]) / l1, dz1: (pts[k - 1] - pts[k - 3]) / l1,
      b: c <= 2, bridge: false, el: -1, ea: 0, stopS: -1, sn: '', kr: 1,
    };
  }
  function nodeAt(g, x, z, c) {
    const gx = Math.round(x / 3), gz = Math.round(z / 3);
    let bi = -1, bd = 9;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const id of nodeGrid.get(key(gx + dx, gz + dz)) || []) {
      const n = g.nodes[id], d = (n[0] - x) ** 2 + (n[1] - z) ** 2; if (d < bd) { bd = d; bi = id; }
    }
    if (bi >= 0) { g.nodes[bi][2] = min(g.nodes[bi][2], c); return bi; }
    const id = g.nodes.length;
    g.nodes.push([x, z, c, [], -1, id]);
    push(nodeGrid, key(gx, gz), id);
    return id;
  }
  // 서울 간선(원래 그래프)이 400m 안에 있나
  function nearSeoul(g, x, z) {
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (const id of g.edgeBuckets.get(key(floor(x / BUCKET) + dx, floor(z / BUCKET) + dz)) || []) if (id < origN) return true;
    return false;
  }
  // 나란한 같은 등급 짝 선까지 거리(4~30m), 없으면 0
  function partner(r, list) {
    const P = r.pts, m = P.length >> 1, i = max(0, (m >> 1) - 1), ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], L = hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L, cx = (ax + bx) / 2, cz = (az + bz) / 2;
    let best = 0;
    for (const o of list) {
      if (o === r || o.c !== r.c) continue;
      const Q = o.pts;
      for (let j = 0; j + 1 < Q.length; j++) {
        const [px, pz] = Q[j], [qx, qz] = Q[j + 1], l = hypot(qx - px, qz - pz) || 1, vx = (qx - px) / l, vz = (qz - pz) / l;
        if (abs(ux * vx + uz * vz) < 0.9) continue;
        const s = max(0, min(l, (cx - px) * vx + (cz - pz) * vz)), d = hypot(px + vx * s - cx, pz + vz * s - cz);
        if (d >= 4 && d <= 30 && (!best || d < best)) best = d;
      }
    }
    return best;
  }
  function ingest(tr, P) {
    const g = tr.graph, st = G().streamer;
    if (!g?.edges || !st?.roadWaysAround) return;
    if (origN < 0) origN = g.edges.length;
    if (added > MAX_ADD || nearSeoul(g, P.x, P.z)) return;
    const fresh = [];
    for (const r of st.roadWaysAround(P.x, P.z, 800)) if (!seen.has(r) && r.c <= 3 && !r.ys && r.w >= 4.5 && r.pts?.length > 1) { seen.add(r); fresh.push(r); }
    if (!fresh.length) return;
    // 같은 묶음 안에서 두 선 이상이 지나는 꼭짓점(2m 칸)은 교차로로 나눈다
    const touch = new Map(), k2 = (x, z) => key(Math.round(x / 2), Math.round(z / 2));
    for (const r of fresh) { const s = new Set(); for (const [x, z] of r.pts) s.add(k2(x, z)); for (const k of s) touch.set(k, (touch.get(k) || 0) + 1); }
    for (const r of fresh) {
      const ow = r.c === 0 || r.c <= 2 && partner(r, fresh), sep = ow ? (partner(r, fresh) || 12) : 0;
      let run = [r.pts[0][0], r.pts[0][1]];
      const cut = () => {
        if (run.length < 4) return;
        const pts = new Float32Array(run), u = nodeAt(g, run[0], run[1], r.c), v = nodeAt(g, run[run.length - 2], run[run.length - 1], r.c);
        if (u === v) return;
        const n = pts.length, rev = new Float32Array(n);
        for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = pts[i]; rev[n - 1 - i] = pts[i + 1]; }
        for (const [a, b, Q] of ow ? [[u, v, pts]] : [[u, v, pts], [v, u, rev]]) {
          const e = mkEdge(g.edges.length, a, b, r.c, r.w, Q);
          if (!e) continue;
          if (ow) e.sep = sep;
          g.edges.push(e); g.nodes[a][3].push(e.id); push(g.edgeBuckets, key(floor(e.mx / BUCKET), floor(e.mz / BUCKET)), e.id); added++;
        }
      };
      for (let i = 1; i < r.pts.length; i++) {
        const [x, z] = r.pts[i];
        run.push(x, z);
        if (i === r.pts.length - 1 || (touch.get(k2(x, z)) || 0) >= 2) { cut(); run = [x, z]; }
      }
    }
  }
  return {
    get stats() { return { added, nodes: nodeGrid.size, origN }; },
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 2;
      const tr = G().traffic, P = G().st?.pos;
      if (tr?.graph && P) ingest(tr, P);
    },
  };
}
