// South side of the north block and the opposite fronts west of the station.
// References and original wall samples live in data/snu-station/west.json.
// Only projecting sections need a solid. Fine metalwork stays behind the
// tenant lettering at 20 mm. The worker supplies glass, light and recesses.
import { wall, rgb } from './upper-fronts.mjs';

const coal = rgb('242b31'), iron = rgb('363d44'), zinc = rgb('858f94');
const frost = rgb('c6c7c2'), ivory = rgb('e3dfd4'), bronze = rgb('64544d');

// Dimensions in metres above each building's ground datum. The photographed
// elevations run from right to left in their footprint. Use their own sloping
// shop thresholds and the same upper row spacing as chunk-worker.js.
function elevation(width, height, floors, shop, bays, pattern) {
  const { parts, piece, band, ends } = wall(width);
  const post = (x, w, ...rest) => piece(width - x, w, ...rest);
  const strip = (l, r, ...rest) => post((l + r) / 2, r - l, ...rest);
  const [inset, sill, head] = {
    curtain: [.024, .17, .97], bays: [.07, .16, .9], ribbon: [.02, .24, .79], punched: [.21, .23, .8],
  }[pattern];
  // For a glass wall follow its original 1.6 m curtain bays. The glass
  // texture already provides the small vertical bars and lit panes.
  const roof = height - .9, pitch = roof / floors, step = width / bays;
  const fit = Math.round(shop / pitch) > 1 && roof - shop >= (floors - 1) * 1.2;
  const y = i => fit ? shop + (roof - shop) * (i - 1) / (floors - 1) : i === 1 && shop ? shop : pitch * i;
  const rows = Array.from({ length: floors - 1 }, (_, n) => {
    const lo = y(n + 1), span = y(n + 2) - lo;
    return [lo + span * sill, lo + span * head];
  });
  const panes = Array.from({ length: bays }, (_, i) => [(i + inset) * step, (i + 1 - inset) * step]);
  return { parts, post, strip, band, ends, rows, panes, step };
}

// 1801. Fine pale courses across a charcoal stone surround. The broad
// dark band over each row leaves space for the tenants above the restaurant.
function charcoal() {
  const width = 28.778;
  const { parts, rows, post, strip, band, ends, step } = elevation(width, 38.55, 8, 4.933, 18, 'curtain');
  const stone = rgb('39393d'), fleck = rgb('bdb3a6'), joint = rgb('545458');
  // The original two blade signs span the first rows. The projecting
  // lip stops on either side of each bracket.
  function course(a, b, c, depth) {
    const gaps = [];
    if (a < 12 && b > 5.34) gaps.push([11.29, 12.02]);
    if (a < 7.05 && b > 5.34) gaps.push([15.55, 16.27]);
    let start = .255;
    for (const [l, r] of gaps) {
      strip(start, l, a, b, c, depth, -.012);
      strip(l, r, a, b, c, .014);
      start = r;
    }
    strip(start, width - .255, a, b, c, depth, -.012);
  }
  ends(.25, 4.98, 38.335, stone, .176);
  let lo = 4.973;
  for (const [a, b] of rows) {
    strip(.25, width - .25, lo, a - .225, stone, .011);
    course(a - .225, a - .067, fleck, .101);
    course(a - .063, a - .004, coal, .132);
    for (let i = 3; i < 18; i += 3) {
      const x = i * step;
      post(x, .16 * step, a, b, iron, .013);
      post(x, .065, a, b, coal, .095, -.012);
      post(x, .042, lo, a - .225, joint, .016);
    }
    course(b + .004, b + .092, coal, .143);
    lo = b + .092;
  }
  strip(.255, width - .255, lo + .004, 38.336, stone, .049, -.012);
  band(38.34, 38.49, joint, .214, -.014);
  band(38.494, 38.56, zinc, .238, -.012);
  return parts;
}

// 1799. Pale stone cheeks and fine bronze joints against reflective bands.
// Narrow reveals between the horizontal panels cast a second shadow line.
function daeyeong() {
  const width = 13.619;
  const { parts, rows, panes, post, strip, band, ends } = elevation(width, 40.195, 9, 5.081, 3, 'bays');
  const stone = rgb('d1c5b7'), joint = rgb('806f60'), shadow = rgb('48403d');
  const pewter = rgb('798985'), smoke = rgb('637272');
  ends(.252, 5.12, 39.8, stone, .188);
  const inset = (...rest) => strip(.252, width - .252, ...rest);
  for (const [i, [a, b]] of rows.entries()) {
    inset(a - .149, a - .06, shadow, .124, -.012);
    inset(a - .06, a, bronze, .096, -.01);
    inset(b, b + .049, joint, .016);
    if (i + 1 < rows.length) {
      const top = rows[i + 1][0] - .149;
      inset(b + .049, top, i < 3 ? pewter : smoke, .011);
      inset(b + .123, b + .162, shadow, .016);
      for (const [l, r] of panes) post((l + r) / 2, .026, b + .162, top, joint, .016);
    }
    for (const [k, [l, r]] of panes.entries()) {
      for (const f of [.25, .75]) post(l + f * (r - l), .034, a, b, bronze, .013);
      if (k) post(l - .318, .622, a, b, i < 3 ? pewter : smoke, .012);
    }
  }
  band(39.8, 40.094, stone, .145, -.014);
  band(40.094, 40.2, frost, .225, -.014);
  return parts;
}

// 1797. The dark upper rail and the recessed grey spandrel sit between
// two rows of glazing. The east return is hidden behind the next building.
function hohye() {
  const width = 15.033;
  const { parts, post, strip, ends, band, rows, step } = elevation(width, 32.218, 8, 4.681, 9, 'curtain');
  const rock = rgb('555457'), seam = rgb('827a70'), bar = rgb('293138');
  ends(.232, 4.72, 31.826, rock, .158);
  const inset = (...rest) => strip(.236, width - .236, ...rest);
  for (const [i, [a, b]] of rows.entries()) {
    for (const [lo, hi, colour, front] of [
      [a - .115, a - .056, seam, .134], [a - .052, a - .004, coal, .091],
    ]) {
      if (i) inset(lo, hi, colour, front, -.012);
      else {
        strip(.236, 12.43, lo, hi, colour, front, -.012);
        strip(12.43, 13.17, lo, hi, colour, .014);
        strip(13.17, width - .236, lo, hi, colour, front, -.012);
      }
    }
    inset(b + (i ? .004 : .043), b + .09, bar, .139, -.012);
    if (i + 1 < rows.length) {
      const end = rows[i + 1][0] - .115;
      inset(b + .09, end, rock, .011);
      inset(end - .15, end - .115, seam, .016);
    }
    for (let j = 3; j < 9; j += 3) {
      const x = j * step;
      post(x, step * .165, a, b, bar, .014);
      // Keep the upper tenant board clear on the right-hand bank.
      post(x, .122, a, i === 0 ? 6.98 : b, iron, .104, -.012);
    }
  }
  // Two low horizontal rails and the narrower opening above the pizza shop.
  const [a, b] = rows[0];
  for (const fraction of [.21, .48]) {
    const y = a + fraction * (b - a);
    inset(y, y + .042, coal, .017);
  }
  inset(31.34, 31.826, rock, .083, -.012);
  band(31.83, 32.113, iron, .19, -.012);
  band(32.117, 32.22, zinc, .235, -.014);
  return parts;
}

// 1795. A low shop row between towers. The raised sill of the uphill
// shops leaves a short second storey. Only that row is clear in the photo.
function whiteBrick() {
  const width = 24.361;
  const { parts, post, strip, rows, panes, band } = elevation(width, 10.421, 3, 4.598, 7, 'punched');
  const warm = rgb('d9d6cc'), mortar = rgb('b9b7af'), reveal = rgb('aea99e');
  band(4.655, 4.799, iron, .163, -.013);
  band(4.799, 4.852, zinc, .179, -.012);
  for (const [i, [a, b]] of rows.entries()) {
    const high = i === 1;
    for (const [l, r] of panes) {
      for (const x of [l - .05, r + .05]) post(x, .1, a, b, reveal, .081, -.013);
      strip(l - .1, r + .1, a - .086, a, frost, .114, -.012);
      strip(l - .1, r + .1, b, b + .075, warm, high ? .087 : .014, high ? -.012 : .014);
    }
    const end = high ? 9.98 : rows[1][0] - .086;
    for (let y = b + .157; y + .016 < end; y += .162) band(y, y + .016, mortar, .012);
    for (let j = 0; j <= panes.length; j++) {
      const left = j ? panes[j - 1][1] + .105 : 0;
      const right = j === panes.length ? width : panes[j][0] - .105;
      for (let y = a + .104; y < b - .02; y += .162) strip(left, right, y, y + .016, mortar, .012);
    }
  }
  band(9.98, 10.052, reveal, .13, -.012);
  band(10.052, 10.344, warm, .105, -.012);
  band(10.344, 10.425, ivory, .202, -.014);
  return parts;
}

// 1793. Two banks of mirror glass meet at a shallow fold over the pharmacy.
// The narrow upright has a highlight on one face and a deep blue reveal
// on the other. Each bank has four small opening lights at its foot.
function baekgwang() {
  const width = 19.957, mid = width / 2;
  const { parts, post, strip, band, rows, panes } = elevation(width, 46.499, 10, 4.213, 12, 'curtain');
  const seal = rgb('394755'), blue = rgb('617e90'), lip = rgb('b6b2a2');
  band(4.27, 4.422, lip, .178, -.012);
  band(4.426, 4.47, frost, .202, -.012);
  for (const [i, [a, b]] of rows.entries()) {
    band(a - .09, a - .004, seal, .087, -.012);
    band(b + .004, b + .044, seal, .06, -.012);
    for (const [j, [l, r]] of panes.entries()) {
      if (j && j !== 6) post(j * width / 12, .066, a, b, seal, .012);
      if (i >= 4 || j % 3 === 1) continue;
      const x = j < 6 ? r : l;
      strip(j < 6 ? x - 1.18 : x, j < 6 ? x : x + 1.18, a + .431, a + .488, zinc, .014);
    }
    post(mid - .072, .14, a, b, blue, .128, -.012);
    post(mid + .072, .14, a, b, seal, .152, -.012);
    post(mid + .019, .041, a + .008, b - .008, frost, .158);
    if (i + 1 < rows.length) {
      const end = rows[i + 1][0] - .09;
      band(b + .044, end, blue, .011);
      post(mid, .182, b + .044, end, seal, .016);
    }
  }
  band(45.6, 46.319, blue, .048, -.012);
  band(46.323, 46.436, seal, .172, -.012);
  band(46.44, 46.502, zinc, .212, -.014);
  return parts;
}

// 1802. A green entrance surround crosses two rows of the long beige
// elevation. Copper panels alternate with green on the two jambs. The
// descending pavement puts the first window below the usual trim height.
function campus() {
  const width = 29.474;
  const { parts, post, strip, band, rows, panes, step } = elevation(width, 59.6, 18, 1.792, 4, 'ribbon');
  const green = rgb('52736d'), copper = rgb('aa786a'), patina = rgb('365b56');
  const joint = rgb('978d80'), rail = rgb('495455'), sand = rgb('c7b9a9');
  const left = step, right = width - step;
  for (const [i, [a, b]] of rows.entries()) {
    const base = Math.max(4.07, a);
    const segments = i < 2 ? [[0, left - .146], [right + .146, width]] : [[0, width]];
    for (const [l, r] of segments) {
      if (i) strip(l, r, a - .081, a, rail, .101, -.012);
      strip(l, r, b, b + .074, rail, .078, -.012);
    }
    for (const [j, [l, r]] of panes.entries()) {
      if (i < 2 && (j === 1 || j === 2)) continue;
      for (const f of i < 6 ? [1 / 6, 1 / 3, 2 / 3, 5 / 6] : [1 / 3, 2 / 3]) post(l + (r - l) * f, .039, base, b, rail, .014);
      if (i < 6) post((l + r) / 2, .029, b + .074, rows[i + 1][0] - .081, joint, .012);
    }
  }
  const head = rows[1][1], bottom = 4.07;
  const sill = rows[0][1], lintel = rows[1][0] - .114;
  strip(left + .137, right - .137, sill, lintel, green, .011);
  strip(left + .137, right - .137, sill + .08, sill + .133, patina, .015);
  for (let i = 1; i < 12; i++) post(left + (right - left) * i / 12, .055, sill + .133, lintel, rail, .015);
  for (const side of [left, right]) {
    post(side, .274, bottom, head, patina, .016);
    for (const [a, b, colour] of [[bottom, 5.82, green], [7, 7.85, copper], [7.85, head, green]]) {
      post(side, .263, a, b, colour, .194, -.012);
      post(side + (side < width / 2 ? -.103 : .103), .049, a, b, patina, .197);
    }
  }
  for (const [j, [a, b]] of rows.slice(0, 2).entries()) {
    const base = Math.max(a, bottom);
    for (let n = 1; n < 12; n++) post(left + (right - left) * n / 12, .055, base, b, rail, .013);
    if (j) strip(left + .137, right - .137, a - .114, a, patina, .138, -.012);
  }
  strip(left - .14, right + .14, head, head + .204, patina, .216, -.012);
  strip(left - .14, right + .14, head + .204, head + .699, green, .191, -.012);
  strip(left - .14, right + .14, head + .699, head + 1.013, copper, .189, -.012);
  band(58.7, 59.433, sand, .06, -.012);
  band(59.433, 59.604, frost, .185, -.012);
  return parts;
}

// 218-gil 37. Only the long western stretch by the golf entrance. Its
// outer 55 cm already carry fins. Leave the short balcony returns alone.
function pravida() {
  const width = 26.172;
  const { parts, post, strip, rows, panes, step } = elevation(width, 47.8, 15, 0, 5, 'punched');
  const panel = rgb('86898c'), stone = rgb('a2a6ac'), mid = rgb('6c7176');
  const start = rows[1][0] - .19;
  for (let i = 1; i < 5; i++) {
    const x = step * i;
    post(x, step * .37, start, 46.9, panel, .011);
    for (const side of [-1, 1]) post(x + side * .89, .126, start, 46.9, mid, .014);
    for (const sign of [-1, 1]) post(x + sign * .46, .174, start, 46.9, stone, .013);
    for (const [k, [a, b]] of rows.slice(1).entries()) {
      const vent = i === 2 || i === 4;
      if (vent) {
        post(x, .55, a, b, mid, .014);
        if (k < 5) for (let j = 0; j < 4; j++) post(x, .54, a + .21 + j * .13, a + .256 + j * .13, iron, .017);
      } else {
        const side = (i + k) % 2 ? 1 : -1;
        post(x + side * .266, .195, a - .22, b + .29, k % 3 ? stone : mid, .016);
      }
    }
  }
  for (const [i, [a, b]] of rows.slice(1, 8).entries()) {
    for (const [l, r] of panes) {
      strip(l - .078, r + .078, b + .074, b + .328, panel, .011);
      if (i < 6) strip(l, r, a + .452, a + .51, frost, .013);
      for (const x of [l - .039, r + .039]) post(x, .078, a, b, frost, .015);
      strip(l - .078, r + .078, b, b + .074, frost, .015);
      if (i < 4) strip(l - .078, r + .078, a - .068, a, ivory, i < 2 ? .015 : .09, i < 2 ? .015 : -.012);
    }
  }
  strip(.56, width - .56, 5.66, 5.886, iron, .082, -.012);
  strip(.56, width - .56, 5.886, 5.951, zinc, .131, -.012);
  strip(.56, width - .56, 46.9, 47.66, panel, .058, -.012);
  strip(.56, width - .56, 47.66, 47.802, zinc, .148, -.012);
  return parts;
}

export const westFronts = {
  311: { 0: charcoal() },
  312: { 1: daeyeong() },
  313: { 2: hohye() },
  314: { 1: whiteBrick() },
  315: { 1: baekgwang() },
  317: { 9: campus() },
  320: { 3: pravida() },
};
