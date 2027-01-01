import { pointIndex } from '../compact.js';

// The places at the water side of public/data/country/harbours.json: how they are written down and which are near.
// A place is three whole numbers: metres east and south of the place before it, then in one number its
// direction to the sea (256 steps, as sculpt() turns +z), its flags and its county.
const STEPS = 256;
const TURN = Math.PI * 2;
const AREA = 1000; // metres: side of the squares the places are kept in

export const PORT = 1; // moored fishing boats beside it
export const OPEN = 2; // nothing but water ahead: it takes the waves
export const MOLE = 4; // water behind it as well: a breakwater or a spit
const FLAGS = 8;

/** spots: [{ x, z, yaw, flags, county }] -> { counties, at } */
export function encodeSpots(spots) {
  const at = [];
  const counties = [...new Set(spots.map(s => s.county))].sort();
  let px = 0;
  let pz = 0;
  for (const { x, z, yaw, flags, county } of spots) {
    const qx = Math.round(x);
    const qz = Math.round(z);
    const turn = Math.round((yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
    at.push(qx - px, qz - pz, (counties.indexOf(county) * FLAGS + flags) * STEPS + turn);
    px = qx;
    pz = qz;
  }
  return { counties, at };
}

/** near() returns spots in square and source order, decoded only in range. */
export function createSpots({ counties, at }, limit = Infinity) {
  const count = at.length / 3;
  const points = new Int32Array(at.length);
  let x = 0, z = 0;
  for (let i = 0; i < at.length; i += 3) {
    points[i] = x += at[i];
    points[i + 1] = z += at[i + 1];
    points[i + 2] = at[i + 2];
  }
  const index = pointIndex(count, AREA, i => points[i * 3], i => points[i * 3 + 1], i => {
    const code = points[i * 3 + 2], flags = Math.floor(code / STEPS) % FLAGS;
    return {
      x: points[i * 3], z: points[i * 3 + 1], yaw: code % STEPS / STEPS * TURN,
      port: !!(flags & PORT), open: !!(flags & OPEN), mole: !!(flags & MOLE),
      county: counties[Math.floor(code / STEPS / FLAGS)]
    };
  }, limit);
  return {
    count, clear: index.clear, retained: index.retained,
    near(px, pz, r) {
      const out = [];
      for (let i = Math.floor((px - r) / AREA); i <= Math.floor((px + r) / AREA); i++) {
        for (let j = Math.floor((pz - r) / AREA); j <= Math.floor((pz + r) / AREA); j++) {
          for (let n = index.first(i, j); n >= 0; n = index.next(n)) {
            const dx = points[n * 3] - px, dz = points[n * 3 + 1] - pz;
            if (Math.abs(dx) < r && Math.abs(dz) < r && Math.hypot(dx, dz) < r) out.push(index.get(n));
          }
        }
      }
      return out;
    },
  };
}
