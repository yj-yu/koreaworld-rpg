// Where the sites are: on a grid along the edges of the farm blocks, and one at the edge of some villages.
import { CELL } from '../../nature/farmland-plan.js';
import { hash } from '../../nature/kit.js';
import { createGrid, slopeAt } from '../grid.js';
import { blockAt, open, openRound } from './ground.js';
import { kindOf, villageKind } from './kinds.js';

const PITCH = CELL / 2; // a grid place lies on every corner, edge middle and middle of a block
const JITTER = 24;
const HOME = 13000; // farmland.js has no farms inside of this
const JEJU = 43e4;  // the island has fields of its own
const WOOD = 1;
const WATER = 3;
const PUMP = .4;    // share of the places by a river or reservoir with a pumping station. ESTIMATED
const VILLAGES = 200;

/** Metres a site needs round its middle, and the steepest ground it is put on */
export const ROOM = {
  canal: [30, .06], pump: [0, .3], well: [2.6, .2], hut: [6.4, .16], lookout: [8.6, .14], hives: [8, .14], planting: [7, .06], harvest: [5.6, .06],
  scarecrows: [9, .14], sheaves: [7, .16], fence: [22, .24], manure: [5, .14], barn: [6.4, .16], mill: [8.6, .08], store: [8.6, .08],
};
const LONG = new Set(['canal', 'fence']); // they follow the ground; how far is found out when they are built

const RING = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
const near = (env, x, z, cover, radii) => radii.some(r => RING.some(([a, b]) => env.cover(x + a * r, z + b * r) === cover));

/** Whether one of the blocks that meet at a place grows rice. null: not known yet */
function riceBy(env, x, z) {
  let rice = false;
  for (const a of [-20, 20]) {
    for (const b of [-20, 20]) {
      const block = blockAt(env, x + a, z + b);
      if (!block) return null;
      rice ||= block.farm === 'rice';
    }
  }
  return rice;
}

/** A place on dry open ground 9 to 20 m from the water, with open ground for its pipe: { x, z, yaw (front away from the water), reach } or null */
function byWater(env, x, z, along) {
  for (const t of [0, -16, 16]) {
    const px = x + (along ? 0 : t);
    const pz = z + (along ? t : 0);
    if (!openRound(env, px, pz, 3.4)) continue;
    for (const [a, b] of RING) {
      let reach = 9;
      while (reach <= 20 && open(env, px + a * reach, pz + b * reach)) reach++;
      if (reach > 9 && env.cover(px + a * reach, pz + b * reach) === WATER) return { x: px, z: pz, yaw: Math.atan2(-a, -b), reach };
    }
  }
  return null;
}

function pick(i, j, env) {
  // on an edge of a block, or in its middle where the block is empty
  const edgeX = i % 2 === 0;
  const edgeZ = j % 2 === 0;
  const along = edgeX && (!edgeZ || hash(i, j, 231) < .5); // the edge runs along z
  const shift = (hash(i, j, 232) - .5) * 2 * JITTER;
  const x = i * PITCH + (along ? 0 : shift);
  const z = j * PITCH + (along ? shift : 0);
  if (Math.hypot(x, z) < HOME || z > JEJU || !env.county(x, z)) return null;
  const rice = riceBy(env, x, z);
  if (rice === null) return undefined;
  const site = { x, z, yaw: (along ? Math.PI / 2 : 0) + (hash(i, j, 233) < .5 ? Math.PI : 0), seed: Math.floor(hash(i, j, 234) * 1e6) };
  if (rice && (edgeX || edgeZ) && hash(i, j, 235) < PUMP && near(env, x, z, WATER, [18, 36, 54])) {
    const p = byWater(env, x, z, along);
    if (p) return { ...site, ...p, k: `pump${i}_${j}`, kind: 'pump', r: p.reach + 5 };
  }
  if (!open(env, x, z)) return null;
  const slope = slopeAt(env, x, z);
  const wood = near(env, x, z, WOOD, [45, 90]);
  const kind = kindOf({ i, j, z, rice, wood, county: env.county(x, z).name }, env.day);
  if (!kind) return null;
  const [r, steep] = ROOM[kind];
  if (slope.rise > steep || !LONG.has(kind) && !openRound(env, x, z, r)) return null;
  return { ...site, k: `${kind}${i}_${j}`, kind, r, wood, rice };
}

/** The place on the nearest edge of a farm block, where there is always a strip without farms */
function toEdge(x, z) {
  const ex = Math.round(x / CELL) * CELL;
  const ez = Math.round(z / CELL) * CELL;
  return Math.abs(ex - x) < Math.abs(ez - z) ? [ex, z] : [x, ez];
}

/** The mill, store or barn of a village: the first of 24 places round it that is open and keeps off its entrance and yards */
function atVillage(v, env) {
  if (Math.hypot(v.x, v.z) < HOME || v.z > JEJU) return null;
  // the village itself is no farmland: look at the fields on its four sides
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => riceBy(env, v.x + a * (v.r + 60), v.z + b * (v.r + 60)));
  if (sides.includes(null)) return undefined;
  const rice = sides.includes(true);
  const kind = villageKind(v, env.villages.town(v)?.county, rice);
  if (!kind) return null;
  const [r, steep] = ROOM[kind];
  const first = hash(Math.round(v.x), Math.round(v.z), 223) * Math.PI * 2;
  for (let k = 0; k < 24; k++) {
    const a = first + k * Math.PI / 6;
    const d = v.r + r + (k < 12 ? 6 : 45);
    const own = [v.x + d * Math.cos(a), v.z + d * Math.sin(a)];
    const [x, z] = openRound(env, ...own, r) ? own : toEdge(...own);
    const off = Math.hypot(x - v.x, z - v.z) - v.r - r;
    if (off < 2 || off > 90 || Math.hypot(v.gate.x - x, v.gate.z - z) < r + 16 || v.yards.some(y => Math.hypot(y.x - x, y.z - z) < y.half * 1.5 + r + 5)) continue;
    if (!openRound(env, x, z, r) || slopeAt(env, x, z).rise > steep) continue;
    // its front looks along the edge of the village, so that carts come in from the fields
    return { k: `${kind}@${v.key}`, kind, x, z, r, yaw: -a + (k % 2 ? Math.PI : 0), seed: Math.floor(hash(Math.round(v.x), Math.round(v.z), 224) * 1e6) };
  }
  return null;
}

export function createPlan() {
  const places = new Map(); // village -> its site or null
  let resumeKey;
  const landmarks = (x, z, r, env) => {
    const out = [];
    let budget = 2; // villages looked at in one call
    const villages = env.villages.near(x, z, r + 45);
    // Two waiting mills should not consume every visit. Track the next
    // village by key since a newly loaded tile may shift list positions.
    const start = resumeKey === undefined ? 0 : villages.findIndex(v => v.key === resumeKey);
    resumeKey = undefined;
    let pending = false;
    for (let i = 0; i < villages.length; i++) {
      const v = villages[i];
      let s = places.get(v.key);
      if (s === undefined && i >= start && budget > 0) {
        s = atVillage(v, env);
        if (s !== undefined) places.set(v.key, s);
        else pending = true;
        budget--;
        if (!budget && (pending || start > 0)) resumeKey = villages[i + 1]?.key;
      }
      if (s) out.push(s);
    }
    while (places.size > VILLAGES) places.delete(places.keys().next().value);
    return out;
  };
  const grid = createGrid({ cell: PITCH, pick, cornersFirst: true });
  return {
    /** Sites within r metres. What stands at a village goes before what the grid would put on the same ground */
    near(x, z, r, env) {
      // A pending region table is not evidence of empty fields. In particular
      // do not let the first visit cache empty blocks around a village.
      if (env.countyReady === false) return [];
      const out = landmarks(x, z, r, env);
      const own = out.length;
      // the middle of a site lies up to JITTER (a pumping station 16 m more) from the corner of its cell
      cells: for (const s of grid.near(x, z, r + JITTER + 16, env)) {
        // Only the original village buildings take precedence. Do not copy
        // that prefix for each candidate on every subsequent look.
        for (let i = 0; i < own; i++) {
          const o = out[i];
          if (Math.hypot(o.x - s.x, o.z - s.z) < o.r + s.r) continue cells;
        }
        out.push(s);
      }
      return out.filter(s => Math.hypot(s.x - x, s.z - z) < r + s.r);
    },
  };
}
