// A cable car or gondola of data/cableways/ropeways.json: its cabins go round by the clock of the world, one buys a ticket at a station, waits for
// the next cabin and rides in it with the rope, the towers and the speed of the real line.
//   Wakes near the line, one mesh (view.js); towers and ropes are planned on the terrain of the game (towers.js) and again when finer ground has come.
import { visitor } from '../lib/visitor.js';
import { sway } from '../sites/namsan-cable-rules.js';
import { createSite } from '../visit/east/site.js';
import { startRide } from '../visit/east/ride.js';
import { sound } from '../visit/east/sound.js';
import { createCycle, isGlass } from './cycle.js';
import { createLine } from './line.js';
import { stopped, span, clockText } from './hours.js';
import { layout, shapesOf, createView } from './view.js';
import { createSeat } from './seat.js';
import { createTickets } from './ticket.js';
import { sights, clearness } from './sights.js';

const { hypot, sin, cos, min, max, abs } = Math, HURRY = 5, NEAR = 150, GATE = 5; // HURRY: how much faster it goes while W is held

let book = null;
const lines = () => (book ||= fetch(new URL('data/cableways/ropeways.json', document.baseURI)).then(r => { if (!r.ok) throw new Error('cableways ' + r.status); return r.json(); }).catch(e => { book = null; throw e; }));
/** the module of one line for public/visit */
export const open = id => ({ create: async K => create(K, (await lines()).lines.find(l => l.id === id)) });

export function create(K, line) {
  const { G } = K, wet = (x, z) => G().coverAt(x, z) === 3, O = createLine(line, K.xz, (x, z) => G().heightAt(x, z), wet), p0 = G().st.pos;
  const from = O.at.reduce((a, b) => (hypot(b.x - p0.x, b.z - p0.z) < hypot(a.x - p0.x, a.z - p0.z) ? b : a)), at = [from.x, from.z]; // the module is built from the station the player comes to
  const c = {}, p = {}, eye = { x: 0, y: 0, z: 0 }, name = () => K.L(line.name);
  let C = null, B = null, view = null, base = null, seat = null, T = 0, held = false, gates = [], me = null, wait = null, peaks = [], views = [], version = 0, seen = 0, calm = 0;

  let built = 0;
  const S = createSite(K, {
    choice: '케이블카 승차권 선택', keepOffer: true,
    at, r: 60, walkIn: true, seen: O.length + 2600, phase: () => version,
    *build(S, shapes) {
      built = version;
      O.plan(); C ||= createCycle(line, O.legs.map(l => l.length)); if (!T) T = Date.now() / 1000; yield;
      B = layout(O); base = [at[0], from.y, at[1]]; yield* shapesOf(shapes, K.THREE, O, B); yield;
      S.mesh(B.count, ...base, { reach: O.length + 200 }); S.R.mesh.castShadow = false; // the shadow of a rope 20 m up is not worth a second drawing of the line
      view = createView(O, B, S.R, base); view.fixed(); view.cabins(C, T, S.P.x, S.P.z, -1, 0, false); gates = []; seen = O.sum;
      for (const l of O.legs) for (const [s, , g] of l.sup.slice(1, -1)) S.block(l.x + l.u * s, l.z + l.v * s, 1.3, 1.3, l.yaw, g + 12);
      O.at.forEach((e, i) => { if (e.end.own) { const l = O.legs[min(i, O.legs.length - 1)], k = i === O.at.length - 1 ? 2 : -2; S.block(e.x + l.u * k, e.z + l.v * k, O.gauge + 2.5, 7.5, l.yaw, e.floor); } });
    },
    step(S, dt) {
      const day = S.day, w = G().weather, why = stopped(line, day, w?.mode, w?.flash);
      held = !!why && !me; // whoever is under way arrives, as in reality: slowly when the wind is strong
      if (!held) T += dt * (me ? (keyW() ? HURRY : why === 'wind' ? .5 : 1) : wait ? queueSpeed() : 1); // alone, the clock of the game runs fast and so does the wait
      if (S.slow) { refresh(); if (wait) queue(S, why); if (me) views = sights(peaks, marks(), eye.x, eye.z, eye.y - G().heightAt(eye.x, eye.z), clearness(w?.mode)); }
      const q = me ? eye : S.P; view.cabins(C, T, q.x, q.z, me ? me.i : -1, me ? me.nod : 0, !why);
    },
    offers,
    leave() {
      // Keep the queue place through a terrain replan.
      // queue() checks the same traveller, trip, gate, ticket and weather again.
      if (built === version || !wait?.current()) wait = null;
      me = null; view = null; seat?.off();
    },
  });
  const marks = () => G().landmarks?.entries || [];
  const keyW = () => G().keys?.has('KeyW') || G().keys?.has('ArrowUp');
  /** finer ground has come under the line and stays the same for a moment: build it anew, never under a passenger */
  function refresh() {
    if (me) return; const sum = O.probe(); if (abs(sum - seen) > .5) { seen = sum; calm = 0; return; }
    if (abs(sum - O.sum) > 3 && ++calm > 4) { calm = 0; version++; }
  }
  /** open ground before a station, found once the walls round it are loaded */
  function gate(i) {
    if (gates[i]) return gates[i]; const e = O.at[i], l = O.legs[min(i, O.legs.length - 1)], away = i ? 1 : -1;
    const [x, z] = S.clear(e.x + l.u * away * 14 + l.v * 6, e.z + l.v * away * 14 - l.u * 6, 1.1, 75); return (gates[i] = { x, z });
  }

  // ---- at the station
  const tickets = createTickets(K, line, () => S.day);
  // A line can be several kilometres long. Even the activity shortcut
  // belongs to a particular station, including Sacheon's middle stop.
  const distance = e => hypot(S.P.x - e.x, S.P.z - e.z);
  const station = () => O.at.reduce((best, e, i) => distance(e) < distance(O.at[best]) ? i : best, 0);
  S.guide(() => {
    if (me || wait) return null;
    const i = station();
    return { ...gate(i), r: GATE, label: closed() ? K.L('{name} 안내 보기', { name: name() }) : K.L('케이블카 승차권 선택') };
  });
  S.direct(offer => {
    const i = station();
    if (!me && distance(O.at[i]) <= NEAR) choices(i, offer, G().st.activityTrip);
  });
  // The price is for a particular class of cabin, on this day only.
  // Check the clock at the counter and again before debit. Online time
  // is known even before the site has measured its first two seconds.
  const queueSpeed = () => G().online?.hour == null && S.rate > .002 ? HURRY : 1;
  const nextCabin = (i, dir, k) => C.next(T, i, dir, j => !line.glass || isGlass(line, j) === !!k.glass);
  function inTime(i, dir, k) {
    const n = nextCabin(i, dir, k);
    if (!n || !n.wait) return !!n;
    const rate = G().online?.hour != null ? 1 / 3600 : G().hour >= 0 ? 0 : S.rate;
    // A cabin already here boards immediately. Otherwise the queue
    // checks the doors twice a second, up to half a second after arrival.
    return S.day.h + (n.wait / queueSpeed() + .5) * rate < span(line, S.day)[1];
  }
  function choices(i, offer, trip) {
    const g = gate(i), t = tickets.now, why = closed();
    const info = () => offer('🚡', '{name} 안내 보기', () => about(i, closed()), { name: name() });
    if (why) return info();
    if (wait) {
      const w = wait;
      return offer('🚪', '줄에서 나오기', () => { if (wait === w) wait = null; });
    }
    const current = visitor(K);
    const buy = (k, dir) => {
      const sale = tickets.sale();
      let missed = false;
      return S.buy(g, GATE, k.price, () => {
        if (missed || !current() || sale.book !== K.kept || me || wait || tickets.now || closed()) return false;
        if (inTime(i, dir, k)) return true;
        missed = true;
        K.say('🚡 오늘 이 표로 탈 수 있는 마지막 캐빈이 떠났어요');
        return false;
      }, () => {
        tickets.issue(k, sale);
        if (!current() || sale.book !== K.kept) return;
        sound('chae', .3);
        if (trip) line_(i, dir, trip);
        else K.say('🎫 표를 샀습니다. 오늘 {n}번 탈 수 있습니다', { n: k.rides });
      }, !!trip);
    };
    if (t || trip) for (const dir of [1, -1]) {
      const end = dir > 0 ? O.at.length - 1 : 0; if (end === i) continue;
      const to = K.L(O.at[end].end.name);
      if (t) offer(t.glass ? '💎' : '🚡', '{to} 방면 타기 (표 {n}장)', () => { if (current() && tickets.now === t) line_(i, dir, trip); }, { to, n: t.left });
      else for (const k of tickets.kinds) offer(k.icon, K.L(k.label, tickets.slots(k)) + ' → ' + to, () => buy(k, dir));
    }
    else for (const k of tickets.kinds) offer(k.icon, k.label, () => buy(k), tickets.slots(k));
    if (!trip) info(); // walkers without the choice menu still get the playable prompt first
  }
  function offers(S, offer) {
    const P = S.P;
    if (me) {
      const ride = me, station = c.at;
      if (!me.done && c.at > 0 && c.at < O.legs.length && !c.ride && me.went) offer(P.x, P.z, 3, '🚏', '{name}에서 내리기', () => {
        if (me === ride && !ride.done && !c.ride && c.at === station) ride.goal = station;
      }, { name: K.L(O.at[c.at].end.name) });
      if (me.went) for (const v of views) offer(P.x, P.z, 3, v.high ? '⛰️' : '🏛️', v.high ? '{name} {high}m 보기 ({dir} {km}km)' : '{name} 보기 ({dir} {km}km)', () => { if (me === ride) turnTo(v); }, { name: K.L(v.name), high: Math.round(v.high).toLocaleString('en-US'), dir: K.L(v.dir), km: v.km });
      return;
    }
    const i = station();
    if (distance(O.at[i]) > NEAR) return;
    const g = gate(i);
    if (distance(g) < GATE) choices(i, (...args) => offer(g.x, g.z, GATE, ...args));
  }
  const WHY = { rest: '🚡 {name}: 오늘은 쉬는 날입니다', early: '🚡 {name}: {a}에 문을 엽니다', late: '🚡 {name}: 오늘 운행이 끝났습니다. {a}부터 {b}까지 다닙니다', wind: '💨 {name}: 바람이 세서 멈췄습니다. 바람이 잦아들면 다시 다닙니다', bolt: '⚡ {name}: 번개가 쳐서 멈췄습니다' };
  function about(i, why) {
    const s = span(line, S.day) || [0, 0], o = { name: name(), a: clockText(s[0]), b: clockText(s[1]), m: line.length.toLocaleString('en-US'), n: line.cabins, k: line.seats, t: Math.round((C.phases.reduce((q, f) => q + (f.ride ? f.t1 - f.t0 : 0), 0) / 2) / 60) };
    K.say(why ? WHY[why] : '🚡 {name}: 길이 {m}m, {k}인승 {n}대, 편도 {t}분쯤. 오늘은 {a}부터 {b}까지 다닙니다', o);
  }
  const closed = () => stopped(line, S.day, G().weather?.mode, G().weather?.flash);
  function line_(i, dir, trip) {
    const ticket = tickets.now;
    if (me || wait || !S.on || !ticket || closed() || !K.onFoot() ||
        (trip ? trip !== G().st.activityTrip || !S.quick() || distance(O.at[i]) > NEAR : distance(gate(i)) >= GATE)) return;
    wait = { i, dir, trip, ticket, current: visitor(K), told: false }; queue(S, '');
  }
  /** Keep the real timetable. Leaving the queue never consumes a ticket. */
  function queue(S, why) {
    const { i, trip, current, ticket } = wait;
    if (!current() || !K.onFoot() || tickets.now !== ticket ||
        (trip ? trip !== G().st.activityTrip || !S.quick() || distance(O.at[i]) > NEAR : distance(gate(i)) > 25)) { wait = null; return; }
    if (why) { about(i, why); wait = null; return; }
    const n = nextCabin(i, wait.dir, ticket); if (!n) { wait = null; return; }
    if (n.wait > 0) { if (!wait.told) { wait.told = true; K.say(n.wait > 90 ? '🚡 다음 캐빈이 {m}분 뒤에 들어옵니다' : '🚡 다음 캐빈이 {s}초 뒤에 들어옵니다', { m: Math.round(n.wait / 60), s: Math.ceil(n.wait) }); } return; }
    const w = wait; wait = null; board(n.i, w.i, w.dir);
  }

  // ---- in the cabin
  function board(i, start, dir) {
    const st = G().st, me_ = { i, start, goal: dir > 0 ? O.at.length - 1 : 0, phase: -1, went: false, nod: 0, last: -99, tower: null, told: false }, floor = O.hang, body = () => G().getPerson?.();
    seat ||= createSeat(G, eye); const long = () => c.long || 1;
    const r = startRide(S, {
      sit: line.kind === 'jig' ? 0 : .45, doing: 'hands_lap', free: Infinity,
      place(dt, o) {
        C.at(T, i, c); O.place(c, p);
        if (c.ride) { if (!me_.went) { me_.went = true; sound('gear', .5); K.say(keyHint()); } if (c.phase !== me_.phase) { me_.phase = c.phase; me_.tower = null; me_.last = -99; } }
        else if (me_.went && c.at === me_.goal && c.t > 3) { me_.done = true; return false; }
        const y = p.y - floor, a = c.ride ? sway(c.t, [1.5, me_.last], long()) : 0, side = line.kind === 'jig' ? .7 : 0; me_.nod = a; if (c.ride) passing(me_);
        o.x = p.x + cos(p.yaw) * side; o.z = p.z - sin(p.yaw) * side; o.y = y; o.yaw = p.yaw;
        const back = line.kind === 'jig' ? 1.2 : -.35; eye.x = o.x + sin(p.yaw) * (back + floor * a); eye.z = o.z + cos(p.yaw) * (back + floor * a); eye.y = y + (line.kind === 'jig' ? 1.6 : 1.22);
        const who = body(); if (who) who.visible = false; return true;
      },
      leave() {
        const who = body(); if (who) who.visible = st.mode !== 'drive'; seat.off(); if (me !== me_) return; me = null;
        if (!me_.went) { tickets.giveBack(me_.ticket); return; } if (me_.done) arrive(me_.goal);
      },
    });
    if (!r) return; me = me_; me_.ticket = tickets.use(); if (!peaks.length) import('../mountains/peaks.js').then(m => { peaks = m.PEAKS; }).catch(() => {}); sound('iron', .3); C.at(T, i, c); O.place(c, p); seat.on(O.legs[min(start, O.legs.length - 1)].yaw + (dir > 0 ? 0 : Math.PI));
    const rideNow = body(); if (rideNow) rideNow.visible = false;
  }
  /** eyes to a summit or a landmark: up to its top when that is higher than the cabin */
  function turnTo(v) { const dx = v.x - eye.x, dz = v.z - eye.z, y = (v.high || 0) > 0 ? v.high : G().heightAt(v.x, v.z) + 8; seat.look(Math.atan2(dx, dz), max(-.5, min(.9, Math.atan2(eye.y - y, hypot(dx, dz))))); if (S.once('view', 5)) sound('chae', .15); }
  const keyHint = () => (S.touch ? '🚡 출발합니다. 스틱을 앞으로 밀고 있으면 빨리 갑니다' : '🚡 출발합니다. W를 누르고 있으면 빨리 갑니다');
  /** wheels under the rope at a tower, and what there is to see half way */
  function passing(m) {
    const l = O.legs[c.leg]; for (const q of l.sup) if (q[0] > 0 && q[0] < l.length && abs(q[0] - p.s) < 2.5 && m.tower !== q) { m.tower = q; m.last = c.t; sound('iron', .35); sound('gear', .25, .15); }
    if (!m.told && (c.dir > 0 ? c.k : 1 - c.k) > .4) { m.told = true; K.say('🪟 ' + K.L(line.note)); }
  }
  function arrive(i) {
    const g = gate(i), st = G().st; st.pos.set(g.x, S.ground(g.x, g.z), g.z); st.onGround = true; const left = tickets.now?.left || 0;
    K.say(left ? '🚡 {to}에 내렸습니다. 표가 {n}장 남았습니다' : '🚡 {to}에 내렸습니다', { to: K.L(O.at[i].end.name), n: left }); if (S.once('ride', 40)) sound('chae', .2);
  }
  // The near-detail tiles of the original station can be far outside
  // the streaming radius on a second visit to the other end of this line.
  const needsRefresh = () => !S.on && distance(from) > NEAR && distance(O.at[station()]) <= NEAR;
  return S.expose({ O, tickets, gate, board, needsRefresh, line: line_, cycle: () => C, get T() { return T; }, set T(v) { T = v; }, get me() { return me; }, get held() { return held; }, get waiting() { return wait; }, now: c, seat: () => seat });
}
