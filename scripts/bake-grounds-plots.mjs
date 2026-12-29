// The mapped allotments, gardens, flowerbeds, vineyards and plant nurseries outside Seoul -> public/data/grounds/plots_*.bin (rows: public/grounds/plots/format.js)
//   MEASURED: outlines, kind and the type of some gardens (OpenStreetMap through Overture, ODbL).
//   ESTIMATED: everything inside them. Rows run along the long side of a plot; nothing lies outside the outline or on a building, road, footpath or rail.
//   node scripts/bake-grounds-plots.mjs [--check]
import { pathToFileURL } from 'node:url';
import { hash } from '../public/nature/kit.js';
import { toSteps } from '../public/grounds/golf/format.js';
import { KINDS, PITCH, encode, yawOf } from '../public/grounds/plots/format.js';
import { SHADED } from '../public/grounds/plots/nursery.js';
import { SMALL_PARKS } from '../public/props/small-parks-data.js';
import { cellOf } from './lib/korea-cells.mjs';
import { createDrawn } from './lib/grounds/barriers/drawn.mjs';
import { createElsewhere } from './lib/grounds/barriers/elsewhere.mjs';
import { writeGroup } from './lib/grounds/pack.mjs';
import { settingOf } from './lib/grounds/playgrounds/place.mjs';
import { cellsOf } from './lib/grounds/plots/cells.mjs';
import { formOf, layGarden, layGear } from './lib/grounds/plots/garden.mjs';
import { patches } from './lib/grounds/plots/patches.mjs';
import { createRoom } from './lib/grounds/plots/room.mjs';
import { area, centroid, inside, smallestRect } from './lib/grounds/shapes.mjs';
import { readGrounds } from './lib/grounds/source.mjs';

const LEAST = { garden: 25, flowerbed: 3, allotments: 20, vineyard: 60, plant_nursery: 60 }; // square metres
const LAWN = 5000;   // square metres up to which a garden gets grass of its own; that of a larger one is painted on the ground
const ORDER = ['flowerbed', 'allotments', 'vineyard', 'plant_nursery', 'garden']; // the special ones first, a garden round them is laid out about them
const SQUARE = 500;

const dm = v => Math.round(v * 10) / 10;

/** Outlines that were laid out already, by squares of the land */
function createKept() {
  const squares = new Map();
  const cells = P => {
    const [xs, zs] = [0, 1].map(k => P.map(p => Math.floor(p[k] / SQUARE)));
    const out = [];
    for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let j = Math.min(...zs); j <= Math.max(...zs); j++) out.push(i + ',' + j);
    return out;
  };
  return {
    add: P => cells(P).forEach(k => squares.set(k, [...(squares.get(k) || []), P])),
    near: P => [...new Set(cells(P).flatMap(k => squares.get(k) || []))],
  };
}

const parks = createKept();
for (const [x, z, , , , ring] of SMALL_PARKS) parks.add(Array.from({ length: ring.length / 2 }, (_, i) => [x + ring[2 * i] / 10, z + ring[2 * i + 1] / 10]));

/** Why a plot is not laid out, or null */
function whyNot({ kind, tags, points }, [x, z], elsewhere) {
  if (cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul) return 'in tiles of Seoul';
  if (tags['garden:type'] === 'roof_garden') return 'on a roof';
  if (Math.abs(area(points)) < LEAST[kind]) return 'too small';
  if (parks.near(points).some(P => inside(x, z, P))) return 'in a small park of the game';
  return elsewhere(x, z, false, kind === 'garden' ? points : undefined);
}

const LAY = {
  allotments(room, size, plot) {
    const gear = layGear(room, plot.local, plot);
    return [...gear, ...patches(room, size, { pitch: PITCH.beds, target: 6, most: 8 }).map(p => ({ kind: 'beds', yaw: 0, look: 0, ...p }))];
  },
  vineyard(room, size, { seed }) {
    const draw = hash(seed, 1, 161);
    const look = draw < .5 ? 0 : draw < .85 ? 1 : 2;
    return patches(room, size, { pitch: PITCH.vines, target: 11.5, most: 2, short: 4 }).map(p => ({ kind: 'vines', yaw: 0, look, ...p }));
  },
  plant_nursery(room, size, { seed }) {
    return patches(room, size, { pitch: PITCH.nursery, target: 9, most: 6, short: 3 }).map(p => {
      const block = hash(seed + Math.floor(p.u / 20), Math.floor(p.v / 15), 162);
      return { kind: 'nursery', yaw: 0, look: p.rows > 2 && block < .25 ? SHADED : Math.floor(block * 97) % SHADED, ...p };
    });
  },
  flowerbed: (room, size, { local, area: metres, seed, blocks }) => cellsOf(local, blocks, { size: metres > 60 ? 7.5 : 9, least: 1.2 })
    .map(({ P, edges }) => ({ kind: 'flowers', ring: P, kerb: edges, look: Math.floor(hash(seed, 1, 163) * 12) })),
  garden(room, size, plot) {
    const items = layGarden(room, size, plot.form, plot);
    if (plot.area > LAWN || plot.form === 'kitchen') return items;
    const grass = cellsOf(plot.local, plot.blocks, { size: 11, least: 3 }).filter(({ P }) => !plot.inner.some(R => inside(...centroid(P), R)));
    return [...grass.map(({ P }) => ({ kind: 'lawn', ring: P, look: Math.floor(hash(plot.seed, 2, 163) * 4) })), ...items];
  },
};

const corners = ({ u, v, long, wide }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [u + a * long / 2, v + b * wide / 2]);

/** A thing in the frame of the plot as a site of the world */
function toWorld(item, room) {
  const { at, world } = room;
  // a flower bed of a garden is a rectangle: its outline with a kerb on every side
  const ring = item.ring || (item.kind === 'flowers' && corners({ ...item, u: 0, v: 0 }).map(([a, b]) => {
    const [s, c] = [Math.sin(item.yaw), Math.cos(item.yaw)];
    return [item.u + c * a + s * b, item.v - s * a + c * b];
  }));
  const [u, v] = ring ? centroid(ring) : [item.u, item.v];
  const [x, z] = world(u, v).map(dm);
  return { ...item, kerb: item.ring ? item.kerb : 15, x, z, yaw: at.yaw + (item.ring ? 0 : item.yaw), ring: ring && ring.map(p => world(...p)) };
}

export function plan() {
  const { items, source, release } = readGrounds('plots');
  const [elsewhere, drawn, kept] = [createElsewhere(), createDrawn(), createKept()];
  const left = {};
  const plots = Object.fromEntries(ORDER.map(k => [k, 0]));
  const out = [];
  let things = 0;
  const miss = why => { left[why] = (left[why] || 0) + 1; };
  const sorted = items.map(s => ({ ...s, size: Math.abs(area(s.points)) })).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.size - b.size || (a.id < b.id ? -1 : 1));
  for (const plot of sorted) {
    const middle = centroid(plot.points);
    const why = whyNot(plot, middle, elsewhere);
    if (why) {
      miss(why);
      continue;
    }
    const others = kept.near(plot.points);
    if (others.some(P => inside(...middle, P) && Math.abs(area(P)) > plot.size * .5)) {
      miss('mapped twice');
      continue;
    }
    const box = smallestRect(plot.points);
    const at = { x: dm(box.x), z: dm(box.z), yaw: yawOf(toSteps(box.yaw)) };
    const room = createRoom(plot.points, at, others, drawn);
    const local = plot.points.map(room.local);
    const blocks = {
      buildings: [...room.near.buildings, ...(plot.kind === 'garden' ? [] : others)].map(P => P.map(room.local)),
      lines: room.near.lines.map(l => ({ ...l, a: room.local(l.a), b: room.local(l.b) })),
    };
    const seed = Math.floor(hash(Math.round(box.x), Math.round(box.z), 164) * 1e6);
    const form = plot.kind === 'garden' ? formOf(plot.tags, settingOf(...middle)) : null;
    const laid = LAY[plot.kind](room, box, { local, blocks, area: plot.size, seed, form, inner: others.map(P => P.map(room.local)) });
    if (!laid.length) {
      miss(plot.kind + ' without room');
      continue;
    }
    kept.add(plot.points);
    plots[plot.kind]++;
    for (const item of laid.map(q => toWorld(q, room))) {
      // a large garden can have a landmark, pitch or playground in it
      if (elsewhere(item.x, item.z) || [[item.x, item.z], ...(item.ring || [])].some(p => drawn(...p))) things++;
      else out.push(item);
    }
  }
  return { items: out, plots, left, things, mapped: items.length, meta: { source, release } };
}

export function bake({ check = false } = {}) {
  const { items, meta, ...rest } = plan();
  return { ...writeGroup('plots', items.map(p => ({ x: p.x, z: p.z, row: encode(p) })), meta, { check }), items, ...rest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const { items, plots, left, things, mapped, tiles, bytes, differ } = bake({ check });
  console.log(`[plots] ${Object.values(plots).reduce((a, b) => a + b)} of ${mapped} plots`, plots, 'left out', left, `and ${things} things in them where the game draws something else`);
  console.log('sites', Object.fromEntries(KINDS.map(k => [k, items.filter(p => p.kind === k).length])), `${tiles} tiles, ${bytes} bytes, ${differ.length} files ${check ? 'differ' : 'written'}`);
  if (check && differ.length) throw Error('run node scripts/bake-grounds-plots.mjs');
}
