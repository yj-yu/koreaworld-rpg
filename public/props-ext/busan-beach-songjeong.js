// Songjeong: the timber pier at the Gudeokpo end of the beach. Line, length (82 m) and width read by eye from an aerial view (reference
//   only). Height of the deck, piles, rail and lamps are ESTIMATES.
import { rnd } from './site-kit.js';

export const PIER = { x0: 195888, x1: 195973, z: 265409.8, w: 5.8, head: 11, deck: 4 };

export const site = {
  id: 'beach-songjeong', x: 195930, z: 265410, show: 900, near: 380,
  probes: [[195884, 265410], [195888, 265404], [195888, 265416]],
  *build(K, { ground }) {
    const { x0, x1, z, w, head } = PIER, h = w / 2, H = head / 2, xh = x1 - 5, y = Math.max(PIER.deck, ground(x0, z) + .12);
    const board = [0x8f6d55, 0x86654e, 0x99775e];
    for (let x = x0, i = 0; x < x1 - .01; x += .5, i++) { const q = x >= xh ? H : h; K.quad([x, y, z + q], [x + .47, y, z + q], [x + .47, y, z - q], [x, y, z - q], board[Math.floor(rnd(i, 7) * 3)]); if (i % 60 === 59) yield; }
    // beams under the edge, cross heads and steel piles down into the sea bed
    for (const s of [-1, 1]) { K.box((x0 + xh) / 2, y - .5, z + s * (h - .1), xh - x0, .46, .2, 0x6b5546, { skip: '' }); K.box((xh + x1) / 2, y - .5, z + s * (H - .1), x1 - xh, .46, .2, 0x6b5546, { skip: '' }); }
    K.box(x1 - .1, y - .5, z, .2, .46, head, 0x6b5546, { skip: '' });
    for (let x = x0 + 5; x < x1; x += 8) { const q = x > xh - 2 ? H : h; K.box(x, y - .9, z, .4, .42, q * 2 - .4, 0x7b8386, { skip: '' }); for (const s of [-1, 1]) K.cyl(x, -5, z + s * (q - .7), .24, y + 4.1, 0x6f7a7d, { n: 7 }); }
    // rail: posts, a flat hand rail and three wires
    const run = [[x0, z - h], [xh, z - h], [xh, z - H], [x1, z - H], [x1, z + H], [xh, z + H], [xh, z + h], [x0, z + h]];
    for (let k = 1; k < run.length; k++) {
      const [a, b] = run[k - 1], [c, d] = run[k], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 2)), m = [(a + c) / 2, (b + d) / 2], along = Math.abs(c - a) > Math.abs(d - b);
      for (let i = 0; i < n; i++) K.box(a + (c - a) * i / n, y, b + (d - b) * i / n, .08, 1.1, .08, 0xb9bfbf, { skip: 'b' });
      K.box(m[0], y + 1.08, m[1], along ? L : .14, .06, along ? .14 : L, 0x9a7a5f, { skip: '' });
      K.near(() => { for (const e of [.3, .56, .82]) K.tube([[a, y + e, b], [c, y + e, d]], .012, 0xc3c8c8, { n: 3 }); });
      K.block(m[0], m[1], along ? L : .16, along ? .16 : L, y + 1.1);
    }
    for (let x = x0 + 8; x < x1; x += 16) K.box(x, y, z - h + .25, .14, .8, .14, 0x59636a), K.box(x, y + .8, z - h + .25, .2, .12, .2, 0xffe2b0, { g: 1, skip: '' });
    for (const s of [-1, 1]) { K.box(x1 - 1.4, y + .38, z + s * 2.6, .5, .08, 2.4, 0x9a7a5f, { skip: '' }); for (const e of [-.9, .9]) K.box(x1 - 1.4, y, z + s * 2.6 + e, .4, .38, .1, 0x7b8386); }
    K.solid([[x0, z - h], [xh, z - h], [xh, z + h], [x0, z + h]], y, true); K.solid([[xh, z - H], [x1, z - H], [x1, z + H], [xh, z + H]], y, true);
  },
};
