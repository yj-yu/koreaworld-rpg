import { slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { street } from './street.mjs';
import { nameOnGlass } from './name.mjs';

const porcelain = 0xd9d5cc, copper = 0xb28764, slate = 0x475558;
function glass(L, e, left, right, high, corner) {
  const { quad, bar } = e, { b, d } = L;
  const count = Math.ceil((right - left) / 3.18);
  const base = corner ? 10.33 : 12.13, cap = high - (corner ? .13 : 1.72);
  const out = corner ? .82 : .36;
  for (let j = 0; j < count; j++) {
    const a = left + (right - left) * j / count;
    const c = left + (right - left) * (j + 1) / count;
    L.screen(b, panel(e, a, c, base, cap, out), j % 3 * 10, j % 3 * 10 + 9, 18, 18, 0xf4fff9);
    quad(b, a, a + .096, base, cap, out + .097, slate);
    if (corner || j % 3 === 0)
      bar(d, a + .28, a + .51, base, cap, out, out + .33, 0x849888);
  }
  for (let k = 1; k < 5; k++) {
    const y = base + k * (cap - base) / 5;
    quad(d, left, right, y, y + .136, out + .148, slate);
  }
  if (corner) {
    L.light(b, panel(e, left, right, cap - .34, cap - .07, out + .28), 'pearl');
    for (const k of [1, 3, 4]) {
      const h = base + k * (cap - base) / 5;
      quad(b, left, right, h - .12, h + .1, out + .19, 0x849993);
      if (k !== 3) L.light(d, panel(e, left, right, h - .13, h - .079, out + .22), 'lobby');
    }
    // Tall pearl mullions catch the light between the green fins.
    for (let j = 0; j < count; j++) {
      const x = left + (right - left) * (j + .59) / count;
      bar(d, x - .061, x + .061, base, cap, out + .038, out + .237, 0xb0c9c2);
    }
  }
  for (const x of [left, right - .27])
    bar(b, x, x + .27, base - .16, cap + .047, 0, out + .45, corner ? 0xb0b39e : copper);
  bar(b, left, right, base - .26, base + .036, 0, out + .31, slate);
  L.light(b, panel(e, left, right, base - .29, base - .163, out + .34), 'white', 0xbeb6aa);
}

// A stepped, punched street elevation and the tall folded glass at
// the north entrance. Only the external volume is modelled.
function upper(L, e, face) {
  const { quad, len, bar } = e, { b, d } = L;
  quad(b, 0, len, 10.32, 28.2, 0, porcelain);
  if (face === 13 || face === 10) {
    glass(L, e, 0, len, 28, true);
  } else {
    const sections = Math.ceil(len / 22.4);
    for (let j = 0; j < sections; j++) {
      const a = j * len / sections, c = (j + 1) * len / sections;
      const cut = face === 12 && j === sections - 1 || face === 14 && j === 0;
      if (cut) {
        glass(L, e, a, c, 28, true);
      } else if (face === 11 && j === 0 || (face === 3 || face >= 10) && (j + face) % 3 !== 0) {
        const high = (j + face) % 2 ? 28 : 24.5;
        quad(b, a + .83, c - .83, 11.16, high - .86, .16, slate);
        glass(L, e, a + 1.34, c - 1.34, high, false);
        for (const x of [a + .72, c - 1.42]) bar(b, x, x + .7, 11.04, high - .62, .173, 1.45, copper);
        bar(b, a + .72, c - .72, high - 1.47, high - .62, .16, 1.41, copper);
      } else {
        quad(b, a, c, 10.51, 27.84, .085, j % 2 ? 0xbfbab0 : 0xd6cfbe);
        const n = Math.ceil((c - a) / 1.53);
        for (let i = 0; i < n; i++) {
          const x = a + i * (c - a) / n;
          quad(d, x, x + .077, 10.52, 27.92, .16, 0x9f998c);
        }
        for (let k = 1; k <= 3; k++) {
          const y = 10.7 + k * 4.29;
          quad(d, a, c, y, y + .079, .17, 0x817e76);
        }
        if (face < 10) {
          quad(b, a + .83, c - .83, 13.21, 14.92, .26, slate);
          L.foyer(b, panel(e, a + 1, c - 1, 13.38, 14.81, .33), 6);
        }
      }
    }
  }
  quad(b, 0, len, 28.04, 28.45, .216, slate);
}

function plant(b, d, x, z, w, h, high) {
  const plan = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([s, t]) =>
    [x + .95 * s - .31 * t, z + .95 * t + .31 * s]);
  slab(b, plan, high, 0xabb1ad);
  walls(plan, ({ len, quad }) => {
    quad(b, 0, len, 28.2, high, 0, 0x99a29e);
    quad(b, 0, len, high - .24, high, .14, porcelain);
    const count = Math.ceil(len / 4);
    for (let k = 0; k < count; k++) {
      const a = k * len / count;
      quad(d, a + .37, a + len / count - .37, 28.61, high - .49, .21, slate);
    }
  });
}

export function shoppingCentre(L, pts, far) {
  const { b, d } = L;
  walls(pts, (e, i) => {
    street(L, e, i);
    upper(L, e, i);
    if (i === 13) nameOnGlass(L, e);
  });
  slab(b, pts, 28.2, 0x8e998f);
  plant(b, d, 39, -117, 19, 12, 33.4);
  plant(b, d, 25, -52, 15, 10, 32.1);
  for (let i = 0; i < 6; i++) plant(b, d, 10 + i * 5.8, -86 + i * 1.88, 2.07, 4.3, 30.52);
  far.push(['f', 39, -4, -95, 56, 98, 56, 98, 32.2, 4, 1.1, porcelain]);
}
