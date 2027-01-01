import { addBox, addPolyFrustum, edge, slab, walls } from '../leveled-kit.mjs';
import { farBox } from '../modern-kit.mjs';
import { swatch, pane, portal, rooms, storefront, dark, silver, porcelain, box } from './hotel-glass.mjs';
import { base, cap, main, west, side, wings } from './glad-rooms.mjs';

// KR -87,905 #235 and OSM way 372396844. The two plans disagree
// about the terrace and the north entrance. Keep the court open,
// with separate collision rings for the taller wings.
const plan = [[-40.8,-62.8],[-16.3,-61.2],[-12.3,-49.9],[22.1,-49.9],[25.5,-47.8],
  [57.3,-46.3],[57.3,27.6],[31.6,26.3],[31.6,9.26],[-8.7,8.34],[-8.7,31],
  [-21.3,41.68],[-23.71,75.7],[-42.25,74.9],[-40.8,8.1]];
const stone = 0xb2a79a, marble = 0x807568;

function entrance(L, e) {
  const { b, d } = L;
  const { len, bar, p } = e;
  // The forecourt is about 2 m below the ground sample at the
  // building centre. Leave it open all the way to the door.
  portal(L, e, 17.1, -1.83, 11.72, 4.58);
  bar(b, .14, len - .12, 2.96, 5.24, -.09, 10.2, 0x573e34);
  for (let i = 0; i < 4; i++) {
    const a = .34 + (len - .68) * i / 4, c = a + (len - .68) / 4;
    swatch(L, pane(e, a, c, 3.08, 5.12, 10.28), 1, 17.68);
  }
  bar(b, .04, len - .02, 5.09, 5.31, 9.97, 10.36, 0x5c4a38);
  // Solid soffit beyond the line of the sliding doors.
  for (let j = 0; j < 15; j++) {
    const x = .83 + j * (len - 1.8) / 15;
    bar(d, x, x + .06, 3.12, 5.01, 10.32, 10.39, marble);
    if (j % 2 === 0) {
      L.light(b, [p(x, 2.88, 1.16),p(x + .16, 2.88, 1.16),
        p(x + .16, 2.88, 9.55),p(x, 2.88, 9.55)], 'lobby');
      L.light(d, pane(e, x + .26, x + 1.18, 3.07, 3.19, 10.41), 'amber');
    }
  }
  for (const u of [1.12, 5.66, 25.31, 29.88]) {
    bar(b, u, u + 3.23, -3.11, 2.83, .12, .63, 0x593b31);
    L.foyer(b, pane(e, u + .23, u + 3, -1.2, 1.87, .72), 4);
    L.light(d, pane(e, u + .1, u + 3.1, 2.2, 2.35, .7), 'white');
  }
}

function garden(L) {
  const { b, d } = L;
  slab(b, box(-15, 40, -20.2, 7.86), base + .14, 0xa08770);
  slab(b, box(-7.2, 20.9, -2.7, 6.87), base + .24, 0xe2cfab);
  const water = box(-6.74, 20.44, -2.24, 6.44);
  swatch(L, water.reverse().map(([x,z]) => [x,base + .31,z]), 2, 17.68);
  for (let i = 0; i < 7; i++) {
    const u = -6.2 + i * 3.73;
    const e = edge([u, -2.22], [u + 3.72, -2.22]);
    L.light(b, pane(e, .21, 2.88, base + .35, base + .45), 'blue');
    addBox(d, u, u + 1.82, base + .12, base + .49, -6.2, -3.42, porcelain);
    addBox(d, u, u + 1.82, base + .46, base + .93, -6.2, -5.65, 0xe8ddc5);
    addBox(b, u - .19, u - .04, base, base + 2.49, -6.19, -6, dark);
    addPolyFrustum(b, { cx: u, cz: -6.15, y0: base + 2.36, y1: base + 2.94,
      r0: 1.67, r1: .066, sides: 8, hex: 0xe6d7b7 });
  }
  for (const x of [23, 34]) {
    addBox(b, x, x + 4.31, base, base + .7, -12.63, 4.63, 0x907d66);
    for (let z = -10.5; z < 4; z += 4.31) {
      addPolyFrustum(d, { cx: x + 2, cz: z, y0: base, y1: base + 2.43,
        r0: .21, r1: .13, sides: 6, hex: 0x635441 });
      addPolyFrustum(b, { cx: x + 2, cz: z, y0: base + 1.41, y1: base + 3.97,
        r0: 1.99, r1: 1.46, sides: 8, hex: 0x517039 });
    }
  }
  for (let i = 0; i < 11; i++) {
    const u = -8 + 3.5 * i;
    const e = edge([u + 3.49, 8.22], [u, 8.22]);
    e.quad(b, 0, 3.49, base, base + .95, 0, 0x789ba2);
    e.bar(d, 0, .117, base, base + 1.15, -.04, .18, silver);
    L.light(d, pane(e, .07, 3.42, base + 1, base + 1.08), 'white');
  }
}

export function maison() {
  const L = rooms(false), { b, d } = L;
  slab(b, plan, base, 0x807f72);
  walls(plan, (e, i) => {
    const { len, bar, quad } = e;
    quad(b, 0, len, -8.8, base, 0, marble);
    bar(b, 0, len, base - .68, base + .09, -.05, .46, 0x443c39);
    const yard = i >= 7 && i <= 11;
    if (len < 3.9) return;
    const n = Math.max(2, Math.round(len / 4.65));
    const entranceSide = i === 2;
    const lo = entranceSide ? -3.6 : yard ? -2.71 : i === 13 ? -5.76 : -3.56;
    storefront(L, e, .15, len - .15, lo, 3.82, n, i % 4, 1.83);
    for (let j = 0; j < n; j++) {
      const start = len * j / n;
      if (!entranceSide && j % 2 === 0) bar(b, start, start + .57, lo - 1.2, 4.29, .16, .62, stone);
      const a = start + .28, c = start + len / n - .32;
      L.foyer(b, pane(e, a, c, 4.29, 7.24, .12), yard ? 3 : 6);
      quad(d, a, c, 6.63, 6.8, .22, dark);
    }
    if (entranceSide) entrance(L, e);
    else if (i === 5) portal(L, e, 39, -2.18, 9.81, 4.83);
    else if (i === 13) portal(L, e, 42, -4.92, 8.64, 2.43);
    else if (yard) L.light(b, pane(e, 0, len, 3.95, 4.11, .29), 'lobby');
  });
  wings(L);
  garden(L);
  const site = {
    id: 'jeju-maison-glad', name: '메종 글래드 제주', en: 'Maison Glad Jeju',
    x: -43198, z: 452852, h: 47, demY: 98.62, near: 1190, footprint: plan,
    coll: [{ pts: plan, h: base }, { pts: main, low: base, h: cap }, { pts: west, low: base, h: side },
      { pts: box(4, 16, -39, -26), low: cap, h: 47 }],
    treeCircles: [[-19,-34,25],[12,-22,31],[37,-18,24],[44,9,16],[-27,4,19],
      [-29,27,16],[-32,52,13],[-33,67,10]],
    walls: [2, 10, 10, 0],
    farShapes: [
      farBox(9,-19,95,55,-8,base + 8,'#6a5d54'),
      farBox(12,-34,87,24,base,cap - base,'#c7c8c7'),
      farBox(-32,41,17.7,65,-7,side + 7,'#b4b4b3'),
      farBox(10,-33,12,13,cap,47 - cap,'#dfdcd9'),
    ],
    notes: '47 m reference from KR. Stone hotel and short west wing. Number of rows, ' +
      'entrance, canopy, pool, helipad and garden terrace estimated from exterior views.',
  };
  return { L, site };
}
