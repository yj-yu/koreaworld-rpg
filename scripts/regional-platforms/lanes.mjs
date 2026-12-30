// 역 둘레의 선로를 역 축에 맞춰 읽는다: 축을 따라 STEP m마다 가로로 잘라, 이어지는 자른 자리를 한 줄(lane)로 묶는다.
//   lane = { o: Map(칸 번호 k -> 축에서 옆으로 벗어난 거리 m), up: 고가인 칸의 수 }. t = k * STEP, o의 부호는 crossCut(board-sites.js)과 같다.
export const STEP = 5, JOIN = 1.1, DOUBLE = .8;
const { abs, hypot, round } = Math;

/** 점에서 가장 가까운 선분 [거리, 선분] */
export function nearest(rails, x, z) {
  let best = [Infinity, null];
  for (const r of rails) { const dx = r[2] - r[0], dz = r[3] - r[1], l = dx * dx + dz * dz; if (l < .01) continue; const t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (z - r[1]) * dz) / l)), d = hypot(x - r[0] - dx * t, z - r[1] - dz * t); if (d < best[0]) best = [d, r]; }
  return best;
}
/** 역 축: 역 점에서 가장 가까운 선로 위의 점과 그 둘레 half m의 방향 */
export function axisAt(rails, x, z, half = 60) {
  const [d, r] = nearest(rails, x, z); if (!r) return null; const L = hypot(r[2] - r[0], r[3] - r[1]); let ux = (r[2] - r[0]) / L, uz = (r[3] - r[1]) / L;
  // 짧은 선분 하나의 방향은 거칠다: 앞뒤 half m에서 선로가 지나는 두 점을 이은 방향으로 다시 잡는다
  for (let n = 0; n < 3; n++) { const a = cut(rails, x, z, ux, uz, -half), b = cut(rails, x, z, ux, uz, half); if (!a.length || !b.length) break; const p = low(a), q = low(b), s = hypot(2 * half, q - p), vx = (ux * 2 * half - uz * (q - p)) / s, vz = (uz * 2 * half + ux * (q - p)) / s; ux = vx; uz = vz; }
  return { x, z, ux, uz, d };
}
/** 축을 한 선로에 다시 맞춘다: 양 끝에서 옆 선로를 집어 축이 비스듬해진 구내에서, 역 점에 가장 가까운 선로 하나만 따라가며 방향을 잡는다 */
export function alongLane(rails, axis, half = 50) {
  let a = axis; for (let n = 0; n < 3; n++) {
    const L = lanesAt(rails, a, half).filter(l => l.o.size > 8).sort((p, q) => abs(p.o.get(0)) - abs(q.o.get(0)))[0]; if (!L) return a; const K = [...L.o.keys()], k0 = Math.min(...K), k1 = Math.max(...K), dt = (k1 - k0) * STEP, d = L.o.get(k1) - L.o.get(k0), s = hypot(dt, d);
    a = { ...a, ux: (a.ux * dt - a.uz * d) / s, uz: (a.uz * dt + a.ux * d) / s };
  } return a;
}
const low = A => A.reduce((m, [o]) => (abs(o) < abs(m) ? o : m), Infinity);
/** 축 위 t에서 가로로 자른 자리들 [[o, 고가 1]], 옆으로 wide m까지 */
export function cut(rails, x, z, ux, uz, t, wide = 60) {
  const out = [];
  for (const [ax, az, bx, bz, s] of rails) {
    const a = (ax - x) * ux + (az - z) * uz - t, b = (bx - x) * ux + (bz - z) * uz - t; if ((a > 0) === (b > 0)) continue;
    const f = a / (a - b), o = ((az - z) * ux - (ax - x) * uz) * (1 - f) + ((bz - z) * ux - (bx - x) * uz) * f; if (abs(o) < wide) out.push([o, s === 1 ? 1 : 0]);
  }
  out.sort((p, q) => p[0] - q[0]); return out.filter((p, i) => !i || p[0] - out[i - 1][0] > DOUBLE);
}
/** t = 0에서 양쪽으로 half m까지 이어 붙인 lane들, o 순서 */
export function lanesAt(rails, axis, half) {
  const { x, z, ux, uz } = axis, n = round(half / STEP), at = k => cut(rails, x, z, ux, uz, k * STEP), lanes = at(0).map(([o, up]) => ({ o: new Map([[0, o]]), up, n: 1 }));
  for (const dir of [1, -1]) for (const lane of lanes) {
    let o = lane.o.get(0), slope = 0;
    for (let k = dir; abs(k) <= n; k += dir) { let hit = null; for (const c of at(k)) if (abs(c[0] - o - slope) < JOIN && (!hit || abs(c[0] - o - slope) < abs(hit[0] - o - slope))) hit = c; if (!hit) break; slope = hit[0] - o; o = hit[0]; lane.o.set(k, o); lane.up += hit[1]; lane.n++; }
  }
  return lanes;
}
/** 칸 k에서 [l, r]이 어느 선로에도 gauge m보다 가깝지 않은가: 가운데에서는 없다가 갈라져 들어오는 선로와 비스듬한 선로까지 본다 */
export function clearOf(rails, axis, gauge, slack = .3) {
  const { x, z, ux, uz } = axis, memo = new Map(), at = k => { if (!memo.has(k)) memo.set(k, cut(rails, x, z, ux, uz, k * STEP).map(c => c[0])); return memo.get(k); };
  const far = (k, o) => nearest(rails, x + ux * k * STEP - uz * o, z + uz * k * STEP + ux * o)[0] > gauge - slack;
  return (k, l, r) => far(k, l) && far(k, r) && [k - 1, k, k + 1].every(q => at(q).every(o => o < l - gauge + slack || o > r + gauge - slack));
}
