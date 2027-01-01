import { panel } from '../regional-highrises/windows.mjs';

const stone = 0xd1c7b1, dark = 0x283b44, copper = 0x98644a;
export function street(L, e, face) {
  const { len, quad, bar, p } = e, { b, d } = L;
  const corner = face === 13 || face === 10;
  const portal = [3, 10, 11, 13].includes(face);
  const count = Math.ceil(len / 4.47);
  const mid = len / 2;
  const width = Math.min(10.6, len - .9);
  const left = mid - width * .5, right = mid + width * .5;
  const shade = face === 0 || face === 1 || face === 6 || face === 9;
  quad(b, 0, len, -4, 5.09, 0, dark);
  for (let j = 0; j < count; j++) {
    const a = j * len / count, c = (j + 1) * len / count;
    const slot = shade ? 6 : (j + face) % 7;
    L.foyer(b, panel(e, a, c, -.21, 4.81, .089), slot);
    quad(b, a, a + .146, -.48, 4.91, .19, dark);
    quad(d, a, c, 3.61, 3.74, .261, dark);
    quad(d, a, c, .28, .47, .219, stone);
    const x = (a + c) / 2;
    quad(d, x - .048, x + .048, .44, 3.63, .17, dark);
    if (!shade && (j + face) % 3 === 1)
      L.light(d, panel(e, a + .49, c - .49, 4.01, 4.12, .239), 'lobby', 0xc7a77b);
  }
  if (portal) {
    for (let j = 0; j < 6; j++) {
      const s = left + width * j / 6, t = left + width * (j + 1) / 6;
      L.foyer(b, panel(e, s, t, -.23, 3.73, .31), j === 0 || j === 5 ? 6 : 4);
      bar(d, s, s + .085, -.16, 3.87, .32, .408, dark);
      quad(d, s, t, 3.02, 3.157, .452, copper);
      if (j === 1 || j === 3) bar(d, t - .19, t - .142, .86, 1.72, .379, .54, stone);
      if (j === 2 || j === 4) bar(d, s + .142, s + .19, .86, 1.72, .379, .54, stone);
    }
    for (const s of [left, right - .49]) bar(b, s, s + .49, -.62, corner ? 4.91 : 8.29, .22, 1.11, stone);
    if (!corner) {
      // Pull the red fins back from the stone gate. Four upper panes
      // are visible above the projecting lintel when looking uphill.
      bar(b, left, right, 7.83, 8.34, .2, 1.06, stone);
      for (let k = 0; k < 4; k++) {
        const x = left + .42 + k * (width - .84) / 4;
        const u = x + (width - .84) / 4;
        L.foyer(b, panel(e, x, u, 4.92, 7.83, .469), 2 + k % 3, 0xbfd5d7);
        quad(d, x, x + .11, 4.91, 7.83, .535, dark);
      }
      L.light(b, panel(e, left + .51, right - .51, 7.62, 7.73, .57), 'lobby');
    }
    bar(b, left - .34, right + .34, 4.05, 4.42, .35, 2.86, dark);
    L.light(b, panel(e, left, right, 4.25, 4.36, 2.94), 'white');
    for (let i = 0; i < 6; i++) {
      const x = left + width * (i + .5) / 6;
      L.light(d, [p(x - .11, 3.99, 1.92), p(x + .11, 3.99, 1.92),
        p(x + .11, 3.99, 2.13), p(x - .11, 3.99, 2.13)], 'lobby');
    }
  }
  quad(b, 0, len, 4.84, 10.32, 0, corner ? dark : 0x764132);
  if (face >= 10 || face === 3) {
    L.light(b, panel(e, .11, len - .11, 4.76, 4.88, .39), 'lobby');
    for (let j = 0; j < count; j++) {
      const x = (j + .5) * len / count;
      L.light(d, panel(e, x - .27, x + .27, 4.6, 4.71, .31), 'white');
    }
  }
  if (corner) {
    for (let i = 0; i < 5; i++) {
      const a = len * i / 5, u = len * (i + 1) / 5;
      L.foyer(b, panel(e, a, u, 5.11, 10.19, .17), i % 3 === 0 ? 6 : 3, 0xd7eadf);
      const x = (a + u) / 2;
      quad(d, x - .061, x + .061, 5.11, 10.19, .199, dark);
    }
    quad(b, 0, len, 7.25, 7.41, .25, dark);
    bar(d, 0, len, 9.61, 9.79, .17, .314, dark);
    for (let n = 1; n < 5; n++) {
      const x = n * len / 5;
      bar(d, x, x + .13, 4.56, 10.24, .19, .37, dark);
    }
  } else {
    const slats = Math.ceil(len / .51);
    for (let j = 0; j < slats; j++) {
      const x = len * j / slats;
      quad(d, x, x + .21, 4.96, 10.25, .23, (j + face) % 3 ? 0xb37353 : 0x995335);
    }
    for (let i = 1; i < count; i++) {
      const x = i * len / count;
      quad(b, x, x + .113, 4.88, 10.32, .267, dark);
    }
  }
  quad(b, 0, len, 4.78, 5, .29, copper);
  quad(b, 0, len, 10.08, 10.39, .28, stone);
}
