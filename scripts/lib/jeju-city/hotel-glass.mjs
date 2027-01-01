// Ground floor and rooms share one diffuse map and one light map.
// The wider stone reveals are geometry. A room's curtains, desk light
// and reflected sky are painted once here, never changed per frame.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';

export const pane = ({ p }, a, c, low, high, off = 0) =>
  [p(a, low, off), p(a, high, off), p(c, high, off), p(c, low, off)];
export const box = (x0, x1, z0, z1) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
export const porcelain = 0xeee9de, dark = 0x29343c, silver = 0xb8bcc0, copper = 0xa76f4b;

// Each strip covers 16 of the 64 window bays in UV space.
// Reuse the spare 18 rows for stone washed from below, a frosted
// lightbox, pool water and the lights at the foot of the tower.
function accent({ day, night }) {
  for (const img of [day, night]) {
    const width = img.width / 4;
    for (let x = 0; x < img.width; x++) {
      const band = Math.floor(x / width);
      const u = (x % width) / width;
      for (let j = 0; j < 19; j++) {
        const t = j / 18;
        const pool = .75 + .17 * Math.sin(8 * u + 31 * t) + .08 * Math.cos(39 * u + 9 * t);
        const wash = (.71 + .29 * Math.cos(u * 4 * Math.PI)) * (.08 + .75 * t ** 2);
        const frosted = .77 + .12 * Math.sin(u * 6 + t * 3) - .13 * Math.cos(2 * Math.PI * t);
        const slats = (.73 + .25 * Math.cos(10 * Math.PI * u)) * (.23 + .72 * t);
        const tone = img === day ? [[235,228,216], [223,228,224], [82,172,183], [142,137,110]][band]
          : [[214,180,129], [243,234,212], [33,145,205], [214,153,69]][band];
        const gain = img === day ? [1, .96, pool, .91][band] : [wash, frosted, pool, slats][band];
        paint(img, x, j + 24, tone.map(c => c * gain));
      }
    }
  }
}

// Low, warm light on the garden wing. Baked falloff gives the
// projecting canopy its bronze face at night without local lights.
function gardenLight({ day, night }) {
  for (const img of [day, night]) {
    const w = img.width / 4;
    for (let x = 0; x < img.width; x++) for (let j = 0; j < 23; j++) {
      const column = Math.floor(x / w), t = j / 22, u = (x % w) / w;
      const fade = .17 + .34 * t ** 3 + .06 * Math.cos(u * Math.PI * 2);
      const glow = (.49 + .45 * t) * (.87 - .13 * Math.cos(2 * Math.PI * u));
      const ripple = .73 + .17 * Math.sin(11 * u + 31 * t) + .08 * Math.cos(58 * u - 17 * t);
      const tone = img === day ? [[245,243,235],[164,111,73],[75,172,186],[151,122,87]][column]
        : [[161,146,122],[253,163,76],[41,159,191],[225,175,99]][column];
      const gain = img === day ? [1,.95,ripple,.8][column] : [fade,glow,ripple,.46 * glow][column];
      paint(img, x, j + 24, tone.map(c => c * gain));
    }
  }
}

export function swatch(L, points, band, span = 14.08) {
  L.screen(L.b, points, band * 16 + .63, band * 16 + 15.37, span, span, 0xffffff);
}

export function rooms(curtain) {
  const rows = curtain ? 17 : 9, pixels = curtain ? 5 : 9;
  const L = leveledGlass({ rows, height: 128, pixels, nightWidth: 128, deflateStrategy: 0 });
  if (curtain) accent(L);
  else gardenLight(L);
  const rng = mulberry32(curtain ? 87904 : 87905);
  for (let floor = 0; floor < rows; floor++) {
    const dining = curtain && floor === 16;
    let lit = false, heat = 0;
    for (let col = 0; col < 64; col++) {
      // The curved tower has two tall panes per room. The garden
      // elevation uses a single recessed window for each room.
      if (!curtain || col % 2 === 0) {
        lit = rng() < (dining ? .94 : curtain ? .35 : .39);
        heat = .45 + .55 * rng();
      }
      const tint = dining ? 79 : curtain ? 34 : 73;
      const grey = tint + Math.round(22 * rng()) + floor * 1.81;
      const screen = rng() < .28, warm = rng() < .83;
      const sky = [grey, grey + 17, grey + 32];
      const colour = warm ? [255, 197, 114] : [208, 226, 252];
      for (let row = 0; row < pixels; row++) {
        const y = 127 - floor * pixels - row;
        for (let k = 0; k < 4; k++) {
          const shade = screen && k > 1 && !dining;
          const sill = row === 0 || curtain && row === 1 && !dining;
          const daylight = (.84 + .16 * row / pixels) * (sill ? .54 : shade ? 1.45 : 1);
          paint(L.day, col * 4 + k, y, sky.map(c => daylight * c));
          if (k % 2) continue;
          const brightness = !lit || sill ? .009 :
            heat * (shade ? .25 : !k && curtain && !dining ? .43 : row === pixels - 2 ? 1 : .76);
          paint(L.night, col * 2 + k / 2, y, colour.map(c => brightness * c));
        }
      }
    }
  }
  return L;
}

export function storefront(L, e, start, end, lo, hi, count, slot, split) {
  const { b, d } = L;
  for (let i = 0; i < count; i++) {
    const a = start + (end - start) * i / count, c = start + (end - start) * (i + 1) / count;
    L.foyer(b, pane(e, a, c, lo, hi, .094), (i + slot) % 7);
    e.bar(d, a, a + .136, lo, hi, .09, .314, silver);
    e.quad(d, a, c, split, split + .17, .238, dark);
    const centre = (a + c) / 2;
    e.quad(d, centre - .05, centre + .05, lo + .1, split, .14, dark);
  }
}

export function portal(L, e, x, y, width, shade, offset = .38) {
  const { b, d } = L;
  const { quad, bar, p } = e;
  const a = x - width * .5, c = x + width * .5;
  const head = y + 4.22;
  for (let i = 0; i < 6; i++) {
    const l = a + i * width / 6, r = l + width / 6;
    // Replace the existing ground-floor glazing with the two dark
    // vestibule sidelights only at the close threshold.
    const sidelight = i === 0 || i === 5;
    L.foyer(sidelight ? d : b, pane(e, l, r, y - .72, head, offset), sidelight ? 5 : 1);
    quad(b, l, l + .11, y - .68, head, offset + .09, copper);
    quad(d, l + .09, r, y + 3.11, y + 3.21, offset + .12, dark);
    const u = i % 2 ? r - .16 : l + .18;
    bar(d, u, u + .065, y + .52, y + 1.48, offset + .1, offset + .36, silver);
  }
  bar(b, a - 2.12, c + 2.12, head, head + .58, offset - .05, shade, copper);
  L.light(b, pane(e, a - 1.98, c + 1.98, head + .11, head + .21, shade + .02), 'lobby');
  for (const u of [a - .82, c + .04]) {
    bar(b, u, u + .78, y - 1.35, head, offset, offset + .94, dark);
    L.light(b, pane(e, u + .24, u + .44, y + .71, head - .84, offset + .98), 'amber');
  }
  for (let i = 0; i < 8; i++) {
    const u = a + width * (i + .5) / 8;
    L.light(d, [p(u, head - .07, offset + .65), p(u + .11, head - .07, offset + .65),
      p(u + .11, head - .07, shade - .28), p(u, head - .07, shade - .28)], 'white');
  }
}
