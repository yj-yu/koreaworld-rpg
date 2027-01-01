// What ordinary Korean buildings look like by type, where no register, photo or survey tells: the city worker (src/chunk-worker.js,
// through road-structs.js) asks here for the walls of every building outside the wall registry, in Seoul and in all other regions.
//
// Apartment blocks (use 1, 15 m and higher)
//   up to about 25 storeys: painted concrete. One estate is painted alike, so the scheme follows a square of 320 m, not the building.
//     The scheme travels in the hue of the wall colour (SCHEMES steps between HUE and HUE + SCHEMES * STEP), the wall shader and the
//     window reveals (facade-relief.js) read it back: base, second tone and accent, and one of three ways to lay them out.
//     Balconies hang on the sunny side only. The back shows the windows of kitchens, bathrooms and stairs.
//   higher ones: mostly built after 2005, clad like the registered new estates (window patterns 9 to 11, scripts/add-estate-walls.mjs).
// Everything here is an estimate (추정). No data set lists the paint or the cladding of these buildings.
import { fixedShopBands, shopBand } from '../lib/shop-entries.js';
const { floor, imul } = Math;

export const HUE = .03, STEP = .0002, SCHEMES = 24, SUM = 2.31;
// Linear colours of a scheme: base, second tone, accent. The same table as aptInk in the wall shader.
export const PAINT = [
  [[.76, .755, .735], [.46, .505, .54], [.20, .26, .335]],  // white and grey blue
  [[.77, .715, .61], [.57, .46, .345], [.33, .215, .145]],  // ivory and brown
  [[.765, .76, .725], [.49, .565, .46], [.165, .285, .215]], // white and green
  [[.665, .665, .655], [.40, .405, .41], [.56, .285, .115]], // light grey, grey and a little orange
  [[.785, .725, .625], [.63, .455, .345], [.41, .19, .12]],  // cream and terracotta
  [[.775, .77, .755], [.36, .445, .56], [.075, .115, .22]],  // white and navy
  [[.695, .635, .53], [.47, .405, .305], [.27, .225, .155]], // beige and olive brown
  [[.71, .71, .70], [.485, .49, .495], [.255, .26, .27]],    // two greys, as on many blocks repainted lately
];
const hash = (a, b, s) => { let h = imul(a | 0, 73856093) ^ imul(b | 0, 19349663) ^ imul(s, 83492791); h = imul(h ^ h >>> 15, 0x2c1b3c6d); h = imul(h ^ h >>> 13, 0x297a2d39); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const estate = (x, z, s) => hash(floor(x / 320), floor(z / 320), s);
const hue = c => (c[0] - c[2]) / Math.max(c[0] + c[1] + c[2], 1e-4);

// Number of the paint scheme in a wall colour, or -1.
export const schemeOf = c => { const q = (hue(c) - HUE) / STEP; return q > 0 && q < SCHEMES ? floor(q) : -1; };
export function aptWall(rgb, s, bay, row) {
  const [base, second, accent] = PAINT[floor(s / 3)], lay = s % 3, light = (rgb[0] + rgb[1] + rgb[2]) / SUM, q = (bay % 6 + 6) % 6;
  const c = row < (lay === 1 ? 3 : 1) ? second : lay === 0 && q === 0 ? accent : lay === 2 && (q === 2 || q === 3) ? base.map((v, i) => v * .5 + second[i] * .5) : base;
  return c.map(v => v * light);
}

// Paint of the block at x, z as [base, second tone, accent, layout], or nothing when it has none. For parts that stand on or before
// the wall: stair towers, party walls of balconies (public/props/apt-blocks.js).
export function coat(x, z, k, h) {
  if (!(k === 1 && h >= 15 && h < 75)) return;
  const s = floor(estate(x, z, 4) * SCHEMES);
  return [...PAINT[floor(s / 3)], s % 3];
}

// A row for the wall registry (src/worker-init-data.js) for buildings that look like a registered kind, or nothing.
const CLAD = [[.74, .73, .705], [.77, .735, .67], [.655, .665, .675], [.70, .675, .625]];
export function look(b, x, z) {
  if (b.k !== 1 && b.k !== 2 || b.h < 75 || b.flags & 3) return;
  const wall = CLAD[floor(estate(x, z, 1) * 4)], a = estate(x, z, 2), p = estate(x, z, 3);
  return [x, z, 9, ...wall, -1, 0, 0, ...wall, 1 + floor(a * 2.4) + (p < .4 ? .09 : p < .75 ? .1 : .11), 0];
}
// Repaint the wall colour in place.
export function tint(wc, x, z, k, h) {
  if (k === 1 && h >= 15 || k === 2 && h >= 24) { // some blocks are filed as plain housing
    const d = (HUE + (floor(estate(x, z, 4) * SCHEMES) + .5) * STEP) * SUM / 2, m = SUM / 3;
    wc[0] = m + d; wc[1] = m; wc[2] = m - d;
  } else if (schemeOf(wc) >= 0) wc[2] *= 1.025; // the hues of the schemes belong to apartment blocks alone
}
// Bedrooms, kitchens and bathrooms have narrower windows than living rooms: every third bay of a painted block.
export const aptSide = bay => ((bay % 3 + 3) % 3 === 1 ? .29 : .12);
// Does a wall look away from the sun? n = its outward normal, z runs south. Blocks in the other direction have their living rooms to the east.
export const back = (nx, nz) => nz + nx * .35 < -.02;
// Piers between the flats of a balcony front, every third bay, from the ground to the roof edge.
export function piers(quad, B, L, u0, u1, y0, y1, c) {
  const du = u1 - u0, w = .19 / L;
  for (let u = Math.ceil(u0 / 3) * 3; u <= u1; u += 3) {
    const t = Math.min(1 - w * 1.6, Math.max(w * 1.6, (u - u0) / du));
    quad(B, t - w, t + w, .3, y0, y1, c, 2, .06, .06, (u % 6 ? 0 : 1) + .2);
  }
}

// Villas and houses (use 2, 6 to 20 m): the street side is faced with stone or a better brick, the other sides stay brick or render.
// The hues pick the finish: stone and render are rows of FINISH in facade-relief.js and finishOf in the wall shader.
const toned = (h, m) => [m * (1 + 1.5 * h), m, m * (1 - 1.5 * h)];
export const STONE = [toned(.055, .62), toned(.055, .5), toned(.081, .62)], RENDER = [toned(.0692, .64), toned(.0722, .62), toned(.0692, .52)];
export const BRICK = [[.39, .135, .08], [.28, .08, .052], [.42, .215, .12], [.55, .43, .31]];
// Small shop buildings (use 3, below 24 m) keep their tile, metal or stone on the street. The other walls are render or brick.
// Walls of one building as [street side, other sides], or nothing when all sides are alike.
export function skin(wc, x, z, k, h) {
  if (!(k === 2 && h >= 6 && h < 20 || k === 3 && h >= 6 && h < 24)) return;
  const X = floor(x * 4), Z = floor(z * 4), p = hash(X, Z, 5), q = hash(X, Z, 6), t = hash(X, Z, 7), of = (list, v) => list[floor(v * list.length)], brick = hue(wc) >= .125;
  if (p < .28) return;
  if (k === 3) return [wc, p < .78 ? of(RENDER, t) : of(BRICK, q)];
  if (p < .6) return [of(STONE, q), brick ? wc : of(t < .5 ? BRICK : RENDER, t * 2 % 1)];
  if (p < .82) return [brick ? wc : of(BRICK, q), of(RENDER, t)];
  if (p < .9 && brick) return;
  return [of(RENDER, q), of(RENDER, q)];
}

// Shared with facade-relief.js. These are the wall shader's sill and
// lintel heights in fractions of a storey and its ordinary window classes.
export const SILL = [.16, .23, .24, .41, .23, .20, .24, .24, .26], LINTEL = [.90, .80, .79, .82, .79, .84, .76, .92, .82];
export const cladClass = h => { const f = h * 611 - Math.floor(h * 611); return f < .4 ? 0 : f < .62 ? 5 : f < .82 ? 1 : 2; };
export const plainClass = rb => rb < -.055 ? cladClass(rb) : rb < .018 ? 5 : rb < .048 ? 3 : rb < .088 ? 1 : rb < .125 ? 2 : 4;

// Some street shops leave a much shorter first row of windows than the
// others. Divide the space above them across all the remaining floors.
// Use a common head around corners. These proportions are estimates.
function shopFloors(p, uv, detail, colors, start, ground, b, keep, pad) {
  const rows = b.fl, span = b.top - .9 - ground;
  if (b.open || b.sg || b.ridge || rows < 3 || rows > 6 || span > 19 || fixedShopBands(b)) return;
  const heads = Object.values(b.tops), high = Math.max(...heads), rise = high - ground;
  const first = shopBand(high, b.top - .9, rows, 2);
  // Only a compressed first row, with almost level storefronts. Keep
  // split levels and shops tall enough to swallow a whole row.
  if (!(first - high >= 2.35 && rise >= span / rows * 1.3 && high - Math.min(...heads) <= .2)) return;
  if (keep.some(([x, z, u, v]) => u >= b.x0 - pad && x <= b.x1 + pad && v >= b.z0 - pad && z <= b.z1 + pad)) return;

  // Each wall has three pairs of vertices: foot, first division and top.
  // Skirts and caps have no window UV. Validate the whole block first.
  const faces = [];
  let shops = 0;
  for (let i = start / 3; i < p.length / 3; i++) {
    const v = uv[2 * i + 1];
    if (v < 512) continue;
    const base = Math.floor(v / 512) * 512 + 16, shop = v === base + 1;
    if (uv[2 * i + 11] !== base + rows || uv[2 * i + 3] !== v) return;
    if (shop) {
      if (uv[2 * i + 5] !== base + 2) return;
      shops++;
    } else if (v > base || Math.abs(p[3 * i + 7] - ground - 3.2) > .001) return;
    // The tallest automatic upper board is 82 cm. Leave a centimetre
    // for the reveal at each edge, including the other side of a corner.
    const k = 3 * (i + 4), r = colors[k], blue = colors[k + 2];
    const type = plainClass((r - blue) / Math.max(r + colors[k + 1] + blue, 1e-4));
    if ((first - high) * Math.min(SILL[type], 1 - LINTEL[type]) < .422) return;
    faces.push(i);
    i += 5;
  }
  if (!shops || shops !== heads.length) return;
  b.shopHead = high; // automatic boards follow the new floor divisions
  for (const i of faces) {
    const base = Math.floor(uv[2 * i + 1] / 512) * 512 + 16, shop = uv[2 * i + 1] === base + 1;
    const y = shop ? first : high;
    for (const j of [i, i + 1]) {
      // Preserve height above local terrain at each end, including slopes.
      const k = 3 * j + 7;
      detail[j + 2] += y - p[k];
      p[k] = y;
      if (shop) {
        // Carry the same grid down to lower shop heads. The short strip
        // lies in the solid band above the preceding row's lintel.
        uv[2 * j + 1] = base + 1 + (p[k - 6] - high) / (first - high);
      } else {
        uv[2 * j + 1] = base + (p[k - 6] - ground) / rise;
        uv[2 * j + 5] = base + 1;
      }
    }
  }
}

// Keep the old layout when the public sidecar is absent or from an
// earlier game. Look up wall anchors only once per tile.
export function floorFit(tables, tx, tz) {
  const fixed = tables?.[24];
  if (!tables?.[21]?.[tx + ',' + tz] || fixed?.v !== 2 || !Array.isArray(fixed.boxes) || !fixed.boxes.length || !(fixed.pad > 0) || !Array.isArray(fixed.dm) || !fixed.dm.length) return;
  const x = 500 * tx, z = 500 * tz;
  const keep = fixed.boxes.filter(([a, b, c, d]) => c >= x - 500 && a <= x + 1000 && d >= z - 500 && b <= z + 1000);
  for (const [u, v] of fixed.dm) if (Math.abs(u / 10 - x - 250) < 750 && Math.abs(v / 10 - z - 250) < 750)
    keep.push([u / 10, v / 10, u / 10, v / 10]);
  return (p, uv, detail, colors, start, ground, b) => shopFloors(p, uv, detail, colors, start, ground, b, keep, fixed.pad);
}
