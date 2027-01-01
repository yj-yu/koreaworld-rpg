// Apartment blocks for the Geumto homes (A-3 and A-2). World metres and metres above sea level, like ../../site.mjs.
// A block is a wing 10 to 13 m deep round a centre line, with a sunny front and a plain back. Wings that share an end point are mitred together.
import { fin, along, ringArea, GLASS, GLOW } from '../../site.mjs';
import { rail } from '../../facades.mjs';

const GLOWING = 0x566a73, PANE = 0x3c5262, FRAME = 0xd3d6d6;
/** Wings of width w along a centre line: one ring of four a wing. Edge 1 is its far end, edge 3 its near end. */
export function wings(line, w) {
  const side = s => line.map((p, i) => {
    const n = [line[i - 1] && [line[i - 1], p], line[i + 1] && [p, line[i + 1]]].filter(Boolean).map(([a, c]) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l * s, -(c[0] - a[0]) / l * s]; });
    const m = n.length > 1 ? n : [n[0], n[0]], k = w / 2 / (1 + m[0][0] * m[1][0] + m[0][1] * m[1][1]);
    return [p[0] + (m[0][0] + m[1][0]) * k, p[1] + (m[0][1] + m[1][1]) * k];
  });
  const l = side(1), r = side(-1);
  return line.slice(1).map((_, i) => [l[i], l[i + 1], r[i + 1], r[i]]);
}
/** True for a wall that looks to the south or the east. */
const sunny = e => { const a = e.p(0, 0), o = e.p(0, 0, 1); return (o[0] - a[0]) * .35 + (o[2] - a[2]) > 0; };
const pane = (a, e, s0, s1, y0, y1, o, lit) => { const on = a.rnd() < lit; e.quad(a.b, s0, s1, y0, y1, o, on ? GLOWING : PANE, on ? GLOW : GLASS); };

/** Family homes: a deep living room window and two bedrooms each. The living room stands in a shallow recess that runs the full height. */
export function familyFront(a, e, { y0, floors, h, units, wall, tone, lit = .2 }) {
  const lo = a.up(y0), hi = lo + floors * h, w = e.len / units;
  for (let u = 0; u < units; u++) {
    // Mirror every other home, so that two living rooms meet in the middle of a wing.
    const flip = u % 2 === 0, S = t => (flip ? (u + 1 - t) : (u + t)) * w, span = (p, q) => [S(p), S(q)].sort((x, y) => x - y);
    const [l0, l1] = span(.04, .42), [r0, r1] = span(.42, 1), [k0, k1] = span(0, .04), DEEP = -.45;
    e.quad(a.b, r0, r1, lo, hi, 0, wall); e.quad(a.b, k0, k1, lo, hi, 0, wall);
    for (const s of [l0, l1]) a.b.pushQuad(0, e.p(s, lo, 0), e.p(s, hi, 0), e.p(s, hi, DEEP), e.p(s, lo, DEEP), tone);
    const [b0, b1] = span(.47, .69), [c0, c1] = span(.75, .95), [t0, t1] = span(.69, .75);
    e.quad(a.b, t0, t1, lo, hi, .03, tone);
    for (let f = 0; f < floors; f++) {
      const y = lo + f * h;
      pane(a, e, l0, l1, y + .3, y + h - .22, DEEP, lit); fin(a.b, e, l0, l1, Math.max(lo, y - .22), y + .3, DEEP, .06, wall);
      pane(a, e, b0, b1, y + .95, y + 2.4, .03, lit); pane(a, e, c0, c1, y + .95, y + 2.4, .03, lit * .7);
      const m = (l0 + l1) / 2;
      e.quad(a.d, m - .05, m + .05, y + .3, y + h - .22, DEEP + .05, FRAME); e.quad(a.d, l0, l1, y + 1.28, y + 1.34, -.02, 0xb9c0c2);
      e.quad(a.d, (b0 + b1) / 2 - .03, (b0 + b1) / 2 + .03, y + .95, y + 2.4, .05, FRAME); e.quad(a.d, r0, r1, y - .02, y + .03, .02, 0xb8b6b0);
    }
    fin(a.b, e, l0, l1, hi - .22, hi, DEEP, .06, wall);
  }
}
/** Back of family homes: small kitchen, bath and utility windows, a stair window column near the elbow. */
export function familyBack(a, e, { y0, floors, h, units, wall, tone, lit = .18 }) {
  const lo = a.up(y0), hi = lo + floors * h, w = e.len / units;
  e.quad(a.b, 0, e.len, lo, hi, 0, wall);
  for (let u = 0; u < units; u++) {
    e.quad(a.b, (u + .38) * w, (u + .52) * w, lo, hi, .03, tone);
    for (let f = 0; f < floors; f++) {
      const y = lo + f * h;
      pane(a, e, (u + .1) * w, (u + .32) * w, y + 1, y + 2.3, .04, lit); pane(a, e, (u + .62) * w, (u + .84) * w, y + 1, y + 2.3, .04, lit);
      for (let k = 0; k < 2; k++) e.quad(a.d, (u + .4) * w, (u + .5) * w, y + 1.2 + k * .4, y + 1.35 + k * .4, .05, 0x7d8284);
    }
  }
  for (let f = 1; f < floors; f++) e.quad(a.d, 0, e.len, lo + f * h - .02, lo + f * h + .03, .015, 0xb8b6b0);
}
/** Small rental homes, one window bay each: balcony recess, slab edge and railing panel, now and then in an accent colour. */
export function smallFront(a, e, { y0, floors, h, unit = 5, wall, tone, accent, lit = .2 }) {
  const lo = a.up(y0), hi = lo + floors * h, n = Math.max(1, Math.round(e.len / unit)), w = e.len / n, DEEP = -.7;
  e.quad(a.b, 0, e.len, lo, hi, DEEP, tone);
  for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .2, Math.max(.2, c * w)); fin(a.b, e, s - .2, s + .2, lo, hi, DEEP, .08, wall); }
  for (let f = 0; f <= floors; f++) fin(a.b, e, 0, e.len, Math.max(lo, lo + f * h - .2), Math.min(hi, lo + f * h + .25), DEEP, .05, wall);
  for (let f = 0; f < floors; f++) for (let c = 0; c < n; c++) {
    const y = lo + f * h, s = c * w + .3, t = s + w - .6;
    pane(a, e, s, s + (t - s) * .7, y + .25, y + h - .25, DEEP + .04, lit);
    if ((c * 5 + f * 3) % 7 < 2) e.quad(a.b, s - .1, t + .1, y + .25, y + 1.3, 0, accent[(c + f) % accent.length]); else e.quad(a.d, s - .1, t + .1, y + 1.22, y + 1.3, 0, 0xaab1b4);
    e.quad(a.d, s + (t - s) * .35 - .03, s + (t - s) * .35 + .03, y + .25, y + h - .25, DEEP + .07, FRAME);
  }
}
/** Corridor side of small homes: glazed ribbons over solid parapets. */
export function corridor(a, e, { y0, floors, h, wall, lit = .3 }) {
  const lo = a.up(y0), hi = lo + floors * h, n = Math.max(1, Math.round(e.len / 5)), w = e.len / n;
  e.quad(a.b, 0, e.len, lo, hi, 0, wall);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h; e.quad(a.b, .5, e.len - .5, y + 1.2, y + 2.45, .03, PANE, GLASS);
    for (let c = 0; c < n; c++) { if (a.rnd() < lit) e.quad(a.b, c * w + .6, (c + 1) * w - .6, y + 1.25, y + 2.4, .05, GLOWING, GLOW); e.quad(a.d, c * w + .5, c * w + .58, y + 1.2, y + 2.45, .06, FRAME); }
    e.quad(a.d, 0, e.len, y - .02, y + .03, .02, 0xa9aaa7);
  }
  for (let c = 2; c < n; c += 4) fin(a.b, e, c * w - .25, c * w + .25, lo, hi, 0, .15, wall);
}
/** Blind end wall with an upright stripe and one small window a floor. */
export function gable(a, e, { y0, floors, h, wall, tone, lit = .2 }) {
  const lo = a.up(y0), hi = lo + floors * h;
  e.quad(a.b, 0, e.len, lo, hi, 0, wall); e.quad(a.b, e.len * .58, e.len * .8, lo, hi, .03, tone);
  for (let f = 0; f < floors; f++) { pane(a, e, e.len * .62, e.len * .76, lo + f * h + 1, lo + f * h + 2.3, .05, lit); e.quad(a.d, 0, e.len, lo + f * h - .02, lo + f * h + .03, .04, 0xb8b6b0); }
}
/** Parapet, roof slab and solar rows of a wing. `joint` lists edges where the next wing goes on at the same height. */
export function roof(a, ring, top, wall, { joint = [], h = 1.2, hex = 0xb3b1aa } = {}) {
  a.slab(ring, top, hex);
  a.walls(ring, (e, i) => { if (joint.includes(i)) return; a.lip(e, top, top + h, -.3, .06); fin(a.b, e, 0, e.len, a.up(top), a.up(top + h), -.3, .06, wall); e.quad(a.b, .3, e.len - .3, a.up(top), a.up(top + h), -.3, wall); });
}
/** Seven-bar figures of a building number, no brand name. `s` is the middle of the text along the wall. */
const BARS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
export function number(a, e, text, s, y, size, hex = 0x4a5258, o = .07) {
  const w = size * .5, t = size * .13, Y = a.up(y);
  [...text].forEach((ch, i) => {
    // Edge metres run from right to left for someone facing the wall when the ring turns the other way. Look at the direction of the wall.
    const p = e.p(0, 0), n = e.p(0, 0, 1), left = (n[0] - p[0]) * e.dz - (n[2] - p[2]) * e.dx > 0, k = left ? -1 : 1, at = s + k * (i - text.length / 2) * size * .72 + k * size * .11;
    const q = (u0, u1, v0, v1) => e.quad(a.b, Math.min(at + k * u0, at + k * u1), Math.max(at + k * u0, at + k * u1), Y + v0, Y + v1, o, hex);
    for (const c of BARS[ch]) ({ a: () => q(0, w, size - t, size), b: () => q(w - t, w, size / 2, size), c: () => q(w - t, w, 0, size / 2), d: () => q(0, w, 0, t), e: () => q(0, t, 0, size / 2), f: () => q(0, t, size / 2, size), g: () => q(0, w, (size - t) / 2, (size + t) / 2) })[c]();
  });
}
/** Box walls, for stair heads, shops and pavilions. */
export function box(a, ring, low, top, wall, roofHex = wall, b = a.b) { a.walls(ring, e => e.quad(b, 0, e.len, a.up(low), a.up(top), 0, wall)); a.slab(ring, top, roofHex, { detail: b === a.d }); }
/** Rectangle round a centre line. */
export const strip = (p, q, w) => [along(p, q, 0, w / 2), along(p, q, 1, w / 2), along(p, q, 1, -w / 2), along(p, q, 0, -w / 2)];
/**
 * Paved court of a housing block: slab, plinth down into the ground and collision. The ring must be convex.
 * `glass(i)` puts windows in the plinth where a storey below shows, `skip` leaves out edges that meet a higher court.
 */
export function court(a, ring, top, { hex = 0xb9b3a6, wall = 0x9a968d, skip = [], open = [] } = {}) {
  a.slab(ring, top, hex); a.floor(ring, top);
  const low = Math.min(...ring.map(p => a.ground(...p))) - 4;
  a.walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    e.quad(a.b, 0, e.len, a.up(low), a.up(top) + .12, 0, wall); fin(a.b, e, 0, e.len, a.up(top) - .3, a.up(top) + .14, 0, .12, 0xd5d1c7);
    for (let y = top - 1.2; y > low + 4; y -= .9) e.quad(a.d, 0, e.len, a.up(y), a.up(y) + .05, .02, 0x7f7b73);
    const cut = open.filter(o => o[0] === i).sort((x, y) => x[1] - y[1]); let s = .2;
    for (const [, p, q] of [...cut, [i, e.len - .2, e.len]]) { if (p - s > 1) rail(a, [e.p(s, a.up(top), -.2), e.p(p, a.up(top), -.2)], { gap: 3 }); s = q; }
  });
  a.mass(ring, low, top, wall, { wall: 10 });
}
/** Flat patch on a court: lawn, playground or path. */
export const patch = (a, ring, y, hex, o = .04) => a.slab(ring, y + o, hex);
export const clockwise = ring => ringArea(ring) > 0;
export { sunny };
