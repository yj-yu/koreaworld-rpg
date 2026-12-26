// Granite school walls: hammer-dressed blocks in courses of changing height, cut round openings and under gables.
import { bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { banded } from '../schools-west/parts-walls.mjs';

const { max, min, round } = Math;

/**
 * Wall of single blocks on a frame f(u, y, d). The four corners of a block stand out by different small amounts, so that the
 * faces catch the light like split stone. openings as in parts-openings of modern-west. limit(y) = [left, right] narrows the wall
 * towards the top (gables). row and len: mean size of a block, rough: how far corners stand out, tint: share of brown stones.
 */
export function rockWall(b, f, u0, u1, y0, y1, openings = [], { hex, row = .44, len = 1.1, joint = .014, rough = .05, amount = .13, tint = .12, warm = 0xa58e74, bed = shade(hex, .5), limit = null } = {}) {
  const lim = limit ?? (() => [u0, u1]), Y = [...new Set([y0, y1, ...openings.flatMap(o => [o.y, o.y + o.h])])].filter(y => y >= y0 && y <= y1).sort((p, q) => p - q);
  const quad = (a, c, lo, hi, d, tone) => {
    const [l0, r0] = lim(lo), [l1, r1] = lim(hi), at = (u, y, l, r) => f(min(r, max(l, u)), y, d()); if (min(c, r0) - max(a, l0) < .03) return;
    b.pushQuad(0, at(a, lo, l0, r0), at(c, lo, l0, r0), at(c, hi, l1, r1), at(a, hi, l1, r1), tone);
  };
  for (let i = 1; i < Y.length; i++) {
    const cut = openings.filter(o => o.y < Y[i] - .005 && o.y + o.h > Y[i - 1] + .005).sort((p, q) => p.u - q.u), E = [u0, ...cut.flatMap(o => [o.u - o.w / 2, o.u + o.w / 2]), u1];
    const rows = max(1, round((Y[i] - Y[i - 1]) / row)), w = Array.from({ length: rows }, () => .8 + b.rng() * .4), sum = w.reduce((s, v) => s + v, 0); let lo = Y[i - 1];
    for (let j = 0; j < rows; j++) {
      const hi = j === rows - 1 ? Y[i] : lo + (Y[i] - Y[i - 1]) * w[j] / sum;
      for (let e = 0; e < E.length; e += 2) {
        const [s, t] = [E[e], E[e + 1]]; if (t - s < .02) continue; quad(s, t, lo, hi, () => -.02, bed);
        for (let u = s; u < t - 1e-3;) { let v = u + len * (.6 + b.rng() * .85); if (t - v < len * .45) v = t; quad(u + joint, v - joint, lo + joint, hi - joint, () => b.rng() * rough, jitter(b, b.rng() < tint ? warm : hex, amount)); u = v; }
      }
      lo = hi;
    }
  }
  banded(b, f, 0, 0, 0, 0, openings, { hex }); // an empty wall: only the openings are drawn
}

/** Long lintel and sill stones of openings, smoother than the wall round them. */
export function dressings(b, f, openings, hex, { lintel = .3, sill = .18, lap = .22 } = {}) {
  for (const o of openings) {
    const a = o.u - o.w / 2, c = o.u + o.w / 2; bar(b, f, a - lap, c + lap, o.y + o.h, o.y + o.h + lintel, 0, .07, jitter(b, hex, .06));
    if (o.kind !== 'door') bar(b, f, a - lap * .6, c + lap * .6, o.y - sill, o.y, 0, .11, jitter(b, hex, .06));
  }
}

/** Dark slot between stones that stick out left and right of it like the teeth of a comb. */
export function toothedSlot(b, f, u, y, w, h, hex, { teeth = 5, out = .16, side = 0 } = {}) {
  panel(b, f, u - w / 2, u + w / 2, y, y + h, .06, 0x1d1e1f);
  for (let i = 0; i < teeth; i++) for (const s of side ? [side] : [-1, 1]) { const v = y + h * (i + .2) / teeth, a = u + s * w * .5, c = a + s * .2; bar(b, f, min(a, c), max(a, c), v, v + h / teeth * .5, 0, out, jitter(b, hex, .1)); }
}
