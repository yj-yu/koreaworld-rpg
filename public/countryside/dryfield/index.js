// The year of the dry fields outside Seoul, the companion of ../paddy: garlic and onions green through the winter in the south, potatoes and maize in spring, peppers,
// sesame and soybeans in summer, cabbages on the highlands from July to September and in Haenam until the winter, white buckwheat in Bongpyeong in September, tea
// hedges in Hadong and Boseong all year, and red or brown ridges between the harvests.
//   crops.js    dates and looks of the crops, with sources    regions.js  what grows where           calendar.js  the crop of a field on a day
//   look.js     plants and ground of a day                    blocks.js   which field a place is in   palette.js   numbers for the ground shader
//   rows.js     where plants stand near the player
// It owns no mesh, no draw and no clock: ../paddy/index.js asks it for the blocks that hold no paddies, and its plants are instances of the one mesh of the paddies.
// Orchards, ginseng, greenhouses and all farms with buildings keep the ground they have, and so does Jeju.
import { CELL } from '../../nature/farmland-plan.js';
import { latitude } from '../field/calendar.js';
import { KEPT } from '../paddy/blocks.js';
import { dryGroundIn, encodeDry, mainSlot } from './blocks.js';
import { dryGround, dryStand } from './look.js';
import { LENGTH, SETS, chooseSets, writeLook } from './palette.js';
import { MIXES, mixAt, slotsOf } from './regions.js';

/** Share of the blocks beyond the map that are neither paddies nor known, drawn as dry fields. ESTIMATED. The shader reads it beside the number of the set */
const DRY_LAND = .5;

export function createDryfields(env) {
  // A county correction can replace a greenhouse with a film field at
  // exactly the same coordinates. Null results also belong to one layout.
  let known = new WeakMap();
  let held = Array(SETS).fill(null);
  let stands = [];
  let when = '';

  function blockAt(farms, i, j) {
    const block = farms?.blocks.get(i + ',' + j);
    if (!block) return null;
    const cached = known.get(block);
    if (cached !== undefined) return cached;
    const x = (i + .5) * CELL;
    const z = (j + .5) * CELL;
    const county = env.county(x, z);
    if (!county) return null;
    const mix = dryGroundIn(env, block.farm, i, j) && mixAt(county.name, latitude(z), x, z, env.H(x, z), env.xz);
    const found = mix ? { mix, main: mainSlot(i, j), angle: block.angle ?? farms.direction(x, z, i, j) } : null;
    known.set(block, found);
    return found;
  }

  return {
    get stands() { return stands; },
    get mixes() { return held; },
    /** Before the numbers of the blocks are asked for. list: [i, j] of the blocks on the map without paddies */
    look(farms, x, z, list) {
      const near = new Map();
      for (const [i, j] of list) {
        const block = blockAt(farms, i, j);
        if (!block) continue;
        const d = Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - z);
        near.set(block.mix, Math.min(d, near.get(block.mix) ?? Infinity));
      }
      held = chooseSets(held, near);
    },
    code(farms, i, j) {
      const block = blockAt(farms, i, j);
      const set = block ? held.indexOf(block.mix) : -1;
      return set < 0 ? KEPT : encodeDry(set, block.main, block.angle);
    },
    /** Writes the looks of the day behind the numbers of the paddies. Answers whether anything changed */
    write(pad, z) {
      const lat = +latitude(z).toFixed(1);
      const now = [env.day, lat, ...held].join('@');
      if (now === when) return false;
      when = now;
      stands = held.map(mix => mix && slotsOf(mix).map(({ programme, t }) => dryStand(programme, lat, t, env.day, MIXES[mix].soil)));
      stands.forEach((slots, set) => slots?.forEach((s, slot) => writeLook(pad, set, slot, dryGround(s))));
      return true;
    },
    /** For uPad[1].w: share of the unknown blocks, plus the number of the set they take. 0: they stay as they are */
    beyond: () => { const set = held.findIndex(Boolean); return set < 0 ? 0 : set + DRY_LAND; },
    forget() { when = ''; },
    dispose() { known = new WeakMap(); },
  };
}
export { LENGTH };
