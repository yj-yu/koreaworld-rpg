// Offline geographic audit of linked itineraries. No boundary or terrain
// data is included in the browser's outing packs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { provinces } from '../../public/journey/regional-pass/outings-data.js';
import { xz } from '../lib/korea-cells.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
import { districtKey } from '../regional-relay/geography.mjs';
import { areaIndex } from '../regional-services/areas.mjs';
import { checkAccess } from '../tour-access/index.mjs';

const root = new URL('../../', import.meta.url);
const bytes = path => readFileSync(new URL(path, root));
const { districts } = JSON.parse(gunzipSync(bytes('data/places/regional-areas.json.gz')));
const areas = areaIndex(districts);
const borders = new Map();
for (const [, label, polygons] of districts) {
  const key = districtKey(label);
  if (!key) continue;
  if (!borders.has(key)) borders.set(key, []);
  for (const polygon of polygons) borders.get(key).push(polygon[0]);
}

// SGIS rings store delta pairs in microdegrees. Require a common edge,
// not just a shared corner. Do not retain a national graph of vertices.
function* edges(town) {
  for (const ring of borders.get(town)) {
    let x = 0, y = 0, last;
    for (let i = 0; i < ring.length; i += 2) {
      x += ring[i];
      y += ring[i+1];
      const next = x + ',' + y;
      if (last && last !== next) yield last < next ? last + '/' + next : next + '/' + last;
      last = next;
    }
  }
}

function neighbours(a, b) {
  const boundary = new Set(edges(a));
  for (const edge of edges(b)) if (boundary.has(edge)) return true;
  return false;
}

// This is a straight-line screen, not a road routing claim. Allow short
// stream crossings but reject long stretches of water or unknown terrain.
function leg([x,z], [u,v], limit, id) {
  const metres = Math.hypot(u-x, v-z);
  assert(metres > 300 && metres <= limit, id + ' segment ' + metres);
  const steps = Math.ceil(metres / 40);
  let gap = 0;
  for (let i = 0; i <= steps; i++) {
    const c = lcAt(x + (u-x)*i/steps, z + (v-z)*i/steps);
    gap = c === 10 || c === 13 || c === 255 ? gap+1 : 0;
    assert(gap < 6, id + ' consecutive wet or unknown samples');
  }
  return metres;
}

const towns = new Set();
let count = 0, farthest = 0, longest = 0;
for (const {id: region, ko} of provinces) {
  const rows = JSON.parse(bytes('public/journey/regional-pass/outings/' + region + '.json'));
  for (const [id,,labels,stops] of rows) {
    if (!id.startsWith(region + '-pair-')) continue;
    const pair = labels.map(([name]) => ko + ' ' + name);
    assert(neighbours(...pair), id + ' has no shared boundary');
    pair.forEach(name => towns.add(name));
    const points = stops.map(([name,,lat,lon],i) => {
      const point = xz(lon,lat);
      assert.equal(districtKey(areas.names[areas.at(...point)]), pair[i >> 1], id + ' ' + name);
      const road = checkAccess(lat,lon);
      assert(road.ok, id + ' ' + name + ' ' + road.reason);
      farthest = Math.max(farthest,road.distanceM);
      return point;
    });
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += leg(points[i-1],points[i],i === 2 ? 32000 : 5000,id);
    }
    assert(total <= 42000, id + ' route length');
    longest = Math.max(total,longest);
    count++;
  }
}
assert.equal(count,31);
console.log('Neighbouring outings', {count, towns:towns.size, longest, farthest});
