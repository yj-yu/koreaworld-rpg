// The groups of open grounds are baked one after the other: hardly a thing of one stands in a thing or on a surface of another.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as construction from '../public/grounds/construction/format.js';
import { decodeDam, footprint } from '../public/grounds/dams/format.js';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { decodeMast } from '../public/grounds/masts/format.js';
import { decodePitch } from '../public/grounds/pitches/format.js';
import { outlineOf } from '../public/grounds/pitches/taken.js';
import * as pits from '../public/grounds/pits/format.js';
import { decodePlayground } from '../public/grounds/playgrounds/format.js';
import { decode as decodePlot } from '../public/grounds/plots/format.js';
import { ringOf } from '../public/grounds/plots/real.js';
import * as points from '../public/grounds/points/format.js';
import { decode as decodeShore } from '../public/grounds/shore/format.js';
import * as rides from '../public/grounds/rides/format.js';
import { decodeThing } from '../public/grounds/standing/format.js';
import * as training from '../public/grounds/training/format.js';

const DIR = new URL('../public/data/grounds/', import.meta.url);
const { groups } = JSON.parse(readFileSync(new URL('index.json', DIR)));
const box = (s, [long, wide]) => ringOf({ x: s.x, z: s.z, yaw: s.yaw || 0, long, wide });

// how a row of each group becomes the ground that it takes. Lines (hoardings) take none
const GROUND = {
  pitches: [decodePitch, outlineOf],
  playgrounds: [decodePlayground, p => p.ring.flat()],
  plots: [decodePlot, ringOf],
  construction: [construction.decode, s => (construction.LINES.has(s.kind) ? null : box(s, construction.footprint(s)))],
  pits: [pits.unpack, s => box(s, pits.boxOf(s))],
  dams: [decodeDam, footprint],
  training: [training.unpack, s => box(s, training.boxOf(s))],
  rides: [rides.unpack, s => (s.kind === 'pool' ? s.points.flatMap(p => [p.x, p.z]) : s.points ? null : box(s, rides.boxOf(s)))], // tracks and slides take none
  masts: [decodeMast, s => box(s, [2, 2])],
  shore: [decodeShore, s => s.stations && [...s.stations.flatMap(p => [p[0], p[1]]), ...s.stations.toReversed().flatMap(p => [p[2], p[3]])]],
  standing: [decodeThing, s => box(s, [s.wide || 2, s.deep || 2])],
  points: [points.decodeThing, s => box(s, [s.wide, s.deep])],
};

const all = [];
const squares = new Map();
const SQUARE = 200;
for (const [group, [decode, ground]] of Object.entries(GROUND)) {
  for (let q = 0; q < groups[group].length; q += 2) {
    const [gx, gz] = groups[group].slice(q, q + 2);
    for (const row of decodeTile(readFileSync(new URL(tileName(group, gx, gz), DIR)))) {
      const s = decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10);
      const ring = ground(s);
      if (!ring) continue;
      const a = { group, x: s.x, z: s.z, ring };
      const k = Math.floor(s.x / SQUARE) + ',' + Math.floor(s.z / SQUARE);
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k).push(a);
      all.push(a);
    }
  }
}

function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c;
  }
  return c;
}

const met = {};
let count = 0;
for (const a of all) {
  const [i, j] = [a.x, a.z].map(v => Math.floor(v / SQUARE));
  for (let u = i - 1; u <= i + 1; u++) {
    for (let v = j - 1; v <= j + 1; v++) {
      for (const b of squares.get(u + ',' + v) || []) {
        if (a.group === b.group || !inside(a.x, a.z, b.ring)) continue;
        const k = `${a.group} in ${b.group}`;
        met[k] = (met[k] || 0) + 1;
        count++;
      }
    }
  }
}
assert(all.length > 240000, String(all.length));
assert(count < all.length * .001, `${count} of ${all.length}: ${JSON.stringify(met)}`);
console.log(`[PASS] ${all.length} things of ${Object.keys(GROUND).length} groups, ${count} in one of another group`, met);
