// 비행기, 헬리콥터, 여객기의 충돌: 동체, 날개 끝, 로터, 꼬리, 엔진 자리마다 원을 두고 건물, 다리, 배에 부딪히는지 본다.
// 자동차는 원 하나로 충분하지만 날개가 긴 기체는 끝이 벽에 걸리면 돌아가므로 부딪힌 자리의 팔 길이로 회전을 준다(평면 강체, 벽은 움직이지 않음).
// 자리 = [옆 m, 높이 m, 앞 m, 반지름 m, 날개인가]. 크기는 public/craft/*.bin 형상에서 쟀다(tests/aircraft-contacts.mjs 가 대조한다).
// 단순화: 날개와 로터는 가로등 같은 길가 소품에 걸리지 않는다(동체만 부딪힌다). 부서진 날개의 양력 손실은 없다.
const { abs, min, max, hypot, sin, cos, ceil, exp } = Math;

const both = (x, y, z, r) => [[x, y, z, r, 1], [-x, y, z, r, 1]];
export const HULLS = {
  plane_4s: { points: [[0, .75, 0, .65], [0, .85, 3.5, .5], [0, 1.2, -3.6, .5], ...both(5.2, 2.25, .7, .3), ...both(2.8, 2.2, .7, .5)], gear: 5, smoke: [0, 1.2, 3] },
  heli: { points: [[0, .7, .6, 1.2], [0, .8, -1.8, 1.1], [0, 1.9, -7.3, .7], ...both(4.4, 3.25, 0, 1), [0, 3.25, 4.4, 1, 1], [0, 3.25, -4.4, 1, 1]], gear: 2.5, smoke: [0, 2.8, -1] },
  airliner: { points: [[0, 2.4, 0, 2], [0, 2.4, 7, 2], [0, 2.4, 14, 2], [0, 2.6, 19.4, 1.5], [0, 2.4, -7, 2], [0, 2.8, -14, 1.8], [0, 5, -20.5, 1.2], [0, 10.6, -22, .5],
    ...both(17.3, 6, -6.6, .6), ...both(12, 4, -4.5, 1), ...both(5.75, 1, 5.5, 1.2), ...both(5.8, 5.4, -21.4, .5)], gear: 4, smoke: [5.75, 1.8, 5] },
};
// 땅에 닿는 자리 [옆, 높이, 앞]: wheels 는 바퀴(스키드), low 는 닿으면 안 되는 동체 밑, 기수, 꼬리, 날개 끝, 엔진, 로터의 아래쪽. 형상에서 쟀다
const pair = (x, y, z) => [[x, y, z], [-x, y, z]];
export const UNDER = {
  plane_4s: { wheels: [...pair(1.25, 0, 1.02), [0, 0, 2.9]], low: [[0, .22, 3.9], [0, .56, 1.1], [0, 1, -4.1], ...pair(5.5, 2.14, 1.2)] },
  heli: { wheels: [...pair(1.09, 0, 2.2), ...pair(1.09, 0, -1.2)], low: [[0, .64, 2.9], [0, .43, -.5], [0, .96, -7.3], ...pair(5.4, 3.2, 0), [0, 3.2, 5.4]] },
  airliner: { wheels: [...pair(3.4, 0, -.97), [0, 0, 15.4]], low: [[0, 2.36, 21], [0, 1.5, -1.3], [0, 2.64, -15.2], [0, 4.18, -20.8], ...pair(5.9, .5, 5.5), ...pair(17, 3.83, -4.1)] },
};
const RUN_ON = 18; // 헬기 스키드로 미끄러지며 내릴 수 있는 앞 속도 m/s(약 35 kt, 추정)
const REACH = 700; // 지면 위 이 높이부터는 부딪힐 건물이 없다

export function createContacts(coll) {
  const q = { x: 0, z: 0 }, at = [0, 0, 0], hit = { closing: 0, nx: 0, nz: 0 };
  let clear = null, hull = null, lx = NaN, lz = NaN;
  // 기체 좌표의 자리를 월드 방향으로(회전 순서는 그리기와 같다: 방위, 기수, 기울기)
  function place(c, [s, h, f], roll) {
    const cr = cos(roll), sr = sin(roll), p = c.pitch || 0, x = s * cr - h * sr, y0 = s * sr + h * cr;
    const z = y0 * sin(p) - f * cos(p), cy = cos(c.yaw), sy = sin(c.yaw);
    at[0] = x * cy + z * sy; at[1] = y0 * cos(p) + f * sin(p); at[2] = z * cy - x * sy;
  }
  // 자리들 가운데 땅속으로 가장 깊이 들어간 깊이와 자리
  const deep = { d: 0, p: null };
  function deepest(c, list, roll, heightAt) {
    deep.d = -Infinity;
    for (const p of list) {
      place(c, p, roll);
      const d = heightAt(c.pos.x + at[0], c.pos.z + at[2]) - c.pos.y - at[1];
      if (d > deep.d) { deep.d = d; deep.p = p; }
    }
    return deep.d;
  }
  let scraping = 0;
  /**
   * 바퀴가 아닌 곳이 땅에 닿았는지 본다. 바퀴보다 동체가 땅에 더 깊으면 부딪힌 것이다.
   * 닿은 쪽이 들리도록 자세를 되돌리고 그쪽으로 끌리며 돈다. 처음 닿으면 { imp m/s }, 끌리는 동안은 { drag } 를, 아니면 null 을 돌려준다
   */
  function scrape(c, id, dt, heightAt) {
    const U = UNDER[id], v = abs(c.speed);
    scraping = max(0, scraping - dt);
    if (!(c.agl < 12) || !(c.pitch || c.roll || v > 2)) return null;
    const wheel = max(0, deepest(c, U.wheels, -(c.roll || 0), heightAt));
    if (deepest(c, U.low, -(c.roll || 0), heightAt) <= wheel + .02) return null;
    const p = deep.p, first = !scraping, sink = max(0, -(c.vy || 0));
    scraping = .35;
    for (let i = 0; i < 12 && deepest(c, U.low, -(c.roll || 0), heightAt) > max(0, deepest(c, U.wheels, -(c.roll || 0), heightAt)); i++) {
      if (p[0]) c.roll = (c.roll || 0) * .8; else c.pitch = (c.pitch || 0) * .8;
    }
    if (p[0]) c.spin = max(-1.6, min(1.6, (c.spin || 0) - Math.sign(p[0]) * v * .9 * dt - (first ? Math.sign(p[0]) * min(.5, v * .012) : 0)));
    c.speed *= exp(-.8 * dt);
    // 꼬리는 스치는 정도, 기수와 날개는 땅을 파고든다(비율은 추정)
    const bite = p[0] || p[2] > 0 ? .3 : .12;
    return first ? { imp: sink + v * bite, drag: 0 } : { imp: 0, drag: v * bite * 2.2 * dt };
  }
  function probe(c, pt, roll) {
    place(c, pt, roll);
    const x = q.x = c.pos.x + at[0], z = q.z = c.pos.z + at[2], y = c.pos.y + at[1], props = coll.propObstacles;
    if (pt[4]) coll.propObstacles = null;
    // 지붕 위에 있으면 기울어 내려간 끝이 그 지붕 옆면에 걸리지 않는다
    const h = coll.push(q, pt[3], y, max(y, c.pos.y));
    if (pt[4]) coll.propObstacles = props;
    if (!h) return null;
    hit.b = h.b; hit.nx = h.nx; hit.nz = h.nz; hit.dx = q.x - x; hit.dz = q.z - z;
    return hit;
  }
  /**
   * 수평으로 dt초 움직이며 부딪힌다. c.speed 와 c.kickX, c.kickZ, c.spin 을 고치고, 가장 세게 부딪힌 { closing m/s, nx, nz, b 부딪힌 것 } 또는 null 을 돌려준다.
   * 부르거나 순간이동한 자리에서 이미 벽과 겹친 날개는 한 번 빠져나올 때까지 보지 않는다(좁은 길에 불러도 갇히지 않게)
   */
  function move(c, id, dt, roll, ground) {
    const H = HULLS[id], fx = -sin(c.yaw), fz = -cos(c.yaw);
    let vx = fx * c.speed + (c.kickX || 0), vz = fz * c.speed + (c.kickZ || 0), best = null;
    if (!coll?.push || c.pos.y > ground + REACH) { c.pos.x += vx * dt; c.pos.z += vz * dt; lx = NaN; return null; }
    if (hull !== H || !(hypot(c.pos.x - lx, c.pos.z - lz) < 30)) {
      hull = H; coll.push(c.pos, H.points[0][3], c.pos.y + H.points[0][1]);
      clear = H.points.map(p => !probe(c, p, roll));
    }
    const n = min(64, max(1, ceil(hypot(vx, vz) * dt / .8))), h = dt / n, k2 = (H.points.reduce((m, p) => max(m, abs(p[0])), 0) ** 2 + H.points.reduce((m, p) => max(m, abs(p[2])), 0) ** 2) / 3;
    let spin = c.spin || 0, struck = false;
    for (let i = 0; i < n; i++) {
      const ox = c.pos.x, oz = c.pos.z;
      c.pos.x += vx * h; c.pos.z += vz * h;
      for (let j = 0; j < H.points.length; j++) {
        const p = H.points[j], o = probe(c, p, roll);
        if (!clear[j]) { clear[j] = !o; continue; }
        if (!o) continue;
        const { nx, nz, dx, dz, b } = o, arm = at[2] * nx - at[0] * nz, closing = -(vx * nx + vz * nz + spin * arm);
        // 얇은 벽 너머나 큰 구조물 한가운데로 밀려나지 않고 부딪히기 전 자리로 돌아간다
        if (hypot(dx, dz) > p[3] * 2 + 1) { c.pos.x = ox; c.pos.z = oz; } else { c.pos.x += dx; c.pos.z += dz; }
        if (closing <= 0) continue;
        const push = (closing > 1 ? 1.2 : 1) * closing / (1 + arm * arm / k2);
        vx += nx * push; vz += nz * push; spin = max(-2.5, min(2.5, spin + push * arm / k2)); struck = true;
        const force = closing * (p[4] ? .6 : 1);
        if (!best || force > best.closing) best = { closing: force, nx, nz, b };
      }
    }
    if (struck) {
      c.speed = vx * fx + vz * fz; c.spin = spin;
      c.kickX = vx - fx * c.speed; c.kickZ = vz - fz * c.speed;
    }
    lx = c.pos.x; lz = c.pos.z;
    return best;
  }
  return { move, scrape };
}

/** 옆으로 밀린 속도와 도는 속도를 줄인다: 하늘에서는 천천히, 땅에서는 바퀴와 바닥 마찰로 빨리 */
export function settle(c, dt, air) {
  if (c.spin) { c.yaw += c.spin * dt; c.spin = abs(c.spin) < .01 ? 0 : c.spin * exp(-(air ? 1.4 : 3) * dt); }
  if (c.kickX || c.kickZ) {
    const v = hypot(c.kickX, c.kickZ), k = air ? exp(-.9 * dt) : max(0, 1 - 6 * dt / v);
    if (v * k < .05) c.kickX = c.kickZ = 0; else { c.kickX *= k; c.kickZ *= k; }
  }
}

/** 땅에 닿는 세기(m/s): 내려가는 속도와 비탈로 달려드는 속도를 땅의 기울기에 수직으로 잰 값. 한쪽만 솟은 턱은 비탈로 보지 않는다 */
export function touchdown(c, heightAt, g) {
  const f = c.speed < 0 ? -1 : 1, dx = -sin(c.yaw) * 8 * f, dz = -cos(c.yaw) * 8 * f;
  const a = (heightAt(c.pos.x + dx, c.pos.z + dz) - g) / 8, b = (g - heightAt(c.pos.x - dx, c.pos.z - dz)) / 8, m = a * b <= 0 ? 0 : abs(a) < abs(b) ? a : b;
  return max(0, (abs(c.speed) * m - (c.vy || 0)) / hypot(1, m));
}

/** 헬기가 너무 빨리 앞으로 가며 내려앉은 세기(m/s) */
export const runOn = v => max(0, abs(v) - RUN_ON) * .5;

/** 조종하는 사람이 없는 기체: 앞으로 가던 속도로 포물선을 그리며 떨어진다. 땅에 닿으면 부딪힌 세기(m/s)를 돌려준다 */
export function fall(c, dt, heightAt, plane, coll, id) {
  const g0 = heightAt(c.pos.x, c.pos.z);
  c.vy = max(-70, (c.vy || 0) - 9.81 * dt);
  const x = c.pos.x, z = c.pos.z; c.pos.x += (c.kickX || 0) * dt; c.pos.z += (c.kickZ || 0) * dt;
  if ((c.kickX || c.kickZ) && coll?.push?.(c.pos, max(...HULLS[id].points.map(p => p[2])), c.pos.y + 1)) { c.pos.x = x; c.pos.z = z; c.kickX = c.kickZ = 0; } // 벽에 막히면 그 앞에서 곧장 떨어진다
  const g = max(g0 - 1e-6, heightAt(c.pos.x, c.pos.z));
  c.pos.y += c.vy * dt;
  if (c.pos.y > g) {
    if (c.vy < -3) { c.pitch = max(plane ? -.9 : -.35, (c.pitch || 0) - .35 * dt); c.roll = (c.roll || 0) + .25 * dt; }
    return 0;
  }
  const imp = hypot(c.kickX || 0, c.vy, c.kickZ || 0);
  c.pos.y = g; c.vy = c.kickX = c.kickZ = c.spin = 0; c.pitch = 0; c.roll = c.wrecked ? .12 : 0;
  return max(imp, 1e-3);
}
