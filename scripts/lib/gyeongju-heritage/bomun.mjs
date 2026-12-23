// Bomun lakeside plaza: the 15 m egg sculpture put up for the 2025 summit after the founding
// story of King Hyeokgeose, and 21 light posts for the 21 member economies, on a round paved
// plaza by the lake. The reports give the height, the oblong egg form and the 21 posts. The
// rib pattern, 10 m width, post spacing, paving, steps and benches are estimated.
import { addBox, lathe, tube, GLOW } from '../leveled-kit.mjs';
import { block, both, kit, place, rough, shades } from './parts.mjs';

export const R = 20, N = 21, POSTS = 16.6, H = 15;
/** Radius of the egg at t = 0 (foot) to 1 (tip), widest a little below the middle. */
const egg = t => 5.05 * Math.pow(Math.sin(Math.PI * Math.pow(t, .84)), .62);

export function build() {
  const L = kit({ matte: { rough: .7, metal: .08 }, emissive: [1, .84, .56], seed: 8 }), { b, d } = L, S = shades(82);
  const P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r], sides = 42;
  // Rings of granite paving with a darker band under the posts.
  const rings = [[4.4, .1, 0], [7.4, .1, 0xa59f93], [8, .1, 0x7f7c77], [12, .1, 0xb0aa9e], [12.6, .1, 0x7f7c77], [15.6, .1, 0xa59f93], [17.6, .1, 0x88847d], [R, .1, 0xb0aa9e]];
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, e = (i + 1) / sides * Math.PI * 2, [r0] = rings[k - 1], [r1, y, c] = rings[k];
    b.pushQuad(0, P(r0, a, y), P(r0, e, y), P(r1, e, y), P(r1, a, y), S.vary(c, .012), [0, 1, 0]);
  }
  for (let i = 0; i < N * 2; i++) { const a = i / N / 2 * Math.PI * 2, w = .035; for (const [r0, r1] of [[4.4, 7.4], [8, 12], [12.6, 15.6], [17.6, R]]) d.pushQuad(0, P(r0, a - w / r0, .108), P(r1, a - w / r1, .108), P(r1, a + w / r1, .108), P(r0, a + w / r0, .108), 0x8e8a82, [0, 1, 0]); }
  // Three broad steps to the lake on the west side, a plain kerb elsewhere.
  for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, e = (i + 1) / sides * Math.PI * 2, m = (a + e) / 2, out = [Math.cos(m), 0, Math.sin(m)], west = Math.cos(m) < -.45;
    let r = R, y = .1;
    for (let k = 0; k < (west ? 3 : 1); k++) {
      const y1 = west ? y - .16 : -1.6;
      b.pushQuad(0, P(r, a, y1), P(r, e, y1), P(r, e, y), P(r, a, y), 0xaaa498, out);
      if (west) { b.pushQuad(0, P(r, a, y1), P(r, e, y1), P(r + .55, e, y1), P(r + .55, a, y1), 0xbdb7aa, [0, 1, 0]); r += .55; y = y1; if (k === 2) b.pushQuad(0, P(r, a, -1.8), P(r, e, -1.8), P(r, e, y), P(r, a, y), 0xaaa498, out); }
    }
  }
  // Plinth and egg: 21 curved metal ribs round a lit core.
  lathe(b, 0, 0, [[4.4, .1], [4.4, .5], [4.1, .5], [2.2, .72], [2.2, 1.0], [.01, 1.0]], 0x8a8781, { sides: 28, hard: false });
  lathe(d, 0, 0, [[4.42, .36], [4.42, .42]], 0xe8dcc0, { sides: 28 });
  const y = t => 1.0 + (H - 1.0) * t, twist = t => .55 * Math.sin(t * Math.PI - Math.PI / 2);
  for (let i = 0; i < N; i++) {
    const pts = Array.from({ length: 15 }, (_, k) => { const t = .012 + .985 * k / 14, a = i / N * Math.PI * 2 + twist(t); return P(Math.max(.1, egg(t)), a, y(t)); });
    tube(b, pts, t => .13 - .05 * t, i % 3 ? 0xcfcabd : 0xc9ab6c, { sides: 3 });
  }
  for (const t of [.12, .3, .5, .7, .86]) tube(d, Array.from({ length: 28 }, (_, i) => P(egg(t) - .08, i / 28 * Math.PI * 2, y(t))), .045, 0xb8b2a4, { sides: 3, closed: true });
  const core = [.04, .12, .24, .38, .52, .66, .78, .88, .95, .985].map(t => [egg(t) * .72, y(t * .92 + .03)]);
  lathe(b, 0, 0, core, 0xcfc6b0, { sides: 18 });
  // lit slits that follow the ribs, so the egg shines from inside without turning blank
  for (let i = 0; i < N; i++) for (let k = 0; k < 9; k++) {
    const at = (n, s) => { const t = .06 + .88 * n / 9, a = (i + .5) / N * Math.PI * 2 + twist(t) + s * .045; return P(egg(t) * .735 + .06, a, y(t * .92 + .03)); };
    b.pushQuad(GLOW, at(k, -1), at(k, 1), at(k + 1, 1), at(k + 1, -1), 0xe6d2a2);
  }
  tube(b, [[0, y(.9), 0], [0, H, 0]], .12, 0xc9ab6c, { sides: 5 });
  // 21 light posts with a screen on the side facing the sculpture and one facing out.
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * Math.PI * 2, Q = both(L, { x: Math.cos(a) * POSTS, z: Math.sin(a) * POSTS, y: .1, ry: Math.PI / 2 - a });
    block(Q.b, 0, 0, 0, .52, 3.3, .3, 0x3b3f44); block(Q.d, 0, 0, 0, .7, .08, .48, 0x6e6c68); block(Q.d, 0, 3.3, 0, .56, .05, .34, 0x9a9da0);
    for (const s of [-1, 1]) Q.b.pushQuad(GLOW, [-.2, .55, s * .155], [.2, .55, s * .155], [.2, 3.12, s * .155], [-.2, 3.12, s * .155], [0xd9c9a4, 0xb9cdd2, 0xd4b9a6][i % 3], [0, 0, s]);
  }
  // Curved benches and a name stone.
  for (let j = 0; j < 6; j++) {
    const m = (j + .5) / 6 * Math.PI * 2 + .15;
    for (let k = -2; k < 2; k++) {
      const a = m + k * .075, e = a + .075, h = .1, w = .55;
      for (const [r, s] of [[13.4, -1], [13.95, 1]]) b.pushQuad(0, P(r, a, h), P(r, e, h), P(r, e, h + .4), P(r, a, h + .4), 0x9b958a, [Math.cos(a) * s, 0, Math.sin(a) * s]);
      b.pushQuad(0, P(13.35, a, h + .44), P(13.35, e, h + .44), P(13.45 + w, e, h + .44), P(13.45 + w, a, h + .44), 0x9a7452, [0, 1, 0]);
      for (const r of [13.35, 14]) d.pushQuad(0, P(r, a, h + .38), P(r, e, h + .38), P(r, e, h + .44), P(r, a, h + .44), 0x80603f, [Math.cos(a) * (r > 13.5 ? 1 : -1), 0, Math.sin(a) * (r > 13.5 ? 1 : -1)]);
    }
    for (const k of [-2, 2]) b.pushQuad(0, P(13.4, m + k * .075, .1), P(13.95, m + k * .075, .1), P(13.95, m + k * .075, .5), P(13.4, m + k * .075, .5), 0x9b958a);
  }
  const M = both(L, { x: 18.4, z: 2.8, y: .1, ry: Math.PI / 2 });
  rough(place(M.b, {}), S, 0, -.05, 0, 2.3, 1.35, .55, 0x9d968a, .1); block(M.d, 0, -.02, 0, 2.7, .12, .95, 0x807c74);
  return L;
}
