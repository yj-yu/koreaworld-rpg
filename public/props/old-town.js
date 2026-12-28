// 지방 원도심 근대 건물 입면(목포 원도심): 낮은 워커 건물(지반 위 2.5 ~ 12.5 m)의 벽마다 근대기 2층 상가 입면 껍질. 절차적 추정(실측 아님: 건물별 준공 연대,외장 자료 없음)
// [gpu-a shots-1214-k 목포 3] 목포 원도심 다섯 자리가 같은 3 ~ 5층 상자(근대 붉은 벽돌 건물, 일본식 2층 목조 가옥 느낌 없음)
// 구역 OLD_TOWNS(+ OLD_TOWNS_MORE 군산): 목포 근대역사문화공간 둘레 추정 사각(34.7860 ~ 34.7895, 126.3800 ~ 126.3865, 실측 경계 아님). 건물 가운데가 구역 안인 워커 건물(ctx.coll, 이 청크)만
// 건물마다(해시): 붉은 벽돌 3색 65 %(평지붕, 위 돌림띠,층 띠 밝은 돌색) / 회반죽,비늘판 2색 35 %(꼭짓점 4개 건물엔 일본식 모임지붕 기와 단 3)
//   층수 = round(높이 / 3.4)(1 ~ 3). 변(≥ 1.5 m)마다 바깥 0.06 m에 벽 판(변 + 0.12 × 높이 + 0.2 × 0.1, 바닥은 지반 − 0.2) + 위 돌림띠 + 층 띠
//   창(변 ≥ 2.6 m, 변 가운데 바깥 0.6 m가 다른 건물 안인 맞벽은 없음): 2.4 m마다, 층마다 흰 틀(1.1 × 1.7) + 짙은 유리(0.86 × 1.46)(1층은 넓은 진열창 틀 1.8 × 2.1), 창 위가 지붕 − 0.4 m 밑이고, 창 바깥 0.3 m 세 점이 건물 밖, 이 건물 다른 변에서 창 반폭 + 0.15 m 밖일 때만
// 좁은 골목은 길 자료(OSM)를 바꾸는 일이라 이 층이 하지 않음
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 old-town. 충돌체 없음(벽 바깥 0.06 ~ 0.16 m). 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): public/props/hanok-lanes.js create가 같이 만듦(번들 그대로)
export const OLD_TOWNS = [
  { id: 'mokpo', poly: [[34.7860, 126.3800], [34.7860, 126.3865], [34.7895, 126.3865], [34.7895, 126.3800]] },
];
// 구역 더(OLD_TOWNS 목록은 목포 하나로 두고 zonesOf가 같이 씀). hmax,nmax: 그 구역 껍질 높이 위 한계(m),층수 위 한계(없으면 HMAX, 3)
// [gpu-a shots-1214-u 군산 gs0,gs2,gs4] 군산 원도심(월명동,영화동 근대문화역사거리 촬영 자리 둘레 추정 사각 35.9850 ~ 35.9890, 126.7075 ~ 126.7135, 약 540 × 445 m, 목포 구역과 비슷한 크기, 실측 경계 아님):
//   3 ~ 4층 회색,유리 일반 건물과 같은 간판 띠뿐, 근대 건축(적산가옥,옛 은행) 느낌 없음. 4층(~ 15.5 m)까지 껍질
export const OLD_TOWNS_MORE = [
  { id: 'gunsan', poly: [[35.9850, 126.7075], [35.9850, 126.7135], [35.9890, 126.7135], [35.9890, 126.7075]], hmax: 15.5, nmax: 4 },
];
export const HMIN = 2.5, HMAX = 12.5, STOREY = 3.4, OUT = 0.06, LIT = 0.45, LIT1 = 0.7, GLOW = 2.2, LMAX = 6000;
// 항목별 그리기 반경(createStreetProps it.r, 둘 다 저사양 반경 380 m 밑): 창 틀,유리,밤 불 창 WIN_R, 창살,창턱,인방,벽돌 기둥 DET_R. 벽 판,띠,지붕은 층 반경(600 m)
//   LMAX 4000 -> 6000(밤 불 창 층, 군산 구역 가운데 WIN_R 안 ~ 4000)
//   [BLDG-D 85] 목포 600 m 안 항목 ~ 7.8만 > maxCount 4만(청크 순서로 잘려 먼 청크가 아닌 가까운 청크 껍질이 빠질 수 있었음), 군산 구역도 같은 층
export const WIN_R = 180, DET_R = 100, MAXC = 40000;
// 구역 다각형(세계 x, z 평면 배열 P) + 상자 + 높이,층 위 한계. public/props/town-fronts.js도 씀(구역 안 건물엔 일반 가게 띠 없음)
export const oldTownZones = O => [...OLD_TOWNS, ...OLD_TOWNS_MORE].map(t => { const P = t.poly.flatMap(([la, lo]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz]); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return { id: t.id, P, x0, x1, z0, z1, hmax: t.hmax ?? HMAX, nmax: t.nmax ?? 3 }; });
export function make(L) {
  const { THREE, createStreetProps, mergeParts, hash, isBldg, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, round: Mround } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const BRICK = [[0.55, 0.26, 0.2], [0.48, 0.24, 0.19], [0.6, 0.33, 0.24]].map(lin), PLASTER = [[0.84, 0.8, 0.7], [0.7, 0.72, 0.66]].map(lin);
  const TRIM = lin([0.86, 0.84, 0.78]), FRAME = lin([0.92, 0.92, 0.9]), GLASS = lin([0.12, 0.15, 0.18]), GIWA = lin([0.2, 0.21, 0.23]), PLINTH = lin([0.5, 0.49, 0.46]), LITC = lin([1, 0.86, 0.6]), LED = [1, 0.78, 0.5];
  // 벽돌 기둥(창 칸 사이): 벽돌색 × PIER_K(조금 어둡게)
  const PIER_K = 0.82;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 구역 다각형(세계 x, z 평면 배열)
  const zonesOf = oldTownZones;
  // 반환 [{ x, y, z, yaw, s, col }], 기록 placeSteps.last = { buildings, brick, plaster, roofs, windows }
  function* placeSteps({ tx, tz, coll = [], H, zones }) {
    const out = [], rec = { buildings: 0, brick: 0, plaster: 0, roofs: 0, windows: 0, lit: 0, piers: 0 };
    placeSteps.last = rec;
    const C0 = 500, here = zones.filter(q => q.x1 >= tx * C0 && q.x0 <= (tx + 1) * C0 && q.z1 >= tz * C0 && q.z0 <= (tz + 1) * C0);
    if (!here.length) return out;
    // 이웃 건물(맞벽 판정): 바깥 점이 다른 건물 안인 변은 창 없음
    const others = coll.filter(o => isBldg(o) && o.pts && !o.bx && !o.tank && !o.ledge).map(o => { const Q = o.pts; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < Q.length; i += 2) { x0 = Mmin(x0, Q[i]); x1 = Mmax(x1, Q[i]); z0 = Mmin(z0, Q[i + 1]); z1 = Mmax(z1, Q[i + 1]); } return { o, x0, x1, z0, z1 }; });
    const party = (b, x, z) => others.some(q => q.o !== b && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && pip(x, z, q.o.pts));
    const inAny = (x, z) => others.some(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && pip(x, z, q.o.pts));
    const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
    for (const b of coll) {
      if (!isBldg(b) || !b.pts || b.bx || b.tank || b.ledge || b.in) continue;
      const P = b.pts, n = P.length >> 1;
      if (n < 3) continue;
      let cx = 0, cz = 0, a2 = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; a2 += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; }
      cx /= n; cz /= n;
      const zq = here.find(q => pip(cx, cz, q.P));
      if (!zq) continue;
      yield;
      let g = Infinity;
      for (let i = 0; i < n; i++) g = Mmin(g, H(P[i * 2], P[i * 2 + 1]));
      const h = b.top - g;
      if (!(h >= HMIN && h <= (zq.hmax ?? HMAX))) continue;
      const hs = hash(Mround(cx * 3) + 11, Mround(cz * 3) - 7), brick = hs < 0.65, wall = brick ? BRICK[Mfloor(hs / 0.65 * 3) % 3] : PLASTER[Mfloor((hs - 0.65) / 0.35 * 2) % 2];
      const ns = Mmax(1, Mmin(zq.nmax ?? 3, Mround(h / STOREY))), sh = h / ns, top = b.top;
      // 바깥 법선: 반시계(a2 > 0)면 변 (dx, dz)의 오른쪽 (dz, −dx)
      const sgn = a2 > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], len = Mhypot(bx - ax, bz - az);
        if (len < 1.5) continue;
        const ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz * sgn, nz = -ux * sgn, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        // 로컬 x = 변(u), 로컬 z = 법선(n): yaw = atan2(nx, nz)
        const yaw = Matan2(nx, nz), at = (d, e = 0) => [mx + nx * d + ux * e, mz + nz * d + uz * e];
        const pane = (d, e, y, s, col, r) => { const [x, z] = at(d, e); out.push(r ? { x, y, z, yaw, s, col, r } : { x, y, z, yaw, s, col }); };
        pane(OUT, 0, (g - 0.2 + top) / 2, [len + 0.12, top - g + 0.2, 0.1], wall);
        pane(OUT + 0.06, 0, top - 0.15, [len + 0.3, 0.3, 0.22], TRIM);
        for (let k = 1; k < ns; k++) pane(OUT + 0.04, 0, g + sh * k, [len + 0.14, 0.12, 0.16], TRIM);
        // 걸레받이 돌 띠(지반 − 0.2 ~ + 0.6)
        pane(OUT + 0.05, 0, g + 0.2, [len + 0.16, 0.8, 0.14], PLINTH);
        if (len >= 2.6 && !party(b, ...at(0.6))) {
          const m = Mmax(1, Mfloor((len - 0.8) / 2.4)), step = len / m;
          // 벽돌 건물: 창 칸 경계(양끝 포함)마다 얕은 벽돌 기둥(0.36 × 높이, 0.08 앞), 걸레받이 위 ~ 위 돌림띠 밑
          if (brick) for (let q = 0; q <= m; q++) { const e = -len / 2 + step * q; pane(OUT + 0.08, e, (g + 0.6 + top - 0.3) / 2, [0.36, top - 0.3 - g - 0.6, 0.08], wall.map(v => v * PIER_K), DET_R); rec.piers++; }
          for (let k = 0; k < ns; k++) {
            const wide = k === 0, fw = wide ? 1.8 : 1.1, fh = wide ? 2.1 : 1.7, yc = g + sh * k + (wide ? 1.25 : sh * 0.55);
            if (yc + fh / 2 > top - 0.4) continue;
            for (let q = 0; q < m; q++) {
              const e = -len / 2 + step * (q + 0.5);
              // 창 자리 바깥 0.3 m(가운데,양옆)가 어느 건물 안이거나(겹친 건물), 이 건물 다른 변에 가까우면(안쪽 모서리) 생략
              if ([0, -fw / 2, fw / 2].some(w => inAny(...at(0.3, e + w)))) continue;
              const [fx, fz] = at(0, e);
              let near = false;
              for (let k2 = 0; k2 < n; k2++) { if (k2 === i) continue; const k3 = (k2 + 1) % n; if (segD(fx, fz, P[k2 * 2], P[k2 * 2 + 1], P[k3 * 2], P[k3 * 2 + 1]) < fw / 2 + 0.15) near = true; }
              if (near) continue;
              pane(OUT + 0.07, e, yc, [fw, fh, 0.06], FRAME, WIN_R);
              pane(OUT + 0.09, e, yc, [fw - 0.24, fh - 0.24, 0.06], GLASS, WIN_R);
              // 창살: 위층 = 세로 하나 + 가로 하나(네 칸), 1층 진열창 = 가운데 세로 + 위 0.55 m 가로(채광창)
              const gw = fw - 0.24, gh = fh - 0.24;
              pane(OUT + 0.14, e, yc, [0.05, gh, 0.03], FRAME, DET_R);
              pane(OUT + 0.14, e, wide ? yc + gh / 2 - 0.55 : yc, [gw, 0.05, 0.03], FRAME, DET_R);
              // 창턱(돌, 0.1 앞으로) + 벽돌 건물은 창 위 돌 인방
              pane(OUT + 0.1, e, yc - fh / 2 - 0.04, [fw + 0.2, 0.08, 0.2], TRIM, DET_R);
              if (brick && !wide) pane(OUT + 0.08, e, yc + fh / 2 + 0.09, [fw + 0.24, 0.18, 0.12], TRIM, DET_R);
              // 밤 불 켜진 창(해시 LIT, 1층 LIT1): 유리 앞 얇은 판(0.01), lw = 1(큰 메시에선 크기 0, 밤 층 old-town-lights가 그림)
              if (hash(Mround(cx * 7 + e * 13) + k * 31, Mround(cz * 7) + i * 17) < (wide ? LIT1 : LIT)) { const [lx, lz] = at(OUT + 0.125, e); out.push({ x: lx, y: yc, z: lz, yaw, s: [gw, gh, 0.01], col: LITC, lw: 1, r: WIN_R }); rec.lit++; }
              rec.windows++;
            }
          }
        }
      }
      // 일본식 모임지붕(회반죽 집, 꼭짓점 4개): 가장 긴 변 방향 사각 L × W에 기와 단 3
      if (!brick && n === 4) {
        let best = 0, bi = 0;
        for (let i = 0; i < 4; i++) { const l = Mhypot(P[((i + 1) % 4) * 2] - P[i * 2], P[((i + 1) % 4) * 2 + 1] - P[i * 2 + 1]); if (l > best) { best = l; bi = i; } }
        const ux = (P[((bi + 1) % 4) * 2] - P[bi * 2]) / best, uz = (P[((bi + 1) % 4) * 2 + 1] - P[bi * 2 + 1]) / best;
        let W = 0;
        for (let i = 0; i < 4; i++) W = Mmax(W, Math.abs((P[i * 2] - cx) * -uz + (P[i * 2 + 1] - cz) * ux) * 2);
        const yaw = Matan2(-uz, ux);
        for (const [f, fw, dy, th] of [[1, 1, 0.2, 0.3], [0.72, 0.6, 0.6, 0.5], [0.45, 0.25, 1.05, 0.4]]) out.push({ x: cx, y: top + dy, z: cz, yaw, s: [best * f + 0.8 * f, th, W * fw + 0.8 * fw], col: GIWA });
        rec.roofs++;
      }
      rec.buildings++; if (brick) rec.brick++; else rec.plaster++;
    }
    return out;
  }
  const run = g => { let r; for (;;) { r = g.next(); if (r.done) return r.value; } };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const zones = o.manifest?.origin ? zonesOf(o.manifest.origin) : [];
    // 밤 층(불 켜진 창): lw 항목만, Lambert 발광 = GLOW × 길 가로등 streetlight-pools uGlow, 낮엔 숨김(낮 유리는 큰 메시 GLASS)
    const lm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...LITC), emissive: new THREE.Color(...LED), emissiveIntensity: 0 }), lg = new THREE.BoxGeometry(1, 1, 1);
    const lights = new THREE.InstancedMesh(lg, lm, LMAX);
    lights.name = 'old-town-lights'; lights.count = 0; lights.visible = false; lights.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(lights);
    let lit = [], dirty = false, src = null;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: MAXC, radius: [600, 380], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, zones }) : []; },
      // 불 켜진 창 판(lw)은 큰 메시에선 크기 0(heritage-sites 등 머리와 같은 방법), 밤 층이 그림
      write: (it, i, m) => { m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), it.lw ? S.set(1e-4, 1e-4, 1e-4) : S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
      onRebuild: placed => { lit = placed.filter(it => it.lw); dirty = true; },
      onDispose: () => { o.scene.remove(lights); lights.dispose(); lg.dispose(); lm.dispose(); },
    });
    api.mesh.name = 'old-town';
    const up = api.update;
    api.lights = lights;
    api.update = (t, p) => {
      up(t, p);
      src ||= o.scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (dirty && gl > 0.01) { lights.count = 0; for (const it of lit) { if (lights.count >= LMAX) break; lights.setMatrixAt(lights.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))); } lights.instanceMatrix.needsUpdate = true; lights.computeBoundingSphere(); dirty = false; }
      lm.emissiveIntensity = GLOW * gl;
      lights.visible = lights.count > 0 && gl > 0.01;
    };
    return api;
  };
  return { zonesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
