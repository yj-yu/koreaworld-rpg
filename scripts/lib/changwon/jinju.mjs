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

// Plan from an aerial view (viewed only): the hall and both gabled wings share one line turned 19.5 degrees; heights and facades are estimated.
export function jinju(L) {
  const { b, d } = L;
  hall(L, -41, 14.5, -19.8, 8.2, 10.6, { bay: 5.55, ends: [1, 1], lit: 1 });
  paljak(L, { cx: -13.3, cz: -5.8, ex: 30.5, ez: 17, gx: 24.6, vg: .4, y0: 10.5, y1: 20.2, lift: 1.4, bx: 27.9, bz: 14.3, yb: 11.2, nu: 16, step: 1.05, ridgeW: .75, ridgeH: 1.1 });
  hall(L, -82.7, -44.9, -10.3, 5.9, 6.6, { bay: 5.4, ends: [1, 0], lit: 1 });
  paljak(L, { cx: -63.8, cz: -2.2, ex: 20.8, ez: 10.2, gx: 20.3, vg: .06, y0: 6.6, y1: 12.4, lift: .35, bx: 18.9, bz: 8.2, yb: 7.2, nu: 12, step: 1.15, ridgeW: .55, ridgeH: .75 });
  hall(L, 19.8, 57.2, -9.4, 6.7, 6.6, { bay: 5.35, ends: [0, 1], lit: 1 });
  paljak(L, { cx: 38.6, cz: -1.35, ex: 20.8, ez: 10.1, gx: 20.3, vg: .06, y0: 6.6, y1: 12.4, lift: .35, bx: 18.6, bz: 8.1, yb: 7.2, nu: 12, step: 1.15, ridgeW: .55, ridgeH: .75 });
  // Way in: blank name board, low glazed porch, stair and ramp toward the station square.
  const C = -13.25, F = -19.8;
  addBox(b, C - 6, C + 6, 7.55, 9.35, F - 1.5, F - 1.3, 0xc9bd9c); addBox(b, C - 5.7, C + 5.7, 7.8, 9.1, F - 1.56, F - 1.4, 0x34383a); addBox(b, C - 5.3, C + 5.3, 7.62, 7.72, F - 1.66, F - 1.56, 0xe9e2ce, GLOW, { bottom: true });
  addBox(b, C - 9.5, C + 9.5, 4.2, 4.6, F - 5.6, F - .2, 0xc6c4bd, 0, { bottom: true }); for (const x of [-8.9, -3, 3, 8.9]) addBox(b, C + x - .2, C + x + .2, -1, 4.2, F - 5.2, F - 4.8, 0x7b7f80); addBox(b, C - 9, C + 9, 4.14, 4.19, F - 4.9, F - 4.7, 0xe9e2ce, GLOW, { bottom: true });
  addBox(b, C - 8, C + 8, .7, 3.9, F - 2.4, F - .2, 0x6f878f, GLASS); for (let i = 0; i <= 8; i++) addBox(d, C - 8.05 + i * 2, C - 7.95 + i * 2, .7, 3.9, F - 2.5, F - 2.35, 0xb5b9b9);
  steps(b, C - 11.5, C + 11.5, F - 5.8, .68, 4, -1, GRAN, .4, .17); addBox(b, C - 11.5, C + 11.5, -2, .68, F - 5.8, F - 1.2, GRAN);
  addBox(b, C + 12.5, C + 25.5, -2, .35, F - 3.4, F - 1.4, 0xa9a399); for (const z of [F - 3.3, F - 1.5]) { addBox(d, C + 12.5, C + 25.5, 1.1, 1.16, z, z + .05, 0xb9bdbd); for (let i = 0; i < 8; i++) addBox(d, C + 12.7 + i * 1.8, C + 12.75 + i * 1.8, .35, 1.1, z, z + .05, 0xb9bdbd); }
  // Glazed way to the platforms and the pale canopies along the track side.
  const X0 = -17.4, X1 = -6.6; addBox(b, X0, X1, -12, .7, 8.2, 21, GRAN);
  for (const e of [edge([X0, 8.2], [X0, 21], -1), edge([X0, 21], [X1, 21], -1), edge([X1, 21], [X1, 8.2], -1)]) curtain(L, e, 0, e.len, .7, 6, { step: 2, rows: 2, depth: 0, major: 2, frame: 0x8b7464, lit: (c, r) => !r && c % 3 === 1 });
  addBox(b, X0 - .6, X1 + .6, 6, 6.4, 8.6, 21.8, 0x6c7678, 0, { bottom: true });
  for (const [x0, x1, n] of [[-41, -21, 7], [-3.6, 16.6, 7]]) { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { addBox(b, x0 + i * w + .15, x0 + (i + 1) * w - .15, 4.3, 4.5, 10.6, 14, 0xd6d6d0, 0, { bottom: true }); addBox(b, x0 + i * w - .1, x0 + i * w + .1, -1, 4.3, 13.4, 13.6, 0x7b7f80); } addBox(b, x0, x1, 4.1, 4.3, 13.3, 13.7, 0x8d9292); }
  // Low links that close the gaps between the three halls.
  for (const [x0, x1] of [[-44.9, -41], [14.5, 19.8]]) { addBox(b, x0, x1, -12, 6.2, -7, 4, PLASTER); addBox(b, x0 + 1, x1 - 1, .7, 3.4, -7.08, -6.9, 0x6f878f, GLASS); }
  for (const x of [-72, -56, 28, 48]) { addBox(b, x - .12, x + .12, -1, 5.2, -23.12, -22.88, 0x5c6062); addBox(b, x - .5, x + .5, 5.2, 5.4, -23.3, -22.7, 0xe9e2ce, GLOW, { bottom: true }); }
  poles(L, [6, 9, 12], -28, 10);
  turn(L, -19.5);
}
