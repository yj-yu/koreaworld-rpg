// Who is on a beach at one moment, as places and poses. No page and no THREE, and the same answer for the same day and hour.
//   In season under the lifeguards: people under what is hired out, bathers inside the rope, walkers at the water's edge. In the evening some sit
//   on the sand. Out of season: walkers in the day's own clothes, and surfers in the months of the site.
//   How many come at which hour, and how many of them swim or lie down, are estimates.
import { hired, towers, rnd } from './line.js';
import { BED, DECK } from './pieces.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const curve = (h, P) => { for (let i = 1; i < P.length; i++) if (h < P[i][0]) { const [a, u] = P[i - 1], [b, v] = P[i]; return h < a ? 0 : u + (v - u) * (h - a) / (b - a); } return 0; };
const BATH = [[8, 0], [9, .14], [11, .5], [13, .85], [15, 1], [16.5, .8], [18, .35], [19, .1], [20, 0]], STROLL = [[5, 0], [6.5, .35], [9, .4], [15, .8], [18, 1], [20, .9], [22, .5], [24, .1]], EVENING = [[17, 0], [19, .7], [21, 1], [23, .5], [24, .2]];
/** How full a beach is, 0 to 1: bathers, walkers and those who sit on the sand in the evening */
export function crowd(site, { hour, open, duty, wild, weekend, month }) {
  const k = (site.people ?? .5) * (weekend ? 1 : .62), peak = month === 7 || month === 8 ? 1 : .5, dry = wild ? 0 : 1;
  return { bath: duty ? clamp(curve(hour, BATH) * k * peak * dry) : 0, walk: clamp(curve(hour, STROLL) * k * (open ? 1 : month < 3 || month > 11 ? .5 : .6) * (wild ? .12 : 1)), sit: open ? clamp(curve(hour, EVENING) * k * dry) : 0 };
}

/** Depth of the water some metres out, for people who stand in it (estimate: one in twelve to shoulder height) */
export const depthAt = out => Math.max(0, out) / 12;

/** Everybody: [{ id, kind, x, z, yaw, lift, s, d, seed, kid, deep }]. lift: height above the ground of the seat, or below 0 how deep they stand.
 *  Those with `v` move: metres a second along the shore between a and b (move() below) */
export function guests(site, shore, now) {
  const list = [], full = crowd(site, now), put = (kind, id, s, d, more = {}) => { const [x, z, ox, oz] = shore.at(s, d); list.push({ kind, id: `${site.id}-${id}`, x, z, yaw: Math.atan2(ox, oz), lift: 0, s, d, seed: Math.floor(rnd(s * 3 + 7, d * 3 + id.length) * 1e6), kid: false, ...more }); };
  if (full.bath > 0) {
    hired(site, shore).forEach((u, i) => {
      if (rnd(i, 91) > full.bath * .8) return; const c = Math.cos(u.yaw), s = Math.sin(u.yaw), turn = (rnd(i, 14) - .5) * .7;
      const at = (kind, k, x, z, more) => list.push({ kind, id: `${site.id}-u${i}${k}`, x: u.x + c * x + s * z, z: u.z + c * z - s * x, yaw: u.yaw, lift: 0, unit: i, s: u.s, d: u.d, seed: Math.floor(rnd(i, k + 40) * 1e6), kid: false, ...more });
      // one of the two is often in the water, so a unit seldom shows both
      if (u.kind === 'bed') { for (const k of [0, 1]) if (rnd(i, k + 20) < .62) at('lounge', k, k ? .72 : -.72, -.18, { lift: BED.seat }); }
      else { const n = 1 + (rnd(i, 30) < .55) + (rnd(i, 31) < .22), h = u.kind === 'platform' ? .335 : .03; for (let k = 0; k < n; k++) at(rnd(i, k + 24) < .22 && k < 2 ? 'lie' : 'sit', k, [-.45, .42, 0][k], [.25, .3, .85][k], { lift: h, yaw: u.yaw + turn * (k ? -1 : 1), kid: k === 2 }); }
    });
    (site.swim || []).forEach((w, r) => {
      const far = w.out || 60, n = Math.round((w.b - w.a) * .42 * full.bath);
      for (let i = 0; i < n; i++) {
        const q = rnd(i * 5 + r, 61), s = w.a + 3 + (w.b - w.a - 6) * rnd(i, 62 + r), kid = rnd(i, 64) < .24, near = Math.pow(rnd(i, 63 + r), 1.5);
        if (q < .36) put('ring', `r${r}.${i}`, s, 7 + near * (kid ? 9 : far - 16), { kid, top: far, turn: rnd(i, 65) * 6.28 });
        else if (q < .76) { const d = 1.5 + near * 10; put('wade', `w${r}.${i}`, s, d, { kid: kid && d < 6, lift: -depthAt(d), yaw: rnd(i, 66) * 6.28 }); }
        else if (q < .9) { const d = 14 + near * (far - 20), v = .45 + .3 * rnd(i, 67); put('swim', `s${r}.${i}`, s, d, { v, a: clamp(s - 14, w.a + 2, w.b - 2), b: clamp(s + 14, w.a + 2, w.b - 2), top: far, crawl: rnd(i, 68) < .3 }); }
        else put('tread', `t${r}.${i}`, s, 13 + near * (far - 20), { top: far, yaw: rnd(i, 66) * 6.28 });
      }
    });
    towers(site, shore).forEach((t, i) => list.push({ kind: 'guard', id: `${site.id}-g${i}`, x: t.x + Math.sin(t.yaw) * .4, z: t.z + Math.cos(t.yaw) * .4, yaw: t.yaw, lift: DECK, s: t.s, d: -9, seed: 40 + i, kid: false }));
  }
  const L = shore.length, w = Math.round(L / 1000 * 46 * full.walk);
  for (let i = 0; i < w; i++) { // couples and people on their own
    const s = rnd(i >> 1, 71) * L, pair = i % 2 && rnd(i >> 1, 72) < .6, own = i % 2 && !pair, q = own ? rnd(i, 73) * L : s, way = rnd(own ? i : i >> 1, 74) < .5 ? -1 : 1, v = way * (.85 + .4 * rnd(own ? i : i >> 1, 75));
    put('walk', `p${i}`, q, -(3 + 5 * rnd(own ? i : i >> 1, 76)) - (pair ? .75 : 0), { v, a: Math.max(8, q - 220), b: Math.min(L - 8, q + 220) });
  }
  const n = Math.round(L / 1000 * 60 * full.sit);
  for (let i = 0; i < n; i++) { const g = Math.floor(i / 2.4), first = g !== Math.floor((i - 1) / 2.4); put('sit', `e${i}`, 12 + rnd(g, 81) * (L - 24) + (first ? 0 : (i % 2 ? .8 : -.8)), -(9 + 16 * rnd(g, 82)), { lift: .01 }); }
  (site.surf || []).forEach((z, r) => {
    if (z.months && !z.months.includes(now.month) || now.hour < 7 || now.hour > 18.5 || now.wild && z.kind === 'sup') return; const n = Math.round((z.b - z.a) / 22 * (now.weekend ? 1 : .55));
    for (let i = 0; i < n; i++) { const s = z.a + (z.b - z.a) * rnd(i, 85 + r), sup = z.kind === 'sup', d = 30 + 34 * rnd(i, 86 + r); put(sup ? 'sup' : 'surf', `b${r}.${i}`, s, d, sup ? { top: 160, v: .7 * (rnd(i, 87) < .5 ? -1 : 1), a: Math.max(z.a, s - 40), b: Math.min(z.b, s + 40) } : { top: 160 }); }
  });
  return list;
}

/** Where somebody who moves is at a time in seconds: writes x, z and yaw into the guest */
export function move(g, shore, t) {
  if (!g.v || g.b - g.a < 1) return g; const L = g.b - g.a, v = Math.abs(g.v), q = (((g.v < 0 ? L + g.b - g.s : g.s - g.a) + v * t) % (2 * L) + 2 * L) % (2 * L), back = q > L, s = back ? g.a + 2 * L - q : g.a + q, [x, z, ox, oz] = shore.at(s, g.d), k = back ? -1 : 1;
  g.x = x; g.z = z; g.yaw = Math.atan2(oz * k, -ox * k); return g; // the line runs with the sea on its right
}
