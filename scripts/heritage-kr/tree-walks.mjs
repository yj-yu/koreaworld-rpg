// KFS protected trees from the rendered tiles. Pair each with its township
// in the SGIS snapshot, not the nearest city. No polygon ships with the walk.
import assert from 'node:assert/strict';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { checkAccess } from '../tour-access/index.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
import { ORIGIN, toWorld } from './ground.mjs';
import { itineraries } from './tree-walk-selections.mjs';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function treeIndex(load, wanted) {
  const index = new Map();
  const { t, tile } = load('index');
  for (const key of t) {
    const [i, j] = key.split('_').map(Number);
    for (const [, dx, dz, , , , , species, label, rank] of load('t_' + key)) {
      if (rank !== -1) continue;
      const lat = +(ORIGIN.lat - (j * tile + dz) / ORIGIN.kz).toFixed(6);
      const lon = +(ORIGIN.lon + (i * tile + dx) / ORIGIN.kx).toFixed(6);
      const id = 't' + Math.round(lat * 1e6) + '-' + Math.round(lon * 1e6);
      if (!wanted.has(id)) continue;
      assert.ok(!index.has(id), 'Ambiguous tree ' + id);
      const [x, z] = toWorld(lat, lon);
      const title = label.slice(label.indexOf(' ') + 1) + ' ' + species;
      index.set(id, { id, label, title, lat, lon, x, z });
    }
  }
  return index;
}

// The chord is a screening distance only. A stream may cross it. Reject
// long water gaps, and separately check a dry approach from a mapped road.
function checkLeg(a, b) {
  const length = distance(a, b);
  assert.ok(length <= 500, 'Long walk to ' + b.title);
  const steps = Math.ceil(length / 10);
  let wet = 0;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const cover = lcAt(a.x + f * (b.x - a.x), a.z + f * (b.z - a.z));
    wet = [10, 13, 255].includes(cover) ? wet + 1 : 0;
    assert.ok(wet <= 3, 'Check crossing at ' + b.title);
  }
}

export function appendTreeWalks(walks, occupied, groups, load) {
  const areas = new Set(walks.map(w => w.area));
  const townAt = boundaryTowns();
  const trees = treeIndex(load, new Set(itineraries.flatMap(([, ...ids]) => ids)));
  for (const [area, ...ids] of itineraries) {
    assert.ok(!areas.has(area), 'Existing walk in ' + area);
    const stops = [];
    for (const id of ids) {
      const point = trees.get(id) ?? groups.get(area)?.find(p => p.id === id);
      assert.ok(point, area + ': missing ' + id);
      const { x, z, label, title, lat, lon } = point;
      const [province, county, town] = (townAt(x, z) || '').split('|');
      assert.equal(province + ' ' + county.split(' ')[0], area, title);
      if (label) {
        const prefix = county + ' ' + town;
        assert.ok(label === prefix || label.startsWith(prefix + ' '), label);
      }
      assert.ok(checkAccess(lat, lon).ok, 'No road approach at ' + title);
      assert.ok(stops.every(q => q.title !== title && distance(q, point) >= 105), title);
      if (stops.length) {
        assert.ok(distance(stops[0], point) <= 720, title);
        checkLeg(stops.at(-1), point);
      }
      stops.push(point);
    }
    assert.ok(stops.length >= 3 && stops.length <= 5 && stops.some(p => p.label), area);
    const x = stops.reduce((sum, p) => sum + p.x, 0) / stops.length;
    const z = stops.reduce((sum, p) => sum + p.z, 0) / stops.length;
    const r = Math.ceil(Math.max(...stops.map(p => distance(p, { x, z })))) + 165;
    assert.ok(occupied.every(q => distance(q, { x, z }) >= q.r + r + 240), area);
    const walk = { area, stops, x, z, r };
    walks.push(walk);
    occupied.push(walk);
    areas.add(area);
  }
}
