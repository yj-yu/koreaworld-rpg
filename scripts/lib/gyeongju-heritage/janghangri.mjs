// Janghangri temple site on Tohamsan: the five-storey west pagoda (about 10 m), the stacked
// stones of the east pagoda, the main hall foundation (15.8 by 12.7 m, three bays each way)
// 15 m north-east with the Buddha pedestal (octagon 2.4 m wide and 0.6 m high, round lotus
// stone 1.84 m wide and 0.53 m high). Pagoda widths, storey heights, the way the east stones
// are stacked, terrace edge and stairs are estimated.
import { addBox, addTaperedBox, addPolyFrustum, lathe, slab, tube } from '../leveled-kit.mjs';
import { ball, block, both, groundOf, kit, place, rough, shades, skin } from './parts.mjs';
import { form, lotus } from './figures.mjs';

export const HALL = [10.8, -11.2], HY = .85, EAST = [9.2, 1.2];
export const TERRACE = [[-5.5, -4.5], [-5.5, 6], [3, 8.4], [14.5, 7.6], [20.6, 3], [21, -14], [19.6, -19.2], [2.2, -19.2], [1.5, -6]];
export const ground = groundOf({ x0: -8, z0: -24, step: 8, lift: .7, rows: [
  [5.7, 3.7, 1.5, -.9, -3.1], [4.3, 2.5, .5, -1.4, -3.2], [2.5, 1, -.7, -2.1, -3.3], [1.2, 0, -1.4, -2.5, -3.5], [.1, -.8, -1.9, -3, -4.1], [-1.3, -2.1, -3.1, -4.1, -5.3]] });

/** Door guardian in low relief on a wall facing +z, about 1.15 m high. way = side he leans to. */
function guardian(L, way, hex, dark, base) {
  const { b, d } = L, m = p => [p[0] * way, p[1], p[2]];
  if (base) { form(b, [[0, .2, .07], [.1, .24, .1], [.16, .15, .07]], hex, { nu: 8, nv: 2, folds: .06, waves: 4 }); }
  form(b, [[.5, .2, .07], [.62, .15, .08], [.82, .19, .1], [.94, .1, .06]].map(r => [...r, r[0] * .06 * way, .02]), hex, { nu: 8, nv: 3 });
  ball(b, .07 * way, 1.06, .05, .08, .1, .08, hex, 0); ball(d, .06 * way, 1.17, .04, .05, .05, .05, dark, 0);
  const limb = (B, pts, r0, r1) => tube(B, pts.map(m), t => r0 + (r1 - r0) * t, hex, { sides: 4 });
  limb(d, [[-.06, .54, .04], [-.15, .34, .09], [-.12, .14, .06]], .085, .05); limb(d, [[.08, .54, .04], [.2, .36, .08], [.17, .14, .06]], .085, .05);
  limb(d, [[-.12, .88, .04], [-.3, .82, .07], [-.27, 1.03, .1]], .055, .045); limb(d, [[.2, .86, .04], [.32, .72, .08], [.22, .62, .12]], .055, .045);
  ball(d, -.27 * way, 1.07, .1, .06, .06, .06, hex, 0); ball(d, .22 * way, .61, .13, .06, .06, .06, hex, 0);
  // fluttering sash and skirt folds
  tube(d, [[-.2, .8, .05], [-.38, .62, .03], [-.36, .4, .02], [-.42, .26, .02]].map(m), .022, hex, { sides: 3 });
  tube(d, [[.24, .66, .05], [.38, .5, .03], [.34, .32, .02], [.4, .2, .02]].map(m), .022, hex, { sides: 3 });
}

/** Roof stone: five steps underneath, flat eave turned up at the corners. */
function roofStone(L, y, w, e, top, S, h) {
  const { b, d } = L, c = S.stone(), under = h * .38, th = h * .17, y0 = y + under, rise = h - under - th - .1, H = e / 2, n = 6, lift = u => .09 * Math.pow(Math.abs(u), 4);
  addTaperedBox(b, -w / 2 - .02, w / 2 + .02, -w / 2 - .02, w / 2 + .02, -(e / 2 - .28), e / 2 - .28, -(e / 2 - .28), e / 2 - .28, y, y0, S.vary(0x8f897b, .02), false);
  for (let i = 0; i < 5; i++) { const q = w + .1 + (e - w - .55) * (i + 1) / 5; block(d, 0, y + under * i / 5, 0, q, under / 5 + .001, q, S.stone(), { bottom: true }); }
  b.pushQuad(0, [-H, y0, -H], [H, y0, -H], [H, y0, H], [-H, y0, H], S.vary(0x969082, .02), [0, -1, 0]);
  for (let s = 0; s < 4; s++) {
    const R = both(L, { ry: s * Math.PI / 2 });
    for (let i = 0; i < n; i++) {
      const u = -1 + 2 * i / n, v = u + 2 / n, P = (t, k) => { const r = H + (top / 2 - H) * k; return [t * r, y0 + th + lift(t) * (1 - k) ** 2 + rise * (k - .14 * Math.sin(k * Math.PI)), r]; };
      R.b.pushQuad(0, [u * H, y0, H], [v * H, y0, H], P(v, 0), P(u, 0), c, [0, 0, 1]);
      for (const [g, k] of [[0, .5], [.5, 1]]) R.b.pushQuad(0, P(u, g), P(v, g), P(v, k), P(u, k), c);
    }
    for (const x of [-.93, .93]) R.d.pushQuad(0, [x * H - .02, y0 + th * .4, H + .004], [x * H + .02, y0 + th * .4, H + .004], [x * H + .02, y0 + th * .4 + .04, H + .004], [x * H - .02, y0 + th * .4 + .04, H + .004], 0x5e584d, [0, 0, 1]);
  }
  block(b, 0, y0 + th + rise - .01, 0, top - .04, .06, top - .04, S.stone()); block(b, 0, y0 + th + rise + .05, 0, top - .2, .05, top - .2, S.stone());
  return y + h;
}

function body(L, y, w, h, S, fine = L.d) {
  block(L.b, 0, y, 0, w, h, w, S.stone());
  for (let s = 0; s < 4; s++) for (const x of [-1, 1]) block(place(fine, { ry: s * Math.PI / 2 }), x * (w / 2 - w * .07), y, w / 2, w * .14, h, .05, S.stone(), { bottom: true });
}

/** First storey with a double door and two guardians on every side. */
function firstBody(L, y, w, h, S, { lotusBase = true } = {}) {
  body(L, y, w, h, S, L.b);
  const hex = 0xb3ab9b, dark = 0x857e70;
  for (let s = 0; s < 4; s++) {
    const F = both(both(L, { ry: s * Math.PI / 2, y }), { z: w / 2 }), q = (B, x0, x1, y0, y1, z, c) => B.pushQuad(0, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, [0, 0, 1]);
    for (const [x0, x1, y0, y1] of [[-.27, -.21, .16, 1.2], [.21, .27, .16, 1.2], [-.27, .27, 1.14, 1.2], [-.27, .27, .16, .22]]) addBox(F.b, x0, x1, y0, y1, 0, .04, S.stone());
    q(F.d, -.21, .21, .22, 1.14, .012, 0x9c9587);
    for (const k of [-1, 1]) { ball(F.d, k * .1, .72, .03, .06, .065, .04, dark, 0); tube(F.d, [[k * .13, .7, .03], [k * .1, .6, .04], [k * .07, .7, .03]], .014, dark, { sides: 3 }); guardian(both(F, { x: k * .57, y: .12, s: 1.04, sz: .75 }), k, hex, dark, lotusBase); }
  }
}

function westPagoda(L, S) {
  const { b, d } = L;
  const stage = (y, w, h, posts) => { block(b, 0, y, 0, w, h, w, S.stone()); for (let s = 0; s < 4; s++) { const R = both(L, { ry: s * Math.PI / 2 }); for (let i = 0; i <= posts + 1; i++) { const x = -w / 2 + .15 + (w - .3) * i / (posts + 1); block(i % (posts + 1) ? R.d : R.b, x, y, w / 2, .28, h, .05, S.stone(), { bottom: true }); if (i <= posts) { const m = x + (w - .3) / (posts + 1) * .5; R.d.pushQuad(0, [m - .009, y, w / 2 + .006], [m + .009, y, w / 2 + .006], [m + .009, y + h, w / 2 + .006], [m - .009, y + h, w / 2 + .006], 0x6f695e, [0, 0, 1]); } } } };
  block(b, 0, -1.4, 0, 5.3, 1.52, 5.3, S.stone()); stage(.12, 4.7, .78, 2);
  addTaperedBox(b, -2.5, 2.5, -2.5, 2.5, -2.44, 2.44, -2.44, 2.44, .9, 1.06, S.stone()); block(b, 0, 1.06, 0, 3.7, .1, 3.7, S.stone()); block(b, 0, 1.16, 0, 3.56, .07, 3.56, S.stone());
  stage(1.23, 3.3, 1.1, 2);
  block(b, 0, 2.33, 0, 3.44, .06, 3.44, S.stone(), { bottom: true }); addTaperedBox(b, -1.85, 1.85, -1.85, 1.85, -1.8, 1.8, -1.8, 1.8, 2.39, 2.55, S.stone());
  block(b, 0, 2.55, 0, 2.3, .08, 2.3, S.stone()); block(b, 0, 2.63, 0, 2.18, .06, 2.18, S.stone());
  firstBody(L, 2.69, 1.96, 1.5, S);
  let y = roofStone(L, 4.19, 1.96, 3.16, 1.9, S, .98);
  for (const [w, h, e, t, r] of [[1.66, .48, 2.78, 1.62, .86], [1.42, .43, 2.42, 1.38, .8], [1.2, .39, 2.08, 1.16, .73], [.98, .35, 1.74, .8, .66]]) { body(L, y, w, h, S); y = roofStone(L, y + h, w, e, t, S, r); }
  block(b, 0, y - .02, 0, .62, .3, .62, S.stone()); block(b, 0, y + .28, 0, .74, .09, .74, S.stone(), { bottom: true }); addPolyFrustum(d, { y0: y + .37, y1: y + .376, r0: .12, r1: .12, sides: 8, hex: 0x4f4a41 });
  return y + .37;
}

export function build() {
  const L = kit({ matte: { rough: .93, metal: 0 }, seed: 3 }), { b, d } = L, S = shades(58);
  slab(b, TERRACE, 0, 0x7d8256);
  for (let i = 1; i < 6; i++) {
    const p = TERRACE[i], q = TERRACE[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [q[1] - p[1], 0, p[0] - q[0]].map(v => -v);
    skin(b, S, (u, v) => { const x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, y = Math.min(-.6, ground(x, z) - 1); return [x + (x - 8) * .05 * (1 - v), y * (1 - v), z + (z + 5) * .05 * (1 - v)]; }, Math.round(len / 1.5), 4, [0x9f9686, 0x938b7b, 0xa79e8d, 0x8c8475], .22, out, true);
  }
  westPagoda(L, S);
  // Stones of the east pagoda, stacked where they were gathered.
  const E = both(L, { x: EAST[0], z: EAST[1], ry: .03 });
  block(E.b, 0, -.8, 0, 2.7, .95, 2.7, S.stone()); firstBody(E, .15, 1.96, 1.5, S, { lotusBase: false });
  let y = roofStone(E, 1.65, 1.96, 3.12, 1.9, S, .96); y = roofStone(E, y, 1.6, 2.76, 1.6, S, .84); y = roofStone(E, y, 1.4, 2.4, 1.36, S, .78); y = roofStone(E, y, 1.16, 2.06, 1.1, S, .7);
  // Main hall foundation.
  const G = both(L, { x: HALL[0], z: HALL[1], y: HY }), X = 7.9, Z = 6.35;
  addBox(G.b, -X + .05, X - .05, -HY - .2, .5, -Z + .05, Z - .05, 0x83875e);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { const w = 2 * X / 9, x = -X + w * (i + .5); if ((i * 3 + s) % 8 !== 0) rough(place(G.b, { x, z: s * Z, ry: s > 0 ? 0 : Math.PI }), S, 0, -HY - .1, -.15, w * .98, HY + .66, .5, S.stone(), .05); }
    for (let i = 0; i < 7; i++) { const w = 2 * Z / 7, z = -Z + w * (i + .5); if (i !== 2) rough(place(G.b, { x: s * X, z, ry: s * Math.PI / 2 }), S, 0, -HY - .1, -.15, w * .98, HY + .66, .5, S.stone(), .05); }
  }
  for (let i = 0; i < 4; i++) block(G.b, 0, -HY - .2, Z + .2 + i * .32, 2.6, HY + .6 - i * .32, .34, S.stone());
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = -5.7 + c * 3.8, z = -4.35 + r * 2.9; if ((r * 5 + c * 3) % 7 === 6) continue;
    rough(place(G.b, { x, z, ry: S.r() }), S, 0, .3, 0, 1.05, .34, 1, S.stone(), .1); lathe(G.d, x, z, [[.36, .6], [.34, .7], [.01, .7]], 0xb0a898, { sides: 9 });
  }
  // Buddha pedestal: octagon with beasts and guardians in niches, lotus stone with its socket.
  addPolyFrustum(G.b, { y0: .4, y1: .62, r0: 1.35, r1: 1.35, sides: 8, hex: S.stone() });
  addPolyFrustum(G.b, { y0: .62, y1: 1.1, r0: 1.18, r1: 1.18, sides: 8, hex: 0xa39b8b }); addPolyFrustum(G.b, { y0: 1.1, y1: 1.22, r0: 1.28, r1: 1.22, sides: 8, hex: S.stone(), capBot: true });
  for (let i = 0; i < 8; i++) {
    const N = both(G, { ry: i * Math.PI / 4 }), z = 1.18 * Math.cos(Math.PI / 8);
    N.d.pushQuad(0, [-.36, .67, z + .006], [.36, .67, z + .006], [.36, 1.06, z + .006], [-.36, 1.06, z + .006], 0x7f786a, [0, 0, 1]);
    if (i % 2) { ball(N.d, -.05, .84, z + .02, .2, .11, .07, 0xb0a898, 0); ball(N.d, .17, .92, z + .04, .1, .1, .07, 0xb0a898, 0); for (const x of [-.17, .1]) tube(N.d, [[x, .82, z + .03], [x + .04, .69, z + .04]], .035, 0xb0a898, { sides: 3 }); }
    else { ball(N.d, 0, .83, z + .02, .11, .14, .07, 0xb0a898, 0); ball(N.d, 0, 1, z + .03, .055, .06, .05, 0xb0a898, 0); for (const k of [-1, 1]) tube(N.d, [[k * .08, .9, z + .03], [k * .2, .84, z + .04], [k * .16, .98, z + .05]], .03, 0xb0a898, { sides: 3 }); }
  }
  lotus(G, 0, 1.22, 0, .9, .9, .53, 0xaea696, 0x857e70, 8);
  addPolyFrustum(G.d, { y0: 1.738, y1: 1.745, r0: .36, r1: .36, sides: 12, hex: 0x4b463d });
  // Loose carved stones laid out along the terrace.
  for (let i = 0; i < 8; i++) rough(place(b, { x: 13.6 + (i % 4) * 1.5, z: 4.4 - Math.floor(i / 4) * 1.6 - (i % 4) * .35, ry: S.r() * .8 }), S, 0, -.3, 0, .8 + S.r() * .4, .6 + S.r() * .3, .6, S.stone());
  return L;
}
