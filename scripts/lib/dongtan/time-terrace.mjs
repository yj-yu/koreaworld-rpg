// The enclosed bridge between Time Terrace A and B is OSM footway
// 684614898. Only the measured axis is a map fact. Its section, ring,
// truss bays and lighting are estimates from views of the plaza.
import { edge, addStrut } from '../leveled-kit.mjs';
import { shadow, ash, metal, stone, panel } from './glass.mjs';

export function link(L, coll) {
  const { b, d } = L;
  const beam = edge([17.08, 87.93], [4.82, 169.73]);
  const { p, len } = beam, mid = len / 2, half = 3.25;
  const box = (s, t, a, c) => [[s, a], [t, a], [t, c], [s, c]].map(([u, o]) => {
    const [x, , z] = p(u, 0, o);
    return [+x.toFixed(2), +z.toFixed(2)];
  });
  // Only the annular support reaches the paving. A continuous slab at
  // ground level would cut the paths on either side in two.
  coll.push({ pts: box(.25, len - .25, -half, half), low: 9.28, h: 16.68 },
    { pts: box(mid - 2.35, mid + 2.35, -9, 9), h: 1.09 },
    { pts: box(mid - 1.62, mid + 1.62, -2.5, 2.5), h: 28.94 });
  const n = 18, a = -2, step = (len + 4) / n;
  function plane(k, y, start, end, o1, o2, tone) {
    k.pushQuad(0, p(start, y, o1), p(end, y, o1), p(end, y, o2), p(start, y, o2), tone);
  }
  plane(b, 16.68, a, len + 2, -half, half, metal);
  plane(b, 11.56, a, len + 2, -half, half, ash);
  for (const side of [1, -1]) {
    const w = half * side;
    beam.quad(b, a, len + 2, 11.56, 12.3, w, ash);
    beam.quad(b, a, len + 2, 15.61, 16.68, w, metal);
    beam.quad(b, a, len + 2, 9.28, 9.64, w, metal);
    L.light(b, panel(beam, a, len + 2, 9.35, 9.49, w + side * .059), 'blue');
    beam.quad(d, a, len + 2, 12.55, 12.63, w + side * .073, ash);
    L.light(b, panel(beam, a, len + 2, 15.65, 15.93, w + side * .07), 'pearl');
    L.lamp(d, panel(beam, a, len + 2, 11.91, 12.15, w + side * .07), true);
    for (let j = 0; j < n; j++) {
      const s = a + j * step, t = s + step;
      L.foyer(b, panel(beam, s, t, 12.3, 15.61, w), j % 5 === 1 ? 5 : 4, 0x7293b2);
      beam.quad(d, s, s + .18, 12.28, 15.66, w + side * .11, shadow);
      for (let k = 1; k < 4; k++) {
        const x = s + k * step / 4;
        beam.quad(d, x, x + .065, 12.33, 15.59, w + side * .08, ash);
      }
      const u = (s + t) / 2;
      for (const x of [s, t]) {
        b.pushQuad(0, p(x - .18, 11.66, w), p(x + .18, 11.66, w),
          p(u + .18, 9.52, w), p(u - .18, 9.52, w), stone);
      }
      if (side === 1) addStrut(d, p(u, 9.51, w), p(u, 9.51, -w), .19, ash);
    }
  }
  // The ribbon of metal is vertical, transverse to the passage. Its
  // outer skin, joints, setbacks and shaded underside follow one arc.
  const intervals = 40, radius = 15.55, hub = 15.04;
  const q = (i, r, s) => p(mid + s, hub + r * Math.cos(2 * Math.PI * i / intervals),
    r * Math.sin(2 * Math.PI * i / intervals));
  const coat = (k, i, r, t, s, u, color) => k.pushQuad(0,
    q(i, r, s), q(i, t, u), q(i + 1, t, u), q(i + 1, r, s), color);
  for (let i = 0; i < intervals; i++) {
    L.silver(b, [q(i, radius, -2), q(i, radius, 2), q(i + 1, radius, 2), q(i + 1, radius, -2)]);
    coat(b, i, radius - 1.2, radius - 1.2, 2, -2, ash);
    for (const side of [1, -1]) {
      coat(b, i, radius, radius - 1.2, side * 2, side * 2, stone);
      const w = side * 2.05;
      L.light(b, [q(i, 15.24, w), q(i, 14.92, w), q(i + 1, 14.92, w), q(i + 1, 15.24, w)], 'pearl');
      coat(d, i, radius + .045, radius + .045, side * .89, side * .95, ash);
    }
    d.pushQuad(0, q(i, radius + .04, -2), q(i, radius + .04, 2),
      q(i + .027, radius + .04, 2), q(i + .027, radius + .04, -2), ash);
  }
  plane(b, 1.09, mid - 2.35, mid + 2.35, -9, 9, 0x637d56);
  for (const o of [-9, 9]) beam.quad(b, mid - 2.35, mid + 2.35, -1.5, 1.09, o, ash);
  for (const s of [mid - 2.35, mid + 2.35]) {
    b.pushQuad(0, p(s, -1.5, -9), p(s, 1.09, -9), p(s, 1.09, 9), p(s, -1.5, 9), ash);
    const x = s + Math.sign(s - mid) * .04;
    L.lamp(d, [p(x, .82, -9), p(x, .99, -9), p(x, .99, 9), p(x, .82, 9)], true);
  }
  // Narrow, glazed upper part of the support stays within the ring.
  for (const side of [-1, 1]) {
    const o = 2.47 * side;
    beam.quad(b, mid - 1.54, mid + 1.54, -1.2, 9.38, o, ash);
    L.foyer(b, panel(beam, mid - 1.54, mid + 1.54, 16.67, 28.89, o), 7, 0x7bb5b7);
    for (const s of [-1, 1]) {
      const x = mid + s * 1.54;
      addStrut(b, p(x, -1, o), p(x, 28.91, o), .18, metal);
      const y = side < 0 ? -1 : 16.68, end = side < 0 ? 9.38 : 28.89;
      b.pushQuad(0, p(x, y, o), p(x, end, o), p(x, end, -o), p(x, y, -o), side < 0 ? ash : 0x78a2ac);
    }
  }
}
