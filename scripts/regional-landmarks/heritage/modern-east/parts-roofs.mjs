// Straight roofs of the early twentieth century: Japanese style cement or clay tiles, sheet metal and slates on plain slopes,
// always with an underside, an eave board and ridges. Frames are Kit frames (../../gangwon/wonju-hanok.mjs), front +z.
const { hypot, max, min, round } = Math;
const REST = .17; // roof surface above the top of the wall it rests on, so that wall and posts stay under it
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// step: width of a tile course or metal sheet, rows: lengths up the slope, round: how far the shading rounds a course.
export const COVER = {
  tile: { step: .32, rows: 3, round: .7, lo: '#454a4e', hi: '#666b6f', ridge: '#2b2e32', under: '#5b4a3a', edge: '#4a3b2e', rw: .3, rh: .3 },
  cement: { step: .34, rows: 3, round: .6, lo: '#77736c', hi: '#a09b92', ridge: '#6c5b52', under: '#6b5b48', edge: '#4c4036', rw: .28, rh: .24 },
  tin: { step: .62, rows: 2, round: .16, lo: '#5b4a41', hi: '#6d5a4e', ridge: '#46382f', under: '#c9bfa6', edge: '#33261f', rw: .24, rh: .12 },
  slate: { step: .42, rows: 5, round: .1, lo: '#33383d', hi: '#454b51', ridge: '#24282c', under: '#3a3d40', edge: '#2a2d30', rw: .16, rh: .12 },
};

/** One slope. e0, e1: eave corners from left to right seen from outside; t0, t1: the corners above them. */
export function slope(k, e0, e1, t0, t1, c, { t = .14, under = true } = {}) {
  const U = unit(sub(e1, e0)), L = hypot(...sub(e1, e0)), a0 = dot(sub(t0, e0), U), a1 = dot(sub(t1, e0), U), up = sub(t0, e0).map((v, i) => v - U[i] * a0), N = unit(cross(U, up));
  const at = (s, v) => e0.map((p, i) => p + U[i] * s + up[i] * v), end = s => max(0, min(1, a0 > .01 ? s / a0 : 1, L - a1 > .01 ? (L - s) / (L - a1) : 1));
  const n = max(1, round(L / c.step)), nl = unit(N.map((v, i) => v - U[i] * c.round)), nr = unit(N.map((v, i) => v + U[i] * c.round));
  for (let i = 0; i < n; i++) {
    const s0 = L * i / n, s1 = L * (i + 1) / n, v0 = end(s0), v1 = end(s1);
    for (let j = 0; j < c.rows; j++) {
      const lo = k.v(c.lo, .1), hi = k.v(c.hi, .1).map((v, q) => (v + lo[q] * 2) / 3), a = j / c.rows, b = (j + 1) / c.rows; if (a >= max(v0, v1)) break;
      k.poly([at(s0, min(v0, a)), at(s1, min(v1, a)), at(s1, min(v1, b)), at(s0, min(v0, b))], [lo, lo, hi, hi], 0, [nl, nr, nr, nl]);
    }
  }
  const dn = p => [p[0], p[1] - t, p[2]];
  k.poly([dn(e0), dn(e1), e1, e0], c.edge);
  if (under) k.poly([dn(e1), dn(e0), dn(t0), dn(t1)], c.under);
}
const ridge = (k, p, q, c, s = 1) => k.beam([p[0], p[1] + c.rh * s * .35, p[2]], [q[0], q[1] + c.rh * s * .35, q[2]], c.rw * s, c.rh * s, c.ridge, { ends: 'both', under: false });

/** Hipped slopes over a wall rectangle X, Z (half sizes) whose top is at `top`, up to an inner rectangle of half depth iz (0: to the ridge). */
export function hip(k, { X, Z, top, pitch = .5, over = .7, iz = 0, cover = COVER.tile }) {
  const ox = X + over, oz = Z + over, y = top + REST - pitch * over, d = oz - iz, ix = max(.02, ox - d), Y = y + pitch * d;
  const O = [[-ox, y, oz], [ox, y, oz], [ox, y, -oz], [-ox, y, -oz]], I = [[-ix, Y, iz], [ix, Y, iz], [ix, Y, -iz], [-ix, Y, -iz]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; slope(k, O[i], O[j], I[i], I[j], cover); ridge(k, I[i], O[i], cover, .8); }
  if (!iz) ridge(k, I[0], I[1], cover, 1.25);
  return { x: ix, z: iz, y: Y, eave: y };
}

/** Two slopes, ridge along x. end: how far the roof passes the gable walls, with barge boards under its edge. half: 1 or -1 builds one slope only. */
export function gable(k, { X, Z, top, pitch = .5, over = .7, end = .45, cover = COVER.tile, board = '#4a382b', half = 0 }) {
  const x = X + end, z = Z + over, y = top + REST - pitch * over, Y = top + REST + pitch * Z;
  for (const s of half ? [half] : [1, -1]) {
    slope(k, [-x * s, y, z * s], [x * s, y, z * s], [-x * s, Y, 0], [x * s, Y, 0], cover);
    for (const e of [1, -1]) k.beam([e * (x - .04), Y - .12, 0], [e * (x - .04), y - .12, z * s], .07, .26, board, { ends: 'q' });
  }
  ridge(k, [-x, Y, 0], [x, Y, 0], cover, 1.25);
  if (cover === COVER.tile) for (const e of [1, -1]) k.box(e * x - .12, e * x + .12, Y, Y + .5, -.2, .2, cover.ridge);
  return { y: Y, eave: y };
}

/** Lean-to slope falling towards +z from the wall at z 0: x0..x1, from height y1 to y0 at depth d, closed at the sides. */
export function pent(k, x0, x1, y0, y1, d, { cover = COVER.tin, side = cover.edge } = {}) {
  slope(k, [x0, y0, d], [x1, y0, d], [x0, y1, 0], [x1, y1, 0], cover, { t: .08 });
  k.poly([[x0, y1 - .08, 0], [x0, y0 - .08, d], [x0, y0, d], [x0, y1, 0]], side); k.poly([[x1, y0 - .08, d], [x1, y1 - .08, 0], [x1, y1, 0], [x1, y0, d]], side);
}

/** Exposed rafter ends below the eaves of the front (+z) of a wall x0..x1 at z. */
export function rafters(k, x0, x1, z, top, over, pitch, { step = .5, hex = '#5a4230', tip = '#7b6149' } = {}) {
  const n = max(1, round((x1 - x0) / step));
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; k.beam([x, top - .24, z - .05], [x, top - .24 - pitch * over * .92, z + over * .92], .09, .11, hex, { top: false, back: true, endCol: tip }); }
}

/** Gutter along the eave with down pipes at the given x. */
export function gutter(k, x0, x1, y, z, pipes = [], { hex = '#4b3a30', wall = z - .6 } = {}) {
  k.beam([x0, y - .1, z + .06], [x1, y - .1, z + .06], .13, .12, hex, { ends: 'both' });
  for (const x of pipes) { k.beam([x, y - .16, z + .04], [x, y - .55, wall + .08], .08, .08, hex, { ends: '' }); k.box(x - .04, x + .04, .1, y - .5, wall + .04, wall + .12, hex, { skip: 'nb' }); }
}
