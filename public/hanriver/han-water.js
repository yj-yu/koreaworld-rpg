// 한강 선착장(부잔교, 연결 다리, 계류 말뚝)과 한강버스, 유람선 운항 (Vite 번들 밖 모듈, src/lazy-entry.js가 URL로 부른다)
// 데이터: public/data/hangang-water.json (scripts/build-hangang-water.mjs, Overture base/infrastructure ferry_terminal, OSM ODbL)
//   선착장 건물 자체는 청크 건물로 그려지고, 이 모듈은 그 둘레의 부잔교, 물가까지 이어지는 연결 다리, 계류 말뚝을 그린다.
//   부잔교 크기, 연결 다리, 배 모양은 한강 선착장과 쌍동선의 일반형 추정이며 선착장별 실측이 아니다. 위치와 방향만 실제 데이터.
// 배: 한강버스는 선착장을 서쪽에서 동쪽 순서로 오가며(정박 40초), 유람선은 유람선 선착장에서 동쪽으로 갔다가 돌아온다.
// 한강공원 야외수영장: public/data/hangang-pools.json (scripts/build-hangang-pools.mjs, OSM 수영장 면, 데크 높이는 둘레 지형), 물면과 테두리. 물 색,테두리 폭은 추정.
// Draw call: 선착장 1, 배 선체 1, 배 창 1 (인스턴스), 수영장 물 1, 수영장 테두리 1, 지역 항구 어선 1, 여객선 1(port-boats.js, 보일 때만), 농기계 1(traffic-ext/farm-vehicles.js, 농촌에서만), 항만 야드 장비 1과 컨테이너 더미 1(traffic-ext/harbour-yards.js, 야드 2 km 안에서만), 주유소 앞마당 1(traffic-ext/fuel-stations.js, 지방 주유소 근처에서만), OSM 주유소 더,전기차 충전 칸 1(같은 파일 createOsmFuelStations, 근처에서만), 차도선 1과 차 1(traffic-ext/ferries.js, 항로 3.5 km 안에서만)
const { hypot, sin, cos, atan2, min, max, floor, PI } = Math;

export function createHanWater({ THREE, scene, assetUrl }) {
  const api = { piers: [], boats: [], update(dt, P, tod) { hanUpdate(dt, P, tod); for (const x of extra) x.update(dt, P, tod); }, dispose() { hanDispose(); disposed = true; for (const x of extra) x.dispose(); } };
  let disposed = false, hanUpdate = () => {}, hanDispose = () => {};
  const extra = [];
  // 지역 항구 어선,여객선(public/hanriver/port-boats.js): 같은 갱신 고리를 쓴다(번들 밖, src/main.js가 R.hw.update를 부른다)
  // 농촌 농기계(public/traffic-ext/farm-vehicles.js), 지방 주유소 앞마당(public/traffic-ext/fuel-stations.js, 간판 묶음 + OSM 묶음)도 같은 고리
  // 부산 신항, 광양항 컨테이너 야드 장비와 더미(public/traffic-ext/harbour-yards.js, V33)도 같은 고리
  // 목포, 여수, 통영 차도선(public/traffic-ext/ferries.js: 시간표대로 섬 선착장을 오가는 작은 카페리와 부두 차 줄)도 같은 고리
  for (const [u, f] of [['./port-boats.js', 'createPortBoats'], ['../traffic-ext/farm-vehicles.js', 'createFarmVehicles'], ['../traffic-ext/fuel-stations.js', 'createFuelStations'], ['../traffic-ext/fuel-stations.js', 'createOsmFuelStations'], ['../traffic-ext/harbour-yards.js', 'createHarbourYards'], ['../traffic-ext/ferries.js', 'createFerries']])
    import(u).then(m => { if (!disposed) extra.push(m[f]({ THREE, scene, assetUrl })); }).catch(e => console.warn('[han-water]', u, e));
  if (globalThis.__game) globalThis.__game.hanWater = api;
  fetch(assetUrl('data/hangang-water.json')).then(r => r.json()).then(d => { if (!disposed) build(d); }).catch(e => console.warn('[han-water]', e));
  fetch(assetUrl('data/hangang-pools.json')).then(r => r.json()).then(d => { if (!disposed) buildPools(d.pools); }).catch(e => console.warn('[han-water] pools', e));
  const poolParts = [];

  // 단순 귀 자르기 삼각분할 (볼록,오목 단순 다각형, 꼭짓점 수십 개)
  const earcut = P => {
    const n = P.length, idx = [...Array(n).keys()], out = [];
    let a2 = 0; for (let i = 0, j = n - 1; i < n; j = i++) a2 += P[j][0] * P[i][1] - P[i][0] * P[j][1];
    const s = a2 > 0 ? 1 : -1, cr = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s;
    const inT = (p, a, b, c) => cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0;
    let guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      let cut = false;
      for (let k = 0; k < idx.length; k++) {
        const i0 = idx[(k + idx.length - 1) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length], A = P[i0], B = P[i1], C = P[i2];
        if (cr(A, B, C) <= 1e-9) continue;
        if (idx.some(j => j !== i0 && j !== i1 && j !== i2 && inT(P[j], A, B, C))) continue;
        out.push(i0, i1, i2); idx.splice(k, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (idx.length === 3) out.push(...idx);
    return out;
  };
  function buildPools(pools) {
    if (!pools?.length) return;
    const W = { p: [], i: [] }, R = mk(), rim = lin(0xd9dcd6), rimSide = lin(0xa9aca6), tile = lin(0x5fb7d4);
    for (const { p, y } of pools) {
      // 물면: 데크보다 0.06 m 위(지형 위에 얹음), 테두리: 바깥으로 0.8 m, 0.2 m 높이
      const o = W.p.length / 3, P = p.map(([x, z]) => [x, z]);
      for (const [x, z] of P) W.p.push(x, y + 0.06, z);
      for (const t of earcut(P)) W.i.push(o + t);
      let a2 = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a2 += P[j][0] * P[i][1] - P[i][0] * P[j][1];
      const sg = a2 > 0 ? -1 : 1;
      for (let i = 0; i < P.length; i++) {
        const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dz = B[1] - A[1], L = hypot(dx, dz);
        if (L < 0.05) continue;
        const nx = -dz / L * sg * 0.8, nz = dx / L * sg * 0.8, y0 = y + 0.02, y1 = y + 0.2;
        quad(R, [A[0], y1, A[1]], [A[0] + nx, y1, A[1] + nz], [B[0] + nx, y1, B[1] + nz], [B[0], y1, B[1]], rim);
        quad(R, [A[0], y0 - 0.6, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], [B[0], y0 - 0.6, B[1]], tile);
        quad(R, [A[0] + nx, y1, A[1] + nz], [A[0] + nx, y0 - 0.3, A[1] + nz], [B[0] + nx, y0 - 0.3, B[1] + nz], [B[0] + nx, y1, B[1] + nz], rimSide);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3));
    wg.setAttribute('normal', new THREE.Float32BufferAttribute(W.p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    wg.setIndex(W.i); wg.computeBoundingSphere();
    const wMat = new THREE.MeshStandardMaterial({ color: 0x2fa6d8, roughness: 0.08, metalness: 0.1, emissive: 0x0a3550, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    const rMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    const wm = new THREE.Mesh(wg, wMat), rm = new THREE.Mesh(geo(R), rMat);
    wm.name = 'hangang-pools-water'; rm.name = 'hangang-pools-rim';
    for (const m of [wm, rm]) { scene.add(m); poolParts.push(m); }
    api.pools = { count: pools.length, water: wm, rim: rm };
  }

  // 정점색 지오메트리 모음
  const mk = () => ({ p: [], n: [], c: [], i: [] });
  const quad = (G, a, b, c, d, col) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const o = G.p.length / 3;
    for (const v of [a, b, c, d]) { G.p.push(v[0], v[1], v[2]); G.n.push(nx, ny, nz); G.c.push(col[0], col[1], col[2]); }
    G.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  // 회전 상자: 중심 (x, z), 축 (ux, uz), 반길이 a, 반폭 b, y0..y1. 위,옆 면 (바닥 없음)
  const obox = (G, x, z, ux, uz, a, b, y0, y1, col, side = col) => {
    const P = (s, t, y) => [x + ux * s - uz * t, y, z + uz * s + ux * t];
    const c = [[-a, -b], [a, -b], [a, b], [-a, b]];
    quad(G, P(c[0][0], c[0][1], y1), P(c[3][0], c[3][1], y1), P(c[2][0], c[2][1], y1), P(c[1][0], c[1][1], y1), col);
    for (let k = 0; k < 4; k++) { const [s0, t0] = c[k], [s1, t1] = c[(k + 1) % 4]; quad(G, P(s0, t0, y0), P(s1, t1, y0), P(s1, t1, y1), P(s0, t0, y1), side); }
  };
  // 두 점 사이 막대 (상자 단면 w x h)
  const bar = (G, A, B, w, h, col) => {
    const dx = B[0] - A[0], dz = B[2] - A[2], L = hypot(dx, dz) || 1e-3, ux = dx / L, uz = dz / L, dy = B[1] - A[1];
    const nx = -uz * w / 2, nz = ux * w / 2, hh = h / 2;
    const v = (P, s, t) => [P[0] + nx * s, P[1] + hh * t, P[2] + nz * s];
    quad(G, v(A, -1, 1), v(A, 1, 1), v(B, 1, 1), v(B, -1, 1), col);
    quad(G, v(A, 1, -1), v(A, -1, -1), v(B, -1, -1), v(B, 1, -1), col);
    quad(G, v(A, 1, 1), v(A, 1, -1), v(B, 1, -1), v(B, 1, 1), col);
    quad(G, v(A, -1, -1), v(A, -1, 1), v(B, -1, 1), v(B, -1, -1), col);
  };
  const geo = G => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
    g.setIndex(G.i); g.computeBoundingSphere(); return g;
  };
  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

  function build(d) {
    const WY = d.waterY || 3.55, top = WY + 0.75;
    const DECK = lin(0xb9b4a8), SIDE = lin(0x2d3b4c), RAIL = lin(0xdfe3e6), PILE = lin(0x3c4148), BAND = lin(0xe0b72a), RUB = lin(0x1d2329), GW = lin(0x8c9298);
    const G = mk();
    for (const p of d.piers) {
      const [cx, cz] = p.c, [ux, uz] = p.u, a = p.hl + 2.5, b = p.hw + 2.5;
      obox(G, cx, cz, ux, uz, a, b, WY - 0.6, top, DECK, SIDE);              // 부잔교
      obox(G, cx, cz, ux, uz, a + 0.25, b + 0.25, top - 0.55, top - 0.25, RUB); // 방현재(고무 띠)
      const P = (s, t, y) => [cx + ux * s - uz * t, y, cz + uz * s + ux * t];
      // 연결 다리: 부잔교 둘레에서 물가에 가장 가까운 점
      let gs = null;
      if (p.shore) {
        const [sx, sz, sy] = p.shore, ls = (sx - cx) * ux + (sz - cz) * uz, lt = -(sx - cx) * uz + (sz - cz) * ux;
        // 직사각형 둘레의 가장 가까운 점
        let es = max(-a, min(a, ls)), et = max(-b, min(b, lt));
        if (Math.abs(ls) <= a && Math.abs(lt) <= b) { if (a - Math.abs(ls) < b - Math.abs(lt)) es = Math.sign(ls) * a; else et = Math.sign(lt) * b; }
        else if (Math.abs(ls) > a && Math.abs(lt) <= b) es = Math.sign(ls) * a; else if (Math.abs(lt) > b && Math.abs(ls) <= a) et = Math.sign(lt) * b;
        const E = P(es, et, top), S = [sx, max(sy, top) + 0.05, sz], L = hypot(S[0] - E[0], S[2] - E[2]);
        if (L > 2) {
          gs = [es, et];
          const dx = (S[0] - E[0]) / L, dz = (S[2] - E[2]) / L, nx = -dz, nz = dx, hw = 1.3;
          const off = (Q, t, y = 0) => [Q[0] + nx * t, Q[1] + y, Q[2] + nz * t];
          quad(G, off(E, -hw, 0.05), off(E, hw, 0.05), off(S, hw, 0.05), off(S, -hw, 0.05), GW);  // 발판
          quad(G, off(E, hw, -0.35), off(E, -hw, -0.35), off(S, -hw, -0.35), off(S, hw, -0.35), PILE);
          for (const t of [-hw, hw]) {
            bar(G, off(E, t, -0.15), off(S, t, -0.15), 0.18, 0.4, PILE);      // 옆 보
            bar(G, off(E, t, 1.15), off(S, t, 1.15), 0.08, 0.08, RAIL);       // 손잡이
            const n = max(2, Math.round(L / 2));
            for (let k = 0; k <= n; k++) { const q = k / n, Q = [E[0] + (S[0] - E[0]) * q, E[1] + (S[1] - E[1]) * q, E[2] + (S[2] - E[2]) * q]; bar(G, off(Q, t, 0.1), off(Q, t, 1.15), 0.06, 0.06, RAIL); }
          }
          // 물가 쪽 받침 기둥
          bar(G, off(S, 0, -0.4), off(S, 0, -2.4), 0.6, 0.6, PILE);
        }
      }
      // 난간: 둘레 2 m 간격 기둥 + 손잡이, 연결 다리 자리 3 m는 비움
      const ring = [[-a, -b], [a, -b], [a, b], [-a, b]];
      for (let k = 0; k < 4; k++) {
        const [s0, t0] = ring[k], [s1, t1] = ring[(k + 1) % 4], L = hypot(s1 - s0, t1 - t0), n = max(1, Math.round(L / 2));
        let open = -1;
        if (gs) { const ds = s1 - s0, dt = t1 - t0, q = ((gs[0] - s0) * ds + (gs[1] - t0) * dt) / (L * L); if (q >= 0 && q <= 1 && hypot(s0 + ds * q - gs[0], t0 + dt * q - gs[1]) < 0.5) open = q; }
        let prev = null;
        for (let j = 0; j <= n; j++) {
          const q = j / n, s = s0 + (s1 - s0) * q, t = t0 + (t1 - t0) * q, cut = open >= 0 && Math.abs(q - open) * L < 1.6;
          const B0 = P(s * 0.995, t * 0.995, top), B1 = P(s * 0.995, t * 0.995, top + 1.1);
          if (!cut) bar(G, B0, B1, 0.07, 0.07, RAIL);
          if (prev && !cut && !prev.cut) bar(G, prev.B1, B1, 0.07, 0.07, RAIL);
          prev = { B1, cut };
        }
      }
      // 계류 말뚝: 강 쪽 두 귀퉁이와 강 쪽 가운데
      const riverT = p.shore ? -Math.sign(-(p.shore[0] - cx) * uz + (p.shore[1] - cz) * ux || 1) : 1;
      for (const s of [-a + 1.2, 0, a - 1.2]) {
        const Q = P(s, riverT * (b + 0.9), 0);
        bar(G, [Q[0], WY - 1.5, Q[2]], [Q[0], top + 3.2, Q[2]], 0.75, 0.75, PILE);
        bar(G, [Q[0], top + 2.6, Q[2]], [Q[0], top + 3.25, Q[2]], 0.8, 0.8, BAND);
      }
      api.piers.push({ name: p.name, kind: p.kind, x: cx, z: cz, dock: P(0, riverT * (b + 6), WY), yaw: atan2(-uz, ux) });
    }
    const pierMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
    const pierMesh = new THREE.Mesh(geo(G), pierMat); pierMesh.name = 'hangang-piers';
    for (const a of [...Object.values(pierMesh.geometry.attributes), pierMesh.geometry.index]) a?.onUpload(function () { this.array = new this.array.constructor(0); }); // 정적 선착장, 업로드 뒤 CPU 사본을 버린다
    scene.add(pierMesh);

    // ── 배 (로컬 +x = 앞, y = 0 수면) ──
    const H = mk(), W = mk();
    const WHITE = lin(0xf2f4f5), HULL = lin(0xe8ecef), NAVY = lin(0x1f3f6e), TEAL = lin(0x1c8fa6), GLASS = lin(0x5a6e80), DARK = lin(0x2a2f35);
    for (const t of [-3.6, 3.6]) { // 쌍동선 선체 두 개 (앞이 뾰족)
      obox(H, -1.5, t, 1, 0, 14.5, 1.15, -0.9, 1.3, HULL);
      obox(H, -1.5, t, 1, 0, 14.6, 1.2, 0.2, 0.55, NAVY);
      const nose = [[13, -1.15], [17.5, 0], [13, 1.15]];
      quad(H, [13, 1.3, t - 1.15], [13, 1.3, t + 1.15], [17.5, 1.3, t], [17.5, 1.3, t], HULL);
      for (const [s0, s1] of [[0, 1], [1, 2]]) { const A = nose[s0], B = nose[s1]; quad(H, [A[0], -0.9, t + A[1]], [B[0], -0.9, t + B[1]], [B[0], 1.3, t + B[1]], [A[0], 1.3, t + A[1]], HULL); }
    }
    obox(H, 0, 0, 1, 0, 15.5, 4.9, 1.1, 1.6, WHITE);              // 갑판
    obox(H, -1, 0, 1, 0, 12, 4.4, 1.6, 2.3, WHITE);               // 객실 아래 벽
    obox(H, -1, 0, 1, 0, 12, 4.4, 3.7, 4.2, WHITE);               // 객실 위 벽
    obox(H, -1, 0, 1, 0, 12.6, 4.8, 4.2, 4.45, TEAL);             // 지붕 처마 띠
    obox(H, 4.5, 0, 1, 0, 3.2, 2.6, 4.45, 5.9, WHITE);            // 조타실
    obox(H, 4.5, 0, 1, 0, 3.4, 2.8, 5.9, 6.15, DARK);
    for (const t of [-4.4, 4.4]) for (let s = -12; s < 12; s += 2) obox(H, -1 + s + 1, t, 1, 0, 0.12, 0.05, 2.3, 3.7, WHITE); // 창틀
    obox(W, -1, 0, 1, 0, 11.95, 4.36, 2.3, 3.7, GLASS);          // 객실 창 띠
    obox(W, 4.5, 0, 1, 0, 3.15, 2.55, 4.6, 5.75, GLASS);          // 조타실 창
    const hullGeo = geo(H), winGeo = geo(W);
    const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide });
    const winMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });

    const routeIdx = d.route || [], bus = routeIdx.map(i => api.piers[i]).filter(Boolean);
    const spine = d.spine || [];
    // 두 정박점 사이 경로: 정박점 → 강 가운데(스파인) → 스파인을 따라 → 강 가운데 → 정박점
    const proj = (x, z) => { let best = [1e18, 0, x, z]; let acc = 0; for (let k = 0; k + 1 < spine.length; k++) { const [ax, az] = spine[k], [bx, bz] = spine[k + 1], dx = bx - ax, dz = bz - az, L = hypot(dx, dz), t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), qx = ax + dx * t, qz = az + dz * t, dd = hypot(x - qx, z - qz); if (dd < best[0]) best = [dd, acc + L * t, qx, qz]; acc += L; } return best; };
    const atS = s => { let acc = 0; for (let k = 0; k + 1 < spine.length; k++) { const [ax, az] = spine[k], [bx, bz] = spine[k + 1], L = hypot(bx - ax, bz - az); if (s <= acc + L || k + 2 === spine.length) { const t = max(0, min(1, (s - acc) / L)); return [ax + (bx - ax) * t, az + (bz - az) * t]; } acc += L; } return [0, 0]; };
    const leg = (A, B) => {
      const pa = proj(A.dock[0], A.dock[2]), pb = proj(B.dock[0], B.dock[2]), pts = [[A.dock[0], A.dock[2]]];
      const mid = (q, D) => [D[0] + (q[2] - D[0]) * 0.55, D[2] + (q[3] - D[2]) * 0.55];
      pts.push(mid(pa, A.dock));
      const dir = Math.sign(pb[1] - pa[1]) || 1;
      for (let s = pa[1] + dir * 250; dir * (pb[1] - s) > 250; s += dir * 120) pts.push(atS(s));
      pts.push(mid(pb, B.dock)); pts.push([B.dock[0], B.dock[2]]);
      // 모서리 둥글게 (Chaikin 2회)
      let P = pts;
      for (let it = 0; it < 2; it++) { const Q = [P[0]]; for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
      const D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
      return { P, D, L: D[D.length - 1] };
    };
    const legs = [];
    for (let k = 0; k + 1 < bus.length; k++) legs.push(leg(bus[k], bus[k + 1]));
    for (let k = bus.length - 1; k > 0; k--) legs.push(leg(bus[k], bus[k - 1]));
    const cruiseP = api.piers.find(p => p.kind === 'cruise');
    let cruiseLeg = null;
    if (cruiseP) { const pc = proj(cruiseP.dock[0], cruiseP.dock[2]), far = { dock: (q => [q[0], 0, q[1]])(atS(pc[1] + 4200)) }; cruiseLeg = [leg(cruiseP, far), leg(far, cruiseP)]; }

    const SPEED = 8.5, DWELL = 40, CSPEED = 4.5;
    const cyc = legs.map(l => l.L / SPEED + DWELL), T = cyc.reduce((s, v) => s + v, 0);
    const NB = legs.length ? 4 : 0, NC = cruiseLeg ? 1 : 0, N = NB + NC;
    if (!N) return;
    const hullI = new THREE.InstancedMesh(hullGeo, hullMat, N), winI = new THREE.InstancedMesh(winGeo, winMat, N);
    hullI.name = 'hangang-boats'; winI.name = 'hangang-boat-windows';
    for (const m of [hullI, winI]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const sample = (l, dist) => {
      let k = 1; while (k < l.D.length - 1 && l.D[k] < dist) k++;
      const a = l.P[k - 1], b = l.P[k], t = (dist - l.D[k - 1]) / ((l.D[k] - l.D[k - 1]) || 1);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(-(b[1] - a[1]), b[0] - a[0])];
    };
    const place = (i, x, z, yaw, t, s) => {
      Q.setFromAxisAngle(Y, yaw); V.set(x, WY + 0.05 + sin(t * 0.9 + i) * 0.06, z); Sc.setScalar(s);
      M.compose(V, Q, Sc); hullI.setMatrixAt(i, M); winI.setMatrixAt(i, M);
    };
    const night = new THREE.Color(8, 6.2, 3.6), day = new THREE.Color(0.35, 0.37, 0.4);
    let t0 = 0;
    hanUpdate = (dt, P, tod) => {
      t0 += dt;
      for (let i = 0; i < NB; i++) {
        let t = (t0 + i * T / NB) % T, k = 0;
        while (t > cyc[k]) { t -= cyc[k]; k++; }
        const l = legs[k], run = l.L / SPEED;
        const [x, z, yaw] = sample(l, t < run ? t * SPEED : l.L);
        place(i, x, z, yaw, t0, 1);
      }
      if (NC) {
        const L0 = cruiseLeg[0], L1 = cruiseLeg[1], ct = L0.L / CSPEED + 60 + L1.L / CSPEED + 300; let t = t0 % ct, x, z, yaw;
        if (t < L0.L / CSPEED) [x, z, yaw] = sample(L0, t * CSPEED);
        else if ((t -= L0.L / CSPEED) < 60) [x, z, yaw] = sample(L0, L0.L);
        else if ((t -= 60) < L1.L / CSPEED) [x, z, yaw] = sample(L1, t * CSPEED);
        else [x, z, yaw] = sample(L1, L1.L);
        place(NB, x, z, yaw, t0, 1.45);
      }
      hullI.instanceMatrix.needsUpdate = winI.instanceMatrix.needsUpdate = true;
      const lit = tod === 'night' ? 1 : tod === 'sunset' ? 0.6 : 0;
      winMat.color.copy(day).lerp(night, lit);
    };
    api.boats = { count: N, mesh: hullI, at: i => { hullI.getMatrixAt(i, M); V.setFromMatrixPosition(M); return [V.x, V.y, V.z]; } };
    hanDispose = () => {
      disposed = true;
      for (const m of [pierMesh, hullI, winI, ...poolParts]) { scene.remove(m); m.geometry.dispose(); }
      poolParts.forEach(m => m.material.dispose());
      [pierMat, hullMat, winMat].forEach(m => m.dispose());
    };
  }
  return api;
}
