// How the rides of Magic Island move: plain functions of the seconds since the start, so everybody sees the same ride at the same time.
// Heights and seat counts follow the models, which follow photographs. Times, swing angle and turning speeds are ESTIMATES chosen to keep
// the pull on a rider believable: free fall in the drop tower, a pendulum of the real length in the swing.
const { sin, cos, min, max, PI, sqrt, abs, atan2 } = Math;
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

export const LENGTH = { drop: DROP.up + DROP.hold + DROP.fall + BRAKE + 4.5, swing: BEAT * 8, bungee: LEGS.reduce((a, b) => a + b, 0) + .5, chairs: 75, spin: 72 };
const KINDS = Object.keys(LENGTH);
/** Where a ride is in its day: { on, t } seconds into the run, or { on: false, left } seconds until the next one */
export function stage(kind, now) {
  const D = LENGTH[kind], u = (((now + KINDS.indexOf(kind) * 31) % (D + STAY)) + D + STAY) % (D + STAY);
  return u < STAY ? { on: false, t: 0, left: STAY - u } : { on: true, t: u - STAY, left: D + STAY - u };
}
/** How far the shoulder bars are up, 0 to 1: they open when a ride has come to rest and close before the next one */
export const raised = s => (s.on ? 0 : ease(min(s.left - 2, (s.shut || s.own ? STAY : STAY - s.left)) / 1.2));
/** Day ticket in won, spring 2026 list price: grown-ups, teens, children, and cheaper from 16:00 */
export const fare = (age, hour) => (hour >= 16 ? [39000, 47000, 55000] : [50000, 58000, 67000])[age < 13 ? 0 : age < 19 ? 1 : 2];
export const OPEN = 10, CLOSE = 22;
export const opened = h => h >= OPEN && h < CLOSE;
