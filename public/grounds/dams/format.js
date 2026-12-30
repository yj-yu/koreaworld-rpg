// Rows of the dams (public/data/grounds/dams_*.bin), written by scripts/bake-grounds-dams.mjs: one row for each dam. After its middle a row has its kind, the numbers
// that FIELDS names in the units of UNITS, its name as character codes behind their count, the stations of its crest line as differences (../format.js) behind their
// count, and for each station what is free of roads and houses on the valley side and in the lake, in half metres from the line. 0 on the valley side: no dam stands there.
import { unpackPoints } from '../format.js';
import { createLine, edgeOf } from './line.js';
import { partsOf } from './plan.js';

const DM = .1;
const HALF = .5;

/**
 * level: the lake in metres above the sea, as far as the bake can tell. freeboard: from there up to the crest. floor: the valley at the foot, or the level of a river.
 * crest: width of the top. inward, outward: metres out for a metre down, lake side and valley side. road: half the width of the road of the game that runs along the
 * crest, 0 for none. look: 0 to 63, picks colours and small differences
 * spill, wide: station where the spillway begins and how many intervals it takes, 0 for none. mouth: 0 where it crosses the crest as an open sill, else the metres from
 * the line at which its water comes out of a tunnel or culvert below the body. run: metres to the end of its chute. bays, bay, gate: number,
 * width and height of its gates, no bays: an open sill. intake: 0 none, 1 a sluice on the slope, 2 a tower. town: it keeps drinking water, and has lamps
 */
const UNITS = {
  level: DM, freeboard: DM, floor: DM, crest: DM, inward: .01, outward: .01, road: DM, look: 1,
  spill: 1, wide: 1, mouth: HALF, run: HALF, bays: 1, bay: DM, gate: DM, intake: 1, town: 1,
};
const FIELDS = Object.keys(UNITS);

// fill: earth with stone on the lake side    rock: rockfill with a core    faced: rockfill under a slab of concrete    wall: concrete gravity dam
// dike: sea dike    weir: low sill in a river    sluice: gates between piers in a channel
export const KINDS = ['fill', 'rock', 'faced', 'wall', 'dike', 'weir', 'sluice'];
/** Those with two slopes */
export const BANKS = new Set(['fill', 'rock', 'faced', 'dike']);

/** The numbers of a row after its middle, without the points: those go in between by `points`, a list of differences */
export const encodeDam = (d, points) => [
  KINDS.indexOf(d.kind), ...FIELDS.map(name => Math.round((d[name] || 0) / UNITS[name])),
  d.name.length, ...[...d.name].map(c => c.codePointAt(0)),
  d.valley.length, ...points,
  ...d.valley.map(v => Math.round(v / HALF)), ...d.lake.map(v => Math.round(v / HALF)),
];

export function decodeDam(row, x, z) {
  const dam = { kind: KINDS[row[2]], x, z, k: `${Math.round(x * 10)},${Math.round(z * 10)}`, version: 0 };
  FIELDS.forEach((name, i) => { dam[name] = row[3 + i] * UNITS[name]; });
  let at = 3 + FIELDS.length;
  const take = n => row.slice(at, at += n);
  dam.name = String.fromCodePoint(...take(take(1)[0]));
  const [n] = take(1);
  dam.line = createLine(unpackPoints(row, at, n, x, z));
  at += 2 * n;
  dam.valley = take(n).map(v => v * HALF);
  dam.lake = take(n).map(v => v * HALF);
  dam.parts = partsOf(dam);
  dam.r = Math.max(...dam.parts.map(p => Math.hypot(p.x - x, p.z - z) + p.r), 1);
  return dam;
}

/** The ground a dam takes: its crest and slopes, as [x, z, x, z ...] */
export function footprint(dam) {
  const { line, valley } = dam;
  const edge = edgeOf(dam);
  const low = BANKS.has(dam.kind) || dam.kind === 'wall' ? Math.max(1, dam.level + dam.freeboard - dam.floor) * dam.outward : 2;
  const all = line.P.map((_, i) => i);
  return [...all.map(i => line.at(i, -edge)), ...all.reverse().map(i => line.at(i, edge + Math.min(low, valley[i])))].flat();
}
