// 지방 항만 컨테이너 부두: 안벽 컨테이너 크레인(STS), 야드 컨테이너 단, 야드 크레인(RTG). 절차적 추정(실측 아님)
// 선: public/props/ports.json(scripts/bake-regional-ports.mjs, WorldCover 시가지,물 경계 곧은 줄 + 빈 야드 + 바다 가까이). 부산 신항,북항, 광양, 인천 신항 등
//   로컬 틀: u = 안벽 선 방향(p0 → p1), d = 물 쪽(+n) 거리(0 = 안벽 육지 끝 칸 가운데). 두 안벽 띠가 겹치는 곳은 번호 작은 안벽만 씀
// 안벽 크레인(STS): u = 30 + 75k(끝 30m 안 뺌). 다리 4개(물 쪽 레일 d −6, 육지 쪽 레일 d −36, u ± 8, 높이 42m), 다리 잇는 보,
//   위 붐 2줄(d −50 ~ +52, 높이 40m), 기계실, 운전실, A 틀 기둥. 색은 안벽마다 해시(주황빨강, 파랑, 연회색, 초록), 기계실 흰색
//   다리 4개가 모두 지형 칸이 물(cover 3) 아님,건물 밖이고 붐 끝(d +50)이 물일 때만(지형이 아직 없으면 생략, 지형이 오면 다시 계산)
// 야드 컨테이너: d −60부터 −(야드 깊이 − 20)까지. 40ft(12.2 × 2.59 × 2.44m, 긴 쪽 = u). 줄 6개(2.6m 간격) 묶음 + 12m 통로(d 주기 27.6m),
//   칸 10개(12.6m 간격) 묶음 + 20m 통로(u 주기 146m). 단 0 ~ 4(해시, 0은 빈 자리), 단마다 상자 하나, 색 9가지(빨강,파랑,초록,주황,회색,흰,청록,밤,노랑)
//   단 자리 네 모서리와 가운데가 건물 밖, 차도(등급 ≤ 6) 1m 밖, 물 칸 아님일 때만
// 야드 크레인(RTG): 묶음(u 146m)마다 하나, 묶음 6줄을 걸침(폭 23.5m, 높이 20m), 다리 넷이 건물 밖,물 아님일 때만
// 안벽 앞치마,벽(gpu-a shots-1212-g 2, 3: 크레인 다리 아래 안벽과 물 사이가 해안 모래 칸(korea-stream shoreSand)으로 그려져 해변처럼 보임):
//   안벽 10m 조각마다 d −40부터 물 쪽으로 2m씩 가며 처음 그려진 물 칸(cover 3) 자리 dW를 찾아(+100m까지, 없으면 생략) d −40 ~ dW − 1 콘크리트 덩어리.
//   윗면 = 덩어리 밑 땅 표본(u 0, ±4.9, 2m마다 + 끝) 최고 + 0.15, 밑면 = 물가(dW + 6),가운데 땅 중 낮은 쪽 − 2.5(물 쪽 면이 수직 안벽). 물 쪽 끝 위 어두운 연석(0.6 × 0.25m).
//   조각 가운데 선에 건물이 있으면 뒤 끝을 그 건물 바로 앞(0.5m 표본)으로 당김(7m 미만이면 생략). 지형이 아직 없으면 생략(지형이 오면 다시 계산)
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 ports. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o); 자료는 이 모듈 URL 기준(받기 전엔 빈 층)
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, max: Mmax, min: Mmin } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const FRAME = [[0.8, 0.26, 0.14], [0.16, 0.34, 0.62], [0.8, 0.81, 0.82], [0.2, 0.46, 0.3]].map(lin), HOUSE = lin([0.92, 0.92, 0.9]), CAB = lin([0.3, 0.33, 0.36]);
  const BOX = [[0.62, 0.16, 0.12], [0.15, 0.3, 0.55], [0.2, 0.45, 0.28], [0.85, 0.45, 0.12], [0.6, 0.6, 0.58], [0.88, 0.88, 0.85], [0.12, 0.42, 0.48], [0.45, 0.12, 0.16], [0.85, 0.7, 0.2]];
  const RTG = lin([0.86, 0.78, 0.3]), CONC = lin([0.6, 0.59, 0.56]), KERB = lin([0.24, 0.24, 0.25]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const hs = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Mfloor(v); };
  const STS = 75, CL = 12.2, CH = 2.59, CW = 2.44, LANE = 2.6, BAY = 12.6, NL = 6, NB = 10, DP = NL * LANE + 12, UP_ = NB * BAY + 20, C0 = 500;
  // 안벽 틀 { id, ox, oz, ux, uz, nx, nz, len, yard, col }
  const quaysOf = data => (data?.quays || []).map(q => {
    const [x0, z0, x1, z1] = q.p, len = Mhypot(x1 - x0, z1 - z0);
    return { id: q.id, ox: x0, oz: z0, ux: (x1 - x0) / len, uz: (z1 - z0) / len, nx: q.n[0], nz: q.n[1], len, yard: q.yard, col: FRAME[Mfloor(hs(q.id, 7, 1) * FRAME.length)] };
  });
  const xzOf = (q, u, d) => [q.ox + q.ux * u + q.nx * d, q.oz + q.uz * u + q.nz * d];
  // 닻 점(크레인 하나, 컨테이너 단 하나, RTG 하나)을 500m 청크별로: Map 'tx,tz' → [{ k, q, u, d }]
  // 전국 안벽의 모든 닻 점을 처음에 한꺼번에 만들면 힙 6 MB를 잡아(서울에서도), 청크를 처음 물을 때 그 청크 것만 만든다.
  // 같은 안벽 순서, 같은 반복 순서에서 그 청크 열쇠만 남기므로 결과는 한꺼번에 만든 것과 같다. 최근 청크 48개만 들고 있는다
  const samplesOf = quays => {
    // 안벽 띠(u −20 ~ len + 20, d −야드 ~ +60)가 겹치는 곳은 번호 작은 안벽 몫(다른 안벽 컨테이너,크레인과 안 겹치게)
    const taken = (q, x, z) => quays.some(p => { if (p.id >= q.id) return false; const dx = x - p.ox, dz = z - p.oz, u = dx * p.ux + dz * p.uz, d = dx * p.nx + dz * p.nz; return u > -20 && u < p.len + 20 && d > -p.yard - 15 && d < 60; });
    // 안벽마다 닻 점이 놓일 수 있는 범위(u 0 ~ len, d −야드 ~ 0)의 상자, 10 m 여유
    const bb = quays.map(q => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const u of [-10, q.len + 10]) for (const d of [-q.yard - 10, 10]) { const [x, z] = xzOf(q, u, d); x0 = Mmin(x0, x); x1 = Mmax(x1, x); z0 = Mmin(z0, z); z1 = Mmax(z1, z); } return [x0, z0, x1, z1]; });
    const cache = new Map();
    const build = key => {
      const [tx, tz] = key.split(',').map(Number), cx0 = tx * C0, cz0 = tz * C0, out = [];
      const add = (q, k, u, d, extra) => { const [x, z] = xzOf(q, u, d); if (Mfloor(x / C0) !== tx || Mfloor(z / C0) !== tz || taken(q, x, z)) return; out.push({ k, q, u, d, x, z, ...extra }); };
      quays.forEach((q, qi) => { const b = bb[qi]; if (b[2] < cx0 || b[0] > cx0 + C0 || b[3] < cz0 || b[1] > cz0 + C0) return; each(q, add); });
      return out.length ? out : null;
    };
    // 전부(시험,굽기 도구용): 예전처럼 청크별 Map을 한꺼번에 만든다
    const all = () => { const m = new Map(); for (const q of quays) each(q, (q, k, u, d, extra) => { const [x, z] = xzOf(q, u, d); if (taken(q, x, z)) return; const key = Mfloor(x / C0) + ',' + Mfloor(z / C0); if (!m.has(key)) m.set(key, []); m.get(key).push({ k, q, u, d, x, z, ...extra }); }); return m; };
    return { all, values: () => all().values(), get(key) { if (cache.has(key)) { const v = cache.get(key); cache.delete(key); cache.set(key, v); return v || undefined; } const v = build(key); cache.set(key, v); if (cache.size > 48) cache.delete(cache.keys().next().value); return v || undefined; } };
  };
  // 한 안벽의 닻 점을 정해진 순서로: 크레인, 앞치마, (단 묶음마다 컨테이너 단, RTG)
  const each = (q, add) => {
    {
      for (let u = 30; u <= q.len - 30; u += STS) add(q, 'sts', u, 0);
      for (let u = 5; u <= q.len - 5 + 1e-6; u += 10) add(q, 'apron', u, 0);
      const dEnd = -(q.yard - 20);
      for (let g = 0; -60 - g * DP - NL * LANE >= dEnd; g++) {
        const dg = -60 - g * DP;
        for (let b = 0; b * UP_ + 10 <= q.len - 10; b++) {
          const ub = 10 + b * UP_;
          for (let i = 0; i < NB && ub + (i + 1) * BAY <= q.len - 10; i++) for (let l = 0; l < NL; l++) add(q, 'stack', ub + i * BAY + BAY / 2, dg - l * LANE - LANE / 2, { g, b, i, l });
          const ur = ub + (0.2 + 0.6 * hs(q.id, g * 31 + b, 5)) * Mmin(NB * BAY, q.len - 10 - ub);
          add(q, 'rtg', ur, dg - NL * LANE / 2);
        }
      }
    }
  };
  // 반환 [{ x, y(가운데), z, yaw, s, col }], 기록 placeSteps.last = { cranes, stacks, boxes, rtgs, aprons }
  function* placeSteps({ tx, tz, bAt, rd, H, ter, cover, samples }) {
    const out = [], S = samples.get(tx + ',' + tz) || [], stat = { cranes: 0, stacks: 0, boxes: 0, rtgs: 0, aprons: 0 };
    const bld = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const land = (x, z) => (!ter || ter(x, z)) && cover?.(x, z) !== 3;
    let n = 0;
    for (const a of S) {
      if (++n % 128 === 0) yield;
      const q = a.q, yaw = Matan2(-q.uz, q.ux), at = (u, d) => xzOf(q, a.u + u, a.d + d);
      const box = (u, d, y, s, col, yw = yaw) => { const [x, z] = at(u, d); out.push({ x, y, z, yaw: yw, s, col }); };
      if (a.k === 'apron') {
        // 처음 물 칸(2m 걸음)
        let dW = null;
        for (let d = -40; d <= 100; d += 2) { const [x, z] = at(0, d); if (ter && !ter(x, z)) { dW = null; break; } if (cover?.(x, z) === 3) { dW = d; break; } }
        if (dW === null || dW <= -30) continue;
        // 뒤쪽 시작 dS: 물 쪽에서 땅 쪽으로 0.5m씩, 처음 건물 표본 + 0.75(없으면 −40)
        let dS = -40;
        for (let d = dW - 1.5; d >= -40; d -= 0.5) if (bld(...at(0, d))) { dS = d + 0.75; break; }
        const dE = dW - 1, L = dE - dS, dm = (dE + dS) / 2;
        if (L < 7) continue;
        let gmax = -Infinity;
        for (let d = dS; ; d += 2) {
          for (const u of [-4.9, 0, 4.9]) gmax = Mmax(gmax, H(...at(u, Mmin(d, dE))));
          if (d >= dE) break;
        }
        const top = gmax + 0.15, yb = Mmin(H(...at(0, dW + 6)), H(...at(0, dm))) - 2.5;
        box(0, dm, (top + yb) / 2, [10.02, top - yb, L], CONC);
        box(0, dE - 0.3, top + 0.125, [10.02, 0.25, 0.6], KERB);
        stat.aprons++;
        continue;
      }
      if (a.k === 'sts') {
        const legs = [[-8, -6], [8, -6], [-8, -36], [8, -36]].map(([u, d]) => at(u, d)), tip = at(0, 50);
        if (ter && !legs.concat([tip]).every(([x, z]) => ter(x, z))) continue;
        if (!legs.every(([x, z]) => land(x, z) && !bld(x, z)) || cover?.(...tip) !== 3) continue;
        const g = Mmin(...legs.map(([x, z]) => H(x, z))), c = q.col;
        for (const [u, d] of [[-8, -6], [8, -6], [-8, -36], [8, -36]]) box(u, d, g + 21, [1.4, 42, 1.4], c);
        for (const u of [-8, 8]) box(u, -21, g + 14, [1, 1.6, 31], c);
        for (const d of [-6, -36]) box(0, d, g + 40, [17, 1.4, 1.4], c);
        for (const u of [-3, 3]) box(u, 1, g + 40.8, [1.2, 2.4, 102], c);
        for (const u of [-5, 5]) box(u, -14, g + 47, [1, 12, 1], c);
        box(0, -32, g + 44.5, [8, 5, 10], HOUSE);
        box(0, 12, g + 37.5, [3, 3, 4], CAB);
        stat.cranes++;
      } else if (a.k === 'stack') {
        const h = hs(q.id * 977 + a.g, a.b * 131 + a.i * 7 + a.l, 3), tiers = h < 0.12 ? 0 : 1 + Mfloor((h - 0.12) / 0.88 * 4);
        if (!tiers) continue;
        const pts = [[0, 0], [-CL / 2, -CW / 2], [CL / 2, -CW / 2], [-CL / 2, CW / 2], [CL / 2, CW / 2]].map(([u, d]) => at(u, d));
        if (!pts.every(([x, z]) => land(x, z) && !bld(x, z) && !rd(x, z, 1, 6))) continue;
        const g = Mmin(...pts.map(([x, z]) => H(x, z)));
        for (let t = 0; t < tiers; t++) {
          const k = hs(a.x + t * 3.1, a.z, 9), base = BOX[Mfloor(k * BOX.length)], j = 0.85 + 0.25 * hs(a.z, a.x + t, 4);
          box(0, 0, g + CH * (t + 0.5), [CL, CH - 0.04, CW], lin(base.map(v => Mmin(1, v * j))));
          stat.boxes++;
        }
        stat.stacks++;
      } else {
        const legs = [[-3, -11.75], [3, -11.75], [-3, 11.75], [3, 11.75]].map(([u, d]) => at(u, d));
        if (!legs.every(([x, z]) => land(x, z) && !bld(x, z))) continue;
        const g = Mmin(...legs.map(([x, z]) => H(x, z)));
        for (const [u, d] of [[-3, -11.75], [3, -11.75], [-3, 11.75], [3, 11.75]]) box(u, d, g + 10, [0.9, 20, 0.9], RTG);
        for (const u of [-3, 3]) box(u, 0, g + 19.4, [1, 1.6, 25], RTG);
        for (const d of [-11.75, 11.75]) box(0, d, g + 3, [7, 0.8, 0.8], RTG);
        stat.rtgs++;
      }
    }
    placeSteps.last = stat;
    return out;
  }
  const MAX = 30000;
  const create = (o, data) => {
    let inner = null, dead = false, loading = !data;
    const build = d => {
      if (dead || inner) return;
      const quays = quaysOf(d), samples = samplesOf(quays);
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: MAX, radius: [650, 380], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, cover: o.coverAt, samples }) : []; },
      });
      inner.mesh.name = 'ports';
      inner.quays = quays;
    };
    if (data) build(data);
    else fetch(new URL('./ports.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)).then(j => j && build(j)).catch(() => {}).finally(() => { loading = false; });
    return {
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy; }, get mesh() { return inner?.mesh; }, get quays() { return inner?.quays || []; },
      update(t, p) { inner?.update(t, p); }, dispose() { dead = true; inner?.dispose(); },
    };
  };
  return { quaysOf, samplesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
