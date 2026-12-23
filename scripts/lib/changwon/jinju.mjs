// Jinju station: a tall middle hall and two lower side wings in one row under tiled roofs, after the town's old guest house.
import { addBox, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { paljak, column, turn } from './giwa.mjs';
import { curtain, panels, fin, steps, poles } from './modern.mjs';

const POST = 0x7a4b3d, BEAM = 0x5f7f70, PLASTER = 0xd0c9ba, GRAN = 0xb3ada2, FRAME = 0x6f5a4c;

/** One hall: stone base, columns, glass between them on the street side, plaster and windows elsewhere. */
function hall(L, x0, x1, z0, z1, top, { bay, front = 'glass', back = 'glass', ends = [1, 1], sill = .7, lit }) {
  const { b, d } = L, n = Math.round((x1 - x0) / bay), m = Math.round((z1 - z0) / bay);
  addBox(b, x0 - 1.3, x1 + 1.3, -12, sill, z0 - 1.3, z1 + 1.3, GRAN); addBox(d, x0 - 1.36, x1 + 1.36, sill - .16, sill - .02, z0 - 1.36, z1 + 1.36, 0xc2bdb2, 0, { top: false });
  for (const [e, k, kind, on] of [[edge([x1, z0], [x0, z0], -1), n, front, 1], [edge([x0, z1], [x1, z1], -1), n, back, 1], [edge([x0, z0], [x0, z1], -1), m, 'wall', ends[0]], [edge([x1, z1], [x1, z0], -1), m, 'wall', ends[1]]]) {
    if (!on) continue; const w = e.len / k, y1 = top - .9;
    if (kind === 'glass') { e.quad(b, 0, e.len, sill, y1, -.3, 0x7e939b, GLASS); for (let i = 0; i < k; i++) { const s = i * w; if (lit && (i * 5) % 3 === 0) e.quad(b, s + .5, s + w - .5, sill + .1, sill + 2.8, -.27, 0xa7aaa0, GLOW); for (let j = 1; j < 4; j++) fin(j === 2 ? b : d, e, s + w * j / 4 - .06, s + w * j / 4 + .06, sill, y1, -.3, -.12, FRAME); for (const y of [sill + 2.9, sill + 5.2]) if (y < y1 - 1) fin(d, e, s, s + w, y, y + .12, -.3, -.12, FRAME); } }
    else { panels(L, e, 0, e.len, sill, y1, PLASTER, { w: w / 2, h: 1.6, o: -.1, joint: 0xa79f91 }); for (let i = 0; i < k; i++) for (let y = sill + 1; y + 1.9 < y1; y += 3.4) { e.quad(b, i * w + w * .24, (i + 1) * w - w * .24, y, y + 1.9, -.05, 0x647a83, GLASS); fin(d, e, i * w + w * .5 - .05, i * w + w * .5 + .05, y, y + 1.9, -.05, .03, FRAME); fin(d, e, i * w + w * .2, (i + 1) * w - w * .2, y - .14, y, -.1, .1, FRAME); } }
    // Painted beams, a pale band and plain brackets under the eaves.
    fin(b, e, 0, e.len, y1 - .05, y1 + .45, -.35, .2, BEAM); e.quad(b, 0, e.len, y1 + .45, top + .3, 0, 0xcdc5b0); fin(b, e, 0, e.len, top + .3, top + .6, -.1, .28, POST);
    for (let i = 0; i <= k; i++) { const p = e.p(Math.min(e.len, i * w), 0, 0); column(b, p[0], p[2], sill, y1, .36, POST, 8); const s = Math.min(e.len - .22, Math.max(.22, i * w)); fin(b, e, s - .22, s + .22, y1 + .1, top + .35, 0, 1, 0x587668); if (i < k) fin(d, e, s + w / 2 - .4, s + w / 2 + .4, y1 + .5, top + .2, 0, .14, 0x8d5445); }
  }
}

export function jinju(L) {
  const { b, d } = L;
  hall(L, -32, 23, -18, 14, 10.6, { bay: 5.5, ends: [1, 1], lit: 1 });
  paljak(L, { cx: -4.5, cz: -2, ex: 31.6, ez: 19.6, gx: 22.5, vg: .4, y0: 10.5, y1: 20.6, lift: 1.5, bx: 27.9, bz: 16.3, yb: 11.2, nu: 16, step: 1.05, ridgeW: .75, ridgeH: 1.1 });
  hall(L, -74, -36.4, -3.2, 14.6, 6.6, { bay: 5.4, ends: [1, 0], lit: 1 });
  paljak(L, { cx: -55.4, cz: 5.7, ex: 21.4, ez: 11.2, gx: 16, vg: .42, y0: 6.6, y1: 12.4, lift: .9, bx: 18.8, bz: 9.1, yb: 7.2, nu: 12, step: 1.15, ridgeW: .55, ridgeH: .75 });
  hall(L, 27.4, 64.6, -6.8, 14.6, 6.6, { bay: 5.35, ends: [0, 1], lit: 1 });
  paljak(L, { cx: 45.8, cz: 3.9, ex: 21.2, ez: 13, gx: 15.4, vg: .42, y0: 6.6, y1: 13, lift: .9, bx: 18.6, bz: 10.9, yb: 7.2, nu: 12, step: 1.15, ridgeW: .55, ridgeH: .75 });
  // Way in: blank name board, low glazed porch, stair and ramp toward the station square.
  addBox(b, -10.5, 1.5, 7.55, 9.35, -19.5, -19.3, 0xc9bd9c); addBox(b, -10.2, 1.2, 7.8, 9.1, -19.56, -19.4, 0x34383a); addBox(b, -9.8, .8, 7.62, 7.72, -19.66, -19.56, 0xe9e2ce, GLOW, { bottom: true });
  addBox(b, -14, 5, 4.2, 4.6, -23.6, -18.2, 0xc6c4bd, 0, { bottom: true }); for (const x of [-13.4, -7.6, -1.4, 4.4]) addBox(b, x - .2, x + .2, -1, 4.2, -23.2, -22.8, 0x7b7f80); addBox(b, -13.5, 4.5, 4.14, 4.19, -22.9, -22.7, 0xe9e2ce, GLOW, { bottom: true });
  addBox(b, -12.5, 3.5, .7, 3.9, -20.4, -18.2, 0x6f878f, GLASS); for (let i = 0; i <= 8; i++) addBox(d, -12.55 + i * 2, -12.45 + i * 2, .7, 3.9, -20.5, -20.35, 0xb5b9b9);
  steps(b, -16, 7, -23.8, .68, 4, -1, GRAN, .4, .17); addBox(b, -16, 7, -2, .68, -23.8, -19.2, GRAN);
  addBox(b, 8, 21, -2, .35, -21.4, -19.4, 0xa9a399); for (const z of [-21.3, -19.5]) { addBox(d, 8, 21, 1.1, 1.16, z, z + .05, 0xb9bdbd); for (let i = 0; i < 8; i++) addBox(d, 8.2 + i * 1.8, 8.25 + i * 1.8, .35, 1.1, z, z + .05, 0xb9bdbd); }
  // Glazed way to the platforms.
  const X0 = -14.6, X1 = 1.7; addBox(b, X0, X1, -12, .7, 14, 28, GRAN);
  for (const e of [edge([X0, 14], [X0, 28], -1), edge([X0, 28], [X1, 28], -1), edge([X1, 28], [X1, 14], -1)]) curtain(L, e, 0, e.len, .7, 6, { step: 2, rows: 2, depth: 0, major: 2, frame: 0x8b7464, lit: (c, r) => !r && c % 3 === 1 });
  addBox(b, X0 - 1, X1 + 1, 6, 6.5, 14.6, 29, 0xb8bab7, 0, { bottom: true });
  // Low links that close the gaps between the three halls.
  for (const [x0, x1] of [[-36.4, -32], [23, 27.4]]) { addBox(b, x0, x1, -12, 6.2, 0, 11, PLASTER); addBox(b, x0 + 1.2, x1 - 1.2, .7, 3.4, -.08, .1, 0x6f878f, GLASS); }
  for (const x of [-66, -50, 34, 56]) { addBox(b, x - .12, x + .12, -1, 5.2, -23.12, -22.88, 0x5c6062); addBox(b, x - .5, x + .5, 5.2, 5.4, -23.3, -22.7, 0xe9e2ce, GLOW, { bottom: true }); }
  poles(L, [14, 17, 20], -26, 10);
  turn(L, -20.4);
}
