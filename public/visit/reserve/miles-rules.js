// The rules of the MILES exercise in the mock town (시가지 교장). Nobody is hurt: a rifle sends an invisible laser, the receivers on
// helmet and vest answer it, and a small computer says 경상, 중상 or 사망. No THREE and no DOM: tests/reserve-miles.mjs runs it.
//
// From public reports: two squads of ten (전북도민일보 2023, 남원), 120 laser rounds in a magazine with a computer in it, single shots or
// bursts, the three verdicts, and a win by putting the other squad out or taking its flag (노컷뉴스 2022-05-30).
// ESTIMATES: which part of the body gives which verdict, how well trainees shoot, how long a bout and the holding of the flag take.
const { floor, imul, hypot, max, min, abs, round } = Math;

export const SQUAD = 10, ROUNDS = 120;
export const BLUE = 0, RED = 1;
export const RULE = { brief: 20, bout: 360, flagR: 1.9, clearR: 6, flagHold: 8, range: 90, rate: .1, lights: 2, slow: .7 };
export const FINE = 0, LIGHT = 1, SERIOUS = 2, DEAD = 3;
export const sideOf = slot => slot < SQUAD ? BLUE : RED;

/** 0 to 1, the same on every device for the same numbers */
export function lot(seed, a = 0, b = 0, c = 0) {
  let h = imul(seed ^ 0x9e3779b9, 0x85ebca6b); for (const v of [a, b, c]) { h ^= v + 0x9e3779b9 + (h << 6) + (h >>> 2); h = imul(h ^ h >>> 15, 0x2c1b3c6d); }
  h = imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296;
}

/** What the computer on the vest says about one hit. zone: 'head' | 'body' | 'limb'. lights: light wounds so far */
export function verdict(zone, r, lights = 0) {
  const v = zone === 'head' ? DEAD : zone === 'body' ? r < .55 ? DEAD : r < .85 ? SERIOUS : LIGHT : r < .65 ? LIGHT : SERIOUS;
  return v === LIGHT && lights + 1 >= RULE.lights ? SERIOUS : v;
}
/** The part of the body a hit lands on when nobody has aimed at it in this very game: about the area each part shows */
export const zoneOf = r => r < .1 ? 'head' : r < .6 ? 'body' : 'limb';

// ---- where a laser passes a body: a ball for the head, upright bars for trunk and legs. y counts from the feet ----
export const SHAPE = { up: { eye: 1.5, head: 1.6, trunk: [.95, 1.38], legs: [.12, .85] }, low: { eye: 1.02, head: 1.12, trunk: [.5, .9], legs: [.1, .42] } };
/** ray: { x, y, z, dx, dy, dz } with a direction of length 1. Returns { t, zone } or null */
export function hitBody(ray, p, low = false, wide = 1) {
  const S = low ? SHAPE.low : SHAPE.up; let best = null;
  const bar = (y0, y1, r, zone) => {
    // nearest approach in plan, then the height there
    const a = ray.dx * ray.dx + ray.dz * ray.dz; if (a < 1e-6) return; const t = ((p.x - ray.x) * ray.dx + (p.z - ray.z) * ray.dz) / a; if (t < 0) return;
    const d = hypot(ray.x + ray.dx * t - p.x, ray.z + ray.dz * t - p.z), y = ray.y + ray.dy * t - p.y, over = max(0, y0 - y, y - y1);
    if (hypot(d, over) < r * wide && (!best || t < best.t - .05)) best = { t, zone };
  };
  bar(S.head, S.head, .13, 'head'); bar(...S.trunk, .23, 'body'); bar(...S.legs, .17, 'limb'); return best;
}

// ---- walls: { pts: [x, z, ...] a convex outline, low, top } in metres of the world ----
const WIDE = .5;
export function createWorld(walls) {
  const W = walls.map(({ pts, low = -1e9, top }) => {
    const n = pts.length / 2, e = []; let area = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; x0 = min(x0, pts[i * 2]); x1 = max(x1, pts[i * 2]); z0 = min(z0, pts[i * 2 + 1]); z1 = max(z1, pts[i * 2 + 1]); }
    const s = area > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = pts[j * 2] - pts[i * 2], ez = pts[j * 2 + 1] - pts[i * 2 + 1], l = hypot(ex, ez); if (l < 1e-6) continue; const nx = ez / l * s, nz = -ex / l * s; e.push(nx, nz, nx * pts[i * 2] + nz * pts[i * 2 + 1]); }
    return { e, low, top, x0, x1, z0, z1 };
  });
  /** How far along a -> b (0 to 1) the first wall stands, 2 when nothing is in the way */
  function ray(a, b) {
    let best = 2; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, x0 = min(a.x, b.x), x1 = max(a.x, b.x), z0 = min(a.z, b.z), z1 = max(a.z, b.z);
    for (const w of W) {
      if (w.x1 < x0 || w.x0 > x1 || w.z1 < z0 || w.z0 > z1) continue; let t0 = 0, t1 = min(1, best);
      const cut = (o, d) => { if (abs(d) < 1e-9) { if (o > 0) t1 = -1; } else if (d > 0) t1 = min(t1, -o / d); else t0 = max(t0, -o / d); };          // stays where o + d t <= 0
      cut(w.low - a.y, -dy); cut(a.y - w.top, dy); for (let i = 0; i < w.e.length && t0 <= t1; i += 3) cut(w.e[i] * a.x + w.e[i + 1] * a.z - w.e[i + 2], w.e[i] * dx + w.e[i + 1] * dz);
      if (t0 <= t1) best = t0;
    }
    return best;
  }
  const clear = (a, b) => ray(a, b) > 1, to = { x: 0, y: 0, z: 0 }, see = (a, x, y, z) => { to.x = x; to.y = y; to.z = z; return clear(a, to); };
  /** True when nothing of somebody who stands at p shows from `eye`, with half a metre to spare on both sides, nor their shadow. sun: { x, y, z } towards the sun, or null */
  function hides(eye, p, sun) {
    const dx = p.x - eye.x, dz = p.z - eye.z, l = hypot(dx, dz) || 1, u = -dz / l * WIDE, v = dx / l * WIDE;
    for (const h of [1.9, 1, .15]) for (const k of [0, 1, -1]) if (see(eye, p.x + u * k, p.y + h, p.z + v * k)) return false;
    if (sun?.y > .02) { const long = min(1.9 / sun.y, 30); for (const f of [.25, .5, .75, 1]) for (const k of [0, 1, -1]) if (see(eye, p.x - sun.x * long * f + u * k, p.y + .05, p.z - sun.z * long * f + v * k)) return false; }
    return true;
  }
  return { walls: W, ray, clear, hides };
}

// ---- what other players receive, in one word of the look they already send (online/univ-online.js), at most 14 letters ----
// ml, slot, state * 2 + low, start (two letters), the ten and ten who are out (four), whom I hit last, how often I hit, how often I fired
const b36 = (n, w) => max(0, min(36 ** w - 1, n | 0)).toString(36).padStart(w, '0');
export const STEP = 10, TURN = 1296; // s
export const pack = m => 'ml' + b36(m.slot, 1) + b36(m.state * 2 + (m.low ? 1 : 0), 1) + b36(m.start % TURN, 2) + b36(m.down, 4) + b36(m.target ?? 35, 1) + b36(m.hits % 36, 1) + b36(m.shots % 36, 1);
export function unpack(s, now) {
  if (!/^ml[0-9a-j][0-7][0-9a-z]{9}$/.test(s || '')) return null; const n = (a, b) => parseInt(s.slice(a, b), 36), v = n(3, 4), k = floor(now / STEP);
  let start = k - k % TURN + n(4, 6); if (start - k > TURN / 2) start -= TURN; else if (k - start > TURN / 2) start += TURN;
  const target = n(10, 11); return { slot: n(2, 3), state: v >> 1, low: !!(v & 1), start, down: n(6, 10) & 0xfffff, target: target < 20 ? target : null, hits: n(11, 12), shots: n(12, 13) };
}
export const count = bits => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; };
export const clockText = s => { s = max(0, round(s)); return `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
