// Pyochungsa temple, 1338 Pyochung-ro, Danjang-myeon, Miryang: the court of the main hall.
// Published (encykorea.aks.ac.kr E0060279): Daegwangjeon of 1929, five bays by two, hip and gable roof, multi
// bracket system stepping out three times, dressed stone base, front stairs with carved cheek stones, ridge
// ornaments. (knnews.co.kr idxno=319215): Gwaneumjeon and Myeongbujeon stand side by side.
// Plan: OpenStreetMap outlines (ODbL), read as eave lines. The map gives no names, so which hall is which
// follows from size and place: main hall (largest) facing south, Palsangjeon on its left, the pair on the east
// side, the open pavilion Uhwaru across the court. Estimated: that reading, all heights, bay widths of the
// side halls, paint colours, stairs and the stone lantern.
// y = 0 at the court; x east, z south; halls turned about 12 degrees with the map.
import { createLeveled, addBox, addPolyFrustum, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, masonry, tone, outEdges, balustrade } from './timber.mjs';
import { board, line } from './parts.mjs';
import { steps as flight } from './modern.mjs';

const RED = 0x7d4132, GREEN = 0x5c7a69, TEAL = 0x4f7378, OCHRE = 0xb08d4e, DOORW = 0x6b7564, PAPER = 0xc6bb9f, PLASTER = 0xcfc3a6;
/** World place of each hall relative to the origin: x, z, turn. */
export const HALLS = {
  main: { x: -2.5, z: -20.25, ry: -.211 }, palsang: { x: -19.3, z: -22.1, ry: -.211 },
  gwaneum: { x: 38, z: -6.3, ry: -.225 - Math.PI / 2 }, myeongbu: { x: 33.7, z: 13.4, ry: -.21 - Math.PI / 2 }, uhwa: { x: -8.5, z: 19.1, ry: Math.PI - .16 },
};

/** Beam bands and bracket clusters between column tops and eaves. */
function brackets({ b, d }, x, z, y0, y1, nx, nz, out = .95, fall = .5, steps3 = false) {
  const band = y0 + .34; outEdges(-x, x, -z, z).forEach((e, i) => {
    const beam = steps3 ? e.bar : (k, s0, s1, u, v, o0, o1, hex) => e.quad(k, s0, s1, u, v, o1, hex); beam(b, -.14, e.len + .14, y0, y0 + .2, 0, .14, GREEN); beam(b, -.22, e.len + .22, y0 + .2, band, 0, .24, RED); e.quad(b, 0, e.len, band, y1 + .1, -.05, tone(PLASTER, .92));
    e.quad(d, 0, e.len, y0 + .05, y0 + .09, .145, OCHRE); e.quad(d, -.2, e.len + .2, y0 + .24, y0 + .28, .245, OCHRE);
    const n = i % 2 ? nz : nx, h = (y1 - band); if (!nx) return;
    for (let k = 0; k <= n; k++) { const s = e.len * k / n, w = .3, T = 1 - (out * fall + .05) / h, P = (u, v, o) => e.p(s + u, band + h * v, o), c = k % 2 ? GREEN : tone(TEAL, .95);
      // Wedge that widens upward, with stepped arms on it close by.
      b.pushQuad(0, P(-.1, 0, .02), P(.1, 0, .02), P(w, T, out), P(-w, T, out), tone(c, .82)); for (const q of [-1, 1]) (i % 2 ? d : b).pushTri(0, P(q * .1, 0, .02), P(q * w, T, out), P(q * .1, 1, .02), tone(c, .7));
      if (!steps3) { e.quad(d, s - w * .8, s + w * .8, band + h * T * .5, band + h * T * .62, out * .62, RED); continue; }
      for (let t = 0; t < 3; t++) { const v0 = (.08 + t * .3) * T, v1 = v0 + .19 * T, o = .12 + out * (t + 1) / 3.2, u = .3 + t * .08; e.quad(d, s - u, s + u, band + h * v0, band + h * v1, o, t % 2 ? RED : tone(c, 1.12)); if (i === 0) e.quad(d, s - .07, s + .07, band + h * (v0 - .06), band + h * v1, o + .06, OCHRE); } }
  });
}
/** Tiled hall on a stone base. Eave size X by Z, bays, wall line, everything in its own frame, front to +z. */
function hall(L, { X, Z, bays, side = 1, w, dz, floor, col = 2.9, br = .8, h = 3.2, deep = -2, kind = 'paljak', front, right = 'plaster', left = 'plaster', name = 1.4, clusters = [bays * 2, 4], nu = 4, lime = false, stairs = 1.8, run = 1.6, ground = 0, ribs = 1, ornament = .5, out = .7, base = 1, main = false }) {
  const { b, d } = L, x = w / 2, z = dz / 2, zs = line(side, dz), xs = Array.isArray(front.w) ? front.w : line(bays, w);
  const T = [-x - 1.15 * base, x + 1.15 * base, -z - base, z + 1.25 * base], lo = ground - .9;
  // Dressed stone base: courses in the standard version only on the main hall.
  outEdges(...T).forEach((e, i) => { const stone = 0xa8a194; e.quad(b, 0, e.len, deep, main && i !== 2 ? lo : floor - .16, 0, tone(stone, .93)); e.quad(b, -.06, e.len + .06, floor - .16, floor, .06, 0xb7b1a5); b.pushQuad(0, e.p(-.06, floor, .06), e.p(-.06, floor, -.4), e.p(e.len + .06, floor, -.4), e.p(e.len + .06, floor, .06), 0xb7b1a5, [0, 1, 0]);
    if (main && i !== 2) masonry(b, e, { y0: lo, y1: floor - .16, course: .62, len: 2, hex: stone, seed: 5 + i });
    else { const n = Math.max(1, Math.round((floor - lo) / .6)); for (let r = 1; r < n; r++) { const v = lo + (floor - .16 - lo) * r / n; e.quad(d, 0, e.len, v - .012, v + .012, .012, C.joint); } for (let r = 0; r < n && i !== 2; r++) for (let q = r % 2 ? 1 : .4; q < e.len - .3; q += 3) e.quad(d, q, q + .024, lo + (floor - .16 - lo) * r / n, lo + (floor - .16 - lo) * (r + 1) / n, .012, C.joint); } });
  b.pushQuad(0, [T[0] + .3, floor - .005, T[2] + .3], [T[0] + .3, floor - .005, T[3] - .3], [T[1] - .3, floor - .005, T[3] - .3], [T[1] - .3, floor - .005, T[2] + .3], 0xaaa28f, [0, 1, 0]);
  body(L, { xs, zs, y0: floor, y1: floor + col, r: .2, wood: RED, round: main ? 6 : 5, base: .08, head: .28, lite: true, sides: { front: front.t, back: 'plaster', left, right }, opt: { wood: DOORW, paper: PAPER, plaster: PLASTER, lit: false, leaves: 2, bars: main ? 5 : 3 } });
  const top = floor + col, ys = top + br; const f = t => .6 * t + .4 * t * t, y = ys + .34 - h * f(Math.min(Z - z, kind === 'matbae' ? Z : X - x) / Z);
  brackets(L, x, z, top, ys, ...clusters, out, (ys - y + .3) / Math.min(Z - z, X - x), main);
  const r = giwaRoof(L, { X, Z, y, h, kind, wx: x, wz: z, nu, gap: (main ? 1.05 : 1.4) / ribs, ribW: main ? .13 : .15, flat: true, rafters: main ? 1 : 1.5, rafterR: .08, soffit: tone(GREEN, .85), rafter: 0x5b6c60, gable: 0xa9977a, lime, ornament, lift: .5, ridgeLift: .28, g: .46, ridgeH: .5 });
  for (const s of Array.isArray(stairs) ? stairs : [0]) { const sw = Array.isArray(stairs) ? 1 : stairs, z0 = z + 1.25 * base, n = Math.max(2, Math.round((floor - ground) / .22)); flight(b, s - sw, s + sw, z0, ground, floor - .02, n, 0xaea89b, run / n); for (const k of [-1, 1]) { const u = s + k * (sw + .16), q = (a, y) => [u + a, y, 0]; for (const a of [-.16, .16]) b.pushQuad(0, [u + a, ground - .5, z0], [u + a, ground - .5, z0 + run + .1], [u + a, ground + .28, z0 + run + .1], [u + a, floor + .1, z0], 0xb9b3a7, [a, 0, 0]); b.pushQuad(0, [u - .16, floor + .1, z0], [u + .16, floor + .1, z0], [u + .16, ground + .28, z0 + run + .1], [u - .16, ground + .28, z0 + run + .1], 0xbdb7ab, [0, 1, .6]); b.pushQuad(0, [u - .16, ground - .5, z0 + run + .1], [u + .16, ground - .5, z0 + run + .1], [u + .16, ground + .28, z0 + run + .1], [u - .16, ground + .28, z0 + run + .1], 0xb0aa9e, [0, 0, 1]); } }
  if (name) board(L, 0, top - .05, z + .42, name, name * .38);
  // Door lamps and one lit pair of leaves.
  const e = outEdges(-x, x, -z, z)[0]; if (front.lit) for (const k of front.lit) { const c = (xs[k] + xs[k + 1]) / 2 + x, q = (xs[k + 1] - xs[k]) / 2 - .3; e.quad(b, c - q, c + q, floor + .95, floor + col - .42, -.035, 0x8d8670, GLOW); }
  return r;
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84, metal: 0 }, emissive: [.9, .66, .36], seed: 21 }), { b, d } = L;
  const D = 'door', P = 'plaster';
  // Main hall: taller middle bay, props under the corners, white mortar on the ridges.
  place(L, HALLS.main, () => {
    hall(L, { main: true, X: 10, Z: 7, bays: 5, side: 2, w: 15.4, dz: 9.2, floor: 2.6, ground: .75, deep: -1.6, col: 3.5, br: 1.15, h: 4.7, nu: 6, lime: true, clusters: [15, 8], out: 1.15, front: { w: [-7.7, -4.75, -1.75, 1.75, 4.75, 7.7], t: [D, D, D, D, D], lit: [2] }, left: [D, P], right: [P, D], stairs: 2, run: 2.3, name: 2.1, ornament: .75 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) { addPolyFrustum(b, { cx: x * 8.6, cz: z * 5.45 + (z > 0 ? .1 : 0), y0: 2.6, y1: 6.75, r0: .11, r1: .09, sides: 5, hex: RED, capTop: false }); addPolyFrustum(d, { cx: x * 8.6, cz: z * 5.45 + (z > 0 ? .1 : 0), y0: 2.55, y1: 2.95, r0: .22, r1: .16, sides: 6, hex: C.granite }); }
    // Wall paintings suggested by framed fields on the back and sides.
    outEdges(-7.7, 7.7, -4.6, 4.6).forEach((e, i) => { if (i === 2) for (let k = 0; k < 5; k++) { const c = [1.47, 4.45, 7.7, 10.95, 13.93][k]; for (const [w, h, hex] of [[1.05, .82, 0x7f8f8a], [.9, .68, 0xb9a880]]) e.quad(d, c - w, c + w, 4.95 - h, 4.95 + h, -.02 + (hex === 0xb9a880 ? .012 : 0), hex); } });
  });
  place(L, HALLS.palsang, () => hall(L, { X: 5.8, Z: 4, bays: 3, w: 8.4, dz: 4.9, floor: 1.55, ground: .3, deep: -1.6, col: 2.8, br: .75, h: 2.9, kind: 'matbae', front: { t: [D, D, D], lit: [1] }, clusters: [6, 3], stairs: 1.1, run: 1.3, name: 1.3 }));
  // Bodhisattva hall and judgement hall side by side, facing west into the court.
  place(L, HALLS.gwaneum, () => hall(L, { X: 7.7, Z: 4.5, bays: 3, w: 10.8, dz: 5.4, floor: 5, ground: 3.1, deep: .6, col: 2.9, br: .8, h: 3.3, front: { t: [D, D, D], lit: [1] }, clusters: [6, 3], stairs: 1.3, run: 2.2 }));
  place(L, HALLS.myeongbu, () => hall(L, { X: 7.25, Z: 4.25, bays: 3, w: 10.2, dz: 5, floor: 2.6, ground: .2, deep: -2.6, col: 2.8, br: .8, h: 3.1, front: { t: [D, D, D], lit: [1] }, clusters: [6, 3], stairs: 1.3, run: 2.4 }));
  // Uhwaru: open floor of bare timber, level with the court, posts down the slope toward the stream.
  place(L, HALLS.uhwa, () => {
    const xs = line(5, 16), zs = [-3.7, 0, 3.7], f = -.55, W = tone(C.wood, 1.02), top = f + 3;
    addBox(b, -8.4, 8.4, f - .32, f, -4.2, 4.2, tone(W, .85), 0, { bottom: true });
    for (const x of xs) for (const z of zs) { const lo = z > 0 ? -2.6 : z < 0 ? -5.2 : -4; addPolyFrustum(b, { cx: x, cz: z, y0: lo, y1: f - .3, r0: .24, r1: .22, sides: 4, hex: 0x8b8578, capTop: false, capBottom: false }); }
    body(L, { xs, zs, y0: f, y1: top, r: .19, wood: W, round: 6, lite: true, base: .05, head: .3, sides: { front: 'open', back: 'open', left: ['plank', 'plank'], right: ['plank', 'plank'] } });
    for (const z of [0]) for (const x of xs.slice(1, -1)) addPolyFrustum(b, { cx: x, cz: z, y0: f, y1: top + .5, r0: .19, r1: .17, sides: 5, hex: W, capTop: false });
    balustrade(L, [[8, f, -3.95], [-8, f, -3.95]], { wood: W, gap: 1.6 }); for (const s of [-1, 1]) balustrade(L, [[s * 8, f, 3.95], [s * 1.7, f, 3.95]], { wood: W, gap: 1.6 });
    outEdges(-8, 8, -3.7, 3.7).forEach((e, i) => { e.bar(b, -.15, e.len + .15, top, top + .24, -.12, .16, W); const n = i % 2 ? 2 : 5; for (let k = 0; k <= n; k++) e.bar(d, e.len * k / n - .1, e.len * k / n + .1, top - .1, top + .2, 0, .5, tone(W, .85)); });
    giwaRoof(L, { X: 10, Z: 5.3, y: top - .06, h: 3.1, wx: 8, wz: 3.7, nu: 4, gap: 1.45, ribW: .16, flat: true, rafters: 1.8, soffit: tone(W, .9), gable: 0xbfb39a, lift: .5, g: .46, ridgeH: .5 });
    board(L, 0, top - .3, 3.85, 1.9, .65); flight(b, -1.5, 1.5, 4.2, -1.3, f - .06, 3, 0xaea89b, .3);
    addPolyFrustum(b, { cx: 0, cz: 1.8, y0: top - .5, y1: top - .2, r0: .16, r1: .2, sides: 6, hex: 0xcdbf98, bucket: GLOW }); d.pushQuad(0, [-.012, top - .2, 1.8], [.012, top - .2, 1.8], [.012, top + .3, 1.8], [-.012, top + .3, 1.8], 0x3b352d, [0, 0, 1]);
  });
  // Stone lantern on the axis, before the stairs.
  place(L, { ...HALLS.main, x: HALLS.main.x - 2.3, z: HALLS.main.z + 10.6, y: .35 }, () => { const G = 0xa9a498, p = (y0, y1, r0, r1, sides, hex = G, o = {}) => addPolyFrustum(b, { cx: 0, cz: 0, y0, y1, r0, r1, sides, hex, ...o }); addBox(b, -.7, .7, -1.2, .12, -.7, .7, tone(G, .9)); p(.12, .34, .55, .42, 6); p(.34, 1.5, .17, .17, 6, G, { capTop: false, capBottom: false }); p(1.5, 1.74, .26, .5, 6); p(1.74, 2.34, .3, .3, 8, G, { capTop: false, capBottom: false }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = (u, y) => [c * .285 - s * u, y, s * .285 + c * u]; b.pushQuad(GLOW, q(-.09, 1.86), q(.09, 1.86), q(.09, 2.2), q(-.09, 2.2), 0x6d6248, [c, 0, s]); } p(2.34, 2.72, .66, .2, 6); p(2.72, 2.95, .12, .04, 5, G, { capBottom: false }); });
  return L;
}
