// North of the station. See north.json for photographs and estimates.
// All dimensions are in metres. The worker still lays out the shop, signs,
// window recesses and night lights. Only the visible upper trim is added.
import { wall, rgb } from './upper-fronts.mjs';

const ink = rgb('252d31'), slate = rgb('4b5357'), zinc = rgb('858b8d');
const silver = rgb('bfc3c0'), porcelain = rgb('e3e1d8'), ivory = rgb('eeeae0');

// Stand in the street and measure from the left. The two shop heights
// bound the centre sample and the higher sill on inclined pavements.
// Use the union of the openings so a rail never intrudes on either one.
function face(width, height, floors, count, pattern, shop, uphill = shop) {
  const { parts, piece, band } = wall(width);
  const post = (x, w, ...v) => piece(width - x, w, ...v);
  const strip = (left, right, ...v) => post((left + right) / 2, right - left, ...v);
  const [margin, bottom, top] = {
    curtain: [.04, .14, .99], green: [.04, .177, .944], ribbon: [.02, .24, .79], punched: [.21, .23, .8], panel: [.12, .24, .76],
  }[pattern];
  const step = width / count, roof = height - .9, pitch = roof / floors;
  const level = (i, sill) => {
    if (Math.round(sill / pitch) > 1 && roof - sill >= (floors - 1) * 1.2)
      return sill + i * (roof - sill) / (floors - 1);
    return i === 0 && sill ? sill : pitch * (i + 1);
  };
  const y = (i, f, s) => level(i, s) * (1 - f) + level(i + 1, s) * f;
  const rows = Array.from({ length: floors - 1 }, (_, i) => [y(i, bottom, shop), y(i, top, uphill)]);
  const panes = Array.from({ length: count }, (_, i) => [(i + margin) * step, (i + 1 - margin) * step]);
  return { parts, post, strip, band, rows, panes, step };
}

// Gwanak-ro 199. The next building hides the lower right third. Only
// the two highest glazed rows clear it from across the road.
function darkGlass() {
  const { parts, post, strip, rows, panes, step } = face(21.189, 25.411, 7, 7, 'curtain', 6.482, 6.506);
  const reveal = rgb('263936'), jade = rgb('536b64'), sand = rgb('bebcb2'), end = 4 * step;
  for (const [i, [a, b]] of rows.entries()) {
    const cap = i === 0 || i === 5 ? sand : jade, stop = i >= 4 ? 21.189 : end;
    strip(.052, stop, Math.max(6.745, a - .174), a - .042, cap, .088, -.009);
    strip(.052, stop, a - .042, a, ink, .137, -.012);
    strip(.052, stop, b, b + .065, reveal, .081, -.012);
    for (const [l, r] of panes.slice(0, i >= 4 ? 7 : 4)) {
      strip(l, r, a + .42, a + .456, reveal, .014);
    }
  }
  for (let i = 0; i <= 4; i++) {
    const x = i ? i * step : .055;
    post(x, i ? .164 : .1, 6.745, 24.39, reveal, .011);
    for (const [a, b] of [[6.747, 10.033], [10.974, 13.559], [14.478, 24.39]])
      post(x, i === 0 ? .095 : .078, a, b, i === 0 ? sand : jade, .163, -.01);
  }
  for (const x of [5 * step, 6 * step, 21.13]) post(x, .094, 18.724, 24.386, jade, .158, -.01);
  strip(.052, 21.189, 24.55, 24.943, reveal, .101, -.013);
  strip(.052, 21.189, 24.943, 25.016, silver, .216, -.013);
  return parts;
}

// 203. Four cool blue ribbons over the pale panel joints.
function blueClinic() {
  const { parts, post, rows, band, panes } = face(12.822, 41.777, 11, 4, 'ribbon', 5.833, 5.873);
  const blue = rgb('4d7493'), shadow = rgb('2f485c'), seam = rgb('a5a9ac');
  for (const [i, [a, b]] of rows.entries()) {
    band(a - .139, a - .039, blue, .085, -.015);
    band(a - .039, a, silver, .163, -.013);
    band(b, b + .052, shadow, .071, -.012);
    if (i) band(b + .052, b + .31, blue, .013);
    for (const [l, r] of panes) {
      post(l - .029, .055, a, b, i === 0 && l > 6 ? ivory : shadow, .072, -.009);
    }
    if (i < rows.length - 1) {
      const next = rows[i + 1][0];
      for (const x of [1.57, 4.81, 8.03, 11.24]) post(x, .026, b + .31, next - .139, seam, .012);
      if (i > 1) band(b + .69, b + .717, seam, .014);
    }
  }
  band(40.49, 40.778, silver, .062, -.012);
  band(40.778, 40.889, ivory, .263, -.012);
  band(41.62, 41.775, slate, .179, -.014);
  return parts;
}

// Bongcheon-ro 488. The wider west wall has a green glazed corner bay.
// The narrower return continues the sandstone courses and pale cornice.
function sandstone(corner) {
  const width = corner ? 13.727 : 7.63;
  const { parts, post, strip, rows, band, panes, step } = corner ?
    face(width, 36.2, 10, 5, 'panel', 4.323, 4.362) :
    face(width, 36.2, 10, 3, 'panel', 4.679);
  const ochre = rgb('c7b89f'), clay = rgb('948574'), grey = rgb('736e64');
  const teal = rgb('446467'), light = rgb('90acaa'), dark = rgb('36494b');
  const start = corner ? step : 0;
  for (const [i, [a, b]] of rows.entries()) {
    strip(start, width, a - .195, a, ochre, .015);
    strip(start, width, b, b + .081, grey, .011);
    for (const [j, [l, r]] of panes.entries()) {
      if (corner && !j) {
        const y = i ? rows[i - 1][1] : 4.448;
        strip(.083, step, y, a, teal, .011);
        strip(.083, step, a - .076, a, light, .044, -.008);
        post(step / 2, .056, a, b, light, .014);
        strip(l, r, b - .4, b - .354, dark, .017);
        continue;
      }
      const narrow = corner ? j === 1 || j === 2 : j === 0;
      if (!narrow) post((l + r) / 2, .063, a, b, dark, .013);
      strip(l - .045, r + .045, a - .098, a, narrow ? grey : clay, .107, -.016);
      if (i === 8) strip(l - .073, r + .073, b, b + .148, ochre, .184, -.014);
    }
    if (i > 1 && i < 8) {
      strip(start, width, b + .826, b + .859, clay, .013);
      for (let x = start + step / 2; x < width; x += step)
        post(x, .024, b + .081, rows[i + 1][0] - .195, clay, .011);
    }
  }
  if (corner) {
    for (const x of [.122, step - .092]) {
      post(x, .174, 4.48, 35.287, light, .017);
      for (const [a, b] of [[4.48, 6.58], [7.54, 10.12], [11.06, 35.28]])
        post(x, .108, a, b, porcelain, .212, -.009);
    }
  } else {
    post(width - .136, .231, 4.789, 34.67, ochre, .173, -.01);
    post(width - .277, .029, 4.789, 34.67, grey, .017);
  }
  band(34.684, 35.04, ochre, .105, -.017);
  band(35.04, 35.15, ivory, .262, -.01);
  band(35.15, 35.291, clay, .049);
  band(36.043, 36.197, grey, .112, -.008);
  return parts;
}

// 485. A narrow tiled stair face and the much deeper parking entrance.
// The small hoods turn the corner into the alley, below the tall white wall.
function stairTower() {
  const { parts, post, strip, band, panes, rows } = face(5.376, 24.5, 7, 2, 'punched', 4.3);
  const lower = rgb('62635f'), seam = rgb('bdb9ae'), stone = rgb('89897e');
  const base = rows[2][0] - .283;
  for (const [i, [a, b]] of rows.entries()) {
    const colour = i < 2 ? lower : seam;
    if (i < 2) {
      strip(0, panes[0][0], a, b, lower, .011);
      strip(panes[0][1], panes[1][0], a, b, lower, .011);
      strip(panes[1][1], 5.376, a, b, lower, .011);
      band(i ? rows[i - 1][1] : 4.376, a, lower, .011);
    }
    for (const [l, r] of panes) {
      for (const x of [l - .064, r + .064]) post(x, .12, a, b, slate, .119, -.013);
      strip(l - .12, r + .12, a - .094, a, ink, .161, -.016);
      strip(l - .12, r + .12, b, b + .049, ink, .015);
      strip(l, r, b - .417, b - .351, slate, .017);
    }
    for (const x of [.259, .468, 4.908, 5.023])
      post(x, .019, a, b, i < 2 ? slate : colour, .014);
  }
  band(rows[1][1], base, lower, .011);
  band(base, rows[2][0] - .172, stone, .179, -.009);
  band(rows[2][0] - .172, rows[2][0] - .098, porcelain, .214, -.009);
  post(.102, .19, 10.948, 23.94, ivory, .126, -.016);
  post(.101, .06, 10.951, 23.935, silver, .165, .103);
  for (let y = 11.4; y < 23.8; y += .426) {
    strip(.255, .543, y, y + .012, seam, .011);
    strip(4.832, 5.326, y, y + .012, seam, .011);
  }
  band(23.94, 24.237, ivory, .071, -.014);
  band(24.237, 24.361, zinc, .142, -.015);
  return parts;
}

function sideHoods(width, service) {
  const { parts, post, strip, band, rows, panes } = face(width, 24.5, 7, service ? 3 : 2, 'punched', 0);
  const oxblood = rgb('7c3332'), canvas = rgb('a04641'), grey = rgb('b0aba0');
  for (const [i, [a, b]] of rows.entries()) {
    for (const [l, r] of panes) {
      strip(l - .07, r + .07, a - .085, a, slate, .123, -.015);
      for (const x of [l - .047, r + .047]) post(x, .087, a, b, grey, .014);
      if (i === 0 && !service) {
        strip(l - .153, r + .153, b + .003, b + .179, oxblood, .409, -.014);
        strip(l - .116, r + .116, b + .179, b + .249, canvas, .316, -.009);
        strip(l - .065, r + .065, b + .249, b + .288, canvas, .193, -.01);
      } else strip(l - .067, r + .067, b, b + .05, slate, .011);
      if (!service) strip(l, r, a + .404, a + .452, ink, .017);
    }
    if (i > 1) band(b + .338, b + .365, grey, .012);
  }
  if (service) post(width - .126, .078, 4.28, 23.915, zinc, .137, -.012);
  band(23.94, 24.237, ivory, .071, -.014);
  band(24.237, 24.361, zinc, .142, -.015);
  return parts;
}

// 485-1 turns in two steps along the road. The warm dark bands run
// through the fold, while the piers respect the shorter end bay.
function foldedStone(width, count, shop) {
  const { parts, post, strip, band, panes, rows, step } = face(width, 20.329, 6, count, 'panel', shop);
  const umber = rgb('6b4b42'), clay = rgb('8b6958'), ash = rgb('9e978d');
  for (const [i, [a, b]] of rows.entries()) {
    const frame = i === 0 ? umber : slate;
    for (const [l, r] of panes) {
      for (const x of [l - .056, r + .056]) post(x, .112, a, b, frame, .091, -.012);
      post((l + r) / 2, i ? .047 : .075, a, b, frame, .017);
      strip(l - .112, r + .112, b, b + .073, frame, .046, -.015);
    }
    if (i) band(a - .137, a, clay, .158, -.015);
    const high = i === 0 ? 5.993 : b + .137;
    band(high, high + .073, umber, .014);
    band(high + .073, high + .159, clay, .011);
    for (let j = 1; j < count; j++) {
      post(step * j, .027, a, b, ash, .011);
      if (!i) post(step * j, .263, a, b, umber, .176, -.011);
    }
  }
  band(19.223, 19.422, ash, .081, -.015);
  band(19.422, 19.54, ivory, .21, -.013);
  band(20.22, 20.329, slate, .122, -.014);
  return parts;
}

// Gwanak Plaza. Five projecting ochre bays separate wider tiled piers.
// The blue clerestory crosses both. No roof geometry is implied here.
function plaza() {
  const { parts, band, post, strip, panes, rows } = face(42.743, 21.4, 5, 11, 'punched', 3.804, 4.304);
  const clay = rgb('a57448'), copper = rgb('bf905e'), seam = rgb('aaa79e');
  const navy = rgb('424f61'), sky = rgb('556578'), porcelainBlue = rgb('a8b2bc');
  // Five broad surrounds over the existing eleven lit bays. Stop the
  // projecting jambs across both rows of signs, including the blades.
  for (const [first, last] of [[0, 1], [2, 3], [4, 6], [7, 8], [9, 10]]) {
    const l = panes[first][0], r = panes[last][1];
    for (let i = 0; i < 3; i++) {
      const a = i ? rows[i - 1][1] : 4.387, b = rows[i][0];
      strip(l, r, a, b, clay, .011);
      for (let y = a + .35; y < b - .016; y += .35) strip(l, r, y, y + .015, copper, .014);
    }
    for (const x of [l - .32, r + .32]) {
      post(x, .618, 4.387, 15.923, copper, .012);
      post(x, .616, 4.87, 7.76, copper, .246, -.012);
      post(x, .616, 8.65, 15.921, copper, .246, -.012);
    }
    for (const [a, b] of rows.slice(0, 3)) {
      for (const x of [l - .043, r + .043]) post(x, .078, a, b, ivory, .016);
      strip(l - .074, r + .074, b, b + .071, ivory, .017);
      strip(l - .074, r + .074, a - .087, a, ivory, .017);
    }
  }
  for (let i = 1; i < panes.length; i++) {
    const l = panes[i - 1][1] + .633, r = panes[i][0] - .633;
    for (let y = 4.802; y < 15.9; y += .522) strip(l, r, y, y + .023, seam, .011);
  }
  const [a, b] = rows.at(-1);
  band(15.923, a, navy, .075, -.012);
  band(b, b + .191, navy, .11, -.012);
  for (let j = 0; j <= panes.length; j++) {
    const l = panes[j - 1]?.[1] ?? 0, r = panes[j]?.[0] ?? 42.743;
    strip(l, r, a, b, navy, .052, -.013);
    post((l + r) / 2, .052, a + .012, b - .012, sky, .102, .036);
  }
  for (const [l, r] of panes) strip(l, r, a + 1.12, a + 1.18, sky, .013);
  band(b + .191, b + .276, porcelainBlue, .184, -.01);
  band(21.197, 21.4, silver, .198, -.011);
  return parts;
}

// The short hotel elevation faces the lane, directly behind number 206.
// Frame the blue centre in dark fluted sheet without covering lit windows.
function hotel() {
  const { parts, post, strip, rows, band, panes, step } = face(9.386, 16.3, 4, 4, 'curtain', 4.539);
  const blue = rgb('425d72'), shadow = rgb('162128'), rib = rgb('404953');
  const l = panes[1][0], r = panes[2][1];
  for (const [i, [a, b]] of rows.entries()) {
    const bottom = i ? rows[i - 1][1] : 4.603;
    strip(l, r, bottom, a, blue, .011);
    strip(l, r, a - .066, a, silver, .014);
    for (const [x, z] of [[.017, l - .27], [r + .27, 9.369]]) {
      strip(x, z, bottom, a, shadow, .011);
      for (let y = bottom + .074; y < a - .022; y += .113) strip(x, z, y, y + .021, rib, .015);
    }
    if (i < 4) strip(l, r, a + .283, a + .321, slate, .014);
    for (const j of [0, 3]) {
      const [u, v] = panes[j];
      for (const x of [u - .046, v + .046]) post(x, .072, a, b, shadow, .012);
      strip(u, v, b - .29, b - .246, ink, .015);
    }
  }
  for (const x of [step, 3 * step]) {
    post(x, .104, 4.604, 16.128, silver, .017);
    for (const [a, b] of [[4.618, 7.221], [8.182, 9.806], [10.736, 16.121]])
      post(x, .081, a, b, zinc, .152, -.011);
  }
  band(15.425, 16.13, shadow, .048, -.011);
  for (let y = 15.471; y < 16.1; y += .112) band(y, y + .022, rib, .062);
  band(16.13, 16.202, slate, .247, -.014);
  band(16.202, 16.293, ink, .169, -.019);
  return parts;
}

// Haengun 1-gil 43. The projecting aluminium fins follow the existing
// glass joints. A dark stone return frames the three bays above the door.
function civicHall() {
  const { parts, post, strip, rows, band, step, panes } = face(20.661, 16.143, 4, 17, 'green', 4.735, 5.15);
  const blue = rgb('80b2b4'), dark = rgb('353b4c'), jade = rgb('47817c');
  const rail = rgb('bfc6c6'), shadow = rgb('636f72'), split = 14 * step;
  band(5.176, 5.222, porcelain, .174, -.011);
  band(5.222, rows[0][0], jade, .011);
  for (const [i, [a, b]] of rows.entries()) {
    const top = rows[i + 1]?.[0] || 15.784;
    strip(0, split, b, top, blue, .011);
    strip(split, 20.661, b, top, i === 2 ? dark : porcelain, i === 2 ? .082 : .011, i === 2 ? -.011 : .011);
    for (let j = 1; j < panes.length; j++) {
      const x = j * step;
      post(x, .078, a, top, rail, .016);
      if (i === 0 || j <= 14) post(x, .076, a + .02, b - .04, i ? silver : rail, i ? .225 : .164, -.01);
      else post(x, .073, a, b, dark, .018);
    }
    for (const [l, r] of panes) strip(l, r, b - .095, b - .048, l < split ? rail : shadow, .014);
  }
  for (const x of [.022, 20.639]) post(x, .043, 5.443, 15.778, ivory, .271, -.012);
  band(15.784, 16.103, porcelain, .206, -.012);
  band(16.103, 16.138, zinc, .253, -.014);
  return parts;
}

// Gwanak-ro 206. Round the corner past the dumpling shop, four bays
// become two. Pale ceramic piers and a stepped corner cap turn with them.
function whiteCorner(front) {
  const width = front ? 13.092 : 7.8;
  const { parts, post, strip, band, panes, rows, step } = face(width, 10.489, 3, front ? 4 : 2, 'panel', front ? 4.264 : 4.416);
  const chalk = rgb('e0dfd2'), line = rgb('b3b2a7'), wood = rgb('61483c');
  for (const [i, [a, b]] of rows.entries()) {
    for (const [j, [l, r]] of panes.entries()) {
      for (const x of [l - .047, r + .047]) post(x, .086, a, b, ink, .077, -.013);
      strip(l - .086, r + .086, a - .08, a, slate, .102, -.013);
      strip(l - .086, r + .086, b, b + .075, ink, .071, -.012);
      const sash = !i && (front ? j === 0 : j === 1) ? wood : slate;
      for (const t of front && j > 1 ? [.5] : [.32, .68])
        post(l + t * (r - l), .039, a, b, sash, .016);
      if (!i) strip(l, r, b - .376, b - .333, sash, .013);
    }
    for (let j = 1; j < panes.length; j++) {
      post(j * step, .256, a - .211, b + .116, chalk, .168, -.014);
      post(j * step, .046, a - .196, b + .104, ivory, .189, .14);
    }
  }
  const x = front ? .187 : width - .187;
  post(x, .364, 4.491, 10.355, chalk, .017);
  for (const [a, b] of [[4.491, 5.94], [6.86, 10.346]]) {
    post(x, .347, a, b, chalk, .212, -.009);
    post(x, .143, a + .011, b - .009, ivory, .288, .177);
  }
  for (let y = 6.073; y < 7.047; y += .134) band(y, y + .013, line, .012);
  for (let y = 9.025; y < 9.871; y += .134) band(y, y + .013, line, .012);
  band(10.103, 10.285, silver, .121, -.016);
  band(10.285, 10.385, zinc, .207, -.017);
  return parts;
}

// Bongcheon-ro 487. The low cladding faces the side lane. A pair of
// short vents and two larger sliders are divided by the exposed downpipe.
function lowLane() {
  const { parts, post, strip, band, panes, rows, step } = face(13.537, 6.823, 2, 4, 'punched', 3.579);
  const [a, b] = rows[0], joint = rgb('807870'), tile = rgb('b6ada2');
  for (const [j, [l, r]] of panes.entries()) {
    const edge = j < 2 ? .055 : .095;
    for (const x of [l - edge / 2, r + edge / 2]) post(x, edge, a, b, porcelain, .115, -.011);
    post((l + r) / 2, .057, a, b, silver, .016);
    strip(l - edge, r + edge, b, b + edge, ivory, .124, -.011);
    strip(l - edge, r + edge, a - edge, a, zinc, .198, -.014);
    if (j < 2) strip(l, r, b - .399, b - .34, ivory, .013);
  }
  for (let i = 1; i < 8; i++) {
    const x = i * step / 2;
    post(x, .023, b + .144, 6.407, joint, .011);
    if (i % 2 === 0) post(x, .023, 4.015, b + .144, joint, .011);
  }
  const pipe = step * 2 - .107;
  post(pipe, .126, 4.016, 6.425, zinc, .241, .053);
  for (const y of [4.35, 5.965]) post(pipe, .169, y, y + .051, slate, .27, .035);
  band(b + .117, b + .144, joint, .014);
  band(6.233, 6.436, tile, .126, -.014);
  band(6.436, 6.611, silver, .302, -.017);
  band(6.611, 6.732, slate, .165, -.013);
  return parts;
}

export const northFronts = {
  350: { 1: darkGlass() },
  351: { 3: blueClinic() },
  352: { 4: sandstone(false), 6: sandstone(true) },
  353: { 0: sideHoods(5.942, false), 1: stairTower(), 7: sideHoods(8.386, true) },
  354: { 0: foldedStone(7.977, 2, 4.302), 1: foldedStone(3.883, 1, 0), 2: foldedStone(8.864, 3, 0) },
  356: { 8: plaza() },
  357: { 3: hotel() },
  358: { 2: civicHall() },
  360: { 5: whiteCorner(true), 6: whiteCorner(false) },
  361: { 2: lowLane() },
};
