// Standalone location, terrain and streaming regression for the lakeside pavilion.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CITY_DATA } from '../public/journey/city-data.js';
import { checkManifest, inspectGlb } from '../scripts/validate-assets.mjs';
import { heroLandmarkExclusion, overlapsHeroLandmark } from '../src/districts.js';

const id = 'gangneung-gyeongpodae';
const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = path => JSON.parse(read(path + '.json'));
const world = json('public/data/world-static');
const only = list => {
  const hits = list.filter(h => h.id === id);
  assert.equal(hits.length, 1, 'register the pavilion exactly once');
  return hits[0];
};
const hero = only(world.heroLandmarks);
const meta = only(json('public/data/landmarks-meta').meta);
const doc = json('contributions/assets/' + id);
const result = checkManifest(fileURLToPath(new URL('../contributions/assets/' + id + '.json', import.meta.url)), doc);
assert.deepEqual(result.errors, []);
assert.equal(hero.kr, 1);
assert.deepEqual([hero.lon, hero.lat], doc.origin);
assert.equal(meta.glb, doc.files[0]);
const stats = inspectGlb(read('public/' + meta.glb));
assert.equal(stats.drawCalls, 1);
assert.ok(stats.tris < 16000 && stats.bytes <= 512 * 1024);
assert.ok(Math.abs(stats.max[1] + meta.yOff - hero.h) < .1);

// Capture from scripts/palaces/dump-korea-buildings.mjs 169266 -25391 169334 -25330.
// The 3.5 m generic box must disappear without clearing unrelated buildings.
const points = [169304.36, -25369.8, 169306.44, -25352.93, 169294.04, -25351.4, 169291.96, -25368.27];
const o = json('public/chunks/manifest').origin;
const ex = heroLandmarkExclusion(hero, lon => (lon - o.lon) * o.kx, lat => (o.lat - lat) * o.kz);
assert.ok(overlapsHeroLandmark(ex, 169299.2, -25360.6, points, 169291.96, -25369.8, 169306.44, -25351.4));
const [x0, x1, z0, z1] = meta.coll[0];
const radius = Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1));
assert.ok(Math.max(radius, ex.r) < 26.75, 'keep clear of the nearest regional road edge');
assert.ok(meta.r >= radius && ex.r >= radius);
assert.ok(Math.abs(stats.max[0] - x1) < .05 && Math.abs(stats.max[2] - z1) < .05);
// The old journey entry took players to Gyeongpo Beach, about 1 km away.
const spots = CITY_DATA.cities.find(city => city.id === hero.gu).spots;
const distance = name => {
  const [, , lat, lon] = spots.find(([label]) => label === name);
  return Math.hypot((lon - hero.lon) * o.kx, (lat - hero.lat) * o.kz);
};
const arrival = distance(hero.name);
assert.ok(arrival > radius + 1 && arrival < 30, 'arrive close, but outside the pavilion collision');
assert.ok(distance('강릉 경포해변') > 800, 'maintain a separate destination for the beach');
const base = world.landmarkDemY[id] + meta.yOff;
const elevations = [11.71, 12.58, 15.59, 13.92]; // scripts/palaces/sample-dem.mjs, same vertices
for (let i = 0; i < 4; i++) {
  const dx = points[2 * i] - ex.x, dz = points[2 * i + 1] - ex.z;
  const x = dx * Math.cos(meta.ry) - dz * Math.sin(meta.ry);
  const z = dx * Math.sin(meta.ry) + dz * Math.cos(meta.ry);
  assert.ok(Math.abs(Math.abs(x) - 8.5) < .05 && Math.abs(Math.abs(z) - 6.25) < .05);
  assert.ok(i < 2 ? z > 0 : z < 0, 'front must face the lake');
  assert.ok(base < elevations[i] && base + 5.12 > elevations[i], 'hillside meets skirt below deck');
}
console.log('Gyeongpodae:', stats.tris, 'triangles, one draw, regional footprint and elevation samples OK');
