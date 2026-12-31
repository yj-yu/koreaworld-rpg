// What the market shows to the streets round it: the shops beside the gate on Sinheung-ro, beside the steps and at the wide way in from Sowol-ro 20-gil, after road view of 15 July 2026.
//   The board of 다모아식당 hangs from the houses on both sides of a narrow alley; the map has a wider gap there, so here it stands on two posts (estimate).
import { SIGNS } from './haebangchon-signs.js';
const { sin, cos, atan2, hypot, max, PI } = Math;
/** Walls on the street, seen with a on the left: [ax, az, bx, bz] */
const WEST = [610.1, 2341.1, 606.4, 2350.2], EAST = [638.5, 2358, 641, 2346.7], FRUIT = [641.4, 2344, 641.8, 2340.8], CORNER = [632.2, 2392.8, 633, 2387.8];
/** Where the map's own boards and awnings keep off: [ax, az, bx, bz] */
export const TAKEN = [WEST, EAST, FRUIT, CORNER];
export const POSTS = [[627.6, 2405.9], [630.9, 2402.9]];

const up = (p, y) => [p[0], y, p[1]];

export function outside({ S, g, put, block, face, box, pipe, bulb, cloth, lights }) {
  const on = ([ax, az, bx, bz]) => { const L = hypot(bx - ax, bz - az), t = [(bx - ax) / L, (bz - az) / L], n = [-t[1], t[0]], yaw = atan2(n[0], n[1]), at = (a, d) => [ax + t[0] * a + n[0] * d, az + t[1] * a + n[1] * d]; return { L, yaw, at, n, floor: a => g(...at(a, .5)) }; };
  const slab = (W, a, d, y, w, h, t, c, col, o) => { const p = W.at(a, d + t / 2); block(p[0], y, p[1], w, h, t, c, W.yaw, col, { under: 1, ...o }); };
  const sign = (W, k, a, y, d = .04) => { const p = W.at(a, d); put(SIGNS[k], p[0], y, p[1], W.yaw); };
  const pic = (W, a, d, y, w, h, c, col) => { const p = W.at(a, d); face(p[0], y, p[1], w, h, W.yaw, c, col); };
  // beside the gate: whitewashed wall with the old fish shop's board, a dusty window, the notice of the fire station and meters
  { const W = on(WEST), y = W.floor(1.4), top = 3.15; slab(W, 1.4, .0, y - .3, 2.5, top + .3, .09, 'tin', '#f4f2ea'); slab(W, 1.4, .0, y + top, 2.6, .12, .5, 'plaster', '#b9b2a4'); slab(W, .1, .0, y - .3, .24, top + .3, .2, 'tin', '#ebe8de'); sign(W, 'danyang', 1.45, y + 2.52, .1);
    pic(W, 1.45, .1, y + 1.5, 1.6, 1.0, 'pane'); slab(W, 1.45, .09, y + 1.42, 1.75, .07, .1, 'plaster', '#d8d5cb'); pic(W, 1.4, .1, y + .62, .98, .6, 'notice'); slab(W, 1.4, .09, y - .3, 2.5, .34, .012, 'plaster', '#8f8b83'); pic(W, 2.42, .1, y + 1.0, .2, .29, 'box'); pic(W, .5, .1, y + 1.0, .22, .3, 'meter');
    for (const [a, r, c] of [[2.58, .018, '#a9402c'], [2.67, .032, '#e4e0d4'], [.3, .02, '#4a4a48']]) pipe([up(W.at(a, .15), y - .2), up(W.at(a, .15), y + 4.6)], r, 6, 'white', c);
    // then the ice cream shop in black, under the long window band of the photo studio
    const q = W.floor(6), m = 6.3, w = 6.6; slab(W, m, .0, q - .35, w, 3.35, .1, 'tin', '#3a3b3f'); for (const a of [5.1, 8.15]) pic(W, a, .11, q, 2.75, 2.25, 'toast', '#9698a0'); const B = W.at(4.9, .1); put({ ...SIGNS.torre, w: 0 }, B[0], q + 2.36, B[1], W.yaw);
    slab(W, m, .0, q + 3.0, w, .34, .1, 'brick', '#fff'); slab(W, m, .0, q + 3.34, w, 1.5, .06, 'tin', '#2d3234'); for (let i = 0; i < 4; i++) pic(W, m - w / 2 + (i + .5) * w / 4, .07, q + 3.4, w / 4 - .05, 1.38, 'pane', '#8f9aa0'); slab(W, m, .06, q + 3.36, w - .1, .46, .03, 'tin', '#cfa460'); const C = W.at(4.6, .09); put({ ...SIGNS.unframe, w: 0, bars: [] }, C[0], q + 3.4, C[1], W.yaw); slab(W, m, .0, q + 4.84, w, .16, .55, 'plaster', '#b9b2a4');
    for (const [h, a, b, r] of [[2.3, 3.2, 9.3, .03], [2.16, 3.2, 8.4, .024], [3.2, 3.1, 9.4, .028]]) pipe([up(W.at(a, .2), q + h), up(W.at(b, .2), q + h - .05)], r, 6, 'white', h > 3 ? '#8a4a38' : '#2a2b2d'); for (let i = 0; i < 4; i++) { const p = W.at(3.2 + (i % 2) * .26, .2); block(p[0], q + 1.25 + (i >> 1) * .42, p[1], .21, .3, .16, 'tin', W.yaw, '#e2dfd2', { front: 'meter', under: 1 }); }
    lights.push([...W.at(4.6, .5), q, ...W.n, 1.1], [...W.at(7.9, .5), q, ...W.n, 1.1]); }
  // left of the steps, from the south: the star, the clothes shop, the cosmetics shop
  { const W = on(EAST), y = a => W.floor(a); sign(W, 'star', 2.5, y(2.5) + 2.95); sign(W, 'taesoma', 6.6, y(6.6) + 2.95, .12); slab(W, 6.6, .0, y(6.6) + 2.8, 3.3, .7, .12, 'brick', '#c9a08a'); sign(W, 'beauty', 9.9, y(9.9) + 2.75); cloth(W, 9.9, 2.9, 'stripe', y(9.9) + 2.68, '#5a6a8a'); cloth(W, 2.5, 4.2, 'cream', y(2.5) + 2.92, '#6fb9b4');
    slab(W, 2.5, .0, y(2.5) - .35, 4.4, 3.3, .06, 'brick', '#e8a890'); pic(W, 1.75, .07, y(2.5), 2.6, 2.3, 'shut', '#d08a68'); slab(W, 3.75, .06, y(2.5), 1.0, 2.25, .05, 'tin', '#b9bdbd'); slab(W, 3.75, .11, y(2.5) + .75, .62, 1.3, .01, 'tin', '#2a2e30'); // the star shop is shut in the daytime: a brown shutter and a steel door
    pic(W, 6.6, .07, y(6.6), 3.2, 2.45, 'shop', '#e2efe8'); slab(W, 6.6, .0, y(6.6) - .35, 3.3, .36, .3, 'tin', '#dcdad2'); slab(W, 9.9, .0, y(9.9) - .35, 2.9, .36, .4, 'tin', '#c4c6c6'); slab(W, 9.9, .0, y(9.9), 2.95, 2.75, .05, 'tin', '#eceae3'); for (const [u, w] of [[9.05, .95], [9.95, .85], [10.8, .85]]) { pic(W, u, .06, y(9.9) + .12, w, 2.3, 'pane', '#cfe2ea'); } for (const [u, h, w, k, c] of [[8.85, .3, .42, .62, '#4f9fd0'], [9.3, .3, .3, .5, '#dfe9ee'], [9.8, .3, .4, .62, '#c94a78'], [10.68, .35, .4, .6, '#7fb7d8'], [9.9, 1.5, .5, .3, '#e9d3dc'], [11.17, .25, .16, 2.1, '#2a7fc0']]) slab(W, u, .06, y(9.9) + h, w, k, .012, 'tin', c);
    // (the coloured sheets are posters on the glass)
    }
  // right of the steps: the fruit shop, its boxes out on the street
  { const W = on(FRUIT), y = W.floor(1.6); sign(W, 'juni', W.L / 2, y + 2.62); cloth(W, W.L / 2, W.L, 'cream', y + 2.56, '#f39a92'); slab(W, W.L / 2, .0, y - .3, W.L, 2.9, .05, 'plaster', '#c98f70'); for (const a of [.85, 2.35]) pic(W, a, .06, y + .75, 1.45, 1.5, 'pane', '#dfeeee'); for (let r = 0; r < 3; r++) slab(W, W.L / 2, .2 + r * .33, y - .3, W.L - .15, .8 - r * .2, .32, 'wood', '#a8825f');
    const C = ['#d2322a', '#e8902a', '#e9c63a', '#b9382e', '#f0a63a', '#7fa04a', '#c94a6a', '#e07a2a']; let k = 0;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = .3 + i * (W.L - .6) / 5, h = .62 - r * .2, p = W.at(a, .35 + r * .33); block(p[0], y + h - .1, p[1], .48, .1, .32, 'wood', W.yaw, '#caa27a', { open: 0 }); S.tube(p[0], y + h, p[1], .15, .19, .09, '#b5281f', 9); for (let j = 0; j < 5; j++) { const q = j * 1.257 + k; S.ball(p[0] + (j < 4 ? cos(q) * .085 : 0), y + h + (j < 4 ? .1 : .16), p[1] + (j < 4 ? sin(q) * .085 : 0), .058, C[k % 8], 6); } k++; if (r === 2 && i % 2 === 0) { const s = W.at(a + .2, .35 + r * .33 + .17); block(s[0], y + h + .02, s[1], .14, .13, .008, 'white', W.yaw, '#f6f3ea', { back: true }); } }
    const c = W.at(W.L / 2, .7); box(c[0], c[1], .95, W.L - .1, y + .7); lights.push([...W.at(W.L / 2, .5), y, ...W.n, 1.2]); }
  // the butcher on the corner
  { const W = on(CORNER), y = W.floor(2.4); slab(W, 2.5, .0, y - .4, 4.9, .44, .14, 'plaster', '#a39d92'); slab(W, 2.5, .0, y, 4.5, 2.52, .06, 'plaster', '#b5afa4'); pic(W, 2.4, .07, y + .02, 3.7, 2.45, 'meat'); sign(W, 'honam', 2.4, y + 2.56); slab(W, 2.5, .0, y + 3.32, 4.6, .05, .5, 'tin', '#e3e4e2'); lights.push([...W.at(2.4, .5), y, ...W.n, 1.25]); }
  // the arched board over the way in
  { const [[ax, az], [bx, bz]] = POSTS, y = max(g(ax, az), g(bx, bz)) + 2.75, mx = (ax + bx) / 2, mz = (az + bz) / 2; let yaw = atan2(-(bz - az), bx - ax); if (sin(yaw) < 0) yaw += PI; put(SIGNS.damoa, mx, y, mz, yaw); const n = [sin(yaw), cos(yaw)], b = hypot(bx - ax, bz - az) / 2, t = [cos(yaw), -sin(yaw)];
    for (const s of [-1, 1]) { const x = mx + t[0] * b * s - n[0] * .1, z = mz + t[1] * b * s - n[1] * .1; S.bar([x, g(x, z), z], [x, y + .9, z], .055, '#8b8f91', 8); box(x, z, .16, .16, y); } for (const h of [.12, .8]) S.bar([mx - t[0] * b - n[0] * .06, y + h, mz - t[1] * b - n[1] * .06], [mx + t[0] * b - n[0] * .06, y + h, mz + t[1] * b - n[1] * .06], .03, '#8b8f91', 6); lights.push([mx + n[0] * .5, mz + n[1] * .5, y - .4, ...n, 1]); }
}
