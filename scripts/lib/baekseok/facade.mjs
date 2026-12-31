import { mulberry32, slab, walls } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';
import { panel } from '../regional-highrises/windows.mjs';

export { panel };
export const brass = 0xb18955, iron = 0x343e48, cream = 0xe4d2ad;
export const dove = 0xdbd9d2, stone = 0xae9a82, dark = 0x56453a;
export const brick = 0xa6694e, roof = 0x635d59;

export function shell(b, plan, lo, hi, finish, cap = roof) {
  walls(plan, e => e.quad(b, 0, e.len, lo, hi, 0, finish));
  slab(b, plan, hi, cap);
}

// Ground-floor curtain wall. Cool daylight reaches the stone piers.
// At night long ceiling fittings and one row of transoms stay visible.
function civicLobby(day, night) {
  for (let slot = 5; slot <= 7; slot++) {
    for (let u = 0; u < 32; u++) for (let y = 0; y < 20; y++) {
      const x = slot * 32 + u, row = y + 4;
      const pier = u < 2 || u > 29;
      const span = y === 4 || y === 14;
      const reflection = Math.max(0, 1 - Math.abs(.25 * (u - slot * 5) - y * .3));
      const k = (slot - 6) * 6 + reflection * 36 - y * 1.48;
      const pane = [126 + k, 155 + k, 164 + k];
      paint(day, x, row, pier || span ? [65, 87, 93] : pane);
      const west = u < 16;
      const lamp = y === 6 && (slot === 5 && u > 7 && u < 15 || slot === 6 && u > 19 && u < 25);
      const desk = y > 11 && y < 15 && (slot === 5 ? u > 10 && u < 24 : slot === 6 && u > 17 && u < 23);
      const light = slot === 7 ? .086 : slot === 5 ? (west ? .41 : .31) : (west ? .14 : .33);
      const vertical = .39 + .63 * Math.max(0, 1 - Math.abs(y - 6) / 9);
      const glow = pier || span ? .028 : lamp ? .83 : desk ? .46 :
        light * vertical * (u % 8 === 0 ? .53 : 1) + .072 * reflection;
      const tint = slot === 7 ? [161, 195, 228] : [251, 220, 176];
      paint(night, x, row, tint.map(c => glow * c));
    }
  }
  // Leave a four-texel margin for lower mip levels at both ends of
  // the white wall. The lamp swatches are immediately across the seam.
  for (let x = 0; x < 256; x++) for (let r = 0; r < 4; r++) {
    for (const y of [24 + r, 124 + r]) {
      paint(day, x, y, [241, 239, 232]);
      paint(night, x, y, [0, 0, 0]);
    }
  }
}

// The tall wing has two stepped openings per bay. One post drops
// below its neighbour while the opposite post rises above the sill.
// Eight rows repeat above the midline with a different horizontal offset.
// The right quarter holds the other wing's narrow vertical windows.
function civicGlass(L, rng) {
  const { day, night } = L;
  civicLobby(day, night);
  function tile(x, y, glass, amount, seam, edge) {
    const k = seam ? 14 : 0;
    const shade = edge ? .56 : .97;
    const wall = [241 - k, 239 - k, 232 - k];
    paint(day, x, y, glass ? [49, 72, 89].map(c => c * shade) : wall);
    paint(night, x, y, glass ? [195, 223, 248].map(c => amount * c * shade) : [0, 0, 0]);
  }
  for (let bay = 0; bay < 8; bay++) {
    for (let j = 0; j < 8; j++) {
      const level = () => rng() < .23 ? .3 + .48 * rng() : .005;
      const glow = [level(), level()];
      for (let v = 0; v < 12; v++) for (let u = 0; u < 24; u++) {
        const leg = u >= 2 && u < 5 && v >= 3 && v < 7 ||
          u >= 19 && u < 22 && v >= 5 && v < 9;
        const rail = (u >= 5 && u < 10 || u >= 14 && u < 19) && v >= 5 && v < 7;
        const x = bay * 24 + 23 - u, y = 123 - j * 12 - v;
        const seam = !(u % 6) || !(v % 4);
        tile(x, y, leg || rail, glow[+(u >= 12)], seam, v === 6 || v === 8 || u === 4 || u === 19);
      }
    }
    for (let j = 0; j < 12; j++) {
      const glow = rng() < .2 ? .44 + rng() * .33 : .01;
      for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) {
        const glass = u >= 2 && u < 6 && v >= 1 && v < 7;
        tile(192 + 8 * bay + u, 123 - j * 8 - v, glass, glow, !u || !v, v === 6 || u === 2);
      }
    }
  }
  return L;
}

// A compact pair of 256 by 128 maps carries the entire elevation.
// The eighth storefront swatch is used for masonry. Night lighting is
// precomputed from each room group, with the shopfronts lit separately.
export function buildKit(site) {
  // Split the 16 residential floors into two runs of eight. The
  // spare rows between shops and apartments give the pavement and
  // its light spills a gutter on both sides even on distant mip levels.
  const rows = site.number === 1 ? 8 : 17, pixels = 6;
  const L = leveledGlass({ rows, pixels, height: 128, nightWidth: 256 });
  const { day, night } = L, rng = mulberry32(site.number * 379);
  if (site.number === 3) return civicGlass(L, rng);
  for (let j = 0; j < 20; j++) {
    for (let i = 0; i < 32; i++) {
      const band = (i + 3 * ((j >> 1) % 2)) % 7;
      const k = (j % 2 === 0 || !band ? -13 : 0) + Math.round(rng() * 7);
      paint(day, i + 224, j + 4, [174 + k, 110 + k, 82 + k]);
      paint(night, i + 224, j + 4, [0, 0, 0]);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < 64; i++) {
      const shade = 2 * j + Math.round(rng() * 29);
      const on = rng() < .27, warm = rng() < .66;
      for (let v = 0; v < pixels; v++) {
        for (let u = 0; u < 4; u++) {
          const x = 4 * i + u, y = 127 - pixels * j - v;
          const frame = !u || v <= 1;
          const light = (warm ? [252, 192, 125] : [188, 219, 253])
            .map(c => c * (!on || frame ? 0 : v === pixels - 1 ? .83 : u === 1 ? .41 : .63));
          const p = shade + v * 3;
          paint(day, x, y, frame ? [218, 216, 207] : [54 + p, 78 + p, 97 + p]);
          paint(night, x, y, light);
        }
      }
    }
  }
  const panes = (k, e, i, a, b, lo, hi, n, levels, tint = 0xffffff, off = 0) => {
    if (n < 1 || n >= 64 || levels < 1 || levels > 16) throw Error('Window range');
    for (let row = 0; row < levels; row += rows) {
      const stop = Math.min(row + rows, levels);
      const y = k => lo + k * (hi - lo) / levels;
      const from = ((i + 3) * 11 + site.number * 23 + row * 3) % (64 - n);
      L.pane(k, panel(e, a, b, y(row), y(stop), off), from, from + n, 0, stop - row, tint);
    }
  };
  return { ...L, panes };
}

// Shop transoms, recessed light and metal frames share one texture.
// The dark panes break up long runs of lit shops after closing time.
export function storefront(L, e, a, c, floor, high, slot, off, mullion = true) {
  const { b, d } = L, { quad } = e;
  L.foyer(b, panel(e, a, c, floor, high, off), slot);
  const at = (a + c) / 2;
  for (const x of mullion ? [a, at, c] : [a, c])
    quad(d, x - .061, x + .061, floor, high, off + .09, iron);
  quad(d, a, c, high - .86, high - .75, off + .08, iron);
  quad(d, a, c, floor, floor + .21, off + .15, dark);
}

// A door inside the wall line, a pair of glazed returns and a canopy
// above walking height. Only the two side piers reach the ground.
export function entrance(L, e, center, width, floor, wall, metal) {
  const { b, d } = L, { quad, p, bar } = e;
  const a = center - width / 2, c = center + width / 2;
  quad(b, a, c, -6, floor - 1.27, -.32, wall);
  for (const x of [a, c]) {
    bar(b, x - .23, x + .23, floor - 1.36, floor + 4.75, -.39, .32, metal);
    L.light(d, panel(e, x - .065, x + .065, floor + 1.14, floor + 3.81, .38), 'white');
  }
  for (let j = 0; j < 4; j++) {
    const x = a + j * width / 4, t = x + width / 4;
    L.foyer(b, panel(e, x, t, floor - 1.29, floor + 4.24, -.34), j % 2);
    // A separate transom brings the ceiling reflection forward of
    // the doorway at eye height, and drops out with the door hardware.
    L.foyer(d, panel(e, x + .078, t - .078, floor + 3.26,
      floor + 4.02, -.26), j % 2 ? 4 : 3, 0xbbcad0);
    bar(d, x - .064, x + .064, floor - .44, floor + 4, -.36, -.22, iron);
    quad(d, x, t, floor + 1.12, floor + 1.2, -.2, metal);
    if (j === 1 || j === 2) {
      const at = j === 1 ? t - .19 : x + .19;
      bar(d, at - .043, at + .043, floor + .79, floor + 1.71, -.26, -.12, brass);
    }
  }
  quad(b, a, c, floor + 3.1, floor + 3.26, -.21, iron);
  bar(b, a - .51, c + .51, floor + 4.07, floor + 4.68, -.4, 2.87, metal);
  bar(b, a - .59, c + .59, floor + 4.17, floor + 4.29, .38, 2.95, iron);
  L.light(b, panel(e, a - .36, c + .36, floor + 4.46, floor + 4.56, 2.94), 'lobby');
  for (let j = 0; j < 6; j++) {
    const t = a + (j + .5) * width / 6;
    L.light(d, [p(t - .12, floor + 4, 1.1), p(t + .12, floor + 4, 1.1),
      p(t + .12, floor + 4, 1.41), p(t - .12, floor + 4, 1.41)], 'lobby');
  }
}
