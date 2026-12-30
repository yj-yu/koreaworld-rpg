// Winter flocks of the provinces: where they stay, which months, what they do at which hour. Pure numbers, no three.js.
//   Baikal teal rest on the lake by day. Around sunset they rise, turn over the water in one body for about half an hour and leave for the fields in the dark.
//   They are back before sunrise. Cranes and geese feed on the harvested paddies by day and fly to the water in lines at dusk.
// Sources: winter bird census of the National Institute of Biological Resources (January 2019 and January 2021 for the numbers by lake, December 2023 for the order
//   of the lakes), Suncheon city (cranes, first arrivals), reports on the evening flights (Seoul Shinmun 2007-11-22, Weekly Kyunghyang 2010-11-30).
// ESTIMATED: the exact field and patch of water, how many are drawn, the minutes of each part of the evening, how the groups stand.
import { sunTimes } from '../journey/sun-core.js';

export const HOODED = 0;
export const RED_CROWNED = 1;
export const WHITE_NAPED = 2;
export const GOOSE = 3;

/**
 * lake: lat, lon, radius of the raft in metres. field: lat, lon, reach in metres. teal: thousands counted, 0 where none are reported.
 * cranes: shares of hooded, red-crowned and white-naped cranes among the groups on the fields, the rest are geese
 */
export const SITES = [
  { name: 'Geumgang Lake', lake: [36.003, 126.7428, 380], field: [36.039, 126.7496, 2600], teal: 355, cranes: [0, 0, 0] },
  { name: 'Dongnim Reservoir', lake: [35.5302, 126.6652, 110], field: [35.5336, 126.6741, 1500], teal: 104, cranes: [0, 0, 0] },
  { name: 'Suncheon Bay', lake: [34.8439, 127.5016, 340], field: [34.8812, 127.4891, 1700], teal: 100, cranes: [.62, 0, .01] },
  { name: 'Ganwol Lake', lake: [36.6233, 126.4469, 380], field: [36.6374, 126.4713, 3000], teal: 60, cranes: [.12, 0, 0] },
  { name: 'Geumho Lake', lake: [34.7073, 126.4646, 380], field: [34.721, 126.4881, 1800], teal: 0, cranes: [0, 0, 0] },
  { name: 'Sapgyo Lake', lake: [36.8773, 126.8378, 380], field: [36.869, 126.8636, 2200], teal: 0, cranes: [0, 0, 0] },
  { name: 'Junam Reservoir', lake: [35.3269, 128.6718, 140], field: [35.3258, 128.6818, 1600], teal: 0, cranes: [0, 0, .12] },
  { name: 'Nakdong estuary', lake: [35.083, 128.9268, 380], field: [35.11, 128.9119, 1500], teal: 0, cranes: [0, 0, 0] },
  { name: 'Cheorwon plain', lake: null, field: [38.267, 127.2359, 3200], teal: 0, cranes: [0, .22, .24] },
];

const { sin, cos, min, max, floor, hypot, PI } = Math;

/** Whether a point lies on the open paddies of a site, kept free of orchards and greenhouses. xz: degrees to metres */
export function openFields(xz) {
  const list = SITES.map(({ field: [lat, lon, reach] }) => [...xz(lat, lon), reach * .75]);
  return (x, z) => list.some(([a, b, r]) => hypot(x - a, z - b) < r);
}
const step = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Share of the birds that are here on a day of the year: they come from the end of October and are gone by the start of April */
export function season(day) {
  return day > 200 ? step(292, 330, day) : 1 - step(60, 95, day);
}

/** Sunrise and sunset at a place, in hours of Korean time */
export function sunHours([lat, lon], ms) {
  const d = new Date(ms + 324e5);
  const t = sunTimes(lat, lon, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return { rise: t.rise / 60, set: t.set / 60 };
}

/**
 * What the teal do. fly: 0 on the water to 1 in the air, gone: 0 over the lake to 1 far off over the fields, here: whether there is anything to see
 */
export function teal(hour, { rise, set }) {
  const evening = hour - set;
  const morning = hour - rise;
  if (hour > 12) {
    if (evening > .72) return { fly: 1, gone: 1, here: false };
    return { fly: step(-.08, .02, evening), gone: step(.42, .72, evening), here: true };
  }
  if (morning < -.75) return { fly: 1, gone: 1, here: false };
  return { fly: 1 - step(-.22, -.1, morning), gone: 1 - step(-.75, -.5, morning), here: true };
}

/** Lines of geese and cranes between field and water: 1 to the water at dusk, -1 to the fields at dawn, 0 otherwise */
export function lines(hour, { rise, set }) {
  if (hour > set - .45 && hour < set + .3) return 1;
  if (hour > rise - .35 && hour < rise + .3) return -1;
  return 0;
}
/** Whether they are feeding on the paddies: not while the lines are in the air, so the two never have to be drawn together */
export const feeding = (hour, sun) => hour >= sun.rise + .3 && hour <= sun.set - .45;

// ---- groups on the fields ----

export const CELL = 34;

export function chance(i, j, k) {
  const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return v - floor(v);
}

/** How near one may come on foot, metres. Suncheon keeps its watchers about 80 m from the cranes, geese are bolder */
export const wary = kind => (kind === GOOSE ? 42 : 78);

/** The group of a cell, or null. centre: middle of the feeding ground in metres. day changes the places */
export function groupAt(i, j, site, centre, day, share) {
  // Both the patch and the distance taper are in [0, 1]. Reject
  // draws above these bounds before computing the remaining layout.
  const draw = chance(i, j, day + 3), peak = .8 * share;
  if (peak >= 0 && draw > peak) return null;
  const x = (i + .2 + .6 * chance(i, j, day + 1)) * CELL;
  const z = (j + .2 + .6 * chance(i, j, day + 2)) * CELL;
  const away = hypot(x - centre[0], z - centre[1]) / site.field[2];
  const fade = 1 - step(.55, 1, away);
  if (peak >= 0 && draw > peak * fade) return null;
  // thick patches with bare fields between them
  const patch = .5 + .5 * sin(x / 71 + day) * sin(z / 83 - day * .7);
  if (draw > peak * patch * fade) return null;
  let pick = chance(i, j, 4);
  let kind = GOOSE;
  for (let k = 0; k < 3; k++) {
    if (pick >= 0 && pick < site.cranes[k]) kind = k;
    pick -= site.cranes[k];
  }
  // cranes winter as pairs with one or two young, geese in dozens
  const n = kind === GOOSE ? 7 + floor(chance(i, j, 5) * 9) : 2 + floor(chance(i, j, 5) * 3);
  const spread = kind === GOOSE ? 7 : 3.2;
  const birds = [];
  const turn = chance(i, j, 6) * 2 * PI;
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + turn;
    const r = spread * ((k + .6) / n) ** .5;
    birds.push({ x: x + cos(a) * r, z: z + sin(a) * r, seed: chance(i, j, 10 + k), young: kind !== GOOSE && k > 1 });
  }
  return { i, j, x, z, kind, birds };
}

/** Cells round a point, nearest first */
export function cellsRound(x, z, reach) {
  const out = [];
  const n = Math.ceil(reach / CELL);
  const [ci, cj] = [floor(x / CELL), floor(z / CELL)];
  for (let i = ci - n; i <= ci + n; i++) {
    for (let j = cj - n; j <= cj + n; j++) {
      const d = hypot((i + .5) * CELL - x, (j + .5) * CELL - z);
      if (d < reach) out.push([i, j, d]);
    }
  }
  return out.sort((a, b) => a[2] - b[2]);
}

/**
 * Where a feeding bird is at a time in seconds, beside its place: a few slow steps, then it pecks, now and then it looks up.
 * Returns { dx, dz, yaw, steps, feed } with feed 0 head up to 1 bill in the stubble
 */
export function graze(seed, t) {
  const turn = 9 + 5 * seed;
  const s = t / turn + seed * 40;
  const n = floor(s);
  const f = s - n;
  const spot = k => [sin((n + k) * 2.1 + seed * 90) * .8, cos((n + k) * 1.7 + seed * 50) * .8];
  const [a, b] = [spot(0), spot(1)];
  const go = step(0, .35, f);
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const watch = chance(n, floor(seed * 1e3), 3) > .7;
  const feed = watch ? 0 : step(.36, .45, f) * (1 - step(.88, .98, f)) * (.86 + .14 * sin(t * 5 + seed * 20));
  return { dx: a[0] + (b[0] - a[0]) * go, dz: a[1] + (b[1] - a[1]) * go, yaw, steps: go * hypot(b[0] - a[0], b[1] - a[1]), feed };
}

export const AWAY_S = 13; // seconds until a startled group is out of sight
/** A startled bird after t seconds: { along, up, open, gone } in metres and shares, away from whoever startled it */
export function flight(seed, t) {
  const own = max(0, t - seed * .9);
  return { along: 13 * max(0, own - .5) + 2 * min(own, .5), up: 5.2 * max(0, own - .25) ** .86, open: step(0, .35, own), gone: step(AWAY_S - 2.5, AWAY_S, t) };
}
