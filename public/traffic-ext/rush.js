// 급한 차의 운전 (번들 밖 모듈, src/traffic/index.js가 부른다): 출동하거나 환자, 체포된 사람, 사고 차를 싣고 가는 소방차, 구급차, 순찰차, 견인차.
// 신호와 차선을 따르지 않고 차도 안에서 가장 빨리 지나갈 수 있는 자리로 옮겨 가며 달린다. 부딪히지는 않는다: 앞길을 차체 크기로 훑어 닿기 전에 줄인다.
// 근거: 도로교통법 제29조, 제30조 (긴급자동차는 중앙선 왼쪽으로도 다니고, 서야 할 때도 서지 않으며, 속도 제한과 앞지르기 금지를 받지 않는다. 주의하면서).
// 견인차는 법으로는 긴급자동차가 아니지만 여기서는 똑같이 사이렌을 켜고 달린다(게임적 허용, 사용자가 고른 것).
// 플레이어가 탄 택시(ag.wild)도 이렇게 달린다: 사이렌 없이. 총알택시는 게임적 허용이다(사용자가 고른 것).
// 속도, 감속도, 옆 여유는 추정이다.
//
// Driving in a hurry. ag.ru is true for a vehicle that drives this way.
//   steer(ag, e, dt, pref, strict) -> metres from the road's line where it wants to be. pref: where it would drive or stop otherwise,
//       strict: it is about to stop there. Also sets ag.rh = { lo, cap }
//       ag.leader: the vehicle it follows (a patrol car leading an ambulance). It never passes that one
//   ahead(ag, sp) -> the speed at which it touches nothing on the way it is about to take. Sets ag._who and ag._wr as aheadLimit does
//   top(ag, e) -> the speed on an empty road
//   back(ag, e, dt) -> metres to roll back when it stands too close behind something to steer round it
//   give(ag, dt): an ordinary car nose to nose with a hurrying one on a narrow road rolls back out of its way
//   mind(ag, sp, sirs): an ordinary car does not turn or cross into a hurrying one that is in its way
//   hold(ag, lt, sirs): an ordinary car does not move sideways into a hurrying one beside it
//       ag.wild: the taxi the player rides. No siren (nobody makes way for it), a little faster on expressways
//   red(ag, L, d) -> the speed over the line of a junction whose light is not green, d metres ahead
const { min, max, abs, hypot, sqrt, sign, floor } = Math;
const LOOK = [58, 100];           // 앞을 보는 거리 (m): 느릴 때, 가장 멀리. 빠르면 설 수 있는 거리만큼 더 멀리 본다
const BRAKE = 7;                  // 미리 줄이는 감속도 (m/s^2): 마른 길에서 세게 밟는 제동
const YIELD = 4.5;                // 급한 차에게 비키는 보통 차의 감속도 (m/s^2)
const GAP = 1.1;                  // 앞을 막은 것 앞에 남기는 거리 (m)
const ROOM = 4.5;                 // 서 있는 차 뒤에 설 때 남기는 거리: 옆으로 빠져나갈 자리 (m)
const TIGHT = .12;                // 차체 옆에 이만큼은 남아야 지나간다 (m)
const SQUEEZE = .12;               // 6초 넘게 막히면 몇 초 동안 옆 여유를 이만큼까지 줄여 비집고 나간다 (m). 차체가 겹칠 만큼은 아니다
const SPARE = .8;                 // 빨간불을 지날 때 가로지르는 차와 앞뒤로 남기는 시간 (s)
const LEVEL = 3.5;                // 높이가 이보다 다르면 다른 층의 길이다 (m)

/** 급한 차가 달리는 빠르기 (m/s): 고속도로 시속 130 km, 큰길 119, 보통 길 83, 좁은 길 47. 긴 소방차와 견인차는 그 82 % (큰길 97) */
export const topSpeed = (w, c, len) => (c === 0 ? 36 : w >= 13 || c <= 2 ? 33 : w >= 7 ? 23 : 13) * (len > 6.5 ? .82 : 1);
/** 총알택시 (m/s): 같고, 고속도로에서만 시속 140 km */
export const wildSpeed = (w, c) => c === 0 ? 39 : topSpeed(w, c, 0);
const lookOf = v => max(LOOK[0], min(LOOK[1], v * v / (2 * BRAKE) + v * .6 + 12));
/** 앞으로 1 m 갈 때 옆으로 옮기는 거리 (m): 차가 실제로 옮길 수 있는 만큼 (src/traffic/index.js가 쓰는 swing보다 조금 작게). 아주 느리면 핸들을 끝까지 꺾는다 */
export const slope = v => min(.34 + max(0, min(.24, (4 - v) * .1)), 2.8 / max(1, v));
/** 옆으로 옮기는 가장 큰 빠르기 (m/s) */
const swing = v => min(3, v * (slope(v) + .02));
/** 옆 여유 c(m)로 지나갈 때의 빠르기 */
export const passing = c => c < TIGHT ? 0 : min(40, 2.5 + (c - TIGHT) * 24);

// 주차와 우회(path), 유턴(P)은 다음 지점의 기어로 진행 방향을 정한다.
// motion의 속력은 항상 양수이고 방향은 차체 앞쪽이다.
export function maneuverGear(yard) {
  return (yard?.path || yard?.P)?.[yard.i + 1]?.d;
}

export function createRush({ sample, laneMin, laneRight, obAt, OB, st, agents, now }) {
  const o4 = [0, 0, 0, 0], q4 = [0, 0, 0, 0], F = [], path = [], peers = [];
  const at = (e, s, o) => { o4[0] = s; sample(e, o4, o); return o; };

  /** 둘레의 것들: { x, z, tx, tz, len, wid, v, ref, kind } */
  function around(ag) {
    F.length = 0; const m = ag.motion, h = lookOf(m[1]) / 2, r = h + 8, X = m[4] + m[7] * (h - 6), Z = m[6] + m[8] * (h - 6);
    for (let i = floor((X - r) / OB); i <= floor((X + r) / OB); i++) for (let j = floor((Z - r) / OB); j <= floor((Z + r) / OB); j++) for (const o of obAt(i, j) || []) {
      if (o.ref === ag || o.kind > 3 || abs(o.y - m[5]) > LEVEL || o.kind === 0 && (!o.ref || o.ref.towed)) continue;
      if (o.kind === 0) {
        const q = o.ref.motion, gear = maneuverGear(o.ref.yard), dir = gear || 1;
        F.push({ x: q[4], z: q[6], tx: q[7] * dir, tz: q[8] * dir, len: o.ref.len, wid: o.ref.wid, v: q[2] > 0 ? 0 : q[1], ref: o.ref, kind: 0, maneuver: !!gear });
      }
      else if (o.kind === 3) { const y = st.car.yaw, v = st.car.speed || 0, k = v < 0 ? -1 : 1; F.push({ x: o.x, z: o.z, tx: -Math.sin(y) * k, tz: -Math.cos(y) * k, len: 4.8, wid: 2, v: abs(v), ref: null, kind: 3 }); }
      else { const dx = o.x - m[4], dz = o.z - m[6]; if (abs(dx * m[7] + dz * m[8]) < ag.len / 2 && abs(dx * m[8] - dz * m[7]) < ag.wid / 2) continue; /* 이 차에 타고 있는 플레이어: 피할 것이 아니다. 예전에는 오른쪽에 앉은 사람을 피하느라 왼쪽으로만 옮겨 갔다 */ const v = o.kind === 1 ? hypot(o.vx || 0, o.vz || 0) : 0, w = o.kind === 2 ? 1.6 : o.r > .7 ? o.r * 2 : 1.5; F.push({ x: o.x, z: o.z, tx: v > .1 ? o.vx / v : 1, tz: v > .1 ? o.vz / v : 0, len: w, wid: w, v: v > .1 ? v : 0, ref: o.ref, kind: o.kind }); }
    }
    return F;
  }
  /** 곧게 이어지는 다음 길까지를 한 길로 본다 */
  const onward = (ag, e) => { const n = ag.nf === e && ag.nx; return n && n.u === e.v && n.v !== e.u && e.dx1 * n.dx0 + e.dz1 * n.dz0 > .94 ? n : null; };

  function steer(ag, e, dt, pref, strict) {
    const m = ag.motion, hw = ag.wid / 2, hl = ag.len / 2, n = onward(ag, e), h = ag.rh ||= { lo: pref, cap: 0, on: 0 };
    let lo = laneMin(e, ag.wid, m[0]), hi = laneRight(e, m[0]) - hw - .3;
    for (const d of [10, 20, 35]) { // 앞에서 좁아지거나 다음 길이 좁으면 미리 그 안으로 들어선다
      const s = m[0] + d, past = s > e.L; if (past && !n) break;
      const x = past ? n : e, p = past ? min(n.L, s - e.L) : s, a = laneMin(x, ag.wid, p), b = laneRight(x, p) - hw - .3; if (b > a && a < hi && b > lo) { lo = max(lo, a); hi = min(hi, b); }
    }
    if (!(hi > lo)) return h.lo = pref;
    const here = ag.lo === ag.lo ? ag.lo : pref, far = lookOf(m[1]) + 6, br = BRAKE, two = !e.sep && !e.ow && !e.ys, vMax = strict && ag.em ? min(top(ag, e), sqrt(7 * ag.em.left) + 1) : top(ag, e), /* 곧 설 차에게 뻥 뚫린 안쪽 차로는 이득이 아니다: 길가로 붙는다 */ obs = [], SLOPE = slope(m[1]);
    peers.length = 0;
    for (const o of around(ag)) {
      if (o.kind === 0 && (o.ref.ru || o.ref.pursuit)) peers.push(o.ref);
      let a = (o.x - m[4]) * m[7] + (o.z - m[6]) * m[8]; if (a < -14 || a > far) continue;
      let q = null;
      for (let k = 0; k < 2; k++) { // 굽은 길: 길을 따라 잰 앞뒤 거리와 옆 거리
        const s = m[0] + a, past = s > e.L; if (past && !n) { q = null; break; }
        q = past ? at(n, min(n.L, s - e.L), q4) : at(e, max(0, s), q4); a += (o.x - q[0]) * q[2] + (o.z - q[1]) * q[3] - min(0, s);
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
        const lead = v > 1 ? v * 4 * max(0, min(1, gap / 4)) : 0, near = max(0, gap) + lead, t0 = abs(d) <= near * SLOPE ? d : sign(d) * near * SLOPE, t1 = abs(d) <= (max(0, end) + lead) * SLOPE ? d : sign(d) * (max(0, end) + lead) * SLOPE; // 앞에서 달리는 차는 따라가는 동안에도 옆으로 빠질 거리가 있다. 나란히 달리는 차는 아니다
        const p = here + min(t0, t1), q = here + max(t0, t1), side = l < p ? p - l - W : l > q ? l - q - W : -W; // 지나는 동안 가장 좁은 옆 여유
        if (gap <= .3 && side < TIGHT) { if (side < abs(here - l) - W - .02) return -1; continue; } // 나란히 있는 차 쪽으로는 가지 않는다
        const off = v < -1 ? max(0, gap - 2 * -v * gap / (max(4, m[1]) - v)) : gap; // 마주 오는 차와는 가운데쯤에서 만난다
        const k = v > 0 ? v : 0, pass = side < TIGHT ? k : max(k, k + passing(side));
        cap = min(cap, sqrt(pass * pass + 2 * br * max(0, off - (side < TIGHT ? k > .5 ? GAP + 1.5 : ROOM : 0))));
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
    // 같은 공간 검색에서 본 출동차와도 나란히 달릴 간격을 남긴다.
    h.on = 1; h.lo = peers.length ? hold(ag, pick, peers, dt) : pick; h.cap = bc;
    return h.lo;
  }

  /** 이제 갈 길: [x, z, 방향 x, 방향 z, 여기서부터 m] 을 STEP m마다 */
  function way(ag, e, look) {
    const SLOPE = slope(ag.motion[1]), STEP = ag.motion[1] < 4 ? .7 : 2; // 느릴 때는 촘촘히: 모서리가 스치는 자리를 건너뛰지 않게
    path.length = 0; const m = ag.motion, cv = ag.cv, n = ag.nf === e ? ag.nx : null, goal = !ag.ru ? ag.lo + (ag.lv || 0) * 1.2 : ag.rh ? ag.rh.lo : ag.lo; let d = 0, s = m[0], x = m[4], z = m[6], tx = m[7], tz = m[8];
    const put = (px, pz, hx, hz) => { const L = hypot(px - x, pz - z); if (L < .3) return; tx = (px - x) / L; tz = (pz - z) / L; d += L; x = px; z = pz; path.push([x, z, hx ?? tx, hz ?? tz, d]); }; // 옆으로 옮길 때 차체는 길 방향을 그대로 본다(hx, hz)
    let edge = e, lat = ag.lo, corner = 0;
    // After a steering reversal, the car keeps moving toward the old
    // lane until updateAgentPose bleeds off ag.lv at 5 m/s^2. Follow
    // that drift until it can sustain the preview slope again.
    const reversing = !cv && ag.ru && m[1] > 0 && ag.lv * (goal - lat) < 0;
    const stepTime = reversing ? STEP / max(1, m[1]) : 0;
    let sideSpeed = reversing ? ag.lv * sign(goal - lat) : 0;
    if (cv) { // 도는 중: 곡선을 따라
      const exit = cv[13] || cv[6], span = cv[6] + exit; let t = (cv[7] ? cv[6] + m[0] : m[0] - e.L + cv[6]) / span;
      for (t += STEP / span; t < 1 && d < look; t += STEP / span) { const k = 1 - t, a = cv[8] ? 2 * t * t * k : 0; put(k * k * cv[0] + 2 * t * k * cv[2] + t * t * cv[4] + a * (cv[9] || 0), k * k * cv[1] + 2 * t * k * cv[3] + t * t * cv[5] + a * (cv[10] || 0)); }
      if (!cv[7]) { if (!n) return path; edge = n; } s = exit; const q = at(edge, min(edge.L, s), q4); lat = (cv[5] - q[1]) * q[2] - (cv[4] - q[0]) * q[3];
    }
    for (; d < look;) {
      s += STEP;
      if (s > edge.L) { const f = edge === e ? n : edge === n && ag.n2e === n ? ag.n2 : null; if (!f || f === e) break; s -= edge.L; if (edge.dx1 * f.dx0 + edge.dz1 * f.dz0 < .94) { corner = 1; if (f.v === edge.u) break; } edge = f; }
      if (corner && s < 6) continue;
      if (edge === e || !corner) {
        let move = STEP * SLOPE;
        if (reversing && sideSpeed < m[1] * SLOPE) {
          const next = min(sideSpeed + 5 * stepTime, m[1] * SLOPE);
          move = .5 * (sideSpeed + next) * stepTime;
          sideSpeed = next;
        }
        lat += sign(goal - lat) * min(abs(goal - lat), move);
      }
      if (!corner && ag.ru) { const a = laneMin(edge, ag.wid, s), b = laneRight(edge, s) - ag.wid / 2 - .3; if (b > a) lat = max(a, min(b, lat)); } // 차도 가장자리가 밀어 넣는 자리까지 셈한다
      const q = at(edge, s, q4), l = corner ? min(2.2, edge.w / 4) : lat; corner && s < 12 ? put(q[0] - q[3] * l, q[1] + q[2] * l) : put(q[0] - q[3] * l, q[1] + q[2] * l, q[2], q[3]);
    }
    return path;
  }
  /** 두 차체 사이의 거리(겹치면 음수). a: [x, z, tx, tz] */
  function clear(ax, az, atx, atz, al, aw, bx, bz, btx, btz, bl, bw) {
    const dx = bx - ax, dz = bz - az, c = abs(atx * btx + atz * btz), s = abs(atx * btz - atz * btx);
    return max(abs(dx * atx + dz * atz) - (al + bl * c + bw * s) / 2, abs(dx * atz - dz * atx) - (aw + bw * c + bl * s) / 2,
      abs(dx * btx + dz * btz) - (bl + al * c + aw * s) / 2, abs(dx * btz - dz * btx) - (bw + aw * c + al * s) / 2);
  }
  function ahead(ag, sp) {
    const m = ag.motion, e = ag.edge, v = m[1], br = BRAKE, look = min(lookOf(v), 8 + ag.len / 2 + v * v / (2 * br) + v * .5), P = way(ag, e, look); let who = -1, whoV = 0;
    const pace = max(3, v), wid = ag.wid - (ag.rhX > 0 ? SQUEEZE * 2 : 0);
    for (const o of around(ag)) {
      const dx = o.x - m[4], dz = o.z - m[6]; if (dx * dx + dz * dz > (look + 12) ** 2) continue;
      const near = clear(m[4], m[6], m[7], m[8], ag.len, wid, o.x, o.z, o.tx, o.tz, o.len, o.wid), front = dx * m[7] + dz * m[8];
      if (front < -ag.len / 2 - o.len || o.kind && near < -.4) continue; // 안에 타고 있는 사람은 걸림돌이 아니다
      // 옆에서 끼어드는 출동차는 앞차 속도로 따라가지 않고 차체가 빠질 때까지 기다린다.
      const dot = o.tx * m[7] + o.tz * m[8], parallel = dot > .8 && !o.maneuver;
      if (near < .2 && parallel && v > 1.5 && front > 0 && o.v < sp + 3) { const c = near < .04 && o.v > 2 ? max(0, o.v - 5) : max(1, o.v - 2.5); if (c < sp) { sp = c; who = o.kind; ag._wr = o.ref; whoV = o.v; } } // 나란히 가다 좁아지면 물러난다
      if (o.kind === 1 && o.v > .3 && near < 1.7 && front > 0 && v < 4 && sp > 2.3 && abs(dot) < .7) { sp = 2.3; who = 1; ag._wr = o.ref; whoV = 9; } // 서 있다 움직일 때, 앞을 가로질러 걷는 사람이 1.7 m 안에 있으면 걷는 속도로만 간다(추정)
      if (near < .02) { // 이미 닿아 있다: 떨어지는 쪽으로만 간다. 더 파고들면 선다
        let deep = false;
        for (const p of P) { if (p[4] > 4.5) break; const t = p[4] / pace; if (clear(p[0], p[1], p[2], p[3], ag.len, wid, o.x + o.tx * o.v * t, o.z + o.tz * o.v * t, o.tx, o.tz, o.len, o.wid) < near - .03) deep = true; }
        if (deep) { const c = parallel && front > 0 ? max(0, o.v - 2) : 0; if (c < sp) { sp = c; who = o.kind; ag._wr = o.ref; whoV = o.v; } }
        continue;
      }
      // 출동 중인 두 차만 순서대로 양보한다. 이미 도착한 차 뒤에는 누구나 멈춘다.
      if (o.ref?.ru && o.ref.slot != null && !o.ref.yard && o.v < .5 && v < .5 &&
          ag.order < o.ref.order && near > .02 && o.ref.em?.state !== 'there') continue;
      const same = parallel && o.v > .3 && (front > ag.len * .5 || !ag.cv);
      const olen = o.len + (same || o.v < 1.5 || dot < -.8 ? 0 : o.v * 1.4); // 가로지르거나 도는 안쪽으로 오는 차: 먼저 지나가려면 앞뒤로 0.7초씩은 남아야 한다
      let hit = Infinity;
      for (const p of P) {
        const t = same ? 0 : min(2.6, p[4] / pace), ox = o.x + o.tx * o.v * t, oz = o.z + o.tz * o.v * t;
        if (clear(p[0], p[1], p[2], p[3], ag.len, wid, ox, oz, o.tx, o.tz, olen, o.wid) < (o.kind ? .15 : olen > o.len ? .4 : .06)) { hit = p[4]; break; }
      }
      if (hit === Infinity) continue;
      const free = max(0, hit - (dot > .8 && o.v < .5 && o.kind === 0 && !strictNear(ag) ? ROOM - .6 : GAP) - 1), vo = same ? o.v * dot : 0, cap = free < .3 && !vo ? 0 : sqrt(vo * vo + 2 * br * free);
      if (cap < sp) { sp = cap; who = o.kind; ag._wr = o.ref; whoV = o.v; }
    }
    ag._who = who; ag._whoV = whoV; ag.rhT = sp < .5 ? (ag.rhT || 0) + 1 / 30 : 0;
    if (v > 4 && ag.rh) ag.rh.n = 0; // rh.n: 비집고 나가기를 해 본 횟수
    if (ag.rhT > 6) { ag.rhX = 5; ag.rhT = 1; if (ag.rh) ag.rh.n = min(3, (ag.rh.n || 0) + 1); } else if (ag.rhX > 0) ag.rhX -= 1 / 30;
    if (ag.em?.search && !ag.yard) return 0; // 빠져나갈 길을 찾는 동안(bypass.js)에는 서 있는다
    if (ag.rhG > 0) return 0; // 물러나는 중에는 다시 다가가지 않는다
    return sp;
  }
  /** 보통 차: 급한 차가 서 있는 자리로 돌아 들어가거나 가로질러 가지 않는다. 앞길에 급한 차의 차체가 있으면 그 앞에서 선다 */
  function mind(ag, sp, sirs) {
    const m = ag.motion, v = m[1];
    for (const w of sirs) {
      const q = w.motion, dx = q[4] - m[4], dz = q[6] - m[6];
      if (w.em?.tuck && w !== ag) { // 길가로 붙으려는 차(kerb.js)의 뒤쪽 길가 줄은 앞이 비어도 나아가지 않고 자리를 내준다
        const a = -(dx * q[7] + dz * q[8]), r = dx * q[8] - dz * q[7]; // 그 차에서 앞으로, 오른쪽으로
        if (r > .8 && r < 16 && w.edge === ag.edge && abs(q[5] - m[5]) < LEVEL) {
          const { slot, cut } = w.em.tuck, far = slot != null ? slot - w.len / 2 - .8 - m[0] - ag.len / 2 : m[0] < cut ? max(0, -a - (w.len + ag.len) / 2) : 99; // slot: 정한 자리(길 위 m). 그 뒤의 차는 자리를 메우지 않는다
          const cap = far < -1.5 || far > 25 ? 99 : sqrt(2 * YIELD * max(0, far)); if (cap < sp) { sp = cap; ag._who = 0; ag._whoV = 0; ag._wr = w; } continue;
        }
      }
      if (!w.ru && !w.pursuit || w === ag || dx * dx + dz * dz > 900 || abs(q[5] - m[5]) > LEVEL || dx * m[7] + dz * m[8] < -ag.len / 2) continue;
      if (w._wr === ag && w.rhT > 1 && q[1] < .3 && dx * m[7] + dz * m[8] < 0 && q[7] * m[7] + q[8] * m[8] > .7) continue; // 뒤에 선 급한 차가 나를 기다린다: 앞선 내가 먼저 빠진다
      const near = clear(m[4], m[6], m[7], m[8], ag.len, ag.wid, q[4], q[6], q[7], q[8], w.len, w.wid), pace = max(3, v);
      for (const p of way(ag, ag.edge, 6 + ag.len / 2 + v * v / 6)) {
        const t = min(1.5, p[4] / pace), c = clear(p[0], p[1], p[2], p[3], ag.len, ag.wid, q[4] + q[7] * q[1] * t, q[6] + q[8] * q[1] * t, q[7], q[8], w.len, w.wid);
        if (c > (abs(q[7] * m[7] + q[8] * m[8]) < .8 ? .4 : .1) || near < .1 && c > near - .03) continue;
        const cap = sqrt(2 * YIELD * max(0, p[4] - 1.2)); if (cap < sp) { sp = cap; ag._who = 0; ag._whoV = q[1]; ag._wr = w; } break;
      }
    }
    return sp;
  }
  /** 나란히 달리는 긴급차 쪽으로 들어가지 않도록 옆 이동을 제한한다. */
  function hold(ag, lt, sirs, dt = 0) {
    const m = ag.motion, drift = (ag.lv || 0) * dt;
    for (const w of sirs) {
      const d = lt - ag.lo; if (!(abs(d) > .01) && !drift) return lt;
      const q = w.motion, dx = q[4] - m[4], dz = q[6] - m[6], a = dx * m[7] + dz * m[8], s = dz * m[7] - dx * m[8];
      if (!w.ru && !w.pursuit || w === ag || s * d <= 0 && s * drift <= 0 || abs(q[5] - m[5]) > LEVEL) continue;
      const dot = q[7] * m[7] + q[8] * m[8], span = (ag.len + w.len) / 2 + 1;
      // Don't swing back towards an oncoming cab as its nose clears us.
      // The tail can still sweep into the gap while the body straightens.
      if (dot < -.9 && w.ru && !ag.cv && !w.cv && abs(a) < span && abs(s) < (ag.wid + w.wid) / 2 + .25 + .4 * abs(w.lv || 0)) return ag.lo;
      if (dot < .8 || abs(a) > span + max(0, a < 0 ? q[1] - m[1] : m[1] - q[1]) * .8) continue;
      const room = max(0, abs(s) - (ag.wid + w.wid) / 2 - .25);
      if (s * d > 0) lt = ag.lo + sign(d) * min(abs(d), room);
      // 핸들을 반대로 돌려도 횡속도가 남는다. 옆차에 닿기 전에 멈추고 다음 프레임에 벌린다.
      else if (abs(drift) > room) return ag.lo;
    }
    return lt;
  }
  const strictNear = ag => ag.em && ag.em.left < 30 && !(ag.rh && abs(ag.rh.lo - ag.lo) > .8); // 곧 설 자리로 바로 들어가는 중
  function back(ag, e, dt) {
    const m = ag.motion, stop = () => { ag.rhG = 0; return 0; };
    const cv = ag.cv, from = cv ? cv[7] ? 0 : max(0, e.L - cv[6]) : 1; // 도는 중에는 곡선이 시작된 자리(이미 다음 길이면 그 길의 처음)까지만 물러난다
    if (cv?.[11] || ag.hl && !cv || m[0] < from + .3 || strictNear(ag) || ag.em?.search) return stop();
    if (!(ag.rhG > 0)) {
      const w = ag._wr, q = w?.motion; if (!(ag.rhT > 1.2) || ag._who !== 0 || ag._whoV > .6 || !q) return 0;
      const gap = abs((q[4] - m[4]) * m[7] + (q[6] - m[6]) * m[8]) - (ag.len + w.len * abs(q[7] * m[7] + q[8] * m[8])) / 2; const far = 5 + 4 * (ag.rh?.n || 0); if (gap > far - .5) return 0; // 거듭 막히면 더 멀리 물러나 다른 틈을 찾는다
      ag.rhG = far - max(0, gap);
    }
    const d = min(m[0] - from - .1, 1.1 * dt, ag.rhG);
    if (!behind(ag, d, dt)) return stop();
    ag.rhG -= d; if (ag.rhG < 1e-3) ag.rhG = 0; return max(0, d);
  }
  /** 뒤에 선 차와 이번 후진에 닿을 사람을 확인한다. */
  function behind(ag, d, dt) {
    const m = ag.motion;
    // A vehicle crossing the tail occupies part of the lane even if its
    // centre is on the next lane. Keep the existing queue gap on straights.
    function blocks(x, z, u, v, len, wid) {
      const ax = x - m[4], az = z - m[6], al = ax * m[7] + az * m[8];
      if (al >= 0 || al < -(ag.len + len + wid) / 2 - 1) return false;
      const side = abs(ax * m[8] - az * m[7]);
      if (side > (ag.wid + len + wid) / 2 + .2) return false;
      if (abs(u * m[8] - v * m[7]) < .01) return al > -(ag.len + len) / 2 - .9 && side < (ag.wid + wid) / 2 + .2;
      const next = clear(m[4] - m[7] * d, m[6] - m[8] * d, m[7], m[8], ag.len, ag.wid, x, z, u, v, len, wid);
      return next < TIGHT && next < clear(m[4], m[6], m[7], m[8], ag.len, ag.wid, x, z, u, v, len, wid);
    }
    for (const a of agents) if (a !== ag && a.active) {
      const p = a.motion;
      if (abs(p[5] - m[5]) < LEVEL && blocks(p[4], p[6], p[7], p[8], a.len, a.wid)) return false;
    }
    // A bumper can extend over a kerb. Include pavement walkers in its path,
    // using the same vertical separation as street-contact.js.
    const tx = m[7], tz = m[8], x = m[4] - tx * ag.len / 2, z = m[6] - tz * ag.len / 2;
    const ix = floor(x / OB), iz = floor(z / OB);
    for (let i = ix - 1; i <= ix + 1; i++) for (let j = iz - 1; j <= iz + 1; j++) {
      const cell = obAt(i, j); if (!cell) continue;
      for (const o of cell) {
        if (o.kind === 3 && st.car && abs(o.y - m[5]) < LEVEL) {
          if (blocks(o.x, o.z, -Math.sin(st.car.yaw), -Math.cos(st.car.yaw), 4.8, 2)) return false;
        }
        if (o.ref === ag || o.ref?.rl || abs(o.y - m[5]) > 2.2) continue;
        if (o.kind !== 1 && o.kind !== 2 && o.kind !== 4) continue;
        const dx = o.x - x, dz = o.z - z, vx = o.vx || 0, vz = o.vz || 0;
        const f = dx * tx + dz * tz, end = f + d + (vx * tx + vz * tz) * dt;
        if (max(f, end) < -o.r || min(f, end) > o.r) continue;
        const s = dx * tz - dz * tx, next = s + (vx * tz - vz * tx) * dt, side = ag.wid / 2 + o.r + TIGHT;
        if (max(s, next) >= -side && min(s, next) <= side) return false;
      }
    }
    return true;
  }
  function give(ag, dt) {
    const m = ag.motion, w = ag.gvW || ag._wr, q = w?.motion, x = q && q[4] - m[4], z = q && q[6] - m[6], a = q && x * m[7] + z * m[8];
    if (!w?.active || !w.ru || ag.cv || m[0] < 2 || a < 0 || q[7] * m[7] + q[8] * m[8] > -.6) { ag.gvW = null; return; }
    if (!ag.gvW) { if (!(w.rhT > 1.5) || w._wr !== ag || m[1] > .3) return; ag.gvW = w; ag.gvT = 0; }
    const gap = a - (ag.len + w.len) / 2; if ((ag.gvT += dt) > 12 || gap > 14) { ag.gvW = null; return; }
    // 물러날 수 없으면 이번 프레임에 나아간 만큼 되돌린다: 뒤가 막힌 채로 조금씩 파고들어 겹쳤다
    const d = gap < 9 ? min(m[0] - 1, 1.6 * dt) : 0;
    if (d > 0 && behind(ag, d, dt)) m[0] -= d; else m[0] -= m[1] * dt;
    m[1] = 0;
  }
  const top = (ag, e) => ag.wild ? wildSpeed(e.w || 6, e.c ?? 4) : topSpeed(e.w || 6, e.c ?? 4, ag.len);
  /** 녹색이 아닌 교차로: 내가 지나갈 때 상자 안에 있을 가로지르는 차가 있으면 시속 40 km로 살피며 들어가고, 없으면 줄이지 않는다 */
  function red(ag, L, d) {
    const m = ag.motion, r = L[7] || 12, R = r + 16, v = max(8, m[1]), t0 = max(0, d) / v, t1 = (max(0, d) + r * 2 + ag.len) / v;
    for (const a of agents) {
      const q = a.motion; if (a === ag || !a.active || q[1] < 1.5 || abs(q[4] - L[0]) > R + 40 || abs(q[6] - L[1]) > R + 40 || abs(q[7] * m[7] + q[8] * m[8]) > .7) continue;
      const to = (L[0] - q[4]) * q[7] + (L[1] - q[6]) * q[8], half = r + a.len / 2; if (to < -half || (to - half) / q[1] > t1 + SPARE || (to + half) / q[1] < t0 - SPARE) continue;
      return sqrt(121 + 2 * BRAKE * max(0, d));
    }
    return 99;
  }
  return { steer, ahead, top, red, back, give, mind, hold, swing };
}
