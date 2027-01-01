// Two storey timber pavilion on crooked posts, field boulders and a small pine.
// Local frames: x along the front, z toward the front, y up.
import { addBox, addPolyFrustum, addStrut, tube, edge, mulberry32 } from '../leveled-kit.mjs';
import { C, giwaRoof, balustrade, outEdges, tone } from './timber.mjs';
import { P } from './temple.mjs';

/** Faceted natural boulder. rx, rz half sizes, top h above y; flat 0..1 cuts the crown. */
export function boulder(b, cx, cz, y, rx, rz, h, { hex = 0x8d887c, seed = 1, nu = 9, nv = 3, sink = .6, flat = .5, ledge = 0, turn = 0, rough = .16, moss = null } = {}) {
  const rng = mulberry32(seed), amp = Array.from({ length: nu }, () => 1 + (rng() - .5) * rough * 2), row = [], ct = Math.cos(turn), st = Math.sin(turn);
  for (let j = 0; j <= nv; j++) { const t = j / nv, r = j === nv ? flat : (1 - t ** 2.4) ** .5 * (1 - flat * .1) + flat * t ** 2.4 * .9;
    const s = ledge && j && j < nv ? 1 + (j % 2 ? ledge : -ledge) : 1;
    row.push(Array.from({ length: nu }, (_, i) => { const a = i / nu * Math.PI * 2, q = r * s * amp[i] * (1 + (rng() - .5) * rough), x = Math.cos(a) * rx * q, z = Math.sin(a) * rz * q; return [cx + x * ct + z * st, y - (j ? 0 : sink) + h * (j ? t : 0) + (j && j < nv ? (rng() - .5) * h * .5 / nv : 0) + (j === nv ? (rng() - .5) * h * .1 : 0), cz - x * st + z * ct]; })); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (i + 1) % nu, q = tone(hex, .86 + rng() * .26); b.pushTri(0, row[j][i], row[j][k], row[j + 1][k], q); b.pushTri(0, row[j][i], row[j + 1][k], row[j + 1][i], tone(q, .96 + rng() * .08)); }
  const m = row[nv].reduce((s, p) => s.map((v, i) => v + p[i] / nu), [0, 0, 0]); m[1] += h * .04; for (let i = 0; i < nu; i++) b.pushTri(0, row[nv][i], row[nv][(i + 1) % nu], m, tone(moss ?? hex, .98 + rng() * .16));
  return row;
}

/** Old pine with a leaning trunk and flat needle layers. */
export function pine({ b, d }, x, z, y, h, { lean = [.8, .2], seed = 1, hex = 0x4d5f42, bark = 0x7a5642, pads = 4 } = {}) {
  const rng = mulberry32(seed), at = t => [x + lean[0] * Math.sin(t * 2.2), y - .4 + (h + .4) * t, z + lean[1] * Math.sin(t * 2.6)];
  tube(b, [0, .35, .7, 1].map(at), t => .19 * h / 7 * (1.25 - t * .85), bark, { sides: 5 });
  for (let i = 0; i < pads; i++) { const t = .62 + .4 * i / (pads - 1), a = i * 2.4 + rng(), o = (1.15 - t) * h * .42 * (i === pads - 1 ? 0 : 1), p = at(Math.min(1, t)), r = h * (.2 + .06 * rng()) * (1.2 - t * .35), c = [p[0] + Math.cos(a) * o, p[1], p[2] + Math.sin(a) * o];
    addStrut(b, at(t - .1), [c[0], c[1] - .1, c[2]], .05, bark);
    boulder(b, c[0], c[2], c[1] - r * .12, r, r * .85, r * .55, { hex: tone(hex, .92 + rng() * .18), seed: seed * 7 + i, nu: 7, nv: 2, sink: r * .1, flat: .35, rough: .22 }); }
}

/**
 * Pavilion with columns xs, zs. foot(x, z): stone top under each post, yf floor, top column height above it.
 * bend: how far the lower posts wander. stair: { x, z, dir } of a ladder stair up to the floor.
 */
export function pavilion(L, { xs, zs, foot, ground = foot, yf, top = 2.5, X, Z, rise, r = .2, bend = .1, seed = 3, H = .5, out = .55, lift = .6, ridgeLift = .25, wood = P.red, lower = 0x7c6047, floor = 0x86694d, beam = P.green, paint = true, gap = .8, rafters = .9, props = 1.1, board = [2, .8], rail = .75, ridgeH = .5, inner = true, over = .45, nu = 8, stone = 0x8f8a7e, dressed = false }) {
  const { b, d } = L, rng = mulberry32(seed), x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), wt = yf + top;
  for (const x of xs) for (const z of zs) {
    if (!inner && x > x0 && x < x1 && z > z0 && z < z1) continue;
    const f = foot(x, z), g = ground(x, z), k = () => (rng() - .5) * 2 * bend;
    if (dressed) { addBox(b, x - .42, x + .42, g - .5, g + .14, z - .42, z + .42, tone(stone, .92)); addPolyFrustum(b, { cx: x, cz: z, y0: g + .1, y1: f, r0: .33, r1: .25, sides: 8, hex: tone(stone, 1.05) }); }
    else boulder(b, x, z, Math.min(g, f - .15), .48, .44, f - Math.min(g, f - .15), { hex: stone, seed: seed + x * 13 + z * 7 | 0, nu: 7, nv: 1, sink: .8, flat: .7 });
    tube(b, [[x + k() * .5, f - .05, z + k() * .5], [x + k(), f + (yf - f) * .36, z + k()], [x + k(), f + (yf - f) * .7, z + k()], [x, yf - .12, z]], t => r * (1.32 - t * .3) * (.94 + rng() * .14), tone(lower, .92 + rng() * .16), { sides: 7 });
    if (!(x > x0 && x < x1 && z > z0 && z < z1)) addPolyFrustum(b, { cx: x, cz: z, y0: yf, y1: wt, r0: r * .95, r1: r * .85, sides: 7, hex: wood, capTop: false });
  }
  // Floor: planks on joists with an edge board, and a railing on brackets.
  const o = over; addBox(b, x0 - o, x1 + o, yf - .12, yf, z0 - o, z1 + o, floor, 0, { bottom: true });
  for (const x of xs) addBox(b, x - .13, x + .13, yf - .42, yf - .12, z0 - o, z1 + o, tone(floor, .82), 0, { bottom: true }); for (const z of zs) addBox(b, x0 - o, x1 + o, yf - .38, yf - .12, z - .11, z + .11, tone(floor, .88), 0, { bottom: true });
  outEdges(x0 - o, x1 + o, z0 - o, z1 + o).forEach(e => { e.bar(b, 0, e.len, yf - .16, yf + .06, 0, .06, tone(floor, .8)); });
  const c = o - .1, R = [[x0 - c, yf, z1 + c], [x1 + c, yf, z1 + c], [x1 + c, yf, z0 - c], [x0 - c, yf, z0 - c], [x0 - c, yf, z1 + c]];
  balustrade(L, R, { h: rail, gap: .95, wood: tone(floor, .9), post: .045 });
  outEdges(x0 - c, x1 + c, z0 - c, z1 + c).forEach(e => { const n = Math.round(e.len / .95); for (let i = 0; i <= n; i++) e.bar(d, e.len * i / n - .04, e.len * i / n + .04, yf + rail * .35, yf + rail + .02, .04, .16, tone(floor, .75)); });
  // Head beams, small wing brackets, purlin line.
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const cut = i % 2 ? zs : xs, s = cut.map(v => Math.abs(v - (i === 1 || i === 2 ? cut.at(-1) : cut[0])));
    e.bar(b, -.25, e.len + .25, wt - .34, wt - .02, -.1, .1, beam); e.bar(b, -.35, e.len + .35, wt + H - .2, wt + H + .06, -.12, .14, beam);
    e.quad(b, 0, e.len, wt - .02, wt + H - .2, 0, 0xb9ab8b);
    for (const v of s) { if (paint) for (const [a, w, hex] of [[.34, .09, P.white], [.48, .11, 0x9a4634], [.62, .07, P.ochre]]) for (const q of [-1, 1]) { const m = v + q * a; if (m > 0 && m < e.len) e.quad(d, m - w / 2, m + w / 2, wt - .33, wt - .03, .11, hex); }
      e.bar(b, v - .08, v + .08, wt - .3, wt + H - .16, 0, .5, paint ? P.green2 : tone(wood, .9)); e.bar(d, v - .09, v + .09, wt - .05, wt + .12, .5, .62, paint ? P.ochre : tone(wood, 1.1)); }
    s.sort((a, q) => a - q); for (let k = 0; k + 1 < s.length; k++) for (const t of [1 / 3, 2 / 3]) { const m = s[k] + (s[k + 1] - s[k]) * t; e.bar(d, m - .14, m + .14, wt, wt + H - .2, 0, .06, paint ? P.red : wood); }
  });
  // Boarded ceiling hides the hollow roof from below.
  b.pushQuad(0, [x0, wt + H - .1, z0], [x1, wt + H - .1, z0], [x1, wt + H - .1, z1], [x0, wt + H - .1, z1], 0x6f5844, [0, -1, 0]);
  const wx = x1 + out, wz = z1 + out, f = t => .6 * t + .4 * t * t, ye = wt + H + .36 - rise * f(Math.min(Z - wz, X - wx) / Z);
  const roof = giwaRoof(L, { X, Z, y: ye, h: rise, g: .5, lift, ridgeLift, wx, wz, nu, gap, rafters, rafterR: .075, flat: true, soffit: paint ? tone(P.green2, .9) : 0x86705a, rafter: paint ? P.green : 0x66503d, gable: paint ? 0x8c5140 : 0xb9ab93, ridgeH, ridgeW: .36, ornament: .45, ribW: .11 });
  if (props) for (const s of [-1, 1]) for (const q of [-1, 1]) { const px = s * (x1 + props), pz = q * (z1 + props) + (z0 + z1) / 2 * 0, fy = ground(px, pz); boulder(b, px, pz, fy, .34, .32, .55, { hex: stone, seed: 5 + s + q * 3, nu: 6, nv: 1, sink: .7, flat: .65 }); addStrut(b, [px, fy + .45, pz], [px, ye + lift * .45 + .1, pz], .085, tone(lower, 1.05)); }
  if (board) { const [w, h] = board, u = wt - .12, z = z1 + .32; b.pushQuad(0, [-w / 2, u, z], [w / 2, u, z], [w / 2, u + h, z + .22], [-w / 2, u + h, z + .22], 0x23211f, [0, -.2, 1]); for (const [a, k] of [[u, u + .08], [u + h - .08, u + h]]) d.pushQuad(0, [-w / 2 - .06, a, z + .03], [w / 2 + .06, a, z + .03], [w / 2 + .06, k, z + .25], [-w / 2 - .06, k, z + .25], P.ochre, [0, -.2, 1]); for (const s of [-1, 1]) d.pushQuad(0, [s * w * .5 - .05, u, z + .03], [s * w * .5 + .05, u, z + .03], [s * w * .5 + .05, u + h, z + .25], [s * w * .5 - .05, u + h, z + .25], P.ochre, [0, -.2, 1]); }
  return { ...roof, ye, wt };
}

/** Steep plank stair from (x, y0, z0) up to (x, y1, z1), w wide, open below. */
export function plankStair({ b, d }, x, w, z0, z1, y0, y1, hex = 0x7b6048, n = 9) {
  for (const s of [-1, 1]) { const q = x + s * w / 2; b.pushQuad(0, [q, y0 - .15, z0], [q, y0 + .22, z0], [q, y1, z1], [q, y1 - .37, z1], tone(hex, .85), [s, 0, 0]); }
  for (let i = 1; i <= n; i++) { const t = i / (n + 1), y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; addBox(b, x - w / 2, x + w / 2, y - .03, y + .03, z - .15, z + .15, hex, 0, { bottom: true }); }
}
