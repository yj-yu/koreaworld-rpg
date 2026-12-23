// Kangwon National University Hospital, Chuncheon: the long ward block, the outpatient wing, the south wing and a low parking deck.
// Plans follow the mapped footprints; which block is tall, the roof colours and the cars on the deck follow satellite
// imagery; elevations and storeys are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 1562, emissive: [.8, .74, .56], rough: .6, metal: .06 });
const IVORY = '#d6d0c3', PALE = '#e2dfd6', TAN = '#b39c80', BASE = '#8f897e', FRAME = '#6b757a', GLASS = '#48616e', DARK = '#36424a', ROOF = '#96988f', SHEET = '#8ba3ad', STEEL = '#b9bfc0', PAVE = '#aaa499';

/** Ring of walls over a clockwise plan (seen from above, z down): ribbon windows by bay and storey. */
function block(plan, floor, h, storeys, { hex = IVORY, bay = 7.2, band = PALE, lit = .24, glaze = () => false, parapet = 1.1, plain = () => false, pier = 0, roof = ROOF } = {}) {
  const fh = h / storeys;
  plan.forEach((p, e) => {
    const q = plan[(e + 1) % plan.length];
    K.face(p, q, floor, w => {
      const n = Math.max(1, Math.round(w / bay)), cw = w / n;
      K.q([0, -6, 0], [w, -6, 0], [w, .5, 0], [0, .5, 0], BASE);
      if (plain(e)) { for (let r = 0; r < storeys; r++) K.q([0, r * fh + (r ? 0 : .5), 0], [w, r * fh + (r ? 0 : .5), 0], [w, (r + 1) * fh, 0], [0, (r + 1) * fh, 0], hex, .97 + (r % 2) * .05); }
      else if (glaze(e)) K.curtain(w, h - .5, { base: .5, cols: Math.round(w / 2.4), rows: storeys * 2, lit: .3, glass: GLASS, frame: STEEL, fin: .14, tint: '#c6cdbd' });
      else for (let r = 0; r < storeys; r++) {
        const y0 = r * fh + (r ? 0 : .5), a0 = r * fh + (r ? fh * .3 : .75), a1 = (r + 1) * fh - fh * .19, y1 = (r + 1) * fh;
        K.q([0, y0, 0], [w, y0, 0], [w, a0, 0], [0, a0, 0], r ? hex : TAN, r % 2 ? 1 : .97); K.q([0, a1, 0], [w, a1, 0], [w, y1, 0], [0, y1, 0], r ? hex : TAN);
        K.q([0, a1, -.24], [w, a1, -.24], [w, a1, 0], [0, a1, 0], hex, .42); K.box(0, w, a0 - .09, a0, -.24, .08, band, 'st');
        for (let i = 0; i < n; i++) {
          const a = i * cw, c = a + cw, g = [[a + .45, a0, -.24], [c - .45, a0, -.24], [c - .45, a1, -.24], [a + .45, a1, -.24]];
          if (K.rng() < lit) K.glow(...g, '#cbbf9c', .42 + K.rng() * .3); else K.q(...g, GLASS, .75 + K.rng() * .5);
          for (const x of [a + cw * .5]) K.q([x - .045, a0, -.18], [x + .045, a0, -.18], [x + .045, a1, -.18], [x - .045, a1, -.18], FRAME);
          K.q([a - .45 * (i > 0), a0, 0], [a + .45, a0, 0], [a + .45, a1, 0], [a - .45 * (i > 0), a1, 0], r ? hex : TAN, .95); if (i === n - 1) K.q([c - .45, a0, 0], [c, a0, 0], [c, a1, 0], [c - .45, a1, 0], r ? hex : TAN, .95);
        }
      }
      if (pier) for (let i = 0; i <= n; i += pier) K.box(i * cw - .28, i * cw + .28, .5, h, 0, .26, band, 'sew');
      K.box(-.12, w + .12, h, h + parapet, -.3, .12, hex, 'ns'); K.box(-.2, w + .2, h + parapet, h + parapet + .16, -.4, .22, band, 'nst');
    });
  });
  K.prism(plan, floor + h + .1, floor + h + .15, roof, { sides: false });
}
const rect = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const plant = (x, y, z, w, h, d) => { K.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, '#a9aca6', 'nsewt'); for (let i = 0; i < 4; i++) K.box(x - w / 2 + .1, x + w / 2 - .1, y + h * (.18 + i * .19), y + h * (.26 + i * .19), z + d / 2, z + d / 2 + .05, '#666e70', 's'); K.cyl(x, z, y + h, y + h + .15, Math.min(w, d) * .3, Math.min(w, d) * .3, 10, '#525a5d'); };

// ward block, nine storeys: two long bars round a narrow roof well, glazed stair at the forecourt end
const HW = 35.1;
block([[18.2, 81], [45.6, 81], [46.6, 13.8], [19.4, 13.8]], 0, HW, 9, { lit: .3, pier: 2, bay: 5.6, hex: PALE, band: IVORY });
K.box(17.2, 18.6, 4, HW + 3.6, 62, 73, PALE, 'nswt'); K.face([17.18, 62.8], [17.18, 72.2], 4, w => K.curtain(w, HW - 2, { cols: 4, rows: 14, lit: .3, glass: '#40606f', frame: STEEL }));
K.q([29, HW + .2, 60], [36, HW + .2, 60], [36, HW + .2, 24], [29, HW + .2, 24], '#2f3a3f'); for (const [a, b, c, d] of [[28.6, 29, 24, 60], [36, 36.4, 24, 60], [28.6, 36.4, 23.6, 24], [28.6, 36.4, 60, 60.4]]) K.box(a, b, HW, HW + 1.3, c, d, PALE, 'nsewt');
K.box(37.4, 45.4, HW, HW + 2.6, 16, 58, PALE, 'nsew'); K.q([37.2, HW + 2.6, 58.2], [45.6, HW + 1.9, 58.2], [45.6, HW + 1.9, 15.8], [37.2, HW + 2.6, 15.8], '#5b7683'); for (let i = 0; i < 14; i++) K.box(37.3, 45.5, HW + 2.2, HW + 2.75, 17 + i * 3, 17.12 + i * 3, STEEL, 'nt');
K.box(21, 45, HW, HW + 4.4, 62, 78, PALE, 'nsew'); K.box(20.8, 45.2, HW + 4.4, HW + 4.6, 61.8, 78.2, SHEET, 'nsewt'); for (const [x, z] of [[24, 18], [24, 40]]) plant(x, HW + .15, z, 4.6, 2, 3.4);
K.face([21, 62], [21, 78], HW, w => K.sign('강원대학교병원', w / 2, 1.3, 1.9, .06, '#2d5f7f', { gap: .16, weight: .1 }));
K.face([21, 78], [45, 78], HW, w => K.sign('강원대학교병원', w / 2, 1.1, 2.4, .06, '#2d5f7f', { gap: .22, weight: .1 }));

// parking deck, two levels with open sides and marked bays with cars on the roof
{
  const y = 2.6, T = 8.4, plan = [[52.4, 95], [98, 94.6], [98, 79.6], [103.8, 79.6], [103.8, 60.6], [86.6, 60.6], [86.6, 10.6], [52.4, 10.6]];
  K.prism([[53, 94.4], [97.4, 94], [97.4, 79], [103.2, 79], [103.2, 61.2], [86, 61.2], [86, 11.2], [53, 11.2]], -6, T - .5, '#3e4345', { top: null });
  plan.forEach((p, e) => K.face(p, plan[(e + 1) % 8], y, w => { for (const [a, b] of [[-8.6, .9], [2.3, 3.9], [5.2, 6.9]]) { K.box(0, w, a, b, -.35, 0, '#c9c8c1', b > 6 ? 'nst' : 'st'); } const n = Math.max(1, Math.round(w / 7)); for (let i = 0; i <= n; i++) K.box(i * w / n - .25, i * w / n + .25, .9, 5.2, -.4, -.02, '#b9b8b1', 'sew'); }));
  K.prism(plan, T - .3, T, '#8b8f8e', { sides: false });
  const CAR = ['#d9dbda', '#c9cccd', '#3a3f43', '#e4e4e0', '#77828a', '#8f3a36', '#34495f'], car = (x, z) => { const c = CAR[Math.floor(K.rng() * CAR.length)]; K.box(x - 2.2, x + 2.2, T + .25, T + .85, z - .88, z + .88, c, 'nsewt'); K.box(x - 1.3, x + 1.1, T + .85, T + 1.4, z - .78, z + .78, '#2c353a', 'nsew'); K.box(x - 1.3, x + 1.1, T + 1.38, T + 1.42, z - .78, z + .78, c, 't'); };
  for (const x of [56, 66.5, 71.8, 82.4]) for (let i = 0; i < 27; i++) { const z = 14 + i * 2.7; if (z > 89 || (i % 4 === 3)) continue; K.q([x - 2.5, T + .02, z + 1.4], [x + 2.5, T + .02, z + 1.4], [x + 2.5, T + .02, z + 1.3], [x - 2.5, T + .02, z + 1.3], '#dfe1dc'); if (K.rng() < .46) car(x, z); }
  for (let i = 0; i < 6; i++) if (i !== 2) car(99.6, 63.5 + i * 2.7);
}

// outpatient wing: long bar and cross bar, five storeys
const O = -.3, HO = 20;
block([[-42.4, 8.4], [-17.6, 8.4], [-18, 75.1], [1.2, 75.2], [1.8, 9.6], [34.3, 9.7], [34.3, .2], [28.4, .2], [28.4, -5.4], [20.4, -5.4], [20.4, -17.9], [-42.4, -17.9]], O, HO, 5, { glaze: e => e === 0, plain: e => e === 5 || e === 6 || e === 7, lit: .28, roof: SHEET });
for (const [x, z] of [[-34, -10], [-26, -10], [-14, -9], [-6, -9], [8, -10], [-8, 30], [-8, 54]]) plant(x, O + HO + .15, z, 5, 1.9, 3.4);
K.prism(rect(-24, -12, -4, 7), O + HO, O + HO + 3.8, PALE, { top: ROOF });
// glazed link between the outpatient wing and the ward block
for (const [x0, x1, z0, z1, y0, y1] of [[1.4, 18.6, 40, 46, 4.2, 11.6]]) { for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z0], [x0, z0]]]) K.face(p, q, y0, w => K.curtain(w, y1 - y0, { cols: Math.round(w / 2), rows: 4, lit: .35, frame: STEEL })); K.box(x0, x1, y1, y1 + .4, z0 - .3, z1 + .3, PALE, 'nst'); K.box(x0, x1, y0 - .5, y0, z0 - .2, z1 + .2, PALE, 'nsb'); }
// south wing, four storeys
block([[-11.2, 155.2], [9, 154.4], [9, 142.8], [15.8, 142.6], [15.8, 134.6], [27, 134], [26, 94.2], [-13, 95.8]], -4.2, 16.4, 4, { hex: '#cdc4b4', band: TAN, plain: e => e === 1 || e === 3, lit: .22 });
for (const [x, z] of [[-4, 108], [6, 108], [16, 108], [-2, 128], [8, 128]]) plant(x, 12.35, z, 4.4, 1.8, 3.2);
K.prism(rect(-2, 12, 112, 122), 12.2, 15.6, PALE, { top: ROOF });

// main entrance on the forecourt: deep canopy, revolving drum, drive and planting
const G = -1.4;
K.box(-42, -18.1, -7, G, 8.5, 34, PAVE, 'swt'); K.box(-42.2, -18.1, G + 5, G + 5.7, 9, 24, PALE, 'nsewtb'); K.box(-42.3, -18, G + 5.7, G + 5.85, 8.9, 24.2, TAN, 'nswt');
for (const x of [-40.6, -33.2, -25.8]) for (const z of [14.5, 22.6]) { K.cyl(x, z, G, G + 5, .38, .38, 12, PALE, { cap: false }); K.cyl(x, z, G, G + .5, .52, .52, 12, BASE); }
for (let i = 0; i < 5; i++) for (const z of [12, 18.6]) K.glow([-39.4 + i * 4.4, G + 4.98, z], [-37.6 + i * 4.4, G + 4.98, z], [-37.6 + i * 4.4, G + 4.98, z + .4], [-39.4 + i * 4.4, G + 4.98, z + .4], '#fff2d4');
K.cyl(-30, 9.4, G, G + 3, 2, 2, 16, '#59717c', { cap: false }); K.cyl(-30, 9.4, G + 3, G + 3.35, 2.15, 2.15, 16, STEEL); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; K.box(-30 + Math.cos(a) * 2.02 - .05, -30 + Math.cos(a) * 2.02 + .05, G, G + 3, 9.4 + Math.sin(a) * 2.02 - .05, 9.4 + Math.sin(a) * 2.02 + .05, STEEL, 'nsew'); }
K.face([-42.2, 24.2], [-18, 24.2], G, w => K.sign('본관', w / 2, 5.12, .5, .02, '#2d5f7f', { gap: .3 }));
K.face([-18.05, 34], [-18.03, 62], O, w => { K.box(4, w - 4, -.2, 3.6, 0, 3.4, '#52646d', 'sew'); K.box(3.4, w - 3.4, 3.6, 4.1, 0, 4, PALE, 'sewtb'); K.box(8, w - 8, 4.1, 5.2, 3.4, 3.6, '#b23a34', 'nsewt'); K.sign('응급의료센터', w / 2, 4.28, .72, 3.64, '#ffffff', { glow: true, gap: .24 }); for (let i = 0; i < 5; i++) K.box(5 + i * 4, 5.14 + i * 4, -.2, 3.6, 3.4, 3.5, STEEL, 'sew'); });
for (const [a, e, z0, z1] of [[-41.4, -34, 27, 33.4], [-31, -23.6, 27, 33.4]]) { K.box(a, e, G, G + .45, z0, z1, '#b9b3a6', 'nsewt'); K.box(a + .3, e - .3, G + .45, G + .5, z0 + .3, z1 - .3, '#5f7d47', 't'); for (let i = 0; i < 5; i++) K.cyl(a + 1 + i * 1.35, z1 - 1, G + .4, G + 1.2, .6, .45, 7, i % 2 ? '#547240' : '#648049'); K.tree((a + e) / 2, G + .4, z0 + 2.4, 5.6, 1.7, { hex: '#557642' }); }
await K.save('hospital-kangwon-univ');
