// A rail bike of data/cableways/rail-bikes.json: four seats on a cart, pedalled along the old line that the map still has. The rails are those the
// game draws anyway; here come the carts, the booth at the start and the inside of the tunnels round the player.
//   Simplified: one may start at any time of the open hours, the timetable is only told.
import { createSite } from '../../visit/east/site.js';
import { visitor } from '../../lib/visitor.js';
import { startRide } from '../../visit/east/ride.js';
import { sound } from '../../visit/east/sound.js';
import { stopped, span, clockText } from '../hours.js';
import { createSeat } from '../seat.js';
import { createCourse } from './course.js';
import { roll } from './pedal.js';
import { sitter, LOOKS } from '../people.js';
import { cart, cranks, bore, booth, SEATS, SIT, RING } from './cart.js';

const CARTS = 5, CART = 0, CRANK = CARTS, BORE = CARTS + 2, BOOTH = BORE + 1, COUNT = BOOTH + 2; // carts: the player's, two that stand at the start, two on the way
const { sin, cos, hypot, min, max, atan2, PI } = Math, GAP = 14, PACE = 4.2, SPARE = [7, 11.5], seated = (T, b, k, who) => sitter(T, b, SEATS[k][0], SIT, SEATS[k][1], 1, LOOKS[who % 4]);

let book = null;
const lines = () => (book ||= fetch(new URL('data/cableways/rail-bikes.json', document.baseURI)).then(r => { if (!r.ok) throw new Error('rail bikes ' + r.status); return r.json(); }).catch(e => { book = null; throw e; }));
export const open = id => ({ create: async K => create(K, (await lines()).lines.find(l => l.id === id)) });

export function create(K, line) {
  const { G } = K, W = createCourse(line), END = min(W.length - 6, line.ride || Infinity), START = 16, round = line.back === 'round', ground = (x, z) => G().heightAt(x, z), P0 = G().st.pos;
  const a = W.at(START, {}), z = W.at(END, {}), home = hypot(P0.x - z.x, P0.z - z.z) < hypot(P0.x - a.x, P0.z - a.z) ? z : a, at = [home.x, home.z], q = {}, eye = { x: 0, y: 0, z: 0 }, won = line.fare.toLocaleString('en-US');
  let base = null, me = null, seat = null, angle = 0, clack = 0, spots = [], others = [{ s: END * .3, v: 0 }, { s: END * .7, v: 0 }];
  // The action key hires, dismounts and hires again in the same spot.
  // Let the rider settle on each side of the step before switching actions.
  let until = 0, current;
  const canLeave = () => me && !S.settling && me.v < .4;
  const S = createSite(K, {
    choice: '레일바이크 선택',
    at, r: 60, seen: W.length + 1500,
    *build(S, T) {
      W.lay(ground); base = [at[0], ground(...at), at[1]]; yield;
      for (let i = 0; i < CARTS; i++) { cart(T, CART + i, K.THREE, [0xd8452f, 0x2f7fc4, 0xf0b52a, 0x3a9a62, 0xd8452f][i]); if (i > 2) for (let k = 0; k < 4; k++) seated(T, CART + i, k, i + k); else if (!i) for (let k = 1; k < 4; k++) seated(T, CART, k, k); yield; }
      cranks(T, CRANK); cranks(T, CRANK + 1); T.lit = 0; bore(T, BORE, K.THREE); yield; booth(T, BOOTH, 0x2f7fc4); booth(T, BOOTH + 1, 0x2f7fc4); yield;
      S.mesh(COUNT, ...base, { reach: W.length + 200 }); S.R.mesh.castShadow = false; S.R.hide(0, COUNT); spots = [];
    },
    step(S, dt) {
      // Stop selling at closing, but let the carts ahead finish the run.
      // The rider brakes for those same carts even inside a tunnel.
      const why = me ? '' : closed(), p = S.P;
      if (S.slow) { const i = W.index(me ? me.s : nearest(p)); W.lay(ground, i - 45, i + 45); stand(p); }
      drive(dt, why); if (me) mine(); else S.R.hide(CART, 1), S.R.hide(CRANK, 3);
    },
    offers(S, offer) {
      const p = S.P;
      if (me) { if (canLeave()) offer(p.x, p.z, 3, '🚲', '레일바이크에서 내리기', () => { if (canLeave()) S.ride?.stop(); }); return; }
      const first = spots[0], last = spots[1];
      if (first) choices((...args) => offer(first.x, first.z, 5, ...args), false);
      if (last && !round) offer(last.x, last.z, 5, line.back === 'train' ? '🚂' : '🚌', homeward(), back, { to: K.L(line.ends[0]) });
    },
    leave() { me = null; seat?.off(); },
  });
  const closed = () => stopped(line, S.day, G().weather?.mode, G().weather?.flash);
  const homeward = () => line.back === 'train' ? '풍경열차로 {to}에 돌아가기' : '셔틀버스로 {to}에 돌아가기';
  const distance = g => g ? hypot(S.P.x - g.x, S.P.z - g.z) : Infinity;
  S.guide(() => {
    if (S.settling) return null;
    const [first, last] = spots;
    if (!round && distance(last) < distance(first)) return { x: last.x, z: last.z, r: 5, label: K.L(homeward(), { to: K.L(line.ends[0]) }) };
    if (!first) return null;
    return { x: first.x, z: first.z, r: 5, label: closed() ? K.L('{name} 안내 보기', { name: K.L(line.name) }) : K.L('레일바이크 선택') };
  });
  S.direct(offer => {
    // The return shuttle is at the far end. Never sell a ride from there.
    if (!me && spots[0] && distance(a) < 150) choices(offer, true);
  });
  function choices(offer, trip) {
    if (S.settling) return;
    const why = closed();
    if (!why) offer('🎫', '4인승 레일바이크 타기 ({won}원)', start, { won });
    if (!trip || why) offer('🚲', '{name} 안내 보기', () => about(closed()), { name: K.L(line.name) });
  }
  const key = (...k) => k.some(c => G().keys?.has(c)), put = (b, o, dy = 0, dz = 0, rx = 0) => S.R.put(b, o.x + sin(o.yaw) * dz - base[0], o.y + dy - base[1], o.z + cos(o.yaw) * dz - base[2], o.yaw, rx - (o.pitch || 0), 0);
  function nearest(p) { let best = 1e12, s = 0; for (let i = 0; i < W.n; i += 3) { const d = (W.X[i] - p.x) ** 2 + (W.Z[i] - p.z) ** 2; if (d < best) { best = d; s = W.A[i]; } } return s; }
  /** twice a second: the booths, found once the walls round them are loaded, and the carts that wait at the start */
  function stand(p) {
    [START, END].forEach((s, e) => {
      W.at(s, q); if (hypot(q.x - p.x, q.z - p.z) > 220) return S.R.hide(BOOTH + e);
      if (!spots[e]) { const side = 9, [x, z] = S.clear(q.x + cos(q.yaw) * side, q.z - sin(q.yaw) * side, 2.4, 60), yaw = atan2(q.x - x, q.z - z), [gx, gz] = [x + sin(yaw) * 2.4, z + cos(yaw) * 2.4]; spots[e] = { x: gx, z: gz, bx: x, bz: z, yaw }; S.block(x, z, 1.4, 1.1, yaw, S.ground(x, z) + 2.4); }
      const g = spots[e]; S.R.put(BOOTH + e, g.bx - base[0], S.ground(g.bx, g.bz) - base[1], g.bz - base[2], g.yaw);
    });
    SPARE.forEach((d, i) => { W.at(START - d, q); put(CART + 1 + i, q); });
  }
  /** the other carts keep their distance to each other and to the player */
  function drive(dt, why) {
    if (!why) for (const o of others) {
      let v = PACE; if (me && me.dir > 0 && o.s < me.s && me.s - o.s < GAP + 6) v = min(v, me.v * .95); o.v += (v - o.v) * min(1, dt); o.s += o.v * dt;
      if (o.s > END) { o.s = START; if (me && me.s < START + GAP * 2) o.s = END * .5; }
    }
    others.forEach((o, i) => { W.at(o.s, q); if (why || q.dark && !me?.dark || me?.dir < 0 || hypot(q.x - S.P.x, q.z - S.P.z) > 900) return S.R.hide(CART + 3 + i); put(CART + 3 + i, q); });
  }
  function mine() {
    W.at(me.s, q); q.yaw += me.dir > 0 ? 0 : PI; put(CART, q); put(CRANK, q, .45, SEATS[0][1] + .42, angle); put(CRANK + 1, q, .45, SEATS[2][1] + .42, angle + 1.2);
    if (q.dark) { const t = me.s % RING * me.dir; put(BORE, q, 0, -t); } else S.R.hide(BORE);
  }

  // ---- the ride
  const next = () => { const row = line.times.find(([f, t]) => (f <= t ? S.day.m >= f && S.day.m <= t : S.day.m >= f || S.day.m <= t)); return row?.[2].find(h => h > S.day.h); };
  function about(why) {
    const s = span(line, S.day) || [0, 0], h = next(), o = { name: K.L(line.name), a: clockText(s[0]), b: clockText(s[1]), from: K.L(line.ends[0]), to: K.L(line.ends[1]), km: (END / 1000 * (round ? 2 : 1)).toFixed(1), t: h ? clockText(h) : '' };
    K.say(why === 'rest' ? '🚲 {name}: 오늘은 쉬는 날입니다' : why === 'wind' || why === 'bolt' ? '💨 {name}: 날씨 때문에 잠시 멈췄습니다' : why ? '🚲 {name}: 지금은 닫혀 있습니다. {a}부터 {b}까지 엽니다' : h ? '🚲 {name}: {from}에서 {to}까지 {km}km. 시간표의 다음 출발은 {t}입니다' : round ? '🚲 {name}: {from}에서 {to}까지 갔다가 돌아오는 {km}km. {a}부터 {b}까지 엽니다' : '🚲 {name}: {from}에서 {to}까지 {km}km. 오늘 시간표의 출발은 모두 끝났습니다', o);
  }
  function start() {
    return S.board(spots[0], 5, line.fare, () => !me && !S.settling && distance(a) < 150 && !closed(), () => {
      sound('chae', .3); for (const o of others) if (o.s < START + 40) o.s += 80; go();
    });
  }
  function go() {
    const st = G().st, r = { s: START, v: 0, dir: 1, told: 0, dark: false, over: false, far: 0, best: 0 }, body = () => G().getPerson?.(); seat ||= createSeat(G, eye);
    const ride = startRide(S, {
      sit: SIT, doing: 'hands_lap', free: Infinity,
      place(dt, o) {
        W.at(r.s, q); const legs = key('KeyW', 'ArrowUp') ? 1 : 0, hand = key('KeyS', 'ArrowDown', 'Space') ? 1 : 0, ahead = r.dir > 0 ? others.reduce((m, c) => (c.s > r.s ? min(m, c.s) : m), Infinity) : Infinity, close = ahead - r.s < GAP * .6;
        r.v = roll(r.v, dt, close ? 0 : legs, close ? .8 : hand, q.grade * r.dir); const d = r.v * dt; r.s += d * r.dir; r.far += d; r.best = max(r.best, r.v); angle += legs * d * 1.6;
        if (r.dir > 0 && r.s >= END) { if (!round) { r.over = true; return false; } r.dir = -1; r.v = 0; sound('gear', .4); K.say('🔄 {to}입니다. 방향을 돌려 {from}까지 돌아갑니다', { to: K.L(line.ends[1]), from: K.L(line.ends[0]) }); }
        if (r.dir < 0 && r.s <= START) { r.over = true; return false; }
        W.at(r.s, q); const yaw = q.yaw + (r.dir > 0 ? 0 : PI), [sx, sz] = SEATS[0]; o.x = q.x + cos(yaw) * sx + sin(yaw) * sz; o.z = q.z - sin(yaw) * sx + cos(yaw) * sz; o.y = q.y; o.yaw = yaw;
        eye.x = o.x + sin(yaw) * .1; eye.z = o.z + cos(yaw) * .1; eye.y = q.y + SIT + .74;
        if (q.dark !== r.dark) { r.dark = q.dark; if (r.dark) { seat.on(yaw, .02); K.say('🚇 터널로 들어갑니다'); } else seat.off(); } // under the hill the camera cannot stay behind the cart
        if (r.dark) { if ((r.turn = (r.turn || 0) + dt) > 2) { r.turn = 0; if (performance.now() - (st.lastMouse || 0) > 2000) seat.look(yaw, .02); } } else if (performance.now() - (st.lastMouse || 0) > 1800 && r.v > 1) { const t = yaw + PI - st.camYaw; st.camYaw += atan2(sin(t), cos(t)) * min(1, dt * 1.6); }
        const who = body(); if (who) who.visible = !r.dark;
        if ((clack += d) > 12.5) { clack = 0; sound('iron', .06 + min(.16, r.v * .02)); }
        if (r.told < 1 && r.far > END * .3) { r.told = 1; K.say('🌿 ' + K.L(line.note)); }
        return true;
      },
      leave(o, interrupted) {
        if (seat) seat.off(); const who = body(); if (who) who.visible = st.mode !== 'drive'; if (me !== r) return; me = null;
        until = interrupted ? 0 : S.t + 1;
        const e = r.over ? (round ? 0 : 1) : -1; if (e >= 0) stepOff(e); else { W.at(r.s, q); const [x, z] = S.clear(q.x + cos(q.yaw) * 3.4, q.z - sin(q.yaw) * 3.4, .6, 30); if (hypot(x - st.pos.x, z - st.pos.z) < 60) st.pos.set(x, S.ground(x, z), z); return; }
        K.say(S.once('ride', 60) ? '🚲 오늘 첫 레일바이크! {km}km를 달렸습니다. 가장 빠를 때 시속 {v}km' : '🚲 {km}km를 달렸습니다. 가장 빠를 때 시속 {v}km', { km: (r.far / 1000).toFixed(1), v: Math.round(r.best * 3.6) });
      },
    });
    if (!ride) return; current = visitor(K); until = S.t + 1; me = r; ride.act.arg = null; K.say(S.touch ? '🚲 스틱을 앞으로 밀면 페달을 밟고, 뒤로 당기면 멈춥니다' : '🚲 W로 페달을 밟고 S로 멈춥니다');
  }
  /** beside the track at one of the two stations */
  function stepOff(e) {
    W.at(e ? END : START, q); const g = spots[e], st = G().st, [x, z] = g ? [g.x, g.z] : S.clear(q.x + cos(q.yaw) * 5, q.z - sin(q.yaw) * 5, .8, 60); st.pos.set(x, S.ground(x, z), z); st.onGround = true;
  }
  function back() { sound(line.back === 'train' ? 'iron' : 'gear', .4); stepOff(0); K.say('🚲 {to}에 돌아왔습니다', { to: K.L(line.ends[0]) }); }
  // Re-entering from the opposite terminus while the first station is
  // still loading requires the near tiles of the new arrival.
  const needsRefresh = () => !S.on && distance(home) > 150 && distance(home === a ? z : a) <= 150;
  return S.expose({
    W, START, END, needsRefresh, spots: () => spots, go, back, get me() { return me; }, others: () => others,
    get settling() { return S.t < until && current() && distance(a) < 150; },
  });
}
