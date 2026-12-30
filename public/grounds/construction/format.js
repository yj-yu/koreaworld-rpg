// Rows of the building sites (public/data/grounds/construction_*.bin), written by scripts/bake-grounds-construction.mjs. After its middle every row has its kind,
// then the numbers that FIELDS names, in the units of UNITS. A hoarding or barrier ends with its points as differences (../format.js).
// Everything a site holds is a row of its own, so that the nearest things are drawn first and a large site needs no list of its parts.
import { unpackPoints } from '../format.js';

export const STEPS = 512;
const TURN = 2 * Math.PI / STEPS;
const DM = .1;

/** What one step of a number means */
export const UNITS = { yaw: TURN, long: DM, wide: DM, high: DM, reach: DM, look: 1, floors: 1, built: 1, count: 1, type: 1 };

// long runs along u and wide along v of the frame of a thing (countryside/hill/frame.js), +v is its front.
// floors: of the finished building, built: how many stand. look: 0 to 15, picks colours and small differences
export const FIELDS = {
  hoarding: ['high', 'look'],
  barrier: ['high', 'look'],
  gate: ['yaw', 'long', 'high', 'look'],
  wash: ['yaw'],
  office: ['yaw', 'count', 'floors', 'look'],
  rebar: ['yaw', 'look'],
  forms: ['yaw', 'look'],
  piles: ['yaw', 'look'],
  pipes: ['yaw', 'look'],
  heap: ['yaw', 'long', 'wide', 'high', 'look'],
  excavator: ['yaw', 'look'],
  dump: ['yaw', 'look'],
  heads: ['yaw', 'long', 'wide'],
  pit: ['yaw', 'long', 'wide'],
  raft: ['yaw', 'long', 'wide', 'look'],
  rig: ['yaw', 'high', 'look'],
  tower: ['yaw', 'long', 'wide', 'floors', 'built', 'look'],
  frame: ['yaw', 'long', 'wide', 'floors', 'built', 'look'],
  hall: ['yaw', 'long', 'wide', 'high', 'built', 'look'],
  crane: ['yaw', 'type', 'high', 'reach', 'look'],
};
export const KINDS = Object.keys(FIELDS);
/** Seen from far: these belong to skyline.js, all others to theme.js */
export const TALL = new Set(['rig', 'tower', 'frame', 'hall', 'crane']);
/** Those that run along a line, and how thick they are in metres */
export const LINES = new Map([['hoarding', .1], ['barrier', .42]]);

/** Metres of ground a thing of fixed size takes, along and across. ESTIMATED, the usual sizes of what is made in Korea */
export const SIZE = {
  wash: [8, 4.2],
  rebar: [9, 2.6],
  forms: [6.5, 3],
  piles: [13, 3.4],
  pipes: [7, 3.2],
  excavator: [3, 9.6],
  dump: [2.6, 8.8],
  rig: [4.6, 8],
  crane: [6.4, 6.4],
};
/** Site offices are containers of 3 by 6 m, side by side */
export const CONTAINER = { long: 6, wide: 3, high: 2.6 };

/** Along and across of any thing but a line */
export function footprint(s) {
  if (s.kind === 'office') return [CONTAINER.wide * s.count, CONTAINER.long + 1.6];
  if (s.kind === 'gate') return [s.long + 1, 1];
  return SIZE[s.kind] || [s.long, s.wide];
}

/** Metres anything of it reaches beyond half the diagonal of its ground: nets, cabs, eaves */
const OVER = { tower: 3.6, frame: 4, hall: 1, rig: 1, office: .6, raft: .5, pit: .6, gate: 4 };

/** The numbers of a row after its middle, without points */
export const encode = s => [KINDS.indexOf(s.kind), ...FIELDS[s.kind].map(name => {
  const n = Math.round(s[name] / UNITS[name]);
  return name === 'yaw' ? ((n % STEPS) + STEPS) % STEPS : n;
})];

export function decode(row, x, z) {
  const kind = KINDS[row[2]];
  const s = { kind, x, z, yaw: 0, k: `${kind},${Math.round(x * 10)},${Math.round(z * 10)}` };
  FIELDS[kind].forEach((name, i) => { s[name] = row[3 + i] * UNITS[name]; });
  if (LINES.has(kind)) {
    const from = 3 + FIELDS[kind].length;
    s.wide = LINES.get(kind);
    s.points = unpackPoints(row, from, (row.length - from) / 2, x, z);
    s.r = Math.max(...s.points.map(p => Math.hypot(p[0] - x, p[1] - z))) + .6;
  } else if (kind === 'crane') s.r = s.reach + 1.5;
  else s.r = Math.hypot(...footprint(s)) / 2 + (OVER[kind] || 0);
  return s;
}
