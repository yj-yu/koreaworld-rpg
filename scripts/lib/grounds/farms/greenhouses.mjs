// A greenhouse park filled with houses. MEASURED: its outline and the greenhouses that are buildings of the map: the game draws those, and here only the free ground is
// used, in line with them. ESTIMATED: of what kind the houses are, their rows, what is grown, what stands at their ends.
//   Where a park has none, wide fields have their rows across and narrow ones along, as public/props/greenhouses.js has it after satellite pictures.
import { COMMON, GAP, GLASS, LANE, LONGEST, SINGLE, SPAN } from '../../../../public/grounds/farms/standards.js';
import { CROPS } from '../../../../public/grounds/farms/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { area, inside, placer, smallestRect } from '../shapes.mjs';
import { blocks, frameOf, lookOf, put, rows, thing } from './lay.mjs';
import { cropOf, regionOf } from './region.mjs';

const ACROSS = 38;        // metres of width from which the rows of a park run across it
const LEAST = 12;         // metres of the shortest house
const LARGE = { glass: 9000, multi: 3500 }; // square metres from which a park may have them
const SHARE = { glass: .1, multi: .3 };     // and how many then do
const EVERY = 5;          // houses to one that is shorter, with something at its end
const PICKED = .3;        // share of the strawberry farms by a road where one may pick
const YARD = { gear: 6.8, stall: 9 }; // metres that such a house is shorter

const pick = (shares, q) => {
  let left = q * shares.reduce((a, b) => a + b, 0);
  return Math.max(0, shares.findIndex(s => (left -= s) < 0));
};

/** The yaw of long buildings that stand in the park already, or null */
function lineOf(ring, buildings) {
  let best = null;
  for (const P of buildings) {
    const box = smallestRect(P);
    if (!box || !inside(box.x, box.z, ring) || box.long < 20 || box.long < box.wide * 2.5) continue;
    if (!best || box.long > best.long) best = box;
  }
  return best?.yaw ?? null;
}

export function greenhouses({ plot, buildings, built, gate, seed }) {
  const { ring } = plot;
  const box = smallestRect(ring);
  const size = Math.abs(area(ring));
  const free = size * (1 - built);
  const crop = cropOf(regionOf(box.x, box.z)?.name, seed);
  const own = lineOf(ring, buildings);
  const yaw = own ?? (box.wide > ACROSS ? (box.yaw + Math.PI / 2) % Math.PI : box.yaw);
  const frame = frameOf(ring, box, yaw);
  const look = lookOf(seed, 1);
  const out = [];
  const q = hash(seed, 2, 504);
  const kind = own !== null || built > .15 ? 'tunnel' : free > LARGE.glass && q < SHARE.glass ? 'glass' : free > LARGE.multi && q < SHARE.multi ? 'multi' : 'tunnel';
  if (kind === 'glass') {
    const sizes = [[60, 48], [60, 32], [40, 32], [40, 20], [24, 20]].map(([l, w]) => [l, Math.round(w / GLASS.span) * GLASS.span]);
    out.push(...blocks(plot, frame, sizes, LANE + 2, (x, z, long, wide) => thing('glass', x, z, yaw, { long, wide, crop, look })));
  } else if (kind === 'multi') {
    const std = hash(seed, 3, 504) < .6 ? 0 : 1;
    const sizes = [60, 45, 30].flatMap(l => [6, 5, 4, 3, 2].map(n => [l, n * SPAN]));
    out.push(...blocks(plot, frame, sizes, LANE, (x, z, long, wide) => thing('multi', x, z, yaw, { long, spans: wide / SPAN, std, crop, look })));
  }
  if (kind !== 'glass') {
    const std = pick(COMMON, hash(seed, 4, 504));
    const single = rows(plot, frame, { wide: SINGLE[std].w, gap: GAP, lane: LANE, least: LEAST, most: LONGEST }, (x, z, long) => {
      const old = hash(Math.round(x), Math.round(z), 505);
      // a film lasts some years, so neighbours differ now and then; a house in fifteen is empty
      return thing('tunnel', x, z, yaw, { long, std, crop: old < .07 ? 0 : crop, look: old > .85 ? (look ^ 3) & 15 : look });
    });
    out.push(...single);
  }
  if (!out.length) return { things: out, kind };
  out.push(...atEnds(plot, out, { gate, seed, crop, box }));
  return { things: out, kind, crop: CROPS[crop] };
}

/** Water, heat, crates and rolls at the ends of some houses: those are shortened, so that there is room */
function atEnds(plot, houses, { gate, seed, crop, box }) {
  const things = [];
  const from = gate || box;
  const line = houses.filter(h => h.long > 26).map(h => ({ h, d: Math.hypot(h.x - from.x, h.z - from.z) })).sort((a, b) => a.d - b.d || a.h.x - b.h.x || a.h.z - b.h.z);
  const heated = !['none', 'lettuce', 'watermelon', 'seedlings'].includes(CROPS[crop]);
  for (let i = 0; i < line.length; i += EVERY) {
    const { h } = line[i];
    const at = placer(h);
    const ends = [-1, 1].map(e => ({ e, p: at(e * h.w / 2, 0) })).sort((a, b) => Math.hypot(a.p[0] - from.x, a.p[1] - from.z) - Math.hypot(b.p[0] - from.x, b.p[1] - from.z));
    const { e } = ends[0];
    const k = i / EVERY;
    const picking = k === 0 && CROPS[crop] === 'strawberry' && gate && gate.d < 14 && hash(seed, 5, 504) < PICKED;
    if (h.kind === 'tunnel') { // the house itself gives way
      const cut = picking ? YARD.stall : YARD.gear;
      h.long = Math.round((h.long - cut) * 10) / 10;
      h.w = h.long;
      [h.x, h.z] = at(-e * cut / 2, 0);
    }
    const now = placer(h);
    const spot = (u, v) => [{ x: now(e * (h.w / 2 + u), v)[0], z: now(e * (h.w / 2 + u), v)[1] }];
    const list = picking ? [['stall', 4.8, 0, 0]] : [
      ...(k % 2 === 0 ? [['tank', 2.6, h.d / 2 - 1.5, 0]] : []),
      ...(heated && k % 2 === 0 ? [['heater', 3.9, -h.d / 2 + 1.5, 0]] : []),
      ...(k % 2 === 1 ? [['crates', 2.1, h.d / 2 - 1.8, Math.PI / 2], ['rolls', 3.1, -h.d / 2 + 1, 0]] : []),
    ];
    for (const [kind, u, v, turn] of list) {
      const t = put(plot, spot(u, v), [h.yaw + turn], (x, z, yaw) => thing(kind, x, z, yaw, { look: lookOf(seed + k, u * 10) }), { margin: 0, level: 1.2 });
      if (t) things.push(t);
    }
  }
  return things;
}
