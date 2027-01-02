// Gwanghalluwon in Namwon, the garden of the story of Chunhyang: the tall swing. E as the board goes through the lowest point makes it climb; the bell on
// the pole rings when the feet reach it. A step in any direction lets the swing run down and brings the rider back to the ground.
import * as R from './rules.js';
import { visitor } from '../../../lib/visitor.js';
import { BOARDS, BOARD_AT, SWING, build } from './build.js';
import { createPlace } from '../kit/place.js';
import { GESTURES } from '../../../people/gestures.js';

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], { sin, cos, abs, exp } = Math;
// both hands on the ropes at the height of the shoulders, knees by arg.dip
GESTURES.swing_ropes ||= { name: 'swing_ropes', seconds: 0, ease: .15, need: null, run: o => { const d = o.arg?.dip || 0; o.hips(0, -.24 * o.leg * d, -.05 * o.scale * d); o.spine(.10 * d); for (const [s] of [['L'], ['R']]) o.hand(s, { off: [.135, .08 + .1 * d, .16], palm: [-.7, 0, .7], fingers: [0, .5, .6], pole: [.9, -.7, -.3], hand: 'shaft', via: 'grip' }); } };

export function create(K) {
  let spot = null, ride = null, idle = 0, rung = 9, clock = 0; const G = K.G, month = () => K.kst().getUTCMonth() + 1, open = () => R.isOpen(month(), K.hour());

  // A seat can outlive the hand action, a change of citizen or a teleport.
  // Only a normal dismount may move the rider back and score the attempt.
  function riding(r = ride) {
    if (!r || r !== ride) return false;
    if (r.st.seat === r.seat && r.st.mode === 'walk' && r.current()) return true;
    if (r.st.seat === r.seat) r.st.seat = null;
    ride = null;
    return false;
  }
  const mount = c => c.acts.only(async () => {
    const current = visitor(K);
    if (riding() || !K.onFoot()) return;
    if (!await c.acts.touch({ x: spot.x + .3, y: spot.y + 1.35, z: spot.z }, { stand: { x: spot.x, z: spot.z - .35 }, facing: 0 })) return;
    if (!current() || !K.onFoot()) return;
    const doing = { do: 'swing_ropes', still: true, off: true, arg: { dip: 0 } }, st = G().st;
    const r = { st, current, swing: R.createSwing(), doing, pushes: 0, was: [st.camYaw, st.camPitch] };
    ride = r;
    r.seat = dt => riding(r) && sit(c, dt);
    Object.defineProperty(r.seat, 'doing', { get: () => doing });
    G().hands?.stop?.(); st.seat = r.seat; st.camYaw = Math.PI / 2 + .5; st.camPitch = .08; K.say('발판이 가장 낮은 곳을 지날 때 구르세요. 앞의 방울까지 올라가 보세요');
  });
  function dismount(c) {
    const { swing, seat, was } = ride, st = G().st, p = c.player(), cm = Math.round(R.lift(swing.best) * 100); ride = null; idle = swing.angle; if (st.seat === seat) st.seat = null;
    p.z = spot.z - .9; p.x = spot.x; p.y = K.ground(p.x, p.z); st.yaw = 0; st.vy = 0; st.onGround = true; [st.camYaw, st.camPitch] = was; const body = G().getPerson?.(); body?.position.copy(p); body?.rotation.set(0, 0, 0); if (cm < 25) return;
    const k = K.kept, record = cm > (k.best || 0); if (record) k.best = cm; c.acts.done('rides', 50, record ? 20 : 5); K.say(record ? '그네에서 내렸어요. 가장 높이 {cm} cm, 새 기록이에요' : '그네에서 내렸어요. 가장 높이 {cm} cm', { cm });
  }
  function push(c) {
    const got = ride?.swing.push(); if (!got) return; ride.pushes++; const [y, z] = spot.foot(ride.swing.angle); c.sounds.creak(spot.x, z, got === 'late' ? .05 : .1, got === 'late' ? 150 : 215); if (got === 'late' && ride.pushes % 4 === 0) K.say('조금 늦었어요. 발판이 가장 낮을 때 구르세요'); return y;
  }
  function sit(c, dt) {
    const g = G(), st = g.st, p = c.player();
    const s = ride.swing; if (MOVE.some(k => g.keys?.has?.(k))) s.slow = true; const got = s.step(Math.min(dt, .1)); ride.doing.arg.dip = s.dip;
    if (got === 'turn') { c.sounds.rush(spot.x, spot.z, { hz: 500, q: .5, seconds: .5, rise: .3, gain: .03 + .09 * abs(s.angle), reach: 12 }); if (s.slow && abs(s.angle) < .3) { dismount(c); return true; } }
    if (got === 'bell') { rung = 0; c.sounds.bell(spot.bell.x, spot.bell.z, .35); if (!ride.rang) { ride.rang = true; c.acts.done('bells', 120, 25); K.say('딸랑! 방울을 찼어요. 단오의 그네뛰기라면 장원감이에요'); } }
    const [y, z] = spot.foot(s.angle); p.set(spot.x, y, z); st.yaw = 0; st.vy = 0; st.onGround = true; g.velVec?.set(0, 0, 0); const body = g.getPerson?.(); if (body) { body.position.copy(p); body.rotation.set(-s.angle, 0, 0); } return true;
  }
  function visitors(c) { const want = open() ? K.hour() < 18 ? 3 : 1 : 0; if (c.people.list.length === want) return; c.people.clear(); for (let i = 0; i < want; i++) { const x = spot.x + 3.1 + i % 2 * .9, z = spot.z - 1.5 + i * 1.3; c.people.add({ id: 'namwon-' + i, x, z, yaw: Math.atan2(spot.x - x, spot.z + 1 - z), age: [27, 29, 62][i], sex: i === 1 ? '남자' : '여자' }); } }

  return createPlace(K, 'gwanghallu', {
    boards: BOARDS, centre: SWING, build(c) { spot = c.spot = build(c); }, slow: visitors,
    step(c, dt) {
      clock += dt; rung += dt; if (!riding()) idle *= exp(-dt * .25);
      const a = ride ? ride.swing.angle : idle * cos(clock * 2 * Math.PI / R.period) + .012 * sin(clock * .7); c.stage.put('ropes', spot.x, spot.top, spot.z, 0, -a); c.stage.put('bell', spot.bell.x, spot.bell.y + .57, spot.bell.z, 0, .5 * exp(-rung * 1.1) * sin(rung * 7), 0);
      if (ride && ride.swing.best > .5) for (const q of c.people.list) if (q.gest === 'none' && sin(clock * 3 + q.x) > .98) c.people.act(q, ride.rang ? 'cheer' : 'clap', 2);
    },
    target() { return riding() ? null : spot; },
    near(c, x, z, out) {
      if (riding()) {
        const r = ride;
        c.acts.offer(out, x, z, 'push', { x, z }, '🎐', '발 구르기', () => riding(r) && push(c));
        return;
      }
      if (!K.onFoot()) return; const [a, b] = SWING, h = R.hours(month());
      if (open()) c.acts.offer(out, x, z, 'mount', { x: a, z: b }, '🎐', '그네 타기', mount(c), { r: 2.2 }); else c.acts.offer(out, x, z, 'shut', { x: a, z: b }, '🎐', '그네', () => K.say('광한루원은 8시부터 {h}시까지 열어요', { h: h[1] }), { r: 2.2 });
      c.acts.offer(out, x, z, 'fee', { x: BOARD_AT[0], z: BOARD_AT[1] }, '📜', '관람 안내 보기', () => { const won = R.fee(K.kst().toISOString().slice(0, 10), K.hour()); K.say(won ? '지금 입장료는 어른 4,000원이에요. 놀이라서 받지 않을게요' : '저녁 6시부터는 무료예요. 2027년부터는 저녁에도 4,000원을 받아요'); }, { r: 1.8 });
    },
    leave() { if (riding()) { G().st.seat = null; const p = G().st.pos; p.y = K.ground(p.x, p.z); } ride = null; },
  });
}
