// 지방 고속도로 휴게소: 주차장(아스팔트 판, 흰 칸 선), 낮은 건물 앞 차양, 세운 승용차와 버스. 절차적 추정(실측 아님: 주차장 모양,차 수 자료 없음, 상호 표시 없음)
// 자리: public/props/rest-areas.json(scripts/bake-regional-rest-areas.mjs: '휴게소' 이름 점 묶음 + 등급 0 도로 220 m 안)
//   로컬 틀: 원점 o(도로 중심선), u = 도로 방향, n = 휴게소 쪽. 묶음 점 c = o + n,d(cu = 0)
// 건물: c 둘레 100 m 안(15 m 간격 표본) 건물 조각 중 n > 도로 반폭 + 27, |u| < 150, 면적 250 ~ 12000㎡이고 앞면이 주차장 시작 + 8m보다 먼 가장 큰 것. 앞면 nF = 꼭짓점 최소 n
//   없으면 낮은 건물 하나(48 × 16m, 높이 5.5m)를 그림: 앞면 nF = 반폭 + 62, 50, 75, u = 0, ±30, ±60 순서로 네 모서리,가운데가 건물,차도,물 밖인 첫 자리
//   차양: 건물 앞면을 따라(길이 = 건물 u 폭, 80m까지) 깊이 6m, 높이 4.2m 판 + 7m마다 기둥
// 주차장: n = 반폭 + 12 ~ nF − 10, u = 건물 u 폭 ± 25(140m까지). 맨 앞(도로 쪽) 12m 버스 줄 + 8m 통로, 그 뒤 승용차 줄(5m)이 7m 통로 / 등 맞댐 번갈아
//   아스팔트 판 10 × 6m 칸(가운데,네 모서리가 건물,차도(등급 ≤ 5) 0.5m,물 밖일 때만), 칸 선 2.5m(버스 4m)마다 흰 선
//   승용차: 칸마다 해시 < 0.4(몸통 + 어두운 유리 윗부분, 색 6가지), 버스: 4m 칸마다 해시 < 0.35, 5대까지(몸통 + 창 띠). 차체 네 모서리도 같은 검사
//   비탈: 판은 네 모서리 지반에 맞춘 기울기로 눕히고 지반이 판을 뚫지 않는 높이에 둔다(수평 판은 비탈에 반쯤 묻혀 검은 톱니로 보였음). 칸 선과 차는 판 위에 같은 기울기로 놓인다
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 rest-areas. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// [BLDG-B] 정적 차가 없는 빈 칸(버스 줄 u, 승용차 [u, 줄 n, 줄 번호 k])과 주차장 틀, 건물,물 검사 ok(x, z)를 자리마다 scene.userData.restLots(Map 자리 id -> lot)에 넘긴다(public/traffic-ext/rest-stops.js)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o); 자료는 이 모듈 URL 기준(받기 전엔 빈 층)
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, max: Mmax, min: Mmin, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const ASPH = lin([0.33, 0.335, 0.34]), LINE = lin([0.9, 0.9, 0.88]), CANOPY = lin([0.86, 0.86, 0.84]), POST = lin([0.55, 0.57, 0.6]), WALL = lin([0.78, 0.74, 0.66]), ROOF = lin([0.42, 0.45, 0.48]);
  const CARS = [[0.88, 0.88, 0.87], [0.7, 0.71, 0.73], [0.1, 0.1, 0.11], [0.42, 0.43, 0.45], [0.14, 0.22, 0.42], [0.6, 0.1, 0.1]].map(lin), GLASS = lin([0.13, 0.15, 0.18]);
  const BUS = [[0.92, 0.92, 0.9], [0.62, 0.78, 0.88], [0.9, 0.86, 0.72]].map(lin);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const hs = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Mfloor(v); };
  const C0 = 500;
  const sitesOf = data => (data?.sites || []).map(s => ({ ...s, ox: s.o[0], oz: s.o[1], ux: s.u[0], uz: s.u[1], nx: s.n[0], nz: s.n[1] }));
  const xzOf = (s, u, n) => [s.ox + s.ux * u + s.nx * n, s.oz + s.uz * u + s.nz * n];
  // 자리마다 닻 청크 = 주차장 가운데(n = 반폭 + 40) 청크
  const byChunk = sites => { const m = new Map(); for (const s of sites) { const [x, z] = xzOf(s, 0, s.hw + 40), k = Mfloor(x / C0) + ',' + Mfloor(z / C0); if (!m.has(k)) m.set(k, []); m.get(k).push(s); } return m; };
  const area = P => { let a = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Mabs(a / 2); };
  // 자기 3D 모델이 선 휴게소(군산, 정읍녹두장군, 섬진강, 기흥, 안성): 자리 id -> 모델 건물의 [u0, u1, 앞면 n]. 주차장은 그대로 두고 건물과 차양만 그리지 않는다
  const OWN = { 9: [31.6, 110.7, 115.5], 17: [-82.5, 24.1, 89.1], 63: [41.4, 125.2, 49], 29: [65.6, 192.1, 131.8], 33: [-75.5, 72.1, 168.6] };
  // 반환 [{ x, y(가운데), z, yaw, s, col }], 기록 placeSteps.last = { sites, built, canopies, tiles, cars, buses }
  function* placeSteps({ tx, tz, bAt, rd, H, ter, cover, chunks, lots }) {
    const out = [], S = chunks.get(tx + ',' + tz) || [], stat = { sites: 0, built: 0, canopies: 0, tiles: 0, cars: 0, buses: 0 };
    const bld = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const free = (x, z, pad = 0.5) => !bld(x, z) && !rd(x, z, pad, 5) && cover?.(x, z) !== 3 && (!ter || ter(x, z));
    for (const s of S) {
      yield;
      const yawU = Matan2(-s.uz, s.ux), yawN = Matan2(-s.nz, s.nx), at = (u, n) => xzOf(s, u, n);
      const box = (u, n, y, sz, col, yaw = yawU) => { const [x, z] = at(u, n); out.push({ x, y, z, yaw, s: sz, col }); };
      const rect = (u, n, hu, hn) => [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => at(u + a * hu, n + b * hn));
      const nA0 = s.hw + 12;
      // 건물 찾기
      const [cx, cz] = at(0, s.d), seen = new Set();
      const own = OWN[s.id];
      let best = own ? { A: 1, u0: own[0], u1: own[1], n0: own[2] } : null;
      if (!own) for (let a = -100; a <= 100; a += 15) for (let b = -100; b <= 100; b += 15) for (const o of bAt(cx + a, cz + b)) {
        if (seen.has(o) || !isBldg(o) || !(o.pts?.length >= 6)) continue;
        seen.add(o);
        const P = o.pts, A = area(P);
        let mu = 0, mn = 0, u0 = Infinity, u1 = -Infinity, n0 = Infinity;
        for (let i = 0; i < P.length; i += 2) { const dx = P[i] - s.ox, dz = P[i + 1] - s.oz, u = dx * s.ux + dz * s.uz, n = dx * s.nx + dz * s.nz; mu += u; mn += n; u0 = Mmin(u0, u); u1 = Mmax(u1, u); n0 = Mmin(n0, n); }
        mu /= P.length / 2; mn /= P.length / 2;
        if (A < 250 || A > 12000 || mn < s.hw + 27 || Mabs(mu) > 150 || n0 < nA0 + 8) continue;
        if (!best || A > best.A) best = { A, u0, u1, n0 };
      }
      let bu0, bu1, nF, gen = false;
      if (best) { bu0 = best.u0; bu1 = best.u1; nF = best.n0; }
      else {
        nF = s.hw + 62; bu0 = -24; bu1 = 24;
        for (const f of [62, 50, 75]) for (const u of [0, 30, -30, 60, -60]) {
          if (gen || !rect(u, s.hw + f + 8, 24, 8).every(([x, z]) => free(x, z, 1))) continue;
          nF = s.hw + f; bu0 = u - 24; bu1 = u + 24;
          const g = Mmin(...rect(u, nF + 8, 24, 8).map(([x, z]) => H(x, z)));
          box(u, nF + 8, g + 2.75 - 0.3, [48, 5.5 + 0.6, 16], WALL);
          box(u, nF + 8, g + 5.6, [48.4, 0.3, 16.4], ROOF);
          gen = true; stat.built++;
        }
      }
      // 차양
      const cl = Mmin(80, bu1 - bu0), cm = (bu0 + bu1) / 2;
      if (!own && (best || gen) && cl >= 8 && rect(cm, nF - 3, cl / 2, 3).every(([x, z]) => !bld(x, z) && cover?.(x, z) !== 3)) {
        const g = Mmin(...rect(cm, nF - 3, cl / 2, 3).map(([x, z]) => H(x, z)));
        box(cm, nF - 3, g + 4.2, [cl, 0.35, 6], CANOPY);
        for (let u = cm - cl / 2 + 1; u <= cm + cl / 2 - 1 + 1e-6; u += 7) box(u, nF - 5.6, g + 2.1, [0.3, 4.2, 0.3], POST);
        stat.canopies++;
      }
      // 주차장
      const nB = nF - 10, lu0 = Mmax(bu0 - 25, cm - 70), lu1 = Mmin(bu1 + 25, cm + 70);
      // 진출입 연결로가 본선과 주차장 사이를 따라 지나는 곳(연결로가 따로 그려진 휴게소)은 버스 줄을 그 길 너머에서 시작한다(추정).
      // 주차장 폭의 3할 넘게 차도인 줄만 본다(주차장을 가로질러 들어오는 길은 칸마다 따로 비운다). 버스 줄과 승용차 두 줄 자리(32 m)는 남긴다.
      let nA = nA0;
      for (let n = nA0; n <= nA0 + 18 && n + 1 <= nB - 32; n++) {
        let hit = 0, all = 0;
        for (let u = lu0; u <= lu1; u += 5) { all++; const [x, z] = at(u, n); if (rd(x, z, 0.5, 5)) hit++; }
        if (hit > all * 0.3) nA = n + 1;
      }
      if (nB - nA < 20) { stat.sites++; continue; }
      const decks = new Map(), slab = (u, n, y, sz, col, yaw, gu, gn) => { box(u, n, y, sz, col, yaw); out.at(-1).g = [gu * s.ux + gn * s.nx, gu * s.uz + gn * s.nz]; };
      // 판 윗면 높이(판 밖이면 지반)와, 길이 l인 물건을 (du, dn) 방향으로 놓을 자리 { y, gu, gn }
      const deckAt = (u, n) => { const a = lu0 + Mfloor((u - lu0) / 10) * 10, b = nA + Mfloor((n - nA) / 6) * 6, d = decks.get(a + ',' + b); return d ? d.y + (u - a - 5) * d.gu + (n - b - 3) * d.gn : H(...at(u, n)) + 0.1; };
      const lie = (u, n, l) => { const y0 = deckAt(u, n - l / 2 + 0.05), y1 = deckAt(u, n + l / 2 - 0.05), m = deckAt(u, n), a = lu0 + Mfloor((u - lu0) / 10) * 10, b = nA + Mfloor((n - nA) / 6) * 6; return { y: Mmax(m, (y0 + y1) / 2), gu: decks.get(a + ',' + b)?.gu || 0, gn: (y1 - y0) / (l - 0.1) }; };
      for (let u = lu0; u + 10 <= lu1 + 1e-6; u += 10) for (let n = nA; n + 6 <= nB + 1e-6; n += 6) {
        const pts = rect(u + 5, n + 3, 5, 3);
        if (!pts.every(([x, z]) => free(x, z))) continue;
        const h = pts.map(p => H(...p)), gu = (h[2] - h[1] + h[4] - h[3]) / 20, gn = (h[3] - h[1] + h[4] - h[2]) / 12;
        const y = Mmax(h[0], ...[1, 2, 3, 4].map(i => h[i] - (i % 2 ? -5 : 5) * gu - (i > 2 ? 3 : -3) * gn));
        decks.set(u + ',' + n, { y: y + 0.1, gu, gn });
        slab(u + 5, n + 3, y - 0.05, [10, 0.3, 6], ASPH, yawU, gu, gn);
        stat.tiles++;
      }
      const tileOk = (u, n) => { const t0 = lu0 + Mfloor((u - lu0) / 10) * 10, s0 = nA + Mfloor((n - nA) / 6) * 6; return t0 + 10 <= lu1 + 1e-6 && s0 + 6 <= nB + 1e-6 && rect(t0 + 5, s0 + 3, 5, 3).every(([x, z]) => free(x, z)); };
      // 버스 줄(nA ~ nA + 12)
      let buses = 0;
      // [BLDG-B] stalls left empty by the static cars (lot for the rest area traffic, public/traffic-ext/rest-stops.js): bus [u], car [u, row n, row k]
      const lot = { id: s.id, ox: s.ox, oz: s.oz, ux: s.ux, uz: s.uz, nx: s.nx, nz: s.nz, hw: s.hw, nA, lu0, lu1, fu: cm, fn: nF - 3, fw: Mmax(cl, 20), bus: [], car: [], ok: (x, z) => !bld(x, z) && cover?.(x, z) !== 3 };
      for (let u = lu0 + 2; u + 2 <= lu1; u += 4) {
        if (!tileOk(u, nA + 1) || !tileOk(u, nA + 11)) continue;
        const p = lie(u - 2, nA + 6, 12), q = lie(u, nA + 6, 11.5);
        slab(u - 2, nA + 6, p.y + 0.01, [0.12, 0.02, 12], LINE, yawU, p.gu, p.gn);
        if (!rect(u, nA + 6, 1.3, 5.9).every(([x, z]) => free(x, z, 0.3))) continue;
        if (buses >= 5 || hs(s.id, u, 3) >= 0.35) { lot.bus.push(u); continue; }
        const c = BUS[Mfloor(hs(s.id, u, 4) * BUS.length)];
        slab(u, nA + 6, q.y + 0.35 + 1.5, [11.5, 3, 2.5], c, yawN, q.gu, q.gn);
        slab(u, nA + 6, q.y + 2.55, [11.3, 0.9, 2.54], GLASS, yawN, q.gu, q.gn);
        buses++; stat.buses++;
      }
      // 승용차 줄: 5m 줄 시작 n(nA + 20부터 7m 통로 / 등 맞댐 번갈아)
      const rows = [];
      for (let n = nA + 20, k = 0; n + 5 <= nB; k++) { rows.push(n); n += 5 + (k % 2 === 0 ? 0 : 7); }
      rows.forEach((n, k) => { for (let u = lu0 + 1.25; u + 1.25 <= lu1; u += 2.5) {
        if (!tileOk(u, n + 0.5) || !tileOk(u, n + 4.5)) continue;
        const p = lie(u - 1.25, n + 2.5, 5), q = lie(u, n + 2.5, 4.5);
        slab(u - 1.25, n + 2.5, p.y + 0.01, [0.12, 0.02, 5], LINE, yawU, p.gu, p.gn);
        if (!rect(u, n + 2.5, 0.95, 2.3).every(([x, z]) => free(x, z, 0.3))) continue;
        if (hs(s.id * 7 + n, u, 5) >= 0.4) { lot.car.push([u, n, k]); continue; }
        const c = CARS[Mfloor(hs(u, s.id + n, 6) * CARS.length)];
        slab(u, n + 2.5, q.y + 0.68, [4.5, 0.75, 1.8], c, yawN, q.gu, q.gn);
        slab(u, n + 2.4, q.y + 1.32, [2.4, 0.55, 1.6], GLASS, yawN, q.gu, q.gn);
        stat.cars++;
      } });
      if (lots) lots.set(s.id, lot);
      stat.sites++;
    }
    placeSteps.last = stat;
    return out;
  }
  const MAX = 12000;
  const create = (o, data) => {
    let inner = null, dead = false, loading = !data, survey = null;
    // [BLDG-B] lots of the placed rest areas for the traffic (public/traffic-ext/rest-stops.js), handed over like the stops (scene.userData.xs)
    const lots = new Map();
    if (o.scene) { o.scene.userData.restLots = lots; }
    const build = d => {
      if (dead || inner) return;
      const sites = sitesOf(d), chunks = byChunk(sites);
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), NV = new THREE.Vector3(), V = new THREE.Vector3(), SC = new THREE.Vector3(), C = new THREE.Color();
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: MAX, radius: [600, 360], move: 60, target: 'coll', col: true,
        // 정밀도로지도에 있는 휴게소, 졸음쉼터(rest-survey/)는 실측 윤곽과 길로 그리고, 같은 자리(id)의 추정 배치는 뺀다. 자료를 못 받으면 추정 배치 그대로
        compute: function* (ctx) {
          if (!isKr(o, ctx)) return [];
          const bld = (x, z) => ctx.bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts)), sv = survey && (yield* survey.chunk({ ...ctx, ok: (x, z) => !bld(x, z) && o.coverAt?.(x, z) !== 3 }));
          const k = ctx.tx + ',' + ctx.tz, own = sv && chunks.has(k) ? new Map([[k, chunks.get(k).filter(s => !sv.ids.has(s.id) && !s.survey)]]) : chunks, est = yield* placeSteps({ ...ctx, cover: o.coverAt, chunks: own, lots });
          return sv ? est.concat(sv.items) : est;
        },
        // g = 세계 x, z 방향 기울기: 지반 법선으로 눕힘
        write: (it, i, m) => {
          Q.setFromAxisAngle(UP, it.yaw);
          if (it.g) Q.premultiply(QT.setFromUnitVectors(UP, NV.set(-it.g[0], 1, -it.g[1]).normalize()));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, SC.set(...it.s))); m.setColorAt(i, C.setRGB(...it.col));
        },
      });
      inner.mesh.name = 'rest-areas';
      inner.sites = sites;
    };
    if (data) build(data);
    else Promise.all([fetch(new URL('./rest-areas.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)), import('./rest-survey/index.js').catch(() => null)]).then(([j, m]) => { if (m && j && !dead) survey = m.createRestSurvey({ THREE, scene: o.scene, heightAt: o.heightAt, lots }); if (j) build(j); }).catch(() => {}).finally(() => { loading = false; });
    return {
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy; }, get mesh() { return inner?.mesh; }, get sites() { return inner?.sites || []; },
      update(t, p) { inner?.update(t, p); survey?.update(p); }, dispose() { dead = true; inner?.dispose(); survey?.dispose(); },
    };
  };
  return { sitesOf, byChunk, placeSteps, place: o => run(placeSteps(o)), create };
}
