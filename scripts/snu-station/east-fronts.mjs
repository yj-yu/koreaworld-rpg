// East of the station, towards Nakseongdae. The notes and photograph
// dates are in data/snu-station/nakseongdae.json, station-back.json and north.json.
// Only the exposed walls get trim. The worker owns the recessed windows,
// night lights, name boards and doors. All dimensions below are in metres.
import { wall, rgb } from './upper-fronts.mjs';

const ink = rgb('292e32'), slate = rgb('43484c'), gray = rgb('848b8e');
const alloy = rgb('b5b8b6'), chalk = rgb('dfdfd8'), cream = rgb('ece8df');

// The first vertex is on the right when looking from the street. Measure
// the sills from the shop thresholds, including the slope on each return.
// Where there is no shop the first row starts at the regular storey line.
function face(width, height, floors, shop, count, pattern, upper = shop) {
  const { parts, piece, band, ends } = wall(width);
  const post = (x, w, ...rest) => piece(width - x, w, ...rest);
  const strip = (l, r, ...rest) => post((l + r) / 2, r - l, ...rest);
  const [inset, sill, head] = {
    panel: [.12, .24, .76], punched: [.21, .23, .8], ribbon: [.02, .24, .79], bays: [.07, .16, .9],
  }[pattern];
  const step = width / count, pitch = (height - .9) / floors;
  // A steep pavement can move the shop up in the web worker. Keep the
  // full opening clear at both thresholds. At 1840 the return compresses
  // all upper rows equally between the shop and parapet.
  const level = (i, st) => {
    const space = height - .9 - st;
    if (Math.round(st / pitch) > 1 && space >= (floors - 1) * 1.2) return st + i * space / (floors - 1);
    return i === 0 && st ? st : (i + 1) * pitch;
  };
  const y = (i, f, st) => level(i, st) * (1 - f) + level(i + 1, st) * f;
  const rows = Array.from({ length: floors - 1 }, (_, i) => [y(i, sill, shop), y(i, head, upper)]);
  const panes = Array.from({ length: count }, (_, i) => [(i + inset) * step, (i + 1 - inset) * step]);
  return { parts, post, strip, band, ends, step, panes, rows };
}

// Bongcheon-ro 492. A single course of sliders in dark plum brick.
// Each lintel is flush. The projecting sills carry small pale housings.
function plumBrick() {
  const { parts, post, strip, panes, rows, band } = face(10.183, 7, 2, 4.193, 3, 'panel');
  const [a, b] = rows[0], joint = rgb('998681'), brick = rgb('695453');
  for (const [l, r] of panes) {
    for (const x of [l - .049, r + .049]) post(x, .098, a, b, slate, .089, -.012);
    strip(l - .098, r + .098, a - .094, a, ink, .157, -.014);
    strip(l - .098, r + .098, b, b + .055, slate, .014);
    for (const x of [l + .125, r - .125]) post(x, .145, a - .208, a - .094, chalk, .251, -.012);
  }
  for (let y = b + .126; y < 6.66; y += .091) band(y, y + .012, joint, .012);
  band(6.67, 6.915, brick, .058, -.012);
  band(6.915, 7.004, gray, .161, -.012);
  return parts;
}

// 493. Uneven dark vertical seams. The left-hand light has a deeper
// surround than its neighbour. Only the lower pair is clear at night.
function flutedShop() {
  const { parts, rows, panes, band, post, strip } = face(8.8, 10.5, 3, 3.94, 2, 'punched', 4.002);
  const metal = rgb('292929'), bronze = rgb('705044'), ash = rgb('474544');
  for (const [i, [a, b]] of rows.entries()) {
    for (const [j, [l, r]] of panes.entries()) {
      const w = j ? .07 : .142;
      for (const x of [l - w / 2, r + w / 2]) post(x, w, a, b, metal, j ? .072 : .169, -.012);
      strip(l - w, r + w, a - .084, a, bronze, .132, -.012);
      strip(l - w, r + w, b, b + .077, metal, .107, -.012);
      if (!i && !j) strip(l, r, a + .49, a + .536, ink, .014);
    }
    for (const [l, r] of [[.05, .77], [3.66, 5.24], [8, 8.79]]) {
      for (let x = l + .09; x < r - .05; x += .253) post(x, .038, a, b, ash, .052, -.012);
    }
  }
  band(9.41, 10.25, metal, .013);
  band(10.25, 10.417, ash, .164, -.012);
  band(10.417, 10.5, ink, .205, -.012);
  return parts;
}

// 495. Brown granite below a long silver-framed window. Keep the
// spandrels clear so the sign system can place the upper tenants.
function granite() {
  const { parts, band, rows, panes, post } = face(9.372, 14, 4, 3.999, 2, 'ribbon');
  const granite = rgb('5c4140'), joint = rgb('876763');
  for (const [a, b] of rows) {
    band(a - .191, a - .071, granite, .094, -.012);
    band(a - .071, a, alloy, .124, -.012);
    band(b, b + .102, slate, .122, -.012);
    for (const [l, r] of panes) {
      for (const x of [l - .031, r + .031]) post(x, .062, a, b, alloy, .075, -.012);
      post((l + r) / 2, .067, a, b, alloy, .014);
    }
  }
  for (let x = .465; x < 9.36; x += .936) post(x, .024, 4.034, rows[0][0] - .191, joint, .014);
  band(13.24, 13.911, granite, .051, -.012);
  band(13.911, 14.004, alloy, .182, -.012);
  return parts;
}

// 502. Warm masonry around three pairs of pale sliding windows. A
// continuous cream apron above the shop returns under the narrow end bay.
function apricot() {
  const { parts, strip, post, rows, panes, band } = face(8.72, 10.46, 3, 4.2, 3, 'panel');
  const clay = rgb('b7806e'), reveal = rgb('93685b'), putty = rgb('e7dcc8');
  band(4.237, 4.311, putty, .22, -.012);
  band(4.311, rows[0][0], cream, .185, -.012);
  for (const [i, [a, b]] of rows.entries()) {
    for (const [j, [l, r]] of panes.entries()) {
      const w = j === 2 ? .195 : .092;
      for (const x of [l - w / 2, r + w / 2]) {
        post(x, w, a, b, clay, .165, -.012);
        post(x + (x < l ? 1 : -1) * (w / 2 - .025), .05, a, b, reveal, .172);
      }
      strip(l - w, r + w, b, b + .11, clay, .193, -.012);
      if (i) strip(l - w, r + w, a - .081, a, putty, .11, -.012);
    }
  }
  band(10.189, 10.357, clay, .158, -.012);
  band(10.357, 10.46, chalk, .221, -.012);
  return parts;
}

// Nambusunhwan-ro 1840. Two different finishes meet at the cosmetics
// shop. A projecting stone sill separates the salon from the cafe floor.
// The return on the uphill lane has a darker, panelled finish.
function gyerim(side) {
  const width = side ? 15.526 : 32.29, count = side ? 4 : 8;
  const { parts, post, strip, rows, band, step } = face(width, 13.5, 4,
    side ? 4.797 : 4.13, count, 'ribbon', side ? 5.006 : 4.273);
  const stone = rgb('c6c7c0'), warm = rgb('c5bdac'), seam = rgb('85837e');
  const metal = rgb('777973'), lead = rgb('515657');
  for (const [i, [a, b]] of rows.entries()) {
    const base = i ? rows[i - 1][1] + .06 : side ? 5.051 : 4.327;
    const finish = side ? metal : i ? stone : warm;
    band(base, a - .09, finish, .011);
    for (let x = step * .5; x < width - .04; x += step * .5) {
      post(x, .026, base, a - .09, side ? lead : seam, .016);
    }
    if (side) band(base + .103, base + .124, lead, .013);
    band(a - .09, a, side ? lead : alloy, i === 1 ? .244 : .112, -.012);
    band(b, b + .06, side ? lead : seam, .014);
    for (let j = 1; j < count; j++) {
      post(j * step, .14, a, b, side ? lead : i ? alloy : chalk, .014);
    }
  }
  const lo = rows[2][1] + .06;
  band(lo, 13.31, side ? metal : stone, .062, -.012);
  for (let i = 1; i < count * 2; i++) post(step * i / 2, .025, lo, 13.31, side ? lead : seam, .067);
  band(13.31, 13.448, side ? lead : alloy, .137, -.012);
  band(13.448, 13.509, gray, .176, -.012);
  if (!side) {
    strip(step * .88, step * 3.1, 13.509, 13.574, lead, .365, -.034);
    strip(step * .88, step * 3.1, 13.574, 13.611, alloy, .392, -.033);
  }
  return parts;
}

// Nambusunhwan-ro 1842. Heavy white side cheeks and one offset pier
// separate the long salon window from the short right-hand sash.
function salon() {
  const width = 11.277;
  const { parts, step, strip, post, band, ends, rows } = face(width, 13.1, 4, 4.268, 3, 'ribbon');
  const enamel = rgb('eae6de'), reveal = rgb('aaa79d');
  ends(.071, 4.32, 12.98, enamel, .172);
  for (const [i, [a, b]] of rows.entries()) {
    strip(.071, width - .071, a - .263, a - .057, enamel, .113, -.012);
    strip(.071, width - .071, a - .057, a, reveal, .198, -.012);
    post(step * 2, .144, a, b, enamel, .148, -.012);
    post(step, .059, a, b, gray, .013);
    strip(.071, width - .071, b, b + .103, alloy, i ? .114 : .012, i ? -.014 : .012);
    if (!i) strip(.071, width - .071, 4.32, a - .263, chalk, .172, -.012);
  }
  band(12.98, 13.1, enamel, .21, -.012);
  return parts;
}

// 1843. Five narrow bays on the alley, two long rows over the main
// pavement. Each dark rib projects farther as it passes the lintel.
// Thin pale stripes meet at the chamfer around the corner sweet shop.
function ribbed(width, count, shop) {
  const { parts, post, step, rows, band, ends } = face(width, 10.5, 3, shop, count, 'bays');
  const granite = rgb('4d5362'), spine = rgb('363c49'), buff = rgb('a49a8e');
  const start = Math.max(4.025, shop + .075);
  const [a, b] = rows[0], [u, v] = rows[1];
  band(6.21, 6.49, buff, .011);
  band(6.49, 6.682, chalk, .011);
  band(6.682, u, buff, .011);
  ends(.112, start, 10.284, granite, .196);
  for (let i = 1; i < count; i++) {
    const x = i * step;
    post(x, .17, start, 10.284, spine, .015);
    for (const [low, high] of [[Math.max(a, start), Math.min(5.98, b)], [u, v]]) {
      post(x, .154, low, high, granite, .164, -.012);
      post(x - .042, .023, low + .003, high - .003, gray, .17);
    }
    post(x, .158, v, v + .335, granite, .221, -.012);
  }
  band(10.284, 10.413, spine, .204, -.012);
  band(10.413, 10.501, gray, .249, -.014);
  return parts;
}

function chamfer() {
  const { parts, band } = wall(.707);
  band(6.21, 6.49, rgb('a49a8e'), .011);
  band(6.49, 6.682, chalk, .011);
  band(6.682, 6.912, rgb('a49a8e'), .011);
  band(10.284, 10.413, rgb('363c49'), .204, -.012);
  band(10.413, 10.501, gray, .249, -.014);
  return parts;
}

// 1846. Four plum-coloured projecting window surrounds and a separate
// two-storey light to the right. The guard above the tiles has open air
// below its rail. The narrow wing facing another wall stays untouched.
function tileCourt() {
  const width = 13.148;
  const { parts, rows, post, strip, band, panes } = face(width, 10.5, 3, 4.108, 5, 'panel');
  const plum = rgb('563331'), shadow = rgb('372929'), tile = rgb('d8d1c1');
  const grout = rgb('a9a396'), sheen = rgb('714743'), glass = rgb('728594');
  for (const [a, b] of rows) {
    for (const [l, r] of panes.slice(0, 4)) {
      for (const x of [l - .071, r + .071]) post(x, .142, a, b, shadow, .176, -.012);
      strip(l - .212, r + .212, a - .127, a, plum, .314, -.012);
      strip(l - .19, r + .19, a - .094, a - .064, sheen, .319);
      strip(l - .22, r + .22, b, b + .149, plum, .281, -.012);
      strip(l - .22, r + .22, b, b + .032, shadow, .288);
    }
    for (const [i, [l]] of panes.slice(1).entries()) {
      for (const f of [.23, .415]) post(l - f, .021, a, b, grout, .012);
      if (i < 3) post(l - .321, .16, a, b, tile, .011);
    }
  }
  const [l, r] = panes[4], [a, b] = rows[0], [u, v] = rows[1];
  strip(l, r, b, u, glass, .011);
  for (const x of [l - .04, r + .04]) post(x, .08, a, v, ink, .015);
  for (const y of [a - .073, b, u - .073, v]) strip(l, r, y, y + .073, slate, .016);
  for (let x = .13; x < l - .1; x += .214) {
    post(x, .017, b + .149, u - .127, grout, .012);
    post(x, .017, v + .149, 10.319, grout, .012);
  }
  for (let y = b + .224; y < u - .145; y += .213) strip(0, l - .098, y, y + .016, grout, .015);
  for (let y = v + .247; y < 10.3; y += .213) band(y, y + .016, grout, .015);
  band(10.319, 10.472, tile, .115, -.012);
  band(10.472, 10.511, alloy, .15, -.014);
  for (let i = 0; i < 9; i++) post(.386 + i * (width - .772) / 8, .041, 10.511, 10.918, gray, .084, .03);
  strip(.349, width - .349, 10.918, 10.972, alloy, .103, .017);
  return parts;
}

// 1852. The brunch cafe, clinic and restaurants share a continuous
// timber surround. The bright metal drip edge wraps the acute corner.
function timber(width, shop, side) {
  const { parts, band, post, strip, rows, step } = face(width, 18.072, 6, shop, 3, 'ribbon');
  const cedar = rgb('695748'), aged = rgb('675f48'), joint = rgb('403830');
  const wood = rgb('534839'), trim = rgb('c7c2b9');
  for (const [i, [a, b]] of rows.entries()) {
    const base = i ? rows[i - 1][1] + .093 : shop + .048;
    const sill = a - .09;
    band(base, sill, i > 2 ? wood : i ? aged : cedar, .011);
    for (let y = base + .11; y < sill - .027; y += .151) band(y, y + .019, joint, .015);
    for (const x of [step, step * 2]) post(x, .106, a, b, i > 1 ? alloy : ink, .105, -.012);
    band(sill, a, i ? alloy : trim, .182, -.012);
    band(b, b + .093, i ? joint : trim, i ? .142 : .239, -.012);
    if (!i && !side) {
      for (let j = 0; j < 6; j++) post(step * (j + .5) / 2, .043, b + .093, b + .165, joint, .154, -.012);
    }
  }
  const line = rows.at(-1)[1] + .093;
  band(line, 17.831, wood, .071, -.012);
  for (let y = line + .115; y < 17.805; y += .136) band(y, y + .016, joint, .077);
  band(17.831, 17.947, joint, .315, -.012);
  band(17.947, 18.041, cedar, .355, -.012);
  band(18.041, 18.084, trim, .381, -.014);
  for (let j = 0; j < 7; j++) {
    const c = (j + .5) * width / 7;
    strip(c - .075, c + .075, 17.764, 17.831, ink, .282, .111);
  }
  return parts;
}

// 1855. Small pale tiles and grouped white sashes on both sides of
// the corner. The lower part of each window is split into four lights.
// Keep the drainage stack against the corner above the existing shops.
function ivoryTile(width, count, shop, side) {
  const { parts, panes, band, post, strip, rows } = face(width, 10.5, 3, shop, count, 'punched', side ? 3.875 : 4.451);
  const clay = rgb('a8a696'), shadow = rgb('828378'), edge = rgb('d1d0c4');
  for (const [i, [a, b]] of rows.entries()) {
    for (const [l, r] of panes) {
      for (const x of [l - .063, r + .063]) post(x, .126, a, b, edge, .107, -.012);
      strip(l - .126, r + .126, a - .09, a, chalk, .134, -.012);
      strip(l - .126, r + .126, b, b + .053, shadow, .014);
      const rail = a + .38 * (b - a);
      strip(l, r, rail, rail + .047, chalk, .016);
      for (const f of [.25, .75]) post(l + f * (r - l), .044, a, rail, chalk, .014);
    }
    const lo = b + .089, hi = i ? 10.233 : rows[i + 1][0] - .126;
    for (let y = lo; y < hi; y += .185) band(y, y + .013, clay, .012);
  }
  const x = side ? width - .14 : .14;
  post(x, .116, Math.max(4.1, shop + .161), 10.24, gray, .17, -.012);
  for (const y of [5.52, 7.55, 9.883]) post(x, .16, y, y + .061, alloy, .202, .151);
  band(10.24, 10.421, edge, .165, -.012);
  band(10.421, 10.503, gray, .214, -.012);
  return parts;
}

export const eastFronts = {
  340: { 3: plumBrick() },
  341: { 1: flutedShop() },
  342: { 3: granite() },
  343: { 3: apricot() },
  344: { 2: gyerim(true), 3: gyerim(false) },
  345: { 5: salon() },
  346: { 4: ribbed(8.635, 5, 0), 5: chamfer(), 6: ribbed(34.482, 20, 4.478) },
  347: { 0: tileCourt() },
  348: { 0: timber(10.648, 4.282, true), 5: timber(10.869, 4.197, false) },
  349: { 9: ivoryTile(34.883, 8, 4.314, false), 10: ivoryTile(19.992, 4, 3.735, true) },
};
