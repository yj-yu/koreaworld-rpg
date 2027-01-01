import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';

// Top to bottom in UV space. 24 scanlines for trims and lobbies,
// then the curved media wall, then 30 guest floors above the pool.
// One diffuse and one light map serve both towers and the podium.
export const deck = 62, cornice = 162.7, lobby = 12.5;
export const steel = 0x657b84, white = 0xebedec, sea = 0x244856, core = 0x2a3941;
export const pane = ({ p }, a, c, low, high, off = 0) =>
  [p(a, low, off), p(a, high, off), p(c, high, off), p(c, low, off)];

// A staggered light grid. The colours are an original still gradient
// across the bend, with no video, text, per-frame code or point lights.
function mediaWall(day, night) {
  for (let y = 24; y < 136; y++) {
    const row = Math.floor(y / 4), t = (row - 5.5) / 28;
    for (let x = 0; x < 256; x++) {
      const i = (x + 2 * (row % 2)) % 4, j = y % 4;
      const s = (x - i + 2) / 256;
      const corner = (i === 0 || i === 3) && (j === 0 || j === 3);
      const grain = corner ? .64 : j === 0 ? 1 : j === 3 ? .82 : .95;
      paint(day, x, y, [235, 239, 244].map(c => c * grain));
      const line = .45 + .31 * Math.sin(7.5 * s + 1.68);
      const aqua = Math.exp(-36 * (line - t) ** 2) * (.21 + .74 * s);
      const wave = .5 + .5 * Math.sin(15 * s + 4.58 * t + .54);
      const rose = Math.min(1, .16 + .91 * wave + .15 * t);
      const hue = [183 * rose + 43 - 74 * aqua, 37 + 125 * aqua + 22 * wave, 219 - 103 * rose + 83 * aqua];
      const shine = corner ? .08 : i === 1 || j === 2 ? .98 : .76;
      paint(night, x, y, hue.map(c => c * shine));
    }
  }
}

export function glazing() {
  const L = leveledGlass({ rows: 30, pixels: 4, height: 256, nightWidth: 256, screenPitch: 2.14, deflateStrategy: 0 });
  mediaWall(L.day, L.night);
  // The last foyer slot is free. Put ripples from the ochre pool
  // liner and the blue-green underwater lights in the same two maps.
  for (let k = 0; k < 20; k++) for (let i = 0; i < 32; i++) {
    const u = (i - 15.5) / 14, v = (k - 9.5) / 8;
    const wave = .84 + .09 * Math.sin(u * 17 + v * 9) + .11 * Math.cos(13 * u - 27 * v);
    const glow = Math.pow(.5 + .5 * Math.cos(Math.atan2(v, u) * 8), 4);
    const rim = Math.exp(-11 * (Math.hypot(u, v) - .85) ** 2);
    const spill = .68 + .11 * rim + .42 * glow * rim;
    paint(L.day, i + 224, k + 4, [191, 182, 122].map(c => wave * c));
    paint(L.night, i + 224, k + 4, [54, 135, 127].map(c => c * spill * wave));
  }
  const rng = mulberry32(905149);
  for (let u = 0; u < 64; u++) {
    const face = Math.cos(u * .23);
    for (let j = 0; j < 30; j++) {
      const high = j / 29, reflected = high < .46 && rng() < .42;
      const value = (reflected ? 27 : 51) + 91 * high + 16 * face + rng() * 31;
      const blue = [value * .97, value + 69 + 15 * (1 - high), value + 65 + 30 * high];
      const shade = rng() < .16, lit = rng() < .64 || j >= 28;
      const warm = rng() < .9;
      const hue = warm ? [230, 172 + 28 * rng(), 116] : [180, 212, 228];
      const intensity = .44 + rng() * .53;
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
        const y = 255 - j * 4 - k, x = u * 4 + i;
        const glass = i && k;
        const curtain = shade && i > 1;
        const gain = glass ? (curtain ? 1.29 : i === 3 ? .89 : 1) : k ? .76 : .6;
        paint(L.day, x, y, blue.map(c => c * gain));
        const level = !lit ? 0 : intensity * (!glass ? i ? .08 : .45 : curtain ? .47 : k === 3 ? 1 : .86);
        const ambient = glass ? [22, 31, 49] : [11, 17, 24];
        paint(L.night, x, y, hue.map((c, i) => c * level + ambient[i]));
      }
    }
  }
  return L;
}
