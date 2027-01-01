// Metal cladding and outdoor fittings: corrugated walls between posts, boxed porches, downpipes from an eave, fan units, kerbs.
import { range } from '../works/parts-site.mjs';

const { abs, max, round } = Math;
/** Corrugated sheets from y0 up to high (a height or a roof line), x0 to x1. The waves come from the normals, sheets differ in tone. */
export function corrugated(k, x0, x1, y0, high, { hex = '#6b7067', pitch = .3, sheet = 3, amt = .05, z = 0 } = {}) {
  const top = typeof high === 'function' ? high : () => high, n = max(1, round((x1 - x0) / pitch)), w = (x1 - x0) / n, l = [-.42, 0, .9], r = [.42, 0, .9];
  let tone;
  for (let i = 0; i < n; i++) {
    if (i % sheet === 0) tone = k.v(hex, amt);
    const a = x0 + i * w, b = a + w, lo = tone.map(v => v * .9); k.poly([[a, y0, z], [b, y0, z], [b, top(b), z], [a, top(a), z]], [lo, lo, tone, tone], 0, [l, r, r, l]);
  }
}

/** Boxed porch in front of an entrance: flat canopy with a deep fascia on side walls, glazed doors behind. */
export function boxPorch(k, x, w, h, d, { hex = '#26292b', glass = '#2f3a40', lit = true, step = .15, leaves = 4, fascia = .34 } = {}) {
  const a = x - w / 2, b = x + w / 2;
  k.box(a - .45, b + .45, h, h + fascia, -.05, d + .3, hex, { skip: 'n' });
  k.poly([[a - .45, h - .002, -.05], [b + .45, h - .002, -.05], [b + .45, h - .002, d + .3], [a - .45, h - .002, d + .3]], '#4a4d4e');
  for (const u of [a, b - .16]) k.box(u, u + .16, -.4, h, .02, d - .08, hex, { skip: 'nbt' });
  k.box(a - .2, b + .2, -1.5, step, 0, d + .2, '#8e8b83', { skip: 'nb' });
  const y = h - .55, L = (b - a - .32) / leaves; k.poly([[a + .16, step, .06], [b - .16, step, .06], [b - .16, y, .06], [a + .16, y, .06]], lit ? '#8a8674' : glass, lit ? 2 : 1); k.poly([[a, y, .06], [b, y, .06], [b, h, .06], [a, h, .06]], hex);
  range(leaves + 1, i => { const u = a + .16 + i * L; k.box(u - .04, u + .04, step, y, .06, .12, hex, { skip: 'nbt' }); });
  k.box(a + .16, b - .16, step, step + .3, .06, .1, hex, { skip: 'nb' }); k.box(a + .16, b - .16, 1.05, 1.11, .06, .1, hex, { skip: 'nb' });
}

/** Downpipe from under an eave at depth `eave` in front of the wall, back to the wall and down, with three clips. */
export function drain(k, x, top, eave, hex = '#2b2e30', w = .11) {
  k.beam([x, top, eave], [x, top - .5, .1], w, w, hex, { ends: '' }); k.box(x - w / 2, x + w / 2, .15, top - .46, .05, .05 + w, hex, { skip: 'nb' });
  for (const s of [.2, .5, .8]) k.box(x - .1, x + .1, top * s, top * s + .06, 0, .19, hex, { skip: 'n' });
}

/** Outdoor fan unit on a slab: grille with rings. */
export function fanUnit(k, x, z, { w = .95, h = 1.25, d = .36, hex = '#d3d2ca' } = {}) {
  k.box(x - w / 2 - .1, x + w / 2 + .1, -.6, .12, z, z + d + .12, '#8e8b83', { skip: 'b' }); k.box(x - w / 2, x + w / 2, .12, .12 + h, z + .04, z + .04 + d, hex, { skip: 'b' });
  const P = r => range(12, i => { const a = i / 6 * Math.PI; return [x + r * Math.cos(a), .12 + h * .6, r * Math.sin(a)]; }).map(([p, q, s]) => [p, q + s, z + d + .045]);
  k.poly(P(w * .38), '#4d5052'); k.poly(P(w * .3).map(([p, q, s]) => [p, q, s + .004]), '#777a7b'); k.poly(P(w * .1).map(([p, q, s]) => [p, q, s + .008]), '#3c3f40');
}

/** Ventilation grille with slanting blades in a light frame. */
export function grille(k, x, y, w, h, hex = '#c9cac4') {
  k.box(x - w / 2, x + w / 2, y, y + h, 0, .05, hex, { skip: 'n' }); const n = max(3, round(h / .12));
  range(n, i => k.poly([[x - w * .42, y + h * (i + .25) / n, .054], [x + w * .42, y + h * (i + .25) / n, .054], [x + w * .42, y + h * (i + .75) / n, .054], [x - w * .42, y + h * (i + .75) / n, .054]], '#55595a'));
}

/** Reinforced concrete post in the plane of a wall with a head that spreads to both sides; tones run darker towards the foot. */
export function headedPost(k, x, h, { w = .42, head = 1.15, deep = .09, hex = '#9d9384', top = .5, foot = 0 } = {}) {
  const c = k.v(hex, .09), lo = c.map(v => v * .8), a = w / 2, H = head / 2, y = h - top, m = h - top * .45;
  k.poly([[x - a, foot, deep], [x + a, foot, deep], [x + a, y, deep], [x - a, y, deep]], [lo, lo, c, c]);
  k.poly([[x - a, y, deep], [x + a, y, deep], [x + H, m, deep], [x + H, h, deep], [x - H, h, deep], [x - H, m, deep]], c);
  for (const s of [-1, 1]) for (const [p, q, u, v] of [[a, foot, a, y], [a, y, H, m], [H, m, H, h]]) { const e = [[x + s * p, q, deep], [x + s * p, q, 0], [x + s * u, v, 0], [x + s * u, v, deep]]; if (abs(v - q) > .01) k.poly(s > 0 ? e : e.reverse(), lo); }
}
