// 건물 문 앞 자리 (번들 밖 모듈): 경찰서(traffic-ext/custody.js)와 응급실(er-room.js)에서 걸어 나올 때 서는 곳, 응급실에 걸어서 들어가는 곳.
// 자리 자료는 건물 가운데의 점 하나뿐이다. 그 점이 든 건물(없으면 가장 가까운 건물)의 벽 가운데 길을 보고 앞이 트인 곳을 문으로 친다(추정).
// 예전에는 가장 가까운 차도 옆에 세웠다: 마당이 넓은 관악경찰서에서는 건물에서 147 m 떨어진 길가였다.
//
//   doorOf(base, { hits, wall, road }) -> { x, z, yaw, cam } | null    문 앞에 서서 밖을 바라본다. cam: 카메라가 벽에 끼지 않는 쪽(st.camYaw). 건물이 아직 없으면 null
//     hits(x, z, r) -> boolean    그 자리에 무엇이 있나.   wall(x, z) -> [x, z, x, z, ...] | null    그 점이 든 건물의 둘레
//     road(x, z) -> { x, z } | null    가장 가까운 길.   lane(x, z) -> boolean    차도 위인가
//   doorway(base, fresh)    게임의 충돌 자료로 찾고 기억한다. fresh: 다시 찾는다(다가오는 동안에는 건물이 덜 왔을 수 있다)
const { min, max, hypot, atan2, cos, sin, abs, PI } = Math;
const REACH = 64, AREA = 60, OUT = [3.6, 1.5];   // 점에서 건물까지(m), 이보다 작은 것은 초소나 창고(m2), 벽에서 선 자리까지(m): 등 뒤에 카메라가 들어갈 만큼, 좁으면 바짝

const areaOf = P => { let a = 0; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1]; return abs(a) / 2; };
const within = (P, x, z) => { let q = false; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) q = !q; return q; };

/** 걸어서 far m 밖으로 나갈 수 있나: 막힌 안마당에 세우지 않는다 */
export function open(x, z, hits, far = 40) {
  const S = .8, n = Math.ceil(far / S), w = 2 * n + 1, seen = new Uint8Array(w * w), Q = [[0, 0]]; seen[n * w + n] = 1;
  while (Q.length) {
    const [i, j] = Q.pop(); if (hypot(i, j) * S >= far) return true; const next = [];
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = (b + n) * w + a + n; if (abs(a) > n || abs(b) > n || seen[k]) continue; seen[k] = 1; if (!hits(x + a * S, z + b * S, .3)) next.push([a, b]); }
    Q.push(...next.sort((a, b) => hypot(...a) - hypot(...b)));
  }
  return false;
}

/** 등 뒤가 벽이면 카메라를 벽을 따라 옆으로 돌린다: 4.5 m가 트인 가장 작은 각 */
function look(p, hits) {
  let best = -1, cam = p.yaw + PI;
  for (const t of [0, .4, -.4, .8, -.8, 1.15, -1.15, 1.4, -1.4]) { const a = p.yaw + PI + t; let d = .6; while (d < 4.5 && !hits(p.x + sin(a) * d, p.z + cos(a) * d, .25)) d += .3; if (d > best + .3) { best = d; cam = a; } }
  return { ...p, cam };
}

export function doorOf(base, { hits, wall, road = () => null, lane = () => false }) {
  const seen = new Set(); let P = null;
  for (let r = 0; r <= REACH && !P; r += 2) for (let k = 0, n = r ? 8 + r * 2 : 1; k < n; k++) {
    const a = k / n * 2 * PI, q = wall(base.x + cos(a) * r, base.z + sin(a) * r); if (!q || seen.has(q)) continue; seen.add(q);
    if (areaOf(q) >= AREA) { P = q; break; }
  }
  if (!P) return null;
  const R = road(base.x, base.z), L = [];
  for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) {
    const ax = P[j], az = P[j + 1], ex = P[i] - ax, ez = P[i + 1] - az, l = hypot(ex, ez); if (l < 2.4) continue;
    const ux = ex / l, uz = ez / l, mid = l / 2, to = R ? max(1.2, min(l - 1.2, (R.x - ax) * ux + (R.z - az) * uz)) : mid;
    let nx = -uz, nz = ux; if (within(P, ax + ux * mid + nx * .3, az + uz * mid + nz * .3)) { nx = -nx; nz = -nz; }
    for (const s of new Set([mid, (mid + to) / 2, to, l * .25, l * .75])) {
      const x = ax + ux * s + nx * OUT[1], z = az + uz * s + nz * OUT[1], q = road(x, z), d = q ? hypot(q.x - x, q.z - z) : 0, face = d > .1 ? ((q.x - x) * nx + (q.z - z) * nz) / d : 0;
      L.push([d * .6 + hypot(x - base.x, z - base.z) * .5 + (1 - face) * 14 + abs(s - mid) / l * 6 - min(l, 20) * .3, x, z, nx, nz]);
    }
  }
  L.sort((a, b) => a[0] - b[0]);
  const ok = (x, z) => !hits(x, z, .5) && !lane(x, z);
  for (const [, x, z, nx, nz] of L) {
    if (!ok(x, z) || hits(x + nx * 1.6, z + nz * 1.6, .5) || !open(x, z, hits)) continue;
    const k = OUT[0] - OUT[1], far = ok(x + nx * k, z + nz * k) ? k : 0; return look({ x: x + nx * far, z: z + nz * far, yaw: atan2(nx, nz) }, hits);
  }
  return null;
}

const known = new Map();
export function doorway(base, fresh = false) {
  const g = globalThis.__game, S = g?.streamer, C = S?.collider; if (!base || !C?.hits || !C.push) return null;
  const key = base.x + ',' + base.z, was = known.get(key); if (was && !fresh) return { ...was };
  const p = { x: 0, z: 0 }, hits = (x, z, r) => { p.x = x; p.z = z; return C.hits(p, r); };
  // 문을 그려 둔 건물이면 그 문 앞 (dispatch.doors.entrance: { x, z, nx, nz, yaw }, 문 바로 밖)
  const E = g.traffic?.dispatch?.doors?.entrance?.(base);
  if (E) { const k = OUT[0] - OUT[1], far = hits(E.x + E.nx * k, E.z + E.nz * k, .5) ? 0 : k, d = look({ x: E.x + E.nx * far, z: E.z + E.nz * far, yaw: E.yaw ?? atan2(E.nx, E.nz) }, hits); known.set(key, d); return { ...d }; }
  const wall = (x, z) => { p.x = x; p.z = z; return C.hits(p, .05, null) ? C.push(p, .05)?.b?.pts || null : null; };
  const d = doorOf(base, { hits, wall, road: (x, z) => S.nearestRoad?.(x, z, 260), lane: (x, z) => !!C.inTrafficLane?.(x, z, g.heightAt(x, z)) });
  if (d) known.set(key, d); const at = d || was; return at ? { ...at } : null;
}
