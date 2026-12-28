// What stands in a quarry. MEASURED: its outline, where its ground is steep, level and bare. ESTIMATED: the rest, in the usual order of such a place: the
// weighbridge at the way in, behind it the plant with its heaps, lorries and loaders between them, the rock face where the ground rises.
import { CELL, HEAP, KINDS, ROUND } from '../../../../public/grounds/pits/format.js';
import { DECK } from '../../../../public/grounds/pits/plant.js';
import { hash } from '../../../../public/nature/kit.js';
import { lcAt } from '../../korea-landcover.mjs';
import { xz } from '../../korea-cells.mjs';
import { gridOver } from '../clear.mjs';
import { area, inside, placer } from '../shapes.mjs';
import { maker, spots } from './plot.mjs';

const STEEP = .5;          // metres of rise for each metre from which bare ground is a face
const BARE = new Set([0, 12]); // land cover without plants: built up and bare
const TREES = 1;
const WATER = 13;
const PLANT = [3.5, 5.5];  // metres of fall over the whole plant, first the level places
const { PI } = Math;
// districts known for granite cut in blocks: [name, longitude, latitude, metres]. From the sources of public/countryside/workshops/stone.js
const GRANITE = [['익산 황등', 126.95, 36, 9000], ['포천', 127.25, 37.95, 17000], ['거창', 127.93, 35.7, 16000], ['보령 웅천', 126.6, 36.22, 9000]].map(([, lon, lat, r]) => [...xz(lon, lat), r]);

export const thing = maker(KINDS);

/** Squares of steep bare ground on the grid of the heights, those that are part of a block of two by two: a single row would stand there like a comb */
export function facesOf(ring, relief, free) {
  const [xs, zs] = [0, 1].map(k => ring.map(p => p[k] / CELL));
  const steep = new Map();
  for (let i = Math.floor(Math.min(...xs)); i <= Math.max(...xs); i++) {
    for (let j = Math.floor(Math.min(...zs)); j <= Math.max(...zs); j++) {
      const [x, z] = [(i + .5) * CELL, (j + .5) * CELL];
      if (!inside(x, z, ring) || !BARE.has(lcAt(x, z)) || !(Math.hypot(...relief.slope(x, z)) >= STEEP)) continue;
      if ([...gridOver({ long: CELL, wide: CELL }, 5)].every(([u, v]) => free(x + u, z + v))) steep.set(i + ',' + j, { i, j, x, z });
    }
  }
  const has = (i, j) => steep.has(i + ',' + j);
  const block = ({ i, j }) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => has(i + a, j) && has(i, j + b) && has(i + a, j + b));
  const kept = new Map([...steep].filter(([, q]) => block(q)));
  return [...kept.values()].map(({ i, j, x, z }) => ({
    ...thing('face', x, z, 0), look: Math.floor(hash(Math.round(ring[0][0]), Math.round(ring[0][1]), 5) * 4), // one rock for the whole quarry
    open: ROUND.reduce((s, [a, b], k) => s + (kept.has((i + a) + ',' + (j + b)) ? 0 : 1 << k), 0),
  }));
}

/** The plant in its own frame, u the way the stone goes: crusher, screens, belts out to the heaps. sizes: radii of the heaps */
function plantOf(sizes) {
  const list = [
    { kind: 'crusher', u: -27.6, v: 0 },
    { kind: 'belt', u: -12.6, v: -2.9, turn: 0, long: 16.5, low: 1.2, high: DECK + .5 },
    { kind: 'screen', u: 0, v: 0 },
  ];
  // out of the screens to the front and both sides
  [[1, 0], [0, 1], [0, -1]].forEach(([a, b], k) => {
    const size = sizes[k];
    const long = 15 + 2 * k;
    const from = a ? 4.5 : 5.5; // beside the frame of the screens
    const mid = from + long / 2;
    list.push({ kind: 'belt', u: a * mid, v: b * mid, turn: Math.atan2(-b, a), long, low: 1.4, high: size * HEAP + 1.1 });
    list.push({ kind: 'heap', u: a * (from + long + .4), v: b * (from + long + .4), turn: 0, size, look: k });
  });
  return list;
}

const set = (list, base, seed) => {
  const at = placer(base);
  return list.map(({ u, v, turn = 0, look, ...rest }, i) => thing(rest.kind, ...at(u, v), base.yaw + turn, { ...rest, look: look ?? Math.floor(hash(seed, i, 61) * 16) }));
};

/** Free of the game and of all else. The parts of a plant may touch each other, so they are not compared */
function placePlant(plot, near, sizes, seed) {
  const list = plantOf(sizes);
  for (const level of PLANT) {
    for (const p of near) {
      if (!plot.open(p.x, p.z)) continue;
      for (let k = 0; k < 8; k++) {
        const base = { x: p.x, z: p.z, yaw: k * PI / 4 };
        if (plot.fall({ ...base, w: 56, d: 44 }) > level) continue;
        const parts = set(list, base, seed);
        if (parts.every(b => plot.clear(b, .5)) && parts.every(b => plot.fall(b) < 2.6)) return { parts, base };
      }
    }
  }
  return null;
}

/** The first of the places where a thing has room. turns: how many ways it is tried */
export function first(plot, near, make, { level = 1, margin = .5, turns = 4, yaw = 0, from = 0 } = {}) {
  for (const p of near) {
    if (p.d < from || !plot.open(p.x, p.z)) continue;
    for (let k = 0; k < turns; k++) {
      const t = make(p, yaw + k * PI / turns);
      if (!plot.fits([t], { level, margin })) continue;
      plot.take(t);
      return t;
    }
  }
  return null;
}

/** Weighbridge and hut beside the way in */
export function entrance(plot, near, gate, seed) {
  const yaw = Math.atan2(gate.nx, gate.nz); // v runs inwards
  for (const p of near) {
    if (p.d > 140) break;
    for (const turn of [0, PI / 2]) {
      const at = placer({ x: p.x, z: p.z, yaw: yaw + turn });
      const parts = [thing('scale', p.x, p.z, yaw + turn), thing('hut', ...at(4.4, 0), yaw + turn - PI / 2, { look: seed % 16 })];
      if (!plot.fits(parts, { level: 1.3 })) continue;
      plot.take(...parts);
      return parts;
    }
  }
  return [];
}

export function quarry({ plot, gate, seed }) {
  const { ring, relief } = plot;
  const size = Math.abs(area(ring));
  const out = facesOf(ring, relief, plot.open);
  plot.take(...out);
  const from = gate || { x: ring[0][0], z: ring[0][1] };
  const bare = p => lcAt(p.x, p.z) !== TREES && lcAt(p.x, p.z) !== WATER && Math.hypot(...relief.slope(p.x, p.z)) < .22;
  const near = spots(ring, from, { step: 12, most: 900 }).filter(bare);
  if (!near.length) return out;
  if (gate && size > 1e4) out.push(...entrance(plot, near, gate, seed));
  const granite = GRANITE.some(([x, z, r]) => Math.hypot(x - ring[0][0], z - ring[0][1]) < r);
  let middle = near[Math.min(near.length - 1, 12)];
  if (granite) {
    const rows = Math.min(14, 3 + Math.floor(size / 9000));
    for (let k = 0; k < rows; k++) {
      const t = first(plot, near, (p, yaw) => thing('blocks', p.x, p.z, yaw, { look: seed % 2 }), { from: 20, turns: 2, yaw: seed % 7 });
      if (t && !k) middle = t;
      if (t) out.push(t);
    }
  } else {
    const plants = size > 4e5 ? 2 : 1;
    for (let k = 0; k < plants; k++) {
      const made = placePlant(plot, near.filter(p => p.d > 30), [8, 7, 6].map(r => r + (seed >> k) % 3 * .5), seed + k);
      if (!made) break;
      plot.take(...made.parts);
      out.push(...made.parts);
      if (!k) middle = made.base;
    }
  }
  const round = near.map(p => ({ ...p, d: Math.hypot(p.x - middle.x, p.z - middle.z) })).sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);
  const add = (n, make, how) => {
    for (let k = 0; k < n; k++) {
      const t = first(plot, round, (p, yaw) => make(p, yaw, k), how);
      if (t) out.push(t);
    }
  };
  const some = (most, each) => Math.min(most, 1 + Math.floor(size / each));
  add(granite ? 1 : some(10, 2e4), (p, _, k) => thing('heap', p.x, p.z, 0, { size: 4 + hash(seed, k, 62) * 5, look: granite ? 3 : Math.floor(hash(seed, k, 63) * 4) }), { level: 2.6, turns: 1 });
  add(some(3, 9e4), (p, yaw) => thing('loader', p.x, p.z, yaw), { yaw: seed % 5, turns: 6 });
  add(some(5, 5e4), (p, yaw, k) => thing('dumper', p.x, p.z, yaw, { look: Math.floor(hash(seed, k, 64) * 16) }), { yaw: seed % 6, turns: 6 });
  add(some(3, 8e4), p => thing('cannon', p.x, p.z, hash(seed, 1, 65) * 6), { turns: 1 });
  return out;
}
