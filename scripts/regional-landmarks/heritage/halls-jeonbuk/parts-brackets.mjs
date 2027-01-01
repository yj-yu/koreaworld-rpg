// Bracket sets built from their real members: a cap block, tongues (salmi) stepping outwards, cross arms with small blocks on
// every step, and the carved head on top. Frames: origin on the wall line, +z outwards.
import { C } from '../../gangwon/wonju-hanok.mjs';

const { PI, min, abs } = Math;
const col = (k, h, f = 1) => k.v(h, .06).map(v => min(1, v * f));

// Upright board along z: P = [[z, low, high], ...] from the wall outwards. The last piece takes the colour of the tip.
export function blade(k, P, w, c, tip = c, { top = false, x = 0 } = {}) {
  const a = x - w / 2, b = x + w / 2, body = col(k, c), end = col(k, tip), dim = v => v.map(q => q * .62);
  for (let i = 0; i + 1 < P.length; i++) {
    const [z0, l0, h0] = P[i], [z1, l1, h1] = P[i + 1], t = i === P.length - 2 && P.length > 2 ? end : body, d = dim(t);
    k.poly([[b, l1, z1], [b, l0, z0], [b, h0, z0], [b, h1, z1]], [d, d, t, t]);
    k.poly([[a, l0, z0], [a, l1, z1], [a, h1, z1], [a, h0, z0]], [d, d, t, t]);
    k.poly([[a, l0, z0], [b, l0, z0], [b, l1, z1], [a, l1, z1]], tip === c ? d : dim(end));
    if (top) k.poly([[a, h1, z1], [b, h1, z1], [b, h0, z0], [a, h0, z0]], t);
  }
  const [z, l, h] = P.at(-1); if (h - l > .01) k.poly([[a, l, z], [b, l, z], [b, h, z], [a, h, z]], end);
}
// Cross arm at depth z: chamfered lower corners, paler along the lower edge as in painted work.
export function arm(k, z, y, L, h, c, edge, { d = .1, ends = true } = {}) {
  const f = z + d / 2, g = z - d / 2, t = col(k, c), e = col(k, edge), u = t.map(v => v * .5), q = L - h * .95, m = y + h * .55;
  k.poly([[-q, y, f], [q, y, f], [L, m, f], [L, y + h, f], [-L, y + h, f], [-L, m, f]], [e, e, e, t, t, e]);
  k.poly([[-q, y, g], [q, y, g], [q, y, f], [-q, y, f]], u);
  if (!ends) return;
  k.poly([[q, y, g], [L, m, g], [L, m, f], [q, y, f]], u); k.poly([[-L, m, g], [-q, y, g], [-q, y, f], [-L, m, f]], u);
  k.poly([[L, m, f], [L, m, g], [L, y + h, g], [L, y + h, f]], t); k.poly([[-L, m, g], [-L, m, f], [-L, y + h, f], [-L, y + h, g]], t);
}
const block = (k, x, z, y, c) => { const t = col(k, c), d = t.map(v => v * .62); k.poly([[x - .055, y, z + .07], [x + .055, y, z + .07], [x + .08, y + .1, z + .08], [x - .08, y + .1, z + .08]], [d, d, t, t]); };
// Lotus bud or open flower: a small eight sided body.
export function bud(k, x, y, z, r, h, c, tip = c) {
  const a = col(k, c), t = col(k, tip), p = i => [x + r * Math.sin(i * PI / 2 + PI / 4), y, z + r * Math.cos(i * PI / 2 + PI / 4)];
  for (let i = 0; i < 4; i++) { k.poly([p(i), p(i + 1), [x, y + h, z]], [a, a, t]); k.poly([p(i + 1), p(i), [x, y - h * .5, z]], a); }
}

// Side view of a tongue of length L at height y: 'up' curls upwards, 'down' droops, 'cut' is a plain rounded end.
const tongue = (kind, y, L, h) => (kind === 'cut' ? [[-.02, y, y + h], [L - .2, y, y + h], [L - .06, y + h * .5, y + h]]
  : kind === 'down' ? [[-.02, y, y + h], [L - .24, y, y + h], [L + .03, y - .1, y - .03]]
    : [[-.02, y, y + h], [L - .2, y, y + h * .86], [L + .06, y + h * .7, y + h * 1.04]]);
// Carved head over the tongues: a phoenix, a dragon or a cloud scroll.
export function head(k, kind, z, y, c, o) {
  if (kind === 'cloud') return blade(k, [[-.05, y, y + .24], [z, y, y + .24], [z + .16, y + .06, y + .3], [z + .3, y + .14, y + .22]], .11, c, o.tip, { top: true });
  const s = kind === 'dragon' ? 1.25 : 1; // neck, brow, open beak
  blade(k, [[-.05, y, y + .2], [z, y + .02, y + .24], [z + .14 * s, y + .06, y + .36 * s], [z + .28 * s, y + .12, y + .33 * s]], .12 * s, c, o.neck || c, { top: true });
  blade(k, [[z + .27 * s, y + .22 * s, y + .33 * s], [z + .46 * s, y + .2 * s, y + .23 * s]], .09 * s, o.tip, o.tip, { top: true });
  blade(k, [[z + .25 * s, y + .1, y + .17 * s], [z + .4 * s, y + .06, y + .09]], .08 * s, o.tip, o.tip);
  if (kind === 'dragon') for (const q of [1, -1]) k.beam([q * .06, y + .4, z + .2], [q * .15, y + .56, z + .02], .04, .05, o.horn || C.ochre, { ends: 'q' });
}

/** One set on height y. n steps of `step`, tiers of `th`. rich draws every small block and arm end; sparse keeps one arm a step and every = 2 every second tongue, for backs. */
export function bracketSet(k, y, { n = 3, step = .31, th = .25, tongues = 'up', top = 'cloud', rich = true, sparse = false, every = 1, short = .34, long = .5, arms = C.green, arms2 = C.teal, edge = C.greenHi, wood = C.green, tip = C.ochre, blocks = C.red, lotus = null, cap = C.red, ...o } = {}) {
  k.box(-.2, .2, y + .08, y + .2, -.05, .2, cap, { skip: 'nt' }); k.poly([[-.14, y, .13], [.14, y, .13], [.2, y + .08, .2], [-.2, y + .08, .2]], col(k, cap, .8));
  if (lotus) for (const q of [-.12, 0, .12]) k.poly([[q - .05, y + .03, .17], [q + .05, y + .03, .17], [q + .075, y + .13, .215], [q, y + .21, .235], [q - .075, y + .13, .215]], col(k, lotus)); // cap block carved as a lotus leaf
  const y1 = y + .2, h = th - .1;
  for (let t = 0; t <= n; t++) {
    const Y = y1 + t * th;
    if (t < n) { if ((n - 1 - t) % every === 0) blade(k, rich ? tongue(tongues, Y, step * (t + 1) + .22, h + .03) : [[0, Y, Y + h], [step * (t + 1) + .2, Y + (tongues === 'up' ? h * .5 : 0), Y + h]], .11, wood, tip); if (lotus && rich) bud(k, 0, Y + h + .12, step * (t + 1) + .16, .07, .13, lotus, tip); }
    else if (top && rich) head(k, top, n * step + .06, Y, wood, { tip, ...o });
    for (let i = rich ? 0 : 1; i <= n; i++) {
      const second = t === i + 1; if (t !== i && (!second || sparse || !i && !rich)) continue;
      const L = second ? long : short, z = i * step, last = i === n;
      arm(k, z + .02, Y, last ? long : L, h, (t + i) % 2 ? arms2 : arms, edge, { ends: rich && i > 1 });
      if (rich && i && blocks) for (const x of [-1, 1]) block(k, x * ((last ? long : L) - .09), z + .03, Y + h, blocks);
      if (lotus && rich && i) for (const q of [-1, 1]) k.poly([[q * L * .5 - .1, Y + .02, z + .085], [q * L * .5 + .1, Y + .02, z + .085], [q * L * .5 + .13, Y + h * .7, z + .1], [q * L * .5, Y + h + .05, z + .11], [q * L * .5 - .13, Y + h * .7, z + .1]], col(k, lotus, .95));
    }
  }
}
/** Sets along one side at the given x, the beams that tie them, and the painted panels between. Returns the height of the tops. */
export function bracketRow(k, xs, half, y, o = {}, panel = {}) {
  const { n = 3, step = .31, th = .25 } = o, y1 = y + .2, { back = C.green, field = null, motif = null, tie = C.red, over = 0 } = panel;
  k.poly([[-half, y, -.02], [half, y, -.02], [half, y1 + (n + 2) * th + .55, -.02], [-half, y1 + (n + 2) * th + .55, -.02]], col(k, back, .55));
  xs.forEach((x, i) => {
    if (abs(x) <= half + .01) bracketSet(k.at(x, 0), y, o);
    const e = xs[i + 1]; if (e === undefined || !field) return;
    const m = (x + e) / 2, w = (e - x) / 2 - .26, H = th * 1.7, f = col(k, field); // wavy panel between two sets
    k.poly([[m - w, y + .02, .0], [m + w, y + .02, .0], [m + w * .8, y + H * .5, .0], [m + w * .3, y + H * .72, .0], [m, y + H, .0], [m - w * .3, y + H * .72, .0], [m - w * .8, y + H * .5, .0]], f);
    if (motif) k.poly([[m - .13, y + .08, .02], [m + .13, y + .08, .02], [m + .17, y + .2, .02], [m, y + .34, .02], [m - .17, y + .2, .02]], col(k, motif));
  });
  for (let i = 1; i < n; i++) { const Y = y1 + (i + 1) * th + th * .5, L = half + over + i * step; k.beam([-L, Y, i * step], [L, Y, i * step], .1, th * .55, tie, { ends: 'both', top: false }); }
  return y1 + (n + 1) * th;
}
// Tongues on the diagonal of a hipped corner, longer by the root of two.
export function cornerSet(k, sx, sz, X, Z, y, { n = 3, step = .31, th = .25, tongues = 'up', wood = C.green, tip = C.ochre, top = 'cloud', ...o } = {}) {
  const f = k.at(sx * X, sz * Z, Math.atan2(sx, sz));
  for (let t = 0; t < n; t++) blade(f, tongue(tongues, y + .2 + t * th, (step * (t + 1) + .22) * 1.36, th - .06), .15, wood, tip);
  head(f, top, (n * step + .06) * 1.38, y + .2 + n * th, wood, { tip, ...o });
}
// Positions of sets: on every post, and m[i] between the posts of bay i.
export function spots(bays, m) {
  const half = bays.reduce((s, v) => s + v, 0) / 2, out = [-half]; let x = -half;
  bays.forEach((w, i) => { const c = Array.isArray(m) ? m[i] : m; for (let j = 1; j <= c + 1; j++) out.push(x + w * j / (c + 1)); x += w; });
  return out;
}
// Simple wing bracket (ikgong) of a pavilion: one drooping tongue over each post and a carved arm along the beam.
export function wingBracket(k, y, { wood = C.green, tip = C.ochre, edge = C.greenHi } = {}) {
  k.box(-.17, .17, y + .1, y + .26, -.17, .17, tip, { skip: 't', low: .7 });
  blade(k, [[-.1, y - .2, y + .1], [.3, y - .16, y + .1], [.5, y - .2, y + .02], [.64, y - .27, y - .19]], .1, wood, tip);
  arm(k, 0, y + .26, .5, .17, wood, edge, { d: .2 });
}
