// Pure (three.js-free) sidewalk streetlight placement.
export const POLE_H = 10, ARM = 2.2, HEAD_HALF_WIDTH = 0.33;
export const CURB = 0.9, PAD = 0.5, CROSS = 3.5, GAP = 12, CELL = 16;
export const SPACING = [0, 32, 36];
const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, round: Mround, ceil: Mceil, sqrt: Msqrt, atan2: Matan2 } = Math;
export const key = (i, j) => i * 100003 + j;

export function segD(x, z, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz;
  const t = L2 ? Mmax(0, Mmin(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2)) : 0;
  return [Mhypot(x - s.ax - t * dx, z - s.az - t * dz), L2, dx, dz];
}

function hasSidewalkAt(px, pz, runs) {
  return runs.some(run => {
    const [sx, sz] = run[0], [ex, ez] = run.at(-1);
    if (Mhypot(px - sx, pz - sz) < PAD || Mhypot(px - ex, pz - ez) < PAD) return false;
    for (let i = 1; i < run.length; i++) if (segD(px, pz, { ax: run[i - 1][0], az: run[i - 1][1], bx: run[i][0], bz: run[i][1] })[0] < 1e-4) return true;
    return false;
  });
}

function fixtureBlocked(x, z, rx, rz, isBlocked, lit) {
  const reach = ARM + HEAD_HALF_WIDTH, steps = Mceil(reach / 0.5);
  for (let i = 0; i <= steps; i++) { const d = reach * i / steps; if (isBlocked(x + rx * d, z + rz * d, undefined, lit)) return true; }
  return false;
}

export function createStreetlightPlacementScratch() {
  return { grid: new Map(), buckets: [], segments: [], fixtures: [], lamps: [] };
}

export function placeStreetlights({ roads, cx, cz, R, maxCount, heightAt, coverAt, isBlocked, requireSidewalk = false },
  { grid, buckets, segments, fixtures, lamps } = createStreetlightPlacementScratch()) {
  grid.clear();
  let bucketCount = 0, segmentCount = 0, lampCount = 0;
  const reach = R + 60;
  for (const { c, w, pts, lit } of roads) {
    if (c > 7 || lit?.path) continue; // path: 차도가 아니라 가로등 줄만 나타내는 선
    const margin = w / 2 + CROSS;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const x0 = Mmin(ax, bx) - margin, z0 = Mmin(az, bz) - margin, x1 = Mmax(ax, bx) + margin, z1 = Mmax(az, bz) + margin;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const seg = segments[segmentCount] ?? (segments[segmentCount] = {});
      segmentCount++;
      seg.w = w; seg.ax = ax; seg.az = az; seg.dx = bx - ax; seg.dz = bz - az; seg.lengthSquared = seg.dx ** 2 + seg.dz ** 2;
      for (let gi = Mfloor(x0 / CELL); gi <= Mfloor(x1 / CELL); gi++) for (let gj = Mfloor(z0 / CELL); gj <= Mfloor(z1 / CELL); gj++) {
        const id = key(gi, gj);
        let b = grid.get(id);
        if (!b) { b = buckets[bucketCount] ?? (buckets[bucketCount] = { segments: [], count: 0 }); bucketCount++; b.count = 0; grid.set(id, b); }
        b.segments[b.count++] = seg;
      }
    }
  }
  const clear = (x, z, tx, tz) => {
    const b = grid.get(key(Mfloor(x / CELL), Mfloor(z / CELL)));
    if (!b) return true;
    for (let i = 0; i < b.count; i++) {
      const { w, ax, az, dx, dz, lengthSquared: L2 } = b.segments[i];
      const t = L2 ? Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
      const d = Mhypot(x - ax - t * dx, z - az - t * dz), hw = w / 2;
      if (d < hw + PAD || (d < hw + CROSS && L2 > 1 && Mabs(dx * tx + dz * tz) / Msqrt(L2) < 0.866)) return false;
    }
    return true;
  };
  const crowded = (x, z) => { for (let i = 0; i < lampCount; i++) if ((fixtures[i].x - x) ** 2 + (fixtures[i].z - z) ** 2 < GAP * GAP) return true; return false; };
  // lit: 캠퍼스 존이 내준 가로등 줄(zones.litRoads). 청크 보도 정보가 없으므로 보도 검사를 건너뛰고, 연석이 없어 지면에 바로 세운다.
  //   { sp 간격, start 첫 등까지 거리, count 자리 수, side 한쪽만(+1 진행 방향 왼쪽, -1 오른쪽), tee 양쪽으로 비추는 T 자형, pool 바닥 빛 범위 배율, dim 바닥 빛 세기 배율 } 는 모두 선택. 없으면 도로 등급 기본값.
  for (const { c, w, pts, bridge, sidewalkRuns, lit } of roads) {
    if (bridge || (c !== 1 && c !== 2)) continue;
    const sp = lit?.sp ?? SPACING[c], off = w / 2 + CURB;
    let s = 0, next = lit?.start ?? sp / 2, left = lit?.count ?? Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Mhypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (; next <= s + L && left > 0; next += sp) {
        left--;
        const px = ax + tx * (next - s), pz = az + tz * (next - s);
        if ((px - cx) ** 2 + (pz - cz) ** 2 > R * R) continue;
        if (!lit && (requireSidewalk || sidewalkRuns) && !hasSidewalkAt(px, pz, sidewalkRuns ?? [])) continue;
        const firstSide = lit?.side || (c === 1 || (Mround(next / sp) & 1) ? 1 : -1);
        for (let si = 0; si < (c === 1 && !lit?.side ? 2 : 1); si++) {
          const side = si === 0 ? firstSide : -firstSide, rx = tz * side, rz = -tx * side;
          const x = px - rx * off, z = pz - rz * off;
          if (!clear(x, z, tx, tz) || coverAt(x, z) === 3 || crowded(x, z) || fixtureBlocked(x, z, rx, rz, isBlocked, lit)) continue;
          const lamp = fixtures[lampCount] ?? (fixtures[lampCount] = {});
          lamp.x = x; lamp.z = z; lamp.c = c; lamp.tee = !!lit?.tee; lamp.pool = lit?.pool; lamp.dim = lit?.dim; lamp.y = heightAt(x, z) + (lit ? 0.12 : c === 1 ? 0.44 : 0.42);
          lamp.yaw = Matan2(-rz, rx); lamp.hx = x + rx * ARM; lamp.hz = z + rz * ARM;
          lamps[lampCount++] = lamp;
          if (lampCount >= maxCount) { lamps.length = lampCount; return lamps; }
        }
      }
      s += L;
    }
  }
  lamps.length = lampCount;
  return lamps;
}
