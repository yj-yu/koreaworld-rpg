import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { photoTourBake } from '../scripts/journey/photo-tour-bake.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { latitudeIndex } from '../public/journey/city-index.js';
import { PHOTO_MASKS } from '../public/journey/photo-tour-data.js';
import { PHOTO_DATA } from '../public/journey/photo-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { createViewCore } from '../public/journey/view-core.js';
import { createPhotoCore } from '../public/journey/photo-core.js';
import { lightSources, nearestCitySource } from '../public/journey/night-sky.js';
import { createAlbum, nearestScenic, SCENE_R, scenicSpots } from '../public/journey/scenic-core.js';

import { walkPhotoBake, renderWalkPhotos } from '../scripts/journey/walk-photo-bake.mjs';
import { walkPhotoRows } from '../public/journey/walk-photo-data.js';

const {masks, selected} = photoTourBake();
const walks = walkPhotoBake();
const source = readFileSync(new URL('../public/journey/walk-photo-data.js', import.meta.url), 'utf8');
assert.equal(source.replace(/\r\n/g, '\n'), renderWalkPhotos(walks));
assert.deepEqual([...walkPhotoRows()], walks);
assert.ok(gzipSync(source).length < 8192);
assert.ok(walks.length >= 200 && new Set(walks.map(row => row[0])).size >= 100);
assert.equal(new Set(walks.map(row => row[0].split(' ')[0])).size, 8);
assert.equal(new Set(walks.map(row => row[2])).size, walks.length);
const additions = selected.concat(walks.map(([city, id, name, kind, lat, lon]) => {
  const [x, z] = toWorld(lat, lon);
  return { city, id, name, kind, x, z };
}));
assert.deepEqual(PHOTO_MASKS, masks, 'Rebuild the city tour photo masks');
const bytes = gzipSync(readFileSync(new URL('../public/journey/photo-tour-data.js', import.meta.url))).length;
assert.ok(bytes < 512);
const {cities} = CITY_DATA;
const projected = createCityCore(CITY_DATA, toWorld, {}).cities;
const avoid = [...createPhotoCore(PHOTO_DATA, toWorld, {}).spots,
  ...createViewCore(VIEW_DATA, toWorld, {}, VIEW_TOP).views];
const options = {projected, avoid, skipCities:PHOTO_DATA.cities.map(c=>c.id)};
const legacy = scenicSpots(cities, toWorld, {...options, includeTours:false});
const all = scenicSpots(cities, toWorld, options);
assert.deepEqual(all.slice(0, legacy.length), legacy);
assert.equal(all.length, legacy.length + additions.length);
assert.equal(new Set(all.map(s=>s.id)).size, all.length);
assert.ok(selected.length >= 140 && new Set(selected.map(s=>s.city)).size >= 89);

const lookup = latitudeIndex(all, true, all, SCENE_R);
for (const s of all) {
  for (const [x,z] of [[s.x,s.z], [s.x+SCENE_R,s.z], [s.x,s.z-SCENE_R],
    [s.x-0.1,s.z+SCENE_R-0.01], [s.x-1900,s.z+4400]]) {
    assert.equal(lookup(x,z), nearestScenic(all,x,z), s.id);
  }
}
const tie = [{x:0,z:3}, {x:0,z:-3}];
assert.equal(latitudeIndex(tie,true,tie,4)(0,0), tie[0]);
assert.equal(latitudeIndex(tie,true,tie,3)(0,0), null);

// Exercise the large catalogue path with a negative origin, empty bands,
// duplicate points, alternate owners and exact radius boundaries.
const grid = Array.from({ length: 320 }, (_, i) => ({
  x: i % 7 - 3, z: -1000 + Math.floor(i / 8) * 32,
}));
grid.push({ ...grid[0] });
const owners = grid.map((_, i) => ({ i }));
const indexed = latitudeIndex(grid, true, owners, 4);
assert.equal(indexed(grid[0].x, grid[0].z), owners[0]);
for (let z = -1010; z < 270; z += 0.5) {
  for (const x of [-7, -3, 0.5, 6, 7]) {
    const expected = nearestScenic(grid, x, z, 4);
    assert.equal(indexed(x, z), expected ? owners[grid.indexOf(expected)] : null);
  }
}
const saved = {};
const album = createAlbum(saved);
for (const [i,s] of all.slice(legacy.length).entries()) {
  const original = additions[i];
  if (i >= selected.length) {
    assert.equal(s.id, original.id);
    assert.equal(s.kind, original.kind);
    for (const p of avoid) assert.ok(Math.hypot(p.x - s.x, p.z - s.z) > 2 * SCENE_R);
    assert.equal(lookup(s.x + SCENE_R - 1, s.z), s);
    assert.equal(lookup(s.x + SCENE_R + 1, s.z), null);
  }
  for (const k of ['city','name','x','z']) assert.equal(s[k],original[k]);
  assert.equal(lookup(s.x,s.z),s);
  assert.ok(all.every(other=>s===other || Math.hypot(other.x-s.x,other.z-s.z)>2*SCENE_R));
  assert.ok(album.add('s:'+s.id,s.name,'photo',1).first);
}
const restored = createAlbum(JSON.parse(JSON.stringify(saved)));
for (const s of all.slice(legacy.length)) {
  assert.equal(restored.add('s:'+s.id,s.name,'photo',2).first,false);
}
assert.equal(restored.count(),additions.length);

// The Seoul light source is not a city-discovery entry. City captions
// must still pick the same object in original city order, including ties.
const lights = lightSources(cities,toWorld,projected);
const plain = lightSources(cities,toWorld);
assert.deepEqual(lights.map(({city,...p})=>p),plain);
const centres = cities.map((c,i)=>{
  const [x,z] = toWorld(c.lat,c.lon);
  return {x,z,city:projected[i]};
});
for (const s of [...all,...lights]) {
  assert.equal(nearestCitySource(lights,s.x,s.z).city,nearestScenic(centres,s.x,s.z,Infinity).city);
}
console.log('City tour photos',selected.length,'mask gzip',bytes,'bytes, indexed scenes',all.length);
