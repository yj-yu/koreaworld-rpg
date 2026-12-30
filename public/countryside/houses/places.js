// The list public/data/country/houses.json: which yard lies where. One row for a kind of yard in a county: ['sido|county', kind, x, z, numbers], with three whole
// numbers for every yard: metres east and south of x, z, and the way it looks in 256 steps, as sculpt() turns +z. A yard is a rectangle; its back lies along the
// wall of the greenhouse or shed of the map beside which it was laid out.
import { packTurn, unpackTurn } from '../compact.js';

/** Width along the wall and depth in metres. The order is that of the numbers in the file */
export const KINDS = [
  { id: 'glass', w: 30, d: 26 },   // three bays under glass with all that heats and feeds them
  { id: 'bay2', w: 22, d: 22 },    // two bays
  { id: 'berry', w: 18, d: 20 },   // strawberries on raised beds, picked by visitors
  { id: 'shroom', w: 18, d: 15 },  // two mushroom houses
  { id: 'logs', w: 14, d: 12 },    // shiitake on oak logs under a shade net
  { id: 'quilt', w: 14, d: 13 },   // tunnel with a night cover, spare film and hoops
  { id: 'flower', w: 15, d: 11 },  // pots, boxes and trolleys of a flower farm
  { id: 'cattle', w: 28, d: 16 },  // what stands round a cattle barn
  { id: 'calf', w: 20, d: 13 },    // the same of a small farm
];
export const kindOf = id => KINDS.findIndex(k => k.id === id);

/** places: [{ x, z, yaw, kind, area }] with whole metres */
export function encodeHouses(places) {
  const rows = new Map();
  for (const p of places) {
    const key = p.area + '/' + p.kind;
    if (!rows.has(key)) rows.set(key, [p.area, kindOf(p.kind), p.x, p.z, []]);
    const row = rows.get(key);
    row[4].push(p.x - row[2], p.z - row[3], packTurn(p.yaw));
  }
  return [...rows.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
}

export function decodeHouses(rows) {
  const out = [];
  for (const [area, kind, x, z, numbers] of rows) {
    const [sido, county] = area.split('|');
    const { id, w, d } = KINDS[kind];
    for (let i = 0; i < numbers.length; i += 3) {
      const p = { kind: id, x: x + numbers[i], z: z + numbers[i + 1], yaw: unpackTurn(numbers[i + 2]), w, d, r: Math.hypot(w, d) / 2, sido, county };
      p.seed = Math.abs(Math.imul(p.x, 31) + p.z) % 100003;
      out.push(p);
    }
  }
  return out;
}
