// 보복 운전: 치고 달아난 플레이어를 화난 운전자가 전속력으로 쫓아와 들이받는다 (번들 밖 모듈, accident.js가 부른다)
// 차로를 벗어나 직접 몬다: 교통이 ag.yard가 있는 차를 dispatch.js yardStep으로 넘기고, 거기서 hunt.drive를 부른다.
// 플레이어가 지나간 자리를 그대로 따라가므로 건물을 뚫지 않고, 가까워지면 바로 겨눈다. 조향은 순찰차(pursuit.js drive)와 같은 운동학 근사다.
// 최고 속력, 가속, 포기하는 거리와 시간, 들이받는 횟수는 추정이다.
//
//   const h = createHunt(c, ag);   c: dispatch.js가 서비스에 주는 것(coll, surf, draw, obs, eachNear, laneOffset, laneCount)
//   h.track(P, dt)                 매 프레임 플레이어 자리. h.on이면 차가 쫓는다
//   h.begin()  h.hit()  h.pull()   쫓기 시작, 한 번 들이받음, 곁에 세움
//   h.done                         'rammed' 들이받고 물러남 | 'lost' 놓침 | 'stopped' 플레이어 곁에 섰다
//   h.leave()                      가까운 차로로 돌려보낸다. h.dispose(): 바로 끝
const { min, max, abs, sin, cos, atan2, hypot, sqrt, PI, round } = Math;
export const TOP = 42, FAST = 32, EXTRA = 9, GAS = 5, BRAKE = 9, GRIP = 9.5; // 최고 속력, 멀리서 쫓을 때, 플레이어보다 더 내는 속력(m/s), 가속, 감속, 옆 가속(m/s²)
export const RAMS = 2, GIVE_UP = 230, LONG = 50;                  // 들이받는 횟수, 놓친 거리(m), 쫓는 시간(초)
const STEP = 2.5, wrap = a => a - round(a / (2 * PI)) * 2 * PI;

export function createHunt(c, ag) {
  const trail = [], probe = { x: 0, z: 0 }, me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, v: 0, seen: false };
  const h = { spawn: ag.spawnN, on: false, t: 0, rams: 0, still: 0, done: null, d: 0, wait: 0, swerve: 0, look: 0, out: 0, stuck: 0, back: 0, to: null, trail, drive };
  const wall = (x, z, y) => { probe.x = x; probe.z = z; return !!c.coll?.push?.(probe, ag.wid * .5, y + .6); };

  h.track = (P, dt) => {
    if (me.seen && dt) { const k = min(1, dt * 5); me.vx += ((P.x - me.x) / dt - me.vx) * k; me.vz += ((P.z - me.z) / dt - me.vz) * k; }
    me.x = P.x; me.y = P.y; me.z = P.z; me.v = hypot(me.vx, me.vz); me.seen = true;
    const l = trail.at(-1); if (!l || hypot(l[0] - P.x, l[1] - P.z) > STEP) { trail.push([P.x, P.z, P.y]); if (trail.length > 400) trail.shift(); }
    if (!h.on || h.done) return;
    h.t += dt; h.wait -= dt; h.d = hypot(P.x - ag.motion[4], P.z - ag.motion[6]); h.still = me.v < 1 ? h.still + dt : 0;
    if (h.still > 1.2 && h.d < 13 && ag.motion[1] < 1.5) h.done = 'stopped';
    else if (h.rams >= RAMS) h.done = 'rammed';
    else if (h.d > GIVE_UP || h.t > LONG) h.done = h.rams ? 'rammed' : 'lost';
  };
  h.begin = () => { h.on = true; h.t = 0; ag.yard = h; ag.fr = 1; ag.hl = null; ag.motion[2] = 0; };
  h.hit = () => { if (h.on && !h.done && h.wait <= 0) { h.rams++; h.wait = 2.5; } }; // 한 번 붙은 채 여러 번 닿는 것은 한 번으로 친다
  h.dispose = () => { h.on = false; if (ag.yard === h) { ag.yard = null; ag.fr = 0; ag.sa = 0; } };
  h.leave = () => { h.on = false; h.out = .001; };

  // 갈 자리: 가깝고 높이가 같으면 앞질러 겨누고, 멀면 지나간 자리를 따라간다
  function aim(x, z, y, v) {
    const d = hypot(me.x - x, me.z - z), ahead = min(1, d / max(12, v + me.v));
    if (d < 24 && abs(me.y - y) < 2.5) return [me.x + me.vx * ahead, me.z + me.vz * ahead, true];
    const reach = 7 + v * .55; while (trail.length > 1 && hypot(trail[0][0] - x, trail[0][1] - z) < reach) trail.shift();
    return trail.length ? [trail[0][0], trail[0][1], false] : [me.x, me.z, false];
  }
  /** 가까운 차로: 가는 쪽이 맞고 찻길 안일 때만. 옆으로 튀지 않게 지금 있는 옆 자리(lo)를 그대로 물려준다 */
  function rejoin(m) {
    let best = null, bd = Infinity, td = Infinity; h.to = null;
    c.eachNear?.(m[4], m[6], e => {
      const p = e.pts; if (e.dead || !p || e.ys) return;
      for (let j = 0; j + 3 < p.length; j += 2) {
        const ax = p[j + 2] - p[j], az = p[j + 3] - p[j + 1], L = hypot(ax, az) || 1, tx = ax / L, tz = az / L, dx = m[4] - p[j], dz = m[6] - p[j + 1], s = dx * tx + dz * tz, lo = dz * tx - dx * tz;
        if (s < 0 || s > L) continue;
        if (abs(lo) < td && tx * m[7] + tz * m[8] > -.2) { td = abs(lo); const k = 14, o = c.laneOffset(e, 0, ag.wid, s); h.to = [p[j] + tx * (s + k) - tz * o, p[j + 1] + tz * (s + k) + tx * o]; } // 돌아갈 쪽
        if (tx * m[7] + tz * m[8] < .9 || abs(lo) > e.w / 2 + 1 || abs(lo) >= bd) continue;
        bd = abs(lo); best = [e, e.cumLen[j >> 1] + s, lo];
      }
    });
    if (!best) return false;
    const [e, s, lo] = best; let lane = 0, near = Infinity;
    for (let i = 0; i < c.laneCount(e); i++) { const d = abs(c.laneOffset(e, i, ag.wid, s) - lo); if (d < near) { near = d; lane = i; } }
    m[0] = max(0, min(e.L, s)); ag.edge = e; ag.lane = lane; ag.lo = lo;
    ag.nf = ag.nx = ag.n2 = ag.n2e = ag.cv = ag.shiftE = ag.otE = ag._pE = null; ag.turn = ag.pt = ag.swT = ag.stuckT = 0;
    h.dispose(); return true;
  }
  function drive(_, m, dt) {
    if (!dt) return;
    if (ag.spawnN !== h.spawn) { h.dispose(); return; } // 교통이 다른 데 다시 쓴 차
    const x = m[4], z = m[6], y = m[5], hx = m[7], hz = m[8], v = m[1];
    if (h.out) { h.out += dt; if (rejoin(m)) return; if (h.out > 14) { m[1] = 0; ag.respawn = 1; c.draw?.(ag); return; } } // 차로를 못 찾으면 서 있다가 안 보일 때 사라진다
    const [tx, tz, close] = h.out ? [h.to?.[0] ?? x + hx * 20, h.to?.[1] ?? z + hz * 20, false] : aim(x, z, y, v), d = hypot(me.x - x, me.z - z);
    let want = atan2(tx - x, tz - z), goal = h.out ? 6 : min(TOP, d > 25 ? max(FAST, me.v + EXTRA * 1.5) : max(16, me.v + EXTRA));
    if (!h.out && h.still > .4) goal = d < 9 ? 0 : min(goal, sqrt(2 * 5 * (d - 8)));      // 플레이어가 섰으면 들이받지 않고 곁에 선다
    else if (!h.out && h.wait > 0) goal = min(goal, max(4, me.v - 2));                      // 한 번 박고 나서 떨어졌다가 다시 온다
    // 다른 차와 사람은 피한다. 플레이어의 차(kind 3)만 겨눈다. 걷는 플레이어(kind 2)도 치지 않는다
    const look = 7 + v * 1.1, hw = ag.wid * .5; let dodge = 0;
    c.obs?.(x + hx * look * .5, z + hz * look * .5, look * .5 + 4, o => {
      if (o.ref === ag || abs(o.y - y) > 2.5 || o.kind === 3 && !(h.still > .4)) return;
      const ox = o.x - x, oz = o.z - z, a = ox * hx + oz * hz, l = ox * -hz + oz * hx, w = hw + (o.kind === 0 ? (o.ref?.wid || 1.9) * .5 : .6) + .6;
      if (a <= 0 || a > look || abs(l) > w) return;
      dodge += (l > 0 ? 1 : -1) * .7 * (1 - a / look);
      if (abs(l) < w - .4 && a < 4 + v * .7) { const om = o.kind === 0 && o.ref?.motion; goal = min(goal, max(0, (om ? om[1] * (om[7] * hx + om[8] * hz) : 0) + (a - 4) * .6)); }
    });
    want = wrap(want + max(-.8, min(.8, dodge)));
    if ((h.look -= dt) <= 0) { // 벽과 기둥: 막히지 않은 쪽을 고른다
      h.look = .12; h.swerve = 9; const L = 3 + min(16, v * .5), base = m[9] + max(-1.2, min(1.2, wrap(want - m[9])));
      for (const o of [0, .35, -.35, .7, -.7, 1.1, -1.1]) if (!wall(x + sin(base + o) * L, z + cos(base + o) * L, y) && !wall(x + sin(base + o) * L * .5, z + cos(base + o) * L * .5, y)) { h.swerve = o; break; }
    }
    if (h.swerve === 9) goal = min(goal, 3); else if (!(close && d < 12)) want += h.swerve;
    // 벽이나 다른 차에 코를 박고 섰다: 조금 물러나며 갈 쪽으로 머리를 돌린다
    h.stuck = !(h.back > 0) && v < 1.5 && goal > 0 && !(h.still > .4 && d < 13) ? h.stuck + dt : 0; if (h.stuck > 1.1) { h.stuck = 0; h.back = 1.5; }
    if (h.back > 0) {
      h.back -= dt; const turn = wrap(atan2(tx - x, tz - z) - m[9]), yaw = wrap(m[9] + max(-.55 * dt, min(.55 * dt, turn))), sx = sin(yaw), sz = cos(yaw), nx = x - sx * 3 * dt, nz = z - sz * 3 * dt, rear = ag.len / 2;
      let hit = wall(nx - sx * rear, nz - sz * rear, y); c.obs?.(nx - sx * rear, nz - sz * rear, 1.6, o => { if (o.ref !== ag && abs(o.y - y) < 2.5) hit = true; });
      const ny = c.surf(nx, nz, y); if (hit || !(abs(ny - y) < 1)) { h.back = 0; return; }
      if (h.back < 1 && abs(turn) < .2) h.back = 0;
      m[1] = 0; m[4] = nx; m[6] = nz; m[5] = ny; m[7] = sx; m[8] = sz; m[9] = yaw; ag.sa = turn > 0 ? -.4 : .4; c.draw?.(ag); return;
    }
    const err = wrap(want - m[9]), rate = min(1.6, v / 5.5, GRIP / max(v, 1));
    if (abs(err) > .5) goal = min(goal, max(6, 16 - abs(err) * 7)); // 굽은 데서는 줄인다
    m[1] = max(0, v + max(-BRAKE * dt, min(GAS * dt, goal - v)));
    const yaw = wrap(m[9] + max(-rate * dt, min(rate * dt, err))), sx = sin(yaw), sz = cos(yaw);
    let nx = x + sx * m[1] * dt, nz = z + sz * m[1] * dt; const ny = c.surf(nx, nz, y);
    if (!(abs(ny - y) < 1.2)) { nx = x; nz = z; m[1] *= .3; } else if (wall(nx, nz, y)) { nx = probe.x; nz = probe.z; m[1] *= .8; }
    m[4] = nx; m[6] = nz; const gy = c.surf(nx, nz, y); if (abs(gy - y) < 1.2) m[5] += (gy - y) * min(1, dt * 12);
    m[7] = sx; m[8] = sz; m[9] = yaw; m[10] *= .9; ag.sa = max(-.5, min(.5, err)); ag.brk = goal < v - .5;
    c.draw?.(ag);
  }
  return h;
}
