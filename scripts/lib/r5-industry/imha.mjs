// Hilltop beside Imha dam, Andong, as an aerial view shows it: a tiled hall on a walled stone platform
// with a paved yard on its west side, an open pavilion and a round lookout deck on the lake side. That
// this hall is the water culture hall is not confirmed. Estimated: heights, bays, the pavilion's posts,
// the deck's rail and all colours of the walls. World axes; the hall stands at the origin.
import { createLeveled, addBox, addPolyFrustum, addStrut } from '../leveled-kit.mjs';
import { place, outEdges, masonry, steps } from '../andong/hanok.mjs';
import { room, wing, board } from '../r4-north/parts.mjs';

export const HALL = { ry: -Math.PI / 2 + .03, X: 9.2, Z: 6.9 }, PAV = { x: -53.6, y: 5, z: 36 }, DECK = { x: -76.2, y: 3.7, z: 59.1 };
export function imha() {
  const L = createLeveled({ flat: true, emissive: [.95, .74, .45], seed: 31, matte: { rough: .86, metal: 0 } }), { b, d } = L;
  place(L, HALL, () => {
    const { X, Z } = HALL, y = 1.35;
    outEdges(-X, X, -Z, Z).forEach((e, i) => { masonry(b, e, { y0: -1.3, y1: y - .5, course: .5, len: 1.3, seed: 5 + i, hex: 0x9b9588 }); e.quad(b, 0, e.len, -6, -1.3, 0, 0x8b8579); e.bar(b, 0, e.len, y - .5, y - .3, -.45, .06, 0xb0aa9d); });
    b.pushQuad(0, [-X, y - .32, -Z], [-X, y - .32, Z], [X, y - .32, Z], [X, y - .32, -Z], 0xa8a295, [0, 1, 0]);
    // Low rail wall round the platform, open at the steps.
    for (const [x0, x1, z0, z1] of [[-X, -1.8, Z - .3, Z], [1.8, X, Z - .3, Z], [-X, X, -Z, -Z + .3], [-X, -X + .3, -Z, Z], [X - .3, X, -Z, Z]]) addBox(b, x0, x1, y - .32, y + .4, z0, z1, 0xbab4a7);
    steps(b, -1.7, 1.7, Z, Z + 1.9, -.4, y - .3, 5, 0xa8a295);
    place(L, { y: .2 }, () => { room(L, { bays: 5, w: 14, z: 6.6, zs: [-3.3, 0, 3.3], y, h: 3, deep: .4, r: .19, out: [.7, 1], sides: { front: ['window', 'door', 'door', 'door', 'window'], back: ['window', 'plaster', 'window', 'plaster', 'window'], left: ['plaster', 'window'], right: ['window', 'plaster'] } });
      wing(L, 8.5, 5.3, y + 3, 3.1, { kind: 'matbae', nu: 6, wx: 7.1, wz: 3.35, gap: .52, ribW: .1, rafters: .62, lift: .35, ridgeLift: .2, ornament: .3, ridgeH: .5, ridgeW: .4 }); board(L, 0, y + 2.75, 3.5, 2, .62); });
    // Paved yard in front.
    addBox(b, -8, 8, -5, .06, Z + 1.9, Z + 13.5, 0x958e84); for (let i = 1; i < 8; i++) { d.pushQuad(0, [-8 + i * 2, .07, Z + 2], [-8 + i * 2, .07, Z + 13.4], [-7.97 + i * 2, .07, Z + 13.4], [-7.97 + i * 2, .07, Z + 2], 0x7d776d, [0, 1, 0]); }
  });
  // Open six-sided pavilion with a pointed roof.
  place(L, PAV, () => {
    const P = (r, i) => [r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)];
    addPolyFrustum(b, { cx: 0, cz: 0, y0: -3, y1: .35, r0: 3.7, r1: 3.6, sides: 6, hex: 0xa39d91 }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 3.2, y1: 3.5, r0: 4.5, r1: 4.6, sides: 6, hex: 0x6d5744, capBot: true }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 3.5, y1: 4.5, r0: 4.7, r1: 2.1, sides: 6, hex: 0x8e9496, capTop: false }); addPolyFrustum(b, { cx: 0, cz: 0, y0: 4.5, y1: 6, r0: 2.1, r1: .12, sides: 6, hex: 0x9aa0a1 });
    for (let i = 0; i < 6; i++) { const [x, z] = P(3.1, i), [u, v] = P(3.1, i + 1); addPolyFrustum(b, { cx: x, cz: z, y0: .3, y1: 3.25, r0: .17, r1: .15, sides: 6, hex: 0x7a5d47, capTop: false }); addStrut(b, [x, 3, z], [u, 3, v], .1, 0x7a5d47); if (i) for (const y of [.75, 1.15]) addStrut(y > 1 ? b : d, [x, y, z], [u, y, v], .05, 0x7a5d47); const [p, q] = P(4.7, i), [s, t] = P(2.1, i); addStrut(d, [p, 3.6, q], [s, 4.58, t], .09, 0x74797b); }
  });
  // Round lookout deck with a low wall, open toward the plaza.
  place(L, DECK, () => {
    addPolyFrustum(b, { cx: 0, cz: 0, y0: -5, y1: .3, r0: 4.9, r1: 4.8, sides: 16, hex: 0xb1aca0 }); addPolyFrustum(d, { cx: 0, cz: 0, y0: .3, y1: .33, r0: 3.4, r1: 3.4, sides: 16, hex: 0x8b9490 });
    for (let i = 0; i < 16; i++) { if (i > 10 && i < 14) continue; const at = (k, r) => [r * Math.cos(k * Math.PI / 8), r * Math.sin(k * Math.PI / 8)], [p, q, u, v] = [at(i, 4.8), at(i + 1, 4.8), at(i, 4.45), at(i + 1, 4.45)], n = [p[0] + q[0], 0, p[1] + q[1]];
      b.pushQuad(0, [p[0], .3, p[1]], [q[0], .3, q[1]], [q[0], 1.35, q[1]], [p[0], 1.35, p[1]], 0xc9c5ba, n); b.pushQuad(0, [u[0], .3, u[1]], [v[0], .3, v[1]], [v[0], 1.35, v[1]], [u[0], 1.35, u[1]], 0xb8b4a9, n.map(k => -k)); b.pushQuad(0, [p[0], 1.35, p[1]], [q[0], 1.35, q[1]], [v[0], 1.35, v[1]], [u[0], 1.35, u[1]], 0xd3cfc4, [0, 1, 0]); }
  });
  return { L };
}
