// [BLDG-D] 궁궐 히어로 전각 창호 판,처마 등(gpu-a shots-1214-r 수원 행궁 20시: 37.282023,127.014018 둘레 행궁 건물이 여전히 어두움, 처마 등,창 불빛 없음;
//   13시 카메라 가까운 쪽 회녹색 민벽). 절차적 추정(실측 아님: 창호 칸,등 자리 데이터 없음)
// 벽: public/props/palace-lanterns-data.js PALACE_WALLS(scripts/bake-palace-lanterns.mjs: GLB 충돌 다각형 변 + GLB 정점으로 잰 기단 윗면 base, 처마 밑 eave)
//   [ax, az, bx, bz, nx, nz, base, eave], 땅 g = heightAt(변 가운데 바깥 0.3 m), 기단,처마 높이 = g + base, g + eave(GLB 원점 = 땅)
// 변마다(로컬 u = 변, n = 바깥):
//   창호 칸: m = floor((길이 − 1) / BAY) 칸(가운데 정렬), 칸마다 나무 틀(1.8 × (ph + 0.2), 바깥 0.06) + 창호지 판(1.6 × ph, 바깥 0.1, 밤 발광) + 살(세로 3, 가로 2, 바깥 0.12)
//     ph = min(2.2, eave − base − 1.0), 판 아래 = 기단 윗면 + 0.3. ph < 1.2면 칸 없음
//   처마 등: 변 따라 LAMP m마다(양끝 1.2 m 안쪽), 바깥 0.9 m, 처마 밑 − 0.7 m에 등(0.3 × 0.42 × 0.3, 밤 발광) + 매단 줄(0.02 × 0.5)
//   생략: 창호 칸 양끝,가운데(바깥 0.3 m)나 등 자리(바깥 0.3, 0.9 m)가 어느 충돌 다각형(PALACE_WALLS 셋째 값) 안이면
// 메시 2개(DC +2, 빈 동안 숨김): 0 단위 상자(Lambert + instanceColor: 틀,살,줄), 1 발광 상자(창호지,등: Lambert 크림색, 발광 = GLOW × 길 가로등 streetlight-pools uGlow).
//   낮엔 1이 크림색 창호지로 보이고 밤엔 따뜻하게 빛남. 충돌체 없음. 지방 청크(manifest에 없는 청크)만, 변 가운데가 든 청크가 그 변을 그림
// 번들 밖 모듈(public/props, totalJS 밖): public/props/heritage-sites.js create가 행궁 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { PALACE_WALLS } from './palace-lanterns-data.js';
export const BAY = 2.6, LAMP = 3.2, GLOW = 2.4, NEAR_ON = 2000, NEAR_OFF = 3000;
export function make(L) {
  const { THREE, createStreetProps, mergeParts, pip } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const TIMBER = lin([0.36, 0.18, 0.11]), LATT = lin([0.44, 0.3, 0.18]), CORD = lin([0.15, 0.13, 0.12]), PAPER = lin([0.93, 0.89, 0.78]), LED = [1, 0.74, 0.44];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 변 가운데 평균(층 만들기 거리 판정용)
  const centres = (W = PALACE_WALLS) => W.map(([id, w]) => { let x = 0, z = 0; for (const q of w) { x += (q[0] + q[2]) / 2; z += (q[1] + q[3]) / 2; } return { id, x: x / (w.length || 1), z: z / (w.length || 1) }; });
  // 반환 [{ t: 0 상자 / 1 발광, x, y, z, yaw, s, col }], 기록 placeSteps.last = { walls, bays, lamps }
  function placeSteps({ tx, tz, H, W = PALACE_WALLS }) {
    const out = [], rec = { walls: 0, bays: 0, lamps: 0 };
    for (const [, w, polys = []] of W) for (const [ax, az, bx, bz, nx, nz, base, eave] of w) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (Mfloor(mx / 500) !== tx || Mfloor(mz / 500) !== tz) continue;
      const len = Mhypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Matan2(nx, nz);
      const g = H(mx + nx * 0.3, mz + nz * 0.3), y0 = g + base, ye = g + eave;
      const box = (t, d, e, y, s, col) => out.push({ t, x: mx + nx * d + ux * e, y, z: mz + nz * d + uz * e, yaw, s, col });
      // 점 (d, e)가 어느 전각 다각형 안이면 참(붙은 행각,가까운 전각: 그 자리 소품 생략)
      const inHall = (d, e) => { const x = mx + nx * d + ux * e, z = mz + nz * d + uz * e; return polys.some(P => pip(x, z, P)); };
      rec.walls++;
      const ph = Mmin(2.2, eave - base - 1.0), m = Mfloor((len - 1) / BAY);
      if (ph >= 1.2 && m >= 1) {
        const step = (len - 1) / m, yc = y0 + 0.3 + ph / 2;
        for (let q = 0; q < m; q++) {
          const e = -len / 2 + 0.5 + step * (q + 0.5);
          if ([-0.95, 0, 0.95].some(k => inHall(0.3, e + k))) continue;
          box(0, 0.06, e, yc, [1.8, ph + 0.2, 0.06], TIMBER);
          box(1, 0.1, e, yc, [1.6, ph, 0.02], PAPER);
          for (const k of [-0.4, 0, 0.4]) box(0, 0.12, e + k, yc, [0.04, ph, 0.03], LATT);
          for (const k of [-ph / 6, ph / 6]) box(0, 0.12, e, yc + k, [1.6, 0.04, 0.03], LATT);
          rec.bays++;
        }
      }
      for (let e = -len / 2 + 1.2; e <= len / 2 - 1.2 + 1e-9; e += LAMP) {
        if (inHall(0.9, e) || inHall(0.3, e)) continue;
        box(1, 0.9, e, ye - 0.7, [0.3, 0.42, 0.3], PAPER);
        box(0, 0.9, e, ye - 0.24, [0.02, 0.5, 0.02], CORD);
        rec.lamps++;
      }
    }
    placeSteps.last = rec;
    return out;
  }
  const MAX = [6000, 1600];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const gm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...PAPER), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gm, MAX[1]);
    glow.name = 'palace-night-glow'; glow.count = 0; glow.visible = false; glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(glow);
    let all;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0], radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { yield; return isKr(o, ctx.tx, ctx.tz) ? placeSteps(ctx) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { o.scene.remove(glow); glow.dispose(); glow.geometry.dispose(); gm.dispose(); },
    });
    api.mesh.name = 'palace-night';
    api.meshes = all = [api.mesh, glow];
    let src = null;
    const up = api.update;
    api.update = (t, p) => { up(t, p); src ||= o.scene.getObjectByName?.('streetlight-pools') || null; gm.emissiveIntensity = GLOW * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { centres, placeSteps, place: o => placeSteps(o), create };
}
