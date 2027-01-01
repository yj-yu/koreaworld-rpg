// Chuncheon Bioindustry Foundation: the riverside campus on Soyanggang-ro, three white laboratory blocks in a row
// parallel to the river road. +Z looks south-east over the inner car park; the river road runs along -Z.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 4132, emissive: [.92, .9, .78], rough: .62 });
const W = '#e6e6e1', W2 = '#d3d5d2', BASE = '#8f9492', GL = '#3b4e58', BLUE = '#2f55a6', GREEN = '#6f9f7f', TEAL = '#6fb0b4', DECK = '#8b9390', FR = '#c9cdcc';

/** White wall with ribbon windows: one strip of panes per storey, split by thin mullions. */
function ribbon(p, q, y0, y1, { n = 5, cell = 2.4, e = 1, deep = 9, lit = .24, sill = .3, head = .2, low = 0, hex = W } = {}) {
  K.face(p, q, 0, w => {
    const rh = (y1 - y0 - .9) / n, L = w - 2 * e, m = Math.max(1, Math.round(L / cell));
    K.q([0, y0 - deep, 0], [w, y0 - deep, 0], [w, y0, 0], [0, y0, 0], BASE, .95);
    for (let i = 0; i < low; i++) { const a = lerp(e, w - e, (i + .15) / low), c = lerp(e, w - e, (i + .85) / low); K.q([a, y0 - 3.1, .03], [c, y0 - 3.1, .03], [c, y0 - .7, .03], [a, y0 - .7, .03], '#39454b', .8 + K.rng() * .4); }
    K.q([0, y0, 0], [e, y0, 0], [e, y1, 0], [0, y1, 0], hex); K.q([w - e, y0, 0], [w, y0, 0], [w, y1, 0], [w - e, y1, 0], hex);
    for (let r = 0; r <= n; r++) { const b = r ? y0 + (r - head) * rh : y0, t = r < n ? y0 + (r + sill) * rh : y1; K.q([e, b, 0], [w - e, b, 0], [w - e, t, 0], [e, t, 0], hex, r % 2 ? .97 : 1.02); }
    for (let r = 0; r < n; r++) {
      const b = y0 + (r + sill) * rh, t = y0 + (r + 1 - head) * rh, d = -.22;
      K.q([e, b, d], [w - e, b, d], [w - e, b, .06], [e, b, .06], '#c3c7c6'); K.q([e, t, 0], [w - e, t, 0], [w - e, t, d], [e, t, d], hex, .5);
      for (let i = 0; i < m; i++) { const a = e + i * L / m, c = e + (i + 1) * L / m, g = [[a, b, d], [c, b, d], [c, t, d], [a, t, d]]; if (K.rng() < lit) K.glow(...g, '#b3b093', .42 + K.rng() * .3); else K.q(...g, GL, .8 + K.rng() * .45); K.q([a - .04, b, d + .06], [a + .04, b, d + .06], [a + .04, t, d + .06], [a - .04, t, d + .06], FR); }
    }
  });
}
const plain = (p, q, y0, y1, deep = 9, hex = W) => K.face(p, q, 0, w => { K.q([0, y0 - deep, 0], [w, y0 - deep, 0], [w, y0, 0], [0, y0, 0], BASE, .95); K.q([0, y0, 0], [w, y0, 0], [w, y1, 0], [0, y1, 0], hex); });
const punched = (p, q, y0, y1, cols, rows, deep = 9) => K.face(p, q, y0, w => { K.q([0, -deep, 0], [w, -deep, 0], [w, 0, 0], [0, 0, 0], BASE, .95); K.windows(w, y1 - y0, { cols, rows, hex: W, winW: .5, sill: .34, head: .22, depth: .22, glass: GL, bar: false, mull: 1, base: 0 }); });
/** Deck behind a parapet. */
function deck(x0, x1, z0, z1, y, hex, p = .9) { K.box(x0, x1, y - 1, y - p, z0, z1, hex, 't'); for (const [a, b, c, d, f] of [[x0, x1, z1 - .3, z1, 'nt'], [x0, x1, z0, z0 + .3, 'st'], [x0, x0 + .3, z0, z1, 'et'], [x1 - .3, x1, z0, z1, 'wt']]) K.box(a, b, y - p, y + .02, c, d, W2, f); }
const solar = (x0, x1, z0, z1, y, n) => { for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + .72) / n); K.q([x0, y + .3, c], [x1, y + .3, c], [x1, y + 1, a], [x0, y + 1, a], '#39495b', 1 + (i % 2) * .1); K.q([x1, y + .2, a], [x0, y + .2, a], [x0, y + 1, a], [x1, y + 1, a], '#8f979a', .8); } };
const gable = (x0, x1, z0, z1, y, h, hex) => { const m = (z0 + z1) / 2, n = Math.round((x1 - x0) / 2.2); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), c = lerp(x0, x1, (i + 1) / n); K.q([a, y, z1], [c, y, z1], [c, y + h, m], [a, y + h, m], hex, 1 + (i % 2) * .06); K.q([c, y, z0], [a, y, z0], [a, y + h, m], [c, y + h, m], hex, .8 + (i % 2) * .05); } for (const x of [x0, x1]) K.t([x, y, z0], [x, y, z1], [x, y + h, m], W2, .9); };
const plant = (x, z, y, w = 2.6, h = 1.8) => K.box(x, x + w, y, y + h, z, z + 2, '#c4cac8');
/** Glazed entrance under a thin canopy on a wall at z. */
function entrance(x0, x1, z, y, s = 1) {
  K.in((x0 + x1) / 2, y, z, s > 0 ? 0 : Math.PI, () => { const w = (x1 - x0) / 2; K.box(-w, w, -1.5, .06, 0, 5, '#aeb0ab', 'sewt'); K.box(-w, w, 3.5, 3.95, 0, 4.6, W2, 'sewtb'); for (const e of [-w + .4, w - .4]) K.box(e - .18, e + .18, 0, 3.5, 3.9, 4.26, FR, 'nsew'); const n = Math.round(w * 1.4); for (let i = 0; i < n; i++) { const a = lerp(-w + .8, w - .8, i / n), c = lerp(-w + .8, w - .8, (i + 1) / n); K.glow([a + .05, .1, .1], [c - .05, .1, .1], [c - .05, 3.2, .1], [a + .05, 3.2, .1], '#c3c9b4', .45 + K.rng() * .2); } });
}

// west block: tall bar on the river side, lower laboratory wing with the teal deck in front of it
{
  const y = 2, T = 21.5, L = 17;
  ribbon([-28.8, -42], [-102.6, -45.4], y, T, { n: 5, cell: 3.1, low: 12 }); ribbon([-102.6, -45.4], [-103.3, -17.3], y, T, { n: 5, cell: 3.2, e: 3 }); plain([-103.3, -17.3], [-28.8, -17.3], L - 1, T, 0, W); plain([-28.8, -17.3], [-28.8, -42], y, T);
  deck(-103, -28.8, -40.6, -17.3, T, DECK); K.q([-103, T - .9, -40.6], [-28.8, T - .9, -40.6], [-28.8, T - 1.6, -42], [-102.6, T - 1.6, -45.4], '#5e7683'); K.box(-103, -28.8, T - .9, T, -40.9, -40.6, W2, 'nst');
  gable(-97, -64.5, -39, -20, T - .1, 1.5, BLUE); solar(-61, -40, -39.5, -31, T - .9, 4); solar(-61, -40, -29, -19, T - .9, 4); plant(-101.5, -22, T - .9, 3); plant(-101.5, -26, T - .9);
  K.box(-37.2, -28.6, T - .9, T + 3, -26, -16.6, W, 'nsew'); deck(-37.2, -28.6, -26, -16.6, T + 3, GREEN);
  punched([-69.4, 13], [-17.6, 13.9], y, L, 15, 4); ribbon([-17.6, 13.9], [-17, -9], y, L, { n: 4, cell: 3 }); plain([-69.4, 9], [-69.4, 13], y, L); plain([-69.4, -17.3], [-69.4, 9.6], 12, L, 0); plain([-17, -9], [-16.8, -33], y, L - 1.5); plain([-16.8, -33], [-28.8, -33], y, L - 1.5);
  K.q([-69.4, L - .9, 13], [-17.6, L - .9, 13.9], [-17.3, L - .9, -17.3], [-69.4, L - .9, -17.3], TEAL); K.box(-69.4, -17.6, L - .9, L + .02, 12.9, 13.2, W2, 'nst'); K.box(-17.6, -17.2, L - .9, L + .02, -9, 13.8, W2, 'ewt'); K.box(-69.6, -69.2, L - .9, L + .02, -17.3, 13, W2, 'ewt');
  K.box(-28.8, -16.8, L - 2, L - 1.5, -33, -9, W, 's'); gable(-28.6, -16.9, -32.8, -9.2, L - 1.5, .9, BLUE);
  solar(-46, -20, 1, 11, L - .9, 4); for (const [x, z, w] of [[-66, -12, 4], [-61, -7, 3], [-48, -13, 3.4], [-43, -8, 4], [-37, -13, 3.4], [-36, -7, 2.8], [-64, 4, 2.6]]) plant(x, z, L - .9, w, 2.2); K.cyl(-57, 6, L - .9, L + 1, 1.2, 1.2, 10, '#d9dcda');
  const X = -108.5, H = 13; punched([X, 1], [-97, 6.8], y, H, 4, 3); punched([-97, 6.8], [-69.4, 9.6], y, H, 8, 3); plain([X, -15.5], [X, 1], y, H); plain([-103.3, -15.5], [X, -15.5], y, H);
  K.prism([[-103.3, -17.3], [-69.4, -17.3], [-69.4, 9.6], [-97, 6.8], [X, 1], [X, -15.5]], H - 1, H - .3, DECK, { sides: false }); solar(-103, -71, -14, 1, H - .3, 6);
  entrance(-56, -46, 13.2, y - .1);
}
// middle block: long bar with five window bands, stair tower at its west end
{
  const T = 19.6, x0 = -8.4, x1 = 53.5, z0 = -4, z1 = 13.7;
  ribbon([x0 + 9, z1], [x1, z1], 0, T, { n: 5, cell: 2.3, e: .8 }); ribbon([x1, z0], [x0 + 9, z0], 0, T, { n: 5, cell: 2.6, e: .8, low: 11 }); plain([x1, z1], [x1, z0], 0, T);
  K.box(x0 - 3.5, x0 + 9, 0, T + 2.4, z0, z1 + .4, W, 'nsew'); K.box(x0 - 3.5, x0 + 9, -9, 0, z0, z1 + .4, BASE, 'nsew'); deck(x0 - 3.5, x0 + 9, z0, z1 + .4, T + 2.4, DECK); K.box(x0 - .6, x0 + 5, T + 1.5, T + 4.4, 6, 11.6, W2);
  K.in(0, 0, 0, 0, () => { for (let r = 0; r < 5; r++) for (const [a, c] of [[-10.6, -9.2], [-3.2, -.4]]) K.glow([a, 2 + r * 3.7, z1 + .44], [c, 2 + r * 3.7, z1 + .44], [c, 3.9 + r * 3.7, z1 + .44], [a, 3.9 + r * 3.7, z1 + .44], '#9fa89c', .4); });
  deck(x0 + 9, x1, z0, z1, T, DECK); gable(27, x1 - .3, z0 + .3, z1 - .3, T, 1.6, BLUE); solar(3, 25, z0 + 1, 7, T - .9, 5); plant(5, 9.5, T - .9, 5); plant(14, 9.4, T - .9, 3); plant(21, 9.6, T - .9, 3);
  entrance(10.5, 21.5, z1, 0); K.sign('춘천바이오산업진흥원', 17, 18.35, .95, z1 + .06, '#2f5f8f', { weight: .12, gap: .2 }); K.in(24, 0, z0, Math.PI, () => K.sign('춘천바이오산업진흥원', 0, 18.3, 1.05, .06, '#2f5f8f', { weight: .12, gap: .2 }));
  K.box(x1, 60.4, -9, 15, 0, 6, W, 'ns'); K.box(x1, 60.4, 14.9, 15, 0, 6, GREEN, 't');
}
// east block: stepped bars with green decks
{
  const y = -3, A = 18.5, B = 14.8, C = 16;
  ribbon([96, -2.6], [60, -2.6], y, A, { n: 5, cell: 2.8, e: 1.2, low: 6, deep: 7 }); plain([96, 12.5], [96, -2.6], y, A, 7); plain([60, -2.6], [60, 12.5], y, A, 7); plain([60, 12.5], [96, 12.5], B - 1, A, 0); deck(60, 96, -2.6, 12.5, A, GREEN); solar(62, 90, -1.5, 4, A - .9, 3); solar(64, 80, 6, 11, A - .9, 2); plant(88, 7, A - .9);
  ribbon([96, 33], [96, 12.5], y, B, { n: 4, cell: 2.8, e: 1.2, deep: 7 }); punched([82.6, 33], [96, 33], y, B, 4, 4, 7); ribbon([60, 12.5], [60, 34], y, B, { n: 4, cell: 2.8, e: 1.2, deep: 5 }); K.q([60, B - .9, 33.5], [96, B - .9, 33.5], [96, B - .9, 12.5], [60, B - .9, 12.5], GREEN); K.box(95.7, 96, B - .9, B, 12.5, 33, W2, 'ewt'); K.box(82.6, 96, B - .9, B, 32.7, 33, W2, 'nst'); K.box(60, 60.3, B - .9, B, 12.5, 34, W2, 'ewt'); solar(64, 93, 14.5, 25, B - .9, 5); plant(88, 28, B - .9, 4);
  ribbon([60, 34], [60, 50.9], y, C, { n: 4, cell: 2.8, e: 2, deep: 5 }); punched([60, 50.9], [82.6, 50.9], y, C, 7, 4, 7); punched([82.6, 50.9], [82.6, 33.5], y, C, 5, 4, 7); plain([82.6, 33.5], [60, 33.5], B - 1, C, 0); deck(60, 82.6, 33.5, 50.9, C, GREEN); solar(63, 78, 35.5, 49, C - .9, 5);
  entrance(66, 74, 50.9, y);
}
await K.save('tech-chuncheon-bio');
