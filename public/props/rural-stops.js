// 지방 마을 버스정류장: 외딴 정류장(public/props-ext/korea-stops.js가 scene.userData.xs에 v = 1로 표시, 400 m 안 정류장이 맞은편 짝뿐)에
//   서울식 유리 쉘터,BIS 대신 작은 마을 쉘터(콘크리트 바닥, 기둥 4, 기운 색 강판 지붕, 반쯤 막힌 뒷벽,옆벽, 나무 의자) + 파란 정류장 표지 기둥.
//   절차적 추정(실측 아님: 실제 쉘터 모양,색 자료 없음, 한국 시골 정류장에 흔한 꼴을 본뜸). 글자,로고 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 자리: 정류장 x,z = 쉘터 가운데(korea-stops 빌드 때 차도 밖, 정류장 쪽으로 정한 자리, 서울식 쉘터와 같은 자리), 로컬 x = 길 방향(tx,tz), 로컬 +z = 정류장 쪽(−tz, tx) = 뒷벽 쪽
//   yaw = atan2(−tz, tx)(src/props/bus-stops.js와 같음). 바닥 y = 네 모서리,가운데 지반 최고 + 0.15(바닥판은 최저 지반 − 0.1까지)
//   표지 기둥: 길 방향 −2.3m, 길 쪽 −0.9m(쉘터 앞 길가), 2.6m 기둥 + 0.6 × 0.45m 파란 판(흰 띠, 길 따라 오는 차를 봄)
//   지붕 색 = 정류장 좌표 해시로 파랑,초록,적갈,주황 중 하나
// 반경 420m(저사양 280m) 안, 110m 움직이거나 xsV, xsKV가 바뀌면 다시 놓음. 대도시 정류장 중 서울식 쉘터가 안 맞은 곳(scene.userData.xsK)도 같은 작은 쉘터(k 2 = 표지 기둥만). 메시 1개(DC +1, Lambert + instanceColor), 충돌체 없음
export function make(L) {
  const { THREE, mergeParts, warm } = L;
  const { atan2: Matan2, hypot: Mhypot, max: Mmax, min: Mmin, abs: Mabs, round: Mround } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const CONC = lin([0.66, 0.65, 0.62]), POST = lin([0.85, 0.85, 0.83]), WOOD = lin([0.55, 0.38, 0.22]), BLUE = lin([0.1, 0.3, 0.7]), WHITE = lin([0.95, 0.95, 0.95]), STEEL = lin([0.6, 0.6, 0.62]);
  const ROOF = [[0.2, 0.42, 0.7], [0.3, 0.55, 0.32], [0.55, 0.25, 0.2], [0.85, 0.5, 0.2]].map(lin);
  const PANEL = ROOF.map(c => c.map(v => Mmin(1, v * 0.6 + 0.35)));
  // 반환 [{ x, y(가운데), z, yaw, p(로컬 x축 기울기), s, col }]. s.k === 2 = 표지 기둥만(src/props/bus-stops.js가 서울식 쉘터도 작은 쉘터도 안 맞는다고 본 대도시 정류장)
  function placeStop(s, H) {
    const tl = Mhypot(s.tx, s.tz) || 1, ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux, yaw = Matan2(-uz, ux), out = [];
    const W = (a, d) => [s.x + ux * a + nx * d, s.z + uz * a + nz * d];
    if (s.k === 2) {
      const [px, pz] = W(-2.3, -0.9), g = H(px, pz), pb = (y, sz, col) => out.push({ x: px, y: g + y, z: pz, yaw, p: 0, s: sz, col });
      pb(1.3, [0.08, 2.6, 0.08], STEEL); pb(2.35, [0.03, 0.45, 0.6], BLUE); pb(2.35, [0.035, 0.08, 0.5], WHITE);
      return out;
    }
    let lo = Infinity, hi = -Infinity;
    for (const [a, d] of [[0, 0], [-1.9, -1], [1.9, -1], [-1.9, 1], [1.9, 1]]) { const y = H(...W(a, d)); lo = Mmin(lo, y); hi = Mmax(hi, y); }
    const y0 = hi + 0.15, k = Mabs(Mround(s.x * 0.73 + s.z * 1.37)) % 4;
    const box = (a, d, y, sz, col, p = 0, base = y0) => { const [x, z] = W(a, d); out.push({ x, y: base + y, z, yaw, p, s: sz, col }); };
    // 바닥판(최저 지반 − 0.1 ~ y0)
    box(0, 0, -(y0 - lo + 0.1) / 2, [3.8, y0 - lo + 0.1, 2], CONC);
    for (const a of [-1.6, 1.6]) for (const d of [-0.75, 0.75]) box(a, d, 1.15, [0.1, 2.3, 0.1], POST);
    // 지붕: 앞(길 쪽) 2.42m, 뒤 2.18m로 기울어짐(물매 0.11 rad), 0.06m 강판
    box(0, 0, 2.3 + 0.03, [3.9, 0.06, 2.25], ROOF[k], 0.11);
    box(0, 0.75, 0.15 + 0.6, [3.2, 1.2, 0.04], PANEL[k]);
    for (const a of [-1.6, 1.6]) box(a, 0.35, 0.15 + 0.6, [0.04, 1.2, 0.8], PANEL[k]);
    box(0, 0.5, 0.45, [2.6, 0.05, 0.38], WOOD);
    for (const a of [-1.1, 1.1]) box(a, 0.5, 0.22, [0.06, 0.44, 0.34], STEEL);
    // 표지 기둥(쉘터 앞 길가, 지반 높이는 그 자리)
    const [px, pz] = W(-2.3, -0.9), g = H(px, pz);
    box(-2.3, -0.9, 1.3, [0.08, 2.6, 0.08], STEEL, 0, g);
    box(-2.3, -0.9, 2.35, [0.03, 0.45, 0.6], BLUE, 0, g);
    box(-2.3, -0.9, 2.35, [0.035, 0.08, 0.5], WHITE, 0, g);
    return out;
  }
  const MAX = 2400;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mesh = new THREE.InstancedMesh(mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX);
    mesh.name = 'rural-stops';
    mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, C.set(1, 1, 1)); o.scene.add(mesh); warm(mesh);
    let items = [], bx = Infinity, bz = 0, ver = -1, rad = 0, stops = [];
    const rebuild = (x, z, r) => {
      const H = o.heightAt, xs = o.scene.userData.xs || [];
      items = []; stops = [];
      // 마을 정류장(v) + 대도시에서 서울식 쉘터가 안 맞은 정류장(scene.userData.xsK, src/props/bus-stops.js fitFixedStops: k 1 작은 쉘터, 2 표지 기둥만)
      for (const s of [...xs.filter(q => q.v), ...(o.scene.userData.xsK || [])]) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) { const it = placeStop(s, H); if (items.length + it.length > MAX) break; items.push(...it); stops.push(s); }
      items.forEach((it, i) => {
        Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p));
        mesh.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        mesh.setColorAt(i, C.setRGB(...it.col));
      });
      mesh.count = items.length; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      if (items.length) mesh.computeBoundingSphere();
      mesh.visible = items.length > 0;
      bx = x; bz = z;
    };
    return {
      mesh, placeStop,
      get items() { return items; }, get stops() { return stops; }, busy: false,
      update(dt, p) {
        if (!p) return;
        const r = o.isLowSpec?.() ? 280 : 420, v = (o.scene.userData.xsV | 0) + ',' + (o.scene.userData.xsKV | 0);
        if (v !== ver || r !== rad || !(Mhypot(p.x - bx, p.z - bz) < 110)) { ver = v; rad = r; rebuild(p.x, p.z, r); }
      },
      dispose() { o.scene.remove(mesh); mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); items = []; },
    };
  };
  return { placeStop, create };
}
