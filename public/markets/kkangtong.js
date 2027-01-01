// East-facing yubu shop, wall 42 of busankkangtong. Dimensions, hours and
// game price are estimates. Local +x runs north towards the dining entrance.
import { lane } from './port-lane.js';
const steel = 0xa6a6a1, dark = 0x302f31, white = 0xece9de, blue = 0x354c67;
export const site = {
  id: 'market-kkangtong', x: 180807.3, z: 273432.3, yaw: 87 * Math.PI / 180,
  sheets: ['shop', 'backs', 'sides', 'cooked'], hours: [10, 20],
  build(p, open) {
    const { box, sign, tray, face } = p, lamp = { lit: 1 };
    // Overhanging striped valance, pale metal panels and dark upper windows.
    box(0, 0, .29, 6.1, 5.6, .3, dark);
    for (let i = -3; i <= 3; i++) {
      box(i * .87, 3.66, .47, .84, 1.88, .09, i % 2 ? 0x425b72 : 0x51647b);
      box(i * .87, 2.42, .6, .867, 1.21, .32, 0xb9c7c6);
    }
    for (let i = 0; i < 34; i++) {
      const a = i * .18 - 3.06, c = i % 2 ? 0xc1a472 : blue;
      face([a,3.64,1.22],[a+.18,3.64,1.22],[a+.18,3.94,.49],[a,3.94,.49],c);
      box(a + .09, 3.33, 1.21, .18, .32, .05, c);
    }
    face([-3.06,3.33,.5],[3.06,3.33,.5],[3.06,3.33,1.21],[-3.06,3.33,1.21],0xa8b5b7);
    box(0, 3.3, 1.21, 6.14, .04, .07, steel);
    for (let i = -3; i <= 3; i++) box(i * .92, 3.24, 1.12, .17, .04, .11, white, lamp);
    sign('깡통골목할매', -2.23, 2.91, .86, 1.63, .47, '#27272a', '#fff8df', { face: 3 });
    sign('유부전골', -.77, 2.91, .86, 1.31, .47, '#27272a', '#ffc328', { face: 13 });
    sign('부산 중구 부평3길 29', .62, 2.91, .86, 1.47, .47, '#27272a', '#bde9e1');
    box(0, 2.48, 1, 6.1, .045, .37, white, lamp);
    for (const a of [-2.97, .48, 2.96]) box(a, 0, .9, .1, 2.5, .16, steel);
    const P = p.next(-1.15, .45);
    P.shop('pot', '깡통골목할매유부전골', 'noodle', 'food',
      { menu: ['유부전골 한 그릇', 6000, 6, 'bowl', '유부 속 당면에 따뜻한 국물이 배었어요'] }, 3.14);
    if (!open) {
      box(0, 0, 1.04, 6, 2.48, .08, steel, { cell: 'shutter' });
      p.solid(0, 1, 6, .12, 2.48);
      return;
    }
    // Service window and the recessed dining bay to its right.
    box(-1.25, 0, .46, 3.42, 2.17, .09, dark, { cell: 'back-kitchen', lit: .36 });
    box(1.74, 0, .46, 2.39, 2.44, .09, 0x867567, { cell: 'back-noodle-room', tint: [.45,.46,.47], lit: .2 });
    box(2.52, .07, .74, .66, .73, .37, 0xd7d8d2);
    box(2.52, .8, .74, .7, .06, .4, steel);
    box(2.52, .86, .7, .59, .25, .26, 0x637276);
    for (let i = 0; i < 3; i++) box(2.52, .16 + .2*i, .937, .46, .021, .028, dark);
    for (let i = 0; i < 4; i++) {
      box(1.88, .17 + i*.48, .56, .055, .44, .05, 0x4e453f);
      box(1.57, .13 + i*.48, .56, .66, .039, .07, 0x4e453f);
    }
    for (const f of [.6, .85, 1.1]) box(1.73, 2.4, f, 2.23, .036, .05, white, lamp);
    for (const a of [.68, 2.61]) {
      box(a, 0, .95, .044, 2.42, .09, steel);
      box(a + .06, .85, 1.03, .025, .41, .04, dark);
    }
    box(1.7, .015, 1.32, 1.18, .025, .44, 0x922d24);
    box(1.7, .04, 1.01, 2.43, .055, .14, 0xc6b699);
    for (const [i, item] of ['photo-pancake', 'photo-tteok', 'photo-croquette'].entries())
      box(-2.35 + i * 1.1, 2.14, 1.04, 1.07, .28, .05, dark, { cell: item, lit: .64 });
    box(-1.25, 0, 1.18, 3.4, .95, .48, dark);
    box(-1.25, .95, 1.19, 3.52, .06, .56, steel);
    sign('유 부 전 골', -1.2, .59, 1.435, 3.14, .55, '#302f31', '#c48443');
    for (let i = 0; i < 4; i++) {
      const a = -2.49 + .78 * i;
      box(a, 1.01, 1.19, .71, .07, .48, 0x656361);
      tray(['dumpling', 'fishcake', 'noodles', 'soup-red'][i], a, 1.08, 1.19, .67, .44);
    }
    // Two thin prep tables, steel legs, containers, red pail and portable cylinder.
    for (const a of [-2.16, -.64]) {
      box(a, .735, 1.68, 1.49, .04, .46, steel);
      for (const u of [-.7, .7]) for (const v of [1.5, 1.86]) box(a + u, 0, v, .035, .74, .035, 0x747578);
    }
    box(-.62, .17, 1.68, 1.4, .035, .4, steel);
    for (let i = 0; i < 12; i++) {
      const edge = (j, r, h) => [-.96 + r * Math.cos(j * Math.PI / 6), h, 1.65 + r * Math.sin(j * Math.PI / 6)];
      face(edge(i,.125,.21), edge(i,.16,.53), edge(i+1,.16,.53), edge(i+1,.125,.21), 0xa6172d);
    }
    // Centre stool at the end of the prep table.
    box(-1.15, 0, 1.95, .08, .41, .08, dark);
    box(-1.15, .41, 1.95, .32, .045, .29, 0x8f2822);
    for (const a of [-2.68, -2.33, -.26, .09]) {
      box(a, .01, 2.02, .31, .36, .27, 0xd8e3ea);
      box(a - .07, .37, 2.02, .06, .04, .065, 0xb02728);
      box(a + .046, .37, 2.02, .11, .035, .035, steel);
    }
    for (const a of [-2.62, -2.09, -1.57]) {
      box(a, .775, 1.68, .43, .095, .32, 0x7b7d7c);
      box(a, .87, 1.68, .45, .025, .33, steel);
      box(a, .895, 1.68, .12, .033, .05, dark);
    }
    box(.34, 0, 1.32, .29, .58, .3, steel);
    box(.34, .58, 1.32, .17, .08, .16, dark);
    p.solid(-1.25, 1.36, 3.4, .4, .95);
    p.solid(1.73, .65, 2.34, .28, 2.4);
    p.guest(.76, 1.82, Math.PI);
  },
};
export const create = K => lane(K, site);
