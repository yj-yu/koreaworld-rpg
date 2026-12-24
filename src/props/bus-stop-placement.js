// 버스정류장 쉘터 배치, three.js 비의존 순수 함수.
import { segD, segDist, key, CELL } from './streetlight-placement.js';

const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, sqrt: Msqrt, atan2: Matan2, sign: Msign } = Math;
export const SHELTER_LEN = 7.6, SHELTER_DEPTH = 1.6, CURB_GAP = 0.65;
// Leave 0.10 m beyond ROAD_PAD at the front canopy edge; exact contact is unstable on rotated roads.
export const SIGN_DX = SHELTER_LEN / 2 + 0.85, SIGN_DV = 0.35;
const CANOPY_HALF_LEN = SHELTER_LEN / 2 + 0.15, CANOPY_FRONT = -SHELTER_DEPTH / 2 - 0.35, CANOPY_BACK = SHELTER_DEPTH / 2 + 0.08;
const SIGN_HALF_LEN = 0.31, SIGN_HALF_DEPTH = 0.065, SIGN_V = -SHELTER_DEPTH / 2 + SIGN_DV;
const FOOTPRINT = [];
for (let i = 0; i <= 32; i++) for (const v of [CANOPY_FRONT, -0.6, 0, 0.6, CANOPY_BACK]) FOOTPRINT.push([CANOPY_HALF_LEN * (i / 16 - 1), v]);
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

// 생성기 판: 정류장 닻 하나, 밀어 보는 자리 하나마다 멈춘다(yield). 버스 정류장 모듈이 여러 프레임에 나눠 돌린다. 결과는 한 번에 돌린 것과 같다
export function placeBusStops(o) { const g = placeBusStopsSteps(o); let r; while (!(r = g.next()).done); return r.value; }
// box of each 16-segment block of a sidewalk run (points k*16 .. k*16+16), kept per run array
const RB = new WeakMap();
const runBox = run => {
  let B = RB.get(run);
  if (B) return B;
  B = new Float64Array(Math.ceil(Math.max(1, run.length - 1) / 16) * 4);
  for (let b = 0; b < B.length; b += 4) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = b * 4, e = Math.min(run.length, i + 17); i < e; i++) { const p = run[i]; if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }
    B[b] = x0; B[b + 1] = x1; B[b + 2] = z0; B[b + 3] = z1;
  }
  RB.set(run, B);
  return B;
};

export function* placeBusStopsSteps({ anchors, roads, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], stats = null }) {
  const localAnchors = anchors.filter(a => (a.x - cx) ** 2 + (a.z - cz) ** 2 <= R * R);
  if (!localAnchors.length) return [];
  // Only cells a shelter can reach are filled: within 56 m of a stop, plus half a shelter.
  const cells = (size, reach) => { const S = new Set(); for (const a of localAnchors) for (let gi = Mfloor((a.x - reach) / size); gi <= Mfloor((a.x + reach) / size); gi++) for (let gj = Mfloor((a.z - reach) / size); gj <= Mfloor((a.z + reach) / size); gj++) S.add(key(gi, gj)); return S; };
  const need = cells(CELL, 64), grid = new Map(), reach = R + 60, near = Array.from(roads).filter(r => r.c <= 7);
  let nY = 0;
  for (const r of near) {
    if (!(++nY & 31)) yield; // 차도 격자도 나눠 만든다(넓은 반경의 도로 수백 개를 한 프레임에 칸에 넣으면 10 ms 넘게 멈췄다)
    if (r.c > 5) continue;
    const m = r.w / 2 + 1;
    for (let i = 1; i < r.pts.length; i++) {
      const p = r.pts[i - 1], q = r.pts[i], ax = p[0], az = p[1], bx = q[0], bz = q[1];
      const x0 = Mmin(ax, bx) - m, x1 = Mmax(ax, bx) + m, z0 = Mmin(az, bz) - m, z1 = Mmax(az, bz) + m;
      if (x0 > cx + reach || x1 < cx - reach || z0 > cz + reach || z1 < cz - reach) continue;
      let s = null;
      for (let gi = Mfloor(x0 / CELL); gi <= Mfloor(x1 / CELL); gi++) for (let gj = Mfloor(z0 / CELL); gj <= Mfloor(z1 / CELL); gj++) {
        const k = key(gi, gj);
        if (!need.has(k)) continue;
        s ||= { w: r.w, ax, az, bx, bz };
        const b = grid.get(k);
        if (b) b.push(s); else grid.set(k, [s]);
      }
    }
  }
  const onCarriageway = (x, z) => (grid.get(key(Mfloor(x / CELL), Mfloor(z / CELL))) || []).some(s => segDist(x, z, s.ax, s.az, s.bx, s.bz) < s.w / 2 + ROAD_PAD);
  const inSidewalk = (x, z, cands) => cands.some(road => {
    const lo = road.w / 2 + 0.15, hi = road.w / 2 + SIDEWALK_W[road.c] - 0.1;
    // 16-segment blocks whose box (grown by hi) misses the point are skipped: a hit needs the foot of the perpendicular on the segment
    for (const run of road.sidewalkRuns) { const B = runBox(run); for (let b = 0, i = 1; i < run.length; b += 4, i = b * 4 + 1) {
      if (x < B[b] - hi || x > B[b + 1] + hi || z < B[b + 2] - hi || z > B[b + 3] + hi) continue;
      for (const e = Mmin(run.length, i + 16); i < e; i++) {
      const p = run[i - 1], q = run[i], ax = p[0], az = p[1], dx = q[0] - ax, dz = q[1] - az, L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const t = ((x - ax) * dx + (z - az) * dz) / L2;
      if (t < 0 || t > 1) continue;
      const d = Mabs((x - ax) * dz - (z - az) * dx) / Msqrt(L2);
      if (d >= lo && d <= hi) return true;
    } } }
    return false;
  });

  const placed = [], arterials = near.filter(r => (r.c === 1 || r.c === 2) && !r.bridge && r.sidewalkRuns?.length);
  // 간선 선분 64m 칸 격자: 정류장마다 48m 안 칸의 선분만 본다(전체 간선 x 정류장 수를 매번 훑지 않게). 순서는 간선, 선분 순 그대로.
  const AG = new Map(), AC = 64, needA = cells(AC, 48);
  for (let ri = 0; ri < arterials.length; ri++) { const r = arterials[ri]; if (!(ri & 31)) yield; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], ax = p[0], az = p[1], bx = q[0], bz = q[1]; for (let gi = Mfloor(Mmin(ax, bx) / AC); gi <= Mfloor(Mmax(ax, bx) / AC); gi++) for (let gj = Mfloor(Mmin(az, bz) / AC); gj <= Mfloor(Mmax(az, bz) / AC); gj++) { const k = key(gi, gj); if (!needA.has(k)) continue; const b = AG.get(k), v = ri * 65536 + i; if (b) b.push(v); else AG.set(k, [v]); } } }
  for (const a of localAnchors) {
    yield;
    const matches = [];
    const segs = new Set();
    for (let gi = Mfloor((a.x - 48) / AC); gi <= Mfloor((a.x + 48) / AC); gi++) for (let gj = Mfloor((a.z - 48) / AC); gj <= Mfloor((a.z + 48) / AC); gj++) for (const v of AG.get(key(gi, gj)) || []) segs.add(v);
    const sl = [...segs].sort((p, q) => p - q), near48 = new Set();
    for (const v of sl) {
      const r = arterials[v >> 16], i = v & 65535, [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], [d0, L20, dx0, dz0] = segD(a.x, a.z, { ax, az, bx, bz });
      if (L20 >= 1 && d0 < 48 && Mabs(dx0 * a.tx + dz0 * a.tz) / Msqrt(L20) > 0.85) near48.add(v >> 16);
    }
    for (const v of sl) { const r = arterials[v >> 16], i = v & 65535; {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], [d, L2, dx, dz] = segD(a.x, a.z, { ax, az, bx, bz });
      if (L2 < 1 || d > Mmax(6, r.w * 0.4)) continue;
      const L = Msqrt(L2), dot = (dx * a.tx + dz * a.tz) / L;
      if (Mabs(dot) < 0.85) continue;
      const t = Mmax(0, Mmin(1, ((a.x - ax) * dx + (a.z - az) * dz) / L2));
      matches.push({ road: r, d, fx: ax + dx * t, fz: az + dz * t, tx0: dx / L * Msign(dot), tz0: dz / L * Msign(dot) });
    } }
    if (!matches.length) continue;
    matches.sort((p, q) => p.d - q.d);
    const cands = arterials.filter((r, ri) => near48.has(ri));
    let done = false;
    // Try the next aligned segment if the closest one has no usable sidewalk.
    for (const side of [1, -1]) for (const { road, fx, fz, tx0, tz0 } of matches) for (const ds of SLIDE) {
      if (done) break;
      yield;
      const ux = tx0 * side, uz = tz0 * side;
      const off = road.w / 2 + CURB_GAP + SHELTER_DEPTH / 2;
      const nx = -uz, nz = ux, x = fx + ux * ds + nx * off, z = fz + uz * ds + nz * off;
      if (Mhypot(x - a.x, z - a.z) >= 56) continue;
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

// 서울 밖 정류장(public/props-ext/korea-stops.js scene.userData.xs, 빌드 때 차도 밖 정류장 쪽으로 정한 쉘터 가운데)에 서울식 쉘터 발자국을 맞춤.
//   지금까지는 그대로 세워서 대도시 정류장 약 12 ~ 15 %(세종 약 1 %)가 건물에 박히고(인도 좁음) 같은 정류장이 두 번 실린 곳은 쉘터가 겹쳤다.
//   발자국(FOOTPRINT: 지붕 + 표지 기둥)이 차도,물,막힘(isBlocked = 건물 충돌체, 랜드마크, 캠퍼스)에 걸리면 길 따라 ±1.5 m씩 6 m까지 밀고,
//   이미 선 쉘터(taken: 서울 쉘터 + 앞서 맞춘 지방 쉘터)와 겹치면 뺀다(같은 정류장 두 번). 안 맞으면 compact로(public/props/rural-stops.js 작은 마을 쉘터, 안 되면 표지 기둥만)
//   반환 { placed: [{ f, x, z }], compact: [{ x, z, tx, tz, k: 1 쉘터 / 2 기둥만 }] }. 마을 정류장(f.v)은 건너뜀(rural-stops 몫)
export const FIX_SLIDE = [0, -1.5, 1.5, -3, 3, -4.5, 4.5, -6, 6];
// 그려진 어귀(옆길 7 m + 모퉁이 곡선 = 약 12 m)에 걸려 6 m 안에 못 선 서울식 쉘터만 9 m까지 더 밀어 본다(건물에 막힌 곳은 지금처럼 6 m에서 작은 쉘터로)
export const MOUTH_SLIDE = [-7.5, 7.5, -9, 9];
const COMPACT_FP = [];
for (const u of [-2, -1, 0, 1, 2]) for (const v of [-1.15, 0, 1.15]) COMPACT_FP.push([u, v]);
for (const v of [-0.95, -0.85]) COMPACT_FP.push([-2.3, v]);
// ready(x, z): 정류장 자리 지형이 올라왔는지(아직이면 이번엔 건너뜀, 막힘으로 보지 않음)
// onDrawn(x, z): 그려진 차도 면(옆길 어귀, 모퉁이 곡선, 횡단보도 칠 포함)인지. 도로 자료의 가운데선 + 반폭은 길 끝에서 둥글게 끊겨
//   어귀와 모퉁이를 못 덮는다(부산 남포동 01712: 쉘터 왼쪽 3 m와 표지 기둥이 옆길 어귀 횡단보도 위). 표지 기둥만 세울 때도 그려진 차도 밖 첫 자리로 민다
export function fitFixedStops(fixed, { cx, cz, R, roads = [], isBlocked = () => false, coverAt = () => 0, taken = [], ready = () => true, onDrawn = () => false }) {
  // 반경 안에 맞출 정류장이 없으면(서울 안은 늘 그렇다) 차도 격자를 만들지 않는다: 반경 480 m 도로를 칸에 넣는 데 수 ms 걸렸다. 결과는 같다(빈 목록)
  if (!fixed.some(f => !f.v && (f.x - cx) ** 2 + (f.z - cz) ** 2 < R * R)) return { placed: [], compact: [] };
  const grid = new Map();
  for (const r of roads) {
    if (!(r.c <= 5) || !r.pts) continue;
    const m = r.w / 2 + 1;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
      if (Mmax(ax, bx) + m < cx - R - 20 || Mmin(ax, bx) - m > cx + R + 20 || Mmax(az, bz) + m < cz - R - 20 || Mmin(az, bz) - m > cz + R + 20) continue;
      const s = { w: r.w, ax, az, bx, bz };
      for (let gi = Mfloor((Mmin(ax, bx) - m) / CELL); gi <= Mfloor((Mmax(ax, bx) + m) / CELL); gi++) for (let gj = Mfloor((Mmin(az, bz) - m) / CELL); gj <= Mfloor((Mmax(az, bz) + m) / CELL); gj++) {
        const k = key(gi, gj), b = grid.get(k);
        if (b) b.push(s); else grid.set(k, [s]);
      }
    }
  }
  const onRoad = (x, z) => (grid.get(key(Mfloor(x / CELL), Mfloor(z / CELL))) || []).some(s => segDist(x, z, s.ax, s.az, s.bx, s.bz) < s.w / 2 + ROAD_PAD);
  const bad = (x, z) => onRoad(x, z) || coverAt(x, z) === 3 || isBlocked(x, z) || onDrawn(x, z);
  // 싼 검사(차도 격자, 물, 건물)를 발자국 전체에 먼저, 그 다음에 그려진 차도 면. mouth: 그려진 차도 때문에만 안 맞은 자리가 있었는지
  let mouth = false;
  const fits = (x, z, ux, uz, fp) => {
    const nx = -uz, nz = ux;
    for (const [u, v] of fp) { const px = x + ux * u + nx * v, pz = z + uz * u + nz * v; if (onRoad(px, pz) || coverAt(px, pz) === 3 || isBlocked(px, pz)) return false; }
    for (const [u, v] of fp) if (onDrawn(x + ux * u + nx * v, z + uz * u + nz * v)) { mouth = true; return false; }
    return true;
  };
  // 겹침: 이 쉘터 틀(길 방향 u, 정류장 쪽 v)에서 다른 쉘터 가운데가 길이 + 0.6, 깊이 + 0.6 안이거나 3 m 안
  const hits = (x, z, ux, uz, list, hl, hd) => list.some(p => { const dx = p.x - x, dz = p.z - z, u = Mabs(dx * ux + dz * uz), v = Mabs(-dx * uz + dz * ux); return Mhypot(dx, dz) < 3 || (u < hl && v < hd); });
  const placed = [], compact = [], all = taken.map(p => ({ x: p.x, z: p.z }));
  for (const f of fixed) {
    if (f.v || (f.x - cx) ** 2 + (f.z - cz) ** 2 >= R * R || !ready(f.x, f.z)) continue;
    const tl = Mhypot(f.tx, f.tz) || 1, ux = f.tx / tl, uz = f.tz / tl;
    let ok = null;
    mouth = false;
    for (const ds of FIX_SLIDE) {
      const x = f.x + ux * ds, z = f.z + uz * ds;
      if (hits(x, z, ux, uz, all, SHELTER_LEN + 0.6, SHELTER_DEPTH + 0.6)) continue;
      if (fits(x, z, ux, uz, FOOTPRINT)) { ok = { x, z }; break; }
    }
    if (!ok && mouth) for (const ds of MOUTH_SLIDE) {
      const x = f.x + ux * ds, z = f.z + uz * ds;
      if (hits(x, z, ux, uz, all, SHELTER_LEN + 0.6, SHELTER_DEPTH + 0.6)) continue;
      if (fits(x, z, ux, uz, FOOTPRINT)) { ok = { x, z }; break; }
    }
    if (ok) { placed.push({ f, ...ok }); all.push(ok); continue; }
    // 같은 정류장 두 번(가운데 자리에 이미 쉘터)이면 compact도 안 세움
    if (hits(f.x, f.z, ux, uz, all, SHELTER_LEN + 0.6, SHELTER_DEPTH + 0.6)) continue;
    let c = null;
    for (const ds of FIX_SLIDE) {
      const x = f.x + ux * ds, z = f.z + uz * ds;
      if (hits(x, z, ux, uz, all, 4.6, 2.9)) continue;
      if (fits(x, z, ux, uz, COMPACT_FP)) { c = { x, z, tx: ux, tz: uz, k: 1 }; break; }
    }
    if (!c) {
      const ds = onDrawn(f.x, f.z) ? FIX_SLIDE.find(d => !bad(f.x + ux * d, f.z + uz * d)) || 0 : 0;
      c = { x: f.x + ux * ds, z: f.z + uz * ds, tx: ux, tz: uz, k: 2 };
    }
    compact.push(c); all.push(c);
  }
  return { placed, compact };
}
