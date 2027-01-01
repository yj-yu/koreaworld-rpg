// 봉천로 451 to 490. The building register and street photographs are
// listed by address in data/snu-station/bongcheon-ro.json. The fronts
// stop above the game's shops. The glass, signs and roof stay in service.
import { wall, rgb } from './upper-fronts.mjs';

const ivory = rgb('e9e4d8'), alloy = rgb('bdc0bc'), pewter = rgb('868888');
const iron = rgb('37393b'), ebony = rgb('24272a'), soot = rgb('45403b');

// Work left to right looking in from the street. Heights are measured
// from the centre of the lot, including the raised shop on each slope.
// Match the openings in chunk-worker and facade-relief. When the shop
// takes over a storey and a half, the remaining rows share the space.
function elevation(width, height, count, shop, bays, pattern = 'punched') {
  const { parts, band, piece } = wall(width);
  const bar = (x, w, ...args) => piece(width - x, w, ...args);
  const strip = (l, r, ...args) => bar((l + r) / 2, r - l, ...args);
  const roof = height - .9, pitch = roof / count, bay = width / bays;
  const [inset, sill, head] = { punched: [.21,.23,.80], bays: [.07,.16,.90],
    ribbon: [.02,.24,.79], grid: [.09,.20,.84] }[pattern];
  const fit = Math.round(shop / pitch) > 1;
  const level = i => i === 1 ? shop : fit ? shop + (i - 1) * (roof - shop) / (count - 1) : i * pitch;
  const rows = Array.from({ length: count - 1 }, (_, i) => {
    const y = level(i + 1), rise = level(i + 2) - y;
    return [y + rise * sill, y + rise * head];
  });
  const openings = Array.from({ length: bays }, (_, i) => [(i + inset) * bay, (i + 1 - inset) * bay]);
  // Inlaid metal edges stay inside the 2 cm clearance of glass lettering.
  function frame(l, r, a, b, c, w = .064) {
    strip(l - w, l, a, b, c, .016);
    strip(r, r + w, a, b, c, .016);
    strip(l - w, r + w, a - w, a, c, .016);
    strip(l - w, r + w, b, b + w, c, .016);
  }
  function pair(l, r, a, b, c, q = .5) {
    frame(l, r, a, b, c);
    bar(l + q * (r - l), .054, a, b, c, .01);
  }
  return { parts, band, bar, strip, rows, openings, bay, frame, pair };
}

// 451. The half-round glazed bay has narrow radial ribs and stepped
// collars. A short gap in the second collar lets the blade sign through.
function bow() {
  const { parts, bar, strip, rows, openings, bay, frame } = elevation(10.937, 16.7, 5, 4.311, 3, 'bays');
  const zinc = rgb('8696a1'), slate = rgb('4b5862'), shade = rgb('2c333a');
  const centre = bay / 2;
  for (const [i, y] of [4.44, 6.32, 9.48, 12.64, 15.8].entries()) {
    for (const [span, d] of [[3.53,.118],[3.07,.239],[2.31,.341],[1.30,.401]]) {
      const l = centre - span / 2, r = centre + span / 2;
      const a = y - .074 + d * .065, b = y + .079 - d * .035;
      const band = (p, q) => strip(p, q, a, b, shade, d, d < .2 ? -.012 : d - .132);
      if (i === 1) { band(l, 2.121 - .07 * d); band(2.382 + .07 * d, r); }
      else band(l, r);
    }
  }
  for (const [x, d] of [[.114,.093],[.405,.223],[.817,.325],[1.203,.386]]) {
    for (const s of [1, -1]) {
      const cx = s > 0 ? x : bay - x;
      bar(cx, .051, 4.42, 15.832, s > 0 ? zinc : slate, d, d - .046);
    }
  }
  for (const [a, b] of rows) {
    for (const [l, r] of openings.slice(1)) {
      frame(l, r, a, b, shade);
      for (let j = 1; j < 5; j++) bar(l + (r - l) * j / 5, .054, a, b, iron, .014);
    }
    strip(bay, 10.937, b + .08, b + .19, ebony, .094, -.012);
  }
  return parts;
}

// 453. Three separate dark crossed sashes in courses of pale stone.
function limestone() {
  const { parts, band, strip, rows, openings, pair } = elevation(11.463, 13.987, 4, 4.261, 3);
  const seam = rgb('a19e99'), bevel = rgb('d8d1c6');
  for (const [i, [a, b]] of rows.entries()) {
    for (const [l, r] of openings) {
      pair(l, r, a, b, iron);
      if (i === 0) {
        const y = a + .61 * (b - a);
        strip(l, r, y, y + .046, iron, .017);
        strip(r + .065, r + .17, a - .066, b + .066, bevel, .038);
      }
      strip(l - .151, r + .151, a - .146, a - .066, bevel, .11, -.012);
    }
    for (const y of [b + .165, b + .475]) band(y, y + .018, seam, .011);
  }
  return parts;
}

// 457-1. Fine projecting brick courses and a pale sliding sash above
// the course of headers. No surveyed upper trim on the third floor.
function brickCourse() {
  const { parts, band, bar, rows, openings, pair } = elevation(10.359, 9.547, 3, 4.231, 3);
  const ochre = rgb('aa806b'), umber = rgb('704d41'), sand = rgb('c9b9a6');
  const [a, b] = rows[0];
  band(4.273, 4.357, umber, .131, -.012);
  band(4.361, 4.413, sand, .164, -.011);
  for (let i = 0; i < 37; i++) bar(.139 + i * .28, .034, 4.414, 4.505, umber, .014);
  for (const [l, r] of openings) {
    pair(l, r, a, b, alloy);
    bar(l - .097, .052, a - .069, b + .07, soot, .045);
  }
  for (let i = 0; i < 5; i++) {
    const y = b + .099 + i * .122;
    band(y, y + .026, i % 2 ? umber : ochre, .016);
  }
  return parts;
}

// 461-1. Only the pale shop head and the bottom of a sliding light
// are visible. The upper sign crosses the left sash.
function paleReturns() {
  const { parts, band, strip, openings, rows, pair } = elevation(6.836, 13.177, 4, 4.515, 2);
  const [a, b] = rows[0];
  band(4.563, 4.69, ivory, .156, -.014);
  for (const [l,r] of openings) {
    pair(l, r, a, b, alloy);
    strip(r + .068, r + .148, a - .084, b + .082, pewter, .011);
    strip(l - .108, r + .148, a - .135, a - .068, ivory, .098, -.014);
  }
  strip(6.371, 6.828, 4.698, 6.153, rgb('d2d2c9'), .112, -.014);
  return parts;
}

// 465. Small cool tiles, widely spaced dark windows and the row of
// narrow warm highlights at the right of the shop fascia.
function greyTile() {
  const { parts, band, bar, strip, openings, rows, pair, bay } = elevation(15.604, 13.996, 4, 4.439, 5);
  const joint = rgb('696867'), trim = rgb('dac09b');
  for (const [a,b] of rows.slice(0, 2)) {
    for (const [l,r] of openings) {
      pair(l, r, a, b, ebony);
      strip(l - .066, r + .066, b + .069, b + .132, iron, .068, -.015);
    }
    for (let j = 1; j < 4; j++) band(b + j * .224, b + j * .224 + .014, joint, .014);
    for (let j = 0; j <= 5; j++) {
      for (const dx of [-.235, .235]) {
        const x = bay * j + dx;
        if (x > 0 && x < 15.604) bar(x, .014, a - .209, b + .761, joint, .017);
      }
    }
  }
  strip(11.71, 15.56, 4.491, 4.761, soot, .061, -.012);
  for (let i = 0; i < 11; i++) bar(11.891 + i * .34, .042, 4.498, 4.755, trim, .078);
  return parts;
}

// 467. On the narrow chamfer the tall shop window gives way to a stack
// of low lights. Coloured spandrels narrow the opening above and below.
function chamfer() {
  const { parts, band, strip, rows, openings, pair, frame } = elevation(4.031, 18.578, 6, 4.406, 1);
  const facing = rgb('827168'), joint = rgb('675650'), lip = rgb('ad9e90');
  const [l,r] = openings[0];
  for (const [i, [a,b]] of rows.entries()) {
    if (i === 0) pair(l, r, a, b, soot);
    else {
      const dy = .22 * (b - a);
      strip(l - .052, r + .052, a - .04, a + dy - .071, facing, .021);
      strip(l - .052, r + .052, b - dy + .071, b + .048, facing, .021);
      frame(l, r, a + dy, b - dy, lip);
      strip(l - .116, r + .116, a + dy - .136, a + dy - .069, lip, .121, -.016);
      strip(l - .16, r + .16, b - dy + .068, b - dy + .156, lip, .105, -.014);
    }
    for (const y of [b + .161, b + .637]) band(y, y + .031, joint, .014);
  }
  for (const x of [.067, 3.766]) strip(x, x + .196, 4.506, 18.306, joint, .086, -.014);
  band(18.314, 18.474, lip, .21, -.012);
  return parts;
}

// The cladding turns just past the two corners of 467. The long walls
// retain their original rows and perpendicular signs.
function chamferReturn(width, x, y) {
  const { parts, piece } = wall(width);
  piece(x, .27, y, 18.306, rgb('695751'), .074, -.014);
  piece(x, .27, 18.314, 18.474, rgb('ad9e90'), .204, -.012);
  return parts;
}

// 469-1. Short rail returning around the corner. The screen of slats
// ends at the oxblood piers on the main frontage.
function redPiers(width, side) {
  const { parts, strip, bar, rows, openings, bay } = elevation(width, 8.848, 3, side ? 4.478 : 4.525, 3, 'bays');
  const oxide = rgb('94423a'), shade = rgb('642d28'), ash = rgb('52423a');
  const l = side ? .035 : .085, r = side ? 1.59 : width - .035;
  strip(l, r, 4.59, 4.68, ebony, .336, -.011);
  strip(l, r, 4.983, 5.042, iron, .348, .284);
  strip(l, r, 4.806, 4.838, iron, .321);
  const pickets = Math.ceil((r - l) / 1.14);
  for (let i = 0; i <= pickets; i++) {
    bar(l + .043 + i * (r - l - .086) / pickets, .048, 4.677, 4.989, ebony, .323, .279);
  }
  // Return the end of the handrail to each wall at the turn.
  bar(side ? l + .043 : r - .043, .063, 4.977, 5.029, iron, .309, -.012);
  if (side) return parts;
  const [a, b] = rows[0];
  for (let j = 0; j < 3; j++) {
    const x = j ? j * bay : .148;
    bar(x, .276, 4.696, b + .224, oxide, .165, -.013);
    bar(x + .102, .055, 4.714, b + .197, shade, .174);
    const [left, right] = openings[j];
    strip(left, right, b, b + .079, ebony, .018);
  }
  strip(width - .623, width - .018, 4.694, 6.602, soot, .078, -.014);
  for (let i = 0; i < 13; i++) {
    const y = a + i * .139;
    strip(width - .65, width - .012, y, y + .069, ash, .187, .063);
  }
  strip(width - .806, width - .632, 5.116, 5.253, rgb('eec18a'), .231, -.012);
  return parts;
}

// 471. Dark sliding pairs over the soft ivory return of an awning.
function awning() {
  const { parts, rows, openings, band, bar, strip, pair } = elevation(12.363, 7, 2, 4.59, 4);
  const lintel = rgb('774334'), canvas = rgb('d7c9b4');
  const [a,b] = rows[0];
  for (const [l,r] of openings) {
    pair(l, r, a, b, iron);
    strip(l - .114, r + .114, b + .069, b + .221, lintel, .048, -.016);
    bar(l + .5 * (r - l) - .046, .023, a + .01, b - .01, pewter, .017);
  }
  band(4.658, 4.75, canvas, .318, -.014);
  strip(.014, 12.349, 4.624, 4.699, ivory, .379, .308);
  for (let j = 1; j < 4; j++) bar(j * 12.363 / 4, .021, 4.629, 4.689, alloy, .386);
  return parts;
}

// 473. The short bevel has one wide split pane, the long elevation
// repeats the same head. Above it the existing tenant signs stay clear.
function blackGlass(width, shop, bays) {
  const { parts, band, bar, openings, rows, pair } = elevation(width, 10.413, 4, shop, bays, 'bays');
  const [a,b] = rows[0];
  band(shop + .046, a - .078, ebony, .121, -.014);
  for (const [l,r] of openings) {
    pair(l, r, a, b, ebony);
    bar((l + r) / 2 - .037, .022, a, b, pewter, .017);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) * width / bays;
    for (const d of [-.42,0,.42]) bar(x + d, .036, shop + .054, a - .089, iron, .132);
  }
  band(b + .068, b + .244, ebony, .183, -.012);
  band(b + .077, b + .102, pewter, .195);
  return parts;
}

// 473-3. On edge 0 the raised sill leaves only 98 cm of upper wall.
// Keep the opening free, including on clients using the lower shop sill.
// The opposite wall has room for the full sash and the small side light.
function staggered(width, shop, steep) {
  const { parts, band, bar, strip, rows, openings, frame, bay } = elevation(width, 7, 2, shop, 4);
  const [a,b] = rows[0], tile = rgb('c1bdb4'), seam = rgb('8d8984');
  for (const [i, [l,r]] of openings.entries()) {
    const x = l + (i % 2 ? .49 : .266) * (r - l);
    frame(l,r,a,b,ebony);
    bar(x, .074, a, b, iron, .018);
    if (steep) {
      // The raised face has no second row on the steep pavement.
      // Deep heads and narrow shaded side lights leave the centre open
      // for the lit panes seen with the lower sill.
      const shade = rgb('42484c');
      strip(l, r, b - .088, b, shade, .013);
      strip(l - .086, r + .086, b + .069, b + .124, seam, .11, -.012);
      const u = i % 2 ? r - .244 : l, w = i % 2 ? r : x - .04;
      strip(u, w, a, b - .091, shade, .014);
      strip(u + .028, w - .028, a + .058, b - .146, rgb('5c6870'), .019);
      strip(u + .031, w - .031, b - .246, b - .213, alloy, .025);
      strip(l - .096, r + .096, a - .134, a - .068, tile, .092, -.012);
    } else if (i % 2 === 0) strip(l, x - .04, a + .36, a + .416, iron, .018);
    if (i) {
      bar(i * bay, .127, shop + .044, 6.156, tile, .053, -.013);
      bar(i * bay + .089, .029, shop + .052, 6.148, seam, .021);
    }
  }
  band(6.166, 6.208, seam, .083, -.014);
  band(6.217, 6.748, iron, .116, -.016);
  band(6.754, 6.83, ebony, .187, -.014);
  return parts;
}

// 474. Nine vertical lights with a low horizontal rail. The narrow
// ventilator is set inside a tall pane just left of the middle.
function steelGrid() {
  const { parts, band, bar, strip, rows, openings, frame, bay } = elevation(9.702, 15.2, 5, 4.371, 3, 'grid');
  const [a,b] = rows[0], y = a + (b - a) * .27;
  for (const [l,r] of openings) {
    frame(l, r, a, b, iron, .072);
    for (const f of [1/3, 2/3]) {
      const x = l + (r - l) * f;
      bar(x, .068, a, b, iron, .084, -.012);
      bar(x - .021, .019, a + .004, b - .004, pewter, .093);
    }
    strip(l, r, y, y + .059, iron, .098);
  }
  for (const x of [bay, 2 * bay]) bar(x, .46, a - .074, b + .074, iron, .013);
  const [l,r] = openings[1];
  strip(l + .02, l + (r - l) / 3 - .039, b - .248, b - .193, ebony, .019);
  band(4.449, a - .078, rgb('747f88'), .159, -.013);
  band(a - .124, a - .093, alloy, .17);
  band(b + .082, b + .218, iron, .122, -.016);
  return parts;
}

// 475. A cantilevered pale metal surround turns the crossing, with a
// deep soffit, small fittings under the nose and a continuous red reveal.
function mintCorner(width, shop, bays, side) {
  const { parts, band, strip, bar, rows, openings, bay } = elevation(width, 7.915, 2, shop, bays, 'ribbon');
  const mint = rgb('a4bdb6'), silver = rgb('c8dad3'), seal = rgb('536966');
  const [a,b] = rows[0], cap = 6.541;
  const x = side ? width - .223 : .223;
  bar(x, .39, shop + .065, cap - .015, mint, .222, -.014);
  bar(x + (side ? -.138 : .138), .047, shop + .087, cap - .026, silver, .232);
  for (const [l,r] of openings) {
    bar((l + r) / 2, .054, a, b, seal, .056, -.014);
    strip(l, r, a - .083, a - .023, seal, .075, -.01);
  }
  band(cap, 6.858, mint, .368, -.015);
  band(6.614, 6.698, rgb('b72344'), .38);
  band(6.874, 7.653, seal, .139, -.015);
  for (let i = 0; i < 2 * bays; i++) {
    const l = i * bay / 2;
    strip(l + .019, l + bay / 2 - .019, 6.894, 7.631, mint, .146);
  }
  band(7.666, 7.811, silver, .263, -.015);
  for (let i = 0; i < 9 * bays; i++) {
    const mid = (i + .5) * bay / 9;
    bar(mid, .091, 6.553, 6.596, ivory, .378);
    bar(mid, .078, 7.711, 7.772, ivory, .274);
  }
  return parts;
}

// 484. Four sashes with small opening lights, three sliding pairs above.
// Leave gaps in the screen over the last bay for the room light.
function ceramic() {
  const { parts, band, bar, strip, rows, openings, frame, pair, bay } = elevation(11.016, 10.5, 3, 4.187, 4);
  const grout = rgb('aaa69f'), sill = rgb('c2b8ab'), metal = rgb('726e65');
  for (const [i, [a,b]] of rows.entries()) {
    for (const [j, [l,r]] of openings.entries()) {
      if (i && j === 3) {
        frame(l, r, a, b, grout);
        for (const x of [l - .039, r + .039]) bar(x, .056, a - .012, b + .016, sill, .055, -.011);
        for (let k = 0; k < 12; k++) {
          const y = a + (b - a) * k / 12;
          strip(l - .031, r + .031, y, y + .062, rgb('cec9bc'), .046);
        }
        strip(l + .301, r - .118, b - .233, b - .065, soot, .058, .038);
      } else if (i) pair(l, r, a, b, metal);
      else {
        frame(l, r, a, b, metal);
        const y = a + .52 * (b - a);
        strip(l, r, y, y + .063, metal, .017);
        bar((l + r) / 2, .061, a, y, metal, .013);
        if (j === 1 || j === 3) {
          bar(l + .341, .059, y + .063, b, metal, .013);
          strip(l, l + .311, b - .278, b - .227, pewter, .017);
        }
      }
      strip(l - .097, r + .097, a - .137, a - .068, sill, .119, -.012);
    }
    for (let k = 1; k < 4; k++) {
      const y = b + .088 + k * .203;
      band(y, y + .013, grout, .013);
    }
  }
  for (let i = 1; i < 4; i++) {
    for (const dx of [-.211, 0, .211]) bar(i * bay + dx, .015, 4.271, 9.607, grout, .017);
  }
  band(6.352, 6.543, sill, .227, -.014);
  band(6.509, 6.534, ivory, .241);
  band(9.679, 9.761, sill, .087, -.013);
  return parts;
}

// 490. A pair of shaded openings above the door, one pale sliding sash
// on the return. Upright brick headers line the recesses and the eaves.
function redBrick(side) {
  const w = side ? 4.255 : 5.523;
  const { parts, rows, openings, strip, bar, band, frame, pair } = elevation(w, 6.9, 2, side ? 4.204 : 4.178, side ? 1 : 2);
  const russet = rgb('ac6b53'), dark = rgb('6e4237'), clay = rgb('c07d60');
  const [a,b] = rows[0];
  for (const [l,r] of openings) {
    if (side) pair(l, r, a, b, alloy);
    else frame(l, r, a, b, dark, .092);
    strip(l - .114, r + .114, b + .101, b + .286, russet, .093, -.015);
    for (let j = 0; j < 11; j++) {
      const x = l - .085 + (j + .5) * (r - l + .17) / 11;
      bar(x, .026, b + .11, b + .277, j % 3 ? dark : clay, .105);
    }
    strip(l - .068, r + .068, b - .026, b + .06, soot, .044);
  }
  band(6.594, 6.821, dark, .135, -.015);
  band(6.648, 6.802, russet, .143);
  const count = Math.ceil(w / .145);
  for (let i = 0; i < count; i++) bar((i + .5) * w / count, .022, 6.661, 6.798, clay, .151);
  return parts;
}

export const bongcheonRoadFronts = {
  280: { 1: bow() },
  281: { 1: limestone() },
  282: { 1: brickCourse() },
  283: { 1: paleReturns() },
  284: { 9: greyTile() },
  285: { 1: chamferReturn(13.366, 13.212, 5.043), 2: chamfer(), 3: chamferReturn(11.838, .154, 4.12) },
  286: { 0: redPiers(8.786, true), 1: redPiers(9.651, false) },
  287: { 1: awning() },
  288: { 1: blackGlass(10.623, 4.451, 3), 4: blackGlass(4.751, 4.247, 1) },
  289: { 0: staggered(12.742, 5.124, true), 2: staggered(11.967, 4.123, false) },
  290: { 4: steelGrid() },
  291: { 9: mintCorner(9.502, 4.517, 3, true), 10: mintCorner(13.437, 4.403, 4, false) },
  292: { 3: ceramic() },
  293: { 2: redBrick(false), 4: redBrick(true) }
};
