// Shared by the three areas of the planned Pangyo 3rd Techno Valley: where the lots lie, and the parts all its blocks have in common.
// Everything follows the bird's-eye view that GH published in 2025 (looked at, not copied) and is a plan, not a finished building.
import { fin, lathe, along, roofSurface, offset, groundSpan, GLASS, GLOW } from '../../site.mjs';
import { deck, rail, columns } from '../../facades.mjs';
import { climb } from '../east/kit.mjs';

const frame = ([x, z], [a, b], [c, d]) => (s, t) => [+(x + s * a + t * c).toFixed(2), +(z + s * b + t * d).toFixed(2)];
/** Lots 1-3 and 2: s runs along the Gyeongbu Expressway from its bridge, t away from it. New Dallaenae-ro lies at t 125 to 145. */
export const N = frame([9296, 16612], [.6277, .7784], [-.7784, .6277]);
/** Lots 1-1 and 1-2: u runs along the side street from its crossing with Dallaenae-ro, v away from it. */
export const W = frame([9532, 17122], [-.542, .8404], [-.8404, -.542]);
export const box = (f, s0, s1, t0, t1) => [f(s0, t0), f(s1, t0), f(s1, t1), f(s0, t1)];
/** Upper level of the podium in metres above sea level: one walkway joins all lots. Two storeys of ten lie below it. */
export const DECK = 80, H = 4.4;
export const WHITE = 0xeceeee, DARK = 0x33302d, PAVE = 0xb9b6ae, WOOD = 0xa88762;

/** Office wall: dark glass in a fine grid behind white blades over the full height. */
export function blades(a, e, { y0, floors, h = H, bay = 4.1, proud = .75, wide = .38, lit = .16, glass = 0x38434b }) {
  const lo = a.up(y0), hi = lo + floors * h, n = Math.max(1, Math.round(e.len / bay)), w = e.len / n;
  e.quad(a.b, 0, e.len, lo, hi, 0, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h; e.quad(a.b, 0, e.len, y - .22, y + .3, .04, 0x5b5f61);
    for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, c * w + .25, (c + 1) * w - .25, y + .35, y + h - .3, .03, 0x6a7376, GLOW);
    e.quad(a.d, 0, e.len, y + 1.35, y + 1.41, .05, 0x8b9194);
  }
  for (let c = 0; c <= n; c++) { const s = Math.min(e.len - wide / 2, Math.max(wide / 2, c * w)); fin(a.b, e, s - wide / 2, s + wide / 2, lo, hi, 0, proud, WHITE); }
  for (let c = 0; c < n; c++) for (const k of [1 / 3, 2 / 3]) e.quad(a.d, (c + k) * w - .04, (c + k) * w + .04, lo, hi, .06, 0x8b9194);
}
/** Terrace wall: every floor plate runs out past the glass, some a little further than others. */
export function terraces(a, e, { y0, floors, h = H, back = 1.7, lit = .22 }) {
  const lo = a.up(y0), hi = lo + floors * h, n = Math.max(1, Math.round(e.len / 3)), w = e.len / n;
  e.quad(a.b, 0, e.len, lo, hi, -back, 0x4d4a47, GLASS);
  for (let f = 0; f <= floors; f++) {
    const y = lo + f * h; fin(a.b, e, 0, e.len, y - .45, y + .1, -back, 0, WHITE);
    if (f === floors) break;
    const s = a.rnd() * e.len * .4, t = Math.min(e.len, s + e.len * (.35 + a.rnd() * .25)); fin(a.b, e, s, t, y - .45, y + .75, 0, .7, WHITE);
    for (let c = 0; c < n; c++) if (a.rnd() < lit) e.quad(a.b, c * w + .12, (c + 1) * w - .12, y + .15, y + h - .55, -back + .03, 0x7d7566, GLOW);
    rail(a, [e.p(.1, y + .1, -.12), e.p(e.len - .1, y + .1, -.12)], { h: 1.05, gap: 3, bars: 2, hex: 0xd7dada });
  }
  for (let c = 1; c < n; c++) e.quad(a.d, c * w - .05, c * w + .05, lo, hi, -back + .05, 0x2c2a28);
}
/** The roof all blocks share: white slats in rings inside each other over a dark roof, a rim, and solar panels in the opening. */
export function crown(a, ring, y, { rings = 6, step = 2.7, slat = 1.5, rim = 1.3, out = .8, solar = true } = {}) {
  const edge = offset(ring, out), Y = a.up(y);
  a.cap(edge, y - .12, y - .1);
  a.slab(edge, y - .1, DARK); a.slab(edge, y - .12, WHITE, { down: true });
  a.walls(edge, e => { e.quad(a.b, 0, e.len, Y - .12, Y + rim, 0, WHITE); });
  for (let i = 0; i < rings; i++) {
    const o = a.ring(offset(edge, -i * step)), n = a.ring(offset(edge, -i * step - slat)), k = Y + rim - i * .07;
    o.forEach((p, j) => {
      const q = o[(j + 1) % 4], r = n[(j + 1) % 4], s = n[j];
      roofSurface(a.b, [p, q, r, s], Y - .1, k);
      a.b.pushQuad(0, [p[0], k, p[1]], [q[0], k, q[1]], [r[0], k, r[1]], [s[0], k, s[1]], i % 2 ? 0xdfe2e3 : WHITE, [0, 1, 0]);
    });
    if (i < rings - 1) a.walls(offset(edge, -i * step - slat), e => e.quad(a.d, 0, e.len, k - .35, k, 0, 0xc7cbcc));
  }
  const inner = offset(edge, -rings * step - .6), pit = Y + .55; a.slab(inner, y + .5, 0x6f665c); a.walls(inner, e => e.quad(a.b, 0, e.len, Y - .1, Y + .5, 0, 0x6f665c));
  a.cap(inner, y - .1, y + .5);
  if (!solar) return;
  const [p, q, r, s] = offset(inner, -2.2), g = (u, v) => { const m = along(p, q, u), n = along(s, r, u), [x, z] = a.at(along(m, n, v)); return [x, pit + .5, z]; };
  a.cap([p, q, r, s], y + .5, y + 1.05);
  a.b.pushQuad(0, g(0, 0), g(1, 0), g(1, 1), g(0, 1), 0x2c4468, [0, 1, 0]);
  for (let i = 0; i <= 9; i++) for (const f of [t => g(i / 9, t), t => g(t, i / 9)]) { const m = f(0), n = f(1), l = Math.hypot(n[0] - m[0], n[2] - m[2]), dx = -(n[2] - m[2]) / l * .06, dz = (n[0] - m[0]) / l * .06; a.d.pushQuad(0, [m[0] - dx, m[1] + .03, m[2] - dz], [n[0] - dx, n[1] + .03, n[2] - dz], [n[0] + dx, n[1] + .03, n[2] + dz], [m[0] + dx, m[1] + .03, m[2] + dz], 0xa9bccb, [0, 1, 0]); }
}
/** Straight covered walkway on white columns between two world points. `gaps` are the parts t of its length without a column (roads, stream). */
export function skywalk(a, from, to, y0, y1, { width = 6, posts = [] } = {}) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), at = (t, o, h) => { const [x, z] = a.at(along(from, to, t, o)); return [x, a.up(y0 + (y1 - y0) * t) + h, z]; }, w = width / 2;
  const plate = (h, half, hex, up, t0 = 0, t1 = 1) => a.b.pushQuad(0, at(t0, -half, h), at(t1, -half, h), at(t1, half, h), at(t0, half, h), hex, [0, up, 0]);
  plate(0, w, PAVE, 1); plate(-.95, w, 0xd5d8d8, -1); plate(3.55, w + .5, 0xa7adb0, 1); plate(3.25, w + .5, 0xe3e5e5, -1);
  for (const s of [-1, 1]) {
    const e = along(from, to, 0, s), c = along(from, to, 0), n = [e[0] - c[0], 0, e[1] - c[1]], strip = (b, half, h0, h1, hex, bucket = 0) => b.pushQuad(bucket, at(0, s * half, h0), at(0, s * half, h1), at(1, s * half, h1), at(1, s * half, h0), hex, n);
    strip(a.b, w, -.95, .12, WHITE); strip(a.b, w + .5, 3.25, 3.55, WHITE); strip(a.b, w - .08, .12, 1.15, 0x8fa8b2, GLASS); strip(a.d, w - .05, 1.12, 1.2, 0xe0e3e3);
    const k = Math.round(l / 6); for (let i = 0; i <= k; i++) a.b.pushQuad(0, at(Math.max(0, i / k - .1 / l), s * (w - .1), 0), at(Math.max(0, i / k - .1 / l), s * (w - .1), 3.3), at(Math.min(1, i / k + .1 / l), s * (w - .1), 3.3), at(Math.min(1, i / k + .1 / l), s * (w - .1), 0), WHITE, n);
  }
  for (const t of posts) columns(a, [along(from, to, t, 1.7), along(from, to, t, -1.7)], a.ground(...along(from, to, t)) - 1, y0 + (y1 - y0) * t - .95, .42, WHITE);
  // The canopy stands clear of the walkable ramp. Approaching from
  // below still finds the deck. Landing from above meets the cover.
  const first = y0 >= y1 ? 0 : 1, last = 1 - first, r = w + .5;
  const cover = [at(first, -r, 0), at(first, r, 0), at(last, r, 0), at(last, -r, 0)];
  const fall = Math.abs(y1 - y0);
  roofSurface(a.b, cover.map(([x, , z]) => [x, z]), a.up(Math.min(y0, y1) + 3.25),
    a.up(Math.max(y0, y1) + 3.55), fall ? { fall: [fall, l] } : {});
  // Collision in short level pieces, the floor itself is one ramp.
  a.ramp(from, to, y0, y1, width); const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / .5));
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (y1 > y0 ? i : i + 1) / n; a.mass([along(from, to, i / n, w), along(from, to, (i + 1) / n, w), along(from, to, (i + 1) / n, -w), along(from, to, i / n, -w)], y - 1, y, WHITE, { open: true, box: false }); }
}
/** Podium front towards a street: a floor band half way up, white posts and glass doors at pavement height on top of deck()'s plain glass. */
export function front(a, from, to, top, { doors = 1, mid = 5.2, o = 0 } = {}) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(1, Math.round(l / 7.5));
  a.walls([from, to, along(from, to, 1, 1), along(from, to, 0, 1)], (e, i) => {
    if (i) return; // the other edges only close the ring
    const g = s => { const p = e.p(s, 0); return a.ground(p[0] + a.X, p[2] + a.Z); }, y = a.up(top - mid);
    fin(a.b, e, 0, l, y - .35, y + .35, -.6, .05 + o, WHITE);
    for (let c = 0; c <= n; c++) { const s = Math.min(l - .3, Math.max(.3, c * l / n)); fin(a.b, e, s - .22, s + .22, a.up(g(s) - 1), a.up(top) - .9, -.6, o, WHITE); }
    for (let k = 0; k < doors; k++) {
      const s = l * (k + .5) / doors, f = a.up(g(s)); if (y - f < 2.6) continue;
      fin(a.b, e, s - 3.4, s + 3.4, f + 2.9, f + 3.25, -.5, 1.9, WHITE); e.quad(a.b, s - 2.6, s + 2.6, f - .3, f + 2.75, -.5, 0x6b6a5c, GLOW);
      for (const t of [-2.6, -1.3, 0, 1.3, 2.6]) e.quad(a.d, s + t - .06, s + t + .06, f - .3, f + 2.75, -.46, DARK);
    }
  });
}
/** Stair from the pavement up to a deck, with a landing at its top so that nobody steps off the edge. */
export function ascent(a, from, to, y1, width = 4) {
  climb(a, from, to, a.ground(...from) - .3, y1, width);
  const k = 1 + 3.2 / Math.hypot(to[0] - from[0], to[1] - from[1]), w = width / 2, pad = [along(from, to, .995, w), along(from, to, k, w), along(from, to, k, -w), along(from, to, .995, -w)];
  deck(a, pad, y1, { floor: PAVE, front: false, skip: [3], handrail: false }); a.mass(pad, groundSpan(pad)[0] - 3, y1, PAVE, { box: false });
}
/** White sunshades with a table, seen all over the terraces of the bird's-eye view. */
export function shades(a, from, to, y, n) {
  for (let i = 0; i < n; i++) { const [x, z] = a.at(along(from, to, (i + .5) / n)); lathe(a.b, x, z, [[1.6, a.up(y) + 2.3], [.05, a.up(y) + 3]], 0xf3f3f0, { sides: 6 }); lathe(a.d, x, z, [[.05, a.up(y)], [.05, a.up(y) + 2.4]], 0xb9bdbd, { sides: 4 }); lathe(a.d, x, z, [[.5, a.up(y) + .7], [.01, a.up(y) + .74]], 0xd9d5cc, { sides: 6 }); }
}
/** Solid part of a block for the player and for the view from far away. */
export const solid = (a, ring, top, hex = 0xb4bbbf, low = groundSpan(ring)[0] - 3, roof = top) => a.mass(ring, low, top, hex, { roof });
