// 지방 도심 3 ~ 5층 상가 옥상 살림 더하기: 빨랫줄(T 기둥 둘 + 줄 둘 + 빨래), 조립식 창고(샌드위치 패널), 사각 스테인리스 물탱크(철 받침), 위성 안테나 묶음. 절차적 추정(실측 아님: 옥상 설비 자료 없음)
// roof-life(public/props/roof-life.js: 계단실,원통 물탱크,실외기,안테나 1개,난간,텃밭)와 같은 대상 판정,해시 식(rnd, 건물 중심 정수)을 쓰고, 그 결과를 피함:
//   이 모듈이 roof-life make(L).placeRoofLife를 같은 입력(kr, 한옥 원)으로 다시 돌려 그 건물 소품 상자(+0.3m)를 피함. 소금값은 roof-life,워커,rooftop-props가 안 쓰는 수(401 ~ 499)
// 대상: 지방 청크(manifest에 없는 청크) 중 워커 1층 상가 띠 면(facesFromShop) 150개 이상인 도심 청크(rooftop-signs와 같은 기준),
//   충돌체 k = 3(상업), 평지붕(ridge 없음, 기와 gw 아님), 높이 9.5 ~ 18.5m(3 ~ 5층, 높이 = 지붕 − min(꼭짓점 지반 평균, 중심 지반) = roof-life와 같은 식), 면적 80 ~ 1500㎡
// 피하는 것: roof-life 소품, 워커 옥상 부속(물탱크 tank, 옥탑방 top = 지붕 + 2.4, 그 상자 + 0.3m), 워커 중앙 코어,옥상 간판 근사 원(roof-life 식 그대로),
//   이웃 건물(±r 3×3점), 이 모듈 소품끼리. 지붕 변에서 0.4m 안(파라펫), rooftop-signs 옥상 광고판,탑 간판 해시 건물(hash(⌊cx,3⌋, ⌊cz,3⌋) < 0.32 또는 > 0.82)은 3m 안
// 소품(건물마다 해시): 빨랫줄 40%(길이 3.5 ~ 5m, 가장 긴 변과 나란히, 기둥 1.8m, 빨래 3 ~ 6장), 창고 35%(2.4 ~ 3.6 × 2.0 ~ 2.6m, 높이 2.1 ~ 2.4m, 문 쪽 = 옥상 가운데),
//   사각 물탱크 30%(roof-life 원통 탱크가 없는 건물만, 1.6 ~ 2.4 × 1.4 ~ 2.0m, 높이 1.4 ~ 1.8m + 받침 0.5m), 위성 안테나 35%(1 ~ 3개, roof-life와 같은 남남서 방향)
// 메시 2개(DC +2): 0 단위 상자(Lambert vertexColors + instanceColor, 이름 roof-clutter), 1 위성 안테나(받침,기둥,접시,팔 합친 지오메트리, 이름 roof-clutter-dishes). 새 재질 없음, 충돌체 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { make as makeRoofLife } from './roof-life.js';
export function make(L) {
  const { THREE, createStreetProps, pip, hash, run, ring, edge, mergeParts, rnd, insideWithMargin, isBldg, facesFromShop } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, abs: Mabs, min: Mmin, max: Mmax, round: Mround, cos: Mcos, sin: Msin } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const RL = makeRoofLife(L);
  const POLE = lin([0.55, 0.57, 0.6]), LINE = lin([0.85, 0.85, 0.82]), STEEL = lin([0.25, 0.26, 0.28]), INOX = lin([0.72, 0.74, 0.76]), SROOF = lin([0.36, 0.38, 0.41]), DOOR = lin([0.42, 0.45, 0.5]);
  const CLOTH = [[0.92, 0.92, 0.9], [0.25, 0.4, 0.7], [0.85, 0.5, 0.6], [0.55, 0.56, 0.58], [0.9, 0.78, 0.3], [0.7, 0.15, 0.12], [0.2, 0.22, 0.25]].map(lin);
  const PANEL = [[0.9, 0.9, 0.88], [0.78, 0.8, 0.82], [0.45, 0.55, 0.68], [0.86, 0.82, 0.7]].map(lin);
  const DISH_YAW = Matan2(-0.342, 0.94);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const hanokCircles = o => { const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin; return C && O ? C.map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r * r]) : []; };
  const MIN_FACES = 150;
  // 상자 [x, z, yaw, 반폭 a, 반깊이 c] 네 모서리
  const cornersOf = (x, z, yaw, a, c) => { const co = Mcos(yaw), si = Msin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + co * p * a + si * q * c, z - si * p * a + co * q * c]); };
  const inBox = ([x, z, yaw, a, c], px, pz) => { const dx = px - x, dz = pz - z, co = Mcos(yaw), si = Msin(yaw); return Mabs(dx * co - dz * si) < a && Mabs(dx * si + dz * co) < c; };
  // 두 상자 겹침(분리축 4개)
  const overlap = (A, B) => {
    const ca = cornersOf(...A), cb = cornersOf(...B);
    for (const [yaw] of [[A[2]], [A[2] + Math.PI / 2], [B[2]], [B[2] + Math.PI / 2]]) {
      const ax = Mcos(yaw), az = -Msin(yaw), pr = C => C.map(([x, z]) => x * ax + z * az), pa = pr(ca), pb = pr(cb);
      if (Mmax(...pa) <= Mmin(...pb) || Mmax(...pb) <= Mmin(...pa)) return false;
    }
    return true;
  };
  // roof-life 항목 바닥 반폭,반깊이: 0 탱크,1 계단실 = 크기 s, 2 실외기 = 0.55(roof-life 점유 원), 3 안테나 = 0.4, 4 난간 = 길이 s0 × 0.1, 5 텃밭 = 길이 s0 × 폭 1.0
  const lifeHalf = it => it.t === 2 ? [0.55, 0.55] : it.t === 3 ? [0.4, 0.4] : it.t === 4 ? [it.s[0] / 2, 0.1] : it.t === 5 ? [it.s[0] / 2, 0.5] : [it.s[0] / 2, it.s[2] / 2];
  // 반환 [{ t: 0 상자 / 1 안테나, x, y(t 0 가운데 / t 1 밑), z, yaw, s, col, bi }], 기록 placeSteps.last = { downtown, faces, cand, lines, sheds, tanks, dishes }
  function* placeSteps({ tx, tz, coll: list, shop, H, bAt, hk = [] }) {
    const out = [], faces = shop ? facesFromShop(shop) : [], stat = { downtown: 0, faces: faces.length, cand: 0, lines: 0, sheds: 0, tanks: 0, dishes: 0 };
    placeSteps.last = stat;
    if (faces.length < MIN_FACES) return out;
    stat.downtown = 1;
    const life = yield* RL.placeRoofLifeSteps({ coll: list, bAt, H, kr: true, hk });
    const parts = new Map();
    for (const b of list) if (b.bx !== undefined && !b.rl) { const k = b.bx + ',' + b.bz; (parts.get(k) || parts.set(k, []).get(k)).push(b); }
    let nb = 0;
    for (const [bi, b] of list.entries()) {
      if (b.bx !== undefined || b.tank || b.ledge || b.ridge || b.gw || b.k !== 3 || !isBldg(b)) continue;
      if (++nb % 4 === 0) yield;
      const P = b.pts, [cx, cz, s, n, gs] = ring(P, H), A = Mabs(s) / 2, top = b.top, h = top - Mmin(gs / n, H(cx, cz));
      if (h < 9.5 || h > 18.5 || A < 80 || A > 1500) continue;
      if (hk.some(([x, z, r2]) => (cx - x) ** 2 + (cz - z) ** 2 <= r2)) continue;
      stat.cand++;
      const hr = (a, c) => rnd(Mround(cx * a), Mround(cz * c));
      const bw = b.x1 - b.x0, bd = b.z1 - b.z0, bM = Mmin(bw, bd), r1 = hash(Mfloor(cx * 3), Mfloor(cz * 3)), m0 = r1 < 0.32 || r1 > 0.82 ? 3 : 0.4;
      // 점유: 중앙 원(roof-life 식) + 워커 부속 + roof-life 소품 + 이 모듈
      const ring0 = [cx, cz, Mmax(bM * 0.16 + 1, Mmin(bM * 0.22, 7) + 0.8)];
      const occ = [];
      for (const p of parts.get(b.x0 + ',' + b.z0) || []) if (p.tank || Mabs(p.top - top - 2.4) < 1e-6) occ.push([(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, 0, (p.x1 - p.x0) / 2 + 0.3, (p.z1 - p.z0) / 2 + 0.3]);
      let rlTank = false;
      for (const it of life) if (pip(it.x, it.z, P) && Mabs(it.y - top) < 3) { { const [a, c] = lifeHalf(it); occ.push([it.x, it.z, it.yaw || 0, a + 0.3, c + 0.3]); } if (it.t === 0) rlTank = true; }
      const otherB = (x, z) => bAt(x, z).some(o => o !== b && o.pts !== P && isBldg(o) && pip(x, z, o.pts));
      const fits = B => {
        const C = cornersOf(...B);
        if (!C.every(([x, z]) => insideWithMargin(P, n, x, z, m0)) || C.some(([x, z]) => otherB(x, z))) return false;
        if (C.concat([[B[0], B[1]]]).some(([x, z]) => Mhypot(x - ring0[0], z - ring0[1]) < ring0[2])) return false;
        return !occ.some(o => overlap(o, B));
      };
      let li = 0, lL = 0;
      for (let i = 0; i < n; i++) { const L = edge(P, i, n)[4]; if (L > lL) { lL = L; li = i; } }
      const [, , ldx, ldz] = edge(P, li, n), lyaw = Matan2(ldx, ldz) - Math.PI / 2;
      // 후보 자리: 꼭짓점 쪽(0.7, 0.5), 변 가운데 쪽(0.7), 시작 꼭짓점은 해시
      const spots = salt => {
        const v0 = Mfloor(hr(salt, salt + 2) * n), S = [];
        for (const f of [0.7, 0.5]) for (let i = 0; i < n; i++) { const v = (v0 + i) % n; S.push([cx + (P[v * 2] - cx) * f, cz + (P[v * 2 + 1] - cz) * f]); }
        for (let i = 0; i < n; i++) { const v = (v0 + i) % n, w = (v + 1) % n, mx = (P[v * 2] + P[w * 2]) / 2, mz = (P[v * 2 + 1] + P[w * 2 + 1]) / 2; S.push([cx + (mx - cx) * 0.7, cz + (mz - cz) * 0.7]); }
        return S;
      };
      const box = (x, y, z, yaw, sz, col) => out.push({ t: 0, x, y, z, yaw, s: sz, col, bi });
      const tryPut = (salt, a, c, yaws, fn) => { for (const [x, z] of spots(salt)) for (const yaw of yaws) { const B = [x, z, yaw, a, c]; if (fits(B)) { occ.push([x, z, yaw, a + 0.3, c + 0.3]); fn(x, z, yaw); return true; } } return false; };
      // 1) 빨랫줄: 로컬 x = 줄 방향
      if (hr(401, 403) < 0.4) {
        const Ln = 3.5 + hr(405, 407) * 1.5;
        tryPut(409, Ln / 2 + 0.1, 0.55, [lyaw, lyaw + Math.PI / 2], (x, z, yaw) => {
          const co = Mcos(yaw), si = Msin(yaw), at = (u, v) => [x + co * u + si * v, z - si * u + co * v];
          for (const u of [-Ln / 2, Ln / 2]) { const [px, pz] = at(u, 0); box(px, top + 0.9, pz, yaw, [0.06, 1.8, 0.06], POLE); box(px, top + 1.78, pz, yaw, [0.06, 0.06, 0.9], POLE); }
          for (const v of [-0.35, 0.35]) { const [px, pz] = at(0, v); box(px, top + 1.75, pz, yaw, [Ln, 0.015, 0.015], LINE); }
          const nc = 3 + Mfloor(hr(411, 413) * 4);
          for (let k = 0; k < nc; k++) {
            const w = 0.45 + hr(415 + k, 417) * 0.25, hh = 0.5 + hr(419, 421 + k) * 0.3, u = -Ln / 2 + 0.4 + (Ln - 0.8) * (k + 0.5) / nc, v = k % 2 ? 0.35 : -0.35, [px, pz] = at(u, v);
            box(px, top + 1.74 - hh / 2, pz, yaw, [w, hh, 0.02], CLOTH[Mfloor(hr(423 + k, 425) * CLOTH.length)]);
          }
          stat.lines++;
        });
      }
      // 2) 창고: 로컬 +z = 문(옥상 가운데 쪽)
      if (hr(431, 433) < 0.35) {
        const w = 2.4 + hr(435, 437) * 1.2, d = 2 + hr(439, 441) * 0.6, sh = 2.1 + hr(443, 445) * 0.3, col = PANEL[Mfloor(hr(447, 449) * PANEL.length)];
        tryPut(451, w / 2 + 0.15, d / 2 + 0.15, [lyaw, lyaw + Math.PI / 2, lyaw + Math.PI, lyaw - Math.PI / 2], (x, z, yaw) => {
          const fy = (cx - x) * Msin(yaw) + (cz - z) * Mcos(yaw) >= 0 ? yaw : yaw + Math.PI, co = Mcos(fy), si = Msin(fy);
          box(x, top + sh / 2, z, fy, [w, sh, d], col);
          box(x, top + sh + 0.06, z, fy, [w + 0.2, 0.12, d + 0.2], SROOF);
          box(x + si * (d / 2 + 0.01) + co * (-w / 4), top + 0.95, z + co * (d / 2 + 0.01) - si * (-w / 4), fy, [0.9, 1.9, 0.03], DOOR);
          stat.sheds++;
        });
      }
      // 3) 사각 물탱크(roof-life 원통 탱크 없을 때)
      if (!rlTank && hr(461, 463) < 0.3) {
        const w = 1.6 + hr(465, 467) * 0.8, d = 1.4 + hr(469, 471) * 0.6, th = 1.4 + hr(473, 475) * 0.4;
        tryPut(477, w / 2 + 0.1, d / 2 + 0.1, [lyaw, lyaw + Math.PI / 2], (x, z, yaw) => {
          box(x, top + 0.25, z, yaw, [w + 0.2, 0.5, d + 0.2], STEEL);
          box(x, top + 0.5 + th / 2, z, yaw, [w, th, d], INOX);
          box(x, top + 0.5 + th + 0.05, z, yaw, [0.6, 0.1, 0.6], INOX);
          stat.tanks++;
        });
      }
      // 4) 위성 안테나 1 ~ 3개(한 줄, 1.1m 간격), 받침 0.6m 각
      if (hr(481, 483) < 0.35) {
        const nd = 1 + Mfloor(hr(485, 487) * 3), half = (nd - 1) * 0.55 + 0.4;
        tryPut(489, half, 0.45, [lyaw, lyaw + Math.PI / 2], (x, z, yaw) => {
          const co = Mcos(yaw), si = Msin(yaw);
          for (let k = 0; k < nd; k++) { const u = (k - (nd - 1) / 2) * 1.1; out.push({ t: 1, x: x + co * u, y: top, z: z - si * u, yaw: DISH_YAW, s: [1, 1, 1], col: [1, 1, 1], bi }); stat.dishes++; }
        });
      }
    }
    return out;
  }
  // 위성 안테나 지오메트리(로컬 +z = 접시가 보는 쪽): 받침 0.6 × 0.15, 기둥 1.1m, 접시(지름 0.75, 위로 35° 기울임), LNB 팔
  const dishGeo = () => {
    const disc = new THREE.CylinderGeometry(0.375, 0.3, 0.06, 14).rotateX(Math.PI / 2 - 0.61).translate(0, 1.15, 0.12);
    return mergeParts([
      [new THREE.BoxGeometry(0.6, 0.15, 0.6).translate(0, 0.075, 0), lin([0.4, 0.41, 0.43])],
      [new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6).translate(0, 0.7, 0), lin([0.5, 0.52, 0.55])],
      [disc, lin([0.88, 0.88, 0.86])],
      [new THREE.BoxGeometry(0.03, 0.03, 0.5).rotateX(-0.5).translate(0, 1.25, 0.38), lin([0.3, 0.3, 0.32])],
    ]);
  };
  const MAX = [16000, 1500];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const dm = new THREE.InstancedMesh(dishGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX[1]);
    dm.count = 0; dm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dm.name = 'roof-clutter-dishes'; o.scene.add(dm); L.warm?.(dm);
    let all;
    const draw = placed => {
      const nn = [0, 0];
      for (const it of placed) {
        if (nn[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = nn[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
      }
      all.forEach((m, t) => { m.count = nn[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (nn[t]) m.computeBoundingSphere(); });
    };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0], radius: [450, 300], move: 60, target: 'coll', withShop: true, col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeSteps({ ...ctx, hk: hanokCircles(o) }) : []; }, write: () => {},
      onRebuild: placed => draw(placed),
      onDispose: () => { o.scene.remove(dm); dm.dispose(); dm.geometry.dispose(); dm.material.dispose(); },
    });
    api.meshes = all = [api.mesh, dm];
    api.mesh.name = 'roof-clutter';
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), create, overlap, cornersOf, lifeHalf };
}
