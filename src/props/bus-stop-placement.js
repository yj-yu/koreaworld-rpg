// R03 버스정류장 쉘터 배치 — three.js 비의존 순수 함수.
// 정류장 앵커는 src/traffic/index.js buildRoadGraph() 의 busStops(53개, 간선 edge.stopS) 를 그대로 쓰고,
// 렌더된 Near 청크 도로(OSM ODbL) 보도 리본(chunk-worker sidewalkRuns, c1 4m / c2 3m) 안에만 쉘터를 세운다.
// 쉘터 치수(7.6×1.6m)는 서울형 표준 쉘터를 참고한 예시값이며 개별 정류소 실측이 아니다.
import { segD } from './streetlight-placement.js';

export const SHELTER_LEN = 7.6, SHELTER_DEPTH = 1.6;
// 연석(차도 끝)에서 쉘터 앞면까지 승하차 여유
export const CURB_GAP = 0.55;
// 정류소 표지·BIS 폴: 쉘터 하류 끝(버스 앞문 쪽) 바깥, 연석 쪽
export const SIGN_DX = SHELTER_LEN / 2 + 0.85, SIGN_DV = 0.35;
// Includes the rotated canopy, fascia and name panel overhangs.
const CANOPY_HALF_LEN = SHELTER_LEN / 2 + 0.15;
const CANOPY_FRONT = -SHELTER_DEPTH / 2 - 0.35;
const CANOPY_BACK = SHELTER_DEPTH / 2 + 0.08;
const SIGN_HALF_LEN = 0.31, SIGN_HALF_DEPTH = 0.065;
const SIGN_V = -SHELTER_DEPTH / 2 + SIGN_DV;
const FOOTPRINT = [];
for (let i = 0; i <= 16; i++) {
  const u = CANOPY_HALF_LEN * (i / 8 - 1);
  for (let j = 0; j <= 4; j++) FOOTPRINT.push([u, CANOPY_FRONT + (CANOPY_BACK - CANOPY_FRONT) * j / 4]);
}
for (const u of [SIGN_DX - SIGN_HALF_LEN, SIGN_DX, SIGN_DX + SIGN_HALF_LEN]) {
  for (const v of [SIGN_V - SIGN_HALF_DEPTH, SIGN_V, SIGN_V + SIGN_HALF_DEPTH]) FOOTPRINT.push([u, v]);
}
// 앵커에서 보도 컷(교차로)·장애물을 피해 도로 방향으로 미끄러뜨리는 후보 오프셋(m)
// 차양 전체가 들어가는 보도 구간을 찾도록 1.5m 간격으로 최대 ±54m까지 탐색
export const SLIDE = [0, ...Array.from({ length: 36 }, (_, i) => [-(i + 1) * 1.5, (i + 1) * 1.5]).flat()];
// 보도 리본 상면 = chunk-worker ROAD_Y[c] + 0.13
export const SIDEWALK_LIFT = { 1: 0.24, 2: 0.235 };
const SIDEWALK_W = { 1: 4, 2: 3 };
const ROAD_PAD = 0.2, AVOID_R = 0.8, MAX_DROP = 0.35, MIN_GAP = 12, CELL = 16;
const key = (i, j) => i * 100003 + j;

// 간선 edge 의 호장 s 위치·진행 방향
function sampleEdge(e, s) {
  const P = e.pts, C = e.cumLen;
  let i = 1;
  while (i < C.length - 1 && C[i] < s) i++;
  const ax = P[(i - 1) * 2], az = P[(i - 1) * 2 + 1], bx = P[i * 2], bz = P[i * 2 + 1];
  const L = Math.max(1e-6, C[i] - C[i - 1]), t = Math.max(0, Math.min(1, (s - C[i - 1]) / L));
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L };
}

// buildRoadGraph() 결과 → [{ name, x, z, tx, tz }] (차로 중심선 위 정차 지점 + 버스 진행 방향)
export function stopAnchors(graph) {
  const out = [];
  for (const st of graph?.busStops || []) {
    const e = graph.edges[st.edgeId];
    if (!e || !(e.stopS > 0)) continue;
    out.push({ name: st.name, ...sampleEdge(e, e.stopS) });
  }
  return out;
}

// 반환: { name, x, z, y, yaw, c, sx, sz } — 로컬 +X = 버스 진행 방향, 로컬 −Z = 차도(승차면) 쪽
// 우측통행: 차로 오프셋(traffic laneOff)과 같은 우측 법선 n = (−tz, tx) 쪽 보도를 우선한다.
// 교통 그래프는 일방통행 복선(중앙분리 2가닥) 간선도 양방향으로 만들므로, 우측이 반대 차로(중앙)로 막히면
// 바깥 연석(−n) 쪽 보도를 쓰고 진행 방향도 뒤집어 승차면이 항상 차도를 향하게 한다.
export function placeBusStops({ anchors, roads, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], stats = null }) {
  const localAnchors = anchors.filter(a => (a.x - cx) ** 2 + (a.z - cz) ** 2 <= R * R);
  if (!localAnchors.length) return [];
  const grid = new Map(), reach = R + 60;
  const near = Array.from(roads).filter(r => r.c <= 7);
  // 차도 = c0~c5(간선~service). c6 보행자도로·c7 footway(=sidewalk 포함)는 보도 위 시설과 공존 가능
  for (const r of near) {
    if (r.c > 5) continue;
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
  const onCarriageway = (x, z) => (grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [])
    .some(s => segD(x, z, s)[0] < s.w / 2 + ROAD_PAD);

  // 보도 리본 위인지: 평행 간선 sidewalkRuns 세그먼트에 수선의 발이 내부(클램프 없음)로 떨어지고 횡거리가 보도 폭 안
  // (교차로 컷 너머 같은 축의 다음 way 보도로 미끄러질 수 있도록 앵커 주변 평행 간선 전체를 허용)
  const inSidewalk = (x, z, cands) => cands.some(road => {
    const lo = road.w / 2 + 0.15, hi = road.w / 2 + SIDEWALK_W[road.c] - 0.1;
    for (const run of road.sidewalkRuns) {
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
  });

  const placed = [];
  const arterials = near.filter(r => (r.c === 1 || r.c === 2) && !r.bridge && r.sidewalkRuns?.length);
  for (const a of localAnchors) {
    // 1) 앵커와 평행한 렌더 간선(c1/c2) 매칭
    let road = null, best = Infinity, fx = 0, fz = 0, ux = 0, uz = 0;
    for (const r of arterials) {
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
        const [d, L2, dx, dz] = segD(a.x, a.z, { ax, az, bx, bz });
        if (L2 < 1 || d > Math.max(6, r.w * 0.4) || d >= best) continue;
        const L = Math.sqrt(L2), dot = (dx * a.tx + dz * a.tz) / L;
        if (Math.abs(dot) < 0.85) continue;
        const t = Math.max(0, Math.min(1, ((a.x - ax) * dx + (a.z - az) * dz) / L2));
        best = d; road = r; fx = ax + dx * t; fz = az + dz * t;
        ux = dx / L * Math.sign(dot); uz = dz / L * Math.sign(dot);
      }
    }
    if (!road) continue;
    const cands = arterials.filter(r => r.pts.some((b, i) => {
      if (!i) return false;
      const [ax, az] = r.pts[i - 1], [d, L2, dx, dz] = segD(a.x, a.z, { ax, az, bx: b[0], bz: b[1] });
      return L2 >= 1 && d < 48 && Math.abs(dx * a.tx + dz * a.tz) / Math.sqrt(L2) > 0.85;
    }));
    const off = road.w / 2 + CURB_GAP + SHELTER_DEPTH / 2;
    const tx0 = ux, tz0 = uz;
    let done = false;
    // 2) 우측 → 바깥 연석 순으로, 앵커 → 상·하류 미끄럼 후보 중 보도 안에 완전히 들어가는 첫 위치
    for (const side of [1, -1]) for (const ds of SLIDE) {
      if (done) break;
      ux = tx0 * side; uz = tz0 * side;
      const nx = -uz, nz = ux;
      const qx = fx + ux * ds, qz = fz + uz * ds;
      const x = qx + nx * off, z = qz + nz * off;
      let why;
      for (const [u, v] of FOOTPRINT) {
        const sx = x + ux * u + nx * v, sz = z + uz * u + nz * v;
        why = !inSidewalk(sx, sz, cands) ? 'sidewalk' : onCarriageway(sx, sz) ? 'road' :
          coverAt(sx, sz) === 3 ? 'water' : isBlocked(sx, sz) ? 'blocked' : '';
        if (why) break;
      }
      if (why) { if (stats) stats[why] = (stats[why] || 0) + 1; continue; }
      // 가로등 폴 등 기존 보도 시설과 0.8m 이격
      const hit = avoid.some(p => {
        const px = p.x - x, pz = p.z - z, u = px * ux + pz * uz, v = px * nx + pz * nz;
        return (Math.abs(u) < CANOPY_HALF_LEN + AVOID_R &&
          v > CANOPY_FRONT - AVOID_R && v < CANOPY_BACK + AVOID_R) ||
          (Math.abs(u - SIGN_DX) < SIGN_HALF_LEN + AVOID_R &&
          Math.abs(v - SIGN_V) < SIGN_HALF_DEPTH + AVOID_R);
      });
      if (hit || placed.some(p => Math.hypot(p.x - x, p.z - z) < MIN_GAP)) continue;
      // Include the entire canopy footprint and the actual sign base in the grade check.
      const sx = x + ux * SIGN_DX + nx * SIGN_V, sz = z + uz * SIGN_DX + nz * SIGN_V;
      let lo = Infinity, hi = -Infinity;
      for (const [u, v] of FOOTPRINT) {
        const y = heightAt(x + ux * u + nx * v, z + uz * u + nz * v);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      if (!Number.isFinite(lo) || hi - lo > MAX_DROP) continue;
      placed.push({
        name: a.name, c: road.c, x, z, sx, sz,
        y: lo + SIDEWALK_LIFT[road.c],
        // three.js rotateY(yaw): 로컬 +X → (cos, −sin) = 진행 방향, 로컬 +Z → (sin, cos) = n(건물 쪽)
        yaw: Math.atan2(-uz, ux),
        flipped: side < 0,
      });
      done = true;
    }
  }
  return placed;
}
