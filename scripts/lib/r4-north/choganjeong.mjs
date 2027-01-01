// Choganjeong pavilion, Yongmun, Yecheon. Published (dh.aks.ac.kr heritage wiki, encykorea.aks.ac.kr
// E0056934): rebuilt 1739; three bays by two under a double-eaved hipped and gabled roof, on a stacked
// stone base over bedrock at a bend of the stream; two heated rooms at the front left, open floor
// round them, rails on all four sides. The pavilion's turn is that of its OpenStreetMap outline
// (ODbL); its place and the L of two houses beside it follow an aerial view. Estimated: which long side is the front, all heights and bay widths,
// rock and base shapes, the four-post gate, walls and pines. The stream itself is left to the map.
// Local frame: x north-north-east, z east-south-east (the gate side); y = 0 at 170 m.
import { createLeveled, addBox, addPolyFrustum, addKoreanPine, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, balustrade, steps, tone, masonry, outEdges, body, rock, noise, bay } from './hanok.mjs';
import { place, tileWall, wing, room, board, line } from './parts.mjs';

export const RY = 1.196;
export const HOUSE = { bar: { x: 5.2, z: 10.6, ry: -.315 }, wing: { x: 8.7, z: 18.7, ry: -.315 - Math.PI / 2 } };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 6 }), { b, d } = L, W = tone(C.wood, .92), n = noise(8);
  place(L, { ry: RY }, () => {
    // Bedrock under the stream side, with loose blocks at its foot.
    const lump = (x, z, rx, rz, h, s, o = {}) => rock(b, (a, t) => { const c = Math.cos(a), q = Math.sin(a), k = (1 - .3 * t ** 2.2) * (1 + .16 * n(c * 1.6 + s, t * 1.7, q * 1.6)), f = v => Math.sign(v) * Math.abs(v) ** .7; return [x + f(c) * rx * k, -1.6 + (h + 1.6) * Math.sin(t * Math.PI / 2) * (1 + .06 * n(c * 3 + s, q * 3)), z + f(q) * rz * k]; }, { nu: 14, nv: 4, hex: 0x948c7e, vary: .12, stain: .1, seed: s, ...o });
    lump(.5, -.9, 6.6, 4.5, 1.35, 3, { nu: 22, nv: 5 });
    for (const [x, z, a, c, h, s] of [[5.9, -3.6, 1.9, 1.6, 1.1, 4], [-3.6, -5.6, 2.3, 1.4, .9, 5], [2, -5.9, 1.7, 1.2, .65, 6], [7.2, .4, 1.3, 1.8, .8, 7], [-6.5, -3, 1.4, 1.9, .7, 9]]) lump(x, z, a, c, h, s, { nu: 9, nv: 3, hex: s % 2 ? 0x8d8577 : 0x9c9484 });
    // Stacked stone base.
    const X = 4.15, Z = 2.95; outEdges(-X, X, -Z, Z).forEach((e, i) => { masonry(b, e, { y0: .5, y1: 2.45, course: .39, len: i === 0 ? 1 : .85, seed: 21 + i, hex: 0x9d9586, gap: .03, vary: .16 }); e.bar(b, -.05, e.len + .05, 2.45, 2.6, -.4, .06, 0xada597); });
    b.pushQuad(0, [-X, 2.58, -Z], [-X, 2.58, Z], [X, 2.58, Z], [X, 2.58, -Z], 0xaca28d, [0, 1, 0]);
    // Pavilion: posts on low stones, floor boards out to the rail, rooms at the front left.
    const y = 3.2, x0 = 3.15, z0 = 2, t = y + 2.45, fx = 3.85, fz = 2.7;
    for (const x of [-x0, -1.05, 1.05, x0]) for (const z of [-z0, 0, z0]) { addPolyFrustum(b, { cx: x, cz: z, y0: 2.56, y1: 2.76, r0: .3, r1: .24, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: 2.76, y1: y - .16, r0: .16, r1: .16, sides: 6, hex: W, capTop: false }); }
    addBox(b, -fx, fx, y - .18, y, -fz, fz, tone(C.wood, 1.02), 0, { bottom: true }); for (let i = 1; i < 13; i++) d.pushQuad(0, [-fx + i * .6, y + .006, -fz], [-fx + i * .6 + .025, y + .006, -fz], [-fx + i * .6 + .025, y + .006, fz], [-fx + i * .6, y + .006, fz], tone(W, .6), [0, 1, 0]);
    body(L, { xs: line(3, x0 * 2), zs: [-z0, 0, z0], y0: y, y1: t, r: .15, round: 8, wood: W, base: .02, head: .3, footing: W, inner: true, sides: { front: ['door', 'door', 'open'], back: 'open', left: ['open', 'window'], right: 'open' }, opt: { bars: 7, leaves: 2 } });
    for (const [p, q, k, lit] of [[[-x0, 0], [1.05, 0], 2, true], [[1.05, 0], [1.05, z0], 1, false]]) { const e = edge(p, q, k === 2 ? 1 : 1), m = e.p(0, 0, 1), o = k === 2 ? (m[2] < 0 ? 1 : -1) : (m[0] > 1.05 ? 1 : -1), f = edge(p, q, o); for (let i = 0; i < k; i++) bay(L, f, f.len * i / k + .13, f.len * (i + 1) / k - .13, y + .02, t - .3, 'door', { wood: W, lit, leaves: 2, bars: 7 }); f.bar(b, 0, f.len, t - .3, t, -.1, .1, W); }
    // Rail with a curved-out top all round, open at the gate side steps.
    const R = [[1.9, y, fz], [fx, y, fz], [fx, y, -fz], [-fx, y, -fz], [-fx, y, fz], [.35, y, fz]]; balustrade(L, R, { h: .5, gap: 1.05 });
    for (let i = 0; i + 1 < R.length; i++) { const e = edge([R[i][0], R[i][2]], [R[i + 1][0], R[i + 1][2]], 1), s = e.p(1, 0, 1), m = e.p(1, 0, 0), o = (s[0] - m[0]) * m[0] / 9 + (s[2] - m[2]) * m[2] / 5 > 0 ? 1 : -1, k = Math.round(e.len / 1.05); const f = edge([R[i][0], R[i][2]], [R[i + 1][0], R[i + 1][2]], o); f.bar(b, -.1, f.len + .1, y + .68, y + .76, .08, .17, W); for (let j = 0; j <= k; j++) { const u = f.len * j / k; for (const q of [-.03, .03]) d.pushQuad(0, f.p(u + q, y + .45, .05), f.p(u + q, y + .7, .15), f.p(u + q, y + .7, .09), f.p(u + q, y + .45, 0), W); d.pushQuad(0, f.p(u - .03, y + .45, .05), f.p(u + .03, y + .45, .05), f.p(u + .03, y + .7, .15), f.p(u - .03, y + .7, .15), W); } }
    for (let i = 0; i < 2; i++) addBox(b, .5, 1.75, 2.58, 2.78 + i * .2, 2.72, 3.1 - i * .19, 0x9f9788);
    giwaRoof(L, { X: 4.75, Z: 3.6, y: t + .04, h: 2.35, kind: 'paljak', g: .46, wx: x0, wz: z0, nu: 8, gap: .4, ribW: .075, rafters: .42, rafterR: .055, flat: true, lift: .55, ridgeLift: .24, ridgeH: .38, ridgeW: .3, ornament: .34 });
    // Short second row of eave rafters, the mark of the double eave.
    for (const [s, w, q] of [[1, 4.5, 3.42], [-1, 4.5, 3.42]]) for (let i = 0; i <= 20; i++) { const x = -w + i * w / 10, u = Math.abs(x / 4.75) ** 3 * .55; d.pushQuad(0, [x - .045, t - .24 + u, s * q], [x + .045, t - .24 + u, s * q], [x + .045, t - .16 + u, s * (q - .8)], [x - .045, t - .16 + u, s * (q - .8)], 0x6f8a78, [0, -1, 0]); }
    board(L, 1.6, t - .1, z0 + .12, 1.25, .46); board(L, 0, t - .1, -z0 - .18, 1.4, .5);
    // Raised front yard with wall and four-post gate.
    const g = () => 1.9; for (const [e, s] of [[edge([5.3, 2.9], [5.3, 9.2], 1), 1], [edge([-1.5, 9.2], [5.3, 9.2], 1), 2], [edge([-1.5, 2.9], [-1.5, 9.2], 1), 3]]) { const m = e.p(1, 0, 1), c = e.p(1, 0, 0), f = edge([e.p(0, 0)[0], e.p(0, 0)[2]], [e.p(e.len, 0)[0], e.p(e.len, 0)[2]], (m[0] - c[0]) * (c[0] - 1.9) + (m[2] - c[2]) * (c[2] - 6) > 0 ? 1 : -1); masonry(b, f, { y0: -.7, y1: 1.9, course: .52, len: 1.15, seed: 40 + s, hex: 0x9a9283, vary: .14 }); f.quad(b, 0, f.len, -2.2, -.7, 0, 0x8d8678); }
    b.pushQuad(0, [-1.5, 1.9, 2.5], [-1.5, 1.9, 9.2], [5.3, 1.9, 9.2], [5.3, 1.9, 2.5], 0xb0a488, [0, 1, 0]); steps(b, .4, 1.85, 2.98, 3.9, 1.9, 2.58, 3, 0xa49c8d); d.pushQuad(0, [.6, 1.915, 3.9], [.6, 1.915, 8.3], [1.7, 1.915, 8.3], [1.7, 1.915, 3.9], 0xa39b8c, [0, 1, 0]);
    tileWall(L, [[5.08, 3], [5.08, 8.95], [2.6, 8.95]], g, { h: 1.35, len: 4, seed: 2, deep: .3 }); tileWall(L, [[-.3, 8.95], [-1.28, 8.95], [-1.28, 3.2]], g, { h: 1.35, len: 4, seed: 3, deep: .3 });
    place(L, { x: 1.15, y: 1.9, z: 8.8 }, () => { for (const x of [-1.15, 1.15]) for (const z of [-.45, .45]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 2.35, r0: .12, r1: .12, sides: 6, hex: W, capTop: false }); for (const z of [-.45, .45]) addBox(b, -1.3, 1.3, 2.15, 2.4, z - .08, z + .08, W, 0, { bottom: true }); addBox(b, -1.1, 1.1, 0, .14, -.08, .08, W); for (const s of [-1, 1]) { const [p, q] = [[s * 1.08, 0], [s * .8, -1]]; b.pushQuad(0, [p[0], .16, p[1]], [q[0], .16, q[1]], [q[0], 2.1, q[1]], [p[0], 2.1, p[1]], tone(W, .85)); for (const u of [.5, 1.6]) d.pushQuad(0, [p[0] - s * .02, u, p[1]], [q[0] - s * .02, u, q[1]], [q[0] - s * .02, u + .1, q[1]], [p[0] - s * .02, u + .1, p[1]], 0x3c342b); }
      wing(L, 1.75, 1.15, 2.42, .85, { kind: 'matbae', nu: 2, wx: 1.25, wz: .5, gap: .42, ribW: .08, rafters: .5, rafterR: .045, lift: .16 }); });
    steps(b, .35, 1.95, 9.22, 11.3, -.6, 1.9, 7, 0xa39b8c); for (const x of [.2, 2.1]) b.pushQuad(0, [x, -.8, 9.2], [x, -.8, 11.4], [x, .1, 11.4], [x, 1.9, 9.2], 0x938b7d);
    // Pines leaning over the roof from the rock.
    addKoreanPine(b, { x: 8.6, z: -4.2, y: -.6, scale: 1.55, leanX: .4, leanZ: -.7, seed: 5, detail: 'low' }); addKoreanPine(b, { x: 8.6, z: 5.6, y: -.8, scale: 1.75, leanX: .7, leanZ: .4, seed: 11, detail: 'low' });
  });
  // Houses beside the pavilion where the aerial view shows them: a long bar and a wing that
  // meet in an L round a yard on the south-west side. World axes from here on.
  place(L, HOUSE.bar, () => { const y = .15; room(L, { bays: 6, w: 14.4, z: 3.3, y, deep: -2.6, h: 2.3, out: [.5, .7], sides: { front: ['door', 'plank', 'door', 'door', 'door', 'plaster'], back: ['window', 'plaster', 'window', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'window' } }); wing(L, 8.1, 2.6, y + 2.25, 1.7, { kind: 'paljak', nu: 3, g: .42, wx: 7.2, wz: 1.65, gap: .8, rafters: 1.3 }); });
  place(L, HOUSE.wing, () => { const y = -.05; room(L, { bays: 4, w: 9.3, z: 2.8, y, deep: -2.4, h: 2.2, out: [.3, .5], sides: { front: ['door', 'door', 'open', 'none'], back: ['plaster', 'window', 'plank', 'plaster'], left: 'plaster', right: 'plaster' } }); wing(L, 5.3, 2.2, y + 2.15, 1.4, { kind: 'matbae', nu: 2, wx: 4.65, wz: 1.4 }); });
  return L;
}
