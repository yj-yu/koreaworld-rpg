// 길을 막은 현장을 돌아 지나가기 (번들 밖 모듈, dispatch.js가 부른다)
// 부서진 차, 고깔, 서 있는 순찰차와 구급차, 소방차, 견인차가 막은 자리 앞에서 보통 차들이 줄지어 서지 않고 옆으로 빠져나간다.
//  - 막히지 않은 제 차로가 있으면 그리로 붙어 지나가고, 없으면 중앙선을 넘어, 그래도 좁으면 보도를 바퀴 하나 폭만큼 밟고 지나간다.
//  - 마주 오는 차와 함께 지날 폭이 안 되면 한쪽씩 몇 대씩 번갈아 간다. 견인차가 자리를 잡는 동안(hold)은 둘 다 기다린다.
//  - 지나가는 동안은 이 모듈이 직접 몬다(교통이 ag.yard가 있는 차를 dispatch.js yardStep으로 넘긴다). 다 지나면 제 차로에 돌려놓는다.
// 근거: 도로교통법 제13조 3항 4호(도로의 파손, 공사, 그 밖의 장애로 오른쪽을 지날 수 없으면 가운데나 왼쪽으로 지날 수 있다), 제5조(경찰공무원의 수신호를 따른다).
// 추정과 단순화: 속도, 간격, 번갈아 가는 대수와 시간, 보도를 밟는 폭. 보도에서는 사람과 벽, 기둥 앞에서 선다.
//
// Ordinary cars pass a blocked spot: over a free lane, else over the centre line, else with one wheel on the pavement. Where both
// directions do not fit side by side they take turns.
//   createService(c) -> { zones, frame }.   Along a zone everything is measured in S (m along the road) and lo (m to its right), see chainOf in wrecks.js
//   scene.hold (wrecks.js): nobody enters.   scene.wait: the queue behind the wreck has to wait for oncoming cars (the officer's baton shows it)
import { chainOf } from './wrecks.js';
import { wear } from './vehicle-wear.js';
const { min, max, abs, hypot, sqrt, sin, cos, atan2, floor } = Math;
const SEE = 320, JOIN = 42;        // 플레이어 둘레 m, 한 현장으로 묶는 거리
const UP = 85, DOWN = 60;          // 현장 앞뒤로 재는 길이 (m)
const REACH = 46;                  // 이만큼 앞에서부터 이 모듈이 몬다 (m)
const EDGE = .3, SIDE = .4;        // 연석과의 틈, 막은 것 옆에 남기는 틈 (m)
const KERB = 1.5;                  // 보도를 밟는 가장 큰 폭 (m)
const FAST = 5.5, WALK = 2.2;      // 옆을 지나는 빠르기, 보도를 밟고 지나는 빠르기 (m/s)
const BRAKE = 2.4, GAS = 1.8, GAP = 1.5; // 감속, 가속 (m/s²), 앞차 뒤에 남기는 거리 (m)
const TURN = 14, MANY = 5;         // 마주 오는 차가 기다리면 이만큼(초) 또는 이만큼(대) 보내고 바꾼다
const SLOPES = [.3, .5, .75, 1];   // 앞으로 1 m 갈 때 옆으로 옮기는 거리. 될 수 있으면 완만하게
const AIM = 2.4;                   // 이만큼 앞을 보고 핸들을 돌린다 (m)
const THINK = .15;                 // 이만큼(초)마다 둘레를 살피고 정한다. 그 사이에는 정한 대로 움직인다
const STEP = 2;                    // 폭을 재는 간격 (m)
const clamp = (v, a, b) => a > b ? (a + b) / 2 : max(a, min(b, v));

/** 막힌 띠 옆의 빈 폭에서 차가 지나갈 가운데 자리. free: [왼쪽 끝, 오른쪽 끝, 왼쪽 보도, 오른쪽 보도], side: 막은 것의 왼쪽(-1)이나 오른쪽(1)으로.
 *  own: 가던 자리, half: 차 폭의 반. 못 지나가면 null */
export function gapFor([l, r, pl, pr], bl, br, side, own, half) {
  const a = side < 0 ? l + EDGE + half : br + SIDE + half, b = side < 0 ? bl - SIDE - half : r - EDGE - half;
  if (a <= b) return clamp(own, a, b);
  if (side < 0) return b >= l - pl + half ? b : null;
  return a <= r + pr - half ? a : null;
}

export function createService(c) {
  const { st, agents, dispatch } = c, zones = [], stats = { zones: 0, passed: 0, over: 0, kerb: 0, turns: 0 }, probe = { x: 0, z: 0 };
  let look = 0, serial = 0;
  const near = (x, z, f) => c.eachNear(x, z, e => { if (!e.dead) f(e); }, 1);
  const wrecks = () => dispatch.services.find(s => s.wrecks);
  // A stranded car is part of the obstruction. Never hand its wheel to the
  // passing controller when its own tow truck parks nearby.
  const shut = a => a.condition === 0 || c.G?.()?.weather?.winter?.stranded?.(a);

  // ---- 막은 것들 ----
  function blockers() {
    const out = [], P = st.pos, sc = wrecks()?.scene, busy = sc?.tow?.moving && sc.tow.run?.ag, /* 자리를 잡으려고 움직이는 견인차 때문에 옆을 새로 재지 않는다 */ put = (id, m, len, wid, yaw, e) => { if (hypot(m[4] - P.x, m[6] - P.z) < SEE) out.push({ id, x: m[4], z: m[6], y: m[5], len, wid, yaw, e }); };
    for (const a of agents) if (a.active && a !== busy && !a.towed && a.edge && !a.yard && (shut(a) && !a.skid || a.em?.state === 'there' && !a.em.post /* 고깔 안에 선 검문소 순찰차: 차들은 이미 옆 차로로 지난다 */ && a.kind !== 'taxi')) put(a, a.motion, a.len, a.wid, a.motion[9], a.edge);
    for (const w of wear()?.recs ? wrecks()?.wrecks?.() || [] : []) if (w.me || w.ag?.parked) out.push({ id: w.id, x: w.x, z: w.z, y: w.y, len: w.len, wid: w.wid, yaw: w.yaw, e: null });
    return out;
  }
  const body = (ch, b) => { const [s, l] = ch.proj(b.x, b.z), p = ch.at(s), a = b.yaw - atan2(p.tx, p.tz), sn = abs(sin(a)), k = abs(cos(a)); return { s, l, hs: (b.len * k + b.wid * sn) / 2, hl: (b.wid * k + b.len * sn) / 2 }; };

  // 서 있는 것은 옮겨지기 전까지 다시 재지 않는다
  const kept = (z, b) => { let k = z.kept.get(b.id); if (!k || k.x !== b.x || k.z !== b.z || k.yaw !== b.yaw) z.kept.set(b.id, k = { x: b.x, z: b.z, yaw: b.yaw, at: body(z.ch, b) }); return { ...k.at }; };

  // ---- 현장 하나 ----
  function open(b) {
    const E = new Set(), e0 = b.e; near(b.x, b.z, e => E.add(e)); E.add(e0);
    let first = e0, back = 0; const at = [0, 0, 0, 0];
    { let s = 0, bd = Infinity; for (let q = 0; q <= e0.L; q += 2) { at[0] = q; c.sample(e0, at, at); const d = hypot(at[0] - b.x, at[1] - b.z); if (d < bd) { bd = d; s = q; } } back = s; }
    for (let n = 0; n < 8 && back < UP; n++) {
      let best = null, bd = .9; for (const e of E) if (e.v === first.u && e.u !== first.v && !e.cf && !e.ys && !e.ring) { const d = e.dx1 * first.dx0 + e.dz1 * first.dz0; if (d > bd) { bd = d; best = e; } }
      if (!best) break; first = best; back += best.L; near(best.pts ? best.pts[0] : b.x, best.pts ? best.pts[1] : b.z, e => E.add(e));
    }
    const ch = chainOf(first, b, [...E], c.sample, DOWN); if (!ch.links.some(l => l.e === e0)) return null;
    for (const l of ch.links) l.r = l.e.sep || l.e.ow || l.e.ys ? null : [...E].find(e => e.u === l.e.v && e.v === l.e.u && !e.ow && !e.sep && abs(e.L - l.e.L) < 3) || null;
    const z = { id: ++serial, seed: b.id, x: b.x, z: b.z, y: b.y, ch, box: [0, 0, 0, 0], rows: [], turn: 0, since: 0, sent: 0, side: 0, cars: new Map(), kept: new Map(), t: 0 };
    const n = floor(ch.len / STEP) + 1; z.pts = Array.from({ length: n }, (_, i) => ch.at(i * STEP)); z.free = Array(n);
    zones.push(z); stats.zones++; return z;
  }
  const local = (z, x, zz) => { // 가까운 자리만 빠르게 재기
    let i = 0, bd = Infinity; z.pts.forEach((p, k) => { const d = (p.x - x) ** 2 + (p.z - zz) ** 2; if (d < bd) { bd = d; i = k; } });
    const p = z.pts[i], dx = x - p.x, dz = zz - p.z; return [i * STEP + dx * p.tx + dz * p.tz, dz * p.tx - dx * p.tz];
  };
  /** S에서 차도의 왼쪽 끝, 오른쪽 끝, 그 밖으로 바퀴를 올릴 수 있는 보도 폭 */
  function room(z, i) {
    if (z.free[i]) return z.free[i];
    const p = z.pts[i], e = p.e, two = !e.sep && !e.ow && !e.ys, l = c.laneMin(e, 0, p.s) - .3, r = c.laneRight(e, p.s);
    const pave = (from, d) => { let w = 0; for (let k = .25; k <= KERB + .3; k += .25) { probe.x = p.x - p.tz * (from + d * k); probe.z = p.z + p.tx * (from + d * k); if (c.coll?.kindAt && c.coll.kindAt(probe.x, probe.z) === 0 || c.coll?.push?.(probe, .3, z.y + .8)) break; w = k; } return max(0, min(KERB, w - .25)); };
    return z.free[i] = [l, r, two ? pave(l, -1) : 0, pave(r, 1)];
  }
  const span = (z, a, b) => { const o = [-Infinity, Infinity, Infinity, Infinity], n = z.pts.length - 1; for (let i = clamp(floor(a / STEP), 0, n), k = clamp(floor(b / STEP) + 1, 0, n); i <= k; i++) { const q = room(z, i); o[0] = max(o[0], q[0]); o[1] = min(o[1], q[1]); o[2] = min(o[2], q[2]); o[3] = min(o[3], q[3]); } return o; };

  function measure(z, all, scene) {
    const ch = z.ch, B = z.blocks = [];
    for (const b of all) { if (hypot(b.x - z.x, b.z - z.z) > UP || abs(b.y - z.y) > 4) continue; const q = kept(z, b), [l, r] = room(z, clamp(floor(q.s / STEP), 0, z.pts.length - 1)); if (q.s < 1 || q.s > ch.len - 1 || q.l - q.hl > r + .2 || q.l + q.hl < l - .2) continue; q.id = b.id; B.push(q); }
    if (!B.some(b => b.id === z.seed)) { if (!B.length) return false; z.seed = B[0].id; }
    if (scene && hypot(scene.x - z.x, scene.z - z.z) < JOIN) {
      z.scene = scene; for (const q of wrecks()?.props?.cones || []) if (q.on && q.tip < 1) { const [s, l] = local(z, q.x, q.z); if (s > 1 && s < ch.len - 1) B.push({ s, l, hs: .2, hl: .2, cone: true }); }
    } else z.scene = null;
    // 이어진 것들만: 씨앗에서 JOIN 안
    const seed = B.find(b => b.id === z.seed); let a = seed.s - seed.hs, b = seed.s + seed.hs;
    for (let more = true; more;) { more = false; for (const q of B) if (!q.in && q.s + q.hs > a - JOIN && q.s - q.hs < b + JOIN) { q.in = more = true; a = min(a, q.s - q.hs); b = max(b, q.s + q.hs); } }
    z.blocks = B.filter(q => q.in); z.a = a; z.b = b;
    // 2 m마다 막힌 띠 [왼쪽 끝, 오른쪽 끝]와 빈 차도
    const e = ch.at((a + b) / 2).e, s = ch.at((a + b) / 2).s, n = c.laneCount(e), own = i => c.laneOffset(e, i, 1.9, s), R = z.rows = []; let bl = Infinity, br = -Infinity;
    for (let i = max(0, floor((a - 2) / STEP)); i <= min(z.pts.length - 1, floor((b + 2) / STEP) + 1); i++) {
      const at = i * STEP; let l = Infinity, r = -Infinity; for (const q of z.blocks) if (at > q.s - q.hs - STEP && at < q.s + q.hs + STEP) { l = min(l, q.l - q.hl); r = max(r, q.l + q.hl); }
      if (l < Infinity) R.push({ s: at, l, r, f: room(z, i) }); bl = min(bl, l); br = max(br, r);
    }
    z.bl = bl; z.br = br; const f = z.f = span(z, a - 2, b + 2), worst = (d, i) => { let g = d < 0 ? Infinity : -Infinity; for (const q of R) { const v = gapFor(q.f, q.l, q.r, d, own(i), .95) ?? gapFor(q.f, q.l, q.r, -d, own(i), .95); if (v === null) return null; g = d < 0 ? min(g, v) : max(g, v); } return g; };
    // 어느 쪽으로: 보도를 덜 밟고 제 차로에서 덜 벗어나는 쪽
    const cost = d => { let best = Infinity; for (let i = 0; i < n; i++) { const g = worst(d, i); if (g === null) continue; const kerb = max(0, f[0] + EDGE + .95 - g, g - (f[1] - EDGE - .95)); best = min(best, abs(g - own(i)) + kerb * 6 + (g - .95 < min(0, own(0) - 1.6) ? 3 : 0)); } return best; };
    const L = cost(-1), Q = cost(1), want = z.scene?.shut ? z.scene.side : 0, pick = want && (want < 0 ? L : Q) < Infinity ? want : L <= Q ? -1 : 1, best = pick < 0 ? L : Q;
    if (!z.side || pick !== z.side && ((z.side < 0 ? L : Q) > best + 2.5 || want === pick)) z.side = pick;
    z.shut = best === Infinity;
    // 막힌 앞뒤로 옆으로 옮길 자리
    const by = (q, d, o) => gapFor(q.f, q.l, q.r, d, o, .95) ?? gapFor(q.f, q.l, q.r, -d, o, .95) ?? o, o0 = own(z.side < 0 ? n - 1 : 0);
    z.pre = max(5, max(...R.map(q => abs(by(q, z.side, o0) - o0))) / .32 + 5);
    // 맞은편 차로를 쓰거나, 마주 오는 차가 이쪽으로 넘어오나
    const r = ch.links.find(l => l.e === e)?.r, their = r ? -c.laneOffset(r, 0, 1.9, r.L - s) : 0, wide = 1.9 + .35;
    z.cross = !!r && R.some(q => { let v = Infinity; for (let i = 0; i < n; i++) v = min(v, by(q, z.side, own(i))); return v < their + wide || by(q, -1, their) > own(0) - wide; });
    z.two = z.cross && z.side < 0 && bl - SIDE - f[0] >= 5.9;     // 그래도 큰 차 둘이 나란히 지날 폭
    z.oncoming = !!r && (z.cross || bl < their + .95 + SIDE);                  // 마주 오는 차도 비켜야 한다
    return true;
  }
  /** S에서 이 차의 제 차로 가운데. d: 길을 따라가면 1, 마주 오면 -1 */
  function lane(z, q, S) {
    const L = z.ch.links; S = clamp(S, 0, z.ch.len); let k = L[0]; for (const l of L) if (l.o <= S) k = l;
    const s = max(0, min(k.e.L, S - k.o)), r = k.r; if (q.d > 0) return c.laneOffset(k.e, min(q.lane, c.laneCount(k.e) - 1), q.ag.wid, s);
    return r ? -c.laneOffset(r, min(q.lane, c.laneCount(r) - 1), q.ag.wid, r.L - s) : q.lo;
  }
  /** S에서 이 차가 있을 자리 */
  function goal(z, q, S) {
    // 들어갈 때는 미리 비키고, 다 지나면 바로 돌아온다
    const h = q.ag.len / 2 + 1.2, on = max(h, z.pre - 2), a = q.d > 0 ? S - h : S - on, b = q.d > 0 ? S + on : S + h, wid = q.ag.wid / 2, f = z.box; f[0] = -Infinity; f[1] = f[2] = f[3] = Infinity; let bl = Infinity, br = -Infinity, hl = Infinity, hr = -Infinity, al = Infinity, ar = -Infinity;
    for (const w of z.rows) { if (w.s < a) continue; if (w.s > b) break; f[0] = max(f[0], w.f[0]); f[1] = min(f[1], w.f[1]); f[2] = min(f[2], w.f[2]); f[3] = min(f[3], w.f[3]); bl = min(bl, w.l); br = max(br, w.r); if (abs(w.s - S) <= h - .9) { hl = min(hl, w.l); hr = max(hr, w.r); } else if ((w.s - S) * q.d > 0) { al = min(al, w.l); ar = max(ar, w.r); } }
    if (bl === Infinity) return lane(z, q, S);
    const side = q.d > 0 ? z.side : -1; if (q.aside) return side < 0 ? f[0] - f[2] + wid : f[1] + f[3] - wid; // 사이렌을 켠 차가 마주 온다: 바깥으로 바짝 붙어 길을 낸다
    let own = lane(z, q, S); if (z.two) { if (q.d < 0) bl -= SIDE + 2.6; else own = bl - SIDE - wid; }
    const g = gapFor(f, bl, br, side, own, wid); if (g !== null) return g;
    // 앞의 것까지 한 번에 비킬 수 없으면(어긋나 서 있으면) 지금 옆에 있는 것부터, 옆이 비었으면 앞의 것을
    const [l, r] = hl < Infinity ? [hl, hr] : al < Infinity ? [al, ar] : [bl, br]; return gapFor(f, l, r, side, own, wid) ?? gapFor(f, l, r, -side, own, wid);
  }

  // ---- 맡아 모는 차 ----
  const linkOf = (z, e) => { for (const l of z.ch.links) if (l.e === e) return [l, 1]; else if (l.r === e) return [l, -1]; return null; };
  function take(z, ag, d, S) {
    const q = { ag, d, z, S, lo: d * ag.lo, v: ag.motion[1], lane: ag.lane, spawn: ag.spawnN, go: false, t: 0, still: 0, slope: 0, wait: ag.slot % 4 * THINK / 4 - THINK, drive };
    ag.yard = q; ag.cv = null; ag.swT = ag.stuckT = 0; ag.pt = 0; ag.sig = 0; z.cars.set(ag, q); return q;
  }
  function leave(q) {
    const { ag, z } = q; z.cars.delete(ag); if (ag.yard !== q) return; ag.yard = null; if (ag.spawnN !== q.spawn || !ag.active) return;
    ag.shiftE = ag.edge; ag._le = ag.edge; ag._pE = ag.cv = ag.otE = ag.shut = null; ag.swT = ag.stuckT = ag.blockT = ag.blockRecycle = ag.sig = 0; ag.lv = 0; ag.sa = 0; ag.held = 0;
  }
  /** 차를 길 좌표대로 놓는다 */
  function pose(q, dt) {
    const { ag, z, d } = q, m = ag.motion, p = z.ch.at(q.S, q.lo), l = z.ch.links.find(k => k.e === p.e), e = d > 0 ? p.e : l.r || ag.edge;
    if (e !== ag.edge) { ag.edge = e; ag.nf = ag.nx = ag.n2 = ag.n2e = null; ag.turn = 0; ag.servedStop = false; }
    m[0] = d > 0 ? p.s : max(0, e.L - p.s); m[1] = q.v; ag.lo = d * q.lo; const look = q.seen !== q.plans; q.seen = q.plans; if (look) { let b = Infinity; for (let i = 0; i < c.laneCount(e); i++) { const o = abs(c.laneOffset(e, i, ag.wid, m[0]) - ag.lo); if (o < b) { b = o; ag.lane = i; } } }
    m[4] = p.x; m[6] = p.z; m[7] = p.tx * d; m[8] = p.tz * d;
    const yaw = atan2(m[7], m[8]) - Math.atan(q.slope * d), dy = atan2(sin(yaw - m[9]), cos(yaw - m[9])); m[9] += dy * min(1, dt * (2 + q.v * 1.2)); ag.sa = clamp(-dy, -.5, .5);
    if (look) { const w = ag.wid * .42, k = [-w, w].map(o => c.surf(p.x - p.tz * o, p.z + p.tx * o, m[5])).filter(y => abs(y - m[5]) < 1), y = k.length ? (k[0] + k[k.length - 1]) / 2 : m[5]; q.y = y; }
    m[5] += clamp(q.y - m[5], -1.4 * dt, 1.4 * dt);
  }
  /** 이 기울기로 갈 때 처음 닿는 데까지의 거리 [m, 닿은 것의 빠르기]. 갈 자리가 없으면 0 */
  function free(q, slope, reach) {
    const { z, d, ag } = q, w = ag.wid / 2, h = ag.len / 2; let S = q.S, lo = q.lo, D = 0; const A = q.near;
    while (D < reach) {
      const g = goal(z, q, S + d * AIM * .5); if (g === null) return [D, 0, null];
      const dl = clamp((g - lo) / AIM, -slope, slope) * .6, sn = abs(dl) / .6 / hypot(1, dl / .6), k = sqrt(1 - sn * sn), hs = h * k + w * sn, hl = w * k + h * sn; S += d * .6; lo += dl; D += .6;
      for (const o of A) {
        if (o.v * d > .5 && abs(o.s - q.S) < h + o.hs + 2.5) { // 나란히 달리는 차 앞으로 끼어들지 않는다. 앞선 차는 그대로 간다
          const at = o.s + o.v * D / max(1.5, q.v), y0 = abs(o.l - q.lo) - w - o.hl; if (abs(at - S) < hs + o.hs + .4 && abs(o.l - lo) - hl - o.hl < .1 && y0 > -.1 && (!o.q || (o.s - q.S) * d > 0)) return [max(0, D - .6), max(0, o.v * d - 1.5), o];
        } const ds = (o.s - S) * d; if (ds < -.5 && !(o.v * d > 0)) { if (ds < -hs - o.hs) continue; }
        const x = abs(o.s - S) - hs - o.hs, y = abs(o.l - lo) - hl - o.hl; if (x > 0 || y > (o.soft ? .35 : .04)) continue;
        const x0 = abs(o.s - q.S) - h - o.hs, y0 = abs(o.l - q.lo) - w - o.hl; if (x0 <= 0 && y0 <= .1 && (y0 > -.15 ? y >= y0 - .005 : ds < 0)) continue; // 이미 곁에 붙어 있던 것에서는 멀어질 수만 있다
        return [max(0, D - .6), max(0, o.v * d), o];
      }
    }
    return [reach, 99, null];
  }
  /** 앞을 살펴 얼마나 꺾을지, 어디까지 갈지 정한다 */
  function plan(q) {
    q.plans = (q.plans || 0) + 1; q.wait += q.go || q.v > .1 ? THINK : THINK * 3; const { z, d } = q, h = q.ag.len / 2;
    const reach = 8 + q.v * q.v / (2 * BRAKE) + q.v, wide = h + q.ag.wid / 2; q.near = z.things.filter(o => { const a = (o.s - q.S) * d; return o.ref !== q.ag && a > -wide - o.hs - 2.5 && a < reach + 1 + wide + o.hs + 2.5; }); let pick = null; for (const s of q.v > 3 ? SLOPES.slice(0, 2) : SLOPES) { const f = free(q, s, reach); if (!pick || f[0] > pick[1][0] + 1) pick = [s, f]; if (f[0] >= reach) break; }
    if (pick[1][0] < .7 && q.go && pick[1][2]) { const f = free(q, 0, reach); const o = pick[1][2], by = abs(o.s - q.S) < h + o.hs; if (by && o.v * d > .5) pick[0] = 0; else if (f[0] > pick[1][0] + (by ? .5 : 3)) pick = [0, f]; } // 옆에 선 것 때문에 꺾을 수 없으면 곧장 간다. 달리는 차 옆이면 늦추기만 하고 뒤로 빠진 다음 꺾는다
    q.steer = pick[0]; [q.D, q.u, q.who] = pick[1]; q.g = goal(z, q, q.S + d * AIM * .5) ?? q.lo; q.home = abs(lane(z, q, q.S) - q.lo) < .5; // home: 제 차로로 돌아왔다. 가운데 선에 걸친 채 놓아주면 신호 앞에서 마주 오는 차를 막는다
  }
  function drive(ag, m, dt) {
    const q = this, { z, d } = q; if (!dt) return;
    if (ag.spawnN !== q.spawn || !ag.edge || shut(ag) || ag.em || ag.pursuit || ag.skid || !zones.includes(z)) { leave(q); return; }
    q.t += dt;
    if (q.idle && q.go === q.idleGo && !q.yield && q.wait > dt) { q.wait -= dt; q.still += dt; q.jam += dt; m[1] = m[2] = 0; c.draw?.(ag); return; } // 서서 기다리는 차는 다음에 살필 때까지 그대로 있다
    const h = ag.len / 2, nose = q.S + d * h, tail = q.S - d * h, line = d > 0 ? z.a - z.pre : z.b + z.end, toGo = (line - nose) * d;
    const inside = d > 0 ? q.S < z.b + z.pre : q.S > z.a - z.pre, out = d > 0 ? tail > z.b + .5 : tail < z.a - .5;
    let cap = !inside ? 9 : toGo > 0 ? sqrt(FAST * FAST + 2 * BRAKE * toGo) : FAST; cap = min(cap, 11);
    const [l, r] = z.f, lo = q.lo, kerb = max(0, l + .1 + ag.wid / 2 - lo, lo - (r - .1 - ag.wid / 2)); if (kerb > .05) cap = min(cap, WALK);
    if (!q.go) cap = min(cap, toGo > .2 ? sqrt(2 * BRAKE * max(0, toGo - .2)) : 0);
    // 되도록 완만하게 비키고, 막은 것 바로 뒤에 섰으면 핸들을 더 꺾는다
    q.aside = d < 0 && z.sirens.some(o => o.d > 0 && (o.s - q.S) * d > -4 && (o.s - q.S) * d < 45); if (q.aside) cap = min(cap, z.sirens.some(o => o.d > 0 && abs(o.s - q.S) < 22) ? 1.5 : 4);
    if ((q.wait -= dt) <= 0) plan(q); const { D, u, who } = q;
    if (u < 90) cap = min(cap, sqrt(u * u + 2 * BRAKE * max(0, D - (who?.still || !who ? .5 : GAP))));
    if (cap < .3 || q.yield) cap = 0;
    m[2] = 0; const v0 = q.v; q.v = max(0, q.v + clamp(cap - q.v, -7 * dt, GAS * dt)); if (!cap && q.v < .08) q.v = 0; ag.brk = cap < v0 - .1 || q.v < .3;
    q.still = q.v < .1 ? q.still + dt : 0; if (abs(q.S - (q.mark ?? 1e9)) > 1) { q.mark = q.S; q.jam = 0; } else q.jam += dt; // jam: 1 m도 못 간 시간
    q.idle = !cap && !q.v && q.posed; q.idleGo = q.go; let ds = q.v * dt;
    if (q.yield && q.v < .1 && back(q)) { ds = -1.4 * dt; } // 비켜 나갈 자리가 없으면 조금 물러난다
    if (ds > 0) { const g = q.g, want = clamp((g - q.lo) / AIM, -q.steer, q.steer); q.D = max(0, q.D - ds); q.slope += clamp(want - q.slope, -3 * ds, 3 * ds); const k = ds / hypot(1, q.slope); q.S += d * k; const n = q.lo + q.slope * k; q.lo = (g - q.lo) * (g - n) < 0 ? g : n; }
    else if (ds < 0) { // 물러나며 비킬 쪽으로, 기다릴 차는 제 차로로 옮긴다
      q.S += d * ds; const w = clamp((q.go ? goal(z, q, q.S + d * (h + 3)) ?? q.lo : lane(z, q, q.S)) - q.lo, .35 * ds, -.35 * ds); if (!z.things.some(o => o.ref !== ag && abs(o.s - q.S) < h + o.hs + .3 && abs(o.l - q.lo - w) < ag.wid / 2 + o.hl + .15 && (o.l - q.lo) * w > 0)) { q.lo += w; q.slope = w / ds; } else q.slope = 0;
    }
    if (ds || !q.posed) { pose(q, dt); q.posed = true; } else m[1] = 0; ag.sig = q.go && inside && !out ? (z.side * d < 0) === (d > 0) ? 1 : 2 : 0;
    if (kerb > .05 && !q.up) { q.up = 1; stats.kerb++; }
    c.draw?.(ag);
    const e = ag.edge, fit = ag.lo > c.laneMin(e, ag.wid, m[0]) - .05 && ag.lo < c.laneRight(e, m[0]) - ag.wid / 2 - .25; q.fit = fit;
    if (out && fit && (q.home || (d > 0 ? q.S > z.b + z.pre + 6 : q.S < z.a - z.pre - 6) || e.el >= 0 && e.L - m[0] < 6)) { stats.passed++; if (z.cross && d > 0) stats.over++; leave(q); }
    else if (q.S < 1 || q.S > z.ch.len - 1) leave(q);
  }
  /** 뒤가 비어 있나 */
  const back = q => !q.z.things.some(o => { if (o.ref === q.ag) return false; const a = (q.S - o.s) * q.d, far = a - q.ag.len / 2 - o.hs; if (!(a > 0 && far < .9)) return false; const w = o.still && !q.go ? max(0, far) * .35 : 0, l = q.lo + (w && clamp(lane(q.z, q, q.S) - q.lo, -w, w)); return abs(o.l - l) < q.ag.wid / 2 + o.hl; }) && (q.d > 0 ? q.S > 4 : q.S < q.z.ch.len - 4);

  // ---- 한 프레임 ----
  function things(z) {
    z.sirens = []; const T = z.things = z.blocks.map(b => ({ ...b, still: true, v: 0, ref: typeof b.id === 'object' ? b.id : null })), seen = new Set(z.blocks.map(b => b.id)), add = (x, zz, y, o) => { if (abs(y - z.y) > 4) return; const [s, l] = local(z, x, zz); if (s > -3 && s < z.ch.len + 3 && abs(l) < 24) T.push({ s, l, ...o }); };
    for (const a of agents) {
      if (!a.active || !a.edge || seen.has(a)) continue; const m = a.motion; if (abs(m[4] - z.x) > 130 || abs(m[6] - z.z) > 130) continue;
      const q = z.cars.get(a); if (q && a.yard === q) { const sn = abs(sin(Math.atan(q.slope))); T.push({ s: q.S, l: q.lo, hs: a.len / 2, hl: a.wid / 2 + sn * a.len * .3, v: q.v * q.d, ref: a, q }); continue; }
      const [s, l] = local(z, m[4], m[6]); if (s < -5 || s > z.ch.len + 5 || abs(l) > 20) continue; const p = z.pts[clamp(floor(s / STEP), 0, z.pts.length - 1)], k = m[7] * p.tx + m[8] * p.tz, sn = sqrt(max(0, 1 - k * k)), ck = abs(k);
      T.push({ s, l, hs: (a.len * ck + a.wid * sn) / 2, hl: (a.wid * ck + a.len * sn) / 2, v: m[1] * k, ref: a }); if (a.sr && a.em && a.em.state !== 'there' && linkOf(z, a.edge)) { const o = T[T.length - 1]; o.d = linkOf(z, a.edge)[1]; z.sirens.push(o); }
    }
    if (st.mode === 'drive' && st.car && !seen.has('me')) { const y = st.car.yaw, p = z.pts[0], v = st.car.speed || 0; add(st.car.pos.x, st.car.pos.z, st.car.pos.y, { hs: 2.4, hl: 1.05, v: -v * (sin(y) * p.tx + cos(y) * p.tz), ref: st.car }); }
    if (c.obs) c.obs(z.x, z.z, 60, o => { if (o.kind !== 1 && o.kind !== 2 && o.kind !== 4 || o.kind === 1 && o.ref === z.scene) return; const w = .5; add(o.x + (o.vx || 0) * w, o.z + (o.vz || 0) * w, o.y, { hs: min(.9, o.r) + abs(o.vx || 0) * .1, hl: min(.9, o.r), v: 0, soft: true, ref: o.ref }); });
  }
  function control(z, dt) {
    // 마주 오는 차가 기다리는 선: 지나온 긴 차가 제 차로로 다 돌아올 만큼 떨어뜨린다. 안 그러면 현장을 막 벗어난 버스와 코를 맞댄다
    let long = 0; for (const o of z.things) if (o.ref?.edge && o.ref.len > long && !o.still && o.s > z.a - 25 && o.s < z.b + 25 && (o.q ? o.q.d : linkOf(z, o.ref.edge)?.[1]) > 0) long = o.ref.len;
    const hold = !!z.scene?.hold; z.end = max(z.pre, hold ? 26 : z.oncoming ? min(26, z.pre + long - 1) : 0);
    const side = { 1: [], [-1]: [] }, in_ = { 1: 0, [-1]: 0 }; let busy = 0;
    for (const q of z.cars.values()) if (q.go) { const h = q.ag.len / 2; if (q.d > 0 ? q.S - h < z.b + 1.5 || !q.fit || q.lo - q.ag.wid / 2 < z.inner : q.S + h > z.a - z.pre) in_[q.d]++; } else side[q.d].push(q);
    // 견인차와 사고 차 사이에 낀 차들: 견인차가 움직이기 전에 먼저 빠져나간다
    const tow = hold && !z.scene.tow?.moving && z.scene.tow?.run?.ag, from = tow ? local(z, tow.motion[4], tow.motion[6])[0] : Infinity, boxed = q => q.d > 0 && q.S > from && q.S < z.b;
    side[1].sort((a, b) => b.S - a.S); side[-1].sort((a, b) => a.S - b.S);
    // 사이렌을 켠 차가 오는 쪽을 먼저 비운다. 마주 오는데 아직 맡지 못한 차가 안에 있으면 기다린다
    if (z.scene) z.scene.busy = in_[1] + in_[-1] > 0 || side[1].some(boxed); let sir = 0; for (const o of z.things) { const a = o.ref; if (!a?.edge || o.q || z.blocks.some(b => b.id === a)) continue; const d = o.v > .2 ? 1 : o.v < -.2 ? -1 : 0; if ((a.sr || a.pursuit) && a.em?.state !== 'there' && o.s > z.a - 90 && o.s < z.b + 90 && linkOf(z, a.edge)) sir = linkOf(z, a.edge)[1]; if (d < 0 && z.cross && !z.two && o.s > z.a - z.pre && o.s < z.b + z.pre + 4 && o.l + o.hl > (z.f[0] - 1) && linkOf(z, a.edge)) busy = -1; }
    const room = d => { // 지나간 뒤에 설 자리
      let rear = Infinity; const from = d > 0 ? z.b : z.a, need = [...z.cars.values()].filter(q => q.go && q.d === d && (q.d > 0 ? q.S < z.b + 8 : q.S > z.a - 8)).reduce((n, q) => n + q.ag.len + 2, 0);
      for (const o of z.things) { if (!o.ref?.edge || o.q?.d === d && (o.s - from) * d < 8 || linkOf(z, o.ref.edge)?.[1] !== d) continue; const g = (o.s - from) * d - o.hs; if (g > -2 && o.v * d < 1.5) rear = min(rear, g); }
      return len => rear > need + len + 3;
    };
    // 현장이 넓어져 서로 코를 맞댔거나 막은 것 바로 뒤에 갇혔다: 물러날 자리가 나게 뒤차들부터 줄지어 물러난다
    z.push = false;
    // 이미 안에서 마주 보고 섰다: 물러날 길이 짧은 쪽이 현장 밖까지 물러나고 다른 쪽이 먼저 나간다
    const out = q => (q.S + q.d * q.ag.len / 2 - (q.d > 0 ? z.a - z.pre : z.b + z.end)) * q.d;
    const over = q => out(q) > .3 || out(q) > -9 && abs(q.lo - lane(z, q, q.S)) > .5; // 아직 현장 안이거나 맞은편 차로에 걸쳐 있다
    // 새로 선 견인차나 순찰차 뒤에 갇힌 줄: 이미 현장 안에 있으므로 먼저 내보낸다
    const caught = d => side[d].some(q => out(q) > .3);
    if (z.rev) { z.revT += dt; if (z.revT > 45 || ![...z.cars.values()].some(q => q.d === z.rev && over(q))) { z.turn = -z.rev; z.since = z.sent = 0; z.full = false; z.rev = 0; } }
    else for (const q of z.cars.values()) {
      if (q.go && q.jam > 10 && q.D < 2.5 && (q.who?.still || !q.who) && out(q) > .3 && !in_[-q.d] && side[-q.d].some(o => out(o) > .3 && (o.S - q.S) * q.d > 0)) { z.rev = q.d; z.revT = 0; break; } // 틈이 없어졌는데 안쪽에 갇힌 줄까지 막고 있다
      const o = q.who?.q; if (!o || q.jam < 5 || o.jam < 5 || o.d === q.d || q.D > 2.5 || out(q) < .3 || out(o) < .3) continue;
      const toll = q => { const L = [...z.cars.values()].filter(k => k.d === q.d && out(k) <= out(q)), tail = min(...L.map(k => k.d > 0 ? k.S : z.ch.len - k.S)); return out(q) + 8 * L.length + (tail < out(q) + 6 ? 400 : 0); }; z.rev = toll(q) < toll(o) ? q.d : o.d; z.revT = 0; break;
    }
    for (const q of z.cars.values()) if (q.go && z.cross && out(q) < 1.5 && z.sirens.some(o => o.d === -q.d && (z.a - o.s) * o.d > -40)) q.go = false; // 마주 오는 사이렌: 아직 안 들어갔으면 기다린다
    if (z.rev) for (const q of z.cars.values()) if (q.d === z.rev) q.go = false;
    if (hold) for (const q of z.cars.values()) if (q.go && out(q) < .3) q.go = false; // 견인차가 움직일 참이다: 아직 안 들어갔으면 기다린다
    // 안에 갇힌 차 앞에 마주 오는 차가 더 없으면 차례와 상관없이 나간다
    if (!z.rev && !(hold && z.scene.tow?.moving)) for (const d of [1, -1]) for (const q of side[d]) if (!q.go && out(q) > .3 && (!hold || d < 0 || boxed(q)) && ![...z.cars.values()].some(o => o.d !== d && out(o) > .3 && (o.S - q.S) * d > 0) && !z.sirens.some(o => o.d === -d && (o.s - q.S) * d > 0)) q.go = true;
    for (const d of [1, -1]) {
      let ahead = null; for (const q of [...z.cars.values()].filter(q => q.d === d).sort((a, b) => (b.S - a.S) * d)) {
        const line = d > 0 ? z.a - z.pre : z.b + z.end, far = (line - q.S) * d - q.ag.len / 2;
        q.stuck = q.still > 1.5 && q.D < 1.6 && far < 3 && (d > 0 ? q.S < z.b : q.S > z.a) && !!(q.who?.still || !q.who || q.who.ref?.sr && q.jam > 3); // 사이렌을 켠 차가 앞에서 끼었으면 물러날 자리를 내준다
        // 기다리는 줄이 마주 나오는 차(구급차, 버스)와 코를 맞댔다: 그 차가 제 차로로 돌아갈 만큼 줄이 물러난다
        const e = q.who?.ref?.edge; q.face = !q.go && q.D < 2 && q.jam > 5 && !!e && !q.who.still && (q.who.q ? q.who.q.d : linkOf(z, e)?.[1]) === -d; if (q.face) q.stuck = true;
        if (q.stuck && !(q.retry > 0)) { q.from = q.S; q.retry = 12; q.give = q.face; } else if ((q.from - q.S) * d > 3) q.retry = 0; else q.retry -= dt; // 한 번 물러나면 핸들을 꺾을 만큼은 물러난다
        q.yield = q.d === z.rev && over(q) || !q.go && (in_[-d] > 0 || hold && !boxed(q)) && far < -.3 || (q.go || far < -.3 || q.stuck || q.give) && q.retry > 0 || !!ahead?.yield && (ahead.S - q.S) * d - (ahead.ag.len + q.ag.len) / 2 < 2.8 && q.v < .5; if (q.yield) z.push = true; ahead = q;
      }
    }
    // 뒤에서 사이렌을 켠 차가 오면 먼저 보낸다. 나란히 들어가면 좁은 데서 서로 낀다
    const after = q => { if (!z.sirens.some(o => o.d === q.d && (q.S - o.s) * q.d > -9 && (q.S - o.s) * q.d < 70)) { q.let = 0; return false; } return (q.let = (q.let || 0) + dt) < 18; };
    if (!z.cross || z.two) { for (const d of [1, -1]) { const ok = room(d); for (const q of side[d]) if (!hold && ok(q.ag.len) && !after(q)) q.go = true; else break; } z.wait = hold; }
    else if (z.rev) z.wait = z.rev > 0;
    else if (!hold) {
      z.since += dt; const other = -z.turn, waits = d => side[d]?.length && (side[d][0].t > 1 || side[d][0].v < 2);
      if (!z.turn || !in_[z.turn] && (!side[z.turn].length || sir === other) && (side[other].length || sir === other) || !in_[z.turn] && z.full) { const d = sir || (z.turn && side[other].length ? other : side[1].length ? 1 : side[-1].length ? -1 : 0); if (d) { if (d !== z.turn) stats.turns++; z.turn = d; z.since = z.sent = 0; } z.full = false; }
      const d = z.turn; if (d) {
        if ((z.since > TURN || z.sent >= MANY) && waits(-d) || sir === -d || sir !== d && caught(-d) && !caught(d)) z.full = true; else if (!waits(-d)) z.full = false;
        const q = side[d][0], ok = q && !z.full && !in_[-d] && !(d > 0 && busy < 0) && room(d)(q.ag.len) && !after(q); if (ok) { q.go = true; z.sent++; } else if (q && !in_[d] && !z.full && z.since > TURN * 1.5 && waits(-d)) z.full = true; // 앞이 막혀 못 나가면 저쪽부터
      }
      z.wait = !!side[1].length && z.turn < 0;
    } else { z.wait = true; if (!in_[-1]) { const ok = room(1); for (const q of side[1]) if (boxed(q) && ok(q.ag.len)) q.go = true; else break; } }
    if (z.scene) z.scene.wait = z.wait && z.turn < 0;
  }
  /** 이 차가 현장을 지나며 제 차로에서 가장 멀어지는 자리. 어느 한 곳이라도 좁아 못 지나가면 null */
  function widest(z, q) { let g = null, far = -1; for (const w of z.rows) { const v = goal(z, q, w.s); if (v === null) return null; if (abs(v - q.lo) > far) { far = abs(v - q.lo); g = v; } } return g; }
  function gather(z) {
    if (z.shut) return;
    for (const a of agents) {
      const m = a.motion; if (!a.active || a.yard || a.em || !a.edge || shut(a) || a.pursuit || a.sr || a.skid || a.cv || m[2] > 0 || a.lo !== a.lo || a.len > 13 || a.hl?.a) continue;
      const k = linkOf(z, a.edge); if (!k) continue; const [l, d] = k, S = l.o + (d > 0 ? m[0] : l.e.L - m[0]); if (d < 0 && !z.oncoming) continue;
      const h = a.len / 2, line = d > 0 ? z.a - z.pre : z.b + z.end, far = (line - (S + d * h)) * d; if (far > (z.push ? UP - 15 : REACH - 8) || (d > 0 ? S - h > z.b - 1 : S + h < z.a + 1)) continue;
      const need = clamp(m[1] * m[1] / (2 * BRAKE) + 14, 20, REACH); if (far > need && !(z.push && m[1] < .5)) continue;
      const q = { ag: a, d, lane: a.lane, lo: d * a.lo }, g = widest(z, q); if (g === null) continue; // 큰 차는 지나갈 폭이 없으면 기다린다
      const own = goal(z, { ...q }, z.a - 40 > 0 ? z.a - 40 : z.b + 40); if (d > 0 && abs(own - g) < .25 && abs(q.lo - g) < .4 && !(z.cross && !z.two)) continue; // 열린 제 차로로 그대로 지나간다
      if (d > 0 && a.nf === a.edge && a.nx && !z.ch.links.some(x => x.e === a.nx) && l.e !== z.ch.at(z.a).e) continue; // 그 전에 꺾어 나간다
      take(z, a, d, S);
    }
  }
  function frame(dt) {
    if (!(dt > 0)) return;
    if ((look -= dt) <= 0) {
      look = .4; const all = blockers(), scene = wrecks()?.scene;
      for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; if (z.ch.links.some(l => l.e.dead) || hypot(z.x - st.pos.x, z.z - st.pos.z) > SEE + 60 || !measure(z, all, scene)) { zones.splice(i, 1); for (const q of [...z.cars.values()]) leave(q); } }
      const had = new Set(zones.flatMap(z => z.blocks.map(b => b.id)));
      for (const b of all) if (!had.has(b.id) && b.e && !b.e.ys && !b.e.ring && !b.e.cf && zones.length < 4) { const z = open(b); if (z) { if (!measure(z, all, scene)) zones.pop(); else if (z.blocks.some(q => had.has(q.id))) zones.pop(); else for (const q of z.blocks) had.add(q.id); } }
    }
    for (const z of zones) {
      z.inner = z.cross ? 0 : -Infinity; z.end ??= z.pre; z.t += dt; if (z.t < THINK && z.things) { for (const o of z.moving) if (o.q) { o.s = o.q.S; o.l = o.q.lo; o.v = o.q.v * o.q.d; } else o.s += o.v * dt; continue; }
      things(z); z.moving = z.things.filter(o => o.q || o.v); gather(z); control(z, z.t); z.t = 0;
    }
  }
  return { zones, stats, frame, dispose() { for (const z of zones) for (const q of [...z.cars.values()]) leave(q); zones.length = 0; } };
}
