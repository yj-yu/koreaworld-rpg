// People in the fields: helpers who hand the mats of seedlings to the transplanter and set the corners it cannot reach by hand, the crew at the combine, hands
// that bind the last sheaves in the hills, and the rows of women who pull garlic and onions before the film is taken up.
// They stand at the sites of ../../field, in the paddies of ../../paddy and between the film rows that public/nature/farmland.js has laid out.
// Garlic and onions: from the middle of May in the south to the middle of June, see ../../yard/seasons.js for the source. Whole crews are hired for it, so it is the
//   one work here with many hands. ESTIMATED: four to six in a row, the shares, places of everyone.
import { hash } from '../../../nature/kit.js';
import { CELL, FILM } from '../../../nature/farmland-plan.js';
import { latitude } from '../../field/calendar.js';
import { frame } from '../../field/ground.js';
import * as field from '../../field/index.js';
import { TRAY } from '../../field/shapes-paddy.js';
import { codeOf, decode, paddyAt } from '../../paddy/blocks.js';
import { stageOf } from '../../paddy/calendar.js';
import { secondCrops } from '../../paddy/regions.js';
import { on, within, working } from '../calendar.js';
import { drawsOf, footing } from '../ground.js';
import { person } from '../tasks.js';

const { cos, floor, PI, sin } = Math;
const HARVEST = .4; // share of the film fields with a crew on one of the days
const FURROW = .95; // metres from the middle of a film row to the middle of the way beside it
const second = (county, z) => secondCrops(county, latitude(z));

/** Is garlic or onion lifted at this latitude? The film rows are gone after the middle of June */
export const lifting = (day, lat) => (lat < 35.9 ? within(day, on(5, 16), on(6, 12)) : within(day, on(6, 3), on(6, 14)));

/** Whether rice is being set by hand here: { x, z, yaw } in the corner of a paddy that is under water, looking along its dike */
export function cornerNear(env, farms, x, z, day, seed) {
  const from = hash(seed, 1, 151) * 2 * PI;
  for (let k = 0; k < 60; k++) {
    const a = from + k * 2.4;
    const d = 9 + 13 * (k / 60);
    const [px, pz] = [x + d * cos(a), z + d * sin(a)];
    const [i, j] = [floor(px / CELL), floor(pz / CELL)];
    const { crop, draw, angle } = decode(codeOf(env, farms, i, j, second));
    if (!crop) continue;
    const here = paddyAt(i, j, draw, [cos(angle), sin(angle)], px, pz);
    if (here.edge < 1 || here.edge > 2.6) continue;
    const { stage, age } = stageOf(crop, latitude(pz), here.look, day);
    if (stage === 'water' || stage === 'rice' && age < 6) return { x: px, z: pz, yaw: angle + (hash(seed, 2, 151) < .5 ? 0 : PI) };
  }
  return null;
}

const CREWS = {
  * planting(site, put, env, { day }, farms) {
    const f = frame(site.x, site.z, site.yaw);
    const { seed } = drawsOf(site.x, site.z, day);
    // before the mats, so that a hand reaches them
    const mats = footing(env, f.at(.4 + 1.5 * TRAY[0], .95));
    if (mats) put(person('carrier', mats, site.yaw + PI, seed));
    yield;
    const corner = farms && cornerNear(env, farms, site.x, site.z, day, site.seed);
    yield;
    if (!corner) return;
    const g = frame(corner.x, corner.z, corner.yaw);
    for (let k = 0; k < 1 + floor(hash(seed, 3, 152) * 2); k++) {
      const at = footing(env, g.at(k * 1.1, -.35 * k));
      if (at) put(person('planter', at, corner.yaw, seed + 1 + k));
    }
  },
  * harvest(site, put, env, { day }) {
    const f = frame(site.x, site.z, site.yaw);
    const { seed, daily } = drawsOf(site.x, site.z, day);
    // one looks after the bags, one gathers what was spilt
    for (const [k, [role, u, v, turn]] of [['overseer', 2.9, 2.4, -2.6], ['raker', -2.7, 1.4, 1.2]].entries()) {
      const at = daily(5 + k) < .75 && footing(env, f.at(u, v));
      if (at) put(person(role, at, site.yaw + turn, seed + k));
      yield;
    }
  },
  * sheaves(site, put, env, { day }) {
    const f = frame(site.x, site.z, site.yaw);
    const { seed } = drawsOf(site.x, site.z, day);
    for (const [k, [u, v, turn]] of [[1.9, 0, PI / 2], [-.6, .15, -PI / 2]].entries()) {
      const at = footing(env, f.at(u, v));
      if (at) put(person('puller', at, site.yaw + turn, seed + k));
      yield;
    }
  },
};
const SHARE = { planting: .8, harvest: .7, sheaves: .3 };

const atSite = (site, farms) => ({
  key: 'field:' + site.crewKey, x: site.x, z: site.z, r: 22,
  state: (clock, sun) => drawsOf(site.x, site.z, clock.day).daily(1) < SHARE[site.kind] && working(clock, sun, hash(site.seed, 5, 153)),
  * place(put, env, clock) { yield* CREWS[site.kind](site, put, env, clock, farms()); },
});

/** The row a crew works at: of all film rows of the block the one with the highest draw of the day */
function rowOf(block, day) {
  let best = null;
  let most = -1;
  block.pieces.forEach((p, k) => {
    const q = p.kind === FILM && p.l > 20 ? hash(k + block.i * 31 + block.j * 977, day, 154) : -1;
    if (q > most) [best, most] = [p, q];
  });
  return best;
}

function atRow(block, row, day) {
  const f = frame(row.x, row.z, row.yaw);
  const { seed, daily } = drawsOf(row.x, row.z, day);
  return {
    key: `film:${block.i},${block.j}`, x: row.x, z: row.z, r: 9, block,
    state: (clock, sun) => clock.day === day && working(clock, sun, daily(2)),
    * place(put, env) {
      const n = 4 + floor(daily(3) * 3);
      for (let k = 0; k < n; k++) {
        const side = k % 2 ? 1 : -1;
        const u = (k - (n - 1) / 2) * 1.7 + .5 * (daily(10 + k) - .5);
        const at = footing(env, f.at(u, side * FURROW));
        if (at) put(person(k === 1 ? 'weeder' : 'puller', at, row.yaw + (side > 0 ? PI : 0), seed + k));
        yield;
      }
    },
  };
}

export function inFields(env) {
  const farms = () => globalThis.__game?.scene?.userData?.farms || null;
  const sites = new Map(); // key -> plan
  const rows = new WeakMap(); // current layout -> last day and plan
  return (x, z, r, { day }) => {
    const out = [];
    for (const s of field.sites(null, x, z, r, env)) {
      if (!CREWS[s.kind]) continue;
      if (!sites.has(s.crewKey)) sites.set(s.crewKey, atSite(s, farms));
      out.push(sites.get(s.crewKey));
    }
    if (sites.size > 80) sites.clear();
    if (!lifting(day, latitude(z))) return out;
    for (const block of farms()?.blocks.values() || []) {
      if (block.farm !== 'film' || Math.hypot((block.i + .5) * CELL - x, (block.j + .5) * CELL - z) > r + CELL) continue;
      let entry = rows.get(block);
      if (entry?.day !== day) {
        const row = hash(block.i * 7 + block.j, day, 155) < HARVEST ? rowOf(block, day) : null;
        entry = { day, plan: row && atRow(block, row, day) };
        rows.set(block, entry);
      }
      if (entry.plan) out.push(entry.plan);
    }
    return out;
  };
}
