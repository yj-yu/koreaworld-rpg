// The buildings that go up on a site, or what is there before them: heads of piles, a pit, a raft. ESTIMATED throughout: sizes, storeys, places and stages.
// Rows of flats look south as nearly as the site lets them and keep half their height apart (public/grounds/construction/rules.js, APART).
import { hash } from '../../../../public/nature/kit.js';
import { APART, CRANED, LEVEL, LUFFING, STOREY, craneHeight, standing } from '../../../../public/grounds/construction/rules.js';
import { SIZE } from '../../../../public/grounds/construction/format.js';
import { grown, stageOf } from './kinds.mjs';

const EDGE = 5;        // metres from a building to the outline
const CLEAR = 2.5;     // and to anything of the game
const SCAN = 4;        // metres between the places that are tried
const TIED = 4.4;      // metres from the wall to the middle of the mast that is tied to it
const DENSE = 5000;    // square metres below which there is no room for a jib to turn level over the neighbours
const REACH = [40, 45, 50, 55, 60]; // metres of a jib, as they are made up
const BLOCKS = [[52, 13], [44, 13], [36, 12.5], [25, 22], [24, 12]]; // flats: slabs of six, five and four, towers, a short slab
const HOUSES = [[56, 30], [48, 24], [40, 20], [32, 18], [24, 16], [18, 13], [13, 10], [10, 8]];
const HALLS = [[96, 48], [72, 36], [56, 30], [40, 24], [30, 18], [20, 14]];
const FILLS = { flats: .5, house: .45, plant: .55 }; // share of the ground that one of them takes at most
const SHADE = 130;     // metres beyond which no block stands in the light of another
const WAIT = .9;       // share of the time after which the cranes are gone

const place = ({ x, z, yaw }, u, v) => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The quarter turn of a rectangle that looks south most nearly: +z of the world is south */
export function southOf(yaw) {
  const all = [0, 1, 2, 3].map(q => yaw + q * Math.PI / 2);
  return all.reduce((a, b) => (Math.cos(b) > Math.cos(a) + 1e-9 ? b : a));
}

/** Storeys of a building: as its neighbours, a little higher */
function storeys(kind, near, long, draw) {
  if (kind === 'flats') return Math.round(clamp((near.flats > 2 ? near.high / STOREY.tower : 18) - 2 + 9 * draw, 12, near.most || 30));
  const most = long < 15 ? 4 : long < 26 ? 8 : 15;
  return Math.round(clamp(near.high / STOREY.frame + 5 * draw - 1, 2, most));
}

/** Where a crane stands beside a body, tied to its back, its front or one end, or null */
function mastBy(room, body) {
  const beside = [[0, -body.wide / 2 - TIED], [0, body.wide / 2 + TIED], [body.long / 2 + TIED, 0], [-body.long / 2 - TIED, 0]];
  for (const [u, v] of beside) {
    const [x, z] = place(body, u, v);
    const spot = { x, z, yaw: body.yaw, long: SIZE.crane[0], wide: SIZE.crane[1] };
    if (room.fits(spot, 1.2, 1.5)) return spot;
  }
  return null;
}

const under = (stage, kind) => {
  if (stage === 'piles') return 'heads';
  if (stage === 'foundation') return kind === 'house' ? 'pit' : 'raft';
  return null;
};

function finished(kind, body, floors, share, look) {
  const part = share >= WAIT ? 1 : grown(share);
  if (kind === 'plant') return { ...body, kind: 'hall', high: clamp(body.wide * .3, 6, 12), built: 1 + Math.min(2, Math.floor(part * 3)), look };
  return { ...body, kind: kind === 'flats' ? 'tower' : 'frame', floors, built: clamp(Math.round(part * floors), 1, floors), look };
}

/** Places over a part of the site, row by row from its back */
function* scan(plot, yaw) {
  const half = Math.hypot(plot.long, plot.wide) / 2;
  const [s, c, si, co] = [Math.sin(plot.yaw), Math.cos(plot.yaw), Math.sin(yaw), Math.cos(yaw)];
  for (let v = -half; v <= half; v += SCAN) {
    for (let u = -half; u <= half; u += SCAN) {
      const x = Math.round((plot.x + co * u + si * v) * 10) / 10;
      const z = Math.round((plot.z - si * u + co * v) * 10) / 10;
      const dx = x - plot.x;
      const dz = z - plot.z;
      if (Math.abs(c * dx - s * dz) <= plot.long / 2 && Math.abs(s * dx + c * dz) <= plot.wide / 2) yield [x, z];
    }
  }
}

/** A block stands in the light of another: before or behind it and nearer than half the height */
function shades(a, b) {
  const [s, c] = [Math.sin(a.yaw), Math.cos(a.yaw)];
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return Math.abs(c * dx - s * dz) < (a.long + b.long) / 2 && Math.abs(s * dx + c * dz) < (a.wide + b.wide) / 2 + Math.max(a.apart, b.apart);
}

function craneBy(room, body, made, { kind, area, seed, n, look }) {
  const mast = mastBy(room, body);
  if (!mast) return null;
  const type = area < DENSE || (kind === 'house' && hash(seed, 8, 48) < .5) ? LUFFING : LEVEL;
  // jibs of a site hang about the same way in the wind, a raised one is left where the work was
  const yaw = 2 * Math.PI * hash(seed, type === LEVEL ? 9 : 20 + n, 50) + .5 * hash(seed, n, 51);
  const reach = clamp(REACH[Math.floor(hash(seed, n, 49) * REACH.length)], body.long * .75, type === LUFFING ? 45 : 60);
  room.take(mast, .6);
  return { x: mast.x, z: mast.z, kind: 'crane', type, yaw, reach, high: craneHeight(made.built ? standing(made) : 0, n % 2), look };
}

/**
 * Buildings over one part of a site. plot: { x, z, yaw, long, wide }, area: square metres of its ground, share: of the time that has passed, most: how many at
 * most, blocks: the flats of all sites so far, ok(body): nothing else stands there. Answers rows
 */
export function bodiesOn(plot, { kind, room, near, area, share, seed, most, blocks, ok }) {
  const sizes = { flats: BLOCKS, house: HOUSES, plant: HALLS }[kind];
  const flats = kind === 'flats';
  const yaw = flats ? southOf(plot.yaw) : plot.yaw;
  const look = Math.floor(hash(seed, 7, 47) * 16);
  const round = blocks.filter(b => Math.hypot(b.x - plot.x, b.z - plot.z) < Math.hypot(plot.long, plot.wide) / 2 + SHADE);
  const out = [];
  let left = area * FILLS[kind];
  let n = 0;
  let waiting = 0; // short neighbours share a crane
  for (const [long, wide] of sizes.slice(flats ? Math.floor(3 * hash(seed, 5, 43)) : 0)) {
    for (const [x, z] of scan(plot, yaw)) {
      if (n >= most || long * wide > left) break;
      if (!room.open(x, z)) continue;
      const floors = storeys(kind, near, long, hash(seed, 6, 45) * .7 + hash(seed, n, 46) * .3);
      const body = { x, z, yaw, long, wide, apart: APART * floors * STOREY.tower };
      if ((flats && round.some(b => shades(b, body))) || !room.fits(body, CLEAR, EDGE) || !ok(body)) continue;
      const own = clamp(share + .1 * (hash(seed, n, 44) - .5), .01, .99);
      const stage = stageOf(own);
      const early = under(stage, kind);
      const made = early ? { ...body, kind: early, look } : finished(kind, body, floors, own, look);
      const tall = kind !== 'plant' && floors >= CRANED && stage !== 'earth' && stage !== 'piles' && own < WAIT;
      if (tall && (long > 50 || waiting++ % 2 === 0)) out.push(craneBy(room, body, made, { kind, area, seed, n, look }));
      room.take({ ...body, long: long + (flats ? 12 : 8), wide: wide + 4 }, 0);
      if (stage !== 'earth') out.push(made);
      if (flats) {
        blocks.push(body);
        round.push(body);
      }
      left -= long * wide;
      n++;
    }
  }
  return out.filter(Boolean);
}
