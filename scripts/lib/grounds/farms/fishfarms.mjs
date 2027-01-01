// A fish farm on land. MEASURED: its outline. ESTIMATED: which part of it is water: small ones are one pond, larger ones several with banks between them, on the coast of
// Jeju and Wando rows of round tanks under a net.
import { simple } from '../../../bake-grounds-playgrounds.mjs';
import { grow } from '../../../../public/grounds/golf/surface.js';
import { hash } from '../../../../public/nature/kit.js';
import { isFree } from '../clear.mjs';
import { trim } from '../playgrounds/place.mjs';
import { cellsOf } from '../plots/cells.mjs';
import { spots } from '../pits/plot.mjs';
import { area, centroid, smallestRect } from '../shapes.mjs';
import { frameOf, lookOf, put, rows, thing } from './lay.mjs';
import { regionOf } from './region.mjs';

const JEJU = 43e4;           // metres south of Seoul
const LARGE = 9000;          // square metres of the largest single pond
const LEAST = 110;
const INWARDS = 1.7;         // metres that a pond keeps from the outline of the farm: its bank reaches that far
const CORNERS = 14;
const EVEN = 2;              // metres the ground may fall under a pond
const flat = P => P.map(p => p.map(v => Math.round(v * 10) / 10));

const onTanks = (x, z) => z > JEJU || regionOf(x, z)?.name === '완도군';

/** Whether an outline can be dug: nothing stands on it, no road runs over it, it is level */
function digs(ring, plot, taken) {
  if (ring.length < 3 || Math.abs(area(ring)) < LEAST) return false;
  const all = [...spots(ring, { x: ring[0][0], z: ring[0][1] }, { step: 5, most: 400 }).map(p => [p.x, p.z]), ...grow(ring, 1.4)];
  if (all.some(([x, z]) => taken(x, z, true) || !isFree(x, z, .3))) return false;
  const h = plot.relief ? all.map(p => plot.relief.at(...p)).filter(Number.isFinite) : [0];
  return Math.max(...h) - Math.min(...h) < EVEN;
}

function orient(ring) { // grow() moves outwards when the area is positive
  return area(ring) < 0 ? [...ring].reverse() : ring;
}

function pondOf(ring, seed, k) {
  const [x, z] = centroid(ring).map(v => Math.round(v * 10) / 10);
  const size = Math.abs(area(ring));
  const wheels = size < 350 ? 0 : size < 1500 ? 1 : size < 4000 ? 2 : 3;
  const box = smallestRect(ring);
  return { kind: 'pond', x, z, yaw: 0, look: lookOf(seed, 1) & 7 | (hash(seed, k, 508) < .35 && box.wide < 45 ? 8 : 0), wheels, ring, w: box.long, d: box.wide };
}

export function ponds({ plot, near, taken, seed }) {
  const { ring } = plot;
  const [x, z] = centroid(ring);
  const things = [];
  if (onTanks(x, z)) {
    const box = smallestRect(ring);
    for (const n of [2, 1]) {
      things.push(...rows(plot, frameOf(ring, box, box.yaw), { wide: n * 10 + 1.4, gap: 4, lane: 5, least: 10, most: n > 1 ? 40 : 60 }, (a, b, long) => thing('tanks', a, b, box.yaw, { long: Math.max(10, Math.floor(long / 10) * 10), rows: n, look: lookOf(seed, 1) })));
    }
  } else {
    const box = smallestRect(ring);
    const world = P => orient(flat(P));
    const whole = trim(ring, near);
    const tries = [];
    if (Math.abs(area(ring)) <= LARGE && whole) tries.push([whole]);
    // small numbers, for the cuts
    const local = p => [p[0] - box.x, p[1] - box.z];
    const blocks = { buildings: near.buildings.map(P => P.map(local)), lines: near.lines.map(l => ({ ...l, a: local(l.a), b: local(l.b) })) };
    for (const size of [75, 42, 26]) tries.push(cellsOf(ring.map(local), blocks, { size, least: LEAST * 1.5, depth: 1 }).map(c => c.P.map(p => [p[0] + box.x, p[1] + box.z])));
    for (const list of tries) {
      const good = list.map(P => world(simple(grow(orient(P), -INWARDS), .5))).filter(P => P.length <= CORNERS + 4 && digs(P, plot, taken));
      if (!good.length) continue;
      things.push(...good.map((P, k) => pondOf(P, seed, k)));
      break;
    }
    plot.take(...things);
  }
  return things;
}

/** Hut and pump at the edge of the water, on ground that the pond leaves. all: places to look at */
export function besides({ plot, gate, seed }) {
  const { ring } = plot;
  const box = smallestRect(ring);
  const all = spots(ring, gate || { x: ring[0][0], z: ring[0][1] }, { step: 3, most: 700 });
  const out = [];
  for (const kind of ['feedhut', 'pump']) {
    const t = put(plot, all, [box.yaw, box.yaw + Math.PI / 2], (x, z, yaw) => thing(kind, x, z, yaw, { look: lookOf(seed, kind.length) }), { level: 1 });
    if (t) out.push(t);
  }
  return out;
}
