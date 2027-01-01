// A horizontal half of each atlas spans 34 floors. The split lets the
// 70-storey tower keep its floor rhythm without a larger night image.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';
import { panel } from '../regional-highrises/windows.mjs';
const rows = 34, pixels = 6;

export function windows(key) {
  const L = leveledGlass({ rows, pixels, height: 256, nightWidth: 128, deflateStrategy: 0 });
  const { day, night } = L;
  const downtown = key >= 300, blue = downtown && key < 400;
  const rng = mulberry32(10337 * key);
  for (let j = 0; j < rows; j++) {
    let hue, dim;
    for (let col = 0; col < 64; col++) {
      // Adjacent windows often share a light switch, but not a blind.
      if (col % 2 === 0) {
        hue = rng() < .76 ? [253,202,141] : [190,212,255];
        dim = rng() < (blue ? .46 : .37) ? .34 + .56 * rng() : 0;
      }
      const shade = rng() < .23, open = 2 + Math.floor(4 * rng());
      const level = j + 34 * Math.floor(col / 32);
      const r = 53 + 21 * rng() + level * .82;
      const sky = blue ? [r + 14, r + 35, r + 53] : [r + 22, r + 49, r + 56];
      for (let p = 0; p < 4; p++) for (let k = 0; k < pixels; k++) {
        const y = 255 - pixels * j - k;
        const bar = !p && !blue;
        const shaded = shade && (k >= open || p === 3);
        const c = k === 0 ? (blue ? [159,174,193] : [246,244,241]) :
          bar ? downtown ? [227,230,232] : [238,233,217] :
          sky.map(v => v * (k === 1 ? .81 : k === 5 ? .73 : shaded ? 1.49 : p === 1 ? .92 : 1.13));
        paint(day, 4 * col + p, y, c);
        if (p % 2) continue;
        // The room mask shares two halves. The upper half begins with
        // floor 38. Keep both refuge floors dark and the lounge warm.
        const refuge = blue && (level === 16 || key === 301 && level === 46);
        const lounge = key === 301 && level === 63;
        const gain = refuge ? 0 : lounge ? .52 + (col%5)*.06 : dim;
        const power = gain * (k === 0 ? 0 : k === 1 ? .27 : k === 5 ? .39 : shaded ? .61 : k === 4 ? .94 : .79);
        const tint = k === 0 ? [53,53,57] : [15,19,27];
        const glow = lounge ? [248,202,134] : hue;
        paint(night, 2 * col + p / 2, y, glow.map((v, i) => power * v + tint[i]));
      }
    }
  }
  // The open steel screens use a dark gradient between spotlights.
  for (const map of [day, night]) for (let y = 25; y < 52; y++) {
    for (let x = 0; x < map.width; x++) {
      const u = x / map.width;
      const fin = Math.floor(u * 64) % 4 === 0;
      const light = (.24 + .76 * (y - 25) / 26) * (.67 + .3 * Math.cos(22 * Math.PI * u));
      const glass = blue || key >= 400 ? [122,198,255] : [255,194,118];
      const brushed = key >= 400 ? [65,82,108] : [184,195,196];
      paint(map, x, y, map === day ? brushed.map(v => fin ? .64 * v : v) : glass.map(v => v * light));
    }
  }

  function room(k, e, n, a, c, lo, hi, tint, depth, first, end) {
    if (c <= a || hi <= lo || end <= first || end > 2 * rows) throw Error('Invalid window bay');
    const bays = Math.max(1, Math.min(32, Math.round((c - a) / (blue ? 1.84 : 2.13))));
    const at = j => lo + (hi - lo) * (j - first) / (end - first);
    for (const side of [0, 1]) {
      const base = rows * side;
      const x = (n * 11 + key * 5 + 3 * side) % (33 - bays) + side * 32;
      const b = Math.max(first, base), t = Math.min(end, base + rows);
      if (b >= t) continue;
      L.pane(k, panel(e, a, c, at(b), at(t), depth), x, x + bays, b - base, t - base, tint);
    }
  }
  return { ...L, room };
}
