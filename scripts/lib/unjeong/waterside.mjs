import { slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';

const concrete = 0xdddcd6, charcoal = 0x41484e, zinc = 0x838e95;

// The staggered shopping fronts follow the bend in Soricheon. Their
// exact setbacks are estimates. The inner three points come from the
// matching KR wing so there is no passage through a solid facade.
export function waterside(L, { number, plan }) {
  if (number < 104 || number === 107 || number > 111) return;
  const south = number >= 108;
  const slope = south ? -.51 : -.36, along = Math.sqrt(1 - slope * slope);
  const profile = south ?
    [[-26, 4], [-26, 16], [-18, 23], [12, 23], [21, 18], [21, 9]] :
    [[-23, 6], [-22, 20], [-13, 27], [11, 28], [22, 21], [24, 10]];
  const line = profile.map(([s, t]) => [slope * s + along * t, along * s - slope * t]);
  const pts = [...line, plan[6], plan[5], plan[4]];
  const { b, d } = L;
  const high = number % 2 ? 12.16 : 11.43;
  slab(b, pts, high, 0x76847f);
  const bays = [3, 3, south ? 8 : 6, 3, 3];
  walls(pts, (e, i) => {
    if (i === 6 || i === 7) return;
    const { len, quad, bar } = e;
    const dark = (i + number) % 4 === 0;
    const n = bays[i] ?? Math.max(1, Math.round(len / 4));
    const corner = i === 1 || i === 3;
    quad(b, 0, len, -6, high + .49, 0, dark || corner ? charcoal : concrete);
    quad(b, 0, len, 4.75, 5.86, .155, dark ? concrete : charcoal);
    quad(b, 0, len, high - 1.4, high + .33, .134, corner ? concrete : charcoal);
    quad(b, 0, len, high + .28, high + .56, .188, zinc);
    const out = Math.min(1.67, len * .13);
    bar(b, 0, len, 4.26, 4.69, .2, out + .1, charcoal);
    if (i < 5) L.light(b, panel(e, .21, len - .21, 4.34, 4.52, out + .14), 'lobby', 0xaba7a0);
    for (let j = 0; j < n; j++) {
      const a = j * len / n, c = (j + 1) * len / n;
      const x = (a + c) * .5, lit = (number + 2 * j + i) % 6;
      L.foyer(b, panel(e, a + .12, c - .12, -.36, 4.25, .104), lit);
      L.foyer(b, panel(e, a + .13, c - .13, 5.98, high - 1.57, .19), lit < 3 ? 5 : lit);
      quad(b, a + .12, c - .12, 8.07, 8.61, .248, charcoal);
      quad(d, a + .11, c - .11, 3.07, 3.23, .23, charcoal);
      quad(d, x - .081, x + .081, -.08, 4.21, .181, zinc);
      quad(d, x - .061, x + .061, 6.02, high - 1.44, .24, charcoal);
      if (i === 2 && j % 2 === 0) {
        bar(b, a, a + .55, -.55, high + .37, .16, .72, concrete);
        quad(d, a + .22, a + .39, .47, 3.65, .75, zinc);
      }
    }
  });
  return { pts, h: high };
}
