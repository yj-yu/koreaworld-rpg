// 지역 항구에 매어 둔 어선과 여객선 (Vite 번들 밖 모듈, public/hanriver/han-water.js가 불러 같이 갱신한다)
// 데이터: public/data/port-boats.bin (scripts/bake-port-boats.mjs). 항구 자리와 물가 위치는 추정(estimated), 배 모양은 일반형 추정.
//   'PBOT' u32, u16 판, u8 플래그(1 추정), u8, u32 개수, 배마다 i32 x*10, i32 z*10, u8 방향(1/256 바퀴), u8 종류(0 어선, 1 여객선)
// 런타임 지형이 받아져 있고(streamer.hasTerrainAt) 선체 9점이 모두 바다 칸(coverAt 3)일 때만 그린다: 해안선 자료가 굽기 때와 달라도
//   땅 위에 배가 서지 않는다. 플레이어 둘레 어선 900 m 안 가까운 160척, 여객선 2.2 km 안 가까운 12척.
// Draw call: 어선 1, 여객선 1 (인스턴스, 보일 때만)
// THREE here is src/three-ns.js (picked exports, no InstancedBufferAttribute): a BufferAttribute flagged as instanced is the same thing to the renderer
const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, PI, floor } = Math;

// 선체: 평면 윤곽(선미 사각, 앞 38 %에서 이물 끝으로 좁아짐)을 용골, 색 경계(wl), 갑판 세 층으로 이은 덩어리. 앞쪽 = +z, 물면 y 0.
function hullParts(L, B, D, low, top, wl) {
  const o = [], n = 9;
  for (let i = 0; i <= n; i++) { const t = i / n, z = -L / 2 + t * L, w = t < 0.62 ? 1 : cos((t - 0.62) / 0.38 * PI / 2) ** 0.8; o.push([z, w * B / 2]); }
  const ring = (y, s, dz) => o.map(([z, w]) => [w * s, y, z * (1 - dz)]);
  const R = [ring(-0.7, 0.55, 0.06), ring(wl, 0.97, 0), ring(wl, 0.97, 0), ring(D, 1, 0)], C = [low, low, top, top];
  const P = [], Cl = [];
  const tri = (a, b, c, col) => { P.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) Cl.push(...col); };
  for (const sd of [1, -1]) for (const [r0, r1] of [[0, 1], [2, 3]]) for (let i = 0; i < n; i++) {
    const m = v => [v[0] * sd, v[1], v[2]], a = m(R[r0][i]), b = m(R[r0][i + 1]), c = m(R[r1][i + 1]), d = m(R[r1][i]);
    tri(a, b, c, C[r0]); tri(a, c, d, C[r1]);
  }
  // 선미 판과 갑판
  const s0 = R[3][0], k0 = R[0][0];
  tri([-s0[0], s0[1], s0[2]], [s0[0], s0[1], s0[2]], [k0[0], k0[1], k0[2]], top); tri([-s0[0], s0[1], s0[2]], [k0[0], k0[1], k0[2]], [-k0[0], k0[1], k0[2]], top);
  const deck = [0.62, 0.6, 0.56];
  for (let i = 0; i < n; i++) { const a = R[3][i], b = R[3][i + 1]; tri([-a[0], D, a[2]], [a[0], D, a[2]], [b[0], D, b[2]], deck); tri([-a[0], D, a[2]], [b[0], D, b[2]], [-b[0], D, b[2]], deck); }
  return [P, Cl];
}
// 상자(가운데 x, y, z, 크기 sx, sy, sz, 색)
function box(P, Cl, x, y, z, sx, sy, sz, col) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2];
  const v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) Cl.push(...col); };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0));
}
function geo(THREE, [P, Cl]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
  g.computeVertexNormals(); return g;
}
// 연근해 어선(약 11.5 m): 흰 선체, 붉은 배 밑, 뒤쪽 조타실(파란 지붕, 짙은 창), 앞 돛대, 집어등 줄
function fishingBoat() {
  const [P, Cl] = hullParts(11.5, 3.6, 1.25, [0.62, 0.14, 0.12], [0.92, 0.93, 0.92], 0.35), W = [0.94, 0.95, 0.95], G = [0.12, 0.16, 0.2], Bl = [0.16, 0.36, 0.66];
  box(P, Cl, 0, 1.25, -2.3, 2.4, 1.7, 2.6, W); box(P, Cl, 0, 2.25, -2.3, 2.46, 0.5, 2.66, G); box(P, Cl, 0, 2.95, -2.3, 2.7, 0.14, 3.0, Bl);
  box(P, Cl, 0, 1.25, 2.6, 0.14, 4.6, 0.14, [0.8, 0.8, 0.78]); box(P, Cl, 0, 4.2, 2.6, 2.6, 0.08, 0.08, [0.8, 0.8, 0.78]);
  for (let k = 0; k < 5; k++) box(P, Cl, 0, 3.05, -1.2 + k * 0.95, 0.24, 0.24, 0.24, [0.95, 0.92, 0.75]);
  box(P, Cl, 0, 1.25, 4.0, 1.6, 0.45, 1.2, [0.2, 0.42, 0.62]);
  return [P, Cl];
}
// 연안 여객선(약 46 m 카페리): 파란 아래 선체, 흰 위 선체, 2층 선실(짙은 창 띠), 앞 선교, 뒤 굴뚝
function ferry() {
  const [P, Cl] = hullParts(46, 11, 3.2, [0.12, 0.24, 0.48], [0.94, 0.95, 0.95], 1.6), W = [0.95, 0.96, 0.96], G = [0.1, 0.13, 0.17];
  box(P, Cl, 0, 3.2, -1, 10.2, 2.6, 30, W); box(P, Cl, 0, 4.1, -1, 10.3, 1.0, 30.1, G);
  box(P, Cl, 0, 5.8, 1, 9, 2.4, 20, W); box(P, Cl, 0, 6.6, 1, 9.1, 0.9, 20.1, G);
  box(P, Cl, 0, 8.2, 8.5, 8, 1.8, 4, W); box(P, Cl, 0, 8.8, 10.3, 8.1, 0.8, 0.5, G);
  box(P, Cl, 0, 8.2, -7, 1.8, 3.6, 2.6, [0.85, 0.2, 0.18]); box(P, Cl, 0, 11.6, -7, 1.9, 0.5, 2.7, [0.15, 0.15, 0.16]);
  box(P, Cl, 0, 10, 8.5, 0.2, 3.2, 0.2, [0.8, 0.8, 0.78]);
  return [P, Cl];
}

export function createPortBoats({ THREE, scene, assetUrl }) {
  const api = { count: 0, shown: [0, 0], update() {}, dispose() {} };
  let disposed = false, D = null;
  fetch(assetUrl('data/port-boats.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b || b.byteLength < 12) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x544f4250) return;
    const n = v.getUint32(8, true), x = new Float32Array(n), z = new Float32Array(n), yaw = new Float32Array(n), kind = new Uint8Array(n), grid = new Map();
    for (let i = 0; i < n; i++) {
      const o = 12 + i * 10; x[i] = v.getInt32(o, true) / 10; z[i] = v.getInt32(o + 4, true) / 10; yaw[i] = v.getUint8(o + 8) * PI / 128; kind[i] = v.getUint8(o + 9);
      const k = floor(x[i] / 1000) + ',' + floor(z[i] / 1000); (grid.get(k) || grid.set(k, []).get(k)).push(i);
    }
    D = { n, x, z, yaw, kind, grid }; api.count = n;
  }).catch(e => console.warn('[port-boats]', e));

  const CAP = [160, 12], RAD = [900, 2200], SIZE = [[5.75, 1.8], [23, 5.5]];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
  const meshes = [fishingBoat(), ferry()].map((p, k) => {
    const m = new THREE.InstancedMesh(geo(THREE, p), mat, CAP[k]);
    m.name = k ? 'port-ferries' : 'port-fishing-boats'; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = iba(THREE, new Float32Array(CAP[k] * 3).fill(1), 3);
    scene.add(m); return m;
  });
  // 어선 선체 색 변화(흰색, 옅은 하늘색, 옅은 민트, 옅은 노랑)
  const TINT = [[1, 1, 1], [0.84, 0.92, 1], [0.86, 1, 0.92], [1, 0.97, 0.84]];
  // 선체 9점(가운데, 앞뒤 끝, 네 모서리, 양옆 가운데)이 받아진 지형의 바다 칸인가: 1 바다, -1 아님, 0 지형 안 받음
  const seaCheck = i => {
    const G = globalThis.__game, S = G?.streamer; if (!S?.hasTerrainAt || !G.coverAt) return 0;
    const [hl, hw] = SIZE[D.kind[i]], fx = sin(D.yaw[i]), fz = cos(D.yaw[i]);
    for (const a of [0, hl, -hl]) for (const s of [0, hw, -hw]) {
      const px = D.x[i] + fx * a + fz * s, pz = D.z[i] + fz * a - fx * s;
      if (!S.hasTerrainAt(px, pz)) return 0;
      if (G.coverAt(px, pz) !== 3) return -1;
    }
    return 1;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), QR = new THREE.Quaternion(), E = new THREE.Euler();
  const sel = [[], []];
  let t0 = 0, lx = NaN, lz = NaN, tSel = 0;
  api.update = (dt, P) => {
    if (!D || !P) return;
    t0 += dt; tSel -= dt;
    if (tSel <= 0 || hypot(P.x - lx, P.z - lz) > 40) {
      tSel = 0.7; lx = P.x; lz = P.z;
      const cand = [[], []], gx = floor(P.x / 1000), gz = floor(P.z / 1000);
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
        const L = D.grid.get((gx + a) + ',' + (gz + b)); if (!L) continue;
        for (const i of L) {
          const k = D.kind[i], d = hypot(D.x[i] - P.x, D.z[i] - P.z); if (d > RAD[k]) continue;
          // 고를 때마다 다시 본다(빠른 이동 중 만든 거친 지형 타일이 나중에 상세 타일로 바뀐다), 반경 안 수백 척 x 9점이라 가볍다
          if (seaCheck(i) === 1) cand[k].push([d, i]);
        }
      }
      for (let k = 0; k < 2; k++) { cand[k].sort((p, q) => p[0] - q[0]); sel[k] = cand[k].slice(0, CAP[k]).map(c => c[1]); }
      api.shown = [sel[0].length, sel[1].length];
    }
    for (let k = 0; k < 2; k++) {
      const m = meshes[k], S = sel[k];
      for (let j = 0; j < S.length; j++) {
        const i = S[j];
        // 잔물결에 살짝 흔들림(어선만 눈에 띄게)
        const ph = t0 * (k ? 0.5 : 1.1) + i * 1.7, roll = sin(ph) * (k ? 0.006 : 0.03), pitch = sin(ph * 0.7 + 1) * (k ? 0.004 : 0.015);
        Q.setFromAxisAngle(Y, D.yaw[i]).multiply(QR.setFromEuler(E.set(pitch, 0, roll)));
        V.set(D.x[i], sin(ph * 0.8) * (k ? 0.03 : 0.07), D.z[i]); M.compose(V, Q, Sc); m.setMatrixAt(j, M);
        if (!k) { const T = TINT[i & 3]; m.instanceColor.setXYZ(j, T[0], T[1], T[2]); }
      }
      m.count = S.length; m.instanceMatrix.needsUpdate = true; if (!k) m.instanceColor.needsUpdate = true;
    }
  };
  api.meshes = meshes;
  api.dispose = () => { disposed = true; for (const m of meshes) { scene.remove(m); m.geometry.dispose(); } mat.dispose(); };
  if (globalThis.__game) globalThis.__game.portBoats = api;
  return api;
}
