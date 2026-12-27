// The list of hot springs, public/data/country/springs.json: a row for each is
//   [name of the stop, x, z, bath house, [inns], sign tower, foot bath, well]
// with everything after the middle x, z in decimetres from it (compact.js). Buildings are [outline, front side, height], open places [x, z, direction] or 0.
import { packHouse, packSpot, unpackHouse, unpackSpot } from '../compact.js';

export const PIECES = ['tower', 'foot', 'well'];
/** Radius of the free ground of a piece */
export const ROOM = { tower: 2.4, foot: 5.2, well: 2.6 };

export function encodeSpring({ name, bath, inns, open }) {
  const m = { x: Math.round(bath.x), z: Math.round(bath.z) };
  return [name, m.x, m.z, packHouse(bath, m), inns.map(b => packHouse(b, m)), ...PIECES.map(k => (open[k] ? packSpot(open[k], m) : 0))];
}

/** The sites of a spring: { role, x, z, r, yaw or house, name, seed } */
export function decodeSpring([name, x, z, bath, inns, ...open]) {
  const m = { x, z };
  const house = (b, role) => {
    const h = unpackHouse(b, m);
    return { role, house: h, x: h.x, z: h.z, r: h.r + 2 };
  };
  const sites = [house(bath, 'bath'), ...inns.map(b => house(b, 'inn'))];
  open.forEach((p, i) => { if (p) sites.push({ role: PIECES[i], ...unpackSpot(p, m), r: ROOM[PIECES[i]] }); });
  return sites.map((s, i) => ({ ...s, name, seed: Math.abs(x * 31 + z * 7 + i * 101) }));
}
