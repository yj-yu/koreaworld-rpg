// Skiing and snowboarding at Yongpyong: the season, the hours, what it costs, how a ski glides, where the runs and lifts are. Pure: no page, no THREE.
//   Runs, lifts and pylons: public/data/ski/yongpyong.json (OpenStreetMap contributors, ODbL; scripts/ski/resort.py). Prepared snow and widths: measured
//   on Sentinel-2 pictures of three winters (Copernicus), same file.
//   The 2026/27 season opened on 22 November 2026 with the Pink run; day 08:30 to 16:30, night 18:00 to 22:00 from 4 December; 28 runs and
//   14 lifts; lift tickets of 4, 6 and 8 hours (gukjenews.com 3755653, 18 November 2026; patchadm.com/ski-resort/resorts/yongpyong, 23 December 2026).
//   The other resorts: the opening days of 2026 as announced (wikitree.co.kr 1176293, foxcg.com/ski-resort-opening-schedule, both November and
//   December 2026; Wellihilli and its hours: sports.khan.co.kr 202612021049013; Konjiam and its hours: biz.heraldcorp.com 10979445; High1:
//   khan.co.kr 202612231154011), lift tickets and rental of 2025/26 as listed by 23expo.com/ski-resort-price-2026 (those of 2026/27 were not out).
//   ESTIMATES: the first day of other seasons (as many days after 1 November, moved to the same day of the week), the last day (31 March), every number
//   marked est below, which runs are open on a day (all that had prepared snow in the last three winters, see scripts/ski/resort.py), the
//   speed of the lifts, the height of the cable, and every number of the glide below (friction of a waxed base on packed snow, drag of a standing
//   and of a crouching body, how hard an edge holds).
//   How a turn is held on the edge instead of steering the speed itself follows the idea of SnowGlider (github.com/den-run-ai/snowglider, MIT);
//   no code of it is used.
import { course } from './courses.js';
import { equipment } from './equipment.js';
import { dayNumber, dateOf } from '../when.js';

export const LAT = 37.6442, LON = 128.6805;
/** The other resorts read the same rules. Their runs, lifts and pylons are mapped (public/data/ski/<id>.json) */
export const HOME = 'yongpyong';
// first: month and day of the first day in 2026. day, night: hours of the clock. pass: won for four hours (or the half day that is sold instead) on
// a weekday and at the weekend. rent: won for skis or a board with boots. est: what no source gave
const DAY = [8.5, 16.5], NIGHT = [18, 22];
export const RESORT = {
  yongpyong: { first: [11, 22], pass: [68000, 68000], rent: 40000 },
  phoenix: { first: [11, 22], pass: [89000, 89000], rent: 40000 },
  high1: { first: [11, 24], day: [9, 16], pass: [68000, 68000], rent: 54000 },
  muju: { first: [11, 27], pass: [75000, 85000], rent: 40000, est: 'pass rent' },
  vivaldi: { first: [11, 27], pass: [70000, 86000], rent: 40000, est: 'pass rent' },          // between the tickets for three and for five hours
  alpensia: { first: [11, 28], pass: [54000, 54000], rent: 35000, est: 'rent' },
  elysian: { first: [12, 4], pass: [70000, 79000], rent: 46000 },
  wellihilli: { first: [12, 4], day: [9, 16.5], night: [18.5, 22], pass: [74000, 74000], rent: 48000 },
  oakvalley: { first: [12, 11], pass: [58000, 58000], rent: 26000 },
  jisan: { first: [12, 12], pass: [75000, 92000], rent: 31000, est: 'first' },          // the day of the season before
  edenvalley: { first: [12, 19], pass: [50000, 50000], rent: 29000, est: 'first' },
  konjiam: { first: [12, 26], day: [8, 18], night: [19, 23], pass: [81000, 96000], rent: 36000, est: 'end of the night' },
};
const ruleOf = id => RESORT[id] || RESORT[HOME];
/** opening hours: { day: [from, to], night: [from, to] } */
export const hours = (id = HOME) => ({ day: ruleOf(id).day || DAY, night: ruleOf(id).night || NIGHT });
/** the hours as words for a message: { a, b, c, d } like '8:30' */
export const hoursSaid = id => { const { day, night } = hours(id), t = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`; return { a: t(day[0]), b: t(day[1]), c: t(night[0]), d: t(night[1]) }; };
/** won for { pass, rent } on day d */
export const price = (id, d) => { const r = ruleOf(id), dow = dateOf(d.n).dow; return { pass: r.pass[dow === 0 || dow === 6 ? 1 : 0], rent: r.rent }; };
/** day number of the first day of the season that begins in the winter of year y */
export function first(y, id = HOME) { const [m, a] = ruleOf(id).first, n = dayNumber(y, m, a); return n + (dateOf(dayNumber(2026, m, a)).dow - dateOf(n).dow + 10) % 7 - 3; }
export const last = y => dayNumber(y, 3, 31);
export const inSeason = (d, id) => d.n >= first(d.y, id) || d.n <= last(d.y);
const nightFrom = (y, id) => Math.max(first(y, id), dayNumber(y, 12, 4));
/** 'day', 'night' or '' at hour d.h */
export function session(d, id) {
  if (!inSeason(d, id)) return ''; const { day, night } = hours(id);
  if (d.h >= day[0] && d.h < day[1]) return 'day';
  const lit = d.n <= last(d.y) || d.n >= nightFrom(d.y, id); return lit && d.h >= night[0] && d.h < night[1] ? 'night' : '';
}

/** the floodlights: on through the night session and while the runs are closed for grooming before it, once the sun is down */
export const lights = (d, id) => { if (!inSeason(d, id)) return false; const { night } = hours(id); return d.h >= 17 && d.h < night[1] + .25 && (d.n <= last(d.y) || d.n >= nightFrom(d.y, id)); };

export const PASS_HOURS = 4;
/** hours since 1970 on the clock of the sight */
export const clock = d => d.n * 24 + d.h;

// ---- the glide
export const G = 9.81, MASS = 80, AIR = 1.07;          // kg of skier and gear, kg/m3 of air at 1,000 m
export const GEAR = {
  // mu: sliding friction, cda: drag area standing and in a tuck (m2), pivot: rad/s that the feet turn at walking speed, grip: sideways g an edge holds,
  // skid: friction added by a full skidded turn, brake: friction of a plough or of the board across the fall line, push: m/s reached by poling or by one foot
  ski: { mu: .045, cda: .62, tuck: .27, pivot: 2.3, grip: 1.15, skid: .16, brake: .5, push: 3.1, long: 1.65 },
  board: { mu: .055, cda: .66, tuck: .36, pivot: 2.0, grip: 1.0, skid: .2, brake: .5, push: 1.8, long: 1.52 },
};
const { sin, cos, hypot, min, max, abs, atan2, sign } = Math;

/** A skier at (x, z) who looks along yaw (sin, cos). ground(x, z): metres. step(dt, steer, pedal, soft):
 *  steer -1 right to 1 left, pedal 1 tuck or push, -1 brake, soft: friction added by the ground itself (deep snow under trees). */
export function createGlide(kind, x, z, yaw, ground) {
  const K = GEAR[kind], E = 1.6, o = {
    kind, x, z, y: ground(x, z), yaw, v: 0, vy: 0, h: 0, air: 0, lean: 0, plough: 0, tuck: 0, fell: 0, t: 0, far: 0, drop: 0, top: 0, hang: 0, spray: 0, pitch: 0,
    step(dt, steer = 0, pedal = 0, soft = 0) {
      dt = min(dt, .05); o.t += dt; if (o.fell > 0) { o.fell -= dt; o.v = 0; o.spray = 0; return o; }
      const dx = sin(o.yaw), dz = cos(o.yaw), s = (ground(o.x + dx * E, o.z + dz * E) - ground(o.x - dx * E, o.z - dz * E)) / (2 * E), cs = 1 / hypot(1, s);
      o.pitch = atan2(s, 1);
      if (o.air > 0) {          // in the air nothing steers and only the air brakes
        o.h -= .5 * AIR * K.cda / MASS * o.h * o.h * dt; o.x += dx * o.h * dt; o.z += dz * o.h * dt; o.vy -= G * dt; o.y += o.vy * dt; o.air += dt; o.hang = max(o.hang, o.air);
        const g = ground(o.x, o.z); if (o.y <= g) { const hit = (s * o.h - o.vy) * cs; o.y = g; o.air = 0; o.v = max(0, (o.h + o.vy * s) * cs); o.vy = s * o.h; if (hit > 7.5) o.fall(); else o.spray = min(1, hit / 5); }
        return o;
      }
      const slow = o.v < 2.5, rate = steer * (slow ? K.pivot : min(K.pivot, K.grip * G / o.v)); o.yaw += rate * dt;
      const braking = pedal < 0 ? 1 : 0, tuck = pedal > 0 && o.v > 6 ? 1 : 0; o.plough += (braking - o.plough) * min(1, dt * 6); o.tuck += (tuck - o.tuck) * min(1, dt * 4);
      o.lean += (atan2(o.v * rate, G) - o.lean) * min(1, dt * 8);
      const N = G * cs, mu = K.mu + soft + K.skid * abs(steer) * min(1, o.v / 6) + K.brake * o.plough, pull = -G * s * cs;
      let a = pull - .5 * AIR * (K.cda + (K.tuck - K.cda) * o.tuck) / MASS * o.v * o.v;
      const reach = K.push * (soft ? .45 : 1); if (pedal > 0 && o.v < reach) a += (1.7 + soft * N) * (1 - o.v / reach);          // poles, or the free foot of a boarder; a slow wade where the snow is deep
      if (o.v < .05 && abs(a) <= mu * N) { o.v = 0; a = 0; } else a -= mu * N;
      o.v = max(0, o.v + a * dt); o.top = max(o.top, o.v); o.spray = min(1, o.v / 9) * min(1, abs(steer) * .8 + o.plough);
      const h = o.v * cs, nx = o.x + dx * h * dt, nz = o.z + dz * h * dt, g = ground(nx, nz), was = o.y; o.far += h * dt / cs;
      // the ground falls away faster than a body thrown on would: off it goes, with the speed it had
      const free = was + o.vy * dt - .5 * G * dt * dt;
      if (o.v > 5 && free > g + .12) { o.air = dt; o.h = Math.sqrt(max(0, o.v * o.v - o.vy * o.vy)); o.y = free; o.vy -= G * dt; } else { o.y = g; o.vy = (g - was) / dt; }
      o.x = nx; o.z = nz; if (o.y < was) o.drop += was - o.y; return o;
    },
    /** down in the snow for a moment */
    fall() { o.fell = 2.2; o.v = 0; o.air = 0; o.falls = (o.falls || 0) + 1; },
    /** something solid ahead: stopped where they stood, and down when it was fast */
    bump(px, pz) { const hard = o.v > 4; o.x = px; o.z = pz; o.y = ground(px, pz); if (hard) o.fall(); else o.v = 0; return hard; },
  };
  return o;
}

// ---- runs and lifts
/** A line of flat [x, z, x, z, ...] in metres: at(s, out) -> out.x, out.z, out.u, out.v (direction); near(x, z) -> { d, s } */
export function createLine(pts) {
  const n = pts.length / 2 - 1, at = [0]; for (let i = 0; i < n; i++) at.push(at[i] + hypot(pts[2 * i + 2] - pts[2 * i], pts[2 * i + 3] - pts[2 * i + 1]));
  const L = {
    pts, length: at[n],
    at(s, out = {}) {
      s = max(0, min(L.length, s)); let i = 0; while (i < n - 1 && at[i + 1] < s) i++;
      const l = at[i + 1] - at[i] || 1, t = (s - at[i]) / l, ax = pts[2 * i], az = pts[2 * i + 1], bx = pts[2 * i + 2], bz = pts[2 * i + 3];
      out.x = ax + (bx - ax) * t; out.z = az + (bz - az) * t; out.u = (bx - ax) / l; out.v = (bz - az) / l; return out;
    },
    near(x, z) {
      let d = 1e9, s = 0;
      for (let i = 0; i < n; i++) {
        const ax = pts[2 * i], az = pts[2 * i + 1], u = pts[2 * i + 2] - ax, v = pts[2 * i + 3] - az, l2 = u * u + v * v || 1, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / l2)), q = hypot(x - ax - u * t, z - az - v * t);
        if (q < d) { d = q; s = at[i] + (at[i + 1] - at[i]) * t; }
      }
      return { d, s };
    },
  };
  return L;
}
// A chair every six seconds. Long lifts let go of the rope in the stations and run fast, short ones hang on it for good and run slowly: ESTIMATE by length,
// the map does not say which is which.
export const LIFT = { chair_lift: { v: 4.5, gap: 27, high: 9.5, hang: 3.1, seats: 4 }, gondola: { v: 6, gap: 60, high: 13, hang: 4.4, seats: 8 } }, SLOW = { ...LIFT.chair_lift, v: 2.3, gap: 13.8 }, GAUGE = 2.2, HURRY = 3;
// Whole cycles of every lift on a mountain also divide the shared 24-hour clock.
// Standard chairs and cabins arrive every 6 and 10 seconds. Muju and Yongpyong
// use intervals of 6, 6.75, 8, 9, 9.6, 12 and 16 seconds across their lines.
export const ROUND = 30;
export const liftRound = id => id === 'muju' || id === 'yongpyong' ? 432 : ROUND;
export function behind(c, now, period = ROUND) {
  const d = (now - c) % period;
  return d > period / 2 ? d - period : d < -period / 2 ? d + period : d;
}
/** metres to the right of the rope of seat n on a chair, and how far ahead of its middle; two rows face each other in a cabin */
export const seatAt = (rule, n) => (rule.seats === 8 ? { side: ((n & 3) - 1.5) * .42, along: n < 4 ? -.6 : .6, turn: n < 4 ? 0 : Math.PI } : { side: (n - (rule.seats - 1) / 2) * .56, along: 0, turn: 0 });
/** The seat to sit on: the one had already, unless it is taken; the middle ones first. taken: numbers of seats */
const order = { 2: [0, 1], 3: [1, 0, 2], 4: [1, 2, 0, 3], 6: [2, 3, 1, 4, 0, 5], 8: [1, 2, 5, 6, 0, 3, 4, 7] };
export function freeSeat(rule, taken, mine = -1) {
  const valid = Number.isInteger(mine) && mine >= 0 && mine < rule.seats;
  if (valid && !taken.includes(mine)) return mine;
  for (const n of order[rule.seats]) if (!taken.includes(n)) return n;
  return valid ? mine : 0;
}

/** grade names of a run by its mean fall in percent */
export const gradeOf = r => { const g = (r.top - r.low) / r.length * 100; return g < 14 ? '초급' : g < 24 ? '중급' : g < 36 ? '상급' : '최상급'; };
/** { runs, lifts } with lines; a lift without a name on the map takes that of the run that ends nearest its upper station */
export function layout(D) {
  const runs = D.runs.map(r => ({ ...r, ...course(D.id, r), line: createLine(r.pts) })), named = runs.filter(r => r.name && !r.closed);
  const lifts = D.lifts.map(r => {
    const line = createLine(r.pts), e = line.at(line.length), rule = equipment(D.id, r, line.length, r.kind === 'chair_lift' && line.length < 800 ? SLOW : LIFT[r.kind]); let name = r.name;
    if (!name) { let best = 400; for (const q of named) { const d = hypot(q.pts[0] - e.x, q.pts[1] - e.z); if (d < best) { best = d; name = q.name; } } }
    return { ...r, name, line, rule, gauge: GAUGE * rule.high / 9.5, posts: [] };
  });
  // neither the lift nor a run at its top has a name on the map: a number, the longest first (the real number of that lift is not known)
  let n = 0; for (const l of lifts) if (!l.name) l.name = ++n + '번';
  // the mapped pylons, in order along their lift
  for (let i = 0; i < D.pylons.length; i += 2) { let best = 12, to = null, at = 0; for (const l of lifts) { const q = l.line.near(D.pylons[i], D.pylons[i + 1]); if (q.d < best) { best = q.d; to = l; at = q.s; } } if (to) to.posts.push({ s: at, x: D.pylons[i], z: D.pylons[i + 1] }); }
  for (const l of lifts) {
    if (l.posts.length < 2) { l.posts.length = 0; for (let s = 60; s < l.line.length - 30; s += 110) { const p = l.line.at(s); l.posts.push({ s, x: p.x, z: p.z, est: true }); } }          // none mapped: every 110 m (estimate)
    l.posts.sort((a, b) => a.s - b.s);
  }
  return { runs, lifts };
}
/** the named run within `reach` metres */
export function runAt(runs, x, z, reach = 60) { let best = reach, hit = null; for (const r of runs) { if (!r.name || r.closed) continue; const q = r.line.near(x, z); if (q.d < best) { best = q.d; hit = r; } } return hit; }

/** width of a run at s metres from its top: [free snow to the left, to the right], metres, as seen downhill (measured every 25 m) */
export function sides(r, s) { const w = r.wide, n = w ? w.length / 2 - 1 : 0; if (!w) return [15, 15]; const t = max(0, min(n, s / (r.line?.length || r.length) * n)), i = min(n - 1, Math.floor(t)), f = n ? t - i : 0; return n < 1 ? [w[0], w[1]] : [w[2 * i] + (w[2 * i + 2] - w[2 * i]) * f, w[2 * i + 1] + (w[2 * i + 3] - w[2 * i + 1]) * f]; }
export const SIDE = 60;          // metres to a side that were looked at: more is open snow, another run
/** Runs under floodlights. No resort publishes them as data: ESTIMATE, the covered runs of easy and middle grade that end near the base,
 *  as the night runs that the resorts name are the lower, wide ones */
export function nightRuns(runs) { const snow = runs.filter(r => !r.bare); if (!snow.length) return []; const low = min(...snow.map(r => r.low)); return snow.filter(r => (r.top - r.low) / r.length < .3 && r.low < low + 90 && r.length > 100 && r.length < 1800); }
const MAST = 45;          // metres between two masts of one side: ESTIMATE, about four times their height
/** Masts at the edge of the snow of those runs, in turn on both sides, and one on every pylon of the lifts beside them. u, v: the way the lamps look.
 *  Where the snow goes on beyond the measured side (another run beside it) no mast stands: it would stand in the way. */
export function masts(runs, lifts) {
  const out = [], q = {}, lit = nightRuns(runs), add = (x, z, u, v, post) => { if (!out.some(o => hypot(o.x - x, o.z - z) < 26)) out.push({ x, z, u, v, post }); };
  for (const l of lifts) for (const p of l.posts) { const near = lit.some(r => { const n = r.line.near(p.x, p.z); if (n.d > 70) return false; const e = r.line.at(n.s, q); q.d = n.d; return true; }); if (near) { const dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz) || 1; add(p.x, p.z, dx / d, dz / d, true); } }
  for (const r of lit) for (let s = 15, i = 0; s < r.line.length; s += MAST / 2, i++) {
    const e = r.line.at(s, q), side = i & 1 ? 1 : -1, w = sides(r, s)[side < 0 ? 0 : 1]; if (w < 4 || w >= SIDE - 6) continue;
    // left of the way down is (v, -u) in this frame of x east and z south
    const lx = side < 0 ? e.v : -e.v, lz = side < 0 ? -e.u : e.u, x = e.x + lx * (w + 1.5), z = e.z + lz * (w + 1.5);
    if (!runs.some(o => !o.bare && o !== r && o.line.near(x, z).d < 6)) add(x, z, -lx, -lz, false);
  }
  return out;
}

/** a point at the edge of the snow of a run, `out` metres beyond it. side: -1 left, 1 right as seen downhill. Null where the snow goes on to the next run or other snow is close */
function rim(runs, r, s, side, out, q) {
  const e = r.line.at(s, q), w = sides(r, s)[side < 0 ? 0 : 1]; if (w < 4 || w >= SIDE - 6) return null; const lx = side < 0 ? e.v : -e.v, lz = side < 0 ? -e.u : e.u, x = e.x + lx * (w + out), z = e.z + lz * (w + out);
  return runs.some(o => !o.bare && o !== r && o.line.near(x, z).d < 8) ? null : { x, z, u: -lx, v: -lz, w };
}
/** Fan guns at the rim, about 120 m apart on one side: ESTIMATE, resorts do not publish theirs. They look across and down the run */
export function guns(runs) { const out = [], q = {}; for (const r of runs) if (!r.bare) for (let s = 60, i = 0; s < r.line.length - 30; s += 120, i++) { const p = rim(runs, r, s, i % 2 ? 1 : -1, 1, q); if (p && !out.some(o => hypot(o.x - p.x, o.z - p.z) < 60)) out.push({ ...p, u: p.u * .7 + q.u * .7, v: p.v * .7 + q.v * .7 }); } return out; }
/** Safety nets: three to six panels of 10 m along the rim of the steeper and of the narrow stretches. ESTIMATE */
export function nets(runs) {
  const out = [], q = {}; for (const r of runs) { if (r.bare) continue; const grade = (r.top - r.low) / r.length; for (const side of [-1, 1]) for (let s = 30; s < r.line.length - 40; s += 10) {
    const block = Math.floor((s + (side > 0 ? 45 : 0)) / 70), narrow = sides(r, s)[0] + sides(r, s)[1] < 34; if (!(grade > .24 ? block % 2 : narrow && block % 3 === 0)) continue;
    const a = rim(runs, r, s, side, -.6, q), b = rim(runs, r, s + 10, side, -.6, q); if (a && b && hypot(a.x - b.x, a.z - b.z) < 16) out.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, a, b });
  } } return out;
}
/** Where beginners are taught: beside the way down, near the foot of the gentlest covered runs */
export function classes(runs, n = 2) {
  const q = {}, out = [], snow = runs.filter(r => !r.bare && r.length > 150 && (!r.rating || ['초심', '초급', '초중급'].includes(r.rating))), low = min(...snow.map(r => r.low)); for (const r of snow.filter(r => r.low < low + 60).sort((a, b) => (a.top - a.low) / a.length - (b.top - b.low) / b.length)) {
    if (out.length >= n) break; const s = r.line.length - 75, [l, w] = sides(r, s), side = l > w ? -1 : 1, off = Math.min(26, max(l, w) - 8); if (off < 6) continue; r.line.at(s, q); const p = { x: q.x - q.v * side * off, z: q.z + q.u * side * off, u: q.u, v: q.v }; if (!out.some(o => hypot(o.x - p.x, o.z - p.z) < 70)) out.push(p);
  } return out;
}

/** Doors of the ski houses: [lat, lon, outward x, outward z]. Nothing that stands beside the runs is put within `reach` metres of the place before one */
export const DOORS = {
  yongpyong: [[37.644348, 128.67978, .857, .514]], phoenix: [[37.583105, 128.326216, .296, .957]], vivaldi: [[37.64469, 127.681819, .765, .644]], high1: [[37.207877, 128.82556, -.268, .963]],
  muju: [[35.889007, 127.744933, .132, .991], [35.890732, 127.737116, 0, 1]], edenvalley: [[35.428922, 128.984004, .067, .998]], konjiam: [[37.33715, 127.293034, -.966, -.258]], elysian: [[37.819834, 127.589951, -.999, -.033]],
  jisan: [[37.216889, 127.343566, .776, .63]], oakvalley: [[37.407651, 127.809134, -.406, .914]], alpensia: [[37.656121, 128.67366, -.067, .998]], wellihilli: [[37.490241, 128.249036, -.441, .898]],
};
export const clearOf = (list, doors, reach = 5) => list.filter(o => !doors.some(d => hypot(o.x - d.x, o.z - d.z) < reach));
