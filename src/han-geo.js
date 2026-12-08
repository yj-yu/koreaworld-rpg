// [SENTINEL-10] 한강 교량 지형 접합 프로파일 런타임 질의 (three 무의존 — 메인/워커/트래픽/노드 감사 공용)
// 데이터: public/data/han-river.json packed (scripts/build-han-bridges.mjs 생성, 상판 고도·경사는 추정치)
// [JS-DIET-2] 번들 상수 대신 부팅 시 setHanBridgePacked()로 주입 (main.js 매니페스트와 병렬 로드, 노드 테스트는 파일에서 주입)

export const HAN_RIVER_URL = 'data/han-river.json';
const STYLES = ['beam', 'arch', 'cable', 'truss', 'double'];
export let HAN_BRIDGE_PACKED = [];
export let HAN_BRIDGE_PROFILES = [];
let BR = [];
export let HAN_MASK_BBOX = [Infinity, Infinity, -Infinity, -Infinity];
const MASK_TOL = 80; // 수면 중복 도로 띠 마스킹 횡방향 여유 (m)

export function setHanBridgePacked(packed) {
  HAN_BRIDGE_PACKED = packed || [];
  HAN_BRIDGE_PROFILES = HAN_BRIDGE_PACKED.map(unpackProfile);
  BR = HAN_BRIDGE_PROFILES.map(maskBounds);
  HAN_MASK_BBOX = BR.reduce((a, b) => [Math.min(a[0], b.x0), Math.min(a[1], b.z0), Math.max(a[2], b.x1b), Math.max(a[3], b.z1b)], [Infinity, Infinity, -Infinity, -Infinity]);
}

function unpackProfile(a) {
  const [st, w, x1, z1, ux, uz, sw0, sw1] = a, decks = [];
  for (let i = 8, k = 0; i + 6 < a.length; i += 7, k++) {
    decks.push({ D: a[i], sA: a[i + 1], yA: a[i + 2], sa: a[i + 3], sb: a[i + 4], sB: a[i + 5], yB: a[i + 6], w: k ? Math.round(w * 8.2) / 10 : w, t: k ? 1.4 : 2.2 });
  }
  return { style: STYLES[st], w, x1, z1, ux, uz, sw0, sw1, decks };
}

// 상판 상면 고도 (선형 3구간: 시점램프 → 수평 상판 → 종점램프)
export function deckYAt(d, s) {
  if (s <= d.sa) return d.yA + (d.D - d.yA) * (s - d.sA) / Math.max(1e-6, d.sa - d.sA);
  if (s >= d.sb) return d.D + (d.yB - d.D) * (s - d.sb) / Math.max(1e-6, d.sB - d.sb);
  return d.D;
}

function maskBounds(b) {
  let s0 = Math.min(b.sw0, ...b.decks.map(d => d.sA)), s1 = Math.max(b.sw1, ...b.decks.map(d => d.sB));
  const hw = b.w * 0.5 + MASK_TOL, nx = -b.uz, nz = b.ux;
  const xs = [], zs = [];
  for (const s of [s0, s1]) for (const o of [-hw, hw]) { xs.push(b.x1 + b.ux * s + nx * o); zs.push(b.z1 + b.uz * s + nz * o); }
  return { ...b, nx, nz, x0: Math.min(...xs), x1b: Math.max(...xs), z0: Math.min(...zs), z1b: Math.max(...zs) };
}

export function bboxTouchesHanBridges(x0, z0, x1, z1) {
  for (const b of BR) if (!(x1 < b.x0 || x0 > b.x1b || z1 < b.z0 || z0 > b.z1b)) return true;
  return false;
}

// 교량 상판 위(반폭 + latTol 이내, 램프 포함 구간)이면 상판 상면 y, 아니면 null. 2층이면 상층 우선.
export function bridgeSurfaceAt(x, z, latTol = 1.5) {
  let best = null;
  for (const b of BR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz, lat = Math.abs(px * b.nx + pz * b.nz);
    for (const d of b.decks) {
      if (s < d.sA || s > d.sB || lat > d.w * 0.5 + latTol) continue;
      const y = deckYAt(d, s);
      if (best === null || y > best) best = y;
    }
  }
  return best;
}

// 27개 교량 수면 구간 회랑(본류 수면 위, 축 ± 반폭+80m) 내부 여부 → Overture/OSM 평면 교량 도로 띠 · AI 차량 경로 마스킹
export function inHanBridgeWaterCorridor(x, z, tol = MASK_TOL) {
  for (const b of BR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s < b.sw0 - 5 || s > b.sw1 + 5) continue;
    if (Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + tol) return true;
  }
  return false;
}

// 폴리라인 [[x,z],...]를 수면 회랑 구간에서 잘라 육상 run 배열로 분할 (최대 step m 재샘플링)
export function splitPolylineOutsideHanWater(pts, step = 8) {
  const runs = [];
  let run = [];
  const push = (x, z) => {
    if (inHanBridgeWaterCorridor(x, z)) { if (run.length > 1) runs.push(run); run = []; }
    else run.push([x, z]);
  };
  push(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= m; k++) push(ax + (bx - ax) * k / m, az + (bz - az) * k / m);
  }
  if (run.length > 1) runs.push(run);
  return runs;
}
