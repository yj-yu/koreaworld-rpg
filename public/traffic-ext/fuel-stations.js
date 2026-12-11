// 지방 주유소 앞마당: 일반형 캐노피(흰 지붕, 회색 띠, 기둥 4), 주유기 섬 2줄(주유기 4), 콘크리트 앞마당, 낮에 주유 중인 차 0~2대 (Vite 번들 밖 모듈,
// public/hanriver/han-water.js가 port-boats.js, farm-vehicles.js와 같이 불러 같은 갱신 고리로 돌린다). 브랜드 색,로고 없음.
// 데이터: public/data/fuel-stations.bin (scripts/bake-fuel-stations.mjs). 자리와 크기, 차는 추정(estimated), 모양은 일반형.
// Draw call 1: 앞마당 세트(aPart 0)와 승용차(aPart 1)를 한 기하에 넣고 인스턴스 종류(iKind)와 다른 쪽은 꼭짓점 셰이더가 한 점으로 접는다.
// 지형 타일이 받아진 곳(streamer.hasTerrainAt)만, 1.5 km 안 가까운 40곳, 땅 높낮이(앞마당 네 귀와 가운데) 1.6 m 넘으면 뺌. 차는 낮에만 600 m 안.
// 모델 좌표: +z = 차 앞(길 방향, 우측 통행), +x = 길 쪽. 20 x 14 m 앞마당 기준, 인스턴스 축척으로 길이 16 m, 깊이 12, 10 m.
// 차 자리 x는 깊이 축척을 따르고 z(±2.6 m)는 그대로(16 m 앞마당에서도 가운데 두 대가 겹치지 않게).
// THREE here is src/three-ns.js (picked exports): a BufferAttribute flagged as instanced is the same thing to the renderer
const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, floor, min, max, PI } = Math;

// 상자(가운데 x, 바닥 y, 가운데 z, 크기, 색, 부분)
function box(G, x, y, z, sx, sy, sz, col, part) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k.push(part); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}
// 바퀴: x축 8각 기둥(가운데 x, 축 높이 r, z, 반지름, 폭)
function wheel(G, x, z, r, w, part) {
  const T = [0.05, 0.05, 0.055], H = [0.5, 0.5, 0.52], n = 8, ring = s => Array.from({ length: n }, (_, i) => [x + s * w / 2, r + r * sin(i / n * 2 * PI), z + r * cos(i / n * 2 * PI)]);
  const A = ring(-1), B = ring(1), tri = (a, b, c, col) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j], T); tri(A[i], B[j], B[i], T); }
  const hub = s => [x + s * (w / 2 + 0.01), r, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(hub(1), B[i], B[j], H); tri(hub(-1), A[j], A[i], H); }
}
// 앞마당 세트(20 x 14 m): 콘크리트 판(땅 기울기를 덮게 1.2 m 아래까지), 차선 페인트 띠, 지붕 15 x 9 m(밑면 5 m, 회색 띠 + 흰 윗면), 기둥 4,
// 섬 2줄(x = ±2, 길이 6 m), 섬마다 주유기 2(회백 몸체, 짙은 화면, 호스 걸이)
export const SLOT = [[-3.9, 0], [3.9, 0], [0, -2.6], [0, 2.6]];
function forecourt(G) {
  const C = [0.42, 0.42, 0.4], L = [0.75, 0.75, 0.72], W = [0.88, 0.88, 0.86], B = [0.3, 0.31, 0.33], P = [0.78, 0.79, 0.8], D = [0.05, 0.06, 0.08], I = [0.55, 0.55, 0.53];
  box(G, 0, -1.2, 0, 14, 1.32, 20, C, 0);
  for (const x of [-5.6, 5.6]) box(G, x, 0.12, 0, 0.15, 0.005, 18, L, 0);
  box(G, 0, 5.0, 0, 9.2, 0.55, 15.2, B, 0); box(G, 0, 5.55, 0, 9, 0.25, 15, W, 0); box(G, 0, 4.98, 0, 8.6, 0.03, 14.6, W, 0);
  for (const x of [-2, 2]) for (const z of [-4.5, 4.5]) box(G, x, 0, z, 0.45, 5.0, 0.45, P, 0);
  for (const x of [-2, 2]) {
    box(G, x, 0.12, 0, 1.0, 0.2, 6.4, I, 0);
    for (const z of [-1.6, 1.6]) { box(G, x, 0.32, z, 0.55, 1.55, 0.85, P, 0); for (const s of [-1, 1]) { box(G, x + s * 0.28, 1.15, z, 0.02, 0.35, 0.55, D, 0); box(G, x + s * 0.28, 0.7, z + 0.3, 0.06, 0.25, 0.08, D, 0); } box(G, x, 1.87, z, 0.6, 0.12, 0.9, B, 0); }
  }
}
// 승용차(약 4.5 m): 흰 몸체(인스턴스 색), 짙은 유리 캐빈, 바퀴 4. 앞 = +z
function car(G) {
  const W = [1, 1, 1], D = [0.06, 0.07, 0.09], K = [0.12, 0.12, 0.13];
  box(G, 0, 0.3, 0, 1.78, 0.62, 4.5, W, 1); box(G, 0, 0.92, -0.25, 1.55, 0.55, 2.3, W, 1);
  box(G, 0, 0.95, 0.92, 1.45, 0.45, 0.04, D, 1); box(G, 0, 0.95, -1.42, 1.45, 0.42, 0.04, D, 1); for (const s of [-1, 1]) box(G, s * 0.785, 0.97, -0.25, 0.02, 0.4, 2.0, D, 1);
  box(G, 0, 0.22, 2.24, 1.7, 0.2, 0.06, K, 1); box(G, 0, 0.22, -2.24, 1.7, 0.2, 0.06, K, 1);
  for (const s of [-1, 1]) { wheel(G, s * 0.8, 1.4, 0.32, 0.22, 1); wheel(G, s * 0.8, -1.4, 0.32, 0.22, 1); }
}
// 파일 읽기: 'FUEL', 11 B씩 [x, z, 방향, 차 비트, 크기 비트]
export function decodeFuel(b) {
  const v = new DataView(b); if (v.getUint32(0, true) !== 0x4c455546) return null;
  const n = v.getUint32(8, true), s = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const o = 12 + i * 11, k = v.getUint8(o + 10); s[i * 6] = v.getInt32(o, true) / 10; s[i * 6 + 1] = v.getInt32(o + 4, true) / 10; s[i * 6 + 2] = v.getUint8(o + 8) * PI / 128; s[i * 6 + 3] = v.getUint8(o + 9); s[i * 6 + 4] = k & 1 ? 0.8 : 1; s[i * 6 + 5] = (14 - 2 * (k >> 1 & 3)) / 14; }
  return { n, s };
}

export function createFuelStations({ THREE, scene, assetUrl }) {
  const api = { stations: 0, shown: [0, 0], update() {}, dispose() {} };
  let disposed = false, data = null; const grid = new Map();
  fetch(assetUrl('data/fuel-stations.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b) return; data = decodeFuel(b); if (!data) return; api.stations = data.n;
    for (let i = 0; i < data.n; i++) { const k = floor(data.s[i * 6] / 1000) + ',' + floor(data.s[i * 6 + 1] / 1000); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  }).catch(e => console.warn('[fuel-stations]', e));

  const G = { p: [], c: [], k: [] }; forecourt(G); car(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1));
  geo.computeVertexNormals();
  const NS = 40, CAP = NS + 80, kindA = iba(THREE, new Float32Array(CAP), 1);
  geo.setAttribute('iKind', kindA);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
  };
  mat.customProgramCacheKey = () => 'fuel-st-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'fuel-stations'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  // 차 색: 흰색, 은색, 검정, 짙은 회색, 파랑, 빨강, 흰색, 은색 (선형 색, 흔한 차 색 비율 근사)
  const CAR = [[0.85, 0.85, 0.85], [0.5, 0.52, 0.54], [0.03, 0.03, 0.035], [0.18, 0.19, 0.2], [0.06, 0.12, 0.35], [0.45, 0.04, 0.04], [0.82, 0.82, 0.8], [0.6, 0.61, 0.62]];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  let near = [], lx = NaN, lz = NaN, tSel = 0;
  const ground = (x, z) => { const Gm = globalThis.__game; return Gm?.streamer?.hasTerrainAt?.(x, z) && Gm.heightAt ? Gm.heightAt(x, z) : null; };
  api.update = (dt, P, tod) => {
    if (!data || !P) return;
    tSel -= dt;
    if (tSel <= 0 || hypot(P.x - lx, P.z - lz) > 40) {
      tSel = 1; lx = P.x; lz = P.z; const cand = [];
      for (let a = floor(P.x / 1000) - 2; a <= floor(P.x / 1000) + 2; a++) for (let b = floor(P.z / 1000) - 2; b <= floor(P.z / 1000) + 2; b++) for (const i of grid.get(a + ',' + b) || []) { const d = hypot(data.s[i * 6] - P.x, data.s[i * 6 + 1] - P.z); if (d < 1500) cand.push([d, i]); }
      cand.sort((p, q) => p[0] - q[0]); near = [];
      for (const [d, i] of cand) {
        if (near.length >= NS) break;
        const s = data.s, x = s[i * 6], z = s[i * 6 + 1], yaw = s[i * 6 + 2], fx = sin(yaw), fz = cos(yaw), hl = 10 * s[i * 6 + 4], hd = 7 * s[i * 6 + 5];
        // 네 귀와 가운데 땅 높이(모델 +x = (fz, -fx))
        const hs = [[0, 0], [hd, hl], [hd, -hl], [-hd, hl], [-hd, -hl]].map(([a, c]) => ground(x + fz * a + fx * c, z - fx * a + fz * c));
        if (hs.some(h => h === null)) continue;
        const lo = min(...hs), hi = max(...hs); if (hi - lo > 1.6) continue;
        near.push([d, i, hs.reduce((a, b) => a + b, 0) / 5]);
      }
    }
    let n = 0, nc = 0; const day = tod !== 'night';
    for (const [d, i, y] of near) {
      const s = data.s, x = s[i * 6], z = s[i * 6 + 1], yaw = s[i * 6 + 2], sl = s[i * 6 + 4], sd = s[i * 6 + 5], cb = s[i * 6 + 3];
      Q.setFromAxisAngle(Y, yaw); V.set(x, y, z); Sc.set(sd, 1, sl); M.compose(V, Q, Sc); mesh.setMatrixAt(n, M); kindA.setX(n, 0); mesh.instanceColor.setXYZ(n, 1, 1, 1); n++;
      if (!day || d > 600) continue;
      const fx = sin(yaw), fz = cos(yaw);
      for (let c = 0; c < (cb & 3); c++) {
        const [lx0, lz0] = SLOT[c ? cb >> 4 & 3 : cb >> 2 & 3], ax = lx0 * sd, az = lz0, col = CAR[((cb >> 6) * 3 + c * 5 + i) & 7];
        V.set(x + fz * ax + fx * az, y + 0.12, z - fx * ax + fz * az); M.compose(V, Q, ONE); mesh.setMatrixAt(n, M); kindA.setX(n, 1); mesh.instanceColor.setXYZ(n, col[0], col[1], col[2]); n++; nc++;
      }
    }
    api.shown = [near.length, nc];
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; kindA.needsUpdate = true;
  };
  api.mesh = mesh;
  api.dispose = () => { disposed = true; scene.remove(mesh); geo.dispose(); mat.dispose(); };
  if (globalThis.__game) globalThis.__game.fuelStations = api;
  return api;
}
