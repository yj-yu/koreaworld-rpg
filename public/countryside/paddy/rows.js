// Where the plants near the player stand: pure rules. They grow in the rows of their paddy, 30 cm apart, as single hills close by. Further out a row is a strip
// of blades, and the rows are thinned as far as the plants in front hide the gap: from 14 m on one sees only the tops.
// Tall crops that have closed over their rows stand askew by turns, so that the field is dense from every side.
// Every plant has its fixed place, so nothing moves when the player does.
import { hash } from '../../nature/kit.js';
import { CELL } from '../../nature/farmland-plan.js';
import { EDGE, LONG, WIDE, U0, V0, decode, paddyAt } from './blocks.js';

export const MOST = 1500; // instances of PARTS quads
export const REACH = 60;
/** Out to `to` metres: rows `apart` metres from each other in pieces `long` metres long. single: three hills instead of a strip */
export const RINGS = [
  { to: 4.6, apart: .3, long: .5, single: true },
  { to: 14, apart: .6, long: 2 },
  { to: 30, apart: 2, long: 5 },
  { to: REACH, apart: 5, long: 10 },
];
const ASKEW = .65; // radians
const TALL = .7; // metres from which on
const BANK = .7; // metres beside a dike without plants
const CLEAR = BANK - .3; // clearance for the tips of a strip
const LIMIT = CELL / 2 - EDGE - CLEAR;

// Across the rows, a tip beyond the next dike can pass a point clearance
// check in the neighbouring paddy. Check the whole projected span instead.
const toDike = v => {
  const offset = v - V0 - Math.floor((v - V0) / WIDE) * WIDE;
  return Math.min(offset, WIDE - offset);
};

// The block is axis-aligned in world space. Both tips must miss its track.
const inBlock = (x, z, dx, dz) => Math.abs(x) + Math.abs(dx) < LIMIT && Math.abs(z) + Math.abs(dz) < LIMIT;

/** How far plants of a height are drawn: low ones are lost against the ground a little way off */
export const reachOf = height => (height < .06 ? 0 : height < .2 ? 13 : height < .45 ? 28 : REACH);

/**
 * The plants round x, z: yields [{ x, z, yaw, l, single, reach, stand, seed }] in small steps.
 * code(i, j): number of a block; stands: of standsOf(); open(x, z): whether a plant may stand there; near: share of the usual distances
 */
export function* plantsNear(x, z, { code, stands, open, near = 1 }) {
  const out = [];
  for (let i = Math.floor((x - REACH) / CELL); i <= Math.floor((x + REACH) / CELL); i++) {
    for (let j = Math.floor((z - REACH) / CELL); j <= Math.floor((z + REACH) / CELL); j++) {
      const { crop, draw, angle } = decode(code(i, j));
      if (!crop || stands[crop - 1].every(s => !reachOf(s.height))) continue;
      const turn = [Math.cos(angle), Math.sin(angle)];
      const [c, s] = turn;
      const cx = (i + .5) * CELL;
      const cz = (j + .5) * CELL;
      const pu = c * (x - cx) - s * (z - cz);
      const pv = s * (x - cx) + c * (z - cz);
      let from = 0;
      for (const { to, apart, long, single } of RINGS) {
        const r = to * near;
        for (let k = Math.ceil((pv - r - V0) / apart - .5); V0 + (k + .5) * apart < pv + r; k++) {
          const v = V0 + (k + .5) * apart;
          const clearance = toDike(v) - CLEAR;
          const half = Math.sqrt(Math.max(0, r * r - (v - pv) ** 2));
          for (let n = Math.ceil((pu - half - U0) / long - .5); U0 + (n + .5) * long < pu + half; n++) {
            const u = U0 + (n + .5) * long;
            const d = Math.hypot(u - pu, v - pv);
            if (d < from || d >= r) continue;
            const px = cx + c * u + s * v;
            const pz = cz - s * u + c * v;
            const here = paddyAt(i, j, draw, turn, px, pz);
            const stand = stands[crop - 1][here.look];
            const reach = reachOf(stand.height) * near;
            if (d >= reach || here.edge < BANK) continue;
            // the last strip before a dike is shorter
            const first = U0 + Math.floor((u - U0) / LONG) * LONG;
            const a = Math.max(u - long / 2, first + BANK);
            const b = Math.min(u + long / 2, first + LONG - BANK);
            const l = b - a;
            const mid = (a + b) / 2;
            const mx = cx + c * mid + s * v;
            const mz = cz - s * mid + c * v;
            let skew = 0;
            let dx = c * l / 2;
            let dz = -s * l / 2;
            if (!single) {
              // The clipped interval [a,b] already fits along the rows.
              if (stand.height > TALL && l / 2 * Math.sin(ASKEW) < clearance) {
                const tilt = (k + n) % 2 ? ASKEW : -ASKEW;
                const tx = Math.cos(angle + tilt) * l / 2;
                const tz = -Math.sin(angle + tilt) * l / 2;
                if (inBlock(mx - cx, mz - cz, tx, tz)) {
                  skew = tilt;
                  dx = tx;
                  dz = tz;
                }
              }
              if (!skew && !inBlock(mx - cx, mz - cz, dx, dz)) continue;
            }
            if (!open(px, pz) || long > 2 && (!open(mx - dx, mz - dz) || !open(mx + dx, mz + dz))) continue;
            out.push({ x: mx, z: mz, yaw: angle + skew, l, single: !!single, reach, stand, seed: hash(k, n, 71) });
          }
          yield;
        }
        from = r;
      }
    }
  }
  return out;
}
