// 구운 길(way)과 게임이 그린 선로(run)를 맞춰, 이 자리를 지나는 열차마다 달릴 선로와 방향, 지나는 분을 정한다.
//   길은 30 m로 줄인 OSM 선로라 그린 선로에서 조금 벗어난다: NEAR m 안에서 나란하면(PARALLEL) 같은 선로로 본다. 고속선과 기존선이 나란한
//   곳은 가장 가까운 길에서 SAME m 안의 길만 받는다. 복선이면 가는 쪽에서 보아 왼쪽 선로로 간다(일반철도와 고속철도는 좌측통행).
export const NEAR = 110, SAME = 45, PARALLEL = .9, TRACKS = 60;
const { hypot, min, max } = Math;

/** 길의 상자가 (x, z)에서 NEAR 안에 드는지. 먼 길은 점을 하나씩 재지 않는다 */
const inBox = (w, x, z) => x > w.x0 - NEAR && x < w.x1 + NEAR && z > w.z0 - NEAR && z < w.z1 + NEAR;
/** 점열 p [x, z, ...]에서 (x, z)에 가장 가까운 자리 { d, s, ux, uz } */
export function nearest(p, D, x, z) {
  let best = { d: Infinity, s: 0, ux: 1, uz: 0 };
  for (let i = 0; i + 1 < D.length; i++) {
    const ax = p[2 * i], az = p[2 * i + 1], dx = p[2 * i + 2] - ax, dz = p[2 * i + 3] - az, l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = hypot(ax + dx * t - x, az + dz * t - z);
    // Use the same rounded distances as the timetable. Adding the exact
    // segment length can put a reverse departure just before distance zero.
    if (d < best.d) { const l = Math.sqrt(l2); best = { d, s: min(D[i + 1], D[i] + l * t), ux: dx / l, uz: dz / l }; }
  }
  return best;
}
/** run 위에서 (x, z)에 가장 가까운 자리 { d, s, x, z, ux, uz } */
export function onRun(r, x, z) {
  let best = { d: Infinity };
  for (let i = 0; i + 1 < r.pts.length; i++) {
    const [ax, az] = r.pts[i], dx = r.pts[i + 1][0] - ax, dz = r.pts[i + 1][1] - az, l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2)), qx = ax + dx * t, qz = az + dz * t, d = hypot(qx - x, qz - z);
    if (d < best.d) { const l = Math.sqrt(l2); best = { d, s: r.D[i] + l * t, x: qx, z: qz, ux: dx / l, uz: dz / l }; }
  }
  return best;
}
/** 길 위 s 자리를 지나는 분. 타일 안에서 서는 역은 도착과 출발을 그대로 지난다. knots: [[길 위 거리, 도착, 출발], ...] */
export function timeAt(pass, L, s, knots = []) {
  const u = pass.back ? L - s : s;
  let a = 0, b = L, start = pass.t0, end = pass.t1;
  for (const [ks, arr, dep] of knots) {
    const v = pass.back ? L - ks : ks;
    if (v <= u && v >= a) { a = v; start = dep; }
    if (v > u && v <= b) { b = v; end = arr; }
  }
  // A tile can end at arrival before an unmapped leg. Do not wind
  // the clock back over the final metres after a scheduled departure.
  return start + (end - start) * (b > a && end > start ? (u - a) / (b - a) : 0);
}

/** 자리 (px, pz) 둘레의 run마다 맞는 길들. [{ r, at onRun, ways Map(길 -> 길 위 자리) }]. run 하나마다 쉬어 갈 수 있다 */
export function* matchRuns(runs, tiles, px, pz) {
  const out = [];
  for (const r of runs) {
    const at = onRun(r, px, pz); if (!(at.d < 3000)) continue;
    const hits = [];
    for (const t of tiles) for (const w of t.ways) {
      if (!inBox(w, at.x, at.z)) continue;
      const q = nearest(w.p, w.D, at.x, at.z);
      if (q.d < NEAR && Math.abs(q.ux * at.ux + q.uz * at.uz) > PARALLEL) hits.push([w, q]);
    }
    if (!hits.length) continue;
    const d0 = min(...hits.map(h => h[1].d)); out.push({ r, at, ways: new Map(hits.filter(h => h[1].d < d0 + SAME)) });
  }
  return out;
}
/** 한 길을 지나는 열차가 쓸 run: 사는 자리에 가까운 것들 가운데 길고, 가는 쪽(hx, hz)에서 보아 가장 왼쪽 */
export function pickRun(cands, hx, hz) {
  const d0 = min(...cands.map(c => c.at.d)), L = max(...cands.map(c => c.r.L)), near = cands.filter(c => c.at.d < d0 + TRACKS && c.r.L > L * .4);
  let best = null, left = -Infinity;
  for (const c of near.length ? near : cands) { const v = c.at.x * hz - c.at.z * hx; if (v > left) { left = v; best = c; } }
  return best;
}
/** 이 자리를 지나는 모든 열차 [{ train, t 분, r, dir, s }], 시각 순. pos: 역 번호 -> [x, z], narrow: 이 열차가 쓸 수 있는 선로로 후보를 좁힌다(platform-track.js). 여러 프레임에 나눠 하는 제너레이터 */
export function* listPasses(runs, tiles, px, pz, pos, narrow = c => c) {
  const M = yield* matchRuns(runs, tiles, px, pz), out = [], seen = new Map();
  for (const t of tiles) {
    // Station projections are shared by all trains on a way, but only
    // during this scan. A new tile may reuse both way and station IDs.
    const projected = [];
    const by = t.ways.map(w => M.filter(m => m.ways.has(w))); let n = 0;
    for (const p of t.passes) {
      const c = by[p.way]; if (!c.length) continue; if (++n % 40 === 0) yield;
      const w = t.ways[p.way], q0 = c[0].ways.get(w), sg = p.back ? -1 : 1, m = pickRun(narrow(c, p.train), q0.ux * sg, q0.uz * sg), q = m.ways.get(w);
      const knots = [];
      for (let i = 0; i < p.calls.length; i += 3) {
        const station = p.calls[i], arr = p.calls[i + 1];
        const stops = projected[p.way] ??= new Map();
        let s = stops.get(station);
        if (s === undefined) {
          const [x, z] = pos(station);
          s = nearest(w.p, w.D, x, z).s;
          stops.set(station, s);
        }
        knots.push([s, arr, arr + p.calls[i + 2]]);
      }
      const time = timeAt(p, w.L, q.s, knots), dir = (q.ux * m.at.ux + q.uz * m.at.uz) * sg > 0 ? 1 : -1;
      // 역에서 두 길로 나뉘거나 타일 경계에 걸친 열차는 한 번만
      const last = seen.get(p.train); if (last?.some(v => Math.abs(v - time) < 12)) continue;
      if (last) last.push(time); else seen.set(p.train, [time]);
      out.push({ train: p.train, t: time, r: m.r, dir, s: m.at.s });
    }
  }
  return { passes: out.sort((a, b) => a.t - b.t || a.train - b.train), matched: new Set(M.map(m => m.r)) };
}
/** 제너레이터를 끝까지 돌린다 (점검용) */
export function finish(g) { let v; do v = g.next(); while (!v.done); return v.value; }
