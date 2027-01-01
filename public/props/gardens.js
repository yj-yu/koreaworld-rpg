// [BLDG-D 90] 울산 태화강 국가정원 정원(gpu-a shots-1215-h th0 ~ th4: 십리대숲,꽃밭,정원 길이 없고 잔디 벌판뿐)
// 자리: public/props/ulsan-sites-data.js TAEHWA(OSM ODbL 공원,숲,길; 꽃밭 자리는 굽기 추정). 모양,크기,색은 절차적 추정(실측 아님)
//   대숲: 대숲 고리 안 BSTEP m 격자(해시로 ±0.9 m 흔듦) 점마다 대나무 한 무더기(줄기 4 + 잎 덩이 2 = 상자 6, 72 삼각형, 높이 7 ~ 11 m), 대숲 길 WALK_CLR m, 다른 길 PATH_CLR m,
//     차도,건물,물(덮개 8) 안이면 생략. 무더기마다 그리기 반경 BAMBOO_R m(it.r)
//   대숲 길: 대숲 길 선 따라 3 m마다 자갈 판(폭 2.4 m, 지반 + 0.02), 차도 위면 생략
//   꽃밭: 굽힌 자리마다 돌 테두리(6.2 × 0.3 × 2.7) + 흙 + 꽃 덩이(6색 중 해시), 가운데,귀퉁이가 차도,건물,물이면 생략
// 의자,가로등은 없음(bldg-b가 그림: garden-walks.json 길,자리를 피함). 지방 청크만, 항목은 자리가 든 청크가 그림
// 메시 2개(DC +2): 0 상자(Lambert + instanceColor: 자갈,테두리,흙,꽃), 1 대나무 무더기(병합 지오메트리, vertexColors + instanceColor). 충돌체 없음
// 번들 밖 모듈: public/props/small-parks.js create가 정원 가운데 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { TAEHWA } from './ulsan-sites-data.js';
export const CLUMP_U = 5, CLUMP_V = 2, WHITE_P = 0.2;
export const BSTEP = 4.5, WALK_CLR = 2.2, PATH_CLR = 1.6, BAMBOO_R = 450, NEAR_ON = 2000, NEAR_OFF = 3000, C0 = 500;
export { TAEHWA };
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, hash } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, ceil: Mceil, cos: Mcos, sin: Msin, atan2: Matan2, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const GRAVEL = lin([0.7, 0.66, 0.58]), EDGE = lin([0.6, 0.59, 0.56]), SOIL = lin([0.24, 0.17, 0.11]);
  const FLOWER = [[0.78, 0.12, 0.16], [0.92, 0.78, 0.18], [0.5, 0.26, 0.66], [0.94, 0.92, 0.88], [0.9, 0.5, 0.66], [0.94, 0.5, 0.14]].map(lin);
  const TINT = [[1, 1, 1], [0.9, 0.95, 0.85], [1.05, 1, 0.9]], LEAF = lin([0.2, 0.36, 0.14]), WHITE = lin([0.95, 0.94, 0.9]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  const lineD = (x, z, Q) => { let m = Infinity; for (let i = 0; i + 3 < Q.length; i += 2) m = Mmin(m, segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3])); return m; };
  const bbox = P => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
  // 정원 가운데(가장 큰 공원 고리 꼭짓점 평균)
  const centerOf = () => { let best = null; for (const P of TAEHWA.park) if (!best || P.length > best.length) best = P; let x = 0, z = 0; const n = best.length >> 1; for (let i = 0; i < n; i++) { x += best[2 * i]; z += best[2 * i + 1]; } return { x: x / n, z: z / n }; };
  const BB = bbox(TAEHWA.bamboo), PB = TAEHWA.paths.map(bbox);
  // 대나무 무더기 지오메트리(높이 1로 맞춤: 인스턴스 y 크기 = 높이): 줄기 4(0.07 m), 위쪽 잎 덩이 2
  const clump = () => {
    const parts = [];
    for (let k = 0; k < 4; k++) { const a = k * 2 * PI / 4 + 0.3, r = 0.35 + 0.15 * (k & 1); parts.push([new THREE.BoxGeometry(0.07, 1, 0.07), lin([0.42, 0.52, 0.26]), Mcos(a) * r, 0.5, Msin(a) * r]); }
    parts.push([new THREE.BoxGeometry(1.6, 0.22, 1.6), lin([0.2, 0.36, 0.16]), 0, 0.78, 0]);
    parts.push([new THREE.BoxGeometry(1.1, 0.16, 1.1), lin([0.24, 0.42, 0.18]), 0.15, 0.93, -0.1]);
    return mergeParts(parts);
  };
  function placeSteps({ tx, tz, H, bAt = () => [], rd = () => false, cover = null }) {
    const out = [], rec = { clumps: 0, gravel: 0, beds: 0, bedSkip: 0 };
    const X0 = tx * C0, Z0 = tz * C0, X1 = X0 + C0, Z1 = Z0 + C0;
    const inB = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
    const wet = (x, z) => cover ? cover(x, z) === 8 : false;
    const near = TAEHWA.paths.filter((Q, i) => PB[i][2] > X0 - 5 && PB[i][0] < X1 + 5 && PB[i][3] > Z0 - 5 && PB[i][1] < Z1 + 5);
    // 대숲
    if (BB[2] > X0 && BB[0] < X1 && BB[3] > Z0 && BB[1] < Z1) {
      for (let gz = Mceil(Mmax(Z0, BB[1]) / BSTEP) * BSTEP; gz < Mmin(Z1, BB[3]); gz += BSTEP) for (let gx = Mceil(Mmax(X0, BB[0]) / BSTEP) * BSTEP; gx < Mmin(X1, BB[2]); gx += BSTEP) {
        const x = gx + (hash(gx * 0.37, gz * 0.53) - 0.5) * 1.8, z = gz + (hash(gz * 0.41, gx * 0.29) - 0.5) * 1.8;
        if (Mfloor(x / C0) !== tx || Mfloor(z / C0) !== tz || !pip(x, z, TAEHWA.bamboo)) continue;
        if (lineD(x, z, TAEHWA.walk) < WALK_CLR || near.some(Q => lineD(x, z, Q) < PATH_CLR) || rd(x, z, 0.3, 5) || inB(x, z) || wet(x, z)) continue;
        const h = 7 + hash(x * 1.13, z * 0.71) * 4, k = Mfloor(hash(z * 0.6, x * 0.9) * 3) % 3;
        out.push({ t: 1, x, y: H(x, z), z, yaw: hash(x, z) * 2 * PI, s: [1, h, 1], col: TINT[k], r: BAMBOO_R });
        rec.clumps++;
      }
    }
    // 대숲 길 자갈
    const W = TAEHWA.walk;
    for (let i = 0; i + 3 < W.length; i += 2) {
      const ax = W[i], az = W[i + 1], dx = W[i + 2] - ax, dz = W[i + 3] - az, len = Mhypot(dx, dz);
      if (len < 0.5) continue;
      const yaw = Matan2(-dz / len, dx / len), n = Mceil(len / 3);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = ax + dx * t, z = az + dz * t;
        if (Mfloor(x / C0) !== tx || Mfloor(z / C0) !== tz || rd(x, z, 0, 5) || inB(x, z)) continue;
        out.push({ t: 0, x, y: H(x, z) + 0.02, z, yaw, s: [len / n + 0.1, 0.03, 2.4], col: GRAVEL });
        rec.gravel++;
      }
    }
    // 꽃밭
    const [BL, BW] = TAEHWA.bed;
    for (const [x, z, yaw] of TAEHWA.beds) {
      if (Mfloor(x / C0) !== tx || Mfloor(z / C0) !== tz) continue;
      const ex = Mcos(yaw), ez = -Msin(yaw);
      const pts = [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + ex * a * BL / 2 - ez * b * BW / 2, z + ez * a * BL / 2 + ex * b * BW / 2]);
      if (pts.some(([px, pz]) => rd(px, pz, 0.3, 5) || inB(px, pz) || wet(px, pz))) { rec.bedSkip++; continue; }
      // [BLDG-D 92] gpu-a shots-1215-k th0,th1,th3: 꽃밭이 납작한 단색 상자 -> 테두리 윗면 = 네 귀 지반 최고(비탈에 안 기욺) + 0.3,
      //   초록 잎 바탕 + 꽃 덩이 CLUMP_U × CLUMP_V(꽃밭마다 두 색 줄무늬 + 흰 꽃 WHITE_P, 덩이 높이 0.18 ~ 0.34 해시)
      const g = Mmax(...pts.slice(1).map(([px, pz]) => H(px, pz))), gl = Mmin(...pts.slice(1).map(([px, pz]) => H(px, pz)));
      const k = Mfloor(hash(x * 0.7, z * 1.3) * FLOWER.length) % FLOWER.length, k2 = (k + 1 + Mfloor(hash(z * 0.9, x * 0.4) * (FLOWER.length - 1))) % FLOWER.length;
      out.push({ t: 0, x, y: (g + 0.3 + gl - 0.1) / 2, z, yaw, s: [BL + 0.2, g + 0.3 - gl + 0.1, BW + 0.2], col: EDGE });
      out.push({ t: 0, x, y: g + 0.31, z, yaw, s: [BL - 0.1, 0.04, BW - 0.1], col: SOIL });
      out.push({ t: 0, x, y: g + 0.38, z, yaw, s: [BL - 0.3, 0.1, BW - 0.3], col: LEAF });
      for (let iu = 0; iu < CLUMP_U; iu++) for (let iv = 0; iv < CLUMP_V; iv++) {
        const a = ((iu + 0.5) / CLUMP_U - 0.5) * (BL - 0.6), b = ((iv + 0.5) / CLUMP_V - 0.5) * (BW - 0.6), cx = x + ex * a - ez * b, cz = z + ez * a + ex * b;
        if (Mfloor(cx / C0) !== tx || Mfloor(cz / C0) !== tz) continue;
        const h = 0.18 + 0.16 * hash(cx * 3.1, cz * 2.7), col = hash(cz * 4.3, cx * 3.7) < WHITE_P ? WHITE : FLOWER[(iu & 1) ? k2 : k];
        out.push({ t: 0, x: cx, y: g + 0.43 + h / 2, z: cz, yaw: yaw + hash(cx, cz), s: [0.62, h, 0.62], col });
      }
      rec.beds++;
    }
    placeSteps.last = rec;
    return out;
  }
  const MAX = [16000, 12000];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const scene = o.scene;
    const bm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const bam = new THREE.InstancedMesh(clump(), bm, MAX[1]);
    bam.name = 'garden-bamboo'; bam.count = 0; bam.visible = false; scene.add(bam);
    let all;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0] + MAX[1], radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? placeSteps({ ...ctx, cover: o.coverAt }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { scene.remove(bam); bam.dispose(); bam.geometry.dispose(); bm.dispose(); },
    });
    api.mesh.name = 'gardens';
    api.meshes = all = [api.mesh, bam];
    return api;
  };
  return { centerOf, placeSteps, place: o => placeSteps(o), create };
}
