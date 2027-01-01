import { walkPhotoRows } from '../public/journey/walk-photo-data.js';
import { tourPhotoRows } from '../public/journey/photo-tour.js';
import assert from 'node:assert/strict';
import { regionalPhotoRows } from '../public/journey/photo-data.js';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { scenicSpots, closestScene, SCENE_R } from '../public/journey/scenic-core.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const core = createCityCore(CITY_DATA, project);
const raw = scenicSpots(CITY_DATA.cities, project);
const options = { skipCities: ['부산', '대구'], avoid: [raw[0], raw.at(-1)] };
const expected = scenicSpots(CITY_DATA.cities, project, options);
// A supplemental photo row has no projected city-core object. Only
// these records may require projection. Verify every call in source order.
const cityIds = new Set(core.cities.map(c => c.id));
const extra = [...regionalPhotoRows(), ...tourPhotoRows(), ...walkPhotoRows()].filter(([city]) => cityIds.has(city) && !options.skipCities.includes(city));
const heritage = new Map(extra.map(([city,id,name,kind,lat,lon]) => [id,{city,name,kind,lat,lon}]));
assert.equal(heritage.size, extra.length);
let projected = 0;
const scenes = scenicSpots(core.cities, (lat,lon) => {
  assert.deepEqual([lat,lon], extra[projected++]?.slice(4,6), 'projected a city spot twice');
  return project(lat,lon);
}, options);
assert.equal(projected, extra.length);
assert.deepEqual(scenicSpots(CITY_DATA.cities, project, { ...options, projected:core.cities }), scenes);
const byID = new Map(core.cities.flatMap(c => c.spots.map(s => [s.id, s])));
assert.equal(scenes.length, expected.length);
for (const [i, scene] of scenes.entries()) {
  const source = heritage.get(scene.id);
  if (source) {
    assert.ok(!byID.has(scene.id), 'new album key cannot replace a city stamp');
    assert.deepEqual([scene.city,scene.name,scene.kind], [source.city,source.name,source.kind]);
    assert.deepEqual([scene.x,scene.z], project(source.lat,source.lon));
  } else {
    assert.equal(scene, byID.get(scene.id), 'reuse the city stamp object');
  }
  const { r, ...fields } = scene;
  assert.deepEqual(fields, expected[i]);
  const { x, z } = scene;
  assert.equal(closestScene(scenes, x, z), scene);
  const candidates = scenes.filter(s => s.id !== scene.id);
  const nearest = candidates.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  assert.equal(closestScene(scenes, x, z, Infinity, s => s.id === scene.id), nearest);
}
const pair = [{ x: 10, z: 0 }, { x: -10, z: 0 }];
assert.equal(closestScene(pair, 0, 0), pair[0]);
assert.equal(closestScene(pair, 0, 0, Infinity, () => true), null);
assert.equal(closestScene(pair, 10, SCENE_R), null);
assert.equal(closestScene(pair, 10, SCENE_R - 0.001), pair[0]);
console.log('[PASS]', scenes.length, 'shared photo sites, nearest uncollected, radius and ties');
