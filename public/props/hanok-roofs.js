// 지방 한옥 마을(전주 한옥마을, 경주 황리단길, 안동 하회 등 korea-atlas.json cfg.hanok 원 = 저장소 추정 구역) 낮은 기와집에 곡선 기와 지붕.
//   워커가 기와 우진각(gw)을 못 씌운 집(ㄱ,ㄷ자, 폭 10m 넘음 등 직사각형 판정 밖)은 납작한 먹색 평지붕이었고, roof-life가 그 위에 칼라 강판 박공이나 옥상 살림을 얹었다.
//   절차적 추정(실측 아님: 지붕 꼴,높이 데이터 없음, 한옥 팔작,우진각 지붕을 단순화한 오목 우진각 + 처마 끝 들림)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 대상(isHanokHouse, public/props/roof-life.js의 옥상 살림,강판 지붕 제외 규칙과 같은 식): 충돌체 건물 k=2, 기와 우진각 gw,용마루 ridge,옥탑 tank,띠 ledge,묶음 bx 아님, 꼭짓점 4+,
//   중심이 cfg.hanok 원 안, 높이 h = 옥상 − min(꼭짓점 지반 평균, 중심 지반) 2.5~8.5m
// 날개 나눔: 가장 긴 변 방향 축(u, w). 길이 1m+ 변이 모두 축에서 12° 안이면 직교 다각형 → 꼭짓점 u,w 좌표(0.3m 안은 하나로) 격자 칸 중 안쪽 칸으로
//   직사각형을 욕심껏 고름(아직 안 덮인 칸 넓이가 가장 큰, 모두 안쪽 칸인 직사각형, 짧은 변 2.5m+, 날개 4개까지; 이미 덮인 칸과 겹쳐도 됨 → ㄱ자 모서리에서 지붕이 엇물림).
//   직교 아니면 넓이 ≥ 축 bbox × 0.8일 때 bbox 하나, 아니면 생략
// 지붕(날개마다): 긴 축 반길이 A = A′ + 처마, 반폭 B = B′ + 처마(처마 0.6m, 처마 모서리가 다른 건물에 들면 0.15m), 높이 Hr = clamp(0.62 B′, 1.2, 3.2), 밑면 y = 옥상 + 0.02
//   단위 지오메트리(x ±1 긴 축, z ±1, y 0~1): 앞뒤 사다리꼴 면 + 양 끝 삼각 면, 경사 오목 y = v^1.45, 처마 모서리 들림 0.14, e³, (1 − v)²(e = 모서리 쪽 0~1),
//   용마루 반길이 ρ = 1 − B/A: 기본 꼴 ρ = 1에 morph 0(ρ = 0 사각뿔, 상대값) 영향 = B/A. 색 = 먹기와(팔레트 8, 처마 쪽 어둡게) × 집마다 ±6%
//   용마루: 길이 2(A − B) + 0.5, 0.3 × 0.34m 먹색 기와 단(가운데 = 지붕 꼭대기 + 0.05). 전엔 회백 0.22 × 0.3m라 멀리서 흰 줄로 보였음(shots-1211-m 2)
// 메시 2개(DC +2): 0 지붕(양면 Lambert, morph), 1 용마루 상자. 이 모듈 지붕 대상 중 워커 물탱크가 있는 집은 평지붕 그대로. 충돌체 없음(옥상 착지는 평지붕 그대로)
export function make(L) {
  const { THREE, createStreetProps, pip, ring, run, isBldg, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, abs: Mabs, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GIWA = [0.196, 0.212, 0.235], RIDGE = lin(GIWA.map(v => v * 0.78));
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // cfg.hanok [[lat, lon, r]] → [[x, z, r²]]
  const circlesOf = o => {
    const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin;
    return C && O ? C.map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r * r]) : [];
  };
  const inHanok = (hk, x, z) => hk.some(([hx, hz, r2]) => (x - hx) ** 2 + (z - hz) ** 2 <= r2);
  // roof-life.js와 같은 식(그쪽은 이 집에 옥상 살림,강판 지붕을 두지 않음)
  const isHanokHouse = (b, hk, H) => {
    if (!hk.length || b.k !== 2 || b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || !(b.pts?.length >= 8)) return null;
    const [cx, cz, s, n, gs] = ring(b.pts, H);
    if (!inHanok(hk, cx, cz)) return null;
    const h = b.top - Mmin(gs / n, H(cx, cz));
    return h >= 2.5 && h <= 8.5 ? { cx, cz, s, n, h } : null;
  };
  // 날개 직사각형 [{ a0, a1, w0, w1 }](축 좌표)
  function wings(P, n, ux, uz, area) {
    const A = [], W = [];
    for (let i = 0; i < n; i++) { A.push(P[i * 2] * ux + P[i * 2 + 1] * uz); W.push(P[i * 2 + 1] * ux - P[i * 2] * uz); }
    let ortho = true;
    for (let i = 0; i < n && ortho; i++) {
      const j = (i + 1) % n, da = A[j] - A[i], dw = W[j] - W[i], l = Mhypot(da, dw);
      if (l < 1) continue;
      const t = Mabs(Matan2(dw, da)) % (PI / 2);
      if (Mmin(t, PI / 2 - t) > 12 * PI / 180) ortho = false;
    }
    const a0 = Mmin(...A), a1 = Mmax(...A), w0 = Mmin(...W), w1 = Mmax(...W);
    if (!ortho) return area >= 0.8 * (a1 - a0) * (w1 - w0) ? [{ a0, a1, w0, w1 }] : [];
    const uniq = v => { const s = [...v].sort((p, q) => p - q), o = [s[0]]; for (const x of s) if (x - o[o.length - 1] > 0.3) o.push(x); return o; };
    const ga = uniq(A), gw = uniq(W), NA = ga.length - 1, NW = gw.length - 1;
    if (NA < 1 || NW < 1 || NA * NW > 144) return [];
    const xz = (a, w) => [a * ux - w * uz, a * uz + w * ux];
    const inside = [], cov = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NW; j++) { inside.push(pip(...xz((ga[i] + ga[i + 1]) / 2, (gw[j] + gw[j + 1]) / 2), P)); cov.push(false); }
    const at = (i, j) => i * NW + j, out = [];
    for (let k = 0; k < 4; k++) {
      let best = null, bs = 0;
      for (let i0 = 0; i0 < NA; i0++) for (let i1 = i0; i1 < NA; i1++) for (let j0 = 0; j0 < NW; j0++) for (let j1 = j0; j1 < NW; j1++) {
        if (ga[i1 + 1] - ga[i0] < 2.5 || gw[j1 + 1] - gw[j0] < 2.5) continue;
        let ok = true, nu = 0;
        for (let i = i0; i <= i1 && ok; i++) for (let j = j0; j <= j1; j++) { if (!inside[at(i, j)]) { ok = false; break; } if (!cov[at(i, j)]) nu += (ga[i + 1] - ga[i]) * (gw[j + 1] - gw[j]); }
        if (ok && nu > bs + 1e-6) { bs = nu; best = [i0, i1, j0, j1]; }
      }
      if (!best || bs < 4) break;
      const [i0, i1, j0, j1] = best;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cov[at(i, j)] = true;
      out.push({ a0: ga[i0], a1: ga[i1 + 1], w0: gw[j0], w1: gw[j1 + 1] });
    }
    return out;
  }
  // 반환 [{ t: 0 지붕 / 1 용마루, x, y, z, yaw, s, m(모프 영향, 지붕만), col }]
  function* placeSteps({ coll: list, H, hk }) {
    const out = [], B = list.filter(b => isBldg(b) && b.pts?.length >= 6);
    const inOther = (x, z, me) => B.some(o => o !== me && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    // 워커가 평지붕에 그린 물탱크(충돌체 tank, bx,bz = 건물 x0,z0; 높이 0.8~1.2m)는 지울 수 없어 곡선 지붕을 뚫고 흰 상자로 보임(shots-1211-m 2): 그 집은 평지붕 그대로
    const tanks = new Set(list.filter(o => o.tank).map(o => o.bx + ',' + o.bz));
    let k = 0;
    for (const b of list) {
      const hh = isHanokHouse(b, hk, H);
      if (!hh || tanks.has(b.x0 + ',' + b.z0)) continue;
      if (++k % 8 === 0) yield;
      const P = b.pts, n = P.length >> 1;
      let bl = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Mhypot(dx, dz); if (l > bl) { bl = l; ux = dx / l; uz = dz / l; } }
      const tone = 0.94 + 0.12 * ((Mabs(Mround(hh.cx * 1.3 + hh.cz * 0.7)) % 7) / 6), col = lin(GIWA.map(v => v * tone));
      for (const r of wings(P, n, ux, uz, Mabs(hh.s) / 2)) {
        const am = (r.a0 + r.a1) / 2, wm = (r.w0 + r.w1) / 2, la = (r.a1 - r.a0) / 2, lw = (r.w1 - r.w0) / 2, alongA = la >= lw;
        const Ap = alongA ? la : lw, Bp = alongA ? lw : la, ex = alongA ? ux : -uz, ez = alongA ? uz : ux, fx = -ez, fz = ex;
        const cx = am * ux - wm * uz, cz = am * uz + wm * ux;
        let ov = 0.6;
        for (const [sa, sb] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inOther(cx + ex * (Ap + 0.6) * sa + fx * (Bp + 0.6) * sb, cz + ez * (Ap + 0.6) * sa + fz * (Bp + 0.6) * sb, b)) { ov = 0.15; break; }
        const A = Ap + ov, Bw = Bp + ov, Hr = Mmin(3.2, Mmax(1.2, 0.62 * Bp)), y = b.top + 0.02, yaw = Matan2(-ez, ex);
        out.push({ t: 0, x: cx, y, z: cz, yaw, s: [A, Hr, Bw], m: Bw / A, col });
        out.push({ t: 1, x: cx, y: y + Hr + 0.05, z: cz, yaw, s: [2 * (A - Bw) + 0.5, 0.3, 0.34], col: RIDGE });
      }
    }
    return out;
  }
  // 단위 오목 우진각 지붕(ρ = 1 기본 + morph 0 = ρ 0 상대 이동)
  function buildRoofGeometry() {
    const NU = 12, NV = 6, pos = [], pos0 = [], col = [], idx = [];
    const Y = (u, v) => v ** 1.45 + 0.14 * Mabs(2 * u - 1) ** 3 * (1 - v) ** 2;
    // 면: eave(u) → ridge(u, ρ). 앞(z +1), 뒤(z −1), 끝(x +1), 끝(x −1)
    const faces = [
      { e: u => [-1 + 2 * u, 1], r: (u, p) => [(-1 + 2 * u) * p, 0] },
      { e: u => [1 - 2 * u, -1], r: (u, p) => [(1 - 2 * u) * p, 0] },
      { e: u => [1, 1 - 2 * u], r: (u, p) => [p, 0] },
      { e: u => [-1, -1 + 2 * u], r: (u, p) => [-p, 0] },
    ];
    for (const f of faces) {
      const b0 = pos.length / 3;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const u = i / NU, v = j / NV, [ex, ez] = f.e(u), [r1x, r1z] = f.r(u, 1), [r0x, r0z] = f.r(u, 0), y = Y(u, v);
        pos.push(ex + (r1x - ex) * v, y, ez + (r1z - ez) * v);
        pos0.push((r0x - r1x) * v, 0, (r0z - r1z) * v);
        const c = 0.72 + 0.28 * v; col.push(c, c, c);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = b0 + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    }
    // 공용 L.THREE에 BufferGeometry가 없음: PlaneGeometry(BufferGeometry 하위)를 그릇으로 쓰고 속성을 갈아 끼움
    const g = new THREE.PlaneGeometry(1, 1);
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(pos0), 3)];
    g.morphTargetsRelative = true;
    return g;
  }
  const MAX = [3000, 3000];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), MO = { morphTargetInfluences: [0] };
    const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX[1]);
    cap.name = 'hanok-roofs-ridge'; cap.count = 0; cap.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cap.setColorAt(0, C.set(1, 1, 1)); o.scene.add(cap); warm(cap);
    let all;
    const api = createStreetProps({
      ...o, geometry: buildRoofGeometry(), material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, hk: circlesOf(o) }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
          if (!it.t) { MO.morphTargetInfluences[0] = it.m; m.setMorphAt(i, MO); }
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.morphTexture) m.morphTexture.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0 || !m.frustumCulled; });
      },
      onDispose: () => { o.scene.remove(cap); cap.dispose(); cap.geometry.dispose(); cap.material.dispose(); },
    });
    // 모프 표는 첫 setMorphAt 때 그때 count 크기로 만들어지므로 용량으로 한 번 만듦(metal-roofs와 같음)
    const m0 = api.mesh, c0 = m0.count;
    m0.setColorAt(0, C.set(1, 1, 1)); m0.count = m0.instanceMatrix.count; m0.setMorphAt(0, MO); m0.count = c0; m0.morphTexture.needsUpdate = true;
    m0.name = 'hanok-roofs';
    api.meshes = all = [m0, cap];
    return api;
  };
  return { circlesOf, inHanok, isHanokHouse, wings, placeSteps, place: o => run(placeSteps(o)), buildRoofGeometry, create };
}
