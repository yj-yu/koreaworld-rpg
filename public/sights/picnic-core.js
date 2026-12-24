// Rules of a picnic at the Han River without any drawing (node test: tests/sights-picnic.mjs).
// Sourced: shade tents are allowed in the Hangang parks from 1 March to 30 November, 9:00 to 19:00 (June to August to 20:00), about 2 x 2 m,
//   mats all year (미래한강본부 notice 632, 2026); from 1 September to 30 November 2026 the evening was extended to 22:00 (the same notice, not
//   known to go on in later years). Food is handed over only at the delivery zones (notice 665, 17 places in 11 parks since September 2026).
// ESTIMATES: all prices and the deposit (near what visitors report for Yeouido and Ichon), opening hours of the shops, waiting times (about 40
//   minutes in life, one to two here), how a kite answers the wind.
import { createKite, TOP_H, DAY_H } from '../journey/kite-core.js';
const { min, max, hypot, abs, sin, cos, PI, round, floor } = Math;
export const DEPOSIT = 10000, KITE_WON = 5000, RENT_H = [10, 22], FAR = 150, WARN = 115, ZONE_MAX = 900, WAIT_S = 90;
export const SETS = { table: { won: 12000 }, tent: { won: 20000 }, warm: { won: 15000 } }; // mat and low table; with a pop-up tent; with a blanket
// from, to: hours in which the kitchens deliver. bites: how often one eats until all is gone. how: the movement of the hand
export const FOOD = {
  chicken: { icon: '🍗', won: 25000, from: 11, to: 24, bites: 7, how: 'snack' }, jjajang: { icon: '🍜', won: 18000, from: 11, to: 21, bites: 6, how: 'eat' },
  pizza: { icon: '🍕', won: 23000, from: 11, to: 23, bites: 6, how: 'snack' }, ramen: { icon: '🍜', won: 0, from: 0, to: 24, bites: 5, how: 'eat' },
};
const clamp = (v, a, b) => max(a, min(b, v));

/** hours of the day in which a tent may stand, or null: that month has none */
export function tentHours(month, year) { return month < 3 || month > 11 ? null : year === 2026 && month >= 9 ? [9, 22] : month >= 6 && month <= 8 ? [9, 20] : [9, 19]; }
export function tentNow(month, year, hour) { const h = tentHours(month, year); return h ? hour < h[0] || hour >= h[1] ? 'hours' : '' : 'season'; }
/** the three offers of the shop: what stands second depends on the season */
export const second = month => (tentHours(month, 0) ? 'tent' : 'warm');
export const rentOpen = h => h >= RENT_H[0] && h < RENT_H[1] - 1;
/** why no food can be ordered: '' | 'closed' | 'storm' */
export function orderStop(kind, h, mode = '') { const f = FOOD[kind]; return /storm|snow/.test(mode) ? 'storm' : h < f.from || h >= f.to ? 'closed' : ''; }
/** seconds until the rider is at the zone; rnd 0..1 */
export const eta = (metres, rnd) => round(55 + min(45, metres * .08) + rnd * 20);
/** beer is for people of 19 and older; age unknown: the player's own grown-up self */
export const drinkFor = age => (age > 0 && age < 19 ? 'cola' : 'beer');

export function createMeal(kind) { const f = FOOD[kind]; let n = f.bites; return { kind, how: f.how, get left() { return n; }, get share() { return n / f.bites; }, bite() { if (!n) return null; n--; return n ? n === f.bites >> 1 ? 'half' : 'more' : 'done'; }, set left(v) { n = clamp(v | 0, 0, f.bites); } }; }

/** hour of sunset in Seoul (KST), day of the year 1..366: good to about three minutes */
export function sunsetAt(day) { const g = 2 * PI / 365 * (day - 1 + .5), eq = 229.18 * (.000075 + .001868 * cos(g) - .032077 * sin(g) - .014615 * cos(2 * g) - .040849 * sin(2 * g)), d = .006918 - .399912 * cos(g) + .070257 * sin(g) - .006758 * cos(2 * g) + .000907 * sin(2 * g), la = 37.53 * PI / 180, w = Math.acos(cos(90.833 * PI / 180) / (cos(la) * cos(d)) - Math.tan(la) * Math.tan(d)) * 180 / PI; return (720 - 4 * (126.98 - w) - eq) / 60 + 9; }
export const dayOfYear = (t = Date.now()) => { const d = new Date(t + 324e5); return floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5); };
/** the red half hour: 25 minutes before to 15 after */
export const atSunset = (hour, day) => { const d = hour - sunsetAt(day); return d > -.42 && d < .25; };

export function pip(x, z, p) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }
/** outlines of han-parks.json in metres with a box round each. xz(lat, lon) -> [x, z] */
export function lawns(parks, xz) {
  const flat = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(...xz(r[i], r[i + 1])); return o; };
  return parks.map(p => { const o = p.o.map(flat), xs = o.flatMap(r => r.filter((_, i) => !(i & 1))), zs = o.flatMap(r => r.filter((_, i) => i & 1)); return { n: p.n.replace(/ ?한강공원/, ''), o, h: (p.h || []).map(flat), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) }; });
}
/** the park whose lawn (not a court, pool or car park) lies here, or null */
export function lawnAt(L, x, z) { for (const p of L) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.o.some(r => pip(x, z, r)) && !p.h.some(r => pip(x, z, r))) return p; return null; }
export function nearest(list, x, z) { let b = null, d = Infinity; for (const q of list) { const e = hypot(q.x - x, q.z - z); if (e < d) { d = e; b = q; } } return b && { q: b, d }; }
/** is the mat left behind? More than FAR away from it; with food to fetch (goal: the zone) more than FAR off the straight way there and back */
export function leftBehind(P, mat, goal) { const dx = goal ? goal.x - mat.x : 0, dz = goal ? goal.z - mat.z : 0, t = goal ? clamp(((P.x - mat.x) * dx + (P.z - mat.z) * dz) / (dx * dx + dz * dz || 1), 0, 1) : 0; return hypot(mat.x + dx * t - P.x, mat.z + dz * t - P.z) > FAR; }

/** why no kite can go up: '' | 'night' | 'rain' | 'storm' | 'calm' (running helps in a calm) */
export function kiteStop(hour, wind, wx = {}) { return hour < DAY_H[0] || hour >= DAY_H[1] ? 'night' : wx.wet || /rain|snow/.test(wx.mode || '') ? 'rain' : wx.mode === 'storm' || wind > 11 ? 'storm' : ''; }

// A kite in the air. kite-core.js keeps its rules (rising, lulls every few seconds in which the line must be pulled, falling); here come the wind,
// the run of the player, a lane of better wind that drifts from side to side and has to be followed with left and right, and the length of the line.
export const LINE = [9, 90];
export function createFlight(store, rnd = Math.random) {
  const core = createKite(store, rnd); let F = null;
  const lane = t => .34 * sin(t * .23 + F.a) + .22 * sin(t * .41 + F.b);
  return {
    core, get up() { return !!F; }, get f() { return F; },
    launch(now, place = 'han') { if (F || !core.launch(place, now)) return null; return F = { t0: now, t: 0, lift: 0, line: LINE[0], az: 0, vaz: 0, a: rnd() * 6, b: rnd() * 6, lane: 0, off: 0, best: 0, low: 0 }; },
    pull(now) { return F ? core.pull(now) : null; },
    get dip() { return !!core.kite?.dip; },
    // dt seconds, now in ms, wind and run in m/s, side -1..1 (right is +). Returns null or 'dip' | 'drop' | 'held' | 'fall'
    step(dt, now, wind, run, side) {
      if (!F) return null; const e = core.step(now)?.type; if (e === 'fall') { F = null; return 'fall'; }
      F.t += dt; F.lane = lane(F.t); F.vaz += (side * 1.1 - F.az * .22 - F.vaz * 1.9) * dt; F.az = clamp(F.az + F.vaz * dt, -.8, .8); F.off = F.lane - F.az;
      const air = clamp((wind + run - .9) / 3, 0, 1.15), goal = clamp(core.height(now) / TOP_H * air * (1.05 - .75 * clamp(abs(F.off) / .7, 0, 1)), 0, 1); F.lift += (goal - F.lift) * min(1, dt * (goal < F.lift ? .55 : .9));
      if (F.lift > .5) F.line += (F.lift - .5) * (1.6 + .35 * min(wind + run, 9)) * dt; else if (F.lift < .3) F.line -= 1.8 * dt; F.line = clamp(F.line, ...LINE); if (F.line > F.best) F.best = F.line;
      F.low = F.t > 6 && F.lift < .16 ? F.low + dt : 0; if (F.low > 3) { core.land(); F = null; return 'fall'; } return e && e !== 'fall' ? e : null;
    },
    /** height of the kite above the hand, degrees. Low enough to stay in the picture with the player (estimate: real ones stand steeper) */
    angle: () => (F ? (4 + 32 * F.lift) * PI / 180 : 0),
    land() { const f = F; F = null; core.land(); return f; },
  };
}
