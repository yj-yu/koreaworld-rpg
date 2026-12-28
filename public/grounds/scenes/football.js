// A football match, or the training of a youth side on one half of the pitch, as parts of the mesh of the ground.
import { hash } from '../../nature/kit.js';
import { MATCH } from '../calendar.js';
import { KEEPERS, KITS, LIMBS, OFFICIAL, athlete, ball as ballShape, cornerFlags } from '../figures.js';
import { PITCH, createMatch, minute, scoreAt, stage } from '../football.js';
import { createBody } from '../gait.js';

const SIDES = 22;
const OFFICIALS = 3;
const { PI, cos, hypot, min, sin } = Math;

/** at: createPlace() of the ground. Bones from `first` on */
export function footballScene(at, seed, day) {
  const match = createMatch(seed * 31 + day);
  const kit = KITS[Math.floor(hash(seed, day, 91) * KITS.length)];
  const bodies = [];
  const b = { u: 0, v: 0, y: 0, held: -1 };
  const p = { u: 0, v: 0 };
  const score = [0, 0];
  let [roll, bu, bv] = [0, 0, 0];

  /** The warm-up: every side in its own half, to and fro across the pitch */
  function warm(side, i, t, out) {
    const lane = (i % 6) / 5 - .5;
    out.u = match.heading(side, 0) * -(14 + 22 * (i % 2) + 9 * (.5 + .5 * sin(t * .24 + (i % 3))));
    out.v = lane * 46;
    return out;
  }
  return {
    match,
    bones: (SIDES + OFFICIALS) * LIMBS + 2,
    * build(T, first) {
      for (let n = 0; n < SIDES + OFFICIALS; n++) {
        const [side, i] = [Math.floor(n / 11), n % 11];
        const wear = n >= SIDES ? OFFICIAL : i ? kit[side] : KEEPERS[side];
        athlete(T, first + n * LIMBS, n * 5 + day, wear, { sleeves: !i });
        bodies.push(createBody(first + n * LIMBS));
        yield;
      }
      const last = first + (SIDES + OFFICIALS) * LIMBS;
      ballShape(T, last, .11, 0xf4f4f0);
      const [l, w] = [PITCH.long / 2, PITCH.wide / 2];
      cornerFlags(T, last + 1, [[l, w], [l, -w], [-l, w], [-l, -w]].map(([u, v]) => at.flat(u, v)));
    },
    /** t: seconds since the kick-off. Returns how much the stands rejoice, 0 to 1 */
    step(rig, first, t, dt) {
      const now = stage(t);
      const last = first + (SIDES + OFFICIALS) * LIMBS;
      const playing = now === 'first' || now === 'second';
      const warming = now === 'before' && t > -2400 && t < -600;
      const lining = now === 'before' && t > -90;
      rig.put(last + 1, 0, 0, 0);
      if (!playing && !warming && !lining) {
        for (const body of bodies) body.hide(rig);
        rig.hide(last);
        return 0;
      }
      const time = lining ? 0 : t;
      if (playing || lining) match.ball(time, b);
      else b.u = b.v = 0;
      const [bx, bz] = at.flat(b.u, b.v);
      let joy = 0;
      bodies.forEach((body, n) => {
        const [side, i] = [Math.floor(n / 11), n % 11];
        if (n >= SIDES) {
          if (warming) { body.hide(rig); return; }
          match.official(n - SIDES, time, p);
        } else if (warming) warm(side, i, t, p);
        else match.player(side, i, time, p);
        const glad = n < SIDES && playing && match.joy(side, t);
        if (glad) joy = 1;
        const [x, z] = at.flat(p.u, p.v);
        body.move(rig, x, 0, z, bx, bz, dt, glad ? { arm: -2.7 } : null);
      });
      if (warming) { rig.hide(last); return 0; }
      // whoever has the ball drives it before him
      if (b.held >= 0) {
        const h = bodies[b.held].heading;
        const ahead = .5 + .18 * sin(t * 9);
        rig.put(last, bx + sin(h) * ahead, b.y, bz + cos(h) * ahead, h, roll);
      } else rig.put(last, bx, b.y, bz, 0, roll);
      roll = (roll + min(40, hypot(b.u - bu, b.v - bv) / .11)) % (2 * PI);
      [bu, bv] = [b.u, b.v];
      return joy;
    },
    /** What the voice says when somebody asks: [text, slots] */
    tell(t) {
      const [a, z] = scoreAt(match.goals, t, score);
      const now = stage(t);
      if (now === 'before') return ['{name}: 경기 시작 전이에요. 선수들이 곧 몸을 풀어요', {}];
      if (now === 'break') return ['{name}: 하프타임, 홈 {a} 대 원정 {b}', { a, b: z }];
      if (now === 'after') return ['{name}: 경기가 끝났어요. 홈 {a} 대 원정 {b}', { a, b: z }];
      return ['{name}: {m}분, 홈 {a} 대 원정 {b}', { m: minute(t), a, b: z }];
    },
    /** News between two moments: 'goal' | 'start' | 'end' | '' */
    news(from, t) {
      if (match.goals.some(g => g.t > from && g.t <= t)) return 'goal';
      for (const s of [0, MATCH.second]) if (s > from && s <= t) return 'start';
      for (const s of [MATCH.half, MATCH.end]) if (s > from && s <= t) return 'end';
      return '';
    },
  };
}

/** Training of n players: a ring that passes a ball round, on the half of the pitch towards -u */
export function trainingScene(at, seed, n) {
  const bodies = [];
  const spot = i => [-26 + 9 * cos(i / n * 2 * PI), 9 * sin(i / n * 2 * PI)];
  return {
    bones: n * LIMBS + 1,
    * build(T, first) {
      for (let i = 0; i < n; i++) {
        athlete(T, first + i * LIMBS, i * 3 + seed, [i % 2 ? 0xe07b2c : 0x9bcf3c, 0x23262d], { sleeves: true });
        bodies.push(createBody(first + i * LIMBS));
        yield;
      }
      ballShape(T, first + n * LIMBS, .11, 0xf4f4f0);
    },
    step(rig, first, t, dt) {
      const k = Math.floor(t / 1.8);
      const q = min(1, (t / 1.8 - k) * 1.6);
      const who = j => Math.floor(hash(seed, j, 92) * n);
      const [a, b] = [spot(who(k)), spot(who(k + 1))];
      const [x, z] = at.flat(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q);
      rig.put(first + n * LIMBS, x, .11, z, 0, t * 9 % (2 * PI));
      bodies.forEach((body, i) => {
        const [u, v] = spot(i);
        const [px, pz] = at.flat(u + .7 * sin(t * .8 + i * 2), v + .7 * cos(t * .7 + i));
        body.move(rig, px, 0, pz, x, z, dt);
      });
      return 0;
    },
    tell: () => ['{name}: 시민 축구 교실이 저녁 훈련을 하고 있어요', {}],
  };
}
