// White rendered blocks with a steep gable to the street, set side by side, and the round towers that end the row.
import { addBox, addPolyFrustum, bar, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { gable } from './parts-roofs.mjs';
import { banded, piers, slab, spread } from './parts-walls.mjs';

const { PI, cos, sin } = Math;
export const WHITE = 0xe4e3de, METAL = 0xb4babd, DARK = 0x3d4850;

// Pane lying on the wall with one mullion: the many windows of the upper floors.
function flush(b, f, u, y, w, h, lit) {
  const on = b.rng() < lit;
  panel(b, f, u - w / 2, u + w / 2, y, y + h, .03, on ? 0xc9b98f : DARK, on ? 2 : 1); panel(b, f, u - .05, u + .05, y, y + h, .055, WHITE);
}
// Small round-headed light of the gable field.
function eye(b, f, u, y, r, h) {
  const P = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * PI; return f(u + r * cos(a), y + (sin(a) > 0 ? h : 0) + r * sin(a), .04); });
  for (let i = 2; i < 8; i++) b.pushTri(1, P[0], P[i - 1], P[i], DARK);
}

/**
 * One gabled block in the frame of b: front wall on z = front, w wide round x = cx, depth deep, floor at y0.
 * floors x fh give the eaves, rise the gable. cols: windows in a row. sides: [left, right] metres of side wall, from the
 * front, that carry windows. eyes: lights in the gable. belt: storey that starts above a double string course.
 */
export function gabledBlock(b, { cx, w, front = 0, depth, y0, floors, fh = 3.5, rise, cols, sides = [0, 0], eyes = 5, belt = 0, rear = 2, ribs = 6.6 }) {
  const X = w / 2, F = wallFrame('front', front, cx), back = front - depth, top = y0 + floors * fh, apex = top + rise, U = spread(-X + .9, X - .9, cols), win = { w: Math.min(1.3, (w - 1.8) / cols * .62), h: 1.95 };
  const row = i => y0 + i * fh + .95, deep = y0 - 5, split = y0 + fh;
  // Set-back windows on the ground floor, a plain wall above it.
  banded(b, F, -X, X, y0, split, U.map(u => ({ u, y: row(0), ...win, cols: 2, rows: 1, frame: WHITE, depth: .22, lit: .3 })), { hex: WHITE, row: 9, run: 99, amount: .015 });
  panel(b, F, -X, X, split, top, 0, WHITE); b.pushTri(0, F(-X, top), F(X, top), F(0, apex), WHITE);
  for (let i = 1; i < floors; i++) for (const u of U) flush(b, F, u, row(i), win.w, win.h, .3);
  // Lights of the gable field, the middle one highest. Wide gables carry a last row of windows below them.
  const e0 = top + (w > 18 ? 3.4 : 1.2);
  if (w > 18) for (const u of spread(-X * .62, X * .62, cols - 3)) flush(b, F, u, top + .7, win.w, 1.8, .3);
  for (let i = 0; i < eyes; i++) { const k = i - (eyes - 1) / 2, s = w * .115; eye(b, F, k * s, e0 + (2 - Math.abs(k)) * rise * .1, .34, .75); }
  panel(b, F, -X, X, deep, y0, .06, shade(WHITE, .8));
  piers(b, F, [-X + .35, X - .35], .7, deep, top - .2, .22, WHITE);
  if (belt) for (const y of [.1, .55]) slab(b, F, -X, X, y0 + belt * fh + y, y0 + belt * fh + y + .22, .24, shade(WHITE, 1.02), { under: true });
  for (const [k, s] of [-1, 1].entries()) {
    const f = s < 0 ? (u, y, d = 0) => [cx - X - d, y, u] : (u, y, d = 0) => [cx + X + d, y, -u];
    const [a, c] = s < 0 ? [back, front] : [-front, -back]; panel(b, f, a, c, deep, top, 0, shade(WHITE, .97));
    if (!sides[k]) continue;
    const [p, q] = s < 0 ? [front - sides[k], front] : [-front, -front + sides[k]], V = spread(p + .4, q - .4, Math.max(1, Math.round(sides[k] / 2.5)));
    for (let i = 0; i < floors; i++) for (const u of V) flush(b, f, u, row(i), 1.25, win.h, .3);
    slab(b, f, p, q, top - .7, top - .25, .5, WHITE, { under: true });
  }
  const R = (u, y, d = 0) => [cx - u, y, back - d]; panel(b, R, -X, X, deep, top, 0, shade(WHITE, .95));
  b.pushTri(0, [cx + X, top, back], [cx - X, top, back], [cx, apex, back], shade(WHITE, .95));
  for (let i = floors - rear; i < floors; i++) panel(b, R, -X + 1, X - 1, row(i), row(i) + win.h, .04, DARK, 1);
  gable(b, back, front, cx, X, top, apex, { axis: 'z', hex: METAL, step: ribs, rib: .1, over: .35, end: .75, thick: .4, edge: WHITE, under: shade(WHITE, .85) });
  raking(b, F, [[-X, top], [0, apex], [X, top]], WHITE, { layers: [[-.9, -.3, .22]], back: 0 });
  return { top, apex };
}

// Round tower: ribbon windows between free standing round columns under a heavy ring. a0..a1 is the glazed part (0 at +z).
export function rotunda(b, cx, cz, r, y0, floors, { fh = 3.35, bays = 12, a0 = -2.2, a1 = 2.2 } = {}) {
  const P = (a, q, y) => [cx + sin(a) * q, y, cz + cos(a) * q], top = y0 + floors * fh, da = (a1 - a0) / bays, chord = r * 2 * sin(da / 2);
  for (let i = 0; i < bays; i++) {
    const a = a0 + da * i, c = a + da, f = (u, y, d = 0) => { const p = P(a, r + d, y), q = P(c, r + d, y), t = u / chord; return [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]; };
    panel(b, f, 0, chord, y0 - 6, top, 0, WHITE);
    for (let k = 0; k < floors; k++) {
      const y = y0 + k * fh + 1, on = b.rng() < .35;
      panel(b, f, .35, chord - .35, y, y + 1.9, .03, on ? 0xc9b98f : DARK, on ? 2 : 1); panel(b, f, chord / 2 - .05, chord / 2 + .05, y, y + 1.9, .06, WHITE);
      slab(b, f, 0, chord, y - .5, y - .2, .45, shade(WHITE, .98), { under: true });
    }
    addPolyFrustum(b, { cx: P(a, r + .6, 0)[0], cz: P(a, r + .6, 0)[2], y0: y0 - 6, y1: top, r0: .5, r1: .46, sides: 7, hex: WHITE, capTop: false });
  }
  // Closed rear part of the drum, the ring cornice and the roof disc.
  const n = 24, g = i => i / n * 2 * PI;
  for (let i = 0; i < n; i++) {
    const [a, c] = [g(i), g(i + 1)], m = a > PI ? a - 2 * PI : a; if (m < a0 - .01 || m > a1 - .2) b.pushQuad(0, P(a, r * .99, y0 - 6), P(c, r * .99, y0 - 6), P(c, r * .99, top), P(a, r * .99, top), shade(WHITE, .95));
    for (const [q, h, q1, h1] of [[r - .1, 0, r + 1.3, 0], [r + 1.3, 0, r + 1.3, 1.1], [r + 1.3, 1.1, r + .2, 1.5], [r + .2, 1.5, 0, 1.5]]) b.pushQuad(0, P(a, q, top + h), P(c, q, top + h), P(c, q1, top + h1), P(a, q1, top + h1), q1 ? WHITE : METAL);
  }
}

// Flat entrance canopy on four posts, its front edge deep.
export function canopy(b, cx, z, w, d, y0, h, { hex = WHITE, deep = 5 } = {}) {
  addBox(b, cx - w / 2, cx + w / 2, y0 + h, y0 + h + .75, z, z + d, hex, 0, { bottom: true });
  for (const s of [-1, 1]) for (const v of [.3, d - .7]) addBox(b, cx + s * (w / 2 - .5) - .3, cx + s * (w / 2 - .5) + .3, y0 - deep, y0 + h, z + v, z + v + .55, hex);
  const f = wallFrame('front', z, cx); panel(b, f, -w / 2 + 1.2, w / 2 - 1.2, y0, y0 + h - .3, .09, 0xc9b98f, 2); for (let i = 1; i < 5; i++) { const u = -w / 2 + 1.2 + (w - 2.4) * i / 5; panel(b, f, u - .05, u + .05, y0, y0 + h - .3, .12, 0x565d60); }
  bar(b, f, -w / 2 + .6, w / 2 - .6, y0 - deep, y0, 0, d + .6, shade(hex, .75));
}
