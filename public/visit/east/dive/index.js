// A drop zone: sign up at the board, board the aircraft, ride it up in circles over the field, fall out of the door with the instructor,
// and fly the parachute down to the cross on the grass. All of it in the world, over the real ground.
//   Wakes within reach of the field and builds one mesh (board, windsock, cross, aircraft, parachute, instructor). Nothing here runs or
//   is fetched anywhere else in the country. What is real and what is estimated: plan.js.
import * as R from './plan.js';
import { flightTicket, addFlightTicket, useFlightTicket } from '../para/plan.js';
import { fitFall } from './pose.js';
import { plane, prop, canopy, mate, fall, WHEELS, FLOOR } from './build.js';
import { board, sock, cross } from '../para/build.js';
import { createSite } from '../site.js';
import { visitor, samePlayer, playerId } from '../../../lib/visitor.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';

const BOARD = 0, SOCK = 1, CROSS = 2, PLANE = 3, CHUTE = 4, MATE = 5, PROP = 6, FALL = 7, COUNT = 8, SEAT = 1.15;
const { sin, cos, PI, hypot, atan2, min, round } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'], STOP = ['KeyS', 'ArrowDown'];

export async function create(K) {
  const { G } = K, at = K.xz(...R.SITE.at), name = R.SITE.name, high = (x, z) => G().heightAt(x, z), down = k => k.some(c => G().keys?.has(c)), spot = {};
  const radius = 2.6, reach = 9, info = '강하장 안내 보기', ticket = '텐덤 강하 신청: {alt}m ({won}원)', boardLabel = '비행기 타기';
  const prices = R.JUMPS.map(j => ({ alt: j.alt.toLocaleString('en-US'), won: j.won.toLocaleString('en-US') }));
  let y0 = 0, jump = null, gauge = null, tick = 0, shown = 0, parked = null, spin = 0;
  const S = createSite(K, {
    choice: '강하 높이 선택',
    at, r: 70, seen: 6000,
    *build(S, T) {
      y0 = S.ground(...at); const put = (k, dx, dz, r) => { const p = S.clear(at[0] + dx, at[1] + dz, r, 50); spot[k] = { x: p[0], z: p[1], y: S.ground(...p) - y0 }; }; put('board', -14, -10, 1.4); put('sock', 16, -6, .6); put('plane', -30, 8, 8); yield;
      board(T, BOARD); sock(T, SOCK); cross(T, CROSS); yield; plane(T, PLANE); prop(T, PROP); yield; canopy(T, CHUTE); mate(T, MATE); fall(T, FALL); yield;
      S.mesh(COUNT, at[0], y0, at[1], { reach: 6500 }); const Rg = S.R;
      Rg.put(BOARD, spot.board.x - at[0], spot.board.y, spot.board.z - at[1], 0); Rg.put(SOCK, spot.sock.x - at[0], spot.sock.y, spot.sock.z - at[1], .6); Rg.put(CROSS, 0, .02, 0, 0); park(); Rg.hide(CHUTE, 2); Rg.hide(FALL);
    },
    step(S, dt) { if ((tick -= dt) <= 0) { tick = 2; if (!jump) park(); } if (jump) show(dt); },
    offers(S, offer) {
      if (!ready()) return;
      const next = paid() && (ok() || near(spot.plane, reach)), p = next ? spot.plane : spot.board;
      choices((...args) => offer(p.x, p.z, next ? reach : radius, ...args));
    },
    leave() { jump = null; gauge?.remove(); gauge = null; },
  });
  const ready = () => S.on && !jump && spot.board && K.onFoot();
  const near = (p, r, direct) => ready() && (direct ? direct() : hypot(S.P.x - p.x, S.P.z - p.z) < r);
  const rider = () => playerId(G()) ?? 'me';
  const paid = () => flightTicket(K.kept.paid, S.day.n, rider());
  const ok = () => {
    const m = G().weather?.mode;
    return R.jumping(K.hour(), m === 'rain' || m === 'snow', m === 'storm');
  };
  S.guide?.(() => {
    if (!ready()) return null;
    const plane = paid(), p = plane ? spot.plane : spot.board;
    return { x: p.x, z: p.z, r: plane ? reach : radius, label: !ok() ? K.L(info) : plane ? K.L(boardLabel) : K.L(ticket, prices[0]) };
  });
  /** the aircraft waits beside the field, wheels on the grass */
  function park() { const p = spot.plane; if (!p || !S.R) return; p.y = high(p.x, p.z) - y0; S.R.put(PLANE, p.x - at[0], p.y + WHEELS, p.z - at[1], 0); S.R.put(PROP, p.x - at[0], p.y + WHEELS, p.z - at[1], 0, 0, .4); parked = p; }
  S.direct?.(offer => {
    const trip = G().st.activityTrip, current = visitor(K);
    choices(offer, () => trip === G().st.activityTrip && current() && S.quick());
  });
  function choices(offer, direct) {
    if (!ok()) offer('🪂', info, () => about(direct));
    else if (paid()) offer('🛩️', boardLabel, () => boardPlane(direct));
    else R.JUMPS.forEach((j, i) => offer('🎫', ticket, () => pay(j, direct), prices[i]));
  }
  function about(direct) {
    if (!near(spot.board, radius, direct) && !(paid() && near(spot.plane, reach))) return;
    K.say(ok() ? '🪂 {name}: 교관과 함께 뛰는 텐덤 강하. 2,300m 또는 3,300m에서 뛰어 약 1km에서 낙하산을 폅니다. 9시~18시, 비나 강풍에는 쉽니다' : '🪂 {name}: 지금은 강하하지 않습니다. 9시~18시, 비나 강풍이 없을 때 뜁니다', { name }); }
  function pay(j, direct) {
    if (!near(spot.board, radius, direct) || paid() || !R.JUMPS.includes(j)) return;
    if (!ok()) return about(direct);
    const owns = samePlayer(K);
    return S.buy(spot.board, radius, j.won, () => near(spot.board, radius, direct) && ok() && !paid(), () => {
      if (!owns()) return;
      K.kept.paid = addFlightTicket(K.kept.paid, { n: S.day.n, rider: rider(), alt: j.alt });
      // If this trip ended just after payment, leave the ticket usable at the regular departure point.
      if (direct && direct() && ok()) { boardPlane(direct); if (jump) return; }
      K.save(); sound('chae', .3); K.say('🪂 신청했습니다. 교관이 장비를 채워 줍니다. 옆에 서 있는 비행기에 타세요');
    }, !!direct);
  }

  const jumped = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 80; };
  function boardPlane(direct) {
    if (!near(spot.plane, reach, direct)) return;
    const k = K.kept, ticket = paid(); if (!ticket) return K.say('🎫 먼저 안내판에서 텐덤 강하를 신청하세요'); if (!ok()) return about(direct);
    if (!Number.isFinite(high(spot.plane.x, spot.plane.z))) return;
    const current = visitor(K), st = G().st, p = spot.plane, j = R.createJump(p.x, p.z, (x, z) => high(x, z) + SEAT, ticket.alt); let was = 'climb';
    const suit = { id: 'tandem', from: j, dress(p) {
      delete p.trim; p.acc = {};
      return { gear: { outfit: { wear: ['cargo #192436', 'windbreaker #ff5836'], shoes: 'runners #142036' }, over: ['helmet-ski #192945'], gloves: '#182235' } };
    } };
    const gear = { is: 'plane', lean: 0 }, r = startRide(S, {
      sit: .4, doing: 'hands_lap', gear, free: Infinity,
      place(dt, o) {
        if (jump !== j || jumped(o)) return false;
        j.step(dt, (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : down(STOP) ? -1 : 0, down(GO));
        // Leave the aircraft seat before pitching forward. Sit in the harness again under the canopy.
        if (j.phase !== was) {
          was = j.phase;
          if (was === 'fall') {
            r.act.sit = 0; r.act.do = 'fly'; r.act.fresh = true;
            r.act.arg = { poseRide: fitFall(arg => S.ride === r && r.act.arg === arg) };
            sound('slosh', .5); K.say(S.touch ? '🪂 뛰었습니다! 스틱으로 방향을 틀고, 앞으로 밀면 앞으로 나아갑니다. 낙하산은 약 1km에서 교관이 폅니다' : '🪂 뛰었습니다! A와 D로 방향을 틀고, W로 앞으로 나아갑니다. 낙하산은 약 1km에서 교관이 폅니다');
          } else if (was === 'canopy') {
            r.act.sit = .4; r.act.do = 'parachute'; r.act.fresh = true; r.act.arg = null;
            sound('chae', .4); K.say(S.touch ? '🪂 낙하산이 펴졌습니다. 흰 십자 표지로 가서, 땅에 닿기 직전에 스틱을 뒤로 당기세요' : '🪂 낙하산이 펴졌습니다. 흰 십자 표지로 가서, 땅에 닿기 직전에 S를 길게 누르세요');
          }
        }
        if (j.phase === 'fall') r.act.arg.scale = G().getPerson?.()?.getObjectByName?.('seoul-quaternius-avatar')?.scale?.y || 1;
        if (j.phase === 'canopy' && j.agl < 40 && G().streamer?.collider?.hits?.(w3(j.x, j.y, j.z), .6)) { j.phase = 'landed'; j.rough = true; }
        o.x = j.x; o.y = j.y - SEAT; o.z = j.z; o.yaw = j.yaw; gear.is = j.phase === 'climb' ? 'plane' : j.phase === 'fall' ? 'fall' : 'chute'; gear.lean = j.bank;
        if (performance.now() - (st.lastMouse || 0) > 1500) { const d = j.yaw + PI - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 1.6); }
        return j.phase !== 'landed';
      },
      leave() { if (st.costume === suit) st.costume = null; if (jump === j) { jump = null; S.R?.hide(CHUTE, 2); S.R?.hide(FALL); park(); gauge?.remove(); gauge = null; told(j); } },
    });
    if (!r) return;
    if (!current() || paid() !== ticket) { r.stop(); return; }
    r.act.off = true; st.costume ||= suit; jump = j; k.paid = useFlightTicket(k.paid, ticket); K.save();
    gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:max(54px,env(safe-area-inset-top));transform:translateX(-50%);z-index:20;padding:4px 12px;border-radius:999px;background:#10131cb8;color:#fff;font:600 13px Pretendard Variable,sans-serif;pointer-events:none;white-space:nowrap'; document.body.append(gauge);
    K.say(S.touch ? '🛩️ 이륙합니다. 강하 고도까지 올라갑니다. 스틱을 앞으로 밀고 있으면 시간이 빨리 갑니다' : '🛩️ 이륙합니다. 강하 고도까지 올라갑니다. W를 누르고 있으면 시간이 빨리 갑니다');
  }
  /** the aircraft carries the pair up; after the exit it flies on and the parachute and the instructor follow the passenger */
  function show(dt) {
    const j = jump, Rg = S.R, x = j.x - at[0], y = j.y - y0, z = j.z - at[1];
    if (j.phase === 'climb') { const h = y - SEAT + FLOOR; spin = (spin + dt * 31) % (2 * PI); Rg.put(PLANE, x, h, z, j.yaw, -j.pitch, j.bank); Rg.put(PROP, x, h, z, j.yaw, -j.pitch, j.bank + spin); Rg.hide(CHUTE, 2); }
    else {
      if (parked) { parked = null; Rg.hide(PLANE); Rg.hide(PROP); }
      if (j.phase === 'fall') { Rg.hide(CHUTE, 2); Rg.put(FALL, x, y - SEAT + .08, z, j.yaw, 0, 0); } else { Rg.hide(FALL); Rg.put(CHUTE, x, y + .25, z, j.yaw, .05, -j.bank * .8); Rg.put(MATE, x, y - .5, z, j.yaw, 0, -j.bank * .5); }
    }
    if ((shown -= dt) <= 0 && gauge) { shown = .4; gauge.textContent = K.L('고도 {h}m  시속 {v}km', { h: round(j.agl).toLocaleString('en-US'), v: round(hypot(j.speed, j.vs) * 3.6) }); }
  }
  function told(j) {
    if (j.phase !== 'landed') return; const near = hypot(j.x - at[0], j.z - at[1]) < 45, k = K.kept; k.jumps = (k.jumps || 0) + 1; K.save(); sound(j.rough ? 'slosh' : 'chae', .4);
    const slots = { s: round(j.fallT), far: round(j.fell).toLocaleString('en-US') };
    if (j.rough) return K.say('💥 거칠게 내려 굴렀습니다. 다친 데는 없습니다. {s}초 동안 {far}m를 자유낙하했습니다', slots);
    if (!near) K.fun?.();
    const first = near && S.once('spot', 80);
    K.say(near ? (first ? '🪂 십자 표지에 정확히 내렸습니다! {s}초 동안 {far}m를 자유낙하했습니다' : '🪂 강하장에 내렸습니다. {s}초 동안 {far}m를 자유낙하했습니다') : '🪂 무사히 내렸습니다. {s}초 동안 {far}m를 자유낙하했습니다. 강하장은 흰 십자 표지가 있는 곳입니다', slots);
  }
  const v3 = { x: 0, y: 0, z: 0 }, w3 = (x, y, z) => { v3.x = x; v3.y = y; v3.z = z; return v3; };
  return S.expose({ spot, get jump() { return jump; }, boardPlane, pay });
}
