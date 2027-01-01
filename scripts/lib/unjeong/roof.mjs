import { edge, slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';

const pearl = 0xd7dad8, steel = 0x83949f, navy = 0x2b3c4d;
export function roof(L, { plan, number, top }) {
  const { b, d } = L;
  const peak = top - 10;
  const face = number === 107 || number > 111 || number === 101 ? 0 : 5;
  const cool = number === 106 || number === 108;
  slab(b, plan, peak, 0x81919c);
  // Each wing gets a separate screen. One wing runs above the low
  // metal parapet. Its fins carry the line of the shafts to the skyline.
  walls(plan, (e, i) => {
    const { len, quad, bar, p } = e;
    const high = i === face, end = high || i === (face === 0 ? 4 : 1);
    const cap = end ? peak + (high ? (number % 4 === 1 ? 8.56 : 9.66) : number % 2 ? 5.78 : 4.84) : peak + 1.04;
    quad(b, 0, len, peak, cap, 0, end ? navy : steel);
    quad(b, 0, len, cap - .32, cap, .085, pearl);
    if (!end) return;
    const count = high ? 6 : 4;
    for (let j = 0; j < count; j++) {
      const x = j * len / count, y = (j + 1) * len / count;
      L.screen(b, panel(e, x + .18, y - .12, peak + .43, cap - .37, .074),
        (cool ? 33 : 49) + 4 * (j % 3), (cool ? 37 : 53) + 4 * (j % 3), 18.3, 18.3, cool ? 0xa8d2f6 : 0xd6e2e3);
      if (j) bar(d, x - .11, x + .09, peak, cap, .11, .47, steel);
      for (let row = peak + 1.1; row < cap - .6; row += .98)
        quad(d, x + .13, y - .07, row, row + .14, .225, steel);
    }
    const tint = cool ? 'cobalt' : 'white';
    L.light(b, panel(e, .31, len - .31, cap - .69, cap - .19, .372), tint);
    // Close the back and returns for views from a higher building.
    b.pushQuad(0, p(0, cap, -.61), p(len, cap, -.61), p(len, cap), p(0, cap), steel, [0, 1, 0]);
    b.pushQuad(0, p(len, peak, -.61), p(len, cap, -.61), p(0, cap, -.61), p(0, peak, -.61), navy);
    L.light(b, panel(e, len - .13, .13, cap - .48, cap - .15, -.7), tint);
    for (let j = 0; j < count; j++) {
      const lo = j * len / count, hi = (j + 1) * len / count;
      quad(d, hi - .06, lo + .08, peak + .42, cap - .62, -.71, steel);
      const s = (lo + hi) / 2;
      bar(d, s - .17, s + .17, peak + .14, cap - .21, -1.27, -.61, pearl);
      if (j % 2 === 0) {
        bar(b, s - .53, s + .56, peak, peak + (cap - peak) * .7, -3.64, -.74, steel);
        bar(d, s - .29, s + .29, peak, peak + (cap - peak) * .85, -2.46, -.94, pearl);
      }
    }
    if (high) {
      const base = peak + .22;
      L.light(b, panel(e, .18, len - .18, base, base + .24, .51), tint, 0x9ba8b4);
    }
    for (const s of [0, len - .38]) {
      bar(b, s, s + .38, peak, cap + .11, -.64, .31, pearl);
      L.light(d, panel(e, s + .13, s + .27, peak + .21, cap, .35), tint, 0xcedaea);
    }
  });
  const e = edge(plan[4], plan[5]);
  const ring = (w, h, x = 0, z = 0) =>
    [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) =>
      [(u + x) * e.dx - (v + z) * e.dz, (v + z) * e.dx + (u + x) * e.dz]);
  const shell = (shape, from, to, dark) => {
    slab(b, shape, to, steel);
    walls(shape, (f, i) => {
      const { quad, len } = f;
      quad(b, 0, len, from, to, 0, i === 0 || dark ? navy : pearl);
      if (len > 6) {
        quad(b, .8, len - .8, from + .68, to - .56, .06, steel);
        for (let j = from + .81; j < to - .78; j += .49)
          quad(d, .8, len - .8, j, j + .2, .16, navy);
      }
      quad(b, 0, len, to - .34, to, .081, pearl);
      if (!dark) L.light(b, panel(f, .27, len - .27, to - .43, to - .22, .21), cool ? 'blue' : 'white');
      if (i % 2 && !dark) L.light(b, panel(f, .1, .35, to - .13, to, .14), 'red');
    });
  };
  shell(ring(5.48, 5.18), peak, top, false);
  shell(ring(3.8, 3.9, -10, .28), peak, peak + 4.79, true);
  const theta = Math.PI / 4 + Math.atan2(e.dz, e.dx);
  return [
    ['f', 0, -7, 0, 21.8, 20.2, 21.8, 20.2, peak + 7, 4, theta, 0xb8c3cd],
    ['f', 0, peak, 0, 14.3, 16.1, 14.3, 16.1, 5, 4, theta, pearl],
    ['f', 0, peak + 5, 0, 8.4, 8, 8.4, 8, 5, 4, theta, 0x43596c],
  ];
}
