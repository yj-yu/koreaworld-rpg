// Gameunsaji: two equal three-storey granite pagodas (13.4 m with the 3.5 m iron rod,
// five-step eave corbels, base struts 3 + 2) and the main hall foundation with its
// raised stone floor. Spacing (36.4 m), the 36 degree turn of the
// temple axis and the hall foundation (16 m by 12 m) follow aerial imagery (viewed only).
import { addBox, addTaperedBox, addStrut, tube, lathe, GLOW } from '../leveled-kit.mjs';
import { turnModel } from '../r7-a9/turn.mjs';
import { block, ball, both, kit, shades } from './parts.mjs';

function roofStone(L, y, w, e, top, S, tall) {
  const { b, d } = L, col = S.stone(), rise = tall, th = .2, corb = .115;
  for (let i = 0; i < 5; i++) { const q = w + .1 + (e - w - .75) * (i + 1) / 5; block(b, 0, y + i * corb, 0, q, corb, q, i % 2 ? S.stone() : col, { bottom: true }); }
  const y0 = y + 5 * corb, h = e / 2, n = 6, lift = u => .13 * Math.pow(Math.abs(u), 3);
  b.pushQuad(0, [-h, y0, -h], [h, y0, -h], [h, y0, h], [-h, y0, h], S.vary(0x9d9687, .03), [0, -1, 0]);
  for (let s = 0; s < 4; s++) {
    const R = both(L, { ry: s * Math.PI / 2 }).b, c = S.stone();
    for (let i = 0; i < n; i++) {
      const u = -1 + 2 * i / n, v = -1 + 2 * (i + 1) / n, P = (t, k) => { const r = h + (top / 2 - h) * k; return [t * r, y0 + th + lift(t) * (1 - k) * (1 - k) + rise * (k * .8 + k * k * .2 - .16 * Math.sin(k * Math.PI)), r]; };
      R.pushQuad(0, [u * h, y0, h], [v * h, y0, h], P(v, 0), P(u, 0), c);
      R.pushQuad(0, P(u, 0), P(v, 0), P(v, .45), P(u, .45), c); R.pushQuad(0, P(u, .45), P(v, .45), P(v, 1), P(u, 1), c);
    }
    addStrut(both(L, { ry: s * Math.PI / 2 }).d, [h, y0 + th + .14, h], [top / 2, y0 + th + rise, top / 2], .035, c);
  }
  // joints between the four roof stones
  for (const s of [0, 1, 2, 3]) { const R = both(L, { ry: s * Math.PI / 2 }).d; addBox(R, -.012, .012, y0, y0 + th, h, h + .006, 0x6f695e); }
  const yt = y0 + th + rise;
  block(b, 0, yt, 0, top - .06, .09, top - .06, S.stone()); block(b, 0, yt + .09, 0, top - .28, .08, top - .28, S.stone());
  return yt + .17;
}
/** Square stage with proud corner posts and struts; joints in the detail. */
function stage(L, y, w, h, posts, S, pw, inner = 0) {
  const { b, d } = L;
  block(b, 0, y, 0, w, h, w, S.stone());
  for (let s = 0; s < 4; s++) {
    const R = both(L, { ry: s * Math.PI / 2 });
    for (const x of [-w / 2 + pw / 2, w / 2 - pw / 2]) block(R.b, x, y, w / 2, pw, h, .07, S.stone());
    for (let i = 1; i <= posts; i++) block(R.b, -w / 2 + pw + (w - 2 * pw) * i / (posts + 1), y, w / 2, pw * .85, h, .06, S.stone());
    for (let i = 0; i < inner; i++) addBox(R.d, -w / 2 + w * (i + .5) / inner - .01, -w / 2 + w * (i + .5) / inner + .01, y, y + h, w / 2, w / 2 + .012, 0x756f63);
    for (let i = 0; i < 5; i++) { const x = (S.r() - .5) * (w - 2 * pw - .5), yy = y + S.r() * h * .6; R.d.pushQuad(0, [x, yy, w / 2 + .005], [x + .3, yy + .04, w / 2 + .005], [x + .26, yy + h * .3, w / 2 + .005], [x + .05, yy + h * .26, w / 2 + .005], S.vary(0x969082, .03), [0, 0, 1]); }
  }
}
function pagoda(L, S) {
  const { b, d } = L;
  block(b, 0, -3, 0, 9.4, 3.08, 9.4, S.stone());             // paved edge around the base
  for (let s = 0; s < 4; s++) for (let i = -2; i <= 2; i++) addBox(both(L, { ry: s * Math.PI / 2 }).d, i * 1.85 - .012, i * 1.85 + .012, .08, .09, 3.4, 4.7, 0x7d776a);
  block(b, 0, .08, 0, 6.9, .2, 6.9, S.stone());
  stage(L, .28, 6.35, .66, 3, S, .36, 3);
  addTaperedBox(b, -3.36, 3.36, -3.36, 3.36, -3.3, 3.3, -3.3, 3.3, .94, 1.14, S.stone()); block(b, 0, .93, 0, 6.72, .01, 6.72, 0x9b9485, { bottom: true });
  block(b, 0, 1.14, 0, 4.95, .11, 4.95, S.stone()); block(b, 0, 1.25, 0, 4.78, .08, 4.78, S.stone());
  stage(L, 1.33, 4.45, 1.3, 2, S, .36, 3);
  block(b, 0, 2.63, 0, 4.62, .07, 4.62, S.stone(), { bottom: true });
  addTaperedBox(b, -2.48, 2.48, -2.48, 2.48, -2.42, 2.42, -2.42, 2.42, 2.7, 2.9, S.stone());
  block(b, 0, 2.9, 0, 3.3, .09, 3.3, S.stone()); block(b, 0, 2.99, 0, 3.16, .08, 3.16, S.stone());
  let y = 3.07;
  for (const [w, h, e, t, rise] of [[2.88, 1.86, 4.62, 2.75, .62], [2.4, .66, 4.02, 2.3, .56], [2, .62, 3.4, 1.25, .56]]) { stage(L, y, w, h, 0, S, .34, 1); y = roofStone(L, y + h, w, e, t, S, rise); }
  block(b, 0, y - .02, 0, .86, .34, .86, S.stone()); block(b, 0, y + .32, 0, 1.04, .12, 1.04, S.stone(), { bottom: true });
  tube(b, [[0, y + .3, 0], [0, 12, 0], [0, 13.4, 0]], t => .075 - t * .04, 0x4a433c, { sides: 6 });
  for (const k of [0, 1]) tube(d, [[0, y + .5 + k * .9, 0], [0, y + .62 + k * .9, 0]], .1, 0x3d3731, { sides: 6 });
}

export function build() {
  const L = kit({ matte: { rough: .92, metal: 0 }, emissive: [1, .85, .6], seed: 4 }), { b, d } = L, S = shades(44);
  for (const x of [-18.2, 18.2]) {
    const y = x < 0 ? -.1 : -1.25; // the ground falls to the south east
    pagoda(both(L, { x, y }), S);
    for (const [u, v] of [[-5.6, 5.6], [5.6, 5.6], [-5.6, -5.6], [5.6, -5.6]]) { block(d, x + u, -.7 + y, v, .3, 1.32, .24, 0x4d5052); block(b, x + u, .22, v, .26, .07, .2, 0xe9d9b0); const s = v > 0 ? -1 : 1; b.pushQuad(GLOW, [x + u - .12, .12, v + s * .125], [x + u + .12, .12, v + s * .125], [x + u + .12, .2, v + s * .125], [x + u - .12, .2, v + s * .125], 0xcfc9b8, [0, 0, s]); }
  }
  // Main hall terrace: edge stones, stairs on four sides, raised floor on stub stones.
  const hy = .55, hz = -16.3, X = 8, Z = 6, G = both(L, { x: .8, z: hz, y: hy });
  addBox(G.b, -X + .02, X - .02, -3.5, .62, -Z + .02, Z - .02, 0x858a62);
  for (const [w, y0, y1] of [[0, -.6, -.1], [.06, -3.5, -.6]]) addBox(G.b, -X - w, X + w, y0, y1, -Z - w, Z + w, w ? 0x8f897b : 0x9a9486);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = 2 * X / 9, x = -X + i * w; addBox(G.b, x + .02, x + w - .02, -.1, .84, s * Z - (s > 0 ? .5 : 0), s * Z + (s > 0 ? 0 : .5), S.stone()); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = (2 * Z - 1) / 6, z = -Z + .5 + i * w; addBox(G.b, s * X - (s > 0 ? .5 : 0), s * X + (s > 0 ? 0 : .5), -.1, .84, z + .02, z + w - .02, S.stone()); }
  for (let s = 0; s < 4; s++) { const R = both(G, { ry: s * Math.PI / 2 }), o = s % 2 ? X : Z; for (let i = 0; i < 3; i++) block(R.b, 0, -1.4, o + .2 + i * .34, 2.4, 2 - i * .26, .34, S.stone()); for (const k of [-1, 1]) block(R.b, k * 1.34, -1.4, o + .55, .26, 1.9, 1.1, S.stone()); }
  // Long floor stones in rows on stub stones, close set only at the west end.
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const x = -6.6 + c * 1.55, z = -4.6 + r * 1.15;
    if (c % 2 === 0 && r % 2 === 0) block(G.b, x, .6, z, .42, .3, .4, S.stone());
    if (c < 8 && (c < 3 || r % 2 === 0) && !((r * 5 + c * 3) % 11 === 0)) block(G.b, x + .77, .88, z, 1.52, .2, (c < 3 ? .98 : .42) + S.r() * .12, S.stone(), { bottom: true });
  }
  for (let c = 0; c < 6; c++) for (const z of [-5, 5]) { const x = -6.9 + c * 2.76; block(G.b, x, .5, z, .95, .38, .95, S.stone()); lathe(G.d, x, z, [[.36, .88], [.33, .96], [.01, .96]], 0xb8b0a0, { sides: 12 }); }
  // Lantern base between the pagodas and fallen carved stones.
  block(b, 0, -.9, -5.4, 1.5, 1.25, 1.5, S.stone()); lathe(b, 0, -5.4, [[.62, .35], [.6, .5], [.34, .6], [.01, .61]], S.stone(), { sides: 12 });
  for (let i = 0; i < 7; i++) { const x = -6.5 + i * 2.1, z = -4.6 - (i % 3) * .5; if (Math.abs(x) > 1.5) block(both(L, { x, z, ry: S.r() * 3 }).b, 0, -.6, 0, 1.1 + S.r() * .5, 1.05, .45, S.stone()); }
  return turnModel(L, -.585, .81);
}
