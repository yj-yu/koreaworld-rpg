// Shared loading interval, safety bars and swing with no route data.
const { sin, min, max, PI, sqrt } = Math;
export const G = 9.81, STAY = 24; // metres per second squared; seconds between two runs for getting on and off
export const ease = k => (k = max(0, min(1, k)), k * k * (3 - 2 * k));
export const ramp = (t, up, end, down) => ease(t / up) * ease((end - t) / down);
export const OPEN = 10, CLOSE = 22;
export const opened = h => h >= OPEN && h < CLOSE;
/** How far the shoulder bars are up, 0 to 1: they open when a ride has come to rest and close before the next one */
export const raised = s => (s.on ? 0 : ease(min(s.left - 2, (s.shut || s.own ? STAY : STAY - s.left)) / 1.2));

// Great swing: a 22 m pendulum pushed up to 60 degrees each way while its disc turns.
const ARM = 22.5, TOP = PI / 3, BEAT = 2 * PI * sqrt(ARM / G) * (1 + TOP * TOP / 16);
export const SWING = BEAT * 8;
export function swing(t) {
  const T = SWING, k = t <= 0 || t >= T ? 0 : ramp(t, 28, T, 24);
  const on = 8, w = 2 * PI * 6 / (T - on), u = max(0, min(T, t)); // the disc runs up, turns evenly, runs down and ends where it began
  const turn = w * (u < on ? u * u / on / 2 : u < T - on ? u - on / 2 : T - on - (T - u) ** 2 / on / 2);
  return { a: TOP * k * sin(2 * PI * u / BEAT), turn };
}
