// Existing [x,z] by directed wall endpoints in centimetres. Estimated
// entrances for OSM pins (© OpenStreetMap contributors, ODbL).
// Regenerate the next line with node scripts/add-street-shops.mjs --write.
export const entryPins = {"115640,6160,115660,6350":[1155.4,60.3]};

export const entryKey = (...wall) => wall.map(n => Math.round(n * 100)).join(',');

export function shopEntry(length, ax, az, bx, bz) {
  if (length >= 1.85 && length < 2.6) return entryPins[entryKey(ax, az, bx, bz)];
}

// The shop fronts of Myeongdong 8-gil were fitted around fixed mounts.
export const fixedShopBands = b => b.x1 > 560 && b.x0 < 630 && b.z1 > 325 && b.z0 < 595;

// Estimated upper divisions from a shop lintel to the underside of the coping.
export const shopBand = (head, roof, rows, floor) => head + (roof - head) * (floor - 1) / (rows - 1);
