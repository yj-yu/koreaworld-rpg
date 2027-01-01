// Baekmudong trail entrance of Jirisan national park: ranger post on a stone base beside the valley road,
// with a boarded terrace, map board and log gate. Moved to the upper village where the trails start.
// Plan (6.4 x 4 m), angle and road come from the map, the slope from the terrain model. Elevations,
// terrace, gate and heights are estimated.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, deck, faces, stones, board, gable, opening, cladding, logGate, fingerPost, woodRail, steps, bench, lamp } from './parts.mjs';

export const SITE = { base: [35.3590, 127.6795], off: [10, 49], dem: 545.4, h: 4.6, r: 20, near: 900 };
const F = { ry: -.441 };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .56], seed: 56 });
  place(L, F, L => {
    const { b, d } = L, a = -2.75, c = 1.05, z0 = -3.2, z1 = 3.2, H = 2.85, W = 0x9a7552;
    faces(a - .12, c + .12, z0 - .12, z1 + .12).forEach((e, i) => { stones(L, e, -4.6, .12, { seed: i * 4 + 1, h: .5 }); e.bar(b, 0, e.len, .1, .2, 0, .06, tone(C.granite, 1.05)); });
    // Half-log walls: courses drawn as rounded bars, crossing at the corners.
    const E = faces(a, c, z0, z1); E.forEach((e, i) => { e.quad(b, 0, e.len, .2, H, 0, W); for (let k = 0; k < 11; k++) { const y = .2 + k * (H - .2) / 11, h = (H - .2) / 11; e.quad(b, 0, e.len, y + .03, y + h - .03, .05, tone(W, k % 2 ? 1.06 : .98)); e.quad(d, 0, e.len, y - .015, y + .025, .052, tone(W, .5)); if (k % 2 === i % 2) { e.bar(b, -.28, .02, y + .02, y + h - .02, -.12, .1, C.log); e.bar(b, e.len - .02, e.len + .28, y + .02, y + h - .02, -.12, .1, C.log); } } });
    const O = (e, x) => place(L, {}, () => x(new Proxy(e, { get: (t, k) => k === 'bar' ? (q, s0, s1, y0, y1, o0, o1, ...r) => t.bar(q, s0, s1, y0, y1, o0 + .05, o1 + .05, ...r) : k === 'quad' ? (q, s0, s1, y0, y1, o, ...r) => t.quad(q, s0, s1, y0, y1, o + .05, ...r) : t[k] })));
    O(E[1], e => { opening(L, e, .7, 2.9, 1.05, 2.15, { bars: 2, lit: true }); opening(L, e, 4, 5.5, 1.05, 2.15, { bars: 1 }); e.bar(b, .5, 3.1, .9, .98, 0, .36, 0xb99a74); });
    O(E[0], e => { opening(L, e, 1.4, 2.4, .2, 2.25, { door: true, bars: 0 }); }); O(E[2], e => opening(L, e, 1.2, 2.6, 1.1, 2.1, { bars: 1 })); O(E[3], e => { opening(L, e, .9, 2.3, 1.05, 2.1, { bars: 1 }); opening(L, e, 4, 5.4, 1.05, 2.1, { bars: 1, lit: true }); });
    // Ridge along the road.
    place(L, { ry: Math.PI / 2 }, () => gable(L, z0 * 1, z1, a, c, H, 1.35, { over: .55, end: .85, wall: W, hex: 0x564f49, courses: 7 }));
    // Terrace on posts over the slope, open to the road, gate at the trail side.
    deck(L, -4, 1.4, z1 + .2, 11.4, { y: .1, y0: -4.8, step: 2.7 }); woodRail(L, [[-2.8, .1, z1 + .3], [-3.9, .1, z1 + .3], [-3.9, .1, 11.3], [-3.3, .1, 11.3]]); woodRail(L, [[.3, .1, 11.3], [1.3, .1, 11.3]]);
    logGate(L, { x: -1.5, y: .1, z: 11.1 }, { w: 3.3, h: 3, name: '백무동', size: .42, foot: -.1 });
    board(L, { x: -3.45, y: .1, z: 6.9, ry: Math.PI / 2 }, { w: 3.1, h: 1.7, y0: .85, title: '지리산국립공원', roof: true, foot: -.1, ground: 0xb9c3a0, lines: [{ pts: [[.1, .12], [.25, .3], [.3, .55], [.5, .7], [.62, .88]], hex: C.red, t: .035 }, { pts: [[.1, .12], [.35, .2], [.55, .35], [.8, .75]], hex: 0xc58a2e, t: .035 }, { pts: [[.05, .92], [.3, .85], [.62, .88], [.95, .7]], hex: 0x6b5a3a, t: .05 }] });
    fingerPost(L, { x: .7, y: .1, z: 10, ry: .9 }); bench(L, -1.4, 3.95, 1.9, .1, true); lamp(L, -3.7, 10.9, 4, -1);
    // Air hose post for boots.
    addBox(b, .5, .85, .1, 1.3, 4, 4.3, 0x5f6d60); addBox(d, .53, .82, .95, 1.2, 4.3, 4.32, C.cream);
    // Timber stairs down the slope to the footpath behind the gate.
    steps(L, -3.1, .1, 11.4, .1, 17, -3.2, { n: 19, hex: 0x9a8468, base: -1.4 }); for (const x of [-3.1, .1]) woodRail(L, [[x, .1, 11.45], [x, -3.2, 17]], { h: 1, gap: 2 });
  });
  return L;
}
export const coll = [[-2.75, 1.05, -3.2, 3.2, 4.2], [-4, 1.4, 3.32, 11.4, .1], [-3.6, -3.3, 5.2, 8.6, 2.8], [-3.35, -2.95, 10.9, 11.3, 3], [-.05, .35, 10.9, 11.3, 3]].concat(Array.from({ length: 7 }, (_, i) => [-3.1, .1, 11.4 + i * .8, 12.2 + i * .8, -.14 - i * .471])).map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h: +h.toFixed(2) }));
export const poly = [[-4.1, -3.6], [1.4, -3.6], [1.5, 11.5], [.3, 17], [-3.3, 17], [-4.1, 11.5]].map(p => at(F, p));
