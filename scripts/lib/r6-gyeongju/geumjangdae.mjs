// Geumjangdae: the painted riverside pavilion rebuilt in 2012 on the spur over the Hyeongsan river.
// Published: hanok pavilion with dancheong, 154 square metres, finished in summer 2012 above the
// meeting of the streams (kbmaeil.com 201211200051351). Place, bearing, near square roof outline and ridge
// direction follow an aerial view (looked at only). Estimated: 5 by 4 bays, heights, raised floor on stone
// posts, stairs, terrace, colours, lights.
import { createLeveled, addBox, addPolyFrustum, GLOW } from '../leveled-kit.mjs';
import { giwaRoof, outEdges, tone } from './hanok.mjs';
import { P, brackets, posts, rail } from './parts.mjs';

const X = [-7, -4.3, -1.5, 1.5, 4.3, 7], Z = [-5.4, -2.7, 0, 2.7, 5.4], FL = 2.3, HD = 6;
// Built on a plain grid, then fitted to the plan seen from above and turned with the front to the river (south east).
const KX = .9, KZ = 1.185, RY = 54.6 * Math.PI / 180, c0 = Math.cos(RY), s0 = Math.sin(RY), W = ([x, z]) => [x * KX * c0 + z * KZ * s0, -x * KX * s0 + z * KZ * c0];
function fit(L) { for (const k of [L.b, L.d]) for (const q of k.buckets) for (let i = 0; i < q.pos.length; i += 3) { [q.pos[i], q.pos[i + 2]] = W([q.pos[i], q.pos[i + 2]]); let a = q.norm[i] / KX, y = q.norm[i + 1], e = q.norm[i + 2] / KZ; const l = Math.hypot(a, y, e) || 1; a /= l; y /= l; e /= l; q.norm[i] = a * c0 + e * s0; q.norm[i + 1] = y; q.norm[i + 2] = -a * s0 + e * c0; } return L; }
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .74, .42], matte: { rough: .82, metal: .02 } }), { b, d } = L;
  // Terrace of dressed stone, deep on the river side.
  addBox(b, -9.6, 9.6, -7, .12, -8, 8, 0x9f988b, 0, { top: false }); addBox(b, -9.75, 9.75, .12, .32, -8.15, 8.15, 0xb8b2a5);
  for (const e of outEdges(-9.6, 9.6, -8, 8)) for (let r = 0; r < 4; r++) { const y = .1 - r * .6; e.quad(d, 0, e.len, y - .02, y + .02, .012, P.joint); const n = Math.round(e.len / 2.2); for (let i = 0; i < n; i++) { const s = e.len * (i + (r % 2 ? .75 : .25)) / n; e.quad(d, s - .02, s + .02, y - .6, y, .012, P.joint); } }
  // Octagonal stone posts carry the floor.
  for (const x of X) for (const z of Z) { if (Math.abs(x) < 5 && Math.abs(z) < 5 && Math.abs(z) > .1) continue; addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: FL - .4, r0: .3, r1: .25, sides: 6, hex: P.granite, capTop: false }); }
  addBox(b, -7.9, 7.9, FL - .45, FL - .05, -6.3, 6.3, P.red, 0, { bottom: true, top: false }); b.pushQuad(0, [-7.95, FL, -6.35], [-7.95, FL, 6.35], [7.95, FL, 6.35], [7.95, FL, -6.35], 0x9a7c5c, [0, 1, 0]);
  for (const e of outEdges(-7.9, 7.9, -6.3, 6.3)) { e.quad(b, 0, e.len, FL - .16, FL, .05, tone(P.red, .85)); for (let i = 0; i < Math.round(e.len / 1.35); i++) { const s = .5 + i * 1.35; e.quad(d, s - .13, s + .13, FL - .4, FL - .2, .02, P.ochre); } }
  for (let i = -5; i <= 5; i++) d.pushQuad(0, [i * 1.4 - .015, FL + .01, -6.3], [i * 1.4 - .015, FL + .01, 6.3], [i * 1.4 + .015, FL + .01, 6.3], [i * 1.4 + .015, FL + .01, -6.3], 0x705841, [0, 1, 0]);
  // Open hall: round red columns, painted beams, coffered ceiling with warm light.
  posts(L, X.flatMap(x => Z.map(z => [x, z])).filter(([x, z]) => Math.abs(x) > 6 || Math.abs(z) > 5 || Math.abs(x) > 4 && Math.abs(z) > 2 && Math.abs(z) < 3), FL, HD, .23, { sides: 7 });
  for (const e of outEdges(-7, 7, -5.4, 5.4)) { e.bar(b, 0, e.len, HD - .5, HD, -.13, .13, P.teal); e.quad(b, 0, e.len, HD - .5, HD, -.13, P.teal); e.quad(d, 0, e.len, HD - .34, HD - .18, .14, P.ochre); e.quad(d, 0, e.len, HD - .5, HD - .42, .14, P.red); e.quad(b, .4, e.len - .4, HD - .1, HD + .02, -.2, 0xe3bd84, GLOW);
    const n = e.len > 12 ? 5 : 4, cut = n === 5 ? X.map(x => x + 7) : Z.map(z => z + 5.4); for (let i = 0; i < n; i++) for (const [s, q] of [[cut[i] + .22, 1], [cut[i + 1] - .22, -1]]) b.pushTri(0, e.p(s, HD - .5, .03), e.p(s + q * .75, HD - .5, .03), e.p(s, HD - 1.05, .03), P.tealDark); }
  b.pushQuad(0, [-7, HD + .3, -5.4], [-7, HD + .3, 5.4], [7, HD + .3, 5.4], [7, HD + .3, -5.4], 0x5d7a66, [0, -1, 0]); b.pushQuad(GLOW, [-4.1, HD + .27, -2.5], [-4.1, HD + .27, 2.5], [4.1, HD + .27, 2.5], [4.1, HD + .27, -2.5], 0xc99c62, [0, -1, 0]);
  for (const x of [-4.3, -1.5, 1.5, 4.3]) addBox(b, x - .16, x + .16, HD - .3, HD + .25, -5.4, 5.4, P.tealDark, 0, { bottom: true, top: false }); for (const z of [-2.7, 2.7]) addBox(b, -7, 7, HD - .2, HD + .28, z - .15, z + .15, P.tealDark, 0, { bottom: true, top: false });
  brackets(L, -7, 7, -5.4, 5.4, HD, HD + .95, { gap: 2.75, out: 1 });
  giwaRoof(L, { X: 10.4, Z: 8.3, y: HD + 1, h: 4, g: .46, lift: .7, wx: 7, wz: 5.4, nu: 8, gap: .95, flat: true, soffit: P.teal, rafter: P.redDark, rafters: 1, gable: P.red, ornament: .6, ridgeH: .55 });
  // Leaning-rail gallery, open where the stairs arrive on the hill side (north).
  const q = (p, r) => rail(L, p, r, FL, { gap: 1.45, h: .95 }); q([-7.75, 6.15], [7.75, 6.15]); q([7.75, 6.15], [7.75, -6.15]); q([-7.75, -6.15], [-7.75, 6.15]); q([7.75, -6.15], [1.7, -6.15]); q([-1.7, -6.15], [-7.75, -6.15]);
  const n = 11, y = i => FL - .18 * i; for (let i = 0; i < n; i++) { const z = -6.35 - i * .3; b.pushQuad(0, [-1.6, y(i), z], [1.6, y(i), z], [1.6, y(i), z - .3], [-1.6, y(i), z - .3], 0xb7b1a4, [0, 1, 0]); b.pushQuad(0, [-1.6, y(i + 1), z - .3], [1.6, y(i + 1), z - .3], [1.6, y(i), z - .3], [-1.6, y(i), z - .3], 0x979084, [0, 0, -1]); }
  for (const s of [-1, 1]) { const x = s * 1.75; for (const o of [-.15, .15]) b.pushQuad(0, [x + o, -.4, -6.35], [x + o, -.4, -9.7], [x + o, .5, -9.7], [x + o, FL + .1, -6.35], P.granite, [o, 0, 0]); b.pushQuad(0, [x - .15, FL + .1, -6.35], [x + .15, FL + .1, -6.35], [x + .15, .5, -9.7], [x - .15, .5, -9.7], 0xbab4a8, [0, 1, -.5]); b.pushQuad(0, [x - .15, -.4, -9.7], [x + .15, -.4, -9.7], [x + .15, .5, -9.7], [x - .15, .5, -9.7], P.granite, [0, 0, -1]); }
  // Blank name board toward the river, floodlights on the terrace.
  b.pushQuad(0, [-1.35, HD - .1, 6.05], [1.35, HD - .1, 6.05], [1.35, HD + .95, 6.45], [-1.35, HD + .95, 6.45], 0x2f3431, [0, -.3, 1]); d.pushQuad(0, [-1.5, HD - .22, 6.0], [1.5, HD - .22, 6.0], [1.5, HD + 1.02, 6.42], [-1.5, HD + 1.02, 6.42], P.ochre, [0, -.3, 1]);
  for (const [x, z] of [[-9, -7.4], [9, -7.4], [-9, 7.4], [9, 7.4], [0, 7.5]]) { addBox(b, x - .16, x + .16, .3, .56, z - .12, z + .12, 0x4b4d4b); b.pushQuad(GLOW, [x - .13, .575, z - .1], [x - .13, .575, z + .1], [x + .13, .575, z + .1], [x + .13, .575, z - .1], 0xf0d9a8, [0, 1, 0]); }
  return fit(L);
}
const bp = (x0, x1, z0, z1, h, low) => ({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(W), h, ...(low != null ? { low } : {}) });
export const coll = [bp(-9.75, 9.75, -8.15, 8.15, .32), bp(-7.95, 7.95, -6.35, 6.35, FL, FL - .45), bp(-7.85, 7.85, 6.05, 6.25, 3.25, FL), bp(7.65, 7.85, -6.25, 6.25, 3.25, FL), bp(-7.85, -7.65, -6.25, 6.25, 3.25, FL), bp(1.7, 7.75, -6.25, -6.05, 3.25, FL), bp(-7.75, -1.7, -6.25, -6.05, 3.25, FL),
  ...X.flatMap(x => Z.filter(z => Math.abs(x) > 6 || Math.abs(z) > 5).map(z => bp(x - .25, x + .25, z - .25, z + .25, HD, FL))), bp(-7, 7, -5.4, 5.4, 11.5, HD + .3)];
export const plat = [{ pts: bp(-7.95, 7.95, -6.35, 6.35).pts, h: FL }, { pts: bp(-9.75, 9.75, -8.15, 8.15).pts, h: .32 }, { pts: bp(-1.6, 1.6, -9.65, -6.35).pts, slope: [FL + .6 * 6.35, .6 / KZ * c0, 0, .6 / KZ * s0] }];
