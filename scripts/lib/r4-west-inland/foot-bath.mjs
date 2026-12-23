// Free foot bath in the park of the Bugok hot spring quarter: a long tiled shelter over two stone channels,
// a small changing pavilion, a round hot spring basin and the red clay barefoot path. Front faces south.
import { addBox, addPolyFrustum, addStrut, lathe, ribbon, slab, surface, tube, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { C, giwaRoof, outEdges, place, strip, tone } from './timber.mjs';

const WOOD = 0x8d6e50, STONE = 0xa9a398, WATER = 0x7fa19a, BENCH = 0xa5835c, PAVE = 0xa09988;

/** Stone trough along x with water, inner step and timber seats on both long sides. */
function channel({ b, d }, x0, x1, z, y) {
  const w = .55, k = .34;
  for (const s of [-1, 1]) {
    addBox(b, x0 - k, x1 + k, y, y + .42, z + s * w, z + s * (w + k), STONE); addBox(b, x0 - k, x1 + k, y + .42, y + .48, z + s * (w - .04), z + s * (w + k + .16), BENCH, 0, { bottom: true });
    const n = Math.round((x1 - x0) / 1.5); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; d.pushQuad(0, [x - .02, y + .484, z + s * (w - .04)], [x + .02, y + .484, z + s * (w - .04)], [x + .02, y + .484, z + s * (w + k + .16)], [x - .02, y + .484, z + s * (w + k + .16)], tone(BENCH, .6), [0, 1, 0]); }
    addBox(b, x0, x1, y, y + .16, z + s * (w - .2), z + s * w, tone(STONE, .8));
  }
  for (const [a, c] of [[x0 - k, x0], [x1, x1 + k]]) addBox(b, a, c, y, y + .42, z - w, z + w, STONE);
  b.pushQuad(GLASS, [x0, y + .3, z - w], [x0, y + .3, z + w], [x1, y + .3, z + w], [x1, y + .3, z - w], WATER, [0, 1, 0]);
  // Inlet stone with a bamboo spout.
  addBox(b, x0 - .3, x0 + .05, y + .42, y + .95, z - .22, z + .22, 0x837d72); tube(b, [[x0 - .05, y + .82, z], [x0 + .42, y + .72, z]], .045, 0xa39b62, { sides: 6 }); d.pushQuad(GLASS, [x0 + .4, y + .3, z - .03], [x0 + .42, y + .71, z - .03], [x0 + .42, y + .71, z + .03], [x0 + .4, y + .3, z + .03], 0xbfd2d0);
}

/** Open timber frame with brackets and a tiled roof. */
function shelter(L, xs, zs, y, T, roof, wood = WOOD) {
  const { b, d } = L, X = xs.at(-1), Z = zs.at(-1);
  for (const x of xs) for (const z of zs) {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - .1, y1: y + .3, r0: .3, r1: .24, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .3, y1: T, r0: .15, r1: .14, sides: 8, hex: wood, capTop: false });
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(x + u * .1) < X + .01 && Math.abs(z + v * .1) < Z + .01) addStrut(b, [x, T - .75, z], [x + u * .62, T - .12, z + v * .62], .055, tone(wood, .85));
  }
  outEdges(-X, X, -Z, Z).forEach(e => { e.bar(b, -.25, e.len + .25, T - .16, T + .16, -.1, .1, wood); e.quad(b, 0, e.len, T - .16, T + .16, -.1, wood); e.bar(b, -.3, e.len + .3, T + .34, T + .5, -.09, .09, tone(wood, .9)); e.quad(b, 0, e.len, T + .16, T + .36, 0, tone(wood, 1.15)); });
  for (const x of xs.slice(1, -1)) addBox(b, x - .11, x + .11, T - .14, T + .2, -Z, Z, wood, 0, { bottom: true });
  b.pushQuad(0, [-X, T + .48, -Z], [X, T + .48, -Z], [X, T + .48, Z], [-X, T + .48, Z], tone(wood, 1.05), [0, -1, 0]);
  for (let i = 1; i < 2 * X / .5; i++) d.pushQuad(0, [-X + i * .5 - .02, T + .47, -Z], [-X + i * .5 + .02, T + .47, -Z], [-X + i * .5 + .02, T + .47, Z], [-X + i * .5 - .02, T + .47, Z], tone(wood, .7), [0, -1, 0]);
  return giwaRoof(L, { wx: X, wz: Z, y: T + .34, lift: .35, ridgeLift: .16, nu: 8, gap: .5, ribW: .08, rafters: .5, rafterR: .055, ridgeH: .34, ridgeW: .28, ornament: .22, flat: true, soffit: tone(wood, .95), rafter: tone(wood, .85), gable: 0xc6b89a, tile: 0x4e5256, vo: .3, ...roof });
}

export function footBath(L) {
  const { b, d } = L, y = .18;
  // Paved yard, one thin slab with joints, bent like the real plots so it is not a bare rectangle.
  const yard = [[-13, -6.2], [11, -6.2], [15.4, -2.5], [15.4, 8.2], [10.5, 12.6], [-6, 12.6], [-13, 8]];
  slab(b, yard, y, PAVE); yard.forEach((p, i) => { const q = yard[(i + 1) % yard.length]; b.pushQuad(0, [p[0], -1.6, p[1]], [p[0], y, p[1]], [q[0], y, q[1]], [q[0], -1.6, q[1]], 0x8f897d); strip(b, [[p[0], y - .02, p[1]], [q[0], y - .02, q[1]]], .22, .07, 0x9d978a); });
  for (let x = -12; x < 15; x += 1.5) d.pushQuad(0, [x - .015, y + .008, 4.4], [x + .015, y + .008, 4.4], [x + .015, y + .008, x < -6 ? 8 : x > 10.5 ? 8 : 12.4], [x - .015, y + .008, x < -6 ? 8 : x > 10.5 ? 8 : 12.4], 0x8e8778, [0, 1, 0]);
  for (let z = 5.2; z < 12; z += 1.5) d.pushQuad(0, [z > 8 ? -6 : -12.8, y + .009, z - .015], [z > 8 ? 10.8 : 15.2, y + .009, z - .015], [z > 8 ? 10.8 : 15.2, y + .009, z + .015], [z > 8 ? -6 : -12.8, y + .009, z + .015], 0x8e8778, [0, 1, 0]);
  // Main shelter over two channels.
  place(L, { x: -2, z: -.6 }, L => {
    addBox(L.b, -10, 10, -.8, .42, -4.3, 4.3, 0x9f998c); addBox(L.b, -9.85, 9.85, .42, .46, -4.15, 4.15, 0xb8ad97);
    for (let i = 0; i < 14; i++) addBox(L.d, -9.85 + i * 1.5, -9.82 + i * 1.5, .46, .466, -4.15, 4.15, 0x8c826f);
    addBox(L.b, -2.4, 2.4, -.4, .3, 4.3, 4.75, STONE);
    channel(L, -7.8, 7.8, -1.75, .46); channel(L, -7.8, 7.8, 1.75, .46);
    shelter(L, [-9, -4.5, 0, 4.5, 9], [-3.4, 3.4], .46, 3.45, { X: 10.7, Z: 5.1, h: 2.35, g: .42 });
    // Towel rails and a blank name board; lamps under the beams.
    for (const x of [-6.75, -2.25, 2.25, 6.75]) { addBox(L.b, x - .1, x + .1, 3.05, 3.32, -.1, .1, 0xf1dcae, GLOW, { bottom: true }); addBox(L.d, x - .012, x + .012, 3.32, 3.9, -.012, .012, 0x4b3b2e); }
    addBox(L.b, -1.25, 1.25, 3.35, 3.95, 3.56, 3.63, 0xa58b66, 0, { bottom: true }); addBox(L.b, -1.12, 1.12, 3.44, 3.86, 3.62, 3.66, 0x34322f);
    for (const s of [-1, 1]) { for (const h of [.9, 1.3]) tube(L.d, [[s * 9, .46 + h, -3.2], [s * 9, .46 + h, 3.2]], .025, 0x9aa09f, { sides: 5 }); }
  });
  // Changing pavilion: benches and a shoe shelf.
  place(L, { x: 12.1, z: -.2 }, L => {
    addBox(L.b, -2.4, 2.4, -.4, .4, -2.4, 2.4, 0x9f998c); shelter(L, [-1.8, 1.8], [-1.8, 1.8], .4, 3, { X: 3, Z: 3, h: 1.75, kind: 'hip', ornament: .3, nu: 6, lift: .3 });
    for (let k = 0; k < 4; k++) addBox(L.b, -1.55, 1.55, .5 + k * .4, .54 + k * .4, -1.75, -1.35, BENCH, 0, { bottom: true }); for (const x of [-1.55, -.5, .5, 1.55]) addBox(L.b, x - .025, x + .025, .4, 1.9, -1.75, -1.35, tone(BENCH, .8)); addBox(L.b, -1.6, 1.6, .42, 1.95, -1.79, -1.75, tone(BENCH, .7));
    for (const s of [-1, 1]) { addBox(L.b, s * 1.5 - .22, s * 1.5 + .22, .78, .84, -1, 1.5, BENCH, 0, { bottom: true }); for (const z of [-.8, 1.3]) addBox(L.b, s * 1.5 - .18, s * 1.5 + .18, .4, .78, z - .05, z + .05, tone(BENCH, .75)); }
    addBox(L.b, -.1, .1, 2.62, 2.86, -.1, .1, 0xf1dcae, GLOW, { bottom: true });
  });
  // Round basin where the hot spring wells up over a low stack of stones.
  const cx = 5.6, cz = 8.3;
  lathe(b, cx, cz, [[2.3, y - .1], [2.3, y + .52], [1.95, y + .52], [1.95, y + .2]], STONE, { sides: 20 }); addPolyFrustum(b, { cx, cz, y0: y + .3, y1: y + .36, r0: 1.96, r1: 1.95, sides: 20, hex: WATER, bucket: GLASS });
  const rng = mulberry32(9); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? .62 : .22, h = i < 6 ? .55 + rng() * .3 : 1.05 + rng() * .3; addPolyFrustum(b, { cx: cx + Math.cos(a) * r, cz: cz + Math.sin(a) * r, y0: y + .1, y1: y + h, r0: .42, r1: .26 + rng() * .08, sides: 6, angleOff: rng() * 3, hex: tone(0x8e877a, .85 + rng() * .3) }); }
  addPolyFrustum(b, { cx, cz, y0: y + 1, y1: y + 1.5, r0: .1, r1: .16, sides: 8, hex: 0xb9d0cd, bucket: GLASS }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, p = t => [cx + Math.cos(a) * (.12 + t * .75), y + 1.45 + .35 * Math.sin(t * 2.2) - t * t * 1.15, cz + Math.sin(a) * (.12 + t * .75)]; ribbon(d, [p(0), p(.35), p(.7), p(1)], .05, 0xc6d8d6); }
  // Red clay barefoot path, a low band curving past the yard.
  const path = u => [-15.6 + u * 32, .1, 15.2 + Math.sin(u * 5.2) * 1.1];
  surface(b, (u, v) => { const p = path(u); return [p[0], p[1], p[2] + (v - .5) * 1.7]; }, 14, 1, 0x8f6248);
  for (const s of [-1, 1]) strip(b, Array.from({ length: 15 }, (_, i) => { const p = path(i / 14); return [p[0], -.7, p[2] + s * .92]; }), .16, .92, 0x8a7a63);
  // Garden lamps, benches and low shrubs.
  for (const [x, z] of [[-11.4, 7], [-4.6, 11.6], [9.6, 11.4], [14.4, 5.4]]) { addBox(b, x - .06, x + .06, y, 3.1, z - .06, z + .06, 0x4c4c49); addBox(b, x - .2, x + .2, 3.42, 3.5, z - .2, z + .2, 0x4c4c49, 0, { bottom: true }); addBox(b, x - .13, x + .13, 3.1, 3.42, z - .13, z + .13, 0xf1dcae, GLOW); }
  for (const [x, z] of [[-9, 7.2], [.4, 10.8], [12.8, 7.4]]) { for (let k = 0; k < 3; k++) addBox(b, x - .9, x + .9, y + .42, y + .47, z - .24 + k * .17, z - .1 + k * .17, BENCH, 0, { bottom: true }); for (const s of [-.7, .7]) addBox(b, x + s - .05, x + s + .05, y, y + .42, z - .2, z + .2, 0x595954); }
  for (let i = 0; i < 13; i++) { const x = -12.4 + i * 1.9 + rng() * .4; addPolyFrustum(b, { cx: x, cz: -5.6, y0: y - .1, y1: y + .45, r0: .62, r1: .74, sides: 7, hex: 0x626b48, capTop: false }); addPolyFrustum(b, { cx: x, cz: -5.6, y0: y + .45, y1: y + .85, r0: .74, r1: .3, sides: 7, hex: 0x6d7650 }); }
}
