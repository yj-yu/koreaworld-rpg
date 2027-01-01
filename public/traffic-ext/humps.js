// 번들 밖 모듈(public/app-ext/fleet.js 와 autopilot.js 가 부름): 과속방지턱(props-ext/speed-humps.js)을 바퀴가 실제로 밟게 한다.
// 그려진 턱의 줄 [x, 도로 y, z, 방향, 폭, 가로 기울기, 세로 기울기]에서 높이만 다시 셈한다. 모양(길이, 높이)은 그리는 쪽과 같은 값이다.
const { abs, min, max, sin, cos, hypot, floor } = Math;
export const HUMP_LEN = 3.6, HUMP_H = .1;
// 자동 주행이 넘는 빠르기 m/s. 둥근 턱(3.6 m, 10 cm)은 30 km/h 구역을 위한 것이라 승용차 25, 버스와 트럭 20 km/h로 둔다(추정)
export const HUMP_SPEED = 25 / 3.6, HUMP_SPEED_BIG = 20 / 3.6;
const AHEAD = 120, MOVE = 15, EVERY = 1000;

/** 턱 하나가 그 자리의 노면을 들어 올리는 높이(m) */
export function humpLift(row, x, z) {
  const [hx, , hz, yaw, w] = row, dx = x - hx, dz = z - hz, s = sin(yaw), c = cos(yaw);
  const f = 2 * (dx * s + dz * c) / HUMP_LEN, side = abs(dx * c - dz * s) / w;
  if (abs(f) >= 1 || side >= .5) return 0;
  return HUMP_H * (1 - f * f) * min(1, (.5 - side) / .06);
}

const made = new WeakMap();
/** 장면마다 하나. 달리는 차 둘레의 턱만 들고 있는다 */
export function humpsOf(scene, now = () => performance.now()) {
  let H = made.get(scene);
  if (H) return H;
  let rows = [], cx = NaN, cz = NaN, t = -Infinity;
  H = {
    /** 둘레 120 m의 턱. 15 m를 가거나 1초가 지나면 다시 모은다(새로 온 땅의 턱까지) */
    near(x, z) {
      const all = scene.userData?.speedHumpRows, n = now();
      if (!all) return rows.length ? (rows = []) : rows;
      if (n - t < EVERY && hypot(x - cx, z - cz) < MOVE) return rows;
      cx = x; cz = z; t = n; rows = [];
      for (let a = floor((x - AHEAD) / 500); a <= floor((x + AHEAD) / 500); a++) for (let b = floor((z - AHEAD) / 500); b <= floor((z + AHEAD) / 500); b++)
        for (const r of all(a, b) || []) if (hypot(r[0] - x, r[2] - z) < AHEAD) rows.push(r);
      return rows;
    },
    /** 그 자리에서 노면이 올라온 높이. y는 차의 높이(위아래로 겹친 길을 가린다) */
    lift(x, z, y) {
      let h = 0;
      for (const r of rows) if (abs(r[0] - x) < 9 && abs(r[2] - z) < 9 && abs(r[1] - y) < 2) h = max(h, humpLift(r, x, z));
      return h;
    },
  };
  made.set(scene, H);
  return H;
}

/** 가는 길의 점(rx, rz, 차 가운데부터 step 간격)에 걸리는 턱까지 앞바퀴의 거리. 타고 있는 동안은 0, 없으면 null */
export function humpAhead(rows, rx, rz, ns, step, { x, y, z }, axle) {
  let best = null;
  for (const r of rows) {
    if (abs(r[1] - y) > 4) continue; // 다리 아래 골목의 턱
    const s = sin(r[3]), c = cos(r[3]), hits = (px, pz, reach) => {
      const dx = px - r[0], dz = pz - r[2];
      return abs(dx * s + dz * c) < reach && abs(dx * c - dz * s) < r[4] / 2;
    };
    if (hits(x, z, HUMP_LEN / 2 + axle)) return 0;
    for (let k = 0; k < ns; k++) if (hits(rx[k], rz[k], HUMP_LEN / 2 + step / 2)) { const d = max(0, k * step - axle - step / 2); if (best == null || d < best) best = d; break; }
  }
  return best;
}
