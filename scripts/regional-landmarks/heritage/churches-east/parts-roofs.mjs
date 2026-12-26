// Sheet metal roofs with standing seams, gablets, spires and crosses.
import { TAU } from './parts-walls.mjs';

const { cos, sin, hypot, max, min, round } = Math;
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Roof plane over [eave left, eave right, top right, top left] as seen from outside: seams, underside, fascia. */
export function slope(k, [A, B, C, D], { hex = '#5b6a6a', seam = null, pitch = .6, rise = .045, t = .14, soffit = '#8b8880', fascia = null, sidesHex = null, cross = 0 } = {}) {
  const c = k.v(hex, .03), under = k.v(soffit, .02).map(v => v * .8), dn = p => [p[0], p[1] - t, p[2]], sm = k.v(seam ?? hex, .02), edge = k.v(fascia ?? soffit, .02);
  k.poly([A, B, C, D], c); k.poly([dn(D), dn(C), dn(B), dn(A)], under);
  k.poly([dn(A), dn(B), B, A], edge); const e = k.v(sidesHex ?? fascia ?? soffit, .02);
  k.poly([dn(B), dn(C), C, B], e); k.poly([dn(D), dn(A), A, D], e);
  const u = B.map((v, i) => v - A[i]), w = D.map((v, i) => v - A[i]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...N) || 1, up = p => p.map((v, i) => v + N[i] / l * rise);
  const n = max(1, round(hypot(...u) / pitch)), g = .03 / hypot(...u);
  for (let i = 0; i <= n; i++) { // one ridge of two faces for each seam
    const s = min(1 - g, max(g, i / n)), a = lerp(A, B, s), d = lerp(D, C, s);
    k.poly([lerp(A, B, s - g), up(a), up(d), lerp(D, C, s - g)], sm.map(v => v * .82)); k.poly([up(a), lerp(A, B, s + g), lerp(D, C, s + g), up(d)], sm.map(v => min(1, v * 1.15)));
  }
  for (let j = 1; j <= cross; j++) { const s = j / (cross + 1), a = up(lerp(A, D, s)), b = up(lerp(B, C, s)), a2 = up(lerp(A, D, s + .012)), b2 = up(lerp(B, C, s + .012)); k.poly([a, b, b2, a2], sm.map(v => v * .8)); }
}
/** Gable roof along z from z0 to z1: half width X at the eave, heights at the upper face. */
export function gable(k, { X, z0, z1, eave, ridge, cap = null, ...o }) {
  slope(k, [[X, eave, z1], [X, eave, z0], [0, ridge, z0], [0, ridge, z1]], o); slope(k, [[-X, eave, z0], [-X, eave, z1], [0, ridge, z1], [0, ridge, z0]], o);
  k.beam([0, ridge + .03, z0], [0, ridge + .03, z1], .26, .1, cap ?? o.hex, { ends: 'both', under: false });
}
/** Half hexagonal or hipped end: fan of planes from the ridge end R down to the eave points. */
export function hipEnd(k, eave, R, o = {}) { for (let i = 0; i + 1 < eave.length; i++) slope(k, [eave[i], eave[i + 1], R, R], { pitch: .9, ...o }); }

/** Pyramid or cone of n sides, flared at the foot, with a rim. */
export function spire(k, x, z, y, h, r, { n = 8, hex = '#4c5654', flare = 1.18, rim = null, a0 = .5, bands = 0 } = {}) {
  const at = (i, q, v) => { const a = (i + a0) / n * TAU; return [x + q * sin(a), v, z + q * cos(a)]; };
  for (let i = 0; i < n; i++) {
    const c = k.v(hex, .07), y1 = y + h * .07;
    k.poly([at(i, r * flare, y), at(i + 1, r * flare, y), at(i + 1, r, y1), at(i, r, y1)], c); k.poly([at(i, r, y1), at(i + 1, r, y1), [x, y + h, z]], c.map(v => min(1, v * 1.08)));
    k.poly([at(i + 1, r * flare, y), at(i, r * flare, y), [x, y, z]], k.v(rim ?? hex, .02).map(v => v * .6));
    for (let j = 1; j <= bands; j++) { const t = j / (bands + 1), q = r * (1 - t) + .02, v = y1 + (y + h - y1) * t; k.poly([at(i, q, v), at(i + 1, q, v), at(i + 1, q - .01, v + .05), at(i, q - .01, v + .05)], c.map(w => w * .7)); }
  }
}
/** Latin cross, optionally with widened arm ends, on a small ball. */
export function cross(k, x, z, y, h, hex = '#3a3c3d', { t = h * .06, arm = h * .3, at = .66, ball = 0, clover = false } = {}) {
  k.box(x - t, x + t, y, y + h, z - t, z + t, hex); k.box(x - arm, x + arm, y + h * at - t, y + h * at + t, z - t * .9, z + t * .9, hex, { skip: '' });
  if (clover) for (const [a, b] of [[-arm, h * at], [arm, h * at], [0, h]]) k.box(x + a - t * 1.9, x + a + t * 1.9, y + b - t * 1.9, y + b + t * 1.9, z - t * .8, z + t * .8, hex, { skip: '' });
  if (ball) { k.cyl(x, z, y - ball, y, ball * .5, ball, 8, hex); k.cyl(x, z, y, y + ball, ball, ball * .4, 8, hex, { cap: true }); }
}
/** Small triangular roof vent sitting on a slope that falls towards +x of the frame. foot(x) is the height of the slope at x. */
export function gablet(k, x, w, h, foot, { hex = '#4b5654', face = '#2a2f31', run = 1.4 } = {}) {
  const y = foot(x), top = y + h, back = x - run, F = [x, y - .03, w / 2], G = [x, y - .03, -w / 2], T = [x, top, 0], q = foot(back) > top ? x - run * h / max(.01, foot(back) - y) : back, B = [q, top, 0];
  k.poly([F, G, T], face); const o = .12, F2 = [x + o, y - .1, w / 2 + o], G2 = [x + o, y - .1, -w / 2 - o], T2 = [x + o, top + .05, 0];
  k.poly([F2, T2, B], hex); k.poly([T2, G2, B], hex); k.poly([F2, F, T, T2], k.v(hex, .02).map(v => v * .6)); k.poly([G, G2, T2, T], k.v(hex, .02).map(v => v * .6));
  for (let i = 1; i < 4; i++) { const s = i / 4.2, e = w / 2 * (1 - s) * .8; k.poly([[x + .02, y + h * s - .03, e], [x + .02, y + h * s - .03, -e], [x + .02, y + h * s + .03, -e], [x + .02, y + h * s + .03, e]], '#667472'); }
}
