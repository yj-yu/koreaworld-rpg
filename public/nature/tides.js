// The tide of the Korean seas: metres above the mean sea level at any place and time.
//   Seven partial tides at 14 ports (public/data/nature/tides.json, scripts/fit-tides.mjs), each with its amplitude and phase. Between ports they are blended by distance.
//   Wind, air pressure, shallow water waves of the tide and the course of the year in sea level are left out. Not for navigation.
const { PI, cos, sin, hypot, atan2 } = Math;
const RAD = PI / 180;
export const PARTS = ['M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'P1'];
const J2000 = Date.UTC(2000, 0, 1, 12);

/** Mean longitudes in degrees: moon, sun, perigee of the moon, its ascending node (Meeus, Astronomical Algorithms, chapters 25 and 47) */
function longitudes(ms) {
  const T = (ms - J2000) / 864e5 / 36525;
  return { s: 218.3164477 + 481267.88123421 * T, h: 280.46646 + 36000.76983 * T, p: 83.3532465 + 4069.0137287 * T, N: 125.04452 - 1934.136261 * T };
}
/** Phase in degrees and strength of every partial tide at a moment, as over the equator in an ideal ocean. The node of the moon turns in 18.6 years and changes both */
export function argument(ms) {
  return harmonics(ms, null);
}

function component(part, angle, strength) {
  return part[0] * strength * cos((angle - part[1]) * RAD);
}

// Forecasts need only the sum. Keep the named pairs for the fitting tool
// without allocating seven pairs and a lookup table at every sample.
function harmonics(ms, parts) {
  const { s, h, p, N } = longitudes(ms);
  const t = (ms % 864e5 + 864e5) % 864e5 / 24e4; // degrees the earth has turned since midnight UTC
  const n = N * RAD;
  const sn = sin(n), cn = cos(n);
  const moon = 1 - .037 * cn, shift = -2.1 * sn;
  const m2 = 2 * t - 2 * s + 2 * h + shift;
  const n2 = 2 * t - 3 * s + 2 * h + p + shift;
  const k2 = 2 * t + 2 * h - 17.7 * sn, k2Strength = 1.024 + .286 * cn;
  const k1 = t + h + 90 - 8.9 * sn, k1Strength = 1.006 + .115 * cn;
  const o1 = t - 2 * s + h + 270 + 10.8 * sn, o1Strength = 1.009 + .187 * cn;
  const p1 = t - h + 270;
  if (!parts) return {
    M2: [m2, moon], S2: [2 * t, 1], N2: [n2, moon],
    K2: [k2, k2Strength], K1: [k1, k1Strength],
    O1: [o1, o1Strength], P1: [p1, 1],
  };
  return component(parts[0], m2, moon)
    + component(parts[1], 2 * t, 1)
    + component(parts[2], n2, moon)
    + component(parts[3], k2, k2Strength)
    + component(parts[4], k1, k1Strength)
    + component(parts[5], o1, o1Strength)
    + component(parts[6], p1, 1);
}
/** Level for a list of [amplitude, phase] in the order of PARTS, in the unit of the amplitudes */
export function level(parts, ms) {
  return harmonics(ms, parts);
}
/** Partial tides of a place, from the three nearest ports. Weights fall with the third power of the distance, so a port keeps its own */
export function between(ports, lat, lon) {
  const near = ports.map(q => ({ q, d: hypot((q.lat - lat) * 111, (q.lon - lon) * 88) + .5 })).sort((a, b) => a.d - b.d).slice(0, 3);
  const all = near.reduce((n, { d }) => n + d ** -3, 0);
  return PARTS.map((_, i) => {
    let x = 0;
    let y = 0;
    for (const { q, d } of near) {
      const w = d ** -3 / all;
      x += w * q.parts[i][0] * cos(q.parts[i][1] * RAD);
      y += w * q.parts[i][0] * sin(q.parts[i][1] * RAD);
    }
    return [hypot(x, y), (atan2(y, x) / RAD + 360) % 360];
  });
}
/** Half of the largest range: the four main tides together, the way the Korean chart datum is defined */
export const reach = parts => parts[0][0] + parts[1][0] + parts[4][0] + parts[5][0];
/** { level, high, share, rising }: metres above mean sea level, metres of the highest water, 0 at the lowest to 1 at the highest water, whether it comes in */
export function tideAt(ports, lat, lon, ms) {
  const parts = between(ports, lat, lon);
  const high = reach(parts);
  const now = level(parts, ms);
  return { level: now, high, share: Math.max(0, Math.min(1, .5 + now / high / 2)), rising: level(parts, ms + 6e4) > now };
}
// The same uninterrupted scan supplies both forms of the forecast.
function scanTurns(parts, from, to, nextOnly) {
  const out = nextOnly ? null : [];
  const step = 6e5;
  if (!(from < to)) return out;
  // Use one UTC grid for all queries. A fitted vertex is at most half
  // a step from its centre, including across local midnight.
  const first = Math.ceil((from - step / 2) / step) * step;
  let a = level(parts, first - step);
  let b = level(parts, first);
  for (let t = first; t - step / 2 < to; t += step) {
    const c = level(parts, t + step);
    // If two adjacent readings tie, use the earlier centre only.
    if ((a < b && b >= c) || (a > b && b <= c)) {
      const curve = a - 2 * b + c;
      const ms = t + step * (a - c) / curve / 2;
      if (ms >= from && ms < to && (!nextOnly || ms > from)) {
        const turn = { ms, level: level(parts, ms), high: curve < 0 };
        if (nextOnly) return turn;
        out.push(turn);
      }
    }
    a = b;
    b = c;
  }
  return out;
}

/** High and low waters in [from, to): [{ ms, level, high }] */
export function turns(parts, from, to) {
  return scanTurns(parts, from, to, false);
}

/** First predicted high or low water strictly between from and to, or null. */
export function nextTurn(parts, from, to) {
  return scanTurns(parts, from, to, true);
}
let ports = null;
/** The ports of public/data/nature/tides.json, read once. null while they cannot be read */
export function tidePorts(json) {
  ports ||= json('nature/tides.json').then(d => d.ports).catch(() => { ports = null; return null; });
  return ports;
}
