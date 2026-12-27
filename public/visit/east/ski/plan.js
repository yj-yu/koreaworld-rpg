// Skiing and snowboarding at Yongpyong: the season, the hours, what it costs, how a ski glides, where the runs and lifts are. Pure: no page, no THREE.
//   Runs, lifts and pylons: public/data/ski/yongpyong.json (OpenStreetMap contributors, ODbL; scripts/ski/resort.py).
//   The 2026/27 season opened on 22 November 2026 with the Pink run; day 08:30 to 16:30, night 18:00 to 22:00 from 4 December; 28 runs and
//   14 lifts; lift tickets of 4, 6 and 8 hours (gukjenews.com 3755653, 18 November 2026; patchadm.com/ski-resort/resorts/yongpyong, 23 December 2026).
//   ESTIMATES: the first day of other seasons (the fourth Friday of November), the last day (31 March), the prices (those of 2026/27 were
//   not found in the press), which runs are open on a day (all of them), the speed of the lifts, the height of the cable, and every number
//   of the glide below (friction of a waxed base on packed snow, drag of a standing and of a crouching body, how hard an edge holds).
//   How a turn is held on the edge instead of steering the speed itself follows the idea of SnowGlider (github.com/den-run-ai/snowglider, MIT);
//   no code of it is used.
import { dayNumber, dateOf } from '../when.js';

export const LAT = 37.6442, LON = 128.6805;
/** The other resorts read the same rules. Their runs, lifts and pylons are mapped (public/data/ski/<id>.json); their calendar, hours and
 *  prices are those of Yongpyong and so ESTIMATES, and the announced opening day of 2026 is used at Yongpyong only. */
export const HOME = 'yongpyong';
/** day number of the first day of the season that begins in November of year y */
export function first(y, id = HOME) { if (y === 2026 && id === HOME) return dayNumber(2026, 11, 22); const d = dateOf(dayNumber(y, 11, 1)); return d.n + (5 - d.dow + 7) % 7 + 21; }
export const last = y => dayNumber(y, 3, 31);
export const inSeason = (d, id) => d.n >= first(d.y, id) || d.n <= last(d.y);
const nightFrom = (y, id) => first(y, id) + 12;
/** 'day', 'night' or '' at hour d.h */
export function session(d, id) {
  if (!inSeason(d, id)) return '';
  if (d.h >= 8.5 && d.h < 16.5) return 'day';
  const lit = d.n <= last(d.y) || d.n >= nightFrom(d.y, id); return lit && d.h >= 18 && d.h < 22 ? 'night' : '';
}

export const PRICE = { pass: 70000, rent: 35000 }, PASS_HOURS = 4;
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
export const LIFT = { chair_lift: { v: 4, gap: 14, high: 9.5, hang: 3.1 }, gondola: { v: 6, gap: 60, high: 13, hang: 4.4 } }, GAUGE = 2.2, HURRY = 3;

/** grade names of a run by its mean fall in percent */
export const gradeOf = r => { const g = (r.top - r.low) / r.length * 100; return g < 14 ? '초급' : g < 24 ? '중급' : g < 36 ? '상급' : '최상급'; };
/** { runs, lifts } with lines; a lift without a name on the map takes that of the run that ends nearest its upper station */
export function layout(D) {
  const runs = D.runs.map(r => ({ ...r, line: createLine(r.pts) })), named = runs.filter(r => r.name);
  const lifts = D.lifts.map(r => {
    const line = createLine(r.pts), e = line.at(line.length); let name = r.name;
    if (!name) { let best = 400; for (const q of named) { const d = hypot(q.pts[0] - e.x, q.pts[1] - e.z); if (d < best) { best = d; name = q.name; } } }
    return { ...r, name, line, rule: LIFT[r.kind], posts: [] };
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
export function runAt(runs, x, z, reach = 60) { let best = reach, hit = null; for (const r of runs) { if (!r.name) continue; const q = r.line.near(x, z); if (q.d < best) { best = q.d; hit = r; } } return hit; }
