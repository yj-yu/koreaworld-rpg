// Walking the wall of Gochang Eupseong (답성놀이): rules and numbers. Pure. Test: tests/visit-west-gochang.mjs
//   A stone as big as the palm goes on the head. Once round heals the legs, twice brings a long life without illness, three times paradise (jjan.kr
//   article 20081008284939). It weighs on the wall that the frost has loosened, and at the end it is laid down at the gate, ready as a missile in case of war.
//   Best in a leap month of the old calendar, most of all on its 6th, 16th and 26th day (telltrip.com, winter guide of the fortress, read in December 2026).
//   The festival of the fortress falls about the 9th day of the 9th month (go.seoul.co.kr 20251022024002).
//   Open 5 to 22, 3,000 won for grown-ups (same guide). The wall is 1,684 m round; the one of the map, drawn from the air, is about 1,480 m.
//   Estimates: how many people walk on which day, and how much shaking a stone on the head stands.
export const OPEN = [5, 22], FEE = 3000, REAL_M = 1684;
export const isOpen = h => h >= OPEN[0] && h < OPEN[1];
export const BLESSINGS = ['한 바퀴를 돌았어요. 다릿병이 낫는대요', '두 바퀴를 돌았어요. 병 없이 오래 산대요', '세 바퀴를 모두 돌았어요. 극락에 간대요'];
export const REWARD = [60, 80, 160];

/** 'best', 'leap', 'feast' or 'plain'. lunar: { m, d, leap } of lib/kr-holidays.js lunarDate() */
export function kindOf(lunar) { return lunar.leap ? (lunar.d % 10 === 6 ? 'best' : 'leap') : lunar.m === 9 && Math.abs(lunar.d - 9) <= 2 ? 'feast' : 'plain'; }
const PEOPLE = { best: 12, leap: 8, feast: 12, plain: 3 };
/** walkers near the player, and how many of them carry a stone */
export function walkers(kind, h) { const n = h >= 8 && h < 18 ? PEOPLE[kind] : h >= 6 && h < 21 ? Math.ceil(PEOPLE[kind] / 3) : 0; return { n, stones: kind === 'plain' ? Math.min(1, n) : n }; }

// ---- the stone on the head. Walking (1.4 m/s) is steady, running and jumping are not; standing still calms it
export const FALL = 1;
export function createBalance() {
  let shake = 0, t = 0;
  return {
    get shake() { return shake; },
    /** true: it falls. speed m/s, air: both feet off the ground, turn: radians a second */
    step(dt, { speed = 0, air = false, turn = 0 }) {
      t += dt; const up = air ? 1.5 : speed > 3 ? .42 : speed > 1.9 ? .12 : 0; shake = Math.max(0, shake + (up + Math.max(0, Math.abs(turn) - 2.5) * .12 - (up ? 0 : speed > .2 ? .16 : .34)) * dt); return shake >= FALL;
    },
    /** how far the stone leans, radians [forward, sideways] */
    lean() { const a = .05 + .34 * shake; return [a * Math.sin(t * 6.1), a * Math.sin(t * 4.7 + 1)]; },
    calm() { shake = 0; },
  };
}

// ---- how far round. s: metres along the wall, from one side of the north gate to the other
const JUMP = 30, NEAR_END = 14;
export function createLap(length, saved = {}) {
  let way = saved.way || 0, best = saved.best || 0, last = null;
  return {
    get way() { return way; }, get gone() { return best; }, state: () => ({ way, best }),
    /** 'start' at one of the two ends, 'lap' at the other one, 'on' while it goes on, null: neither. A leap along the wall does not count */
    step(s) {
      if (s == null) { last = null; return null; }
      if (way && best < 2 * NEAR_END && (way > 0 ? s > length - NEAR_END : s < NEAR_END)) way = 0;          // over to the other side of the gate: from there, then
      if (!way) { if (s > NEAR_END && s < length - NEAR_END) return null; way = s < length / 2 ? 1 : -1; best = way > 0 ? s : length - s; last = s; return 'start'; }
      const at = way > 0 ? s : length - s; if (last != null && Math.abs(s - last) > JUMP) { last = s; return null; } last = s;
      if (at > best && at - best < JUMP) best = at; if (best < length - NEAR_END) return 'on'; way = 0; best = 0; last = null; return 'lap';
    },
    reset() { way = 0; best = 0; last = null; },
  };
}
