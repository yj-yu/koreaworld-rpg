// R03 버스정류장 쉘터 배치, three.js 비의존 순수 함수.
import { segD, key, CELL } from './streetlight-placement.js';

const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, sqrt: Msqrt, atan2: Matan2, sign: Msign } = Math;
export const SHELTER_LEN = 7.6, SHELTER_DEPTH = 1.6, CURB_GAP = 0.55;
export const SIGN_DX = SHELTER_LEN / 2 + 0.85, SIGN_DV = 0.35;
const CANOPY_HALF_LEN = SHELTER_LEN / 2 + 0.15, CANOPY_FRONT = -SHELTER_DEPTH / 2 - 0.35, CANOPY_BACK = SHELTER_DEPTH / 2 + 0.08;
const SIGN_HALF_LEN = 0.31, SIGN_HALF_DEPTH = 0.065, SIGN_V = -SHELTER_DEPTH / 2 + SIGN_DV;
const FOOTPRINT = [];
for (let i = 0; i <= 16; i++) for (let j = 0; j <= 4; j++) FOOTPRINT.push([CANOPY_HALF_LEN * (i / 8 - 1), CANOPY_FRONT + (CANOPY_BACK - CANOPY_FRONT) * j / 4]);
for (const u of [SIGN_DX - SIGN_HALF_LEN, SIGN_DX, SIGN_DX + SIGN_HALF_LEN]) for (const v of [SIGN_V - SIGN_HALF_DEPTH, SIGN_V, SIGN_V + SIGN_HALF_DEPTH]) FOOTPRINT.push([u, v]);
export const SLIDE = [0, ...Array.from({ length: 36 }, (_, i) => [-(i + 1) * 1.5, (i + 1) * 1.5]).flat()];
export const SIDEWALK_LIFT = { 1: 0.24, 2: 0.235 };
const SIDEWALK_W = { 1: 4, 2: 3 }, ROAD_PAD = 0.2, AVOID_R = 0.8, MAX_DROP = 0.35, MIN_GAP = 12;

function sampleEdge(e, s) {
  const P = e.pts, C = e.cumLen;
  let i = 1;
  while (i < C.length - 1 && C[i] < s) i++;
  const ax = P[(i - 1) * 2], az = P[(i - 1) * 2 + 1], bx = P[i * 2], bz = P[i * 2 + 1];
  const L = Mmax(1e-6, C[i] - C[i - 1]), t = Mmax(0, Mmin(1, (s - C[i - 1]) / L));
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L };
}

export function stopAnchors(graph) {
  const out = [];
  for (const st of graph?.busStops || []) {
    const e = graph.edges[st.edgeId];
    if (e && e.stopS > 0) out.push({ name: st.name, ...sampleEdge(e, e.stopS) });
  }
  return out;
}

export function placeBusStops({ anchors, roads, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], stats = null }) {
  const localAnchors = anchors.filter(a => (a.x - cx) ** 2 + (a.z - cz) ** 2 <= R * R);
  if (!localAnchors.length) return [];
  const grid = new Map(), reach = R + 60, near = Array.from(roads).filter(r => r.c <= 7);
  for (const r of near) {
    if (r.c > 5) continue;
    const m = r.w / 2 + 1;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
      const x0 = Mmin(ax, bx) - m, x1 = Mmax(ax, bx) + m, z0 = Mmin(az, bz) - m, z1 = Mmax(az, bz) + m;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      const s = { w: r.w, ax, az, bx, bz };
      for (let gi = Mfloor(x0 / CELL); gi <= Mfloor(x1 / CELL); gi++) for (let gj = Mfloor(z0 / CELL); gj <= Mfloor(z1 / CELL); gj++) {
        const k = key(gi, gj), b = grid.get(k);
        if (b) b.push(s); else grid.set(k, [s]);
      }
    }
  }
  const onCarriageway = (x, z) => (grid.get(key(Mfloor(x / CELL), Mfloor(z / CELL))) || []).some(s => segD(x, z, s)[0] < s.w / 2 + ROAD_PAD);
  const inSidewalk = (x, z, cands) => cands.some(road => {
    const lo = road.w / 2 + 0.15, hi = road.w / 2 + SIDEWALK_W[road.c] - 0.1;
    for (const run of road.sidewalkRuns) for (let i = 1; i < run.length; i++) {
      const [ax, az] = run[i - 1], [bx, bz] = run[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const t = ((x - ax) * dx + (z - az) * dz) / L2;
      if (t < 0 || t > 1) continue;
      const d = Mabs((x - ax) * dz - (z - az) * dx) / Msqrt(L2);
      if (d >= lo && d <= hi) return true;
    }
    return false;
  });

  const placed = [], arterials = near.filter(r => (r.c === 1 || r.c === 2) && !r.bridge && r.sidewalkRuns?.length);
  // 간선 선분 64m 칸 격자: 정류장마다 48m 안 칸의 선분만 본다(전체 간선 x 정류장 수를 매번 훑지 않게). 순서는 간선, 선분 순 그대로.
  const AG = new Map(), AC = 64;
  arterials.forEach((r, ri) => { for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i]; for (let gi = Mfloor(Mmin(ax, bx) / AC); gi <= Mfloor(Mmax(ax, bx) / AC); gi++) for (let gj = Mfloor(Mmin(az, bz) / AC); gj <= Mfloor(Mmax(az, bz) / AC); gj++) { const k = key(gi, gj), b = AG.get(k), v = ri * 65536 + i; if (b) b.push(v); else AG.set(k, [v]); } } });
  for (const a of localAnchors) {
    let road = null, best = Infinity, fx = 0, fz = 0, ux = 0, uz = 0;
    const segs = new Set();
    for (let gi = Mfloor((a.x - 48) / AC); gi <= Mfloor((a.x + 48) / AC); gi++) for (let gj = Mfloor((a.z - 48) / AC); gj <= Mfloor((a.z + 48) / AC); gj++) for (const v of AG.get(key(gi, gj)) || []) segs.add(v);
    const sl = [...segs].sort((p, q) => p - q), near48 = new Set();
    for (const v of sl) {
      const r = arterials[v >> 16], i = v & 65535, [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], [d0, L20, dx0, dz0] = segD(a.x, a.z, { ax, az, bx, bz });
      if (L20 >= 1 && d0 < 48 && Mabs(dx0 * a.tx + dz0 * a.tz) / Msqrt(L20) > 0.85) near48.add(v >> 16);
    }
    for (const v of sl) { const r = arterials[v >> 16], i = v & 65535; {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], [d, L2, dx, dz] = segD(a.x, a.z, { ax, az, bx, bz });
      if (L2 < 1 || d > Mmax(6, r.w * 0.4) || d >= best) continue;
      const L = Msqrt(L2), dot = (dx * a.tx + dz * a.tz) / L;
      if (Mabs(dot) < 0.85) continue;
      const t = Mmax(0, Mmin(1, ((a.x - ax) * dx + (a.z - az) * dz) / L2));
      best = d; road = r; fx = ax + dx * t; fz = az + dz * t; ux = dx / L * Msign(dot); uz = dz / L * Msign(dot);
    } }
    if (!road) continue;
    const cands = arterials.filter((r, ri) => near48.has(ri));
    const off = road.w / 2 + CURB_GAP + SHELTER_DEPTH / 2, tx0 = ux, tz0 = uz;
    let done = false;
    for (const side of [1, -1]) for (const ds of SLIDE) {
      if (done) break;
      ux = tx0 * side; uz = tz0 * side;
      const nx = -uz, nz = ux, x = fx + ux * ds + nx * off, z = fz + uz * ds + nz * off;
      let why;
      for (const [u, v] of FOOTPRINT) {
        const sx = x + ux * u + nx * v, sz = z + uz * u + nz * v;
        why = !inSidewalk(sx, sz, cands) ? 'sidewalk' : onCarriageway(sx, sz) ? 'road' : coverAt(sx, sz) === 3 ? 'water' : isBlocked(sx, sz) ? 'blocked' : '';
        if (why) break;
      }
      if (why) { if (stats) stats[why] = (stats[why] || 0) + 1; continue; }
      const hit = avoid.some(p => {
        const px = p.x - x, pz = p.z - z, u = px * ux + pz * uz, v = px * nx + pz * nz;
        return (Mabs(u) < CANOPY_HALF_LEN + AVOID_R && v > CANOPY_FRONT - AVOID_R && v < CANOPY_BACK + AVOID_R) ||
          (Mabs(u - SIGN_DX) < SIGN_HALF_LEN + AVOID_R && Mabs(v - SIGN_V) < SIGN_HALF_DEPTH + AVOID_R);
      });
      if (hit || placed.some(p => Mhypot(p.x - x, p.z - z) < MIN_GAP)) continue;
      let lo = Infinity, hi = -Infinity;
      for (const [u, v] of FOOTPRINT) { const y = heightAt(x + ux * u + nx * v, z + uz * u + nz * v); lo = Mmin(lo, y); hi = Mmax(hi, y); }
      if (!Number.isFinite(lo) || hi - lo > MAX_DROP) continue;
      placed.push({ name: a.name, c: road.c, x, z, sx: x + ux * SIGN_DX + nx * SIGN_V, sz: z + uz * SIGN_DX + nz * SIGN_V, y: lo + SIDEWALK_LIFT[road.c], yaw: Matan2(-uz, ux), flipped: side < 0 });
      done = true;
    }
  }
  return placed;
}
