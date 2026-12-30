// 지방 학교: 운동장(마사토 판, 흰 트랙 2레인, 중앙선,원, 골대 2, 조회대, 게양대 3)과 4층 안팎 학교 동 모습(크림색 외벽, 교실 쪽 큰 창 띠, 복도 쪽 띠창, 정면 시계).
//   절차적 추정(실측 아님: 학교,운동장 위치를 건물 모양과 빈 땅으로 고름, 트랙,골대,시계 위치 데이터 없음). 서울 학교는 빌드 단계 운동장 표(manifest.playgrounds) 몫
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 학교 동: 용도 k=4, 꼭짓점 4+, 판상(가장 긴 변 방향 길이 ≥ 35m, ≥ 폭 × 2.2, 폭 8~22m), 높이(처마 = 옥상 − 용마루 높이, − 워커 밑면 min(꼭짓점 지반 평균, 꼭짓점 평균점 지반)) 9~22m
// 운동장: 동 남쪽(+z에 가까운 법선, 없으면 반대쪽) 간격 6/10/14/18m, 깊이 40/34/28m, 길이 clamp(동 길이, 50, 80)m 사각형(동 긴 축과 나란히)
//   4m 격자 점(1.5m 여유 포함)이 건물 밖, 차도,보행로(등급 ≤ 6, 오솔길 제외) 가장자리 1m 밖, 지반 범위 ≤ 2.5m(STEP)일 때만. 먼저 맞는 것, 이미 놓은 운동장과 겹치면 생략. 운동장이 없으면 그 동은 그대로
//   판: 윗면 = 최고 지반 + 0.04m, 밑면 = 최저 지반 − 0.26m(경사 쪽 옆면은 흙 치마), 범위 > 0.4m면 둘레 옹벽. 트랙: 반원 반지름 R = 깊이/2 − 3, 직선 반길이 S = 길이/2 − 3 − R, 바깥,안 선(R, R − 2.4) + 레인 사이 선
//   골대(5 × 2m, 기둥 0.1m)는 안쪽 직선 끝 −0.6m, 조회대(6 × 1.2 × 3m)는 학교 쪽 긴 변 2m 안, 게양대 3(0.12 × 8m)은 조회대 옆
// 학교 동 모습: 모든 변(1m+)에 크림,연회색 외벽 판(벽 앞 0.05m, 지반 −0.2m ~ 옥상 − 0.02m, 모서리 0.05m 겹침, 워커 창 무늬를 가림)
//   긴 변(동 축과 나란한 변, 길이 ≥ 동 길이 × 0.6): 층(층 높이 = (높이 − 0.9) / round(높이 / 3.7))마다 창 띠(벽 앞 0.08m, 양끝 1m 안)
//     운동장 쪽 교실 창: 층선 + 0.9 ~ + 2.6m, 그 밖 복도 띠창: + 1.1 ~ + 2.2m, 띠 밑 흰 창턱(0.15m), 흰 창살 3m마다(교실),2m마다(복도)
//   운동장 쪽 긴 변 가운데 옥상 − 1.6m에 둥근 시계(지름 1.7m, 벽 앞 0.12m, 10시 10분 고정)
// 메시 2개(DC +2): 0 단위 상자(판,선,골대,조회대,게양대,외벽 판,창, Lambert + instanceColor), 1 시계(병합 지오메트리). 충돌체 없음(보행 통과)
// 지방 국립대 캠퍼스 윤곽(public/props/campus-data.js, scripts/bake-regional-campuses.mjs) 안 동은 건너뜀: 대학 강의동,운동장은 public/props/regional-campuses.js 몫
// 실측 운동장,트랙(public/grounds/pitches, OSM ODbL) 자리에는 추정 운동장을 놓지 않음: 학교 동 옆에 실제 운동장이 있으면 동 모습만 그림
// 학교 터에 놓인 것(public/grounds/campuses: 화단, 자전거 거치대, 텃밭) 위에도 추정 운동장을 깔지 않음. 굽는 쪽은 같은 규칙으로 이 운동장 자리를 비워 둠(scripts/lib/grounds/campuses/yard.mjs)
import { CAMPUSES } from './campus-data.js';
import { TAKEN } from '../grounds/pitches/taken.js';
import { campusRings } from '../grounds/campuses/real.js';
// 캠퍼스 윤곽 상자(바깥 학교 운동장이 윤곽 안으로 들어가는지 빨리 거름)
const CBOX = CAMPUSES.map(c => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < c.poly.length; i += 2) { x0 = Math.min(x0, c.poly[i]); x1 = Math.max(x1, c.poly[i]); z0 = Math.min(z0, c.poly[i + 1]); z1 = Math.max(z1, c.poly[i + 1]); } return [x0, z0, x1, z1, c.poly]; });
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, run } = L;
  const { max: Mmax, min: Mmin, round: Mround, hypot: Mhypot, atan2: Matan2, sin: Msin, cos: Mcos, abs: Mabs, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // STEP: 운동장 지반 범위 상한. 1m였을 때 런타임 DEM(평지 도시도 10m 칸 기복)에서 전주 운동장이 빠짐(gpu-a shots, 35.824766,127.141000) → 2.5m + 옹벽
  const STEP = 2.5, RWALL = lin([0.6, 0.59, 0.56]);
  const DIRT = lin([0.62, 0.48, 0.34]), LINE = lin([0.94, 0.94, 0.92]), CONC = lin([0.72, 0.71, 0.68]), POLE = lin([0.9, 0.9, 0.9]);
  const WALL = [[0.88, 0.84, 0.74], [0.84, 0.84, 0.82], [0.86, 0.8, 0.7]].map(lin), GLASS = lin([0.17, 0.23, 0.29]), SILL = lin([0.95, 0.95, 0.93]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const slab = (b, H) => {
    const P = b.pts, n = P.length >> 1;
    let bl = 0, ux = 1, uz = 0, g = Infinity, gs = 0, sx = 0, sz = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Mhypot(dx, dz);
      if (l > bl) { bl = l; ux = dx / l; uz = dz / l; }
      const y = H(P[i * 2], P[i * 2 + 1]);
      g = Mmin(g, y); gs += y; sx += P[i * 2]; sz += P[i * 2 + 1];
    }
    let a0 = Infinity, a1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = P[i * 2], z = P[i * 2 + 1], a = x * ux + z * uz, w = z * ux - x * uz; a0 = Mmin(a0, a); a1 = Mmax(a1, a); w0 = Mmin(w0, w); w1 = Mmax(w1, w); }
    // gb = 워커 건물 밑면(chunk-worker top = min(꼭짓점 지반 평균, 꼭짓점 평균점 지반) + h, rooftop-props와 같은 식): 높이 규칙은 이것으로 재야 워커 높이 그대로임
    //   (최저 꼭짓점 지반으로 재면 기운 땅에서 h가 커져 높이 22m 학교가 22m 상한을 넘어 빠졌음, gpu-a shots-1212-a 3)
    const gb = Mmin(gs / n, H(sx / n, sz / n));
    return { n, ux, uz, a0, a1, w0, w1, len: a1 - a0, W: w1 - w0, g, gb, h: b.top - g, hb: b.top - gb };
  };
  // 네 귀 고리 [x, z, ...] → 운동장 사각형(school-runs.js yardsFromMesh와 같은 꼴). 귀가 더 많으면(야구장) 앞 네 귀로 어림
  const rectOf = P => {
    const l = Mhypot(P[2] - P[0], P[3] - P[1]) || 1;
    return { x: (P[0] + P[4]) / 2, z: (P[1] + P[5]) / 2, Lx: l, D: Mhypot(P[4] - P[2], P[5] - P[3]), ux: (P[2] - P[0]) / l, uz: (P[3] - P[1]) / l };
  };
  // 반환 [{ t: 0 상자 / 1 시계, x, y(가운데), z, yaw, s, col }], yard: 운동장 사각형 기록(검사용)
  function* placeSteps({ tx, tz, coll: own, bAt, rd, H, taken = [], formerBuildings = [] }) {
    const out = [], yards = [];
    // A landmark removes its old collider. Keep that footprint in the
    // field search for both the visible school and the parking planner.
    let nearby;
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts)) || nearby.some(b => pip(x, z, b.pts));
    const real = taken.map(ring => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < ring.length; i += 2) { x0 = Mmin(x0, ring[i]); x1 = Mmax(x1, ring[i]); z0 = Mmin(z0, ring[i + 1]); z1 = Mmax(z1, ring[i + 1]); } return [x0, z0, x1, z1, ring]; });
    const onReal = (x, z) => real.find(([x0, z0, x1, z1, ring]) => x > x0 && x < x1 && z > z0 && z < z1 && pip(x, z, ring));
    // 코트 하나가 아니라 운동장으로 볼 크기
    const isYard = ([x0, z0, x1, z1]) => (x1 - x0) * (z1 - z0) > 1500;
    let k = 0;
    for (const b of own) {
      if (++k % 16 === 0) yield;
      if (b.k !== 4 || !isBldg(b) || !(b.pts?.length >= 8)) continue;
      const f = slab(b, H), { ux, uz, len, W, g } = f, eave = b.top - (b.ridge ? b.ridge[4] : 0), h = eave - g, hb = eave - f.gb;
      if (len < 35 || len < 2.2 * W || W < 8 || W > 22 || hb < 9 || hb > 22) continue;
      const am = (f.a0 + f.a1) / 2, wm = (f.w0 + f.w1) / 2, P = b.pts, n = f.n;
      const xz = (a, w) => [a * ux - w * uz, a * uz + w * ux];
      if (CAMPUSES.some(c => pip(...xz(am, wm), c.poly))) continue;
      nearby ??= formerBuildings.filter(b => Mabs(b.tx - tx) <= 1 && Mabs(b.tz - tz) <= 1);
      // +w 방향 (−uz, ux)의 z 성분 = ux: 남쪽(+z) 먼저
      let yd = null, side = 0, ring = null;
      for (const sd of ux >= 0 ? [1, -1] : [-1, 1]) {
        for (const gap of [6, 10, 14, 18]) {
          for (const D of [40, 34, 28]) {
            yield;
            const Lx = Mmin(80, Mmax(50, len)), qc = wm + sd * (W / 2 + gap + D / 2);
            let ok = true, lo = Infinity, hi = -Infinity;
            for (let p = -Lx / 2 - 1.5; ok && p <= Lx / 2 + 1.5; p += 4) for (let q = -D / 2 - 1.5; ok && q <= D / 2 + 1.5; q += 4) {
              const [x, z] = xz(am + p, qc + q);
              // 운동장 격자 점이 캠퍼스 윤곽 안이면 그 자리 안 씀
              if (inB(x, z) || rd(x, z, 1, 6) || CBOX.some(([x0, z0, x1, z1, P]) => x > x0 && x < x1 && z > z0 && z < z1 && pip(x, z, P))) { ok = false; break; }
              const hit = onReal(x, z); if (hit) { if (isYard(hit) && !side) { side = sd; ring = hit[4]; } ok = false; break; }
              const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y);
            }
            if (ok && hi - lo <= STEP && !yards.some(Y => Mhypot(Y.cx - xz(am, qc)[0], Y.cz - xz(am, qc)[1]) < (Y.Lx + Lx) / 2)) { yd = { sd, gap, D, Lx, qc, lo, hi }; break; }
          }
          if (yd) break;
        }
        if (yd) break;
      }
      if (side) yd = null;
      if (!yd && !side) continue;
      // 등하교 차(traffic-ext/school-runs.js)가 찾아올 실제 운동장: 그리지 않고 자리만 넘김
      if (ring) out.push({ t: 2, yard: rectOf(ring) });
      const sd = side || yd.sd, [cx, cz] = xz(am, side ? wm : yd.qc);
      if (yd) {
      const { D, Lx, qc, lo, hi } = yd, yawU = Matan2(-uz, ux), top = hi + 0.04;
      yards.push({ cx, cz, Lx, D, ux, uz, sd, b });
      // 운동장 좌표 (p: 동 축, q: 바깥 쪽 sd 방향) → 세계
      const Y = (p, q) => xz(am + p, qc + sd * q);
      const box = (p, q, y, s, col, rot = 0) => { const [x, z] = Y(p, q); out.push({ t: 0, x, y, z, yaw: yawU + rot * sd, s, col }); };
      const seg = (p0, q0, p1, q1) => { const l = Mhypot(p1 - p0, q1 - q0); if (l < 0.05) return; box((p0 + p1) / 2, (q0 + q1) / 2, top + 0.01, [l, 0.02, 0.1], LINE, -Matan2(q1 - q0, p1 - p0)); };
      box(0, 0, (top + lo - 0.26) / 2, [Lx, top - lo + 0.26, D], DIRT);
      // 지반 범위 > 0.4m: 판 둘레 콘크리트 옹벽(두께 0.3m, 최저 지반 − 0.26 ~ 판 윗면 + 0.1, 학교 운동장 축대처럼)
      if (hi - lo > 0.4) {
        const wy = (lo - 0.26 + top + 0.1) / 2, wh = top + 0.1 - lo + 0.26;
        for (const e of [1, -1]) { box(0, e * (D / 2 + 0.15), wy, [Lx + 0.6, wh, 0.3], RWALL); box(e * (Lx / 2 + 0.15), 0, wy, [0.3, wh, D], RWALL); }
      }
      const R = D / 2 - 3, S = Lx / 2 - 3 - R;
      for (const r of [R, R - 1.2, R - 2.4]) {
        seg(-S, r, S, r); seg(-S, -r, S, -r);
        for (const e of [1, -1]) for (let i = 0; i < 10; i++) { const a0 = -PI / 2 + PI * i / 10, a1 = a0 + PI / 10; seg(e * (S + r * Mcos(a0)), r * Msin(a0), e * (S + r * Mcos(a1)), r * Msin(a1)); }
      }
      const ri = R - 2.4;
      seg(0, -ri, 0, ri);
      for (let i = 0; i < 12; i++) { const a0 = PI * 2 * i / 12, a1 = a0 + PI / 6; seg(4 * Mcos(a0), 4 * Msin(a0), 4 * Mcos(a1), 4 * Msin(a1)); }
      // 골대: 안쪽 트랙 직선 끝 − 0.6m, 폭 방향 ±2.5
      const gp = S + ri - 0.6;
      for (const e of [1, -1]) {
        for (const q of [-2.5, 2.5]) box(e * gp, q, top + 1, [0.1, 2, 0.1], LINE);
        box(e * gp, 0, top + 2, [0.1, 0.1, 5.1], LINE);
        for (const q of [-2.5, 2.5]) box(e * (gp + 0.5), q, top + 0.05, [1, 0.06, 0.06], LINE);
      }
      // 조회대,게양대: 학교 쪽(q = −D/2) 긴 변 2m 안
      const qs = -D / 2 + 2;
      box(0, qs, top + 0.6, [6, 1.2, 3], CONC);
      for (const p of [5, 6, 7]) box(p, qs - 0.5, top + 4, [0.12, 8, 0.12], POLE);
      }
      // 학교 동 모습
      const wc = WALL[Mround(Mabs(cx * 0.37 + cz * 0.61)) % 3], rows = Mmax(2, Mround(h / 3.7)), fh = (h - 0.9) / rows;
      let s2 = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; s2 += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 1) continue;
        const ex = dx / l, ez = dz / l, sg = s2 < 0 ? -1 : 1, nx = ez * sg, nz = -ex * sg, yaw = Matan2(nx, nz), mx = ax + dx / 2, mz = az + dz / 2;
        const at = (a, d, y, s, col, t = 0) => out.push({ t, x: mx + ex * a + nx * d, y, z: mz + ez * a + nz * d, yaw, s, col });
        at(0, 0.05, (g - 0.2 + eave - 0.02) / 2, [l + 0.1, eave - 0.02 - g + 0.2, 0.04], wc);
        if (Mabs(ex * ux + ez * uz) < 0.9 || l < len * 0.6) continue;
        const front = (nx * -uz + nz * ux) * sd > 0.9, y0 = front ? 0.9 : 1.1, y1 = front ? 2.6 : 2.2, mg = front ? 3 : 2, bw = l - 2;
        for (let r = 0; r < rows; r++) {
          const fy = g + r * fh;
          if (fy + y1 > eave - 0.6) break;
          at(0, 0.08, fy + (y0 + y1) / 2, [bw, y1 - y0, 0.04], GLASS);
          at(0, 0.09, fy + y0 - 0.075, [bw, 0.15, 0.08], SILL);
          for (let a = -bw / 2 + mg; a < bw / 2 - 0.5; a += mg) at(a, 0.1, fy + (y0 + y1) / 2, [0.12, y1 - y0, 0.05], SILL);
        }
        if (front) at(0, 0.12, eave - 1.6, [1, 1, 1], ONE, 1);
      }
    }
    placeSteps.yards = yards;
    return out;
  }
  const ONE = [1, 1, 1];
  function buildClock() {
    const dark = lin([0.12, 0.12, 0.13]), face = lin([0.95, 0.95, 0.93]);
    const disc = (r, d, z) => new THREE.CylinderGeometry(r, r, d, 24).rotateX(PI / 2).translate(0, 0, z);
    const hand = (len, w, ang) => new THREE.BoxGeometry(w, len, 0.02).translate(0, len / 2 - 0.05, 0).rotateZ(-ang).translate(0, 0, 0.1);
    return mergeParts([[disc(0.85, 0.1, 0), dark], [disc(0.75, 0.12, 0.02), face],
      ...[...Array(12)].map((_, i) => [new THREE.BoxGeometry(0.05, 0.12, 0.02).translate(0, 0.62, 0.09).rotateZ(-i * PI / 6), dark]),
      [hand(0.45, 0.07, PI * 2 * (10 + 10 / 60) / 12), dark], [hand(0.62, 0.05, PI * 2 * 10 / 60), dark]]);
  }
  const unit = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1), ONE]]);
  const MAX = [8000, 200];
  const create = o => {
    const formerBuildings = (o.streamer?.yardClips || []).flatMap(c => c.blocks);
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const clock = new THREE.InstancedMesh(buildClock(), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX[1]);
    clock.count = 0; clock.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(clock); L.warm(clock);
    let all;
    const draw = placed => {
      const n = [0, 0], real = new Map();
      for (const it of placed) {
        if (it.t === 2) { real.set(Mround(it.yard.x) + ',' + Mround(it.yard.z), it.yard); continue; }
        if (n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
      }
      all[0].userData.realYards = [...real.values()];
      all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0 || !m.frustumCulled; });
    };
    const api = createStreetProps({
      ...o, geometry: unit(), maxCount: MAX[0], radius: [600, 380], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, formerBuildings, taken: [...yield* TAKEN.round(ctx), ...yield* campusRings(ctx)] }) : []; }, write: () => {}, onRebuild: draw,
      onDispose: () => { o.scene.remove(clock); clock.dispose(); clock.geometry.dispose(); clock.material.dispose(); },
    });
    api.meshes = all = [api.mesh, clock];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): school-yards = 판,선,골대,외벽,창 상자, school-yards-clock = 시계
    api.mesh.name = 'school-yards'; clock.name = 'school-yards-clock';
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), buildClock, create };
}
