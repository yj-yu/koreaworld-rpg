// How the rides of Magic Island move: plain functions of the seconds since the start, so everybody sees the same ride at the same time.
// Heights and seat counts follow the models, which follow photographs. Times, swing angle and turning speeds are ESTIMATES chosen to keep
// the pull on a rider believable: free fall in the drop tower, a pendulum of the real length in the swing.
import { WAY, OPEN as AIR, WET } from './boat-way.js';
import { RAIL } from './rail-way.js';
const { sin, cos, min, max, PI, sqrt, abs, atan2, hypot, floor } = Math;
export const G = 9.81, STAY = 24; // metres per second squared; seconds between two runs for getting on and off
const ease = k => (k = max(0, min(1, k)), k * k * (3 - 2 * k));
const ramp = (t, up, end, down) => ease(t / up) * ease((end - t) / down);

// Drop tower: a slow climb with one turn, a pause at the top, free fall, magnetic brakes.
const DROP = { h: 60, up: 42, hold: 4, fall: 2.6, low: 2 };
const V = G * DROP.fall, FELL = V * DROP.fall / 2, BRAKE = 2 * (DROP.h - FELL - DROP.low) / V;
const climb = t => (t < 3 ? t * t / 6 : t < DROP.up - 3 ? t - 1.5 : DROP.up - 3 - (DROP.up - t) ** 2 / 6) / (DROP.up - 3);
export function drop(t) {
  const { h, up, hold, fall, low } = DROP; let y = 0;
  if (t > 0) {
    const a = t - up - hold, b = a - fall, c = b - BRAKE;
    y = a < 0 ? h * climb(min(t, up)) : b < 0 ? h - G * a * a / 2 : c < 0 ? h - FELL - V * b + V / BRAKE * b * b / 2 : low * (1 - ease(c / 4));
  }
  return { y, turn: 2 * PI * ease(t / up) };
}
export const dropSpeed = V;

// Great swing: a 22 m pendulum pushed up to 60 degrees each way while its disc turns.
const ARM = 22.5, TOP = PI / 3, BEAT = 2 * PI * sqrt(ARM / G) * (1 + TOP * TOP / 16);
export function swing(t) {
  const T = LENGTH.swing, k = t <= 0 || t >= T ? 0 : ramp(t, 28, T, 24);
  const on = 8, w = 2 * PI * 6 / (T - on), u = max(0, min(T, t)); // the disc runs up, turns evenly, runs down and ends where it began
  const turn = w * (u < on ? u * u / on / 2 : u < T - on ? u - on / 2 : T - on - (T - u) ** 2 / on / 2);
  return { a: TOP * k * sin(2 * PI * u / BEAT), turn };
}

// Small drop tower: up, then down and up again in shorter and shorter leaps. Each leg is as fast as the pull on the seats allows.
const LEAPS = [0, 27, 27, 9, 20, 6, 14, 4, 9, 2, 0];
const LEGS = LEAPS.slice(1).map((b, i) => (b === LEAPS[i] ? 2.5 : i ? PI * sqrt(abs(b - LEAPS[i]) / 2 / (G * 1.2)) : 9));
export function bungee(t) {
  if (t <= 0) return { y: 0 };
  let i = 0; while (i < LEGS.length && t > LEGS[i]) t -= LEGS[i++];
  return { y: i === LEGS.length ? 0 : LEAPS[i] + (LEAPS[i + 1] - LEAPS[i]) * (1 - cos(PI * t / LEGS[i])) / 2 };
}

// Flying chairs: the chains lean out until the pull inwards fits the speed.
const SPIN = 2 * PI * 8 / (75 - 14), HANG = 4.7, CHAIR = 5.2;
export function chairs(t) {
  const T = LENGTH.chairs, up = 14, u = max(0, min(T, t));
  const w = SPIN * ramp(u, up, T, up), turn = SPIN * (u < up ? part(u / up) * up : u < T - up ? u - up / 2 : T - up - part((T - u) / up) * up);
  let lean = 0; for (let i = 0; i < 12; i++) lean = (lean + atan2(w * w * (CHAIR + HANG * sin(lean)), G)) / 2;
  return { turn, lean: w ? lean : 0, out: (CHAIR + HANG * sin(lean)) / CHAIR, drop: cos(lean) };
}
const part = k => k * k * k - k * k * k * k / 2; // area under ease() from 0 to k

// Turning disc on a half pipe: u runs from -1 to 1 along the track.
export function pipe(t) {
  const T = LENGTH.spin, u = max(0, min(T, t)), k = t <= 0 || t >= T ? 0 : ramp(t, 20, T, 16), on = 6, w = 2 * PI * 11 / (T - on);
  return { u: .84 * k * sin(2 * PI * u / 8), turn: w * (u < on ? u * u / on / 2 : u < T - on ? u - on / 2 : T - on - (T - u) ** 2 / on / 2) };
}

// Water ride: two boats half a round apart on one way (boat-way.js). Between two rows of the table the way is a smooth curve through both speeds.
const N = WAY.length - 1, ROUND = WAY[N][4], AHEAD = WAY.map((_, i) => { const a = WAY[(i % N + N - 1) % N], b = WAY[(i % N + 1) % N], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d); return d.map(v => v / l); });
const RATE = WAY.map((w, i) => (i && i < N ? [0, 1, 2, 3].map(k => (WAY[i + 1][k] - WAY[i - 1][k]) / (WAY[i + 1][4] - WAY[i - 1][4])) : [0, 0, 0, 0]));
const out = (t, a, b) => AIR.some(([s, e]) => t > s + a && t < e + b);
/** Where a boat is: p its place, f where its bow points, lean in radians (left is plus), v in metres a second, open: out of the rock, seen: its riders can be seen from outside, clear: far enough out for a camera behind it */
export function boat(t) {
  t = max(0, min(ROUND, t)); let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (WAY[m][4] <= t) a = m; else b = m; }
  const h = WAY[b][4] - WAY[a][4], k = (t - WAY[a][4]) / h, k2 = k * k, k3 = k2 * k, at = q => WAY[a][q] * (2 * k3 - 3 * k2 + 1) + WAY[b][q] * (3 * k2 - 2 * k3) + h * (RATE[a][q] * (k3 - 2 * k2 + k) + RATE[b][q] * (k3 - k2));
  const go = q => (WAY[a][q] - WAY[b][q]) * 6 * (k2 - k) / h + RATE[a][q] * (3 * k2 - 4 * k + 1) + RATE[b][q] * (3 * k2 - 2 * k), f = AHEAD[a].map((v, i) => v + (AHEAD[b][i] - v) * k), l = hypot(...f);
  return { p: [at(0), at(1), at(2)], f: f.map(v => v / l), lean: at(3), v: hypot(go(0), go(1), go(2)), open: out(t, 0, 0), seen: out(t, -.9, .9), clear: out(t, 1.4, -.2) };
}
export const wet = WET, BURSTS = 6;
/** The spray while a boat goes through the pond: burst i of drops that fly freely. null, or p where it left the water, f the way it went, t its age in seconds, k its strength from 0 to 1 */
export function spray(i, t) {
  const every = .2, round = every * BURSTS, n = floor((t - WET[0] - i * every) / round), born = WET[0] + i * every + n * round, age = t - born;
  if (n < 0 || born > WET[1]) return null; const b = boat(born); return { p: b.p, f: b.f, t: age, k: min(1, b.v / 11) };
}
/** The wave at the bow, from 0 to 1: it rises where the full trough begins and sinks with the speed of the boat */
export const wave = t => (t < WET[0] || t > WET[1] + 1.2 ? 0 : min(1, boat(t).v / 11) * ease((t - WET[0]) / .35) * ease((WET[1] + 1.2 - t) / 1.4));

// Monorail: from the wall of the indoor park round the island and back at the pace of the real one (10.5 km/h, open encyclopaedia). The station is indoors.
const RUN = [0]; for (let i = 1; i < RAIL.length; i++) RUN.push(RUN[i - 1] + hypot(...RAIL[i].map((v, k) => v - RAIL[i - 1][k])));
export const PACE = 2.9, CARS = 3, CAR = 4.75, BEAM = RUN[RUN.length - 1];
const GAIN = .4, IN = 3, GO = BEAM + (CARS - 1) * CAR - 2 * IN, UP = PACE / GAIN, TOUR = GO / PACE + UP;
const point = s => { let a = 0, b = RUN.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (RUN[m] <= s) a = m; else b = m; } const k = (s - RUN[a]) / (RUN[b] - RUN[a]); return RAIL[a].map((v, i) => v + (RAIL[b][i] - v) * k); };
/** Car i of a train: p its place on the beam, f where it points, v in metres a second, open: outside the building. Its two bogies stand on the beam, so it follows every bend. */
export function rail(t, i = 0) {
  t = max(0, min(TOUR, t)); const s = IN - i * CAR + (t < UP ? GAIN * t * t / 2 : t < TOUR - UP ? PACE * (t - UP / 2) : GO - GAIN * (TOUR - t) ** 2 / 2), a = point(s - 1.4), b = point(s + 1.4), d = b.map((v, k) => v - a[k]), l = hypot(...d);
  return { p: a.map((v, k) => (v + b[k]) / 2), f: d.map(v => v / l), lean: 0, v: GAIN * min(t, UP, TOUR - t), open: s > IN - 1 && s < BEAM - IN + 1 };
}

export const LENGTH = { drop: DROP.up + DROP.hold + DROP.fall + BRAKE + 4.5, swing: BEAT * 8, bungee: LEGS.reduce((a, b) => a + b, 0) + .5, chairs: 75, spin: 72, boat: ROUND, boat2: ROUND, rail: TOUR, rail2: TOUR };
const SECOND = { boat2: 'boat', rail2: 'rail' }; // the other one of a pair is half a round behind
const KINDS = Object.keys(LENGTH);
/** Where a ride is in its day: { on, t } seconds into the run, or { on: false, left } seconds until the next one */
export function stage(kind, now) {
  const D = LENGTH[kind], u = (((now + (SECOND[kind] ? KINDS.indexOf(SECOND[kind]) * 31 + (D + STAY) / 2 : KINDS.indexOf(kind) * 31)) % (D + STAY)) + D + STAY) % (D + STAY);
  return u < STAY ? { on: false, t: 0, left: STAY - u } : { on: true, t: u - STAY, left: D + STAY - u };
}
/** How far the shoulder bars are up, 0 to 1: they open when a ride has come to rest and close before the next one */
export const raised = s => (s.on ? 0 : ease(min(s.left - 2, (s.shut || s.own ? STAY : STAY - s.left)) / 1.2));
/** Day ticket in won, spring 2026 list price: grown-ups, teens, children, and cheaper from 16:00 */
export const fare = (age, hour) => (hour >= 16 ? [39000, 47000, 55000] : [50000, 58000, 67000])[age < 13 ? 0 : age < 19 ? 1 : 2];
export const OPEN = 10, CLOSE = 22;
export const opened = h => h >= OPEN && h < CLOSE;
