// R04 서울 보도 거리 소품 배치 — three.js 비의존 순수 함수.
// 입력 도로는 렌더된 Near 청크(OSM ODbL) 폴리라인·폭과 chunk-worker 보도 리본(sidewalkRuns, c1 4m / c2 3m)이며,
// 소품은 그 보도 리본 안에만 선다. 교차로 = 보도 리본이 junction 컷으로 끊긴 끝점(way 끝점이 아닌 run 끝점).
// 치수·간격은 서울시 보도 시설물 일반 규격(볼라드 높이 0.8~1.0m·간격 1.5m, 보행자 방호울타리 2m 패널,
// 지상식 소화전, 가로수 보호판 1.2m 각, 가로수 8~10m 간격)을 참고한 예시값이며 개별 지점 실측이 아니다.
import { segD } from './streetlight-placement.js';

// 보도 리본 상면 = chunk-worker ROAD_Y[c] + 0.12
export const SIDEWALK_LIFT = { 1: 0.44, 2: 0.42 };
export const SIDEWALK_W = { 1: 4, 2: 3 };
// 연석(차도 끝)에서 각 소품 중심까지 횡거리
export const BOLLARD_V = 0.45, FENCE_V = 0.32, HYDRANT_V = 0.62;
export const TREE_V = { 1: 1.2, 2: 1.2 };
// 가로수 수관 반경(차도·건물·가로등 폴과 겹치지 않도록 수관 투영 원으로 검사)
export const CANOPY_R = 1.05;
export const PANEL_LEN = 2, GRATE_HALF = 0.6;
// 볼라드: 횡단보도 진입부 3기(1.5m 간격) · 방호울타리: 코너에서 6m 뒤부터 · 소화전: 코너에서 5m
export const BOLLARD_S = [0.8, 2.3, 3.8];
export const FENCE_START = 6, HYDRANT_S = 5;
// 가로수: 9m 간격, 코너 소품 구간(첫 14m)은 비움
export const TREE_SPACING = 9, TREE_CLEAR = 14;
// 지하철역(출구) 반경 안이면 방호울타리 8패널·소화전 매 코너 / 밖이면 c1만 4패널·소화전 1/2
export const HUB_R = 180;
const ROAD_PAD = 0.12, CELL = 16, MAX_PANEL_DROP = 0.3;
const CANOPY_RING = Array.from({ length: 16 }, (_, i) => [
  Math.cos(i * Math.PI / 8) * CANOPY_R, Math.sin(i * Math.PI / 8) * CANOPY_R,
]);
const key = (i, j) => i * 100003 + j;
// 결정적 해시(지점 좌표 기반) — 리빌드마다 같은 코너에 같은 소품
export const hash = (x, z) => {
  const s = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(z * 2) * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// 차도(c0~c5) 세그먼트 격자 — c6 보행자도로·c7 footway 는 보도 시설과 공존 가능 (R05 공원 소품은 maxCls=7 로 산책로까지 포함)
export function carriagewayIndex(roads, cx, cz, reach, maxCls = 5) {
  const grid = new Map();
  for (const r of roads) {
    if (r.c > maxCls) continue;
    const m = r.w / 2 + 1;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
      const x0 = Math.min(ax, bx) - m, x1 = Math.max(ax, bx) + m, z0 = Math.min(az, bz) - m, z1 = Math.max(az, bz) + m;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const s = { w: r.w, ax, az, bx, bz };
      for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++) {
        for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++) {
          const b = grid.get(key(gi, gj));
          if (b) b.push(s); else grid.set(key(gi, gj), [s]);
        }
      }
    }
  }
  return (x, z, pad = ROAD_PAD) => (grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [])
    .some(s => segD(x, z, s)[0] < s.w / 2 + pad);
}

// 보도 리본 위인지: 해당 도로 sidewalkRuns 세그먼트에 수선의 발이 내부로 떨어지고 횡거리가 보도 폭 안
export function inSidewalk(x, z, road, run) {
  const lo = road.w / 2 + 0.1, hi = road.w / 2 + SIDEWALK_W[road.c] - 0.1;
  {
    for (let i = 1; i < run.length; i++) {
      const [ax, az] = run[i - 1], [bx, bz] = run[i];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const t = ((x - ax) * dx + (z - az) * dz) / L2;
      if (t < 0 || t > 1) continue;
      const d = Math.abs((x - ax) * dz - (z - az) * dx) / Math.sqrt(L2);
      if (d >= lo && d <= hi) return true;
    }
  }
  return false;
}

function triangleHeight(x, z, p, a, b, c) {
  const ux = p[b] - p[a], uz = p[b + 2] - p[a + 2];
  const vx = p[c] - p[a], vz = p[c + 2] - p[a + 2];
  const det = ux * vz - uz * vx;
  if (Math.abs(det) < 1e-8) return NaN;
  const dx = x - p[a], dz = z - p[a + 2];
  const u = (dx * vz - dz * vx) / det, v = (ux * dz - uz * dx) / det;
  if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return NaN;
  return p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]);
}

export function ribbonHeight(x, z, p, side, singleSide) {
  const half = singleSide ? p.length : p.length / 2, start = side === 1 || singleSide ? 0 : half;
  let top = -Infinity;
  for (let i = start; i < start + half - 6; i += 6) {
    const a = triangleHeight(x, z, p, i, i + 3, i + 6);
    const b = triangleHeight(x, z, p, i + 3, i + 9, i + 6);
    if (a > top) top = a;
    if (b > top) top = b;
  }
  return top;
}

export function circleIndex(items = []) {
  const buckets = new Map();
  let maxRadius = 0;
  const add = (x, z, r) => {
    const k = key(Math.floor(x / CELL), Math.floor(z / CELL));
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push({ x, z, r });
    maxRadius = Math.max(maxRadius, r);
  };
  for (const { x, z, r } of items) add(x, z, r);
  const hits = (x, z, r) => {
    const reach = r + maxRadius;
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
        if (buckets.get(key(i, j))?.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r) ** 2)) return true;
      }
    }
    return false;
  };
  return { add, hits };
}

// run 폴리라인을 호장 s 로 샘플 → 위치·접선
export function runSampler(run) {
  const cum = [0];
  for (let i = 1; i < run.length; i++) cum.push(cum[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
  const len = cum.at(-1);
  return {
    len,
    at(s) {
      s = Math.max(0, Math.min(len, s));
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const [ax, az] = run[i - 1], [bx, bz] = run[i];
      const L = Math.max(1e-6, cum[i] - cum[i - 1]), t = (s - cum[i - 1]) / L;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L };
    },
  };
}

// 반환: { bollards, fences, hydrants, trees } — 각 { x, z, y, yaw, c } (fence 는 패널 중심, 로컬 +X = 보도 진행 방향,
// 로컬 −Z = 차도 쪽). avoid = [{ x, z, r }] (가로등 폴·버스 쉘터·지하철 출구 등 기존 보도 시설), hubs = [{ x, z }].
export function placeSidewalkProps({
  roads, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], hubs = [],
  max = { bollards: 1600, fences: 900, hydrants: 260, trees: 900 }, stats = null,
}) {
  const near = Array.from(roads).filter(r => r.c <= 7);
  const onCarriageway = carriagewayIndex(near, cx, cz, R + 60);
  const out = { bollards: [], fences: [], hydrants: [], trees: [] };
  const R2 = R * R;
  const isHub = (x, z) => hubs.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < HUB_R * HUB_R);
  // 소품 간 최소 이격(같은 지점 이중 배치·교차 도로 코너 중복 방지)
  const taken = circleIndex(), fenceBodies = circleIndex(), avoided = circleIndex(avoid);
  const crowded = (x, z, r) => taken.hits(x, z, r) || fenceBodies.hits(x, z, r);
  const reject = why => { if (stats) stats[why] = (stats[why] || 0) + 1; return false; };
  // 발자국 샘플 [[x,z]...] 전부 보도 안·차도 밖·건물/수면/기존 시설 밖이어야 한다
  let sampleSurface;
  const footHeights = (pts, r) => {
    const heights = [];
    for (const [x, z] of pts) {
      if ((x - cx) ** 2 + (z - cz) ** 2 > R2) return reject('range');
      if (onCarriageway(x, z)) return reject('road');
      const y = sampleSurface(x, z);
      if (!Number.isFinite(y)) return reject('sidewalk');
      if (coverAt(x, z) === 3) return reject('water');
      if (isBlocked(x, z)) return reject('blocked');
      if (avoided.hits(x, z, r)) return reject('avoid');
      heights.push(y);
    }
    return heights;
  };
  const local = (p, foot) => foot.map(([u, v]) => [p.x + p.tx * u + p.nx * v, p.z + p.tz * u + p.nz * v]);
  const bollardFoot = [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]];
  const hydrantFoot = [[0, 0], [0.27, 0], [-0.27, 0], [0, -0.27], [0, 0.22]];
  const grateFoot = [0, -GRATE_HALF - 0.03, GRATE_HALF + 0.03].flatMap(u =>
    [0, -GRATE_HALF - 0.03, GRATE_HALF + 0.03].map(v => [u, v]));
  const yawOf = (ux, uz) => Math.atan2(-uz, ux);
  const push = (list, cap, item, r) => {
    if (list.length >= cap) return false;
    list.push(item);
    if (r) taken.add(item.x, item.z, r);
    return true;
  };

  const arterials = near.filter(r => (r.c === 1 || r.c === 2) && !r.bridge && r.sidewalkRuns?.length);
  for (const road of arterials) {
    const { c, w } = road;
    const first = road.pts[0], last = road.pts.at(-1);
    const lift = SIDEWALK_LIFT[c];
    for (let index = 0; index < road.sidewalkRuns.length; index++) {
      const run = road.sidewalkRuns[index], surface = road.sidewalkSurfaces?.[index];
      const S = runSampler(run);
      if (S.len < 4) continue;
      const [sx, sz] = run[0], [ex, ez] = run.at(-1);
      // junction 컷으로 잘린 끝만 교차로 코너(way 자체 끝 = 청크/데이터 경계는 제외)
      const cutStart = Math.hypot(sx - first[0], sz - first[1]) > 1;
      const cutEnd = Math.hypot(ex - last[0], ez - last[1]) > 1;
      for (const side of road.sidewalkSide ? [road.sidewalkSide] : [1, -1]) {
        sampleSurface = surface ? (x, z) => ribbonHeight(x, z, surface, side, road.sidewalkSide) :
          (x, z) => inSidewalk(x, z, road, run) ? heightAt(x, z) + lift : NaN;
        // n = 차도 중심 → 보도 바깥(건물 쪽) 법선
        const P = (s, v) => {
          const p = S.at(s);
          const nx = -p.tz * side, nz = p.tx * side, off = w / 2 + v;
          return { x: p.x + nx * off, z: p.z + nz * off, tx: p.tx, tz: p.tz, nx, nz };
        };
        // ── 교차로 코너: 볼라드 3기 + 소화전 + 방호울타리 ──
        for (const [isCut, s0, dir] of [[cutStart, 0, 1], [cutEnd, S.len, -1]]) {
          if (!isCut) continue;
          const cornerPt = P(s0, 1);
          if ((cornerPt.x - cx) ** 2 + (cornerPt.z - cz) ** 2 > R2) continue;
          const hub = isHub(cornerPt.x, cornerPt.z);
          for (const ds of BOLLARD_S) {
            if (ds > S.len / 2) break;
            const p = P(s0 + dir * ds, BOLLARD_V);
            if (crowded(p.x, p.z, 0.35)) continue;
            const ys = footHeights(local(p, bollardFoot), 0.05);
            if (!ys || Math.max(...ys) - Math.min(...ys) > 0.04) continue;
            push(out.bollards, max.bollards, { x: p.x, z: p.z, y: ys[0], yaw: yawOf(p.tx, p.tz), c }, 0.35);
          }
          if (HYDRANT_S < S.len / 2 && (hub || hash(cornerPt.x, cornerPt.z) < 0.5)) {
            const p = P(s0 + dir * HYDRANT_S, HYDRANT_V);
            // 토출구가 차도(소방차) 쪽을 향함: 로컬 −Z = 차도
            const ys = !crowded(p.x, p.z, 0.5) && footHeights(local(p, hydrantFoot), 0.05);
            if (ys && Math.max(...ys) - Math.min(...ys) <= 0.04) {
              push(out.hydrants, max.hydrants, { x: p.x, z: p.z, y: ys[0], yaw: yawOf(p.tx * side, p.tz * side), c }, 0.5);
            }
          }
          const panels = hub ? 8 : c === 1 ? 4 : 0;
          for (let k = 0; k < panels; k++) {
            const s = s0 + dir * (FENCE_START + PANEL_LEN * (k + 0.5));
            if (s - PANEL_LEN / 2 < 0 || s + PANEL_LEN / 2 > S.len || Math.abs(s - s0) > S.len / 2) break;
            const a = P(s - PANEL_LEN / 2, FENCE_V), b = P(s + PANEL_LEN / 2, FENCE_V);
            // 패널 경계가 굽은 run 에서 벌어지지 않도록 직선 패널 = 양 끝점 연결
            const L = Math.hypot(b.x - a.x, b.z - a.z);
            if (L < PANEL_LEN * 0.9 || L > PANEL_LEN * 1.1) break;
            const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
            const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
            const samples = [], interior = [];
            for (let i = 0; i <= 8; i++) for (const v of [-0.05, 0.05]) {
              const point = [a.x + ux * L * i / 8 - uz * v, a.z + uz * L * i / 8 + ux * v];
              samples.push(point);
              if (i > 0 && i < 8) interior.push(point);
            }
            const ys = footHeights(samples, 0.06);
            if (!ys) break;
            if (samples.some(([x, z]) => taken.hits(x, z, 0.06)) ||
                interior.some(([x, z]) => fenceBodies.hits(x, z, 0.14))) continue;
            const top = Math.max(...ys);
            if (top - Math.min(...ys) > MAX_PANEL_DROP - 0.05) { reject('grade'); break; }
            if (!push(out.fences, max.fences, { x: mx, z: mz, y: top, yaw: yawOf(ux * side, uz * side), c, len: L }, 0)) break;
            for (const [x, z] of interior) fenceBodies.add(x, z, 0.06);
          }
        }
        // ── 가로수 + 보호판: 9m 간격, 코너 구간 제외 ──
        const lo = cutStart ? TREE_CLEAR : 3, hi = S.len - (cutEnd ? TREE_CLEAR : 3);
        for (let s = lo + ((side > 0 ? 0 : TREE_SPACING / 2)); s <= hi; s += TREE_SPACING) {
          if (out.trees.length >= max.trees) break;
          // 가로등 폴·버스 쉘터에 걸리면 ±1.5m 미끄럼
          for (const ds of [0, 1.5, -1.5]) {
            const p = P(s + ds, TREE_V[c]);
            if (crowded(p.x, p.z, CANOPY_R)) continue;
            const ys = footHeights(local(p, grateFoot), 0.25);
            if (!ys) continue;
            // 수관 투영: 차도·건물 밖, 가로등 폴·쉘터와 수관 반경만큼 이격
            const ring = local(p, CANOPY_RING);
            if (ring.some(([x, z]) => onCarriageway(x, z, 0.05) || isBlocked(x, z)) ||
                avoided.hits(p.x, p.z, CANOPY_R + 0.2)) { reject('canopy'); continue; }
            if (Math.max(...ys) - Math.min(...ys) > 0.04) { reject('grade'); continue; }
            push(out.trees, max.trees, {
              x: p.x, z: p.z, y: ys[0], yaw: yawOf(p.tx, p.tz), c,
              h: 7 + hash(p.x, p.z) * 3,
            }, CANOPY_R);
            break;
          }
        }
      }
    }
  }
  return out;
}
