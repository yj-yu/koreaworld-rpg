// Chehwajeong pavilion, Pungsan, Andong. Published: built in 1761, raised two-storey pavilion of 3 by
// 2 bays, heated room in the middle bay with a small pane set in its door, wooden rooms on both sides
// with four-leaf doors that lift, veranda in front, curved-post railing on all four sides, round posts
// below and above, base of two tiers of natural stone, stone steps at the right bay, single wing
// brackets with bird heads (Encyclopedia of Korean Culture E0056928). Form, stone platform, steps, yellow
// fire chamber and blue tone of the tiles after the visitor photo on https://www.ktriptips.com/kor/tourspot/1621549,
// place and direction from the aerial view (both only looked at), size from the map footprint (ODbL).
// Weathered wood, wing rooms set back behind the veranda with slatted transoms, yellow upper walls, white middle
// door with two octagon panes, planked veranda ends, plank rail, name board, white tile ends and rubble in pale mortar
// after the front photo on korean.visitkorea.or.kr (looked at only).
// Estimated: bay widths, heights, back. The pond with three islands in front is not modelled: trees hide its outline.
import { createLeveled, addBox, addPolyFrustum, edge, mulberry32 } from '../leveled-kit.mjs';
import { giwaRoof, body, bay, place, tone, outEdges, boxPts } from './hanok.mjs';
import { nameBoard } from './temple.mjs';
import { rubble } from '../r8-andong/parts.mjs';

export const F = { ry: .795 };
const W = 3.4, xs = [-W, -1.15, 1.15, W], zs = [-2.35, .75, 2.05], FL = 1.75, G = .3;
const DY = 0;
export function build() {
  const L = createLeveled({ seed: 17, matte: { rough: .9, metal: 0 }, glass: { rough: .12, metal: .1 } });
  place(L, { ...F, y: DY }, () => {
    const { b, d } = L, wood = 0x6b5b4d, dark = 0x483c33, CLAY = 0xc08f47, rng = mulberry32(5);
    // One broad platform faced with natural stone, a pile of long blocks as steps at the right bay.
    for (const [p, q, k] of [[[-6.1, 4.1], [6.1, 4.1], -1], [[-6.1, 4.1], [-6.1, -4], 1], [[6.1, 4.1], [6.1, -4], -1]]) { const e = edge(p, q, k); rubble(b, e, { y0: -1.15, y1: G - .03, size: .62, row: .42, hexes: [0x8d8b84, 0x9a9281, 0x77756e], rng, tone }); e.quad(b, 0, e.len, -3.4, -1.15, 0, 0x8a8478); }
    addBox(b, -6.1, 6.1, G - .05, G, -4, 4.15, 0xa59a84);
    for (let i = 0; i < 6; i++) addBox(b, 2.15 - i * .05, 4 + (i % 2) * .12, -3, FL - .1 - i * .42, 2.72 + i * .44, 2.72 + (i + 1) * .44, tone(0x8f8c85, [.95, 1.05, 1, .92, 1.06, .98][i]));
    // Lower posts and floor.
    for (const x of xs) for (const z of zs) { addPolyFrustum(b, { cx: x, cz: z, y0: G, y1: G + .28, r0: .34, r1: .26, sides: 6, hex: 0x99917f }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .26, y1: FL - .1, r0: .18, r1: .17, sides: 7, hex: wood, capTop: false }); }
    // Heated room stands on a plastered fire chamber.
    addBox(b, -1.0, 1.0, G, FL - .3, -2.3, 1.55, CLAY); for (const s of [-1, 1]) b.pushQuad(0, [s * .98, FL - .3, 1.55], [s * .7, FL - .16, 1.4], [s * .7, FL - .16, -2.2], [s * .98, FL - .3, -2.2], CLAY); addBox(b, -.24, .24, G + .3, G + .62, 1.5, 1.57, 0x241f1b); addBox(b, -.34, .34, G + .12, G + .3, 1.5, 1.7, 0x8d8878); addBox(b, -.32, .32, G + .62, G + .72, 1.5, 1.62, 0x7d7667);
    const R = .62, X = W + R, Z0 = zs[0] - .55, Z1 = zs[2] + R;
    addBox(b, -X, X, FL - .16, FL, Z0, Z1, 0x6f6154, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .1, x + .1, FL - .38, FL - .16, Z0 + .1, Z1 - .1, dark, 0, { bottom: true, top: false });
    for (let i = 1; i < 16; i++) { const x = -X + i * 2 * X / 16; d.pushQuad(0, [x - .01, FL + .005, Z1], [x + .01, FL + .005, Z1], [x + .01, FL + .005, zs[1]], [x - .01, FL + .005, zs[1]], 0x5b4a39); }
    // Rooms, veranda posts.
    const head = FL + 2.3, opt = { paper: 0xdcd6c4, plaster: CLAY, bars: 7 }, dt = FL + 1.6;
    body(L, { xs, zs: [zs[0], zs[1]], y0: FL, y1: head, r: .15, wood, base: .02, head: .24, footing: wood, opt: { ...opt, leaves: 4 }, round: 7, sides: { front: 'open', back: ['plank', 'plaster', 'plank'], left: ['plank'], right: ['plank'] } });
    body(L, { xs, zs: [zs[1], zs[2]], y0: FL, y1: head, r: .17, wood, base: .02, head: .24, footing: wood, round: 7, sides: {} });
    // Wing rooms: four paper leaves, a dark slatted transom above.
    const f = edge([-W, zs[1]], [W, zs[1]], -1);
    for (const s of [0, 4.55]) { bay(L, f, s + .14, s + 2.11, FL + .05, dt, 'door', { ...opt, wood, leaves: 4, bars: 5 }); f.quad(b, s + .14, s + 2.11, dt, head - .24, -.12, 0x2a241f); f.bar(b, s + .1, s + 2.15, dt - .05, dt + .07, -.1, .07, wood); for (let k = 1; k < 9; k++) f.quad(k % 2 ? d : b, s + .14 + k * .22 - .035, s + .14 + k * .22 + .035, dt + .06, head - .24, -.05, tone(wood, .8)); }
    // Middle room: two white leaves with an eight-sided pane each, yellow wall above.
    const m = edge([-1.15, zs[1]], [1.15, zs[1]], -1);
    m.quad(b, .1, 2.2, FL, head - .2, -.03, CLAY); m.quad(b, .34, 1.96, FL + .14, dt, .0, 0xe2ddcf); for (const s of [.32, 1.98]) m.bar(b, s - .06, s + .06, FL, dt, -.02, .06, wood); for (const y of [FL + .02, dt]) m.bar(b, .26, 2.04, y, y + .1, -.02, .06, wood); m.quad(b, 1.14, 1.16, FL + .14, dt, .01, 0x8d8474);
    for (const c of [.75, 1.55]) for (const [r, h, o] of [[.2, dark, .012], [.155, 0xd3cbb6, .018]]) for (let k = 0; k < 8; k++) { const a = i => { const q = (i + .5) * Math.PI / 4; return m.p(c + Math.cos(q) * r, FL + .82 + Math.sin(q) * r, o); }; b.pushTri(0, m.p(c, FL + .82, o), a(k), a(k + 1), h, m.p(0, 0, 1).map((v, i) => v - m.p(0, 0, 0)[i])); }
    // Veranda ends: planked shutters under a yellow strip.
    for (const s of [-1, 1]) { const e = edge([s * W, zs[1]], [s * W, zs[2]], -s); e.quad(b, .1, e.len - .1, FL, dt - .1, 0, tone(wood, .86)); e.quad(b, .1, e.len - .1, dt - .1, head - .2, 0, CLAY); for (const y of [FL + .5, FL + 1.0]) e.quad(d, .1, e.len - .1, y, y + .06, .02, dark); for (const q of [.1, e.len / 2 - .04, e.len - .18]) e.quad(b, q, q + .08, FL, dt - .1, .025, dark); e.bar(b, .05, e.len - .05, dt - .12, dt, -.06, .06, wood); }
    // Rail: one plank along the floor, square posts, thin top rail; open at the steps.
    for (const [p, q, k] of [[[-X, Z1], [2.0, Z1], -1], [[3.4, Z1], [X, Z1], -1], [[-X, Z1], [-X, Z0], 1], [[X, Z1], [X, Z0], -1], [[-X, Z0], [X, Z0], 1]]) { const e = edge(p, q, k), n = Math.max(1, Math.round(e.len / .8)); e.quad(b, 0, e.len, FL - .16, FL + .24, .03, tone(wood, 1.04)); e.quad(b, 0, e.len, FL - .16, FL + .24, -.04, wood, 0); e.quad(d, 0, e.len, FL - .01, FL + .01, .035, dark); e.bar(b, -.03, e.len + .03, FL + .6, FL + .67, .02, .1, tone(wood, 1.12)); e.quad(b, 0, e.len, FL + .6, FL + .67, .02, wood);
      for (let i = 0; i <= n; i++) { const c = e.len * i / n; e.bar(i % 2 ? d : b, c - .045, c + .045, FL - .16, FL + .6, .03, .1, tone(wood, 1.1)); } }
    // Wing brackets with a carved head at the front.
    outEdges(-W, W, zs[0], zs[2]).forEach((e, i) => { const c = i % 2 ? [0, i === 1 ? 1.3 : 3.1, 4.4] : xs.map(x => x + W); for (const s of c) { e.bar(b, s - .07, s + .07, head - .1, head + .16, 0, .42, tone(wood, .9)); e.bar(b, s - .32, s + .32, head + .04, head + .18, -.05, .06, tone(wood, 1.08)); if (!i) e.bar(d, s - .06, s + .06, head + .16, head + .34, .1, .56, 0x8d6a4c); } e.quad(b, 0, e.len, head - .02, head + .22, -.02, tone(wood, .82)); e.bar(b, -.1, e.len + .1, head + .2, head + .62, -.09, .09, wood); for (let k = 0; k + 1 < c.length; k++) e.bar(d, (c[k] + c[k + 1]) / 2 - .14, (c[k] + c[k + 1]) / 2 + .14, head, head + .2, -.05, .06, tone(wood, 1.05)); });
    b.pushQuad(0, [-W, head + .34, zs[0]], [W, head + .34, zs[0]], [W, head + .34, zs[2]], [-W, head + .34, zs[2]], 0x6d5c49, [0, -1, 0]);
    place(L, { z: -.15 }, () => giwaRoof(L, { X: 4.85, Z: 3.75, y: head + .44, h: 1.95, g: .5, wx: W, wz: 2.2, lift: .62, ridgeLift: .2, nu: 8, gap: .46, flat: true, rafters: .36, rafterR: .05, soffit: 0x75634f, rafter: 0x5d4d3f, gable: 0xc9bea7, tile: 0x4a5661, rib: 0x5d6b77, ridge: 0x4b5661, ornament: .34, ridgeH: .36 }));
    // White mortar in the tile ends along the eaves.
    for (const [H, D, k] of [[4.85, 3.75, 0], [3.75, 4.85, 1], [4.85, 3.75, 2], [3.75, 4.85, 3]]) { const n = Math.round(2 * H / .46), T = p => k === 0 ? p : k === 2 ? [-p[0], p[1], -p[2]] : k === 1 ? [p[2], p[1], -p[0]] : [-p[2], p[1], p[0]]; for (let i = 0; i < n; i++) { const x = -H + (i + .5) * 2 * H / n, y = head + .44 + .62 * Math.abs(x / H) ** 3 + .02, P = (a, c) => { const v = T([x + a, y + c, D + .015]); return [v[0], v[1], v[2] - .15]; }; (k ? d : b).pushQuad(0, P(-.075, -.05), P(.075, -.05), P(.055, .11), P(-.055, .11), 0xbdbbb2, T([0, 0, 1])); } }
    nameBoard(L, { text: '棣華亭', w: 1.35, h: .42, face: (u, v, o) => [u, head - .2 + v, zs[2] + .5 + o + v * .3], frame: 0x7b3026 });
  });
  return L;
}
const q = (x0, x1, z0, z1, h, low) => ({ pts: boxPts(F, x0, x1, z0, z1), h: +(h + DY).toFixed(2), ...(low == null ? {} : { low: +(low + DY).toFixed(2) }) });
export const coll = [
  q(-6.1, 6.1, -4, 4.1, G), q(-1, 1, -2.3, 1.55, FL - .2), q(-3.5, 3.5, -2.45, .85, 4.9, FL), q(-4.02, 4.02, -2.9, 2.67, FL, FL - .16),
  ...Array.from({ length: 6 }, (_, i) => q(2.1, 4, 2.72 + i * .44, 2.72 + (i + 1) * .44, +(FL - .1 - i * .42).toFixed(2))),
];
