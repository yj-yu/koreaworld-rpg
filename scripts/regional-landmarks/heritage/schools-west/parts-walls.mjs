// Long school walls on a frame f(u, y, d) and the details set on them. A front of 50 m has over a hundred windows, so walls are
// cut in bands at the window heads and sills, and slabs leave out the faces nobody sees.
import { GLOW, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { courses } from '../modern-west/parts-walls.mjs';
import { drawOpening } from '../modern-west/parts-openings.mjs';

const { PI, cos, round, sin } = Math;

// Round window in a raised ring, with a cross of glazing bars. It sits on the wall face.
export function oculus(b, f, u, y, r, { trim, frame = 0x34383a, glass = 0x3d4c55, ring = .16, out = .07, d = 0, n = 10, lit = false } = {}) {
  const P = (i, q, e) => { const a = i / n * 2 * PI; return f(u + q * cos(a), y + q * sin(a), d + e); };
  for (let i = 0; i < n; i++) {
    b.pushTri(lit ? GLOW : 1, f(u, y, d + .015), P(i, r, .015), P(i + 1, r, .015), glass);
    b.pushQuad(0, P(i, r, out), P(i, r + ring, out), P(i + 1, r + ring, out), P(i + 1, r, out), jitter(b, trim, .07));
    b.pushQuad(0, P(i, r, 0), P(i, r, out), P(i + 1, r, out), P(i + 1, r, 0), shade(trim, .6));
  }
  panel(b, f, u - .03, u + .03, y - r, y + r, d + .035, frame); panel(b, f, u - r, u + r, y - .03, y + .03, d + .035, frame);
}

// Wall in bands: whole runs above and below the windows, short piers between them, each `row` high at most.
export function banded(b, f, u0, u1, y0, y1, openings, { hex, row = 1.1, run = 9, amount = .07, d = 0 }) {
  const Y = [...new Set([y0, y1, ...openings.flatMap(o => [o.y, o.y + o.h])])].filter(y => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < Y.length; i++) {
    const [lo, hi] = [Y[i - 1], Y[i]]; if (hi - lo < .01) continue;
    const cut = openings.filter(o => o.y < hi - .005 && o.y + o.h > lo + .005).sort((p, q) => p.u - q.u);
    const edges = [u0, ...cut.flatMap(o => [o.u - o.w / 2, o.u + o.w / 2]), u1];
    for (let e = 0; e < edges.length; e += 2) if (edges[e + 1] - edges[e] > .01) courses(b, f, edges[e], edges[e + 1], lo, hi, { hex, row, run, amount, d });
  }
  for (const o of openings) (o.kind && o.kind !== 'sash' ? drawOpening : pane)(b, f, { wallHex: hex, d, ...o });
}

// Window as walkers see it from the yard: head and jambs, one pane, glazing bars. No border laths, sills come as slabs.
function pane(b, f, { u, y, w, h, d, depth = .2, wallHex, frame, cols = 2, rows = 2, meet = 0, lit = .25 }) {
  const u0 = u - w / 2, u1 = u + w / 2, t = y + h, e = d - depth, on = b.rng() < lit, side = shade(wallHex, .7);
  b.pushQuad(0, f(u0, y, d), f(u0, y, e), f(u0, t, e), f(u0, t, d), side);
  b.pushQuad(0, f(u1, y, e), f(u1, y, d), f(u1, t, d), f(u1, t, e), side);
  b.pushQuad(0, f(u0, t, e), f(u1, t, e), f(u1, t, d), f(u0, t, d), side);
  panel(b, f, u0, u1, y, t, e, on ? 0xc9b98f : 0x46545c, on ? GLOW : 1);
  for (let i = 1; i < cols; i++) panel(b, f, u0 + w * i / cols - .035, u0 + w * i / cols + .035, y, t, e + .03, frame);
  for (const v of [...Array.from({ length: rows - 1 }, (_, i) => (i + 1) / rows), ...(meet ? [meet] : [])]) panel(b, f, u0, u1, y + h * v - .035, y + h * v + .035, e + .035, frame);
}

// Slab on a wall without its back and short ends: sills, panels, belts. under adds the face seen from below.
export function slab(b, f, u0, u1, y0, y1, out, hex, { d = 0, under = false } = {}) {
  panel(b, f, u0, u1, y0, y1, d + out, hex);
  b.pushQuad(0, f(u0, y1, d + out), f(u1, y1, d + out), f(u1, y1, d), f(u0, y1, d), hex);
  if (under) b.pushQuad(0, f(u0, y0, d), f(u1, y0, d), f(u1, y0, d + out), f(u0, y0, d + out), shade(hex, .8));
}

// Flat piers standing out of the wall at the centres U, their heads under a cornice or a cap.
export function piers(b, f, U, w, y0, y1, out, hex, { cap = 0, capHex = shade(hex, 1.2), d = 0, amount = .06 } = {}) {
  for (const u of U) {
    const a = u - w / 2, c = u + w / 2, h = y1 - cap;
    panel(b, f, a, c, y0, h, d + out, jitter(b, hex, amount));
    b.pushQuad(0, f(a, y0, d), f(a, y0, d + out), f(a, h, d + out), f(a, h, d), shade(hex, .88));
    b.pushQuad(0, f(c, y0, d + out), f(c, y0, d), f(c, h, d), f(c, h, d + out), shade(hex, .88));
    if (cap) bar(b, f, a - .06, c + .06, h, y1, d, d + out + .06, capHex);
  }
}

// n centres spread evenly over u0..u1, each in the middle of its share.
export const spread = (u0, u1, n) => Array.from({ length: n }, (_, i) => u0 + (u1 - u0) * (i + .5) / n);
// Horizontal bands [y, height, out] along a wall.
export const belts = (b, f, u0, u1, hex, list) => { for (const [y, h, out] of list) slab(b, f, u0, u1, y, y + h, out, hex, { under: true }); };

// Blocks of a base in one or more courses, laid on a wall frame down into the ground.
export function blockBase(b, f, u0, u1, y0, y1, hex, { row = .45, len = 3.6, out = .08, amount = .12 } = {}) {
  const rows = Math.max(1, round((y1 - y0) / row)), h = (y1 - y0) / rows, n = Math.max(1, round((u1 - u0) / len)), w = (u1 - u0) / n;
  slab(b, f, u0 - out * .6, u1 + out * .6, -3.4, y1, out * .6, shade(hex, .6));
  for (let j = 0; j < rows; j++) for (let i = j % 2 ? -.5 : 0; i < n; i++)
    panel(b, f, Math.max(u0, u0 + i * w) + .012, Math.min(u1, u0 + (i + 1) * w) - .012, y0 + j * h + .012, y0 + (j + 1) * h - .012, out, jitter(b, hex, amount));
}
