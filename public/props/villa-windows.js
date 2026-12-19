// 다세대(3~6층) 위층 창 살림: 창호 난간(가로 난간), 방범창(세로 창살), 화분대, 얕은 발코니. 절차적 추정(실측 아님: 세대별 창호 설비 데이터 없음)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o), 노드 검사는 src/villa-windows.js가 같은 L로 묶음
// 대상: 워커 절차 입면 다세대(충돌체 k=2, 평지붕, 옥상 − 중심 지반 9~20m, 풋프린트 60~600㎡, src/wall-units.js 실외기와 같은 대상)
// 창 격자 = 워커와 같은 식(wall-units와 같음): 층 높이 fh = (옥상 − 0.9 − 중심 지반) / round(그 값 / 3.1), 창 칸 = 변 길이 / round(L / Q),
//   Q = 워커 다세대 창 칸 목표 폭 3.3 × (0.8 + 0.35 × hr(13, 13)), 창 폭 = 칸 × 0.656, 유리 v ≈ 0.28~0.77(층 바닥 기준 층고 비율)
// 3층(f = 2)부터 지붕 아래 층까지만(2층 방범창은 wall-units), 무창 측벽(맞벽, wall-units pw와 같은 판정) 생략, 도로 쪽 면은 상가 띠 + 1.5층 위(창 간판 시트 자리), 변 끝 1.2m 안 창 생략(돌출 간판 자리)
// 건물 양식(해시): 35% 창호 난간 / 20% 방범창(아래층일수록 많이) / 15% 주 입면 한두 줄 얕은 발코니 + 나머지 창호 난간 / 30% 없음, 난간,없음 건물의 창 12%엔 화분대
// 생략: 창 앞 돌출선(난간 0.1, 화분대 0.35, 발코니 0.55m)의 양끝,가운데가 차도,골목(c ≤ 5, 교량 제외) 위이거나 다른 건물(그 높이까지) 안
// 메시: 2개(DC +2). 각 메시는 앞(z > 0) 부품 + 벽 뒤로 접은 부품(geometry z 반전), 인스턴스 z 크기 −1(거울)이면 뒤 부품이 앞으로 나오고 앞 부품은 벽 속(wall-units 방범창과 같은 방식)
//   메시 0: 창호 난간 / 방범창(거울), 메시 1: 화분대 / 발코니(거울). 크기 s = [창 폭, 층고, ±1], y는 층고 비율, 색은 instanceColor(건물마다 난간색)
import { bareAt } from '../lib/tree-season.js';
export function make({ THREE, createStreetProps, pip, hash, run, ring, edge, mergeParts, warm, isBldg, rnd, lin }) {
  const { max: Mmax, round: Mround, abs: Mabs, atan2: Matan2, min: Mmin } = Math;
  const ONE = [1, 1, 1];
  const RAIL_COL = [[0.78, 0.79, 0.8], [0.92, 0.92, 0.9], [0.25, 0.2, 0.17], [0.13, 0.13, 0.14]].map(lin); // 스테인리스, 흰, 고동, 검정

  // 반환 [{ t: 메시 0/1, x, y: 층 바닥, z, yaw, s: [창 폭, 층고, ±1], col }], 로컬 +Z = 외벽 바깥
  function* placeSteps({ coll: own, rd: on, bAt, H: heightAt, ter: hasTerrain }) {
    const roadAt = (x, z, pad, maxC) => on(x, z, pad, maxC, 0, 1);
    const inAny = (x, z) => bAt(x, z).some(b => isBldg(b) && pip(x, z, b.pts));
    const inOther = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBldg(b) && b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));
    const out = [];
    for (const b of own) {
      if (!isBldg(b) || b.k !== 2 || b.ridge || b.gw) continue;
      yield;
      const P = b.pts, [cx, cz, s, n] = ring(P), D = s < 0 ? -1 : 1;
      if (Mabs(s) < 120 || Mabs(s) > 1200 || !hasTerrain(cx, cz)) continue;
      const gc = heightAt(cx, cz), hh = b.top - gc;
      if (!(hh >= 9 && hh < 20)) continue;
      const facadeH = b.top - 0.9 - gc, rows = Mmax(1, Mround(facadeH / 3.1)), fh = facadeH / rows;
      if (fh < 2.4 || rows < 3) continue;
      const hr = (a, c) => rnd(Mround(cx * a), Mround(cz * c)), Q = 2.64 + 1.155 * hr(13, 13), st = hr(281, 283), col = RAIL_COL[Mround(hr(293, 307) * 3)];
      const style = st < 0.35 ? 1 : st < 0.55 ? 2 : st < 0.7 ? 3 : 0; // 1 난간, 2 방범창, 3 발코니 + 난간, 0 없음
      let li = 0, lL = 0;
      for (let i = 0; i < n; i++) { const L = edge(P, i, n)[4]; if (L > lL) { lL = L; li = i; } }
      for (let i = 0; i < n; i++) {
        const [xi, zi, dx, dz, L] = edge(P, i, n);
        if (L < 2.5) continue;
        const ux = dx / L, uz = dz / L, nx = D * uz, nz = -D * ux, mx = xi + dx / 2, mz = zi + dz / 2;
        if ([2, 4].some(o => [0.25, 0.75].every(t => inAny(xi + dx * t + nx * o, zi + dz * t + nz * o)))) continue; // 무창 측벽
        const fr = (e, p, c) => roadAt(mx + nx * e, mz + nz * e, p, c), facing = fr(4, 0, 6) || fr(8, 0, 6);
        // 워커 다세대 상가 띠 면(k=2: 앞 4,10m c≤3 길 또는 hr(11,11) < 0.22, 그리고 앞 4,10,16m c≤4 길): 그 위 두 층은 projecting-signs 창 간판 자리
        const shop = L >= 3 && (fr(4, 2, 3) || fr(10, 2, 3) || hr(11, 11) < 0.22) && (fr(4, 2, 4) || fr(10, 2, 4) || fr(16, 1, 4)), bays = Mmax(1, Mround(L / Q)), bw = L / bays, ww = bw * 0.656, yaw = Matan2(nx, nz);
        // 발코니 줄: 주 입면(도로 쪽 또는 가장 긴 변)의 칸 1~2개(해시), 모든 층 같은 칸
        const balc = style === 3 && (facing || i === li) && bays >= 2 ? [Mround(hr(311, 313) * (bays - 1)), bays > 3 && hr(317, 331) < 0.5 ? bays - 1 - Mround(hr(311, 313) * (bays - 1)) : -1] : [];
        for (let f = 2; f < rows; f++) {
          const y = gc + f * fh;
          if ((facing || shop) && y < gc + 4.5 + fh * 1.5) continue; // 도로 쪽,상가 띠 면: 띠 위 두 층(projecting-signs 창 간판 시트 j = 0, 1) 피함
          // wall-units 실외기 자리(그 격자 round(L/3.3), 같은 해시,확률, 뒤 생략 판정 전): 층 바닥 0.05~0.65m, 폭 ±0.45m → 방범창,화분대,발코니는 그 폭과 겹치면 생략
          const bu = Mmax(1, Mround(L / 3.3)), ac = [...Array(bu)].map((_, j) => (j + 0.5) / bu * L).filter(u => hash((xi + ux * u) * 1.7 + f, (zi + uz * u) * 1.3 - f) < (facing ? 0.55 : 0.2));
          for (let k = 0; k < bays; k++) {
            const t = (k + 0.5) * bw;
            if (t < 1.2 || t > L - 1.2) continue;
            const x = xi + ux * t, z = zi + uz * t, h = hash(x * 2.3 + f, z * 1.9 - f);
            // 0 난간, 1 방범창, 2 화분대, 3 발코니
            const v = balc.includes(k) ? 3 : style === 2 ? (h < 0.9 - f * 0.1 ? 1 : -1) : style && h < 0.95 ? (h < 0.12 ? 2 : 0) : h < 0.12 ? 2 : -1;
            if (v < 0) continue;
            const d = [0.1, 0.08, 0.35, 0.55][v], hw = ww / 2 + (v === 3 ? 0.15 : 0);
            if (v && ac.some(u => Mabs(u - t) < hw + 0.47)) continue;
            if ([0, -hw, hw].some(e => { const qx = x + nx * d + ux * e, qz = z + nz * d + uz * e; return roadAt(qx, qz, 0, 5) || inOther(qx, qz, y + fh * 0.6, b); })) continue;
            out.push({ t: v >> 1, x, y, z, yaw, s: [ww, fh, v & 1 ? -1 : 1], col: v === 2 ? ONE : col }); // 화분대는 난간색으로 물들이지 않는다(화분과 풀이 검게 보였음)
          }
        }
      }
    }
    return out;
  }

  // 로컬: 벽 z = 0, +Z 바깥, x = 창 폭 비율(−0.5~0.5), y = 층고 비율(0 = 층 바닥), z는 미터. 거울 부품은 마지막에 z 반전
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  // 가는 살,띠는 앞(+Z)만 보이는 판(삼각형 2개)
  const pl = (w, h, x, y, z) => new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z);
  const mirror = parts => parts.map(([g, c]) => [g.scale(1, 1, -1), c]);
  function buildGeometries() {
    const W = [1, 1, 1], pot = lin([0.62, 0.33, 0.2]), dry = bareAt(), leaf = lin([0.24, 0.45, 0.18]), dead = lin([0.34, 0.27, 0.15]), slab = lin([0.7, 0.69, 0.66]), steel = lin([0.62, 0.63, 0.64]); // steel: 화분대 선반(아연 도금 철, 추정)
    // 창호 난간: 창턱(0.275, 층고 2.4m에서도 실외기 윗면 0.65m 위) 위 가로대 2개 + 세로 살 11개(0.27~0.44), 벽에서 0.07m
    const rail = [[bx(1.04, 0.012, 0.04, 0, 0.44, 0.07), W], [bx(1.04, 0.01, 0.03, 0, 0.275, 0.07), W], ...[...Array(11)].map((_, i) => [pl(0.012, 0.165, i / 10 - 0.5, 0.275, 0.07), W]), ...[-0.52, 0.52].map(x => [bx(0.02, 0.012, 0.07, x, 0.44, 0.035), W])];
    // 방범창: 세로 살 12개 + 가로 띠 3개(0.26~0.77), 벽에서 0.06m
    const bars = [...[...Array(12)].map((_, i) => [pl(0.01, 0.51, i / 11 - 0.5, 0.26, 0.06), W]), ...[0.26, 0.51, 0.76].map(y => [pl(1.02, 0.012, 0, y, 0.065), W])];
    // 겨울(bareAt)에는 양쪽 화분이 마른 갈색, 가운데는 사철 푸른 것으로 둔다(추정)
    // 화분대: 선반(창턱 아래 0.25, 깊이 0.3m) + 앞 턱 + 받침 2개 + 화분 3개(잎 윗면)
    const rack = [[bx(1, 0.008, 0.3, 0, 0.25, 0.16), steel], [bx(1, 0.03, 0.015, 0, 0.25, 0.31), steel], ...[-0.45, 0.45].map(x => [bx(0.015, 0.03, 0.28, x, 0.22, 0.15), steel]),
      ...[-0.3, 0, 0.3].flatMap(x => [[bx(0.1, 0.06, 0.18, x, 0.258, 0.16), pot], [bx(0.12, 0.03, 0.2, x, 0.318, 0.16), dry && x ? dead : leaf]])];
    // 얕은 발코니: 판(창 폭 1.3배, 깊이 0.5m, 창턱 0.22~0.26) + 앞,옆 난간(0.26~0.6, 살 13개)
    const balc = [[bx(1.3, 0.04, 0.5, 0, 0.22, 0.25), slab], [bx(1.3, 0.012, 0.04, 0, 0.6, 0.48), W], ...[...Array(13)].map((_, i) => [pl(0.012, 0.34, i / 12 * 1.26 - 0.63, 0.26, 0.48), W]),
      ...[-0.64, 0.64].flatMap(x => [[bx(0.012, 0.012, 0.48, x, 0.6, 0.25), W], [bx(0.012, 0.34, 0.012, x, 0.26, 0.02), W]])];
    return [mergeParts([...rail, ...mirror(bars)]), mergeParts([...rack, ...mirror(balc)])];
  }

  const create = o => {
    const G = buildGeometries(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const m1 = new THREE.InstancedMesh(G[1], new THREE.MeshLambertMaterial({ vertexColors: true }), 3000);
    m1.count = 0; m1.receiveShadow = true; m1.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m1.setColorAt(0, C.set(1, 1, 1));
    o.scene.add(m1); warm(m1);
    let all;
    const api = createStreetProps({
      ...o, geometry: G[0], maxCount: 9000, radius: [150, 90], move: 40, target: 'coll', col: true,
      compute: placeSteps,
      write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          const m = all[it.t], i = n[it.t];
          if (i >= (it.t ? 3000 : 9000)) continue;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
          n[it.t]++;
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); });
        m1.visible = n[1] > 0 || !m1.frustumCulled;
      },
      onDispose: () => { o.scene.remove(m1); m1.dispose(); m1.geometry.dispose(); m1.material.dispose(); },
    });
    api.meshes = all = [api.mesh, m1];
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), buildGeometries, create };
}
