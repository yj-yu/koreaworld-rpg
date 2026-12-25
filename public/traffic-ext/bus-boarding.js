// 시내버스 타기: 정류장에서 기다리면 버스가 와서 쉘터 앞에 문을 맞춰 서고, 열린 앞문으로 걸어 들어가 카드를 찍고 탄다.
// 내릴 때는 하차벨을 누르고, 문이 열리면 뒷문으로 걸어 내린다. (번들 밖 모듈, src/traffic/index.js가 화면이 있을 때 부른다)
// 버스 안은 이 모듈이 다루지 않는다: traffic.busTrip(타면 새로 생기고 내리면 null), traffic.busDoor(bus), traffic.leaveBus(문)이 경계다.
// 실제 노선 자료가 있는 곳(bus-service.js)에서는 시간표대로 오는 버스를 기다린다. 막대에 다음 버스들과 남은 분이 뜨고, 다음 버스까지 건너뛸 수 있다(편의 기능).
// 게임적 단순화: 자료가 아직 없는 곳은 기다리는 시간이 실제 배차간격(10분 안팎)보다 짧다. 가까운 버스를 이 정류장으로 오게 하고, 없으면 안 보이는 곳에서 한 대를 보낸다.
// City bus: wait at a stop, walk in through the open front door, tap the card, ring the bell and step off.
import { FLANK, FLOOR, SEE, doorOpen, doorPoint, drawDoors, gateZ, onBus, stepUp } from './bus-doors.js';

const { min, max, abs, hypot, atan2, sin, cos, ceil, floor, round, exp } = Math;
const NEAR = 14;                  // 정류장에 서 있다고 보는 거리(m)
const REACH = 16;                 // 열린 문까지 걸어가 타는 거리(m), bus-call.js BOARD_RADIUS와 같다
const LOOK = 1100;                // 거슬러 올라가 버스를 찾는 길이(m)
const FAR = 340;                  // 오고 있는 버스가 이보다 멀면 더 가까운 데서 한 대를 보낸다(m)
const RED = 150;                  // 신호등 하나를 이만큼 더 먼 것으로 친다(m). 큰 교차로 빨간불은 1분이 넘는다
const SEND = [150, 520];          // 새로 보내는 버스가 나타나는 거리(m, 길 따라)
const GAP = 40;                   // 한 대가 떠난 뒤 다음 버스를 부르기까지(초)
const PACE = 5.5;                 // 도착 안내에 쓰는 시내버스 평균 속도(m/s, 신호 대기 포함 약 20 km/h, 추정)
const OUT = 1.85, IN = .75;       // 문 밖에 서는 자리, 문 안 자리(차체 가운데에서 m)
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const T = {
  soon: ['시내버스 곧 도착', '{no}번 버스 곧 도착'], eta: ['시내버스 약 {m}분 뒤 도착', '{no}번 버스 약 {m}분 뒤 도착'], look: '다음 버스를 기다리는 중', next: ['{no} {m}분', '{no}번 {m}분'], nextH: ['{no} {h}시간 {m}분', '{no}번 {h}시간 {m}분'], skip: '다음 버스까지 건너뛰기', skipped: ['⏩ {no} 버스가 올 시간으로 건너뛰었어요', '⏩ {no}번 버스가 올 시간으로 건너뛰었어요'], off: '지금은 다니는 버스가 없어요',
  open: ['시내버스 문이 열렸어요. 앞문으로 타세요', '{no}번 버스 문이 열렸어요. 앞문으로 타세요'], wait: '버스가 오면 타기', waiting: '타려고 기다리는 중', on: '타기', off2: '내리기', bell: '하차벨', rung: '벨 눌림',
  bus: ['시내버스', '{no}번 버스'], stop: '버스 정류장', left: '버스가 떠났어요. 다음 버스를 기다려 주세요', armed: '🚏 버스가 문을 열면 앞문으로 걸어가 타요. 움직이면 취소돼요',
  rang: '🔔 하차벨을 눌렀어요. 다음 정류장에서 문이 열려요', last: ['🚏 종점이에요. 모두 내려 주세요', '🚏 이 버스는 여기까지만 가요. 앞쪽 길이 아직 이어져 있지 않아요'],
  blocked: '앞문까지 갈 수 없어요. 조금 옮겨 서 보세요',
};

// 정류장 e로 이어지는 길을 거꾸로 훑는다. 돌려줌: Map(길 -> { n 다음 길, d 이 길 끝에서 정류장까지 m, q 그 사이 신호등 수 })
export function upstream(e, edges, banned, turnCost = 60) {
  const into = new Map(), tree = new Map(), Q = [[0, e]];
  for (const a of edges) { const L = into.get(a.v); if (L) L.push(a); else into.set(a.v, [a]); }
  const best = new Map([[e, 0]]);
  while (Q.length) {
    let k = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[k][0]) k = i;
    const [c, t] = Q.splice(k, 1)[0];
    if (c > best.get(t)) continue;
    const here = tree.get(t), dEnd = here ? here.d + t.L : e.stopS;
    for (const a of into.get(t.u) || []) {
      if (a === e || a === t || a.dead || a.v === t.v || a.u === t.v || banned?.(a, t)) continue;
      const dot = a.dx1 * t.dx0 + a.dz1 * t.dz0;
      if (dot < -.3 || a.laneRoutes && !a.laneRoutes.some(r => r?.includes(t))) continue;
      const w = c + (here ? t.L : e.stopS) + (dot < .8 ? turnCost : 0);
      if (dEnd > LOOK || w >= (best.get(a) ?? Infinity)) continue;
      best.set(a, w); tree.set(a, { n: t, d: dEnd, q: (here?.q || 0) + (a.el >= 0) }); Q.push([w, a]);
    }
  }
  return tree;
}
// 지방 노선: 노선 차례(seq)를 거슬러 올라간다
export function upstreamRoute(route, e) {
  const tree = new Map(), S = route?.seq || [], n = S.length;
  let i = S.indexOf(e), d = e.stopS;
  if (i < 0) return tree;
  for (let j = i, k = 0; k < n && d < LOOK; k++) {
    let p = j - 1;
    if (p < 0 || j === (route.loop | 0) && route.loop && k) { if (route.loop == null || route.loop < 0) break; p = n - 1; }
    const a = S[p];
    if (!a || a.dead || a === e) break;
    if (!tree.has(a)) tree.set(a, { n: S[j], d, q: (tree.get(S[j])?.q || 0) + (a.el >= 0) });
    d += a.L; j = p;
  }
  return tree;
}

export function createBusBoarding(c) {
  const { st, cityBuses } = c, P = st.pos, G = () => globalThis.__game, now = c.now;
  // 막대 글자는 채운 한국어로 두면 i18n이 화면에서 바꾼다. 번호 없는 버스(노선 추정)는 앞의 문구를 쓴다
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  // 번호가 '서초09', 'N37', 'M5107'이면 채운 뒤에는 못 옮긴다. 틀을 먼저 번역하고 채운다
  const say = (k, a, m) => { const no = c.no(a); return tr(T[k][no ? 1 : 0]).replace('{no}', globalThis.__i18n?.name?.(String(no)) ?? no).replace('{m}', m); };
  const open = a => doorOpen(a, now());
  let stop = null, call = null, step = null, armed = false, scan = 0, stay = 0, gap = 0, none = false, idle = 0, gone = 0, served = 0;

  // ---- 정류장과 버스 부르기 ----
  function nearEdges(x, z, r) { const L = []; c.eachNear(x, z, e => { if (e.b && !e.dead) L.push(e); }, r); return L; }
  const at = (e, s) => { const o = [0, 0, 0, 0]; c.sample(e, [s], o); return o; };
  function findStop() {
    let best = null, bd = NEAR + 3;
    for (const e of nearEdges(P.x, P.z, 1)) {
      if (!(e.stopS > 0)) continue;
      const [x, z, tx, tz] = at(e, e.stopS), dx = P.x - x, dz = P.z - z, along = dx * tx + dz * tz, right = dz * tx - dx * tz;
      if (right < 0 || right > e.w / 2 + 9 || abs(along) > NEAR + 3) continue;
      const d = hypot(along, right * .4) - (e === stop ? 5 : 0) + (e.sn ? 0 : 3);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  // 쉘터 가운데가 앞문 옆에 오도록 서는 자리를 옮긴다(시뮬레이션 정류장 자리는 길 위에서 몇 m씩 어긋나 있었다)
  const fitted = new WeakMap(); // 길 객체에 칸을 더하면 교통 계산이 느려진다
  function fit(e) {
    if (fitted.get(e) === e.stopS || e.L < 44 || cityBuses.some(a => a.active && a.edge === e && abs(a.motion[0] - e.stopS) < 45)) return;
    const [x, z, tx, tz] = at(e, e.stopS), ud = c.scene.userData;
    let best = null, bd = 22;
    for (const s of [...(G()?.busStops?.stops || []), ...(ud.xsK || []), ...(ud.xsP || [])]) {
      const dx = s.x - x, dz = s.z - z, a = dx * tx + dz * tz, r = dz * tx - dx * tz;
      if (r > 0 && r < e.w / 2 + 8 && abs(a) < bd) { bd = abs(a); best = a; }
    }
    if (best == null) return; // 쉘터는 조금 늦게 놓인다. 다음에 다시 본다
    fitted.set(e, e.stopS = max(18, min(e.L - 18, e.stopS + best - 4.28)));
  }
  function trees(e) {
    const out = [];
    const goes = r => !r?.stop || r.stop.has(e) && (!r.end || r.stop.get(e) !== r.calls.at(-1)); // 실제 노선: 여기 서고, 여기가 끝이 아닌 버스만
    if (e.nbs) { for (const k of Object.keys(e.nbs)) if (goes(c.routes()[+k])) out.push([+k, upstreamRoute(c.routes()[+k], e)]); }
    else if (!e.kr) out.push([-1, upstream(e, nearEdges(P.x, P.z, 4).filter(a => !a.kr), c.banned)]);
    return out;
  }
  const left = (a, tree, e) => a.edge === e ? (a.motion[0] < e.stopS + 1 ? e.stopS - a.motion[0] : NaN) : tree.has(a.edge) ? a.edge.L - a.motion[0] + tree.get(a.edge).d : NaN;
  const usable = a => a.active && !a.off && !a.respawn && !a.skid && a.condition !== 0 && a !== c.rider();
  function claim() {
    const e = stop, T3 = trees(e);
    let best = null, bd = LOOK + 4 * RED;
    for (const [k, tree] of T3) for (const a of cityBuses) {
      if (!usable(a) || k >= 0 && a.krt !== k || a.edge === e && a.servedStop) continue;
      const d = left(a, tree, e) + (tree.get(a.edge)?.q || 0) * RED;
      if (d >= 0 && d < bd && !(call?.bad === a)) { bd = d; best = [a, tree, k]; }
    }
    const S = c.service?.();
    if (S) { if (!best) { gap = 1; return; } } else if (bd > FAR) best = send(e, T3) || best;
    if (!best) { gap = 4; none = !cityBuses.some(a => a.active && !a.off) && ++idle > 2; return; }
    idle = 0;
    const [bus, tree, k] = best; none = false;
    bus.way = new Map([...tree].map(([a, b]) => [a, b.n]));
    call = { e, bus, tree, k, spawn: bus.spawnN, t: 0, d0: 0, still: 0, came: false };
  }
  // 안 보이는 길 위에, 멀리 있고 안 보이는 버스를 놓는다. 눈앞에서 생기거나 사라지지 않는다
  function send(e, T3) {
    const spare = cityBuses.filter(a => (a.active ? usable(a) && !(a.motion[2] > 0) && !c.inShot(a) && c.unseen(a.motion[4], a.motion[6], P.x, P.z) : !a.off) && !a.c0)
      .sort((a, b) => (b.active ? hypot(b.motion[4] - P.x, b.motion[6] - P.z) : 1e9) - (a.active ? hypot(a.motion[4] - P.x, a.motion[6] - P.z) : 1e9));
    if (!spare.length) return null;
    const spots = [];
    for (const [k, tree] of T3) for (const [a, q] of tree) for (let s = 8; s < a.L - 14; s += 15) {
      const d = a.L - s + q.d;
      if (d < SEND[0] || d > SEND[1]) continue;
      const [x, z] = at(a, s);
      if (hypot(x - P.x, z - P.z) > 110 && c.unseen(x, z, P.x, P.z)) spots.push([abs(d - 220) + q.q * RED, a, s, k, tree]); // 빨간불이 적은 자리부터
    }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, a, s, k, tree] of spots.slice(0, 12)) {
      const bus = spare[0];
      if (c.spawnAgent(bus, P.x, P.z, 1, null, 0, [a, s]) === false || !bus.active) continue;
      if (k >= 0) { bus.krt = k; bus.kri = c.routes()[k].seq.indexOf(a); c.busLine(bus, a); }
      return [bus, tree, k];
    }
    return null;
  }
  function release() { if (call) { if (call.bus.spawnN === call.spawn) call.bus.way = null; call = null; } }
  function redo(dt) {
    const { bus } = call;
    if ((call.lost = (call.lost || 0) + dt) > 6) return release();
    if (!stop || !(stop.stopS > 0) || (call.look = (call.look || 0) - dt) > 0) return;
    call.look = .5;
    for (const [k, tree] of trees(stop)) if ((k < 0 || bus.krt === k) && left(bus, tree, stop) >= 0) {
      bus.way = new Map([...tree].map(([a, b]) => [a, b.n]));
      Object.assign(call, { e: stop, tree, k, lost: 0 });
      return;
    }
  }
  function follow(dt) {
    const { bus, e, tree } = call, m = bus.motion;
    call.t += dt;
    if (!usable(bus) || bus.spawnN !== call.spawn) return release();
    // 지방 길 그래프는 걷는 동안 다시 만들어진다(옛 길은 dead). 정류장을 새로 찾아 같은 버스를 이어서 부른다
    if (e.dead || !(e.stopS > 0) || !call.came && Number.isNaN(left(bus, tree, e))) return redo(dt);
    call.lost = 0;
    if (bus.edge === e) {
      if (m[0] < e.stopS && !(m[2] > 0) && !bus.servedStop) m[3] = 0;   // 다른 정류장을 막 지났어도 이 정류장에는 선다
      if (bus.doorAt != null) call.came = true;
      else if (call.came || bus.servedStop) { release(); gap = GAP; served++; return; }
    }
    const d = left(bus, tree, e);
    if (Number.isNaN(d)) return;
    call.d = d;
    if (abs(d - call.d0) > 3) { call.d0 = d; call.still = 0; } else if (!call.came && (call.still += dt) > 90) { const bad = bus; release(); call = null; gap = 1; bad.way = null; }
  }
  /** 시간표로 이 정류장에 올 다음 버스들 */
  let soon = [];
  const mins = d => max(1, ceil(d.min));
  const coming = d => { const m = mins(d), h = floor(m / 60); return tr(T[h ? 'nextH' : 'next'][d.pass.showNo ? 1 : 0]).replace('{no}', globalThis.__i18n?.name?.(String(d.pass.no)) ?? d.pass.no).replace('{h}', h).replace('{m}', h ? m % 60 : m); };
  /** 다음 버스가 1분 남을 때까지 버스 시계를 앞으로 돌린다 */
  function skip() {
    const d = soon[0], S = c.service?.(); if (!S || !d || d.bus || d.min < 2) return false;
    S.skip(d.min - 1.5); c.toast?.(tr(T.skipped[d.pass.showNo ? 1 : 0]).replace('{no}', globalThis.__i18n?.name?.(String(d.pass.no)) ?? d.pass.no)); soon = S.due(stop, cityBuses); view();
    return true;
  }
  const eta = () => call && !call.came ? call.d / PACE : 0;

  // ---- 문 앞 ----
  /** 지금 걸어가 탈 수 있는 버스 */
  function offer() {
    let best = null, bd = REACH;
    if (st.mode !== 'walk' || st.bike || st.onGround === false) return null;
    for (const a of cityBuses) {
      if (!usable(a) || a.hw || !a.edge || open(a) < .3 || abs(a.motion[5] - P.y) > 2) continue;
      const [x, z] = doorPoint(a, 0, OUT), d = hypot(x - P.x, z - P.z);
      if (d < bd && onBus(a, P.x, P.z)[0] > FLANK) { bd = d; best = a; }
    }
    return best;
  }
  const hold = (a, s = 1.4) => { const m = a.motion; if (m[2] < s) { m[2] = s; a._dw = max(a._dw, s + 1); m[3] = max(m[3], s + 4); } };
  const crowdAt = a => { // 앞문으로 오르는 시민이 아직 문 앞에 있나
    const [x, z] = doorPoint(a, 0, OUT - .3);
    for (const p of G()?.npc?.citizens || []) if (p.st?.h && !p.ab && hypot(p.x - x, p.z - z) < 1.3) return true;
    return false;
  };
  const ground = (x, z, y) => { const g = G(), h = g?.surfaceAt?.(x, z, y + 1) ?? y, r = g?.coll?.roadAt?.(x, z, y + .85, y) ?? -Infinity, k = max(h, r); return Number.isFinite(k) ? k : y; };
  const busy = () => { const g = G(); return !!(st.metro || st.home || g?.interact?.inside || g?.coll?.airport?.inside || g?.cj?.busy); };

  function board(bus, walk = true) {
    if (step || c.rider() || st.seat) return false;
    step = { kind: walk ? 'go' : 'in', bus, spawn: bus.spawnN, t: 0, y0: P.y, wait: 0, paid: 0, x: P.x, z: P.z, stuck: 0 };
    armed = false; st.seat = control;
    return true;
  }
  function end(msg) {
    const v = G()?.velVec; v?.set(0, 0, 0);
    step = null; if (st.seat === control) st.seat = null;
    if (msg) c.toast?.(tr(T[msg]));
  }
  function stride(tx, tz, sp, dt, y) {
    const dx = tx - P.x, dz = tz - P.z, d = hypot(dx, dz), k = min(d, sp * dt), g = G(), person = g?.getPerson?.();
    if (d > 1e-3) {
      P.x += dx / d * k; P.z += dz / d * k;
      const a = atan2(dx, dz) - st.yaw; st.yaw += atan2(sin(a), cos(a)) * min(1, dt * 10);
    }
    if (y != null) P.y = y;
    const mv = k > 1e-4 ? 1 : 0;
    g?.velVec?.set(d > 1e-3 ? dx / d * k / dt : 0, 0, d > 1e-3 ? dz / d * k / dt : 0);
    st.vy = 0; st.onGround = true; st.walkPhase = mv ? st.walkPhase + dt * sp * 1.7 : st.walkPhase * .85;
    if (person) {
      person.position.copy(P); person.rotation.set(0, st.yaw, 0);
      const u = person.userData, s = sin(st.walkPhase) * (mv ? .6 : 0);
      if (u.la) { u.la.rotation.x = s; u.ra.rotation.x = -s; u.ll.rotation.x = -s * .9; u.rl.rotation.x = s * .9; }
      st.onWalk?.(person, mv);
    }
    return d - k;
  }
  // 버스 너머 차도 쪽에 있던 카메라는 문 쪽 보도로 돌린다. 차체에 가려 타는 모습이 안 보였다
  function look(bus, dt) {
    const m = bus.motion, ox = -m[8], oz = m[7], bx = sin(st.camYaw), bz = cos(st.camYaw);
    if (bx * ox + bz * oz > .45) return;
    const side = bx * m[7] + bz * m[8] > 0 ? .6 : -.6, d = atan2(ox + m[7] * side, oz + m[8] * side) - st.camYaw;
    st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 2.6);
  }
  // walking.js가 걷는 대신 부른다 (st.seat)
  function control(dt) {
    const s = step, bus = s?.bus, m = bus?.motion;
    if (!s || st.mode !== 'walk' || bus.spawnN !== s.spawn || !bus.active || hypot(P.x - s.x, P.z - s.z) > 4) { end(); return false; }
    s.t += dt;
    if (s.kind !== 'go') hold(bus);
    if (s.kind !== 'out') look(bus, dt);
    if (s.kind === 'go') {
      if (MOVE.some(k => G()?.keys?.has(k))) { end(); return false; }
      if (open(bus) < .05) { end('left'); return false; }
      hold(bus, s.t < 14 ? 1.4 : 0);
      const [x, z] = doorPoint(bus, 0, OUT), far = hypot(x - P.x, z - P.z), queue = far < 2.6 && s.wait < 9 && crowdAt(bus);
      if (queue) { s.wait += dt; stride(P.x, P.z, 0, dt); }
      else {
        const ox = P.x, oz = P.z;
        stride(x, z, min(2.2, 1.3 + far * .12), dt);
        G()?.coll?.push?.(P, .3, P.y + .5); P.y = ground(P.x, P.z, P.y);
        s.stuck = hypot(P.x - ox, P.z - oz) < .3 * dt ? s.stuck + dt : 0;
        if (s.stuck > 1.5) { end('blocked'); return false; }
      }
      if (far < .25) { s.kind = 'in'; s.y0 = P.y; }
    } else if (s.kind === 'in') {
      const lat = onBus(bus, P.x, P.z)[0], tap = lat < IN + .3;
      if (tap && !s.paid) { s.paid = 1; s.at = s.t; pay(bus, () => step === s && s.paid === 1).then(ok => { if (step === s && s.paid === 1) { s.paid = ok ? 2 : 3; if (ok) globalThis.__koopSfx?.cue?.('bus_tap', .4, P.x, P.z, { late: true }); } }, () => { s.paid = 3; }); }
      if (s.paid === 1 && s.t - s.at > 8) s.paid = 3; // the reader does not answer: step back out instead of standing in the door for good
      if (s.paid === 3) { s.kind = 'out'; s.gate = 0; s.back = true; }
      else {
        const [x, z] = doorPoint(bus, 0, tap && s.paid < 2 ? IN + .28 : IN), k = max(0, min(1, (OUT - lat) / (OUT - FLANK)));
        const d = stride(x, z, 1.1, dt, s.y0 + (m[5] - s.y0) * k + stepUp(lat));
        if (s.paid === 2 && d < .05) { end(); c.ride(bus); return true; }
      }
    } else {
      const [x, z] = doorPoint(bus, s.gate, 2.35), lat = onBus(bus, P.x, P.z)[0], k = max(0, min(1, (lat - IN) / (2.1 - IN)));
      const d = stride(x, z, 1.2, dt, m[5] + (s.y0 - m[5]) * k + stepUp(lat));
      if (d < .08) { const back = s.back; end(); if (!back) c.frameBusExit(st, bus, G()?.busStops?.stops); }
    }
    if (step) { s.x = P.x; s.z = P.z; }
    return true;
  }
  // 요금은 문 안 단말기에서 낸다(지하철 개찰구와 같은 지갑). 지갑이 아직 없으면 그냥 탄다
  const pay = async (bus, active) => { const I = G()?.interact; return I?.busEnter ? I.busEnter(c.no(bus), active) : true; };

  /** 버스 안에서 문으로 나간다. 0 앞문, 1 뒷문. 문이 닫혀 있으면 false */
  function leave(gate = 1) {
    const bus = c.rider();
    if (!bus || open(bus) < .5) return false;
    gate = gate === 0 || gate === 'front' ? 0 : 1;
    const say = c.text('alight', bus), no = c.no(bus);
    c.drop();
    const [x, z] = doorPoint(bus, gate, IN), [ox, oz] = doorPoint(bus, gate, 2.35), y0 = ground(ox, oz, bus.motion[5]);
    P.set(x, bus.motion[5] + FLOOR, z); st.yaw = atan2(ox - x, oz - z);
    step = { kind: 'out', bus, gate, spawn: bus.spawnN, t: 0, y0, x, z };
    st.seat = control; hold(bus, 2.5);
    c.toast?.(c.fmt(say, { no }));
    return true;
  }
  function ring() {
    const t = c.trip();
    if (!t || t.bell) return;
    t.bell = { stops: t.stops };
    globalThis.__koopSfx?.cue?.('bus_bell', .45, P.x, P.z, { late: true });
    c.toast?.(tr(T.rang));
  }
  /** B 키와 버튼. 타 있으면 내리기 또는 하차벨, 아니면 열린 문으로 타기 또는 기다렸다 타기. 돌려줌: 버스에 타 있나 */
  function press() {
    const bus = c.rider();
    if (bus) {
      if (open(bus) >= .5) return !leave(c.trip()?.spot?.z > 2.2 ? 0 : 1); // 서 있는 자리에서 가까운 문
      ring(); return true;
    }
    if (step) { if (step.kind === 'go') end(); return false; }
    if (st.mode !== 'walk' || st.seat || busy()) return false;
    const here = offer();
    if (here) { board(here); return false; }
    if (stop) { wait(!armed); return false; }
    const hit = c.nearestBus(P, 600);
    if (hit?.wave) hit.wave();
    else c.toast?.(hit ? c.fmt(c.texts[hit.showNo ? 'near' : 'nearE'] || c.texts.near, { no: hit.showNo, name: hit.showName, dist: round(hit.dist), hw: hit.headwayMin }) : c.texts.none);
    return false;
  }
  function wait(on = true) {
    armed = on && !c.rider(); if (armed) { spot = [P.x, P.z]; c.toast?.(tr(T.armed)); }
    return armed;
  }
  let spot = [0, 0];

  // ---- 안내 막대 ----
  let bar, text, row, btn, jump, shown = '';
  function build() {
    const D = document, css = D.createElement('style');
    css.textContent = `#bus-bar{position:fixed;left:50%;bottom:max(52px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:34;display:grid;gap:8px;width:max-content;min-width:min(260px,calc(100vw - 24px));max-width:min(420px,calc(100vw - 24px));box-sizing:border-box;padding:9px 10px 10px;border:1px solid #b2def64d;border-radius:14px;font:600 14px/1.4 system-ui,sans-serif;color:#f5fbff;background:#0b1d30ed;box-shadow:0 4px 16px #0003}
#bus-bar[hidden]{display:none}#bus-bar small{display:block;font-weight:500;font-size:12px;opacity:.8}#bus-bar span{overflow-wrap:anywhere;padding:0 4px}#bus-bar div{display:flex;gap:8px}#bus-bar div:not(:has(:not([hidden]))){display:none}
#bus-bar button{flex:1 1 0;min-height:42px;padding:4px 10px;border:0;color:#fff;background:#1b715d;border-radius:9px;font:inherit;cursor:pointer}#bus-bar button.on{background:#324963}#bus-bar button:active{filter:brightness(1.25)}
#bus-bar kbd{font:600 11px system-ui;margin-left:6px;padding:2px 5px;border-radius:4px;background:#fff3}body.mb-touch #bus-bar kbd{display:none}
body.mb-touch #bus-bar{bottom:auto;top:max(76px,calc(env(safe-area-inset-top) + 52px));font-size:12px}body.mb-port #bus-bar{top:auto;bottom:calc(172px + env(safe-area-inset-bottom))}
body:is(.metro-inside,.ci-inside,.ui-modal) #bus-bar{display:none}`;
    D.head.append(css);
    bar = D.createElement('div'); bar.id = 'bus-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
    text = D.createElement('span'); btn = D.createElement('button'); btn.type = 'button';
    btn.addEventListener('click', e => { e.stopPropagation(); btn.blur(); press(); });
    jump = D.createElement('button'); jump.type = 'button'; jump.className = 'on'; jump.hidden = true;
    jump.addEventListener('click', e => { e.stopPropagation(); jump.blur(); skip(); });
    row = D.createElement('div'); row.append(jump, btn); bar.append(text, row); D.body.append(bar);
  }
  const placed = s => s ? globalThis.__i18n?.name?.(s) ?? s : tr(T.stop);
  function view() {
    const bus = c.rider();
    let head = '', line = '', act = '', on = false, far = false;
    if (bus) {
      const o = open(bus) >= .5;
      act = o ? 'off2' : c.trip()?.bell ? 'rung' : 'bell'; on = act === 'rung'; head = say('bus', bus);
      if (o) line = placed(bus.edge?.sn || '');
    } else if (!step && !busy() && st.mode === 'walk' && !st.seat) {
      const here = offer();
      if (here) { head = placed(here.edge?.sn || ''); line = say('open', here); act = 'on'; }
      else if (stop && stay > 1) {
        const s = eta(); head = placed(stop.sn || '');
        line = call && !call.came ? say(s < 45 ? 'soon' : 'eta', call.bus, ceil(s / 60)) : tr(T[none ? 'off' : 'look']);
        if (c.service?.()) {
          soon = c.service().due(stop, cityBuses);
          const later = soon.filter(d => !call || d.bus !== call.bus && (call.came || d.min * 60 > s)) // 불러 둔 버스보다 먼저 온다는 말은 하지 않는다
           .slice(0, call && !call.came ? 2 : 3);
          far = !call && soon[0]?.min >= 2; none = !soon.length && !call;
          line = [call && !call.came ? line : '', ...later.map(coming)].filter(Boolean).join(', ') || tr(T[none ? 'off' : 'look']);
        }
        act = none ? '' : armed ? 'waiting' : 'wait'; on = armed;
      }
    }
    // 버스 안에서는 실내 막대(bus-cabin.js #bus-walk)에 단추만 보탠다. 막대가 둘이면 겹친다
    const host = bus && document.getElementById('bus-walk');
    if (bar && host && btn.parentNode !== host) { host.append(btn); shown = ''; } else if (bar && !host && btn.parentNode !== row) { row.append(btn); shown = ''; }
    const key = head + '|' + line + '|' + act + far;
    if (key === shown) return;
    if (!bar) build();
    shown = key; bar.hidden = !!host || !act && !line;
    text.replaceChildren(head); if (line) { const s = document.createElement('small'); s.textContent = line; text.append(s); }
    jump.hidden = !far; if (far) jump.textContent = tr(T.skip);
    btn.hidden = !act; btn.className = on ? 'on' : 'go';
    if (act) { btn.textContent = tr(T[act]); if (act !== 'rung') { const k = document.createElement('kbd'); k.textContent = 'B'; if (host) btn.prepend(k); else btn.append(k); } }
  }

  let tick = 0;
  function frame(dt) {
    const bus = c.rider(), t = c.trip();
    drawDoors(c.THREE, c.scene, cityBuses, now(), G()?.camera?.position || P, c.uBusDoor, c.night(), a => a === bus && !!t?.cabinInside);
    if (step && st.seat !== control) step = null;
    if (bus) {
      armed = false; stop = null;
      if (call) release();
      if (t.bell) {
        if (t.stops > t.bell.stops) t.bell = null;
        else if (bus.motion[3] > 0 && !(bus.motion[2] > 0) && !bus.servedStop && bus.edge?.stopS - bus.motion[0] > 12) bus.motion[3] = 0;
      }
      // 종점이나 길이 끊긴 곳: 문을 열어 두고 내리기를 기다린다. 30초가 지나면 뒷문으로 내려 준다
      const lost = c.service?.()?.lost(bus) && bus.motion[1] < 8;
      if (lost) { bus.motion[1] = 0; bus.doorAt ??= now(); hold(bus, 3); }
      const fin = open(bus) >= .5 && (lost ? 2 : c.service?.()?.last(bus));
      if (fin) {
        if (!t.end) c.toast?.(tr(T.last[fin - 1]));
        if ((t.end = (t.end || 0) + dt) > 30) leave(1); else hold(bus);
      }
      if (t.spot?.out && open(bus) >= .5) leave(t.spot.door === 'front' ? 0 : 1);
    } else {
      if ((scan -= dt) <= 0) {
        scan = .4;
        const e = st.mode === 'walk' && !busy() && !st.bike ? findStop() : null;
        if (!e && stop && !stop.dead && (stop.stopS > 0 || (gone += .4) < 5) && (step || armed)) { /* 정류장 자료를 다시 만드는 동안에는 기다린다 */ }
        else if (e !== stop) { if (!e || !stop) stay = 0; stop = e; gone = 0; }
        if (stop) fit(stop);
        if (call && (call.e !== stop && hypot(at(call.e, call.e.stopS)[0] - P.x, at(call.e, call.e.stopS)[1] - P.z) > 60)) { release(); }
      }
      if (stop) stay += dt;
      if (gap > 0) gap -= dt;
      if (call) follow(dt);
      else if (stop && stay > 1.5 && gap <= 0) claim();
      if (!step && !st.seat && st.mode === 'walk') {
        const here = offer();
        if (armed) {
          if (MOVE.some(k => G()?.keys?.has(k)) && hypot(P.x - spot[0], P.z - spot[1]) > 1.2) armed = false;
          else if (here && open(here) > .9) board(here);
        } else if (here && open(here) > .8) {
          // 열린 앞문으로 걸어 들어간다
          const [lat, z] = onBus(here, P.x, P.z), v = G()?.velVec, m = here.motion;
          if (v && lat < FLANK + .62 && abs(z - gateZ(here, 0)) < .62 && v.z * m[7] - v.x * m[8] < -.5) board(here, false);
        }
      }
    }
    if ((tick -= dt) <= 0) { tick = .15; view(); }
  }

  return {
    frame, open, leave, press, wait, ring, board, skip,
    /** 걷지 않고 바로 타기 (점검용) */
    seat(ag) { end(); return c.ride(ag); },
    get stepping() { return step?.bus || null; }, get stop() { return stop; }, get call() { return call; }, get armed() { return armed; }, get served() { return served; },
    dispose() { bar?.remove(); },
  };
}
