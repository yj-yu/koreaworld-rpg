// What the game and the other groups of grounds have on a campus and round it, read once for all of them
import { CAMPUSES } from '../../../../public/props/campus-data.js';
import { decodeMast } from '../../../../public/grounds/masts/format.js';
import { decodePitch } from '../../../../public/grounds/pitches/format.js';
import { outlineOf } from '../../../../public/grounds/pitches/taken.js';
import { decodePlayground } from '../../../../public/grounds/playgrounds/format.js';
import { decodeThing as decodePoint } from '../../../../public/grounds/points/format.js';
import { decodeThing as decodeStanding } from '../../../../public/grounds/standing/format.js';
import { clear } from '../../country/ground.mjs';
import { isWet, standing } from '../../country/town-ground.mjs';
import { cellOf, nearRail } from '../../korea-cells.mjs';
import { rows } from '../barriers/drawn.mjs';
import { createPlaces, outlines } from '../points/place.mjs';
import { inside } from '../shapes.mjs';
import { createSquares } from '../standing/squares.mjs';
import { BUILT, ROAD, SPORT, TAKEN, createRaster } from './raster.mjs';

export const WALLS = { school: 2.6, kindergarten: 1.6, university: 2.6, college: 2.6, hospital: 3, religious: 2 }; // metres kept free before the walls: doors, canopies and steps
const KAIST = { x: [33000, 35000], z: [132000, 134000] }; // the tiles of public/app-ext/campus-ground.js
const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const boxOf = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];

function* cells([x0, z0, x1, z1], more) {
  for (let i = Math.floor((x0 - more) / 500); i <= Math.floor((x1 + more) / 500); i++) for (let j = Math.floor((z0 - more) / 500); j <= Math.floor((z1 + more) / 500); j++) yield cellOf(i, j);
}

function squaresOf(list, boxed) {
  const squares = createSquares();
  for (const s of list) squares.put(s, ...boxed(s));
  return ([x0, z0, x1, z1]) => squares.near((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2);
}
const round = s => [s.x - s.r, s.z - s.r, s.x + s.r, s.z + s.r];

export function readAround() {
  const places = createPlaces();
  const pitches = squaresOf(rows('pitches', decodePitch).map(p => ({ ...p, ring: pairs(outlineOf(p)) })), p => boxOf(p.ring));
  const play = squaresOf(rows('playgrounds', decodePlayground), p => boxOf(p.ring));
  const others = squaresOf(outlines(), boxOf);
  const things = squaresOf([...rows('standing', decodeStanding), ...rows('points', decodePoint), ...rows('masts', decodeMast)], round);

  /** Why the game has the place itself, or null. x, z: its middle */
  function drawn(kind, x, z) {
    if (kind !== 'kindergarten' && CAMPUSES.some(c => inside(x, z, pairs(c.poly)))) return 'a campus of the game';
    if (x > KAIST.x[0] && x < KAIST.x[1] && z > KAIST.z[0] && z < KAIST.z[1] && /university|college/.test(kind)) return 'a campus of the game';
    return places.taken(x, z);
  }

  /** { raster, buildings, roads, pitches, play, gates } of a campus */
  function look({ kind, points }) {
    const raster = createRaster(points);
    const { box } = raster;
    const [near, middle] = [([a, b, c, d], m = 0) => a - m < box[2] && c + m > box[0] && b - m < box[3] && d + m > box[1], [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]];
    const [buildings, roads, seen] = [[], [], new Set()];
    for (const c of cells(box, 160)) {
      if (seen.has(c)) continue;
      seen.add(c);
      c.b.forEach((flat, i) => {
        const P = pairs(flat);
        if (near(boxOf(P), 40)) buildings.push({ P, type: c.bm[i]?.[0] ?? 0, high: c.bm[i]?.[1] ?? 9 });
      });
      for (const [half, flat, c2, bridge] of c.r) {
        if (bridge) continue;
        const P = pairs(flat);
        if (near(boxOf(P), 60)) roads.push({ P, half, c: c2 });
      }
    }
    for (const { P } of buildings) raster.polygon(P, WALLS[kind], BUILT);
    for (const { P, half, c } of roads) for (let i = 1; i < P.length; i++) raster.segment(P[i - 1], P[i], half + (c > 6 ? .5 : .9), ROAD);
    const own = { pitches: [...pitches(box)].filter(p => near(boxOf(p.ring))), play: [...play(box)].filter(p => near(boxOf(p.ring))) };
    for (const p of own.pitches) raster.polygon(p.ring, p.fence ? 2.6 : 1.4, SPORT);
    for (const p of own.play) raster.polygon(p.ring, 1.5, SPORT);
    for (const P of others(box)) raster.polygon(P, 1, TAKEN);
    const gates = [];
    for (const s of things(box)) {
      raster.disc(s.x, s.z, Math.min(s.r, 5) + .5, TAKEN);
      if (['leaves', 'slide', 'bar', 'chain'].includes(s.kind) && s.wide > 2.2) gates.push(s);
    }
    for (const [x, z, r] of standing(...middle, Math.max(box[2] - box[0], box[3] - box[1]) / 2 + 5)) raster.disc(x, z, r, TAKEN);
    for (const q of places.walls.near(...middle, Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + 3)) raster.segment([q.ax, q.az], [q.bx, q.bz], .7, TAKEN);
    return { raster, buildings: buildings.filter(b => b.P.some(p => inside(...p, points))), all: buildings, roads, ...own, gates };
  }
  /**
   * Whether a circle is free by the national tiles. Parked cars, shelters, village things, pitches and the outlines of other groups are not asked again:
   * they are squares of the raster, and asking for them here takes ten times as long
   */
  const open = (x, z, r) => !places.taken(x, z) && !places.clash(x, z, r) && !isWet(x, z) && !places.walls.near(x, z, r + .2).length && clear(x, z, r) && !nearRail([[x, z]], r + 4);
  /** The same for a rectangle: circles as wide as it is, one beside the other */
  function openRect(x, z, yaw, wide, deep) {
    const [long, r] = [Math.max(wide, deep), Math.min(wide, deep) / 2];
    const [ux, uz] = wide >= deep ? [Math.cos(yaw), -Math.sin(yaw)] : [Math.sin(yaw), Math.cos(yaw)];
    const n = Math.max(1, Math.ceil((long - 2 * r) / Math.max(1, 1.6 * r)));
    for (let i = 0; i <= n; i++) {
      const t = (i / n - .5) * (long - 2 * r);
      if (!open(x + ux * t, z + uz * t, r)) return false;
    }
    return true;
  }
  return { places, drawn, look, open, openRect };
}
