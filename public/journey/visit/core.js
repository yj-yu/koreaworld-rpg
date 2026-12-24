// The rules of what a visitor can do at the sights (no page, no THREE: tests/journey-visit.mjs runs them).
const { sin, cos, hypot, min, max, abs, floor, PI, atan2, exp } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** The site around a point, nearest first. sites: [{ id, x, z, r }] */
export function siteAt(sites, x, z, more = 0) { let b = null, bd = Infinity; for (const s of sites) { const d = hypot(s.x - x, s.z - z); if (d < s.r + more && d < bd) { b = s; bd = d; } } return b; }

// ---- the surf. d: metres from the edge of the water, out to sea. Slope and periods are estimates of a sand beach on a fair day.
export const WADE = { slope: .16, deep: 1.2, out: 7.5 };          // farther out than `out` the player swims (swim.js)
export const sinkAt = d => clamp(d * WADE.slope, 0, WADE.deep);
export const dragAt = depth => 1 - .55 * clamp(depth / 1.1, 0, 1);          // walking speed left in water up to the chest
export const WAVE = { from: 17, every: 7.6, speed: 2.9, set: 5 };
/** Wave n: h metres high. Every fifth is the big one of its set. */
export function waveOf(n) { const q = abs(sin(n * 12.9898 + 4.1) * 43758.5453) % 1; return { n, h: n % WAVE.set === WAVE.set - 1 ? .95 : .35 + .35 * q }; }
/** Where the crest of a wave is t seconds after it started: it slows down as the water gets shallow, and is gone at the edge (null) */
export function crestAt(t) { const d = WAVE.from * (1 - smoothOut(t * WAVE.speed / WAVE.from)); return t * WAVE.speed / WAVE.from >= 1.25 ? null : max(-1.6, d); }
const smoothOut = u => u < 1 ? u * (1.25 - .25 * u) : 1 + (u - 1) * .38;
/** The shove of a wave, m/s towards the beach, s seconds after its crest came by. Then the water runs back a little. */
export function shoveAt(h, s) { if (s < 0 || s > 2.4) return 0; return s < .9 ? 3.1 * h * (1 - s / .9) : -.5 * h * sin((s - .9) / 1.5 * PI); }
/** What a crest does to somebody. air: their feet are off the ground, and how high */
export function meet(h, depth, air) { if (depth < .08) return 'dry'; return air > h * .28 ? 'over' : 'hit'; }
export const SURF_GOALS = [[5, 20, 500], [12, 40, 1200], [25, 80, 3000]];          // in a row: xp, won
export const surfReward = run => SURF_GOALS.find(g => g[0] === run) || null;

// ---- waiting for the sun
export const RISE = { before: 26, after: 7, seconds: 34 };          // game minutes before and after, real seconds it takes
/** Hour of the clock, u of the wait gone (0..1). rise: minutes after midnight. It runs slower while the disc comes up. */
export function riseClock(rise, u) { u = clamp(u, 0, 1); const a = .62; return (rise + (u < a ? -RISE.before + (RISE.before - 1) * (u / a) : -1 + (RISE.after + 1) * (u - a) / (1 - a))) / 60; }
/** Compass bearing of the sunrise, degrees, for a day of the year (1..366) */
export function riseBearing(lat, day) { const dec = -23.44 * cos(2 * PI * (day + 10) / 365) * PI / 180; return Math.acos(clamp(sin(dec) / cos(lat * PI / 180), -1, 1)) * 180 / PI; }
/** Minutes to wait from hour h until the show begins */
export const waitTill = (rise, h) => { const s = ((rise - RISE.before) / 60 - h + 48) % 24; return Math.round(s * 60); };

// ---- arrows. Speeds of a light hire bow; the board of Korean archery is 2 m wide and 2.67 m high and leans back 15 degrees.
export const BOW = { v: 46, g: 9.81, air: .012, wind: .45, range: 30, board: { w: 2, h: 2.67, low: .25, circle: .5, cy: 1.35 }, arrows: 10, price: 2000 };
/** How hard the arrow goes: half drawn is weak, held too long the arms tremble */
export const power = s => clamp(s / 1.0, 0, 1);
export const tremble = s => .0012 + .010 * smooth((s - 2.6) / 4);
/** The lift the bow has over the line of sight so that a full draw without wind hits where one looks at `range` */
export function lift(range = BOW.range) { let a = 0; for (let i = 0; i < 12; i++) { const y = flight({ pitch: a, power: 1, wind: [0, 0], range }).y; a -= y / range; } return a; }
/** Flies an arrow along z: x to the right, y up from the eye. Returns where it crosses `range`, or { short } when it comes down first */
export function flight({ yaw = 0, pitch = 0, power: p = 1, wind = [0, 0], range = BOW.range, eye = 1.55, path = null }) {
  const v0 = BOW.v * (.45 + .55 * p), dt = 1 / 240; let x = 0, y = 0, z = 0, vx = v0 * cos(pitch) * sin(yaw), vy = v0 * sin(pitch), vz = v0 * cos(pitch) * cos(yaw), t = 0;
  while (t < 4) {
    const ax = wind[0] * BOW.wind, dz = -BOW.air * vz * vz * .1; vx += ax * dt; vy -= BOW.g * dt; vz += (dz + wind[1] * BOW.wind) * dt;
    const oz = z; x += vx * dt; y += vy * dt; z += vz * dt; t += dt; path?.push([x, y, z]);
    if (z >= range) { const k = (range - oz) / (z - oz); return { x: x - vx * dt * (1 - k), y: y - vy * dt * (1 - k), z: range, t }; }
    if (y < -eye) return { short: true, x, y, z, t };
  }
  return { short: true, x, y, z, t };
}
/** Points for a hit at u (right) and v (above the foot of the board) in metres: the red circle 3, its middle 5, the board 1 */
export function points(u, v) { const B = BOW.board; if (abs(u) > B.w / 2 || v < B.low || v > B.low + B.h) return 0; const r = hypot(u, v - B.cy); return r < .18 ? 5 : r < B.circle ? 3 : 1; }
/** What was wrong with an arrow, for the next one */
export function why(hit, u, v) { if (hit.short) return 'short'; const B = BOW.board; if (points(u, v) >= 3) return 'good'; const dy = v - B.cy; return abs(u) > abs(dy) ? (u > 0 ? 'right' : 'left') : dy > 0 ? 'high' : 'low'; }
export const archeryReward = total => total >= 30 ? [60, 3000] : total >= 18 ? [35, 1500] : total >= 8 ? [20, 500] : [8, 0];
/** Wind on the range, m/s: across and along. now in ms: it turns slowly, so that waiting for a lull is worth it */
export function windAt(now, k = 1) { const t = now / 1000; return [k * (1.9 * sin(t / 11) + .9 * sin(t / 4.3 + 1)), k * .8 * sin(t / 17 + 2)]; }

// ---- stamps
export const TOUR = { r: 5, xp: 6, won: 300, all: [80, 5000] };
export function tourState(stops, got) { const n = stops.filter(s => got[s.id]).length; return { n, of: stops.length, done: n === stops.length }; }
/** The next stop: the nearest without a stamp, so the walk may start at any gate */
export function nextStop(stops, got, x, z) { let b = null, bd = Infinity; for (const s of stops) { if (got[s.id]) continue; const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b && { stop: b, d: bd }; }

// ---- hanbok. Pieces are of public/people-packs; prices are an estimate of a hire for the afternoon.
export const HANBOK = { price: 15000, away: 3200 };
export const SETS = [
  { id: 'rose', name: { f: '다홍 치마 노랑 저고리', m: '남색 두루마기' }, f: ['#f0cf62', '#c23a4a'], m: ['#e9e2cc', '#7a8fa8', '#2f4a78'], coat: 1 },
  { id: 'jade', name: { f: '옥색 저고리 남색 치마', m: '옥색 저고리 회색 바지' }, f: ['#9fd0c0', '#27406f'], m: ['#cfe0d8', '#5d6b78', '#35675c'] },
  { id: 'plum', name: { f: '흰 저고리 자주 치마', m: '자주 두루마기' }, f: ['#f2ece2', '#7a2f5a'], m: ['#f0ebe0', '#8a7f70', '#5a2f4c'], coat: 1 },
  { id: 'spring', name: { f: '연분홍 저고리 하늘 치마', m: '연분홍 저고리 잿빛 바지' }, f: ['#f0b9c0', '#7fb0d6'], m: ['#f3e2da', '#6f7f8c', '#6f93b8'] },
];
/** What is worn: women jeogori and chima, men jeogori and baji, or a coat (durumagi) over a plain top */
export function hanbokWear(set, sex) { return sex === 'f' ? [['jeogori', set.f[0]], ['chima', set.f[1]]] : set.coat ? [['sweater', '#f1f0ec'], ['baji', set.m[1]], ['durumagi', set.m[2]]] : [['jeogori', set.m[0]], ['baji', set.m[1]]]; }

// ---- a stairway climbed against the clock: 148 steps, the plan of the stairs is a line of points
export const CLIMB = { steps: 148, off: 9, xp: 25, won: 800, quick: 45 };
/** How far along the line (0..1) the nearest point is, and how far away */
export function along(line, x, z) { let L = 0, b = { u: 0, d: Infinity }; const at = []; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = hypot(bx - ax, bz - az) || 1e-6, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l), 0, 1), d = hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); at.push([L + l * t, d]); L += l; } for (const [s, d] of at) if (d < b.d) b = { u: s / L, d }; return b; }

// ---- walking round a pagoda: clockwise as seen from above, the right shoulder towards it, three times
export const ROUND = { turns: 3, in: 2.5, out: 12, xp: 30, won: 0 };
/** Bearing step of a walker around (0, 0), radians, clockwise is positive. North is -z */
export const turned = (x0, z0, x1, z1) => { const d = atan2(x1, -z1) - atan2(x0, -z0); return atan2(sin(d), cos(d)); };

// ---- small stones on one another. Radii in metres, flat river stones (estimates).
export const STACK = { r: [.150, .130, .112, .096, .082, .070, .059], base: .20, flat: .34, sway: .15, wish: 5, lives: 3 };
/** Where the hand is over the middle of the tower, metres, t seconds after it took stone n: higher up it is less steady */
export const swayAt = (n, t) => STACK.sway * (.62 + .07 * n) * sin(t * (1.9 + .22 * n)) + .012 * sin(t * 7.3 + n);
/** The stone that cannot carry what is on it (-1: the rock below), or null when the tower stands. xs: middle of every stone */
export function gives(xs) { for (let i = xs.length - 2; i >= -1; i--) { let m = 0, c = 0; for (let j = i + 1; j < xs.length; j++) { const w = STACK.r[j] ** 3; m += w; c += w * xs[j]; } if (abs(c / m - (i < 0 ? 0 : xs[i])) > (i < 0 ? STACK.base : STACK.r[i]) * .56) return i; } return null; }
export const stackReward = n => n >= 7 ? [45, 1500] : n >= 5 ? [25, 700] : n >= 3 ? [10, 0] : [3, 0];
