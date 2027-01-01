// Gangwon provincial office, Chuncheon: the long white three-storey main building with projecting end blocks, a
// raised centre and rear wings, the lower link and the ribbed east annex. +Z faces the forecourt.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1957, emissive: [.8, .74, .56] });
const W = '#e4e3dd', W2 = '#cfcfc9', BASE = '#9a968d', GL = '#38464d', GREEN = '#5f9d7a', FR = '#c8ccca', F = .9, FH = 4.1, T = 14.2, PIT = '#6b7f8a';

/**
 * White wall from a to c with rows of recessed windows. pier > 0 adds ribs between the window columns.
 * Windows take the share ww of a bay and the band from sill to head of a storey.
 */
function wall(a, c, { y = F, cols, rows = 3, rh = FH, top = T, ww = .55, sill = .3, head = .22, e = .6, pier = 0, deep = 8, lit = .22, mull = 1, low = 0 }) {
  K.face(a, c, 0, w => {
    const L = w - 2 * e, cw = L / cols, d = -.24, X = i => e + i * cw;
    K.q([0, y - deep, 0], [w, y - deep, 0], [w, y, 0], [0, y, 0], BASE); K.q([0, y - .16, .07], [w, y - .16, .07], [w, y, .07], [0, y, .07], W2);
    for (let i = 0; i < low; i++) { const x = lerp(e, w - e, (i + .5) / low); K.q([x - .8, y - 2.6, .02], [x + .8, y - 2.6, .02], [x + .8, y - 1, .02], [x - .8, y - 1, .02], GL); }
    for (let i = 0; i <= cols; i++) { const l = i ? X(i - 1) + cw * (1 + ww) / 2 : 0, r = i < cols ? X(i) + cw * (1 - ww) / 2 : w; K.q([l, y, 0], [r, y, 0], [r, top, 0], [l, top, 0], W); if (pier) K.box((l + r) / 2 - .2, (l + r) / 2 + .2, y - 1, top, 0, pier, W, 'sewt'); }
    for (let i = 0; i < cols; i++) {
      const l = X(i) + cw * (1 - ww) / 2, r = l + cw * ww;
      for (let k = 0; k <= rows; k++) { const b = k ? y + (k - head) * rh : y, t = k < rows ? y + (k + sill) * rh : top; K.q([l, b, 0], [r, b, 0], [r, t, 0], [l, t, 0], W, .97); }
      for (let k = 0; k < rows; k++) {
        const b = y + (k + sill) * rh, t = y + (k + 1 - head) * rh, g = [[l, b, d], [r, b, d], [r, t, d], [l, t, d]];
        if (K.rng() < lit) K.glow(...g, '#b3a582', .45 + K.rng() * .35); else K.q(...g, GL, .8 + K.rng() * .45);
        K.q([l, b, d], [r, b, d], [r, b, .06], [l, b, .06], '#bfc2bf'); K.q([l, t, 0], [r, t, 0], [r, t, d], [l, t, d], W, .5); K.q([l, b, 0], [l, b, d], [l, t, d], [l, t, 0], W, .7); K.q([r, b, d], [r, b, 0], [r, t, 0], [r, t, d], W, .7);
        for (let m = 1; m <= mull; m++) { const x = lerp(l, r, m / (mull + 1)); K.q([x - .04, b, d + .05], [x + .04, b, d + .05], [x + .04, t, d + .05], [x - .04, t, d + .05], FR); }
      }
    }
  });
}
const blank = (a, c, y, t, deep = 8) => K.face(a, c, 0, w => { K.q([0, y - deep, 0], [w, y - deep, 0], [w, y, 0], [0, y, 0], BASE); K.q([0, y, 0], [w, y, 0], [w, t, 0], [0, t, 0], W); });
const roof = (x0, x1, z0, z1, y, edges = 'nsew', hex = GREEN) => { K.box(x0, x1, y - 1, y - .7, z0, z1, hex, 't'); const r = { s: [x0, x1, z1 - .3, z1, 'nt'], n: [x0, x1, z0, z0 + .3, 'st'], w: [x0, x0 + .3, z0, z1, 'et'], e: [x1 - .3, x1, z0, z1, 'wt'] }; for (const k of edges) K.box(r[k][0], r[k][1], y - .7, y + .02, r[k][2], r[k][3], W, r[k][4]); };
const shed = (x0, x1, z0, z1, y, h, hex = '#b9c3c8') => { const m = (z0 + z1) / 2; K.box(x0, x1, y, y + .8, z0, z1, W2, 'nsew'); K.q([x0, y + .8, z1], [x1, y + .8, z1], [x1, y + h, m], [x0, y + h, m], hex); K.q([x1, y + .8, z0], [x0, y + .8, z0], [x0, y + h, m], [x1, y + h, m], hex, .85); for (const x of [x0, x1]) { K.t([x, y + .8, z0], [x, y + .8, z1], [x, y + h, m], W2); } };

// front: ribbed end blocks, plain bars with small windows, the raised centre
const Z1 = 10.2, Z2 = 7.4, Z3 = 12, ZB = -10.4, U = [-39, -25, 3.2, 15.4, 42, 57.2];
for (const [a, c] of [[U[0], U[1]], [U[4], U[5]]]) wall([a, Z1], [c, Z1], { cols: 4, ww: .72, pier: .35, sill: .26, head: .24, mull: 2, low: a > 0 ? 4 : 0 });
wall([U[1], Z2], [U[2], Z2], { cols: 6, ww: .36, sill: .34, head: .26 }); wall([U[3], Z2], [U[4], Z2], { cols: 6, ww: .36, sill: .34, head: .26 });
blank([U[1], Z1], [U[1], Z2], F, T); blank([U[4], Z2], [U[4], Z1], F, T);
const TT = 17.8; wall([U[2], Z3], [U[3], Z3], { cols: 5, rows: 2, y: 5, rh: 5.3, top: TT, ww: .62, sill: .18, head: .16, deep: 1, mull: 1, lit: .35 });
blank([U[2], Z2 - .1], [U[2], Z3], F, TT); blank([U[3], Z3], [U[3], Z2 - .1], F, TT); blank([U[2], -3], [U[2], Z2 - .1], T - 1, TT, 0); blank([U[3], Z2 - .1], [U[3], -3], T - 1, TT, 0); blank([U[3], -3], [U[2], -3], T - 1, TT, 0); roof(U[2], U[3], -3, Z3, TT);
K.sign('강원특별자치도청', 9.3, 16.4, .95, Z3 + .05, '#39546a', { weight: .11, gap: .18 });
// ground floor of the centre: glazed doors under a deep porch with steps
K.q([U[2], 0, Z3 - .05], [U[3], 0, Z3 - .05], [U[3], 4, Z3 - .05], [U[2], 4, Z3 - .05], W, .9);
for (let i = 0; i < 8; i++) K.glow([4.4 + i * 1.23, 1, Z3], [5.5 + i * 1.23, 1, Z3], [5.5 + i * 1.23, 3.7, Z3], [4.4 + i * 1.23, 3.7, Z3], '#c4b48e', .5 + K.rng() * .2);
K.box(2.8, 15.8, 4.3, 5.1, Z3, Z3 + 4.6, W, 'sewtb'); for (const x of [3.6, 7.4, 11.2, 15]) K.box(x - .35, x + .35, .85, 4.3, Z3 + 3.5, Z3 + 4.2, W2, 'nsew');
K.box(2.8, 15.8, -3, .88, Z3, Z3 + 4.6, '#b3aea4', 'sewt'); K.steps(3.4, 15.2, 0, .88, Z3 + 4.6, Z3 + 6.4, '#b9b4aa', { n: 5, cheek: .4, skirt: 2.5 });

// sides, back and rear wings
wall([U[0], ZB], [U[0], Z1], { cols: 5, ww: .5 }); wall([U[5], Z1], [U[5], 2], { cols: 2, ww: .5 });
wall([-9.8, ZB], [-20.6, ZB], { cols: 3 }); wall([38, ZB], [1.4, ZB], { cols: 10, ww: .5 });
wall([-20.6, ZB], [-20.6, -24.4], { cols: 4 }); wall([-20.6, -24.4], [-40, -20], { cols: 5 }); wall([-40, -20], [U[0], ZB], { cols: 3 });
wall([1.4, -14], [1.4, -31.6], { cols: 5, rows: 3, rh: 3.7, top: 12.6 }); wall([1.4, -31.6], [-11, -31], { cols: 3, rh: 3.7, top: 12.6 }); wall([-11, -31], [-9.8, -14], { cols: 5, rh: 3.7, top: 12.6 }); blank([-9.8, -14], [-9.8, ZB], F, 12.6); blank([1.4, ZB], [1.4, -14], F, 12.6);
wall([38, -24], [38, ZB], { cols: 4 }); wall([47.4, -24], [38, -24], { cols: 3 }); wall([56.4, -25.2], [47.4, -25.2], { cols: 3, rh: 3.7, top: 12.6 }); wall([56.8, -7], [56.4, -25.2], { cols: 5, rh: 3.7, top: 12.6 }); blank([57.2, 2], [56.8, -7], F, 12.6);
roof(U[0], U[5], ZB, Z2, T, 'ew'); K.box(U[0], U[1], T - 1, T - .7, Z2, Z1, GREEN, 't'); K.box(U[4], U[5], T - 1, T - .7, Z2, Z1, GREEN, 't'); for (const [a, c, z] of [[U[0], U[1], Z1], [U[1], U[2], Z2], [U[3], U[4], Z2], [U[4], U[5], Z1]]) K.box(a, c, T - .7, T + .02, z - .3, z, W, 'nt'); for (const [a, c] of [[-20.6, -9.8], [-9.8, 38]]) K.box(a, c, T - .7, T + .02, ZB, ZB + .3, W, 'st');
K.prism([[-40, -20], [-20.6, -24.4], [-20.6, ZB], [U[0], ZB]], T - 1, T - .7, GREEN, { sides: false }); K.box(-20.9, -20.6, T - .7, T, -24.4, ZB, W, 'wt'); shed(-37, -23, -19, -12, T - .7, 2.4); K.box(-39, -34, T - .7, T + 1.6, -13, -9, W);
roof(-10.6, 1.4, -31.2, ZB, 12.6); roof(38, 47.4, -24, ZB, T, 'nsw'); for (const x of [40, 43.4]) K.cyl(x, -20, T - .7, T + 1, 1.1, 1.1, 10, '#d5d8d6');
K.in(51.9, 0, 0, 0, () => { const n = 6, r = 4.7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, p = t => [Math.cos(t) * r, 12.2 + Math.sin(t) * 2.4]; const [x0, y0] = p(a), [x1, y1] = p(b); K.q([x0, y0, -7], [x0, y0, -25.3], [x1, y1, -25.3], [x1, y1, -7], '#aebdc6', .9 + (i % 2) * .12); K.t([0, 12.2, -25.3], [x1, y1, -25.3], [x0, y0, -25.3], W2); K.t([0, 12.2, -7], [x0, y0, -7], [x1, y1, -7], W2); } });
shed(22, 37, -8.6, -2.2, T - .7, 2.2, '#aeb7ba'); K.box(43, 48, T - .7, T + 1.4, 0, 5, W2);

// low link with a green deck, then the annex with full-height ribs and a planted roof
wall([57.2, .1], [79.6, .1], { cols: 7, rows: 2, y: 1, rh: 3.7, top: 9.6, ww: .7, e: .3, low: 5 }); wall([79.6, -4.6], [57.2, -4.6], { cols: 7, rows: 2, y: 1, rh: 3.7, top: 9.6, ww: .7, e: .3 }); roof(57.2, 79.6, -4.6, .1, 9.6, 'ns');
{
  const y = -5.6, H = 10.2, o = { y, top: H, rh: 3.75, rows: 4 }, x0 = 79.6, x1 = 136, z0 = -11.2, z1 = 9.4;
  wall([x0, z1], [x1, z1], { ...o, cols: 13, ww: .82, pier: .55, sill: .34, head: .2, e: .3, lit: .3 }); wall([x1, z1], [x1, z0], { ...o, cols: 5 }); wall([x1, z0], [x0, z0], { ...o, cols: 13, ww: .6 }); wall([x0, z0], [x0, z1], { ...o, cols: 5 });
  roof(x0, x1, z0, z1, H, 'nsew', '#a08d78'); for (const [a, b, c, d] of [[81, -4, 90, 7], [93, -10, 104, -5], [92, 1, 103, 7]]) K.box(a, c, H - .7, H - .25, b, d, '#7a7a4c', 'nsewt'); for (const [x, z] of [[95, -3], [86, -7], [101, 3]]) K.cyl(x, z, H - .7, H + 1.3, .9, .3, 6, '#5a7442');
  for (let i = 0; i < 5; i++) { const a = -10.8 + i * 2.2; K.q([107, H + 1.2, a + 2], [127, H + 1.2, a + 2], [127, H + 2, a], [107, H + 2, a], PIT, 1 + (i % 2) * .1); K.q([127, H + 1.1, a], [107, H + 1.1, a], [107, H + 2, a], [127, H + 2, a], '#8f979a'); } for (const x of [107.4, 126.6]) for (const z of [-10.4, 0]) K.box(x - .1, x + .1, H - .7, H + 1.6, z - .1, z + .1, FR, 'nsew'); for (let i = 0; i < 3; i++) K.box(110 + i * 4, 112.6 + i * 4, H - .7, H + 1, 3, 5.4, '#d4d7d5');
  K.box(104.5, 116.5, -7, -1.4, z1, 17.2, W2, 'sew'); K.box(104.5, 116.5, -1.5, -1.4, z1, 17.2, GREEN, 't'); K.box(103.6, 117.4, -2.2, -1.5, z1, 18, W, 'sew'); for (let i = 0; i < 6; i++) K.glow([105.4 + i * 1.75, -6.6, 17.24], [107 + i * 1.75, -6.6, 17.24], [107 + i * 1.75, -2.8, 17.24], [105.4 + i * 1.75, -2.8, 17.24], '#bfc3ae', .42);
}
// planting beds along the front
for (const [a, c] of [[-37, -26.5], [-24, 1.4], [17, 40.5], [43.5, 55]]) { const z = a < -30 || a > 42 ? Z1 : Z2; K.box(a, c, -4.5, .25, z + .6, z + 3.4, '#8d8576', 'sewt'); K.box(a + .3, c - .3, .25, .95, z + .9, z + 3.1, '#5d7646', 'nsewt'); }
for (const [x, h] of [[-20, 6], [-9, 5.4], [23, 6.2], [35, 5.6]]) K.tree(x, .2, Z2 + 2, h, 1.5, { pine: true, hex: '#44603c' });
await K.save('civic-gangwon-office');
