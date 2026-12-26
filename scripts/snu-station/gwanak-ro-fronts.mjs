// Street elevations on Gwanak-ro and Nambusunhwan-ro. Each key names a
// register entry in data/snu-station/gwanak-ro.json, then an outline edge.
// All dimensions are metres. Recessed glass, opening lights and lettering
// still belong to the game. Only the external trim joins the near mesh.
import { wall, rgb } from './upper-fronts.mjs';

const iron = rgb('343a40'), rubber = rgb('242932'), zinc = rgb('858d91');
const silver = rgb('b1b8b9'), ivory = rgb('e4dfd2'), tan = rgb('ac9783');
const bronze = rgb('554340'), gold = rgb('ffdc8e'), warm = rgb('fff0c8');
const red = rgb('9b5b49'), slate = rgb('545b60'), teal = rgb('44747b');

// From the pavement the first corner is on the right. The window fractions
// match facade-relief.js. Sampled shop tops and roof heights include the
// local slope. Steep edges at 205 have stretched upper rows in chunk-worker.
function elevation(width, height, floors, shop, bays, pattern = 'bays') {
  const { parts, piece, band, ends } = wall(width);
  const post = (x, w, ...rest) => piece(width - x, w, ...rest);
  const strip = (left, right, ...rest) => post((left + right) / 2, right - left, ...rest);
  const [inset, sill, head] = {
    bays: [.07, .16, .9], punched: [.21, .23, .8], ribbon: [.02, .24, .79], grid: [.09, .2, .84],
  }[pattern];
  const roof = height - .9, pitch = roof / floors, step = width / bays;
  const fit = Math.round(shop / pitch) > 1 && roof - shop >= (floors - 1) * 1.2;
  const line = f => fit ? shop + (roof - shop) * (f - 1) / (floors - 1) : f === 1 ? shop : pitch * f;
  const rows = Array.from({ length: floors - 1 }, (_, i) => {
    const low = line(i + 1), span = line(i + 2) - low;
    return [low + span * sill, low + span * head];
  });
  const panes = Array.from({ length: bays }, (_, i) =>
    [(i + inset) * step, (i + .5) * step, (i + 1 - inset) * step]);
  // Fine bars sit behind the 20 mm glass graphics. Projecting sills seal
  // the underside of the frame and can be seen from either end of the lane.
  function frame(i, row, c, w = .053, sillColour) {
    const [l, , r] = panes[i], [a, b] = row;
    for (const x of [l - w / 2, r + w / 2]) post(x, w, a, b, c, .016);
    for (const y of [a - w, b]) strip(l - w, r + w, y, y + w, c, .016);
    if (sillColour) strip(l - w, r + w, a - w - .056, a - w, sillColour, .122, -.012);
  }
  return { parts, post, strip, band, ends, rows, panes, frame, step };
}

// 173. Fluted silver fascia with a narrow strip of warm light above it.
// The concrete piers stop short of the projecting lip above each pane.
function silverFront() {
  const { parts, rows, band, post, step, ends } = elevation(11.562, 12.2, 3, 4.08, 4);
  const alloy = rgb('b7c0c7'), flute = rgb('939da6'), pier = rgb('797e80');
  for (const [index, [a, b]] of rows.entries()) {
    ends(.184, a, b, pier, .172);
    for (let i = 1; i < 4; i++) {
      post(i * step, .389, a, b, pier, index ? .011 : .185, index ? .011 : -.015);
      post(i * step - .17, .035, a, b, zinc, index ? .016 : .19);
    }
    band(b - .085, b, rubber, .013);
    band(a - .126, a - .061, gold, .116, -.01);
    band(a - .061, a, iron, .101, -.01);
  }
  for (const [a, b, top] of [[rows[0][1], rows[1][0] - .126, false], [rows[1][1], 12.1, true]]) {
    band(a, b, alloy, top ? .212 : .011, top ? -.014 : .011);
    for (let i = 0; i < 78; i++) post((i + .5) * 11.562 / 78, .028, a, b, flute, top ? .219 : .016);
  }
  band(12.1, 12.152, gold, .227, -.014);
  band(12.152, 12.213, silver, .236, -.014);
  return parts;
}

// 174. A narrow stair light between the larger shop windows. The upper
// right surround is yellow at night. Its upper hood runs around the bevel.
function stairFront() {
  const { parts, rows, panes, frame, strip, post, band, ends } = elevation(14.567, 10.5, 3, 4.262, 3);
  const tile = rgb('916e61'), peach = rgb('c58665'), brown = rgb('69493e');
  for (const [index, row] of rows.entries()) {
    const [a, b] = row, [left, centre, right] = panes[1];
    for (const j of [0, 2]) {
      frame(j, row, bronze, .067);
      post(panes[j][1], .046, a, b, bronze, .014);
    }
    for (const [l, r] of [[left - .58, centre - 1.15], [centre + 1.15, right + .58]]) {
      strip(l, r, a, b, tile, index ? .086 : .011, index ? -.015 : .011);
      strip(l, r, b - .17, b - .151, brown, index ? .092 : .015);
    }
    for (const d of [-1, 1]) post(centre + d * 1.10, .104, a, b, brown, index ? .118 : .016, index ? -.01 : .016);
    post(centre, .048, a, b, iron, .014);
    strip(centre - 1.05, centre + 1.05, b - .43, b - .378, iron, .016);
  }
  ends(.264, 4.35, 9.28, brown, .117);
  const [a, b] = rows[1], [l, , r] = panes[2];
  for (const x of [l, r]) post(x, .058, a, b, gold, .107, -.01);
  strip(l - .029, r + .029, b, b + .055, gold, .107, -.01);
  band(9.345, 9.465, bronze, .31, -.014);
  band(9.465, 10.37, tile, .284, -.014);
  strip(l - .21, 14.567, 9.468, 10.36, peach, .318, .248);
  strip(l - .21, 14.567, 10.36, 10.403, gold, .321, .248);
  band(10.403, 10.504, brown, .333, -.015);
  return parts;
}

// Short returns are deliberately plain. The horizontal bands meet the
// adjoining front on both sides of the turn without adding false windows.
function returnCap(width, height, cap, edge) {
  const { parts, band } = wall(width);
  band(height - .29, height - .114, cap, .061, -.012);
  band(height - .114, height, edge, .157, -.012);
  return parts;
}

// 196-1. The dark left opening and the pale sliding pair share brick heads.
function redPairs() {
  const { parts, post, rows, frame, panes, strip, band } = elevation(8.695, 10.5, 3, 4.196, 2, 'punched');
  const oxide = rgb('733d32');
  for (const [f, row] of rows.entries()) for (const i of [0, 1]) {
    const [a, b] = row, [l, x, r] = panes[i], colour = i ? ivory : iron;
    frame(i, row, colour, .076, tan);
    post(x, .075, a, b, colour, .014);
    strip(l - .18, r + .18, b + .08, b + .209, oxide, f ? .085 : .011, f ? -.011 : .011);
    strip(l - .18, r + .18, b + .209, b + .245, red, f ? .097 : .015, f ? -.017 : .015);
  }
  band(10.28, 10.438, oxide, .061, -.018);
  band(10.438, 10.52, zinc, .158, -.015);
  return parts;
}

// 202. Lower edge of a dark continuous band of reflective shop glazing.
function greenRibbon() {
  const { parts, rows, strip, band, post, step, ends } = elevation(14.521, 10.427, 3, 4.322, 5, 'ribbon');
  const pine = rgb('305554'), rim = rgb('86a6a1');
  ends(.16, 4.48, 10.243, iron, .103);
  for (const [a, b] of rows) {
    strip(.16, 14.361, a - .102, a - .044, pine, .113, -.015);
    strip(.16, 14.361, a - .044, a, rim, .139, -.015);
    band(b, b + .124, iron, .016);
    for (let i = 1; i < 5; i++) post(i * step, .094, a, b, iron, .095, -.014);
  }
  band(10.243, 10.425, slate, .16, -.015);
  return parts;
}

// 205. Three street-facing walls turn the corner at the market. Small
// opening lights alternate with fixed panes set between pale stone courses.
function marketCorner(width, bays, shop, offset) {
  const { parts, rows, band, post, strip, panes, step } = elevation(width, 24.625, 8, shop, bays, 'ribbon');
  const grout = rgb('938e88'), stone = rgb('cac7c2'), gasket = rgb('324957');
  for (const [i, [a, b]] of rows.entries()) {
    const y = i ? rows[i - 1][1] : Math.max(4.04, shop + .06);
    band(y, a, stone, .011);
    band((a + y) / 2 - .013, (a + y) / 2 + .013, grout, .014);
    for (let j = 1; j < 2 * bays; j++) post(j * step / 2, .019, y, a, grout, .017);
    band(a, a + .063, teal, .014);
    band(b - .064, b, gasket, .015);
    for (let j = 1; j < bays; j++) post(j * step, .041, a + .063, b - .064, teal, .016);
    if (i > 2) band(a - .073, a, silver, .071, -.011);
    if ((i + offset) % 3 !== 1) {
      const j = (i + offset) % bays, [l, x, r] = panes[j];
      const y = a + (b - a) * (i ? .39 : .225);
      strip(l, r, y, y + .052, gasket, .066, -.012);
      for (const p of [l, x, r]) post(p, .046, a, y, gasket, .067, -.013);
    }
  }
  band(24.34, 24.54, stone, .126, -.014);
  band(24.54, 24.625, zinc, .182, -.014);
  return parts;
}

// 208. Two sets of sliding windows separated by one broad upright.
// Vertical panel seams end at the recessed track instead of crossing glass.
function pinkPanels(width, shop, corner) {
  const { parts, rows, strip, band, post, ends, step } = elevation(width, 10.452, 3, shop, 6, 'ribbon');
  const rose = rgb('c3ada3'), seam = rgb('8e7770'), track = rgb('5b6a6a');
  const panels = (a, b) => {
    band(a, b, rose, .011);
    for (let i = 1; i < 12; i++) post(i * step / 2, .026, a, b, seam, .016);
  };
  let low = Math.max(shop + .057, 4.065);
  for (const [a, b] of rows) {
    panels(low, a - .085);
    strip(.123, width - .123, a - .085, a, silver, .102, -.011);
    strip(.123, width - .123, b, b + .067, track, .119, -.011);
    for (let i = 1; i < 6; i++) {
      if (i === 3) {
        post(3 * step, corner ? .47 : .62, a, b, rose, .154, -.014);
        post(3 * step, .027, a, b, seam, .161);
      } else post(i * step, .063, a, b, track, .073, -.014);
    }
    low = b + .067;
  }
  ends(.123, 4.26, 10.325, tan, .09);
  panels(low, 10.325);
  band(10.325, 10.452, track, .176, -.014);
  return parts;
}

// 210. Buff stone grid. The entrance stack at the right interrupts the
// long glazing with narrower lights over horizontal dark wood cladding.
function haksan(side = false) {
  const width = side ? 9.552 : 22.172, bays = side ? 2 : 5;
  const { parts, rows, panes, strip, post, step, band } = elevation(width, 16.217, 5, side ? 3.621 : 4.236, bays);
  const sand = rgb('d1c4ad'), wood = rgb('50392f'), joint = rgb('84664f');
  for (const [i, [a, b]] of rows.entries()) {
    const low = Math.max(4.05, a), high = Math.min(b, [5.715, 8.78][i] ?? b);
    for (let j = 1; j < bays; j++) {
      post(j * step, step * .117, low, high, sand, .158, -.011);
      post(j * step, step * .117, b - .418, b - .394, tan, .162);
    }
    for (const [j, [l, x, r]] of panes.entries()) {
      if (!side && j === bays - 1 && i < 3) {
        const top = i === 0 ? b - .36 : a + .52;
        strip(l, r, a, top, wood, .066, -.012);
        for (let y = a + .12; y < top - .025; y += .117) strip(l, r, y, y + .018, joint, .074);
        for (const [left, right] of [[l, x - 1.08], [x + 1.08, r]]) strip(left, right, top, high, sand, .076, -.01);
        post(x, .059, top, b, silver, .014);
        if (i) strip(x - 1.08, x + 1.08, top + .52, top + .579, silver, .016);
      } else {
        post(x, .048, low, b, zinc, .014);
        strip(l - .083, r + .083, b, b + .078, bronze, .013);
      }
    }
    if (i) band(a - .088, a, sand, .148, -.014);
  }
  if (!side) {
    strip(width - step, width, 4.308, 4.434, sand, .386, -.013);
    for (const x of [width - step + .4, width - .4]) {
      post(x, .152, 4.434, 4.497, bronze, .236, -.018);
      post(x, .198, 4.497, 4.674, warm, .352, .184);
    }
  }
  band(15.99, 16.14, sand, .187, -.015);
  band(16.14, 16.22, zinc, .224, -.015);
  return parts;
}

// 1810. Recessed graphite surround and slim metal joints above the red
// fascia. The office edge facing north has a fixed 1.6 metre pitch.
function graphite() {
  const { parts, rows, step, post, strip, band, ends } = elevation(10.05, 21.2, 5, 3.711, 6);
  const reveal = rgb('272e38'), oxide = rgb('a34236'), enamel = rgb('6a757c');
  band(4.036, 4.194, oxide, .102, -.018);
  band(4.194, 4.282, reveal, .175, -.012);
  ends(.164, 4.282, 8.65, iron, .167);
  for (const [i, [a, b]] of rows.entries()) {
    if (i < 2) {
      strip(.164, 9.886, a - .072, a, enamel, .104, -.012);
      band(b, b + .107, reveal, .013);
    }
    for (let j = 1; j < 6; j++) {
      post(j * step, i < 2 ? .061 : .043, a, b, reveal, .014);
      if (!i && j === 4) post(j * step, .146, a, b, slate, .125, -.012);
    }
  }
  band(20.957, 21.148, iron, .127, -.019);
  band(21.148, 21.2, enamel, .196, -.019);
  return parts;
}

// 1812. Only the two floors above the cafe entrance have the pale glass
// spandrel. Slender mullions continue through it on the same four axes.
function cafeGlass() {
  const { parts, rows, post, band, step, ends } = elevation(9.774, 25, 7, 3.896, 4, 'grid');
  const opal = rgb('a7b8ba'), gasket = rgb('36495a'), blue = rgb('65788a');
  const sill = rows[0][0], head = rows[1][1];
  ends(.143, sill, head, gasket, .125);
  band(4.054, sill - .094, gasket, .062, -.011);
  band(sill - .094, sill, blue, .129, -.015);
  band(rows[0][1], rows[1][0], opal, .011);
  for (const y of [rows[0][1], rows[1][0] - .057]) band(y, y + .057, gasket, .015);
  for (let i = 1; i < 4; i++) {
    const x = i * step;
    post(x, .066, sill, head, gasket, .017);
    for (const [a, b] of rows.slice(0, 2)) {
      post(x, .049, a, b, iron, .108, -.012);
      post(x - .017, .013, a, b, silver, .113);
    }
  }
  band(head, head + .086, iron, .154, -.012);
  for (const [a, b] of rows.slice(2)) {
    for (let i = 1; i < 4; i++) post(i * step, .065, a, b, iron, .014);
    band(b, b + .064, blue, .013);
  }
  band(24.819, 24.939, slate, .148, -.018);
  band(24.939, 25, silver, .173, -.018);
  return parts;
}

// 1829-6. The dark brick course under each wide light is laid vertically.
function soldierCourse() {
  const { parts, rows, panes, frame, strip, post, band } = elevation(10.325, 10.46, 3, 4.139, 3);
  const clay = rgb('814737'), mortar = rgb('ac8874');
  for (const [f, row] of rows.entries()) for (const [i, [l, , r]] of panes.entries()) {
    frame(i, row, bronze, .08);
    const low = row[0] - .26, high = row[0] - .08;
    strip(l - .113, r + .113, low, high, clay, f ? .011 : .057, f ? .011 : -.013);
    const pitch = (r - l + .226) / 20;
    for (let k = 1; k < 20; k++) post(l - .113 + k * pitch, .018, low, high, mortar, f ? .016 : .064);
    if (!f) strip(l - .125, r + .125, low - .046, low, bronze, .107, -.012);
  }
  band(10.127, 10.378, bronze, .14, -.018);
  band(10.378, 10.46, tan, .19, -.018);
  return parts;
}

// 1829-9. A shallow grille stands off each of the two sliding pairs.
// The ends of the cross rails go back into the brick reveals.
function barredPairs() {
  const { parts, rows, panes, frame, strip, post, band } = elevation(5.685, 7, 2, 4.275, 2, 'punched');
  const grill = rgb('837d6c'), chalk = rgb('c2b9a3');
  const [a, b] = rows[0];
  for (const [i, [l, x, r]] of panes.entries()) {
    frame(i, rows[0], chalk, .061, tan);
    post(x, .066, a, b, silver, .016);
    for (const y of [a + .037, (a + b) / 2, b - .07]) {
      strip(l - .04, r + .04, y, y + .033, grill, .117, .088);
      for (const p of [l - .023, r + .023]) post(p, .033, y, y + .033, grill, .088, -.013);
    }
    for (let j = 1; j < 10; j++) post(l + (r - l) * j / 10, .024, a + .043, b - .043, grill, .126, .108);
    strip(l - .135, r + .135, b + .081, b + .226, red, .057, -.01);
  }
  band(6.688, 6.785, bronze, .086, -.015);
  band(6.785, 6.949, red, .154, -.014);
  band(6.949, 7, tan, .171, -.014);
  return parts;
}

// 1833. Projecting metal brackets float above the low red fascia.
// Nothing is placed below the top of the shop sign.
function charcoalGrid() {
  const { parts, rows, panes, band, step, post, ends } = elevation(16.189, 10.479, 3, 4.175, 5);
  const stone = rgb('4b515a'), rim = rgb('953d40');
  ends(.185, 4.36, 10.256, iron, .146);
  band(4.235, 4.334, rim, .184, -.014);
  for (const [a, b] of rows) {
    for (let i = 1; i < 5; i++) {
      post(i * step, .354, a, b - .322, stone, .209, -.016);
      post(i * step + .135, .047, a, b - .322, slate, .219);
    }
    band(b - .28, b, iron, .011);
    band(b - .322, b - .28, zinc, .016);
  }
  for (const [, x] of panes) {
    post(x, .088, 4.655, 4.756, iron, .091, -.012);
    post(x, .04, 4.69, 4.724, zinc, .34, .049);
    post(x, .213, 4.651, 4.743, silver, .426, .296);
    post(x, .167, 4.632, 4.651, warm, .402, .319);
  }
  band(10.256, 10.402, slate, .085, -.014);
  band(10.402, 10.48, iron, .198, -.014);
  return parts;
}

// 1835. The blue visor belongs to only part of the long row. The
// shorter third-floor casements carry on above it around the west turn.
function blueVisor(side = false) {
  const bays = side ? 2 : 10, width = side ? 7.787 : 35.691;
  const { parts, rows, band, post, strip, panes, step } = elevation(width, 10.468, 3, side ? 4.217 : 4.2, bays);
  const sand = rgb('b7a996'), navy = rgb('26425f'), stone = rgb('d2c9b8');
  const [[a, b], [c, d]] = rows;
  const end = step * 4, blueTop = rgb('486986');
  for (const [i, [l, x, r]] of panes.entries()) {
    post(x, .056, a, b, iron, .015);
    if (i !== 0) post(i * step, .107, a, b - .235, slate, .108, -.012);
    strip(l - .085, r + .085, d - .97, d, sand, .011);
    strip(l - .085, r + .085, d - 1.03, d - .97, stone, .017);
    for (const p of [l - .04, x, r + .04]) post(p, .067, c, d - 1.03, silver, .016);
    strip(l - .09, r + .09, c - .048, c, stone, .081, -.012);
    if (i > 0) post(i * step, .022, d - .9, 10.28, tan, .016);
  }
  if (!side) {
    strip(0, end, 4.264, a - .054, navy, .097, -.01);
    strip(0, end, a - .054, a, blueTop, .159, -.01);
    strip(0, end, b - .336, b - .229, navy, .362, -.011);
    strip(0, end, b - .229, b - .187, blueTop, .377, -.011);
    for (let j = 0; j < 16; j++) post(end * (j + .5) / 16, .132, b - .356, b - .336, ivory, .251, .124);
  }
  band(10.285, 10.401, stone, .125, -.011);
  band(10.401, 10.468, zinc, .154, -.011);
  return parts;
}

// 1839. Six narrow lights under the timber board. Alternate top vents
// have an opening lip and short side cheeks. The two rows above are quiet.
function fanlights() {
  const { parts, rows, panes, strip, post, ends, band, step } = elevation(7.515, 16.316, 4, 4.27, 6);
  const aluminium = rgb('7c8180'), cheek = rgb('494f52'), wood = rgb('a17c53');
  ends(.139, 4.35, 15.41, silver, .102);
  for (const [i, [a, b]] of rows.entries()) {
    for (let j = 1; j < panes.length; j++) post(j * step, i ? .069 : .092, a, b, aluminium, .089, -.013);
    if (i) continue;
    for (const [j, [l, , r]] of panes.entries()) {
      const y = b - .62;
      strip(l - .07, r + .07, y, y + .068, aluminium, .104, -.012);
      if (![0, 3, 5].includes(j)) continue;
      for (const x of [l, r]) {
        post(x, .042, y + .078, y + .296, cheek, .146, -.01);
        post(x, .042, y + .296, b, aluminium, .083, -.01);
      }
      strip(l - .028, r + .028, y + .068, y + .152, silver, .251, .122);
      strip(l - .028, r + .028, y + .152, y + .203, iron, .213, .103);
    }
    band(b, b + .8, wood, .011);
    for (let j = 1; j < 36; j++) post(j * 7.515 / 36, .023, b, b + .8, bronze, .016);
  }
  band(16.09, 16.251, zinc, .121, -.01);
  band(16.251, 16.318, iron, .152, -.01);
  return parts;
}

export const gwanakRoadFronts = {
  256: { 0: silverFront() },
  257: {
    8: stairFront(), 9: returnCap(1.063, 10.5, red, bronze),
    0: returnCap(5.445, 10.5, red, bronze),
  },
  258: { 2: redPairs() },
  259: { 2: greenRibbon() },
  260: {
    2: marketCorner(11.122, 4, 4.312, 0),
    3: marketCorner(6.013, 2, 4.482, 1),
    4: marketCorner(3.68, 1, 4.499, 2),
  },
  261: { 1: pinkPanels(16.855, 3.967, false), 2: pinkPanels(15.478, 4.15, true) },
  262: { 1: haksan(), 2: haksan(true) },
  263: { 5: graphite() },
  264: { 2: cafeGlass() },
  265: { 4: soldierCourse() },
  266: { 0: barredPairs() },
  267: { 2: charcoalGrid() },
  268: { 1: blueVisor(), 2: blueVisor(true) },
  269: { 1: fanlights() },
};
