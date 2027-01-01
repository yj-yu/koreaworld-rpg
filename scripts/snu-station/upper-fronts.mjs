// Upper storeys around Seoul Nat'l Univ. station. Only used to bake worker table 20.
// The existing shop, signs, recessed windows, night lighting and walkable roof own
// the surfaces behind these parts. Widths in metres follow the edges in c_-5_18.
// See data/snu-station/{station,north}.json for references. Depths, colours,
// joints and the continuation round corners outside the photographs are estimates.
const rgb = hex => hex.match(/../g).map(byte => +((parseInt(byte, 16) / 255) ** 2.2).toFixed(3));
const stone = rgb('d1c5ac'), limestone = rgb('d9d1bd'), edge = rgb('e1e0d8'), zinc = rgb('838789');
const iron = rgb('36383d'), black = rgb('242930'), bronze = rgb('51403b');

// Fractions locate the pieces on the original wall. A thin inlay is one
// quad, a projecting profile is solid including the soffit. The gap behind
// a sun screen is real. Negative backs key the ends into the wall.
function wall(width) {
  const parts = [];
  function piece(x, w, bottom, top, colour, front, back = front) {
    parts.push([+(x / width).toFixed(5), +((front + back) / 2).toFixed(4), +bottom.toFixed(3),
      +w.toFixed(3), +(top - bottom).toFixed(3), +(front - back).toFixed(3), colour]);
  }
  const band = (a, b, c, front, back) => piece(width / 2, width, a, b, c, front, back);
  const ends = (w, a, b, c, front) => {
    for (const x of [w / 2, width - w / 2]) piece(x, w, a, b, c, front, -.015);
  };
  return { parts, piece, band, ends };
}

// #359. The clinic has a blue surround within the old dark brown parapet.
// The two long windows turn the corner, unlike the brick block to the east.
function clinic(width, bays) {
  const { parts, piece, band, ends } = wall(width), blue = rgb('315989'), alloy = rgb('b0a591');
  ends(.27, 4.4, 9.54, blue, .19);
  band(4.4, 4.67, blue, .087, -.02);
  band(4.67, 4.74, alloy, .105, -.02);
  band(6.02, 7.03, blue, .039, -.02);
  band(7.03, 7.1, alloy, .076, -.02);
  for (let i = 1; i < bays; i++) {
    // Between bays only. Lettering on the glass is just 2 cm from the wall.
    const x = i * width / bays;
    piece(x, .108, 4.74, 6.02, alloy, .115, -.02);
    piece(x, .108, 7.1, 9.1, alloy, .115, -.02);
  }
  band(9.1, 9.69, blue, .133, -.018);
  band(9.69, 9.79, edge, .285, -.014);
  band(9.79, 10.46, bronze, .046);
  band(10.46, 10.56, iron, .14, -.075);
  return parts;
}

// #357. Rust masonry between two uninterrupted ribbons. Keep the setback
// of the thin frame visible below the lintel in a view along the pavement.
function arcade(width, bays) {
  const { parts, piece, band, ends } = wall(width);
  const terracotta = rgb('aa613c'), oxide = rgb('814128'), metal = rgb('394447');
  ends(.23, 4.41, 10.36, terracotta, .128);
  band(4.41, 4.56, oxide, .18, -.012);
  for (const [a, b] of [[4.69, 5.98], [7.11, 8.95]]) {
    band(a - .11, a, metal, .118, -.01);
    band(b, b + .09, iron, .147, -.01);
    for (let i = 1; i < bays; i++) piece(i * width / bays, .075, a, b, metal, .103, -.01);
  }
  band(6.07, 6.16, oxide, .055, -.01);
  band(6.86, 7, terracotta, .082, -.014);
  band(10.36, 10.49, oxide, .208, -.035);
  band(10.49, 10.57, zinc, .232, -.035);
  return parts;
}

// #346. An almost blind flank west of the deep vertical panels on the
// south, and a row of stone uprights carrying the frame above the roof.
function colonnade(width, bays, side) {
  const { parts, piece, band, ends } = wall(width);
  const mullion = rgb('443d39'), buff = rgb('bba487');
  ends(.45, 4.37, 17.2, stone, .22);
  for (let i = 0; i < bays; i++) {
    const step = width / bays, x = (i + .5) * step;
    if (side && i !== 1) {
      piece(x, step - .035, 4.41, 16.36, buff, .109, -.01);
      for (const h of [6.52, 9.78, 13.04]) piece(x, step - .035, h - .041, h, bronze, .119);
    } else {
      for (const h of [6.52, 9.78, 13.04]) piece(x, step - .08, h - .31, h + .66, mullion, .046);
      if (!side) for (const s of [-1, 1]) piece(x + s * step * .367, .245, 4.44, 13.72, mullion, .064, -.015);
    }
  }
  band(13.73, 13.96, limestone, .169, -.015);
  for (let i = 0; i <= bays; i++) {
    const x = Math.max(.21, Math.min(width - .21, i * width / bays));
    if (i && i < bays) piece(x, .28, 4.38, 17.14, i % 2 ? buff : stone, .171, -.01);
    piece(x, .39, 17.14, 18.92, stone, .133, -.144);
  }
  band(16.58, 16.76, limestone, .29, -.015);
  band(18.92, 19.12, limestone, .149, -.153);
  return parts;
}

// #351. Paired stair and shop bays on Bongcheon-ro. Stone returns, a
// shadow under the projecting course and a light coping on the top edge.
function creamCorner(width, bays) {
  const { parts, piece, band, ends } = wall(width);
  ends(.34, 4.37, 15.79, limestone, .15);
  for (let i = 1; i < bays; i++) piece(i * width / bays, .265, 4.39, 15.09, stone, .09, -.015);
  for (const height of [7.55, 11.325, 15.1]) {
    band(height - .49, height - .405, bronze, .028);
    band(height - .405, height - .25, limestone, .079, -.02);
  }
  band(15.79, 15.98, limestone, .286, -.03);
  band(15.98, 16.04, zinc, .294, -.04);
  return parts;
}

// #414. The upper brickwork steps out above a charcoal and a rose floor.
// Wrap both paint colours and the shallow flashings over the bevel.
function salon(width, bays) {
  const { parts, piece, band, ends } = wall(width);
  const charcoal = rgb('363b44'), rose = rgb('a1576d'), silver = rgb('adaeab');
  for (const [lo, hi, c] of [[6.71, 10.02, rose], [10.02, 13.37, charcoal]]) {
    band(lo, lo + .68, c, .031);
    band(hi - .62, hi, c, .032);
    const dx = width / bays;
    for (let i = 0; i <= bays; i++) {
      const w = dx * (i && i < bays ? .415 : .21);
      piece(Math.max(w / 2, Math.min(width - w / 2, i * dx)), w, lo + .68, hi - .62, c, .054);
    }
    band(hi - .09, hi, black, .125, -.015);
  }
  ends(.18, 13.37, 20.73, silver, .103);
  band(16.57, 16.72, silver, .135, -.025);
  band(20.73, 20.9, zinc, .262, -.021);
  return parts;
}

// #410. Q Tower. Each bay has glass on one side and a white screen on
// the other. The screen switches sides every floor. The south front has
// a dark, recessed strip at its centre. Continue the rhythm on the back.
function qTower(width, pairs, split = false) {
  const { parts, piece, band, ends } = wall(width);
  const screen = rgb('e3e5df'), seam = rgb('6b6d69'), alum = rgb('b7b8b4');
  // The outer veil has its own pitch. Keep the original 2.2 m glazing
  // grid behind it so it cannot alter the roof progress window count.
  const pitch = (69.671 - .9) / 22, step = width / pairs, glass = Math.round(width / 2.2);
  const start = 3 * pitch, mid = Math.floor(pairs / 2);
  band(start - .42, start - .31, iron, .215, -.025);
  band(start - .31, start, alum, .29, -.025);
  for (let r = 3; r < 22; r++) {
    const y = r * pitch;
    // The projecting sill fixes both adjacent screens to the slab.
    band(y - (r === 3 ? 0 : .31), y + .49, seam, .116, -.012);
    for (let i = 0; i < pairs; i++) {
      if (split && i === mid) continue;
      const right = (r + (split && i < mid ? 1 : 0)) % 2;
      const x = (i + (right ? .734 : .266)) * step;
      piece(x, step * .528, y + .035, y + pitch - .035, screen, .365, .08);
    }
  }
  band(68.461, 68.78, seam, .116, -.012);
  for (let i = 1; i < glass; i++) piece(i * width / glass, .27, start, pitch * 22, zinc, .055);
  if (split) for (const x of [mid, mid + 1]) {
    piece(x * step, .31, start, 69.62, iron, .178, -.015);
  }
  ends(.18, start, 69.62, edge, .06);
  band(68.78, 69.61, screen, .125, -.025);
  band(69.61, 69.79, alum, .28, -.081);
  return parts;
}

// #753. Single lights at the ends and pairs between pale ceramic piers.
// In the view from exit 5 the bays keep the same vertical axes up the
// tower. Keep the shop level below, even on the shorter folded edges.
function foldedTower(width, bays) {
  const { parts, piece, band } = wall(width);
  const porcelain = rgb('d1d0cb'), joint = rgb('b8b9b6'), umber = rgb('64433e');
  const pitch = 74.975 / 26, step = width / bays, base = pitch * 3;
  for (const [lo, hi] of [[4.42, 4.54], [5.37, 6.24], [base - .31, base]]) {
    band(lo, hi, umber, .064, -.013);
  }
  for (let i = 0; i <= bays; i++) {
    const x = i * step;
    if (i && i < bays) piece(x, .21, 4.42, base, umber, .107, -.01);
    const end = i === 0 || i === bays;
    const paired = !end && (i % 2 === 0);
    const span = step * (end ? .335 : paired ? .142 : .437);
    const pos = end ? (i === 0 ? span / 2 : width - span / 2) : x;
    piece(pos, span, base, 75.69, paired ? joint : porcelain, paired ? .106 : .203, -.023);
    if (!end && !paired) piece(pos, .055, base, 75.69, joint, .217);
  }
  band(base, base + .135, zinc, .247, -.014);
  band(75.69, 75.913, porcelain, .272, -.03);
  return parts;
}

// #411. The building behind Q Tower has small double casements, silver
// panels between the upper pairs and a cornice below the recessed plant.
function pairedCasements(width, bays) {
  const { parts, piece, band, ends } = wall(width);
  const buff = rgb('ac997e'), metal = rgb('787774'), chalk = rgb('e0e1d5'), lintel = rgb('64594c');
  const pitch = 52.5 / 16, step = width / bays;
  ends(.29, 4.51, 53.28, buff, .133);
  for (let i = 0; i < bays; i++) {
    const x = (i + .5) * step;
    for (const f of [7, 10, 13, 14]) {
      piece(x, step * .583, pitch * (f - .2), pitch * (f + .23), metal, .049);
      piece(x, step * .6, pitch * (f + .23) - .087, pitch * (f + .23), chalk, .131, -.02);
    }
    piece(x, step * .622, pitch * 15.8, pitch * 15.92, lintel, .068, -.013);
  }
  for (const f of [5, 12, 16]) {
    const y = f * pitch;
    band(y - .146, y, lintel, .158, -.013);
    band(y, y + .238, buff, .313, -.013);
  }
  band(53.28, 53.495, lintel, .32, -.02);
  return parts;
}

export const crossingFronts = {
  228: { 1: clinic(3.36, 1), 2: clinic(16.959, 6) },
  229: { 0: arcade(11.567, 3), 1: arcade(18.583, 5), 2: arcade(9.878, 3) },
  230: { 1: colonnade(18.918, 6, false), 2: colonnade(12.042, 4, true) },
  231: { 0: creamCorner(8.996, 3), 2: creamCorner(9.799, 3), 7: creamCorner(8.006, 2) },
  232: { 0: salon(3.257, 1), 1: salon(5.894, 2), 4: salon(8.537, 3), 5: salon(3.89, 1) },
  233: {
    0: qTower(19.592, 6), 1: qTower(31.762, 11, true), 2: qTower(18.498, 6),
    3: qTower(17.393, 5), 5: qTower(14.169, 4),
  },
  234: {
    0: foldedTower(12.487, 4), 1: foldedTower(18.2, 6), 3: foldedTower(12.762, 4),
    5: foldedTower(8.184, 3), 6: foldedTower(7.908, 3),
    7: foldedTower(23.14, 8), 9: foldedTower(15.953, 5),
  },
  235: {
    3: pairedCasements(5.941, 2), 7: pairedCasements(6.13, 2), 11: pairedCasements(5.721, 2),
    12: pairedCasements(41.183, 14),
  },
};

export { wall, rgb };
