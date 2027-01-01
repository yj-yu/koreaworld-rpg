// The outer edge lights form a second, lower outline around the
// mechanical block. Open terraces between the three arms stay dark.
import { slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';

export const silver = 0xc4c7ca, dark = 0x354050, brown = 0x806f62;
export const wash = (L, k, points) => L.screen(k, points, 1, 62, 24, 24, 0xffffff);

export function crown(L, { number, top }, outline, sides) {
  const { b, d } = L;
  const roof = top - 10;
  slab(b, outline, roof, 0x828683);
  walls(outline, (e, i) => {
    const { quad, len, p } = e;
    const lo = roof - .66, hi = roof + .9;
    quad(b, 0, len, lo, hi, .02, silver);
    wash(L, d, panel(e, len, 0, roof, hi, -.12));
    L.light(b, [p(0,hi,.02), p(len,hi,.02), p(len,hi,-.21), p(0,hi,-.21)], 'lobby');
    L.light(b, panel(e, 0, len, lo, lo + .78, .061), 'amber');
    if (len < 3) return;
    wash(L, b, panel(e, .09, len - .09, lo + .78, hi, .046));
    if (sides.includes(i)) {
      const high = roof + 1.42;
      quad(d, .15, len - .15, high - .089, high, -.035, silver);
      const n = Math.ceil(len / 1.86);
      for (let j = 0; j <= n; j++) {
        const s = .19 + j * (len - .38) / n;
        quad(d, s - .03, s + .03, hi, high, -.056, dark);
      }
    }
  });

  const sign = number < 103 ? 1 : -1;
  const theta = number < 103 ? .16 : -.39;
  const turn = ([x, z]) => [
    x * sign * Math.cos(theta) - z * Math.sin(theta),
    x * sign * Math.sin(theta) + z * Math.cos(theta),
  ];
  const core = [[-5.1,-4.9],[-1,-5.8],[5,-3.6],[5,3.42],[.4,5.2],[-5.1,4.01]].map(turn);
  const ledge = core.map(([x, z]) => [1.047 * x, 1.047 * z]);
  slab(b, core, top, 0x6d6862);
  walls(core, (e, i) => {
    const { quad, len } = e;
    quad(b, 0, len, roof, top, 0, dark);
    if (len > 2.5) {
      wash(L, b, panel(e, 0, len, roof + .16, roof + 4.21, .06));
      quad(b, .46, len - .46, roof + 4.21, top - .62, .06, brown);
      const n = Math.ceil(len / 1.76);
      for (let j = 1; j < n; j++) {
        const x = len * j / n;
        quad(d, x - .074, x + .074, roof + 4.21, top - .56, .15, silver);
      }
      for (let j = 0; j < 11; j++) {
        const y = top - 5.43 + .412 * j;
        quad(d, .55, len - .55, y, y + .21, .101, 0x3f3936);
      }
    }
    L.light(b, panel(e, .06, len - .06, roof + 4.04, roof + 4.42, .17), 'amber');
    if (i % 2 === 1) {
      L.light(b, panel(e, .11, 1.04, top - .66, top, .54), 'red');
      L.light(d, panel(e, .09, .58, top - .49, top - .14, .61), 'red');
    }
  });
  walls(ledge, e => {
    e.quad(b, 0, e.len, top - .73, top, 0, silver);
    L.light(b, panel(e, 0, e.len, top - .76, top - .46, .054), 'amber');
  });
  for (let j = 0; j < core.length; j++) {
    const k = (j + 1) % core.length, p = ([x,z]) => [x,top,z];
    b.pushQuad(0, p(ledge[j]), p(ledge[k]), p(core[k]), p(core[j]), silver, [0, 1, 0]);
  }
}
