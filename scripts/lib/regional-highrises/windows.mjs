// Building-specific windows for the two wings and the recessed service bay.
// One colour map and one light map carry all apartments, canopy lights and
// lobby details. No room state or light is allocated when the game runs.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';

export const panel = ({ p }, a, b, lo, hi, off = 0) =>
  [p(a, lo, off), p(a, hi, off), p(b, hi, off), p(b, lo, off)];

export const pearl = 0xe6e2d9, charcoal = 0x38434c, steel = 0x7b878e;
export const brick = 0x81584b, bronze = 0x9a7966, pale = 0xdac7ac;

// The soffit and the top of the green core catch indirect light. These
// two gradients use spare rows above the apartments. The first half of
// the image spans one green wall, the second half the whole ceiling.
function paintCrown(day, night, bottom) {
  for (const image of [day, night]) {
    const half = image.width / 2;
    for (let row = 0; row <= 35; row++) {
      for (let x = 0; x < image.width; x++) {
        const wall = x < half;
        const u = Math.min(1, ((x % half) + .5) / half);
        const side = Math.sin(u * Math.PI), high = Math.min(1, row / 32);
        const across = Math.sin(high * Math.PI);
        const shade = wall ? (.12 + .79 * high * high) * (.59 + .41 * side)
          : .29 + .65 * Math.sqrt(side * across);
        const rgb = image === day ? (wall ? [100, 165, 151] : [85, 98, 109]) :
          (wall ? [176, 233, 213] : [254, 242, 209]).map(c => c * shade);
        paint(image, x, bottom - row, rgb);
      }
    }
  }
}

// The horizontal run of windows starts at a different flat on each
// elevation. Keep the ends within the room atlas, away from the lobby.
export function windows(site) {
  const { form, floors, x, z } = site, tall = form === 'ilsan';
  // In Ilsan the first 28 rows are in the left half, the next 28 in
  // the right. A day map and a night map for all six buildings together
  // now take less space than the two models they replace.
  const rows = floors - 3, pixels = tall ? 7 : 5, height = 256;
  const split = tall ? 28 : rows, columns = tall ? 32 : 64;
  if (rows > split * 2) throw Error('Apartment atlas full');
  const L = leveledGlass({ rows: split, pixels, height, nightWidth: tall ? 128 : 512 });
  const rng = mulberry32(x * 7919 + z), { day, night } = L;
  // Slot seven carries the brick base in Ilsan and cut stone in Ochang.
  // Keep the lobby and the wall in the same material at pavement height.
  for (let j = 0; j < 20; j++) {
    for (let i = 0; i < 32; i++) {
      const joint = tall ? ((i + (j >> 1) % 2 * 4) % 8 === 0 || j % 2 === 0) : (j % 4 === 0 || i % 9 === 0);
      const shade = (joint ? tall ? -9 : -19 : 0) + ((i * 7 + j * 3) % 6) - (j > 16 ? 22 : j < 3 ? 13 : 2);
      const colour = tall ? [135, 96, 82] : [124, 130, 136];
      paint(day, 224 + i, j + 4, colour.map(c => c + shade));
    }
    for (let x = night.width * 7 / 8; x < night.width; x++) {
      paint(night, x, j + 4, [0, 0, 0]);
    }
  }
  if (tall) paintCrown(day, night, height - split * pixels - 1);
  const mid = tall ? 26 : -1;
  const spandrel = tall ? [230, 216, 201] : [212, 218, 222];
  for (let row = 0; row < rows; row++) {
    let home, kelvin, end = 0;
    for (let column = 0; column < columns; column++) {
      if (column === end) {
        end += 2 + Math.floor(3 * rng());
        home = row !== mid && rng() < (tall ? .205 : .16);
        kelvin = rng() < (tall ? .61 : .43) ? [173, 216, 255] : rng() < .7 ? [254, 200, 138] : [250, 228, 190];
      }
      const on = home && rng() < .74;
      const shade = rng(), curtains = rng() < .19, cool = rng() < .43;
      const value = shade * 30 + row * .36 + (curtains ? 26 : 0);
      for (let py = 0; py < pixels; py++) {
        const y = height - 1 - (row % split) * pixels - py;
        const pane = column + (row >= split ? columns : 0);
        const sill = py < (tall ? 2 : 1) || (tall && py === pixels - 1 && column % 3 === 0);
        const sky = value + 2 * py;
        for (let u = 0; u < 4; u++) {
          const beam = u === 0;
          const rgb = row === mid ? [45, 63, 72] :
            sill ? spandrel.map(v => v - (py === 0 ? 24 : 0)) :
            beam ? (tall ? [152, 143, 132] : [191, 199, 205]) :
            [65 + sky, 90 + sky, (cool ? 114 : 103) + sky];
          paint(day, 4 * pane + u, y, rgb);
        }
        const span = night.width / 64;
        for (let u = 0; u < span; u++) {
          // Two light samples per flat suffice in Ilsan. The four
          // daytime samples retain the finer grid of the casements.
          const bar = !tall && (u < 2 || (u === 5 && column % 3 === 1));
          const ceiling = py === pixels - 2 ? .2 : .026 * py;
          const level = !on || sill || bar ? .001 : tall ?
            ((curtains ? .4 : .78) + ceiling) * (u === 0 ? .44 : 1) :
            (curtains ? .39 : .76) + ceiling - (u === 2 && !curtains ? .23 : 0);
          paint(night, span * pane + u, y, kelvin.map(c => c * level));
        }
      }
    }
  }
  const room = (k, e, index, a, b, lo, hi, colour = 0xffffff, off = 0, start = 0, stop = rows) => {
    const count = Math.max(1, Math.round((b - a) / (tall ? 2.18 : 1.87)));
    if (count >= columns || stop > rows || start >= stop) throw Error('Invalid window range');
    const x = index * 13 + site.number * 7;
    const y = lo + (hi - lo) * (Math.min(split, stop) - start) / (stop - start);
    if (start < split) {
      const from = x % (columns - count);
      L.pane(k, panel(e, a, b, lo, y, off), from, from + count, start, Math.min(stop, split), colour);
    }
    if (stop > split) {
      const from = columns + (x + index * 4) % (columns - count);
      L.pane(k, panel(e, a, b, Math.max(lo, y), hi, off), from, from + count,
        Math.max(0, start - split), stop - split, colour);
    }
  };
  return { ...L, room, rows, mid };
}
