// Carved figures, copied from scripts/lib/gyeongju-heritage/figures.mjs of this repository.
import { surface, tube, addTaperedBox, addPolyFrustum, addBox, slab } from '../leveled-kit.mjs';
import { ball, both, block } from './stone.mjs';

const mix = (a, b, t) => a + (b - a) * t;
/** Closed body along y. rows = [[y, rx, rz, cx, cz], ...]; folds ripple the skin. */
export function form(b, rows, hex, { nu = 14, nv = rows.length * 2 - 2, folds = 0, waves = 9, cap = true, drop = 0 } = {}) {
  const at = t => {
    const f = t * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(f)), k = f - i, s = k * k * (3 - 2 * k) * .4 + k * .6;
    return [0, 1, 2, 3, 4].map(n => mix(rows[i][n] || 0, rows[i + 1][n] || 0, n ? s : k));
  };
  surface(b, (u, v) => {
    const [y, rx, rz, cx, cz] = at(v), a = u * Math.PI * 2, w = 1 + folds * Math.sin(a * waves + v * 2);
    return [cx + Math.sin(a) * rx * w, y - drop * Math.max(0, Math.cos(a)) * (1 - v), cz + Math.cos(a) * rz * w];
  }, nu, nv, hex);
  if (cap) { const [y, rx, rz, cx, cz] = at(1); if (rx > .02) ball(b, cx, y, cz, rx, rx * .45, rz, hex, 0); }
}

/** Head about 1 unit high at y..y+1, scaled by s. Face looks to +z. */
export function head(L, x, y, z, s, hex, { knob = false, crown = false, hat = false, foreign = false, dark = 0x8b8476 } = {}) {
  const Q = both(L, { x, y, z, s }), { b, d } = Q;
  form(b, [[-.12, .2, .2, 0, -.04], [.02, .2, .22, 0, 0], [.12, .28, .3, 0, .03], [.38, .36, .37, 0, 0], [.62, .37, .38, 0, -.02], [.85, .26, .28, 0, -.03], [.94, .1, .1, 0, -.03]], hex, { nu: 8, nv: 5 });
  // brow, nose, lips, long ears
  tube(d, [[-.24, .6, .28], [-.1, .63, .36], [0, .57, .37], [.1, .63, .36], [.24, .6, .28]], .022, hex, { sides: 4 });
  const n = foreign ? 1.7 : 1;
  addTaperedBox(d, -.06 * n, .06 * n, .3, .37 + .07 * n, -.03, .03, .3, .38, .36, .6, hex);
  tube(d, [[-.1, .26, .3], [0, .25, .35], [.1, .26, .3]], .025, dark, { sides: 4 });
  for (const k of [-1, 1]) {
    ball(d, k * .13, .51, .325, .07, .03, .035, dark, 0);
    addTaperedBox(d, k * .35 - .03, k * .35 + .03, -.07, .05, k * .37 - .04, k * .37 + .04, -.1, .07, .22, .62, hex);
  }
  if (knob) { ball(d, 0, .86, -.05, .33, .2, .33, dark, 0); ball(b, 0, 1.06, -.06, .16, .14, .16, dark, 0); }
  if (crown) { form(b, [[.72, .38, .39, 0, -.02], [.95, .4, .4, 0, -.02], [1.12, .22, .24, 0, -.04]], hex, { nu: 10, nv: 3 }); for (const k of [-1, 0, 1]) ball(d, k * .2, 1, .34 - Math.abs(k) * .08, .09, .16, .06, hex, 0); }
  if (hat) { addTaperedBox(b, -.4, .4, -.38, .38, -.36, .36, -.34, .34, .7, .92, hex); addTaperedBox(b, -.27, .27, -.36, .05, -.2, .2, -.3, 0, .92, 1.25, hex); }
  if (foreign) {
    // curly hair under a band, thick beard to the chest
    form(b, [[.55, .42, .4, 0, -.07], [.78, .43, .43, 0, -.05], [1, .25, .27, 0, -.05]], dark, { nu: 9, nv: 3 });
    tube(b, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.sin(i * Math.PI / 4) * .42, .72, Math.cos(i * Math.PI / 4) * .42 - .04]), .05, hex, { sides: 4, closed: true });
    form(b, [[-.38, .1, .06, 0, .34], [-.1, .25, .12, 0, .28], [.24, .3, .14, 0, .23]], dark, { nu: 8, nv: 3, folds: .06, waves: 4 });
  }
}

/** Standing robed figure, total height h, facing +z. */
export function standing(L, h, hex, { kind = 'buddha', flat = 1, headless = false, dark } = {}) {
  const Q = both(L, { s: h / 6.6, sz: flat }), { b, d } = Q;
  form(b, [[0, .86, .55], [.5, .8, .5], [2, .78, .52], [3.2, .8, .55], [4.2, .86, .56], [5, .98, .52], [5.45, .75, .42], [5.65, .28, .26]], hex, { nu: 10, nv: 6, folds: .02, waves: 7 });
  // U shaped robe folds down the front
  for (let i = 0; i < 4; i++) { const y = 4.2 - i * .9, w = .52 - i * .02; tube(d, [[-w, y + .3, .44], [-w * .5, y, .56], [0, y - .1, .6], [w * .5, y, .56], [w, y + .3, .44]], .045, hex, { sides: 3 }); }
  const arm = (k, elbow, hand) => { ball(d, k * .8, 4.98, 0, .33, .34, .32, hex, 0); tube(b, [[k * .84, 4.95, 0], elbow, hand], t => .28 - t * .1, hex, { sides: 5 }); ball(d, ...elbow, .24, .24, .24, hex, 0); ball(d, ...hand, .15, .2, .14, hex, 0); };
  if (kind === 'buddha') { arm(1, [1.12, 3.9, .1], [.72, 4.45, .62]); arm(-1, [-1.14, 3.8, .05], [-.98, 2.75, .3]); }
  if (kind === 'attendant') { arm(1, [1.1, 3.8, .1], [.55, 4.3, .6]); arm(-1, [-1.1, 3.7, .05], [-.95, 2.5, .25]); tube(d, [[-.9, 5, .3], [-.2, 4.2, .62], [.5, 3.1, .6], [.85, 1.2, .5]], .06, hex, { sides: 4 }); }
  if (kind === 'civil') { arm(1, [1.18, 3.9, .15], [.14, 3.75, .78]); arm(-1, [-1.18, 3.9, .15], [-.14, 3.75, .78]); addTaperedBox(b, -.62, .62, .35, .7, -.75, .75, .35, .85, 2.3, 3.75, hex); addBox(b, -.1, .1, .6, 3.8, .8, .98, dark || hex); }
  if (kind === 'warrior') {
    arm(1, [1.35, 4.2, .1], [.75, 4.5, .7]); arm(-1, [-1.35, 3.9, .1], [-.95, 2.7, .55]);
    tube(b, [[-.98, 3.3, .6], [-.98, .5, .7]], t => .13 + t * .08, dark || hex, { sides: 5 });
    tube(b, [[-.8, 3.3, .1], [0, 3.15, .62], [.8, 3.3, .1]], .1, dark || hex, { sides: 5 });
  }
  if (!headless) head(Q, 0, 5.6, .06, 1.02, hex, { knob: kind === 'buddha', crown: kind === 'attendant', hat: kind === 'civil', foreign: kind === 'warrior', dark });
}

/** Seated figure with crossed legs, total height h, facing +z. */
export function seated(L, h, hex, { dark, flat = 1, touch = false, nu = 12 } = {}) {
  const Q = both(L, { s: h / 4.4, sz: flat }), { b, d } = Q;
  form(b, [[.55, 1, .7], [1.4, .8, .55], [2.4, .98, .52], [2.9, .72, .42], [3.12, .3, .28]], hex, { nu, nv: 6, folds: .02 });
  form(b, [[0, 1.6, .95, 0, .25], [.35, 1.72, 1.05, 0, .28], [.72, 1.25, .8, 0, .2]], hex, { nu: nu + 2, nv: 4, folds: .02, waves: 7 });
  for (let i = 0; i < 4; i++) tube(d, [[-.6, 2.4 - i * .4, .42], [-.1, 2 - i * .4, .6], [.55, 2.25 - i * .4, .45]], .045, hex, { sides: 3 });
  // earth-touching: right hand over the knee, left hand in the lap; else a medicine jar is held
  tube(b, touch ? [[.85, 2.65, 0], [1.2, 1.6, .15], [.3, 1.08, .95]] : [[.85, 2.65, 0], [1.2, 1.75, .15], [.5, 1.55, .8]], t => .27 - t * .1, hex, { sides: 5 });
  tube(b, touch ? [[-.85, 2.65, 0], [-1.25, 1.65, .25], [-1.02, .75, 1.12]] : [[-.85, 2.65, 0], [-1.2, 1.6, .15], [-.45, 1, .95]], t => .27 - t * .1, hex, { sides: 5 });
  for (const k of [-1, 1]) ball(d, k * .8, 2.62, 0, .32, .3, .3, hex, 0);
  if (touch) { ball(d, -1, .62, 1.16, .17, .28, .1, hex, 0); tube(b, [[.62, 2.95, .25], [.1, 2.35, .56], [-.72, 1.7, .5]], .07, dark || hex, { sides: 3 }); }
  else ball(d, .42, 1.72, .9, .2, .2, .2, dark || hex, 0);
  head(Q, 0, 3.1, .06, 1.02, hex, { knob: true, dark });
}

/** Sitting lion on a plinth, about 1.75 m with it. turn = head yaw. */
export function lion(L, hex, turn, dark, stone) {
  const { b, d } = L;
  block(b, 0, -.9, 0, .95, 1.2, 1.35, stone); block(d, 0, .28, 0, .85, .06, 1.22, stone);
  form(b, [[.3, .4, .42, 0, -.22], [.55, .4, .42, 0, -.2], [.9, .35, .3, 0, .04], [1.25, .3, .28, 0, .14], [1.42, .2, .2, 0, .16]], hex, { nu: 8, nv: 5 });
  for (const k of [-1, 1]) {
    tube(b, [[k * .22, 1.12, .24], [k * .23, .7, .38], [k * .23, .36, .4]], t => .13 - t * .03, hex, { sides: 5 });
    ball(d, k * .23, .36, .48, .12, .08, .16, hex, 0);
    ball(b, k * .32, .5, -.12, .15, .25, .32, hex, 0); ball(d, k * .36, .36, .1, .1, .07, .18, hex, 0);
  }
  tube(d, [[0, .45, -.6], [.05, .8, -.62], [0, 1.02, -.5]], .08, hex, { sides: 5 });
  const H = both(L, { y: 1.45, z: .2, ry: turn });
  ball(H.b, 0, .12, 0, .3, .3, .28, hex, 0); ball(H.b, 0, .02, .24, .19, .15, .15, hex, 0);
  ball(H.d, 0, .11, .38, .07, .05, .04, dark, 0); addBox(H.d, -.14, .14, -.06, -.02, .3, .385, dark);
  for (const k of [-1, 1]) { ball(H.d, k * .12, .19, .24, .05, .045, .04, dark, 0); ball(H.d, k * .24, .34, -.02, .07, .1, .05, hex, 0); for (let i = 0; i < 3; i++) ball(H.d, k * (.24 + (i % 2) * .05), .2 - i * .15, -.02 - (i % 2) * .1, .09, .09, .09, hex, 0); }
  for (let i = 1; i < 4; i++) ball(d, Math.sin(i - 2) * .22, 1.2 - Math.abs(i - 2) * .02, .36 - Math.abs(i - 2) * .05, .06, .07, .05, hex, 0);
}

/** Octagonal grave pillar with a bud on top. */
export function pillar(L, hex, stone, h = 3.1) {
  const { b, d } = L;
  block(b, 0, -.9, 0, 1.1, 1.05, 1.1, stone); block(b, 0, .15, 0, .86, .2, .86, stone);
  addPolyFrustum(b, { y0: .35, y1: h - .45, r0: .33, r1: .28, sides: 6, hex });
  for (const y of [.4, h - .62]) addPolyFrustum(d, { y0: y, y1: y + .12, r0: .37, r1: .35, sides: 6, hex: stone });
  form(b, [[h - .45, .3, .3], [h - .25, .33, .33], [h - .08, .2, .2], [h, .04, .04]], hex, { nu: 6, nv: 3 });
}

/** Lotus seat: two rows of petals drawn as a scalloped bowl over a spread foot. */
export function lotus(L, x, y, z, rx, rz, h, hex, dark, waves = 8) {
  const { b, d } = both(L, { x, y, z }), n = waves * 2;
  const row = (B, y0, y1, r0, r1, k) => surface(B, (u, v) => {
    const a = u * Math.PI * 2, w = 1 + .07 * Math.cos(a * waves + k), r = (r0 + (r1 - r0) * Math.sin(v * Math.PI / 2)) * w;
    return [Math.sin(a) * rx * r, y0 + (y1 - y0) * v - .1 * h * Math.cos(a * waves + k) * (y1 < y0 ? -1 : 1) * v, Math.cos(a) * rz * r];
  }, n, 2, hex);
  row(d, h * .48, 0, .7, .98, 0); row(b, h * .48, h, .7, 1, Math.PI);
  slab(b, Array.from({ length: 10 }, (_, i) => [Math.sin(i * .6283) * rx * .97, Math.cos(i * .6283) * rz * .97]), h * .97, hex);
  tube(d, Array.from({ length: 12 }, (_, i) => [Math.sin(i * .5236) * rx * .74, h * .48, Math.cos(i * .5236) * rz * .74]), h * .06, dark, { sides: 4, closed: true });
}

/** Pointed jewel shaped halo in low relief on a plane facing +z. */
export function halo({ b, d }, x, y, z, w, h, hex, dark) {
  const P = (t, k, o) => { const a = t * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a), up = c > 0 ? 1 + .22 * Math.pow(c, 6) : 1; return [x + s * w / 2 * k, y + h / 2 + c * h / 2 * k * up, z + o]; }, n = 14;
  for (let i = 0; i < n; i++) {
    const u = i / n, v = (i + 1) / n;
    b.pushTri(0, [x, y + h / 2, z + .07], P(u, 1, .07), P(v, 1, .07), hex, [0, 0, 1]);
    b.pushQuad(0, P(u, 1, -.2), P(v, 1, -.2), P(v, 1, .07), P(u, 1, .07), dark, [Math.sin(u * 6.283), -Math.cos(u * 6.283), .3]);
    d.pushQuad(0, P(u, .8, .08), P(v, .8, .08), P(v, .85, .08), P(u, .85, .08), dark, [0, 0, 1]);
  }
}
