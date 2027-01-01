// The other people of a ski resort: who waits at a lift, rides up, comes down which run and rests where. Pure: no page, no THREE.
//   Everybody goes round: a queue, a seat on a chair, a way down, a queue again. A place is a function of the second, so somebody far away costs
//   nothing until they are looked at. The ways are chained from the mapped runs (OpenStreetMap) and stay on the measured snow (sides() in plan.js).
//   ESTIMATES: how many people there are (share()), how fast and how wide each skill turns, how often they stop, how a queue stands.
//   No resort publishes counts by the hour. The order of size is the seats of the lifts: a chair every six seconds, mostly full at the weekend.
import { sides } from './plan.js';
const { sin, cos, PI, hypot, min, max, floor, exp, sqrt } = Math;
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const STEP = 8, ROW = 2.1, LANE = .62, MOST = 2400;

// who: v m/s on a middling slope, long and wide: metres of a pair of turns and to each side, rest: seconds, steep: the steepest run they take
export const SKILL = [
  { v: 3.6, long: 26, wide: 5.5, steep: .2, stop: 130 },
  { v: 7, long: 42, wide: 5, steep: .3, stop: 260 },
  { v: 10.5, long: 48, wide: 4, steep: .6, stop: 520 },
];
/** Who there is. kind: the pool of figures (skiers.js), skill: how well they ride. The last one teaches and is met by the way only now and then */
export const LOOK = [
  { kind: 'ski', skill: 1 }, { kind: 'board', skill: 1 }, { kind: 'plow', skill: 0 }, { kind: 'board', skill: 2 }, { kind: 'ski', skill: 2 }, { kind: 'board', skill: 0 }, { kind: 'ski', skill: 1 }, { kind: 'board', skill: 1 }, { kind: 'kid', skill: 0 }, { kind: 'teach', skill: 2 },
];

/** 0 to 1: how full the resort is at that hour. ESTIMATE */
export function share(d, kind, hours) {
  if (!kind) return 0; const [a, b] = hours[kind], weekend = d.dow === 0 || d.dow === 6, holiday = d.m === 1 || d.m === 12 && d.d > 23 || d.m === 2 && d.d < 20, late = d.m === 3 || d.m === 11 || d.m === 12 && d.d < 12;
  const base = kind === 'night' ? (weekend || d.dow === 5 ? .6 : .4) : weekend ? 1 : holiday ? .6 : .4, edge = smooth((d.h - a + .5) / 1.5) * smooth((b - d.h + .7) / 1.5); return base * (late ? .55 : 1) * (.25 + .75 * edge);
}

// Skills are estimates. A short expert pitch can decide the rating even on a gentle mean gradient.
const required = { 초심: 0, 초급: 0, 초중급: 1, 중급: 1, 중상급: 1, 상급: 2, 최상급: 2 };

/** Ways down from the top of every lift to the foot of a lift: { x, z, l, r: sampled every STEP metres, long, grade, to } */
export function routes(runs, lifts) {
  const q = {}, snow = runs.filter(r => !r.bare && r.line.length > 60), feet = lifts.map(l => ({ ...l.line.at(0, {}) })), all = lifts.map(() => []);
  const ends = (x, z, reach) => feet.map((f, i) => [hypot(f.x - x, f.z - z), i]).filter(e => e[0] < reach).sort((a, b) => a[0] - b[0]);
  lifts.forEach((l, li) => {
    const e = l.line.at(l.line.length, {}), start = { x: e.x + e.v * l.gauge, z: e.z - e.u * l.gauge }, found = [];
    const go = (x, z, y, chain, used, long, reach) => {
      if (found.length > 14 || chain.length > 6) return;
      const next = snow.map(r => ({ r, n: r.line.near(x, z) })).filter(o => o.n.d < reach && !used.has(o.r) && o.r.line.length - o.n.s > 50 && o.r.low < y - 2).sort((a, b) => a.n.d - b.n.d).slice(0, 5);
      for (const { r, n } of next) {
        const c = [...chain, [r, n.s]], end = r.line.at(r.line.length, {}), at = ends(end.x, end.z, 190);
        if (at.length && long + r.line.length - n.s > 120) for (const [, i] of at.slice(0, 2)) found.push([c, i]);
        else go(end.x, end.z, r.low, c, new Set([...used, r]), long + r.line.length - n.s, 80);
      }
    };
    go(e.x, e.z, l.top + 30, [], new Set(), 0, 130);
    for (const [chain, to] of found) {
      const P = [start.x, start.z, 5, 5]; let grade = 0, skill = 0;
      for (const [r, s0] of chain) { grade = max(grade, (r.top - r.low) / r.length); skill = max(skill, required[r.rating] ?? 0); for (let s = s0 + (s0 > 1 ? 0 : 12); s <= r.line.length; s += STEP) { const o = r.line.at(s, q), [a, b] = sides(r, s); P.push(o.x, o.z, a, b); } }
      // the last metres lead to the end of the queue
      const f = feet[to], g = lifts[to].gauge; P.push(f.x + f.v * g - f.u * 26, f.z - f.u * g - f.v * 26, 3, 3); all[li].push(sample(P, grade, to, skill));
    }
  });
  return all;
}
function sample(P, grade, to, skill) {
  const at = [0]; for (let i = 4; i < P.length; i += 4) at.push(at[at.length - 1] + hypot(P[i] - P[i - 4], P[i + 1] - P[i - 3]));
  const long = at[at.length - 1], n = max(4, floor(long / STEP) + 1), F = [0, 1, 2, 3].map(() => new Float32Array(n));
  for (let i = 0, k = 0; i < n; i++) { const s = long * i / (n - 1); while (k < at.length - 2 && at[k + 1] < s) k++; const t = (s - at[k]) / (at[k + 1] - at[k] || 1); for (let c = 0; c < 4; c++) F[c][i] = P[4 * k + c] + (P[4 * k + 4 + c] - P[4 * k + c]) * t; }
  // corners where two runs meet become curves, and the width never jumps
  const soft = (f, times) => { for (let k = 0; k < times; k++) for (let i = 1, was = f[0]; i < n - 1; i++) { const me = f[i]; f[i] = (was + 2 * me + f[i + 1]) / 4; was = me; } }; soft(F[0], 6); soft(F[1], 6);
  // the direction at every sample, so that somebody at the rim goes round a bend and does not jump over it
  const u = new Float32Array(n), v = new Float32Array(n); for (let i = 0; i < n; i++) { const a = max(0, i - 2), b = min(n - 1, i + 2), dx = F[0][b] - F[0][a], dz = F[1][b] - F[1][a], d = hypot(dx, dz) || 1; u[i] = dx / d; v[i] = dz / d; }
  // the sharper the bend the closer to its middle line
  for (let i = 0; i < n; i++) { const a = max(0, i - 2), b = min(n - 1, i + 2), bend = Math.acos(max(-1, min(1, u[a] * u[b] + v[a] * v[b]))), most = min(28, max(2, 26 / (bend + .01) - 6)); for (let j = max(0, i - 3); j <= min(n - 1, i + 3); j++) for (const f of [F[2], F[3]]) f[j] = min(f[j], most); }
  // Ease into narrow sections over several turns so a fast skier at the edge cannot jump sideways.
  soft(F[2], 8); soft(F[3], 8);
  return { u, v, x: F[0], z: F[1], l: F[2], r: F[3], n, long, k: (n - 1) / long, grade, to, skill };
}

/** lifts: of layout() with gauge. seed: any number. rnd(): 0 to 1 */
export function createCrowd({ runs, lifts, rnd = Math.random }) {
  const ways = routes(runs, lifts), people = [], L = lifts.map((l, i) => ({ l, i, ways: ways[i], queue: [], next: null, have: 0, want: 0, foot: l.line.at(0, {}), seats: l.rule.seats })); let walk = 0;
  const live = L.filter(o => o.ways.length), o2 = {}, p2 = {}; let T = 0, C = 0, closing = false, total = 0, learners = 0;
  // Compute the options once per lift, instead of filtering every time a skier dismounts.
  for (const o of live) {
    o.options = SKILL.map((s, i) => o.ways.filter(w => w.skill <= i && w.grade <= s.steep));
    if (!o.options[2].length) o.options[2].push(o.ways.reduce((b, w) => w.grade < b.grade ? w : b));
  }
  // Prefer exits where the same skier can take another lift. Otherwise the skier leaves at the base.
  for (const o of live) {
    o.options = o.options.map((ways, i) => {
      const next = ways.filter(w => L[w.to].options?.[i].length);
      return next.length ? next : ways;
    });
    o.looks = LOOK.map((_, i) => i).filter(i => o.options[LOOK[i].skill].length);
    const repeat = o.looks.filter(i => o.options[LOOK[i].skill].some(w => L[w.to].options?.[LOOK[i].skill].length));
    if (repeat.length) o.looks = repeat;
  }
  const person = (o = live[0]) => { const look = o ? o.looks[floor(rnd() * (o.looks.length - .85))] : 0, a = { look, k: LOOK[look], s: SKILL[LOOK[look].skill], h: rnd(), g: rnd(), st: '', x: 0, z: 0, yaw: 0, at: null, way: null, slot: -1, seen: 0 }; people.push(a); return a; };
  // ---- down
  /** the stretch to the next stop; b: metres over which a turn grows out of the last stop and into the next */
  // Give fast skiers at least 4.5 seconds to cross to a rest stop on the far rim when space allows.
  function leg(a) { plan(a); a.b = max(2, min(max(45, a.v * 4.5), (a.end - a.s0) / 2)); }
  function plan(a) {
    const w = a.way; a.lat0 = a.lat1; a.end = a.s0 + a.s.stop * (.5 + rnd()); a.rest = 0; a.down = false;
    if (a.end > w.long - 70 || w.long - a.s0 < 165) { a.end = w.long; a.last = true; a.lat1 = 0; return; }
    if (closing) { a.end = min(w.long - 70, a.s0 + 400); a.rest = 1; a.lat1 = null; return; }          // the patrol sends everybody down
    // people stop where others stand: at the rim, at the same places
    if (rnd() < (a.s === SKILL[0] ? .3 : .06)) { a.rest = 6 + rnd() * 9; a.down = true; a.lat1 = null; return; }
    a.end = min(w.long - 70, (floor(a.end / 90) + .5) * 90 + (rnd() - .5) * 12); if (a.end < a.s0 + 90) a.end = a.s0 + 90; const i = min(w.n - 1, floor(a.end * w.k)), side = w.l[i] < w.r[i] ? -1 : 1; a.lat1 = side < 0 ? -max(1, w.l[i] - 1.5 - 3 * a.h) : max(1, w.r[i] - 1.5 - 3 * a.h); a.rest = 12 + rnd() * 45;
  }
  function start(a, o, t, s = 0) {
    const list = o.options[a.k.skill]; let w = list[floor(rnd() * list.length)]; const w2 = list[floor(rnd() * list.length)]; if (L[w2.to].queue.length < L[w.to].queue.length) w = w2;          // rather to the shorter queue
   
    a.st = 'down'; a.way = w; a.home = o; a.s0 = s; a.t0 = t; a.lat1 = 0; a.last = false; a.v = a.s.v * (.85 + .3 * a.g) * max(.75, min(1.2, sqrt(w.grade / .22))); a.phase = a.h * 6.28; leg(a);
  }
  const lateral = (a, s) => {
    const w = a.way, i = min(w.n - 1.001, max(0, s * w.k)), j = floor(i), f = i - j, l = max(1.5, w.l[j] + (w.l[j + 1] - w.l[j]) * f - 2), r = max(1.5, w.r[j] + (w.r[j + 1] - w.r[j]) * f - 2), half = (l + r) / 2, A = min(a.s.wide, half * .8), lane = (r - l) / 2 + (a.g * 2 - 1) * max(0, half - A);
    let q = lane + A * sin(s / a.s.long * 2 * PI + a.phase); q = a.lat0 + (q - a.lat0) * smooth((s - a.s0) / a.b); if (a.lat1 !== null) q += (a.lat1 - q) * smooth((s - a.end + a.b) / a.b); return q;
  };
  const place = (w, s, q, out) => { const i = min(w.n - 1.001, max(0, s * w.k)), j = floor(i), f = i - j, u = w.u[j] + (w.u[j + 1] - w.u[j]) * f, v = w.v[j] + (w.v[j + 1] - w.v[j]) * f, l = hypot(u, v) || 1; out.u = u / l; out.v = v / l; out.x = w.x[j] + (w.x[j + 1] - w.x[j]) * f - out.v * q; out.z = w.z[j] + (w.z[j + 1] - w.z[j]) * f + out.u * q; return out; };          // right of the way is (-v, u)
  const EASE = 2.2;
  function along(a, t) { const e = max(0, t - a.t0), raw = a.v * (e - EASE * (1 - exp(-e / EASE))), D = min(a.v * 1.3, (a.end - a.s0) * .5), s = a.s0 + raw; return s <= a.end - D ? s : a.end - D * exp(-(s - a.end + D) / D); }
  // ---- the queue
  const spot = (o, i, out) => { const f = o.foot, g = o.l.gauge, row = floor(i / 4), lane = i % 4 - 1.5, b = 1.2 + row * ROW + (o.queue[i]?.g || 0) * .3; out.x = f.x + f.v * g - f.u * b + f.v * lane * LANE * (row ? 1.35 : 1); out.z = f.z - f.u * g - f.v * b - f.u * lane * LANE * (row ? 1.35 : 1); return out; };
  function wait(a, o, now) { a.st = 'wait'; a.at = o; o.queue.push(a); spot(o, o.queue.length - 1, o2); if (now) { a.x = o2.x; a.z = o2.z; } }
  const gone = a => { a.st = ''; if (a.home) a.home = null; const i = people.indexOf(a); if (i >= 0) { people[i] = people[people.length - 1]; people.pop(); } };

  const crowd = {
    /** (person on a chair) -> true when another player has their seat: they are not drawn */
    given: null,
    /** (lift, chair) -> true when other players sit there: nobody else gets on */
    full: null,
    people, lifts: L, ways,
    get waiting() { return live.reduce((n, o) => n + o.queue.length, 0); },
    get riding() { return people.some(a => a.st === 'ride'); },
    /** how many the resort holds at `full` 0 to 1 */
    want(full) { let sum = 0; for (const o of live) { o.want = full * o.seats * o.l.line.length / o.l.rule.gap * 1.7; sum += o.want; } const k = sum > MOST ? MOST / sum : 1; total = 0; for (const o of live) total += o.want = floor(o.want * k); },
    /** people are where they would be after an hour. t: seconds, c: seconds that the lifts have run */
    fill(t, c) {
      T = t; C = c; for (const o of live) for (let i = 0; i < o.want; i++) {
        const a = person(o), r = rnd(); o.have++; a.of = o;
        if (r < .06) wait(a, o, true); else if (r < .5) { const n = floor(o.l.line.length / o.l.rule.gap), m = floor(rnd() * n) - floor(c * o.l.rule.v / o.l.rule.gap); if (!board(a, o, m)) wait(a, o, true); }
        else { start(a, o, t); const s = rnd() * a.way.long * .9; start(a, o, t - 30 * rnd(), s); }
      }
    },
    /** t: seconds, c: seconds of the lifts, open: somebody still gets on. mine: { lift, m } the chair of the player */
    step(t, c, open, mine) {
      const dt = max(0, t - T); T = t; C = c; closing = !open;
      for (const o of live) {          // a chair comes through the station
        const rule = o.l.rule, m = -floor(c * rule.v / rule.gap); if (o.next === null) o.next = m;
        if (m < o.next) { o.next = m; if (open && !(mine && mine.l === o.l && mine.m === m) && !crowd.full?.(o.l, m)) { const n = min(o.queue.length, o.queue.length > 8 || rnd() < .5 ? rule.seats : 1 + floor(rnd() * rule.seats)); for (let i = 0; i < n; i++) board(o.queue.shift(), o, m, i); if (!n) o.next = m; } }
        if (open && people.length - learners < total && o.have < o.want && o.queue.length < 60 && rnd() < dt * .5) { const a = person(o); a.of = o; o.have++; wait(a, o, true); }
        if (!open && o.queue.length && rnd() < dt * .4) { const a = o.queue.pop(); a.of.have--; gone(a); }
      }
      // the states of the rest, a few of them each time
      for (let i = min(people.length, 40); i-- > 0;) { walk = (walk + 1) % people.length; turn(people[walk], open); if (!people.length) break; }
    },
    /** where somebody is at second T. out: x, z, u, v (the way down or along the lift), sp: m/s, s, y: metres over the seat line when on a chair (else null) */
    at(a, out) {
      if (a.st === 'down') { const s = along(a, T), q = lateral(a, s); place(a.way, s, q, out); out.s = s; out.q = q; out.lift = null; const D = along(a, T + .2) - s; out.sp = D * 5; return out; }
      if (a.st === 'ride') { const o = a.at, r = o.l.rule, s = C * r.v + a.m * r.gap; o.l.line.at(s, out); const k = o.l.gauge - (a.seat - (r.seats - 1) / 2) * .56; out.x += out.v * k; out.z -= out.u * k; out.s = s; out.lift = o.l; out.sp = r.v; return out; }
      if (a.st === 'learn') return learn(a, out);
      out.x = a.x; out.z = a.z; const f = a.at.foot; out.u = f.u; out.v = f.v; out.sp = 0; out.s = 0; out.lift = null; return out;
    },
    /** the way the skis point: unit vector over the ground, of somebody who comes down */
    heading(a, out) { if (a.st !== 'down') return false; const s = out.s; place(a.way, s + .7, lateral(a, s + .7), p2); const dx = p2.x - out.x, dz = p2.z - out.z, l = hypot(dx, dz); if (l < 1e-3) return false; out.hx = dx / l; out.hz = dz / l; const A = min(a.s.wide, 5), k = 2 * PI / a.s.long; out.bend = -A * k * k * sin(s / a.s.long * 2 * PI + a.phase) * smooth((s - a.s0) / a.b) * (a.lat1 === null ? 1 : 1 - smooth((s - a.end + a.b) / a.b)); return true; },
    /** the queue moves up: called for the ones that are drawn near by */
    shuffle(a, dt) { const i = a.at?.queue.indexOf(a) ?? -1; if (i < 0) return 0; spot(a.at, i, o2); const dx = o2.x - a.x, dz = o2.z - a.z, d = hypot(dx, dz), go = min(d, dt * (d > 6 ? 3 : 1.1)); if (d > 1e-3) { a.x += dx / d * go; a.z += dz / d * go; } return d; },
    /** a class: a teacher and n learners in a row across the slope. at: { x, z, u, v } its middle and the way down */
    class(at, n) { learners += n + 1; for (let i = 0; i <= n; i++) { const a = person(); a.look = i ? [2, 8, 2, 8][i % 4] : 9; a.k = LOOK[a.look]; a.st = 'learn'; a.i = i; a.n = n; a.c = at; a.teach = !i; a.t0 = 0; } },
    noClass() { learners = 0; for (const a of people.filter(a => a.st === 'learn')) gone(a); },
  };
  /** one after another they slide down to the teacher with the skis in a wedge, then all step up again */
  function learn(a, out) {
    const c = a.c, round = 26 + a.n * 7, t = T % round, go = a.i * 7 - 5, k = a.teach ? 0 : smooth((t - go) / 9) * (1 - smooth((t - round + 20) / 18)), q = a.teach ? 0 : (a.i - (a.n + 1) / 2) * 2.3, s = a.teach ? 17 : k * 12.5;
    out.x = c.x + c.u * s - c.v * q; out.z = c.z + c.v * s + c.u * q; out.u = c.u; out.v = c.v; out.lift = null; out.s = s; out.sp = a.teach ? 0 : t > go && t < go + 9 ? 1.4 : t > round - 20 && t < round - 2 ? -.7 : 0; return out;
  }
  function board(a, o, m, seat) {
    const free = o.full ||= new Map(), n = free.get(m) || 0; if (seat === undefined && n >= o.seats) return false; free.set(m, n + 1); if (free.size > 400) { const first = -floor(C * o.l.rule.v / o.l.rule.gap); for (const k of free.keys()) if (k > first + o.l.line.length / o.l.rule.gap + 2) free.delete(k); }
    a.st = 'ride'; a.at = o; a.m = m; a.seat = seat ?? n; return true;
  }
  function turn(a, open) {
    if (!a) return; if (a.st === 'ride') { const o = a.at, r = o.l.rule; if (C * r.v + a.m * r.gap >= o.l.line.length - .5) start(a, o, T); return; }
    if (a.st === 'wait') { if (a.slot < 0) { const i = a.at.queue.indexOf(a); if (i >= 0) { spot(a.at, i, o2); a.x = o2.x; a.z = o2.z; } } return; }
    if (a.st !== 'down') return;
    const e = T - a.t0, need = (a.end - a.s0) / a.v + EASE + (a.last ? 1.6 : a.rest); if (e < need) return;
    if (!a.last) { const s = along(a, T), q = lateral(a, s); a.s0 = s; a.t0 = T; a.lat1 = q; leg(a); return; }
    // down at a lift: into its queue, or home when the resort empties
    crowd.at(a, o2); const { x, z } = o2, o = L[a.way.to], full = !open || o.queue.length > 70 || !o.options?.[a.k.skill].length || people.length - learners > total + 8; if (full) { a.of.have--; return gone(a); }
    if (a.of !== o) { a.of.have--; o.have++; a.of = o; } wait(a, o, false); a.x = x; a.z = z;
  }
  return crowd;
}
