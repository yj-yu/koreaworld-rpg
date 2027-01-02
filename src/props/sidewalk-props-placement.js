// 서울 보도 거리 소품 배치, three.js 비의존 순수 함수.
// 입력 도로는 렌더된 Near 청크(OSM ODbL) 폴리라인,폭과 chunk-worker 보도 리본(sidewalkRuns, c1 4m / c2 3m)이며,
// 소품은 그 보도 리본 안에만 선다. 교차로 = 보도 리본이 junction 컷으로 끊긴 끝점(way 끝점이 아닌 run 끝점).
// 치수,간격은 서울시 보도 시설물 일반 규격(볼라드 높이 0.8~1.0m,간격 1.5m, 보행자 방호울타리 2m 패널,
// 지상식 소화전, 가로수 보호판 1.2m 각, 가로수 8~10m 간격)을 참고한 예시값이며 개별 지점 실측이 아니다.
import { segD } from './streetlight-placement.js';
import { crownFit } from '../tree-walls.js';
import { spent } from '../spent.js';

// 보도 리본 상면 = chunk-worker ROAD_Y[c] + 0.12
export const SIDEWALK_LIFT = { 1: 0.44, 2: 0.42, 3: 0.40 };
export const SIDEWALK_W = { 1: 4, 2: 3, 3: 3 };
// 연석(차도 끝)에서 각 소품 중심까지 횡거리
export const BOLLARD_V = 0.45, FENCE_V = 0.32, HYDRANT_V = 0.62;
export const TREE_V = { 1: 1.2, 2: 1.2, 3: 1.15 };
// 가로수 수관 반경(차도,건물,가로등 폴과 겹치지 않도록 수관 투영 원으로 검사)
export const CANOPY_R = 1.05;
export const PANEL_LEN = 2, GRATE_HALF = 0.6;
// 볼라드: 횡단보도 진입부 3기(1.5m 간격), 방호울타리: 코너에서 6m 뒤부터, 소화전: 코너에서 5m
export const BOLLARD_S = [0.8, 2.3, 3.8];
export const FENCE_START = 6, HYDRANT_S = 5;
// 가로수: 9m 간격, 코너 소품 구간(첫 14m)은 비움
export const TREE_SPACING = 9, TREE_CLEAR = 14;
// 지하철역(출구) 반경 안이면 방호울타리 8패널,소화전 매 코너 / 밖이면 c1만 4패널,소화전 1/2
export const HUB_R = 180;
const ROAD_PAD = 0.12, CELL = 16, MAX_PANEL_DROP = 0.3;
const key = (i, j) => i * 100003 + j;
// 결정적 해시(지점 좌표 기반), 리빌드마다 같은 코너에 같은 소품
export const hash = (x, z) => {
  const s = Math.sin(Math.round(x * 2) * 12.9898 + Math.round(z * 2) * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

// Ordinary footways can share a pavement. Keep the width of an
// elevated walk and its stairs clear, even where they cross that
// pavement. The near road record already carries the fitted deck.
const raisedWalk = r => r.c === 7 && r.bridge && r.ys?.length > 1;

// 차도(c0~c5) 세그먼트 격자, c6 보행자도로,c7 footway 는 보도 시설과 공존 가능 (R05 공원 소품은 maxCls=7 로 산책로까지 포함)
export function carriagewayIndex(roads, cx, cz, reach, maxCls = 5) {
  const grid = new Map();
  for (const r of roads) {
    if (r.c > maxCls && !raisedWalk(r)) continue;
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

// run 폴리라인을 호장 s 로 샘플 → 위치,접선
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

// 반환: { bollards, fences, hydrants, trees }, 각 { x, z, y, yaw, c } (fence 는 패널 중심, 로컬 +X = 보도 진행 방향,
// 로컬 −Z = 차도 쪽). avoid = [{ x, z, r }] (가로등 폴,버스 쉘터,지하철 출구 등 기존 보도 시설), hubs = [{ x, z }].
export function placeSidewalkProps({
  roads, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], hubs = [], treeClear = [],
  max = { bollards: 1600, fences: 900, hydrants: 260, trees: 900 }, stats = null,
}) {
  const near = Array.from(roads).filter(r => r.c <= 7);
  const onCarriageway = carriagewayIndex(near, cx, cz, R + 60);
  const out = { bollards: [], fences: [], hydrants: [], trees: [] };
  const R2 = R * R;
  const isHub = (x, z) => hubs.some(h => (h.x - x) ** 2 + (h.z - z) ** 2 < HUB_R * HUB_R);
  const inTreeClear = (x, z) => treeClear.some(([lx, lz, lr]) => (x - lx) ** 2 + (z - lz) ** 2 < lr * lr);
  // 소품 간 최소 이격(같은 지점 이중 배치,교차 도로 코너 중복 방지)
  const taken = circleIndex(), fenceBodies = circleIndex(), avoided = circleIndex(avoid);
  const crowded = (x, z, r) => taken.hits(x, z, r) || fenceBodies.hits(x, z, r);
  const reject = why => { if (stats) stats[why] = (stats[why] || 0) + 1; return false; };
  // 발자국 샘플 [[x,z]...] 전부 보도 안,차도 밖,건물/수면/기존 시설 밖이어야 한다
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
  const CANOPY_RING = Array.from({ length: 16 }, (_, i) => [
    Math.cos(i * Math.PI / 8) * CANOPY_R, Math.sin(i * Math.PI / 8) * CANOPY_R,
  ]);
  const yawOf = (ux, uz) => Math.atan2(-uz, ux);
  const push = (list, cap, item, r) => {
    if (list.length >= cap) return false;
    list.push(item);
    if (r) taken.add(item.x, item.z, r);
    return true;
  };
  const tryTrees = (road, run, surface, side, cutStart, cutEnd, S) => {
    const { c, w } = road, lift = SIDEWALK_LIFT[c], sw = SIDEWALK_W[c];
    const hasSurf = surface && (!road.sidewalkSide || side === road.sidewalkSide);
    sampleSurface = hasSurf ? (x, z) => ribbonHeight(x, z, surface, side, road.sidewalkSide) :
      (x, z) => inSidewalk(x, z, road, run) ? heightAt(x, z) + lift : NaN;
    const P = (s, v) => {
      const p = S.at(s), nx = -p.tz * side, nz = p.tx * side, off = w / 2 + v;
      return { x: p.x + nx * off, z: p.z + nz * off, tx: p.tx, tz: p.tz, nx, nz };
    };
    const lo = cutStart ? TREE_CLEAR : 3, hi = S.len - (cutEnd ? TREE_CLEAR : 3);
    for (let s = lo + (side > 0 ? 0 : TREE_SPACING / 2); s <= hi; s += TREE_SPACING) {
      if (out.trees.length >= max.trees) break;
      for (const ds of [0, 1.5, -1.5]) {
        const p = P(s + ds, TREE_V[c]);
        if (crowded(p.x, p.z, CANOPY_R) || inTreeClear(p.x, p.z)) continue;
        if (!hasSurf) {
          const mid = P(s + ds, sw * 0.5), outer = P(s + ds, sw);
          if (onCarriageway(mid.x, mid.z, 0.35) || onCarriageway(outer.x, outer.z, 0.35)) continue;
        }
        const ys = footHeights(local(p, grateFoot), 0.25);
        if (!ys) continue;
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
        tryTrees(road, run, surface, side, cutStart, cutEnd, S);
      }
      // 양방향 단일 폴리라인 간선(예: 대학로)의 반대편(−sidewalkSide) 보도 가로수 복원
      if (road.sidewalkSide) tryTrees(road, run, null, -road.sidewalkSide, cutStart, cutEnd, S);
    }
  }
  // c=3 집산가로(예: 가로수길 등 3m 보도) 양측 가로수 보강
  for (const road of near) {
    if (road.c !== 3 || road.bridge || !road.pts || road.pts.length < 2) continue;
    const S = runSampler(road.pts);
    if (S.len < 16) continue;
    for (const side of [1, -1]) tryTrees(road, road.pts, null, side, true, true, S);
  }
  return out;
}

export const BV_SP = [0, 16, 18, 18], BV_OFF = [0, 1.35, 1.25, 1.15], BV_SW = [0, 4, 3, 3], BV_LIFT = [0, 0.24, 0.235, 0.23];
const ptSegD = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const polyEdgeD = (x, z, P) => {
  let b = 1e9;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length, d = ptSegD(x, z, P[i], P[i + 1], P[j], P[j + 1]);
    if (d < b) b = d;
  }
  return b;
};

// 서울 간선,집산 가로수(c1~c3 양측 보도) 배치, streamer 전역 GLB 수목 풀(gink/zelk) 공급용 순수 함수(Draw Call +0).
// 생성기 판: 일정 개수마다 멈춰(yield, 선분 128개, 건물 16개, 후보 4개) 호출하는 쪽이 여러 프레임에 나눠 돌릴 수 있다. 결과는 한 번에 돌린 것과 같다
// The table of road segments (S) is handed back the moment the run ends or is given up (return()), instead of waiting for the
// browser's clean up: over Gangnam 1.3 to 1.7 MB of such tables waited in a 20 s flight. own.S is the table in use.
export function* placeBoulevardTreesSteps(o) {
  const own = { S: null };
  try { return yield* boulevardSteps(o, own); } finally { spent(own.S); }
}
function* boulevardSteps({
  roads, blds, cx, cz, R, heightAt, coverAt, inTrafficLane,
  treeClear = [], landmarks = [], inLandmark = null, zones = [], pointInPoly = null,
  avoid = [], max = 700, realTrees = null,
}, own) {
  const R2 = R * R, reach = R + 60, rGrid = new Map(), bGrid = new Map(), tGrid = new Map(), out = [];
  // 반경 밖 캠퍼스 다각형과 랜드마크 제외 구역은 후보 점마다 검사할 필요가 없어 미리 거른다 (결과 같음, 비행 중 한 번에 20 ms 걸리던 호출을 줄인다)
  const near = (x0, z0, x1, z1) => x1 >= cx - R && x0 <= cx + R && z1 >= cz - R && z0 <= cz + R;
  zones = zones.filter(zp => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i + 1 < zp.length; i += 2) { const x = zp[i], z = zp[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return near(x0, z0, x1, z1); });
  // 나무 비움 원(전국 목록)도 반경에 닿는 것만(후보는 반경 R 안이라 결과 같음), 후보마다 구조 분해 없이 본다(할당 없음)
  treeClear = treeClear.filter(c => Math.abs(c[0] - cx) <= R + c[2] && Math.abs(c[1] - cz) <= R + c[2]);
  landmarks = landmarks.filter(l => !Number.isFinite(l?.x) || !Number.isFinite(l?.r) || near(l.x - l.r - (l.margin || 0) - 3, l.z - l.r - (l.margin || 0) - 3, l.x + l.r + (l.margin || 0) + 3, l.z + l.r + (l.margin || 0) + 3));
  const addG = (g, x0, z0, x1, z1, v) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const k = key(i, j), a = g.get(k);
        if (a) a.push(v); else g.set(k, [v]);
      }
  };
  let it = 0, S = own.S = new Float64Array(9 * 256), nS = 0;
  const sR = [];
  for (const r of roads) {
    if (!(++it & 31)) yield;
    if ((r.c > 5 && !raisedWalk(r)) || !r.pts || r.pts.length < 2) continue;
    const m = r.w * 0.5 + 11;
    for (let i = 1; i < r.pts.length; i++) {
      if (!(++it & 127)) yield;
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const x0 = Math.min(ax, bx) - m, x1 = Math.max(ax, bx) + m, z0 = Math.min(az, bz) - m, z1 = Math.max(az, bz) + m;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      // 선분은 객체 대신 숫자 표(S)의 번호로 격자에 넣는다: 여러 프레임에 걸쳐 살아 오래된 쓰레기가 되던 선분 객체를 없앤다 (결과 같음)
      if ((nS + 1) * 9 > S.length) { const T = new Float64Array(S.length * 2); T.set(S); spent(S); S = own.S = T; }
      const o = nS * 9;
      S[o] = ax; S[o + 1] = az; S[o + 2] = bx; S[o + 3] = bz; S[o + 4] = (bx - ax) / L; S[o + 5] = (bz - az) / L; S[o + 6] = r.w; S[o + 7] = r.c; S[o + 8] = r.bridge ? 1 : 0;
      sR.push(r);
      addG(rGrid, x0, z0, x1, z1, nS++);
    }
  }
  for (const b of blds) {
    if (!(++it & 15)) yield;
    if (!b.pts || b.pts.length < 6 || b.tank || b.ledge || b.bx !== undefined) continue;
    if (b.x1 < cx - reach || b.x0 > cx + reach || b.z1 < cz - reach || b.z0 > cz + reach) continue;
    addG(bGrid, b.x0 - 6, b.z0 - 6, b.x1 + 6, b.z1 + 6, b);
    // 현관 앞 보행 공간은 외벽에서 2m 넘게 뻗을 수 있다.
    // 위에서 거른 이번 배치용 목록에만 추가한다.
    if (b.porch) treeClear.push(b.porch);
  }
  const qOk = (qx, qz, self) => {
    const a2 = rGrid.get(key(Math.floor(qx / CELL), Math.floor(qz / CELL)));
    if (a2) for (let n = 0; n < a2.length; n++) { const k = a2[n], o = k * 9; if (sR[k] !== self && ptSegD(qx, qz, S[o], S[o + 1], S[o + 2], S[o + 3]) < S[o + 6] * 0.5 + 0.5) return false; }
    return true;
  };
  const rOk = (x, z, ux, uz, self, mx, mz, ox, oz) => {
    const a = rGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (a) for (let n = 0; n < a.length; n++) {
      const k = a[n], o = k * 9, d = ptSegD(x, z, S[o], S[o + 1], S[o + 2], S[o + 3]), hw = S[o + 6] * 0.5;
      if (S[o + 8] && d < hw + 3.5 || d < hw + 0.7) return false;
      if (sR[k] !== self && S[o + 7] <= 4 && Math.abs(ux * S[o + 4] + uz * S[o + 5]) < 0.85 && d < hw + 10.5) return false;
    }
    return qOk(mx, mz, self) && qOk(ox, oz, self);
  };
  const bOk = (x, z) => {
    const a = bGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!a) return true;
    for (const b of a) {
      if (x < b.x0 - 2 || x > b.x1 + 2 || z < b.z0 - 2 || z > b.z1 + 2) continue;
      if ((pointInPoly && pointInPoly(x, z, b.pts)) || polyEdgeD(x, z, b.pts) < 2.0) return false;
    }
    return true;
  };
  // Distance to the nearest wall, up to 6 m: the crown is pruned to fit (tree-walls.js).
  const wallD = (x, z) => {
    let d = 6;
    for (const b of bGrid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [])
      if (x > b.x0 - d && x < b.x1 + d && z > b.z0 - d && z < b.z1 + d) d = Math.min(d, polyEdgeD(x, z, b.pts));
    return d;
  };
  for (const r of roads) {
    if (r.bridge || r.c < 1 || r.c > 3 || !r.pts || r.pts.length < 2) continue;
    const sp = BV_SP[r.c], hw = r.w * 0.5, vOff = hw + BV_OFF[r.c], sw = BV_SW[r.c], lift = BV_LIFT[r.c];
    const kind = hash(r.pts[0][0], r.pts[0][1]) < 0.42 ? 0 : 1;
    let cum = 0, next = sp * 0.5;
    for (let i = 1; i < r.pts.length; i++) {
      // 멀리 있는 길의 점을 훑기만 하는 동안에도 쉰다 (후보 16개마다만 쉬면 한 번에 20 ms 넘게 돌았다)
      if (!(++it & 127)) yield;
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (; next <= cum + L; next += sp) {
        const t = (next - cum) / L, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
        if ((px - cx) ** 2 + (pz - cz) ** 2 > (R + 24) ** 2) continue;
        if (!(++it & 3)) yield;
        for (const side of [1, -1]) {
          if (out.length >= max) return out;
          const nx = -uz * side, nz = ux * side, x = px + nx * vOff, z = pz + nz * vOff;
          if ((x - cx) ** 2 + (z - cz) ** 2 > R2) continue;
          const cv = coverAt(x, z);
          if (cv === 1 || cv === 3) continue;
          if (!rOk(x, z, ux, uz, r, px + nx * (hw + sw * 0.5), pz + nz * (hw + sw * 0.5), px + nx * (hw + sw), pz + nz * (hw + sw))) continue;
          if (!bOk(x, z)) continue;
          if (treeClear.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
          if (inLandmark && landmarks.some(l => inLandmark(l, x, z, 2))) continue;
          if (pointInPoly && zones.some(zp => pointInPoly(x, z, zp))) continue;
          if (avoid.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 33.64)) continue;
          const slp = Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) * 0.5;
          if (slp > 0.048) continue;
          const gi = Math.floor(x / 12), gj = Math.floor(z / 12);
          let dup = false;
          for (let di = -1; di <= 1 && !dup; di++) for (let dj = -1; dj <= 1 && !dup; dj++)
            if (tGrid.get(key(gi + di, gj + dj))?.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 100)) dup = true;
          if (dup) continue;
          // 서울시 가로수 위치정보 2026 격자: 실제 가로수가 없는 칸은 비우고, 있으면 수종군(은행 0, 활엽 1, 침엽 2, 양버즘 3, 벚 4)을 따른다. e = 수종까지 추정
          const rc = realTrees ? realTrees.at(x, z) : -1;
          if (!rc) continue;
          // A fitted bus lane can extend beyond the mapped road width.
          // Test only surviving candidates, before reserving their spacing.
          const y = heightAt(x, z) + lift;
          if (inTrafficLane?.(x, z, y, r.o && side < 0)) continue;
          const rnd = hash(x, z);
          const it = { x, y, z, yaw: Math.atan2(-uz, ux), c: r.c, k: rc < 0 ? kind : rc - 1, h: (rc === 3 ? 7.5 : rc === 4 ? 10.5 : rc === 5 ? 5.8 : 8.8) + rnd * 2.2, rot: rnd * 6.283, ...(rc < 0 && { e: 1 }) };
          const w = crownFit(wallD(x, z), .47 * it.h);
          if (w < 1) it.w = w;
          out.push(it);
          const tk = key(gi, gj), ta = tGrid.get(tk);
          if (ta) ta.push(it); else tGrid.set(tk, [it]);
        }
      }
      cum += L;
    }
  }
  return out;
}
export function placeBoulevardTrees(o) {
  const g = placeBoulevardTreesSteps(o); let r;
  while (!(r = g.next()).done);
  return r.value;
}
placeBoulevardTrees.steps = placeBoulevardTreesSteps;
