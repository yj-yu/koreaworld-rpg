// Where the plants of the dry fields stand near the player: pure rules, the companion of ../paddy/rows.js, with which they share the instances.
// Every crop has its own distance between the rows. Close by there are single plants, three to an instance; further out a row is a strip and rows are left out.
import { hash } from '../../nature/kit.js';
import { CELL } from '../../nature/farmland-plan.js';
import { REACH, reachOf } from '../paddy/rows.js';
import { MOUND } from './crops.js';
import { knownPitch } from './palette.js';
import { LONG, U0, V0, WIDE, decodeDry, idOf, isDry, slotOf } from './blocks.js';

const BANK = .8; // metres beside the edge of a field without plants
const PLANTS = 3; // single plants of one instance
/** Out to `to` metres: rows at least `apart` metres from each other in pieces of `long` metres. single: plants one by one */
const RINGS = [
  { to: 5, apart: .28, single: true },
  { to: 14, apart: .55, long: 2 },
  { to: 30, apart: 2, long: 5 },
  { to: REACH, apart: 5, long: 10 },
];
/** A hedge or a mat of vines is one body: longer pieces and nothing left out near by */
const BODIES = [
  { to: 16, apart: .55, long: 3.2 },
  { to: 32, apart: 1.5, long: 6 },
  { to: REACH, apart: 4.8, long: 12 },
];

/** Rows of one field round the player at pu, pv in the frame of the block */
function* fieldRows(col, row, pu, pv, stand, near) {
  const [u0, u1] = [U0 + col * LONG + BANK, U0 + (col + 1) * LONG - BANK];
  const [v0, v1] = [V0 + row * WIDE + BANK, V0 + (row + 1) * WIDE - BANK];
  const pitch = knownPitch(stand.pitch);
  const reach = reachOf(stand.height) * near;
  let from = 0;
  for (const { to, apart, long, single } of stand.shape === MOUND ? BODIES : RINGS) {
    const r = Math.min(to * near, reach);
    const every = Math.max(1, Math.round(apart / pitch));
    const piece = single ? PLANTS * stand.gap : long;
    for (let k = Math.ceil(Math.max(pv - r, v0) / (pitch * every) - .5); (k + .5) * pitch * every < Math.min(pv + r, v1); k++) {
      const v = (Math.floor((k + .5) * every) + .5) * pitch; // on a ridge of the ground shader
      if (v < v0 || v > v1) continue;
      const half = Math.sqrt(Math.max(0, r * r - (v - pv) ** 2));
      for (let n = Math.floor(Math.max(pu - half, u0) / piece); n * piece < Math.min(pu + half, u1); n++) {
        const a = Math.max(n * piece, u0);
        const b = Math.min((n + 1) * piece, u1);
        const d = Math.hypot((n + .5) * piece - pu, v - pv);
        if (d >= from && d < r && b - a > piece * .3) yield { u: (a + b) / 2, v, l: b - a, single: !!single, reach, seed: hash(k, n, 73) };
      }
    }
    from = to * near;
  }
}

/** The plants round x, z as those of plantsNear() in ../paddy/rows.js. stands: [set][slot] -> dryStand() */
export function* dryNear(x, z, { code, stands, open, near = 1 }) {
  const out = [];
  for (let i = Math.floor((x - REACH) / CELL); i <= Math.floor((x + REACH) / CELL); i++) {
    for (let j = Math.floor((z - REACH) / CELL); j <= Math.floor((z + REACH) / CELL); j++) {
      const number = code(i, j);
      if (!isDry(number)) continue;
      const { set, main, angle } = decodeDry(number);
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const [cx, cz] = [(i + .5) * CELL, (j + .5) * CELL];
      const pu = c * (x - cx) - s * (z - cz);
      const pv = s * (x - cx) + c * (z - cz);
      const place = (u, v) => [cx + c * u + s * v, cz - s * u + c * v];
      const inside = ([a, b]) => Math.max(Math.abs(a - cx), Math.abs(b - cz)) < CELL / 2 - 4.5 - BANK;
      for (let col = Math.floor((pu - REACH - U0) / LONG); col <= Math.floor((pu + REACH - U0) / LONG); col++) {
        for (let row = Math.floor((pv - REACH - V0) / WIDE); row <= Math.floor((pv + REACH - V0) / WIDE); row++) {
          const stand = stands[set]?.[slotOf(i, j, main, idOf(col, row))];
          if (!stand || !reachOf(stand.height)) continue;
          for (const { u, v, l, ...rest } of fieldRows(col, row, pu, pv, stand, near)) {
            const ends = [place(u - l / 2, v), place(u + l / 2, v)];
            const at = place(u, v);
            if (ends.every(inside) && open(...at) && (l <= 2 || ends.every(p => open(...p)))) out.push({ x: at[0], z: at[1], yaw: angle, l, stand, ...rest });
          }
          yield;
        }
      }
    }
  }
  return out;
}
