// 지방 산업 지역 건물: 저장 탱크 덮개, 공장 톱날 지붕, 굴뚝 (울산,온산 석유화학, 포항 철강, 창원, 구미 등 지방 청크 전체 규칙)
// 지금 모습(고치기 전, 노드 워커 짓기로 확인): 산업 용도 구역(MVT 토지이용 6) 안 건물은 워커 k 6(높이 8.5 ~ 13.5m, 직사각형이고 12m 미만이면 낮은 박공 2m,
//   아니면 평지붕). 온산 탱크 단지(35.4552,129.3438)의 둥근 탱크 발자국 34개는 구역 밖이라 상가 k 3(12 ~ 29m, 창문 있음)로 창문 달린 둥근 빌딩이 됨
// 규칙(실측 아님: 탱크 발자국은 Overture/OSM 건물 모양 그대로, 높이는 워커 높이 그대로. 톱날 지붕,굴뚝은 절차적 추정):
//   탱크: 둥근 발자국(꼭짓점 10개 이상, 면적 중심에서 꼭짓점까지 최소/최대 ≥ 0.8, 면적/(π 최대²) ≥ 0.78, 지름 6 ~ 90m, 높이 35m 이하)이고
//     k 6이거나, 같은 청크에 둥근 발자국이 3개 이상 서로 150m 안(탱크 단지). 덮개 = 흰 원통(반지름 = 최대 + 0.25, 땅 최저 − 0.3 ~ 워커 top + 0.08)이
//     워커 벽(창문)과 지붕을 감쌈, 지붕 낮은 단(반지름 0.9배, 높이 0.5), 위쪽 회색 띠(보강 링)
//   톱날 지붕: k 6, 꼭짓점 4개 직사각형(모서리 각 90 ± 6도), 용마루 없음(평지붕), 면적 1200㎡ 이상, 높이 5 ~ 20m. 긴 변 방향으로 약 9m마다 톱날
//     (기운 판 + 세운 유리면, 높이 2.2m, 모두 같은 쪽), 둘레 0.4m 안쪽. 판 색 = 회청 또는 청록 칼라 강판(건물마다 해시)
//   굴뚝: k 6, 면적 4000㎡ 이상 건물 중 해시 < 0.4, 가장 긴 변 가운데에서 바깥 7m(건물,차도 밖, 둘레 8점도). 높이 38 ~ 62m, 지름 3.2m 콘크리트,
//     위 두 띠 빨강,흰(항공 표지). 청크마다 2개까지
//   생략: 서울 청크(manifest에 있는 청크)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 메시 2개(DC +2): 상자(톱날 판,유리, Lambert + instanceColor) 이름 industry, 원통(탱크,굴뚝) 이름 industry-round. 충돌체 없음
// 실제 산업 단지(public/industry/places.js) 안에는 추정 굴뚝을 세우지 않음: 그 단지의 굴뚝은 public/industry가 자료 높이로 그림. 발전소(public/powersites/places.js)도 같음
import { inPlace } from '../industry/places.js';
import { onStation } from '../powersites/places.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, warm } = L;
  const { hypot: Mhypot, atan2: Matan2, min: Mmin, max: Mmax, abs: Mabs, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const TANK = lin([0.88, 0.88, 0.86]), TANK_R = lin([0.74, 0.75, 0.75]), RING = lin([0.55, 0.57, 0.58]);
  const ROOF = [lin([0.5, 0.56, 0.62]), lin([0.36, 0.55, 0.56])], GLASS = lin([0.25, 0.31, 0.37]);
  const CONC = lin([0.62, 0.6, 0.57]), RED = lin([0.72, 0.16, 0.12]), WHITE = lin([0.92, 0.92, 0.9]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const hs = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  const area = P => { let s = 0; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length; s += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Mabs(s / 2); };
  // 면적 중심(꼭짓점 평균은 단순화된 다각형에서 꼭짓점이 몰린 쪽으로 치우침)
  const centroid = P => {
    let a = 0, x = 0, z = 0;
    for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, c = P[i] * P[j + 1] - P[j] * P[i + 1]; a += c; x += (P[i] + P[j]) * c; z += (P[i + 1] + P[j + 1]) * c; }
    return Mabs(a) > 1e-9 ? [x / (3 * a), z / (3 * a)] : [P[0], P[1]];
  };
  // 둥근 발자국이면 { cx, cz, r }
  const roundOf = b => {
    const P = b.pts, n = P.length / 2;
    if (n < 10 || b.vat) return null; // mapped storage tanks have their own shapes (tanks.js)
    const [cx, cz] = centroid(P);
    let lo = Infinity, hi = 0;
    for (let i = 0; i < P.length; i += 2) { const d = Mhypot(P[i] - cx, P[i + 1] - cz); lo = Mmin(lo, d); hi = Mmax(hi, d); }
    if (hi < 3 || hi > 45 || lo / hi < 0.8 || area(P) / (PI * hi * hi) < 0.78) return null;
    return { cx, cz, r: hi };
  };
  // 직사각형(꼭짓점 4개, 모서리 90 ± 6도)이면 { cx, cz, ux, uz, A(긴 변), B(짧은 변) }
  const rectOf = P => {
    if (P.length !== 8) return null;
    const e = [0, 1, 2, 3].map(i => { const j = (i + 1) % 4; return [P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]]; });
    for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4], c = (a[0] * b[0] + a[1] * b[1]) / (Mhypot(...a) * Mhypot(...b)); if (Mabs(c) > Math.sin(6 * PI / 180)) return null; }
    const l0 = (Mhypot(...e[0]) + Mhypot(...e[2])) / 2, l1 = (Mhypot(...e[1]) + Mhypot(...e[3])) / 2, k = l0 >= l1 ? 0 : 1, L = Mhypot(...e[k]);
    const [cx, cz] = centroid(P);
    return { cx, cz, ux: e[k][0] / L, uz: e[k][1] / L, A: Mmax(l0, l1), B: Mmin(l0, l1) };
  };
  // 반환 [{ t: 0 상자 / 1 원통, x, y(가운데), z, yaw, s, col, pz(로컬 z축 기울기, 상자만) }]
  //   기록 placeSteps.last = { tanks, sheds, teeth, chimneys }. 항목 키 r(공용 항목별 반경)은 쓰지 않음
  function* placeSteps({ coll, bAt, rd, H }) {
    const out = [], stat = { tanks: 0, sheds: 0, teeth: 0, chimneys: 0 };
    const B = (coll || []).filter(b => isBldg(b) && b.pts?.length >= 8);
    const ok = (x, z) => !rd(x, z, 0.5, 5) && !bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const rounds = [];
    let n = 0;
    for (const b of B) { if (++n % 256 === 0) yield; const r = roundOf(b); if (r && b.top - H(r.cx, r.cz) <= 35) rounds.push({ b, ...r }); }
    // 탱크
    for (const t of rounds) {
      const near = rounds.filter(q => q !== t && Mhypot(q.cx - t.cx, q.cz - t.cz) < 150).length;
      if (t.b.k !== 6 && near < 2) continue;
      const R = t.r + 0.25, P = t.b.pts;
      let g0 = H(t.cx, t.cz);
      for (let i = 0; i < P.length; i += 2) g0 = Mmin(g0, H(P[i], P[i + 1]));
      for (let i = 0; i < 8; i++) g0 = Mmin(g0, H(t.cx + Math.cos(i * PI / 4) * R, t.cz + Math.sin(i * PI / 4) * R));
      const y0 = g0 - 0.3, y1 = t.b.top + 0.08, h = y1 - y0;
      out.push({ t: 1, x: t.cx, y: (y0 + y1) / 2, z: t.cz, yaw: 0, s: [R * 2, h, R * 2], col: TANK });
      out.push({ t: 1, x: t.cx, y: y1 + 0.25, z: t.cz, yaw: 0, s: [R * 1.8, 0.5, R * 1.8], col: TANK_R });
      if (h > 6) out.push({ t: 1, x: t.cx, y: y1 - 1.2, z: t.cz, yaw: 0, s: [R * 2 + 0.16, 0.35, R * 2 + 0.16], col: RING });
      stat.tanks++;
    }
    // 톱날 지붕, 굴뚝
    let chim = 0;
    for (const b of B) {
      if (++n % 128 === 0) yield;
      if (b.k !== 6) continue;
      const P = b.pts, a = area(P), [cx, cz] = centroid(P), g = H(cx, cz), hh = b.top - g;
      const rc = !b.ridge && a >= 1200 && hh >= 5 && hh <= 20 && rectOf(P);
      if (rc) {
        const { ux, uz, A } = rc, W = rc.B - 0.8, cnt = Mmax(2, Mround((A - 0.8) / 9)), p = (A - 0.8) / cnt, th = 2.2;
        const yaw = Matan2(-uz, ux), sl = Mhypot(p, th), pz = Matan2(th, p), col = ROOF[hs(cx, cz, 3) < 0.5 ? 0 : 1];
        for (let i = 0; i < cnt; i++) {
          const u0 = -(A - 0.8) / 2 + i * p, um = u0 + p / 2, ue = u0 + p;
          // 기운 판: u0 지붕 높이에서 ue 높이 th까지
          out.push({ t: 0, x: rc.cx + ux * um, y: b.top + th / 2 + 0.02, z: rc.cz + uz * um, yaw, s: [sl, 0.14, W], col, pz });
          // 세운 유리면
          out.push({ t: 0, x: rc.cx + ux * (ue - 0.06), y: b.top + th / 2 + 0.02, z: rc.cz + uz * (ue - 0.06), yaw, s: [0.12, th, W], col: GLASS });
          stat.teeth++;
        }
        stat.sheds++;
      }
      if (a < 4000 || chim >= 2 || hs(cx, cz, 7) >= 0.4 || inPlace(cx, cz) || onStation(cx, cz)) continue;
      // 가장 긴 변 가운데에서 바깥 7m
      let best = -1, bi = 0;
      for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, l = Mhypot(P[j] - P[i], P[j + 1] - P[i + 1]); if (l > best) { best = l; bi = i; } }
      const j = (bi + 2) % P.length, mx = (P[bi] + P[j]) / 2, mz = (P[bi + 1] + P[j + 1]) / 2, ex = (P[j] - P[bi]) / best, ez = (P[j + 1] - P[bi + 1]) / best;
      let nx = -ez, nz = ex;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) nx = -nx, nz = -nz;
      const x = mx + nx * 7, z = mz + nz * 7, R = 1.6;
      if (!ok(x, z) || ![0, 1, 2, 3, 4, 5, 6, 7].every(i => ok(x + Math.cos(i * PI / 4) * (R + 0.3), z + Math.sin(i * PI / 4) * (R + 0.3)))) continue;
      const gh = H(x, z) - 0.3, ch = 38 + Mround(hs(x, z, 11) * 8) * 3;
      out.push({ t: 1, x, y: gh + ch / 2, z, yaw: 0, s: [R * 2, ch, R * 2], col: CONC });
      out.push({ t: 1, x, y: gh + ch - 1.5, z, yaw: 0, s: [R * 2 + 0.1, 3, R * 2 + 0.1], col: RED });
      out.push({ t: 1, x, y: gh + ch - 4.5, z, yaw: 0, s: [R * 2 + 0.1, 3, R * 2 + 0.1], col: WHITE });
      out.push({ t: 1, x, y: gh + ch - 7.5, z, yaw: 0, s: [R * 2 + 0.1, 3, R * 2 + 0.1], col: RED });
      chim++; stat.chimneys++;
    }
    placeSteps.last = stat;
    return out;
  }
  const MAX = [12000, 4000];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QZ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const cyl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 20), new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX[1]);
    cyl.name = 'industry-round'; cyl.count = 0; cyl.visible = false; cyl.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cyl.setColorAt(0, C.setRGB(1, 1, 1)); o.scene.add(cyl); warm?.(cyl);
    let all;
    const api = createStreetProps({
      ...o, geometry: new THREE.BoxGeometry(1, 1, 1), material: new THREE.MeshLambertMaterial({ color: 0xffffff }), compact: true, maxCount: MAX[0], radius: [700, 420], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw); if (it.pz) Q.multiply(QZ.setFromAxisAngle(RZ, it.pz));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.visible = n[t] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); });
      },
      onDispose: () => { o.scene.remove(cyl); cyl.dispose(); cyl.geometry.dispose(); cyl.material.dispose(); },
    });
    api.mesh.name = 'industry';
    api.meshes = all = [api.mesh, cyl];
    return api;
  };
  return { roundOf, rectOf, placeSteps, place: o => run(placeSteps(o)), create };
}
