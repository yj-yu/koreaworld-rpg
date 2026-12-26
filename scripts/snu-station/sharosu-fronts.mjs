// 관악로14길, 남부순환로226길. References and observed materials in
// data/snu-station/sharosu.json. Only the photographed street elevations
// get joinery. The shop, signboards and light behind each sash remain live.
import { wall, rgb } from './upper-fronts.mjs';

const chalk = rgb('ece9df'), grey = rgb('b5b6b1'), pewter = rgb('858785');
const iron = rgb('3b3c3e'), tar = rgb('23262c'), shadow = rgb('51483e');
const red = rgb('a13632'), buff = rgb('e1d8bc'), steel = rgb('a9b3b6');

// Length and parapet from the footprint, base of the upper wall sampled
// above the shop sill. Looking in from the street the first corner is on
// the right. Describe the picture from left to right. Keep flat inlays
// behind the lettering and project the cornice, trim and cantilevers.
function elevation(width, height, count, sill, bays, pattern) {
  const { parts, band, ends, piece } = wall(width);
  const plate = (x, w, a, b, colour, front, back) => piece(width - x, w, a, b, colour, front, back);
  const slab = (l, r, a, b, ...rest) => plate((l + r) / 2, r - l, a, b, ...rest);
  const bay = width / bays, roof = height - .9, pitch = roof / count;
  const [inset, bottom, head] = pattern === 'ribbon' ? [.02, .24, .79]
    : pattern === 'punched' ? [.21, .23, .8] : [.07, .16, .9];
  const row = start => Array.from({ length: bays }, (_, i) => (i + start) * bay);
  // Window extents mirror the worker and the wall relief. Where the shop
  // took more than a floor and a half, the remaining rows share the space.
  const fit = Math.round(sill / pitch) > 1 && roof - sill >= (count - 1) * 1.2;
  const levels = Array.from({ length: count }, (_, i) => i === 0 ? sill
    : fit ? sill + (roof - sill) * i / (count - 1) : (i + 1) * pitch);
  const lights = levels.slice(0, -1).map((a, i) => {
    const b = levels[i + 1];
    return [a + (b - a) * bottom, a + (b - a) * head];
  });
  function surround(l, r, a, b, w, colour, depth) {
    for (const x of [l - w / 2, r + w / 2]) plate(x, w, a, b, colour, depth);
    for (const y of [a - w, b]) slab(l - w, r + w, y, y + w, colour, depth);
  }
  function sash(frame, split, sillColour, width = .065, spans = lights) {
    for (const [a,b] of spans) for (const x of row(.5)) {
      const d = (.5 - inset) * bay;
      surround(x - d, x + d, a, b, width, frame, .017);
      if (split) plate(x, width * .78, a, b, split, .014);
      if (sillColour) plate(x, 2 * (d + width) + .07, a - width - .056, a - width, sillColour, .122, -.014);
    }
  }
  function rail(l, r, y, h, c, space = .16) {
    const n = Math.ceil((r - l) / space);
    slab(l - .04, r + .04, y - .08, y, c, .37, -.02);
    slab(l - .03, r + .03, y + h, y + h + .05, c, .372, .315);
    for (let i = 0; i <= n; i++) {
      const thick = i === 0 || i === n || i % 9 === 0;
      plate(l + (r - l) * i / n, thick ? .045 : .021, y, y + h, c, .354, thick ? .316 : .354);
    }
  }
  return { parts, plate, slab, band, ends, row, bay, lights, surround, sash, rail };
}

// The older small walk-ups have individual aluminium pairs, no curtain
// wall. The light tile, darker brick lintels and proud sills vary by lot.
function pairs(width, height, count, sill, bays, cap, frames, lintel) {
  const { parts, sash, band, lights, row, bay, plate } = elevation(width, height, count, sill, bays, 'punched');
  sash(frames, frames, cap);
  if (lintel) for (const [,b] of lights) for (const x of row(.5)) {
    plate(x, bay * .64, b + .07, b + .235, lintel, .055, -.018);
  }
  band(height - .16, height, cap, .146, -.015);
  return parts;
}

// 10. A narrow stack of blue glass next to the pale cut stone. The
// staggered dark stone squares are inlaid, not extra lit windows.
function gate() {
  const { parts, lights, band, plate, slab, row, surround, bay } = elevation(13.892, 18.9, 7, 4.09, 5, 'punched');
  const blue = rgb('285181'), cobalt = rgb('376793'), granite = rgb('565454');
  slab(12.13, 13.892, 4.24, 18.7, granite, .013);
  for (const [i, [a,b]] of lights.entries()) {
    const x = bay * 1.5;
    slab(x - 1.15, x + 1.15, a - .45, a, i % 2 ? blue : cobalt, .025);
    slab(x - 1.15, x + 1.15, b, b + .48, i % 2 ? cobalt : blue, .025);
    for (const s of [-1,1]) plate(x + .98 * s, .345, a, b, blue, .024);
    for (const xx of row(.5).slice(3)) {
      surround(xx - bay * .29, xx + bay * .29, a, b, .067, tar, .021);
      plate(xx, .05, a, b, iron, .014);
      plate(xx, bay * .58, a + .45, a + .51, iron, .014);
    }
    plate(.55 + i % 2 * 1.7, .56, a + .53, a + 1.09, granite, .014);
  }
  for (const x of [bay * 1.5 - 1.18, bay * 1.5 + 1.18]) plate(x, .066, 4.19, 18.68, iron, .092, -.016);
  for (const i of [0,1]) {
    const y = lights[i][1] + .065;
    slab(5.45, 13.65, y, y + .415, red, .153, .008);
    slab(5.45, 13.65, y + .415, y + .45, chalk, .171);
  }
  band(18.68, 18.9, granite, .125, -.012);
  return parts;
}

// 11. Reflective navy panels wrap three faces. A double return and pale
// soffit give the overhanging blue fascia a readable lower edge.
function navy(width, bays, base) {
  const { parts, lights, plate, ends, band, row } = elevation(width, 13.262, 4, base, bays, 'ribbon');
  const enamel = rgb('243e65'), sky = rgb('597fa5'), aluminium = rgb('96afbd');
  ends(.19, 4.56, 12.42, enamel, .092);
  for (const [i, [a,b]] of lights.entries()) {
    if (i) {
      band(lights[i - 1][1] + .045, a - .09, enamel, .052, -.016);
      band(a - .09, a - .025, sky, .084, .014);
    }
    for (const x of row(0).slice(1)) plate(x, bays === 7 && x > 9 && x < 10 ? .35 : .072, a, b, enamel, .117, -.021);
    band(b - .34, b - .305, iron, .017);
  }
  band(12.42, 12.48, aluminium, .412, -.02);
  band(12.48, 13.3, sky, .408, -.019);
  for (const x of row(0).slice(1)) plate(x, .018, 12.48, 13.3, enamel, .416);
  return parts;
}

// 27. The corner terrace is shaded under a deep, white projecting slab.
function terrace() {
  const { parts, lights, rail, slab, plate } = elevation(12.313, 15.621, 5, 4.58, 4, 'punched');
  const [a,b] = lights[0];
  slab(6.15, 12.31, 4.61, a, shadow, .013);
  slab(6.15, 12.31, b, b + .24, shadow, .013);
  rail(6.33, 12.22, 4.85, .91, iron);
  slab(6, 12.31, b + .24, b + .34, pewter, .404, -.015);
  slab(6, 12.31, b + .34, b + .57, chalk, .425, -.019);
  for (const [a,b] of lights.slice(1)) for (const x of [7.69,10.77]) {
    for (const y of [a + .11, a + .21, a + .31]) plate(x, 1.96, y, y + .024, iron, .14);
    for (const xx of [x - .95, x + .95]) plate(xx, .037, a + .11, a + .335, iron, .14, -.015);
  }
  return parts;
}

// 39. The yellow folding doors are on the short street front. The long
// east wall meets the neighbouring shop. Keep the stair glazing over
// the entrance and use stepped stones for the small projecting arch.
function stonePortal() {
  const { parts, lights, slab, plate, band, row, bay, surround } = elevation(7.057, 14.377, 6, 4.55, 3, 'bays');
  const sill = rgb('968c7f'), limestone = rgb('dfd4c5'), sky = rgb('546c7b');
  const axis = bay * 2.5;
  for (const s of [-1, 1]) {
    const x = axis + s * .934;
    plate(x, .235, 4.645, 14.36, limestone, .225, -.02);
    for (const [, b] of lights.slice(1)) {
      plate(x, .422, b + .04, b + .146, sill, .267, -.013);
      plate(x, .36, b + .146, b + .214, chalk, .249, -.012);
    }
  }
  for (const [a, b] of lights) {
    slab(axis - .802, axis + .802, a - .158, a, sky, .029);
    slab(axis - .802, axis + .802, b, b + .158, sky, .029);
    for (const s of [-1, 1]) plate(axis + .784 * s, .058, a, b, iron, .056);
  }
  for (const [i, span] of lights.slice(0, 2).entries()) {
    const [a, b] = span;
    for (const x of row(.5).slice(0, 2)) {
      surround(x - bay * .43, x + bay * .43, a, b, .068, tar, .043);
      plate(x, .072, a, b, tar, .053);
      if (!i) {
        for (const sign of [-1, 1]) plate(x + sign * .515, .042, a, b, iron, .045);
        plate(x, bay * .86, b - .32, b - .26, iron, .024);
      }
    }
  }
  const y = lights[0][1];
  slab(.15, 4.56, y + .035, y + .307, rgb('a23a40'), .426, -.016);
  slab(.15, 4.56, y - .015, y + .035, shadow, .389, -.016);
  for (let i = -9; i <= 9; i++) {
    const x = axis + i * .108, h = .776 * Math.sqrt(1 - (i / 9.5) ** 2);
    plate(x, .107, 4.755 + h, 4.926 + h, limestone, .405, -.024);
    plate(x, .107, 4.635 + h, 4.755 + h, sill, .356, -.015);
    plate(x, .107, 4.595 + h, 4.635 + h, limestone, .377);
  }
  for (const s of [-1, 1]) plate(axis + s * .939, .362, 4.666, 4.999, buff, .427, -.018);
  band(13.88, 14.065, limestone, .266, -.019);
  band(14.065, 14.175, sill, .296, -.016);
  return parts;
}

// 65. Teal surround, two red wood folding windows between narrow sides.
function teal() {
  const { parts, lights, band, plate, surround, row, bay } = elevation(12.28, 10.5, 3, 4.29, 4, 'punched');
  const ink = rgb('274143'), wood = rgb('903f32');
  const [a,b] = lights[0];
  band(4.33, a, ink, .037, -.012);
  band(b, 6.5, ink, .037, -.012);
  for (const [i,x] of row(.5).entries()) {
    for (const s of [-1,1]) plate(x + .395 * s * bay, .21 * bay, a, b, ink, .035);
    surround(x - bay * .29, x + bay * .29, a, b, .1, wood, .059);
    if (i === 1 || i === 2) for (const s of [-1,1]) {
      plate(x + .96 * s, .067, a - .11, b + .11, wood, .308, -.012);
    }
  }
  band(6.5, 6.59, iron, .194, -.013);
  return parts;
}

// 70. Brass frieze over side-hung windows and a cool charcoal upper wall.
function brass(width, bays, base) {
  const { parts, lights, row, band, plate, bay, ends } = elevation(width, 16, 5, base, bays, 'bays');
  const gold = rgb('bd935c'), umber = rgb('785637'), bright = rgb('debf7c');
  const [a,b] = lights[0];
  band(base + .045, a, umber, .035, -.011);
  band(b, b + .376, gold, .11, -.017);
  band(b - .076, b, bright, .178, -.016);
  for (const x of row(.5)) {
    for (const s of [-1,1]) {
      plate(x + bay * s * .397, .043, a, b, iron, .255, -.014);
      plate(x + bay * s * .358, .038, a, b, gold, .158, -.015);
    }
    plate(x, bay * .86, a - .067, a, bright, .138, -.012);
    for (const [a,b] of lights.slice(1)) {
      plate(x, .056, a, b, iron, .017);
      plate(x, bay * .86, b - .36, b - .313, iron, .017);
    }
  }
  ends(.148, b + .38, 15.91, iron, .084);
  band(15.91, 16, steel, .13, -.012);
  return parts;
}

// 71. Recesses between the two short walls remain open. Balustrades stand
// clear of the folding sashes so the light still comes through at night.
function folding(width, bays, sill) {
  const { parts, lights, rail, ends, band, plate } = elevation(width, 14.69, 4, sill, bays, 'ribbon');
  for (const [i, [a,b]] of lights.entries()) {
    const sticks = bays * (i === 2 ? 2 : 3);
    for (let j = 1; j < sticks; j++) plate(j * width / sticks, .058, a, b, steel, .027);
    rail(.19, width - .19, a - .142, .744, i === 2 ? steel : tar, .178);
    band(b, b + .074, steel, .136, -.015);
  }
  ends(.153, 4.33, 13.8, rgb('a5896f'), .174);
  band(14.53, 14.665, grey, .19, -.019);
  return parts;
}

// 85. Dark transoms and pale glass below them in a speckled stone facade.
function transoms() {
  const { parts, lights, row, bay, plate, band } = elevation(12.054, 15.101, 5, 4.2, 4, 'punched');
  for (const [a,b] of lights) for (const x of row(.5)) {
    plate(x, .59 * bay, a, a + .27, rgb('a9b8bb'), .014);
    plate(x, .61 * bay, a + .27, a + .33, tar, .072, -.013);
    plate(x + .22, .051, a + .33, b, iron, .014);
  }
  band(14.9, 15.04, pewter, .128, -.014);
  return parts;
}

// 87. Corrugated zinc, a single narrow dark reveal in a yellow box.
function zinc() {
  const { parts, lights, slab, plate, band, surround } = elevation(6.754, 12.1, 4, 4.67, 3, 'ribbon');
  const yellow = rgb('eed082'), deep = rgb('947a41');
  const [a,b] = lights[0];
  for (let i = 0; i < 46; i++) {
    const x = .07 + i * .147;
    for (const [l,h] of [[4.7,a - .2],[b + .2,lights[1][0]],[lights[1][1],lights[2][0]],[lights[2][1],11.95]]) {
      plate(x, .039, l, h, i % 2 ? steel : pewter, .026);
    }
  }
  slab(.18, 2.11, a - .168, b + .168, yellow, .154, -.019);
  slab(2.11, 5.98, a - .163, a, yellow, .154, -.019);
  slab(2.11, 5.98, b, b + .168, yellow, .154, -.019);
  surround(2.215, 5.896, a + .026, b - .026, .097, tar, .172);
  slab(.18, 6.105, a - .23, a - .168, deep, .164, -.019);
  slab(5.98, 6.105, a - .168, b + .169, yellow, .154, -.019);
  band(11.95, 12.11, pewter, .115, -.016);
  return parts;
}

// 103. Low brick shop with a shallow tiled edge and a translucent fence
// on the upper landing. Open aluminium uprights read at walking height.
function eaves(width, bays, porch) {
  const { parts, lights, plate, band, row } = elevation(width, 7.591, 2, 4.2, bays, 'punched');
  const [a,b] = lights[0];
  for (const x of row(.5)) plate(x, .045, a, b, tar, .018);
  band(7.27, 7.36, iron, .204, -.016);
  band(7.36, 7.46, shadow, .285, -.017);
  const n = Math.round(width / .265);
  for (let i = 0; i < n; i++) {
    plate((i + .5) * width / n, .116, 7.385, 7.51, pewter, .316, .052);
  }
  if (porch) {
    band(8.08, 8.12, grey, .092, .052);
    for (let i = 0; i <= 5; i++) plate(.067 + (width - .134) * i / 5, .042, 7.46, 8.08, grey, .095, .057);
  }
  return parts;
}

// 104. Tall blue corner glazing, away from the little masonry windows.
function cornerGlass() {
  const { parts, lights, row, plate, slab, band, bay } = elevation(11.768, 15.8, 5, 3.82, 4, 'punched');
  const x = bay / 2;
  for (const [i,[a,b]] of lights.entries()) {
    for (const s of [-1,1]) plate(x + s * .992, .269, a, b, rgb('3b5a77'), .016);
    if (i) slab(.348, 2.597, lights[i - 1][1], a, rgb('587992'), .025, -.013);
    slab(.32, 2.63, b - .055, b, iron, .062, -.013);
    for (const xx of row(.5).slice(1)) plate(xx, .054, a, b, shadow, .018);
  }
  for (const xx of [.31,2.64]) plate(xx, .071, 4.04, 14.88, iron, .109, -.018);
  band(15.39, 15.57, buff, .157, -.015);
  band(15.57, 15.77, chalk, .218, -.018);
  return parts;
}

// 105. Small white tiles and wide, black recessed frames.
function whiteTile(width, bays, base) {
  const { parts, lights, row, plate, band, ends } = elevation(width, 10.5, 3, base, bays, 'ribbon');
  ends(.175, 4.24, 9.93, chalk, .136);
  for (const [a,b] of lights) {
    band(a - .126, a, tar, .124, -.019);
    band(b, b + .112, iron, .114, -.019);
    for (const x of row(0).slice(1)) plate(x, .136, a, b, tar, .116, -.021);
  }
  band(10.24, 10.438, grey, .168, -.02);
  return parts;
}

// 106. Soldier course under the eaves on the short face, red horizontal
// spandrels and slender upper guard along the east face.
function brickCorner(width, side) {
  const { parts, lights, row, plate, band, rail } = elevation(width, 12.07, 4, side ? 4.11 : 2.9, side ? 3 : 2, 'ribbon');
  for (const [i,[a,b]] of lights.entries()) {
    for (const x of row(0).slice(1)) plate(x, side ? .11 : .33, Math.max(4.06, a), b, side ? tar : shadow, .066, -.014);
    if (i && side) {
      band(a - .37, a, red, .093, -.019);
      band(a - .412, a - .37, shadow, .101, -.019);
    }
  }
  if (side) rail(.13, width - .13, 11.42, .737, iron, .207);
  else for (let i = 0; i < 44; i++) plate((i + .5) * width / 44, .146, 10.99, 11.52, rgb('864635'), .066, -.019);
  band(11.76, 11.963, rgb('af6b58'), .214, -.019);
  return parts;
}

// 남부순환로226길 31. Copper ledges cast a shadow on the dark vertical fins.
function copper() {
  const { parts, lights, band, row, plate, ends } = elevation(12.665, 14.7, 4, 4.994, 4, 'bays');
  const copper = rgb('a36d4f'), umber = rgb('684331');
  ends(.223, 5.02, 14.58, iron, .159);
  for (const x of row(0).slice(1)) {
    plate(x, .337, 5.02, 14.58, tar, .126, -.017);
    for (const s of [-.097,0,.097]) plate(x + s, .057, 5.02, 14.58, iron, .195, .121);
  }
  for (const [,b] of lights) {
    band(b + .036, b + .161, umber, .246, -.021);
    band(b + .161, b + .391, copper, .352, -.019);
    band(b + .391, b + .428, buff, .354, .041);
  }
  return parts;
}

export const sharosuFronts = {
  236: { 2: pairs(8.36, 10.5, 3, 4.16, 2, grey, chalk), 3: pairs(7.765, 10.5, 3, 4.08, 2, grey, chalk) },
  237: { 7: gate() },
  238: { 0: navy(8.647, 4, 3.87), 1: navy(16.677, 7, 4.37), 2: navy(9.266, 4, 4.52) },
  239: { 1: terrace() },
  240: { 4: pairs(9.68, 10.307, 4, 4.21, 3, grey, chalk, rgb('925a45')) },
  241: { 1: pairs(7.224, 12.7, 4, 4.352, 2, pewter, grey, rgb('954735')) },
  242: { 1: stonePortal() },
  243: { 3: pairs(9.171, 6.4, 2, 4.13, 3, buff, chalk), 5: pairs(4.624, 6.4, 2, 4.245, 1, buff, chalk) },
  244: { 2: teal() },
  245: { 0: brass(10.977, 3, 4.88), 2: brass(11.037, 3, 4.43), 3: brass(22.866, 7, 4.05) },
  246: { 3: folding(3.956, 2, 4.21), 5: folding(7.529, 3, 4.27) },
  247: { 1: transoms() },
  248: { 1: zinc() },
  249: { 0: eaves(5.07, 2), 3: eaves(3.257, 1), 4: eaves(6.44, 2, true), 5: eaves(5.463, 2) },
  250: { 3: cornerGlass() },
  251: { 3: whiteTile(11.279, 4, 4.16), 5: whiteTile(15.172, 5, 4.08) },
  252: { 5: brickCorner(7.845, false), 6: brickCorner(11.814, true) },
  253: { 3: copper() },
};
