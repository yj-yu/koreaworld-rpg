// Across from the western end of Sharosu-gil. The original glass, lettering
// and light in the rooms come through the reveals. See station.json for sources.
import { wall, rgb } from './upper-fronts.mjs';

const lintel = rgb('aa9c80'), ash = rgb('756e62'), buff = rgb('e2d5b6');
const slate = rgb('696c70'), dark = rgb('333639'), silver = rgb('b5b3ac');

// 관악로 153. Two pairs of lower windows share a much deeper stone architrave.
// Above the signboard the warm brick returns between individual openings.
function gwanak(width, side) {
  const { parts, piece, band } = wall(width);
  const bay = width / 4;
  for (let i = 0; i < 4; i += 2) {
    const x = (i + 1) * bay, span = bay * 1.76;
    piece(x, span, 4.15, 4.33, slate, .118, -.015);
    piece(x, span, 5.90, 6.055, slate, .148, -.015);
    piece(x, span - .04, 5.85, 5.90, dark, .043);
    for (const sign of [-1, 1]) {
      piece(x + sign * (span / 2 - .12), .24, 4.33, 5.9, slate, .118, -.012);
      piece(x + sign * (span / 2 - .262), .044, 4.33, 5.9, dark, .041);
    }
    // One blade sign on the north return is anchored close to this jamb.
    const gap = side && i === 0;
    piece(x + (gap ? .13 : 0), gap ? .79 : bay * .41, 4.33, 5.85, dark, .032);
    for (const sign of [-1, 1]) piece(x + sign * bay * .5, .052, 4.33, 5.85, dark, .039);
  }
  for (let i = 0; i < 4; i++) {
    const x = (i + .5) * bay;
    for (const [sill, head] of [[7.22, 9.11], [10.46, 12.36]]) {
      piece(x, bay * .652, sill - .10, sill, ash, .105, -.012);
      piece(x, bay * .694, head, head + .128, lintel, .052, -.008);
      for (const sign of [-1, 1]) piece(x + sign * bay * .304, bay * .026, sill, head, ash, .032);
      piece(x, bay * .58, head - .085, head, dark, .026);
      if (i === 1 || i === 3) piece(x, .045, sill, head - .085, silver, .033);
    }
    // Vertical header courses in the brick below the upper sill.
    for (let j = -3; j <= 3; j++) piece(x + j * .24, .038, 9.94, 10.342, lintel, .015);
  }
  for (let i = 0; i <= 4; i += 2) {
    const x = i === 0 ? .134 : i === 4 ? width - .134 : width / 2;
    piece(x, .205, 6.96, 12.87, buff, .045, -.008);
    piece(x + .074, .024, 6.98, 12.86, lintel, .052);
  }
  band(12.88, 12.988, lintel, .074, -.008);
  band(13.57, 13.666, ash, .023);
  band(13.66, 13.797, buff, .121, -.015);
  return parts;
}

const pearl = rgb('d2d2cd'), steel = rgb('767c80'), seam = rgb('9ba0a3');

// 쑥고개로 139. The cut corner carries its own three-bay elevation. Narrow
// stainless sills, brick headers and the projecting dark hood wrap the bend.
function ssukgogae(width, count) {
  const { parts, piece, band, ends } = wall(width);
  const bay = width / count;
  if (count === 3) {
    band(4.565, 4.668, dark, .335, -.014);
    band(4.668, 4.751, slate, .22, -.012);
    band(4.751, 4.788, steel, .108, -.008);
  }
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * bay;
    piece(x, bay * .681, 5.91, 6.068, steel, .084, -.012);
    for (const sign of [-1, 1]) piece(x + sign * bay * .307, bay * .032, 4.795, 5.91, dark, .034);
    for (const [sill, head] of [[7.285, 9.19], [10.56, 12.46]]) {
      piece(x, bay * .686, sill - .108, sill, steel, .121, -.012);
      piece(x, bay * .741, head, head + .215, pearl, .061, -.01);
      piece(x, bay * .628, head - .064, head, dark, .016);
      piece(x + bay * .112, .044, sill, head - .064, silver, .035);
      for (const sign of [-1, 1]) piece(x + sign * bay * .304, .075, sill, head - .064, steel, .032);
      for (let j = -2; j <= 2; j++) piece(x + j * .127, .012, head + .01, head + .205, seam, .071);
    }
  }
  ends(.147, 7.02, 13.04, pearl, .063);
  band(13.04, 13.178, steel, .112, -.014);
  band(13.18, 13.29, pearl, .072, -.012);
  band(13.824, 13.922, slate, .095, -.015);
  return parts;
}

export const cornerFronts = {
  406: { 0: gwanak(13.396, false), 3: gwanak(15.219, true) },
  407: { 0: ssukgogae(8.836, 2), 1: ssukgogae(9.571, 3), 2: ssukgogae(11.236, 3) },
};
