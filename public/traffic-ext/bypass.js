// 막힌 급한 차가 스스로 빠져나가기 (번들 밖 모듈, dispatch.js가 부른다): 출동하거나 싣고 가는 소방차, 구급차, 순찰차, 견인차.
// rush.js는 차도 안에서 옆으로 비켜 갈 뿐이라 줄이 길을 꽉 채우거나 급한 차끼리 마주 서면 서 있기만 했다. 여기서는 선 지 WAIT초가 지나면
// 둘레의 차, 벽, 기둥, 나무, 사람을 피해 앞뒤로 움직이며 지나갈 수 있는 길을 찾아(하이브리드 A*: 자리와 차 방향을 함께 찾는다) 그 길로 몬다.
// 반대 차로와 인도도 쓴다. 인도에서는 INWALK로 천천히 가고 앞에 사람이 있으면 선다. 앞이 트인 차도에 닿으면 원래 길로 돌아간다.
// 근거: 도로교통법 제29조(긴급자동차는 부득이하면 도로의 중앙이나 좌측으로 다닌다), 제30조. 인도로 오르는 것은 게임적 허용(사용자가 고른 것)이다.
// 회전 반경, 빠르기, 여유는 추정이다.
//
//   const by = createBypass(c, turnBack)     turnBack(run): 앞이 꽉 막혔을 때 돌아갈 길을 찾아 run.turn에 적는 제너레이터.   c: dispatch.js가 받는 것 (sample, coll, surf, agents, st, laneMin, laneRight, laneOffset, laneCount, obs)
//   by.watch(run, dt)              달리고 있는 차마다 매 프레임. 막히면 길을 찾고, 찾으면 ag.yard에 { drive }를 달아 몬다
//                                 찾는 동안 rush.js가 차를 세워 둔다(run.search)
//   by.stats                       { tries, found, back, walk, left, ms }   walk: 인도를 밟고 간 거리(m)
//   findWay(o)                     길 찾기만 (제너레이터). 시험에서 바로 부른다
const { min, max, abs, hypot, sqrt, sin, cos, atan2, round, ceil, PI } = Math;
const WAIT = 1.6;                 // 이만큼(초) 서 있으면 길을 찾는다
const FAR = 90;                   // 원래 길을 따라 이만큼(m) 앞까지 본다
const SIDE = 25;                  // 원래 길에서 옆으로 이만큼(m)까지 벗어난다: 중앙분리대가 끊긴 데서는 건너편 차도로도 지나간다
const STEP = 1.5, DIRS = 48;      // 한 번에 나아가는 길이(m), 차 방향을 나누는 수
const SHORT = .4, NEAR = 2.4;     // 출발한 자리에서 이 안에서는 이만큼씩도 움직여 본다(m)
const COST = { 1: 1, 1.5: 1.25, 2: 2.4, 3: 3 }; // 1 m의 값: 내 차로, 반대 차로, 인도, 건물 앞 빈 땅
const CELL = .8, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const NODES = 9000;               // 이만큼 살펴도 없으면 길이 없다
const SLICE = 2.5;                // 한 프레임에 쓰는 시간(ms)
const CAR = .22, WALL = .22;      // 차, 벽과 두는 여유(m)
const PERSON = .85;               // 서 있는 사람 둘레(m)
const INWALK = 3.4, INROAD = 6.5, REV = 1.8; // 인도, 차도, 후진 빠르기(m/s): 시속 12, 23, 6 km
const TALL = 2.3;                 // 차 지붕 높이(m)
const APRON = 11;                 // 인도와 건물 사이의 빈 땅도 연석에서 이 안이면(m) 밟는다. 건물, 담, 울타리는 충돌 자료가 막는다
const LEVEL = 2.5;                // 높이가 이보다 다르면 다른 층이다(m)
/** 뒷바퀴 축이 지나는 가장 작은 회전 반경(m) */
export const turning = len => len > 6.5 ? 7.6 : 5.4;
const TAU = PI * 2, turn = a => a - TAU * round(a / TAU);

/** 두 차체 사이의 거리(겹치면 음수) */
export function gap(ax, az, atx, atz, al, aw, bx, bz, btx, btz, bl, bw) {
  const dx = bx - ax, dz = bz - az, c = abs(atx * btx + atz * btz), s = abs(atx * btz - atz * btx);
  return max(abs(dx * atx + dz * atz) - (al + bl * c + bw * s) / 2, abs(dx * atz - dz * atx) - (aw + bw * c + bl * s) / 2,
    abs(dx * btx + dz * btz) - (bl + al * c + aw * s) / 2, abs(dx * btz - dz * btx) - (bw + aw * c + al * s) / 2);
}
function heap() {
  const Q = [];
  return { get size() { return Q.length; }, push(c, v) { let i = Q.length; Q.push([c, v]); while (i) { const p = (i - 1) >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } },
    pop() { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= Q.length) break; if (k + 1 < Q.length && Q[k + 1][0] < Q[k][0]) k++; if (Q[i][0] <= Q[k][0]) break; [Q[i], Q[k]] = [Q[k], Q[i]]; i = k; } } return t[1]; } };
}

/** o: { x, z, tx, tz, len, wid }  차의 가운데와 방향
 *     cars [[x, z, tx, tz, len, wid]]  멈춰 있는 차체,  dots [[x, z, r]]  사람과 물건
 *     ground(x, z) -> 0 못 감, 1 차도, 1.5 반대 차로, 2 인도, 3 건물 앞 빈 땅 (차 폭만큼 비어 있지 않아도 0)
 *     corner(x, z) -> 차 모서리(반경 0.45 m)가 벽이나 기둥에 닿는다
 *     on(x, z) -> { p 길을 따라 나아간 m, l 길 선에서 옆으로 m, tx, tz, ok 차도 안이라 길로 돌아갈 수 있는 옆 자리 } 또는 null
 *     need 적어도 이만큼(m) 나아가야 한다, far 여기까지 가면 앞이 막혔어도 된다, clear(q, x, z) -> 거기서 앞이 트였다
 *     back 차를 돌려 나간다, again 한 번 못 찾았다: 더 오래 찾는다
 *  -> [{ x, z, tx, tz, d 앞 1 뒤 -1, w 인도 }] 0.3 m 안팎마다, 또는 null */
export function* findWay(o) {
  const { len, wid, cars, dots, ground, corner = null, on, need, far, clear, stop = Infinity, back = false, again = false } = o, R = turning(len), ax = len * .27; // 가운데에서 뒷바퀴 축까지
  const hl = len / 2, cr = wid / 2, n = max(2, ceil((len - wid) / 1.3) + 1), spots = Array.from({ length: n }, (_, i) => -hl + cr + (len - wid) * i / (n - 1));
  const slack = cars.map(q => min(CAR, gap(o.x, o.z, o.tx, o.tz, len, wid, ...q) - .02));
  const off = (q, x, z, tx, tz) => { const dx = q[0] - x, dz = q[1] - z; return hypot(max(0, abs(dx * tx + dz * tz) - hl), max(0, abs(dx * tz - dz * tx) - cr)); }, slackD = dots.map(q => min(q[2], off(q, o.x, o.z, o.tx, o.tz) - .02)); // 이미 가까운 것에는 더 다가가지 않는다
  // A 6 m square is less than 4.3 m from its centre at every corner.
  // The coarse flood and the full body both visit the same squares.
  // Keep all cars within the flood's 14 m diamond, plus long vehicles
  // and the people within reach of either end of the body.
  const zones = new Map(), radius = hypot(hl, cr);
  function zone(x, z) {
    const a = round(x / 6), b = round(z / 6), k = a * 1e5 + b;
    let list = zones.get(k);
    if (list) return list;
    list = [[], []];
    for (let i = 0; i < cars.length; i++) {
      const q = cars[i], r = max(14, (len + q[4]) / 2 + 1.6) + 4.3;
      if ((q[0] - a * 6) ** 2 + (q[1] - b * 6) ** 2 <= r * r) list[0].push(i);
    }
    for (let i = 0; i < dots.length; i++) {
      const q = dots[i], r = radius + q[2] + 4.3;
      if ((q[0] - a * 6) ** 2 + (q[1] - b * 6) ** 2 <= r * r) list[1].push(i);
    }
    zones.set(k, list);
    return list;
  }
  /** 차 가운데가 (x, z)일 때: -1 못 감, 아니면 1 m의 값 */
  const at = (x, z, tx, tz) => {
    const Z = zone(x, z); for (const i of Z[0]) { const q = cars[i], dx = q[0] - x, dz = q[1] - z, r = (len + q[4]) / 2 + 1.6; if (dx * dx + dz * dz < r * r && gap(x, z, tx, tz, len, wid, q[0], q[1], q[2], q[3], q[4], q[5]) < slack[i]) return -1; }
    for (const i of Z[1]) if (off(dots[i], x, z, tx, tz) < slackD[i]) return -1;
    let k = 1; const away = (x - o.x) ** 2 + (z - o.z) ** 2 > 1;
    for (const s of spots) { const px = x + tx * s, pz = z + tz * s, g = ground(px, pz); if (away && !g) return -1; k = max(k, COST[g]); }
    if (corner && away) for (const a of [hl - .25, .25 - hl]) for (const b of [cr - .25, .25 - cr]) if (corner(x + tx * a - tz * b, z + tz * a + tx * b)) return -1;
    return k;
  };
  const x0 = o.x - o.tx * ax, z0 = o.z - o.tz * ax, h0 = atan2(o.tz, o.tx), best = new Map(), Q = heap(), p0 = on(o.x, o.z)?.p ?? 0;
  // 출발한 자리 둘레는 촘촘히: 앞뒤 차 사이가 1.5 m뿐이어도 조금씩 앞뒤로 움직여 나온다
  const key = (x, z, h) => { const near = hypot(x - x0, z - z0) < NEAR, c = near ? .4 : .75, n = near ? DIRS * 2 : DIRS; return ((round((x - x0) / c) + 512) * 1024 + round((z - z0) / c) + 512) * DIRS * 8 + (((round(h / TAU * n) % n) + n) % n) + (near ? DIRS * 4 : 0); };
  // 먼저 차 폭만 한 동그라미로 갈 수 있는 칸을 훑는다: 갈 데가 없으면 여기서 바로 끝나고, 있으면 돌아갈 자리까지 남은 거리가 어림값이 된다
  const cx = x => round((x - o.x) / CELL), id2 = (i, j) => (i + 512) * 1024 + j + 512, seen = new Map(), list = [[0, 0]]; seen.set(id2(0, 0), { w: 1, h: Infinity });
  const open = (x, z) => {
    const Z = zone(x, z);
    for (const i of Z[0]) {
      const q = cars[i], dx = q[0] - x, dz = q[1] - z;
      if (abs(dx) + abs(dz) < 14 && hypot(max(0, abs(dx * q[2] + dz * q[3]) - q[4] / 2), max(0, abs(dx * q[3] - dz * q[2]) - q[5] / 2)) < cr - .2) return false;
    }
    for (const i of Z[1]) {
      const q = dots[i];
      if (hypot(q[0] - x, q[1] - z) < q[2] + cr - .3) return false;
    }
    return true;
  };
  const goals = heap(), ends = []; let some = false;
  for (let n = 0; n < list.length; n++) {
    if (!(n & 15)) yield null; const [i, j] = list[n], me = seen.get(id2(i, j));
    for (const [di, dj] of SIDES) {
      const k = id2(i + di, j + dj); if (seen.has(k)) continue; const x = o.x + (i + di) * CELL, z = o.z + (j + dj) * CELL, g = ground(x, z), q = on(x, z), by = hypot(x - o.x, z - o.z) < 1.4;
      if (!q || q.p < p0 - 22 || q.p > far + 3 || !by && (!g || !open(x, z))) { seen.set(k, null); continue; }
      const c = { w: COST[g] || 1, h: Infinity }; seen.set(k, c); list.push([i + di, j + dj]);
      if (q.p > p0 + need && q.p < stop && q.l > q.lo - 9 && q.ok) { if (q.p >= far - 3 || clear(q, x, z)) { c.h = 0; goals.push(0, [i + di, j + dj, c]); some = true; } else ends.push([q.p, i + di, j + dj, c]); }
    }
    if (!me) break;
  }
  if (!some) { const top = max(...ends.map(e => e[0]), -1); if (top < p0 + need + 4) { if (o.info) o.info.count = 0; return null; } for (const [p, i, j, c] of ends) if (p > top - 3) { c.h = 0; goals.push(0, [i, j, c]); } }
  for (let n = 0; goals.size; n++) {
    if (!(n & 15)) yield null; const [i, j, c] = goals.pop(); if (c.shut) continue; c.shut = true;
    for (const [di, dj] of SIDES) { const b = seen.get(id2(i + di, j + dj)); if (!b) continue; const h = c.h + CELL * (di && dj ? 1.414 : 1) * b.w; if (h < b.h) { b.h = h; goals.push(h, [i + di, j + dj, b]); } }
  }
  const hope = (x, z) => seen.get(id2(cx(x), round((z - o.z) / CELL)))?.h ?? Infinity;
  if (hope(o.x, o.z) === Infinity) { if (o.info) o.info.count = 0; return null; }
  const first = { x: x0, z: z0, h: h0, d: 0, k: 0, g: 0, from: null, w: 1 }; Q.push(0, first); best.set(key(x0, z0, h0), 0);
  let count = 0, end = null, spare = null;
  while (Q.size && count < (back ? 3 : again ? 2 : 1) * NODES) {
    const a = Q.pop(); if (a.done) continue; a.done = true;
    // A long coach checks up to fourteen turns and both ends of the
    // body per node. Give watch a chance to check the clock sooner.
    if (!(++count & 1)) yield null;
    if (a.q && a.d > 0 && a.q.p > p0 + need) { // 길로 돌아갈 자리인가
      const { q } = a, dh = abs(turn(a.h - atan2(q.tz, q.tx)));
      if (q.ok && dh < .1 && q.p < stop) { const cx = a.x + cos(a.h) * ax, cz = a.z + sin(a.h) * ax; if (q.p >= far - 3 || clear(q, cx, cz)) { end = a; break; } if (!spare || q.p > spare.q.p + 4) spare = a; }
    }
    const near = hypot(a.x - x0, a.z - z0) < NEAR;
    for (const L of near ? [STEP, SHORT] : [STEP]) for (const d of [1, -1]) for (const c of d > 0 && L > 1 ? [0, .5, -.5, 1, -1] : [0, 1, -1]) {
      const k = c / R; let x = a.x, z = a.z, h = a.h, w = 1, ok = true;
      for (let i = 0; i < 3 && ok; i++) { const u = L / 3 * d, hm = h + k * u / 2; x += cos(hm) * u; z += sin(hm) * u; h += k * u; const tx = cos(h), tz = sin(h), v = at(x + tx * ax, z + tz * ax, tx, tz); if (v < 0) ok = false; else w = max(w, v); }
      if (!ok) continue;
      const q = on(x + cos(h) * ax, z + sin(h) * ax); if (!q || q.p < p0 - 22) continue;
      const g = a.g + L * (w * (d < 0 ? 2.4 : 1)) + (a.d && a.d !== d ? near ? 2 : 5 : 0) + abs(c - a.k) * .35 + abs(c) * .1, id = key(x, z, h); if (g >= (best.get(id) ?? Infinity) - 1e-6) continue;
      const rest = hope(x + cos(h) * ax, z + sin(h) * ax) + (back ? abs(turn(h - atan2(q.tz, q.tx))) * R * .8 : 0); if (rest === Infinity) continue; best.set(id, g); Q.push(g + rest * 1.5, { x, z, h, d, k: c, L, g, from: a, w, q });
    }
  }
  if (!end && spare && spare.q.p > p0 + need + 4) end = spare;
  if (o.info) o.info.count = count;
  if (!end) return null;
  const nodes = []; for (let a = end; a; a = a.from) nodes.push(a); nodes.reverse();
  const out = [{ x: o.x, z: o.z, tx: o.tx, tz: o.tz, d: nodes[1].d, w: false }];
  for (let i = 1; i < nodes.length; i++) { const { d, k: c, w, L } = nodes[i], a = nodes[i - 1], k = c / R; for (let j = 1; j <= 5; j++) { const u = L * j / 5 * d, h = a.h + k * u, x = a.x + (abs(k) < 1e-6 ? cos(a.h) * u : (sin(h) - sin(a.h)) / k), z = a.z + (abs(k) < 1e-6 ? sin(a.h) * u : (cos(a.h) - cos(h)) / k), tx = cos(h), tz = sin(h); out.push({ x: x + tx * ax, z: z + tz * ax, tx, tz, d, w: w >= 2 }); } }
  return out;
}

export function createBypass(c, turnBack = null) {
  const { agents, st, coll, sample } = c, stats = { tries: 0, found: 0, back: 0, walk: 0, left: 0, ms: 0 }, pt = { x: 0, z: 0 }, o4 = [0, 0, 0, 0];
  const at = (e, s) => { o4[0] = s; sample(e, o4, o4); return o4; };
  /** 지금 자리에서 원래 길을 따라 1 m마다 찍은 점들. 뒤로 물러날 수 있게 뒤쪽도 조금 */
  function road(e0, s0, plan) {
    const P = [], put = (e, a, b, p) => { for (let s = a; s <= b; s++) { const q = at(e, s); P.push([q[0], q[1], q[2], q[3], e, s, p + s - a]); } };
    let e = e0; put(e, max(.5, s0 - 24), e.L, -min(24, s0 - .5));
    for (let n = 0, d = e.L - s0; d < FAR + 4 && n < 12; n++) { const t = e === plan.e && !(plan.s < s0 && e === e0) ? null : plan.tree.get(e)?.n; if (!t || t.v === e.u && t.u === e.v) break; /* 돌아 나오는 데까지만 */ e = t; put(e, .5, e.L, d); d += e.L; }
    return P;
  }
  const lineOf = run => run.turn ? road(run.turn.to, run.turn.s, run.turn.plan) : road(run.ag.edge, run.ag.motion[0], run.plan);
  /** 가장 가까운 점에서 잰 자리 */
  function tracker(P, wid) {
    const cells = new Map(), blocks = [];
    // Search the same metre samples in route order. Skip a stretch
    // only when its entire box is farther away than the best sample.
    // Keep the first sample at a tie, including on a return ramp.
    for (let start = 0; start < P.length; start += 16) {
      const end = min(P.length, start + 16);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = start; k < end; k++) {
        const q = P[k];
        x0 = min(x0, q[0]); x1 = max(x1, q[0]);
        z0 = min(z0, q[1]); z1 = max(z1, q[1]);
      }
      blocks.push({ start, end, x0, x1, z0, z1 });
    }
    function closest(x, z) {
      let i = -1, best = Infinity;
      for (const b of blocks) {
        const dx = max(0, b.x0 - x, x - b.x1), dz = max(0, b.z0 - z, z - b.z1);
        if (dx * dx + dz * dz > min(best, (SIDE + 3) ** 2)) continue;
        for (let k = b.start; k < b.end; k++) {
          const d = (P[k][0] - x) ** 2 + (P[k][1] - z) ** 2;
          if (d < best) { best = d; i = k; }
        }
      }
      return best > (SIDE + 3) ** 2 ? -1 : i;
    }
    return (x, z) => {
      const id = (round(x / 1.2) + 5e4) * 1e5 + round(z / 1.2) + 5e4; let i = cells.get(id);
      if (i === undefined) { i = closest(x, z); cells.set(id, i); }
      if (i < 0) return null;
      const q = P[i], dx = x - q[0], dz = z - q[1], a = dx * q[2] + dz * q[3], l = dz * q[2] - dx * q[3], e = q[4], s = max(0, min(e.L, q[5] + a)), lo = c.laneMin(e, wid, s), hi = c.laneRight(e, s) - wid / 2 - .3;
      if (abs(l) > SIDE || abs(a) > 12) return null;
      return { p: q[6] + a, l, tx: q[2], tz: q[3], e, s, lo, hi, ok: l > lo - .05 && l < hi + .05 && s > 4.2 && s < e.L - 1 };
    };
  }
  /** 둘레의 사람과 물건 */
  function around(ag, r, moving) {
    const m = ag.motion, L = [];
    c.obs?.(m[4], m[6], r, b => {
      if (!b.kind || b.kind > 1 && b.kind < 4 || abs(b.y - m[5]) > LEVEL) return; // 플레이어(2, 3)는 아래에서 바로 본다
      const dx = b.x - m[4], dz = b.z - m[6]; if (abs(dx * m[7] + dz * m[8]) < ag.len / 2 - .3 && abs(dx * m[8] - dz * m[7]) < ag.wid / 2 - .1) return; // 타고 있는 사람
      if (moving || hypot(b.vx || 0, b.vz || 0) < .35) L.push([b.x, b.z, max(PERSON, (b.r || .4) + .35), b.vx || 0, b.vz || 0, b.ref?.rl ? b.ref : null]);
    });
    if (st.mode === 'walk' && !c.rider?.() && !inside(ag) && hypot(st.pos.x - m[4], st.pos.z - m[6]) < r && abs(st.pos.y - m[5]) < LEVEL) L.push([st.pos.x, st.pos.z, PERSON, 0, 0, null]);
    return L;
  }
  /** 플레이어가 이 차에 타고 있다 */
  const inside = ag => { const m = ag.motion, dx = st.pos.x - m[4], dz = st.pos.z - m[6]; return abs(dx * m[7] + dz * m[8]) < ag.len / 2 - .3 && abs(dx * m[8] - dz * m[7]) < ag.wid / 2 - .1; };
  function bodies(ag, r, moving) {
    const m = ag.motion, L = [];
    for (const a of agents) {
      if (a === ag || !a.active || a.towed) continue; const q = a.motion; if (abs(q[4] - m[4]) > r || abs(q[6] - m[6]) > r || abs(q[5] - m[5]) > LEVEL) continue;
      if (a.yard?.path) { const Y = a.yard; for (let i = Y.i; i < Y.path.length && i < Y.i + 70; i += 6) { const p = Y.path[i]; L.push([p.x, p.z, p.tx, p.tz, a.len, a.wid]); } if (a.yard.stop) { const p = a.yard.path.at(-1); L.push([p.x, p.z, p.tx, p.tz, a.len, a.wid]); } } // 먼저 빠져나가는 차가 갈 자리도 비워 둔다
      if (!(q[2] > 0) && q[1] > .6) { if (moving) L.push([q[4] + q[7] * q[1], q[6] + q[8] * q[1], q[7], q[8], a.len + q[1] * 2, a.wid]); continue; } L.push([q[4], q[6], q[7], q[8], a.len, a.wid]);
    }
    c.obs?.(m[4], m[6], r, b => { if (b.pk && b.ref) { const q = b.ref.motion; if (abs(q[5] - m[5]) < LEVEL) L.push([q[4], q[6], q[7], q[8], b.ref.len || 4.7, b.ref.wid || 1.9]); } }); // 길가에 세운 차
    const y = st.mode === 'drive' && st.car; if (y && abs(y.speed || 0) < .6 && hypot(y.pos.x - m[4], y.pos.z - m[6]) < r) L.push([y.pos.x, y.pos.z, -sin(y.yaw), -cos(y.yaw), 4.8, 2]);
    return L;
  }
  // 가로수, 가로등, 신호등, 정류장, 볼라드, 세워 둔 킥보드는 충돌 자료(coll)에 없다: 그려진 모형에서 바로 읽는다. 차 높이 아래로 내려온 부분만 막힌 것으로 본다
  const feet = new WeakMap();
  function foot(g) {
    let f = feet.get(g); if (f !== undefined) return f; f = null; const p = g.attributes?.position;
    if (p) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; }
      if (hi - lo > .3 && hi - lo < 25) { const b = [Infinity, -Infinity, Infinity, -Infinity], base = max(lo, min(0, hi)); for (let i = 0; i < p.count; i++) { const y = p.getY(i) - base; if (y < .15 && hi - base > .6 || y > 2.6) continue; const x = p.getX(i), z = p.getZ(i); b[0] = min(b[0], x); b[1] = max(b[1], x); b[2] = min(b[2], z); b[3] = max(b[3], z); } if (b[1] >= b[0] && b[1] - b[0] < 14 && b[3] - b[2] < 14) f = [...b, base]; } }
    feet.set(g, f); return f;
  }
  function posts(ag, r) {
    const m = ag.motion, L = [], root = ag.im?.parent, G = globalThis.__game;
    for (const t of G?.streamer?.boulevardTrees || []) if (abs(t.x - m[4]) < r && abs(t.z - m[6]) < r && abs(t.y - m[5]) < 6) L.push([t.x, t.z, 1, 0, .4, .4]);
    const walk = o => {
      if (o === root || o.visible === false) return;
      if (o.isInstancedMesh && o.count && o.count < 20000 && !o.isSkinnedMesh && !/people|crowd|walker|citizen|leaf|leaves|grass|water|traffic-ext|car-|glow|pool/i.test(o.name)) {
        const a = o.instanceMatrix.array, w = o.matrixWorld.elements; let f;
        for (let i = 0; i < o.count; i++) { const k = i * 16, x = a[k + 12] + w[12], y = a[k + 13] + w[13], z = a[k + 14] + w[14]; if (abs(x - m[4]) > r || abs(z - m[6]) > r || abs(y - m[5]) > 5 || w[0] !== 1) continue;
          if (f === undefined) f = foot(o.geometry); if (!f) break; const sx = hypot(a[k], a[k + 2]), sz = hypot(a[k + 8], a[k + 10]); if (!(sx > .05)) continue; const ty = y + f[4] * a[k + 5]; if (abs(ty - c.surf(x, z, m[5])) > 1.2) continue;
          const len = (f[1] - f[0]) * sx, wid = (f[3] - f[2]) * sz; if (len > 14 || wid > 14) continue; if (max(len, wid) > 1.6 && /^chunk-streamer/.test(o.name || o.parent?.name)) { L.push([x, z, 1, 0, .4, .4]); continue; } // 가지가 늘어진 나무: 줄기만
          const cx = (f[0] + f[1]) / 2, cz = (f[2] + f[3]) / 2; L.push([x + a[k] * cx + a[k + 8] * cz, z + a[k + 2] * cx + a[k + 10] * cz, a[k] / sx, a[k + 2] / sx, max(.1, len), max(.1, wid)]); }
      }
      for (const q of o.children) walk(q);
    };
    if (c.scene) walk(c.scene);
    return L.length < 3000 ? L : [];
  }
  function* search(run) {
    const { ag } = run, m = ag.motion, P = lineOf(run), track = tracker(P, ag.wid), far = min(FAR, run.turn ? 34 : max(8, run.left)), last = P.at(-1)[6];
    const queued = bodies(ag, FAR + 20), cars = queued.concat(posts(ag, FAR + 10)), dots = around(ag, FAR + 10), y0 = m[5], cells = new Map(), e0 = ag.edge, deck = e0.ys || e0.bridge;
    const solid = (r, y) => !!coll?.push && (!!coll.push(pt, r, y + .6) || !!coll.push(pt, r, y + TALL)); // 정류장 지붕처럼 위만 막힌 것도 막힌 것이다
    const cell = (x, z) => { const id = (round(x * 4) + 4e5) * 1e6 + round(z * 4) + 4e5; let v = cells.get(id); if (v === undefined) {
      const q = track(x, z), lane = q && q.l > q.lo - ag.wid / 2 - .3 && q.l < q.hi + ag.wid / 2 + .3; let g = lane ? 1 : !deck && q ? coll?.kindAt?.(x, z, true, y0) || (coll?.kindAt && q.l > 0 && q.l < c.laneRight(q.e, q.s) + APRON ? 3 : 0) : 0; if (g === 1 && q && (lane ? !q.e.sep && !q.e.ow && q.l < 0 : true)) g = 1.5;
      const y = g ? c.surf(x, z, y0) : 0; if (g && abs(y - y0) > (g === 3 ? 1 : LEVEL)) g = 0; pt.x = x; pt.z = z; if (g && solid(ag.wid / 2 + WALL, y)) g = 0; cells.set(id, v = g); } return v; };
    const tips = new Map(), corner = (x, z) => { const id = (round(x * 5) + 5e5) * 1e7 + round(z * 5) + 5e5; let v = tips.get(id); if (v === undefined) { pt.x = x; pt.z = z; tips.set(id, v = solid(.45, c.surf(x, z, y0))); } return v; };
    const clear = (q, x, z) => { for (const b of queued) { const a = (b[0] - x) * q.tx + (b[1] - z) * q.tz, s = (b[1] - z) * q.tx - (b[0] - x) * q.tz, k = abs(b[2] * q.tx + b[3] * q.tz), n = sqrt(max(0, 1 - k * k)); if (a > 0 && a < 13 + (ag.len + b[4]) / 2 && abs(s) < (ag.wid + b[5] * k + b[4] * n) / 2 + .15) return false; } return true; };
    return yield* findWay({ x: m[4], z: m[6], tx: m[7], tz: m[8], len: ag.len, wid: ag.wid, cars, dots, ground: cell, corner, on: track, need: min(7, max(2, far - 4)), far: min(far, last - 1), clear, stop: run.turn ? Infinity : run.left - 1.5, back: !!run.turn, again: run.misses > 0, info: run.info ||= {} });
  }
  /** 차 앞(가는 쪽) 길에 무엇이 있나: 거기까지 m, 없으면 Infinity */
  function free(ag, Y, look) {
    const m = ag.motion, P = Y.path, near = [], walk = around(ag, look + 6, true);
    for (const a of agents) if (a !== ag && a.active && !a.towed) { const q = a.motion; if (abs(q[4] - m[4]) < look + 14 && abs(q[6] - m[6]) < look + 14 && abs(q[5] - m[5]) < LEVEL) near.push(a); }
    const y = st.mode === 'drive' && st.car;
    // Y.i is the start of a step already partly travelled. As in drive(), the next
    // point gives its direction, including the first step after a reversal.
    for (let i = Y.i + 1, d = 0; i < P.length && d < look; i++) {
      const p = P[i]; if (p.d !== P[Y.i + 1].d) break;
      d += hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) * (i === Y.i + 1 ? 1 - Y.k : 1);
      const hit = (x, z, tx, tz, len, wid, lim) => { const g = gap(p.x, p.z, p.tx, p.tz, ag.len, ag.wid, x, z, tx, tz, len, wid); return g < lim && g < gap(m[4], m[6], m[7], m[8], ag.len, ag.wid, x, z, tx, tz, len, wid) - .02; }; // 멀어지는 것은 막지 않는다
      for (const a of near) {
        const q = a.motion, go = !(q[2] > 0) && q[1] > .4, t = go ? min(2.2, d / max(1.5, m[1])) : 0;
        // 길가로 후진할 때 뒤의 출동차도 잠깐 멈췄다가 조금씩 전진한다.
        // 경로 두 칸(각 0.3 m)과 주차 여유(0.25 m)를 남긴다. 이미 선 차 옆은 그대로 통과한다.
        const reversing = Y.stop && p.d < 0 && a.em?.state === 'drive';
        const margin = reversing ? .85 : go ? .3 : .08;
        // At a standstill the first 30 cm looks up to 200 ms ahead.
        // A fast car's tail can still be crossing the nose right now.
        if (hit(q[4] + q[7] * q[1] * t, q[6] + q[8] * q[1] * t, q[7], q[8], a.len, a.wid, margin) ||
            (go && i === Y.i + 1 && m[1] < .2 && hit(q[4], q[6], q[7], q[8], a.len, a.wid, margin))) {
          ag._who = 0; ag._wr = a; return d;
        }
      }
      if (y && hit(y.pos.x, y.pos.z, -sin(y.yaw), -cos(y.yaw), 4.8, 2, .3)) return d;
      for (const q of walk) { const t = min(1.2, d / 3); if (hit(q[0] + q[3] * t, q[1] + q[4] * t, 1, 0, .8, .8, .35)) { ag._who = 1; ag._wr = q[5]; return d; } }
    }
    return Infinity;
  }
  function dropPath(Y) {
    const P = Y.path;
    if (P.home) Y.trail = flip(P.slice(Y.i));
    // Replanning several times at the same point must not fabricate a
    // reverse trail. Keep just the part that the vehicle really travelled.
    else if (Y.i || Y.k) Y.trail = (Y.trail || []).concat(P.slice(0, Y.i + 1));
    Y.path = Y.retry = null;
    Y.wait = 0; Y.waitForGap = false;
  }
  // A spare route is only useful for the original call. Give dispatch
  // control again when the destination changes during the retry delay.
  function retireRetry(run, Y) {
    if (!Y?.retry && !Y?.waitForGap) return false;
    if ((Y.retry && Y.retry !== run.search) || run.state !== 'drive' || run.turn || run.carry) {
      dropPath(Y);
    } else if (Y.waitForGap && (run.look === 1 || run.job || run.ag.edge?.dead || run.plan?.e?.dead)) {
      if (Y.retry) run.search = null;
      dropPath(Y);
      leave(run, Y);
      return true;
    }
    return false;
  }
  function drive(run, Y, ag, m, dt) {
    if (retireRetry(run, Y)) return;
    const P = Y.path; let v = 0;
    if (!P) { m[1] = 0; c.draw?.(ag); if (run.state === 'end') { leave(run, Y); if (ag.yard === Y && !Y.path) back(run, Y); } /* 비켜 가던 중에 출동이 끝났다: 길을 다시 찾지 않고 차도로 돌아간다 */ else if ((run.misses || 0) > 1) leave(run, Y); else if (!run.search && !(run.rest > 0)) begin(run); return; }
    const last = P.length - 1, dir = P[min(last, Y.i + 1)].d;
    let rest = 0, cap = INROAD; for (let i = Y.i; i < last && rest < 14; i++) { if (P[i + 1].d !== dir) break; rest += hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z); const h = abs(turn(atan2(P[i + 1].tz, P[i + 1].tx) - atan2(P[i].tz, P[i].tx))); const lim = P[i + 1].w || P[i].w ? INWALK : h > .03 ? 4 : INROAD; cap = min(cap, sqrt(lim * lim + 5 * rest)); }
    if (dir < 0) cap = min(cap, REV);
    const end = Y.i < last - 45 || P[last].d !== dir || Y.stop ? Infinity : 0; // 마지막 토막은 서지 않고 차도로 이어 달린다
    if (end === Infinity || rest < 14 && P[min(last, Y.i + ceil(rest / .3))] !== P[last]) cap = min(cap, sqrt(5 * max(0, rest)) + .25);
    if (m[1] < .2 && Y.wait < 3 && around(ag, 8, true).some(q => abs((q[0] - m[4]) * m[7] + (q[1] - m[6]) * m[8]) < ag.len / 2 + .4 && abs((q[0] - m[4]) * m[8] - (q[1] - m[6]) * m[7]) < ag.wid / 2 + .4)) cap = 0; // 바로 옆에 사람이 있으면 지나갈 때까지 출발하지 않는다
    const f = free(ag, Y, 3 + m[1] * m[1] / 5 + m[1]); if (f < Infinity) cap = min(cap, f < .9 ? 0 : sqrt(5 * (f - .9)));
    v = min(cap, m[1] + 2.4 * dt); v = max(v, m[1] - 6 * dt, 0); if (f < .3) v = 0; m[1] = v;
    // The crossing can reopen while the planner is still working. Only
    // cancel that search when the normal live sweep lets us move again.
    if ((Y.retry || Y.waitForGap) && v > 0) {
      if (Y.retry) Y.retry = run.search = null;
      Y.waitForGap = false;
      Y.wait = run.misses = run.rest = 0;
    }
    let go = v * dt; if (v < .15) Y.wait += dt; else Y.wait = max(0, Y.wait - dt * 2);
    while (go > 0 && Y.i < last) { const a = P[Y.i], b = P[Y.i + 1], L = hypot(b.x - a.x, b.z - a.z) || 1e-6, k = L * (1 - Y.k); if (go < k) { Y.k += go / L; go = 0; } else { go -= k; Y.i++; Y.k = 0; if (P[min(last, Y.i + 1)].d !== b.d) { m[1] = 0; break; } } }
    if (P[Y.i].w) stats.walk += v * dt;
    const a = P[Y.i], b = P[min(last, Y.i + 1)], k = Y.k, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, h = atan2(a.tz, a.tx) + turn(atan2(b.tz, b.tx) - atan2(a.tz, a.tx)) * k;
    pose(ag, m, x, z, cos(h), sin(h), dt);
    const lane = place(run, ag, Y);
    if (Y.i >= last) { back(run, Y); return; }
    ag.sig = Y.stop ? 2 : 0; c.draw?.(ag);
    if (Y.stop && Y.wait > 3.5) { back(run, Y); return; }
    if (!Y.stop && !Y.retry && Y.wait > 2 + (ag.order || 0) % 5 * .3) {
      // A short bypass can bring the crew within walking distance.
      // Further out, a second crossing can block the last few metres of
      // the bypass. Once the rear has passed its start, a stopped coach
      // aligned with the lane can request signal priority again.
      if (!v && !P.home && !run.turn && !run.carry && run.state === 'drive' &&
          run.waitOnFoot && aligned(m, lane)) {
        const rejoined = dir > 0 && ag.ru && ag._who === 0 && ag._wr?.active &&
          lane.p > ag.len / 2 && hypot(m[4] - run.x, m[6] - run.z) >= run.walk;
        if (rejoined || run.waitOnFoot(run)) { back(run, Y); return; }
      }
      begin(run);
      if (!v && ag._who === 0 && ag._wr?.active && ag.ru && !P.home && !run.turn && !run.carry && run.state === 'drive') Y.retry = run.search;
      else dropPath(Y);
    }
  }
  function pose(ag, m, x, z, tx, tz, dt) {
    const hl = min(2, ag.len * .3), y = c.surf(x, z, m[5]), f = c.surf(x + tx * hl, z + tz * hl, y), r = c.surf(x - tx * hl, z - tz * hl, y), mid = (f + r) / 2, up = max(-.4, min(.4, f - r));
    m[4] = x; m[6] = z; m[5] += max(-dt * 1.4, min(dt * 1.4, (abs(mid - m[5]) < 1.5 ? mid : y) - m[5])); m[7] = tx; m[8] = tz; m[9] += turn(atan2(tx, tz) - m[9]); m[10] += (-atan2(up, hl * 2) - m[10]) * min(1, dt * 7); m[11] = 0;
  }
  /** 길 그래프 위의 자리도 함께 옮겨 둔다: 다른 차와 남은 거리 셈이 이것을 본다 */
  function place(run, ag, Y) {
    const q = Y.track(ag.motion[4], ag.motion[6]); if (!q) return; ag.edge = q.e; ag.motion[0] = q.s; ag.lo = q.l; Y.q = q;
    let bl = ag.lane, bd = Infinity; for (let i = 0, n = c.laneCount(q.e); i < n; i++) { const d = abs(c.laneOffset(q.e, i, ag.wid, q.s) - q.l); if (d < bd) { bd = d; bl = i; } } ag.lane = bl;
    return q;
  }
  const aligned = (m, q) => q?.ok && abs(turn(atan2(m[8], m[7]) - atan2(q.tz, q.tx))) < .1;
  function back(run, Y) {
    const { ag } = run; ag.yard = null; run.search = null; run.jam = 0; run.still = 0; stats.back++;
    ag.nf = ag.nx = ag.n2 = ag.n2e = ag.shiftE = ag.otE = ag._pE = ag._le = ag.cv = null; ag.turn = ag.pt = ag.swT = ag.stuckT = 0; ag.lv = 0; ag.rhT = ag.rhG = 0; ag.rhX = 0; ag._gx = NaN; ag._hs = 0;
    if (run.turn) { const t = run.turn; run.turn = null; t.done?.(); }
    c.draw?.(ag);
  }
  const flip = L => L.map((p, i) => ({ ...p, d: -(L[i + 1] || p).d })).reverse(); // d는 그 자리로 들어오는 움직임의 앞뒤
  /** 더는 길이 없다: 차도 위면 그대로 이어 달리고, 아니면 거기서 끝낸다 */
  function leave(run, Y) { const m = run.ag.motion, q = Y.track?.(m[4], m[6]); if (aligned(m,q)) { back(run, Y); return; } run.misses = 0;
    if (Y.trail?.length > 6) { Y.path = flip(Y.trail); Y.path.home = true; Y.trail = null; Y.i = Y.k = Y.wait = 0; return; } // 갇혔다: 온 길을 그대로 되짚어 차도로 물러난다
    if (++Y.n > 6) { stats.left++; run.lostWay = true; } }
  /** 정해진 길 path를 따라가 그 끝에 선다 (길가로 붙기: kerb.js). 막히면 차도 위에 선 채로 놓아준다 */
  function follow(run, path) {
    const { ag } = run, N = ag.yard = { by: run, n: 0, line: [], cum: [], dir: 1, s: 0, L: 1, v: 0, stop: true, path, i: 0, k: 0, wait: 0, track: tracker(road(ag.edge, ag.motion[0], { e: ag.edge, s: ag.edge.L, tree: new Map() }), ag.wid), drive: (a, m, d) => drive(run, N, a, m, d) };
    ag.fr = 0; ag.cv = null; ag.hl = null; ag.sa = ag.bp = ag.br = 0; ag.motion[1] = 0;
  }
  function begin(run) { stats.tries++; run.search = search(run); }
  function watch(run, dt, searching = 1) {
    const { ag } = run, m = ag.motion, Y = ag.yard;
    if (retireRetry(run, Y)) return;
    if (run.state !== 'drive' && !Y?.path) { run.search = null; run.jam = 0; return; }
    if (run.search) {
      // Blocked responders share a frame. Each advances at least one
      // generator step even when the previous one ran long.
      const t0 = performance.now(), slice = SLICE / searching;
      do {
        const r = run.search.next(); if (!r.done) continue; run.search = null; const w = r.value;
        // The blocking car can leave just after the last search slice.
        // Keep the live collision sweep during the first retry delay.
        // A second miss takes the usual path back to the lane.
        if (Y?.retry) {
          if (w || run.misses) dropPath(Y);
          else { Y.retry = null; Y.wait = 0; Y.waitForGap = true; }
        }
        if (run.turn && !run.turn.set) { run.turn.set = true; begin(run); break; }
        run.misses = w ? 0 : (run.misses || 0) + 1; if (!w) { run.rest = min(5, 1 + run.misses); if (run.misses > 9 && !Y) { run.lostWay = true; stats.left++; } if (run.turn && !Y) { run.turn = null; run.rest = 8; } else if (!Y && run.misses === 2 && turnBack) run.search = turnBack(run); break; }
        if (hypot(m[4] - w[0].x, m[6] - w[0].z) > .6 || !ag.active) break; // 그새 움직였다
        stats.found++; const track = tracker(lineOf(run), ag.wid), N = Y?.by === run ? Y : ag.yard = { by: run, n: 0, line: [], cum: [], dir: 1, s: 0, L: 1, v: 0, wait: 0, drive: (a, mm, d) => drive(run, N, a, mm, d) };
        Object.assign(N, { path: w, i: 0, k: 0, n: 0, wait: 0, track }); ag.fr = 0; ag.cv = null; ag.hl = null; ag.sa = ag.bp = ag.br = 0; run.jam = 0; break;
      } while (performance.now() - t0 < slice);
      stats.ms += performance.now() - t0; return;
    }
    run.rest = max(0, (run.rest || 0) - dt); if (Y) return;
    run.jam = m[1] < .5 && !(m[2] > 0) ? (run.jam || 0) + dt : 0;
    if (run.jam > WAIT && !run.rest && run.plan && !run.job && (run.left > 28 || run.still > 14 && run.left > 9) && ag.edge && !ag.edge.dead && !ag.leader?.active && !ag._wr?.rl && !ag.skid && ag.ru && !ag.wild) {
      // 보행 가능한 현장 바로 앞에서는 새 우회만 잠시 보류한다. 차가 움직이면 평소처럼 계속 주행한다.
      if (!run.carry && !run.turn && run.waitOnFoot?.(run)) run.rest = 1;
      else begin(run);
    }
  }
  return { watch, stats, road, posts, bodies, around, follow };
}
