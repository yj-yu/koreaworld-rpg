// 급한 차의 운전 (번들 밖 모듈, src/traffic/index.js가 부른다): 출동하거나 환자, 체포된 사람, 사고 차를 싣고 가는 소방차, 구급차, 순찰차, 견인차.
// 신호와 차선을 따르지 않고 차도 안에서 가장 빨리 지나갈 수 있는 자리로 옮겨 가며 달린다. 부딪히지는 않는다: 앞길을 차체 크기로 훑어 닿기 전에 줄인다.
// 근거: 도로교통법 제29조, 제30조 (긴급자동차는 중앙선 왼쪽으로도 다니고, 서야 할 때도 서지 않으며, 속도 제한과 앞지르기 금지를 받지 않는다. 주의하면서).
// 견인차는 법으로는 긴급자동차가 아니지만 여기서는 똑같이 사이렌을 켜고 달린다(게임적 허용, 사용자가 고른 것).
// 속도, 감속도, 옆 여유는 추정이다.
//
// Driving in a hurry. ag.ru is true for a vehicle that drives this way.
//   steer(ag, e, dt, pref, strict) -> metres from the road's line where it wants to be. pref: where it would drive or stop otherwise,
//       strict: it is about to stop there. Also sets ag.rh = { lo, cap }
//       ag.leader: the vehicle it follows (a patrol car leading an ambulance). It never passes that one
//   ahead(ag, sp) -> the speed at which it touches nothing on the way it is about to take. Sets ag._who and ag._wr as aheadLimit does
//   top(ag, e) -> the speed on an empty road
//   aside(ag, by, n) -> -1 | 0 | 1: which side a car in a queue leans to when `by` comes up behind it
//   back(ag, e, dt) -> metres to roll back when it stands too close behind something to steer round it
//   give(ag, dt): an ordinary car nose to nose with a hurrying one on a narrow road rolls back out of its way
//   red(ag, L, d) -> the speed over the line of a junction whose light is not green, d metres ahead
const { min, max, abs, hypot, sqrt, sign, floor } = Math;
const LOOK = 58, STEP = 2;        // 앞을 보는 거리, 훑는 간격 (m)
const BRAKE = 4.5;                // 미리 줄이는 감속도 (m/s^2)
const GAP = 1.1;                  // 앞을 막은 것 앞에 남기는 거리 (m)
const ROOM = 4.5;                 // 서 있는 차 뒤에 설 때 남기는 거리: 옆으로 빠져나갈 자리 (m)
const TIGHT = .12;                // 차체 옆에 이만큼은 남아야 지나간다 (m)
const SQUEEZE = .45;               // 6초 넘게 막히면 몇 초 동안 옆 여유를 이만큼 줄여 비집고 나간다 (m)
const LEVEL = 3.5;                // 높이가 이보다 다르면 다른 층의 길이다 (m)

/** 급한 차가 달리는 빠르기 (m/s): 큰길 시속 90 km, 보통 길 68, 좁은 길 47. 긴 소방차와 견인차는 조금 느리다 */
export const topSpeed = (w, c, len) => (w >= 13 || c <= 2 ? 25 : w >= 7 ? 19 : 13) * (len > 6.5 ? .9 : 1);
/** 앞으로 1 m 갈 때 옆으로 옮기는 거리 (m): 차가 실제로 옮길 수 있는 만큼 (src/traffic/index.js의 min(3, .36v)보다 조금 작게) */
export const slope = v => min(.34, 2.8 / max(1, v));
/** 옆 여유 c(m)로 지나갈 때의 빠르기 */
export const passing = c => c < TIGHT ? 0 : min(30, 2.5 + (c - TIGHT) * 24);

export function createRush({ sample, laneMin, laneRight, obAt, OB, st, agents, now }) {
  const o4 = [0, 0, 0, 0], q4 = [0, 0, 0, 0], F = [], path = [];
  const at = (e, s, o) => { o4[0] = s; sample(e, o4, o); return o; };

  /** 둘레의 것들: { x, z, tx, tz, len, wid, v, ref, kind } */
  function around(ag) {
    F.length = 0; const m = ag.motion, r = LOOK / 2 + 8, X = m[4] + m[7] * (LOOK / 2 - 6), Z = m[6] + m[8] * (LOOK / 2 - 6);
    for (let i = floor((X - r) / OB); i <= floor((X + r) / OB); i++) for (let j = floor((Z - r) / OB); j <= floor((Z + r) / OB); j++) for (const o of obAt(i, j) || []) {
      if (o.ref === ag || o.kind > 3 || abs(o.y - m[5]) > LEVEL || o.kind === 0 && (!o.ref || o.ref.towed)) continue;
      if (o.kind === 0) { const q = o.ref.motion; F.push({ x: q[4], z: q[6], tx: q[7], tz: q[8], len: o.ref.len, wid: o.ref.wid, v: q[2] > 0 ? 0 : q[1], ref: o.ref, kind: 0 }); }
      else if (o.kind === 3) { const y = st.car.yaw, v = st.car.speed || 0, k = v < 0 ? -1 : 1; F.push({ x: o.x, z: o.z, tx: -Math.sin(y) * k, tz: -Math.cos(y) * k, len: 4.8, wid: 2, v: abs(v), ref: null, kind: 3 }); }
      else { const v = o.kind === 1 ? hypot(o.vx || 0, o.vz || 0) : 0, w = o.kind === 2 ? 1.6 : o.r > .7 ? o.r * 2 : 1.5; F.push({ x: o.x, z: o.z, tx: v > .1 ? o.vx / v : 1, tz: v > .1 ? o.vz / v : 0, len: w, wid: w, v: v > .1 ? v : 0, ref: o.ref, kind: o.kind }); }
    }
    return F;
  }
  /** 곧게 이어지는 다음 길까지를 한 길로 본다 */
  const onward = (ag, e) => { const n = ag.nf === e && ag.nx; return n && n.u === e.v && n.v !== e.u && e.dx1 * n.dx0 + e.dz1 * n.dz0 > .94 ? n : null; };

  function steer(ag, e, dt, pref, strict) {
    const m = ag.motion, hw = ag.wid / 2, hl = ag.len / 2, n = onward(ag, e), h = ag.rh ||= { lo: pref, cap: 0, on: 0 };
    let lo = laneMin(e, ag.wid, m[0]), hi = laneRight(e, m[0]) - hw - .3;
    { const s = min(e.L, m[0] + 20), a = laneMin(e, ag.wid, s), b = laneRight(e, s) - hw - .3; if (b > a) { lo = max(lo, a); hi = min(hi, b); } }
    if (!(hi > lo)) return h.lo = pref;
    const here = ag.lo === ag.lo ? ag.lo : pref, two = !e.sep && !e.ow && !e.ys, vMax = top(ag, e), obs = [], SLOPE = slope(m[1]);
    for (const o of around(ag)) {
      let a = (o.x - m[4]) * m[7] + (o.z - m[6]) * m[8]; if (a < -14 || a > LOOK + 6) continue;
      let q = null;
      for (let k = 0; k < 2; k++) { // 굽은 길: 길을 따라 잰 앞뒤 거리와 옆 거리
        const s = m[0] + a, past = s > e.L; if (past && !n) { q = null; break; }
        q = past ? at(n, min(n.L, s - e.L), q4) : at(e, max(0, s), q4); a += (o.x - q[0]) * q[2] + (o.z - q[1]) * q[3];
      }
      if (!q) continue;
      const l = (o.z - q[1]) * q[2] - (o.x - q[0]) * q[3], dot = o.tx * q[2] + o.tz * q[3], sn = abs(o.tx * q[3] - o.tz * q[2]), c = abs(dot);
      if (o.kind === 0 && c < .5 && o.v > 1.5) continue;          // 가로지르는 차는 피하지 않고 ahead가 기다린다
      obs.push([a, (o.len * c + o.wid * sn) / 2 + hl, l, o.ref && o.ref === ag.leader ? 99 : (o.wid * c + o.len * sn) / 2 + hw, o.v * dot]);
    }
    const w = strict ? 2.2 : .16, sq = ag.rhX > 0 ? SQUEEZE : 0; if (sq) for (const o of obs) if (o[3] < 90) o[3] -= sq;
    const cost = c => {
      let cap = vMax; const d = c - here;
      for (const [a, L, l, W, v] of obs) {
        const gap = a - L, end = a + L; if (end < -.2) continue;
        const lead = v > 1 ? v * 4 : 0, near = max(0, gap) + lead, t0 = abs(d) <= near * SLOPE ? d : sign(d) * near * SLOPE, t1 = abs(d) <= (max(0, end) + lead) * SLOPE ? d : sign(d) * (max(0, end) + lead) * SLOPE; // 앞에서 달리는 차는 따라가는 동안에도 옆으로 빠질 거리가 있다
        const p = here + min(t0, t1), q = here + max(t0, t1), side = l < p ? p - l - W : l > q ? l - q - W : -W; // 지나는 동안 가장 좁은 옆 여유
        if (gap <= .3 && side < TIGHT) { if (side < abs(here - l) - W - .02) return -1; continue; } // 나란히 있는 차 쪽으로는 가지 않는다
        const far = v < -1 ? max(0, gap - 2 * -v * gap / (max(4, m[1]) - v)) : gap; // 마주 오는 차와는 가운데쯤에서 만난다
        const k = v > 0 ? v : 0, pass = side < TIGHT ? k : max(k, k + passing(side));
        cap = min(cap, sqrt(pass * pass + 2 * BRAKE * max(0, far - (side < TIGHT ? k > .5 ? GAP + 1.5 : ROOM : 0))));
        if (cap <= 0) break;
      }
      return cap;
    };
    let best = -Infinity, pick = here, bc = 0; const N = max(1, Math.round((hi - lo) / .4));
    const rate = c => {
      const cap = cost(c); if (cap < 0) return;
      const v = cap - w * abs(c - pref) - .1 * abs(c - here) - (two && c < hw ? .8 + (hw - c) * .35 : 0) + (h.on > 0 && abs(c - h.lo) < .3 ? .9 : 0);
      if (v > best) { best = v; pick = c; bc = cap; }
    };
    for (let i = 0; i <= N; i++) rate(lo + (hi - lo) * i / N);
    rate(max(lo, min(hi, pref))); rate(max(lo, min(hi, here)));
    h.on = 1; h.lo = pick; h.cap = bc;
    return pick;
  }

  /** 이제 갈 길: [x, z, 방향 x, 방향 z, 여기서부터 m] 을 STEP m마다 */
  function way(ag, e, look) {
    const SLOPE = slope(ag.motion[1]);
    path.length = 0; const m = ag.motion, cv = ag.cv, n = ag.nf === e ? ag.nx : null, goal = ag.rh ? ag.rh.lo : ag.lo; let d = 0, s = m[0], x = m[4], z = m[6], tx = m[7], tz = m[8];
    const put = (px, pz) => { const L = hypot(px - x, pz - z); if (L < .3) return; tx = (px - x) / L; tz = (pz - z) / L; d += L; x = px; z = pz; path.push([x, z, tx, tz, d]); };
    let edge = e, lat = ag.lo, corner = 0;
    if (cv) { // 도는 중: 곡선을 따라
      const exit = cv[13] || cv[6], span = cv[6] + exit; let t = (cv[7] ? cv[6] + m[0] : m[0] - e.L + cv[6]) / span;
      for (t += STEP / span; t < 1 && d < look; t += STEP / span) { const k = 1 - t, a = cv[8] ? 2 * t * t * k : 0; put(k * k * cv[0] + 2 * t * k * cv[2] + t * t * cv[4] + a * (cv[9] || 0), k * k * cv[1] + 2 * t * k * cv[3] + t * t * cv[5] + a * (cv[10] || 0)); }
      if (!cv[7]) { if (!n) return path; edge = n; } s = exit; const q = at(edge, min(edge.L, s), q4); lat = (cv[5] - q[1]) * q[2] - (cv[4] - q[0]) * q[3];
    }
    for (; d < look;) {
      s += STEP;
      if (s > edge.L) { if (edge !== e || !n) break; s -= edge.L; if (e.dx1 * n.dx0 + e.dz1 * n.dz0 < .94) { corner = 1; if (n.v === e.u) break; } edge = n; }
      if (corner && s < 6) continue;
      if (edge === e || !corner) lat += sign(goal - lat) * min(abs(goal - lat), STEP * SLOPE);
      const q = at(edge, s, q4), l = corner ? min(2.2, edge.w / 4) : lat; put(q[0] - q[3] * l, q[1] + q[2] * l);
    }
    return path;
  }
  /** 두 차체 사이의 거리(겹치면 음수). a: [x, z, tx, tz] */
  function clear(ax, az, atx, atz, al, aw, bx, bz, btx, btz, bl, bw) {
    const dx = bx - ax, dz = bz - az, c = abs(atx * btx + atz * btz), s = abs(atx * btz - atz * btx);
    return max(abs(dx * atx + dz * atz) - (al + bl * c + bw * s) / 2, abs(dx * atz - dz * atx) - (aw + bw * c + bl * s) / 2,
      abs(dx * btx + dz * btz) - (bl + al * c + aw * s) / 2, abs(dx * btz - dz * btx) - (bw + aw * c + al * s) / 2);
  }
  const dot0 = (o, m) => o.tx * m[7] + o.tz * m[8];
  function ahead(ag, sp) {
    const m = ag.motion, e = ag.edge, v = m[1], look = min(LOOK, 8 + ag.len / 2 + v * v / (2 * BRAKE) + v * .5), P = way(ag, e, look); let who = -1, whoV = 0;
    const pace = max(3, v), wid = ag.wid - (ag.rhX > 0 ? SQUEEZE * 2 : 0);
    for (const o of around(ag)) {
      const dx = o.x - m[4], dz = o.z - m[6]; if (dx * dx + dz * dz > (look + 12) ** 2) continue;
      const near = clear(m[4], m[6], m[7], m[8], ag.len, wid, o.x, o.z, o.tx, o.tz, o.len, o.wid), front = dx * m[7] + dz * m[8];
      if (front < -ag.len / 2 - o.len) continue;
      if (near < .2 && dot0(o, m) > .8 && v > 1.5 && front > 0 && o.v < sp + 3) { const c = max(1, o.v - 2.5); if (c < sp) { sp = c; who = o.kind; ag._wr = o.ref; whoV = o.v; } } // 나란히 가다 좁아지면 물러난다
      if (near < .02 && front < ag.len * .25) continue;
      const other = o.ref?.ru && o.ref.slot != null; if (other && o.v < .5 && v < .5 && ag.order < o.ref.order && near > .02) continue; // 급한 차끼리 서로 기다리지 않는다
      const dot = o.tx * m[7] + o.tz * m[8], same = dot > .8 && o.v > .3;
      let hit = Infinity;
      for (const p of P) {
        const t = same ? 0 : min(2.6, p[4] / pace), ox = o.x + o.tx * o.v * t, oz = o.z + o.tz * o.v * t;
        if (clear(p[0], p[1], p[2], p[3], ag.len, wid, ox, oz, o.tx, o.tz, o.len, o.wid) < (o.kind === 0 ? .06 : .15)) { hit = p[4]; break; }
      }
      if (hit === Infinity) continue;
      if (near < .02 && hit < 3) hit = v < 1 && front < ag.len * .4 && (ag.rhT || 0) > 3 ? 2.4 : hit; // 이미 닿아 있다: 조금 기다린 뒤 천천히 떼어 낸다
      const free = max(0, hit - (dot > .8 && o.v < .5 && o.kind === 0 && !strictNear(ag) ? ROOM - .6 : GAP) - STEP / 2), vo = same ? o.v * dot : 0, cap = free < .3 && !vo ? 0 : sqrt(vo * vo + 2 * BRAKE * free);
      if (cap < sp) { sp = cap; who = o.kind; ag._wr = o.ref; whoV = o.v; }
    }
    ag._who = who; ag._whoV = whoV; ag.rhT = sp < .5 ? (ag.rhT || 0) + 1 / 30 : 0;
    if (ag.rhT > 6) { ag.rhX = 5; ag.rhT = 1; } else if (ag.rhX > 0) ag.rhX -= 1 / 30;
    if (ag.rhG > 0) return 0; // 물러나는 중에는 다시 다가가지 않는다
    return sp;
  }
  const strictNear = ag => ag.em && ag.em.left < 30 && !(ag.rh && abs(ag.rh.lo - ag.lo) > .8); // 곧 설 자리로 바로 들어가는 중
  const aside = (ag, by, n) => {
    const m = ag.motion, q = by.motion, side = by.edge === ag.edge ? ag.lo - by.lo : (m[6] - q[6]) * m[7] - (m[4] - q[4]) * m[8];
    return n > 1 && (ag.lane === 0 || ag.lane < n - 1 && side < 0) ? -1 : 1;
  };
  function back(ag, e, dt) {
    const m = ag.motion, stop = () => { ag.rhG = 0; return 0; };
    if (ag.cv || ag.hl || m[0] < 2 || strictNear(ag)) return stop();
    if (!(ag.rhG > 0)) {
      const w = ag._wr, q = w?.motion; if (!(ag.rhT > 1.2) || ag._who !== 0 || ag._whoV > .6 || !q) return 0;
      const gap = abs((q[4] - m[4]) * m[7] + (q[6] - m[6]) * m[8]) - (ag.len + w.len * abs(q[7] * m[7] + q[8] * m[8])) / 2; if (gap > 4.5) return 0;
      ag.rhG = 5 - max(0, gap);
    }
    if (!behind(ag)) return stop();
    const d = min(m[0] - 1, 1.1 * dt, ag.rhG); ag.rhG -= d; if (ag.rhG < 1e-3) ag.rhG = 0; return max(0, d);
  }
  /** 뒤에 선 차가 없으면 참 */
  const behind = ag => { const m = ag.motion; for (const a of agents) if (a !== ag && a.active) { const p = a.motion, x = p[4] - m[4], z = p[6] - m[6], al = x * m[7] + z * m[8]; if (al < 0 && al > -(ag.len + a.len) / 2 - .9 && abs(x * m[8] - z * m[7]) < (ag.wid + a.wid) / 2 + .2 && abs(p[5] - m[5]) < LEVEL) return false; } return true; };
  function give(ag, dt) {
    const m = ag.motion, w = ag.gvW || ag._wr, q = w?.motion, x = q && q[4] - m[4], z = q && q[6] - m[6], a = q && x * m[7] + z * m[8];
    if (!w?.active || !w.ru || ag.cv || m[0] < 2 || a < 0 || q[7] * m[7] + q[8] * m[8] > -.6) { ag.gvW = null; return; }
    if (!ag.gvW) { if (!(w.rhT > 1.5) || w._wr !== ag || m[1] > .3) return; ag.gvW = w; ag.gvT = 0; }
    const gap = a - (ag.len + w.len) / 2; if ((ag.gvT += dt) > 12 || gap > 14) { ag.gvW = null; return; }
    m[1] = 0; if (gap < 9 && behind(ag)) m[0] -= min(m[0] - 1, 1.6 * dt);
  }
  const top = (ag, e) => topSpeed(e.w || 6, e.c ?? 4, ag.len);
  /** 녹색이 아닌 교차로: 가로지르는 차나 건너는 사람이 가까우면 시속 30 km로 살피며, 비어 있으면 거의 그대로 지나간다 */
  function red(ag, L, d) {
    const m = ag.motion, R = (L[7] || 12) + 16;
    for (const a of agents) {
      const q = a.motion; if (a === ag || !a.active || q[1] < 1.5 || abs(q[4] - L[0]) > R + 20 || abs(q[6] - L[1]) > R + 20 || abs(q[7] * m[7] + q[8] * m[8]) > .7) continue;
      const to = (L[0] - q[4]) * q[7] + (L[1] - q[6]) * q[8]; if (to > -R && to < R + q[1] * 1.5) return sqrt(64 + 2 * BRAKE * max(0, d));
    }
    return sqrt(225 + 2 * BRAKE * max(0, d));
  }
  return { steer, ahead, top, red, aside, back, give };
}
