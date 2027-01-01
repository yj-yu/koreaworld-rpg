import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';
import { panel } from '../regional-highrises/windows.mjs';

// The first half of each sheet holds floors 4 to 23. The same UV
// space in the second half covers floors 24 to 42 and the roof lounge.
const rows = 20, pixels = 10, height = 256;
export function glazing({ number, floors }) {
  const L = leveledGlass({ rows, pixels, height, nightWidth: 128 });
  const { day, night } = L;
  const rng = mulberry32(number * 12373);
  for (let j = 0; j < rows; j++) {
    let lit, hue, dim;
    for (let col = 0; col < 64; col++) {
      if (col % 2 === 0) {
        lit = rng() < .34;
        hue = rng() < .84 ? [255, 213, 158] : [192, 215, 249];
        dim = .45 + .35 * rng();
      }
      const shade = rng() < .27, cut = rng() < .51 ? 6 : 3;
      const blue = 79 + 28 * rng() + 26 * Math.floor(col / 32) + j * .83;
      const sky = [blue * .84, blue + 14, blue + 33];
      for (let i = 0; i < 4; i++) for (let k = 0; k < pixels; k++) {
        const y = 255 - j * pixels - k;
        const curtain = shade && (k >= cut || i === 1);
        const rail = k === 0 || k === 3;
        const value = k === 0 ? [207, 205, 199] : k === 3 ? [143, 150, 156] :
          sky.map(v => v * (k === 9 ? .42 : !i ? .67 : curtain ? 1.34 : k < 3 ? .8 : 1));
        paint(day, col * 4 + i, y, value);
        if (i % 2) continue;
        const glow = lit && !rail ? dim * (k < 3 ? .34 : curtain ? .58 : k === 8 ? 1 : k === 9 ? .31 : .82) : 0;
        const tint = rail ? [94, 90, 83] : [23, 26, 31];
        paint(night, col * 2 + i / 2, y, hue.map((v, c) => v * glow + tint[c]));
      }
    }
  }
  // Bronze light washing up the corner ribs and down from the parapet.
  // One strip is shared between all three arms, even on the close mesh.
  for (const map of [day, night]) for (let y = 25; y < 55; y++) {
    const blend = .38 + .62 * Math.pow((y - 25) / 29, .92);
    for (let x = 0; x < map.width; x++) {
      const wave = .96 + .04 * Math.sin(8 * Math.PI * x / map.width);
      paint(map, x, y, map === day ? [218, 207, 190] : [255, 194, 116].map(v => v * blend * wave));
    }
  }

  const count = floors - 3;
  const room = (k, e, key, a, c, lo, hi, tint, depth, start = 0, end = count) => {
    const bays = Math.max(1, Math.round((c - a) / 1.83));
    const at = j => lo + (hi - lo) * (j - start) / (end - start);
    for (const side of [0, 1]) {
      const split = side * rows;
      const bottom = Math.max(start, split), top = Math.min(end, split + rows);
      if (top <= bottom) continue;
      const u = (key * 7 + number * 3 + side * 11) % (33 - bays) + side * 32;
      L.pane(k, panel(e, a, c, at(bottom), at(top), depth), u, u + bays, bottom - split, top - split, tint);
    }
  };
  return { ...L, room };
}
