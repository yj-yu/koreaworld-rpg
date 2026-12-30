// Round buildings: ring slabs, gallery railings and walls made of chords. Angles are in degrees, 0 points along +z (the front)
// and they grow towards +x, so that a wall runs from left to right as seen from outside.
import { jitter, shade } from '../../../lib/honam-kit.mjs';
import { arcPoints, between } from '../schools-east/parts-modern.mjs';

const RAD = Math.PI / 180, { round } = Math;
export const polar = (r, a, y = 0) => [r * Math.sin(a * RAD), y, r * Math.cos(a * RAD)];
/** Wall frame { L, f } of the chord from angle a0 to a1. */
export const chord = (r, a0, a1) => { const [p, q] = arcPoints(0, 0, r, a0 * RAD, a1 * RAD, 1); return between(p, q); };

/**
 * Ring slab from radius r0 to r1 (r0 = 0 closes it to a disc): top, outer face, and the soffit unless under is null.
 * rise lifts the inner edge, so a roof falls outwards.
 */
export function ringSlab(b, r0, r1, y0, y1, hex, { n = 30, rise = 0, topHex = hex, under = shade(hex, .7), amount = .03 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = 360 * i / n, c = 360 * (i + 1) / n, tone = jitter(b, topHex, amount);
    if (r0) b.pushQuad(0, polar(r1, a, y1), polar(r1, c, y1), polar(r0, c, y1 + rise), polar(r0, a, y1 + rise), tone);
    else b.pushTri(0, polar(r1, a, y1), polar(r1, c, y1), [0, y1 + rise, 0], tone);
    b.pushQuad(0, polar(r1, a, y0), polar(r1, c, y0), polar(r1, c, y1), polar(r1, a, y1), jitter(b, hex, amount));
    if (under && r0) b.pushQuad(0, polar(r0, a, y0), polar(r0, c, y0), polar(r1, c, y0), polar(r1, a, y0), under);
  }
}

/** Iron railing on an arc: posts, bars and rails as flat iron seen from outside, both: true adds the inner side for walkers on a terrace. */
export function arcRail(b, r, a0, a1, y, { h = 1, hex = 0xb9bcba, post = 10, bars = 4, both = false } = {}) {
  const n = round((a1 - a0) / post), s = (a1 - a0) / n, w = .02 / r / RAD;
  const flat = (a, c, lo, hi) => { const P = [[a, lo], [c, lo], [c, hi], [a, hi]].map(([q, v]) => polar(r, q, y + v)); b.pushQuad(0, ...P, hex); if (both) b.pushQuad(0, ...P.reverse(), shade(hex, .8)); };
  for (let i = 0; i < n; i++) {
    const a = a0 + i * s, c = a + s;
    flat(a - w * 1.6, a + w * 1.6, 0, h); flat(a, c, h - .05, h); if (bars > 1) flat(a, c, .12, .15);
    b.pushQuad(0, polar(r, a, y + h), polar(r, c, y + h), polar(r - .06, c, y + h), polar(r - .06, a, y + h), shade(hex, 1.1));
    for (let j = 1; j < bars; j++) { const m = a + s * j / bars; flat(m - w, m + w, .12, h - .05); }
  }
}
