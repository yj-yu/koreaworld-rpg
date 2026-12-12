// 지방 7개 광역,특별자치시 옛 도심의 작은 공원(OSM leisure=park, 1 ha 미만): 정자, 운동 기구, 의자, 나무. 모양,색,자리는 절차적 추정(실측 아님), 공원 면만 OSM(ODbL)
// 자리: public/props/small-parks-data.js(scripts/bake-small-parks.mjs), 플레이어가 처음 지방 청크(manifest에 없는 청크)에 들어설 때 받음(서울에서만 놀면 안 받음)
// 소품(공원 가운데가 이 청크인 공원만, 모두 런타임에서 다시 봄: 바닥 점이 건물 안이거나 길(등급 ≤ 6) 0.3 m 안이면 그 소품 없음, 정자,운동 마당은 바닥 높이 차 ≤ 0.6 m):
//   정자(4.2 m 사각): 마루(최고 지반 + 0.5) + 기둥 4 + 도리 + 3단 기와색 지붕 + 꼭지 (public/props/apt-grounds.js 정자 모양을 크게)
//   운동 마당(7 × 4.5 m): 흙색 판(최고 지반 + 0.08, 바닥 판 위) + 기구 4 = 철봉(기둥 2, 2.3 m, 가로대), 허리 돌리기(기둥 + 손잡이 + 발판 원판), 윗몸 일으키기 판(0.35 rad 기운 판 + 받침), 공중 걷기(기둥 2 + 위 보 + 흔들 막대 2 + 발판 2)
//   바닥(gpu-a shots-1213-h 1: 둘레 회색 포장과 같아 빈터처럼 보임): 면 고리(자료) 안 1 m 칸을 줄마다 이은 판에 풀색, 정자,운동 마당 둘레 5 m 흙색.
//     칸이 건물 아래(네 귀)거나 길 0.55 m 안이면 없음(면 안 건물, gpu-a shots-1213-h 2). 윗면 지반 + 0.04(보행로 등급 7,8 도로 높이 0.06 ~ 0.065 아래라 공원 안 길은 위에 보임)
//   의자: 1.6 m 앉는 판 + 등판(바깥쪽) + 다리 2, 공원 안쪽을 봄
//   나무: 둘레 2.5 m(8점) 안 건물이 있으면 없음. 느티,소나무를 streamer.addTrees(청크 가로수와 같은 나무 풀,재질; 새 재질 없음)로, 높이 느티 6.5 + 해시 × 2.5, 소나무 6 + 해시 × 2 m, 지반 = heightAt
// 메시: 단위 상자 small-parks(Lambert + instanceColor, DC +1), 나무는 가로수 재질 나무 묶음(느티 줄기,잎 / 소나무 줄기,잎, 있을 때 DC +2 ~ +4). 충돌체 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, hash, run } = L;
  const { max: Mmax, min: Mmin, sin: Msin, cos: Mcos, floor: Mfloor, ceil: Mceil, hypot: Mhypot, atan2: Matan2, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // apt-grounds.js 정자 색
  const TILE = lin([0.28, 0.31, 0.3]), TIMBER = lin([0.5, 0.3, 0.18]);
  const GRASS = lin([0.36, 0.46, 0.24]), EARTH = lin([0.6, 0.52, 0.4]), WOOD = lin([0.55, 0.38, 0.22]), IRON = lin([0.18, 0.18, 0.2]), DIRT = lin([0.56, 0.47, 0.36]);
  const YEL = lin([0.92, 0.76, 0.2]), GRN = lin([0.25, 0.6, 0.35]), BLU = lin([0.2, 0.42, 0.78]), STEEL = lin([0.6, 0.6, 0.62]);
  const C0 = 500, isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 자료 → 청크 키(공원 가운데) → [{ x, z, A, city, ring: [x, z, ...], props: [[k, x, z, yaw(rad)]] }]
  const index = data => {
    const BY = new Map();
    for (const [x, z, A, city, F, G = []] of data) {
      const ring = []; for (let i = 0; i + 1 < G.length; i += 2) ring.push(x + G[i] / 10, z + G[i + 1] / 10);
      const props = [];
      for (let i = 0; i + 3 < F.length; i += 4) props.push([F[i], x + F[i + 1] / 10, z + F[i + 2] / 10, F[i + 3] * PI / 180]);
      const k = Mfloor(x / C0) + ',' + Mfloor(z / C0);
      (BY.get(k) || BY.set(k, []).get(k)).push({ x, z, A, city, ring, props });
    }
    return BY;
  };
  // 반환 [{ x, y(가운데), z, yaw, s, col, p(로컬 x축 기울기), g(바닥 판 1), tree: [종류 0 느티 1 소나무, 높이, 돌림] (낮 메시 크기 0) }]
  //   기록 placeSteps.last = { parks, pavilions, gyms, benches, trees, skipped, ground(판), cells(1 m 칸) }
  function* placeSteps({ tx, tz, bAt, rd, H, BY }) {
    const out = [], st = { parks: 0, pavilions: 0, gyms: 0, benches: 0, trees: 0, skipped: 0, ground: 0, cells: 0 };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const ok = (x, z) => !rd(x, z, 0.3, 6) && !inB(x, z);
    // 바닥: 1 m 칸(세계 축) 가운데가 면 안, 칸 가운데와 둘레 8점(귀,변 가운데 ±0.5)이 건물 밖, 가운데가 길(등급 ≤ 6) 0.55 m 밖이고 둘레 8점이 0.05 m 밖이면 칸(0.5 m보다 가는 건물 끝은 들 수 있음). 줄(z)마다 이어진 칸을 12 m 이하 판으로
    //   판 (길이) × 0.3 × 1.02, 윗면 = 양끝 줄 위아래 지반 최고 + 0.04, 줄 방향 기울기. 색: 정자,운동 마당 가운데 5 m 안은 흙색, 나머지 풀색 × 해시 0.92 ~ 1.08
    const CELL9 = [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0], [0.5, 0], [-0.5, 0.5], [0, 0.5], [0.5, 0.5]];
    const ground = function* (pk) {
      const R = pk.ring; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < R.length; i += 2) { x0 = Mmin(x0, R[i]); x1 = Mmax(x1, R[i]); z0 = Mmin(z0, R[i + 1]); z1 = Mmax(z1, R[i + 1]); }
      const hubs = pk.props.filter(q => q[0] <= 1).map(q => [q[1], q[2]]);
      const tone = (x, z) => hubs.some(([a, b]) => Mhypot(x - a, z - b) < 5) ? 1 : 0;
      const cell = (x, z) => pip(x, z, R) && !rd(x, z, 0.55, 6) && !inB(x, z) && CELL9.every(([a, b]) => !inB(x + a, z + b) && !rd(x + a, z + b, 0.05, 6));
      const top = (x, z) => Mmax(H(x, z - 0.5), H(x, z + 0.5)) + 0.04;
      const run = (a, b, z, t) => {
        const k = Mceil((b - a) / 12);
        for (let j = 0; j < k; j++) {
          const s0 = a + (b - a) * j / k, s1 = a + (b - a) * (j + 1) / k, l = s1 - s0, y0 = top(s0, z), y1 = top(s1, z), cx = (s0 + s1) / 2;
          const col = t ? EARTH : GRASS.map(v => v * (0.92 + 0.16 * hash(Math.round(cx * 3) + 11, Math.round(z * 3))));
          out.push({ x: cx, y: (y0 + y1) / 2 - 0.15, z, yaw: PI / 2, s: [1.02, 0.3, l + 0.02], col, p: -Matan2(y1 - y0, l), g: 1 });
          st.ground++;
        }
      };
      let n = 0;
      for (let z = Mfloor(z0) + 0.5; z < z1; z += 1) {
        if (++n % 16 === 0) yield;
        let a = null, t = 0;
        for (let x = Mfloor(x0) + 0.5; x < x1 + 1; x += 1) {
          const c = x < x1 && cell(x, z), tt = c ? tone(x, z) : 0;
          if (c) st.cells++;
          if (a !== null && (!c || tt !== t)) { run(a, x - 0.5, z, t); a = null; }
          if (c && a === null) { a = x - 0.5; t = tt; }
        }
      }
    };
    for (const pk of BY.get(tx + ',' + tz) || []) {
      yield;
      st.parks++;
      for (const [k, px, pz, yaw] of pk.props) {
        const c = Mcos(yaw), s = Msin(yaw), at = (lx, lz) => [px + c * lx + s * lz, pz - s * lx + c * lz];
        const box = (lx, y, lz, sz, col, p) => { const [x, z] = at(lx, lz); out.push(p ? { x, y, z, yaw, s: sz, col, p } : { x, y, z, yaw, s: sz, col }); };
        // 바닥 점들(hx, hz 반폭 격자 3 × 3)이 모두 ok일 때 [최저, 최고] 지반
        const floor = (hx, hz) => { let lo = Infinity, hi = -Infinity; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const [x, z] = at(i * hx, j * hz); if (!ok(x, z)) return null; const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y); } return [lo, hi]; };
        if (k === 0) {
          const f = floor(2.1, 2.1); if (!f || f[1] - f[0] > 0.6) { st.skipped++; continue; }
          const [lo, hi] = f, ft = hi + 0.5;
          box(0, (ft + lo - 0.1) / 2, 0, [4.2, ft - lo + 0.1, 4.2], TIMBER);
          for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) box(a, ft + 1.3, b, [0.2, 2.6, 0.2], TIMBER);
          for (const a of [-1.9, 1.9]) { box(0, ft + 2.67, a, [4.0, 0.16, 0.16], TIMBER); box(a, ft + 2.67, 0, [0.16, 0.16, 4.0], TIMBER); }
          box(0, ft + 2.85, 0, [5.4, 0.2, 5.4], TILE); box(0, ft + 3.2, 0, [4.0, 0.5, 4.0], TILE); box(0, ft + 3.6, 0, [2.4, 0.34, 2.4], TILE); box(0, ft + 3.9, 0, [0.6, 0.28, 0.6], TILE);
          st.pavilions++;
        } else if (k === 1) {
          const f = floor(3.5, 2.25); if (!f || f[1] - f[0] > 0.6) { st.skipped++; continue; }
          const [lo, hi] = f, g = hi + 0.08;
          box(0, (g + lo - 0.1) / 2, 0, [7, g - lo + 0.1, 4.5], DIRT);
          // 철봉(로컬 x −2.4)
          for (const b of [-0.55, 0.55]) box(-2.4 + b, g + 1.15, 0, [0.1, 2.3, 0.1], YEL);
          box(-2.4, g + 2.25, 0, [1.3, 0.06, 0.06], STEEL);
          // 허리 돌리기(−0.8)
          box(-0.8, g + 0.65, 0.3, [0.12, 1.3, 0.12], GRN); box(-0.8, g + 1.25, 0.3, [0.8, 0.06, 0.06], STEEL); box(-0.8, g + 0.15, -0.25, [0.6, 0.06, 0.6], GRN);
          // 윗몸 일으키기 판(0.8): 로컬 z로 기운 판 + 높은 쪽 받침
          box(0.8, g + 0.45, 0, [0.45, 0.06, 1.6], BLU, 0.35); box(0.8, g + 0.38, -0.65, [0.1, 0.76, 0.1], BLU);
          // 공중 걷기(2.4)
          for (const b of [-0.6, 0.6]) box(2.4 + b, g + 0.85, 0, [0.1, 1.7, 0.1], YEL);
          box(2.4, g + 1.7, 0, [1.3, 0.1, 0.1], YEL);
          for (const b of [-0.25, 0.25]) { box(2.4 + b, g + 1.1, 0, [0.05, 1.1, 0.05], STEEL); box(2.4 + b, g + 0.5, 0.08, [0.2, 0.04, 0.3], GRN); }
          st.gyms++;
        } else if (k === 2) {
          // 로컬 +z = 공원 안쪽(앞), 등판은 뒤(−z)
          if (![[-0.8, 0], [0.8, 0], [0, -0.3], [0, 0.3]].every(([a, b]) => ok(...at(a, b)))) { st.skipped++; continue; }
          const g = H(px, pz);
          box(0, g + 0.45, 0, [1.6, 0.06, 0.45], WOOD);
          box(0, g + 0.75, -0.22, [1.6, 0.4, 0.05], WOOD);
          for (const a of [-0.65, 0.65]) box(a, g + 0.21, 0, [0.06, 0.42, 0.42], IRON);
          st.benches++;
        } else {
          if (![[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([a, b]) => ok(px + a, pz + b)) || [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]].some(([a, b]) => inB(px + a, pz + b))) { st.skipped++; continue; }
          const pine = k === 4, r = hash(Math.round(px * 7), Math.round(pz * 7)), h = pine ? 6 + r * 2 : 6.5 + r * 2.5;
          out.push({ x: px, y: H(px, pz), z: pz, yaw: 0, s: [0, 0, 0], col: WOOD, tree: [pine ? 1 : 0, h, r * 2 * PI] });
          st.trees++;
        }
      }
      if (pk.ring.length >= 6) yield* ground(pk);
    }
    placeSteps.last = st;
    return out;
  }
  const create = (o, data) => {
    let inner = null, dead = false, loading = false, asked = !!data, freeT = [];
    const st = o.streamer;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    // 나무: 바뀔 때마다 이전 묶음 해제 후 종류별 한 번 addTrees(가로수 풀,재질)
    const plant = placed => {
      for (const f of freeT) f(); freeT = [];
      if (!st?.addTrees) return;
      for (const [kind, kk] of [['zelk', 0], ['pine', 1]]) {
        const T = placed.filter(it => it.tree && it.tree[0] === kk);
        if (!T.length) continue;
        const m = new Float32Array(T.length * 16);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        T.forEach((it, i) => {
          M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.tree[2]), S.set(it.tree[1], it.tree[1], it.tree[1])).toArray(m, i * 16);
          x0 = Mmin(x0, it.x); x1 = Mmax(x1, it.x); z0 = Mmin(z0, it.z); z1 = Mmax(z1, it.z); y0 = Mmin(y0, it.y); y1 = Mmax(y1, it.y + it.tree[1]);
        });
        freeT.push(st.addTrees(kind, m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 5]));
      }
    };
    const build = d => {
      if (dead || inner) return;
      const BY = index(d);
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 16000, radius: [450, 280], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeSteps({ ...ctx, BY }) : []; },
        write: (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
        onRebuild: placed => plant(placed),
        onDispose: () => { for (const f of freeT) f(); freeT = []; },
      });
      // 메시 이름(gpu-a 촬영,__game 장면 검색용)
      inner.mesh.name = 'small-parks';
    };
    if (data) build(data);
    const ask = () => {
      asked = loading = true;
      import('./small-parks-data.js').then(m => build(m.SMALL_PARKS)).catch(() => {}).finally(() => { loading = false; });
    };
    return {
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy; }, get mesh() { return inner?.mesh; }, get trees() { return freeT.length; },
      update(t, p) { if (!asked && p && o.manifest?.chunks && !o.manifest.chunks[Mfloor(p.x / C0) + ',' + Mfloor(p.z / C0)]) ask(); inner?.update(t, p); },
      dispose() { dead = true; inner?.dispose(); },
    };
  };
  return { index, placeSteps, place: o => run(placeSteps(o)), create };
}
