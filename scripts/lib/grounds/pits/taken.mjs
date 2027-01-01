// Where the game draws something else already: pitches and playgrounds with their fences (../barriers/drawn.mjs), landmarks, substations, ranches
// (../barriers/elsewhere.mjs), solar parks (many a full landfill is one), the great industrial complexes, water works and mills, workshops.
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../../../../public/grounds/format.js';
import { decodeBarrier } from '../../../../public/grounds/barriers/format.js';
import { AREAS } from '../../../../public/industry/places.js';
import { outlines } from '../../../../public/countryside/works/yards.js';
import { read as readSolar } from '../../../../public/nature/solar-parks.js';
import { createDrawn } from '../barriers/drawn.mjs';
import { createElsewhere } from '../barriers/elsewhere.mjs';
import { DIR } from '../pack.mjs';
import { fromSegment, inside } from '../shapes.mjs';

const DATA = new URL('../../../../public/data/', import.meta.url);
const SQUARE = 200;
const WORKSHOP = 25; // metres round the middle of a workshop

const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const json = name => JSON.parse(readFileSync(new URL(name, DATA)));

/** Things by the squares of the land their box touches: near(x, z) */
function bySquares(list, boxOf) {
  const squares = new Map();
  for (const e of list) {
    const [x0, z0, x1, z1] = boxOf(e);
    for (let i = Math.floor(x0 / SQUARE); i <= Math.floor(x1 / SQUARE); i++) {
      for (let j = Math.floor(z0 / SQUARE); j <= Math.floor(z1 / SQUARE); j++) {
        const k = i + ',' + j;
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push(e);
      }
    }
  }
  return (x, z) => squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || [];
}

const boxOfRing = (P, m = 0) => [0, 1].map(k => Math.min(...P.map(p => p[k])) - m).concat([0, 1].map(k => Math.max(...P.map(p => p[k])) + m));

function solarParks() {
  return readdirSync(new URL('solar/', DATA)).filter(name => name.endsWith('.bin')).flatMap(name => {
    const b = readFileSync(new URL('solar/' + name, DATA));
    return readSolar(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).map(rings => pairs([...rings[0]]));
  });
}

/** more: further outlines to stay off, [[x, z] ...] each */
export function createTaken(more = []) {
  const [drawn, elsewhere] = [createDrawn(), createElsewhere()];
  const rings = [...solarParks(), ...Object.values(AREAS).flat().map(pairs), ...outlines(json('country/works.json').works).map(pairs), ...more];
  const ringsNear = bySquares(rings, P => boxOfRing(P));
  const shops = json('country/workshops.json').works.map(([, x, z]) => ({ x, z }));
  const shopsNear = bySquares(shops, p => [p.x - WORKSHOP, p.z - WORKSHOP, p.x + WORKSHOP, p.z + WORKSHOP]);
  return (x, z) => drawn(x, z) || elsewhere(x, z) || (ringsNear(x, z).some(P => inside(x, z, P)) ? 'drawn' : null)
    || (shopsNear(x, z).some(p => Math.hypot(p.x - x, p.z - z) < WORKSHOP) ? 'workshop' : null);
}

/** Whether a wall or fence of the map (public/data/grounds/barriers_*.bin) runs within gap metres of a place */
export function createFenced() {
  const flat = JSON.parse(readFileSync(new URL('grounds/index.json', DATA))).groups.barriers;
  const lines = pairs(flat).flatMap(([gx, gz]) => decodeTile(readFileSync(DIR + '/' + tileName('barriers', gx, gz)))
    .map(row => decodeBarrier(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10).points));
  const near = bySquares(lines, P => boxOfRing(P, 5));
  return (x, z, gap = 2.5) => near(x, z).some(P => P.some((p, i) => i && fromSegment(x, z, P[i - 1], p) < gap));
}
