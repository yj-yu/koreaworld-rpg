#!/usr/bin/env node
// Run after snap-map-roads.mjs and build-han-bridges.mjs. Keeps existing
// map road IDs, graph endpoints, road classes and directions. Values below
// are game traffic envelopes for these meshes. Widths are not survey data.
import assert from 'node:assert/strict';
import { isDeepStrictEqual as equal } from 'node:util';
import { readFileSync, writeFileSync } from 'node:fs';
import { prepareRoadData } from './lib/map-road-data.mjs';

const file = new URL('../public/chunks/manifest.json', import.meta.url);
const source = readFileSync(file, 'utf8'), map = JSON.parse(source);
const bridge = JSON.parse(readFileSync(new URL('../public/data/han-river.json', import.meta.url)));
assert.equal(map.worldId,'seoul-world');
assert.deepEqual(bridge.packed[13].slice(9,12), [129,24.3,285], 'Grade the Banpo south viaducts before aligning traffic');
assert.equal(map.mapOW.length,map.mapRoads.length);
assert.ok(map.mapW && !Array.isArray(map.mapW));

// The simplified chords miss the two curved approaches. Use integer
// control points at the bend, intermediate station and bridge joint.
const paths = [
  [11794, [1,18,1830,6255,1602,5673,1465,5312], 4, [1820,6229,1806,6198,1792,6165]],
  [11795, [1,18,1459,5327,1612,5728,1727,6022,1817,6265], 8, [1779,6170,1793,6203,1806,6234]],
  // Ease the outside lane away from the barrier before the westbound deck.
  [11815, [0,22,2081,6073,1836,6217], 4, [1872,6195,1846,6210], 12.1],
];
// Both carriageways around Jamsu must use their own lane envelopes.
// Otherwise the midpoint of their 22-25 m separation becomes a usable
// lane on the retaining wall. Keep the westbound link inside its deck.
const widths = [
  // Processed HD links show one through lane on the three short ramps.
  // Narrow both east ramps together so they do not pair across the median.
  [11801, [0,22,1776,6329,1812,6309,1813,6304,1811,6299,1807,6294,1795,6298], undefined, 4],
  [11807, [0,22,1862,6260,1856,6262,1846,6262,1836,6259,1830,6255], undefined, 4],
  [11808, [0,22,1841,6278,1856,6279,1869,6278], 13.4, 4],
  // Three northbound lanes. A wider outer lane overlaps the merging ramp.
  [11806, [1,18,1841,6278,1830,6255], undefined, 10.5],
  [11802, [0,22,1836,6217,1619,6347], 12.5, 11.5],
  [11803, [1,18,1817,6265,1830,6297,1851,6359,1854,6376], undefined, 10.5],
  [11809, [1,18,1872,6344,1841,6278], undefined, 10.5],
  [11845, [1,18,1933,6523,1898,6412,1872,6344], undefined, 10.5],
  [11846, [1,18,1854,6376,1888,6460,1895,6471], undefined, 10.5],
];
const changed = [];
const cell = (x,z) => Math.round(x/4)+','+Math.round(z/4);
const added = new Map();
for (const [id,orig,at,points,width=11] of paths) {
  const target = orig.slice();
  target.splice(at,0,...points);
  assert.equal(map.mapOW[id],'1','Changed Banpo direction '+id);
  assert.equal(map.mapW[id],width,'Changed Banpo width '+id);
  if (!equal(map.mapRoads[id],target)) {
    assert.deepEqual(map.mapRoads[id],orig,'Review modified Banpo path '+id);
    map.mapRoads[id]=target;
    changed.push(id);
  }
  for (let i=0;i<points.length;i+=2) added.set(cell(points[i],points[i+1]),id);
}
// The traffic graph joins paths sharing a rounded 4 m cell. A future new
// street at one of these points needs a grade check first.
map.mapRoads.forEach((road,id) => {
  for (let i=2;i<road.length;i+=2) {
    const owner=added.get(cell(road[i],road[i+1]));
    assert.ok(owner===undefined || owner===id,'Unexpected junction with Banpo viaduct '+id);
  }
});
for (const [id,orig,prior,width] of widths) {
  assert.equal(map.mapOW[id],'1','Changed Banpo direction '+id);
  assert.deepEqual(map.mapRoads[id],orig,'Review changed road near Banpo '+id);
  if (map.mapW[id]===width) continue;
  assert.equal(map.mapW[id],prior,'Review changed width near Banpo '+id);
  map.mapW[id]=width;
  changed.push(id);
}
if (process.argv.includes('--check')) {
  assert.deepEqual(changed,[],'Align Banpo traffic with scripts/align-banpo-traffic.mjs');
  assert.deepEqual(prepareRoadData(map,map).stale, [], 'Rebuild per-road data after realignment');
} else if (changed.length) {
  const data = prepareRoadData(JSON.parse(source), map);
  assert.equal(readFileSync(file,'utf8'),source,'Manifest changed while aligning traffic');
  data.write();
  writeFileSync(file,JSON.stringify(map));
}
console.log('Banpo traffic', changed.length, 'rows to update');
