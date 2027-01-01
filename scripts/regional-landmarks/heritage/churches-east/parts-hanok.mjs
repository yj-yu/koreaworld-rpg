// Timber frame walls, tiled lean-to roofs and thatch for the two churches of this group that are Korean houses.
import { sheet, tube } from '../../../lib/modern-kit.mjs';
import { slope } from './parts-roofs.mjs';
import { mixHex, box, rubble } from './parts-walls.mjs';

const { cos, sin, PI, abs, max, min, pow, sign, round, hypot } = Math;
const LIT = 2, GLASS = 1;
export const TILE = { hex: '#3b4046', seam: '#565c62', pitch: .3, rise: .085, soffit: '#8a6f50', fascia: '#5d4632' };
const face = (f, a, b, y0, y1, z, hex, bucket) => f.poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], hex, bucket);

/** Lattice window or door leaves between a and b. cols, rows = panes of one leaf. */
export function lattice(f, a, b, y0, y1, { leaves = 2, cols = 3, rows = 4, wood = '#7a5638', paper = '#e9e2cf', z = .02, lit = false, glass = false, foot = 0 } = {}) {
  const w = (b - a) / leaves, c = f.v(wood, .04); face(f, a, b, y0, y1, z, lit ? '#e2c691' : paper, lit ? LIT : glass ? GLASS : 0);
  for (let i = 0; i < leaves; i++) {
    const p = a + w * i, q = p + w, s = .055, lo = y0 + (y1 - y0) * foot;
    face(f, p, p + s, y0, y1, z + .035, c); face(f, q - s, q, y0, y1, z + .035, c); face(f, p, q, y0, y0 + s, z + .036, c); face(f, p, q, y1 - s, y1, z + .036, c); if (foot) face(f, p, q, y0, lo, z + .034, c.map(v => v * .9));
    for (let j = 1; j < cols; j++) { const u = p + w * j / cols; face(f, u - .014, u + .014, lo, y1, z + .02, c); } for (let j = 1; j < rows; j++) { const v = lo + (y1 - lo) * j / rows; face(f, p, q, v - .014, v + .014, z + .021, c); }
  }
}
/** One side of a timber frame. xs = post positions, fill(f, a, b, i) draws the bay between two posts. Posts and beams stand r out of the wall. */
export function frame(f, xs, y0, y1, fillBay, { r = .1, wood = '#6e4c34', beam = wood, sill = true, foot = .5, round_ = false } = {}) {
  for (const x of xs) { if (round_) f.cyl(x, 0, y0 - .05, y1, r, r * .94, 7, wood); else f.box(x - r, x + r, y0 - .05, y1, -.05, r, wood, { skip: 'nb' }); if (foot) f.box(x - r * 1.9, x + r * 1.9, y0 - foot, y0 + .06, -.1, r * 2, '#aaa396', { skip: 'nb' }); }
  f.box(xs[0] - .12, xs.at(-1) + .12, y1 - .2, y1, -.06, r + .02, beam, { skip: 'n' }); if (sill) f.box(xs[0], xs.at(-1), y0, y0 + .13, 0, r - .02, wood, { skip: 'n' });
  for (let i = 0; i + 1 < xs.length; i++) fillBay(f, xs[i] + r, xs[i + 1] - r, i);
}
/** Lower wall of field stones in mortar with two courses of red brick on top, as rebuilt at Haengju. */
export function stoneAndBrick(f, a, b, y0, y1, { brick = .3 } = {}) {
  face(f, a, b, y0, y1, 0, '#b9ad98'); const m = y1 - brick, P = box((a + b) / 2, y0, b - a, m - y0);
  rubble(f, P, [], { h: .27, w: .34, tones: ['#8f8a80', '#a7a297', '#77736b', '#9b9080', '#b3aea3'], d: .045, gap: .035 });
  const n = max(2, round((b - a) / .24)); for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const o = (j % 2) * .5, p = max(a, a + (b - a) * (i + o) / n + .012), q = min(b, a + (b - a) * (i + 1 + o) / n - .012); if (q - p > .05) face(f, p, q, m + brick * j / 3 + .01, m + brick * (j + 1) / 3 - .012, .03, f.v('#96503f', .1)); }
}
/** White mortar balls that close the tile rows along an eave from A to B. */
export function mortarTips(k, A, B, { step = .3, r = .055, bend = () => 0, hex = '#d9d6cc' } = {}) {
  const L = hypot(B[0] - A[0], B[2] - A[2]), n = round(L / step), ux = (B[0] - A[0]) / L, uz = (B[2] - A[2]) / L;
  for (let i = 0; i <= n; i++) { const t = i / n, x = A[0] + (B[0] - A[0]) * t - uz * .012, z = A[2] + (B[2] - A[2]) * t + ux * .012, y = A[1] + (B[1] - A[1]) * t + bend(2 * t - 1); k.poly([[x - ux * r, y - r, z - uz * r], [x + ux * r, y - r, z + uz * r], [x + ux * r * .8, y + r, z + uz * r * .8], [x - ux * r * .8, y + r, z - uz * r * .8]], hex); }
}
/** Tiled lean-to: eave from A to B, top from D to C, both seen from outside. */
export function lean(k, A, B, C, D, o = {}) { slope(k, [A, B, C, D], { ...TILE, ...o }); mortarTips(k, [A[0], A[1] + .02, A[2]], [B[0], B[1] + .02, B[2]]); }

/** Thatched hip roof with a thick shaggy eave, straw ropes and a flat ridge. hx, hz half sizes at the eave, r half ridge. */
export function thatch(k, { hx, hz, r, y, h, t = .38, straw = ['#8d8271', '#685e50'], rope = '#5b4e3c', ropes = 8, nu = 40, nv = 5, wx = hx - .8, wz = hz - .8 }) {
  const at = (u, v, o = 0) => { const a = u * 2 * PI - PI / 2, c = cos(a), s = sin(a), p = .42, X = sign(c) * pow(abs(c), p), Z = sign(s) * pow(abs(s), p); return k.w([X * (hx + (r - hx) * v), y + h * pow(v, .82) + o + .035 * sin(a * 11) * (1 - v), Z * (hz + (.14 - hz) * v)]); };
  const tone = (u, v) => mixHex(...straw, min(1, max(0, .45 + .4 * sin(u * 131) * cos(v * 19 + u * 47) + .2 * sin(u * 311))));
  sheet(k.b, at, nu, nv, tone);
  const rim = (u, v) => { const p = at(u, 0), q = k.w([0, 0, 0]), s = .955 + .045 * v; return [q[0] + (p[0] - q[0]) * s, p[1] - t * (1 - v), q[2] + (p[2] - q[2]) * s]; };
  sheet(k.b, rim, nu, 1, u => mixHex('#6d6252', '#4b4236', .5 + .5 * sin(u * 229)));
  const under = (u, v) => { const a = u * 2 * PI - PI / 2, c = cos(a), s = sin(a), m = max(abs(c), abs(s)), q = k.w([c / m * wx, y - t + .25, s / m * wz]), p = rim(u, 0); return p.map((n, i) => q[i] + (n - q[i]) * v); };
  sheet(k.b, under, 20, 1, '#5b4631');
  for (let i = 1; i < ropes; i++) { const x = (2 * i / ropes - 1) * .96, q = pow(abs(x), 1 / .42) * sign(x), a = Math.acos(q); for (const u of [(a + PI / 2) / (2 * PI), ((2 * PI - a + PI / 2) / (2 * PI)) % 1]) tube(k.b, [0, .5, 1].map(v => at(u, v, .03)), .022, rope, { sides: 3 }); }
  for (const v of [.2, .55]) tube(k.b, Array.from({ length: 25 }, (_, i) => at(i / 24, v, .035)), .022, rope, { sides: 3 });
  k.beam([-r - .2, y + h + .02, 0], [r + .2, y + h + .02, 0], .5, .16, straw[0], { ends: 'both' });
}
/** Garden frame of round logs with a climbing plant on top and a swing seat below. */
export function pergola(k, w, d, h, { log = '#b08a5a' } = {}) {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) k.cyl(x, z, -1.2, h, .09, .08, 6, log);
  for (const z of [-d / 2, d / 2]) k.beam([-w / 2 - .35, h, z], [w / 2 + .35, h, z], .15, .15, log, { ends: 'both' }); for (let i = 0; i < 6; i++) k.beam([-w / 2 + w * i / 5, h + .14, -d / 2 - .35], [-w / 2 + w * i / 5, h + .14, d / 2 + .35], .1, .1, log, { ends: 'both' });
  k.box(-.8, .8, .5, .57, -.25, .25, log, { skip: '' }); k.box(-.8, .8, .75, 1.15, -.28, -.22, log, { skip: '' }); for (const x of [-.75, .75]) k.beam([x, .5, 0], [x, h, 0], .025, .025, '#77736a', { ends: '' });
}
