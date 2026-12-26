// Kitchen garden of a lived-in house: bare hoops of a plastic tunnel, beds, potted plants, a glasshouse against a wall.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { addBox, addPolyFrustum, addStrut, jitter } from '../../../lib/honam-kit.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';

const { PI, cos, max, round, sin } = Math;

/** Hoops of a plastic tunnel without its sheet, w wide, along z from z0 to z1. */
export function hoops(b, x, z0, z1, w, { h = 1.5, step = .75, seg = 8, hex = 0xdcdedd, r = .018 } = {}) {
  const n = max(1, round((z1 - z0) / step)), P = (z, i) => { const a = PI * i / seg; return [x - w / 2 * cos(a), h * sin(a) ** .8, z]; };
  for (let j = 0; j <= n; j++) { const z = z0 + (z1 - z0) * j / n; for (let i = 0; i < seg; i++) addStrut(b, P(z, i), P(z, i + 1), r, hex); }
  for (const i of [2, seg / 2, seg - 2]) addStrut(b, P(z0, i), P(z1, i), r, hex);
}

/** Potted plants along a line from [x0, z] to [x1, z]. */
export function pots(b, x0, x1, z, n, { greens = [0x5b7f35, 0x7d9a3a, 0x48692f, 0xa7ac42, 0x7e3b3a], seed = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * i / max(1, n - 1), h = .24 + b.rng() * .14, g = .3 + b.rng() * .2, Z = z + (b.rng() - .5) * .3;
    addPolyFrustum(b, { cx: x, cz: Z, y0: -.1, y1: h, r0: .13, r1: .18, sides: 6, hex: jitter(b, i % 3 ? 0x8d5a42 : 0xd5d2c8, .1) });
    addBlob(b, { x, y: h + g * .75, z: Z, rx: g, ry: g * .95, rz: g, hex: greens[(i * 3 + seed) % greens.length], jit: .2, sub: 0, seed: seed * 19 + i });
  }
}

/** Raised rows of soil in a bed x0..x1 by z0..z1. */
export function rows(b, x0, x1, z0, z1, n, { hex = 0x6d553d } = {}) {
  addBox(b, x0, x1, -1, .05, z0, z1, hex);
  for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + .5) / n, w = (z1 - z0) / n * .3; for (const s of [-1, 1]) { const q = [[x0 + .1, .05, z + s * w], [x1 - .1, .05, z + s * w], [x1 - .1, .17, z], [x0 + .1, .17, z]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), jitter(b, hex, .08)); } }
}

/** Glasshouse leaning on the wall z 0 of a Kit frame: x0..x1, d deep, corrugated clear roof from yIn to yOut, sides closed. */
export function glasshouse(f, x0, x1, d, yIn, yOut, { alu = '#b9bdbb', glass = '#74858a', step = .85, cover } = {}) {
  slope(f, [x0 - .2, yOut, d + .25], [x1 + .2, yOut, d + .25], [x0 - .2, yIn, 0], [x1 + .2, yIn, 0], cover, { t: .04 });
  const n = round((x1 - x0) / step), top = yOut + (yIn - yOut) * .25 / (d + .25) - .06;
  f.poly([[x0, .1, d], [x1, .1, d], [x1, top, d], [x0, top, d]], glass, 1); f.box(x0, x1, -1, .1, d - .1, d + .05, '#a5a196', { skip: 'n' });
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; f.box(x - .025, x + .025, .1, top, d, d + .04, alu, { skip: 'nb' }); }
  for (const y of [.14, 1, top - .03]) f.box(x0, x1, y - .025, y + .025, d, d + .035, alu, { skip: 'new' });
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const P = [[x, .1, 0], [x, .1, d], [x, top, d], [x, yIn - .06, 0]]; f.poly(s > 0 ? [...P].reverse() : P, glass, 1);
    for (const t of [0, .33, .66, 1]) f.beam([x + s * .02, .1, d * t], [x + s * .02, yIn - .06 + (top - yIn + .06) * t, d * t], .04, .04, alu, { ends: '' });
    f.beam([x + s * .02, 1, 0], [x + s * .02, 1, d], .04, .05, alu, { ends: '' });
  }
}
