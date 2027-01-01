// A game of baseball: first the whole score book pitch by pitch, then where everybody is at a given second.
// Rules: official baseball rules, bases 27.43 m apart, the plate of the pitcher 18.44 m from home; three outs, four balls, nine innings, no bottom of the ninth for a side
//   that leads. Pitch clock of 2026: 18 s with empty bases, 23 s with runners (topstarnews.net 15911216).
// ESTIMATED: the shares of balls, strikes and hits (close to the usual ones of a professional league), runners who move by exactly the bases of the hit, no steals and
//   no double plays. A tie after nine innings stays a tie.
import { hash } from '../nature/kit.js';

const { SQRT1_2, abs, cos, hypot, max, min, sin, PI } = Math;
export const BASE = 27.43;
export const MOUND = 18.44;
const WARM = 110; // seconds between two halves of an inning
const THROW = 11; // seconds into a pitch when the ball leaves the hand
const FLIGHT = .5;
export const HIT = THROW + FLIGHT;
/** [x along the line to centre field, y across it] of home and the bases */
export const BAGS = [[0, 0], [BASE * SQRT1_2, BASE * SQRT1_2], [BASE * 2 * SQRT1_2, 0], [BASE * SQRT1_2, -BASE * SQRT1_2]];
/** pitcher, catcher, first, second, short, third, left, centre, right */
export const FIELD = [[MOUND, 0], [-1.6, 0], [23, 20], [34, 11], [34, -11], [23, -19], [72, -42], [92, 0], [72, 42]];
const FAR = { out: [20, 88], single: [45, 64], double: [82, 98], homer: [128, 136] };

/** One pitch: 'ball' | 'strike' | 'foul' | 'out' | 'single' | 'double' | 'homer' */
function outcome(p) {
  if (p < .37) return 'ball';
  if (p < .64) return 'strike';
  if (p < .82) return 'foul';
  if (p < .926) return 'out';
  if (p < .981) return 'single';
  return p < .993 ? 'double' : 'homer';
}

/** Moves runners by n bases. on: 'who is on' as [first, second, third] true or false. Returns the runs */
function advance(on, n) {
  let runs = 0;
  for (let k = 0; k < n; k++) {
    if (on[2]) runs++;
    on[2] = on[1];
    on[1] = on[0];
    on[0] = k === 0;
  }
  return runs;
}
/** Four balls: only those move who are pushed */
function walk(on) {
  if (!on[0]) { on[0] = true; return 0; }
  if (!on[1]) { on[1] = true; return 0; }
  if (!on[2]) { on[2] = true; return 0; }
  return 1;
}

/** The score book: { pitches: [{ t, long, half, what, on: before, then: after, move, balls, strikes, outs, score: after, side, k }], end } */
export function writeBook(seed) {
  const pitches = [];
  const score = [0, 0]; // visitors, home
  let t = 0;
  let k = 0;
  for (let half = 0; half < 18; half++) {
    const side = half % 2;
    if (half === 17 && score[1] > score[0]) break;
    const on = [false, false, false];
    let [outs, balls, strikes] = [0, 0, 0];
    while (outs < 3) {
      const what = outcome(hash(seed, k, 61));
      const before = [...on];
      const long = on.some(Boolean) ? 25 : 21;
      const row = { t, long: long + (what === 'ball' || what === 'strike' || what === 'foul' ? 0 : 12), half, side, what, on: before, balls, strikes, outs, move: 0, k };
      let next = false;
      if (what === 'ball' && ++balls === 4) { score[side] += walk(on); row.move = 1; row.long += 8; next = true; }
      if (what === 'strike' && ++strikes === 3) { outs++; next = true; }
      if (what === 'foul' && strikes < 2) strikes++;
      if (what === 'out') { outs++; next = true; }
      const bases = { single: 1, double: 2, homer: 4 }[what];
      if (bases) { score[side] += advance(on, bases === 4 ? 3 : bases); if (bases === 4) { score[side]++; on.fill(false); } row.move = bases; next = true; }
      if (next) balls = strikes = 0;
      pitches.push(Object.assign(row, { then: [...on], score: [...score] }));
      t += row.long;
      k++;
      if (half === 17 && score[1] > score[0]) break;
    }
    t += WARM;
  }
  return { pitches, end: t - WARM };
}

/** Where a batted ball comes down: { x, y, far, air: seconds in the air } */
export function landing(seed, { what, k }) {
  const [a, b] = FAR[what] || [0, 0];
  const far = a + (b - a) * hash(seed, k, 62);
  const turn = (hash(seed, k, 63) - .5) * (what === 'homer' ? 1.1 : 1.35);
  return { x: far * cos(turn), y: far * sin(turn), far, air: far < 45 ? far / 24 : 1.6 + far / 38 };
}

export function createGame(seed) {
  const book = writeBook(seed);
  const { pitches } = book;
  let at = 0;
  let drop = null; // where the ball of this pitch comes down
  let taker = 0; // the fielder who goes for it
  const spot = { x: 0, y: 0 };

  function turnTo(t) {
    const old = at;
    while (at < pitches.length - 1 && pitches[at + 1].t <= t) at++;
    while (at > 0 && pitches[at].t > t) at--;
    if (at === old && drop !== null) return;
    const p = pitches[at];
    drop = FAR[p.what] ? landing(seed, p) : false;
    if (!drop) return;
    taker = 0;
    let best = 1e9;
    FIELD.forEach(([x, y], i) => { const d = hypot(x - drop.x, y - drop.y); if (i !== 1 && d < best) { best = d; taker = i; } });
  }
  return {
    book,
    /** The pitch at second t; idle: between two halves, before the first or after the last */
    pitch(t) {
      turnTo(t);
      const p = pitches[at];
      return { p, s: t - p.t, idle: t < 0 || t >= p.t + p.long };
    },
    ball(p, s, out) {
      out.x = MOUND;
      out.y = 0;
      out.z = 1.5;
      if (s < THROW) return out;
      if (s < HIT) { const q = (s - THROW) / FLIGHT; out.x = MOUND * (1 - q); out.z = 1.8 - q; return out; }
      if (!drop) { // caught behind the plate, or fouled away; thrown back later
        const back = min(1, max(0, (s - HIT - 3) / 1.2));
        const wide = p.what === 'foul' ? 7 * (hash(seed, p.k, 64) < .5 ? -1 : 1) : 0;
        out.x = -1.4 + (MOUND + 1.4) * back;
        out.y = wide * (1 - back);
        out.z = .9 + 4 * back * (1 - back);
        return out;
      }
      const f = (s - HIT) / drop.air;
      if (f < 1) {
        out.x = drop.x * f;
        out.y = drop.y * f;
        out.z = 1 + (drop.far < 45 ? -.8 * f : 4 * f * (1 - f) * drop.far * (p.what === 'homer' ? .24 : .2) + (p.what === 'homer' ? 5 * f : 0));
        return out;
      }
      if (p.what === 'homer') { out.z = -9; return out; }
      const [bx, by] = BAGS[p.what === 'double' ? 2 : 1];
      const wait = s - HIT - drop.air - (p.what === 'out' ? .9 : 1.6);
      const q = min(1, max(0, wait / (hypot(drop.x - bx, drop.y - by) / 32)));
      out.x = drop.x + (bx - drop.x) * q;
      out.y = drop.y + (by - drop.y) * q;
      out.z = 1.2 + 6 * q * (1 - q);
      return out;
    },
    /** Fielder i, on his way to the ball and back to his place */
    fielder(i, p, s, out) {
      const [x, y] = FIELD[i];
      out.x = x + (i > 1 ? .5 * sin(s * .4 + i) : 0);
      out.y = y + (i > 1 ? .5 * cos(s * .33 + i * 2) : 0);
      if (!drop || i !== taker || p.what === 'homer') return out;
      const way = max(drop.air, hypot(drop.x - x, drop.y - y) / 8);
      const go = min(1, max(0, (s - HIT) / way));
      const back = min(1, max(0, (s - HIT - way - 2.5) / 7));
      out.x += (drop.x - x) * go * (1 - back);
      out.y += (drop.y - y) * go * (1 - back);
      return out;
    },
    /** Runner r: 0 the batter, 1 to 3 whoever stood on that base. null when there is none */
    runner(r, p, s) {
      if (r && !p.on[r - 1]) return null;
      // on four balls only those move who are pushed
      const pushed = p.what !== 'ball' || !r || p.on.slice(0, r).every(Boolean);
      const steps = p.what === 'out' && !r ? 1 : pushed ? p.move : 0;
      const way = min(steps, 4 - r) * max(0, min(1, (s - HIT - .3) / (max(1, steps) * (p.move === 4 ? 5 : 4.1))));
      if (p.what === 'out' && !r && way >= 1) return null; // out at first: he leaves the field
      const where = r + way;
      if (where >= 4) return null;
      const i = Math.floor(where);
      const [ax, ay] = BAGS[i];
      const [bx, by] = BAGS[(i + 1) % 4];
      const f = where - i;
      // the batter stands beside the plate; whoever holds a base takes a short lead
      spot.x = ax + (bx - ax) * f + (i || way ? 0 : -.1);
      spot.y = ay + (by - ay) * f + (i || way ? 0 : -.9);
      spot.running = way > 0 && f > 0;
      return spot;
    },
  };
}
/** Umpires: behind the plate and at the three bases */
export const UMPIRES = [[-3.1, 0], [BAGS[1][0] + 4, BAGS[1][1] + 3], [BAGS[2][0] - 9, 5], [BAGS[3][0] + 4, BAGS[3][1] - 3]];
/** Angle of the bat of the batter: he swings when the ball is over the plate, unless he lets it go */
export const swing = (p, s) => (p.what === 'ball' ? 0 : max(0, 1 - abs(s - HIT) / .35)) * PI * .8;
