// Ground for beds and enclosures: the free ground of the retreats, and what OpenStreetMap knows beyond the road tiles of the game (data/gardens/osm.json):
// footpaths, water, car parks and the outlines of the zoos. And which ground bears the trees of the game.
import fs from 'node:fs';
import { toWorld } from '../../heritage-kr/ground.mjs';
import { inPoly, segD } from '../korea-cells.mjs';
import { lcAt } from '../korea-landcover.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../../../' + f, import.meta.url), 'utf8'));
const OPEN = new Set([0, 2, 12]); // built-up ground, grass, bare soil
const FIELD = 11;
const LOT = 42; // metres round the mark of a car park; the tiles do not give its outline
const EDGE = 1; // metres between a bed and a path
const RIM = [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]];

const { places: MAPS } = read('data/gardens/osm.json');
export const CLEARINGS = 'public/data/landmark-tree-clear.json';
/** Notes of the clearings that scripts/bake-gardens.mjs keeps in CLEARINGS */
export const OURS = /^(?:주제원|방사장) /;
const CELL = 250;
const cell = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
const others = new Map(); // cell -> clearings that reach into it
for (const [lat, lon, r, note] of read(CLEARINGS).circles) {
  if (OURS.test(note)) continue;
  const [x, z] = toWorld(lat, lon);
  for (let a = x - r; a < x + r + CELL; a += CELL) for (let b = z - r; b < z + r + CELL; b += CELL) {
    const key = cell(a, b);
    if (!others.has(key)) others.set(key, []);
    others.get(key).push({ x, z, r });
  }
}

/** Whether no tree of the game stands within r metres of (x, z), without a clearing of ours */
export const treeless = (x, z, r) => RIM.every(([u, v]) => OPEN.has(lcAt(x + u * r, z + v * r))) || (others.get(cell(x, z)) || []).some(g => Math.hypot(g.x - x, g.z - z) + r <= g.r + 1);
export const field = (x, z) => lcAt(x, z) === FIELD;

const near = (P, x, z, from) => {
  let d = Infinity;
  for (let i = from; i + 3 < P.length; i += 2) d = Math.min(d, segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]));
  return d;
};

/** Lines of points from index `from` on, each with its box: within(x, z, r, hit) asks only those whose box comes that near */
function lines(list, from) {
  const boxed = list.map(P => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = from; i + 1 < P.length; i += 2) box.splice(0, 4, Math.min(box[0], P[i]), Math.min(box[1], P[i + 1]), Math.max(box[2], P[i]), Math.max(box[3], P[i + 1]));
    return { P, box };
  });
  return (x, z, r, hit) => boxed.some(({ P, box: [x0, z0, x1, z1] }) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r && hit(P));
}

/** The map round a place: named(name) -> [x, z], fits(x, z, r), inZoo(x, z, r) */
export function mapOf(name) {
  const { names, zoo, lots, ways, water } = MAPS[name];
  const paths = lines(ways, 1);
  const lakes = lines(water, 0);
  return {
    named(what) { const hit = names.find(([n]) => n === what); return hit && [hit[1], hit[2]]; },
    fits: (x, z, r) => lots.every(([a, b]) => Math.hypot(a - x, b - z) > LOT + r) && !paths(x, z, r + 12, P => near(P, x, z, 1) <= P[0] + r + EDGE) && !lakes(x, z, r, P => inPoly(x, z, P) || near(P, x, z, 0) <= r),
    hasZoo: zoo.length > 0,
    inZoo: (x, z, r) => zoo.some(P => inPoly(x, z, P) && near(P, x, z, 0) > r * .7),
  };
}
