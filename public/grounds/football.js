// A football match as a function of its time: where the ball and the twenty-two are t seconds after the kick-off. Nothing is stored, so whoever walks in sees the match as
//   it stands, and everybody sees the same one.
// Law 1 of the game: the pitch of these grounds is 105 by 68 m, a goal 7.32 m wide and 2.44 m high.
// ESTIMATED: formation, passes and the number of goals (about 2.6 in a match).
import { hash } from '../nature/kit.js';
import { MATCH } from './calendar.js';

const { PI, cos, exp, floor, hypot, max, min, sin } = Math;
export const PITCH = { long: 105, wide: 68 };
const GOAL_LINE = PITCH.long / 2;
const PASS = 2.6; // seconds from one pass to the next
const FLY = 1.1; // of which the ball is on its way
const SPELL = 5; // passes of one side before the other may win the ball
const RUN = 14; // seconds of an attack that ends in a goal
const NET = 9; // the ball lies in the net
const AGAIN = 34; // seconds from a goal to the next kick-off
const clamp = (v, a, b) => max(a, min(b, v));
const smooth = k => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };

/** Places of eleven players of the side that attacks towards +u: [u, v], the keeper first */
const FOUR = [[-49, 0], [-31, -24], [-34, -8], [-34, 8], [-31, 24], [-13, -25], [-17, -8], [-14, 9], [-11, 25], [4, -7], [8, 8]];

/** Goals of the match, in order: { t, side }. Between two goals lies room for a kick-off */
export function goalsOf(seed) {
  const goals = [];
  const n = [0, 1, 1, 2, 2, 2, 3, 3, 4, 5][floor(hash(seed, 1, 31) * 10)];
  for (let i = 0; i < n; i++) {
    const p = hash(seed, i, 32);
    const t = p < .46 ? 60 + p / .46 * (MATCH.half - 120) : MATCH.second + 60 + (p - .46) / .54 * (MATCH.half - 120);
    goals.push({ t: (floor(t / PASS) + 1) * PASS, side: hash(seed, i, 33) < .53 ? 0 : 1 });
  }
  goals.sort((a, b) => a.t - b.t);
  return goals.filter((g, i) => !i || g.t - goals[i - 1].t > AGAIN + RUN + 5);
}
export function scoreAt(goals, t, out = [0, 0]) {
  out[0] = out[1] = 0;
  for (const g of goals) if (g.t <= t) out[g.side]++;
  return out;
}
/** 'before' | 'first' | 'break' | 'second' | 'after' */
export function stage(t) {
  if (t < 0) return 'before';
  if (t < MATCH.half) return 'first';
  if (t < MATCH.second) return 'break';
  return t < MATCH.end ? 'second' : 'after';
}
/** Minute as the board shows it */
export const minute = t => (t < MATCH.half ? min(45, floor(t / 60) + 1) : min(90, 46 + floor((t - MATCH.second) / 60)));

export function createMatch(seed) {
  const goals = goalsOf(seed);
  const focus = { t: NaN, u: 0, v: 0, still: 0 };
  const near = { t: NaN, u: 0, v: 0 }; // the ball without its leaps: what the others run after
  const from = { u: 0, v: 0 };
  const to = { u: 0, v: 0 };
  const noise = (t, k) => { const i = floor(t / RUN); return (hash(seed, i, k) * 2 - 1) * (1 - smooth(t / RUN - i)) + (hash(seed, i + 1, k) * 2 - 1) * smooth(t / RUN - i); };
  /** +1 where a side attacks towards +u: they change ends at the break */
  const heading = (side, t) => (side === 0 ? 1 : -1) * (t >= MATCH.second - 60 ? -1 : 1);
  const start = t => (t < MATCH.second ? 0 : MATCH.second);

  /** The part of the pitch that play has moved to */
  function look(t) {
    if (focus.t === t) return focus;
    focus.t = t;
    focus.u = noise(t, 41) * 38;
    focus.v = noise(t, 42) * 22;
    focus.still = 1 - smooth((t - start(t)) / 8); // at a kick-off all stand in their own half
    for (const g of goals) {
      const d = t - g.t;
      if (d < -RUN || d > AGAIN + 8) continue;
      const k = d < 0 ? smooth((d + RUN) / (RUN - 3)) : 1;
      focus.u += (heading(g.side, t) * 43 - focus.u) * k;
      focus.v *= 1 - k * .8;
      if (d > 0) {
        const back = smooth((d - 4) / (AGAIN - 8));
        const off = smooth((d - AGAIN) / 8);
        focus.u *= 1 - back;
        focus.v *= 1 - back;
        focus.still = max(focus.still, back * (1 - off));
        if (off > 0) { focus.u += noise(t, 41) * 38 * off; focus.v += noise(t, 42) * 22 * off; }
      }
    }
    return focus;
  }
  /** Where player i of a side runs to by himself */
  function place(side, i, t, out) {
    const s = heading(side, t);
    const [bu, bv] = FOUR[i];
    const f = look(t);
    if (!i) {
      out.u = s * (bu + max(0, s * f.u) * .16);
      out.v = f.v * .12 + .6 * sin(t * .5 + side);
      return out;
    }
    const w = t * .21 + i * 2.4 + side * 1.3;
    const u = s * bu + f.u * .62 + 2.6 * sin(w);
    out.u = clamp(u + (s * min(-1.5, bu - 3) - u) * f.still, -GOAL_LINE + 1, GOAL_LINE - 1);
    out.v = clamp(s * bv * (1 - .12 * i / 10) + f.v * .5 * (1 - f.still) + 2.2 * cos(w * 1.17), -33, 33);
    return out;
  }
  /** Who has the ball for pass k: side * 11 + player. The scorer is a forward, and his side has the ball in the run up to a goal */
  function owner(k) {
    const t = k * PASS;
    let side = hash(seed, floor(k / SPELL), 51) < .5 ? 0 : 1;
    for (const g of goals) if (t > g.t - RUN && t <= g.t) side = g.side;
    const pick = j => 1 + floor(hash(seed, j, 52) * 10);
    let i = pick(k);
    if (i === pick(k - 1)) i = i % 10 + 1;
    for (const g of goals) if (t > g.t - PASS * 1.5 && t <= g.t) i = 10;
    return side * 11 + i;
  }
  const raw = (k, t, out) => { const o = owner(k); return place(floor(o / 11), o % 11, t, out); };
  /** Player i of a side where he really is: those near the ball close in on it */
  function player(side, i, t, out) {
    if (near.t !== t) {
      near.t = t;
      const k = floor(t / PASS);
      const q = smooth(t / PASS - k);
      raw(k, t, from);
      raw(k + 1, t, to);
      near.u = from.u + (to.u - from.u) * q;
      near.v = from.v + (to.v - from.v) * q;
    }
    place(side, i, t, out);
    if (!i) return out;
    const [du, dv] = [near.u - out.u, near.v - out.v];
    const pull = .18 * exp(-((hypot(du, dv) / 11) ** 2)) * (1 - look(t).still);
    out.u += du * pull;
    out.v += dv * pull;
    return out;
  }
  const foot = (k, t, out) => { const o = owner(k); return player(floor(o / 11), o % 11, t, out); };

  return {
    goals,
    heading,
    player,
    /** The ball: { u, v, y, held: who has it, or -1 } */
    ball(t, out) {
      out.y = .11;
      out.held = -1;
      out.u = out.v = 0;
      for (const g of goals) {
        const d = t - g.t;
        if (d < -FLY || d >= AGAIN) continue;
        if (d > NET) return out;
        const k = smooth(d / FLY + 1);
        foot(floor(g.t / PASS + .5) - 1, t, from);
        out.u = from.u + (heading(g.side, t) * (GOAL_LINE + 1.2) - from.u) * k;
        out.v = from.v + ((hash(seed, g.t, 53) - .5) * 5 - from.v) * k;
        out.y = d < 0 ? .11 + 1.3 * sin(k * PI * .8) : .11;
        return out;
      }
      if (t < start(t) + 1) return out;
      const k = floor(t / PASS);
      const p = t - k * PASS;
      foot(k, t, from);
      if (p < PASS - FLY) { out.held = owner(k); out.u = from.u; out.v = from.v; return out; }
      const q = (p - PASS + FLY) / FLY;
      foot(k + 1, t, to);
      out.u = from.u + (to.u - from.u) * q;
      out.v = from.v + (to.v - from.v) * q;
      out.y = .11 + min(3.5, hypot(to.u - from.u, to.v - from.v) * .06) * 4 * q * (1 - q) * hash(seed, k, 54);
      return out;
    },
    /** Referee (0) and the two assistants on the touch lines, level with play */
    official(i, t, out) {
      const f = look(t);
      if (!i) { out.u = f.u * .8 - 6; out.v = f.v * .5 + 7; return out; }
      const s = i === 1 ? 1 : -1;
      out.u = s * clamp(20 + s * f.u * .7, 2, 50);
      out.v = s * (PITCH.wide / 2 + .8);
      return out;
    },
    /** Whether a side has just scored */
    joy(side, t) { return goals.some(g => g.side === side && t > g.t && t < g.t + 7); },
  };
}
