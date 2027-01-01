// Lending a hand with the E key: a log for the kiln, a sheet of paper from the vat, a dip in the indigo jar, a turn with the paddle, a blow for the smiths, a few strips of
// bamboo. The player stands or sits at the work for the seconds it takes; walking keys leave it. No panel. The mood goes through the needs of public/life, once a day for
// each place, so that nobody gathers it by pressing the key again and again.
import { gameDay } from '../../lib/game-day.js';
import { startRide } from '../../visit/east/ride.js';
import { DYER, FULL } from '../cloth/dye.js';
import { DECK } from '../bamboo/yard.js';
import { stirringJar } from '../ferment/terrace.js';
import { ANVIL } from '../fire/forge.js';
import { SPEC, middleOf } from '../fire/kiln.js';
import { VAT } from '../paper/vat.js';
import { fireOf, kilnOf } from '../state.js';

const { PI } = Math;
const REACH = 2.3;

function besideKiln(p, moment) {
  const kind = kilnOf(p);
  const { half, long } = SPEC[kind];
  const { chamber } = fireOf(p, moment);
  if (!chamber) return { u: -.75, v: long / 2 + 1, yaw: PI - .5 };
  const v = middleOf(kind, chamber) - .7;
  return { u: half + .75, v, yaw: -PI / 2, floor: p.spot.floor(v) };
}

/**
 * when: state in which it can be done; at: place, as in ../folk/crew.js; doing: gesture of the player; sit: height of the seat;
 * says: [second, text]; the slots of the texts come from tell()
 */
const WORK = {
  kiln: {
    icon: '🔥', label: '장작 넣기', when: s => s.startsWith('fire'), at: besideKiln, doing: 'give', says: [[2.2, '장작을 넣었어요. 불을 땐 지 {h}시간, 봉통은 {c}도예요.']],
    tell: (p, moment) => { const f = fireOf(p, moment); return { h: Math.floor(f.hours), c: Math.round(f.heat / 10) * 10 }; },
  },
  vat: {
    icon: '📜', label: '한지 뜨기', when: s => s === 'work', at: () => ({ u: VAT.u - .75, v: VAT.v + VAT.deep / 2 + .32, yaw: PI, floor: VAT.floor }), doing: 'counter',
    says: [[.8, '발을 앞으로 담가 앞물을 떠요.'], [4.2, '옆으로 흔들어 옆물을 떠요.'], [8, '한지 한 장을 떴어요. 눌러 물기를 뺀 뒤 판에 붙여 말려요.']],
  },
  dyevat: {
    icon: '🫙', label: '쪽물 들이기', when: s => s === 'dye', at: () => ({ u: DYER.u + .9, v: DYER.v + .7, yaw: PI, floor: DYER.floor }), doing: 'stir',
    says: [[.8, '천을 쪽 항아리에 담갔어요.'], [5, '{n}번째 물들였어요. 공기에 닿으면 파랗게 변해요.']],
    tell: (p, moment, kept) => ({ n: (kept.dips || 0) % FULL + 1 }),
    finish: (kept, slots) => { kept.dips = slots.n; },
  },
  terrace: {
    icon: '🌶️', label: '장독 젓기', when: s => s.includes('open'), doing: 'stir', says: [[3.5, '나무 주걱으로 장을 고루 저었어요. 고추장은 열 달쯤 익혀요.']],
    at(p, moment, busy) {
      const jar = stirringJar(p.seed, moment.count, true, busy && moment.hour <= 12);
      return jar && { u: jar.u, v: jar.v + .64, yaw: PI };
    },
  },
  forge: {
    icon: '🔨', label: '메질 거들기', when: s => s === 'fire', at: () => ({ u: ANVIL.u - 1.35, v: ANVIL.v + 1, yaw: PI * .7, floor: .12 }), doing: 'pole',
    says: [[3.6, '달군 놋쇠를 박자에 맞춰 두드렸어요. 식기 전에 얇게 펴야 해요.']],
  },
  weaver: {
    icon: '🎋', label: '대오리 엮기', when: () => true, at: () => ({ u: -.8, v: .72, yaw: 0, floor: .12 }), sit: DECK - .12, doing: 'hands_lap', open: true,
    says: [[4, '대오리를 한 올씩 걸러 엮었어요. 채상 한 벌에는 40일쯤 걸려요.']],
  },
};
WORK.tunnel = WORK.kiln;
export const HANDS = WORK;

/** The place of the player at a piece now, or null: { x, z, y or undefined for the ground, yaw } */
export function spotOf(p, moment, busy) {
  const w = WORK[p.role];
  if (!p.spot || !w?.when(p.state) || w.open && !busy) return null;
  const at = w.at(p, moment, busy);
  if (!at) return null;
  const { u, v, yaw, floor } = at;
  const [x, z] = p.spot.point(u, v);
  return { x, z, y: floor === undefined ? undefined : p.spot.y + floor, yaw: p.spot.yaw + yaw };
}

export function createHands(K) {
  const S = { G: K.G, ride: null };

  function begin(p, s, moment) {
    const w = WORK[p.role];
    if (S.ride || !K.onFoot() || !w.when(p.state)) return;
    const progress = K.kept;
    const kept = progress[p.place.name] || {};
    const slots = w.tell?.(p, moment, kept);
    let t = 0;
    let next = 0;
    let done = false;
    const long = w.says.at(-1)[0];
    const y = s.y ?? K.ground(s.x, s.z);
    startRide(S, {
      sit: w.sit || 0,
      doing: w.doing,
      place(dt, o) {
        o.x = s.x; o.y = y; o.z = s.z; o.yaw = s.yaw;
        t += dt;
        while (next < w.says.length && t >= w.says[next][0]) K.say(w.says[next++][1], slots);
        if (t >= long && !done) {
          done = true;
          if (K.kept !== progress) return false;
          progress[p.place.name] = kept;
          w.finish?.(kept, slots);
          const day = gameDay();
          if (kept.day !== day) {
            kept.day = day;
            dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'read' } }));
          }
          K.save();
        }
        return t < long + 1.2;
      },
    });
  }

  return {
    get busy() { return !!S.ride; },
    /** Offers the nearest work within reach to the E key. busy(place): whether the hall is at work */
    near(pieces, x, z, moment, busy, out) {
      if (S.ride || !K.onFoot()) return;
      let best = null;
      for (const p of pieces) {
        if (!WORK[p.role] || Math.hypot(p.x - x, p.z - z) > p.r + REACH + 2) continue;
        const s = spotOf(p, moment, busy(p.place));
        const d = s && Math.hypot(s.x - x, s.z - z);
        if (s && d < REACH && (!best || d < best.d)) best = { p, s, d };
      }
      if (!best) return;
      const { p, s, d } = best;
      const { icon, label } = WORK[p.role];
      out.push({ kind: 'visit', x: s.x, z: s.z, d, r: REACH, low: -2, icon, label: K.L(label), run: () => begin(p, s, moment) });
    },
    stop() { S.ride?.stop(); },
  };
}
