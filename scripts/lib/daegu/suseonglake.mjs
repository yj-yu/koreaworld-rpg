// Suseong Lake, north shore: terraced water deck with a square jetty, and the floating music fountain.
// Deck outline, jetty and fountain frame are measured from aerial views (viewed only). Estimated: deck
// height, rails, lamps, long seats, jets and boats. Origin: neck of the jetty. x east, z south.
import { createLeveled, addBox, addStrut, tube, surface, lathe, ribbon } from '../leveled-kit.mjs';
import { walls, slab, GLOW } from './facade.mjs';
import { polar, TAU, mix } from './shapes.mjs';

const DY = .35, WL = -.35; // deck level and expected water level
/** Outline of the deck, from the west end along the shore and back along the water. */
export const DECK = [[-53, -22.6], [58, -16.2], [51.4, -11], [51, -8.5], [18, -10.5], [8.5, -8], [8.5, -4.5], [12.5, -4.5], [12.5, 11.5], [-12, 11], [-12, -5], [-7.5, -5], [-7.5, -9], [-17, -12], [-49, -14.6]];
const north = x => -22.6 + (x + 53) * 6.4 / 111;
export function suseongLake() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [.86, .93, 1], seed: 7 }), { b, d } = L;
  const C = { wood: 0x837b72, wood2: 0x6b635b, pile: 0x77716a, stone: 0xb0aba0, rail: 0x6b7378, white: 0xd6d5cf, water: 0xd2dee2, seat: 0x94775a };
  const pile = (x, z, y = DY - .3) => addStrut(b, [x, -5, z], [x, y, z], .16, C.pile);
  const rail = (pts, y = DY) => { for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.8)); ribbon(b, [[p[0], y + 1.08, p[1]], [q[0], y + 1.08, q[1]]], .09, C.rail); for (const h of [.35, .6, .84]) ribbon(d, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], .03, C.rail); for (let k = 0; k <= n; k++) { const [x, z] = mix(p, q, k / n); (k % 3 ? d : b).pushQuad(0, [x - .04, y, z - .04], [x + .04, y, z + .04], [x + .04, y + 1.1, z + .04], [x - .04, y + 1.1, z - .04], C.rail); } } };
  // Deck boards, dark fascia, light line toward the water.
  slab(b, DECK, DY, C.wood); slab(b, DECK, DY - .35, C.pile, { down: true }); walls(DECK, (e, i) => e.quad(b, 0, e.len, i ? DY - .35 : -1.5, DY, 0, i ? C.wood2 : C.stone));
  for (const [x0, x1] of [[-50, -18], [-15, 15], [18, 50]]) for (let k = 1; k < 5; k++) d.pushQuad(0, [x0, DY + .012, north(x0) + k * 1.4], [x1, DY + .012, north(x1) + k * 1.4], [x1, DY + .012, north(x1) + k * 1.4 + .05], [x0, DY + .012, north(x0) + k * 1.4 + .05], 0x5c554e, [0, 1, 0]);
  for (let z = -4; z < 11; z += .9) d.pushQuad(0, [-11.8, DY + .012, z], [12.3, DY + .012, z], [12.3, DY + .012, z + .05], [-11.8, DY + .012, z + .05], 0x5c554e, [0, 1, 0]);
  // Paved edge of the shore walk, one step below the deck.
  { const q = [[-54, -25.2], [59, -18.8], [59, -16.2], [-54, -22.6]]; slab(b, q, .06, C.stone); walls(q, e => e.quad(b, 0, e.len, -1.5, .06, 0, C.stone)); }
  for (let x = -46; x <= 48; x += 8) if (Math.abs(x) > 9) pile(x, x < 0 ? -15 - (x + 17) * -.03 : -10.6 + (x > 18 ? (x - 18) * .055 : 0)); for (const x of [-11.4, -4, 4, 11.9]) for (const z of [-4, 3, 10.6]) pile(x, z);
  rail([[-53, -22.4], [-49, -14.8], [-17, -12.2], [-7.7, -9.2], [-7.7, -5.2], [-11.8, -5.2], [-11.8, 10.8], [12.3, 11.3], [12.3, -4.3], [8.3, -4.3], [8.3, -8.2], [18, -10.7], [51, -8.7], [51.2, -11], [57.6, -16]]);
  // Long timber seats between the shore walk and the deck, three openings.
  for (const [x0, x1] of [[-50, -18.5], [-15, 17], [20, 48]]) { const r = [[x0, north(x0) + .5], [x1, north(x1) + .5], [x1, north(x1) + 1.25], [x0, north(x0) + 1.25]]; slab(b, r, DY + .45, C.seat); walls(r, e => { e.quad(b, 0, e.len, DY, DY + .45, 0, C.wood2); e.quad(b, .2, e.len - .2, DY + .05, DY + .1, .02, 0xd5dde0, GLOW); }); }
  // Lamp posts at the corners seen from above, and bollard lights round the jetty.
  for (const [x, z, s] of [[-17, -12.8, -1], [18, -11.2, -1], [-11.4, -4.6, 1], [11.9, -3.8, 1], [-48, -15.4, -1], [50, -9.6, -1]]) { tube(b, [[x, DY, z], [x, DY + 4.4, z], [x, DY + 4.8, z + s * .9]], .06, C.rail, { sides: 5 }); addBox(b, x - .14, x + .14, DY + 4.68, DY + 4.8, z + s * 1.05 - .35, z + s * 1.05 + .35, 0xd5dde0, GLOW); }
  for (const [x, z] of [[-11.3, 10.3], [-3.5, 10.4], [4.3, 10.5], [11.8, 10.7], [-11.3, 2.5], [11.8, 3]]) { addBox(b, x - .09, x + .09, DY, DY + .8, z - .09, z + .09, 0x4a5053); addBox(b, x - .1, x + .1, DY + .62, DY + .74, z - .1, z + .1, 0xd5dde0, GLOW); }
  // Duck boats: hull, body, neck, head, canopy.
  const duck = (x, z, a, tone) => { const ca = Math.cos(a), sa = Math.sin(a), W = (u, y, v) => [x + u * ca - v * sa, WL + y, z + u * sa + v * ca];
    surface(b, (u, v) => { const t = u * TAU, r = Math.sin(.25 + v * 1.32); return W(1.65 * r * Math.cos(-t) - .1, 1.05 - 1.35 * Math.cos(.25 + v * 1.32) , .92 * r * Math.sin(-t)); }, 10, 3, tone); slab(b, Array.from({ length: 12 }, (_, i) => { const p = W(1.6 * Math.cos(i / 12 * TAU) - .1, 0, .9 * Math.sin(i / 12 * TAU)); return [p[0], p[2]]; }), WL + .72, 0x8d949a);
    tube(b, [W(1.35, .7, 0), W(1.75, 1.3, 0), W(1.7, 1.95, 0), W(1.85, 2.3, 0)], k => .3 - k * .06, tone, { sides: 5 }); const h = W(1.95, 2.42, 0); lathe(b, h[0], h[2], [[.02, h[1] - .32], [.24, h[1] - .2], [.34, h[1]], [.24, h[1] + .22], [.02, h[1] + .33]], tone, { sides: 6 }); addStrut(b, W(2.2, 2.38, 0), W(2.62, 2.3, 0), .1, 0xd08a34); for (const v of [-.28, .28]) addStrut(d, W(2.12, 2.52, v), W(2.2, 2.52, v * 1.1), .045, 0x2d2f31);
    for (const [u, v] of [[-1.1, -.7], [-1.1, .7], [.75, -.7], [.75, .7]]) addStrut(d, W(u, .7, v), W(u, 2.05, v), .035, C.rail); const R = [[-1.45, -.95], [1.05, -.95], [1.05, .95], [-1.45, .95]].map(([u, v]) => { const p = W(u, 0, v); return [p[0], p[2]]; }); slab(b, R, WL + 2.14, tone === C.white ? 0xc9b25e : C.white); slab(b, R, WL + 2.05, C.white, { down: true }); walls(R, e => e.quad(b, 0, e.len, WL + 2.05, WL + 2.14, 0, C.white)); };
  duck(-34, 34, .5, C.white); duck(38, 28, 2.6, 0xd9bc55); duck(24, 52, 1.1, C.white);
  // Music fountain, about 96 m long: two octagon floats, a bent double beam between them, three square floats.
  // One column of water: thin at the nozzle, breaking into a blunt head. The foot can be lit.
  const jet = (x, z, h, r, zl = 0, n = 5, bk = 0) => { const R = [[0, .4], [.45, .7], [.9, 1.15]], at = (k, a) => { const [t, w] = R[k]; return [x + Math.cos(a) * r * w, WL + .3 + h * t, z + zl * t * t + Math.sin(a) * r * w]; };
    for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU; for (const k of [0, 1]) b.pushQuad(k ? 0 : bk, at(k, a), at(k, e), at(k + 1, e), at(k + 1, a), C.water); b.pushTri(0, at(2, a), at(2, e), [x, WL + .3 + h, z + zl], 0xdfe6e8); } };
  const F = 0x5d666b, bar = (p, q, w = .5) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2], r = [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; slab(b, r, WL + .3, F); walls(r, e => e.quad(b, 0, e.len, WL - .5, WL + .3, 0, F)); };
  const lamp = (x, z) => addBox(b, x - .16, x + .16, WL + .3, WL + .5, z - .16, z + .16, 0xc7d6de, GLOW);
  const beam = [[-41, 95.4], [-13, 87], [2, 88], [29, 99]], off = (i, s) => { const p = beam[Math.max(0, i - 1)], q = beam[Math.min(3, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [beam[i][0] - (q[1] - p[1]) / l * 1.4 * s, beam[i][1] + (q[0] - p[0]) / l * 1.4 * s]; };
  for (let i = 0; i < 3; i++) { const p = beam[i], q = beam[i + 1]; for (const s of [-1, 1]) bar(off(i, s), off(i + 1, s)); const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5); for (let k = 0; k <= n; k++) { const t = (k + (i ? 0 : 0)) / n; bar(mix(off(i, -1), off(i + 1, -1), t), mix(off(i, 1), off(i + 1, 1), t), .3); if (k < n) { const [x, z] = mix(p, q, (k + .5) / n), m = Math.sin((i + (k + .5) / n) / 3 * Math.PI); jet(x, z, 2.4 + 3 * m, .17, 0, 4, k % 2 ? 0 : GLOW); lamp(x + .7, z); } } }
  for (const [cx, cz] of [[-45.7, 90.4], [34.3, 95]]) { for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, e = (i + 1.5) / 8 * TAU; bar(polar(5, a, cx, cz), polar(5, e, cx, cz)); bar(polar(2, a, cx, cz), polar(2, e, cx, cz), .3); bar(polar(2, a, cx, cz), polar(5, a, cx, cz), .2); const p = polar(3.6, a + .39, cx, cz); if (i % 2) jet(p[0], p[1], 2.2, .12, 0, 3); else lamp(...p); } jet(cx, cz, 4.6, .2, 0, 5, GLOW); }
  for (const [cx, cz, h] of [[-54, 90, 2.8], [-5.7, 92.4, 4], [42.4, 95.4, 2.8]]) { for (const s of [-h, 0, h]) { bar([cx - h, cz + s], [cx + h, cz + s], .35); bar([cx + s, cz - h], [cx + s, cz + h], .35); } for (const s of [-1, 1]) { jet(cx + s * h / 2, cz - h / 2, 2.4, .12, 0, 3); lamp(cx + s * h / 2, cz + h / 2); } }
  L.coll = [];
  L.plat = [{ pts: [[-54, -25.2], [59, -18.8], [59, -16.2], [-54, -22.6]], h: .06 }, { pts: [[-53, -22.6], [58, -16.2], [51, -8.5], [18, -10.5], [-17, -12], [-49, -14.6]], h: DY }, { pts: [[-17, -12.2], [18, -10.7], [8.5, -8], [-7.5, -9]], h: DY }, { pts: [[-7.5, -9.5], [8.5, -8.5], [8.5, -4], [-7.5, -4.5]], h: DY }, { pts: [[-12, -5], [12.5, -4.5], [12.5, 11.5], [-12, 11]], h: DY }];
  L.site = [[-54, -25.2], [59, -18.8], [59, -16.2], [51.4, -8.2], [18, -10], [13, -5], [13, 12], [-12.5, 11.5], [-12.5, -5.5], [-17, -11.6], [-50, -14]];
  return L;
}
