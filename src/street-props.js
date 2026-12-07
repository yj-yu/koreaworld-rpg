// [B7] 거리 소품 공용부 — 메인 스레드 절차 배치(워커 무수정)용 청크 캐시 · 격자 색인 · InstancedMesh 관리
// 쓰는 곳: src/street-poles.js(T59 전봇대·T59b 전선), src/projecting-signs.js(T63 돌출 간판). 새 소품(T64 외벽 실외기 등)도 이 API로.
//
// createStreetProps({ scene, streamer, coll, isLowSpec, name, geometry, material, maxCount, radius: [기본, 저사양], move, useShop, compute, write, onRebuild })
//   compute(ctx) → 청크 하나의 배치 결과 배열(또는 null). 청크마다 한 번만 부른다(캐시).
//     ctx = { tx, tz, own, roads, blds, bAt, shop }
//       own   : 이 청크의 roadSegs  · roads : 이웃 3×3 roadSegs(노면·교차로 판정용)
//       blds  : 이웃 3×3 collider 건물 항목(옥상 부속 bx·물탱크 tank 제외 — 지상 배치 결과 불변을 해시로 확인)
//       bAt(x, z) : blds 20m 격자 조회(경계 상자 ±0.4m로 넣음 → 0.4m 여유 판정도 한 칸 조회로 충분)
//       shop  : useShop일 때 이 청크 1층 상가 띠 메시 geometry(정점 A,B,C,D 4개씩 = 한 면), 없으면 null
//   write(item, i, mesh) : 인스턴스 i에 행렬·색·morph를 씀(재배치 때 반경 안 항목마다)
//   onRebuild(placed, x, z, radius) : 선택 — 인스턴스 외 부가 버퍼(예: 전선) 갱신
//   항목은 { x, z, … } (반경 판정에 x·z 사용)
// 대상 청크: useShop이면 상가 띠 메시가 있는 청크, 아니면 roadSegs가 있는 청크만 compute
// 무효화: 이웃 3×3마다 첫 roadSeg 객체·길 수·collider 배열 객체·지형 타일 로딩 여부, 이 청크 shop geometry 중 하나라도 바뀌면 그 청크만 다시 compute
//   (서명은 복사 없이 비교, 이웃 목록 복사·격자는 실제 재계산 청크만)
// 분산: 재배치 한 번에 새 청크 compute는 1개, 남으면 다음 프레임에 이어서(pending)
// 재배치 조건: 반경 변경 · move(m) 이상 이동 · 청크 커밋 수 변화 후 0.5초
// 반환: { mesh, update(dt, pos), items, cache, dispose(extra?) }
// 보조: pip(x, z, pts) · gridIndex(items, box) · hash(x, z) · key(i, j) · CELL(20) · CS(500)
import * as THREE from './three-ns.js';

export const CELL = 20, CS = 500;
export const key = (i, j) => i * 100003 + j;
export const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

export function pip(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// box(it) → [x0, z0, x1, z1]; 반환 (x, z) → 그 칸 항목 배열
export function gridIndex(items, box) {
  const g = new Map();
  for (const it of items) {
    const [x0, z0, x1, z1] = box(it);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); (g.get(k) || g.set(k, []).get(k)).push(it); }
  }
  return (x, z) => g.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
}

export function createStreetProps({ scene, streamer, coll, isLowSpec, name, geometry, material, maxCount, radius: [R_HI, R_LO], move, useShop = false, compute, write, onRebuild }) {
  const mesh = new THREE.InstancedMesh(geometry, material, maxCount);
  mesh.name = name;
  mesh.count = 0;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const cache = new Map();
  let bx, bz, lastCommit, sinceRebuild = Infinity, radius = 0, disposed = false, placed = [], budget = 0, pending = false;
  const roadsOf = (tx, tz) => [...streamer.roadWaysAround(tx * CS + CS / 2, tz * CS + CS / 2, 1)];
  const collOf = (tx, tz) => coll.byChunk?.get(`${tx},${tz}`) || [];
  // 근거리 청크 상가 띠 메시: root 아래 청크 그룹 중 mats.shop 메시(경계 구 중심 → 청크)
  function shopMeshes() {
    const m = new Map();
    for (const g of streamer.root.children) for (const c of g.children) if (c.isMesh && c.material === streamer.mats.shop && c.geometry.boundingSphere) {
      const s = c.geometry.boundingSphere.center; m.set(`${Math.floor(s.x / CS)},${Math.floor(s.z / CS)}`, c.geometry);
    }
    return m;
  }

  // [B7·리뷰 important 4] 서명: 이웃 3×3마다 (첫 roadSeg 객체, 길 수, collider 배열 객체, 지형 타일 로딩 여부) — 같은 개수로 교체돼도,
  //   지형이 미로딩→로딩으로 바뀌어도(후보가 인접 타일에 놓일 수 있음) 다시 compute. 서명은 복사 없이 순회만(리뷰 nit 2)
  function signature(tx, tz, shop) {
    const sig = [shop];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const cx = (tx + dx) * CS + CS / 2, cz = (tz + dz) * CS + CS / 2;
      let first = null, n = 0;
      for (const r of streamer.roadWaysAround(cx, cz, 1)) { if (!n) first = r; n++; }
      sig.push(first, n, coll.byChunk?.get(`${tx + dx},${tz + dz}`) || null, !!streamer.hasTerrainAt(cx, cz));
    }
    return sig;
  }
  const same = (a, b) => a && a.length === b.length && a.every((v, i) => v === b[i]);

  function chunkItems(tx, tz, shops) {
    const shop = shops?.get(`${tx},${tz}`) || null;
    if (useShop && !shop) return null; // 상가 띠 소품은 띠 있는 청크만
    const k = `${tx},${tz}`, hit = cache.get(k), sig = signature(tx, tz, shop);
    if (!useShop && !sig[1 + 4 * 4 + 1]) return null; // 길 소품은 이 청크 길이 있을 때만(서명 = shop + 칸당 4값, 중앙 칸 = 4번 칸의 길 수)
    if (same(hit?.sig, sig)) return hit.items;
    if (budget-- <= 0) { pending = true; return hit?.items || null; }
    // 실제 재계산하는 청크만 이웃 목록 복사·격자 구축(리뷰 nit 2)
    const own = roadsOf(tx, tz), roads = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      roads.push(...roadsOf(tx + dx, tz + dz)); for (const b of collOf(tx + dx, tz + dz)) if (!b.bx && !b.tank) blds.push(b);
    }
    const bAt = gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    const items = compute({ tx, tz, own, roads, blds, bAt, shop });
    cache.set(k, { sig, items });
    return items;
  }

  function rebuild(x, z) {
    placed = []; budget = 1; pending = false;
    const shops = useShop ? shopMeshes() : null;
    const t0 = Math.floor((x - radius) / CS), t1 = Math.floor((x + radius) / CS), u0 = Math.floor((z - radius) / CS), u1 = Math.floor((z + radius) / CS);
    for (let tz = u0; tz <= u1; tz++) for (let tx = t0; tx <= t1; tx++)
      for (const it of chunkItems(tx, tz, shops) || []) if (placed.length < maxCount && Math.hypot(it.x - x, it.z - z) < radius) placed.push(it);
    // 반경에서 멀어진 청크 캐시는 버림
    for (const k of cache.keys()) { const [tx, tz] = k.split(',').map(Number); if (tx < t0 - 2 || tx > t1 + 2 || tz < u0 - 2 || tz > u1 + 2) cache.delete(k); }
    placed.forEach((it, i) => write(it, i, mesh));
    mesh.count = placed.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true;
    mesh.computeBoundingSphere();
    onRebuild?.(placed, x, z, radius);
    bx = x; bz = z;
  }

  function update(dt, p) {
    if (disposed || !p) return;
    const nextRadius = isLowSpec() ? R_LO : R_HI;
    const commit = streamer.committedCount;
    sinceRebuild += dt;
    if (pending || nextRadius !== radius || !(Math.hypot(p.x - bx, p.z - bz) < move) || (commit !== lastCommit && sinceRebuild >= 0.5)) {
      lastCommit = commit; sinceRebuild = 0; radius = nextRadius;
      rebuild(p.x, p.z);
    }
    mesh.visible = mesh.count > 0;
  }

  return {
    mesh, update, cache,
    get items() { return placed; },
    dispose(extra) {
      if (disposed) return;
      disposed = true;
      scene.remove(mesh); mesh.dispose(); geometry.dispose(); material.dispose();
      extra?.();
      placed = []; cache.clear();
    },
  };
}
