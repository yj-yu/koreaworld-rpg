import { addBox, addPolyFrustum, edge, slab, walls } from '../leveled-kit.mjs';
import { farBox } from '../modern-kit.mjs';
import { swatch, rooms, box, pane, portal, storefront, dark, silver, porcelain, copper } from './hotel-glass.mjs';
import { deck, shaft, guestTower } from './city-rooms.mjs';

// The local positive z axis points towards the broad road. The rounded
// corner stair is set in the cut at the southwest end of the KR plot.
const plan = [[-32.5,-23.6],[32.13,-23.6],[32.13,23.34],[-26.58,23.34],
  [-28.46,23.1],[-30.14,22.39],[-31.57,20.86],[-32.36,18.94],[-32.5,16.97]];
const ry = .5883;
const stone = 0xe6ddce, reveal = 0xa59886;

function display(L, e, x, w, bottom, top, lit) {
  const { b, d } = L, { bar, quad } = e;
  // The backlit cases hold abstract panels without advertisements.
  bar(b, x, x + w, bottom, top, .02, .6, reveal);
  quad(b, x + .14, x + w - .14, bottom + .19, top - .18, .68, lit ? porcelain : dark);
  if (lit) {
    swatch(L, pane(e, x + .23, x + w - .23, bottom + .29, top - .27, .77), 1);
    const cols = Math.max(2, Math.floor(w / 3.7));
    for (let i = 1; i < cols; i++) {
      const u = x + i * w / cols;
      quad(d, u, u + .059, bottom + .28, top - .27, .87, silver);
    }
    return;
  }
  const n = Math.floor(w / 1.87);
  for (let j = 0; j < n; j++) {
    const a = x + .16 + j * (w - .26) / n;
    const c = x + .02 + (j + 1) * (w - .26) / n;
    quad(b, a, c, bottom + .26, top - .38, .75, 0x486371);
    for (let z = bottom + 1.18; z < top - .6; z += 2.16)
      quad(d, a, c, z, z + .13, .824, silver);
  }
}

function podium(L) {
  const { b, d } = L;
  slab(b, plan, deck, 0x989186);
  walls(plan, (e, i) => {
    const { quad, bar, len } = e;
    const bend = i >= 3 && i <= 7, end = i === 8;
    quad(b, 0, len, -4, deck, 0, bend ? dark : stone);
    if (bend) {
      for (let j = 0; j < 5; j++) {
        const y = 5.14 * j;
        L.foyer(b, pane(e, 0, len, j ? y : -.7, y + 5.14, .11), j < 3 ? j : 6);
        quad(b, 0, len, y, y + .21, .185, dark);
      }
      quad(b, 0, .181, -.96, deck, .21, silver);
      quad(d, len * .5, len * .5 + .11, -.78, deck, .26, dark);
    } else {
      storefront(L, e, .05, len - .05, -2.12, 4.96, Math.round(len / 4.49), i === 2 ? 1 : 5, 3.48);
      bar(b, 0, len, 4.86, 5.16, .19, 1.57, silver);
      if (i === 2 || end) {
        const n = Math.ceil(len / 14);
        for (let j = 0; j < n; j++)
          swatch(L, pane(e, j * len / n, (j + 1) * len / n, 5.17, deck, .028), 0);
      }
      for (let y = 5.71; y < deck - .48; y += .77)
        quad(d, 0, len, y, y + .048, .079, 0xb4aa9a);
      if (i === 2) {
        display(L, e, 12.7, 15.36, 6.41, 19.27, true);
        display(L, e, 38.64, 8.92, 9.26, 19.12, false);
        display(L, e, 30.6, 20.93, 5.27, 8.79, true);
        quad(b, 4.85, 6.31, 10.42, 24.68, .14, dark);
        portal(L, e, 40.22, .22, 9.92, 4.1);
        L.light(b, pane(e, .08, len - .05, 4.88, 5.07, 1.61), 'white');
      } else if (end) {
        display(L, e, 12.93, 12.72, 6.35, 19.33, true);
        portal(L, e, 7.94, .13, 7.42, 3.6);
      } else {
        if (i === 1) display(L, e, len - 12, 9.45, 6.92, 20.64, true);
        for (let j = 0; j < 4; j++) {
          const y = 5.9 + j * 5;
          quad(b, 2.5, len - (i ? 13.6 : 2), y, y + 1.56, .09, dark);
          for (let t = .17; t < 1.46; t += .31)
            quad(d, 2.6, len - (i ? 13.7 : 2.1), y + t, y + t + .09, .17, silver);
        }
      }
    }
    quad(b, 0, len, deck - .56, deck + .48, .09, bend ? dark : porcelain);
    quad(b, len, 0, deck, deck + .48, -.06, reveal);
  });
}

function palm(L, x, z, y, small) {
  const { b, d } = L, h = small ? 2.67 : 4.51;
  const planter = box(x - .68, x + .68, z - .68, z + .68);
  slab(b, planter, y + .53, 0x476346);
  walls(planter, e => {
    e.quad(b, 0, e.len, y - .21, y + .55, 0, copper);
    L.light(d, pane(e, .1, e.len - .1, y + .43, y + .515, .042), 'amber');
  });
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + h, r0: .21, r1: .13, sides: 5, hex: 0x695233 });
  for (let i = 0; i < 9; i++) {
    const t = i * Math.PI * 2 / 9, c = Math.cos(t), s = Math.sin(t);
    const at = (r, u, v) => [x + r * c - u * s, y + h + v, z + r * s + u * c];
    const high = i % 2, a = at(.86, -.32, .19 + high * .5), q = at(.86, .32, .19 + high * .5);
    const head = at(0, 0, -.18), tip = at(1.86, 0, high ? .45 : -.63);
    const hex = high ? 0x668646 : 0x4f6d37;
    b.pushQuad(0, head, q, tip, a, hex);
    d.pushQuad(0, head, a, tip, q, 0x395539);
  }
}

function terrace(L) {
  const { b, d } = L;
  addBox(b, 14, 25.6, deck, deck + .48, -12.3, 7.8, 0xc7b287);
  swatch(L, box(14.38, 25.22, -11.94, 7.45).reverse().map(([x,z]) => [x,deck + .52,z]), 2);
  for (let i = 0; i < 5; i++) {
    const z = i * 3.65 - 11;
    addBox(d, 26.1, 28.6, deck, deck + .47, z, z + 1.46, porcelain);
    addBox(d, 28.1, 28.6, deck + .47, deck + .93, z, z + 1.46, silver);
    const side = edge([14.1, z], [14.1, z + 2.34]);
    L.light(d, pane(side, .25, 1.84, deck + .54, deck + .69), 'blue');
  }
  for (let i = 0; i < 12; i++) {
    const x = -26.2 + i * 4.73;
    const e = edge([x,22.5], [x + 4.6,22.5]);
    swatch(L, pane(e, 4.6, 0, deck + .37, deck + 1.48, -.07), 3);
    L.light(b, pane(e, 4.6, 0, deck + 1.28, deck + 1.39, -.08), 'amber');
    if (i % 2 === 0) palm(L, x, 20.27, deck, true);
  }
  for (const x of [-26, -21, 3.7, 9.2, 14.7, 20.2, 25.7]) palm(L, x, 25.05, .34, false);
}

export function lotte() {
  const L = rooms(true);
  podium(L);
  guestTower(L);
  terrace(L);
  const site = {
    id: 'jeju-lotte-city', name: '롯데시티호텔 제주', en: 'Lotte City Hotel Jeju',
    ry, h: 89, x: -43370, z: 452210, demY: 73.2, near: 1430,
    footprint: plan, treeCircles: [[-14, 9, 24], [14, 10, 24], [-12, -12, 21], [13, -12, 21]],
    coll: [{ pts: plan, h: deck }, { pts: shaft, low: deck, h: 89 }],
    walls: [2, 9, 0],
    farShapes: [
      farBox(0, 0, 64.6, 47, -4, 30.35, '#e6ddce', ry),
      farBox(-9.8, 0, 39.8, 27.3, deck, 84 - deck, '#385269', ry),
      farBox(-10, 0, 31, 19, 84, 5, '#b8bcc0', ry),
    ],
    notes: '22 floors, 89 m. Curved hotel, dining strip, retail facade and terrace. ' +
      'Window counts, deck, screen slope and rear elevation estimated. No advertising images.',
  };
  return { L, site };
}
