// Room that the exhibits of places.js take up. In the water a fishing boat of public/hanriver/port-boats.js, whose berth is an estimate, makes way for a ship; on land
// public/props/block-yards.js leaves out the car park that it would guess there.
// Rows are [middle x, middle z, heading in degrees, half length, half breadth] in the world, with room for a boat; tests/exhibits.mjs compares them with places.js.
const TAKEN = [
  [-23016, 174950, 117, 58, 13],
  [-13493, 74958, 319, 58, 13],
  [-13479, 74946, 319, 68, 12],
  [79225, 291091, 90, 25, 10],
  [79219, 291107, 0, 12, 3], // Namhae gangway
  [127644, 302037, 204, 25, 10],
  [127627, 302075, 204, 26, 11],
  [127611, 302113, 204, 22, 10],
  [127594, 302151, 204, 25, 10],
];
export const berthed = (x, z) => TAKEN.some(([cx, cz, h, l, w]) => {
  const a = h * Math.PI / 180, dx = x - cx, dz = z - cz;
  return Math.abs(dx * Math.sin(a) - dz * Math.cos(a)) < l && Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < w;
});
const quad = (cx, cz, heading, l, w) => { const a = heading * Math.PI / 180, [u, v] = [Math.sin(a), -Math.cos(a)]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => [cx + u * l * p - v * w * q, cz + v * l * p + u * w * q]); };
/** Rings of the yards on land as [x, z, x, z, ...]: rows like those above */
export const YARDS = [
  [66870, 313660, 95, 20, 9],
  [-23059, 174996, 120, 22, 12],
  [95676, 276854, 108, 66, 58],
  [-2407, 27990, 88, 17, 16],
  [-21044, -35791, 330, 17, 11],
  [136422, 76871, 95, 17, 11],
  [-42883, 452081, 90, 17, 11],
].map(row => quad(...row));
