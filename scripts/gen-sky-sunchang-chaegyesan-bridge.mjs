// Chaegyesan suspension footbridge, Sunchang: 270 m between the two halves of
// the mountain, high over national road 24, with no towers. The aerial picture
// gives both ends and the bearing; photographs show the red steel deck hanging
// in one deep curve, rail posts that lean outwards, and short outriggers under
// the deck that hold a second pair of cables. Width, sag and landings estimated.
// x runs from the south-west end (-) to the north-east landing at the pivot.
import { BOTH, addBox, addQuad, addStrut, finishModel, jitter, shade, startModel, wallFrame, panel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(24, [.55, .5, .4]), id = 'sky-sunchang-chaegyesan-bridge', G = 14.82;   // G: ground at the pivot
const A = -281, E = -12, L = E - A, SAG = 13.5, HW = .8, red = 0x8c3226, dim = 0x69261e, steel = 0x8b9193, con = 0x99958b;
const deck = x => { const t = (x - A) / L; return G - 1.25 + 2.5 * t - 4 * SAG * t * (1 - t); };
const two = (p, q, r, s, c, d = c) => { addQuad(b, p, q, r, s, c); addQuad(b, s, r, q, p, d); };
const P = (x, h, z) => [x, deck(x) + h, z];

// Girders, open grating with a gap along the middle, rails: one piece each 4.5 m.
const N = 60, w = L / N;
for (let i = 0; i < N; i++) {
  const a = A + i * w, c = a + w;
  for (const [z0, z1] of [[-HW, -.32], [-.26, .26], [.32, HW]]) for (let k = 0, m = z0 === -.26 ? 2 : 1; k < m; k++) { const p = a + k * w / m + .05, q = p + w / m - .1; two(P(p, 0, z1), P(q, 0, z1), P(q, 0, z0), P(p, 0, z0), jitter(b, z0 === -.26 ? 0x9fa5a6 : steel, .07), 0x565b5d); }
  for (const s of BOTH) {
    const z = s * (HW + .02), o = s * (HW + .2), face = (y0, y1, d, k, h) => { const q = [P(a, y0, d), P(c, y0, d), P(c, y1, d), P(a, y1, d)]; addQuad(b, ...(k > 0 ? q : q.reverse()), h); };
    face(-.34, .1, o, s, red); face(0, .1, z, -s, dim);
    const t = [P(a, .1, z), P(a, .1, o), P(c, .1, o), P(c, .1, z)], u = [P(a, -.34, z), P(c, -.34, z), P(c, -.34, o), P(a, -.34, o)];
    addQuad(b, ...(s > 0 ? t : t.reverse()), shade(red, 1.12)); addQuad(b, ...(s > 0 ? u : u.reverse()), dim);
    addStrut(b, P(a, 1.3, o + s * .3), P(c, 1.3, o + s * .3), .045, red);
    for (const h of [.38, .72, 1.04]) { const d = o + s * .3 * h / 1.3; two(P(a, h - .016, d), P(c, h - .016, d), P(c, h + .016, d), P(a, h + .016, d), 0xa9adad); }
  }
}
// Leaning posts every 1.5 m.
for (let i = 0; i <= 180; i++) { const x = A + i * L / 180; for (const s of BOTH) { const o = s * (HW + .2); const q = [P(x - .035, -.1, o), P(x + .035, -.1, o), P(x + .035, 1.32, o + s * .3), P(x - .035, 1.32, o + s * .3)]; two(...q, red); const e = [P(x, -.1, o - s * .05), P(x, -.1, o + s * .05), P(x, 1.32, o + s * .33), P(x, 1.32, o + s * .25)]; two(...e, dim); } }
// Outriggers under the deck every 6 m with the lower cables.
const M = 45, drop = i => i === 0 || i === M ? -.75 : -1.25;
for (let i = 0; i <= M; i++) {
  const x = A + i * L / M, y = deck(x);
  if (i && i < M) { addBox(b, x - .09, x + .09, y - .5, y - .3, -HW - .5, HW + .5, dim, 0, { bottom: true });
    for (const s of BOTH) addQuad(b, ...[[x, y - .3, s * (HW + .5)], [x, y - 1.28, s * (HW + .12)], [x, y - 1.28, s * (HW - .12)], [x, y - .3, s * .35]], red), addQuad(b, ...[[x, y - .3, s * .35], [x, y - 1.28, s * (HW - .12)], [x, y - 1.28, s * (HW + .12)], [x, y - .3, s * (HW + .5)]], dim); }
  if (i < M) for (const s of BOTH) { const c = x + L / M; addStrut(b, [x, y + drop(i), s * HW], [c, deck(c) + drop(i + 1), s * HW], .05, 0x5f5552); }
}
// Landings: concrete anchor block in the hillside, steel floor, rails.
const rail = (p, q) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) { const v = p.map((k, j) => k + (q[j] - k) * i / n); addBox(b, v[0] - .04, v[0] + .04, v[1], v[1] + 1.25, v[2] - .04, v[2] + .04, red); } for (const h of [.42, .84, 1.25]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], h > 1 ? .05 : .025, h > 1 ? red : 0xa9adad); };
const floor = (x0, x1, z0, z1, y) => { const n = Math.round((x1 - x0) / .45); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / n; addBox(b, x, x + (x1 - x0) / n - .03, y - .07, y, z0, z1, jitter(b, 0x866a51, .1)); } addBox(b, x0, x1, y - .4, y - .08, z0, z1, dim, 0, { bottom: true, top: false }); };
{ // north-east, at the pivot: floor on posts over the falling ground, five steps on to the path
  const y = G + 1.25, zb = 4.6; floor(E, 3, -1.3, zb, y);
  addBox(b, E - 1.6, E + 3, G - 6, y - .55, -1.9, 1.9, con); for (const s of BOTH) addBox(b, E - 2.6, E - .4, G - 6, y - .62, s * 1.5 - .7, s * 1.5 + .7, shade(con, .92));
  for (const x of [E + .3, -7, -2, 2.7]) addBox(b, x - .12, x + .12, G - 5.5, y - .35, zb - .3, zb - .06, dim);
  rail([E, y, 1.25], [E, y, zb]); rail([E, y, zb], [3, y, zb]); rail([E, y, -1.3], [.5, y, -1.3]); rail([3, y, 1.4], [3, y, zb]);
  for (let i = 0; i < 6; i++) addBox(b, 3 + i * .32, 3.32 + i * .32, G - 1.5, y - (i + 1) * .15, -1.2, 1.3, shade(0xa19a8c, i % 2 ? 1.04 : .95));
  // Name board beside the way in.
  addBox(b, -4.6, -.6, y + 1.55, y + 2.55, zb - .1, zb, 0x5b4030, 0, { bottom: true }); for (const x of [-4.4, -.8]) addBox(b, x - .06, x + .06, y, y + 1.55, zb - .11, zb + .01, 0x5b4030);
  for (const [side, d] of [['front', zb + .012], ['back', -zb + .112]]) signText(b, wallFrame(side, d, side === 'front' ? -2.6 : -2.6), '채계산 출렁다리', 0, y + 1.83, .42, { hex: 0xe5dfcf, w: .13 });
}
{ // south-west: short floor, then steps up the ridge
  const y = G - 1.25; floor(A - 3.2, A, -1.3, 1.3, y);
  addBox(b, A - 2.6, A + 2, G - 12, y - .55, -1.9, 1.9, con); for (const s of BOTH) addBox(b, A - 1, A + 3, G - 13, y - .72, s * 1.5 - .7, s * 1.5 + .7, shade(con, .92));
  for (const s of BOTH) rail([A - 3.2, y, s * 1.3], [A, y, s * 1.3]);
  const n = 34; for (let i = 0; i < n; i++) { const x = A - 3.2 - i * .29; addBox(b, x - .32, x, y + (i + 1) * .172 - .5, y + (i + 1) * .172, -1.2, 1.2, jitter(b, 0x866a51, .1)); }
  const top = [A - 3.2 - n * .29, y + n * .172]; for (const s of BOTH) { addBox(b, A - 3.3, A - 3.1, y - 1, y - .02, s * 1.25 - .07, s * 1.25 + .07, dim); addStrut(b, [A - 3.2, y - .1, s * 1.25], [top[0], top[1] - .1, s * 1.25], .13, dim); addStrut(b, [A - 3.2, y + 1.1, s * 1.25], [top[0], top[1] + 1.1, s * 1.25], .045, red); for (let i = 0; i <= 7; i++) { const x = A - 3.2 + (top[0] - A + 3.2) * i / 7, v = y + n * .172 * i / 7; addBox(b, x - .035, x + .035, v, v + 1.1, s * 1.25 - .035, s * 1.25 + .035, red); } }
}
await finishModel(b, id, { quantum: .01, fine: .3 });
