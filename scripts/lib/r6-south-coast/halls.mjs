// Timber halls for the south coast set: gable tile roof, boarded bays, lattice doors, stone terraces and tile topped walls.
import { addBox, addStrut, addPolyFrustum, ribbon, tube, surface, GLOW } from '../leveled-kit.mjs';
import { tone } from './parts.mjs';

export const RED = 0x9a4a3a, GREEN = 0x4f7565, PLASTER = 0xd3cab6, STONE = 0xaea799, TILE = 0x4d535a, TIMBER = 0x7a5a42;

/** Gable tile roof, ridge along x. X, Z = half eaves; cx, cz = wall lines. Boards hang on the gable ends when `boards`. */
export function gable(L, { X, Z, cx, cz, eave, ridge, lift = .22, roll = 1.1, boards = 0x8a5545, x = 0, z = 0, small = false, paint = true }) {
  const { b, d } = L, SX = small ? 2 : 4, Y = (u, t) => { const e = eave + lift * u * u, r = ridge + lift * .7 * u * u; return e + (r - e) * (1 - t) ** 1.32; };
  for (const s of [1, -1]) {
    surface(b, (u, v) => { const k = u * 2 - 1; return [x + k * X, Y(k, s > 0 ? v : 1 - v), z + s * (s > 0 ? v : 1 - v) * Z]; }, SX, small ? 2 : 3, TILE);
    const n = Math.round(X * 2 / (small ? 1.2 : roll)); // round tile rolls, seen up close
    for (let i = 0; i <= n; i++) { const k = -1 + .03 + 1.94 * i / n, px = x + k * X; const p = [0, .45, 1].map(t => [px, Y(k, t), z + s * t * Z]);
      for (let j = 0; j < 2; j++) for (const [o0, h0, o1, h1, h] of [[-.1, .03, .1, .1, tone(TILE, 1.1)]]) d.pushQuad(0, [p[j][0] + o0, p[j][1] + h0, p[j][2]], [p[j + 1][0] + o0, p[j + 1][1] + h0, p[j + 1][2]], [p[j + 1][0] + o1, p[j + 1][1] + h1, p[j + 1][2]], [p[j][0] + o1, p[j][1] + h1, p[j][2]], h, [.15, 1, s * .5]); }
    for (let i = 0; i < SX; i++) { const k0 = -1 + i * 2 / SX, k1 = k0 + 2 / SX, q = (k, dy, zz) => [x + k * X, Y(k, 1) + dy, z + s * zz];
      b.pushQuad(0, q(k0, -.26, Z), q(k1, -.26, Z), q(k1, .02, Z), q(k0, .02, Z), paint ? 0x64705f : 0x76604c, [0, 0, s]);
      b.pushQuad(0, q(k0, -.26, Z), q(k1, -.26, Z), [x + k1 * X, eave + .22, z + s * cz], [x + k0 * X, eave + .22, z + s * cz], 0x8f6a50, [0, -1, 0]); }
    const m = small ? 2 : Math.round(X * 2 / 1.7); for (let i = 0; i <= m; i++) { const px = x - X + .15 + (X * 2 - .3) * i / m; ribbon(d, [[px, eave + .16, z + s * cz], [px, Y((px - x) / X, 1) - .3, z + s * (Z - .1)]], .11, paint ? GREEN : 0x7d6048, { across: [1, 0, 0] }); }
  }
  b.pushQuad(0, [x - X, ridge + .42, z - .17], [x + X, ridge + .42, z - .17], [x + X, ridge + .42, z + .17], [x - X, ridge + .42, z + .17], 0x3b4147, [0, 1, 0]); for (const s of [1, -1]) b.pushQuad(0, [x - X, ridge - .15, z + s * .17], [x + X, ridge - .15, z + s * .17], [x + X, ridge + .42, z + s * .17], [x - X, ridge + .42, z + s * .17], 0x3b4147, [0, 0, s]); // ridge
  for (const s of [1, -1]) {
    addBox(b, x + s * X - .14, x + s * X + .14, ridge + lift * .5, ridge + .75, z - .21, z + .21, 0x353b41);
    const at = (t, dy, o = 0) => [x + s * (X - .03 + o), Y(1, t) + dy, z + t * 0]; const T = [-1, -.45, 0, .45, 1];
    for (let i = 0; i < 4; i++) { const [t0, t1] = [T[i], T[i + 1]], p = (t, dy, o = 0) => [x + s * (X - .03 + o), Y(1, Math.abs(t)) + dy, z + t * Z];
      b.pushQuad(0, p(t0, -.34), p(t1, -.34), p(t1, .16), p(t0, .16), 0x5e463a, [s, 0, 0]);
      ribbon(d, [p(t0, .2, .01), p(t1, .2, .01)], .14, 0x3b4147); }
    if (boards) { // wind boards under the bargeboard
      const bz = cz * .92, y0 = eave - .35, px = x + s * (cx + (X - cx) * .62), Q = t => Y(.95, Math.min(1, t * bz / Z)) - .1;
      b.pushTri(0, [px, Q(1), z - bz], [px, Q(1), z + bz], [px, Q(0), z], boards, [s, 0, 0]); b.pushQuad(0, [px, y0, z - bz], [px, y0, z + bz], [px, Q(1), z + bz], [px, Q(1), z - bz], boards, [s, 0, 0]);
      const n = Math.round(bz * 2 / .5); for (let i = 1; i < n; i++) { const v = -1 + 2 * i / n; ribbon(d, [[px + s * .015, y0, z + v * bz], [px + s * .015, Q(Math.abs(v)) - .05, z + v * bz]], .045, tone(boards, .72), { across: [0, 0, 1] }); }
    }
    for (const c of [1, -1]) for (const q of [cz, 0]) if (q || c > 0) ribbon(d, [[x + s * cx, (q ? eave + .1 : ridge - .5), z + c * q], [x + s * (X - .1), (q ? eave + .1 : ridge - .5), z + c * q]], .2, TIMBER); // purlins
  }
}

/** One bay between s0 and s1 on an edge: door leaves, plaster, planks or open. */
export function bay(L, e, s0, s1, y0, y1, kind, o = 0) {
  const { b, d } = L, w = s1 - s0, m = (s0 + s1) / 2;
  if (kind === 'open') return;
  if (kind === 'wall') { e.quad(b, s0, s1, y0, y1, o, PLASTER); e.quad(b, s0, s1, y0, y0 + .16, o + .04, TIMBER); e.quad(b, s0, s1, y0 + (y1 - y0) * .55, y0 + (y1 - y0) * .55 + .14, o + .04, TIMBER); e.quad(d, m - .07, m + .07, y0, y1, o + .045, TIMBER); return; }
  if (kind === 'stone') { e.quad(b, s0, s1, y0, y0 + 1.1, o + .06, 0xa29a8c); e.quad(b, s0, s1, y0 + 1.1, y1, o, PLASTER); for (let r = 0; r < 3; r++) for (let s = s0 + (r % 2 ? .5 : .05); s < s1 - .3; s += .95) e.quad(d, s, Math.min(s1, s + .88), y0 + .03 + r * .36, y0 + .33 + r * .36, o + .075, tone(0xa29a8c, .86 + ((r * 5 + Math.round(s * 7)) % 5) * .06)); e.quad(b, s0, s1, y0 + 1.06, y0 + 1.2, o + .09, TIMBER); return; }
  if (kind === 'paper') { // unpainted timber doors with paper
    e.quad(b, s0, s1, y0, y1, o, 0xcabda3); e.quad(b, s0, s1, y0, y0 + .5, o + .02, 0x7f624a); e.quad(b, s0, s1, y1 - .28, y1, o + .06, TIMBER); const n = Math.max(2, Math.round(w / .8)); for (let i = 0; i <= n; i++) { const s = s0 + w * i / n; e.quad(b, Math.max(s0, s - .05), Math.min(s1, s + .05), y0, y1 - .28, o + .06, TIMBER); if (i < n) { for (const q of [.33, .67]) e.quad(d, s + w / n * q - .014, s + w / n * q + .014, y0 + .5, y1 - .28, o + .03, TIMBER); for (let y = y0 + .8; y < y1 - .4; y += .3) e.quad(d, s + .05, s + w / n - .05, y - .014, y + .014, o + .032, TIMBER); } } return; }
  e.quad(b, s0, s1, y0, y1, o, kind === 'gate' ? RED : 0xbda98a); // paper behind the lattice, or gate leaves
  e.quad(b, s0, s1, y1 - .32, y1, o + .07, kind === 'gate' ? RED : TIMBER); e.quad(b, s0, s1, y0, y0 + .14, o + .07, TIMBER);
  const n = kind === 'gate' ? 2 : Math.max(2, Math.round(w / .98)), top = y1 - .32;
  if (kind !== 'gate') { e.quad(b, s0, s1, y0 + .14, y0 + .75, o + .02, RED); }
  for (let i = 0; i <= n; i++) { const s = s0 + w * i / n; e.quad(b, Math.max(s0, s - .06), Math.min(s1, s + .06), y0 + .14, top, o + .06, kind === 'gate' ? tone(RED, .75) : GREEN); }
  if (kind === 'gate') { for (const y of [y0 + .5, y0 + 1.5]) e.quad(d, s0 + .1, s1 - .1, y, y + .1, o + .05, tone(RED, .7)); for (const q of [-.16, .16]) e.quad(d, m + q - .05, m + q + .05, y0 + 1.08, y0 + 1.2, o + .07, 0xb79d5a); return; }
  for (let i = 0; i < n; i++) { const a = s0 + w * i / n + .06, c = s0 + w * (i + 1) / n - .06; for (let k = 1; k < 3; k++) e.quad(d, a + (c - a) * k / 3 - .014, a + (c - a) * k / 3 + .014, y0 + .75, top, o + .03, GREEN); for (let y = y0 + 1; y < top - .1; y += .55) e.quad(d, a, c, y - .014, y + .014, o + .032, GREEN); }
}

/** Dressed stone terrace: body with courses and a cap. skirt = lowest y. */
export function terrace(L, x0, x1, z0, z1, y, skirt, hex = STONE, seen = 1.2) {
  addBox(L.b, x0, x1, skirt, y - .14, z0, z1, hex, 0, { top: false }); addBox(L.b, x0 - .07, x1 + .07, y - .14, y, z0 - .07, z1 + .07, tone(hex, 1.1));
  for (let k = 1; k * .5 < seen; k++) { const v = y - .14 - k * .5; for (const [p, q] of [[[x0, z1 + .012], [x1, z1 + .012]], [[x1 + .012, z1], [x1 + .012, z0]], [[x1, z0 - .012], [x0, z0 - .012]], [[x0 - .012, z0], [x0 - .012, z1]]]) ribbon(L.d, [[p[0], v, p[1]], [q[0], v, q[1]]], .03, tone(hex, .66)); }
}
/** Steps going down toward +z from (z, y1) to y0, with side stones. */
export function flight(L, cx, w, z, y1, y0, run = .32, hex = STONE) {
  const n = Math.max(1, Math.round((y1 - y0) / .19)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y1 - i * h; L.b.pushQuad(0, [cx - w / 2, y, z + i * run], [cx - w / 2, y, z + (i + 1) * run], [cx + w / 2, y, z + (i + 1) * run], [cx + w / 2, y, z + i * run], tone(hex, 1.06), [0, 1, 0]); L.b.pushQuad(0, [cx - w / 2, y - h, z + (i + 1) * run], [cx + w / 2, y - h, z + (i + 1) * run], [cx + w / 2, y, z + (i + 1) * run], [cx - w / 2, y, z + (i + 1) * run], tone(hex, .8), [0, 0, 1]); }
  for (const s of [-1, 1]) { const px = cx + s * w / 2, o = s * .26, e = z + n * run + .1, p = [[z, y1 + .1], [e, y0 + .1], [e, y0 - 1.6], [z, y0 - 1.6]];
    for (const u of [px, px + o]) L.b.pushQuad(0, ...p.map(([a, y]) => [u, y, a]), hex, [u === px ? -s : s, 0, 0]); L.b.pushQuad(0, [px, p[0][1], z], [px + o, p[0][1], z], [px + o, p[1][1], e], [px, p[1][1], e], tone(hex, 1.1), [0, 1, 0]); L.b.pushQuad(0, [px, p[1][1], e], [px + o, p[1][1], e], [px + o, y0 - 1.6, e], [px, y0 - 1.6, e], hex, [0, 0, 1]); }
  return z + n * run;
}
/** Stone and earth wall with a tile top from p to q (ground y at each end), h tall. */
export function tileWall(L, p, q, { h = 1.9, t = .5, skirt = 2.5 } = {}) {
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(len / 9)), ux = (q[0] - p[0]) / len, uz = (q[2] - p[2]) / len, nx = -uz, nz = ux;
  for (let i = 0; i < n; i++) { // stepped lengths, level tops
    const s0 = len * i / n, s1 = len * (i + 1) / n, g = p[1] + (q[1] - p[1]) * (i + .5) / n, P = (s, y, o) => [p[0] + ux * s + nx * o, g + y, p[2] + uz * s + nz * o];
    const Q = (B, a, c, y0, y1, o, hex) => B.pushQuad(0, P(a, y0, o), P(c, y0, o), P(c, y1, o), P(a, y1, o), hex, [nx * o, 0, nz * o]);
    for (const o of [t / 2, -t / 2]) { Q(L.b, s0, s1, -skirt, .75, o, 0x9d9585); Q(L.b, s0, s1, .75, h, o, 0xc4b498); Q(L.d, s0, s1, 1.2, 1.3, o * 1.05, 0x8d8576); for (let k = 0; k < (s1 - s0) / 3 - .5; k++) Q(L.d, s0 + k * 3 + .04, Math.min(s1, s0 + k * 3 + 1.5), .12 + (k % 2) * .3, .4 + (k % 2) * .28, o * 1.04, tone(0x9d9585, .88 + (k * 3 % 5) * .06)); }
    for (const s of [s0, s1]) L.b.pushQuad(0, P(s, -skirt, t / 2), P(s, -skirt, -t / 2), P(s, h, -t / 2), P(s, h, t / 2), 0xb0a48e, [ux * (s === s0 ? -1 : 1), 0, uz * (s === s0 ? -1 : 1)]);
    for (const k of [1, -1]) { L.b.pushQuad(0, P(s0 - .05, h - .02, k * .52), P(s1 + .05, h - .02, k * .52), P(s1 + .05, h + .34, 0), P(s0 - .05, h + .34, 0), TILE, [nx * k, 1.2, nz * k]); L.d.pushQuad(0, P(s0 - .05, h - .02, k * .52), P(s1 + .05, h - .02, k * .52), P(s1, h, k * t / 2), P(s0, h, k * t / 2), 0x6e6a60, [0, -1, 0]);
      for (let s = s0 + .2; s < s1; s += 2.4) { const w = .14; L.d.pushQuad(0, P(s - w, h + .02, k * .53), P(s + w, h + .02, k * .53), P(s + w, h + .39, k * .03), P(s - w, h + .39, k * .03), tone(TILE, 1.12), [nx * k, 1.2, nz * k]); } }
    for (const o of [.12, -.12]) L.b.pushQuad(0, P(s0 - .06, h + .3, o), P(s1 + .06, h + .3, o), P(s1 + .06, h + .5, 0), P(s0 - .06, h + .5, 0), 0x3b4147, [nx * o, .1, nz * o]);
  }
}
/** Round column on a base stone. */
export const post = (b, x, z, y0, y1, r = .16, hex = RED, sides = 5, foot = b) => { if (foot) addPolyFrustum(foot, { cx: x, cz: z, y0: y0 - .1, y1: y0 + .14, r0: r * 1.9, r1: r * 1.6, sides: 4, hex: 0xb5afa2, capTop: false }); tube(b, [[x, y0 + .1, z], [x, y1, z]], r, hex, { sides }); };
/** Hanging paper lamp with a small glow. */
export const lampBox = (b, x, y, z, k = .14) => { addBox(b, x - k, x + k, y, y + k * 2.6, z - k, z + k, 0xffe0ac, GLOW, { bottom: true }); addBox(b, x - k * 1.4, x + k * 1.4, y + k * 2.6, y + k * 3, z - k * 1.4, z + k * 1.4, 0x4a3a2e, 0, { bottom: true }); };
/** Level beam seen from the sides and below: along x (z0 = z1) or along z. */
export const beam = (b, x0, x1, y0, y1, z0, z1, hex) => { const lx = x1 - x0 > z1 - z0, q = (p, r, n) => b.pushQuad(0, [p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]], hex, n);
  if (lx) { q([x0, z0], [x1, z0], [0, 0, -1]); q([x0, z1], [x1, z1], [0, 0, 1]); } else { q([x0, z0], [x0, z1], [-1, 0, 0]); q([x1, z0], [x1, z1], [1, 0, 0]); }
  b.pushQuad(0, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, [0, -1, 0]); };
