// Presidential residence of the provisional capital (1926, built as the provincial governor's house).
// Published: two storeys, brick outside, an L-shaped plan whose entrance and reception part projects on the
// right, hip and gable roofs mixed with Japanese tiles. Plan and angle from the OSM footprint (ODbL).
// Estimated: heights, window layout, which part is two storeys high, porch and the terrace under the house.
import { createLeveled, addBox, ribbon, slab } from '../leveled-kit.mjs';
import { faces, rows, tileRoof, doors, rect, turn, stack, tone, fin, rail, GLOW } from './kit.mjs';

export const RY = -.024;
const BR = 0x98695a, BR2 = 0x875a4d, ST = 0xb9b4a6, WH = 0xd9d6cb, TI = 0x51565c, WD = 0x6f5642;
export function build() {
  const L = createLeveled({ flat: true, seed: 61, emissive: [1, .8, .5], matte: { rough: .82, metal: 0 } }), { b, d } = L;
  const T = 7.3, S = 3.85, G = .75;
  const base = e => { e.quad(b, 0, e.len, -3, G - .12, .07, 0x9b978c); fin(b, e, 0, e.len, G - .12, G, 0, .1, ST); };
  // Brick wall with courses, corner stones and window heads.
  const brick = (e, top, o) => {
    base(e); rows(L, e, 0, e.len, o.ys, { wall: BR, frame: WH, glass: 0x4f5e63, depth: .14, glow: 0x948c74, ...o });
    const n = o.cols, end = o.end ?? (o.pier / 2), w = (e.len - 2 * end + o.pier) / n;
    for (let r = 0; r + 1 < o.ys.length; r++) for (let c = 0; c < n; c++) { if (o.skip?.(c, r)) continue; const l = end + c * w, k = l + w - o.pier, a = o.ys[r] + o.sill, t = o.ys[r + 1] - o.head; fin(b, e, l - .12, k + .12, a - .14, a, 0, .09, ST); fin(b, e, l - .15, k + .15, t, t + .26, 0, .05, ST); }
    for (let y = G + .3; y < top - .2; y += .3) e.quad(d, 0, e.len, y, y + .035, .006, tone(BR, .84));
  };
  const band = e => fin(b, e, 0, e.len, S - .1, S + .1, 0, .08, ST);
  const lit = (c, r) => (c + r) % 3 === 0;
  // Two-storey body: west part with the reception wing to the north.
  const A = faces(-12, 5.6, -5, 5), W = faces(-12.7, -3.2, -13.4, -5);
  // South side: glazed timber verandas on both floors between brick ends.
  { const e = A.f; base(e); for (const [p, q] of [[0, 2.2], [15.4, 17.6]]) { e.quad(b, p, q, G, T, 0, BR); for (let y = G + .3; y < T - .2; y += .3) e.quad(d, p, q, y, y + .035, .006, tone(BR, .84)); }
    for (const [y0, y1] of [[G, S - .1], [S + .1, T]]) { e.quad(b, 2.2, 15.4, y0, y0 + .5, -.04, WD); e.quad(b, 2.2, 15.4, y1 - .5, y1, -.04, 0xcac3b2);
      for (let i = 0; i < 12; i++) { const s = 2.2 + i * 1.1, on = (i + (y0 > 2 ? 2 : 0)) % 5 < 2; e.quad(b, s, s + 1.1, y0 + .5, y1 - .5, -.1, on ? 0x948c74 : 0x5d6b6d, on ? GLOW : 1); fin(b, e, s - .05, s + .05, y0 + .5, y1 - .5, -.1, .0, WD); for (const v of [.3, .55, .8]) e.quad(d, s + .05, s + 1.05, y0 + .5 + (y1 - y0 - 1) * v - .02, y0 + .5 + (y1 - y0 - 1) * v + .02, -.08, WD); e.quad(d, s + .53, s + .57, y0 + .5, y1 - .5, -.085, WD); }
      fin(b, e, 15.35, 15.45, y0 + .5, y1 - .5, -.1, 0, WD); }
    band(e);
    // Lean-to tiles over the ground floor veranda, stone step to the garden.
    b.pushQuad(0, e.p(1.9, S + .75, .02), e.p(15.7, S + .75, .02), e.p(15.7, S + .3, 1.3), e.p(1.9, S + .3, 1.3), TI, [0, 1.3, .5]); e.quad(b, 1.9, 15.7, S + .16, S + .3, 1.3, tone(TI, .8)); b.pushQuad(0, e.p(1.9, S + .16, 0), e.p(15.7, S + .16, 0), e.p(15.7, S + .16, 1.3), e.p(1.9, S + .16, 1.3), 0x8a7a66, [0, -1, 0]);
    for (let s = 2.3; s < 15.6; s += .9) d.pushQuad(0, e.p(s - .07, S + .79, .02), e.p(s + .07, S + .79, .02), e.p(s + .07, S + .34, 1.31), e.p(s - .07, S + .34, 1.31), tone(TI, 1.18), [0, 1.3, .5]);
    for (const s of [1.95, 6.5, 11.1, 15.65]) ribbon(b, [e.p(s, S + .1, 1.0), e.p(s, S - .5, .04)], .1, WD); addBox(b, -6, -1, -.6, .36, 5, 6.1, 0xa6a297); addBox(b, -5.4, -1.6, -.6, .16, 6.1, 6.7, 0xa6a297); }
  const o2 = { ys: [G, S, T], pier: 1.5, sill: .85, head: .55, mull: 1, transom: .66, lit };
  brick(A.l, T, { ...o2, cols: 3, pier: 1.9 }); band(A.l);
  A.r.quad(b, 0, 10, 4, T, 0, BR); rows(L, A.r, 1.2, 8.8, [S + 1.05, T], { cols: 2, wall: BR, frame: WH, glass: 0x4f5e63, pier: 2.6, sill: .3, head: .6, lit }); A.r.quad(b, 0, 1.2, 4, T, .002, BR);
  { const e = A.k; e.quad(b, 0, 8.8, 4, T, 0, BR); rows(L, e, 0, 8.8, [S + 1.05, T], { cols: 3, wall: BR, frame: WH, glass: 0x4f5e63, pier: 1.7, sill: .2, head: .6, lit }); }
  for (const k of ['l', 'k', 'r']) { brick(W[k], T, { ...o2, cols: k === 'k' ? 3 : 2, pier: k === 'k' ? 1.7 : 2.2, skip: k === 'r' ? (c, r) => r === 0 && c === 1 : null }); band(W[k]); }
  // Quoins of the wing's street corners.
  for (const e of [W.k, W.l, A.l]) for (let i = 0, y = G + .1; y < T - .5; y += .62, i++) for (const s of [0, e.len - (i % 2 ? .62 : .4)]) e.quad(b, s, s + (i % 2 ? .62 : .4), y, y + .42, .012, ST);
  // Single-storey service part to the east and in the notch.
  const E1 = faces(5.6, 12, -5, 5), N1 = faces(-3.2, 5.9, -8.3, -5), lo = { ys: [G, S + .15], pier: 1.5, sill: .85, head: .6, mull: 1, transom: .66 };
  brick(E1.f, S, { ...lo, cols: 2, lit }); brick(E1.r, S, { ...lo, cols: 3 }); brick(E1.k, S, { ...lo, cols: 2, skip: c => c === 1 }); brick(N1.k, S, { ...lo, cols: 4, pier: 1.1, skip: c => c === 3 }); brick(N1.r, S, { ...lo, cols: 1, pier: 1.9 });
  // Roofs: hipped main roof, gabled wing, low hips over the service part.
  tileRoof(L, { x0: -12, x1: 5.6, z0: -5, z1: 5, y: T, rise: 3.2, hex: TI, ov: .85 });
  tileRoof(L, { x0: -12.7, x1: -3.2, z0: -13.4, z1: -.2, y: T, rise: 3.0, axis: 'z', ends: ['gable', 'none'], hex: TI, ov: .75, wall: 0xcfc8b6 });
  tileRoof(L, { x0: 5.6, x1: 12, z0: -5, z1: 5, y: S + .15, rise: 1.95, ends: ['none', 'hip'], hex: TI, ov: .6 });
  { const y = S + .15, r = 1.1; b.pushQuad(0, [-3.2, y - .15, -8.85], [6.45, y - .15, -8.85], [6.45, y + r, -4.95], [-3.2, y + r, -4.95], TI, [0, 3.6, -1.2]); b.pushQuad(0, [-3.2, y - .3, -8.85], [6.45, y - .3, -8.85], [6.45, y - .15, -8.85], [-3.2, y - .15, -8.85], tone(TI, .8), [0, 0, -1]); b.pushQuad(0, [-3.2, y - .28, -8.85], [6.45, y - .28, -8.85], [6.45, y - .2, -8.2], [-3.2, y - .2, -8.2], 0x8a7a66, [0, -1, 0]); b.pushTri(0, [5.9, y - .1, -8.3], [5.9, y + r - .1, -5], [5.9, y - .1, -5], BR, [1, 0, 0]); for (let x = -2.8; x < 6.4; x += .9) d.pushQuad(0, [x - .07, y - .1, -8.85], [x + .07, y - .1, -8.85], [x + .07, y + r + .05, -4.95], [x - .07, y + r + .05, -4.95], tone(TI, 1.18), [0, 3.6, -1.2]); }
  // Round vent and timber in the wing gable, facing north.
  { const e = W.k; for (const s of [2.4, 4.75, 7.1]) e.quad(b, s - .09, s + .09, T, T + (s === 4.75 ? 2.6 : 1.2), .03, WD); e.quad(b, .4, 9.1, T - .02, T + .2, .04, WD); }
  // Entrance porch in the inner corner: brick piers, round arch, tiled gable.
  { const x0 = -3.2, x1 = .9, z0 = -11.9, z1 = -8.3, y = 3.35, P = faces(x0, x1, z0, z1), cx = (x0 + x1) / 2;
    for (const e of [P.k, P.r]) { const c = e.len / 2, r = e.len / 2 - .62, h = 1.75; base({ ...e, quad: (q, s0, s1, ...a) => { e.quad(q, 0, .62, ...a); e.quad(q, e.len - .62, e.len, ...a); }, p: e.p, len: .62 }); for (const s of [0, e.len - .62]) { for (const u of [0, -.5]) e.quad(b, s, s + .62, 0, h, u, BR2); fin(b, e, s - .04, s + .66, h - .16, h, 0, .07, ST); } b.pushQuad(0, e.p(.62, 0, 0), e.p(.62, h, 0), e.p(.62, h, -.5), e.p(.62, 0, -.5), BR2, [e.dx, 0, e.dz]); b.pushQuad(0, e.p(e.len - .62, 0, 0), e.p(e.len - .62, h, 0), e.p(e.len - .62, h, -.5), e.p(e.len - .62, 0, -.5), BR2, [-e.dx, 0, -e.dz]);
      e.quad(b, 0, .62, h, y, 0, BR2); e.quad(b, e.len - .62, e.len, h, y, 0, BR2); for (let i = 0; i < 10; i++) { const [a, g] = [i, i + 1].map(j => { const t = Math.PI * j / 10; return [c - Math.cos(t) * r, h + Math.sin(t) * 1.15]; }); for (const u of [0, -.5]) b.pushQuad(0, e.p(a[0], a[1], u), e.p(a[0], y, u), e.p(g[0], y, u), e.p(g[0], g[1], u), BR2); b.pushQuad(0, e.p(a[0], a[1], 0), e.p(g[0], g[1], 0), e.p(g[0], g[1], -.5), e.p(a[0], a[1], -.5), ST); b.pushQuad(0, e.p(a[0], a[1], .03), e.p(g[0], g[1], .03), e.p(g[0], g[1] + .22, .03), e.p(a[0], a[1] + .22, .03), ST); } }
    tileRoof(L, { x0, x1, z0, z1, y: y + .1, rise: 1.35, axis: 'z', ends: ['gable', 'none'], hex: TI, ov: .45, wall: 0xcfc8b6, courses: 4 }); addBox(b, x0 + .02, x1 - .02, -.5, G - .12, z0 + .02, z1, 0xa6a297);
    for (const [z, h] of [[-12.3, .43], [-12.7, .22]]) addBox(b, x0 + .5, x1 - .5, -.6, h, z, z + .4, 0xa6a297); addBox(b, cx - .16, cx + .16, 2.55, 2.95, -10.3, -9.98, 0xe0cfa0, GLOW, { bottom: true });
    const e = N1.k; e.quad(b, e.len - 3.1, e.len - .9, G, 3.05, .03, WD); doors(L, e, e.len - 2, G - .1, { w: 1.7, h: 2.3, o: .04, glass: 0x5b625c, frame: WD }); }
  // Chimneys, downpipes, stepping stones, low clipped hedge line is left to the map.
  stack(b, 1.8, -1.6, .9, .7, T + 1.6, T + 4.4, BR2); stack(b, -7.95, -3.4, .8, .7, T + 2, T + 4.2, BR2); stack(b, 9.6, -2.2, .7, .6, S + .8, S + 3, BR2);
  for (const [e, s] of [[A.f, .15], [A.f, 17.45], [W.k, .2], [W.k, 9.3], [E1.f, 6.2]]) ribbon(d, [e.p(s, .1, .12), e.p(s, e === E1.f ? S - .2 : T - .3, .12)], .1, 0x6a6f70, { across: [e.dx, 0, e.dz] });
  // Stone terrace that carries the house on the hillside, coping, rail and the stairs up to the entrance.
  const X0 = -13.9, X1 = 13.3, Z0 = -14.9, Z1 = 6.9, Q = faces(X0, X1, Z0, Z1), GR = 0x98948a;
  slab(b, rect(X0, X1, Z0, Z1), 0, 0xa19d92);
  for (const k in Q) { const e = Q[k]; e.quad(b, 0, e.len, -10, -.22, 0, GR); fin(b, e, 0, e.len, -.22, .02, 0, .12, 0xaeaa9f);
    for (let y = -7.2, n = 0; y < -.4; y += .55, n++) { e.quad(b, 0, e.len, y, y + .06, .01, 0x7f7b72); for (let s = n % 2 ? .5 : 1.1; s < e.len; s += 1.2) e.quad(d, s, s + .05, y + .06, y + .55, .01, 0x7f7b72); } }
  rail(b, [[X1 - .15, Z0 + 6], [X1 - .15, Z1 - .15], [X0 + 6, Z1 - .15]], 0, 0x4c5557, 1); rail(b, [[1.2, Z0 + .15], [X1 - .15, Z0 + .15], [X1 - .15, Z0 + 6]], 0, 0x4c5557, 1);
  for (let i = 0; i < 18; i++) { const z = Z0 - i * .3, y = -.17 * (i + 1); b.pushQuad(0, [-3, y, z], [.7, y, z], [.7, y, z - .3], [-3, y, z - .3], 0xaeaa9f, [0, 1, 0]); b.pushQuad(0, [-3, y - .17, z - .3], [.7, y - .17, z - .3], [.7, y, z - .3], [-3, y, z - .3], 0x8d897e, [0, 0, -1]); }
  for (const x of [-3.3, .7]) { const t = 5.4; for (const s of [0, .3]) b.pushQuad(0, [x + s, -5, Z0], [x + s, .25, Z0], [x + s, -2.75, Z0 - t], [x + s, -5, Z0 - t], GR, [s ? 1 : -1, 0, 0]); b.pushQuad(0, [x, .25, Z0], [x + .3, .25, Z0], [x + .3, -2.75, Z0 - t], [x, -2.75, Z0 - t], 0xaeaa9f, [0, 1, -.5]); b.pushQuad(0, [x, -5, Z0 - t], [x + .3, -5, Z0 - t], [x + .3, -2.75, Z0 - t], [x, -2.75, Z0 - t], GR, [0, 0, -1]); }
  return turn(L, RY);
}
