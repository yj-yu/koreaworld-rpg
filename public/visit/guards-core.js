// The royal guard at Gwanghwamun: times, the order of the ceremony, who stands and walks where at which second, the drum. Pure.
// Times (haniseoul.com guide 2026, mediahub.seoul.go.kr/archives/2017802): drill 9:35 and 13:35 (15 min), changing of the guard 10:00 and
//   14:00 (20 min), watch at the gate 11:00 and 13:00 (10 min), never on Tuesday, called off in rain or snow. The gate is guarded 10 to 16
//   (Korea JoongAng Daily).
// Order (artinsight.co.kr 1345, ethnoscopes.blogspot.com 2016/01): first signal, the relief sets out for Gwanghwamun; second signal, both
//   chiefs salute and check each other outside the gate; the relief takes the posts; third signal, those relieved march off inside.
// Strokes 6, 3, 2 are those told of the same ceremony at Deoksugung (Korea JoongAng Daily); for this gate, and for the time between
//   strokes, they are an estimate. So are the places of the posts, the number of people (19 here, the real parade has more) and seconds.
// Metres from the middle of the gate: x to the east, z to the south. The middle arch is 5.6 m wide.
export const SHOWS = [[9 + 35 / 60, 15, 'drill'], [10, 20, 'change'], [11, 10, 'watch'], [13, 10, 'watch'], [13 + 35 / 60, 15, 'drill'], [14, 20, 'change']];
export const HOURS = [10, 16], REST_DAY = 2;          // Tuesday
/** What goes on at hour h of weekday day (0 Sunday): { on: guards at the posts, show: 'drill' | 'change' | 'watch' | null, t: seconds into it, id } */
export function program(day, h, wet = false) {
  if (day === REST_DAY) return { on: false, show: null, t: 0, id: '' };
  const s = wet ? null : SHOWS.find(([a, m]) => h >= a && h < a + m / 60);
  return { on: h >= HOURS[0] && h < HOURS[1], show: s?.[2] || null, t: s ? (h - s[0]) * 3600 : 0, id: s ? day + ':' + s[0] : '' };
}
/** the next change or watch: { day: days from now, h, kind } */
export function next(day, h) { for (let d = 0; d < 8; d++) if ((day + d) % 7 !== REST_DAY) for (const [a, , kind] of SHOWS) if (kind !== 'drill' && (d || a > h)) return { day: d, h: a, kind }; return null; }

export const V = 1.12;          // metres a second in file
export const CHIEF = [-3.6, 19.7], POSTS = [[-6.5, 22], [6.5, 22], [-4.3, 16.5], [4.3, 16.5], [-10.4, 16.5], [10.4, 16.5]];
export const SHELTER = [[-6.6, 4], [6.6, 4], [-2.1, 4], [2.1, 4], [-9.1, 4], [9.1, 4]];          // in the mouths of the arches when it is wet
export const DRUM = [11.2, 27.5], INSIDE = -58;
export const SIGNALS = { first: [0, 1.5, 3, 4.2, 5.1, 6], second: [0, 1.4, 2.8], third: [0, 1.2] };
export const AT = { first: 1, second: 112, posts: 138, third: 212, home: 300 };
const S = Math.PI, ROW = 1.8;          // facing south is yaw 0, north PI

// ---- walks: [start second, points, yaw at the end]
const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
/** Where somebody with these walks is at second t: { x, z, yaw, go, d: metres walked in this walk } */
export function along(walks, t, out = {}) {
  let w = walks[0]; for (const q of walks) if (q[0] <= t) w = q; const [t0, p, yaw] = w, L = w.len ??= len(p); let d = Math.max(0, Math.min(L, (t - t0) * V)); out.go = L > 0 && t > t0 && d < L; out.d = d;
  if (d >= L || L === 0) { const e = p[p.length - 1]; out.x = e[0]; out.z = e[1]; out.yaw = yaw; return out; }
  for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], l = Math.hypot(c - a, e - b); if (d <= l || i === p.length - 1) { const k = l ? Math.min(1, d / l) : 1; out.x = a + (c - a) * k; out.z = b + (e - b) * k; out.yaw = t <= t0 ? yaw0(w) : Math.atan2(c - a, e - b); return out; } d -= l; }
  return out;
}
const yaw0 = w => { const [a, b] = w[1]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
const arrive = w => w[0] + len(w[1]) / V;

/** Everybody of a change. Those on duty: old chief and old 0..5. The relief: chief, flags 0..3, guards 0..5. */
export function change(end = 1200) {
  const old = [], fresh = [], flags = [], swap = [];
  const home = (r, x) => [AT.third + 5 + r * ROW / V, 0, x];
  // the relief comes out through the middle arch in two files behind its chief, passes him and turns about
  const chief = [[AT.first + 7, [[0, INSIDE], [0, 26.6]], S], [AT.posts + 46, [[0, 26.6], [-2.7, 26], [-3.3, 21.5], CHIEF], 0]];
  const enter = (row, s, z) => [AT.first + 7 + row * ROW / V, [[s * .85, INSIDE], [s * .85, 19], [s * 2.5, 24], [s * 2.5, z]], S];
  for (let i = 0; i < 4; i++) { const row = 1 + (i >> 1), s = i & 1 ? 1 : -1, z = 37.4 - (i >> 1) * 2.2, go = Math.max(end - 90, AT.home); flags.push([enter(row, s, z), [go + (1 - (i >> 1)) * ROW / V, [[s * 2.5, z], [s * 2.5, 24], [s * .85, 19], [s * .85, INSIDE]], S]]); }
  for (let i = 0; i < 6; i++) {
    const row = 3 + (i >> 1), s = i & 1 ? 1 : -1, z = 33.4 - (i >> 1) * ROW, p = POSTS[i], k = 2 - (i >> 1), t = AT.posts + k * 7,          // those nearest the gate go first
       w = [t, [[s * 2.5, z], Math.abs(p[0]) > 9 ? [s * 8.8, 23.6] : [p[0] * .8, p[1] + 2.4], [p[0], p[1] + .95]], S], a = arrive(w);
    swap.push(a); fresh.push([enter(row, s, z), w, [a + 4.2, [[p[0], p[1] + .95], p], 0]]);
    // the one relieved steps to the side, then falls in behind the old chief, facing the gate
    const q = [s * .85, 20.4 + k * ROW]; old.push([[-9, [p], 0], [a + 1.6, [p, [p[0] + s * .9, p[1] + .4], [p[0] + s * .8, p[1] + 1.7], [s * 2.2, q[1]], q], S], [home(1 + k)[0], [q, [s * .85, INSIDE]], S]]);
  }
  const first = [[-9, [CHIEF], 0], [AT.second - 9, [CHIEF, [0, 23.4]], 0], [AT.posts + 8, [[0, 23.4], [0, 18.2]], S], [home(0)[0], [[0, 18.2], [0, INSIDE]], S]];
  return { old, first, chief, flags, fresh, swap };
}
/** The chief walks the posts at the watch ceremony (11 and 13 o'clock). What exactly is done in those ten minutes is an estimate. */
export const ROUND = [[8, [CHIEF, [-6.5, 23.6], [-11.9, 20], [-10.4, 18.2], [-4.3, 18.2], [4.3, 18.2], [10.4, 18.2], [11.8, 20], [6.5, 23.6], [0, 24], CHIEF], 0]];

// ---- the drum of the player: the guard beats a signal, the player answers with the same one
export const PHRASES = ['first', 'second', 'third'];
/** strokes: seconds of the player's strokes. How close they are to the signal: { n, err: mean seconds off, grade 0..2 } */
export function judge(name, strokes) {
  const want = SIGNALS[name], n = Math.min(want.length, strokes.length); if (n < want.length) return { n, err: 9, grade: 0 };
  // the first stroke says when the signal begins; a player who is evenly late is right
  const off = strokes.slice(0, n).map((t, i) => t - want[i]), mid = off.reduce((a, b) => a + b, 0) / n, err = off.reduce((a, b) => a + Math.abs(b - mid), 0) / n;
  return { n, err, grade: err < .11 ? 2 : err < .24 ? 1 : 0 };
}
/** Which of the two sets stands at the posts at hour h: the relief after the first change of the day, the first set again after the second */
export const setAt = h => (h >= 10 + 1 / 3 && h < 14 + 1 / 3 ? 1 : 0);
/** Stick from 0 (raised) to 1 (on the skin), e seconds after the stroke; before it (e < 0) the arm comes down */
export const swing = e => (e < -.16 || e > .3 ? 0 : e < 0 ? 1 + e / .16 : Math.max(0, 1 - e / .3));
