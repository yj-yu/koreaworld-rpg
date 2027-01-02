// What grows in the works: a field of buckwheat, a vegetable plot, an arbour of grapes, one flower in a jar. The look of the day comes from season.js; ground(x, z)
// is the height of the soil at a point of the piece. ESTIMATED: sizes, rows and shapes of the plants.
import { dice } from '../../museums/forms.js';
const { cos, PI, sin } = Math;
const SOIL = [.36, .27, .19], GREEN = [.33, .46, .22], WOOD = [.45, .34, .24], flat = () => 0;

/** ridges of earth along z; w x d metres */
function ridges(F, n, w, d, ground, h = .14) {
  const step = w / n, m = 6;
  F.as('stone');
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + .5) * step, rows = Array.from({ length: m + 1 }, (_, k) => { const z = d / 2 - k / m * d; return [[-.5, -.06], [-.24, h], [.24, h], [.5, -.06]].map(([u, y]) => [x + u * step, ground(x + u * step, z) + y, z]); });
    F.skin(rows, (a, b) => SOIL.map(v => v * (.85 + .3 * dice(i * 9 + a, b))));
  }
}
const leaf = (F, x, y, z, a, long, wide, rise, c) => { const s = sin(a), k = cos(a), p = [x + s * long * .5 + k * wide, y + rise, z + k * long * .5 - s * wide], q = [x + s * long * .5 - k * wide, y + rise, z + k * long * .5 + s * wide], t = [x + s * long, y + rise * .6, z + k * long]; F.tri([x, y, z], p, t, c).tri([x, y, z], t, q, c); };

export function buckwheat(F, { stage = 'flower', ground = flat } = {}) {
  const w = 8.4, d = 7, n = 14;
  ridges(F, n, w, d, ground, .1);
  if (stage === 'bare') return;
  const high = { sprout: .1, green: .42, flower: .58, seed: .55 }[stage], stem = stage === 'seed' ? [.55, .24, .19] : [.52, .4, .28];
  F.as('cloth');
  for (let i = 0; i < n; i++) for (let j = 0; j < 27; j++) {
    const k = i * 31 + j, x = -w / 2 + (i + .5 + .3 * (dice(k, 1) - .5)) * w / n, z = -d / 2 + (j + dice(k, 2)) * d / 27, y = ground(x, z) + .08, h = high * (.8 + .4 * dice(k, 3)), a = 2 * PI * dice(k, 4);
    if (h > .2) F.tri([x - .02, y, z], [x + .02, y, z], [x, y + h, z], stem);
    for (let e = 0; e < 3; e++) leaf(F, x, y + h * (.25 + .2 * e), z, a + e * 2.1, .1 + .12 * high, .05 + .03 * high, .05, GREEN.map(v => v * (stage === 'seed' ? .8 : 1) * (.8 + .4 * dice(k, e + 5))));
    if (stage === 'flower' || stage === 'seed') { const c = stage === 'flower' ? [.95, .94, .92] : [.35, .24, .17]; for (let e = 0; e < 3; e++) { const b = a + e * 2.2, X = x + sin(b) * .09, Z = z + cos(b) * .09; F.on({ x: X, y: y + h * (.86 + .12 * dice(k, e)), z: Z, ry: b }, () => { const r = stage === 'flower' ? .065 : .035; F.tri([-r, 0, r], [r, 0, r], [0, r, 0], c).tri([r, 0, r], [0, 0, -r * 1.3], [0, r, 0], c).tri([0, 0, -r * 1.3], [-r, 0, r], [0, r, 0], c); }); } }
  }
}

export function plot(F, { stage = 'summer', ground = flat } = {}) {
  const w = 4.2, d = 3.8, n = 5;
  ridges(F, n, w, d, ground, .16);
  F.as('cloth');
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + .5) * w / n;
    if (stage === 'bare') { for (let j = 0; j < 16; j++) { const z = -d / 2 + (j + .5) * d / 16, a = PI * dice(i, j); F.box(x, ground(x, z) + .16, z, .34, .02, .05, [.68, .58, .36], { yaw: a }); } continue; } // straw over the ridges
    const pepper = stage === 'summer' && i > 2, m = stage === 'sprout' ? 11 : pepper ? 6 : stage === 'cabbage' ? 7 : 10;
    for (let j = 0; j < m; j++) {
      const z = -d / 2 + (j + .5) * d / m, y = ground(x, z) + .15, k = i * 20 + j;
      if (pepper) {
        F.as('wood').tube([[x, y, z], [x, y + .75, z]], .012, WOOD, { seg: 4 }).as('cloth');
        for (let e = 0; e < 14; e++) { const a = e * 2.4, r = .05 + .12 * dice(k, e); leaf(F, x + sin(a) * r, y + .2 + e * .035, z + cos(a) * r, a, .16, .045, .03, GREEN.map(v => v * (.8 + .4 * dice(e, k)))); }
        for (let e = 0; e < 5; e++) { const a = e * 1.9 + k; F.tube([[x + sin(a) * .15, y + .4 + .05 * e, z + cos(a) * .15], [x + sin(a) * .17, y + .29 + .05 * e, z + cos(a) * .17]], [.014, .003], e % 2 ? [.7, .1, .07] : [.25, .42, .14], { seg: 4 }); }
      } else if (stage === 'cabbage') {
        F.ball(x, y + .13, z, [.13, .15, .13], [.66, .74, .42], { seg: 8, rows: 5 });
        for (let e = 0; e < 8; e++) leaf(F, x, y + .02, z, e * .785 + k, .32, .12, .12, [.34, .5, .22].map(v => v * (.85 + .3 * dice(e, k))));
      } else { const s = stage === 'sprout' ? .5 : 1; for (let e = 0; e < 8; e++) leaf(F, x, y, z, e * 2.4 + k, s * (.16 + .01 * e), s * .07, s * .1, (i % 2 ? [.42, .2, .2] : [.45, .62, .25]).map(v => v * (.8 + .35 * dice(e, k)))); }
    }
  }
}

export function arbour(F, { stage = 'grapes', ground = flat } = {}) {
  const [w, d, h] = [3.8, 2.9, 2.05], bare = stage === 'bare';
  for (const x of [-1, 0, 1]) for (const z of [-1, 1]) { const X = x * w / 2, Z = z * d / 2, y = ground(X, Z); F.as('wood').box(X, y - .3, Z, .1, h - y + .3, .1, WOOD); if (x) F.tube([[X * .93, y - .05, Z * .9], [X * .8, h * .5, Z * .84], [X * .6, h + .04, Z * .7], [X * .1, h + .07, Z * .2]], [.05, .035, .025, .012], [.33, .25, .19], { seg: 6 }); }
  for (const x of [-1, 0, 1]) F.box(x * w / 2, h, 0, .08, .08, d + .3, WOOD);
  for (let i = 0; i < 7; i++) F.as('iron').tube([[-w / 2 - .1, h + .1, (i / 6 - .5) * d], [w / 2 + .1, h + .1, (i / 6 - .5) * d]], .008, [.5, .5, .5], { seg: 3 });
  for (let i = 0; i < 12; i++) { const x = (dice(i, 1) - .5) * w, z = (dice(i, 2) - .5) * d; F.as('wood').tube([[x, h + .11, z], [x + dice(i, 3) - .5, h + .14, z + (dice(i, 4) - .5) * 1.2]], .009, [.38, .28, .2], { seg: 3 }); }
  if (bare) return;
  F.as('cloth');
  for (let i = 0; i < 210; i++) { const a = 6.3 * dice(i, 3), edge = i % 6 === 0; F.on({ x: (dice(i, 1) - .5) * (w + .3), y: h + (edge ? -.2 * dice(i, 6) : .1 + .1 * dice(i, 4)), z: (dice(i, 2) - .5) * (d + .2), ry: a, rx: edge ? 1 : .25 }, () => { const c = [.35, .52, .2].map(v => v * (.75 + .5 * dice(i, 5))), r = .12; F.tri([-r, 0, 0], [0, 0, r * 1.2], [r, 0, 0], c).tri([-r, 0, 0], [r, 0, 0], [0, 0, -r], c).tri([-r, 0, 0], [0, 0, -r], [0, 0, r], c); }); }
  if (stage !== 'grapes') return;
  for (let i = 0; i < 20; i++) { const x = (dice(i, 8) - .5) * w * .92, z = (dice(i, 9) - .5) * d * .9; for (let k = 0; k < 9; k++) { const t = k / 9, a = k * 2.4; F.as('jade').ball(x + sin(a) * .045 * (1 - t), h - .02 - t * .2, z + cos(a) * .045 * (1 - t), .024, [.62, .74, .4], { seg: 4, rows: 3 }); } }
}

export function flower(F) {
  F.as('jade').lathe([[.05, 0], [.055, .006, 1], [.05, .03], [.09, .1], [.1, .16], [.07, .23], [.04, .26], [.045, .29, 1], [.036, .29], [.03, .25], [0, .2]], [.9, .91, .89], { seg: 22 });
  F.as('cloth').tube([[0, .2, 0], [.01, .38, .005], [.045, .54, .01]], [.006, .005, .004], GREEN, { seg: 5 });
  for (const [y, a] of [[.36, .4], [.43, 2.9]]) leaf(F, .01, y, 0, a, .16, .035, .05, GREEN);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 + r; i++) { const a = i / (6 + r) * 2 * PI + r, o = .02 + .025 * r, c = [.72 + .06 * r, .2 + .05 * r, .24 + .05 * r]; F.on({ x: .045, y: .54, z: .01, ry: a, rz: -.2 }, () => F.tri([-.02 - .008 * r, .01, o * .3], [.02 + .008 * r, .01, o * .3], [0, .06 - .012 * r, o + .02], c).tri([.02 + .008 * r, .01, o * .3], [-.02 - .008 * r, .01, o * .3], [0, .06 - .012 * r, o + .02], c)); }
}
