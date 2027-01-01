// Whether a place lies in a town, for farms that belong among fields and not before a row of shops or beside an apartment block.
//   Read from the buildings and shop signs of the game round it. The limits are ESTIMATED.
import { cellOf } from '../korea-cells.mjs';
import { areaOf } from './works-ground.mjs';

const REACH = 110;  // metres looked round
const TALL = 11;    // metres: four floors
const SHOPS = 3;    // signs of shops that make a street of them
const HOUSES = 14;  // buildings that are neither a store nor a greenhouse; a hamlet has fewer so close together
const BUILT = .14;  // share of the ground under such buildings
const STORE = 6;    // kind of an industrial building, store or barn

const known = new Map();

function look(x, z) {
  let [shops, houses, area] = [0, 0, 0];
  for (let tx = Math.floor((x - REACH) / 500); tx <= Math.floor((x + REACH) / 500); tx++) {
    for (let tz = Math.floor((z - REACH) / 500); tz <= Math.floor((z + REACH) / 500); tz++) {
      const cell = cellOf(tx, tz);
      for (const [a, b] of cell.s) if (Math.hypot(a - x, b - z) < REACH && ++shops >= SHOPS) return true;
      for (let k = 0; k < cell.b.length; k++) {
        const P = cell.b[k];
        if (Math.hypot(P[0] - x, P[1] - z) > REACH) continue;
        const [kind, height] = cell.bm[k] || [0, 0];
        if (height >= TALL) return true;
        if (kind === STORE) continue;
        houses++;
        area += Math.abs(areaOf(P));
      }
    }
  }
  return houses > HOUSES || area > BUILT * Math.PI * REACH ** 2;
}

export function inTown(x, z) {
  const key = `${Math.round(x)},${Math.round(z)}`;
  if (!known.has(key)) known.set(key, look(x, z));
  return known.get(key);
}
