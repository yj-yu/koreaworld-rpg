// The sports pitches and playgrounds of the other groups (public/data/grounds/pitches_*.bin, playgrounds_*.bin). No wall or fence of the map runs across
// their surface, and none is doubled where the game puts a fence round them already.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { TILE, decodeTile, tileName } from '../../../../public/grounds/format.js';
import { decodePitch } from '../../../../public/grounds/pitches/format.js';
import { outlineOf } from '../../../../public/grounds/pitches/taken.js';
import { decodePlayground } from '../../../../public/grounds/playgrounds/format.js';
import { DIR } from '../pack.mjs';
import { fromSegment, inside } from '../shapes.mjs';

const BESIDE = 2.5; // metres round a ground with a fence of its own: the outlines of the map are not nearer to the truth than that
const EDGE = 1;     // metres from its edge at which a wall counts as on the surface of one without
const SQUARE = 200;

const pairs = flat => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);

/** Everything another group has written, decoded */
export function rows(group, decode, dir = DIR) {
  const list = JSON.parse(readFileSync(path.join(dir, 'index.json'))).groups[group] || [];
  return pairs(list).flatMap(([gx, gz]) => {
    const file = path.join(dir, tileName(group, gx, gz));
    if (!existsSync(file)) throw new Error('missing ' + file);
    return decodeTile(readFileSync(file)).map(row => decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
  });
}

const toEdge = (x, z, ring) => Math.min(...ring.map((p, i) => fromSegment(x, z, ring.at(i - 1), p)));

/** at(x, z): 'pitch', 'playground' or null. grounds: [{ why, fence, ring }], for the test */
export function createDrawn(grounds = read()) {
  const squares = new Map();
  for (const g of grounds) {
    const [xs, zs] = [0, 1].map(k => g.ring.map(p => p[k]));
    for (let i = Math.floor((Math.min(...xs) - BESIDE) / SQUARE); i <= Math.floor((Math.max(...xs) + BESIDE) / SQUARE); i++) {
      for (let j = Math.floor((Math.min(...zs) - BESIDE) / SQUARE); j <= Math.floor((Math.max(...zs) + BESIDE) / SQUARE); j++) {
        const k = i + ',' + j;
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push(g);
      }
    }
  }
  return (x, z) => {
    for (const { why, fence, ring } of squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || []) {
      const within = inside(x, z, ring);
      if (fence ? within || toEdge(x, z, ring) < BESIDE : within && toEdge(x, z, ring) > EDGE) return why;
    }
    return null;
  };
}

function read(dir = DIR) {
  return [
    ...rows('pitches', decodePitch, dir).map(p => ({ why: 'pitch', fence: p.fence > 0, ring: pairs(outlineOf(p)) })),
    ...rows('playgrounds', decodePlayground, dir).map(p => ({ why: 'playground', fence: !!p.fence, ring: p.ring })),
  ];
}
