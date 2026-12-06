// Pure (three.js-free) sidewalk streetlight placement.
// 입력 도로는 렌더된 Near 청크(OSM ODbL 기반)의 폴리라인·폭이며, 기구 치수·간격은 예시값(실측 아님)입니다.
export const POLE_H = 10, ARM = 2.2, HEAD_HALF_WIDTH = 0.33;
export const CURB = 0.9, PAD = 0.5, CROSS = 3.5, GAP = 12, CELL = 16;
// c=1 간선(양측 보도) 32m, c=2 보조간선(지그재그 편측) 36m
export const SPACING = [0, 32, 36];
const key = (i, j) => i * 100003 + j;

// 점-세그먼트 거리 → [거리, 세그먼트 길이², dx, dz]
export function segD(x, z, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2)) : 0;
  return [Math.hypot(x - s.ax - t * dx, z - s.az - t * dz), L2, dx, dz];
}

function hasSidewalkAt(px, pz, runs) {
  return runs.some(run => {
    const [sx, sz] = run[0], [ex, ez] = run.at(-1);
    // Keep the full base clear of the ends of a truncated sidewalk.
    if (Math.hypot(px - sx, pz - sz) < PAD || Math.hypot(px - ex, pz - ez) < PAD) return false;
    for (let i = 1; i < run.length; i++) {
      const [ax, az] = run[i - 1], [bx, bz] = run[i];
      if (segD(px, pz, { ax, az, bx, bz })[0] < 1e-4) return true;
    }
    return false;
  });
}

function fixtureBlocked(x, z, rx, rz, isBlocked) {
  const reach = ARM + HEAD_HALF_WIDTH;
  // Sample the entire arm with overlapping 0.45 m probes, including housing.
  const steps = Math.ceil(reach / 0.5);
  for (let i = 0; i <= steps; i++) {
    const d = reach * i / steps;
    if (isBlocked(x + rx * d, z + rz * d)) return true;
  }
  return false;
}

// 반환 램프: { x, z, y, yaw, c, hx, hz } — 로컬 +X(헤드 방향) = (cos yaw, −sin yaw) = 차도 쪽, (hx,hz) = 등기구 바로 아래 지점
export function placeStreetlights({ roads, cx, cz, R, maxCount, heightAt, coverAt, isBlocked, requireSidewalk = false }) {
  const grid = new Map(), lamps = [];
  const reach = R + 60;
  for (const { c, w, pts } of roads) {
    if (c > 5) continue;
    const margin = w / 2 + CROSS;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const x0 = Math.min(ax, bx) - margin, z0 = Math.min(az, bz) - margin;
      const x1 = Math.max(ax, bx) + margin, z1 = Math.max(az, bz) + margin;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const segment = { w, ax, az, bx, bz };
      for (let gi = Math.floor(x0 / CELL); gi <= Math.floor(x1 / CELL); gi++) {
        for (let gj = Math.floor(z0 / CELL); gj <= Math.floor(z1 / CELL); gj++) {
          const id = key(gi, gj);
          const bucket = grid.get(id);
          if (bucket) bucket.push(segment);
          else grid.set(id, [segment]);
        }
      }
    }
  }
  // 차도(폭/2 + PAD) 침범 금지, 교차 도로(평행 아님) 진입부 CROSS 이내 금지
  const clear = (x, z, tx, tz) => {
    for (const s of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
      const [d, L2, dx, dz] = segD(x, z, s), hw = s.w / 2;
      if (d < hw + PAD || (d < hw + CROSS && L2 > 1 && Math.abs(dx * tx + dz * tz) / Math.sqrt(L2) < 0.866)) return false;
    }
    return true;
  };
  const crowded = (x, z) => lamps.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < GAP * GAP);
  for (const { c, w, pts, bridge, sidewalkRuns } of roads) {
    if (bridge || (c !== 1 && c !== 2)) continue;
    const sp = SPACING[c], off = w / 2 + CURB;
    let s = 0, next = sp / 2;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; next <= s + L; next += sp) {
        const px = ax + tx * (next - s), pz = az + tz * (next - s);
        if ((px - cx) ** 2 + (pz - cz) ** 2 > R * R) continue;
        if ((requireSidewalk || sidewalkRuns) && !hasSidewalkAt(px, pz, sidewalkRuns ?? [])) continue;
        for (const side of c === 1 ? [1, -1] : [Math.round(next / sp) & 1 ? 1 : -1]) {
          const rx = tz * side, rz = -tx * side;
          const x = px - rx * off, z = pz - rz * off;
          if (!clear(x, z, tx, tz) || coverAt(x, z) === 3 || crowded(x, z) ||
              fixtureBlocked(x, z, rx, rz, isBlocked)) {
            continue;
          }
          lamps.push({
            x, z, c,
            y: heightAt(x, z) + (c === 1 ? 0.44 : 0.42),
            yaw: Math.atan2(-rz, rx),
            hx: x + rx * ARM, hz: z + rz * ARM,
          });
          if (lamps.length >= maxCount) return lamps;
        }
      }
      s += L;
    }
  }
  return lamps;
}
