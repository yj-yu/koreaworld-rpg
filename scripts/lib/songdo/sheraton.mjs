// The high slab faces the water. The room grid has two scales of
// pale metal fins. A two-storey wedge widens towards the south.
import { slab, walls, addBox } from '../leveled-kit.mjs';
import { face, STEEL, STONE, GRAY, DARK, IVORY } from './entrances.mjs';
import { bays, cornice, gallery, plant, rect } from './hotel-kit.mjs';

const FRAME = 0xd9dbd3, GLASS = 0x68818c;
export function sheraton(L, { plan, rows, top }) {
  const { b, d, light, foyer, pane } = L;
  const base = 12.7, roof = top - 4.7, step = (roof - base) / rows;
  gallery(L, plan, base, [3, 7], STONE);
  // The banquet wing is darker. No columns on the waterside path.
  const wing = [plan[1], plan[0], plan[8], plan[7], plan[2]];
  walls(wing, ({ len, p, quad, bar }, i) => {
    if (i === 3) return;
    quad(b, 0, len, base, base + 3.17, .02, DARK);
    const count = Math.ceil(len / 4.2);
    for (let j = 0; j < count; j++) {
      const x = len * j / count, u = len * (j + 1) / count;
      foyer(b, face(p, x + .2, u, base + .25, base + 2.75, .12), 4 + j % 4, 0x8999a3);
      quad(d, x, x + .18, base, base + 2.9, .28, FRAME);
    }
    bar(b, 0, len, base + 2.9, base + 3.31, 0, .43, GLASS);
    if (!i) light(b, face(p, 1, len - 1, base + 2.67, base + 2.76, .41), 'lobby');
  });
  slab(b, wing, base + 3.28, GRAY);
  for (const x of [-24, -19, -14, -9]) {
    addBox(b, x, x + 3.3, base + 3.22, base + 5.14, -16, -9, FRAME);
    for (let j = 0; j < 5; j++) {
      const z = -15.6 + 1.28 * j;
      addBox(d, x + .24, x + 3.06, base + 5.12, base + 5.3, z, z + .86, GRAY);
    }
  }
  const tower = [plan[3],plan[6],plan[5],plan[4]];
  bays(tower, ({ len, p, quad, bar }, i, first, n) => {
    const side = i % 2, width = len / n;
    pane(b, face(p, 0, len, base, roof), first, first + n, 0, rows, side ? 0xabbbc4 : 0xffffff);
    for (let j = 0; j < n; j++) {
      const x = j * width, major = j % 3 === 0 || j === n - 1;
      const t = side ? .155 : major ? .52 : .28;
      if (major) bar(b, x, x + t, base, roof, .075, .55, FRAME);
      else quad(b, x, x + t, base, roof, .24, IVORY);
      quad(d, x + width * .6, x + width * .6 + .097, base, roof, .165, STEEL);
      if (!side && major) for (const r of [2, 6, 11, 15]) {
        const y = base + r * step;
        quad(d, x + t + .12, x + t + .69, y, y + step * 1.76, .22, GLASS);
      }
    }
    if (!side) {
      // A deep order of paired white fins continues from the ballroom
      // windows to the lower edge of the bedroom grid.
      for (let j = 0; j < n; j += 3) {
        const x = j * width;
        bar(d, x, x + .48, 5.26, base + 3 * step, .33, .81, FRAME);
        quad(d, x + .61, x + .88, 5.26, base + 3 * step, .63, FRAME);
      }
      if (i === 2) {
        for (let j = 0; j < n; j++) {
          const x = j * width, inner = Math.abs(x + width / 2 - len / 2) < 12;
          foyer(b, face(p, x + .53, x + width, base + .48, base + 4.1, .19), inner ? 1 : 5 + j % 3);
          if (inner) light(d, face(p, x + .53, x + width, base - 1.31, base - .61, .47), 'lobby', 0xbeb29e);
        }
      }
    }
    for (let r = 0; r < rows; r++) {
      const y = base + r * step;
      const major = r === 0 || r === 3 || r === 12 || r === 18;
      quad(b, 0, len, y, y + (major ? .66 : .21), major ? .39 : .17, major ? FRAME : STEEL);
      quad(d, 0, len, y + 1.1, y + 1.19, .204, FRAME);
      if (!side && r === 3) for (let j = 0; j < n; j += 3)
        light(d, face(p, j * width + .3, j * width + .66, y - .23, y, .56), 'white');
    }
    quad(b, 0, len, roof - 1.03, roof, .42, GLASS);
    for (let j = 0; j < n * 3; j++) {
      const x = j * width / 3;
      quad(d, x, x + .115, roof - 2 * step, roof + .93, .55, FRAME);
    }
    light(b, face(p, .45, 1.07, roof - .61, roof, .64), 'red');
  }, 3.13);
  cornice(L, tower, roof, roof + .93, FRAME, .47);
  plant(L, rect(-19.1, 8.7, 13.9, 19.63), roof + .87, top, GLASS);
  return [{ pts: plan, h: base + 3.31 }, { pts: tower, h: top }];
}
