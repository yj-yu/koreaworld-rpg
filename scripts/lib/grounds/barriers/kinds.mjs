// The kind and height of a mapped barrier: from its tags where they say it, otherwise ESTIMATED from what stands beside it.
import { KINDS, NOTE, kindOf } from '../../../../public/grounds/barriers/format.js';
import { hash } from '../../korea-cells.mjs';
import { lcAt } from '../../korea-landcover.mjs';
import { along } from './lines.mjs';
import { onJeju } from './elsewhere.mjs';
import { fromHouse, fromRoad } from './around.mjs';
import { lengthOf } from '../shapes.mjs';

const SEEN = 30;    // metres to a building that tells what a place is
const LOOKS = 40;   // places looked at along a line
const TRACK = 14;   // metres to a railway whose fence this is
const [LOWEST, HIGHEST] = [.3, 12]; // metres that are believed
const FARMLAND = 11;
// uses of buildings in the tiles, src/korea-stream.js
const USE = { flats: 1, home: 2, shop: 3, school: 4, faith: 5, works: 6, public: 7 };

// words of the tags fence_type, wall and material, in the order they are tried
const FENCES = [
  [/barbed|^wire$|knotted|electric|가시|rope/, 'wire'],
  [/chain|^net$/, 'chain'],
  [/mesh|plastic/, 'mesh'],
  [/wood|post_and_rail/, 'wood'],
  [/brick/, 'brick'],
  [/corrugated|glass/, 'noise'],
  [/railing|bars|pole|metal|steel|iron|aluminium|철/, 'picket'],
  [/basalt/, 'basalt'],
  [/stone/, 'stone'],
  [/cement_block|concrete_block/, 'block'],
  [/concrete|^wall$/, 'concrete'],
];
const WALLS = [
  [/noise_barrier/, 'noise'],
  [/castle_wall/, 'rampart'],
  [/gabion/, 'gabion'],
  [/basalt/, 'basalt'],
  [/dry_stone|stone|rock/, 'stone'],
  [/concrete_block|cement_block/, 'block'],
  [/brick/, 'brick'],
  [/glass|plastic|metal|steel/, 'noise'],
  [/seawall|concrete/, 'concrete'],
  [/retaining_wall/, 'retaining'],
  [/wood/, 'wood'],
];
const FIXED = { hedge: 'hedge', guard_rail: 'rail', city_wall: 'rampart' };

const matched = (table, words) => words.map(w => table.find(([like]) => like.test(w))?.[1]).find(Boolean) || null;

/** The kind the tags name, or null. A material of the ground (soil) says nothing */
export function mapped(kind, tags) {
  if (FIXED[kind]) return FIXED[kind];
  const words = [tags.fence_type, tags.wall, tags.material].filter(Boolean);
  if (kind === 'retaining_wall') return words.some(w => /gabion/.test(w)) ? 'gabion' : 'retaining';
  return matched(kind === 'fence' ? FENCES : WALLS, words);
}

/** A mapped height in metres, or null where it is missing or cannot be true */
export function heightOf({ height }) {
  const v = /^\s*\.?\d/.test(height || '') ? parseFloat(height) : NaN;
  return v >= LOWEST && v <= HIGHEST ? v : null;
}

/** What stands beside a line: the use of most of the buildings there, 'track', 'field' or 'open' */
export function settingOf(points, around) {
  const n = Math.min(LOOKS, Math.max(2, Math.ceil(lengthOf(points) / 15)));
  const votes = new Map();
  let [track, field] = [0, 0];
  for (let i = 0; i <= n; i++) {
    const [x, z] = along(points, i / n);
    for (const house of around.near('houses', x, z, SEEN)) {
      const d = fromHouse(house, x, z).d;
      if (d < SEEN) votes.set(house.use, (votes.get(house.use) || 0) + 1 / (4 + d));
    }
    if ([...around.near('rails', x, z, TRACK)].some(q => fromRoad(q, x, z) < TRACK)) track++;
    if (lcAt(x, z) === FARMLAND) field++;
  }
  if (track > n / 2) return 'track';
  const [use] = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] || [];
  if (use !== undefined) return Object.keys(USE).find(k => USE[k] === use) || 'shop';
  return field > n / 2 ? 'field' : 'open';
}

const FENCE_AT = {
  school: ['picket', 1.5], public: ['picket', 1.2], works: ['mesh', 1.8], track: ['mesh', 1.8], flats: ['low', .9], home: ['mesh', 1.5],
  shop: ['picket', 1.2], faith: ['picket', 1.2], field: ['wire', 1.2], open: ['mesh', 1.5],
};
const WALL_AT = {
  school: ['brick', 1.5], public: ['brick', 1.4], works: ['concrete', 2], track: ['concrete', 1.8], flats: ['brick', 1.2], home: null,
  shop: ['block', 1.7], faith: ['stone', 1.4], field: ['stone', .9], open: ['concrete', 1.2],
};
// walls of homes: share of plain blocks, then of bricks; the others are of field stones
const HOMES = [[.6, 'block', 1.6], [.85, 'brick', 1.6], [1, 'stone', 1.3]];

/** [name, height] that is usual in a setting. draw: 0 to 1, the same for a line every time */
export function usual(kind, setting, jeju, draw) {
  if (kind === 'fence') return FENCE_AT[setting];
  if (jeju && setting !== 'works' && setting !== 'track') return ['basalt', setting === 'home' ? 1.4 : 1.2];
  if (WALL_AT[setting]) return WALL_AT[setting];
  const [, name, high] = HOMES.find(([share]) => draw < share);
  return [name, high];
}

/** { kind, notes, high, wide, look } of a line, see public/grounds/barriers/format.js */
export function decide(line, around) {
  const [x, z] = line.points[0];
  const known = mapped(line.kind, line.tags);
  const high = heightOf(line.tags);
  const draw = hash(Math.round(x), Math.round(z));
  let [name, typical] = [known, KINDS[kindOf(known)]?.high];
  if (!known) [name, typical] = usual(line.kind, settingOf(line.points, around), onJeju(x, z), draw);
  // a wall of stones on Jeju is of the stones of the island
  if (name === 'stone' && onJeju(x, z)) name = 'basalt';
  return { kind: kindOf(name), notes: (known ? 0 : NOTE.kind) + (high ? 0 : NOTE.height), high: high || typical, wide: line.wide || 0, look: Math.floor(draw * 1600) % 16 };
}
