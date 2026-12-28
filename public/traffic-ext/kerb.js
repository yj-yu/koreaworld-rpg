// 출동한 긴급차가 서기 직전에 길가로 붙는다 (번들 밖 모듈, dispatch.js가 부른다).
// 예전에는 길가 차로가 차 있으면 안쪽 차로에 선 채로 사람을 내려 뒤가 모두 막혔다(서울 8곳에서 잰 218대 가운데 85대).
// 이제는 사이렌을 끄고(비켜 서 있던 차들이 떠나 길가가 빈다) 앞이나 뒤의 빈 길가로 S자로 붙어 선다. 뒤로 넣는 평행 주차도 한다.
// 길가 줄이 꽉 차 있으면 그 줄의 차들이 앞뒤로 조금씩 움직여 한 대 자리를 낸다.
// 자리가 나지 않으면 WAIT초까지만 기다린다. 대원이 먼저 내려도 되는 출동(o.early)은 바로 사람을 내리고, 차는 LONG초까지 자리를 찾는다.
// 근거: 도로교통법 제34조(차를 세울 때는 차도의 오른쪽 가장자리에). 기다리는 시간, 여유, 빠르기는 추정이다.
//
//   const kerb = createKerb(c, by)      by: bypass.js (둘레의 차체와 사람, 길을 따라 모는 일)
//   kerb.begin(run) -> 길가에서 떨어져 섰으면 true: 이제부터 매 프레임 step
//   kerb.step(run, dt) -> 끝났으면(붙었거나 자리가 없으면) false
//   tuckPath(o)                          길가 자리와 거기까지의 길 찾기만. 시험에서 바로 부른다
import { gap, turning } from './bypass.js';
const { min, max, abs, hypot, sqrt, ceil } = Math;
export const CLOSE = .5;          // 길가에서 이 안이면(m) 붙은 것으로 친다
const WAIT = 14, LONG = 60, AGAIN = .35;      // 자리가 나기를 기다리는 시간, 다시 찾는 사이(초)
const AHEAD = 44, BEHIND = 22;    // 앞뒤로 찾는 거리(m)
const ROW = 48, TIGHT = .6, ROLL = 1.1; // 자리를 내주는 차들: 앞뒤 거리(m), 앞차와 남기는 틈(m), 빠르기(m/s)
const CAR = .25;                  // 다른 차체와 두는 여유(m)

/** 길 위의 자리 (s, lo)에서 길가 자리까지.
 *  o: { s, lo, len, wid, from, to 설 수 있는 s의 범위, kerb(s) 길가에 붙은 lo, inner(s) 가장 왼쪽 lo, at(s) -> [x, z, tx, tz], cars [[x, z, tx, tz, len, wid]], dots [[x, z, r]], cost(s, x, z) 그 자리의 벌점(Infinity 못 섬) }
 *  -> [{ x, z, tx, tz, d 앞 1 뒤 -1, w: false, s }] 또는 null */
export function tuckPath(o) {
  const { s: s0, lo: lo0, len, wid, cars, dots, rear = 0 } = o, R = turning(len), goals = [];
  const pose = (s, lo, k) => { const [x, z, tx, tz] = o.at(s), n = hypot(1, k); return [x - tz * lo, z + tx * lo, (tx - tz * k) / n, (tz + tx * k) / n]; };
  const reach = (p, length = len) => { let g = Infinity; for (const q of cars) if (abs(q[0] - p[0]) + abs(q[1] - p[1]) < 24) g = min(g, gap(...p, length, wid, ...q) - CAR);
    for (const q of dots) { const dx = q[0] - p[0], dz = q[1] - p[1]; g = min(g, hypot(max(0, abs(dx * p[2] + dz * p[3]) - length / 2), max(0, abs(dx * p[3] - dz * p[2]) - wid / 2)) - q[2]); } return g; };
  if (o.approach?.some(p => reach([p.x, p.z, p.tx, p.tz]) < 0)) return null;
  const start = reach(pose(s0, lo0, 0)); // 이미 가까운 것에는 더 다가가지 않는다
  if (o.approach && start < 0) return null; // this is the last point of a moving approach
  // Keep an already narrow parallel gap while clearing a parked vehicle.
  // Allow one micrometre for projection roundoff. The final bay still needs CAR.
  const clearance = start < -.13 && start >= .10 - CAR ? start - 1e-6 : max(-.13, min(0, start - .02));
  for (let s = max(o.from, s0 - BEHIND); s <= min(o.to, s0 + AHEAD); s += 1) {
    const [x, z, tx, tz] = pose(s, o.kerb(s), 0), c = o.cost(s, x, z);
    if (!(c < Infinity)) continue;
    // Only the final pose needs room to open the doors and roll out a
    // stretcher. When the entire kerb is full, allow treatment on foot.
    const tight = rear > 0 && reach([x - tx * rear / 2, z - tz * rear / 2, tx, tz], len + rear) < 0;
    const g = c + abs(s - s0) * .3 + (tight ? 24 : 0);
    goals.push([g, s, 1], [g + 5, s, -1]); // 뒤로 넣는 것은 앞으로 갈 데가 마땅치 않을 때
  }
  goals.sort((a, b) => a[0] - b[0]);
  for (const [, s1, dir] of goals) {
    const lo1 = o.kerb(s1); if (reach(pose(s1, lo1, 0)) < 0) continue;
    const need = max(2, sqrt(6 * abs(lo1 - lo0) * R)); // S자가 가장 급한 데서도 핸들을 다 꺾은 만큼을 넘지 않는 길이
    // 앞으로 붙거나(곧장 비스듬히, 옆의 것을 지난 다음에, 먼저 붙고 길가를 따라), 뒤로 넣거나, 앞으로 더 갔다가 뒤로 넣는다. [어디서, 어디까지, 옆으로 옮기나]
    const ways = [], d = s1 - s0;
    if (dir > 0) { if (d < need) continue; ways.push([[s0, s1, 1]]); if (d > need + 2) ways.push([[s0, s1 - need, 0], [s1 - need, s1, 1]], [[s0, s0 + need, 1], [s0 + need, s1, 0]]); }
    else if (-d >= need) { ways.push([[s0, s1, 1]]); if (-d > need + 2) ways.push([[s0, s1 + need, 0], [s1 + need, s1, 1]]); } else if (s1 + need <= o.to + 6) ways.push([[s0, s1 + need, 0], [s1 + need, s1, 1]]);
    for (const legs of ways) {
      const out = []; let ok = true, now = lo0;
      for (const [a, b, bend] of legs) {
        if (!ok) break; const n = max(1, ceil(abs(b - a) / .3)), d = b > a ? 1 : -1;
        for (let k = out.length ? 1 : 0; k <= n && ok; k++) {
          const u = k / n, s = a + (b - a) * u, lo = bend ? lo0 + (lo1 - lo0) * u * u * (3 - 2 * u) : now === lo0 ? lo0 : o.kerb(s), p = pose(s, lo, bend ? (lo1 - lo0) * 6 * u * (1 - u) / (b - a) : 0);
          if (lo < o.inner(s) - .3 || lo > o.kerb(s) + .35 && lo > lo0 + .01 || k % 2 === 0 && reach(p) < (abs(s - s0) > 1 ? clearance : min(0, start - .02))) ok = false;
          out.push({ x: p[0], z: p[1], tx: p[2], tz: p[3], d, w: false, s });
        }
        if (bend) now = lo1;
      }
      if (ok) return o.approach ? o.approach.concat(out) : out;
    }
  }
  return null;
}

export function createKerb(c, by) {
  const stats = { tried: 0, tucked: 0, left: 0, rolled: 0 };
  /** 길가에 붙은 lo. 큰길에서는 골목 어귀로 물러난 연석을 따라 들어가지 않게 앞뒤 15 m까지 본다 (src/traffic/index.js kerbSide와 같다) */
  const kerbAt = (e, s, len, wid) => { let r = Infinity; for (const d of [-.5, -.25, 0, .25, .5, -1, 1]) r = min(r, c.laneRight(e, max(0, min(e.L, s + (abs(d) < 1 ? d * len : d * (e.ly ? len / 2 : 15)))))); return r - wid / 2 - .3; };
  const off = ag => max(0, kerbAt(ag.edge, ag.motion[0], ag.len, ag.wid) - ag.lo);
  // An early crew may get out while the vehicle is stopped halfway
  // round an alley turn. Only resume ordinary quadratic turns, after
  // entering the destination edge. Other curves use a different clock.
  function leavingTurn(ag, o) {
    const cv = ag.cv;
    return o.early && ag.edge.ly && cv[7] && !cv[8] && !cv[13] &&
      !cv[14] && !cv.distances && cv[6] > ag.motion[0] && cv[6] < ag.edge.L - ag.len;
  }
  function begin(run) {
    const { ag, o } = run, e = ag.edge;
    if (o.lane || !c.laneRight || !e || e.dead || e.ys || e.ring || ag.yard || ag.cv && !leavingTurn(ag, o) || !(ag.lo === ag.lo) || off(ag) <= CLOSE) return false;
    stats.tried++; run.tuck = { t: 0, next: 0, cut: ag.motion[0] + sqrt(6 * off(ag) * turning(ag.len)) * .6 }; ag.quiet = run.quiet = true; ag.sig = 2; ag.motion[1] = 0; return true;
  }
  function find(run) {
    const { ag, o } = run, m = ag.motion, e = ag.edge, h = ag.len / 2, o4 = [0, 0, 0, 0], along = o.along || 0;
    const at = s => { o4[0] = s; c.sample(e, o4, o4); return [...o4]; }, line = e.el >= 0 ? e.sr ?? 12 : 0;
    const cost = (s, x, z) => {
      if (hypot(run.x - x, run.z - z) < (o.min || 0) || o.ok && !o.ok(e, s, x, z, o4[2], o4[3])) return Infinity;
      const q = at(s), f = (run.x - x) * q[2] + (run.z - z) * q[3];
      return abs(f - along) * .5 + max(0, hypot(run.x - x, run.z - z) - 30) + (e.L - s - h < line ? 8 : 0); // 정지선 너머는 되도록 비운다
    };
    // Allow for the bed and its handler (metres, estimated). The actual
    // clearance check in ambulance.js still decides whether to unload.
    const rear = run.kind === 'ambulance' && !run.carry ? 3.5 : 0;
    const kerb = s => kerbAt(e, s, ag.len, ag.wid), inner = s => c.laneMin(e, ag.wid, s);
    const bay = { rear, len: ag.len, wid: ag.wid, to: e.L - h - 2, kerb, inner, at, cost,
      cars: by.bodies(ag, AHEAD + 14, true), dots: by.around(ag, AHEAD + 8) };
    const cv = ag.cv;
    if (!cv) return tuckPath({ ...bay, s: m[0], lo: ag.lo, from: h + 2 });

    // When a crew gets out during a turn, m[0] is the turn clock, not
    // a point on the alley. Start at the actual vehicle and keep moving
    // forwards at least to the exit. Check the entire curve and bay.
    const exit = cv[6], [x, z, tx, tz] = at(exit);
    const lo = (cv[5] - z) * tx - (cv[4] - x) * tz;
    if (lo < inner(exit) || lo > kerb(exit)) return null;
    function arrive(s, side, cx, cz, wide = false) {
      const endX = x + (s - exit) * tx - tz * side, endZ = z + (s - exit) * tz + tx * side;
      const n = ceil(2 * max(hypot(cx - m[4], cz - m[6]), hypot(endX - cx, endZ - cz)) / .3);
      const approach = [];
      for (let k = 0; k < n; k++) {
        const t = k / n, a = 1 - t;
        const dx = a * (cx - m[4]) + t * (endX - cx), dz = a * (cz - m[6]) + t * (endZ - cz);
        const l = hypot(dx, dz);
        if (l < .01 || dx * tx + dz * tz < 0) return null;
        const px = a*a*m[4] + 2*a*t*cx + t*t*endX, pz = a*a*m[6] + 2*a*t*cz + t*t*endZ;
        if (wide) {
          // Allow for the front corner swinging towards the far kerb.
          const station = exit + (px - x) * tx + (pz - z) * tz;
          const offset = (pz - z) * tx - (px - x) * tz;
          const along = (dx * tx + dz * tz) / l, across = (dz * tx - dx * tz) / l;
          const front = station + h * along + ag.wid / 2 * across;
          const corner = offset - h * abs(across) - ag.wid / 2 * along;
          // laneMin already reserves 30 cm. Keep at least 5 cm even
          // at the tip of the bumper where it swings out the most.
          if (station < 0 || !straight(station) || !straight(front) ||
              corner < max(inner(station), inner(front)) - ag.wid / 2 - .25) return null;
        }
        approach.push({ x: px, z: pz, tx: dx/l, tz: dz/l, d: 1, w: false, s: m[0] + t * (s - m[0]) });
      }
      return tuckPath({ ...bay, s, lo: side, approach, from: s });
    }
    const u = (exit - m[0]) / (2 * exit);
    const normal = arrive(exit, lo, x - tz * lo + u * (cv[2] - cv[4]), z + tx * lo + u * (cv[3] - cv[5]));
    if (normal) return normal;

    // Someone may be standing just inside a right turn. On a straight
    // alley only, try a wider entry before moving over. Equal tangent
    // lengths give a quadratic whose tightest turn is at its midpoint.
    const sin = m[8] * tx - m[7] * tz, cos = m[7] * tx + m[8] * tz;
    const side = inner(exit) + .2;
    if (!(sin < -.1 && cos > 0 && side < lo)) return null;
    const d = (side - ((m[6] - z) * tx - (m[4] - x) * tz)) / sin;
    const s = exit + (m[4] - x) * tx + (m[6] - z) * tz + d * (1 + cos);
    if (s < exit || s > exit + h || s >= e.L - ag.len ||
        2 * d * ((1 + cos) / 2) ** 1.5 < -sin * turning(ag.len)) return null;
    function straight(station) {
      const [px, pz, ax, az] = at(station);
      return ax * tx + az * tz >= .99999 && hypot(px - x - tx * (station - exit), pz - z - tz * (station - exit)) <= .01;
    }
    if (!straight(s) || side < inner(s) || side > kerb(s)) return null;
    return arrive(s, side, m[4] + d * m[7], m[6] + d * m[8], true);
  }
  /** 길가 줄이 꽉 차 있다: cut보다 앞의 차들은 앞으로, 뒤의 차들은 뒤로 조금씩 붙어 그 사이에 한 대 자리를 낸다 */
  function shuffle(run, dt) {
    const { ag } = run, m = ag.motion, e = ag.edge, T = run.tuck, strip = kerbAt(e, m[0], ag.len, ag.wid) - ag.wid / 2 - .2, L = c.agents.filter(a => a !== ag && a.active && a.edge === e && !a.yard && !a.cv && !a.em && !a.towed && !a.skid && a.condition !== 0 && a !== c.rider?.() && a.motion[1] < .3 && abs(a.motion[0] - m[0]) < ROW && a.lo + a.wid / 2 > strip);
    if (!L.length) return;
    const all = by.bodies(ag, ROW + 16, true).concat([[m[4], m[6], m[7], m[8], ag.len, ag.wid]]), people = by.around(ag, ROW + 8), line = e.el >= 0 ? e.L - (e.sr ?? 12) : e.L - 1;
    for (const a of L.sort((p, q) => q.motion[0] - p.motion[0])) {
      const q = a.motion, d = q[0] > T.cut ? 1 : -1; if (d > 0 ? q[0] + a.len / 2 > line - .3 : q[0] - a.len / 2 < 2) continue;
      const x = q[4] + q[7] * d * TIGHT, z = q[6] + q[8] * d * TIGHT, body = [x, z, q[7], q[8], a.len, a.wid], was = [q[4], q[6], q[7], q[8], a.len, a.wid];
      if (all.some(b => abs(b[0] - q[4]) + abs(b[1] - q[6]) > .05 && abs(b[0] - x) + abs(b[1] - z) < 26 && gap(...body, ...b) < min(.08, gap(...was, ...b) - .02))) continue;
      if (people.some(p => { const dx = p[0] - x, dz = p[1] - z; return (dx * q[7] + dz * q[8]) * d > 0 && abs(dx * q[7] + dz * q[8]) < a.len / 2 + p[2] && abs(dx * q[8] - dz * q[7]) < a.wid / 2 + p[2] - .3; })) continue;
      q[0] += d * ROLL * dt; stats.rolled += ROLL * dt;
    }
  }
  function step(run, dt) {
    const { ag, o } = run, T = run.tuck; if (!T) return false; T.t += dt; ag.sig = 2;
    if (ag.yard) return true; T.slot = null;
    if (!ag.edge || ag.edge.dead || off(ag) <= CLOSE) { if (off(ag) <= CLOSE) stats.tucked++; run.tuck = null; return false; }
    if (T.t > (o.early ? LONG : WAIT)) { stats.left++; run.tuck = null; return false; }
    if (!ag.cv && T.t > .6) shuffle(run, dt);
    if (T.t < T.next) return true; T.next = T.t + AGAIN;
    const P = find(run); if (P) { by.follow(run, P); T.slot = P.at(-1).s; }
    return true;
  }
  return { begin, step, off, stats };
}
