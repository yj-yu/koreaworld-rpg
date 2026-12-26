// Windows, doors and louvres set on a wall face: Kit frame with the wall at z 0 looking along +z.
const { cos, sin, PI, max, round } = Math;
export const GLASS = '#3f4e55', LAMP = '#87908b', WHITE = '#e4e0d4';
const face = (k, x0, x1, y0, y1, z, c, bucket = 0) => k.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, bucket);
// Border of four laths round an opening.
export function frame(k, x0, x1, y0, y1, w, d, hex) {
  const o = { skip: 'nb' };
  k.box(x0 - w, x0, y0 - w, y1 + w, 0, d, hex, o); k.box(x1, x1 + w, y0 - w, y1 + w, 0, d, hex, o);
  k.box(x0, x1, y1, y1 + w, 0, d, hex, { skip: 'new' }); k.box(x0, x1, y0 - w, y0, 0, d, hex, { skip: 'new' });
}

/** Glazed window, centre x, sill y, width w, height h, cols by rows of panes. rail: height share of the meeting rail of a sash. lit: glows at night. */
export function sash(k, x, y, w, h, { cols = 2, rows = 4, hex = WHITE, border = .08, depth = .09, rail = .5, lit = false, glass = GLASS, sill = null, bars = 0 } = {}) {
  const x0 = x - w / 2, x1 = x + w / 2, d = k.v(hex, .05).map(v => v * .85);
  face(k, x0, x1, y, y + h, .02, lit ? LAMP : glass, lit ? 2 : 1);
  frame(k, x0, x1, y, y + h, border, depth, hex);
  for (let i = 1; i < cols; i++) { const m = x0 + w * i / cols, t = i * 2 === cols ? .035 : .017; face(k, m - t, m + t, y, y + h, .045, d); }
  for (let j = 1; j < rows; j++) { const m = y + h * j / rows; face(k, x0, x1, m - .016, m + .016, .046, d); }
  if (rail) k.box(x0, x1, y + h * rail - .035, y + h * rail + .035, 0, .065, hex, { skip: 'new' });
  if (sill) k.box(x0 - .16, x1 + .16, y - border - .1, y - border, 0, .17, sill, { skip: 'n' });
  for (let i = 0; i < bars; i++) { const m = x0 + w * (i + .5) / bars; k.box(m - .014, m + .014, y, y + h, .1, .13, hex, { skip: 'nbt' }); }
}

/** Panelled door of n leaves, glazed above `glaze` of its height (1: solid boards). */
export function door(k, x, w, h, { y = 0, n = 2, hex = '#5d4a3a', trim = hex, glaze = 1, lit = false, rows = 3 } = {}) {
  const x0 = x - w / 2, L = w / n; frame(k, x0, x0 + w, y, y + h, .1, .12, trim);
  for (let i = 0; i < n; i++) {
    const a = x0 + L * i, b = a + L, m = y + h * glaze, c = k.v(hex, .06), lo = c.map(v => v * .72);
    face(k, a, b, y, m, .03, c); face(k, a, a + .025, y, y + h, .06, lo);
    for (const [p, q] of glaze < 1 ? [[.08, .92]] : [[.05, .45], [.53, .95]]) face(k, a + .12, b - .12, y + (m - y) * p, y + (m - y) * q, .042, lo);
    if (glaze < 1) { face(k, a, b, m, y + h, .03, lit ? LAMP : GLASS, lit ? 2 : 1); for (let j = 0; j <= rows; j++) { const v = m + (y + h - m) * j / rows; face(k, a, b, v - .025, v + .025, .05, c); } for (const u of [a + .05, (a + b) / 2, b - .05]) face(k, u - .025, u + .025, m, y + h, .051, c); }
    k.box(i % 2 ? a + .08 : b - .12, i % 2 ? a + .12 : b - .08, y + h * .45, y + h * .54, .04, .1, '#b8a878', { skip: 'n' });
  }
}

/** Fixed louvre blades in a frame. */
export function louvre(k, x, y, w, h, { hex = '#6b5848', dark = '#1f1d1b', border = .07 } = {}) {
  const x0 = x - w / 2, x1 = x + w / 2, n = max(2, round(h / .14)); face(k, x0, x1, y, y + h, .01, dark); frame(k, x0, x1, y, y + h, border, .1, hex);
  for (let i = 0; i < n; i++) { const a = y + h * i / n; k.poly([[x0, a, .09], [x1, a, .09], [x1, a + h / n * .8, .02], [x0, a + h / n * .8, .02]], k.v(hex, .08)); }
}

/** Small square opening of a store: dark recess, plain rendered border, two bars. */
export function hatch(k, x, y, s, { hex = '#a99d83', dark = '#2a2723' } = {}) {
  face(k, x - s / 2, x + s / 2, y, y + s, .012, dark); frame(k, x - s / 2, x + s / 2, y, y + s, .06, .05, hex);
  for (const u of [-.17, .17]) face(k, x + u * s - .015, x + u * s + .015, y, y + s, .03, '#6d675b');
}

/** Round headed window: straight part h above sill y, half circle of radius w / 2 above it, mullions and one ring. */
export function arched(k, x, y, w, h, { hex = WHITE, lit = false, n = 10, spokes = 2, cols = 3, rows = 2, border = .1 } = {}) {
  const r = w / 2, P = q => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [x + q * cos(a), y + h + q * sin(a)]; }), A = P(r), B = P(r + border), D = P(r * .5), d = k.v(hex, .05);
  k.poly([[x - r, y, .02], [x + r, y, .02], ...A.map(p => [...p, .02])], lit ? LAMP : GLASS, lit ? 2 : 1);
  const ring = (I, O, z, c) => { for (let i = 0; i < n; i++) k.poly([[...I[i], z], [...O[i], z], [...O[i + 1], z], [...I[i + 1], z]], c); };
  ring(A, B, .09, d); for (let i = 0; i < n; i++) k.poly([[...B[i], 0], [...B[i + 1], 0], [...B[i + 1], .09], [...B[i], .09]], d);
  if (h > .05) for (const s of [-1, 1]) k.box(s > 0 ? x + r : x - r - border, s > 0 ? x + r + border : x - r, y, y + h, 0, .09, hex, { skip: 'nb' });
  k.box(x - r - border, x + r + border, y - border, y, 0, .12, hex, { skip: 'n' });
  for (let i = 1; i < cols; i++) { const m = x - r + w * i / cols; face(k, m - .02, m + .02, y, y + h, .045, d); }
  for (let j = 1; j <= rows; j++) { const m = y + h * j / rows; face(k, x - r, x + r, m - .02, m + .02, .046, d); }
  if (spokes) { ring(P(r * .5 - .02), D, .045, d); for (let i = 1; i <= spokes; i++) { const a = PI * i / (spokes + 1), u = [cos(a), sin(a)], v = [-u[1] * .02, u[0] * .02], q = (s, g) => [x + u[0] * s + v[0] * g, y + h + u[1] * s + v[1] * g, .047]; k.poly([q(r * .5, -1), q(r, -1), q(r, 1), q(r * .5, 1)], d); } }
}
