// How far a thing has come at each moment of its round: numbers at equal steps of time, from speeds, stops and what a machine or a car can do.
const { abs, ceil, max, min, sqrt } = Math;

/** From 0 to 1, starting and ending gently */
export const ease = t => {
  const k = max(0, min(1, t));
  return k * k * (3 - 2 * k);
};

/** Values between keys [[seconds, a, b, ...], ...], gently from one to the next */
export function keyed(keys, t) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const [a, b] = [keys[i - 1], keys[i]];
  const k = ease((t - a[0]) / (b[0] - a[0] || 1));
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
}

/** f at n + 1 moments from 0 to `cycle` */
export const sample = (cycle, n, f) => Array.from({ length: n + 1 }, (_, i) => f(cycle * i / n, i));

/**
 * A run of a ride: it gathers speed over `up` seconds, turns, slows over `down` and stands for the rest of `cycle`. Share of the way at each second: f(t), from 0 to 1.
 */
export function run({ cycle, up, down, stand }) {
  const go = cycle - stand;
  const all = go - (up + down) / 2;
  return t => {
    if (t <= 0) return 0;
    if (t >= go) return 1;
    // the speed is an ease, so its integral has a closed form
    const part = (s, long) => { const k = s / long; return long * (k ** 3 - k ** 4 / 2); };
    if (t < up) return part(t, up) / all;
    if (t > go - down) return 1 - part(go - t, down) / all;
    return (t - up / 2) / all;
  };
}
/** Speed of that run as a share of its fastest */
export function speedOf({ cycle, up, down, stand }) {
  const go = cycle - stand;
  return t => min(ease(t / up), ease((go - t) / down));
}

/**
 * Seconds at each point of a way whose points are `step` metres apart. limit: m/s at each point, 0 where one stops. gain and brake in m/s2.
 * wait(i, t): seconds that one stands at point i when one comes there at t
 */
export function drive({ step, limit, gain, brake, wait = () => 0 }) {
  const n = limit.length;
  const v = limit.map(l => max(0, l));
  for (let i = 1; i < n; i++) v[i] = min(v[i], sqrt(v[i - 1] ** 2 + 2 * gain * step));
  for (let i = n - 2; i >= 0; i--) v[i] = min(v[i], sqrt(v[i + 1] ** 2 + 2 * brake * step));
  const out = [];
  let t = 0;
  for (let i = 0; i < n; i++) {
    if (i) t += 2 * step / max(.05, v[i] + v[i - 1]);
    const stop = v[i] === 0 ? wait(i, t) : 0;
    out.push({ t, leave: t += stop });
  }
  return { times: out, all: t, v };
}

/** Points of the way (with fractions) at equal steps of time. all: seconds of the whole round; one stands at the end until then */
export function placesAt({ times }, all, n) {
  const out = [];
  let i = 0;
  for (let k = 0; k <= n; k++) {
    const t = all * k / n;
    while (i < times.length - 1 && t >= times[i + 1].t) i++;
    const [a, b] = [times[i], times[i + 1]];
    out.push(!b || t <= a.leave ? i : i + min(1, (t - a.leave) / max(1e-6, b.t - a.leave)));
  }
  return out;
}

/** A list worked on in steps of `n`: yield* mapped(list, n, f) answers what list.map(f) would */
export function* mapped(list, n, f) {
  const out = [];
  for (const [i, v] of list.entries()) {
    out.push(f(v, i));
    if (i % n === n - 1) yield;
  }
  return out;
}

/** How many steps of time a round needs so that none is longer than `most` seconds */
export const stepsOf = (all, most) => max(2, ceil(all / most));

/** Slopes at the values of a clock so that it never overshoots: a thing that stands does stand. round: it goes on from its end as from its start */
export function slopes(u, round) {
  const n = u.length;
  const d = u.slice(1).map((v, i) => v - u[i]);
  const join = (a, b) => (a * b <= 0 ? 0 : 2 * a * b / (a + b));
  const end = round ? join(d[n - 2], d[0]) : null;
  return u.map((_, i) => {
    if (i === 0) return round ? end : abs(d[0]) < 1e-9 ? 0 : d[0];
    if (i === n - 1) return round ? end : abs(d[n - 2]) < 1e-9 ? 0 : d[n - 2];
    return join(d[i - 1], d[i]);
  });
}
