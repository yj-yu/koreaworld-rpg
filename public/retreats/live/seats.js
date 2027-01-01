// Sitting down at a retreat with the E key: feet in the warm water, on an empty deck in the wood, on the stump by a fire. Rest and mood go through the needs of
// public/life (the acts footbath, campfire and reststop of public/data/life.json); walking gets up again. No panel.
import { visitor } from '../../lib/visitor.js';
import { startRide } from '../../visit/east/ride.js';
import { BASIN, SEATS } from '../spring/bath.js';
import { STUMP } from '../camp/pitch.js';
import { bathWater } from '../guests.js';

const LONG = 12; // seconds on a seat until it has done its good
const act = fx => dispatchEvent(new CustomEvent('koop:act', { detail: { fx } }));

/** The places to sit of a piece: [{ x, y, z, yaw, sit, from: [x, z] where one stands to sit down }], or none in this state */
export function seatsOf(p) {
  if (!p.spot) return [];
  const { y, yaw, point } = p.spot;
  const seat = (u, v, turn, foot, sit, back) => {
    const [x, z] = point(u, v);
    return { x, z, y: y + foot, yaw: yaw + turn, sit, from: point(u, v + back) };
  };
  if (p.role === 'bath' && p.state.startsWith('open')) return SEATS.map(s => seat(s.u, s.v, s.turn, .06, BASIN.rim - .01, Math.sign(s.v) * .8));
  if (p.role === 'deck' && !p.state) return [seat(0, 1.65, 0, -.38, .38, .7)]; // on its front edge, the feet over the ground
  if (p.role === 'pitch' && p.place.fire && p.state.startsWith('fire')) return [seat(STUMP.u, STUMP.v, -Math.PI * .7, 0, STUMP.high, .8)];
  return [];
}

const WORDS = {
  bath: ['♨️', '발 담그기', '{c}도 온천물에 발을 담갔어요. 걸으면 일어나요.', 'footbath'],
  deck: ['🌲', '야영데크에 앉기', '나무 사이에 앉아 쉬어요. 걸으면 일어나요.', 'reststop'],
  pitch: ['🔥', '모닥불 쬐기', '모닥불 곁에 앉았어요. 걸으면 일어나요.', 'campfire'],
};

export function createSeats(K) {
  const S = { G: K.G, ride: null };
  let held;
  function sit(p, s) {
    const player = K.G().st;
    const current = visitor(K);
    const [, , words, fx] = WORDS[p.role];
    let t = 0;
    const ride = startRide(S, {
      sit: s.sit,
      doing: 'hands_lap',
      place(dt, o) {
        if (!current()) return false;
        o.x = s.x; o.y = s.y; o.z = s.z; o.yaw = s.yaw;
        const before = t;
        t += dt;
        if (before < LONG && t >= LONG) act(fx);
      },
      leave() {
        held = null;
        // A scene close can stop the ride before its next movement check.
        if (!current() || Math.hypot(player.pos.x - s.x, player.pos.z - s.z) > 3) return;
        const [x, z] = s.from;
        player.pos.set(x, K.ground(x, z), z);
      },
    });
    if (ride) {
      held = { piece: p, seat: s, current };
      K.say(words, { c: bathWater(p.place) });
    }
  }
  return {
    get sitting() { return !!S.ride; },
    occupied: seat => !!held && Math.hypot(held.seat.x - seat.x, held.seat.z - seat.z) < .5,
    refresh(pieces) {
      if (!held) return;
      const { piece, seat, current } = held;
      if (!current() || !pieces.includes(piece) ||
          !seatsOf(piece).some(s => s.x === seat.x && s.z === seat.z && s.y === seat.y)) S.ride.stop();
    },
    near(pieces, x, z, taken, out, offer) {
      if (S.ride || !K.onFoot()) return;
      let best = null;
      for (const p of pieces) {
        if (!WORDS[p.role] || Math.hypot(p.x - x, p.z - z) > 9) continue;
        for (const s of seatsOf(p)) {
          const d = Math.hypot(s.x - x, s.z - z);
          if (d < 2.4 && (!best || d < best.d) && !taken(s)) best = { p, s, d };
        }
      }
      if (!best) return;
      const { p, s, d } = best;
      const [icon, label] = WORDS[p.role];
      out.push({ kind: 'visit', x: s.x, z: s.z, d, r: 2.4, low: -2, icon, label: K.L(label), run: offer(p, s.x, s.z, 2.4, () => { if (!taken(s)) sit(p, s); }) });
      return p;
    },
    stop() { S.ride?.stop(); },
  };
}
