// 지방 국립대 캠퍼스 4곳(경북대 대구, 부산대 부산, 전남대 광주, 충남대 대전): 정문, 운동장, 강의동 모습 암시. 절차적 추정(실측 아님)
//   자료: public/props/campus-data.js(scripts/bake-regional-campuses.mjs, OSM via Overpass, ODbL): 윤곽, 정문 자리(경북대 OSM 정문 요금소 자리, 나머지 추정), 운동장 사각형. 이름,글,교표 없음
//   캠퍼스 길 가로수 줄은 public/props/regional-trees.js(가로수 체계, 같은 나무 풀,재질)가 같은 자료로 놓음. 캠퍼스 안 학교 동은 public/props/school-yards.js가 건너뜀
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 캠퍼스 안길(OSM highway, 전국 도로 타일에 없는 길): 지형 따라 기운 판(10 m 이하 조각, 일반,service 아스팔트 / 보행 포장), 폭 = OSM 태그, 없으면 6 / 4.5 / 4 m 추정
// 정문(정문 자리가 이 청크면, 모두 추정: 캠퍼스 안길이 윤곽을 지나 바깥 간선을 만나는 곳): 길 양옆 돌 기둥 탑 2(1.8 × 7.2m, 길 가장자리 + 0.5m에서 바깥으로, 건물,차도에 걸리면 0.5m씩 2m까지 밖으로,
//   그래도 걸리면 길 따라 ±4, ±8, ±12 m), 그 위 가로보(밑 6.2m),
//   앞뒤 빈 이름판(글자,교표 없음), 탑 바깥 낮은 날개 벽(3.5 × 1.2m). 탑이 끝내 걸리면 정문 없음
// 운동장(가운데가 이 청크): 4m 격자 지반 범위 ≤ 2.5m, 격자 점 10 % 넘게 건물 안이면 생략. 판 윗면 = 최고 지반 + 0.04(밑면 = 최저 지반 − 0.2)
//   0 축구: 잔디 판 + 흰 선(터치,골라인 1.5m 안쪽, 하프라인, 중앙 원 16토막, 반 길이 ≥ 40m면 벌칙 구역) + 골대 2(7.32 × 2.44, 반 길이 < 25m면 3 × 2)
//   1 트랙: 잔디 판 + 붉은 트랙(경기장 모양: 가운데 사각형 + 양끝 반원, 부채꼴 16조각 = 내접 반 16각형) + 안쪽 잔디(7.5m 안쪽 같은 모양)
//   2 야구: 잔디 판 + 흙 내야(45° 돌린 정사각형, 한 변 0.55 × 짧은 반 폭 × 2)
//   3 코트: 색 판(초록,파랑,적갈 중 해시) + 흰 테두리,가운데 선, 긴 코트(길이/폭 ≥ 1.5, 반 길이 ≥ 8m)는 가운데 그물(1m), 아니면 양끝 농구 골대
// 강의동 암시(가운데가 캠퍼스 윤곽 안, 이 청크 건물, 높이 8~45m, 바닥 250 ㎡+, 경사 지붕 아님): 모든 4m+ 변에 옥상 밑 돌 처마 띠(0.45 × 0.35m),
//   가장 가까운 길(4~25m, 등급 ≤ 7)을 보는 10m+ 변 하나에 현관 캐노피(폭 min(8, 변 − 2) × 깊이 3.2m, 높이 3.8m) + 기둥 2 + 계단 2단. 캐노피 바깥 끝이 차도(≤ 6)나 다른 건물이면 생략
// 메시 1개(DC +1, 비면 공용 street-props가 숨김): 단위 상자(Lambert + instanceColor). 충돌체 없음
import { CAMPUSES } from './campus-data.js';
export { CAMPUSES };
export function make(L) {
  const { THREE, createStreetProps, pip, hash, isBldg, mergeParts, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, abs: Mabs, PI, sqrt: Msqrt, cos: Mcos, sin: Msin } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRASS = lin([0.3, 0.52, 0.28]), TURF = lin([0.25, 0.47, 0.25]), LINE = lin([0.94, 0.94, 0.92]), RED = lin([0.66, 0.3, 0.24]), DIRT = lin([0.72, 0.56, 0.4]);
  const COURT = [[0.27, 0.5, 0.36], [0.24, 0.38, 0.58], [0.62, 0.34, 0.26]].map(lin), STEEL = lin([0.85, 0.85, 0.86]), NET = lin([0.15, 0.16, 0.17]);
  const ASPH = lin([0.33, 0.33, 0.34]), PAVE = lin([0.64, 0.6, 0.54]);
  const STONE = lin([0.8, 0.78, 0.73]), GRANITE = lin([0.62, 0.61, 0.58]), PLATE = lin([0.3, 0.31, 0.33]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const C = CAMPUSES.map(c => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < c.poly.length; i += 2) { x0 = Mmin(x0, c.poly[i]); x1 = Mmax(x1, c.poly[i]); z0 = Mmin(z0, c.poly[i + 1]); z1 = Mmax(z1, c.poly[i + 1]); } return { ...c, box: [x0, z0, x1, z1] }; });
  const inCampus = (x, z) => C.find(c => x >= c.box[0] && x <= c.box[2] && z >= c.box[1] && z <= c.box[3] && pip(x, z, c.poly)) || null;
  // 반환 [{ x, y, z, yaw, s, col, p(앞뒤 기울기, 로컬 x축) }], 기록 placeSteps.last = { campus: [id], gates, gate: [x, z](놓인 정문 가운데), fields: [[종류, x, z]], halls, porticos, roadPieces }
  function* placeSteps({ tx, tz, coll: own = [], bAt, rd, H }) {
    const out = [], st = { campus: [], gates: 0, fields: [], halls: 0, porticos: 0, roadPieces: 0 };
    const x0 = tx * 500, z0 = tz * 500, inChunk = (x, z) => Mfloor(x / 500) === tx && Mfloor(z / 500) === tz;
    const inB = (x, z, not) => bAt(x, z).some(o => o !== not && isBldg(o) && pip(x, z, o.pts));
    const push = (x, y, z, yaw, s, col, p = 0) => out.push({ x, y, z, yaw, s, col, ...(p && { p }) });
    for (const c of C) {
      if (c.box[2] < x0 - 10 || c.box[0] > x0 + 510 || c.box[3] < z0 - 10 || c.box[1] > z0 + 510) continue;
      st.campus.push(c.id);
      yield;
      // 정문
      if (c.gate && inChunk(c.gate[0], c.gate[1])) {
        const [gx0, gz0, ux, uz, w] = c.gate, nx = -uz, nz = ux, yaw = Matan2(ux, uz);
        // 탑 가운데 = 길 가운데에서 ±(w/2 + 0.5 + 0.9 + 밀어냄), 안 되면 길 따라 ±4, ±8, ±12 m 옮겨 봄
        gate: for (const sh of [0, 4, -4, 8, -8, 12, -12]) for (let push0 = 0; push0 <= 2 + 1e-9; push0 += 0.5) {
          const gx = gx0 + ux * sh, gz = gz0 + uz * sh;
          const off = w / 2 + 1.4 + push0, T = [1, -1].map(q => [gx + nx * off * q, gz + nz * off * q]);
          const bad = T.some(([x, z]) => [[0, 0], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]].some(([a, b]) => inB(x + a, z + b) || rd(x + a, z + b, 0.2, 6, 0, 1)));
          if (bad) continue;
          const g = Mmin(...T.map(([x, z]) => H(x, z))), span = 2 * off + 1.8, gy = g + 6.2;
          T.forEach(([x, z]) => { const y0 = H(x, z) - 0.2; push(x, (y0 + gy + 1.2) / 2, z, yaw, [1.8, gy + 1.2 - y0, 1.8], STONE); });
          // 가로보: 로컬 x = 길 가로(n)여야 해서 yaw + 90°
          push(gx, gy + 0.5, gz, yaw + PI / 2, [span, 1, 1.6], GRANITE);
          for (const q of [1, -1]) push(gx + ux * q * 0.83, gy + 0.5, gz + uz * q * 0.83, yaw + PI / 2, [Mmin(w, 10), 0.62, 0.05], PLATE);
          T.forEach(([x, z], i) => { const q = i ? -1 : 1, wx = x + nx * q * 2.65, wz = z + nz * q * 2.65; if (!inB(wx, wz) && !rd(wx, wz, 0.3, 6, 0, 1)) push(wx, H(wx, wz) + 0.5, wz, yaw + PI / 2, [3.5, 1.4, 0.5], STONE); });
          st.gates++; st.gate = [gx, gz];
          break gate;
        }
      }
      // 캠퍼스 안길: 선분을 10 m 이하 조각으로, 조각 가운데가 이 청크이고 건물,전국 도로(등급 ≤ 6) 위가 아니면 기운 판(양끝 높이 = 가로 세 점 최고 지반 + 0.06, 두께 0.3, 이음 0.3 m 겹침)
      for (const r of c.roads) {
        const w = r[0], col = r[1] === 2 ? PAVE : ASPH;
        for (let i = 5; i < r.length; i += 2) {
          const ax = r[i - 2], az = r[i - 1], bx = r[i], bz = r[i + 1], l = Mhypot(bx - ax, bz - az);
          if (l < 0.5) continue;
          const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux, m = Math.ceil(l / 10), yaw = Matan2(ux, uz);
          const top = (x, z) => Mmax(H(x, z), H(x + nx * w / 2, z + nz * w / 2), H(x - nx * w / 2, z - nz * w / 2)) + 0.06;
          for (let j = 0; j < m; j++) {
            const t0 = l * j / m, t1 = l * (j + 1) / m, cx = ax + ux * (t0 + t1) / 2, cz = az + uz * (t0 + t1) / 2;
            if (!inChunk(cx, cz) || inB(cx, cz) || rd(cx, cz, 0, 6, 0, 1)) continue;
            const y0 = top(ax + ux * t0, az + uz * t0), y1 = top(ax + ux * t1, az + uz * t1), pl = t1 - t0;
            // 로컬 z = 길 방향(yaw), 로컬 x축으로 p 돌리면 +z가 (0, −sin p, cos p): 끝 쪽이 높으면 p < 0
            push(cx, (y0 + y1) / 2 - 0.15, cz, yaw, [w, 0.3, pl + 0.3], col, -Matan2(y1 - y0, pl));
            st.roadPieces++;
          }
        }
      }
      // 운동장
      for (const [fx, fz, ux, uz, hl, hw, kind] of c.fields) {
        if (!inChunk(fx, fz)) continue;
        yield;
        const nx = -uz, nz = ux, yaw = Matan2(-uz, ux), W = (a, b) => [fx + ux * a + nx * b, fz + uz * a + nz * b];
        let lo = Infinity, hi = -Infinity, n = 0, nb = 0;
        for (let a = -hl; a <= hl + 1e-6; a += Mmax(1, 2 * hl / Math.ceil(2 * hl / 4))) for (let b = -hw; b <= hw + 1e-6; b += Mmax(1, 2 * hw / Math.ceil(2 * hw / 4))) { const [x, z] = W(a, b), y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y); n++; if (inB(x, z)) nb++; }
        if (hi - lo > 2.5 || nb > n * 0.1) continue;
        const top = hi + 0.04, P = (a, b, y, s, col, dy = 0) => { const [x, z] = W(a, b); push(x, y, z, yaw + dy, s, col); };
        const plate = (a, b, L2, W2, col, lift) => P(a, b, (top + lift + lo - 0.2) / 2, [L2, top + lift - (lo - 0.2), W2], col);
        const line = (a, b, L2, W2, dy = 0) => P(a, b, top + 0.012, [L2, 0.02, W2], LINE, dy);
        plate(0, 0, 2 * hl, 2 * hw, kind === 3 ? COURT[Mfloor(hash(fx * 0.37 + 1, fz * 0.53 - 2) * 3) % 3] : GRASS, 0);
        if (kind === 0) {
          const il = hl - 1.5, iw = hw - 1.5;
          for (const q of [1, -1]) { line(0, q * iw, 2 * il, 0.12); line(q * il, 0, 0.12, 2 * iw); }
          line(0, 0, 0.12, 2 * iw);
          const cr = Mmin(9.15, iw * 0.3);
          for (let k = 0; k < 16; k++) { const t = (k + 0.5) / 16 * 2 * PI, sl = 2 * cr * Msin(PI / 16); line(cr * Mcos(t), cr * Msin(t), 0.12, sl + 0.02, -t); }
          if (il >= 40) for (const q of [1, -1]) { const d = 16.5, bw = Mmin(20.15, iw - 2); line(q * (il - d), 0, 0.12, 2 * bw); for (const e of [1, -1]) line(q * (il - d / 2), e * bw, d, 0.12); }
          const [gw, gh] = hl < 25 ? [3, 2] : [7.32, 2.44];
          for (const q of [1, -1]) { for (const e of [1, -1]) P(q * (il + 0.06), e * gw / 2, top + gh / 2, [0.12, gh, 0.12], STEEL); P(q * (il + 0.06), 0, top + gh, [0.12, 0.12, gw + 0.12], STEEL); }
        } else if (kind === 1) {
          // 경기장 모양: 가운데 사각형 2S × 2R + 양끝 반원
          // 곧은 길 반길이 S = 반 길이 − 반 폭(바깥,안쪽 같은 S)
          // [BLDG-A] V37 반원: 가로로 자른 6조각(계단처럼 각져 보임, gpu-a shots-1212-s 2)을 부채꼴 ARC조각으로: 조각마다 반원 중심에서 현까지
          //   뻗은 판(지름 방향 길이 = 중심 거리 R cos(π/2ARC), 폭 = 현 2R sin(π/2ARC), 판 로컬 x = 지름 방향). 합은 원에 내접한 반 정ARC각형
          //   (원 밖으로 안 나감, 원과의 차 최대 R(1 − cos(π/2ARC)), R 35 m에 17 cm). 판끼리 중심 쪽에서 겹치나 같은 색,같은 높이. 같은 상자,재질
          const S = Mmax(0, hl - hw), ARC = 16, ap = Mcos(PI / (2 * ARC)), ch = 2 * Msin(PI / (2 * ARC));
          const stadium = (R, col, lift) => {
            if (R <= 1) return;
            if (S > 0) plate(0, 0, 2 * S, 2 * R, col, lift);
            for (const q of [1, -1]) for (let k = 0; k < ARC; k++) {
              const t = (q > 0 ? -PI / 2 : PI / 2) + (k + 0.5) / ARC * PI, r = R * ap / 2;
              P(q * S + r * Mcos(t), r * Msin(t), (top + lift + lo - 0.2) / 2, [R * ap, top + lift - (lo - 0.2), R * ch], col, -t);
            }
          };
          const R = hw - 0.5;
          stadium(R, RED, 0.01); stadium(R - 7.5, TURF, 0.02);
        } else if (kind === 2) {
          const sd = Mmin(hl, hw) * 2 * 0.55;
          P(0, 0, top + 0.01, [sd, 0.02, sd], DIRT, PI / 4);
        } else {
          for (const q of [1, -1]) { line(0, q * (hw - 0.5), 2 * hl - 1, 0.08); line(q * (hl - 0.5), 0, 0.08, 2 * hw - 1); }
          line(0, 0, 0.08, 2 * hw - 1);
          if (hl >= 8 && hl / hw >= 1.5) P(0, 0, top + 0.5, [0.04, 1, 2 * hw - 1], NET);
          else for (const q of [1, -1]) { P(q * (hl - 0.4), 0, top + 1.55, [0.15, 3.1, 0.15], STEEL); P(q * (hl - 0.9), 0, top + 3.3, [0.05, 1.05, 1.8], STEEL); }
        }
        st.fields.push([kind, fx, fz]);
      }
    }
    // 강의동 암시
    if (st.campus.length) {
      let k = 0;
      for (const b of own) {
        if (++k % 32 === 0) yield;
        if (!isBldg(b) || b.ridge || !(b.pts?.length >= 6)) continue;
        const P = b.pts, n = P.length >> 1;
        let cx = 0, cz = 0, s2 = 0;
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; cx += P[i * 2]; cz += P[i * 2 + 1]; s2 += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
        cx /= n; cz /= n;
        if (!inChunk(cx, cz) || !inCampus(cx, cz) || Mabs(s2) / 2 < 250) continue;
        let g = Infinity; for (let i = 0; i < n; i++) g = Mmin(g, H(P[i * 2], P[i * 2 + 1]));
        const hh = b.top - g; if (hh < 8 || hh > 45) continue;
        st.halls++;
        const sg = s2 < 0 ? -1 : 1;
        let best = null;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L0 = Mhypot(dx, dz);
          if (L0 < 4) continue;
          const ux = dx / L0, uz = dz / L0, nx = uz * sg, nz = -ux * sg, mx = ax + dx / 2, mz = az + dz / 2, yaw = Matan2(nx, nz);
          push(mx + nx * 0.1, b.top - 0.22, mz + nz * 0.1, yaw, [L0 + 0.3, 0.45, 0.35], STONE);
          if (L0 >= 10) for (let d = 4; d <= 25; d += 3) if (rd(mx + nx * d, mz + nz * d, 0, 7, 0, 1)) { if (!best || d < best.d) best = { d, mx, mz, nx, nz, ux, uz, L0, yaw }; break; }
        }
        if (best) {
          const { mx, mz, nx, nz, ux, uz, L0, yaw } = best, cw = Mmin(8, L0 - 2), gy = H(mx + nx * 2, mz + nz * 2);
          const ends = [[-cw / 2, 3.3], [cw / 2, 3.3], [0, 3.3]].map(([a, d]) => [mx + ux * a + nx * d, mz + uz * a + nz * d]);
          if (!ends.some(([x, z]) => rd(x, z, -0.2, 6, 0, 1) || inB(x, z, b))) {
            push(mx + nx * 1.65, gy + 3.95, mz + nz * 1.65, yaw, [cw, 0.3, 3.2], STONE);
            for (const e of [-1, 1]) { const a = e * (cw / 2 - 0.4); push(mx + ux * a + nx * 2.9, gy + 1.9, mz + uz * a + nz * 2.9, yaw, [0.4, 3.8, 0.4], GRANITE); }
            push(mx + nx * 0.6, gy + 0.075, mz + nz * 0.6, yaw, [cw, 0.15 + 0.2, 1.2], GRANITE);
            push(mx + nx * 0.35, gy + 0.225, mz + nz * 0.35, yaw, [cw, 0.15, 0.7], GRANITE);
            st.porticos++;
          }
        }
      }
    }
    placeSteps.last = st;
    return out;
  }
  const MAX = 8000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [600, 360], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
      write: (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
    });
    api.mesh.name = 'regional-campuses';
    return api;
  };
  return { CAMPUSES, inCampus, placeSteps, place: o => run(placeSteps(o)), create };
}
