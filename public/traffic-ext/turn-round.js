// 차가 돌아서는 움직임 (번들 밖). 유턴 차로, 막다른 길, 이어진 길이 되돌아가는 길뿐인 곳에서 쓴다.
// 예전에는 세 가지가 따로 있었고 모두 이상했다: 신호 교차로에서는 차마다 멈춰 선 뒤 반경 2 m로 돌았고(실제 승용차는 5 m 안팎), 골목에서는 제자리에서
// 돌았고, 되돌아가는 짝이 다른 간선이면(5062, 5942) 한 프레임에 173도 돌며 옆 차도로 7 m를 건너뛰었다.
// 여기서는 차가 실제로 갈 수 있는 길만 만든다: 앞바퀴를 최대로 꺾은 반경보다 급하게 돌지 않는다. 한 번에 돌 폭이 있으면 반원으로 돌고, 없으면
// 앞으로, 뒤로, 앞으로 나누어 돈다. 만든 길은 ag.yard에 { drive }로 달아 몬다(교통이 dispatch.js yardStep으로 넘긴다).
// 추정: 회전 반경(차 길이의 1.05배), 회전 횡가속 3.3 m/s², 뒤로 갈 때 시속 6.5 km.
//
// How cars turn round. planTurn makes a path a car can really drive (never tighter than its turning circle): one sweep where the
// road is wide enough, otherwise forward, back, forward. createTurns drives cars along it.
const { min, max, abs, hypot, sqrt, sin, cos, atan2, floor, ceil, PI } = Math, TAU = PI * 2;
const wrap = a => a - Math.round(a / TAU) * TAU, mod = a => a - floor(a / TAU) * TAU;
const STEP = .25, LAT = 3.3, REV = 1.8, PAUSE = .3, STOP_GAP = .15;
export const radiusOf = ag => ag.len < 7 ? max(3.4, ag.len * 1.05) : ag.len * .85;

/** 방향각은 atan2(tz, tx), 오른쪽으로 돌면 커진다. 토막은 [곡률 부호(+ 오른쪽), 길이(- 뒤로)] */
function trace(x, z, h, R, segs) {
  const P = [{ x, z, h, d: segs[0]?.[1] < 0 ? -1 : 1, k: 0, s: 0 }]; let s = 0;
  for (const [k, l] of segs) {
    const n = max(1, ceil(abs(l) / STEP)), u = l / n;
    for (let i = 0; i < n; i++) { const g = h + k * u / R, m = (h + g) / 2, c = k ? 2 * R * sin(abs(u) / R / 2) * Math.sign(u) : u; x += cos(m) * c; z += sin(m) * c; h = g; s += abs(u); P.push({ x, z, h, d: u < 0 ? -1 : 1, k: k / R, s }); }
  }
  return P;
}
/** 앞으로만 가는 가장 짧은 길: 돌고, 곧게 가고, 돈다 (Dubins) */
function sweep(x, z, h, X, Z, H, R) {
  let best = null, bl = Infinity;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const ax = x - sin(h) * R * a, az = z + cos(h) * R * a, bx = X - sin(H) * R * b, bz = Z + cos(H) * R * b, D = hypot(bx - ax, bz - az), g = atan2(bz - az, bx - ax); let th, l;
    if (a === b) { th = g; l = D; } else { if (D < 2 * R) continue; th = g + a * Math.asin(2 * R / D); l = sqrt(max(0, D * D - 4 * R * R)); }
    let t0 = mod(a * (th - h)), t1 = mod(b * (H - th)); if (t0 > TAU - 1e-4) t0 = 0; if (t1 > TAU - 1e-4) t1 = 0;
    const L = (t0 + t1) * R + l; if (t0 + t1 < 3.9 && L < bl) { bl = L; best = [[a, t0 * R], [0, l], [b, t1 * R]].filter(q => q[1] > .01); best.L = L; }
  }
  return best;
}
/** 나누어 돌기. 앞이 x, 도는 쪽이 y인 틀에서 F만큼 돈다. 네 모서리가 yR..yL, 앞으로 xF 안에 있게 */
function shuffle(F, R, hl, hw, yL, yR, xF) {
  const D = .12, out = (x, y, a, q) => { const c = cos(a), s = sin(a); for (const i of [hl, -hl]) for (const j of [hw, -hw]) { const Y = y + s * i + c * j; if (Y > yL + q || Y < yR - q || x + c * i - s * j > xF + q) return true; } return false; };
  for (let q = 0; q <= 3; q += .5) {
    let x = 0, y = 0, a = 0; const segs = [], go = (d, stop) => { let l = 0; while (a < F && !stop()) { const g = a + D / R, m = (a + g) / 2; const X = x + d * cos(m) * D, Y = y + d * sin(m) * D; if (out(X, Y, g, q)) break; x = X; y = Y; a = g; l += D; } if (l) segs.push([d > 0 ? 1 : -1, d * l]); return l; };
    const done = () => { let X = x, Y = y; for (let g = a; g < F; g += D / R) { X += cos(g) * D; Y += sin(g) * D; if (out(X, Y, g, q)) return false; } return true; };
    for (let n = 0; n < 3 && a < F; n++) { if (go(1, () => false) < .4 || a >= F) break; let l = 0; if ((l = go(-1, () => l && done())) < .4) break; }
    if (a >= F) return segs;
  }
  return null;
}
/** 지금 자세(x, z, h)에서 lines의 한 차로로 들어서는 길. line: { lane, at(s) -> [x, z, tx, tz], s0, s1 }
 *  room: { len, wid, left, right, ahead } 왕복 도로에서 차 중심부터 왼쪽 끝, 오른쪽 끝, 앞까지(m). 한 번에 돌 폭이 없으면 나누어 돈다
 *  off(P): 길 P로 가면 차도 밖을 얼마나 밟나 (0..1) */
export function planTurn({ x, z, h, R, lines, room = null, off = () => 0, wide = [1.3, 1.12, 1], most = 1, perLane = false }) {
  const inside = P => !room || P.every(p => { const c = cos(p.h - h), s = sin(p.h - h), Y = (p.z - z) * cos(h) - (p.x - x) * sin(h), w = abs(s) * room.len / 2 + abs(c) * room.wid / 2; return Y + w < room.right + .4 && Y - w > -room.left - .4; });
  let best = null, bc = Infinity;
  for (const w of wide) {
    const C = []; for (const l of lines) for (let s = l.s0; s <= l.s1; s += 1) { const [X, Z, tx, tz] = l.at(s), g = sweep(x, z, h, X, Z, atan2(tz, tx), R * w); if (g) C.push([g.L + (l.cost || 0), g, l, s]); }
    C.sort((a, b) => a[0] - b[0]); let n = 0;
    // When retrying a blocked turn, the six shortest sweeps can all
    // lead into the same queue. Give each exit lane a chance.
    const checked = perLane && new Uint8Array(lines.length);
    for (const [L, g, l, s] of C) {
      if (L > bc || !checked && n > 5) break;
      if (checked && checked[l.lane] > 5) continue;
      const P = trace(x, z, h, R * w, g);
      if (!inside(P)) continue;
      if (checked) checked[l.lane]++; else n++;
      const o = off(P), q = L + o * 60;
      if (o <= most && q < bc) { bc = q; best = Object.assign(P, { line: l, s, off: o }); }
      if (!o) break;
    }
    if (best && !best.off) return best;
  }
  if (!room || best && best.off < .12) return best;
  const l = lines[0], [X, Z, tx, tz] = l.at(l.s0), F = mod(-wrap(atan2(tz, tx) - h)) || TAU; if (F > 3.9 || F < 2) return best; // 우측통행: 왼쪽으로 돈다
  const segs = shuffle(F, R, room.len / 2, room.wid / 2, room.left, -room.right, room.ahead); if (!segs) return best;
  // 끝에서 가장 가까운 차로 위의 자리
  const P = trace(x, z, h, R, segs.map(([k, q]) => [-k, q])), e = P.at(-1); let bs = l.s0, bd = Infinity; for (let s = max(0, l.s0 - 12); s <= l.s1; s += .25) { const q = l.at(s), g = hypot(q[0] - e.x, q[1] - e.z); if (g < bd) { bd = g; bs = s; } }
  if (bd >= 3.5) return best;
  // The closest lane sample may be its start while the car is still
  // behind it. Only the lateral offset survives the handover. Finish the
  // approach on the wheels, including a gear change if backing up.
  let parts = segs.length;
  if (!bs || e.d < 0) {
    const target = e.d < 0 ? min(l.s1, bs + STEP) : bs;
    const [u, v, a, b] = l.at(target), along = cos(e.h) * a + sin(e.h) * b;
    const forward = (u - e.x) * a + (v - e.z) * b;
    if (along > .98 && forward > .001 && forward <= 3.5 + STEP) {
      const last = trace(e.x, e.z, e.h, R, [[0, forward / along]]);
      for (let i = 1; i < last.length; i++) { last[i].s += e.s; P.push(last[i]); }
      if (e.d < 0) parts++;
      bs = target;
    }
  }
  return Object.assign(P, { line: l, s: bs, parts });
}
/** 자리마다 낼 수 있는 빠르기: 굽은 만큼, 뒤로 갈 때, 앞뒤를 바꾸기 전에 */
function speeds(P, k) {
  const split = P.some(p => p.d < 0);
  for (const p of P) p.v = (p.d < 0 ? REV : p.k ? min(split ? 3 : 6, sqrt(LAT / abs(p.k))) : 7) * k;
  if (P.stop) P.at(-1).v = 0;
  for (let i = P.length - 2; i >= 0; i--) { const q = P[i + 1]; if (i + 2 < P.length && P[i + 2].d !== q.d) q.v = 0; P[i].v = min(P[i].v, sqrt(q.v * q.v + 2 * 2.4 * (q.s - P[i].s))); }
}
/** 두 차체 사이의 틈(m). 음수면 겹쳤다 */
function gap(x, z, tx, tz, l, w, X, Z, ux, uz, L, W) {
  const dx = X - x, dz = Z - z, c = abs(tx * ux + tz * uz), s = abs(tx * uz - tz * ux), f = (a, b, l1, w1, l2, w2) => max(abs(dx * a + dz * b) - (l1 + c * l2 + s * w2) / 2, abs(dx * b - dz * a) - (w1 + c * w2 + s * l2) / 2);
  return max(f(tx, tz, l, w, L, W), f(ux, uz, L, W, l, w));
}
const G = () => globalThis.__game || {};
const line0 = (e, s) => { const P = e.pts, C = e.cumLen; let i = 0; while (i + 2 < C.length && C[i + 1] < s) i++; const l = C[i + 1] - C[i] || 1, f = max(0, min(1, (s - C[i]) / l)), tx = (P[i * 2 + 2] - P[i * 2]) / l, tz = (P[i * 2 + 3] - P[i * 2 + 1]) / l; return [P[i * 2] + tx * l * f, P[i * 2 + 1] + tz * l * f, tx, tz]; };

/** c: 교통이 건네는 것(dispatch.js와 같은 묶음). 없는 것은 간단한 셈으로 대신한다 */
export function createTurns(c = {}) {
  const agents = () => c.agents || G().traffic?.agents || [], stats = { swept: 0, parted: 0, none: 0, crossed: 0, wait: 0 };
  const laneCount = c.laneCount || (() => 2), offset = c.laneOffset || ((e, i) => -max(0, (e.sep || 0) / 2 - 1.7) + 3.2 * i), right = c.laneRight || (e => e.w / 2);
  const _s = [0, 0, 0, 0, 0, 0], on = c.sample ? (e, s) => { _s[0] = max(0, min(e.L, s)); c.sample(e, _s, _s); return _s; } : line0;
  const at = (e, o) => s => { const p = on(e, s), l = o(s); return [p[0] - p[3] * l, p[1] + p[2] * l, p[2], p[3]]; };
  const tried = new WeakMap(), joined = new WeakMap(), coll = c.coll || null;
  const bad = (x, z) => coll.sidewalkAt?.(x, z) > -1e8 || !(coll.roadAt(x, z) > -1e8);
  /** 길 P에서 네 모서리가 차도 밖에 있는 몫. 아직 읽지 않은 곳(지금 자리도 차도가 아니라고 나온다)은 0 */
  function off(ag, P) {
    if (!coll?.roadAt || bad(P[0].x, P[0].z)) return 0; let n = 0, k = 0; const a = ag.len / 2 - .3, b = ag.wid / 2 - .1;
    for (let i = 4; i < P.length; i += 4) { const p = P[i], u = cos(p.h), v = sin(p.h); for (const f of [a, -a]) for (const g of [b, -b]) { k++; if (bad(p.x + u * f - v * g, p.z + v * f + u * g)) n++; } }
    return k ? n / k : 0;
  }
  /** 도로 e의 끝에서 도로 p로 돌아서는 길 */
  function plan(ag, e, p, { split = false, s0 = 0, s1 = 16, most = 1, wide, same = false, clear = false } = {}) {
    const m = ag.motion, n = laneCount(p), R = radiusOf(ag), lines = []; if (p.L < 6) return null;
    for (let i = 0; i < n; i++) lines.push({ lane: i, at: at(p, s => offset(p, i, ag.wid, s)), s0: min(s0, p.L * .4), s1: min(s1, p.L * .7), cost: same ? abs(min(ag.lane, n - 1) - i) * 5 : 0 });
    let room = null;
    if (split) {
      const A = on(e, m[0]), lo = (m[4] - A[0]) * -A[3] + (m[6] - A[1]) * A[2], r = right(e, m[0]) - lo, s = max(0, p.L - m[0]), l = right(p, min(p.L, s)) + lo;
      room = { len: ag.len, wid: ag.wid, right: r, left: l, ahead: ag.len < 7.2 ? e.L - m[0] + 2.5 : 0 }; lines.forEach(q => { q.s1 = min(p.L, 30); });
    }
    return planTurn({ x: m[4], z: m[6], h: atan2(m[8], m[7]), R, lines, room, most, wide, perLane: clear, off: P => clear && taken(ag, P) ? Infinity : off(ag, P) });
  }
  function setPath(Y, ag, P) {
    speeds(P, ag.sr ? 1.25 : 1);
    Y.P = P; Y.i = Y.f = 0; Y.s = P.s ?? 4; Y.lane = P.line?.lane ?? 0;
    Y.end = P.at(-1); Y.t0 = abs(wrap(P[0].h - Y.end.h));
  }
  /** 길 P를 따라 몬다. 끝나면 p의 차로로 이어 달린다 */
  function follow(ag, P, p, done = null) {
    const Y = ag.yard = { by: 'turn', v: ag.motion[1], hold: 0, stop: 0, p, done, n: ag.spawnN, drive: (a, m, dt) => drive(Y, a, m, dt) };
    setPath(Y, ag, P);
    ag.cv = ag.hl = null; ag.motion[2] = 0; ag.sig = 1; P.some(q => q.d < 0) ? stats.parted++ : stats.swept++; return Y;
  }
  // A streamed position without height is still an obstacle.
  const sameLevel = (m, p) => !Number.isFinite(p.y) || abs(p.y - m[5]) <= 3;
  /** 앞으로 갈 자리에 다른 차나 사람이 있나: 거기까지의 거리(m) */
  function free(Y, ag, m, look) {
    const P = Y.P, near = [], W = []; for (const a of agents()) if (a !== ag && a.active && a.edge) { const q = a.motion; if (abs(q[4] - m[4]) < 24 && abs(q[6] - m[6]) < 24 && !(abs(q[5] - m[5]) > 3)) near.push([q[4], q[6], q[7], q[8], a.len, a.wid, q[2] > 0 ? 0 : q[1], a]); }
    const g = G(), st = c.st || g.st, y = st?.mode === 'drive' && st.car; if (y?.pos && sameLevel(m, y.pos)) near.push([y.pos.x, y.pos.z, -sin(y.yaw), -cos(y.yaw), 4.8, 2, y.speed || 0, null]); else if (st?.mode === 'walk' && st.pos && sameLevel(m, st.pos) && gap(m[4], m[6], m[7], m[8], ag.len, ag.wid, st.pos.x, st.pos.z, 1, 0, 0, 0) > 0) W.push(st.pos); // 이 차에 탄 플레이어는 앞을 막는 사람이 아니다. 막는 것으로 보면 차가 돌다가 영영 섰다
    for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) if (a && !a.ab && sameLevel(m, a) && abs(a.x - m[4]) < 12 && abs(a.z - m[6]) < 12) W.push(a);
    if (!near.length && !W.length) return Infinity;
    const hit = (q, X, Z, tx, tz, l, w, lim) => { const u = cos(q.h), v = sin(q.h), d = gap(q.x, q.z, u, v, ag.len, ag.wid, X, Z, tx, tz, l, w); return d < lim && d < gap(m[4], m[6], m[7], m[8], ag.len, ag.wid, X, Z, tx, tz, l, w) - .02; }; // 멀어지는 것은 막지 않는다
    for (let i = Y.i + 1, d0 = P[Y.i].s + Y.f; i < P.length; i += 2) {
      const q = P[i], d = q.s - d0; if (d > look || q.d !== P[Y.i + 1]?.d && d > 0) break; const t = min(1.6, d / max(1.5, m[1]));
      for (const a of near) {
        // Right of way between moving turns never erases a stopped body.
        if (a[7]?.yard?.by === 'turn' && a[6] >= .3 && ag.order < a[7].order && d > 1.5) continue;
        if (hit(q, a[0] + a[2] * a[6] * t, a[1] + a[3] * a[6] * t, a[2], a[3], a[4], a[5], a[6] > .4 ? .35 : STOP_GAP)) {
          ag._who = a[7] ? 0 : 3; ag._wr = a[7]; return d;
        }
      }
      for (const a of W) if (hit(q, a.x, a.z, 1, 0, .7, .7, .35)) { ag._who = 1; ag._wr = null; return d; }
    }
    return Infinity;
  }
  /** 길 P 위에 다른 차가 서 있거나 돌고 있나 */
  function taken(ag, P, start = 1) {
    const m = ag.motion;
    for (const a of agents()) {
      if (a === ag || !a.active || !a.edge) continue; const q = a.motion; if (abs(q[4] - m[4]) > 20 || abs(q[6] - m[6]) > 20 || abs(q[5] - m[5]) > 3) continue;
      const turning = a.yard?.by === 'turn'; if (!turning && q[1] > .3) continue;
      if (turning && !a.yard.mute && hypot(q[4] - m[4], q[6] - m[6]) < 9) return true;
      const g0 = gap(m[4], m[6], m[7], m[8], ag.len, ag.wid, q[4], q[6], q[7], q[8], a.len, a.wid);
      // A sweep is only useful if drive() can finish it. Test the same
      // margin all the way to the endpoint, skipping distant poses cheaply.
      const reach = (ag.len + ag.wid + a.len + a.wid) * .5 + 2 * STOP_GAP;
      for (let i = start; i < P.length; i++) {
        const p = P[i], x = p.x - q[4], z = p.z - q[6];
        if (x * x + z * z > reach * reach) continue;
        const g = gap(p.x, p.z, cos(p.h), sin(p.h), ag.len, ag.wid, q[4], q[6], q[7], q[8], a.len, a.wid);
        if (g < STOP_GAP && g < g0 - .02) return true;
      }
    }
    return false;
  }
  function drive(Y, ag, m, dt) {
    if (Y.n !== ag.spawnN) { ag.yard = null; Y.done?.(false); return; }
    // A car can stop on the exit after a passenger's taxi has committed.
    // Check for a clear forward sweep from the current pose, once, before
    // the taxi is lined up with the exit. Leave split turns on their path.
    if (ag.wild && !Y.mute && !Y.redirect && !Y.P.parts && !Y.P.stop && ag.edge !== Y.p &&
        Y.i >= (Y.check || 1) && !Y.p.ly && laneCount(Y.p) > 1) {
      Y.check = Y.i + 6;
      if (taken(ag, Y.P, Y.i + 1)) {
        const alt = plan(ag, ag.edge, Y.p, { clear: true, most: Y.P.off || 0 });
        if (alt) { setPath(Y, ag, alt); Y.redirect = true; }
        else Y.check = Y.i + 16;
      }
    }
    const P = Y.P;
    if (P.stop && Y.hold > 4) { P[Y.i] = { ...P[Y.i], x: m[4], z: m[6], h: atan2(m[8], m[7]) }; P.length = Y.i + 1; Y.f = 0; Y.end = P[Y.i]; Y.p = ag.edge; const o = on(Y.p, m[0]); Y.s = max(0, min(Y.p.L, m[0] + (m[4] - o[0]) * o[2] + (m[6] - o[1]) * o[3])); } // 물러나다 뒤가 막히면 거기까지만 간다
    const last = P.length - 1;
    const nx = P[min(last, Y.i + 1)], f = free(Y, ag, m, 2.5 + m[1] * 1.6);
    // At a direction change the zero speed belongs to the incoming segment.
    // After the gear pause, accelerate from rest under the outgoing limit.
    const current = P[Y.i];
    let cap = max(current.d === nx.d ? current.v : nx.v, .35);
    if (f < Infinity) cap = min(cap, f < .6 ? 0 : sqrt(5 * (f - .6))); if (Y.hold > 6) cap = min(cap, 1.5);
    // Count only the part of a frame spent changing gear. At 30 Hz,
    // subtracting nine full ticks from .3 leaves a positive rounding error.
    if (Y.stop > 0) {
      const waiting = min(dt, Y.stop);
      Y.stop = max(0, Y.stop - waiting);
      if (Y.stop < 1e-9) Y.stop = 0;
      if (waiting === dt) cap = 0;
      else dt -= waiting;
    }
    const v = max(0, min(cap, Y.v + (ag.sr ? 3.4 : ag.len > 7 ? 1.3 : 2.4) * dt), Y.v - 5 * dt); Y.v = v; Y.hold = cap > 0 || Y.stop > 0 ? 0 : Y.hold + dt; if (!v) stats.wait += dt;
    if (Y.p.ly && Y.hold > 12 && !ag.em && !ag.home) ag.respawn = 1;
    let go = v * dt;
    while (go > 0 && Y.i < last) { const l = P[Y.i + 1].s - P[Y.i].s - Y.f; if (go < l) { Y.f += go; go = 0; } else { go -= l; Y.i++; Y.f = 0; if (Y.i < last && P[Y.i + 1].d !== P[Y.i].d) { Y.stop = max(0, PAUSE - go / v); Y.v = 0; break; } } }
    // 골목에서 물러나는 길은 방향각을 자리마다 atan2로 적어 서쪽을 지날 때 -π에서 π로 건너뛴다. 가까운 쪽으로 잇지 않으면 차가 한 바퀴 돈다
    const a = P[Y.i], b = P[min(last, Y.i + 1)], k = b === a ? 0 : Y.f / (b.s - a.s), h = a.h + wrap(b.h - a.h) * k; pose(ag, m, a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, h, dt);
    m[1] = Y.v; ag.brk = f < Infinity || Y.v < v || v < .05; ag.sig = Y.mute ? 0 : 1;
    const sa = max(-.5, min(.5, -Math.atan(nx.k * ag.len * .58))); ag.sa += max(-dt * 1.6, min(dt * 1.6, sa - ag.sa));
    if (a.e) { if (ag.edge !== a.e) enter(ag, { p: a.e, lane: 0 }); m[0] = a.u + (b.e === a.e ? (b.u - a.u) * k : 0); } // 길과 자리를 적어 둔 경로: 물러나는 차 (alleys.js)
    // 반쯤 돌면 나갈 길의 차로 센다: 뒤에 오는 차가 앞차로 본다
    else { const q = Y.end, back = (m[4] - q.x) * cos(q.h) + (m[6] - q.z) * sin(q.h); if (abs(wrap(h - q.h)) < 1.2 && Y.s + back > -3) { if (ag.edge !== Y.p) enter(ag, Y); m[0] = max(0, min(Y.p.L, Y.s + back)); } else if (ag.edge !== Y.p) m[0] = min(ag.edge.L - .1, max(0, ag.edge.L + (m[4] - ag.edge.pts.at(-2)) * ag.edge.dx1 + (m[6] - ag.edge.pts.at(-1)) * ag.edge.dz1)); }
    if (Y.i >= last) { ag.yard = null; if (ag.edge !== Y.p) enter(ag, Y); m[0] = Y.s; const o = on(Y.p, Y.s); ag.lo = (m[4] - o[0]) * -o[3] + (m[6] - o[1]) * o[2]; ag.sa = ag.sig = 0; ag._gx = NaN; ag._hs = 0; Y.done?.(true); }
    c.draw?.(ag);
  }
  function enter(ag, Y) { ag.edge = ag._le = Y.p; ag.lane = Y.lane; ag.nf = ag.nx = ag.n2 = ag.n2e = ag.shiftE = ag.otE = ag._pE = ag.cv = null; ag.turn = ag.pt = ag.swT = ag.stuckT = ag.blockT = 0; ag.lv = 0; }
  function pose(ag, m, x, z, h, dt) {
    const tx = cos(h), tz = sin(h); m[4] = x; m[6] = z; m[7] = tx; m[8] = tz; m[9] = atan2(tx, tz);
    if (!c.surf) return; const l = min(2, ag.len * .3), y = c.surf(x, z, m[5]), f = c.surf(x + tx * l, z + tz * l, y), r = c.surf(x - tx * l, z - tz * l, y), mid = (f + r) / 2;
    m[5] += max(-dt * 1.6, min(dt * 1.6, (abs(mid - m[5]) < 1.5 ? mid : y) - m[5])); m[10] += (-atan2(max(-.8, min(.8, f - r)), l * 2) - m[10]) * min(1, dt * 7); m[11] = 0;
  }
  /** 넓은 도로를 만나는 교차로는 지도에 두 점으로 나뉘어 있고 그 사이가 이어지지 않은 곳이 있다(낙성대로 x -1960, z 9587). 거기서는 모든 차가 되돌아갔다.
   *  교차로 건너편에서 시작하는 길을 찾는다 */
  function across(e) {
    let L = joined.get(e); if (L) return L; joined.set(e, L = []); if (!c.eachNear) return L;
    const x = e.pts.at(-2), z = e.pts.at(-1), b = on(e, max(0, e.L - 20)), bl = hypot(x - b[0], z - b[1]) || 1, hx = (x - b[0]) / bl, hz = (z - b[1]) / bl; // 끝이 1~2 m 꺾여 그려진 길이 있어 마지막 20 m의 방향으로 본다
    c.eachNear(x, z, q => {
      if (!q || q === e || q.dead || q.ys || q.cf || q.ring || q.u === e.v || q.v === e.v || q.v === e.u || q.L < 15 || !q.c || q.c > 3 || !!q.kr !== !!e.kr || c.banned?.(e, q)) return;
      const dx = q.pts[0] - x, dz = q.pts[1] - z, al = dx * hx + dz * hz, la = dz * hx - dx * hz, d = q.dx0 * hx + q.dz0 * hz; if (al < 2 || al > 36 || abs(la) > 16 || d < -.4) return;
      L.push([q, d - al * .012 - abs(la) * .02]);
    }, 1);
    return L;
  }
  function bridge(ag, e) {
    const L = across(e); if (!L.length || !coll?.roadAt) return null; let best = null, bs = -Infinity;
    for (const [q, k] of L) { const r = k + ((ag.slot * 7 + (ag.spawnN || 0) * 3 + q.id) % 10) * .05; if (r > bs && !q.dead) { const P = plan(ag, e, q, { s1: 12, same: true, most: .1, wide: [2.4, 1.5, 1] }); if (P) { bs = r; best = [P, q]; } } }
    return best;
  }
  /** 지금 자리에서 다른 길 n으로 들어선다: 골목에서 마주 오는 차에 막혀 돌아서거나 다른 골목으로 꺾는 차 (alleys.js). 돌 자리가 비지 않았으면 그대로 서 있는다 */
  function back(ag, e, n) { const twin = n.v === e.u && n.u === e.v, P = !ag.yard && plan(ag, e, n, twin ? { split: !ag.isBus } : { most: .3, wide: [1, .85] }); if (P && !taken(ag, P)) follow(ag, P, n); return !!P; }
  /** 길 끝에서 되돌아가는 수밖에 없는 차 */
  function frame(dt = 1 / 60) {
    for (const ag of agents()) {
      const e = ag.edge, n = ag.nx, m = ag.motion; if (!ag.active || !e || !n || ag.nf !== e || n === e || ag.yard || ag.cv || m[2] > 0 || ag.pursuit || ag.skid || ag.towed || ag.fr || ag.hl?.a || e.ring || n.ring || e.ys || n.ys || e.kr && !e.c || ag.condition === 0) continue;
      const rem = e.L - m[0]; if (rem > 16) { if (tried.has(ag)) tried.delete(ag); continue; } const dot = e.dx1 * n.dx0 + e.dz1 * n.dz0, twin = n.v === e.u && n.u === e.v; if (dot > (twin ? -.9 : -.5)) continue;
      if (!twin && dot > -.8 && e.ow && n.sep && ag.turn === 2 && e.L >= 40 && n.L >= 40) continue; // 급각 우회전은 교통이 곡선으로 돈다
      const key = `${ag.spawnN}:${e.id}:${n.id}`, T = tried.get(ag), stop = e.el >= 0 ? (e.sr || 16) + ag.len / 2 : 99; if (T?.key !== key) tried.set(ag, { key, a: 0, b: 0 }); const t = tried.get(ag);
      if (!t.a && !ag.isBus && !ag.em && !ag.home && !ag.way && rem < stop - 1.5) { t.a = 1; const B = bridge(ag, e); if (B) { follow(ag, B[0], B[1]); ag.sig = 0; ag.yard.mute = 1; stats.crossed++; continue; } }
      const near = min(radiusOf(ag) + 1.8, e.L * .5), slow = sqrt(16 + 5 * max(0, rem - near)); if (m[1] > slow) m[1] = max(slow, m[1] - 6 * dt); // 돌기 전에 시속 15 km로 줄인다. 앞을 보고 다시 내려는 속도까지 이긴다
      if (t.b || rem > near) continue;
      // 돌 자리에 다른 차가 있으면(먼저 돌고 있거나 서 있거나) 비켜날 때까지 서서 기다린다. 함께 돌면 막다른 골목에서 차체가 겹쳤다
      t.w = (t.w || 0) + dt;
      if (t.n > t.w) { m[1] = 0; continue; }
      const opts = { split: twin && !ag.isBus, same: !twin, wide: ag.len > 7 ? [1.12, 1, .8, .62] : undefined };
      let P = plan(ag, e, n, opts);
      if (P && taken(ag, P)) {
        // A queue doesn't disappear after a timeout. Try a
        // different sweep to the same road without spending more time
        // outside the carriageway. Never take a blocked shuffle.
        if (t.w >= 1.2 && !e.ly && !n.ly && (!t.retry || t.w >= t.retry)) {
          t.retry = t.w + 2;
          P = plan(ag, e, n, { ...opts, clear: true, most: P.off || 0 });
        } else P = null;
        if (!P || taken(ag, P)) { t.n = t.w + .4; m[1] = 0; continue; }
      }
      t.b = 1; if (P) follow(ag, P, n); else stats.none++;
    }
  }
  return { plan, follow, back, frame, stats };
}
