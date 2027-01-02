// A paragliding launch on a real summit: walk up to the board, pay for a tandem flight, step off the slope and fly the wing over the
// real ground down to the landing field by the river. The air does the rest: wind that meets the slope carries the wing up.
//   Wakes within reach of the launch and builds one mesh (board, two windsocks, the cross of the field, the wing, the pilot). Nothing
//   here runs or is fetched anywhere else in the country. What is real and what is estimated: plan.js.
import * as R from './plan.js';
import { board, sock, cross, wing, pilot } from './build.js';
import { createSite } from '../site.js';
import { visitor, samePlayer, playerId } from '../../../lib/visitor.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';

const BOARD = 0, SOCK = 1, SOCK2 = 2, CROSS = 3, WING = 4, PILOT = 5, COUNT = 6, SEAT = 1.15;
const { sin, cos, PI, hypot, atan2, min, round } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'], STOP = ['KeyS', 'ArrowDown'];

/** the same module at another launch: list.js names it */
export const site = id => ({ create: K => create(K, id) });

export async function create(K, id = R.HOME) {
  const { G } = K, D = R.SITES[id], at = K.xz(...D.launch), field = K.xz(...D.land), wind = R.windOf(at, field), face = R.facing(wind), name = D.name;
  const high = (x, z) => G().heightAt(x, z), down = k => k.some(c => G().keys?.has(c)), spot = {};
  const radius = 2.6, reach = 8, info = '활공장 안내 보기', ticket = '2인승 체험 비행 신청 ({won}원)', launch = '달려서 이륙하기';
  const price = { won: D.price.toLocaleString('en-US') };
  let y0 = 0, flight = null, gauge = null, tick = 0, edge = false;
  const S = createSite(K, {
    at, r: 60, seen: 5200,
    *build(S, T) {
      y0 = S.ground(...at);
      stand(false); yield;
      spot.field = { x: field[0], z: field[1], y: high(...field) - y0 }; spot.sock2 = { x: field[0] + 14, z: field[1] + 6, y: high(field[0] + 14, field[1] + 6) - y0 };
      board(T, BOARD); sock(T, SOCK); sock(T, SOCK2); cross(T, CROSS); yield; wing(T, WING); pilot(T, PILOT); yield;
      S.mesh(COUNT, at[0], y0, at[1], { reach: 5600 });
      const blow = atan2(wind.x, wind.z), Rg = S.R;
      set(); Rg.put(SOCK2, spot.sock2.x - at[0], spot.sock2.y, spot.sock2.z - at[1], blow);
      Rg.put(CROSS, spot.field.x - at[0], spot.field.y, spot.field.z - at[1], blow); Rg.hide(WING, 2);
    },
    step(S, dt) {
      if ((tick -= dt) <= 0) {
        tick = 2;
        if (!flight && S.far < 400) refreshLaunch();
        const f = spot.field;
        if (f) {
          f.y = high(f.x, f.z) - y0; S.R.put(CROSS, f.x - at[0], f.y, f.z - at[1], atan2(wind.x, wind.z));
          const s2 = spot.sock2; s2.y = high(s2.x, s2.z) - y0; S.R.put(SOCK2, s2.x - at[0], s2.y, s2.z - at[1], atan2(wind.x, wind.z));
        }
      }
      if (flight) show(dt);
    },
    offers(S, offer) {
      if (!ready()) return;
      const next = paid() && (ok() || near(spot.go, reach)), p = next ? spot.go : spot.board;
      choices((...args) => offer(p.x, p.z, next ? reach : radius, ...args));
    },
    leave() { flight = null; gauge?.remove(); gauge = null; edge = false; },
  });
  /** where the take off is: the first place in front of the summit, toward the wind, where the ground falls away steeply enough to run off.
      The height of ground far away is coarse, so this is looked for again once the walker is near (sure). */
  function stand(sure) {
    const ux = sin(face), uz = cos(face), d = R.launchEdge(id, r => high(at[0] + ux * r, at[1] + uz * r));
    const bx = at[0] + ux * d, bz = at[1] + uz * d, put = (k, f, side, r) => { const p = sure ? S.clear(bx + ux * f + uz * side, bz + uz * f - ux * side, r, 40) : [bx + ux * f + uz * side, bz + uz * f - ux * side]; spot[k] = { x: p[0], z: p[1], y: S.ground(...p) - y0 }; };
    put('board', -7, -4, 1.4); put('sock', -4, 7, .6); spot.go = { x: bx, z: bz, y: high(bx, bz) - y0 }; edge = sure;
  }
  function set() { const Rg = S.R, blow = atan2(wind.x, wind.z); Rg.put(BOARD, spot.board.x - at[0], spot.board.y, spot.board.z - at[1], face); Rg.put(SOCK, spot.sock.x - at[0], spot.sock.y, spot.sock.z - at[1], blow); }
  function refreshLaunch() {
    if (!edge) stand(true);
    else if (id === 'yangbangsan') {
      // Keep the board in reach when terrain arrives late. Move it only if the new runway runs uphill.
      const { go, board, sock } = spot, y = high(go.x, go.z);
      if (Math.abs(y - y0 - go.y) > .05 && high(go.x + sin(face) * 40, go.z + cos(face) * 40) > y) stand(true);
      else {
        go.y = y - y0;
        board.y = S.ground(board.x, board.z) - y0; sock.y = S.ground(sock.x, sock.z) - y0;
      }
    } else return;
    set();
  }
  const month = () => K.kst().getUTCMonth() + 1;
  const ready = () => S.on && !flight && spot.board && K.onFoot();
  const near = (p, r, direct) => ready() && (direct ? direct() : hypot(S.P.x - p.x, S.P.z - p.z) < r);
  const rider = () => playerId(G()) ?? 'me';
  const paid = () => {
    const ticket = K.kept.paid;
    // A legacy paragliding ticket was just a day number.
    return ticket === S.day.n ? ticket : R.flightTicket(ticket, S.day.n, rider());
  };
  const ok = () => {
    const m = G().weather?.mode;
    return R.flying(K.hour(), S.wet || m === 'rain' || m === 'snow', S.wind || m === 'storm', D, month());
  };
  S.guide?.(() => {
    if (!ready()) return null;
    const runway = paid(), p = runway ? spot.go : spot.board;
    return { x: p.x, z: p.z, r: runway ? reach : radius, label: !ok() ? K.L(info) : runway ? K.L(launch) : K.L(ticket, price) };
  });
  S.direct?.(offer => {
    const trip = G().st.activityTrip, current = visitor(K);
    choices(offer, () => trip === G().st.activityTrip && current() && S.quick());
  });
  function choices(offer, direct) {
    if (!ok()) offer('🪂', info, () => about(direct));
    else if (paid()) offer('🪂', launch, () => takeOff(direct));
    else offer('🎫', ticket, () => pay(direct), price);
  }
  function about(direct) {
    if (!near(spot.board, radius, direct) && !(paid() && near(spot.go, reach))) return;
    K.say(ok() ? '🪂 {name}: 해발 {high}m 정상에서 떠서 아래 착륙장에 내립니다. 비행은 {from}~{to}, 비나 눈, 강풍에는 쉽니다' : '🪂 {name}: 지금은 비행하지 않습니다. {from}~{to}, 비나 눈, 강풍이 없을 때 뜹니다', { name, high: D.high, from: R.hhmm(D.open), to: R.hhmm(D.close(month())) }); }
  function pay(direct) {
    if (!near(spot.board, radius, direct) || paid()) return;
    if (!ok()) return about(direct);
    const owns = samePlayer(K);
    return S.buy(spot.board, radius, D.price, () => near(spot.board, radius, direct) && ok() && !paid(), () => {
      if (!owns()) return;
      K.kept.paid = R.addFlightTicket(K.kept.paid, { n: S.day.n, rider: rider() });
      // If this trip ended just after payment, leave the ticket usable at the regular departure point.
      if (direct && direct() && ok()) { takeOff(direct); if (flight) return; }
      K.save(); sound('chae', .3); K.say('🪂 신청했습니다. 조종사가 장비를 채워 줍니다. 앞쪽 이륙장으로 가서 이륙하세요');
    }, !!direct);
  }

  function takeOff(direct) {
    if (!near(spot.go, reach, direct)) return;
    const ticket = paid();
    if (!ticket) return K.say('🎫 먼저 안내판에서 체험 비행을 신청하세요'); if (!ok()) return about(direct);
    if (direct) refreshLaunch();
    const current = visitor(K), st = G().st, { x, z } = direct ? spot.go : st.pos;
    const y = direct ? high(x, z) : st.pos.y;
    if (!Number.isFinite(y)) return;
    const f = R.createFlight(x, y + SEAT, z, face, (x, z) => high(x, z) + SEAT, wind, 6), arg = {};
    const gear = { is: 'wing', lean: 0 }, r = startRide(S, {
      sit: .4, doing: 'hands_lap', arg, gear, free: Infinity,
      place(dt, o) {
        if (flight !== f || !current()) return false;
        const steer = (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0);
        const pedal = down(GO) ? 1 : down(STOP) ? -1 : 0;
        // Flight physics accepts 50 ms at a time. Check the terrain and obstacles
        // on each substep, and bound the work after a long pause.
        for (let remaining = min(dt, .1); remaining > 0 && !f.landed; remaining -= .05) {
          f.step(min(remaining, .05), steer, pedal);
          if (!f.landed && f.t > 2 && f.agl < 40 && G().streamer?.collider?.hits?.(w3(f.x, f.y, f.z), .6)) { f.landed = true; f.rough = true; }
        }
        o.x = f.x; o.y = f.y - SEAT; o.z = f.z; o.yaw = f.yaw; gear.lean = f.bank;
        if (performance.now() - (st.lastMouse || 0) > 1500) { const d = f.yaw + PI - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 1.6); }
        // startRide releases the seat before moving the player on the final step.
        if (f.landed) st.pos.set(o.x, o.y, o.z);
        return !f.landed;
      },
      leave() { if (flight === f) { flight = null; S.R?.hide(WING, 2); gauge?.remove(); gauge = null; told(f); } },
    });
    if (!r) return;
    if (!current() || paid() !== ticket) { r.stop(); return; }
    flight = f; K.kept.paid = R.useFlightTicket(K.kept.paid, ticket) ?? 0; K.save(); sound('slosh', .25);
    gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:max(54px,env(safe-area-inset-top));transform:translateX(-50%);z-index:20;padding:4px 12px;border-radius:999px;background:#10131cb8;color:#fff;font:600 13px Pretendard Variable,sans-serif;pointer-events:none;white-space:nowrap'; document.body.append(gauge);
    K.say(S.touch ? '🪂 떴습니다! 스틱을 좌우로 기울여 돌고, 앞으로 밀면 빨라지고, 뒤로 당기면 느려집니다. 내리기 직전에 뒤로 당기세요' : '🪂 떴습니다! A와 D로 돌고, W로 빨라지고, S로 느려집니다. 땅에 닿기 직전에 S를 길게 누르세요');
  }
  let shown = 0;
  /** the wing and the pilot follow the passenger; the small gauge says height, speed and climb twice a second */
  function show(dt) {
    const f = flight, Rg = S.R, x = f.x - at[0], y = f.y - y0, z = f.z - at[1];
    Rg.put(WING, x, y + .25, z, f.yaw, .06, -f.bank * .8); Rg.put(PILOT, x, y - .45, z, f.yaw, 0, -f.bank * .5);
    if ((shown -= dt) <= 0 && gauge) { shown = .5; const v = f.vs; gauge.textContent = K.L('고도 {h}m  시속 {v}km  {a} {c}m/s', { h: round(f.y), v: round(f.speed * 3.6), a: v >= 0 ? '▲' : '▼', c: Math.abs(v).toFixed(1) }); }
  }
  function told(f) {
    if (!f.landed) return; const [m, s] = R.clock(f.t), near = hypot(f.x - field[0], f.z - field[1]) < R.LAND.near, k = K.kept; k.flights = (k.flights || 0) + 1; k.long = Math.max(k.long || 0, round(f.t)); K.save();
    sound(f.rough ? 'slosh' : 'chae', .4);
    if (f.rough) return K.say('💥 거칠게 내려 굴렀습니다. 다친 데는 없습니다. {m}분 {s}초 동안 {far}m를 날았습니다', { m, s, far: round(f.far) });
    if (!near) K.fun?.();
    const first = near && S.once('spot', 60);
    K.say(near ? (first ? '🪂 착륙장 표지에 정확히 내렸습니다! {m}분 {s}초 동안 {far}m를 날았습니다' : '🪂 착륙장에 내렸습니다. {m}분 {s}초 동안 {far}m를 날았습니다') : '🪂 무사히 내렸습니다. {m}분 {s}초 동안 {far}m를 날았습니다. 착륙장은 강가의 흰 십자 표지입니다', { m, s, far: round(f.far) });
  }
  const v3 = { x: 0, y: 0, z: 0 }, w3 = (x, y, z) => { v3.x = x; v3.y = y; v3.z = z; return v3; };
  return S.expose({ spot, wind, field, get flight() { return flight; }, takeOff, pay });
}
