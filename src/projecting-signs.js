// [T63] 돌출 간판 — 절차적 추정(실측 아님: 상호·문자·실제 간판 위치 데이터 미사용)
// 대상 면: 워커가 이미 그린 1층 상가 띠(T53 규칙 적용 결과)가 붙은 외벽 면 = Near 청크 shop 메시의 사각형(정점 A,B,C,D 4개씩)
//   → 그 면 띠 위 2~4층 높이, 면 양끝 중 한쪽(해시) 모서리 0.9m 안쪽에 벽에서 수직으로 튀어나온 세로 간판
//   (벽에서 0.15m 띄운 위아래 철물 + 판 폭 0.6m·두께 0.25m·높이 1.5~3m, 색은 그 면 상가 띠의 SIGN 팔레트 색을 약간 어둡게)
// 생략: 저층 아님(지반~옥상 25m 초과) · 간판 위가 옥상 0.5m 안 · 판 바깥 끝이 차도(c≤5) 가장자리 0.3m 넘어 들어감
//       · 판 네 모서리·중심이 이웃 건물(간판 밑면보다 높은) 풋프린트 안 · 면 해시 30%(전부 달면 과밀)
// 메시: 판+철물 병합 InstancedMesh 1개(DC +1), 기본 MeshLambertMaterial(vertexColors) + instanceColor, 커스텀 셰이더 0, 밤 발광 없음
// 워커 무수정: Near 청크의 shop 메시 정점·collider(byChunk)·roadSegs만 읽음. 청크별 캐시·프레임당 새 청크 1개(src/street-poles.js T59 방식 복제)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PSIGN = { SHOP_H: 4.2, W: 0.6, T: 0.25, GAP: 0.15, H0: 1.5, H1: 3, CORNER: 0.9, MAX_H: 25, ROAD_PAD: 0.3, P: 0.7 };
const CELL = 20, CS = 500, key = (i, j) => i * 100003 + j;
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

function pip(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const grid = (items, box) => {
  const g = new Map();
  for (const it of items) { const [x0, z0, x1, z1] = box(it); for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); (g.get(k) || g.set(k, []).get(k)).push(it); } }
  return (x, z) => g.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
};

// 순수 배치(three 비의존, 노드 검사용)
//  faces: [{ ax, az, bx, bz, gc, st, nx, nz, col:[r,g,b] }] (상가 띠 면), blds: 충돌체 건물({pts,x0,z0,x1,z1,top}), roads: roadSegs
//  반환: [{ x, y, z, yaw, h, col }] — 로컬 +X = 벽 바깥 법선, y = 간판 밑면
export function placeSigns({ faces, blds, roads }) {
  const bAt = grid(blds, b => [b.x0, b.z0, b.x1, b.z1]);
  const segs = [];
  for (const r of roads) if (r.c <= 5 && !r.bridge && r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], hw = r.w / 2;
    segs.push({ ax, az, bx, bz, hw, box: [Math.min(ax, bx) - hw, Math.min(az, bz) - hw, Math.max(ax, bx) + hw, Math.max(az, bz) + hw] });
  }
  const rAt = grid(segs, s => s.box);
  // 차도 가장자리 안쪽으로 pad 넘게 들어간 점(중심선 거리 < 폭/2 − pad)
  const overRoad = (x, z) => rAt(x, z).some(s => {
    const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
    return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz) < s.hw - PSIGN.ROAD_PAD;
  });
  const out = [];
  for (const f of faces) {
    const L = Math.hypot(f.bx - f.ax, f.bz - f.az);
    if (L < 2.5 || hash(f.ax * 3 + f.bx, f.az * 3 + f.bz) >= PSIGN.P) continue;
    const ux = (f.bx - f.ax) / L, uz = (f.bz - f.az) / L, mx = (f.ax + f.bx) / 2, mz = (f.az + f.bz) / 2;
    const own = bAt(mx - f.nx * 0.3, mz - f.nz * 0.3).find(b => pip(mx - f.nx * 0.3, mz - f.nz * 0.3, b.pts));
    if (!own || own.top - f.gc > PSIGN.MAX_H) continue;
    const hv = hash(mx, mz), h = PSIGN.H0 + (PSIGN.H1 - PSIGN.H0) * hv, y = f.st + 0.4;
    if (y + h > own.top - 0.5) continue;
    const a = hv < 0.5 ? PSIGN.CORNER : L - PSIGN.CORNER, px = f.ax + ux * a, pz = f.az + uz * a;
    const o0 = PSIGN.GAP, o1 = PSIGN.GAP + PSIGN.W, t2 = PSIGN.T / 2;
    // 간판 자리 바로 안쪽도 같은 건물이어야 함(모서리 근처에서 맞벽 이웃으로 넘어가는 경우 생략)
    if (!pip(px - f.nx * 0.3, pz - f.nz * 0.3, own.pts)) continue;
    const corners = [[o1, t2], [o1, -t2], [o0, t2], [o0, -t2], [(o0 + o1) / 2, 0]].map(([o, t]) => [px + f.nx * o + ux * t, pz + f.nz * o + uz * t]);
    if (corners.slice(0, 2).some(([x, z]) => overRoad(x, z))) continue;
    if (corners.some(([x, z]) => bAt(x, z).some(b => b !== own && b.top > y && pip(x, z, b.pts)))) continue;
    out.push({ x: px, y, z: pz, yaw: Math.atan2(-f.nz, f.nx), h, col: f.col.map(c => c * 0.85) });
  }
  return out;
}

// 상가 띠 메시 정점 → 면 목록 (정점 4개 = A(xi,base) B(xj,base) C(xj,st) D(xi,st), 법선 수평)
export function facesFromShop(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.attributes.color.array, out = [];
  for (let v = 0; v + 3 < P.length / 3; v += 4) {
    const a = v * 3, d = (v + 3) * 3;
    out.push({ ax: P[a], az: P[a + 2], bx: P[a + 3], bz: P[a + 5], gc: P[d + 1] - PSIGN.SHOP_H, st: P[d + 1], nx: N[a], nz: N[a + 2], col: [C[a], C[a + 1], C[a + 2]] });
  }
  return out;
}

// 로컬: +X 벽 바깥, y 0~1(인스턴스 y 배율 = 판 높이), 판은 x 0.15~0.75 · z ±0.125, 위아래 철물은 벽(x 0)~판
function buildSignGeometry() {
  const parts = [];
  const add = (g, x, y, z, rgb) => {
    g.translate(x, y, z); g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = rgb[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  add(new THREE.BoxGeometry(PSIGN.W, 1, PSIGN.T), PSIGN.GAP + PSIGN.W / 2, 0.5, 0, [1, 1, 1]);                  // 판(instanceColor로 색)
  add(new THREE.BoxGeometry(PSIGN.W * 0.92, 0.94, PSIGN.T + 0.02), PSIGN.GAP + PSIGN.W / 2, 0.5, 0, [1.12, 1.12, 1.12]); // 앞뒤 면 밝은 판면(테두리 효과)
  for (const y of [0.05, 0.95]) add(new THREE.BoxGeometry(PSIGN.GAP + 0.2, 0.04, 0.05), (PSIGN.GAP + 0.2) / 2, y, 0, [0.16, 0.16, 0.17]); // 철물
  const merged = mergeGeometries(parts, false);
  parts.forEach(g => g.dispose());
  return merged;
}

export function createProjectingSigns({ scene, heightAt, streamer, coll, isLowSpec }) {
  const maxCount = 1200;
  const geo = buildSignGeometry();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.InstancedMesh(geo, mat, maxCount);
  mesh.name = 'projecting-signs';
  mesh.count = 0;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // instanceColor 버퍼 미리 할당(maxCount)
  scene.add(mesh);

  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), color = new THREE.Color();
  const cache = new Map();
  let bx, bz, lastCommit, sinceRebuild = Infinity, radius = 0, disposed = false, placed = [], budget = 0, pending = false;
  const roadsOf = (tx, tz) => [...streamer.roadWaysAround(tx * CS + CS / 2, tz * CS + CS / 2, 1)];
  const collOf = (tx, tz) => coll.byChunk?.get(`${tx},${tz}`) || [];
  // 근거리 청크의 상가 띠 메시: root 아래 청크 그룹 중 mats.shop 메시(경계 구 중심 → 청크)
  function shopMeshes() {
    const m = new Map();
    for (const g of streamer.root.children) for (const c of g.children) if (c.isMesh && c.material === streamer.mats.shop && c.geometry.boundingSphere) {
      const s = c.geometry.boundingSphere.center; m.set(`${Math.floor(s.x / CS)},${Math.floor(s.z / CS)}`, c.geometry);
    }
    return m;
  }

  function chunkSigns(tx, tz, shops) {
    const sg = shops.get(`${tx},${tz}`);
    if (!sg) return null;
    const nb = [], bl = [];
    let sig = '';
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const r = roadsOf(tx + dx, tz + dz), c = collOf(tx + dx, tz + dz);
      nb.push(...r); for (const b of c) if (!b.bx && !b.tank) bl.push(b); sig += r.length + ':' + c.length + ',';
    }
    const k = `${tx},${tz}`, hit = cache.get(k);
    if (hit && hit.geo === sg && hit.sig === sig) return hit.signs;
    if (budget-- <= 0) { pending = true; return hit?.signs || null; }
    const signs = placeSigns({ faces: facesFromShop(sg), blds: bl, roads: nb });
    cache.set(k, { geo: sg, sig, signs });
    return signs;
  }

  function rebuild(x, z) {
    placed = []; budget = 1; pending = false;
    const shops = shopMeshes();
    const t0 = Math.floor((x - radius) / CS), t1 = Math.floor((x + radius) / CS), u0 = Math.floor((z - radius) / CS), u1 = Math.floor((z + radius) / CS);
    for (let tz = u0; tz <= u1; tz++) for (let tx = t0; tx <= t1; tx++)
      for (const s of chunkSigns(tx, tz, shops) || []) if (placed.length < maxCount && Math.hypot(s.x - x, s.z - z) < radius) placed.push(s);
    for (const k of cache.keys()) { const [tx, tz] = k.split(',').map(Number); if (tx < t0 - 2 || tx > t1 + 2 || tz < u0 - 2 || tz > u1 + 2) cache.delete(k); }
    placed.forEach((s, i) => {
      mesh.setMatrixAt(i, matrix.compose(pos.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), scl.set(1, s.h, 1)));
      mesh.setColorAt(i, color.setRGB(s.col[0], s.col[1], s.col[2]));
    });
    mesh.count = placed.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    bx = x; bz = z;
  }

  function update(dt, p) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? 180 : 260;
    const commit = streamer.committedCount;
    sinceRebuild += dt;
    if (pending || nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < 80) || (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit; sinceRebuild = 0; radius = nextRadius;
      rebuild(p.x, p.z);
    }
    mesh.visible = mesh.count > 0;
  }

  return {
    mesh, update,
    get signs() { return placed; },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose();
      placed = []; cache.clear();
    },
  };
}
