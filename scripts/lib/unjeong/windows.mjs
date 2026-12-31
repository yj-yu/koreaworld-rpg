import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';
import { panel } from '../regional-highrises/windows.mjs';

// The lower and upper 23 rows sit side by side. A pane gets four
// colour columns and two light columns. Vary where each elevation
// samples the shared image, even between units in the same block.
const rows = 23, pixels = 9, height = 256;
export function materials({ x, z }) {
  const L = leveledGlass({ rows, pixels, height, nightWidth: 128 });
  const rng = mulberry32(1531 * x + z);
  const { day, night } = L;
  for (let k = 0; k < 64; k++) {
    for (let j = 0; j < rows; j++) {
      const linen = rng() < .31;
      const open = linen ? Math.floor(rng() * 6) : -1;
      const lit = rng() < .54;
      const c = rng() < .83 ? [253, 220, 164] : rng() < .56 ? [224, 227, 232] : [209, 227, 251];
      const scatter = rng() * 26;
      const gain = .65 + rng() * .43;
      for (let v = 0; v < pixels; v++) {
        const y = height - j * pixels - v - 1;
        const spandrel = v < 2 || v === 8;
        for (let i = 0; i < 8; i += 2) {
          const blind = linen && (i <= open || i >= 7);
          const shadow = i === 0 || i === 6 || v === 2;
          const blue = 63 + scatter + (blind ? 31 : 0) + (i > 5 ? -12 : 0) + v * 3;
          const colour = spandrel ? [184, 191, 198] : shadow ? [61, 78, 92] : [blue, blue + 26, blue + 43];
          paint(day, k * 4 + i / 2, y, colour);
          if (i % 4 === 0) {
            const intensity = lit && !spandrel && v > 2 ? gain * (blind ? .39 : v === 7 ? 1.18 : .79) *
              (i === 0 ? .69 : 1) : 0;
            paint(night, k * 2 + i / 4, y, c.map(n => n * intensity));
          }
        }
      }
    }
  }
  // The metal screens and green curtain wall share the unused band.
  // The first half wraps the shopping centre. The other half carries
  // the gradient of a recessed metal louvre on each tower.
  for (const img of [day, night]) {
    for (let x = 0; x < img.width; x++) {
      const u = x * 256 / img.width;
      for (let y = 24; y < 49; y++) {
        const green = u < 128;
        const seam = green ? u % 9 === 0 : u % 4 === 0;
        const glow = green ? .36 + .34 * Math.cos(u * .18) ** 4 : u < 192 ? .26 + .58 * ((48 - y) / 24) ** 2 : .035 + .08 * ((48 - y) / 24) ** 3;
        const pale = green ? [162, 201, 188] : [117, 155, 182];
        const light = green ? [197, 224, 190] : u < 192 ? [53, 193, 244] : [223, 212, 172];
        const tone = seam ? .48 : .84 + .14 * Math.cos(u + y * .25);
        const value = img === day ? pale.map(v => v * tone) : light.map(v => v * tone * glow);
        paint(img, x, y, value);
      }
    }
  }
  return L;
}

export function apartments(L, { number, floors }) {
  const count = floors - 3;
  const room = (k, e, key, a, b, lo, hi, tint, depth, first = 0, stop = count) => {
    const span = Math.max(1, Math.round((b - a) / 1.72));
    const at = row => lo + (hi - lo) * (row - first) / (stop - first);
    const shift = key * 17 + number * 7;
    for (const upper of [0, 1]) {
      const base = rows * upper, left = Math.max(base, first), right = Math.min(stop, base + rows);
      if (right <= left) continue;
      const start = (shift + upper * 11) % (33 - span) + upper * 32;
      L.pane(k, panel(e, a, b, at(left), at(right), depth), start, start + span, left - base, right - base, tint);
    }
  };
  return { ...L, rows: count, room };
}
