// 시내버스 타기: 정류장에서 기다리면 버스가 와서 쉘터 앞에 문을 맞춰 서고, 열린 앞문으로 걸어 들어가 카드를 찍고 탄다.
// 내릴 때는 하차벨을 누르고, 문이 열리면 뒷문으로 걸어 내린다. (번들 밖 모듈, src/traffic/index.js가 화면이 있을 때 부른다)
// 버스 안은 이 모듈이 다루지 않는다: traffic.busTrip(타면 새로 생기고 내리면 null), traffic.busDoor(bus), traffic.leaveBus(문)이 경계다.
// 실제 노선 자료가 있는 곳(bus-service.js)에서는 시간표대로 오는 버스를 기다린다. 막대에 다음 버스들과 남은 분이 뜨고, 다음 버스까지 건너뛸 수 있다(편의 기능).
// 게임적 단순화: 자료가 아직 없는 곳은 기다리는 시간이 실제 배차간격(10분 안팎)보다 짧다. 가까운 버스를 이 정류장으로 오게 하고, 없으면 안 보이는 곳에서 한 대를 보낸다.
// City bus: wait at a stop, walk in through the open front door, tap the card, ring the bell and step off.
// 고속버스, 시외버스, 공항버스 정류장에서는 행선지를 골라 둘 수 있다(createPicker). 고르면 그리로 가는 버스만 알리고 태운다. 탄 뒤에는 도착지까지 건너뛸 수 있다(편의 기능).
import { FLANK, FLOOR, SEE, doorOpen, doorPoint, drawDoors, gateZ, isCoach, onBus, oneDoor, stepUp } from './bus-doors.js';
import { createPicker } from './coach-picker.js';
import { atCoachPoint, coachImport, coachQuote, shortStop } from './bus-net.js';
import { createCoachRecovery } from './coach-recovery.js';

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
  bus: ['시내버스', '{no}번 버스'],
  soonC: '{no} 버스 곧 도착', etaC: '{no} 버스 약 {m}분 뒤 도착', openC: '{no} 버스 문이 열렸어요. 앞문으로 타세요', to: '행선지 고르기', toSet: '행선지: {to}', fly: '{to}까지 건너뛰기', flown: '⏩ {to}에 도착했어요', across: '{to} 버스는 길 건너 정류장에서 타요', stop: '버스 정류장', left: '버스가 떠났어요. 다음 버스를 기다려 주세요', armed: '🚏 버스가 문을 열면 앞문으로 걸어가 타요. 움직이면 취소돼요',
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
  const { st } = c, fleet = () => c.fleet(), P = st.pos, G = () => globalThis.__game, now = c.now;
  const storage = globalThis.localStorage;
  const recovery = createCoachRecovery({ now, read: key => storage?.getItem?.(key), write: (key, value) => storage?.setItem?.(key, value), remove: key => storage?.removeItem?.(key) });
  const recoveryDue = e => c.service?.()?.due?.(e, fleet(), 4)?.map(d => ({
    bus: d.bus && retryId(d.bus), target: c.service?.()?.wish, min: d.min,
    available: !!d.bus,
  })) || [];
  // 막대 글자는 채운 한국어로 두면 i18n이 화면에서 바꾼다. 번호 없는 버스(노선 추정)는 앞의 문구를 쓴다
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  // 번호가 '서초09', 'N37', 'M5107'이면 채운 뒤에는 못 옮긴다. 틀을 먼저 번역하고 채운다
  // 고속버스: 번호가 있으면 번호, 없으면 '부산 방면'
  const place = s => globalThis.__i18n?.name?.(s) ?? s;
  const label = (no, name) => { const w = no || name || '', to = /^(.+) 방면$/.exec(w)?.[1]; return to ? tr('{0} 방면').replace('{0}', place(to)) : place(String(w)); };
  const say = (k, a, m) => { const no = c.no(a); if (isCoach(a)) return k === 'bus' ? label(no, c.name(a)) : tr(T[k + 'C']).replace('{no}', label(no, c.name(a))).replace('{m}', m); return tr(T[k][no ? 1 : 0]).replace('{no}', globalThis.__i18n?.name?.(String(no)) ?? no).replace('{m}', m); };
  const open = a => doorOpen(a, now());
  let stop = null, call = null, step = null, armed = false, scan = 0, stay = 0, gap = 0, none = false, idle = 0, gone = 0, served = 0;
  const retryId = a => a?.spawnN ?? a?.id ?? a?.krt;
  const restoreChoice = S => { const saved = recovery.selection; if (S && saved && !S.wish && saved.target) S.select?.(saved.target, saved.point); };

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
    if (fitted.get(e) === e.stopS || e.L < 44 || fleet().some(a => a.active && a.edge === e && abs(a.motion[0] - e.stopS) < 45)) return;
    const [x, z, tx, tz] = at(e, e.stopS), ud = c.scene.userData;
    let best = null, bd = 22;
    for (const s of [...(G()?.busStops?.stops || []), ...(ud.xsK || []), ...(ud.xsP || [])]) {
      const dx = s.x - x, dz = s.z - z, a = dx * tx + dz * tz, r = dz * tx - dx * tz;
      if (r > 0 && r < e.w / 2 + 8 && abs(a) < bd) { bd = abs(a); best = a; }
    }
    if (best == null) return; // 쉘터는 조금 늦게 놓인다. 다음에 다시 본다
    fitted.set(e, e.stopS = max(18, min(e.L - 18, e.stopS + best - 4.28)));
  }
  function trees(e, active) {
    const out = [];
    const goes = r => !r?.stop || r.stop.has(e) && (!r.end || r.stop.get(e) !== r.calls.at(-1)); // 실제 노선: 여기 서고, 여기가 끝이 아닌 버스만
    if (e.nbs) {
      const routes = c.routes();
      // Timetabled calls cannot dispatch a spare bus. Build only the trees a
      // live vehicle can use. Numeric order preserves the tie break of e.nbs.
      const keys = active ? [...active].sort((a, b) => a - b) : Object.keys(e.nbs);
      for (const key of keys) {
        const k = +key, route = routes[k];
        if (route && goes(route)) out.push([k, upstreamRoute(route, e)]);
      }
    }
    else if (!e.kr) out.push([-1, upstream(e, nearEdges(P.x, P.z, 4).filter(a => !a.kr), c.banned)]);
    return out;
  }
  const left = (a, tree, e) => a.edge === e ? (a.motion[0] < e.stopS + 1 ? e.stopS - a.motion[0] : NaN) : tree.has(a.edge) ? a.edge.L - a.motion[0] + tree.get(a.edge).d : NaN;
  const guided = a => !!a.yard;                    // the bus of another player of the channel, moved from their device (shared-bus.js)
  let SB = null;
  const usable = a => a.active && !a.off && !a.respawn && !a.skid && a.condition !== 0 && a !== c.rider();
  function guide(bus, tree) {
    const way = new Map();
    for (const [edge, link] of tree) way.set(edge, link.n);
    bus.way = way;
    // The Seoul fallback bus may already have chosen the wrong exit, even
    // one link ahead. Keep committed turns and let the usual planner steer.
    const e = bus.edge, next = way.get(e);
    if (!next || e.kr || e.nbs || e.ring || e.ys || bus.cv || bus.rc === e ||
        e.laneRoutes && !e.laneRoutes[bus.lane]?.includes(next)) return;
    const here = bus.nf === e && bus.nx !== next;
    const ahead = bus.nx === next && bus.n2e === next && way.has(next) && bus.n2 !== way.get(next);
    // Allow two body lengths or three seconds before the changed exit (est.).
    if ((here || ahead) && e.L - bus.motion[0] + (here ? 0 : next.L) >
        max(2 * bus.len, 3 * bus.motion[1], (here ? e : next).el >= 0 ? 32 : 0))
      bus.nf = bus.n2e = bus.n3e = null;
  }
  function claim() {
    const e = stop, S = c.service?.(), buses = fleet();
    restoreChoice(S);
    let active;
    if (S && e.nbs) {
      for (const a of buses) {
        if (!usable(a) || guided(a) || a.edge === e && a.servedStop ||
            !Object.hasOwn(e.nbs, a.krt) || !fits(a)) continue;
        (active ??= new Set()).add(a.krt);
      }
      if (!active) { gap = 1; return; }
    }
    const T3 = trees(e, active);
    let best = null, bd = LOOK + 4 * RED;
    for (const [k, tree] of T3) for (const a of buses) {
      if (k >= 0 && a.krt !== k || !usable(a) || guided(a) || !fits(a) || a.edge === e && a.servedStop || recovery.blocked(retryId(a), e.sn || e.id)) continue;
      const d = left(a, tree, e) + (tree.get(a.edge)?.q || 0) * RED;
      // After a failed transfer, the selected replacement is a real dispatch
      // preference, not just a label in the HUD. Keep the normal distance
      // ranking for every other coach and give the chosen one a strong tie break.
      const preferred = recovery.selection?.replacement;
      const score = preferred && String(retryId(a)) === preferred ? d - 1e6 : d;
      if (score >= 0 && score < bd && !(call?.bad === a)) { bd = score; best = [a, tree, k]; }
    }
    if (S) { if (!best) { gap = 1; return; } } else if (bd > FAR) best = send(e, T3) || best;
    if (!best) { gap = 4; none = !fleet().some(a => a.active && !a.off) && ++idle > 2; return; }
    idle = 0;
    const [bus, tree, k] = best; none = false;
    guide(bus, tree);
    call = { e, bus, tree, k, route: k >= 0 ? c.routes()[k] : null, spawn: bus.spawnN, t: 0, d0: 0, still: 0, came: false };
  }
  // 안 보이는 길 위에, 멀리 있고 안 보이는 버스를 놓는다. 눈앞에서 생기거나 사라지지 않는다
  function send(e, T3) {
    const spare = fleet().filter(a => (a.active ? usable(a) && !guided(a) && !(a.motion[2] > 0) && !c.inShot(a) && c.unseen(a.motion[4], a.motion[6], P.x, P.z) : !a.off) && !a.c0)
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
  // 고른 행선지로 가는 버스인가 (고르지 않았으면 모두)
  function fits(a) {
    const S = c.service?.();
    if (!S?.wish) return true;
    // A coach can outlive its route while the local road tiles reload.
    const route = isCoach(a) && c.routes()[a.krt];
    return !!route && S.goesTo(route);
  }
  function release() { if (call) { if (call.bus.spawnN === call.spawn) call.bus.way = null; call = null; } }
  function redo(dt) {
    const { bus } = call;
    if ((call.lost = (call.lost || 0) + dt) > 6) return release();
    if (!stop || !(stop.stopS > 0) || (call.look = (call.look || 0) - dt) > 0) return;
    call.look = .5;
    const active = stop.nbs && Object.hasOwn(stop.nbs, bus.krt) ? [bus.krt] : null;
    if (stop.nbs && !active) return;
    for (const [k, tree] of trees(stop, active)) if ((k < 0 || bus.krt === k) && left(bus, tree, stop) >= 0) {
      guide(bus, tree);
      Object.assign(call, { e: stop, tree, k, route: k >= 0 ? c.routes()[k] : null, lost: 0 });
      return;
    }
  }
  function follow(dt) {
    const { bus, e, tree } = call, m = bus.motion;
    call.t += dt;
    if (!usable(bus) || guided(bus) || bus.spawnN !== call.spawn) return release();
    // A tile replan can reuse both the stop and the bus's current edge.
    // The old way overrides normal driving, so retire it before the next turn.
    if (call.k >= 0 && (bus.krt !== call.k || c.routes()[call.k] !== call.route)) return release();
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
    if (abs(d - call.d0) > 3) { call.d0 = d; call.still = 0; } else if (!call.came && (call.still += dt) > 90) { const bad = bus, key = e.sn || e.id, until = now() + 90;
        const alternatives = c.service?.()?.coach && c.service?.()?.wish
          ? c.service().due?.(e, fleet(), 4).map(d => ({ bus: d.bus && retryId(d.bus), target: c.service().wish, min: d.min, available: !!d.bus })) || []
          : [];
        const plan = recovery.failAndRebook({ bus: retryId(bad), stop: key, until, reason: '결행', alternatives });
        release(); call = null; gap = plan.status === 'rebooked' ? 0 : 1; bad.way = null; }
  }
  /** 시간표로 이 정류장에 올 다음 버스들 */
  let soon = [];
  const mins = d => max(1, ceil(d.min));
  const coming = d => { const m = mins(d), h = floor(m / 60); return tr(T[h ? 'nextH' : 'next'][d.pass.showNo && !d.pass.coach ? 1 : 0]).replace('{no}', label(d.pass.no)).replace('{h}', h).replace('{m}', h ? m % 60 : m); };
  /** 다음 버스가 1분 남을 때까지 버스 시계를 앞으로 돌린다 */
  const canSkip = d => !call && !d?.bus && d?.min >= 2;
  function skip() {
    if (disposed || !stop || step || c.rider() || st.mode !== 'walk' || st.seat || st.bike || busy()) return false;
    const shown = soon[0], S = c.service?.();
    if (!S || jump?.hidden || !canSkip(shown) || findStop() !== stop) return false;
    // A touch can arrive after a clock change, before the next board refresh.
    // Only advance to the displayed service if it still leads this queue.
    const d = S.due(stop, fleet(), 1)[0];
    if (!canSkip(d) || d.k !== shown.k || d.pass.id !== shown.pass.id ||
        d.pass.no !== shown.pass.no || d.min > shown.min) {
      view();
      return false;
    }
    S.skip(d.min - 1.5);
    c.toast?.(tr(T.skipped[d.pass.showNo && !d.pass.coach ? 1 : 0]).replace('{no}', label(d.pass.no)));
    view();
    return true;
  }
  const eta = () => call && !call.came ? call.d / PACE : 0;

  // ---- 고속버스: 행선지와 건너뛰기 ----
  let places = [], placesAt, placesN, service, terminals, opening, CR, disposed = false;
  // A coach choice belongs to the departure area, not a particular edge.
  // Keep the coordinates through a tile reload without retaining the route.
  let departure = '', originX, originZ;
  function rememberDeparture(S) {
    departure = S.wish;
    originX = P.x;
    originZ = P.z;
  }
  // The optional module and its data are visit-scoped. Keep the original
  // destinations available while alias search is loading or offline.
  function clearPlaces() {
    if (!placesN) return;
    clearTimeout(opening?.timer);
    opening = null;
    aliases.clear();
    terminals?.release();
    timetable.clear();
    CR?.release();
    CR = null;
    terminals = placesAt = placesN = service = null;
    places = [];
    picker.close();
  }
  const aliases = coachImport(() => import('./bus-terminals.js'), module => {
    opening = null;
    terminals = module.createTerminalPlaces(undefined, () => {
      if (picker.open && !disposed && !step && !c.rider()) picker.refresh(priced(), service?.minute, passengerAge());
    });
    terminals.prefetch(places);
  }, () => {
    const visit = opening;
    visit.timer = setTimeout(() => {
      if (opening === visit) aliases.request();
    }, visit.delay);
    visit.delay = min(60000, visit.delay * 4);
  });
  function warmPlaces() {
    if (terminals || opening || !places.length) return;
    opening = { delay: 1000 };
    aliases.request();
    timetable.request();
  }
  const timetable = coachImport(c.loadTimetable ?? (() => import('./coach-real.js')), module => {
    const real = CR = module.createCoachReal(undefined, () => {
      if (CR !== real || disposed) return;
      real.prefetch(places[0]?.from);
      if (picker.open && !step && !c.rider()) picker.refresh(priced(), service?.minute, passengerAge());
    });
    real.prefetch(places[0]?.from);
  });
  function reach() {
    const S = c.service?.();
    if (disposed || !stop || c.rider() || !S?.coach) { clearPlaces(); return places; }
    const routes = c.routes();
    if (placesAt !== routes || placesN !== stop || service !== S) {
      clearPlaces();
      placesAt = routes; placesN = stop; service = S;
      places = S.places(stop);
      warmPlaces();
      if (S.wish && places.length && !places.some(p => chosen(S, p))) {
        if (S.target) armed = false;
        S.wish = '';
      }
      // Reloading the list after each short walk must not move the origin.
      if (S.wish && places.length && S.wish !== departure) rememberDeparture(S);
    }
    return places;
  }
  /** 깃든 시민의 나이와 버스 시계로 셈한 고속버스 요금. 목록에 보이는 값과 단말기에서 내는 값이 같다 */
  // 실제 운행편은 출발 직후에도 그 편의 등급을 적용한다. to: 행선지 이름
  // origin: 노선의 기점 이름. 공항에서 떠나는 노선이면 공항공사가 실은 요금을 쓴다(service.air, airport-bus.js)
  const passengerAge = () => G()?.npc?.life?.n?.age;
  const quote = (kind, km, to, origin, run) => {
    const S = c.service?.();
    const o = { age: passengerAge(), min: S?.minute, base: S?.air?.fare(origin, to), run };
    return to && CR?.quote(places[0]?.from, to, kind, o) || coachQuote(kind, km, o);
  };
  const priced = () => {
    const list = reach();
    const named = terminals ? terminals.tag(list) : list;
    const timed = CR ? CR.tag(named, service.minute) : named;
    if (!timed.length) return [];
    // One clock and one passenger for the entire board. tag() has already
    // looked up each listed pair, including negative results. Only a stop
    // with a different origin needs the original boarding-point lookup.
    const from = list[0].from, age = passengerAge(), min = service.minute;
    const options = { age, min, base: 0 };
    return timed.map(p => {
      const real = (p.real || p.from !== from) && CR?.quote(from, p.name, p.kind, options);
      if (real) return { ...p, fare: real.n };
      options.base = service.air?.fare(p.origin, p.name);
      return { ...p, fare: coachQuote(p.kind, p.km, options).n };
    });
  };
  /** 고른 곳으로 가는 버스가 길 건너 정류장에만 서나 */
  const chosen = (S, p) => p.name === S.wish && atCoachPoint(S.target, p.x, p.z);
  const far = name => {
    if (!name) return false;
    const S = c.service();
    return !!reach().find(p => chosen(S, p))?.across;
  };
  const picker = createPicker({ tr, place, pick(name, point) {
    const S = c.service?.();
    if (S) {
      if (S.select) S.select(name, point);
      else S.wish = name;
      rememberDeparture(S);
      recovery.select({ origin: places[0]?.from || S.origin || '', target: name, point, serviceKey: S.run?.id || '' });
      if (far(name)) armed = false;
      else if (name && !armed) wait(true);
      if (call && !fits(call.bus)) release();
      gap = 0;
    }
    view();
  } });
  /** 탄 고속버스의 도착지: 고른 곳이 앞에 있으면 거기, 아니면 종점 */
  const goal = bus => {
    const S = c.service?.(), L = isCoach(bus) && S?.line(bus);
    if (!L) return null;
    const to = L.find(s => s.name === S.wish);
    if (!to) return L.at(-1);
    return chosen(S, to) ? to : null;
  };
  let flying = false;
  async function fly() {
    const bus = c.rider(), to = bus && goal(bus), g = G(); if (!to || flying || !g?.safeTeleport) return false;
    flying = true; picker.close();
    try { c.drop(); if (await g.safeTeleport(to.x, to.z, to.name) !== false) { const S = c.service?.(); if (S) S.wish = ''; c.toast?.(tr(T.flown).replace('{to}', place(to.name))); } } finally { flying = false; }
    return true;
  }

  // ---- 문 앞 ----
  // An open door can be for alighting only. A missing timetable still
  // allows the ordinary simulated buses to pick up passengers.
  const takes = a => c.service?.()?.at?.(a, a.edge)?.takes !== false;
  /** 지금 걸어가 탈 수 있는 버스 */
  function offer() {
    let best = null, bd = REACH;
    if (st.mode !== 'walk' || st.bike || st.onGround === false) return null;
    for (const a of fleet()) {
      if (!usable(a) || a.hw || !fits(a) || !a.edge || open(a) < .3 || abs(a.motion[5] - P.y) > 2) continue;
      const [x, z] = doorPoint(a, 0, OUT), d = hypot(x - P.x, z - P.z);
      if (d < bd && onBus(a, P.x, P.z)[0] > FLANK && takes(a)) { bd = d; best = a; }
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
    if (step || c.rider() || st.seat || !takes(bus) || !fits(bus)) return false;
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
      st.onWalk?.(person, mv, dt);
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
      // The route may have changed during the walk or the boarding queue.
      if (tap && !s.paid && (!takes(bus) || !fits(bus))) s.paid = 3;
      if (tap && !s.paid) { s.paid = 1; s.at = s.t; pay(bus, () => step === s && s.paid === 1).then(ok => { if (step === s && s.paid === 1) { s.paid = ok ? 2 : 3; if (ok) globalThis.__koopSfx?.cue?.('bus_tap', .4, P.x, P.z, { late: true }); } }, () => { s.paid = 3; }); }
      if (s.paid === 1 && s.t - s.at > 8) s.paid = 3; // the reader does not answer: step back out instead of standing in the door for good
      if (s.paid === 3) { s.kind = 'out'; s.gate = 0; s.back = true; }
      else {
        const [x, z] = doorPoint(bus, 0, tap && s.paid < 2 ? IN + .28 : IN), k = max(0, min(1, (OUT - lat) / (OUT - FLANK)));
        const d = stride(x, z, 1.1, dt, s.y0 + (m[5] - s.y0) * k + stepUp(lat));
        if (s.paid === 2 && d < .05) {
          recovery.boardTransfer(retryId(bus));
          end(); clearPlaces(); c.ride(bus); return true;
        }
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
  const pay = async (bus, active) => {
    const I = G()?.interact;
    if (!I?.busEnter) return true;
    const to = goal(bus), service = c.service?.(), r = service?.of(bus);
    // Match the selected boarding quote, not the vehicle's live remaining
    // distance. Never reuse a price from another bay, service class or town.
    const ticket = to && service?.wish && chosen(service, to) && bus.edge === placesN &&
      places.find(p => p.across === 0 && p.kind === r?.kind && chosen(service, p) && atCoachPoint(to, p.x, p.z));
    const coach = to ? quote(r?.kind, ticket ? ticket.km : to.km, to.name, r?.from, service?.run?.(bus)) : null;
    if (!isCoach(bus) && bus.edge?.kr) {
      const stop = service?.boardingStop?.(bus);
      if (stop?.fareArea) return I.busEnter(c.no(bus), active, coach, stop);
      const source = c.regionalStop?.(bus.edge);
      if (source) {
        const fareArea = source.fareArea ?? c.fareAreaAt?.(source);
        if (fareArea) return I.busEnter(c.no(bus), active, coach, { x: source.x, z: source.z, fareArea });
      }
    }
    return I.busEnter(c.no(bus), active, coach);
  };

  /** 버스 안에서 문으로 나간다. 0 앞문, 1 뒷문. 문이 닫혀 있으면 false */
  function leave(gate = 1) {
    const bus = c.rider();
    if (!bus || open(bus) < .5) return false;
    gate = gate === 0 || gate === 'front' || oneDoor(bus) ? 0 : 1;
    const say = c.text('alight', bus), no = c.no(bus);
    c.drop();
    const [x, z] = doorPoint(bus, gate, IN), [ox, oz] = doorPoint(bus, gate, 2.35), y0 = ground(ox, oz, bus.motion[5]);
    P.set(x, bus.motion[5] + FLOOR, z); st.yaw = atan2(ox - x, oz - z);
    step = { kind: 'out', bus, gate, spawn: bus.spawnN, t: 0, y0, x, z };
    st.seat = control; hold(bus, 2.5);
    c.toast?.(c.fmt(say, { no })); if (isCoach(bus) && c.service?.()) { recovery.complete(c.service().wish); c.service().wish = ''; }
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
    else c.toast?.(hit ? c.fmt(c.texts[hit.agent?.kind === 'coach' ? 'nearC' : hit.showNo ? 'near' : 'nearE'] || c.texts.near, { no: hit.showNo, name: hit.showName, dist: round(hit.dist), hw: hit.headwayMin }) : c.texts.none);
    return false;
  }
  function wait(on = true) {
    armed = on && !c.rider(); if (armed) { spot = [P.x, P.z]; c.toast?.(tr(T.armed)); }
    return armed;
  }
  let spot = [0, 0];

  // ---- 안내 막대 ----
  let bar, style, text, row, btn, jump, dest, shown = '';
  let recoveryPanel = null;
  function build() {
    const D = document, css = D.createElement('style');
    css.textContent = `#bus-bar{position:fixed;left:50%;bottom:max(52px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:34;display:grid;gap:8px;width:max-content;min-width:min(260px,calc(100vw - 24px));max-width:min(420px,calc(100vw - 24px));box-sizing:border-box;padding:9px 10px 10px;border:1px solid #b2def64d;border-radius:14px;font:600 14px/1.4 system-ui,sans-serif;color:#f5fbff;background:#0b1d30ed;box-shadow:0 4px 16px #0003}
#bus-bar[hidden]{display:none}#bus-bar small{display:block;font-weight:500;font-size:12px;opacity:.8}#bus-bar span{overflow-wrap:anywhere;padding:0 4px}#bus-bar div{display:flex;gap:8px}#bus-bar div:not(:has(:not([hidden]))){display:none}
#bus-bar button{flex:1 1 0;min-height:42px;padding:4px 10px;border:0;color:#fff;background:#1b715d;border-radius:9px;font:inherit;cursor:pointer}#bus-bar button.on{background:#324963}#bus-bar button:active{filter:brightness(1.25)}
#bus-bar kbd{font:600 11px system-ui;margin-left:6px;padding:2px 5px;border-radius:4px;background:#fff3}body.mb-touch #bus-bar kbd{display:none}
body.mb-touch #bus-bar{bottom:auto;top:max(76px,calc(env(safe-area-inset-top) + 52px));font-size:12px}body.mb-port #bus-bar{top:auto;bottom:calc(172px + env(safe-area-inset-bottom))}
body:is(.metro-inside,.ci-inside,.ui-modal) #bus-bar{display:none}`;
    D.head.append(css); style = css;
    bar = D.createElement('div'); bar.id = 'bus-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
    text = D.createElement('span'); btn = D.createElement('button'); btn.type = 'button';
    btn.addEventListener('click', e => { e.stopPropagation(); btn.blur(); press(); });
    jump = D.createElement('button'); jump.type = 'button'; jump.className = 'on'; jump.hidden = true;
    jump.addEventListener('click', e => { e.stopPropagation(); jump.blur(); skip(); });
    dest = D.createElement('button'); dest.type = 'button'; dest.className = 'on'; dest.hidden = true;
    dest.addEventListener('click', e => {
      e.stopPropagation(); dest.blur();
      if (c.rider()) return fly();
      const recoveryState = recovery.status();
      if ((recoveryState.transfer?.status === 'missed' || recoveryState.transfer?.status === 'rebooked') && openRecoveryPanel()) return;
      // Retry expired timetable reads on an explicit open, never on HUD refresh.
      if (!picker.open) {
        if (CR) CR.sweep();
        else if (places.length) timetable.request();
      }
      const list = priced(), S = c.service?.();
      picker.toggle(list, S?.wish || '', S?.target, S?.minute, passengerAge());
    });
    row = D.createElement('div'); row.append(jump, dest, btn); bar.append(text, row); D.body.append(bar);
  }
  function closeRecoveryPanel() {
    recoveryPanel?.remove?.();
    recoveryPanel = null;
  }

  // A missed connection is actionable in the game, not only in localStorage:
  // open an accessible, touch-sized choice list and feed the selected coach
  // back into the same recovery state used by boarding and restore.
  function openRecoveryPanel() {
    const rs = recovery.status();
    const transfer = rs.transfer;
    if (!stop || !transfer) return false;
    const list = recovery.rebookOptions(recoveryDue(stop), {
      stop: transfer.toStop || stop.sn || stop.id,
      target: rs.target || transfer.target,
      clock: now(),
    });
    if (!list.length) {
      c.toast?.(tr('지금 선택할 수 있는 대체편이 없어요'));
      return false;
    }
    closeRecoveryPanel();
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'kw-rebook-title');
    dialog.className = 'kw-rebook';
    Object.assign(dialog.style, {
      maxWidth: 'min(420px, calc(100vw - 24px))', width: 'calc(100vw - 32px)',
      padding: '16px', border: '1px solid #b2def6', borderRadius: '16px',
      color: '#f5fbff', background: '#0b1d30',
    });
    const title = document.createElement('h2');
    title.id = 'kw-rebook-title'; title.textContent = tr('대체편 선택');
    title.style.margin = '0 0 6px';
    const note = document.createElement('p');
    note.textContent = tr('환승에 실패했습니다. 다음 버스를 선택하세요.');
    note.style.margin = '0 0 12px';
    const listBox = document.createElement('div');
    listBox.style.display = 'grid'; listBox.style.gap = '8px';
    list.forEach((candidate, index) => {
      const id = candidate.bus ?? candidate.id ?? candidate.key;
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.rebookIndex = String(index);
      button.textContent = String(id) + ' · ' + String(candidate.min ?? 0) + '분';
      Object.assign(button.style, { minHeight: '46px', padding: '8px 12px', border: '0', borderRadius: '10px', color: '#fff', background: '#1b715d', font: 'inherit' });
      listBox.append(button);
    });
    const cancel = document.createElement('button');
    cancel.type = 'button'; cancel.textContent = tr('취소');
    Object.assign(cancel.style, { marginTop: '12px', minHeight: '42px', width: '100%', border: '0', borderRadius: '10px', color: '#fff', background: '#324963', font: 'inherit' });
    dialog.append(title, note, listBox, cancel);
    dialog.addEventListener('click', event => {
      const button = event.target.closest?.('[data-rebook-index]');
      if (button) {
        const candidate = list[Number(button.dataset.rebookIndex)];
        const result = recovery.rebook([candidate], { stop: transfer.toStop || stop.sn || stop.id, target: rs.target || transfer.target, clock: now() });
        if (result.status === 'rebooked') { closeRecoveryPanel(); armed = false; gap = 0; c.toast?.(tr('대체편을 선택했어요')); view(); }
      } else if (event.target === cancel) closeRecoveryPanel();
    });
    document.body.append(dialog); recoveryPanel = dialog;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    return true;
  }

  const brief = s => place(shortStop(s)); // 단추에는 '시외버스터미널' 같은 뒷말을 뺀다
  const placed = s => s ? place(s) : tr(T.stop);
  function view() {
    const bus = c.rider();
    let head = '', line = '', act = '', on = false, skippable = false, to = '';
    if (bus) {
      const o = open(bus) >= .5;
      act = o ? 'off2' : c.trip()?.bell ? 'rung' : 'bell'; on = act === 'rung'; head = say('bus', bus);
      if (o) line = placed(bus.edge?.sn || '');
      const g = goal(bus); if (g) to = tr(T.fly).replace('{to}', brief(g.name));
    } else if (!step && !busy() && st.mode === 'walk' && !st.seat) {
      const here = offer();
      if (here) { head = placed(here.edge?.sn || ''); line = say('open', here); act = 'on'; }
      else if (stop && stay > 1) {
        const s = eta(); head = placed(stop.sn || '');
        line = call && !call.came ? say(s < 45 ? 'soon' : 'eta', call.bus, ceil(s / 60)) : tr(T[none ? 'off' : 'look']);
        if (c.service?.()) {
          recovery.checkTransfer(now(), recoveryDue(stop));
          soon = c.service().due(stop, fleet());
          const later = soon.filter(d => !call || d.bus !== call.bus && (call.came || d.min * 60 > s)) // 불러 둔 버스보다 먼저 온다는 말은 하지 않는다
           .slice(0, call && !call.came ? 2 : 3);
          skippable = canSkip(soon[0]); none = !soon.length && !call;
          line = [call && !call.came ? line : '', ...later.map(coming)].filter(Boolean).join(', ') || tr(T[none ? 'off' : 'look']);
        }
        act = none ? '' : armed ? 'waiting' : 'wait'; on = armed;
        if (reach().length) { const w = c.service().wish; if (far(w)) { line = tr(T.across).replace('{to}', brief(w)); act = ''; skippable = false; } to = w ? tr(T.toSet).replace('{to}', brief(w)) : tr(T.to); }
        const rs = recovery.status();
        if (rs.transfer?.status === 'missed' || rs.transfer?.status === 'rebooked') {
          head = tr('환승 복구');
          line = rs.transfer.status === 'rebooked'
            ? tr('환승에 실패해 대체편을 선택했어요')
            : tr('환승에 실패했어요. 대체편을 선택하세요');
          act = 'wait'; on = false; to = rs.target ? tr(T.toSet).replace('{to}', brief(rs.target)) : to;
        }
      }
    }
    // 버스 안에서는 실내 막대(bus-cabin.js #bus-walk)에 단추만 보탠다. 막대가 둘이면 겹친다
    const host = bus && document.getElementById('bus-walk');
    if (!to || bus) picker.close();
    else if (picker.open) picker.tick(service.minute, passengerAge(), priced);
    if (bar && host && btn.parentNode !== host) { host.append(dest, btn); shown = ''; } else if (bar && !host && btn.parentNode !== row) { row.append(dest, btn); shown = ''; }
    // A short walk across the stop may end before any notice is due.
    // Build the hidden bar and its listeners only with the first message.
    if (!bar && !bus && !act && !line) return;
    const key = head + '|' + line + '|' + act + skippable + to;
    if (key === shown) return;
    if (!bar) build();
    shown = key; bar.hidden = !!host || !act && !line; if (bar.dataset) bar.dataset.fold = act === 'on' || act === 'off2' ? '' : 1; // 문이 열려 있을 때는 접지 않는다(ui/messages.js)
    text.replaceChildren(head); if (line) { const s = document.createElement('small'); s.textContent = line; text.append(s); }
    dest.hidden = !to; if (to) {
      const rs = recovery.status();
      dest.textContent = rs.transfer?.status === 'missed' || rs.transfer?.status === 'rebooked'
        ? tr('대체편 선택') : to;
    }
    dest.className = bus ? '' : 'on';
    jump.hidden = !skippable; if (skippable) jump.textContent = tr(T.skip);
    btn.hidden = !act; btn.className = on ? 'on' : 'go';
    if (act) { btn.textContent = tr(T[act]); if (act !== 'rung') { const k = document.createElement('kbd'); k.textContent = 'B'; if (host) btn.prepend(k); else btn.append(k); } }
  }

  const hideRider = a => a === c.rider();
  let tick = 0;
  function frame(dt) {
    if (disposed) return;
    const bus = c.rider(), t = c.trip();
    drawDoors(c.THREE, c.scene, fleet(), now(), G()?.camera?.position || P, c.uBusDoor, c.night(), bus && t?.cabinInside ? hideRider : undefined);
    if (step && st.seat !== control) step = null;
    if (bus) {
      departure = '';
      armed = false; stop = null; clearPlaces();
      if (soon.length) soon = [];
      if (call) release();
      if (t.bell) {
        if (t.stops > t.bell.stops) t.bell = null;
        else if (bus.motion[3] > 0 && !(bus.motion[2] > 0) && !bus.servedStop && bus.edge?.stopS - bus.motion[0] > 12) bus.motion[3] = 0;
      }
      // 종점이나 길이 끊긴 곳: 문을 열어 두고 내리기를 기다린다. 30초가 지나면 뒷문으로 내려 준다
      const lost = !guided(bus) && c.service?.()?.lost(bus) && bus.motion[1] < 8;
      if (lost) { bus.motion[1] = 0; bus.doorAt ??= now(); hold(bus, 3); }
      const fin = open(bus) >= .5 && (lost ? 2 : c.service?.()?.last(bus));
      if (fin) {
        if (!t.end) c.toast?.(tr(T.last[fin - 1]), 'must');
        if ((t.end = (t.end || 0) + dt) > 30) leave(1); else hold(bus);
      }
      if (t.spot?.out && open(bus) >= .5) leave(t.spot.door === 'front' ? 0 : 1);
    } else {
      if (stop) recovery.checkTransfer(now(), recoveryDue(stop));
      // Touch movement and teleportation have no held movement key. Drop
      // the old wait before scanning so it cannot pin a distant stop.
      if (armed && (st.mode !== 'walk' || st.bike || st.seat || busy() || hypot(P.x - spot[0], P.z - spot[1]) > 1.2)) {
        armed = false;
        scan = 0;
      }
      if ((scan -= dt) <= 0) {
        scan = .4;
        const S = departure && !step && c.service?.();
        if (S) {
          const dx = P.x - originX, dz = P.z - originZ;
          if (S.wish !== departure) departure = '';
          // Allow the 130 m opposite-bay search and both walking margins.
          else if (dx * dx + dz * dz > (130 + 2 * NEAR) ** 2) {
            S.wish = '';
            departure = '';
            armed = false;
          }
        }
        const e = st.mode === 'walk' && !busy() && !st.bike ? findStop() : null;
        if (!e && stop && !stop.dead && (stop.stopS > 0 || (gone += .4) < 5) && (step || armed)) { /* 정류장 자료를 다시 만드는 동안에는 기다린다 */ }
        else if (e !== stop) {
          // Never let the previous stop's departure survive a short
          // walk away and back, even when the graph reuses the edge.
          if (soon.length) soon = [];
          clearPlaces();
          if (!e || !stop) stay = 0;
          stop = e; gone = 0;
        }
        if (placesN && !c.service?.()?.coach) clearPlaces();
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
          if (here && open(here) > .9) board(here);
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
    frame, open, leave, press, wait, ring, board, skip, fly, get places() { return priced(); },
    recovery,
    get recoveryState() { return recovery.snapshot(); },
    get recoveryStatus() { return recovery.status(); },
    fareAreaAt: c.fareAreaAt ?? (stop => c.service?.()?.fareAreaAt?.(stop)),
    /** 같은 채널의 다른 플레이어와 같은 버스를 본다. kit: ./shared-bus.js (online/univ-online.js가 함께하기를 켰을 때만 받는다) */
    share: kit => SB ||= kit.createSharedBus(c), shared: ag => SB?.begin(ag) || null,
    /** 걷지 않고 바로 타기 (점검용) */
    seat(ag) { end(); clearPlaces(); return c.ride(ag); },
    get stepping() { return step?.bus || null; }, get stop() { return stop; }, get call() { return call; }, get armed() { return armed; }, get served() { return served; },
    dispose() {
      disposed = true;
      release();
      soon = [];
      stop = null;
      clearPlaces();
      btn?.remove?.();
      dest?.remove?.();
      closeRecoveryPanel();
      bar?.remove();
      style?.remove?.();
      picker.close();
    },
  };
}
