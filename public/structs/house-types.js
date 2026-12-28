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
