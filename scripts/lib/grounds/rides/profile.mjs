// The heights of a coaster along its mapped way. The map has none, so they are ESTIMATED: a search for a lift, hills and valleys that a train can ride.
//   A way is walked from the station: station, lift, first drop, hills that get lower, brakes, station. The search moves the knots between hills and valleys at random
//   (always the same: hash()) and keeps what costs less: too slow over a hill, too much or too little weight, too near to ground, roofs, roads or to the track itself.
import { hash } from '../../../../public/nature/kit.js';
import { bends } from './way.mjs';
import { BRAKED, LIFT, LIMITS, after, banked, felt, loopOf, rides } from './physics.mjs';

const STATION = 26;  // metres of level track along the platform
const BRAKES = 24;   // metres of brakes before it, where a track asks for no more
const STOPS = 5.5;   // m/s2 on them
const ENDS = 5;      // metres over which the lift starts and ends
const CREST = 9;     // metres over which the train rolls from the chain at its speed
const ROLL = 8;      // metres before and after a place over which the track turns into its bank
const ASIDE = 18;    // metres that a loop may stand from its place on the map
const TRIES = 10;    // places for the lift that are searched
const [FIRST, THEN] = [2000, 30000]; // steps of the search for each of them, and for the best ones
const FINAL = 5;     // how many of the best
const OVER = 4.4;    // metres between a track and one above it: train, riders, arms up and the steel

/** m/s with which a train may come to brakes of so many metres */
const arrives = long => Math.sqrt(BRAKED ** 2 + 2 * STOPS * long);

/** From 0 to 1 without a corner or a bend at its ends */
const ease = t => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI);

/** Heights from knots { s, h, flat (metres to both sides that stay level) } */
export function heights(knots, n) {
  const h = new Float64Array(n);
  for (let k = 0; k < knots.length; k++) {
    const a = knots[k];
    const b = knots[k + 1];
    const from = a.s + a.flat;
    for (let i = Math.max(0, Math.ceil(a.s - a.flat)); i <= Math.min(n - 1, from); i++) h[i] = a.h;
    if (!b) break;
    const to = b.s - b.flat;
    for (let i = Math.max(0, Math.ceil(from)); i < Math.min(n, to); i++) {
      const t = (i - from) / (to - from);
      h[i] = a.h + (b.h - a.h) * (b.lift ? Math.min(1, Math.max(0, t)) : ease(t));
    }
  }
  return h;
}

/** Speed, bank and what is felt at every metre. loops: [{ at, shape }] */
export function ride(h, turn, { lift, loops, brakes }) {
  const n = h.length;
  const out = { v2: new Float64Array(n), up: new Float64Array(n), side: new Float64Array(n), bank: new Float64Array(n) };
  let v2 = LIFT.speed ** 2;
  for (let i = 0; i < n; i++) {
    const [a, b] = [h[Math.max(0, i - 1)], h[Math.min(n - 1, i + 1)]];
    const rise = (b - a) / 2;
    const far = Math.min(3, i, n - 1 - i) || 1;
    const over = (h[Math.max(0, i - far)] + h[Math.min(n - 1, i + far)] - 2 * h[i]) / far ** 2;
    if (i) v2 = after(v2, h[i] - h[i - 1], Math.hypot(1, h[i] - h[i - 1]));
    if (i <= lift) v2 = LIFT.speed ** 2;
    for (const l of loops) if (l.at === i) v2 = after(v2, 0, l.shape.long - l.shape.on);
    if (i > brakes) v2 = Math.min(v2, BRAKED ** 2);
    const f = felt(Math.max(0, v2), rise, over, turn[i]);
    out.v2[i] = v2;
    out.bank[i] = f.bank;
    out.up[i] = f.up;
    out.side[i] = f.side;
  }
  // the bank grows and goes over some metres of track, before and after a bend
  const soft = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let [sum, all] = [0, 0];
    for (let d = -ROLL; d <= ROLL; d++) {
      const j = Math.max(0, Math.min(n - 1, i + d));
      const w = ROLL + 1 - Math.abs(d);
      sum += w * out.bank[j];
      all += w;
    }
    soft[i] = i <= lift || i > brakes ? 0 : sum / all;
  }
  for (let i = 0; i < n; i++) Object.entries(banked({ up: out.up[i], side: out.side[i] }, soft[i])).forEach(([k, v]) => { out[k][i] = v; });
  out.bank = soft;
  return out;
}

/** What is wrong with a ride, as one number; 0: nothing */
export function faults(h, R, { least, crossings, through, loops, lift, brakes }) {
  let sum = 0;
  const n = h.length;
  const bad = (k, v) => { if (v > 0) sum += k * (v + v * v); };
  for (let i = 0; i < n; i++) {
    bad(3, least[i] - h[i]);
    if (i > lift && i <= brakes) {
      if (i > lift + CREST) bad(.5, LIMITS.slow ** 2 + 2 - R.v2[i]);
      bad(12, R.up[i] - LIMITS.up + .1);
      bad(12, LIMITS.down + .05 - R.up[i]);
      bad(6, Math.abs(R.side[i]) - LIMITS.side + .1);
      bad(30, Math.abs(R.bank[i] - R.bank[i - 1]) - LIMITS.roll + .01);
    }
  }
  bad(1, 6 - Math.sqrt(Math.max(0, R.v2[brakes]))); // it arrives at the brakes,
  bad(1, Math.sqrt(Math.max(0, R.v2[brakes])) - arrives(n - brakes) + 1); // but not too fast
  for (const [i, j] of crossings) bad(1.5, OVER - Math.abs(h[i] - h[j]));
  for (const [l, j] of through) { // another part of the track goes through the loop
    bad(1.5, OVER - (h[j] - h[l.at]));
    bad(1.5, h[j] - h[l.at] - (l.shape.high - OVER));
  }
  for (const l of loops) {
    const { least: slow, most } = rides(l.shape);
    bad(1.5, (slow - R.v2[l.at]) / 10 + .2);
    bad(1.5, (R.v2[l.at] - most) / 10 + .2);
    for (let i = l.at - l.flat; i <= l.at + l.flat; i++) bad(2, Math.abs(h[i] - h[l.at]) - .12);
  }
  return sum;
}

const rolled = (list, by) => list.map((_, i) => list[(i + by) % list.length]);

/** Places where a straight long enough for a lift follows a straight for the station: [{ way (turned so that it starts at the station), lift, long }] */
function starts(way, high, loops, braking) {
  const long = Math.round(high / LIFT.slope) + ENDS;
  const out = [];
  for (const back of [false, true]) {
    const W = back ? [...way].reverse() : way;
    const b = bends(W, true).map(Math.abs);
    const most = (from, count) => {
      let m = 0;
      for (let i = 0; i < count; i++) m = Math.max(m, b[(from + i) % W.length]);
      return m;
    };
    for (let i = 0; i < W.length; i += 4) {
      if (most(i, long) > 1 / 26) continue;
      for (let gap = 6; gap < 78; gap += 6) {
        const from = (i - gap - STATION + 2 * W.length) % W.length;
        const [station, brakes] = [most(from, STATION), most((from - braking + W.length) % W.length, braking)];
        if (station > 1 / 70 || brakes > 1 / 14) continue;
        const later = Math.max(0, ...loops.map(l => (l.at(back) - i + W.length) % W.length)) / 60; // a loop needs the speed of the first drop
        out.push({ back, from, lift: STATION + gap, long, cost: 40 * most(i, long) + 60 * station + 20 * brakes + gap / 30 + later });
      }
    }
  }
  return out.sort((a, b) => a.cost - b.cost || a.from - b.from);
}

/** What a finished ride breaks, in words: [] where it keeps to all of it. The search leaves a small margin that this does not ask for */
export function broken({ h, ride: R, least, crossings, through, loops, lift, brakes, n }) {
  const out = [];
  const say = (what, i, v) => out.push(`${what} at ${i} m: ${v.toFixed(2)}`);
  for (let i = 0; i < n; i++) {
    if (h[i] < least[i] - .35) say('too low', i, h[i] - least[i]);
    if (i <= lift || i > brakes) continue;
    if (i > lift + CREST && !(R.v2[i] >= LIMITS.slow ** 2)) say('too slow', i, R.v2[i]);
    if (R.up[i] > LIMITS.up || R.up[i] < LIMITS.down) say('weight', i, R.up[i]);
    if (Math.abs(R.side[i]) > LIMITS.side) say('across', i, R.side[i]);
    if (Math.abs(R.bank[i] - R.bank[i - 1]) > LIMITS.roll) say('roll', i, R.bank[i] - R.bank[i - 1]);
  }
  const speed = Math.sqrt(R.v2[brakes]);
  if (!(speed >= BRAKED && speed <= arrives(n - brakes))) say('speed at the brakes', brakes, speed);
  for (const [i, j] of crossings) if (Math.abs(h[i] - h[j]) < OVER - .5) say('too near to itself', i, h[i] - h[j]);
  for (const [l, j] of through) if (h[j] - h[l.at] < OVER - .5 || h[j] - h[l.at] > l.shape.high - OVER + .5) say('not through the loop', j, h[j] - h[l.at]);
  for (const l of loops) {
    const { least: slow, most } = rides(l.shape);
    if (R.v2[l.at] < slow || R.v2[l.at] > most) say(`speed squared in a loop of ${slow.toFixed(0)} to ${most.toFixed(0)}`, l.at, R.v2[l.at]);
  }
  return out;
}

/** Few of them, far enough from one another */
function spread(list, n, count) {
  const out = [];
  for (const s of list) {
    if (out.length === count) break;
    if (out.every(o => o.back !== s.back || Math.min((o.from - s.from + n) % n, (s.from - o.from + n) % n) > 16)) out.push(s);
  }
  return out;
}

/** One start as something the search can work on */
function problem(way, start, { high, loops, braking, look }) {
  const W = rolled(start.back ? [...way].reverse() : way, start.from);
  const n = W.length;
  const turn = bends(W, true);
  const under = look(W);
  const inHall = i => under[i].roof !== null && (i < STATION + 6 || i > n - braking - 6); // the building of the map there is its station
  const least = under.map((u, i) => Math.max(u.least, u.roof !== null && !inHall(i) ? u.roof + 1.8 : -Infinity));
  const level = Math.max(...under.slice(0, STATION).map(u => u.ground), ...under.slice(-4).map(u => u.ground)) + 1.5;
  for (let i = 0; i < start.lift + 12; i++) least[i] = Math.min(least[i], Math.max(under[i].ground + 1.1, level - .3));
  for (let i = n - braking - 4; i < n; i++) least[i] = Math.min(least[i], under[i].ground + 1.1);
  const top = start.lift + start.long;
  const placed = loops.map(l => {
    let near = 0;
    W.forEach((p, i) => { if (Math.hypot(p[0] - l.x, p[1] - l.z) < Math.hypot(W[near][0] - l.x, W[near][1] - l.z)) near = i; });
    const shape = loopOf(l.wide);
    const flat = Math.ceil(shape.on / 2) + 1;
    // it stands where the track is straight before and after it, within some metres of where the map has it
    let [at, least] = [near, Infinity];
    for (let d = -ASIDE; d <= ASIDE; d++) {
      let bend = .004 * Math.abs(d);
      for (let i = -flat - 12; i <= flat + 12; i++) bend += Math.max(0, Math.abs(turn[(near + d + i + n) % n]) - .02);
      if (bend < least) [at, least] = [near + d, bend];
    }
    return { at, shape, flat };
  }).sort((a, b) => a.at - b.at);
  return { way: W, n, turn, under, least, level, top, lift: top + 1, start, loops: placed, brakes: n - braking, high };
}

const ROUND = 9; // metres round the middle of a loop that it takes up

/** Which parts of the track pass one another, and which go through a loop */
function crossed(p, pairs) {
  const of = i => p.loops.find(l => Math.abs(l.at - i) <= ROUND + 4);
  p.crossings = pairs.filter(([i, j]) => !of(i) && !of(j));
  p.through = p.loops.flatMap(l => p.way.map((q, j) => j).filter(j => !of(j) && Math.hypot(p.way[j][0] - p.way[l.at][0], p.way[j][1] - p.way[l.at][1]) < ROUND).map(j => [l, j]));
}

/** The knots to begin with: hills about every `apart` metres after the lift */
function first(p, apart) {
  const { n, level, top, start, high, brakes, least, loops } = p;
  const knots = [
    { s: STATION / 2, h: level, flat: STATION / 2, fixed: true },
    { s: start.lift, h: level + .2, flat: 1, fixed: true },
    { s: top, h: level + high, flat: 2, lift: true, crown: true },
  ];
  const last = brakes - top;
  const valleys = Math.max(1, Math.round(last / apart));
  const low = s => {
    let m = -Infinity;
    for (let i = Math.max(0, s - 12); i <= Math.min(n - 1, s + 12); i++) m = Math.max(m, least[i]);
    return m;
  };
  for (let k = 0; k < valleys; k++) {
    const a = top + last * (k + .6) / valleys;
    const b = top + last * (k + 1) / valleys;
    knots.push({ s: Math.round(a), h: low(Math.round(a)) + .5, flat: 0 });
    if (k < valleys - 1) knots.push({ s: Math.round(b), h: Math.max(low(Math.round(b)) + 1, level + high * (.72 - .5 * k / valleys)), flat: 0 });
  }
  const out = knots.filter(q => q.fixed || q.crown || !loops.some(l => Math.abs(q.s - l.at) < 18 + l.flat));
  for (const l of loops) out.push({ s: l.at, h: low(l.at) + .3, flat: l.flat, held: true });
  // a loop follows a valley: two loops stand on one level
  out.sort((a, b) => a.s - b.s);
  out.push({ s: brakes + (n - brakes) / 2, h: level + 1, flat: (n - brakes) / 2 - 6, fixed: true }, { s: n - 1, h: level, flat: 1, fixed: true });
  return out;
}

/** Simulated annealing over the knots */
function search(p, knots, steps, seed) {
  let n = 0;
  const random = () => hash(seed, n++, p.n);
  const cost = K => {
    const h = heights(K, p.n);
    const R = ride(h, p.turn, p);
    let dull = 0;
    for (let i = 3; i < K.length; i++) {
      const [far, high] = [K[i].s - K[i - 1].s, Math.abs(K[i].h - K[i - 1].h)];
      dull += .1 * Math.max(0, far - 90) + .15 * Math.max(0, 34 - far) - .06 * high; // hills, but no washboard
    }
    return faults(h, R, p) + dull;
  };
  const right = K => K.every((k, i) => !i || k.s - k.flat > K[i - 1].s + K[i - 1].flat + (k.fixed ? 3 : k.held && K[i - 1].held ? 3 : 7));
  let now = knots;
  let price = cost(now);
  let best = { knots, price };
  for (let i = 0; i < steps; i++) {
    const heat = 30 * (1 - i / steps) ** 3 + .02;
    const wide = 1 - .8 * i / steps;
    const next = now.map(k => ({ ...k }));
    const k = 2 + Math.floor(random() * (next.length - 4));
    const what = random();
    const pick = next[k];
    if (what < .06 && !pick.held && !pick.crown && !pick.fixed && !next[k + 1].held && !next[k + 1].fixed && next.length > 7) next.splice(k, 2);
    else if (what < .12 && k + 1 < next.length && next[k + 1].s - pick.s > 50) {
      const [a, b] = [pick, next[k + 1]];
      const [s1, s2] = [.35, .65].map(t => Math.round(a.s + (b.s - a.s) * t));
      const up = a.h > b.h;
      const mid = (a.h + b.h) / 2;
      next.splice(k + 1, 0, { s: s1, h: mid + (up ? -4 : 4), flat: 0 }, { s: s2, h: mid + (up ? 4 : -4), flat: 0 });
    } else {
      if (!pick.held && !pick.crown && random() < .5) pick.s = Math.round(pick.s + (random() - .5) * 40 * wide);
      else pick.h += (random() - .5) * 14 * wide;
      if (pick.crown) pick.h = Math.max(p.level + p.high * .8, Math.min(p.level + p.high * 1.12, pick.h));
    }
    if (!right(next)) continue;
    const c = cost(next);
    if (c < price || random() < Math.exp((price - c) / heat)) {
      [now, price] = [next, c];
      if (c < best.price) best = { knots: next, price: c };
    }
  }
  return best;
}

/** What the search found, small enough to be stored: data/grounds/ride-profiles.json */
const saved = (p, knots) => ({
  back: p.start.back, from: p.start.from, lift: p.start.lift, long: p.start.long,
  knots: knots.map(({ s, h, flat, lift }) => [s, Math.round(h * 100) / 100, flat, ...(lift ? [1] : [])]),
});

/**
 * Looks for the ride of a closed way with a point each metre. high: metres of the lift. loops: folds.mjs. look(way): what is under it, crossings(way): where it
 * passes itself, both of site.mjs. Takes half a minute for a large one
 */
export function find(way, { high, loops = [], braking = BRAKES, seed = 1, look, crossings }) {
  const at = l => way.reduce((m, p, i) => (Math.hypot(p[0] - l.x, p[1] - l.z) < Math.hypot(way[m][0] - l.x, way[m][1] - l.z) ? i : m), 0);
  const places = loops.map(at).map(i => ({ at: back => (back ? way.length - 1 - i : i) }));
  const list = spread(starts(way, high, places, braking), way.length, TRIES);
  const all = [];
  for (const start of list) {
    const p = problem(way, start, { high, loops, braking, look });
    if (p.loops.some(l => l.at < p.top + 24 || l.at > p.brakes - 30)) continue;
    crossed(p, crossings(p.way));
    for (const apart of [90, 130]) {
      all.push({ ...search(p, first(p, apart), FIRST, seed * 100 + start.from), p });
    }
  }
  if (!all.length) throw new Error('no straight for a lift that leaves the loops free');
  const best = all.sort((a, b) => a.price - b.price).slice(0, FINAL).map(({ p, knots }, i) => ({ ...search(p, knots, THEN, seed * 100 + i), p })).sort((a, b) => a.price - b.price)[0];
  return saved(best.p, best.knots);
}

/** The whole ride from what was found: { way (from the station on, the way it is ridden), n, h, ride, loops, lift: its last metre, liftFrom, liftTo, brakes, station ... } */
export function rideOf(way, { knots, ...start }, { high, loops = [], braking = BRAKES, look, crossings }) {
  const p = problem(way, start, { high, loops, braking, look });
  crossed(p, crossings(p.way));
  const h = heights(knots.map(([s, y, flat, lift]) => ({ s, h: y, flat, lift })), p.n);
  return { ...p, h, ride: ride(h, p.turn, p), liftFrom: start.lift, liftTo: p.top, station: STATION };
}
