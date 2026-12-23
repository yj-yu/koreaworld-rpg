// Huibang visitor post of Sobaeksan national park, on the mountain road below Huibangsa.
// Plan (8 x 4 m), angle and road come from the map, the slope from the terrain model. Elevations,
// roof, porch, stairs, boards and heights are estimated.
import { createLeveled, addBox, addStrut } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, deck, faces, stones, steps, board, gable, opening, cladding, logGate, fingerPost, woodRail, lamp } from './parts.mjs';

export const SITE = { base: [36.9162, 128.4562], off: [2.7, 3], dem: 673.9, h: 5.2, r: 16, near: 900 };
const F = { ry: -.087 };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .56], seed: 55 });
  place(L, F, L => {
    const { b, d } = L, a = -4, c = 3.9, z0 = -2.1, z1 = 1.9, H = 2.9;
    // Stone base stepping down to the road, timber walls above.
    const B = faces(a - .1, c + .1, z0 - .1, z1 + .1); B.forEach((e, i) => { if (i === 0 || i === 1) stones(L, e, -3.2, 0, { seed: i * 3 + 2, h: .46 }); else e.quad(b, 0, e.len, -3.2, 0, 0, C.stone); }); for (const e of B) e.bar(b, 0, e.len, -.02, .08, 0, .06, tone(C.granite, 1.05));
    const E = faces(a, c, z0, z1), W = 0xa58260; E.forEach(e => { e.quad(b, 0, e.len, .08, H, 0, W); e.bar(b, 0, e.len, .08, .85, 0, .05, 0x958d81); cladding(d, e, .85, H, W, .18); for (const s of [0, e.len - .16]) e.bar(b, s, s + .16, .08, H, 0, .07, C.woodDark); e.bar(b, 0, e.len, H - .2, H, 0, .06, C.woodDark); });
    const flip = E[0].p(0, 0)[0] > E[0].p(1, 0)[0], o = (s, t) => flip ? [E[0].len - t, E[0].len - s] : [s, t];
    opening(L, E[0], ...o(.6, 2.2), 1, 2.2, { bars: 2 }); opening(L, E[0], ...o(3, 4.1), .08, 2.3, { door: true, bars: 1 }); opening(L, E[0], ...o(5, 7.2), 1, 2.2, { bars: 2, lit: true });
    opening(L, E[1], .8, 3.2, 1, 2.2, { bars: 3, lit: true }); E[1].bar(b, .6, 3.4, .86, .93, 0, .34, 0xb99a74); opening(L, E[2], 3, 4.6, 1.3, 2.2, { bars: 1 });
    gable(L, a, c, z0, z1, H, 1.35, { over: .8, end: .75, wall: W, hex: 0x5a4a42, courses: 8 });
    // Porch roof posts and deck on the south side, stairs down to the road shoulder.
    deck(L, -2.9, 2.6, z1 + .15, 6.1, { y: 0, y0: -3, step: 2.6 }); for (const x of [-1.6, 2.2]) { addBox(b, x - .08, x + .08, 0, 2.35, 2.9, 3.06, C.woodDark); }
    addBox(b, -2, 2.6, 2.32, 2.46, 2.86, 3.1, C.woodDark, 0, { bottom: true }); for (const [y, n, h] of [[2.62, 1, 0x5a4a42], [2.52, -1, C.wood]]) b.pushQuad(0, [-2.3, y + .55, 1.95], [2.9, y + .55, 1.95], [2.9, y - .12, 3.5], [-2.3, y - .12, 3.5], h, [0, n, .4 * n]); b.pushQuad(0, [-2.3, 2.4, 3.5], [2.9, 2.4, 3.5], [2.9, 2.5, 3.5], [-2.3, 2.5, 3.5], C.woodDark, [0, 0, 1]); for (const [x, n] of [[-2.3, -1], [2.9, 1]]) b.pushQuad(0, [x, 3.07, 1.95], [x, 3.17, 1.95], [x, 2.5, 3.5], [x, 2.4, 3.5], C.woodDark, [n, 0, 0]);
    steps(L, .1, 1.9, 6.1, 0, 9.6, -2.1, { n: 12, hex: 0x9a8468 }); for (const x of [.1, 1.9]) woodRail(L, [[x, 0, 6.05], [x, -2.1, 9.6]], { h: 1 });
    woodRail(L, [[2.52, 0, 2.2], [2.52, 0, 6.02]], { h: 1.1 }); woodRail(L, [[0, 0, 6.02], [-2.8, 0, 6.02]], { h: 1.1 });
    // Forest trail: timber stairs that climb the slope to the west from the deck.
    const n = 26, X = i => -2.9 - i * .39, Y = i => i * .196, za = 3.9, zb = 5.7;
    for (let i = 0; i < n; i++) { const y = Y(i + 1); b.pushQuad(0, [X(i), Y(i), za], [X(i), Y(i), zb], [X(i), y, zb], [X(i), y, za], tone(C.wood, .72), [1, 0, 0]); rect(b, X(i + 1), X(i), za, zb, y, tone(C.wood, i % 2 ? 1 : 1.07)); }
    for (const [z, s] of [[za, -1], [zb, 1]]) { b.pushQuad(0, [X(0), -1.8, z], [X(n), Y(n) - 1.8, z], [X(n), Y(n), z], [X(0), 0, z], C.woodDark, [0, 0, s]); woodRail(L, [[X(0) - .1, .1, z], [X(n), Y(n), z]], { h: 1.05, gap: 2, rope: true }); }
    place(L, { x: -2.75, z: 4.8, ry: Math.PI / 2 }, () => logGate(L, {}, { w: 2.35, h: 2.75, name: '희방', size: .36, foot: -1 }));
    // Boards on the shoulder north of the post, facing the road.
    board(L, { x: 4.6, y: -.5, z: -4.6, ry: 1.29 }, { w: 2.9, h: 1.6, y0: .9, title: '소백산국립공원', roof: true, foot: -2.2, ground: 0xb9c3a0, lines: [{ pts: [[.1, .1], [.2, .35], [.35, .5], [.5, .8], [.62, .9]], hex: C.red, t: .035 }, { pts: [[.05, .85], [.3, .75], [.5, .8], [.95, .95]], hex: 0x6b5a3a, t: .05 }, { pts: [[.12, 0], [.24, .3], [.3, .52]], hex: 0x6f9fc0, t: .05 }] });
    addBox(b, -2.3, -.8, .6, 1.05, 6.12, 6.16, C.brown, 0, { bottom: true }); fingerPost(L, { x: -.8, y: 0, z: 5.4, ry: .5 }); lamp(L, 3.2, 2.6, 3, 1);
  });
  return L;
}
export const coll = [[-4, 3.9, -2.1, 1.9, 4.2], [4.2, 5, -5.9, -3.3, 2.2]].map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h })).concat([{ pts: boxPts(F, -2.9, 2.6, 2.05, 6.1), h: 0 }], Array.from({ length: 6 }, (_, i) => ({ pts: boxPts(F, -2.9 - (i + 1) * 1.69, -2.9 - i * 1.69, 3.9, 5.7), h: +(.1 + (i + .5) * .85).toFixed(2) })), Array.from({ length: 4 }, (_, i) => ({ pts: boxPts(F, .1, 1.9, 6.1 + i * .875, 6.1 + (i + 1) * .875), h: +(-.25 - i * .525).toFixed(2) })));
export const poly = [[-13.2, 3.7], [-4.2, 3.7], [-4.2, -2.3], [4, -2.3], [4, -6.4], [5.4, -6.2], [5.2, 2], [2.8, 6], [2, 9.8], [0, 9.8], [0, 6.3], [-13.2, 6]].map(p => at(F, p));
