// What the game has in and round the yards already besides buildings, roads and rails, so that nothing is there twice: the other groups of open grounds, parked vehicles,
// village things and bus shelters, the yards of small workshops, the container yards of the ports, the walls and fences of the map. Outlines and circles by squares of the land,
// painted into the ground of a yard (yard.mjs); what can only be asked for a place is taken(x, z).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createWorks } from '../../../../public/countryside/workshops/places.js';
import * as construction from '../../../../public/grounds/construction/format.js';
import { decodeDam, footprint } from '../../../../public/grounds/dams/format.js';
import { decodeMast } from '../../../../public/grounds/masts/format.js';
import * as pits from '../../../../public/grounds/pits/format.js';
import { decode as decodePlot } from '../../../../public/grounds/plots/format.js';
import { ringOf } from '../../../../public/grounds/plots/real.js';
import * as points from '../../../../public/grounds/points/format.js';
import * as rides from '../../../../public/grounds/rides/format.js';
import { decode as decodeShore } from '../../../../public/grounds/shore/format.js';
import { decodeThing } from '../../../../public/grounds/standing/format.js';
import * as training from '../../../../public/grounds/training/format.js';
import { landAt } from '../../../bake-salt-pans.mjs';
import { standing } from '../../country/town-ground.mjs';
import { groundAt } from '../../korea-landcover.mjs';
import { rows } from '../barriers/drawn.mjs';
import { createFenced, createTaken } from '../pits/taken.mjs';
import { BUILT } from './yard.mjs';

const DATA = path.resolve(import.meta.dirname, '../../../../public/data');
const SQUARE = 200;
const VEHICLES = ['site-big', 'works-veh', 'tour-veh', 'share-veh']; // those that town-ground.mjs does not read
const CAR_TILE = 6000;
const PORT = 20;                              // metres of an apron on the side of the water
const WET = new Set([3, 13]);
const SOFT = new Set([1, 10, 11, 13]);        // woods, reeds, fields and water of the satellites: the game plants there

const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const json = name => JSON.parse(readFileSync(path.join(DATA, name)));
const box = (s, [long, wide]) => ringOf({ x: s.x, z: s.z, yaw: s.yaw || 0, long, wide });

/** The ground that each thing of the other groups takes, [x, z, x, z ...] or nothing. Pitches, playgrounds are known to taken() with their fences */
const GROUPS = {
  plots: [decodePlot, ringOf],
  construction: [construction.decode, s => (construction.LINES.has(s.kind) ? null : box(s, construction.footprint(s)))],
  pits: [pits.unpack, s => box(s, pits.boxOf(s))],
  dams: [decodeDam, footprint],
  training: [training.unpack, s => box(s, training.boxOf(s))],
  rides: [rides.unpack, s => (s.points ? null : box(s, rides.boxOf(s)))],
  masts: [decodeMast, s => box(s, [4, 4])],
  shore: [decodeShore, s => s.stations && [...s.stations.flatMap(p => [p[0], p[1]]), ...s.stations.toReversed().flatMap(p => [p[2], p[3]])]],
  standing: [decodeThing, s => box(s, [s.wide || 2, s.deep || 2])],
  points: [points.decodeThing, s => box(s, [s.wide, s.deep])],
};

/** Quays with their cranes and stacks (public/props/ports.js) and the yards that carriers drive in (public/data/harbour-yards.bin) */
function* ports() {
  for (const { p: [ax, az, bx, bz], n: [nx, nz], yard } of JSON.parse(readFileSync(path.join(DATA, '../props/ports.json'))).quays) {
    yield [[ax + nx * PORT, az + nz * PORT], [bx + nx * PORT, bz + nz * PORT], [bx - nx * yard, bz - nz * yard], [ax - nx * yard, az - nz * yard]];
  }
  const b = readFileSync(path.join(DATA, 'harbour-yards.bin'));
  const n = b.readUInt32LE(4) + b.readUInt32LE(8);
  for (let i = 0; i < n; i++) {
    const [ax, az, bx, bz] = [0, 4, 8, 12].map(o => b.readFloatLE(12 + i * 20 + o));
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const [u, v] = [(bx - ax) / l * 9, (bz - az) / l * 9];
    yield [[ax - u - v, az - v + u], [bx + u - v, bz + v + u], [bx + u + v, bz + v - u], [ax - u + v, az - v - u]];
  }
}

function* vehicles() {
  for (const name of VEHICLES) {
    const dir = path.join(DATA, name);
    for (const file of existsSync(dir) ? readdirSync(dir).sort() : []) {
      const [gx, gz] = file.match(/-?\d+/g).map(Number);
      const b = readFileSync(path.join(dir, file));
      for (let i = 0, at = 8; i < b.readUInt32LE(4); i++, at += 6) yield [gx * CAR_TILE + b.readUInt16LE(at) * .15, gz * CAR_TILE + b.readUInt16LE(at + 2) * .15, 6.5];
    }
  }
}

/** Things by the squares that their box touches */
function bySquares() {
  const squares = new Map();
  return {
    add(thing, [x0, z0, x1, z1]) {
      for (let i = Math.floor(x0 / SQUARE); i <= Math.floor(x1 / SQUARE); i++) {
        for (let j = Math.floor(z0 / SQUARE); j <= Math.floor(z1 / SQUARE); j++) {
          const k = i + ',' + j;
          if (!squares.has(k)) squares.set(k, []);
          squares.get(k).push(thing);
        }
      }
    },
    within([x0, z0, x1, z1]) {
      const out = new Set();
      for (let i = Math.floor(x0 / SQUARE); i <= Math.floor(x1 / SQUARE); i++) for (let j = Math.floor(z0 / SQUARE); j <= Math.floor(z1 / SQUARE); j++) for (const t of squares.get(i + ',' + j) || []) out.add(t);
      return out;
    },
  };
}
export const boxOf = P => [0, 1].map(k => Math.min(...P.map(p => p[k]))).concat([0, 1].map(k => Math.max(...P.map(p => p[k]))));

export function createOthers() {
  const outlines = bySquares();
  const circles = bySquares();
  const ring = P => outlines.add(P, boxOf(P));
  const circle = c => circles.add(c, [c[0] - c[2], c[1] - c[2], c[0] + c[2], c[1] + c[2]]);
  for (const [group, [decode, ground]] of Object.entries(GROUPS)) {
    for (const s of rows(group, decode)) {
      const flat = ground(s);
      if (flat) ring(pairs(flat));
    }
  }
  for (const P of ports()) ring(P);
  for (const c of vehicles()) circle(c);
  for (const p of createWorks(json('country/workshops.json').works).all) circle([p.x, p.z, p.r + 2]);
  const [taken, fenced] = [createTaken(), createFenced()];
  return {
    fenced,
    /** Paints all that lies in a box ([x0, z0, x1, z1]) into the ground of a yard */
    paint(yard, all) {
      for (const P of outlines.within(all)) yard.outline(P, BUILT);
      for (const [x, z, r] of circles.within(all)) yard.spot(x, z, r);
      const [x, z] = [(all[0] + all[2]) / 2, (all[1] + all[3]) / 2];
      for (const [a, b, r] of standing(x, z, Math.hypot(all[2] - all[0], all[3] - all[1]) / 2)) yard.spot(a, b, r);
    },
    /** Why nothing is put at a place, or null */
    taken: (x, z) => (WET.has(landAt(x, z)?.cover) ? 'water' : taken(x, z)),
    /** The game has paving, bare soil or grass there and no trees, reeds or crops */
    firm: (x, z) => !groundAt(x, z).some(c => SOFT.has(c)),
  };
}
