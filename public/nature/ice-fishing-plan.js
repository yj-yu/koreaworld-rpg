// People on the ice of lakes and reservoirs: they fish for pond smelt through holes, sit in tents, and their children ride sledges. Pure numbers, no three.js.
//   The well known places are crowded at the weekend: 500 to 1,000 people a day at Sinpo-ri and Wonpyeong-ri on Chuncheon Lake, under 28 cm of ice. Elsewhere there are a few.
//   They come where the ice carries, in the light of the day: one leaves the ice after sunset. A hole is no wider than 15 cm.
// Sources: Kyunghyang Shinmun 2026-02-27 (people, thickness), Seoul Shinmun 1995-01-05 (10 cm to be safe, width of the holes, off the ice after sunset),
//   Maeil Shinmun 2011-01-19 and Seoul Shinmun 2003-01-30 (lakes with smelt, tools, sledges).
// The festival in Hwacheon has a field of its own (public/visit/east/icefish).
// ESTIMATED: the exact places, how many come to the small ones, the hours, how a party sits.
import { HOLDS } from './ice-plan.js';

/** lat, lon, how crowded, metres from the middle of the crowd to its rim. The points lie on the water of the land cover, about 100 m from the shore */
export const SPOTS = [
  { name: 'Chuncheon Lake, Sinpo-ri', at: [37.9739, 127.6747], crowd: 1, reach: 330 },
  { name: 'Chuncheon Lake, Wonpyeong-ri', at: [37.9836, 127.6568], crowd: .9, reach: 300 },
  { name: 'Soyang Lake, Sinnam', at: [38.0023, 128.0998], crowd: .9, reach: 330 },
  { name: 'Uiam Lake', at: [37.8916, 127.7116], crowd: .5, reach: 260 },
  { name: 'Paro Lake', at: [38.1046, 127.8018], crowd: .5, reach: 260 },
  { name: 'Baekgok Reservoir', at: [36.8659, 127.4016], crowd: .6, reach: 240 },
  { name: 'Hakgok Reservoir', at: [37.3425, 127.9948], crowd: .6, reach: 160 },
];
export const ENOUGH = HOLDS + 3; // cm: nobody trusts the last centimetre
export const CELL = 15; // metres, one party in a cell at most
export const SHORE = [18, 190]; // metres from the bank between which they sit
const QUIET = .05; // crowd of a lake that nobody has heard of

// what stands there and who
export const [TENT, HOLE] = [0, 1];
export const [ANGLER, CHILD] = [0, 1];

const { sin, cos, max, min, floor, hypot, PI } = Math;
export function chance(i, j, k) {
  const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return v - floor(v);
}
const step = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Crowd at a point: the most of the spots round it, or what any lake has. spots: [{ x, z, crowd, reach }] in metres */
export function crowdAt(spots, x, z) {
  let c = QUIET;
  for (const s of spots) c = max(c, s.crowd * (1 - step(.55, 1, hypot(x - s.x, z - s.z) / s.reach)));
  return c;
}
/** Share of the places taken on a day of the week, 0 Sunday to 6 Saturday */
export const week = d => (d === 0 || d === 6 ? 1 : .35);

/** Hours of a party: it comes in the morning and is off the ice before the sun is down */
export const FIRST = 7;
const PACK_UP = 14, LATE = 2.8;
export const LAST = PACK_UP + LATE;
export function hoursOf(luck, late) {
  const from = FIRST + luck * 3.5;
  const to = PACK_UP + late * LATE;
  return [from, to];
}

const attends = (i, j, day, share) => chance(i, j, day % 991) <= .62 * share;

/**
 * The party of a cell on a day, or null: { key, x, z, hours, things: [{ what, x, z, yaw, seed }], people: [{ who, x, z, yaw, seed, r }] }
 * day: number of the day, share: crowd times week
 */
export function partyAt(i, j, day, share, canSit) {
  const n = day % 991;
  if (!attends(i, j, day, share)) return null;
  const luck = k => chance(i, j, n + k);
  const x = (i + .3 + .4 * luck(1)) * CELL;
  const z = (j + .3 + .4 * luck(2)) * CELL;
  // Check the surface before allocating tent, sledge and angler records.
  if (canSit && !canSit(x, z)) return null;
  const turn = luck(3) * 2 * PI;
  const at = (a, r) => [x + cos(turn + a) * r, z + sin(turn + a) * r];
  /** Yaw that looks from one point to another */
  const look = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  const things = [];
  const people = [];
  const angler = (a, r, k) => {
    const hole = at(a, r);
    const seat = at(a, r + .78);
    things.push({ what: HOLE, x: hole[0], z: hole[1], yaw: look(seat, hole), seed: luck(k + 1) });
    people.push({ who: ANGLER, x: seat[0], z: seat[1], yaw: look(seat, hole), seed: luck(k + 2), r: 0 });
  };
  const tent = luck(4) < .55;
  const seats = 1 + floor(luck(5) * 2.6);
  if (tent) {
    const p = at(PI, 2.1);
    things.push({ what: TENT, x: p[0], z: p[1], yaw: look(p, [x, z]), seed: luck(6) });
  }
  for (let k = 0; k < seats; k++) angler((k - (seats - 1) / 2) * 1.15, .95, 10 + k * 3);
  // a child on a sledge goes round and round the party
  if (luck(7) < .3) people.push({ who: CHILD, x, z, yaw: 0, seed: luck(8), r: 5.4 + luck(9) * 1.4 });
  return { key: i + ',' + j, x, z, hours: hoursOf(luck(20), luck(21)), things, people };
}
export const present = (party, hour) => hour >= party.hours[0] && hour <= party.hours[1];

/** Cells round a point, nearest first: [i, j, distance] */
export function cellsRound(x, z, reach, accept) {
  const out = [];
  const n = Math.ceil(reach / CELL);
  const [ci, cj] = [floor(x / CELL), floor(z / CELL)];
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
    if (accept && !accept(i, j)) continue;
    const d = hypot((i + .5) * CELL - x, (j + .5) * CELL - z);
    if (d < reach) out.push([i, j, d]);
  }
  return out.sort((a, b) => a[2] - b[2]);
}

/** Only sort cells with a party today. A lake beyond both radii cannot
 * contribute to crowdAt, including at the edge of the search circle. */
export function* candidates(spots, px, pz, reach, day) {
  const share = week(new Date(day * 864e5).getUTCDay());
  const local = spots.filter(s => hypot(s.x - px, s.z - pz) <= reach + s.reach);
  const density = (i, j) => share * crowdAt(local, (i + .5) * CELL, (j + .5) * CELL);
  const accept = (i, j) => attends(i, j, day, density(i, j));
  for (const [i, j] of cellsRound(px, pz, reach, accept)) yield [i, j, density(i, j)];
}

/** Whether a party may sit at a point: ice that carries, off the bank and not far out. ice: cm at a point, wet: whether a point is water */
export function sits(x, z, ice, wet) {
  if (!(ice(x, z) >= ENOUGH)) return false;
  let bank = false;
  for (let k = 0; k < 8; k++) {
    const [c, s] = [cos(k * PI / 4), sin(k * PI / 4)];
    if (!wet(x + c * SHORE[0], z + s * SHORE[0])) return false;
    for (const r of [70, 130, SHORE[1]]) bank ||= !wet(x + c * r, z + s * r);
  }
  return bank;
}
