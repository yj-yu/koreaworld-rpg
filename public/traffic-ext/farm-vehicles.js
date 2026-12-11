// 농촌 농기계: 농가 옆에 세운 소형 트랙터와 1톤 트럭, 낮에 c4 길 갓길을 천천히 오가는 트랙터 (Vite 번들 밖 모듈,
// public/hanriver/han-water.js가 port-boats.js와 같이 불러 같은 갱신 고리로 돌린다)
// 데이터: public/data/farm/index.bin, f_{gx}_{gz}.bin (scripts/bake-farm-vehicles.mjs, 16km 칸). 농가와 위치, 길은 추정(estimated), 모양은 일반형.
// Draw call 1: 트랙터와 트럭을 한 기하에 넣고(꼭짓점 aPart 0 트랙터, 1 트럭) 인스턴스 종류(iKind)와 다른 쪽은 꼭짓점 셰이더가 한 점으로 접는다.
// 지형 타일이 받아진 곳(streamer.hasTerrainAt)만, 세운 차는 350 m 안 가까운 64대, 움직이는 트랙터는 낮에만 900 m 안 8대(3.3 m/s, 끝에서 15초 쉼).
// THREE here is src/three-ns.js (picked exports, no InstancedBufferAttribute): a BufferAttribute flagged as instanced is the same thing to the renderer
const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, atan2, floor, min, max, PI } = Math;

// 상자(가운데 x, 바닥 y, 가운데 z, 크기, 색, 부분)
function box(G, x, y, z, sx, sy, sz, col, part) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k.push(part); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0));
}
// 바퀴: x축 8각 기둥(가운데 x, 축 높이 r, z, 반지름, 폭)
function wheel(G, x, z, r, w, part) {
  const T = [0.1, 0.1, 0.11], H = [0.55, 0.55, 0.5], n = 8, ring = s => Array.from({ length: n }, (_, i) => [x + s * w / 2, r + r * sin(i / n * 2 * PI), z + r * cos(i / n * 2 * PI)]);
  const A = ring(-1), B = ring(1), tri = (a, b, c, col) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j], T); tri(A[i], B[j], B[i], T); }
  const hub = s => [x + s * (w / 2 + 0.01), r, z];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(hub(1), B[i], B[j], H); tri(hub(-1), A[j], A[i], H); }
}
// 소형 트랙터(약 3.3 m): 흰 몸체(인스턴스 색이 빨강,주황,파랑,초록으로 칠함), 앞 보닛, 운전석과 안전 프레임 지붕, 큰 뒷바퀴, 작은 앞바퀴. 앞 = +z
function tractor(G) {
  const W = [1, 1, 1], D = [0.16, 0.17, 0.18], S = [0.35, 0.36, 0.38];
  box(G, 0, 0.55, 0.75, 0.75, 0.75, 1.7, W, 0); box(G, 0, 1.3, 1.3, 0.6, 0.06, 0.5, D, 0); box(G, 0, 1.25, 1.55, 0.06, 0.45, 0.06, S, 0);
  box(G, 0, 0.5, -0.55, 1.0, 0.55, 1.2, W, 0); box(G, 0, 1.05, -0.65, 0.5, 0.45, 0.45, D, 0);
  for (const s of [-1, 1]) { box(G, s * 0.72, 0.9, -0.7, 0.42, 0.12, 1.0, W, 0); box(G, s * 0.55, 1.05, -1.05, 0.06, 1.25, 0.06, D, 0); box(G, s * 0.55, 1.05, -0.25, 0.06, 1.25, 0.06, D, 0); }
  box(G, 0, 2.3, -0.65, 1.25, 0.06, 1.05, W, 0); box(G, 0, 0.35, -1.3, 0.5, 0.25, 0.2, S, 0);
  for (const s of [-1, 1]) { wheel(G, s * 0.72, -0.75, 0.62, 0.38, 0); wheel(G, s * 0.6, 1.15, 0.36, 0.22, 0); }
}
// 1톤 짐칸 트럭(약 4.7 m): 흰 캡(인스턴스 색), 짙은 앞유리, 낮은 짐칸 옆판과 뒤판, 바퀴 4. 앞 = +z
function truck(G) {
  const W = [1, 1, 1], D = [0.13, 0.15, 0.18], M = [0.8, 0.81, 0.82], S = [0.25, 0.26, 0.27];
  box(G, 0, 0.45, 1.55, 1.7, 1.45, 1.5, W, 1); box(G, 0, 1.2, 2.31, 1.5, 0.6, 0.02, D, 1); for (const s of [-1, 1]) box(G, s * 0.86, 1.2, 1.55, 0.02, 0.5, 0.9, D, 1);
  box(G, 0, 0.35, 0.3, 1.5, 0.25, 4.0, S, 1); box(G, 0, 0.6, -0.75, 1.75, 0.08, 2.85, M, 1);
  for (const s of [-1, 1]) box(G, s * 0.86, 0.68, -0.75, 0.04, 0.38, 2.85, M, 1);
  box(G, 0, 0.68, -2.17, 1.75, 0.38, 0.04, M, 1); box(G, 0, 0.68, 0.67, 1.75, 0.7, 0.05, M, 1);
  for (const s of [-1, 1]) { wheel(G, s * 0.78, 1.6, 0.33, 0.2, 1); wheel(G, s * 0.78, -1.3, 0.33, 0.2, 1); }
}

export function createFarmVehicles({ THREE, scene, assetUrl }) {
  const api = { tiles: 0, shown: [0, 0, 0], update() {}, dispose() {} };
  let disposed = false, index = null;
  const tiles = new Map();
  fetch(assetUrl('data/farm/index.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b) return; const v = new DataView(b), n = v.getUint16(0, true); index = new Set();
    for (let i = 0; i < n; i++) index.add(v.getInt16(2 + i * 4, true) + ',' + v.getInt16(4 + i * 4, true));
  }).catch(e => console.warn('[farm-vehicles]', e));
  const loadTile = (gx, gz) => {
    const k = gx + ',' + gz; if (tiles.has(k) || !index?.has(k)) return; tiles.set(k, null);
    fetch(assetUrl(`data/farm/f_${gx}_${gz}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
      if (disposed || !b) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x544d5246) return;
      const np = v.getUint16(4, true), nr = v.getUint16(6, true), X0 = gx * 16000, Z0 = gz * 16000, p = new Float32Array(np * 4), routes = [];
      let o = 8;
      for (let i = 0; i < np; i++, o += 6) { p[i * 4] = X0 + v.getUint16(o, true) / 4; p[i * 4 + 1] = Z0 + v.getUint16(o + 2, true) / 4; p[i * 4 + 2] = v.getUint8(o + 4) * PI / 128; p[i * 4 + 3] = v.getUint8(o + 5); }
      for (let r = 0; r < nr; r++) {
        const n = v.getUint16(o, true), P = new Float32Array(n * 2), D = new Float32Array(n), rx = v.getInt32(o + 2, true), rz = v.getInt32(o + 6, true); o += 10;
        for (let i = 0; i < n; i++, o += 4) { P[i * 2] = (rx + v.getUint16(o, true)) / 4; P[i * 2 + 1] = (rz + v.getUint16(o + 2, true)) / 4; if (i) D[i] = D[i - 1] + hypot(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); }
        routes.push({ P, D, L: D[n - 1], x: P[0], z: P[1], ph: (r * 37 + gx * 11 + gz * 7) % 97 });
      }
      tiles.set(k, { p, np, routes }); api.tiles = [...tiles.values()].filter(Boolean).length;
    }).catch(() => {});
  };

  const G = { p: [], c: [], k: [] }; tractor(G); truck(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1));
  geo.computeVertexNormals();
  const CAP = 72, kindA = iba(THREE, new Float32Array(CAP), 1);
  geo.setAttribute('iKind', kindA);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
  };
  mat.customProgramCacheKey = () => 'farm-veh-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'farm-vehicles'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  // 트랙터 빨강, 주황, 파랑, 초록 / 트럭 흰색 둘, 옅은 회색, 파랑 (선형 색)
  const COL = [[[0.6, 0.06, 0.04], [0.85, 0.3, 0.03], [0.08, 0.2, 0.55], [0.1, 0.38, 0.12]], [[0.9, 0.9, 0.9], [0.9, 0.9, 0.9], [0.62, 0.64, 0.66], [0.12, 0.25, 0.6]]];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  let parked = [], movers = [], t0 = 0, lx = NaN, lz = NaN, tSel = 0;
  const ground = (x, z) => { const Gm = globalThis.__game; return Gm?.streamer?.hasTerrainAt?.(x, z) && Gm.heightAt ? Gm.heightAt(x, z) : null; };
  // 길 위 위치: 갔다가(쉼 15초) 돌아옴, [x, z, 방향]
  const along = (r, t) => {
    const run = r.L / 3.3, cyc = 2 * (run + 15); let u = (t + r.ph * 7) % cyc, back = false;
    if (u < run) u = u * 3.3; else if (u < run + 15) u = r.L; else if (u < 2 * run + 15) { u = r.L - (u - run - 15) * 3.3; back = true; } else { u = 0; back = true; }
    let i = 1; while (i < r.D.length - 1 && r.D[i] < u) i++;
    const a = (u - r.D[i - 1]) / ((r.D[i] - r.D[i - 1]) || 1), P = r.P, dx = P[i * 2] - P[i * 2 - 2], dz = P[i * 2 + 1] - P[i * 2 - 1];
    return [P[i * 2 - 2] + dx * a, P[i * 2 - 1] + dz * a, atan2(dx, dz) + (back ? PI : 0)];
  };
  api.update = (dt, P, tod) => {
    if (!index || !P) return;
    t0 += dt; tSel -= dt;
    if (tSel <= 0 || hypot(P.x - lx, P.z - lz) > 30) {
      tSel = 0.7; lx = P.x; lz = P.z;
      for (let a = floor((P.x - 1000) / 16000); a <= floor((P.x + 1000) / 16000); a++) for (let b = floor((P.z - 1000) / 16000); b <= floor((P.z + 1000) / 16000); b++) loadTile(a, b);
      if (tiles.size > 9) for (const k of tiles.keys()) { const [a, b] = k.split(',').map(Number); if (tiles.size > 9 && hypot((a + 0.5) * 16000 - P.x, (b + 0.5) * 16000 - P.z) > 24000) tiles.delete(k); }
      const cand = [], mc = [];
      for (const T of tiles.values()) if (T) {
        for (let i = 0; i < T.np; i++) { const x = T.p[i * 4], z = T.p[i * 4 + 1], d = hypot(x - P.x, z - P.z); if (d < 350) cand.push([d, x, z, T.p[i * 4 + 2], T.p[i * 4 + 3], i]); }
        for (const r of T.routes) { const d = hypot(r.x - P.x, r.z - P.z); if (d < 900 + r.L) mc.push([d, r]); }
      }
      cand.sort((p, q) => p[0] - q[0]); mc.sort((p, q) => p[0] - q[0]);
      parked = cand.slice(0, CAP - 8).filter(c => (c.push(ground(c[1], c[2])), c[6] !== null));
      movers = mc.slice(0, 8).map(c => c[1]);
      api.shown = [parked.filter(c => !c[4]).length, parked.filter(c => c[4]).length, 0];
    }
    let n = 0;
    const put = (x, y, z, yaw, k, h) => { Q.setFromAxisAngle(Y, yaw); V.set(x, y, z); M.compose(V, Q, Sc); mesh.setMatrixAt(n, M); kindA.setX(n, k); const c = COL[k][h & 3]; mesh.instanceColor.setXYZ(n, c[0], c[1], c[2]); n++; };
    for (const [, x, z, yaw, k, i, y] of parked) put(x, y, z, yaw, k, i * 7 + floor(x));
    let nm = 0;
    // 낮에만 움직이는 트랙터
    if (tod !== 'night') for (const r of movers) {
      const [x, z, yaw] = along(r, t0), y = ground(x, z); if (y === null || hypot(x - P.x, z - P.z) > 900) continue;
      put(x, y + sin(t0 * 9 + r.ph) * 0.015, z, yaw, 0, r.ph); nm++;
    }
    api.shown[2] = nm;
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; kindA.needsUpdate = true;
  };
  api.mesh = mesh;
  api.dispose = () => { disposed = true; scene.remove(mesh); geo.dispose(); mat.dispose(); };
  if (globalThis.__game) globalThis.__game.farmVehicles = api;
  return api;
}
