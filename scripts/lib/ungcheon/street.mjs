// The two south towers stand either side of a low glass link.
// Coordinates are relative to the centre of tower 101.
// The model includes projecting brows and a covered pavement, while
// the centre of the square remains open to traffic and pedestrians.
import { slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { silver, dark } from './roof.mjs';

const light = 0xf2ede7, gold = 0xb1a18e;
export function gallery(L) {
  const { b, d } = L;
  const plan = [[23.9, -.55],[42.65, 3.92],[40.54, 13.08],[22.48, 8.98]];
  slab(b, plan, 9.33, 0x949184);
  walls(plan, (e, index) => {
    const { p, bar, len, quad } = e;
    quad(b, 0, len, -7, 9.33, 0, dark);
    if (index % 2) return;
    const width = len / 4;
    for (let j = 0; j < 4; j++) {
      const a = width * j + .16, c = width * (j + 1) - .16;
      const half = (a + c) / 2;
      L.foyer(b, panel(e, a, c, -1.46, 4.32, .07), j === 0 ? 6 : j);
      bar(b, a - .29, a + .07, -2.11, 4.58, 0, .48, silver);
      quad(d, a, c, 3.14, 3.26, .17, dark);
      for (let i = 1; i <= 3; i++) {
        const mid = a + i * (c - a) / 4;
        quad(d, mid - .065, mid + .065, -.82, 4.32, .154, dark);
      }
      bar(d, half - .31, half - .24, .71, 1.54, .124, .27, gold);
      bar(d, half + .24, half + .31, .71, 1.54, .124, .27, gold);
      L.light(d, panel(e, half - .89, half + .89, 3.57, 3.64, .23), 'white');
      L.light(b, [p(a+.3,4.36,.66),p(c-.3,4.36,.66),
        p(c-.3,4.36,.84),p(a+.3,4.36,.84)], 'lobby');
    }
    // Three ledges at progressively smaller projections.
    for (let j = 0; j < 3; j++) {
      const y = 4.41 + j * 1.53, end = 1.3 - j * .18;
      bar(b, 0, len, y, y + 1.19, 0, end, light);
      quad(d, 0, len, y + .08, y + .19, end + .02, gold);
      L.light(b, panel(e, .06, len - .06, y, y + .17, end + .04), 'amber');
    }
    quad(b, 0, len, 9.06, 9.48, .07, silver);
  });
  return { pts: plan, h: 9.48 };
}
