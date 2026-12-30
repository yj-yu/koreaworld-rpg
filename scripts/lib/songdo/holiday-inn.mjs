// Pale end walls and blue glazing beside the cable bridge.
import { addBox } from '../leveled-kit.mjs';
import { face, DARK, GRAY, STEEL, IVORY } from './entrances.mjs';
import { bays, cornice, gallery, plant, rect } from './hotel-kit.mjs';

const SEA = 0x497286;
export function holiday(L, { plan, rows, top }) {
  const { b, d, pane, light } = L;
  const base = 10.95, roof = 82.75, pitch = (roof - base) / rows;
  gallery(L, plan, base, [1], IVORY);
  const tower = [[-32,-5.1],[-16,-5.15],plan[1],plan[2],plan[4],plan[5],[-32.4,5.78]];
  bays(tower, ({ len, p, quad, bar }, i, first, count) => {
    if (i === 3 || i >= 5) {
      quad(b, 0, len, base, roof + 1.23, .01, IVORY);
      for (const j of [2, 6, 11, 15, 17]) {
        const y = base + j * pitch;
        quad(b, 0, len, y, y + .36, .11, GRAY);
        if (j !== 6 && j !== 11) light(b, face(p, .09, len * .46, y, y + .21, .16), 'white');
      }
      for (let j = 1; j < len; j += 1.6) quad(d, j, j + .06, base, roof + 1.23, .09, STEEL);
      return;
    }
    const w = len / count;
    pane(b, face(p, 0, len, base, roof), first, first + count, 0, rows);
    for (let j = 0; j < count; j++) {
      const x = j * w, wide = j % 4 === 0;
      quad(b, x, x + (wide ? .249 : .123), base, roof, .19, wide ? STEEL : SEA);
      for (let m = 1; m < 4; m++) {
        const u = x + w * m / 4;
        quad(d, u, u + .073, base, roof, .109, DARK);
      }
    }
    for (let j = 0; j < rows; j++) {
      const y = base + pitch * j, band = j === 9 || j === 17;
      quad(b, 0, len, y, y + (band ? .72 : .231), .24, band ? GRAY : SEA);
      quad(d, 0, len, y + 1.09, y + 1.18, .22, STEEL);
      if (j < 9) quad(d, 0, len, y + 2.51, y + 2.68, .21, DARK);
    }
    bar(b, 0, len, base - .67, base + .12, 0, .65, SEA);
    if (i !== 1) {
      const y = roof - pitch + .63;
      bar(b, 0, len, y - .37, y + .58, 0, .72, DARK);
      light(b, face(p, .16, len - .14, y - .36, y + .56, .8), 'green', 0x6ddc79);
      for (let j = 0; j < count; j++) {
        const x = (j + .5) * w;
        light(d, face(p, x - .22, x + .22, y + 3.11, y + 3.33, .34), 'white');
      }
    }
  }, 3.15);
  cornice(L, tower, roof, roof + 1.22, STEEL);
  plant(L, rect(-10.2, -4.2, 24.4, 6.65), roof + 1.15, top, SEA);
  for (const x of [-23, -18, 27, 32]) {
    addBox(b, x, x + 3, roof + 1.11, roof + 2.55, -.7, 5, GRAY);
    for (let j = 0; j < 6; j++) {
      const z = -.42 + j * .9;
      addBox(d, x + .31, x + 2.69, roof + 2.52, roof + 2.71, z, z + .41, STEEL);
    }
  }
  return [{ pts: plan, h: base }, { pts: tower, h: top }];
}
