// 서울 밖 교통(번들 밖 모듈, carjack.js가 불러 매 프레임 update): 교통 그래프(manifest.mapRoads)는 서울 간선만 있어
// 부산,대전 같은 다른 도시와 도시 사이 고속도로에는 차가 없었다. 플레이어 주변 Near 청크 도로선(streamer.roadWaysAround,
// 전국은 OpenFreeMap 도로)으로 간선을 만들어 교통 매니저 그래프(graph.edges, nodes, edgeBuckets)에 더한다.
// 일방통행: 청크 도로에 oneway 표시(o)가 오면 선 방향만 쓴다(지금 전국 도로 타일에는 없음). 없으면 고속도로(등급 0)와 나란한 짝 선(4~30m)이 있는 간선만 선 방향으로 둔다(추정).
// 교차로는 같은 묶음 안에서 꼭짓점을 공유하는 곳과 선 끝(3m 안)에서만 잇는다. 등급 0~2 길이 셋 이상 만나는 교차로에는 신호를 둔다(추정, 서울 추정 신호와 같은 규칙).
// 버스는 등급 0~2 길을 다니고, 정류장은 실제 자료가 없어 80m 넘는 간선 셋 중 하나 가운데에 둔다(추정).
// 교통량: 서울 밖에서는 가까운 광역시(35 km 안) 전국 시뮬 통근 요약 곡선(public/data/korea-highway.json cities, 시간별 0.3~1),
// 도시 밖 고속도로는 여덟 도시 평균 곡선(hw)을 게임 시각에 맞춰 교통 매니저 밀도(globalThis.__trDn)로 넘긴다(추정).
// 요금소: 같은 파일 tolls(OSM 요금소 부스를 묶은 곳)에 지붕,기둥을 세우고(서울 밖), 가까워지는 차를 하이패스 속도(약 30 km/h)로 늦춘다(추정).
// 휴게소 주차 차량은 scripts/bake-highway-stops.mjs가 골목 주차 타일(public/data/parking)에 넣어 교통 매니저가 세운다.
export function createKoreaTraffic(env = {}) {
  const G = () => window.__game || {}, { hypot, floor, min, max, abs } = Math;
  const key = (i, j) => i * 100003 + j, BUCKET = 250, MAX_ADD = 40000;
  const seen = new WeakSet(), nodeGrid = new Map();
  let origN = -1, origNodes = -1, added = 0, t = 0;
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
  const hash01 = (a, b) => { let h = Math.imul((Math.round(a) * 73856093) ^ (Math.round(b) * 19349663), 2654435761); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  // 서울 추정 신호(src/traffic buildRoadGraph)와 같은 규칙: 등급 0~2 노드에 셋 이상 길이 나가고 방향이 충분히 다르면 후보, 38m 안 후보는 한 신호로 묶는다.
  const sigDone = new Set();
  function addLights(g, fromNode) {
    const cand = [];
    for (let i = fromNode; i < g.nodes.length; i++) {
      const n = g.nodes[i];
      if (sigDone.has(i) || n[2] > 2 || n[4] >= 0) continue;
      const outs = n[3].map(id => g.edges[id]);
      if (outs.length < 3) continue;
      let md = 1; for (let j = 1; j < outs.length; j++) md = min(md, abs(outs[0].dx0 * outs[j].dx0 + outs[0].dz0 * outs[j].dz0));
      if (md < 0.72) cand.push(n);
    }
    for (const nd of cand) {
      if (nd[4] >= 0) continue;
      const cl = cand.filter(o => o[4] < 0 && (o[0] - nd[0]) ** 2 + (o[1] - nd[1]) ** 2 < 1444);
      let sx = 0, sz = 0, maxW = 8;
      for (const o of cl) { sx += o[0]; sz += o[1]; for (const id of o[3]) maxW = max(maxW, g.edges[id].w); }
      const cx = sx / cl.length, cz = sz / cl.length, e0 = g.edges[nd[3][0]], ang0 = Math.atan2(e0.dx0, e0.dz0), lid = g.lights.length, flags = 1 | 4 | 8;
      const wave = floor(cx / 180) * 5.5 + floor(cz / 180) * 7 + hash01(cx, cz) * 2.5, off = ((wave % 42) + 42) % 42;
      g.lights.push([cx, cz, Math.sin(ang0), Math.cos(ang0), off, null, flags, max(11, maxW * 0.65 + 4), -2]);
      for (const o of cl) { o[4] = lid; sigDone.add(o[5]); }
      lightsAdded++;
    }
  }
  let lightsAdded = 0;
  // 신호 노드로 끝나는 간선에 신호 번호(el)와 축(ea)을 단다
  function bindLights(g, fromEdge) {
    for (let i = fromEdge; i < g.edges.length; i++) { const e = g.edges[i], lid = g.nodes[e.v]?.[4]; if (lid >= 0 && e.el < 0) { const L = g.lights[lid]; e.el = lid; e.ea = abs(e.dx1 * L[2] + e.dz1 * L[3]) >= 0.65 ? 0 : 1; } }
  }
  function ingest(tr, P) {
    const g = tr.graph, st = G().streamer;
    if (!g?.edges || !st?.roadWaysAround) return;
    if (origN < 0) origN = g.edges.length, origNodes = g.nodes.length;
    if (added > MAX_ADD || nearSeoul(g, P.x, P.z)) return;
    const fresh = [];
    for (const r of st.roadWaysAround(P.x, P.z, 800)) if (!seen.has(r) && r.c <= 3 && !r.ys && r.w >= 4.5 && r.pts?.length > 1) { seen.add(r); fresh.push(r); }
    if (!fresh.length) return;
    // 선끼리 엇갈리는 점과 한 선 끝이 다른 선 가운데(4m 안)에 닿는 점(T자)에 양쪽 모두 꼭짓점을 넣어 교차로가 되게 한다
    const L = fresh.map(r => r.pts.map(q => [q[0], q[1]])), ins = L.map(() => []), SG = new Map(), CG = 60;
    L.forEach((P, ri) => { for (let j = 0; j + 1 < P.length; j++) { const x0 = floor(min(P[j][0], P[j + 1][0]) / CG), x1 = floor(max(P[j][0], P[j + 1][0]) / CG), z0 = floor(min(P[j][1], P[j + 1][1]) / CG), z1 = floor(max(P[j][1], P[j + 1][1]) / CG); for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) push(SG, key(gx, gz), [ri, j]); } });
    for (const list of SG.values()) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const [ri, j] = list[a], [rk, k] = list[b];
      if (ri === rk) continue;
      const [ax, az] = L[ri][j], [bx, bz] = L[ri][j + 1], [cx, cz] = L[rk][k], [dx, dz] = L[rk][k + 1];
      const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
      if (abs(den) > 1e-6) {
        const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den;
        if (t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; ins[ri].push([j, t, x, z]); ins[rk].push([k, u, x, z]); continue; }
      }
      // T자: 한 선의 끝점이 다른 선분 가운데 4m 안
      for (const [r1, s1, r2, s2] of [[ri, j, rk, k], [rk, k, ri, j]]) {
        const P1 = L[r1], P2 = L[r2], ends = [];
        if (s1 === 0) ends.push(P1[0]); if (s1 === P1.length - 2) ends.push(P1[P1.length - 1]);
        const [px, pz] = P2[s2], [qx, qz] = P2[s2 + 1], ll = (qx - px) ** 2 + (qz - pz) ** 2 || 1;
        for (const [ex, ez] of ends) { const tt = ((ex - px) * (qx - px) + (ez - pz) * (qz - pz)) / ll; if (tt > 0.02 && tt < 0.98 && hypot(px + (qx - px) * tt - ex, pz + (qz - pz) * tt - ez) < 4) ins[r2].push([s2, tt, ex, ez]); }
      }
    }
    fresh.forEach((r, ri) => {
      if (!ins[ri].length) return;
      ins[ri].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const P = L[ri], out = [];
      let q = 0;
      for (let j = 0; j < P.length; j++) { out.push(P[j]); while (q < ins[ri].length && ins[ri][q][0] === j) { out.push([ins[ri][q][2], ins[ri][q][3]]); q++; } }
      r._kp = out;
    });
    for (const r of fresh) if (!r._kp) r._kp = r.pts;
    // 같은 묶음 안에서 두 선 이상이 지나는 꼭짓점(2m 칸)은 교차로로 나눈다
    const touch = new Map(), k2 = (x, z) => key(Math.round(x / 2), Math.round(z / 2));
    for (const r of fresh) { const s = new Set(); for (const [x, z] of r._kp) s.add(k2(x, z)); for (const k of s) touch.set(k, (touch.get(k) || 0) + 1); }
    for (const r of fresh) {
      const pd = r.c <= 2 ? partner(r, fresh) : 0, ow = !!r.o || r.c === 0 || pd > 0, sep = pd;
      let run = [r._kp[0][0], r._kp[0][1]];
      const cut = () => {
        if (run.length < 4) return;
        const pts = new Float32Array(run), u = nodeAt(g, run[0], run[1], r.c), v = nodeAt(g, run[run.length - 2], run[run.length - 1], r.c);
        if (u === v) return;
        const n = pts.length, rev = new Float32Array(n);
        for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = pts[i]; rev[n - 1 - i] = pts[i + 1]; }
        for (const [a, b, Q] of ow ? [[u, v, pts]] : [[u, v, pts], [v, u, rev]]) {
          const e = mkEdge(g.edges.length, a, b, r.c, r.w, Q);
          if (!e) continue;
          if (sep) e.sep = sep;
          if (e.b && e.L > 80 && hash01(e.pts[0], e.pts[1]) < 0.33) { e.stopS = e.L * 0.5; e.sn = '정류장'; }
          g.edges.push(e); g.nodes[a][3].push(e.id); push(g.edgeBuckets, key(floor(e.mx / BUCKET), floor(e.mz / BUCKET)), e.id); added++;
        }
      };
      for (let i = 1; i < r._kp.length; i++) {
        const [x, z] = r._kp[i];
        run.push(x, z);
        if (i === r._kp.length - 1 || (touch.get(k2(x, z)) || 0) >= 2) { cut(); run = [x, z]; }
      }
    }
    addLights(g, origNodes);
    bindLights(g, origN);
  }
  // 고속도로 자료(요금소, 휴게소, 시간대 교통량 곡선)
  let HW = null, dens = null, city = '', near = [];
  fetch(new URL('data/korea-highway.json', document.baseURI)).then(r => (r.ok ? r.json() : null)).then(j => { HW = j; }).catch(() => {});
  const TOD_H = { morning: 8, noon: 12.5, sunset: 18.5, night: 22.5 };
  const hourNow = () => { const h = G().npc?.simClockH; return Number.isFinite(h) ? h : TOD_H[G().env?.tod] ?? 12.5; };
  const at24 = (c, h) => { const i = floor(h) % 24, f = h - floor(h); return c[i] + (c[(i + 1) % 24] - c[i]) * f; };
  function density(g, P) {
    if (!HW || origN < 0 || nearSeoul(g, P.x, P.z)) { city = ''; return null; }
    let best = null, bd = 35000;
    for (const c of HW.cities) { const d = hypot(c[1] - P.x, c[2] - P.z); if (d < bd) { bd = d; best = c; } }
    city = best ? best[0] : 'hw';
    return Math.round(at24(best ? best[3] : HW.hw, hourNow()) * 100) / 100;
  }
  // 요금소 지붕(지붕 판, 기둥, 양 끝 부스, 이름판). 모양,크기는 국내 요금소를 본뜬 추정.
  const plazas = new Map(), mats = {};
  const mat = (c, e) => (mats[c] ||= new env.THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: e || 0 }));
  function plaza(T) {
    const THREE = env.THREE, grp = new THREE.Group(), [nm, x, z, ang, lo, hi, , pil] = T, W = hi - lo + 2.4, mid = (lo + hi) / 2;
    const box = (w, h, d, c, px, py, pz, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, e)); m.position.set(px, py, pz); m.castShadow = true; grp.add(m); return m; };
    box(W, 1.1, 16, 0xe9ecef, mid, 6.6, 0);
    box(W, 0.6, 0.3, 0x1f6fb2, mid, 6.3, 8.1, 0x0a2a48); box(W, 0.6, 0.3, 0x1f6fb2, mid, 6.3, -8.1, 0x0a2a48);
    for (const o of pil) { box(0.7, 6.1, 0.7, 0xc9cdd2, o, 3.05, -5); box(0.7, 6.1, 0.7, 0xc9cdd2, o, 3.05, 5); box(1.4, 0.35, 14, 0xd8c34a, o, 0.18, 0); box(1.1, 2.4, 2.2, 0xf1f3f5, o, 1.55, 0); }
    if (nm && typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
      const c2 = cv.getContext('2d'); c2.fillStyle = '#1f6fb2'; c2.fillRect(0, 0, 512, 64); c2.fillStyle = '#fff'; c2.font = 'bold 40px sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(nm, 256, 34);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      for (const sd of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W - 2, 14), 1.75), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(mid, 6.6, 8.16 * sd); if (sd < 0) m.rotation.y = Math.PI; grp.add(m); }
    }
    // 그룹 앞(+z)이 도로 진행 방향, x가 lo..hi 가로 방향
    grp.userData.T = T;
    const s = Math.sin(ang), c = Math.cos(ang);
    grp.position.set(x, 0, z);
    // 로컬 x축 = 도로 법선(-uz, ux), 로컬 z축 = 진행 반대 방향(오른손 좌표계)
    grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-c, 0, s), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-s, 0, -c)));
    G().scene?.add(grp);
    return grp;
  }
  function tolls(g, P) {
    near = [];
    if (!HW) return;
    const seoul = origN >= 0 && nearSeoul(g, P.x, P.z);
    for (const T of HW.tolls) {
      const d = hypot(T[1] - P.x, T[2] - P.z);
      if (d < 1500) near.push(T);
      let grp = plazas.get(T);
      if (d < 1800 && !grp && !seoul && env.THREE) plazas.set(T, grp = plaza(T));
      else if (grp && d > 2400) { grp.removeFromParent(); grp.traverse(o => { o.geometry?.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); plazas.delete(T); continue; }
      if (grp && env.surfaceAt) { const y = env.surfaceAt(T[1], T[2], 5000); if (Number.isFinite(y)) grp.position.y = y; }
    }
  }
  // 요금소 앞뒤 150 m: 지붕 아래 30 km/h, 멀어질수록 1.6 m/s2 가감속(추정). 해당 없으면 0
  function tollV(x, z) {
    for (const T of near) {
      const s = Math.sin(T[3]), c = Math.cos(T[3]), dx = x - T[1], dz = z - T[2], a = dx * s + dz * c, o = -dx * c + dz * s;
      if (Math.abs(a) < 150 && o > T[4] - 4 && o < T[5] + 4) return Math.sqrt(69 + 3.2 * max(0, Math.abs(a) - 12));
    }
    return 0;
  }
  return {
    get stats() { return { added, nodes: nodeGrid.size, origN, lights: lightsAdded, dens, city, tolls: near.length, plazas: plazas.size }; },
    tollV,
    get hw() { return HW; },
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 2;
      const tr = G().traffic, P = G().st?.pos;
      if (!tr?.graph || !P) return;
      ingest(tr, P);
      dens = density(tr.graph, P);
      if (dens == null) delete globalThis.__trDn; else globalThis.__trDn = dens;
      tolls(tr.graph, P);
    },
  };
}
