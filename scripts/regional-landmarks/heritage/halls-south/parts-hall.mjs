// Post and beam frame shared by the halls of this group. Bays are widths in metres, bz runs from the back to the front.
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { C, lines, quad, sum } from './parts-site.mjs';
import { panel } from './parts-doors.mjs';

/** The four sides as frames looking at the wall: P are the column lines from left to right, d the wall plane. */
export function sides(k, bx, bz) {
  const X = sum(bx) / 2, Z = sum(bz) / 2, xs = lines(bx), zs = lines(bz), back = a => a.map(v => -v).reverse();
  return { s: { f: k, d: Z, half: X, P: xs }, e: { f: k.at(0, 0, Math.PI / 2), d: X, half: Z, P: back(zs) }, n: { f: k.at(0, 0, Math.PI), d: Z, half: X, P: back(xs) }, w: { f: k.at(0, 0, -Math.PI / 2), d: X, half: Z, P: zs } };
}

export function column(k, x, z, y, H, { r = 0.2, c = C.timber, n = 8, stone = C.stoneHi, foot = 0.16, square = false } = {}) {
  if (stone && square) k.box(x - r * 1.5, x + r * 1.5, y - 0.06, y + foot, z - r * 1.5, z + r * 1.5, stone, { low: 0.8 });
  else if (stone) k.cyl(x, z, y - 0.06, y + foot, r * 1.9, r * 1.5, 6, stone, { cap: true, low: 0.8 });
  if (square) k.box(x - r * 0.85, x + r * 0.85, y + foot, y + H, z - r * 0.85, z + r * 0.85, c, { skip: 'tb', low: 0.8 });
  else k.cyl(x, z, y + foot - 0.01, y + H, r * 1.04, r * 0.9, n, c, { low: 0.78 });
}

/** Fills the bays of one side. specs: one a bay, seen from outside left to right. */
export const fillSide = (F, specs, y0, y1, r = 0.2, back = 0) => F.P.slice(1).forEach((x, i) => { const s = specs[i % specs.length]; if (s) panel(F.f.at(0, F.d - back), F.P[i] + r * 0.8, x - r * 0.8, y0, y1, s); });

/**
 * Columns, tie beams, plate, side fillings and roof. Returns levels and sides for brackets and extras.
 * y floor level, H column height, B height of the bracket zone, fill { s, e, n, w }, roofing: options of roof(), or null.
 */
export function hall(k, { bx, bz, y, H, B = 0.3, r = 0.2, col = C.timber, beam = C.timber, fill = {}, zone = C.plaster, over = 1.6, end = over, rise = 3, roofing = {}, stone = C.stoneHi, foot = 0.16, skipCol = () => false, inner = [], plateCol = beam, square = false, ext = 0.32, extZ = Math.min(ext, 0.4), colN = 8 }) {
  const S = sides(k, bx, bz), xs = lines(bx), zs = lines(bz), X = xs.at(-1), Z = zs.at(-1), top = y + H, plate = top + B;
  xs.forEach((x, i) => zs.forEach((z, j) => { const edge = !i || !j || i === xs.length - 1 || j === zs.length - 1; if ((edge || inner.some(([a, b]) => a === i && b === j)) && !skipCol(i, j)) column(k, x, z, y, H, { r, c: col, stone, foot, square, n: colN }); }));
  for (const [n, F] of Object.entries(S)) {
    const { f, d, half } = F, e = n === 's' || n === 'n' ? ext : extZ;
    f.beam([-half - e, top - 0.17, d], [half + e, top - 0.17, d], 0.2, 0.34, beam, { ends: 'both' });
    if (B > 0.5) f.beam([-half - e - 0.05, top + 0.05, d], [half + e + 0.05, top + 0.05, d], 0.36, 0.12, beam, { ends: 'both' });
    if (B > 0.12) quad(f, -half, half, top, plate, d - 0.03, f.v(zone, 0.04).map(v => v * 0.7));
    f.beam([-half - 0.1, plate + 0.1, d], [half + 0.1, plate + 0.1, d], 0.24, 0.26, plateCol, { ends: 'both', top: false });
    if (fill[n]) fillSide(F, fill[n], y + 0.02, top - 0.34, r);
  }
  const eave = plate + 0.4 - over * 0.12, R = roofing && roof(k, { EX: X + end, EZ: Z + over, eave, rise, plate, wallX: X, wallZ: Z, rafterCol: C.red, tip: C.greenHi, ...roofing });
  if (R) { ridgeBed(k, R.GX, eave + rise, roofing.lift ?? 0.35); if (roofing.kind !== 'matbae') hipBed(k, { EX: X + end, EZ: Z + over, eave, rise, ...roofing }); }
  return { S, X, Z, top, plate, eave, EX: X + end, EZ: Z + over, peak: R?.top };
}

/** Courses of flat tiles between the roof and a ridge that sweeps up at its ends (roof() lifts it by 0.55 lift). from, to in shares of the half length. */
export function ridgeBed(k, GX, y, lift, { from = -1, to = 1, c = '#4a4e52' } = {}) {
  const n = Math.max(2, Math.round((to - from) * 3)), L = GX - 0.05, Y = u => y + u * u * lift * 0.55 + 0.05, col = k.v(c), lo = col.map(v => v * 0.6);
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n;
    for (const s of [1, -1]) { const p = [[a * L, y - 0.15, s * 0.15], [b * L, y - 0.15, s * 0.15], [b * L, Y(b), s * 0.15], [a * L, Y(a), s * 0.15]]; k.poly(s > 0 ? p : p.reverse(), s > 0 ? [lo, lo, col, col] : [col, col, lo, lo]); }
  }
  for (const [u, s] of [[from, -1], [to, 1]]) { const p = [[u * L, y - 0.15, 0.15], [u * L, y - 0.15, -0.15], [u * L, Y(u), -0.15], [u * L, Y(u), 0.15]]; k.poly(s > 0 ? p : p.reverse(), col); }
}

/** Mortar under the hip ridges of a hip and gable roof, which roof() lays a hand above the tiles. */
export function hipBed(k, { EX, EZ, eave, rise, split = 0.42, lift = 0.35 }, sx = [1, -1]) {
  const at = (s, x, z) => [x * (EX - s * EZ), eave + rise * (0.62 * s + 0.38 * s * s) + lift * (1 - s / 0.75), z * EZ * (1 - s)];
  for (const x of sx) for (const z of [1, -1]) for (const s of [0, split / 2]) k.beam(at(s + split / 2, x, z), at(s, x, z), 0.2, 0.16, '#5b5d5c', { ends: 'q', under: false, top: false });
}

/** Timber balustrade between two points on one level: posts, two rails, lotus shaped bearers under the hand rail. */
export function balustrade(k, [x0, z0], [x1, z1], y, { h = 0.6, c = C.timber, gap = 0.75, board = C.board, low = 0.24 } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = Math.max(2, Math.round(L / gap));
  f.beam([0, h, 0.05], [L, h, 0.05], 0.09, 0.09, c, { ends: 'both' }); f.beam([0, low + 0.05, 0], [L, low + 0.05, 0], 0.08, 0.07, c, { ends: 'both' });
  for (const s of [1, -1]) { const p = [[0, 0, s * 0.02], [L, 0, s * 0.02], [L, low, s * 0.02], [0, low, s * 0.02]]; f.poly(s > 0 ? p : p.reverse(), f.v(board, 0.05)); }
  for (let i = 0; i <= n; i++) f.beam([L * i / n, 0, 0], [L * i / n, h, 0.05], 0.07, 0.08, c, { ends: '', top: false, under: false });
}

/** Signboard leaning forward. The strokes only suggest the characters. n characters, dir 1 across, 0 in one column. */
export function signboard(k, x, y, z, { w = 1.8, h = 0.75, n = 3, ground = '#23211f', ink = '#e6dfcc', frame = C.timberDark, tilt = 0.16 } = {}) {
  const rows = w > h ? 1 : Math.max(2, Math.round(h / w)), cols = Math.ceil(n / rows), P = (u, v, d) => [x + u, y + v, z + v / h * tilt + d], R = (a, b, c, e, d, hex) => k.poly([P(a, c, d), P(b, c, d), P(b, e, d), P(a, e, d)], hex);
  R(-w / 2 - 0.09, w / 2 + 0.09, -0.09, h + 0.09, 0, frame); R(-w / 2, w / 2, 0, h, 0.02, ground);
  k.poly([P(w / 2 + 0.09, -0.09, -0.12), P(w / 2 + 0.09, h + 0.09, -0.12), P(-w / 2 - 0.09, h + 0.09, -0.12), P(-w / 2 - 0.09, -0.09, -0.12)], frame);
  for (const s of [1, -1]) { const X = s * (w / 2 + 0.09), q = [P(X, -0.09, 0), P(X, -0.09, -0.12), P(X, h + 0.09, -0.12), P(X, h + 0.09, 0)]; k.poly(s > 0 ? q : q.reverse(), frame); }
  for (let i = 0; i < n; i++) {
    const cw = w / cols, ch = h / rows, cx = w / 2 - cw * (Math.floor(i / rows) + 0.5), cy = h - ch * (i % rows + 0.5), g = Math.min(cw, ch) * 0.36, t = g * 0.13;
    for (const v of [0.75, 0.2, -0.75]) { const e = g * (0.65 + k.rng() * 0.35); R(cx - e, cx + e, cy + v * g - t, cy + v * g + t, 0.032, ink); }
    for (const u of [k.rng() > 0.5 ? 0 : 0.45, -0.5]) R(cx + u * g - t, cx + u * g + t, cy - g * (0.5 + k.rng() * 0.5), cy + g, 0.034, ink);
  }
}
