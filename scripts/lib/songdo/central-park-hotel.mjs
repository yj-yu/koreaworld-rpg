// The two bronze towers differ in height, glazing module and base.
// The low link has a deep gold frame facing the street to the southwest.
import { addBox, slab, walls } from '../leveled-kit.mjs';
import { outward } from '../modern-kit.mjs';
import { face, street, STEEL, GRAY, DARK, BRASS } from './entrances.mjs';
import { bays, cornice, plant, rect } from './hotel-kit.mjs';

const GOLD = 0xc59955, EDGE = 0xe5c690, BRONZE = 0x523c2e, BACK = 0x211e20;
const WARM = 0xcaa47a;

function wing(L, outline, base, crown, floors, east, upper = outline) {
  const { b, d, light, pane, foyer } = L;
  const pitch = (crown - base) / floors;
  bays(outline, (e, i, first, count) => {
    const { p, len, quad, bar } = e, w = len / count;
    const entrance = east ? i === 8 : i === 5;
    if (entrance) street(L, e, i, { base: 8.1, hotel: true, door: true, warm: true });
    else {
      quad(b, 0, len, -7, 8.3, 0, BACK);
      for (let j = 0; j < count; j++) {
        const x = j * w;
        foyer(b, face(p, x + .18, x + w, .22, 6.19, .12), 3 + (i + j) % 5, 0x987c64);
        quad(d, x, x + .12, -.35, 7.6, .21, BRONZE);
        quad(d, x, x + w, 3.6, 3.72, .22, WARM);
      }
    }
    // Floors with function rooms have shorter gold spandrels around
    // a band of blue-grey glass overlooking the park.
    pane(b, face(p, 0, len, 7.79, base, .02), first, first + count, 0, east ? 4 : 2, 0xcba990);
    quad(b, 0, len, base - 1.04, base, .22, GOLD);
    if (east) {
      for (let r = 0; r < 3; r++) {
        const y = 13.43 + 3.46 * r;
        for (let j = 0; j < count; j++) {
          const x = j * w;
          foyer(b, face(p, x, x + w, y, y + 3.4, .14), 3 + (i + r + j) % 5, 0x8198a5);
        }
        quad(b, 0, len, y, y + (r === 1 ? 1.36 : .32), .31, GOLD);
      }
    }
    for (let j = 1; j < count; j++) {
      const x = j * w;
      quad(d, x - .06, x + .075, 7.79, base, .215, BRONZE);
    }
  }, 3.4);
  if (east) cornice(L, outline, base - .63, base + .17, GOLD);
  bays(upper, ({ p, len, quad, bar }, i, first, count) => {
    const w = len / count;
    pane(b, face(p, 0, len, base, crown), first, first + count, 0, floors);
    for (let j = 0; j < count; j++) {
      const x = j * w;
      quad(b, x, x + .132, base, crown, .21, BRONZE);
      quad(d, x + w / 2, x + w / 2 + .079, base, crown, .167, BRONZE);
      if (j % 4 === 2) for (let r = 0; r < floors; r++) {
        const y = base + r * pitch;
        const left = x + w * .42;
        const t = east ? EDGE : BRASS;
        quad(d, left, left + .098, y + .84, y + pitch, .23, t);
        quad(d, left + .81, left + .908, y + .84, y + pitch, .23, t);
        quad(d, left, left + .91, y + .89, y + 1.02, .232, t);
      }
    }
    for (let r = 0; r < floors; r++) {
      const y = base + r * pitch;
      quad(b, 0, len, y, y + .81, .268, GOLD);
      quad(d, 0, len, y, y + .11, .3, EDGE);
      quad(d, 0, len, y + .82, y + .91, .31, DARK);
    }
    bar(b, 0, len, crown, crown + 2.34, .02, .425, GOLD);
    light(b, face(p, 0, len, crown + .14, crown + .33, .49), 'amber', 0xb39460);
    quad(d, 0, len, crown + 1.25, crown + 1.31, .51, BRONZE);
    for (let j = 1; j <= count; j++) {
      const x = j * w - .081;
      quad(d, x, x + .073, crown, crown + 2.34, .5, BRONZE);
    }
    if (i % 2 === 0) light(b, face(p, .19, .78, crown + 2.02, crown + 2.38, .57), 'red');
  }, 3.1);
  slab(b, outward(upper), crown + 2.32, GRAY);
}

function ballroom(L, plan) {
  const { b, d, light, foyer } = L;
  walls(plan, (e, i) => {
    const { p, len, quad, bar } = e, c = len / 2;
    if (i === 0 || i === 2) return;
    const entry = i === 1;
    street(L, e, i, { base: 8.4, hotel: true, door: true, warm: true, shade: BRASS });
    quad(b, 0, len, 8.4, 30.21, .02, BRONZE);
    for (let j = 0; j < 12; j++) {
      const x = j * len / 12, u = (j + 1) * len / 12;
      quad(d, x, x + .106, 8.4, 30.21, .156, BACK);
      if (j === 1 || j === 10 || !entry) for (let k = 0; k < 4; k++) {
        const y = 10.2 + k * 4.87;
        quad(b, x, u, y, y + 2.25, .25, WARM);
        foyer(d, face(p, x + .09, u - .09, y + .09, y + 2.17, .32), 5 + j % 3, 0x765440);
        quad(d, (u + x) / 2, (u + x) / 2 + .105, y, y + 2.25, .38, EDGE);
      }
    }
    for (let j = 0; j < 14; j++) quad(d, 0, len, 8.54 + j * 1.5, 8.59 + j * 1.5, .17, BACK);
    if (!entry) return;
    // A recessed central panel and the two stepped stone jambs.
    for (const a of [c - 8.6, c + 4.62]) {
      bar(b, a, a + 4, 4.8, 27.97, .01, 1.49, GOLD);
      bar(b, a + .48, a + 3.49, 5.34, 27.52, 1.45, 1.85, EDGE);
      for (let r = 0; r < 12; r++) {
        const y = 5.64 + r * 1.84;
        quad(d, a + .51, a + 3.47, y, y + .047, 1.87, BRASS);
      }
    }
    bar(b, c - 4.61, c + 4.61, 26.6, 27.97, .01, 1.45, GOLD);
    quad(b, c - 4.61, c + 4.61, 5.32, 26.58, .46, BRASS);
    for (const x of [c - 4.48, c + 4.19]) light(b, face(p, x, x + .26, 5.43, 26.54, .92), 'amber');
    light(d, face(p, c - 4.46, c + 4.41, 26.26, 26.49, .94), 'amber');
    for (let j = 1; j < 8; j++) {
      const y = 5.43 + 2.62 * j;
      quad(d, c - 4.46, c + 4.46, y, y + .057, .59, WARM);
    }
    for (let k = 1; k < 10; k++) {
      const x = c - 4.62 + k * .924;
      quad(d, x, x + .063, 5.37, 26.6, .52, GOLD);
    }
  });
  cornice(L, plan, 30.14, 31.8, GOLD);
  plant(L, rect(-11, -11, 12, 5), 31.69, 33.72, BRASS);
}

export function lake(L, { west, hall, east, top }) {
  wing(L, west, 14.84, 58.21, 13, false);
  plant(L, rect(-50.6, -13, -21.5, -2.2), 60.45, 65, WARM);
  // The residence pulls back from the taller conference rooms.
  const high = [[17.76,-15.94],[45.66,-15.94],[45.66,-8.4],
    [54.55,-8.4],[54.55,30.62],[17.76,30.62]];
  wing(L, east, 23.94, 86.45, 16, true, high);
  plant(L, rect(23.81, -6.5, 45.3, 22.4), 88.71, top);
  ballroom(L, hall);
  // Roof garden above the hotel, screened from the street by the parapet.
  const { b, d } = L;
  addBox(b, -46.2, -20.81, 60.4, 61.08, -1.76, .17, BRONZE);
  const pots = [[-52,-7],[-18,5.7],[-29,3.92],[-23,5.4],[-38,3.4],[-34,1.4]];
  for (const [x,z] of pots) {
    addBox(b, x - 1.36, x + 1.36, 60.42, 61.26, z - 1.03, z + 1.03, BRASS);
    addBox(d, x - .13, x + .13, 61.24, 63.6, z - .12, z + .12, BRONZE);
    for (let k = 0; k < 8; k++) {
      const at = (j, s) => {
        const t = Math.PI * (j + s * .23) / 4;
        const r = (.87 + .18 * Math.sin(t * 3 + x)) * (s ? 1.1 : .97);
        return [x + r * Math.cos(t), 62.43 + s * .72, z + .91 * r * Math.sin(t)];
      };
      const colour = k % 3 ? 0x496136 : 0x577142;
      d.pushTri(0, [x,61.97,z], at(k,0), at(k+1,0), 0x374627);
      d.pushQuad(0, at(k,0), at(k,1), at(k+1,1), at(k+1,0), colour);
      d.pushTri(0, at(k+1,1), at(k,1), [x + .17,63.98,z], 0x698342);
    }
  }
  for (let j = 0; j < 15; j++) {
    const x = -45.97 + j * 1.65;
    const y = 61.55 + (j * 11 % 17) * .06;
    addBox(d, x, x + 1.64, 61.06, y, -1.58, 0, j % 3 ? 0x415734 : 0x6a743a);
  }
  return [{ pts: west, h: 65 }, { pts: hall, h: 33.72 }, { pts: east, h: 24.11 }, { pts: high, h: top }];
}
